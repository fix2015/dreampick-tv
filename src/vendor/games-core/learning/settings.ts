// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Learning mode rows for the shared settings screen (core renderSettings adds them automatically once
 *  `learning.init()` has run), the first-time explainer with the year picker, and the Progress card. */
import { h, toast } from "../dom";
import { t } from "../i18n";
import { haptics } from "../haptics";
import { holdButton } from "../parentalGate";
import { learning } from "./controller";
import { YEARS, YEAR_AGES, type Year } from "./types";

export const yearLabel = (y: Year | -1) => (y < 0 ? t("lm.year.fun") : t("lm.year.withAge", { y: t(y === 0 ? "lm.year.reception" : "lm.year.n", { n: y }), a: YEAR_AGES[y as Year][0], b: YEAR_AGES[y as Year][1] }));

/** One-screen explainer + year picker: shown the first time Learning mode is switched on in Settings, and (because it
 *  is on by default) before the very first question — then "No questions, thanks" turns it off. */
export function showLearningIntro(parent: HTMLElement, onDone: (picked: boolean) => void, o: { beforeQuestion?: boolean } = {}) {
  const close = (picked: boolean) => { overlay.remove(); onDone(picked); };
  const pick = (y: Year | -1) => () => { haptics.tap(); learning.set({ year: y, on: y >= 0, introSeen: true }); close(true); };
  const decline = () => { haptics.tap(); if (o.beforeQuestion) learning.set({ on: false, introSeen: true }); close(false); };
  const overlay = h("div", { class: "g-overlay g-lm-intro", role: "dialog", "aria-modal": "true", "aria-label": t("lm.set.title") },
    h("div", { class: "g-modal" },
      h("div", { class: "g-lm-intro-art", "aria-hidden": "true" }, "✏️ 🧮 🔤"),
      h("h2", null, t("lm.intro.title")),
      h("p", null, t(o.beforeQuestion ? "lm.intro.textFirst" : "lm.intro.text")),
      h("div", { class: "g-lm-years" }, ...YEARS.map((y) => h("button", { class: "g-btn g-lm-year", onclick: pick(y) },
        h("b", null, t(y === 0 ? "lm.year.reception" : "lm.year.n", { n: y })), h("small", null, t("lm.year.age", { a: YEAR_AGES[y][0], b: YEAR_AGES[y][1] }))))),
      h("div", { class: "g-actions" }, h("button", { class: "g-btn g-btn-block", onclick: decline }, t(o.beforeQuestion ? "lm.intro.noThanks" : "lm.intro.notNow")))));
  parent.appendChild(overlay);
  return overlay;
}

learning.introPresenter = (parent, onDone) => { showLearningIntro(parent, onDone, { beforeQuestion: true }); };

const seg = <V extends string | number>(label: string, options: [V, string][], value: V, onPick: (v: V) => void) =>
  h("div", { class: "g-row g-row-stack" }, h("div", { class: "g-row-label" }, label),
    h("div", { class: "g-seg g-lm-seg", role: "group", "aria-label": label },
      ...options.map(([v, l]) => h("button", { "aria-pressed": String(v === value), onclick: () => { haptics.tap(); onPick(v); } }, l))));

function toggle(label: string, value: boolean, onChange: (v: boolean) => void, sub?: string) {
  const input = h("input", { type: "checkbox", class: "g-toggle", role: "switch", "aria-label": label });
  input.checked = value;
  input.addEventListener("change", () => { haptics.tap(); onChange(input.checked); });
  return h("label", { class: "g-row" }, h("div", null, h("div", { class: "g-row-label" }, label), sub ? h("div", { class: "g-row-sub" }, sub) : null), input);
}

/** Section title + cards for the settings screen; `rebuild` re-renders the screen after a change. */
export function learningSection(root: HTMLElement, rebuild: () => void): HTMLElement[] {
  if (!learning.ready) return [];
  const d = learning.data;
  const rows: HTMLElement[] = [
    toggle(t("lm.set.title"), d.on, (v) => {
      if (v && !d.introSeen) { showLearningIntro(document.getElementById("app") ?? root, () => rebuild()); return; }
      learning.set({ on: v }); rebuild();
    }, t("lm.set.sub")),
  ];
  if (d.on) {
    const sel = h("select", { class: "g-select g-lm-select", "aria-label": t("lm.set.year") },
      ...([...YEARS, -1] as (Year | -1)[]).map((y) => h("option", { value: String(y), selected: d.year === y }, yearLabel(y))));
    sel.addEventListener("change", () => { learning.set({ year: Number(sel.value) as Year | -1 }); rebuild(); });
    rows.push(h("div", { class: "g-row g-row-stack" }, h("div", { class: "g-row-label" }, t("lm.set.year")), sel));
    rows.push(seg(t("lm.set.often"), [[1, t("lm.set.every1")], [2, t("lm.set.every2")], [3, t("lm.set.every3")]], d.every, (v) => { learning.set({ every: v as 1 | 2 | 3 }); rebuild(); }));
    rows.push(seg(t("lm.set.mix"), [["maths", t("lm.set.maths")], ["mix", t("lm.set.mixed")]], d.mix, (v) => { learning.set({ mix: v as "maths" | "mix" }); rebuild(); }));
    if (typeof speechSynthesis !== "undefined") rows.push(toggle(t("lm.set.speak"), d.speak, (v) => learning.set({ speak: v })));
  }
  const out = [h("div", { class: "g-section-title" }, t("lm.set.section")), h("div", { class: "g-card" }, ...rows)];
  const s = d.stats;
  if (s.answered > 0) {
    const topics = Object.entries(s.topics).sort((a, b) => b[1].a - a[1].a).slice(0, 8);
    const reset = holdButton(t("lm.set.resetHold"), 1500, () => { learning.resetProgress(); toast(root, t("lm.set.resetDone")); rebuild(); });
    out.push(h("div", { class: "g-section-title" }, t("lm.set.progress")), h("div", { class: "g-card g-lm-progress" },
      h("div", { class: "g-lm-stats" },
        h("div", null, h("b", null, String(s.answered)), h("small", null, t("lm.set.answered"))),
        h("div", null, h("b", null, `${Math.round((100 * s.correct) / s.answered)}%`), h("small", null, t("lm.set.correct"))),
        h("div", null, h("b", null, `${s.streak}`), h("small", null, t("lm.set.streak", { b: s.best })))),
      ...topics.map(([k, v]) => h("div", { class: "g-row g-lm-topic" }, h("div", { class: "g-row-label" }, t(`lm.topic.${k}`)), h("span", null, `${v.c}/${v.a}`))),
      h("div", { class: "g-row g-row-stack" }, h("div", { class: "g-row-label" }, t("lm.set.reset")), reset)));
  }
  return out;
}
