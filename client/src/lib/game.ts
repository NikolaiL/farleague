// FarTap Game Engine
// 30-second reflex game: tap circles before they vanish

export interface Target {
  id: string;
  x: number;        // percentage 0–100
  y: number;        // percentage 0–100
  radius: number;   // px
  born: number;     // ms timestamp
  lifetime: number; // ms
  hit: boolean;
  missed: boolean;
}

export interface GameState {
  status: "idle" | "countdown" | "playing" | "done";
  score: number;
  combo: number;
  maxCombo: number;
  timeLeft: number;    // seconds
  targets: Target[];
  hitHistory: { time: number; combo: number }[];
}

export const GAME_DURATION = 30; // seconds
export const TARGET_LIFETIME_MS = 2500;
export const TARGET_RADIUS = 36; // base px — scales with device

let _targetIdCounter = 0;
function newId() { return `t-${++_targetIdCounter}`; }

export function createTarget(boardW: number, boardH: number): Target {
  const margin = TARGET_RADIUS + 8;
  return {
    id: newId(),
    x: margin + Math.random() * (boardW - margin * 2),
    y: margin + Math.random() * (boardH - margin * 2),
    radius: TARGET_RADIUS,
    born: performance.now(),
    lifetime: TARGET_LIFETIME_MS,
    hit: false,
    missed: false,
  };
}

export function targetAge(t: Target): number {
  return (performance.now() - t.born) / t.lifetime; // 0 → 1
}

export function isExpired(t: Target): boolean {
  return !t.hit && !t.missed && targetAge(t) >= 1;
}
