import express from 'express';
import axios from 'axios';

const app = express();
const entries = [];

app.use(express.json());

// Health
app.get('/api/data', (req, res) => {
  res.json({ ok: true, service: 'api', time: new Date().toISOString() });
});

// Create
app.post('/api/entries', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Text is required' });
    }
    const ml = await axios.post('http://127.0.0.1:6001/analyze', { text });

    const doc = {
      _id: Date.now().toString(),
      text,
      sentiment: ml.data.sentiment,
      confidence: ml.data.confidence,
      createdAt: new Date().toISOString(),
    };
    entries.unshift(doc);
    return res.status(201).json(doc);
  } catch (err) {
    console.error('Analyse Failed:', err.message);
    return res.status(500).json({ error: 'ml service unavailable' });
  }
});

// List
app.get('/api/entries', (req, res) => {
  res.json(entries);
});

// Delete one
app.delete('/api/entries/:id', (req, res) => {
  const { id } = req.params;
  const idx = entries.findIndex(e => e._id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'not found' });
  }
  entries.splice(idx, 1);
  return res.json({ ok: true, deletedId: id });
});

// Delete all
app.delete('/api/entries', (_req, res) => {
  entries.length = 0;
  res.json({ ok: true });
});

app.listen(5001, () => {
  console.log('API running on http://localhost:5001');
});
