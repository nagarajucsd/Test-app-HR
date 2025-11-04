"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const authController_js_1 = require("../controllers/authController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = express_1.default.Router();
router.post('/login', authController_js_1.login);
router.post('/forgot-password', authController_js_1.forgotPassword);
router.post('/reset-password', authController_js_1.resetPassword);
// MFA Routes - Protected so only the logged-in user can set up/verify their own MFA
// FIX: Route definitions are now valid because the underlying handlers have corrected type signatures.
router.post('/setup-mfa', authMiddleware_js_1.protect, authController_js_1.setupMfa);
router.post('/verify-mfa', authMiddleware_js_1.protect, authController_js_1.verifyMfa);
router.route('/me')
    .get(authMiddleware_js_1.protect, authController_js_1.getCurrentUser)
    .put(authMiddleware_js_1.protect, authController_js_1.updateProfile);
router.put('/me/password', authMiddleware_js_1.protect, authController_js_1.updatePassword);
exports.default = router;
//# sourceMappingURL=authRoutes.js.map