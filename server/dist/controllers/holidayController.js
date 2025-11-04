"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHolidays = void 0;
const express_async_handler_1 = __importDefault(require("express-async-handler"));
const db_js_1 = __importDefault(require("../db.js"));
// @desc    Get all holidays
// @route   GET /api/holidays
// @access  Private
exports.getHolidays = (0, express_async_handler_1.default)(async (req, res) => {
    const holidays = await db_js_1.default.holiday.findMany({
        orderBy: {
            date: 'asc',
        },
    });
    res.json(holidays);
});
//# sourceMappingURL=holidayController.js.map