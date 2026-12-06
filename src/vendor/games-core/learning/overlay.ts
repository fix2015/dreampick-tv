// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** The question overlay (styles: @games/ui learning.css). No time pressure: answer with big 2×2 tiles or an on-screen
 *  keypad (never the system keyboard). Right → praise + confetti + haptic. Wrong → a gentle shake, "Not quite — let's
 *  look:", the explanation steps one by one, then "Try again". Wrong twice → the answer with the steps and "Next time!".
 *  Either way Continue always leads back to the game. */
import { h } from "../dom";
import { t, getLang } from "../i18n";
import { haptics } from "../haptics";
import { synth } from "../audio";
import { confetti } from "../confetti";
import { learning } from "./controller";
import { accepts } from "./util";
import { visualHtml } from "./visuals";
import type { Question } from "./types";

const reduced = () => document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const PRAISE = ["lm.ui.praise1", "lm.ui.praise2", "lm.ui.praise3", "lm.ui.praise4", "lm.ui.praise5"];
const SPEECH_LANG: Record<string, string> = { en: "en-GB", pl: "pl-PL", uk: "uk-UA", es: "es-ES", de: "de-DE" };

/** Read text aloud when the Learning-mode setting is on (or `force`: a game's own "read aloud" option); silently does
 *  nothing where speechSynthesis is missing or fails. */
export function speak(text: string, o: { force?: boolean } = {}) {
  try {
    if ((!learning.data.speak && !o.force) || typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/×/g, " × ").replace(/−/g, " − ").replace(/\?/g, "?"));
    u.lang = SPEECH_LANG[getLang()] ?? "en-GB";
    u.rate = 0.9;
    speechSynthesis.speak(u);
  } catch { /* no voice: stay silent */ }
}

export interface PresentOptions {
  parent: HTMLElement;
  onClose(): void;
  /** Parent-mode rounds: numbered progress dots 1…total (results so far) instead of the session dots. */
  progress?: { results: boolean[]; total: number };
  /** Badge text instead of "Quick question" (e.g. "Warm-up 3/10"). */
  badge?: string;
  /** First answer of the question: first-try result and what was given (Parent mode records it; Learning records itself). */
  onResult?(firstTry: boolean, given: string): void;
  /** Extra element at the bottom of the card (Parent mode's "Grown-up" button). */
  footer?: HTMLElement;
}

export function presentQuestion(q: Question, o: PresentOptions) {
  let tries = 0, typed = "", done = false;
  const live = h("div", { class: "g-lm-live", "aria-live": "polite", role: "status" });
  const dots = o.progress
    ? h("div", { class: "g-lm-session g-pm-dots", role: "img", "aria-label": t("pm.ui.progress", { n: o.progress.results.length + 1, t: o.progress.total }) },
      ...Array.from({ length: o.progress.total }, (_, i) => { const r = o.progress!.results[i]; return h("i", { class: i < o.progress!.results.length ? (r ? "ok" : "no") : i === o.progress!.results.length ? "now" : "" }, String(i + 1)); }))
    : h("div", { class: "g-lm-session", "aria-hidden": "true" }, ...learning.session.results.slice(-7).map((r) => h("i", { class: r ? "ok" : "no" })), h("i", { class: "now" }));
  const prompt = h("p", { class: "g-lm-prompt", id: "g-lm-prompt" }, q.prompt);
  const visual = q.visual ? h("div", { class: "g-lm-visual", html: visualHtml(q.visual) }) : null;
  const answerBox = h("div", { class: "g-lm-answer" });
  const feedback = h("div", { class: "g-lm-feedback", hidden: true });
  const card = h("div", { class: "g-lm-card" },
    h("div", { class: "g-lm-top" },
      h("span", { class: "g-lm-badge" }, `✏️ ${o.badge ?? t("lm.ui.title")}`), dots,
      typeof speechSynthesis !== "undefined" && learning.data.speak
        ? h("button", { class: "g-icon-btn g-lm-speak", "aria-label": t("lm.ui.readAloud"), onclick: () => speak(q.prompt), html: SPEAKER }) : h("span", { class: "g-spacer" })),
    visual, prompt, answerBox, feedback, live, o.footer ?? null);
  card.tabIndex = -1;
  const overlay = h("div", { class: "g-overlay g-lm", role: "dialog", "aria-modal": "true", "aria-labelledby": "g-lm-prompt" }, card);

  // ---------- answering ----------
  const tiles: HTMLButtonElement[] = [];
  let display: HTMLElement | null = null;
  if (q.answerType === "choice") {
    const grid = h("div", { class: `g-lm-tiles${q.choices!.length === 2 ? " two" : ""}${q.choices!.some((c) => c.length > 16) ? " long" : ""}` });
    for (const c of q.choices!) {
      const b = h("button", { class: `g-lm-tile${/^\p{Extended_Pictographic}/u.test(c) ? " emoji" : ""}`, onclick: () => submit(c, b) }, c);
      tiles.push(b); grid.append(b);
    }
    answerBox.append(grid);
  } else {
    display = h("div", { class: "g-lm-display", "aria-live": "polite", "aria-label": t("lm.ui.yourAnswer") }, " ");
    const keys = q.answerType === "number" ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", ...(q.keys ?? []), "0"] : (q.keys ?? []);
    const pad = h("div", { class: `g-lm-pad${q.answerType === "text" ? " letters" : ""}` },
      ...keys.map((k) => h("button", { class: "g-lm-key", "aria-label": k, onclick: () => type(k) }, k)),
      h("button", { class: "g-lm-key g-lm-del", "aria-label": t("lm.ui.delete"), onclick: () => type("⌫"), html: BACK }),
      h("button", { class: "g-lm-key g-lm-ok", "aria-label": t("lm.ui.check"), onclick: () => { if (typed) submit(typed); } }, "✓"));
    answerBox.append(display, pad);
  }
  function type(k: string) {
    if (done) return;
    haptics.tap();
    typed = k === "⌫" ? typed.slice(0, -1) : (typed + k).slice(0, 8);
    display!.textContent = typed || " ";
  }

  function submit(value: string, tile?: HTMLButtonElement) {
    if (done) return;
    const right = accepts(q.answerType, q.answer, value);
    tries++;
    if (tries === 1) { if (o.onResult) o.onResult(right, value); else learning.record(q.topic, right); }
    if (right) return correct(tile);
    wrong(tile);
  }

  function correct(tile?: HTMLButtonElement) {
    done = true;
    tile?.classList.add("right");
    haptics.success();
    synth.arp(784, [0, 4, 7, 12], 0.07, { gain: 0.12, dur: 0.25, type: "sine" });
    if (!reduced()) confetti(overlay, { count: 90 });
    const praise = t(tries === 1 ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : "lm.ui.gotIt");
    show(praise, [], "ok");
    live.textContent = praise;
    speak(praise);
  }

  function wrong(tile?: HTMLButtonElement) {
    haptics.warning();
    synth.tone({ freq: 330, to: 262, dur: 0.18, type: "sine", gain: 0.1 });
    if (tile) { tile.classList.add("wrong"); tile.disabled = true; }
    if (!reduced()) { card.classList.remove("g-lm-shake"); void card.offsetWidth; card.classList.add("g-lm-shake"); }
    if (tries === 1) {
      show(t("lm.ui.notQuite"), q.explain, "retry");
      live.textContent = `${t("lm.ui.notQuite")} ${q.explain.join(" ")}`;
    } else {
      done = true;
      tiles.find((b) => b.textContent === q.answer)?.classList.add("right");
      if (display) display.textContent = q.answer;
      show(t("lm.ui.nextTime"), [...q.explain, t("lm.ui.answerIs", { a: q.answer })], "done");
      live.textContent = `${t("lm.ui.nextTime")} ${t("lm.ui.answerIs", { a: q.answer })}`;
    }
  }

  /** Feedback panel: title, steps revealed one by one (all at once with reduce motion), then the action. */
  function show(title: string, steps: string[], mode: "ok" | "retry" | "done") {
    answerBox.classList.toggle("g-lm-locked", mode !== "retry");
    if (mode === "retry") answerBox.classList.add("g-lm-dim");
    feedback.hidden = false;
    feedback.className = `g-lm-feedback ${mode}`;
    const list = h("ol", { class: "g-lm-steps" });
    const action = h("button", { class: "g-btn g-btn-primary g-btn-lg g-btn-block g-lm-go" }, mode === "retry" ? t("lm.ui.tryAgain") : t("common.continue"));
    action.addEventListener("click", () => {
      haptics.tap();
      if (mode === "retry") { feedback.hidden = true; answerBox.classList.remove("g-lm-dim"); typed = ""; if (display) display.textContent = " "; tiles.find((b) => !b.disabled)?.focus(); return; }
      close();
    });
    feedback.replaceChildren(h("h3", null, title), list, action);
    const instant = reduced();
    steps.forEach((s, i) => {
      const li = h("li", null, s);
      if (instant) list.append(li); else setTimeout(() => { list.append(li); li.scrollIntoView?.({ block: "nearest" }); }, 350 + i * 750);
    });
    if (!instant && steps.length) { action.style.visibility = "hidden"; setTimeout(() => { action.style.visibility = ""; action.focus(); }, 350 + steps.length * 750); }
    else setTimeout(() => action.focus(), 50);
  }

  function close() { overlay.remove(); o.onClose(); }

  o.parent.appendChild(overlay);
  card.focus({ preventScroll: true }); // the dialog itself, so screen readers start at the question (no ring on a tile)
  speak(q.prompt);
  return overlay;
}

const SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5h11v14H9l-6-7z"/><path d="M13 9l5 6M18 9l-5 6"/></svg>';

learning.presenter = presentQuestion;
