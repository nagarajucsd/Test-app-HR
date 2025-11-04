"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.actionLeaveRequest = exports.submitLeaveRequest = exports.getMyLeaveBalances = exports.getAllLeaveBalances = exports.getMyLeaveRequests = exports.getAllLeaveRequests = void 0;
const express_async_handler_1 = __importDefault(require("express-async-handler"));
const db_js_1 = __importDefault(require("../db.js"));
const client_1 = require("@prisma/client");
// @desc    Get all leave requests (Admin/HR/Manager)
// @route   GET /api/leaves
// @access  Private
exports.getAllLeaveRequests = (0, express_async_handler_1.default)(async (req, res) => {
    const requests = await db_js_1.default.leaveRequest.findMany({
        orderBy: { startDate: 'desc' }
    });
    res.json(requests);
});
// @desc    Get my leave requests
// @route   GET /api/leaves/my
// @access  Private
exports.getMyLeaveRequests = (0, express_async_handler_1.default)(async (req, res) => {
    const requests = await db_js_1.default.leaveRequest.findMany({
        where: { employeeId: req.user.id },
        orderBy: { startDate: 'desc' }
    });
    res.json(requests);
});
// @desc    Get all leave balances
// @route   GET /api/leaves/balances
// @access  Private
exports.getAllLeaveBalances = (0, express_async_handler_1.default)(async (req, res) => {
    const balances = await db_js_1.default.leaveBalance.findMany();
    // Group by employeeId
    const grouped = balances.reduce((acc, current) => {
        acc[current.employeeId] = acc[current.employeeId] || { employeeId: current.employeeId, balances: [] };
        acc[current.employeeId].balances.push({ type: current.type, total: current.total, used: current.used, pending: current.pending });
        return acc;
    }, {});
    res.json(Object.values(grouped));
});
// @desc    Get my leave balances
// @route   GET /api/leaves/balances/my
// @access  Private
exports.getMyLeaveBalances = (0, express_async_handler_1.default)(async (req, res) => {
    const balances = await db_js_1.default.leaveBalance.findMany({
        where: { employeeId: req.user.id }
    });
    const response = {
        employeeId: req.user.id,
        balances: balances.map(b => ({ type: b.type, total: b.total, used: b.used, pending: b.pending }))
    };
    res.json(response);
});
// @desc    Submit a new leave request
// @route   POST /api/leaves
// @access  Private
exports.submitLeaveRequest = (0, express_async_handler_1.default)(async (req, res) => {
    const { leaveType, startDate, endDate, reason } = req.body;
    const sDate = new Date(startDate);
    const eDate = new Date(endDate);
    const days = (eDate.getTime() - sDate.getTime()) / (1000 * 3600 * 24) + 1;
    const balance = await db_js_1.default.leaveBalance.findFirst({
        where: { employeeId: req.user.id, type: leaveType }
    });
    if (leaveType !== client_1.LeaveType.Unpaid && (!balance || (balance.total - balance.used - balance.pending) < days)) {
        res.status(400);
        throw new Error('Insufficient leave balance');
    }
    const employee = await db_js_1.default.employee.findUnique({ where: { id: req.user.id } });
    const leaveRequest = await db_js_1.default.leaveRequest.create({
        data: {
            employeeId: req.user.id,
            employeeName: employee.name,
            leaveType,
            startDate: sDate,
            endDate: eDate,
            reason,
            days,
            status: client_1.LeaveStatus.Pending,
        }
    });
    // Update pending balance
    if (leaveType !== client_1.LeaveType.Unpaid) {
        await db_js_1.default.leaveBalance.update({
            where: { id: balance.id },
            data: { pending: balance.pending + days }
        });
    }
    res.status(201).json(leaveRequest);
});
// @desc    Action a leave request (Approve/Reject)
// @route   PUT /api/leaves/:id/action
// @access  Private (Admin/HR/Manager)
exports.actionLeaveRequest = (0, express_async_handler_1.default)(async (req, res) => {
    const { status } = req.body;
    const requestId = req.params.id;
    const request = await db_js_1.default.leaveRequest.findUnique({ where: { id: requestId } });
    if (!request || request.status !== client_1.LeaveStatus.Pending) {
        res.status(400);
        throw new Error('Leave request not found or already actioned');
    }
    const updatedRequest = await db_js_1.default.leaveRequest.update({
        where: { id: requestId },
        data: { status }
    });
    const balance = await db_js_1.default.leaveBalance.findFirst({
        where: { employeeId: request.employeeId, type: request.leaveType }
    });
    if (balance) {
        let used = balance.used;
        if (status === client_1.LeaveStatus.Approved) {
            used += request.days;
        }
        await db_js_1.default.leaveBalance.update({
            where: { id: balance.id },
            data: {
                pending: balance.pending - request.days,
                used,
            }
        });
    }
    res.json(updatedRequest);
});
//# sourceMappingURL=leaveController.js.map