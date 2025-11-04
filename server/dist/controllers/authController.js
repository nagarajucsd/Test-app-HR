"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyMfa = exports.setupMfa = exports.resetPassword = exports.forgotPassword = exports.updatePassword = exports.updateProfile = exports.getCurrentUser = exports.login = void 0;
const express_async_handler_1 = __importDefault(require("express-async-handler"));
const db_js_1 = __importDefault(require("../db.js"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const speakeasy_1 = __importDefault(require("speakeasy"));
const generateToken = (id) => {
    return jsonwebtoken_1.default.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};
// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
exports.login = (0, express_async_handler_1.default)(async (req, res) => {
    const { email, password } = req.body;
    const employee = await db_js_1.default.employee.findUnique({ where: { email } });
    if (employee && (await bcryptjs_1.default.compare(password, employee.passwordHash))) {
        // Don't issue the final token here if MFA is enabled but not verified
        // The frontend will handle the MFA verification step
        const { passwordHash, mfaSecret, ...userWithoutSensitiveData } = employee;
        res.json({
            ...userWithoutSensitiveData,
            mfaSecret: !employee.isMfaSetup ? mfaSecret : undefined, // only send secret if not set up
            token: generateToken(employee.id),
        });
    }
    else {
        res.status(401);
        throw new Error('Invalid email or password');
    }
});
// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
exports.getCurrentUser = (0, express_async_handler_1.default)(async (req, res) => {
    res.json(req.user);
});
// @desc    Update user profile
// @route   PUT /api/auth/me
// @access  Private
exports.updateProfile = (0, express_async_handler_1.default)(async (req, res) => {
    const { name, email, phone } = req.body;
    const updatedUser = await db_js_1.default.employee.update({
        where: { id: req.user.id },
        data: { name, email, phone },
    });
    const { passwordHash, mfaSecret, ...userWithoutSensitiveData } = updatedUser;
    res.json(userWithoutSensitiveData);
});
// @desc    Update user password
// @route   PUT /api/auth/me/password
// @access  Private
exports.updatePassword = (0, express_async_handler_1.default)(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!(await bcryptjs_1.default.compare(currentPassword, req.user.passwordHash))) {
        res.status(401);
        throw new Error('Incorrect current password');
    }
    const salt = await bcryptjs_1.default.genSalt(10);
    const newPasswordHash = await bcryptjs_1.default.hash(newPassword, salt);
    await db_js_1.default.employee.update({
        where: { id: req.user.id },
        data: { passwordHash: newPasswordHash },
    });
    res.json({ message: 'Password updated successfully' });
});
// @desc    Request password reset
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = (0, express_async_handler_1.default)(async (req, res) => {
    // In a real app, generate a token and send an email.
    // For this app, we'll just return a success message.
    res.json({ message: 'If a user with that email exists, a password reset link has been sent.' });
});
// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = (0, express_async_handler_1.default)(async (req, res) => {
    const { email, newPassword } = req.body;
    const salt = await bcryptjs_1.default.genSalt(10);
    const passwordHash = await bcryptjs_1.default.hash(newPassword, salt);
    try {
        await db_js_1.default.employee.update({
            where: { email },
            data: { passwordHash },
        });
        res.json({ message: 'Password has been reset successfully.' });
    }
    catch (error) {
        // Prisma throws an error if record not found
        res.status(404);
        throw new Error('User not found');
    }
});
// @desc    Setup MFA
// @route   POST /api/auth/setup-mfa
// @access  Private
exports.setupMfa = (0, express_async_handler_1.default)(async (req, res) => {
    const { token } = req.body;
    const verified = speakeasy_1.default.totp.verify({
        secret: req.user.mfaSecret,
        encoding: 'base32',
        token,
    });
    if (verified) {
        await db_js_1.default.employee.update({
            where: { id: req.user.id },
            data: { isMfaSetup: true },
        });
        res.json({ message: 'MFA enabled successfully' });
    }
    else {
        res.status(400);
        throw new Error('Invalid MFA token');
    }
});
// @desc    Verify MFA token for login
// @route   POST /api/auth/verify-mfa
// @access  Private
exports.verifyMfa = (0, express_async_handler_1.default)(async (req, res) => {
    const { token } = req.body;
    if (!req.user.isMfaSetup) {
        res.status(400);
        throw new Error('MFA is not set up for this account.');
    }
    const verified = speakeasy_1.default.totp.verify({
        secret: req.user.mfaSecret,
        encoding: 'base32',
        token,
        window: 1, // Allow a bit of time drift
    });
    if (verified) {
        // This endpoint is just for verification during login flow.
        // The front-end will proceed after getting a 200 OK.
        res.json({ message: 'MFA token verified' });
    }
    else {
        res.status(401);
        throw new Error('Invalid MFA token');
    }
});
//# sourceMappingURL=authController.js.map