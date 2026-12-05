#!/bin/sh
# Deploys a release on the server. CI runs it over SSH as the forced command of
# the deploy key (see ~/.ssh/authorized_keys), sending a .tar.gz on stdin and the
# tag (e.g. v1.2.3) as the command:
#
#   ssh deploy-host v1.2.3 < bundle.tgz
#
# The bundle holds compose.yaml (backend/deploy/compose.yaml) and secrets.env (built by
# CI from the repo's GitHub secrets). This script lives in the app's folder on
# the server (~/nhl-fantasy/deploy.sh), next to .env (TAG=, APP_UID=, APP_GID=)
# and data/. It installs both files, sets TAG, pulls the image from ghcr.io and
# restarts both containers (backend and scheduler). If the backend's /healthz
# does not answer or the scheduler does not stay up, the previous compose file,
# secrets and tag are put back.
set -eu

PORT=8791
IMAGE=ghcr.io/owenmoogk/nhl-fantasy

TAG="${SSH_ORIGINAL_COMMAND:-${1:-}}"
if ! printf '%s' "$TAG" | grep -Eq '^v[0-9]+\.[0-9]+\.[0-9]+$'; then
  echo "usage: deploy.sh vX.Y.Z < bundle.tgz" >&2
  exit 2
fi

cd "$(dirname "$(readlink -f "$0")")"
[ -f .env ] || { echo "missing $(pwd)/.env" >&2; exit 1; }
umask 077

NEW=$(mktemp -d .incoming.XXXXXX)
trap 'rm -rf "$NEW"' EXIT
tar -xzf - -C "$NEW" compose.yaml secrets.env
grep -q "image: $IMAGE:" "$NEW/compose.yaml" || { echo "compose file does not use $IMAGE" >&2; exit 1; }
TAG="$TAG" docker compose --env-file .env -f "$NEW/compose.yaml" config -q

PREV_TAG=$(sed -n 's/^TAG=//p' .env)
for f in compose.yaml secrets.env; do
  [ -f "$f" ] && cp -p "$f" "$f.prev"
done

set_tag() {
  if grep -q '^TAG=' .env; then
    sed -i "s/^TAG=.*/TAG=$1/" .env
  else
    printf 'TAG=%s\n' "$1" >> .env
  fi
}

healthy() {
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
    sleep 2
    curl -fsS "http://127.0.0.1:$PORT/healthz" > /dev/null 2>&1 && return 0
  done
  return 1
}

# The scheduler has no port to check: it passes if it is still running, and has
# not restarted, a few seconds after the backend is up (it starts by waiting for
# migrations, so a broken image or settings error shows up by then).
scheduler_up() {
  sleep 5
  id=$(docker compose ps -q scheduler)
  [ -n "$id" ] &&
    [ "$(docker inspect -f '{{.State.Running}} {{.RestartCount}}' "$id")" = "true 0" ]
}

echo "Pulling $IMAGE:$TAG"
docker pull -q "$IMAGE:$TAG"
chmod 644 "$NEW/compose.yaml"
chmod 600 "$NEW/secrets.env"
mv "$NEW/compose.yaml" compose.yaml
mv "$NEW/secrets.env" secrets.env
set_tag "$TAG"

# A container that fails to start (e.g. a bad mount) counts as a failed deploy too.
if docker compose up -d --remove-orphans && healthy && scheduler_up; then
  echo "Deployed $TAG"
else
  echo "$TAG did not start or pass the health check (backend /healthz, scheduler running)" >&2
  docker compose logs --tail 40 >&2 || true
  if [ -n "$PREV_TAG" ] && [ -f compose.yaml.prev ] && [ -f secrets.env.prev ]; then
    mv compose.yaml.prev compose.yaml
    mv secrets.env.prev secrets.env
    set_tag "$PREV_TAG"
    docker compose up -d --remove-orphans
    echo "Rolled back to $PREV_TAG" >&2
  fi
  exit 1
fi
rm -f compose.yaml.prev secrets.env.prev

# Keep the three newest images of this app.
docker image ls "$IMAGE" --format '{{.CreatedAt}}\t{{.Repository}}:{{.Tag}}' |
  sort -r | tail -n +4 | cut -f2 | xargs -r docker image rm > /dev/null 2>&1 || true
