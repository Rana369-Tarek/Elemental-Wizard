// تحويل نقاط اليد الـ 21 إلى 57 رقماً لا تتأثر بمكان اليد أو حجمها أو دورانها.
// (نفس الدالة مكتوبة في الـ Notebook بالمنطق نفسه حتى يتدرّب النموذج على ما سيراه في اللعبة)
export type Pt = [number, number];

// أزواج المسافات المفيدة: طرف-معصم، طرف-طرف، طرف-قاعدة
const PAIRS: Pt[] = [
  [0, 4], [0, 8], [0, 12], [0, 16], [0, 20],
  [4, 8], [4, 12], [4, 16], [4, 20], [8, 12], [12, 16], [16, 20], [8, 20],
  [8, 5], [12, 9], [16, 13], [20, 17], [4, 5], [4, 17],
];

export function features(pts: Pt[]): number[] {
  // 1) المعصم في (0,0)، وطول المعصم←قاعدة الوسطى = 1، والوسطى تتجه للأعلى
  const [ox, oy] = pts[0];
  const vx = pts[9][0] - ox;
  const vy = pts[9][1] - oy;
  const size = Math.hypot(vx, vy) || 1e-6;
  const rot = -Math.PI / 2 - Math.atan2(vy, vx);
  const [c, s] = [Math.cos(rot), Math.sin(rot)];
  const n = pts.map(([x, y]) => {
    const a = (x - ox) / size;
    const b = (y - oy) / size;
    return [a * c - b * s, a * s + b * c] as Pt;
  });
  // 2) إحداثيات 19 نقطة (بدون المعصم ونقطة 9 لأنهما ثابتتان) + 19 مسافة
  const f: number[] = [];
  n.forEach(([x, y], i) => i !== 0 && i !== 9 && f.push(x, y));
  for (const [i, j] of PAIRS) f.push(Math.hypot(n[i][0] - n[j][0], n[i][1] - n[j][1]));
  return f;
}
