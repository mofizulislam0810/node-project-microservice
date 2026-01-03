const client = require('prom-client');

// Create a Registry
const register = new client.Registry();

// Add default metrics
client.collectDefaultMetrics({ register });

// Custom metrics
const notificationsSent = new client.Counter({
    name: 'notifications_sent_total',
    help: 'Total number of notifications sent',
    registers: [register],
});

const kafkaMessagesConsumed = new client.Counter({
    name: 'kafka_messages_consumed_total',
    help: 'Total number of Kafka messages consumed',
    labelNames: ['topic'],
    registers: [register],
});

const processingDuration = new client.Histogram({
    name: 'notification_processing_duration_seconds',
    help: 'Duration of notification processing in seconds',
    buckets: [0.1, 0.5, 1, 2, 5],
    registers: [register],
});

module.exports = {
    register,
    notificationsSent,
    kafkaMessagesConsumed,
    processingDuration,
};
