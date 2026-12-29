// Transformers, chapter 3: one lane of eight chips and its attention arcs splits into three heads, each finding
// its own relation, then the lanes braid back into one stream, and each head's keys and values are kept.
import { MathLabel, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import type { ReactElement } from 'react';
import {
  ATTN,
  Arc,
  Arrow,
  Bars,
  Chip,
  DIM,
  Defs,
  Glow,
  HEAD_COLORS,
  INK,
  Label,
  Pool,
  SOFT,
  TROUBLE,
  barX,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-transformers-3';

// ── the sentence and three hand-built heads (real softmax of real dot products, over √d) ──
const TOKENS = ['the', 'cat', 'sat', 'because', 'it', 'was', 'so', 'tired'];
const N = TOKENS.length;
const D_K = 4;
const dotp = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
function softmaxRow(row: number[]): number[] {
  const m = Math.max(...row);
  const e = row.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
}
const attend = (Q: number[][], K: number[][]) => Q.map((q) => softmaxRow(K.map((k) => dotp(q, k) / Math.sqrt(D_K))));
// head 1: position. Keys are codes on a circle; each query is the code of the word before, amplified.
// The first word has nothing before it, so its query is zero and its row is spread evenly.
const posCode = (j: number) => {
  const th = (2 * Math.PI * j) / N;
  return [Math.cos(th), Math.sin(th), Math.cos(3 * th), Math.sin(3 * th)];
};
const K1 = TOKENS.map((_, j) => posCode(j));
const Q1 = TOKENS.map((_, i) => (i === 0 ? [0, 0, 0, 0] : posCode(i - 1).map((v) => 4 * v)));
// head 2: reference. Features [animate noun, verb, function word, degree]; "it" asks hard for an animate noun.
const K2 = [
  [0, 0, 1, 0],
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 0.9, 0],
  [0.2, 0, 0.5, 0],
  [0, 0.9, 0, 0],
  [0, 0, 0.3, 0.9],
  [0.2, 0.3, 0, 0.6],
];
const Q2 = K2.map((k, i) => (i === 4 ? [6, 0, 0, 0] : k.map((v) => 1.5 * v)));
// head 3: description. Features [noun, verb, adjective, degree word]; "so" asks for an adjective, "tired" for a noun.
const K3 = [
  [0, 0, 0, 0.2],
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 0, 0.3],
  [0.5, 0, 0, 0],
  [0, 0.9, 0, 0],
  [0, 0, 0, 1],
  [0, 0, 1, 0.1],
];
const Q3 = K3.map((k, i) => (i === 7 ? [6, 0, 0, 0] : i === 6 ? [0, 0, 6, 0] : k.map((v) => 0.8 * v)));
const W = [attend(Q1, K1), attend(Q2, K2), attend(Q3, K3)];
// what the narration quotes, read from the matrices
const W_IT_CAT = W[1][4][1]; // 0.70
const W_PREV = W[0][2][1]; // 0.90
const W_SO_TIRED = W[2][6][7]; // 0.74
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** the arcs a head draws: strong ones (its relation) and faint ones (the diffuse rest) */
interface ArcSpec {
  i: number;
  j: number;
  w: number;
}
const STRONG: ArcSpec[][] = W.map((m) => {
  const out: ArcSpec[] = [];
  m.forEach((row, i) => row.forEach((w, j) => i !== j && w >= 0.3 && out.push({ i, j, w })));
  return out;
});
const FAINT: ArcSpec[][] = W.map((m) => {
  const out: ArcSpec[] = [];
  m.forEach((row, i) => row.forEach((w, j) => i !== j && w >= 0.09 && w < 0.3 && out.push({ i, j, w })));
  return out;
});

// each head's output for every word (an example), 4 numbers
const OUT: number[][][] = (() => {
  const r = mulberry32(303);
  return [0, 1, 2].map(() => TOKENS.map(() => [0, 1, 2, 3].map(() => (r() * 2 - 1) * 0.9)));
})();
const IT = 4;
const CONCAT = [...OUT[0][IT], ...OUT[1][IT], ...OUT[2][IT]];
const MIXED: number[] = (() => {
  const r = mulberry32(77);
  return CONCAT.map((_, a) => CONCAT.reduce((s, v, b) => s + v * ((r() * 2 - 1) * 0.45 + (a === b ? 0.3 : 0)), 0));
})();

const REL = ['position', 'reference', 'description'];

// ── lane geometry ─────────────────────────────────────────────────────────
// w = 1 draws a lane as chips with words, w = 0 as a rail of dots under one shared row of chips
interface LaneGeo {
  y: number;
  cx: number;
  pitch: number;
  s: number;
  o: number;
  w: number;
}
const SINGLE: LaneGeo = { y: 430, cx: 640, pitch: 140, s: 1, o: 1, w: 1 };
const HIDDEN: LaneGeo = { ...SINGLE, o: 0 };
const THREE = (h: number): LaneGeo => ({ y: 190 + h * 100, cx: 700, pitch: 122, s: 0.9, o: 1, w: 0 });
const SENT_THREE: LaneGeo = { y: 492, cx: 700, pitch: 122, s: 0.88, o: 1, w: 1 };
const FOCUS: LaneGeo = { y: 420, cx: 640, pitch: 140, s: 1, o: 1, w: 1 };
const TOP: LaneGeo = { y: 190, cx: 640, pitch: 124, s: 0.9, o: 1, w: 1 };
const TEN = (h: number): LaneGeo => ({ y: 215 + h * 82, cx: 700, pitch: 122, s: 0.9, o: 1, w: 0 });
const SENT_TEN: LaneGeo = { y: 108, cx: 700, pitch: 122, s: 0.88, o: 1, w: 1 };
const BRAID: LaneGeo = { y: 390, cx: 700, pitch: 130, s: 0.95, o: 1, w: 1 };
const STRIP: LaneGeo = { y: 82, cx: 640, pitch: 104, s: 0.72, o: 1, w: 1 };
const chipX = (g: LaneGeo, i: number) => g.cx + (i - 3.5) * g.pitch;
const CW = 116;
const CH = 58;
const chipW = (word: string) => (word.length > 5 ? 142 : CW);

// the heat map of line 8
const GRID = { x: TOP.cx - 4 * TOP.pitch, y: 250, cw: TOP.pitch, ch: 36 };
const GRID_SMALL = { x: 90, y: 170, cw: 34, ch: 30 };

// keys and values of line 12
const BLOCK_X = [330, 640, 950];
const BLOCK_Y = 220;
const SHARED_X = 795;

// line 10: concatenate and mix
const CAT_X = 300;
const CAT_Y = 500;
const MIX_X = 640;
const OUT_X = 980;

// ── timeline ──────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  const lane = [0, 1, 2].map((h) => tl.channel<LaneGeo>(`lane${h}`, h === 1 ? SINGLE : HIDDEN));
  const sent = tl.channel<LaneGeo>('sent', HIDDEN);
  const moveLanes = (geos: LaneGeo[], at: number, dur: number) => geos.forEach((g, h) => tl.tween(lane[h], g, { at, dur, ease: ease.move }));
  const pat = [0, 1, 2].map((h) => tl.channel(`pat${h}`, 0));
  const faint = [0, 1, 2].map((h) => tl.channel(`faint${h}`, 0));
  const tagH = [0, 1, 2].map((h) => tl.channel(`tagH${h}`, 0)); // "head n" labels
  const relH = [0, 1, 2].map((h) => tl.channel(`relH${h}`, 0)); // "head n: relation" title

  // line 0: the trick, on "it"
  const chipsIn = tl.channel('chipsIn', 0);
  const query = tl.channel('query', 0);
  const keys = tl.channel('keys', 0);
  const spot = tl.channel('spot', 0);
  tl.tween(chipsIn, 1, { at: 0, dur: 0.9, ease: ease.linear });
  tl.tween(query, 1, { at: voice.on(0, 'every') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(keys, 1, { at: voice.on(0, 'compares'), dur: 1.0, ease: ease.draw });
  tl.tween(spot, 1, { at: voice.on(0, 'softmax'), dur: 1.2, ease: ease.move });

  // line 1: 70% on cat
  const found = tl.channel('found', 0);
  const n70 = tl.channel('n70', 0);
  const ring = tl.channel('ring', 0);
  tl.tween(found, 1, { at: voice.on(1, 'one'), dur: 0.8, ease: ease.enter });
  tl.tween(n70, 1, { at: voice.on(1, 'seventy') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(1, 'cat') - 0.1, dur: 0.6, ease: ease.pop });

  // line 2: one head, one pattern; three relations compete
  const box = tl.channel('box', 0);
  const rel = tl.channel('rel', 0);
  const compete = tl.channel('compete', 0);
  for (const ch of [query, keys, spot, found, n70, ring]) tl.tween(ch, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(pat[1], 1, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(box, 1, { at: voice.on(2, 'single#2') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(rel, 1, { at: voice.on(2, 'Position'), dur: 0.5, ease: ease.enter });
  tl.tween(pat[0], 1, { at: voice.on(2, 'Position'), dur: 0.8, ease: ease.draw });
  tl.tween(rel, 2, { at: voice.on(2, 'reference'), dur: 0.5, ease: ease.enter });
  tl.tween(rel, 3, { at: voice.on(2, 'description'), dur: 0.5, ease: ease.enter });
  tl.tween(pat[2], 1, { at: voice.on(2, 'description'), dur: 0.8, ease: ease.draw });
  tl.tween(compete, 1, { at: voice.on(2, 'compete') - 0.2, dur: 0.6, ease: ease.enter });

  // line 3: split into three heads
  const qk = tl.channel('qk', 0);
  tl.tween(box, 0, { at: voice.on(3, 'splits') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(rel, 0, { at: voice.on(3, 'splits') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(compete, 0, { at: voice.on(3, 'splits'), dur: 0.6, ease: ease.move });
  moveLanes([THREE(0), THREE(1), THREE(2)], voice.on(3, 'splits'), 1.4);
  tl.tween(sent, SENT_THREE, { at: voice.on(3, 'splits'), dur: 1.4, ease: ease.move });
  tagH.forEach((ch, h) => tl.tween(ch, 1, { at: voice.on(3, 'three heads') + h * 0.15, dur: 0.5, ease: ease.enter }));
  tl.tween(qk, 1, { at: voice.on(3, 'each with'), dur: 0.6, ease: ease.enter });

  // line 4: three conversations
  const pulseL = tl.channel('pulseL', 0);
  const convo = tl.channel('convo', 0);
  tl.tween(qk, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(pulseL, 1, { at: voice.at(4), dur: 1.2, ease: ease.linear });
  for (const p of pat) tl.tween(p, 0.25, { at: voice.at(4), dur: 0.5, ease: ease.move });
  for (const p of pat) tl.tween(p, 1, { at: voice.on(4, 'different'), dur: 0.9, ease: ease.draw });
  tl.tween(convo, 1, { at: voice.on(4, 'different'), dur: 0.5, ease: ease.enter });

  // lines 5–7: one head at a time
  const nothing = tl.channel('nothing', 0);
  const n90 = tl.channel('n90', 0);
  const built = tl.channel('built', 0);
  const n74 = tl.channel('n74', 0);
  const back = tl.channel('back', 0);
  tl.tween(convo, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  const focus = (h: number, at: number) => {
    moveLanes([0, 1, 2].map((k) => (k === h ? FOCUS : { ...THREE(k), o: 0 })), at, 1.2);
    tl.tween(sent, { ...SENT_THREE, o: 0 }, { at, dur: 0.6, ease: ease.move });
    for (let k = 0; k < 3; k++) {
      tl.tween(tagH[k], 0, { at, dur: 0.4, ease: ease.move });
      tl.tween(relH[k], k === h ? 1 : 0, { at: k === h ? at + 0.2 : at, dur: 0.5, ease: ease.enter });
    }
  };
  focus(0, voice.at(5));
  tl.tween(pat[0], 0, { at: voice.at(5), dur: 0.3, ease: ease.move });
  tl.tween(pat[0], 1, { at: voice.on(5, 'Every'), dur: 2.4, ease: ease.linear });
  tl.tween(nothing, 1, { at: voice.on(5, 'first'), dur: 0.5, ease: ease.enter });
  tl.tween(n90, 1, { at: voice.on(5, 'ninety') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(built, 1, { at: voice.on(5, 'hand'), dur: 0.5, ease: ease.enter });

  focus(1, voice.at(6));
  for (const ch of [nothing, n90]) tl.tween(ch, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(pat[1], 0, { at: voice.at(6), dur: 0.3, ease: ease.move });
  tl.tween(pat[1], 1, { at: voice.on(6, 'resolves'), dur: 0.9, ease: ease.draw });
  tl.tween(n70, 1, { at: voice.on(6, 'locks'), dur: 0.5, ease: ease.enter });
  tl.tween(faint[1], 1, { at: voice.on(6, 'every'), dur: 1.4, ease: ease.draw });

  focus(2, voice.at(7));
  tl.tween(n70, 0, { at: voice.at(7), dur: 0.4, ease: ease.move });
  tl.tween(faint[1], 0, { at: voice.at(7), dur: 0.4, ease: ease.move });
  tl.tween(pat[2], 0, { at: voice.at(7), dur: 0.3, ease: ease.move });
  tl.tween(pat[2], 0.5, { at: voice.on(7, 'so'), dur: 0.8, ease: ease.draw });
  tl.tween(n74, 1, { at: voice.on(7, 'seventy') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(back, 1, { at: voice.on(7, 'tired#2'), dur: 1.0, ease: ease.draw });

  // line 8: head 1 as a heat map
  const grid = tl.channel('grid', 0);
  const fill = tl.channel('fill', 0);
  const stripe = tl.channel('stripe', 0);
  const melt = tl.channel('melt', 0);
  const gridSmall = tl.channel('gridSmall', 0);
  for (const ch of [n74, back, built]) tl.tween(ch, 0, { at: voice.at(8), dur: 0.4, ease: ease.move });
  tl.tween(pat[2], 0, { at: voice.at(8), dur: 0.4, ease: ease.move });
  moveLanes([TOP, { ...THREE(1), o: 0 }, { ...THREE(2), o: 0 }], voice.at(8), 1.2);
  tl.tween(relH[2], 0, { at: voice.at(8), dur: 0.4, ease: ease.move });
  tl.tween(relH[0], 1, { at: voice.at(8) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(relH[0], 0, { at: voice.on(8, 'matrix') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(grid, 1, { at: voice.on(8, 'matrix') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(fill, 1, { at: voice.on(8, 'heat'), dur: 1.0, ease: ease.linear });
  tl.tween(stripe, 1, { at: voice.on(8, 'bright'), dur: 0.7, ease: ease.enter });
  tl.tween(melt, 1, { at: voice.on(8, 'matrix#2'), dur: 1.6, ease: ease.linear });

  // line 9: the formula
  const formula = tl.channel('formula', 0);
  const part = tl.channel('part', 0);
  const qkv = tl.channel('qkv', 0);
  tl.tween(lane[0], { ...TOP, o: 0 }, { at: voice.at(9) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(relH[0], 0, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(stripe, 0, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(gridSmall, 1, { at: voice.at(9) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(formula, 1, { at: voice.on(9, 'formula') - 0.1, dur: 0.7, ease: ease.enter });
  tl.set(part, 1, voice.on(9, 'softmax'));
  tl.set(part, 2, voice.on(9, 'query'));
  tl.set(part, 3, voice.on(9, 'root'));
  tl.set(part, 0, voice.on(9, 'just'));
  tl.tween(qkv, 1, { at: voice.on(9, 'own'), dur: 0.9, ease: ease.move });

  // line 10: each head's answers, concatenated and mixed
  const outs = tl.channel('outs', 0);
  const cat = tl.channel('cat', 0);
  const mixer = tl.channel('mixer', 0);
  for (const ch of [grid, fill, formula, qkv]) tl.tween(ch, 0, { at: voice.at(10) - 0.3, dur: 0.6, ease: ease.move });
  for (const p of pat) tl.tween(p, 0, { at: voice.on(10, 'written') - 0.3, dur: 0.5, ease: ease.move });
  for (const p of pat) tl.tween(p, 1, { at: voice.at(11), dur: 1.0, ease: ease.draw });
  moveLanes([TEN(0), TEN(1), TEN(2)], voice.at(10) - 0.2, 1.2);
  tl.tween(sent, SENT_TEN, { at: voice.at(10) - 0.2, dur: 1.2, ease: ease.move });
  tagH.forEach((ch) => tl.tween(ch, 1, { at: voice.at(10) + 0.4, dur: 0.5, ease: ease.enter }));
  tl.tween(outs, 1, { at: voice.on(10, 'written'), dur: 1.2, ease: ease.linear });
  tl.tween(cat, 1, { at: voice.on(10, 'Concatenate'), dur: 1.3, ease: ease.move });
  tl.tween(mixer, 1, { at: voice.on(10, 'mix'), dur: 1.4, ease: ease.move });

  // line 11: braid back into one stream
  const weave = tl.channel('weave', 0);
  const dots = tl.channel('dots', 0);
  for (const ch of [outs, cat, mixer]) tl.tween(ch, 0, { at: voice.at(11), dur: 0.5, ease: ease.move });
  tagH.forEach((ch) => tl.tween(ch, 0, { at: voice.at(11), dur: 0.4, ease: ease.move }));
  moveLanes([BRAID, BRAID, BRAID], voice.at(11), 2.0);
  tl.tween(sent, { ...BRAID, o: 0 }, { at: voice.at(11), dur: 2.0, ease: ease.move });
  tl.tween(weave, 1, { at: voice.at(11), dur: 2.0, ease: ease.move });
  tl.tween(dots, 1, { at: voice.on(11, 'position'), dur: 0.5, ease: ease.enter });
  tl.tween(dots, 2, { at: voice.on(11, 'reference'), dur: 0.5, ease: ease.enter });
  tl.tween(dots, 3, { at: voice.on(11, 'description'), dur: 0.5, ease: ease.enter });

  // line 12: keys and values, kept per head, then shared
  const kv = tl.channel('kv', 0);
  const reader = tl.channel('reader', 0);
  const share = tl.channel('share', 0);
  const warn = tl.channel('warn', 0);
  tl.tween(dots, 0, { at: voice.at(12), dur: 0.5, ease: ease.move });
  moveLanes([STRIP, STRIP, STRIP], voice.at(12), 1.2);
  for (const p of pat) tl.tween(p, 0, { at: voice.at(12), dur: 0.6, ease: ease.move });
  tl.tween(weave, 0, { at: voice.at(12), dur: 0.8, ease: ease.move });
  tl.tween(kv, 1, { at: voice.at(12) + 0.3, dur: 1.0, ease: ease.enter });
  tl.tween(kv, 2, { at: voice.on(12, 'keeps'), dur: 1.2, ease: ease.linear });
  tl.tween(reader, 1, { at: voice.on(12, 'every') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(share, 1, { at: voice.on(12, 'Sharing'), dur: 1.2, ease: ease.move });
  tl.tween(warn, 1, { at: voice.on(12, 'can') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, life, lane, sent, pat, faint, tagH, relH, chipsIn, query, keys, spot, found, n70, ring, box, rel, compete, qk, pulseL,
    convo, nothing, n90, built, n74, back, grid, fill, stripe, melt, gridSmall, formula, part, qkv, outs, cat, mixer,
    weave, dots, kv, reader, share, warn,
  };
}
const scene = buildScene();

const FORMULAS = [
  '\\mathrm{softmax}\\!\\left(\\dfrac{Q\\,K^{\\top}}{\\sqrt{d}}\\right)',
  '{\\color{#e07b1a}\\mathrm{softmax}}\\!\\left(\\dfrac{Q\\,K^{\\top}}{\\sqrt{d}}\\right)',
  '\\mathrm{softmax}\\!\\left(\\dfrac{{\\color{#e07b1a}Q\\,K^{\\top}}}{\\sqrt{d}}\\right)',
  '\\mathrm{softmax}\\!\\left(\\dfrac{Q\\,K^{\\top}}{{\\color{#e07b1a}\\sqrt{d}}}\\right)',
];

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life) * voice.duration;
  const lanes = S.lane.map((c) => s.get(c));
  const chipsIn = s.get(S.chipsIn);
  const spot = s.get(S.spot);
  const keys = s.get(S.keys);
  const found = s.get(S.found);
  const compete = s.get(S.compete);
  const weave = s.get(S.weave);
  const pulseL = s.get(S.pulseL);

  const arcEls: ReactElement[] = [];
  const chipEls: ReactElement[] = [];
  const labelEls: ReactElement[] = [];

  // L0: "it" sends a query to every key; then the weights of head 2's "it" row
  const itRow = W[1][IT];
  const g1 = lanes[1];
  if (keys > 0.01 || spot > 0.01) {
    TOKENS.forEach((_, j) => {
      if (j === IT) return;
      const w = lerp(2.5, 2 + itRow[j] * 16, spot);
      const x1 = chipX(g1, IT);
      const x2 = chipX(g1, j);
      const h = Math.min(30 + Math.abs(x2 - x1) * 0.2, 150);
      arcEls.push(
        <Arc key={`q${j}`} x1={x1} x2={x2} y={g1.y - CH * g1.s * 0.5 - 4} h={h} w={w} color={ATTN} progress={keys} opacity={j === 1 ? 1 : lerp(0.8, 0.5, spot)} head={false} />,
      );
    });
  }

  // each head's arcs, in its own lane (chips or a rail of dots)
  const laneTop = (g: LaneGeo) => g.y - lerp(11, CH * g.s * 0.5 + 4, g.w);
  for (let h = 0; h < 3; h++) {
    const g = lanes[h];
    if (g.o <= 0.01) continue;
    const p = s.get(S.pat[h]);
    const fa = s.get(S.faint[h]);
    const col = HEAD_COLORS[h];
    const base = laneTop(g);
    const hmax = lerp(52, 120 * g.s, g.w);
    // the three relations compete for one spotlight
    const flick = compete > 0.01 ? lerp(1, 0.25 + 0.75 * Math.max(0, Math.cos(t * 2.6 - (h * Math.PI * 2) / 3)), compete) : 1;
    const pulse = 1 + 0.25 * Math.sin(Math.PI * pulseL);
    if (fa > 0.01)
      FAINT[h].forEach((a, k) => {
        const x1 = chipX(g, a.i);
        const x2 = chipX(g, a.j);
        arcEls.push(
          <Arc key={`f${h}-${k}`} x1={x1} x2={x2} y={base} h={Math.min(16 + Math.abs(x2 - x1) * 0.14, hmax * 0.8)} w={a.w * 8} color={col} progress={stag(fa, a.i, N, 2)} opacity={0.35 * g.o} head={false} />,
        );
      });
    if (p > 0.01) {
      STRONG[h].forEach((a, k) => {
        // head 1 draws word by word; head 3's second arc (tired → cat) waits for its own word
        let pr = h === 0 ? stag(p, a.i - 1, N - 1, 1) : p;
        if (h === 2 && a.i === 7) pr = Math.max(clamp01(p * 2 - 1), s.get(S.back));
        if (h === 2 && a.i === 6) pr = clamp01(p * 2);
        if (pr <= 0.01) return;
        const x1 = chipX(g, a.i);
        const x2 = chipX(g, a.j);
        const hh = Math.min(22 + Math.abs(x2 - x1) * 0.17, hmax);
        const ww = a.w * lerp(9, 14 * g.s, g.w) * pulse;
        arcEls.push(<Arc key={`s${h}-${k}`} x1={x1} x2={x2} y={base} h={hh} w={ww} color={col} progress={pr} opacity={flick * g.o} />);
      });
    }
  }

  // the shared row of chips, while the heads are rails of dots
  const sent = s.get(S.sent);
  if (sent.o > 0.01) {
    TOKENS.forEach((w, i) => {
      chipEls.push(
        <Chip key={`s-${i}`} id={ID} x={chipX(sent, i)} y={sent.y + Math.sin(t * 1.2 + i * 0.9) * 1.5} word={w} w={chipW(w) * sent.s} h={CH * sent.s} fs={30 * sent.s} opacity={sent.o} />,
      );
    });
    // the tokens are handed up to every head
    const dotLanes = lanes.filter((g) => g.o > 0.01 && g.w < 0.5);
    if (dotLanes.length) {
      const yTop = Math.min(...dotLanes.map((g) => g.y));
      const yBot = Math.max(...dotLanes.map((g) => g.y));
      TOKENS.forEach((_, i) => {
        const x = chipX(sent, i);
        const y1 = sent.y > yBot ? yTop : sent.y + CH * sent.s * 0.5;
        const y2 = sent.y > yBot ? sent.y - CH * sent.s * 0.5 : yBot;
        chipEls.push(<line key={`g${i}`} x1={x} x2={x} y1={y1} y2={y2} stroke={INK} strokeOpacity={0.12 * sent.o} strokeWidth={2} strokeDasharray="3 6" />);
      });
    }
  }

  // each lane: chips with words, or dots
  for (let h = 0; h < 3; h++) {
    const g = lanes[h];
    if (g.o <= 0.01) continue;
    // in the braid the three lanes sit on one another: draw one
    if (h !== 1 && Math.abs(g.y - lanes[1].y) < 2 && Math.abs(g.cx - lanes[1].cx) < 2 && lanes[1].o > 0.99 && g.w > 0.5) continue;
    const chipA = smooth((g.w - 0.35) / 0.65);
    const dotA = 1 - smooth(g.w / 0.65);
    TOKENS.forEach((w, i) => {
      const a = (h === 1 ? stag(chipsIn, i, N, 3) : 1) * g.o;
      if (a <= 0.01) return;
      const x = chipX(g, i);
      const y = g.y + Math.sin(t * 1.2 + i * 0.9 + h) * 1.5;
      if (chipA > 0.01) {
        const glow = h === 1 ? Math.max(spot * (itRow[i] > 0.1 ? itRow[i] : 0) * 1.1, i === IT ? s.get(S.query) * 0.6 : 0) : 0;
        chipEls.push(
          <Chip key={`${h}-${i}`} id={ID} x={x} y={y} word={w} w={chipW(w) * g.s} h={CH * g.s} fs={30 * g.s} opacity={a * chipA} glow={glow} scale={lerp(0.4, 1, chipA)} />,
        );
      }
      if (dotA > 0.01) {
        chipEls.push(
          <g key={`d${h}-${i}`} opacity={a * dotA}>
            <circle cx={x} cy={y} r={20} fill={HEAD_COLORS[h]} opacity={0.12} />
            <circle cx={x} cy={y} r={10} fill={HEAD_COLORS[h]} />
            <circle cx={x - 3} cy={y - 3} r={3.5} fill="#fff" opacity={0.6} />
          </g>,
        );
      }
    });
    const tg = s.get(S.tagH[h]);
    if (tg > 0.01) labelEls.push(<Label key={`t${h}`} x={chipX(g, 0) - lerp(36, (chipW('the') * g.s) / 2 + 18, g.w)} y={g.y} text={`head ${h + 1}`} size={28} color={HEAD_COLORS[h]} anchor="end" weight={700} opacity={tg * g.o} />);
  }

  // braid ribbons above the merged lane
  const braidEls: ReactElement[] = [];
  if (weave > 0.01) {
    const gb = lanes[1];
    for (let h = 0; h < 3; h++) {
      const g = lanes[h];
      let d = '';
      for (let k = 0; k <= 60; k++) {
        const x = 110 + (k / 60) * 1070;
        const base = lerp(g.y - 40, gb.y - 120, weave);
        const y = base + Math.sin(x / 70 - t * 2.2 + (h * Math.PI * 2) / 3) * 22 * weave;
        d += `${k ? 'L' : 'M'} ${x} ${y}`;
      }
      braidEls.push(<path key={h} d={d} fill="none" stroke={HEAD_COLORS[h]} strokeWidth={9 * gb.s + 2} strokeLinecap="round" opacity={weave * gb.o} />);
    }
  }

  // L8 grid
  const grid = s.get(S.grid);
  const fill = s.get(S.fill);
  const gridSmall = s.get(S.gridSmall);
  const melt = s.get(S.melt);
  const gridEls: ReactElement[] = [];
  if (grid > 0.01) {
    const gx = lerp(GRID.x, GRID_SMALL.x, gridSmall);
    const gy = lerp(GRID.y, GRID_SMALL.y, gridSmall);
    const cw = lerp(GRID.cw, GRID_SMALL.cw, gridSmall);
    const ch = lerp(GRID.ch, GRID_SMALL.ch, gridSmall);
    for (let i = 0; i < N; i++) {
      const ra = clamp01(grid * (N + 2) - i);
      for (let j = 0; j < N; j++) {
        const w = W[0][i][j];
        const f = clamp01(fill * (N + 2) - i);
        const isStripe = j === i - 1;
        const col = mix('#1a2030', ATTN, Math.min(1, w * f * 1.1));
        gridEls.push(
          <rect key={`${i}-${j}`} x={gx + j * cw + 1.5} y={gy + i * ch + 1.5} width={cw - 3} height={ch - 3} rx={3} fill={col} opacity={ra} stroke={isStripe ? '#ffd29a' : 'none'} strokeOpacity={s.get(S.stripe) * 0.9} strokeWidth={2} />,
        );
      }
      if (gridSmall < 0.5)
        gridEls.push(<Label key={`r${i}`} x={gx - 12} y={gy + (i + 0.5) * ch} text={TOKENS[i]} size={22} color={SOFT} anchor="end" opacity={ra * (1 - gridSmall * 2)} />);
    }
    // arcs melting into their cells
    if (melt > 0.01 && melt < 0.999) {
      for (let i = 1; i < N; i++) {
        const u = smooth(clamp01(melt * 1.6 - (i / N) * 0.6));
        if (u <= 0 || u >= 1) continue;
        const sx = (chipX(TOP, i) + chipX(TOP, i - 1)) / 2;
        const sy = TOP.y - 60;
        const ex = gx + (i - 1 + 0.5) * cw;
        const ey = gy + (i + 0.5) * ch;
        gridEls.push(<circle key={`m${i}`} cx={lerp(sx, ex, u)} cy={lerp(sy, ey, u)} r={9} fill={HEAD_COLORS[0]} opacity={Math.sin(Math.PI * u)} />);
      }
    }
  }

  // L10 outputs
  const outs = s.get(S.outs);
  const cat = s.get(S.cat);
  const mixer = s.get(S.mixer);
  const outEls: ReactElement[] = [];
  if (outs > 0.01) {
    for (let h = 0; h < 3; h++) {
      const g = lanes[h];
      TOKENS.forEach((_, i) => {
        const a = stag(outs, i, N, 2);
        if (a <= 0.01) return;
        let x = chipX(g, i);
        let y = g.y - 18;
        let pitch = 11;
        let bw = 8;
        let unit = 28;
        if (i === IT && cat > 0.001) {
          const u = smooth(cat);
          x = lerp(x, barX(CAT_X, 12, 20, h * 4 + 1.5), u);
          y = lerp(y, CAT_Y, u);
          pitch = lerp(11, 20, u);
          bw = lerp(8, 14, u);
          unit = lerp(28, 44, u);
        }
        outEls.push(<Bars key={`${h}-${i}`} id={ID} x={x} y={y} values={OUT[h][i]} unit={unit * a} pitch={pitch} bw={bw} baseline={false} />);
      });
    }
  }

  // L12 keys and values
  const kv = s.get(S.kv);
  const reader = s.get(S.reader);
  const share = s.get(S.share);
  const kvEls: ReactElement[] = [];
  if (kv > 0.01) {
    for (let h = 0; h < 3; h++) {
      const a = clamp01(kv);
      const bx = BLOCK_X[h];
      const col = HEAD_COLORS[h];
      kvEls.push(
        <g key={`b${h}`} opacity={a}>
          <rect x={bx - 95} y={BLOCK_Y - 28} width={190} height={56} rx={14} fill="#161c2a" stroke={col} strokeWidth={3} />
          <Label x={bx} y={BLOCK_Y} text={`head ${h + 1}`} size={28} color={col} weight={700} halo={false} />
        </g>,
      );
      // stacks: head 2 and head 3 slide together when shared
      const sx = h === 0 ? bx : lerp(bx, SHARED_X, smooth(share));
      const tint = h === 0 ? col : mix(col, '#c9c2b4', share);
      const fillK = clamp01(kv - 1);
      for (let k = 0; k < N; k++) {
        const ta = clamp01(fillK * (N + 2) - k);
        if (ta <= 0.01) continue;
        const y = BLOCK_Y + 50 + k * 19;
        const hide = h === 2 ? share : 0; // the merged stack is drawn once
        kvEls.push(
          <g key={`kv${h}-${k}`} opacity={ta * (1 - hide * 0.999)}>
            <rect x={sx - 56} y={y} width={52} height={14} rx={3} fill={tint} opacity={0.9} />
            <rect x={sx + 4} y={y} width={52} height={14} rx={3} fill={tint} opacity={0.55} />
          </g>,
        );
      }
      if (h < 2 || share < 0.5) {
        if (h === 0) {
          kvEls.push(<Label key="kl" x={sx - 66} y={BLOCK_Y + 50 + 2 * 19} text="keys" size={22} color={SOFT} anchor="end" opacity={fillK} />);
          kvEls.push(<Label key="vl" x={sx + 66} y={BLOCK_Y + 50 + 2 * 19} text="values" size={22} color={SOFT} anchor="start" opacity={fillK} />);
        }
      }
    }
  }

  const n70 = s.get(S.n70);
  const focusG = lanes.find((g) => g.o > 0.5 && g.pitch === 140 && g.y === FOCUS.y) ?? lanes[1];

  return (
    <g>
      <Defs id={ID} />
      <Pool id={ID} x={640} y={330} rx={700} ry={420} />

      {braidEls}
      {arcEls}
      {chipEls}
      {labelEls}

      {/* line 0 */}
      {s.get(S.query) > 0.01 && (
        <g opacity={s.get(S.query)}>
          <Arrow x1={chipX(g1, IT)} y1={g1.y - 40} x2={chipX(g1, IT)} y2={g1.y - 120} color={INK} w={4} p={s.get(S.query)} />
          <Label x={chipX(g1, IT) + 18} y={g1.y - 116} text="query = what a word looks for" size={26} color={INK} anchor="start" />
        </g>
      )}
      <Label x={chipX(g1, 1)} y={g1.y + 66} text="key = what a word offers" size={26} color={SOFT} opacity={keys * (1 - spot)} />
      <Label x={chipX(g1, 1)} y={g1.y + 66} text="weights add up to 1" size={26} color={ATTN} opacity={spot * (1 - found)} />

      {/* line 1 */}
      {found > 0.01 && (
        <g>
          <Glow id={ID} x={chipX(g1, 1)} y={g1.y} r={140} opacity={found} />
          <Label x={640} y={g1.y + 76} text="this example is made by hand" size={22} color={DIM} opacity={found} />
        </g>
      )}
      {s.get(S.ring) > 0.01 && <circle cx={chipX(g1, 1)} cy={g1.y} r={86 * (0.7 + 0.3 * s.get(S.ring))} fill="none" stroke={ATTN} strokeWidth={4} strokeDasharray="9 7" opacity={s.get(S.ring)} />}
      {n70 > 0.01 && (
        <Label
          x={(chipX(focusG, 1) + chipX(focusG, IT)) / 2}
          y={focusG.y - CH * focusG.s * 0.5 - Math.min(30 + Math.abs(chipX(focusG, IT) - chipX(focusG, 1)) * 0.2, 150) - 36}
          text={pct(W_IT_CAT)}
          size={72}
          color={ATTN}
          weight={800}
          opacity={n70}
        />
      )}

      {/* line 2 */}
      {s.get(S.box) > 0.01 && (
        <g>
          <rect x={60} y={g1.y - 210} width={1160} height={260} rx={22} fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={2.5} strokeDasharray={`${s.get(S.box) * 2900} 3000`} />
          <Label x={90} y={g1.y - 182} text="one head = one pattern" size={30} color={INK} anchor="start" weight={700} opacity={s.get(S.box)} />
        </g>
      )}
      {REL.map((r, h) => {
        const a = clamp01(s.get(S.rel) - h);
        if (a <= 0.01) return null;
        const jx = Math.sin(t * 2 + h * 2) * 6 * compete;
        const jy = Math.cos(t * 2.4 + h) * 4 * compete;
        return <Label key={r} x={720 + h * 190 + jx} y={g1.y - 182 + jy} text={r} size={30} color={HEAD_COLORS[h]} weight={700} opacity={a} />;
      })}

      {/* line 3: smaller queries and keys */}
      {s.get(S.qk) > 0.01 && (
        <g opacity={s.get(S.qk)}>
          <Label x={700} y={58} text="each head: own smaller queries and keys" size={28} color={INK} weight={700} />
          <Label x={700} y={94} text="3 heads in this example" size={22} color={SOFT} />
        </g>
      )}
      <Label x={700} y={64} text="a different conversation in each lane" size={30} color={INK} weight={700} opacity={s.get(S.convo)} />

      {/* lines 5–7 */}
      {[0, 1, 2].map((h) => {
        const a = s.get(S.relH[h]);
        if (a <= 0.01) return null;
        return <Label key={h} x={640} y={96} text={`head ${h + 1}: ${REL[h]}`} size={40} color={HEAD_COLORS[h]} weight={800} opacity={a} />;
      })}
      {s.get(S.nothing) > 0.01 && (
        <Label x={chipX(FOCUS, 0)} y={FOCUS.y + 66} text="nothing before it" size={24} color={SOFT} opacity={s.get(S.nothing) * lanes[0].o} />
      )}
      {s.get(S.n90) > 0.01 && (
        <g opacity={s.get(S.n90) * lanes[0].o}>
          <Label x={(chipX(FOCUS, 2) + chipX(FOCUS, 1)) / 2} y={FOCUS.y - 126} text={pct(W_PREV)} size={64} color={HEAD_COLORS[0]} weight={800} />
          <Label x={(chipX(FOCUS, 2) + chipX(FOCUS, 1)) / 2} y={FOCUS.y - 176} text="one step back" size={24} color={SOFT} />
        </g>
      )}
      <Label x={640} y={146} text={s.get(S.n74) > 0.01 ? 'an example built by hand: words look both ways' : 'an example built by hand'} size={22} color={DIM} opacity={Math.max(s.get(S.built), s.get(S.relH[1]), s.get(S.n74))} />
      {s.get(S.n74) > 0.01 && (
        <g opacity={s.get(S.n74) * lanes[2].o}>
          <Label x={chipX(FOCUS, 7) - 10} y={FOCUS.y - 150} text={pct(W_SO_TIRED)} size={64} color={HEAD_COLORS[2]} weight={800} />
          <Label x={chipX(FOCUS, 7) - 10} y={FOCUS.y - 200} text="so → tired" size={26} color={SOFT} />
        </g>
      )}

      {/* line 8 */}
      {gridEls}
      {grid > 0.01 && (
        <g opacity={grid * (1 - gridSmall)}>
          <Label x={GRID.x + 8 * GRID.cw + 14} y={GRID.y + 4 * GRID.ch} text="8 × 8" size={26} color={SOFT} anchor="start" />
        </g>
      )}
      <Label x={640} y={96 - 50} text="" size={1} opacity={0} />
      {grid > 0.01 && gridSmall < 0.01 && (
        <Label x={640} y={96} text="head 1 = a table of weights" size={34} color={HEAD_COLORS[0]} weight={700} opacity={grid * (1 - s.get(S.relH[0]))} />
      )}

      {/* line 9 */}
      {s.get(S.formula) > 0.01 && (
        <g opacity={s.get(S.formula)}>
          <Label x={GRID_SMALL.x + 4 * GRID_SMALL.cw} y={GRID_SMALL.y - 34} text="head 1" size={26} color={HEAD_COLORS[0]} weight={700} />
          <Label x={GRID_SMALL.x + 8 * GRID_SMALL.cw + 50} y={GRID_SMALL.y + 4 * GRID_SMALL.ch} text="=" size={56} color={INK} />
          <MathLabel tex={FORMULAS[Math.round(s.get(S.part))]} x={760} y={GRID_SMALL.y + 4 * GRID_SMALL.ch} fontSize={54} color="#f2ead8" />
        </g>
      )}
      {s.get(S.qkv) > 0.01 && (
        <g>
          <Label x={760} y={392} text="each head: its own small projections" size={28} color={INK} weight={700} opacity={s.get(S.qkv)} />
          {[0, 1, 2].map((h) => (
            <g key={h} opacity={stag(s.get(S.qkv), h, 3, 1)} transform={`translate(${lerp(1300, 0, smooth(stag(s.get(S.qkv), h, 3, 1)))} 0)`}>
              {['Q', 'K', 'V'].map((q, k) => (
                <g key={q}>
                  <rect x={520 + h * 170 + k * 52} y={428} width={46} height={46} rx={8} fill="#161c2a" stroke={HEAD_COLORS[h]} strokeWidth={3} />
                  <Label x={520 + h * 170 + k * 52 + 23} y={452} text={q} size={26} color={HEAD_COLORS[h]} weight={800} halo={false} />
                </g>
              ))}
            </g>
          ))}
          <Label x={760} y={514} text="V = value: what gets passed on" size={22} color={SOFT} opacity={s.get(S.qkv)} />
        </g>
      )}

      {/* line 10 */}
      {outEls}
      {outs > 0.01 && <Label x={1230} y={60} text="an example" size={22} color={DIM} anchor="end" opacity={outs} />}
      {cat > 0.01 && (
        <g>
          {[0, 1, 2].map((h) => (
            <rect key={h} x={barX(CAT_X, 12, 20, h * 4) - 7} y={CAT_Y + 50} width={4 * 20 - 6} height={6} rx={3} fill={HEAD_COLORS[h]} opacity={clamp01(cat * 2 - 1)} />
          ))}
          <line x1={CAT_X - 130} x2={CAT_X + 130} y1={CAT_Y} y2={CAT_Y} stroke={INK} strokeOpacity={0.5 * clamp01(cat * 2 - 1)} strokeWidth={2} />
          <Label x={CAT_X} y={CAT_Y - 68} text="concatenate" size={28} color={INK} weight={700} opacity={clamp01(cat * 2 - 1)} />
          <Label x={CAT_X} y={CAT_Y + 80} text="“it” from 3 heads" size={22} color={SOFT} opacity={clamp01(cat * 2 - 1)} />
        </g>
      )}
      {mixer > 0.01 && (
        <g>
          <Arrow x1={CAT_X + 145} y1={CAT_Y} x2={MIX_X - 125} y2={CAT_Y} color={SOFT} w={3} p={clamp01(mixer * 3)} />
          <rect x={MIX_X - 112} y={CAT_Y - 50} width={224} height={100} rx={16} fill="#161c2a" stroke={INK} strokeOpacity={0.7} strokeWidth={3} opacity={clamp01(mixer * 3 - 0.3)} />
          <Label x={MIX_X} y={CAT_Y - 14} text="one more" size={26} color={INK} weight={700} opacity={clamp01(mixer * 3 - 0.3)} halo={false} />
          <Label x={MIX_X} y={CAT_Y + 18} text="learned matrix" size={26} color={INK} weight={700} opacity={clamp01(mixer * 3 - 0.3)} halo={false} />
          <Arrow x1={MIX_X + 125} y1={CAT_Y} x2={OUT_X - 145} y2={CAT_Y} color={SOFT} w={3} p={clamp01(mixer * 3 - 1)} />
          <Bars id={ID} x={OUT_X} y={CAT_Y} values={MIXED} unit={44} pitch={20} bw={14} grow={smooth(clamp01(mixer * 2 - 1))} opacity={clamp01(mixer * 3 - 1.2)} />
          <Label x={OUT_X} y={CAT_Y - 68} text="mixed" size={28} color={INK} weight={700} opacity={clamp01(mixer * 2 - 1)} />
        </g>
      )}

      {/* line 11 */}
      <Label x={700} y={180} text="one stream again" size={32} color={INK} weight={700} opacity={clamp01(weave * 2 - 1) * (1 - clamp01(s.get(S.kv)))} />
      {s.get(S.dots) > 0.01 && (
        <g>
          {[0, 1, 2].map((h) => {
            const a = clamp01(s.get(S.dots) - h);
            if (a <= 0.01) return null;
            const y = BRAID.y + 60 + h * 28;
            return (
              <g key={h} opacity={a}>
                <Label x={chipX(BRAID, 0) - 80} y={y} text={REL[h]} size={24} color={HEAD_COLORS[h]} anchor="end" weight={700} />
                {TOKENS.map((_, i) => (
                  <circle key={i} cx={chipX(BRAID, i)} cy={y} r={9 * (0.6 + 0.4 * a)} fill={HEAD_COLORS[h]} />
                ))}
              </g>
            );
          })}
        </g>
      )}

      {/* line 12 */}
      {kvEls}
      {s.get(S.kv) > 0.01 && <Label x={640} y={BLOCK_Y + 50 + N * 19 + 40} text="own keys and values per head" size={28} color={INK} weight={700} opacity={clamp01(s.get(S.kv) - 1) * (1 - s.get(S.share))} />}
      {reader > 0.01 && (
        <g>
          <Chip id={ID} x={lerp(1330, 1150, smooth(clamp01(reader * 2)))} y={BLOCK_Y + 50 + 4 * 19} word="new word" w={150} h={56} fs={24} />
          <Arrow x1={1060} y1={BLOCK_Y + 50 + 4 * 19} x2={lerp(1060, 230, smooth(clamp01(reader * 2 - 0.6)))} y2={BLOCK_Y + 50 + 4 * 19} color={ATTN} w={4} glow={0.8} p={clamp01(reader * 2 - 0.6) > 0 ? 1 : 0} opacity={clamp01(reader * 3 - 1)} />
        </g>
      )}
      {s.get(S.share) > 0.01 && (
        <g opacity={s.get(S.share)}>
          <Label x={SHARED_X} y={BLOCK_Y + 50 + N * 19 + 40} text="shared = less memory" size={28} color={INK} weight={700} />
          <Label x={SHARED_X} y={BLOCK_Y + 50 + N * 19 + 78} text="may lose quality" size={26} color={TROUBLE} weight={700} opacity={s.get(S.warn)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
