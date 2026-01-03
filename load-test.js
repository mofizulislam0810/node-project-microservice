import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    stages: [
        { duration: '30s', target: 20 }, // ramp up to 20 users
        { duration: '1m', target: 20 },  // stay at 20 users
        { duration: '30s', target: 0 },  // ramp down to 0 users
    ],
    thresholds: {
        http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    },
};

export default function () {
    const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000/api/v1';

    // 1. Health Check
    const healthRes = http.get(`${BASE_URL}/health`);
    check(healthRes, {
        'health status is 200': (r) => r.status === 200,
    });

    // 2. Get Products (if available)
    const productsRes = http.get(`${BASE_URL}/products`);
    check(productsRes, {
        'products status is 200': (r) => r.status === 200,
    });

    sleep(1);
}
