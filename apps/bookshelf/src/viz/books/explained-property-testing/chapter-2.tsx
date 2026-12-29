// Testing Without an Oracle, chapter 2: one row of bars and a gold median level through it; the rule is checked on an
// example, on random lists, catches trial 9, and shrinking wears the witness down to [2, 0, 100] in 28 steps.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AnswerCard,
  CREAM,
  CRIMSON,
  CRIMSON_LIT,
  CastDefs,
  Cross,
  DIM,
  Flag,
  GOLD,
  GOLD_LIT,
  GREEN_LIT,
  INK,
  Label,
  Machine,
  Person,
  SOFT,
  STEEL,
  Stamp,
  StrikeX,
  Tick,
  buggyMedian,
  bump,
  clamp01,
  lerp,
  mono,
  smooth,
  stag,
  trueMedian,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-property-testing-2';

// ── the run, for real ──────────────────────────────────────────────────────
const prop = (xs: number[]): boolean => {
  if (!xs.length) return true;
  const m = buggyMedian(xs);
  const less = xs.filter((x) => x < m).length;
  const more = xs.filter((x) => x > m).length;
  return xs.includes(m) && less <= Math.floor(xs.length / 2) && more <= Math.floor(xs.length / 2);
};
const TRIALS: number[][] = [];
{
  const rand = mulberry32(13);
  for (let i = 1; i <= 1000; i++) {
    const len = 1 + Math.floor(rand() * 8);
    const xs = Array.from({ length: len }, () => Math.floor(rand() * 1000));
    TRIALS.push(xs);
    if (!prop(xs)) break;
  }
}
const WITNESS9 = TRIALS[TRIALS.length - 1]; // [18, 529, 82, 190, 414, 118], trial 9
const SHRINK: number[][] = [[...WITNESS9]];
{
  let cur = WITNESS9;
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < cur.length; i++) {
      const cand = cur.slice(0, i).concat(cur.slice(i + 1));
      if (cand.length && !prop(cand)) {
        cur = cand;
        SHRINK.push([...cur]);
        changed = true;
        break;
      }
    }
    if (changed) continue;
    outer: for (let i = 0; i < cur.length; i++) {
      for (const v of [0, Math.floor(cur[i] / 2), cur[i] - 1]) {
        if (v >= 0 && v < cur[i]) {
          const cand = [...cur];
          cand[i] = v;
          if (!prop(cand)) {
            cur = cand;
            SHRINK.push([...cur]);
            changed = true;
            break outer;
          }
        }
      }
    }
  }
}
// SHRINK[28] = [2, 0, 100]

// ── list states, with identities so bars can move, leave and come back ────
interface Bar {
  id: string;
  v: number;
}
type Mode = 'true' | 'buggy';
interface State {
  bars: Bar[];
  mode: Mode;
  numbers: boolean;
}
const STATES: State[] = [];
const push = (bars: Bar[], mode: Mode, numbers: boolean) => STATES.push({ bars, mode, numbers }) - 1;
const S_EX = push([7, 3, 9, 1, 5].map((v, j) => ({ id: `e${j}`, v })), 'true', true);
const MORPH: number[] = [];
{
  const r = mulberry32(7);
  for (let k = 0; k < 6; k++) {
    const n = 3 + Math.floor(r() * 7);
    MORPH.push(push(Array.from({ length: n }, (_, j) => ({ id: `m${k}-${j}`, v: 1 + Math.floor(r() * 9) })), 'true', false));
  }
}
const S_TRIAL = TRIALS.map((xs, k) =>
  push(
    xs.map((v, j) => ({ id: k === TRIALS.length - 1 ? `w${j}` : `t${k}-${j}`, v })),
    'buggy',
    k === TRIALS.length - 1,
  ),
);
const S_W9 = S_TRIAL[S_TRIAL.length - 1];
// shrinking keeps identities: each later list is the witness with bars removed or lowered
const idsFor = (xs: number[], prev: Bar[]): Bar[] => {
  // match by order: a removed bar is the one missing; a lowered bar keeps its slot
  if (xs.length < prev.length) {
    for (let drop = 0; drop < prev.length; drop++) {
      const rest = prev.filter((_, j) => j !== drop);
      if (rest.every((b, j) => b.v === xs[j])) return rest;
    }
  }
  return prev.map((b, j) => ({ id: b.id, v: xs[j] }));
};
const SHRINK_STATE: number[] = [S_W9];
let prevBars = STATES[S_W9].bars;
for (let k = 1; k < SHRINK.length; k++) {
  const bars = idsFor(SHRINK[k], prevBars);
  // the two rejected tries go in at the right places
  if (k === 4) {
    const without82 = prevBars.filter((b) => b.v !== 82);
    SHRINK_STATE.push(push(without82, 'buggy', true)); // try: delete 82 → passes
    SHRINK_STATE.push(push(prevBars, 'buggy', true)); // undo
  }
  SHRINK_STATE.push(push(bars, 'buggy', true));
  if (k === 4) {
    SHRINK_STATE.push(push(bars.map((b) => (b.v === 41 ? { id: b.id, v: 0 } : b)), 'buggy', true)); // try 0 → passes
    SHRINK_STATE.push(push(bars, 'buggy', true)); // undo
  }
  prevBars = bars;
}
// index of the state that is shrink step s (1..28)
const stepState = (s: number) => {
  // SHRINK_STATE: [w9, s1, s2, s3, try, undo, s4, try, undo, s5, ... s28]
  if (s <= 3) return SHRINK_STATE[s];
  if (s === 4) return SHRINK_STATE[6];
  return SHRINK_STATE[s + 4];
};
const S_FINAL = stepState(28);
const FINAL_BARS = STATES[S_FINAL].bars; // [2, 0, 100]
const S_TEXT = push(
  [...FINAL_BARS].sort((a, b) => (String(a.v) < String(b.v) ? -1 : 1)),
  'buggy',
  true,
); // 0, 100, 2
const S_BACK = push(FINAL_BARS, 'buggy', true);
const STEP_OF = new Map<number, number>();
for (let s = 1; s <= 28; s++) STEP_OF.set(stepState(s), s);
STEP_OF.set(SHRINK_STATE[4], 3);
STEP_OF.set(SHRINK_STATE[5], 3);
STEP_OF.set(SHRINK_STATE[7], 4);
STEP_OF.set(SHRINK_STATE[8], 4);

interface Rule {
  median: number;
  medId: string;
  below: number;
  above: number;
  allowed: number;
  pass: boolean;
}
const RULES: Rule[] = STATES.map((st) => {
  const xs = st.bars.map((b) => b.v);
  const m = st.mode === 'buggy' ? buggyMedian(xs) : trueMedian(xs);
  const below = xs.filter((x) => x < m).length;
  const above = xs.filter((x) => x > m).length;
  const allowed = Math.floor(xs.length / 2);
  const medId = st.bars.find((b) => b.v === m)?.id ?? '';
  return { median: m, medId, below, above, allowed, pass: below <= allowed && above <= allowed };
});

// ── layout ─────────────────────────────────────────────────────────────────
const BASE = 472;
const H = 320;
const TESTS8 = [2, 2, 5, 2, 5, 4, 6, 4];

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const k = c('k', S_EX);
  const rowL = c('rowL', 190);
  const rowR = c('rowR', 940);
  const scale = c('scale', 10);
  const hk = c('hk', 1);
  const rowIn = c('rowIn');
  const exLabel = c('exLabel');
  const card = c('card');
  const cardX = c('cardX');
  const cardCross = c('cardCross');
  const noExp = c('noExp');
  const pointer = c('pointer');
  const inList = c('inList');
  const belowL = c('belowL');
  const aboveL = c('aboveL');
  const covers = c('covers');
  const lens = c('lens');
  const hunt = c('hunt');
  const mach = c('mach');
  const dice = c('dice');
  const counter = c('counter');
  const limits = c('limits');
  const verdict = c('verdict');
  const witness = c('witness');
  const medLabel = c('medLabel');
  const tries = c('tries');
  const eight = c('eight');
  const noise = c('noise');
  const witnessTag = c('witnessTag');
  const shrinking = c('shrinking');
  const steps = c('steps');
  const textOrder = c('textOrder');
  const firstChars = c('firstChars');
  const named = c('named');
  const minimal = c('minimal');
  const youRule = c('youRule');
  const machR = c('machR');
  const supplies = c('supplies');
  const noOracle = c('noOracle');
  const l7out = c('l7out');
  const proof = c('proof');
  const arrows = c('arrows');
  const flip = c('flip');
  const proofLabel = c('proofLabel');
  const thisLabel = c('thisLabel');
  const l8out = c('l8out');
  const crisp = c('crisp');
  const askSum = c('askSum');
  const askChat = c('askChat');
  const rope = c('rope');
  const ruleOff = c('ruleOff');
  const machName = c('machName');
  const proofName = c('proofName');

  const L = ease.linear;
  const E = ease.enter;
  const M = ease.move;
  tl.tween(life, T, { at: 0, dur: T, ease: L });

  // line 0: an example list; no expected value; the rule
  tl.tween(rowIn, 1, { at: 0, dur: 0.8, ease: E });
  tl.tween(exLabel, 1, { at: 0.2, dur: 0.5, ease: E });
  tl.tween(card, 1, { at: 0.1, dur: 0.5, ease: E });
  tl.tween(cardCross, 1, { at: voice.on(0, 'write'), dur: 0.7, ease: ease.draw });
  tl.tween(pointer, 1, { at: voice.on(0, 'Write#2') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(inList, 1, { at: voice.on(0, 'in the list'), dur: 0.5, ease: E });
  tl.tween(belowL, 1, { at: voice.on(0, 'at most half'), dur: 0.5, ease: E });
  tl.tween(aboveL, 1, { at: voice.on(0, 'at most#2'), dur: 0.5, ease: E });

  // line 1: no expected value; the rule over every list; a machine can hunt
  tl.tween(noExp, 1, { at: voice.on(1, 'an expected') - 0.1, dur: 0.4, ease: E });
  tl.tween(cardX, 0.2, { at: voice.on(1, 'No hand'), dur: 1.0, ease: M });
  tl.tween(card, 0, { at: voice.on(1, 'oracle') + 0.4, dur: 0.5, ease: E });
  tl.tween(exLabel, 0, { at: voice.on(1, 'The property') - 0.4, dur: 0.4, ease: E });
  tl.tween(inList, 0, { at: voice.on(1, 'The property') - 0.4, dur: 0.4, ease: E });
  const m0 = voice.on(1, 'quantifies') - 0.1;
  MORPH.forEach((st, j) => tl.tween(k, st, { at: m0 + j * 0.5, dur: 0.32, ease: M }));
  tl.tween(covers, 1, { at: voice.on(1, 'every list'), dur: 0.5, ease: E });
  tl.tween(lens, 1, { at: voice.on(1, 'machine'), dur: 0.5, ease: E });
  tl.tween(hunt, 1, { at: voice.on(1, 'hunt'), dur: voice.at(2) + 1.6 - voice.on(1, 'hunt'), ease: L });

  // line 2: the hunt — trials 1 to 8 pass, 9 does not
  tl.tween(covers, 0, { at: voice.at(2) - 0.3, dur: 0.3, ease: E });
  tl.tween(lens, 0, { at: voice.at(2) + 1.3, dur: 0.4, ease: E });
  tl.tween(mach, 1, { at: voice.on(2, 'seeded') - 0.2, dur: 0.7, ease: M });
  tl.tween(machName, 1, { at: voice.on(2, 'buggy') - 0.1, dur: 0.4, ease: E });
  tl.tween(rowL, 360, { at: voice.on(2, 'seeded') - 0.2, dur: 0.9, ease: M });
  tl.tween(rowR, 1170, { at: voice.on(2, 'seeded') - 0.2, dur: 0.9, ease: M });
  tl.tween(dice, 1, { at: voice.on(2, 'seeded'), dur: 0.5, ease: E });
  tl.tween(scale, 1000, { at: voice.on(2, 'throws') - 0.05, dur: 0.4, ease: M });
  const tStart = voice.on(2, 'throws');
  const tEnd = voice.on(2, 'eight#2');
  for (let j = 0; j < 8; j++) {
    const at = tStart + ((tEnd - tStart) * j) / 7;
    tl.tween(k, S_TRIAL[j], { at, dur: 0.35, ease: M });
    tl.set(counter, j + 1, at);
  }
  tl.tween(limits, 1, { at: voice.on(2, 'up to') - 0.1, dur: 0.5, ease: E });
  tl.tween(k, S_W9, { at: voice.on(2, 'Trial nine') - 0.1, dur: 0.45, ease: M });
  tl.set(counter, 9, voice.on(2, 'Trial nine') - 0.1);
  tl.tween(verdict, 1, { at: voice.on(2, 'does not'), dur: 0.4, ease: E });

  // line 3: the ninth list, read
  tl.tween(limits, 0, { at: voice.on(2, 'does not') - 0.3, dur: 0.3, ease: E });
  tl.tween(witness, 1, { at: voice.at(3), dur: 0.6, ease: E });
  tl.tween(medLabel, 1, { at: voice.on(3, 'four hundred') - 0.1, dur: 0.4, ease: E });
  tl.tween(tries, 1, { at: voice.on(3, 'nine random'), dur: 0.4, ease: E });
  tl.tween(eight, 1, { at: voice.on(3, 'eight curated'), dur: 2.2, ease: L });
  tl.tween(noise, 1, { at: voice.on(3, 'ugly') - 0.4, dur: 0.6, ease: E });
  tl.tween(witnessTag, 1, { at: voice.on(3, 'witness'), dur: 0.5, ease: E });

  // line 4: shrinking
  tl.tween(noise, 0, { at: voice.at(4), dur: 0.6, ease: E });
  tl.tween(witnessTag, 0, { at: voice.at(4) - 0.3, dur: 0.3, ease: E });
  tl.tween(tries, 0, { at: voice.at(4) - 0.3, dur: 0.3, ease: E });
  tl.tween(verdict, 0, { at: voice.at(4) - 0.3, dur: 0.3, ease: E });
  tl.set(counter, 0, voice.at(4));
  tl.tween(shrinking, 1, { at: voice.on(4, 'shrinking') - 0.1, dur: 0.5, ease: ease.pop });
  const del = voice.on(4, 'deleting');
  tl.tween(k, SHRINK_STATE[1], { at: del, dur: 0.55, ease: M });
  tl.tween(k, SHRINK_STATE[2], { at: del + 1.2, dur: 0.55, ease: M });
  tl.tween(k, SHRINK_STATE[3], { at: del + 2.4, dur: 0.55, ease: M });
  tl.tween(k, SHRINK_STATE[4], { at: voice.on(4, 'Keep') + 0.2, dur: 0.55, ease: M });
  tl.tween(k, SHRINK_STATE[5], { at: voice.on(4, 'Keep') + 1.25, dur: 0.5, ease: M });
  tl.tween(k, SHRINK_STATE[6], { at: voice.on(4, 'toward') - 0.2, dur: 0.7, ease: M });
  tl.tween(k, SHRINK_STATE[7], { at: voice.on(4, 'Keep it') + 0.25, dur: 0.45, ease: M });
  tl.tween(k, SHRINK_STATE[8], { at: voice.on(4, 'Keep it') + 0.95, dur: 0.4, ease: M });
  const rep0 = voice.on(4, 'Repeat');
  const s28 = voice.on(5, 'steps');
  tl.tween(k, stepState(28), { at: rep0 + 0.2, dur: s28 - rep0 - 0.2, ease: L });
  tl.tween(steps, 1, { at: del, dur: 0.4, ease: E });
  // when the 414 goes, zoom the scale so the last three are readable
  tl.tween(scale, 132, { at: rep0 + 0.2 + ((s28 - rep0 - 0.2) * 6) / 24, dur: 1.1, ease: M });

  // line 5: 28 steps; [2, 0, 100]
  tl.tween(shrinking, 0, { at: voice.at(5) - 0.2, dur: 0.4, ease: E });
  tl.tween(medLabel, 0, { at: voice.at(5) - 0.2, dur: 0.3, ease: E });
  tl.tween(medLabel, 1, { at: voice.on(5, 'claimed') - 0.1, dur: 0.4, ease: E });

  // line 6: the witness read as text
  tl.tween(ruleOff, 1, { at: voice.on(6, 'one hundred') - 0.3, dur: 0.4, ease: E });
  tl.tween(mach, 0, { at: voice.at(6), dur: 0.6, ease: E });
  tl.tween(steps, 0, { at: voice.at(6), dur: 0.4, ease: E });
  tl.tween(rowL, 370, { at: voice.at(6), dur: 1.0, ease: M });
  tl.tween(rowR, 910, { at: voice.at(6), dur: 1.0, ease: M });
  tl.tween(hk, 0.9, { at: voice.at(6), dur: 1.0, ease: M });
  tl.tween(textOrder, 1, { at: voice.at(6), dur: 0.6, ease: E });
  tl.tween(k, S_TEXT, { at: voice.on(6, 'one hundred') - 0.1, dur: 1.0, ease: M });
  tl.tween(firstChars, 1, { at: voice.on(6, 'before'), dur: 0.5, ease: E });
  tl.tween(named, 1, { at: voice.on(6, 'diagnosis') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(minimal, 1, { at: voice.on(6, 'minimal'), dur: 0.5, ease: E });

  // line 7: who supplies what
  const you = voice.on(7, 'You supply') - 0.4;
  tl.tween(textOrder, 0, { at: you, dur: 0.3, ease: E });
  tl.tween(firstChars, 0, { at: you, dur: 0.3, ease: E });
  tl.tween(named, 0, { at: you, dur: 0.3, ease: E });
  tl.tween(minimal, 0, { at: you, dur: 0.3, ease: E });
  tl.tween(k, S_BACK, { at: voice.at(7), dur: 0.9, ease: M });
  tl.tween(rowL, 500, { at: voice.at(7), dur: 0.9, ease: M });
  tl.tween(rowR, 800, { at: voice.at(7), dur: 0.9, ease: M });
  tl.tween(hk, 0.85, { at: voice.at(7), dur: 0.9, ease: M });
  tl.tween(youRule, 1, { at: voice.on(7, 'You supply') - 0.1, dur: 0.6, ease: E });
  tl.tween(machR, 1, { at: voice.on(7, 'machine') - 0.1, dur: 0.6, ease: E });
  tl.tween(supplies, 1, { at: voice.on(7, 'inputs'), dur: voice.on(7, 'minimal') + 0.4 - voice.on(7, 'inputs'), ease: L });
  tl.tween(noOracle, 1, { at: voice.on(7, 'oracle'), dur: 0.9, ease: E });

  // line 8: the proof book, with the roles flipped
  tl.tween(l7out, 1, { at: voice.at(8), dur: 0.5, ease: E });
  tl.tween(rowL, 790, { at: voice.at(8) + 0.2, dur: 1.0, ease: M });
  tl.tween(rowR, 1050, { at: voice.at(8) + 0.2, dur: 1.0, ease: M });
  tl.tween(proof, 1, { at: voice.on(8, 'proof') - 0.1, dur: 0.6, ease: E });
  tl.tween(proofName, 1, { at: voice.on(8, 'proof') - 0.1, dur: 0.5, ease: E });
  tl.tween(arrows, 1, { at: voice.on(8, 'propose') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(flip, 1, { at: voice.on(8, 'roles') - 0.1, dur: 0.9, ease: M });
  tl.tween(proofLabel, 1, { at: voice.on(8, 'There'), dur: 0.5, ease: E });
  tl.tween(thisLabel, 1, { at: voice.on(8, 'Here'), dur: 0.5, ease: E });

  // line 9: one catch
  const crispAt = voice.on(9, 'crisp');
  tl.tween(l8out, 1, { at: crispAt - 0.5, dur: 0.5, ease: E });
  tl.tween(hk, 1, { at: crispAt - 0.5, dur: 1.0, ease: M });
  tl.tween(rowL, 120, { at: crispAt - 0.5, dur: 1.0, ease: M });
  tl.tween(rowR, 540, { at: crispAt - 0.5, dur: 1.0, ease: M });
  tl.tween(crisp, 1, { at: voice.on(9, 'crisp') - 0.1, dur: 0.5, ease: E });
  tl.tween(askSum, 1, { at: voice.on(9, 'summarizer') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(askChat, 1, { at: voice.on(9, 'chat') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(rope, 1, { at: voice.on(9, 'relations'), dur: 1.0, ease: ease.draw });

  return {
    tl,
    ch: {
      life, k, rowL, rowR, scale, hk, rowIn, exLabel, card, cardX, cardCross, noExp, pointer, inList, belowL, aboveL,
      covers, lens, hunt, mach, dice, counter, limits, verdict, witness, medLabel, tries, eight, noise, witnessTag,
      shrinking, steps, textOrder, firstChars, named, minimal, youRule, machR, supplies, noOracle, l7out, proof, arrows,
      flip, proofLabel, thisLabel, l8out, crisp, askSum, askChat, rope, ruleOff, machName, proofName,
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

// stamps for the shrink tries: [time, keep?]
const STAMPS: [number, boolean][] = (() => {
  const del = voice.on(4, 'deleting');
  return [
    [del + 0.55, true],
    [del + 1.75, true],
    [del + 2.95, true],
    [voice.on(4, 'Keep') + 0.75, false],
    [voice.on(4, 'Keep it'), true],
    [voice.on(4, 'Keep it') + 0.7, false],
  ];
})();

// ── pieces ─────────────────────────────────────────────────────────────────
const BAR_FILL = {
  below: ['#9cc0e6', '#4f7397'],
  bad: ['#ff7d97', '#a01f3c'],
  above: ['#c2cad6', '#6c7787'],
  median: ['#eef4fb', '#93a9c2'],
  plain: ['#a9c3df', '#566e8a'],
} as const;
type Role = keyof typeof BAR_FILL;

function BarDefs() {
  return (
    <defs>
      {(Object.keys(BAR_FILL) as Role[]).map((r) => (
        <linearGradient key={r} id={`${UID}-bar-${r}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BAR_FILL[r][0]} />
          <stop offset="1" stopColor={BAR_FILL[r][1]} />
        </linearGradient>
      ))}
    </defs>
  );
}

function Dice({ x, y, r, spin, opacity }: { x: number; y: number; r: number; spin: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const pips = [
    [-0.45, -0.45],
    [0.45, 0.45],
    [0, 0],
    [0.45, -0.45],
    [-0.45, 0.45],
  ];
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${spin})`}>
      <rect x={-r} y={-r} width={2 * r} height={2 * r} rx={r * 0.28} fill={CREAM} stroke={GOLD} strokeWidth={2} />
      {pips.map(([px, py], j) => (
        <circle key={j} cx={px * r} cy={py * r} r={r * 0.15} fill="#2b2620" />
      ))}
    </g>
  );
}

function Lens({ x, y, r, opacity }: { x: number; y: number; r: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={GOLD_LIT} fillOpacity={0.1} stroke={GOLD_LIT} strokeWidth={6} />
      <line x1={x + r * 0.72} y1={y + r * 0.72} x2={x + r * 1.5} y2={y + r * 1.5} stroke={GOLD} strokeWidth={12} strokeLinecap="round" />
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const v = read(s);
  const t = v.life;
  const kk = Math.max(0, Math.min(STATES.length - 1, v.k));
  const i0 = Math.floor(kk);
  const u = kk - i0;
  const A = STATES[i0];
  const B = STATES[Math.min(STATES.length - 1, i0 + 1)];
  const near = u < 0.5 ? i0 : Math.min(STATES.length - 1, i0 + 1);
  const rule = RULES[near];
  const st = STATES[near];
  const su = smooth(u);
  const L = v.rowL;
  const R = v.rowR;
  const slotX = (j: number, n: number) => L + ((j + 0.5) * (R - L)) / n;
  const barW = (n: number) => Math.min(112, ((R - L) / n) * 0.62);
  const hOf = (val: number) => (val / v.scale) * H * v.hk;

  // the bars of this frame
  interface Drawn {
    id: string;
    x: number;
    w: number;
    val: number;
    lift: number;
    op: number;
  }
  const drawn: Drawn[] = [];
  const idsA = new Map(A.bars.map((b, j) => [b.id, j]));
  const idsB = new Map(B.bars.map((b, j) => [b.id, j]));
  for (const [id, ja] of idsA) {
    const jb = idsB.get(id);
    const ba = A.bars[ja];
    if (jb !== undefined) {
      const bb = B.bars[jb];
      drawn.push({
        id,
        x: lerp(slotX(ja, A.bars.length), slotX(jb, B.bars.length), su),
        w: lerp(barW(A.bars.length), barW(B.bars.length), su),
        val: lerp(ba.v, bb.v, su),
        lift: 0,
        op: 1,
      });
    } else {
      drawn.push({ id, x: slotX(ja, A.bars.length), w: barW(A.bars.length), val: ba.v, lift: 110 * su, op: 1 - su });
    }
  }
  for (const [id, jb] of idsB) {
    if (idsA.has(id)) continue;
    const bb = B.bars[jb];
    drawn.push({ id, x: slotX(jb, B.bars.length), w: barW(B.bars.length), val: bb.v, lift: 110 * (1 - su), op: su });
  }
  const ruleOn = 1 - v.ruleOff;
  const showRule = st.bars.length > 0;
  const morphing = u > 0.02 && u < 0.98 && i0 !== near;
  const levelOp = (1 - bump(u)) * Math.max(v.pointer, 0) * (1 - v.ruleOff * 0.999);
  const medVal = lerp(RULES[i0].median, RULES[Math.min(STATES.length - 1, i0 + 1)].median, su);
  const failing = !rule.pass;
  const roleOf = (d: Drawn): Role => {
    if (v.pointer <= 0) return 'plain';
    const b = st.bars.find((x) => x.id === d.id);
    if (!b) return 'plain';
    if (b.id === rule.medId) return 'median';
    if (b.v < rule.median) return rule.below > rule.allowed ? 'bad' : 'below';
    if (b.v > rule.median) return rule.above > rule.allowed ? 'bad' : 'above';
    return 'plain';
  };
  const medBar = drawn.find((d) => d.id === rule.medId);
  const witnessOn = v.witness * (st.bars.some((b) => b.id.startsWith('w')) ? 1 : 0);
  void morphing;

  // stamp of the moment
  let stamp: [number, boolean] | null = null;
  for (const sp of STAMPS) if (t >= sp[0] && t < sp[0] + 1.0) stamp = sp;
  const stepN = STEP_OF.get(near) ?? (near > S_FINAL && near <= S_BACK ? 28 : 0);

  const rowOp = v.rowIn;
  const countColor = rule.below > rule.allowed ? CRIMSON_LIT : STEEL;
  const labelX = L;

  // proof/flip geometry for line 8
  const flipU = smooth(v.flip);

  return (
    <g>
      <CastDefs uid={UID} />
      <BarDefs />

      {/* the baseline */}
      <g opacity={rowOp}>
        <line x1={L - 30} y1={BASE + 1} x2={R + 30} y2={BASE + 1} stroke={SOFT} strokeOpacity={0.55} strokeWidth={2.5} />
        <ellipse cx={(L + R) / 2} cy={BASE + 8} rx={(R - L) / 2 + 40} ry={10} fill={STEEL} opacity={0.06} />
      </g>

      {/* bars */}
      <g opacity={rowOp}>
        {drawn.map((d) => {
          if (d.op <= 0.01) return null;
          const h = Math.max(3, hOf(d.val));
          const role = roleOf(d);
          const y = BASE - h - d.lift;
          const jitter = v.noise > 0 ? Math.sin(t * 23 + d.x) * 0.5 + 0.5 : 0;
          return (
            <g key={d.id} opacity={d.op}>
              <rect x={d.x - d.w / 2} y={y} width={d.w} height={h} rx={Math.min(8, d.w / 6)} fill={`url(#${UID}-bar-${role})`} />
              <rect x={d.x - d.w / 2 + 3} y={y + 3} width={Math.max(0, d.w * 0.14)} height={Math.max(0, h - 6)} rx={3} fill="#ffffff" opacity={0.12 + 0.16 * Math.max(0, Math.sin(t * 0.9 - d.x / 140))} />
              {v.noise > 0 &&
                [0.2, 0.45, 0.7].map((f, j) => (
                  <rect key={j} x={d.x - d.w / 2} y={y + h * ((f + jitter * 0.2 + j * 0.07) % 1)} width={d.w} height={3} fill="#0b0e13" opacity={0.5 * v.noise} />
                ))}
              {witnessOn > 0 && <rect x={d.x - d.w / 2 - 4} y={y - 4} width={d.w + 8} height={h + 8} rx={Math.min(10, d.w / 5)} fill="none" stroke={GOLD} strokeWidth={4.5} opacity={witnessOn * d.op} />}
              {st.numbers && (
                <text
                  x={d.x}
                  y={y - 14}
                  textAnchor="middle"
                  fontFamily={v.textOrder > 0.5 ? mono : ui}
                  fontWeight={800}
                  fontSize={v.textOrder > 0.5 ? 34 : 28}
                  fill={role === 'bad' ? CRIMSON_LIT : INK}
                  opacity={(A.numbers && B.numbers ? 1 : u < 0.5 ? (A.numbers ? 1 - u * 2 : 0) : B.numbers ? u * 2 - 1 : 0) * d.op}
                >
                  {v.textOrder > 0.5 ? (
                    <>
                      <tspan>'</tspan>
                      <tspan fill={v.firstChars > 0.5 && (Math.round(d.val) === 100 || Math.round(d.val) === 2) ? GOLD_LIT : undefined}>{String(Math.round(d.val))[0]}</tspan>
                      <tspan>{String(Math.round(d.val)).slice(1)}'</tspan>
                    </>
                  ) : (
                    Math.round(d.val)
                  )}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* the gold median level and pointer */}
      {showRule && v.pointer > 0 && medBar && ruleOn > 0 && (
        <g opacity={ruleOn}>
          <line
            x1={L - 24}
            x2={R + 24}
            y1={BASE - hOf(medVal)}
            y2={BASE - hOf(medVal)}
            stroke={GOLD_LIT}
            strokeWidth={2.5}
            strokeDasharray="10 8"
            opacity={levelOp * 0.9}
          />
          <g transform={`translate(${medBar.x} ${BASE - hOf(medBar.val) - (st.numbers ? 56 : 18)})`} opacity={v.pointer * (1 - bump(u) * 0.6)}>
            <path d="M-14,-22 L14,-22 L0,0 Z" fill={GOLD_LIT} />
          </g>
          {v.inList > 0 && (
            <g opacity={v.inList}>
              <Label x={medBar.x + 26} y={BASE - hOf(medBar.val) - 62} anchor="start" text="in the list" size={26} weight={700} color={GREEN_LIT} />
              <Tick x={medBar.x + 168} y={BASE - hOf(medBar.val) - 71} r={14} />
            </g>
          )}
          {v.medLabel > 0 && (
            <Label x={medBar.x + 24} y={BASE - hOf(medBar.val) - 62} anchor="start" text={`median ${rule.median}`} size={30} weight={800} color={GOLD_LIT} opacity={v.medLabel * (1 - bump(u))} />
          )}
        </g>
      )}
      {/* the rule's two counts */}
      {ruleOn > 0 && (
        <g opacity={ruleOn * (1 - bump(u) * 0.5)}>
          <Label x={labelX} y={88} anchor="start" text={`below: ${rule.below} · allowed ${rule.allowed}`} size={28} weight={700} color={countColor} opacity={v.belowL} />
          <Label x={labelX} y={126} anchor="start" text={`above: ${rule.above} · allowed ${rule.allowed}`} size={28} weight={700} color={rule.above > rule.allowed ? CRIMSON_LIT : SOFT} opacity={v.aboveL} />
        </g>
      )}
      <Label x={L - 34} y={BASE - 6} anchor="end" text="an example" size={22} color={DIM} opacity={v.exLabel} />
      <Label x={1240} y={84} anchor="end" text="even count? it picks the upper middle value" size={22} color={DIM} opacity={v.inList} />
      <Label x={(L + R) / 2} y={BASE + 50} anchor="middle" text="the rule covers every list" size={26} weight={600} color={INK} opacity={v.covers} />

      {/* the empty answer card */}
      {v.card > 0 && (
        <g opacity={v.card} transform={`translate(${lerp(0, 150, smooth(v.cardX))} 0)`}>
          <AnswerCard uid={UID} x={1090} y={300} w={130} h={170} empty />
          <StrikeX x={1090} y={300} r={50} u={v.cardCross} />
          <Label x={1090} y={420} anchor="middle" text="answer card" size={24} color={CREAM} opacity={1 - v.noExp} />
          <Label x={1090} y={420} anchor="middle" text="no expected value" size={24} weight={700} color={CREAM} opacity={v.noExp} />
        </g>
      )}

      {/* the magnifier hunting along the row */}
      <Lens x={lerp(L + 40, R - 60, 0.5 - 0.5 * Math.cos(v.hunt * Math.PI * 3))} y={250} r={44} opacity={v.lens} />
      <Label x={(L + R) / 2 + 40} y={160} anchor="middle" text="a machine can hunt" size={28} weight={700} color={GOLD_LIT} opacity={v.lens} />

      {/* the buggy median machine and its dice */}
      {v.mach > 0 && (
        <g opacity={v.mach} transform={`translate(${-200 * (1 - smooth(v.mach))} 0)`}>
          <Machine
            uid={UID}
            x={170}
            y={330}
            w={220}
            h={112}
            lit={0.75 + 0.25 * Math.sin(t * 1.4)}
            windowText={st.mode === 'buggy' && st.numbers ? String(rule.median) : undefined}
            windowTextColor={failing && v.verdict > 0 ? CRIMSON : '#2b2620'}
          />
          <Label x={170} y={420} anchor="middle" text="buggy median" size={26} weight={700} color={INK} opacity={v.machName} />
          <Dice x={130} y={226} r={22} spin={v.counter > 0 && v.counter < 9 ? t * 160 : 12} opacity={v.dice} />
          <Dice x={186} y={236} r={16} spin={v.counter > 0 && v.counter < 9 ? -t * 200 : -18} opacity={v.dice} />
        </g>
      )}
      {/* the trial counter and the step counter share the top right */}
      {v.counter > 0 && v.tries < 1 && v.steps < 1 && (
        <g opacity={1 - Math.max(v.tries, v.steps)}>
          <text x={R} y={96} textAnchor="end" fontFamily={ui} fontWeight={800} fontSize={40} fill={v.counter >= 9 ? (v.verdict > 0 ? CRIMSON_LIT : INK) : GREEN_LIT}>
            trial {Math.round(v.counter)}
          </text>
        </g>
      )}
      {v.counter > 0 && v.counter < 9 && <Tick x={R - 196} y={82} r={17} u={clamp01((t - (voice.on(2, 'throws') + ((voice.on(2, 'eight#2') - voice.on(2, 'throws')) * (v.counter - 1)) / 7)) * 2.5 - 0.6)} />}
      {v.verdict > 0 && <Cross x={R - lerp(196, 316, v.tries)} y={82} r={17} u={v.verdict} />}
      <Label x={R} y={134} anchor="end" text="1 to 8 values, each 0 to 999" size={22} color={DIM} opacity={v.limits} />
      {v.tries > 0 && (
        <g opacity={v.tries * (1 - v.steps)}>
          <text x={R} y={96} textAnchor="end" fontFamily={ui} fontWeight={800} fontSize={40} fill={CRIMSON_LIT}>
            9 random tries
          </text>
        </g>
      )}
      {v.steps > 0 && stepN > 0 && (
        <g opacity={v.steps}>
          <text x={R} y={96} textAnchor="end" fontFamily={ui} fontWeight={800} fontSize={40} fill={GOLD_LIT}>
            {stepN === 28 && t >= voice.on(5, 'steps') - 0.05 ? '28 steps' : `step ${stepN}`}
          </text>
        </g>
      )}
      {stamp && v.steps > 0 && (
        <Stamp x={R - 90} y={146} text={stamp[1] ? 'KEEP' : 'UNDO'} color={stamp[1] ? GREEN_LIT : CRIMSON_LIT} u={clamp01((t - stamp[0]) * 4)} opacity={clamp01((stamp[0] + 1.0 - t) * 4)} size={26} />
      )}
      {stamp && v.steps > 0 && (
        <Label x={R - 190} y={152} anchor="end" text={stamp[1] ? 'still fails? keep it' : 'passes? undo it'} size={24} color={stamp[1] ? GREEN_LIT : CRIMSON_LIT} opacity={clamp01((stamp[0] + 1.0 - t) * 4) * clamp01((t - stamp[0]) * 4)} />
      )}

      {/* witness */}
      {witnessOn > 0 && <Flag x={L - 30} y={BASE} s={1.3} opacity={witnessOn} wave={t * 3} />}
      <Label x={(L + R) / 2} y={214} anchor="middle" text="witness = an input that breaks the rule" size={28} weight={700} color={GOLD_LIT} opacity={v.witnessTag} />
      {v.shrinking > 0 && (
        <g opacity={v.shrinking} transform={`translate(${(L + R) / 2} 220) scale(${0.85 + 0.15 * v.shrinking})`}>
          <text x={0} y={0} textAnchor="middle" fontFamily={ui} fontWeight={900} fontSize={58} letterSpacing={6} fill={GOLD_LIT}>
            SHRINKING
          </text>
        </g>
      )}
      {/* the eight curated examples of chapter 1 flicker past */}
      {v.eight > 0 && v.eight < 1 && (
        <g opacity={bump(v.eight)}>
          {TESTS8.map((val, j) => {
            const x = 80 + (j % 4) * 50;
            const y = 520 - 0 + Math.floor(j / 4) * 0;
            void y;
            return (
              <g key={j} opacity={stag(v.eight, j, 8, 4)}>
                <AnswerCard uid={UID} x={x} y={180 - 56 + Math.floor(j / 4) * 58} w={38} h={44} value={String(val)} fontSize={26} />
                <Tick x={x + 14} y={180 - 40 + Math.floor(j / 4) * 58} r={9} />
              </g>
            );
          })}
        </g>
      )}

      {/* line 6 labels */}
      <Label x={L - 20} y={130} anchor="start" text="as text: 0, 100, 2" size={28} weight={700} color={CRIMSON_LIT} opacity={v.textOrder * clamp01((v.k - S_FINAL) * 2)} />
      <Label x={(L + R) / 2} y={190} anchor="middle" text="'1' comes before '2'" size={26} weight={600} color={GOLD_LIT} opacity={v.firstChars * (1 - v.named)} />
      <Label x={(L + R) / 2} y={190} anchor="middle" text="the bug, named by 3 numbers" size={34} weight={800} color={GOLD_LIT} opacity={v.named} />
      <Label x={640} y={80} anchor="middle" text="minimal reproduction = smallest failing input" size={26} weight={600} color={INK} opacity={v.minimal} />

      {/* line 7: you and the machine */}
      {v.youRule > 0 && v.l7out < 1 && (
        <g opacity={v.youRule * (1 - v.l7out)}>
          <Person x={220} y={420} s={1.7} color={SOFT} />
          <rect x={262} y={232} width={130} height={64} rx={8} fill={CREAM} />
          <line x1={270} y1={296} x2={262} y2={372} stroke={SOFT} strokeWidth={8} strokeLinecap="round" />
          <text x={327} y={275} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={32} fill="#2b2620">
            rule
          </text>
          <Label x={230} y={470} anchor="middle" text="you: the rule" size={28} weight={700} color={INK} />
        </g>
      )}
      {v.machR > 0 && v.l7out < 1 && (
        <g opacity={v.machR * (1 - v.l7out)}>
          <Machine uid={UID} x={1060} y={250} w={230} h={110} lit={0.75 + 0.25 * Math.sin(t * 1.6)} />
          <Label x={1060} y={345} anchor="middle" text="machine:" size={26} weight={700} color={INK} />
          {['inputs', 'search', 'smallest failing case'].map((w, j) => (
            <g key={w} opacity={stag(v.supplies, j, 3, 0.6)}>
              <Label x={1060} y={384 + j * 36} anchor="middle" text={w} size={26} weight={600} color={GOLD_LIT} />
              <line x1={940} y1={250} x2={800} y2={300 + j * 50} stroke={GOLD} strokeWidth={2.5} strokeDasharray="6 6" opacity={0.7} />
            </g>
          ))}
        </g>
      )}
      {v.noOracle > 0 && v.l7out < 1 && (
        <g opacity={clamp01(v.noOracle * 2) * (1 - v.l7out)}>
          <AnswerCard uid={UID} x={640} y={150} w={90} h={116} empty />
          <StrikeX x={640} y={150} r={36} u={clamp01(v.noOracle * 1.5 - 0.3)} />
          <Label x={700} y={160} anchor="start" text="no oracle" size={28} weight={700} color={CREAM} />
        </g>
      )}

      {/* line 8: proof book vs this book */}
      {v.proof > 0 && v.l8out < 1 && (
        <g opacity={v.proof * (1 - v.l8out)}>
          {/* the proof: a scroll with ∀ and a green tick */}
          <g transform="translate(330 330)">
            <rect x={-80} y={-100} width={160} height={200} rx={14} fill="#1a212b" stroke={SOFT} strokeWidth={2.5} />
            <text x={0} y={18} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={96} fill={SOFT}>
              ∀
            </text>
            <Tick x={58} y={-80} r={24} />
          </g>
          {/* the machine in the middle with two arrows whose roles swap */}
          <Machine uid={UID} x={640} y={330} w={150} h={84} lit={0.8} />
          {v.arrows > 0 &&
            [0, 1].map((j) => {
              const side = j === 0 ? -1 : 1;
              const ang = flipU * 180;
              const len = 110 * clamp01(v.arrows);
              return (
                <g key={j} transform={`rotate(${ang} 640 ${j === 0 ? 260 : 400})`}>
                  <line x1={640} y1={j === 0 ? 260 : 400} x2={640 + side * len} y2={j === 0 ? 260 : 400} stroke={j === 0 ? GREEN_LIT : GOLD_LIT} strokeWidth={6} strokeLinecap="round" />
                  <path d={`M${640 + side * (len + 16)},${j === 0 ? 260 : 400} l${-side * 20},-12 l0,24 Z`} fill={j === 0 ? GREEN_LIT : GOLD_LIT} />
                </g>
              );
            })}
          <Label x={330} y={130} anchor="middle" text="proof book:" size={28} weight={700} color={GREEN_LIT} opacity={v.proofName} />
          <Label x={330} y={168} anchor="middle" text="finds a proof it always holds" size={26} color={INK} opacity={v.proofLabel} />
          <Label x={920} y={130} anchor="middle" text="this book:" size={28} weight={700} color={GOLD_LIT} opacity={v.thisLabel} />
          <Label x={920} y={168} anchor="middle" text="finds the input that breaks it" size={26} color={INK} opacity={v.thisLabel} />
        </g>
      )}

      {/* line 9: a crisp rule here; ? for a summary and a chat */}
      {v.crisp > 0 && (
        <g opacity={v.crisp}>
          <Label x={325} y={150} anchor="middle" text="a crisp rule exists" size={30} weight={700} color={GREEN_LIT} />
          <Label x={325} y={188} anchor="middle" text="for a median" size={26} color={INK} />
          <Tick x={480} y={140} r={18} />
        </g>
      )}
      {v.askSum > 0 && (
        <g opacity={clamp01(v.askSum * 2)} transform={`translate(${800} ${300}) scale(${0.8 + 0.2 * v.askSum})`}>
          <path d="M-70,-90 L44,-90 L70,-64 L70,90 L-70,90 Z" fill="#1a212b" stroke={STEEL} strokeWidth={3} />
          {[-60, -40, -20].map((yy) => (
            <rect key={yy} x={-52} y={yy} width={104} height={8} rx={4} fill={STEEL} opacity={0.5} />
          ))}
          <text x={0} y={66} textAnchor="middle" fontFamily={ui} fontWeight={900} fontSize={84} fill={INK}>
            ?
          </text>
          <text x={0} y={128} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={28} fill={STEEL}>
            summary
          </text>
        </g>
      )}
      {v.askChat > 0 && (
        <g opacity={clamp01(v.askChat * 2)} transform={`translate(${1060} ${300}) scale(${0.8 + 0.2 * v.askChat})`}>
          <rect x={-80} y={-80} width={160} height={150} rx={36} fill="#1a212b" stroke={STEEL} strokeWidth={3} />
          <path d="M-40,68 L-60,100 L-12,70 Z" fill="#1a212b" stroke={STEEL} strokeWidth={3} />
          <text x={0} y={34} textAnchor="middle" fontFamily={ui} fontWeight={900} fontSize={84} fill={INK}>
            ?
          </text>
          <text x={0} y={138} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={28} fill={STEEL}>
            chat
          </text>
        </g>
      )}
      {v.rope > 0 && (
        <g>
          <path
            d="M 870,250 C 900,330 960,330 980,250"
            fill="none"
            stroke="#d9bf8c"
            strokeWidth={6}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - v.rope}
          />
          <path d="M 870,250 C 900,330 960,330 980,250" fill="none" stroke="#7a6640" strokeWidth={2} strokeDasharray="3 7" pathLength={1} opacity={v.rope} />
          <Label x={925} y={150} anchor="middle" text="relation between two outputs" size={28} weight={700} color="#e8d3a6" opacity={clamp01(v.rope * 2 - 0.6)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
