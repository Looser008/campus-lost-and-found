import express from "express";
import mongoose from "mongoose";
import Item, { CATEGORIES } from "../models/Item.js";
import Claim from "../models/Claim.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadPhoto } from "../middleware/upload.js";

const router = express.Router();

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// List items. Default: open items only.
router.get("/", async (req, res) => {
  try {
    const { kind, category, q, status = "open" } = req.query;
    const filter = {};

    if (["open", "claimed", "returned", "all"].includes(status)) {
      if (status !== "all") filter.status = status;
    } else {
      filter.status = "open";
    }
    if (kind === "lost" || kind === "found") filter.kind = kind;
    if (category && CATEGORIES.includes(category)) filter.category = category;
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), "i");
      filter.$or = [{ title: rx }, { description: rx }, { place: rx }];
    }

    const items = await Item.find(filter)
      .populate("reporter", "name")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load items." });
  }
});

// Items reported by the logged-in user.
router.get("/mine", requireAuth, async (req, res) => {
  try {
    const items = await Item.find({ reporter: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load your items." });
  }
});

// Single item.
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Item not found." });
    }
    const item = await Item.findById(req.params.id).populate("reporter", "name");
    if (!item) return res.status(404).json({ message: "Item not found." });
    res.json({ item });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load item." });
  }
});

// Report a lost or found item, with an optional photo.
router.post("/", requireAuth, uploadPhoto.single("photo"), async (req, res) => {
  try {
    const { kind, title, description, category, place, date } = req.body;

    if (!["lost", "found"].includes(kind)) {
      return res.status(400).json({ message: "Choose lost or found." });
    }
    if (!title?.trim() || !description?.trim() || !place?.trim()) {
      return res.status(400).json({ message: "Title, description and place are required." });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Choose a valid category." });
    }
    if (!date || Number.isNaN(new Date(date).getTime())) {
      return res.status(400).json({ message: "Enter a valid date." });
    }

    const item = await Item.create({
      kind,
      title: title.trim(),
      description: description.trim(),
      category,
      place: place.trim(),
      date: new Date(date),
      photo: req.file ? `/uploads/${req.file.filename}` : "",
      reporter: req.user._id,
    });

    res.status(201).json({ item });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not save the item. Try again." });
  }
});

// Claim requests for an item. Admin, or the person who reported the item, can see them.
router.get("/:id/claims", requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Item not found." });
    }
    const item = await Item.findById(req.params.id).populate("reporter", "name");
    if (!item) return res.status(404).json({ message: "Item not found." });

    const isReporter = item.reporter._id.equals(req.user._id);
    if (!req.user.isAdmin && !isReporter) {
      return res.status(403).json({ message: "Only the admin or the finder can see claims." });
    }

    const claims = await Claim.find({ item: item._id })
      .populate("claimant", "name email")
      .sort({ createdAt: -1 });

    res.json({ claims });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load claims." });
  }
});

export default router;
