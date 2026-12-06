// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Question visuals as SVG / emoji markup, coloured with the game's own tokens (currentColor, --accent, --text-2) so
 *  they match each game in light and dark. */
import type { Visual } from "./types";

const svg = (w: number, h: number, body: string, label = "") => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"${label ? ` aria-label="${label}"` : ' aria-hidden="true"'} class="g-lm-svg">${body}</svg>`;
const A = "var(--accent)", T = "currentColor", S = "var(--text-2)";

const SHAPE: Record<string, string> = {
  circle: `<circle cx="60" cy="60" r="44"/>`,
  square: `<rect x="18" y="18" width="84" height="84" rx="4"/>`,
  rectangle: `<rect x="8" y="30" width="104" height="60" rx="4"/>`,
  triangle: `<path d="M60 14 108 100H12Z"/>`,
  star: `<path d="M60 10l13 32 34 2-26 22 9 34-30-19-30 19 9-34-26-22 34-2z"/>`,
  heart: `<path d="M60 104C24 80 10 60 10 40a24 24 0 0 1 50-10 24 24 0 0 1 50 10c0 20-14 40-50 64z"/>`,
  pentagon: `<path d="M60 10l48 35-18 58H30L12 45z"/>`,
  hexagon: `<path d="M34 14h52l26 46-26 46H34L8 60z"/>`,
  oval: `<ellipse cx="60" cy="60" rx="52" ry="34"/>`,
};

function fraction(shape: "circle" | "bar", parts: number, shaded: number) {
  let out = "";
  if (shape === "circle") {
    for (let i = 0; i < parts; i++) {
      const a0 = (i / parts) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / parts) * Math.PI * 2 - Math.PI / 2;
      const p = (a: number) => `${(60 + Math.cos(a) * 46).toFixed(1)} ${(60 + Math.sin(a) * 46).toFixed(1)}`;
      out += `<path d="M60 60L${p(a0)}A46 46 0 0 1 ${p(a1)}Z" fill="${i < shaded ? A : "none"}" stroke="${T}" stroke-width="3"/>`;
    }
    return svg(120, 120, out);
  }
  const w = 200 / parts;
  for (let i = 0; i < parts; i++) out += `<rect x="${10 + i * w}" y="20" width="${w}" height="50" fill="${i < shaded ? A : "none"}" stroke="${T}" stroke-width="3"/>`;
  return svg(220, 90, out);
}

function clock(h: number, m: number) {
  let ticks = "";
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ticks += `<text x="${(70 + Math.cos(a) * 48).toFixed(1)}" y="${(70 + Math.sin(a) * 48 + 6).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="800" fill="${T}">${i}</text>`;
  }
  const ha = (((h % 12) + m / 60) / 12) * 360, ma = (m / 60) * 360;
  return svg(140, 140, `<circle cx="70" cy="70" r="64" fill="var(--surface-solid)" stroke="${T}" stroke-width="4"/>${ticks}
    <line x1="70" y1="70" x2="70" y2="38" stroke="${T}" stroke-width="7" stroke-linecap="round" transform="rotate(${ha} 70 70)"/>
    <line x1="70" y1="70" x2="70" y2="18" stroke="${A}" stroke-width="4" stroke-linecap="round" transform="rotate(${ma} 70 70)"/>
    <circle cx="70" cy="70" r="5" fill="${T}"/>`);
}

function coins(cs: number[], unit: string) {
  const r = (v: number) => (v >= 50 ? 26 : v >= 10 ? 22 : 18);
  let x = 6, out = "";
  for (const v of cs) {
    const rr = r(v);
    out += `<circle cx="${x + rr}" cy="34" r="${rr}" fill="${v >= 10 ? "#d9dde3" : "#d79a5b"}" stroke="${S}" stroke-width="2"/><text x="${x + rr}" y="40" text-anchor="middle" font-size="${rr > 20 ? 15 : 13}" font-weight="900" fill="#2a2a2a">${v}${unit}</text>`;
    x += rr * 2 + 6;
  }
  return svg(x, 68, out);
}

function rect(w: number, h: number, unit: string) {
  const k = Math.min(200 / w, 110 / h, 18), W = w * k, H = h * k;
  return svg(W + 70, H + 50, `<rect x="35" y="12" width="${W}" height="${H}" fill="color-mix(in srgb, ${A} 22%, transparent)" stroke="${T}" stroke-width="3"/>
    <text x="${35 + W / 2}" y="${H + 38}" text-anchor="middle" font-size="16" font-weight="800" fill="${T}">${w} ${unit}</text>
    <text x="28" y="${12 + H / 2 + 6}" text-anchor="end" font-size="16" font-weight="800" fill="${T}">${h} ${unit}</text>`);
}

function cuboid(l: number, w: number, h: number, unit: string) {
  const k = Math.min(16, 150 / (l + w * 0.5)), L = l * k, W = w * k * 0.5, H = h * k;
  const x = 20, y = 20 + W;
  return svg(L + W + 90, H + W + 50, `<g transform="translate(30 0)">` + `<path d="M${x} ${y}h${L}v${H}h${-L}z" fill="color-mix(in srgb, ${A} 25%, transparent)" stroke="${T}" stroke-width="2.5"/>
    <path d="M${x} ${y}l${W} ${-W}h${L}l${-W} ${W}z M${x + L} ${y}l${W} ${-W}v${H}l${-W} ${W}z" fill="color-mix(in srgb, ${A} 12%, transparent)" stroke="${T}" stroke-width="2.5"/>
    <text x="${x + L / 2}" y="${y + H + 22}" text-anchor="middle" font-size="15" font-weight="800" fill="${T}">${l} ${unit}</text>
    <text x="${x + L + W + 8}" y="${y + H / 2 - W / 2 + 5}" font-size="15" font-weight="800" fill="${T}">${h} ${unit}</text>
    <text x="${x + W / 2 - 6}" y="${y - W / 2}" text-anchor="end" font-size="15" font-weight="800" fill="${T}">${w} ${unit}</text></g>`);
}

function line(from: number, to: number, start: number, move: number) {
  const n = to - from, step = 260 / n, X = (v: number) => 20 + (v - from) * step;
  let ticks = "";
  for (let v = from; v <= to; v++) ticks += `<line x1="${X(v)}" y1="44" x2="${X(v)}" y2="${v % 5 === 0 ? 56 : 52}" stroke="${T}" stroke-width="2"/>${v % 5 === 0 ? `<text x="${X(v)}" y="74" text-anchor="middle" font-size="13" font-weight="800" fill="${T}">${v < 0 ? "−" + -v : v}</text>` : ""}`;
  return svg(300, 84, `<line x1="14" y1="48" x2="286" y2="48" stroke="${T}" stroke-width="3"/>${ticks}
    <path d="M${X(start)} 40 Q ${(X(start) + X(start + move)) / 2} ${8} ${X(start + move)} 40" fill="none" stroke="${A}" stroke-width="3" stroke-dasharray="5 4"/>
    <circle cx="${X(start)}" cy="48" r="6" fill="${A}"/>`);
}

function angle(deg: number) {
  const r = 80, a = (deg * Math.PI) / 180;
  const x2 = 20 + Math.cos(a) * r, y2 = 100 - Math.sin(a) * r;
  const arc = deg === 90 ? `<path d="M40 100V80h-20" fill="none" stroke="${A}" stroke-width="3" transform="translate(0 0)"/>`
    : `<path d="M50 100A30 30 0 0 ${deg > 180 ? 1 : 0} ${(20 + Math.cos(a) * 30).toFixed(1)} ${(100 - Math.sin(a) * 30).toFixed(1)}" fill="none" stroke="${A}" stroke-width="3"/>`;
  return svg(200, 110, `<line x1="20" y1="100" x2="190" y2="100" stroke="${T}" stroke-width="4" stroke-linecap="round"/><line x1="20" y1="100" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${T}" stroke-width="4" stroke-linecap="round"/>${arc}`);
}

/** Markup for a visual (emoji rows are plain text so screen readers announce them). */
export function visualHtml(v: Visual): string {
  switch (v.type) {
    case "dots": return `<div class="g-lm-groups">${v.groups.map((g) => `<div class="g-lm-dots" aria-label="${g.n}">${`<span>${g.emoji}</span>`.repeat(g.n)}</div>`).join("")}</div>`;
    case "row": return `<div class="g-lm-row">${v.items.map((x) => `<span>${x}</span>`).join("")}</div>`;
    case "shape": return svg(120, 120, `<g fill="color-mix(in srgb, ${A} 35%, transparent)" stroke="${T}" stroke-width="4" stroke-linejoin="round">${SHAPE[v.shape]}</g>`);
    case "fraction": return fraction(v.shape, v.parts, v.shaded);
    case "clock": return clock(v.h, v.m);
    case "coins": return coins(v.coins, v.unit);
    case "rect": return rect(v.w, v.h, v.unit);
    case "cuboid": return cuboid(v.l, v.w, v.h, v.unit);
    case "line": return line(v.from, v.to, v.start, v.move);
    case "angle": return angle(v.deg);
  }
}
