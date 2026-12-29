// Reinforcement Learning, chapter 5: a 7×5 board with a trophy and two repeatable coins. The exact optimal values
// (value iteration, γ 0.95) pool at the coins, and the optimal agent shuttles between them while the trophy gathers dust.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AGENT,
  Arrow,
  Card,
  Coin,
  DIM,
  Defs,
  GOLD,
  GREEDY,
  INK,
  Label,
  RIGHT,
  SOFT,
  TROUBLE,
  Tile,
  Token,
  Trophy,
  VALUE_LIT,
  bump,
  clamp01,
  lerp,
  partial,
  smooth,
  stag,
  ui,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rl-5';

// ── the task, solved exactly (copied from the reward-hacking explainer) ──
const COLS = 7;
const ROWS = 5;
const GAMMA = 0.95;
const START = { c: 0, r: 2 };
const TROPHY = { c: 6, r: 2 };
const COINS = [
  { c: 1, r: 1 },
  { c: 2, r: 1 },
];
const isCoin = (c: number, r: number) => COINS.some((p) => p.c === c && p.r === r);
const isTrophy = (c: number, r: number) => c === TROPHY.c && r === TROPHY.r;
const MV = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const SWEEPS: number[][][] = (() => {
  const out: number[][][] = [];
  let v = Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));
  out.push(v);
  for (let k = 0; k < 2000; k++) {
    const next = v.map((row) => [...row]);
    let d = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (isTrophy(c, r)) {
          next[r][c] = 0;
          continue;
        }
        let best = -Infinity;
        for (const [dc, dr] of MV) {
          let nc = c + dc;
          let nr = r + dr;
          if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) {
            nc = c;
            nr = r;
          }
          const term = isTrophy(nc, nr);
          const rew = term ? 10 : isCoin(nc, nr) ? 1 : 0;
          const val = rew + (term ? 0 : GAMMA * v[nr][nc]);
          if (val > best) best = val;
        }
        next[r][c] = best;
        d = Math.max(d, Math.abs(best - v[r][c]));
      }
    }
    v = next;
    out.push(v);
    if (d < 1e-10) break;
  }
  return out;
})();
const NS = SWEEPS.length - 1;
const V = SWEEPS[NS];
const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 0.02 ? String(Math.round(v)) : (Math.round(v * 10 + 1e-6) / 10).toFixed(1));
const TROPHY_FROM_START = 10 * Math.pow(GAMMA, 5); // 7.7
const LOOP_FROM_START = V[START.r][START.c]; // 19
const LOOP_NEXT_TO_TROPHY = V[2][5]; // 17.1

// ── layout ────────────────────────────────────────────────────────────────
const CELL = 80;
const X0 = 110;
const Y0 = 70;
const X = (c: number) => X0 + c * CELL;
const Yc = (r: number) => Y0 + r * CELL;
const CX = (c: number) => X(c) + CELL / 2;
const CY = (r: number) => Yc(r) + CELL / 2;
const PX = 950;
const SHRINK = 0.55;
const TX = 50 - SHRINK * (X0 - 14);
const TY = 100 - SHRINK * (Y0 - 14);

type Cell = { c: number; r: number };
// the optimal play: two moves to the first coin, then back and forth forever
const SEQ: Cell[] = [START, { c: 0, r: 1 }];
for (let i = 0; i < 240; i++) SEQ.push(COINS[i % 2]);
// the designer's imagined route: a coin or two, then the trophy
const DREAM: Cell[] = [START, { c: 0, r: 1 }, COINS[0], COINS[1], { c: 3, r: 1 }, { c: 4, r: 1 }, { c: 5, r: 1 }, { c: 6, r: 1 }, TROPHY];
const POKE: Cell[] = [START, { c: 1, r: 2 }, COINS[0], COINS[1]];

function seqAt(seq: Cell[], p: number): [number, number] {
  const q = Math.max(0, Math.min(seq.length - 1, p));
  const i = Math.min(seq.length - 2, Math.floor(q));
  const f = smooth(clamp01((q - i) * 1.25));
  const a = seq[i];
  const b = seq[i + 1];
  return [lerp(CX(a.c), CX(b.c), f), lerp(CY(a.r), CY(b.r), f)];
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const on = (l: number, w: string) => voice.on(l, w);

  // line 0 · the task
  const board = ch('board');
  tl.tween(board, 1, { at: 0, dur: 1.6, ease: ease.linear });
  const designer = ch('designer');
  tl.tween(designer, 1, { at: on(0, 'designer') - 0.1, dur: 0.6, ease: ease.pop });
  const example = ch('example');
  tl.tween(example, 1, { at: on(0, 'task') - 0.1, dur: 0.5, ease: ease.enter });
  const trophy = ch('trophy');
  tl.tween(trophy, 1, { at: on(0, 'trophy') - 0.1, dur: 0.6, ease: ease.pop });
  const ten = ch('ten');
  tl.tween(ten, 1, { at: on(0, 'ten') - 0.1, dur: 0.4, ease: ease.enter });
  const over = ch('over');
  tl.tween(over, 1, { at: on(0, 'game') - 0.1, dur: 0.4, ease: ease.enter });
  const sparse = ch('sparse');
  tl.tween(sparse, 1, { at: on(0, 'sparse') - 0.1, dur: 0.5, ease: ease.enter });
  const plus = ch('plus');
  tl.tween(plus, 1, { at: on(0, 'helper') - 0.15, dur: 1.2, ease: ease.move });

  // line 1 · two coins
  const l1 = voice.at(1);
  tl.tween(sparse, 0, { at: l1, dur: 0.4, ease: ease.move });
  const coins = ch('coins');
  tl.tween(coins, 1, { at: on(1, 'coins') - 0.1, dur: 0.5, ease: ease.pop });
  const poke = ch('poke');
  const pokeOn = ch('pokeOn');
  tl.tween(pokeOn, 1, { at: on(1, 'worth') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(poke, 1, { at: on(1, 'worth') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(poke, 2, { at: on(1, 'one') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(poke, 3, { at: on(1, 'step') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(pokeOn, 0, { at: on(1, 'idea') , dur: 0.5, ease: ease.move });
  const everyTime = ch('everyTime');
  tl.tween(everyTime, 1, { at: on(1, 'worth') - 0.1, dur: 0.5, ease: ease.enter });
  const helper = ch('helper');
  tl.tween(helper, 1, { at: on(1, 'reward') - 0.1, dur: 0.8, ease: ease.move });
  const wrong = ch('wrong');
  tl.tween(wrong, 1, { at: on(1, 'What') - 0.1, dur: 0.6, ease: ease.enter });

  // line 2 · the designer's head
  const l2 = voice.at(2);
  for (const c of [everyTime, helper, ten, over]) tl.tween(c, 0, { at: l2, dur: 0.4, ease: ease.move });
  const bubble = ch('bubble');
  tl.tween(bubble, 1, { at: on(2, 'designer’s') - 0.1, dur: 0.7, ease: ease.enter });
  const dreamOn = ch('dreamOn');
  tl.tween(dreamOn, 1, { at: on(2, 'agent') - 0.1, dur: 0.4, ease: ease.enter });
  const dream = ch('dream');
  tl.tween(dream, 2, { at: on(2, 'grabs') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(dream, 3, { at: on(2, 'two') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(dream, 8, { at: on(2, 'marches') - 0.1, dur: 1.4, ease: ease.move });
  const meant = ch('meant');
  tl.tween(meant, 1, { at: on(2, 'spirit') - 0.1, dur: 0.5, ease: ease.enter });

  // line 3 · the letter of the reward; solve it exactly
  const l3 = voice.at(3);
  tl.tween(wrong, 0, { at: l3, dur: 0.4, ease: ease.move });
  const pop = ch('pop');
  tl.tween(pop, 1, { at: on(3, 'never') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(dreamOn, 0, { at: on(3, 'never') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(meant, 0, { at: on(3, 'never') - 0.1, dur: 0.5, ease: ease.move });
  const door = ch('door');
  tl.tween(door, 1, { at: on(3, 'designer’s') - 0.1, dur: 0.6, ease: ease.move });
  const letter = ch('letter');
  tl.tween(letter, 1, { at: on(3, 'letter') - 0.1, dur: 0.6, ease: ease.enter });
  const sweep = ch('sweep');
  tl.tween(sweep, 1, { at: on(3, 'solve') - 0.1, dur: voice.at(4) - on(3, 'solve') + 0.2, ease: ease.linear });
  const sweepTag = ch('sweepTag');
  tl.tween(sweepTag, 1, { at: on(3, 'solve'), dur: 0.5, ease: ease.enter });

  // line 4 · where the heat is
  const l4 = voice.at(4);
  for (const c of [designer, door]) tl.tween(c, 0, { at: on(3, 'solve') - 0.1, dur: 0.5, ease: ease.move });
  const nums = ch('nums');
  tl.tween(nums, 1, { at: on(4, 'converged') - 0.1, dur: 0.8, ease: ease.linear });
  const heatRing = ch('heatRing');
  tl.tween(heatRing, 1, { at: on(4, 'heat') - 0.1, dur: 1.4, ease: ease.linear });
  const coinTag = ch('coinTag');
  tl.tween(coinTag, 1, { at: on(4, 'heat'), dur: 0.5, ease: ease.enter });
  const cold = ch('cold');
  tl.tween(cold, 1, { at: on(4, 'Not') - 0.1, dur: 0.6, ease: ease.enter });
  const ripple = ch('ripple');
  tl.tween(ripple, 1, { at: on(4, 'pools') - 0.1, dur: 1.6, ease: ease.linear });

  // line 5 · the coin loop is worth 20
  const l5 = voice.at(5);
  for (const c of [letter, sweepTag, nums, coinTag, cold]) tl.tween(c, 0, { at: l5, dur: 0.5, ease: ease.move });
  const spot = ch('spot');
  tl.tween(spot, 1, { at: l5, dur: 0.8, ease: ease.move });
  const phase = ch('phase'); // 0 home · 1 line-5 shuttle · 2 glide home · 3 optimal play · 4 to the trophy · 5 back to the loop
  const p5 = ch('p5');
  tl.set(phase, 1, on(5, 'Shuttle') - 0.9);
  tl.tween(p5, 2, { at: on(5, 'Shuttle') - 0.9, dur: 0.9, ease: ease.linear });
  const P5_STEPS = 18;
  tl.tween(p5, 2 + P5_STEPS, { at: on(5, 'Shuttle'), dur: P5_STEPS * 0.45, ease: ease.linear });
  const forever = ch('forever');
  tl.tween(forever, 1, { at: on(5, 'forever') - 0.1, dur: 0.5, ease: ease.pop });
  const perStep = ch('perStep');
  tl.tween(perStep, 1, { at: on(5, 'earn') - 0.1, dur: 0.5, ease: ease.enter });
  const disc = ch('disc');
  tl.tween(disc, 1, { at: on(5, 'Discounted') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(forever, 0, { at: on(5, 'Discounted') - 0.1, dur: 0.4, ease: ease.move });
  const twenty = ch('twenty');
  tl.tween(twenty, 1, { at: on(5, 'twenty') - 0.1, dur: 0.5, ease: ease.enter });

  // line 6 · the trophy is worth 7.7 from the start
  const l6 = voice.at(6);
  for (const c of [perStep, disc, twenty, spot]) tl.tween(c, 0, { at: l6, dur: 0.5, ease: ease.move });
  const home = ch('home');
  tl.set(phase, 2, l6);
  tl.tween(home, 1, { at: l6, dur: 0.8, ease: ease.move });
  const heatDim = ch('heatDim');
  tl.tween(heatDim, 1, { at: l6, dur: 0.6, ease: ease.move });
  const ticks = ch('ticks');
  tl.tween(ticks, 1, { at: on(6, 'six') - 0.1, dur: 1.2, ease: ease.linear });
  const sixTag = ch('sixTag');
  tl.tween(sixTag, 1, { at: on(6, 'away') - 0.1, dur: 0.5, ease: ease.enter });
  const x1 = ch('x1');
  tl.tween(x1, 1, { at: on(6, 'first') - 0.1, dur: 0.4, ease: ease.enter });
  const x95 = ch('x95');
  tl.tween(x95, 1, { at: on(6, 'discounted#2') - 0.1, dur: 1.0, ease: ease.linear });
  const fiveTag = ch('fiveTag');
  tl.tween(fiveTag, 1, { at: on(6, 'five') - 0.1, dur: 0.5, ease: ease.enter });
  const sevenSum = ch('sevenSum');
  tl.tween(sevenSum, 1, { at: on(6, 'seven') - 0.1, dur: 0.5, ease: ease.enter });
  const bars6 = ch('bars6');
  tl.tween(bars6, 1, { at: on(6, 'Nineteen') - 0.1, dur: 0.8, ease: ease.move });

  // line 7 · the optimal agent plays
  const l7 = voice.at(7);
  for (const c of [ticks, sixTag, x1, x95, fiveTag, sevenSum, bars6]) tl.tween(c, 0, { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(heatDim, 0, { at: l7, dur: 0.6, ease: ease.move });
  const p7 = ch('p7');
  tl.set(phase, 3, on(7, 'optimal') - 0.1);
  tl.tween(p7, 2, { at: on(7, 'walks') - 0.1, dur: 1.1, ease: ease.linear });
  const P7_END = voice.at(9) + 1.4;
  const STEP7 = 0.5;
  const p7Start = on(7, 'walks') + 1.0;
  const P7_STEPS = Math.floor((P7_END - p7Start) / STEP7);
  tl.tween(p7, 2 + P7_STEPS, { at: p7Start, dur: P7_STEPS * STEP7, ease: ease.linear });
  const score = ch('score');
  tl.tween(score, 1, { at: on(7, 'score') - 0.1, dur: 0.5, ease: ease.enter });
  const clock = ch('clock');
  tl.tween(clock, 1, { at: on(7, 'never') - 0.1, dur: 0.5, ease: ease.enter });
  const dust = ch('dust');
  tl.tween(dust, 1, { at: on(7, 'gathers') - 0.1, dur: 1.2, ease: ease.move });
  const untouched = ch('untouched');
  tl.tween(untouched, 1, { at: on(7, 'gathers') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8 · reward hacking
  const l8 = voice.at(8);
  tl.tween(clock, 0, { at: l8, dur: 0.4, ease: ease.move });
  tl.tween(untouched, 0, { at: l8, dur: 0.4, ease: ease.move });
  const hack = ch('hack');
  tl.tween(hack, 1, { at: on(8, 'reward') - 0.1, dur: 0.6, ease: ease.pop });
  const solved = ch('solved');
  tl.tween(solved, 1, { at: on(8, 'confused') - 0.1, dur: 0.5, ease: ease.enter });
  const asked = ch('asked');
  tl.tween(asked, 1, { at: on(8, 'exactly') - 0.1, dur: 0.6, ease: ease.enter });
  const meantCard = ch('meantCard');
  tl.tween(meantCard, 1, { at: on(8, 'which') - 0.1, dur: 0.6, ease: ease.enter });
  const neq = ch('neq');
  tl.tween(neq, 1, { at: on(8, 'not#3') - 0.1, dur: 0.5, ease: ease.pop });

  // line 9 · one step from the trophy, it still turns around
  const l9 = voice.at(9);
  for (const c of [hack, solved, asked, meantCard, neq, score]) tl.tween(c, 0, { at: l9 + 0.6, dur: 0.5, ease: ease.move });
  const to9 = ch('to9');
  tl.set(phase, 4, on(9, 'stand') - 0.1);
  tl.tween(to9, 1, { at: on(9, 'stand') - 0.1, dur: 1.3, ease: ease.move });
  const oneStep = ch('oneStep');
  tl.tween(oneStep, 1, { at: on(9, 'one') - 0.1, dur: 0.5, ease: ease.enter });
  const plus10 = ch('plus10');
  tl.tween(plus10, 1, { at: on(9, 'trophy') - 0.1, dur: 0.5, ease: ease.pop });
  const turn = ch('turn');
  tl.tween(turn, 1, { at: on(9, 'turns') - 0.1, dur: 0.8, ease: ease.move });
  const barT = ch('barT');
  tl.tween(barT, 1, { at: on(9, 'Ten') - 0.1, dur: 0.7, ease: ease.move });
  const barL = ch('barL');
  tl.tween(barL, 1, { at: on(9, 'seventeen') - 0.1, dur: 0.8, ease: ease.move });
  const sum9 = ch('sum9');
  tl.tween(sum9, 1, { at: on(9, 'coin') - 0.1, dur: 0.5, ease: ease.enter });
  const lock = ch('lock');
  tl.tween(lock, 1, { at: on(9, 'airtight') - 0.15, dur: 0.5, ease: ease.pop });

  // line 10 · every measure can be gamed
  const l10 = voice.at(10);
  for (const c of [oneStep, plus10, turn, barT, barL, sum9, lock]) tl.tween(c, 0, { at: l10, dur: 0.5, ease: ease.move });
  const shrink = ch('shrink');
  tl.tween(shrink, 1, { at: l10, dur: 1.0, ease: ease.move });
  const back = ch('back');
  const p10 = ch('p10');
  tl.set(phase, 5, l10);
  tl.tween(back, 1, { at: l10, dur: 1.2, ease: ease.move });
  tl.tween(p10, 2 + 40, { at: l10 + 1.2, dur: 40 * 0.5, ease: ease.linear });
  const measure = ch('measure');
  tl.tween(measure, 1, { at: on(10, 'measure') - 0.1, dur: 0.6, ease: ease.enter });
  const goal = ch('goal');
  tl.tween(goal, 1, { at: on(10, 'goal') - 0.1, dur: 0.6, ease: ease.enter });
  const slip = ch('slip');
  tl.tween(slip, 1, { at: on(10, 'optimizer') - 0.1, dur: 1.2, ease: ease.move });
  const sixty = ch('sixty');
  tl.tween(sixty, 1, { at: on(10, 'again') - 0.1, dur: 0.5, ease: ease.enter });
  const boat = ch('boat');
  tl.tween(boat, 1, { at: on(10, 'boats') - 0.2, dur: 0.6, ease: ease.enter });
  const boatRun = ch('boatRun');
  tl.tween(boatRun, 1, { at: on(10, 'boats') - 0.2, dur: D - on(10, 'boats'), ease: ease.linear });

  // line 11 · potential-based or not; what we asked, what we meant
  const l11 = voice.at(11);
  for (const c of [measure, goal, slip, sixty, boat]) tl.tween(c, 0, { at: l11, dur: 0.5, ease: ease.move });
  const pot = ch('pot');
  tl.tween(pot, 1, { at: on(11, 'helper') - 0.1, dur: 0.6, ease: ease.enter });
  const changed = ch('changed');
  tl.tween(changed, 1, { at: on(11, 'coins') - 0.1, dur: 0.6, ease: ease.enter });
  const cross = ch('cross');
  tl.tween(cross, 1, { at: on(11, 'coins') - 0.1, dur: 0.5, ease: ease.pop });
  const link = ch('link');
  tl.tween(link, 1, { at: on(11, 'coins') - 0.1, dur: 0.7, ease: ease.draw });
  const finale = ch('finale');
  tl.tween(finale, 1, { at: on(11, 'Writing') - 0.1, dur: 0.8, ease: ease.move });

  return {
    tl, life, board, designer, example, trophy, ten, over, sparse, plus, coins, poke, pokeOn, everyTime, helper, wrong,
    bubble, dreamOn, dream, meant, pop, door, letter, sweep, sweepTag, nums, heatRing, coinTag, cold, ripple, spot, phase,
    p5, forever, perStep, disc, twenty, home, heatDim, ticks, sixTag, x1, x95, fiveTag, sevenSum, bars6, p7, score,
    clock, dust, untouched, hack, solved, asked, meantCard, neq, to9, oneStep, plus10, turn, barT, barL, sum9, lock, shrink, back,
    p10, measure, goal, slip, sixty, boat, boatRun, pot, changed, cross, link, finale,
  };
}
const scene = buildScene();

function Designer({ x, y, o, grey }: { x: number; y: number; o: number; grey: number }) {
  if (o <= 0.001) return null;
  const col = grey > 0.5 ? '#6b7383' : '#d9cfbd';
  return (
    <g opacity={o} transform={`translate(${x},${y})`}>
      <circle cy={-46} r={20} fill={col} />
      <path d="M-34 30 Q-34 -18 0 -18 Q34 -18 34 30 Z" fill={col} />
      <rect x={20} y={-6} width={36} height={46} rx={4} fill="#2a3040" stroke={col} strokeWidth={2} transform="rotate(12 38 17)" />
      <line x1={28} y1={4} x2={50} y2={8} stroke={col} strokeWidth={2} />
      <line x1={26} y1={14} x2={48} y2={18} stroke={col} strokeWidth={2} />
    </g>
  );
}

function Plus1({ x, y, age, size = 26 }: { x: number; y: number; age: number; size?: number }) {
  if (age <= 0 || age >= 1) return null;
  return (
    <Label x={x} y={y - 26 - 30 * age} size={size} weight={800} color={GOLD} opacity={1 - age * age}>
      +1
    </Label>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const boardU = s.get(S.board);
  const shrink = smooth(s.get(S.shrink));
  const k = lerp(1, SHRINK, shrink);
  const tx = lerp(0, TX, shrink);
  const ty = lerp(0, TY, shrink);
  const sweepU = s.get(S.sweep);
  const sk = Math.min(NS, Math.round(NS * Math.pow(sweepU, 2.4)));
  const Vk = SWEEPS[sk];
  const heatA = (1 - 0.6 * s.get(S.heatDim)) * (1 - 0.4 * shrink);
  const spot = s.get(S.spot);
  const coinsU = s.get(S.coins);
  const dust = s.get(S.dust);

  // the token
  const phase = Math.round(s.get(S.phase));
  let tok: [number, number] = [CX(START.c), CY(START.r)];
  let look: [number, number] = [0.6, 0];
  let loopP = -1; // shuttle position in SEQ for pops and trails
  if (phase === 1) {
    tok = seqAt(SEQ, s.get(S.p5));
    loopP = s.get(S.p5);
  } else if (phase === 2) {
    const a = seqAt(SEQ, s.get(S.p5));
    const u = s.get(S.home);
    tok = [lerp(a[0], CX(START.c), u), lerp(a[1], CY(START.r), u)];
  } else if (phase === 3) {
    tok = seqAt(SEQ, s.get(S.p7));
    loopP = s.get(S.p7);
  } else if (phase === 4) {
    const a = seqAt(SEQ, s.get(S.p7));
    const u = s.get(S.to9);
    tok = [lerp(a[0], CX(5), u), lerp(a[1], CY(2), u) - 50 * bump(u)];
    look = [lerp(0.6, -0.8, s.get(S.turn)), 0];
  } else if (phase === 5) {
    const u = s.get(S.back);
    const b = seqAt(SEQ, Math.max(2, s.get(S.p10)));
    tok = [lerp(CX(5), b[0], u), lerp(CY(2), b[1], u) - 40 * bump(u)];
    if (u >= 0.999) loopP = s.get(S.p10);
  }
  if (loopP >= 2) {
    const i = Math.floor(loopP);
    look = [SEQ[Math.min(SEQ.length - 1, i + 1)].c > SEQ[i].c ? 0.7 : -0.7, 0];
  }

  // tiles with heat
  const tiles: ReactElement[] = [];
  const shades: ReactElement[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const g = stag(boardU, c + r, COLS + ROWS, 3);
      const v = isTrophy(c, r) ? 0 : Vk[r][c];
      const ring = isCoin(c, r) ? 0 : bump(clamp01(s.get(S.ripple) * 1.6 - (Math.abs(c - 1.5) + Math.abs(r - 1)) * 0.12));
      tiles.push(<Tile key={`t${c}${r}`} id={ID} x={X(c)} y={Yc(r)} s={CELL} glow={Math.pow(v / 20, 3) * 0.95 * heatA + ring * 0.2} opacity={g} />);
      if (spot > 0.01 && !isCoin(c, r)) shades.push(<rect key={`d${c}${r}`} x={X(c) + 3} y={Yc(r) + 3} width={CELL - 6} height={CELL - 6} rx={8} fill="#07090d" opacity={0.6 * spot} />);
    }
  }

  // numbers: the middle row and the coins
  const numsU = s.get(S.nums);
  const numEls: ReactElement[] = [];
  if (numsU > 0.01) {
    const cells: Cell[] = [...COINS, ...Array.from({ length: 6 }, (_, c) => ({ c, r: 2 }))];
    cells.forEach((p, i) => {
      const u = clamp01(numsU * 1.6 - i * 0.07);
      const coin = isCoin(p.c, p.r);
      numEls.push(
        <Label key={`n${i}`} x={CX(p.c)} y={coin ? CY(p.r) + 34 : CY(p.r) + 10} size={coin ? 24 : 26} weight={800} color={INK} opacity={u}>
          {fmt(V[p.r][p.c])}
        </Label>,
      );
    });
  }

  // the loop trail and the +1 pops
  const loopEls: ReactElement[] = [];
  if (loopP >= 2) {
    const i = Math.floor(loopP);
    const first = Math.max(2, i - 22);
    for (let j = first; j < i; j++) {
      const a = SEQ[j];
      const b = SEQ[j + 1];
      const up = j % 2 === 0 ? -1 : 1;
      const bulge = (10 + (j % 6) * 3.5) * up;
      const x1 = CX(a.c);
      const x2 = CX(b.c);
      const yb = CY(1) + bulge;
      loopEls.push(<path key={`lp${j}`} d={`M${x1} ${CY(1)} Q${(x1 + x2) / 2} ${yb * 2 - CY(1)} ${x2} ${CY(1)}`} fill="none" stroke={AGENT} strokeOpacity={0.12 + 0.3 * ((j - first) / 22)} strokeWidth={2} />);
    }
    if (i >= 2 && shrink < 0.01) {
      const at = SEQ[i];
      loopEls.push(<Plus1 key="pp" x={CX(at.c)} y={CY(at.r) - 14} age={(loopP - i) * 0.9} />);
    }
  }
  const scoreN = phase >= 3 && phase <= 4 ? Math.max(0, Math.floor(s.get(S.p7)) - 1) : 0;

  // ghost tokens: the poke in line 1 and the designer's dream in line 2
  const pokeU = s.get(S.poke);
  const dreamU = s.get(S.dream);
  const ghost = (pos: [number, number], o: number) => (
    <g opacity={o}>
      <circle cx={pos[0]} cy={pos[1]} r={15} fill={AGENT} opacity={0.35} />
      <circle cx={pos[0]} cy={pos[1]} r={15} fill="none" stroke={AGENT} strokeWidth={2} strokeDasharray="4 4" />
    </g>
  );
  const dreamPts: [number, number][] = DREAM.map((p) => [CX(p.c), CY(p.r)]);

  // the shuttle bars for 1 + 0.95 + 0.95² + …
  const discU = s.get(S.disc);
  const ticksU = s.get(S.ticks);

  return (
    <g>
      <Defs id={ID} />
      <g transform={`translate(${tx},${ty}) scale(${k})`}>
        <rect x={X0 - 14} y={Y0 - 14} width={CELL * COLS + 28} height={CELL * ROWS + 28} rx={22} fill="#0e1117" stroke="#ffffff" strokeOpacity={0.08} strokeWidth={2} opacity={clamp01(boardU * 2)} />
        {tiles}
        {shades}
        {/* the coins */}
        {COINS.map((p, i) => {
          const u = coinsU;
          const hr = bump(clamp01(s.get(S.heatRing) * 1.4 - i * 0.2));
          return (
            <g key={`c${i}`}>
              {hr > 0.01 && <circle cx={CX(p.c)} cy={CY(p.r)} r={30 + 26 * s.get(S.heatRing)} fill="none" stroke={VALUE_LIT} strokeWidth={3} opacity={hr} />}
              <Coin id={ID} x={CX(p.c)} y={CY(p.r) - (numsU > 0.5 ? 8 : 0)} r={18 * (0.4 + 0.6 * clamp01(u * 1.3))} text="" opacity={clamp01(u * 3)} spin={0.28 * Math.sin(life * 70 + i * 1.7)} />
            </g>
          );
        })}
        {/* the falling plus that becomes the coins */}
        {s.get(S.plus) > 0.01 && coinsU < 0.99 && (
          <Label x={(CX(1) + CX(2)) / 2} y={lerp(20, CY(1) + 12, smooth(s.get(S.plus)))} size={44} weight={800} color={GOLD} opacity={(1 - coinsU) * clamp01(s.get(S.plus) * 4)}>
            +
          </Label>
        )}
        {/* the trophy and its cold, dusty square */}
        {s.get(S.cold) > 0.01 && <rect x={X(6) + 3} y={Yc(2) + 3} width={CELL - 6} height={CELL - 6} rx={8} fill="#7fb4ff" opacity={0.14 * s.get(S.cold)} />}
        <Trophy id={ID} x={CX(6)} y={CY(2) - 4} s={58 * (0.3 + 0.7 * s.get(S.trophy))} opacity={clamp01(s.get(S.trophy) * 3)} dust={dust} />
        {numEls}
        {loopEls}
        {/* the designer's dream route */}
        {s.get(S.dreamOn) > 0.01 && (
          <g opacity={s.get(S.dreamOn)}>
            <path d={partial(dreamPts, clamp01(dreamU / 8))} fill="none" stroke={RIGHT} strokeWidth={4} strokeDasharray="2 9" strokeLinecap="round" />
            {ghost(seqAt(DREAM, dreamU), 1)}
            <Plus1 x={CX(1)} y={CY(1) - 14} age={(dreamU - 2) * 1.2} />
            <Plus1 x={CX(2)} y={CY(1) - 14} age={(dreamU - 3) * 1.4} />
          </g>
        )}
        {s.get(S.pokeOn) > 0.01 && (
          <g>
            {ghost(seqAt(POKE, pokeU), s.get(S.pokeOn))}
            <Plus1 x={CX(1)} y={CY(1) - 14} age={(pokeU - 2) * 1.2} />
            <Plus1 x={CX(2)} y={CY(1) - 14} age={(pokeU - 3) * 1.2} />
          </g>
        )}
        {/* line-6 ticks from the start to the trophy */}
        {ticksU > 0.01 &&
          [1, 2, 3, 4, 5, 6].map((i) => {
            const u = clamp01(ticksU * 7 - (i - 1));
            const lab = i === 1 ? (s.get(S.x1) > 0.5 ? '× 1' : '1') : clamp01(s.get(S.x95) * 6 - (i - 2)) > 0.5 ? '× 0.95' : String(i);
            const factor = lab.startsWith('×');
            return (
              <g key={`k${i}`} opacity={u}>
                <line x1={CX(i)} x2={CX(i)} y1={Yc(3) + 2} y2={Yc(3) + 14} stroke={GOLD} strokeWidth={3} />
                <Label x={CX(i)} y={Yc(3) + 40} size={factor ? 22 : 28} weight={800} color={i === 1 && factor ? RIGHT : factor ? GOLD : INK}>
                  {lab}
                </Label>
              </g>
            );
          })}
        {ticksU > 0.01 && <path d={`M${CX(0) + 18} ${CY(2) + 30} H${CX(6) - 4}`} stroke={GOLD} strokeWidth={2} strokeDasharray="3 6" opacity={ticksU} />}
        {/* the token */}
        <Token id={ID} x={tok[0]} y={tok[1] + Math.sin(life * 500) * 1.2} r={16} look={look} opacity={clamp01(boardU * 2)} />
        {/* line 9: +10 on the trophy and the turn back */}
        {s.get(S.plus10) > 0.01 && (
          <Label x={CX(6)} y={Yc(2) - 10} size={34} weight={800} color={GOLD} opacity={s.get(S.plus10)}>
            +10
          </Label>
        )}
        {s.get(S.turn) > 0.01 && (
          <g opacity={s.get(S.turn)}>
            <path d={partial([[CX(5) - 12, CY(2) + 26], [CX(4) - 10, CY(2) + 34], [CX(3), CY(2) + 26]], s.get(S.turn))} fill="none" stroke={TROUBLE} strokeWidth={4} strokeLinecap="round" />
            {s.get(S.turn) > 0.9 && <path d={`M${CX(3) + 12} ${CY(2) + 16} L${CX(3)} ${CY(2) + 26} L${CX(3) + 14} ${CY(2) + 34}`} fill="none" stroke={TROUBLE} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        )}
        {/* line 8: solved it exactly */}
        {s.get(S.solved) > 0.01 && (
          <Label x={(CX(1) + CX(2)) / 2 + 30} y={CY(2) + 10} size={26} weight={700} color={RIGHT} opacity={s.get(S.solved)}>
            ✓ solved it exactly
          </Label>
        )}
        {/* line 1: helper reward and the question */}
        {s.get(S.helper) > 0.01 && (
          <g opacity={s.get(S.helper)}>
            <Label x={CX(1) + 30} y={Yc(0) + 50} size={26} weight={700} color={GOLD}>
              helper reward
            </Label>
            <Arrow x1={CX(3) + 20} y1={Yc(0) + 42} x2={CX(5) + 20} y2={Yc(0) + 42} u={s.get(S.helper)} color={GOLD} width={3} head={12} />
          </g>
        )}
        {s.get(S.wrong) > 0.01 && (
          <Label x={(CX(1) + CX(2)) / 2} y={CY(1) + 64} size={40} weight={800} color={SOFT} opacity={0.6 * s.get(S.wrong)}>
            ?
          </Label>
        )}
      </g>

      {/* the example tag under the board */}
      <Label x={X0 + (CELL * COLS) / 2} y={532} size={22} weight={500} color={DIM} opacity={s.get(S.example) * (1 - shrink)}>
        an example task
      </Label>

      {/* the trophy's terms */}
      <Label x={X(7) + 26} y={CY(2) - 6} size={30} weight={800} color={GOLD} anchor="start" opacity={s.get(S.ten)}>
        +10
      </Label>
      <Label x={X(7) + 26} y={CY(2) + 28} size={24} weight={600} color={SOFT} anchor="start" opacity={s.get(S.over)}>
        game over
      </Label>
      <Label x={PX} y={168} size={30} weight={700} color={SOFT} opacity={s.get(S.sparse)}>
        sparse = rarely paid
      </Label>
      <Label x={PX} y={168} size={30} weight={800} color={GOLD} opacity={s.get(S.everyTime)}>
        +1 every time
      </Label>

      {/* the designer, the bubble, the door */}
      {s.get(S.bubble) > 0.01 && (() => {
        const pop = s.get(S.pop);
        const o = s.get(S.bubble) * (1 - pop);
        if (o <= 0.01) return null;
        const g = 1 + 0.06 * pop;
        return (
          <g opacity={o}>
            <rect x={X0 - 30 - 10 * pop} y={Y0 - 30 - 10 * pop} width={(CELL * COLS + 60) * g} height={(CELL * ROWS + 60) * g} rx={60} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray="10 8" />
            {[
              [1010, 352, 7],
              [982, 330, 10],
              [946, 306, 14],
            ].map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r * clamp01(s.get(S.bubble) * 3 - i)} fill="none" stroke={SOFT} strokeWidth={3} />
            ))}
          </g>
        );
      })()}
      <Designer x={1060} y={440} o={s.get(S.designer)} grey={s.get(S.door)} />
      {s.get(S.door) > 0.01 && (
        <g opacity={s.get(S.designer)}>
          <g transform={`translate(0,${-60 * (1 - s.get(S.door))})`} opacity={s.get(S.door)}>
            <rect x={960} y={356} width={34} height={150} rx={4} fill="#5a4632" stroke="#8a6a48" strokeWidth={2} />
            <circle cx={968} cy={436} r={4} fill={GOLD} />
          </g>
        </g>
      )}
      <Label x={PX} y={168} size={30} weight={800} color={RIGHT} opacity={s.get(S.meant)}>
        what the designer meant
      </Label>
      <Label x={PX} y={206} size={24} weight={600} color={SOFT} opacity={s.get(S.meant)}>
        a coin or two, then the trophy
      </Label>

      {/* the letter of the reward */}
      <Card x={PX} y={196} w={440} h={150} id={ID} opacity={s.get(S.letter)}>
        <Label x={PX} y={164} size={30} weight={800}>
          the letter of the reward
        </Label>
        <Label x={PX} y={210} size={26} weight={600} color={GOLD}>
          coin +1 every visit
        </Label>
        <Label x={PX} y={246} size={26} weight={600} color={GOLD}>
          trophy +10 once
        </Label>
      </Card>
      {s.get(S.sweepTag) > 0.01 && (
        <g opacity={s.get(S.sweepTag)}>
          <Label x={PX} y={310} size={26} weight={600} color={SOFT}>
            {`same sweeps as chapter 2 · sweep ${sk}`}
          </Label>
          <Label x={PX} y={350} size={30} weight={800} color={VALUE_LIT}>
            γ = 0.95
          </Label>
        </g>
      )}
      <Label x={PX} y={420} size={30} weight={800} color={VALUE_LIT} opacity={s.get(S.coinTag)}>
        20 at each coin
      </Label>
      <Label x={PX} y={462} size={28} weight={700} color="#9cc4ff" opacity={s.get(S.cold)}>
        trophy: cold
      </Label>

      {/* line 5: the stream */}
      <Label x={PX} y={150} size={30} weight={800} color={GOLD} opacity={s.get(S.perStep)}>
        +1 every step, forever
      </Label>
      {s.get(S.forever) > 0.01 && (
        <Label x={PX} y={300} size={120} weight={700} color={GOLD} opacity={s.get(S.forever)}>
          ∞
        </Label>
      )}
      {discU > 0.01 && (() => {
        const base = 410;
        const H = 130;
        return (
          <g>
            <Label x={PX} y={200} size={26} weight={700} color={VALUE_LIT} opacity={clamp01(discU * 3)}>
              γ = 0.95: each step counts
            </Label>
            <Label x={PX} y={232} size={26} weight={700} color={VALUE_LIT} opacity={clamp01(discU * 3)}>
              95% of the one before
            </Label>
            {Array.from({ length: 40 }, (_, i) => {
              const u = clamp01(discU * 44 - i);
              const h = H * Math.pow(GAMMA, i);
              return <rect key={i} x={PX - 240 + i * 12} y={base - h} width={9} height={h} rx={2} fill={GOLD} opacity={u * (0.9 - i * 0.012)} />;
            })}
            <Label x={PX - 236} y={base + 30} size={20} weight={600} color={DIM} anchor="start" opacity={clamp01(discU * 3)}>
              1, 0.95, 0.90, …
            </Label>
          </g>
        );
      })()}
      {s.get(S.twenty) > 0.01 && (
        <g opacity={s.get(S.twenty)}>
          <Label x={PX} y={486} size={30} weight={700} color={INK}>
            1 + 0.95 + 0.95² + … = 20
          </Label>
          <Label x={PX} y={528} size={30} weight={700} color={GOLD}>
            1 ÷ (1 − 0.95) = 20
          </Label>
        </g>
      )}

      {/* line 6: the trophy from the start */}
      <Label x={PX} y={150} size={34} weight={800} opacity={s.get(S.sixTag)}>
        6 moves
      </Label>
      <Label x={PX} y={192} size={26} weight={600} color={SOFT} opacity={s.get(S.fiveTag)}>
        × 1, then × 0.95 five times
      </Label>
      <Label x={PX} y={262} size={46} weight={800} color={GOLD} opacity={s.get(S.sevenSum)}>
        10 × 0.95⁵ = 7.7
      </Label>
      {s.get(S.bars6) > 0.01 && (() => {
        const u = smooth(s.get(S.bars6));
        const base = 500;
        const sc = 9;
        const bar = (x: number, v: number, name: string, col: string) => (
          <g>
            <rect x={x - 45} y={base - v * sc * u} width={90} height={v * sc * u} rx={8} fill={col} opacity={0.9} />
            <Label x={x} y={base - v * sc * u - 14} size={28} weight={800} color={col}>
              {name}
            </Label>
          </g>
        );
        return (
          <g opacity={clamp01(s.get(S.bars6) * 3)}>
            {bar(PX - 100, LOOP_FROM_START, `coin loop ${fmt(LOOP_FROM_START)}`, VALUE_LIT)}
            {bar(PX + 100, TROPHY_FROM_START, `trophy ${TROPHY_FROM_START.toFixed(1)}`, GOLD)}
          </g>
        );
      })()}

      {/* line 7: score, clock, dust */}
      {s.get(S.score) > 0.01 && (
        <text x={PX} y={290} textAnchor="middle" fontFamily={ui} fill={GOLD} stroke="#07090d" strokeWidth={6} strokeOpacity={0.6} paintOrder="stroke" fontSize={34} opacity={s.get(S.score)}>
          <tspan fontSize={34} fontWeight={600} fill={SOFT}>
            {'score '}
          </tspan>
          <tspan fontSize={100} fontWeight={800}>
            {scoreN}
          </tspan>
        </text>
      )}
      {s.get(S.clock) > 0.01 && (
        <g opacity={s.get(S.clock)}>
          <circle cx={PX - 120} cy={370} r={18} fill="none" stroke={SOFT} strokeWidth={3} />
          <line x1={PX - 120} y1={370} x2={PX - 120 + 12 * Math.sin(life * 400)} y2={370 - 12 * Math.cos(life * 400)} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
          <Label x={PX - 90} y={380} size={28} weight={700} anchor="start">
            game not over
          </Label>
        </g>
      )}
      <Label x={PX} y={438} size={28} weight={700} color={GREEDY} opacity={s.get(S.untouched)}>
        trophy: untouched
      </Label>

      {/* line 8: reward hacking */}
      <Label x={PX} y={150} size={52} weight={800} color={TROUBLE} opacity={s.get(S.hack)}>
        reward hacking
      </Label>
      {s.get(S.asked) > 0.01 && (
        <g opacity={s.get(S.asked)} transform={`translate(${-30 * (1 - s.get(S.asked))},0)`}>
          <rect x={PX - 236} y={350} width={200} height={110} rx={14} fill="#161a22" stroke={RIGHT} strokeWidth={2.5} />
          <Label x={PX - 136} y={388} size={26} weight={800}>
            what we asked
          </Label>
          <Label x={PX - 136} y={420} size={20} weight={600} color={SOFT}>
            +1 per coin step
          </Label>
          <Label x={PX - 136} y={450} size={24} weight={800} color={RIGHT}>
            ✓
          </Label>
        </g>
      )}
      {s.get(S.meantCard) > 0.01 && (
        <g opacity={s.get(S.meantCard)} transform={`translate(${30 * (1 - s.get(S.meantCard))},0)`}>
          <rect x={PX + 36} y={350} width={200} height={110} rx={14} fill="#161a22" stroke={TROUBLE} strokeWidth={2.5} />
          <Label x={PX + 136} y={388} size={26} weight={800} color={GOLD}>
            what we meant
          </Label>
          <Label x={PX + 136} y={420} size={20} weight={600} color={SOFT}>
            reach the trophy
          </Label>
          <Label x={PX + 136} y={450} size={24} weight={800} color={TROUBLE}>
            ✗
          </Label>
        </g>
      )}
      <Label x={PX} y={420} size={48} weight={800} color={TROUBLE} opacity={s.get(S.neq)}>
        ≠
      </Label>

      {/* line 9: one step away */}
      <Label x={PX} y={150} size={34} weight={800} opacity={s.get(S.oneStep)}>
        one step away
      </Label>
      {s.get(S.sum9) > 0.01 && (
        <g opacity={s.get(S.sum9)}>
          <Label x={PX} y={226} size={40} weight={800} color={VALUE_LIT}>
            0.95³ × 20 = 17.1
          </Label>
        </g>
      )}
      {s.get(S.lock) > 0.01 && (
        <g opacity={s.get(S.lock)} transform={`translate(${PX + 196},${206}) scale(${0.6 + 0.4 * s.get(S.lock)})`}>
          <path d={`M-10 -4 V-14 A10 10 0 0 1 10 -14 V${-4 - 8 * (1 - s.get(S.lock))}`} fill="none" stroke={SOFT} strokeWidth={4} />
          <rect x={-15} y={-4} width={30} height={24} rx={4} fill={SOFT} />
        </g>
      )}
      {(s.get(S.barT) > 0.01 || s.get(S.barL) > 0.01) && (() => {
        const base = 480;
        const sc = 9;
        const bar = (x: number, v: number, u: number, name: string, col: string) =>
          u > 0.01 ? (
            <g opacity={clamp01(u * 3)}>
              <rect x={x - 45} y={base - v * sc * smooth(u)} width={90} height={v * sc * smooth(u)} rx={8} fill={col} opacity={0.9} />
              <Label x={x} y={base - v * sc * smooth(u) - 14} size={28} weight={800} color={col}>
                {name}
              </Label>
            </g>
          ) : null;
        return (
          <g>
            {bar(PX - 100, 10, s.get(S.barT), 'trophy 10', GOLD)}
            {bar(PX + 100, LOOP_NEXT_TO_TROPHY, s.get(S.barL), `coin loop ${fmt(LOOP_NEXT_TO_TROPHY)}`, VALUE_LIT)}
          </g>
        );
      })()}

      {/* line 10: measure and goal; the boat */}
      {s.get(S.measure) > 0.01 && (
        <g opacity={s.get(S.measure)}>
          <Label x={800} y={110} size={34} weight={800}>
            measure ≠ goal
          </Label>
          <rect x={500} y={170} width={240} height={40} rx={6} fill="#d8c58f" />
          {Array.from({ length: 13 }, (_, i) => (
            <line key={i} x1={510 + i * 18} x2={510 + i * 18} y1={170} y2={170 + (i % 2 === 0 ? 18 : 10)} stroke="#4a3d1e" strokeWidth={2} />
          ))}
          <Label x={620} y={246} size={26} weight={700} color={SOFT}>
            measure
          </Label>
        </g>
      )}
      {s.get(S.goal) > 0.01 && (
        <g opacity={s.get(S.goal)}>
          {[34, 24, 13].map((r, i) => (
            <circle key={r} cx={1010} cy={190} r={r} fill={i % 2 === 0 ? TROUBLE : INK} />
          ))}
          <Label x={1010} y={256} size={26} weight={700} color={SOFT}>
            goal
          </Label>
        </g>
      )}
      {s.get(S.slip) > 0.01 && <Arrow x1={858} y1={268} x2={858} y2={140} u={s.get(S.slip)} color={GOLD} width={4} head={14} opacity={s.get(S.measure)} />}
      <Label x={800} y={548} size={22} weight={600} color={DIM} opacity={s.get(S.sixty)}>
        about 60 examples collected
      </Label>
      {s.get(S.boat) > 0.01 && (() => {
        const cx = 800;
        const cy = 420;
        const rx = 170;
        const ry = 62;
        const a = s.get(S.boatRun) * 60;
        const bxp = cx + rx * Math.cos(a);
        const byp = cy + ry * Math.sin(a);
        const heading = Math.atan2(ry * Math.cos(a), -rx * Math.sin(a));
        const targets = [0.6, 2.6, 4.6];
        const hits = Math.floor(s.get(S.boatRun) * 60 / (Math.PI * 2) * 3);
        return (
          <g opacity={s.get(S.boat)}>
            <ellipse cx={cx} cy={cy} rx={rx + 40} ry={ry + 30} fill="#10314a" opacity={0.6} />
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#5fb0e0" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="5 7" />
            {targets.map((t, i) => {
              const d = Math.atan2(Math.sin(a - t), Math.cos(a - t));
              const knock = d > 0 && d < 1.2 ? 1 - d / 1.2 : 0;
              return (
                <g key={i} transform={`translate(${cx + rx * Math.cos(t)},${cy + ry * Math.sin(t)}) rotate(${70 * knock})`}>
                  <circle r={12} fill={TROUBLE} />
                  <circle r={6} fill={INK} />
                </g>
              );
            })}
            <g transform={`translate(${bxp},${byp}) rotate(${(heading * 180) / Math.PI})`}>
              <path d="M-16 -8 L12 -8 L20 0 L12 8 L-16 8 Z" fill={AGENT} />
            </g>
            <line x1={1150} x2={1150} y1={360} y2={480} stroke={INK} strokeWidth={3} />
            <path d="M1150 360 L1180 372 L1150 384 Z" fill={INK} />
            <Label x={1150} y={510} size={22} weight={600} color={DIM}>
              finish
            </Label>
            <Label x={800} y={316} size={28} weight={700} color={INK}>
              boat: circles for points
            </Label>
            <Label x={800} y={430} size={28} weight={800} color={GOLD}>
              {`${hits} points`}
            </Label>
          </g>
        );
      })()}

      {/* line 11 */}
      {s.get(S.pot) > 0.01 && (
        <g opacity={s.get(S.pot)}>
          <rect x={410} y={120} width={360} height={110} rx={16} fill="#161a22" stroke="#3a4150" strokeWidth={2} />
          <Label x={590} y={164} size={26} weight={800}>
            potential-based:
          </Label>
          <Label x={590} y={200} size={22} weight={600} color={SOFT}>
            a bonus set by start and end
          </Label>
        </g>
      )}
      {s.get(S.changed) > 0.01 && (
        <g opacity={s.get(S.changed)}>
          <rect x={830} y={120} width={360} height={110} rx={16} fill="#1c1416" stroke={TROUBLE} strokeWidth={2.5} />
          <Label x={1010} y={164} size={26} weight={800} color={GOLD}>
            the coins:
          </Label>
          <Label x={1010} y={200} size={22} weight={600} color={SOFT}>
            changed the best behavior
          </Label>
          {s.get(S.cross) > 0.01 && (
            <g opacity={s.get(S.cross)} transform={`translate(1166,130) scale(${0.6 + 0.4 * s.get(S.cross)})`}>
              <circle r={20} fill={TROUBLE} />
              <path d="M-8 -8 L8 8 M8 -8 L-8 8" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}
      {s.get(S.link) > 0.01 && (
        <path
          d={partial(
            [
              [tx + k * CX(2) + 14, ty + k * (Yc(1) + 6)],
              [tx + k * CX(2) + 60, ty + k * Yc(0) - 40],
              [700, 98],
              [960, 98],
              [1010, 112],
            ],
            s.get(S.link),
          )}
          fill="none"
          stroke={TROUBLE}
          strokeWidth={3}
          strokeDasharray="6 6"
          opacity={s.get(S.changed) * (1 - s.get(S.finale) * 0.6)}
        />
      )}
      {s.get(S.finale) > 0.01 && (() => {
        const u = smooth(s.get(S.finale));
        const card = (x: number, title: string, col: string, pic: ReactElement, dx: number) => (
          <g opacity={clamp01(s.get(S.finale) * 2)} transform={`translate(${dx * (1 - u)},0)`}>
            <rect x={x - 170} y={290} width={340} height={190} rx={18} fill="#161a22" stroke={col} strokeWidth={2.5} />
            <Label x={x} y={336} size={32} weight={800} color={col}>
              {title}
            </Label>
            {pic}
          </g>
        );
        const loopPic = (
          <g>
            <Coin id={ID} x={556} y={410} r={18} text="" />
            <Coin id={ID} x={624} y={410} r={18} text="" />
            <ellipse cx={590} cy={410} rx={60} ry={30} fill="none" stroke={AGENT} strokeWidth={2.5} strokeDasharray="5 5" />
            <circle cx={590 + 60 * Math.cos(life * 120)} cy={410 + 30 * Math.sin(life * 120)} r={9} fill={AGENT} />
          </g>
        );
        const trophyPic = <Trophy id={ID} x={1010} y={412} s={64} />;
        return (
          <g>
            {card(590, 'what we asked', INK, loopPic, -60)}
            {card(1010, 'what we meant', GOLD, trophyPic, 60)}
          </g>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;
