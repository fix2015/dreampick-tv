// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Small helpers for the question generators: ranges that follow the adaptive band, plausible wrong choices,
 *  and the answer checker that accepts equivalent forms ("0.5" = "½" = "1/2", "−3" = "-3", " 12 " = "12"). */
import type { Rng } from "../rng";
import type { Band, GenContext } from "./types";

export const ri = (rng: Rng, a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
export const pick = <T>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
export function shuffled<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** A sub-range of [lo, hi] for the band: easier end (lower 60 %), whole range, harder end (upper 60 %). */
export function bandRange(band: Band, lo: number, hi: number): [number, number] {
  const span = hi - lo;
  if (band === 0) return [lo, Math.max(lo, Math.round(lo + span * 0.6))];
  if (band === 2) return [Math.min(hi, Math.round(lo + span * 0.4)), hi];
  return [lo, hi];
}
export const rb = (rng: Rng, c: Pick<GenContext, "band">, lo: number, hi: number) => { const [a, b] = bandRange(c.band, lo, hi); return ri(rng, a, b); };

/** 4 unique options: the answer plus plausible mistakes (given first), padded with near misses. */
export function numChoices(rng: Rng, answer: number, mistakes: number[], o: { min?: number; fmt?: (n: number) => string } = {}): string[] {
  const fmt = o.fmt ?? ((n: number) => String(n));
  const min = o.min ?? 0;
  const seen = new Set([fmt(answer)]);
  const out = [answer];
  const add = (n: number) => { if (!Number.isFinite(n) || n < min) return; const f = fmt(n); if (seen.has(f)) return; seen.add(f); out.push(n); };
  for (const m of mistakes) { if (out.length >= 4) break; add(m); }
  const step = Math.max(1, Math.round(Math.abs(answer) / 10));
  for (const d of [1, -1, 2, -2, 10, -10, step, -step, 3, -3, 5, -5, 20, 11, -11]) { if (out.length >= 4) break; add(answer + d); }
  for (let k = 4; out.length < 4; k++) add(answer + k);
  return shuffled(rng, out).map(fmt);
}

/** 4 unique text options: answer + distractors (first unique 3 used). */
export function textChoices(rng: Rng, answer: string, distractors: readonly string[]): string[] {
  const seen = new Set([answer]);
  const out = [answer];
  for (const d of distractors) { if (out.length >= 4) break; if (!seen.has(d)) { seen.add(d); out.push(d); } }
  if (out.length < 4) throw new Error(`not enough distractors for ${answer}`);
  return shuffled(rng, out);
}

/** Display a number the way a child writes it (−3, 0.5, 1 250). Decimals use the language's separator. */
export function fmtNum(n: number, lang = "en") {
  const neg = n < 0;
  const abs = Math.abs(n);
  let s = Number.isInteger(abs) ? String(abs) : String(+abs.toFixed(4));
  if (lang !== "en") s = s.replace(".", ",");
  return (neg ? "−" : "") + s;
}

const VULGAR: Record<string, string> = { "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5", "⅙": "1/6", "⅚": "5/6", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8", "⅒": "1/10" };
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** Parse a typed number: integers, decimals (. or ,), fractions (3/4, ¾, 1 1/2), percentages (50% → 0.5 only if
 *  `percent`), leading minus (- or −). Returns [numerator, denominator] in lowest terms, or null. */
export function parseNumber(raw: string): [number, number] | null {
  let s = raw.trim().replace(/[−–]/g, "-").replace(/\s+/g, " ");
  for (const [k, v] of Object.entries(VULGAR)) s = s.replace(k, ` ${v}`);
  s = s.trim();
  if (!s) return null;
  const neg = s.startsWith("-");
  if (neg) s = s.slice(1).trim();
  let num: number, den: number;
  const mixed = /^(\d+) (\d+)\/(\d+)$/.exec(s);
  const frac = /^(\d+)\/(\d+)$/.exec(s);
  const dec = /^(\d*)[.,]?(\d*)$/.exec(s.replace(/ /g, ""));
  if (mixed) { den = +mixed[3]; num = +mixed[1] * den + +mixed[2]; }
  else if (frac) { num = +frac[1]; den = +frac[2]; }
  else if (dec && (dec[1] || dec[2])) { const d = dec[2] ?? ""; den = 10 ** d.length; num = +(dec[1] || "0") * den + +(d || "0"); }
  else return null;
  if (!den) return null;
  const g = gcd(num, den) || 1;
  return [(neg ? -1 : 1) * (num / g), den / g];
}

/** Is `input` an acceptable answer? Numbers compare by value (any equivalent form), text case/space-insensitively. */
export function accepts(answerType: "choice" | "number" | "text", answer: string, input: string): boolean {
  if (answerType === "choice") return input === answer;
  const norm = (x: string) => x.trim().replace(/\s+/g, " ").toUpperCase();
  if (answerType === "text") return norm(input) === norm(answer);
  const a = parseNumber(answer), b = parseNumber(input);
  return !!a && !!b && a[0] === b[0] && a[1] === b[1];
}
