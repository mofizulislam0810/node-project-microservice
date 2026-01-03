// Initialize tracing FIRST
require('./tracing');

require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const productRoutes = require('./routes/productRoutes');
const { createTable } = require('./models/productModel');
const { createIndex } = require('./utils/elasticsearch');
const { register, metricsMiddleware } = require('./metrics');

const app = express();
const port = process.env.PORT || 3003;

// Middleware
app.use(express.json());
app.use(metricsMiddleware);

// Database connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

pool.connect()
    .then(async () => {
        console.log('Connected to PostgreSQL database');
        await createTable(); // Ensure table exists
        await createIndex(); // Ensure Elasticsearch index exists
    })
    .catch(err => console.error('Database connection error:', err));

// Routes
app.get('/', (req, res) => {
    res.send('Product Service is running');
});

app.get('/health', async (req, res) => {
    res.json({ status: 'healthy', service: 'product-service' });
});

app.get('/ready', async (req, res) => {
    try {
        await pool.query('SELECT NOW()');
        res.status(200).json({ status: 'ready', database: 'connected' });
    } catch (error) {
        res.status(503).json({ status: 'not ready', database: 'disconnected', error: error.message });
    }
});

// Metrics endpoint
app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
});

app.use('/products', productRoutes);

// Start server
const server = app.listen(port, () => {
    console.log(`Product Service running on port ${port}`);
    const { startGrpcServer } = require('./grpcServer');
    startGrpcServer();
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(async () => {
        await pool.end();
        console.log('Product Service shut down gracefully');
    });
});
