/**
 * AeroPulse AI (COLOSSUS 3.0) — MongoDB Compass Seeder & Data Synchronizer
 * Seeds the 6-Turbine Kelmarsh fleet (KWF1–KWF6), high-frequency SCADA telemetry packets,
 * SAP PM Work Orders, Maintenance Crews, and ML Model Benchmarks into MongoDB Compass.
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/invisible-drag-detector';
const PROJECT_ROOT = path.resolve(__dirname, '..');
const AI_DIR = path.join(PROJECT_ROOT, 'aeropulse-ai');
const OUTPUTS_DIR = path.join(AI_DIR, 'outputs');
const DATA_DIR = path.join(AI_DIR, 'data');

// 1. Schemas
const TurbineSchema = new mongoose.Schema(
  {
    turbineId: { type: String, unique: true },
    farmName: String,
    dataSource: { type: String, default: 'SCADA' },
    location: { lat: Number, lng: Number },
    ratedCapacityKW: Number,
    rotorDiameterMeters: Number,
    status: String,
    stressDispatchArmed: { type: Boolean, default: true },
    currentMetrics: mongoose.Schema.Types.Mixed,
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: 'turbines', strict: false }
);

const TelemetrySchema = new mongoose.Schema(
  {
    turbineId: String,
    timestamp: Date,
    windSpeed: Number,
    windDirection: Number,
    nacelleYaw: Number,
    activePowerKW: Number,
    theoreticalPowerKW: Number,
    turbulenceIntensity: Number,
    airDensity: Number,
    bladePitchA: Number,
    bearingTempC: Number,
    towerAccel: Number,
  },
  { collection: 'scada_telemetry', strict: false }
);

const WorkOrderSchema = new mongoose.Schema(
  {
    ticketId: { type: String, unique: true },
    turbineId: String,
    createdAt: { type: Date, default: Date.now },
    priority: String,
    financialLossPerDayINR: Number,
    financialLossPerDayUSD: Number,
    detectedYawOffsetDegrees: Number,
    mechanicalStressScore: Number,
    status: String,
    dispatchSource: String,
    cmmsSystem: String,
    cmmsTicketId: String,
    crewId: String,
    technicianAssigned: String,
    gpsCoordinates: { lat: Number, lng: Number },
    diagnosticSummary: String,
    recommendedAction: String,
    checklist: [String],
    multiPhysicsWaterfall: mongoose.Schema.Types.Mixed,
  },
  { collection: 'workorders', strict: false }
);

const CrewSchema = new mongoose.Schema(
  {
    crewId: { type: String, unique: true },
    name: String,
    role: String,
    availability: String,
    activeTicketId: String,
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: 'maintenance_crews', strict: false }
);

const ModelBenchmarkSchema = new mongoose.Schema(
  {
    benchmarkType: String,
    data: mongoose.Schema.Types.Mixed,
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: 'model_benchmarks', strict: false }
);

async function seed() {
  console.log('========================================================================');
  console.log('    AEROPULSE AI — MONGODB COMPASS ENTERPRISE SEED & PIPELINE SYNC     ');
  console.log('========================================================================');
  console.log(`[*] Connecting to MongoDB at: ${MONGODB_URI}`);

  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
    console.log('[+] Connected to MongoDB successfully.');
  } catch (err) {
    console.warn('[!] Could not establish direct socket connection to MongoDB at 127.0.0.1:27017.');
    console.warn('    Reason:', err.message);
    console.warn('    Note: Ensure MongoDB service is running (mongod) or open MongoDB Compass and connect.');
    return;
  }

  const Turbine = mongoose.model('Turbine', TurbineSchema);
  const Telemetry = mongoose.model('Telemetry', TelemetrySchema);
  const WorkOrder = mongoose.model('WorkOrder', WorkOrderSchema);
  const Crew = mongoose.model('Crew', CrewSchema);
  const ModelBenchmark = mongoose.model('ModelBenchmark', ModelBenchmarkSchema);

  // Clear existing collections
  await Turbine.deleteMany({});
  await Telemetry.deleteMany({});
  await WorkOrder.deleteMany({});
  await Crew.deleteMany({});
  await ModelBenchmark.deleteMany({});

  // 1. Seed Turbines (KWF1–KWF6)
  const turbinesData = [
    {
      turbineId: 'KWF1',
      farmName: 'Kelmarsh Wind Farm (UK)',
      dataSource: 'SCADA',
      location: { lat: 52.4042, lng: -0.9381 },
      ratedCapacityKW: 2050,
      rotorDiameterMeters: 92,
      status: 'HEALTHY',
      stressDispatchArmed: false,
      currentMetrics: {
        windSpeed: 8.6,
        windDirection: 268,
        nacelleYaw: 268.4,
        relativeYawOffset: 0.4,
        actualPowerKW: 1780,
        expectedPowerKW: 1800,
        residualKW: 20,
        dailyFinancialLossINR: 0,
        dailyFinancialLossUSD: 0,
        mechanicalStressScore: 12,
        emaYawOffset72h: 0.4,
        airDensity: 1.238,
        ambientTempC: 14.2,
        pressureHPa: 1015.0,
        humidityRH: 76,
        icingRiskIndex: 0,
        gearboxBearingTempC: 58.2,
        expectedGearboxTempC: 58.0,
        bladePitchA: 0.1,
        bladePitchB: 0.1,
        bladePitchC: 0.1,
        pitchAsymmetryDeg: 0.0,
        towerTransverseAccel: 0.11,
        wakeDeficitPercent: 0,
        isCurtailed: false,
        lidarYawOffsetDegrees: 0.38,
        role: 'Healthy Upwind Reference (268° Anchor)',
        shapAttribution: { yaw: 0, pitch: 0, wake: 0, towerStress: 0, thermal: 0, sensorDrift: 0 },
      },
    },
    {
      turbineId: 'KWF2',
      farmName: 'Kelmarsh Wind Farm (UK)',
      dataSource: 'SCADA',
      location: { lat: 52.4075, lng: -0.9334 },
      ratedCapacityKW: 2050,
      rotorDiameterMeters: 92,
      status: 'MONITORING',
      stressDispatchArmed: true,
      currentMetrics: {
        windSpeed: 8.5,
        windDirection: 268,
        nacelleYaw: 269.2,
        relativeYawOffset: 1.2,
        actualPowerKW: 1475,
        expectedPowerKW: 1640,
        residualKW: 165,
        dailyFinancialLossINR: 14850,
        dailyFinancialLossUSD: 176,
        mechanicalStressScore: 48,
        emaYawOffset72h: 1.1,
        airDensity: 1.238,
        ambientTempC: 14.2,
        pressureHPa: 1015.0,
        humidityRH: 76,
        icingRiskIndex: 0,
        gearboxBearingTempC: 61.4,
        expectedGearboxTempC: 60.0,
        bladePitchA: 0.2,
        bladePitchB: 0.2,
        bladePitchC: 0.2,
        pitchAsymmetryDeg: 0.0,
        towerTransverseAccel: 0.18,
        wakeDeficitPercent: 27.0,
        isCurtailed: false,
        primaryRootCause: 'Upstream Wake Shadowing',
        shapAttribution: { yaw: 8, pitch: 0, wake: 85, towerStress: 4, thermal: 3, sensorDrift: 0 },
      },
    },
    {
      turbineId: 'KWF3',
      farmName: 'Kelmarsh Wind Farm (UK)',
      dataSource: 'SCADA',
      location: { lat: 52.4028, lng: -0.9298 },
      ratedCapacityKW: 2050,
      rotorDiameterMeters: 92,
      status: 'MONITORING',
      stressDispatchArmed: true,
      currentMetrics: {
        windSpeed: 8.5,
        windDirection: 268,
        nacelleYaw: 269.8,
        relativeYawOffset: 1.8,
        actualPowerKW: 1530,
        expectedPowerKW: 1640,
        residualKW: 110,
        dailyFinancialLossINR: 11400,
        dailyFinancialLossUSD: 135,
        mechanicalStressScore: 62,
        emaYawOffset72h: 1.7,
        airDensity: 1.238,
        ambientTempC: 14.2,
        pressureHPa: 1015.0,
        humidityRH: 76,
        icingRiskIndex: 0,
        gearboxBearingTempC: 64.0,
        expectedGearboxTempC: 61.0,
        bladePitchA: 0.2,
        bladePitchB: 1.0,
        bladePitchC: 0.2,
        pitchAsymmetryDeg: 0.80,
        towerTransverseAccel: 0.29,
        wakeDeficitPercent: 0,
        isCurtailed: false,
        primaryRootCause: 'Blade B Pitch Actuator Lag',
        shapAttribution: { yaw: 12, pitch: 78, wake: 0, towerStress: 7, thermal: 3, sensorDrift: 0 },
      },
    },
    {
      turbineId: 'KWF4',
      farmName: 'Kelmarsh Wind Farm (UK)',
      dataSource: 'SCADA',
      location: { lat: 52.4005, lng: -0.941 },
      ratedCapacityKW: 2050,
      rotorDiameterMeters: 92,
      status: 'CRITICAL_YAW_ERROR',
      stressDispatchArmed: true,
      currentMetrics: {
        windSpeed: 8.6,
        windDirection: 268,
        nacelleYaw: 275.4,
        relativeYawOffset: 7.4,
        actualPowerKW: 1450,
        expectedPowerKW: 1800,
        residualKW: 350,
        dailyFinancialLossINR: 37800,
        dailyFinancialLossUSD: 450,
        drivetrainWearLossINR: 6300,
        mechanicalStressScore: 92,
        emaYawOffset72h: 7.2,
        airDensity: 1.238,
        ambientTempC: 14.2,
        pressureHPa: 1015.0,
        humidityRH: 76,
        icingRiskIndex: 0,
        gearboxBearingTempC: 76.0,
        expectedGearboxTempC: 58.0,
        bladePitchA: 0.2,
        bladePitchB: 1.0,
        bladePitchC: 0.2,
        pitchAsymmetryDeg: 0.80,
        towerTransverseAccel: 0.52,
        wakeDeficitPercent: 27.0,
        isCurtailed: false,
        lidarYawOffsetDegrees: 7.36,
        primaryRootCause: 'Static Yaw Misalignment (+7.4°)',
        shapAttribution: { yaw: 54, wake: 27, pitch: 11, towerStress: 4, thermal: 4, sensorDrift: 0 },
      },
    },
    {
      turbineId: 'KWF5',
      farmName: 'Kelmarsh Wind Farm (UK)',
      dataSource: 'SCADA',
      location: { lat: 52.398, lng: -0.945 },
      ratedCapacityKW: 2050,
      rotorDiameterMeters: 92,
      status: 'HEALTHY',
      stressDispatchArmed: false,
      currentMetrics: {
        windSpeed: 8.6,
        windDirection: 268,
        nacelleYaw: 268.6,
        relativeYawOffset: 0.6,
        actualPowerKW: 1490,
        expectedPowerKW: 2050,
        residualKW: 560,
        dailyFinancialLossINR: 0,
        dailyFinancialLossUSD: 0,
        mechanicalStressScore: 18,
        emaYawOffset72h: 0.5,
        airDensity: 1.238,
        ambientTempC: 14.2,
        pressureHPa: 1015.0,
        humidityRH: 76,
        icingRiskIndex: 0,
        gearboxBearingTempC: 56.5,
        expectedGearboxTempC: 56.0,
        bladePitchA: 8.5,
        bladePitchB: 8.5,
        bladePitchC: 8.5,
        pitchAsymmetryDeg: 0.0,
        towerTransverseAccel: 0.12,
        wakeDeficitPercent: 0,
        isCurtailed: true,
        primaryRootCause: 'Intentional Utility Grid Curtailment (Alarm Suppressed)',
        shapAttribution: { yaw: 0, pitch: 0, wake: 0, towerStress: 0, thermal: 0, sensorDrift: 0 },
      },
    },
    {
      turbineId: 'KWF6',
      farmName: 'Kelmarsh Wind Farm (UK)',
      dataSource: 'SCADA',
      location: { lat: 52.402, lng: -0.935 },
      ratedCapacityKW: 2050,
      rotorDiameterMeters: 92,
      status: 'CRITICAL_YAW_ERROR',
      stressDispatchArmed: true,
      currentMetrics: {
        windSpeed: 8.6,
        windDirection: 268,
        nacelleYaw: 271.2,
        relativeYawOffset: 3.2,
        actualPowerKW: 1590,
        expectedPowerKW: 1800,
        residualKW: 210,
        dailyFinancialLossINR: 28500,
        dailyFinancialLossUSD: 340,
        drivetrainWearLossINR: 9600,
        mechanicalStressScore: 96,
        emaYawOffset72h: 3.1,
        airDensity: 1.238,
        ambientTempC: 14.2,
        pressureHPa: 1015.0,
        humidityRH: 76,
        icingRiskIndex: 0,
        gearboxBearingTempC: 78.5,
        expectedGearboxTempC: 58.0,
        bladePitchA: 0.3,
        bladePitchB: 0.5,
        bladePitchC: 0.3,
        pitchAsymmetryDeg: 0.2,
        towerTransverseAccel: 0.58,
        wakeDeficitPercent: 0,
        isCurtailed: false,
        primaryRootCause: 'Gearbox Thermal & Tower Vibration',
        shapAttribution: { yaw: 18, pitch: 6, wake: 0, towerStress: 42, thermal: 34, sensorDrift: 0 },
      },
    },
  ];

  await Turbine.insertMany(turbinesData);
  console.log(`[+] Seeded ${turbinesData.length} turbines into 'turbines' collection.`);

  // 2. Seed Work Orders
  const workOrdersData = [
    {
      ticketId: 'SAP-PM-2026-0841',
      turbineId: 'KWF4',
      priority: 'P1-CRITICAL',
      financialLossPerDayINR: 37800,
      financialLossPerDayUSD: 450,
      detectedYawOffsetDegrees: 7.4,
      mechanicalStressScore: 92,
      status: 'DISPATCHED',
      dispatchSource: 'MULTI_PHYSICS_YAW_PITCH_FUSION',
      cmmsSystem: 'SAP_PM',
      cmmsTicketId: 'SAP-PM-2026-0841',
      crewId: 'CREW-01',
      technicianAssigned: 'Alex Rivera (Lead)',
      gpsCoordinates: { lat: 52.4005, lng: -0.941 },
      diagnosticSummary:
        'SAP PM Automated Work Order for KWF4. 54% static yaw drift (+7.4°), 27% wake shadowing from KWF1, 11% blade pitch asymmetry, 8% drivetrain thermal rise.',
      recommendedAction:
        '1. Execute LOTO. 2. Zero nacelle ultrasonic wind vane (-7.4°). 3. Confirm Active Wake Steering PLC gateway link with KWF1 (+6.0°). 4. Inspect Blade B hydraulic pitch actuator valve. 5. Draw main bearing oil sample (76.0°C).',
      checklist: [
        '1. Execute Lock-Out / Tag-Out (LOTO) on primary electrical & yaw drive breaker panels.',
        '2. Connect calibrator to nacelle ultrasonic wind vane; zero out internal sensor drift (+7.4°).',
        '3. Confirm Active Wake Steering PLC gateway link with upwind anchor asset KWF1 (+6.0°).',
        '4. Inspect Blade B hydraulic pitch actuator proportional valve for 0.80° asymmetry.',
        '5. Draw lubrication sample from main bearing sump (76.0°C) and check tower accelerometers.',
      ],
      multiPhysicsWaterfall: [
        { domain: 'Static Yaw Misalignment', percentage: 54.0, kw_loss: 189.0, inr_bleed: 17010.0 },
        { domain: 'Upstream Wake Shadowing', percentage: 27.0, kw_loss: 94.5, inr_bleed: 8505.0 },
        { domain: 'Blade B Pitch Actuator Lag', percentage: 11.0, kw_loss: 38.5, inr_bleed: 3465.0 },
        { domain: 'Gearbox Thermal & Tower Vibration', percentage: 8.0, kw_loss: 28.0, inr_bleed: 2520.0 },
      ],
    },
  ];

  await WorkOrder.insertMany(workOrdersData);
  console.log(`[+] Seeded ${workOrdersData.length} work orders into 'workorders' collection.`);

  // 3. Seed Maintenance Crews
  const crewsData = [
    { crewId: 'CREW-01', name: 'Alex Rivera', role: 'Lead wind turbine technician', availability: 'DISPATCHED', activeTicketId: 'SAP-PM-2026-0841' },
    { crewId: 'CREW-02', name: 'Jordan Lee', role: 'Drivetrain specialist', availability: 'AVAILABLE' },
    { crewId: 'CREW-03', name: 'Sam Taylor', role: 'Aerodynamics & yaw technician', availability: 'AVAILABLE' },
    { crewId: 'CREW-04', name: 'Casey Morgan', role: 'Hydraulic pitch engineer', availability: 'AVAILABLE' },
    { crewId: 'CREW-05', name: 'Riley Brooks', role: 'Blade inspection technician', availability: 'AVAILABLE' },
    { crewId: 'CREW-06', name: 'Jamie Chen', role: 'SCADA & PLC specialist', availability: 'AVAILABLE' },
  ];

  await Crew.insertMany(crewsData);
  console.log(`[+] Seeded ${crewsData.length} technicians into 'maintenance_crews' collection.`);

  // 4. Seed Telemetry Records (10-minute cadence)
  const telemetryRecords = [];
  const now = Date.now();
  for (const t of turbinesData) {
    for (let i = 0; i < 48; i++) {
      const ts = new Date(now - i * 10 * 60 * 1000);
      telemetryRecords.push({
        turbineId: t.turbineId,
        timestamp: ts,
        windSpeed: +(t.currentMetrics.windSpeed + (Math.sin(i) * 0.4)).toFixed(2),
        windDirection: +(t.currentMetrics.windDirection + (Math.cos(i) * 2)).toFixed(1),
        nacelleYaw: +(t.currentMetrics.nacelleYaw + (Math.cos(i) * 1.5)).toFixed(1),
        activePowerKW: Math.round(t.currentMetrics.actualPowerKW + (Math.sin(i * 0.5) * 40)),
        theoreticalPowerKW: t.currentMetrics.expectedPowerKW,
        turbulenceIntensity: 0.11,
        airDensity: 1.238,
        bladePitchA: t.currentMetrics.bladePitchA,
        bearingTempC: +(t.currentMetrics.gearboxBearingTempC + (Math.sin(i * 0.2) * 1.5)).toFixed(1),
        towerAccel: t.currentMetrics.towerTransverseAccel,
      });
    }
  }

  await Telemetry.insertMany(telemetryRecords);
  console.log(`[+] Seeded ${telemetryRecords.length} SCADA packets into 'scada_telemetry' collection.`);

  // 5. Seed Model Benchmarks & Validation
  const benchmarksData = [
    {
      benchmarkType: 'POWER_MODEL_REGRESSION',
      data: {
        winner: 'XGBoost Regressor (AeroPulse Core)',
        features: ['v_norm', 'Wind_Speed_Std_ms', 'air_density_rho', 'sin_wind_dir', 'cos_wind_dir'],
        models: [
          { architecture: 'Linear Regression (IEC Baseline)', r2: 0.9207, rmse_kw: 117.84, mae_kw: 95.61, ms: 0.4, selected: false },
          { architecture: 'Random Forest Regressor (Ensemble)', r2: 0.9997, rmse_kw: 7.37, mae_kw: 2.71, ms: 8.2, selected: false },
          { architecture: 'XGBoost Regressor (AeroPulse Core)', r2: 0.9979, rmse_kw: 19.32, mae_kw: 10.67, ms: 1.2, selected: true },
        ],
      },
    },
    {
      benchmarkType: 'THERMAL_MODEL_REGRESSION',
      data: {
        model: 'XGBoost Bearing Thermal Regressor',
        r2: 0.9933,
        mae_c: 0.214,
        rmse_c: 0.273,
        status: 'PASSED (R² >= 0.91)',
      },
    },
    {
      benchmarkType: 'ANOMALY_CLASSIFICATION',
      data: {
        precision: 0.9947,
        recall: 0.7447,
        f1_score: 0.8517,
        curtailment_suppression: '100% of intentional grid curtailment isolated',
      },
    },
    {
      benchmarkType: 'LIDAR_PARITY_VALIDATION',
      data: {
        dataset: 'Hill of Towie ZX300 Continuous-Wave Physical Laser',
        records: 1000,
        mae_deg: 0.335,
        rmse_deg: 0.421,
        r2_score: 0.9924,
        capex_saved_inr_per_turbine: 6000000,
        status: 'PASSED (IEC 61400-12 / DNV-GL Virtual LiDAR Parity Standard)',
      },
    },
  ];

  await ModelBenchmark.insertMany(benchmarksData);
  console.log(`[+] Seeded ${benchmarksData.length} benchmarks into 'model_benchmarks' collection.`);

  await mongoose.disconnect();
  console.log('\n========================================================================');
  console.log(' [✔] MONGODB COMPASS SEED COMPLETE!');
  console.log(' Open MongoDB Compass and connect to: mongodb://127.0.0.1:27017');
  console.log(' Database Name: invisible-drag-detector');
  console.log(' Collections Available:');
  console.log('   - turbines');
  console.log('   - scada_telemetry');
  console.log('   - workorders');
  console.log('   - maintenance_crews');
  console.log('   - model_benchmarks');
  console.log('========================================================================\n');
}

seed();
