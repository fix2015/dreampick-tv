// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Warm-up / checkpoint rounds: question lists and the pass rule. Pure (tested).
 *  - A round is `size` questions. "Just finish them" (rule 0) unlocks after any score.
 *  - "Need N correct": under N first-try right → a new round where the topics answered wrong first time come back with
 *    fresh numbers and the rest are new. At most MAX_EXTRA_ROUNDS extra rounds; after that play unlocks anyway (flagged). */
export type PassRule = 0 | 6 | 7 | 8 | 10;
export const PASS_RULES: PassRule[] = [0, 6, 7, 8, 10];
export const MAX_EXTRA_ROUNDS = 2;

/** Scale "N out of 10" to the round size (5 or 15 questions), rounding up. */
export const needed = (rule: PassRule, size: number) => (rule ? Math.ceil((rule * size) / 10) : 0);

export interface RoundOutcome { score: number; size: number; again: boolean; capped: boolean }
/** After a round (0-based `extra` = extra rounds already played): play another, or unlock (maybe capped). */
export function outcome(rule: PassRule, size: number, score: number, extra: number): RoundOutcome {
  const passed = score >= needed(rule, size);
  if (passed) return { score, size, again: false, capped: false };
  if (extra < MAX_EXTRA_ROUNDS) return { score, size, again: true, capped: false };
  return { score, size, again: false, capped: true };
}

/** The topic plan for the next round: wrong-first-time topics first (repeated with fresh numbers), then `null` slots for
 *  new questions, `size` in all. */
export function retryPlan(wrongTopics: string[], size: number): (string | null)[] {
  const plan: (string | null)[] = wrongTopics.slice(0, size);
  while (plan.length < size) plan.push(null);
  return plan;
}
