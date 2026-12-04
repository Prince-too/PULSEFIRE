'use client';

import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';

export const FlashOverlay: React.FC = () => {
  const flashEffect = useGameStore((s) => s.flashEffect);
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    if (!flashEffect) return;
    let rafId = 0;

    const update = () => {
      const elapsedSec = (Date.now() - flashEffect.timestamp) / 1000;
      if (elapsedSec >= flashEffect.duration) {
        setOpacity(0);
        return;
      }
      const progress = elapsedSec / Math.max(0.1, flashEffect.duration);
      // Hold strong whiteout for first 35%, then fade smoothly
      const fade = progress < 0.35 ? 1 : Math.max(0, 1 - (progress - 0.35) / 0.65);
      setOpacity(flashEffect.intensity * fade);
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [flashEffect]);

  if (opacity <= 0.01) return null;

  return (
    <div
      data-testid="flash-overlay"
      className="pointer-events-none fixed inset-0 z-[60] bg-white"
      style={{ opacity }}
    />
  );
};
