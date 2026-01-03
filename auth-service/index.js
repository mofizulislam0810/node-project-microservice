// Initialize tracing FIRST - must be before any other imports
require('./tracing');

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
require('dotenv').config();
const User = require('./models/User');
const { verifyRefreshToken } = require('./utils/jwt');
const { authenticate } = require('./middleware/auth');
const { passport, generateToken } = require('./oauth');
const { register, metricsMiddleware, userRegistrations, loginAttempts } = require('./metrics');

const app = express();
const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/auth-db';

app.use(express.json());
app.use(metricsMiddleware);

// Session configuration for OAuth
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-session-secret',
    resave: false,
    saveUninitialized: false,
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Connect to MongoDB
mongoose.connect(MONGO_URI)
    .then(() => console.log('Auth Service connected to MongoDB'))
    .catch(err => console.error('Auth Service MongoDB connection error:', err));

// Routes

/**
 * POST /register
 * Register a new user with hashed password and return JWT tokens
 */
app.post('/register', async (req, res) => {
    try {
        const { username, password, email, tenantId } = req.body;

        // Validate input
        if (!username || !password || !tenantId) {
            return res.status(400).json({ error: 'Username, password, and tenantId are required' });
        }

        // Check if user already exists within the tenant
        const existingUser = await User.findOne({ username, tenantId });
        if (existingUser) {
            return res.status(400).json({ error: 'Username already exists in this tenant' });
        }

        // Create new user (password will be hashed by pre-save hook)
        const user = new User({ username, password, email, tenantId });
        await user.save();

        // Generate tokens
        const accessToken = user.generateAccessToken();
        const refreshToken = await user.generateRefreshToken();

        userRegistrations.inc();

        res.status(201).json({
            message: 'User registered successfully',
            user: {
                id: user._id,
                username: user.username,
                tenantId: user.tenantId
            },
            accessToken,
            refreshToken
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /login
 * Authenticate user and return JWT tokens
 */
app.post('/login', async (req, res) => {
    try {
        const { username, password, tenantId } = req.body;

        // Validate input
        if (!username || !password || !tenantId) {
            return res.status(400).json({ error: 'Username, password, and tenantId are required' });
        }

        // Find user
        const user = await User.findOne({ username, tenantId });
        if (!user) {
            loginAttempts.inc({ status: 'failure' });
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Compare password
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            loginAttempts.inc({ status: 'failure' });
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate tokens
        const accessToken = user.generateAccessToken();
        const refreshToken = await user.generateRefreshToken();

        loginAttempts.inc({ status: 'success' });

        res.json({
            message: 'Login successful',
            user: {
                id: user._id,
                username: user.username,
                tenantId: user.tenantId
            },
            accessToken,
            refreshToken
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /refresh
 * Generate new access token using refresh token
 */
app.post('/refresh', async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({ error: 'Refresh token is required' });
        }

        // Verify refresh token
        let decoded;
        try {
            decoded = verifyRefreshToken(refreshToken);
        } catch (error) {
            return res.status(401).json({ error: 'Invalid or expired refresh token' });
        }

        // Find user and verify token matches
        const user = await User.findById(decoded.userId);
        if (!user || user.refreshToken !== refreshToken) {
            return res.status(401).json({ error: 'Invalid refresh token' });
        }

        // Generate new access token
        const accessToken = user.generateAccessToken();

        // Optional: Rotate refresh token for better security
        const newRefreshToken = await user.generateRefreshToken();

        res.json({
            accessToken,
            refreshToken: newRefreshToken
        });
    } catch (error) {
        console.error('Refresh token error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /logout
 * Invalidate refresh token (requires authentication)
 */
app.post('/logout', authenticate, async (req, res) => {
    try {
        // Clear refresh token from database
        const user = await User.findById(req.user.userId);
        if (user) {
            user.refreshToken = null;
            await user.save();
        }

        res.json({ message: 'Logout successful' });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /me
 * Get current user information (protected route example)
 */
app.get('/me', authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select('-password -refreshToken');
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                tenantId: user.tenantId,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: error.message });
    }
});

// OAuth Routes
app.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get('/google/callback',
    passport.authenticate('google', { failureRedirect: '/login' }),
    (req, res) => {
        const token = generateToken(req.user);
        res.json({ message: 'Google login successful', token, user: { id: req.user._id, username: req.user.username } });
    }
);

app.get('/github', passport.authenticate('github', { scope: ['user:email'] }));

app.get('/github/callback',
    passport.authenticate('github', { failureRedirect: '/login' }),
    (req, res) => {
        const token = generateToken(req.user);
        res.json({ message: 'GitHub login successful', token, user: { id: req.user._id, username: req.user.username } });
    }
);

// Health check endpoints
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'auth-service' });
});

app.get('/ready', (req, res) => {
    const isReady = mongoose.connection.readyState === 1;
    res.status(isReady ? 200 : 503).json({
        status: isReady ? 'ready' : 'not ready',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
});

// Metrics endpoint
app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
});

if (process.env.NODE_ENV !== 'test') {
    const server = app.listen(PORT, () => {
        console.log(`Auth Service running on port ${PORT}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
        console.log('SIGTERM signal received: closing HTTP server');
        server.close(() => {
            mongoose.connection.close(false, () => {
                console.log('MongoDB connection closed');
            });
        });
    });
}

module.exports = app;
