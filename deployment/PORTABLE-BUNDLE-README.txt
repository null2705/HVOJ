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
6. Open http://localhost:8080

ENABLE ONLINE JUDGE:
- Configure JUDGE_NAME and JUDGE_KEY in deployment/.env.
- Start the optional judge service:
  docker compose --profile judge --env-file deployment/.env -f deployment/compose/docker-compose.yml up -d judge

USEFUL COMMANDS:
- Status: docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml ps
- Logs:   docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml logs -f
- Stop:   docker compose --env-file deployment/.env -f deployment/compose/docker-compose.yml down
- Backup: back up Docker volumes before upgrades or reinstallations.

NOTES:
- This bundle runs the web application and backend services in Docker; it is not
  a native Windows .exe/macOS .dmg installer.
- The Judge service is optional and requires a correctly configured judge key
  and compatible host support for the DMOJ judge image.
- Change default passwords and secret keys before first use.
