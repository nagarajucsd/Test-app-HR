"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteItem = exports.updateItem = exports.getItem = exports.getItems = exports.createItem = void 0;
const Item_1 = __importDefault(require("../models/Item"));
const express_validator_1 = require("express-validator");
const createItem = async (req, res, next) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { name, description, completed } = req.body;
        const item = await Item_1.default.create({ name, description, completed });
        return res.status(201).json(item);
    }
    catch (err) {
        next(err);
    }
};
exports.createItem = createItem;
const getItems = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page || "1", 10);
        const limit = parseInt(req.query.limit || "20", 10);
        const skip = (page - 1) * limit;
        const [items, total] = await Promise.all([
            Item_1.default.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
            Item_1.default.countDocuments()
        ]);
        return res.json({ items, total, page, pages: Math.ceil(total / limit) });
    }
    catch (err) {
        next(err);
    }
};
exports.getItems = getItems;
const getItem = async (req, res, next) => {
    try {
        const item = await Item_1.default.findById(req.params.id);
        if (!item)
            return res.status(404).json({ error: "Item not found" });
        return res.json(item);
    }
    catch (err) {
        next(err);
    }
};
exports.getItem = getItem;
const updateItem = async (req, res, next) => {
    try {
        const { name, description, completed } = req.body;
        const item = await Item_1.default.findByIdAndUpdate(req.params.id, { name, description, completed }, { new: true, runValidators: true });
        if (!item)
            return res.status(404).json({ error: "Item not found" });
        return res.json(item);
    }
    catch (err) {
        next(err);
    }
};
exports.updateItem = updateItem;
const deleteItem = async (req, res, next) => {
    try {
        const item = await Item_1.default.findByIdAndDelete(req.params.id);
        if (!item)
            return res.status(404).json({ error: "Item not found" });
        return res.status(204).send();
    }
    catch (err) {
        next(err);
    }
};
exports.deleteItem = deleteItem;
//# sourceMappingURL=itemController.js.map