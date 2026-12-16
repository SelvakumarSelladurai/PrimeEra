# Stage 1: Build optimized frontend bundle
FROM node:24-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY frontend/ ./

ARG VITE_SITE_NAME=PrimeEra
ARG VITE_SITE_URL=
ARG VITE_ALLOW_INDEXING=false
ARG VITE_CONTACT_EMAIL=
ARG VITE_INSTAGRAM_URL=

ENV VITE_SITE_NAME=${VITE_SITE_NAME}
ENV VITE_SITE_URL=${VITE_SITE_URL}
ENV VITE_ALLOW_INDEXING=${VITE_ALLOW_INDEXING}
ENV VITE_CONTACT_EMAIL=${VITE_CONTACT_EMAIL}
ENV VITE_INSTAGRAM_URL=${VITE_INSTAGRAM_URL}

RUN npm run build

# Stage 2: Python 3.12 FastAPI runtime serving API + frontend dist
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_PROJECT_ENVIRONMENT=/opt/primeera \
    SERVE_FRONTEND=true \
    FRONTEND_DIST_DIR=/srv/frontend_dist

WORKDIR /srv

RUN pip install --no-cache-dir --disable-pip-version-check uv==0.13.8 \
    && groupadd --system primeera \
    && useradd --system --gid primeera --create-home primeera

COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --locked --no-dev --no-cache

COPY backend/app ./app
COPY backend/migrations ./migrations
COPY backend/alembic.ini ./alembic.ini
COPY --from=frontend-builder /app/frontend/dist /srv/frontend_dist

RUN mkdir -p /data/private_storage && chown -R primeera:primeera /srv /data/private_storage

USER primeera

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD /opt/primeera/bin/python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)"

CMD ["sh", "-ec", "/opt/primeera/bin/alembic upgrade head && exec /opt/primeera/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --proxy-headers --forwarded-allow-ips='*' --no-access-log"]
