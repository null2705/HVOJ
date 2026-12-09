# HVOJ Local Full Stack (initial deployment layer)

This folder adds a local Docker Compose deployment for the existing Django/VNOJ application. It does not replace or rewrite the original HVOJ source.

## Included services

- MySQL 8.0 with persistent storage
- Redis for Django cache and Celery
- Django/Gunicorn backend
- Celery worker
- DMOJ bridged daemon
- DMOJ tier-3 judge (optional Compose profile)
- Nginx for the local web interface and static/media files

The Judge runs inside a Linux container because current DMOJ Judge releases provide secure grading on Linux/FreeBSD, not native Windows/macOS judging.

## First run

1. Install Docker Desktop (Windows/macOS) or Docker Engine + Compose (Linux).
2. Copy `.env.example` to `.env` in this directory.
3. Set unique values for `DJANGO_SECRET_KEY`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JUDGE_KEY`.
4. From the repository root, start the web/database/background services:

```sh
docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml up -d --build
```

5. Open http://localhost:8080 and create the first admin account:

```sh
docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml exec backend python manage.py createsuperuser
```

6. In Django Admin, add a Judge whose name matches `JUDGE_NAME` and whose authentication key matches `JUDGE_KEY`.
7. Start the Judge profile:

```sh
docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml --profile judge up -d
```

Problem packages belong in the persistent problem-data volume. Back up the MySQL, problem-data, and media volumes before upgrades.

## Current scope

This is the first deployment milestone. It provides the service layer needed for User/Admin access and the DMOJ judging bridge. Electron packaging, desktop service management, offline image bundles, automated first-run provisioning, and end-to-end Judge smoke tests are subsequent milestones; they are not claimed as complete by this commit.

Never expose the local ports to an untrusted network without adding TLS, authentication policy, and a security review. DMOJ Judge executes submitted programs and must remain isolated.
