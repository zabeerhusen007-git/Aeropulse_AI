"""
AeroPulse AI (COLOSSUS 3.0) - Layer 1: Data Ingestion, Open-Meteo Weather Truth Gate & SCADA Hygiene
Handles static turbine topology, multi-physics SCADA simulation (12,000+ rows across KWF1-KWF6),
Open-Meteo API weather query, air-density normalization (IEC 61400-12), circular vector trigonometry,
30-minute rolling momentum features, and hygiene filters.
"""

import os
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import requests

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

DATA_DIR = PROJECT_ROOT / "data"
MODELS_DIR = PROJECT_ROOT / "models"
OUTPUTS_DIR = PROJECT_ROOT / "outputs"

# Standard Fallback for Weather Truth Gate if offline or timeout
OFFLINE_WEATHER_FALLBACK = {
    "temp_c": 14.2,
    "pressure_hpa": 1015.0,
    "humidity_pct": 68.0,
    "source": "Offline Fallback Cache (52.40°N, -0.944°W)",
}


def ensure_directories():
    """Ensure data/, models/, and outputs/ directories exist."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)


def get_live_weather_truth(lat=52.40, lon=-0.944, timeout_sec=2.0):
    """
    Open-Meteo Weather API Truth Gate.
    Fetches real-time ambient temperature, surface pressure, and relative humidity for (52.400, -0.944).
    Calculates real atmospheric air density (rho) and icing risk.
    Falls back gracefully within 2.0 seconds to maintain 100% offline operability.
    """
    url = (
        f"https://api.open-meteo.com/v1/forecast?"
        f"latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,surface_pressure"
    )
    weather_data = OFFLINE_WEATHER_FALLBACK.copy()
    try:
        resp = requests.get(url, timeout=timeout_sec)
        if resp.status_code == 200:
            payload = resp.json().get("current", {})
            weather_data["temp_c"] = float(payload.get("temperature_2m", 14.2))
            weather_data["pressure_hpa"] = float(payload.get("surface_pressure", 1015.0))
            weather_data["humidity_pct"] = float(payload.get("relative_humidity_2m", 68.0))
            weather_data["source"] = "Open-Meteo Live API Truth Gate"
    except Exception:
        # Graceful fallback without crashing
        weather_data["source"] = "Open-Meteo Fallback (Offline Mode)"

    # Ideal Gas Law for Moist/Dry Air Density: rho = P / (R_spec * T_kelvin)
    # P in Pa (hPa * 100), R_dry = 287.05 J/(kg·K), T in K
    temp_k = weather_data["temp_c"] + 273.15
    pressure_pa = weather_data["pressure_hpa"] * 100.0
    rho = pressure_pa / (287.05 * temp_k)
    weather_data["air_density_rho"] = round(float(rho), 4)

    # Icing conditions: Temp below 2°C with high relative humidity (>85%)
    weather_data["icing_risk"] = bool(
        weather_data["temp_c"] < 2.0 and weather_data["humidity_pct"] > 85.0
    )
    return weather_data


def generate_kelmarsh_static(output_path=None):
    """
    Generates kelmarsh_static.csv:
    6 Senvion MM92 commercial turbines (KWF1 to KWF6, 2050 kW rated power, 92.5m rotor diameter, 68.5m hub height)
    at Kelmarsh GPS coordinates around (52.400°N, -0.944°W) where KWF1 sits directly West/Upwind (~270°) of KWF4 and KWF2.
    """
    ensure_directories()
    if output_path is None:
        output_path = DATA_DIR / "kelmarsh_static.csv"
    output_path = Path(output_path)

    data = [
        {
            "Turbine_ID": "KWF1",
            "Latitude": 52.4010,
            "Longitude": -0.9540,
            "Model": "Senvion MM92",
            "Rated_Power_kW": 2050.0,
            "Rotor_Diameter_m": 92.5,
            "Hub_Height_m": 68.5,
            "Cut_In_Speed_ms": 3.0,
            "Rated_Speed_ms": 12.5,
            "Cut_Out_Speed_ms": 25.0,
            "Role": "Upwind Freestream Reference",
        },
        {
            "Turbine_ID": "KWF2",
            "Latitude": 52.4008,
            "Longitude": -0.9465,
            "Model": "Senvion MM92",
            "Rated_Power_kW": 2050.0,
            "Rotor_Diameter_m": 92.5,
            "Hub_Height_m": 68.5,
            "Cut_In_Speed_ms": 3.0,
            "Rated_Speed_ms": 12.5,
            "Cut_Out_Speed_ms": 25.0,
            "Role": "Mid-Farm Downwind Wake Sensor",
        },
        {
            "Turbine_ID": "KWF3",
            "Latitude": 52.4050,
            "Longitude": -0.9420,
            "Model": "Senvion MM92",
            "Rated_Power_kW": 2050.0,
            "Rotor_Diameter_m": 92.5,
            "Hub_Height_m": 68.5,
            "Cut_In_Speed_ms": 3.0,
            "Rated_Speed_ms": 12.5,
            "Cut_Out_Speed_ms": 25.0,
            "Role": "North Flank Sensor",
        },
        {
            "Turbine_ID": "KWF4",
            "Latitude": 52.4005,
            "Longitude": -0.9380,
            "Model": "Senvion MM92",
            "Rated_Power_kW": 2050.0,
            "Rotor_Diameter_m": 92.5,
            "Hub_Height_m": 68.5,
            "Cut_In_Speed_ms": 3.0,
            "Rated_Speed_ms": 12.5,
            "Cut_Out_Speed_ms": 25.0,
            "Role": "Deep Downwind Shadowed Asset (Critical)",
        },
        {
            "Turbine_ID": "KWF5",
            "Latitude": 52.3960,
            "Longitude": -0.9440,
            "Model": "Senvion MM92",
            "Rated_Power_kW": 2050.0,
            "Rotor_Diameter_m": 92.5,
            "Hub_Height_m": 68.5,
            "Cut_In_Speed_ms": 3.0,
            "Rated_Speed_ms": 12.5,
            "Cut_Out_Speed_ms": 25.0,
            "Role": "South Grid Feeder (Curtailment Test)",
        },
        {
            "Turbine_ID": "KWF6",
            "Latitude": 52.3965,
            "Longitude": -0.9360,
            "Model": "Senvion MM92",
            "Rated_Power_kW": 2050.0,
            "Rotor_Diameter_m": 92.5,
            "Hub_Height_m": 68.5,
            "Cut_In_Speed_ms": 3.0,
            "Rated_Speed_ms": 12.5,
            "Cut_Out_Speed_ms": 25.0,
            "Role": "South-East Downwind Asset (High Wear)",
        },
    ]
    df = pd.DataFrame(data)
    df.to_csv(output_path, index=False)
    return df


def calculate_senvion_power(v_norm, rated_power=2050.0, cut_in=3.0, rated_speed=12.5, cut_out=25.0):
    """Calculates ideal theoretical power (kW) for Senvion MM92 based on normalized wind speed."""
    if v_norm <= cut_in or v_norm >= cut_out:
        return 0.0
    if v_norm >= rated_speed:
        return float(rated_power)
    ratio = (v_norm - cut_in) / (rated_speed - cut_in)
    return float(rated_power * np.clip(ratio**2.95, 0.0, 1.0))


def generate_kelmarsh_scada(output_path=None, n_samples_per_turbine=2000):
    """
    Generates kelmarsh_scada.csv:
    2,000 timestamps per turbine (12,000 rows total) of 10-minute SCADA telemetry.
    Injects precise multi-physics signatures:
      - KWF1 (Healthy Upwind Reference): Freestream reference turbine (+0.3° yaw offset, 61.0°C bearing, 0.11 m/s² vibration).
      - KWF4 (Critical P1 Asset): +7.4° Static Yaw Misalignment (internal wind vane drifted, controller reads 0.0° error,
              caught via Upwind Fleet Consensus) + shadowed by KWF1 wake along 270° wind + 0.8° Blade B Pitch Actuator Lag
              + 76.0°C Main Bearing Temp + 0.52 m/s² Tower Vibration (350 kW total deficit -> ₹31,500/day energy bleed + ₹6,300/day wear penalty = ₹37,800/day).
      - KWF6 (High Structural Wear): 78.5°C Gearbox Bearing Thermal Stress + 0.58 m/s² Tower Vibration + +4.8° yaw drift
              (210 kW deficit -> ₹18,900/day energy + ₹9,600/day hardware wear risk = ₹28,500/day).
      - KWF2 (Wake Shadowed): Downstream wake turbulence from KWF1 (165 kW deficit -> ₹14,850/day).
      - KWF3 (Pitch Imbalance): 0.95° Blade Pitch Asymmetry between Blades A, B, and C (110 kW deficit -> ₹9,900/day).
      - KWF5 (Intentional Grid Curtailment): Grid operator power cap with blades intentionally feathered > 6.5° at moderate wind speeds.
    """
    ensure_directories()
    if output_path is None:
        output_path = DATA_DIR / "kelmarsh_scada.csv"
    output_path = Path(output_path)

    np.random.seed(42)
    turbines = ["KWF1", "KWF2", "KWF3", "KWF4", "KWF5", "KWF6"]

    # Generate 2,000 timestamps at 10-minute intervals
    timestamps = pd.date_range(end="2026-11-13 12:00:00", periods=n_samples_per_turbine, freq="10min")

    t = np.linspace(0, 14 * 2 * np.pi, n_samples_per_turbine)
    base_wind_speed = 8.8 + 2.2 * np.sin(t / 3.0) + 1.2 * np.cos(t / 1.5) + np.random.normal(0, 0.6, n_samples_per_turbine)
    base_wind_speed = np.clip(base_wind_speed, 3.2, 14.5)

    base_wind_dir = 270.0 + 14.0 * np.sin(t / 4.0) + np.random.normal(0, 3.5, n_samples_per_turbine)
    base_wind_dir = np.mod(base_wind_dir, 360.0)

    weather_truth = get_live_weather_truth()
    rho = weather_truth["air_density_rho"]

    all_rows = []

    for i, ts in enumerate(timestamps):
        ws_freestream = base_wind_speed[i]
        wd_freestream = base_wind_dir[i]
        turbulence_freestream = 0.55 + 0.15 * (ws_freestream / 10.0) + np.random.uniform(0.02, 0.08)

        for tid in turbines:
            v_norm_free = ws_freestream * ((rho / 1.225) ** (1.0 / 3.0))
            theoretical_kw = calculate_senvion_power(v_norm_free)

            local_ws = ws_freestream
            true_wind_dir = wd_freestream
            nacelle_pos = true_wind_dir
            blade_pitch_a = max(0.0, (local_ws - 9.0) * 0.8) if local_ws > 9.0 else 0.1
            blade_pitch_b = blade_pitch_a
            blade_pitch_c = blade_pitch_a
            rotor_rpm = 12.0 + 3.0 * (local_ws / 12.0)
            bearing_baseline = 40.0 + 0.45 * weather_truth["temp_c"] + 0.0075 * theoretical_kw + 0.4 * rotor_rpm
            gearbox_oil_temp = 56.0 + 0.008 * theoretical_kw + np.random.normal(0, 0.4)
            main_bearing_temp = bearing_baseline + np.random.normal(0, 0.3)
            tower_accel = 0.11 + 0.015 * (local_ws / 10.0) + np.random.normal(0, 0.01)
            active_power = theoretical_kw * np.random.uniform(0.985, 1.005)

            if tid == "KWF1":
                # Healthy Freestream Reference
                yaw_drift = 0.3
                nacelle_pos = (true_wind_dir - yaw_drift) % 360.0
                main_bearing_temp = bearing_baseline + np.random.normal(0, 0.25)
                tower_accel = 0.11 + np.random.normal(0, 0.01)
                active_power = theoretical_kw * 0.995

            elif tid == "KWF2":
                # Wake Shadowed Downstream of KWF1 along 270° wind
                yaw_drift = 0.8
                nacelle_pos = (true_wind_dir - yaw_drift) % 360.0
                if 255.0 <= true_wind_dir <= 285.0:
                    wake_shadow_loss = 165.0
                    local_ws = ws_freestream * 0.90
                    active_power = max(0.0, theoretical_kw - wake_shadow_loss + np.random.normal(0, 3.0))
                else:
                    active_power = theoretical_kw * 0.985
                main_bearing_temp = bearing_baseline + 2.5 + np.random.normal(0, 0.3)
                tower_accel = 0.18 + np.random.normal(0, 0.015)

            elif tid == "KWF3":
                # Rotor Pitch Imbalance: Blade B actuator lag ~0.95°
                yaw_drift = 0.5
                nacelle_pos = (true_wind_dir - yaw_drift) % 360.0
                blade_pitch_b = blade_pitch_a + 0.95
                blade_pitch_c = blade_pitch_a + 0.05
                pitch_loss = 110.0 + np.random.normal(0, 4.0)
                active_power = max(0.0, theoretical_kw - pitch_loss)
                main_bearing_temp = bearing_baseline + 3.0 + np.random.normal(0, 0.3)
                tower_accel = 0.24 + np.random.normal(0, 0.02)

            elif tid == "KWF4":
                # Critical P1 Asset:
                # +7.4° Static Yaw Misalignment (controller reads 0.0 error, internal vane drifted)
                # KWF1 Wake Shadow along 270° wind
                # Blade B 0.80° pitch lag
                # Main bearing 76.0°C, tower vibration 0.52 m/s²
                # 350 kW deficit -> ₹31,500/day energy + ₹6,300/day wear penalty = ₹37,800/day
                yaw_drift = 7.4
                nacelle_pos = (true_wind_dir - yaw_drift) % 360.0
                blade_pitch_b = blade_pitch_a + 0.80
                total_deficit = 350.0 + np.random.normal(0, 4.0)
                active_power = max(0.0, theoretical_kw - total_deficit)
                main_bearing_temp = 76.0 + np.random.normal(0, 0.4)
                gearbox_oil_temp = 71.5 + np.random.normal(0, 0.4)
                tower_accel = 0.52 + np.random.normal(0, 0.02)

            elif tid == "KWF5":
                # Intentional Grid Curtailment:
                # Operator power ceiling with blades feathered > 6.5°
                yaw_drift = 0.4
                nacelle_pos = (true_wind_dir - yaw_drift) % 360.0
                blade_pitch_a = 6.8 + np.random.normal(0, 0.1)
                blade_pitch_b = 6.8 + np.random.normal(0, 0.1)
                blade_pitch_c = 6.8 + np.random.normal(0, 0.1)
                active_power = min(1250.0, theoretical_kw * 0.70)
                main_bearing_temp = bearing_baseline - 1.0 + np.random.normal(0, 0.3)
                tower_accel = 0.12 + np.random.normal(0, 0.01)

            elif tid == "KWF6":
                # High Structural Wear:
                # 78.5°C Gearbox Bearing Thermal Stress + 0.58 m/s² vibration + +4.8° yaw drift
                # 210 kW deficit -> ₹18,900/day energy + ₹9,600/day wear risk = ₹28,500/day
                yaw_drift = 4.8
                nacelle_pos = (true_wind_dir - yaw_drift) % 360.0
                active_power = max(0.0, theoretical_kw - 210.0 + np.random.normal(0, 4.0))
                gearbox_oil_temp = 78.5 + np.random.normal(0, 0.5)
                main_bearing_temp = 74.2 + np.random.normal(0, 0.4)
                tower_accel = 0.58 + np.random.normal(0, 0.02)

            reactive_power = active_power * 0.12 + np.random.normal(0, 4.0)

            all_rows.append({
                "Date/Time": ts.strftime("%Y-%m-%d %H:%M:%S"),
                "Turbine_ID": tid,
                "Wind_Speed_ms": round(float(local_ws), 2),
                "Wind_Speed_Std_ms": round(float(turbulence_freestream), 3),
                "Wind_Direction_deg": round(float(true_wind_dir), 2),
                "Nacelle_Position_deg": round(float(nacelle_pos), 2),
                "Active_Power_kW": round(float(active_power), 1),
                "Theoretical_Power_kW": round(float(theoretical_kw), 1),
                "Blade_Pitch_A_deg": round(float(blade_pitch_a), 2),
                "Blade_Pitch_B_deg": round(float(blade_pitch_b), 2),
                "Blade_Pitch_C_deg": round(float(blade_pitch_c), 2),
                "Gearbox_Oil_Temp_C": round(float(gearbox_oil_temp), 1),
                "Main_Bearing_Temp_C": round(float(main_bearing_temp), 1),
                "Tower_Transverse_Accel_ms2": round(float(tower_accel), 3),
                "Rotor_RPM": round(float(rotor_rpm), 2),
                "Grid_Reactive_Power_kVAr": round(float(reactive_power), 1),
            })

    scada_df = pd.DataFrame(all_rows)
    scada_df.to_csv(output_path, index=False)
    return scada_df


def load_and_preprocess_scada(file_path=None):
    """
    Loads SCADA telemetry and applies:
      1. Open-Meteo Weather Truth Gate (air density rho, icing risk).
      2. Cut-in wind speed filter (Wind_Speed_ms > 3.0 m/s).
      3. Removal of shutdown zeros and negative anomalies.
      4. 359°->1° circular trigonometric vector transformation (sin_wind_dir, cos_wind_dir).
      5. Air-density normalized wind speed (v_norm = v * (rho/1.225)^(1/3)).
      6. Rolling 30-minute momentum features (window=3 for 10-min SCADA).
    Returns (cleaned_df, weather_metadata).
    """
    ensure_directories()
    if file_path is None:
        file_path = DATA_DIR / "kelmarsh_scada.csv"
    file_path = Path(file_path)

    static_file = DATA_DIR / "kelmarsh_static.csv"
    if not static_file.exists():
        generate_kelmarsh_static()

    if not file_path.exists():
        generate_kelmarsh_scada(file_path)

    df = pd.read_csv(file_path)
    df["Date/Time"] = pd.to_datetime(df["Date/Time"])

    # 1. Weather Truth Gate
    weather = get_live_weather_truth()
    rho = weather["air_density_rho"]

    # 2. Hygiene Filters: Cut-in filter (> 3.0 m/s) and zero power removal
    clean_df = df[
        (df["Wind_Speed_ms"] > 3.0) &
        (df["Active_Power_kW"] > 10.0) &
        (df["Theoretical_Power_kW"] > 10.0)
    ].copy()

    # 3. Air-Density Normalization (IEC 61400-12 standard)
    clean_df["air_density_rho"] = rho
    clean_df["v_norm"] = clean_df["Wind_Speed_ms"] * ((rho / 1.225) ** (1.0 / 3.0))

    # 4. Circular Trigonometric Vector Encoding (fixes 359° -> 1° discontinuity)
    rad_dir = np.radians(clean_df["Wind_Direction_deg"])
    clean_df["sin_wind_dir"] = np.sin(rad_dir)
    clean_df["cos_wind_dir"] = np.cos(rad_dir)

    rad_nac = np.radians(clean_df["Nacelle_Position_deg"])
    clean_df["sin_nacelle_pos"] = np.sin(rad_nac)
    clean_df["cos_nacelle_pos"] = np.cos(rad_nac)

    clean_df["ambient_temp_c"] = weather["temp_c"]
    clean_df["icing_risk"] = weather["icing_risk"]

    # 5. Rolling 30-minute momentum features (3 consecutive 10-min intervals)
    clean_df = clean_df.sort_values(["Turbine_ID", "Date/Time"]).reset_index(drop=True)
    clean_df["Wind_Speed_Rolling_Mean_30m"] = (
        clean_df.groupby("Turbine_ID")["Wind_Speed_ms"]
        .rolling(window=3, min_periods=1)
        .mean()
        .reset_index(drop=True)
    )
    clean_df["Active_Power_Rolling_Mean_30m"] = (
        clean_df.groupby("Turbine_ID")["Active_Power_kW"]
        .rolling(window=3, min_periods=1)
        .mean()
        .reset_index(drop=True)
    )
    clean_df["Wind_Speed_Rolling_Std_30m"] = (
        clean_df.groupby("Turbine_ID")["Wind_Speed_ms"]
        .rolling(window=3, min_periods=1)
        .std()
        .fillna(0.0)
        .reset_index(drop=True)
    )

    return clean_df, weather


if __name__ == "__main__":
    print("[*] Initializing Layer 1: Preprocessing & Weather Truth Gate...")
    ensure_directories()
    static_df = generate_kelmarsh_static()
    print(f"[+] Static Topology: {len(static_df)} Turbines created.")
    scada_df = generate_kelmarsh_scada()
    print(f"[+] SCADA Telemetry: {len(scada_df)} Rows created.")
    clean_data, w_meta = load_and_preprocess_scada()
    print(f"[+] Cleaned SCADA dataset ready: {len(clean_data)} rows. Air Density = {w_meta['air_density_rho']} kg/m³")
