"""
LAYER 3: THE 4 MULTI-PHYSICS RULES
Rule #1 (Virtual LiDAR): Upwind Fleet Consensus Compass -> Yaw Drift
Rule #2 (Rotor Pitch): max(Blade A,B,C) - min(Blade A,B,C) > 0.5°
Rule #3 (Tower Fatigue): Transverse Acceleration (m/s²) > Stress Limit (0.28 m/s²)
Rule #4 (Curtailment & Wake): GPS Wake Cone + Pitch/Grid Cap Check
"""

import math
from typing import Dict, Any, List, Tuple

TRANSVERSE_ACCEL_STRESS_LIMIT_MS2 = 0.28
PITCH_ASYMMETRY_THRESHOLD_DEG = 0.50
JENSEN_WAKE_EXPANSION_K = 0.075  # Onshore surface roughness entrainment factor

def rule_1_virtual_lidar_consensus(nacelle_yaw: float, upwind_fleet_median_heading: float) -> Dict[str, Any]:
    """
    Physics Rule #1 (Virtual LiDAR):
    Evaluates angular drift between individual nacelle heading and the upwind fleet median vector.
    Eliminates distorted rear-anemometer wake bias by using fleet consensus truth.
    """
    rad_t = math.radians(nacelle_yaw)
    rad_c = math.radians(upwind_fleet_median_heading)
    drift = math.degrees(math.atan2(math.sin(rad_t - rad_c), math.cos(rad_t - rad_c)))
    abs_drift = abs(drift)

    severity = "NOMINAL"
    if abs_drift >= 7.0:
        severity = "CRITICAL_YAW_ERROR"
    elif abs_drift >= 3.5:
        severity = "ELEVATED_YAW_DRIFT"

    # Aerodynamic cosine loss fraction: 1 - cos^3(theta)
    cos_cube_loss_pct = round((1.0 - math.pow(math.cos(math.radians(abs_drift)), 3)) * 100.0, 2)

    return {
        "rule_name": "RULE_1_VIRTUAL_LIDAR_CONSENSUS",
        "relative_yaw_offset_deg": round(drift, 2),
        "abs_yaw_offset_deg": round(abs_drift, 2),
        "aerodynamic_loss_pct": cos_cube_loss_pct,
        "severity": severity,
        "flagged": abs_drift >= 3.5,
    }

def rule_2_rotor_pitch_asymmetry(blade_pitch_a: float, blade_pitch_b: float, blade_pitch_c: float) -> Dict[str, Any]:
    """
    Physics Rule #2 (Rotor Pitch):
    max(Blade A,B,C) - min(Blade A,B,C) > 0.5°
    Asymmetric blade pitch creates severe 1P aerodynamic unbalance and cyclic root fatigue.
    """
    pitches = [blade_pitch_a, blade_pitch_b, blade_pitch_c]
    max_p = max(pitches)
    min_p = min(pitches)
    delta_pitch = max_p - min_p

    flagged = delta_pitch > PITCH_ASYMMETRY_THRESHOLD_DEG
    severity = "CRITICAL_ASYMMETRY" if delta_pitch > 0.75 else ("ELEVATED_ASYMMETRY" if flagged else "NOMINAL")

    return {
        "rule_name": "RULE_2_ROTOR_PITCH_ASYMMETRY",
        "blade_pitch_a": blade_pitch_a,
        "blade_pitch_b": blade_pitch_b,
        "blade_pitch_c": blade_pitch_c,
        "pitch_delta_deg": round(delta_pitch, 3),
        "threshold_deg": PITCH_ASYMMETRY_THRESHOLD_DEG,
        "flagged": flagged,
        "severity": severity,
        "aerodynamic_unbalance_score": min(100.0, round((delta_pitch / 1.0) * 85.0, 1)),
    }

def rule_3_tower_fatigue(transverse_accel_ms2: float, stress_limit: float = TRANSVERSE_ACCEL_STRESS_LIMIT_MS2) -> Dict[str, Any]:
    """
    Physics Rule #3 (Tower Fatigue):
    Transverse Acceleration (m/s²) > Stress Limit (0.28 m/s²).
    High side-to-side nacelle accelerations excite the 1st tower eigenmode, accelerating weld fatigue.
    """
    flagged = transverse_accel_ms2 > stress_limit
    ratio = transverse_accel_ms2 / stress_limit

    severity = "CRITICAL_FATIGUE" if ratio >= 1.25 else ("ELEVATED_VIBRATION" if flagged else "NOMINAL")

    return {
        "rule_name": "RULE_3_TOWER_FATIGUE",
        "transverse_accel_ms2": transverse_accel_ms2,
        "stress_limit_ms2": stress_limit,
        "stress_ratio": round(ratio, 2),
        "flagged": flagged,
        "severity": severity,
        "tower_fatigue_index": min(100.0, round(ratio * 70.0, 1)),
    }

def rule_4_curtailment_and_wake(
    turbine_lat: float,
    turbine_lng: float,
    upstream_turbines: List[Dict[str, Any]],
    wind_direction_deg: float,
    blade_pitch_deg: float,
    wind_speed_ms: float
) -> Dict[str, Any]:
    """
    Physics Rule #4 (Curtailment & Wake):
    1. Jensen GPS Wake Cone model checks if downstream turbine falls inside expanding wake cone
    2. Pitch/Grid Cap check: detects if turbine is curtailed by grid operator (feathered > 12° in high wind)
    """
    # 1. Curtailment check:
    is_curtailed = (blade_pitch_deg > 12.0) and (wind_speed_ms >= 5.0)

    # 2. Jensen Kinematic Wake Impingement check:
    wake_deficit_pct = 0.0
    impinging_turbines = []

    # 1 degree of lat ~ 111,000 meters; 1 deg lng ~ 111,000 * cos(lat)
    meters_per_deg_lat = 111320.0
    meters_per_deg_lng = 111320.0 * math.cos(math.radians(turbine_lat))
    wind_rad = math.radians(wind_direction_deg)
    # Wind vector points downwind
    wind_dx = math.sin(wind_rad)
    wind_dy = math.cos(wind_rad)

    for up in upstream_turbines:
        # Distance vector from upstream to this turbine
        dx = (turbine_lng - up["lng"]) * meters_per_deg_lng
        dy = (turbine_lat - up["lat"]) * meters_per_deg_lat
        dist_m = math.sqrt(dx ** 2 + dy ** 2)

        if dist_m < 30.0 or dist_m > 3000.0:
            continue

        # Distance along wind vector (positive if this turbine is downwind)
        downwind_x = dx * wind_dx + dy * wind_dy
        if downwind_x > 0:
            # Cross-wind distance
            crosswind_y = abs(-dx * wind_dy + dy * wind_dx)
            rotor_d = up.get("rotor_diameter_m", 92.0)
            wake_radius = (rotor_d / 2.0) + JENSEN_WAKE_EXPANSION_K * downwind_x

            if crosswind_y < wake_radius:
                # Inside wake cone! Calculate velocity deficit: Delta V / V0 = (1 - sqrt(1 - Ct)) / (1 + 2*k*x/D)^2
                ct = 0.80 # Thrust coefficient
                velocity_deficit = (1.0 - math.sqrt(max(0.01, 1.0 - ct))) / ((1.0 + (2.0 * JENSEN_WAKE_EXPANSION_K * downwind_x / rotor_d)) ** 2)
                # Power deficit: 1 - (1 - dv)^3
                power_deficit = 1.0 - ((1.0 - velocity_deficit) ** 3)
                p_loss = round(power_deficit * 100.0, 1)
                wake_deficit_pct = max(wake_deficit_pct, p_loss)
                impinging_turbines.append({
                    "upstream_id": up.get("turbineId", "UP-WTG"),
                    "distance_m": round(dist_m, 1),
                    "power_deficit_pct": p_loss
                })

    return {
        "rule_name": "RULE_4_CURTAILMENT_AND_WAKE",
        "is_curtailed": is_curtailed,
        "wake_deficit_pct": wake_deficit_pct,
        "impinging_upstream_turbines": impinging_turbines,
        "flagged": is_curtailed or (wake_deficit_pct >= 10.0),
        "severity": "GRID_CURTAILED" if is_curtailed else ("SEVERE_WAKE" if wake_deficit_pct >= 15.0 else "NOMINAL"),
    }
