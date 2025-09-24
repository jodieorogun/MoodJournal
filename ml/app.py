# app.py (Flask)
import re, time, numpy as np
from pathlib import Path
from flask import Flask, request, jsonify
from joblib import load

app = Flask(__name__)

HERE = Path(__file__).resolve().parent
PKG = load(HERE / "sentiment_model.joblib")   # adjust path if yours is in models/
PIPE = PKG["pipe"]
LABEL_MAP = PKG["labelMap"]                   # <- use your exact key

def clean(s: str) -> str:
    s = str(s).lower()
    s = s.replace("n't"," not").replace("'ve"," have").replace("'m"," am").replace("'re"," are")
    s = re.sub(r"[^a-z0-9' ]+", " ", s)      # keep spaces!
    s = re.sub(r"\s+", " ", s).strip()
    return s

def infer(text: str):
    t0 = time.time()
    x = [clean(text)]
    proba = PIPE.predict_proba(x)[0]          # [p0, p1, p2]
    idx = int(np.argmax(proba))
    label = LABEL_MAP[idx]
    conf = float(proba[idx])
    ms = int((time.time() - t0) * 1000)
    return label, conf, ms

@app.get("/health")
def health():
    return jsonify({"ok": True})

@app.post("/analyze")
def analyze():
    try:
        data = request.get_json(force=True, silent=False)
    except Exception:
        return jsonify({"error": "Invalid JSON"}), 400

    text = (data.get("text") or "").strip() if isinstance(data, dict) else ""
    if not text:
        return jsonify({"error": "text required"}), 400

    label, conf, ms = infer(text)
    return jsonify({
        "sentiment": label,
        "confidence": round(conf, 4),
        "inferenceMs": ms
    })

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=6001, debug=True)
