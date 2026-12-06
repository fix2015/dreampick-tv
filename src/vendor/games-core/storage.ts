// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Key/value persistence. Vendored from games-template core, adapted for DreamPick TV: it uses localStorage (like the
 *  rest of DreamPick) instead of @capacitor/preferences, so no extra native plugin is needed. Keys get a `dp_core.`
 *  prefix. Values are cached in memory after `load()` so reads are synchronous during play. */
const PREFIX = "dp_core.";

function read(key: string): string | null {
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}
function write(key: string, value: string) {
  try { localStorage.setItem(PREFIX + key, value); } catch { /* storage full / unavailable */ }
}

export class Store<T extends object> {
  private data: T;
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private key: string;
  private defaults: T;

  constructor(key: string, defaults: T) { this.key = key; this.defaults = defaults; this.data = structuredClone(defaults); }

  async load(): Promise<T> {
    try {
      const value = read(this.key);
      if (value) this.data = { ...structuredClone(this.defaults), ...JSON.parse(value) };
    } catch { /* first launch or corrupt value → defaults */ }
    return this.data;
  }

  get(): T { return this.data; }

  set(patch: Partial<T>) {
    this.data = { ...this.data, ...patch };
    this.scheduleSave();
    return this.data;
  }

  /** Mutate in place then persist. */
  update(fn: (d: T) => void) { fn(this.data); this.scheduleSave(); return this.data; }

  private scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 150);
  }

  async flush() {
    clearTimeout(this.saveTimer);
    write(this.key, JSON.stringify(this.data));
  }

  async reset() { this.data = structuredClone(this.defaults); await this.flush(); }
}

// Persist before the app is backgrounded / the tab closes.
const stores: Store<object>[] = [];
export function createStore<T extends object>(key: string, defaults: T) {
  const s = new Store(key, defaults);
  stores.push(s as unknown as Store<object>);
  return s;
}
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.hidden) stores.forEach((s) => s.flush()); });
}
if (typeof window !== "undefined") window.addEventListener("pagehide", () => stores.forEach((s) => s.flush()));
