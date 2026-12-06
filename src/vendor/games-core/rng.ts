// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Seeded RNG (mulberry32) — identical sequence on every device for the same seed. */
export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a 32-bit hash, used to turn "game:level:37" into a seed. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const rngFor = (...parts: (string | number)[]): Rng => mulberry32(hashString(parts.join(":")));

export const randInt = (rng: Rng, min: number, maxInclusive: number) => min + Math.floor(rng() * (maxInclusive - min + 1));

export function shuffle<T>(rng: Rng, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Local calendar date as YYYY-MM-DD — the seed for daily puzzles. */
export function dateKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** mulberry32 whose state can be saved and restored (resumable runs, preview of future draws). */
export interface SeededRng { (): number; state: number }
export function seededRng(seed: number): SeededRng {
  const f = (() => {
    f.state = (f.state + 0x6d2b79f5) >>> 0;
    let t = f.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as SeededRng;
  f.state = seed >>> 0;
  return f;
}

/** The calendar day before `date` (YYYY-MM-DD). */
export function prevDateKey(date: string): string {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() - 1);
  return dateKey(d);
}

/** Daily streak after finishing `date`: +1 if the last finished day was yesterday, unchanged if today, else 1. */
export function nextStreak(last: string, streak: number, date: string): number {
  if (last === date) return streak;
  return last === prevDateKey(date) ? streak + 1 : 1;
}

/** Puzzle number of a daily date: `epoch` is #1 (both YYYY-MM-DD, local calendar days). */
export function dayNumber(date: string, epoch: string): number {
  const d = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  return Math.round((d(date) - d(epoch)) / 86_400_000) + 1;
}
