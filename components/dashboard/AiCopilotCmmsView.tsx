'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Cpu,
  DollarSign,
  Download,
  ExternalLink,
  HelpCircle,
  Layers,
  Send,
  Share2,
  Sparkles,
  User,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Turbine } from '../../types';
import { useTheme } from '../../lib/theme-context';
import { kelmarshTurbines } from '../../lib/demo-data';

interface AiCopilotCmmsViewProps {
  turbines: Turbine[];
  selected: Turbine | null;
  onSelectTurbine: (t: Turbine) => void;
}

export default function AiCopilotCmmsView({
  turbines,
  selected,
  onSelectTurbine,
}: AiCopilotCmmsViewProps) {
  const { config } = useTheme();
  const currentTurbine =
    selected ||
    turbines.find((t) => t.turbineId === 'KWF4') ||
    turbines.find((t) => t.turbineId === 'KT04') ||
    kelmarshTurbines[3];
  const m = currentTurbine.currentMetrics;

  const [ppaRate, setPpaRate] = useState<number>(3.75); // ₹3.75 / kWh
  const [chatInput, setChatInput] = useState<string>('');
  const [activeCmmsTab, setActiveCmmsTab] = useState<'IBM_MAXIMO' | 'SAP_PM'>('SAP_PM');
  const [dispatchedTickets, setDispatchedTickets] = useState<Array<{ id: string; system: string; time: string }>>([
    { id: 'SAP-PM-2026-0841', system: 'SAP PM Enterprise', time: '14:20' },
  ]);
  const [toastMessage, setToastMessage] = useState<string>('');

  const [messages, setMessages] = useState<
    Array<{ sender: 'user' | 'assistant'; text: string; timestamp: string }>
  >([
    {
      sender: 'assistant',
      text: `Greetings. I am the Gemini Multi-Physics Copilot connected to the ${currentTurbine.turbineId} SCADA stream. Current deficit is -${m?.residualKW ?? 0} kW with daily bleed of ₹${((m?.dailyFinancialLossINR || (m?.residualKW ?? 0) * 24 * 3.75)).toLocaleString('en-IN')}. How may I assist your engineering triage?`,
      timestamp: '16:40',
    },
  ]);

  // Sync greeting when target turbine changes
  useEffect(() => {
    setMessages([
      {
        sender: 'assistant',
        text: `Greetings. I am the Gemini Multi-Physics Copilot connected to the ${currentTurbine.turbineId} SCADA stream. Current deficit is -${m?.residualKW ?? 0} kW with daily bleed of ₹${((m?.dailyFinancialLossINR || (m?.residualKW ?? 0) * 24 * 3.75)).toLocaleString('en-IN')}. How may I assist your engineering triage?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [currentTurbine.turbineId]);

  // Dynamic 6-Factor SHAP Attribution Data calculated dynamically from each turbine's actual multi-physics telemetry
  const shapData = useMemo(() => {
    const yawOffset = Math.abs(m?.relativeYawOffset || 0);
    const pitchAsym = m?.pitchAsymmetryDeg || 0;
    const wakeDef = m?.wakeDeficitPercent || 0;
    const towerStress = m?.mechanicalStressScore || 0;
    const bearingTemp = m?.gearboxBearingTempC || 58;
    const isCurtailed = m?.isCurtailed || false;
    const residual = m?.residualKW ?? 0;

    // Check if explicit model attribution exists on the turbine
    if (m?.shapAttribution && (m.shapAttribution.yaw > 0 || m.shapAttribution.pitch > 0 || m.shapAttribution.wake > 0 || m.shapAttribution.towerStress > 0)) {
      const sa = m.shapAttribution;
      const thermalTotal = (sa.towerStress || 0) + (sa.thermal || 0);
      return [
        {
          domain: `Static Yaw Drift (${m.relativeYawOffset != null ? (m.relativeYawOffset >= 0 ? '+' : '') + m.relativeYawOffset.toFixed(1) + '°' : '0.0°'})`,
          share: sa.yaw || 0,
          color: '#FFB800',
        },
        {
          domain: `Wake Shadowing (${wakeDef > 0 ? `${wakeDef.toFixed(0)}% Deficit` : 'Upwind / Clear'})`,
          share: sa.wake || 0,
          color: '#A855F7',
        },
        {
          domain: `Blade Pitch Asymmetry (${pitchAsym > 0 ? `${pitchAsym.toFixed(2)}° Lag` : 'Balanced'})`,
          share: sa.pitch || 0,
          color: '#38BDF8',
        },
        {
          domain: `Gearbox Heat & Vibration (${bearingTemp.toFixed(1)}°C, ${towerStress}/100 stress)`,
          share: thermalTotal,
          color: '#F43F5E',
        },
        {
          domain: 'Weather / Icing Gate',
          share: sa.sensorDrift || 0,
          color: '#22C55E',
        },
        {
          domain: 'Grid Curtailment',
          share: isCurtailed ? 100 : 0,
          color: '#64748B',
        },
      ];
    }

    if (residual <= 25) {
      return [
        { domain: 'Static Yaw Drift (Aligned 0.0°)', share: 0, color: '#FFB800' },
        { domain: 'Wake Shadowing (Clear Sector)', share: 0, color: '#A855F7' },
        { domain: 'Blade Pitch Asymmetry (Synchronized)', share: 0, color: '#38BDF8' },
        { domain: 'Gearbox Heat & Vibration (Nominal 58°C)', share: 0, color: '#F43F5E' },
        { domain: 'Weather / Icing Gate (Clear)', share: 0, color: '#22C55E' },
        { domain: 'Nominal Operational Baseline (100% Efficiency)', share: 100, color: '#10B981' },
      ];
    }

    // Dynamic physics weighting based on raw SCADA metrics
    const yawWeight = Math.pow(Math.sin((yawOffset * Math.PI) / 180), 2) * 100;
    const pitchWeight = (pitchAsym / 1.0) * 80;
    const wakeWeight = wakeDef * 1.5;
    const thermalWeight = Math.max(0, bearingTemp - 60) * 2 + (towerStress / 100) * 15;
    const totalWeight = yawWeight + pitchWeight + wakeWeight + thermalWeight || 1;

    const yawPct = Math.round((yawWeight / totalWeight) * 100);
    const pitchPct = Math.round((pitchWeight / totalWeight) * 100);
    const wakePct = Math.round((wakeWeight / totalWeight) * 100);
    const thermalPct = Math.max(0, 100 - (yawPct + pitchPct + wakePct));

    return [
      {
        domain: `Static Yaw Drift (${m?.relativeYawOffset != null ? (m.relativeYawOffset >= 0 ? '+' : '') + m.relativeYawOffset.toFixed(1) + '°' : '0.0°'})`,
        share: yawPct,
        color: '#FFB800',
      },
      {
        domain: `Wake Shadowing (${wakeDef > 0 ? `${wakeDef.toFixed(0)}% Deficit` : 'Clear Sector'})`,
        share: wakePct,
        color: '#A855F7',
      },
      {
        domain: `Blade Pitch Asymmetry (${pitchAsym > 0 ? `${pitchAsym.toFixed(2)}° Lag` : 'Balanced'})`,
        share: pitchPct,
        color: '#38BDF8',
      },
      {
        domain: `Gearbox Heat & Vibration (${bearingTemp.toFixed(1)}°C, ${towerStress}/100 stress)`,
        share: thermalPct,
        color: '#F43F5E',
      },
      { domain: 'Weather / Icing Gate', share: 0, color: '#22C55E' },
      { domain: 'Grid Curtailment', share: isCurtailed ? 100 : 0, color: '#64748B' },
    ];
  }, [m]);

  // Financial calculations
  const dailyKWhLost = (m?.residualKW ?? 0) * 24;
  const directEnergyLossINR = Math.round(dailyKWhLost * ppaRate);
  const drivetrainWearLossINR = m?.drivetrainWearLossINR || (m?.mechanicalStressScore ? Math.round((m.mechanicalStressScore / 100) * 6300) : 0);
  const totalDailyLossINR = directEnergyLossINR + drivetrainWearLossINR;
  const totalAnnualLossLakhINR = +((totalDailyLossINR * 365.25) / 100000).toFixed(2);

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || chatInput).trim();
    if (!text) return;

    const newMsgs = [
      ...messages,
      { sender: 'user' as const, text, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    ];
    setMessages(newMsgs);
    setChatInput('');

    setTimeout(() => {
      let reply = '';
      const q = text.toLowerCase();

      if (q.includes('why') || q.includes('bleed') || q.includes('loss') || q.includes('power')) {
        const topFactors = shapData.filter(s => s.share > 0).map(s => `• ${s.share}% ${s.domain}`).join('\n');
        reply = `6-Factor Loss Waterfall for ${currentTurbine.turbineId} (Total Deficit: -${m?.residualKW ?? 0} kW | Total Bleed: ₹${totalDailyLossINR.toLocaleString('en-IN')}/day):\n${topFactors || '• 100% Nominal Operational Baseline (0 kW Deficit)'}`;
      } else if (q.includes('recalibrat') || q.includes('angle') || q.includes('fix') || q.includes('action') || q.includes('remedy')) {
        reply = `Prescriptive Maintenance Steps for ${currentTurbine.turbineId}:
1. Ultrasonic Wind Vane Re-Zeroing: Connect calibrator to nacelle wind vane; apply ${m?.relativeYawOffset != null ? (-m.relativeYawOffset).toFixed(2) : '0.00'}° sensor drift compensation.
2. Active Wake Steering: Broadcast +6.0° yaw offset to upwind anchor PLC to deflect wake cone away from ${currentTurbine.turbineId}.
3. Hydraulic Pitch Valve Service: Bleed blade hydraulic actuator valve to eliminate the ${(m?.pitchAsymmetryDeg || 0).toFixed(2)}° pitch asymmetry.
4. Drivetrain Inspection: Draw lubrication oil sample from main bearing sump (${(m?.gearboxBearingTempC || 58).toFixed(1)}°C) and check tower accelerometers.`;
      } else if (q.includes('ticket') || q.includes('maximo') || q.includes('sap') || q.includes('dispatch')) {
        const ticketId = activeCmmsTab === 'SAP_PM' ? 'SAP-PM-2026-0841' : `MAX-${currentTurbine.turbineId}-2026-0841`;
        reply = `Ready for 1-Click Dispatch:
Formatted work order payload for ${activeCmmsTab === 'SAP_PM' ? 'SAP PM Enterprise' : 'IBM Maximo'}.
Work Order ID: ${ticketId}
Asset: ${currentTurbine.turbineId} (${currentTurbine.ratedCapacityKW || 2050} kW Senvion MM92)
GPS: ${currentTurbine.location?.lat || 52.4005}°N, ${currentTurbine.location?.lng || -0.941}°W
Severity: ${(m?.residualKW || 0) > 200 ? 'P1-CRITICAL' : (m?.residualKW || 0) > 50 ? 'P2-HIGH' : 'P3-MONITORING'} (₹${totalDailyLossINR.toLocaleString('en-IN')}/day bleed urgency)
Click below to push directly to CMMS REST gateway.`;
      } else {
        reply = `Telemetry context for ${currentTurbine.turbineId}: Wind speed ${m?.windSpeed} m/s, nacelle yaw ${m?.nacelleYaw}°, true density ${m?.airDensity || 1.238} kg/m³, tower acceleration ${m?.towerTransverseAccel || 0.12} m/s². What specific domain would you like me to inspect?`;
      }

      setMessages((prev) => [
        ...prev,
        { sender: 'assistant', text: reply, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      ]);
    }, 600);
  };

  const handleDispatchTicket = () => {
    const sysName = activeCmmsTab === 'IBM_MAXIMO' ? 'IBM Maximo' : 'SAP PM';
    const newId = activeCmmsTab === 'IBM_MAXIMO' ? `MAX-${currentTurbine.turbineId}-${Date.now().toString().slice(-4)}` : `SAP-PM-${Date.now().toString().slice(-6)}`;
    setDispatchedTickets((prev) => [
      { id: newId, system: sysName, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      ...prev,
    ]);
    setToastMessage(`Dispatched ${newId} to ${sysName} API endpoint!`);
    setTimeout(() => setToastMessage(''), 4500);
  };

  return (
    <div className="space-y-8">
      {/* View Header */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] mb-2 text-purple-400">
            <Sparkles size={14} />
            <span>Tab 3 · Conversational AI Copilot &amp; 1-Click CMMS Integration</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            Gemini Agentic Copilot &amp; Enterprise Work Orders
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl font-light">
            Conversational reasoning grounded in live 6-factor SCADA telemetry, SHAP attribution,
            and 1-click dispatch to IBM Maximo and SAP PM.
          </p>
        </div>

        {/* Turbine Selector */}
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-black/50 border border-white/10 shrink-0">
          <span className="text-xs font-mono text-slate-400 pl-2">Turbine:</span>
          <div className="flex flex-wrap gap-1">
            {turbines.slice(0, 6).map((t) => (
              <button
                key={t.turbineId}
                onClick={() => onSelectTurbine(t)}
                className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                  currentTurbine.turbineId === t.turbineId
                    ? 'bg-amber-400 text-black shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.turbineId}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Grid: Copilot Chat on Left, SHAP & CMMS on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Conversational AI Copilot Chat (6 cols) */}
        <div className="lg:col-span-6 glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col justify-between h-[650px]">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div className="flex items-center gap-2 text-xs font-mono text-white">
                <Bot size={16} className="text-purple-400" />
                <span className="font-bold">Gemini Multi-Physics Copilot</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse ml-1" />
              </div>
              <span className="text-[10px] font-mono text-slate-400">Context: {currentTurbine.turbineId} JSON Telemetry</span>
            </div>

            {/* Message History */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-2 font-mono text-xs">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-2xl max-w-[90%] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'ml-auto bg-amber-400/20 text-white border border-amber-400/40'
                      : 'mr-auto bg-black/50 text-slate-200 border border-white/10 shadow-inner'
                  }`}
                >
                  <div className="text-[10px] text-slate-400 mb-1 flex items-center justify-between font-sans">
                    <span className="font-semibold">{msg.sender === 'user' ? 'Operator' : 'Gemini Copilot'}</span>
                    <span>{msg.timestamp}</span>
                  </div>
                  <div className="whitespace-pre-line">{msg.text}</div>
                </div>
              ))}
            </div>

            {/* Quick Prompt Chips */}
            <div className="py-3 flex flex-wrap gap-1.5 border-t border-white/10 mt-3">
              {[
                `Why is ${currentTurbine.turbineId} bleeding power?`,
                `Break down the ₹3.75 PPA loss`,
                `Recommend recalibration angle`,
                `Prepare Maximo work order`,
              ].map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(chip)}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-mono bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder={`Ask copilot about ${currentTurbine.turbineId} telemetry or CMMS dispatch...`}
                className="flex-1 px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-amber-400"
              />
              <button
                onClick={() => handleSendMessage()}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-amber-400/20"
              >
                <Send size={13} />
                <span>Send</span>
              </button>
            </div>
          </div>
        </div>

        {/* SHAP Attribution & 1-Click CMMS Dispatch (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          {/* SHAP Attribution Card */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl">
            <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <Layers size={14} /> SHAP Attribution Splitter (100% of {m?.residualKW ?? 0} kW)
              </span>
              <span className="text-[11px] font-mono text-slate-400">Target: {currentTurbine.turbineId}</span>
            </div>

            <div className="space-y-3 font-mono text-xs">
              {shapData.map((s, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>{s.domain}</span>
                    <span className="font-bold text-white">{s.share}%</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${s.share}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Financial Bleed Card */}
            <div className="mt-5 p-4 rounded-2xl bg-black/40 border border-white/5 font-mono text-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-amber-300 font-semibold flex items-center gap-1">
                  <DollarSign size={13} /> ₹ PPA Financial Bleed Engine
                </span>
                <span className="text-slate-400">PPA Rate: ₹{ppaRate}/kWh</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div className="p-2.5 rounded-xl bg-white/5">
                  <span className="text-[10px] text-slate-400 block">Daily Energy Bleed</span>
                  <span className="text-base font-bold text-white">₹{directEnergyLossINR.toLocaleString('en-IN')}</span>
                  <span className="text-[10px] text-slate-400 block">({dailyKWhLost.toLocaleString()} kWh)</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5">
                  <span className="text-[10px] text-slate-400 block">Drivetrain Wear Accrual</span>
                  <span className="text-base font-bold text-rose-400">₹{drivetrainWearLossINR.toLocaleString('en-IN')}</span>
                  <span className="text-[10px] text-slate-400 block">Bearing / gear stress</span>
                </div>
              </div>
              <div className="mt-3 pt-2 border-t border-white/10 flex justify-between items-center">
                <span className="text-slate-300 font-semibold">Annualized Bleed:</span>
                <span className="text-base font-black text-amber-300">₹{totalAnnualLossLakhINR} Lakh / year</span>
              </div>
            </div>
          </div>

          {/* 1-Click CMMS Ticket Push (IBM Maximo / SAP PM) */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl">
            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <ClipboardCheck size={14} /> 1-Click CMMS Dispatch Engine
              </span>

              {/* System Switch */}
              <div className="flex gap-1 bg-black/50 p-1 rounded-xl border border-white/10 text-xs font-mono">
                <button
                  onClick={() => setActiveCmmsTab('IBM_MAXIMO')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    activeCmmsTab === 'IBM_MAXIMO' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'
                  }`}
                >
                  IBM Maximo
                </button>
                <button
                  onClick={() => setActiveCmmsTab('SAP_PM')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    activeCmmsTab === 'SAP_PM' ? 'bg-purple-500 text-white font-bold' : 'text-slate-400'
                  }`}
                >
                  SAP PM
                </button>
              </div>
            </div>

            {/* Ticket Preview Card */}
            <div className="p-4 rounded-2xl bg-black/50 border border-white/10 font-mono text-xs space-y-2">
              <div className="flex justify-between text-slate-300">
                <span>System Endpoint:</span>
                <span className="text-white font-bold">
                  {activeCmmsTab === 'IBM_MAXIMO' ? '/maximo/oslc/os/mxwo' : 'BAPI_ALM_ORDER_MAINTAIN'}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Asset Target:</span>
                <span className="text-white font-bold">ASSET-{currentTurbine.turbineId} (Kelmarsh WTG)</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Failure Mode:</span>
                <span className="text-rose-400 font-bold">
                  AERO_YAW_DRIFT_{m?.relativeYawOffset}° + PITCH_ASYM_{m?.pitchAsymmetryDeg}°
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Financial Impact:</span>
                <span className="text-amber-300 font-bold">₹{totalDailyLossINR.toLocaleString('en-IN')} / day</span>
              </div>
            </div>

            {/* Dispatch Action Button */}
            <div className="mt-4 flex gap-3">
              <button
                onClick={handleDispatchTicket}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-mono text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-black transition-all cursor-pointer shadow-lg shadow-emerald-400/20"
              >
                <Zap size={14} />
                <span>1-Click Push to {activeCmmsTab === 'IBM_MAXIMO' ? 'IBM Maximo' : 'SAP PM'}</span>
              </button>
            </div>

            {/* Toast Notification */}
            {toastMessage && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center gap-2"
              >
                <CheckCircle2 size={14} />
                <span>{toastMessage}</span>
              </motion.div>
            )}

            {/* Dispatched History */}
            <div className="mt-4 pt-3 border-t border-white/10 text-[11px] font-mono text-slate-400">
              <span className="block mb-1.5 uppercase font-semibold text-slate-500">Recent Dispatches:</span>
              <div className="space-y-1">
                {dispatchedTickets.map((t, idx) => (
                  <div key={idx} className="flex justify-between items-center text-slate-300">
                    <span>{t.id} ({t.system})</span>
                    <span className="text-slate-500">{t.time} · SENT</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
