# Build the project's Sass assets using the lockfile already committed to HVOJ.
FROM node:20-bookworm-slim AS assets
WORKDIR /app
COPY . .
RUN npm ci && ./make_style.sh

FROM python:3.12-slim-bookworm AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       build-essential pkg-config git default-libmysqlclient-dev \
       libxml2-dev libxslt1-dev zlib1g-dev libjpeg62-turbo-dev \
       libffi-dev gettext \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN python -m pip install --upgrade pip setuptools wheel \
    && python -m pip install -r requirements.txt gunicorn

COPY . .
COPY --from=assets /app/resources /app/resources
COPY deployment/backend/local_settings.py /app/dmoj/local_settings.py
COPY deployment/scripts/backend-entrypoint.sh /usr/local/bin/hvoj-entrypoint

RUN chmod 0755 /usr/local/bin/hvoj-entrypoint \
    && useradd --create-home --uid 10001 hvoj \
    && mkdir -p /app/static /data/problems /data/media \
    && chown -R hvoj:hvoj /app /data

USER hvoj
EXPOSE 8000 9999

ENTRYPOINT ["hvoj-entrypoint"]
CMD ["gunicorn", "dmoj.wsgi:application", "--bind=0.0.0.0:8000", "--workers=2", "--timeout=120"]
