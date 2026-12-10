import { useEffect, useRef, useState } from 'react';
import { Game, type Phase, type Stats } from './game/Game';
import { audio } from './game/audio';
import { MotionLink } from './cv/motion';
import { WORLDS, loadProgress, saveProgress, nextLevel, type Progress } from './game/worlds';
import { SPELL_BY_ID } from './game/spells';
import TitleScreen, { type TitleAction } from './TitleScreen';
import WorldSelect from './ui/WorldSelect';
import HowToPlay from './ui/HowToPlay';
import { Btn, Stars, theme } from './ui/common';
import DebugHud from './ui/DebugHud';

const LOAD_TIPS = [
  'Freeze a ghost, then burn it or strike it with lightning for bonus damage.',
  'The shield drains mana — raise it only when you need it.',
  'Fill the meteor charge, then draw a circle with your finger to wipe the arena.',
  'Every boss changes tactics between phases. Keep moving.',
  'Difficulty adapts to how well you play.',
];
const emptyStats: Stats = { score: 0, wave: 0, kills: 0, maxCombo: 0, time: 0, world: 0, level: 1, stars: 0, hp: 100, training: false };
type Screen = 'title' | 'worlds' | 'how';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const linked = useRef(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [screen, setScreen] = useState<Screen>('title');
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [reward, setReward] = useState<string | null>(null);
  const [lastW, setLastW] = useState(0);
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');
  const [tip, setTip] = useState(0);
  const progRef = useRef(progress);
  progRef.current = progress;
  const handled = useRef(false);
  const [muted, setMuted] = useState(audio.muted);

  useEffect(() => {
    const g = new Game(canvasRef.current!);
    g.onLinkLost = () => {
      linked.current = false;
      setScreen('title');
      setError('The camera was disconnected. Reconnect it and press Start Game again, or use Training Grounds.');
    };
    g.onPhase = (p, s) => {
      setPhase(p);
      setStats(s);
    };
    gameRef.current = g;
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (g.phase === 'playing') g.quit();
        else setScreen((s) => (s === 'title' ? s : s === 'how' ? 'worlds' : 'title'));
      }
    };
    const unlock = () => audio.unlock();
    const mk = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') {
        audio.setMuted(!audio.muted);
        setMuted(audio.muted);
      }
    };
    window.addEventListener('keydown', esc);
    window.addEventListener('keydown', mk);
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('keydown', esc);
      window.removeEventListener('keydown', mk);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      g.destroy();
    };
  }, []);

  useEffect(() => {
    if (!loading) return;
    const id = setInterval(() => setTip((t) => (t + 1) % LOAD_TIPS.length), 2800);
    return () => clearInterval(id);
  }, [loading]);

  // حفظ النتيجة عند انتهاء المستوى
  useEffect(() => {
    if (phase === 'playing') {
      handled.current = false;
      setReward(null);
      return;
    }
    if (handled.current || stats.training || (phase !== 'victory' && phase !== 'over')) return;
    handled.current = true;
    if (phase === 'victory') {
      const p = structuredClone(progRef.current) as Progress;
      p.stars[stats.world][stats.level - 1] = Math.max(p.stars[stats.world][stats.level - 1], stats.stars || 1);
      if (stats.level === 10) {
        const id = WORLDS[stats.world].reward;
        if (!p.spells.includes(id)) {
          p.spells.push(id);
          setReward(id);
          audio.play('unlock');
        }
      }
      saveProgress(p);
      setProgress(p);
    }
  }, [phase, stats]);

  const ensureCamera = async () => {
    const g = gameRef.current!;
    if (linked.current && g.hasCamera) return true;
    try {
      setLoading('Gathering your magic…');
      const link = await MotionLink.connect(setLoading);
      g.setInput(link);
      linked.current = true;
      setLoading('');
      return true;
    } catch (e) {
      setLoading('');
      setError((e instanceof Error ? e.message : String(e)) + ' You can still play with the mouse in Training Grounds.');
      return false;
    }
  };

  const play = (w: number, l: number) => {
    setLastW(w);
    gameRef.current!.startLevel(w, l, progRef.current.spells);
  };

  const onTitle = async (a: TitleAction) => {
    setError('');
    const g = gameRef.current!;
    if (a === 'train') {
      g.setInput(null);
      linked.current = false;
      g.startLevel(0, 6, [], true);
    } else if (a === 'how') setScreen('how');
    else if (a === 'worlds' || a === 'start') {
      if (!(await ensureCamera())) return;
      if (a === 'start' && !progRef.current.seenHow) setScreen('how');
      else {
        setLastW(nextLevel(progRef.current).w);
        setScreen('worlds');
      }
    }
  };

  const ready = () => {
    const p = { ...progRef.current, seenHow: true };
    saveProgress(p);
    setProgress(p);
    setLastW(nextLevel(p).w);
    if (linked.current) setScreen('worlds');
    else void onTitle('worlds');
  };

  const backToMenu = () => {
    gameRef.current?.quit();
    setScreen(stats.training || !linked.current ? 'title' : 'worlds');
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const sw = WORLDS[stats.world] ?? WORLDS[0];
  const nxt = stats.level < 10 ? { w: stats.world, l: stats.level + 1 } : null;
  const rw = reward ? SPELL_BY_ID[reward] : null;

  return (
    <div dir="ltr" className="fixed inset-0 overflow-hidden bg-black text-white" style={{ fontFamily: 'Cairo, sans-serif' }}>
      <canvas ref={canvasRef} className="absolute inset-0 block" />
      <DebugHud get={() => gameRef.current?.link?.stats ?? null} />

      <button
        onClick={() => { audio.unlock(); audio.setMuted(!audio.muted); setMuted(audio.muted); }}
        className="absolute bottom-3 right-3 z-30 rounded border border-[#d6a649]/60 bg-black/50 px-2.5 py-1 text-sm text-[#f6e8c0] hover:bg-black/70"
        title="Sound (M)"
      >
        {muted ? '🔇' : '🔊'}
      </button>

      {phase === 'playing' && (
        <button onClick={() => gameRef.current?.quit()} className="absolute bottom-3 left-3 z-10 rounded border border-[#d6a649]/60 bg-black/50 px-3 py-1 text-xs tracking-widest text-[#f6e8c0] hover:bg-black/70" style={{ fontFamily: 'Cinzel, serif' }}>
          ✕ EXIT
        </button>
      )}

      {phase === 'idle' && !loading && screen === 'title' && <TitleScreen onAction={onTitle} error={error} />}
      {phase === 'idle' && !loading && screen === 'worlds' && <WorldSelect p={progress} startW={lastW} onBack={() => setScreen('title')} onPlay={play} />}
      {phase === 'idle' && !loading && screen === 'how' && <HowToPlay unlocked={progress.spells} world={lastW + 1} onBack={() => setScreen(linked.current ? 'worlds' : 'title')} onReady={ready} />}

      {loading && (
        <div className="ow absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#07020f]/92 px-6 text-center">
          <div className="relative h-20 w-20">
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-[#d6a649]/30 border-t-[#ffd36a]" />
            <div className="absolute inset-3 animate-spin rounded-full border-4 border-white/10 border-b-[#ffd36a] [animation-direction:reverse]" />
            <div className="absolute inset-0 flex items-center justify-center text-2xl">🔮</div>
          </div>
          <div className="text-lg font-bold tracking-widest text-[#f6e8c0]">{loading}</div>
          <div className="max-w-sm text-sm text-[#ffd36a]/80" style={{ fontFamily: 'Gelasio, Georgia, serif' }}>✦ {LOAD_TIPS[tip]}</div>
        </div>
      )}

      {(phase === 'over' || phase === 'victory') && (
        <div className="ow absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-black/60 p-4" style={theme(sw)}>
          <div className="opanel w-full max-w-md p-6 text-center" style={{ borderColor: phase === 'victory' ? '#ffd36a' : '#c04050' }}>
            <div className="text-5xl">{phase === 'victory' ? '👑' : '💀'}</div>
            <h2 className="otitle mt-1" style={{ fontSize: 30 }}>{phase === 'victory' ? (stats.level === 10 ? 'WORLD CLEARED' : 'LEVEL CLEARED') : 'DEFEATED'}</h2>
            <div className="text-xs tracking-[.3em] text-white/60">{stats.training ? 'TRAINING GROUNDS' : `${sw.name.toUpperCase()} · ${stats.level === 10 ? 'BOSS' : 'LEVEL ' + stats.level}`}</div>
            {phase === 'victory' && !stats.training && <div className="mt-2"><Stars n={stats.stars} size={30} /></div>}
            {rw && (
              <div className="mt-3 rounded border border-[#ffd36a]/70 bg-[#ffd36a]/10 p-2 text-sm" style={{ fontFamily: 'Gelasio, Georgia, serif' }}>
                <b style={{ color: '#ffd36a' }}>NEW POWER UNLOCKED</b>
                <div className="text-xl">{rw.icon} {rw.name}</div>
                <div className="text-xs text-white/70">{rw.gesture}</div>
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {[['Score', stats.score], ['Ghosts defeated', stats.kills], ['Best combo', `×${stats.maxCombo}`], ['Time', fmtTime(stats.time)]].map(([k, v]) => (
                <div key={k as string} className="rounded bg-white/5 p-2">
                  <div className="text-[11px] tracking-wider text-white/60">{k}</div>
                  <div className="text-xl font-bold text-[#ffd36a]">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-col items-center gap-2">
              {phase === 'victory' && nxt && !stats.training && <Btn i={0} sel onClick={() => play(nxt.w, nxt.l)}>Next Level</Btn>}
              <Btn i={1} sel={!(phase === 'victory' && nxt && !stats.training)} onClick={() => (stats.training ? gameRef.current?.start() : play(stats.world, stats.level))}>{phase === 'victory' ? 'Replay' : 'Retry'}</Btn>
              <Btn i={2} onClick={backToMenu}>{stats.training ? 'Main Menu' : 'World Map'}</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
