const client = require('prom-client');

// Create a Registry
const register = new client.Registry();

// Add default metrics
client.collectDefaultMetrics({ register });

// Custom metrics
const httpRequestCounter = new client.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'],
    registers: [register],
});

const httpRequestDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.1, 0.5, 1, 2, 5],
    registers: [register],
});

const activeRequests = new client.Gauge({
    name: 'http_requests_active',
    help: 'Number of active HTTP requests',
    registers: [register],
});

const circuitBreakerState = new client.Gauge({
    name: 'circuit_breaker_state',
    help: 'Circuit breaker state (0=closed, 1=open, 2=half-open)',
    labelNames: ['service'],
    registers: [register],
});

// Middleware to track metrics
const metricsMiddleware = (req, res, next) => {
    const start = Date.now();
    activeRequests.inc();

    res.on('finish', () => {
        const duration = (Date.now() - start) / 1000;
        const route = req.route ? req.route.path : req.path;

        httpRequestCounter.inc({
            method: req.method,
            route,
            status_code: res.statusCode,
        });

        httpRequestDuration.observe({
            method: req.method,
            route,
            status_code: res.statusCode,
        }, duration);

        activeRequests.dec();
    });

    next();
};

module.exports = {
    register,
    metricsMiddleware,
    httpRequestCounter,
    httpRequestDuration,
    activeRequests,
    circuitBreakerState,
};
