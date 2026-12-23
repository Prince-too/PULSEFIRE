'use client';

import React, { useState } from 'react';
import { CHARACTER_REGISTRY, CharacterId } from '../../../../shared/src/characters';
import { WEAPON_REGISTRY } from '../../../../shared/src/weapons';
import { GAME_MODE_REGISTRY } from '../../../../shared/src/gameModes';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../game/audio/soundEngine';

type Panel = 'play' | 'modes' | 'operators' | 'weapons' | 'news';

const HERO: Record<string, string> = {
  disruptor: '/briefing/cipher-hero.jpg',
  engineer: '/briefing/mason-hero.jpg',
  controller: '/briefing/onyx-hero.jpg',
};

interface MainMenuProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  ping: number;
  isQuickPlaying: boolean;
  onQuickPlay: () => void;
  onCreate: () => void;
  onJoin: () => void;
  onSettings: () => void;
  onManual: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  playerName,
  setPlayerName,
  ping,
  isQuickPlaying,
  onQuickPlay,
  onCreate,
  onJoin,
  onSettings,
  onManual,
}) => {
  const [panel, setPanel] = useState<Panel>('play');
  const characterId = useGameStore((s) => s.characterId);
  const setCharacterId = useGameStore((s) => s.setCharacterId);
  const hero = HERO[characterId];
  const selected = CHARACTER_REGISTRY[characterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.DISRUPTOR];

  const open = (next: Panel) => {
    soundEngine.playBeep(false);
    setPanel(next);
  };

  const nav = (id: Panel, index: string, label: string) => (
    <button
      className={`flex w-full items-center gap-3 border-l-2 px-3 py-2 text-left text-[12px] tracking-[0.18em] uppercase ${
        panel === id ? 'border-orange-500 bg-white/5 text-white' : 'border-transparent text-stone-400 hover:text-white'
      }`}
      onClick={() => open(id)}
    >
      <span className="w-6 text-orange-400">{index}</span>
      {label}
    </button>
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black text-stone-100">
      {hero ? (
        <img src={hero} alt="" className="absolute inset-0 h-full w-full object-cover object-[center_20%]" />
      ) : (
        <div className="absolute inset-0" style={{ background: `linear-gradient(120deg, #07080c, ${selected.armorColor} 70%, ${selected.accentColor})` }} />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/25" />

      <div className="relative z-10 flex h-full flex-col">
        <header className="flex items-center justify-between px-6 py-4">
          <div>
            <div className="text-[10px] tracking-[0.42em] text-orange-400">PULSEFIRE</div>
            <div className="font-display text-xl font-bold tracking-[0.28em]">OPERATIONS</div>
          </div>
          <label className="flex items-center gap-2 border border-white/20 bg-black/50 px-3 py-1.5">
            <span className="text-[10px] tracking-[0.16em] text-stone-500">CALLSIGN</span>
            <input
              aria-label="Callsign"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value.substring(0, 16))}
              className="w-28 bg-transparent text-xs font-bold uppercase tracking-[0.12em] outline-none"
            />
            <span className="text-[10px] text-emerald-300">{ping > 0 ? `${ping}ms` : 'LINK'}</span>
          </label>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[240px_minmax(0,460px)_1fr]">
          <nav className="flex flex-col justify-center gap-1 px-4">
            {nav('play', '01', 'Play')}
            <button className="flex w-full items-center gap-3 border-l-2 border-transparent px-3 py-2 text-left text-[12px] tracking-[0.18em] text-stone-400 uppercase hover:text-white" onClick={() => { soundEngine.playBeep(false); onCreate(); }}>
              <span className="w-6 text-orange-400">02</span> Multiplayer
            </button>
            <button data-testid="join-room-btn" className="flex w-full items-center gap-3 border-l-2 border-transparent px-3 py-2 text-left text-[12px] tracking-[0.18em] text-stone-400 uppercase hover:text-white" onClick={() => { soundEngine.playBeep(false); onJoin(); }}>
              <span className="w-6 text-orange-400">03</span> Join Squad
            </button>
            {nav('modes', '04', 'Game Modes')}
            {nav('operators', '05', 'Operators')}
            {nav('weapons', '06', 'Weapons')}
            <button className="flex w-full items-center gap-3 border-l-2 border-transparent px-3 py-2 text-left text-[12px] tracking-[0.18em] text-stone-400 uppercase hover:text-white" onClick={() => { soundEngine.playBeep(false); onSettings(); }}>
              <span className="w-6 text-orange-400">07</span> Settings
            </button>
            {nav('news', '08', 'Updates')}
            <button className="flex w-full items-center gap-3 border-l-2 border-transparent px-3 py-2 text-left text-[12px] tracking-[0.18em] text-stone-400 uppercase hover:text-white" onClick={() => { soundEngine.playBeep(false); onManual(); }}>
              <span className="w-6 text-orange-400">09</span> Field Manual
            </button>
          </nav>

          <section className="flex flex-col justify-end px-6 pb-8 md:justify-center">
            {panel === 'play' && (
              <div>
                <div className="text-[10px] tracking-[0.28em] text-orange-300">{selected.callsign}</div>
                <h1 className="font-display text-5xl font-bold leading-none">{selected.name}</h1>
                <p className="mt-3 max-w-sm text-sm text-stone-300">{selected.tagline}</p>
                <div className="mt-6 flex flex-col gap-2">
                  <button data-testid="quick-play-btn" disabled={isQuickPlaying} className="ops-menu-btn" onClick={() => { soundEngine.playBeep(false); onQuickPlay(); }}>
                    {isQuickPlaying ? 'Connecting' : 'Quick Match'}
                  </button>
                  <button data-testid="create-room-btn" className="ops-menu-btn" onClick={() => { soundEngine.playBeep(false); onCreate(); }}>
                    Open a lobby
                  </button>
                </div>
              </div>
            )}
            {panel === 'modes' && (
              <div className="max-h-[70vh] overflow-y-auto">
                <h2 className="font-display text-3xl font-bold">Modes</h2>
                <div className="mt-3 flex flex-col gap-2">
                  {Object.values(GAME_MODE_REGISTRY).map((mode) => (
                    <button key={mode.id} className="border border-white/15 bg-black/50 p-3 text-left hover:border-orange-500" onClick={() => { soundEngine.playBeep(false); onCreate(); }}>
                      <div className="text-sm tracking-[0.14em]">{mode.name}</div>
                      <div className="mt-1 text-xs text-stone-400">{mode.tagline}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {panel === 'operators' && (
              <div className="max-h-[70vh] overflow-y-auto">
                <h2 className="font-display text-3xl font-bold">Operators</h2>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {Object.values(CHARACTER_REGISTRY).map((c) => (
                    <button
                      key={c.id}
                      className={`border p-3 text-left ${characterId === c.id ? 'border-orange-500 bg-orange-500/10' : 'border-white/15 bg-black/50'}`}
                      onClick={() => { soundEngine.playBeep(false); setCharacterId(c.id); }}
                    >
                      <div className="text-sm font-bold">{c.name}</div>
                      <div className="text-[10px] tracking-[0.12em] text-stone-400">{c.role}</div>
                      <div className="mt-1 text-[11px] text-stone-300">{c.ability.name}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {panel === 'weapons' && (
              <div className="max-h-[70vh] overflow-y-auto">
                <h2 className="font-display text-3xl font-bold">Arsenal</h2>
                <div className="mt-3 flex flex-col gap-2">
                  {Object.values(WEAPON_REGISTRY).map((w) => (
                    <div key={w.id} className="border border-white/15 bg-black/55 p-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm font-bold">{w.name}</span>
                        <span className="text-[10px] tracking-[0.14em] text-orange-300">{w.category}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-stone-400">{w.tagline}</p>
                      <div className="mt-2 grid grid-cols-4 gap-2 text-[10px] tracking-[0.08em] text-stone-300">
                        <span>{w.damage} DMG</span>
                        <span>{w.magazineSize} MAG</span>
                        <span>{w.fireRate.toFixed(1)} RPS</span>
                        <span>${w.price}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {panel === 'news' && (
              <div>
                <h2 className="font-display text-3xl font-bold">Field notes</h2>
                <ul className="mt-3 space-y-3 text-sm text-stone-300">
                  <li className="border border-white/10 bg-black/50 p-3">Sites A and B take a plant. Alpha carries the charge. Bravo defuses. Hold F on the ring.</li>
                  <li className="border border-white/10 bg-black/50 p-3">Esc opens the match menu. The round does not freeze for the other operators.</li>
                  <li className="border border-white/10 bg-black/50 p-3">Choose an operator here. That kit is the one that deploys with you.</li>
                </ul>
              </div>
            )}
          </section>
          <div />
        </div>
      </div>
    </div>
  );
};
