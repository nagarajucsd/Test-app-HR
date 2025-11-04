"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.markAsRead = exports.getNotifications = void 0;
const express_async_handler_1 = __importDefault(require("express-async-handler"));
const db_js_1 = __importDefault(require("../db.js"));
// @desc    Get all notifications for a user
// @route   GET /api/notifications
// @access  Private
exports.getNotifications = (0, express_async_handler_1.default)(async (req, res) => {
    // This is a simplified version. A real app might have a more complex notification system.
    const notifications = await db_js_1.default.notification.findMany({
        // where: { employeeId: req.user.id }, // Or notifications could be global
        orderBy: {
            timestamp: 'desc',
        },
        take: 20,
    });
    res.json(notifications);
});
// @desc    Mark notifications as read
// @route   POST /api/notifications/read
// @access  Private
exports.markAsRead = (0, express_async_handler_1.default)(async (req, res) => {
    // In a real app, you might pass IDs to mark specific ones as read.
    // This is a simplified "mark all" endpoint.
    // For now, this logic will live on the client-side as it doesn't persist.
    res.json({ message: 'Notifications marked as read (client-side simulation).' });
});
//# sourceMappingURL=notificationController.js.map