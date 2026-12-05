# nhl-fantasy

NHL fantasy tracker: star the teams, players and goalies you're following and see their stats
on your dashboard. Made to keep track of scores in fantasy leagues.

Live at **https://owenmoogk.com/nhl-fantasy/**.

## How it works

```
browser ──▶ owenmoogk.com/nhl-fantasy/   GitHub Pages: the React frontend (static)
browser ──▶ nhl.owenmoogk.com/api/...    Cloudflare Tunnel → basement server, 127.0.0.1:8791
              Django + gunicorn in Docker, SQLite in ~/nhl-fantasy/data
              nhl.owenmoogk.com/admin/   Django admin
scheduler ─▶ api-web.nhle.com            team standings and player stats, daily at 09:00 UTC
              (second container, same image and data/; also snapshots the database at 03:00)

data/snapshot/ ──▶ NAS, nightly tar.gz at 03:50 UTC (the `backup` container)
```

- **Data** lives in `~/nhl-fantasy/data/db.sqlite3` on the server: accounts, favourites, and the
  cached NHL data.
- **Backups:** the scheduler copies the database to `data/snapshot/db.sqlite3` at 03:00 UTC
  (SQLite's `VACUUM INTO`, so the copy is consistent), and `backend` saves a copy to
  `data/snapshot/pre-migration/` before applying migrations (the last 5 are kept). The
  `backup` container archives `snapshot/` to the NAS at 03:50 UTC and keeps 30 days.
  See [Restoring a backup](#restoring-a-backup).
- **Refresh:** the `scheduler` container (`manage.py run_scheduler`) refreshes teams (one request),
  then every rostered player (one request per team roster and per player, about 850 in all,
  spaced 0.25 s apart, so roughly 5 minutes). It runs daily at `SYNC_HOUR_UTC` (9:00 UTC,
  after the night's games), and at once on start if the latest 9:00 passed without a good
  refresh (a new server, or downtime over that time).
  A failed refresh is retried an hour later. Requests time out, and 429/5xx answers are
  retried with backoff (`backend/main/nhl.py`). The NHL API is public: no key, but unofficial,
  with no published rate limit. Page loads never trigger a refresh.
  The time of the last good refresh is stored in the database (*NHL sync* in the admin).
- **Login** uses Django sessions. The frontend and the API are different hosts of the same site
  (`owenmoogk.com`), so the session cookie works with `SameSite=Lax`. The frontend gets the CSRF
  token from `GET /api/csrf`, because it can't read a cookie set by the API's host.

## Layout

| Folder | What |
|---|---|
| `backend/` | Django 5.2 (Python 3.12, deps managed by [uv](https://docs.astral.sh/uv/)): models, NHL sync, JSON API under `/api/`, admin |
| `frontend/` | Vite + React 19 + TypeScript, served by GitHub Pages. `src/styles.css` is the original stylesheet |
| `Dockerfile` | The backend image |
| `backend/deploy/` | `compose.yaml` and `deploy.sh`, installed on the server by each deploy |

The root `package.json` is a yarn workspace (just `frontend/`) that holds the app's version and
the scripts below. The backend is not a workspace.

## Development

Needs Node 22+, yarn 1, and uv.

```sh
yarn install
cp backend/.env.example backend/.env    # DEBUG=true, data in backend/.data/
yarn dev                                 # Django :8791 + frontend http://localhost:3000/nhl-fantasy/
```

Vite proxies `/api` and `/admin` to Django, so dev is a single origin and the admin is at
http://localhost:3000/admin/. `yarn dev` doesn't run the scheduler; refresh the NHL data by hand:

```sh
yarn sync      # teams, then players (~5 minutes)
yarn db:pull   # or: replace backend/.data/db.sqlite3 with the newest NAS backup (stop yarn dev
               # first; the old file is kept as db.sqlite3.before-pull)
```

To make an admin account:

```sh
cd backend && uv run python manage.py createsuperuser
```

```sh
yarn lint            # eslint + prettier (frontend)
yarn typecheck
yarn check:backend   # Django system checks + fails on missing migrations
yarn test            # all three
yarn build
```

## Releasing

```sh
yarn ver:patch   # or ver:minor / ver:major
```

This bumps the root version and pushes a `vX.Y.Z` tag. One tag releases both halves. CI then:

1. lints, typechecks and checks the backend, and builds the frontend;
2. creates a GitHub Release with a `frontend-dist` zip;
3. deploys `frontend/dist` to GitHub Pages;
4. builds the backend Docker image (`Dockerfile`) and pushes it to
   `ghcr.io/owenmoogk/nhl-fantasy:vX.Y.Z` (and `:latest`);
5. SSHes to the server through the Cloudflare Tunnel and pipes `backend/deploy/compose.yaml`
   and a `secrets.env` built from this repo's secrets into `~/nhl-fantasy/deploy.sh`
   (`backend/deploy/deploy.sh`). That script installs them, pulls the image, restarts both
   containers (`backend` runs `migrate`, then gunicorn; `scheduler` waits for the migrations),
   checks the backend's `/healthz` and that the scheduler stays up, and rolls back if either
   fails.

## Restoring a backup

On the server, stop the app, put a snapshot in place of the database, and start it again:
```sh
cd ~/nhl-fantasy && docker compose down
ls /mnt/nas/minecraft/server-state/nhl-fantasy/          # nhl-fantasy_<date>.tar.gz, newest last
tar -xzf /mnt/nas/minecraft/server-state/nhl-fantasy/nhl-fantasy_<date>.tar.gz -C /tmp
cp /tmp/backup/data/snapshot/db.sqlite3 data/db.sqlite3  # or a pre-migration/ copy
docker compose up -d
```
`data/snapshot/` on the server also holds last night's copy and the pre-migration copies, if
the NAS isn't needed.

## One-time setup

### 1. Server (same box and pattern as the-compiler, ical-display and trip-prices)
The backend runs in Docker from `~/nhl-fantasy`:
```
~/nhl-fantasy/
  compose.yaml   installed by each deploy (from backend/deploy/compose.yaml)
  .env           TAG=vX.Y.Z, APP_UID=, APP_GID= (the user that owns data/)
  secrets.env    installed by each deploy from GitHub secrets (chmod 600)
  deploy.sh      copy of backend/deploy/deploy.sh (the deploy key's forced command)
  data/          db.sqlite3 (the only live copy) and snapshot/
```
```sh
mkdir -p ~/nhl-fantasy/data && cd ~/nhl-fantasy
cp <repo>/backend/deploy/deploy.sh . && chmod +x deploy.sh
printf 'TAG=\nAPP_UID=%s\nAPP_GID=%s\n' "$(id -u)" "$(id -g)" > .env
```
To keep existing accounts and favourites, copy a `db.sqlite3` into `~/nhl-fantasy/data/` before
the first deploy (the `backend` container migrates it on start). Otherwise it starts empty.

The deploy user must be in the `docker` group. `backend` shares the host network and listens on
`127.0.0.1:8791` (learn-mcp uses 8787, the-compiler 8788, ical-display 8789, trip-prices 8790);
`scheduler` only makes outbound requests and stays on Docker's default network; `backup` has no
network. Logs: `docker compose logs -f` in `~/nhl-fantasy`.

Add a **new** deploy key to `~/.ssh/authorized_keys`. A forced command is set per key,
so it can't share the other apps' keys:
```
command="/home/USER/nhl-fantasy/deploy.sh",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty ssh-ed25519 AAAA... nhl-fantasy-deploy
```

After the first deploy, the scheduler fills in the NHL data within a few minutes
(`docker compose logs -f scheduler` to watch). Make an admin account:
```sh
cd ~/nhl-fantasy && docker compose exec backend python manage.py createsuperuser
```

### 2. Cloudflare
In the existing tunnel, add a public hostname `nhl.owenmoogk.com` → `http://localhost:8791`.
SSH for deploys reuses the existing SSH hostname and Access service token.

### 3. This repo's settings
- **Pages:** Source = *GitHub Actions*.
- **Secrets:** `DEPLOY_SSH_KEY` (the new key's private half), `DEPLOY_KNOWN_HOSTS`,
  `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET` (the same values as the other apps), and
  `DJANGO_SECRET_KEY` (`python -c "import secrets; print(secrets.token_urlsafe(50))"`).
  GitHub never shows a secret again, so keep your own copy.
- **Variables:** `DEPLOY_HOST`, `DEPLOY_USER` (the same values as the other apps)
