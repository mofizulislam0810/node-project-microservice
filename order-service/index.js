// Initialize tracing FIRST
require('./tracing');

const express = require('express');
const mongoose = require('mongoose');
const { Kafka } = require('kafkajs');
const Order = require('./models/Order');

const { createClient } = require('redis');
const { register, metricsMiddleware, ordersCreated, cacheHits, cacheMisses, kafkaMessages } = require('./metrics');

const app = express();
const PORT = process.env.PORT || 3002;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/order-db';
const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = process.env.REDIS_PORT || 6379;

app.use(express.json());
app.use(metricsMiddleware);

// Connect to MongoDB
mongoose.connect(MONGO_URI)
    .then(() => console.log('Order Service connected to MongoDB'))
    .catch(err => console.error('Order Service MongoDB connection error:', err));

// Redis Setup
const redisClient = createClient({
    url: `redis://${REDIS_HOST}:${REDIS_PORT}`
});

redisClient.on('error', (err) => console.log('Redis Client Error', err));

(async () => {
    await redisClient.connect();
    console.log('Order Service connected to Redis');
})();

// Kafka Setup
const kafka = new Kafka({
    clientId: 'order-service',
    brokers: [KAFKA_BROKER],
});
const producer = kafka.producer();

const runProducer = async () => {
    await producer.connect();
    console.log('Kafka Producer connected');
};
runProducer().catch(console.error);

// Routes
app.post('/orders', async (req, res) => {
    try {
        const { userId, productId, quantity } = req.body;
        const tenantId = req.header('X-Tenant-ID');

        if (!tenantId) {
            return res.status(400).json({ error: 'X-Tenant-ID header is required' });
        }

        // Verify product exists via gRPC
        const { getProduct } = require('./grpcClient');
        try {
            const product = await getProduct(productId);
            console.log('Product verified via gRPC:', product);
        } catch (error) {
            console.error('gRPC Error:', error);
            return res.status(404).json({ error: 'Product not found or service unavailable' });
        }

        const order = new Order({ userId, productId, quantity, tenantId });
        await order.save();

        // Publish event to Kafka
        await producer.send({
            topic: 'order_created',
            messages: [
                { value: JSON.stringify({ orderId: order._id, userId, productId, quantity, tenantId }) },
            ],
        });

        ordersCreated.inc();
        kafkaMessages.inc({ topic: 'order_created' });

        res.status(201).json({ message: 'Order created and event published', orderId: order._id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/orders/:orderId', async (req, res) => {
    const { orderId } = req.params;
    const tenantId = req.header('X-Tenant-ID');

    if (!tenantId) {
        return res.status(400).json({ error: 'X-Tenant-ID header is required' });
    }

    try {
        // Check cache
        const cachedOrder = await redisClient.get(orderId);
        if (cachedOrder) {
            console.log('Cache Hit');
            cacheHits.inc();
            return res.json(JSON.parse(cachedOrder));
        }

        console.log('Cache Miss');
        cacheMisses.inc();
        const order = await Order.findOne({ _id: orderId, tenantId });
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        // Save to cache
        await redisClient.set(orderId, JSON.stringify(order), {
            EX: 3600 // Expire in 1 hour
        });

        res.json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Health check endpoints
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'order-service' });
});

app.get('/ready', (req, res) => {
    const isReady = mongoose.connection.readyState === 1 && redisClient.isReady;
    res.status(isReady ? 200 : 503).json({
        status: isReady ? 'ready' : 'not ready',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        redis: redisClient.isReady ? 'connected' : 'disconnected'
    });
});

// Metrics endpoint
app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
});

const server = app.listen(PORT, () => {
    console.log(`Order Service running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(async () => {
        await producer.disconnect();
        await redisClient.quit();
        await mongoose.connection.close();
        console.log('Order Service shut down gracefully');
    });
});
