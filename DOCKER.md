# Running GradVision with Docker

Runs the full app (Next.js frontend, FastAPI backend, PostgreSQL database) with one command.
You only need Docker. Nothing else has to be installed.

**Before you start:** install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and make sure it is running.

## 1. Get the code

Put both repos in the same folder:

```bash
mkdir GradVision
cd GradVision
git clone https://github.com/GradVision-Team/GradVision-frontend.git
git clone https://github.com/GradVision-Team/GradVision-backend.git
```

You should now have:

```
GradVision/
├── GradVision-frontend/   (has docker-compose.yml)
└── GradVision-backend/
```

If you downloaded the code as zip files instead, unzip them so the folders have these same names.

## 2. Start everything

```bash
cd GradVision-frontend
docker compose up --build
```

The first build takes a few minutes. Docker starts things in this order:

1. **db**: the PostgreSQL database
2. **backend**: runs the database migrations, adds sample universities and programs, then starts the API
3. **frontend**: starts once the backend is ready

## 3. Open the app

- App: http://localhost:3000
- API docs: http://localhost:8000/docs

Create an account on the sign up page to try it.

## 4. Stop it

Press `Ctrl + C`, then:

```bash
docker compose down
```

Your data is kept between restarts. To delete the database and start fresh, use `docker compose down -v`.

## Settings you can change

| Setting | Default | What it does |
|---|---|---|
| `JWT_SECRET_KEY` | a local test value | Secret used to sign login tokens. Set your own for anything public. |
| `BACKEND_PATH` | `../GradVision-backend` | Where the backend folder is, if yours has another name. |

Set them in a `.env` file next to `docker-compose.yml`, for example:

```
JWT_SECRET_KEY=any-long-random-string
```

To make a random secret: `python3 -c "import secrets; print(secrets.token_urlsafe(48))"`

### Sending real emails

The backend reads its email settings from its own `.env` file (`GradVision-backend/.env`), the same one you use when running the backend without Docker. No extra flags are needed.

| Setting | Default | What it does |
|---|---|---|
| `EMAIL_BACKEND` | `console` | `console` prints emails in the backend logs. `brevo` sends them for real. |
| `BREVO_API_KEY` | none | Brevo API key. Needed only for `brevo`. |
| `EMAIL_FROM` | none | Sender address verified in Brevo. Needed only for `brevo`. |

If the backend has no `.env`, emails are printed in the backend logs. Docker always uses its own database, login secret, CORS and frontend URL settings, even if the backend's `.env` sets them.

## Run the tests against the Docker app

With `docker compose up` running, in another terminal (needs Node.js):

```bash
npm install
npx playwright install chromium
npm run test:integration
```

## Tips

- After pulling new code, run `docker compose up --build` again so the images are rebuilt.
- "Port already in use": stop anything else on ports 3000, 8000 or 5432 (like `npm run dev`, a local uvicorn, or a local Postgres).
- To look at the database while it is running:

  ```bash
  docker compose exec db psql -U gradvision -d gradvision
  ```
