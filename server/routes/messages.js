import express from "express";
import mongoose from "mongoose";
import Item from "../models/Item.js";
import Claim from "../models/Claim.js";
import Sighting from "../models/Sighting.js";
import User from "../models/User.js";
import Message from "../models/Message.js";
import { requireAuth } from "../middleware/auth.js";
import { notify } from "../utils/notify.js";

const router = express.Router();

function keyOf(itemId, claimantId) {
  return `${itemId}:${claimantId}`;
}

function itemPreview(item) {
  return {
    _id: item._id,
    title: item.title,
    photo: item.photo,
    kind: item.kind,
    status: item.status,
  };
}

// All conversations for the logged-in user: claim threads and lost item sightings.
router.get("/threads", requireAuth, async (req, res) => {
  try {
    const me = req.user._id;
    const map = new Map();

    const myClaims = await Claim.find({ claimant: me }).populate({
      path: "item",
      select: "title photo kind status reporter",
      populate: { path: "reporter", select: "name" },
    });
    const myItems = await Item.find({ reporter: me }, "_id kind");
    const myItemIds = myItems.map((i) => i._id);

    const claimsOnMine = await Claim.find({ item: { $in: myItemIds } })
      .populate({ path: "item", select: "title photo kind status reporter" })
      .populate("claimant", "name");

    for (const c of claimsOnMine) {
      if (!c.item || !c.claimant) continue;
      if (!c.item.reporter || String(c.item.reporter) !== String(me)) continue;
      const key = keyOf(c.item._id, c.claimant._id);
      map.set(key, {
        key,
        item: itemPreview(c.item),
        other: { _id: c.claimant._id, name: c.claimant.name },
        claimStatus: c.status,
        iAmReporter: true,
        createdAt: c.createdAt,
      });
    }

    for (const c of myClaims) {
      if (!c.item || !c.item.reporter) continue;
      const key = keyOf(c.item._id, me);
      map.set(key, {
        key,
        item: itemPreview(c.item),
        other: { _id: c.item.reporter._id, name: c.item.reporter.name },
        claimStatus: c.status,
        iAmReporter: false,
        createdAt: c.createdAt,
      });
    }

    // Sightings I sent on lost items.
    const mySightings = await Sighting.find({ finder: me }).populate({
      path: "item",
      select: "title photo kind status reporter",
      populate: { path: "reporter", select: "name" },
    });
    for (const s of mySightings) {
      if (!s.item || !s.item.reporter) continue;
      const key = keyOf(s.item._id, me);
      if (map.has(key)) continue;
      map.set(key, {
        key,
        item: itemPreview(s.item),
        other: { _id: s.item.reporter._id, name: s.item.reporter.name },
        claimStatus: "sighting",
        iAmReporter: false,
        createdAt: s.createdAt,
      });
    }

    // Sightings on my lost items.
    const myLostIds = myItems.filter((i) => i.kind === "lost").map((i) => i._id);
    if (myLostIds.length) {
      const sightingsOnMine = await Sighting.find({ item: { $in: myLostIds } })
        .populate({ path: "item", select: "title photo kind status reporter" })
        .populate("finder", "name");
      for (const s of sightingsOnMine) {
        if (!s.item || !s.finder) continue;
        const key = keyOf(s.item._id, s.finder._id);
        if (map.has(key)) continue;
        map.set(key, {
          key,
          item: itemPreview(s.item),
          other: { _id: s.finder._id, name: s.finder.name },
          claimStatus: "sighting",
          iAmReporter: true,
          createdAt: s.createdAt,
        });
      }
    }

    const threads = [...map.values()];
    const pairs = threads.map((t) => ({
      item: t.item._id,
      claimant: t.key.slice(t.key.indexOf(":") + 1),
    }));
    const msgs = pairs.length ? await Message.find({ $or: pairs }).sort({ createdAt: 1 }) : [];
    const byKey = new Map();
    for (const m of msgs) {
      const key = keyOf(m.item, m.claimant);
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push(m);
    }

    for (const t of threads) {
      const list = byKey.get(t.key) || [];
      const last = list[list.length - 1] || null;
      t.lastMessage = last
        ? { text: last.text, isMine: String(last.sender) === String(me), createdAt: last.createdAt }
        : null;
      t.unread = list.filter(
        (m) => String(m.sender) !== String(me) && !m.readBy.some((id) => String(id) === String(me))
      ).length;
    }

    threads.sort((a, b) => {
      const ta = new Date(a.lastMessage?.createdAt || a.createdAt).getTime();
      const tb = new Date(b.lastMessage?.createdAt || b.createdAt).getTime();
      return tb - ta;
    });

    res.json({ threads });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load conversations." });
  }
});

// Check access to a conversation between me and otherId about an item.
async function findThread(itemId, otherId, me) {
  if (!mongoose.isValidObjectId(itemId) || !mongoose.isValidObjectId(otherId)) return null;
  const item = await Item.findById(itemId).populate("reporter", "name");
  if (!item || !item.reporter) return null;

  const iAmReporter = item.reporter._id.equals(me);
  const claimantId = iAmReporter ? otherId : me;
  const otherUserId = iAmReporter ? otherId : item.reporter._id;
  if (!iAmReporter && String(otherUserId) !== String(otherId)) return null;

  let allowed = Boolean(await Claim.findOne({ item: item._id, claimant: claimantId }));
  if (!allowed && item.kind === "lost") {
    allowed = Boolean(await Sighting.findOne({ item: item._id, finder: claimantId }));
  }
  if (!allowed) return null;

  const other = await User.findById(otherUserId, "name");
  if (!other) return null;
  return { item, other, claimantId };
}

// Messages of one conversation. Also marks them read for me.
router.get("/thread/:itemId/:otherId", requireAuth, async (req, res) => {
  try {
    const me = req.user._id;
    const ctx = await findThread(req.params.itemId, req.params.otherId, me);
    if (!ctx) return res.status(404).json({ message: "Conversation not found." });
    const { item, other, claimantId } = ctx;

    await Message.updateMany(
      { item: item._id, claimant: claimantId, sender: { $ne: me }, readBy: { $ne: me } },
      { $addToSet: { readBy: me } }
    );

    const messages = await Message.find({ item: item._id, claimant: claimantId })
      .populate("sender", "name")
      .sort({ createdAt: 1 });

    res.json({
      item: {
        _id: item._id,
        title: item.title,
        photo: item.photo,
        kind: item.kind,
        status: item.status,
      },
      other: { _id: other._id, name: other.name },
      messages,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load messages." });
  }
});

// Send a message in a conversation.
router.post("/thread/:itemId/:otherId", requireAuth, async (req, res) => {
  try {
    const me = req.user._id;
    const text = (req.body.text || "").trim();
    if (!text) return res.status(400).json({ message: "Write a message first." });
    if (text.length > 1000) {
      return res.status(400).json({ message: "Message is too long. Keep it under 1000 characters." });
    }

    const ctx = await findThread(req.params.itemId, req.params.otherId, me);
    if (!ctx) return res.status(404).json({ message: "Conversation not found." });
    const { item, other, claimantId } = ctx;

    const message = await Message.create({
      item: item._id,
      claimant: claimantId,
      sender: me,
      text,
      readBy: [me],
    });
    await message.populate("sender", "name");

    await notify(
      other._id,
      `${req.user.name} sent you a message about "${item.title}".`,
      `/messages?item=${item._id}&with=${me}`
    );

    res.status(201).json({ message });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not send the message." });
  }
});

export default router;
