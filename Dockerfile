# Backend (Django API + admin). Built and pushed to ghcr.io by CI for each v* tag;
# backend/deploy/compose.yaml runs it on the server. The frontend is on GitHub Pages.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/app/.venv \
    PATH=/app/.venv/bin:$PATH

COPY --from=ghcr.io/astral-sh/uv:0.8 /uv /usr/local/bin/uv

WORKDIR /app

# Dependencies first, so code changes don't reinstall them.
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY backend/ ./

# The admin's CSS/JS, served by whitenoise. collectstatic needs settings to load, not secrets
# (or a data dir: settings create DATA_DIR, so point it somewhere thrown away).
RUN DJANGO_SECRET_KEY=collectstatic-only DATA_DIR=/tmp/build-data \
    python manage.py collectstatic --noinput \
    && rm -rf /tmp/build-data \
    && chmod +x entrypoint.sh

# Shown on /healthz. CI passes the release tag.
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION \
    DATA_DIR=/data

USER nobody
ENTRYPOINT ["./entrypoint.sh"]
