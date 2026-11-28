# Workshop 21 delivery and verification

Workshop 21 adds continuous delivery for the Inkwell API: successful CI on
`main` triggers staging, and a person promotes a staging-verified SHA to
production. Render hosts the React client separately. The infrastructure,
client journey, and performance experiments are verified below; workflow-based
release verification follows after this delivery increment merges.

## Hosted setup progress

Verified on November 27, 2026:

- [Prerequisite PR 3](https://github.com/jyl3n1k/inkwell/pull/3) merged after all
  five checks passed. A targeted override updates Prisma's Effect dependency to
  patched version 3.22.1; the high-severity audit threshold is unchanged.
- [Main CI](https://github.com/jyl3n1k/inkwell/actions/runs/46091699202) passed
  server, client, and browser tests, audits, and published
  `ghcr.io/jyl3n1k/inkwell-server:1fc502c9ab3b534247bbec50aec104d62385a86e`.
- [Bootstrap PR 4](https://github.com/jyl3n1k/inkwell/pull/4) merged after all
  checks passed. The Blueprint pins both APIs to that published image.
- Render CLI 2.39.0 authenticated to **My Workspace**; the required
  `ghcr-read-packages` registry credential exists. Platform-aware Blueprint
  validation passed with a plan for the two APIs and one database.
- GitHub staging and production environments exist. Production requires the
  repository owner as reviewer. Main branch protection requires all five checks,
  an up-to-date pull request, and applies to administrators.

- Blueprint `Inkwell` created the shared free database and both APIs. Both initial
  deploys are Live with image digest
  `sha256:d4e3b43274a6cc942fd6c1914e2948d9ab53fb939ce3a9ff2e59b9a7df79b972`.
- Staging: <https://inkwell-staging-hfrz.onrender.com>.
  Production: <https://inkwell-production-tc6w.onrender.com>.
  Both health endpoints and database-backed feed requests passed.
- Both `RENDER_DEPLOY_HOOK` environment secrets and the repository URL variables
  are saved in GitHub. Secret values are not included in the evidence.
- Client: <https://inkwell-client-2hlr.onrender.com>, deployed from `main` with
  Node 22, the client build, and the two ordered rewrites described below.
  [Browser verification](workshop-21-evidence/client-verification.json) passed
  health proxying, registration, login, publishing, feed updates, and refreshes
  of `/write` and `/login`. Production sees the same post through the shared DB.
- The expected-traffic test passed with 524 feed requests, zero failures, and
  P95 484.42 ms. The [stress experiment](../quality/STRESS-TEST-RESULTS.md) completed
  5,930 requests without errors, but P95 rose to 3.70 seconds under the ramp.

Automatic staging, manually promoted production, and the uptime workflow must
be verified after this PR merges. The Render CLI and public API cannot create
a new Blueprint; its initial creation used the Dashboard. Subsequent monitoring
uses authenticated CLI/API.

## Repository deliverables

| Deliverable | File | Behavior |
| --- | --- | --- |
| Server infrastructure | `render.yaml` | Two image-backed free web services, one shared database, independent generated token secrets |
| Automatic staging | `.github/workflows/cd-staging.yml` | Successful CI push on main, exact SHA image, health and feed smoke tests, informational load test, result summary |
| Manual production | `.github/workflows/cd-production.yml` | Required full lowercase SHA input, production environment, exact image promotion, smoke tests |
| Continuous monitoring | `.github/workflows/uptime-check.yml` | Hourly health request, 120-second timeout, two retries, manual test trigger |
| Expected traffic | `load-tests/feed.k6.js` | 20 users for 30 seconds, one-second think time, health warm-up, feed P95 below 500 ms and zero failed checks/requests |
| Stress experiment | `load-tests/feed-stress.k6.js` | Four 30-second ramps to 20, 100, 300, then zero users; no pass/fail threshold |
| Stress findings | `docs/quality/STRESS-TEST-RESULTS.md` | Execution status and required measurement record |

## Local verification

Checked on November 27, 2026:

- `actionlint` 1.7.12 validates all five GitHub Actions workflows successfully.
- `render.yaml` passes Render's published JSON Schema using Python `jsonschema`.
  Schema validation does not establish that a registry image or account exists.
- `k6 inspect` 2.4.0 parses both scripts and confirms the intended load profile,
  latency/error thresholds, and stress stages.
- `git diff --check` passes.

Docker Desktop's engine was unavailable, so the measured load/stress experiments
used native k6 against hosted staging. Server application code is unchanged;
the dependency override described above fixes the CI audit failure.

## Bootstrap Render and GitHub

1. Confirm a successful **CI push on main**, including
   `prepare-deployment-artifact`. The verified initial publication is recorded
   above. An older **Security checks** run does not supply the required artifact.
2. For a future rebootstrap, choose a green main image SHA and update both image
   tags through a pull request. The image repository is
   `ghcr.io/jyl3n1k/inkwell-server`; do not use `latest` or rebuild during CD.
3. Create a GitHub classic PAT with only `read:packages`. In Render Workspace
   Settings, add registry credential `ghcr-read-packages`, username `jyl3n1k`,
   and the PAT. Store it only in Render.
4. In Render, select **New > Blueprint**, connect this repository's `main`,
   review the free resources, and create `inkwell-staging`,
   `inkwell-production`, and `inkwell-db`. The container entrypoint applies
   committed migrations at startup.
5. Copy the actual staging and production URLs from Render; names may have
   generated suffixes. Create repository Actions variables `STAGING_URL` and
   `PRODUCTION_URL` without trailing slashes.
6. Create GitHub environments `staging` and `production`. In each environment,
   add secret `RENDER_DEPLOY_HOOK` using that service's deploy hook. Configure
   production's required reviewer if supported by the account. Do not require
   approval for staging. The production workflow always requires a manual
   dispatch, even where an additional reviewer gate is unavailable.
7. Merge the CD workflows only after these settings exist. Their `workflow_run`
   trigger and schedule activate from the default branch. The next successful
   CI push on main starts **Deploy to Staging** automatically.

Do not paste PATs or hook URLs into the repository, issues, or screenshots.

## Verify server delivery

1. In Actions, confirm **CI** completes its image-publishing job, followed by
   **Deploy to Staging**. Check the deployment image tag matches the CI run SHA.
2. In Render, confirm that exact new deployment is **Live**. Health polling can
   answer from the previous version during deployment; a green smoke test alone
   does not prove the newly requested image is live.
3. Verify `/api/health` returns `{"status":"ok","service":"inkwell-api"}`
   and `/api/posts?page=1` returns a successful JSON response. The feed check
   exercises the database; health alone does not.
4. Review the informational load-test output. Its failure does not fail staging.
   Copy the full SHA from the staging summary only after confirming Render's
   matching deployment is Live and smoke tests pass.
5. Run **Deploy to Production** manually with that SHA in `confirm_sha`.
   Complete the production environment approval, if configured, and confirm
   Render's matching deployment is Live plus both smoke tests pass.
6. Manually run **Staging Uptime Check** and confirm success. Later runs occur
   hourly; GitHub failure notifications provide the workshop's uptime alert.

Production promotion trusts the operator to select a staging-verified SHA;
the workflow checks its format, not its deployment history. Both services share
data and migrations. Use backward-compatible migrations because production can
still run older code when staging migrates the shared database. Free database
expiry requires recreation or an upgrade; this is a course deployment.

## Deploy and verify the client

In Render, create a separate **Static Site** from this repository's `main`:

| Setting | Value |
| --- | --- |
| Name | `inkwell-client` |
| Root directory | `client` |
| Build command | `npm ci && npm run build` |
| Publish directory | `dist` (or `client/dist` if the field is repository-relative) |
| Environment variable | `NODE_VERSION=22` |
| Auto deploy | On Commit |

Add these rewrites in order, substituting the actual staging hostname:

| Source | Destination | Action |
| --- | --- | --- |
| `/api/*` | `https://YOUR-STAGING-HOST/api/*` | Rewrite |
| `/*` | `/index.html` | Rewrite |

Register a fresh test account through the staging API, then open the static site,
log in, publish a post, and confirm it appears in the feed. Refresh `/write` and
`/login` directly to verify SPA routing. Check `/api/health` on the static site's
hostname to verify API proxying. No CORS change is needed for this same-origin
setup. This client targets staging and rebuilds on commits independently of CI.

## Run performance experiments

With Docker Desktop running, start the local Compose stack from the repository
root with `docker compose up --build -d`. Use the existing private `.env`.

PowerShell:

```powershell
Get-Content -Raw load-tests/feed.k6.js | docker run --rm -i -e BASE_URL=http://host.docker.internal:3000 grafana/k6:latest run -
Get-Content -Raw load-tests/feed-stress.k6.js | docker run --rm -i -e BASE_URL=http://host.docker.internal:3000 grafana/k6:latest run -
```

Git Bash, macOS, or Linux:

```bash
docker run --rm -i -e BASE_URL=http://host.docker.internal:3000 grafana/k6:latest run - < load-tests/feed.k6.js
docker run --rm -i -e BASE_URL=http://host.docker.internal:3000 grafana/k6:latest run - < load-tests/feed-stress.k6.js
```

On Linux, also pass `--add-host=host.docker.internal:host-gateway`. To test staging,
replace the target with its actual HTTPS URL. Never stress production. With k6
installed directly, set `BASE_URL` and run `k6 run load-tests/feed.k6.js` or
`k6 run load-tests/feed-stress.k6.js`.

For the stress experiment, save time-series measurements with `--out json=...`
or inspect the live output alongside Render metrics. Record when errors first
appear and the active user count, plus P95/P99, error rate, and recovery behavior
in the stress findings. Do not infer a database/server bottleneck from aggregate
latency alone. A run without failures establishes only a tested lower bound.

## Submission evidence

- Commit the increment and push the workshop branch; use a PR for main.
- Include the commit-history image accompanying this increment. It captures
  actual `git log --oneline` output rendered in a browser; the text transcript
  is stored alongside it.
- After hosted setup, capture successful CI, staging, manual production, and
  uptime runs; show image SHA consistency and the informational load output.
- Capture the client feed, a newly published post, and a successful deep-route
  refresh. Finish the measured stress-results record.

## Platform references

The image credential and resource fields follow the
[Render Blueprint specification](https://render.com/docs/blueprint-spec).
Deploy hooks select a prebuilt image via `imgURL`; the image path must match the
service's configured repository, as described in
[Render deploy hooks](https://render.com/docs/deploy-hooks).
