"""Import Kelmarsh SCADA ZIP exports into separate MongoDB SCADA collections."""
import argparse
from datetime import datetime, timezone
import math
from pathlib import Path
import re
import zipfile

import pandas as pd
from pymongo import MongoClient

ROOT = Path(__file__).resolve().parents[1]
COLS = {
    "Date and time", "Wind speed (m/s)", "Density adjusted wind speed (m/s)",
    "Wind direction (°)", "Nacelle position (°)", "Vane position 1+2 (°)",
    "Power (kW)", "Potential power default PC (kW)", "Nacelle ambient temperature (°C)",
    "Rotor speed (RPM)", "Generator RPM (RPM)", "Blade angle (pitch position) A (°)",
}

def normalize_header(value):
    value = value.strip().lstrip("# ").strip()
    value = value.replace("Â°C", "°C").replace("Â°", "°")
    value = value.replace("\ufffdC", "°C").replace("\ufffd", "°")
    return value

def finite(value, default=None):
    try:
        result = float(value)
        return result if math.isfinite(result) else default
    except (TypeError, ValueError):
        return default

def mongo_uri_from_env():
    env = ROOT / ".env.local"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if line.strip().startswith("MONGODB_URI="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    return "mongodb://127.0.0.1:27017/invisible-drag-detector"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip_path", type=Path, help="Kelmarsh_SCADA_2016_3082.zip")
    parser.add_argument("--mongo-uri", default=mongo_uri_from_env(), help="Defaults to MONGODB_URI in the project .env.local")
    args = parser.parse_args()
    if not args.zip_path.is_file():
        raise SystemExit(f"ZIP not found: {args.zip_path}")

    client = MongoClient(args.mongo_uri, serverSelectionTimeoutMS=5000)
    client.admin.command("ping")
    db = client.get_default_database(default="invisible-drag-detector")
    turbines = db["turbines"]
    telemetry = db["scada_telemetry"]
    # Only replace data created by this importer; existing demo records and work orders remain intact.
    turbines.delete_many({"dataSource": "SCADA"})
    telemetry.delete_many({"dataSource": "SCADA"})

    imported_total = 0
    with zipfile.ZipFile(args.zip_path) as archive:
        csv_entries = sorted(
    (
        entry for entry in archive.infolist()
        if re.match(r"Turbine_Data_Kelmarsh_\d+_.*\.csv$", Path(entry.filename).name)
    ),
    key=lambda entry: Path(entry.filename).name,
)
        if not csv_entries:
            raise SystemExit("No Turbine_Data_Kelmarsh_*.csv files found in the ZIP.")
        for entry in csv_entries:
            filename = Path(entry.filename).name
            match = re.search(r"Kelmarsh_(\d+)", filename)
            turbine_num = int(match.group(1))
            turbine_id = f"Kelmarsh-{turbine_num}"
            print(f"Reading {filename} ...", flush=True)
            first_metrics = None
            first_timestamp = None
            imported = 0
            with archive.open(entry) as stream:
                chunks = pd.read_csv(
                    stream, skiprows=9, encoding="cp1252", low_memory=False,
                    usecols=lambda name: normalize_header(name) in COLS, chunksize=2500,
                )
                for chunk in chunks:
                    chunk.columns = [normalize_header(name) for name in chunk.columns]
                    for col in COLS - {"Date and time"}:
                        if col in chunk.columns:
                            chunk[col] = pd.to_numeric(chunk[col], errors="coerce")
                    needed = [
    "Wind speed (m/s)",
    "Power (kW)",
    "Potential power default PC (kW)",
]
                    chunk = chunk.dropna(subset=[c for c in needed if c in chunk.columns])
                    docs = []
                    for row in chunk.to_dict(orient="records"):
                        ts = pd.to_datetime(row.get("Date and time"), utc=True, errors="coerce")
                        if pd.isna(ts):
                            continue
                        wind = finite(row.get("Wind speed (m/s)"))
                        actual = finite(row.get("Power (kW)"))
                        potential = finite(row.get("Potential power default PC (kW)"))
                        if wind is None or actual is None or potential is None or wind < 0 or actual < 0 or potential < 0:
                            continue
                        timestamp = ts.to_pydatetime()
                        direction = finite(row.get("Wind direction (°)"), 0.0) % 360
                        nacelle = finite(row.get("Nacelle position (°)"), 0.0) % 360
                        vane = finite(row.get("Vane position 1+2 (°)"), nacelle)
                        yaw_offset = (vane - nacelle + 180) % 360 - 180
                        residual = max(0.0, potential - actual)
                        density_wind = finite(row.get("Density adjusted wind speed (m/s)"), wind)
                        pitch = finite(row.get("Blade angle (pitch position) A (°)"), 0.0)
                        rotor = finite(row.get("Rotor speed (RPM)"), 0.0)
                        generator = finite(row.get("Generator RPM (RPM)"), 0.0)
                        ambient = finite(row.get("Nacelle ambient temperature (°C)"), 0.0)
                        score = min(100.0, max(1.0, 0.85 * wind * wind * abs(math.sin(math.radians(yaw_offset))) * 20))
                        doc = {
                            "dataSource": "SCADA", "turbineId": turbine_id, "timestamp": timestamp,
                            "windSpeed": wind, "densityAdjustedWindSpeed": density_wind,
                            "windDirection": direction, "nacelleYaw": nacelle, "relativeYawOffset": yaw_offset,
                            "activePowerKW": actual, "theoreticalPowerKW": potential, "potentialPowerKW": potential,
                            "bladePitchDegrees": pitch, "rotorSpeedRPM": rotor, "generatorRPM": generator,
                            "ambientTemperatureC": ambient,
                        }
                        docs.append(doc)
                        if first_metrics is None:
                            first_timestamp = timestamp
                            first_metrics = {
                                "windSpeed": wind, "windDirection": direction, "nacelleYaw": nacelle,
                                "relativeYawOffset": yaw_offset, "actualPowerKW": actual,
                                "expectedPowerKW": potential, "residualKW": residual,
                                "potentialPowerKW": potential, "densityAdjustedWindSpeed": density_wind,
                                "bladePitchDegrees": pitch, "rotorSpeedRPM": rotor, "generatorRPM": generator,
                                "ambientTemperatureC": ambient, "dailyFinancialLossUSD": residual * 0.1667 * 0.082 * 144,
                                "mechanicalStressScore": score, "emaYawOffset72h": yaw_offset,
                            }
                    if docs:
                        telemetry.insert_many(docs, ordered=False)
                        imported += len(docs)
            if not first_metrics:
                print(f"Skipped {turbine_id}: no complete measured records found.", flush=True)
                continue
            offset = abs(first_metrics["relativeYawOffset"])
            status = "CRITICAL_YAW_ERROR" if offset >= 7.5 else "MONITORING" if offset >= 4 else "HEALTHY"
            turbines.insert_one({
                "dataSource": "SCADA", "turbineId": turbine_id, "farmName": "Kelmarsh Wind Farm",
                "location": {}, "ratedCapacityKW": 2050,
                "rotorDiameterMeters": 92, "status": status, "stressDispatchArmed": True,
                "currentMetrics": first_metrics, "scadaCursorTimestamp": first_timestamp,
                "updatedAt": first_timestamp,
            })
            imported_total += imported
            print(f"Imported {imported:,} real readings for {turbine_id}.", flush=True)
    telemetry.create_index([("dataSource", 1), ("turbineId", 1), ("timestamp", 1)])
    client.close()
    print(f"Done. Imported {imported_total:,} readings across {len(csv_entries)} files into scada_telemetry.", flush=True)

if __name__ == "__main__":
    main()
