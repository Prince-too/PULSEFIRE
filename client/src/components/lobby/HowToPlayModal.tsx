'use client';

import React from 'react';
import { Modal } from '../ui/Modal';
import { Crosshair, Move, Zap, ShieldAlert, Award } from 'lucide-react';
import { WEAPON_REGISTRY } from '../../../../shared/src/weapons';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="OPERATIONAL FIELD GUIDE"
      subtitle="Master combat controls, weapons, and arena tactics"
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-col gap-6 font-mono text-xs text-slate-300">
        {/* Controls Section */}
        <div>
          <h3 className="text-cyan-400 font-bold tracking-wider text-sm mb-3 flex items-center gap-2">
            <Move size={16} /> CORE CONTROLS
          </h3>
          <div className="grid grid-cols-2 gap-2 text-slate-300">
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">WASD / Arrows</span>
              <span className="font-bold text-slate-100">Movement</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Mouse Aim</span>
              <span className="font-bold text-slate-100">Look Direction</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Left Click</span>
              <span className="font-bold text-slate-100">Fire Weapon</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Spacebar</span>
              <span className="font-bold text-slate-100">Jump / Bunnyhop</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Shift</span>
              <span className="font-bold text-slate-100">Sprint</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">R</span>
              <span className="font-bold text-slate-100">Manual Reload</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Keys 1 - 2</span>
              <span className="font-bold text-slate-100">Primary / Sidearm</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Keys 3 - 5 / G</span>
              <span className="font-bold text-slate-100">Frag, Flash, Smoke</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Hold F</span>
              <span className="font-bold text-slate-100">Plant or Defuse</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Tab</span>
              <span className="font-bold text-slate-100">Scoreboard</span>
            </div>
          </div>
        </div>

        {/* Weapons Arsenal */}
        <div>
          <h3 className="text-cyan-400 font-bold tracking-wider text-sm mb-3 flex items-center gap-2">
            <Zap size={16} /> WEAPON ARSENAL
          </h3>
          <div className="flex flex-col gap-2">
            {Object.values(WEAPON_REGISTRY).map((wep) => (
              <div
                key={wep.id}
                className="p-2.5 rounded bg-slate-900 border border-slate-800 flex justify-between items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: wep.visual.neonColor }}
                    />
                    <span className="font-bold text-slate-100">{wep.name}</span>
                    <span className="text-[10px] text-slate-400 uppercase">({wep.type})</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{wep.tagline}</p>
                </div>
                <div className="text-right text-[11px]">
                  <span className="text-cyan-400 font-bold">{wep.damage} DMG</span>
                  <div className="text-slate-500">{wep.magazineSize} rds</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Game Modes Guide */}
        <div>
          <h3 className="text-cyan-400 font-bold tracking-wider text-sm mb-2 flex items-center gap-2">
            <Award size={16} /> GAME MODES
          </h3>
          <ul className="list-disc list-inside space-y-1 text-slate-400">
            <li><strong className="text-slate-200">Free For All:</strong> Solo deathmatch. First to reach the kill limit or highest kills when time expires wins.</li>
            <li><strong className="text-slate-200">Team Deathmatch:</strong> Neon Alpha vs Cyber Bravo. Work with your squad to hit the team frag quota.</li>
            <li><strong className="text-slate-200">Gun Game:</strong> Each elimination upgrades your weapon in a 5-tier sequence. Complete the final tier to win!</li>
          </ul>
        </div>
      </div>
    </Modal>
  );
};
