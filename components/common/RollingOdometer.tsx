'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

interface RollingOdometerProps {
  value: number | string;
  prefix?: string;
  suffix?: string;
  className?: string;
  formatIndian?: boolean;
}

function DigitColumn({ digit }: { digit: number }) {
  return (
    <div className="relative inline-block h-[1.15em] w-[0.62em] overflow-hidden align-baseline select-none">
      <motion.div
        className="absolute top-0 left-0 flex flex-col items-center w-full will-change-transform"
        initial={{ y: `-${digit * 10}%` }}
        animate={{ y: `-${digit * 10}%` }}
        transition={{
          type: 'spring',
          damping: 32,
          stiffness: 380,
          mass: 0.35,
        }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <span
            key={num}
            className="flex h-[1.15em] items-center justify-center font-mono leading-none"
          >
            {num}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

export default function RollingOdometer({
  value,
  prefix = '',
  suffix = '',
  className = '',
  formatIndian = true,
}: RollingOdometerProps) {
  // Format the value into an array of individual character tokens
  const formattedString = useMemo(() => {
    if (typeof value === 'number') {
      const isNegative = value < 0;
      const absVal = Math.abs(value);
      let numStr = '';
      if (formatIndian) {
        numStr = absVal.toLocaleString('en-IN');
      } else {
        numStr = absVal.toLocaleString('en-US');
      }
      return `${isNegative ? '-' : ''}${numStr}`;
    }
    return String(value);
  }, [value, formatIndian]);

  const characters = useMemo(() => {
    return formattedString.split('');
  }, [formattedString]);

  return (
    <span
      className={`inline-flex items-baseline font-mono tabular-nums tracking-tight ${className}`}
      aria-label={`${prefix}${formattedString}${suffix}`}
    >
      {prefix && <span className="mr-0.5 select-none">{prefix}</span>}
      {characters.map((char, index) => {
        const isDigit = /^[0-9]$/.test(char);
        if (isDigit) {
          return (
            <DigitColumn
              key={`digit-${index}-${characters.length - index}`}
              digit={parseInt(char, 10)}
            />
          );
        }
        return (
          <span
            key={`char-${index}-${char}`}
            className="inline-block select-none font-mono"
          >
            {char}
          </span>
        );
      })}
      {suffix && <span className="ml-1 select-none">{suffix}</span>}
    </span>
  );
}
