const client = require('prom-client');

// Create a Registry
const register = new client.Registry();

// Add default metrics
client.collectDefaultMetrics({ register });

// Custom metrics
const ordersCreated = new client.Counter({
    name: 'orders_created_total',
    help: 'Total number of orders created',
    registers: [register],
});

const orderValue = new client.Histogram({
    name: 'order_value_dollars',
    help: 'Order value in dollars',
    buckets: [10, 50, 100, 500, 1000, 5000],
    registers: [register],
});

const cacheHits = new client.Counter({
    name: 'cache_hits_total',
    help: 'Total number of cache hits',
    registers: [register],
});

const cacheMisses = new client.Counter({
    name: 'cache_misses_total',
    help: 'Total number of cache misses',
    registers: [register],
});

const kafkaMessages = new client.Counter({
    name: 'kafka_messages_sent_total',
    help: 'Total number of Kafka messages sent',
    labelNames: ['topic'],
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
    ordersCreated,
    orderValue,
    cacheHits,
    cacheMisses,
    kafkaMessages,
};
