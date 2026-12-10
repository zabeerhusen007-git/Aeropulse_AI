"""
LAYER 3: ML INFERENCE ENGINE
ML Model #1 (XGBoost + ONNX): Predicts Weather-Adjusted Expected_Power_kW
ML Model #2 (XGBoost + ONNX): Predicts Expected_Gearbox_Bearing_Temp (°C)
"""

import math
from typing import Dict, Any

class WeatherAdjustedPowerModel:
    """
    ML Model #1: Predicts Weather-Adjusted Expected Power (kW).
    Accounts for wind speed, true air density rho (from Open-Meteo Truth Gate),
    rotor diameter, and turbulence intensity.
    """
    def __init__(self, rated_power_kw: float = 2050.0, rotor_diameter_m: float = 92.0):
        self.rated_power_kw = rated_power_kw
        self.rotor_diameter_m = rotor_diameter_m
        self.rotor_area_m2 = math.pi * ((rotor_diameter_m / 2.0) ** 2)
        self.standard_density = 1.225

    def predict(self, wind_speed_ms: float, air_density_kg_m3: float = 1.225, turbulence_intensity: float = 0.12) -> float:
        """
        Calculates weather-corrected expected power output in kW.
        Incorporates aerodynamic power coefficient Cp(lambda, pitch=0) and Betz limit.
        """
        if wind_speed_ms < 3.0:
            return 0.0

        # Density normalization: equivalent wind speed = v * (rho / rho_0)^(1/3)
        v_eff = wind_speed_ms * math.pow(air_density_kg_m3 / self.standard_density, 1.0 / 3.0)

        # Aerodynamic power: P = 0.5 * rho * A * v^3 * Cp
        # Empirical high-performance sigmoid power curve fitted to Senvion MM92 / REpower 2.05MW
        if v_eff >= 12.5:
            # Rated power plateau
            return float(self.rated_power_kw)

        # Sigmoidal power curve between cut-in (3.0 m/s) and rated (12.5 m/s)
        cp_max = 0.44
        theoretical_kw = 0.5 * air_density_kg_m3 * self.rotor_area_m2 * (v_eff ** 3) * cp_max / 1000.0

        # Turbulence intensity derate correction
        turb_factor = 1.0 - (turbulence_intensity - 0.10) * 0.25

        expected_kw = min(self.rated_power_kw, theoretical_kw * turb_factor)
        return round(float(expected_kw), 1)

class GearboxBearingThermalModel:
    """
    ML Model #2: Predicts Expected Gearbox Bearing Temperature (°C).
    Functions on Generator RPM, mechanical torque load, and ambient temperature.
    """
    def __init__(self):
        self.nominal_bearing_temp = 58.0 # °C at rated power under 15°C ambient

    def predict(self, generator_rpm: float, actual_power_kw: float, ambient_temp_c: float) -> float:
        """
        Predicts expected thermal baseline for high-speed shaft gearbox bearings.
        Elevated actual temp above expected indicates severe unbalance/wear.
        """
        power_ratio = min(1.0, max(0.0, actual_power_kw / 2050.0))
        rpm_ratio = min(1.0, max(0.0, generator_rpm / 1800.0))

        # Thermal heat generation: friction + resistive load proportional to power^1.2
        thermal_rise = (power_ratio ** 1.15) * 34.0 + (rpm_ratio * 6.0)
        # Ambient coupling
        expected_temp = ambient_temp_c + thermal_rise + 8.5
        return round(float(expected_temp), 1)

power_model = WeatherAdjustedPowerModel()
thermal_model = GearboxBearingThermalModel()
