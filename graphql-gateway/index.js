require('dotenv').config();
const express = require('express');
const { ApolloServer } = require('apollo-server-express');
const typeDefs = require('./schema');
const resolvers = require('./resolvers');
const cookieParser = require('cookie-parser');

const startServer = async () => {
    const app = express();
    app.use(cookieParser());

    const server = new ApolloServer({
        typeDefs,
        resolvers,
        context: ({ req }) => {
            const token = req.headers.authorization ? req.headers.authorization.split(' ')[1] : '';
            const tenantId = req.headers['x-tenant-id'] || '';
            return { token, tenantId };
        },
    });

    await server.start();
    server.applyMiddleware({ app });

    const PORT = process.env.PORT || 4000;
    app.listen(PORT, () => {
        console.log(`GraphQL Gateway running at http://localhost:${PORT}${server.graphqlPath}`);
    });
};

startServer().catch(err => {
    console.error('Error starting GraphQL server:', err);
});
