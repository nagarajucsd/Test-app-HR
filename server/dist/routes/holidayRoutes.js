"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const holidayController_js_1 = require("../controllers/holidayController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = express_1.default.Router();
// FIX: Corrected route definition. The underlying `protect` and `getHolidays` handlers now have correct signatures, resolving the overload error.
router.get('/', authMiddleware_js_1.protect, holidayController_js_1.getHolidays);
exports.default = router;
//# sourceMappingURL=holidayRoutes.js.map