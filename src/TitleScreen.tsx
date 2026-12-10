import { useEffect, useState } from 'react';
import { WORLDS } from './game/worlds';
import HandSvg from './ui/HandSvg';
import { Btn, Plate, theme } from './ui/common';

const ITEMS = [
  { id: 'start', label: 'Start Game' },
  { id: 'worlds', label: 'Worlds' },
  { id: 'how', label: 'How to Play' },
  { id: 'train', label: 'Training Grounds' },
] as const;
export type TitleAction = (typeof ITEMS)[number]['id'];

const GEST = ['🖐️', '✊', '✌️', '☝️', '👌', '🙌'];

export default function TitleScreen({ onAction, error }: { onAction: (a: TitleAction) => void; error: string }) {
  const [idx, setIdx] = useState(0);
  const [sel, setSel] = useState(0);
  const w = WORLDS[idx];

  // تبدّل العوالم كل 5 ثوانٍ
  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % WORLDS.length), 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's') setSel((v) => (v + 1) % ITEMS.length);
      else if (e.key === 'ArrowUp' || e.key === 'w') setSel((v) => (v + ITEMS.length - 1) % ITEMS.length);
      else if (e.key === 'Enter') onAction(ITEMS[sel].id);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  return (
    <div className="ow absolute inset-0 z-10 overflow-y-auto overflow-x-hidden bg-black" dir="ltr" style={theme(w)}>
      {WORLDS.map((x, i) => (
        <div key={x.id} className="ow-bg" style={{ backgroundImage: `url(${x.img})`, opacity: i === idx ? 1 : 0 }} />
      ))}
      <div className="absolute inset-0" style={{ background: 'rgba(3,0,12,.22)' }} />
      <div className="ow-vig" />

      {error && (
        <div className="fixed left-1/2 top-3 z-30 w-[min(92vw,560px)] -translate-x-1/2 rounded-lg border border-red-400/60 bg-red-950/85 px-4 py-2.5 text-center text-sm text-red-100 shadow-lg" style={{ fontFamily: 'Cairo, sans-serif' }} dir="auto" role="alert">
          {error}
        </div>
      )}
      <div className="relative mx-auto flex min-h-full flex-col items-center justify-center gap-0 px-3 py-4">
        <div className="relative" style={{ filter: `drop-shadow(0 0 20px ${w.acc}) drop-shadow(0 6px 10px rgba(0,0,0,.7))`, transition: 'filter 1s' }}>
          <Plate w={w} width="min(600px, 80vw, 64vh)" />
          <div className="absolute left-0 right-0 text-center font-bold" style={{ top: '27%', fontSize: 'clamp(26px, min(6vw, 7.4vh), 58px)', letterSpacing: '.14em', paddingLeft: '.14em', color: '#ffe9a8', textShadow: `0 3px 0 #3b1c00, 0 0 18px ${w.acc}` }}>
            ELEMENTAL
          </div>
        </div>
        <div style={{ marginTop: '-0.6vh', filter: `drop-shadow(0 5px 0 rgba(0,0,0,.65)) drop-shadow(0 0 26px ${w.acc})`, transition: 'filter 1s' }}>
          <h1
            style={{
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: '.07em',
              paddingLeft: '.07em',
              fontSize: 'clamp(54px, min(12vw, 15.5vh), 124px)',
              backgroundImage: `linear-gradient(180deg,#fff 5%,${w.title} 35%,${w.acc} 88%)`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              color: 'transparent',
            }}
          >
            WIZARD
          </h1>
        </div>

        {/* الشعار: يدان ودائرة تعاويذ */}
        <div className="flex items-start justify-center" style={{ marginTop: '1.2vh' }}>
          <div className="hand-float" style={{ width: 'clamp(70px, 13vh, 130px)', marginTop: 14 }}>
            <HandSvg pose="open" color={w.acc} width={130} flip />
          </div>
          <div className="relative" style={{ width: 'clamp(110px, 21vh, 200px)', aspectRatio: '1', margin: '0 4px' }}>
            <svg viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full">
              <g fill="none" stroke={w.acc}>
                <circle r="96" strokeWidth="2.5" />
                <circle r="84" strokeWidth="1" strokeDasharray="3 6" />
                <polygon points="0,-78 68,39 -68,39" strokeWidth="1.5" opacity=".7" />
                <polygon points="0,78 68,-39 -68,-39" strokeWidth="1.5" opacity=".7" />
              </g>
              <circle r="96" fill="none" stroke="#e0a83a" strokeWidth="1" opacity=".7" />
            </svg>
            {GEST.map((g, i) => {
              const a = ((-90 + i * 60) * Math.PI) / 180;
              return (
                <div
                  key={i}
                  className="absolute flex items-center justify-center rounded-full"
                  style={{
                    left: `${50 + Math.cos(a) * 33}%`,
                    top: `${50 + Math.sin(a) * 33}%`,
                    width: '20%',
                    aspectRatio: '1',
                    transform: 'translate(-50%,-50%)',
                    border: `2.5px solid ${i % 2 ? w.acc : '#e0a83a'}`,
                    background: `radial-gradient(circle,${w.hi},${w.lo})`,
                    boxShadow: `0 0 14px ${w.acc}`,
                    fontSize: 'clamp(11px,2.2vh,19px)',
                  }}
                >
                  {g}
                </div>
              );
            })}
          </div>
          <div className="hand-float" style={{ width: 'clamp(70px, 13vh, 130px)', marginTop: 14, animationDelay: '.5s' }}>
            <HandSvg pose="open" color={w.acc} width={130} />
          </div>
        </div>

        <div className="flex flex-col items-center" style={{ gap: 'clamp(4px,.9vh,8px)', marginTop: '1vh' }}>
          {ITEMS.map((it, i) => (
            <Btn key={it.id} i={i} sel={i === sel} onHover={() => setSel(i)} onClick={() => onAction(it.id)}>
              {it.label}
            </Btn>
          ))}
        </div>


        <div className="mt-3 flex flex-col items-center gap-1.5">
          <div style={{ fontWeight: 700, fontSize: 15, letterSpacing: '.32em', color: w.title, textShadow: `0 0 12px ${w.acc}`, transition: 'color 1s' }}>
            WORLD {w.id} — {w.name.toUpperCase()}
          </div>
          <div className="flex gap-2">
            {WORLDS.map((x, i) => (
              <div key={x.id} style={{ width: i === idx ? 44 : 12, height: 5, borderRadius: 3, background: i === idx ? x.acc : 'rgba(255,255,255,.3)', boxShadow: i === idx ? `0 0 10px ${x.acc}` : 'none', transition: 'all .6s' }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
