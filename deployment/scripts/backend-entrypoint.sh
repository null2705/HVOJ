#!/bin/sh
set -eu

cd /app

if [ "${HVOJ_SKIP_MIGRATIONS:-0}" != "1" ]; then
    python manage.py migrate --noinput
    python manage.py compilejsi18n
    python manage.py collectstatic --noinput
fi

exec "$@"
