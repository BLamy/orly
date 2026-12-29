// Durable Evals, chapter 3: one wall of SWE-bench task cards. Lit at 1.96%, audited, cut to a clean 500, climbed to
// 80.9%, then shrunk to a 160-question simulation where a fixed pool runs away from true skill; it ends as fresh
// cards streaming past the one thing that lasts: run the tests.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  B_COL,
  Bracket,
  CastDefs,
  CrossMark,
  DIM,
  GREEN,
  GREEN_LIT,
  GREY,
  GREY_DIM,
  Glow,
  INK,
  Magnifier,
  QDot,
  RED,
  RED_LIT,
  Tag,
  TickMark,
  Txt,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-durable-evals-3';
const AMBER = '#f59e0b';

// ---------------------------------------------------------------------------
// The cards. 2,294 tasks; 1,699 re-read; 500 kept (the flags overlap so that exactly the 500 are unflagged).
// ---------------------------------------------------------------------------
const N = 2294;
const WALL = { cols: 74, x0: 140, y0: 190, cw: 13.5, ch: 9.68, w: 11.5, h: 7.8 };
const SAMP = { cols: 57, x0: 255, y0: 190, cw: 13.5, ch: 10, w: 11.5, h: 8 };
const VER = { cols: 25, x0: 415, y0: 200, cw: 18, ch: 14, w: 15, h: 11 };
const VER_LEFT = 220;
const PULL = { cols: 14, x0: 900, y0: 272, cw: 18.5, ch: 14 };
const OLD = { x0: 60, y0: 236, cw: 9.6, ch: 9.6, w: 8, h: 7 };

const rng = mulberry32(2294);
const shuffled = (n: number): number[] => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const keptSet = new Set(shuffled(N).slice(0, 1699));
const KEPT_RANK = new Int32Array(N).fill(-1);
{
  let r = 0;
  for (let i = 0; i < N; i++) if (keptSet.has(i)) KEPT_RANK[i] = r++;
}
// category of each kept card: 0 clean, 1 underspecified only, 2 both, 3 unfair tests only
const CAT_BY_RANK = new Int8Array(1699);
{
  const order = shuffled(1699);
  order.forEach((rk, k) => {
    CAT_BY_RANK[rk] = k < 500 ? 0 : k < 661 ? 1 : k < 1151 ? 2 : 3;
  });
}
const CLEAN_RANK = new Int32Array(N).fill(-1);
{
  let r = 0;
  for (let i = 0; i < N; i++) if (KEPT_RANK[i] >= 0 && CAT_BY_RANK[KEPT_RANK[i]] === 0) CLEAN_RANK[i] = r++;
}
// counts: 651 underspecified (38.3%), 1,038 unfair tests (61.1%), 500 clean
const FLAG_AMBER = 161 + 490;
const FLAG_RED = 490 + 548;
// the sliver at launch: 45 cards (1.96% of 2,294), the first columns of the wall
const colMajor = (i: number): number => (i % WALL.cols) * 31 + Math.floor(i / WALL.cols);
const SLIVER = Math.round(0.0196 * N);
// Verified as a gauge: filled from the bottom row up
const fillRankOf = (cr: number): number => (19 - Math.floor(cr / VER.cols)) * VER.cols + (cr % VER.cols);
const PULLED_FROM = 500 - 138; // the 138 audited: the cards at the top of the gauge
const FLAWED = (() => {
  const o = shuffled(138);
  const set = new Set<number>();
  for (let k = 0; k < 82; k++) set.add(o[k]); // at least 59.4% of 138 = 82
  return set;
})();
const SLOT = 37 * 1 + 74 * 15; // where the big card sits in the wall

// ---------------------------------------------------------------------------
// The simulation: 160 fixed questions; true skill 25% + 5 points a generation; 12% more memorized each generation.
// ---------------------------------------------------------------------------
const simRand = mulberry32(7);
const N_POOL = 160;
const FIXED: number[] = Array.from({ length: N_POOL }, () => simRand());
const GENS = 8;
const skillOf = (g: number): number => 0.25 + 0.05 * g;
const memoOf = (g: number): number => Math.floor(Math.min(0.9, 0.12 * g) * N_POOL);
const FIXED_SCORES: number[] = [];
const ROLL_SCORES: number[] = [];
const ROLL_LIT: boolean[][] = [];
for (let g = 0; g < GENS; g++) {
  const s = skillOf(g);
  let ok = 0;
  for (let i = 0; i < N_POOL; i++) if (i < memoOf(g) || FIXED[i] < s) ok++;
  FIXED_SCORES.push((100 * ok) / N_POOL);
  const r2 = mulberry32(100 + g);
  const lit: boolean[] = [];
  let rok = 0;
  for (let i = 0; i < N_POOL; i++) {
    const hit = r2() < s;
    lit.push(hit);
    if (hit) rok++;
  }
  ROLL_LIT.push(lit);
  ROLL_SCORES.push((100 * rok) / N_POOL);
}
const FIX7 = FIXED_SCORES[7]; // 95.0
const ROLL7 = ROLL_SCORES[7]; // 58.1
const GAP7 = FIX7 - ROLL7; // 36.9
const CONTAM = FIX7 - 100 * skillOf(7); // 35.0
const NOISE7 = 100 * skillOf(7) - ROLL7; // 1.9
const DOTS = { cols: 20, x0: 98, cw: 14, yF: 206, yR: 366 };
const dotXY = (j: number, y0: number) => ({ x: DOTS.x0 + (j % DOTS.cols) * DOTS.cw, y: y0 + Math.floor(j / DOTS.cols) * DOTS.cw });
// the fixed pool first fills the middle of the stage, then moves aside for the chart
const BIGD = { x0: 640 - (19 * 28) / 2, y0: 236, cw: 28 };
const fixedXY = (j: number, u: number) => {
  const a = { x: BIGD.x0 + (j % DOTS.cols) * BIGD.cw, y: BIGD.y0 + Math.floor(j / DOTS.cols) * BIGD.cw };
  const b = dotXY(j, DOTS.yF);
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
};
const CH = { x0: 540, x1: 960, y0: 480, y1: 180 };
const gX = (g: number): number => CH.x0 + (g / 7) * (CH.x1 - CH.x0);
const sY = (v: number): number => CH.y0 - (v / 100) * (CH.y0 - CH.y1);
const lineAt = (scores: number[], upto: number): string => {
  const pts: string[] = [];
  const n = Math.floor(upto);
  for (let g = 0; g <= n && g < GENS; g++) pts.push(`${gX(g).toFixed(1)},${sY(scores[g]).toFixed(1)}`);
  const f = upto - n;
  if (f > 0.001 && n < GENS - 1) pts.push(`${gX(n + f).toFixed(1)},${sY(lerp(scores[n], scores[n + 1], f)).toFixed(1)}`);
  return pts.length > 1 ? `M${pts.join(' L')}` : '';
};

// SWE-bench-Live: months Jan 2024 .. Apr 2025
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (k: number): string => `${MONTHS[k % 12]} ${2024 + Math.floor(k / 12)}`;
const BELT = { y: 330, w: 66, h: 48, gap: 96, speed: 120 };

// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (k: string, v = 0): ChannelRef<number> => tl.channel(k, v);
  const E = ease.enter;
  const M = ease.move;
  const life = ch('life');
  const big = ch('big');
  const bigPatch = ch('bigPatch');
  const opinion = ch('opinion');
  const run = ch('run');
  const pass = ch('pass');
  const fail = ch('fail');
  const bigShrink = ch('bigShrink');
  const wallIn = ch('wallIn');
  const n2294 = ch('n2294');
  const oct = ch('oct');
  const sliver = ch('sliver');
  const head = ch('head');
  const climb = ch('climb');
  const l1Out = ch('l1Out');
  const lens = ch('lens');
  const who = ch('who');
  const eyes = ch('eyes');
  const sample = ch('sample');
  const n1699 = ch('n1699');
  const brutal = ch('brutal');
  const amber = ch('amber');
  const amberNote = ch('amberNote');
  const redF = ch('redF');
  const drain = ch('drain');
  const verName = ch('verName');
  const n500 = ch('n500');
  const l3Out = ch('l3Out');
  const toLeft = ch('toLeft');
  const fill = ch('fill');
  const l49 = ch('l49');
  const l809 = ch('l809');
  const pull = ch('pull');
  const flawed = ch('flawed');
  const stamp = ch('stamp');
  const l4Out = ch('l4Out');
  const words = [ch('w0'), ch('w1'), ch('w2')];
  const collapse = ch('collapse');
  const simTag = ch('simTag');
  const poolLbl = ch('poolLbl');
  const chart = ch('chart');
  const gridLeft = ch('gridLeft');
  const truth = ch('truth');
  const genF = ch('genF');
  const memoLbl = ch('memoLbl');
  const lbl95 = ch('lbl95');
  const lbl60 = ch('lbl60');
  const roll = ch('roll');
  const genR = ch('genR');
  const cutoff = ch('cutoff');
  const lbl58 = ch('lbl58');
  const gapBr = ch('gapBr');
  const split = ch('split');
  const simOut = ch('simOut');
  const oldBack = ch('oldBack');
  const oldOff = ch('oldOff');
  const flow = ch('flow');
  const live = ch('live');
  const liveTag = ch('liveTag');
  const month = ch('month');
  const tick = ch('tick');
  const survive = ch('survive');

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // L0 — one issue, one patch, the repo's own tests; the wall of 2,294
  tl.tween(big, 1, { at: 0, dur: 0.6, ease: E });
  tl.tween(wallIn, 1, { at: voice.on(0, 'real') - 0.1, dur: 2.0, ease: ease.linear });
  tl.tween(n2294, 1, { at: voice.on(0, 'issues'), dur: 0.5, ease: E });
  tl.tween(bigPatch, 1, { at: voice.on(0, 'write') - 0.2, dur: 1.0, ease: ease.draw });
  tl.tween(opinion, 1, { at: voice.on(0, 'not'), dur: 0.5, ease: E });
  tl.tween(run, 1, { at: voice.on(0, 'suite') - 0.3, dur: 1.4, ease: ease.linear });
  tl.tween(pass, 1, { at: voice.on(0, 'passes') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(pass, 0, { at: voice.on(0, 'does') - 0.15, dur: 0.2, ease: E });
  tl.tween(fail, 1, { at: voice.on(0, 'does') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(opinion, 0, { at: voice.end(0) + 0.2, dur: 0.4, ease: E });

  // L1 — October 2023: 1.96%; headroom
  tl.tween(bigShrink, 1, { at: voice.at(1) - 0.2, dur: 1.2, ease: M });
  tl.tween(oct, 1, { at: voice.on(1, 'October') - 0.1, dur: 0.5, ease: E });
  tl.tween(sliver, 1, { at: voice.on(1, 'one') - 0.1, dur: 0.9, ease: M });
  tl.tween(head, 1, { at: voice.on(1, 'Two') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(climb, 1, { at: voice.on(1, 'whole'), dur: 1.6, ease: M });
  tl.tween(n2294, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: E });
  tl.tween(l1Out, 1, { at: voice.at(2), dur: 0.6, ease: E });

  // L2 — the audit: OpenAI and the authors, three annotators each, 1,699 instances
  tl.tween(lens, 1, { at: voice.on(2, 'instrument'), dur: 3.0, ease: ease.linear });
  tl.tween(who, 1, { at: voice.on(2, 'Open') - 0.1, dur: 0.5, ease: E });
  tl.tween(eyes, 1, { at: voice.on(2, 'three') - 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(sample, 1, { at: voice.on(2, 'nearly'), dur: 1.5, ease: M });
  tl.tween(n1699, 1, { at: voice.on(2, 'nearly'), dur: 0.5, ease: E });
  tl.tween(brutal, 1, { at: voice.on(2, 'audit'), dur: 1.2, ease: ease.linear });

  // L3 — 38.3% underspecified, 61.1% unfair tests; 500 kept: SWE-bench Verified
  tl.tween(who, 0, { at: voice.at(3), dur: 0.4, ease: E });
  tl.tween(eyes, 0, { at: voice.at(3), dur: 0.4, ease: E });
  tl.tween(brutal, 0, { at: voice.at(3), dur: 0.5, ease: E });
  tl.tween(amber, 1, { at: voice.at(3), dur: 1.6, ease: ease.linear });
  tl.tween(amberNote, 1, { at: voice.on(3, 'you'), dur: 0.5, ease: E });
  tl.tween(redF, 1, { at: voice.on(3, 'Sixty'), dur: 1.6, ease: ease.linear });
  tl.tween(drain, 1, { at: voice.on(3, 'repaired'), dur: 2.0, ease: M });
  tl.tween(verName, 1, { at: voice.on(3, 'SWE-bench'), dur: 0.5, ease: E });
  tl.tween(n500, 1, { at: voice.on(3, 'five') - 0.1, dur: 0.5, ease: E });
  tl.tween(l3Out, 1, { at: voice.end(3) + 0.1, dur: 0.5, ease: E });

  // L4 — 49.0%, 80.9%; 138 audited, at least 59.4% flawed; no longer reported
  tl.tween(n500, 0, { at: voice.at(4), dur: 0.4, ease: E });
  tl.tween(toLeft, 1, { at: voice.at(4), dur: 1.0, ease: M });
  tl.tween(fill, 245, { at: voice.on(4, 'forty') - 0.1, dur: 1.0, ease: M });
  tl.tween(l49, 1, { at: voice.on(4, 'forty'), dur: 0.5, ease: E });
  tl.tween(fill, 404.5, { at: voice.on(4, 'eighty') - 0.1, dur: 1.3, ease: M });
  tl.tween(l809, 1, { at: voice.on(4, 'eighty'), dur: 0.5, ease: E });
  tl.tween(pull, 1, { at: voice.on(4, 'audited') - 0.2, dur: 1.4, ease: M });
  tl.tween(flawed, 1, { at: voice.on(4, 'found'), dur: 1.0, ease: ease.linear });
  tl.tween(stamp, 1, { at: voice.on(4, 'stopped'), dur: 0.5, ease: ease.pop });

  // L5 — frozen, public, older than the models; simulate: 160 fixed questions; true skill 25% to 60%
  tl.tween(l4Out, 1, { at: voice.at(5) + 0.2, dur: 0.6, ease: E });
  tl.tween(words[0], 1, { at: voice.on(5, 'frozen') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(words[1], 1, { at: voice.on(5, 'public') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(words[2], 1, { at: voice.on(5, 'older') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(collapse, 1, { at: voice.on(5, 'Let'), dur: 1.6, ease: M });
  tl.tween(simTag, 1, { at: voice.on(5, 'simulate'), dur: 0.5, ease: E });
  tl.tween(poolLbl, 1, { at: voice.on(5, 'fixed') - 0.1, dur: 0.5, ease: E });
  tl.tween(chart, 1, { at: voice.on(5, 'model') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(gridLeft, 1, { at: voice.on(5, 'model') - 0.4, dur: 1.0, ease: M });
  tl.tween(truth, 1, { at: voice.on(5, 'true'), dur: 3.0, ease: ease.linear });

  // L6 — 12% more memorized each generation; the fixed pool runs away: 95.0% against 60%
  const step0 = voice.on(6, 'twelve');
  const stepDur = (voice.on(6, 'ninety') - 0.2 - step0) / 7;
  for (let k = 0; k < 7; k++) tl.tween(genF, k + 1, { at: step0 + k * stepDur, dur: stepDur * 0.8, ease: M });
  tl.tween(memoLbl, 1, { at: voice.on(6, 'simply'), dur: 0.5, ease: E });
  tl.tween(lbl95, 1, { at: voice.on(6, 'ninety') - 0.1, dur: 0.5, ease: E });
  tl.tween(lbl60, 1, { at: voice.on(6, 'sixty') - 0.6, dur: 0.5, ease: E });

  // L7 — a rolling pool reads 58.1%; the gap is 36.9, about 37 points: 35.0 contamination + 1.9 noise
  tl.tween(roll, 1, { at: voice.on(7, 'rolling') - 0.1, dur: 0.6, ease: E });
  const r0 = voice.on(7, 'fresh');
  const rDur = (voice.on(7, 'fifty') - 0.3 - r0) / 7;
  for (let k = 0; k < 7; k++) tl.tween(genR, k + 1, { at: r0 + k * rDur, dur: rDur * 0.8, ease: M });
  tl.tween(cutoff, 1, { at: voice.on(7, 'after'), dur: 0.5, ease: E });
  tl.tween(lbl58, 1, { at: voice.on(7, 'fifty') - 0.1, dur: 0.5, ease: E });
  tl.tween(gapBr, 1, { at: voice.on(7, 'gap'), dur: 0.9, ease: ease.draw });
  tl.tween(split, 1, { at: voice.on(7, 'almost'), dur: 0.7, ease: M });

  // L8 — SWE-bench-Live: fresh issues past every cutoff; the durable core is the scoring rule
  tl.tween(simOut, 1, { at: voice.at(8), dur: 0.6, ease: E });
  tl.tween(oldBack, 1, { at: voice.at(8) + 0.2, dur: 1.0, ease: M });
  tl.tween(flow, 1, { at: voice.on(8, 'live'), dur: voice.duration - voice.on(8, 'live'), ease: ease.linear });
  tl.tween(live, 1, { at: voice.on(8, 'live'), dur: 0.5, ease: E });
  tl.tween(liveTag, 1, { at: voice.on(8, 'rolling'), dur: 0.5, ease: E });
  tl.tween(month, 15, { at: voice.on(8, 'rolling'), dur: 12.0, ease: ease.linear });
  tl.tween(oldOff, 1, { at: voice.on(8, 'which') - 0.1, dur: 1.4, ease: M });
  tl.tween(tick, 1, { at: voice.on(8, 'scoring'), dur: 0.8, ease: ease.pop });
  tl.tween(survive, 1, { at: voice.on(8, 'audit'), dur: 0.8, ease: E });

  return {
    tl, life, big, bigPatch, opinion, run, pass, fail, bigShrink, wallIn, n2294, oct, sliver, head, climb, l1Out, lens,
    who, eyes, sample, n1699, brutal, amber, amberNote, redF, drain, verName, n500, l3Out, toLeft, fill, l49, l809,
    pull, flawed, stamp, l4Out, words, collapse, simTag, poolLbl, chart, gridLeft, truth, genF, memoLbl, lbl95, lbl60, roll,
    genR, cutoff, lbl58, gapBr, split, simOut, oldBack, oldOff, flow, live, liveTag, month, tick, survive,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// The wall, on a canvas: every card's place and colour from the sampled channels.
// ---------------------------------------------------------------------------
type Box = { x: number; y: number; w: number; h: number };
const wallBox = (i: number): Box => ({
  x: WALL.x0 + (i % WALL.cols) * WALL.cw,
  y: WALL.y0 + Math.floor(i / WALL.cols) * WALL.ch,
  w: WALL.w,
  h: WALL.h,
});
const sampBox = (r: number): Box => ({ x: SAMP.x0 + (r % SAMP.cols) * SAMP.cw, y: SAMP.y0 + Math.floor(r / SAMP.cols) * SAMP.ch, w: SAMP.w, h: SAMP.h });
const verBox = (cr: number, x0: number): Box => ({ x: x0 + (cr % VER.cols) * VER.cw, y: VER.y0 + Math.floor(cr / VER.cols) * VER.ch, w: VER.w, h: VER.h });
const oldBox = (cr: number): Box => ({ x: OLD.x0 + (cr % VER.cols) * OLD.cw, y: OLD.y0 + Math.floor(cr / VER.cols) * OLD.ch, w: OLD.w, h: OLD.h });
const mixBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

function drawWall(ctx: CanvasRenderingContext2D, st: SceneState) {
  const g = <T,>(c: ChannelRef<T>): T => st.get(c);
  const sc = scene;
  const wallIn = g(sc.wallIn);
  if (wallIn <= 0) return;
  const life = g(sc.life);
  const sliver = g(sc.sliver) * (1 - g(sc.l1Out));
  const sample = smooth(g(sc.sample));
  const brutal = g(sc.brutal);
  const amber = g(sc.amber);
  const redF = g(sc.redF);
  const drain = g(sc.drain);
  const toLeft = smooth(g(sc.toLeft));
  const fill = g(sc.fill);
  const l4Out = g(sc.l4Out);
  const collapse = g(sc.collapse);
  const oldBack = smooth(g(sc.oldBack));
  const oldOff = smooth(g(sc.oldOff));
  const bigShrink = g(sc.bigShrink);
  const verX = lerp(VER.x0, VER_LEFT, toLeft);
  const fillOn = 1 - l4Out;
  const climb = g(sc.climb);

  for (let i = 0; i < N; i++) {
    if (i === SLOT && bigShrink < 1) continue;
    const col = i % WALL.cols;
    const appear = smooth(stag(wallIn, col, WALL.cols, 14));
    if (appear <= 0) continue;
    const kr = KEPT_RANK[i];
    const kept = kr >= 0;
    let alpha = appear;
    let b = wallBox(i);
    // the sample of 1,699: the rest leave
    if (sample > 0) {
      if (!kept) {
        alpha *= 1 - sample;
        b = { ...b, y: b.y + sample * 30 };
        if (alpha <= 0.01) continue;
      } else b = mixBox(b, sampBox(kr), sample);
    }
    const cat = kept ? CAT_BY_RANK[kr] : 0;
    const cr = CLEAN_RANK[i];
    // the audit's flags
    let color = '#5d6f8c';
    const ripple = 0.08 * Math.sin(life * 260 + col * 0.35 + Math.floor(i / WALL.cols) * 0.5);
    let light = 0.85 + ripple;
    if (sliver > 0 && colMajor(i) < SLIVER) color = mixHex('#5d6f8c', '#4ade80', sliver);
    if (sliver > 0 && climb > 0 && colMajor(i) >= SLIVER && colMajor(i) < SLIVER + 31 * 3) {
      // the field starts climbing: the edge of the lit sliver shimmers upward, no new cards are counted
      const yy = (colMajor(i) - SLIVER) % 31;
      const wave = bump(clamp(climb * 3 - (30 - yy) / 31));
      light += 0.25 * wave * (1 - Math.floor((colMajor(i) - SLIVER) / 31) * 0.3);
    }
    if (brutal > 0 && kept) {
      const front = brutal * 1.3 - (b.x - SAMP.x0) / 770;
      if (front > 0) color = mixHex(color, '#7f1d1d', clamp(front * 3) * 0.6);
    }
    let split = false;
    if (kept && (amber > 0 || redF > 0)) {
      const posU = (kr % SAMP.cols) / SAMP.cols;
      const aOn = (cat === 1 || cat === 2) && amber * 1.25 - posU > 0;
      const rOn = (cat === 2 || cat === 3) && redF * 1.25 - posU > 0;
      if (aOn && rOn) split = true;
      else if (aOn) color = AMBER;
      else if (rOn) color = RED;
      else color = '#5d6f8c';
    }
    // the drain: flagged cards fall away, the 500 clean ones gather
    if (drain > 0 && kept) {
      if (cat !== 0) {
        const d = clamp(drain * 1.6);
        b = { ...b, y: b.y + d * d * 260 };
        alpha *= 1 - d;
        if (alpha <= 0.01) continue;
      } else {
        const u = smooth(clamp((drain - 0.25) / 0.75));
        b = mixBox(b, verBox(cr, verX), u);
        color = mixHex('#5d6f8c', '#7083a3', u);
      }
    }
    if (drain >= 1 && cr >= 0) {
      b = verBox(cr, verX);
      // the gauge
      const fr = fillRankOf(cr);
      const lit = clamp(fill - fr);
      if (lit > 0 && fillOn > 0) {
        color = mixHex('#64748b', '#4ade80', fillOn);
        if (lit < 1) {
          // the half card at 80.9%
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#64748b';
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.fillStyle = color;
          ctx.fillRect(b.x, b.y + b.h * (1 - lit), b.w, b.h * lit);
          continue;
        }
      }
      if (collapse > 0) {
        const j = cr % N_POOL;
        const target = fixedXY(j, 0);
        const u = smooth(clamp(collapse * 1.4 - (cr / 500) * 0.4));
        b = mixBox(b, { x: target.x - 3, y: target.y - 3, w: 6, h: 6 }, u);
        alpha *= 1 - smooth(clamp((collapse - 0.55) / 0.45));
        if (oldBack > 0) {
          alpha = oldBack * (1 - oldOff);
          b = oldBox(cr);
          b = { ...b, x: b.x - oldOff * 420 };
          color = '#64748b';
        }
        if (alpha <= 0.01) continue;
      }
    } else if (cr < 0 && drain >= 1) continue;
    light = clamp(light, 0, 1.2);
    ctx.globalAlpha = clamp(alpha * light);
    if (split) {
      ctx.fillStyle = AMBER;
      ctx.fillRect(b.x, b.y, b.w / 2, b.h);
      ctx.fillStyle = RED;
      ctx.fillRect(b.x + b.w / 2, b.y, b.w / 2, b.h);
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
  }
  // the 138 audited (copies of the cards at the top of the gauge)
  const pull = g(sc.pull) * (1 - l4Out);
  if (pull > 0.01) {
    const fl = g(sc.flawed);
    for (let k = 0; k < 138; k++) {
      // the source: the k-th card from the top of the gauge
      const fr = PULLED_FROM + k;
      const row = 19 - Math.floor(fr / VER.cols);
      const cr = row * VER.cols + (fr % VER.cols);
      const src = verBox(cr, verX);
      const dst: Box = { x: PULL.x0 + (k % PULL.cols) * PULL.cw, y: PULL.y0 + Math.floor(k / PULL.cols) * PULL.ch, w: 15, h: 11 };
      const u = smooth(stag(pull, k, 138, 40));
      if (u <= 0) continue;
      const b = mixBox(src, dst, u);
      const isFlawed = FLAWED.has(k) && fl * 1.2 - (k % PULL.cols) / PULL.cols > 0;
      ctx.globalAlpha = u * (1 - l4Out);
      ctx.fillStyle = isFlawed ? RED : '#94a3b8';
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const sc = scene;
  const life = g(sc.life);
  const out: JSX.Element[] = [];

  // --- the wall: a panel behind it (SVG), the cards on a canvas ------------------------------------------------
  {
    const wallIn = g(sc.wallIn);
    const samp = smooth(g(sc.sample));
    const dr = smooth(span(g(sc.drain), 0.25, 1));
    const tl2 = smooth(g(sc.toLeft));
    const col = smooth(clamp(g(sc.collapse) * 1.6));
    const vx = lerp(VER.x0, VER_LEFT, tl2);
    const A = { x0: WALL.x0, y0: WALL.y0, x1: WALL.x0 + WALL.cols * WALL.cw, y1: WALL.y0 + 31 * WALL.ch };
    const B = { x0: SAMP.x0, y0: SAMP.y0, x1: SAMP.x0 + SAMP.cols * SAMP.cw, y1: SAMP.y0 + 30 * SAMP.ch };
    const C = { x0: vx, y0: VER.y0, x1: vx + VER.cols * VER.cw, y1: VER.y0 + 20 * VER.ch };
    const gl = smooth(g(sc.gridLeft));
    const D = {
      x0: lerp(BIGD.x0, DOTS.x0, gl) - 6,
      y0: lerp(BIGD.y0, DOTS.yF, gl) - 6,
      x1: lerp(BIGD.x0 + 19 * BIGD.cw, DOTS.x0 + 19 * DOTS.cw, gl) + 6,
      y1: lerp(BIGD.y0 + 7 * BIGD.cw, DOTS.yF + 7 * DOTS.cw, gl) + 6,
    };
    const mix = (P: typeof A, Q: typeof A, u: number) => ({ x0: lerp(P.x0, Q.x0, u), y0: lerp(P.y0, Q.y0, u), x1: lerp(P.x1, Q.x1, u), y1: lerp(P.y1, Q.y1, u) });
    const R = mix(mix(mix(A, B, samp), C, dr), D, col);
    const o = smooth(span(wallIn, 0, 0.6)) * (1 - g(sc.simOut)) * (1 - g(sc.oldBack));
    if (o > 0.01) {
      out.push(
        <rect key="panel" x={R.x0 - 14} y={R.y0 - 12} width={R.x1 - R.x0 + 26} height={R.y1 - R.y0 + 22} rx={14} fill="#1e293b" fillOpacity={0.55} stroke="#64748b" strokeOpacity={0.6} strokeWidth={2} opacity={o} />,
      );
    }
  }
  out.push(<CanvasLayer key="wall" state={s} draw={drawWall} />);

  // --- the big card (L0) --------------------------------------------------------------------------------------
  const bigU = g(sc.big);
  const shrink = smooth(g(sc.bigShrink));
  if (bigU > 0.01 && shrink < 0.999) {
    const slot = wallBox(SLOT);
    const x0 = lerp(330, slot.x, shrink);
    const y0 = lerp(176, slot.y, shrink);
    const w = lerp(620, slot.w, shrink);
    const h = lerp(310, slot.h, shrink);
    const k = w / 620;
    const patch = g(sc.bigPatch);
    const run = g(sc.run);
    const pass = g(sc.pass);
    const fail = g(sc.fail);
    const inner = 1 - span(shrink, 0, 0.3);
    const tx = x0 + 470 * k;
    const ty = y0 + 160 * k;
    out.push(
      <g key="big" opacity={bigU}>
        <rect x={x0} y={y0} width={w} height={h} rx={18 * k} fill={`url(#${ID}-card)`} stroke={mixHex('#94a3b8', pass > 0.5 ? GREEN_LIT : fail > 0.5 ? RED_LIT : '#94a3b8', Math.max(pass, fail))} strokeWidth={3} />
        <g opacity={inner}>
          <Txt x={x0 + 34} y={y0 + 50} size={30} color={INK} anchor="start" weight={800}>
            issue
          </Txt>
          {[0.78, 0.6, 0.7].map((L, i) => (
            <rect key={i} x={x0 + 34} y={y0 + 74 + i * 22} width={340 * L} height={9} rx={4} fill={GREY} opacity={0.6} />
          ))}
          <Txt x={x0 + 34} y={y0 + 182} size={30} color={INK} anchor="start" weight={800} opacity={span(patch, 0, 0.3)}>
            patch
          </Txt>
          {[0.5, 0.72, 0.4, 0.62].map((L, i) => {
            const u = clamp(patch * 4 - i);
            return <rect key={`p${i}`} x={x0 + 34} y={y0 + 204 + i * 20} width={340 * L * u} height={9} rx={4} fill={i % 2 ? RED_LIT : GREEN_LIT} opacity={0.85} />;
          })}
          {/* the repository's own tests */}
          <circle cx={tx} cy={ty} r={62} fill="#0b1220" stroke={pass > 0.5 ? GREEN_LIT : fail > 0.5 ? RED_LIT : '#94a3b8'} strokeWidth={4} />
          {run > 0.01 && run < 0.999 && pass < 0.01 && fail < 0.01 && (
            <path d={`M${tx},${ty - 46} A46,46 0 0 1 ${tx + 46 * Math.sin(1.6)},${ty - 46 * Math.cos(1.6)}`} fill="none" stroke={B_COL} strokeWidth={6} strokeLinecap="round" transform={`rotate(${run * 720} ${tx} ${ty})`} />
          )}
          <TickMark x={tx} y={ty} s={1.3} draw={pass} opacity={pass} />
          <CrossMark x={tx} y={ty} s={1.4} width={8} opacity={fail} />
          <Txt x={tx} y={ty + 100} size={26} color={INK} weight={700} opacity={span(run, 0, 0.2) || clamp(pass + fail)}>
            the repo&apos;s own tests
          </Txt>
          <Txt x={tx} y={ty + 132} size={26} color={DIM} weight={600} opacity={clamp((pass + fail) * 2)}>
            pass or fail
          </Txt>
        </g>
      </g>,
    );
  }
  out.push(
    <Txt key="opin" x={640} y={150} size={36} color={INK} weight={800} opacity={g(sc.opinion)}>
      not an opinion
    </Txt>,
  );


  // --- L0/L1 labels ----------------------------------------------------------------------------------------------
  out.push(
    <Txt key="n2294" x={1139} y={168} size={40} color={INK} anchor="end" weight={800} opacity={g(sc.n2294)}>
      2,294 tasks
    </Txt>,
  );
  const l1Out = g(sc.l1Out);
  const sliver = g(sc.sliver);
  {
    const shrinkNum = smooth(l1Out);
    out.push(
      <Txt key="oct" x={140} y={110} size={30} color={DIM} anchor="start" weight={700} opacity={g(sc.oct) * (1 - shrinkNum)}>
        October 2023
      </Txt>,
      <Txt key="p196" x={140} y={lerp(170, 166, shrinkNum)} size={lerp(72, 40, shrinkNum)} color="#4ade80" anchor="start" weight={800} opacity={sliver * (1 - g(sc.l3Out) * 0) * (1 - span(g(sc.amber), 0, 0.2))}>
        1.96%
      </Txt>,
      <Txt key="cl2" x={lerp(360, 262, shrinkNum)} y={166} size={lerp(32, 24, shrinkNum)} color={INK} anchor="start" weight={700} opacity={sliver * (1 - span(g(sc.amber), 0, 0.2))}>
        Claude 2
      </Txt>,
    );
    const hd = g(sc.head) * (1 - l1Out);
    if (hd > 0.01) {
      const x0 = WALL.x0 + 2 * WALL.cw + 4;
      const x1 = WALL.x0 + WALL.cols * WALL.cw;
      out.push(
        <g key="head">
          <Bracket x1={x0} y1={WALL.y0 - 8} x2={lerp(x0, x1, hd)} y2={WALL.y0 - 8} color={INK} width={3} side={-1} foot={10} opacity={hd} />
          <Txt x={(x0 + x1) / 2 + 40} y={WALL.y0 - 22} size={34} color={INK} weight={800} opacity={span(hd, 0.5, 1)}>
            headroom
          </Txt>
          {g(sc.climb) > 0.01 && (
            <path d={`M${x0 + 10},${WALL.y0 + 40} l18,-24 l18,24`} fill="none" stroke="#4ade80" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={bump(g(sc.climb)) * hd} transform={`translate(0 ${-g(sc.climb) * 20})`} />
          )}
        </g>,
      );
    }
  }

  // --- L2: the review --------------------------------------------------------------------------------------------
  const lens = g(sc.lens);
  if (lens > 0.01 && lens < 0.999) {
    out.push(<Magnifier key="lens" x={lerp(120, 1160, lens)} y={330 + Math.sin(lens * Math.PI * 2) * 60} s={2.2} color={INK} opacity={bump(lens) * 1.5 > 1 ? 1 : bump(lens) * 1.5} />);
  }
  out.push(
    <Txt key="who" x={640} y={112} size={30} color={INK} weight={700} opacity={g(sc.who)}>
      2024: OpenAI + the original authors
    </Txt>,
  );
  {
    const e = g(sc.eyes);
    if (e > 0.01) {
      out.push(
        <g key="eyes">
          {[0, 1, 2].map((k) => {
            const u = smooth(stag(e, k, 3, 1));
            const cx = 420 + k * 50;
            const cy = 158;
            const blink = 1 - 0.85 * bump(clamp((life * 145 + k * 0.3) % 1 * 8 - 7));
            return (
              <g key={k} opacity={u}>
                <path d={`M${cx - 20},${cy} Q${cx},${cy - 16 * blink} ${cx + 20},${cy} Q${cx},${cy + 16 * blink} ${cx - 20},${cy} Z`} fill="none" stroke={INK} strokeWidth={3} />
                <circle cx={cx} cy={cy} r={6 * blink} fill={INK} />
              </g>
            );
          })}
          <Txt x={560} y={168} size={30} color={INK} anchor="start" weight={700} opacity={span(e, 0.6, 1)}>
            3 annotators each
          </Txt>
        </g>,
      );
    }
  }
  out.push(
    <Txt key="n1699" x={1139} y={168} size={40} color={INK} anchor="end" weight={800} opacity={g(sc.n1699) * (1 - g(sc.l3Out))}>
      1,699 re-read
    </Txt>,
  );

  // --- L3: the flags; Verified ----------------------------------------------------------------------------------
  const amber = g(sc.amber);
  const redF = g(sc.redF);
  const l3Out = g(sc.l3Out);
  const drain = g(sc.drain);
  {
    const aNum = Math.min(38.3, (FLAG_AMBER / 1699) * 100 * clamp(amber * 1.25));
    const rNum = Math.min(61.1, (FLAG_RED / 1699) * 100 * clamp(redF * 1.25));
    const o = 1 - span(drain, 0.6, 1);
    out.push(
      <g key="flagA" opacity={clamp(amber * 4) * o}>
        <Txt x={148} y={300} size={60} color={AMBER} weight={800}>
          {`${aNum.toFixed(1)}%`}
        </Txt>
        <Txt x={148} y={338} size={28} color={AMBER} weight={700}>
          underspecified
        </Txt>
        <Txt x={148} y={374} size={22} color={INK} weight={500} opacity={g(sc.amberNote)}>
          can&apos;t tell the fix
        </Txt>
        <Txt x={148} y={400} size={22} color={INK} weight={500} opacity={g(sc.amberNote)}>
          from the issue
        </Txt>
      </g>,
      <g key="flagR" opacity={clamp(redF * 4) * o}>
        <Txt x={1134} y={300} size={60} color={RED_LIT} weight={800}>
          {`${rNum.toFixed(1)}%`}
        </Txt>
        <Txt x={1134} y={338} size={28} color={RED_LIT} weight={700}>
          unfair tests
        </Txt>
        <Txt x={1134} y={374} size={22} color={INK} weight={500} opacity={span(redF, 0.5, 1)}>
          reject valid
        </Txt>
        <Txt x={1134} y={400} size={22} color={INK} weight={500} opacity={span(redF, 0.5, 1)}>
          patches
        </Txt>
      </g>,
    );
  }
  const toLeft = smooth(g(sc.toLeft));
  const verX = lerp(VER.x0, VER_LEFT, toLeft);
  const l4Out = g(sc.l4Out);
  const collapse = g(sc.collapse);
  const verFrame = span(drain, 0.7, 1) * (1 - smooth(clamp(collapse * 2)));
  if (verFrame > 0.01) {
    const w = VER.cols * VER.cw + 10;
    const h = 20 * VER.ch + 10;
    out.push(
      <g key="verF" opacity={verFrame}>
        <rect x={verX - 9} y={VER.y0 - 9} width={w} height={h} rx={12} fill="none" stroke={GREEN_LIT} strokeWidth={3} />
        <Txt x={verX + w / 2 - 9} y={VER.y0 - 24} size={34} color={GREEN_LIT} weight={800} opacity={g(sc.verName)}>
          SWE-bench Verified
        </Txt>
      </g>,
    );
  }
  out.push(
    <g key="n500" opacity={g(sc.n500)}>
      <Txt x={VER.x0 + VER.cols * VER.cw + 36} y={350} size={84} color={INK} anchor="start" weight={800}>
        500
      </Txt>
      <Txt x={VER.x0 + VER.cols * VER.cw + 40} y={390} size={26} color={DIM} anchor="start" weight={600}>
        human-checked tasks
      </Txt>
    </g>,
  );

  // --- L4: the gauge; the 138; the stamp -------------------------------------------------------------------------
  {
    const gx = verX + VER.cols * VER.cw + 12;
    const yAt = (cards: number): number => VER.y0 + 20 * VER.ch - (cards / 500) * 20 * VER.ch;
    const o49 = g(sc.l49) * (1 - l4Out);
    const o80 = g(sc.l809) * (1 - l4Out);
    if (o49 > 0.01) {
      out.push(
        <g key="l49" opacity={o49}>
          <line x1={verX - 6} x2={gx + 4} y1={yAt(245)} y2={yAt(245)} stroke="#4ade80" strokeWidth={2} strokeDasharray="5 5" />
          <Txt x={gx + 14} y={yAt(245) + 12} size={38} color="#4ade80" anchor="start" weight={800}>
            49.0%
          </Txt>
          <Txt x={gx + 16} y={yAt(245) + 42} size={22} color={DIM} anchor="start" weight={600}>
            late 2024
          </Txt>
        </g>,
      );
    }
    if (o80 > 0.01) {
      out.push(
        <g key="l80" opacity={o80}>
          <line x1={verX - 6} x2={gx + 4} y1={yAt(404.5)} y2={yAt(404.5)} stroke={INK} strokeWidth={2.5} strokeDasharray="7 5" />
          <Txt x={gx + 14} y={yAt(404.5) + 12} size={38} color={INK} anchor="start" weight={800}>
            80.9%
          </Txt>
          <Txt x={gx + 16} y={yAt(404.5) + 42} size={22} color={DIM} anchor="start" weight={600}>
            early 2026
          </Txt>
        </g>,
      );
    }
    const pull = g(sc.pull) * (1 - l4Out);
    if (pull > 0.01) {
      const cx = PULL.x0 + (PULL.cols * PULL.cw) / 2;
      out.push(
        <Txt key="p138" x={cx} y={PULL.y0 - 18} size={32} color={INK} weight={800} opacity={span(pull, 0.6, 1)}>
          138 audited
        </Txt>,
      );
      const fl = g(sc.flawed);
      out.push(
        <g key="flw" opacity={clamp(fl * 3) * (1 - l4Out)}>
          <Txt x={cx} y={PULL.y0 + 10 * PULL.ch + 34} size={30} color={RED_LIT} weight={800}>
            at least 59.4%
          </Txt>
          <Txt x={cx} y={PULL.y0 + 10 * PULL.ch + 64} size={24} color={RED_LIT} weight={700}>
            flawed tests
          </Txt>
        </g>,
      );
    }
    const st = g(sc.stamp) * (1 - l4Out);
    if (st > 0.01) {
      const cx = verX + (VER.cols * VER.cw) / 2;
      const cy = VER.y0 + 10 * VER.ch;
      const k = lerp(1.4, 1, smooth(st));
      out.push(
        <g key="stamp" opacity={st} transform={`translate(${cx} ${cy}) rotate(-10) scale(${k})`}>
          <rect x={-200} y={-36} width={400} height={66} rx={10} fill="#1a0b0d" fillOpacity={0.85} stroke={RED_LIT} strokeWidth={5} />
          <Txt x={0} y={12} size={38} color={RED_LIT} weight={900}>
            no longer reported
          </Txt>
        </g>,
      );
    }
  }

  // --- L5: frozen, public, older; collapse to the simulation -----------------------------------------------------
  {
    const wOut = 1 - span(collapse, 0, 0.3);
    const labels = ['frozen', 'public', 'older than the models'];
    labels.forEach((t, k) => {
      const o = g(sc.words[k]) * wOut;
      if (o <= 0.01) return;
      out.push(
        <Txt key={`w${k}`} x={VER_LEFT + VER.cols * VER.cw + 40} y={268 + k * 62} size={42} color={INK} anchor="start" weight={800} opacity={o}>
          {t}
        </Txt>,
      );
    });
  }
  const simOut = g(sc.simOut);
  const simIn = 1 - simOut;
  out.push(
    <Tag key="simTag" x={DOTS.x0 - 6} y={112} anchor="start" color={GREY} opacity={g(sc.simTag) * simIn}>
      simulation: made-up numbers
    </Tag>,
  );
  const genF = g(sc.genF);
  const genR = g(sc.genR);
  const roll = g(sc.roll);
  // the fixed pool of 160
  const dotsIn = span(collapse, 0.45, 1) * simIn;
  if (dotsIn > 0.01) {
    const gI = Math.round(genF);
    const memo = memoOf(gI);
    const skill = skillOf(gI);
    const running = genF > 0.01;
    const dots: JSX.Element[] = [];
    for (let j = 0; j < N_POOL; j++) {
      const p = fixedXY(j, smooth(g(sc.gridLeft)));
      const u = smooth(stag(dotsIn, j, N_POOL, 40));
      if (u <= 0) continue;
      const isMemo = j < memo;
      const right = !isMemo && FIXED[j] < skill;
      dots.push(<QDot key={j} id={ID} x={p.x} y={p.y} r={lerp(9, 5, smooth(g(sc.gridLeft)))} leak={isMemo ? 1 : 0} opacity={u * (isMemo ? 1 : running ? (right ? 1 : 0.28) : 0.9)} />);
    }
    out.push(<g key="fixedDots">{dots}</g>);
    out.push(
      <Txt key="poolL" x={lerp(BIGD.x0, DOTS.x0, smooth(g(sc.gridLeft))) - 6} y={lerp(BIGD.y0, DOTS.yF, smooth(g(sc.gridLeft))) - 26} size={lerp(34, 28, smooth(g(sc.gridLeft)))} color={INK} anchor="start" weight={700} opacity={g(sc.poolLbl) * simIn}>
        fixed pool: 160 questions
      </Txt>,
      <Txt key="memoL" x={DOTS.x0 - 6} y={DOTS.yF + 8 * DOTS.cw + 20} size={24} color={RED_LIT} anchor="start" weight={700} opacity={g(sc.memoLbl) * simIn * (1 - roll)}>
        red = memorized, always right
      </Txt>,
      <Txt key="count7" x={DOTS.x0 - 6} y={DOTS.yF + 8 * DOTS.cw + 56} size={24} color={INK} anchor="start" weight={700} opacity={g(sc.lbl95) * simIn * (1 - roll)}>
        <tspan x={DOTS.x0 - 6}>{`${memoOf(7)} memorized + ${Math.round((FIX7 * N_POOL) / 100) - memoOf(7)} solved`}</tspan>
        <tspan x={DOTS.x0 - 6} dy={30}>
          {`= ${Math.round((FIX7 * N_POOL) / 100)} of ${N_POOL} = ${FIX7.toFixed(1)}%`}
        </tspan>
      </Txt>,
    );
    if (genF > 0.01 && genF < 6.99) {
      out.push(
        <Txt key="leakR" x={DOTS.x0 - 6} y={DOTS.yF + 8 * DOTS.cw + 20} size={24} color={RED_LIT} anchor="start" weight={700} opacity={(1 - g(sc.memoLbl)) * simIn}>
          12% more leak each generation
        </Txt>,
      );
    }
  }
  // the rolling pool: fresh questions each generation
  if (roll > 0.01 && simIn > 0.01) {
    const gI = Math.floor(genR);
    const f = genR - gI;
    const dots: JSX.Element[] = [];
    for (let j = 0; j < N_POOL; j++) {
      const p = dotXY(j, DOTS.yR);
      // the old batch slides out to the left, the new one in from the right
      const slide = f > 0.001 ? smooth(f) : 0;
      const lit = ROLL_LIT[Math.min(gI + (slide > 0.5 ? 1 : 0), GENS - 1)][j];
      const dx = slide > 0 ? (slide < 0.5 ? -slide * 2 * 40 : (1 - slide) * 2 * 40) : 0;
      const op = slide > 0 ? Math.abs(1 - slide * 2) : 1;
      dots.push(<circle key={j} cx={p.x + dx} cy={p.y} r={5} fill={lit && genR > 0.01 ? B_COL : '#1e3a5f'} stroke={B_COL} strokeWidth={1.2} opacity={roll * op * simIn} />);
    }
    out.push(<g key="rollDots">{dots}</g>);
    out.push(
      <Txt key="rollL" x={DOTS.x0 - 6} y={DOTS.yR - 20} size={28} color={B_COL} anchor="start" weight={700} opacity={roll * simIn}>
        rolling pool: fresh
      </Txt>,
      <Txt key="cut" x={DOTS.x0 - 6} y={DOTS.yR + 8 * DOTS.cw + 20} size={24} color={DIM} anchor="start" weight={600} opacity={g(sc.cutoff) * simIn}>
        written after the training cutoff
      </Txt>,
    );
  }
  // the chart
  const chartU = g(sc.chart) * simIn;
  if (chartU > 0.01) {
    const truth = g(sc.truth);
    const tEnd = 7 * truth;
    out.push(
      <g key="chart" opacity={chartU}>
        <line x1={CH.x0} x2={CH.x0} y1={CH.y0} y2={CH.y1} stroke={DIM} strokeWidth={2} />
        <line x1={CH.x0} x2={CH.x1 + 10} y1={CH.y0} y2={CH.y0} stroke={DIM} strokeWidth={2} />
        {[0, 100].map((t) => (
          <Txt key={t} x={CH.x0 - 12} y={sY(t) + 8} size={22} color={DIM} anchor="end" weight={500}>
            {`${t}%`}
          </Txt>
        ))}
        {genF > 0.01 && (
          <path d={`M${gX(Math.max(genF, genR))},${CH.y0 + 4} l-8,14 h16 Z`} fill={INK} />
        )}
        <Txt x={CH.x1 + 10} y={CH.y0 - 14} size={24} color={DIM} anchor="end" weight={600}>
          generation
        </Txt>
        {/* true skill */}
        <line x1={gX(0)} y1={sY(25)} x2={gX(tEnd)} y2={sY(25 + 5 * tEnd)} stroke={GREY} strokeWidth={4} strokeDasharray="9 8" />
        <Txt x={gX(0) + 12} y={sY(25) + 32} size={26} color={GREY} anchor="start" weight={700} opacity={span(truth, 0.1, 0.3) * (1 - roll)}>
          25%
        </Txt>
        <Txt x={gX(3.2)} y={sY(42) + 58} size={28} color={GREY} anchor="middle" weight={700} opacity={span(truth, 0, 0.12)}>
          true skill
        </Txt>
      </g>,
      <Txt key="t60" x={CH.x1 + 12} y={sY(60) + 2} size={30} color={GREY} anchor="start" weight={800} opacity={span(g(sc.truth), 0.85, 1) * simIn}>
        60%
      </Txt>,
    );
    // the fixed pool's score
    if (genF > 0.001) {
      const d = lineAt(FIXED_SCORES, genF);
      out.push(
        <g key="fixL" opacity={simIn}>
          <path d={d} fill="none" stroke={RED} strokeOpacity={0.2} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={gX(genF)} cy={sY(lerp(FIXED_SCORES[Math.floor(genF)], FIXED_SCORES[Math.min(7, Math.floor(genF) + 1)], genF - Math.floor(genF)))} r={8} fill={RED} />
        </g>,
      );
      out.push(
        <Txt key="f95" x={CH.x1 + 12} y={sY(FIX7) + 12} size={36} color={RED_LIT} anchor="start" weight={800} opacity={g(sc.lbl95) * simIn}>
          {`${FIX7.toFixed(1)}%`}
        </Txt>,
        <Txt key="f95n" x={gX(5.2)} y={sY(84) - 22} size={26} color={RED_LIT} anchor="end" weight={700} opacity={span(genF, 0.3, 0.8) * simIn}>
          fixed pool
        </Txt>,
      );
    }
    if (genR > 0.001) {
      const d = lineAt(ROLL_SCORES, genR);
      out.push(
        <g key="rolL" opacity={simIn}>
          <path d={d} fill="none" stroke={B_COL} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={gX(genR)} cy={sY(lerp(ROLL_SCORES[Math.floor(genR)], ROLL_SCORES[Math.min(7, Math.floor(genR) + 1)], genR - Math.floor(genR)))} r={8} fill={B_COL} />
        </g>,
      );
      out.push(
        <Txt key="r58" x={CH.x1 + 12} y={sY(ROLL7) + 36} size={36} color={B_COL} anchor="start" weight={800} opacity={g(sc.lbl58) * simIn}>
          {`${ROLL7.toFixed(1)}%`}
        </Txt>,
      );
    }
    void g(sc.lbl60);
    const gb = g(sc.gapBr) * simIn;
    if (gb > 0.01) {
      const bx = CH.x1 + 136;
      const yTop = sY(FIX7);
      const yBot = sY(ROLL7);
      const sp = smooth(g(sc.split));
      out.push(
        <g key="gap">
          {sp > 0.01 && (
            <g opacity={sp}>
              <rect x={bx - 7} y={yTop} width={14} height={sY(60) - yTop} rx={4} fill={RED} opacity={0.85} />
              <rect x={bx - 7} y={sY(60)} width={14} height={yBot - sY(60)} rx={3} fill={GREY} opacity={0.9} />
            </g>
          )}
          <Bracket x1={bx} y1={yTop} x2={bx} y2={lerp(yTop, yBot, gb)} color={INK} width={3.5} side={-1} foot={10} />
          <Txt x={bx + 18} y={(yTop + yBot) / 2 + 6} size={44} color={INK} anchor="start" weight={800} opacity={span(gb, 0.5, 1)}>
            ≈ 37
          </Txt>
          <Txt x={bx + 20} y={(yTop + yBot) / 2 + 36} size={24} color={DIM} anchor="start" weight={600} opacity={span(gb, 0.5, 1)}>
            points
          </Txt>
          <Txt x={760} y={150} size={34} color={INK} weight={800} opacity={span(gb, 0.3, 0.8)}>
            {`${FIX7.toFixed(1)} − ${ROLL7.toFixed(1)} = ${GAP7.toFixed(1)}`}
          </Txt>
          <g opacity={sp}>
            <Txt x={1000} y={112} size={28} color={RED_LIT} anchor="end" weight={800}>
              {`${CONTAM.toFixed(1)} contamination`}
            </Txt>
            <Txt x={1012} y={112} size={28} color={GREY} anchor="start" weight={700}>
              {`+ ${NOISE7.toFixed(1)} noise`}
            </Txt>
          </g>
        </g>,
      );
    }
  }

  // --- L8: SWE-bench-Live; run the tests ------------------------------------------------------------------------
  const flow = g(sc.flow);
  if (flow > 0) {
    const t = flow * (voice.duration - voice.on(8, 'live'));
    const travelled = t * BELT.speed;
    const oldOff = smooth(g(sc.oldOff));
    const leftEdge = lerp(360, 40, oldOff);
    const tickU = g(sc.tick);
    const cards: JSX.Element[] = [];
    const nMax = Math.floor(travelled / BELT.gap) + 1;
    for (let k = Math.max(0, nMax - 16); k < nMax; k++) {
      const x = 1300 - (travelled - k * BELT.gap);
      if (x < leftEdge - BELT.w || x > 1300) continue;
      const fadeL = clamp((x - leftEdge + BELT.w) / 80);
      const fadeR = clamp((1250 - x) / 60);
      const passed = x < 640 - BELT.w / 2;
      const near = bump(clamp(1 - Math.abs(x + BELT.w / 2 - 640) / 60));
      cards.push(
        <g key={k} opacity={fadeL * fadeR}>
          <rect x={x} y={BELT.y - BELT.h / 2} width={BELT.w} height={BELT.h} rx={7} fill={`url(#${ID}-card)`} stroke={passed && tickU > 0.5 ? '#e2e8f0' : '#7c8aa3'} strokeWidth={passed && tickU > 0.5 ? 2.6 : 2} />
          <rect x={x + 8} y={BELT.y - 12} width={36} height={5} rx={2} fill={INK} opacity={0.7} />
          <rect x={x + 8} y={BELT.y} width={48} height={4} rx={2} fill={GREY} opacity={0.5} />
          <rect x={x + 8} y={BELT.y + 10} width={30} height={4} rx={2} fill={GREY} opacity={0.5} />
          {near > 0.01 && tickU > 0.5 && <rect x={x - 4} y={BELT.y - BELT.h / 2 - 4} width={BELT.w + 8} height={BELT.h + 8} rx={10} fill="none" stroke="#ffffff" strokeWidth={3} opacity={near} />}
        </g>,
      );
    }
    out.push(<g key="belt">{cards}</g>);
    out.push(
      <Txt key="live" x={640} y={170} size={42} color={GREEN_LIT} weight={800} opacity={g(sc.live)}>
        SWE-bench-Live
      </Txt>,
      <Tag key="liveTag" x={640} y={222} anchor="middle" color={INK} size={22} opacity={g(sc.liveTag)}>
        1,319 tasks, Jan 2024 to Apr 2025
      </Tag>,
    );
    const mo = g(sc.month);
    if (g(sc.liveTag) > 0.01) {
      out.push(
        <g key="month" opacity={g(sc.liveTag)}>
          <rect x={1046} y={252} width={150} height={40} rx={8} fill="none" stroke={INK} strokeWidth={2} />
          <Txt x={1121} y={281} size={24} color={INK} weight={700}>
            {monthName(Math.floor(mo))}
          </Txt>
          <Txt x={1118} y={404} size={22} color={DIM} weight={600}>
            monthly updates planned
          </Txt>
        </g>,
      );
    }
    if (tickU > 0.01) {
      const sv = g(sc.survive);
      out.push(
        <g key="tick">
          <Glow id={ID} x={640} y={BELT.y} r={150} tone="g" opacity={0.6 + 0.4 * sv + 0.1 * Math.sin(life * 220)} />
          <circle cx={640} cy={BELT.y} r={70 * smooth(clamp(tickU * 1.3))} fill={GREEN} fillOpacity={0.9} stroke={GREEN_LIT} strokeWidth={5} />
          <TickMark x={640} y={BELT.y + 2} s={1.6} width={10} color="#ecfdf5" draw={span(tickU, 0.4, 1)} />
          <Txt x={640} y={BELT.y + 128} size={44} color={GREEN_LIT} weight={800} opacity={span(tickU, 0.5, 1)}>
            run the tests
          </Txt>
          <Txt x={640} y={BELT.y + 170} size={30} color={INK} weight={700} opacity={sv}>
            and audit the tests
          </Txt>
        </g>,
      );
    }
    void GREY_DIM;
  }

  return (
    <g>
      <CastDefs id={ID} />
      {out}
    </g>
  );
}

export const vizScene = () => scene;
