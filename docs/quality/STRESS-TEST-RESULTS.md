# Inkwell stress test results

## Observed result

On November 27, 2026, staging completed 5,930 feed requests without HTTP errors
or failed status checks while ramping toward 300 virtual users. Response latency
degraded substantially: overall P95 was 3,701.63 ms and P99 was 4,211.93 ms.
The error-producing breaking point was not reached by this profile.

Sustained five-second-window P95 above the load test's 500 ms reference began
around 50–55 seconds, with approximately 73–83 users. An earlier isolated window
at 25–30 seconds also exceeded 500 ms but recovered immediately; it is not a
capacity limit. At the final 115–120-second window, P95 recovered to 167.58 ms.

## Target and method

| Setting | Value |
| --- | --- |
| Target | `https://inkwell-staging-hfrz.onrender.com/api/posts` |
| Image SHA | `1fc502c9ab3b534247bbec50aec104d62385a86e` |
| Image digest | `sha256:d4e3b43274a6cc942fd6c1914e2948d9ab53fb939ce3a9ff2e59b9a7df79b972` |
| Service and region | Render free web service, Oregon |
| Data | Shared free PostgreSQL; one verification account and one short post |
| Load generator | Local Windows machine, America/Chicago, k6 2.4.0 |
| Initial state | Awake after smoke, load, and client verification |
| Profile | Four 30-second ramps to 20, 100, 300, and zero users |
| Think time | One second per iteration |
| Duration including drain | Approximately 120.8 seconds |
| Requested peak / sampled peak | 300 / 299 virtual users |

There is no pass/fail threshold on the stress script. Five-second and stage
boundaries use the first one-second user sample minus one second as the start,
so their alignment is approximate within about one second. Requests are grouped
by completion time. Network latency is included.

## Measurements

| Measurement | Result |
| --- | --- |
| Requests / throughput | 5,930 / 49.08 requests per second |
| Failed HTTP requests / status checks | 0 / 0 |
| Mean / median response time | 1,182.67 / 537.06 ms |
| P95 / P99 response time | 3,701.63 / 4,211.93 ms |
| Maximum response time | 4,599.54 ms |
| Downloaded / uploaded | Approximately 5.1 MB / 773 kB |

| Approximate stage | Requests | P95 ms | P99 ms |
| --- | --- | --- | --- |
| 0–30 seconds, ramp to 20 | 265 | 279.67 | 685.72 |
| 30–60 seconds, ramp to 100 | 1,481 | 528.13 | 759.32 |
| 60–90 seconds, ramp to 300 | 2,185 | 3,716.03 | 4,408.59 |
| 90–120 seconds, ramp down | 1,999 | 3,883.94 | 4,184.21 |

The ramp-down stage includes requests already queued during peak load, which
explains its high aggregate latency even though the final windows recover.

## Resource evidence and interpretation

Render's 30-second samples across the surrounding six-minute window recorded
peak staging CPU usage of 0.1125 CPU and memory of about 95.6 MiB, with reported
limits of 0.15 CPU and 512 MiB. The coarse samples do not establish which resource
caused individual slow requests. Database connection metrics and application
profiling were not collected, so a server or database bottleneck is not proven.

Keep the current 20-user expected-traffic test informational while collecting
more runs. Investigate sustained latency around 80–100 users with finer CPU,
event-loop, database connection, and query measurements before selecting a
production capacity target. Do not treat zero errors as acceptable performance
at 300 users.

## Evidence and reproduction

- [k6 stress summary](../testing/workshop-21-evidence/stress-summary.json)
- [Stage and five-second analysis](../testing/workshop-21-evidence/stress-stage-analysis.json)
- [Render staging metrics](../testing/workshop-21-evidence/render-staging-metrics.json)
- [Expected-traffic load summary](../testing/workshop-21-evidence/load-summary.json):
  524 measured feed requests, no failures, P95 484.42 ms; all thresholds passed.
- [Run commands](../testing/WORKSHOP-21.md#run-performance-experiments)

The raw 23.9 MB time series is retained locally at
`%TEMP%/inkwell-stress-time-series.jsonl`; the committed aggregate files contain
the measurements needed for this report. Reproduce only against staging or
local infrastructure, never production.
