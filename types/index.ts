export type Status = 'HEALTHY' | 'MONITORING' | 'CRITICAL_YAW_ERROR' | 'MAINTENANCE';

export interface MultiPhysicsFactors {
  airDensity?: number; // kg/m^3 from Open-Meteo Truth Gate
  ambientTempC?: number;
  pressureHPa?: number;
  humidityRH?: number;
  icingRiskIndex?: number; // 0 - 100
  gearboxBearingTempC?: number; // °C
  expectedGearboxTempC?: number; // ML Model #2 Expected Bearing Temp
  bladePitchA?: number; // degrees
  bladePitchB?: number;
  bladePitchC?: number;
  pitchAsymmetryDeg?: number; // max(A,B,C) - min(A,B,C)
  towerTransverseAccel?: number; // m/s^2 (Stress limit ~0.28)
  wakeDeficitPercent?: number; // GPS Wake Cone attenuation %
  isCurtailed?: boolean; // Pitch feathered / grid cap
  shapAttribution?: {
    yaw: number;
    pitch: number;
    wake: number;
    towerStress: number;
    thermal: number;
    sensorDrift: number;
  };
  dailyFinancialLossINR?: number; // ₹3.75 / kWh PPA Rate
  drivetrainWearLossINR?: number; // Vibration/thermal degradation
  lidarYawOffsetDegrees?: number; // Ground-truth ZX300 / Virtual consensus
}

export interface Turbine {
  _id: string;
  turbineId: string;
  farmName: string;
  dataSource?: 'DEMO' | 'SCADA';
  location: { lat?: number; lng?: number };
  ratedCapacityKW: number;
  rotorDiameterMeters: number;
  status: Status;
  currentMetrics: {
    windSpeed: number;
    windDirection: number;
    nacelleYaw: number;
    relativeYawOffset: number;
    actualPowerKW: number;
    expectedPowerKW: number;
    residualKW: number;
    potentialPowerKW?: number;
    densityAdjustedWindSpeed?: number;
    bladePitchDegrees?: number;
    rotorSpeedRPM?: number;
    generatorRPM?: number;
    ambientTemperatureC?: number;
    mlExpectedPowerKW?: number;
    mlResidualKW?: number;
    mlPredictionUpdatedAt?: string;
    scadaTimestamp?: string;
    dailyFinancialLossUSD: number;
    mechanicalStressScore: number;
    emaYawOffset72h: number;
  } & MultiPhysicsFactors;
  updatedAt: string;
}

export interface WorkOrder {
  _id?: string;
  ticketId: string;
  turbineId: string;
  createdAt: string;
  priority: string;
  financialLossPerDayUSD: number;
  financialLossPerDayINR?: number;
  detectedYawOffsetDegrees: number;
  mechanicalStressScore: number;
  status: string;
  dispatchSource?: string;
  crewId?: string;
  technicianAssigned: string;
  gpsCoordinates: { lat: number; lng: number };
  diagnosticSummary: string;
  recommendedAction: string;
  progressUpdatedAt?: string;
  completedAt?: string;
  cmmsSystem?: 'IBM_MAXIMO' | 'SAP_PM';
  cmmsTicketId?: string;
  shapBreakdown?: Record<string, number>;
}

export interface Crew {
  crewId: string;
  name: string;
  role: string;
  availability: 'AVAILABLE' | 'DISPATCHED' | 'ON_SITE' | 'OFF_DUTY';
  activeTicketId?: string;
  updatedAt?: string;
}
