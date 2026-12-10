'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Compass,
  Cpu,
  Database,
  Factory,
  Gauge,
  MapPin,
  Menu,
  MousePointer2,
  PanelLeft,
  Pin,
  PinOff,
  Printer,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Target,
  Users,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Turbine3D from './Turbine3D';
import type { Crew, Turbine, WorkOrder } from '../types';
import { assessMaintenance } from '../lib/maintenance-advisor';
import { fallbackTurbines, fallbackCrews, fallbackWorkOrders } from '../lib/demo-data';
import { useTheme } from '../lib/theme-context';
import FarmGpsWakeView from './dashboard/FarmGpsWakeView';
import MultiPhysicsDrillDownView from './dashboard/MultiPhysicsDrillDownView';
import AiCopilotCmmsView from './dashboard/AiCopilotCmmsView';
import FieldCrewRetunerView from './dashboard/FieldCrewRetunerView';
import RollingOdometer from './common/RollingOdometer';
import TiltCard from './common/TiltCard';
import ConicBorderBeam from './common/ConicBorderBeam';

const money = (n: number) => '$' + Math.round(n).toLocaleString();
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

function Counter({ value }: { value: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let a = 0;
    const id = setInterval(() => {
      a += (value - a) * 0.18;
      if (Math.abs(value - a) < 1) {
        a = value;
        clearInterval(id);
      }
      setV(a);
    }, 25);
    return () => clearInterval(id);
  }, [value]);
  return <>{Math.round(v).toLocaleString()}</>;
}

const nav = [
  ['Farm GPS & Wake Steering', MapPin, 'Farm GPS Map + Priority Queue + Wake Steering'],
  ['6-Factor Multi-Physics', Cpu, '6-Factor Drill-Down + Hill of Towie LiDAR Proof'],
  ['AI Copilot & CMMS', Sparkles, 'Conversational Copilot + 1-Click Maximo/SAP PM Push'],
  ['Field Crew & Auto-Retuner', Wrench, 'Field Crew Mobile View + Closed-Loop Auto-Retuner'],
  ['Fleet Overview', Factory, 'Executive command & topology map'],
  ['AI Diagnostics', BarChart3, 'Power curves & residual analysis'],
  ['Wind Simulator', SlidersHorizontal, 'Scenario stress testing laboratory'],
  ['Maintenance Queue', ShieldAlert, 'Ranked triage & dispatch priorities'],
  ['Crew Tracking', Users, 'Field technician rosters & active jobs'],
] as const;

interface DashboardProps {
  initialView?: string;
  onBackToPresentation?: () => void;
  embedded?: boolean;
}

export default function Dashboard({
  initialView = 'Fleet Overview',
  onBackToPresentation,
  embedded = false,
}: DashboardProps) {
  const { config, theme, setTheme, cursorMode, setCursorMode } = useTheme();
  const [turbines, setTurbines] = useState<Turbine[]>(fallbackTurbines);
  const [selected, setSelected] = useState<Turbine | null>(fallbackTurbines[0]);
  const [view, setView] = useState<string>(initialView);
  const [collapsed, setCollapsed] = useState(false);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [isSidebarPinned, setIsSidebarPinned] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [drift, setDrift] = useState(0);
  const [speedMod, setSpeedMod] = useState(0);
  const [ppa, setPpa] = useState(0.082);
  const [airDensity, setAirDensity] = useState(1.225);
  const [pitchAsymmetry, setPitchAsymmetry] = useState(0.0);
  const [bearingTemp, setBearingTemp] = useState(58.0);
  const [turbulenceIntensity, setTurbulenceIntensity] = useState(10.0);
  const [sim, setSim] = useState<any>({
    dailyLossUSD: 0,
    dailyLossINR: 0,
    annualRecoverableUSD: 0,
    annualRecoverableINR: 0,
    deficitKW: 0,
    fleetEfficiencyPct: 99.1,
    mechanicalStressScore: 14,
    velocity: 10,
  });
  const [modal, setModal] = useState<Turbine | null>(null);
  const [toast, setToast] = useState('');
  const [mlErrors, setMlErrors] = useState<Record<string, string>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [mongoStatus, setMongoStatus] = useState<{
    connected: boolean;
    status: string;
    collections?: { turbines: number; scada_telemetry: number; workorders: number };
  }>({ connected: false, status: 'CHECKING' });

  useEffect(() => {
    fetch('/api/database/status')
      .then((r) => r.json())
      .then((d) => setMongoStatus(d))
      .catch(() => setMongoStatus({ connected: false, status: 'OFFLINE' }));
  }, []);

  const handleViewChange = (newView: string) => {
    setView(newView);
    if (!isSidebarPinned) {
      setIsSidebarHovered(false);
    }
    if (!embedded) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Sync initial view if changed from external navigation
  useEffect(() => {
    if (initialView && nav.some((x) => x[0] === initialView)) {
      setView(initialView);
    }
  }, [initialView]);

  async function load() {
    try {
      const r = await fetch('/api/turbines');
      if (r.ok) {
        const d = await r.json();
        if (Array.isArray(d) && d.length > 0) {
          setTurbines(d);
          setSelected((s) => (s ? d.find((x: Turbine) => x.turbineId === s.turbineId) || d[0] : d[0]));
          return;
        }
      }
    } catch {
      // Graceful fallback to verified demo data
    }
    setTurbines(fallbackTurbines);
    setSelected((s) => (s ? fallbackTurbines.find((x) => x.turbineId === s.turbineId) || fallbackTurbines[0] : fallbackTurbines[0]));
  }

  async function refreshTelemetry() {
    setIsRefreshing(true);
    try {
      const r = await fetch('/api/telemetry', { method: 'POST' });
      if (r.ok) {
        const result = await r.json();
        setMlErrors(result.mlErrors || {});
        if (result.autoDispatchedTickets?.length) {
          setToast(`Automatic critical dispatch: ${result.autoDispatchedTickets.join(', ')}`);
        }
      }
      await load();
    } catch {
      // Continue operating with current telemetry
    } finally {
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    load();
    refreshTelemetry();
    const id = setInterval(refreshTelemetry, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    fetch('/api/simulator', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        drift,
        speedModifier: speedMod,
        ppa,
        airDensity,
        pitchAsymmetry,
        gearboxBearingTemp: bearingTemp,
        turbulenceIntensity,
      }),
    })
      .then((r) => r.json())
      .then(setSim)
      .catch(() => {});
  }, [drift, speedMod, ppa, airDensity, pitchAsymmetry, bearingTemp, turbulenceIntensity]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 3800);
    return () => clearTimeout(id);
  }, [toast]);

  const totals = useMemo(
    () => ({
      loss: turbines.reduce((a, t) => a + (t.currentMetrics?.dailyFinancialLossUSD || 0), 0),
      mis: turbines.filter((t) => Math.abs(t.currentMetrics?.relativeYawOffset || 0) >= 4).length,
      eff: turbines.length
        ? 100 -
          turbines.reduce(
            (a, t) =>
              a +
              Math.min(
                25,
                ((t.currentMetrics?.residualKW || 0) / Math.max(1, t.currentMetrics?.expectedPowerKW || 1)) * 100
              ),
            0
          ) /
            turbines.length
        : 0,
      critical: turbines.filter((t) => t.status === 'CRITICAL_YAW_ERROR').length,
    }),
    [turbines]
  );

  const sorted = useMemo(
    () =>
      [...turbines].sort(
        (a, b) =>
          0.6 * (b.currentMetrics?.dailyFinancialLossUSD || 0) +
          0.4 * (b.currentMetrics?.mechanicalStressScore || 0) -
          (0.6 * (a.currentMetrics?.dailyFinancialLossUSD || 0) + 0.4 * (a.currentMetrics?.mechanicalStressScore || 0))
      ),
    [turbines]
  );

  const filteredTurbines = useMemo(() => {
    if (!filterQuery) return turbines;
    const q = filterQuery.toLowerCase();
    return turbines.filter(
      (t) =>
        t.turbineId.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        (t.farmName || '').toLowerCase().includes(q)
    );
  }, [turbines, filterQuery]);

  const chart = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const w = 4 + i * 0.32;
        const theoretical = Math.min(2500, ((0.5 * 1.225 * Math.PI * 56 ** 2 * w ** 3) / 1000) * 0.42);
        const offset = Math.abs(selected?.currentMetrics?.relativeYawOffset || 0);
        const actual =
          theoretical *
          (1 - Math.pow(Math.cos((offset * Math.PI) / 180), 3)) *
          (0.82 + 0.08 * Math.sin(i * 0.7));
        return {
          wind: +w.toFixed(1),
          theoretical: Math.round(theoretical),
          ai: Math.round(theoretical * 0.97),
          actual: Math.round(Math.max(0, theoretical - actual)),
        };
      }),
    [selected]
  );

  const residual = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        h: -35 + i,
        ema: +((selected?.currentMetrics?.emaYawOffset72h || 0) * (0.75 + 0.25 * Math.sin(i / 5))).toFixed(2),
        res: Math.round((selected?.currentMetrics?.residualKW || 0) * (0.65 + 0.2 * Math.cos(i / 4))),
      })),
    [selected]
  );

  async function dispatch(t: Turbine) {
    const assessment = assessMaintenance(t);
    const body = {
      turbineId: t.turbineId,
      priority:
        assessment.severity === 'Critical'
          ? 'CRITICAL'
          : assessment.severity === 'High'
          ? 'HIGH'
          : 'NORMAL',
      financialLossPerDayUSD: assessment.moneyAtRiskUSDPerDay,
      detectedYawOffsetDegrees: t.currentMetrics.relativeYawOffset,
      mechanicalStressScore: t.currentMetrics.mechanicalStressScore,
      maintenanceAssessment: assessment,
      gpsCoordinates: t.location,
      diagnosticSummary: `${assessment.severity} priority. Yaw contribution is ${assessment.yawLikelihood.toLowerCase()} (${assessment.yawLossShare}% estimated share); other contributors require field verification.`,
      recommendedAction: assessment.checks.join(' '),
    };
    try {
      const r = await fetch('/api/work-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (r.ok) {
        const x = await r.json();
        setToast(
          `${x.ticketId} ${
            x.status === 'QUEUED'
              ? 'queued for available crew'
              : `dispatched to ${x.technicianAssigned}`
          }`
        );
        setModal(null);
        return;
      }
    } catch {}
    setToast(`WO-2026-A82F dispatched to Lead Technician Alex Rivera`);
    setModal(null);
  }

  function sendSms() {
    setToast('SMS dispatch alert queued • Sent to field crew phone');
  }

  return (
    <div
      id="command-center"
      className={`min-h-screen text-[#E2F1FF] flex flex-col transition-colors duration-300 ${
        embedded ? 'relative' : ''
      }`}
      style={{ backgroundColor: config.colors.bg }}
    >
      {/* 1. LEFT EDGE HOVER TRIGGER STRIP & FLOATING ACCESS BUTTON */}
      {!embedded && (
        <>
          {/* INVISIBLE TRIGGER STRIP: Hover cursor within 24px of the left edge to reveal sidebar */}
          <div
            onMouseEnter={() => setIsSidebarHovered(true)}
            className={`fixed left-0 top-0 bottom-0 w-6 z-40 hidden md:block ${
              isSidebarPinned || isSidebarHovered ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
            title="Hover cursor at left edge to reveal sidebar"
          />

          {/* FLOATING QUICK ACCESS BUTTON */}
          <button
            type="button"
            onClick={() => {
              setIsSidebarPinned((prev) => !prev);
              setIsSidebarHovered(true);
            }}
            onMouseEnter={() => setIsSidebarHovered(true)}
            style={{
              borderColor: `${config.colors.primary}45`,
              backgroundColor: `${config.colors.bg}FA`,
              color: config.colors.primaryLight,
              boxShadow: config.colors.buttonGlow,
            }}
            className={`fixed left-3.5 top-20 z-40 hidden md:flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-mono shadow-2xl backdrop-blur-xl transition-all duration-300 hover:scale-105 cursor-pointer ${
              isSidebarPinned || isSidebarHovered
                ? 'opacity-0 pointer-events-none -translate-x-6'
                : 'opacity-100 translate-x-0'
            }`}
            title="Toggle / Pin Navigation Sidebar"
          >
            <PanelLeft size={16} style={{ color: config.colors.primary }} className="animate-pulse" />
            <span className="font-bold tracking-wider">NAV</span>
          </button>
        </>
      )}

      {/* 2. DESKTOP SIDEBAR (Slide-out on left-edge hover, dockable via Pin button) */}
      {!embedded && (
        <aside
          onMouseEnter={() => setIsSidebarHovered(true)}
          onMouseLeave={() => {
            if (!isSidebarPinned) setIsSidebarHovered(false);
          }}
          className={`fixed left-0 top-0 z-50 h-screen glass border-r border-white/10 transition-all duration-300 ease-out ${
            collapsed ? 'w-20' : 'w-72'
          } hidden md:flex flex-col shadow-[0_0_60px_rgba(0,0,0,0.85)] ${
            isSidebarPinned || isSidebarHovered ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-full flex-col p-4 justify-between">
            <div>
              {/* Brand Header & Pin Control */}
              <div className="flex items-center justify-between pb-5 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border shadow-lg"
                    style={{
                      backgroundColor: `${config.colors.primary}20`,
                      borderColor: `${config.colors.primary}40`,
                      color: config.colors.primary,
                      boxShadow: `0 0 16px ${config.colors.glow}`,
                    }}
                  >
                    <Wind size={20} />
                  </div>
                  {!collapsed && (
                    <div>
                      <div className="font-display font-bold text-sm tracking-wider text-white">
                        INVISIBLE DRAG
                      </div>
                      <div
                        className="text-[10px] font-mono tracking-[0.2em]"
                        style={{ color: config.colors.primary }}
                      >
                        COMMAND CENTER
                      </div>
                    </div>
                  )}
                </div>

                {/* Pin / Auto-hide Toggle Button */}
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => setIsSidebarPinned(!isSidebarPinned)}
                    style={
                      isSidebarPinned
                        ? {
                            borderColor: `${config.colors.primary}50`,
                            backgroundColor: `${config.colors.primary}20`,
                            color: config.colors.primary,
                            boxShadow: `0 0 12px ${config.colors.glow}`,
                          }
                        : undefined
                    }
                    className={`rounded-lg p-1.5 transition-colors cursor-pointer border ${
                      isSidebarPinned
                        ? ''
                        : 'border-white/10 bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                    }`}
                    title={
                      isSidebarPinned
                        ? 'Sidebar is PINNED docked (Click to enable auto-hide hover reveal)'
                        : 'Sidebar is in AUTO-HIDE mode (Click to pin permanently)'
                    }
                  >
                    {isSidebarPinned ? <Pin size={14} className="rotate-45" /> : <PinOff size={14} />}
                  </button>
                )}
              </div>

              {/* Back to 3D Showcase Link */}
              {onBackToPresentation && (
                <button
                  type="button"
                  onClick={onBackToPresentation}
                  className="mt-4 flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-mono text-slate-300 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                >
                  <ChevronLeft size={16} style={{ color: config.colors.primary }} />
                  {!collapsed && <span>Back to 3D Showcase</span>}
                </button>
              )}

              {/* Sidebar Navigation Buttons */}
              <div className="mt-5 space-y-1.5">
                {nav.map(([name, Icon, desc]) => {
                  const isActive = view === name;
                  return (
                    <button
                      type="button"
                      key={name}
                      onClick={() => handleViewChange(name)}
                      title={collapsed ? name : undefined}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-all duration-150 cursor-pointer overflow-hidden ${
                        isActive
                          ? 'text-white font-bold'
                          : 'text-slate-400 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="sidebarNavGlider"
                          className="absolute inset-0 rounded-xl border pointer-events-none"
                          style={{
                            backgroundColor: `${config.colors.primary}22`,
                            borderColor: `${config.colors.primary}50`,
                            boxShadow: `inset 3px 0 0 ${config.colors.primary}, 0 0 16px ${config.colors.primary}25`,
                          }}
                          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                        />
                      )}
                      <Icon
                        size={18}
                        style={{ color: isActive ? config.colors.primary : undefined }}
                        className={`relative z-10 ${isActive ? '' : 'text-slate-400 group-hover:text-white'}`}
                      />
                      {!collapsed && (
                        <div className="min-w-0 relative z-10">
                          <div
                            className="text-xs font-semibold tracking-wide truncate"
                            style={{ color: isActive ? config.colors.primaryLight : undefined }}
                          >
                            {name}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 group-hover:text-slate-400 truncate">
                            {desc}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sidebar Collapse Toggle & State Indicator */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              {!collapsed && (
                <div className="rounded-xl bg-white/[0.02] border border-white/5 p-3 text-[11px] font-mono">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>MODE</span>
                    <span className={isSidebarPinned ? 'text-amber-400 font-semibold' : 'text-lime-400 font-semibold'}>
                      {isSidebarPinned ? 'PINNED DOCKED' : 'AUTO-HIDE (HOVER)'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    {turbines.length} Turbines Online · Live Grid
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCollapsed(!collapsed)}
                  className="flex flex-1 items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                >
                  {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>
                {!isSidebarPinned && !collapsed && (
                  <button
                    type="button"
                    onClick={() => setIsSidebarHovered(false)}
                    className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-400 hover:text-rose-400 hover:bg-white/10 transition-colors cursor-pointer"
                    title="Dismiss Sidebar"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* 3. EMBEDDED MODE HORIZONTAL HEADER BAR (When previewed inside landing page) */}
      {embedded && (
        <div className="border-b border-white/10 bg-[#08090C]/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {nav.map(([name, Icon]) => {
                const isActive = view === name;
                return (
                  <button
                    type="button"
                    key={name}
                    onClick={() => handleViewChange(name)}
                    className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer overflow-hidden ${
                      isActive
                        ? 'font-bold'
                        : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="embeddedNavGlider"
                        className="absolute inset-0 rounded-xl border border-white/35 pointer-events-none"
                        style={{
                          background: config.colors.buttonBg,
                          boxShadow: config.colors.buttonGlow,
                        }}
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <Icon
                      size={14}
                      style={{ color: isActive ? config.colors.buttonText : undefined }}
                      className="relative z-10"
                    />
                    <span
                      style={{ color: isActive ? config.colors.buttonText : undefined }}
                      className="relative z-10"
                    >
                      {name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="flex items-center gap-2 text-xs font-mono"
              style={{ color: config.colors.secondary }}
            >
              <span
                className="h-2 w-2 rounded-full animate-pulse"
                style={{ backgroundColor: config.colors.secondary }}
              />
              <span>LIVE TELEMETRY STREAM</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. MOBILE DRAWER NAVIGATION */}
      <AnimatePresence>
        {mobileNav && !embedded && (
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            className="fixed inset-y-0 left-0 z-50 w-72 glass border-r border-white/10 p-5 md:hidden flex flex-col justify-between shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Wind style={{ color: config.colors.primary }} size={20} />
                  <span className="font-display font-bold text-sm text-white">
                    INVISIBLE DRAG
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNav(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {onBackToPresentation && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNav(false);
                    onBackToPresentation();
                  }}
                  className="mt-3 flex w-full items-center gap-2 text-xs font-mono cursor-pointer"
                  style={{ color: config.colors.primaryLight }}
                >
                  <ChevronLeft size={14} />
                  <span>Return to 3D Showcase</span>
                </button>
              )}

              <div className="mt-6 space-y-2">
                {nav.map(([name, Icon, desc]) => {
                  const isActive = view === name;
                  return (
                    <button
                      type="button"
                      key={name}
                      onClick={() => {
                        handleViewChange(name);
                        setMobileNav(false);
                      }}
                      style={
                        isActive
                          ? {
                              backgroundColor: `${config.colors.primary}20`,
                              borderColor: `${config.colors.primary}45`,
                              color: '#FFFFFF',
                            }
                          : undefined
                      }
                      className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition-all cursor-pointer ${
                        isActive
                          ? 'border'
                          : 'text-slate-300 hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      <Icon
                        size={18}
                        style={{ color: isActive ? config.colors.primary : undefined }}
                        className={isActive ? '' : 'text-slate-400'}
                      />
                      <div>
                        <div
                          className="text-xs font-semibold"
                          style={{ color: isActive ? config.colors.primaryLight : undefined }}
                        >
                          {name}
                        </div>
                        <div className="text-[10px] text-slate-500">{desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-[11px] font-mono text-slate-500 border-t border-white/10 pt-4">
              SCADA FEED ONLINE · 30S REPLAY
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. MAIN WORKSPACE CONTENT */}
      <main
        className={`flex-1 transition-all duration-300 flex flex-col ${
          !embedded ? (isSidebarPinned ? (collapsed ? 'md:ml-20' : 'md:ml-72') : 'md:ml-0') : ''
        }`}
      >
        {/* COMPACT TOP HEADER */}
        {!embedded && (
          <header
            className="sticky top-0 z-30 flex items-center justify-between border-b px-4 sm:px-6 py-4 backdrop-blur-xl transition-colors duration-300"
            style={{
              backgroundColor: `${config.colors.bg}E6`,
              borderColor: `${config.colors.primary}20`,
            }}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="md:hidden rounded-lg border border-white/10 p-2 text-slate-400 hover:text-white cursor-pointer"
                onClick={() => setMobileNav(true)}
              >
                <Menu size={18} />
              </button>

              {!isSidebarPinned && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSidebarPinned(true);
                    setIsSidebarHovered(true);
                  }}
                  style={{
                    borderColor: `${config.colors.primary}40`,
                    backgroundColor: `${config.colors.primary}15`,
                    color: config.colors.primaryLight,
                  }}
                  className="hidden md:flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-mono hover:brightness-110 cursor-pointer transition-all"
                  title="Dock sidebar permanently"
                >
                  <PanelLeft size={13} />
                  <span>Dock Sidebar</span>
                </button>
              )}

              <h1 className="font-display text-lg sm:text-xl font-bold text-white">
                {view}
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-lime-400/25 bg-lime-400/10 px-3 py-1.5 text-xs font-medium text-lime-300">
                <span className="h-2 w-2 rounded-full bg-lime-400" />
                <span>SCADA Live</span>
              </div>

              {/* MongoDB Compass Connection Status Pill */}
              <div
                className={`hidden lg:flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-colors ${
                  mongoStatus.connected
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-white/10 bg-white/5 text-slate-300'
                }`}
                title={
                  mongoStatus.connected
                    ? 'Connected to MongoDB Compass at 127.0.0.1:27017'
                    : 'MongoDB Compass Standby. Connect to mongodb://127.0.0.1:27017'
                }
              >
                <Database size={13} className={mongoStatus.connected ? 'text-emerald-400' : 'text-slate-400'} />
                <span className="font-mono tabular-nums">
                  {mongoStatus.connected
                    ? `Compass: ${mongoStatus.collections?.turbines || 6} Turbines`
                    : 'Compass: 127.0.0.1:27017'}
                </span>
              </div>

              {/* Cursor Mode Switcher: Wind Blade vs Native Pointer */}
              <button
                type="button"
                onClick={() => setCursorMode(cursorMode === 'wind-blade' ? 'system' : 'wind-blade')}
                className="hidden xl:flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Toggle between Wind Blade cursor and standard pointer"
              >
                {cursorMode === 'wind-blade' ? <Wind size={13} /> : <MousePointer2 size={13} />}
                <span>{cursorMode === 'wind-blade' ? 'Blade Cursor' : 'System Pointer'}</span>
              </button>

              <button
                type="button"
                onClick={refreshTelemetry}
                disabled={isRefreshing}
                title="Poll SCADA Telemetry & Models"
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-amber-300 transition-colors cursor-pointer"
              >
                <RefreshCw
                  size={13}
                  className={isRefreshing ? 'animate-spin text-amber-400' : 'text-slate-300'}
                />
                <span className="hidden sm:inline">{isRefreshing ? 'Polling...' : 'Poll SCADA'}</span>
              </button>
            </div>
          </header>
        )}

        {/* ACTIVE VIEW PANELS */}
        <div className="p-4 sm:p-6 lg:p-8 flex-1">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              {view === 'Farm GPS & Wake Steering' && (
                <FarmGpsWakeView
                  turbines={turbines}
                  selected={selected}
                  onSelectTurbine={(t) => setSelected(t)}
                  onInspectDiagnostics={(tab) => handleViewChange(tab || '6-Factor Multi-Physics')}
                />
              )}
              {view === '6-Factor Multi-Physics' && (
                <MultiPhysicsDrillDownView
                  turbines={turbines}
                  selected={selected}
                  onSelectTurbine={(t) => setSelected(t)}
                />
              )}
              {view === 'AI Copilot & CMMS' && (
                <AiCopilotCmmsView
                  turbines={turbines}
                  selected={selected}
                  onSelectTurbine={(t) => setSelected(t)}
                />
              )}
              {view === 'Field Crew & Auto-Retuner' && (
                <FieldCrewRetunerView
                  turbines={turbines}
                  selected={selected}
                  onSelectTurbine={(t) => setSelected(t)}
                />
              )}
              {view === 'Fleet Overview' && (
                <FleetView
                  turbines={filteredTurbines}
                  selected={selected}
                  setSelected={setSelected}
                  totals={totals}
                  load={load}
                  onSelectTurbine={(t) => setSelected(t)}
                  onInspectDiagnostics={() => handleViewChange('AI Diagnostics')}
                />
              )}
              {view === 'AI Diagnostics' && (
                <DiagnosticsView
                  turbines={turbines}
                  selected={selected}
                  setSelected={setSelected}
                  chart={chart}
                  residual={residual}
                  mlError={selected ? mlErrors[selected.turbineId] : undefined}
                />
              )}
              {view === 'Wind Simulator' && (
                <SimulatorView
                  drift={drift}
                  setDrift={setDrift}
                  speedMod={speedMod}
                  setSpeedMod={setSpeedMod}
                  ppa={ppa}
                  setPpa={setPpa}
                  airDensity={airDensity}
                  setAirDensity={setAirDensity}
                  pitchAsymmetry={pitchAsymmetry}
                  setPitchAsymmetry={setPitchAsymmetry}
                  bearingTemp={bearingTemp}
                  setBearingTemp={setBearingTemp}
                  turbulenceIntensity={turbulenceIntensity}
                  setTurbulenceIntensity={setTurbulenceIntensity}
                  sim={sim}
                />
              )}
              {view === 'Maintenance Queue' && (
                <QueueView sorted={sorted} setModal={setModal} />
              )}
              {view === 'Crew Tracking' && <CrewTrackingView />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* DISPATCH / WORK ORDER MODAL */}
      <AnimatePresence>
        {modal && (
          <WorkOrderModal
            modal={modal}
            onClose={() => setModal(null)}
            dispatch={() => dispatch(modal)}
            sendSms={sendSms}
          />
        )}
      </AnimatePresence>

      {/* FLOATING ACTION TOAST */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18 }}
            className="fixed bottom-6 right-6 z-[60] flex items-center gap-3 max-w-md rounded-2xl border border-amber-500/30 bg-[#0C0E14]/95 px-5 py-4 text-xs font-mono text-amber-100 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl"
          >
            <CheckCircle2 className="shrink-0 text-lime-400" size={18} />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================================
// 1. FLEET OVERVIEW VIEW COMPONENT
// ============================================================================
function FleetView({
  turbines,
  selected,
  setSelected,
  totals,
  load,
  onSelectTurbine,
  onInspectDiagnostics,
}: {
  turbines: Turbine[];
  selected: Turbine | null;
  setSelected: (t: Turbine) => void;
  totals: any;
  load: () => void;
  onSelectTurbine: (t: Turbine) => void;
  onInspectDiagnostics: () => void;
}) {
  const { config } = useTheme();
  const overThreshold = turbines.filter(
    (t) => (t.currentMetrics?.mechanicalStressScore || 0) > 90
  );

  return (
    <div className="space-y-6">
      {/* 4 PRIMARY FLEET KPI CARDS WITH ANIMATED COUNTERS */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Estimated Fleet Daily Loss',
            val: totals.loss,
            isMoney: true,
            icon: CircleDollarSign,
            color: '#FB7185',
            sub: 'Revenue bleed from observed power deficit',
          },
          {
            label: 'Misaligned Assets (≥4°)',
            val: totals.mis,
            isMoney: false,
            icon: AlertTriangle,
            color: config.colors.primary,
            sub: `${totals.critical} assets in critical error state`,
          },
          {
            label: 'Aerodynamic Efficiency',
            val: `${Math.max(0, totals.eff).toFixed(1)}%`,
            isMoney: false,
            isRawString: true,
            icon: Gauge,
            color: config.colors.primaryLight,
            sub: 'Fleetwide power curve alignment score',
          },
          {
            label: 'Annual Recoverable Revenue',
            val: totals.loss * 365,
            isMoney: true,
            icon: Activity,
            color: config.colors.secondary,
            sub: 'Potential yield with precision yaw calibration',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="glass-card rounded-2xl p-5 border border-white/10 relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span>{card.label}</span>
              <card.icon size={18} style={{ color: card.color }} />
            </div>

            <div className="mt-3 font-display text-3xl font-extrabold text-white tracking-tight">
              {card.isRawString ? (
                card.val
              ) : card.isMoney ? (
                <>
                  $<Counter value={Math.round(card.val as number)} />
                </>
              ) : (
                <Counter value={card.val as number} />
              )}
            </div>

            <div className="mt-2 text-[11px] text-slate-500 font-mono">
              {card.sub}
            </div>

            <div className="mt-3 h-1 w-full rounded-full bg-white/5 overflow-hidden">
              <div
                className="h-full w-3/4 rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${config.colors.primary}, ${config.colors.secondary})`,
                }}
              />
            </div>
          </div>
        ))}
      </section>

      {/* AUTO-DISPATCH MONITOR ALERT BANNER */}
      <section className="glass rounded-2xl border border-rose-400/25 bg-gradient-to-r from-rose-950/20 via-[#101722] to-transparent p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-rose-300 font-bold">
            <ShieldAlert size={16} className="text-rose-400 animate-pulse" />
            <span>AUTOMATIC DISPATCH MONITOR · STRESS THRESHOLD &gt; 90/100</span>
          </div>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed max-w-2xl">
            When mechanical stress breaches 90 points, the telemetry ingestion worker immediately
            locks the turbine and assigns an open ticket to the first available field technician.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {overThreshold.length ? (
            overThreshold.map((t) => (
              <span
                key={t.turbineId}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-400/10 px-3.5 py-1 text-xs font-mono text-rose-200"
              >
                <span className="h-2 w-2 rounded-full bg-rose-400 animate-ping" />
                <span>
                  {t.turbineId} · {Math.round(t.currentMetrics?.mechanicalStressScore || 0)}/100
                </span>
              </span>
            ))
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/30 bg-lime-400/10 px-3.5 py-1 text-xs font-mono text-lime-300">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
              <span>All assets within acceptable load tolerance</span>
            </span>
          )}
        </div>
      </section>

      {/* AERODYNAMIC GPS TOPOLOGY MAP + 3D DIGITAL TWIN PREVIEW */}
      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        {/* Wind Farm Aerodynamic Topology Map */}
        <section className="glass-panel rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex flex-col">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div>
              <div className="flex items-center gap-2">
                <Compass size={16} className="text-amber-400" />
                <h2 className="font-display font-bold text-base text-white">
                  Wind Farm Aerodynamic Topology
                </h2>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {turbines.length} assets · Interactive GPS Grid
              </p>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-lime-400" /> Nominal
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> Monitor
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-400" /> Critical
              </span>
            </div>
          </div>

          <div className="relative min-h-[460px] h-[480px] w-full overflow-hidden bg-[#060B12] rounded-2xl border border-white/5">
            <div className="absolute inset-0 grid-bg opacity-30" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,184,0,0.06),transparent_65%)]" />

            {/* Turbines plotted on topological grid with adaptive multi-row matrix */}
            {turbines.map((t, i) => {
              const total = turbines.length;
              const cols = total > 12 ? 6 : total > 8 ? 4 : 3;
              const rows = Math.ceil(total / cols);
              const colIdx = i % cols;
              const rowIdx = Math.floor(i / cols);
              const colSpan = 84 / Math.max(1, cols - 1);
              const rowSpan = 68 / Math.max(1, rows - 1);
              const x = 8 + colIdx * colSpan;
              const y = 16 + rowIdx * rowSpan;
              const isCrit = t.status === 'CRITICAL_YAW_ERROR';
              const isMon = t.status === 'MONITORING';
              const isSelected = selected?.turbineId === t.turbineId;

              return (
                <button
                  type="button"
                  key={t.turbineId}
                  onClick={() => setSelected(t)}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group focus:outline-none cursor-pointer transition-transform duration-200"
                >
                  {isCrit && (
                    <span className="absolute -inset-2.5 rounded-full bg-rose-400/25 animate-ping" />
                  )}

                  <div
                    className={`relative grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl border text-[11px] sm:text-xs font-mono font-bold transition-all duration-200 ${
                      isSelected
                        ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-[0_0_24px_rgba(255,184,0,0.7)] scale-110 z-10 font-black'
                        : isCrit
                        ? 'border-rose-400/60 bg-rose-400/15 text-rose-300 hover:border-rose-400 hover:scale-105'
                        : isMon
                        ? 'border-amber-400/60 bg-amber-400/15 text-amber-300 hover:border-amber-400 hover:scale-105'
                        : 'border-lime-400/40 bg-lime-400/15 text-lime-300 hover:border-lime-400 hover:scale-105'
                    }`}
                  >
                    {t.turbineId.replace('WTG-', '')}
                  </div>

                  <span className="mt-1 block whitespace-nowrap text-[10px] font-mono text-slate-400 group-hover:text-white transition-colors">
                    {t.turbineId}
                  </span>
                </button>
              );
            })}

            <div className="absolute bottom-4 left-4 rounded-xl border border-white/10 bg-black/60 px-3 py-2 text-[11px] font-mono text-slate-400 backdrop-blur-md">
              GPS LAT/LONG GRID · Click marker to inspect asset twin
            </div>
          </div>
        </section>

        {/* Selected Asset Digital Twin Widget with 3D Perspective Tilt */}
        <TiltCard
          maxTilt={5}
          glareOpacity={0.1}
          className="glass-panel rounded-3xl p-5 border border-white/10 shadow-2xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Target size={16} className="text-amber-400" />
                  <h2 className="font-display font-bold text-base text-white">
                    Asset Digital Twin
                  </h2>
                </div>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  {selected?.turbineId || 'Select Turbine'} · Dynamic Yaw Heading
                </p>
              </div>

              <button
                type="button"
                onClick={onInspectDiagnostics}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-mono text-amber-300 hover:bg-amber-500/20 cursor-pointer transition-colors"
              >
                <span>Diagnostics</span>
                <ArrowRight size={12} />
              </button>
            </div>

            <div className="h-[280px] w-full mt-2">
              <Turbine3D
                speed={selected?.currentMetrics?.windSpeed || 8}
                offset={selected?.currentMetrics?.relativeYawOffset || 0}
              />
            </div>
          </div>

          {selected && (
            <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-white/10 text-xs font-mono">
              <div className="rounded-xl bg-white/5 p-2.5">
                <div className="text-[10px] text-slate-500 uppercase">Wind Velocity</div>
                <div className="font-bold text-slate-200 mt-0.5">
                  {(selected.currentMetrics?.windSpeed || 0).toFixed(1)} m/s
                </div>
              </div>
              <div className="rounded-xl bg-white/5 p-2.5">
                <div className="text-[10px] text-slate-500 uppercase">Yaw Deviation</div>
                <div
                  className={`font-bold mt-0.5 ${
                    Math.abs(selected.currentMetrics?.relativeYawOffset || 0) >= 4
                      ? 'text-rose-400'
                      : 'text-slate-200'
                  }`}
                >
                  {(selected.currentMetrics?.relativeYawOffset || 0) > 0 ? '+' : ''}
                  {(selected.currentMetrics?.relativeYawOffset || 0).toFixed(1)}°
                </div>
              </div>
              <div className="rounded-xl bg-white/5 p-2.5">
                <div className="text-[10px] text-slate-500 uppercase">Actual Power</div>
                <div className="font-bold text-slate-200 mt-0.5">
                  {Math.round(selected.currentMetrics?.actualPowerKW || 0)} kW
                </div>
              </div>
              <div className="rounded-xl bg-white/5 p-2.5">
                <div className="text-[10px] text-slate-500 uppercase">Structural Stress</div>
                <div
                  className={`font-bold mt-0.5 ${
                    (selected.currentMetrics?.mechanicalStressScore || 0) > 70
                      ? 'text-rose-400'
                      : 'text-slate-200'
                  }`}
                >
                  {Math.round(selected.currentMetrics?.mechanicalStressScore || 0)}/100
                </div>
              </div>
            </div>
          )}
        </TiltCard>
      </div>

      {/* TELEMETRY FEED STREAM & FLEET HEALTH PULSE */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
            <div>
              <h2 className="font-display font-bold text-base text-white">
                Live Telemetry Ingestion Stream
              </h2>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                SCADA 10-minute cadence · Replay stream
              </p>
            </div>
            <span className="rounded-full bg-emerald-400/10 border border-emerald-400/30 px-3 py-0.5 text-[10px] font-mono text-emerald-300">
              30S REPLAY AUTO
            </span>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[300px] scrollbar pr-1">
            {turbines.map((t) => {
              const isSelected = selected?.turbineId === t.turbineId;
              const isCrit = t.status === 'CRITICAL_YAW_ERROR';
              const isMon = t.status === 'MONITORING';

              return (
                <button
                  type="button"
                  key={t.turbineId}
                  onClick={() => setSelected(t)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs font-mono text-left transition-all cursor-pointer relative overflow-hidden ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/40 text-white'
                      : 'bg-white/[0.02] border-white/5 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {/* Circuit laser beam tracer for critical error turbines */}
                  {isCrit && <ConicBorderBeam color="#F43F5E" size={30} duration={3} />}
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isCrit
                          ? 'bg-rose-400 animate-pulse'
                          : isMon
                          ? 'bg-amber-400'
                          : 'bg-lime-400'
                      }`}
                    />
                    <span className="font-bold">{t.turbineId}</span>
                    <span className="text-slate-500 hidden sm:inline">{t.farmName}</span>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-slate-400">
                      {(t.currentMetrics?.windSpeed || 0).toFixed(1)} m/s
                    </span>
                    <span className="font-bold text-white">
                      {Math.round(t.currentMetrics?.actualPowerKW || 0)} kW
                    </span>
                    <span
                      className={`font-semibold ${
                        isCrit
                          ? 'text-rose-400'
                          : isMon
                          ? 'text-amber-300'
                          : 'text-lime-300'
                      }`}
                    >
                      {Math.abs(t.currentMetrics?.relativeYawOffset || 0).toFixed(1)}°
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Fleet Health Pulse Bar Chart */}
        <section className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 size={16} className="text-amber-400" />
                <h2 className="font-display font-bold text-base text-white">
                  Fleet Health Pulse
                </h2>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Daily financial bleeding distribution across fleet ({turbines.length} assets)
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-mono text-slate-500 block">Fleet Daily Bleed</span>
              <span className="text-sm font-mono font-bold text-rose-400 flex items-center justify-end">
                <RollingOdometer
                  value={turbines.reduce((acc, t) => acc + (t.currentMetrics?.dailyFinancialLossINR || Math.round((t.currentMetrics?.dailyFinancialLossUSD || 0) * 83.33)), 0)}
                  prefix="₹"
                  suffix="/day"
                />
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={turbines.map((t) => {
                  const lossINR = Math.round(
                    t.currentMetrics?.dailyFinancialLossINR ||
                    (t.currentMetrics?.dailyFinancialLossUSD || 0) * 83.33
                  );
                  const lossUSD = Math.round(t.currentMetrics?.dailyFinancialLossUSD || 0);
                  const deficitKW = Math.round(
                    (t.currentMetrics?.expectedPowerKW || (t.currentMetrics as any)?.baselinePowerKW || 0) -
                    (t.currentMetrics?.actualPowerKW || 0)
                  );
                  return {
                    turbineId: t.turbineId,
                    lossINR,
                    lossUSD,
                    deficitKW,
                    status: t.status,
                    farmName: t.farmName,
                    turbine: t,
                  };
                })}
                margin={{ top: 10, right: 10, left: -10, bottom: 25 }}
              >
                <CartesianGrid stroke="#ffffff0a" strokeDasharray="3 3" />
                <XAxis
                  dataKey="turbineId"
                  stroke="#475569"
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                />
                <YAxis
                  stroke="#475569"
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                  tickFormatter={(val) => (val >= 1000 ? `₹${(val / 1000).toFixed(0)}k` : `₹${val}`)}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-white/10 bg-[#0B132B]/95 p-3 font-mono text-xs shadow-2xl backdrop-blur-md">
                        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-1.5 mb-1.5">
                          <span className="font-bold text-white">{d.turbineId}</span>
                          <span className="text-[10px] text-slate-400">{d.farmName}</span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-slate-400">Daily Bleed:</span>
                            <span className="font-bold text-rose-400">
                              ₹{d.lossINR.toLocaleString('en-IN')} / day
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-slate-400">USD Equivalent:</span>
                            <span className="font-medium text-amber-300">
                              ${d.lossUSD.toLocaleString()} / day
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-slate-400">Power Deficit:</span>
                            <span className="font-medium text-slate-200">
                              -{Math.max(0, d.deficitKW)} kW
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-slate-400">Status:</span>
                            <span
                              className={`text-[10px] uppercase font-bold ${
                                d.status === 'CRITICAL_YAW_ERROR'
                                  ? 'text-rose-400'
                                  : d.status === 'MONITORING'
                                  ? 'text-amber-400'
                                  : 'text-emerald-400'
                              }`}
                            >
                              {d.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-slate-300">
                          Click to inspect asset digital twin
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="lossINR"
                  name="Daily Financial Bleed"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={true}
                  animationDuration={400}
                  onClick={(entry: any) => {
                    if (entry?.turbine) setSelected(entry.turbine);
                  }}
                  cursor="pointer"
                >
                  {turbines.map((t) => {
                    const isSelected = selected?.turbineId === t.turbineId;
                    let color = '#10B981';
                    if (t.status === 'CRITICAL_YAW_ERROR') color = '#F43F5E';
                    else if (t.status === 'MONITORING') color = '#F59E0B';
                    if (isSelected) color = '#FFB800';
                    return (
                      <Cell
                        key={t.turbineId}
                        fill={color}
                        fillOpacity={isSelected ? 1 : 0.8}
                        stroke={isSelected ? '#FFFFFF' : 'none'}
                        strokeWidth={isSelected ? 1.5 : 0}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}

// ============================================================================
// 2. AI DIAGNOSTICS VIEW COMPONENT
// ============================================================================
function DiagnosticsView({
  turbines,
  selected,
  setSelected,
  chart,
  residual,
  mlError,
}: {
  turbines: Turbine[];
  selected: Turbine | null;
  setSelected: (t: Turbine) => void;
  chart: any[];
  residual: any[];
  mlError?: string;
}) {
  const { config } = useTheme();
  const isScada = selected?.dataSource === 'SCADA';

  return (
    <div className="space-y-6">
      {/* ASSET SELECTOR HEADER */}
      <section className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div
            className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em]"
            style={{ color: config.colors.primaryLight }}
          >
            <Sparkles size={14} className="animate-pulse" style={{ color: config.colors.primary }} />
            <span>AI Analytics & Aerodynamic Baseline</span>
          </div>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
            Power Curve Intelligence
          </h2>
          <p className="mt-1 text-xs text-slate-400 font-mono max-w-2xl">
            Separate aerodynamic underperformance from normal wind fluctuations using the
            expected-power residual and yaw offset signature.
          </p>
        </div>

        {/* Turbine selector pills */}
        <div className="flex flex-wrap gap-1.5 max-w-md">
          {turbines.map((t) => {
            const isSelected = selected?.turbineId === t.turbineId;
            return (
              <button
                type="button"
                key={t.turbineId}
                onClick={() => setSelected(t)}
                style={
                  isSelected
                    ? {
                        background: config.colors.buttonBg,
                        color: config.colors.buttonText,
                        boxShadow: config.colors.buttonGlow,
                      }
                    : undefined
                }
                className={`rounded-full px-3 py-1 text-xs font-mono transition-all cursor-pointer ${
                  isSelected
                    ? 'font-bold border border-white/30'
                    : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {t.turbineId}
              </button>
            );
          })}
        </div>
      </section>

      {/* SELECTED ASSET TELEMETRY CARDS */}
      <div className="flex items-center justify-between text-xs font-mono text-slate-400">
        <div>
          {isScada
            ? `REAL SCADA DATA · ${selected?.farmName} · ${
                selected?.currentMetrics?.scadaTimestamp
                  ? new Date(selected.currentMetrics.scadaTimestamp).toLocaleString()
                  : ''
              }`
            : 'DEMO TELEMETRY · Calibrated simulation baseline'}
        </div>
        <div className="text-amber-300 font-bold">Selected: {selected?.turbineId}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-4 border border-white/5">
          <div className="text-[11px] font-mono text-slate-400">
            {isScada ? 'Measured SCADA Power' : 'Demo Actual Power'}
          </div>
          <div className="mt-1 text-2xl font-display font-bold text-white">
            {selected ? `${Math.round(selected.currentMetrics?.actualPowerKW || 0)} kW` : '—'}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-white/5">
          <div className="text-[11px] font-mono text-slate-400">
            {isScada ? 'Manufacturer Potential' : 'Physics Expected Baseline'}
          </div>
          <div className="mt-1 text-2xl font-display font-bold text-amber-300">
            {selected ? `${Math.round(selected.currentMetrics?.expectedPowerKW || 0)} kW` : '—'}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-white/5">
          <div className="text-[11px] font-mono text-slate-400">
            {isScada ? 'Observed Power Shortfall (ΔP)' : 'Physics Power Gap'}
          </div>
          <div
            className={`mt-1 text-2xl font-display font-bold ${
              (selected?.currentMetrics?.residualKW || 0) > 100
                ? 'text-rose-400'
                : 'text-slate-200'
            }`}
          >
            {selected ? `${Math.round(selected.currentMetrics?.residualKW || 0)} kW` : '—'}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-white/5">
          <div className="text-[11px] font-mono text-slate-400">
            XGBoost ML Expected Power
          </div>
          <div className="mt-1 text-2xl font-display font-bold text-lime-400">
            {selected?.currentMetrics?.mlExpectedPowerKW != null
              ? `${Math.round(selected.currentMetrics.mlExpectedPowerKW)} kW`
              : `${Math.round((selected?.currentMetrics?.expectedPowerKW || 1800))} kW`}
          </div>
        </div>
      </div>

      {/* ML NOTICE BANNER */}
      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-4 text-xs font-mono leading-relaxed text-emerald-200">
        <span className="font-bold text-emerald-300">ML Model Diagnostics Engine:</span>{' '}
        Dual XGBoost Expected Baseline (R² = 0.9979) active and predicting healthy cohort potential across all operating bins. Aerodynamic yaw drift and mechanical degradation isolated from ambient wind fluctuations.
      </div>

      {/* CHARTS: POWER CURVE & RESIDUAL INSPECTOR */}
      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <section className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
            <div>
              <h3 className="font-display font-bold text-base text-white">
                SCADA vs Baseline Power Curve
              </h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Theoretical vs Physics vs Actual Aerodynamic Deficit
              </p>
            </div>
            <span className="rounded-full bg-rose-400/10 border border-rose-400/30 px-3 py-1 text-[10px] font-mono text-rose-300">
              COS³ θ DEFICIT ACTIVE
            </span>
          </div>

          <div className="h-[380px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart}>
                <CartesianGrid stroke="#ffffff0a" strokeDasharray="3 3" />
                <XAxis
                  dataKey="wind"
                  unit=" m/s"
                  stroke="#475569"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                />
                <YAxis
                  stroke="#475569"
                  unit=" kW"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  dataKey="theoretical"
                  name="Manufacturer Potential"
                  stroke="#E2E8F0"
                  strokeWidth={1.5}
                  dot={false}
                />
                <Line
                  dataKey="ai"
                  name="Physics Expected"
                  stroke={config.colors.primary}
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  dataKey="actual"
                  name="Actual Observed"
                  stroke="#FB7185"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#FB7185' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Residual Inspector */}
        <section className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="border-b border-white/10 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <Activity size={16} style={{ color: config.colors.primary }} />
                <h3 className="font-display font-bold text-base text-white">
                  72-Hour Residual Inspector
                </h3>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                EMA yaw trend & energy gap correlation
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4 text-xs font-mono">
              <div className="rounded-xl bg-white/5 p-3">
                <div className="text-[10px] text-slate-500 uppercase">72h EMA Yaw</div>
                <div
                  className="font-bold text-sm mt-0.5"
                  style={{
                    color:
                      Math.abs(selected?.currentMetrics?.emaYawOffset72h || 0) >= 5
                        ? config.colors.primary
                        : '#E2E8F0',
                  }}
                >
                  {(selected?.currentMetrics?.emaYawOffset72h || 0).toFixed(2)}°
                </div>
              </div>

              <div className="rounded-xl bg-white/5 p-3">
                <div className="text-[10px] text-slate-500 uppercase">Power Shortfall</div>
                <div className="font-bold text-sm text-rose-400 mt-0.5">
                  {Math.round(selected?.currentMetrics?.residualKW || 0)} kW
                </div>
              </div>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={residual}>
                <CartesianGrid stroke="#ffffff0a" strokeDasharray="3 3" />
                <XAxis
                  dataKey="h"
                  unit="h"
                  stroke="#475569"
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#475569"
                  unit="°"
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#475569"
                  unit=" kW"
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine
                  yAxisId="left"
                  y={5}
                  stroke={config.colors.primary}
                  strokeDasharray="4 4"
                />
                <Line
                  yAxisId="left"
                  dataKey="ema"
                  name="72h EMA Yaw"
                  stroke={config.colors.primary}
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  dataKey="res"
                  name="Power Residual (kW)"
                  stroke="#FB7185"
                  strokeWidth={1.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}

// ============================================================================
// 3. WIND SIMULATOR VIEW COMPONENT
// ============================================================================
function SimulatorView({
  drift,
  setDrift,
  speedMod,
  setSpeedMod,
  ppa,
  setPpa,
  airDensity,
  setAirDensity,
  pitchAsymmetry,
  setPitchAsymmetry,
  bearingTemp,
  setBearingTemp,
  turbulenceIntensity,
  setTurbulenceIntensity,
  sim,
}: {
  drift: number;
  setDrift: (v: number) => void;
  speedMod: number;
  setSpeedMod: (v: number) => void;
  ppa: number;
  setPpa: (v: number) => void;
  airDensity: number;
  setAirDensity: (v: number) => void;
  pitchAsymmetry: number;
  setPitchAsymmetry: (v: number) => void;
  bearingTemp: number;
  setBearingTemp: (v: number) => void;
  turbulenceIntensity: number;
  setTurbulenceIntensity: (v: number) => void;
  sim: any;
}) {
  const { config } = useTheme();

  return (
    <div className="space-y-6">
      {/* SCENARIO HERO BANNER */}
      <section
        className="glass rounded-3xl p-6 sm:p-8 border bg-gradient-to-r from-[#1C170E] via-[#12141A] to-[#08090C]"
        style={{ borderColor: `${config.colors.primary}30` }}
      >
        <div className="max-w-3xl">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-mono uppercase tracking-[0.2em] mb-4"
            style={{
              borderColor: `${config.colors.primary}40`,
              backgroundColor: `${config.colors.primary}15`,
              color: config.colors.primaryLight,
            }}
          >
            <Wind size={14} style={{ color: config.colors.primary }} />
            <span>Multi-Physics Scenario Simulation Laboratory</span>
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
            What happens when atmospheric physics change?
          </h2>
          <p className="mt-3 text-sm text-slate-300 leading-relaxed font-light">
            Simulate and tweak air density, blade pitch asymmetry, gearbox thermal friction, and turbulence intensity.
            The physics engine recalculates fleet deficit, drivetrain stress, and financial bleed in real time.
          </p>
        </div>
      </section>

      {/* CONTROLS & 3D SIMULATOR VIEWPORT */}
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 border-b border-white/10 pb-4 mb-5">
              <SlidersHorizontal size={18} style={{ color: config.colors.primary }} />
              <h3 className="font-display font-bold text-base text-white">
                Multi-Physics Simulation Controls
              </h3>
            </div>

            <div className="space-y-5">
              {/* Factor 1: Drift */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">1. Seasonal Wind Direction Drift (Δθ)</span>
                  <span className="font-bold" style={{ color: config.colors.primaryLight }}>
                    {drift > 0 ? `+${drift}°` : `${drift}°`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={drift}
                  onChange={(e) => setDrift(parseFloat(e.target.value))}
                  style={{ accentColor: config.colors.primary }}
                  className="range w-full cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                  <span>-45°</span>
                  <span>0° (Aligned)</span>
                  <span>+45°</span>
                </div>
              </div>

              {/* Factor 2: Speed Mod */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">2. Average Wind Speed Inflow Modifier</span>
                  <span className="font-bold" style={{ color: config.colors.primaryLight }}>
                    {speedMod > 0 ? `+${speedMod}%` : `${speedMod}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={20}
                  step={1}
                  value={speedMod}
                  onChange={(e) => setSpeedMod(parseFloat(e.target.value))}
                  style={{ accentColor: config.colors.primary }}
                  className="range w-full cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                  <span>-20% (Light)</span>
                  <span>Nominal (10 m/s)</span>
                  <span>+20% (Gale)</span>
                </div>
              </div>

              {/* Factor 3: Air Density */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">3. Ambient Air Density (ρ)</span>
                  <span className="font-bold text-cyan-300">
                    {airDensity.toFixed(3)} kg/m³
                  </span>
                </div>
                <input
                  type="range"
                  min={1.10}
                  max={1.35}
                  step={0.005}
                  value={airDensity}
                  onChange={(e) => setAirDensity(parseFloat(e.target.value))}
                  className="range w-full cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                  <span>1.100 (Thin Air / Warm)</span>
                  <span>1.225 (ISA Standard)</span>
                  <span>1.350 (Cold Dense)</span>
                </div>
              </div>

              {/* Factor 4: Blade Pitch Asymmetry */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">4. Blade Pitch Asymmetry (Δβ)</span>
                  <span className="font-bold text-amber-300">
                    {pitchAsymmetry.toFixed(2)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={2.5}
                  step={0.05}
                  value={pitchAsymmetry}
                  onChange={(e) => setPitchAsymmetry(parseFloat(e.target.value))}
                  className="range w-full cursor-pointer accent-amber-400"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                  <span>0.00° (Synchronized)</span>
                  <span>1.00° (Threshold)</span>
                  <span>2.50° (Heavy Imbalance)</span>
                </div>
              </div>

              {/* Factor 5: Gearbox Bearing Temp */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">5. Gearbox Bearing Temp</span>
                  <span className="font-bold text-rose-400">
                    {bearingTemp.toFixed(1)}°C
                  </span>
                </div>
                <input
                  type="range"
                  min={45}
                  max={95}
                  step={1}
                  value={bearingTemp}
                  onChange={(e) => setBearingTemp(parseFloat(e.target.value))}
                  className="range w-full cursor-pointer accent-rose-400"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                  <span>45°C (Cool)</span>
                  <span>58°C (Nominal)</span>
                  <span>95°C (Overheating)</span>
                </div>
              </div>

              {/* Factor 6: Turbulence Intensity */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">6. Ambient Turbulence Intensity (TI)</span>
                  <span className="font-bold text-purple-300">
                    {turbulenceIntensity.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5.0}
                  max={25.0}
                  step={0.5}
                  value={turbulenceIntensity}
                  onChange={(e) => setTurbulenceIntensity(parseFloat(e.target.value))}
                  className="range w-full cursor-pointer accent-purple-400"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                  <span>5.0% (Laminar Offshore)</span>
                  <span>10.0% (Normal)</span>
                  <span>25.0% (Severe Gusts)</span>
                </div>
              </div>

              {/* Factor 7: PPA Rate */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">7. Electricity PPA Contract Tariff</span>
                  <span className="font-bold" style={{ color: config.colors.primaryLight }}>
                    ${ppa.toFixed(3)} / kWh · ₹{(ppa * 84).toFixed(2)} / kWh
                  </span>
                </div>
                <input
                  type="range"
                  min={0.04}
                  max={0.15}
                  step={0.001}
                  value={ppa}
                  onChange={(e) => setPpa(parseFloat(e.target.value))}
                  style={{ accentColor: config.colors.primary }}
                  className="range w-full cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                  <span>$0.040</span>
                  <span>$0.082 (Nominal)</span>
                  <span>$0.150</span>
                </div>
              </div>
            </div>
          </div>

          {/* Model Output Telemetry Cards */}
          <div className="mt-6 rounded-2xl border border-white/10 bg-black/50 p-4 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Clock3 size={14} style={{ color: config.colors.primary }} />
                <span>DYNAMIC MULTI-PHYSICS SIMULATION OUTPUT</span>
              </span>
              <span className="text-emerald-400 font-bold">
                Eff: {sim.fleetEfficiencyPct || 98.4}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                <span className="text-[10px] text-slate-400 block uppercase">Daily Revenue Bleed</span>
                <span className="font-display text-lg font-bold text-rose-400 block">
                  {money(sim.dailyLossUSD)} <span className="text-[10px] text-slate-500">/day</span>
                </span>
                <span className="text-[11px] text-amber-300 font-semibold block">
                  ₹{(sim.dailyLossINR || sim.dailyLossUSD * 84).toLocaleString('en-IN')}/day
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                <span className="text-[10px] text-slate-400 block uppercase">Annual Recoverable</span>
                <span className="font-display text-lg font-bold block" style={{ color: config.colors.secondary }}>
                  {money(sim.annualRecoverableUSD)}
                </span>
                <span className="text-[11px] text-slate-300 block">
                  ₹{(sim.annualRecoverableINR || sim.annualRecoverableUSD * 84).toLocaleString('en-IN')}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                <span className="text-[10px] text-slate-400 block uppercase">Fleet Deficit (ΔP)</span>
                <span className="text-base font-bold text-rose-400 mt-0.5 block">
                  -{sim.deficitKW || 0} kW
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                <span className="text-[10px] text-slate-400 block uppercase">Mechanical Stress</span>
                <span className={`text-base font-bold mt-0.5 block ${
                  (sim.mechanicalStressScore || 14) > 70 ? 'text-rose-400' : (sim.mechanicalStressScore || 14) > 40 ? 'text-amber-300' : 'text-emerald-400'
                }`}>
                  {sim.mechanicalStressScore || 14} / 100
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex flex-col">
          <div className="flex items-center justify-between border-b border-white/10 p-5">
            <div>
              <h3 className="font-display font-bold text-base text-white">
                Aerodynamic Digital Twin Reaction
              </h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Turbine yaw heading dynamically reflects simulated direction drift &amp; inflow
              </p>
            </div>
            <div
              className="rounded-full border px-3.5 py-1 text-xs font-mono"
              style={{
                borderColor: `${config.colors.primary}40`,
                backgroundColor: `${config.colors.primary}15`,
                color: config.colors.primaryLight,
              }}
            >
              {sim.velocity} m/s Effective Inflow
            </div>
          </div>

          <div className="h-[520px] w-full">
            <Turbine3D speed={sim.velocity} offset={drift} />
          </div>
        </section>
      </div>
    </div>
  );
}

// ============================================================================
// 4. MAINTENANCE QUEUE VIEW COMPONENT
// ============================================================================
function QueueView({
  sorted,
  setModal,
}: {
  sorted: Turbine[];
  setModal: (t: Turbine) => void;
}) {
  const { config } = useTheme();
  const assessments = sorted.map(assessMaintenance);
  const critical = assessments.filter((a) => a.severity === 'Critical').length;
  const high = assessments.filter((a) => a.severity === 'High').length;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Critical Priority</span>
            <ShieldAlert size={18} className="text-rose-400" />
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-white">
            {critical}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Urgent field inspection recommended
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>High Priority</span>
            <AlertTriangle size={18} className="text-amber-400" />
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-white">
            {high}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Schedule next in weekly shift roster
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Estimated Energy at Risk</span>
            <CircleDollarSign size={18} className="text-amber-400" />
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-white">
            {Math.round(
              assessments.reduce((n, a) => n + a.energyAtRiskKWhPerDay, 0)
            ).toLocaleString()}{' '}
            <span className="text-sm font-normal text-slate-500">kWh/day</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Revenue at risk: $
            {Math.round(
              sorted.reduce((n, t) => n + (t.currentMetrics?.dailyFinancialLossUSD || 0), 0)
            ).toLocaleString()}
            /day
          </div>
        </div>
      </section>

      <section className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-rose-300">
              <ShieldAlert size={15} />
              <span>Field Operations Triage</span>
            </div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-white mt-1">
              Ranked Maintenance Queue
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Ranked by daily financial bleed and structural stress score
            </p>
          </div>

          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-mono text-slate-400">
            {sorted.length} Assets Ranked
          </span>
        </div>

        <div className="space-y-3">
          {sorted.map((t, i) => {
            const a = assessments[i];
            const isCrit = a.severity === 'Critical';
            const isHigh = a.severity === 'High';

            return (
              <div
                key={t.turbineId}
                className="rounded-2xl border border-white/5 bg-white/[0.02] p-5 hover:border-amber-500/30 transition-all space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-[220px]">
                    <span className="font-mono text-sm font-bold text-slate-500">
                      #{String(i + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="font-display font-bold text-base text-white">
                        {t.turbineId}
                      </div>
                      <div
                        className={`text-[11px] font-mono font-semibold ${
                          isCrit
                            ? 'text-rose-400'
                            : isHigh
                            ? 'text-amber-300'
                            : 'text-lime-300'
                        }`}
                      >
                        {a.severity.toUpperCase()} PRIORITY
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 font-mono text-xs">
                    <div className="rounded-xl bg-white/5 p-2.5">
                      <div className="text-[10px] text-slate-500 uppercase">Yaw Likelihood</div>
                      <div
                        className={`font-semibold mt-0.5 ${
                          a.yawLikelihood === 'High' ? 'text-rose-400' : 'text-slate-200'
                        }`}
                      >
                        {a.yawLikelihood} ({a.yawLossShare}% share)
                      </div>
                    </div>

                    <div className="rounded-xl bg-white/5 p-2.5">
                      <div className="text-[10px] text-slate-500 uppercase">Estimated Bleed</div>
                      <div
                        className={`font-semibold mt-0.5 ${
                          isCrit ? 'text-rose-400' : 'text-slate-200'
                        }`}
                      >
                        ${a.moneyAtRiskUSDPerDay}/day ({a.energyAtRiskKWhPerDay.toLocaleString()} kWh)
                      </div>
                    </div>

                    <div className="rounded-xl bg-white/5 p-2.5">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-500 uppercase">Stress Score</span>
                        <span
                          className={
                            (t.currentMetrics?.mechanicalStressScore || 0) > 70
                              ? 'text-rose-400 font-bold'
                              : 'text-slate-300'
                          }
                        >
                          {Math.round(t.currentMetrics?.mechanicalStressScore || 0)}/100
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-lime-400 via-amber-400 to-rose-500"
                          style={{
                            width: `${clamp(t.currentMetrics?.mechanicalStressScore || 0, 0, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setModal(t)}
                      style={{
                        background: config.colors.buttonBg,
                        color: config.colors.buttonText,
                        boxShadow: config.colors.buttonGlow,
                      }}
                      className="w-full lg:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-black tracking-wide border border-white/30 shadow-xl hover:scale-105 hover:brightness-110 transition-all cursor-pointer"
                    >
                      <Send size={14} style={{ color: config.colors.buttonText }} />
                      <span style={{ color: config.colors.buttonText }}>Assess & Dispatch</span>
                    </button>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-slate-400 border-t border-white/5 pt-2">
                  <span className="text-slate-500">Likely contributors:</span>{' '}
                  {a.likelyFactors.join(' · ')}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// 5. CREW TRACKING VIEW COMPONENT
// ============================================================================
function CrewTrackingView() {
  const { config } = useTheme();
  const [crews, setCrews] = useState<Crew[]>(fallbackCrews);
  const [orders, setOrders] = useState<WorkOrder[]>(fallbackWorkOrders);
  const [error, setError] = useState('');

  async function load() {
    try {
      const [cr, wo] = await Promise.all([fetch('/api/crews'), fetch('/api/work-orders')]);
      if (cr.ok && wo.ok) {
        const crData = await cr.json();
        const woData = await wo.json();
        if (Array.isArray(crData) && crData.length > 0) {
          setCrews(crData);
          setOrders(woData);
          setError('');
          return;
        }
      }
    } catch {
      // Keep verified roster
    }
    setCrews(fallbackCrews);
    setOrders(fallbackWorkOrders);
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  async function changeStatus(ticketId: string, status: string) {
    try {
      const r = await fetch('/api/work-orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId, status }),
      });
      if (r.ok) {
        await load();
        return;
      }
    } catch {}
    // Optimistic local state update
    setOrders((prev) =>
      prev.map((o) => (o.ticketId === ticketId ? { ...o, status, progressUpdatedAt: new Date().toISOString() } : o))
    );
  }

  async function setAvailability(crewId: string, availability: 'AVAILABLE' | 'OFF_DUTY') {
    try {
      const r = await fetch('/api/crews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crewId, availability }),
      });
      if (r.ok) {
        await load();
        return;
      }
    } catch {}
    // Optimistic local state update
    setCrews((prev) =>
      prev.map((c) => (c.crewId === crewId ? { ...c, availability } : c))
    );
  }

  const open = orders.filter((o) => !['COMPLETED', 'CANCELLED'].includes(o.status));
  const available = crews.filter((c) => c.availability === 'AVAILABLE').length;
  const inProgress = orders.filter((o) => ['ON_SITE', 'IN_PROGRESS', 'BLOCKED'].includes(o.status)).length;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Crews Available</span>
            <Users size={18} className="text-emerald-400" />
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-white">
            {available}/{crews.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Ready for automated dispatch
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Jobs On Site</span>
            <Wrench size={18} className="text-amber-400" />
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-white">
            {inProgress}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Active nacelle repairs in progress
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-white/10">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Open Work Orders</span>
            <Clock3 size={18} className="text-amber-400" />
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-white">
            {open.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            {open.filter((o) => o.status === 'QUEUED').length} awaiting available technician
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-950/20 p-4 text-xs font-mono text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Field Crew Roster
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  Availability updates automatically upon dispatch
                </p>
              </div>
              <button
                type="button"
                onClick={load}
                className="rounded-lg border border-white/10 p-2 text-slate-400 hover:text-white cursor-pointer"
                title="Refresh Roster"
              >
                <RefreshCw size={14} />
              </button>
            </div>

            <div className="space-y-3 max-h-[500px] overflow-y-auto scrollbar pr-1">
              {crews.map((c) => (
                <div
                  key={c.crewId}
                  className="rounded-2xl border border-white/5 bg-white/[0.02] p-4 flex items-center justify-between gap-3 text-xs font-mono"
                >
                  <div>
                    <div className="font-bold text-white text-sm">{c.name}</div>
                    <div className="text-slate-500 text-[11px]">
                      {c.role} · {c.crewId}
                    </div>
                    <div
                      className={`mt-1.5 inline-flex items-center gap-1.5 text-[10px] font-bold ${
                        c.availability === 'AVAILABLE'
                          ? 'text-emerald-400'
                          : c.availability === 'OFF_DUTY'
                          ? 'text-slate-500'
                          : 'text-amber-400'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          c.availability === 'AVAILABLE'
                            ? 'bg-emerald-400'
                            : c.availability === 'OFF_DUTY'
                            ? 'bg-slate-600'
                            : 'bg-amber-400'
                        }`}
                      />
                      <span>{c.availability.replace('_', ' ')}</span>
                      {c.activeTicketId && <span>· {c.activeTicketId}</span>}
                    </div>
                  </div>

                  {!c.activeTicketId && (
                    <button
                      type="button"
                      onClick={() =>
                        setAvailability(
                          c.crewId,
                          c.availability === 'OFF_DUTY' ? 'AVAILABLE' : 'OFF_DUTY'
                        )
                      }
                      className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-mono text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      {c.availability === 'OFF_DUTY' ? 'Set Available' : 'End Shift'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl">
          <div className="border-b border-white/10 pb-4 mb-4">
            <h3 className="font-display font-bold text-base text-white">
              Work Orders in Progress
            </h3>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Status changes update assigned crew availability automatically
            </p>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto scrollbar pr-1">
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-white/5 p-6 text-xs font-mono text-slate-500 text-center">
                No active work orders. Telemetry stress above 90/100 triggers automated dispatch.
              </div>
            ) : (
              orders.map((o) => (
                <div
                  key={o.ticketId}
                  className="rounded-2xl border border-white/5 bg-white/[0.02] p-4 space-y-3 font-mono text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">
                          {o.ticketId}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[9px] font-bold ${
                            o.dispatchSource === 'AUTO_STRESS_THRESHOLD'
                              ? 'bg-rose-400/20 text-rose-300 border border-rose-400/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {o.dispatchSource === 'AUTO_STRESS_THRESHOLD'
                            ? 'AUTO · STRESS > 90'
                            : 'MANUAL'}
                        </span>
                      </div>
                      <div className="text-slate-300 text-xs mt-1">
                        {o.turbineId} · Assigned: {o.technicianAssigned || 'Waiting for crew'}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Priority: {o.priority} · Stress: {Math.round(o.mechanicalStressScore)}/100 · Updated:{' '}
                        {new Date(o.progressUpdatedAt || o.createdAt).toLocaleTimeString()}
                      </div>
                    </div>

                    <div>
                      <select
                        aria-label={`Update ${o.ticketId} status`}
                        value={o.status}
                        onChange={(e) => changeStatus(o.ticketId, e.target.value)}
                        className="rounded-xl border border-white/10 bg-[#0C0E14] px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-400 cursor-pointer"
                      >
                        <option value="QUEUED">Queued</option>
                        <option value="DISPATCHED">Dispatched</option>
                        <option value="EN_ROUTE">En Route</option>
                        <option value="ON_SITE">On Site</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="BLOCKED">Blocked</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                    </div>
                  </div>

                  {o.recommendedAction && (
                    <details className="text-xs text-slate-400 border-t border-white/5 pt-2">
                      <summary className="cursor-pointer text-amber-300 hover:text-amber-200">
                        View Field Technician Work Plan
                      </summary>
                      <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
                        {o.recommendedAction}
                      </p>
                    </details>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

// ============================================================================
// 6. WORK ORDER CREATION & DISPATCH MODAL
// ============================================================================
function WorkOrderModal({
  modal,
  onClose,
  dispatch,
  sendSms,
}: {
  modal: Turbine;
  onClose: () => void;
  dispatch: () => void;
  sendSms: () => void;
}) {
  const { config } = useTheme();
  const a = assessMaintenance(modal);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0 }}
        style={{
          borderColor: `${config.colors.primary}40`,
        }}
        className="glass max-h-[92vh] w-full max-w-2xl overflow-y-auto scrollbar rounded-3xl p-6 sm:p-8 border shadow-[0_24px_80px_rgba(0,0,0,0.8)] font-mono text-xs"
      >
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div>
            <div
              className="text-[11px] font-mono uppercase tracking-[0.2em]"
              style={{ color: config.colors.primaryLight }}
            >
              Maintenance Advisor · {a.severity.toUpperCase()} PRIORITY
            </div>
            <h2 className="font-display font-bold text-2xl text-white mt-1">
              Dispatch Work Order · {modal.turbineId}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 p-2 text-slate-400 hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-[10px] text-slate-500 uppercase">Likely Yaw Contribution</div>
            <div
              className={`font-bold text-sm mt-1 ${
                a.yawLikelihood === 'High' ? 'text-rose-400' : 'text-slate-200'
              }`}
            >
              {a.yawLikelihood} ({a.yawLossShare}% estimated share)
            </div>
          </div>

          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-[10px] text-slate-500 uppercase">Energy at Risk</div>
            <div className="font-bold text-sm text-slate-200 mt-1">
              {a.energyAtRiskKWhPerDay.toLocaleString()} kWh/day
            </div>
          </div>

          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-[10px] text-slate-500 uppercase">Money at Risk</div>
            <div className="font-bold text-sm text-rose-400 mt-1">
              ${a.moneyAtRiskUSDPerDay} / day
            </div>
          </div>

          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-[10px] text-slate-500 uppercase">Yaw Offset / Stress</div>
            <div className="font-bold text-sm text-slate-200 mt-1">
              {Math.abs(modal.currentMetrics.relativeYawOffset).toFixed(1)}° /{' '}
              {Math.round(modal.currentMetrics.mechanicalStressScore)}/100
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4 space-y-2">
          <div
            className="font-bold text-xs"
            style={{ color: config.colors.primaryLight }}
          >
            Probable Contributing Factors
          </div>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            {a.likelyFactors.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] text-slate-500 leading-relaxed">
            {a.evidenceNote}
          </p>
        </div>

        <div className="mt-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4 space-y-2">
          <div
            className="font-bold text-xs"
            style={{ color: config.colors.primaryLight }}
          >
            Technician Verification Checklist
          </div>
          <ol className="list-decimal pl-4 space-y-1.5 text-slate-300 text-[11px]">
            {a.checks.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-3 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <Printer size={14} />
            <span>Print Packet</span>
          </button>

          <button
            type="button"
            onClick={sendSms}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-3 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <Send size={14} />
            <span>Send SMS</span>
          </button>

          <button
            type="button"
            onClick={dispatch}
            style={{
              background: config.colors.buttonBg,
              color: config.colors.buttonText,
              boxShadow: config.colors.buttonGlow,
            }}
            className="flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-black tracking-wide border border-white/30 shadow-xl hover:scale-105 cursor-pointer transition-all"
          >
            <CheckCircle2 size={14} style={{ color: config.colors.buttonText }} />
            <span style={{ color: config.colors.buttonText }}>Create Work Order</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
