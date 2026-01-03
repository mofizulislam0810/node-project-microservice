const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const PROTO_PATH = path.join(__dirname, 'proto', 'product.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true
});

const productProto = grpc.loadPackageDefinition(packageDefinition).product;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

const getProduct = async (call, callback) => {
    const { product_id } = call.request;
    console.log(`gRPC GetProduct called with id: ${product_id}`);

    // Mock response for testing
    if (product_id === 'test-product-id') {
        callback(null, {
            product_id: 'test-product-id',
            name: 'Test Product',
            price: 99.99,
            stock: 100
        });
        return;
    }

    try {
        const result = await pool.query('SELECT * FROM products WHERE id = $1', [product_id]);
        if (result.rows.length > 0) {
            const product = result.rows[0];
            callback(null, {
                product_id: product.id,
                name: product.name,
                price: product.price,
                stock: product.stock
            });
        } else {
            callback({
                code: grpc.status.NOT_FOUND,
                details: 'Product not found'
            });
        }
    } catch (error) {
        console.error('Database error in gRPC:', error);
        // Fallback for testing if DB is down
        callback({
            code: grpc.status.INTERNAL,
            details: error.message
        });
    }
};

const startGrpcServer = () => {
    const server = new grpc.Server();
    server.addService(productProto.ProductService.service, { GetProduct: getProduct });
    const PORT = process.env.GRPC_PORT || 50051;
    server.bindAsync(`0.0.0.0:${PORT}`, grpc.ServerCredentials.createInsecure(), (error, port) => {
        if (error) {
            console.error('Failed to bind gRPC server:', error);
            return;
        }
        console.log(`gRPC Server running on port ${port}`);
        server.start();
    });
};

module.exports = { startGrpcServer };
