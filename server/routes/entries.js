// server/routes/entries.js
import express from "express";
import axios from "axios";
import Entry from "../models/Entry.js";

const router = express.Router();

// --- normalize external labels to our enum: "pos" | "neu" | "neg"
function normalizeLabel(lbl) {
  const s = String(lbl || "").toLowerCase();
  if (s.startsWith("pos")) return "pos";   // "pos", "positive"
  if (s.startsWith("neg")) return "neg";   // "neg", "negative"
  if (s.startsWith("neu")) return "neu";   // "neu", "neutral"
  return "neu";
}

// ML client (use same env as index.js)
const ml = axios.create({
  baseURL: process.env.ML_URL || "http://127.0.0.1:6001",
  timeout: Number(process.env.ML_TIMEOUT_MS || 5000),
  headers: { "Content-Type": "application/json", "Accept": "application/json" },
});
const ML_ENDPOINT = process.env.ML_ENDPOINT || "/analyze";

async function analyzeSentiment(text) {
  try {
    const { data } = await ml.post(ML_ENDPOINT, { text });
    return data; // can be { sentiment: "positive|neutral|negative" or "pos|neu|neg", confidence: 0..1, modelVersion? }
  } catch (err) {
    const status = err.response?.status;
    const body = typeof err.response?.data === "string" ? err.response.data : JSON.stringify(err.response?.data);
    throw new Error(`ML failed${status ? " " + status : ""}: ${body?.slice(0,200)}`);
  }
}

// CREATE
router.post("/", async (req, res) => {
  try {
    const userId = req.user._id;
    const { text, tags = [], isDraft = false } = req.body || {};
    if (typeof text !== "string" || !text.trim()) return res.status(400).json({ error: "Text is required" });

    const entry = await Entry.create({ userId, text: text.trim(), tags, isDraft });

    if (!isDraft) {
      const mlRes = await analyzeSentiment(entry.text);
      const label = normalizeLabel(mlRes?.sentiment);
      let score = Number(mlRes?.confidence);
      if (!Number.isFinite(score) || score < 0 || score > 1) score = 0.0;
      entry.sentiment = { label, score, modelVersion: mlRes?.modelVersion || "v1" };
      await entry.save();
    }

    res.status(201).json(entry);
  } catch (err) {
    console.error("Create entry error:", err.message);
    res.status(502).json({ error: "Failed to create entry", detail: err.message });
  }
});

// LIST (newest first, simple search)
router.get("/", async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 20, q } = req.query;

    const query = { userId };
    if (q) query.$text = { $search: String(q) };

    const docs = await Entry.find(query)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json(docs);
  } catch (err) {
    console.error("List entries error:", err.message);
    res.status(500).json({ error: "Failed to list entries" });
  }
});

// UPDATE (re-run ML if text changed and not a draft)
router.patch("/:id", async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    const { text, tags, isDraft } = req.body || {};

    const entry = await Entry.findOne({ _id: id, userId });
    if (!entry) return res.status(404).json({ error: "Not found" });

    const nextText = typeof text === "string" ? text.trim() : undefined;
    const textChanged = typeof nextText === "string" && nextText && nextText !== entry.text;

    if (typeof nextText === "string") entry.text = nextText;
    if (Array.isArray(tags)) entry.tags = tags;
    if (typeof isDraft === "boolean") entry.isDraft = isDraft;

    if (entry.isDraft) entry.sentiment = undefined;
    await entry.save();

    if (textChanged && !entry.isDraft) {
      const mlRes = await analyzeSentiment(entry.text);
      const label = normalizeLabel(mlRes?.sentiment);
      let score = Number(mlRes?.confidence);
      if (!Number.isFinite(score) || score < 0 || score > 1) score = 0.0;
      entry.sentiment = { label, score, modelVersion: mlRes?.modelVersion || "v1" };
      await entry.save();
    }

    res.json(entry);
  } catch (err) {
    console.error("Update entry error:", err.message);
    res.status(500).json({ error: "Failed to update entry" });
  }
});

// DELETE one
router.delete("/:id", async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    const result = await Entry.deleteOne({ _id: id, userId });
    if (result.deletedCount === 0) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error("Delete entry error:", err.message);
    res.status(500).json({ error: "Failed to delete entry" });
  }
});

// DELETE all (dev only)
router.delete("/", async (req, res) => {
  try {
    const userId = req.user._id;
    const result = await Entry.deleteMany({ userId });
    res.json({ ok: true, deleted: result.deletedCount });
  } catch (err) {
    console.error("Bulk delete error:", err.message);
    res.status(500).json({ error: "Failed bulk delete" });
  }
});

export default router;