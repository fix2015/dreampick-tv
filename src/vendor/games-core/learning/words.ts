// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Non-maths generators: spelling and punctuation (English content, so English only), emoji odd-one-out, general
 *  knowledge (days, months, seasons, animal groups, planets — names come from Intl or translations) and logic patterns.
 *  The word lists were written for this game, roughly following each year's spelling expectations. */
import type { Rng } from "../rng";
import type { Generator, Question, Year } from "./types";
import { pick, ri, shuffled, textChoices } from "./util";

/** ~60 words per year (Reception = simple CVC and first tricky words … Year 6 = statutory-list style words). */
export const SPELLING: Record<Year, string[]> = {
  0: ["cat", "dog", "sun", "hat", "pig", "bed", "cup", "red", "big", "run", "sit", "map", "pen", "box", "hop", "fan", "bus", "net", "leg", "jam", "fox", "bat", "top", "mud", "wet", "pot", "dig", "hug", "zip", "van", "the", "and", "was", "you", "said", "she", "he", "we", "me", "be", "go", "no", "to", "into", "my", "like", "have", "come", "some", "they", "ship", "fish", "chip", "shop", "moon", "book", "rain", "tree", "frog", "duck"],
  1: ["friend", "school", "where", "there", "come", "some", "once", "love", "here", "today", "push", "pull", "full", "house", "your", "says", "were", "does", "they", "their", "people", "little", "ask", "play", "night", "light", "green", "sleep", "brown", "cloud", "snail", "train", "chair", "spoon", "boat", "coat", "storm", "farm", "girl", "bird", "turn", "nurse", "toy", "boy", "blue", "glue", "teeth", "queen", "jump", "lunch", "sheep", "thank", "think", "white", "phone", "smile", "stone", "cake", "tune", "shark"],
  2: ["because", "children", "climb", "every", "everybody", "even", "great", "break", "steak", "pretty", "beautiful", "after", "fast", "last", "past", "father", "class", "grass", "pass", "plant", "path", "bath", "hour", "move", "prove", "improve", "sure", "sugar", "eye", "could", "should", "would", "who", "whole", "any", "many", "clothes", "busy", "people", "water", "again", "half", "money", "listen", "laugh", "parents", "Christmas", "kind", "mind", "behind", "child", "wild", "most", "only", "both", "old", "cold", "gold", "hold", "told"],
  3: ["accident", "actually", "address", "answer", "appear", "arrive", "believe", "bicycle", "breath", "breathe", "build", "busy", "business", "calendar", "caught", "centre", "century", "certain", "circle", "complete", "consider", "continue", "decide", "describe", "different", "difficult", "disappear", "early", "earth", "eight", "enough", "exercise", "experience", "famous", "favourite", "February", "forward", "fruit", "grammar", "group", "guard", "guide", "heard", "heart", "height", "history", "imagine", "island", "knowledge", "learn", "length", "library", "material", "medicine", "mention", "minute", "natural", "naughty", "notice", "often"],
  4: ["occasion", "opposite", "ordinary", "particular", "peculiar", "perhaps", "popular", "position", "possess", "possession", "possible", "potatoes", "pressure", "probably", "promise", "purpose", "quarter", "question", "recent", "regular", "reign", "remember", "sentence", "separate", "special", "straight", "strange", "strength", "suppose", "surprise", "therefore", "though", "although", "thought", "through", "various", "weight", "woman", "women", "information", "invention", "adoration", "sensation", "preparation", "admiration", "happily", "angrily", "basically", "frantically", "dramatically", "measure", "treasure", "pleasure", "enclosure", "creature", "furniture", "picture", "nature", "adventure", "mixture"],
  5: ["accommodate", "accompany", "according", "achieve", "aggressive", "amateur", "ancient", "apparent", "appreciate", "attached", "available", "average", "awkward", "bargain", "bruise", "category", "cemetery", "committee", "communicate", "community", "competition", "conscience", "conscious", "controversy", "convenience", "correspond", "criticise", "curiosity", "definite", "desperate", "determined", "develop", "dictionary", "disastrous", "embarrass", "environment", "equipment", "especially", "exaggerate", "excellent", "existence", "explanation", "familiar", "foreign", "forty", "frequently", "government", "guarantee", "harass", "hindrance", "identity", "immediately", "individual", "interfere", "interrupt", "language", "leisure", "lightning", "marvellous", "mischievous"],
  6: ["muscle", "necessary", "neighbour", "nuisance", "occupy", "occur", "opportunity", "parliament", "persuade", "physical", "prejudice", "privilege", "profession", "programme", "pronunciation", "queue", "recognise", "recommend", "relevant", "restaurant", "rhyme", "rhythm", "sacrifice", "secretary", "shoulder", "signature", "sincere", "sincerely", "soldier", "stomach", "sufficient", "suggest", "symbol", "system", "temperature", "thorough", "twelfth", "variety", "vegetable", "vehicle", "yacht", "ambitious", "cautious", "fictitious", "infectious", "nutritious", "official", "special", "artificial", "partial", "confidential", "essential", "observant", "expectant", "hesitant", "tolerant", "innocence", "decency", "frequency", "independence"],
};

/** Plausible misspellings: the mistakes children actually make (doubling, silent letters, vowel swaps, ie/ei…). */
export function misspellings(word: string, rng: Rng): string[] {
  const out = new Set<string>();
  const w = word;
  const rules: [RegExp, string][] = [[/ie/, "ei"], [/ei/, "ie"], [/ph/, "f"], [/ck/, "k"], [/tion$/, "shun"], [/tion/, "sion"], [/sion/, "tion"], [/ou/, "ow"], [/ee/, "ea"], [/ea/, "ee"], [/ai/, "ay"], [/igh/, "i"], [/ture$/, "cher"], [/ous$/, "us"], [/ful$/, "full"], [/le$/, "el"], [/er$/, "a"], [/c(?=[ei])/, "s"], [/s(?=[ei])/, "c"], [/wh/, "w"], [/kn/, "n"], [/mb$/, "m"], [/y$/, "ey"], [/ence$/, "ance"], [/ance$/, "ence"], [/ant$/, "ent"], [/ent$/, "ant"], [/ss/, "s"], [/ll/, "l"], [/mm/, "m"], [/rr/, "r"], [/cc/, "c"], [/tt/, "t"], [/pp/, "p"]];
  for (const [re, to] of rules) if (re.test(w)) out.add(w.replace(re, to));
  // double / undouble a middle consonant
  for (let i = 1; i < w.length - 1; i++) if (/[bcdfglmnprst]/.test(w[i]) && w[i] !== w[i + 1] && w[i] !== w[i - 1]) { out.add(w.slice(0, i + 1) + w[i] + w.slice(i + 1)); break; }
  // swap two neighbouring letters (not the first)
  const i = ri(rng, 1, Math.max(1, w.length - 2));
  if (w[i] !== w[i + 1] && i + 1 < w.length) out.add(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
  // vowel swaps
  const V: Record<string, string> = { a: "e", e: "i", i: "e", o: "u", u: "o" };
  const vs = [...w].map((ch, k) => (V[ch] && k > 0 ? k : -1)).filter((k) => k >= 0);
  for (const k of shuffled(rng, vs).slice(0, 3)) out.add(w.slice(0, k) + V[w[k]] + w.slice(k + 1));
  // silent e
  if (w.endsWith("e") && w.length > 3) out.add(w.slice(0, -1)); else if (/[^aeiouy]$/.test(w)) out.add(w + "e");
  out.delete(w);
  // short words (she, my, the…): sound-alike swaps, then doubling or dropping a letter, until there are 3
  if (out.size < 3) for (const [re, to] of [[/sh/, "ch"], [/th/, "f"], [/y$/, "i"], [/e$/, "ee"], [/o/, "oa"], [/a/, "ai"], [/c/, "k"], [/k/, "c"], [/i/, "y"], [/u/, "oo"]] as [RegExp, string][]) if (re.test(w)) out.add(w.replace(re, to));
  for (let k = 0; out.size < 3 + 1 && k < w.length; k++) { out.add(w.slice(0, k + 1) + w[k] + w.slice(k + 1)); if (w.length > 2) out.add(w.slice(0, k) + w.slice(k + 1)); }
  out.delete(w);
  return shuffled(rng, [...out].filter((x) => x.length > 1 && x !== w));
}

const G: Generator[] = [];
const add = (g: Generator) => G.push(g);
const q = (o: Omit<Question, "max"> & { max?: number }): Question => ({ max: 0, ...o });

add({ id: "spelling", kind: "words", years: [0, 6], langs: ["en"], weight: 3, make(rng, c) {
  // easier band draws from last year's list too, harder band from next year's
  const yrs = [c.year, ...(c.band === 0 && c.year > 0 ? [c.year - 1] : []), ...(c.band === 2 && c.year < 6 ? [c.year + 1] : [])] as Year[];
  const word = pick(rng, SPELLING[pick(rng, yrs)]);
  const wrong = misspellings(word, rng);
  return q({ topic: "spelling", kind: "words", prompt: c.t("lm.q.spell"), answerType: "choice", answer: word, choices: textChoices(rng, word, wrong),
    explain: [c.t("lm.x.spellSay", { w: word }), c.t("lm.x.spellLetters", { l: [...word].join("-") }), c.t("lm.x.spellTip")] });
} });

const CATS: Record<string, string[]> = {
  fruit: ["🍎", "🍌", "🍇", "🍓", "🍐", "🍊", "🍒", "🍍", "🥝", "🍉"],
  animals: ["🐶", "🐱", "🐰", "🐻", "🐮", "🐷", "🐸", "🐵", "🦁", "🐯"],
  vehicles: ["🚗", "🚌", "🚲", "🚂", "✈️", "🚀", "🚜", "🚑", "🚤", "🚁"],
  clothes: ["👕", "👖", "👗", "🧦", "🧢", "🧣", "👟", "🧤", "🥾", "👒"],
  weather: ["☀️", "🌧️", "❄️", "🌈", "⛅", "⚡", "🌪️", "🌫️"],
  vegetables: ["🥕", "🥦", "🌽", "🥔", "🍆", "🧅", "🥒", "🫑"],
};
add({ id: "oddOne", kind: "words", years: [0, 3], weight: 2, make(rng, c) {
  const [cat, other] = shuffled(rng, Object.keys(CATS));
  const three = shuffled(rng, CATS[cat]).slice(0, 3), odd = pick(rng, CATS[other]);
  return q({ topic: "oddOne", kind: "words", prompt: c.t("lm.q.oddOne"), answerType: "choice", answer: odd, choices: textChoices(rng, odd, three),
    explain: [c.t("lm.x.oddSame", { x: three.join(" "), cat: c.t(`lm.cat.${cat}`) }), c.t("lm.x.oddIs", { x: odd, cat: c.t(`lm.cat.${other}`) })] });
} });

const SENTENCES = ["My dog likes the park.", "We went to the beach on Saturday.", "Where is my red hat?", "Sam and Mia played football.", "Can you help me, please?", "The cat sat on the mat.", "On Monday we have swimming.", "I live in London.", "What time is it?", "Grandma made a big cake.", "Tom has two brothers.", "Our class visited the museum.", "Do you like apples?", "In July it is very hot.", "Ben ran to the shop.", "Is it raining outside?", "Lily found a shiny shell.", "We saw a fox in the garden.", "Have you finished your lunch?", "Paris is in France."];
const SENT_Y4 = [["It's raining again.", "Its raining again."], ["The dog wagged its tail.", "The dog wagged it's tail."], ["I bought apples, pears and plums.", "I bought apples pears and plums."], ["We're going home now.", "Were going home now."], ["The girl's bike is new.", "The girls bike is new."], ["\"Come here,\" said Mum.", "Come here, said Mum."], ["They're late for school.", "Their late for school."]];
add({ id: "punctuation", kind: "words", years: [2, 6], langs: ["en"], weight: 2, make(rng, c) {
  if (c.year >= 4 && rng() < 0.5) {
    const [good, bad] = pick(rng, SENT_Y4);
    const others = shuffled(rng, SENT_Y4.filter(([g]) => g !== good)).slice(0, 2).map(([, b]) => b);
    return q({ topic: "punctuation", kind: "words", prompt: c.t("lm.q.punct"), answerType: "choice", answer: good, choices: textChoices(rng, good, [bad, ...others]),
      explain: [c.t("lm.x.punctApos"), c.t("lm.x.punctRight", { s: good })] });
  }
  const s = pick(rng, SENTENCES);
  const end = s.slice(-1), body = s.slice(0, -1);
  const lowerFirst = s[0].toLowerCase() + s.slice(1);
  const noEnd = body;
  const wrongEnd = body + (end === "?" ? "." : "?");
  const lowName = s.replace(/(?<=\s)(Monday|Saturday|London|Paris|France|July|Sam|Mia|Tom|Ben|Lily|Grandma)/, (m) => m.toLowerCase());
  const lowI = s.replace(/^I /, "i ");
  const wrong = [lowerFirst, noEnd, wrongEnd, lowName, lowI].filter((x) => x !== s);
  const why = end === "?" ? c.t("lm.x.punctQ") : c.t("lm.x.punctStop");
  return q({ topic: "punctuation", kind: "words", prompt: c.t("lm.q.punct"), answerType: "choice", answer: s, choices: textChoices(rng, s, shuffled(rng, wrong)),
    explain: [c.t("lm.x.punctCap"), why, c.t("lm.x.punctRight", { s })] });
} });

// ---------- general knowledge ----------
const DAY = (lang: string, i: number) => new Intl.DateTimeFormat(lang, { weekday: "long" }).format(new Date(Date.UTC(2024, 0, 1 + i, 12))); // 2024-01-01 was a Monday
const MONTH = (lang: string, i: number) => new Intl.DateTimeFormat(lang, { month: "long" }).format(new Date(Date.UTC(2024, i, 10, 12)));
const cap = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
add({ id: "days", kind: "knowledge", years: [0, 2], make(rng, c) {
  const i = ri(rng, 0, 6), before = c.year >= 1 && rng() < 0.4, ans = (i + (before ? 6 : 1)) % 7;
  const name = (k: number) => cap(DAY(c.lang, k));
  return q({ topic: "days", kind: "knowledge", prompt: c.t(before ? "lm.q.dayBefore" : "lm.q.dayAfter", { d: name(i) }), answerType: "choice", answer: name(ans),
    choices: textChoices(rng, name(ans), [name((i + (before ? 1 : 6)) % 7), name((i + 2) % 7), name((i + 4) % 7), name(i)]),
    explain: [c.t("lm.x.weekOrder", { s: [0, 1, 2, 3, 4, 5, 6].map(name).join(", ") }), c.t(before ? "lm.x.dayBeforeIs" : "lm.x.dayAfterIs", { d: name(i), r: name(ans) })] });
} });
add({ id: "months", kind: "knowledge", years: [2, 4], make(rng, c) {
  const i = ri(rng, 0, 11), ans = (i + 1) % 12, name = (k: number) => cap(MONTH(c.lang, k));
  return q({ topic: "months", kind: "knowledge", prompt: c.t("lm.q.monthAfter", { m: name(i) }), answerType: "choice", answer: name(ans),
    choices: textChoices(rng, name(ans), [name((i + 11) % 12), name((i + 2) % 12), name((i + 6) % 12)]),
    explain: [c.t("lm.x.monthOrder", { s: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(name).join(", ") }), c.t("lm.x.dayAfterIs", { d: name(i), r: name(ans) })] });
} });
const SEASONS = ["spring", "summer", "autumn", "winter"];
add({ id: "seasons", kind: "knowledge", years: [1, 3], make(rng, c) {
  const i = ri(rng, 0, 3), ans = SEASONS[(i + 1) % 4], name = (s: string) => c.t(`lm.season.${s}`);
  return q({ topic: "seasons", kind: "knowledge", prompt: c.t("lm.q.seasonAfter", { s: name(SEASONS[i]) }), answerType: "choice", answer: name(ans), choices: textChoices(rng, name(ans), SEASONS.filter((s) => s !== ans).map(name)),
    explain: [c.t("lm.x.seasonOrder", { s: SEASONS.map(name).join(" → ") }), c.t("lm.x.dayAfterIs", { d: name(SEASONS[i]), r: name(ans) })] });
} });
const ANIMALS: [string, string][] = [["🐶", "mammal"], ["🐮", "mammal"], ["🐬", "mammal"], ["🦇", "mammal"], ["🐘", "mammal"], ["🦅", "bird"], ["🐧", "bird"], ["🦉", "bird"], ["🦜", "bird"], ["🐟", "fish"], ["🦈", "fish"], ["🐠", "fish"], ["🐍", "reptile"], ["🐢", "reptile"], ["🦎", "reptile"], ["🐊", "reptile"], ["🐸", "amphibian"], ["🐝", "insect"], ["🐞", "insect"], ["🦋", "insect"], ["🐜", "insect"]];
add({ id: "animalGroups", kind: "knowledge", years: [2, 4], make(rng, c) {
  const [e, g] = pick(rng, ANIMALS), name = (k: string) => c.t(`lm.group.${k}`);
  return q({ topic: "animalGroups", kind: "knowledge", prompt: c.t("lm.q.animalGroup"), answerType: "choice", answer: name(g), visual: { type: "row", items: [e] },
    choices: textChoices(rng, name(g), shuffled(rng, ["mammal", "bird", "fish", "reptile", "amphibian", "insect"].filter((k) => k !== g)).map(name)),
    explain: [c.t(`lm.x.group.${g}`), c.t("lm.x.groupIs", { e, g: name(g) })] });
} });
const PLANETS = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"];
const PLANET_Q: [string, string][] = [["closest", "mercury"], ["largest", "jupiter"], ["rings", "saturn"], ["red", "mars"], ["home", "earth"], ["hottest", "venus"], ["farthest", "neptune"]];
add({ id: "planets", kind: "knowledge", years: [5, 6], make(rng, c) {
  const [k, ans] = pick(rng, PLANET_Q), name = (p: string) => c.t(`lm.planet.${p}`);
  return q({ topic: "planets", kind: "knowledge", prompt: c.t(`lm.q.planet.${k}`), answerType: "choice", answer: name(ans), choices: textChoices(rng, name(ans), shuffled(rng, PLANETS.filter((p) => p !== ans)).map(name)),
    explain: [c.t("lm.x.planetOrder", { s: PLANETS.map(name).join(", ") }), c.t(`lm.x.planet.${k}`, { p: name(ans) })] });
} });

// ---------- logic patterns ----------
add({ id: "logic", kind: "logic", years: [2, 6], weight: 2, make(rng, c) {
  type Seq = { s: number[]; why: string; p?: Record<string, number> };
  const kinds: (() => Seq)[] = [
    () => { const a = ri(rng, 1, 20), d = ri(rng, 2, c.year >= 4 ? 25 : 10); return { s: [0, 1, 2, 3, 4].map((k) => a + k * d), why: "lm.x.logicAdd", p: { d } }; },
    () => { const a = ri(rng, 60, 120), d = ri(rng, 3, 12); return { s: [0, 1, 2, 3, 4].map((k) => a - k * d), why: "lm.x.logicSub", p: { d } }; },
    () => { const a = ri(rng, 1, 5); return { s: [0, 1, 2, 3, 4].map((k) => a * 2 ** k), why: "lm.x.logicDouble" }; },
    () => { const a = ri(rng, 1, 10); return { s: [0, 1, 2, 3, 4].map((k) => a + (k * (k + 1)) / 2), why: "lm.x.logicGrow" }; },
  ];
  if (c.year >= 5) kinds.push(() => ({ s: [1, 2, 3, 4, 5].map((k) => k * k + (c.band === 2 ? 1 : 0)), why: c.band === 2 ? "lm.x.logicSquarePlus" : "lm.x.logicSquare" }));
  if (c.year >= 5) kinds.push(() => { const a = ri(rng, 1, 3), b = ri(rng, 1, 4); const s = [a, b]; while (s.length < 5) s.push(s[s.length - 1] + s[s.length - 2]); return { s, why: "lm.x.logicFib" }; });
  const pool = c.band === 0 ? kinds.slice(0, 2) : c.band === 2 ? kinds.slice(2) : kinds;
  const { s, why, p } = pick(rng, pool)();
  const shown = s.slice(0, 4), ans = s[4];
  return q({ topic: "logic", kind: "logic", prompt: c.t("lm.q.seqNext", { s: shown.join(", ") }), answerType: "number", answer: String(ans), max: Math.max(...s),
    explain: [c.t(why, p ?? {}), c.t("lm.x.logicNext", { a: shown[3], r: ans })] });
} });

export const WORDS: Generator[] = G;
