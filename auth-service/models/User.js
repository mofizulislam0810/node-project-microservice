const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt');

const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, sparse: true },
    password: { type: String, required: true },
    refreshToken: { type: String, default: null },
    oauthProvider: { type: String, enum: ['google', 'github', null], default: null },
    oauthId: { type: String, default: null },
    tenantId: { type: String, required: true }
}, {
    timestamps: true
});

// Hash password before saving
UserSchema.pre('save', async function (next) {
    // Only hash the password if it has been modified (or is new)
    if (!this.isModified('password')) {
        return next();
    }

    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Method to compare password
UserSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Method to generate access token
UserSchema.methods.generateAccessToken = function () {
    return generateAccessToken(this._id.toString(), this.tenantId);
};

// Method to generate and save refresh token
UserSchema.methods.generateRefreshToken = async function () {
    const refreshToken = generateRefreshToken(this._id.toString(), this.tenantId);
    this.refreshToken = refreshToken;
    await this.save();
    return refreshToken;
};

module.exports = mongoose.model('User', UserSchema);
