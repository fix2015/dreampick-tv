// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Picks and builds the next question: a generator for the child's year (and language), maths ~80 % of the time in
 *  "Mostly maths" or ~50 % in "Mix it up", never the same topic or prompt twice running when there is a choice, and an
 *  adaptive band per topic (5 right in a row → harder end of the year, 2 wrong → easier end; the year never changes). */
import { tIn, type Lang } from "../i18n";
import type { Rng } from "../rng";
import type { Band, GenContext, Generator, Question, Year } from "./types";
import { MATHS } from "./maths";
import { WORDS } from "./words";

export const GENERATORS: Generator[] = [...MATHS, ...WORDS];
export type Mix = "maths" | "mix";
export interface TopicStat { a: number; c: number; streak: number; wrong: number }

export const NON_MATHS_SHARE: Record<Mix, number> = { maths: 0.2, mix: 0.5 };

export const forYear = (year: Year, lang: Lang) => GENERATORS.filter((g) => year >= g.years[0] && year <= g.years[1] && (!g.langs || g.langs.includes(lang)));

/** Adaptive band for a topic. */
export function bandFor(s: TopicStat | undefined): Band {
  if (!s) return 1;
  if (s.streak >= 5) return 2;
  if (s.wrong >= 2) return 0;
  return 1;
}

function weighted(rng: Rng, gs: Generator[]): Generator {
  const total = gs.reduce((a, g) => a + (g.weight ?? 1), 0);
  let r = rng() * total;
  for (const g of gs) { r -= g.weight ?? 1; if (r <= 0) return g; }
  return gs[gs.length - 1];
}

export interface NextOpts { year: Year; lang: Lang; mix: Mix; rng: Rng; topics?: Record<string, TopicStat>; last?: { topic: string; prompt: string } }

export function nextQuestion(o: NextOpts): Question {
  const pool = forYear(o.year, o.lang);
  const maths = pool.filter((g) => g.kind === "maths"), other = pool.filter((g) => g.kind !== "maths");
  let group = other.length && o.rng() < NON_MATHS_SHARE[o.mix] ? other : maths;
  if (o.last && group.length > 1) group = group.filter((g) => g.id !== o.last!.topic);
  const g = weighted(o.rng, group);
  const c: GenContext = { year: o.year, band: bandFor(o.topics?.[g.id]), lang: o.lang, t: (k, p) => tIn(o.lang, k, p) };
  let qn = g.make(o.rng, c);
  for (let i = 0; i < 6 && o.last && qn.prompt === o.last.prompt && !qn.visual; i++) qn = g.make(o.rng, c);
  return qn;
}

/** Make a question for a specific generator (tests, screenshots). */
export function makeQuestion(id: string, year: Year, lang: Lang, rng: Rng, band: Band = 1): Question {
  const g = GENERATORS.find((x) => x.id === id);
  if (!g) throw new Error(`unknown generator ${id}`);
  return g.make(rng, { year, band, lang, t: (k, p) => tIn(lang, k, p) });
}
