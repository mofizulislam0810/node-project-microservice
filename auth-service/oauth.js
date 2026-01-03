const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const { oauthLogins } = require('./metrics');

// Serialize user for session
passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (error) {
        done(error, null);
    }
});

// Google OAuth Strategy
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: `${process.env.CALLBACK_URL || 'http://localhost:3000'}/auth/google/callback`,
    },
        async (accessToken, refreshToken, profile, done) => {
            try {
                // Check if user exists
                let user = await User.findOne({ email: profile.emails[0].value });

                if (!user) {
                    // Create new user
                    user = await User.create({
                        username: profile.displayName || profile.emails[0].value.split('@')[0],
                        email: profile.emails[0].value,
                        password: 'oauth-user', // OAuth users don't have passwords
                        oauthProvider: 'google',
                        oauthId: profile.id,
                    });
                }

                oauthLogins.inc({ provider: 'google' });
                return done(null, user);
            } catch (error) {
                return done(error, null);
            }
        }));
}

// GitHub OAuth Strategy
if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    passport.use(new GitHubStrategy({
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: `${process.env.CALLBACK_URL || 'http://localhost:3000'}/auth/github/callback`,
        scope: ['user:email'],
    },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const email = profile.emails && profile.emails[0] ? profile.emails[0].value : `${profile.username}@github.com`;

                // Check if user exists
                let user = await User.findOne({ email });

                if (!user) {
                    // Create new user
                    user = await User.create({
                        username: profile.username || profile.displayName,
                        email,
                        password: 'oauth-user', // OAuth users don't have passwords
                        oauthProvider: 'github',
                        oauthId: profile.id,
                    });
                }

                oauthLogins.inc({ provider: 'github' });
                return done(null, user);
            } catch (error) {
                return done(error, null);
            }
        }));
}

// Generate JWT token for OAuth users
const generateToken = (user) => {
    return jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '24h' }
    );
};

module.exports = { passport, generateToken };
