# Inkwell stress test results

## Execution status

Pending execution as of November 27, 2026. No Render staging service exists yet,
and the local Docker engine was unavailable. The stress script parses with
`k6 inspect`, but no throughput, latency, error rate, or breaking point has been
measured. The workshop's example of errors at 150 users is not an Inkwell result.

## Experiment

Run `load-tests/feed-stress.k6.js` against local Compose or staging only. The
test ramps to 20, 100, 300, and zero virtual users in four 30-second stages,
requests `/api/posts`, and waits one second per user between requests.
It includes cold-start behavior and has no pass/fail threshold. See
[the Workshop 21 runbook](../testing/WORKSHOP-21.md#run-performance-experiments).

## Record after execution

| Measurement | Result |
| --- | --- |
| Run date, target environment, image SHA | Pending |
| Test location, service resources, database size | Pending |
| Service initially asleep or awake | Pending |
| Request count, throughput, duration | Pending |
| P95 and P99 latency | Pending |
| Failed HTTP requests and failed status checks | Pending |
| First observed degradation time and active users | Pending |
| Ramp-down recovery behavior | Pending |
| Correlated CPU, memory, connection, or application error evidence | Pending |
| Raw output location and proposed follow-up | Pending |

Identify an observed bottleneck only with supporting metrics or logs. If no
failure occurs, report that the breaking point was not reached at the tested
profile; do not invent a capacity limit.
