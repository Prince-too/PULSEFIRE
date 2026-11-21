'use client';

import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';

export const Hitmarker: React.FC = () => {
  const hitmarker = useGameStore((s) => s.hitmarker);
  const [visible, setVisible] = useState(false);
  const [currentDamage, setCurrentDamage] = useState(0);
  const [isHeadshot, setIsHeadshot] = useState(false);
  const [isFatal, setIsFatal] = useState(false);

  useEffect(() => {
    if (!hitmarker) return;
    setVisible(true);
    setCurrentDamage(hitmarker.damage);
    setIsHeadshot(hitmarker.isHeadshot);
    setIsFatal(hitmarker.isFatal);

    const timer = setTimeout(() => {
      setVisible(false);
    }, 180);

    return () => clearTimeout(timer);
  }, [hitmarker]);

  if (!visible) return null;

  const color = isFatal
    ? '#f43f5e'
    : isHeadshot
    ? '#f59e0b'
    : '#ffffff';

  return (
    <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-40">
      <div className="relative animate-ping">
        {/* Top Left */}
        <div
          className="absolute -top-3.5 -left-3.5 w-2.5 h-0.5 -rotate-45 rounded-sm"
          style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
        />
        {/* Top Right */}
        <div
          className="absolute -top-3.5 -right-3.5 w-2.5 h-0.5 rotate-45 rounded-sm"
          style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
        />
        {/* Bottom Left */}
        <div
          className="absolute -bottom-3.5 -left-3.5 w-2.5 h-0.5 rotate-45 rounded-sm"
          style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
        />
        {/* Bottom Right */}
        <div
          className="absolute -bottom-3.5 -right-3.5 w-2.5 h-0.5 -rotate-45 rounded-sm"
          style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
        />

        {/* Floating damage number */}
        <div
          className="absolute top-4 left-4 font-mono font-black text-sm tracking-widest drop-shadow-lg"
          style={{ color }}
        >
          {isHeadshot && '⚡ '}
          {currentDamage}
          {isFatal && ' 💀'}
        </div>
      </div>
    </div>
  );
};
