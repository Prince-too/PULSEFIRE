'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';

export const Crosshair: React.FC = () => {
  const crosshairColor = useGameStore((s) => s.crosshairColor);
  const crosshairSize = useGameStore((s) => s.crosshairSize);
  const isDead = useGameStore((s) => s.isDead);
  const matchStatus = useGameStore((s) => s.matchStatus);
  const jamEndTime = useGameStore((s) => s.jamEndTime);

  if (isDead || matchStatus !== 'in_progress') return null;

  const isJammed = Date.now() < jamEndTime;
  const gap = 5;
  const thickness = 2;

  return (
    <div className={`pointer-events-none fixed inset-0 flex items-center justify-center z-30 ${isJammed ? 'opacity-15 blur-[2px]' : ''}`}>
      <div className="relative">
        {/* Center dot */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full shadow-sm"
          style={{
            width: 3,
            height: 3,
            backgroundColor: crosshairColor,
            boxShadow: `0 0 6px ${crosshairColor}`,
          }}
        />

        {/* Top tick */}
        <div
          className="absolute -translate-x-1/2 rounded-sm"
          style={{
            width: thickness,
            height: crosshairSize,
            backgroundColor: crosshairColor,
            bottom: gap,
            boxShadow: `0 0 4px ${crosshairColor}`,
          }}
        />

        {/* Bottom tick */}
        <div
          className="absolute -translate-x-1/2 rounded-sm"
          style={{
            width: thickness,
            height: crosshairSize,
            backgroundColor: crosshairColor,
            top: gap,
            boxShadow: `0 0 4px ${crosshairColor}`,
          }}
        />

        {/* Left tick */}
        <div
          className="absolute -translate-y-1/2 rounded-sm"
          style={{
            width: crosshairSize,
            height: thickness,
            backgroundColor: crosshairColor,
            right: gap,
            boxShadow: `0 0 4px ${crosshairColor}`,
          }}
        />

        {/* Right tick */}
        <div
          className="absolute -translate-y-1/2 rounded-sm"
          style={{
            width: crosshairSize,
            height: thickness,
            backgroundColor: crosshairColor,
            left: gap,
            boxShadow: `0 0 4px ${crosshairColor}`,
          }}
        />
      </div>
    </div>
  );
};
