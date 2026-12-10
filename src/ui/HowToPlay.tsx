import { useEffect, useState } from 'react';
import { SPELLS, type SpellId } from '../game/spells';
import { WORLDS } from '../game/worlds';
import HandSvg, { type HandPose } from './HandSvg';
import { Btn, theme } from './common';

const DEMO: Record<SpellId, { poses: HandPose[]; two?: boolean; move?: string }> = {
  fire: { poses: ['fist', 'open'], move: 'push' },
  shield: { poses: ['open'] },
  lightning: { poses: ['victory'] },
  ice: { poses: ['open'], two: true, move: 'apart' },
  meteor: { poses: ['point'], move: 'circle' },
  blackhole: { poses: ['pinch'] },
  heal: { poses: ['thumb'] },
  arrows: { poses: ['horns'] },
  timewarp: { poses: ['fist'], two: true },
  gust: { poses: ['open'], move: 'swipe' },
  tornado: { poses: ['shaka'] },
  quake: { poses: ['fist'], move: 'slam' },
};

const RULES = [
  'Stand back so both hands are visible to the camera.',
  'Ghosts float in from the edges — destroy them before they reach you.',
  'Dodge or shield against glowing orbs. Your health drains when hit.',
  'Mana refills over time. Strong spells cost more.',
  'Combine elements: freeze a ghost, then shatter it for bonus damage.',
  'Clear 10 levels to face the world boss and earn a new power.',
];

export default function HowToPlay({ unlocked, onBack, onReady, world = 1 }: { unlocked: string[]; onBack: () => void; onReady: () => void; world?: number }) {
  const [sel, setSel] = useState<SpellId>('fire');
  const [f, setF] = useState(0);
  const w = WORLDS[Math.max(0, world - 1)];
  const d = DEMO[sel];
  const info = SPELLS.find((s) => s.id === sel)!;
  const locked = info.world > 0 && !unlocked.includes(info.id);

  useEffect(() => {
    setF(0);
    const id = setInterval(() => setF((v) => v + 1), 1000);
    return () => clearInterval(id);
  }, [sel]);

  const pose = d.poses[f % d.poses.length];
  const anim = d.move ? `demo-${d.move}` : '';

  return (
    <div className="ow absolute inset-0 z-10 overflow-y-auto" dir="ltr" style={{ ...theme(w), background: `radial-gradient(ellipse at 50% 30%, ${w.hi}, #05020f 75%)` }}>
      <div className="mx-auto flex min-h-full max-w-6xl flex-col px-4 py-5">
        <h2 className="otitle text-center" style={{ fontSize: 'clamp(26px,5vh,44px)' }}>HOW TO PLAY</h2>
        <div className="mt-3 grid flex-1 gap-6 md:grid-cols-[1fr_1.15fr_1fr]">
          <div className="oscroll p-5" style={{ alignSelf: 'start' }}>
            <div className="mb-2 text-center text-lg font-bold tracking-widest">RULES</div>
            <ul className="space-y-2.5 text-[15px] leading-snug" style={{ fontFamily: 'Gelasio, Georgia, serif' }}>
              {RULES.map((r, i) => (
                <li key={i} className="flex gap-2">
                  <span style={{ color: '#a8701c' }}>◆</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="oframe w-full max-w-md">
              <div style={{ aspectRatio: '4/3.4' }}>
                <div className="orunes" style={{ top: 8 }}>ᚱ ᚦ ᛉ ᛟ ᚠ ᛞ ᚱ ᚦ ᛉ ᛟ</div>
                <div className="flex h-full items-center justify-center gap-6">
                  <div key={sel + f} className={anim} style={{ width: '34%' }}>
                    <HandSvg pose={pose} color={w.acc} width={170} circle />
                  </div>
                  {d.two && (
                    <div key={sel + 'b' + f} className={anim + '-r'} style={{ width: '34%' }}>
                      <HandSvg pose={pose} color={w.acc} width={170} flip circle />
                    </div>
                  )}
                </div>
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-3 py-2 text-center">
                  <div className="text-lg font-bold" style={{ color: w.title }}>{info.icon} {info.name}</div>
                  <div className="text-[13px] text-white/80" style={{ fontFamily: 'Gelasio, Georgia, serif' }}>{info.how}</div>
                </div>
              </div>
            </div>
            {locked && <div className="text-sm tracking-widest" style={{ color: w.acc }}>🔒 UNLOCKS AFTER WORLD {info.world} BOSS</div>}
          </div>

          <div className="obook px-3 py-2" style={{ alignSelf: 'start' }}>
            <div className="mb-1 text-center text-base font-bold tracking-widest">SPELLBOOK</div>
            <div>
              {SPELLS.map((s) => {
                const lk = s.world > 0 && !unlocked.includes(s.id);
                return (
                  <button key={s.id} onClick={() => setSel(s.id)} className="flex w-full items-center gap-2 rounded px-2 py-0.5 text-left" style={{ background: s.id === sel ? 'rgba(168,112,28,.35)' : 'transparent', opacity: lk ? 0.6 : 1, outline: s.id === sel ? '1.5px solid #a8701c' : 'none' }}>
                    <span className="text-xl">{lk ? '🔒' : s.icon}</span>
                    <span className="flex-1 text-[14px] font-bold leading-tight">
                      {s.name}
                      <span className="block text-[11px] font-normal opacity-75" style={{ fontFamily: 'Gelasio, Georgia, serif' }}>
                        {lk ? `Unlocks in World ${s.world}` : s.gesture}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-center gap-4 pb-2">
          <Btn small i={1} onClick={onBack}>Back</Btn>
          <Btn small i={3} sel onClick={onReady}>I’m Ready</Btn>
        </div>
      </div>
    </div>
  );
}
