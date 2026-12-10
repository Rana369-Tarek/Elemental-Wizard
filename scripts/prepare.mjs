// يجهّز ملفات MediaPipe لتُستضاف مع اللعبة (لا اعتماد على أي CDN):
//   1) ملفا WASM من node_modules   2) نموذج اليد الرسمي من Google (~7.5MB)
// إن تعذّر تحميل النموذج لا يتوقف البناء: اللعبة تحمّله وقت التشغيل من Google.
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('public/mediapipe/wasm', { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) copyFileSync(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `public/mediapipe/wasm/${f}`);

const model = 'public/models/hand_landmarker.task';
if (!existsSync(model)) {
  try {
    const r = await fetch('https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task');
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    mkdirSync('public/models', { recursive: true });
    writeFileSync(model, Buffer.from(await r.arrayBuffer()));
    console.log('[prepare] hand model downloaded');
  } catch (e) {
    console.warn(`[prepare] model download skipped (${e.message}) - it will load from Google at runtime`);
  }
}
