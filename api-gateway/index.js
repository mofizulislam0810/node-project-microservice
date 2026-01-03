// Initialize tracing FIRST - must be before any other imports
require('./tracing');

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Kafka } = require('kafkajs');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const csurf = require('csurf');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const { register, metricsMiddleware } = require('./metrics');

const app = express();
app.use(helmet()); // Security hardening
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;
const KAFKA_BROKER = process.env.KAFKA_BROKER || 'kafka:29092';

// Kafka Setup for real-time notifications
const kafka = new Kafka({
  clientId: 'api-gateway-ws',
  brokers: [KAFKA_BROKER],
});

const consumer = kafka.consumer({ groupId: 'api-gateway-group' });

const runKafkaConsumer = async () => {
  await consumer.connect();
  console.log('API Gateway Kafka Consumer connected');
  await consumer.subscribe({ topic: 'order_created', fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const orderData = JSON.parse(message.value.toString());
      console.log('Pushing real-time notification for order:', orderData.orderId);
      io.emit('order_notification', orderData);
    },
  });
};

runKafkaConsumer().catch(err => console.error('Kafka Consumer Error:', err));

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('A client connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Metrics middleware (should be early in the chain)
app.use(metricsMiddleware);

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes'
});

// Apply rate limiting to all requests
app.use(limiter);
app.use(cookieParser('your-secret-key'));

const csrfProtection = csurf({ cookie: { signed: true } });
app.use(csrfProtection);

// Tenant ID extraction and propagation middleware
app.use((req, res, next) => {
  const tenantId = req.header('X-Tenant-ID');
  if (tenantId) {
    req.tenantId = tenantId;
  }
  next();
});

// Serve static files for the test client
app.get('/test-ws', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

/**
 * @swagger
 * /api/v1/health:
 *   get:
 *     summary: Health check endpoint
 *     description: Returns the health status of the API Gateway
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: healthy
 */
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'healthy' });
});

/**
 * @swagger
 * /api/v1/ready:
 *   get:
 *     summary: Readiness check endpoint
 *     description: Returns whether the API Gateway is ready to serve traffic
 *     responses:
 *       200:
 *         description: Service is ready
 */
app.get('/api/v1/ready', (req, res) => {
  res.json({ status: 'ready' });
});

/**
 * @swagger
 * /api/v1/metrics:
 *   get:
 *     summary: Prometheus metrics endpoint
 *     description: Returns Prometheus-formatted metrics
 *     responses:
 *       200:
 *         description: Metrics data
 */
app.get('/api/v1/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

/**
 * @swagger
 * /api/v1/csrf-token:
 *   get:
 *     summary: Get CSRF token
 *     description: Returns a CSRF token for subsequent requests
 *     responses:
 *       200:
 *         description: CSRF token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 csrfToken:
 *                   type: string
 */
app.get('/api/v1/csrf-token', csrfProtection, (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});

// Swagger API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Proxy Routes
/**
 * @swagger
 * /api/v1/auth:
 *   post:
 *     summary: Authentication routes
 *     description: Proxy to auth-service
 */
app.use('/api/v1/auth', createProxyMiddleware({
  target: process.env.AUTH_SERVICE_URL || 'http://auth-service:3001',
  changeOrigin: true,
  pathRewrite: {
    '^/api/v1/auth': '', // remove /api/v1/auth prefix when forwarding
  },
  onProxyReq: (proxyReq, req, res) => {
    if (req.tenantId) {
      proxyReq.setHeader('X-Tenant-ID', req.tenantId);
    }
  }
}));

/**
 * @swagger
 * /api/v1/orders:
 *   post:
 *     summary: Order management routes
 *     description: Proxy to order-service
 */
app.use('/api/v1/orders', createProxyMiddleware({
  target: process.env.ORDER_SERVICE_URL || 'http://order-service:3002',
  changeOrigin: true,
  pathRewrite: {
    '^/api/v1/orders': '', // remove /api/v1/orders prefix when forwarding
  },
  onProxyReq: (proxyReq, req, res) => {
    if (req.tenantId) {
      proxyReq.setHeader('X-Tenant-ID', req.tenantId);
    }
  }
}));

/**
 * @swagger
 * /api/v1/products:
 *   get:
 *     summary: Product management routes
 *     description: Proxy to product-service
 */
app.use('/api/v1/products', createProxyMiddleware({
  target: process.env.PRODUCT_SERVICE_URL || 'http://product-service:3003',
  changeOrigin: true,
  pathRewrite: {
    '^/api/v1/products': '', // remove /api/v1/products prefix when forwarding
  },
  onProxyReq: (proxyReq, req, res) => {
    if (req.tenantId) {
      proxyReq.setHeader('X-Tenant-ID', req.tenantId);
    }
  }
}));

server.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
  console.log(`Swagger UI available at http://localhost:${PORT}/api-docs`);
  console.log(`Metrics available at http://localhost:${PORT}/metrics`);
  console.log(`WebSocket test client available at http://localhost:${PORT}/test-ws`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing server');
  await consumer.disconnect();
  server.close(() => {
    console.log('Server closed');
  });
});
