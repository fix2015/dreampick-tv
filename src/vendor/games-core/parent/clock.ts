// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Parent-mode play clock: counts actual play only — while a level is active, the app is in the foreground and no
 *  overlay (a sheet, a question, a dialog) is open. Games either feed it from their loop (`tick(dtMs)`) or set
 *  `playing` and let the sampler count wall-clock time between checks (gaps capped so a sleeping device adds nothing). */
export class PlayClock {
  ms = 0;
  playing = false;
  /** Fed by a game loop (`tick`): the sampler then leaves the counting to it (never both). */
  fed = false;
  private last: number | null = null;
  constructor(
    /** Extra pause conditions (hidden, overlays…) — true means "don't count". */
    private paused: () => boolean = () => false,
    private now: () => number = () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
    readonly maxStepMs = 2_000,
  ) {}
  get counting() { return this.playing && !this.paused(); }
  /** Add play time from a game loop, called only while a level is live (nothing is added while paused). */
  tick(dtMs: number) { this.fed = true; if (!this.paused() && dtMs > 0) this.ms += dtMs; }
  /** A level started / ended (or the play screen was left). */
  setPlaying(on: boolean) { this.sample(); this.playing = on; this.last = this.now(); }
  /** Count the time since the last sample (call regularly, e.g. once a second). */
  sample() {
    const t = this.now();
    if (this.last != null && !this.fed) { const dt = t - this.last; if (this.counting && dt > 0) this.ms += Math.min(dt, this.maxStepMs); }
    this.last = t;
  }
  /** Resync after a pause (backgrounded, overlay closed): the gap is not play. */
  resync() { this.last = this.now(); }
  reset() { this.ms = 0; this.resync(); }
}
