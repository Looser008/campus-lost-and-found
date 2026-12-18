import express from "express";
import mongoose from "mongoose";
import Item from "../models/Item.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

// Admin changes an item status: claimed -> returned, or returned -> open.
router.patch("/items/:id/status", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["open", "returned"].includes(status)) {
      return res.status(400).json({ message: "Status must be open or returned." });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Item not found." });
    }
    const item = await Item.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!item) return res.status(404).json({ message: "Item not found." });
    res.json({ item });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not update the item." });
  }
});

export default router;
