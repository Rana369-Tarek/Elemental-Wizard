import type { SpellType } from './types';

export type SpellId = SpellType | 'shield';

export interface SpellInfo {
  id: SpellId;
  icon: string;
  name: string;
  key: string;
  cost: number;
  gesture: string; // وصف قصير للحركة
  how: string; // شرح كامل
  note: string;
  world: number; // 0 = أساسية، وإلا رقم العالم الذي يمنحها
}

export const SPELLS: SpellInfo[] = [
  { id: 'fire', icon: '🔥', name: 'Fireball', key: '1', cost: 10, gesture: 'Fist, then open & push', how: 'Clench your fist, then snap your hand open and push toward a ghost.', note: 'Homes in on the nearest ghost', world: 0 },
  { id: 'shield', icon: '🛡️', name: 'Arcane Shield', key: '2', cost: 0, gesture: 'Open palm, hold 1 s', how: 'Hold an open palm toward the screen for 1 second until the ring fills.', note: 'Blocks orbs · drains mana while up', world: 0 },
  { id: 'lightning', icon: '⚡', name: 'Chain Lightning', key: '3', cost: 14, gesture: 'Two fingers up', how: 'Raise your index and middle finger toward a ghost.', note: 'Jumps between up to 3 ghosts', world: 0 },
  { id: 'ice', icon: '❄️', name: 'Frost Nova', key: '4', cost: 30, gesture: 'Hands together → apart', how: 'Bring both hands together in front of you, then spread them wide.', note: 'Freezes everything and wipes enemy orbs', world: 0 },
  { id: 'meteor', icon: '☄️', name: 'Meteor Storm', key: '5', cost: 0, gesture: 'Draw a circle', how: 'Draw a circle in the air with your index finger once the charge is full.', note: 'Ultimate · needs a full charge', world: 0 },
  { id: 'blackhole', icon: '🌀', name: 'Void Rift', key: '6', cost: 28, gesture: 'Pinch & hold', how: 'Pinch thumb and index finger together (👌) and hold for a moment.', note: 'Drags ghosts in and wounds them', world: 0 },
  { id: 'heal', icon: '💚', name: 'Healing Light', key: '7', cost: 35, gesture: 'Thumbs up', how: 'Make a fist and raise your thumb (👍) for half a second.', note: 'Restores 30 health', world: 0 },
  // مكافآت العوالم
  { id: 'arrows', icon: '🏹', name: 'Spirit Arrows', key: '8', cost: 14, gesture: 'Rock sign 🤘', how: 'Raise your index and pinky fingers (the rock sign) and hold briefly.', note: 'Fires five homing arrows', world: 1 },
  { id: 'timewarp', icon: '⏳', name: 'Time Warp', key: '=', cost: 35, gesture: 'Two fists together', how: 'Press both fists together in front of you and hold for half a second.', note: 'Slows every ghost for 6 seconds', world: 2 },
  { id: 'gust', icon: '💨', name: 'Wind Gust', key: '9', cost: 8, gesture: 'Swipe open palm sideways', how: 'Sweep an open hand quickly to the left or right.', note: 'Blows ghosts away and scatters orbs', world: 3 },
  { id: 'tornado', icon: '🌪️', name: 'Sand Tornado', key: '0', cost: 30, gesture: 'Shaka sign 🤙', how: 'Extend only your thumb and pinky (the shaka sign) and hold.', note: 'A roaming twister that shreds ghosts', world: 4 },
  { id: 'quake', icon: '🌋', name: 'Quake', key: '-', cost: 25, gesture: 'Slam fist down', how: 'Close your fist and drive it sharply downward.', note: 'Stuns all ghosts and shakes the ground', world: 5 },
];

export const SPELL_BY_ID: Record<string, SpellInfo> = Object.fromEntries(SPELLS.map((s) => [s.id, s]));
export const COST: Record<SpellType, number> = Object.fromEntries(SPELLS.filter((s) => s.id !== 'shield').map((s) => [s.id, s.cost])) as Record<SpellType, number>;
export const BASE_SPELLS = SPELLS.filter((s) => s.world === 0);
