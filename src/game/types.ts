// أنواع مشتركة بين اللعبة ومحرّك الحركة (بايثون). التصنيف والتعاويذ تُحسب في server/.
export type Pt = { x: number; y: number };
export type Pose = 'fist' | 'open' | 'point' | 'two' | 'pinch' | 'thumb' | 'horns' | 'shaka' | 'none';
export type SpellType = 'fire' | 'lightning' | 'ice' | 'meteor' | 'blackhole' | 'heal' | 'arrows' | 'gust' | 'tornado' | 'quake' | 'timewarp';

export interface GEvent {
  type: SpellType;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export interface HandInfo {
  pts: Pt[]; // 21 نقطة على الشاشة
  pose: Pose;
  stable: Pose;
  palm: Pt;
  tip: Pt;
  dir: Pt;
  size: number;
  charge: number;
}

// رمز التعويذة الجاهزة فوق اليد
export const POSE_ICON: Record<Pose, string> = {
  fist: '🔥',
  open: '🛡️',
  point: '✨',
  two: '⚡',
  pinch: '🌀',
  thumb: '💚',
  horns: '🏹',
  shaka: '🌪️',
  none: '',
};
