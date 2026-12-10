import { audio } from './audio';
import { POSE_ICON, type HandInfo, type GEvent, type Pt, type Pose, type SpellType } from './types';
import type { MotionLink } from '../cv/motion';
import { Particles, glow, C } from './fx';
import { GHOSTS, drawGhost, type GhostKind, type GhostDef, type Element } from './ghosts';
import { makeVignette, drawFog } from './background';
import { COST, SPELLS, type SpellInfo } from './spells';
import { WORLDS, levelCfg, type LevelCfg } from './worlds';

export type Phase = 'idle' | 'playing' | 'over' | 'victory';
export interface Stats {
  score: number;
  wave: number;
  kills: number;
  maxCombo: number;
  time: number;
  world: number; // 0-based
  level: number; // 1..10
  stars: number;
  hp: number;
  training: boolean;
}

interface Ghost {
  id: number;
  kind: GhostKind;
  def: GhostDef;
  hp: number;
  maxHp: number;
  bx: number;
  by: number;
  x: number;
  y: number;
  d: number;
  age: number;
  ph: number;
  frozenUntil: number;
  flash: number;
  alpha: number;
  blinkT: number;
  blinkState: number;
  shootT: number;
  summonT: number;
  act: number;
  phase: number;
  holeAcc: number;
  dead: boolean;
  seen: number;
}

interface Proj {
  kind: 'fire' | 'meteor' | 'arrow' | 'orb' | 'flameorb' | 'bossorb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  dmg: number;
  tid?: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  p: number;
  T: number;
  dead: boolean;
}

interface Bolt {
  segs: { a: Pt; b: Pt; pts: Pt[] }[];
  life: number;
  max: number;
  jt: number;
}
interface Ring {
  x: number;
  y: number;
  r: number;
  max: number;
  color: string;
  life: number;
  total: number;
  w: number;
}
interface Hole {
  x: number;
  y: number;
  life: number;
  max: number;
}
interface Twister {
  x: number;
  y: number;
  vx: number;
  life: number;
  max: number;
  acc: number;
}
interface FText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  max: number;
  size: number;
}

const FONT = '"Cinzel", "Gelasio", Georgia, serif';

const POSE_COL: Record<Pose, string> = {
  fist: C.fire,
  open: C.ice,
  point: C.gold,
  two: C.bolt,
  pinch: C.dark,
  thumb: C.green,
  horns: C.gold,
  shaka: C.ice,
  none: C.white,
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

const HAND_BONES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  W = 0;
  H = 0;
  dpr = 1;
  link: MotionLink | null = null;
  onLinkLost: () => void = () => {};
  onPhase: (p: Phase, s: Stats) => void = () => {};

  phase: Phase = 'idle';
  t = 0;
  last = 0;
  raf = 0;
  fps = 0;
  fpsAcc = 0;
  fpsFrames = 0;

  ghosts: Ghost[] = [];
  projs: Proj[] = [];
  bolts: Bolt[] = [];
  rings: Ring[] = [];
  holes: Hole[] = [];
  twisters: Twister[] = [];
  texts: FText[] = [];
  particles = new Particles();
  trails: { x: number; y: number; age: number }[][] = [[], []];
  trailAt = 0;
  hands: HandInfo[] = [];
  shields: { x: number; y: number; r: number }[] = [];
  handShields: { x: number; y: number; r: number }[] = [];
  noHandT = 0;

  hp = 100;
  mana = 100;
  special = 0;
  score = 0;
  combo = 0;
  comboT = 0;
  maxCombo = 0;
  kills = 0;
  playTime = 0;
  diff = 1;
  wave = 0;
  waveState: 'banner' | 'spawn' | 'clear' = 'banner';
  waveT = 0;
  toSpawn = 0;
  spawnT = 0;
  meteorLeft = 0;
  meteorT = 0;
  victoryT = 0;
  nextId = 1;
  shake = 0;
  hadShield = false;
  flashCol = '255,255,255';
  flashA = 0;
  banner = { text: '', sub: '', t: 0 };
  warnT = 0;
  castAt: Record<string, number> = {};

  keys = new Set<string>();
  mouse: Pt = { x: 0, y: 0 };

  // العالم والمستوى
  world = 0;
  level = 1;
  training = false;
  cfg: LevelCfg = levelCfg(0, 1);
  unlocked = new Set<string>();
  slowT = 0;
  finalStars = 0;
  worldImgs: HTMLImageElement[] = [];
  vignette: HTMLCanvasElement | null = null;

  private handlers: [EventTarget, string, EventListener][] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.resize();
    this.mouse = { x: this.W / 2, y: this.H * 0.4 };
    const on = (t: EventTarget, e: string, f: (ev: any) => void) => {
      t.addEventListener(e, f as EventListener);
      this.handlers.push([t, e, f as EventListener]);
    };
    on(window, 'resize', () => this.resize());
    on(window, 'mousemove', (e: MouseEvent) => (this.mouse = { x: e.clientX, y: e.clientY }));
    on(window, 'touchmove', (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) this.mouse = { x: t.clientX, y: t.clientY };
    });
    on(window, 'keydown', (e: KeyboardEvent) => this.keyDown(e));
    on(window, 'keyup', (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase()));
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.handlers.forEach(([t, e, f]) => t.removeEventListener(e, f));
  }

  setInput(link: MotionLink | null) {
    this.link?.close();
    this.link = link;
    if (link) {
      link.onClose = () => {
        if (this.link === link) {
          this.link = null;
          this.hands = [];
          this.handShields = [];
          if (this.phase === 'playing') this.quit();
          this.onLinkLost();
        }
      };
    }
  }

  get hasCamera() {
    return !!this.link;
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = Math.floor(this.W * this.dpr);
    this.canvas.height = Math.floor(this.H * this.dpr);
    this.canvas.style.width = this.W + 'px';
    this.canvas.style.height = this.H + 'px';
    this.vignette = makeVignette(this.W, this.H);
  }

  // ───────────── العوالم والمستويات ─────────────
  get acc() {
    return WORLDS[this.world].acc;
  }
  get accRgb() {
    return WORLDS[this.world].accRgb;
  }

  worldImg(i: number) {
    if (!this.worldImgs[i]) {
      const im = new Image();
      im.src = WORLDS[i].img;
      this.worldImgs[i] = im;
    }
    return this.worldImgs[i];
  }

  /** بدء مستوى. training=true: ساحة تدريب بكل التعاويذ وبلا حفظ تقدّم. */
  startLevel(world: number, level: number, unlocked: string[], training = false) {
    this.world = world;
    this.level = level;
    this.training = training;
    this.unlocked = new Set(training ? SPELLS.map((s) => s.id) : unlocked);
    this.cfg = levelCfg(training ? 1 : world, training ? 6 : level);
    this.worldImg(world);
    this.start();
  }

  start() {
    this.ghosts = [];
    this.projs = [];
    this.bolts = [];
    this.rings = [];
    this.holes = [];
    this.twisters = [];
    this.texts = [];
    this.particles.arr.length = 0;
    this.link?.reset();
    this.trails = [[], []];
    this.hp = 100;
    this.mana = 100;
    this.special = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.kills = 0;
    this.playTime = 0;
    this.diff = this.cfg.diff0;
    this.meteorLeft = 0;
    this.victoryT = 0;
    this.slowT = 0;
    this.finalStars = 0;
    this.phase = 'playing';
    audio.unlock();
    audio.music(true, this.world);
    this.startWave(0);
    this.emitPhase();
  }

  quit() {
    audio.music(false);
    this.phase = 'idle';
    this.ghosts = [];
    this.projs = [];
    this.holes = [];
    this.bolts = [];
    this.emitPhase();
  }

  stats(): Stats {
    return { score: Math.round(this.score), wave: this.wave, kills: this.kills, maxCombo: this.maxCombo, time: Math.round(this.playTime), world: this.world, level: this.level, stars: this.finalStars, hp: Math.round(this.hp), training: this.training };
  }

  emitPhase() {
    this.onPhase(this.phase, this.stats());
  }

  startWave(i: number) {
    this.wave = i + 1;
    const cfg = this.cfg.waves[i];
    this.waveState = 'banner';
    this.waveT = 2.6;
    audio.play(cfg.boss ? 'bossalert' : 'wave');
    this.toSpawn = cfg.count;
    this.spawnT = 0;
    const w = WORLDS[this.world];
    const n = this.cfg.waves.length;
    this.banner = cfg.boss
      ? { text: '⚠️ BOSS', sub: `${w.boss} awakens!`, t: 2.6 }
      : { text: i === 0 ? `LEVEL ${this.level}` : `WAVE ${i + 1} / ${n}`, sub: i === 0 ? (this.training ? 'Training Grounds' : w.name) : 'Brace yourself…', t: 2.6 };
  }

  gameOver(win: boolean) {
    if (this.phase !== 'playing') return;
    this.phase = win ? 'victory' : 'over';
    audio.play(win ? 'win' : 'lose');
    audio.music(false);
    this.finalStars = win ? (this.hp >= 70 ? 3 : this.hp >= 35 ? 2 : 1) : 0;
    if (!win) {
      this.ghosts.forEach((g) => this.particles.burst(g.x, g.y, 20, { color: g.def.color, size: 14 }));
      this.shake = 20;
    }
    this.ghosts = [];
    this.projs = [];
    this.emitPhase();
  }

  // ───────────── الإدخال ─────────────
  keyDown(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (this.keys.has(k)) return;
    this.keys.add(k);
    if (this.phase !== 'playing') return;
    const map: Record<string, SpellType> = { '1': 'fire', '3': 'lightning', '4': 'ice', '5': 'meteor', '6': 'blackhole', '7': 'heal', '8': 'arrows', '9': 'gust', '0': 'tornado', '-': 'quake', '=': 'timewarp' };
    const type = map[k];
    if (!type) return;
    const ox = this.W / 2 + (this.mouse.x - this.W / 2) * 0.3;
    const oy = this.H * 0.85;
    const dx = this.mouse.x - ox;
    const dy = this.mouse.y - oy;
    const L = Math.hypot(dx, dy) || 1;
    const centre = type === 'ice' || type === 'quake' || type === 'timewarp';
    const pos = centre ? { x: this.W / 2, y: this.H * 0.5 } : type === 'blackhole' || type === 'meteor' || type === 'tornado' ? this.mouse : { x: ox, y: oy };
    const gx = type === 'gust' ? (this.mouse.x > this.W / 2 ? 1 : -1) : dx / L;
    this.cast({ type, x: pos.x, y: pos.y, dx: gx, dy: type === 'gust' ? 0 : dy / L });
  }

  // ───────────── الحلقة الرئيسية ─────────────
  loop(ts: number) {
    const dt = Math.min(0.05, (ts - this.last) / 1000);
    this.last = ts;
    this.fpsAcc += dt;
    this.fpsFrames++;
    if (this.fpsAcc >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsAcc);
      this.fpsAcc = 0;
      this.fpsFrames = 0;
    }
    try {
      this.update(dt);
      this.render();
    } catch (e) {
      console.error(e);
    }
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  // إحداثيات الإطار المرجعي (من محرّك الحركة) ← الشاشة، بنفس قصّ "cover" للخلفية
  mapRef(x: number, y: number): Pt {
    const l = this.link!;
    const s = Math.max(this.W / l.refW, this.H / l.refH);
    return { x: x * s + (this.W - l.refW * s) / 2, y: y * s + (this.H - l.refH * s) / 2 };
  }

  track(_now: number) {
    const l = this.link;
    if (!l) return false;
    const p = l.poll();
    if (!p) return false;
    const s = Math.max(this.W / l.refW, this.H / l.refH);
    this.hands = p.hands.map((h) => ({
      pts: h.pts.map(([x, y]) => this.mapRef(x, y)),
      pose: h.pose as Pose,
      stable: h.stable as Pose,
      palm: this.mapRef(h.palm[0], h.palm[1]),
      tip: this.mapRef(h.tip[0], h.tip[1]),
      dir: { x: h.dir[0], y: h.dir[1] },
      size: h.size * s,
      charge: h.charge ?? 0,
    }));
    this.handShields = p.shields.map((sh) => ({ ...this.mapRef(sh.x, sh.y), r: sh.r * s }));
    this.trails = [0, 1].map((i) => (p.trails[i] ?? []).map(([x, y, age]) => ({ ...this.mapRef(x, y), age })));
    this.trailAt = performance.now();
    for (const e of p.events) {
      const m = this.mapRef(e.x, e.y);
      this.cast({ type: e.type as SpellType, x: m.x, y: m.y, dx: e.dx, dy: e.dy });
    }
    return true;
  }

  update(dt: number) {
    this.t += dt;
    const now = performance.now();
    const tracked = this.track(now);
    if (!tracked && !this.link) {
      this.hands = [];
      this.handShields = [];
    }
    if (this.link && this.hands.length === 0) this.handShields = [];
    this.shields = [...this.handShields];
    // درع لوحة المفاتيح
    if (this.keys.has('2') || this.keys.has(' ')) this.shields.push({ x: this.mouse.x, y: this.mouse.y, r: 140 });

    if (this.hands.length === 0) this.noHandT += dt;
    else this.noHandT = 0;

    this.particles.update(dt);
    this.shake = Math.max(0, this.shake - dt * 30);
    this.flashA = Math.max(0, this.flashA - dt * 1.6);
    if (this.banner.t > 0) this.banner.t -= dt;
    this.warnT = Math.max(0, this.warnT - dt);

    for (const r of this.rings) {
      r.life -= dt;
      r.r = r.max * (1 - Math.pow(r.life / r.total, 2));
    }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const f of this.texts) {
      f.life -= dt;
      f.y -= 42 * dt;
    }
    this.texts = this.texts.filter((f) => f.life > 0);
    for (const b of this.bolts) {
      b.life -= dt;
      b.jt -= dt;
      if (b.jt <= 0) {
        b.jt = 0.05;
        b.segs.forEach((s) => (s.pts = this.jag(s.a, s.b)));
      }
    }
    this.bolts = this.bolts.filter((b) => b.life > 0);

    if (this.phase !== 'playing') {
      this.shields = this.phase === 'idle' ? this.shields : [];
      return;
    }

    this.playTime += dt;
    // مانا + درع
    if (this.shields.length && !this.hadShield) audio.play('shield');
    this.hadShield = this.shields.length > 0;
    if (this.shields.length) {
      this.mana -= 9 * Math.min(2, this.shields.length) * dt;
      if (this.mana <= 0) {
        this.mana = 0;
        this.shields = [];
        this.warn('Out of mana — shield down!');
      }
    } else this.mana = Math.min(100, this.mana + 12 * dt);

    this.comboT -= dt;
    if (this.comboT <= 0) this.combo = 0;

    this.slowT = Math.max(0, this.slowT - dt);
    this.updateWaves(dt);
    this.updateGhosts(this.slowT > 0 ? dt * 0.35 : dt);
    this.updateTwisters(dt);
    this.updateProjs(dt);
    this.updateHoles(dt);
    this.updateMeteors(dt);

    this.ghosts = this.ghosts.filter((g) => !g.dead);
    this.projs = this.projs.filter((p) => !p.dead);

    if (this.victoryT > 0) {
      this.victoryT -= dt;
      if (this.victoryT <= 0) this.gameOver(true);
    }
  }

  warn(text: string) {
    if (this.warnT > 0) return;
    this.warnT = 1.2;
    this.say(text, this.W / 2, this.H * 0.72, '255,120,120', 26);
  }

  say(text: string, x: number, y: number, color: string, size = 22, life = 1.1) {
    this.texts.push({ x, y, text, color, life, max: life, size });
  }

  // ───────────── الموجات ─────────────
  updateWaves(dt: number) {
    const cfg = this.cfg.waves[this.wave - 1];
    if (!cfg) return;
    if (this.waveState === 'banner') {
      this.waveT -= dt;
      if (this.waveT <= 0) this.waveState = 'spawn';
    } else if (this.waveState === 'spawn') {
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.toSpawn > 0) {
        if (cfg.boss) this.spawnGhost('boss');
        else this.spawnGhost(cfg.kinds[Math.floor(Math.random() * cfg.kinds.length)]);
        this.toSpawn--;
        this.spawnT = (cfg.interval / this.diff) * rand(0.7, 1.3);
      }
      if (this.toSpawn <= 0) this.waveState = 'clear';
    } else if (this.waveState === 'clear') {
      if (this.ghosts.length === 0 && this.victoryT <= 0) {
        if (this.wave < this.cfg.waves.length) {
          this.hp = Math.min(100, this.hp + 12);
          this.mana = 100;
          this.say('+12 HP · Mana restored', this.W / 2, this.H * 0.5, C.green, 26, 1.6);
          this.startWave(this.wave);
        } else if (!cfg.boss) {
          this.victoryT = 1.6;
          this.flashCol = this.accRgb;
          this.flashA = 0.5;
        }
      }
    }
  }

  spawnGhost(kind: GhostKind, ax?: number, ay?: number) {
    const def = GHOSTS[kind];
    const hpScale = (1 + 0.012 * this.cfg.d + 0.06 * (this.wave - 1)) * (0.85 + 0.15 * this.diff);
    const hp = kind === 'boss' ? def.hp * this.cfg.bossHp : def.hp * hpScale;
    const g: Ghost = {
      id: this.nextId++,
      kind,
      def,
      hp,
      maxHp: hp,
      bx: ax ?? (kind === 'boss' ? this.W / 2 : rand(this.W * 0.14, this.W * 0.86)),
      by: ay ?? (kind === 'boss' ? this.H * 0.3 : rand(this.H * 0.2, this.H * 0.48)),
      x: 0,
      y: 0,
      d: kind === 'boss' ? 1 : 1,
      age: 0,
      ph: rand(0, 6.28),
      frozenUntil: 0,
      flash: 0,
      alpha: 0,
      blinkT: rand(2, 4),
      blinkState: 0,
      shootT: rand(1.5, 3),
      summonT: 6,
      act: 0,
      phase: 1,
      holeAcc: 0,
      dead: false,
      seen: 0,
    };
    g.x = g.bx;
    g.y = g.by;
    this.ghosts.push(g);
    this.particles.burst(g.bx, g.by, 18, { color: def.color, size: 16, speed: 200 });
    if (kind === 'boss') this.rings.push({ x: g.bx, y: g.by, r: 0, max: this.W * 0.6, color: C.dark, life: 1.2, total: 1.2, w: 8 });
    return g;
  }

  gscale(g: Ghost) {
    return 0.42 + 0.95 * (1 - g.d);
  }
  gr(g: Ghost) {
    return g.def.radius * this.gscale(g);
  }
  solid(g: Ghost) {
    return !g.dead && g.alpha > 0.35;
  }

  updateGhosts(dt: number) {
    const now = this.t;
    for (const g of this.ghosts) {
      if (g.dead) continue;
      g.age += dt;
      g.flash = Math.max(0, g.flash - dt);
      g.act = Math.max(0, g.act - dt * 1.2);
      g.alpha = Math.min(g.kind === 'phantom' && g.blinkState === 1 ? g.alpha : 1, g.alpha + dt * 2.5);
      const frozen = now < g.frozenUntil;
      const sp = g.def.speed * this.diff;

      if (!frozen) {
        switch (g.kind) {
          case 'wisp':
            g.d -= sp * dt;
            g.bx += Math.cos(g.age * 2.2 + g.ph) * 90 * dt;
            break;
          case 'phantom': {
            g.d -= sp * dt;
            g.bx += Math.cos(g.age * 1.1 + g.ph) * 40 * dt;
            g.blinkT -= dt;
            if (g.blinkState === 0 && g.blinkT <= 0) g.blinkState = 1;
            if (g.blinkState === 1) {
              g.alpha -= dt * 5.5;
              if (g.alpha <= 0) {
                g.alpha = 0;
                this.particles.burst(g.x, g.y, 14, { color: C.white, size: 12 });
                g.bx = rand(this.W * 0.14, this.W * 0.86);
                g.by = rand(this.H * 0.2, this.H * 0.48);
                g.blinkState = 0;
                g.blinkT = rand(2.6, 4.2);
              }
            }
            break;
          }
          case 'wraith':
            g.d -= sp * dt;
            g.bx += Math.cos(g.age * 0.9 + g.ph) * 50 * dt;
            g.shootT -= dt;
            if (g.shootT <= 0 && g.d < 0.9) {
              g.shootT = rand(3, 4.4) / this.diff;
              g.act = 1;
              this.shootOrb(g, 'orb', this.W * rand(0.3, 0.7));
            }
            break;
          case 'flame':
            g.d -= sp * dt;
            g.bx += Math.cos(g.age * 1.3 + g.ph) * 55 * dt;
            this.particles.add({ x: g.x + rand(-20, 20), y: g.y + rand(-10, 30), vy: -60, vx: rand(-20, 20), life: 0.6, size: 14, color: C.fire, end: 0 });
            g.shootT -= dt;
            if (g.shootT <= 0 && g.d < 0.9) {
              g.shootT = rand(3.4, 4.8) / this.diff;
              g.act = 1;
              this.shootOrb(g, 'flameorb', this.W * rand(0.3, 0.7));
            }
            break;
          case 'banshee':
            g.d -= sp * dt;
            g.bx += Math.cos(g.age * 0.8 + g.ph) * 45 * dt;
            g.shootT -= dt;
            if (g.shootT <= 0 && g.d < 0.85) {
              g.shootT = rand(6, 8);
              g.act = 1;
              this.rings.push({ x: g.x, y: g.y, r: 0, max: 380, color: C.ice, life: 0.9, total: 0.9, w: 6 });
              if (this.shields.length) this.say('Shield blocked the scream!', g.x, g.y - 60, C.ice);
              else {
                this.mana = Math.max(0, this.mana - 20);
                this.say('Scream! −20 mana', g.x, g.y - 60, C.ice, 24);
                this.shake = Math.max(this.shake, 6);
              }
            }
            break;
          case 'brute':
            g.d -= sp * dt;
            g.bx += Math.cos(g.age * 0.6 + g.ph) * 25 * dt;
            break;
          case 'boss':
            this.updateBoss(g, dt);
            break;
        }
      } else if (Math.random() < dt * 20) {
        this.particles.add({ x: g.x + rand(-40, 40), y: g.y + rand(-50, 50), vy: -20, life: 0.6, size: 7, color: C.ice });
      }

      g.bx = clamp(g.bx, 50, this.W - 50);
      const bob = Math.sin(g.age * 1.6 + g.ph) * 16;
      g.x = g.bx + Math.sin(g.age * 1.4 + g.ph) * 14;
      g.y = g.by + (g.kind === 'boss' ? 0 : (1 - g.d) * this.H * 0.18) + bob;
      g.d = clamp(g.d, 0, 1);

      // الدرع يدفع الأشباح
      for (const sh of this.shields) {
        if (Math.hypot(g.x - sh.x, g.y - sh.y) < sh.r + this.gr(g) * 0.6) {
          if (g.kind !== 'boss') g.d = Math.min(1, g.d + 0.25 * dt);
          g.bx += (g.x - sh.x) * 1.5 * dt;
        }
      }

      // وصل إلى اللاعب
      if (g.kind !== 'boss' && g.d <= 0.04) {
        if (this.shields.length) {
          g.d = 0.55;
          this.mana = Math.max(0, this.mana - 6);
          this.particles.burst(g.x, g.y, 24, { color: C.ice, size: 14, speed: 380 });
          this.say('Blocked!', g.x, g.y, C.ice);
        } else {
          this.playerHit(g.def.dmg);
          this.particles.burst(g.x, g.y, 40, { color: g.def.color, size: 18, speed: 420 });
          g.dead = true;
        }
      }
    }
  }

  updateBoss(g: Ghost, dt: number) {
    const ratio = g.hp / g.maxHp;
    const phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
    if (phase !== g.phase) {
      g.phase = phase;
      this.banner = { text: phase === 2 ? 'PHASE 2' : '😡 FINAL PHASE', sub: phase === 2 ? 'A rain of darkness!' : 'The boss is enraged!', t: 2.2 };
      this.rings.push({ x: g.x, y: g.y, r: 0, max: this.W * 0.8, color: C.red, life: 1, total: 1, w: 10 });
      this.shake = 16;
      this.flashCol = '255,40,60';
      this.flashA = 0.5;
      g.frozenUntil = 0;
    }
    if (g.d > 0.45) g.d -= 0.12 * dt;
    g.bx = this.W / 2 + Math.sin(g.age * (0.35 + phase * 0.12)) * this.W * 0.3;
    g.shootT -= dt;
    g.summonT -= dt;
    if (g.shootT <= 0) {
      g.act = 1;
      if (phase === 1) {
        g.shootT = 2.6 / this.diff;
        [0.25, 0.5, 0.75].forEach((f) => this.shootOrb(g, 'bossorb', this.W * f));
      } else if (phase === 2) {
        g.shootT = 1.8 / this.diff;
        for (let i = 0; i < 5; i++) this.shootOrb(g, 'bossorb', this.W * (0.15 + 0.175 * i));
      } else {
        g.shootT = 1.2 / this.diff;
        for (let i = 0; i < 4; i++) this.shootOrb(g, 'bossorb', this.W * rand(0.1, 0.9));
      }
    }
    if (g.summonT <= 0 && phase >= 1) {
      g.summonT = phase === 1 ? 10 : phase === 2 ? 8 : 7;
      const n = phase === 3 ? 3 : 2;
      for (let i = 0; i < n; i++) this.spawnGhost('wisp', g.x + rand(-160, 160), g.by + rand(0, 80));
      this.say('Summon!', g.x, g.y - 140, C.dark, 28);
    }
    if (phase === 3) {
      g.blinkT -= dt;
      if (g.blinkT <= 0) {
        g.blinkT = 5;
        this.particles.burst(g.x, g.y, 40, { color: C.dark, size: 20, speed: 400 });
        g.age += 3;
      }
    }
  }

  shootOrb(g: Ghost, kind: 'orb' | 'flameorb' | 'bossorb', tx: number) {
    const T = (kind === 'bossorb' ? 2.6 : 2.9) / Math.sqrt(this.diff);
    this.projs.push({
      kind,
      x: g.x,
      y: g.y,
      vx: 0,
      vy: 0,
      life: 10,
      dmg: kind === 'bossorb' ? 12 : kind === 'flameorb' ? 11 : 10,
      sx: g.x,
      sy: g.y,
      tx,
      ty: this.H * 0.95,
      p: 0,
      T,
      dead: false,
    });
  }

  // ───────────── الإصابات ─────────────
  playerHit(dmg: number) {
    if (this.shields.length) {
      this.mana = Math.max(0, this.mana - 4);
      audio.play('block');
      return;
    }
    this.hp -= dmg;
    audio.play('hurt');
    this.flashCol = '255,30,50';
    this.flashA = 0.55;
    this.shake = 14;
    this.combo = 0;
    this.diff = Math.max(0.7, this.diff - 0.1);
    this.say(`−${dmg}`, this.W / 2, this.H * 0.78, C.red, 34);
    if (this.hp <= 0) {
      this.hp = 0;
      this.gameOver(false);
    }
  }

  hurt(g: Ghost, dmg: number, el: Element) {
    if (g.dead) return;
    let m = g.def.mult[el] ?? 1;
    const frozen = this.t < g.frozenUntil;
    if (frozen && (el === 'fire' || el === 'lightning' || el === 'meteor')) m *= 1.5;
    const final = dmg * m;
    g.hp -= final;
    g.flash = 0.15;
    audio.play('hit');
    const col = el === 'fire' || el === 'meteor' || el === 'quake' ? C.fire2 : el === 'ice' ? C.ice : el === 'lightning' ? C.bolt : el === 'arrow' ? C.gold : el === 'wind' ? C.white : C.dark;
    let label = String(Math.round(final));
    if (m <= 0.3) label = 'Resist!';
    else if (m >= 1.5) label += ' 💥';
    if (dmg >= 10 || m !== 1) this.say(label, g.x + rand(-20, 20), g.y - this.gr(g), col, m >= 1.5 ? 26 : 20, 0.8);
    if (g.hp <= 0) this.kill(g);
  }

  kill(g: Ghost) {
    g.dead = true;
    this.kills++;
    this.combo++;
    this.comboT = 3.2;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const mult = 1 + Math.min(this.combo - 1, 15) * 0.1;
    const pts = Math.round(g.def.score * mult);
    this.score += pts;
    this.special = Math.min(100, this.special + (g.kind === 'boss' ? 0 : 8));
    this.diff = Math.min(1.6, this.diff + 0.025);
    this.say(`+${pts}`, g.x, g.y, C.gold, 26, 1.2);
    if (this.combo >= 3) this.say(`COMBO ×${this.combo}!`, g.x, g.y - 40, C.fire2, 24, 1.2);
    const big = g.kind === 'boss';
    audio.play(big ? 'bossdie' : 'kill');
    if (this.combo >= 3 && this.combo % 3 === 0) audio.play('combo');
    this.particles.burst(g.x, g.y, big ? 220 : 55, { color: g.def.color, color2: g.def.color2, size: big ? 30 : 18, speed: big ? 700 : 420, life: big ? 1.6 : 0.9 });
    this.rings.push({ x: g.x, y: g.y, r: 0, max: big ? this.W * 0.7 : 160, color: g.def.color2, life: big ? 1.2 : 0.5, total: big ? 1.2 : 0.5, w: big ? 10 : 4 });
    this.shake = Math.max(this.shake, big ? 30 : 6);
    if (big) {
      this.victoryT = 2.8;
      this.flashCol = '255,255,255';
      this.flashA = 0.9;
      this.ghosts.forEach((o) => {
        if (o !== g && !o.dead) {
          o.dead = true;
          this.particles.burst(o.x, o.y, 30, { color: o.def.color, size: 16 });
        }
      });
      this.projs.forEach((p) => (p.dead = true));
    }
  }

  explode(x: number, y: number, r: number, dmg: number, el: Element, col = C.fire) {
    this.particles.burst(x, y, 46, { color: col, color2: C.fire2, size: 20, speed: 480, life: 0.7 });
    this.particles.burst(x, y, 14, { color: C.white, size: 12, speed: 250, life: 0.3 });
    this.rings.push({ x, y, r: 0, max: r * 1.3, color: col, life: 0.4, total: 0.4, w: 5 });
    this.shake = Math.max(this.shake, 7);
    for (const g of this.ghosts) {
      if (!this.solid(g)) continue;
      const dist = Math.hypot(g.x - x, g.y - y);
      const reach = r + this.gr(g) * 0.7;
      if (dist < reach) this.hurt(g, dmg * (1 - 0.45 * (dist / reach)), el);
    }
  }

  // ───────────── التعاويذ ─────────────
  pickTarget(x: number, y: number, dx: number, dy: number, exclude: Ghost[] = []): Ghost | null {
    let best: Ghost | null = null;
    let bs = 1e9;
    const L = Math.hypot(dx, dy) || 1;
    for (const g of this.ghosts) {
      if (!this.solid(g) || exclude.includes(g)) continue;
      const vx = g.x - x;
      const vy = g.y - y;
      const dist = Math.hypot(vx, vy) || 1;
      const cos = clamp((vx * dx + vy * dy) / (dist * L), -1, 1);
      const score = Math.acos(cos) * 420 + dist * 0.15;
      if (score < bs) {
        bs = score;
        best = g;
      }
    }
    return best;
  }

  cast(e: GEvent) {
    if (this.phase !== 'playing') return;
    if (!this.unlocked.has(e.type) && !['fire', 'lightning', 'ice', 'meteor', 'blackhole', 'heal'].includes(e.type)) return;
    if (e.type === 'meteor') {
      if (this.special < 100) return (audio.play('error'), this.warn('Meteor charge not ready — keep fighting!'));
    } else if (this.mana < COST[e.type]) return (audio.play('error'), this.warn('Not enough mana'));
    this.mana -= COST[e.type];
    this.castAt[e.type] = this.t;
    audio.play(e.type);

    switch (e.type) {
      case 'fire': {
        const tg = this.pickTarget(e.x, e.y, e.dx, e.dy);
        let ang = Math.atan2(e.dy, e.dx);
        if (tg) ang = Math.atan2(tg.y - e.y, tg.x - e.x);
        else if (e.dy > -0.2) ang = -Math.PI / 2;
        const sp = 1000;
        this.projs.push({ kind: 'fire', x: e.x, y: e.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 3, dmg: 46, tid: tg?.id, sx: 0, sy: 0, tx: 0, ty: 0, p: 0, T: 0, dead: false });
        this.particles.burst(e.x, e.y, 26, { color: C.fire, color2: C.fire2, speed: 300, size: 18, life: 0.5 });
        this.rings.push({ x: e.x, y: e.y, r: 0, max: 120, color: C.fire, life: 0.3, total: 0.3, w: 5 });
        break;
      }
      case 'lightning':
        this.castLightning(e);
        break;
      case 'ice': {
        this.rings.push({ x: e.x, y: e.y, r: 0, max: Math.hypot(this.W, this.H) * 0.75, color: C.ice, life: 0.9, total: 0.9, w: 14 });
        this.rings.push({ x: e.x, y: e.y, r: 0, max: Math.hypot(this.W, this.H) * 0.55, color: C.white, life: 0.7, total: 0.7, w: 5 });
        this.particles.burst(e.x, e.y, 120, { color: C.ice, color2: C.white, speed: 1100, size: 16, life: 1.1, drag: 0.94 });
        this.flashCol = '120,220,255';
        this.flashA = 0.35;
        this.shake = 8;
        for (const g of this.ghosts) {
          if (g.dead) continue;
          g.frozenUntil = this.t + (g.kind === 'boss' ? 1.6 : 3.8);
          this.hurt(g, 12, 'ice');
        }
        // يمسح كرات الأعداء
        for (const p of this.projs) {
          if (p.kind === 'orb' || p.kind === 'flameorb' || p.kind === 'bossorb') {
            p.dead = true;
            this.particles.burst(p.x, p.y, 10, { color: C.ice, size: 12 });
          }
        }
        this.say('FROST NOVA ❄️', this.W / 2, this.H * 0.35, C.ice, 34, 1.4);
        break;
      }
      case 'meteor':
        this.special = 0;
        this.meteorLeft = 14;
        this.meteorT = 0;
        this.flashCol = '255,120,40';
        this.flashA = 0.5;
        this.say('☄️ METEOR STORM!', this.W / 2, this.H * 0.35, C.fire2, 38, 1.8);
        this.rings.push({ x: e.x, y: e.y, r: 0, max: 260, color: C.fire2, life: 0.6, total: 0.6, w: 8 });
        break;
      case 'blackhole':
        this.holes.push({ x: e.x, y: e.y, life: 3.8, max: 3.8 });
        this.say('VOID RIFT 🌀', e.x, e.y - 100, C.dark, 28);
        break;
      case 'arrows': {
        const base = Math.atan2(e.dy, e.dx);
        const dir = e.dy > -0.2 ? -Math.PI / 2 : base;
        const used: Ghost[] = [];
        for (let i = 0; i < 5; i++) {
          const spread = (i - 2) * 0.22;
          const tg = this.pickTarget(e.x, e.y, Math.cos(dir + spread), Math.sin(dir + spread), used);
          if (tg && i % 2 === 0) used.push(tg);
          const ang = dir + spread;
          this.projs.push({ kind: 'arrow', x: e.x, y: e.y, vx: Math.cos(ang) * 1300, vy: Math.sin(ang) * 1300, life: 2.5, dmg: 22, tid: tg?.id, sx: 0, sy: 0, tx: 0, ty: 0, p: 0, T: 0, dead: false });
        }
        this.particles.burst(e.x, e.y, 24, { color: C.gold, color2: C.white, speed: 380, size: 12, life: 0.5 });
        this.rings.push({ x: e.x, y: e.y, r: 0, max: 130, color: C.gold, life: 0.3, total: 0.3, w: 4 });
        break;
      }
      case 'gust': {
        const sx = e.dx >= 0 ? 1 : -1;
        this.rings.push({ x: e.x, y: e.y, r: 0, max: 360, color: C.white, life: 0.5, total: 0.5, w: 6 });
        for (let i = 0; i < 70; i++) this.particles.add({ x: e.x + rand(-60, 60), y: rand(this.H * 0.1, this.H * 0.85), vx: sx * rand(900, 1800), vy: rand(-80, 80), life: rand(0.35, 0.7), size: rand(6, 14), color: C.white, drag: 0.98 });
        this.shake = Math.max(this.shake, 6);
        for (const g of this.ghosts) {
          if (!this.solid(g)) continue;
          const boss = g.kind === 'boss';
          g.bx = clamp(g.bx + sx * (boss ? 60 : 260), this.W * 0.06, this.W * 0.94);
          g.d = Math.min(1, g.d + (boss ? 0.03 : 0.16));
          this.hurt(g, 9, 'wind');
        }
        for (const p of this.projs) {
          if (p.kind === 'orb' || p.kind === 'flameorb' || p.kind === 'bossorb') {
            p.dead = true;
            this.particles.burst(p.x, p.y, 10, { color: C.white, size: 12 });
          }
        }
        this.say('WIND GUST 💨', this.W / 2, this.H * 0.35, C.white, 32, 1.2);
        break;
      }
      case 'tornado':
        this.twisters.push({ x: e.x, y: Math.min(e.y, this.H * 0.8), vx: (Math.random() < 0.5 ? -1 : 1) * 90, life: 6, max: 6, acc: 0 });
        this.say('SAND TORNADO 🌪️', e.x, e.y - 110, C.gold, 28, 1.4);
        break;
      case 'quake': {
        this.shake = 34;
        this.flashCol = '255,150,60';
        this.flashA = 0.45;
        this.rings.push({ x: this.W / 2, y: this.H * 0.95, r: 0, max: this.W * 0.9, color: C.fire2, life: 0.8, total: 0.8, w: 12 });
        this.rings.push({ x: this.W / 2, y: this.H * 0.95, r: 0, max: this.W * 0.6, color: C.gold, life: 0.6, total: 0.6, w: 6 });
        this.particles.burst(this.W / 2, this.H * 0.95, 90, { color: C.fire, color2: C.gold, speed: 800, size: 18, life: 1, g: 500 });
        for (const g of this.ghosts) {
          if (g.dead) continue;
          g.frozenUntil = this.t + (g.kind === 'boss' ? 1.2 : 2.4);
          this.hurt(g, g.kind === 'boss' ? 30 : 34, 'quake');
        }
        for (const p of this.projs) {
          if (p.kind === 'orb' || p.kind === 'flameorb' || p.kind === 'bossorb') {
            p.dead = true;
            this.particles.burst(p.x, p.y, 10, { color: C.fire2, size: 12 });
          }
        }
        this.say('QUAKE 🌋', this.W / 2, this.H * 0.35, C.fire2, 36, 1.4);
        break;
      }
      case 'timewarp':
        this.slowT = 6;
        this.flashCol = this.accRgb;
        this.flashA = 0.35;
        this.rings.push({ x: e.x, y: e.y, r: 0, max: Math.hypot(this.W, this.H) * 0.7, color: this.accRgb, life: 1, total: 1, w: 10 });
        this.say('TIME WARP ⏳', this.W / 2, this.H * 0.35, C.white, 36, 1.6);
        break;
      case 'heal':
        this.hp = Math.min(100, this.hp + 30);
        this.particles.burst(e.x, e.y, 60, { color: C.green, color2: C.white, speed: 260, size: 16, life: 1.1, g: -160 });
        this.rings.push({ x: e.x, y: e.y, r: 0, max: 220, color: C.green, life: 0.7, total: 0.7, w: 6 });
        this.flashCol = '90,255,150';
        this.flashA = 0.2;
        this.say('+30 HP 💚', this.W / 2, this.H * 0.78, C.green, 32, 1.4);
        break;
    }
  }

  jag(a: Pt, b: Pt): Pt[] {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(4, Math.floor(dist / 28));
    const nx = -(b.y - a.y) / (dist || 1);
    const ny = (b.x - a.x) / (dist || 1);
    const pts: Pt[] = [a];
    for (let i = 1; i < n; i++) {
      const k = i / n;
      const off = rand(-22, 22);
      pts.push({ x: a.x + (b.x - a.x) * k + nx * off, y: a.y + (b.y - a.y) * k + ny * off });
    }
    pts.push(b);
    return pts;
  }

  castLightning(e: GEvent) {
    const origin = { x: e.x, y: e.y };
    const first = this.pickTarget(e.x, e.y, e.dx, e.dy);
    const segs: Bolt['segs'] = [];
    const mk = (a: Pt, b: Pt) => segs.push({ a, b, pts: this.jag(a, b) });
    if (!first) {
      const L = Math.hypot(this.W, this.H) * 0.7;
      const n = Math.hypot(e.dx, e.dy) || 1;
      mk(origin, { x: e.x + (e.dx / n) * L, y: e.y + (e.dy / n) * L });
    } else {
      const hits: Ghost[] = [first];
      mk(origin, { x: first.x, y: first.y });
      let cur = first;
      for (let k = 0; k < 2; k++) {
        let nx: Ghost | null = null;
        let nd = 300;
        for (const g of this.ghosts) {
          if (!this.solid(g) || hits.includes(g)) continue;
          const dd = Math.hypot(g.x - cur.x, g.y - cur.y);
          if (dd < nd) {
            nd = dd;
            nx = g;
          }
        }
        if (!nx) break;
        mk({ x: cur.x, y: cur.y }, { x: nx.x, y: nx.y });
        hits.push(nx);
        cur = nx;
      }
      hits.forEach((g, i) => {
        this.hurt(g, i === 0 ? 42 : 26, 'lightning');
        this.particles.burst(g.x, g.y, 24, { color: C.bolt, color2: C.white, size: 14, speed: 380, life: 0.5 });
      });
    }
    this.bolts.push({ segs, life: 0.3, max: 0.3, jt: 0 });
    this.flashCol = '190,190,255';
    this.flashA = Math.max(this.flashA, 0.18);
    this.shake = Math.max(this.shake, 5);
  }

  updateMeteors(dt: number) {
    if (this.meteorLeft <= 0) return;
    this.meteorT -= dt;
    if (this.meteorT > 0) return;
    this.meteorT = 0.12;
    this.meteorLeft--;
    const alive = this.ghosts.filter((g) => this.solid(g));
    let tx = rand(this.W * 0.1, this.W * 0.9);
    let ty = rand(this.H * 0.25, this.H * 0.6);
    if (alive.length && Math.random() < 0.8) {
      const g = alive[Math.floor(Math.random() * alive.length)];
      tx = g.x + rand(-30, 30);
      ty = g.y + rand(-20, 20);
    }
    const sx = tx + 280;
    const sy = -60;
    const L = Math.hypot(tx - sx, ty - sy);
    const sp = 1500;
    this.projs.push({ kind: 'meteor', x: sx, y: sy, vx: ((tx - sx) / L) * sp, vy: ((ty - sy) / L) * sp, life: 2, dmg: 62, sx, sy, tx, ty, p: 0, T: 0, dead: false });
  }

  updateTwisters(dt: number) {
    for (const w of this.twisters) {
      w.life -= dt;
      w.acc += dt;
      // يتجه نحو أقرب شبح
      let best: Ghost | null = null;
      let bd = 1e9;
      for (const g of this.ghosts) {
        if (!this.solid(g)) continue;
        const d = Math.abs(g.x - w.x);
        if (d < bd) {
          bd = d;
          best = g;
        }
      }
      if (best) w.vx += Math.sign(best.x - w.x) * 260 * dt;
      w.vx = clamp(w.vx, -230, 230);
      w.x += w.vx * dt;
      if (w.x < 40 || w.x > this.W - 40) w.vx *= -1;
      w.x = clamp(w.x, 40, this.W - 40);
      for (const g of this.ghosts) {
        if (!this.solid(g)) continue;
        const dx = w.x - g.x;
        const dy = w.y - 90 - g.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 230) {
          const pull = g.kind === 'boss' ? 30 : 200;
          g.bx += (dx / dist) * pull * dt;
          g.by += (dy / dist) * pull * 0.5 * dt;
          g.holeAcc += dt;
          if (g.holeAcc > 0.28) {
            g.holeAcc = 0;
            this.hurt(g, 11, 'wind');
          }
        }
      }
      for (const p of this.projs) {
        if ((p.kind === 'orb' || p.kind === 'flameorb' || p.kind === 'bossorb') && Math.hypot(p.x - w.x, p.y - (w.y - 90)) < 160) {
          p.dead = true;
          this.particles.burst(p.x, p.y, 8, { color: C.gold, size: 10, speed: 140 });
        }
      }
      if (Math.random() < 0.9) this.particles.add({ x: w.x + rand(-60, 60), y: w.y - rand(0, 220), vx: w.vx * 0.3 + rand(-100, 100), vy: rand(-60, 20), life: 0.6, size: rand(5, 11), color: Math.random() < 0.5 ? C.gold : C.white, drag: 0.99 });
    }
    this.twisters = this.twisters.filter((w) => w.life > 0);
  }

  updateHoles(dt: number) {
    for (const h of this.holes) {
      h.life -= dt;
      const fade = Math.min(1, h.life * 2, (h.max - h.life) * 3);
      for (const g of this.ghosts) {
        if (!this.solid(g)) continue;
        const dx = h.x - g.x;
        const dy = h.y - g.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 320) {
          const pull = (g.kind === 'boss' ? 40 : 280) * fade;
          g.bx += (dx / dist) * pull * dt;
          g.by += (dy / dist) * pull * dt;
          g.holeAcc += dt;
          if (g.holeAcc > 0.25) {
            g.holeAcc = 0;
            this.hurt(g, 6, 'hole');
          }
        }
      }
      for (const p of this.projs) {
        if ((p.kind === 'orb' || p.kind === 'flameorb' || p.kind === 'bossorb') && Math.hypot(p.x - h.x, p.y - h.y) < 150) {
          p.dead = true;
          this.particles.burst(p.x, p.y, 8, { color: C.dark, size: 10, speed: 120 });
        }
      }
      // جسيمات تتجه للداخل
      if (Math.random() < 0.9) {
        const a = rand(0, 6.28);
        const r = rand(120, 240);
        this.particles.add({ x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, vx: -Math.cos(a) * 260 + Math.sin(a) * 160, vy: -Math.sin(a) * 260 - Math.cos(a) * 160, life: 0.7, size: 9, color: C.dark, drag: 0.99 });
      }
    }
    this.holes = this.holes.filter((h) => h.life > 0);
  }

  updateProjs(dt: number) {
    for (const p of this.projs) {
      if (p.dead) continue;
      if (p.kind === 'fire') {
        const tg = p.tid ? this.ghosts.find((g) => g.id === p.tid && this.solid(g)) : undefined;
        const sp = 1050;
        if (tg) {
          const dx = tg.x - p.x;
          const dy = tg.y - p.y;
          const L = Math.hypot(dx, dy) || 1;
          const k = Math.min(1, dt * 7);
          p.vx += ((dx / L) * sp - p.vx) * k;
          p.vy += ((dy / L) * sp - p.vy) * k;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        for (let i = 0; i < 2; i++) this.particles.add({ x: p.x + rand(-6, 6), y: p.y + rand(-6, 6), vx: rand(-40, 40), vy: rand(-40, 40), life: 0.4, size: 16, color: Math.random() < 0.4 ? C.fire2 : C.fire, end: 0 });
        let hit = false;
        for (const g of this.ghosts) {
          if (this.solid(g) && Math.hypot(p.x - g.x, p.y - g.y) < this.gr(g) * 0.95) {
            hit = true;
            break;
          }
        }
        for (const q of this.projs) {
          if (!q.dead && (q.kind === 'orb' || q.kind === 'flameorb' || q.kind === 'bossorb') && Math.hypot(p.x - q.x, p.y - q.y) < 42) {
            q.dead = true;
            this.particles.burst(q.x, q.y, 14, { color: C.fire2, size: 12 });
            this.score += 20;
          }
        }
        if (hit) {
          this.explode(p.x, p.y, 105, p.dmg, 'fire');
          p.dead = true;
        } else if (p.life <= 0 || p.x < -100 || p.x > this.W + 100 || p.y < -100 || p.y > this.H + 100) p.dead = true;
      } else if (p.kind === 'arrow') {
        const tg = p.tid ? this.ghosts.find((g) => g.id === p.tid && this.solid(g)) : undefined;
        if (tg) {
          const dx = tg.x - p.x;
          const dy = tg.y - p.y;
          const L = Math.hypot(dx, dy) || 1;
          const k = Math.min(1, dt * 9);
          p.vx += ((dx / L) * 1300 - p.vx) * k;
          p.vy += ((dy / L) * 1300 - p.vy) * k;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        this.particles.add({ x: p.x, y: p.y, life: 0.3, size: 9, color: C.gold, end: 0 });
        let hit: Ghost | null = null;
        for (const g of this.ghosts) {
          if (this.solid(g) && Math.hypot(p.x - g.x, p.y - g.y) < this.gr(g) * 0.9) {
            hit = g;
            break;
          }
        }
        if (hit) {
          this.hurt(hit, p.dmg, 'arrow');
          this.particles.burst(p.x, p.y, 12, { color: C.gold, color2: C.white, size: 10, speed: 280, life: 0.4 });
          p.dead = true;
        } else if (p.life <= 0 || p.x < -100 || p.x > this.W + 100 || p.y < -100 || p.y > this.H + 100) p.dead = true;
      } else if (p.kind === 'meteor') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        this.particles.add({ x: p.x, y: p.y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.5, size: 24, color: C.fire, end: 0 });
        this.particles.add({ x: p.x, y: p.y, life: 0.3, size: 18, color: C.fire2, end: 0 });
        if (p.y >= p.ty) {
          this.explode(p.tx, p.ty, 130, p.dmg, 'meteor');
          p.dead = true;
        }
      } else {
        // كرات الأعداء
        p.p += (this.slowT > 0 ? dt * 0.35 : dt) / p.T;
        const e = p.p;
        p.x = p.sx + (p.tx - p.sx) * e + Math.sin(e * 9 + p.sx) * 14;
        p.y = p.sy + (p.ty - p.sy) * (e * e * 0.4 + e * 0.6);
        const col = p.kind === 'orb' ? C.dark : p.kind === 'flameorb' ? C.fire : '255,60,170';
        this.particles.add({ x: p.x, y: p.y, life: 0.35, size: 10 + e * 22, color: col, end: 0 });
        const blocked = this.shields.some((s) => Math.hypot(p.x - s.x, p.y - s.y) < s.r + 20);
        if (blocked) {
          p.dead = true;
          this.mana = Math.max(0, this.mana - 3);
          this.particles.burst(p.x, p.y, 18, { color: C.ice, color2: C.white, size: 12, speed: 300 });
          this.say('Blocked!', p.x, p.y, C.ice, 20, 0.6);
        } else if (e >= 1) {
          p.dead = true;
          this.playerHit(p.dmg);
          this.particles.burst(p.x, p.y, 30, { color: col, size: 18, speed: 380 });
        }
      }
    }
  }

  // ───────────── الرسم ─────────────
  render() {
    const { ctx, W, H } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.direction = 'rtl';
    const t = this.t;
    this.drawWorld();
    drawFog(ctx, t, W, H, 0.3);
    this.drawEmbers(t);
    if (this.vignette) ctx.drawImage(this.vignette, 0, 0, W, H);

    ctx.save();
    if (this.shake > 0) ctx.translate(rand(-this.shake, this.shake) * 0.5, rand(-this.shake, this.shake) * 0.5);

    if (this.phase === 'playing') {
      const sorted = [...this.ghosts].sort((a, b) => b.d - a.d);
      sorted.forEach((g) => this.drawGhostEntity(g));
    }
    this.drawHoles(t);
    this.drawTwisters(t);
    this.drawRings();
    this.drawProjs();
    this.drawBolts();
    this.particles.draw(ctx);
    this.drawShields(t);
    this.drawHands();
    this.drawTexts();
    ctx.restore();

    if (this.flashA > 0) {
      ctx.fillStyle = `rgba(${this.flashCol},${this.flashA * 0.55})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.phase === 'playing') {
      if (this.hp < 30) {
        const a = 0.25 + Math.sin(t * 6) * 0.1;
        const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
        g.addColorStop(0, 'rgba(255,0,30,0)');
        g.addColorStop(1, `rgba(255,0,30,${a})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      this.drawHUD();
    }
  }

  drawWorld() {
    const { ctx, W, H } = this;
    ctx.fillStyle = '#05010f';
    ctx.fillRect(0, 0, W, H);
    const im = this.worldImg(this.world);
    if (im.complete && im.naturalWidth) {
      const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const dw = im.naturalWidth * sc;
      const dh = im.naturalHeight * sc;
      ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
    // تعتيم خفيف ليبرز الأشباح وواجهة اللعب
    ctx.fillStyle = 'rgba(3,0,12,0.28)';
    ctx.fillRect(0, 0, W, H);
    if (this.slowT > 0) {
      ctx.fillStyle = `rgba(${this.accRgb},${0.12 + Math.sin(this.t * 6) * 0.04})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  drawTwisters(t: number) {
    const { ctx } = this;
    for (const w of this.twisters) {
      const fade = Math.min(1, w.life * 2, (w.max - w.life) * 3);
      ctx.save();
      ctx.globalAlpha = 0.85 * fade;
      for (let i = 0; i < 16; i++) {
        const k = i / 15;
        const y = w.y - k * 260;
        const rw = 24 + k * 90;
        const x = w.x + Math.sin(t * 7 + i * 0.9) * rw * 0.35;
        ctx.strokeStyle = `rgba(${i % 2 ? C.gold : C.white},${0.55 - k * 0.2})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(x, y, rw, 9 + k * 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawEmbers(t: number) {
    const { ctx, W, H } = this;
    ctx.globalCompositeOperation = 'lighter';
    const col = this.accRgb;
    for (let i = 0; i < 40; i++) {
      const x = ((i * 977) % W) + Math.sin(t * 0.6 + i) * 30;
      const y = H - ((t * (22 + (i % 5) * 9) + i * 131) % (H * 1.1));
      const s = 3 + (i % 4) * 2;
      ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 2 + i);
      ctx.drawImage(glow(i % 3 === 0 ? C.white : col), x - s * 2, y - s * 2, s * 4, s * 4);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  drawAttract(t: number) {
    const list: [GhostKind, number, number, number][] = [
      ['wisp', 0.1, 0.72, 1.1],
      ['phantom', 0.2, 0.3, 1.1],
      ['wraith', 0.84, 0.3, 1.1],
      ['flame', 0.9, 0.7, 1.1],
      ['banshee', 0.06, 0.46, 0.9],
      ['brute', 0.94, 0.5, 0.9],
    ];
    const base = Math.min(this.W, this.H) / 760;
    list.forEach(([k, fx, fy, sc], i) => {
      const def = GHOSTS[k];
      this.ctx.save();
      this.ctx.translate(this.W * fx, this.H * fy + Math.sin(t * 1.4 + i * 1.7) * 14);
      drawGhost(this.ctx, k, def.radius * sc * Math.max(0.6, base), t + i, { alpha: k === 'boss' ? 0.35 : 0.9, frozen: false, flash: 0, act: 0, rage: false });
      this.ctx.restore();
    });
  }

  drawGhostEntity(g: Ghost) {
    const { ctx } = this;
    const R = this.gr(g);
    const frozen = this.t < g.frozenUntil;
    ctx.save();
    ctx.translate(g.x, g.y);
    // ظل
    ctx.globalCompositeOperation = 'source-over';
    if (g.kind === 'boss' && WORLDS[this.world].bossHue) ctx.filter = `hue-rotate(${WORLDS[this.world].bossHue}deg)`;
    drawGhost(ctx, g.kind, R, g.age + g.ph, { alpha: g.alpha, frozen, flash: g.flash, act: g.act, rage: g.kind === 'boss' && g.phase === 3 });
    ctx.filter = 'none';
    ctx.restore();
    // شريط الصحة
    if (g.hp < g.maxHp && g.kind !== 'boss') {
      const w = R * 1.4;
      const y = g.y - R * 1.5;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(g.x - w / 2 - 1, y - 1, w + 2, 7);
      ctx.fillStyle = `rgb(${g.def.color2})`;
      ctx.fillRect(g.x - w / 2, y, w * clamp(g.hp / g.maxHp, 0, 1), 5);
      this.text(g.def.name, g.x, y - 14, 13, '255,255,255', 'center');
    }
  }

  drawHoles(t: number) {
    const { ctx } = this;
    for (const h of this.holes) {
      const fade = Math.min(1, h.life * 2, (h.max - h.life) * 3);
      const R = 90 * fade;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.globalCompositeOperation = 'lighter';
      const s = R * 3.2;
      ctx.drawImage(glow(C.dark), -s, -s, s * 2, s * 2);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#05000f';
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = `rgba(${i === 0 ? C.white : C.dark},${0.55 - i * 0.12})`;
        ctx.lineWidth = 4 - i;
        ctx.beginPath();
        ctx.ellipse(0, 0, R * (0.85 + i * 0.25), R * (0.3 + i * 0.1), t * (2 - i * 0.5) + i, 0, Math.PI * 1.6);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawRings() {
    const { ctx } = this;
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const a = clamp(r.life / r.total, 0, 1);
      ctx.strokeStyle = `rgba(${r.color},${a})`;
      ctx.lineWidth = r.w * a + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(1, r.r), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawProjs() {
    const { ctx } = this;
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.projs) {
      if (p.dead) continue;
      if (p.kind === 'fire' || p.kind === 'meteor') {
        const s = p.kind === 'meteor' ? 50 : 42;
        ctx.drawImage(glow(C.fire), p.x - s, p.y - s, s * 2, s * 2);
        ctx.drawImage(glow(C.fire2), p.x - s * 0.5, p.y - s * 0.5, s, s);
        ctx.drawImage(glow(C.white), p.x - s * 0.22, p.y - s * 0.22, s * 0.44, s * 0.44);
      } else if (p.kind === 'arrow') {
        const L = Math.hypot(p.vx, p.vy) || 1;
        ctx.strokeStyle = `rgba(${C.gold},0.95)`;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - (p.vx / L) * 46, p.y - (p.vy / L) * 46);
        ctx.stroke();
        ctx.drawImage(glow(C.gold), p.x - 22, p.y - 22, 44, 44);
        ctx.drawImage(glow(C.white), p.x - 8, p.y - 8, 16, 16);
      } else {
        const col = p.kind === 'orb' ? C.dark : p.kind === 'flameorb' ? C.fire : '255,60,170';
        const s = 20 + p.p * 60;
        ctx.drawImage(glow(col), p.x - s, p.y - s, s * 2, s * 2);
        ctx.drawImage(glow(C.white), p.x - s * 0.35, p.y - s * 0.35, s * 0.7, s * 0.7);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawBolts() {
    const { ctx } = this;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const b of this.bolts) {
      const a = clamp(b.life / b.max, 0, 1);
      const widths: [number, string, number][] = [
        [14, `rgba(${C.dark},${0.35 * a})`, 0],
        [6, `rgba(${C.bolt},${0.8 * a})`, 0],
        [2.2, `rgba(255,255,255,${a})`, 0],
      ];
      for (const [w, col] of widths) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        for (const s of b.segs) {
          ctx.beginPath();
          s.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
          ctx.stroke();
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawShields(t: number) {
    const { ctx } = this;
    for (const s of this.shields) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, s.r * 0.4, 0, 0, s.r);
      g.addColorStop(0, 'rgba(100,190,255,0.03)');
      g.addColorStop(0.85, 'rgba(100,200,255,0.2)');
      g.addColorStop(1, 'rgba(180,240,255,0.55)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(200,245,255,${0.7 + Math.sin(t * 8) * 0.2})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.rotate(t * 0.8);
      ctx.strokeStyle = 'rgba(160,225,255,0.5)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 2; k++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = Math.cos(a) * s.r * 0.82;
          const py = Math.sin(a) * s.r * 0.82;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawHands() {
    const { ctx } = this;
    const t = this.t;
    for (const h of this.hands) {
      const col = POSE_COL[h.stable] || C.white;
      const R = clamp(h.size * 0.62, 26, 62);
      ctx.globalCompositeOperation = 'lighter';
      // هالة الكف
      ctx.globalAlpha = 0.5;
      ctx.drawImage(glow(col), h.palm.x - R * 1.5, h.palm.y - R * 1.5, R * 3, R * 3);
      ctx.globalAlpha = 1;
      // دائرة سحرية تدور حول الكف
      ctx.save();
      ctx.translate(h.palm.x, h.palm.y);
      ctx.strokeStyle = `rgba(${col},0.85)`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(${col},0.55)`;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(t * 1.4);
      ctx.strokeStyle = `rgba(${col},0.7)`;
      for (let k = 0; k < 2; k++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const px = Math.cos(a) * R * 0.8;
          const py = Math.sin(a) * R * 0.8;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.rotate(-t * 2.8);
      for (let k = 0; k < 8; k++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = `rgba(${col},0.9)`;
        ctx.fillRect(R - 3, -1.5, 8, 3);
      }
      ctx.restore();
      // هيكل اليد: عظام ومفاصل متوهجة
      const P = h.pts;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const bones = HAND_BONES;
      ctx.strokeStyle = `rgba(${col},0.55)`;
      ctx.lineWidth = 7;
      ctx.beginPath();
      for (const [a, b] of bones) {
        ctx.moveTo(P[a].x, P[a].y);
        ctx.lineTo(P[b].x, P[b].y);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (const [a, b] of bones) {
        ctx.moveTo(P[a].x, P[a].y);
        ctx.lineTo(P[b].x, P[b].y);
      }
      ctx.stroke();
      ctx.fillStyle = `rgba(${col},0.18)`;
      ctx.beginPath();
      for (const [k, i] of [0, 1, 5, 9, 13, 17].entries()) {
        if (k === 0) ctx.moveTo(P[i].x, P[i].y);
        else ctx.lineTo(P[i].x, P[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = `rgba(${col},1)`;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 21; i++) {
        if (i === 4 || i === 8 || i === 12 || i === 16 || i === 20) continue;
        ctx.beginPath();
        ctx.arc(P[i].x, P[i].y, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // أساور مضيئة عند المعصم
      {
        const w0 = P[0];
        let fx = w0.x - h.palm.x;
        let fy = w0.y - h.palm.y;
        const fl = Math.hypot(fx, fy) || 1;
        fx /= fl;
        fy /= fl;
        const ang = Math.atan2(fy, fx) + Math.PI / 2;
        for (let k = 0; k < 3; k++) {
          const off = 10 + k * 11;
          const cx = w0.x + fx * off;
          const cy = w0.y + fy * off;
          const rw = clamp(h.size * (0.3 - k * 0.03), 12, 34);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ang);
          ctx.strokeStyle = `rgba(${col},0.6)`;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.ellipse(0, 0, rw, rw * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }
      }
      // كرات الطاقة على أطراف الأصابع
      for (const i of [4, 8, 12, 16, 20]) {
        const q = h.pts[i];
        const f = 0.8 + Math.sin(t * 9 + i) * 0.2;
        const r = (i === 8 ? 13 : 9) * f;
        ctx.globalAlpha = 0.9;
        ctx.drawImage(glow(col), q.x - r, q.y - r, r * 2, r * 2);
        ctx.globalAlpha = 1;
        ctx.drawImage(glow(C.white), q.x - r * 0.35, q.y - r * 0.35, r * 0.7, r * 0.7);
      }
      ctx.globalCompositeOperation = 'source-over';
      // شحن الدرع: قوس يكتمل خلال ثوانٍ قليلة
      if (h.stable === 'open' && h.charge > 0 && h.charge < 1) {
        ctx.strokeStyle = `rgba(${C.ice},0.95)`;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(h.palm.x, h.palm.y, R + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * h.charge);
        ctx.stroke();
      }
      // رمز التعويذة الجاهزة
      const icon = POSE_ICON[h.stable];
      if (icon) {
        const x = h.palm.x;
        const y = h.palm.y - R - 30;
        ctx.fillStyle = 'rgba(10,0,30,0.6)';
        ctx.strokeStyle = `rgba(${col},0.9)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `17px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.fillText(icon, x, y + 1);
        ctx.textBaseline = 'alphabetic';
      }
    }
    // مسار الدائرة
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2; i++) {
      const tr = this.trails[i];
      if (!tr || tr.length < 2) continue;
      const extra = performance.now() - this.trailAt;
      for (let k = 1; k < tr.length; k++) {
        const a = clamp(1 - (tr[k].age + extra) / 1600, 0, 1);
        ctx.strokeStyle = `rgba(${C.gold},${a})`;
        ctx.lineWidth = 3 + a * 8;
        ctx.beginPath();
        ctx.moveTo(tr[k - 1].x, tr[k - 1].y);
        ctx.lineTo(tr[k].x, tr[k].y);
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    // مؤشر الماوس في وضع بلا كاميرا
    if (!this.link && this.phase === 'playing') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,230,150,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.mouse.x, this.mouse.y, 22, 0, Math.PI * 2);
      ctx.moveTo(this.mouse.x - 30, this.mouse.y);
      ctx.lineTo(this.mouse.x + 30, this.mouse.y);
      ctx.moveTo(this.mouse.x, this.mouse.y - 30);
      ctx.lineTo(this.mouse.x, this.mouse.y + 30);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  drawTexts() {
    for (const f of this.texts) {
      const a = clamp(f.life / f.max, 0, 1);
      this.ctx.globalAlpha = Math.min(1, a * 2);
      this.text(f.text, f.x, f.y, f.size, f.color, 'center');
    }
    this.ctx.globalAlpha = 1;
  }

  text(str: string, x: number, y: number, size: number, rgb: string, align: CanvasTextAlign = 'center', stroke = true, weight = 800) {
    const { ctx } = this;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    if (stroke) {
      ctx.lineWidth = Math.max(3, size / 6);
      ctx.strokeStyle = 'rgba(8,0,24,0.85)';
      ctx.lineJoin = 'round';
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = `rgb(${rgb})`;
    ctx.fillText(str, x, y);
  }

  // ───────────── واجهة اللعب (HUD) ─────────────
  chamfer(x: number, y: number, w: number, h: number, c: number): Path2D {
    const p = new Path2D();
    p.moveTo(x + c, y);
    p.lineTo(x + w - c, y);
    p.lineTo(x + w, y + c);
    p.lineTo(x + w, y + h - c);
    p.lineTo(x + w - c, y + h);
    p.lineTo(x + c, y + h);
    p.lineTo(x, y + h - c);
    p.lineTo(x, y + c);
    p.closePath();
    return p;
  }

  goldGrad(y: number, h: number) {
    const g = this.ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#fff2c0');
    g.addColorStop(0.5, '#c98a24');
    g.addColorStop(1, '#5a3508');
    return g;
  }

  frame(x: number, y: number, w: number, h: number, c: number, bw: number) {
    const { ctx } = this;
    ctx.fillStyle = this.goldGrad(y, h);
    ctx.fill(this.chamfer(x, y, w, h, c));
    const inner = this.chamfer(x + bw, y + bw, w - bw * 2, h - bw * 2, Math.max(1, c - bw * 0.6));
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(26,12,60,0.96)');
    g.addColorStop(1, 'rgba(10,4,28,0.96)');
    ctx.fillStyle = g;
    ctx.fill(inner);
    ctx.strokeStyle = `rgba(${this.accRgb},0.5)`;
    ctx.lineWidth = 1;
    ctx.stroke(this.chamfer(x + bw + 3, y + bw + 3, w - bw * 2 - 6, h - bw * 2 - 6, Math.max(1, c - bw - 2)));
  }

  fillBar(x: number, y: number, w: number, h: number, v: number, c1: string, c2: string, back = '#12002a') {
    const { ctx } = this;
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 3);
    ctx.fill();
    const fw = Math.max(0, (w - 4) * clamp(v, 0, 1));
    if (fw > 0) {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, fw, h - 4, (h - 4) / 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, Math.max(0, fw - 2), (h - 4) * 0.35, 3);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(214,166,73,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 3);
    ctx.stroke();
  }

  spacing(px: number) {
    (this.ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
  }

  drawHUD() {
    const { ctx, W, H } = this;
    const u = clamp(Math.min(W / 1400, H / 820), 0.6, 1.15);
    const world = WORLDS[this.world];

    // ── أعلى اليسار: الصحة والمانا
    const px = 20 * u;
    const py = 16 * u;
    const pw = 330 * u;
    const ph = 78 * u;
    this.frame(px, py, pw, ph, 14 * u, 3.5 * u);
    this.fillBar(px + 58 * u, py + 14 * u, pw - 80 * u, 22 * u, this.hp / 100, '#ff3b5c', '#ff9a6a', '#2a0a1a');
    this.fillBar(px + 58 * u, py + 44 * u, pw - 80 * u, 18 * u, this.mana / 100, '#2f7bff', '#5ee7ff', '#0a1a34');
    for (const [cy, ic] of [[py + 25 * u, '❤️'], [py + 53 * u, '🔷']] as [number, string][]) {
      ctx.fillStyle = '#12062e';
      ctx.strokeStyle = '#e0a83a';
      ctx.lineWidth = 2.5 * u;
      ctx.beginPath();
      ctx.arc(px + 30 * u, cy, 14 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = `${15 * u}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(ic, px + 30 * u, cy + 1);
    }
    ctx.textBaseline = 'alphabetic';

    // ── أعلى الوسط: العالم والمستوى والتقدّم
    this.spacing(4 * u);
    this.text(this.training ? 'TRAINING GROUNDS' : `WORLD ${this.world + 1} · ${world.name.toUpperCase()}`, W / 2, 28 * u, 14 * u, world.title.length ? this.hexToRgb(world.title) : '255,255,255', 'center', true, 700);
    this.spacing(3 * u);
    this.text(this.training ? 'FREE PRACTICE' : `LEVEL ${this.level} / 10`, W / 2, 62 * u, 30 * u, '255,255,255', 'center', true, 700);
    this.spacing(0);
    const bw0 = 360 * u;
    const alive = this.ghosts.filter((g) => !g.dead).length;
    const cfg = this.cfg.waves[this.wave - 1];
    const total = this.cfg.waves.length;
    const wp = cfg ? 1 - (this.toSpawn + alive) / Math.max(1, cfg.count) : 1;
    const prog = clamp((this.wave - 1 + clamp(wp, 0, 1)) / total, 0, 1);
    this.fillBar(W / 2 - bw0 / 2, 72 * u, bw0, 12 * u, prog, world.acc, '#ffffff', 'rgba(0,0,0,0.6)');
    const boss = this.ghosts.find((g) => g.kind === 'boss' && !g.dead);
    let yy = 100 * u;
    if (boss) {
      const bw = Math.min(W * 0.5, 560);
      this.spacing(3 * u);
      this.text(`👑 ${world.boss.toUpperCase()}`, W / 2, yy + 8 * u, 16 * u, C.gold, 'center');
      this.spacing(0);
      this.fillBar(W / 2 - bw / 2, yy + 16 * u, bw, 16 * u, boss.hp / boss.maxHp, '#7a2cff', boss.phase === 3 ? '#ff3b5c' : '#d27bff', 'rgba(0,0,0,0.6)');
      yy += 46 * u;
    }
    if (this.slowT > 0) this.text(`⏳ TIME WARP  ${Math.ceil(this.slowT)}s`, W / 2, yy + 10 * u, 18 * u, this.accRgb, 'center');

    // ── أعلى اليمين: النقاط
    this.spacing(4 * u);
    this.text('SCORE', W - 24, 28 * u, 14 * u, '189,168,238', 'right', true, 700);
    this.spacing(0);
    this.text(String(Math.round(this.score)).replace(/\B(?=(\d{3})+(?!\d))/g, ','), W - 24, 66 * u, 38 * u, C.gold, 'right');
    if (this.combo > 1) this.text(`COMBO ×${this.combo}`, W - 24, 94 * u, 20 * u, C.fire2, 'right');

    // ── بانر
    if (this.banner.t > 0) {
      const a = clamp(Math.min(this.banner.t, 2.6 - this.banner.t) * 3, 0, 1);
      ctx.globalAlpha = a;
      this.spacing(6 * u);
      this.text(this.banner.text, W / 2, H * 0.3, 54 * u, C.gold, 'center');
      this.spacing(3 * u);
      this.text(this.banner.sub, W / 2, H * 0.3 + 40 * u, 22 * u, '230,220,255', 'center', true, 700);
      this.spacing(0);
      ctx.globalAlpha = 1;
      if (!this.link) this.text('Mouse to aim · keys 1–9 to cast · Space for shield', W / 2, H * 0.3 + 74 * u, 15 * u, '200,190,255', 'center', true, 600);
    }
    if (this.link && this.noHandT > 2.5) this.text('✋ Raise your hand to channel your power', W / 2, H * 0.62, 24 * u, '255,255,255', 'center');

    // ── شريط التعاويذ (ألواح منحوتة)
    const list = SPELLS.filter((sp) => sp.world === 0 || this.unlocked.has(sp.id));
    const n = list.length;
    const gap = 10 * u;
    const sw = Math.min(86 * u, (W * 0.95 - gap * (n - 1)) / n);
    const sh = (sw * 100) / 86;
    const total2 = n * sw + (n - 1) * gap;
    const sy = H - sh - 14 * u;
    let sx = W / 2 - total2 / 2;
    // شحنة النيازك
    const mw = Math.min(420 * u, total2);
    const my = sy - 30 * u;
    const full = this.special >= 100;
    this.spacing(3 * u);
    this.text(full ? '☄️ METEOR READY — DRAW A CIRCLE' : '☄️ METEOR CHARGE', W / 2, my - 4 * u, 11 * u, full ? C.fire2 : '255,179,106', 'center', true, 700);
    this.spacing(0);
    this.fillBar(W / 2 - mw / 2, my, mw, 13 * u, this.special / 100, '#ff8a00', full ? '#fff3a0' : '#ffd24a');
    for (const sp of list) {
      const recent = sp.id === 'shield' ? (this.shields.length ? 0 : 9) : this.t - (this.castAt[sp.id] ?? -9);
      const ready = sp.id === 'meteor' ? full : sp.id === 'shield' ? this.mana > 5 : this.mana >= sp.cost;
      this.drawSlot(sp, sx, sy, sw, sh, ready, recent < 0.5);
      sx += sw + gap;
    }
  }

  hexToRgb(h: string) {
    const v = parseInt(h.slice(1), 16);
    return `${(v >> 16) & 255},${(v >> 8) & 255},${v & 255}`;
  }

  drawSlot(sp: SpellInfo, x: number, y: number, w: number, h: number, ready: boolean, active: boolean) {
    const { ctx } = this;
    const k = w / 86;
    const P = (px: number, py: number) => [x + px * k, y + py * k] as const;
    const shape = (ins: number) => {
      const p = new Path2D();
      const pts: [number, number][] = [[10 + ins, 6 + ins], [76 - ins, 6 + ins], [84 - ins, 16 + ins], [84 - ins, 74 - ins * 0.4], [66 - ins * 0.5, 96 - ins], [20 + ins * 0.5, 96 - ins], [2 + ins, 74 - ins * 0.4], [2 + ins, 16 + ins]];
      pts.forEach(([a, b], i) => {
        const [qx, qy] = P(a, b);
        if (i === 0) p.moveTo(qx, qy);
        else p.lineTo(qx, qy);
      });
      p.closePath();
      return p;
    };
    ctx.save();
    if (active) {
      ctx.shadowColor = 'rgba(255,225,130,0.95)';
      ctx.shadowBlur = 18 * k;
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 6 * k;
      ctx.shadowOffsetY = 3 * k;
    }
    ctx.fillStyle = this.goldGrad(y, h);
    ctx.fill(shape(0));
    ctx.restore();
    // وجه الحجر
    const wd = WORLDS[this.world];
    const face = ctx.createLinearGradient(0, y, 0, y + h);
    face.addColorStop(0, wd.hi);
    face.addColorStop(1, wd.lo);
    ctx.fillStyle = face;
    ctx.fill(shape(3.5));
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill(shape(3.5));
    ctx.strokeStyle = 'rgba(255,214,120,0.4)';
    ctx.lineWidth = Math.max(1, k);
    ctx.stroke(shape(7));
    // دائرة الأيقونة
    const [cx, cy] = P(43, 48);
    const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26 * k);
    rg.addColorStop(0, `rgba(${wd.accRgb},0.55)`);
    rg.addColorStop(1, 'rgba(8,2,24,0.95)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = active ? '#fff' : '#e0a83a';
    ctx.lineWidth = 2.5 * k;
    ctx.stroke();
    // مسامير
    for (const [a, b] of [[10, 12], [76, 12], [7, 70], [79, 70]]) {
      const [qx, qy] = P(a, b);
      ctx.fillStyle = '#ffe9a0';
      ctx.strokeStyle = '#5a3508';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(qx, qy, 2.6 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // الأيقونة
    ctx.globalAlpha = ready ? 1 : 0.4;
    ctx.font = `${30 * k}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(sp.icon, cx, cy + 1);
    ctx.globalAlpha = 1;
    // جوهرة المفتاح
    const [gx, gy] = P(43, 6);
    ctx.fillStyle = active ? '#ffe9a0' : wd.acc;
    ctx.strokeStyle = '#ffe9a0';
    ctx.lineWidth = 1.8 * k;
    ctx.beginPath();
    ctx.moveTo(gx, gy - 10 * k);
    ctx.lineTo(gx + 10 * k, gy);
    ctx.lineTo(gx, gy + 10 * k);
    ctx.lineTo(gx - 10 * k, gy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.font = `700 ${11 * k}px ${FONT}`;
    ctx.fillStyle = '#10002a';
    ctx.fillText(sp.key, gx, gy + 1);
    // كلفة المانا
    const [bx, by] = P(43, 84);
    if (sp.cost === 0) {
      ctx.font = `700 ${8 * k}px ${FONT}`;
      ctx.fillStyle = '#ffe9a0';
      ctx.fillText(sp.id === 'meteor' ? 'ULT' : 'FREE', bx, by);
    } else {
      const pips = Math.min(4, Math.ceil(sp.cost / 9));
      for (let i = 0; i < pips; i++) {
        const dx = (i - (pips - 1) / 2) * 9 * k;
        ctx.fillStyle = ready ? '#5ee7ff' : '#6a7a9a';
        ctx.shadowColor = ready ? '#5ee7ff' : 'transparent';
        ctx.shadowBlur = 5 * k;
        ctx.save();
        ctx.translate(bx + dx, by);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3 * k, -3 * k, 6 * k, 6 * k);
        ctx.restore();
        ctx.shadowBlur = 0;
      }
    }
    ctx.textBaseline = 'alphabetic';
  }
}
