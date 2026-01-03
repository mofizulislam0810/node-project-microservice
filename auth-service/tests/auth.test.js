const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../index');
const User = require('../models/User');

describe('Auth Service Integration Tests', () => {
    beforeAll(async () => {
        // Connect to a test database
        const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/auth-test-db';
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10000 });
        }
    }, 15000);

    afterAll(async () => {
        // Clean up and close connection
        if (mongoose.connection.readyState !== 0) {
            await User.deleteMany({});
            await mongoose.connection.close();
        }
    }, 15000);

    beforeEach(async () => {
        await User.deleteMany({});
    });

    describe('POST /register', () => {
        it('should register a new user successfully', async () => {
            const userData = {
                username: 'testuser',
                password: 'password123',
                email: 'test@example.com',
                tenantId: 'tenant-1'
            };

            const response = await request(app)
                .post('/register')
                .send(userData);

            expect(response.status).toBe(201);
            expect(response.body.message).toBe('User registered successfully');
            expect(response.body.user.username).toBe(userData.username);
            expect(response.body).toHaveProperty('accessToken');
            expect(response.body).toHaveProperty('refreshToken');
        });

        it('should return 400 if required fields are missing', async () => {
            const response = await request(app)
                .post('/register')
                .send({ username: 'testuser' });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Username, password, and tenantId are required');
        });
    });

    describe('POST /login', () => {
        it('should login successfully with correct credentials', async () => {
            // First register a user
            const userData = {
                username: 'loginuser',
                password: 'password123',
                email: 'login@example.com',
                tenantId: 'tenant-1'
            };
            await request(app).post('/register').send(userData);

            const response = await request(app)
                .post('/login')
                .send({
                    username: userData.username,
                    password: userData.password,
                    tenantId: userData.tenantId
                });

            expect(response.status).toBe(200);
            expect(response.body.message).toBe('Login successful');
            expect(response.body).toHaveProperty('accessToken');
            expect(response.body).toHaveProperty('refreshToken');
        });

        it('should return 401 for invalid credentials', async () => {
            const response = await request(app)
                .post('/login')
                .send({
                    username: 'nonexistent',
                    password: 'wrongpassword',
                    tenantId: 'tenant-1'
                });

            expect(response.status).toBe(401);
            expect(response.body.error).toBe('Invalid credentials');
        });
    });

    describe('GET /health', () => {
        it('should return 200 and healthy status', async () => {
            const response = await request(app).get('/health');
            expect(response.status).toBe(200);
            expect(response.body.status).toBe('healthy');
        });
    });
});
