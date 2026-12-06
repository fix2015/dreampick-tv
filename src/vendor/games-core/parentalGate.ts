// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Parental gate: any outbound link must be confirmed by holding a button for 3 s. */
import { Capacitor } from "@capacitor/core";
import { h } from "./dom";
import { t } from "./i18n";
import { haptics } from "./haptics";

/** A button that fires `onDone` only after being held for `ms`. Progress is shown as a fill. */
export function holdButton(label: string, ms: number, onDone: () => void, cls = "g-btn g-hold") {
  const btn = h("button", { class: cls, type: "button" }, h("span", null, label));
  let start = 0, raf = 0;
  const tick = () => {
    const p = Math.min(1, (performance.now() - start) / ms);
    btn.style.setProperty("--hold", String(p));
    if (p >= 1) { stop(); haptics.success(); onDone(); return; }
    raf = requestAnimationFrame(tick);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; btn.style.setProperty("--hold", "0"); };
  btn.addEventListener("pointerdown", (e) => { e.preventDefault(); start = performance.now(); haptics.tap(); raf = requestAnimationFrame(tick); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, stop));
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
  return btn;
}

/** Show the gate over `parent`; resolves true if the grown-up held for 3 s, false if closed. `text` replaces the default
 *  "opens a page outside the app" line (Parent mode uses it for "grown-ups only"). */
export function parentalGate(parent: HTMLElement, o: { text?: string } = {}): Promise<boolean> {
  return new Promise((resolve) => {
    const close = (ok: boolean) => { overlay.remove(); resolve(ok); };
    const overlay = h("div", { class: "g-overlay", role: "dialog", "aria-modal": "true", "aria-label": t("gate.title") },
      h("div", { class: "g-modal" },
        h("h2", { style: "font-size:24px" }, t("gate.title")),
        h("p", null, o.text ?? t("gate.text")),
        h("div", { class: "g-actions" },
          holdButton(t("gate.hold"), 3000, () => close(true), "g-btn g-btn-primary g-hold"),
          h("button", { class: "g-btn", onclick: () => close(false) }, t("common.close")))));
    parent.appendChild(overlay);
  });
}

/** Open an external URL in the system browser — only after the parental gate. */
export async function openExternal(parent: HTMLElement, url: string) {
  if (!(await parentalGate(parent))) return false;
  // DreamPick TV: native opens the system browser / store via @capacitor/browser; web opens a new tab
  if (Capacitor.isNativePlatform()) {
    const { Browser } = await import("@capacitor/browser");
    await Browser.open({ url });
  } else window.open(url, "_blank", "noopener");
  return true;
}
