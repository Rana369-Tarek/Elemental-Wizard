// تعريف الأشباح + رسمها برمجياً
import { glow } from './fx';

export type GhostKind = 'wisp' | 'phantom' | 'wraith' | 'flame' | 'banshee' | 'brute' | 'boss';
export type Element = 'fire' | 'ice' | 'lightning' | 'hole' | 'meteor' | 'arrow' | 'wind' | 'quake';

export interface GhostDef {
  name: string;
  power: string;
  weak: string;
  hp: number;
  speed: number; // عمق/ثانية
  radius: number;
  color: string;
  color2: string;
  dmg: number;
  score: number;
  mult: Partial<Record<Element, number>>;
  emoji: string;
}

export const GHOSTS: Record<GhostKind, GhostDef> = {
  wisp: {
    name: 'Flicker Wisp',
    power: 'Very fast, moves in zigzags',
    weak: 'No weakness — dies quickly',
    hp: 32,
    speed: 0.085,
    radius: 44,
    color: '90,200,255',
    color2: '210,245,255',
    dmg: 8,
    score: 100,
    mult: {},
    emoji: '💧',
  },
  phantom: {
    name: 'Phantom',
    power: 'Vanishes and reappears elsewhere',
    weak: 'Lightning ⚡ (×1.5 damage)',
    hp: 60,
    speed: 0.058,
    radius: 58,
    color: '200,190,255',
    color2: '255,255,255',
    dmg: 12,
    score: 160,
    mult: { lightning: 1.5 },
    emoji: '👻',
  },
  wraith: {
    name: 'Shadow Wraith',
    power: 'Fires dark orbs — the shield blocks them',
    weak: 'Fire 🔥 (×1.5 damage)',
    hp: 80,
    speed: 0.042,
    radius: 62,
    color: '60,25,110',
    color2: '190,90,255',
    dmg: 14,
    score: 220,
    mult: { fire: 1.5, hole: 0.7 },
    emoji: '💀',
  },
  flame: {
    name: 'Flame Imp',
    power: 'Spits fire and is immune to it',
    weak: 'Ice ❄️ (×2 damage)',
    hp: 90,
    speed: 0.05,
    radius: 60,
    color: '255,100,25',
    color2: '255,230,110',
    dmg: 14,
    score: 240,
    mult: { fire: 0.2, meteor: 0.3, ice: 2 },
    emoji: '🔥',
  },
  banshee: {
    name: 'Frost Banshee',
    power: 'Her scream drains your mana',
    weak: 'Fire 🔥 (×2 damage)',
    hp: 90,
    speed: 0.044,
    radius: 62,
    color: '140,225,255',
    color2: '255,255,255',
    dmg: 14,
    score: 260,
    mult: { fire: 2, meteor: 1.6, ice: 0.1 },
    emoji: '🧊',
  },
  brute: {
    name: 'Soul Brute',
    power: 'Huge, slow and devastating',
    weak: 'Lightning ⚡ and Void Rift 🌀',
    hp: 190,
    speed: 0.03,
    radius: 78,
    color: '80,190,90',
    color2: '210,255,150',
    dmg: 28,
    score: 400,
    mult: { fire: 0.6, lightning: 1.5, hole: 1.6 },
    emoji: '👹',
  },
  boss: {
    name: 'Ghost King',
    power: 'Summons ghosts and rains dark orbs, 3 phases',
    weak: 'Combine spells: freeze him, then burn him!',
    hp: 1300,
    speed: 0,
    radius: 120,
    color: '115,45,200',
    color2: '255,210,90',
    dmg: 0,
    score: 3000,
    mult: { ice: 0.4, hole: 0.3, fire: 0.85, meteor: 0.8 },
    emoji: '👑',
  },
};

type Bottom = 'wave' | 'spike' | 'flame' | 'tail';

function bodyPath(ctx: CanvasRenderingContext2D, R: number, w: number, h: number, bottom: Bottom, t: number, n = 5) {
  const hw = w * R;
  const top = -h * R;
  const bot = h * R * 0.8;
  ctx.beginPath();
  ctx.moveTo(-hw, bot * 0.1);
  ctx.bezierCurveTo(-hw, top * 1.33, hw, top * 1.33, hw, bot * 0.1);
  ctx.lineTo(hw, bot);
  if (bottom === 'tail') {
    const tx = Math.sin(t * 3) * R * 0.5;
    ctx.quadraticCurveTo(hw * 0.4, bot + R * 0.3, tx, bot + R * 0.95);
    ctx.quadraticCurveTo(-hw * 0.4, bot + R * 0.3, -hw, bot);
  } else {
    for (let i = 0; i < n; i++) {
      const x0 = hw - ((2 * hw) / n) * i;
      const x1 = hw - ((2 * hw) / n) * (i + 1);
      const mid = (x0 + x1) / 2;
      if (bottom === 'wave') {
        const dir = i % 2 ? -1 : 1;
        ctx.quadraticCurveTo(mid, bot + dir * R * 0.28 + Math.sin(t * 5 + i) * R * 0.06, x1, bot + Math.sin(t * 4 + i * 2) * R * 0.05);
      } else if (bottom === 'spike') {
        ctx.lineTo(mid, bot + R * (0.28 + 0.06 * Math.sin(t * 4 + i * 2)));
        ctx.lineTo(x1, bot - R * 0.04);
      } else {
        ctx.lineTo(mid, bot + R * (0.25 + 0.2 * Math.sin(t * 9 + i * 2.1)));
        ctx.lineTo(x1, bot);
      }
    }
  }
  ctx.closePath();
}

function fillBody(ctx: CanvasRenderingContext2D, R: number, h: number, c1: string, c2: string, a: number) {
  const g = ctx.createLinearGradient(0, -h * R, 0, h * R);
  g.addColorStop(0, `rgba(${c1},${0.95 * a})`);
  g.addColorStop(0.6, `rgba(${c1},${0.7 * a})`);
  g.addColorStop(1, `rgba(${c1},${0.12 * a})`);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = `rgba(${c2},${0.85 * a})`;
  ctx.lineWidth = Math.max(1.5, R * 0.035);
  ctx.stroke();
}

function eye(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, col: string, tilt = 0, pupil = false) {
  ctx.globalCompositeOperation = 'lighter';
  const s = Math.max(rx, ry) * 3.2;
  ctx.drawImage(glow(col), x - s, y - s, s * 2, s * 2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = `rgb(${col})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  if (pupil) {
    ctx.fillStyle = '#10062a';
    ctx.beginPath();
    ctx.arc(0, 0, rx * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export interface DrawOpts {
  alpha: number;
  frozen: boolean;
  flash: number;
  act: number; // 0..1 حركة قدرة خاصة
  rage: boolean;
}

export function drawGhost(ctx: CanvasRenderingContext2D, kind: GhostKind, R: number, t: number, o: DrawOpts) {
  const def = GHOSTS[kind];
  const a = o.alpha;
  ctx.save();
  // هالة
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5 * a;
  const gs = R * (kind === 'boss' ? 3.4 : 2.8);
  ctx.drawImage(glow(def.color === '60,25,110' ? '140,60,230' : def.color), -gs, -gs, gs * 2, gs * 2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  const wob = Math.sin(t * 2) * 0.04;
  ctx.rotate(wob);

  switch (kind) {
    case 'wisp': {
      bodyPath(ctx, R, 0.78, 0.9, 'tail', t);
      fillBody(ctx, R, 0.9, def.color, def.color2, a);
      eye(ctx, -R * 0.28, -R * 0.12, R * 0.17, R * 0.21, '255,255,255', 0, true);
      eye(ctx, R * 0.28, -R * 0.12, R * 0.17, R * 0.21, '255,255,255', 0, true);
      ctx.fillStyle = 'rgba(10,20,60,0.8)';
      ctx.beginPath();
      ctx.ellipse(0, R * 0.25, R * 0.12, R * 0.09 + Math.sin(t * 6) * R * 0.02, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'phantom': {
      // أذرع
      ctx.strokeStyle = `rgba(${def.color},${0.8 * a})`;
      ctx.lineWidth = R * 0.1;
      ctx.lineCap = 'round';
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sd * R * 0.8, R * 0.1);
        ctx.quadraticCurveTo(sd * R * 1.3, R * 0.3 + Math.sin(t * 3 + sd) * R * 0.2, sd * R * 1.15, R * 0.8 + Math.sin(t * 2.5 + sd) * R * 0.15);
        ctx.stroke();
      }
      bodyPath(ctx, R, 0.88, 1.05, 'wave', t);
      fillBody(ctx, R, 1.05, def.color, def.color2, a);
      ctx.fillStyle = `rgba(15,5,40,${0.9 * a})`;
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(sd * R * 0.3, -R * 0.2, R * 0.16, R * 0.24, sd * 0.2, 0, Math.PI * 2);
        ctx.fill();
        eye(ctx, sd * R * 0.3, -R * 0.15, R * 0.05, R * 0.07, '190,120,255');
      }
      ctx.beginPath();
      ctx.ellipse(0, R * 0.35, R * 0.15, R * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'wraith': {
      // منجل
      ctx.strokeStyle = `rgba(190,190,210,${a})`;
      ctx.lineWidth = R * 0.05;
      ctx.beginPath();
      ctx.moveTo(R * 1.05, R * 0.9);
      ctx.lineTo(R * 1.05, -R * 1.1);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${def.color2},${a})`;
      ctx.lineWidth = R * 0.08;
      ctx.beginPath();
      ctx.arc(R * 0.65, -R * 1.1, R * 0.4, Math.PI * 1.9, Math.PI * 0.95, true);
      ctx.stroke();
      bodyPath(ctx, R, 0.85, 1.05, 'spike', t, 6);
      fillBody(ctx, R, 1.05, def.color, def.color2, a);
      // قلنسوة مدببة
      ctx.fillStyle = `rgba(35,15,70,${a})`;
      ctx.beginPath();
      ctx.moveTo(-R * 0.55, -R * 0.55);
      ctx.quadraticCurveTo(-R * 0.1, -R * 1.0, R * 0.25 + Math.sin(t * 2) * R * 0.1, -R * 1.55);
      ctx.quadraticCurveTo(R * 0.35, -R * 0.9, R * 0.55, -R * 0.55);
      ctx.fill();
      // وجه فارغ
      ctx.fillStyle = 'rgba(0,0,0,0.92)';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.15, R * 0.5, R * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      eye(ctx, -R * 0.2, -R * 0.18, R * 0.12, R * 0.05, '255,50,70', 0.3);
      eye(ctx, R * 0.2, -R * 0.18, R * 0.12, R * 0.05, '255,50,70', -0.3);
      break;
    }
    case 'flame': {
      // ألسنة لهب فوق الرأس
      ctx.globalCompositeOperation = 'lighter';
      for (let i = -1; i <= 1; i++) {
        const h = R * (0.55 + 0.25 * Math.sin(t * 9 + i * 2)) * (i === 0 ? 1.3 : 1);
        const g = ctx.createLinearGradient(0, -R, 0, -R - h);
        g.addColorStop(0, 'rgba(255,140,30,0.9)');
        g.addColorStop(1, 'rgba(255,60,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(i * R * 0.35 - R * 0.2, -R * 0.85);
        ctx.quadraticCurveTo(i * R * 0.35 + Math.sin(t * 7 + i) * R * 0.15, -R - h * 0.5, i * R * 0.35, -R - h);
        ctx.quadraticCurveTo(i * R * 0.35 + R * 0.05, -R - h * 0.4, i * R * 0.35 + R * 0.2, -R * 0.85);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      bodyPath(ctx, R, 0.86, 0.98, 'flame', t, 6);
      fillBody(ctx, R, 0.98, def.color, def.color2, a);
      // قرون
      ctx.fillStyle = `rgba(40,10,0,${a})`;
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sd * R * 0.45, -R * 0.75);
        ctx.quadraticCurveTo(sd * R * 0.9, -R * 0.8, sd * R * 0.8, -R * 1.25);
        ctx.quadraticCurveTo(sd * R * 0.65, -R * 0.9, sd * R * 0.25, -R * 0.8);
        ctx.fill();
      }
      eye(ctx, -R * 0.3, -R * 0.12, R * 0.17, R * 0.07, '255,240,120', 0.4);
      eye(ctx, R * 0.3, -R * 0.12, R * 0.17, R * 0.07, '255,240,120', -0.4);
      ctx.strokeStyle = 'rgba(60,10,0,0.95)';
      ctx.lineWidth = R * 0.05;
      ctx.beginPath();
      ctx.moveTo(-R * 0.35, R * 0.28);
      for (let i = 0; i < 6; i++) ctx.lineTo(-R * 0.35 + i * R * 0.14, R * (i % 2 ? 0.28 : 0.4));
      ctx.stroke();
      break;
    }
    case 'banshee': {
      // شعر طويل
      ctx.strokeStyle = `rgba(${def.color2},${0.65 * a})`;
      ctx.lineWidth = R * 0.07;
      ctx.lineCap = 'round';
      for (const sd of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(sd * R * (0.3 + k * 0.1), -R * 0.95);
          ctx.bezierCurveTo(sd * R * (1.1 + k * 0.2), -R * 0.6, sd * R * (0.7 + k * 0.1) + Math.sin(t * 3 + k) * R * 0.2, R * 0.5, sd * R * (1 + k * 0.1) + Math.sin(t * 2.4 + k) * R * 0.25, R * 1.3);
          ctx.stroke();
        }
      }
      bodyPath(ctx, R, 0.82, 1.0, 'wave', t, 5);
      fillBody(ctx, R, 1.0, def.color, def.color2, a);
      // بلورات جليد
      ctx.fillStyle = `rgba(255,255,255,${0.8 * a})`;
      for (let i = 0; i < 4; i++) {
        const an = t * 0.8 + i * 1.57;
        const cx = Math.cos(an) * R * 1.25;
        const cy = Math.sin(an) * R * 0.6 - R * 0.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - R * 0.14);
        ctx.lineTo(cx + R * 0.07, cy);
        ctx.lineTo(cx, cy + R * 0.14);
        ctx.lineTo(cx - R * 0.07, cy);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(10,30,70,${0.9 * a})`;
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(sd * R * 0.3, -R * 0.25, R * 0.14, R * 0.2, sd * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      const m = 0.18 + o.act * 0.35;
      ctx.beginPath();
      ctx.ellipse(0, R * 0.3, R * (0.14 + o.act * 0.12), R * m, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'brute': {
      // أذرع
      ctx.fillStyle = `rgba(${def.color},${a})`;
      ctx.strokeStyle = `rgba(${def.color2},${a})`;
      ctx.lineWidth = R * 0.04;
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(sd * R * 1.15, R * 0.35 + Math.sin(t * 2 + sd) * R * 0.06, R * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      bodyPath(ctx, R, 1.0, 0.95, 'spike', t, 5);
      fillBody(ctx, R, 0.95, def.color, def.color2, a);
      // قرون
      ctx.fillStyle = `rgba(235,235,200,${a})`;
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sd * R * 0.35, -R * 0.82);
        ctx.quadraticCurveTo(sd * R * 0.95, -R * 0.8, sd * R * 0.85, -R * 1.35);
        ctx.quadraticCurveTo(sd * R * 0.55, -R * 0.95, sd * R * 0.15, -R * 0.9);
        ctx.fill();
      }
      eye(ctx, -R * 0.33, -R * 0.2, R * 0.13, R * 0.08, '255,220,60', 0.35, true);
      eye(ctx, R * 0.33, -R * 0.2, R * 0.13, R * 0.08, '255,220,60', -0.35, true);
      ctx.fillStyle = 'rgba(15,40,15,0.95)';
      ctx.beginPath();
      ctx.ellipse(0, R * 0.3, R * 0.5, R * 0.27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8f8e0';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * R * 0.17 - R * 0.07, R * 0.12);
        ctx.lineTo(i * R * 0.17, R * 0.3);
        ctx.lineTo(i * R * 0.17 + R * 0.07, R * 0.12);
        ctx.fill();
      }
      break;
    }
    case 'boss': {
      const eyeCol = o.rage ? '255,40,40' : '255,215,90';
      // عباءة
      ctx.fillStyle = `rgba(30,8,60,${0.9 * a})`;
      ctx.beginPath();
      ctx.moveTo(-R * 1.5, R * 1.0 + Math.sin(t * 3) * R * 0.05);
      ctx.quadraticCurveTo(-R * 1.2, -R * 0.9, 0, -R * 1.1);
      ctx.quadraticCurveTo(R * 1.2, -R * 0.9, R * 1.5, R * 1.0 + Math.sin(t * 3 + 1) * R * 0.05);
      for (let i = 0; i < 8; i++) {
        ctx.lineTo(R * (1.5 - (3 * (i + 0.5)) / 8), R * (1.25 + 0.1 * Math.sin(t * 4 + i)));
        ctx.lineTo(R * (1.5 - (3 * (i + 1)) / 8), R * 1.0);
      }
      ctx.fill();
      bodyPath(ctx, R, 0.95, 1.05, 'wave', t, 7);
      fillBody(ctx, R, 1.05, def.color, def.color2, a);
      // تاج
      ctx.fillStyle = `rgb(${def.color2})`;
      ctx.strokeStyle = 'rgba(120,70,0,1)';
      ctx.lineWidth = R * 0.02;
      ctx.beginPath();
      ctx.moveTo(-R * 0.55, -R * 0.78);
      for (let i = 0; i < 5; i++) {
        ctx.lineTo(-R * 0.55 + i * R * 0.275 + R * 0.1, -R * 1.3);
        ctx.lineTo(-R * 0.55 + (i + 1) * R * 0.22 + i * R * 0.055, -R * 0.95);
      }
      ctx.lineTo(R * 0.55, -R * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      eye(ctx, 0, -R * 0.98, R * 0.07, R * 0.07, '255,60,160');
      // وجه
      ctx.fillStyle = 'rgba(8,0,20,0.9)';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.2, R * 0.6, R * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      eye(ctx, -R * 0.27, -R * 0.3, R * 0.14, R * 0.07, eyeCol, 0.4);
      eye(ctx, R * 0.27, -R * 0.3, R * 0.14, R * 0.07, eyeCol, -0.4);
      eye(ctx, 0, -R * 0.4, R * 0.07, R * 0.07, eyeCol);
      ctx.fillStyle = 'rgba(0,0,0,0.95)';
      ctx.beginPath();
      ctx.ellipse(0, R * 0.12, R * 0.38, R * (0.1 + o.act * 0.12), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * R * 0.1 - R * 0.04, R * 0.05);
        ctx.lineTo(i * R * 0.1, R * 0.15);
        ctx.lineTo(i * R * 0.1 + R * 0.04, R * 0.05);
        ctx.fill();
      }
      // كرات تدور
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const an = t * 1.3 + (i * Math.PI) / 2;
        const gx = Math.cos(an) * R * 1.55;
        const gy = Math.sin(an) * R * 0.5 - R * 0.1;
        const s = R * 0.3;
        ctx.drawImage(glow(o.rage ? C_RED : '190,90,255'), gx - s, gy - s, s * 2, s * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
  }

  // تجمّد
  if (o.frozen) {
    const g = kind;
    const R2 = R;
    const cfg: Record<GhostKind, [number, number, Bottom]> = {
      wisp: [0.78, 0.9, 'tail'],
      phantom: [0.88, 1.05, 'wave'],
      wraith: [0.85, 1.05, 'spike'],
      flame: [0.86, 0.98, 'flame'],
      banshee: [0.82, 1.0, 'wave'],
      brute: [1.0, 0.95, 'spike'],
      boss: [0.95, 1.05, 'wave'],
    };
    const [w, h, b] = cfg[g];
    bodyPath(ctx, R2, w, h, b, 0, 5);
    ctx.fillStyle = 'rgba(170,235,255,0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(220,250,255,0.85)';
    for (let i = 0; i < 6; i++) {
      const an = i * 1.05 + 0.4;
      const cx = Math.cos(an) * R * w * 0.95;
      const cy = Math.sin(an) * R * h * 0.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy - R * 0.22);
      ctx.lineTo(cx + R * 0.09, cy);
      ctx.lineTo(cx, cy + R * 0.12);
      ctx.lineTo(cx - R * 0.09, cy);
      ctx.fill();
    }
  }
  if (o.flash > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, o.flash * 4)})`;
    ctx.beginPath();
    ctx.arc(0, 0, R * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const C_RED = '255,50,60';
