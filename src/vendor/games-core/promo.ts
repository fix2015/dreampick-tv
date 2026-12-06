// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** "More from us": a small card for our own apps on a game's result sheet, every `every`-th finished round.
 *  The list comes from a static JSON on our site (no identifiers, no cookies, nothing sent about the player) and is
 *  cached on the device; with no network the last list, or the game's built-in list, is used. Tapping the card opens
 *  the store page only after the parental gate. Hidden in `?shots` (unless the URL also has `promo`). */
import { Capacitor } from "@capacitor/core";
import { h } from "./dom";
import { getLang, type Lang } from "./i18n";
import { openExternal } from "./parentalGate";
import { createStore } from "./storage";

export interface PromoApp {
  id: string;
  name: string;
  /** One line for grown-ups, per language (English is the fallback). */
  text: Partial<Record<Lang, string>> & { en: string };
  /** Bundled path (`promo/x.png`) or an https URL on probooking.app. */
  icon: string;
  /** App Store numeric id. */
  ios?: string;
  /** Google Play package name. */
  android?: string;
}

const LABEL: Record<Lang, string> = { en: "For grown-ups", pl: "Dla dorosłych", uk: "Для дорослих", es: "Para adultos", de: "Für Erwachsene" };
const REFRESH_MS = 6 * 3600_000;

let cfg: { self: string; url: string; fallback: PromoApp[]; every: number } | null = null;
const store = createStore<{ list: PromoApp[] | null; shown: number; fetched: number }>("promo", { list: null, shown: 0, fetched: 0 });

const flag = (k: string) => typeof location !== "undefined" && new URLSearchParams(location.search).has(k);
const off = () => !cfg || (flag("shots") && !flag("promo"));

const ID = /^[a-z0-9-]{1,40}$/, IOS = /^\d{6,12}$/, PKG = /^[a-zA-Z][\w.]{2,100}$/;
const ICON = /^(promo\/[\w-]+\.(png|jpg|webp)|https:\/\/([\w-]+\.)*probooking\.app\/[\w./-]+\.(png|jpg|webp))$/;
const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() && v.length <= max ? v.trim() : null);

/** Keep only well-formed entries from the remote file (it is data from the network: never trusted as-is). */
export function parsePromo(raw: unknown): PromoApp[] | null {
  const arr = Array.isArray(raw) ? raw : (raw as { apps?: unknown })?.apps;
  if (!Array.isArray(arr)) return null;
  const out: PromoApp[] = [];
  for (const a of arr.slice(0, 12)) {
    if (!a || typeof a !== "object") continue;
    const o = a as Record<string, unknown>;
    const id = str(o.id, 40), name = str(o.name, 60), icon = str(o.icon, 200), tx = o.text as Record<string, unknown> | undefined;
    const en = str(tx?.en, 120);
    if (!id || !ID.test(id) || !name || !icon || !ICON.test(icon) || !en) continue;
    const text: PromoApp["text"] = { en };
    for (const l of ["pl", "uk", "es", "de"] as const) { const v = str(tx?.[l], 120); if (v) text[l] = v; }
    const ios = typeof o.ios === "string" && IOS.test(o.ios) ? o.ios : undefined;
    const android = typeof o.android === "string" && PKG.test(o.android) ? o.android : undefined;
    if (ios || android) out.push({ id, name, text, icon, ios, android });
  }
  return out;
}

async function refresh() {
  if (!cfg || Date.now() - store.get().fetched < REFRESH_MS) return;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(cfg.url, { signal: ctl.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
    if (!r.ok) return;
    const list = parsePromo(await r.json());
    if (list) store.set({ list, fetched: Date.now() });
  } catch { /* offline: keep the cached or built-in list */ } finally { clearTimeout(timer); }
}

/** Call once at boot. `self` is this game's id (never promoted to itself). */
export async function initPromo(o: { self: string; url: string; fallback: PromoApp[]; every?: number }) {
  cfg = { every: 2, ...o };
  await store.load();
  if (!off()) void refresh();
}

function link(a: PromoApp): string | null {
  if (Capacitor.getPlatform() === "android") return a.android ? `https://play.google.com/store/apps/details?id=${a.android}` : null;
  return a.ios ? `https://apps.apple.com/app/id${a.ios}` : null;
}

/** The apps this device can be sent to (remote list, else built-in), minus this game. */
export function promoApps(): PromoApp[] {
  if (!cfg) return [];
  return (store.get().list ?? cfg.fallback).filter((a) => a.id !== cfg!.self && link(a));
}

/** A card for the result sheet after round number `round` (1-based count of finished rounds), or null. */
export function promoCard(parent: HTMLElement, round: number): HTMLElement | null {
  if (off() || round < 1 || round % cfg!.every !== 0) return null;
  const apps = promoApps();
  if (!apps.length) return null;
  const shown = store.get().shown, app = apps[shown % apps.length], url = link(app)!;
  store.set({ shown: shown + 1 });
  const lang = getLang();
  const img = h("img", { class: "g-promo-icon", src: app.icon, alt: "", width: "52", height: "52", loading: "lazy" }) as HTMLImageElement;
  img.onerror = () => img.remove();
  return h("button", { class: "g-promo", type: "button", "aria-label": `${app.name}. ${app.text[lang] ?? app.text.en}`, onclick: () => void openExternal(parent, url) },
    img,
    h("span", { class: "g-promo-body" },
      h("span", { class: "g-promo-label" }, LABEL[lang] ?? LABEL.en),
      h("span", { class: "g-promo-name" }, app.name),
      h("span", { class: "g-promo-text" }, app.text[lang] ?? app.text.en)),
    h("span", { class: "g-promo-go", "aria-hidden": "true" }, "›"));
}
