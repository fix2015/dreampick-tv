// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** PIN storage and recovery for Parent mode. The 4-digit PIN is never stored: only SHA-256 (iterated) of a per-device
 *  random salt + the PIN. "Forgot PIN" is a multiplication for grown-ups (two 2-digit numbers): 3 wrong answers start a
 *  5-minute cooldown. There is no account or network, so that question is the only way back in. */
import type { Rng } from "../rng";

export const PIN_LENGTH = 4;
export const RECOVER_ATTEMPTS = 3;
export const RECOVER_COOLDOWN_MS = 5 * 60_000;
const ROUNDS = 2000;

export interface PinRecord { hash: string; salt: string }

export const isPin = (pin: string) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin);

export function newSalt(rand: () => number = Math.random): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(rand() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

/** Iterated SHA-256 of salt + PIN (Web Crypto; a plain-JS FNV fallback where it is missing, e.g. an insecure context). */
export async function hashPin(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const subtle = typeof crypto !== "undefined" ? crypto.subtle : undefined;
  if (subtle) {
    let data = enc.encode(`${salt}:${pin}`) as Uint8Array<ArrayBuffer>;
    let out = "";
    for (let i = 0; i < ROUNDS; i++) { const d = await subtle.digest("SHA-256", data); out = hex(d); data = enc.encode(out + salt) as Uint8Array<ArrayBuffer>; }
    return `s256:${out}`;
  }
  let a = 0x811c9dc5, b = 0x01000193;
  const s = `${salt}:${pin}`;
  for (let r = 0; r < ROUNDS * 4; r++) for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193) >>> 0; b = Math.imul(b ^ (a & 0xff), 0x85ebca6b) >>> 0; }
  return `fnv:${a.toString(16)}${b.toString(16)}`;
}

export async function makePin(pin: string, salt = newSalt()): Promise<PinRecord> {
  if (!isPin(pin)) throw new Error("PIN must be 4 digits");
  return { hash: await hashPin(pin, salt), salt };
}
export async function verifyPin(pin: string, rec: PinRecord | null): Promise<boolean> {
  if (!rec || !isPin(pin)) return false;
  return (await hashPin(pin, rec.salt)) === rec.hash;
}

/** A grown-up maths question: "17 × 23 = ?" (both factors 12–39, never a ×10 or ×11 shortcut). */
export function grownUpQuestion(rng: Rng): { a: number; b: number; answer: number } {
  const pick = () => { let n = 0; do n = 12 + Math.floor(rng() * 28); while (n % 10 === 0 || n % 11 === 0); return n; };
  const a = pick(), b = pick();
  return { a, b, answer: a * b };
}

/** Recovery attempts state: { fails, until } — `until` is when the cooldown ends (0 = none). */
export interface RecoverState { fails: number; until: number }
export const recoverLocked = (r: RecoverState, now: number) => r.until > now;
/** Apply one recovery answer; returns the new state and whether it was right. */
export function recoverAnswer(r: RecoverState, right: boolean, now: number): { state: RecoverState; ok: boolean; locked: boolean } {
  if (recoverLocked(r, now)) return { state: r, ok: false, locked: true };
  if (right) return { state: { fails: 0, until: 0 }, ok: true, locked: false };
  const fails = r.fails + 1;
  if (fails >= RECOVER_ATTEMPTS) return { state: { fails: 0, until: now + RECOVER_COOLDOWN_MS }, ok: false, locked: true };
  return { state: { fails, until: 0 }, ok: false, locked: false };
}
