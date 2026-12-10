// خط الرؤية داخل المتصفح:  كاميرا ← MediaPipe (21 نقطة) ← تصنيف الوضع ← محرك الحركات ← حالة تقرؤها اللعبة.
// كل المعالجة على جهاز اللاعب، ولا يُرسَل أي فيديو إلى أي خادم.
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { GestureEngine, type CvEvent } from './engine';
import { loadModel, makeHand, recognize, type Hand, type Model } from './pose';
import type { Pt } from './features';

const REF_W = 1280; // نحوّل كل النقاط إلى إطار عرضه 1280 ليكون التعامل ثابتاً مهما كانت الكاميرا
const BASE = new URL(import.meta.env.BASE_URL, document.baseURI).href;
const MODELS = [`${BASE}models/hand_landmarker.task`, 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'];

export interface Packet {
  w: number;
  h: number;
  hands: Hand[];
  shields: { x: number; y: number; r: number }[];
  trails: [number, number, number][][];
  events: CvEvent[];
}
export interface CvStats { fps: number; detectMs: number; hands: number; pose: string }

export class MotionLink {
  refW = REF_W;
  refH: number;
  onClose: () => void = () => {};
  stats: CvStats = { fps: 0, detectMs: 0, hands: 0, pose: '-' };
  private engine: GestureEngine;
  private pending: Packet | null = null;
  private alive = true;
  private lastTs = 0;
  private lastTime = -1;
  private last = 0;

  private constructor(private video: HTMLVideoElement, private lm: HandLandmarker, private pose: Model | null) {
    this.refH = Math.round((REF_W * video.videoHeight) / video.videoWidth);
    this.engine = new GestureEngine(REF_W, this.refH);
    (video.srcObject as MediaStream).getVideoTracks()[0].onended = () => this.close(true); // الكاميرا فُصلت
    this.loop();
  }

  static async connect(status: (msg: string) => void = () => {}) {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('The camera needs a secure (https) page and a modern browser.');

    status('Waiting for camera permission…');
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720, facingMode: 'user' }, audio: false }).catch((e: DOMException) => {
      throw new Error(e.name === 'NotFoundError' ? 'No camera was found on this device.' : 'Camera access was blocked. Allow the camera for this site and try again.');
    });
    const video = document.createElement('video'); // يبقى خارج الشاشة (display:none يوقف الفيديو في بعض المتصفحات)
    video.style.cssText = 'position:fixed;left:-9999px;width:2px;height:2px';
    video.muted = video.playsInline = true;
    video.srcObject = stream;
    document.body.appendChild(video);
    await video.play();

    try {
      status('Loading hand tracking…');
      const lm = await createLandmarker();
      return new MotionLink(video, lm, await loadModel(`${BASE}models/pose_model.json`));
    } catch (e) {
      stream.getTracks().forEach((t) => t.stop());
      video.remove();
      throw e;
    }
  }

  private loop() {
    if (!this.alive) return;
    if (!document.hidden && this.video.currentTime !== this.lastTime) {
      this.lastTime = this.video.currentTime;
      this.process();
    }
    // مع كل إطار جديد من الكاميرا (وإلا مع كل رسم للشاشة)
    if ('requestVideoFrameCallback' in this.video) this.video.requestVideoFrameCallback(() => this.loop());
    else requestAnimationFrame(() => this.loop());
  }

  private process() {
    const t0 = performance.now();
    this.lastTs = Math.max(t0, this.lastTs + 1); // MediaPipe يشترط وقتاً متزايداً
    const found = this.lm.detectForVideo(this.video, this.lastTs).landmarks;
    const t1 = performance.now();

    // مرآة أفقية (1 - x) + تحويل من 0..1 إلى الإطار المرجعي
    const hands = found.map((l) => {
      const pts = l.map((p) => [(1 - p.x) * REF_W, p.y * this.refH] as Pt);
      return makeHand(pts, recognize(pts, this.pose));
    });
    const events = this.engine.update(hands, t1);

    const old = this.pending?.events ?? []; // لا نضيّع أحداثاً لم تقرأها اللعبة بعد
    this.pending = {
      w: REF_W, h: this.refH, hands,
      shields: this.engine.shields,
      trails: this.engine.trails().map((t) => t.map(([x, y, time]) => [x, y, t1 - time])),
      events: old.concat(events),
    };

    const s = this.stats; // أرقام للمطوّر فقط (?debug)
    if (t0 > this.last) s.fps += (1000 / (t0 - this.last) - s.fps) * 0.1;
    this.last = t0;
    s.detectMs += (t1 - t0 - s.detectMs) * 0.1;
    s.hands = hands.length;
    s.pose = hands[0] ? `${hands[0].pose} → ${hands[0].stable}` : '-';
  }

  /** آخر حالة وصلت منذ الاستدعاء السابق (أو null) */
  poll() {
    const p = this.pending;
    this.pending = null;
    return p;
  }
  reset() {
    this.engine.reset();
  }

  close(lost = false) {
    if (!this.alive) return;
    this.alive = false;
    (this.video.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
    this.video.remove();
    this.lm.close();
    if (lost) this.onClose(); // انقطعت الكاميرا (وليس إغلاقاً مقصوداً)
  }
}

/** تحميل MediaPipe: ملفات WASM من موقعنا + نموذج اليد (نسخة محلية أولاً ثم Google) */
async function createLandmarker() {
  const wasm = await FilesetResolver.forVisionTasks(`${BASE}mediapipe/wasm`);
  let model: Uint8Array | null = null;
  for (const url of MODELS) {
    const buf = await fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null), () => null);
    if (buf && buf.byteLength > 1e6) {
      model = new Uint8Array(buf);
      break;
    }
  }
  if (!model) throw new Error('Could not download the hand-tracking model. Check your internet connection and try again.');
  const make = (delegate: 'GPU' | 'CPU') =>
    HandLandmarker.createFromOptions(wasm, { baseOptions: { modelAssetBuffer: model!, delegate }, runningMode: 'VIDEO', numHands: 2 });
  return make('GPU').catch(() => make('CPU')); // بطاقة الرسوم أسرع، والمعالج احتياط
}
