import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:5000';
const DEALER_ID = __ENV.DEALER_ID || 'SHR-BLR-01';
const DEALER_PW = __ENV.DEALER_PW || '';

export const options = {
  scenarios: {
    marketplace_readers: {
      executor: 'ramping-vus',
      startVUs: 50,
      stages: [
        { duration: '15s', target: 1000 },
        { duration: '30s', target: 1000 },
        { duration: '10s', target: 0 },
      ],
      exec: 'browseFeeds',
    },
    simultaneous_uploads: {
      executor: 'constant-vus',
      vus: 100,
      duration: '20s',
      exec: 'uploadMedia',
    },
  },
  thresholds: {
    'http_req_duration{scenario:marketplace_readers}': ['p(95)<500'],
    'http_req_failed{scenario:marketplace_readers}': ['rate<0.01'],
  },
};

export function setup() {
  if (!DEALER_PW) return { token: '' };
  const res = http.post(`${BASE_URL}/api/showroom/login`, JSON.stringify({
    showroom_id: DEALER_ID,
    password: DEALER_PW,
  }), { headers: { 'Content-Type': 'application/json' } });
  const body = res.json();
  return { token: (body && body.token) || '' };
}

export function browseFeeds() {
  const res = http.get(`${BASE_URL}/api/public/vehicles?limit=24`);
  check(res, {
    'feed 200': (r) => r.status === 200,
  });
  sleep(0.3);
}

export function uploadMedia(data) {
  if (!data || !data.token) {
    sleep(0.5);
    return;
  }
  const presign = http.post(`${BASE_URL}/api/uploads/presign`, '{}', {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.token}`,
    },
  });
  check(presign, { 'presign 200': (r) => r.status === 200 });
  sleep(0.5);
}
