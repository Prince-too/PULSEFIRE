'use client';

import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { colyseusManager } from '../../game/network/ColyseusManager';
import { soundEngine } from '../../game/audio/soundEngine';
import { MAP_REGISTRY, MapId } from '../../../../shared/src/maps';
import { GAME_MODE_REGISTRY, GameModeId } from '../../../../shared/src/gameModes';

const BIND_LABELS: Array<[string, string]> = [
  ['forward', 'Move forward'],
  ['back', 'Move back'],
  ['left', 'Strafe left'],
  ['right', 'Strafe right'],
  ['jump', 'Jump'],
  ['crouch', 'Crouch'],
  ['reload', 'Reload'],
  ['ability', 'Ability'],
  ['bomb', 'Plant / defuse'],
  ['primary', 'Primary weapon'],
  ['secondary', 'Sidearm'],
  ['frag', 'Frag'],
  ['flash', 'Flash'],
  ['smoke', 'Smoke'],
];

function prettyKey(code: string) {
  return code.replace('Key', '').replace('Digit', '').replace('Left', '');
}

export const PauseMenu: React.FC = () => {
  const isPaused = useGameStore((s) => s.isPaused);
  const setIsPaused = useGameStore((s) => s.setIsPaused);
  const panel = useGameStore((s) => s.pausePanel);
  const setPausePanel = useGameStore((s) => s.setPausePanel);
  const mouseSensitivity = useGameStore((s) => s.mouseSensitivity);
  const setMouseSensitivity = useGameStore((s) => s.setMouseSensitivity);
  const volume = useGameStore((s) => s.volume);
  const setVolume = useGameStore((s) => s.setVolume);
  const fov = useGameStore((s) => s.fov);
  const setFov = useGameStore((s) => s.setFov);
  const keybinds = useGameStore((s) => s.keybinds);
  const setKeybind = useGameStore((s) => s.setKeybind);
  const players = useGameStore((s) => s.players);
  const mapId = useGameStore((s) => s.mapId);
  const gameMode = useGameStore((s) => s.gameMode);
  const currentRound = useGameStore((s) => s.currentRound);
  const alphaRoundsWon = useGameStore((s) => s.alphaRoundsWon);
  const bravoRoundsWon = useGameStore((s) => s.bravoRoundsWon);
  const phaseTimeRemaining = useGameStore((s) => s.phaseTimeRemaining);
  const [listening, setListening] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListening(null);
        return;
      }
      setKeybind(listening, e.code);
      setListening(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listening, setKeybind]);

  if (!isPaused) return null;

  const resume = () => {
    setConfirmLeave(false);
    setIsPaused(false);
    document.querySelector('canvas')?.requestPointerLock();
  };

  const leave = () => {
    setIsPaused(false);
    setConfirmLeave(false);
    colyseusManager.leave();
  };

  const mapName = MAP_REGISTRY[mapId as MapId]?.name || 'Sector';
  const modeName = GAME_MODE_REGISTRY[gameMode as GameModeId]?.name || 'Match';

  const item = (label: string, onClick: () => void, testId?: string) => (
    <button data-testid={testId} className="ops-menu-btn" onClick={() => { soundEngine.playBeep(false); onClick(); }}>
      <span>{label}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
      <div className="w-[min(440px,92vw)] border border-white/15 bg-[#0c0e12]/95 p-5 text-stone-100 shadow-2xl">
        <div className="text-[10px] tracking-[0.32em] text-orange-400">MATCH SUSPENDED</div>
        <h2 className="mt-1 font-display text-3xl font-bold tracking-wide">
          {panel === 'root' ? 'PAUSED' : panel === 'controls' ? 'CONTROLS' : panel === 'audio' ? 'AUDIO' : panel === 'video' ? 'VIDEO' : panel === 'match' ? 'MATCH' : 'SETTINGS'}
        </h2>
        <p className="mt-1 text-[11px] tracking-wide text-stone-500">The round keeps running for the rest of the squad.</p>

        <div className="mt-4 flex flex-col gap-2">
          {panel === 'root' && (
            <>
              {item('Resume', resume, 'pause-resume')}
              {item('Settings', () => setPausePanel('settings'), 'pause-settings')}
              {item('Controls', () => setPausePanel('controls'), 'pause-controls')}
              {item('Audio', () => setPausePanel('audio'), 'pause-audio')}
              {item('Video', () => setPausePanel('video'), 'pause-video')}
              {item('Match info', () => setPausePanel('match'), 'pause-match')}
              {item('Leave match', () => setConfirmLeave(true), 'pause-leave')}
            </>
          )}

          {panel === 'settings' && (
            <>
              <label className="text-[11px] tracking-[0.16em] text-stone-400">
                SENSITIVITY {(mouseSensitivity * 1000).toFixed(1)}
                <input className="mt-1 w-full accent-orange-500" type="range" min="0.5" max="5" step="0.1" value={mouseSensitivity * 1000} onChange={(e) => setMouseSensitivity(Number(e.target.value) / 1000)} />
              </label>
              <label className="text-[11px] tracking-[0.16em] text-stone-400">
                MASTER {Math.round(volume * 100)}%
                <input className="mt-1 w-full accent-orange-500" type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => { const v = Number(e.target.value); setVolume(v); soundEngine.setVolume(v); }} />
              </label>
              <label className="text-[11px] tracking-[0.16em] text-stone-400">
                FIELD OF VIEW {fov}
                <input className="mt-1 w-full accent-orange-500" type="range" min="60" max="110" step="1" value={fov} onChange={(e) => setFov(Number(e.target.value))} />
              </label>
            </>
          )}

          {panel === 'audio' && (
            <label className="text-[11px] tracking-[0.16em] text-stone-400">
              MASTER VOLUME {Math.round(volume * 100)}%
              <input className="mt-2 w-full accent-orange-500" type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => { const v = Number(e.target.value); setVolume(v); soundEngine.setVolume(v); soundEngine.playBeep(false); }} />
            </label>
          )}

          {panel === 'video' && (
            <label className="text-[11px] tracking-[0.16em] text-stone-400">
              FIELD OF VIEW {fov}
              <input className="mt-2 w-full accent-orange-500" type="range" min="60" max="110" step="1" value={fov} onChange={(e) => setFov(Number(e.target.value))} />
            </label>
          )}

          {panel === 'controls' && (
            <div className="max-h-72 overflow-y-auto">
              {BIND_LABELS.map(([action, label]) => (
                <button
                  key={action}
                  className="flex w-full items-center justify-between border-b border-white/10 py-2 text-left text-xs"
                  onClick={() => setListening(action)}
                >
                  <span className="text-stone-300">{label}</span>
                  <span className="border border-white/20 px-2 py-0.5 tracking-[0.14em] text-orange-200">
                    {listening === action ? 'PRESS KEY' : prettyKey(keybinds[action] || '')}
                  </span>
                </button>
              ))}
            </div>
          )}

          {panel === 'match' && (
            <div className="text-sm text-stone-300">
              <div className="flex justify-between border-b border-white/10 py-2"><span>Map</span><span>{mapName}</span></div>
              <div className="flex justify-between border-b border-white/10 py-2"><span>Mode</span><span>{modeName}</span></div>
              <div className="flex justify-between border-b border-white/10 py-2"><span>Round</span><span>{currentRound}</span></div>
              <div className="flex justify-between border-b border-white/10 py-2"><span>Score</span><span>{alphaRoundsWon} – {bravoRoundsWon}</span></div>
              <div className="flex justify-between border-b border-white/10 py-2"><span>Clock</span><span>{phaseTimeRemaining}s</span></div>
              <div className="mt-2 text-[11px] tracking-[0.14em] text-stone-500">{players.length} operators connected</div>
            </div>
          )}

          {panel !== 'root' && item('Back', () => setPausePanel('root'))}
          {panel !== 'root' && item('Resume', resume, 'pause-resume')}
        </div>

        {confirmLeave && (
          <div className="mt-4 border border-orange-500/50 bg-black p-3">
            <p className="text-sm">Leave this match and return to the menu?</p>
            <div className="mt-3 flex gap-2">
              <button data-testid="pause-confirm-leave" className="ops-menu-btn" onClick={leave}>Confirm leave</button>
              <button className="ops-menu-btn" onClick={() => setConfirmLeave(false)}>Stay</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
