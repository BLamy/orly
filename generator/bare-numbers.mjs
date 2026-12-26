// bare-numbers.mjs — numbers a line says or shows that none of its quotes has, and where the fetched sources do have them.
//
// Under the video a viewer sees each line's quotes, and can only check a number that is in one. A number without its quote was
// the commonest larger fault the graders found in the first 42 renewed books. Often the passage had been fetched and nobody
// had copied it: "| 10% | 56.63 | 56.57 | 57.18 | 58.60 | 70.22 |" stood in the file under a line that seemed to have no source.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SMALL = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
// no prototype: "constructor" is a word in these books, not a number
const TENS = { __proto__: null, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const THOUSANDS = { __proto__: null, thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 };
const K = { __proto__: null, k: 1e3, m: 1e6, b: 1e9, bn: 1e9, t: 1e12, ...THOUSANDS };
const BYTES = { __proto__: null, kb: 1, mb: 2, gb: 3, tb: 4, pb: 5, kilobyte: 1, megabyte: 2, gigabyte: 3, terabyte: 4, petabyte: 5 };

/** What a number may stand for: "1.2 TB" is 1.2, 1.2e12 and 1.2 × 1024⁴; "96.8%" is 96.8 and 0.968. */
function meanings(value, unit = '') {
  const u = unit.toLowerCase().replace(/ib$/, 'b').replace(/s$/, '');
  if (u === '%' || u === 'percent') return [value, value / 100];
  if (K[u]) return [value, value * K[u]];
  return BYTES[u] ? [value, value * 1000 ** BYTES[u], value * 1024 ** BYTES[u]] : [value];
}

/** A number as it is told to a reader: with its unit when the unit says how big it is, "768 MB". */
function named(value, unit, words) {
  const means = meanings(value, unit);
  return { value, means, words: means.length > 1 ? `${words}${unit === '%' ? '' : ' '}${unit}` : words };
}

/** The numbers of a text, in digits or in words: [{ value, means, words }]. Names that hold a number (V3, GPT-5, 10.0.2.15) aren't numbers. */
export function numbersIn(text) {
  const words = String(text ?? '').replace(/(\d)[,\u2009\u202f](?=\d{3}(?!\d))/g, '$1').replace(/(?<=[a-z])-(?=[a-z])/gi, ' ').replace(/(?<=\d%?)\s*[–—→-]\s*(?=[$€£]?\d)/g, ' to ').replace(/([\d.]*\d)(%|[kmgt]i?b\b|[kmbt]\b)/gi, '$1 $2').split(/\s+/).filter(Boolean);
  const out = [];
  let [said, whole, part, tail] = [[], 0, null, ''];   // a number being said: "two hundred | fifty six | point | six seven"
  const close = (unit) => {
    if (said.length) {
      const value = Number(`${whole + (part ?? 0)}${tail ? `.${tail}` : ''}`);
      out.push(named(value, unit, said.join(' ')));
    }
    [said, whole, part, tail] = [[], 0, null, ''];
  };
  let decimals = false;
  words.forEach((raw, i) => {
    const w = raw.toLowerCase().replace(/^[^\p{L}\p{N}%.]+|[^\p{L}\p{N}%]+$/gu, '');
    const after = (words[i + 1] ?? '').replace(/[^\p{L}\p{N}%]+$/gu, '');
    const next = after.toLowerCase();
    const small = SMALL.indexOf(w);
    const size = THOUSANDS[w.replace(/s$/, '')];   // "the thirty-thousands" too
    const plain = raw.replace(/^[("'“‘«[{]+/, '').replace(/[^\p{L}\p{N}.%×]+$/u, '').replace(/\.$/, '');   // "(768" of "(768 MB)"
    const digits = /^[$€£~≈<>±+x×-]*(\d+(?:\.\d+)?|\.\d+)[x×]?$/.exec(plain.toLowerCase());
    if (digits) {
      close();
      decimals = false;
      out.push(named(Number(digits[1]), after, plain));
      return;
    }
    if (decimals && small >= 0 && small < 10) { tail += small; said.push(w); }
    else if (w === 'point' && said.length && SMALL.indexOf(next) >= 0) { decimals = true; said.push(w); }
    else if (size && said.length) {
      const n = Number(`${part ?? 0}${tail ? `.${tail}` : ''}`) || 1;
      [whole, part, tail, decimals] = [whole + n * size, null, '', false];
      said.push(w);
      if (!Number.isInteger(n)) close();   // "one point four trillion | two years later"
    } else if (w === 'hundred' && said.length) { part = (part || 1) * 100; said.push(w); }
    else if (w === 'a' && (next === 'hundred' || THOUSANDS[next])) { close(); decimals = false; part = 1; said = ['a']; }
    else if (small >= 0 || TENS[w]) {
      const v = small >= 0 ? small : TENS[w];
      const year = said.length === 1 && (part === 19 || part === 20) && v >= 10;   // "twenty eighteen", "nineteen ninety | six"
      const joins = said.length && !decimals && (part === null || (part % 100 === 0 && part > 0) || (part % 10 === 0 && part % 100 >= 20 && v > 0 && v < 10));
      if (year) part *= 100;
      else if (!joins) { close(); decimals = false; }
      part = (part ?? 0) + v;
      said.push(w);
    } else if (!(w === 'and' && said.at(-1)?.match(/hundred|thousand|million/) && (SMALL.includes(next) || TENS[next.split('-')[0]]))) { close(w); decimals = false; }
    if (/[,;:.?!—–)]$/.test(raw) && said.length) { close(); decimals = false; }
  });
  close();
  return out;
}

const figures = (v) => String(v).replace('.', '').replace(/^0+/, '').replace(/0+$/, '').length;
/** The same number, or the one a person would say for it: 1,418 is "fourteen hundred", 56.57 "fifty six". */
function same(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  const n = Math.max(2, figures(a));
  const size = 10 ** (Math.floor(Math.log10(Math.abs(a))) - n + 1);
  return Math.abs(Math.round(b / size) * size - a) < size / 1e3 || Math.abs(Math.trunc(b / size + 1e-9) * size - a) < size / 1e3;
}
const either = (a, b) => a.means.some((x) => b.means.some((y) => same(x, y)));

const NUMBER = String.raw`(\d[\d,]*(?:\.\d+)?)`;
const SUM = new RegExp(String.raw`(?<![\p{L}\d.,])${NUMBER}%?(?:\s?\p{L}[\p{L}/²³-]*){0,3}\s*([×÷+−*·/→]|->|(?<=\s)-(?=\s)|(?<=[\s\d])x(?=[\s\d])|\b(?:times|plus|minus|over|divided by|to|vs|versus|against)\b)\s*(?=[$€£~≈]?${NUMBER})`, 'gu');
/** From one number to another: the difference, how many times, by what percent. "0 to 255" and "v1 → 100" are no change of size. */
const change = (a, b) => (a > 1 && b > 1 ? [Math.abs(a - b), a / b, b / a, Math.abs((100 * (b - a)) / a)] : []);
const RESULT = { '×': (a, b) => [a * b], '+': (a, b) => [a + b], '−': (a, b) => [a - b], '÷': (a, b) => [a / b], '→': change };
const SIGN = { __proto__: null, x: '×', '*': '×', '·': '×', times: '×', plus: '+', '-': '−', minus: '−', '/': '÷', over: '÷', 'divided by': '÷', '->': '→', to: '→', vs: '→', versus: '→', against: '→' };
const EQUALS = /(?:[=≈]|\bis\b)\s*(?:about|roughly|around|nearly|~|≈)?\s*(?=[$€£]?\d)/g;

/**
 * What a text works out by writing the sum down: 7 and 143 of "14 GB ÷ 2 TB/s = 7 ms", 24 of "6 layers x 4 seats", 5.65 of
 * "29.26 → 34.91". Only what is written counts: among a table's numbers, some two of them make nearly any other.
 */
export function sums(text) {
  return text.split(/[.;|\n](?=\s|$)/).flatMap((clause) => {
    const pairs = [...clause.matchAll(SUM)].map(({ index, 1: a, 2: sign, 3: b }) => [SIGN[sign] ?? sign, ...[a, b].map((x) => Number(x.replaceAll(',', ''))), index]);
    const from = pairs.find(([sign]) => sign !== '→')?.[3] ?? Infinity;   // what stands before the sum isn't its result
    const results = [...clause.matchAll(EQUALS)].filter((m) => m.index > from).flatMap((m) => numbersIn(clause.slice(m.index + m[0].length)).slice(0, 1));
    return [...results, ...pairs.flatMap(([sign, a, b]) => RESULT[sign](a, b)).filter((x) => x > 0 && Number.isFinite(x)).map((value) => ({ value, means: [value] }))];
  });
}

const OWN = /\b(examples?|made[- ]up|our own|invented|simulated|simulation|illustrative|illustration|sketch|schematic|worked out|not (?:real|measured|to scale)|drawn here|toy)\b/i;
/** "Two steps" is a count and needs no source; "2 TB" and "five percent" are measured. "One hundred percent" is everything. */
const counts = (n) => (Number.isInteger(n.value) && n.value <= 12 && n.means.length === 1) || (n.value === 100 && n.means.includes(1));

/** "Nearly double the throughput", "ten times faster", "a third of the memory": a size without a figure. */
const RATIO = /\b(?:double[sd]?|twice|triple[sd]?|tenfold|halve[sd]?|half (?:of|the|as)|an? (?:third|quarter|fifth|tenth)(?: of| as)?|(?:two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|a hundred|a thousand|\d+) times)\b/i;

/** Every number of a quote, those inside names too: BF16 is a source for "sixteen bit". */
const quoted = (t) => [...numbersIn(t), ...(String(t).replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) ?? []).map((d) => ({ value: Number(d), means: [Number(d)], words: d }))];

/**
 * The numbers a line says or shows that no quote has, unless the viewer sees the sum that gives them, or is told that they are an
 * example. `quotes` are the line's own, `elsewhere` those of the rest of the book: a reader can find a number there too. A size
 * told as a ratio is asked for only when the line has no quote at all, since a source may put it in many ways.
 */
export function bareNumbers({ say = '', text = [] }, quotes, elsewhere = []) {
  if (OWN.test([say, ...text].join(' '))) return [];
  const ratio = quotes.length ? null : RATIO.exec(say)?.[0];
  const have = [...[...quotes, ...elsewhere].flatMap(quoted), ...sums([...text, say].join(' | '))];
  const mine = [...text.flatMap(numbersIn), ...numbersIn(say)].filter((n) => !counts(n));
  const bare = [];
  for (const n of mine) {
    if (!have.some((q) => either(n, q)) && !bare.some((x) => either(n, x) || either(x, n))) bare.push(n);
  }
  return ratio && !bare.length ? [{ value: NaN, means: [], words: ratio }] : bare;
}

/** The lines of a plan that give such numbers: [{ chapter, line, say, bare }], with `about` for the search and `backed`: it has a quote. */
export function bareLines(plan) {
  const quotes = (l) => (l.claim?.sources ?? []).map((s) => s.quote);
  const all = plan.chapters.flatMap((c) => c.lines.flatMap(quotes));
  return plan.chapters.flatMap((c, i) => c.lines.flatMap((l, line) => {
    const bare = bareNumbers(l, quotes(l), all);
    return bare.length ? [{ key: `${i + 1}.${line}`, chapter: i + 1, line, say: l.say, text: l.text ?? [], backed: quotes(l).length > 0, about: [l.say, ...(l.text ?? [])].join(' '), bare }] : [];
  }));
}

const TEXT = /\.(txt|md|mdx|rst|html?|json|ya?ml|toml|csv|tsv|[cm]?[jt]sx?|py|rs|go|c|cc|cpp|h|hpp|java|kt|swift|sh|sql|tex)$/i;
const DOCS = /\.(txt|md|mdx|rst|html?|tex)$/i;
const LARGE = { docs: 5e6, other: 3e5 };
const short = (v) => String(Number(v.toPrecision(6)));
/** How a source may write it: 1418 and 1,418; 0.968 for 96.8%; "21 T", "21 trillion" or "21 TFLOPS" for twenty one trillion. */
function written({ value, means, words }) {
  const forms = [short(value), short(value).replace(/^\d{4,}/, (d) => d.replace(/\B(?=(\d{3})+$)/g, ','))];
  if (/%$/.test(words) || means[1] === value / 100) forms.push(short(value / 100));
  const plain = [...new Set(forms)].map((x) => (x.includes('.') ? `${x.replace('.', '\\.')}0*` : `${x}(?:\\.0+)?`)).join('|');   // 56.5 is 56.50 and 56 is 56.0, but 20 isn't 200
  const big = [1e12, 1e9, 1e6].map((k) => value / k).find((x) => x >= 1);
  const large = big && figures(big) <= 4 ? `|${short(big).replaceAll('.', '\\.')}\\s?(?:[MBT]\\b|[mbt]illion|[KMGT]i?B|[GTP](?:FL)?OPS)` : '';
  return new RegExp(`(?<![\\d.,])(?:(?:${plain})(?![\\d]|[.,]\\d)${large})`);
}
const stems = (t) => new Set((String(t).toLowerCase().match(/\p{L}{5,}/gu) ?? []).map((w) => w.slice(0, 6)));

/**
 * Where the fetched sources have those numbers. `wanted` is [{ key, about, bare }]; the answer has up to three passages for each
 * key, the likeliest first: { file, line, quote }. One round number alone proves nothing, so a passage needs two of the
 * numbers, or one that is seldom a coincidence and some of the line's words.
 */
export function passages(sources, wanted) {
  const found = new Map(wanted.map((w) => [w.key, []]));
  const looks = wanted.map((w) => ({ ...w, tests: w.bare.filter((n) => n.means.length).map((n) => [written(n), figures(n.value) >= 3]), words: stems(w.about) })).filter((w) => w.tests.length);
  if (!looks.length || !existsSync(sources)) return found;
  for (const file of readdirSync(sources, { recursive: true })) {
    const path = join(sources, file);
    if (!TEXT.test(file) || /(^|\/)(node_modules|package-lock\.json|index\.json)/.test(file)) continue;
    const [docs, about] = [DOCS.test(file), statSync(path, { throwIfNoEntry: false })];
    if (!about?.isFile() || about.size > (docs ? LARGE.docs : LARGE.other)) continue;
    const whole = readFileSync(path, 'utf8');
    const here = looks.filter((l) => l.tests.some(([t]) => t.test(whole)));
    if (!here.length) continue;
    whole.split('\n').forEach((line, i) => {
      if (line.length > 4000) return;
      for (const l of here) {
        const hits = l.tests.filter(([t]) => t.test(line));
        if (!hits.length) continue;
        const shared = [...stems(line)].filter((w) => l.words.has(w)).length;
        const rare = hits.some(([, r]) => r);
        if (hits.length < 2 && !(rare && shared) && shared < 3) continue;
        const at = Math.max(0, line.search(hits[0][0]) - 110);
        found.get(l.key).push({ file, line: i + 1, quote: line.trim().length <= 240 ? line.trim() : line.slice(at, at + 240).trim(), score: hits.length * 2 + (rare ? 2 : 0) + (docs ? 2 : 0) + Math.min(shared, 5) });
      }
    });
  }
  for (const [k, list] of found) found.set(k, [...new Map(list.sort((a, b) => b.score - a.score).map((p) => [p.quote, p])).values()].slice(0, 3).map(({ file, line, quote }) => ({ file, line, quote })));
  return found;
}
