from flask import Flask, request, jsonify

app = Flask(__name__)

@app.route('/analyze', methods=['POST'])
def analyze():
    data = request.json
    text = data.get('text', '')
    return jsonify({"sentiment": "neutral", "confidence": 0.5, "input": text})

if __name__ == '__main__':
    app.run(port=6001, debug=True)