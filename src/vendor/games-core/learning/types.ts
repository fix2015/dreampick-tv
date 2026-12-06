// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Learning mode: question model shared by the generators, the engine, the overlay and the tests. */
import type { Lang } from "../i18n";
import type { Rng } from "../rng";

/** School year: 0 = Reception (age 4–5) … 6 = Year 6 (10–11). */
export type Year = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const YEARS: Year[] = [0, 1, 2, 3, 4, 5, 6];
/** Age range per year (shown next to the UK year so other users can pick). */
export const YEAR_AGES: Record<Year, [number, number]> = { 0: [4, 5], 1: [5, 6], 2: [6, 7], 3: [7, 8], 4: [8, 9], 5: [9, 10], 6: [10, 11] };
/** Largest number a question for that year may use or expect (tests check every numeric answer against it):
 *  Reception counts to 20, Year 1 counts in tens to 100, Year 2 tables reach 10 × 12. */
export const YEAR_MAX: Record<Year, number> = { 0: 20, 1: 100, 2: 200, 3: 1000, 4: 10_000, 5: 100_000, 6: 1_000_000 };

/** Adaptive band inside a year: 0 easier end, 1 middle, 2 harder end. */
export type Band = 0 | 1 | 2;
export type Kind = "maths" | "words" | "knowledge" | "logic";

export type Visual =
  | { type: "dots"; groups: { emoji: string; n: number }[] }
  | { type: "row"; items: string[] }
  | { type: "shape"; shape: ShapeName }
  | { type: "fraction"; shape: "circle" | "bar"; parts: number; shaded: number }
  | { type: "clock"; h: number; m: number }
  | { type: "coins"; coins: number[]; unit: string }
  | { type: "rect"; w: number; h: number; unit: string }
  | { type: "cuboid"; l: number; w: number; h: number; unit: string }
  | { type: "line"; from: number; to: number; start: number; move: number }
  | { type: "angle"; deg: number };
export type ShapeName = "circle" | "square" | "triangle" | "rectangle" | "star" | "heart" | "pentagon" | "hexagon" | "oval";

export interface Question {
  /** Generator id (e.g. "add20") — also the stats topic key. */
  topic: string;
  kind: Kind;
  prompt: string;
  answerType: "choice" | "number" | "text";
  /** 4 options for "choice" (answer among them, no duplicates). */
  choices?: string[];
  /** Canonical answer as displayed. */
  answer: string;
  /** Child-friendly steps, shown one by one after a wrong answer. */
  explain: string[];
  visual?: Visual;
  /** Keypad keys for number/text answers (digits are always there for "number"). */
  keys?: string[];
  /** Largest number in the question (tests check it against YEAR_MAX). */
  max: number;
}

export interface GenContext {
  year: Year;
  band: Band;
  lang: Lang;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export interface Generator {
  id: string;
  kind: Kind;
  years: [Year, Year];
  /** Only for these languages (spelling and punctuation are English content). */
  langs?: Lang[];
  /** Relative weight within its kind (default 1). */
  weight?: number;
  make(rng: Rng, c: GenContext): Question;
}
