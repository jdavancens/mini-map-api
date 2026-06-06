import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = __ENV.API_URL || 'http://localhost:8080';
const token = __ENV.DEV_ACCESS_TOKEN || 'pk.dev.minimapapi.token';
const tilePath = '/v4/demo.parks/10/163/395.mvt';

export const options = {
  stages: [
    { duration: '15s', target: 20 },
    { duration: '30s', target: 50 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const res = http.get(`${baseUrl}${tilePath}?access_token=${token}`);

  check(res, {
    'status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'nginx cache header present': (r) => r.headers['X-Cache-Status'] !== undefined,
  });

  sleep(0.1);
}
