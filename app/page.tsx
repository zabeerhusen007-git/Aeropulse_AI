'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Navbar from '../components/navigation/Navbar';
import HeroSection from '../components/landing/HeroSection';
import AeroPulseJourney from '../components/landing/AeroPulseJourney';
import TechnologySection from '../components/landing/TechnologySection';
import FinalCTA from '../components/landing/FinalCTA';
import ScrollReveal from '../components/common/ScrollReveal';
import TelemetryScrollSpy from '../components/common/TelemetryScrollSpy';
import { useTheme } from '../lib/theme-context';

// Dynamic import with SSR disabled for 3D Digital Twin
const InteractiveTurbine = dynamic(
  () => import('../components/landing/InteractiveTurbine'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-96 w-full items-center justify-center bg-[#08090C]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
          <span className="text-xs font-mono uppercase tracking-[0.2em] text-amber-300">
            Loading Interactive Digital Twin...
          </span>
        </div>
      </div>
    ),
  }
);

// Dynamic import with SSR disabled for Command Center Dashboard
const Dashboard = dynamic(() => import('../components/Dashboard'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-[#08090C] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
        <span className="text-xs font-mono uppercase tracking-[0.2em] text-amber-300">
          Loading Aerospace Command Center...
        </span>
      </div>
    </div>
  ),
});

// Dynamic import with SSR disabled for Wind Blade Cursor
const WindBladeCursor = dynamic(
  () => import('../components/common/WindBladeCursor'),
  { ssr: false }
);

// Dynamic import with SSR disabled for Interactive GPU Wind Streamline & Curl-Noise Field
const WindParticleField = dynamic(
  () => import('../components/common/WindParticleField'),
  { ssr: false }
);

export default function Page() {
  const [activeMode, setActiveMode] = useState<'showcase' | 'command-center'>('showcase');
  const [initialDashboardTab, setInitialDashboardTab] = useState<string>('Farm GPS & Wake Steering');
  const [isDollyTransitioning, setIsDollyTransitioning] = useState<boolean>(false);
  const { config } = useTheme();

  const triggerCinematicDolly = (targetTab?: string, fullScreen: boolean = false) => {
    setIsDollyTransitioning(true);
    if (targetTab) setInitialDashboardTab(targetTab);

    setTimeout(() => {
      if (fullScreen) {
        setActiveMode('command-center');
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        const el = document.getElementById('command-center');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          setActiveMode('command-center');
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      }
      setTimeout(() => {
        setIsDollyTransitioning(false);
      }, 220);
    }, 200);
  };

  const handleEnterCommandCenter = (section?: string) => {
    triggerCinematicDolly(section, false);
  };

  const handleExpandFullScreen = (section?: string) => {
    triggerCinematicDolly(section, true);
  };

  const handleBackToShowcase = () => {
    setIsDollyTransitioning(true);
    setTimeout(() => {
      setActiveMode('showcase');
      window.scrollTo({ top: 0, behavior: 'instant' });
      setTimeout(() => {
        setIsDollyTransitioning(false);
      }, 200);
    }, 200);
  };

  if (activeMode === 'command-center') {
    return (
      <>
        <WindParticleField />
        <WindBladeCursor />

        {/* Fast GPU View Transition Overlay */}
        {isDollyTransitioning && (
          <div className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center bg-[#08090C]/90 transition-opacity duration-200">
            <div className="h-9 w-9 rounded-full border-2 border-amber-400 border-t-transparent animate-spin mb-3" />
            <div className="text-xs font-medium text-slate-200 tracking-wide">
              Loading Command Center...
            </div>
          </div>
        )}

        <Dashboard
          initialView={initialDashboardTab}
          onBackToPresentation={handleBackToShowcase}
          embedded={false}
        />
      </>
    );
  }

  return (
    <div
      className="min-h-screen text-[#E2F1FF] transition-colors duration-200 relative"
      style={{ backgroundColor: config.colors.bg }}
    >
      {/* INTERACTIVE GPU WIND STREAMLINE & CURL-NOISE FIELD */}
      <WindParticleField />

      {/* AERODYNAMIC WIND TURBINE BLADE CURSOR */}
      <WindBladeCursor />

      {/* Fast GPU View Transition Overlay */}
      {isDollyTransitioning && (
        <div className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center bg-[#08090C]/90 transition-opacity duration-200">
          <div className="h-9 w-9 rounded-full border-2 border-amber-400 border-t-transparent animate-spin mb-3" />
          <div className="text-xs font-medium text-slate-200 tracking-wide">
            Syncing Fleet Telemetry...
          </div>
        </div>
      )}

      {/* GLOBAL NAVBAR */}
      <Navbar
        onEnterCommandCenter={handleEnterCommandCenter}
        isDashboardActive={false}
      />

      {/* FLOATING AEROSPACE TELEMETRY SCROLL SPY */}
      <TelemetryScrollSpy />

      {/* HERO SECTION WITH APPLE-STYLE EXPLODED VIEW SCROLL 3D TURBINE */}
      <section id="hero" className="relative z-10">
        <HeroSection onEnterCommandCenter={() => handleEnterCommandCenter('Farm GPS & Wake Steering')} />
      </section>

      {/* AEROPULSE AI UNIFIED OPERATOR JOURNEY */}
      <div className="relative z-10">
        <AeroPulseJourney />
      </div>

      {/* TECHNOLOGY SECTION (DETECT, UNDERSTAND, RECOVER) */}
      <div className="relative z-10">
        <TechnologySection onEnterCommandCenter={handleEnterCommandCenter} />
      </div>

      {/* INTERACTIVE 3D TURBINE DIGITAL TWIN LABORATORY */}
      <div className="relative z-10">
        <ScrollReveal delay={0.1}>
          <InteractiveTurbine />
        </ScrollReveal>
      </div>

      {/* EMBEDDED COMMAND CENTER SUITE */}
      <section
        id="command-center"
        className="relative z-10 py-20 border-t transition-colors duration-200"
        style={{
          backgroundColor: config.colors.bg,
          borderColor: `${config.colors.primary}20`,
        }}
      >
        <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white [text-wrap:balance]">
              Fleet Operations Command Center
            </h2>
            <p className="text-sm text-slate-300 mt-1.5 [text-wrap:pretty]">
              Farm GPS wake topology, 6-factor multi-physics engine, AI copilot, and CMMS work-order dispatch.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleExpandFullScreen(initialDashboardTab)}
            style={{
              background: config.colors.buttonBg,
              color: config.colors.buttonText,
              boxShadow: config.colors.buttonGlow,
            }}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold tracking-tight border border-white/30 shadow-xl transition-transform duration-200 hover:scale-[1.03] hover:brightness-110 cursor-pointer shrink-0"
          >
            <span>Open Full-Screen Suite</span>
          </button>
        </ScrollReveal>

        <ScrollReveal delay={0.1} className="rounded-2xl border border-white/10 overflow-hidden shadow-2xl max-w-7xl mx-auto">
          <Dashboard
            initialView={initialDashboardTab}
            onBackToPresentation={() => handleEnterCommandCenter('Farm GPS & Wake Steering')}
            embedded={true}
          />
        </ScrollReveal>
      </section>

      {/* FINAL CALL TO ACTION & FOOTER */}
      <ScrollReveal delay={0.1}>
        <FinalCTA onEnterCommandCenter={handleEnterCommandCenter} />
      </ScrollReveal>
    </div>
  );
}
