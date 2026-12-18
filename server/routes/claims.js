import express from "express";
import mongoose from "mongoose";
import Item from "../models/Item.js";
import Claim from "../models/Claim.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { uploadPhoto } from "../middleware/upload.js";
import { notify } from "../utils/notify.js";

const router = express.Router();

// Send a claim request for a found item.
router.post("/", requireAuth, uploadPhoto.single("proofPhoto"), async (req, res) => {
  try {
    const { itemId, proofText } = req.body;

    if (!mongoose.isValidObjectId(itemId)) {
      return res.status(404).json({ message: "Item not found." });
    }
    if (!proofText?.trim()) {
      return res.status(400).json({ message: "Describe a detail that proves the item is yours." });
    }

    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ message: "Item not found." });
    if (item.kind !== "found") {
      return res.status(400).json({ message: "You can claim only found items." });
    }
    if (item.status !== "open") {
      return res.status(400).json({ message: "This item is no longer open for claims." });
    }
    if (item.reporter.equals(req.user._id)) {
      return res.status(400).json({ message: "You cannot claim an item you reported." });
    }

    const existing = await Claim.findOne({ item: item._id, claimant: req.user._id });
    if (existing) {
      return res.status(409).json({ message: "You already sent a claim for this item." });
    }

    const claim = await Claim.create({
      item: item._id,
      claimant: req.user._id,
      proofText: proofText.trim(),
      proofPhoto: req.file ? `/uploads/${req.file.filename}` : "",
    });

    await notify(
      item.reporter,
      `${req.user.name} sent a claim for "${item.title}". Check the proof.`,
      `/items/${item._id}`
    );

    res.status(201).json({ claim });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: "You already sent a claim for this item." });
    }
    console.error(err);
    res.status(500).json({ message: "Could not send the claim. Try again." });
  }
});

// My claim requests.
router.get("/mine", requireAuth, async (req, res) => {
  try {
    const claims = await Claim.find({ claimant: req.user._id })
      .populate({
        path: "item",
        select: "title kind status photo category place date reporter",
        populate: { path: "reporter", select: "name" },
      })
      .sort({ createdAt: -1 });
    res.json({ claims });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load your claims." });
  }
});

// All claim requests, for the admin.
router.get("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const filter = {};
    if (["pending", "approved", "rejected"].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const claims = await Claim.find(filter)
      .populate("item", "title kind status photo category place date reporter")
      .populate("claimant", "name email")
      .sort({ createdAt: -1 });
    res.json({ claims });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load claims." });
  }
});

// Admin approves or rejects a claim.
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be approved or rejected." });
    }
    const claim = await Claim.findById(req.params.id).populate("item");
    if (!claim) return res.status(404).json({ message: "Claim not found." });
    if (claim.status !== "pending") {
      return res.status(400).json({ message: "This claim was already decided." });
    }
    if (status === "approved" && claim.item.status !== "open") {
      return res.status(400).json({ message: "This item is no longer open." });
    }

    claim.status = status;
    await claim.save();

    const itemTitle = claim.item.title;
    const itemLink = `/items/${claim.item._id}`;

    if (status === "approved") {
      await Item.findByIdAndUpdate(claim.item._id, { status: "claimed" });
      // Reject all other pending claims for this item and tell them.
      const others = await Claim.find({
        item: claim.item._id,
        _id: { $ne: claim._id },
        status: "pending",
      });
      await Claim.updateMany(
        { item: claim.item._id, _id: { $ne: claim._id }, status: "pending" },
        { status: "rejected" }
      );
      for (const other of others) {
        await notify(
          other.claimant,
          `Your claim for "${itemTitle}" was not approved.`,
          itemLink
        );
      }
      await notify(
        claim.claimant,
        `Your claim for "${itemTitle}" was approved. The admin will tell you when to pick it up.`,
        itemLink
      );
    } else {
      await notify(
        claim.claimant,
        `Your claim for "${itemTitle}" was rejected.`,
        itemLink
      );
    }

    res.json({ claim });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not update the claim." });
  }
});

export default router;
