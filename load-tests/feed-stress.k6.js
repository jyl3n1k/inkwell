// Run deliberately against local or staging infrastructure only, never production.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = (__ENV.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

export const options = {
  stages: [
    { duration: "30s", target: 20 },
    { duration: "30s", target: 100 },
    { duration: "30s", target: 300 },
    { duration: "30s", target: 0 },
  ],
};

// No warm-up: this experiment includes behavior when traffic wakes the service.
export default function () {
  const response = http.get(`${BASE_URL}/api/posts`);
  check(response, { "status is 200": (r) => r.status === 200 });
  sleep(1);
}
