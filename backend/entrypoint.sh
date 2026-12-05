#!/bin/sh
# The Docker image's entrypoint: bring the database up to date, then serve.
set -eu

# A copy of the database in snapshot/pre-migration/ first, if migrate has work to do
# (see main/snapshot.py). The nightly backup takes it to the NAS.
python manage.py snapshot_db --pre-migration
python manage.py migrate --noinput

# One small process is plenty for a few users on SQLite; threads handle concurrent
# requests. (The NHL refresh runs in the scheduler container, not here.)
exec gunicorn main.wsgi \
  --bind "${HOST:-127.0.0.1}:${PORT:-8791}" \
  --workers 1 \
  --threads 4 \
  --access-logfile - \
  --no-control-socket \
  --forwarded-allow-ips '*'
