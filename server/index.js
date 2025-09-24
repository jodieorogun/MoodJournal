import express from 'express';
import axios from 'axios';

const app = express();

// ---------- Config ----------
const PORT = process.env.PORT || 5001;
const ML_URL = process.env.ML_URL || 'http://127.0.0.1:6001'; // your Flask service
const ML_ENDPOINT = '/analyze'; // or '/predict' if that's what your Flask uses
const ML_TIMEOUT_MS = Number(process.env.ML_TIMEOUT_MS || 5000);

// In-memory store (swap for Mongo later)
const entries = [];

app.use(express.json());

// ---------- Utils ----------
function nowISO() { return new Date().toISOString(); }
function toBool(x) { return x === 'true' || x === true; }

// Axios instance for ML
const ml = axios.create({
  baseURL: ML_URL,
  timeout: ML_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

// ---------- Health ----------
app.get('/api/health', async (_req, res) => {
  try {
    const { data } = await ml.get('/health').catch(() => ({ data: { ok: false } }));
    res.json({ ok: true, service: 'api', time: nowISO(), ml: !!data?.ok });
  } catch {
    res.json({ ok: true, service: 'api', time: nowISO(), ml: false });
  }
});

// Basic data ping you already had
app.get('/api/data', (_req, res) => {
  res.json({ ok: true, service: 'api', time: nowISO() });
});

// ---------- Create ----------
app.post('/api/entries', async (req, res) => {
  try {
    let { text } = req.body || {};
    if (typeof text !== 'string') {
      return res.status(400).json({ error: 'Text must be a string' });
    }
    text = text.trim();
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    // Call ML service
    const { data } = await ml.post(ML_ENDPOINT, { text });

    // Validate ML response minimally
    const sentiment = typeof data?.sentiment === 'string' ? data.sentiment : 'unknown';
    let confidence = Number(data?.confidence);
    if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) confidence = 0;

    const doc = {
      _id: Date.now().toString(),
      text,
      sentiment,
      confidence,
      createdAt: nowISO(),
    };
    entries.unshift(doc);
    return res.status(201).json(doc);

  } catch (err) {
    const status = err?.response?.status || 503;
    const detail = err?.response?.data?.error || err?.message || 'ml error';
    console.error('ML analyse failed:', detail);
    return res.status(status === 200 ? 503 : status).json({ error: 'ml service unavailable', detail });
  }
});

// ---------- List (with simple pagination & filter) ----------
app.get('/api/entries', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
  const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);
  const sentiment = (req.query.sentiment || '').trim().toLowerCase();

  let list = entries;
  if (sentiment) list = list.filter(e => (e.sentiment || '').toLowerCase() === sentiment);

  const total = list.length;
  const items = list.slice(offset, offset + limit);
  res.json({ items, total, limit, offset });
});

// ---------- Delete one ----------
app.delete('/api/entries/:id', (req, res) => {
  const { id } = req.params;
  const idx = entries.findIndex(e => e._id === id);
  if (idx === -1) return res.status(404).json({ error: 'not found' });
  const [removed] = entries.splice(idx, 1);
  return res.json({ ok: true, deletedId: id, deleted: removed });
});

// ---------- Delete all (dev only; add guards later if needed) ----------
app.delete('/api/entries', (_req, res) => {
  entries.length = 0;
  res.json({ ok: true, deletedAll: true });
});

// ---------- Start ----------
app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
  console.log(`ML service expected at ${ML_URL}${ML_ENDPOINT}`);
});
