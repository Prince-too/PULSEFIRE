'use client';

import React from 'react';
import { Modal } from '../ui/Modal';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../game/audio/soundEngine';
import { Sliders, Volume2, Eye, Crosshair as CrosshairIcon, Server } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const mouseSensitivity = useGameStore((s) => s.mouseSensitivity);
  const setMouseSensitivity = useGameStore((s) => s.setMouseSensitivity);

  const volume = useGameStore((s) => s.volume);
  const setVolume = useGameStore((s) => s.setVolume);

  const fov = useGameStore((s) => s.fov);
  const setFov = useGameStore((s) => s.setFov);

  const crosshairColor = useGameStore((s) => s.crosshairColor);
  const setCrosshairColor = useGameStore((s) => s.setCrosshairColor);

  const crosshairSize = useGameStore((s) => s.crosshairSize);
  const setCrosshairSize = useGameStore((s) => s.setCrosshairSize);

  const serverUrl = useGameStore((s) => s.serverUrl);
  const setServerUrl = useGameStore((s) => s.setServerUrl);

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    soundEngine.setVolume(v);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="SYSTEM SETTINGS"
      subtitle="Customize controls, optics, audio, and network"
    >
      <div className="flex flex-col gap-6 text-sm font-mono">
        {/* Mouse Sensitivity */}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center text-slate-300">
            <span className="flex items-center gap-2">
              <Sliders size={16} className="text-cyan-400" /> Mouse Sensitivity
            </span>
            <span className="text-cyan-400 font-bold">{(mouseSensitivity * 1000).toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="5"
            step="0.1"
            value={mouseSensitivity * 1000}
            onChange={(e) => setMouseSensitivity(Number(e.target.value) / 1000)}
            className="w-full accent-cyan-400"
          />
        </div>

        {/* Audio Volume */}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center text-slate-300">
            <span className="flex items-center gap-2">
              <Volume2 size={16} className="text-cyan-400" /> Master Audio
            </span>
            <span className="text-cyan-400 font-bold">{Math.round(volume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </div>

        {/* FOV */}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center text-slate-300">
            <span className="flex items-center gap-2">
              <Eye size={16} className="text-cyan-400" /> Field of View (FOV)
            </span>
            <span className="text-cyan-400 font-bold">{fov}°</span>
          </div>
          <input
            type="range"
            min="70"
            max="110"
            step="1"
            value={fov}
            onChange={(e) => setFov(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </div>

        {/* Crosshair Customization */}
        <div className="flex flex-col gap-3">
          <span className="flex items-center gap-2 text-slate-300">
            <CrosshairIcon size={16} className="text-cyan-400" /> Crosshair Reticle
          </span>
          <div className="grid grid-cols-5 gap-2">
            {['#00f0ff', '#10b981', '#f43f5e', '#f59e0b', '#ffffff'].map((c) => (
              <button
                key={c}
                onClick={() => setCrosshairColor(c)}
                className={`h-8 rounded border transition-transform ${
                  crosshairColor === c ? 'scale-110 border-white ring-2 ring-cyan-400' : 'border-slate-700'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Server Endpoint */}
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-2 text-slate-300">
            <Server size={16} className="text-cyan-400" /> Colyseus Server URL
          </span>
          <input
            type="text"
            value={serverUrl}
            onChange={(e) => setServerUrl(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 px-3 py-2 rounded text-xs text-slate-200 outline-none focus:border-cyan-400"
          />
        </div>
      </div>
    </Modal>
  );
};
