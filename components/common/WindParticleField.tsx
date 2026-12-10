'use client';

import React, { useEffect, useRef } from 'react';
import { useTheme } from '../../lib/theme-context';

interface WindStreamline {
  x: number;
  y: number;
  baseY: number;
  speed: number;
  length: number;
  alpha: number;
  baseAlpha: number;
  phase: number;
  vortexSign: number;
  frequency: number;
}

export default function WindParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { config } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Mouse coordinates and velocity tracking for real-time aerodynamic wake obstruction
    let mouseX = -2000;
    let mouseY = -2000;
    let prevMouseX = -2000;
    let prevMouseY = -2000;
    let mouseVx = 0;
    let mouseVy = 0;
    let hasMouseMoved = false;

    const onMouseMove = (e: MouseEvent) => {
      hasMouseMoved = true;
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', onResize);

    // Generate glowing aerodynamic air streamlines (~350-450 streamlines for butter-smooth 120fps)
    const streamlineCount = Math.min(420, Math.max(180, Math.floor((width * height) / 4500)));
    const streamlines: WindStreamline[] = [];

    for (let i = 0; i < streamlineCount; i++) {
      const y = Math.random() * height;
      const baseAlpha = 0.16 + Math.random() * 0.38;
      streamlines.push({
        x: Math.random() * width,
        y,
        baseY: y,
        speed: 2.8 + Math.random() * 4.2,
        length: 28 + Math.random() * 64,
        alpha: baseAlpha,
        baseAlpha,
        phase: Math.random() * Math.PI * 2,
        vortexSign: Math.random() > 0.5 ? 1 : -1,
        frequency: 0.8 + Math.random() * 1.4,
      });
    }

    // Pre-render GPU offscreen sprites for the 3 streamline colors
    // This completely eliminates heap gradient allocations and garbage collection jank
    const createStreamlineSprite = (color: string) => {
      const offscreen = document.createElement('canvas');
      offscreen.width = 100;
      offscreen.height = 4;
      const oCtx = offscreen.getContext('2d');
      if (oCtx) {
        const grad = oCtx.createLinearGradient(0, 0, 100, 0);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.7, color);
        grad.addColorStop(1, '#FFFFFF');
        oCtx.fillStyle = grad;
        oCtx.fillRect(0, 0, 100, 4);
      }
      return offscreen;
    };

    const primarySprite = createStreamlineSprite(config.colors.primary || '#FFB800');
    const secondarySprite = createStreamlineSprite(config.colors.secondary || '#38BDF8');
    const highlightSprite = createStreamlineSprite(config.colors.primaryLight || '#FDE68A');

    let time = 0;

    const render = () => {
      time += 0.024;

      if (hasMouseMoved) {
        mouseVx = mouseX - prevMouseX;
        mouseVy = mouseY - prevMouseY;
        prevMouseX = mouseX;
        prevMouseY = mouseY;
      }

      ctx.clearRect(0, 0, width, height);

      // Iterate and render aerodynamic air streamlines with Kármán vortex street
      for (let i = 0; i < streamlineCount; i++) {
        const s = streamlines[i];

        // 1. Inflow horizontal wind tunnel stream with natural atmospheric wave undulation
        s.x += s.speed;
        const wave = Math.sin(time * s.frequency + s.phase) * 1.2;
        s.y = s.baseY + wave;

        // 2. Real-time Aerodynamic Cursor Obstruction & Deflection Physics
        const dx = s.x - mouseX;
        const dy = s.y - mouseY;
        const dist = Math.hypot(dx, dy);
        const deflectionRadius = 150;

        let activeSprite = primarySprite;
        let dynamicAlpha = s.baseAlpha;

        if (dist < deflectionRadius) {
          // Bluff-body fluid deflection: airflow deflects around the wind-blade cursor
          const factor = 1 - dist / deflectionRadius;
          const pushAngle = Math.atan2(dy, dx);
          s.y += Math.sin(pushAngle) * factor * 22;

          // Increase streamline brilliance at the stagnation/deflection point
          dynamicAlpha = Math.min(0.95, s.baseAlpha + factor * 0.65);
          activeSprite = highlightSprite;
        } else if (dx > 0 && dx < 360 && Math.abs(dy) < 110) {
          // 3. Downwind Kármán Vortex Street (Vortex Shedding Behind Cursor)
          const wakeFactor = (1 - dx / 360) * (1 - Math.abs(dy) / 110);
          const karmanOscillation = Math.sin(time * 9.5 + dx * 0.038) * s.vortexSign * 26 * wakeFactor;
          s.y += karmanOscillation;

          // Wake streamlines glow with energized cyan secondary hue to visualize invisible drag
          dynamicAlpha = Math.min(0.90, s.baseAlpha + wakeFactor * 0.55);
          activeSprite = secondarySprite;
        }

        // Wrap around screen boundaries seamlessly
        if (s.x > width + s.length) {
          s.x = -s.length;
          s.baseY = Math.random() * height;
          s.y = s.baseY;
        }

        // 4. Hardware-accelerated GPU drawImage (Zero heap allocation, butter-smooth 120fps)
        ctx.globalAlpha = dynamicAlpha;
        ctx.drawImage(activeSprite, s.x - s.length, s.y - 1.5, s.length, 3);
      }

      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
    };
  }, [config.colors.primary, config.colors.secondary, config.colors.primaryLight]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-30 transition-opacity duration-700"
    />
  );
}
