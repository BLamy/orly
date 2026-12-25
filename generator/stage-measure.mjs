// What can be measured about one frame of a chapter: is the text big enough, on the stage, clear of its neighbours and
// of the captions; is the frame crowded or empty; is old text still showing through. Shared by scene-watch.mjs (while
// drawing) and the grader (on the finished book).

/** Limits, in pixels of the 1280×720 stage. A phone shows that stage about 380 px wide. */
export const LIMITS = { textSize: 18, words: 46, labels: 18, captionTop: 634, coverage: 0.16 };

/** Runs in the page. Looks at whatever is inside `selector` and returns plain data. */
export function measureStage({ selector, limits }) {
  const host = document.querySelector(selector);
  const svg = host?.querySelector('svg');
  if (!svg) return { missing: true };
  const S = svg.getBoundingClientRect();
  const k = 1280 / S.width;
  const at = (r) => ({ x: (r.left - S.left) * k, y: (r.top - S.top) * k, w: r.width * k, h: r.height * k });
  const cache = new Map();
  const opacity = (el) => {
    if (!el || el === svg || !(el instanceof Element)) return 1;
    if (cache.has(el)) return cache.get(el);
    const cs = getComputedStyle(el);
    const own = cs.display === 'none' || cs.visibility === 'hidden' ? 0 : Number(cs.opacity);
    const all = own === 0 ? 0 : own * opacity(el.parentElement);
    cache.set(el, all);
    return all;
  };
  const labels = [];
  const add = (el, size, ink, bare = { top: 0, bottom: 0 }) => {
    const words = el.textContent.replace(/\s+/g, ' ').trim();
    const box = at(el.getBoundingClientRect());
    if (words && box.w > 1 && box.h > 1 && ink > 0.04) labels.push({ words, ...box, size, ink, bare, math: el.tagName !== 'text' });
  };
  // A line's box has room for the font's tallest and lowest letters. "150M" fills only the middle of it, so a word set
  // just below touches the box and not the number. This is the empty part above and below, for one level line of text.
  const pen = document.createElement('canvas').getContext('2d');
  const bareOf = (t, cs, m) => {
    const size = parseFloat(cs.fontSize);
    const scale = m ? Math.hypot(m.a, m.b) * k : k;
    if (!m || Math.abs(m.b) > 0.01 * Math.abs(m.a) || t.getBoundingClientRect().height * k > 1.7 * size * scale) return undefined;
    if ([...t.querySelectorAll('tspan')].some((s) => getComputedStyle(s).fontSize !== cs.fontSize)) return undefined;
    pen.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const ink = pen.measureText(t.textContent);
    return {
      top: Math.max(0, ink.fontBoundingBoxAscent - ink.actualBoundingBoxAscent) * scale,
      bottom: Math.max(0, ink.fontBoundingBoxDescent - ink.actualBoundingBoxDescent) * scale,
    };
  };
  for (const t of svg.querySelectorAll('text')) {
    const m = t.getScreenCTM();
    const cs = getComputedStyle(t);
    // tspans may set their own size; the smallest one is what has to be readable
    const sizes = [cs, ...[...t.querySelectorAll('tspan')].filter((s) => s.textContent.trim()).map((s) => getComputedStyle(s))].map((c) => parseFloat(c.fontSize));
    add(t, Math.min(...sizes) * (m ? Math.hypot(m.a, m.b) : 1) * k, opacity(t) * Number(cs.fillOpacity || 1), bareOf(t, cs, m));
  }
  for (const f of svg.querySelectorAll('foreignObject')) {
    const inner = f.querySelector('.katex') ?? f.firstElementChild;
    if (!inner) continue;
    const m = f.getScreenCTM();
    // KaTeX repeats a formula for screen readers; read only what is painted
    const painted = inner.querySelector('.katex-html') ?? inner;
    add(painted, parseFloat(getComputedStyle(inner).fontSize) * (m ? Math.hypot(m.a, m.b) : 1) * k, opacity(painted));
  }

  const seen = labels.filter((l) => l.ink >= 0.3);
  const name = (l) => `“${l.words.slice(0, 34)}”`;
  const found = { small: [], clipped: [], overlaps: [], underCaption: [], ghosts: [] };
  for (const l of seen) {
    if (l.size < limits.textSize - 0.25) found.small.push(`${name(l)} ${l.size.toFixed(0)}px`);
    const over = Math.max(0, -l.x, l.x + l.w - 1280, -l.y, l.y + l.h - 720);
    if (over > 3 && l.x < 1280 && l.y < 720 && l.x + l.w > 0 && l.y + l.h > 0) found.clipped.push(`${name(l)} by ${over.toFixed(0)}px`);
    if (l.y + l.h > limits.captionTop && l.y < 712) found.underCaption.push(name(l));
  }
  const tall = (l) => l.h - l.bare.top - l.bare.bottom;
  for (let i = 0; i < seen.length; i++) {
    for (let j = i + 1; j < seen.length; j++) {
      const [a, b] = [seen[i], seen[j]];
      const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const h = Math.min(a.y + a.h - a.bare.bottom, b.y + b.h - b.bare.bottom) - Math.max(a.y + a.bare.top, b.y + b.bare.top);
      if (w > 3 && h > 5 && w * h > 0.18 * Math.min(a.w * tall(a), b.w * tall(b))) found.overlaps.push(`${name(a)} on ${name(b)}`);
    }
  }
  for (const l of labels) if (l.ink < 0.3 && l.ink >= 0.07 && l.size >= 14) found.ghosts.push(name(l));

  // how much of the stage the drawing reaches
  let [x0, y0, x1, y1] = [1280, 720, 0, 0];
  const cells = new Set();
  for (const el of svg.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon,text,image,use,canvas,foreignObject')) {
    if (el.closest('defs,clipPath,mask') || opacity(el) < 0.12) continue;
    const b = at(el.getBoundingClientRect());
    if (b.w > 1240 && b.h > 690) continue; // a backdrop
    const [l, t, r, d] = [Math.max(0, b.x), Math.max(0, b.y), Math.min(1280, b.x + b.w), Math.min(720, b.y + b.h)];
    if (r <= l || d <= t) continue;
    [x0, y0, x1, y1] = [Math.min(x0, l), Math.min(y0, t), Math.max(x1, r), Math.max(y1, d)];
    for (let cx = Math.floor(l / 40); cx * 40 < r; cx++) for (let cy = Math.floor(t / 40); cy * 40 < d; cy++) cells.add(cx + cy * 32);
  }
  const words = seen.reduce((n, l) => n + l.words.split(' ').length, 0);
  let hash = 5381;
  const html = svg.innerHTML;
  for (let i = 0; i < html.length; i++) hash = ((hash << 5) + hash + html.charCodeAt(i)) | 0;
  return {
    labels: seen.length,
    words,
    coverage: Math.max(0, (x1 - x0) * (y1 - y0)) / (1280 * 720),
    filled: cells.size / (32 * 18),
    crowded: words > limits.words || seen.length > limits.labels,
    empty: Math.max(0, (x1 - x0) * (y1 - y0)) / (1280 * 720) < limits.coverage,
    canvas: !!host.querySelector('canvas'),
    hash,
    text: seen.map((l) => l.words),
    ...found,
  };
}

/** Join what was found at each sampled moment into problems with a start and an end. */
export function summarise(samples, step) {
  const kinds = {
    small: 'text smaller than 18px',
    clipped: 'text cut off by the edge',
    overlaps: 'text on top of text',
    underCaption: 'text behind the captions',
    ghosts: 'half-faded text showing through',
  };
  const problems = [];
  for (const [kind, label] of Object.entries(kinds)) {
    const open = new Map();
    for (const s of samples) {
      const now = new Set(s[kind].map((x) => x.replace(/ (?:by )?\d+px$/, '')));
      for (const x of now) if (!open.has(x)) open.set(x, { kind, what: s[kind].find((y) => y.startsWith(x)), from: s.t, to: s.t });
      for (const [x, p] of open) {
        if (now.has(x)) p.to = s.t;
        else { problems.push({ ...p, label }); open.delete(x); }
      }
    }
    for (const p of open.values()) problems.push({ ...p, label });
  }
  const run = (test, kind, label, least) => {
    let from = null;
    for (const [i, s] of [...samples, null].entries()) {
      if (s && test(s)) from ??= s.t;
      else if (from !== null) {
        const to = samples[i - 1].t;
        if (to - from >= least) problems.push({ kind, label, what: '', from, to });
        from = null;
      }
    }
  };
  run((s) => s.crowded, 'crowded', `more than ${LIMITS.words} words or ${LIMITS.labels} labels at once`, 1.5);
  run((s) => s.empty, 'empty', 'almost nothing on the stage', 2);
  // a label passing over another in the middle of a move is not worth a note, nor is one seen small once as it grows in
  return problems
    .filter((p) => !(['overlaps', 'clipped', 'ghosts'].includes(p.kind) && p.to - p.from < step * 3 - 1e-6))
    .filter((p) => !(['small', 'underCaption'].includes(p.kind) && p.to === p.from))
    .sort((a, b) => a.from - b.from);
}

/** When each piece of text is on the stage. A counter running up is left out until it rests on a value. */
export function labelTimes(samples, least = 0.5) {
  const open = new Map();
  const out = [];
  for (const s of samples) {
    const now = new Set(s.text);
    for (const text of now) if (!open.has(text)) open.set(text, { text, from: s.t, to: s.t });
    for (const [text, run] of open) {
      if (now.has(text)) run.to = s.t;
      else {
        out.push(run);
        open.delete(text);
      }
    }
  }
  return [...out, ...open.values()].filter((r) => r.to - r.from >= least - 1e-6).sort((a, b) => a.from - b.from || a.to - b.to);
}

/** The same words in two places at once: which of the two things do they name? */
export function doubles(samples, step, least = 2) {
  const twice = samples.map((s) => ({ t: s.t, text: [...new Set(s.text.filter((x, i) => s.text.indexOf(x) !== i))].filter((x) => /\p{L}.*\s.*\p{L}|\p{L}{6}/u.test(x) && !/^an example$/i.test(x)) }));
  return labelTimes(twice, Math.max(step, least));
}

const sound = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}.%]+/gu, '').replace(/(?<!\d)\.|\.(?!\d)/g, '');

/**
 * Labels that show something the narrator also says, and how long after the word each appears (negative: before it).
 * `lines` have `words`, [word, start, end]. A label is matched by its number, or by its whole phrase of two words or
 * more, to the nearest time that is said in the same line or the one beside it. A single common word is no match: it
 * may well be another use of the word. `number` says whether it shows one: a result may not come before its word, but a
 * name may stand beside its object as soon as the object is there.
 */
export function labelsAgainstWords(labels, lines) {
  const said = lines.flatMap((l, i) => (l.words ?? []).map(([w, from]) => ({ w: sound(w), at: from, line: i })));
  return labels.flatMap(({ text, from }) => {
    const words = text.split(/\s+/).map(sound).filter(Boolean);
    const number = words.find((w) => /\d/.test(w))?.replace(/%$/, '');
    if (!number && words.length < 2) return [];
    const line = Math.max(0, lines.findLastIndex((l) => l.at <= from + 0.1));
    const near = said.filter((s, i) => Math.abs(s.line - line) <= 1 && (number ? s.w.replace(/%$/, '') === number : words.every((w, k) => said[i + k]?.w === w)));
    if (!near.length) return [];
    const { at } = near.sort((a, b) => Math.abs(a.at - from) - Math.abs(b.at - from))[0];
    return [{ text, at: from, after: Math.round((from - at) * 10) / 10, number: !!number }];
  });
}

/** Stretches in which nothing on the stage changes. */
export function stills(samples, least = 4) {
  const out = [];
  let from = 0;
  for (let i = 1; i <= samples.length; i++) {
    if (i < samples.length && samples[i].hash === samples[from].hash && !samples[i].canvas) continue;
    const length = samples[i - 1].t - samples[from].t;
    if (length >= least) out.push({ from: samples[from].t, to: samples[i - 1].t, length });
    from = i;
  }
  return out;
}
