'use client';

import React, { useRef, useState, useCallback } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glareOpacity?: number;
  glareColor?: string;
  scale?: number;
  disabled?: boolean;
}

export default function TiltCard({
  children,
  className = '',
  maxTilt = 8,
  glareOpacity = 0.15,
  glareColor = 'rgba(255, 255, 255, 0.25)',
  scale = 1.015,
  disabled = false,
  style,
  ...rest
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  // Raw mouse coordinates normalized from -0.5 to 0.5
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Sheen highlight coordinates in pixels
  const sheenX = useMotionValue(0);
  const sheenY = useMotionValue(0);

  // Spring physics for butter-smooth tilt without abrupt snapping
  const springConfig = { damping: 20, stiffness: 250, mass: 0.5 };
  const smoothMouseX = useSpring(mouseX, springConfig);
  const smoothMouseY = useSpring(mouseY, springConfig);

  const rotateX = useTransform(smoothMouseY, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothMouseX, [-0.5, 0.5], [-maxTilt, maxTilt]);
  const cardScale = useTransform(smoothMouseX, [-0.5, 0, 0.5], [scale, 1, scale]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (disabled || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      // Normalized coordinates from -0.5 (left/top) to +0.5 (right/bottom)
      const normX = px / width - 0.5;
      const normY = py / height - 0.5;

      mouseX.set(normX);
      mouseY.set(normY);
      sheenX.set(px);
      sheenY.set(py);
    },
    [disabled, mouseX, mouseY, sheenX, sheenY]
  );

  const handleMouseEnter = useCallback(() => {
    if (disabled) return;
    setIsHovered(true);
  }, [disabled]);

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  }, [mouseX, mouseY]);

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 1200,
        transformStyle: 'preserve-3d',
        rotateX: disabled ? 0 : rotateX,
        rotateY: disabled ? 0 : rotateY,
        scale: isHovered && !disabled ? scale : 1,
        willChange: 'transform',
        ...style,
      }}
      className={`relative transition-shadow duration-300 ${className}`}
      {...(rest as any)}
    >
      {/* Subtle Specular Sheen Reflection Layer (Behind content at z-0 so text is 100% crisp) */}
      {!disabled && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-0 rounded-[inherit] overflow-hidden transition-opacity duration-300"
          style={{
            opacity: isHovered ? Math.min(glareOpacity, 0.08) : 0,
            background: useTransform(
              [sheenX, sheenY],
              ([x, y]) =>
                `radial-gradient(circle 260px at ${x}px ${y}px, ${glareColor}, transparent 70%)`
            ),
          }}
        />
      )}

      {/* Primary Card Content */}
      <div className="relative z-10 w-full h-full">{children}</div>
    </motion.div>
  );
}
