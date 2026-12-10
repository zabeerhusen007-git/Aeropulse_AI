'use client';

import { ArrowRight, Cpu, Radio, Shield, Sparkles, Wind } from 'lucide-react';
import { useTheme } from '../../lib/theme-context';

interface FinalCTAProps {
  onEnterCommandCenter: (section?: string) => void;
}

export default function FinalCTA({ onEnterCommandCenter }: FinalCTAProps) {
  const { config } = useTheme();

  return (
    <footer
      className="relative border-t border-white/10 overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: config.colors.bg }}
    >
      <div className="pointer-events-none absolute bottom-0 inset-x-0 h-96 bg-gradient-to-t from-black to-transparent" />

      {/* CALL TO ACTION CONTAINER */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-28 text-center">
        <h2 className="font-display text-4xl sm:text-6xl font-extrabold text-white tracking-tight [text-wrap:balance]">
          RECOVER UP TO 3.8% LOST
          <br />
          <span className={`text-transparent bg-clip-text bg-gradient-to-r ${config.colors.textGradient}`}>
            ANNUAL WIND PRODUCTION.
          </span>
        </h2>

        <p className="mt-5 max-w-2xl mx-auto text-base sm:text-lg text-slate-300 leading-relaxed [text-wrap:pretty]">
          Detect yaw misalignment earlier, benchmark true capacity, and dispatch field technicians before losses compound.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <button
            type="button"
            onClick={() => onEnterCommandCenter()}
            style={{
              background: config.colors.buttonBg,
              color: config.colors.buttonText,
              boxShadow: config.colors.buttonGlow,
            }}
            className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-xl px-8 py-4 text-sm font-bold tracking-tight border border-white/35 shadow-2xl transition-transform duration-200 hover:scale-[1.03] hover:brightness-110 cursor-pointer"
          >
            <Cpu size={17} style={{ color: config.colors.buttonText }} className="stroke-[2.25]" />
            <span>Open Command Center</span>
            <ArrowRight
              size={16}
              style={{ color: config.colors.buttonText }}
              className="transition-transform duration-200 group-hover:translate-x-1 stroke-[2.25]"
            />
          </button>
        </div>

        {/* VERIFIED BENCHMARKS */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-5 max-w-4xl mx-auto border-t border-white/10 pt-10 text-left">
          <div className="glass-card rounded-xl p-4">
            <div className="text-2xl font-display font-mono tabular-nums font-bold text-white">2.05 MW</div>
            <div className="text-xs text-slate-300 mt-1">Senvion MM92 Baseline</div>
          </div>
          <div className="glass-card rounded-xl p-4">
            <div
              className="text-2xl font-display font-mono tabular-nums font-bold"
              style={{ color: config.colors.primaryLight }}
            >
              0.9977
            </div>
            <div className="text-xs text-slate-300 mt-1">XGBoost Test R²</div>
          </div>
          <div className="glass-card rounded-xl p-4">
            <div className="text-2xl font-display font-mono tabular-nums font-bold text-white">30s</div>
            <div className="text-xs text-slate-300 mt-1">Telemetry Polling Stream</div>
          </div>
          <div className="glass-card rounded-xl p-4">
            <div
              className="text-2xl font-display font-mono tabular-nums font-bold"
              style={{ color: config.colors.secondary }}
            >
              90+
            </div>
            <div className="text-xs text-slate-300 mt-1">Auto-Dispatch Stress Score</div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div
        className="relative border-t border-white/10"
        style={{ backgroundColor: `${config.colors.bg}` }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            {/* Col 1: Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-3">
                <div
                  className="grid h-9 w-9 place-items-center rounded-xl border"
                  style={{
                    backgroundColor: `${config.colors.primary}18`,
                    borderColor: `${config.colors.primary}35`,
                    color: config.colors.primary,
                  }}
                >
                  <Wind size={18} />
                </div>
                <div>
                  <div className="font-display font-bold text-sm tracking-wide text-white">
                    INVISIBLE DRAG
                  </div>
                  <div className="text-xs text-slate-400">
                    Wind Intelligence
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-300 leading-relaxed">
                Aerodynamic yaw diagnostics and physics-guided machine learning for utility-scale wind farms.
              </p>
            </div>

            {/* Col 2: Navigation */}
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-200 font-semibold mb-4">
                Command Center
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                <li>
                  <button onClick={() => onEnterCommandCenter('Fleet Overview')} className="hover:text-white transition-colors cursor-pointer">
                    Fleet Overview
                  </button>
                </li>
                <li>
                  <button onClick={() => onEnterCommandCenter('AI Diagnostics')} className="hover:text-white transition-colors cursor-pointer">
                    AI Power Curve Diagnostics
                  </button>
                </li>
                <li>
                  <button onClick={() => onEnterCommandCenter('Wind Simulator')} className="hover:text-white transition-colors cursor-pointer">
                    Wind Scenario Simulator
                  </button>
                </li>
                <li>
                  <button onClick={() => onEnterCommandCenter('Maintenance Queue')} className="hover:text-white transition-colors cursor-pointer">
                    Ranked Maintenance Queue
                  </button>
                </li>
                <li>
                  <button onClick={() => onEnterCommandCenter('Crew Tracking')} className="hover:text-white transition-colors cursor-pointer">
                    Crew Tracking &amp; Dispatch
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3: Technology Stack */}
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-200 font-semibold mb-4">
                System Stack
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                <li>Next.js 15 &amp; React 19</li>
                <li>Three.js &amp; React Three Fiber</li>
                <li>MongoDB Telemetry Storage</li>
                <li>Python XGBoost Baseline Service</li>
                <li>Tailwind CSS &amp; Framer Motion</li>
              </ul>
            </div>

            {/* Col 4: Methodology */}
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-200 font-semibold mb-4">
                Methodology
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                SCADA telemetry uses historical archives unless a live ingestion broker is connected. The XGBoost model estimates expected power baselines for diagnostic triage and does not actuate turbine hardware directly.
              </p>
            </div>
          </div>

          <div className="mt-10 border-t border-white/5 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400">
            <div>© {new Date().getFullYear()} Invisible Drag Intelligence</div>
            <div className="mt-2 sm:mt-0 font-mono text-slate-400">
              IEC-61400-25 SCADA Schema
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
