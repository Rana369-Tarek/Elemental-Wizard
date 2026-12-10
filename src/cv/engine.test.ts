// اختبارات المحرك على أيدٍ اصطناعية (بدون كاميرا): كل تعويذة تُطلَق بحركتها وبوقتها.
import { describe, expect, it } from 'vitest';
import { GestureEngine } from './engine';
import { makeHand, rules } from './pose';
import type { Pt } from './features';

const O = [8, 12, 16, 20]; // كل الأصابع مفتوحة

/** يبني يداً (21 نقطة): المعصم أسفل والأصابع للأعلى. fingers = أرقام أطراف الأصابع المفتوحة */
function hand(fingers: number[], { cx = 640, cy = 400, thumb = false, pinch = false } = {}): Pt[] {
  const s = 100;
  const p: Pt[] = Array.from({ length: 21 }, () => [cx, cy]);
  [[1, -0.6], [5, -0.3], [9, 0], [13, 0.3], [17, 0.6]].forEach(([i, off]) => (p[i] = [cx + off * s, cy - 0.9 * s]));
  p[2] = [cx - 0.35 * s, cy - 0.35 * s];
  p[3] = [cx - 0.5 * s, cy - 0.6 * s];
  p[4] = [cx - 0.45 * s, cy - 0.7 * s];
  [[8, 6, 5], [12, 10, 9], [16, 14, 13], [20, 18, 17]].forEach(([tip, pip, mcp]) => {
    const x = p[mcp][0];
    p[pip] = [x, p[mcp][1] - 0.35 * s];
    p[tip] = [x, p[mcp][1] - (fingers.includes(tip) ? 1.1 : 0.15) * s];
    p[tip - 1] = [x, (p[pip][1] + p[tip][1]) / 2];
  });
  if (thumb) [p[3], p[4]] = [[cx - 0.7 * s, cy - 0.9 * s], [cx - 0.8 * s, cy - 1.6 * s]];
  if (pinch) p[4] = [p[8][0] + 2, p[8][1] + 2];
  return p;
}

/** يمرّر لقطات (وقت، أيدي) على محرك جديد ويرجع أسماء التعاويذ */
function run(frames: [number, Pt[][]][]) {
  const e = new GestureEngine(1280, 720);
  const spells = frames.flatMap(([t, hs]) => e.update(hs.map((h) => makeHand(h, rules(h))), t).map((x) => x.type));
  return { spells, e };
}
const hold = (h: Pt[][], from: number, to: number): [number, Pt[][]][] => Array.from({ length: Math.ceil((to - from) / 33) }, (_, i) => [from + i * 33, h]);

describe('rules: pose from landmarks', () => {
  it.each([
    ['open', hand(O)], ['fist', hand([])], ['point', hand([8])], ['two', hand([8, 12])],
    ['horns', hand([8, 20])], ['shaka', hand([20], { thumb: true })], ['thumb', hand([], { thumb: true })], ['pinch', hand(O, { pinch: true })],
  ])('%s', (name, pts) => expect(rules(pts as Pt[])).toBe(name));
});

describe('spells', () => {
  it('fire: fist then open', () => expect(run([...hold([hand([])], 0, 400), ...hold([hand(O)], 400, 600)]).spells).toEqual(['fire']));
  it('lightning: two fingers', () => expect(run(hold([hand([8, 12])], 0, 700)).spells).toContain('lightning'));
  it('arrows / tornado / heal / blackhole by holding a pose', () => {
    expect(run(hold([hand([8, 20])], 0, 600)).spells).toContain('arrows');
    expect(run(hold([hand([20], { thumb: true })], 0, 700)).spells).toContain('tornado');
    expect(run(hold([hand([], { thumb: true })], 0, 900)).spells).toContain('heal');
    expect(run(hold([hand(O, { pinch: true })], 0, 700)).spells).toContain('blackhole');
  });
  it('shield: only after 1 second of open palm', () => {
    expect(run(hold([hand(O)], 0, 800)).e.shields).toHaveLength(0);
    expect(run(hold([hand(O)], 0, 1400)).e.shields).toHaveLength(1);
  });
  it('gust: fast sideways swipe of an open palm', () => expect(run(Array.from({ length: 14 }, (_, i) => [i * 33, [hand(O, { cx: 300 + i * 60 })]] as [number, Pt[][]])).spells).toContain('gust'));
  it('quake: fist dropping fast', () => {
    const still = hold([hand([], { cy: 200 })], 0, 264);
    const drop = Array.from({ length: 8 }, (_, i) => [264 + i * 33, [hand([], { cy: 200 + i * 60 })]] as [number, Pt[][]]);
    expect(run([...still, ...drop]).spells).toContain('quake');
  });
  it('meteor: circle drawn with the index finger', () => {
    const circle = Array.from({ length: 40 }, (_, i) => [i * 33, [hand([8], { cx: 640 + 150 * Math.cos(i / 36 * 2 * Math.PI), cy: 500 + 150 * Math.sin(i / 36 * 2 * Math.PI) })]] as [number, Pt[][]]);
    expect(run(circle).spells).toContain('meteor');
  });
  it('time warp: two fists together (and no ice)', () => {
    const r = run(hold([hand([], { cx: 600 }), hand([], { cx: 680 })], 0, 900)).spells;
    expect(r).toContain('timewarp');
    expect(r).not.toContain('ice');
  });
  it('ice: both hands together then apart', () => {
    const together = hold([hand(O, { cx: 560 }), hand(O, { cx: 640 })], 0, 300);
    const apart = hold([hand(O, { cx: 200 }), hand(O, { cx: 1100 })], 300, 500);
    expect(run([...together, ...apart]).spells).toContain('ice');
  });
});
