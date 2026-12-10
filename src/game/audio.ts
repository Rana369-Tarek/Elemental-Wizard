// مؤثرات صوتية مولَّدة بالكامل بـ WebAudio (لا ملفات صوت خارجية)
type Name =
  | 'fire' | 'lightning' | 'ice' | 'meteor' | 'blackhole' | 'heal' | 'arrows' | 'timewarp' | 'gust' | 'tornado' | 'quake'
  | 'shield' | 'block' | 'hit' | 'hurt' | 'kill' | 'boss' | 'bossdie' | 'wave' | 'bossalert' | 'win' | 'lose' | 'error'
  | 'click' | 'hover' | 'unlock' | 'combo';

class Audio_ {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxG!: GainNode;
  private musG!: GainNode;
  private noiseBuf: AudioBuffer | null = null;
  private musNodes: { stop: () => void } | null = null;
  private lastAt: Record<string, number> = {};
  muted = false;
  private musicOn = false;
  private musicWorld = 0;

  constructor() {
    try {
      this.muted = localStorage.getItem('ew-muted') === '1';
    } catch { /* ignore */ }
  }

  /** يجب استدعاؤها بعد تفاعل المستخدم */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      this.sfxG = this.ctx.createGain();
      this.sfxG.gain.value = 0.9;
      this.sfxG.connect(this.master);
      this.musG = this.ctx.createGain();
      this.musG.gain.value = 0.16;
      this.musG.connect(this.master);
      const n = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.musicOn && !this.musNodes) this.startMusic();
  }

  setMuted(m: boolean) {
    this.muted = m;
    try {
      localStorage.setItem('ew-muted', m ? '1' : '0');
    } catch { /* ignore */ }
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  // ───────── لبنات الصوت ─────────
  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0, attack = 0.005) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxG);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, vol: number, f0: number, f1: number, q = 1, type: BiquadFilterType = 'bandpass', delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfxG);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  // ───────── المؤثرات ─────────
  play(name: Name) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = performance.now();
    const gap = name === 'hit' ? 60 : name === 'hover' ? 80 : 25;
    if (now - (this.lastAt[name] ?? 0) < gap) return;
    this.lastAt[name] = now;
    switch (name) {
      case 'fire':
        this.noise(0.5, 0.5, 1800, 300, 0.8);
        this.tone('sawtooth', 220, 70, 0.4, 0.22);
        this.tone('sine', 90, 40, 0.3, 0.4);
        break;
      case 'lightning':
        this.noise(0.28, 0.55, 5000, 800, 0.6, 'highpass');
        this.tone('sawtooth', 1800, 200, 0.18, 0.18);
        this.tone('square', 90, 60, 0.2, 0.15, 0.03);
        break;
      case 'ice':
        [1320, 1760, 2093, 2637].forEach((f, i) => this.tone('triangle', f, f * 0.98, 0.9, 0.12, i * 0.05));
        this.noise(0.7, 0.2, 7000, 2500, 2, 'highpass');
        break;
      case 'meteor':
        this.tone('sine', 60, 25, 1.2, 0.6);
        this.noise(1.2, 0.5, 600, 80, 0.7, 'lowpass');
        this.tone('sawtooth', 400, 60, 0.9, 0.12, 0.1);
        break;
      case 'blackhole':
        this.tone('sine', 700, 60, 1.1, 0.3);
        this.tone('sine', 350, 40, 1.4, 0.3, 0.1);
        this.noise(1.2, 0.18, 1200, 120, 2);
        break;
      case 'heal':
        [523, 659, 784, 1047].forEach((f, i) => this.tone('sine', f, f, 0.5, 0.18, i * 0.08, 0.02));
        break;
      case 'arrows':
        for (let i = 0; i < 5; i++) {
          this.noise(0.18, 0.28, 3000, 900, 1.2, 'bandpass', i * 0.04);
          this.tone('triangle', 900 + i * 60, 400, 0.12, 0.1, i * 0.04);
        }
        break;
      case 'timewarp':
        this.tone('sine', 900, 120, 1.2, 0.3);
        this.tone('sine', 120, 900, 1.2, 0.18, 0.15);
        this.tone('triangle', 440, 220, 1.0, 0.12);
        break;
      case 'gust':
        this.noise(0.7, 0.55, 300, 2400, 0.9);
        break;
      case 'tornado':
        this.noise(1.4, 0.55, 200, 1200, 1.2);
        this.tone('sawtooth', 70, 130, 1.3, 0.14);
        break;
      case 'quake':
        this.tone('sine', 70, 28, 0.9, 0.7);
        this.noise(0.9, 0.55, 300, 60, 0.7, 'lowpass');
        this.tone('square', 55, 30, 0.5, 0.2);
        break;
      case 'shield':
        this.tone('sine', 300, 900, 0.35, 0.28);
        this.tone('triangle', 600, 1200, 0.45, 0.12, 0.05);
        break;
      case 'block':
        this.tone('triangle', 900, 500, 0.15, 0.25);
        this.noise(0.1, 0.2, 2500, 1500, 3);
        break;
      case 'hit':
        this.noise(0.08, 0.22, 1800, 700, 1.5);
        this.tone('square', 260, 120, 0.07, 0.08);
        break;
      case 'hurt':
        this.tone('sawtooth', 180, 50, 0.4, 0.4);
        this.noise(0.3, 0.45, 900, 120, 0.8, 'lowpass');
        break;
      case 'kill':
        this.noise(0.35, 0.3, 2400, 200, 1);
        this.tone('sine', 700, 180, 0.3, 0.2);
        this.tone('triangle', 1100, 600, 0.12, 0.1);
        break;
      case 'combo':
        this.tone('triangle', 880, 1320, 0.15, 0.14);
        break;
      case 'boss':
      case 'bossalert':
        this.tone('sawtooth', 110, 55, 1.2, 0.35);
        this.tone('sawtooth', 116, 58, 1.2, 0.3);
        this.tone('square', 220, 110, 1.0, 0.1, 0.3);
        break;
      case 'bossdie':
        this.tone('sine', 90, 20, 2.2, 0.7);
        this.noise(2.2, 0.55, 2000, 60, 0.7);
        [392, 523, 659, 784].forEach((f, i) => this.tone('triangle', f, f, 1.0, 0.16, 1.2 + i * 0.12));
        break;
      case 'wave':
        this.tone('triangle', 330, 330, 0.2, 0.18);
        this.tone('triangle', 495, 495, 0.35, 0.18, 0.12);
        break;
      case 'win':
        [523, 659, 784, 1047, 1319].forEach((f, i) => {
          this.tone('triangle', f, f, 0.6, 0.2, i * 0.14);
          this.tone('sine', f / 2, f / 2, 0.6, 0.12, i * 0.14);
        });
        break;
      case 'lose':
        [392, 349, 311, 262].forEach((f, i) => this.tone('sawtooth', f, f * 0.97, 0.7, 0.15, i * 0.22));
        this.tone('sine', 65, 40, 1.4, 0.4, 0.2);
        break;
      case 'error':
        this.tone('square', 180, 150, 0.15, 0.1);
        break;
      case 'click':
        this.tone('triangle', 520, 780, 0.09, 0.2);
        this.noise(0.05, 0.1, 3000, 2000, 2);
        break;
      case 'hover':
        this.tone('sine', 660, 700, 0.05, 0.06);
        break;
      case 'unlock':
        [659, 784, 988, 1319, 1568].forEach((f, i) => this.tone('sine', f, f, 0.7, 0.18, i * 0.1));
        this.noise(0.8, 0.12, 6000, 3000, 2, 'highpass', 0.4);
        break;
    }
  }

  // ───────── موسيقى خلفية هادئة (طبقات pad) ─────────
  private startMusic() {
    if (!this.ctx) return;
    this.stopMusicNodes();
    const c = this.ctx;
    const roots = [110, 123.47, 130.81, 98, 87.31]; // لكل عالم جذر مختلف
    const r = roots[this.musicWorld % 5];
    const minor = [1, 1.2, 1.5, 1.8];
    const oscs: OscillatorNode[] = [];
    const lfo = c.createOscillator();
    const lfoG = c.createGain();
    lfo.frequency.value = 0.12;
    lfoG.gain.value = 0.05;
    const mg = c.createGain();
    mg.gain.value = 0.5;
    lfo.connect(lfoG).connect(mg.gain);
    mg.connect(this.musG);
    minor.forEach((m, i) => {
      for (const det of [-5, 5]) {
        const o = c.createOscillator();
        o.type = i % 2 ? 'sine' : 'triangle';
        o.frequency.value = r * m * (i > 1 ? 2 : 1);
        o.detune.value = det;
        const g = c.createGain();
        g.gain.value = 0.12;
        o.connect(g).connect(mg);
        o.start();
        oscs.push(o);
      }
    });
    lfo.start();
    // نبضة قلب بطيئة
    const beat = window.setInterval(() => {
      if (!this.ctx || this.muted) return;
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.setValueAtTime(r, t);
      o.frequency.exponentialRampToValueAtTime(r / 2.5, t + 0.35);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(g).connect(this.musG);
      o.start(t);
      o.stop(t + 0.45);
    }, 2000);
    this.musNodes = {
      stop: () => {
        clearInterval(beat);
        oscs.forEach((o) => { try { o.stop(); } catch { /* ignore */ } });
        try { lfo.stop(); } catch { /* ignore */ }
        mg.disconnect();
      },
    };
  }
  private stopMusicNodes() {
    this.musNodes?.stop();
    this.musNodes = null;
  }
  music(on: boolean, world = 0) {
    this.musicOn = on;
    this.musicWorld = world;
    if (!this.ctx) return;
    if (on) this.startMusic();
    else this.stopMusicNodes();
  }
}

export const audio = new Audio_();
export type SfxName = Name;
