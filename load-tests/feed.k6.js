import http from "k6/http";
import { check, fail, sleep } from "k6";

const BASE_URL = (__ENV.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

export const options = {
  vus: 20,
  duration: "30s",
  thresholds: {
    // Only measured feed traffic contributes to the latency threshold.
    "http_req_duration{phase:feed}": ["p(95)<500"],
    checks: ["rate==1"],
    "http_req_failed{phase:feed}": ["rate==0"],
  },
};

export function setup() {
  const response = http.get(`${BASE_URL}/api/health`, {
    timeout: "120s",
    tags: { phase: "warmup" },
  });
  if (response.status !== 200) fail("Health warm-up failed; aborting measured load");
}

export default function () {
  const response = http.get(`${BASE_URL}/api/posts`, { tags: { phase: "feed" } });
  check(response, { "status is 200": (r) => r.status === 200 });
  sleep(1);
}
