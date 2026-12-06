// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Learning mode controller (one per app): the child's settings and progress (local storage only), the "when to ask"
 *  rules and the question overlay. Games call `learning.init(slug)` at boot and `learning.gate(level, next)` where they
 *  already show their level-complete sheet:
 *    - on by default — also switched on once for players who had it before it was (`DEFAULTS_VERSION`); a parent
 *      who turns it off keeps it off; "Just fun" (year -1) never asks; the very first question starts with the year picker,
 *    - never in the first level of a session, then every 1/2/3 completed levels (default 2),
 *    - never two questions back to back (a question needs a completed level — or, for timed asks, `minGapMs` — in between),
 *    - while a question is open the window gets a `g:learning` event ({ open }) so games pause timers / ambient audio,
 *    - a due Parent-mode checkpoint (parent/controller.ts) takes this level-complete moment instead of the question. */
import { createStore, type Store } from "../storage";
import { getLang } from "../i18n";
import { hashString, mulberry32 } from "../rng";
import type { Question, Year } from "./types";
import { makeQuestion, nextQuestion, type Mix, type TopicStat } from "./engine";

export interface LearningData {
  on: boolean;
  /** -1 = Just fun (no questions). */
  year: Year | -1;
  every: 1 | 2 | 3;
  mix: Mix;
  speak: boolean;
  /** The first-time explainer (with the year picker) was shown. */
  introSeen: boolean;
  /** Which defaults this store has been migrated to (see `migrate`). */
  defaultsV: number;
  stats: { answered: number; correct: number; streak: number; best: number; topics: Record<string, TopicStat> };
  /** Per-device seed + question counter → a fresh, never-repeating stream from the seeded rng. */
  seed: number;
  n: number;
}

/** Bump to re-apply changed defaults to existing players once (1: Learning mode on by default). */
export const DEFAULTS_VERSION = 1;

export const LEARNING_DEFAULTS: LearningData = {
  // defaultsV starts at 0 so `migrate` runs once for new and returning players alike (saved records are merged over these)
  on: true, year: 1, every: 2, mix: "maths", speak: false, introSeen: false, defaultsV: 0,
  stats: { answered: 0, correct: 0, streak: 0, best: 0, topics: {} }, seed: 0, n: 0,
};

/** Changes to apply to a stored record from older defaults (null when up to date). v1: Learning mode on for everyone,
 *  including players who already had a record from when it was off by default. */
export function migrate(d: Partial<LearningData>): Partial<LearningData> | null {
  if ((d.defaultsV ?? 0) < 1) return { on: true, defaultsV: DEFAULTS_VERSION };
  return null;
}

export interface AskOptions { onDone(): void; parent?: HTMLElement }
type Presenter = (q: Question, o: { parent: HTMLElement; onClose(): void }) => void;
/** Shows the explainer + year picker; resolves true to go on with the question, false for "no questions". */
type IntroPresenter = (parent: HTMLElement, onDone: (goOn: boolean) => void) => void;

export class Learning {
  store: Store<LearningData> | null = null;
  /** Completed levels this session, the completion at which we last asked, and this session's results (dots). */
  session = { done: 0, lastAskAt: 0, results: [] as boolean[] };
  open = false;
  private lastAskTime = 0;
  private last: { topic: string; prompt: string } | undefined;
  /** The question most recently shown (screenshots / e2e). */
  current: Question | null = null;
  /** Set by overlay.ts (keeps this module DOM-free for tests). */
  presenter: Presenter | null = null;
  /** Set by settings.ts: the explainer shown before the very first question. */
  introPresenter: IntroPresenter | null = null;
  /** Set by Parent mode: runs a due checkpoint round at this level-complete moment (true) — instead of the question. */
  checkpoint: ((o: AskOptions) => boolean) | null = null;
  /** Set by Parent mode: true while a round is open or a checkpoint is due — timed asks wait (never both). */
  blocked: () => boolean = () => false;
  now: () => number = () => Date.now();

  /** Load (or create) this game's learning store. Call once at boot, before the first scene. */
  async init(game: string) {
    this.store = createStore<LearningData>(`${game}.learning`, structuredClone(LEARNING_DEFAULTS));
    await this.store.load();
    if (!this.store.get().seed) this.store.set({ seed: hashString(`${game}:${Date.now()}:${Math.random()}`) });
    const up = migrate(this.store.get());
    if (up) this.store.set(up);
    // screenshot / e2e runs start quiet; they switch it on through __lm when they need it
    if (typeof location !== "undefined" && location.search.includes("shots")) this.store.set({ on: false });
    // screenshots / e2e (release/screenshots.mjs, scripts/learning-e2e.mjs): only with ?shots in the URL
    if (typeof location !== "undefined" && location.search.includes("shots")) {
      (window as unknown as { __lm: unknown }).__lm = {
        set: (p: Partial<LearningData>) => this.set(p), data: () => this.data, session: () => ({ ...this.session, open: this.open }),
        ask: () => this.ask({ onDone() {} }), question: () => this.current,
        /** Present one chosen question type (store screenshots). */
        show: (id: string, year: Year, seed = 1) => { const q = makeQuestion(id, year, getLang(), mulberry32(seed)); this.current = q; this.open = true; this.presenter?.(q, { parent: document.getElementById("app") ?? document.body, onClose: () => { this.open = false; } }); return q; }, resetSession: () => { this.session = { done: 0, lastAskAt: 0, results: [] }; },
      };
    }
    return this;
  }
  get ready() { return !!this.store; }
  get data(): LearningData { return this.store?.get() ?? LEARNING_DEFAULTS; }
  set(patch: Partial<LearningData>) { this.store?.set(patch); }
  get enabled() { const d = this.data; return this.ready && d.on && d.year >= 0; }

  /** Would the level being completed now get a question? (Pure: call `levelDone` / `gate` to count it.) */
  shouldAsk(_levelIndex?: number): boolean {
    if (!this.enabled || this.open) return false;
    const n = this.session.done + 1; // this completion
    return n >= 2 && n - this.session.lastAskAt >= this.data.every;
  }
  levelDone(_levelIndex?: number) { this.session.done++; }

  /** The usual hook: count the completed level, ask if it's due, then `next()` (the game's own sheet). */
  gate(levelIndex: number, next: () => void, parent?: HTMLElement): boolean {
    // a due Parent-mode checkpoint replaces the question (never both); it counts as this completion's ask
    if (this.checkpoint?.({ onDone: next, parent })) { this.levelDone(levelIndex); this.session.lastAskAt = this.session.done; return true; }
    const due = this.shouldAsk(levelIndex);
    this.levelDone(levelIndex);
    if (due) this.ask({ onDone: next, parent }); else next();
    return due;
  }

  /** Time-based ask (Pixie: every 10 minutes of colouring) — only if no question in the last `minGapMs`. */
  askIfDue(minGapMs: number, o: AskOptions): boolean {
    if (!this.enabled || this.open || this.blocked()) return false;
    if (this.lastAskTime && this.now() - this.lastAskTime < minGapMs) return false;
    this.ask(o);
    return true;
  }

  /** The next question (seeded by device seed + counter, adaptive per topic). */
  question(): Question {
    const d = this.data;
    const rng = mulberry32(hashString(`${d.seed}:${d.n}`));
    const q = nextQuestion({ year: (d.year < 0 ? 1 : d.year) as Year, lang: getLang(), mix: d.mix, rng, topics: d.stats.topics, last: this.last });
    this.set({ n: d.n + 1 });
    this.last = { topic: q.topic, prompt: q.prompt };
    this.current = q;
    return q;
  }

  /** Show a question now; `onDone` runs when the child taps Continue (always reached: learning never locks play). */
  ask(o: AskOptions) {
    this.session.lastAskAt = this.session.done;
    this.lastAskTime = this.now();
    const q = this.question();
    if (!this.presenter || typeof document === "undefined") { o.onDone(); return q; }
    const parent = o.parent ?? document.getElementById("app") ?? document.body;
    this.open = true;
    emit(true);
    const done = () => { this.open = false; emit(false); o.onDone(); };
    const present = () => this.presenter!(q, { parent, onClose: done });
    // Learning mode is on by default, so the very first question begins with the explainer and the year picker
    if (!this.data.introSeen && this.introPresenter) this.introPresenter(parent, (goOn) => (goOn && this.enabled ? present() : done()));
    else present();
    return q;
  }

  /** First-try result for a question (feeds % correct, streaks and the adaptive band). */
  record(topic: string, firstTryCorrect: boolean) {
    this.session.results.push(firstTryCorrect);
    this.store?.update((d) => {
      const s = d.stats, tp = (s.topics[topic] ??= { a: 0, c: 0, streak: 0, wrong: 0 });
      s.answered++; tp.a++;
      if (firstTryCorrect) { s.correct++; s.streak++; s.best = Math.max(s.best, s.streak); tp.c++; tp.streak++; tp.wrong = 0; }
      else { s.streak = 0; tp.streak = 0; tp.wrong++; }
    });
  }
  resetProgress() { this.set({ stats: structuredClone(LEARNING_DEFAULTS.stats) }); this.session.results = []; }
}

const emit = (open: boolean) => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("g:learning", { detail: { open } })); };

/** The app's learning controller. */
export const learning = new Learning();
