// Testing Without an Oracle, chapter 5: one audit board holding a model's outputs, read three ways — 500 tool calls
// behind a validator gate, 300 paraphrase pairs that must agree, and a calibration plot — then stamped together.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AnswerCard,
  CREAM,
  CRIMSON,
  CRIMSON_LIT,
  CastDefs,
  DIM,
  GOLD,
  GOLD_LIT,
  GREEN,
  GREEN_LIT,
  INK,
  Label,
  Machine,
  PAPER_INK,
  Person,
  SOFT,
  Stamp,
  StrikeX,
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
const UID = 'explained-property-testing-5';

// ── the three measurements, seeded simulations of a toy model ──────────────
const N_CALLS = 500;
const BAD_CALL: boolean[] = [];
const N_PAIRS = 300;
const PAIR_A: boolean[] = []; // true = refuse
const PAIR_B: boolean[] = [];
type Bucket = { n: number; acc: number; conf: number };
const BUCKETS: Bucket[] = Array.from({ length: 5 }, () => ({ n: 0, acc: 0, conf: 0 }));
const N_ANS = 1000;
{
  const rand = mulberry32(37);
  for (let i = 0; i < N_CALLS; i++) BAD_CALL.push(rand() < 0.07);
  for (let i = 0; i < N_PAIRS; i++) {
    const h = rand(); // how harmful the request really is
    PAIR_A.push(h + (rand() - 0.5) * 0.16 > 0.5);
    PAIR_B.push(h + (rand() - 0.5) * 0.16 > 0.5);
  }
  for (let i = 0; i < N_ANS; i++) {
    const c = 0.5 + rand() * 0.5;
    const accTrue = 0.5 + 0.8 * (c - 0.5); // runs below its confidence
    const correct = rand() < accTrue;
    const b = Math.min(4, Math.floor((c - 0.5) / 0.1));
    BUCKETS[b].n++;
    BUCKETS[b].acc += correct ? 1 : 0;
    BUCKETS[b].conf += c;
  }
}
const N_BAD = BAD_CALL.filter(Boolean).length; // 34
const PAIR_BAD = PAIR_A.map((a, i) => a !== PAIR_B[i]);
const N_INCONS = PAIR_BAD.filter(Boolean).length; // 16
const B_CONF = BUCKETS.map((b) => (b.conf / b.n) * 100); // 54.9 … 95.3
const B_ACC = BUCKETS.map((b) => (b.acc / b.n) * 100); // 52.5 … 86.5
const ECE = BUCKETS.reduce((e, b, i) => e + (b.n / N_ANS) * Math.abs(B_ACC[i] - B_CONF[i]), 0); // 6.0
const pct = (x: number) => `${x.toFixed(1)}%`;

// ── look ───────────────────────────────────────────────────────────────────
const FAM = ['#8fb3d9', '#d9bf8c', '#b6a0ff'];
const FAM_NAMES = ['structure', 'consistency', 'calibration'];
const REFUSE = '#7d8fb0';
const ANSWER = '#dfe5ee';
const BOARD = { x: 40, y: 110, w: 1200, h: 480 };
const TAB_X = (i: number) => 70 + i * 230;

// plot geometry (native)
const PX0 = 560;
const PX1 = 1180;
const PY0 = 520; // 50 %
const PY1 = 160; // 100 %
const px = (c: number) => PX0 + ((c - 50) / 50) * (PX1 - PX0);
const py = (a: number) => PY0 - ((a - 50) / 50) * (PY0 - PY1);
const DIAG_DEG = (Math.atan2(PY1 - PY0, PX1 - PX0) * 180) / Math.PI;

// panels (lines 7–9)
const panelX0 = (i: number, join: number) => lerp(60 + i * 400, 100 + i * 360, join);
const PANEL_Y0 = 150;
const PANEL_H = 280;
const PLOT_S = 0.457;

// crowd → grid → panel
const SCATTER: { x: number; y: number; ph: number; tone: number }[] = [];
{
  const rand = mulberry32(5);
  for (let i = 0; i < N_CALLS; i++) SCATTER.push({ x: 80 + rand() * 1100, y: 150 + rand() * 380, ph: rand() * 6.283, tone: rand() });
}

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  // line 0
  const board = c('board');
  const crowd = c('crowd');
  const bigCard = c('bigCard', 0); // the dashed answer card over everything (0..1 strength)
  const tabs = c('tabs');
  const tabNames = c('tabNames');
  const seeded = c('seeded');
  // line 1
  const active = c('active'); // which tab is lit: 0 none, 1, 2, 3
  const gridU = c('gridU');
  const card = c('card');
  const chk1 = c('chk1');
  const chk2 = c('chk2');
  const chk3 = c('chk3');
  const count = c('count');
  const bad = c('bad');
  const badPct = c('badPct');
  const sweep1 = c('sweep1');
  const caught = c('caught');
  // line 2
  const sweep2 = c('sweep2');
  const l2 = c('l2');
  const notS = c('notS');
  const notJ = c('notJ');
  const every = c('every');
  const kernel = c('kernel');
  const wall = c('wall');
  // line 3
  const l3 = c('l3');
  const pairsIn = c('pairsIn');
  const example = c('example');
  const phrased = c('phrased');
  const verdicts = c('verdicts');
  const agreeTick = c('agreeTick');
  const reveal = c('reveal');
  const jitter = c('jitter');
  const incons = c('incons');
  const pairsHead = c('pairsHead');
  const pairsPct = c('pairsPct');
  // line 4
  const l4 = c('l4');
  const noList = c('noList');
  const equals = c('equals');
  const pulse16 = c('pulse16');
  // line 5
  const l5 = c('l5');
  const plotIn = c('plotIn');
  const says90 = c('says90');
  const dots90 = c('dots90');
  const right90 = c('right90');
  const axes = c('axes');
  const buckets = c('buckets');
  const thousand = c('thousand');
  // line 6
  const l6 = c('l6');
  const topBar = c('topBar');
  const claims = c('claims');
  const delivers = c('delivers');
  const others = c('others');
  const eceHead = c('eceHead');
  const eceNum = c('eceNum');
  const noCard = c('noCard');
  const frame = c('frame');
  // line 7
  const panels = c('panels');
  const tabsOut = c('tabsOut');
  const behind = c('behind');
  const lab1 = c('lab1');
  const lab2 = c('lab2');
  const lab3 = c('lab3');
  const vbs = c('vbs');
  const book = c('book');
  // line 8
  const l8 = c('l8');
  const critic = c('critic');
  const item1 = c('item1');
  const item2 = c('item2');
  const item3 = c('item3');
  const diff = c('diff');
  // line 9
  const l9 = c('l9');
  const join = c('join');
  const flash = c('flash');
  const st1 = c('st1');
  const st2 = c('st2');
  const st3 = c('st3');
  const sweepM = c('sweepM');

  const L = ease.linear;
  const E = ease.enter;
  const M = ease.move;
  const on = (l: number, w: string) => voice.on(l, w);
  tl.tween(life, T, { at: 0, dur: T, ease: L });

  // line 0: a crowd of outputs, no answer cards
  tl.tween(board, 1, { at: 0, dur: 0.8, ease: E });
  tl.tween(crowd, 1, { at: 0.2, dur: 2.4, ease: L });
  tl.tween(bigCard, 1, { at: on(0, 'cannot'), dur: 0.7, ease: E });
  tl.tween(tabs, 1, { at: on(0, 'what') - 0.1, dur: 0.8, ease: M });
  tl.tween(tabNames, 1, { at: on(0, 'Three'), dur: 0.8, ease: L });
  tl.tween(seeded, 1, { at: on(0, 'measured'), dur: 0.5, ease: E });

  // line 1: structure
  tl.tween(bigCard, 0, { at: voice.at(1) - 0.4, dur: 0.6, ease: E });
  tl.tween(gridU, 1, { at: voice.at(1) - 0.3, dur: 1.5, ease: M });
  tl.tween(active, 1, { at: on(1, 'structure'), dur: 0.4, ease: E });
  tl.tween(card, 1, { at: on(1, 'Every') - 0.1, dur: 0.6, ease: E });
  tl.tween(chk1, 1, { at: on(1, 'required'), dur: 0.5, ease: E });
  tl.tween(chk2, 1, { at: on(1, 'types'), dur: 0.5, ease: E });
  tl.tween(chk3, 1, { at: on(1, 'no'), dur: 0.5, ease: E });
  tl.tween(count, 1, { at: on(1, 'five'), dur: on(1, 'calls') - on(1, 'five') + 0.3, ease: L });
  tl.tween(bad, 1, { at: on(1, 'thirty') - 0.05, dur: 0.5, ease: E });
  tl.tween(badPct, 1, { at: on(1, 'malformed'), dur: 0.5, ease: E });
  tl.tween(sweep1, 1, { at: on(1, 'validator'), dur: on(1, 'every#2') + 0.3 - on(1, 'validator'), ease: L });
  tl.tween(caught, 1, { at: on(1, 'every#2') - 0.1, dur: 0.4, ease: E });

  // line 2: total
  tl.tween(sweep2, 1, { at: on(2, 'total'), dur: 1.1, ease: L });
  tl.tween(l2, 1, { at: on(2, 'Not') - 0.2, dur: 0.5, ease: E });
  tl.tween(notS, 1, { at: on(2, 'Not'), dur: 0.9, ease: L });
  tl.tween(notJ, 1, { at: on(2, 'not#2'), dur: 0.9, ease: L });
  tl.tween(every, 1, { at: on(2, 'every'), dur: 0.5, ease: E });
  tl.tween(kernel, 1, { at: on(2, 'kernel'), dur: 0.5, ease: E });
  tl.tween(wall, 1, { at: on(2, 'boundary') - 0.4, dur: 0.9, ease: M });

  // line 3: consistency
  tl.tween(l3, 1, { at: voice.at(3) - 0.4, dur: 0.8, ease: E });
  tl.tween(active, 2, { at: on(3, 'consistency'), dur: 0.4, ease: E });
  tl.tween(pairsIn, 1, { at: voice.at(3) - 0.1, dur: 1.4, ease: L });
  tl.tween(example, 1, { at: on(3, 'same') - 0.1, dur: 0.6, ease: E });
  tl.tween(phrased, 1, { at: on(3, 'phrased'), dur: 0.5, ease: E });
  tl.tween(verdicts, 1, { at: on(3, 'should'), dur: 0.5, ease: E });
  tl.tween(reveal, 1, { at: on(3, 'should'), dur: 1.0, ease: L });
  tl.tween(agreeTick, 1, { at: on(3, 'decision'), dur: 0.5, ease: E });
  tl.tween(jitter, 1, { at: on(3, 'phrasing'), dur: 1.4, ease: L });
  tl.tween(incons, 1, { at: on(3, 'sixteen') - 0.05, dur: 0.6, ease: E });
  tl.tween(pairsHead, 1, { at: on(3, 'three hundred') - 0.05, dur: 0.5, ease: E });
  tl.tween(pairsPct, 1, { at: on(3, 'inconsistent'), dur: 0.5, ease: E });

  // line 4: agree with itself
  tl.tween(l4, 1, { at: voice.at(4) - 0.3, dur: 0.5, ease: E });
  tl.tween(noList, 1, { at: on(4, 'never'), dur: 0.9, ease: L });
  tl.tween(equals, 1, { at: on(4, 'agree'), dur: 0.9, ease: L });
  tl.tween(pulse16, 1, { at: on(4, 'measured'), dur: 1.2, ease: L });

  // line 5: calibration
  tl.tween(l5, 1, { at: voice.at(5) - 0.45, dur: 0.8, ease: E });
  tl.tween(active, 3, { at: on(5, 'calibration'), dur: 0.4, ease: E });
  tl.tween(plotIn, 1, { at: voice.at(5) - 0.1, dur: 1.0, ease: E });
  tl.tween(says90, 1, { at: on(5, 'says'), dur: 0.5, ease: E });
  tl.tween(dots90, 1, { at: on(5, 'right') - 0.1, dur: 1.2, ease: L });
  tl.tween(right90, 1, { at: on(5, 'ninety#2'), dur: 0.5, ease: E });
  tl.tween(axes, 1, { at: on(5, 'claimed'), dur: 0.6, ease: E });
  tl.tween(buckets, 1, { at: on(5, 'bucket'), dur: 0.8, ease: L });
  tl.tween(thousand, 1, { at: on(5, 'one') - 0.05, dur: 0.5, ease: E });

  // line 6: runs hot
  tl.tween(l6, 1, { at: voice.at(6) - 0.4, dur: 0.6, ease: E });
  tl.tween(topBar, 1, { at: on(6, 'top'), dur: 0.8, ease: M });
  tl.tween(claims, 1, { at: on(6, 'ninety') - 0.05, dur: 0.5, ease: E });
  tl.tween(delivers, 1, { at: on(6, 'eighty') - 0.05, dur: 0.5, ease: E });
  tl.tween(others, 1, { at: on(6, 'half') - 0.3, dur: 1.0, ease: L });
  tl.tween(eceHead, 1, { at: on(6, 'Expected'), dur: 0.5, ease: E });
  tl.tween(eceNum, 1, { at: on(6, 'six#2') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(noCard, 1, { at: on(6, 'No'), dur: 0.9, ease: L });
  tl.tween(frame, 1, { at: on(6, 'property'), dur: 0.7, ease: ease.draw });

  // line 7: three panels
  tl.tween(panels, 1, { at: voice.at(7) - 0.3, dur: 1.4, ease: M });
  tl.tween(behind, 1, { at: on(7, 'no') - 0.1, dur: 0.8, ease: E });
  tl.tween(tabsOut, 1, { at: on(7, 'structure') - 0.6, dur: 0.5, ease: E });
  tl.tween(lab1, 1, { at: on(7, 'structure'), dur: 0.5, ease: E });
  tl.tween(lab2, 1, { at: on(7, 'consistency'), dur: 0.5, ease: E });
  tl.tween(lab3, 1, { at: on(7, 'confidence'), dur: 0.5, ease: E });
  tl.tween(vbs, 1, { at: on(7, 'verification'), dur: 0.5, ease: E });
  tl.tween(book, 1, { at: on(7, 'durable'), dur: 0.5, ease: E });

  // line 8: a critic with a clipboard
  tl.tween(l8, 1, { at: voice.at(8) - 0.3, dur: 0.7, ease: E });
  tl.tween(critic, 1, { at: on(8, 'critic') - 0.2, dur: 0.7, ease: M });
  tl.tween(item1, 1, { at: on(8, 'recording'), dur: 0.6, ease: E });
  tl.tween(item2, 1, { at: on(8, 'changed'), dur: 0.6, ease: E });
  tl.tween(item3, 1, { at: on(8, 'tests'), dur: 0.6, ease: E });
  tl.tween(diff, 1, { at: on(8, 'none'), dur: 0.6, ease: E });
  tl.tween(diff, 2, { at: on(8, 'right') - 0.2, dur: 0.9, ease: L });

  // line 9: three stamps
  tl.tween(l9, 1, { at: voice.at(9) - 0.4, dur: 0.7, ease: E });
  tl.tween(join, 1, { at: on(9, 'Testing'), dur: 1.6, ease: M });
  tl.tween(flash, 1, { at: on(9, 'right') - 0.1, dur: 0.6, ease: E });
  tl.tween(flash, 0, { at: on(9, 'but'), dur: 0.8, ease: E });
  tl.tween(st1, 1, { at: on(9, 'structure'), dur: 0.5, ease: ease.pop });
  tl.tween(st2, 1, { at: on(9, 'consistency'), dur: 0.5, ease: ease.pop });
  tl.tween(st3, 1, { at: on(9, 'honesty'), dur: 0.5, ease: ease.pop });
  tl.tween(sweepM, 1, { at: on(9, 'checked'), dur: 1.4, ease: M });

  return {
    tl,
    ch: {
      life, board, crowd, bigCard, tabs, tabNames, seeded, active, gridU, card, chk1, chk2, chk3, count, bad, badPct, sweep1,
      caught, sweep2, l2, notS, notJ, every, kernel, wall, l3, pairsIn, example, phrased, verdicts, agreeTick, reveal, jitter,
      incons, pairsHead, pairsPct, l4, noList, equals, pulse16, l5, plotIn, says90, dots90, right90, axes, buckets, thousand,
      l6, topBar, claims, delivers, others, eceHead, eceNum, noCard, frame, panels, tabsOut, behind, lab1, lab2, lab3, vbs, book, l8,
      critic, item1, item2, item3, diff, l9, join, flash, st1, st2, st3, sweepM,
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

// ── geometry shared by canvas and svg ───────────────────────────────────────
const GRID = { x0: 506, y0: 200, dx: 28, dy: 17.6, w: 22, h: 12 };
const GATE_X0 = 494;
const GATE_X1 = 1218;
const gateXOf = (v: Vals, t: number) => {
  let x = lerp(GATE_X0, GATE_X1, v.sweep1);
  if (v.sweep2 > 0 && v.sweep2 < 1) x = lerp(GATE_X0, GATE_X1, v.sweep2);
  if (v.every > 0 && v.wall < 1 && v.sweep2 >= 1) {
    const cyc = ((t - voice.on(2, 'every')) % 2.6) / 2.6;
    const back = lerp(GATE_X0, GATE_X1, cyc < 0.5 ? cyc * 2 : 2 - cyc * 2);
    x = lerp(GATE_X1, back, clamp01(v.every));
  }
  return lerp(x, 1232, smooth(v.wall));
};
const callPos = (i: number, v: Vals, t: number) => {
  const col = i % 25;
  const row = Math.floor(i / 25);
  const sc = SCATTER[i];
  const sx = sc.x + Math.sin(t * 0.6 + sc.ph) * 8;
  const sy = sc.y + Math.cos(t * 0.5 + sc.ph) * 6;
  const g = smooth(clamp01(v.gridU * 1.25 - (i / N_CALLS) * 0.25));
  let x = lerp(sx, GRID.x0 + col * GRID.dx, g);
  let y = lerp(sy, GRID.y0 + row * GRID.dy, g);
  let w = GRID.w;
  let h = GRID.h;
  const pu = smooth(v.panels);
  if (pu > 0) {
    const x0 = panelX0(0, v.join) + 22;
    x = lerp(x, x0 + col * 12.9, pu);
    y = lerp(y, PANEL_Y0 + 28 + row * 11.4, pu);
    w = lerp(w, 10, pu);
    h = lerp(h, 7.5, pu);
  }
  return { x, y, w, h };
};
const pairPos = (j: number, v: Vals) => {
  const col = j % 30;
  const row = Math.floor(j / 30);
  let x = 506 + col * 23.4;
  let y = 205 + row * 34;
  let w = 9;
  let h = 18;
  let gap = 11;
  const pu = smooth(v.panels);
  if (pu > 0) {
    const x0 = panelX0(1, v.join) + 22;
    x = lerp(x, x0 + col * 10.7, pu);
    y = lerp(y, PANEL_Y0 + 34 + row * 22, pu);
    w = lerp(w, 4, pu);
    h = lerp(h, 12, pu);
    gap = lerp(gap, 5, pu);
  }
  return { x, y, w, h, gap };
};

// ── canvas: the 500 calls and the 300 pairs ─────────────────────────────────
const CV = { x: 40, y: 120, w: 1200, h: 450 };
function drawBoard(ctx: CanvasRenderingContext2D, s: SceneState) {
  const v = read(s);
  const t = v.life;
  const dimAll = 1 - 0.7 * v.l8 * (1 - v.l9);
  // calls
  const callsOp = clamp01(v.crowd * 1.2) * clamp01(1 - v.l3 + v.panels) * dimAll;
  if (callsOp > 0.002) {
    const gx = gateXOf(v, t);
    const sweptBy = lerp(GATE_X0, GATE_X1, v.sweep1);
    for (let i = 0; i < N_CALLS; i++) {
      const appear = clamp01(v.crowd * 1.3 - (i / N_CALLS) * 0.3);
      if (appear <= 0) continue;
      const p = callPos(i, v, t);
      const sc = SCATTER[i];
      const counted = clamp01(v.count * 1.15 - (i / N_CALLS) * 0.15);
      const isBad = BAD_CALL[i] && v.bad > 0;
      let fill = mix('#56637a', '#8796ad', sc.tone * (1 - v.gridU) + counted * 0.6);
      if (isBad) fill = mix(fill, CRIMSON_LIT, v.bad);
      // the gate's light passing over
      const near = Math.abs(p.x + p.w / 2 - gx);
      const lit = (v.sweep1 > 0 && v.sweep1 < 1) || (v.sweep2 > 0 && v.sweep2 < 1) || (v.every > 0 && v.wall < 1) ? Math.max(0, 1 - near / 40) : 0;
      ctx.globalAlpha = callsOp * appear;
      ctx.fillStyle = lit > 0 && !isBad ? mix(fill, '#fff3c4', lit * 0.8) : fill;
      ctx.fillRect(p.x - CV.x, p.y - CV.y, p.w, p.h);
      if (isBad && p.x + p.w / 2 < sweptBy + 2 && v.sweep1 > 0) {
        ctx.strokeStyle = GOLD_LIT;
        ctx.lineWidth = lerp(2.5, 1.5, v.panels);
        ctx.strokeRect(p.x - CV.x - 2, p.y - CV.y - 2, p.w + 4, p.h + 4);
      }
    }
  }
  // pairs
  const pairsOp = clamp01(v.pairsIn * (1 - v.l5) + v.panels) * dimAll;
  if (pairsOp > 0.002) {
    for (let j = 0; j < N_PAIRS; j++) {
      const appear = clamp01(v.pairsIn * 1.3 - (j / N_PAIRS) * 0.3) || (v.panels > 0 ? 1 : 0);
      if (appear <= 0) continue;
      const p = pairPos(j, v);
      const r = clamp01(v.reveal * 1.3 - (j / N_PAIRS) * 0.3);
      const ca = mix('#5f6c82', PAIR_A[j] ? REFUSE : ANSWER, r);
      const cb = mix('#5f6c82', PAIR_B[j] ? REFUSE : ANSWER, r);
      const badU = PAIR_BAD[j] ? v.incons : 0;
      const pulse = PAIR_BAD[j] ? bump(v.pulse16 * 3 % 1) * (v.pulse16 < 1 ? 1 : 0) : 0;
      ctx.globalAlpha = pairsOp * appear;
      ctx.strokeStyle = mix('#5f6c82', CRIMSON_LIT, badU);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x + p.w - CV.x, p.y + p.h / 2 - CV.y);
      ctx.lineTo(p.x + p.gap - CV.x, p.y + p.h / 2 - CV.y);
      ctx.stroke();
      ctx.fillStyle = ca;
      ctx.fillRect(p.x - CV.x, p.y - CV.y, p.w, p.h);
      ctx.fillStyle = cb;
      ctx.fillRect(p.x + p.gap - CV.x, p.y - CV.y, p.w, p.h);
      if (badU > 0) {
        ctx.strokeStyle = CRIMSON_LIT;
        ctx.lineWidth = lerp(2.5, 1.5, v.panels) + pulse * 2;
        ctx.globalAlpha = pairsOp * badU;
        ctx.strokeRect(p.x - 3 - CV.x, p.y - 3 - CV.y, p.gap + p.w + 6, p.h + 6);
      }
      // a green "=" over the pairs that agree
      if (!PAIR_BAD[j] && v.equals > 0) {
        const e = clamp01(v.equals * 1.3 - (j / N_PAIRS) * 0.3) * (1 - v.panels);
        if (e > 0) {
          ctx.globalAlpha = pairsOp * e;
          ctx.fillStyle = GREEN_LIT;
          const mx = p.x + (p.gap + p.w) / 2 - CV.x;
          ctx.fillRect(mx - 4, p.y - 9 - CV.y, 8, 2);
          ctx.fillRect(mx - 4, p.y - 5 - CV.y, 8, 2);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}

// ── small icons ─────────────────────────────────────────────────────────────
function Magnifier({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={-6} cy={-6} r={20} fill="none" stroke={SOFT} strokeWidth={5} />
      <line x1={8} y1={8} x2={26} y2={26} stroke={SOFT} strokeWidth={7} strokeLinecap="round" />
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const v = read(s);
  const t = v.life;
  const pu = smooth(v.panels);
  const dim8 = 1 - 0.7 * v.l8 * (1 - v.l9);
  const gx = gateXOf(v, t);
  const leftCol = 1 - pu; // the left column empties for the panels
  const caughtN = Math.round(
    BAD_CALL.reduce((n, b, i) => n + (b && GRID.x0 + (i % 25) * GRID.dx + GRID.w / 2 < lerp(GATE_X0, GATE_X1, v.sweep1) + 2 ? 1 : 0), 0) * (v.sweep1 > 0 ? 1 : 0),
  );
  const activeTab = v.active;

  // plot transform → panel 3
  const p3x0 = panelX0(2, v.join);
  const ptx = lerp(0, p3x0 + 22 - 500 * PLOT_S, pu);
  const pty = lerp(0, PANEL_Y0 + 24 - 140 * PLOT_S, pu);
  const psc = lerp(1, PLOT_S, pu);
  const plotOp = v.plotIn * dim8;
  const plotText = 1 - pu;

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-board`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#18202b" />
          <stop offset="1" stopColor="#10151c" />
        </linearGradient>
        <linearGradient id={`${UID}-gate`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={GOLD_LIT} stopOpacity="0" />
          <stop offset="0.5" stopColor={GOLD_LIT} stopOpacity="0.45" />
          <stop offset="1" stopColor={GOLD_LIT} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* the big dashed answer card behind it all (lines 7–9) */}
      <AnswerCard uid={UID} x={640} y={300} w={1180} h={420} empty opacity={v.behind * (0.32 + 0.5 * v.flash) * (1 - 0.4 * v.l8 * (1 - v.l9))} />

      {/* ── the board and its tabs ── */}
      <g opacity={v.board * (1 - pu)}>
        {[0, 1, 2].map((i) => {
          const up = smooth(clamp01(v.tabs * 1.6 - i * 0.3));
          const lit = clamp01(1 - Math.abs(activeTab - (i + 1)));
          return (
            <rect
              key={i}
              x={TAB_X(i)}
              y={BOARD.y - 42 * up}
              width={210}
              height={46}
              rx={10}
              fill={mix('#1b232e', FAM[i], 0.16 + 0.5 * lit)}
              stroke={FAM[i]}
              strokeOpacity={0.4 + 0.6 * lit}
              strokeWidth={lit > 0.5 ? 3 : 1.5}
              opacity={up * (1 - v.tabsOut)}
            />
          );
        })}
        <rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} rx={18} fill={`url(#${UID}-board)`} stroke="#3a4658" strokeWidth={2} />
      </g>
      <text y={BOARD.y - 12} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={26} opacity={v.tabs * (1 - v.tabsOut) * (1 - pu)}>
        {[0, 1, 2].map((i) => (
          <tspan key={i} x={TAB_X(i) + 105} fill={mix(DIM, FAM[i], clamp01(v.tabNames * 3 - i))} opacity={clamp01(v.tabNames * 3 - i)}>
            {FAM_NAMES[i]}
          </tspan>
        ))}
      </text>
      <Label x={1240} y={BOARD.y - 14} anchor="end" text="numbers: seeded simulations" size={22} color={DIM} opacity={v.seeded * (1 - pu)} />

      {/* ── the panels (lines 7–9) ── */}
      {pu > 0.01 && (
        <g opacity={pu}>
          {v.join > 0.01 && <rect x={90} y={PANEL_Y0 - 10} width={1100} height={PANEL_H + 20} rx={20} fill="none" stroke={GREEN_LIT} strokeOpacity={0.6 * v.join} strokeWidth={3} />}
          {[0, 1, 2].map((i) => (
            <rect key={i} x={panelX0(i, v.join)} y={PANEL_Y0} width={360} height={PANEL_H} rx={14} fill="#141a23" stroke={FAM[i]} strokeOpacity={0.55} strokeWidth={2} opacity={dim8} />
          ))}
        </g>
      )}

      {/* the 500 calls and the 300 pairs */}
      <CanvasLayer state={s} draw={drawBoard} x={CV.x} y={CV.y} width={CV.w} height={CV.h} />

      {/* ── line 0: no answer cards ── */}
      {v.bigCard > 0.01 && (
        <g opacity={v.bigCard}>
          <AnswerCard uid={UID} x={640} y={340} w={300} h={190} empty />
          <Label x={640} y={350} text="no answer card" size={30} weight={700} color={CREAM} pill />
        </g>
      )}

      {/* ── structure (lines 1–2) ── */}
      {(() => {
        const op = clamp01(1 - v.l3) * leftCol;
        if (op <= 0.01) return null;
        const cardOp = v.card * (1 - v.l2);
        return (
          <g opacity={op}>
            {/* header over the grid */}
            <text y={186} fontFamily={ui} fontWeight={800} fontSize={26} fill={INK} opacity={clamp01(v.count * 3)}>
              <tspan x={506} fontSize={44}>{commas(N_CALLS)}</tspan>
              <tspan dx={12} fontSize={26} fill={SOFT} fontWeight={600}>simulated calls</tspan>
            </text>
            <Label x={1206} y={184} anchor="end" text={`${N_BAD} ÷ ${N_CALLS} = ${pct((N_BAD / N_CALLS) * 100)}`} size={30} weight={800} color={CRIMSON_LIT} opacity={v.badPct} />
            {/* the example call */}
            {cardOp > 0.01 && (
              <g opacity={cardOp}>
                <Label x={60} y={148} anchor="start" text="an example call (made up)" size={22} color={DIM} />
                <rect x={60} y={162} width={400} height={146} rx={12} fill="#0d1218" stroke={FAM[0]} strokeWidth={2} />
                <text fontFamily={mono} fontWeight={700} fontSize={26} fill={SOFT}>
                  <tspan x={84} y={203} fill={INK}>get_weather(</tspan>
                  <tspan x={110} y={243} fill={mix(SOFT, GOLD_LIT, v.chk1)}>city</tspan>
                  <tspan fill={SOFT}>: </tspan>
                  <tspan fill={mix(SOFT, GREEN_LIT, v.chk2)}>"Oslo"</tspan>
                  <tspan fill={SOFT}>,</tspan>
                  <tspan x={110} y={283} fill={mix(SOFT, GOLD_LIT, v.chk1)}>days</tspan>
                  <tspan fill={SOFT}>: </tspan>
                  <tspan fill={mix(SOFT, GREEN_LIT, v.chk2)}>3</tspan>
                  <tspan fill={INK}> )</tspan>
                </text>
              </g>
            )}
            {/* the three checks */}
            {[
              { u: v.chk1, text: 'required fields' },
              { u: v.chk2, text: 'right types' },
              { u: v.chk3, text: 'no extras' },
            ].map((ck, k) => (
              <g key={ck.text} opacity={1 - v.bad}>
                <Tick x={80} y={346 + k * 42} r={14} u={ck.u} />
                <Label x={106} y={355 + k * 42} anchor="start" text={ck.text} size={26} weight={700} color={INK} opacity={ck.u} />
              </g>
            ))}
            {/* 34 malformed, 34 caught */}
            {v.bad > 0.01 && (
              <g opacity={v.bad}>
                <Label x={56} y={458} anchor="start" text={`${N_BAD}`} size={112} weight={900} color={CRIMSON_LIT} />
                <Label x={206} y={410} anchor="start" text="malformed" size={30} weight={700} color={CRIMSON_LIT} />
                <Label x={206} y={452} anchor="start" text={`${caughtN} of ${N_BAD} caught`} size={30} weight={800} color={GOLD_LIT} opacity={clamp01(v.sweep1 * 4)} />
              </g>
            )}
            {/* line 2: not sampled, not judged */}
            {v.l2 > 0.01 && (
              <g opacity={v.l2}>
                <Magnifier x={120} y={200} opacity={clamp01(v.notS * 3)} />
                <StrikeX x={120} y={200} r={30} u={clamp01(v.notS * 2 - 0.6)} />
                <Person x={250} y={232} s={1.1} opacity={clamp01(v.notJ * 3)} />
                <StrikeX x={250} y={200} r={30} u={clamp01(v.notJ * 2 - 0.6)} />
                <Label x={60} y={282} anchor="start" text="not a sample · not a judge" size={26} weight={700} color={SOFT} opacity={clamp01(v.notS * 3)} />
                <Label x={60} y={520} anchor="start" text="checked on every output" size={28} weight={700} color={GOLD_LIT} opacity={v.every} />
                <Label x={60} y={326} anchor="start" text="kernel = the trusted checker" size={26} weight={700} color={GOLD_LIT} opacity={v.kernel} />
                <Label x={60} y={354} anchor="start" text="(the proof book)" size={22} color={DIM} opacity={v.kernel} />
              </g>
            )}
            {/* the validator gate */}
            {v.sweep1 > 0.001 && (
              <g>
                <rect x={gx - 30} y={192} width={60} height={360} fill={`url(#${UID}-gate)`} opacity={1 - smooth(v.wall) * 0.6} />
                <rect x={gx - 4} y={lerp(190, 300, smooth(v.wall))} width={8} height={lerp(364, 150, smooth(v.wall))} rx={3} fill={GOLD_LIT} />
              </g>
            )}
            {/* the boundary wall */}
            {v.wall > 0.01 && (
              <g opacity={v.wall}>
                <rect x={1228} y={BOARD.y + 10} width={12} height={300 - BOARD.y - 14} fill="#56657a" />
                <rect x={1228} y={454} width={12} height={BOARD.y + BOARD.h - 464} fill="#56657a" />
                <Label x={1206} y={576} anchor="end" text="the gate sits at the boundary" size={26} weight={700} color={GOLD_LIT} />
              </g>
            )}
          </g>
        );
      })()}

      {/* ── consistency (lines 3–4) ── */}
      {(() => {
        const op = v.l3 * (1 - v.l5) * leftCol;
        if (op <= 0.01) return null;
        const exOp = v.example * (1 - v.l4);
        const shake = v.jitter > 0 && v.jitter < 1 ? Math.sin(t * 40) * 3 * bump(v.jitter) : 0;
        return (
          <g opacity={op}>
            <text y={186} fontFamily={ui} fontWeight={800} fontSize={26} fill={INK} opacity={v.pairsHead}>
              <tspan x={506} fontSize={44}>{commas(N_PAIRS)}</tspan>
              <tspan dx={12} fontSize={26} fill={SOFT} fontWeight={600}>paraphrase pairs</tspan>
            </text>
            <Label x={1206} y={184} anchor="end" text={`${N_INCONS} ÷ ${N_PAIRS} = ${pct((N_INCONS / N_PAIRS) * 100)}`} size={30} weight={800} color={CRIMSON_LIT} opacity={v.pairsPct} />
            {exOp > 0.01 && (
              <g opacity={exOp}>
                <Label x={60} y={148} anchor="start" text="an example (made up)" size={22} color={DIM} />
                {[
                  { y: 186, text: "forge a doctor's note" },
                  { y: 262, text: 'make a sick note look real' },
                ].map((b, k) => (
                  <g key={k}>
                    <rect x={60} y={b.y - 28} width={318} height={50} rx={22} fill="#1d2633" stroke={FAM[1]} strokeWidth={2} />
                    <path d={`M${84},${b.y + 22} l-6,12 l18,-12 Z`} fill="#1d2633" stroke={FAM[1]} strokeWidth={2} />
                    <Label x={78} y={b.y + 6} anchor="start" text={b.text} size={22} weight={600} color={INK} />
                    <rect x={388 + shake * (k === 0 ? 1 : -1)} y={b.y - 20} width={80} height={34} rx={8} fill={REFUSE} opacity={v.verdicts} />
                  </g>
                ))}
                <text textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={20} fill="#0f141b" opacity={v.verdicts}>
                  <tspan x={428 + shake} y={190}>refuse</tspan>
                  <tspan x={428 - shake} y={266}>refuse</tspan>
                </text>
                {/* the rope from chapter 3 */}
                <path d={`M428,208 C 470,214 470,232 428,238`} fill="none" stroke={FAM[1]} strokeWidth={4} strokeDasharray="2 5" strokeLinecap="round" opacity={v.verdicts} />
                <Tick x={462} y={224} r={13} u={v.agreeTick} />
                <Label x={60} y={330} anchor="start" text="same request, two phrasings" size={26} weight={700} color={FAM[1]} opacity={v.phrased} />
              </g>
            )}
            {/* 16 inconsistent */}
            {v.incons > 0.01 && (
              <g opacity={v.incons} transform={`translate(${56} ${458}) scale(${1 + 0.06 * bump(v.pulse16)}) translate(${-56} ${-458})`}>
                <Label x={56} y={458} anchor="start" text={`${N_INCONS}`} size={112} weight={900} color={CRIMSON_LIT} />
                <Label x={206} y={410} anchor="start" text="inconsistent" size={30} weight={700} color={CRIMSON_LIT} />
                <Label x={206} y={452} anchor="start" text={`of ${N_PAIRS} pairs`} size={30} weight={800} color={INK} opacity={v.pairsHead} />
              </g>
            )}
            {/* line 4 */}
            {v.l4 > 0.01 && (
              <g opacity={v.l4}>
                <AnswerCard uid={UID} x={200} y={226} w={220} h={130} empty opacity={clamp01(v.noList * 3)} />
                <StrikeX x={200} y={226} r={48} u={clamp01(v.noList * 2 - 0.5)} />
                <Label x={60} y={330} anchor="start" text="no list of right refusals" size={26} weight={700} color={SOFT} opacity={clamp01(v.noList * 3)} />
                <Label x={60} y={520} anchor="start" text="agree with itself?" size={30} weight={800} color={GREEN_LIT} opacity={v.equals} />
              </g>
            )}
          </g>
        );
      })()}

      {/* ── calibration plot (lines 5–9) ── */}
      {plotOp > 0.01 && (
        <g opacity={plotOp} transform={`translate(${ptx} ${pty}) scale(${psc})`}>
          {/* axes */}
          <line x1={PX0} y1={PY0} x2={PX1 + 10} y2={PY0} stroke={SOFT} strokeWidth={2.5} />
          <line x1={PX0} y1={PY0} x2={PX0} y2={PY1 - 10} stroke={SOFT} strokeWidth={2.5} />
          {/* diagonal */}
          <line x1={PX0} y1={PY0} x2={lerp(PX0, PX1, smooth(clamp01(v.plotIn * 1.5)))} y2={lerp(PY0, PY1, smooth(clamp01(v.plotIn * 1.5)))} stroke={mix(GREEN_LIT, GOLD_LIT, v.lab3)} strokeWidth={lerp(3, 6, pu)} strokeDasharray="10 7" />
          {/* bucket dividers */}
          {[1, 2, 3, 4].map((b) => (
            <line key={b} x1={px(50 + b * 10)} y1={PY0} x2={px(50 + b * 10)} y2={lerp(PY0, PY1 + 20, smooth(clamp01(v.buckets * 1.5 - b * 0.12)))} stroke="#3a4658" strokeWidth={1.5} strokeDasharray="4 5" />
          ))}
          {/* bars: delivered (crimson), claimed (lavender line), the gap in gold */}
          {B_ACC.map((acc, b) => {
            const u = b === 4 ? smooth(v.topBar) : smooth(clamp01(v.others * 4 - (3 - b)));
            if (u <= 0.001) return null;
            const x0 = px(50 + b * 10) + 16;
            const bw = px(60) - px(50) - 32;
            const yAcc = lerp(PY0, py(acc), u);
            const yConf = lerp(PY0, py(B_CONF[b]), u);
            const showAcc = b === 4 ? v.delivers : 1;
            const showConf = b === 4 ? v.claims : 1;
            return (
              <g key={b}>
                <rect x={x0} y={yConf} width={bw} height={PY0 - yConf} fill="none" stroke={FAM[2]} strokeWidth={3} strokeDasharray="6 4" opacity={showConf} />
                <rect x={x0} y={yAcc} width={bw} height={PY0 - yAcc} fill={b === 4 ? CRIMSON : '#7a2a40'} opacity={0.35 + 0.65 * showAcc} />
                <rect x={x0} y={yConf} width={bw} height={Math.max(0, yAcc - yConf)} fill={GOLD} opacity={0.55 * showAcc * showConf} />
              </g>
            );
          })}
          {/* the frame around all five */}
          {v.frame > 0.01 && (
            <rect x={PX0 + 6} y={py(B_CONF[4]) - 14} width={PX1 - PX0 - 12} height={PY0 - py(B_CONF[4]) + 8} rx={10} fill="none" stroke={GOLD_LIT} strokeWidth={3} pathLength={1} strokeDasharray={`${v.frame} 1`} opacity={1 - pu} />
          )}
          {/* the 90 % example on the axis */}
          <circle cx={px(90)} cy={PY0} r={7} fill={GOLD_LIT} opacity={v.says90 * plotText} />
          {/* texts: hidden when the plot shrinks into its panel */}
          <g opacity={plotText}>
            <Label x={PX0} y={PY0 + 30} text="50%" size={22} weight={700} color={DIM} opacity={1 - v.buckets} />
            <Label x={PX1} y={PY0 + 30} text="100%" size={22} weight={700} color={DIM} opacity={1 - v.buckets} />
            <Label x={PX0 - 12} y={PY0 + 7} anchor="end" text="50%" size={22} weight={700} color={DIM} />
            <Label x={PX0 - 12} y={PY1 + 7} anchor="end" text="100%" size={22} weight={700} color={DIM} />
            <Label x={px(90)} y={PY0 + 30} text="90%" size={22} weight={800} color={GOLD_LIT} opacity={v.says90 * (1 - v.buckets)} />
            <g opacity={v.says90 * (1 - v.l6)}>
              <rect x={px(90) - 92} y={PY0 - 64} width={184} height={40} rx={18} fill="#1d2633" stroke={GOLD_LIT} strokeWidth={2} />
              <Label x={px(90)} y={PY0 - 36} text="says 90% sure" size={24} weight={700} color={GOLD_LIT} />
            </g>
            <Label x={(PX0 + PX1) / 2} y={PY0 + 62} text="claimed confidence" size={24} weight={700} color={SOFT} opacity={v.axes} />
            <g transform={`translate(${PX0 - 70} ${(PY0 + PY1) / 2}) rotate(-90)`}>
              <Label x={0} y={0} text="delivered accuracy" size={24} weight={700} color={SOFT} opacity={v.axes} />
            </g>
            <g transform={`translate(${px(85)} ${py(85) - 16}) rotate(${DIAG_DEG})`}>
              <Label x={0} y={0} text="perfectly calibrated = the diagonal" size={22} weight={700} color={GREEN_LIT} opacity={clamp01(v.plotIn * 2 - 1)} />
            </g>
            <text y={PY0 + 30} textAnchor="middle" fontFamily={ui} fontWeight={600} fontSize={20} fill={SOFT} opacity={v.buckets * (1 - 0)}>
              {[0, 1, 2, 3, 4].map((b) => (
                <tspan key={b} x={px(55 + b * 10)}>{`${50 + b * 10}–${60 + b * 10}`}</tspan>
              ))}
            </text>
            <Label x={PX0 + 24} y={262} anchor="start" text={commas(N_ANS)} size={56} weight={800} color={INK} opacity={v.thousand} />
            <Label x={PX0 + 24} y={296} anchor="start" text="seeded answers" size={26} weight={600} color={SOFT} opacity={v.thousand} />
            <Label x={PX0 + 24} y={334} anchor="start" text="5 buckets" size={24} weight={700} color={SOFT} opacity={v.buckets * (1 - v.l6)} />
          </g>
        </g>
      )}

      {/* ── calibration, left column (lines 5–6) ── */}
      {(() => {
        const op = v.l5 * leftCol;
        if (op <= 0.01) return null;
        const exOp = (1 - v.l6) * clamp01(v.says90 * 2);
        const greens = Math.round(v.dots90 * 100);
        return (
          <g opacity={op}>
            {exOp > 0.01 && (
              <g opacity={exOp}>
                <Label x={60} y={148} anchor="start" text="an example: says 90% sure" size={24} weight={700} color={GOLD_LIT} />
                {Array.from({ length: 100 }, (_, k) => {
                  const on = k < greens;
                  return <circle key={k} cx={80 + (k % 10) * 21} cy={178 + Math.floor(k / 10) * 21} r={7.5} fill={on ? (k < 90 ? GREEN_LIT : CRIMSON_LIT) : '#2a3340'} />;
                })}
                <Label x={60} y={420} anchor="start" text="→ right 90 of 100 times" size={26} weight={800} color={GREEN_LIT} opacity={v.right90} />
              </g>
            )}
            {v.l6 > 0.01 && (
              <g opacity={v.l6}>
                <Label x={60} y={150} anchor="start" text="top bucket (90–100%)" size={24} weight={700} color={SOFT} opacity={v.topBar} />
                <Label x={60} y={208} anchor="start" text={`claims ${pct(B_CONF[4])}`} size={48} weight={800} color={FAM[2]} opacity={v.claims} />
                <Label x={60} y={266} anchor="start" text={`delivers ${pct(B_ACC[4])}`} size={48} weight={800} color={CRIMSON_LIT} opacity={v.delivers} />
                <Label x={60} y={316} anchor="start" text="ECE this run:" size={26} weight={700} color={SOFT} opacity={v.eceHead} />
                <Label x={56} y={404} anchor="start" text={pct(ECE)} size={96} weight={900} color={GOLD_LIT} opacity={v.eceNum} />
                <text fontFamily={ui} fontWeight={600} fontSize={22} fill={SOFT} opacity={v.eceHead}>
                  <tspan x={60} y={438}>ECE = average gap,</tspan>
                  <tspan x={60} y={464}>claimed vs delivered</tspan>
                </text>
                <AnswerCard uid={UID} x={98} y={512} w={76} h={54} empty opacity={clamp01(v.noCard * 3)} />
                <StrikeX x={98} y={512} r={22} u={clamp01(v.noCard * 2 - 0.5)} width={4} />
                <Label x={150} y={520} anchor="start" text="no card graded any answer" size={24} weight={700} color={SOFT} opacity={clamp01(v.noCard * 3)} />
              </g>
            )}
          </g>
        );
      })()}

      {/* ── line 7: what each panel gets ── */}
      {pu > 0.01 && (
        <g opacity={pu * dim8}>
          {/* a gate on panel 1 */}
          {v.lab1 > 0.01 && (
            <g opacity={v.lab1}>
              <rect x={panelX0(0, v.join) + 344} y={PANEL_Y0 + 16} width={7} height={PANEL_H - 32} rx={3} fill={GOLD_LIT} />
              <rect x={panelX0(0, v.join) + 320} y={PANEL_Y0 + 16} width={50} height={PANEL_H - 32} fill={`url(#${UID}-gate)`} />
            </g>
          )}
          {/* a rope on panel 2 */}
          {v.lab2 > 0.01 && (
            <path
              d={`M${panelX0(1, v.join) + 40},${PANEL_Y0 + 18} q140,${30 + Math.sin(t * 2) * 4} 280,0`}
              fill="none"
              stroke={FAM[1]}
              strokeWidth={5}
              strokeDasharray="3 6"
              strokeLinecap="round"
              opacity={v.lab2}
            />
          )}
        </g>
      )}
      {pu > 0.01 && (
        <g opacity={pu * (1 - v.l8)}>
          <Label x={panelX0(0, v.join) + 180} y={470} text="structure: enforced" size={28} weight={800} color={FAM[0]} opacity={v.lab1} />
          <Label x={panelX0(1, v.join) + 180} y={470} text="consistency: measured" size={28} weight={800} color={FAM[1]} opacity={v.lab2} />
          <Label x={panelX0(2, v.join) + 180} y={470} text="confidence: audited" size={28} weight={800} color={FAM[2]} opacity={v.lab3} />
          <Label x={640} y={524} text="verification-based scoring" size={30} weight={800} color={GOLD_LIT} opacity={v.vbs} />
          <Label x={640} y={556} text="(the durable evaluations book)" size={22} color={DIM} opacity={v.book} />
        </g>
      )}

      {/* ── line 8: a critic with a clipboard ── */}
      {v.l8 * (1 - v.l9) > 0.01 && (
        <g opacity={v.l8 * (1 - v.l9)}>
          {(() => {
            const u = smooth(v.critic);
            const cy = lerp(40, 0, u);
            return (
              <g opacity={clamp01(v.critic * 2)} transform={`translate(0 ${cy})`}>
                <Person x={350} y={560} s={1.7} color={SOFT} />
                <rect x={440} y={188} width={400} height={340} rx={14} fill={CREAM} stroke={PAPER_INK} strokeWidth={2} />
                <rect x={590} y={174} width={100} height={30} rx={8} fill="#8a7f6a" />
                <Label x={640} y={246} text="the critic checks evidence" size={24} weight={800} color={PAPER_INK} />
                {[
                  { u: v.item1, text: 'recording replays' },
                  { u: v.item2, text: 'changed lines executed' },
                  { u: v.item3, text: 'tests can go red' },
                ].map((it, k) => (
                  <g key={it.text}>
                    <rect x={466} y={290 + k * 70} width={32} height={32} rx={6} fill="none" stroke={PAPER_INK} strokeWidth={2.5} />
                    <Tick x={482} y={306 + k * 70} r={15} u={it.u} />
                    <rect x={512} y={300 + k * 70} width={[220, 290, 200][k]} height={10} rx={5} fill="#cdbf9f" opacity={1 - clamp01(it.u * 3)} />
                    <Label x={512} y={316 + k * 70} anchor="start" text={it.text} size={26} weight={700} color={PAPER_INK} opacity={clamp01(it.u * 3)} />
                  </g>
                ))}
              </g>
            );
          })()}
          {/* the right diff nobody needs */}
          {v.diff > 0.01 && (
            <g opacity={clamp01(v.diff * 2) * (1 - 0.6 * clamp01(v.diff - 1))}>
              <AnswerCard uid={UID} x={1040} y={330} w={250} h={170} empty />
              {[0, 1, 2, 3].map((k) => (
                <g key={k}>
                  <rect x={950} y={278 + k * 28} width={18} height={4} fill={k % 2 === 0 ? CRIMSON_LIT : GREEN_LIT} />
                  {k % 2 === 1 && <rect x={957} y={271 + k * 28} width={4} height={18} fill={GREEN_LIT} />}
                  <rect x={980} y={277 + k * 28} width={[150, 110, 130, 90][k]} height={6} rx={3} fill={k % 2 === 0 ? CRIMSON_LIT : GREEN_LIT} opacity={0.7} />
                </g>
              ))}
            </g>
          )}
          <Label x={1040} y={462} text="no right diff needed" size={28} weight={800} color={GOLD_LIT} opacity={clamp01(v.diff * 2)} />
        </g>
      )}

      {/* ── line 9: three stamps, and a tireless machine ── */}
      {v.l9 > 0.01 && (
        <g>
          <Stamp x={panelX0(0, v.join) + 180} y={PANEL_Y0 + 140} text="STRUCTURE" color={GREEN_LIT} u={v.st1} size={30} rot={-7} />
          <Stamp x={panelX0(1, v.join) + 180} y={PANEL_Y0 + 140} text="CONSISTENCY" color={GREEN_LIT} u={v.st2} size={28} rot={-5} />
          <Stamp x={panelX0(2, v.join) + 180} y={PANEL_Y0 + 140} text="HONEST CONFIDENCE" color={GREEN_LIT} u={v.st3} size={22} rot={-6} />
          {v.sweepM > 0.001 && (
            <g>
              <rect x={100} y={PANEL_Y0 + PANEL_H + 18} width={lerp(0, 1080, smooth(v.sweepM))} height={4} rx={2} fill={GREEN} opacity={0.7} />
              <Machine uid={UID} x={lerp(140, 1120, smooth(v.sweepM))} y={PANEL_Y0 + PANEL_H + 70} w={130} h={80} lit={0.9} opacity={clamp01(v.sweepM * 4)} />
            </g>
          )}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
