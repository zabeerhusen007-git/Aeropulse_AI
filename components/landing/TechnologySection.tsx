'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Compass,
  Cpu,
  DollarSign,
  Gauge,
  Layers,
  Radio,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { useTheme } from '../../lib/theme-context';
import ScrollReveal from '../common/ScrollReveal';

interface TechnologySectionProps {
  onEnterCommandCenter: (section?: string) => void;
}

export default function TechnologySection({
  onEnterCommandCenter,
}: TechnologySectionProps) {
  const [activeTab, setActiveTab] = useState<'detect' | 'understand' | 'recover'>('detect');
  const { config } = useTheme();

  // Sample aerodynamic penalty curve data (Cos^3 theta loss)
  const penaltyCurve = [
    { deg: 0, power: 100, cosLoss: 0 },
    { deg: 2, power: 99.8, cosLoss: 0.2 },
    { deg: 4, power: 98.6, cosLoss: 1.4 },
    { deg: 6, power: 96.8, cosLoss: 3.2 },
    { deg: 8, power: 94.2, cosLoss: 5.8 },
    { deg: 10, power: 91.1, cosLoss: 8.9 },
    { deg: 12, power: 87.2, cosLoss: 12.8 },
    { deg: 14, power: 82.7, cosLoss: 17.3 },
  ];

  // Sample residual comparison data
  const comparisonData = [
    { time: '00:00', actual: 1620, baseline: 1810, mlExpected: 1795 },
    { time: '04:00', actual: 1450, baseline: 1720, mlExpected: 1700 },
    { time: '08:00', actual: 1890, baseline: 2040, mlExpected: 2010 },
    { time: '12:00', actual: 1720, baseline: 2010, mlExpected: 1980 },
    { time: '16:00', actual: 1540, baseline: 1890, mlExpected: 1860 },
    { time: '20:00', actual: 1680, baseline: 1950, mlExpected: 1920 },
  ];

  return (
    <section
      id="technology-story"
      className="relative py-24 md:py-32 overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: config.colors.bg }}
    >
      {/* Background Engineering Grid */}
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-35" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* SECTION HEADER */}
        <ScrollReveal className="text-center max-w-3xl mx-auto">
          <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight [text-wrap:balance]">
            EVEN A 6° YAW ERROR CUTS
            <br />
            <span className={`text-transparent bg-clip-text bg-gradient-to-r ${config.colors.textGradient}`}>
              ROTOR OUTPUT BY COS³ θ
            </span>
          </h2>

          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed [text-wrap:pretty]">
            Standard 10-minute SCADA averages mask persistent nacelle misalignment. AeroPulse isolates the true free-stream wind vector, benchmarks expected output with XGBoost, and routes corrective actions directly to field crews.
          </p>
        </ScrollReveal>

        {/* INTERACTIVE PILLAR SELECTOR */}
        <ScrollReveal delay={0.05} className="mt-12 flex justify-center">
          <div className="inline-flex p-1.5 rounded-2xl glass-panel border border-white/10">
            {[
              { id: 'detect', label: '01. Detect Drift', desc: 'Isolate yaw misalignment' },
              { id: 'understand', label: '02. Benchmark Output', desc: 'XGBoost baseline' },
              { id: 'recover', label: '03. Recover MWh', desc: 'Triage & crew dispatch' },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`relative px-5 py-2.5 rounded-xl text-left transition-colors duration-200 cursor-pointer ${
                    isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="techTabPill"
                      className="absolute inset-0 rounded-xl border"
                      style={{
                        backgroundColor: `${config.colors.primary}20`,
                        borderColor: `${config.colors.primary}55`,
                      }}
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                  <div
                    className="relative z-10 font-display font-bold text-xs sm:text-sm tracking-wide"
                    style={{ color: isActive ? config.colors.primaryLight : undefined }}
                  >
                    {tab.label}
                  </div>
                  <div className="relative z-10 text-xs text-slate-400 hidden sm:block">
                    {tab.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </ScrollReveal>

        {/* 3 FEATURE CHAPTERS */}
        <div className="mt-14 space-y-20">
          {/* ========================================================== */}
          {/* A. DETECT                                                  */}
          {/* ========================================================== */}
          <div
            className={`grid gap-10 lg:grid-cols-2 items-center ${
              activeTab === 'detect' ? 'grid' : 'hidden lg:grid'
            }`}
          >
            {/* Left Content */}
            <div>
              <h3 className="font-display text-2xl sm:text-4xl font-bold text-white [text-wrap:balance]">
                Expose calibration drift behind the rotor wake
              </h3>
              <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed [text-wrap:pretty]">
                Nacelle wind vanes sit directly in turbulent blade wake, creating persistent angular offsets that standard SCADA alerts miss until major mechanical wear occurs.
              </p>

              <div className="mt-7 space-y-3">
                {[
                  {
                    title: 'Yaw Offset Deviation Tracking',
                    desc: 'Detects persistent angular drift between nacelle heading and free-stream wind.',
                    icon: Compass,
                  },
                  {
                    title: 'Expected vs Actual Power Gap',
                    desc: 'Live SCADA comparison quantifies energy deficits before alarms trip.',
                    icon: Zap,
                  },
                  {
                    title: 'Mechanical Stress Scoring',
                    desc: 'Scores uneven cyclic rotor and yaw-drive loading on a 0–100 scale.',
                    icon: Gauge,
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-start gap-4 p-4 rounded-xl glass-card"
                  >
                    <div
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border"
                      style={{
                        backgroundColor: `${config.colors.primary}15`,
                        borderColor: `${config.colors.primary}35`,
                        color: config.colors.primary,
                      }}
                    >
                      <item.icon size={18} />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onEnterCommandCenter('Fleet Overview')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer hover:underline"
                  style={{ color: config.colors.primaryLight }}
                >
                  <span>Open Fleet Detection View</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            {/* Right Interactive Chart Visualizer */}
            <div className="glass-panel rounded-2xl p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h4 className="text-lg font-bold text-white">
                    Cubic Cosine Penalty Curve (Cos³ θ)
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Retained power vs yaw misalignment angle
                  </p>
                </div>
              </div>

              <div className="mt-6 h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={penaltyCurve}>
                    <defs>
                      <linearGradient id="penaltyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={config.colors.primary} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={config.colors.primary} stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="lossGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FB7185" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#FB7185" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#ffffff0a" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="deg"
                      unit="°"
                      stroke="#475569"
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                    />
                    <YAxis
                      stroke="#475569"
                      unit="%"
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
                    <Area
                      type="monotone"
                      dataKey="power"
                      name="Retained Power %"
                      stroke={config.colors.primary}
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#penaltyGrad)"
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="cosLoss"
                      name="Loss %"
                      stroke="#FB7185"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#lossGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 pt-4 border-t border-white/10 text-xs">
                <div className="rounded-lg bg-white/5 p-3">
                  <div className="text-slate-400">At 8° Misalignment</div>
                  <div className="font-mono tabular-nums text-rose-300 font-bold mt-1 text-sm">-5.8% Power Deficit</div>
                </div>
                <div className="rounded-lg bg-white/5 p-3">
                  <div className="text-slate-400">At 12° Misalignment</div>
                  <div className="font-mono tabular-nums text-rose-400 font-bold mt-1 text-sm">-12.8% Power Deficit</div>
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* B. UNDERSTAND                                              */}
          {/* ========================================================== */}
          <div
            className={`grid gap-10 lg:grid-cols-2 items-center ${
              activeTab === 'understand' ? 'grid' : 'hidden lg:grid'
            }`}
          >
            {/* Left Chart Visualizer */}
            <div className="order-2 lg:order-1 glass-panel rounded-2xl p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h4 className="text-lg font-bold text-white">
                    Expected Baseline vs Measured SCADA
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    2.05 MW Senvion MM92 · 24h comparison window
                  </p>
                </div>
              </div>

              <div className="mt-6 h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparisonData}>
                    <CartesianGrid stroke="#ffffff0a" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="time"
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
                      type="monotone"
                      dataKey="baseline"
                      name="Physics Expected"
                      stroke={config.colors.primary}
                      strokeDasharray="4 4"
                      strokeWidth={1.8}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="mlExpected"
                      name="XGBoost Baseline"
                      stroke={config.colors.secondary}
                      strokeWidth={2.2}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="actual"
                      name="Measured SCADA"
                      stroke="#FB7185"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#FB7185' }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 rounded-lg bg-black/40 p-3 text-xs text-slate-300">
                Evaluates air-density corrected power curves without mistaking wind turbulence for hardware degradation.
              </div>
            </div>

            {/* Right Content */}
            <div className="order-1 lg:order-2">
              <h3 className="font-display text-2xl sm:text-4xl font-bold text-white [text-wrap:balance]">
                Physics-guided ML power baselines
              </h3>
              <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed [text-wrap:pretty]">
                We combine air density corrections, blade pitch angles, and generator RPM inside XGBoost regression models to compute exactly what each healthy turbine should generate.
              </p>

              <div className="mt-7 space-y-3">
                {[
                  {
                    title: 'XGBoost Expected-Power Baseline',
                    desc: 'Trained on healthy fleet cohorts to isolate true generation capacity (R² = 0.9977).',
                  },
                  {
                    title: 'Analytical Power Curve Reference',
                    desc: 'Cross-checked against Betz limit, air density, swept rotor area, and cubic velocity (1/2 ρ A v³).',
                  },
                  {
                    title: '72-Hour EMA Residual Smoothing',
                    desc: 'Filters transient gusts (α = 0.12) to surface persistent calibration offsets.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-4 rounded-xl glass-card"
                  >
                    <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onEnterCommandCenter('AI Diagnostics')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer hover:underline"
                  style={{ color: config.colors.primaryLight }}
                >
                  <span>Open AI Diagnostics Console</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* C. RECOVER                                                 */}
          {/* ========================================================== */}
          <div
            className={`grid gap-10 lg:grid-cols-2 items-center ${
              activeTab === 'recover' ? 'grid' : 'hidden lg:grid'
            }`}
          >
            {/* Left Content */}
            <div>
              <h3 className="font-display text-2xl sm:text-4xl font-bold text-white [text-wrap:balance]">
                Convert residuals into prioritized crew dispatches
              </h3>
              <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed [text-wrap:pretty]">
                Translate energy deficits directly into daily financial loss, rank maintenance by severity and ROI, and route checklists directly to field technicians.
              </p>

              <div className="mt-7 space-y-3">
                {[
                  {
                    title: 'Daily Financial Bleed Tracking',
                    desc: 'Quantifies daily revenue loss using active PPA power purchase rates.',
                    icon: DollarSign,
                  },
                  {
                    title: 'Automated Triage & Work Orders',
                    desc: 'Assets exceeding 90/100 mechanical stress trigger work orders automatically.',
                    icon: ShieldAlert,
                  },
                  {
                    title: 'Step-by-Step Nacelle Checklists',
                    desc: 'Provides crew calibration procedures, shift rosters, and verification status.',
                    icon: Users,
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-start gap-4 p-4 rounded-xl glass-card"
                  >
                    <div
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border"
                      style={{
                        backgroundColor: `${config.colors.secondary}15`,
                        borderColor: `${config.colors.secondary}35`,
                        color: config.colors.secondary,
                      }}
                    >
                      <item.icon size={18} />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onEnterCommandCenter('Maintenance Queue')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer hover:underline"
                  style={{ color: config.colors.primaryLight }}
                >
                  <span>View Maintenance Queue</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            {/* Right Card / Dispatch Example */}
            <div className="glass-panel rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h4 className="text-lg font-bold text-white">
                    WTG-011 · Yaw Drive Misalignment
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">Automated Work Order</p>
                </div>
                <span className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 text-xs font-mono tabular-nums font-semibold text-rose-300">
                  Stress 92/100
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-white/5 p-3">
                  <div className="text-slate-400">Daily Financial Bleed</div>
                  <div className="font-mono tabular-nums text-rose-300 font-bold text-base mt-1">$1,248 / day</div>
                </div>
                <div className="rounded-lg bg-white/5 p-3">
                  <div className="text-slate-400">Yaw Offset Angle</div>
                  <div
                    className="font-mono tabular-nums font-bold text-base mt-1"
                    style={{ color: config.colors.primaryLight }}
                  >
                    +9.2°
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-white/5 bg-black/30 p-4 text-xs space-y-2">
                <div className="font-semibold text-slate-200">Technician Action Plan</div>
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  <li>Verify zero-point calibration on nacelle sonic anemometer.</li>
                  <li>Run laser alignment between rotor axis and wind vane.</li>
                  <li>Inspect hydraulic yaw brake caliper pressure and pads.</li>
                </ul>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: config.colors.secondary }}
                  />
                  <span>Assigned: Alex Rivera</span>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterCommandCenter('Maintenance Queue')}
                  style={{
                    background: config.colors.buttonBg,
                    color: config.colors.buttonText,
                    boxShadow: config.colors.buttonGlow,
                  }}
                  className="rounded-lg px-4 py-2 text-xs font-bold border border-white/30 shadow-md transition-transform duration-200 hover:scale-[1.03] cursor-pointer"
                >
                  Manage Dispatches
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
