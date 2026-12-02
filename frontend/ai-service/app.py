from flask import Flask, request, jsonify
from flask_cors import CORS
from models import forecast_egg_production, detect_farm_anomalies

app = Flask(__name__)
CORS(app)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "PoultryMind Python AI/ML Engine"})


@app.route("/predict-eggs", methods=["POST"])
def predict_eggs():
    payload = request.get_json(silent=True) or {}
    try:
        horizon = max(1, min(int(payload.get("horizon_days", 7)), 60))
    except (TypeError, ValueError):
        return jsonify({"error": "horizon_days must be a whole number between 1 and 60."}), 400
    result = forecast_egg_production(payload.get("records", []), horizon_days=horizon)
    return jsonify(result), (400 if "error" in result else 200)


@app.route("/detect-anomalies", methods=["POST"])
def detect_anomalies():
    payload = request.get_json(silent=True) or {}
    result = detect_farm_anomalies(
        payload.get("egg_records", []),
        payload.get("feed_records", []),
        payload.get("mortality_records", []),
    )
    return jsonify(result), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)
