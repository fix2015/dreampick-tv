// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Haptics. Vendored from games-template core, adapted for DreamPick TV: DreamPick does not ship @capacitor/haptics,
 *  so this keeps the same API and only uses the web Vibration API where it exists (Android WebView / Chrome). */
let enabled = true;
const buzz = (ms: number | number[]) => {
  try { if (enabled && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(ms); } catch { /* not allowed */ }
};

export const haptics = {
  setEnabled(v: boolean) { enabled = v; },
  tap: () => buzz(8),
  medium: () => buzz(15),
  heavy: () => buzz(25),
  success: () => buzz([10, 40, 10]),
  warning: () => buzz([20, 60, 20]),
  error: () => buzz([30, 60, 30]),
  pattern(steps: ("light" | "medium" | "heavy")[], gapMs = 80) {
    const len = { light: 8, medium: 15, heavy: 25 };
    buzz(steps.flatMap((s, i) => (i ? [gapMs, len[s]] : [len[s]])));
  },
};
