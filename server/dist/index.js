"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const url_1 = require("url");
const authRoutes_js_1 = __importDefault(require("./routes/authRoutes.js"));
const employeeRoutes_js_1 = __importDefault(require("./routes/employeeRoutes.js"));
const departmentRoutes_js_1 = __importDefault(require("./routes/departmentRoutes.js"));
const attendanceRoutes_js_1 = __importDefault(require("./routes/attendanceRoutes.js"));
const leaveRoutes_js_1 = __importDefault(require("./routes/leaveRoutes.js"));
const payrollRoutes_js_1 = __importDefault(require("./routes/payrollRoutes.js"));
const notificationRoutes_js_1 = __importDefault(require("./routes/notificationRoutes.js"));
const holidayRoutes_js_1 = __importDefault(require("./routes/holidayRoutes.js"));
dotenv_1.default.config();
const __filename = (0, url_1.fileURLToPath)(import.meta.url);
const __dirname = path_1.default.dirname(__filename);
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
// Serve uploaded files
app.use('/uploads', express_1.default.static(path_1.default.join(__dirname, '../uploads')));
// API Routes
app.use('/api/auth', authRoutes_js_1.default);
app.use('/api/employees', employeeRoutes_js_1.default);
app.use('/api/departments', departmentRoutes_js_1.default);
app.use('/api/attendance', attendanceRoutes_js_1.default);
app.use('/api/leaves', leaveRoutes_js_1.default);
app.use('/api/payroll', payrollRoutes_js_1.default);
app.use('/api/notifications', notificationRoutes_js_1.default);
app.use('/api/holidays', holidayRoutes_js_1.default);
// FIX: Explicitly typed req and res to match express types, resolving handler signature errors.
app.get('/api', (req, res) => {
    res.json({ message: 'HRMS API is running...' });
});
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
//# sourceMappingURL=index.js.map