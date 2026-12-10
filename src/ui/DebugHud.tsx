import { useEffect, useState } from 'react';
import type { CvStats } from '../cv/motion';

// لوحة قياس للمطوّرين فقط: تظهر بإضافة ?debug إلى العنوان أو بالضغط على F3.
// (تستخدم لقياس زمن الاستجابة الحقيقي في تقرير المشروع — لا تظهر للاعبين.)
export default function DebugHud({ get }: { get: () => CvStats | null }) {
  const [on, setOn] = useState(() => new URLSearchParams(location.search).has('debug'));
  const [s, setS] = useState<CvStats | null>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'F3' && (e.preventDefault(), setOn((v) => !v));
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setS(get() ? { ...get()! } : null), 250);
    return () => clearInterval(id);
  }, [on, get]);
  if (!on) return null;
  return (
    <pre className="pointer-events-none absolute bottom-14 left-2 z-40 rounded bg-black/70 p-2 text-[11px] leading-tight text-lime-300" style={{ fontFamily: 'monospace' }}>
      {s ? `fps    ${s.fps.toFixed(0)}\ndetect ${s.detectMs.toFixed(1)} ms\nhands  ${s.hands}\npose   ${s.pose}` : 'no camera (mouse mode)'}
    </pre>
  );
}
