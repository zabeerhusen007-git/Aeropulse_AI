'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { ArrowDown, ArrowRight, Cpu } from 'lucide-react';
import { useTheme } from '../../lib/theme-context';

const TurbineScrollExperience = dynamic(
  () => import('./TurbineScrollExperience'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#08090C]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
          <span className="text-xs font-medium tracking-wide text-slate-300">
            Loading 3D Turbine Twin...
          </span>
        </div>
      </div>
    ),
  }
);

interface HeroSectionProps {
  onEnterCommandCenter: () => void;
}

export default function HeroSection({ onEnterCommandCenter }: HeroSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);

  // Direct DOM refs for zero-React-render 60-120fps scroll animation
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const dissolveRadialRef = useRef<HTMLDivElement>(null);
  const dissolveSolidRef = useRef<HTMLDivElement>(null);
  const heroOverlayRef = useRef<HTMLDivElement>(null);
  const scrollIndicatorRef = useRef<HTMLDivElement>(null);
  const telemetryPillRef = useRef<HTMLDivElement>(null);
  const telemetryDotRef = useRef<HTMLSpanElement>(null);
  const telemetryLabelRef = useRef<HTMLSpanElement>(null);
  const telemetryPctRef = useRef<HTMLSpanElement>(null);
  const exitCueRef = useRef<HTMLDivElement>(null);

  const { config } = useTheme();

  // Zero-re-render 60-120fps scroll loop driving both Three.js ref and DOM layers
  useEffect(() => {
    let rafId = 0;
    let needsSync = true;

    const applyProgress = () => {
      needsSync = false;
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const totalDist = containerRef.current.offsetHeight - window.innerHeight;
      const p = totalDist > 0 ? Math.min(1, Math.max(0, -rect.top / totalDist)) : 0;
      scrollProgressRef.current = p;

      const heroTextOpacity = Math.max(0, 1 - p * 3.2);
      const exitDissolve = Math.max(0, Math.min(1, (p - 0.78) / 0.18));
      const solidDissolve = Math.max(0, Math.min(1, (p - 0.90) / 0.10));
      const exitCueOpacity =
        Math.max(0, Math.min(1, (p - 0.74) * 6)) *
        Math.max(0, 1 - (p - 0.96) * 20);

      if (canvasWrapperRef.current) {
        canvasWrapperRef.current.style.opacity = (1 - exitDissolve * 0.85).toFixed(4);
      }
      if (dissolveRadialRef.current) {
        dissolveRadialRef.current.style.opacity = exitDissolve.toFixed(4);
      }
      if (dissolveSolidRef.current) {
        dissolveSolidRef.current.style.opacity = solidDissolve.toFixed(4);
      }
      if (heroOverlayRef.current) {
        heroOverlayRef.current.style.opacity = heroTextOpacity.toFixed(4);
        heroOverlayRef.current.style.transform = `translate3d(0, ${(-p * 60).toFixed(1)}px, 0)`;
        heroOverlayRef.current.style.pointerEvents = heroTextOpacity > 0.08 ? 'auto' : 'none';
      }
      if (scrollIndicatorRef.current) {
        scrollIndicatorRef.current.style.opacity = heroTextOpacity.toFixed(4);
      }
      if (telemetryPillRef.current) {
        telemetryPillRef.current.style.opacity = Math.max(0, 1 - exitDissolve * 2).toFixed(4);
      }
      if (telemetryDotRef.current) {
        telemetryDotRef.current.style.backgroundColor =
          p > 0.45 ? config.colors.moonColor : config.colors.primary;
      }
      if (telemetryLabelRef.current) {
        const nextLabel =
          p < 0.22
            ? 'Assembled Twin'
            : p < 0.65
            ? 'Drivetrain Exploded View'
            : p < 0.88
            ? 'Reassembly'
            : 'Fleet Harmonized';
        if (telemetryLabelRef.current.textContent !== nextLabel) {
          telemetryLabelRef.current.textContent = nextLabel;
        }
      }
      if (telemetryPctRef.current) {
        const pctText = `${Math.round(p * 100)}%`;
        if (telemetryPctRef.current.textContent !== pctText) {
          telemetryPctRef.current.textContent = pctText;
        }
      }
      if (exitCueRef.current) {
        exitCueRef.current.style.opacity = exitCueOpacity.toFixed(4);
        exitCueRef.current.style.transform = `translate3d(0, ${((1 - p) * 45).toFixed(1)}px, 0)`;
      }
    };

    const handleScroll = () => {
      if (!needsSync) {
        needsSync = true;
        rafId = window.requestAnimationFrame(applyProgress);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    applyProgress();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [config.colors.moonColor, config.colors.primary]);

  const scrollToNext = () => {
    const el =
      document.getElementById('aeropulse-console') ||
      document.getElementById('aeropulse-unified-journey') ||
      document.getElementById('command-center');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-[340vh] w-full"
      style={{ backgroundColor: config.colors.bg }}
    >
      {/* Sticky Fullscreen 3D Viewport */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Scenic 3D Viewport with Mountains, Sun/Moon & Exploding Turbine */}
        <div
          ref={canvasWrapperRef}
          className="absolute inset-0 z-0 will-change-[opacity]"
        >
          <TurbineScrollExperience scrollProgressRef={scrollProgressRef} />
        </div>

        {/* Vignettes for Foreground Text Readability */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-32 z-10"
          style={{
            background: `linear-gradient(to bottom, ${config.colors.bg}CC 0%, ${config.colors.bg}4D 60%, transparent 100%)`,
          }}
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 z-10"
          style={{
            background: `linear-gradient(to top, ${config.colors.bg}FF 0%, ${config.colors.bg}B3 50%, transparent 100%)`,
          }}
        />

        {/* Scroll-Driven Smooth Dissolve Overlays */}
        <div
          ref={dissolveRadialRef}
          className="pointer-events-none absolute inset-0 z-15 will-change-[opacity]"
          style={{
            opacity: 0,
            background: `radial-gradient(circle at 50% 65%, transparent 0%, ${config.colors.bg}CC 55%, ${config.colors.bg} 95%)`,
          }}
        />
        <div
          ref={dissolveSolidRef}
          className="pointer-events-none absolute inset-0 z-16 will-change-[opacity]"
          style={{
            opacity: 0,
            backgroundColor: config.colors.bg,
          }}
        />

        {/* Hero Headline & Primary Product Actions */}
        <div
          ref={heroOverlayRef}
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-start px-6 sm:px-12 md:px-16 lg:px-24 will-change-[transform,opacity]"
        >
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight text-white leading-[0.96] [text-wrap:balance]">
              DETECT YAW DRIFT.
              <br />
              <span className={`text-transparent bg-clip-text bg-gradient-to-r ${config.colors.textGradient}`}>
                RECOVER LOST
              </span>
              <br />
              <span className="text-slate-300 font-semibold">WIND POWER.</span>
            </h1>

            <p className="mt-6 max-w-lg text-sm sm:text-base text-slate-300 leading-relaxed [text-wrap:pretty]">
              Identify hidden nacelle misalignment in 10-minute SCADA data, quantify daily MWh and revenue losses, and steer wake cones away from downstream turbines.
            </p>

            {/* Clear CTA Hierarchy */}
            <div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToNext}
                style={{
                  background: config.colors.buttonBg,
                  color: config.colors.buttonText,
                  boxShadow: config.colors.buttonGlow,
                }}
                className="group inline-flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-sm font-bold tracking-tight border border-white/30 shadow-xl transition-transform duration-200 hover:scale-[1.03] hover:brightness-110 cursor-pointer"
              >
                <span>Explore Live Fleet</span>
                <ArrowRight
                  size={16}
                  style={{ color: config.colors.buttonText }}
                  className="transition-transform duration-200 group-hover:translate-x-1 stroke-[2.25]"
                />
              </button>

              <button
                type="button"
                onClick={onEnterCommandCenter}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0C0F16]/85 px-6 py-3.5 text-sm font-medium text-slate-200 transition-colors duration-200 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Cpu size={16} style={{ color: config.colors.primary }} />
                <span>Open Command Center</span>
              </button>
            </div>
          </div>
        </div>

        {/* Clean Scroll Indicator */}
        <div
          ref={scrollIndicatorRef}
          className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 will-change-[opacity]"
        >
          <span className="text-xs font-medium tracking-wide text-slate-300">
            Scroll to inspect drivetrain
          </span>
          <div className="grid h-7 w-7 place-items-center rounded-full border border-white/15 bg-black/50">
            <ArrowDown size={13} style={{ color: config.colors.primary }} />
          </div>
        </div>

        {/* Compact Stage Readout (Bottom Right) */}
        <div
          ref={telemetryPillRef}
          className="pointer-events-none absolute bottom-8 right-6 sm:right-10 z-20 hidden sm:flex items-center will-change-[opacity]"
        >
          <div className="rounded-xl border border-white/10 bg-[#0A0D14]/90 px-3.5 py-1.5 text-xs text-slate-300 flex items-center gap-2.5 shadow-xl">
            <span
              ref={telemetryDotRef}
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: config.colors.primary }}
            />
            <span ref={telemetryLabelRef} className="text-white font-medium">
              Assembled Twin
            </span>
            <span className="text-white/20">|</span>
            <span
              ref={telemetryPctRef}
              style={{ color: config.colors.primaryLight }}
              className="font-mono tabular-nums font-bold"
            >
              0%
            </span>
          </div>
        </div>

        {/* Clean Transition Cue to Fleet Operations */}
        <div
          ref={exitCueRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-25 flex flex-col items-center justify-center text-center px-6 will-change-[transform,opacity]"
        >
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white [text-wrap:balance]">
            5-Layer Multi-Physics &amp; Wake Diagnostics
          </h2>
          <p className="text-sm text-slate-300 mt-2 max-w-md [text-wrap:pretty]">
            Validated across Kelmarsh SCADA, Open-Meteo weather truth, and Hill of Towie LiDAR benchmarks.
          </p>
        </div>
      </div>
    </div>
  );
}
