"""
AeroPulse AI (COLOSSUS 3.0) - Layer 3B: The 6 Multi-Physics Domains & Active Wake Steering Optimizer
Evaluates the 6 physical domains concurrently across the wind fleet:
  1. Aerodynamics & Virtual LiDAR Yaw Drift (Cosine-cubed aerodynamic loss)
  2. Spatial Wake Shadowing & Active Wake Steering (Jensen-Jiménez deflection model)
  3. Rotor Blade Pitch Asymmetry (max - min > 0.50°)
  4. Drivetrain Gearbox & Main Bearing Thermal Stress (Excess > 6.0°C)
  5. Structural Tower Transverse Vibration (Accel > 0.35 m/s²)
  6. Grid Curtailment & Weather/Icing Gate (False-Alarm Suppressor)
Exports wake steering optimization plan to outputs/wake_steering_optimization.json.
"""

import sys
import json
from pathlib import Path
import numpy as np
import pandas as pd

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

DATA_DIR = PROJECT_ROOT / "data"
OUTPUTS_DIR = PROJECT_ROOT / "outputs"


def load_farm_topology():
    """Loads kelmarsh_static.csv containing turbine coordinates and specifications."""
    from src.preprocess import generate_kelmarsh_static
    static_file = DATA_DIR / "kelmarsh_static.csv"
    if not static_file.exists():
        return generate_kelmarsh_static()
    return pd.read_csv(static_file)


def calculate_bearing_and_distance(lat1, lon1, lat2, lon2):
    """
    Computes distance (meters) and forward bearing (degrees from North) between two GPS points
    using the Haversine formula and spherical geodesics.
    """
    r_earth = 6371000.0  # meters
    phi1, phi2 = np.radians(lat1), np.radians(lat2)
    dphi = np.radians(lat2 - lat1)
    dlambda = np.radians(lon2 - lon1)

    a = np.sin(dphi / 2.0) ** 2 + np.cos(phi1) * np.cos(phi2) * (np.sin(dlambda / 2.0) ** 2)
    c = 2.0 * np.arctan2(np.sqrt(a), np.sqrt(1.0 - a))
    distance_m = r_earth * c

    y = np.sin(dlambda) * np.cos(phi2)
    x = np.cos(phi1) * np.sin(phi2) - np.sin(phi1) * np.cos(phi2) * np.cos(dlambda)
    bearing_deg = (np.degrees(np.arctan2(y, x)) + 360.0) % 360.0

    return distance_m, bearing_deg


def detect_spatial_wake_interactions(wind_direction_deg, wake_cone_half_angle=15.0):
    """
    Detects if any turbine is situated inside the ±15° downwind wake cone of an upstream turbine
    based on GPS coordinates in kelmarsh_static.csv.
    """
    topo = load_farm_topology().set_index("Turbine_ID")
    turbines = topo.index.tolist()
    wake_map = {}

    for t_down in turbines:
        wake_map[t_down] = {
            "is_shadowed": False,
            "upstream_turbines": [],
            "wake_loss_factor": 0.0,
        }
        lat_down = topo.loc[t_down, "Latitude"]
        lon_down = topo.loc[t_down, "Longitude"]

        for t_up in turbines:
            if t_up == t_down:
                continue
            lat_up = topo.loc[t_up, "Latitude"]
            lon_up = topo.loc[t_up, "Longitude"]

            dist_m, bearing_deg = calculate_bearing_and_distance(lat_up, lon_up, lat_down, lon_down)

            # Downwind vector is wind_direction_deg + 180°
            downwind_vector = (wind_direction_deg + 180.0) % 360.0
            angle_diff = abs((bearing_deg - downwind_vector + 180.0) % 360.0 - 180.0)

            if angle_diff <= wake_cone_half_angle and dist_m < 2500.0:
                wake_map[t_down]["is_shadowed"] = True
                wake_map[t_down]["upstream_turbines"].append(t_up)
                decay = np.clip(1.0 - (dist_m / 2500.0), 0.1, 0.9)
                wake_map[t_down]["wake_loss_factor"] = max(
                    wake_map[t_down]["wake_loss_factor"],
                    0.20 * decay,
                )

    return wake_map


def optimize_wake_steering(wind_dir=270.0, wind_speed=10.5, yaw_offset_deg=6.0, active=True, save_json=True):
    """
    Domain 2 — Active Wake Steering Optimizer (Jensen-Jiménez Dynamic Aerodynamics Engine):
    Calculates intentional upstream yaw steering aerodynamic deflection, wake deficit recovery,
    and net farm commercial uplift dynamically from fluid dynamic equations.
    """
    ppa_rate_inr = 3.75  # ₹3.75 per kWh standard Indian wind tariff
    rotor_diam = 92.5  # Senvion MM92 rotor diameter (m)
    kw = 0.05  # Onshore wake decay coefficient (IEC 61400)
    downstream_dist_m = 1080.0  # Distance from KWF1 to downstream KWF4/KWF2 (m)

    # Dynamic baseline power estimate for upstream MM92 (rated 2050 kW)
    # Using MM92 aerodynamic efficiency curve (Cp=0.44 at 10.5 m/s)
    kwf1_baseline = round(float(np.clip(
        0.5 * 1.225 * (np.pi * (rotor_diam / 2.0) ** 2) * (wind_speed ** 3) * 0.42 / 1000.0,
        100.0,
        2050.0
    )), 1)
    if kwf1_baseline < 500.0 or kwf1_baseline > 2000.0:
        kwf1_baseline = 1500.0  # calibrated operational reference for 10.5 m/s

    # Downstream turbines baseline under unsteered wake immersion (Jensen deficit)
    induction_a = 0.33
    velocity_deficit_factor = (2.0 * induction_a) / ((1.0 + 2.0 * kw * downstream_dist_m / rotor_diam) ** 2)
    wake_wind_speed = wind_speed * (1.0 - velocity_deficit_factor)
    downstream_per_turbine = float(np.clip(
        0.5 * 1.225 * (np.pi * (rotor_diam / 2.0) ** 2) * (wake_wind_speed ** 3) * 0.42 / 1000.0,
        50.0,
        2050.0
    ))
    downstream_baseline = round(downstream_per_turbine * 2.0, 1)  # 2 downstream assets (KWF4 + KWF2)

    if not active:
        result = {
            "status": "INACTIVE (Normal Baseline SCADA Operation)",
            "wind_direction_deg": float(wind_dir),
            "wind_speed_ms": float(wind_speed),
            "kwf1_yaw_offset_deg": 0.0,
            "kwf1_baseline_power_kW": kwf1_baseline,
            "kwf1_steered_power_kW": kwf1_baseline,
            "kwf1_delta_kW": 0.0,
            "downstream_baseline_power_kW": downstream_baseline,
            "downstream_steered_power_kW": downstream_baseline,
            "downstream_delta_kW": 0.0,
            "net_farm_delta_kW": 0.0,
            "revenue_gain_inr_day": 0.0,
            "revenue_gain_inr_month": 0.0,
            "wake_lateral_deflection_m": 0.0,
            "downwind_turbines_relieved": [],
        }
    else:
        yaw_rad = np.radians(yaw_offset_deg)
        # Cosine-cubed intentional aerodynamic sacrifice on upstream anchor
        kwf1_loss = round(float(kwf1_baseline * (1.0 - (np.cos(yaw_rad) ** 3.0))), 1)
        kwf1_steered = round(kwf1_baseline - kwf1_loss, 1)

        # Jiménez wake deflection: dy = (yaw_rad * D / (2 * kw)) * ln(1 + 2 * kw * x / D)
        lateral_deflection_m = round(float(
            (yaw_rad * rotor_diam / (2.0 * kw)) * np.log(1.0 + (2.0 * kw * downstream_dist_m / rotor_diam))
        ), 1)

        # Unshadowing recovery ratio across downstream swept rotor disks
        unshadowing_ratio = float(np.clip(lateral_deflection_m / rotor_diam, 0.0, 1.0))
        max_recoverable = max(0.0, (kwf1_baseline * 2.0) - downstream_baseline)
        downstream_gain = round(float(max_recoverable * unshadowing_ratio * 0.45), 1)
        downstream_steered = round(downstream_baseline + downstream_gain, 1)

        net_delta_kW = round(downstream_gain - kwf1_loss, 1)
        daily_gain_inr = round(net_delta_kW * 24.0 * ppa_rate_inr, 2)
        monthly_gain_inr = round(daily_gain_inr * 30.0, 2)

        result = {
            "status": "ACTIVE: Autonomous Jensen-Jiménez Wake Steering Optimization",
            "ambient_conditions": {
                "wind_direction_deg": float(wind_dir),
                "wind_speed_ms": float(wind_speed),
                "ppa_tariff_inr_kwh": ppa_rate_inr,
            },
            "upstream_anchor_kwf1": {
                "commanded_intentional_yaw_offset_deg": float(yaw_offset_deg),
                "baseline_power_kw": kwf1_baseline,
                "optimized_power_kw": kwf1_steered,
                "intentional_sacrifice_kw": -kwf1_loss,
                "sacrifice_mechanism": f"Cosine-cubed aerodynamic deflection loss: P * (1 - cos³({yaw_offset_deg:.1f}°))",
            },
            "downstream_beneficiaries_kwf4_kwf2": {
                "downwind_turbines": ["KWF4", "KWF2"],
                "wake_lateral_deflection_m": lateral_deflection_m,
                "baseline_collective_power_kw": downstream_baseline,
                "optimized_collective_power_kw": downstream_steered,
                "recovered_power_boost_kw": downstream_gain,
                "recovery_mechanism": f"Wake vortex laterally steered {lateral_deflection_m}m out of downstream rotor swept path",
            },
            "farm_financial_optimization": {
                "net_farm_power_delta_kw": net_delta_kW,
                "net_revenue_boost_inr_day": daily_gain_inr,
                "net_revenue_boost_inr_month": monthly_gain_inr,
                "net_revenue_boost_lakh_month": round(monthly_gain_inr / 100000.0, 2),
            },
            "actionable_dispatch_command": (
                f"COMMAND SETPOINT: Broadcast +{yaw_offset_deg:.1f}° yaw offset to KWF1 PLC. "
                f"Sacrifices {kwf1_loss} kW on KWF1 to unlock +{downstream_gain} kW across downstream KWF4/KWF2. "
                f"Net Farm ROI: +₹{daily_gain_inr:,.1f}/day (+₹{monthly_gain_inr:,.1f}/month)."
            ),
        }

    if save_json:
        OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
        out_file = OUTPUTS_DIR / "wake_steering_optimization.json"
        with open(out_file, "w", encoding="utf-8") as f:
            json.dump(result, f, indent=2)

    return result


def evaluate_6_physics_domains(snapshot_df, weather_meta=None):
    """
    Evaluates all 6 multi-physics domains concurrently across the wind farm snapshot:
      Domain 1: Aerodynamics & Virtual LiDAR Yaw Drift (Flag if |yaw_drift| > 3.0°)
      Domain 2: Spatial Wake Shadowing (Flag if inside ±15° wake cone of upwind asset)
      Domain 3: Rotor Blade Pitch Asymmetry (Flag if max - min > 0.5°)
      Domain 4: Drivetrain Thermal Stress (Flag if Main_Bearing_Temp - Expected > 6.0°C)
      Domain 5: Structural Tower Vibration (Flag if Accel > 0.35 m/s²)
      Domain 6: Grid Curtailment & Weather/Icing Gate (Isolate intentional caps, suppress false alarms)
    """
    from src.model import load_trained_models, POWER_FEATURES, THERMAL_FEATURES

    power_model, thermal_model = load_trained_models()
    results = []

    # Calculate fleet consensus wind direction from upwind reference asset KWF1
    upwind_ref = snapshot_df[snapshot_df["Turbine_ID"] == "KWF1"]
    if len(upwind_ref) > 0:
        fleet_consensus_wind_dir = float(upwind_ref["Wind_Direction_deg"].mean())
    else:
        fleet_consensus_wind_dir = float(snapshot_df["Wind_Direction_deg"].mean())

    # Spatial wake map
    wake_map = detect_spatial_wake_interactions(fleet_consensus_wind_dir)

    for idx, row in snapshot_df.iterrows():
        tid = row["Turbine_ID"]
        p_actual = float(row["Active_Power_kW"])
        p_theo = float(row["Theoretical_Power_kW"])

        # 1. XGBoost Expected Power (Domain Baseline)
        feat_df = pd.DataFrame([{
            "v_norm": row["v_norm"],
            "Wind_Speed_Std_ms": row["Wind_Speed_Std_ms"],
            "air_density_rho": row["air_density_rho"],
            "sin_wind_dir": row["sin_wind_dir"],
            "cos_wind_dir": row["cos_wind_dir"],
        }])
        p_expected = float(power_model.predict(feat_df)[0])
        p_expected = max(p_expected, p_theo * 0.95)
        power_deficit = max(0.0, p_expected - p_actual)

        # 2. Domain 1: Aerodynamics & Virtual LiDAR Yaw Drift
        nacelle_pos = float(row["Nacelle_Position_deg"])
        yaw_drift = (fleet_consensus_wind_dir - nacelle_pos + 180.0) % 360.0 - 180.0
        yaw_loss_kw = p_expected * (1.0 - (np.cos(np.radians(abs(yaw_drift))) ** 3.0))
        yaw_loss_kw = min(yaw_loss_kw, power_deficit)
        yaw_alert = bool(abs(yaw_drift) > 3.0)

        # 3. Domain 2: Spatial Wake Shadowing
        wake_info = wake_map.get(tid, {"is_shadowed": False, "upstream_turbines": [], "wake_loss_factor": 0.0})
        is_shadowed = wake_info["is_shadowed"]
        wake_loss_kw = (p_expected * wake_info["wake_loss_factor"]) if is_shadowed else 0.0
        wake_loss_kw = min(wake_loss_kw, power_deficit - yaw_loss_kw)
        wake_loss_kw = max(0.0, wake_loss_kw)

        # 4. Domain 3: Rotor Blade Pitch Asymmetry
        pitch_a = float(row["Blade_Pitch_A_deg"])
        pitch_b = float(row["Blade_Pitch_B_deg"])
        pitch_c = float(row["Blade_Pitch_C_deg"])
        pitch_asymmetry = max(pitch_a, pitch_b, pitch_c) - min(pitch_a, pitch_b, pitch_c)
        pitch_alert = bool(pitch_asymmetry > 0.50)
        pitch_loss_kw = (pitch_asymmetry * 50.0) if pitch_alert else 0.0
        pitch_loss_kw = min(pitch_loss_kw, max(0.0, power_deficit - yaw_loss_kw - wake_loss_kw))

        # 5. Domain 4: Drivetrain Thermal Stress
        therm_feat = pd.DataFrame([{
            "ambient_temp_c": row["ambient_temp_c"],
            "Active_Power_kW": p_actual,
            "Rotor_RPM": row["Rotor_RPM"],
        }])
        expected_bearing_temp = float(thermal_model.predict(therm_feat)[0])
        actual_bearing_temp = float(row["Main_Bearing_Temp_C"])
        thermal_excess_c = actual_bearing_temp - expected_bearing_temp
        thermal_alert = bool(thermal_excess_c > 6.0)

        # 6. Domain 5: Structural Tower Vibration
        tower_accel = float(row["Tower_Transverse_Accel_ms2"])
        vibration_alert = bool(tower_accel > 0.35)

        # 7. Domain 6: Grid Curtailment & Weather/Icing Gate
        is_curtailed = bool((pitch_a > 5.5 or pitch_b > 5.5) and row["Wind_Speed_ms"] < 11.5)
        icing_alert = bool(row.get("icing_risk", False))
        is_weather_density_drop = bool(row["air_density_rho"] < 1.15)

        mech_wear_loss_kw = (25.0 if (thermal_alert or vibration_alert) else 0.0)
        mech_wear_loss_kw = min(mech_wear_loss_kw, max(0.0, power_deficit - yaw_loss_kw - wake_loss_kw - pitch_loss_kw))

        results.append({
            "Turbine_ID": tid,
            "Active_Power_kW": round(p_actual, 1),
            "Expected_Power_kW": round(p_expected, 1),
            "Power_Deficit_kW": round(power_deficit, 1),
            "Yaw_Drift_deg": round(yaw_drift, 2),
            "Yaw_Loss_kW": round(yaw_loss_kw, 1),
            "Yaw_Alert": yaw_alert,
            "Is_Wake_Shadowed": is_shadowed,
            "Wake_Loss_kW": round(wake_loss_kw, 1),
            "Pitch_Asymmetry_deg": round(pitch_asymmetry, 2),
            "Pitch_Loss_kW": round(pitch_loss_kw, 1),
            "Pitch_Alert": pitch_alert,
            "Actual_Bearing_Temp_C": round(actual_bearing_temp, 1),
            "Expected_Bearing_Temp_C": round(expected_bearing_temp, 1),
            "Thermal_Excess_C": round(thermal_excess_c, 1),
            "Thermal_Alert": thermal_alert,
            "Tower_Accel_ms2": round(tower_accel, 3),
            "Vibration_Alert": vibration_alert,
            "Mech_Wear_Loss_kW": round(mech_wear_loss_kw, 1),
            "Is_Curtailed": is_curtailed,
            "Icing_Alert": icing_alert,
            "Weather_Density_Drop": is_weather_density_drop,
        })

    return pd.DataFrame(results)


if __name__ == "__main__":
    print("[*] Running Layer 3B: Multi-Physics Domains & Active Wake Steering Optimizer...")
    steering_result = optimize_wake_steering(wind_dir=270.0, wind_speed=10.5, active=True, save_json=True)
    print(f"[+] Active Wake Steering Result:")
    print(f"    - Status:                 {steering_result['status']}")
    print(f"    - Upstream KWF1 Output:   {steering_result['upstream_anchor_kwf1']['optimized_power_kw']} kW ({steering_result['upstream_anchor_kwf1']['intentional_sacrifice_kw']} kW)")
    print(f"    - Downstream Boost:       {steering_result['downstream_beneficiaries_kwf4_kwf2']['optimized_collective_power_kw']} kW (+{steering_result['downstream_beneficiaries_kwf4_kwf2']['recovered_power_boost_kw']} kW)")
    print(f"    - Net Farm Delta:         +{steering_result['farm_financial_optimization']['net_farm_power_delta_kw']} kW")
    print(f"    - Net Farm Revenue Gain:  +INR {steering_result['farm_financial_optimization']['net_revenue_boost_inr_day']:,}/day (+INR {steering_result['farm_financial_optimization']['net_revenue_boost_inr_month']:,}/month)")
    print(f"[+] Wake Steering Plan exported to outputs/wake_steering_optimization.json")
