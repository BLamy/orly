// Reinforcement Learning, chapter 3: the same board with the rules taken away; a real Q-learning run lights one
// square by luck, then the glow creeps back from the gold square, episode by episode, until the route is learned.
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arrow,
  Bonk,
  Card,
  DIM,
  Defs,
  Formula,
  GOAL6,
  GOLD,
  GoldSquare,
  INK,
  Label,
  ROUTE6,
  Rulebook,
  SOFT,
  START6,
  TROUBLE,
  Tile,
  Token,
  V6,
  VALUE,
  VALUE_HOT,
  VALUE_LIT,
  WallBlock,
  bump,
  clamp01,
  fmtV,
  heat,
  isWall6,
  lerp,
  partial,
  smooth,
  step6,
  ui,
} from './cast';
import type { Grid } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rl-3';

// ── the recorded run: tabular Q-learning, alpha 0.5, gamma 0.9, epsilon 0.2, seed 1, 120 episodes ──
const N_EP = 120;
interface Ep {
  cells: { c: number; r: number }[];
  bumps: boolean[];
}
const RUN = (() => {
  const rand = mulberry32(1);
  const Q = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => [0, 0, 0, 0]));
  const snap = () => Q.map((row) => row.map((q) => Math.max(...q)));
  const maxQ: number[][][] = [snap()];
  const eps: Ep[] = [];
  for (let e = 0; e < N_EP; e++) {
    let c = START6.c;
    let r = START6.r;
    const cells = [{ c, r }];
    const bumps: boolean[] = [false];
    for (let t = 0; t < 200; t++) {
      let a = 0;
      if (rand() < 0.2) a = Math.floor(rand() * 4);
      else for (let k = 1; k < 4; k++) if (Q[r][c][k] > Q[r][c][a]) a = k;
      const s2 = step6(c, r, a);
      const done = s2.c === GOAL6.c && s2.r === GOAL6.r;
      const target = done ? 1 : 0.9 * Math.max(...Q[s2.r][s2.c]);
      Q[r][c][a] += 0.5 * (target - Q[r][c][a]);
      bumps.push(s2.c === c && s2.r === r);
      c = s2.c;
      r = s2.r;
      cells.push({ c, r });
      if (done) break;
    }
    eps.push({ cells, bumps });
    maxQ.push(snap());
  }
  // the greedy walk under the final beliefs
  const path = [{ c: START6.c, r: START6.r }];
  let c = START6.c;
  let r = START6.r;
  for (let i = 0; i < 20 && !(c === GOAL6.c && r === GOAL6.r); i++) {
    let a = 0;
    for (let k = 1; k < 4; k++) if (Q[r][c][k] > Q[r][c][a]) a = k;
    const s2 = step6(c, r, a);
    c = s2.c;
    r = s2.r;
    path.push({ c, r });
  }
  return { maxQ, eps, path };
})();
const MAXQ = RUN.maxQ;
const EPS = RUN.eps;
const LENGTHS = EPS.map((e) => e.cells.length - 1); // 38, 81, 62, …
const GREEDY = RUN.path; // 10 moves

const G: Grid = { x0: 150, y0: 52, cell: 74, cols: 6, rows: 6 };
const X = (c: number) => G.x0 + c * G.cell;
const Yc = (r: number) => G.y0 + r * G.cell;
const CX = (c: number) => X(c) + G.cell / 2;
const CY = (r: number) => Yc(r) + G.cell / 2;
const PX = 940;
const ON_ROUTE = (c: number, r: number) => ROUTE6.some((p, i) => i < 10 && p.c === c && p.r === r);
const ROUTE_PX: [number, number][] = ROUTE6.map((p) => [CX(p.c), CY(p.r)]);
const GREEDY_PX: [number, number][] = GREEDY.map((p) => [CX(p.c), CY(p.r)]);
const BACK_PX: [number, number][] = [...ROUTE_PX].reverse().map(([x, y], i, a) => (i === 0 ? [x - 30, y] : i === a.length - 1 ? [x, y - 26] : [x, y]));

// chart of steps per episode
const CH = { x0: 712, x1: 1192, y0: 466, y1: 330 };
const chX = (e: number) => CH.x0 + (e / N_EP) * (CH.x1 - CH.x0);
const chY = (v: number) => CH.y0 - (v / 100) * (CH.y0 - CH.y1);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0 · same world; the rules are gone
  const oldMap = ch('oldMap', 1);
  const tear = ch('tear');
  tl.tween(tear, 1, { at: voice.on(0, 'agent') - 0.1, dur: 1.4, ease: (u) => u * u });
  const unknown = ch('unknown');
  tl.tween(unknown, 1, { at: voice.on(0, 'knows'), dur: 0.5, ease: ease.enter });
  tl.tween(oldMap, 0, { at: voice.on(0, 'map') - 0.3, dur: 1.4, ease: ease.move });
  const bubble = ch('bubble');
  tl.tween(bubble, 1, { at: voice.on(0, 'reward#2') - 0.1, dur: 0.5, ease: ease.pop });
  const actObs = ch('actObs');
  tl.tween(actObs, 1, { at: voice.on(0, 'act') - 0.1, dur: 0.5, ease: ease.enter });
  const l1 = voice.at(1);
  tl.tween(unknown, 0, { at: l1, dur: 0.4, ease: ease.move });
  tl.tween(actObs, 0, { at: l1, dur: 0.4, ease: ease.move });

  // line 1 · learn the same numbers from experience
  const crossed = ch('crossed');
  tl.tween(crossed, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const target = ch('target');
  tl.tween(crossed, 0, { at: voice.on(1, 'learn') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(target, 1, { at: voice.on(1, 'learn') - 0.1, dur: 0.6, ease: ease.enter });
  const oneStep = ch('oneStep');
  tl.tween(oneStep, 1, { at: voice.on(1, 'one') - 0.1, dur: 0.5, ease: ease.move });
  const exp = ch('exp');
  tl.tween(target, 0, { at: voice.on(1, 'experience') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(exp, 1, { at: voice.on(1, 'experience'), dur: 0.6, ease: ease.enter });
  tl.tween(bubble, 0, { at: voice.on(1, 'experience'), dur: 0.4, ease: ease.move });

  // line 2 · the whole algorithm
  tl.tween(oneStep, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  const card = ch('card');
  tl.tween(card, 1, { at: voice.on(2, 'whole'), dur: 0.6, ease: ease.enter });
  tl.tween(exp, 0, { at: voice.on(2, 'whole'), dur: 0.4, ease: ease.move });
  const qTag = ch('qTag');
  tl.tween(qTag, 1, { at: voice.on(2, 'algorithm'), dur: 0.5, ease: ease.enter });
  const litBelief = ch('litBelief');
  tl.tween(litBelief, 1, { at: voice.on(2, 'believed') - 0.1, dur: 0.4, ease: ease.enter });
  const litEvidence = ch('litEvidence');
  tl.tween(litEvidence, 1, { at: voice.on(2, 'saw') - 0.6, dur: 0.4, ease: ease.enter });
  const evTag = ch('evTag');
  tl.tween(evTag, 1, { at: voice.on(2, 'reward') - 0.1, dur: 0.5, ease: ease.enter });

  // line 3 · the gap, and half of it
  tl.tween(qTag, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(evTag, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  const bars = ch('bars');
  tl.tween(bars, 1, { at: voice.on(3, 'gap') - 0.1, dur: 0.6, ease: ease.enter });
  const gapTag = ch('gapTag');
  tl.tween(gapTag, 1, { at: voice.on(3, 'temporal') - 0.1, dur: 0.5, ease: ease.enter });
  const nudge = ch('nudge');
  tl.tween(nudge, 1, { at: voice.on(3, 'halfway') - 0.1, dur: 1.0, ease: ease.move });
  const alphaTag = ch('alphaTag');
  tl.tween(alphaTag, 1, { at: voice.on(3, 'halfway'), dur: 0.5, ease: ease.enter });
  const pulse = ch('pulse');
  tl.tween(pulse, 1, { at: voice.on(3, 'That'), dur: 0.8, ease: ease.linear });
  for (const c of [litBelief, litEvidence]) tl.tween(c, 0, { at: voice.on(3, 'That') + 0.8, dur: 0.5, ease: ease.move });

  // line 4 · episode one
  const l4 = voice.at(4);
  for (const c of [bars, gapTag, alphaTag]) tl.tween(c, 0, { at: l4, dur: 0.5, ease: ease.move });
  const epBadge = ch('epBadge');
  tl.tween(epBadge, 1, { at: l4, dur: 0.5, ease: ease.pop });
  const zeros = ch('zeros');
  tl.tween(zeros, 1, { at: voice.on(4, 'Every'), dur: 0.8, ease: ease.linear });
  const walk1 = ch('walk1');
  tl.tween(walk1, 37, { at: voice.on(4, 'agent'), dur: voice.on(5, 'stumbles') - voice.on(4, 'agent'), ease: ease.linear });
  const nothing = ch('nothing');
  tl.tween(nothing, 1, { at: voice.on(4, 'nothing') - 0.1, dur: 0.5, ease: ease.enter });

  // line 5 · the lucky step and the one update
  tl.tween(nothing, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(walk1, 38, { at: voice.on(5, 'stumbles'), dur: 0.5, ease: ease.move });
  const goldFlash = ch('goldFlash');
  tl.tween(goldFlash, 1, { at: voice.on(5, 'stumbles') + 0.4, dur: 0.9, ease: ease.linear });
  const fired = ch('fired');
  tl.tween(fired, 1, { at: voice.on(5, 'One') - 0.1, dur: 0.5, ease: ease.enter });
  const seed = ch('seed');
  tl.tween(seed, 1, { at: voice.on(5, 'square') - 0.1, dur: 0.8, ease: ease.move });
  const half = ch('half');
  tl.tween(half, 1, { at: voice.on(5, 'half') - 0.1, dur: 0.5, ease: ease.pop });

  // line 6 · the seed
  const l6 = voice.at(6);
  tl.tween(card, 0, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(fired, 0, { at: l6, dur: 0.5, ease: ease.move });
  const home = ch('home'); // token back to the start between runs
  tl.tween(home, 1, { at: l6, dur: 0.9, ease: ease.move });
  const ripple = ch('ripple');
  tl.tween(ripple, 1, { at: voice.on(6, 'seed') - 0.3, dur: 3.0, ease: ease.linear });
  const knows = ch('knows');
  tl.tween(knows, 1, { at: voice.on(6, 'One') - 0.1, dur: 0.5, ease: ease.enter });

  // line 7 · episode after episode
  const l7 = voice.at(7);
  tl.tween(half, 0, { at: l7, dur: 0.4, ease: ease.move });
  tl.tween(knows, 0, { at: l7, dur: 0.4, ease: ease.move });
  const ep = ch('ep');
  tl.set(home, 0, voice.on(7, 'run'));
  tl.tween(ep, 12, { at: voice.on(7, 'run'), dur: voice.end(7) - voice.on(7, 'run'), ease: ease.linear });
  const drag = ch('drag');
  tl.tween(drag, 1, { at: voice.on(7, 'drags') - 0.1, dur: 1.0, ease: ease.draw });
  const sum225 = ch('sum225');
  tl.tween(sum225, 1, { at: voice.on(7, 'drags') - 0.1, dur: 0.5, ease: ease.enter });
  const sum75 = ch('sum75');
  tl.tween(sum75, 1, { at: voice.on(7, 'further'), dur: 0.5, ease: ease.enter });

  // line 8 · the same heat, growing backward
  const l8 = voice.at(8);
  tl.tween(drag, 0, { at: l8 + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(sum225, 0, { at: l8 + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(sum75, 0, { at: l8 + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(ep, 40, { at: l8, dur: voice.end(8) - l8, ease: ease.linear });
  const inset = ch('inset');
  tl.tween(inset, 1, { at: voice.on(8, 'heat') - 0.1, dur: 0.6, ease: ease.enter });
  const nowTag = ch('nowTag');
  tl.tween(nowTag, 1, { at: voice.on(8, 'growing') - 0.1, dur: 0.5, ease: ease.enter });

  // line 9 · steps per episode
  const l9 = voice.at(9);
  tl.tween(inset, 0, { at: l9, dur: 0.5, ease: ease.move });
  tl.tween(nowTag, 0, { at: l9, dur: 0.5, ease: ease.move });
  const chart = ch('chart');
  tl.tween(chart, 1, { at: l9 + 0.2, dur: 0.8, ease: ease.enter });
  const dots = ch('dots');
  tl.tween(dots, 40, { at: voice.on(9, 'Early'), dur: 2.0, ease: ease.move });
  const shortest = ch('shortest');
  tl.tween(shortest, 1, { at: voice.on(9, 'shortest') - 0.1, dur: 0.6, ease: ease.draw });
  const runTo120 = voice.on(10, 'twenty') + 0.3;
  tl.tween(ep, 120, { at: voice.on(9, 'As'), dur: runTo120 - voice.on(9, 'As'), ease: ease.linear });
  tl.tween(dots, 120, { at: voice.on(9, 'As'), dur: runTo120 - voice.on(9, 'As'), ease: ease.linear });

  // line 10 · 120 episodes; the dice still roll
  tl.tween(home, 1, { at: runTo120 + 0.2, dur: 0.8, ease: ease.move });
  const dice = ch('dice');
  tl.tween(chart, 0, { at: voice.on(10, 'dice') - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(dice, 1, { at: voice.on(10, 'dice') - 0.2, dur: 0.5, ease: ease.pop });
  const roll = ch('roll');
  tl.tween(roll, 1, { at: voice.on(10, 'dice') - 0.2, dur: voice.duration - voice.on(10, 'dice'), ease: ease.linear });

  // line 11 · exploration off: the greedy walk
  const l11 = voice.at(11);
  tl.tween(epBadge, 0, { at: l11 + 0.1, dur: 0.5, ease: ease.move });
  const diceOff = ch('diceOff');
  tl.tween(diceOff, 1, { at: voice.on(11, 'off') - 0.2, dur: 0.5, ease: ease.enter });
  const walk2 = ch('walk2');
  tl.set(home, 0, voice.on(11, 'follow'));
  tl.tween(walk2, 10, { at: voice.on(11, 'follow'), dur: voice.on(11, 'reward') - voice.on(11, 'follow') + 0.3, ease: ease.linear });
  const goldFlash2 = ch('goldFlash2');
  tl.tween(goldFlash2, 1, { at: voice.on(11, 'reward') + 0.3, dur: 0.9, ease: ease.linear });
  const optimal = ch('optimal');
  tl.tween(optimal, 1, { at: voice.on(11, 'optimal') - 0.1, dur: 0.5, ease: ease.enter });
  const blind = ch('blind');
  tl.tween(blind, 1, { at: voice.on(11, 'blind') - 0.2, dur: 0.5, ease: ease.pop });

  // line 12 · that is Q-learning
  const l12 = voice.at(12);
  for (const c of [dice, diceOff, optimal, blind]) tl.tween(c, 0, { at: l12, dur: 0.5, ease: ease.move });
  const stepsOut = ch('stepsOut');
  tl.tween(stepsOut, 1, { at: l12, dur: 0.5, ease: ease.move });
  const qName = ch('qName');
  tl.tween(qName, 1, { at: voice.on(12, 'Q') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(card, 1, { at: voice.on(12, 'trust') - 0.2, dur: 0.6, ease: ease.enter });
  const gapLit = ch('gapLit');
  tl.tween(gapLit, 1, { at: voice.on(12, 'trust') - 0.1, dur: 0.5, ease: ease.enter });
  const seep = ch('seep');
  tl.tween(seep, 1, { at: voice.on(12, 'let') - 0.1, dur: 1.8, ease: ease.draw });
  const bonks = ch('bonks');
  tl.tween(bonks, 1, { at: voice.on(12, 'bump') - 0.2, dur: 1.2, ease: ease.linear });

  // line 13 · next: skip the values
  const l13 = voice.at(13);
  for (const c of [qName, card, gapLit]) tl.tween(c, 0, { at: l13, dur: 0.5, ease: ease.move });
  const chain = ch('chain');
  tl.tween(chain, 1, { at: voice.on(13, 'learn') - 0.1, dur: 1.3, ease: ease.linear });
  const skip = ch('skip');
  tl.tween(skip, 1, { at: voice.on(13, 'skip') - 0.1, dur: 0.5, ease: ease.move });
  const behavior = ch('behavior');
  tl.tween(behavior, 1, { at: voice.on(13, 'adjust') - 0.1, dur: 0.8, ease: ease.move });

  return {
    tl, life, oldMap, tear, unknown, bubble, actObs, crossed, target, oneStep, exp, card, qTag, litBelief, litEvidence,
    evTag, bars, gapTag, nudge, alphaTag, pulse, epBadge, zeros, walk1, nothing, goldFlash, fired, seed, half, home,
    ripple, knows, ep, drag, sum225, sum75, inset, nowTag, chart, dots, shortest, dice, roll, diceOff, walk2, goldFlash2,
    optimal, blind, stepsOut, qName, gapLit, seep, bonks, chain, skip, behavior,
  };
}
const scene = buildScene();

function qAt(ep: number): number[][] {
  const k = Math.max(0, Math.min(N_EP - 1, Math.floor(ep)));
  const f = clamp01(ep - k);
  return MAXQ[k].map((row, r) => row.map((v, c) => lerp(v, MAXQ[k + 1][r][c], f)));
}

/** where the token is inside episode k (0-based) at fraction f, and whether it is bumping */
function inEpisode(k: number, f: number): { c: number; r: number; look: [number, number]; bumpU: number } {
  const e = EPS[Math.max(0, Math.min(N_EP - 1, k))];
  const n = e.cells.length - 1;
  const pos = clamp01(f) * n;
  const i = Math.min(n - 1, Math.floor(pos));
  const u = pos - i;
  const a = e.cells[i];
  const b = e.cells[i + 1];
  const bumpU = e.bumps[i + 1] ? u : 0;
  return { c: lerp(a.c, b.c, smooth(u)), r: lerp(a.r, b.r, smooth(u)), look: [b.c - a.c, b.r - a.r], bumpU };
}

function Mini({ x, y, s, V, opacity }: { x: number; y: number; s: number; V: number[][]; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {V.map((row, r) =>
        row.map((v, c) => {
          const wall = isWall6(c, r);
          const goal = c === GOAL6.c && r === GOAL6.r;
          return <rect key={`${c}${r}`} x={x + c * s + 1.5} y={y + r * s + 1.5} width={s - 3} height={s - 3} rx={3} fill={goal ? GOLD : wall ? '#3a4150' : heat(v)} />;
        }),
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const oldMap = s.get(S.oldMap);
  const epF = s.get(S.ep);
  const seedU = s.get(S.seed);
  const zeros = s.get(S.zeros);

  // the values on the board: chapter 2's map at the start, then the run's beliefs
  const learned = epF > 0 ? qAt(epF) : MAXQ[1].map((row) => row.map((v) => v * seedU));
  const V = learned.map((row, r) => row.map((v, c) => Math.max(v, V6[r][c] * oldMap)));

  // token
  const walk1 = s.get(S.walk1);
  const walk2 = s.get(S.walk2);
  const homeU = s.get(S.home);
  let tc = START6.c;
  let tr = START6.r;
  let look: [number, number] = [0.3, -0.4];
  let bumpU = 0;
  const oneStep = s.get(S.oneStep);
  if (oneStep > 0) {
    tr = 5 - smooth(oneStep);
    look = [0, -1];
  }
  let from: { c: number; r: number } | null = null;
  if (walk1 > 0 && walk1 <= 38) {
    const p = inEpisode(0, walk1 / 38);
    tc = p.c;
    tr = p.r;
    look = p.look;
    bumpU = p.bumpU;
    from = { c: tc, r: tr };
  }
  if (walk1 >= 38 && epF <= 0) from = { c: GOAL6.c, r: GOAL6.r };
  if (epF > 0) {
    const k = Math.min(N_EP - 1, Math.floor(epF));
    const p = inEpisode(k, epF >= N_EP ? 1 : epF - k);
    tc = p.c;
    tr = p.r;
    look = p.look;
    bumpU = p.bumpU;
    from = { c: tc, r: tr };
  }
  if (from && homeU > 0) {
    tc = lerp(from.c, START6.c, homeU);
    tr = lerp(from.r, START6.r, homeU);
    look = [0.3, -0.4];
    bumpU = 0;
  }
  if (walk2 > 0) {
    const i = Math.min(9, Math.floor(walk2));
    const f = smooth(walk2 - i);
    const a = GREEDY[i];
    const b = GREEDY[Math.min(GREEDY.length - 1, i + 1)];
    tc = lerp(a.c, b.c, f);
    tr = lerp(a.r, b.r, f);
    look = [b.c - a.c, b.r - a.r];
    bumpU = 0;
  }
  const bob = Math.sin(life * 520) * 2;
  const squash = bumpU > 0 ? bump(bumpU) : 0;
  const tokenHome = Math.abs(tc - START6.c) < 0.01 && Math.abs(tr - START6.r) < 0.01;

  const tiles: ReactElement[] = [];
  const halos: ReactElement[] = [];
  const nums: ReactElement[] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (isWall6(c, r)) {
        tiles.push(<WallBlock key={`w${c}${r}`} id={ID} x={X(c)} y={Yc(r)} s={G.cell} />);
        continue;
      }
      if (c === GOAL6.c && r === GOAL6.r) continue;
      const v = V[r][c];
      tiles.push(<Tile key={`t${c}${r}`} id={ID} x={X(c)} y={Yc(r)} s={G.cell} glow={v} />);
      if (v > 0.02) halos.push(<circle key={`h${c}${r}`} cx={CX(c)} cy={CY(r)} r={G.cell * 0.95} fill={VALUE_HOT} opacity={0.13 * v} />);
      const route = ON_ROUTE(c, r);
      const isStart = c === START6.c && r === START6.r;
      const under = isStart && tokenHome;
      const nx = CX(c) + (under ? 14 : 0);
      const ny = under ? CY(r) + 30 : CY(r) + 10;
      const size = under ? 21 : 26;
      const special = c === 4 && r === 0 && seedU > 0 && epF <= 0;
      if ((route || special) && v > 0.004) {
        nums.push(
          <text key={`n${c}${r}`} x={nx} y={ny} fontSize={size} fill={INK} textAnchor="middle" fontWeight={700} fontFamily={ui} stroke="#3a0d18" strokeWidth={4} strokeOpacity={0.8} paintOrder="stroke" opacity={clamp01((v - 0.04) / 0.03)}>
            {fmtV(v)}
          </text>,
        );
      } else if (route && zeros > 0.01 && v <= 0.004) {
        nums.push(
          <text key={`n${c}${r}`} x={nx} y={ny} fontSize={size} fill={DIM} textAnchor="middle" fontWeight={600} fontFamily={ui} opacity={zeros * 0.9}>
            0
          </text>,
        );
      }
    }
  }

  const tear = s.get(S.tear);
  const ripple = s.get(S.ripple);
  const dotsN = s.get(S.dots);
  const chartU = s.get(S.chart);
  const epShown = epF > 0 ? Math.min(N_EP, Math.ceil(epF - 0.02)) : 1;
  const stepsShown = walk1 > 0 ? Math.min(38, Math.round(walk1)) : 0;

  return (
    <g>
      <Defs id={ID} />
      {/* the board plate */}
      <rect x={G.x0 - 14} y={G.y0 - 14} width={G.cell * 6 + 28} height={G.cell * 6 + 28} rx={22} fill="#0e1117" stroke="#ffffff" strokeOpacity={0.08} strokeWidth={2} />
      {halos}
      {tiles}
      {/* chapter 2's route, draining away */}
      {oldMap > 0.01 && <path d={partial(ROUTE_PX, 1)} fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={oldMap} />}
      {/* the learned route of line 11 */}
      {walk2 > 0.01 && <path d={partial(GREEDY_PX, walk2 / 10)} fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
      <GoldSquare id={ID} x={X(GOAL6.c)} y={Yc(GOAL6.r)} s={G.cell} flash={Math.max(bump(s.get(S.goldFlash)), bump(s.get(S.goldFlash2)))} />
      {nums}
      {/* the seed: one lit square */}
      {ripple > 0.01 && ripple < 1 &&
        [0, 1, 2].map((j) => {
          const u = clamp01(ripple * 1.6 - j * 0.3);
          if (u <= 0 || u >= 1) return null;
          return <circle key={j} cx={CX(4)} cy={CY(0)} r={G.cell * (0.45 + 1.4 * u)} fill="none" stroke={VALUE_LIT} strokeWidth={3} opacity={1 - u} />;
        })}
      {/* line 7: value dragged one step back */}
      {s.get(S.drag) > 0.01 && <Arrow x1={CX(4) - 14} y1={CY(0) - 24} x2={lerp(CX(4) - 14, CX(3) + 14, s.get(S.drag))} y2={CY(0) - 24} color={VALUE_LIT} width={5} head={16} />}
      {/* line 12: value seeping back from the reward */}
      {s.get(S.seep) > 0.01 && (
        <g>
          <path d={partial(BACK_PX, s.get(S.seep))} fill="none" stroke={VALUE_LIT} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.25} />
          <path d={partial(BACK_PX, s.get(S.seep))} fill="none" stroke={VALUE_LIT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          {s.get(S.seep) > 0.98 && <Arrow x1={BACK_PX[BACK_PX.length - 2][0]} y1={BACK_PX[BACK_PX.length - 2][1]} x2={BACK_PX[BACK_PX.length - 1][0]} y2={BACK_PX[BACK_PX.length - 1][1]} color={VALUE_LIT} width={5} head={18} />}
        </g>
      )}
      {[
        [2, 0],
        [0, 1],
        [0, 3],
      ].map(([c, r], j) => {
        const u = clamp01(s.get(S.bonks) * 3 - j);
        return <Bonk key={`b${j}`} x={CX(c) - 26} y={CY(r) - 22} u={u > 0 && u < 1 ? u : 0} />;
      })}
      {/* the token */}
      <Token id={ID} x={CX(tc) - (tokenHome && zeros > 0 ? 10 : 0) - squash * look[0] * 8} y={CY(tr) + bob - (tokenHome && zeros > 0 ? 8 : 0) - squash * look[1] * 8} r={G.cell * (tokenHome && zeros > 0 ? 0.27 : 0.31)} look={look} squash={squash} />
      {bumpU > 0.05 && bumpU < 0.95 && <Bonk x={CX(tc) + look[0] * 34} y={CY(tr) + look[1] * 34} u={bumpU} size={18} />}
      {/* line 0: the agent's own view: no map */}
      {s.get(S.bubble) > 0.01 && (
        <g opacity={s.get(S.bubble)} transform={`translate(${CX(tc) + 54},${CY(tr) - 74})`}>
          <circle cx={-32} cy={42} r={6} fill="#e9e4d8" />
          <circle cx={-20} cy={28} r={9} fill="#e9e4d8" />
          <ellipse cx={28} cy={-6} rx={54} ry={40} fill="#e9e4d8" />
          <text x={28} y={14} fontSize={52} fill="#1a1c22" textAnchor="middle" fontWeight={800} fontFamily={ui}>
            ?
          </text>
        </g>
      )}

      {/* ── the right column ── */}
      {/* the rulebook, torn */}
      {tear < 1 && (
        <g opacity={1 - smooth((tear - 0.6) / 0.4)}>
          <Rulebook x={PX - 170} y={330} s={110} grey={1} tear={tear} />
          <g opacity={1 - clamp01(tear * 3)}>
            <Label x={PX - 90} y={302} size={32} weight={800} anchor="start">
              we needed the rules
            </Label>
          </g>
        </g>
      )}
      <Label x={PX} y={268} size={44} weight={800} color={TROUBLE} opacity={s.get(S.unknown)}>
        rules: unknown
      </Label>
      {s.get(S.actObs) > 0.01 && (
        <g opacity={s.get(S.actObs)}>
          <Label x={PX - 110} y={396} size={44} weight={800}>
            act
          </Label>
          <Arrow x1={PX - 50} y1={382} x2={PX + 30} y2={382} color={SOFT} width={4} head={16} />
          <Label x={PX + 130} y={396} size={44} weight={800}>
            observe
          </Label>
        </g>
      )}
      {s.get(S.crossed) > 0.01 && (
        <g opacity={s.get(S.crossed)}>
          <Rulebook x={PX - 150} y={300} s={100} grey={1} />
          <path d={`M${PX - 205} 245 L${PX - 95} 355 M${PX - 95} 245 L${PX - 205} 355`} stroke={TROUBLE} strokeWidth={8} strokeLinecap="round" />
          <Label x={PX - 70} y={292} size={30} weight={700} anchor="start">
            value iteration
          </Label>
          <Label x={PX - 70} y={328} size={30} weight={700} anchor="start">
            needed the rulebook
          </Label>
        </g>
      )}
      {s.get(S.target) > 0.01 && (
        <g opacity={s.get(S.target)}>
          <Label x={PX} y={232} size={32} weight={700}>
            goal: the same numbers
          </Label>
          <Mini x={PX - 78} y={256} s={26} V={V6} opacity={1} />
          <Label x={PX} y={448} size={22} weight={500} color={SOFT}>
            chapter 2's map
          </Label>
        </g>
      )}
      {s.get(S.exp) > 0.01 && (
        <g opacity={s.get(S.exp)}>
          <Label x={PX} y={250} size={36} weight={800}>
            one step = one experience
          </Label>
          {[
            { t: 'was here', icon: 'sq' },
            { t: 'did this', icon: 'arrow' },
            { t: 'got this', icon: 'zero' },
            { t: 'landed there', icon: 'sq2' },
          ].map((it, i) => {
            const x = PX - 225 + i * 150;
            const o = clamp01(s.get(S.exp) * 4 - i);
            return (
              <g key={it.t} opacity={o}>
                {it.icon === 'sq' && <rect x={x - 26} y={302} width={52} height={52} rx={8} fill="#262b37" stroke={INK} strokeWidth={2.5} />}
                {it.icon === 'sq2' && <rect x={x - 26} y={302} width={52} height={52} rx={8} fill="#262b37" stroke={GOLD} strokeWidth={2.5} />}
                {it.icon === 'arrow' && <Arrow x1={x} y1={350} x2={x} y2={304} color={INK} width={6} head={18} />}
                {it.icon === 'zero' && (
                  <text x={x} y={344} fontSize={40} fill={INK} textAnchor="middle" fontWeight={800} fontFamily={ui}>
                    0
                  </text>
                )}
                <Label x={x} y={392} size={22} weight={600} color={SOFT}>
                  {it.t}
                </Label>
              </g>
            );
          })}
        </g>
      )}
      {/* the formula card */}
      <Card x={PX} y={96} w={590} h={88} id={ID} opacity={s.get(S.card)} glow={Math.max(bump(s.get(S.pulse)), s.get(S.gapLit))}>
        <Formula
          x={PX}
          y={106}
          size={26}
          parts={[
            { t: 'Q(s,a) ← ' },
            { t: 'Q(s,a)', lit: s.get(S.litBelief) },
            { t: ' + α (' },
            { t: 'R + γ max Q(s′,a′)', lit: Math.max(s.get(S.litEvidence), s.get(S.gapLit)), color: s.get(S.litEvidence) > 0.5 ? GOLD : undefined },
            { t: ' − Q(s,a)', lit: s.get(S.gapLit) },
            { t: ')' },
          ]}
        />
      </Card>
      {s.get(S.qTag) > 0.01 && (
        <g opacity={s.get(S.qTag)}>
          <Label x={PX} y={196} size={26} weight={600} color={SOFT}>
            Q = how good one move is from one square
          </Label>
          <g opacity={s.get(S.litBelief)}>
            <Label x={PX - 120} y={292} size={30} weight={800} color={VALUE_LIT}>
              belief
            </Label>
            <Label x={PX - 120} y={352} size={56} weight={800}>
              0
            </Label>
          </g>
          <g opacity={s.get(S.evTag)}>
            <Label x={PX + 110} y={292} size={30} weight={800} color={GOLD}>
              evidence
            </Label>
            <Label x={PX + 110} y={332} size={24} weight={500} color={SOFT}>
              reward + 0.9 ×
            </Label>
            <Label x={PX + 110} y={362} size={24} weight={500} color={SOFT}>
              best next belief
            </Label>
          </g>
        </g>
      )}
      {/* line 3: belief, evidence, the gap */}
      {s.get(S.bars) > 0.01 && (() => {
        const o = s.get(S.bars);
        const base = 440;
        const H = 220;
        const b0 = 0.3;
        const ev = 0.8;
        const nb = lerp(b0, (b0 + ev) / 2, s.get(S.nudge));
        return (
          <g opacity={o}>
            <rect x={PX - 170} y={base - H * nb} width={90} height={H * nb} rx={8} fill={VALUE} />
            <rect x={PX - 170} y={base - H * nb} width={90} height={6} rx={3} fill={VALUE_LIT} />
            <rect x={PX - 40} y={base - H * ev} width={90} height={H * ev} rx={8} fill={GOLD} opacity={0.9} />
            <Label x={PX - 125} y={base + 32} size={26} weight={700} color={VALUE_LIT}>
              belief
            </Label>
            <Label x={PX + 5} y={base + 32} size={26} weight={700} color={GOLD}>
              evidence
            </Label>
            {/* the gap */}
            <line x1={PX - 185} x2={PX + 60} y1={base - H * b0} y2={base - H * b0} stroke={SOFT} strokeDasharray="4 5" strokeWidth={1.5} opacity={1 - s.get(S.nudge)} />
            <path d={`M${PX + 70} ${base - H * ev} h14 V${base - H * nb} h-14`} fill="none" stroke={INK} strokeWidth={3} />
            <g opacity={s.get(S.gapTag)}>
              <Label x={PX + 96} y={base - H * (ev + nb) / 2 - 4} size={30} weight={800} anchor="start">
                gap =
              </Label>
              <Label x={PX + 96} y={base - H * (ev + nb) / 2 + 26} size={22} weight={500} color={SOFT} anchor="start">
                temporal difference
              </Label>
              <Label x={PX + 96} y={base - H * (ev + nb) / 2 + 52} size={22} weight={500} color={SOFT} anchor="start">
                error
              </Label>
            </g>
            <Label x={PX - 60} y={196} size={30} weight={800} opacity={s.get(S.alphaTag)}>
              α = 0.5: move half the gap
            </Label>
            <Label x={PX + 200} y={base + 32} size={20} weight={500} color={DIM}>
              a sketch
            </Label>
          </g>
        );
      })()}
      {/* the episode counter */}
      {s.get(S.epBadge) > 0.01 && (
        <g opacity={s.get(S.epBadge)}>
          <text x={PX - 40} y={224} textAnchor="middle" fontFamily={ui} fill={INK} stroke="#07090d" strokeWidth={5} strokeOpacity={0.7} paintOrder="stroke" fontSize={40}>
            <tspan fontSize={36} fontWeight={600} fill={SOFT}>
              {'episode '}
            </tspan>
            <tspan fontSize={84} fontWeight={800}>
              {epShown}
            </tspan>
          </text>
          <Label x={PX - 40} y={260} size={22} weight={500} color={DIM}>
            a recorded run
          </Label>
        </g>
      )}
      {walk1 > 0.01 && epF <= 0 && s.get(S.home) < 0.5 && (
        <Label x={PX - 40} y={310} size={30} weight={700} color={SOFT}>
          {`steps: ${stepsShown}`}
        </Label>
      )}
      <Label x={PX - 40} y={410} size={30} weight={700} opacity={zeros * (1 - s.get(S.seed)) * (s.get(S.epBadge) > 0.5 ? 1 : 0) * (1 - s.get(S.nothing))}>
        all beliefs 0
      </Label>
      <Label x={PX - 40} y={410} size={28} weight={700} opacity={s.get(S.nothing)}>
        no step has led anywhere valuable
      </Label>
      {s.get(S.fired) > 0.01 && (
        <g opacity={s.get(S.fired)}>
          <Label x={PX - 40} y={380} size={30} weight={700}>
            0 + 0.5 × (1 + 0.9 × 0 − 0) = 0.5
          </Label>
        </g>
      )}
      <Label x={PX - 40} y={474} size={84} weight={800} color={VALUE_LIT} opacity={s.get(S.half)}>
        0.5
      </Label>
      <Label x={PX - 40} y={380} size={36} weight={800} color={VALUE_LIT} opacity={s.get(S.knows)}>
        1 square knows something true
      </Label>
      {s.get(S.sum225) > 0.01 && (
        <g opacity={s.get(S.sum225)}>
          <Label x={PX - 40} y={340} size={22} weight={500} color={DIM}>
            worked out
          </Label>
          <Label x={PX - 40} y={378} size={30} weight={700}>
            0 + 0.5 × (0 + 0.9 × 0.5) = 0.225
          </Label>
        </g>
      )}
      <Label x={PX - 40} y={432} size={30} weight={700} opacity={s.get(S.sum75)}>
        second win: 0.5 → 0.75
      </Label>
      {s.get(S.inset) > 0.01 && (
        <g opacity={s.get(S.inset)}>
          <Mini x={PX - 118} y={318} s={26} V={V6} opacity={1} />
          <Label x={PX - 40} y={500} size={22} weight={600} color={SOFT}>
            chapter 2: computed with the rules
          </Label>
        </g>
      )}
      <Label x={PX - 40} y={302} size={28} weight={700} color={VALUE_LIT} opacity={s.get(S.nowTag)}>
        now: learned by bumping
      </Label>
      {/* line 9: steps per episode */}
      {chartU > 0.01 && (
        <g opacity={chartU}>
          <Label x={CH.x0 - 40} y={CH.y1 - 26} size={26} weight={700} anchor="start">
            steps per episode
          </Label>
          <line x1={CH.x0} y1={CH.y0} x2={CH.x1} y2={CH.y0} stroke={SOFT} strokeWidth={2} />
          <line x1={CH.x0} y1={CH.y0} x2={CH.x0} y2={CH.y1} stroke={SOFT} strokeWidth={2} />
          {[100].map((v) => (
            <Label key={v} x={CH.x0 - 10} y={chY(v) + 7} size={20} weight={500} color={DIM} anchor="end">
              {String(v)}
            </Label>
          ))}
          {[120].map((e) => (
            <Label key={e} x={chX(e)} y={CH.y0 + 26} size={20} weight={500} color={DIM}>
              {String(e)}
            </Label>
          ))}
          {LENGTHS.map((L, i) => {
            const o = clamp01(dotsN - i);
            if (o <= 0.01) return null;
            return <circle key={i} cx={chX(i + 1)} cy={chY(Math.min(100, L))} r={4.5} fill={INK} opacity={o} />;
          })}
          {dotsN > 0.5 && (
            <Label x={chX(1) + 12} y={chY(LENGTHS[0]) + 8} size={24} weight={800} anchor="start">
              38
            </Label>
          )}
          {s.get(S.shortest) > 0.01 && (
            <g opacity={s.get(S.shortest)}>
              <line x1={CH.x0} x2={lerp(CH.x0, CH.x1, s.get(S.shortest))} y1={chY(10)} y2={chY(10)} stroke={GOLD} strokeWidth={2.5} strokeDasharray="8 6" />
              <Label x={CH.x1} y={chY(10) - 26} size={24} weight={700} color={GOLD} anchor="end">
                10 = shortest route
              </Label>
            </g>
          )}
        </g>
      )}
      {/* line 10: the exploration die */}
      {s.get(S.dice) > 0.01 && (() => {
        const o = s.get(S.dice);
        const rot = s.get(S.diceOff) > 0.5 ? 0 : Math.sin(s.get(S.roll) * 400) * 14;
        const face = Math.floor(s.get(S.roll) * 120) % 6;
        const pips = [[0], [1, 5], [1, 0, 5], [1, 2, 4, 5], [1, 2, 0, 4, 5], [1, 2, 3, 6, 4, 5]][face];
        const P = [
          [0, 0],
          [-1, -1],
          [1, -1],
          [-1, 0],
          [1, 1],
          [-1, 1],
          [1, 0],
        ];
        return (
          <g opacity={o}>
            <g transform={`translate(${PX - 190},380) rotate(${rot})`}>
              <rect x={-30} y={-30} width={60} height={60} rx={12} fill={INK} />
              {pips.map((pi) => (
                <circle key={pi} cx={P[pi][0] * 15} cy={P[pi][1] * 15} r={5.5} fill="#1a1c22" />
              ))}
            </g>
            {s.get(S.diceOff) > 0.01 && (
              <path d={`M${PX - 230} ${380 - 40} l80 80`} stroke={TROUBLE} strokeWidth={8} strokeLinecap="round" opacity={s.get(S.diceOff)} />
            )}
            <Label x={PX - 140} y={380 - 4} size={28} weight={800} anchor="start" color={s.get(S.diceOff) > 0.5 ? DIM : INK}>
              ε = 0.2
            </Label>
            <Label x={PX - 140} y={380 + 26} size={22} weight={500} anchor="start" color={SOFT}>
              {s.get(S.diceOff) > 0.5 ? 'exploration off' : '1 move in 5 still random'}
            </Label>
          </g>
        );
      })()}
      {walk2 > 0.01 && (
        <text x={PX - 40} y={224} textAnchor="middle" fontFamily={ui} fill={INK} stroke="#07090d" strokeWidth={5} strokeOpacity={0.7} paintOrder="stroke" fontSize={40} opacity={1 - s.get(S.stepsOut)}>
          <tspan fontSize={84} fontWeight={800}>
            {Math.min(10, Math.ceil(walk2 - 0.4))}
          </tspan>
          <tspan fontSize={36} fontWeight={600} fill={SOFT}>
            {' steps'}
          </tspan>
        </text>
      )}
      <Label x={PX - 40} y={292} size={36} weight={800} color={GOLD} opacity={s.get(S.optimal)}>
        the optimal route
      </Label>
      {s.get(S.blind) > 0.01 && (
        <g opacity={s.get(S.blind)}>
          <g transform={`translate(${PX - 250},${470})`}>
            <circle r={22} fill="#e9e4d8" />
            <rect x={-28} y={-8} width={56} height={14} rx={6} fill="#1a1c22" />
          </g>
          <Label x={PX - 215} y={470} size={34} weight={800} anchor="start" color={VALUE_LIT}>
            learned blind
          </Label>
          <Label x={PX - 215} y={498} size={22} weight={500} anchor="start" color={SOFT}>
            no map, no rules
          </Label>
        </g>
      )}
      <g opacity={s.get(S.qName)}>
        <Label x={PX} y={272} size={56} weight={800} color={VALUE_LIT}>
          Q-learning
        </Label>
        <Label x={PX} y={330} size={32} weight={700} opacity={s.get(S.gapLit)}>
          trust the gap
        </Label>
      </g>
      {/* line 13: what comes next */}
      {s.get(S.chain) > 0.01 && (() => {
        const ch = s.get(S.chain);
        const sk = s.get(S.skip);
        const be = s.get(S.behavior);
        return (
          <g>
            <g opacity={clamp01(ch * 3)}>
              <Label x={PX - 120} y={250} size={38} weight={800} color={VALUE_LIT}>
                learn values
              </Label>
              {sk > 0.01 && <line x1={PX - 240} x2={lerp(PX - 240, PX, sk)} y1={238} y2={238} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round" />}
            </g>
            <g opacity={clamp01(ch * 3 - 1)}>
              <Arrow x1={PX + 10} y1={236} x2={PX + 80} y2={236} color={SOFT} width={4} head={14} />
              <Label x={PX + 150} y={250} size={38} weight={800}>
                act
              </Label>
            </g>
            <Label x={PX - 120} y={296} size={26} weight={600} color={TROUBLE} opacity={sk}>
              skip the values
            </Label>
            {be > 0.01 && (
              <g opacity={be}>
                <path d={`M${PX - 120} 320 C ${PX - 120} 380, ${PX - 40} 400, ${PX + 20} 400`} fill="none" stroke={INK} strokeWidth={4} />
                <Arrow x1={PX + 10} y1={400} x2={PX + 40} y2={400} color={INK} width={4} head={16} />
                <Label x={PX + 150} y={414} size={44} weight={800} color={GOLD}>
                  behavior
                </Label>
                <Label x={PX + 150} y={452} size={24} weight={600} color={SOFT}>
                  adjust it directly
                </Label>
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;
