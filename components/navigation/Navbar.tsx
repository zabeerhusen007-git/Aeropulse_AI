'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Flame,
  Menu,
  MousePointer2,
  Radar,
  Sun,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { useTheme, ThemeId } from '../../lib/theme-context';

interface NavbarProps {
  onEnterCommandCenter: (section?: string) => void;
  isDashboardActive?: boolean;
}

export default function Navbar({
  onEnterCommandCenter,
  isDashboardActive = false,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { theme, setTheme, config, cursorMode, setCursorMode } = useTheme();

  // Throttled scroll state
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Outside click handler to cleanly close the theme menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setThemeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { label: 'Overview', href: '#hero', action: () => scrollToId('hero') },
    { label: 'Operational View', href: '#aeropulse-console', action: () => scrollToId('aeropulse-console') },
    { label: 'Science', href: '#technology-story', action: () => scrollToId('technology-story') },
    { label: 'Interactive Twin', href: '#interactive-turbine', action: () => scrollToId('interactive-turbine') },
    { label: 'Command Center', href: '#command-center', action: () => onEnterCommandCenter('Farm GPS & Wake Steering') },
  ];

  const scrollToId = (id: string) => {
    setMobileMenuOpen(false);
    const element =
      document.getElementById(id) ||
      document.getElementById(id.replace('-unified-journey', '-console')) ||
      document.getElementById(id.replace('-console', '-unified-journey'));
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const themeOptions: { id: ThemeId; label: string; desc: string; previewColor: string }[] = [
    { id: 'kinetic', label: 'Industrial Amber', desc: 'High-contrast safety amber', previewColor: '#FFB800' },
    { id: 'nordic', label: 'Nordic Glacial Cyan', desc: 'North Sea arctic cyan', previewColor: '#00E5FF' },
    { id: 'stealth', label: 'Cyber Ultraviolet', desc: 'Ultraviolet radar palette', previewColor: '#A855F7' },
    { id: 'dusk', label: 'Tehachapi Crimson', desc: 'Sunset crimson flare', previewColor: '#F43F5E' },
  ];

  const renderThemeIcon = (id: ThemeId, color: string) => {
    switch (id) {
      case 'nordic':
        return <Waves size={13} style={{ color }} />;
      case 'stealth':
        return <Radar size={13} style={{ color }} />;
      case 'dusk':
        return <Flame size={13} style={{ color }} />;
      case 'kinetic':
      default:
        return <Sun size={13} style={{ color }} />;
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled || isDashboardActive
            ? 'backdrop-blur-xl border-b shadow-2xl py-3.5'
            : 'bg-transparent py-5'
        }`}
        style={{
          backgroundColor: scrolled || isDashboardActive ? `${config.colors.bg}E6` : 'transparent',
          borderColor: scrolled || isDashboardActive ? `${config.colors.primary}25` : 'transparent',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {/* BRAND LOGO */}
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                scrollToId('hero');
              }}
              className="group flex items-center gap-3 cursor-pointer"
            >
              {/* Dynamic theme turbine symbol */}
              <div
                className="relative grid h-10 w-10 place-items-center rounded-xl border transition-transform duration-300 group-hover:scale-105"
                style={{
                  backgroundColor: `${config.colors.primary}18`,
                  borderColor: `${config.colors.primary}45`,
                  boxShadow: `0 0 20px ${config.colors.primary}30`,
                }}
              >
                <svg
                  className="w-5 h-5 transition-transform duration-700 ease-out group-hover:rotate-180"
                  style={{ color: config.colors.primary }}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="2.5" fill={config.colors.primary} />
                  <path d="M12 9.5V2.5C12 2.5 14 4.5 14.5 7C14.8 8.5 13.5 9.5 12 9.5Z" />
                  <path d="M14.2 13.2L20.2 16.7C20.2 16.7 18.7 18.7 16.2 18.2C14.7 17.9 14.2 16.2 14.2 13.2Z" />
                  <path d="M9.8 13.2L3.8 16.7C3.8 16.7 5.3 18.7 7.8 18.2C9.3 17.9 9.8 16.2 9.8 13.2Z" />
                </svg>
              </div>

              <div>
                <div className="font-display font-extrabold tracking-wider text-sm sm:text-base text-white">
                  INVISIBLE DRAG
                </div>
                <div className="text-[11px] tracking-wide text-slate-400 -mt-0.5">
                  Wind Intelligence
                </div>
              </div>
            </a>

            {/* DESKTOP NAVIGATION LINKS */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
              {navLinks.map((item) => (
                <button
                  type="button"
                  key={item.label}
                  onClick={item.action}
                  className="relative rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-all duration-150 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* RIGHT SIDE ACTIONS: THEME SELECTOR + STATUS + CTA */}
            <div className="flex items-center gap-3">
              {/* THEME PICKER DROPDOWN */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setThemeDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition-colors cursor-pointer hover:brightness-110"
                  style={{
                    backgroundColor: `${config.colors.primary}15`,
                    borderColor: `${config.colors.primary}40`,
                    color: config.colors.primaryLight,
                  }}
                  title="Switch color palette & cursor mode"
                >
                  {renderThemeIcon(theme, config.colors.primary)}
                  <span className="hidden sm:inline text-xs font-medium text-white">
                    {themeOptions.find((o) => o.id === theme)?.label}
                  </span>
                  <ChevronDown
                    size={12}
                    className={`transition-transform duration-200 ${
                      themeDropdownOpen ? 'rotate-180' : ''
                    }`}
                    style={{ color: config.colors.primaryLight }}
                  />
                </button>

                <AnimatePresence>
                  {themeDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#090C12] border p-2 shadow-2xl z-50 text-xs"
                      style={{
                        borderColor: `${config.colors.primary}35`,
                      }}
                    >
                      <div className="px-2.5 py-1.5 text-[11px] uppercase tracking-wider text-slate-400 border-b border-white/10 mb-1.5 font-semibold">
                        Color Palette
                      </div>
                      <div className="space-y-1">
                        {themeOptions.map((opt) => {
                          const isSelected = theme === opt.id;
                          return (
                            <button
                              type="button"
                              key={opt.id}
                              onClick={() => {
                                setTheme(opt.id);
                                setThemeDropdownOpen(false);
                              }}
                              className={`w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer border ${
                                isSelected
                                  ? 'bg-white/10 text-white font-semibold'
                                  : 'text-slate-300 hover:bg-white/5 hover:text-white border-transparent'
                              }`}
                              style={{
                                borderColor: isSelected ? `${opt.previewColor}55` : undefined,
                              }}
                            >
                              <div className="flex items-center gap-2.5">
                                {renderThemeIcon(opt.id, opt.previewColor)}
                                <div>
                                  <div
                                    className="text-xs font-semibold"
                                    style={{ color: isSelected ? opt.previewColor : undefined }}
                                  >
                                    {opt.label}
                                  </div>
                                  <div className="text-[11px] text-slate-400 truncate max-w-[155px]">
                                    {opt.desc}
                                  </div>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* CURSOR STYLE SELECTOR */}
                      <div className="pt-2 mt-2 border-t border-white/10">
                        <div className="px-2.5 py-1 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                          Cursor Style
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 mt-1">
                          <button
                            type="button"
                            onClick={() => setCursorMode('wind-blade')}
                            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-medium transition-colors border cursor-pointer ${
                              cursorMode === 'wind-blade'
                                ? 'bg-white/15 text-white border-white/30'
                                : 'bg-white/5 text-slate-300 hover:text-white border-transparent'
                            }`}
                          >
                            <Wind size={12} />
                            <span>Wind Blade</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCursorMode('system')}
                            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-medium transition-colors border cursor-pointer ${
                              cursorMode === 'system'
                                ? 'bg-white/15 text-white border-white/30'
                                : 'bg-white/5 text-slate-300 hover:text-white border-transparent'
                            }`}
                          >
                            <MousePointer2 size={12} />
                            <span>Standard</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* LIVE SYSTEM STATUS PILL */}
              <div
                className="hidden sm:flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium"
                style={{
                  color: config.colors.secondary,
                  borderColor: `${config.colors.secondary}40`,
                  backgroundColor: `${config.colors.secondary}15`,
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: config.colors.secondary }}
                />
                <span>SCADA Live</span>
              </div>

              {/* ENTER COMMAND CENTER BUTTON */}
              <button
                type="button"
                onClick={() => onEnterCommandCenter()}
                style={{
                  background: config.colors.buttonBg,
                  color: config.colors.buttonText,
                  boxShadow: config.colors.buttonGlow,
                }}
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl px-4 sm:px-5 py-2 sm:py-2.5 text-xs font-bold tracking-tight border border-white/30 shadow-xl transition-transform duration-200 hover:scale-[1.02] hover:brightness-110 cursor-pointer"
              >
                <Cpu size={14} style={{ color: config.colors.buttonText }} className="stroke-[2.25]" />
                <span>Command Center</span>
                <ArrowRight
                  size={13}
                  style={{ color: config.colors.buttonText }}
                  className="transition-transform duration-200 group-hover:translate-x-0.5 stroke-[2.25]"
                />
              </button>

              {/* MOBILE HAMBURGER TOGGLE */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
                aria-label="Toggle Navigation Menu"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-x-0 top-16 z-40 lg:hidden border-b p-6 shadow-2xl max-h-[85vh] overflow-y-auto"
            style={{
              backgroundColor: config.colors.bg,
              borderColor: `${config.colors.primary}25`,
            }}
          >
            <div className="flex flex-col gap-3">
              {/* Mobile Theme Switcher */}
              <div className="pb-3 border-b border-white/10">
                <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
                  Color Palette
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {themeOptions.map((opt) => (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setTheme(opt.id)}
                      className={`flex items-center gap-2 rounded-xl p-2.5 text-xs transition-colors text-left border cursor-pointer ${
                        theme === opt.id
                          ? 'bg-white/10 text-white font-semibold'
                          : 'bg-white/5 text-slate-300 border-white/5 hover:bg-white/10'
                      }`}
                      style={{
                        borderColor: theme === opt.id ? `${opt.previewColor}55` : undefined,
                      }}
                    >
                      {renderThemeIcon(opt.id, opt.previewColor)}
                      <span
                        className="truncate"
                        style={{ color: theme === opt.id ? opt.previewColor : undefined }}
                      >
                        {opt.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Cursor Switcher */}
              <div className="pb-3 border-b border-white/10">
                <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
                  Cursor Style
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCursorMode('wind-blade')}
                    className={`flex items-center gap-2 rounded-xl p-2.5 text-xs font-medium transition-colors text-left border cursor-pointer ${
                      cursorMode === 'wind-blade'
                        ? 'bg-white/10 text-white border-white/25'
                        : 'bg-white/5 text-slate-300 border-white/5'
                    }`}
                  >
                    <Wind size={13} />
                    <span>Wind Blade</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCursorMode('system')}
                    className={`flex items-center gap-2 rounded-xl p-2.5 text-xs font-medium transition-colors text-left border cursor-pointer ${
                      cursorMode === 'system'
                        ? 'bg-white/10 text-white border-white/25'
                        : 'bg-white/5 text-slate-300 border-white/5'
                    }`}
                  >
                    <MousePointer2 size={13} />
                    <span>Standard</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                {navLinks.map((item) => (
                  <button
                    type="button"
                    key={item.label}
                    onClick={item.action}
                    className="flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5 text-left cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <ArrowRight size={14} className="text-slate-500" />
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onEnterCommandCenter();
                  }}
                  style={{
                    background: config.colors.buttonBg,
                    color: config.colors.buttonText,
                    boxShadow: config.colors.buttonGlow,
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-black tracking-wide border border-white/30 shadow-lg cursor-pointer"
                >
                  <Cpu size={16} style={{ color: config.colors.buttonText }} />
                  <span>Launch Command Center</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
