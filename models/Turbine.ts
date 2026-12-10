import mongoose, { Schema, models, model } from 'mongoose';

const Metric = new Schema(
  {
    windSpeed: Number,
    windDirection: Number,
    nacelleYaw: Number,
    relativeYawOffset: Number,
    actualPowerKW: Number,
    expectedPowerKW: Number,
    residualKW: Number,
    potentialPowerKW: Number,
    densityAdjustedWindSpeed: Number,
    bladePitchDegrees: Number,
    rotorSpeedRPM: Number,
    generatorRPM: Number,
    ambientTemperatureC: Number,
    mlExpectedPowerKW: Number,
    mlResidualKW: Number,
    mlPredictionUpdatedAt: Date,
    scadaTimestamp: Date,
    dailyFinancialLossUSD: Number,
    dailyFinancialLossINR: Number,
    mechanicalStressScore: Number,
    emaYawOffset72h: Number,
    airDensity: Number,
    ambientTempC: Number,
    pressureHPa: Number,
    humidityRH: Number,
    icingRiskIndex: Number,
    gearboxBearingTempC: Number,
    expectedGearboxTempC: Number,
    bladePitchA: Number,
    bladePitchB: Number,
    bladePitchC: Number,
    pitchAsymmetryDeg: Number,
    towerTransverseAccel: Number,
    wakeDeficitPercent: Number,
    isCurtailed: Boolean,
    drivetrainWearLossINR: Number,
    lidarYawOffsetDegrees: Number,
    shapAttribution: Schema.Types.Mixed,
  },
  { _id: false, strict: false }
);

const TurbineSchema = new Schema(
  {
    turbineId: { type: String, unique: true },
    farmName: String,
    dataSource: { type: String, enum: ['DEMO', 'SCADA'], default: 'SCADA' },
    location: { lat: Number, lng: Number },
    ratedCapacityKW: Number,
    rotorDiameterMeters: Number,
    status: {
      type: String,
      enum: ['HEALTHY', 'MONITORING', 'CRITICAL_YAW_ERROR', 'MAINTENANCE'],
    },
    currentMetrics: Metric,
    scadaCursorTimestamp: Date,
    stressDispatchArmed: { type: Boolean, default: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: 'turbines', strict: false }
);

export default models.Turbine || model('Turbine', TurbineSchema);
