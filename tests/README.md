# Frontend tests

There are two kinds of tests.

| Type | Tool | What it checks | Folder |
|---|---|---|---|
| Unit tests | Vitest + React Testing Library | Helper functions and components on their own. The backend is faked. | `tests/unit/` |
| Integration tests | Playwright | The real frontend talking to the real backend in a real browser. Nothing is faked. | `tests/integration/` |

## Unit tests

```bash
npm install
npm test                 # run all unit tests
npm run test:coverage    # run them and show code coverage
```

The coverage report is printed in the terminal, and a full HTML report is saved in `coverage/index.html`.
The run fails if coverage drops below 50%.

What is covered:

- `lib/`: dashboard math (progress, next step, deadlines), onboarding checks, profile helpers, and every API call (success, backend error, and server offline)
- Dashboard: progress, deadlines, saved programs, application cards, and the Tasks card (add, check off, undo on error)
- Loading, error and empty states
- Login and signup forms
- Onboarding survey (all 3 steps, going back, saving progress, expired login)
- Explore page (search, filters, save, start application, professor papers)

## Integration tests

These sign up a new user, log in, finish onboarding, add and check off a task, save a program on Explore,
check it on the Dashboard, log out, and try a wrong password.

1. Start the backend (in the backend repo):

   ```bash
   uv run alembic upgrade head
   uv run python scripts/seed_db.py
   uv run uvicorn app.main:app --port 8000 --app-dir src
   ```

   Or start everything with Docker Compose (see `DOCKER.md`).

2. Install the test browser once:

   ```bash
   npx playwright install chromium
   ```

3. Run the tests (this also starts the frontend if it is not running):

   ```bash
   npm run test:integration
   ```

If the backend is not on `http://localhost:8000`, set `API_URL`, for example
`API_URL=http://localhost:9000/api npm run test:integration`.

If a test fails, Playwright saves a screenshot and a trace in `test-results/`.
Open the full report with `npx playwright show-report`.
