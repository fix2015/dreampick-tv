// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Parent report: per-day aggregates (local storage only) and the summary the report page shows — play time, warm-ups
 *  and checkpoints, questions, % right first time, per-topic accuracy with the weakest topics, the last 20 wrong answers
 *  and the streak of days with at least one warm-up. Pure (tested). */
export interface DayStat {
  playMs: number;
  warmups: number;
  checkpoints: number;
  answered: number;
  correct: number;
  topics: Record<string, { a: number; c: number }>;
  /** Warm-ups / checkpoints skipped by a grown-up. */
  skips: number;
  /** Rounds that hit the 2-extra-round cap and unlocked anyway. */
  capped: number;
}
export interface WrongAnswer { date: string; topic: string; prompt: string; given: string; answer: string }
export interface ReportData { days: Record<string, DayStat>; wrong: WrongAnswer[] }

export const KEEP_DAYS = 90;
export const KEEP_WRONG = 20;
export const emptyReport = (): ReportData => ({ days: {}, wrong: [] });
export const emptyDay = (): DayStat => ({ playMs: 0, warmups: 0, checkpoints: 0, answered: 0, correct: 0, topics: {}, skips: 0, capped: 0 });

const day = (r: ReportData, date: string) => (r.days[date] ??= emptyDay());

/** One answered question (first try decides "correct"; the given answer is the first, wrong one). */
export function recordAnswer(r: ReportData, date: string, a: { topic: string; prompt: string; answer: string; given: string; firstTry: boolean }) {
  const d = day(r, date), tp = (d.topics[a.topic] ??= { a: 0, c: 0 });
  d.answered++; tp.a++;
  if (a.firstTry) { d.correct++; tp.c++; }
  else {
    r.wrong.push({ date, topic: a.topic, prompt: a.prompt, given: a.given, answer: a.answer });
    if (r.wrong.length > KEEP_WRONG) r.wrong.splice(0, r.wrong.length - KEEP_WRONG);
  }
}
export function recordRound(r: ReportData, date: string, kind: "warmup" | "checkpoint", o: { skipped?: boolean; capped?: boolean } = {}) {
  const d = day(r, date);
  if (o.skipped) d.skips++;
  else if (kind === "warmup") d.warmups++; else d.checkpoints++;
  if (o.capped) d.capped++;
}
export function recordPlay(r: ReportData, date: string, ms: number) { day(r, date).playMs += ms; }

/** Drop days older than KEEP_DAYS before `today`. */
export function prune(r: ReportData, today: string) {
  const cut = addDays(today, -KEEP_DAYS);
  for (const k of Object.keys(r.days)) if (k < cut) delete r.days[k];
}

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export interface TopicLine { topic: string; a: number; c: number; pct: number }
export interface Summary {
  playMs: number; warmups: number; checkpoints: number; answered: number; correct: number; pct: number; skips: number; capped: number;
  topics: TopicLine[];
  /** Up to 3 topics with the lowest accuracy (at least 2 answers each). */
  weakest: string[];
  wrong: WrongAnswer[];
  streak: number;
}

/** Summary for "today" (1 day) or "week" (today and the 6 days before). */
export function summarize(r: ReportData, today: string, span: "today" | "week"): Summary {
  const keys = span === "today" ? [today] : Array.from({ length: 7 }, (_, i) => addDays(today, -i));
  const s: Summary = { playMs: 0, warmups: 0, checkpoints: 0, answered: 0, correct: 0, pct: 0, skips: 0, capped: 0, topics: [], weakest: [], wrong: [], streak: streakOf(r, today) };
  const topics: Record<string, { a: number; c: number }> = {};
  for (const k of keys) {
    const d = r.days[k];
    if (!d) continue;
    s.playMs += d.playMs; s.warmups += d.warmups; s.checkpoints += d.checkpoints; s.answered += d.answered; s.correct += d.correct; s.skips += d.skips; s.capped += d.capped;
    for (const [t, v] of Object.entries(d.topics)) { const x = (topics[t] ??= { a: 0, c: 0 }); x.a += v.a; x.c += v.c; }
  }
  s.pct = s.answered ? Math.round((100 * s.correct) / s.answered) : 0;
  s.topics = Object.entries(topics).map(([topic, v]) => ({ topic, ...v, pct: Math.round((100 * v.c) / v.a) })).sort((a, b) => b.a - a.a || a.topic.localeCompare(b.topic));
  s.weakest = s.topics.filter((x) => x.a >= 2 && x.pct < 100).sort((a, b) => a.pct - b.pct || b.a - a.a).slice(0, 3).map((x) => x.topic);
  s.wrong = r.wrong.filter((w) => keys.includes(w.date)).slice(-KEEP_WRONG).reverse();
  return s;
}

/** Days in a row (ending today, or yesterday if today has none yet) with at least one warm-up. */
export function streakOf(r: ReportData, today: string): number {
  const has = (k: string) => (r.days[k]?.warmups ?? 0) > 0;
  let k = has(today) ? today : addDays(today, -1), n = 0;
  while (has(k)) { n++; k = addDays(k, -1); }
  return n;
}

/** Plain-text report for "Share report" (clipboard). `t` translates, `topic` names a topic. */
export function reportText(s: Summary, o: { game: string; span: string; t: (k: string, p?: Record<string, string | number>) => string; topic: (k: string) => string }) {
  const { t } = o;
  const lines = [
    `${o.game} — ${t("pm.report.title")} (${o.span})`,
    `${t("pm.report.play")}: ${fmtDuration(s.playMs, t)}`,
    `${t("pm.report.warmups")}: ${s.warmups} · ${t("pm.report.checkpoints")}: ${s.checkpoints}`,
    `${t("pm.report.answered")}: ${s.answered} · ${t("pm.report.correct")}: ${s.pct}%`,
    `${t("pm.report.streak")}: ${s.streak}`,
  ];
  if (s.skips) lines.push(`${t("pm.report.skips")}: ${s.skips}`);
  if (s.capped) lines.push(`${t("pm.report.capped")}: ${s.capped}`);
  if (s.topics.length) { lines.push("", `${t("pm.report.topics")}:`); for (const x of s.topics) lines.push(`• ${o.topic(x.topic)}: ${x.c}/${x.a} (${x.pct}%)${s.weakest.includes(x.topic) ? " ⚠" : ""}`); }
  if (s.wrong.length) { lines.push("", `${t("pm.report.wrong")}:`); for (const w of s.wrong) lines.push(`• ${w.prompt} → ${t("pm.report.answered2", { g: w.given || "—", a: w.answer })}`); }
  lines.push("", t("pm.report.local"));
  return lines.join("\n");
}

export function fmtDuration(ms: number, t: (k: string, p?: Record<string, string | number>) => string) {
  const m = Math.round(ms / 60_000);
  return m >= 60 ? t("pm.dur.hm", { h: Math.floor(m / 60), m: m % 60 }) : t("pm.dur.m", { m });
}
