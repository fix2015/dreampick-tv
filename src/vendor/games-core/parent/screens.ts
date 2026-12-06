// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Parent-mode screens (styles: @games/ui parent.css): the warm-up / checkpoint intro card, questions in the shared
 *  Learning overlay with numbered progress dots, the end-of-round card, the PIN pad (56 pt keys, no system keyboard),
 *  "Forgot PIN", the Parent area (settings + report) and the Settings rows. Sets `parent.presenter`. */
import { h, toast } from "../dom";
import { t } from "../i18n";
import { haptics } from "../haptics";
import { synth } from "../audio";
import { confetti } from "../confetti";
import { holdButton, parentalGate } from "../parentalGate";
import { icon } from "../icons";
import { learning } from "../learning/controller";
import { presentQuestion, speak } from "../learning/overlay";
import { yearLabel } from "../learning/settings";
import { YEARS, YEAR_AGES, type Year } from "../learning/types";
import { parent, type ParentPresenter, type RoundKind } from "./controller";
import { PASS_RULES, type PassRule } from "./round";
import { PIN_LENGTH } from "./pin";
import { fmtDuration, reportText, summarize } from "./report";
import { dateKey } from "../rng";

const reduced = () => document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = () => document.getElementById("app") ?? document.body;
const topicName = (k: string) => { const s = t(`lm.topic.${k}`); return s.startsWith("lm.topic.") ? k : s; };

// ---------- grown-up check ----------
/** A grown-up confirms: the PIN when one is set, else the 3-second hold gate. */
export async function grownUp(where: HTMLElement = root(), title = t("pm.pin.enter")): Promise<boolean> {
  if (parent.hasPin) return (await pinPad(where, { mode: "check", title })) === true;
  const gate = parentalGate(where, { text: t("pm.gate.text") });
  where.lastElementChild?.classList.add("g-pm-pin-overlay"); // above the warm-up card
  return gate;
}

// ---------- PIN pad ----------
/** "check": resolves true for the right PIN (false if closed). "set": asks twice, resolves the new PIN string (or false). */
export function pinPad(where: HTMLElement, o: { mode: "check" | "set"; title?: string }): Promise<boolean | string> {
  return new Promise((resolve) => {
    let typed = "", first = "", busy = false;
    const title = h("h2", { id: "g-pm-pin-title" }, o.title ?? t(o.mode === "set" ? "pm.pin.new" : "pm.pin.enter"));
    const live = h("div", { class: "g-lm-live", "aria-live": "assertive", role: "status" });
    const dots = h("div", { class: "g-pm-pin-dots", "aria-hidden": "true" }, ...Array.from({ length: PIN_LENGTH }, () => h("i")));
    const paint = () => [...dots.children].forEach((d, i) => d.classList.toggle("on", i < typed.length));
    const card = h("div", { class: "g-modal g-pm-pin" }, title, dots, live);
    const close = (v: boolean | string) => { overlay.remove(); resolve(v); };
    const shake = () => { if (!reduced()) { card.classList.remove("g-lm-shake"); void card.offsetWidth; card.classList.add("g-lm-shake"); } haptics.warning(); synth.tone({ freq: 220, dur: 0.15, type: "triangle", gain: 0.08 }); };
    const key = async (k: string) => {
      if (busy) return;
      haptics.tap();
      if (k === "⌫") typed = typed.slice(0, -1);
      else if (typed.length < PIN_LENGTH) typed += k;
      paint();
      if (typed.length < PIN_LENGTH) return;
      busy = true;
      if (o.mode === "check") {
        const ok = await parent.checkPin(typed);
        if (ok) return close(true);
        live.textContent = t("pm.pin.wrong"); shake();
      } else if (!first) { first = typed; title.textContent = t("pm.pin.again"); live.textContent = t("pm.pin.again"); }
      else if (typed === first) { await parent.setPin(typed); return close(typed); }
      else { first = ""; title.textContent = t("pm.pin.new"); live.textContent = t("pm.pin.mismatch"); shake(); }
      typed = ""; setTimeout(() => { paint(); busy = false; }, 250);
    };
    const pad = h("div", { class: "g-pm-pad" },
      ...["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => h("button", { class: "g-pm-key", "aria-label": k, onclick: () => void key(k) }, k)),
      h("button", { class: "g-pm-key g-pm-key-ghost", "aria-label": t("common.close"), onclick: () => close(false), html: icon("close") }),
      h("button", { class: "g-pm-key", "aria-label": "0", onclick: () => void key("0") }, "0"),
      h("button", { class: "g-pm-key g-pm-key-ghost", "aria-label": t("lm.ui.delete"), onclick: () => void key("⌫") }, "⌫"));
    card.append(pad);
    if (o.mode === "check") card.append(h("button", { class: "g-btn g-pm-link", onclick: () => { overlay.remove(); void forgotPin(where).then((ok) => resolve(ok)); } }, t("pm.pin.forgot")));
    const overlay = h("div", { class: "g-overlay g-pm-pin-overlay", role: "dialog", "aria-modal": "true", "aria-labelledby": "g-pm-pin-title" }, card);
    where.appendChild(overlay);
    (pad.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
  });
}

/** "Forgot PIN": a multiplication for grown-ups; right → the PIN is removed and a new one can be set (resolves true). */
export function forgotPin(where: HTMLElement): Promise<boolean> {
  return new Promise((resolve) => {
    const close = (v: boolean) => { overlay.remove(); resolve(v); };
    const body = h("div");
    const card = h("div", { class: "g-modal g-pm-forgot" }, h("h2", { id: "g-pm-forgot-title" }, t("pm.forgot.title")), body);
    const overlay = h("div", { class: "g-overlay g-pm-pin-overlay", role: "dialog", "aria-modal": "true", "aria-labelledby": "g-pm-forgot-title" }, card);
    const render = () => {
      if (parent.recoverLocked) {
        body.replaceChildren(h("p", null, t("pm.forgot.wait", { m: Math.ceil(parent.recoverWaitMs / 60_000) })), h("div", { class: "g-actions" }, h("button", { class: "g-btn g-btn-block", onclick: () => close(false) }, t("common.close"))));
        return;
      }
      const q = parent.recoverQuestion();
      let typed = "";
      const disp = h("div", { class: "g-lm-display", "aria-live": "polite", "aria-label": t("lm.ui.yourAnswer") }, " ");
      const live = h("div", { class: "g-lm-live", "aria-live": "assertive", role: "status" });
      const type = (k: string) => { haptics.tap(); typed = k === "⌫" ? typed.slice(0, -1) : (typed + k).slice(0, 5); disp.textContent = typed || " "; };
      const check = () => {
        if (!typed) return;
        const r = parent.recoverWith(Number(typed));
        if (r.ok) { haptics.success(); close(true); return; }
        haptics.warning();
        live.textContent = r.locked ? t("pm.forgot.locked") : t("pm.forgot.wrong", { n: 3 - parent.data.recover.fails });
        setTimeout(render, r.locked ? 0 : 900);
      };
      body.replaceChildren(
        h("p", null, t("pm.forgot.text")),
        h("p", { class: "g-pm-forgot-q" }, `${q.a} × ${q.b} = ?`), disp, live,
        h("div", { class: "g-lm-pad" }, ...["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((k) => h("button", { class: "g-lm-key", onclick: () => type(k) }, k)),
          h("button", { class: "g-lm-key g-lm-del", "aria-label": t("lm.ui.delete"), onclick: () => type("⌫") }, "⌫"),
          h("button", { class: "g-lm-key g-lm-ok", "aria-label": t("lm.ui.check"), onclick: check }, "✓")),
        h("div", { class: "g-actions" }, h("button", { class: "g-btn g-btn-block", onclick: () => close(false) }, t("common.close"))));
    };
    render();
    where.appendChild(overlay);
  });
}

// ---------- round screens ----------
const kindKey = (kind: RoundKind) => (kind === "warmup" ? "warmup" : "check");

function yearPicker(where: HTMLElement, current: Year): Promise<Year | null> {
  return new Promise((resolve) => {
    const close = (y: Year | null) => { overlay.remove(); resolve(y); };
    const overlay = h("div", { class: "g-overlay g-lm-intro g-pm-years", role: "dialog", "aria-modal": "true", "aria-label": t("lm.set.year") },
      h("div", { class: "g-modal" }, h("h2", null, t("lm.set.year")),
        h("div", { class: "g-lm-years" }, ...YEARS.map((y) => h("button", { class: "g-btn g-lm-year", "aria-pressed": String(y === current), onclick: () => { haptics.tap(); close(y); } },
          h("b", null, t(y === 0 ? "lm.year.reception" : "lm.year.n", { n: y })), h("small", null, t("lm.year.age", { a: YEAR_AGES[y][0], b: YEAR_AGES[y][1] }))))),
        h("div", { class: "g-actions" }, h("button", { class: "g-btn g-btn-block", onclick: () => close(null) }, t("common.close")))));
    where.appendChild(overlay);
  });
}

const grownUpBtn = (onOk: () => void) => h("button", { class: "g-btn g-pm-grownup", "aria-label": t("pm.ui.grownUpLabel"), onclick: async (e: Event) => {
  const where = (e.currentTarget as HTMLElement).closest(".g-overlay")?.parentElement ?? root();
  if (await grownUp(where as HTMLElement, t("pm.ui.skipPin"))) onOk();
} }, `🔑 ${t("pm.ui.grownUp")}`);

const presenter: ParentPresenter = {
  intro: ({ kind, size }) => new Promise((resolve) => {
    const where = root();
    const yearChip = h("button", { class: "g-btn g-pm-year" });
    const paintYear = () => { yearChip.replaceChildren(h("span", null, yearLabel(parent.data.year)), h("small", null, t("pm.ui.change"))); };
    paintYear();
    yearChip.addEventListener("click", async () => {
      if (parent.hasPin && !(await grownUp(where))) return;
      const y = await yearPicker(where, parent.data.year);
      if (y != null) { parent.set({ year: y, yearSet: true }); paintYear(); }
    });
    const close = (v: "start" | "skip") => { overlay.remove(); resolve(v); };
    const start = h("button", { class: "g-btn g-btn-primary g-btn-lg g-btn-block", onclick: () => { haptics.tap(); parent.set({ yearSet: true }); close("start"); } }, t(`pm.${kindKey(kind)}.start`));
    const overlay = h("div", { class: "g-overlay g-lm g-pm", role: "dialog", "aria-modal": "true", "aria-labelledby": "g-pm-title" },
      h("div", { class: "g-lm-card g-pm-card" },
        h("div", { class: "g-pm-art", "aria-hidden": "true" }, kind === "warmup" ? "🧠 ✏️ 🎮" : "⏸️ 🧮 🎮"),
        h("h2", { id: "g-pm-title" }, t(`pm.${kindKey(kind)}.title`)),
        h("p", { class: "g-pm-lead" }, t(`pm.${kindKey(kind)}.text`, { n: size })),
        h("div", { class: "g-pm-dots-preview", "aria-hidden": "true" }, ...Array.from({ length: size }, (_, i) => h("i", null, String(i + 1)))),
        yearChip, start, grownUpBtn(() => close("skip"))));
    where.appendChild(overlay);
    speak(t(`pm.${kindKey(kind)}.text`, { n: size }));
    setTimeout(() => start.focus(), 50);
  }),

  question: (q, { kind, index, total, results }) => new Promise((resolve) => {
    let result: { firstTry: boolean; given: string } | null = null, skipped = false;
    const footer = grownUpBtn(() => { skipped = true; ov.remove(); resolve("skip"); });
    const ov = presentQuestion(q, {
      parent: root(),
      progress: { results, total },
      badge: t(`pm.${kindKey(kind)}.badge`, { n: index + 1, t: total }),
      onResult: (firstTry, given) => { result = { firstTry, given: firstTry ? "" : given }; },
      footer,
      onClose: () => { if (!skipped) resolve(result ?? { firstTry: false, given: "" }); },
    });
    ov.classList.add("g-pm-q");
  }),

  end: ({ kind, score, total, again, capped }) => new Promise((resolve) => {
    const where = root();
    const passed = !again && !capped;
    const close = () => { overlay.remove(); resolve(); };
    const title = again ? t("pm.end.again") : capped ? t("pm.end.capped") : t(`pm.end.${kindKey(kind)}`);
    const go = h("button", { class: "g-btn g-btn-primary g-btn-lg g-btn-block", onclick: () => { haptics.tap(); close(); } }, again ? t("pm.end.more", { n: total }) : t("pm.end.play"));
    const overlay = h("div", { class: "g-overlay g-lm g-pm", role: "dialog", "aria-modal": "true", "aria-labelledby": "g-pm-end-title" },
      h("div", { class: "g-lm-card g-pm-card g-pm-end" },
        h("div", { class: "g-pm-score", "aria-hidden": "true" }, h("b", null, String(score)), h("span", null, `/ ${total}`)),
        h("h2", { id: "g-pm-end-title" }, title),
        h("p", { class: "g-pm-lead", role: "status", "aria-live": "polite" }, t(again ? "pm.end.againText" : "pm.end.text", { s: score, t: total })),
        go));
    where.appendChild(overlay);
    if (passed) { haptics.success(); synth.arp(659, [0, 4, 7, 12, 16], 0.08, { gain: 0.12, dur: 0.3, type: "sine" }); if (!reduced()) confetti(overlay, { count: 120 }); }
    speak(title);
    setTimeout(() => go.focus(), 50);
  }),
};
parent.presenter = presenter;

// ---------- Parent area ----------
function seg<V extends string | number>(label: string, options: [V, string][], value: V, onPick: (v: V) => void) {
  return h("div", { class: "g-row g-row-stack" }, h("div", { class: "g-row-label" }, label),
    h("div", { class: "g-seg g-lm-seg", role: "group", "aria-label": label },
      ...options.map(([v, l]) => h("button", { "aria-pressed": String(v === value), onclick: () => { haptics.tap(); onPick(v); } }, l))));
}
function toggle(label: string, value: boolean, onChange: (v: boolean) => void, sub?: string, disabled = false) {
  const input = h("input", { type: "checkbox", class: "g-toggle", role: "switch", "aria-label": label });
  input.checked = value; input.disabled = disabled;
  input.addEventListener("change", () => { haptics.tap(); onChange(input.checked); });
  return h("label", { class: "g-row" }, h("div", null, h("div", { class: "g-row-label" }, label), sub ? h("div", { class: "g-row-sub" }, sub) : null), input);
}

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back */ }
  try {
    const ta = h("textarea", { style: "position:fixed;opacity:0" }) as HTMLTextAreaElement;
    ta.value = text; document.body.append(ta); ta.select();
    const ok = document.execCommand("copy"); ta.remove(); return ok;
  } catch { return false; }
}

/** The report section (today / this week). */
function reportSection(span: "today" | "week", onSpan: (s: "today" | "week") => void, rebuild: () => void, area: HTMLElement): HTMLElement[] {
  const today = dateKey(new Date(parent.now()));
  const s = summarize(parent.data.report, today, span);
  const stat = (v: string, label: string) => h("div", null, h("b", null, v), h("small", null, label));
  const bars = s.topics.slice(0, 12).map((x) => h("div", { class: `g-pm-bar${s.weakest.includes(x.topic) ? " weak" : ""}` },
    h("div", { class: "g-pm-bar-label" }, h("span", null, topicName(x.topic)), h("span", null, `${x.c}/${x.a} · ${x.pct}%`)),
    h("div", { class: "g-pm-bar-track", role: "img", "aria-label": `${topicName(x.topic)} ${x.pct}%` }, h("i", { style: `width:${Math.max(4, x.pct)}%` }))));
  const share = h("button", { class: "g-btn g-btn-block", onclick: async () => {
    const text = reportText(s, { game: document.title || parent.game, span: t(`pm.report.${span}`), t, topic: topicName });
    toast(area, (await copyText(text)) ? t("pm.report.copied") : t("pm.report.copyFailed"));
  } }, h("span", { html: icon("share") }), t("pm.report.share"));
  const reset = holdButton(t("pm.report.resetHold"), 1500, () => { parent.resetReport(); toast(area, t("pm.report.resetDone")); rebuild(); });
  return [
    h("div", { class: "g-section-title" }, t("pm.report.title")),
    h("div", { class: "g-card g-pm-report" },
      seg(t("pm.report.span"), [["today", t("pm.report.today")], ["week", t("pm.report.week")]], span, onSpan),
      h("div", { class: "g-lm-stats g-pm-stats" },
        stat(fmtDuration(s.playMs, t), t("pm.report.play")), stat(String(s.warmups), t("pm.report.warmups")), stat(String(s.checkpoints), t("pm.report.checkpoints"))),
      h("div", { class: "g-lm-stats g-pm-stats" },
        stat(String(s.answered), t("pm.report.answered")), stat(s.answered ? `${s.pct}%` : "—", t("pm.report.correct")), stat(String(s.streak), t("pm.report.streak"))),
      s.skips || s.capped ? h("p", { class: "g-row-sub g-pm-flags" }, [s.skips ? t("pm.report.skipsN", { n: s.skips }) : "", s.capped ? t("pm.report.cappedN", { n: s.capped }) : ""].filter(Boolean).join(" · ")) : null,
      s.topics.length ? h("div", { class: "g-pm-bars" }, h("div", { class: "g-row-label" }, t("pm.report.topics")), ...bars) : h("p", { class: "g-row-sub" }, t("pm.report.empty")),
      s.weakest.length ? h("p", { class: "g-pm-weak" }, t("pm.report.weakest", { list: s.weakest.map(topicName).join(", ") })) : null,
      s.wrong.length ? h("div", { class: "g-pm-wrong" }, h("div", { class: "g-row-label" }, t("pm.report.wrong")),
        h("ol", null, ...s.wrong.map((w) => h("li", null, h("span", null, w.prompt), h("small", null, t("pm.report.answered2", { g: w.given || "—", a: w.answer })))))) : null,
      share,
      h("div", { class: "g-row g-row-stack" }, h("div", { class: "g-row-label" }, t("pm.report.reset")), reset)),
  ];
}

/** Open the Parent area (from Settings): PIN (or the hold gate before a PIN exists), then settings + report. */
export async function openParentArea(where: HTMLElement = root(), onClose?: () => void, o: { verified?: boolean } = {}) {
  // DreamPick TV: `verified` skips the second check when the Grown-ups panel was already opened through grownUp()
  if (!o.verified && !(await grownUp(where))) return;
  let span: "today" | "week" = "today";
  const scroll = h("div", { class: "g-scroll g-pm-area-body" });
  const area = h("div", { class: "g-overlay g-pm-area", role: "dialog", "aria-modal": "true", "aria-labelledby": "g-pm-area-title" },
    h("div", { class: "g-screen" },
      h("div", { class: "g-topbar" },
        h("button", { class: "g-icon-btn", "aria-label": t("common.back"), onclick: () => { area.remove(); onClose?.(); }, html: icon("back") }),
        h("h1", { id: "g-pm-area-title" }, t("pm.area.title")),
        h("div", { class: "g-spacer" })),
      scroll));
  const build = () => {
    const d = parent.data;
    const yearSel = h("select", { class: "g-select g-lm-select", "aria-label": t("lm.set.year") }, ...YEARS.map((y) => h("option", { value: String(y), selected: d.year === y }, yearLabel(y))));
    yearSel.addEventListener("change", () => { parent.set({ year: Number(yearSel.value) as Year, yearSet: true }); build(); });
    const pinRows = d.pin
      ? [h("button", { class: "g-row g-pm-rowbtn", onclick: async () => { if (await pinPad(area, { mode: "set" })) { toast(area, t("pm.pin.saved")); build(); } } }, h("div", { class: "g-row-label" }, t("pm.pin.change")), h("span", { html: icon("chevron") })),
        h("button", { class: "g-row g-pm-rowbtn", onclick: () => { parent.clearPin(); toast(area, t("pm.pin.removed")); build(); } }, h("div", { class: "g-row-label" }, t("pm.pin.remove")), h("span", { html: icon("chevron") }))]
      : [h("button", { class: "g-row g-pm-rowbtn", onclick: async () => { if (await pinPad(area, { mode: "set" })) { toast(area, t("pm.pin.saved")); build(); } } }, h("div", null, h("div", { class: "g-row-label" }, t("pm.pin.set")), h("div", { class: "g-row-sub" }, t("pm.pin.setSub"))), h("span", { html: icon("chevron") }))];
    scroll.replaceChildren(
      h("p", { class: "g-pm-note" }, t("pm.area.intro")),
      h("div", { class: "g-card" },
        toggle(t("pm.set.on"), d.on, (v) => { parent.set({ on: v }); build(); }, t("pm.set.onSub")),
        ...(d.on ? [
          h("div", { class: "g-row g-row-stack" }, h("div", { class: "g-row-label" }, t("lm.set.year")), yearSel),
          seg(t("pm.set.rule"), PASS_RULES.map((r) => [r, r ? t("pm.set.ruleN", { n: r }) : t("pm.set.ruleFinish")] as [PassRule, string]), d.rule, (v) => { parent.set({ rule: v }); build(); }),
          seg(t("pm.set.interval"), ([20, 30, 45, 60] as const).map((m) => [m, t("pm.dur.m", { m })] as [20 | 30 | 45 | 60, string]), d.interval, (v) => { parent.set({ interval: v }); build(); }),
          seg(t("pm.set.size"), ([5, 10, 15] as const).map((n) => [n, String(n)] as [5 | 10 | 15, string]), d.size, (v) => { parent.set({ size: v }); build(); }),
          seg(t("lm.set.mix"), [["maths", t("lm.set.maths")], ["mix", t("lm.set.mixed")]], learning.data.mix, (v) => { learning.set({ mix: v as "maths" | "mix" }); build(); }),
          ...(typeof speechSynthesis !== "undefined" ? [toggle(t("lm.set.speak"), learning.data.speak, (v) => learning.set({ speak: v }))] : []),
        ] : [])),
      h("div", { class: "g-section-title" }, t("pm.pin.section")),
      h("div", { class: "g-card" }, ...pinRows,
        toggle(t("pm.set.lock"), d.lockSettings, (v) => { parent.set({ lockSettings: v }); build(); }, t(d.pin ? "pm.set.lockSub" : "pm.set.lockNeedsPin"), !d.pin)),
      ...reportSection(span, (s) => { span = s; build(); }, build, area),
      h("p", { class: "g-pm-note" }, t("pm.area.local")));
  };
  build();
  where.appendChild(area);
}

// ---------- Settings rows ----------
/** The "Parent mode" row for the shared settings screen (opens the Parent area). */
export function parentSection(rebuild: () => void): HTMLElement[] {
  if (!parent.ready) return [];
  const d = parent.data;
  return [h("div", { class: "g-card" },
    h("button", { class: "g-row g-pm-rowbtn", onclick: () => void openParentArea(root(), rebuild) },
      h("div", null, h("div", { class: "g-row-label" }, t("pm.area.title")), h("div", { class: "g-row-sub" }, d.on ? t("pm.set.summary", { n: d.size, m: d.interval }) : t("pm.set.off"))),
      h("span", { class: "g-pm-state" }, d.on ? t("pm.set.onShort") : t("pm.set.offShort")), h("span", { html: icon("chevron") })))];
}

/** Locked settings (lock settings + PIN): a single row that asks for the PIN, instead of the protected rows. */
export function lockedRow(rebuild: () => void): HTMLElement {
  return h("button", { class: "g-row g-pm-rowbtn g-pm-locked", onclick: async () => { if (await pinPad(root(), { mode: "check" })) rebuild(); } },
    h("div", null, h("div", { class: "g-row-label" }, `🔒 ${t("pm.lock.title")}`), h("div", { class: "g-row-sub" }, t("pm.lock.sub"))), h("span", { html: icon("chevron") }));
}
