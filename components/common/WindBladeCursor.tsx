'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../lib/theme-context';

export default function WindBladeCursor() {
  const { config, cursorMode } = useTheme();

  const cursorRef = useRef<HTMLDivElement>(null);
  const rotorRef = useRef<SVGSVGElement>(null);
  const trailingRef = useRef<HTMLDivElement>(null);
  const wakeDot1Ref = useRef<HTMLDivElement>(null);
  const wakeDot2Ref = useRef<HTMLDivElement>(null);
  const hoverReticleRef = useRef<HTMLDivElement>(null);
  const shockwaveRef = useRef<HTMLDivElement>(null);

  const [isEnabled, setIsEnabled] = useState<boolean>(true);
  const [isVisible, setIsVisible] = useState<boolean>(false);

  // High-performance physics state stored in refs to bypass React rendering cycles
  const stateRef = useRef({
    // Mouse coordinates (1:1 hardware instantaneous tracking)
    x: -100,
    y: -100,
    lastX: -100,
    lastY: -100,

    // Trailing aerodynamic wake spring-damper physics
    trailX: -100,
    trailY: -100,
    trailVx: 0,
    trailVy: 0,

    // Streamline intermediate wake points
    wake1X: -100,
    wake1Y: -100,
    wake2X: -100,
    wake2Y: -100,

    // Aerodynamic rotor flywheel momentum physics
    angle: 0,
    spinVelocity: 0.8,
    smoothedSpeed: 0,

    // Interactive scale spring physics
    scale: 1,
    scaleVelocity: 0,
    targetScale: 1,

    // HUD hover targeting lock-on opacity
    hoverAlpha: 0,
    targetHoverAlpha: 0,

    // State flags
    isHovering: false,
    isClicking: false,
    isVisible: false,
    lastTime: 0,
  });

  useEffect(() => {
    if (cursorMode !== 'wind-blade') return;

    // Disable on touch / mobile devices with coarse pointer
    if (typeof window === 'undefined') return;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) {
      setIsEnabled(false);
      return;
    }

    const state = stateRef.current;
    let animId: number;
    state.lastTime = performance.now();

    // 1:1 Instantaneous Hardware Event Listeners
    const onMouseMove = (e: MouseEvent) => {
      state.x = e.clientX;
      state.y = e.clientY;

      if (!state.isVisible) {
        state.isVisible = true;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        state.trailX = e.clientX;
        state.trailY = e.clientY;
        state.wake1X = e.clientX;
        state.wake1Y = e.clientY;
        state.wake2X = e.clientX;
        state.wake2Y = e.clientY;
        setIsVisible(true);
      }
    };

    const onMouseDown = () => {
      state.isClicking = true;
      state.targetScale = 0.82;

      // Trigger instantaneous tactile acoustic shockwave ripple
      if (shockwaveRef.current) {
        const el = shockwaveRef.current;
        el.style.animation = 'none';
        void el.offsetWidth; // Force CSS reflow to re-trigger
        el.style.animation = 'aeroShockwave 0.4s cubic-bezier(0.12, 0.9, 0.24, 1) forwards';
      }
    };

    const onMouseUp = () => {
      state.isClicking = false;
      state.targetScale = state.isHovering ? 0.95 : 1.0;
    };

    // Fast, reflow-free hover check using closest() on interactive elements
    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const isInteractive = Boolean(
        target.closest(
          'button, a, input, select, textarea, label, summary, [role="button"], [role="tab"], [role="menuitem"], [role="link"], [role="switch"], .cursor-pointer, [data-interactive], [tabindex="0"]'
        )
      );

      state.isHovering = isInteractive;
      // Shrink slightly and fade on hover so text underneath is 100% legible and never blurred
      state.targetScale = isInteractive ? 0.95 : 1.0;
      state.targetHoverAlpha = isInteractive ? 1.0 : 0.0;
    };

    const onMouseLeave = () => {
      state.isVisible = false;
      setIsVisible(false);
    };

    const onMouseEnter = () => {
      state.isVisible = true;
      setIsVisible(true);
    };

    // 60fps - 240fps Butter-Smooth Physics Animation Loop
    const render = (now: number) => {
      // Frame delta-time normalization (1.0 = 60fps, 0.5 = 120fps)
      const elapsedMs = now - (state.lastTime || now);
      state.lastTime = now;
      const dt = Math.min(Math.max(elapsedMs / 16.667, 0.2), 2.2);

      const targetX = state.x;
      const targetY = state.y;

      // 1. Instantaneous 1:1 hardware coordinates for zero lag
      if (cursorRef.current && state.isVisible) {
        cursorRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scale(${state.scale.toFixed(4)})`;
      }

      // 2. Velocity smoothing (Exponential Moving Average filter)
      const dx = targetX - state.lastX;
      const dy = targetY - state.lastY;
      const instantSpeed = Math.hypot(dx, dy);
      state.lastX = targetX;
      state.lastY = targetY;

      const speedAlpha = Math.min(0.22 * dt, 1.0);
      state.smoothedSpeed += (instantSpeed - state.smoothedSpeed) * speedAlpha;

      // 3. Aerodynamic flywheel rotor inertia
      // Spins at idle RPM when still; spins up smoothly with movement; glides down with momentum
      const targetSpin = 0.75 + Math.min(state.smoothedSpeed * 0.16, 5.2);
      const spinAlpha = Math.min(0.12 * dt, 1.0);
      state.spinVelocity += (targetSpin - state.spinVelocity) * spinAlpha;
      state.angle = (state.angle + state.spinVelocity * dt) % 360;

      if (rotorRef.current) {
        rotorRef.current.style.transform = `rotate(${state.angle.toFixed(2)}deg)`;
        rotorRef.current.style.opacity = state.isHovering ? '0.35' : '0.85';
      }

      // 4. Critically-damped spring follower for aerodynamic wake ring
      const springK = 0.22 * dt;
      const friction = Math.pow(0.72, dt);
      state.trailVx = (state.trailVx + (targetX - state.trailX) * springK) * friction;
      state.trailVy = (state.trailVy + (targetY - state.trailVy) * springK) * friction;
      state.trailX += state.trailVx;
      state.trailY += state.trailVy;

      if (trailingRef.current) {
        trailingRef.current.style.transform = `translate3d(${state.trailX.toFixed(2)}px, ${state.trailY.toFixed(2)}px, 0)`;
      }

      // 5. Flowing aerodynamic streamline particles (intermediate vortex filaments)
      state.wake1X += (targetX - state.wake1X) * (0.42 * dt);
      state.wake1Y += (targetY - state.wake1Y) * (0.42 * dt);
      state.wake2X += (state.trailX - state.wake2X) * (0.35 * dt);
      state.wake2Y += (state.trailY - state.wake2Y) * (0.35 * dt);

      if (wakeDot1Ref.current) {
        wakeDot1Ref.current.style.transform = `translate3d(${state.wake1X.toFixed(2)}px, ${state.wake1Y.toFixed(2)}px, 0)`;
      }
      if (wakeDot2Ref.current) {
        wakeDot2Ref.current.style.transform = `translate3d(${state.wake2X.toFixed(2)}px, ${state.wake2Y.toFixed(2)}px, 0)`;
      }

      // 6. Snappy spring physics for hover & click scale response
      const scaleSpring = 0.28 * dt;
      const scaleDamping = Math.pow(0.7, dt);
      const scaleForce = (state.targetScale - state.scale) * scaleSpring;
      state.scaleVelocity = (state.scaleVelocity + scaleForce) * scaleDamping;
      state.scale += state.scaleVelocity;

      // 7. Aerospace HUD hover targeting reticle (rotates counter-directionally)
      const hoverRate = Math.min(0.24 * dt, 1.0);
      state.hoverAlpha += (state.targetHoverAlpha - state.hoverAlpha) * hoverRate;

      if (hoverReticleRef.current) {
        const hAlpha = Math.max(0, Math.min(state.hoverAlpha, 1));
        hoverReticleRef.current.style.opacity = hAlpha.toFixed(3);
        hoverReticleRef.current.style.transform = `translate(-50%, -50%) rotate(${(-state.angle * 0.7).toFixed(1)}deg) scale(${(0.85 + hAlpha * 0.22).toFixed(3)})`;
      }

      animId = requestAnimationFrame(render);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('mouseup', onMouseUp, { passive: true });
    window.addEventListener('mouseover', onMouseOver, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mouseover', onMouseOver);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
      cancelAnimationFrame(animId);
    };
  }, [cursorMode]);

  if (!isEnabled || cursorMode !== 'wind-blade') return null;

  return (
    <>
      {/* Hide native OS cursor cleanly across all elements on fine pointer desktop devices */}
      <style jsx global>{`
        @media (pointer: fine) {
          *, *::before, *::after {
            cursor: none !important;
          }
        }

        @keyframes aeroShockwave {
          0% {
            transform: translate(-50%, -50%) scale(0.35);
            opacity: 0.95;
            border-width: 2px;
          }
          60% {
            opacity: 0.65;
            border-width: 1.5px;
          }
          100% {
            transform: translate(-50%, -50%) scale(2.8);
            opacity: 0;
            border-width: 0.5px;
          }
        }
      `}</style>

      {/* 1. Trailing Aerodynamic Streamline Micro-Vortices (Sharp, Non-Blurring) */}
      <div
        ref={wakeDot2Ref}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9996] will-change-transform"
        style={{
          opacity: isVisible ? 0.25 : 0,
          transition: 'opacity 0.25s ease',
        }}
      >
        <div
          className="rounded-full"
          style={{
            width: '3px',
            height: '3px',
            backgroundColor: config.colors.primary,
            transform: 'translate(-50%, -50%)',
          }}
        />
      </div>

      <div
        ref={wakeDot1Ref}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9997] will-change-transform"
        style={{
          opacity: isVisible ? 0.35 : 0,
          transition: 'opacity 0.25s ease',
        }}
      >
        <div
          className="rounded-full"
          style={{
            width: '4px',
            height: '4px',
            backgroundColor: config.colors.primaryLight,
            transform: 'translate(-50%, -50%)',
          }}
        />
      </div>

      {/* 2. Trailing Aerodynamic Tip Vortex Ring (Crisp, Ultra-Delicate Boundary) */}
      <div
        ref={trailingRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9998] will-change-transform"
        style={{
          opacity: isVisible ? 0.22 : 0,
          transition: 'opacity 0.25s ease',
        }}
      >
        <div
          className="rounded-full border transition-colors duration-200"
          style={{
            width: '26px',
            height: '26px',
            borderColor: `${config.colors.primary}60`,
            transform: 'translate(-50%, -50%)',
          }}
        />
      </div>

      {/* 3. Primary Precision Wind Turbine Rotor Cursor (Instant 1:1 Hardware Tracking) */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9999] will-change-transform select-none"
        style={{
          opacity: isVisible ? 1 : 0,
          transition: 'opacity 0.15s ease',
        }}
      >
        {/* Exact Center Crosshair Container with 0px Offset */}
        <div className="relative flex items-center justify-center -translate-x-1/2 -translate-y-1/2">
          {/* Tactile Click Acoustic Shockwave Ripple */}
          <div
            ref={shockwaveRef}
            className="absolute rounded-full border pointer-events-none"
            style={{
              width: '32px',
              height: '32px',
              borderColor: config.colors.primaryLight,
              opacity: 0,
              top: '50%',
              left: '50%',
            }}
          />

          {/* Aerospace HUD Lock-On Reticle (Thin, Crisp 1px Ring - Zero Halo/Blur) */}
          <div
            ref={hoverReticleRef}
            className="absolute rounded-full border border-dashed pointer-events-none"
            style={{
              width: '32px',
              height: '32px',
              borderColor: `${config.colors.primaryLight}80`,
              opacity: 0,
              top: '50%',
              left: '50%',
            }}
          >
            {/* 4 HUD Corner Ticks */}
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-0.5"
              style={{ backgroundColor: config.colors.primaryLight }}
            />
            <div
              className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-1.5 h-0.5"
              style={{ backgroundColor: config.colors.primaryLight }}
            />
            <div
              className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 w-0.5 h-1.5"
              style={{ backgroundColor: config.colors.primaryLight }}
            />
            <div
              className="absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2 w-0.5 h-1.5"
              style={{ backgroundColor: config.colors.primaryLight }}
            />
          </div>

          {/* 3-Blade Wind Turbine Rotor SVG (Refined 28px Silhouette, Zero Drop-Shadows) */}
          <svg
            ref={rotorRef}
            width="28"
            height="28"
            viewBox="-14 -14 28 28"
            className="will-change-transform transition-opacity duration-200"
          >
            {/* 3 Streamlined NACA Airfoil Rotor Blades (120° apart) */}
            {[0, 120, 240].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                {/* Airfoil Blade Geometry with Smooth Taper and Curved Root Chord */}
                <path
                  d="M -0.9 0 C -1.3 -2.8, -1.8 -6.5, -0.5 -11.0 C -0.2 -11.8, 0.6 -11.8, 0.9 -11.0 C 1.5 -6.5, 1.1 -2.8, 0.9 0 Z"
                  fill={config.colors.primary}
                  stroke="#FFFFFF"
                  strokeWidth="0.4"
                  strokeOpacity="0.75"
                />
                {/* High-speed tip winglet light */}
                <circle cx="0.2" cy="-11.0" r="0.65" fill={config.colors.primaryLight} />
              </g>
            ))}

            {/* Nacelle Rotor Spinner Hub Outer Collar */}
            <circle
              cx="0"
              cy="0"
              r="2.5"
              fill="#06090E"
              stroke={config.colors.primaryLight}
              strokeWidth="1"
            />

            {/* Rotor Spinner Inner Nose Core */}
            <circle cx="0" cy="0" r="1.2" fill={config.colors.primary} />
          </svg>

          {/* Central Precision Telemetry Crosshair Dot (Crisp 2.5px Point, Never Blurs Text) */}
          <div
            className="absolute rounded-full pointer-events-none"
            style={{
              width: '2.5px',
              height: '2.5px',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 0 2px #FFFFFF',
              transform: 'translate(-50%, -50%)',
              top: '50%',
              left: '50%',
            }}
          />
        </div>
      </div>
    </>
  );
}
