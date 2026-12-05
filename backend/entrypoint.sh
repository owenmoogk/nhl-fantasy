#!/bin/sh
# The Docker image's entrypoint: bring the database up to date, then serve.
set -eu

python manage.py migrate --noinput

# One small process is plenty for a few users on SQLite; threads handle concurrent
# requests. (The NHL refresh runs in the scheduler container, not here.)
exec gunicorn main.wsgi \
  --bind "${HOST:-127.0.0.1}:${PORT:-8790}" \
  --workers 1 \
  --threads 4 \
  --access-logfile - \
  --no-control-socket \
  --forwarded-allow-ips '*'
