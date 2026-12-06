// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** WebAudio synth: every sound is generated at runtime — no audio files, no licensing. */
export interface ToneOpts {
  freq: number;
  to?: number; // glide target frequency
  type?: OscillatorType;
  dur?: number; // seconds
  attack?: number;
  gain?: number;
  delay?: number;
}

export class Synth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  enabled = true;
  volume = 0.6;

  /** Must be called from a user gesture on iOS; safe to call repeatedly. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  private ready() { if (!this.enabled) return null; this.unlock(); return this.ctx && this.master ? { ctx: this.ctx, out: this.master } : null; }

  tone({ freq, to, type = "sine", dur = 0.15, attack = 0.005, gain = 0.4, delay = 0 }: ToneOpts) {
    const r = this.ready(); if (!r) return;
    const t0 = r.ctx.currentTime + delay;
    const osc = r.ctx.createOscillator();
    const g = r.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(r.out);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** Filtered noise burst (pours, whooshes). */
  noise({ dur = 0.2, gain = 0.2, freq = 800, to = 2000, q = 1.2, delay = 0 }: { dur?: number; gain?: number; freq?: number; to?: number; q?: number; delay?: number }) {
    const r = this.ready(); if (!r) return;
    const t0 = r.ctx.currentTime + delay;
    const len = Math.ceil(r.ctx.sampleRate * dur);
    const buf = r.ctx.createBuffer(1, len, r.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = r.ctx.createBufferSource();
    src.buffer = buf;
    const f = r.ctx.createBiquadFilter();
    f.type = "bandpass"; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t0);
    f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const g = r.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(r.out);
    src.start(t0);
  }

  /** Arpeggio of semitone offsets from `base`. */
  arp(base: number, semis: number[], step = 0.08, opts: Partial<ToneOpts> = {}) {
    semis.forEach((s, i) => this.tone({ freq: base * Math.pow(2, s / 12), dur: 0.22, type: "triangle", gain: 0.3, ...opts, delay: (opts.delay ?? 0) + i * step }));
  }
}

export const synth = new Synth();
