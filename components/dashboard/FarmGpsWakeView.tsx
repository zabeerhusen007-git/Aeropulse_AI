'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  DollarSign,
  Gauge,
  MapPin,
  Navigation,
  Radio,
  RotateCw,
  Sliders,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';
import type { Turbine } from '../../types';
import { useTheme } from '../../lib/theme-context';
import { kwfTurbines, fallbackTurbines } from '../../lib/demo-data';
import RollingOdometer from '../common/RollingOdometer';
import TiltCard from '../common/TiltCard';
import ConicBorderBeam from '../common/ConicBorderBeam';

interface FarmGpsWakeViewProps {
  turbines: Turbine[];
  selected: Turbine | null;
  onSelectTurbine: (t: Turbine) => void;
  onInspectDiagnostics: (tab?: string) => void;
}

export default function FarmGpsWakeView({
  turbines,
  selected,
  onSelectTurbine,
  onInspectDiagnostics,
}: FarmGpsWakeViewProps) {
  const { config, theme } = useTheme();
  const [selectedFarm, setSelectedFarm] = useState<'Kelmarsh' | 'Tehachapi'>('Kelmarsh');
  const [wakeSteeringAngle, setWakeSteeringAngle] = useState<number>(6.0);
  const [activeWindAngle, setActiveWindAngle] = useState<number>(242);
  const [hoveredTurbine, setHoveredTurbine] = useState<Turbine | null>(null);

  // Filter turbines based on farm with robust verified fallback
  const currentFarmTurbines = useMemo(() => {
    const list = turbines.filter((t) =>
      selectedFarm === 'Kelmarsh'
        ? (t.farmName || '').includes('Kelmarsh') ||
          t.turbineId.startsWith('KWF') ||
          t.turbineId.startsWith('KT')
        : (t.farmName || '').includes('Tehachapi') || t.turbineId.startsWith('WTG')
    );
    if (list.length === 0) {
      return selectedFarm === 'Kelmarsh'
        ? kwfTurbines
        : fallbackTurbines.filter((t) => t.turbineId.startsWith('WTG'));
    }
    return list;
  }, [turbines, selectedFarm]);

  // Priority sorted queue by financial loss + mechanical stress
  const priorityQueue = useMemo(() => {
    return [...currentFarmTurbines].sort(
      (a, b) =>
        (b.currentMetrics?.dailyFinancialLossINR || (b.currentMetrics?.dailyFinancialLossUSD || 0) * 84) +
        (b.currentMetrics?.mechanicalStressScore || 0) * 100 -
        ((a.currentMetrics?.dailyFinancialLossINR || (a.currentMetrics?.dailyFinancialLossUSD || 0) * 84) +
          (a.currentMetrics?.mechanicalStressScore || 0) * 100)
    );
  }, [currentFarmTurbines]);

  // Active Wake Steering power gain computation
  const wakeSteeringGainPct = useMemo(() => {
    const absAngle = Math.abs(wakeSteeringAngle);
    if (absAngle < 0.5) return 0.0;
    // Bell curve optimal around 6° - 8°
    const gain = 4.2 * Math.exp(-Math.pow(absAngle - 6.5, 2) / 18);
    return +gain.toFixed(2);
  }, [wakeSteeringAngle]);

  const totalFarmMW = useMemo(() => {
    return +(currentFarmTurbines.reduce((acc, t) => acc + (t.currentMetrics?.actualPowerKW || 0), 0) / 1000).toFixed(2);
  }, [currentFarmTurbines]);

  const optimizedFarmMW = useMemo(() => {
    return +(totalFarmMW * (1 + wakeSteeringGainPct / 100)).toFixed(2);
  }, [totalFarmMW, wakeSteeringGainPct]);

  // Map coordinates normalization for SVG rendering
  const mapBounds = useMemo(() => {
    if (currentFarmTurbines.length === 0) {
      return { minLat: 52.398, maxLat: 52.408, minLng: -0.945, maxLng: -0.929, latSpan: 0.01, lngSpan: 0.016 };
    }
    const lats = currentFarmTurbines.map((t) => t.location?.lat || 52.404);
    const lngs = currentFarmTurbines.map((t) => t.location?.lng || -0.938);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = Math.max(0.005, maxLat - minLat);
    const lngSpan = Math.max(0.007, maxLng - minLng);
    return { minLat, maxLat, minLng, maxLng, latSpan, lngSpan };
  }, [currentFarmTurbines]);

  return (
    <div className="space-y-8">
      {/* Top Header Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 transition-colors duration-300">
        <div>
          <div
            className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] mb-2 font-bold"
            style={{ color: config.colors.primaryLight }}
          >
            <MapPin size={14} style={{ color: config.colors.primary }} />
            <span>Autonomous Fleet Topology &amp; Wake Deflection</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            2D Wind Farm Coordinates &amp; Aerodynamic Cones
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl font-light">
            Live nacelle vector positioning, dynamic downwind wake cone propagation, and intentional yaw steering deflection.
          </p>
        </div>

        {/* Farm Selector Switch with Framer Motion layoutId */}
        <div className="relative flex items-center gap-1.5 p-1.5 rounded-2xl bg-black/60 border border-white/10 shrink-0">
          {(['Kelmarsh', 'Tehachapi'] as const).map((farm) => {
            const isSelected = selectedFarm === farm;
            return (
              <button
                key={farm}
                type="button"
                onClick={() => setSelectedFarm(farm)}
                className={`relative px-4 py-2 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer z-10 ${
                  isSelected ? 'text-black' : 'text-slate-400 hover:text-white'
                }`}
                style={{
                  color: isSelected ? config.colors.buttonText : undefined,
                }}
              >
                {isSelected && (
                  <motion.div
                    layoutId="activeFarmPill"
                    className="absolute inset-0 rounded-xl"
                    style={{
                      background: config.colors.buttonBg,
                      boxShadow: config.colors.buttonGlow,
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10">
                  {farm === 'Kelmarsh' ? 'Kelmarsh (6 Turbines · UK)' : 'Tehachapi (12 Turbines · US)'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Interactive GPS Map on Left, Queue & Wake Simulator on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Interactive GPS Topology Map (7 cols) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                <Navigation size={13} style={{ color: config.colors.primary }} />
                <span>
                  {selectedFarm === 'Kelmarsh'
                    ? 'Northamptonshire, UK (52.4042° N, -0.9381° W)'
                    : 'Kern County, CA (35.0520° N, -118.2810° W)'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-slate-400">Wind Direction:</span>
                <span
                  className="font-bold flex items-center gap-1"
                  style={{ color: config.colors.primaryLight }}
                >
                  <Compass size={13} style={{ color: config.colors.primary }} /> {activeWindAngle}° (WSW)
                </span>
              </div>
            </div>

            {/* SVG Interactive Topology Map with 360° Radar Sweep */}
            <div className="relative w-full aspect-[840/480] min-h-[360px] sm:min-h-[420px] rounded-2xl bg-black/85 border border-white/10 overflow-hidden select-none">
              <svg
                viewBox="0 0 840 480"
                className="w-full h-full"
                style={{ filter: 'drop-shadow(0 0 30px rgba(0,0,0,0.8))' }}
              >
                <defs>
                  {/* High-Performance Hardware-Accelerated CSS Keyframes */}
                  <style>{`
                    @keyframes radarSpin {
                      from { transform: rotate(0deg); }
                      to { transform: rotate(360deg); }
                    }
                    @keyframes flowDash {
                      from { stroke-dashoffset: 0; }
                      to { stroke-dashoffset: -84; }
                    }
                  `}</style>

                  {/* Dynamic Theme Radar Background Glow */}
                  <radialGradient id="farmRadarGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={config.colors.primary} stopOpacity="0.18" />
                    <stop offset="60%" stopColor={config.colors.secondary} stopOpacity="0.04" />
                    <stop offset="100%" stopColor="#08090C" stopOpacity="0" />
                  </radialGradient>

                  {/* 360° Rotating Radar Sweep Gradient */}
                  <linearGradient id="radarSweepGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={config.colors.primary} stopOpacity="0.35" />
                    <stop offset="70%" stopColor={config.colors.primary} stopOpacity="0.08" />
                    <stop offset="100%" stopColor={config.colors.primary} stopOpacity="0" />
                  </linearGradient>

                  {/* Healthy Wake Gradient */}
                  <linearGradient id="wakeHealthyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={config.colors.primary} stopOpacity="0.32" />
                    <stop offset="100%" stopColor={config.colors.primary} stopOpacity="0.02" />
                  </linearGradient>

                  {/* Critical Wake Gradient */}
                  <linearGradient id="wakeCriticalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.03" />
                  </linearGradient>

                  {/* Active Wake Steering Gradient */}
                  <linearGradient id="wakeSteeredGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={config.colors.secondary} stopOpacity="0.38" />
                    <stop offset="100%" stopColor={config.colors.primary} stopOpacity="0.03" />
                  </linearGradient>

                  {/* Wind Stream Line Gradient */}
                  <linearGradient id="windStreamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={config.colors.primary} stopOpacity="0.04" />
                    <stop offset="50%" stopColor={config.colors.primary} stopOpacity="0.30" />
                    <stop offset="100%" stopColor={config.colors.primary} stopOpacity="0.04" />
                  </linearGradient>
                </defs>

                {/* Radar Grid Circles */}
                <circle cx="420" cy="240" r="215" fill="url(#farmRadarGlow)" />
                <circle cx="420" cy="240" r="205" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" strokeDasharray="4 8" />
                <circle cx="420" cy="240" r="140" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" strokeDasharray="4 8" />
                <circle cx="420" cy="240" r="70" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" strokeDasharray="4 8" />
                <line x1="420" y1="20" x2="420" y2="460" stroke="#FFFFFF" strokeOpacity="0.06" strokeDasharray="2 6" />
                <line x1="20" y1="240" x2="820" y2="240" stroke="#FFFFFF" strokeOpacity="0.06" strokeDasharray="2 6" />

                {/* ============================================================== */}
                {/* ANIMATION 1: 360° ROTATING MARINE RADAR BEAM (GPU Composited)  */}
                {/* ============================================================== */}
                <g
                  style={{
                    transformOrigin: '420px 240px',
                    animation: 'radarSpin 8.5s linear infinite',
                    willChange: 'transform',
                  }}
                  className="pointer-events-none"
                >
                  {/* Rotating Sweeping Sector */}
                  <path
                    d="M 420 240 L 635 240 A 215 215 0 0 0 572 88 Z"
                    fill="url(#radarSweepGrad)"
                  />
                  {/* Leading Laser Sweep Line */}
                  <line
                    x1="420"
                    y1="240"
                    x2="635"
                    y2="240"
                    stroke={config.colors.primaryLight}
                    strokeWidth="1.8"
                    strokeOpacity="0.85"
                  />
                </g>

                {/* ============================================================== */}
                {/* ANIMATION 2: AERODYNAMIC WIND TUNNEL STREAMLINES (GPU Dash)    */}
                {/* ============================================================== */}
                {[65, 130, 200, 275, 345, 415].map((yPos, i) => (
                  <path
                    key={`stream-path-${i}`}
                    d={`M 25 ${yPos} Q 420 ${yPos + (i % 2 === 0 ? 14 : -14)} 815 ${yPos}`}
                    fill="none"
                    stroke="url(#windStreamGrad)"
                    strokeWidth="1.4"
                    strokeDasharray="14 28"
                    style={{
                      animation: `flowDash ${3.2 + i * 0.4}s linear infinite`,
                      willChange: 'stroke-dashoffset',
                    }}
                  />
                ))}

                {/* Render Wake Cones & Turbines with Sonar Pings */}
                {currentFarmTurbines.map((t, idx) => {
                  const lat = t.location?.lat || 52.404;
                  const lng = t.location?.lng || -0.938;
                  const cx = +(70 + (((lng - mapBounds.minLng) / mapBounds.lngSpan) * 700)).toFixed(1);
                  const cy = +(60 + ((1 - (lat - mapBounds.minLat) / mapBounds.latSpan) * 360)).toFixed(1);

                  const isSel = selected?.turbineId === t.turbineId;
                  const isHovered = hoveredTurbine?.turbineId === t.turbineId;
                  const hasCritYaw = t.status === 'CRITICAL_YAW_ERROR';
                  const isMonitoring = t.status === 'MONITORING';
                  const isUpstream = idx === 0 || t.turbineId.endsWith('1') || t.turbineId.endsWith('01');

                  // Wake cone angle with steering deflection
                  const steerOffset = isUpstream ? wakeSteeringAngle : 0;
                  const effectiveRad = ((activeWindAngle + steerOffset) * Math.PI) / 180;
                  const coneLength = 155;
                  const coneHalfWidth = 44;

                  const dirX = Math.sin(effectiveRad);
                  const dirY = -Math.cos(effectiveRad);
                  const perpX = -dirY;
                  const perpY = dirX;

                  const p1X = +(+cx + dirX * coneLength + perpX * coneHalfWidth).toFixed(1);
                  const p1Y = +(+cy + dirY * coneLength + perpY * coneHalfWidth).toFixed(1);
                  const p2X = +(+cx + dirX * coneLength - perpX * coneHalfWidth).toFixed(1);
                  const p2Y = +(+cy + dirY * coneLength - perpY * coneHalfWidth).toFixed(1);

                  const isDownstreamRecovered = !isUpstream && Math.abs(wakeSteeringAngle) >= 3;
                  const statusColor = isDownstreamRecovered
                    ? '#10B981'
                    : hasCritYaw
                    ? '#F43F5E'
                    : isMonitoring
                    ? '#FB923C'
                    : config.colors.primary;

                  return (
                    <g
                      key={t.turbineId}
                      className="cursor-pointer transition-all duration-300"
                      onClick={() => onSelectTurbine(t)}
                      onMouseEnter={() => setHoveredTurbine(t)}
                      onMouseLeave={() => setHoveredTurbine(null)}
                    >
                      {/* Dynamic Aerodynamic Wake Plume with Deflection Curve */}
                      <path
                        d={`M ${cx} ${cy} Q ${+cx + dirX * 75 + perpX * (steerOffset * 3.8)} ${+cy + dirY * 75 + perpY * (steerOffset * 3.8)} ${p1X} ${p1Y} L ${p2X} ${p2Y} Z`}
                        fill={
                          isUpstream && Math.abs(wakeSteeringAngle) > 0.5
                            ? 'url(#wakeSteeredGrad)'
                            : hasCritYaw
                            ? 'url(#wakeCriticalGrad)'
                            : 'url(#wakeHealthyGrad)'
                        }
                        stroke={
                          isUpstream && Math.abs(wakeSteeringAngle) > 0.5
                            ? config.colors.secondary
                            : hasCritYaw
                            ? '#F43F5E'
                            : config.colors.primary
                        }
                        strokeWidth="1.2"
                        strokeDasharray="4 4"
                        strokeOpacity="0.65"
                      />

                      {/* Direction Centerline of Wake Cone */}
                      <line
                        x1={cx}
                        y1={cy}
                        x2={(+cx + dirX * coneLength).toFixed(1)}
                        y2={(+cy + dirY * coneLength).toFixed(1)}
                        stroke={isUpstream ? config.colors.secondary : config.colors.primary}
                        strokeWidth="1"
                        strokeOpacity="0.35"
                        strokeDasharray="2 4"
                      />

                      {/* Power Recovered Floating Badge on Downstream Assets */}
                      {isDownstreamRecovered && (
                        <g transform={`translate(${cx}, ${cy - 26})`}>
                          <rect
                            x="-44"
                            y="-9"
                            width="88"
                            height="18"
                            rx="9"
                            fill="#064E3B"
                            stroke="#10B981"
                            strokeWidth="1.2"
                            className="animate-pulse"
                          />
                          <text
                            x="0"
                            y="3.5"
                            textAnchor="middle"
                            fill="#A7F3D0"
                            fontSize="8"
                            fontFamily="monospace"
                            fontWeight="bold"
                          >
                            +{wakeSteeringGainPct}% RECOVERED
                          </text>
                        </g>
                      )}

                      {/* Sonar Ping Ripple for Critical, Selected, or Recovered Node */}
                      {(hasCritYaw || isSel || isDownstreamRecovered) ? (
                        <circle
                          cx={cx}
                          cy={cy}
                          r="9"
                          fill="none"
                          stroke={statusColor}
                          strokeWidth={isSel ? 2 : 1.5}
                          opacity="0.85"
                        >
                          <animate
                            attributeName="r"
                            values="9;32"
                            dur={hasCritYaw ? '1.6s' : '2.6s'}
                            repeatCount="indefinite"
                          />
                          <animate
                            attributeName="opacity"
                            values="0.85;0"
                            dur={hasCritYaw ? '1.6s' : '2.6s'}
                            repeatCount="indefinite"
                          />
                        </circle>
                      ) : (
                        <circle
                          cx={cx}
                          cy={cy}
                          r="14"
                          fill="none"
                          stroke={statusColor}
                          strokeWidth="1"
                          strokeOpacity="0.22"
                        />
                      )}

                      {/* Outer Turbine Node Background */}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSel ? 13 : isHovered ? 12 : 10}
                        fill="#0A0D14"
                        stroke={statusColor}
                        strokeWidth={isSel ? 3 : 2}
                        className="transition-all duration-200"
                        style={{
                          filter: isSel || isDownstreamRecovered ? `drop-shadow(0 0 12px ${statusColor})` : undefined,
                        }}
                      />

                      {/* Inner Rotor Hub Circle */}
                      <circle
                        cx={cx}
                        cy={cy}
                        r="4.5"
                        fill={statusColor}
                      />

                      {/* Miniature Rotor Blades representation with smooth spinning */}
                      <g
                        transform={`translate(${cx}, ${cy})`}
                        style={{ transformOrigin: `${cx}px ${cy}px` }}
                      >
                        <line x1="0" y1="-8" x2="0" y2="8" stroke={statusColor} strokeWidth="1.5" strokeLinecap="round" />
                        <line x1="-7" y1="4" x2="7" y2="-4" stroke={statusColor} strokeWidth="1.5" strokeLinecap="round" />
                      </g>

                      {/* Turbine ID Text Label */}
                      <text
                        x={cx}
                        y={+cy + 24}
                        fill="#FFFFFF"
                        fontSize="11"
                        fontFamily="monospace"
                        fontWeight="bold"
                        textAnchor="middle"
                        className="pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                      >
                        {t.turbineId}
                      </text>

                      {/* Real-time kW Sub-label */}
                      <text
                        x={cx}
                        y={+cy + 36}
                        fill={statusColor}
                        fontSize="9"
                        fontFamily="monospace"
                        textAnchor="middle"
                        className="pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                      >
                        {isDownstreamRecovered
                          ? `${Math.round((t.currentMetrics?.actualPowerKW || 0) * (1 + wakeSteeringGainPct / 100))} kW`
                          : `${t.currentMetrics?.actualPowerKW || 0} kW`}
                      </text>

                      {/* Tactical HUD Aerospace Snap Brackets for Selected Asset */}
                      {isSel && (
                        <g className="pointer-events-none">
                          <path d={`M ${cx - 16} ${cy - 8} L ${cx - 16} ${cy - 16} L ${cx - 8} ${cy - 16}`} fill="none" stroke="#38BDF8" strokeWidth="1.5" />
                          <path d={`M ${cx + 8} ${cy - 16} L ${cx + 16} ${cy - 16} L ${cx + 16} ${cy - 8}`} fill="none" stroke="#38BDF8" strokeWidth="1.5" />
                          <path d={`M ${cx - 16} ${cy + 8} L ${cx - 16} ${cy + 16} L ${cx - 8} ${cy + 16}`} fill="none" stroke="#38BDF8" strokeWidth="1.5" />
                          <path d={`M ${cx + 8} ${cy + 16} L ${cx + 16} ${cy + 16} L ${cx + 16} ${cy + 8}`} fill="none" stroke="#38BDF8" strokeWidth="1.5" />
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Floating Legend Overlay */}
              <div className="absolute bottom-3 left-3 bg-black/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/10 text-[10px] font-mono text-slate-300 flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: config.colors.primary }}
                  />{' '}
                  Healthy
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> Monitoring
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-500" /> Critical Yaw Error
                </span>
                <span
                  className="flex items-center gap-1.5 font-bold"
                  style={{ color: config.colors.secondary }}
                >
                  <Wind size={11} /> Wake Steering Active
                </span>
              </div>
            </div>

            {/* Real-Time Selected Turbine Telemetry & Diagnostic Strip */}
            {selected && (
              <div className="mt-4 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          selected.status === 'CRITICAL_YAW_ERROR'
                            ? '#F43F5E'
                            : selected.status === 'MONITORING'
                            ? '#FBBF24'
                            : config.colors.primary,
                      }}
                    />
                    <span className="font-bold text-white text-sm">{selected.turbineId}</span>
                    <span className="text-[10px] text-slate-400">({selected.status})</span>
                  </div>

                  <div className="h-4 w-px bg-white/10 hidden sm:block" />

                  <div>
                    <span className="text-[10px] text-slate-400 block">Relative Yaw</span>
                    <span className="text-white font-bold">
                      {((selected.currentMetrics?.relativeYawOffset || 0) > 0 ? '+' : '') +
                        (selected.currentMetrics?.relativeYawOffset || 0).toFixed(1)}°
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 block">Power Output</span>
                    <span className="text-white font-bold">
                      {selected.currentMetrics?.actualPowerKW || 0} kW
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 block">Daily Bleed</span>
                    <span className="text-rose-400 font-bold">
                      ₹{(selected.currentMetrics?.dailyFinancialLossINR || Math.round((selected.currentMetrics?.dailyFinancialLossUSD || 0) * 83.33)).toLocaleString('en-IN')}/d
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectDiagnostics('6-Factor Multi-Physics')}
                  className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-[11px] font-bold text-white transition-all cursor-pointer flex items-center gap-1.5"
                  style={{ borderColor: `${config.colors.primary}50`, color: config.colors.primaryLight }}
                >
                  <span>Drill Down Diagnostics</span>
                  <span>→</span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Select any node on the topology map to isolate diagnostics</span>
            <span
              className="font-bold"
              style={{ color: config.colors.primaryLight }}
            >
              Selected: {selected?.turbineId || 'KT04'}
            </span>
          </div>
        </div>

        {/* Priority Triage Queue & Wake Steering Simulator (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Active Wake Steering Simulator Card with 3D Gyro Tilt */}
          <TiltCard
            maxTilt={5}
            glareOpacity={0.1}
            className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl transition-colors duration-300"
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className="text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 font-bold"
                style={{ color: config.colors.primaryLight }}
              >
                <Wind size={14} style={{ color: config.colors.primary }} /> Active Wake Steering Simulator
              </span>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-mono border"
                style={{
                  color: config.colors.primaryLight,
                  borderColor: `${config.colors.primary}40`,
                  backgroundColor: `${config.colors.primary}15`,
                }}
              >
                Jensen Model
              </span>
            </div>
            <h3 className="text-lg font-bold text-white mb-1">
              Upstream Rotor Yaw Deflection
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed font-light">
              Intentionally offset upstream nacelle heading to steer turbulent wake cones away from downstream rotors, recovering net farm generation.
            </p>

            <div className="space-y-4 rounded-2xl bg-black/40 p-4 border border-white/5 font-mono text-xs">
              <div>
                <div className="flex justify-between text-slate-300 mb-1.5">
                  <span>Upstream Steering Bias:</span>
                  <span
                    className="font-bold text-sm"
                    style={{ color: config.colors.primaryLight }}
                  >
                    {wakeSteeringAngle > 0 ? `+${wakeSteeringAngle}` : wakeSteeringAngle}°
                  </span>
                </div>
                <input
                  type="range"
                  min="-15"
                  max="15"
                  step="0.5"
                  value={wakeSteeringAngle}
                  onChange={(e) => setWakeSteeringAngle(+e.target.value)}
                  className="w-full cursor-pointer"
                  style={{ accentColor: config.colors.primary }}
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                  <span>-15° Port</span>
                  <span>0° Neutral</span>
                  <span>+15° Starboard</span>
                </div>
              </div>

              {/* Quick Presets with Animated layoutId Pill */}
              <div className="relative flex items-center gap-2 pt-1 p-1 rounded-xl bg-black/50 border border-white/10">
                <button
                  type="button"
                  onClick={() => setWakeSteeringAngle(6.0)}
                  className="relative flex-1 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer z-10 text-center"
                  style={{
                    color: wakeSteeringAngle === 6.0 ? config.colors.buttonText : '#94A3B8',
                  }}
                >
                  {wakeSteeringAngle === 6.0 && (
                    <motion.div
                      layoutId="wakePresetPill"
                      className="absolute inset-0 rounded-lg"
                      style={{
                        background: config.colors.buttonBg,
                        boxShadow: config.colors.buttonGlow,
                      }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">AI Optimal (+6.0°)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWakeSteeringAngle(0.0)}
                  className="relative flex-1 py-1.5 rounded-lg text-[11px] font-mono transition-all cursor-pointer z-10 text-center"
                  style={{
                    color: wakeSteeringAngle === 0.0 ? '#FFFFFF' : '#64748B',
                  }}
                >
                  {wakeSteeringAngle === 0.0 && (
                    <motion.div
                      layoutId="wakePresetPill"
                      className="absolute inset-0 rounded-lg bg-white/20 border border-white/30"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">Reset (0.0°)</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                  <span className="text-[10px] text-slate-400 block">Baseline Farm Output</span>
                  <span className="text-base font-bold text-white mt-0.5 block flex items-center">
                    <RollingOdometer value={totalFarmMW} suffix=" MW" />
                  </span>
                </div>
                <div
                  className="p-3 rounded-xl border"
                  style={{
                    backgroundColor: `${config.colors.primary}12`,
                    borderColor: `${config.colors.primary}35`,
                  }}
                >
                  <span
                    className="text-[10px] block font-bold"
                    style={{ color: config.colors.primaryLight }}
                  >
                    Wake-Steered Output
                  </span>
                  <span
                    className="text-base font-bold mt-0.5 block flex items-center"
                    style={{ color: config.colors.primaryLight }}
                  >
                    <RollingOdometer value={optimizedFarmMW} suffix=" MW" />
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center text-xs pt-1 border-t border-white/10">
                <span className="text-slate-300">Net Farm Generation Gain:</span>
                <span
                  className="font-bold text-sm flex items-center"
                  style={{ color: config.colors.primaryLight }}
                >
                  +<RollingOdometer value={wakeSteeringGainPct} suffix="% Net Power" />
                </span>
              </div>
            </div>
          </TiltCard>

          {/* Priority Triage Queue */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl">
            <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-rose-400 flex items-center gap-1.5 font-bold">
                <Gauge size={14} /> Priority Triage Queue
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Ranked by Loss &amp; Stress
              </span>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {priorityQueue.map((t, idx) => {
                const isSel = selected?.turbineId === t.turbineId;
                const m = t.currentMetrics;
                const lossINR = m?.dailyFinancialLossINR || (m?.dailyFinancialLossUSD || 0) * 84;
                const stress = m?.mechanicalStressScore || 0;
                const offset = m?.relativeYawOffset || 0;
                const isCrit = t.status === 'CRITICAL_YAW_ERROR';

                return (
                  <div
                    key={t.turbineId}
                    onClick={() => onSelectTurbine(t)}
                    className={`relative p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between overflow-hidden ${
                      isSel
                        ? 'border shadow-md'
                        : 'bg-black/30 hover:bg-white/5 border-white/5'
                    }`}
                    style={
                      isSel
                        ? {
                            backgroundColor: `${config.colors.primary}18`,
                            borderColor: `${config.colors.primary}55`,
                            boxShadow: `0 0 15px ${config.colors.primary}25`,
                          }
                        : undefined
                    }
                  >
                    {/* Circuit Laser Border Tracer for Critical Yaw Error Turbines */}
                    {isCrit && <ConicBorderBeam color="#F43F5E" size={35} duration={3.5} />}

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-slate-400">#{idx + 1}</span>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-2">
                          <span>{t.turbineId}</span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-mono ${
                              t.status === 'CRITICAL_YAW_ERROR'
                                ? 'bg-rose-500/20 text-rose-400'
                                : t.status === 'MONITORING'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-400'
                            }`}
                          >
                            {t.status === 'CRITICAL_YAW_ERROR' ? 'CRITICAL' : t.status}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          Offset: <span className="text-white font-semibold">{offset > 0 ? `+${offset}` : offset}°</span> | Stress: {stress}/100
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-rose-400 block flex items-center justify-end">
                        <RollingOdometer value={Math.round(lossINR)} prefix="₹" suffix="/d" />
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTurbine(t);
                          onInspectDiagnostics('6-Factor Multi-Physics');
                        }}
                        className="text-[10px] font-mono hover:underline mt-0.5 cursor-pointer font-bold"
                        style={{ color: config.colors.primaryLight }}
                      >
                        Drill Down →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}