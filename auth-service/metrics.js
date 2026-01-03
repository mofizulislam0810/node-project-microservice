const client = require('prom-client');

// Create a Registry
const register = new client.Registry();

// Add default metrics
client.collectDefaultMetrics({ register });

// Custom metrics
const userRegistrations = new client.Counter({
    name: 'auth_user_registrations_total',
    help: 'Total number of user registrations',
    registers: [register],
});

const loginAttempts = new client.Counter({
    name: 'auth_login_attempts_total',
    help: 'Total number of login attempts',
    labelNames: ['status'], // success or failure
    registers: [register],
});

const oauthLogins = new client.Counter({
    name: 'auth_oauth_logins_total',
    help: 'Total number of OAuth logins',
    labelNames: ['provider'], // google, github
    registers: [register],
});

const httpRequestDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.1, 0.5, 1, 2, 5],
    registers: [register],
});

// Middleware to track metrics
const metricsMiddleware = (req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
        const duration = (Date.now() - start) / 1000;
        const route = req.route ? req.route.path : req.path;

        httpRequestDuration.observe({
            method: req.method,
            route,
            status_code: res.statusCode,
        }, duration);
    });

    next();
};

module.exports = {
    register,
    metricsMiddleware,
    userRegistrations,
    loginAttempts,
    oauthLogins,
};
