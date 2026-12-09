HVOJ FULL STACK - PORTABLE DOCKER BUNDLE

Requirements:
- 64-bit Windows/macOS/Linux
- Docker Engine + Docker Compose v2
- Enough disk space for Docker images and database volumes

FIRST START:
1. Extract this archive.
2. Copy deployment/.env.example to deployment/.env.
3. Edit deployment/.env and replace ALL placeholder secrets/passwords.
   Use long random values. Do not publish or share deployment/.env.
4. Load the included images:
   docker load -i images.tar
5. Start the core stack:
   docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml up -d
6. The judge service starts automatically with the stack using the default name judge01.
7. Database is MySQL 8.0; Redis stores cache and queue data.
8. Open http://localhost:8080

JUDGE CONFIGURATION:
- Configure JUDGE_NAME=judge01 and set a valid JUDGE_KEY in deployment/.env before starting.
- The judge connects to the HVOJ backend through the bridged service. Additional judge workers need unique names and valid keys.

USEFUL COMMANDS:
- Status: docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml ps
- Logs:   docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml logs -f
- Stop:   docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml down
- Backup: back up Docker volumes before upgrades or reinstallations.

NOTES:
- This bundle runs the web application and backend services in Docker; it is not
  a native Windows .exe/macOS .dmg installer.
- The judge01 service starts with the stack. It requires a valid JUDGE_KEY and a Linux host with Docker support for SYS_PTRACE.
- The judge container is built into the bundle from the official DMOJ judge-server source and VNOI runtime image.
- Change default passwords and secret keys before first use.
