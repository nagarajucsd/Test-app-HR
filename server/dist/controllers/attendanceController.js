"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateAttendanceStatus = exports.clockOut = exports.clockIn = exports.getMyTodayAttendance = exports.getMyAttendance = exports.getAllAttendance = void 0;
const express_async_handler_1 = __importDefault(require("express-async-handler"));
const db_js_1 = __importDefault(require("../db.js"));
const client_1 = require("@prisma/client");
// @desc    Get all attendance records (Admin/HR/Manager)
// @route   GET /api/attendance
// @access  Private
exports.getAllAttendance = (0, express_async_handler_1.default)(async (req, res) => {
    const records = await db_js_1.default.attendanceRecord.findMany({
        orderBy: {
            date: 'desc'
        }
    });
    res.json(records);
});
// @desc    Get my attendance records
// @route   GET /api/attendance/my
// @access  Private
exports.getMyAttendance = (0, express_async_handler_1.default)(async (req, res) => {
    const records = await db_js_1.default.attendanceRecord.findMany({
        where: { employeeId: req.user.id },
        orderBy: { date: 'desc' },
    });
    res.json(records);
});
// @desc    Get my attendance for today
// @route   GET /api/attendance/today
// @access  Private
exports.getMyTodayAttendance = (0, express_async_handler_1.default)(async (req, res) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const record = await db_js_1.default.attendanceRecord.findFirst({
        where: {
            employeeId: req.user.id,
            date: today
        },
    });
    res.json(record);
});
// @desc    Clock in for the day
// @route   POST /api/attendance/clockin
// @access  Private
exports.clockIn = (0, express_async_handler_1.default)(async (req, res) => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const existingRecord = await db_js_1.default.attendanceRecord.findFirst({
        where: { employeeId: req.user.id, date: today }
    });
    if (existingRecord?.clockIn) {
        res.status(400);
        throw new Error('Already clocked in today');
    }
    const newRecord = await db_js_1.default.attendanceRecord.upsert({
        where: {
            employeeId_date: {
                employeeId: req.user.id,
                date: today
            }
        },
        update: {
            clockIn: new Date(),
            status: client_1.AttendanceStatus.Present,
        },
        create: {
            employeeId: req.user.id,
            date: today,
            clockIn: new Date(),
            status: client_1.AttendanceStatus.Present,
        }
    });
    res.status(201).json(newRecord);
});
// @desc    Clock out for the day
// @route   POST /api/attendance/clockout
// @access  Private
exports.clockOut = (0, express_async_handler_1.default)(async (req, res) => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const record = await db_js_1.default.attendanceRecord.findFirst({
        where: { employeeId: req.user.id, date: today }
    });
    if (!record || !record.clockIn) {
        res.status(400);
        throw new Error('You have not clocked in today');
    }
    if (record.clockOut) {
        res.status(400);
        throw new Error('Already clocked out today');
    }
    const clockOutTime = new Date();
    const workHoursInMinutes = Math.floor((clockOutTime.getTime() - record.clockIn.getTime()) / 60000);
    const updatedRecord = await db_js_1.default.attendanceRecord.update({
        where: { id: record.id },
        data: {
            clockOut: clockOutTime,
            workHours: workHoursInMinutes,
        }
    });
    res.json(updatedRecord);
});
// @desc    Manually update attendance status (Admin/HR)
// @route   PUT /api/attendance/status
// @access  Private/Admin/HR
exports.updateAttendanceStatus = (0, express_async_handler_1.default)(async (req, res) => {
    const { employeeId, date, status } = req.body;
    if (!employeeId || !date || !status) {
        res.status(400);
        throw new Error('Please provide employeeId, date, and status');
    }
    const recordDate = new Date(date);
    recordDate.setUTCHours(0, 0, 0, 0);
    const updatedRecord = await db_js_1.default.attendanceRecord.upsert({
        where: {
            employeeId_date: {
                employeeId,
                date: recordDate,
            }
        },
        update: { status: status },
        create: {
            employeeId,
            date: recordDate,
            status: status
        }
    });
    res.json(updatedRecord);
});
//# sourceMappingURL=attendanceController.js.map