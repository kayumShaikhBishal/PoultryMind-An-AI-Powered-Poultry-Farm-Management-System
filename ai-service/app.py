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
    payload = request.get_json() or {}
    records = payload.get("records", [])
    horizon = int(payload.get("horizon_days", 7))
    horizon = max(1, min(horizon, 60))
    result = forecast_egg_production(records, horizon_days=horizon)
    status = 400 if "error" in result else 200
    return jsonify(result), status


@app.route("/detect-anomalies", methods=["POST"])
def detect_anomalies():
    payload = request.get_json() or {}
    result = detect_farm_anomalies(
        payload.get("egg_records", []),
        payload.get("feed_records", []),
        payload.get("mortality_records", [])
    )
    return jsonify(result), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)