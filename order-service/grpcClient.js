const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

const PROTO_PATH = path.join(__dirname, 'proto', 'product.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true
});

const productProto = grpc.loadPackageDefinition(packageDefinition).product;

const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_GRPC_URL || 'localhost:50051';

const client = new productProto.ProductService(PRODUCT_SERVICE_URL, grpc.credentials.createInsecure());

const getProduct = (productId) => {
    return new Promise((resolve, reject) => {
        client.GetProduct({ product_id: productId }, (error, response) => {
            if (error) {
                reject(error);
            } else {
                resolve(response);
            }
        });
    });
};

module.exports = { getProduct };
