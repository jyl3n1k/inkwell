# Inkwell

## Workshop 22 accounts increment

Register at `/register`, sign in, publish at `/write`, and read authors and dates in
the feed. Navigation updates immediately on login/logout; expired publishing sessions
return to login. Auth user responses and stored users contain only `id` and `displayName`.
See [Workshop 22 verification and AI disclosure](docs/testing/WORKSHOP-22.md).

Inkwell is a Medium-like blog publishing platform developed incrementally throughout CS 415/515.

## Getting Started

### Run the API and database with Docker (Workshop 18)

With Docker Desktop running in Linux container mode, create a root `.env`
containing `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` (see `.env.example`).
Use independent random secrets, for example `openssl rand -hex 32` for each value.
Keep `.env` private; Git ignores it. Preserve any existing values in that file.

```bash
docker compose up --build -d
docker compose logs -f server
```

The server applies committed migrations before starting on http://localhost:3000.
PostgreSQL is available to host tools on port 5433. Once startup completes:

```bash
curl --fail http://localhost:3000/api/health
curl --fail-with-body http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"docker-test@example.com","displayName":"Docker Test","password":"correcthorse"}'
docker compose down
```

Expect the health response `{"status":"ok","service":"inkwell-api"}` and HTTP
201 from registration. Use a fresh email when repeating registration. `down`
preserves the database volume for the next startup. The Compose setup runs the
API and database; use the development instructions below to run the client.

If HTTPS inspection causes a certificate error during the build, export your
trusted root certificate as PEM outside the repository and build with
`docker build --secret id=ca_cert,src=/path/to/trusted-root.pem -t inkwell-server ./server`.
Then run `docker compose up -d --no-build`. The optional build secret is mounted
only during dependency installation and Prisma generation.

Commands below use Git Bash on Windows, or a Bash shell on macOS/Linux.

### Prerequisites and checkout

- Git, Node.js 22.22 or newer, and npm.
- Docker Desktop running with Linux containers.
- Free ports: 5432 (development database), 55433 (integration database),
  55434 (E2E database), 4000/5173 (development app), and 4001/5174 (E2E app).

```bash
git clone https://github.com/jyl3n1k/inkwell.git
cd inkwell
export NODE_USE_SYSTEM_CA=1
npm ci
```

### Development database

Create the container once:

```bash
docker run -d --name inkwell-postgres \
  -e POSTGRES_USER=inkwell -e POSTGRES_PASSWORD=inkwell \
  -e POSTGRES_DB=inkwell_dev -p 127.0.0.1:5432:5432 postgres:16
```

If it already exists, run `docker start inkwell-postgres` instead. Wait until
`docker exec inkwell-postgres pg_isready -U inkwell -d inkwell_dev`
reports that it is accepting connections before continuing.

### Server

From the repository root:

```bash
cd server
npm ci
cp .env.example .env
npx prisma migrate deploy
npx prisma generate
npm run dev
```

The API runs at http://localhost:4000; `/api/health` returns JSON.
Leave this terminal running.

### Client

In another terminal, from the repository root:

```bash
cd client
npm ci
npm run dev
```

Open http://localhost:5173. The client proxies `/api` to port 4000.
There is currently no registration screen. Create a local account through the API:

```bash
curl --fail-with-body http://localhost:4000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"reader@example.com","displayName":"Reader","password":"correcthorse"}'
```

Then use **Log In**, followed by **Write**, to publish. Reusing that email for
registration returns a duplicate-email error; log in with the existing account.

### Environment settings

- `DATABASE_URL`: required PostgreSQL URL; use a different database for each suite.
- `PORT`: server port, defaults to 4000; E2E uses 4001.
- `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`: token signing secrets. Local
  examples are included; use private, strong values for deployed environments.
- `API_PROXY_TARGET`: optional Vite proxy target, defaults to http://localhost:4000.
  Playwright sets it to http://127.0.0.1:4001 for its managed client server.
- `CI`: when set by CI, Playwright forbids focused tests and enables retries.
- `NODE_USE_SYSTEM_CA=1`: lets Node/npm trust certificates from the operating
  system, including a locally installed organizational certificate.

`.env`, `.env.test`, and `.env.e2e` are ignored by Git. Copy the supplied examples
for local development; do not commit private environment files.

## Running the tests

### Automated build check (Workshop 19)

[Build Check](.github/workflows/build-check.yml) runs on pull requests targeting
`main` and pushes to `main`. A fresh GitHub-hosted Ubuntu runner checks out the
code, builds `./server` as `inkwell-server:ci`, and inspects that exact image.
Either a failed build or a missing image fails the job. The workflow has only
read access to repository contents and does not publish the image.

To repeat the check locally from the repository root:

```bash
docker build --tag inkwell-server:ci ./server
docker image inspect inkwell-server:ci --format 'Built {{.Id}} ({{.Architecture}}, {{.Size}} bytes)'
```

The separate [CI](.github/workflows/ci.yml) workflow audits both
`client/` and `server/` with `npm audit --audit-level=high`. Run that command in
each directory to reproduce its result. Advisory counts can change over time;
fix vulnerable dependencies without lowering the threshold. For compatible
server fixes, update the lockfile in Linux from the repository root:

```bash
docker run --rm -v "$(pwd)/server":/app -w /app node:22-alpine npm audit fix --package-lock-only
docker run --rm -v "$(pwd)/server":/app -w /app node:22-alpine npm audit --audit-level=high
```

Then run `npm ci`, `npx prisma generate`, and `npm test` in `server/` with the
integration database running, and rebuild the image. Review major upgrades
separately instead of using `npm audit fix --force`. Follow the pull-request
process in the SCM policy and confirm both workflows pass before merging.
For the workshop submission, capture `git log --oneline` after committing and
include the screenshot with the GitHub workflow results.

### Complete CI pipeline (Workshop 20)

[CI](.github/workflows/ci.yml) runs on pull requests targeting `main` and pushes
to `main`. Its jobs are:

- `dependency-audit`: audit both lockfiles at the unchanged high-severity threshold.
- `server-tests`: start PostgreSQL, generate Prisma, apply migrations, and run
  Jest unit/integration tests with coverage uploaded as `coverage-report`.
- `client-tests`: install from the lockfile, run component tests, and build the
  production bundle.
- `e2e-tests`: after server and client tests pass, run Chromium publishing tests
  at three viewport sizes and the accessibility scan against a separate fresh
  database. Failed runs upload the HTML report and traces.
- `prepare-deployment-artifact`: after all four jobs pass on a push to `main`,
  build and publish `ghcr.io/<lowercase-owner>/inkwell-server:<commit-sha>` using
  the job's `GITHUB_TOKEN`. It is skipped on pull requests and does not deploy.

CI creates throwaway `.env.test` and `.env.e2e` files with independent random token
secrets. It needs no repository secrets for testing. Only the registry job has
package-write permission. The separate Workshop 19 Build Check continues to run.

To reproduce the browser job after configuring and migrating the E2E database:

```bash
npx playwright install --with-deps chromium
npx playwright test --project=chromium
```

The publishing tests share one registration and log in once per viewport, keeping
the Chromium run within the five-request authentication budget. Run each browser
project separately with a fresh API process to avoid accumulating that budget
across browsers; production rate limits remain enabled.

The client lockfile is maintained in Debian Linux with Node 22. To refresh it
without replacing local `node_modules`:

```bash
docker run --rm -v "$(pwd)/client":/app -w /app node:22 npm install --package-lock-only
docker run --rm -v "$(pwd)/client":/app -w /app node:22 npx -y npm@11 audit fix --package-lock-only
```

Validate both workflows with `actionlint`. After publishing the branch, confirm
the PR checks, configure the required protection rule, and verify a deliberately
failing temporary PR cannot merge; see [CI enforcement](docs/process/SCM-POLICY.md#ci-enforcement-workshop-20).
The GitHub-only checks and commit-history screenshot are submission steps, not
results established by a local test run.

### Continuous delivery and monitoring (Workshop 21)

[The Workshop 21 runbook](docs/testing/WORKSHOP-21.md) covers the Render
Blueprint, automatic staging deployment after CI, manual production image
promotion, hourly uptime checks, client static-site rewrites, and k6 experiments.
CD deploys the existing SHA-tagged GHCR image without rebuilding it.

`render.yaml` pins the bootstrap image to the successful Workshop 19/20 main CI
publication, `1fc502c9ab3b534247bbec50aec104d62385a86e`. Render's
`ghcr-read-packages` registry credential and GitHub staging/production
environments are configured. Set their separate `RENDER_DEPLOY_HOOK` secrets
and repository variables `STAGING_URL` and `PRODUCTION_URL` after creating the
Render resources, before merging the delivery workflows. See the runbook for
the current deployment evidence.

The load test uses 20 users for 30 seconds after a health warm-up; its measured
feed P95 target is below 500 ms with no failed requests. Staging records its
result without blocking deployment. The separate stress test ramps to 300 users
and must target local or staging infrastructure only. Record actual findings in
[stress test results](docs/quality/STRESS-TEST-RESULTS.md).

### Server unit and integration tests

Create an isolated integration-test container once (or use
`docker start inkwell-workshop13-db` if it exists):

```bash
docker run -d --name inkwell-workshop13-db \
  -e POSTGRES_USER=inkwell -e POSTGRES_PASSWORD=inkwell \
  -e POSTGRES_DB=inkwell_test -p 127.0.0.1:55433:5432 postgres:17
```

Wait for `docker exec inkwell-workshop13-db pg_isready -U inkwell -d inkwell_test`
to report ready. From the repository root:

```bash
cd server
cp .env.test.example .env.test
DATABASE_URL="postgresql://inkwell:inkwell@localhost:55433/inkwell_test" npx prisma migrate deploy
npm test
```

Expected: 42 passing tests in 6 Jest suites. Integration tests delete fixture data
only in `inkwell_test`. The separate `server/test` file uses Node's test runner
and is not discovered by Jest.

### Client component tests and production build

From the repository root:

```bash
cd client
npm test
npm run build
```

Expected: 2 passing component tests and a successful production build.

### Browser E2E and accessibility tests

Create an isolated E2E container once (or use `docker start inkwell-e2e-db`
if it exists):

```bash
docker run -d --name inkwell-e2e-db \
  -e POSTGRES_USER=inkwell -e POSTGRES_PASSWORD=inkwell \
  -e POSTGRES_DB=inkwell_e2e -p 127.0.0.1:55434:5432 postgres:17
```

Wait for `docker exec inkwell-e2e-db pg_isready -U inkwell -d inkwell_e2e`
to report ready. From the repository root:

```bash
cp server/.env.e2e.example server/.env.e2e
cd server
DATABASE_URL="postgresql://inkwell:inkwell@localhost:55434/inkwell_e2e" npx prisma migrate deploy
cd ..
npx playwright install --with-deps
npm run test:e2e -- --project=chromium
npm run test:e2e -- --project=firefox
npm run test:e2e -- --project=webkit
```

Playwright starts and stops its own API (4001) and client (5174); leave those ports
free. It does not reuse development servers. The suite runs the same publishing
journey at mobile, tablet, and desktop viewport sizes in Chromium, Firefox, and
WebKit, plus a feed accessibility scan in each browser: **12 tests total**.
Run projects separately as shown so each gets a fresh API authentication budget.
One worker runs the tests sequentially to limit local browser memory usage.
Accounts and titles use unique IDs, so repeat runs do not collide. E2E data stays
in `inkwell_e2e`; these tests never reset the development or integration database.

To inspect the HTML report after a run:

```bash
npx playwright show-report
```

Reports, traces, and screenshots are ignored by Git. Automated axe scans catch
some accessibility defects; manual keyboard and accessibility reviews remain
necessary. See [README verification](docs/quality/README-VERIFICATION.md).

## Definition of Done

A backlog item is Done when:

- [ ] The code implementing it is committed with a descriptive commit message.
- [ ] It runs locally following the relevant lecture's Code Walkthrough.
- [ ] It does not break any previously passing verification steps.
- [ ] New environment variables, dependencies, and setup steps are documented here.

## Process

Inkwell follows an incremental development process: one lecture, one increment.

See [docs/BACKLOG.md](docs/BACKLOG.md) for the current product backlog.

See the [SCM policy](docs/process/SCM-POLICY.md) for branching, commits, reviews,
and release baselines. Use the [change request template](.github/CHANGE_REQUEST_TEMPLATE.md)
for changes to released software. Release changes are recorded in the
[changelog](CHANGELOG.md).

## Workshop 9

With PostgreSQL running and `server/.env` configured, run from `server`:

```bash
npm install
npx prisma migrate deploy
npx prisma generate
npm run dev
```

Publishing accepts an optional `tagNames` array. Tags are trimmed, lowercased,
and deduplicated. `GET /api/posts?search=design&page=1` searches published
posts by title, body, or tag through the substring search strategy.

Two listeners handle `post.published`: one logs the event and one increments
the counter returned by `GET /api/stats` as `{ "totalPostsPublished": 0 }`.
This counter starts at zero on each server start; it is not a database total.
Verify it increases once per successful publish and does not increase when
publishing fails validation.
