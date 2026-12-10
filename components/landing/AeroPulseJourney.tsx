'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Cpu,
  Database,
  DollarSign,
  ExternalLink,
  Gauge,
  Layers,
  MapPin,
  Maximize2,
  Navigation,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  Sliders,
  Smartphone,
  Sparkles,
  Thermometer,
  UserCheck,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { useTheme } from '../../lib/theme-context';
import ScrollReveal from '../common/ScrollReveal';
import RollingOdometer from '../common/RollingOdometer';
import TiltCard from '../common/TiltCard';
import ConicBorderBeam from '../common/ConicBorderBeam';

export default function AeroPulseJourney() {
  const { config, theme } = useTheme();

  // Step 1: Live Telemetry State
  const [liveStreamActive, setLiveStreamActive] = useState<boolean>(true);
  const [packetCount, setPacketCount] = useState<number>(1482);
  const [lastPacketTime, setLastPacketTime] = useState<string>('17:40:12');
  const [liveWindSpeed, setLiveWindSpeed] = useState<number>(10.2);
  const [liveWindDir, setLiveWindDir] = useState<number>(268.0);
  const [mqttBrokerStatus, setMqttBrokerStatus] = useState<'CONNECTED' | 'DISCONNECTED'>('CONNECTED');

  // Step 2: Selected Turbine on Map
  const [selectedTurbineId, setSelectedTurbineId] = useState<string>('KWF4');

  // Step 3: Active Wake Steering
  const [wakeSteeringActive, setWakeSteeringActive] = useState<boolean>(false);

  // Step 4: AI Copilot State
  const [copilotQuery, setCopilotQuery] = useState<string>('Why is KWF4 losing money today, and how do we fix it?');
  const [showJsonSnapshot, setShowJsonSnapshot] = useState<boolean>(false);

  // Step 5: CMMS Dispatch
  const [cmmsDispatched, setCmmsDispatched] = useState<boolean>(false);
  const [isCmmsDispatching, setIsCmmsDispatching] = useState<boolean>(false);

  // Step 6: Field Checklist
  const [checklist, setChecklist] = useState([
    { id: 'c1', label: 'Re-zero nacelle wind vane by -7.4°', done: false },
    { id: 'c2', label: 'Bleed Hydraulic Pitch Actuator B (0.8° delta)', done: false },
    { id: 'c3', label: 'Inspect high-speed shaft bearing lubrication (76°C)', done: false },
  ]);

  // Step 7: Feedback & ROI State
  const [repairStatus, setRepairStatus] = useState<'PENDING' | 'REPAIRED' | 'FALSE_ALARM'>('PENDING');
  const [feedbackToast, setFeedbackToast] = useState<string>('');
  const [roiCounter, setRoiCounter] = useState<number>(0);

  // Live Packet counter and dynamic telemetry effect
  useEffect(() => {
    if (!liveStreamActive) {
      setMqttBrokerStatus('DISCONNECTED');
      return;
    }
    setMqttBrokerStatus('CONNECTED');
    const interval = setInterval(() => {
      setPacketCount((prev) => prev + 1);
      setLastPacketTime(new Date().toLocaleTimeString());
      setLiveWindSpeed(+(10.2 + (Math.random() - 0.5) * 0.4).toFixed(1));
      setLiveWindDir(+(268.0 + (Math.random() - 0.5) * 0.8).toFixed(1));
    }, 2000);
    return () => clearInterval(interval);
  }, [liveStreamActive]);

  // Dynamic checklist & copilot query initialization when target turbine changes
  useEffect(() => {
    setRepairStatus('PENDING');
    setRoiCounter(0);
    if (selectedTurbineId === 'KWF4') {
      setChecklist([
        { id: 'c1', label: 'Re-zero nacelle wind vane by -7.4°', done: false },
        { id: 'c2', label: 'Bleed Hydraulic Pitch Actuator B (0.8° delta)', done: false },
        { id: 'c3', label: 'Inspect high-speed shaft bearing lubrication (76°C)', done: false },
      ]);
      setCopilotQuery('Why is KWF4 losing money today, and how do we fix it?');
    } else if (selectedTurbineId === 'KWF3') {
      setChecklist([
        { id: 'c1', label: 'Recalibrate Blade B pitch position encoder (0.85° lag)', done: false },
        { id: 'c2', label: 'Zero out nacelle yaw misalignment (-3.8°)', done: false },
        { id: 'c3', label: 'Inspect tower transverse accelerometer mountings', done: false },
      ]);
      setCopilotQuery('Why is KWF3 showing high blade pitch asymmetry today?');
    } else if (selectedTurbineId === 'KWF5') {
      setChecklist([
        { id: 'c1', label: 'Flush bearing oil sump & replace ISO VG 320 synthetic fluid', done: false },
        { id: 'c2', label: 'Inspect thermal heat-exchanger for 4.2°C bearing rise', done: false },
        { id: 'c3', label: 'Calibrate yaw ultrasonic sensor offset (-1.6°)', done: false },
      ]);
      setCopilotQuery('Diagnose thermal friction buildup and yaw offset on KWF5.');
    } else if (selectedTurbineId === 'KWF2') {
      setChecklist([
        { id: 'c1', label: 'Verify PLC Active Wake Steering gateway with upwind KWF1', done: false },
        { id: 'c2', label: 'Verify wind vane alignment (+0.8° offset)', done: false },
        { id: 'c3', label: 'Validate downstream recovery gain in SCADA', done: false },
      ]);
      setCopilotQuery('How much power deficit is caused by wake impinging KWF2 from KWF1?');
    } else {
      setChecklist([
        { id: 'c1', label: `Inspect ${selectedTurbineId} ultrasonic anemometer calibration`, done: false },
        { id: 'c2', label: 'Verify PLC telemetry packets via MQTT broker', done: false },
        { id: 'c3', label: 'Confirm normal operational parameters', done: false },
      ]);
      setCopilotQuery(`Confirm operational health and baseline telemetry for ${selectedTurbineId}.`);
    }
  }, [selectedTurbineId]);

  // Turbines data (KWF1–KWF6) with fixed numeric SVG coordinates (viewBox 0 0 800 420)
  const turbines = [
    {
      id: 'KWF1',
      name: 'KWF1',
      tag: 'Upwind 268°',
      x: 210,
      y: 210,
      powerKW: 1780,
      expectedKW: 1800,
      deficitKW: 20,
      lossINR: 1800,
      stress: 14,
      status: wakeSteeringActive ? 'STEERING' : 'HEALTHY',
      color: wakeSteeringActive ? config.colors.secondary : config.colors.primary,
      desc: wakeSteeringActive ? '+6.0° Steering Active' : 'Normal Upwind',
    },
    {
      id: 'KWF2',
      name: 'KWF2',
      tag: 'Sector North',
      x: 230,
      y: 90,
      powerKW: 1740,
      expectedKW: 1780,
      deficitKW: 40,
      lossINR: 3600,
      stress: 18,
      status: 'HEALTHY',
      color: config.colors.primary,
      desc: 'Normal Operation',
    },
    {
      id: 'KWF3',
      name: 'KWF3',
      tag: 'Sector South',
      x: 360,
      y: 330,
      powerKW: 1580,
      expectedKW: 1730,
      deficitKW: 150,
      lossINR: 13500,
      stress: 46,
      status: 'MODERATE',
      color: '#FBBF24',
      desc: 'Yaw Drift +3.8°',
    },
    {
      id: 'KWF4',
      name: 'KWF4',
      tag: 'Downstream Shadow',
      x: 580,
      y: 210,
      powerKW: repairStatus === 'REPAIRED' ? 1800 : wakeSteeringActive ? 1545 : 1450,
      expectedKW: 1800,
      deficitKW: repairStatus === 'REPAIRED' ? 0 : wakeSteeringActive ? 255 : 350,
      lossINR: repairStatus === 'REPAIRED' ? 0 : wakeSteeringActive ? 22950 : 31500,
      stress: repairStatus === 'REPAIRED' ? 14 : 92,
      status: repairStatus === 'REPAIRED' ? 'HEALTHY' : 'CRITICAL',
      color: repairStatus === 'REPAIRED' ? config.colors.primary : '#F43F5E',
      desc: repairStatus === 'REPAIRED' ? 'Harmonized' : 'Critical Bleed (350 kW)',
    },
    {
      id: 'KWF5',
      name: 'KWF5',
      tag: 'Sector NE',
      x: 640,
      y: 100,
      powerKW: 1540,
      expectedKW: 1720,
      deficitKW: 180,
      lossINR: 16200,
      stress: 56,
      status: 'MODERATE',
      color: '#FBBF24',
      desc: 'Thermal Delta +4.2°C',
    },
    {
      id: 'KWF6',
      name: 'KWF6',
      tag: 'Sector SE',
      x: 670,
      y: 340,
      powerKW: 1720,
      expectedKW: 1750,
      deficitKW: 30,
      lossINR: 2700,
      stress: 16,
      status: 'HEALTHY',
      color: config.colors.primary,
      desc: 'Normal Operation',
    },
  ];

  const currentTurbine = turbines.find((t) => t.id === selectedTurbineId) || turbines[3];

  // Dynamic 6-Factor Loss Waterfall Data for currentTurbine
  const currentLossFactors = useMemo(() => {
    if (currentTurbine.id === 'KWF4') {
      if (repairStatus === 'REPAIRED') {
        return [
          { label: 'Harmonized Baseline (0.0° Drift)', pct: 100, kw: 0, lossINR: 0, color: config.colors.primary },
        ];
      }
      return [
        { label: 'Static Yaw Drift (+7.4°)', pct: 54, kw: wakeSteeringActive ? 140 : 190, lossINR: wakeSteeringActive ? 12600 : 17100, color: config.colors.primary },
        { label: wakeSteeringActive ? 'Mitigated Wake Deficit' : 'Upstream Wake (KWF1)', pct: 27, kw: wakeSteeringActive ? 45 : 95, lossINR: wakeSteeringActive ? 4050 : 8550, color: config.colors.secondary },
        { label: 'Blade B Pitch Lag (0.8°)', pct: 11, kw: 40, lossINR: 3600, color: '#F43F5E' },
        { label: 'Bearing & Tower Shake', pct: 8, kw: 25, lossINR: 2250, color: '#FB923C' },
        { label: 'Weather / Curtailment', pct: 0, kw: 0, lossINR: 0, color: '#10B981' },
      ];
    }
    if (currentTurbine.id === 'KWF3') {
      return [
        { label: 'Blade Pitch Asymmetry (0.85° Lag)', pct: 75, kw: 112, lossINR: 10125, color: '#38BDF8' },
        { label: 'Static Yaw Offset (+3.8°)', pct: 18, kw: 27, lossINR: 2430, color: config.colors.primary },
        { label: 'Bearing & Tower Shake', pct: 7, kw: 11, lossINR: 945, color: '#FB923C' },
      ];
    }
    if (currentTurbine.id === 'KWF5') {
      return [
        { label: 'Gearbox Bearing Friction (+4.2°C)', pct: 68, kw: 122, lossINR: 11016, color: '#F43F5E' },
        { label: 'Static Yaw Offset (+1.6°)', pct: 22, kw: 40, lossINR: 3564, color: config.colors.primary },
        { label: 'Tower Vibration Accel', pct: 10, kw: 18, lossINR: 1620, color: '#FB923C' },
      ];
    }
    if (currentTurbine.id === 'KWF2') {
      return [
        { label: 'Upstream Wake Edge Deficit', pct: 82, kw: 33, lossINR: 2952, color: config.colors.secondary },
        { label: 'Static Yaw Offset (+0.8°)', pct: 18, kw: 7, lossINR: 648, color: config.colors.primary },
      ];
    }
    // KWF1, KWF6, or healthy cohorts
    return [
      { label: 'Nominal Operational Baseline', pct: 100, kw: currentTurbine.deficitKW, lossINR: currentTurbine.lossINR, color: config.colors.primary },
    ];
  }, [currentTurbine, repairStatus, wakeSteeringActive, config.colors]);

  // Dynamic monthly ROI calculation based on current turbine's actual bleeding rate
  const monthlyBleedTarget = currentTurbine.lossINR * 30;
  const monthlyMWhRecovered = Math.round((currentTurbine.deficitKW * 24 * 30) / 1000);

  // Animated ROI roll-up effect when repaired
  useEffect(() => {
    if (repairStatus === 'REPAIRED') {
      let current = 0;
      const target = monthlyBleedTarget;
      const step = Math.max(10, Math.round(target / 25));
      const timer = setInterval(() => {
        current += step;
        if (current >= target) {
          setRoiCounter(target);
          clearInterval(timer);
        } else {
          setRoiCounter(Math.round(current));
        }
      }, 30);
      return () => clearInterval(timer);
    } else {
      setRoiCounter(0);
    }
  }, [repairStatus, currentTurbine.id, monthlyBleedTarget]);

  // Toggle Wake Steering
  const handleToggleWakeSteering = () => {
    setWakeSteeringActive((prev) => !prev);
  };

  // Confirm Repair
  const handleConfirmRepair = () => {
    setRepairStatus('REPAIRED');
    setChecklist((prev) => prev.map((item) => ({ ...item, done: true })));
    setFeedbackToast(`Repairs confirmed: ${currentTurbine.id} recalibrated and restored to Healthy state (-${currentTurbine.deficitKW} kW deficit resolved).`);
    setTimeout(() => setFeedbackToast(''), 4500);
  };

  // False Alarm
  const handleFalseAlarm = () => {
    setRepairStatus('FALSE_ALARM');
    setFeedbackToast(`Threshold auto-retuned on ${currentTurbine.id}: Sensitivity adjusted (+0.7°) to suppress false positives.`);
    setTimeout(() => setFeedbackToast(''), 4500);
  };

  // Dispatch CMMS work order with realistic loading feedback
  const handleDispatchCmms = () => {
    if (isCmmsDispatching) return;
    setIsCmmsDispatching(true);
    setTimeout(() => {
      setIsCmmsDispatching(false);
      setCmmsDispatched(true);
    }, 240);
  };

  return (
    <section
      id="aeropulse-console"
      className="relative py-20 md:py-24 border-t border-white/10 transition-colors duration-200"
      style={{ backgroundColor: config.colors.bg }}
    >
      {/* Anchor for unified journey hash & scroll targeting */}
      <div id="aeropulse-unified-journey" className="absolute -top-24 left-0 h-1 w-1 pointer-events-none" />

      <div className="pointer-events-none absolute inset-0 grid-bg opacity-25" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* HEADER: SPECIFIC & DIRECT */}
        <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight [text-wrap:balance]">
              Kelmarsh Fleet Telemetry &amp; Wake Control
            </h2>
            <p className="text-sm text-slate-300 mt-1.5 [text-wrap:pretty]">
              Click any turbine to trace yaw losses, test +6.0° wake deflection, and dispatch field calibration checklists.
            </p>
          </div>

          {/* STREAM TOGGLE & TELEMETRY PILL */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 bg-black/70 px-3.5 py-1.5 rounded-xl border border-white/10 text-xs">
              <span className="text-slate-300">Stream</span>
              <button
                type="button"
                onClick={() => setLiveStreamActive(!liveStreamActive)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  liveStreamActive ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
                aria-label="Toggle live MQTT stream"
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                    liveStreamActive ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className="text-white font-medium">
                {liveStreamActive ? 'Live MQTT' : 'Batch'}
              </span>
            </div>

            <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
              liveStreamActive ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-white/5 border-white/10 text-slate-300'
            }`}>
              <span
                className={`h-2 w-2 rounded-full ${liveStreamActive ? 'bg-emerald-400' : 'bg-slate-500'}`}
              />
              <span className="font-mono">{liveStreamActive ? 'hivemq.cloud:8883' : 'SCADA Batch'}</span>
            </div>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-200">
              <span className="text-slate-400">Packets</span>
              <RollingOdometer value={packetCount} />
            </div>
          </div>
        </ScrollReveal>

        {/* Live MQTT Real-Time Packet Stream Status Bar */}
        <div className={`mb-6 px-4 py-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-3 transition-colors ${
          liveStreamActive ? 'bg-emerald-950/20 border-emerald-500/25 text-emerald-300' : 'bg-black/40 border-white/10 text-slate-400'
        }`}>
          <div className="flex items-center gap-2">
            <Radio size={13} className={liveStreamActive ? 'text-emerald-400' : 'text-slate-500'} />
            <span className="font-semibold">{liveStreamActive ? 'MQTT Active' : 'MQTT Paused'}</span>
            <span className="font-mono tabular-nums text-slate-200">
              {liveStreamActive
                ? `kelmarsh/scada/${currentTurbine.id}/100hz · ${currentTurbine.powerKW}kW · ${liveWindSpeed}m/s · ${liveWindDir}°`
                : 'Offline batch replay active. Switch Stream to resume live MQTT packets.'}
            </span>
          </div>
          <span className="font-mono tabular-nums text-xs text-slate-300">{lastPacketTime}</span>
        </div>

        {/* ============================================================== */}
        {/* ROW 1: 2D AUTONOMOUS FLEET TOPOLOGY MAP & PRIORITY QUEUE       */}
        {/* ============================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 2D GPS Farm Map (8 Cols) */}
          <ScrollReveal delay={0.05} className="lg:col-span-8 glass-panel rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                <div className="flex items-center gap-2 text-xs text-slate-200">
                  <Navigation size={14} style={{ color: config.colors.primary }} />
                  <span>Kelmarsh Wind Farm · <span className="font-mono tabular-nums text-slate-300">52.400°N, 0.944°W</span></span>
                </div>

                <div
                  className="flex items-center gap-2 text-xs font-mono tabular-nums px-2.5 py-1 rounded-lg border"
                  style={{
                    color: config.colors.primaryLight,
                    borderColor: `${config.colors.primary}35`,
                    backgroundColor: `${config.colors.primary}12`,
                  }}
                >
                  <Wind size={12} style={{ color: config.colors.primary }} />
                  <span>268° · 10.2 m/s</span>
                </div>
              </div>

              {/* Responsive SVG Map */}
              <div className="relative w-full h-72 sm:h-84 rounded-xl bg-[#07090D] border border-white/10 overflow-hidden flex items-center justify-center select-none">
                <svg
                  viewBox="0 0 800 420"
                  className="w-full h-full select-none"
                >
                  <defs>
                    <style>{`
                      @keyframes journeyFlowDash {
                        from { stroke-dashoffset: 0; }
                        to { stroke-dashoffset: -72; }
                      }
                    `}</style>
                    <radialGradient id="farmGridGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={config.colors.primary} stopOpacity="0.14" />
                      <stop offset="100%" stopColor="#07090D" stopOpacity="0" />
                    </radialGradient>

                    <linearGradient id="wakeConeFill" x1="210" y1="210" x2="750" y2="210" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor={config.colors.primary} stopOpacity="0.38" />
                      <stop
                        offset="100%"
                        stopColor={wakeSteeringActive ? config.colors.secondary : '#F43F5E'}
                        stopOpacity={wakeSteeringActive ? '0.08' : '0.35'}
                      />
                    </linearGradient>

                    <linearGradient id="journeyStreamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor={config.colors.primary} stopOpacity="0.03" />
                      <stop offset="50%" stopColor={config.colors.primary} stopOpacity="0.25" />
                      <stop offset="100%" stopColor={config.colors.primary} stopOpacity="0.03" />
                    </linearGradient>
                  </defs>

                  <rect width="800" height="420" fill="url(#farmGridGlow)" />
                  <line x1="50" y1="210" x2="750" y2="210" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />
                  <line x1="400" y1="30" x2="400" y2="390" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />

                  {/* Hardware-accelerated Wind Direction Streamlines */}
                  {[90, 210, 330].map((yPos, i) => (
                    <line
                      key={`journey-stream-${i}`}
                      x1="40"
                      y1={yPos}
                      x2="760"
                      y2={yPos}
                      stroke="url(#journeyStreamGrad)"
                      strokeWidth="1.2"
                      strokeDasharray="12 24"
                      style={{
                        animation: `journeyFlowDash ${3.4 + i * 0.5}s linear infinite`,
                        willChange: 'stroke-dashoffset',
                      }}
                    />
                  ))}

                  {/* WAKE CONE POLYGON */}
                  <polygon
                    points={
                      wakeSteeringActive
                        ? '210,210 760,50 780,160'
                        : '210,210 750,140 760,290'
                    }
                    fill="url(#wakeConeFill)"
                    stroke={wakeSteeringActive ? config.colors.secondary : '#F43F5E'}
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    className="transition-all duration-500 ease-out"
                  />

                  {wakeSteeringActive ? (
                    <text
                      x="360"
                      y="140"
                      fill={config.colors.secondary}
                      fontSize="11"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      ↗ +6.0° Wake Deflected (KWF4 Cleared)
                    </text>
                  ) : (
                    <text x="350" y="245" fill="#F43F5E" fontSize="11" fontFamily="monospace" fontWeight="bold">
                      27% Wake Shadowing on KWF4
                    </text>
                  )}

                  {/* TURBINE MARKERS */}
                  {turbines.map((t) => {
                    const isSel = selectedTurbineId === t.id;

                    return (
                      <g
                        key={t.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedTurbineId(t.id)}
                      >
                        <circle
                          cx={t.x}
                          cy={t.y}
                          r={isSel ? 17 : 12}
                          fill={t.color}
                          fillOpacity={isSel ? 0.3 : 0.14}
                          stroke={t.color}
                          strokeWidth={isSel ? 2.2 : 1}
                        />
                        <circle
                          cx={t.x}
                          cy={t.y}
                          r={isSel ? 6.5 : 4.5}
                          fill="#FFFFFF"
                        />
                        <text
                          x={t.x}
                          y={t.y + 24}
                          fill="#FFFFFF"
                          fontSize="11"
                          fontFamily="monospace"
                          fontWeight="bold"
                          textAnchor="middle"
                          className="select-none"
                        >
                          {t.id}
                        </text>
                        <text
                          x={t.x}
                          y={t.y + 36}
                          fill={t.deficitKW > 100 ? '#F43F5E' : config.colors.primaryLight}
                          fontSize="9"
                          fontFamily="monospace"
                          textAnchor="middle"
                          className="select-none"
                        >
                          {t.deficitKW > 0 ? `-${t.deficitKW} kW` : '1,800 kW'}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Micro Bottom Overlay Status Bar */}
                <div className="absolute bottom-2.5 inset-x-3 bg-black/85 px-3.5 py-1.5 rounded-lg border border-white/10 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Upwind Heading:</span>
                    <span className="font-mono tabular-nums font-semibold text-white">268.0°</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">KWF1 Bias:</span>
                    <span
                      className="font-mono tabular-nums font-semibold"
                      style={{ color: wakeSteeringActive ? config.colors.secondary : '#CBD5E1' }}
                    >
                      {wakeSteeringActive ? '+6.0° Active' : '0.0° Baseline'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ACTION A: ACTIVE WAKE STEERING CONTROLLER */}
            <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-300">Wake Steering:</span>
                <span className="font-medium text-white">
                  {wakeSteeringActive ? 'KWF1 Offset (+6.0°)' : 'Wake Impinging KWF4'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleToggleWakeSteering}
                style={{
                  background: wakeSteeringActive ? config.colors.buttonBg : undefined,
                  color: wakeSteeringActive ? config.colors.buttonText : undefined,
                  boxShadow: wakeSteeringActive ? config.colors.buttonGlow : undefined,
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 border shadow-lg ${
                  wakeSteeringActive
                    ? 'border-transparent'
                    : 'bg-white/10 hover:bg-white/15 text-white border-white/20'
                }`}
              >
                <Zap size={13} className={wakeSteeringActive ? 'fill-current' : ''} />
                <span>{wakeSteeringActive ? 'Wake Steering ON (+6.0°)' : 'Activate AI Wake Steering'}</span>
              </button>
            </div>
          </ScrollReveal>

          {/* Maintenance Priority Queue (4 Cols) */}
          <ScrollReveal delay={0.08} className="lg:col-span-4 glass-panel rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400">
                  <ShieldAlert size={14} />
                  <span>Priority Queue</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-300">₹3.75/kWh</span>
              </div>

              <div className="space-y-2">
                {[...turbines]
                  .sort((a, b) => b.lossINR - a.lossINR)
                  .map((t, idx) => {
                    const isSel = selectedTurbineId === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTurbineId(t.id)}
                        className={`relative p-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between text-xs overflow-hidden ${
                          isSel
                            ? 'border shadow-md'
                            : 'bg-black/40 hover:bg-white/5 border-white/5'
                        }`}
                        style={
                          isSel
                            ? {
                                backgroundColor: `${config.colors.primary}18`,
                                borderColor: `${config.colors.primary}55`,
                              }
                            : undefined
                        }
                      >
                        {t.status === 'CRITICAL' && (
                          <ConicBorderBeam color="#F43F5E" size={35} duration={3.2} />
                        )}

                        <div className="flex items-center gap-2.5">
                          <span className="font-mono tabular-nums text-slate-400 font-bold text-xs">#{idx + 1}</span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-white text-xs">{t.id}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  t.status === 'CRITICAL'
                                    ? 'bg-rose-500/20 text-rose-300'
                                    : t.status === 'MODERATE'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-emerald-500/20 text-emerald-300'
                                }`}
                              >
                                {t.status}
                              </span>
                            </div>
                            <span className="text-xs text-slate-300 block mt-0.5">{t.desc}</span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="font-bold text-rose-400 text-xs block flex items-center justify-end">
                            <RollingOdometer value={t.lossINR} prefix="₹" suffix="/d" />
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-slate-300">-{t.deficitKW} kW</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
              <span>
                Selected:{' '}
                <strong className="font-mono" style={{ color: config.colors.primaryLight }}>{currentTurbine.id}</strong>
              </span>
              {currentTurbine.id !== 'KWF4' && (
                <button
                  type="button"
                  onClick={() => setSelectedTurbineId('KWF4')}
                  className="hover:underline cursor-pointer font-semibold"
                  style={{ color: config.colors.primaryLight }}
                >
                  Inspect KWF4 →
                </button>
              )}
            </div>
          </ScrollReveal>
        </div>

        {/* ============================================================== */}
        {/* ROW 2: 6-FACTOR ATTRIBUTION WATERFALL & COPILOT CHAT           */}
        {/* ============================================================== */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 6-Factor Loss Waterfall (7 Cols) */}
          <ScrollReveal delay={0.1} className="lg:col-span-7 glass-panel rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <div
                  className="flex items-center gap-2 text-xs font-semibold"
                  style={{ color: config.colors.primaryLight }}
                >
                  <Layers size={14} style={{ color: config.colors.primary }} />
                  <span className="font-mono tabular-nums">
                    {currentTurbine.id} Deficit Attribution: -{currentTurbine.deficitKW} kW (₹{currentTurbine.lossINR.toLocaleString('en-IN')}/day)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowJsonSnapshot(!showJsonSnapshot)}
                  className="px-2.5 py-1 rounded-lg text-xs border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
                >
                  {showJsonSnapshot ? 'Hide JSON' : 'JSON Telemetry'}
                </button>
              </div>

              {/* JSON Snapshot Viewer if toggled */}
              <AnimatePresence>
                {showJsonSnapshot && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4 p-3 rounded-xl bg-black/85 border border-white/10 overflow-hidden font-mono text-[11px]"
                    style={{ color: config.colors.primaryLight }}
                  >
                    <pre className="overflow-x-auto leading-tight">
{JSON.stringify({
  turbine_id: currentTurbine.id,
  power_kw: currentTurbine.powerKW,
  expected_kw: currentTurbine.expectedKW,
  deficit_kw: currentTurbine.deficitKW,
  daily_bleed_inr: currentTurbine.lossINR,
  status: currentTurbine.status,
  factors: currentLossFactors.reduce((acc: any, f: any) => {
    acc[f.label] = { pct: `${f.pct}%`, kw: f.kw, loss_inr: f.lossINR };
    return acc;
  }, {}),
  description: currentTurbine.desc,
}, null, 2)}
                    </pre>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Waterfall Breakdown */}
              <div className="space-y-2.5 text-xs">
                {currentLossFactors.map((item: any, idx: number) => (
                  <motion.div
                    key={`${currentTurbine.id}-${idx}`}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="p-3 rounded-xl bg-black/40 border border-white/5"
                  >
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="font-medium text-white">
                        <span className="font-mono tabular-nums font-bold mr-1.5">{item.pct}%</span>
                        {item.label}
                      </span>
                      <div className="text-right font-mono tabular-nums">
                        <span className="font-bold text-rose-400">-{item.kw} kW</span>
                        <span className="text-slate-300 text-[11px] ml-2">
                          (₹{item.lossINR.toLocaleString('en-IN')}/d)
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: item.pct / 100 }}
                        transition={{ delay: 0.06 + idx * 0.05, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full w-full origin-left rounded-full"
                        style={{ backgroundColor: item.color, willChange: 'transform' }}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between font-mono tabular-nums text-xs text-slate-300">
              <span>Actual: {currentTurbine.powerKW.toLocaleString()} kW · Expected: {currentTurbine.expectedKW.toLocaleString()} kW</span>
              <span className="text-rose-400 font-bold">-{currentTurbine.deficitKW} kW</span>
            </div>
          </ScrollReveal>

          {/* AI Copilot & 1-Click CMMS Push (5 Cols) */}
          <ScrollReveal delay={0.12} className="lg:col-span-5 glass-panel rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                <div
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: config.colors.primaryLight }}
                >
                  <Bot size={15} style={{ color: config.colors.primary }} />
                  <span>AI Engineering Copilot</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/50 border border-white/5 text-xs mb-3 text-slate-200">
                &ldquo;Analyze root-cause deficit on asset <span className="font-mono font-bold">{currentTurbine.id}</span>&rdquo;
              </div>

              {/* Copilot Grounded Answer */}
              <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-200 space-y-2.5 mb-4 leading-relaxed">
                <div className="text-rose-400 font-semibold text-xs">
                  Root-Cause Summary
                </div>
                <p>
                  <strong className="font-mono text-rose-400">{currentTurbine.id}</strong>{' '}
                  {currentTurbine.deficitKW > 0 ? (
                    <>is losing <strong className="font-mono tabular-nums text-white">₹{currentTurbine.lossINR.toLocaleString('en-IN')}/day</strong> (<span className="font-mono tabular-nums">-{currentTurbine.deficitKW} kW</span>). Primary driver: <strong style={{ color: config.colors.primaryLight }}>{currentTurbine.desc}</strong>.</>
                  ) : (
                    <>is operating at <strong className="text-emerald-400">100% nominal capacity</strong> with 0 kW residual deficit.</>
                  )}
                </p>
                <div
                  className="text-xs text-slate-300 border-l-2 pl-2.5"
                  style={{ borderColor: config.colors.primary }}
                >
                  {currentTurbine.id === 'KWF4'
                    ? 'Recommended: Activate Wake Steering on KWF1 (+6.0°), then dispatch crew to re-zero nacelle vane and bleed Blade B actuator.'
                    : currentTurbine.id === 'KWF3'
                    ? 'Recommended: Recalibrate Blade B hydraulic pitch actuator to eliminate 0.85° blade pitch asymmetry.'
                    : currentTurbine.id === 'KWF5'
                    ? 'Recommended: Flush and replace high-viscosity gearbox oil to dissipate +4.2°C thermal friction.'
                    : 'Recommended: Within nominal tolerances. Continue baseline SCADA monitoring.'}
                </div>
              </div>
            </div>

            {/* 1-Click CMMS Dispatch Button with Loading Feedback */}
            <div>
              <button
                type="button"
                onClick={handleDispatchCmms}
                disabled={isCmmsDispatching}
                style={{
                  background: config.colors.buttonBg,
                  color: config.colors.buttonText,
                  boxShadow: config.colors.buttonGlow,
                }}
                className="w-full py-3 px-4 rounded-xl text-xs font-bold tracking-tight flex items-center justify-center gap-2 transition-transform cursor-pointer border border-white/30 hover:scale-[1.01] disabled:opacity-80"
              >
                {isCmmsDispatching ? (
                  <>
                    <RefreshCw size={14} style={{ color: config.colors.buttonText }} className="animate-spin" />
                    <span>Dispatching to SAP PM / Maximo...</span>
                  </>
                ) : (
                  <>
                    <ClipboardCheck size={14} style={{ color: config.colors.buttonText }} />
                    <span>1-Click Dispatch to CMMS (SAP PM / Maximo)</span>
                  </>
                )}
              </button>

              {cmmsDispatched && !isCmmsDispatching && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className="mt-3 p-3 rounded-xl border flex items-center justify-between text-xs"
                  style={{
                    backgroundColor: `${config.colors.primary}15`,
                    borderColor: `${config.colors.primary}45`,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-white">SAP-PM-2026-0841</span>
                    <span className="text-slate-200">dispatched to Field Crew</span>
                  </div>
                  <CheckCircle2 size={15} style={{ color: config.colors.primaryLight }} className="shrink-0" />
                </motion.div>
              )}
            </div>
          </ScrollReveal>
        </div>

        {/* ============================================================== */}
        {/* ROW 3: FIELD CREW MOBILE CHECKLIST & OWNER ROI CARD            */}
        {/* ============================================================== */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Field Crew Inspection Checklist (6 Cols) */}
          <ScrollReveal delay={0.14} className="lg:col-span-6 glass-panel rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                <div
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: config.colors.primaryLight }}
                >
                  <Smartphone size={14} style={{ color: config.colors.primary }} />
                  <span>Field Crew Mobile · <span className="font-mono">SAP-PM-2026-0841</span></span>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-300">52.400°N, 0.944°W</span>
              </div>

              <div className="space-y-2 text-xs">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    onClick={() =>
                      setChecklist((prev) =>
                        prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))
                      )
                    }
                    className={`p-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between ${
                      item.done
                        ? 'border text-white'
                        : 'bg-black/40 border-white/5 text-slate-200 hover:bg-white/5'
                    }`}
                    style={
                      item.done
                        ? {
                            backgroundColor: `${config.colors.primary}18`,
                            borderColor: `${config.colors.primary}45`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => {}}
                        className="h-4 w-4 rounded cursor-pointer"
                        style={{ accentColor: config.colors.primary }}
                      />
                      <span className={item.done ? 'line-through text-slate-400' : ''}>
                        {item.label}
                      </span>
                    </div>
                    {item.done && (
                      <CheckCircle2
                        size={14}
                        style={{ color: config.colors.primaryLight }}
                        className="shrink-0"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Closed Loop Feedback Controls */}
            <div className="mt-4 pt-3 border-t border-white/10">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleConfirmRepair}
                  style={{
                    background: config.colors.buttonBg,
                    color: config.colors.buttonText,
                    boxShadow: config.colors.buttonGlow,
                  }}
                  className="py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-white/25 hover:brightness-110"
                >
                  <UserCheck size={14} style={{ color: config.colors.buttonText }} />
                  <span>Confirm Repaired</span>
                </button>
                <button
                  type="button"
                  onClick={handleFalseAlarm}
                  className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-200 border border-white/15 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <AlertTriangle size={14} className="text-amber-400" />
                  <span>False Alarm</span>
                </button>
              </div>

              {feedbackToast && (
                <div
                  className="mt-2.5 p-2.5 rounded-lg border text-xs"
                  style={{
                    backgroundColor: `${config.colors.primary}15`,
                    borderColor: `${config.colors.primary}35`,
                    color: config.colors.primaryLight,
                  }}
                >
                  {feedbackToast}
                </div>
              )}
            </div>
          </ScrollReveal>

          {/* Monthly Owner ₹-Recovered ROI Summary Card (6 Cols) */}
          <ScrollReveal delay={0.16} className="lg:col-span-6">
            <TiltCard
              maxTilt={5}
              glareOpacity={0.08}
              className="glass-panel rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between h-full"
            >
              <div>
                <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                  <div
                    className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: config.colors.primaryLight }}
                  >
                    <DollarSign size={14} style={{ color: config.colors.primary }} />
                    <span>Monthly Owner Revenue Recovery</span>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-300">PPA: ₹3.75/kWh</span>
                </div>

                {/* Primary ROI Metric */}
                <div
                  className="p-4 rounded-xl bg-black/60 border text-center sm:text-left transition-colors duration-200"
                  style={{
                    borderColor: `${config.colors.primary}40`,
                  }}
                >
                  <span className="text-xs text-slate-300 block">
                    Recovered Wind Farm Revenue
                  </span>
                  <span
                    className="text-3xl sm:text-4xl font-black font-mono tabular-nums mt-1 block flex items-center"
                    style={{ color: config.colors.primaryLight }}
                  >
                    <RollingOdometer value={roiCounter} prefix="₹" suffix=" / mo" />
                  </span>
                  <span className="text-xs text-slate-300 block mt-1.5">
                    {repairStatus === 'REPAIRED'
                      ? `Full ${currentTurbine.deficitKW} kW restored (₹${currentTurbine.lossINR.toLocaleString('en-IN')}/day × 30 days) on ${currentTurbine.id}`
                      : `Confirm repair on ${currentTurbine.id} to unlock projected monthly recovery`}
                  </span>
                </div>

                {/* Secondary metrics */}
                <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                    <span className="text-xs text-slate-400 block">Recovered Generation</span>
                    <span className="text-base font-mono tabular-nums font-bold text-white mt-0.5 block flex items-center">
                      {repairStatus === 'REPAIRED' ? (
                        <>+<RollingOdometer value={monthlyMWhRecovered} suffix=" MWh / mo" /></>
                      ) : (
                        '0 MWh'
                      )}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                    <span className="text-xs text-slate-400 block">Target Asset</span>
                    <span
                      className="text-base font-mono font-bold mt-0.5 block"
                      style={{ color: config.colors.primaryLight }}
                    >
                      {currentTurbine.id}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                <span>State: <strong className="font-mono text-white">{repairStatus === 'FALSE_ALARM' ? 'AUTO-RETUNED' : repairStatus}</strong></span>
                <span className="text-slate-400">CERC Tariff Basis</span>
              </div>
            </TiltCard>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}