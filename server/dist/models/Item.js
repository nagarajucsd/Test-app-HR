"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const ItemSchema = new mongoose_1.Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    completed: { type: Boolean, default: false }
}, { timestamps: true });
exports.default = (0, mongoose_1.model)("Item", ItemSchema);
//# sourceMappingURL=Item.js.map