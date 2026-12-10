// خلفية سحرية: سماء ليلية + قمر + قلعة مسكونة + ضباب + دائرة رونية
import { glow, C } from './fx';

export function makeBackdrop(W: number, H: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d')!;
  // سماء
  const sky = x.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#05021a');
  sky.addColorStop(0.45, '#1a0b3d');
  sky.addColorStop(0.75, '#4a1a6b');
  sky.addColorStop(1, '#8a2a7a');
  x.fillStyle = sky;
  x.fillRect(0, 0, W, H);
  // نجوم
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 220; i++) {
    const sx = rnd() * W;
    const sy = rnd() * H * 0.7;
    x.globalAlpha = 0.3 + rnd() * 0.7;
    x.fillStyle = rnd() < 0.2 ? '#ffd9ff' : '#ffffff';
    x.beginPath();
    x.arc(sx, sy, rnd() * 1.5 + 0.3, 0, Math.PI * 2);
    x.fill();
  }
  x.globalAlpha = 1;
  // قمر
  const mx = W * 0.78;
  const my = H * 0.2;
  const mr = Math.min(W, H) * 0.09;
  x.globalCompositeOperation = 'lighter';
  x.drawImage(glow('200,170,255'), mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
  x.globalCompositeOperation = 'source-over';
  const mg = x.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
  mg.addColorStop(0, '#fffbe8');
  mg.addColorStop(1, '#d9c8ff');
  x.fillStyle = mg;
  x.beginPath();
  x.arc(mx, my, mr, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = 'rgba(120,90,170,0.25)';
  [
    [-0.3, -0.2, 0.22],
    [0.3, 0.2, 0.18],
    [-0.1, 0.4, 0.12],
  ].forEach(([ox, oy, r]) => {
    x.beginPath();
    x.arc(mx + ox * mr, my + oy * mr, r * mr, 0, Math.PI * 2);
    x.fill();
  });
  // جبال بعيدة
  const ridge = (base: number, amp: number, color: string, f: number) => {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(0, H);
    for (let i = 0; i <= W; i += 12) {
      const y = base + Math.sin(i * f + base) * amp + Math.sin(i * f * 2.3) * amp * 0.5;
      x.lineTo(i, y);
    }
    x.lineTo(W, H);
    x.fill();
  };
  ridge(H * 0.68, H * 0.05, '#2a1052', 0.006);
  ridge(H * 0.76, H * 0.045, '#1b0a3a', 0.01);
  // قلعة
  const cx = W * 0.25;
  const cb = H * 0.8;
  const u = Math.min(W, H) / 100;
  x.fillStyle = '#0d0522';
  const tower = (tx: number, w: number, h: number, roof: number) => {
    x.fillRect(tx - w / 2, cb - h, w, h + 40);
    x.beginPath();
    x.moveTo(tx - w / 2 - u * 0.6, cb - h);
    x.lineTo(tx, cb - h - roof);
    x.lineTo(tx + w / 2 + u * 0.6, cb - h);
    x.fill();
  };
  x.fillRect(cx - u * 16, cb - u * 10, u * 32, u * 20);
  tower(cx - u * 16, u * 7, u * 24, u * 9);
  tower(cx + u * 16, u * 7, u * 20, u * 8);
  tower(cx, u * 9, u * 32, u * 13);
  tower(cx - u * 8, u * 4, u * 16, u * 6);
  // نوافذ مضيئة
  x.fillStyle = '#ffb347';
  [
    [0, -26],
    [0, -19],
    [-16, -18],
    [16, -14],
    [-8, -12],
  ].forEach(([ox, oy]) => {
    x.shadowColor = '#ff9a2a';
    x.shadowBlur = 12;
    x.fillRect(cx + ox * u - u * 0.5, cb + oy * u, u * 1, u * 1.6);
  });
  x.shadowBlur = 0;
  // أرض + أشجار ملتوية
  x.fillStyle = '#0a031a';
  x.beginPath();
  x.moveTo(0, H);
  for (let i = 0; i <= W; i += 10) x.lineTo(i, H * 0.88 + Math.sin(i * 0.012) * H * 0.02);
  x.lineTo(W, H);
  x.fill();
  const tree = (tx: number, th: number) => {
    x.strokeStyle = '#0a031a';
    x.lineCap = 'round';
    const branch = (bx: number, by: number, a: number, len: number, w: number, depth: number) => {
      if (depth === 0) return;
      const ex = bx + Math.cos(a) * len;
      const ey = by + Math.sin(a) * len;
      x.lineWidth = w;
      x.beginPath();
      x.moveTo(bx, by);
      x.lineTo(ex, ey);
      x.stroke();
      branch(ex, ey, a - 0.5 - rnd() * 0.3, len * 0.72, w * 0.7, depth - 1);
      branch(ex, ey, a + 0.5 + rnd() * 0.3, len * 0.72, w * 0.7, depth - 1);
    };
    branch(tx, H * 0.92, -Math.PI / 2, th, th * 0.09, 6);
  };
  tree(W * 0.05, H * 0.16);
  tree(W * 0.93, H * 0.2);
  tree(W * 0.62, H * 0.09);
  return c;
}

export function makeVignette(W: number, H: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.55);
  g.addColorStop(0, 'rgba(10,0,30,0)');
  g.addColorStop(1, 'rgba(10,0,30,0.75)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  return c;
}

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

export function drawRuneCircle(ctx: CanvasRenderingContext2D, t: number, W: number, H: number, alpha: number) {
  const cx = W / 2;
  const cy = H * 0.42;
  const R = Math.min(W, H) * 0.36;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(${C.dark},${alpha})`;
  ctx.fillStyle = `rgba(${C.dark},${alpha * 1.6})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.rotate(t * 0.08);
  ctx.font = `${Math.round(R * 0.1)}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillText(RUNES[i], 0, -R * 0.91);
    ctx.restore();
  }
  ctx.restore();
  ctx.save();
  ctx.rotate(-t * 0.12);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * R * 0.8;
    const py = Math.sin(a) * R * 0.8;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.rotate(Math.PI / 6);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * R * 0.8;
    const py = Math.sin(a) * R * 0.8;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function drawFog(ctx: CanvasRenderingContext2D, t: number, W: number, H: number, alpha: number) {
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const g = glow(C.fog);
  for (let i = 0; i < 7; i++) {
    const s = Math.min(W, H) * (0.7 + (i % 3) * 0.25);
    const x = ((i * 0.23 + t * 0.012 * (1 + (i % 2))) % 1.4) * W - W * 0.2;
    const y = H * (0.62 + (i % 4) * 0.1) + Math.sin(t * 0.3 + i) * 12;
    ctx.drawImage(g, x - s / 2, y - s * 0.25, s, s * 0.5);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
