import express from 'express';
import axios from 'axios';


const app = express();
app.use(express.json());

app.get('/api/data', async (req, res) => {
    res.json({ok: true, service: "api", time: new Date().toISOString()});
 });

app.post('/api/entries', async (req, res) => {
    try {
        const { text } = req.body;
        if (!text || !text.trim()) {
            return res.status(400).json({ error: 'Text is required' });
        }
        const ml = await axios.post('http://127.0.0.1:6001/analyze', { text });
        return res.json({text, sentiment: ml.data.sentiment, confidence: ml.data.confidence});
    } catch (error) {
        console.error('Analyse Failed', error.message);
        return res.status(500).json({ error: 'ml service unavailable' });
    }
});


app.listen(5001, () => {
  console.log("API running on http://localhost:5001");
});
