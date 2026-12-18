import express from "express";
import mongoose from "mongoose";
import Item from "../models/Item.js";
import Claim from "../models/Claim.js";
import User from "../models/User.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { notify } from "../utils/notify.js";

const router = express.Router();

// Dashboard stats for the admin: item and claim counts.
router.get("/stats", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [totalItems, open, claimed, returned, lost, found, pendingClaims, approvedClaims, rejectedClaims, users] =
      await Promise.all([
        Item.countDocuments(),
        Item.countDocuments({ status: "open" }),
        Item.countDocuments({ status: "claimed" }),
        Item.countDocuments({ status: "returned" }),
        Item.countDocuments({ kind: "lost" }),
        Item.countDocuments({ kind: "found" }),
        Claim.countDocuments({ status: "pending" }),
        Claim.countDocuments({ status: "approved" }),
        Claim.countDocuments({ status: "rejected" }),
        User.countDocuments(),
      ]);
    res.json({
      stats: {
        totalItems,
        open,
        claimed,
        returned,
        lost,
        found,
        pendingClaims,
        approvedClaims,
        rejectedClaims,
        users,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load stats." });
  }
});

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

    if (status === "returned") {
      await notify(
        item.reporter,
        `Item "${item.title}" was marked as returned.`,
        `/items/${item._id}`
      );
      const approved = await Claim.find({ item: item._id, status: "approved" });
      for (const c of approved) {
        await notify(
          c.claimant,
          `Your item "${item.title}" was marked as returned. Thank you!`,
          `/items/${item._id}`
        );
      }
    }

    res.json({ item });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not update the item." });
  }
});

export default router;
