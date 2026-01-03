// Initialize tracing FIRST
require('./tracing');

require('dotenv').config();
const { Kafka } = require('kafkajs');
const { notificationsSent, kafkaMessagesConsumed, processingDuration } = require('./metrics');

const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';

const kafka = new Kafka({
    clientId: 'notification-service',
    brokers: [KAFKA_BROKER],
});

const consumer = kafka.consumer({ groupId: 'notification-group' });

const runConsumer = async () => {
    await consumer.connect();
    console.log('Kafka Consumer connected');

    await consumer.subscribe({ topic: 'order_created', fromBeginning: true });

    await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
            const start = Date.now();

            const orderData = JSON.parse(message.value.toString());
            console.log('Received order event:', orderData);

            // Simulate sending notification
            console.log(`Sending notification for order ${orderData.orderId} (Tenant: ${orderData.tenantId}) to user ${orderData.userId}`);

            kafkaMessagesConsumed.inc({ topic });
            notificationsSent.inc();

            const duration = (Date.now() - start) / 1000;
            processingDuration.observe(duration);
        },
    });
};

runConsumer().catch(console.error);

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM signal received: disconnecting consumer');
    await consumer.disconnect();
    console.log('Notification Service shut down gracefully');
});
