// جسيمات وتوهّج
export const C = {
  fire: '255,130,30',
  fire2: '255,220,100',
  ice: '120,220,255',
  bolt: '190,190,255',
  dark: '170,70,255',
  green: '90,255,150',
  white: '255,255,255',
  red: '255,60,70',
  gold: '255,210,80',
  fog: '120,90,210',
};

const cache = new Map<string, HTMLCanvasElement>();
export function glow(color: string): HTMLCanvasElement {
  let c = cache.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${color},1)`);
  g.addColorStop(0.25, `rgba(${color},0.55)`);
  g.addColorStop(1, `rgba(${color},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  cache.set(color, c);
  return c;
}

export interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  drag: number;
  g: number;
  end: number; // نسبة الحجم النهائي
}

export interface BurstOpts {
  speed?: number;
  size?: number;
  life?: number;
  color?: string;
  color2?: string;
  g?: number;
  drag?: number;
  end?: number;
  angle?: number;
  spread?: number;
}

const MAX = 2600;

export class Particles {
  arr: P[] = [];

  add(p: Partial<P> & { x: number; y: number; color: string }) {
    if (this.arr.length >= MAX) return;
    const life = p.life ?? 1;
    this.arr.push({
      x: p.x,
      y: p.y,
      vx: p.vx ?? 0,
      vy: p.vy ?? 0,
      life,
      max: life,
      size: p.size ?? 8,
      color: p.color,
      drag: p.drag ?? 0.98,
      g: p.g ?? 0,
      end: p.end ?? 0.2,
    });
  }

  burst(x: number, y: number, n: number, o: BurstOpts = {}) {
    for (let i = 0; i < n; i++) {
      const a = (o.angle ?? 0) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
      const sp = (o.speed ?? 300) * (0.3 + Math.random() * 0.7);
      this.add({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: (o.life ?? 0.8) * (0.5 + Math.random() * 0.5),
        size: (o.size ?? 10) * (0.5 + Math.random() * 0.7),
        color: o.color2 && Math.random() < 0.4 ? o.color2 : o.color ?? C.fire,
        g: o.g ?? 0,
        drag: o.drag ?? 0.96,
        end: o.end ?? 0.1,
      });
    }
  }

  update(dt: number) {
    const a = this.arr;
    for (let i = a.length - 1; i >= 0; i--) {
      const p = a[i];
      p.life -= dt;
      if (p.life <= 0) {
        a[i] = a[a.length - 1];
        a.pop();
        continue;
      }
      const k = Math.pow(p.drag, dt * 60);
      p.vx *= k;
      p.vy = p.vy * k + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.arr) {
      const t = p.life / p.max;
      const s = p.size * (p.end + (1 - p.end) * t);
      ctx.globalAlpha = Math.min(1, t * 1.4);
      ctx.drawImage(glow(p.color), p.x - s, p.y - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
