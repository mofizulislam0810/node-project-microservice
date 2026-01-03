const swaggerJsdoc = require('swagger-jsdoc');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Microservices API Gateway',
            version: '1.0.0',
            description: 'API Gateway for Node.js Microservices with Auth, Orders, and Products',
            contact: {
                name: 'API Support',
            },
        },
        servers: [
            {
                url: 'http://localhost:3000/api/v1',
                description: 'Development server (v1)',
            },
        ],
        components: {
            securitySchemes: {
                csrfToken: {
                    type: 'apiKey',
                    in: 'header',
                    name: 'x-csrf-token',
                },
            },
        },
    },
    apis: ['./index.js'], // Path to the API docs
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
