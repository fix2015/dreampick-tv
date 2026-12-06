// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Parent mode (one per app): a stricter layer over Learning mode. While it is on, the child answers a warm-up round
 *  (10 questions by default) before playing — at app launch and when coming back after more than 10 minutes away — and
 *  a checkpoint round after every 30 minutes of actual play, at the next level-complete moment (instead of the single
 *  Learning question; never mid-level). Rounds reuse Learning mode's generators, year bands, explanations and overlay.
 *  Settings, the PIN (hashed, never stored as typed) and the report live in local storage only.
 *  Games call: `parent.init(slug)` at boot, `parent.sessionStart()` once the main scene shows, `parent.playing(on)` when a
 *  level starts / stops (or `parent.tickPlay(dt)` from a loop), and `parent.afterRound(show)` after Daily / Time-trial
 *  results. Level-complete checkpoints come through `learning.gate` automatically. DOM-free: screens.ts sets the presenter. */
import { createStore, type Store } from "../storage";
import { getLang } from "../i18n";
import { dateKey, hashString, mulberry32 } from "../rng";
import { learning } from "../learning/controller";
import { makeQuestion, nextQuestion, type Mix } from "../learning/engine";
import type { Question, Year } from "../learning/types";
import { PlayClock } from "./clock";
import { makePin, verifyPin, type PinRecord, type RecoverState, recoverAnswer, recoverLocked, grownUpQuestion } from "./pin";
import { emptyReport, prune, recordAnswer, recordPlay, recordRound, type ReportData } from "./report";
import { outcome, retryPlan, type PassRule } from "./round";

export type RoundKind = "warmup" | "checkpoint";
export interface ParentData {
  on: boolean;
  pin: PinRecord | null;
  year: Year;
  /** The parent (or the first warm-up) has chosen the year. */
  yearSet: boolean;
  rule: PassRule;
  /** Checkpoint interval in minutes. */
  interval: 20 | 30 | 45 | 60;
  size: 5 | 10 | 15;
  lockSettings: boolean;
  recover: RecoverState;
  report: ReportData;
  /** Play time not yet checkpointed (carries over between sessions). */
  playMs: number;
  defaultsV: number;
  seed: number;
  n: number;
}
/** Bump to re-apply changed defaults once (1: Parent mode on by default, also for existing players). */
export const PARENT_DEFAULTS_VERSION = 1;
export const PARENT_DEFAULTS: ParentData = {
  on: true, pin: null, year: 1, yearSet: false, rule: 0, interval: 30, size: 10, lockSettings: false,
  recover: { fails: 0, until: 0 }, report: emptyReport(), playMs: 0, defaultsV: 0, seed: 0, n: 0,
};
export function migrateParent(d: Partial<ParentData>): Partial<ParentData> | null {
  if ((d.defaultsV ?? 0) < 1) return { on: true, defaultsV: PARENT_DEFAULTS_VERSION };
  return null;
}
/** Away longer than this → a new warm-up on return. */
export const RESUME_WARMUP_MS = 10 * 60_000;

export interface QuestionResult { firstTry: boolean; given: string }
/** The screens (screens.ts), injected so the controller stays testable without a DOM. */
export interface ParentPresenter {
  intro(o: { kind: RoundKind; size: number; year: Year }): Promise<"start" | "skip">;
  question(q: Question, o: { kind: RoundKind; index: number; total: number; results: boolean[] }): Promise<QuestionResult | "skip">;
  end(o: { kind: RoundKind; score: number; total: number; again: boolean; capped: boolean }): Promise<void>;
}

export class Parent {
  store: Store<ParentData> | null = null;
  game = "";
  presenter: ParentPresenter | null = null;
  now: () => number = () => Date.now();
  /** A round (warm-up / checkpoint) is on screen. */
  open = false;
  /** The warm-up was passed in this session (cleared by a long absence). */
  passed = false;
  /** Settings unlocked with the PIN until this time (lock settings). */
  unlockedUntil = 0;
  private running: Promise<void> | null = null;
  private hiddenAt = 0;
  private recoverQ: { a: number; b: number; answer: number } | null = null;
  readonly clock: PlayClock;

  constructor() {
    this.clock = new PlayClock(() => this.open || learning.open || (typeof document !== "undefined" && (document.hidden || !!document.querySelector(".g-overlay"))));
  }

  async init(game: string) {
    this.game = game;
    this.store = createStore<ParentData>(`${game}.parent`, structuredClone(PARENT_DEFAULTS));
    await this.store.load();
    const d = this.store.get();
    if (!d.seed) this.store.set({ seed: hashString(`${game}:parent:${Date.now()}:${Math.random()}`) });
    const up = migrateParent(d);
    if (up) this.store.set(up);
    // the year follows Learning mode's until a parent picks one
    if (!this.data.yearSet && learning.ready && learning.data.year >= 0) this.store.set({ year: learning.data.year as Year });
    this.clock.ms = this.data.playMs;
    // screenshot / e2e runs start with Parent mode off; they switch it on through __pm when they need it
    const shots = typeof location !== "undefined" && location.search.includes("shots");
    if (shots) this.store.set({ on: false });
    learning.checkpoint = (o) => this.maybeCheckpoint(o);
    learning.blocked = () => this.open || this.checkpointDue;
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => this.onVisibility(document.hidden));
      setInterval(() => this.sample(), 1000);
    }
    if (shots && typeof window !== "undefined") (window as unknown as { __pm: unknown }).__pm = this.hooks();
    return this;
  }
  get ready() { return !!this.store; }
  get data(): ParentData { return this.store?.get() ?? PARENT_DEFAULTS; }
  set(patch: Partial<ParentData>) { this.store?.set(patch); }
  get enabled() { return this.ready && this.data.on; }
  get hasPin() { return !!this.data.pin; }
  /** Learning / Parent settings, sound and language need the PIN right now. */
  get settingsLocked() { return this.enabled && this.data.lockSettings && this.hasPin && this.now() > this.unlockedUntil; }
  private get today() { return dateKey(new Date(this.now())); }

  // ---------- session gate ----------
  /** Resolves once the warm-up is passed for this session (immediately when Parent mode is off or it already was). */
  sessionStart(): Promise<void> {
    if (!this.enabled || this.passed) return Promise.resolve();
    return this.run("warmup").then(() => { this.passed = true; });
  }
  /** App hidden / shown: more than 10 minutes away means a new warm-up. */
  onVisibility(hidden: boolean) {
    if (hidden) { this.hiddenAt = this.now(); this.sample(); this.flushPlay(); return; }
    this.clock.resync();
    if (this.hiddenAt && this.now() - this.hiddenAt > RESUME_WARMUP_MS) { this.passed = false; void this.sessionStart(); }
    this.hiddenAt = 0;
  }

  // ---------- play clock + checkpoints ----------
  /** A level is active (true) / not (false). */
  playing(on: boolean) { this.clock.setPlaying(on); this.flushPlay(); }
  /** Add play time from a game loop (only counts while a level is active and nothing covers it). */
  tickPlay(dtMs: number) { const before = this.clock.ms; this.clock.tick(dtMs); this.bank(this.clock.ms - before); }
  sample() { const before = this.clock.ms; this.clock.sample(); this.bank(this.clock.ms - before); }
  private pendingPlay = 0;
  private bank(ms: number) { if (ms > 0) { this.pendingPlay += ms; if (this.pendingPlay >= 15_000) this.flushPlay(); } }
  private flushPlay() {
    if (!this.store || this.pendingPlay <= 0) return;
    const ms = this.pendingPlay; this.pendingPlay = 0;
    this.store.update((d) => { recordPlay(d.report, this.today, ms); d.playMs = this.clock.ms; });
  }
  get checkpointDue() { return this.enabled && !this.open && this.clock.ms >= this.data.interval * 60_000; }
  /** At a level-complete moment: run a checkpoint if one is due (true), then `onDone`. Otherwise false, nothing shown. */
  maybeCheckpoint(o: { onDone?: () => void; parent?: HTMLElement } = {}): boolean {
    this.sample();
    if (!this.checkpointDue) return false;
    void this.run("checkpoint").then(() => { this.clock.reset(); this.set({ playMs: 0 }); o.onDone?.(); });
    return true;
  }
  /** Daily / Time trial: the round's result sheet is up — a due checkpoint goes over it (and the sheet stays). */
  afterRound(show: () => void, parent?: HTMLElement) { show(); this.maybeCheckpoint({ parent }); }

  // ---------- rounds ----------
  private run(kind: RoundKind): Promise<void> {
    if (this.running) return this.running;
    this.running = this.round(kind).finally(() => { this.running = null; });
    return this.running;
  }
  private async round(kind: RoundKind) {
    if (!this.presenter) return;
    this.open = true; emit(true);
    try {
      const d = this.data;
      const go = await this.presenter.intro({ kind, size: d.size, year: d.year });
      if (go === "skip") { this.log(kind, { skipped: true }); return; }
      let wrongTopics: string[] = [];
      for (let extra = 0; ; extra++) {
        const size = this.data.size, plan = retryPlan(wrongTopics, size);
        const results: boolean[] = [];
        wrongTopics = [];
        let last: { topic: string; prompt: string } | undefined;
        for (let i = 0; i < size; i++) {
          const q = this.question(plan[i], last);
          last = { topic: q.topic, prompt: q.prompt };
          const r = await this.presenter.question(q, { kind, index: i, total: size, results });
          if (r === "skip") { this.log(kind, { skipped: true }); return; }
          results.push(r.firstTry);
          if (!r.firstTry) wrongTopics.push(q.topic);
          this.answer(q, r);
        }
        const score = results.filter(Boolean).length;
        const out = outcome(this.data.rule, size, score, extra);
        await this.presenter.end({ kind, score, total: size, again: out.again, capped: out.capped });
        if (!out.again) { this.log(kind, { capped: out.capped }); return; }
      }
    } finally {
      this.open = false; emit(false);
      this.clock.resync();
    }
  }
  /** Next question: a repeat of `topic` with fresh numbers, or a new one from the year's mix (adaptive per topic). */
  question(topic: string | null, last?: { topic: string; prompt: string }): Question {
    const d = this.data;
    const rng = mulberry32(hashString(`${d.seed}:pm:${d.n}`));
    this.set({ n: d.n + 1 });
    const lang = getLang(), topics = learning.data.stats.topics, mix: Mix = learning.data.mix;
    if (topic) { try { return makeQuestion(topic, d.year, lang, rng, topics[topic] && topics[topic].wrong >= 2 ? 0 : 1); } catch { /* generator gone: new one */ } }
    return nextQuestion({ year: d.year, lang, mix, rng, topics, last });
  }
  private answer(q: Question, r: QuestionResult) {
    learning.record(q.topic, r.firstTry);
    this.store?.update((d) => recordAnswer(d.report, this.today, { topic: q.topic, prompt: q.prompt, answer: q.answer, given: r.given, firstTry: r.firstTry }));
  }
  private log(kind: RoundKind, o: { skipped?: boolean; capped?: boolean }) {
    this.store?.update((d) => { recordRound(d.report, this.today, kind, o); prune(d.report, this.today); });
  }

  // ---------- PIN ----------
  async setPin(pin: string) { this.set({ pin: await makePin(pin), recover: { fails: 0, until: 0 } }); }
  async checkPin(pin: string) { const ok = await verifyPin(pin, this.data.pin); if (ok) this.unlockedUntil = this.now() + 5 * 60_000; return ok; }
  clearPin() { this.set({ pin: null, lockSettings: false }); }
  get recoverLocked() { return recoverLocked(this.data.recover, this.now()); }
  get recoverWaitMs() { return Math.max(0, this.data.recover.until - this.now()); }
  /** The current "forgot PIN" question (a new one after each wrong answer). */
  recoverQuestion() { return (this.recoverQ ??= grownUpQuestion(mulberry32(hashString(`${this.data.seed}:rq:${this.now()}`)))); }
  /** Answer it: right → the PIN is cleared (set a new one); 3 wrong → 5-minute cooldown. */
  recoverWith(n: number): { ok: boolean; locked: boolean } {
    const q = this.recoverQuestion();
    const r = recoverAnswer(this.data.recover, n === q.answer, this.now());
    this.set({ recover: r.state });
    this.recoverQ = null;
    if (r.ok) this.clearPin();
    return { ok: r.ok, locked: r.locked };
  }
  resetReport() { this.set({ report: emptyReport() }); }

  private hooks() {
    return {
      set: (p: Partial<ParentData>) => this.set(p), data: () => this.data, open: () => this.open, passed: () => this.passed,
      setPassed: (v: boolean) => { this.passed = v; }, sessionStart: () => this.sessionStart(), playMs: () => this.clock.ms,
      setPlayMs: (ms: number) => { this.clock.ms = ms; }, checkpoint: () => this.maybeCheckpoint({}),
      setPin: (p: string) => this.setPin(p),
    };
  }
}

const emit = (open: boolean) => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("g:learning", { detail: { open, parent: true } })); };

/** The app's Parent-mode controller. */
export const parent = new Parent();
