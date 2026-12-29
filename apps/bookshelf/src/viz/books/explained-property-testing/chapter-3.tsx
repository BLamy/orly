// Testing Without an Oracle, chapter 3: a sentence of word tiles over one big sentiment dial; the toy model is
// compared with itself under three rewrites, 1,000 sentences become three strips of flips, and each strip finds its cause.
import type { ReactElement } from 'react';
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AnswerCard,
  CREAM,
  CRIMSON,
  CRIMSON_LIT,
  CastDefs,
  DIM,
  GOLD,
  GOLD_LIT,
  GREEN_LIT,
  INK,
  Label,
  Machine,
  SOFT,
  STEEL,
  Stamp,
  StrikeX,
  Tick,
  bump,
  clamp01,
  commas,
  lerp,
  mono,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-property-testing-3';

// ── the toy model and the three relations, run for real ────────────────────
const W: Record<string, number> = {
  great: 2, good: 1.4, fine: 1.1, love: 2.2, nice: 1.2, okay: 0.3,
  bad: -1.4, poor: -1.2, awful: -2.1, hate: -2.3, slow: -0.8, broken: -1.6,
  the: 0.03, a: -0.02, it: -0.04, was: -0.05, very: 0.08, really: 0.06,
  quite: -0.03, product: 0.02, service: -0.06, delivery: -0.04,
};
const VOCAB = Object.keys(W);
const SENT = VOCAB.filter((w) => Math.abs(W[w]) >= 0.3);
const NEUT = VOCAB.filter((w) => Math.abs(W[w]) < 0.3);
const score = (ws: string[]) => ws.reduce((a, w, i) => a + W[w] * (i === 0 ? 2 : 1), 0) / Math.sqrt(ws.length);
const label = (ws: string[]) => (score(ws) >= 0 ? 'pos' : 'neg');
const SYN: Record<string, string> = {
  good: 'fine', fine: 'good', bad: 'poor', poor: 'bad', great: 'love', love: 'great', awful: 'hate', hate: 'awful',
};
const N = 1000;
const PERM_FLIP: boolean[] = [];
const SYN_FLIP: boolean[] = [];
const SYN_APPLIES: boolean[] = [];
const FILL_FLIP: boolean[] = [];
const STREAM: { text: string; s: number }[] = [];
{
  const rand = mulberry32(29);
  const shuffle = (xs: string[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  for (let i = 0; i < N; i++) {
    const len = 3 + Math.floor(rand() * 6);
    const ws = Array.from({ length: len }, () =>
      rand() < 0.45 ? SENT[Math.floor(rand() * SENT.length)] : NEUT[Math.floor(rand() * NEUT.length)],
    );
    const l0 = label(ws);
    if (STREAM.length < 80 && ws.join(' ').length <= 24) STREAM.push({ text: ws.join(' '), s: score(ws) });
    PERM_FLIP.push(label(shuffle(ws)) !== l0);
    const idx = ws.findIndex((w) => SYN[w]);
    SYN_APPLIES.push(idx >= 0);
    if (idx >= 0) {
      const ws2 = [...ws];
      ws2[idx] = SYN[ws2[idx]];
      SYN_FLIP.push(label(ws2) !== l0);
    } else SYN_FLIP.push(false);
    const ws3 = [...ws, NEUT[Math.floor(rand() * NEUT.length)], NEUT[Math.floor(rand() * NEUT.length)], NEUT[Math.floor(rand() * NEUT.length)]];
    FILL_FLIP.push(label(ws3) !== l0);
  }
}
const COUNT = (xs: boolean[]) => xs.filter(Boolean).length;
const N_PERM = COUNT(PERM_FLIP); // 110
const N_SYN = COUNT(SYN_FLIP); // 31
const N_SYN_APP = COUNT(SYN_APPLIES); // 842
const N_FILL = COUNT(FILL_FLIP); // 23
const fmt = (s: number) => `${s >= 0 ? '+' : '−'}${Math.abs(s).toFixed(2)}`;
const SC = {
  goodProduct: score(['good', 'product']), // +1.99
  productGood: score(['product', 'good']), // +1.02
  fineProduct: score(['fine', 'product']), // +1.57
  filler: score(['good', 'product', 'the', 'very', 'really']), // +1.34
  pairA: score(['bad', 'service', 'very', 'good']), // −0.69
  pairB: score(['good', 'service', 'very', 'bad']), // +0.71
};

// ── look ───────────────────────────────────────────────────────────────────
const NEG = '#8ea2ff';
const POS = '#ffb27a';
const ROPE = '#d9bf8c';
const tileW = (w: string, fs: number) => w.length * fs * 0.6 + fs * 1.1;

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const intro = c('intro');
  const twin = c('twin'); // second copy
  const arrow = c('arrow');
  const swapB = c('swapB');
  const scoreB = c('scoreB', SC.goodProduct);
  const eqQ = c('eqQ');
  const rope = c('rope');
  const term = c('term');
  const mustAgree = c('mustAgree');
  const noCard = c('noCard');
  const ropeTick = c('ropeTick');
  const merge = c('merge'); // back to one big dial
  const weights = c('weights');
  const sum = c('sum');
  const double = c('double');
  const neutral = c('neutral');
  const toyName = c('toyName');
  // line 3 strip states: 0 good product, 1 product good, 2 good product, 3 fine product, 4 good product, 5 + filler
  const strip = c('strip');
  const scoreA = c('scoreA', SC.goodProduct);
  const rel1 = c('rel1');
  const rel2 = c('rel2');
  const rel3 = c('rel3');
  const relHead = c('relHead');
  // line 4
  const run = c('run'); // dial shrinks, stream
  const sweep1 = c('sweep1');
  const sweep2 = c('sweep2');
  const sweep3 = c('sweep3');
  const bars = c('bars');
  const pct1 = c('pct1');
  const noSwap = c('noSwap');
  // line 5
  const compact = c('compact');
  const pair = c('pair');
  const pairMove = c('pairMove');
  const scoreP = c('scoreP', 0);
  const disagree = c('disagree');
  // line 6
  const cause1 = c('cause1');
  const cause2 = c('cause2');
  const cause3 = c('cause3');
  const glowX2 = c('glowX2');
  // line 7
  const l7 = c('l7');
  const real = c('real');
  const tag1 = c('tag1');
  const tag2 = c('tag2');
  const tag3 = c('tag3');
  const pts76 = c('pts76');
  // line 8
  const l8 = c('l8');
  const keepStamp = c('keepStamp');
  const notGood = c('notGood');
  const boxes = c('boxes');

  const L = ease.linear;
  const E = ease.enter;
  const M = ease.move;
  tl.tween(life, T, { at: 0, dur: T, ease: L });

  // line 0
  tl.tween(intro, 1, { at: 0, dur: 0.7, ease: E });
  tl.tween(twin, 1, { at: voice.on(0, 'compare') - 0.1, dur: 1.0, ease: M });
  tl.tween(arrow, 1, { at: voice.on(0, 'Transform'), dur: 0.6, ease: ease.draw });
  tl.tween(swapB, 1, { at: voice.on(0, 'should not') - 0.1, dur: 0.9, ease: M });
  tl.tween(scoreB, SC.productGood, { at: voice.on(0, 'should not') + 0.4, dur: 0.9, ease: M });
  tl.tween(eqQ, 1, { at: voice.on(0, 'check'), dur: 0.5, ease: ease.pop });

  // line 1
  tl.tween(rope, 1, { at: voice.on(1, 'metamorphic') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(term, 1, { at: voice.on(1, 'metamorphic'), dur: 0.5, ease: E });
  tl.tween(eqQ, 0, { at: voice.on(1, 'promise') - 0.3, dur: 0.3, ease: E });
  tl.tween(mustAgree, 1, { at: voice.on(1, 'promise'), dur: 0.5, ease: E });
  tl.tween(arrow, 0, { at: voice.on(1, 'No oracle') - 0.4, dur: 0.4, ease: E });
  tl.tween(noCard, 1, { at: voice.on(1, 'No oracle'), dur: 0.9, ease: E });
  tl.tween(ropeTick, 1, { at: voice.on(1, 'graded'), dur: 0.5, ease: E });

  // line 2: one dial, the toy's rule
  tl.tween(term, 0, { at: voice.at(2) - 0.3, dur: 0.3, ease: E });
  tl.tween(mustAgree, 0, { at: voice.at(2) - 0.3, dur: 0.3, ease: E });
  tl.tween(noCard, 0, { at: voice.at(2) - 0.3, dur: 0.3, ease: E });
  tl.tween(ropeTick, 0, { at: voice.at(2) - 0.3, dur: 0.3, ease: E });
  tl.tween(rope, 0, { at: voice.at(2) - 0.2, dur: 0.4, ease: E });
  tl.tween(merge, 1, { at: voice.at(2), dur: 1.2, ease: M });
  tl.tween(toyName, 1, { at: voice.on(2, 'toy') - 0.1, dur: 0.5, ease: E });
  tl.tween(weights, 1, { at: voice.on(2, 'word weights') - 0.1, dur: 0.5, ease: E });
  tl.tween(sum, 1, { at: voice.on(2, 'a score') - 0.1, dur: 0.6, ease: E });
  tl.tween(double, 1, { at: voice.on(2, 'first word') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(neutral, 1, { at: voice.on(2, 'neutral') - 0.1, dur: 0.9, ease: L });

  // line 3: three rewrites that should not change the label
  tl.tween(sum, 0, { at: voice.at(3) - 0.3, dur: 0.3, ease: E });
  tl.tween(neutral, 0, { at: voice.at(3) - 0.3, dur: 0.3, ease: E });
  tl.tween(double, 0, { at: voice.at(3) - 0.3, dur: 0.3, ease: E });
  tl.tween(weights, 0, { at: voice.at(3) - 0.3, dur: 0.3, ease: E });
  tl.tween(relHead, 1, { at: voice.on(3, 'invariance') - 0.2, dur: 0.5, ease: E });
  tl.tween(strip, 1, { at: voice.on(3, 'Shuffling'), dur: 0.8, ease: M });
  tl.tween(scoreA, SC.productGood, { at: voice.on(3, 'Shuffling') + 0.3, dur: 0.8, ease: M });
  tl.tween(rel1, 1, { at: voice.on(3, 'label') - 0.2, dur: 0.5, ease: E });
  tl.tween(strip, 2, { at: voice.on(3, 'Swapping') - 0.6, dur: 0.5, ease: M });
  tl.tween(scoreA, SC.goodProduct, { at: voice.on(3, 'Swapping') - 0.6, dur: 0.5, ease: M });
  tl.tween(strip, 3, { at: voice.on(3, 'synonym') - 0.2, dur: 0.6, ease: M });
  tl.tween(scoreA, SC.fineProduct, { at: voice.on(3, 'synonym'), dur: 0.7, ease: M });
  tl.tween(rel2, 1, { at: voice.on(3, 'should not#2'), dur: 0.5, ease: E });
  tl.tween(strip, 4, { at: voice.on(3, 'Appending') - 0.5, dur: 0.45, ease: M });
  tl.tween(scoreA, SC.goodProduct, { at: voice.on(3, 'Appending') - 0.5, dur: 0.45, ease: M });
  tl.tween(strip, 5, { at: voice.on(3, 'neutral'), dur: 0.8, ease: M });
  tl.tween(scoreA, SC.filler, { at: voice.on(3, 'neutral') + 0.3, dur: 0.7, ease: M });
  tl.tween(rel3, 1, { at: voice.on(3, 'should not#3'), dur: 0.5, ease: E });

  // line 4: a thousand sentences, three strips
  tl.tween(relHead, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: E });
  tl.tween(rel1, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: E });
  tl.tween(rel2, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: E });
  tl.tween(rel3, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: E });
  tl.tween(run, 1, { at: voice.at(4), dur: 1.0, ease: M });
  tl.tween(bars, 1, { at: voice.on(4, 'through') - 0.2, dur: 0.6, ease: E });
  tl.tween(sweep1, 1, { at: voice.on(4, 'permutation'), dur: voice.on(4, 'ten') + 0.25 - voice.on(4, 'permutation'), ease: L });
  tl.tween(pct1, 1, { at: voice.on(4, 'eleven') - 0.1, dur: 0.4, ease: E });
  tl.tween(sweep2, 1, { at: voice.on(4, 'Synonym'), dur: voice.after(4, 'apply to') - voice.on(4, 'Synonym'), ease: L });
  tl.tween(noSwap, 1, { at: voice.on(4, 'eight hundred'), dur: 0.5, ease: E });
  tl.tween(sweep3, 1, { at: voice.on(4, 'Filler'), dur: voice.after(4, 'twenty three') - voice.on(4, 'Filler'), ease: L });

  // line 5: one violated pair
  tl.tween(noSwap, 0, { at: voice.at(5) - 0.2, dur: 0.4, ease: E });
  tl.tween(compact, 1, { at: voice.at(5), dur: 1.0, ease: M });
  tl.tween(run, 2, { at: voice.at(5), dur: 1.0, ease: M });
  tl.tween(pair, 1, { at: voice.on(5, 'violated') - 0.2, dur: 0.6, ease: E });
  tl.tween(scoreP, SC.pairA, { at: voice.on(5, 'pair'), dur: 0.9, ease: M });
  tl.tween(pairMove, 1, { at: voice.on(5, 'Same words'), dur: 1.3, ease: M });
  tl.tween(scoreP, SC.pairB, { at: voice.on(5, 'changes'), dur: 1.0, ease: M });
  tl.tween(disagree, 1, { at: voice.on(5, 'disagrees') - 0.1, dur: 0.6, ease: E });

  // line 6: the rates localize
  tl.tween(cause1, 1, { at: voice.on(6, 'position') - 0.1, dur: 0.5, ease: E });
  tl.tween(glowX2, 1, { at: voice.on(6, 'first word') - 0.1, dur: 0.5, ease: E });
  tl.tween(cause3, 1, { at: voice.on(6, 'filler') - 0.1, dur: 0.5, ease: E });
  tl.tween(cause2, 1, { at: voice.on(6, 'localize') + 0.2, dur: 0.5, ease: E });

  // line 7: a real model
  tl.tween(l7, 1, { at: voice.at(7), dur: 0.6, ease: E });
  tl.tween(real, 1, { at: voice.on(7, 'real') - 0.2, dur: 0.8, ease: M });
  tl.tween(tag1, 1, { at: voice.on(7, 'Paraphrase'), dur: 0.5, ease: E });
  tl.tween(tag2, 1, { at: voice.on(7, 'Order'), dur: 0.5, ease: E });
  tl.tween(tag3, 1, { at: voice.on(7, 'formatting'), dur: 0.5, ease: E });
  tl.tween(pts76, 1, { at: voice.on(7, 'evaluation') - 0.1, dur: 0.6, ease: ease.pop });

  // line 8: a relation must keep the meaning
  tl.tween(real, 2, { at: voice.at(8) - 0.3, dur: 0.6, ease: E });
  tl.tween(l8, 1, { at: voice.at(8) - 0.2, dur: 0.8, ease: M });
  tl.tween(keepStamp, 1, { at: voice.on(8, 'keeps'), dur: 0.5, ease: ease.pop });
  tl.tween(notGood, 1, { at: voice.on(8, 'Shuffling') - 0.1, dur: 0.6, ease: E });
  tl.tween(notGood, 2, { at: voice.on(8, 'sentiment'), dur: 0.8, ease: M });
  tl.tween(boxes, 1, { at: voice.on(8, 'check'), dur: 0.8, ease: L });

  return {
    tl,
    ch: {
      life, intro, twin, arrow, swapB, scoreB, eqQ, rope, term, mustAgree, noCard, ropeTick, merge, weights, sum, double,
      neutral, toyName, strip, scoreA, rel1, rel2, rel3, relHead, run, sweep1, sweep2, sweep3, bars, pct1, noSwap,
      compact, pair, pairMove, scoreP, disagree, cause1, cause2, cause3, glowX2, l7, real, tag1, tag2, tag3, pts76, l8,
      keepStamp, notGood, boxes,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type Vals = { [K in keyof Ch]: number };
const read = (s: SceneState): Vals => {
  const out = {} as Vals;
  for (const key of Object.keys(scene.ch) as (keyof Ch)[]) out[key] = s.get(scene.ch[key]) as number;
  return out;
};

// ── the dial ───────────────────────────────────────────────────────────────
function Dial({ cx, cy, r, s, opacity = 1, readout = true, lit = 1, names = true }: { cx: number; cy: number; r: number; s: number; opacity?: number; readout?: boolean; lit?: number; names?: boolean }) {
  if (opacity <= 0.001) return null;
  const ang = Math.max(-1, Math.min(1, s / 2.5)) * 78; // degrees from straight up
  const arcPt = (deg: number, rr: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  };
  const band = (from: number, to: number, r0: number, r1: number) => {
    const [ax, ay] = arcPt(from, r1);
    const [bx, by] = arcPt(to, r1);
    const [cx2, cy2] = arcPt(to, r0);
    const [dx, dy] = arcPt(from, r0);
    return `M${ax},${ay} A${r1},${r1} 0 0 1 ${bx},${by} L${cx2},${cy2} A${r0},${r0} 0 0 0 ${dx},${dy} Z`;
  };
  const fs = Math.max(26, r * 0.24);
  return (
    <g opacity={opacity}>
      {/* body */}
      <path d={`M${cx - r * 1.08},${cy + r * 0.12} A${r * 1.08},${r * 1.08} 0 0 1 ${cx + r * 1.08},${cy + r * 0.12} Z`} fill="#161c25" stroke="#566275" strokeWidth={2} />
      <path d={band(-90, 0, r * 0.78, r * 0.95)} fill={NEG} opacity={0.32 + 0.25 * lit} />
      <path d={band(0, 90, r * 0.78, r * 0.95)} fill={POS} opacity={0.32 + 0.25 * lit} />
      {Array.from({ length: 19 }, (_, j) => {
        const d = -90 + j * 10;
        const [x1, y1] = arcPt(d, r * 0.72);
        const [x2, y2] = arcPt(d, j % 3 === 0 ? r * 0.62 : r * 0.67);
        return <line key={j} x1={x1} y1={y1} x2={x2} y2={y2} stroke={SOFT} strokeWidth={j % 3 === 0 ? 2.5 : 1.5} opacity={0.6} />;
      })}
      {names && <text x={cx - r * 0.86} y={cy + r * 0.12 + fs * 1.05} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={Math.max(22, fs * 0.72)} fill={NEG}>
        negative
      </text>}
      {names && <text x={cx + r * 0.86} y={cy + r * 0.12 + fs * 1.05} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={Math.max(22, fs * 0.72)} fill={POS}>
        positive
      </text>}
      {/* needle */}
      <g transform={`rotate(${ang} ${cx} ${cy})`}>
        <path d={`M${cx - r * 0.045},${cy} L${cx},${cy - r * 0.86} L${cx + r * 0.045},${cy} Z`} fill={s >= 0 ? POS : NEG} />
        <path d={`M${cx - r * 0.02},${cy} L${cx},${cy - r * 0.86} L${cx + r * 0.006},${cy} Z`} fill="#fff" opacity={0.5} />
      </g>
      <circle cx={cx} cy={cy} r={r * 0.08} fill="#e6edf6" stroke="#1a2029" strokeWidth={2} />
      {readout && (
        <text x={cx} y={cy - r * 0.28} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={fs * 1.1} fill={s >= 0 ? POS : NEG}>
          {fmt(s)}
        </text>
      )}
    </g>
  );
}

function Tile({ x, y, word, fs = 34, opacity = 1, ring, weight, weightColor = DIM, fill = '#232b37' }: { x: number; y: number; word: string; fs?: number; opacity?: number; ring?: string; weight?: string; weightColor?: string; fill?: string }) {
  if (opacity <= 0.001) return null;
  const w = tileW(word, fs);
  const h = fs * 1.6;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2 + 2} y={y - h / 2 + 4} width={w} height={h} rx={10} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill={fill} stroke={ring ?? '#6d7b90'} strokeWidth={ring ? 3 : 1.5} />
      <rect x={x - w / 2 + 2} y={y - h / 2 + 2} width={w - 4} height={h * 0.35} rx={8} fill="#fff" opacity={0.05} />
      <text x={x} y={y + fs * 0.35} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={fs} fill={INK}>
        {word}
      </text>
      {weight && (
        <text x={x} y={y - h / 2 - 12} textAnchor="middle" fontFamily={mono} fontWeight={700} fontSize={24} fill={weightColor}>
          {weight}
        </text>
      )}
    </g>
  );
}

/** place words in a row centred on cx; returns centre x of each */
const rowXs = (words: string[], cx: number, fs: number, gap = 14) => {
  const ws = words.map((w) => tileW(w, fs));
  const total = ws.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  let x = cx - total / 2;
  return ws.map((w) => {
    const c = x + w / 2;
    x += w + gap;
    return c;
  });
};

// line 3 strip states, by tile identity
const STRIP: { id: string; word: string }[][] = [
  [{ id: 'g', word: 'good' }, { id: 'p', word: 'product' }],
  [{ id: 'p', word: 'product' }, { id: 'g', word: 'good' }],
  [{ id: 'g', word: 'good' }, { id: 'p', word: 'product' }],
  [{ id: 'f', word: 'fine' }, { id: 'p', word: 'product' }],
  [{ id: 'g', word: 'good' }, { id: 'p', word: 'product' }],
  [
    { id: 'g', word: 'good' },
    { id: 'p', word: 'product' },
    { id: 't', word: 'the' },
    { id: 'v', word: 'very' },
    { id: 'r', word: 'really' },
  ],
];

// ── the strips of a thousand sentences ─────────────────────────────────────
const STRIPS = [
  { name: 'shuffle', flips: PERM_FLIP, applies: null as boolean[] | null, of: N, n: N_PERM, pct: '11%', cause: 'first word counts double' },
  { name: 'synonym swap', flips: SYN_FLIP, applies: SYN_APPLIES as boolean[] | null, of: N_SYN_APP, n: N_SYN, pct: '3.7%', cause: 'good +1.4, fine +1.1' },
  { name: 'filler', flips: FILL_FLIP, applies: null as boolean[] | null, of: N, n: N_FILL, pct: '2.3%', cause: 'fillers should weigh 0' },
];

const rowsOf = (v: Vals) => {
  const compactU = smooth(v.compact);
  const l8u = smooth(v.l8);
  return STRIPS.map((_, j) => {
    const big = { x0: 390, x1: 880, y: 210 + j * 120, h: 30 };
    const cp = { x0: 420, x1: 800, y: 362 + j * 70, h: 16 };
    const fin = { x0: 120, x1: 560, y: 228 + j * 104, h: 26 };
    const a = {
      x0: lerp(big.x0, cp.x0, compactU),
      x1: lerp(big.x1, cp.x1, compactU),
      y: lerp(big.y, cp.y, compactU),
      h: lerp(big.h, cp.h, compactU),
    };
    return { x0: lerp(a.x0, fin.x0, l8u), x1: lerp(a.x1, fin.x1, l8u), y: lerp(a.y, fin.y, l8u), h: lerp(a.h, fin.h, l8u) };
  });
};
const CV = { x: 100, y: 150, w: 820, h: 400 };
function drawStrips(ctx: CanvasRenderingContext2D, s: SceneState) {
  const v = read(s);
  const op = v.bars * (1 - v.l7 * (1 - v.l8));
  if (op <= 0) return;
  const rows = rowsOf(v);
  const sweeps = [v.sweep1, v.sweep2, v.sweep3];
  ctx.globalAlpha = op;
  STRIPS.forEach((st, j) => {
    const row = rows[j];
    const len = row.x1 - row.x0;
    const x0 = row.x0 - CV.x;
    const y0 = row.y - CV.y;
    const cut = sweeps[j] * N;
    ctx.fillStyle = '#3a4658';
    ctx.fillRect(x0, y0 - row.h / 2, len, row.h);
    ctx.fillStyle = '#62738c';
    ctx.fillRect(x0, y0 - row.h / 2, len * sweeps[j], row.h);
    for (let i = 0; i < N && i < cut; i++) {
      const x = x0 + (i / N) * len;
      if (st.applies && !st.applies[i]) {
        ctx.fillStyle = 'rgba(5,7,10,0.85)';
        ctx.fillRect(x, y0 - row.h / 2, Math.max(0.8, len / N), row.h);
      }
    }
    ctx.fillStyle = '#ff5f80';
    for (let i = 0; i < N && i < cut; i++) {
      if (!st.flips[i]) continue;
      const x = x0 + (i / N) * len;
      ctx.fillRect(x - 1.2, y0 - row.h / 2 - 3, 2.6, row.h + 6);
    }
    if (sweeps[j] > 0 && sweeps[j] < 1) {
      ctx.fillStyle = '#e6edf6';
      ctx.fillRect(x0 + len * sweeps[j] - 1, y0 - row.h, 2, row.h * 2);
    }
  });
  ctx.globalAlpha = 1;
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const v = read(s);
  const t = v.life;
  const mg = smooth(v.merge);
  const tw = smooth(v.twin);
  const runU = smooth(clamp01(v.run));
  const run2 = smooth(clamp01(v.run - 1));
  const l7 = v.l7;

  // dial A geometry: big centred → left copy (line 0) → big centred (line 2) → small left (line 4) → mid left (line 5)
  let ax = lerp(640, 330, tw * (1 - mg));
  let ay = lerp(430, 440, tw * (1 - mg));
  let ar = lerp(230, 165, tw * (1 - mg));
  ax = lerp(ax, 190, runU);
  ay = lerp(ay, 330, runU);
  ar = lerp(ar, 120, runU);
  ax = lerp(ax, 200, run2);
  ay = lerp(ay, 250, run2);
  ar = lerp(ar, 140, run2);
  const dialOp = v.intro * (1 - l7);
  // which score drives dial A
  let sA = v.scoreA;
  if (v.run > 0.3 && v.run <= 1.2) {
    const k = Math.floor(t * 9) % STREAM.length;
    sA = STREAM[k].s;
  }
  if (v.pair > 0) sA = v.scoreP;

  // strip above dial A
  const fsA = lerp(40, 30, tw * (1 - mg));
  const stripY = ay - ar - 110;
  const sk = Math.max(0, Math.min(STRIP.length - 1, v.strip));
  const s0 = Math.floor(sk);
  const su = smooth(sk - s0);
  const SA = STRIP[s0];
  const SB = STRIP[Math.min(STRIP.length - 1, s0 + 1)];
  const xsA = rowXs(SA.map((x) => x.word), ax, fsA);
  const xsB = rowXs(SB.map((x) => x.word), ax, fsA);
  const stripOp = dialOp * (1 - runU);

  // dial B (the twin, line 0–1)
  const bOp = tw * (1 - mg) * v.intro;
  const bx = 950;
  const by = 440;
  const br = 165;

  // the strips
  const compactU = smooth(v.compact);
  const l8u = smooth(v.l8);
  const stripRows = rowsOf(v);
  const sweeps = [v.sweep1, v.sweep2, v.sweep3];
  const barsOp = v.bars * (1 - l7 * (1 - v.l8));
  const causes = [v.cause1, v.cause2, v.cause3];

  // the pair (line 5–6)
  const pairWordsA = ['bad', 'service', 'very', 'good'];
  const pairWordsB = ['good', 'service', 'very', 'bad'];
  const pairOp = v.pair * (1 - l7);
  const pxA = rowXs(pairWordsA, 650, 32);
  const pxB = rowXs(pairWordsB, 650, 32);
  const pyA = 96;
  const pyB = 206;
  const pm = smooth(v.pairMove);
  // B tiles start at A's positions (same words) and slide to their new order
  const toIdx = [3, 1, 2, 0]; // bad → last, good → first

  return (
    <g>
      <CastDefs uid={UID} />
      {/* the example label */}
      <Label x={60 + 10} y={62} anchor="start" text="an example" size={22} color={DIM} opacity={v.intro * (1 - mg)} />
      <Label x={1240} y={372} anchor="end" text="toy model (made-up weights)" size={24} weight={600} color={SOFT} opacity={v.toyName * (1 - runU)} />

      {/* the second copy and its rewrite */}
      {bOp > 0 && (
        <g opacity={bOp}>
          <Dial cx={bx} cy={by} r={br} s={v.scoreB} names={false} />
          {(() => {
            const wa = ['good', 'product'];
            const xa = rowXs(wa, bx, 30);
            const xb = rowXs(['product', 'good'], bx, 30);
            const u = smooth(v.swapB);
            return (
              <>
                <Tile x={lerp(xa[0], xb[1], u)} y={by - br - 110 - Math.sin(Math.PI * u) * 46} word="good" fs={30} />
                <Tile x={lerp(xa[1], xb[0], u)} y={by - br - 110 + Math.sin(Math.PI * u) * 46} word="product" fs={30} />
              </>
            );
          })()}
        </g>
      )}
      {v.arrow > 0 && (
        <g opacity={Math.min(1, v.arrow * 2) * (1 - mg)}>
          <line x1={520} y1={170} x2={520 + 240 * v.arrow} y2={170} stroke={GOLD_LIT} strokeWidth={5} strokeLinecap="round" />
          <path d={`M${536 + 240 * v.arrow},170 l-18,-11 l0,22 Z`} fill={GOLD_LIT} />
          <Label x={640} y={128} anchor="middle" text="change that should not matter" size={24} weight={600} color={GOLD_LIT} />
        </g>
      )}
      {v.eqQ > 0 && (
        <g opacity={v.eqQ}>
          <text x={640} y={442} textAnchor="middle" fontFamily={ui} fontWeight={900} fontSize={64} fill={INK}>
            =?
          </text>
          <Label x={640} y={492} anchor="middle" text="same label?" size={26} weight={600} color={SOFT} />
        </g>
      )}
      {/* the rope between the two outputs */}
      {v.rope > 0 && (
        <g>
          <path d={`M${512},${452} C ${560},${500} ${720},${500} ${768},${452}`} fill="none" stroke={ROPE} strokeWidth={lerp(3, 9, v.rope)} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, v.rope * 1.2)} />
          <path d={`M${512},${452} C ${560},${500} ${720},${500} ${768},${452}`} fill="none" stroke="#7a6640" strokeWidth={2.5} strokeDasharray="4 9" opacity={v.rope} />
          <Label x={640} y={448} anchor="middle" text="must agree" size={30} weight={800} color={ROPE} opacity={v.mustAgree} />
          <Tick x={640} y={489} r={20} u={v.ropeTick} />
        </g>
      )}
      <Label x={640} y={90} anchor="middle" text="metamorphic relation = two outputs must agree" size={32} weight={800} color={ROPE} opacity={v.term} />
      {v.noCard > 0 && (
        <g opacity={clamp01(v.noCard * 2)}>
          <AnswerCard uid={UID} x={640} y={250} w={84} h={108} empty />
          <StrikeX x={640} y={250} r={34} u={clamp01(v.noCard * 1.6 - 0.4)} />
          <Label x={640} y={340} anchor="middle" text="no answer card" size={24} color={CREAM} />
        </g>
      )}

      {/* dial A and its strip */}
      <Dial cx={ax} cy={ay} r={ar} s={sA} opacity={dialOp} lit={1} names={v.pair <= 0} readout={v.pair <= 0} />
      {stripOp > 0 && (
        <g opacity={stripOp}>
          {(() => {
            const ids = new Set([...SA.map((x) => x.id), ...SB.map((x) => x.id)]);
            const out: ReactElement[] = [];
            for (const id of ids) {
              const ia = SA.findIndex((x) => x.id === id);
              const ib = SB.findIndex((x) => x.id === id);
              const word = (ib >= 0 ? SB[ib] : SA[ia]).word;
              let x: number;
              let y = stripY;
              let op = 1;
              if (ia >= 0 && ib >= 0) {
                x = lerp(xsA[ia], xsB[ib], su);
                if (ia !== ib) y += Math.sin(Math.PI * su) * (ia < ib ? -50 : 50);
              } else if (ia >= 0) {
                x = xsA[ia];
                y -= 60 * su;
                op = 1 - su;
              } else {
                x = xsB[ib] + 80 * (1 - su);
                op = su;
              }
              const isFirst = (su < 0.5 ? ia : ib) === 0;
              const wgt = W[word];
              const wText = `${wgt >= 0 ? '+' : '−'}${Math.abs(wgt)}${isFirst && v.double > 0.5 ? ' ×2' : ''}`;
              const neutralWord = Math.abs(wgt) < 0.3;
              out.push(
                <Tile
                  key={id}
                  x={x}
                  y={y}
                  word={word}
                  fs={fsA}
                  opacity={op}
                  weight={v.weights > 0.02 ? wText : undefined}
                  weightColor={neutralWord && v.neutral > 0 ? CRIMSON_LIT : isFirst && v.double > 0.5 ? CRIMSON_LIT : SOFT}
                  ring={neutralWord && v.neutral > 0.3 ? CRIMSON_LIT : undefined}
                />,
              );
            }
            return out;
          })()}
          {v.double > 0 && (
            <g opacity={v.double}>
              <rect x={xsA[0] - tileW(SA[0].word, fsA) / 2 - 18} y={stripY - fsA * 0.8 - 16} width={50} height={32} rx={16} fill={CRIMSON} />
              <text x={xsA[0] - tileW(SA[0].word, fsA) / 2 + 7} y={stripY - fsA * 0.8 + 8} textAnchor="middle" fontFamily={ui} fontWeight={900} fontSize={22} fill="#fff">
                ×2
              </text>
            </g>
          )}
        </g>
      )}
      {/* the score worked out */}
      {v.sum > 0 && (
        <g opacity={v.sum * (1 - runU)}>
          <Label x={1210} y={300} anchor="end" text="1.4 × 2 + 0.02 = 2.82" size={28} weight={700} color={INK} family={mono} />
          <Label x={1210} y={340} anchor="end" text="2.82 ÷ √2 = +1.99" size={28} weight={700} color={POS} family={mono} />
        </g>
      )}
      {/* the neutral words that should weigh nothing */}
      {v.neutral > 0 && (
        <g>
          {[
            ['the', '+0.03'],
            ['very', '+0.08'],
            ['service', '−0.06'],
          ].map(([w, wt], j) => (
            <g key={w} opacity={stag(v.neutral, j, 3, 1)}>
              <Tile x={150} y={230 + j * 74} word={w} fs={26} ring={CRIMSON_LIT} />
              <text x={226} y={239 + j * 74} fontFamily={mono} fontWeight={700} fontSize={26} fill={CRIMSON_LIT}>
                {wt}
              </text>
            </g>
          ))}
          <Label x={70} y={470} anchor="start" text="should weigh 0" size={26} weight={700} color={CRIMSON_LIT} opacity={clamp01(v.neutral * 2 - 1)} />
        </g>
      )}
      {/* line 3's three rewrites */}
      {v.relHead > 0 && (
        <g opacity={v.relHead}>
          <Label x={70} y={250} anchor="start" text="same label expected" size={26} weight={700} color={SOFT} />
          {[
            ['shuffle', v.rel1],
            ['swap a synonym', v.rel2],
            ['add filler', v.rel3],
          ].map(([name, u], j) => (
            <g key={String(name)} opacity={Number(u)}>
              <Tick x={88} y={300 + j * 54} r={16} u={Number(u)} />
              <Label x={116} y={309 + j * 54} anchor="start" text={String(name)} size={28} weight={700} color={GREEN_LIT} />
            </g>
          ))}
        </g>
      )}

      {/* the stream: one sentence at a time through the small dial */}
      {v.run > 0.3 && v.run < 1.5 && (
        <g opacity={clamp01((v.run - 0.3) * 3) * clamp01((1.5 - v.run) * 3)}>
          <Label x={210} y={150} anchor="middle" text={STREAM[Math.floor(t * 9) % STREAM.length].text} size={22} color={SOFT} family={mono} />
          <Label x={190} y={460} anchor="middle" text={`${commas(Math.min(N, Math.round(Math.max(v.sweep1, v.sweep2, v.sweep3, clamp01((t - voice.on(4, 'Run')) / 3)) * N)))} seeded sentences`} size={24} weight={600} color={INK} />
        </g>
      )}

      {/* the three strips */}
      <CanvasLayer state={s} draw={drawStrips} x={CV.x} y={CV.y} width={CV.w} height={CV.h} />
      {barsOp > 0 && (
        <g opacity={barsOp}>
          {STRIPS.map((st, j) => {
            const row = stripRows[j];
            const sw = sweeps[j];
            const cut = sw * N;
            let shown = 0;
            for (let i = 0; i < N && i < cut; i++) if (st.flips[i]) shown++;
            const fs = lerp(lerp(28, 24, compactU), 26, l8u);
            const countText = sw >= 0.999 ? `${st.n}/${commas(st.of)} = ${st.pct}` : `${shown} of ${commas(st.of)}`;
            const showCount = sw > 0;
            return (
              <g key={st.name}>
                <Label x={row.x0} y={row.y - row.h / 2 - 12} anchor="start" text={st.name} size={fs} weight={700} color={INK} />
                {showCount && (
                  <Label x={row.x1 + 20} y={row.y + fs * 0.36} anchor="start" text={countText} size={fs} weight={800} color={CRIMSON_LIT} />
                )}
                {causes[j] > 0 && (
                  <Label x={row.x0 + 200} y={row.y - row.h / 2 - 12} anchor="start" text={`← ${st.cause}`} size={lerp(22, 24, l8u)} weight={600} color={GOLD_LIT} opacity={causes[j]} />
                )}
              </g>
            );
          })}
          <Label x={stripRows[1].x0 + 20} y={stripRows[1].y + stripRows[1].h / 2 + 30} anchor="start" text="1,000 − 842 = 158: no swappable word" size={22} color={DIM} opacity={v.noSwap} />
        </g>
      )}

      {/* the violated pair */}
      {pairOp > 0 && (
        <g opacity={pairOp}>
          <Label x={70} y={62} anchor="start" text="an example pair (toy)" size={22} color={DIM} />
          {pm > 0 &&
            pairWordsA.map((w, j) => (
              <rect key={`ghost${j}`} x={pxA[j] - tileW(w, 32) / 2} y={pyA - 26} width={tileW(w, 32)} height={51} rx={10} fill="none" stroke={SOFT} strokeWidth={1.5} strokeDasharray="6 6" opacity={0.55 * pm} />
            ))}
          {pairWordsA.map((w, j) => {
            const to = toIdx[j];
            const x = lerp(pxA[j], pxB[to], pm);
            const y = lerp(pyA, pyB, pm) + Math.sin(Math.PI * pm) * (j === 0 ? 30 : j === 3 ? -30 : 0);
            const isFirst = pm < 0.5 ? j === 0 : to === 0;
            return (
              <g key={`t${j}`}>
                {pm > 0 && <line x1={pxA[j]} y1={pyA + 26} x2={x} y2={y - 26} stroke={SOFT} strokeWidth={1.5} opacity={0.45} />}
                <Tile x={x} y={y} word={w} fs={32} ring={isFirst && v.glowX2 > 0 ? CRIMSON_LIT : undefined} />
              </g>
            );
          })}
          <Label x={950} y={pyA + 10} anchor="start" text={`negative (${fmt(SC.pairA)})`} size={28} weight={800} color={NEG} opacity={clamp01((t - voice.on(5, 'pair')) * 2)} />
          <Label x={950} y={pyB + 10} anchor="start" text={`positive (${fmt(SC.pairB)})`} size={28} weight={800} color={POS} opacity={clamp01((t - voice.on(5, 'changes')) * 2)} />
          {v.disagree > 0 && (
            <g opacity={v.disagree}>
              <path d={`M1224,${pyA - 8} L1238,${pyA - 8} L1238,${pyB - 8} L1224,${pyB - 8}`} fill="none" stroke={CRIMSON_LIT} strokeWidth={4} strokeLinejoin="round" />
              <Label x={1236} y={pyB + 58} anchor="end" text="same words · they disagree" size={26} weight={700} color={CRIMSON_LIT} opacity={1 - v.cause1} />
            </g>
          )}
          {v.glowX2 > 0 && (
            <g opacity={v.glowX2}>
              {(() => {
                const x0 = pxB[0] - tileW('good', 32) / 2;
                const yy = pyB;
                return (
                  <g>
                    <rect x={x0 - 22} y={yy - 44} width={50} height={30} rx={15} fill={CRIMSON} />
                    <text x={x0 + 3} y={yy - 21} textAnchor="middle" fontFamily={ui} fontWeight={900} fontSize={22} fill="#fff">
                      ×2
                    </text>
                  </g>
                );
              })()}
            </g>
          )}
        </g>
      )}

      {/* line 7: a real model and the relations that carry over */}
      {v.real > 0 && v.real < 2 && (
        <g opacity={clamp01(v.real) * (1 - clamp01(v.real - 1))}>
          <Machine uid={UID} x={640} y={300} w={330} h={160} label="real model" labelSize={32} lit={0.75 + 0.25 * Math.sin(t * 1.5)} />
          {[
            { u: v.tag1, x: 300, y: 150, text: 'paraphrase → same label', ax: 520, ay: 250 },
            { u: v.tag2, x: 980, y: 150, text: 'answer order → same verdict', ax: 760, ay: 250 },
            { u: v.tag3, x: 640, y: 450, text: 'formatting → same answer', ax: 640, ay: 385 },
          ].map((g) => (
            <g key={g.text} opacity={g.u}>
              <line x1={g.x} y1={g.y + (g.y < 300 ? 14 : -34)} x2={g.ax} y2={g.ay} stroke={ROPE} strokeWidth={3} strokeDasharray="7 7" />
              <rect x={g.x - g.text.length * 7.6 - 16} y={g.y - 30} width={g.text.length * 15.2 + 32} height={44} rx={22} fill="#1b1a16" stroke={ROPE} strokeWidth={2.5} />
              <Label x={g.x} y={g.y} anchor="middle" text={g.text} size={26} weight={700} color="#efdcb3" />
            </g>
          ))}
          {v.pts76 > 0 && (
            <g opacity={clamp01(v.pts76 * 2)}>
              <text x={1000} y={462} textAnchor="middle" fontFamily={ui} fontWeight={900} fontSize={96} fill={CRIMSON_LIT}>
                76
              </text>
              <Label x={1000} y={498} anchor="middle" text="accuracy points (one model)" size={22} weight={600} color={INK} />
              <Label x={1000} y={374} anchor="middle" text="formatting alone: up to" size={22} color={INK} />
              <Label x={270} y={384} anchor="middle" text="judges favor a position (Zheng et al.)" size={22} color={DIM} />
            </g>
          )}
        </g>
      )}

      {/* line 8: a relation must keep the meaning */}
      {v.keepStamp > 0 && <Stamp x={420} y={110} text="A RELATION MUST KEEP THE MEANING" color={GOLD_LIT} u={v.keepStamp} size={24} rot={-3} />}
      {v.notGood > 0 && (
        <g>
          {(() => {
            const u = smooth(clamp01(v.notGood - 1));
            const op = clamp01(v.notGood * 2);
            const xNot = lerp(990, 1150, u);
            const xGood = lerp(1110, 1020, u);
            return (
              <g opacity={op}>
                <Label x={1070} y={160} anchor="middle" text="an example" size={22} color={DIM} />
                <Tile x={xNot} y={230} word="not" fs={34} ring={GOLD_LIT} />
                <Tile x={xGood} y={230} word="good" fs={34} />
                {u < 0.5 ? (
                  <path d={`M${xNot + 30},${196} Q ${(xNot + xGood) / 2},${170} ${xGood - 20},${196}`} fill="none" stroke={GOLD_LIT} strokeWidth={3} opacity={1 - u * 2} />
                ) : (
                  <path d={`M${xNot + 30},${196} q 30,-30 60,0`} fill="none" stroke={GOLD_LIT} strokeWidth={3} strokeDasharray="5 5" opacity={u * 2 - 1} />
                )}
                <Label x={1070} y={310} anchor="middle" text={u < 0.5 ? "'not' reverses 'good'" : "'not' points at nothing"} size={26} weight={700} color={GOLD_LIT} />
              </g>
            );
          })()}
        </g>
      )}
      {v.boxes > 0 &&
        STRIPS.map((_, j) => {
          const row = stripRows[j];
          return <rect key={j} x={row.x1 + 262} y={row.y - 18} width={34} height={34} rx={6} fill="none" stroke={GOLD_LIT} strokeWidth={3.5} opacity={stag(v.boxes, j, 3, 1)} />;
        })}
      {v.boxes > 0 && <Label x={stripRows[0].x1 + 279} y={stripRows[0].y - 36} anchor="middle" text="checked?" size={22} color={GOLD_LIT} opacity={v.boxes} />}
    </g>
  );
}

export const vizScene = () => scene;
