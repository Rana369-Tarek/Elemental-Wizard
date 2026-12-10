import { useId } from 'react';

export type HandPose = 'open' | 'fist' | 'victory' | 'point' | 'pinch' | 'thumb' | 'horns' | 'shaka';
type P = [number, number];

const BASE: P[] = [[100, 250], [65, 225], [38, 190], [22, 158], [10, 130], [68, 150], [60, 105], [55, 72], [52, 40], [98, 140], [98, 92], [98, 56], [98, 22], [128, 148], [136, 105], [140, 74], [142, 46], [153, 165], [167, 130], [176, 106], [183, 84]];
const BONES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
const FINGERS: Record<string, number[]> = { index: [5, 6, 7, 8], middle: [9, 10, 11, 12], ring: [13, 14, 15, 16], pinky: [17, 18, 19, 20] };

/** يبني 21 نقطة ليد بوضعية معيّنة */
export function landmarks(pose: HandPose): P[] {
  const L = BASE.map((p) => [...p] as P);
  const ext: Record<string, boolean> = {
    open: { index: true, middle: true, ring: true, pinky: true },
    fist: {},
    victory: { index: true, middle: true },
    point: { index: true },
    pinch: { middle: true, ring: true, pinky: true },
    thumb: {},
    horns: { index: true, pinky: true },
    shaka: { pinky: true },
  }[pose] as Record<string, boolean>;
  for (const [name, ids] of Object.entries(FINGERS)) {
    if (ext[name]) continue;
    const [m, pp, dd, tt] = ids;
    L[pp] = [L[m][0], L[m][1] - 26];
    L[dd] = [L[m][0] + 2, L[m][1] - 8];
    L[tt] = [L[m][0] + 2, L[m][1] + 14];
  }
  if (pose !== 'open' && pose !== 'point' && pose !== 'victory' && pose !== 'horns' && pose !== 'pinch') {
    // الإبهام
    if (pose === 'thumb') {
      L[2] = [60, 205]; L[3] = [48, 170]; L[4] = [44, 132];
    } else if (pose === 'shaka') {
      L[2] = [50, 215]; L[3] = [22, 205]; L[4] = [-6, 194];
    } else {
      L[2] = [72, 208]; L[3] = [88, 188]; L[4] = [104, 174];
    }
  } else if (pose === 'victory' || pose === 'point' || pose === 'horns') {
    L[2] = [72, 208]; L[3] = [88, 190]; L[4] = [104, 176];
  } else if (pose === 'pinch') {
    L[6] = [64, 112]; L[7] = [70, 88]; L[8] = [76, 84];
    L[2] = [50, 205]; L[3] = [62, 160]; L[4] = [74, 94];
  }
  return L;
}

export default function HandSvg({
  pose = 'open',
  color = '#5ff0d0',
  width = 150,
  flip = false,
  rings = true,
  circle = false,
}: {
  pose?: HandPose;
  color?: string;
  width?: number;
  flip?: boolean;
  rings?: boolean;
  circle?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const L = landmarks(pose);
  const tips = [4, 8, 12, 16, 20];
  const pts = (a: number[]) => a.map((i) => L[i].join(',')).join(' ');
  return (
    <svg viewBox="-60 -50 320 410" width={width} style={{ transform: flip ? 'scaleX(-1)' : undefined, overflow: 'visible' }} aria-hidden>
      <defs>
        <filter id={`f${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <radialGradient id={`g${id}`}>
          <stop offset="0" stopColor={color} stopOpacity=".45" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      {circle && (
        <>
          <circle cx="100" cy="170" r="160" fill={`url(#g${id})`} />
          <g transform="translate(100,175)" fill="none" stroke={color}>
            <circle r="122" strokeWidth="2.5" opacity=".9" />
            <circle r="108" strokeWidth="1" strokeDasharray="4 7" opacity=".8" />
            <polygon points="0,-104 90,52 -90,52" strokeWidth="1.6" opacity=".7" />
            <polygon points="0,104 90,-52 -90,-52" strokeWidth="1.6" opacity=".7" />
          </g>
        </>
      )}
      <polygon points={pts([0, 1, 5, 9, 13, 17])} fill={color} fillOpacity=".2" />
      <g filter={`url(#f${id})`} stroke={color} strokeWidth="9" strokeLinecap="round">
        {BONES.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={L[a][0]} y1={L[a][1]} x2={L[b][0]} y2={L[b][1]} />
        ))}
      </g>
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round">
        {BONES.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={L[a][0]} y1={L[a][1]} x2={L[b][0]} y2={L[b][1]} />
        ))}
      </g>
      {L.map((p, i) =>
        tips.includes(i) ? (
          <g key={i}>
            <circle cx={p[0]} cy={p[1]} r="15" fill={color} opacity=".4" />
            <circle cx={p[0]} cy={p[1]} r="8" fill="#fff" stroke={color} strokeWidth="2" />
          </g>
        ) : (
          <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#fff" stroke={color} strokeWidth="2" />
        )
      )}
      {rings &&
        [[268, 50], [286, 54], [304, 58]].map(([y, w]) => (
          <g key={y}>
            <ellipse cx="100" cy={y} rx={w} ry="10" fill="none" stroke={color} strokeWidth="4" filter={`url(#f${id})`} />
            <ellipse cx="100" cy={y} rx={w} ry="10" fill="none" stroke="#fff" strokeWidth="1.5" />
          </g>
        ))}
    </svg>
  );
}
