// State-Space Models, chapter 1: six violet glass bars under a white signal — a real six-number linear
// state-space model runs over the 48-step signal, and its fading memory is measured by least squares.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  CACHE,
  CastDefs,
  DIM,
  GATE,
  Gate,
  GlassBar,
  Label,
  NowDot,
  READ,
  READ_LIT,
  SIGNAL,
  STATE,
  STATE_LIT,
  Slab,
  StateCase,
  Tile,
  TROUBLE,
  clamp01,
  lerp,
  linePath,
  mono,
  sampleAt,
  smooth,
  stag,
  stepped,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-ssm-1';

// ── the model, run for real (copied from the book's earlier scene) ─────────
function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const N = 6;
const T = 48;
const rand = mulberry(20260701);
const X: number[] = Array.from(
  { length: T },
  (_, t) => Math.sin(t * 0.35) * 0.8 + Math.sin(t * 0.11 + 1.2) * 0.5 + (t > 28 && t < 34 ? 0.9 : 0),
);
const LAMBDA = Array.from({ length: N }, (_, i) => 0.05 + 0.16 * i);
const A = LAMBDA.map((l) => Math.exp(-l));
const B = Array.from({ length: N }, () => rand() * 0.8 + 0.2);
const H: number[][] = (() => {
  const out: number[][] = [];
  let h = new Array<number>(N).fill(0);
  for (let t = 0; t < T; t++) {
    h = h.map((hi, i) => A[i] * hi + B[i] * X[t]);
    out.push([...h]);
  }
  return out;
})();
const HCOL = Array.from({ length: N }, (_, i) => H.map((r) => r[i]));

function solveSym(G: number[][], b: number[]): number[] {
  const n = b.length;
  const M = G.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (p !== c) [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c];
    for (let k = c; k <= n; k++) M[c][k] /= piv;
    for (let r = 0; r < n; r++)
      if (r !== c && M[r][c] !== 0) {
        const f = M[r][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
  }
  return M.map((r) => r[n]);
}
/** least-squares readout of the six numbers that predicts the input `lag` steps back */
function fitLag(lag: number) {
  const G = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const b = new Array<number>(N).fill(0);
  for (let t = lag; t < T; t++) {
    for (let i = 0; i < N; i++) {
      b[i] += H[t][i] * X[t - lag];
      for (let j = 0; j < N; j++) G[i][j] += H[t][i] * H[t][j];
    }
  }
  for (let i = 0; i < N; i++) G[i][i] += 1e-8;
  const C = solveSym(G, b);
  let se = 0;
  let sy = 0;
  const pred = new Array<number>(T).fill(0);
  for (let t = lag; t < T; t++) {
    pred[t] = C.reduce((acc, c, i) => acc + c * H[t][i], 0);
    se += (pred[t] - X[t - lag]) ** 2;
    sy += X[t - lag] ** 2;
  }
  // before the lag there is nothing to predict: hold the first prediction so morphs stay smooth
  for (let t = 0; t < lag; t++) pred[t] = pred[lag];
  return { err: Math.sqrt(se / sy), pred };
}
const FITS = [fitLag(0), fitLag(4), fitLag(12)]; // 0.022, 0.173, 0.332
const ERR_TEXT = ['2%', '17%', '33%'];
const ERR_NAME = ['now', '4 steps back', '12 steps back'];

// ── geometry ───────────────────────────────────────────────────────────────
type Frame = { x0: number; x1: number; y: number; a: number };
const SIG_TOP: Frame = { x0: 120, x1: 1160, y: 128, a: 50 };
const SIG_WIN: Frame = { x0: 110, x1: 960, y: 128, a: 50 };
const SIG_BIG: Frame = { x0: 110, x1: 800, y: 290, a: 105 };
const sx = (f: Frame, t: number) => f.x0 + ((f.x1 - f.x0) * t) / (T - 1);
const sy = (f: Frame, v: number) => f.y - f.a * v;

// the state case, in its own coordinates: baseline at y = 0, centred on x = 0
const PITCH = 110;
const BAR_W = 74;
const SCALE = 46; // px per unit of state
const CASE = { x: -345, y: -290, w: 690, h: 370 };
const colX = (i: number) => (i - (N - 1) / 2) * PITCH;
type Place = { x: number; y: number; k: number };
const BOX_MAIN: Place = { x: 640, y: 500, k: 1 };
const BOX_SIDE: Place = { x: 780, y: 500, k: 0.8 };
const BOX_NOW: Place = { x: 1104, y: 498, k: 0.34 };
const BOX_LOW: Place = { x: 300, y: 548, k: 0.5 };
const BOX_BET: Place = { x: 930, y: 480, k: 0.72 };

// window plot (lines 4 and 5)
const WIN_BASE = 500;
const WIN_H = 290;
const winX = (k: number) => SIG_WIN.x1 - (k * (SIG_WIN.x1 - SIG_WIN.x0)) / (T - 1);
const winY = (i: number, k: number) => WIN_BASE - WIN_H * Math.exp(-LAMBDA[i] * k);
const WIN_PATHS = Array.from({ length: N }, (_, i) => {
  const pts: [number, number][] = [];
  for (let k = 0; k <= T - 1; k += 0.5) pts.push([winX(k), winY(i, k)]);
  return pts;
});

// stack of slabs (the transformer's copy of every step)
const STACK = { x: 140, w: 150, base: 532, pitch: 5.4, h: 4.4 };
const ERR_X = 880;
const ERR_W = 740; // px per 100% error

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const sig = tl.channel<Frame>('sig', SIG_TOP);
  const sigOp = tl.channel('sigOp', 1);
  const cursor = tl.channel('cursor', 0);
  const ghost = tl.channel('ghost', 0);
  const fade = tl.channel('fade', 0);
  const count = tl.channel('count', 0);
  const box = tl.channel<Place>('box', BOX_MAIN);
  const boxOp = tl.channel('boxOp', 0);
  const boxLit = tl.channel('boxLit', 0);
  const amp = tl.channel('amp', 0);
  const ask = tl.channel('ask', 0);
  const stackP = tl.channel('stackP', 0);
  const stackOp = tl.channel('stackOp', 0);
  const ssLbl = tl.channel('ssLbl', 0);
  const sixLbl = tl.channel('sixLbl', 0);
  const fadeLbl = tl.channel('fadeLbl', 0);
  const stateLbl = tl.channel('stateLbl', 0);
  const rule = tl.channel('rule', 0);
  const ruleGlow = tl.channel('ruleGlow', 0);
  const decay = tl.channel('decay', 0);
  const absorb = tl.channel('absorb', 0);
  const extraOn = tl.channel('extraOn', 0);
  const decLbl = tl.channel('decLbl', 0);
  const outline = tl.channel('outline', 0);
  const pulse = tl.channel('pulse', 0);
  const stepLbl = tl.channel('stepLbl', 0);
  const win = tl.channel('win', 0);
  const winOp = tl.channel('winOp', 0);
  const fast = tl.channel('fast', 0);
  const slow = tl.channel('slow', 0);
  const markOp = tl.channel('markOp', 0);
  const bank = tl.channel('bank', 0);
  const bankLbl = tl.channel('bankLbl', 0);
  const lossy = tl.channel('lossy', 0);
  const speeds = tl.channel('speeds', 0);
  const errLbl = tl.channel('errLbl', 0);
  const pen = tl.channel('pen', 0);
  const penT = tl.channel('penT', 0);
  const lag = tl.channel('lag', 0);
  const rows = tl.channel('rows', 0);
  const onTop = tl.channel('onTop', 0);
  const plotOp = tl.channel('plotOp', 1);
  const bet = tl.channel('bet', 0);
  const grow = tl.channel('grow', 0);
  const trail = tl.channel('trail', 0);
  const betLbl = tl.channel('betLbl', 0);
  const fixedLbl = tl.channel('fixedLbl', 0);
  const imp = tl.channel('imp', 0);
  const feed = tl.channel('feed', 0);
  const side = tl.channel('side', 0);
  const impK = tl.channel('impK', 0);
  const dials = tl.channel('dials', 0);
  const sameLbl = tl.channel('sameLbl', 0);
  const tile = tl.channel('tile', 0);
  const twitch = tl.channel('twitch', 0);
  const nextLbl = tl.channel('nextLbl', 0);

  // 0 — a signal arrives one step at a time; where does it go?
  tl.tween(cursor, T - 1, { at: voice.on(0, 'signal'), dur: voice.after(0, 'eight') - voice.on(0, 'signal'), ease: ease.linear });
  tl.tween(count, 1, { at: voice.on(0, 'signal'), dur: 0.5, ease: ease.enter });
  tl.tween(boxOp, 0.45, { at: 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(boxOp, 1, { at: voice.on(0, 'keep') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(boxLit, 1, { at: voice.on(0, 'keep') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(ask, 1, { at: voice.on(0, 'keep') - 0.1, dur: 0.6, ease: ease.enter });
  tl.set(ghost, 0.28, voice.at(1));

  // 1 — the transformer copies all 48; the state-space model keeps six fading numbers
  tl.tween(ask, 0, { at: voice.on(1, 'transformer'), dur: 0.4, ease: ease.enter });
  tl.tween(box, BOX_SIDE, { at: voice.on(1, 'transformer'), dur: 0.9, ease: ease.move });
  tl.tween(stackOp, 1, { at: voice.on(1, 'transformer'), dur: 0.3, ease: ease.enter });
  tl.tween(stackP, 1, { at: voice.on(1, 'keeps'), dur: 2.0, ease: ease.linear });
  tl.tween(ssLbl, 1, { at: voice.on(1, 'state-space'), dur: 0.5, ease: ease.enter });
  tl.tween(count, 0, { at: voice.on(1, 'state-space') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(amp, 1, { at: voice.on(1, 'six numbers') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(sixLbl, 1, { at: voice.on(1, 'six numbers') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fade, 1, { at: voice.on(1, 'fades'), dur: 1.0, ease: ease.move });
  tl.tween(fadeLbl, 1, { at: voice.on(1, 'fades'), dur: 0.5, ease: ease.enter });
  tl.tween(boxLit, 0, { at: voice.on(1, 'transformer'), dur: 0.8, ease: ease.enter });

  // 2 — the rule: decay, then absorb a share of the new input
  const r0 = voice.at(2);
  tl.tween(stackOp, 0, { at: r0, dur: 0.6, ease: ease.enter });
  tl.tween(fadeLbl, 0, { at: r0, dur: 0.5, ease: ease.enter });
  tl.tween(fade, 0, { at: r0, dur: 0.8, ease: ease.move });
  tl.tween(ssLbl, 0, { at: r0, dur: 0.4, ease: ease.enter });
  tl.tween(sixLbl, 0, { at: r0, dur: 0.4, ease: ease.enter });
  tl.tween(stateLbl, 1, { at: r0 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(box, BOX_MAIN, { at: r0, dur: 1.0, ease: ease.move });
  tl.tween(rule, 1, { at: voice.on(2, 'one line'), dur: 0.6, ease: ease.enter });
  tl.tween(cursor, 3, { at: voice.on(2, 'every step'), dur: 1.0, ease: ease.move });
  tl.tween(decLbl, 1, { at: voice.on(2, 'each'), dur: 0.5, ease: ease.enter });
  tl.set(extraOn, 1, voice.on(2, 'decays') - 0.05);
  tl.tween(decay, 1, { at: voice.on(2, 'decays'), dur: 0.8, ease: ease.move });
  tl.tween(absorb, 1, { at: voice.on(2, 'absorbs'), dur: 1.3, ease: ease.linear });
  tl.tween(cursor, 4, { at: voice.on(2, 'absorbs'), dur: 0.5, ease: ease.move });
  tl.tween(ruleGlow, 1, { at: voice.on(2, 'entire'), dur: 0.4, ease: ease.enter });
  // the step is finished: the trajectory now holds the same values, so hand over without a jump
  tl.set(extraOn, 0, voice.end(2) + 0.2);
  tl.set(decay, 0, voice.end(2) + 0.2);
  tl.set(absorb, 0, voice.end(2) + 0.2);

  // 3 — replay: the six numbers move, and stay six
  const r3 = voice.at(3);
  tl.tween(ruleGlow, 0, { at: r3, dur: 0.5, ease: ease.enter });
  tl.tween(rule, 0, { at: r3, dur: 0.5, ease: ease.enter });
  tl.tween(decLbl, 0, { at: r3, dur: 0.5, ease: ease.enter });
  tl.tween(cursor, 0, { at: r3, dur: 0.6, ease: ease.move });
  tl.tween(stepLbl, 1, { at: voice.on(3, 'six numbers'), dur: 0.5, ease: ease.enter });
  tl.tween(cursor, T - 1, { at: voice.on(3, 'move'), dur: 6.9, ease: ease.linear });
  tl.tween(outline, 1, { at: voice.on(3, 'never'), dur: 0.6, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(3, 'stays'), dur: 1.2, ease: ease.linear });

  // 4 — each number is a decaying window with its own horizon
  const r4 = voice.at(4);
  tl.tween(outline, 0, { at: r4, dur: 0.5, ease: ease.enter });
  tl.tween(stepLbl, 0, { at: r4, dur: 0.5, ease: ease.enter });
  tl.tween(stateLbl, 0, { at: r4, dur: 0.3, ease: ease.enter });
  tl.tween(stateLbl, 1, { at: r4 + 1.1, dur: 0.5, ease: ease.enter });
  tl.tween(stateLbl, 0, { at: voice.at(6), dur: 0.3, ease: ease.enter });
  tl.tween(box, BOX_NOW, { at: r4, dur: 1.1, ease: ease.move });
  tl.tween(sig, SIG_WIN, { at: r4, dur: 1.1, ease: ease.move });
  tl.tween(winOp, 1, { at: voice.on(4, 'decaying') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(win, 1, { at: voice.on(4, 'decaying') - 0.1, dur: 1.8, ease: ease.draw });
  tl.tween(fast, 1, { at: voice.on(4, 'forgets'), dur: 0.6, ease: ease.enter });
  tl.tween(slow, 1, { at: voice.on(4, 'keeps'), dur: 0.6, ease: ease.enter });
  tl.set(markOp, 1, voice.on(4, 'forgets'));

  // 5 — together: a bank of overlapping windows, lossy, six speeds
  tl.tween(markOp, 0, { at: voice.on(5, 'bank'), dur: 0.5, ease: ease.enter });
  tl.tween(fast, 0, { at: voice.on(5, 'bank'), dur: 0.5, ease: ease.enter });
  tl.tween(slow, 0, { at: voice.on(5, 'bank'), dur: 0.5, ease: ease.enter });
  tl.tween(bank, 1, { at: voice.on(5, 'bank'), dur: 1.0, ease: ease.move });
  tl.tween(bankLbl, 1, { at: voice.on(5, 'overlapping'), dur: 0.5, ease: ease.enter });
  tl.tween(lossy, 1, { at: voice.on(5, 'lossy'), dur: 0.5, ease: ease.enter });
  tl.tween(speeds, 1, { at: voice.on(5, 'six different'), dur: 0.6, ease: ease.enter });

  // 6 — measure it: the signal takes the stage, a fixed readout hangs off the six numbers
  const r6 = voice.at(6);
  for (const ch of [winOp, bankLbl, lossy, speeds]) tl.tween(ch, 0, { at: r6, dur: 0.6, ease: ease.enter });
  tl.tween(sig, SIG_BIG, { at: r6 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(box, BOX_LOW, { at: r6 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(stateLbl, 1, { at: r6 + 1.4, dur: 0.5, ease: ease.enter });
  tl.tween(errLbl, 1, { at: voice.on(6, 'measure'), dur: 0.5, ease: ease.enter });
  tl.tween(cursor, 0, { at: r6 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(ghost, 1, { at: r6 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(pen, 1, { at: voice.on(6, 'fixed') - 0.1, dur: 0.6, ease: ease.enter });

  // 7 — the present comes back almost exactly
  tl.tween(penT, T - 1, { at: voice.on(7, 'readout'), dur: 2.5, ease: ease.linear });
  tl.tween(rows, 1, { at: voice.on(7, 'two percent') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(onTop, 1, { at: voice.on(7, 'sits'), dur: 0.5, ease: ease.enter });
  tl.tween(onTop, 0, { at: voice.end(7), dur: 0.6, ease: ease.enter });

  // 8 — four steps back, twelve steps back
  tl.tween(lag, 4, { at: voice.on(8, 'four steps'), dur: 1.1, ease: ease.move });
  tl.tween(rows, 2, { at: voice.on(8, 'seventeen') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lag, 12, { at: voice.on(8, 'twelve'), dur: 1.3, ease: ease.move });
  tl.tween(rows, 3, { at: voice.on(8, 'a third') - 0.1, dur: 0.6, ease: ease.enter });

  // 9 — the bet: a growing perfect record against a fixed fading summary
  const r9 = voice.at(9);
  tl.tween(plotOp, 0, { at: r9, dur: 0.7, ease: ease.enter });
  tl.tween(pen, 0, { at: r9, dur: 0.6, ease: ease.enter });
  tl.tween(errLbl, 0, { at: r9, dur: 0.6, ease: ease.enter });
  tl.tween(box, BOX_BET, { at: r9 + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(stateLbl, 0, { at: voice.on(9, 'fixed-size') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(feed, 1, { at: r9 + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(bet, 1, { at: voice.on(9, 'trade'), dur: 0.5, ease: ease.enter });
  tl.tween(grow, 1, { at: voice.on(9, 'trade'), dur: voice.at(10) + 0.2 - voice.on(9, 'trade'), ease: ease.linear });
  tl.tween(betLbl, 1, { at: voice.on(9, 'perfect'), dur: 0.5, ease: ease.enter });
  tl.tween(fixedLbl, 1, { at: voice.on(9, 'fixed-size'), dur: 0.5, ease: ease.enter });
  tl.tween(trail, 1, { at: voice.on(9, 'fades'), dur: 0.8, ease: ease.enter });

  // 10 — every number fades at its own fixed rate, whatever the input says; next, let the input decide
  const r10 = voice.at(10);
  for (const ch of [bet, betLbl, fixedLbl, trail]) tl.tween(ch, 0, { at: r10, dur: 0.6, ease: ease.enter });
  tl.tween(box, BOX_MAIN, { at: r10 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(feed, 0, { at: voice.on(10, 'fades') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(side, 1, { at: r10 + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(imp, 1, { at: voice.on(10, 'fades') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(impK, 20.7, { at: voice.on(10, 'fades') + 0.3, dur: D - voice.on(10, 'fades') - 0.3, ease: ease.linear });
  tl.tween(dials, 1, { at: voice.on(10, 'same') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sameLbl, 1, { at: voice.on(10, 'same') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sameLbl, 0, { at: voice.on(10, 'next') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(nextLbl, 1, { at: voice.on(10, 'next') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(tile, 1, { at: voice.on(10, 'letting') - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(twitch, 1, { at: voice.on(10, 'input#2'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, sig, sigOp, cursor, ghost, fade, count, box, boxOp, amp, ask, stackP, stackOp, ssLbl, sixLbl, fadeLbl,
    stateLbl, rule, ruleGlow, decay, absorb, extraOn, decLbl, outline, pulse, stepLbl, win, winOp, fast, slow, markOp,
    bank, bankLbl, lossy, speeds, errLbl, pen, penT, lag, rows, onTop, plotOp, bet, grow, trail, betLbl, fixedLbl, imp,
    impK, dials, sameLbl, tile, twitch, nextLbl, boxLit, feed, side,
  };
}
const scene = buildScene();

/** the readout prediction at step t for a lag that may be between 0, 4 and 12 */
function predAt(lagV: number, t: number) {
  if (lagV <= 4) return lerp(sampleAt(FITS[0].pred, t), sampleAt(FITS[1].pred, t), lagV / 4);
  return lerp(sampleAt(FITS[1].pred, t), sampleAt(FITS[2].pred, t), (lagV - 4) / 8);
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const f = s.get(scene.sig);
  const cursor = s.get(scene.cursor);
  const ghost = s.get(scene.ghost);
  const fade = s.get(scene.fade);
  const box = s.get(scene.box);
  const boxOp = s.get(scene.boxOp);
  const amp = s.get(scene.amp);
  const plotOp = s.get(scene.plotOp);
  const decay = s.get(scene.decay);
  const absorb = s.get(scene.absorb);
  const extraOn = s.get(scene.extraOn);
  const win = s.get(scene.win);
  const winOp = s.get(scene.winOp);
  const fast = s.get(scene.fast);
  const slow = s.get(scene.slow);
  const bank = s.get(scene.bank);
  const pen = s.get(scene.pen);
  const penT = s.get(scene.penT);
  const lagV = s.get(scene.lag);
  const rows = s.get(scene.rows);
  const onTop = s.get(scene.onTop);
  const grow = s.get(scene.grow);
  const trail = s.get(scene.trail);
  const imp = s.get(scene.imp);
  const impK = s.get(scene.impK);
  const dials = s.get(scene.dials);
  const tile = s.get(scene.tile);
  const twitch = s.get(scene.twitch);
  const stackP = s.get(scene.stackP);
  const stackOp = s.get(scene.stackOp);
  const outline = s.get(scene.outline);
  const pulse = s.get(scene.pulse);

  const measuring = pen > 0.001 || penT > 0;
  const feed = s.get(scene.feed);
  const feedT = (((life * 4) % T) + T) % T;
  const cur = stepped(cursor, 0.6);
  const toScreen = (lx: number, ly: number): [number, number] => [box.x + lx * box.k, box.y + ly * box.k];

  // ── the six values on show ──
  const trajT = measuring && pen > 0.5 ? penT : cur;
  const vals = Array.from({ length: N }, (_, i) => {
    let v = sampleAt(HCOL[i], trajT);
    if (extraOn > 0) v = H[3][i] * (1 - decay * (1 - A[i]));
    v = lerp(v, sampleAt(HCOL[i], feedT), feed);
    // a poke of the same size every nine steps; each number then fades at its own fixed rate
    const kk = impK % 9;
    const impV = 2.6 * B[i] * Math.pow(A[i], Math.max(0, kk - 0.25)) * smooth(kk / 0.25);
    return lerp(v, impV, imp) * amp;
  });
  // pieces of the new input (step 4) falling into each bar during the rule
  const piece = (i: number) => clamp01(absorb * 1.6 - i * 0.12);
  if (extraOn > 0) {
    for (let i = 0; i < N; i++) if (piece(i) >= 1) vals[i] += B[i] * X[4] * amp;
  }

  // ── signal ──
  const sigOn = plotOp;
  const segs: ReactElement[] = [];
  const lagShift = measuring ? lagV : 0;
  for (let t = 0; t < T - 1; t++) {
    const drawn = t + 1 <= cur ? 1 : t < cur ? cur - t : 0;
    const age = 1 - (t + 0.5) / (T - 1);
    const fadeK = lerp(1, 0.12 + 0.88 * (1 - age), fade);
    const tt = t + lagShift;
    if (tt + 1 > T - 1 + 1e-6) continue;
    const x1 = sx(f, tt);
    const y1 = sy(f, X[t]);
    const x2 = sx(f, Math.min(T - 1, tt + 1));
    const y2 = sy(f, X[t + 1]);
    if (ghost > 0 && !measuring) {
      segs.push(
        <line key={`g${t}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={SIGNAL} strokeWidth={2.5} strokeLinecap="round" opacity={ghost * fadeK} />,
      );
    }
    if (drawn > 0 && !measuring) {
      segs.push(
        <line
          key={`s${t}`}
          x1={x1}
          y1={y1}
          x2={lerp(x1, x2, drawn)}
          y2={lerp(y1, y2, drawn)}
          stroke={SIGNAL}
          strokeWidth={3.2}
          strokeLinecap="round"
          opacity={fadeK}
        />,
      );
    }
  }
  const dotX = sx(f, cur);
  const dotY = sy(f, sampleAt(X, cur));
  // a soft light that travels along the signal, so the line is never quite still
  const shimmerT = ((life * 7) % 70) - 10;

  // ── stack of slabs ──
  const slabs: ReactElement[] = [];
  if (stackOp > 0.001) {
    for (let i = 0; i < T; i++) {
      const p = stag(stackP, i, T, 8);
      if (p <= 0) continue;
      const e = smooth(p);
      const fx = sx(SIG_TOP, i) - 10;
      const fy = sy(SIG_TOP, X[i]);
      const tx = STACK.x;
      const ty = STACK.base - (i + 1) * STACK.pitch;
      const w = lerp(20, STACK.w, e);
      const x = lerp(fx, tx, e);
      const y = lerp(fy, ty, e) - Math.sin(Math.PI * e) * 40;
      slabs.push(<Slab key={i} id={ID} x={x} y={y} w={w} h={STACK.h} d={lerp(4, 14, e)} opacity={Math.min(1, p * 3)} />);
    }
  }
  // the growing record of line 9: it keeps piling up and runs off the top of the stage
  const growN = grow > 0 ? Math.floor(4 + grow * 118) : 0;
  const growSlabs: ReactElement[] = [];
  for (let i = 0; i < growN; i++) {
    const y = STACK.base - (i + 1) * STACK.pitch;
    if (y < 36) break;
    const last = i === growN - 1 ? clamp01((4 + grow * 118) % 1) : 1;
    growSlabs.push(<Slab key={i} id={ID} x={STACK.x} y={y - (1 - last) * 26} w={STACK.w} h={STACK.h} d={14} opacity={Math.min(1, last * 2) * clamp01((y - 36) / 50)} />);
  }

  // ── windows ──
  const winPaths = WIN_PATHS.map((pts, i) => {
    const kMax = win * (T - 1);
    const shown = pts.filter((_, j) => j * 0.5 <= kMax);
    if (shown.length < 2) return null;
    const area = `${linePath(shown)}L${shown[shown.length - 1][0]},${WIN_BASE}L${shown[0][0]},${WIN_BASE}Z`;
    const hl = i === N - 1 ? fast : i === 0 ? slow : 0;
    const dim = 1 - 0.55 * Math.max(fast, slow) * (1 - hl);
    return (
      <g key={i} opacity={dim}>
        <path d={area} fill={STATE} opacity={0.07 + 0.06 * bank + 0.12 * hl} />
        <path d={linePath(shown)} fill="none" stroke={i === N - 1 || i === 0 ? STATE_LIT : STATE} strokeWidth={2.5 + 2 * hl} opacity={0.75 + 0.25 * hl} />
      </g>
    );
  });
  const fastPt: [number, number] = [winX(3), winY(N - 1, 3)];
  const slowPt: [number, number] = [winX(20), winY(0, 20)];

  // ── measurement ──
  const truthPts: [number, number][] = [];
  const predPts: [number, number][] = [];
  const gapTop: [number, number][] = [];
  if (measuring) {
    for (let t = lagV; t <= T - 1 + 1e-6; t += 0.5) {
      truthPts.push([sx(f, t), sy(f, sampleAt(X, t - lagV))]);
    }
    const end = Math.min(penT, T - 1);
    for (let t = Math.max(lagV, 0); t <= end + 1e-6; t += 0.5) {
      predPts.push([sx(f, t), sy(f, predAt(lagV, t))]);
      gapTop.push([sx(f, t), sy(f, sampleAt(X, t - lagV))]);
    }
    if (end > lagV) {
      predPts.push([sx(f, end), sy(f, predAt(lagV, end))]);
      gapTop.push([sx(f, end), sy(f, sampleAt(X, end - lagV))]);
    }
  }
  const gapArea = predPts.length > 1 ? `${linePath(gapTop)}L${predPts.slice().reverse().map(([x, y]) => `${x},${y}`).join('L')}Z` : '';
  const penHead: [number, number] = [sx(f, Math.max(lagV, penT)), sy(f, predAt(lagV, Math.max(lagV, penT)))];
  const truthName = lagV < 2 ? 'input now' : lagV < 8 ? 'input 4 steps back' : 'input 12 steps back';

  // ── labels for the state ──
  const [cx0, cyTop] = toScreen(CASE.x, CASE.y);
  const [cx1, cyBot] = toScreen(CASE.x + CASE.w, CASE.y + CASE.h);
  const stepNo = Math.min(T, Math.floor(cur) + 1);
  const outlinePulse = 1 + 0.5 * Math.sin(Math.PI * Math.min(1, pulse * 2)) * (pulse > 0 && pulse < 1 ? 1 : 0);
  const twitchA = (i: number) => twitch * 0.16 * Math.sin(life * (5.5 + i * 1.3) + i * 2.1);

  const sOp = (k: keyof typeof scene) => s.get(scene[k] as never) as number;

  return (
    <g>
      <CastDefs id={ID} />

      {/* the six windows behind the signal */}
      {winOp > 0.001 && (
        <g opacity={winOp}>
          <line x1={SIG_WIN.x0} y1={WIN_BASE} x2={SIG_WIN.x1} y2={WIN_BASE} stroke={DIM} strokeOpacity={0.4} strokeWidth={1.5} />
          {winPaths}
          {win > 0.98 &&
            Array.from({ length: N * 3 }, (_, j) => {
              const i = j % N;
              const k = (T - 1) * (1 - ((life * 0.09 + j * 0.137) % 1));
              const w = Math.exp(-LAMBDA[i] * k);
              return <circle key={`fl${j}`} cx={winX(k)} cy={winY(i, k)} r={3 + 2 * w} fill={STATE_LIT} opacity={0.25 + 0.7 * w} />;
            })}
          <Label x={SIG_WIN.x1} y={WIN_BASE + 34} text="now" size={24} color={SIGNAL} />
          <Label x={SIG_WIN.x0 + 4} y={WIN_BASE + 34} text="← further back" size={24} color={DIM} anchor="start" />
          {fast > 0.001 && (
            <g opacity={fast * sOp('markOp')}>
              <line x1={fastPt[0]} y1={fastPt[1]} x2={fastPt[0]} y2={WIN_BASE} stroke={STATE_LIT} strokeDasharray="4 4" strokeWidth={2} />
              <circle cx={fastPt[0]} cy={fastPt[1]} r={8} fill={STATE_LIT} />
              <path d={`M${fastPt[0] - 6},${fastPt[1] - 12} Q ${fastPt[0] - 60} ${fastPt[1] - 120} ${430} ${262}`} fill="none" stroke={STATE_LIT} strokeOpacity={0.5} strokeWidth={1.5} />
              <Label x={140} y={274} text="8%" size={56} color={STATE_LIT} anchor="start" weight={700} />
              <Label x={240} y={272} text="left after 3 steps" size={28} anchor="start" />
              <Label x={240} y={240} text="fastest" size={24} color={DIM} anchor="start" />
            </g>
          )}
          {slow > 0.001 && (
            <g opacity={slow * sOp('markOp')}>
              <line x1={slowPt[0]} y1={slowPt[1]} x2={slowPt[0]} y2={WIN_BASE} stroke={STATE_LIT} strokeDasharray="4 4" strokeWidth={2} />
              <circle cx={slowPt[0]} cy={slowPt[1]} r={8} fill={STATE_LIT} />
              <path d={`M${slowPt[0] - 10},${slowPt[1] - 6} Q ${slowPt[0] - 80} ${slowPt[1] - 20} ${470} ${352}`} fill="none" stroke={STATE_LIT} strokeOpacity={0.5} strokeWidth={1.5} />
              <Label x={140} y={364} text="37%" size={56} color={STATE_LIT} anchor="start" weight={700} />
              <Label x={262} y={362} text="left after 20 steps" size={28} anchor="start" />
              <Label x={262} y={330} text="slowest" size={24} color={DIM} anchor="start" />
            </g>
          )}
          <Label x={140} y={272} text="six windows on the past" size={32} anchor="start" opacity={sOp('bankLbl')} />
          <Label x={140} y={318} text="lossy = some detail is thrown away" size={28} color={DIM} anchor="start" opacity={sOp('lossy')} />
          <Label x={winX(2.2)} y={WIN_BASE - 50} text="fast" size={24} color={STATE_LIT} anchor="end" opacity={sOp('speeds')} />
          <Label x={winX(30)} y={winY(0, 30) - 14} text="slow" size={24} color={STATE_LIT} opacity={sOp('speeds')} />
        </g>
      )}

      {/* the signal */}
      <g opacity={sigOn}>
        {segs}
        {!measuring && shimmerT > 0 && shimmerT < T - 1 && (shimmerT < cur || ghost > 0.5) && (
          <circle cx={sx(f, shimmerT)} cy={sy(f, sampleAt(X, shimmerT))} r={16} fill={`url(#${ID}-dot)`} opacity={0.6} />
        )}
        {!measuring && <NowDot id={ID} x={dotX} y={dotY} r={7} />}
        <Label x={1160} y={222} text={`${Math.max(1, stepNo)} steps`} size={36} anchor="end" weight={700} opacity={s.get(scene.count)} family={mono} />
        <Label x={1160} y={252} text="an example signal" size={22} color={DIM} anchor="end" opacity={s.get(scene.count)} />
      </g>

      {/* measurement: truth, readout, the gap */}
      {measuring && (
        <g opacity={plotOp}>
          {gapArea && <path d={gapArea} fill={TROUBLE} opacity={0.28 * clamp01(lagV)} />}
          <path d={linePath(truthPts)} fill="none" stroke={SIGNAL} strokeWidth={3} strokeLinecap="round" opacity={1} />
          {predPts.length > 1 && (
            <>
              <path d={linePath(predPts)} fill="none" stroke={READ_LIT} strokeWidth={10} opacity={0.18 * onTop} />
              <path d={linePath(predPts)} fill="none" stroke={READ} strokeWidth={3.5} strokeLinecap="round" />
            </>
          )}
          <Label x={sx(f, lagV) + 4} y={128} text={truthName} size={26} color={SIGNAL} anchor="start" opacity={pen} />
          <Label x={140} y={96} text="error = size of the miss ÷ size of the signal" size={24} color={DIM} anchor="start" opacity={s.get(scene.errLbl)} />
        </g>
      )}

      {/* the transformer's stack */}
      {stackOp > 0.001 && (
        <g opacity={stackOp}>
          {slabs}
          <Label x={STACK.x + STACK.w / 2} y={248} text="transformer" size={30} color={CACHE} opacity={clamp01(stackP * 3)} />
          <Label x={STACK.x + STACK.w / 2} y={562} text="all 48 steps, exact" size={24} opacity={clamp01(stackP * 3 - 1)} />
        </g>
      )}
      {growN > 0 && (
        <g opacity={s.get(scene.bet)}>
          {growSlabs}
          <Label x={STACK.x + STACK.w + 30} y={330} text="perfect record" size={30} color={CACHE} anchor="start" opacity={s.get(scene.betLbl)} />
          <Label x={STACK.x + STACK.w + 30} y={366} text="keeps growing" size={24} color={DIM} anchor="start" opacity={s.get(scene.betLbl)} />
        </g>
      )}

      {/* a fading trail of input flowing into the summary */}
      {trail > 0.001 && (
        <g opacity={trail}>
          {Array.from({ length: 44 }, (_, j) => {
            const wrap = (u: number) => ((u % T) + T) % T;
            const xr = cx0 - 16 - j * 7;
            const v1 = sampleAt(X, wrap(feedT - j * 0.5));
            const v2 = sampleAt(X, wrap(feedT - (j + 1) * 0.5));
            const y0 = 410;
            return <line key={j} x1={xr} y1={y0 - v1 * 55} x2={xr - 7} y2={y0 - v2 * 55} stroke={SIGNAL} strokeWidth={3} strokeLinecap="round" opacity={Math.pow(1 - j / 44, 1.4)} />;
          })}
          <NowDot id={ID} x={cx0 - 16} y={410 - sampleAt(X, feedT) * 55} r={6} />
          <Label x={cx0 - 170} y={510} text="older input fades" size={24} color={DIM} />
        </g>
      )}

      {/* the state: six violet glass bars in their case */}
      {boxOp > 0.001 && (
        <g>
          {outline > 0.001 && (
            <rect
              x={cx0 - 14}
              y={cyTop - 14}
              width={cx1 - cx0 + 28}
              height={cyBot - cyTop + 28}
              rx={24}
              fill="none"
              stroke={STATE_LIT}
              strokeWidth={2.5 * outlinePulse}
              strokeDasharray="10 8"
              opacity={outline}
            />
          )}
          <g transform={`translate(${box.x},${box.y}) scale(${box.k})`} opacity={boxOp}>
            <StateCase id={ID} x={CASE.x} y={CASE.y} w={CASE.w} h={CASE.h} glow={0.6 + 0.8 * s.get(scene.boxLit)} />
            {Array.from({ length: N }, (_, i) => (
              <rect key={`slot${i}`} x={colX(i) - BAR_W / 2 - 6} y={CASE.y + 16} width={BAR_W + 12} height={CASE.h - 32} rx={8} fill="#ffffff" opacity={0.025} />
            ))}
            <line x1={CASE.x + 14} y1={0} x2={CASE.x + CASE.w - 14} y2={0} stroke={STATE} strokeOpacity={0.5} strokeWidth={1.5} />
            {vals.map((v, i) => {
              const hl = (i === N - 1 ? fast : i === 0 ? slow : 0) * (winOp > 0 ? 1 : 0);
              return <GlassBar key={i} id={ID} x={colX(i) - BAR_W / 2} base={0} w={BAR_W} h={v * SCALE} glow={hl * 3} />;
            })}
            {/* the decay leaves a ghost of the old height */}
            {extraOn > 0 &&
              decay > 0 &&
              Array.from({ length: N }, (_, i) => (
                <rect
                  key={`old${i}`}
                  x={colX(i) - BAR_W / 2}
                  y={-H[3][i] * SCALE * amp}
                  width={BAR_W}
                  height={H[3][i] * SCALE * amp}
                  rx={6}
                  fill="none"
                  stroke={STATE_LIT}
                  strokeDasharray="5 5"
                  strokeWidth={2}
                  opacity={0.7 * clamp01(decay * 3) * (1 - clamp01(absorb * 1.6 - 0.6))}
                />
              ))}
            {s.get(scene.ask) > 0.001 && (
              <text x={0} y={-70} textAnchor="middle" fontSize={110} fontWeight={700} fill={STATE} opacity={0.55 * s.get(scene.ask)} fontFamily="inherit">
                ?
              </text>
            )}
          </g>
          {/* falling pieces of the new input */}
          {extraOn > 0 &&
            absorb > 0 &&
            Array.from({ length: N }, (_, i) => {
              const p = piece(i);
              if (p <= 0 || p >= 1) return null;
              const e = smooth(p);
              const [tx, tyBase] = toScreen(colX(i) - BAR_W / 2, -vals[i] * SCALE);
              const hgt = B[i] * X[4] * SCALE * box.k;
              const x = lerp(sx(f, 4) - BAR_W / 4, tx, e);
              const y = lerp(sy(f, X[4]), tyBase - hgt, e);
              return <rect key={`pc${i}`} x={x} y={y} width={lerp(BAR_W / 2, BAR_W * box.k, e)} height={lerp(hgt * 0.5, hgt, e)} rx={5} fill={STATE_LIT} opacity={0.9} />;
            })}

          {/* names and numbers beside the state */}
          <Label x={(cx0 + cx1) / 2} y={cyTop - 22} text="where does the past go?" size={32} opacity={s.get(scene.ask) * boxOp} />
          <Label x={(cx0 + cx1) / 2} y={cyTop - 20} text="state-space: 6 numbers, an example" size={30} color={STATE_LIT} opacity={s.get(scene.sixLbl)} />
          <Label x={(cx0 + cx1) / 2} y={cyTop + 46} text="a summary that fades" size={28} color={DIM} opacity={s.get(scene.fadeLbl)} />
          <Label x={(cx0 + cx1) / 2} y={cyTop - 20} text="state-space" size={30} color={STATE_LIT} opacity={s.get(scene.ssLbl) * (1 - s.get(scene.sixLbl))} />
          <Label
            x={box.k < 0.5 ? (cx0 + cx1) / 2 : cx0 + 8}
            y={cyTop - 14}
            text="state: 6 numbers"
            size={box.k < 0.5 ? 26 : 28}
            color={STATE_LIT}
            anchor={box.k < 0.5 ? 'middle' : 'start'}
            opacity={s.get(scene.stateLbl) * (1 - s.get(scene.side))}
          />
          {Array.from({ length: N }, (_, i) => {
            const [x, y] = toScreen(colX(i), 30);
            return <Label key={`a${i}`} x={x} y={y} text={`×${A[i].toFixed(2)}`} size={24} color={DIM} family={mono} weight={600} opacity={s.get(scene.decLbl)} />;
          })}
          {/* the rule */}
          <g opacity={s.get(scene.rule)}>
            <Label x={640} y={262} text="new = decay × old + share × input" size={32} color={s.get(scene.ruleGlow) > 0.5 ? STATE_LIT : '#e8e4f2'} />
          </g>
          <Label x={1115} y={330} text={`step ${stepNo}`} size={40} anchor="middle" weight={700} family={mono} opacity={s.get(scene.stepLbl)} />
          <Label x={1115} y={372} text={stepNo >= T && cursor > T - 1.5 ? 'still 6 numbers' : '6 numbers'} size={30} color={STATE_LIT} opacity={s.get(scene.stepLbl)} />
          <Label x={(cx0 + cx1) / 2} y={cyTop - 22} text="fixed-size summary" size={30} color={STATE_LIT} opacity={s.get(scene.fixedLbl)} />
          <Label x={cx0 - 20} y={(cyTop + cyBot) / 2} text="state" size={30} color={STATE_LIT} anchor="end" opacity={s.get(scene.side)} />
          <Label x={cx0 - 20} y={(cyTop + cyBot) / 2 + 36} text="6 numbers" size={26} color={STATE_LIT} anchor="end" opacity={s.get(scene.side)} />
        </g>
      )}

      {/* the readout pen, hanging from the six numbers */}
      {pen > 0.001 && (
        <g opacity={pen}>
          {vals.map((v, i) => {
            const [bx, by] = toScreen(colX(i), -v * SCALE);
            const flow = (life * 0.9 + i * 0.17) % 1;
            return (
              <g key={`w${i}`}>
                <line x1={bx} y1={by} x2={penHead[0]} y2={penHead[1]} stroke={READ} strokeWidth={1.5} opacity={0.55} />
                <circle cx={lerp(bx, penHead[0], flow)} cy={lerp(by, penHead[1], flow)} r={3} fill={READ_LIT} />
              </g>
            );
          })}
          <circle cx={penHead[0]} cy={penHead[1]} r={16 + 4 * Math.sin(life * 4)} fill={READ} opacity={0.25} />
          <circle cx={penHead[0]} cy={penHead[1]} r={8} fill={READ_LIT} />
          <Label x={500} y={470} text="readout: a fixed weighted sum" size={26} color={READ_LIT} anchor="start" />
        </g>
      )}

      {/* error, measured: bars to scale */}
      {rows > 0.001 && (
        <g opacity={plotOp}>
          <Label x={ERR_X} y={150} text="error" size={30} anchor="start" />
          {[0, 1, 2].map((r) => {
            const u = clamp01(rows - r);
            if (u <= 0) return null;
            const y = 210 + r * 96;
            const w = FITS[r].err * ERR_W * smooth(u);
            const col = r === 0 ? READ_LIT : TROUBLE;
            return (
              <g key={r} opacity={Math.min(1, u * 2)}>
                <Label x={ERR_X} y={y} text={ERR_NAME[r]} size={26} color={DIM} anchor="start" />
                <Label x={1200} y={y + 2} text={ERR_TEXT[r]} size={44} color={SIGNAL} anchor="end" weight={700} />
                <rect x={ERR_X} y={y + 16} width={Math.max(3, w)} height={22} rx={5} fill={col} />
              </g>
            );
          })}
          <Label x={ERR_X} y={530} text="this example only" size={22} color={DIM} anchor="start" opacity={clamp01(rows - 1)} />
        </g>
      )}

      {/* the gates of line 10: one keep dial per number, stuck at its fixed rate */}
      {dials > 0.001 &&
        Array.from({ length: N }, (_, i) => {
          const [x] = toScreen(colX(i), 0);
          return <Gate key={`d${i}`} x={x} y={158} r={34} value={A[i] + twitchA(i)} opacity={stag(dials, i, N, 3)} />;
        })}
      <Label x={cx0 - 16} y={168} text="keep" size={28} color={GATE} anchor="end" opacity={dials} />
      <Label x={640} y={84} text="same fixed rates for everything" size={32} opacity={s.get(scene.sameLbl)} />
      <Label x={640} y={84} text="next: let the input decide" size={36} weight={700} opacity={s.get(scene.nextLbl)} />
      {tile > 0.001 && <Tile x={lerp(-40, 140, tile)} y={158} s={52} opacity={Math.min(1, tile * 2)} glow={twitch} />}
      <Label x={140} y={222} text="a token" size={24} color={DIM} opacity={clamp01(tile * 2 - 1)} />
    </g>
  );
}
export const vizScene = () => scene;
