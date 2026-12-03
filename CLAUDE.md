# Inkwell — project instructions

Inkwell is a small blog: register, log in, publish posts, and read the public feed.

## Layout and boundaries

- `server/`: Express 5, Node 22, ES modules, Prisma 7/PostgreSQL.
  Routes call services, services call repositories. Only repositories and
  `server/src/db/client.js` use Prisma.
- `client/`: React 19, Vite, Tailwind. Use relative `/api/...` requests.
- `e2e/`: Playwright against the real API and client.

## Commands

- Server: `cd server && npm test`; coverage: `npm test -- --coverage`.
  This loads the ignored `.env.test`; do not run plain `npx jest`.
- Client: `cd client && npx vitest run`, `npx eslint .`, `npm run build`.
- E2E from root: `npx playwright test --project=chromium`.
  The existing config uses isolated ports 4001 and 5174 and `.env.e2e`.
  Both test databases must be available. Do not replace a test URL with production.
- On Windows PowerShell use `npm.cmd` and `npx.cmd` if script execution is restricted.

## Rules

- Identity comes from `req.user.id` after `requireAuth`, never a request-body author ID.
- Use `toPublicUser()` for user responses: only `id` and `displayName`.
  Do not return a database user record or store email/password hashes in the client.
- Preserve the route/service/repository boundaries and existing UI patterns.
- Add meaningful tests for changed behavior. Never weaken CI, assertions, lint,
  or rate limits to obtain a pass. The auth budget is five requests per ten minutes/IP.
- Do not add dependencies for this increment. Do not commit environment files,
  tokens, passwords, deploy hooks, or credential-bearing responses.
- Use Conventional Commits and follow `docs/process/SCM-POLICY.md`.
  Main protection requires a PR and passing checks; do not bypass it.
- Review the complete diff and test output, not just an AI completion summary.

This file is guidance for a future Claude session. Its presence does not claim that
Claude was installed, signed in, or used for the current increment.
