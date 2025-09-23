from flask import Flask, request, jsonify
import re

app = Flask(__name__)

POS = {"good", "great", "amazing", "happy", "love", "excited", "proud", "peaceful", "calm", "grateful", "awesome"}
NEG = {"bad", "terrible", "awful", "sad", "angry", "stressed", "anxious", "worried", "hate", "upset", "tired"}

def quick_predict(text: str):
    tokens = re.findall(r"[a-z']+", text.lower())
    pos = sum(t in POS for t in tokens)
    neg = sum(t in NEG for t in tokens)
    if pos > neg:
        return "positive", min(0.5 + 0.1 * pos, 0.99)
    if neg > pos:
        return "negative", min(0.5 + 0.1 * neg, 0.99)
    return "neutral", 0.5

@app.route('/analyze', methods=['POST'])
def analyze():
    data = request.get_json(force=True)
    text = (data.get('text') or '').strip()
    if not text:
        return jsonify({"error": "text required"}), 400
    s, c = quick_predict(text)
    return jsonify({"sentiment": s, "confidence": c})

if __name__ == '__main__':
    app.run(port=6001, debug=True)
