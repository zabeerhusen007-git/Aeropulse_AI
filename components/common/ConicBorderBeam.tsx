'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface ConicBorderBeamProps {
  color?: string;
  size?: number;
  duration?: number;
  borderWidth?: number;
  className?: string;
}

export default function ConicBorderBeam({
  color = '#F43F5E',
  size = 40,
  duration = 4,
  borderWidth = 1.5,
  className = '',
}: ConicBorderBeamProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden ${className}`}
      style={{ padding: borderWidth }}
    >
      <svg
        className="h-full w-full rounded-[inherit]"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Ambient subtle track border */}
        <rect
          x={borderWidth / 2}
          y={borderWidth / 2}
          width={`calc(100% - ${borderWidth}px)`}
          height={`calc(100% - ${borderWidth}px)`}
          rx="inherit"
          fill="none"
          stroke={color}
          strokeWidth={borderWidth}
          strokeOpacity={0.15}
        />

        {/* High-speed glowing laser beam tracer (Hardware-accelerated) */}
        <motion.rect
          x={borderWidth / 2}
          y={borderWidth / 2}
          width={`calc(100% - ${borderWidth}px)`}
          height={`calc(100% - ${borderWidth}px)`}
          rx="inherit"
          fill="none"
          stroke={color}
          strokeWidth={borderWidth * 1.5}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${size} ${100 - size}`}
          style={{
            filter: `drop-shadow(0 0 5px ${color})`,
            willChange: 'stroke-dashoffset',
          }}
          animate={{
            strokeDashoffset: [0, -100],
          }}
          transition={{
            duration,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      </svg>
    </div>
  );
}
