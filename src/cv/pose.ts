// تصنيف وضعية اليد: النموذج المدرَّب هو الأساس، والقواعد الهندسية احتياط (إن لم يوجد النموذج أو كانت ثقته منخفضة).
import { features, type Pt } from './features';

export type PoseName = 'fist' | 'open' | 'point' | 'two' | 'pinch' | 'thumb' | 'horns' | 'shaka' | 'none';
export interface Hand {
  pts: Pt[];
  pose: PoseName; // الوضع في هذا الإطار
  stable: PoseName; // الوضع بعد التنعيم (يضبطه المحرك)
  palm: Pt;
  tip: Pt; // رأس السبابة
  dir: Pt; // اتجاه اليد (معصم ← قاعدة الوسطى)
  size: number;
  slot: number;
  charge: number; // شحن الدرع 0..1
}
export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ───────── 1) القواعد الهندسية (الاحتياط) ─────────
export function rules(l: Pt[]): PoseName {
  const size = dist(l[0], l[9]) || 1e-4;
  // الإصبع مفتوح إذا كان طرفه أبعد عن المعصم من مفصله الأوسط
  const up = (tip: number, pip: number) => dist(l[0], l[tip]) > dist(l[0], l[pip]) * 1.12;
  const [idx, mid, ring, pnk] = [up(8, 6), up(12, 10), up(16, 14), up(20, 18)];
  const thumbOut = dist(l[4], l[17]) > dist(l[3], l[17]) * 1.08 && dist(l[4], l[5]) > size * 0.55;
  const n = +idx + +mid + +ring + +pnk;

  if (dist(l[4], l[8]) / size < 0.32 && (mid || ring || pnk)) return 'pinch';
  if (n === 4) return 'open';
  if (n === 0) return thumbOut && l[4][1] < l[3][1] && l[4][1] < l[5][1] - size * 0.3 ? 'thumb' : 'fist';
  if (idx && pnk && !mid && !ring) return 'horns';
  if (pnk && thumbOut && !idx && !mid && !ring) return 'shaka';
  if (idx && !mid && !ring && !pnk) return 'point';
  if (idx && mid && !ring && !pnk) return 'two';
  return 'none';
}

// ───────── 2) النموذج المدرَّب: شبكة MLP صغيرة (ملف JSON من الـ Notebook) ─────────
export interface Model {
  classes: string[];
  mean: number[];
  scale: number[];
  layers: { W: number[][]; b: number[] }[]; // W[داخل][خارج]
}
const MIN_CONF = 0.6; // أقل ثقة نقبل بها قرار النموذج

export async function loadModel(url: string): Promise<Model | null> {
  try {
    const r = await fetch(url);
    // بعض الاستضافات ترجع صفحة HTML للملف المفقود، فنتجاهلها
    return r.ok && !r.headers.get('content-type')?.includes('html') ? ((await r.json()) as Model) : null;
  } catch {
    return null;
  }
}

/** احتمال كل إيماءة: توحيد الميزات ← طبقات (ضرب مصفوفات + ReLU) ← softmax */
export function probs(m: Model, f: number[]): number[] {
  let a = f.map((v, i) => (v - m.mean[i]) / m.scale[i]);
  m.layers.forEach((L, k) => {
    const out = L.b.map((b, j) => b + a.reduce((s, v, i) => s + v * L.W[i][j], 0));
    a = k < m.layers.length - 1 ? out.map((v) => Math.max(0, v)) : out;
  });
  const e = a.map((v) => Math.exp(v - Math.max(...a)));
  const sum = e.reduce((x, y) => x + y, 0);
  return e.map((v) => v / sum);
}

/** القرار النهائي: النموذج إن كان واثقاً، وإلا القواعد */
export function recognize(pts: Pt[], model: Model | null): PoseName {
  if (model) {
    const p = probs(model, features(pts));
    const k = p.indexOf(Math.max(...p));
    if (p[k] >= MIN_CONF) return model.classes[k] as PoseName;
  }
  return rules(pts);
}

export function makeHand(pts: Pt[], pose: PoseName): Hand {
  const palm = [0, 5, 9, 13, 17].reduce((s, i) => [s[0] + pts[i][0] / 5, s[1] + pts[i][1] / 5], [0, 0]) as Pt;
  const size = dist(pts[0], pts[9]) || 1;
  const dir: Pt = [(pts[9][0] - pts[0][0]) / size, (pts[9][1] - pts[0][1]) / size];
  return { pts, pose, stable: pose, palm, tip: pts[8], dir, size, slot: 0, charge: 0 };
}
