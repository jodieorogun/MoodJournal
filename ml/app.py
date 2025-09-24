import re
import numpy as np
import time
from pathlib import Path
from flask import Flask, request, jsonify
from fastapi import FastAPI
from joblib import load

app = Flask(__name__)

path = Path(__file__).parent
package = load(path / 'sentiment_model.joblib')
pipe = package["pipe"]
labelMap = package["labelMap"]

def clean(s: str):
    s = str(s)
    s = s.lower()
    s.replace("n't", " not").replace("'ve", " have").replace("'m", " am")
    s = re.sub(r"[^a-z']", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def predict(text: str):
    t0 = time.time()
    try:
        data = request.get_json(force=True, silent=False)
    except Exception:
        return jsonify({"error":"Invalid JSON"}), 400

    if not isinstance(data, dict) or "text" not in data:
        return jsonify({"error":"Missing 'text'"}), 400

    text = str(data["text"])
    x = [clean(text)]
    proba = pipe.predict_proba(x)[0]     
    idx = int(np.argmax(proba))
    label = labelMap[idx]
    conf  = float(proba[idx])


    out = {
        "sentiment": label,
        "confidence": round(conf, 4),
        "inferenceMs": int((time.time() - t0) * 1000)
    }
    return jsonify(out)

@app.route('/analyze', methods=['POST'])
def analyze():
    data = request.get_json(force=True)
    text = (data.get('text') or '').strip()
    if not text:
        return jsonify({"error": "text required"}), 400
    s, c = predict(text)
    return jsonify({"sentiment": s, "confidence": c})

if __name__ == '__main__':
    app.run(port=6001, debug=True)
