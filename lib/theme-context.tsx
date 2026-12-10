'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeId = 'kinetic' | 'nordic' | 'stealth' | 'dusk';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  badge: string;
  tagline: string;
  colors: {
    primary: string;
    primaryLight: string;
    primaryDark: string;
    secondary: string;
    accent: string;
    bg: string;
    bgCard: string;
    border: string;
    glow: string;
    textGradient: string;
    buttonGradient: string;
    buttonBg: string;
    buttonText: string;
    buttonGlow: string;
    rimLight: string;
    winglet: string;
    chartLine: string;
    sunColor: string;
    moonColor: string;
    skyDay: string;
    skyNight: string;
  };
}

export const themes: Record<ThemeId, ThemeConfig> = {
  kinetic: {
    id: 'kinetic',
    name: 'Industrial Kinetic',
    badge: '⚡ KINETIC AMBER',
    tagline: 'High-voltage power grid & molten gold telemetry',
    colors: {
      primary: '#FFB800',
      primaryLight: '#FDE047',
      primaryDark: '#B45309',
      secondary: '#84CC16',
      accent: '#F59E0B',
      bg: '#08090C',
      bgCard: 'rgba(18, 21, 28, 0.75)',
      border: 'rgba(255, 184, 0, 0.30)',
      glow: 'rgba(255, 184, 0, 0.55)',
      textGradient: 'from-white via-amber-100 to-amber-400',
      buttonGradient: 'from-amber-400 via-amber-500 to-yellow-500',
      buttonBg: 'linear-gradient(135deg, #FFB800 0%, #F59E0B 50%, #D97706 100%)',
      buttonText: '#07090E',
      buttonGlow: '0 0 32px rgba(255, 184, 0, 0.55)',
      rimLight: '#FFB800',
      winglet: '#FFB800',
      chartLine: '#FFB800',
      sunColor: '#FFB800',
      moonColor: '#93C5FD',
      skyDay: '#2C1D14',
      skyNight: '#06080C',
    },
  },
  nordic: {
    id: 'nordic',
    name: 'Nordic Aurora',
    badge: '🌊 GLACIAL CYAN',
    tagline: 'North Sea arctic cyan & glacial ice telemetry',
    colors: {
      primary: '#00E5FF',
      primaryLight: '#67E8F9',
      primaryDark: '#0284C7',
      secondary: '#10B981',
      accent: '#38BDF8',
      bg: '#030C16',
      bgCard: 'rgba(8, 22, 38, 0.78)',
      border: 'rgba(0, 229, 255, 0.32)',
      glow: 'rgba(0, 229, 255, 0.55)',
      textGradient: 'from-white via-cyan-100 to-cyan-400',
      buttonGradient: 'from-cyan-300 via-sky-400 to-blue-500',
      buttonBg: 'linear-gradient(135deg, #00E5FF 0%, #0EA5E9 50%, #0284C7 100%)',
      buttonText: '#020B14',
      buttonGlow: '0 0 32px rgba(0, 229, 255, 0.60)',
      rimLight: '#00E5FF',
      winglet: '#00E5FF',
      chartLine: '#00E5FF',
      sunColor: '#38BDF8',
      moonColor: '#67E8F9',
      skyDay: '#081D2E',
      skyNight: '#02070F',
    },
  },
  stealth: {
    id: 'stealth',
    name: 'Cyber Ultraviolet',
    badge: '🛰️ ULTRAVIOLET RADAR',
    tagline: 'Titanium carbon obsidian & tactical neon violet',
    colors: {
      primary: '#A855F7',
      primaryLight: '#C084FC',
      primaryDark: '#7E22CE',
      secondary: '#06B6D4',
      accent: '#EC4899',
      bg: '#06040A',
      bgCard: 'rgba(18, 12, 28, 0.78)',
      border: 'rgba(168, 85, 247, 0.32)',
      glow: 'rgba(168, 85, 247, 0.55)',
      textGradient: 'from-white via-purple-100 to-purple-400',
      buttonGradient: 'from-purple-400 via-fuchsia-500 to-violet-600',
      buttonBg: 'linear-gradient(135deg, #C084FC 0%, #A855F7 50%, #7E22CE 100%)',
      buttonText: '#05020A',
      buttonGlow: '0 0 32px rgba(168, 85, 247, 0.60)',
      rimLight: '#A855F7',
      winglet: '#A855F7',
      chartLine: '#A855F7',
      sunColor: '#C084FC',
      moonColor: '#E9D5FF',
      skyDay: '#160B24',
      skyNight: '#040207',
    },
  },
  dusk: {
    id: 'dusk',
    name: 'Tehachapi Crimson',
    badge: '🌅 SOLAR CRIMSON',
    tagline: 'Cinematic sunset crimson & solar flare telemetry',
    colors: {
      primary: '#F43F5E',
      primaryLight: '#FB7185',
      primaryDark: '#BE123C',
      secondary: '#FB923C',
      accent: '#FBBF24',
      bg: '#0D0408',
      bgCard: 'rgba(28, 12, 20, 0.78)',
      border: 'rgba(244, 63, 94, 0.32)',
      glow: 'rgba(244, 63, 94, 0.55)',
      textGradient: 'from-white via-rose-100 to-rose-400',
      buttonGradient: 'from-rose-400 via-rose-500 to-orange-500',
      buttonBg: 'linear-gradient(135deg, #FB7185 0%, #F43F5E 50%, #EA580C 100%)',
      buttonText: '#0A0205',
      buttonGlow: '0 0 32px rgba(244, 63, 94, 0.60)',
      rimLight: '#F43F5E',
      winglet: '#F43F5E',
      chartLine: '#F43F5E',
      sunColor: '#FB7185',
      moonColor: '#FDE047',
      skyDay: '#260B18',
      skyNight: '#080205',
    },
  },
};

export type CursorMode = 'wind-blade' | 'system';

interface ThemeContextType {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  config: ThemeConfig;
  cursorMode: CursorMode;
  setCursorMode: (mode: CursorMode) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'kinetic',
  setTheme: () => {},
  config: themes.kinetic,
  cursorMode: 'wind-blade',
  setCursorMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>('kinetic');
  const [cursorMode, setCursorModeState] = useState<CursorMode>('wind-blade');

  useEffect(() => {
    const saved = localStorage.getItem('invisible_drag_theme') as ThemeId;
    if (saved && themes[saved]) {
      setThemeState(saved);
    }
    const savedCursor = localStorage.getItem('invisible_drag_cursor') as CursorMode;
    if (savedCursor === 'wind-blade' || savedCursor === 'system') {
      setCursorModeState(savedCursor);
    }
  }, []);

  const setTheme = (t: ThemeId) => {
    setThemeState(t);
    localStorage.setItem('invisible_drag_theme', t);
  };

  const setCursorMode = (mode: CursorMode) => {
    setCursorModeState(mode);
    localStorage.setItem('invisible_drag_cursor', mode);
  };

  const config = themes[theme] || themes.kinetic;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-cursor', cursorMode);
    root.style.setProperty('--theme-primary', config.colors.primary);
    root.style.setProperty('--theme-primary-light', config.colors.primaryLight);
    root.style.setProperty('--theme-secondary', config.colors.secondary);
    root.style.setProperty('--theme-accent', config.colors.accent);
    root.style.setProperty('--theme-glow', config.colors.glow);
    root.style.setProperty('--theme-border', config.colors.border);
    root.style.setProperty('--theme-bg', config.colors.bg);
    root.style.setProperty('--theme-bg-card', config.colors.bgCard);
    root.style.setProperty('--theme-button-bg', config.colors.buttonBg);
    root.style.setProperty('--theme-button-text', config.colors.buttonText);
    root.style.setProperty('--theme-button-glow', config.colors.buttonGlow);

    if (typeof document !== 'undefined' && document.body) {
      document.body.style.backgroundColor = config.colors.bg;
      document.body.style.transition = 'background-color 0.35s ease, color 0.35s ease';
    }
  }, [theme, cursorMode, config]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, config, cursorMode, setCursorMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
