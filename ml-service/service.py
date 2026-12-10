"""Small local HTTP service for the supplied XGBoost power baseline."""
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import math
import os
from pathlib import Path
from urllib.parse import urlparse

import joblib
import pandas as pd

ROOT = Path(__file__).resolve().parent
MODEL_PATH = Path(os.environ.get("MODEL_PATH", ROOT / "model" / "xgb_expected_normal_power_model.joblib"))
MODEL = joblib.load(MODEL_PATH)
FEATURES = [
    "Wind speed (m/s)", "Density adjusted wind speed (m/s)", "Potential_Power_kW",
    "Blade angle (pitch position) A (°)", "Rotor speed (RPM)", "Generator RPM (RPM)",
    "Nacelle ambient temperature (°C)", "Wind_Dir_Sin", "Wind_Dir_Cos",
    "Hour_Sin", "Hour_Cos", "Month_Sin", "Month_Cos", "Turbine_Num",
]

def number(data, key, default=0.0):
    value = data.get(key, default)
    try:
        value = float(value)
        return value if math.isfinite(value) else default
    except (TypeError, ValueError):
        return default

def make_features(data):
    wind = number(data, "windSpeed")
    density = number(data, "airDensity", 1.225)
    rated = max(0.0, number(data, "ratedCapacityKW", 2050))
    rotor = max(0.0, number(data, "rotorDiameterMeters", 92))
    potential = number(data, "potentialPowerKW", min(rated, 0.5 * density * math.pi * (rotor / 2) ** 2 * wind ** 3 / 1000 * 0.42))
    density_adjusted_wind = number(data, "densityAdjustedWindSpeed", wind * (density / 1.225) ** (1 / 3) if density > 0 else 0)
    direction = math.radians(number(data, "windDirection"))
    timestamp = datetime.fromisoformat(str(data.get("timestamp", datetime.now(timezone.utc).isoformat())).replace("Z", "+00:00"))
    if timestamp.tzinfo is None:
        timestamp = timestamp.replace(tzinfo=timezone.utc)
    hour = timestamp.hour + timestamp.minute / 60
    month = timestamp.month
    turbine_num = int("".join(c for c in str(data.get("turbineId", "")) if c.isdigit()) or 0)
    row = {
        "Wind speed (m/s)": wind,
        "Density adjusted wind speed (m/s)": density_adjusted_wind,
        "Potential_Power_kW": potential,
        "Blade angle (pitch position) A (°)": number(data, "bladePitchDegrees"),
        "Rotor speed (RPM)": number(data, "rotorSpeedRPM"),
        "Generator RPM (RPM)": number(data, "generatorRPM"),
        "Nacelle ambient temperature (°C)": number(data, "ambientTemperatureC"),
        "Wind_Dir_Sin": math.sin(direction), "Wind_Dir_Cos": math.cos(direction),
        "Hour_Sin": math.sin(2 * math.pi * hour / 24), "Hour_Cos": math.cos(2 * math.pi * hour / 24),
        "Month_Sin": math.sin(2 * math.pi * month / 12), "Month_Cos": math.cos(2 * math.pi * month / 12),
        "Turbine_Num": turbine_num,
    }
    return pd.DataFrame([[row[name] for name in FEATURES]], columns=FEATURES)

class Handler(BaseHTTPRequestHandler):
    def respond(self, status, body):
        payload = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        if urlparse(self.path).path == "/health":
            return self.respond(200, {"ok": True, "model": "XGBoost expected normal power", "features": FEATURES})
        return self.respond(404, {"error": "Not found"})

    def do_POST(self):
        if urlparse(self.path).path != "/predict":
            return self.respond(404, {"error": "Not found"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            data = json.loads(self.rfile.read(length))
            expected = float(MODEL.predict(make_features(data))[0])
            rated = max(1.0, number(data, "ratedCapacityKW", 2050))
            if not math.isfinite(expected) or expected < 0 or expected > rated * 1.15:
                return self.respond(422, {"error": "Model estimate is outside the valid power range. Check feature availability, turbine domain, and model calibration."})
            actual = max(0.0, number(data, "actualPowerKW"))
            return self.respond(200, {"expectedPowerKW": expected, "residualKW": max(0.0, expected - actual), "model": "xgb_expected_normal_power_model", "updatedAt": datetime.now(timezone.utc).isoformat(), "caveat": "Model trained on Kelmarsh Senvion MM92 turbines; calibrate for this fleet before operational use."})
        except Exception as exc:
            return self.respond(400, {"error": str(exc)})

    def log_message(self, fmt, *args):
        print("[ml-service] " + fmt % args)

if __name__ == "__main__":
    host = os.environ.get("ML_HOST", "127.0.0.1")
    port = int(os.environ.get("ML_PORT", "8001"))
    print(f"Loaded {MODEL_PATH.name}; listening on http://{host}:{port}")
    HTTPServer((host, port), Handler).serve_forever()
