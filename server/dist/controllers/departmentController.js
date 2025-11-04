"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteDepartment = exports.updateDepartment = exports.createDepartment = exports.getDepartments = void 0;
const express_async_handler_1 = __importDefault(require("express-async-handler"));
const db_js_1 = __importDefault(require("../db.js"));
// @desc    Get all departments
// @route   GET /api/departments
// @access  Private
exports.getDepartments = (0, express_async_handler_1.default)(async (req, res) => {
    const departments = await db_js_1.default.department.findMany({
        orderBy: { name: 'asc' }
    });
    res.json(departments);
});
// @desc    Create a new department
// @route   POST /api/departments
// @access  Private (Admin/HR)
exports.createDepartment = (0, express_async_handler_1.default)(async (req, res) => {
    const { name, managerId } = req.body;
    if (!name) {
        res.status(400);
        throw new Error('Department name is required');
    }
    const department = await db_js_1.default.department.create({
        data: {
            name,
            managerId: managerId || null,
        }
    });
    res.status(201).json(department);
});
// @desc    Update a department
// @route   PUT /api/departments/:id
// @access  Private (Admin/HR)
exports.updateDepartment = (0, express_async_handler_1.default)(async (req, res) => {
    const { name, managerId } = req.body;
    const department = await db_js_1.default.department.update({
        where: { id: req.params.id },
        data: {
            name,
            managerId: managerId || null,
        }
    });
    res.json(department);
});
// @desc    Delete a department
// @route   DELETE /api/departments/:id
// @access  Private (Admin/HR)
exports.deleteDepartment = (0, express_async_handler_1.default)(async (req, res) => {
    const departmentId = req.params.id;
    const employeeCount = await db_js_1.default.employee.count({
        where: { departmentId }
    });
    if (employeeCount > 0) {
        res.status(400);
        throw new Error('Cannot delete department with employees');
    }
    await db_js_1.default.department.delete({
        where: { id: departmentId }
    });
    res.json({ message: 'Department removed' });
});
//# sourceMappingURL=departmentController.js.map