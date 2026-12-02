# Running GradVision locally with Docker

Runs the full stack (Next.js frontend, FastAPI backend, Postgres) with one command.

**Prerequisite:** install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and make sure it's running.

## 1. Set up the folder

Clone both repos into one folder, and put the team's shared `docker-compose.yml` in that folder, next to them:

```
GradVision/
├── docker-compose.yml
├── GradVision-frontend/
└── GradVision-backend/
```

## 2. Create the backend secret

Create `GradVision-backend/.env` with one line:

```
JWT_SECRET_KEY=any-long-random-string
```

To generate a random value:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
```

## 3. Start everything

From the `GradVision/` folder:

```bash
docker compose up --build
```

The first build takes a few minutes. It's ready when the backend logs show `Uvicorn running`.

## 4. Open the app

- App: http://localhost:3000
- API docs: http://localhost:8000/docs

## 5. Stop it

```bash
docker compose down
```

Your data is kept between restarts. To wipe the database, use `docker compose down -v`.

## Tips

- After pulling new code, run `docker compose up --build` again so the images are rebuilt.
- If startup fails with "port already in use", stop anything already running on ports 3000 or 8000, such as `npm run dev` or a local uvicorn.
- To look at the database while it's running:

  ```bash
  docker compose exec db psql -U gradvision -d gradvision
  ```
