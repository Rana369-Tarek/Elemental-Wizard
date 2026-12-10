import type { GhostKind } from './ghosts';
import type { SpellId } from './spells';
import w1 from '../assets/world1.jpg';
import w2 from '../assets/world2.jpg';
import w3 from '../assets/world3.jpg';
import w4 from '../assets/world4.jpg';
import w5 from '../assets/world5.jpg';

export interface World {
  id: number; // 1..5
  name: string;
  tagline: string;
  img: string;
  acc: string; // لون التوهّج
  accRgb: string;
  hi: string; // أعلى تدرّج الأزرار
  lo: string; // أسفل تدرّج الأزرار
  title: string; // لون عنوان فاتح
  reward: SpellId;
  boss: string;
  bossHue: number; // دوران لون الزعيم
}

export const WORLDS: World[] = [
  { id: 1, name: 'Whispering Woods', tagline: 'Where restless spirits drift between the trees', img: w1, acc: '#5ff0d0', accRgb: '95,240,208', hi: '#0f4a4a', lo: '#06242a', title: '#d8fff4', reward: 'arrows', boss: 'The Hollow King', bossHue: 120 },
  { id: 2, name: 'Celestial Spire', tagline: 'An observatory above the sleeping stars', img: w2, acc: '#b49cff', accRgb: '180,156,255', hi: '#3a2478', lo: '#170c40', title: '#ece6ff', reward: 'timewarp', boss: 'Astral Specter', bossHue: 0 },
  { id: 3, name: 'Arcane Library', tagline: 'Forbidden tomes whisper to the dead', img: w3, acc: '#ffc861', accRgb: '255,200,97', hi: '#5a3512', lo: '#2a1608', title: '#fff0c8', reward: 'gust', boss: 'The Tome Lich', bossHue: 200 },
  { id: 4, name: 'Obelisk Sands', tagline: 'Buried gods wake beneath the dunes', img: w4, acc: '#7ad3ff', accRgb: '122,211,255', hi: '#16406a', lo: '#08182e', title: '#e0f5ff', reward: 'tornado', boss: 'Sand Pharaoh', bossHue: 60 },
  { id: 5, name: 'Ember Caverns', tagline: 'The ghost king’s molten throne', img: w5, acc: '#ff7a3a', accRgb: '255,122,58', hi: '#6a1c0a', lo: '#2a0804', title: '#ffe2c0', reward: 'quake', boss: 'Magma Lord', bossHue: 300 },
];

// ───────────── إعداد المستويات ─────────────
export interface WaveCfg {
  kinds: GhostKind[];
  count: number;
  interval: number;
  boss?: boolean;
}
export interface LevelCfg {
  waves: WaveCfg[];
  diff0: number;
  bossHp: number;
  d: number; // رقم الصعوبة الكلي 1..50
}

const AVAIL: [GhostKind, number][] = [
  ['wisp', 1],
  ['phantom', 3],
  ['wraith', 6],
  ['flame', 10],
  ['banshee', 15],
  ['brute', 21],
];

export function levelCfg(world: number, level: number): LevelCfg {
  const d = world * 10 + level; // world 0-based
  const avail = AVAIL.filter(([, from]) => d >= from).map(([k]) => k);
  const pool = avail.slice(-4);
  if (pool.length < 3) pool.unshift('wisp');
  const boss = level === 10;
  const n = boss ? 2 : 2 + (level >= 4 ? 1 : 0) + (level >= 8 ? 1 : 0);
  const waves: WaveCfg[] = [];
  for (let i = 0; i < n; i++) {
    waves.push({
      kinds: pool,
      count: Math.max(4, Math.min(16, Math.round(4 + d * 0.2 + i * 1.5))),
      interval: Math.max(1.3, 3.2 - d * 0.035 - i * 0.1),
    });
  }
  if (boss) waves.push({ kinds: ['boss'], count: 1, interval: 1, boss: true });
  return { waves, diff0: Math.min(1.5, 0.9 + d * 0.012), bossHp: 0.5 + 0.3 * world, d };
}

// ───────────── التقدّم المحفوظ ─────────────
export interface Progress {
  stars: number[][]; // [world][level-1] = 0..3
  spells: SpellId[]; // التعاويذ المكتسبة
  seenHow: boolean;
}

const KEY = 'elemental-wizard-progress-v1';

export function emptyProgress(): Progress {
  return { stars: WORLDS.map(() => Array(10).fill(0)), spells: [], seenHow: false };
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Progress;
      if (Array.isArray(p.stars) && p.stars.length === WORLDS.length) return { ...emptyProgress(), ...p };
    }
  } catch {
    /* ignore */
  }
  return emptyProgress();
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

export function levelOpen(p: Progress, w: number, l: number) {
  if (l === 1) return w === 0 || p.stars[w - 1][9] > 0;
  return p.stars[w][l - 2] > 0;
}
export function worldOpen(p: Progress, w: number) {
  return levelOpen(p, w, 1);
}
export function worldStars(p: Progress, w: number) {
  return p.stars[w].reduce((a, b) => a + b, 0);
}
export function nextLevel(p: Progress): { w: number; l: number } {
  for (let w = 0; w < WORLDS.length; w++) for (let l = 1; l <= 10; l++) if (levelOpen(p, w, l) && p.stars[w][l - 1] === 0) return { w, l };
  return { w: WORLDS.length - 1, l: 10 };
}
