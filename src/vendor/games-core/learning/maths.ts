// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Maths question generators, roughly following the English national curriculum from Reception to Year 6.
 *  Every generator draws its numbers from the seeded rng, scales with the year and the adaptive band, and writes
 *  explanation steps a child can follow ("Start at 8 and count on 5: 9, 10, 11, 12, 13 → 13"). */
import type { Rng } from "../rng";
import type { GenContext, Generator, Question, ShapeName } from "./types";
import { fmtNum, numChoices, pick, rb, ri, shuffled, textChoices } from "./util";

const EMOJI = ["🍎", "⭐", "🐞", "🌸", "🐟", "🍓", "🦋", "🍪", "🐣", "🎈"];
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const num = (c: GenContext, n: number) => fmtNum(n, c.lang);

function q(o: Omit<Question, "kind" | "max"> & { max?: number }, nums: number[] = []): Question {
  const vals = nums.concat(o.answerType === "number" ? [Math.abs(Number(o.answer.replace("−", "-").replace(",", ".")) || 0)] : []);
  return { kind: "maths", max: o.max ?? Math.max(0, ...vals.map(Math.abs)), ...o };
}

/** Counting on (small b) or partitioning into tens (bigger numbers). */
function addSteps(c: GenContext, a: number, b: number): string[] {
  const s = a + b;
  if (b <= 5 && s <= 30) return [c.t("lm.x.countOn", { a, b, seq: range(a + 1, s).join(", "), s })];
  if (b < 10) { // bridge through the next ten
    const up = 10 - (a % 10);
    if (up >= b) return [c.t("lm.x.addOnes", { a, o: b, r: s })];
    return [c.t("lm.x.bridgeUp", { a, x: up, t: a + up }), c.t("lm.x.addOnes", { a: a + up, o: b - up, r: s }), c.t("lm.x.so", { e: `${a} + ${b}`, r: s })];
  }
  if (a < 100 && b < 100) {
    const tens = b - (b % 10), ones = b % 10;
    const steps = [c.t("lm.x.split", { b, t: tens, o: ones })];
    if (tens) steps.push(c.t("lm.x.addTens", { a, t: tens, r: a + tens }));
    if (ones) steps.push(c.t("lm.x.addOnes", { a: a + tens, o: ones, r: s }));
    steps.push(c.t("lm.x.so", { e: `${a} + ${b}`, r: s }));
    return steps;
  }
  const h = (n: number) => Math.floor(n / 100) * 100, t = (n: number) => Math.floor((n % 100) / 10) * 10, o = (n: number) => n % 10;
  return [
    c.t("lm.x.columns", { a, b }),
    c.t("lm.x.addPart", { p: c.t("lm.w.hundreds"), x: h(a), y: h(b), r: h(a) + h(b) }),
    c.t("lm.x.addPart", { p: c.t("lm.w.tens"), x: t(a), y: t(b), r: t(a) + t(b) }),
    c.t("lm.x.addPart", { p: c.t("lm.w.ones"), x: o(a), y: o(b), r: o(a) + o(b) }),
    c.t("lm.x.together", { r: s }),
  ];
}
function subSteps(c: GenContext, a: number, b: number): string[] {
  const d = a - b;
  if (b <= 5 && a <= 30) return [c.t("lm.x.countBack", { a, b, seq: range(d, a - 1).reverse().join(", "), d })];
  if (b < 10) { // bridge back through the ten below
    const down = a % 10;
    if (down >= b || down === 0) return [c.t("lm.x.subOnes", { a, o: b, r: d })];
    return [c.t("lm.x.bridgeDown", { a, x: down, t: a - down }), c.t("lm.x.subOnes", { a: a - down, o: b - down, r: d }), c.t("lm.x.so", { e: `${a} − ${b}`, r: d })];
  }
  if (a < 100) {
    const tens = b - (b % 10), ones = b % 10;
    const steps = [c.t("lm.x.split", { b, t: tens, o: ones })];
    if (tens) steps.push(c.t("lm.x.subTens", { a, t: tens, r: a - tens }));
    if (ones) steps.push(c.t("lm.x.subOnes", { a: a - tens, o: ones, r: d }));
    steps.push(c.t("lm.x.so", { e: `${a} − ${b}`, r: d }));
    return steps;
  }
  return [c.t("lm.x.countUp", { b, a }), c.t("lm.x.countUpHow", { b, a, d }), c.t("lm.x.check", { d, b, a })];
}
function mulSteps(c: GenContext, a: number, b: number): string[] {
  if (b <= 12 && a <= 12) {
    const small = Math.min(a, b), big = Math.max(a, b);
    if (small <= 5) return [c.t("lm.x.groups", { a: small, b: big }), c.t("lm.x.skip", { b: big, seq: range(1, small).map((k) => k * big).join(", ") }), c.t("lm.x.so", { e: `${a} × ${b}`, r: a * b })];
    return [c.t("lm.x.known", { a: big, b: small - 1, r: big * (small - 1) }), c.t("lm.x.oneMoreGroup", { a: big, r: big * small })];
  }
  const tens = b - (b % 10), ones = b % 10;
  return [c.t("lm.x.split", { b, t: tens, o: ones }), c.t("lm.x.mulPart", { a, x: tens, r: a * tens }), c.t("lm.x.mulPart", { a, x: ones, r: a * ones }), c.t("lm.x.addUp", { x: a * tens, y: a * ones, r: a * b })];
}

/** Clock times as words (English) or digits (other languages: digital avoids "halb vier"-style traps). */
export function timeLabel(c: GenContext, h: number, m: number) {
  const hh = ((h - 1) % 12) + 1;
  if (c.lang !== "en") return `${hh}:${String(m).padStart(2, "0")}`;
  if (m === 0) return `${hh} o'clock`;
  if (m === 30) return `half past ${hh}`;
  if (m === 15) return `quarter past ${hh}`;
  if (m === 45) return `quarter to ${(hh % 12) + 1}`;
  return m < 30 ? `${m} past ${hh}` : `${60 - m} to ${(hh % 12) + 1}`;
}

const G: Generator[] = [];
const gen = (id: string, years: [number, number], make: (rng: Rng, c: GenContext) => Question, weight = 1) =>
  G.push({ id, kind: "maths", years: years as Generator["years"], weight, make });

// ---------------- Reception ----------------
gen("count", [0, 0], (rng, c) => {
  const n = rb(rng, c, 2, 10), e = pick(rng, EMOJI);
  return q({ topic: "count", prompt: c.t("lm.q.count"), answerType: "choice", answer: String(n), choices: numChoices(rng, n, [n + 1, n - 1, n + 2], { min: 1 }),
    visual: { type: "dots", groups: [{ emoji: e, n }] }, explain: [c.t("lm.x.touchCount"), c.t("lm.x.counted", { seq: range(1, n).join(", "), n })] }, [n]);
});
gen("more", [0, 0], (rng, c) => {
  const a = rb(rng, c, 1, 9); let b = ri(rng, 1, 10); while (b === a || Math.abs(a - b) > (c.band === 2 ? 1 : 6)) b = ri(rng, 1, 10);
  const [e1, e2] = shuffled(rng, EMOJI);
  const L = c.t("lm.w.left"), R = c.t("lm.w.right");
  const ans = a > b ? L : R;
  return q({ topic: "more", prompt: c.t("lm.q.more"), answerType: "choice", answer: ans, choices: [L, R],
    visual: { type: "dots", groups: [{ emoji: e1, n: a }, { emoji: e2, n: b }] },
    explain: [c.t("lm.x.countBoth", { a, b }), c.t("lm.x.bigger", { x: Math.max(a, b), y: Math.min(a, b), side: ans })] }, [a, b]);
});
const SHAPES: ShapeName[] = ["circle", "square", "triangle", "rectangle", "star", "heart", "pentagon", "hexagon", "oval"];
gen("shapes", [0, 1], (rng, c) => {
  const pool = c.year === 0 && c.band < 2 ? SHAPES.slice(0, 6) : SHAPES;
  const s = pick(rng, pool);
  const name = (x: ShapeName) => c.t(`lm.shape.${x}`);
  const sides: Partial<Record<ShapeName, number>> = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 };
  return q({ topic: "shapes", prompt: c.t("lm.q.shape"), answerType: "choice", answer: name(s), choices: textChoices(rng, name(s), shuffled(rng, pool.filter((x) => x !== s)).map(name)),
    visual: { type: "shape", shape: s }, explain: [sides[s] ? c.t("lm.x.sides", { n: sides[s]! }) : c.t(`lm.x.shape.${s}`), c.t("lm.x.isA", { name: name(s) })] });
});
gen("pattern", [0, 1], (rng, c) => {
  const [a, b, d] = shuffled(rng, EMOJI);
  const unit = pick(rng, c.band === 0 ? [[a, b]] : [[a, b], [a, a, b], [a, b, d], [a, b, b]]);
  const len = unit.length * 2 + ri(rng, 0, unit.length - 1);
  const items = range(0, len - 1).map((i) => unit[i % unit.length]);
  const ans = unit[len % unit.length];
  return q({ topic: "pattern", prompt: c.t("lm.q.next"), answerType: "choice", answer: ans, choices: textChoices(rng, ans, shuffled(rng, [a, b, d, ...EMOJI].filter((x) => x !== ans))),
    visual: { type: "row", items: [...items, "❓"] }, explain: [c.t("lm.x.repeat", { u: unit.join(" ") }), c.t("lm.x.nextIs", { x: ans })] });
});
gen("oneMoreLess", [0, 0], (rng, c) => {
  const more = rng() < 0.5, n = more ? rb(rng, c, 1, 9) : rb(rng, c, 2, 10), ans = more ? n + 1 : n - 1;
  return q({ topic: "oneMoreLess", prompt: c.t(more ? "lm.q.oneMore" : "lm.q.oneLess", { n }), answerType: "choice", answer: String(ans), choices: numChoices(rng, ans, [more ? n - 1 : n + 1, n, ans + (more ? 1 : -1)], { min: 0 }),
    visual: { type: "dots", groups: [{ emoji: "⚪", n }] }, explain: [c.t(more ? "lm.x.oneMore" : "lm.x.oneLess", { n, r: ans })] }, [n, ans]);
});

// ---------------- Year 1 ----------------
gen("add20", [1, 1], (rng, c) => {
  const a = rb(rng, c, 2, 15), b = ri(rng, 1, Math.min(9, 20 - a));
  return q({ topic: "add20", prompt: c.t("lm.q.calc", { e: `${a} + ${b}` }), answerType: "number", answer: String(a + b), explain: addSteps(c, a, b) }, [a, b]);
}, 2);
gen("sub20", [1, 1], (rng, c) => {
  const a = rb(rng, c, 5, 20), b = ri(rng, 1, Math.min(9, a - 1));
  return q({ topic: "sub20", prompt: c.t("lm.q.calc", { e: `${a} − ${b}` }), answerType: "number", answer: String(a - b), explain: subSteps(c, a, b) }, [a, b]);
}, 2);
gen("bonds10", [1, 2], (rng, c) => {
  const total = c.year === 1 ? 10 : pick(rng, [10, 20, 100]), a = total === 100 ? ri(rng, 1, 9) * 10 : ri(rng, 1, total - 1), ans = total - a;
  return q({ topic: "bonds10", prompt: c.t("lm.q.missing", { e: `${a} + ? = ${total}` }), answerType: "number", answer: String(ans),
    explain: [c.t("lm.x.bond", { a, n: total, r: ans }), c.t("lm.x.check", { d: a, b: ans, a: total })] }, [a, total]);
});
gen("countIn", [1, 2], (rng, c) => {
  const step = pick(rng, c.year === 1 ? [2, 5, 10] : [2, 3, 5, 10]), start = step * rb(rng, c, 0, c.year === 1 ? 4 : 10);
  const seq = range(0, 3).map((k) => start + k * step), ans = start + 4 * step;
  return q({ topic: "countIn", prompt: c.t("lm.q.seqNext", { s: seq.join(", ") }), answerType: "number", answer: String(ans),
    explain: [c.t("lm.x.stepBy", { n: step }), c.t("lm.x.addStep", { a: seq[3], n: step, r: ans })] }, [...seq, ans]);
});
gen("halves", [1, 2], (rng, c) => {
  const n = 2 * rb(rng, c, 1, c.year === 1 ? 10 : 25), ans = n / 2;
  return q({ topic: "halves", prompt: c.t("lm.q.half", { n }), answerType: "number", answer: String(ans), visual: n <= 12 ? { type: "dots", groups: [{ emoji: "🍪", n }] } : undefined,
    explain: [c.t("lm.x.share2", { n }), c.t("lm.x.double", { a: ans, r: n })] }, [n]);
});
gen("oclock", [1, 1], (rng, c) => {
  const h = ri(rng, 1, 12), lab = timeLabel(c, h, 0);
  return q({ topic: "oclock", prompt: c.t("lm.q.time"), answerType: "choice", answer: lab, choices: textChoices(rng, lab, [timeLabel(c, (h % 12) + 1, 0), timeLabel(c, ((h + 10) % 12) + 1, 0), timeLabel(c, h, 30), timeLabel(c, ((h + 5) % 12) + 1, 0)]),
    visual: { type: "clock", h, m: 0 }, explain: [c.t("lm.x.minuteTop"), c.t("lm.x.hourAt", { h, t: lab })] });
});

// ---------------- Year 2 ----------------
gen("add100", [2, 2], (rng, c) => {
  const a = rb(rng, c, 11, 70), b = ri(rng, 5, Math.min(40, 100 - a));
  return q({ topic: "add100", prompt: c.t("lm.q.calc", { e: `${a} + ${b}` }), answerType: "number", answer: String(a + b), explain: addSteps(c, a, b) }, [a, b]);
}, 2);
gen("sub100", [2, 2], (rng, c) => {
  const a = rb(rng, c, 25, 99), b = ri(rng, 5, a - 5);
  return q({ topic: "sub100", prompt: c.t("lm.q.calc", { e: `${a} − ${b}` }), answerType: "number", answer: String(a - b), explain: subSteps(c, a, b) }, [a, b]);
}, 2);
function tables(id: string, years: [number, number], set: number[], w = 2) {
  gen(id, years, (rng, c) => {
    const a = pick(rng, set), b = rb(rng, c, 2, 12), ans = a * b;
    const [x, y] = rng() < 0.5 ? [a, b] : [b, a];
    if (c.year >= 3 && rng() < 0.3) // division fact
      return q({ topic: id, prompt: c.t("lm.q.calc", { e: `${ans} ÷ ${a}` }), answerType: "number", answer: String(b),
        explain: [c.t("lm.x.divAsMul", { a, n: ans }), ...mulSteps(c, a, b).slice(-1), c.t("lm.x.so", { e: `${ans} ÷ ${a}`, r: b })] }, [ans, a]);
    return q({ topic: id, prompt: c.t("lm.q.calc", { e: `${x} × ${y}` }), answerType: "number", answer: String(ans), explain: mulSteps(c, x, y) }, [x, y]);
  }, w);
}
tables("times2510", [2, 2], [2, 5, 10]);
gen("oddEven", [2, 3], (rng, c) => {
  const n = rb(rng, c, 3, c.year === 2 ? 99 : 999), even = n % 2 === 0, O = c.t("lm.w.odd"), E = c.t("lm.w.even");
  return q({ topic: "oddEven", prompt: c.t("lm.q.oddEven", { n }), answerType: "choice", answer: even ? E : O, choices: [O, E],
    explain: [c.t("lm.x.lastDigit", { d: n % 10 }), c.t(even ? "lm.x.isEven" : "lm.x.isOdd", { n })] }, [n]);
});
gen("fracShape", [2, 2], (rng, c) => {
  const parts = pick(rng, [2, 3, 4]), shaded = parts === 4 && rng() < 0.4 ? 2 : 1;
  const lab = (p: number, s: number) => (s === 2 && p === 4 ? "2/4" : `1/${p}`);
  const ans = lab(parts, shaded);
  return q({ topic: "fracShape", prompt: c.t("lm.q.fracShaded"), answerType: "choice", answer: ans, choices: textChoices(rng, ans, ["1/2", "1/3", "1/4", "2/4", "3/4"].filter((x) => x !== ans)),
    visual: { type: "fraction", shape: pick(rng, ["circle", "bar"]), parts, shaded },
    explain: [c.t("lm.x.equalParts", { n: parts }), c.t("lm.x.shadedParts", { s: shaded, n: parts, f: ans })] });
});
gen("fracAmount", [2, 3], (rng, c) => {
  const d = c.year === 2 ? pick(rng, [2, 4, 3]) : pick(rng, [2, 3, 4, 5, 8, 10]), k = rb(rng, c, 2, c.year === 2 ? 5 : 10), n = d * k;
  const top = c.year >= 3 && d > 2 && rng() < 0.5 ? ri(rng, 2, d - 1) : 1, ans = top * k;
  return q({ topic: "fracAmount", prompt: c.t("lm.q.fracOf", { f: `${top}/${d}`, n }), answerType: "number", answer: String(ans),
    explain: [c.t("lm.x.divideBy", { n, d, r: k }), ...(top > 1 ? [c.t("lm.x.timesTop", { r: k, t: top, a: ans })] : [])] }, [n]);
});
gen("money", [2, 3], (rng, c) => {
  const unit = c.t("lm.coinUnit"), pool = c.year === 2 ? [1, 2, 5, 10, 20] : [1, 2, 5, 10, 20, 50];
  const coins = Array.from({ length: rb(rng, c, 2, c.year === 2 ? 4 : 5) }, () => pick(rng, pool)).sort((a, b) => b - a), sum = coins.reduce((a, b) => a + b, 0);
  return q({ topic: "money", prompt: c.t("lm.q.coins", { u: unit }), answerType: "number", answer: String(sum), visual: { type: "coins", coins, unit },
    explain: [c.t("lm.x.biggestFirst"), c.t("lm.x.runningTotal", { seq: coins.map((_, i) => coins.slice(0, i + 1).reduce((a, b) => a + b, 0)).join(" → "), r: sum, u: unit })] }, [sum]);
});
gen("halfPast", [2, 2], (rng, c) => {
  const h = ri(rng, 1, 12), m = c.band === 2 ? pick(rng, [15, 30, 45]) : pick(rng, [0, 30]), lab = timeLabel(c, h, m);
  return q({ topic: "halfPast", prompt: c.t("lm.q.time"), answerType: "choice", answer: lab, choices: textChoices(rng, lab, [timeLabel(c, h, m === 30 ? 0 : 30), timeLabel(c, (h % 12) + 1, m), timeLabel(c, ((h + 10) % 12) + 1, 30), timeLabel(c, h, 15), timeLabel(c, h, 45)]),
    visual: { type: "clock", h, m }, explain: [c.t(m === 30 ? "lm.x.minuteHalf" : m === 0 ? "lm.x.minuteTop" : "lm.x.minuteQuarter"), c.t("lm.x.itIs", { t: lab })] });
});

// ---------------- Year 3 ----------------
tables("times348", [3, 3], [3, 4, 8]);
gen("add3", [3, 3], (rng, c) => {
  const a = rb(rng, c, 120, 600), b = ri(rng, 20, Math.min(399, 999 - a));
  return q({ topic: "add3", prompt: c.t("lm.q.calc", { e: `${a} + ${b}` }), answerType: "number", answer: String(a + b), explain: addSteps(c, a, b) }, [a, b]);
});
gen("sub3", [3, 3], (rng, c) => {
  const a = rb(rng, c, 200, 999), b = ri(rng, 20, a - 50);
  return q({ topic: "sub3", prompt: c.t("lm.q.calc", { e: `${a} − ${b}` }), answerType: "number", answer: String(a - b), explain: subSteps(c, a, b) }, [a, b]);
});
gen("perimeter", [3, 4], (rng, c) => {
  const w = rb(rng, c, 2, 12), h = ri(rng, 2, 10), unit = "cm", ans = 2 * (w + h);
  return q({ topic: "perimeter", prompt: c.t("lm.q.perimeter", { u: unit }), answerType: "number", answer: String(ans), visual: { type: "rect", w, h, unit },
    explain: [c.t("lm.x.perimDef"), c.t("lm.x.perimSum", { w, h, r: ans, u: unit })] }, [w, h]);
});
gen("time5", [3, 3], (rng, c) => {
  const h = ri(rng, 1, 12), m = 5 * rb(rng, c, 1, 11), lab = timeLabel(c, h, m);
  return q({ topic: "time5", prompt: c.t("lm.q.time"), answerType: "choice", answer: lab,
    choices: textChoices(rng, lab, [timeLabel(c, h, (m + 5) % 60 || 5), timeLabel(c, h, (60 - m) % 60 || 55), timeLabel(c, (h % 12) + 1, m), timeLabel(c, h, (m + 30) % 60 || 30), timeLabel(c, h, (m + 55) % 60 || 55), timeLabel(c, ((h + 10) % 12) + 1, m)]),
    visual: { type: "clock", h, m }, explain: [c.t("lm.x.count5", { k: m / 5, m }), c.t("lm.x.itIs", { t: lab })] });
});
const UNITS: [string, string, string[]][] = [["pencil", "cm", ["kg", "l", "km"]], ["road", "km", ["cm", "g", "ml"]], ["apple", "g", ["km", "l", "m"]], ["bag", "kg", ["ml", "cm", "km"]], ["cup", "ml", ["kg", "km", "m"]], ["bath", "l", ["g", "cm", "km"]], ["room", "m", ["g", "ml", "kg"]]];
gen("units", [3, 4], (rng, c) => {
  const [thing, ans, wrong] = pick(rng, UNITS);
  return q({ topic: "units", prompt: c.t(`lm.q.unit.${thing}`), answerType: "choice", answer: ans, choices: textChoices(rng, ans, wrong),
    explain: [c.t(`lm.x.unitKind.${ans}`), c.t("lm.x.unitPick", { u: ans })] });
});

// ---------------- Year 4 ----------------
tables("times12", [4, 4], [6, 7, 8, 9, 11, 12], 3);
gen("divRem", [4, 5], (rng, c) => {
  const d = rb(rng, c, 3, 9), k = ri(rng, 2, 12), r = ri(rng, 1, d - 1), n = d * k + r, ans = `${k} r ${r}`;
  return q({ topic: "divRem", prompt: c.t("lm.q.calc", { e: `${n} ÷ ${d}` }), answerType: "choice", answer: ans, choices: textChoices(rng, ans, [`${k} r ${r + 1}`, `${k + 1} r ${r}`, `${k - 1} r ${r + d}`, `${k} r ${Math.max(0, r - 1)}`]),
    explain: [c.t("lm.x.biggestFit", { d, n, k, m: d * k }), c.t("lm.x.leftOver", { n, m: d * k, r }), c.t("lm.x.so", { e: `${n} ÷ ${d}`, r: ans })] }, [n]);
});
gen("tenths", [4, 4], (rng, c) => {
  const a = ri(rng, 1, 8), b = ri(rng, 1, 9 - a), ans = (a + b) / 10;
  if (rng() < 0.5) return q({ topic: "tenths", prompt: c.t("lm.q.calc", { e: `${num(c, a / 10)} + ${num(c, b / 10)}` }), answerType: "number", answer: num(c, ans), keys: ["."],
    explain: [c.t("lm.x.tenthsAdd", { a, b, r: a + b }), c.t("lm.x.tenthsIs", { n: a + b, r: num(c, ans) })] });
  const n = rb(rng, c, 1, 9);
  return q({ topic: "tenths", prompt: c.t("lm.q.tenths", { n }), answerType: "number", answer: num(c, n / 10), keys: ["."],
    explain: [c.t("lm.x.tenthPlace"), c.t("lm.x.tenthsIs", { n, r: num(c, n / 10) })] });
});
gen("round", [4, 5], (rng, c) => {
  const to = c.year === 4 ? pick(rng, [10, 100]) : pick(rng, [10, 100, 1000]), n = rb(rng, c, to + 1, to === 1000 ? 9999 : to * 9 + to - 1);
  const ans = Math.round(n / to) * to, down = Math.floor(n / to) * to;
  return q({ topic: "round", prompt: c.t("lm.q.round", { n, to }), answerType: "number", answer: String(ans),
    explain: [c.t("lm.x.between", { n, a: down, b: down + to }), c.t("lm.x.roundRule", { d: Math.floor((n % to) / (to / 10)) }), c.t("lm.x.so", { e: `${n} ≈`, r: ans })] }, [n, ans]);
});
gen("area", [4, 6], (rng, c) => {
  const w = rb(rng, c, 2, c.year === 4 ? 12 : 20), h = ri(rng, 2, 12), ans = w * h;
  return q({ topic: "area", prompt: c.t("lm.q.area"), answerType: "number", answer: String(ans), visual: { type: "rect", w, h, unit: "cm" },
    explain: [c.t("lm.x.areaDef"), c.t("lm.x.areaMul", { w, h, r: ans })] }, [w, h, ans]);
});
gen("negative", [4, 5], (rng, c) => {
  const start = -ri(rng, 1, c.band === 2 ? 9 : 6), move = ri(rng, 2, 10), ans = start + move;
  return q({ topic: "negative", prompt: c.t("lm.q.calc", { e: `${num(c, start)} + ${move}` }), answerType: "number", answer: num(c, ans), keys: ["−"],
    visual: { type: "line", from: -10, to: 10, start, move }, explain: [c.t("lm.x.lineStart", { s: num(c, start) }), c.t("lm.x.lineMove", { n: move, r: num(c, ans) })] }, [start, move]);
});
const ROMAN: [number, string][] = [[100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
export const toRoman = (n: number) => { let s = ""; for (const [v, r] of ROMAN) while (n >= v) { s += r; n -= v; } return s; };
gen("roman", [4, 5], (rng, c) => {
  const n = rb(rng, c, 4, 100), r = toRoman(n);
  const parts = ROMAN.reduce<{ left: number; out: string[] }>((acc, [v, s]) => { while (acc.left >= v) { acc.out.push(`${s} = ${v}`); acc.left -= v; } return acc; }, { left: n, out: [] }).out;
  if (rng() < 0.5) return q({ topic: "roman", prompt: c.t("lm.q.romanTo", { r }), answerType: "number", answer: String(n), explain: [c.t("lm.x.romanParts", { p: parts.join(", ") }), c.t("lm.x.addUp2", { r: n })] }, [n]);
  return q({ topic: "roman", prompt: c.t("lm.q.toRoman", { n }), answerType: "text", answer: r, keys: ["I", "V", "X", "L", "C"], explain: [c.t("lm.x.romanParts", { p: parts.join(", ") }), c.t("lm.x.romanJoin", { r })] }, [n]);
});

// ---------------- Year 5 ----------------
gen("mulMulti", [5, 6], (rng, c) => {
  const a = rb(rng, c, 12, c.year === 5 ? 99 : 250), b = ri(rng, 11, 39), ans = a * b;
  return q({ topic: "mulMulti", prompt: c.t("lm.q.calc", { e: `${a} × ${b}` }), answerType: "number", answer: String(ans), explain: mulSteps(c, a, b) }, [a, b, ans]);
});
gen("divShort", [5, 5], (rng, c) => {
  const d = ri(rng, 3, 9), k = rb(rng, c, 12, 150), n = d * k;
  return q({ topic: "divShort", prompt: c.t("lm.q.calc", { e: `${n} ÷ ${d}` }), answerType: "number", answer: String(k),
    explain: [c.t("lm.x.chunk", { n, d, a: d * (k - (k % 10)), x: k - (k % 10) }), c.t("lm.x.chunkRest", { r: n - d * (k - (k % 10)), d, y: k % 10 }), c.t("lm.x.addUp", { x: k - (k % 10), y: k % 10, r: k })] }, [n]);
});
const FDP: [string, string, string][] = [["1/2", "0.5", "50%"], ["1/4", "0.25", "25%"], ["3/4", "0.75", "75%"], ["1/10", "0.1", "10%"], ["1/5", "0.2", "20%"], ["2/5", "0.4", "40%"], ["3/10", "0.3", "30%"], ["7/10", "0.7", "70%"], ["1/100", "0.01", "1%"]];
gen("fdp", [5, 6], (rng, c) => {
  const i = ri(rng, 0, c.band === 0 ? 3 : FDP.length - 1), [f, d, p] = FDP[i], from = ri(rng, 0, 2), to = (from + 1 + ri(rng, 0, 1)) % 3;
  const row = [f, c.lang === "en" ? d : d.replace(".", ","), p], col = to, ans = row[col];
  const wrong = FDP.filter((_, k) => k !== i).map((r) => (col === 1 && c.lang !== "en" ? r[col].replace(".", ",") : r[col]));
  return q({ topic: "fdp", prompt: c.t("lm.q.convert", { x: row[from], to: c.t(["lm.w.fraction", "lm.w.decimal", "lm.w.percent"][col]) }), answerType: "choice", answer: ans, choices: textChoices(rng, ans, shuffled(rng, wrong)),
    explain: [c.t("lm.x.fdpHundred", { f, p }), c.t("lm.x.fdpRow", { f, d: row[1], p })] });
});
gen("addFrac", [5, 6], (rng, c) => {
  const d = pick(rng, [4, 5, 6, 8, 10, 12]), a = ri(rng, 1, d - 2), b = ri(rng, 1, d - 1 - a);
  if (c.year === 6 && rng() < 0.5 && d % 2 === 0) { // related denominators: a/d + b/(d/2)
    const h = d / 2, b2 = ri(rng, 1, Math.max(1, Math.floor((d - 1 - a) / 2))), tot = a + 2 * b2;
    return q({ topic: "addFrac", prompt: c.t("lm.q.calc", { e: `${a}/${d} + ${b2}/${h}` }), answerType: "number", answer: `${tot}/${d}`, keys: ["/"],
      explain: [c.t("lm.x.sameBottom", { b: d }), c.t("lm.x.scaleFrac", { f: `${b2}/${h}`, g: `${2 * b2}/${d}` }), c.t("lm.x.addTops", { a, b: 2 * b2, r: `${tot}/${d}` })] });
  }
  return q({ topic: "addFrac", prompt: c.t("lm.q.calc", { e: `${a}/${d} + ${b}/${d}` }), answerType: "number", answer: `${a + b}/${d}`, keys: ["/"],
    explain: [c.t("lm.x.sameBottom", { b: d }), c.t("lm.x.addTops", { a, b, r: `${a + b}/${d}` })] });
});
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
gen("primes", [5, 6], (rng, c) => {
  const p = pick(rng, PRIMES.filter((x) => x <= (c.band === 0 ? 29 : 97)));
    // odd non-primes are the tempting wrong answers (even numbers are too easy to rule out)
  const comps = shuffled(rng, range(9, c.band === 0 ? 35 : 99).filter((x) => x % 2 === 1 && !PRIMES.includes(x))).slice(0, 3);
  const f = (n: number) => { for (let k = 2; k * k <= n; k++) if (n % k === 0) return [k, n / k]; return [1, n]; };
  return q({ topic: "primes", prompt: c.t("lm.q.prime"), answerType: "choice", answer: String(p), choices: textChoices(rng, String(p), comps.map(String)),
    explain: [c.t("lm.x.primeDef"), ...comps.slice(0, 2).map((n) => c.t("lm.x.notPrime", { n, a: f(n)[0], b: f(n)[1] })), c.t("lm.x.isPrime", { p })] }, [p, ...comps]);
});
gen("angles", [5, 6], (rng, c) => {
  if (rng() < 0.5) {
    const deg = pick(rng, [30, 45, 60, 90, 100, 120, 135, 150]), kind = deg < 90 ? "acute" : deg === 90 ? "right" : "obtuse";
    const name = (k: string) => c.t(`lm.angle.${k}`);
    return q({ topic: "angles", prompt: c.t("lm.q.angleType"), answerType: "choice", answer: name(kind), choices: textChoices(rng, name(kind), ["acute", "right", "obtuse", "reflex"].filter((k) => k !== kind).map(name)),
      visual: { type: "angle", deg }, explain: [c.t("lm.x.angleKinds"), c.t("lm.x.angleIs", { d: deg, k: name(kind) })] });
  }
  const a = 5 * rb(rng, c, 4, 31), ans = 180 - a;
  return q({ topic: "angles", prompt: c.t("lm.q.angleLine", { a }), answerType: "number", answer: String(ans), visual: { type: "angle", deg: a },
    explain: [c.t("lm.x.line180"), c.t("lm.x.minus180", { a, r: ans })] }, [a, 180]);
});
gen("factors", [5, 6], (rng, c) => {
  const n = pick(rng, [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 56, 60, 63, 64, 72]);
  const fs = range(2, n - 1).filter((k) => n % k === 0), ans = pick(rng, fs);
  const non = shuffled(rng, range(3, Math.min(n - 1, 20)).filter((k) => n % k !== 0));
  if (non.length < 3) non.push(...[7, 11, 13].filter((k) => n % k !== 0));
  return q({ topic: "factors", prompt: c.t("lm.q.factor", { n }), answerType: "choice", answer: String(ans), choices: textChoices(rng, String(ans), non.map(String)),
    explain: [c.t("lm.x.factorDef", { n }), c.t("lm.x.factorPair", { a: ans, b: n / ans, n })] }, [n]);
});
gen("squares", [5, 6], (rng, c) => {
  const n = rb(rng, c, 2, 12), ans = n * n;
  return q({ topic: "squares", prompt: c.t("lm.q.square", { n }), answerType: "number", answer: String(ans), explain: [c.t("lm.x.squareDef", { n }), c.t("lm.x.so", { e: `${n} × ${n}`, r: ans })] }, [n, ans]);
});

// ---------------- Year 6 ----------------
gen("longDiv", [6, 6], (rng, c) => {
  const d = rb(rng, c, 11, 25), k = ri(rng, 12, 60), n = d * k, tens = k - (k % 10);
  return q({ topic: "longDiv", prompt: c.t("lm.q.calc", { e: `${n} ÷ ${d}` }), answerType: "number", answer: String(k),
    explain: [c.t("lm.x.chunk", { n, d, a: d * tens, x: tens }), c.t("lm.x.chunkRest", { r: n - d * tens, d, y: k % 10 }), c.t("lm.x.addUp", { x: tens, y: k % 10, r: k })] }, [n]);
});
gen("orderOps", [6, 6], (rng, c) => {
  const a = ri(rng, 2, 20), b = ri(rng, 2, 9), d = ri(rng, 2, 9), brackets = c.band === 2 && rng() < 0.5;
  const e = brackets ? `(${a} + ${b}) × ${d}` : `${a} + ${b} × ${d}`, ans = brackets ? (a + b) * d : a + b * d;
  return q({ topic: "orderOps", prompt: c.t("lm.q.calc", { e }), answerType: "number", answer: String(ans),
    explain: brackets ? [c.t("lm.x.bracketsFirst", { x: `${a} + ${b}`, r: a + b }), c.t("lm.x.so", { e: `${a + b} × ${d}`, r: ans })] : [c.t("lm.x.timesFirst", { x: `${b} × ${d}`, r: b * d }), c.t("lm.x.so", { e: `${a} + ${b * d}`, r: ans })] }, [ans]);
});
gen("ratio", [6, 6], (rng, c) => {
  const r1 = ri(rng, 1, 4), r2 = ri(rng, 1, 5), k = rb(rng, c, 2, 8), total = (r1 + r2) * k;
  return q({ topic: "ratio", prompt: c.t("lm.q.ratio", { a: r1, b: r2, n: total }), answerType: "number", answer: String(r1 * k),
    explain: [c.t("lm.x.ratioParts", { a: r1, b: r2, p: r1 + r2 }), c.t("lm.x.ratioEach", { n: total, p: r1 + r2, k }), c.t("lm.x.ratioRed", { a: r1, k, r: r1 * k })] }, [total]);
});
gen("percentOf", [5, 6], (rng, c) => {
  const p = pick(rng, c.year === 5 || c.band === 0 ? [10, 25, 50] : [5, 10, 15, 20, 25, 30, 40, 50, 75]), n = 20 * rb(rng, c, 1, 20), ans = (p * n) / 100;
  return q({ topic: "percentOf", prompt: c.t("lm.q.percentOf", { p, n }), answerType: "number", answer: num(c, ans), keys: Number.isInteger(ans) ? undefined : ["."],
    explain: [c.t("lm.x.tenPercent", { n, r: num(c, n / 10) }), c.t("lm.x.percentScale", { p, r: num(c, ans) })] }, [n]);
});
gen("algebra", [6, 6], (rng, c) => {
  const a = ri(rng, 2, 9), n = rb(rng, c, 2, 15), b = ri(rng, 1, 30), r = a * n + b;
  return q({ topic: "algebra", prompt: c.t("lm.q.algebra", { e: `${a}n + ${b} = ${r}` }), answerType: "number", answer: String(n),
    explain: [c.t("lm.x.undoAdd", { b, r, x: r - b }), c.t("lm.x.undoMul", { a, x: r - b, n })] }, [r]);
});
gen("mean", [6, 6], (rng, c) => {
  const k = ri(rng, 3, 5), m = rb(rng, c, 3, 20), xs = Array.from({ length: k }, () => m);
  for (let i = 0; i < k - 1; i++) { const d = ri(rng, 0, Math.min(5, m - 1)); xs[i] -= d; xs[i + 1] += d; }
  const sum = xs.reduce((a, b) => a + b, 0);
  return q({ topic: "mean", prompt: c.t("lm.q.mean", { s: xs.join(", ") }), answerType: "number", answer: String(m),
    explain: [c.t("lm.x.meanSum", { s: xs.join(" + "), r: sum }), c.t("lm.x.meanDiv", { r: sum, k, m })] }, [sum]);
});
gen("volume", [6, 6], (rng, c) => {
  const l = rb(rng, c, 2, 10), w = ri(rng, 2, 6), h = ri(rng, 2, 6), ans = l * w * h;
  return q({ topic: "volume", prompt: c.t("lm.q.volume"), answerType: "number", answer: String(ans), visual: { type: "cuboid", l, w, h, unit: "cm" },
    explain: [c.t("lm.x.volDef"), c.t("lm.x.volMul", { l, w, h, a: l * w, r: ans })] }, [ans]);
});

export const MATHS: Generator[] = G;
