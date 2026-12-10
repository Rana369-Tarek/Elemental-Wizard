// محرك الحركات: يحوّل تتابع أوضاع اليد (عبر الزمن) إلى تعاويذ.
// الوقت كله بالميلي ثانية، والإحداثيات في الإطار المرجعي (عرضه 1280).
import { dist, type Hand, type PoseName } from './pose';
import type { Pt } from './features';

export interface CvEvent { type: string; x: number; y: number; dx: number; dy: number }
type Track = [number, number, number][]; // (x, y, وقت)
type Cooldowns = Record<string, number>;

const GUST_SPEED = 1500; // بكسل/ثانية
const QUAKE_SPEED = 1500;
const SHIELD_HOLD_MS = 1000; // فتح الكف ثانية => درع

const ev = (type: string, p: Pt, dx = 0, dy = -1): CvEvent => ({ type, x: p[0], y: p[1], dx, dy });
const aim = (type: string, p: Pt, h: Hand) => ev(type, p, h.dir[0], h.dir[1]);
const middle = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** true إذا مرّ وقت التبريد (ويبدأ التبريد من جديد) */
function ready(cd: Cooldowns, key: string, ms: number, now: number) {
  if (now - (cd[key] ?? -1e9) <= ms) return false;
  cd[key] = now;
  return true;
}

// تعاويذ "اثبت على الوضع": [المدة اللازمة، التبريد، الحدث]
const HOLDS: Partial<Record<PoseName, [number, number, (h: Hand) => CvEvent]>> = {
  two: [160, 520, (h) => aim('lightning', h.tip, h)],
  pinch: [380, 5200, (h) => ev('blackhole', middle(h.pts[4], h.pts[8]))],
  thumb: [520, 6500, (h) => ev('heal', h.palm)],
  horns: [250, 1100, (h) => aim('arrows', h.palm, h)],
  shaka: [300, 5000, (h) => ev('tornado', h.palm)],
};

// حالة كل يد (يسار/يمين)
const newSlot = () => ({
  raw: 'none' as PoseName, count: 0, pose: 'none' as PoseName, since: 0,
  fistStart: 0, fistDur: 0, lastFist: -1e9, notPoint: 0,
  trail: [] as Track, palmHist: [] as Track, cd: {} as Cooldowns,
});
type Slot = ReturnType<typeof newSlot>;

export class GestureEngine {
  slots = [newSlot(), newSlot()];
  shields: { x: number; y: number; r: number }[] = [];
  cd: Cooldowns = {}; // تبريد تعاويذ اليدين
  together = -1e9; // آخر وقت كانت اليدان قريبتين
  fistsSince = 0;

  constructor(public w: number, public h: number) {}

  reset() {
    Object.assign(this, { slots: [newSlot(), newSlot()], shields: [], cd: {}, together: -1e9, fistsSince: 0 });
  }
  trails() {
    return this.slots.map((s) => s.trail);
  }

  update(hands: Hand[], now: number): CvEvent[] {
    const out: CvEvent[] = [];
    this.shields = [];
    hands.sort((a, b) => a.palm[0] - b.palm[0]); // اليسرى أولاً
    hands.slice(0, 2).forEach((h, i) => this.oneHand(h, i, this.slots[i], now, out));
    this.slots.slice(hands.length).forEach((s) => Object.assign(s, { pose: 'none', raw: 'none', trail: [], palmHist: [] }));
    this.twoHands(hands, now, out);
    return out;
  }

  private oneHand(h: Hand, i: number, s: Slot, now: number, out: CvEvent[]) {
    h.slot = i;
    // تنعيم: لا نغيّر الوضع إلا بعد إطارين متتاليين متطابقين (يمنع الارتجاف)
    s.count = h.pose === s.raw ? s.count + 1 : 1;
    s.raw = h.pose;
    if (s.count >= 2 && s.pose !== h.pose) {
      const prev = s.pose;
      s.pose = h.pose;
      s.since = now;
      if (h.pose === 'fist') s.fistStart = now;
      if (prev === 'fist') s.fistDur = now - s.fistStart;
      // 🔥 قبضة ثم فتح اليد بسرعة
      if (h.pose === 'open' && now - s.lastFist < 750 && s.fistDur > 100 && ready(s.cd, 'fire', 350, now)) out.push(aim('fire', h.palm, h));
    }
    if (s.pose === 'fist') [s.lastFist, s.fistDur] = [now, now - s.fistStart];
    h.stable = s.pose;
    const held = now - s.since;

    // 🛡️ الدرع: كف مفتوحة ثابتة
    if (s.pose === 'open') h.charge = Math.min(1, held / SHIELD_HOLD_MS);
    if (s.pose === 'open' && held > SHIELD_HOLD_MS) this.shields.push({ x: h.palm[0], y: h.palm[1], r: h.size * 0.9 + 40 });

    // ⚡ 🌀 💚 🏹 🌪️ ثبات على وضع
    const hold = HOLDS[s.pose];
    if (hold && held > hold[0] && ready(s.cd, s.pose, hold[1], now)) out.push(hold[2](h));

    // سرعة الكف خلال آخر 220ms
    s.palmHist.push([h.palm[0], h.palm[1], now]);
    while (now - s.palmHist[0][2] > 220) s.palmHist.shift();
    const [a, b] = [s.palmHist[0], s.palmHist[s.palmHist.length - 1]];
    const dt = (b[2] - a[2]) / 1000;
    const ok = s.palmHist.length >= 3 && dt > 0.05;
    const [vx, vy] = ok ? [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt] : [0, 0];
    // 💨 كف مفتوحة تُسحب أفقياً بسرعة
    if (s.pose === 'open' && Math.abs(vx) > GUST_SPEED && Math.abs(vx) > Math.abs(vy) * 1.6 && ready(s.cd, 'gust', 800, now)) out.push(ev('gust', h.palm, vx > 0 ? 1 : -1, 0));
    // 🌋 قبضة تهوي للأسفل بسرعة
    if (s.pose === 'fist' && vy > QUAKE_SPEED && vy > Math.abs(vx) * 1.4 && ready(s.cd, 'quake', 3500, now)) out.push(ev('quake', h.palm, 0, 1));

    // ☄️ دائرة بالسبابة
    if (s.pose === 'point') {
      s.notPoint = 0;
      s.trail.push([h.tip[0], h.tip[1], now]);
      while (now - s.trail[0][2] > 1600) s.trail.shift();
      if (isCircle(s.trail, this.w, this.h) && ready(this.cd, 'circle', 1500, now)) {
        out.push(ev('meteor', centroid(s.trail)));
        s.trail = [];
      }
    } else {
      s.notPoint ||= now;
      if (now - s.notPoint > 350) s.trail = [];
    }
  }

  private twoHands(hands: Hand[], now: number, out: CvEvent[]) {
    const [a, b] = hands;
    const d = b ? dist(a.palm, b.palm) / Math.hypot(this.w, this.h) : 1; // المسافة نسبةً لقطر الشاشة
    const mid = b ? middle(a.palm, b.palm) : ([0, 0] as Pt);

    // ⏳ قبضتان متلاصقتان
    if (b && a.stable === 'fist' && b.stable === 'fist' && d < 0.22) {
      this.fistsSince ||= now;
      if (now - this.fistsSince > 450 && ready(this.cd, 'warp', 12000, now)) {
        this.together = -1e9;
        this.cd.ice = now; // لا نطلق الجليد عند فكّ القبضتين
        out.push(ev('timewarp', mid));
      }
    } else this.fistsSince = 0;

    // ❄️ يدان معاً ثم تباعدهما
    if (b) {
      if (d < 0.2) this.together = now;
      else if (d > 0.4 && now - this.together < 900 && ready(this.cd, 'ice', 1800, now)) {
        this.together = -1e9;
        out.push(ev('ice', mid));
      }
    } else if (now - this.together > 1200) this.together = -1e9;
  }
}

const centroid = (t: Track): Pt => [t.reduce((s, p) => s + p[0], 0) / t.length, t.reduce((s, p) => s + p[1], 0) / t.length];

/** هل المسار دائرة؟ (حجم كافٍ + شبه مربع + لفّة كاملة تقريباً + البداية قرب النهاية) */
function isCircle(t: Track, w: number, h: number) {
  if (t.length < 14) return false;
  const [xs, ys] = [t.map((p) => p[0]), t.map((p) => p[1])];
  const [bw, bh] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  const diam = Math.max(bw, bh);
  if (diam < Math.min(w, h) * 0.14 || Math.min(bw, bh) / diam < 0.5) return false;
  const c = centroid(t);
  let turn = 0; // مجموع زوايا الدوران حول المركز
  for (let i = 1; i < t.length; i++) {
    let da = Math.atan2(t[i][1] - c[1], t[i][0] - c[0]) - Math.atan2(t[i - 1][1] - c[1], t[i - 1][0] - c[0]);
    da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI; // نُبقيها بين -π و π
    turn += da;
  }
  return Math.abs(turn) > 5.2 && dist([t[0][0], t[0][1]], [t[t.length - 1][0], t[t.length - 1][1]]) < diam * 0.6;
}
