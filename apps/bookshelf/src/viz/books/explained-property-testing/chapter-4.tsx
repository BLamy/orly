// Testing Without an Oracle, chapter 4: a corridor of six letter-gates with a crash behind the last. Random strings
// pile up at gate 1; one bit of depth feedback turns the corridor into a slope, and a ladder of kept inputs climbs it.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  CRIMSON,
  CRIMSON_LIT,
  CastDefs,
  Cross,
  DIM,
  GOLD,
  GOLD_LIT,
  GREEN_LIT,
  INK,
  Label,
  Machine,
  RIM,
  SLATE_HI,
  SOFT,
  Stamp,
  Tick,
  bump,
  clamp01,
  commas,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-property-testing-4';

// ── the program and both campaigns, run for real ───────────────────────────
const ALPHA = 'abcdefghijklmnopqrstuvwxyz';
const SECRET = 'hidden';
const LEN = SECRET.length;
const depthOf = (s: string) => {
  let d = 0;
  for (let i = 0; i < LEN; i++) {
    if (s[i] === SECRET[i]) d++;
    else break;
  }
  return d;
};
const RAND_BUDGET = 200000;
const RAND_DEPTHS = [0, 0, 0, 0, 0, 0, 0]; // [192190, 7483, 316, 11, 0, 0, 0]
{
  const rand = mulberry32(101);
  for (let i = 0; i < RAND_BUDGET; i++) {
    let s = '';
    for (let k = 0; k < LEN; k++) s += ALPHA[Math.floor(rand() * 26)];
    RAND_DEPTHS[depthOf(s)]++;
  }
}
const RAND_DEEPEST = RAND_DEPTHS.reduce((m, n, d) => (n > 0 ? d : m), 0); // 3
const GUIDED: number[] = [];
let LADDER: { s: string; d: number; at: number }[] = [];
for (let seed = 200; seed < 250; seed++) {
  const rand = mulberry32(seed);
  const corpus: { s: string; d: number; at: number }[] = [{ s: 'aaaaaa', d: depthOf('aaaaaa'), at: 1 }];
  let best = corpus[0].d;
  let execs = 1;
  let found = 0;
  while (execs < 100000 && !found) {
    const parent = corpus[Math.floor(rand() * corpus.length)].s;
    const i = Math.floor(rand() * LEN);
    const cand = parent.slice(0, i) + ALPHA[Math.floor(rand() * 26)] + parent.slice(i + 1);
    execs++;
    const d = depthOf(cand);
    if (d === LEN) {
      found = execs;
      corpus.push({ s: cand, d, at: execs });
      break;
    }
    if (d > best) {
      best = d;
      corpus.push({ s: cand, d, at: execs });
    }
  }
  GUIDED.push(found);
  if (seed === 200) LADDER = corpus; // aaaaaa, haaaaa (117), hiaaaa (833), hidaaa (944), hiddaa (2,064), hiddea (2,828), hidden (3,809)
}
const G_SORTED = [...GUIDED].sort((a, b) => a - b);
const G_MEDIAN = G_SORTED[Math.floor(G_SORTED.length / 2)]; // 3,156
const G_WORST = G_SORTED[G_SORTED.length - 1]; // 6,067
const G_FOUND = GUIDED.filter((g) => g > 0).length; // 50
const SPACE = Math.pow(26, LEN); // 308,915,776

// ── layout ─────────────────────────────────────────────────────────────────
const gx = (i: number) => 200 + 160 * i; // gate centres
const GW = 46; // half width of a gate frame
const CRASH_X = 1150;
const near = (k: number) => Math.round(k / 1000) * 1000;

// ── the random rain (a picture of the run; the counts on stage are the real ones) ──
const T_R0 = voice.on(2, 'two');
const T_R1 = voice.on(2, 'None');
const T_P1 = voice.on(2, 'about');
const T_P2 = voice.on(2, 'three');
const T_P3 = voice.on(2, 'exactly');
const SPEED = 520;
const RATE = 20;
const X_START = 40;
const frontX = (g: number) => gx(g) - GW - 12;
type Drop = { ts: number; lane: number; d: number; land: number; px: number; py: number };
const DROPS: Drop[] = [];
{
  const rand = mulberry32(41);
  const arrive = (ts: number, g: number) => ts + (frontX(g) - X_START) / SPEED;
  for (let i = 0; ; i++) {
    const ts = T_R0 + i / RATE;
    if (ts > T_R1) break;
    const lane = rand();
    let d = 0;
    if (i % 6 === 3 && arrive(ts, 0) >= T_P1) {
      d = 1;
      if (Math.floor(i / 6) % 2 === 0 && arrive(ts, 1) >= T_P2) {
        d = 2;
        if (Math.floor(i / 12) % 2 === 0 && arrive(ts, 2) >= T_P3) d = 3;
      }
    }
    DROPS.push({ ts, lane, d, land: arrive(ts, d) + 0.35, px: 0, py: 0 });
  }
  // pile slots, in landing order per pile
  const counts = [0, 0, 0, 0];
  const order = [...DROPS].sort((a, b) => a.land - b.land);
  for (const p of order) {
    const j = counts[p.d]++;
    const width = p.d === 0 ? 96 : 58;
    const cx = p.d === 0 ? 100 : (gx(p.d - 1) + gx(p.d)) / 2;
    let r = 0;
    let left = j;
    for (;;) {
      const cap = Math.max(2, Math.floor(width / 6) - Math.floor(r / 4));
      if (left < cap) {
        const jit = (((j * 7919) % 13) / 13 - 0.5) * 3;
        p.px = cx - ((cap - 1) * 6) / 2 + left * 6 + jit;
        p.py = -3.4 * r - 2;
        break;
      }
      left -= cap;
      r++;
    }
  }
}

// ── the haystack ───────────────────────────────────────────────────────────
const HV = { x: 40, y: 34, w: 560, h: 88 };
const HAY: { x: number; y: number; p: number }[] = [];
{
  const rand = mulberry32(77);
  for (let i = 0; i < 2400; i++) HAY.push({ x: rand() * HV.w, y: rand() * HV.h, p: rand() * 6.283 });
}
const NEEDLE = { x: HV.x + 402, y: HV.y + 34 };

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const gt = c('gt', 190);
  const gb = c('gb', 410);
  // line 0
  const draw = c('draw');
  const pre = c('pre');
  const prog = c('prog');
  const crashFlash = c('crashFlash');
  const close = c('close');
  const slotQ = c('slotQ');
  const guardL = c('guardL');
  const tok0 = c('tok0');
  const l1 = c('l1');
  // line 1
  const f26 = c('f26');
  const sumB = c('sumB');
  const hay = c('hay');
  const hayGold = c('hayGold');
  const hayLabel = c('hayLabel');
  const toyStamp = c('toyStamp');
  const magic = c('magic');
  const l2 = c('l2');
  // line 2
  const budget = c('budget');
  const tried = c('tried');
  const pass1 = c('pass1');
  const pass2 = c('pass2');
  const pass3 = c('pass3');
  const none = c('none');
  const crash0 = c('crash0');
  // line 3
  const x26 = c('x26');
  const slide = c('slide');
  const sumGlow = c('sumGlow');
  const rows = c('rows');
  const fuzzCap = c('fuzzCap');
  const verdict = c('verdict');
  const same = c('same');
  // line 4
  const l4 = c('l4');
  const lamps = c('lamps');
  const lit5 = c('lit5');
  const depthT = c('depthT');
  const qz = c('qz');
  const relit = c('relit');
  const cov = c('cov');
  const ramp = c('ramp');
  const slope = c('slope');
  // line 5
  const l5 = c('l5');
  const keepL = c('keepL');
  const rung0 = c('rung0');
  const rung1 = c('rung1');
  const rung2 = c('rung2');
  const rung3 = c('rung3');
  const rung4 = c('rung4');
  const rung5 = c('rung5');
  const rung6 = c('rung6');
  const mut = c('mut');
  const loop = c('loop');
  // line 6
  const l6 = c('l6');
  const dots = c('dots');
  const medBar = c('medBar');
  const medNum = c('medNum');
  const worstBar = c('worstBar');
  const worstNum = c('worstNum');
  const randBar = c('randBar');
  const randNum = c('randNum');
  const randNote = c('randNote');
  // line 7
  const l7 = c('l7');
  const mult = c('mult');
  const add = c('add');
  const shapeL = c('shapeL');
  const bank = c('bank');
  const ladGlow = c('ladGlow');
  const pile7 = c('pile7');
  // line 8
  const harn = c('harn');
  const l8 = c('l8');
  const box1 = c('box1');
  const box2 = c('box2');
  const box3 = c('box3');
  const model = c('model');
  const noCode = c('noCode');
  const nDef = c('nDef');
  const nTag = c('nTag');
  const doubt = c('doubt');
  // line 9
  const l9 = c('l9');
  const stall = c('stall');
  const key = c('key');
  const unlock = c('unlock');
  const outro = c('outro');

  const L = ease.linear;
  const E = ease.enter;
  const M = ease.move;
  const on = (l: number, w: string) => voice.on(l, w);
  tl.tween(life, T, { at: 0, dur: T, ease: L });

  // line 0: the corridor draws itself
  tl.tween(draw, 1, { at: 0, dur: 3.2, ease: L });
  tl.tween(pre, 1, { at: on(0, 'finding'), dur: 2.4, ease: L });
  tl.tween(pre, 2, { at: on(0, 'program'), dur: 0.6, ease: L });
  tl.tween(prog, 1, { at: on(0, 'program') - 0.1, dur: 0.6, ease: E });
  tl.tween(crashFlash, 1, { at: on(0, 'crash'), dur: 0.35, ease: E });
  tl.tween(crashFlash, 0, { at: on(0, 'crash') + 0.6, dur: 0.8, ease: E });
  tl.tween(close, 1, { at: on(0, 'six') - 0.05, dur: 1.6, ease: L });
  tl.tween(slotQ, 1, { at: on(0, 'each'), dur: 0.6, ease: E });
  tl.tween(guardL, 1, { at: on(0, 'tests'), dur: 0.5, ease: E });
  tl.tween(tok0, 1, { at: on(0, 'single') - 0.1, dur: 1.0, ease: M });
  tl.tween(l1, 1, { at: voice.at(1) - 0.35, dur: 0.5, ease: E });

  // line 1: 26 × … × 26
  tl.tween(f26, 1, { at: on(1, 'Only'), dur: 1.1, ease: L });
  tl.tween(sumB, 1, { at: on(1, 'three') - 0.05, dur: 0.5, ease: E });
  tl.tween(hay, 1, { at: on(1, 'Only'), dur: 1.2, ease: E });
  tl.tween(hayGold, 1, { at: on(1, 'reaches'), dur: 0.6, ease: E });
  tl.tween(hayLabel, 1, { at: on(1, 'million'), dur: 0.5, ease: E });
  tl.tween(toyStamp, 1, { at: on(1, 'toy'), dur: 0.5, ease: ease.pop });
  tl.tween(magic, 1, { at: on(1, 'real'), dur: 0.6, ease: E });
  tl.tween(l2, 1, { at: voice.at(2) - 0.35, dur: 0.5, ease: E });

  // line 2: 200,000 random strings
  tl.tween(budget, 1, { at: on(2, 'two') - 0.1, dur: 0.5, ease: E });
  tl.tween(tried, 1, { at: T_R0, dur: T_R1 + 0.8 - T_R0, ease: L });
  tl.tween(pass1, 1, { at: on(2, 'about'), dur: 0.5, ease: E });
  tl.tween(pass2, 1, { at: on(2, 'three'), dur: 0.5, ease: E });
  tl.tween(pass3, 1, { at: on(2, 'exactly'), dur: 0.5, ease: E });
  tl.tween(none, 1, { at: on(2, 'None'), dur: 0.5, ease: E });
  tl.tween(crash0, 1, { at: on(2, 'zero'), dur: 0.5, ease: E });

  // line 3: × 26 per gate, and blindness
  tl.tween(x26, 1, { at: on(3, 'passing'), dur: on(3, 'six') - on(3, 'passing') + 0.3, ease: L });
  tl.tween(slide, 1, { at: on(3, 'full') - 0.2, dur: 1.0, ease: M });
  tl.tween(sumGlow, 1, { at: on(3, 'multiplied') - 0.6, dur: 0.6, ease: E });
  tl.tween(sumGlow, 0, { at: on(3, 'Random#2') - 0.4, dur: 0.8, ease: E });
  tl.tween(rows, 1, { at: on(3, 'Random#2') - 0.1, dur: 0.7, ease: M });
  tl.tween(fuzzCap, 1, { at: on(3, 'fuzzing'), dur: 0.5, ease: E });
  tl.tween(verdict, 1, { at: on(3, 'blind'), dur: 0.5, ease: E });
  tl.tween(same, 1, { at: on(3, 'close'), dur: 0.5, ease: E });

  // line 4: coverage
  tl.tween(l4, 1, { at: voice.at(4) - 0.3, dur: 0.6, ease: E });
  tl.tween(lamps, 1, { at: on(4, 'one') - 0.1, dur: 0.6, ease: E });
  tl.tween(lit5, 1, { at: on(4, 'report'), dur: 1.6, ease: L });
  tl.tween(depthT, 1, { at: on(4, 'many'), dur: 0.5, ease: E });
  tl.tween(qz, 1, { at: on(4, 'before'), dur: 0.4, ease: E });
  tl.tween(relit, 1, { at: on(4, 'coverage') - 0.2, dur: 0.6, ease: E });
  tl.tween(cov, 1, { at: on(4, 'coverage'), dur: 0.5, ease: E });
  tl.tween(ramp, 1, { at: on(4, 'depth') - 0.2, dur: 1.1, ease: M });
  tl.tween(slope, 1, { at: on(4, 'gradient'), dur: 0.5, ease: E });

  // line 5: the guided loop
  tl.tween(l5, 1, { at: voice.at(5) - 0.5, dur: 1.0, ease: M });
  tl.tween(gt, 170, { at: voice.at(5) - 0.5, dur: 1.0, ease: M });
  tl.tween(gb, 330, { at: voice.at(5) - 0.5, dur: 1.0, ease: M });
  tl.tween(keepL, 1, { at: on(5, 'keep'), dur: 0.5, ease: E });
  tl.tween(rung0, 1, { at: on(5, 'keep'), dur: 0.5, ease: E });
  tl.tween(rung1, 1, { at: on(5, 'deeper'), dur: 0.5, ease: E });
  tl.tween(mut, 1, { at: on(5, 'mutate'), dur: 0.4, ease: E });
  tl.tween(mut, 2, { at: on(5, 'kept'), dur: 0.4, ease: E });
  tl.tween(rung2, 1, { at: on(5, 'kept'), dur: 0.5, ease: E });
  tl.tween(loop, 1, { at: on(5, 'repeat'), dur: 0.6, ease: E });
  tl.tween(rung3, 1, { at: on(5, 'climb'), dur: 0.5, ease: E });
  tl.tween(rung4, 1, { at: on(5, 'real'), dur: 0.5, ease: E });
  tl.tween(rung5, 1, { at: on(5, 'one letter'), dur: 0.5, ease: E });
  tl.tween(rung6, 1, { at: on(5, 'secret'), dur: 0.5, ease: E });

  // line 6: the chart
  tl.tween(l6, 1, { at: voice.at(6) - 0.5, dur: 0.6, ease: E });
  tl.tween(dots, 1, { at: on(6, 'campaigns'), dur: on(6, 'reach') - on(6, 'campaigns'), ease: L });
  tl.tween(medBar, 1, { at: on(6, 'median'), dur: 0.6, ease: M });
  tl.tween(medNum, 1, { at: on(6, 'three') - 0.05, dur: 0.4, ease: E });
  tl.tween(worstBar, 1, { at: on(6, 'worst'), dur: 0.6, ease: M });
  tl.tween(worstNum, 1, { at: on(6, 'six#2') - 0.05, dur: 0.4, ease: E });
  tl.tween(randBar, 1, { at: on(6, 'Random'), dur: 1.5, ease: M });
  tl.tween(randNum, 1, { at: on(6, 'two') - 0.05, dur: 0.4, ease: E });
  tl.tween(randNote, 1, { at: on(6, 'only'), dur: 0.5, ease: E });
  tl.tween(gt, 220, { at: voice.at(6) + 1, dur: 0.3, ease: L });
  tl.tween(gb, 370, { at: voice.at(6) + 1, dur: 0.3, ease: L });

  // line 7: multiply versus add
  tl.tween(l7, 1, { at: voice.at(7) - 0.45, dur: 0.8, ease: E });
  tl.tween(pile7, 1, { at: voice.at(7) - 0.2, dur: 0.8, ease: E });
  tl.tween(mult, 1, { at: on(7, 'exponential') - 0.1, dur: 0.5, ease: E });
  tl.tween(add, 1, { at: on(7, 'linear') - 0.1, dur: 0.5, ease: E });
  tl.tween(shapeL, 1, { at: on(7, 'guess') - 0.3, dur: 0.5, ease: E });
  tl.tween(bank, 1, { at: on(7, 'guess'), dur: on(7, 'next') + 0.8 - on(7, 'guess'), ease: L });
  tl.tween(ladGlow, 1, { at: on(7, 'corpus'), dur: 0.8, ease: E });
  tl.tween(pile7, 2, { at: on(7, 'throws'), dur: 1.2, ease: L });

  // line 8: the harness
  tl.tween(harn, 1, { at: on(8, 'Point') - 0.2, dur: 1.2, ease: M });
  tl.tween(l8, 1, { at: on(8, 'Point') - 0.2, dur: 1.2, ease: M });
  tl.tween(box1, 1, { at: on(8, 'tool'), dur: 0.5, ease: E });
  tl.tween(box2, 1, { at: on(8, 'retry'), dur: 0.5, ease: E });
  tl.tween(box3, 1, { at: on(8, 'sandbox'), dur: 0.5, ease: E });
  tl.tween(model, 1, { at: on(8, 'model') - 0.15, dur: 0.7, ease: E });
  tl.tween(noCode, 1, { at: on(8, 'no'), dur: 0.5, ease: E });
  tl.tween(nDef, 1, { at: on(8, 'Neuron'), dur: 0.5, ease: E });
  tl.tween(nTag, 1, { at: on(8, 'proposed'), dur: 0.5, ease: E });
  tl.tween(doubt, 1, { at: on(8, 'doubt') - 0.2, dur: 0.4, ease: E });

  // line 9: a magic value, and a key
  tl.tween(harn, 0, { at: voice.at(9) - 0.45, dur: 1.0, ease: M });
  tl.tween(model, 0, { at: voice.at(9) - 0.45, dur: 0.6, ease: E });
  tl.tween(l9, 1, { at: voice.at(9) - 0.45, dur: 1.0, ease: M });
  tl.tween(gt, 190, { at: voice.at(9) - 0.45, dur: 1.0, ease: M });
  tl.tween(gb, 410, { at: voice.at(9) - 0.45, dur: 1.0, ease: M });
  tl.tween(stall, 1, { at: on(9, 'stall'), dur: 0.6, ease: E });
  tl.tween(key, 1, { at: on(9, 'REDQUEEN') - 0.3, dur: 0.8, ease: M });
  tl.tween(unlock, 1, { at: on(9, 'solves'), dur: 1.3, ease: L });
  tl.tween(outro, 1, { at: on(9, 'Next'), dur: 0.8, ease: E });

  return {
    tl,
    ch: {
      life, gt, gb, draw, pre, prog, crashFlash, close, slotQ, guardL, tok0, l1, f26, sumB, hay, hayGold, hayLabel, toyStamp,
      magic, l2, budget, tried, pass1, pass2, pass3, none, crash0, x26, slide, sumGlow, rows, fuzzCap, verdict, same, l4,
      lamps, lit5, depthT, qz, relit, cov, ramp, slope, l5, keepL, rung0, rung1, rung2, rung3, rung4, rung5, rung6, mut, loop,
      l6, dots, medBar, medNum, worstBar, worstNum, randBar, randNum, randNote, l7, mult, add, shapeL, bank, ladGlow, pile7,
      harn, l8, box1, box2, box3, model, noCode, nDef, nTag, doubt, l9, stall, key, unlock, outro,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type Vals = { [K in keyof Ch]: number };
const read = (s: SceneState): Vals => {
  const out = {} as Vals;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) out[k] = s.get(scene.ch[k]) as number;
  return out;
};

// ── phases ────────────────────────────────────────────────────────────────
const phases = (v: Vals) => {
  const chart = v.l6 * (1 - v.l7);
  return {
    p4: 1 - v.l5, // lines 0–4
    p5: v.l5 * (1 - v.l6), // line 5
    p7: v.l7 * (1 - v.l8), // line 7
    p9: v.l9,
    chart,
    corridor: (1 - chart) * (1 - 0.62 * v.outro),
  };
};
const rungVals = (v: Vals) => [v.rung0, v.rung1, v.rung2, v.rung3, v.rung4, v.rung5, v.rung6];

// ── canvases ──────────────────────────────────────────────────────────────
const CV = { x: 30, y: 150, w: 1070, h: 290 };
function drawRain(ctx: CanvasRenderingContext2D, s: SceneState) {
  const v = read(s);
  const t = v.life;
  const ph = phases(v);
  const pA = (1 - v.l4) * (1 - 0.65 * v.rows);
  const pB = 0.5 * clamp01(v.pile7) * (1 - clamp01(v.pile7 - 1)) * ph.corridor;
  const pileOp = pA + pB;
  const lift = 46 * clamp01(v.pile7 - 1);
  const floor = v.gb - CV.y;
  if (pileOp <= 0.002) return;
  for (const p of DROPS) {
    if (t < p.ts) continue;
    const laneY = v.gt + 70 + p.lane * (v.gb - v.gt - 110) - CV.y;
    const tArr = p.land - 0.35;
    if (t < tArr) {
      // flying
      const x = X_START + SPEED * (t - p.ts) - CV.x;
      ctx.globalAlpha = pA * 0.9;
      ctx.fillStyle = p.d > 0 ? '#e6edf6' : '#aab6c8';
      ctx.fillRect(x - 9, laneY - 4, 18, 8);
    } else if (t < p.land) {
      // bouncing off the gate into its pile
      const u = (t - tArr) / 0.35;
      const x0 = frontX(p.d) - CV.x;
      const x = lerp(x0, p.px - CV.x, u);
      const y = lerp(laneY, floor + p.py, u * u) - 18 * Math.sin(Math.PI * u);
      ctx.globalAlpha = pA;
      ctx.fillStyle = '#8b97aa';
      ctx.fillRect(x - lerp(9, 4.5, u), y - lerp(4, 1.7, u), lerp(18, 9, u), lerp(8, 3.4, u));
    } else {
      ctx.globalAlpha = pileOp;
      ctx.fillStyle = p.d === 0 ? '#5d687b' : p.d === 1 ? '#7d8ca3' : '#a9b8cc';
      const dy = lift * (0.4 + ((p.px * 7.3) % 1) * 0.8);
      ctx.fillRect(p.px - 4.5 - CV.x, floor + p.py - 1.7 - dy, 9, 3.4);
    }
  }
  ctx.globalAlpha = 1;
}
function drawHay(ctx: CanvasRenderingContext2D, s: SceneState) {
  const v = read(s);
  const op = v.hay * (1 - v.l2);
  if (op <= 0.002) return;
  const t = v.life;
  ctx.fillStyle = '#b7c2d3';
  HAY.forEach((d, i) => {
    const appear = clamp01(v.hay * 1.6 - (i / HAY.length) * 0.6);
    if (appear <= 0) return;
    ctx.globalAlpha = op * appear * (0.35 + 0.25 * Math.sin(t * 1.7 + d.p));
    ctx.fillRect(d.x, d.y, 1.8, 1.8);
  });
  ctx.globalAlpha = 1;
}

// ── small parts ─────────────────────────────────────────────────────────────
/** one <text> holding several absolutely placed pieces */
function Multi({ xs, y, texts, size, color = INK, weight = 700, family = ui, opacity = 1, colors: cs }: { xs: number[]; y: number; texts: string[]; size: number; color?: string; weight?: number; family?: string; opacity?: number; colors?: string[] }) {
  if (opacity <= 0.001) return null;
  return (
    <text y={y} textAnchor="middle" fontFamily={family} fontWeight={weight} fontSize={size} fill={color} opacity={opacity}>
      {texts.map((t, i) => (
        <tspan key={i} x={xs[i]} fill={cs ? cs[i] : color}>
          {t}
        </tspan>
      ))}
    </text>
  );
}
function Burst({ x, y, r, glow, uid, opacity = 1 }: { x: number; y: number; r: number; glow: number; uid: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const pts: string[] = [];
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * Math.PI * 2 - Math.PI / 2;
    const rr = k % 2 === 0 ? r : r * 0.46;
    pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`);
  }
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <circle cx={x} cy={y} r={r * 2.6} fill={`url(#${uid}-glow-crimson)`} opacity={glow} />}
      <polygon points={pts.join(' ')} fill={mix('#3a1622', CRIMSON_LIT, glow)} stroke={mix('#6a2436', GOLD_LIT, glow)} strokeWidth={2} />
    </g>
  );
}
function KeyIcon({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  // the tip of the key sits at (x, y), the bow trails to the left
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={-62} cy={0} r={15} fill="none" stroke={GOLD_LIT} strokeWidth={7} />
      <rect x={-48} y={-3.5} width={48} height={7} rx={2} fill={GOLD_LIT} />
      <rect x={-16} y={3} width={6} height={10} fill={GOLD_LIT} />
      <rect x={-6} y={3} width={6} height={7} fill={GOLD_LIT} />
    </g>
  );
}
function LoopArrow({ x, y, r, rot, opacity }: { x: number; y: number; r: number; rot: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={`M${r},0 A${r},${r} 0 1 1 ${r * Math.cos(-0.5)},${r * Math.sin(-0.5)}`} fill="none" stroke={GOLD_LIT} strokeWidth={4} strokeLinecap="round" />
      <path d={`M${r - 8},-4 L${r},6 L${r + 8},-4`} fill="none" stroke={GOLD_LIT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
const SUM_X = (j: number) => 1240 - 40 - (5 - j) * 84; // factor centres in the sky sum
const SUM_Y = 50;
const ROW_A = 'hiddex';
const ROW_B = 'qzxwpv';
const BOXES = [
  { x: 170, name: 'tool call parser' },
  { x: 430, name: 'retry logic' },
  { x: 690, name: 'sandbox' },
];

export function Render({ s }: { s: SceneState }) {
  const v = read(s);
  const t = v.life;
  const ph = phases(v);
  const GT = v.gt;
  const GB = v.gb;
  const H = GB - GT;
  const rv = rungVals(v);
  const harnU = smooth(v.harn);
  const cOp = ph.corridor;

  // door, lamp and fill states per gate
  const lamp4 = (i: number) => (i < 5 ? clamp01(stag(v.lit5, i, 5, 0.6) * (1 - v.qz) + v.relit) : 0);
  const lamp9 = (i: number) => (i < 3 ? v.l9 : stag(v.unlock, i - 3, 3, 0.4));
  const lampOn = (i: number) => clamp01(ph.p4 * lamp4(i) + ph.p5 * rv[i + 1] + ph.p7 * stag(v.bank, i, 7, 0.5) + ph.p9 * lamp9(i));
  const openOf = (i: number) => clamp01(ph.p5 * rv[i + 1] + ph.p9 * lamp9(i));
  const goldOf = (i: number) => clamp01(ph.p7 * stag(v.bank, i, 7, 0.5));
  const crashGlow = clamp01(
    v.crashFlash + ph.p5 * v.rung6 + ph.p7 * stag(v.bank, 6, 7, 0.5) + ph.p9 * clamp01(v.unlock * 1.4 - 0.4) * (1 - v.outro),
  ) * (0.85 + 0.15 * Math.sin(t * 3));
  const lampsOp = clamp01(v.lamps + v.l5) * (1 - harnU);

  // line 3–4 rows
  const rowsOp = v.rows * (1 - smooth(v.ramp)) * (1 - v.l5);
  const rowY = [GT + 122, GT + 188];
  const hlA = clamp01(v.lit5 * 4) * (1 - v.qz) + v.relit;
  const hlB = v.qz * (1 - v.relit);

  // ladder
  const rung6Y = GB + 58;
  const pitch = (580 - rung6Y) / 6;
  const rungY = (k: number) => rung6Y + (6 - k) * pitch;
  const ladOp = (ph.p5 + ph.p7) * (1 - harnU) * (1 - v.l9);

  // gate geometry (gates 1–3 become harness boxes in line 8)
  const gateBox = (i: number) => {
    const g = { x: gx(i) - GW, y: GT - 30, w: GW * 2, h: H + 30 };
    if (i > 2 || harnU <= 0) return g;
    const b = { x: BOXES[i].x - 120, y: 222, w: 240, h: 110 };
    return { x: lerp(g.x, b.x, harnU), y: lerp(g.y, b.y, harnU), w: lerp(g.w, b.w, harnU), h: lerp(g.h, b.h, harnU) };
  };

  // sum in the sky (lines 1–4)
  const sumOp = clamp01(v.f26 * 2) * (1 - v.l5);
  const slideU = smooth(v.slide);

  // ramp (line 4) and stalled ramp (line 9)
  const rampOp = smooth(v.ramp) * (1 - v.l5);
  const rampTop = (x: number) => 590 - (120 * (x - 110)) / 960;
  const stallX = gx(2) + GW + 30; // end of gate 3
  const ramp9Top = (x: number) => {
    const rise = rampTop(Math.min(x, stallX));
    if (x <= stallX) return rise;
    const extra = 590 - rampTop(x) - (590 - rampTop(stallX));
    return rise - extra * clamp01(v.unlock * 1.2);
  };

  // chart (line 6)
  const chartOp = ph.chart;
  const BAR_X = 230;
  const BAR_W = 960;
  const barLen = (n: number) => (n / RAND_BUDGET) * BAR_W;
  const dotsLit = Math.round(v.dots * G_FOUND);

  // harness (line 8)
  const harnOp = harnU;

  const deepest9 = v.l9 < 1 ? Math.min(RAND_DEEPEST, Math.floor(v.l9 * 3.99)) : 3 + Math.floor(clamp01(v.unlock * 1.05) * 3);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-ramp`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1d2531" />
          <stop offset="1" stopColor={GOLD} />
        </linearGradient>
        <linearGradient id={`${UID}-post`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6a7a90" />
          <stop offset="1" stopColor="#2e3846" />
        </linearGradient>
      </defs>

      {/* ── sky: line 0 title ── */}
      <Label x={640} y={96} text="a toy program: a hidden word of six letters" size={30} weight={700} color={SOFT} opacity={v.prog * (1 - v.l1)} />

      {/* ── sky: haystack (line 1) ── */}
      <CanvasLayer state={s} draw={drawHay} x={HV.x} y={HV.y} width={HV.w} height={HV.h} />
      {v.hay * (1 - v.l2) > 0.01 && (
        <g opacity={1 - v.l2}>
          <circle cx={NEEDLE.x} cy={NEEDLE.y} r={4} fill={GOLD_LIT} opacity={v.hay} />
          <circle cx={NEEDLE.x} cy={NEEDLE.y} r={lerp(40, 15, smooth(v.hayGold))} fill="none" stroke={GOLD_LIT} strokeWidth={3} opacity={v.hayGold} />
          <Label x={40} y={150} anchor="start" text="1 string in about 309 million" size={26} weight={700} color={GOLD_LIT} opacity={v.hayLabel} />
        </g>
      )}

      {/* ── sky: the product 26 × … × 26 = 308,915,776 ── */}
      {sumOp > 0.01 && (
        <g opacity={sumOp}>
          <text y={SUM_Y} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={28} fill={SOFT}>
            {[0, 1, 2, 3, 4, 5].map((j) => (
              <tspan key={j} x={SUM_X(j)} fill={mix(SOFT, GOLD_LIT, clamp01(v.sumGlow + slideU * (1 - v.l4)))} opacity={stag(v.f26, j, 6, 0.6)}>
                26
              </tspan>
            ))}
            {[0, 1, 2, 3, 4].map((j) => (
              <tspan key={`x${j}`} x={SUM_X(j) + 42} fill={DIM} opacity={stag(v.f26, j + 1, 6, 0.6)}>
                ×
              </tspan>
            ))}
            <tspan x={1232} fill={DIM} opacity={v.sumB}>
              =
            </tspan>
          </text>
          <Label x={1240} y={118} anchor="end" text={commas(SPACE)} size={72} weight={800} color={INK} opacity={v.sumB} />
          <Stamp x={756} y={98} text="TOY" color={GOLD_LIT} u={v.toyStamp} size={24} rot={-10} />
        </g>
      )}

      {/* ── sky: the random budget (lines 2–3) ── */}
      {v.budget * (1 - v.l4) > 0.01 && (
        <g opacity={v.budget * (1 - v.l4)}>
          <Label x={40} y={112} anchor="start" text={commas(RAND_BUDGET)} size={80} weight={800} color={INK} />
          <Label x={396} y={94} anchor="start" text="seeded random strings" size={26} color={SOFT} opacity={1 - v.fuzzCap} />
          <Label x={396} y={94} anchor="start" text="random tries = fuzzing" size={26} color={GOLD_LIT} opacity={v.fuzzCap} />
          <rect x={40} y={128} width={651} height={6} rx={3} fill="#263040" />
          <rect x={40} y={128} width={651 * v.tried} height={6} rx={3} fill="#aab6c8" />
        </g>
      )}

      {/* ── sky: coverage (line 4) ── */}
      <Label x={40} y={72} anchor="start" text="coverage = how far the run got" size={30} weight={700} color={GOLD_LIT} opacity={v.cov * (1 - v.l5)} />
      <Label x={40} y={116} anchor="start" text="depth = a slope to climb" size={26} color={SOFT} opacity={v.slope * (1 - v.l5)} />

      {/* ── sky: the guided loop (line 5) ── */}
      {ph.p5 > 0.01 && (
        <g opacity={ph.p5}>
          <Label x={40} y={72} anchor="start" text="keep what gets deeper" size={28} weight={700} color={GOLD_LIT} opacity={v.keepL} />
          <Label x={470} y={72} anchor="start" text="mutate one letter" size={28} weight={700} color={SOFT} opacity={clamp01(v.mut)} />
          <LoopArrow x={850} y={62} r={16} rot={t * 140} opacity={v.loop} />
          <Label x={880} y={72} anchor="start" text="repeat" size={28} weight={700} color={GOLD_LIT} opacity={v.loop} />
        </g>
      )}

      {/* ── sky: multiply versus add (line 7) ── */}
      {ph.p7 > 0.01 && (
        <g opacity={ph.p7}>
          <Label x={40} y={74} anchor="start" text={`multiply: 26⁶ = ${commas(SPACE)}`} size={42} weight={800} color={CRIMSON_LIT} opacity={v.mult} />
          <Label x={40} y={128} anchor="start" text="add: 26 + 26 + 26 + 26 + 26 + 26 = 156" size={28} weight={700} color={GREEN_LIT} opacity={v.add} />
          <Label x={1240} y={74} anchor="end" text="the shape, not the measured run" size={24} color={SOFT} opacity={v.shapeL} />
        </g>
      )}

      {/* ── sky: magic value (line 9) ── */}
      {ph.p9 > 0.01 && (
        <g opacity={ph.p9}>
          <Label x={40} y={104} anchor="start" text={`deepest: ${deepest9}`} size={44} weight={800} color={deepest9 >= 6 ? GOLD_LIT : INK} opacity={1 - v.outro} />
          <Label x={gx(3)} y={64} text="magic value (an example)" size={22} color={DIM} opacity={1 - v.outro} />
          <rect x={gx(3) - 96} y={78} width={192} height={38} rx={8} fill="#0b0e13" stroke={clamp01(v.unlock * 3) > 0.5 ? GOLD_LIT : CRIMSON_LIT} strokeWidth={2.5} opacity={1 - v.outro} />
          <Label x={gx(3)} y={106} text="= 7f3a9c1e" size={26} weight={700} family={mono} color={INK} opacity={1 - v.outro} />
        </g>
      )}

      {/* ── the ramp (line 4) ── */}
      {rampOp > 0.01 && (
        <g opacity={rampOp}>
          <path
            d={`M110,590 L${lerp(110, 1070, smooth(v.ramp))},590 L${lerp(110, 1070, smooth(v.ramp))},${rampTop(lerp(110, 1070, smooth(v.ramp)))} Z`}
            fill={`url(#${UID}-ramp)`}
            opacity={0.85}
          />
          <line x1={110} y1={590} x2={1070} y2={590} stroke={DIM} strokeWidth={2} />
          {(() => {
            const u = smooth(v.ramp);
            const ax = lerp(640, 900, u);
            const ay = lerp(rowY[0], rampTop(900) - 26, u);
            const bx = lerp(640, 250, u);
            const by = lerp(rowY[1], rampTop(250) - 26, u);
            return (
              <g opacity={clamp01(u * 2 - 0.6)}>
                <rect x={ax - 128} y={ay - 22} width={256} height={42} rx={10} fill="#11161d" stroke={GOLD_LIT} strokeWidth={2.5} />
                <Label x={ax} y={ay + 8} text="hiddex · depth 5" size={24} weight={700} family={mono} color={GOLD_LIT} />
                <rect x={bx - 128} y={by - 22} width={256} height={42} rx={10} fill="#11161d" stroke={DIM} strokeWidth={2} />
                <Label x={bx} y={by + 8} text="qzxwpv · depth 0" size={24} weight={700} family={mono} color={SOFT} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ── the stalled ramp (line 9) ── */}
      {ph.p9 > 0.01 && (
        <g opacity={ph.p9 * (1 - v.outro * 0.62)}>
          {(() => {
            const xs: number[] = [];
            for (let x = 110; x <= 1070; x += 20) xs.push(x);
            const top = xs.map((x) => `${x},${ramp9Top(x).toFixed(1)}`).join(' L');
            return <path d={`M110,590 L${top} L1070,590 Z`} fill={`url(#${UID}-ramp)`} opacity={0.8} />;
          })()}
          <line x1={110} y1={590} x2={1070} y2={590} stroke={DIM} strokeWidth={2} />
          <Label x={835} y={458} text="stalled at a magic value" size={28} weight={700} color={CRIMSON_LIT} opacity={v.stall * (1 - clamp01(v.unlock * 3))} />
        </g>
      )}
      <Label x={640} y={458} text="REDQUEEN solves magic bytes and checksums" size={28} weight={700} color={GOLD_LIT} opacity={ph.p9 * clamp01(v.unlock * 3)} />

      {/* ── the corridor ── */}
      {cOp > 0.01 && (
        <g opacity={cOp * clamp01(v.draw * 3)}>
          {/* crash site behind gate 6 */}
          <g opacity={stag(v.draw, 6, 7, 1) * (1 - harnU) * (1 - v.outro)}>
            <rect x={CRASH_X - 65} y={GT} width={130} height={H} rx={6} fill="#130a0f" stroke="#5a2232" strokeWidth={2} />
            <rect x={CRASH_X - 71} y={GT - 30} width={142} height={30} rx={4} fill="#3a1a24" stroke="#7a2c42" strokeWidth={1.5} />
            <Label x={CRASH_X} y={GT - 8} text="crash" size={22} weight={800} color={CRIMSON_LIT} />
            <Burst x={CRASH_X} y={GT + 54} r={32} glow={crashGlow} uid={UID} />
          </g>

          {[0, 1, 2, 3, 4, 5].map((i) => {
            const show = stag(v.draw, i, 7, 1);
            if (show <= 0.001) return null;
            const fade = i > 2 ? 1 - harnU : 1;
            if (fade <= 0.001) return null;
            const cx = gx(i);
            const closed = stag(v.close, i, 6, 0.8);
            const open = openOf(i);
            const gold = goldOf(i);
            const doorH = (H - 4) * closed * (1 - open);
            const lit = lampOn(i);
            const b = gateBox(i);
            const morph = i <= 2 ? harnU : 0;
            const gateOp = show * fade * (1 - morph);
            return (
              <g key={i} transform={`translate(0 ${(1 - show) * 24})`}>
                {/* the box this gate becomes */}
                {morph > 0.01 && (
                  <g>
                    <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={lerp(4, 14, morph)} fill="#26303d" stroke={RIM} strokeOpacity={0.6} strokeWidth={2} />
                  </g>
                )}
                <g opacity={gateOp}>
                  {/* light behind an open door */}
                  {open > 0.01 && <rect x={cx - 34} y={GT} width={68} height={H} fill={GOLD_LIT} opacity={0.16 * open} />}
                  {/* door */}
                  {doorH > 0.5 && (
                    <g>
                      <rect x={cx - 34} y={GT + 2} width={68} height={doorH} fill="#202833" stroke="#4a5668" strokeWidth={1.5} />
                      {doorH > 80 && (
                        <rect x={cx - 26} y={GT + 2 + doorH - (H - 4) + 24} width={52} height={42} rx={6} fill="#0d1117" stroke={mix('#4a5668', GOLD_LIT, clamp01(v.x26 * 7 - i) * (1 - slideU))} strokeWidth={2} opacity={closed} />
                      )}
                    </g>
                  )}
                  {gold > 0.01 && <rect x={cx - 34} y={GT + 2} width={68} height={(H - 4) * gold} fill={GOLD} opacity={0.5} />}
                  {/* posts and lintel */}
                  <rect x={cx - GW} y={GT} width={12} height={H} fill={`url(#${UID}-post)`} />
                  <rect x={cx + GW - 12} y={GT} width={12} height={H} fill={`url(#${UID}-post)`} />
                  <rect x={cx - GW - 6} y={GT - 30} width={GW * 2 + 12} height={30} rx={4} fill={SLATE_HI} stroke={RIM} strokeOpacity={0.5} strokeWidth={1.5} />
                  {/* lamp */}
                  {lampsOp > 0.01 && (
                    <g opacity={lampsOp}>
                      {lit > 0.01 && <circle cx={cx} cy={GT - 46} r={26} fill={`url(#${UID}-glow-gold)`} opacity={lit} />}
                      <circle cx={cx} cy={GT - 46} r={11} fill={mix('#28313d', GOLD_LIT, lit)} stroke={mix(DIM, GOLD_LIT, lit)} strokeWidth={2} />
                    </g>
                  )}
                </g>
              </g>
            );
          })}
          {/* gate numbers, one text */}
          <Multi
            xs={[0, 1, 2, 3, 4, 5].map(gx)}
            y={GT - 8}
            texts={['1', '2', '3', '4', '5', '6']}
            size={22}
            color="#eef3f9"
            opacity={clamp01(v.draw * 1.5 - 0.2) * (1 - harnU)}
          />
          {/* what each guard checks: ? → 26 → (× 26 badges) */}
          {(() => {
            const slotY = GT + 26 + 30;
            const q = v.slotQ * (1 - v.f26) * (1 - v.l1 * 0) * (1 - v.l4);
            const n26 = v.f26 * (1 - v.l4) * (1 - clamp01(v.x26 * 40));
            return (
              <g>
                <Multi xs={[0, 1, 2, 3, 4, 5].map(gx)} y={slotY} texts={['?', '?', '?', '?', '?', '?']} size={30} color={SOFT} opacity={q * clamp01(1 - v.x26 * 6)} />
                <text y={slotY - 1} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={26} fill={SOFT} opacity={n26}>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <tspan key={i} x={gx(i)} opacity={stag(v.f26, i, 6, 0.6)}>
                      26
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })()}
          {/* × 26 badges, flying up into the sum */}
          {v.x26 > 0.001 && slideU < 0.999 && (
            <text textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={26} fill={GOLD_LIT}>
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const u = clamp01(v.x26 * 7 - i);
                const k = clamp01(slideU * 1.4 - i * 0.08);
                const x = lerp(gx(i), SUM_X(i), smooth(k));
                const y = lerp(GT + 55, SUM_Y, smooth(k));
                return (
                  <tspan key={i} x={x} y={y} opacity={u * (1 - clamp01(k * 1.3 - 0.3))}>
                    ×26
                  </tspan>
                );
              })}
            </text>
          )}

          {/* line 0: an input lines up over the six gates */}
          {v.tok0 * (1 - v.l1) > 0.01 && (
            <g opacity={1 - v.l1}>
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const u = smooth(clamp01(v.tok0 * 1.6 - i * 0.12));
                const x = lerp(70 + i * 14, gx(i), u);
                return <rect key={i} x={x - 19} y={GB - 72} width={38} height={42} rx={6} fill="#1a2029" stroke={SOFT} strokeWidth={1.5} opacity={clamp01(v.tok0 * 3)} />;
              })}
              <Multi
                xs={[0, 1, 2, 3, 4, 5].map((i) => lerp(70 + i * 14, gx(i), smooth(clamp01(v.tok0 * 1.6 - i * 0.12))))}
                y={GB - 41}
                texts={ROW_B.split('')}
                size={28}
                family={mono}
                color={INK}
                opacity={clamp01(v.tok0 * 3)}
              />
            </g>
          )}
          {/* line 0: a few inputs drift towards gate 1 */}
          {v.pre > 0.01 && v.pre < 2 && (
            <g opacity={clamp01(v.pre * 3) * (1 - clamp01(v.pre - 1))}>
              {[0, 1, 2, 3, 4].map((k) => {
                const u = clamp01(v.pre * 1.3 - k * 0.07);
                return <rect key={k} x={lerp(-30, 96 - k * 9, smooth(u))} y={GT + 70 + k * 30} width={22} height={9} rx={3} fill="#aab6c8" opacity={0.8} />;
              })}
            </g>
          )}

          {/* lines 3–4: two made-up inputs over the gates */}
          {rowsOp > 0.01 && (
            <g opacity={rowsOp}>
              {[ROW_A, ROW_B].map((w, r) => {
                const y = rowY[r];
                const hl = r === 0 ? hlA : hlB;
                const drop = smooth(clamp01(v.rows * 1.4 - r * 0.3));
                const cols = w.split('').map((_, i) => {
                  if (r === 0) return i < 5 ? GOLD_LIT : CRIMSON_LIT;
                  return i === 0 ? CRIMSON_LIT : '#7b8698';
                });
                return (
                  <g key={w} transform={`translate(0 ${(1 - drop) * -20})`} opacity={drop}>
                    {w.split('').map((_, i) => (
                      <rect key={i} x={gx(i) - 20} y={y - 31} width={40} height={42} rx={6} fill="#141a22" stroke={mix('#465264', GOLD_LIT, hl)} strokeWidth={lerp(1.5, 3, hl)} />
                    ))}
                    <Multi xs={[0, 1, 2, 3, 4, 5].map(gx)} y={y} texts={w.split('')} size={28} family={mono} colors={cols} />
                    {/* verdicts at the crash site */}
                    <Cross x={CRASH_X - 38} y={y - 10} r={15} u={v.verdict} opacity={1 - v.depthT} />
                    <Label x={CRASH_X} y={y - 2} text={r === 0 ? 'depth 5' : 'depth 0'} size={26} weight={800} color={r === 0 ? GOLD_LIT : SOFT} opacity={v.depthT} />
                  </g>
                );
              })}
              <Label x={CRASH_X - 39} y={(rowY[0] + rowY[1]) / 2 + 2} text="=" size={40} weight={900} color={GOLD_LIT} opacity={v.same * (1 - v.depthT)} />
              <text textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={22} fill={CRIMSON_LIT} opacity={v.verdict * (1 - v.depthT)}>
                <tspan x={CRASH_X + 30} y={(rowY[0] + rowY[1]) / 2 - 18}>both:</tspan>
                <tspan x={CRASH_X + 30} y={(rowY[0] + rowY[1]) / 2 + 8}>no</tspan>
                <tspan x={CRASH_X + 30} y={(rowY[0] + rowY[1]) / 2 + 34}>crash</tspan>
              </text>
              {/* an execution spark along hiddex once coverage is named */}
              {v.relit > 0.5 &&
                (() => {
                  const cyc = ((t - 70) % 2.4) / 2.4;
                  const x = lerp(150, gx(4) + GW + 16, clamp01(cyc / 0.75));
                  return <circle cx={x} cy={rowY[0] - 42} r={6} fill={GOLD_LIT} opacity={0.9 * bump(cyc / 0.85)} />;
                })()}
            </g>
          )}

          {/* line 2: how far the random strings got */}
          {v.pass1 * (1 - v.l4) > 0.01 && (
            <g opacity={1 - v.l4}>
              <text textAnchor="middle" fontFamily={ui} fontSize={22} fill={INK} opacity={v.pass1}>
                <tspan x={280} y={GB + 38} fontSize={22} fill={SOFT}>about</tspan>
                <tspan x={280} y={GB + 82} fontSize={48} fontWeight={800}>{commas(near(RAND_DEPTHS[1]))}</tspan>
                <tspan x={280} y={GB + 110} fontSize={22} fill={SOFT}>pass 1 letter</tspan>
              </text>
              <text textAnchor="middle" fontFamily={ui} fontSize={22} fill={INK} opacity={v.pass2}>
                <tspan x={440} y={GB + 82} fontSize={48} fontWeight={800}>{commas(RAND_DEPTHS[2])}</tspan>
                <tspan x={440} y={GB + 110} fontSize={22} fill={SOFT}>pass 2</tspan>
              </text>
              <text textAnchor="middle" fontFamily={ui} fontSize={22} fill={INK} opacity={v.pass3}>
                <tspan x={600} y={GB + 82} fontSize={48} fontWeight={800}>{commas(RAND_DEPTHS[3])}</tspan>
                <tspan x={600} y={GB + 110} fontSize={22} fill={SOFT}>pass 3</tspan>
              </text>
              <text textAnchor="middle" fontFamily={ui} fontSize={22} fill={DIM} opacity={v.none}>
                <tspan x={840} y={GB + 82} fontSize={48} fontWeight={800}>{RAND_DEPTHS[4] + RAND_DEPTHS[5]}</tspan>
                <tspan x={840} y={GB + 110} fontSize={22} fill={SOFT}>pass 4 or 5</tspan>
              </text>
              <text textAnchor="end" fontFamily={ui} fontSize={22} fill={CRIMSON_LIT} opacity={v.crash0}>
                <tspan x={1240} y={GB + 82} fontSize={48} fontWeight={800}>{RAND_DEPTHS[6]} crashes</tspan>
                <tspan x={1240} y={GB + 110} fontSize={22}>{`in ${commas(RAND_BUDGET)}`}</tspan>
              </text>
            </g>
          )}

          {/* line 0: guard = one letter check */}
          <Label x={640} y={GB + 60} text="guard = one letter check" size={28} weight={700} color={SOFT} opacity={v.guardL * (1 - v.l1)} />
          {/* line 1: magic value */}
          {v.magic * (1 - v.l2) > 0.01 && (
            <g opacity={v.magic * (1 - v.l2)}>
              <line x1={CRASH_X} y1={GB + 6} x2={CRASH_X} y2={GB + 30} stroke={GOLD_LIT} strokeWidth={2.5} />
              <Label x={1240} y={GB + 62} anchor="end" text="magic value or checksum: must match exactly" size={26} weight={700} color={GOLD_LIT} />
            </g>
          )}

          {/* line 5 & 7: the ladder of kept inputs */}
          {ladOp > 0.01 && (
            <g opacity={ladOp}>
              {v.ladGlow > 0.01 && (
                <rect x={150} y={rung6Y - pitch * 0.8} width={900} height={pitch * 6.9} rx={14} fill={GOLD_LIT} opacity={0.1 * v.ladGlow * (0.8 + 0.2 * Math.sin(t * 3))} />
              )}
              {LADDER.map((rung, k) => {
                const a = clamp01(ph.p5 * rv[k] + ph.p7) / Math.max(0.001, ph.p5 + ph.p7);
                if (a <= 0.01) return null;
                const y = rungY(k);
                const fs = pitch > 30 ? 28 : 24;
                const letters = rung.s.split('').map((ch, i) => (k === 0 ? ch : i < rung.d ? ch : '·'));
                const cols = rung.s.split('').map((_, i) => (k > 0 && i < rung.d ? GOLD_LIT : k === 0 ? SOFT : '#6c778a'));
                return (
                  <g key={k} opacity={a} transform={`translate(${(1 - smooth(a)) * -30} 0)`}>
                    <line x1={150} y1={y - fs * 0.34} x2={gx(Math.max(0, rung.d - 1)) + (rung.d > 0 ? 30 : -30)} y2={y - fs * 0.34} stroke={GOLD} strokeWidth={2} opacity={rung.d > 0 ? 0.35 : 0} />
                    <text y={y} textAnchor="middle" fontFamily={mono} fontWeight={700} fontSize={fs}>
                      {letters.map((ch, i) => (
                        <tspan key={i} x={gx(i)} fill={cols[i]}>
                          {ch}
                        </tspan>
                      ))}
                      <tspan x={CRASH_X} fontFamily={ui} fontSize={22} fontWeight={600} fill={DIM} opacity={ph.p5 > 0.5 ? 1 : 0}>
                        {`run ${commas(rung.at)}`}
                      </tspan>
                    </text>
                  </g>
                );
              })}
              {/* the mutation spinner on the next rung */}
              {v.mut > 0.01 && v.mut < 2 && ph.p5 > 0.5 && (
                <g opacity={clamp01(v.mut * 3) * (1 - clamp01(v.mut - 1))}>
                  <rect x={gx(1) - 22} y={rungY(2) - 26} width={44} height={36} rx={6} fill="none" stroke={GOLD_LIT} strokeWidth={2.5} strokeDasharray="5 4" />
                  <Label x={gx(1)} y={rungY(2)} text={ALPHA[Math.floor(t * 9) % 26]} size={28} weight={700} family={mono} color={GOLD_LIT} />
                  <Label x={gx(0)} y={rungY(2)} text="h" size={28} weight={700} family={mono} color={GOLD_LIT} opacity={0.5} />
                </g>
              )}
            </g>
          )}
        </g>
      )}

      {/* the random rain and the piles */}
      <CanvasLayer state={s} draw={drawRain} x={CV.x} y={CV.y} width={CV.w} height={CV.h} />

      {/* the key (line 9) */}
      {v.key > 0.01 && (
        <KeyIcon
          x={lerp(120, gx(3) - 4, smooth(v.key))}
          y={lerp(GB + 48, GT + 56, smooth(v.key))}
          s={1}
          opacity={clamp01(v.key * 3) * (1 - v.outro * 0.2)}
        />
      )}

      {/* ── the chart (line 6) ── */}
      {chartOp > 0.01 && (
        <g opacity={chartOp}>
          <Label x={40} y={86} anchor="start" text={`${dotsLit} of ${G_FOUND}`} size={64} weight={800} color={GOLD_LIT} opacity={clamp01(v.dots * 8)} />
          <Label x={330} y={84} anchor="start" text="guided campaigns reached the crash" size={28} weight={700} color={SOFT} opacity={clamp01(v.dots * 8)} />
          {Array.from({ length: G_FOUND }, (_, j) => {
            const on = j < dotsLit;
            return (
              <circle
                key={j}
                cx={56 + j * 23.4}
                cy={130}
                r={8}
                fill={on ? GOLD_LIT : '#2a3340'}
                opacity={on ? 0.75 + 0.25 * Math.sin(t * 2.2 + j * 0.7) : 0.6}
              />
            );
          })}
          {/* bars */}
          <Label x={40} y={240} anchor="start" text="median" size={28} weight={700} color={SOFT} opacity={v.medBar} />
          <rect x={BAR_X} y={210} width={barLen(G_MEDIAN) * smooth(v.medBar)} height={44} rx={3} fill={GOLD_LIT} opacity={v.medBar} />
          <Label x={BAR_X + barLen(G_MEDIAN) + 22} y={258} anchor="start" text={commas(G_MEDIAN)} size={72} weight={800} color={GOLD_LIT} opacity={v.medNum} />
          <Label x={BAR_X + barLen(G_MEDIAN) + 232} y={256} anchor="start" text="runs" size={28} color={SOFT} opacity={v.medNum} />
          <Label x={40} y={340} anchor="start" text="worst" size={28} weight={700} color={SOFT} opacity={v.worstBar} />
          <rect x={BAR_X} y={310} width={barLen(G_WORST) * smooth(v.worstBar)} height={44} rx={3} fill={GOLD} opacity={v.worstBar} />
          <Label x={BAR_X + barLen(G_WORST) + 22} y={358} anchor="start" text={commas(G_WORST)} size={72} weight={800} color={GOLD} opacity={v.worstNum} />
          <Label x={BAR_X + barLen(G_WORST) + 232} y={356} anchor="start" text="runs" size={28} color={SOFT} opacity={v.worstNum} />
          <Label x={40} y={462} anchor="start" text="random" size={28} weight={700} color={SOFT} opacity={v.randBar} />
          <rect x={BAR_X} y={406} width={barLen(RAND_BUDGET) * smooth(v.randBar)} height={90} rx={4} fill={CRIMSON} opacity={v.randBar} />
          <Label x={BAR_X + 24} y={476} anchor="start" text={`${commas(RAND_BUDGET)} runs`} size={64} weight={800} color="#fff" opacity={v.randNum} />
          <Label x={BAR_X} y={542} anchor="start" text={`no crash, ${RAND_DEEPEST} letters deep at most`} size={28} weight={700} color={CRIMSON_LIT} opacity={v.randNote} />
        </g>
      )}

      {/* ── the harness (line 8) ── */}
      {harnOp > 0.01 && (
        <g opacity={harnU}>
          {BOXES.map((b, i) => {
            const u = [v.box1, v.box2, v.box3][i];
            return (
              <g key={b.name}>
                <Label x={b.x} y={287} text={b.name} size={26} weight={700} color={INK} opacity={u} />
                <Tick x={b.x + 112} y={222} r={16} u={u} />
                {i < 2 && <path d={`M${b.x + 124},277 L${b.x + 136},277`} stroke={DIM} strokeWidth={3} opacity={harnU} />}
              </g>
            );
          })}
          <path d={`M816,277 L${905},277`} stroke={DIM} strokeWidth={3} strokeDasharray="6 6" opacity={v.model} />
          {/* a coverage light runs through the harness, and stops at the model */}
          {(() => {
            const cyc = (t % 2.6) / 2.6;
            const x = lerp(56, 900, cyc);
            return <circle cx={x} cy={277} r={6} fill={GOLD_LIT} opacity={0.9 * bump(cyc) * clamp01(v.box1 * 2)} />;
          })()}
          <Machine uid={UID} x={1060} y={282} w={280} h={170} label="model" lit={0.12} opacity={v.model} />
          <Label x={1060} y={414} text="model: no code to cover" size={26} weight={700} color={SOFT} opacity={v.noCode} />
          <Label x={1240} y={478} anchor="end" text={v.doubt > 0.5 ? 'neuron coverage: proposed, doubted' : 'neuron coverage: proposed'} size={26} weight={700} color={v.doubt > 0.5 ? CRIMSON_LIT : GOLD_LIT} opacity={v.nTag} />
          <Label x={1240} y={524} anchor="end" text="neuron coverage = neurons a test lights up" size={22} color={DIM} opacity={v.nDef} />
        </g>
      )}

      {/* ── the end: a model waits beyond the corridor ── */}
      {v.outro > 0.01 && (
        <Machine uid={UID} x={1150} y={300} w={170} h={120} label="model" labelSize={24} lit={0.15} opacity={v.outro} windowText="?" windowTextColor="#0c1016" />
      )}
    </g>
  );
}

export const vizScene = () => scene;
