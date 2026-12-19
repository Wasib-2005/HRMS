# HRMS with Docker Compose

The Compose stack runs the Next.js frontend, Express API, and MongoDB. It works with Docker Desktop on Windows in Linux-container mode and with Docker Engine on Linux.

## Configure

From the repository root, create the root environment file if you do not already have one:

```powershell
Copy-Item .env.example .env
```

```sh
cp .env.example .env
```

Fill every required entry in the root `.env`. The same file controls the API port, public API URL, Better Auth URL, and CORS origin allowlist. Set a unique `BETTER_AUTH_SECRET` and `BOOTSTRAP_TOKEN`, each at least 32 characters. `NEXT_PUBLIC_API_URL` is compiled into the browser bundle, so rebuild the frontend after changing it. The API build and startup reject missing or invalid server settings; the frontend build rejects a missing or invalid API URL.

The Compose API connects to the included MongoDB service using the internal Docker address `mongodb://mongo:27017/hrms`. The MongoDB port is not published to the host; its data persists in the `mongo_data` volume.

## Build and start

Run these commands from the repository root:

```sh
docker compose --env-file .env -f docker/compose.yaml build
docker compose --env-file .env -f docker/compose.yaml up -d
```

Or change into the `docker` directory and run:

```sh
docker compose --env-file ../.env build
docker compose --env-file ../.env up -d
```

The frontend is available at `http://localhost:<CLIENT_PORT>`; the API health endpoint is `http://localhost:<PORT>/api/health`. Compose waits for MongoDB and the API health check before starting dependent services.

## Manage the stack

```sh
docker compose --env-file .env -f docker/compose.yaml ps
docker compose --env-file .env -f docker/compose.yaml logs -f
docker compose --env-file .env -f docker/compose.yaml down
```

Use the corresponding `../.env` path when running from inside `docker`.

To remove the MongoDB data as well as stop the stack, explicitly remove the volume:

```sh
docker compose --env-file .env -f docker/compose.yaml down --volumes
```

Do not commit `.env` or publish it in an image. The Docker build context excludes environment files and dependency/build output.
