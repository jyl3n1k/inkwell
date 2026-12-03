# Workshop 22 — accounts and feed authors

## Scope and AI disclosure

Implemented with **Codex**, not Claude, as explicitly directed by the user on
December 2, 2026. `CLAUDE.md` retains the workshop's filename and records the real
project rules. No Claude installation, conversation, or human review is fabricated.

The workshop exercise requires the implemented increment, verification, a pushed
commit, and a screenshot of `git log --oneline`. The reference implementation is
a comparison point, not a requirement to overwrite existing fixes.

## Plan and review decisions

1. Inspect current authentication, DTOs, client storage/navigation, tests, and CI.
2. Add regression tests before changing the public auth response. Reuse the existing
   wrong-password regression because this repository already imports the logger.
3. Route register/login user payloads through `toPublicUser()`; preserve authentication
   and repository boundaries. Do not change the rate limiter or dependencies.
4. Add a shared auth provider, registration form following LoginForm, reactive navigation,
   guarded writing/expired-token handling, safe stored-user loading, and author/date cards.
5. Keep the existing feed failure handling and add regression coverage for it.
6. Verify all checks, the missing-import mutation, actual HTTP JSON, and UI workflows;
   inspect the complete diff, commit/push, capture history, and verify hosted behavior.

Codex reviewed the plan and implementation. User authorization covers this work; no
separate personal line-by-line review is inferred. Accepted: existing DTO and UI patterns,
public-field allowlisting, shared auth state, and meaningful regression tests. Adapted:
the existing isolated E2E ports (4001/5174) and all three existing viewport sizes remain.
Not pursued: new dependencies, duplicated feed/error fixes, trusting body author IDs,
rate-limit changes, or an invented Claude session.

## Behavior and evidence map

| Requirement | Implementation / verification |
| --- | --- |
| Register with name/email/password >= 8 | `RegisterForm`; Accounts component tests and UI E2E |
| Sign in immediately and show server errors | AuthProvider, Accounts tests, duplicate-email case |
| Reactive login/logout navigation | NavBar + provider; register/login/logout tests and E2E |
| Guard `/write`, clear session on publishing 401 | PostEditor; redirect and expired-token tests |
| Feed author and date | PostCard; DOM assertions and each E2E viewport |
| Failed login returns 401 | Existing logger import retained; unit and real route regression |
| Only public auth user fields | `toPublicUser`; exact-shape unit/integration assertions and HTTP probe |
| Corrupt/legacy stored users | Accounts tests; clear invalid pairs and strip private legacy fields |
| Failed feed request | Existing error UI retained; Feed test asserts loading terminates |
| No authorId in publish request | Existing safe body retained; component/E2E checks |

### Rate-limit-safe E2E design

One UI registration and three login requests consume four of the five allowed requests
per ten minutes/IP. One journey uses mobile, tablet, and desktop substeps, each publishing,
checking author/date and layout, reloading, logging out, and logging back in. This keeps
the existing three-viewport coverage without increasing the limiter or relying on test order.
The separate axe accessibility test remains. There are two top-level tests, not a loss
of viewport assertions; the publish journey contains all three viewport substeps.

## Local verification — December 2, 2026 (America/Chicago)

| Check | Actual result |
| --- | --- |
| Privacy tests before DTO fix | 2 failed / 7 passed; existing payload exposed email |
| Server `npm test -- --coverage` | 44 tests passed across 6 suites |
| Client `npx vitest run` | 14 tests passed across 4 files |
| Client `npx eslint .` | Passed |
| Client `npm run build` | Passed |
| Root `npx playwright test --project=chromium` | 2 top-level tests passed; all 3 publish viewport substeps and axe passed |
| Remove logger import temporarily | Both failed-login cases fail with ReferenceError |
| Restore logger import | Both failed-login cases pass |
| Real local register/login HTTP | 201/200; user has exactly id and displayName |
| Real wrong-password HTTP | 401 with Invalid email or password |

The first browser run timed out during server startup. A diagnostic rerun started both
servers and passed in 52 seconds total (publish journey 17 seconds). No timeout, test,
lint, CI, or production rate-limit setting was weakened. The original service already
excluded passwordHash but still returned email; this increment removes that remaining
private field and uses the shared DTO rather than claiming an unfixed hash leak.

### CI audit remediation

The first PR audit discovered a newly disclosed critical cross-spawn advisory
([GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)) and high
React Router advisories. Existing compatible lockfile entries were updated to
cross-spawn 7.1.2 in both projects and React Router/DOM 7.18.7 in the client (including
its cookie-parser patch). No new dependency was added and no audit check was weakened.
Both `npm audit --audit-level=high` commands now exit successfully: client reports zero
vulnerabilities; server retains 18 moderate findings in the Jest/glob/minimatch tooling
tree, with zero high/critical findings. Those moderate findings remain disclosed rather
than forcing a broad/breaking test-framework change into this increment.

Local npm needed the workstation's existing trusted CA bundle for registry access;
TLS verification remained enabled. CI uses its normal certificate configuration.

Raw targeted evidence (test-fixture data only; no real tokens/passwords):

- [Privacy regression before fix](workshop-22/auth-privacy-before.txt)
- [Missing-import mutation](workshop-22/logger-mutation.txt)
- [Restored import](workshop-22/logger-restored.txt)
- [Actual HTTP response summary](workshop-22/auth-response-check.json)
- [Server audit](workshop-22/server-audit.json)
- [Client audit](workshop-22/client-audit.json)

## Commit-history screenshot

The history screenshot and command output are stored in `workshop-22/` after the
implementation commit. They preserve actual `git log --oneline` output; the screenshot
is a browser rendering of that captured command output.

## Delivery

Inkwell's main branch requires a PR and five passing checks; direct pushes are blocked.
Use a single PR for this increment, merge only after those checks pass, then verify the
new staging image and the rebuilt client with registration, publishing, authors, logout,
and login. Production promotion requires the existing protected manual workflow.
Hosted verification results are recorded separately after deployment, not assumed from
local tests or a successful deploy-hook response.
