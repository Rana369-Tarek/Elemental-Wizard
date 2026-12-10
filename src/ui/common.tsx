import type { CSSProperties, ReactNode } from 'react';
import type { World } from '../game/worlds';
import { audio } from '../game/audio';

export const theme = (w: World): CSSProperties =>
  ({ '--acc': w.acc, '--accrgb': w.accRgb, '--hi': w.hi, '--lo': w.lo, '--title': w.title }) as CSSProperties;

const RUNES = ['ᚱ', 'ᚦ', 'ᛉ', 'ᛟ', 'ᚠ', 'ᛞ'];

export function Btn({ children, onClick, sel, small, onHover, i = 0 }: { children: ReactNode; onClick?: () => void; sel?: boolean; small?: boolean; onHover?: () => void; i?: number }) {
  return (
    <button className={`obtn ${sel ? 'sel' : ''} ${small ? 'small' : ''}`} onClick={() => { audio.unlock(); audio.play('click'); onClick?.(); }} onMouseEnter={() => { audio.play('hover'); onHover?.(); }}>
      <span className="o" />
      <span className="i" />
      <span className="l" />
      <span className="r" style={{ left: 22 }}>
        <b>{RUNES[i % 6]}</b>
      </span>
      <span className="r" style={{ right: 22 }}>
        <b>{RUNES[(i + 2) % 6]}</b>
      </span>
      <span className="t">{children}</span>
    </button>
  );
}

export function Plate({ w, width = 620 }: { w: World; width?: number | string }) {
  return (
    <svg viewBox="-10 -14 660 170" style={{ width, maxWidth: '88vw', display: 'block', overflow: 'visible' }} aria-hidden>
      <defs>
        <linearGradient id="pgd" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0b8" />
          <stop offset=".5" stopColor="#c98a24" />
          <stop offset="1" stopColor="#ffd98a" />
        </linearGradient>
        <linearGradient id="pfc" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={w.hi} />
          <stop offset="1" stopColor={w.lo} />
        </linearGradient>
      </defs>
      <path d="M20 70 Q20 40 60 36 L230 36 Q270 36 290 22 Q310 4 320 -6 Q330 4 350 22 Q370 36 410 36 L580 36 Q620 40 620 70 Q620 100 580 104 L410 104 Q370 104 350 118 Q330 136 320 146 Q310 136 290 118 Q270 104 230 104 L60 104 Q20 100 20 70Z" fill="url(#pfc)" stroke="url(#pgd)" strokeWidth="6" strokeLinejoin="round" />
      <path d="M40 70 Q40 52 66 50 L236 50 Q280 50 300 34 Q312 22 320 14 Q328 22 340 34 Q360 50 404 50 L574 50 Q600 52 600 70 Q600 88 574 90 L404 90 Q360 90 340 106 Q328 118 320 128 Q312 118 300 106 Q280 90 236 90 L66 90 Q40 88 40 70Z" fill="none" stroke={w.acc} strokeWidth="2" opacity=".85" />
      <path d="M-6 70 Q10 50 20 70 Q10 90 -6 70Z M646 70 Q630 50 620 70 Q630 90 646 70Z" fill="url(#pgd)" stroke="#6a4010" strokeWidth="1.5" />
      <path d="M320 -16 L338 6 L320 28 L302 6Z" fill={w.acc} stroke="url(#pgd)" strokeWidth="3.5" />
      <path d="M320 138 L332 150 L320 162 L308 150Z" fill={w.acc} stroke="url(#pgd)" strokeWidth="3" />
      <g fill={w.acc} opacity=".9">
        {[90, 130, 170, 470, 510, 550].map((x) => (
          <rect key={x} x={x} y="64" width="5" height="12" transform={`rotate(45 ${x + 2} 70)`} />
        ))}
      </g>
    </svg>
  );
}

export function Stars({ n, size = 18 }: { n: number; size?: number }) {
  return (
    <span style={{ fontSize: size, letterSpacing: 2 }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ color: i < n ? '#ffd36a' : '#4a3a6a', textShadow: i < n ? '0 0 8px #ffb347' : 'none' }}>
          ★
        </span>
      ))}
    </span>
  );
}
