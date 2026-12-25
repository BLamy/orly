// The Imagined Experiment, chapter 1: one question becomes an 8 × 8 field of attempts, the field is
// shut into 64 ticking sandboxes that queue for a few GPU slots, and that queue costs 1,174 GPU-hours.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  BLUE,
  CastDefs,
  CostBar,
  DIM,
  Dot,
  INK,
  Label,
  MONO,
  RED,
  ROW_TINTS,
  Sandbox,
  VIOLET,
  bracePath,
  clamp,
  easeOut,
  fmt,
  hash,
  lerp,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'world-model-rl-1';

// ---------------------------------------------------------------------------
// Geometry: the field of 64 trajectories, 8 groups (rows) of 8.
// ---------------------------------------------------------------------------
const S = 52;
const GX = 470;
const GY = 318;
const R = 13;
const BOX = 42;
const RX = 1010; // the right-hand column
const gx = (c: number) => GX + (c - 3.5) * S;
const gy = (r: number) => GY + (r - 3.5) * S;

// The queue: a snake through the field, its head at the top right, next to the GPUs.
const snake = (q: number): [number, number] => {
  const r = Math.floor(q / 8);
  const k = q % 8;
  const c = r % 2 === 0 ? 7 - k : k;
  return [gx(c), gy(r)];
};
const snakeAt = (f: number): [number, number] => {
  const a = Math.floor(f);
  const b = Math.min(a + 1, 63);
  const [x1, y1] = snake(Math.max(0, a));
  const [x2, y2] = snake(Math.max(0, b));
  const u = f - a;
  return [lerp(x1, x2, u), lerp(y1, y2, u)];
};
const qOf = (r: number, c: number) => r * 8 + (r % 2 === 0 ? 7 - c : c);

// The fixed pool: four GPU cards (an example count), three sandbox slots each.
const SLOTS = 12;
const CARD_X = 800;
const CARD_W = 172;
const CARD_H = 60;
const cardY = (g: number) => 150 + g * 72;
const slotPos = (k: number): [number, number] => [CARD_X + 34 + (k % 3) * 52, cardY(Math.floor(k / 3)) + CARD_H / 2];

// The scaling sketch (line 7)
const PX = 600;
const PY = 450;
const PW = 540;
const PH = 300;
const CEIL = 0.8;

// The cost bar: 1,174 GPU-hours drawn as 1,080 px. Chapter 4 uses the same scale.
const BAR_X = 100;
const BAR_W = 1080;
const BAR_Y = 360;

// per-dot clocks: each ticks at its own speed
const SPEED = Array.from({ length: 67 }, (_, i) => 0.18 + hash(i, 3) * 0.5);
const PHASE = Array.from({ length: 67 }, (_, i) => hash(i, 9));

const KEEP = [2, 6]; // the rows that stay real at the end (the same rows chapter 2 anchors)

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: one question, not one solution, a family
  const seed = tl.channel('seed', 0);
  const oneSol = tl.channel('one solution', 0);
  const burst = tl.channel('burst', 0);
  const spread = tl.channel('spread', 0);
  tl.tween(seed, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(oneSol, 1, { at: voice.on(0, 'does') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(oneSol, 0, { at: voice.on(0, 'explores') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(burst, 1, { at: voice.on(0, 'explores'), dur: 0.9, ease: ease.move });
  tl.tween(spread, 1, { at: voice.on(0, 'family'), dur: 4.2, ease: ease.linear });

  // line 1: 8 groups × 8 every step
  const recipe = tl.channel('recipe', 0);
  const braceR = tl.channel('brace rows', 0);
  const braceC = tl.channel('brace cols', 0);
  const total = tl.channel('64', 0);
  const stepOn = tl.channel('step on', 0);
  const step = tl.channel('step', 1);
  const flash = tl.channel('flash', 0);
  tl.tween(recipe, 1, { at: voice.on(1, 'nine') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(braceR, 1, { at: voice.on(1, 'eight groups') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(braceC, 1, { at: voice.on(1, 'eight#2') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(total, 1, { at: voice.on(1, 'trajectories') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(stepOn, 1, { at: voice.on(1, 'every') - 0.1, dur: 0.4, ease: ease.enter });
  tl.set(step, 2, voice.on(1, 'step'));
  tl.set(flash, 1, voice.on(1, 'step'));
  tl.tween(flash, 0, { at: voice.on(1, 'step'), dur: 0.8, ease: ease.enter });

  // line 2: one batched wave
  const genLabel = tl.channel('generation label', 0);
  const waveOp = tl.channel('wave opacity', 0);
  const wave = tl.channel('wave', 0);
  const adv = tl.channel('advance', 0);
  tl.tween(genLabel, 1, { at: voice.on(2, 'generation') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(waveOp, 1, { at: voice.on(2, 'shares') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wave, 1, { at: voice.on(2, 'One') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(adv, 1, { at: voice.on(2, 'advances') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(waveOp, 0, { at: voice.end(2) + 0.05, dur: 0.4, ease: ease.enter });
  const rightOut = tl.channel('right column out', 0);
  tl.tween(rightOut, 1, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.enter });

  // line 3: four turns
  const big = tl.channel('big dot', 0);
  const pips = tl.channel('pips', 0);
  const turn = tl.channel('turn', 0);
  tl.tween(big, 1, { at: voice.at(3), dur: 0.9, ease: ease.move });
  tl.tween(pips, 1, { at: voice.on(3, 'four') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(turn, 1, { at: voice.on(3, 'turns'), dur: 0.7, ease: ease.move });
  tl.tween(turn, 2, { at: voice.on(3, 'code'), dur: 0.7, ease: ease.move });
  tl.tween(turn, 3, { at: voice.on(3, 'observation'), dur: 0.7, ease: ease.move });
  tl.set(wave, 0, voice.on(3, 'while') - 0.2);
  tl.tween(waveOp, 1, { at: voice.on(3, 'while') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(wave, 1, { at: voice.on(3, 'while'), dur: 1.3, ease: ease.move });
  tl.tween(turn, 4, { at: voice.on(3, 'stays'), dur: 0.7, ease: ease.move });
  tl.tween(waveOp, 0, { at: voice.end(3), dur: 0.4, ease: ease.enter });

  // line 4: grading changes the physics
  const shudder = tl.channel('shudder', 0);
  const warm = tl.channel('warm', 0);
  const pipsOut = tl.channel('pips out', 0);
  const wrap = tl.channel('wrap', 0);
  const clock = tl.channel('clock', 0);
  const bigBox = tl.channel('big box', 0);
  const realLbl = tl.channel('real time label', 0);
  tl.set(shudder, 1, voice.on(4, 'grading'));
  tl.tween(shudder, 0, { at: voice.on(4, 'grading'), dur: 1.0, ease: ease.linear });
  tl.tween(warm, 1, { at: voice.on(4, 'grading'), dur: 1.2, ease: ease.enter });
  tl.tween(pipsOut, 1, { at: voice.on(4, 'changes'), dur: 0.6, ease: ease.enter });
  tl.tween(wrap, 1, { at: voice.on(4, 'Every') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(bigBox, 1, { at: voice.on(4, 'enters') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(clock, 1, { at: voice.on(4, 'consumes') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(realLbl, 1, { at: voice.on(4, 'real') - 0.1, dur: 0.5, ease: ease.enter });
  const bigOut = tl.channel('big out', 0);
  tl.tween(bigOut, 1, { at: voice.end(4) + 0.1, dur: 0.5, ease: ease.enter });

  // line 5: generation collapses, execution cannot
  const genIn = tl.channel('gen in', 0);
  const collapse = tl.channel('collapse', 0);
  const genPulse = tl.channel('gen pulse', 0);
  const execLbl = tl.channel('exec label', 0);
  const squeeze = tl.channel('squeeze', 0);
  const ring = tl.channel('ring', 0);
  const cross = tl.channel('cross', 0);
  tl.tween(genIn, 1, { at: voice.at(5) - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(collapse, 1, { at: voice.on(5, 'token') - 0.1, dur: 0.7, ease: ease.move });
  tl.set(genPulse, 1, voice.on(5, 'generation'));
  tl.tween(genPulse, 0, { at: voice.on(5, 'generation'), dur: 0.8, ease: ease.enter });
  tl.tween(execLbl, 1, { at: voice.on(5, 'sixty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(5, 'executions') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(squeeze, 1, { at: voice.on(5, 'collapse') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(squeeze, 0, { at: voice.on(5, 'shared') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(cross, 1, { at: voice.on(5, 'forward') - 0.1, dur: 0.4, ease: ease.pop });
  const l5out = tl.channel('line 5 out', 0);
  tl.tween(l5out, 1, { at: voice.end(5) + 0.1, dur: 0.5, ease: ease.enter });

  // line 6: the queue behind a fixed pool
  const gpu = tl.channel('gpu', 0);
  const toSlots = tl.channel('to slots', 0);
  const waitOn = tl.channel('waiting', 0);
  const extra = tl.channel('extra', 0);
  tl.tween(gpu, 1, { at: voice.on(6, 'queue') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(toSlots, 1, { at: voice.on(6, 'grows') - 0.1, dur: 2.2, ease: ease.move });
  tl.tween(waitOn, 1, { at: voice.on(6, 'pool') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(extra, 1, { at: voice.on(6, 'trajectories'), dur: 0.5, ease: ease.linear });
  tl.tween(extra, 2, { at: voice.on(6, 'mean'), dur: 0.5, ease: ease.linear });
  tl.tween(extra, 3, { at: voice.on(6, 'isolated'), dur: 0.5, ease: ease.linear });

  // line 7: the ceiling
  const shrink = tl.channel('shrink', 0);
  const plot = tl.channel('plot', 0);
  const exLine = tl.channel('execution line', 0);
  const genLine = tl.channel('generation line', 0);
  const ceil = tl.channel('ceiling', 0);
  tl.tween(shrink, 1, { at: voice.at(7) - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(plot, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(exLine, 1, { at: voice.on(7, 'environment') - 0.1, dur: 1.6, ease: ease.draw });
  tl.tween(genLine, 1, { at: voice.on(7, 'agent') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(ceil, 1, { at: voice.on(7, 'scaling') - 0.1, dur: 0.6, ease: ease.pop });

  // line 8: 1,174 GPU-hours
  const plotOut = tl.channel('plot out', 0);
  const intoBar = tl.channel('into bar', 0);
  const barLbl = tl.channel('bar label', 0);
  const barW = tl.channel('bar', 0);
  tl.tween(plotOut, 1, { at: voice.end(7) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(barLbl, 1, { at: voice.on(8, 'nine') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(intoBar, 1, { at: voice.at(8) - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(barW, 1, { at: voice.on(8, 'one') - 0.1, dur: voice.after(8, 'seventy') - voice.on(8, 'one') + 0.1, ease: ease.move });

  // line 9: the question
  const barTop = tl.channel('bar to top', 0);
  const back = tl.channel('grid back', 0);
  const ghost = tl.channel('ghost', 0);
  const question = tl.channel('question', 0);
  const honest = tl.channel('honest', 0);
  tl.tween(barTop, 1, { at: voice.at(9) - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(back, 1, { at: voice.at(9), dur: 0.9, ease: ease.enter });
  tl.tween(question, 1, { at: voice.on(9, 'question') - 0.1, dur: 0.6, ease: ease.pop });
  const graded = tl.channel('graded', 0);
  tl.tween(graded, 1, { at: voice.on(9, 'graded') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(9, 'can') - 0.1, dur: 2.6, ease: ease.linear });
  tl.tween(honest, 1, { at: voice.on(9, 'small') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl,
    life,
    seed,
    oneSol,
    burst,
    spread,
    recipe,
    braceR,
    braceC,
    total,
    stepOn,
    step,
    flash,
    genLabel,
    waveOp,
    wave,
    adv,
    rightOut,
    big,
    pips,
    turn,
    shudder,
    warm,
    pipsOut,
    wrap,
    clock,
    bigBox,
    realLbl,
    bigOut,
    genIn,
    collapse,
    genPulse,
    execLbl,
    squeeze,
    ring,
    cross,
    l5out,
    gpu,
    toSlots,
    waitOn,
    extra,
    shrink,
    plot,
    exLine,
    genLine,
    ceil,
    plotOut,
    intoBar,
    barLbl,
    barW,
    barTop,
    back,
    ghost,
    graded,
    question,
    honest,
  };
}
const scene = buildScene();

/** the four turn pips around a dot as arc paths, `filled` of them lit */
function pipArcs(x: number, y: number, r: number, from: number, to: number): string {
  let d = '';
  for (let k = from; k < to; k++) {
    const a0 = -Math.PI / 2 + (k * Math.PI) / 2 + 0.2;
    const a1 = a0 + Math.PI / 2 - 0.4;
    d += `M${(x + Math.cos(a0) * r).toFixed(1)} ${(y + Math.sin(a0) * r).toFixed(1)}A${r} ${r} 0 0 1 ${(x + Math.cos(a1) * r).toFixed(1)} ${(y + Math.sin(a1) * r).toFixed(1)}`;
  }
  return d;
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: import('../../core').ChannelRef<T>) => s.get(c);
  const life = g(scene.life);
  const seed = g(scene.seed);
  const burst = g(scene.burst);
  const spread = g(scene.spread);
  const adv = g(scene.adv);
  const wave = g(scene.wave);
  const waveOp = g(scene.waveOp);
  const turn = g(scene.turn);
  const pips = g(scene.pips) * (1 - g(scene.pipsOut));
  const shudder = g(scene.shudder);
  const wrap = g(scene.wrap);
  const clock = g(scene.clock);
  const squeeze = g(scene.squeeze);
  const toSlots = g(scene.toSlots);
  const extra = g(scene.extra);
  const shrink = g(scene.shrink);
  const intoBar = g(scene.intoBar);
  const back = g(scene.back);
  const ghost = g(scene.ghost);
  const flash = g(scene.flash);
  const rightOut = g(scene.rightOut);
  const barW = g(scene.barW);

  const ox = -8 + adv * 16 + Math.sin(life * 55) * 9 * shudder;
  const gridLeft = gx(0) - 40 + ox;
  const gridRight = gx(7) + 40 + ox;
  const waveX = lerp(gridLeft, gridRight, wave);
  const turnFrac = turn - Math.floor(turn);
  const turning = turn > 0 && turn < 4 && turnFrac > 0.05 && turnFrac < 0.95 ? Math.sin(turnFrac * Math.PI) : 0;

  // shrink to the left third (line 7), then into the bar (line 8)
  const SC = lerp(1, 0.58, smooth(shrink));
  const CX = 110;
  const T = (x: number, y: number): [number, number] => [CX + (x - CX) * SC, GY + (y - GY) * SC];
  const barStart: [number, number] = [BAR_X + 20, BAR_Y + 20];
  void barStart;
  const finalOn = back > 0.001;

  const nodes: ReactNode[] = [];
  const pipEmpty: string[] = [];
  const pipFull: string[] = [];
  const rope: [number, number][] = [];

  if (!finalOn) {
    const n = 64 + Math.ceil(extra);
    for (let i = 0; i < n; i++) {
      const isExtra = i >= 64;
      const r = isExtra ? 0 : Math.floor(i / 8);
      const c = isExtra ? 0 : i % 8;
      // where it is in the field
      let x: number;
      let y: number;
      let vis = 1;
      let scale = 1;
      if (isExtra) {
        const j = i - 64;
        [x, y] = snakeAt(52 + j);
        x += ox;
        const u = clamp(extra - j);
        scale = easeOut(u) * (1 + 0.25 * Math.sin(u * Math.PI));
        vis = u;
      } else {
        // burst from the one dot into a column of eight, then each row spreads
        const seedY = lerp(GY, gy(r), easeOut(burst));
        const ur = easeOut(stag(spread, r, 8, 2.2));
        x = lerp(GX, gx(c), ur) + ox;
        y = seedY;
        vis = burst > 0.001 ? 1 : 0;
        if (ur <= 0.001 && c !== 0) vis = 0; // the column of eight first
        // squeeze toward the centre (line 5)
        if (squeeze > 0) {
          x = GX + ox + (x - GX - ox) * (1 - 0.32 * squeeze);
          y = GY + (y - GY) * (1 - 0.32 * squeeze);
        }
        // the queue (line 6)
        if (toSlots > 0) {
          const q = qOf(r, c);
          if (q < SLOTS) {
            const u = smooth(stag(toSlots, q, SLOTS, 6));
            const [sx, sy] = slotPos(q);
            x = lerp(x, sx, u);
            y = lerp(y, sy, u) - Math.sin(u * Math.PI) * 30;
            vis *= 1 - clamp(shrink * 2);
          } else {
            const f = q - SLOTS * smooth(clamp(toSlots * 1.15 - 0.15));
            const [sx, sy] = snakeAt(f);
            x = sx + ox;
            y = sy;
          }
        }
      }
      if (vis <= 0.01) continue;
      const inSlot = !isExtra && toSlots > 0 && qOf(r, c) < SLOTS && stag(toSlots, qOf(r, c), SLOTS, 6) > 0.5;
      let [tx, ty] = inSlot ? [x, y] : T(x, y);
      let k = inSlot ? 1 : SC;
      if (intoBar > 0 && !inSlot) {
        // every queued run lines up along the bar's track, and the bar eats them as it grows
        const slot = isExtra ? 52 + (i - 64) : qOf(r, c) - SLOTS;
        const u = smooth(stag(intoBar, slot, 55, 20));
        const lx = BAR_X + (slot + 0.5) * (BAR_W / 55);
        tx = lerp(tx, lx, u);
        ty = lerp(ty, barStart[1], u) - Math.sin(u * Math.PI) * 50;
        k = lerp(k, 0.42, u);
        if (barW * BAR_W > lx - BAR_X - 6) vis = 0;
      }
      if (vis <= 0.01) continue;
      const wrapU = isExtra ? 1 : easeOut(stag(wrap, i, 64, 8));
      const lit = clamp(Math.exp(-(((x - waveX) / 34) ** 2)) * waveOp + turning * 0.6 + flash * 0.7);
      const tint = ROW_TINTS[r];
      const dotR = lerp(R, 6, wrapU) * k * scale * (1 + 0.04 * Math.sin(life * 2 + i));
      if (!isExtra && toSlots > 0 && qOf(r, c) >= SLOTS) rope[qOf(r, c) - SLOTS] = [tx, ty];
      if (isExtra) rope[52 + (i - 64)] = [tx, ty];
      if (wrapU > 0.01) {
        nodes.push(
          <Sandbox
            key={`b${i}`}
            id={ID}
            x={tx}
            y={ty}
            s={BOX * k * scale * lerp(1.4, 1, wrapU)}
            hand={PHASE[i] + Math.max(0, life - voice.on(4, 'consumes')) * SPEED[i]}
            face={isExtra ? 1 : clock}
            opacity={vis * wrapU}
          />,
        );
      }
      nodes.push(<Dot key={`d${i}`} id={ID} x={tx} y={ty} r={dotR} lit={lit} tint={wrapU > 0.5 ? '#fff1d6' : tint} opacity={vis} />);
      if (pips > 0.01 && !isExtra) {
        const filled = Math.floor(clamp(turn, 0, 4));
        pipEmpty.push(pipArcs(tx, ty, 20 * k, filled, 4));
        pipFull.push(pipArcs(tx, ty, 20 * k, 0, filled));
      }
    }
  }

  // the snake's rope (line 6 onward)
  let ropeD = '';
  if (toSlots > 0.3 && intoBar < 0.05) {
    rope.forEach((p, idx) => {
      if (p) ropeD += `${ropeD ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      void idx;
    });
  }

  // the one dot at the start
  const oneR = lerp(62, R, easeOut(burst)) * (1 + 0.03 * Math.sin(life * 2.4));
  const oneSol = g(scene.oneSol);

  // right column, line 1 and 2
  const recipe = g(scene.recipe) * (1 - rightOut);
  const total = g(scene.total) * (1 - rightOut);
  const stepOn = g(scene.stepOn) * (1 - rightOut);
  const genLabel = g(scene.genLabel) * (1 - rightOut);
  const braceR = g(scene.braceR) * (1 - rightOut);
  const braceC = g(scene.braceC) * (1 - rightOut);

  // the big dot / big sandbox on the right (lines 3 and 4)
  const bigU = g(scene.big);
  const bigOut = g(scene.bigOut);
  const bigBox = g(scene.bigBox);
  const bigOp = bigU * (1 - bigOut);
  const [fromX, fromY] = [gx(7) + ox, gy(0)];
  const bx = lerp(fromX, RX, smooth(bigU));
  const by = lerp(fromY, 270, smooth(bigU)) - Math.sin(bigU * Math.PI) * 40;
  const bR = lerp(R, 56, smooth(bigU));
  const showCode = turning < 0.35;

  // line 5
  const genIn = g(scene.genIn) * (1 - g(scene.l5out));
  const collapse = g(scene.collapse);
  const genPulse = g(scene.genPulse);
  const execLbl = g(scene.execLbl) * (1 - g(scene.l5out));
  const ringOp = g(scene.ring) * (1 - g(scene.l5out));
  const cross = g(scene.cross) * (1 - g(scene.l5out));
  const miniDots: ReactNode[] = [];
  if (genIn > 0.01 && collapse < 0.999) {
    let d = '';
    for (let i = 0; i < 64; i++) {
      const u = smooth(collapse);
      const x = lerp(RX + ((i % 8) - 3.5) * 15, RX, u);
      const y = lerp(200 + (Math.floor(i / 8) - 3.5) * 15, 200, u);
      const rr = 4.5 * (1 - u * 0.5);
      d += `M${(x - rr).toFixed(1)} ${y.toFixed(1)}a${rr} ${rr} 0 1 0 ${2 * rr} 0a${rr} ${rr} 0 1 0 ${-2 * rr} 0`;
    }
    miniDots.push(<path key="mini" d={d} fill={BLUE} opacity={genIn * (1 - collapse * 0.7)} />);
  }

  // line 6
  const gpuOp = g(scene.gpu) * (1 - clamp(shrink * 2));
  const waitOp = g(scene.waitOn) * (1 - clamp(shrink * 2));
  const waiting = 52 + Math.min(3, Math.floor(extra + 0.0001));

  // line 7
  const plotOp = g(scene.plot) * (1 - g(scene.plotOut));
  const exLine = g(scene.exLine);
  const genLine = g(scene.genLine);
  const ceil = g(scene.ceil);
  const px = (f: number) => PX + f * PW;
  const py = (f: number) => PY - f * PH;
  let exD = '';
  let genD = '';
  for (let k = 0; k <= 40; k++) {
    const f = k / 40;
    if (f <= exLine) {
      const v = ceil > 0.5 ? Math.min(0.95 * f + 0.04, CEIL) : 0.95 * f + 0.04;
      exD += `${k ? 'L' : 'M'}${px(f).toFixed(1)} ${py(v).toFixed(1)}`;
    }
    if (f <= genLine) genD += `${k ? 'L' : 'M'}${px(f).toFixed(1)} ${py(0.1 + 0.05 * f).toFixed(1)}`;
  }
  const exEnd = Math.min(0.95 * exLine + 0.04, ceil > 0.5 ? CEIL : 1);

  // line 8 and 9: the cost bar
  const barTop = smooth(g(scene.barTop));
  const barLbl = g(scene.barLbl);
  const hours = Math.round(1174 * barW);
  const barY = lerp(BAR_Y, 52, barTop);
  const barH = lerp(40, 16, barTop);
  const glint = ((life * 0.25) % 1.4) - 0.2;

  // line 9: the field returns; most go imaginary
  const finalNodes: ReactNode[] = [];
  if (finalOn) {
    for (let i = 0; i < 64; i++) {
      const r = Math.floor(i / 8);
      const c = i % 8;
      const keep = KEEP.includes(r);
      const u = keep ? 0 : smooth(stag(ghost, r - (r > 2 ? 1 : 0) - (r > 6 ? 1 : 0), 6, 2.5));
      const x = gx(c);
      const y = gy(r);
      const drop = u * u;
      finalNodes.push(
        <Sandbox
          key={`fb${i}`}
          id={ID}
          x={x}
          y={y + drop * 90}
          s={BOX}
          hand={PHASE[i] + life * SPEED[i]}
          opacity={back * (1 - u)}
        />,
      );
      finalNodes.push(<Dot key={`fd${i}`} id={ID} x={x} y={y} r={keep ? 6 : lerp(6, R, u)} tint="#fff1d6" ghost={u} opacity={back} />);
    }
  }
  const question = g(scene.question);
  const honest = g(scene.honest);

  const warmOp = g(scene.warm) * (1 - clamp(barW * 3)) * 0.55 + back * 0.3;

  return (
    <g>
      <CastDefs id={ID} />
      {warmOp > 0.01 && <circle cx={T(GX, GY)[0]} cy={GY} r={430 * SC} fill={`url(#${ID}-amberglow)`} opacity={warmOp} />}

      {/* line 0: the one research question */}
      {burst < 0.999 && seed > 0.01 && (
        <g>
          <Dot id={ID} x={GX} y={GY} r={oneR} opacity={seed} lit={0.2} />
          <Label x={GX} y={GY + 112} size={32} anchor="middle" opacity={seed * (1 - clamp(burst * 6))}>
            one research question
          </Label>
        </g>
      )}
      {oneSol > 0.01 && (
        <g opacity={oneSol}>
          <line x1={GX + 84} y1={GY} x2={GX + lerp(84, 300, oneSol)} y2={GY} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.8} />
          <path d={`M${GX + lerp(84, 300, oneSol) + 12} ${GY} l-16 -9 v18z`} fill={INK} opacity={0.8} />
          <Dot id={ID} x={GX + 350} y={GY} r={22 * oneSol} />
          <Label x={GX + 350} y={GY - 48} size={30} anchor="middle" color={DIM}>
            one solution
          </Label>
        </g>
      )}

      {/* line 1: braces and the count */}
      {braceR > 0.01 && (
        <g opacity={braceR}>
          <path d={bracePath(gx(0) - 34 + ox, gy(7) + 14, gx(0) - 34 + ox, gy(0) - 14, 18)} fill="none" stroke={INK} strokeWidth={2.5} />
          <Label x={gx(0) - 64 + ox} y={GY + 10} size={30} anchor="end">
            8 groups
          </Label>
        </g>
      )}
      {braceC > 0.01 && (
        <g opacity={braceC}>
          <path d={bracePath(gx(0) - 14 + ox, gy(0) - 32, gx(7) + 14 + ox, gy(0) - 32, 18)} fill="none" stroke={INK} strokeWidth={2.5} />
          <Label x={GX + ox} y={gy(0) - 62} size={30} anchor="middle">
            8 each
          </Label>
        </g>
      )}
      <Label x={RX} y={150} size={30} anchor="middle" color={DIM} opacity={recipe}>
        9B recipe
      </Label>
      <Label x={RX} y={255} size={110} weight={700} anchor="middle" opacity={total}>
        64
      </Label>
      <Label x={RX} y={298} size={30} anchor="middle" opacity={total} color={BLUE}>
        trajectories
      </Label>
      {stepOn > 0.01 && (
        <g>
          <rect x={gx(0) - 30 + ox} y={gy(0) - 30} width={gx(7) - gx(0) + 60} height={gy(7) - gy(0) + 60} rx={22} fill="none" stroke={BLUE} strokeWidth={2} opacity={stepOn * (0.35 + flash * 0.65)} />
          <Label x={RX} y={352} size={30} anchor="middle" font={MONO} opacity={stepOn}>
            {`training step ${g(scene.step)}`}
          </Label>
        </g>
      )}
      <Label x={RX} y={430} size={32} anchor="middle" color={BLUE} weight={600} opacity={genLabel}>
        generation
      </Label>
      <Label x={RX} y={468} size={28} anchor="middle" opacity={genLabel}>
        one shared batch
      </Label>

      {/* the wave */}
      {waveOp > 0.01 && (
        <g opacity={waveOp}>
          <rect x={waveX - 26} y={gy(0) - 36} width={52} height={gy(7) - gy(0) + 72} rx={26} fill={BLUE} opacity={0.12} />
          <line x1={waveX} y1={gy(0) - 36} x2={waveX} y2={gy(7) + 36} stroke="#e8f4ff" strokeWidth={3} strokeLinecap="round" />
        </g>
      )}

      {/* line 6: the fixed pool */}
      {gpuOp > 0.01 && (
        <g opacity={gpuOp}>
          <Label x={CARD_X + CARD_W / 2} y={128} size={26} anchor="middle">
            each GPU: 3 slots
          </Label>
          {[0, 1, 2, 3].map((k) => (
            <g key={k}>
              <rect x={CARD_X} y={cardY(k)} width={CARD_W} height={CARD_H} rx={10} fill="#141a26" stroke="#5c6b85" strokeWidth={2} />
              {[0, 1, 2].map((j) => (
                <rect key={j} x={CARD_X + 34 + j * 52 - 23} y={cardY(k) + 7} width={46} height={46} rx={8} fill="none" stroke="#3a4558" strokeWidth={1.5} />
              ))}
            </g>
          ))}
        </g>
      )}
      {/* the field */}
      {pipEmpty.length > 0 && <path d={pipEmpty.join('')} fill="none" stroke={BLUE} strokeWidth={3} opacity={0.3 * pips} strokeLinecap="round" />}
      {pipFull.length > 0 && <path d={pipFull.join('')} fill="none" stroke="#e8f4ff" strokeWidth={3.5} opacity={pips} strokeLinecap="round" />}
      {ropeD && <path d={ropeD} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="4 6" opacity={0.45 * (1 - intoBar * 2)} />}
      {nodes}

      {/* lines 3–4: one trajectory up close */}
      {bigOp > 0.01 && (
        <g opacity={bigOp}>
          {bigBox > 0.01 && <Sandbox id={ID} x={bx} y={by} s={lerp(bR * 2, 160, bigBox)} hand={0.1 + Math.max(0, life - voice.on(4, 'consumes')) * 0.3} face={clock} opacity={bigBox} />}
          <Dot id={ID} x={bx} y={by} r={lerp(bR, 14, bigBox)} lit={turning * 0.5} tint={bigBox > 0.5 ? '#fff1d6' : undefined} />
          {pips > 0.01 && bigU > 0.9 && (
            <g opacity={pips}>
              <path d={pipArcs(bx, by, 80, Math.floor(clamp(turn, 0, 4)), 4)} fill="none" stroke={BLUE} strokeWidth={10} opacity={0.3} strokeLinecap="round" />
              <path d={pipArcs(bx, by, 80, 0, Math.floor(clamp(turn, 0, 4)))} fill="none" stroke="#e8f4ff" strokeWidth={11} strokeLinecap="round" />
              {showCode ? (
                <Label x={bx} y={by + 14} size={40} anchor="middle" font={MONO} weight={700} color="#0a1a2e">
                  {'{ }'}
                </Label>
              ) : (
                <g>
                  <rect x={bx - 22} y={by + 2} width={11} height={16} fill="#0a1a2e" />
                  <rect x={bx - 6} y={by - 12} width={11} height={30} fill="#0a1a2e" />
                  <rect x={bx + 10} y={by - 4} width={11} height={22} fill="#0a1a2e" />
                </g>
              )}
            </g>
          )}
          <Label x={RX} y={410} size={32} anchor="middle" weight={600} color={BLUE} opacity={pips}>
            up to 4 turns
          </Label>
          <Label x={RX} y={452} size={26} anchor="middle" opacity={pips}>
            code → observe → refine
          </Label>
          <Label x={RX} y={410} size={32} anchor="middle" weight={600} color={AMBER} opacity={bigBox}>
            its own sandbox
          </Label>
          <Label x={RX} y={452} size={28} anchor="middle" opacity={g(scene.realLbl)}>
            real machine time
          </Label>
        </g>
      )}

      {/* line 5: generation collapses, execution cannot */}
      {genIn > 0.01 && (
        <g opacity={genIn}>
          {miniDots}
          {collapse > 0.01 && (
            <g>
              <rect x={RX - 52 - genPulse * 8} y={200 - 52 - genPulse * 8} width={104 + genPulse * 16} height={104 + genPulse * 16} rx={18} fill={BLUE} opacity={collapse * 0.9} />
              <rect x={RX - 52} y={148} width={104} height={20} rx={10} fill="#ffffff" opacity={collapse * 0.25} />
            </g>
          )}
          <Label x={RX} y={300} size={32} anchor="middle" weight={600} color={BLUE}>
            generation
          </Label>
          <Label x={RX} y={338} size={28} anchor="middle">
            64 → 1 shared pass
          </Label>
        </g>
      )}
      <Label x={RX} y={420} size={32} anchor="middle" weight={600} color={AMBER} opacity={execLbl}>
        execution
      </Label>
      <Label x={RX} y={458} size={28} anchor="middle" opacity={execLbl}>
        64 separate runs
      </Label>
      {ringOp > 0.01 && (
        <rect
          x={GX + ox - (4 * S + 20) * (1 - 0.3 * squeeze)}
          y={GY - (4 * S + 20) * (1 - 0.3 * squeeze)}
          width={2 * (4 * S + 20) * (1 - 0.3 * squeeze)}
          height={2 * (4 * S + 20) * (1 - 0.3 * squeeze)}
          rx={40}
          fill="none"
          stroke={AMBER}
          strokeWidth={3}
          strokeDasharray="12 10"
          opacity={ringOp * 0.8}
        />
      )}
      {cross > 0.01 && (
        <g opacity={cross} transform={`translate(${GX + ox + 4 * S + 20} ${GY - 4 * S - 20}) scale(${0.6 + 0.4 * cross})`}>
          <circle r={34} fill="#1a0a10" stroke={RED} strokeWidth={4} />
          <path d="M-14 -14L14 14M14 -14L-14 14" stroke={RED} strokeWidth={7} strokeLinecap="round" />
        </g>
      )}

      <Label x={1150} y={300} size={90} weight={700} anchor="middle" opacity={waitOp}>
        {String(waiting)}
      </Label>
      <Label x={1150} y={342} size={30} anchor="middle" color={AMBER} opacity={waitOp}>
        waiting
      </Label>
      <Label x={1150} y={380} size={22} anchor="middle" color={DIM} opacity={waitOp}>
        an example
      </Label>

      {/* line 7: the scaling ceiling, a sketch */}
      {plotOp > 0.01 && (
        <g opacity={plotOp}>
          <path d={`M${PX} ${PY - PH - 10}V${PY}H${PX + PW + 10}`} fill="none" stroke={DIM} strokeWidth={2} />
          <Label x={PX + PW / 2} y={PY + 40} size={26} anchor="middle" color={DIM}>
            trajectories →
          </Label>
          <Label x={PX + 14} y={PY - PH + 6} size={26} color={DIM}>
            compute
          </Label>
          <Label x={PX + PW} y={PY - PH - 26} size={22} anchor="end" color={DIM}>
            a sketch, not data
          </Label>
          {exD && <path d={exD} fill="none" stroke={AMBER} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
          {genD && <path d={genD} fill="none" stroke={BLUE} strokeWidth={6} strokeLinecap="round" />}
          <Label x={px(0.55) - 14} y={py(0.95 * 0.55 + 0.04) - 6} size={30} anchor="end" color={AMBER} weight={600} opacity={clamp((exLine - 0.5) * 5)}>
            execution
          </Label>
          <Label x={PX + PW} y={py(0.15) - 18} size={30} anchor="end" color={BLUE} weight={600} opacity={clamp(genLine * 3)}>
            generation
          </Label>
          {ceil > 0.01 && (
            <g opacity={clamp(ceil)}>
              <line x1={PX} y1={lerp(py(1.1), py(CEIL), clamp(ceil))} x2={PX + PW} y2={lerp(py(1.1), py(CEIL), clamp(ceil))} stroke={RED} strokeWidth={4} />
              <Label x={PX + 16} y={lerp(py(1.1), py(CEIL), clamp(ceil)) - 14} size={30} color={RED} weight={600}>
                the scaling ceiling
              </Label>
              {exEnd >= CEIL - 0.001 && <circle cx={px((CEIL - 0.04) / 0.95)} cy={py(CEIL)} r={12 + 6 * Math.sin(life * 6)} fill={RED} opacity={0.35} />}
            </g>
          )}
        </g>
      )}

      {/* line 8–9: the cost of real execution */}
      {intoBar > 0.01 && (
        <g>
          <CostBar id={ID} x={BAR_X} y={barY} w={BAR_W * barW} h={barH} kind="red" />
          {barW > 0.02 && glint > 0 && glint < 1 && (
            <rect x={BAR_X + BAR_W * barW * glint} y={barY} width={30} height={barH} fill="#ffffff" opacity={0.12} />
          )}
          <Label x={BAR_X + BAR_W} y={lerp(BAR_Y - 30, 104, barTop)} size={lerp(120, 34, barTop)} weight={700} anchor="end" opacity={clamp(barW * 20)}>
            {barTop > 0.5 ? `${fmt(hours)} GPU-hours` : fmt(hours)}
          </Label>
          <Label x={BAR_X + BAR_W} y={BAR_Y + 86} size={32} anchor="end" color={RED} opacity={clamp(barW * 20) * (1 - barTop * 2)}>
            GPU-hours
          </Label>
        </g>
      )}
      <Label x={BAR_X} y={BAR_Y + 86} size={30} opacity={barLbl * (1 - smooth(g(scene.barTop)) * 2)}>
        9B agent, real execution
      </Label>

      {finalNodes}
      {question > 0.01 && (
        <g transform={`translate(1000 250) scale(${question})`}>
          <Label x={0} y={0} size={150} weight={700} anchor="middle" color={VIOLET} opacity={clamp(question)}>
            ?
          </Label>
        </g>
      )}
      <Label x={1000} y={312} size={40} weight={700} anchor="middle" opacity={g(scene.graded)}>
        Graded without
      </Label>
      <Label x={1000} y={362} size={40} weight={700} anchor="middle" opacity={g(scene.graded)}>
        running them?
      </Label>
      <Label x={1000} y={426} size={28} anchor="middle" color={AMBER} opacity={honest}>
        a thin stream of real runs
      </Label>
      <Label x={1000} y={462} size={28} anchor="middle" color={AMBER} opacity={honest}>
        keeps it honest
      </Label>
      <Label x={gx(0) - 36} y={gy(4) + 10} size={28} anchor="end" color={VIOLET} opacity={clamp(ghost * 3) * back}>
        imagined
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
