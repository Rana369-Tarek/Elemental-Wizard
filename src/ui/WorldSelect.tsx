import { useState } from 'react';
import { WORLDS, levelOpen, worldOpen, worldStars, type Progress } from '../game/worlds';
import { SPELL_BY_ID } from '../game/spells';
import { Btn, Stars, theme } from './common';

export default function WorldSelect({ p, startW, onBack, onPlay }: { p: Progress; startW: number; onBack: () => void; onPlay: (w: number, l: number) => void }) {
  const [wi, setWi] = useState(startW);
  const w = WORLDS[wi];
  const [lv, setLv] = useState(() => {
    for (let l = 1; l <= 10; l++) if (levelOpen(p, startW, l) && p.stars[startW][l - 1] === 0) return l;
    return 1;
  });
  const reward = SPELL_BY_ID[w.reward];
  const got = p.spells.includes(w.reward);

  const pick = (i: number) => {
    setWi(i);
    let n = 1;
    for (let l = 1; l <= 10; l++) if (levelOpen(p, i, l) && p.stars[i][l - 1] === 0) { n = l; break; }
    setLv(worldOpen(p, i) ? n : 1);
  };
  const open = levelOpen(p, wi, lv);

  // مسار متعرّج من 10 عقد
  const node = (l: number) => ({ x: 8 + (l - 1) * 9.4, y: 50 + Math.sin((l - 1) * 0.95) * 30 });

  return (
    <div className="ow absolute inset-0 z-10 overflow-y-auto bg-black" dir="ltr" style={theme(w)}>
      {WORLDS.map((x, i) => (
        <div key={x.id} className="ow-bg" style={{ backgroundImage: `url(${x.img})`, opacity: i === wi ? 1 : 0 }} />
      ))}
      <div className="absolute inset-0" style={{ background: 'rgba(3,0,12,.5)' }} />
      <div className="ow-vig" />
      <div className="relative mx-auto flex min-h-full max-w-5xl flex-col gap-4 px-4 py-5">
        <h2 className="otitle text-center" style={{ fontSize: 'clamp(24px,4.6vh,40px)' }}>CHOOSE YOUR WORLD</h2>

        <div className="grid grid-cols-5 gap-2">
          {WORLDS.map((x, i) => {
            const o = worldOpen(p, i);
            return (
              <button key={x.id} onClick={() => o && pick(i)} className="relative overflow-hidden rounded-md" style={{ aspectRatio: '4/3', border: `2.5px solid ${i === wi ? x.acc : '#8a5a14'}`, boxShadow: i === wi ? `0 0 18px ${x.acc}` : 'none', cursor: o ? 'pointer' : 'not-allowed' }}>
                <div className="absolute inset-0" style={{ backgroundImage: `url(${x.img})`, backgroundSize: 'cover', backgroundPosition: 'center', filter: o ? 'none' : 'grayscale(1) brightness(.4)' }} />
                <div className="absolute inset-x-0 bottom-0 bg-black/65 px-1 py-1 text-center text-[11px] font-bold leading-tight md:text-sm" style={{ color: x.title }}>
                  {o ? x.name : '🔒 Locked'}
                  {o && <div className="text-[10px] opacity-80">★ {worldStars(p, i)}/30</div>}
                </div>
              </button>
            );
          })}
        </div>

        <div className="opanel flex-1 p-4">
          <div className="mb-1 text-center text-lg font-bold tracking-[.25em]" style={{ color: w.title }}>WORLD {w.id} — {w.name.toUpperCase()}</div>
          <div className="mb-2 text-center text-sm italic text-white/70" style={{ fontFamily: 'Gelasio, Georgia, serif' }}>{w.tagline}</div>
          <div className="relative mx-auto w-full" style={{ aspectRatio: '10/2.6', maxWidth: 820 }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <polyline points={Array.from({ length: 10 }, (_, i) => `${node(i + 1).x},${node(i + 1).y}`).join(' ')} fill="none" stroke={w.acc} strokeWidth="1.4" strokeDasharray="3 2" opacity=".6" vectorEffect="non-scaling-stroke" />
            </svg>
            {Array.from({ length: 10 }, (_, i) => {
              const l = i + 1;
              const n = node(l);
              const o = levelOpen(p, wi, l);
              const st = p.stars[wi][i];
              const boss = l === 10;
              return (
                <button key={l} onClick={() => o && setLv(l)} className="absolute flex flex-col items-center" style={{ left: `${n.x}%`, top: `${n.y}%`, transform: 'translate(-50%,-50%)', cursor: o ? 'pointer' : 'not-allowed' }}>
                  <span className="flex items-center justify-center rounded-full font-bold" style={{ width: boss ? 'clamp(36px,6vw,54px)' : 'clamp(28px,4.6vw,42px)', aspectRatio: '1', border: `3px solid ${l === lv ? '#fff' : '#e0a83a'}`, background: o ? `radial-gradient(circle,${w.hi},${w.lo})` : '#1a1426', color: o ? w.title : '#6a5a80', boxShadow: l === lv ? `0 0 18px ${w.acc}` : o ? `0 0 8px ${w.acc}` : 'none', fontSize: 'clamp(12px,2vw,18px)' }}>
                    {!o ? '🔒' : boss ? '👑' : l}
                  </span>
                  {o && st > 0 && <Stars n={st} size={11} />}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm">
            <div className="tracking-widest" style={{ color: w.title }}>{lv === 10 ? `BOSS — ${w.boss.toUpperCase()}` : `LEVEL ${lv}`}</div>
            <div className="flex items-center gap-2" style={{ fontFamily: 'Gelasio, Georgia, serif' }}>
              <span className="text-2xl" style={{ filter: got ? 'none' : 'grayscale(1)' }}>{reward.icon}</span>
              <span>
                <b style={{ color: w.title }}>{reward.name}</b>
                <span className="block text-xs text-white/70">{got ? 'Unlocked' : 'Reward for defeating the boss'}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 pb-1">
          <Btn small i={1} onClick={onBack}>Back</Btn>
          <Btn small i={3} sel onClick={() => open && onPlay(wi, lv)}>{open ? 'Play' : 'Locked'}</Btn>
        </div>
      </div>
    </div>
  );
}
