"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.markAsPaid = exports.generatePayroll = exports.getMyPayroll = exports.getAllPayroll = void 0;
const express_async_handler_1 = __importDefault(require("express-async-handler"));
const db_js_1 = __importDefault(require("../db.js"));
const client_1 = require("@prisma/client");
// @desc    Get all payroll records
// @route   GET /api/payroll
// @access  Private (Admin/HR)
exports.getAllPayroll = (0, express_async_handler_1.default)(async (req, res) => {
    const records = await db_js_1.default.payrollRecord.findMany({
        orderBy: [{ year: 'desc' }, { month: 'desc' }]
    });
    res.json(records);
});
// @desc    Get my payroll records
// @route   GET /api/payroll/my
// @access  Private
exports.getMyPayroll = (0, express_async_handler_1.default)(async (req, res) => {
    const records = await db_js_1.default.payrollRecord.findMany({
        where: { employeeId: req.user.id },
        orderBy: [{ year: 'desc' }, { month: 'desc' }]
    });
    res.json(records);
});
// @desc    Generate payroll for a given month and year
// @route   POST /api/payroll/generate
// @access  Private (Admin/HR)
exports.generatePayroll = (0, express_async_handler_1.default)(async (req, res) => {
    const { month, year } = req.body;
    const existingPayroll = await db_js_1.default.payrollRecord.findFirst({
        where: { month, year }
    });
    if (existingPayroll) {
        res.status(400);
        throw new Error(`Payroll for this period has already been generated.`);
    }
    const employeesToProcess = await db_js_1.default.employee.findMany({
        where: { status: client_1.EmployeeStatus.Active }
    });
    const newPayrollRecords = [];
    for (const emp of employeesToProcess) {
        const grossPay = emp.salary / 12;
        const basic = grossPay * 0.5;
        const hra = basic * 0.4;
        const special = grossPay - basic - hra;
        const startDate = new Date(year, month, 1);
        const endDate = new Date(year, month + 1, 0);
        const absentDays = await db_js_1.default.attendanceRecord.count({
            where: {
                employeeId: emp.id,
                date: { gte: startDate, lte: endDate },
                status: client_1.AttendanceStatus.Absent
            }
        });
        // Assuming 22 working days in a month for deduction calculation
        const absenceDeduction = absentDays * (grossPay / 22);
        const providentFund = basic * 0.12;
        const tax = grossPay > 5000 ? (grossPay - 5000) * 0.1 : 0; // Simple tax calc
        const totalDeductions = absenceDeduction + providentFund + tax;
        const netPay = grossPay - totalDeductions;
        const record = await db_js_1.default.payrollRecord.create({
            data: {
                employeeId: emp.id,
                month,
                year,
                basic: parseFloat(basic.toFixed(2)),
                allowances: { hra: parseFloat(hra.toFixed(2)), special: parseFloat(special.toFixed(2)) },
                deductions: { tax: parseFloat(tax.toFixed(2)), providentFund: parseFloat(providentFund.toFixed(2)), absence: parseFloat(absenceDeduction.toFixed(2)) },
                grossPay: parseFloat(grossPay.toFixed(2)),
                netPay: parseFloat(netPay.toFixed(2)),
                status: client_1.PayrollStatus.Generated,
            }
        });
        newPayrollRecords.push(record);
    }
    res.status(201).json(newPayrollRecords);
});
// @desc    Mark a payroll record as paid
// @route   POST /api/payroll/:id/mark-paid
// @access  Private (Admin/HR)
exports.markAsPaid = (0, express_async_handler_1.default)(async (req, res) => {
    const updatedRecord = await db_js_1.default.payrollRecord.update({
        where: { id: req.params.id },
        data: { status: client_1.PayrollStatus.Paid }
    });
    res.json(updatedRecord);
});
//# sourceMappingURL=payrollController.js.map