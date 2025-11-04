"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const itemController_1 = require("../controllers/itemController");
const router = (0, express_1.Router)();
router.post("/", [
    (0, express_validator_1.body)("name").isString().trim().notEmpty().withMessage("name is required"),
    (0, express_validator_1.body)("description").optional().isString(),
    (0, express_validator_1.body)("completed").optional().isBoolean()
], itemController_1.createItem);
router.get("/", itemController_1.getItems);
router.get("/:id", itemController_1.getItem);
router.put("/:id", [
    (0, express_validator_1.body)("name").optional().isString().notEmpty(),
    (0, express_validator_1.body)("description").optional().isString(),
    (0, express_validator_1.body)("completed").optional().isBoolean()
], itemController_1.updateItem);
router.delete("/:id", itemController_1.deleteItem);
exports.default = router;
//# sourceMappingURL=itemRoutes.js.map