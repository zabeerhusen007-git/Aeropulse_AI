'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../lib/theme-context';

interface SectionTarget {
  id: string;
  label: string;
  code: string;
  metric: string;
}

const sections: SectionTarget[] = [
  { id: 'hero', label: '3D Overview', code: 'SEC-01', metric: 'Digital Twin · Exploded View' },
  { id: 'aeropulse-console', label: 'Operational View', code: 'SEC-02', metric: 'KWF1–KWF6 · Wake Steering' },
  { id: 'technology-story', label: 'Aerodynamic Science', code: 'SEC-03', metric: 'Cubic Cosine · ML Residuals' },
  { id: 'interactive-turbine', label: 'Interactive Twin', code: 'SEC-04', metric: 'Pitch & RPM Lab' },
  { id: 'command-center', label: 'Command Center', code: 'SEC-05', metric: '9 Operational Suites' },
];

export default function TelemetryScrollSpy() {
  const { config } = useTheme();
  const [activeId, setActiveId] = useState<string>('hero');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const railRef = useRef<HTMLDivElement>(null);

  // High-precision, zero-stutter viewport section tracker
  const updateActiveSection = useCallback(() => {
    // 1. If scrolled to the very bottom, snap to Command Center
    const isBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 95;
    if (isBottom) {
      setActiveId('command-center');
      return;
    }

    // 2. Measure actual viewport position via getBoundingClientRect()
    const triggerY = window.innerHeight * 0.45;
    let bestId = sections[0].id;

    for (const sec of sections) {
      const el =
        document.getElementById(sec.id) ||
        (sec.id === 'aeropulse-console' ? document.getElementById('aeropulse-unified-journey') : null);
      if (el) {
        const rect = el.getBoundingClientRect();
        // Section is considered active if its top has crossed triggerY and bottom is still on screen
        if (rect.top <= triggerY && rect.bottom > 80) {
          bestId = sec.id;
        }
      }
    }
    setActiveId(bestId);
  }, []);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          updateActiveSection();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    // Initial sync
    updateActiveSection();

    return () => window.removeEventListener('scroll', onScroll);
  }, [updateActiveSection]);

  const scrollToSection = (id: string) => {
    const el =
      document.getElementById(id) ||
      (id === 'aeropulse-console' ? document.getElementById('aeropulse-unified-journey') : null);
    if (el) {
      setActiveId(id);
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Glider target: smoothly tracks hovered item if cursor is inside rail, else locks to active scrolled section
  const currentGliderId = hoveredId || activeId;
  const activeIndex = sections.findIndex((s) => s.id === activeId);

  return (
    <div
      ref={railRef}
      onMouseLeave={() => setHoveredId(null)}
      className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-40 hidden md:flex flex-col items-center select-none"
    >
      {/* Outer Sleek Glass Capsule */}
      <div
        className="relative flex flex-col items-center gap-3 p-2.5 rounded-full border shadow-2xl transition-colors duration-200"
        style={{
          backgroundColor: `${config.colors.bg}F5`,
          borderColor: `${config.colors.primary}35`,
        }}
      >
        {/* Subtle Vertical Flow Rail Line */}
        <div className="absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-[1.5px] bg-white/10 pointer-events-none rounded-full overflow-hidden">
          {/* Active Lit Progress Trace */}
          <div
            className="w-full transition-[height] duration-200"
            style={{
              height: `${((activeIndex + 1) / sections.length) * 100}%`,
              background: `linear-gradient(to bottom, ${config.colors.primaryLight}, ${config.colors.primary})`,
            }}
          />
        </div>

        {sections.map((sec) => {
          const isHovered = hoveredId === sec.id;
          const isGlidingTarget = currentGliderId === sec.id;

          return (
            <div
              key={sec.id}
              className="relative flex items-center justify-center"
              onMouseEnter={() => setHoveredId(sec.id)}
            >
              {/* Floating Gliding Tooltip Pill */}
              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    layoutId="telemetryTooltip"
                    initial={{ opacity: 0, x: 10, scale: 0.96 }}
                    animate={{ opacity: 1, x: -14, scale: 1 }}
                    exit={{ opacity: 0, x: 8, scale: 0.96 }}
                    transition={{
                      type: 'spring',
                      stiffness: 500,
                      damping: 34,
                      mass: 0.5,
                    }}
                    onClick={() => scrollToSection(sec.id)}
                    className="absolute right-full whitespace-nowrap px-3.5 py-2 rounded-xl border shadow-2xl text-xs z-50 flex items-center gap-2 cursor-pointer pointer-events-auto hover:brightness-110"
                    style={{
                      backgroundColor: `${config.colors.bg}FA`,
                      borderColor: `${config.colors.primary}45`,
                      willChange: 'transform, opacity',
                    }}
                  >
                    <span className="font-semibold text-white">{sec.label}</span>
                    <span className="text-xs text-slate-300">
                      · {sec.metric}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Dot Button */}
              <button
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className="relative h-7 w-7 flex items-center justify-center rounded-full transition-all cursor-pointer group"
                aria-label={`Scroll to ${sec.label}`}
              >
                {/* Silky Gliding Halo Pill (Springs smoothly to hovered or active dot) */}
                {isGlidingTarget && (
                  <motion.div
                    layoutId="spyGliderRing"
                    className="absolute inset-0 rounded-full border-2 pointer-events-none"
                    style={{
                      borderColor: config.colors.primary,
                      backgroundColor: `${config.colors.primary}18`,
                      boxShadow: `0 0 16px ${config.colors.primary}75, inset 0 0 8px ${config.colors.primary}40`,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 480,
                      damping: 30,
                      mass: 0.7,
                    }}
                  />
                )}

                {/* Dot Element */}
                <span
                  className="rounded-full transition-all duration-200 pointer-events-none z-10"
                  style={{
                    width: isGlidingTarget ? '9px' : '4.5px',
                    height: isGlidingTarget ? '9px' : '4.5px',
                    backgroundColor: isGlidingTarget
                      ? config.colors.primaryLight
                      : 'rgba(255,255,255,0.3)',
                    boxShadow: isGlidingTarget
                      ? `0 0 10px ${config.colors.primaryLight}, 0 0 4px #FFFFFF`
                      : undefined,
                  }}
                />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
