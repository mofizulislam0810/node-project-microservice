const axios = require('axios');

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth-service:3001';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:3003';
const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL || 'http://order-service:3002';

const resolvers = {
    Query: {
        me: async (_, __, { token, tenantId }) => {
            const response = await axios.get(`${AUTH_SERVICE_URL}/me`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'X-Tenant-ID': tenantId
                }
            });
            const user = response.data.user;
            return { ...user, id: user.id || user._id };
        },
        products: async (_, __, { tenantId }) => {
            const response = await axios.get(`${PRODUCT_SERVICE_URL}/products`, {
                headers: { 'X-Tenant-ID': tenantId }
            });
            return response.data.map(p => ({ ...p, id: p.id || p._id }));
        },
        product: async (_, { id }, { tenantId }) => {
            const response = await axios.get(`${PRODUCT_SERVICE_URL}/products/${id}`, {
                headers: { 'X-Tenant-ID': tenantId }
            });
            const p = response.data;
            return { ...p, id: p.id || p._id };
        },
        searchProducts: async (_, { query }, { tenantId }) => {
            const response = await axios.get(`${PRODUCT_SERVICE_URL}/products/search`, {
                params: { q: query },
                headers: { 'X-Tenant-ID': tenantId }
            });
            return response.data.map(p => ({ ...p, id: p.id || p._id }));
        },
        order: async (_, { id }, { tenantId }) => {
            const response = await axios.get(`${ORDER_SERVICE_URL}/orders/${id}`, {
                headers: { 'X-Tenant-ID': tenantId }
            });
            const o = response.data;
            return { ...o, id: o.id || o._id };
        }
    },
    Mutation: {
        login: async (_, { username, password, tenantId }) => {
            const response = await axios.post(`${AUTH_SERVICE_URL}/login`, {
                username,
                password,
                tenantId
            });
            const data = response.data;
            if (data.user) {
                data.user.id = data.user.id || data.user._id;
            }
            return data;
        },
        register: async (_, { username, password, email, tenantId }) => {
            const response = await axios.post(`${AUTH_SERVICE_URL}/register`, {
                username,
                password,
                email,
                tenantId
            });
            const data = response.data;
            if (data.user) {
                data.user.id = data.user.id || data.user._id;
            }
            return data;
        },
        createProduct: async (_, args, { tenantId }) => {
            const response = await axios.post(`${PRODUCT_SERVICE_URL}/products`, args, {
                headers: { 'X-Tenant-ID': tenantId }
            });
            const p = response.data;
            return { ...p, id: p.id || p._id };
        },
        createOrder: async (_, args, { tenantId }) => {
            const response = await axios.post(`${ORDER_SERVICE_URL}/orders`, args, {
                headers: { 'X-Tenant-ID': tenantId }
            });
            // The order service returns { message, orderId }
            return { id: response.data.orderId, ...args };
        }
    }
};

module.exports = resolvers;
