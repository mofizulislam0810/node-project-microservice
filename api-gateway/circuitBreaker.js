const CircuitBreaker = require('opossum');
const axios = require('axios');

// Circuit breaker options
const options = {
    timeout: 3000, // If function takes longer than 3 seconds, trigger a failure
    errorThresholdPercentage: 50, // When 50% of requests fail, open the circuit
    resetTimeout: 30000, // After 30 seconds, try again
};

// Create circuit breakers for each service
const authServiceBreaker = new CircuitBreaker(async (url, config) => {
    return axios(url, config);
}, {
    ...options,
    name: 'auth-service',
});

const orderServiceBreaker = new CircuitBreaker(async (url, config) => {
    return axios(url, config);
}, {
    ...options,
    name: 'order-service',
});

const productServiceBreaker = new CircuitBreaker(async (url, config) => {
    return axios(url, config);
}, {
    ...options,
    name: 'product-service',
});

// Fallback responses
authServiceBreaker.fallback(() => ({
    status: 503,
    data: { error: 'Auth service is currently unavailable' }
}));

orderServiceBreaker.fallback(() => ({
    status: 503,
    data: { error: 'Order service is currently unavailable' }
}));

productServiceBreaker.fallback(() => ({
    status: 503,
    data: { error: 'Product service is currently unavailable' }
}));

// Event listeners for monitoring
[authServiceBreaker, orderServiceBreaker, productServiceBreaker].forEach(breaker => {
    breaker.on('open', () => console.log(`Circuit breaker ${breaker.name} opened`));
    breaker.on('halfOpen', () => console.log(`Circuit breaker ${breaker.name} half-opened`));
    breaker.on('close', () => console.log(`Circuit breaker ${breaker.name} closed`));
});

module.exports = {
    authServiceBreaker,
    orderServiceBreaker,
    productServiceBreaker,
};
