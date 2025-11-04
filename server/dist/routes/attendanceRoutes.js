"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const attendanceController_js_1 = require("../controllers/attendanceController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = express_1.default.Router();
// FIX: Route definitions are now valid because the underlying handlers have corrected type signatures.
router.get('/', authMiddleware_js_1.protect, attendanceController_js_1.getAllAttendance);
router.get('/my', authMiddleware_js_1.protect, attendanceController_js_1.getMyAttendance);
router.get('/today', authMiddleware_js_1.protect, attendanceController_js_1.getMyTodayAttendance);
router.post('/clockin', authMiddleware_js_1.protect, attendanceController_js_1.clockIn);
router.post('/clockout', authMiddleware_js_1.protect, attendanceController_js_1.clockOut);
router.put('/status', authMiddleware_js_1.protect, attendanceController_js_1.updateAttendanceStatus); // Assumes admin/hr role check inside controller
exports.default = router;
//# sourceMappingURL=attendanceRoutes.js.map