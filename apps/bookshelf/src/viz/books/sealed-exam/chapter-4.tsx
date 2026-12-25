// The Sealed Exam, chapter 4: nineteen agents as bars against one fixed 0-to-100 ruler; every bar loses something
// from practice to unseen; one bar run three times; the limits as objects on the chart; the sealed exam once more;
// and the two lines from the start, split.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  Agent,
  BIG,
  BLUE,
  Brace,
  Card,
  DIM,
  Dot,
  INK,
  Label,
  ROSE,
  SLATE,
  ScoreLine,
  ScoreToken,
  SealedBox,
  Wall,
  clamp,
  geminiTraces,
  lerp,
  smooth,
  stag,
  typed,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'sealed-exam-4';

// Table 2 overall scores, strongest first
const SCORES = [48.7, 47.2, 45.5, 45.2, 44.9, 43.3, 42.1, 41.2, 38.9, 36.4, 36.1, 35.6, 35.2, 34.6, 32.3, 32.1, 31.4, 28.5, 27.3];
const N = SCORES.length;
// Practice minus unseen, in points, where the paper gives it. Bar 3 loses 8.1% of its practice score (4.0 of 49.5)
// and bar 17 loses 20.4% (31.4 is 79.6% of 39.45). For every other bar the paper says only that the loss is between
// 5.0 and 8.8 points, so those bars get solid red for the first 5.0 points and a hatched red band from 5.0 to 8.8,
// with no tick. Blue is always the unseen score; the loss is stacked on it; the practice tick sits on top of the loss.
const GAP: Record<number, number> = { 1: 4.5, 2: 4.0, 3: 8.3, 7: 4.6, 11: 8.8, 16: 8.05 };
const BAND = [5.0, 8.8];
const SMALL = 2;
const LARGE = 16;
const TRIPLE = 5; // the agent run twice more: 43.35, 43.32, 43.20
const RUNS = [43.35, 43.32, 43.2];

// one fixed ruler: 0 at the floor, 100 at the top; it never rescales (drawn tall, so a 5-point loss reads)
const FLOOR = 560;
const PPP = 4.84;
const yOf = (v: number) => FLOOR - v * PPP;
const RX = 176;
const X0 = 230;
const PITCH = 43;
const BW = 28;
const barX = (i: number) => X0 + i * PITCH;
const RIGHT = barX(N - 1) + 26;
const TAG_Y = FLOOR + 20;
// titles sit inside the chart's empty top band, under the ceiling; the legend runs along the very top
const TITLE_Y = 124;
const SUB_Y = 154;
const LEG_Y = 58;
const topOf = (i: number) => yOf(SCORES[i] + (GAP[i] ?? BAND[1]));

// the task's own 0-to-1 score ruler, before it stretches onto the fixed one
const SMALL_R = { x: 1130, y0: 372, y1: 212 };
// the two candidates for the reference, standing on the 60 line
const CANDS = [
  { x: 330, w: 50, h: 76, label: "task author's solution", ly: 160 },
  { x: 560, w: 50, h: 56, label: "best AI agent's", ly: 180 },
];
// the triple: one bar pulled out and drawn three times
const TRI_X = [1092, 1132, 1172];
// the clock ring around the whole chart
const RING = { x0: 40, y0: 44, x1: 1240, y1: 600, r: 56 };

// the exam picture
const G = geminiTraces(BIG);
interface Place {
  tx: number;
  ty: number;
  k: number;
}
const at = (x0: number, yt: number, k: number): Place => ({ tx: x0 - BIG.x0 * k, ty: yt - BIG.yt * k, k });
const EXAM_CHART = at(56, 150, 0.5);
const FINAL_CHART = at(290, 96, 0.85);
const apply = (p: Place, q: Pt): Pt => [p.tx + q[0] * p.k, p.ty + q[1] * p.k];
const WALL = { x: 640, w: 88, top: 112, floor: 474, slotY: 310, slotH: 34 };
const BOX = { x: 965, floor: 450, w: 250, h: 200 };
const AGENT_AT: Pt = [500, 420];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const ruler = ch('ruler');
  const grow = ch('grow');
  const n19 = ch('n19');
  const tags = ch('tags');
  const modelLbl = ch('modelLbl');
  const harnessLbl = ch('harnessLbl');
  const own = ch('own');
  const stretch = ch('stretch');
  const startLit = ch('startLit');
  const refLit = ch('refLit');
  const cands = ch('cands');
  const candA = ch('candA');
  const candB = ch('candB');
  const slot = ch('slot');
  const ceilLit = ch('ceilLit');
  const sweep = ch('sweep');
  const best = ch('best');
  const unseen = ch('unseen');
  const title19 = ch('title19');
  const sub80 = ch('sub80');
  const ticks = ch('ticks');
  const loses = ch('loses');
  const lossLbl = ch('lossLbl');
  const pracLbl = ch('pracLbl');
  const bandLbl = ch('bandLbl');
  const legOut = ch('legOut');
  const nameS = ch('nameS');
  const nameL = ch('nameL');
  const focus = ch('focus');
  const small = ch('small');
  const large = ch('large');
  const brace = ch('brace');
  const even = ch('even');
  const oneRun = ch('oneRun');
  const pull = ch('pull');
  const copy2 = ch('copy2');
  const copy3 = ch('copy3');
  const three = ch('three');
  const hair = ch('hair');
  const dimAll = ch('dimAll');
  const ring = ch('ring');
  const bolt = ch('bolt');
  const bolts = ch('bolts');
  const oneLbl = ch('oneLbl');
  const lift = ch('lift');
  const barsOut = ch('barsOut');
  const exam = ch('exam');
  const runLbl = ch('runLbl');
  const pass = ch('pass');
  const lid = ch('lid');
  const cases = ch('cases');
  const run = ch('run');
  const token = ch('token');
  const away = ch('away');
  const power = ch('power');
  const ghost = ch('ghost');
  const drop = ch('drop');
  const examOut = ch('examOut');
  const final = ch('final');
  const say = ch('say');
  const paper = ch('paper');

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the fixed ruler stands first; nineteen bars grow against it; each agent is a model with a harness
  tl.tween(ruler, 1, { at: 0, dur: 0.6, ease: ease.draw });
  tl.tween(grow, 1, { at: voice.on(0, 'coding') - 0.05, dur: 2.2, ease: ease.linear });
  tl.tween(n19, 1, { at: voice.on(0, 'agents'), dur: 0.5, ease: ease.enter });
  tl.tween(tags, 1, { at: voice.on(0, 'model') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(modelLbl, 1, { at: voice.on(0, 'model'), dur: 0.5, ease: ease.enter });
  tl.tween(harnessLbl, 1, { at: voice.on(0, 'harness') - 0.1, dur: 0.5, ease: ease.enter });

  // 1 — each task's own score is mapped onto the one scale: start 0, reference 60, the better of two solutions
  tl.tween(n19, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(modelLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(harnessLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(own, 1, { at: voice.on(1, 'Every'), dur: 0.7, ease: ease.draw });
  tl.tween(stretch, 1, { at: voice.on(1, 'mapped'), dur: 1.2, ease: ease.move });
  tl.tween(startLit, 1, { at: voice.on(1, 'starting'), dur: 0.5, ease: ease.enter });
  tl.tween(refLit, 1, { at: voice.on(1, 'reference'), dur: 0.5, ease: ease.enter });
  tl.tween(cands, 1, { at: voice.on(1, 'better') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(candA, 1, { at: voice.on(1, 'task') - 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(candB, 1, { at: voice.on(1, 'best'), dur: 0.6, ease: ease.linear });
  tl.tween(slot, 1, { at: voice.on(1, "agent's") + 0.1, dur: 1.0, ease: ease.move });

  // 2 — the ceiling, 100, lights without moving a bar; the best agent averaged 48.7
  tl.tween(ceilLit, 1, { at: voice.on(2, 'ceiling') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(sweep, 1, { at: voice.on(2, 'ceiling'), dur: 0.4, ease: ease.enter });
  tl.tween(sweep, 0, { at: voice.on(2, '100') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(best, 1, { at: voice.on(2, '48.7') - 0.05, dur: 0.5, ease: ease.pop });

  // 3 — unseen cases: every bar gets its practice tick or band, and a loss
  tl.tween(best, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(unseen, 1, { at: voice.on(3, 'unseen'), dur: 0.5, ease: ease.enter });
  tl.tween(title19, 1, { at: voice.on(3, '19') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(sub80, 1, { at: voice.on(3, '80') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(3, 'Every') - 0.05, dur: voice.on(3, 'lower') - voice.on(3, 'Every') + 0.2, ease: ease.linear });
  // the hatch's label and legend entry arrive with the hatch, on "every one", and stay to the end of line 5
  tl.tween(bandLbl, 1, { at: voice.on(3, 'Every'), dur: 0.5, ease: ease.enter });
  tl.tween(bandLbl, 0, { at: voice.end(5), dur: 0.5, ease: ease.enter });
  tl.tween(legOut, 1, { at: voice.end(5), dur: 0.5, ease: ease.enter });
  tl.tween(title19, 0, { at: voice.on(3, 'lower') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(loses, 1, { at: voice.on(3, 'lower'), dur: 0.5, ease: ease.enter });
  tl.tween(lossLbl, 1, { at: voice.on(3, 'lower'), dur: 0.5, ease: ease.enter });
  tl.tween(pracLbl, 1, { at: voice.on(3, 'practice'), dur: 0.5, ease: ease.enter });

  // 4 — the smallest and the largest loss, each as a slice of its whole practice bar
  // the title, the subtitle and the ruler's words step back while the two named bars are up, so the frame stays readable
  tl.tween(sub80, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(loses, 0, { at: voice.on(4, '8.1') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(focus, 1, { at: voice.on(4, '8.1') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(small, 1, { at: voice.on(4, '8.1') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(nameS, 1, { at: voice.on(4, '8.1'), dur: 0.5, ease: ease.enter });
  tl.tween(large, 1, { at: voice.on(4, '20.4') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(nameL, 1, { at: voice.on(4, '20.4'), dur: 0.5, ease: ease.enter });

  // 5 — not one came out even; each score is one run; one agent run twice more
  const v5 = voice.at(5);
  tl.tween(focus, 0, { at: v5, dur: 0.5, ease: ease.move });
  tl.tween(small, 0, { at: v5, dur: 0.4, ease: ease.enter });
  tl.tween(large, 0, { at: v5, dur: 0.4, ease: ease.enter });
  tl.tween(brace, 1, { at: voice.on(5, 'Not'), dur: voice.after(5, 'even') - voice.on(5, 'Not'), ease: ease.linear });
  tl.tween(even, 1, { at: voice.on(5, 'came'), dur: 0.5, ease: ease.enter });
  tl.tween(oneRun, 1, { at: voice.on(5, 'Each'), dur: 0.5, ease: ease.enter });
  tl.tween(even, 0, { at: voice.on(5, 'repeated') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(brace, 0, { at: voice.on(5, 'repeated') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(pull, 1, { at: voice.on(5, 'repeated') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(copy2, 1, { at: voice.on(5, 'twice'), dur: 0.5, ease: ease.move });
  tl.tween(copy3, 1, { at: voice.on(5, 'more'), dur: 0.5, ease: ease.move });
  tl.tween(three, 1, { at: voice.on(5, 'three'), dur: 0.4, ease: ease.enter });
  tl.tween(hair, 1, { at: voice.on(5, '0.15') - 0.05, dur: 0.6, ease: ease.draw });

  // 6 — the limits, as objects: a clock ring round the chart, one bolt per agent, one pair lifted off whole
  const v6 = voice.at(6);
  tl.tween(oneRun, 0, { at: v6, dur: 0.4, ease: ease.enter });
  tl.tween(three, 0, { at: v6, dur: 0.4, ease: ease.enter });
  tl.tween(hair, 0, { at: v6, dur: 0.4, ease: ease.enter });
  tl.tween(pull, 0, { at: v6, dur: 0.7, ease: ease.move });
  tl.tween(copy2, 0, { at: v6, dur: 0.4, ease: ease.move });
  tl.tween(copy3, 0, { at: v6, dur: 0.4, ease: ease.move });
  tl.tween(dimAll, 1, { at: voice.on(6, 'limits') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(ring, 1, { at: voice.on(6, 'capped') - 0.05, dur: voice.after(6, 'day') - voice.on(6, 'capped') + 0.2, ease: ease.move });
  tl.tween(bolt, 1, { at: voice.on(6, 'only') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(oneLbl, 1, { at: voice.on(6, 'one harness'), dur: 0.5, ease: ease.enter });
  tl.tween(bolts, 1, { at: voice.after(6, 'harness'), dur: 1.4, ease: ease.linear });
  tl.tween(lift, 1, { at: voice.on(6, 'together') - 0.15, dur: 1.1, ease: ease.move });

  // 7 — the exam once more: the method goes through the slot, the box runs it on unseen cases, the score stays
  const v7 = voice.at(7);
  tl.tween(barsOut, 1, { at: v7 - 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(exam, 1, { at: v7 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(runLbl, 1, { at: voice.on(7, 'Run'), dur: 0.5, ease: ease.enter });
  tl.tween(pass, 1, { at: voice.on(7, 'hands') - 0.3, dur: 1.3, ease: ease.move });
  tl.tween(lid, 1, { at: voice.on(7, 'once') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(cases, 1, { at: voice.on(7, 'cases') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(run, 1, { at: voice.on(7, 'never') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(cases, 0, { at: voice.on(7, 'keep') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(lid, 0, { at: voice.on(7, 'keep'), dur: 0.5, ease: ease.move });
  tl.tween(token, 1, { at: voice.on(7, 'score') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(away, 1, { at: voice.on(7, 'from') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(power, 1, { at: voice.on(7, 'power') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(7, "hadn't") - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(drop, 1, { at: voice.after(7, 'over#2') - 0.1, dur: 0.6, ease: ease.move });

  // 8 — everything else fades; the split pair, the sentence, and the paper's name
  const v8 = voice.at(8);
  tl.tween(examOut, 1, { at: v8 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(final, 1, { at: v8 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(say, 1, { at: voice.on(8, 'loop') - 0.05, dur: Math.min(1.6, D - 1.0 - voice.on(8, 'loop')), ease: ease.linear });
  // the paper's card comes up with the line, so it is on screen as long as the recording allows
  tl.tween(paper, 1, { at: v8, dur: 0.6, ease: ease.enter });

  return {
    tl, D, life, ruler, grow, n19, tags, modelLbl, harnessLbl, own, stretch, startLit, refLit, cands, candA, candB, slot,
    ceilLit, sweep, best, unseen, title19, sub80, ticks, loses, lossLbl, pracLbl, bandLbl, legOut, nameS, nameL, focus, small, large, brace, even,
    oneRun, pull, copy2, copy3, three, hair, dimAll, ring, bolt, bolts, oneLbl, lift, barsOut, exam, runLbl, pass, lid, cases,
    run, token, away, power, ghost, drop, examOut, final, say, paper,
  };
}
const scene = buildScene();

function along(pts: Pt[], u: number): Pt {
  const n = pts.length - 1;
  const f = clamp(u) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const k = f - i;
  return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
}

/** A model tag (round) joined to its harness, the tool that runs it (square); a bolt can fix them together. */
function Pair({ x, y, s = 1, bolt = 0, opacity = 1 }: { x: number; y: number; s?: number; bolt?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <line x1={-8} x2={8} y1={0} y2={0} stroke={DIM} strokeWidth={2.4} />
      <circle cx={-9} cy={0} r={6.5} fill={INK} />
      <rect x={3} y={-6.5} width={13} height={13} rx={3} fill={SLATE} stroke={INK} strokeWidth={1.6} />
      {bolt > 0.01 && (
        <g transform={`scale(${bolt})`}>
          <circle cx={0} cy={0} r={4.2} fill={AMBER} stroke="#5a3d12" strokeWidth={1} />
          <line x1={-2.4} x2={2.4} y1={-2.4} y2={2.4} stroke="#5a3d12" strokeWidth={1.2} />
        </g>
      )}
    </g>
  );
}

/** The rounded-rectangle clock ring, closed up to u, starting at the top middle and running clockwise. */
function ringPath(): string {
  const { x0, y0, x1, y1, r } = RING;
  const mx = (x0 + x1) / 2;
  return `M${mx},${y0} L${x1 - r},${y0} Q${x1},${y0} ${x1},${y0 + r} L${x1},${y1 - r} Q${x1},${y1} ${x1 - r},${y1} L${x0 + r},${y1} Q${x0},${y1} ${x0},${y1 - r} L${x0},${y0 + r} Q${x0},${y0} ${x0 + r},${y0} Z`;
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const g = (c: (typeof S)['life']) => s.get(c);
  const lifeT = g(S.life) * S.D;
  const barsOut = g(S.barsOut);
  const keep = 1 - barsOut;
  const grow = g(S.grow);
  const ticks = g(S.ticks);
  const focus = g(S.focus);
  const small = g(S.small);
  const large = g(S.large);
  const pull = g(S.pull);
  const dimAll = g(S.dimAll);
  const brace = g(S.brace);
  const best = g(S.best);
  const tags = g(S.tags);
  const bolt = g(S.bolt);
  const bolts = g(S.bolts);
  const lift = g(S.lift);

  // ── the bars ──
  const barEls: ReactNode[] = [];
  const tagEls: ReactNode[] = [];
  if (keep > 0.001) {
    for (let i = 0; i < N; i++) {
      const x = barX(i);
      const u = smooth(stag(grow, i, N, 0.3));
      const h = SCORES[i] * PPP * u;
      const top = FLOOR - h;
      const isFocus = i === SMALL || i === LARGE;
      const pulled = i === TRIPLE ? pull : 0;
      const op = keep * (1 - 0.45 * dimAll) * (isFocus ? 1 : 1 - 0.8 * focus) * (i === TRIPLE ? 1 : 1 - 0.7 * pull) * (i === TRIPLE ? 1 - 0.65 * pull : 1);
      const t = smooth(stag(ticks, i, N, 0.35));
      const known = GAP[i] !== undefined;
      const pTop = known ? yOf(SCORES[i] + GAP[i]) : yOf(SCORES[i] + BAND[1]);
      const bandLo = yOf(SCORES[i] + BAND[0]);
      const drift = (1 - t) * -50;
      const shimmer = 0.5 + 0.5 * Math.sin(lifeT * 1.3 - i * 0.45);
      // the bracket brightens each gap as it passes
      const bx = lerp(barX(0) - BW, barX(N - 1) + BW, brace);
      const passing = brace > 0 && brace < 1 ? Math.max(0, 1 - Math.abs(bx - x) / 60) : 0;
      const slice = i === SMALL ? small : i === LARGE ? large : 0;
      barEls.push(
        <g key={`b${i}`} opacity={op}>
          {i === 0 && best > 0.01 && <rect x={x - BW / 2 - 9} y={top - 9} width={BW + 18} height={h + 9} rx={9} fill={BLUE} opacity={0.2 * best} />}
          <rect x={x - BW / 2} y={top} width={BW} height={h} rx={4} fill={`url(#${ID}-glass)`} />
          <rect x={x - BW / 2 + 4} y={top + 4} width={5} height={Math.max(0, h - 8)} rx={2.5} fill="#ffffff" opacity={0.1 + 0.08 * shimmer} />
          <rect x={x - BW / 2} y={top} width={BW} height={3} rx={1.5} fill="#e3edff" opacity={u > 0.02 ? 0.9 : 0} />
          {t > 0.01 && known && (
            <g>
              {/* the paper's gap: solid red from the blue top up to the practice tick */}
              <rect x={x - BW / 2} y={pTop} width={BW} height={Math.max(0, top - pTop)} fill={ROSE} fillOpacity={0.85 + 0.15 * Math.max(passing, slice)} opacity={clamp((t - 0.6) / 0.4)} />
              <rect x={x - BW / 2} y={pTop - 2.5 + drift} width={BW} height={5} rx={2} fill={AMBER} opacity={t} />
            </g>
          )}
          {t > 0.01 && !known && (
            <g opacity={t}>
              {/* the loss is at least 5.0 points (solid red), and somewhere up to 8.8 (hatched red); no tick */}
              <rect x={x - BW / 2} y={bandLo} width={BW} height={Math.max(0, top - bandLo)} fill={ROSE} fillOpacity={0.85 + 0.15 * passing} />
              <rect x={x - BW / 2} y={pTop + drift} width={BW} height={bandLo - pTop} fill={`url(#${ID}-hatch)`} stroke={ROSE} strokeWidth={1.2} strokeDasharray="3 3" />
            </g>
          )}
          {slice > 0.01 && (
            <g opacity={slice}>
              {/* the whole practice bar, with the loss as a slice of it */}
              <rect x={x - BW / 2 - 4} y={pTop - 4} width={BW + 8} height={FLOOR - pTop + 4} rx={5} fill="none" stroke={AMBER} strokeWidth={2.5} />
              <Brace x={x + BW / 2 + 8} y0={pTop} y1={top} d={10} u={slice} color={INK} width={2.5} />
            </g>
          )}
          {pulled > 0.01 && <rect x={x - BW / 2} y={top} width={BW} height={h} rx={4} fill="none" stroke={BLUE} strokeWidth={1.5} strokeDasharray="4 4" opacity={pulled} />}
        </g>,
      );
      // the agent under each bar: a model tag joined to its harness
      const tu = stag(tags, i, N, 0.3);
      if (tu > 0.01) {
        const b = i === 0 ? bolt : smooth(stag(bolts, i - 1, N - 1, 0.3));
        tagEls.push(<Pair key={`t${i}`} x={x} y={TAG_Y} bolt={b} opacity={tu * keep * (1 - 0.35 * dimAll) * (i === 0 ? 1 - lift : 1)} />);
      }
    }
  }

  // ── the ruler ──
  const rulerU = g(S.ruler);
  const startLit = g(S.startLit);
  const refLit = g(S.refLit);
  const ceilLit = g(S.ceilLit);
  const slot = g(S.slot);
  const markPulse = (v: number) => (v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0);
  const sixtyPulse = markPulse(clamp((slot - 0.6) / 0.4));
  const rulerTop = lerp(FLOOR, yOf(100), rulerU);
  const marks: { v: number; word: string; lit: number }[] = [
    { v: 0, word: 'start', lit: startLit },
    { v: 60, word: 'reference', lit: Math.max(refLit, sixtyPulse) },
    { v: 100, word: 'ceiling', lit: ceilLit },
  ];
  const sweepU = g(S.sweep);
  const sweepX = RX + ((lifeT * 300) % (RIGHT - RX + 200)) - 100;

  // the task's own score ruler stretching onto the fixed one
  const own = g(S.own);
  const stretch = g(S.stretch);
  const ownX = lerp(SMALL_R.x, RX, stretch);
  const ownY0 = lerp(SMALL_R.y0, FLOOR, stretch);
  const ownY1 = lerp(SMALL_R.y1, yOf(100), stretch);
  const ownOp = own * (1 - clamp((stretch - 0.85) / 0.15));
  const ownLblOp = own * (1 - clamp(stretch * 5));
  const mergeGlow = markPulse(clamp((stretch - 0.7) / 0.3));

  // the two candidates for the reference
  const cands = g(S.cands);
  const candEls: ReactNode[] = [];
  if (cands > 0.01) {
    CANDS.forEach((c, k) => {
      const winner = k === 0;
      const go = winner ? smooth(slot) : 0;
      const fade = winner ? 1 - clamp((slot - 0.75) / 0.25) : 1 - clamp(slot * 2);
      const cy = yOf(60) - c.h / 2;
      const x = lerp(c.x, RX, go);
      const y = lerp(cy, yOf(60), go);
      const sc = lerp(1, 0.25, go);
      const lit = winner ? clamp(slot * 3) : 0;
      candEls.push(
        <g key={`c${k}`} opacity={cands * fade * keep}>
          <Card x={x} y={y} w={c.w * sc} h={c.h * sc} color={k === 0 ? INK : BLUE} fill={lit > 0.5 ? '#1f2a40' : '#151c2e'} glow={lit} marks={3} />
          <Label x={c.x} y={c.ly} size={22} anchor="middle" color={INK} opacity={1 - clamp(slot * 2)}>
            {typed(c.label, k === 0 ? g(S.candA) : g(S.candB))}
          </Label>
        </g>,
      );
    });
  }

  // ── the bracket along the tops of every gap ──
  let bracePath = '';
  if (brace > 0.01) {
    const pts: Pt[] = [];
    for (let i = 0; i < N; i++) {
      const y = topOf(i) - 12;
      pts.push([barX(i) - BW / 2 - 4, y], [barX(i) + BW / 2 + 4, y]);
    }
    bracePath = `M${pts[0][0]},${pts[0][1] + 10} ` + pts.map((p) => `L${p[0]},${p[1]}`).join(' ') + ` L${pts[pts.length - 1][0]},${pts[pts.length - 1][1] + 10}`;
  }

  // ── the triple ──
  const copies = [pull, g(S.copy2), g(S.copy3)];
  const triEls: ReactNode[] = [];
  if (keep > 0.01 && pull > 0.001) {
    copies.forEach((u, k) => {
      if (u <= 0.01) return;
      const h = RUNS[k] * PPP * (k === 0 ? 1 : smooth(u));
      const x = k === 0 ? lerp(barX(TRIPLE), TRI_X[0], smooth(u)) : TRI_X[k];
      const arc = k === 0 ? Math.sin(Math.PI * u) * 70 : 0;
      triEls.push(
        <g key={`r${k}`} transform={`translate(0,${-arc})`} opacity={keep * (k === 0 ? 1 : clamp(u * 2))}>
          <rect x={x - BW / 2} y={FLOOR - h} width={BW} height={h} rx={4} fill={`url(#${ID}-glass)`} />
          <rect x={x - BW / 2} y={FLOOR - h} width={BW} height={3} rx={1.5} fill="#e3edff" opacity={0.9} />
        </g>,
      );
    });
  }
  const hair = g(S.hair);

  // ── the clock ring and the lifted pair ──
  const ringU = g(S.ring);
  const ringPulse = 0.75 + 0.25 * Math.sin(lifeT * 2.2);
  const lifted: Pt = [lerp(barX(0), 640, smooth(lift)), lerp(TAG_Y, 176, smooth(lift)) - Math.sin(Math.PI * lift) * 30];

  // ── the exam picture ──
  const exam = g(S.exam);
  const examOut = g(S.examOut);
  const examOp = exam * (1 - examOut);
  const pass = g(S.pass);
  const run = g(S.run);
  const lid = g(S.lid);
  const casesU = g(S.cases);
  const tokenU = g(S.token);
  const away = g(S.away);
  const power = g(S.power);
  const passPath: Pt[] = [
    [AGENT_AT[0] + 10, AGENT_AT[1] - 70],
    [WALL.x - 80, WALL.slotY],
    [WALL.x + 80, WALL.slotY],
    [770, WALL.slotY],
  ];
  const runPath: Pt[] = [
    [770, WALL.slotY],
    [880, 196],
    [1050, 196],
    [900, BOX.floor - BOX.h + 30],
  ];
  let card = along(passPath, pass);
  if (run > 0) card = along(runPath, run);
  const cardOp = pass > 0.001 ? clamp(pass * 5) * (1 - clamp((run - 0.85) / 0.15)) : 0;
  const near = Math.abs(card[0] - WALL.x) < 80 ? 1 - Math.abs(card[0] - WALL.x) / 80 : 0;
  const boxTop = BOX.floor - BOX.h;
  const caseEls: ReactNode[] = [];
  if (casesU > 0.01) {
    for (let i = 0; i < 5; i++) {
      const u = stag(casesU, i, 5, 0.5);
      const lit = run > 0 ? clamp((run * 3 - 1) * 5 - i) : 0;
      caseEls.push(<Card key={`k${i}`} x={870 + i * 46} y={lerp(boxTop + 20, 196, u)} w={50} h={66} rot={(i - 2) * 4} color={BLUE} fill={lit > 0.5 ? '#16263f' : '#0f1626'} glow={lit} opacity={u * examOp} marks={3} pattern="dots" />);
    }
  }
  const tk: Pt = [lerp(BOX.x, BOX.x + 110, smooth(away)), lerp(boxTop - 40, boxTop - 96, smooth(away)) + Math.sin(lifeT * 2) * 4];
  const breath = 0.5 + 0.5 * Math.sin(lifeT * 1.5);

  // the ghost of the amber end dot, carried across the wall to where the unseen score really is
  const aE = apply(EXAM_CHART, G.aEnd);
  const bE = apply(EXAM_CHART, G.bEnd);
  const ghost = g(S.ghost);
  const drop = g(S.drop);
  const ghostP: Pt = [lerp(aE[0], 770, smooth(ghost)), lerp(aE[1], bE[1], smooth(drop))];

  // ── the last image ──
  const final = g(S.final);
  const chart: Place = {
    tx: lerp(EXAM_CHART.tx, FINAL_CHART.tx, smooth(final)),
    ty: lerp(EXAM_CHART.ty, FINAL_CHART.ty, smooth(final)),
    k: lerp(EXAM_CHART.k, FINAL_CHART.k, smooth(final)),
  };
  const chartOp = Math.max(exam, final);
  const cA = apply(chart, G.aEnd);
  const cB = apply(chart, G.bEnd);
  const paper = g(S.paper);

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE} stopOpacity={0.95} />
          <stop offset="1" stopColor={BLUE} stopOpacity={0.35} />
        </linearGradient>
        <pattern id={`${ID}-hatch`} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={6} height={6} fill={ROSE} opacity={0.12} />
          <line x1={0} y1={0} x2={0} y2={6} stroke={ROSE} strokeWidth={2.2} opacity={0.85} />
        </pattern>
      </defs>

      {/* the fixed ruler and its three marks */}
      {keep > 0.01 && (
        <g opacity={keep}>
          <line x1={RX} x2={RX} y1={FLOOR} y2={rulerTop} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.8} />
          {mergeGlow > 0.01 && <line x1={RX} x2={RX} y1={FLOOR} y2={yOf(100)} stroke={AMBER} strokeWidth={8} strokeLinecap="round" opacity={0.45 * mergeGlow} />}
          {Array.from({ length: 11 }, (_, k) => k * 10).map((v) => (
            <line key={v} x1={RX - (v % 50 === 0 || v === 60 ? 10 : 5)} x2={RX} y1={yOf(v)} y2={yOf(v)} stroke={DIM} strokeWidth={2} opacity={clamp(rulerU * 2 - v / 100)} />
          ))}
          <line x1={RX} x2={RIGHT} y1={FLOOR} y2={FLOOR} stroke={INK} strokeWidth={2} opacity={0.55 * rulerU} />
          <line x1={RX} x2={RIGHT} y1={yOf(60)} y2={yOf(60)} stroke={INK} strokeWidth={2} strokeDasharray="10 8" opacity={(0.25 + 0.35 * refLit) * rulerU * (1 - 0.4 * dimAll)} />
          <line x1={RX} x2={RIGHT} y1={yOf(100)} y2={yOf(100)} stroke={INK} strokeWidth={2} opacity={(0.22 + 0.5 * ceilLit) * rulerU * (1 - 0.4 * dimAll)} />
          {sweepU > 0.01 && sweepX > RX && sweepX < RIGHT && (
            <line x1={Math.max(RX, sweepX - 60)} x2={Math.min(RIGHT, sweepX + 60)} y1={yOf(100)} y2={yOf(100)} stroke={AMBER} strokeWidth={5} strokeLinecap="round" opacity={0.7 * sweepU} />
          )}
          {marks.map((m) => (
            <g key={m.v} opacity={clamp(rulerU * 2 - m.v / 100)}>
              <Label x={RX - 16} y={yOf(m.v) + 10} size={28} anchor="end" weight={700} color={INK} opacity={0.55 + 0.45 * m.lit}>
                {String(m.v)}
              </Label>
              <Label x={RX - 16} y={yOf(m.v) - 18} size={21} anchor="end" color={m.lit > 0.5 ? INK : DIM} opacity={(0.55 + 0.45 * m.lit) * (1 - focus)}>
                {m.word}
              </Label>
            </g>
          ))}
        </g>
      )}

      {/* a task's own 0-to-1 score, stretching onto the one scale */}
      {ownOp > 0.01 && (
        <g opacity={ownOp}>
          <line x1={ownX} x2={ownX} y1={ownY0} y2={lerp(ownY0, ownY1, clamp(own * 1.2))} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
          <line x1={ownX - 9} x2={ownX + 9} y1={ownY0} y2={ownY0} stroke={AMBER} strokeWidth={2.5} />
          <line x1={ownX - 9} x2={ownX + 9} y1={ownY1} y2={ownY1} stroke={AMBER} strokeWidth={2.5} opacity={clamp(own * 2 - 1)} />
          <Label x={ownX + 18} y={ownY0 + 9} size={26} color={INK} opacity={ownLblOp}>
            0
          </Label>
          <Label x={ownX + 18} y={ownY1 + 9} size={26} color={INK} opacity={ownLblOp * clamp(own * 2 - 1)}>
            1
          </Label>
          <Label x={ownX} y={ownY1 - 24} size={22} anchor="middle" color={INK} opacity={ownLblOp}>
            a task's own score
          </Label>
        </g>
      )}

      {barEls}
      {tagEls}
      {candEls}

      {/* names for the first pair, once */}
      <g opacity={g(S.modelLbl)}>
        <line x1={barX(0) - 10} y1={TAG_Y + 9} x2={barX(0) - 16} y2={TAG_Y + 14} stroke={DIM} strokeWidth={1.5} />
        <Label x={barX(0) - 18} y={TAG_Y + 30} size={22} anchor="end" color={INK}>
          model
        </Label>
      </g>
      <g opacity={g(S.harnessLbl)}>
        <line x1={barX(0) + 10} y1={TAG_Y + 9} x2={barX(0) + 16} y2={TAG_Y + 14} stroke={DIM} strokeWidth={1.5} />
        <Label x={barX(0) + 18} y={TAG_Y + 30} size={22} color={INK}>
          harness
        </Label>
      </g>
      <Label x={640} y={TITLE_Y} size={34} anchor="middle" color={INK} opacity={g(S.n19)}>
        19 agents
      </Label>

      {/* the best average */}
      {best > 0.01 && (
        <g opacity={best * keep}>
          <Label x={barX(0) + 22} y={yOf(SCORES[0]) - 9} size={32} weight={700} color={BLUE}>
            best overall: 48.7
          </Label>
        </g>
      )}

      {/* the loss, named */}
      <Label x={640} y={TITLE_Y} size={34} anchor="middle" color={INK} opacity={g(S.title19) * keep}>
        19 agents
      </Label>
      <Label x={640} y={TITLE_Y} size={34} anchor="middle" color={INK} opacity={g(S.loses) * keep}>
        every agent loses
      </Label>
      <Label x={640} y={SUB_Y} size={22} anchor="middle" color={DIM} opacity={g(S.sub80) * keep}>
        averaged over 80 tasks
      </Label>
      {/* the legend, one row along the top, from "unseen" to the end of line 5 */}
      {(() => {
        const ly = LEG_Y;
        const legOp = keep * (1 - g(S.legOut));
        return (
          <g opacity={legOp}>
            <g opacity={g(S.unseen)}>
              <rect x={214} y={ly - 15} width={18} height={18} rx={2} fill={BLUE} opacity={0.8} />
              <Label x={240} y={ly} size={21} color={BLUE}>
                unseen
              </Label>
            </g>
            <g opacity={g(S.lossLbl)}>
              <rect x={330} y={ly - 15} width={18} height={18} rx={2} fill={ROSE} fillOpacity={0.85} />
              <Label x={356} y={ly} size={21} color={ROSE}>
                loss
              </Label>
            </g>
            <g opacity={g(S.pracLbl)}>
              <rect x={420} y={ly - 8} width={22} height={5} rx={2} fill={AMBER} />
              <Label x={450} y={ly} size={21} color={AMBER}>
                practice
              </Label>
            </g>
            <g opacity={g(S.bandLbl)}>
              <rect x={556} y={ly - 15} width={18} height={18} fill={`url(#${ID}-hatch)`} stroke={ROSE} strokeWidth={1.2} strokeDasharray="3 3" />
              <Label x={582} y={ly} size={21} color={ROSE}>
                hatch: loss is 5.0 to 8.8 points, exact value not given
              </Label>
            </g>
          </g>
        );
      })()}
      <g opacity={g(S.bandLbl) * keep * (1 - dimAll)}>
        <Label x={barX(12)} y={300} size={22} anchor="middle" color={ROSE}>
          between 5.0 and 8.8 points
        </Label>
        <Label x={barX(12)} y={322} size={18} anchor="middle" color={DIM}>
          points on the 0 to 100 scale
        </Label>
        <line x1={barX(12)} x2={barX(12)} y1={330} y2={topOf(12) - 4} stroke={ROSE} strokeWidth={1.5} />
      </g>

      {/* the two slices */}
      <g opacity={small * keep}>
        <Label x={barX(SMALL) + 20} y={194} size={44} weight={700} anchor="middle" color={INK}>
          8.1%
        </Label>
        <Label x={barX(SMALL) + 20} y={224} size={24} weight={700} anchor="middle" color={INK} opacity={g(S.nameS)}>
          Claude Opus 5.5
        </Label>
        <Label x={barX(SMALL) + 20} y={250} size={22} anchor="middle" color={INK}>
          of its practice score
        </Label>
        <line x1={barX(SMALL) + 30} x2={barX(SMALL) + 30} y1={260} y2={yOf(SCORES[SMALL] + GAP[SMALL]) - 2} stroke={INK} strokeWidth={1.5} opacity={0.7} />
      </g>
      <g opacity={large * keep}>
        <Label x={barX(LARGE)} y={194} size={44} weight={700} anchor="middle" color={INK}>
          20.4%
        </Label>
        <Label x={barX(LARGE)} y={224} size={24} weight={700} anchor="middle" color={INK} opacity={g(S.nameL)}>
          Hy4 preview
        </Label>
        <Label x={barX(LARGE)} y={250} size={22} anchor="middle" color={INK}>
          of its practice score
        </Label>
        <line x1={barX(LARGE) + 20} x2={barX(LARGE) + 20} y1={260} y2={yOf(SCORES[LARGE] + GAP[LARGE]) - 2} stroke={INK} strokeWidth={1.5} opacity={0.7} />
      </g>

      {/* not one came out even */}
      {brace > 0.01 && (
        <path d={bracePath} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={`${brace} 1`} opacity={keep} />
      )}
      <Label x={640} y={TITLE_Y} size={34} anchor="middle" color={INK} opacity={g(S.even) * keep}>
        no agent comes out even
      </Label>
      <Label x={640} y={SUB_Y} size={22} anchor="middle" color={DIM} opacity={g(S.oneRun) * keep}>
        each bar: 1 run per task
      </Label>

      {/* one agent, three runs */}
      {triEls}
      {hair > 0.01 && (
        <g opacity={hair * keep}>
          <rect x={TRI_X[0] - BW / 2 - 8} y={yOf(RUNS[0])} width={(TRI_X[2] - TRI_X[0] + BW + 16) * hair} height={Math.max(1.5, (RUNS[0] - RUNS[2]) * PPP)} fill={AMBER} />
          <Label x={TRI_X[1]} y={yOf(RUNS[0]) - 14} size={28} weight={700} anchor="middle" color={AMBER}>
            0.15
          </Label>
        </g>
      )}
      <Label x={1240} y={206} size={24} anchor="end" color={INK} opacity={g(S.three) * keep}>
        <tspan>3 runs</tspan>
        <tspan fillOpacity={hair}>, 0.15 apart at most</tspan>
      </Label>

      {/* the limits: a clock ring round the whole chart; one bolt per agent; one pair lifted off whole */}
      {ringU > 0.01 && keep > 0.01 && (
        <g opacity={keep}>
          <path d={ringPath()} fill="none" stroke={AMBER} strokeWidth={3} pathLength={1} strokeDasharray={`${ringU} 1`} opacity={0.85 * ringPulse} />
          <g opacity={clamp(ringU * 3)}>
            <rect x={556} y={RING.y0 - 20} width={168} height={40} rx={20} fill="#0b111d" stroke={AMBER} strokeWidth={2} />
            <circle cx={584} cy={RING.y0} r={11} fill="none" stroke={AMBER} strokeWidth={2.2} />
            <line x1={584} y1={RING.y0} x2={584} y2={RING.y0 - 7} stroke={AMBER} strokeWidth={2.2} strokeLinecap="round" />
            <line x1={584} y1={RING.y0} x2={589} y2={RING.y0 + 3} stroke={AMBER} strokeWidth={2.2} strokeLinecap="round" />
            <Label x={604} y={RING.y0 + 9} size={26} color={INK}>
              12 hours
            </Label>
          </g>
        </g>
      )}
      <Label x={barX(0) + 30} y={TAG_Y + 30} size={22} color={INK} opacity={g(S.oneLbl) * keep * (1 - lift)}>
        one harness each
      </Label>
      {lift > 0.01 && keep > 0.01 && (
        <g opacity={keep}>
          <Pair x={lifted[0]} y={lifted[1]} s={lerp(1, 3.2, smooth(lift))} bolt={1} />
          <Label x={640} y={232} size={24} anchor="middle" color={INK} opacity={clamp(lift * 2 - 1)}>
            scored together
          </Label>
        </g>
      )}

      {/* the exam, once more */}
      {chartOp > 0.01 && (
        <g>
          <g transform={`translate(${chart.tx},${chart.ty}) scale(${chart.k})`} opacity={chartOp}>
            <ScoreLine tr={G.blueEarly} kind="unseen" width={5} />
            <ScoreLine tr={G.amberEarly} kind="practice" width={5} />
            <ScoreLine tr={G.blueLate} kind="unseen" width={5} />
            <ScoreLine tr={G.amberLate} kind="practice" width={5} />
          </g>
          <Dot x={cA[0]} y={cA[1]} r={lerp(8, 11, final)} kind="practice" halo={0.5 + 0.4 * breath} opacity={chartOp} />
          <Dot x={cB[0]} y={cB[1]} r={lerp(8, 11, final)} kind="unseen" halo={0.5 + 0.4 * breath} opacity={chartOp} />
          <Label x={cA[0] + 20} y={cA[1] + 8} size={22} color={AMBER} opacity={chartOp}>
            practice
          </Label>
          <Label x={cA[0] + 20} y={cB[1] + 8} size={22} color={BLUE} opacity={chartOp}>
            unseen
          </Label>
          <Label x={apply(chart, [BIG.x0, BIG.yt])[0]} y={apply(chart, [BIG.x0, BIG.yt])[1] - 16} size={22} color={DIM} opacity={power * (1 - final)}>
            power lines
          </Label>
        </g>
      )}
      {examOp > 0.01 && (
        <g>
          <line x1={60} x2={1220} y1={BOX.floor} y2={BOX.floor} stroke={INK} strokeWidth={2} opacity={0.3 * examOp} />
          <g opacity={examOp}>
            <Wall id={`${ID}-w`} x={WALL.x} top={WALL.top} floor={WALL.floor} w={WALL.w} slotY={WALL.slotY} slotH={WALL.slotH} rise={exam} glow={near} />
          </g>
          <SealedBox id={`${ID}-box`} x={BOX.x} floor={BOX.floor} w={BOX.w} h={BOX.h} open={lid} glow={0.6 + 0.4 * breath} opacity={examOp} />
          {caseEls}
          <Agent id={`${ID}-agent`} x={AGENT_AT[0]} y={AGENT_AT[1]} s={0.9} rot={-12} gaze={-10} lift={3 * breath} opacity={examOp} />
          {cardOp > 0.01 && (
            <g transform={`translate(${card[0]},${card[1]}) scale(1,${1 - 0.78 * smooth(near)})`} opacity={examOp * cardOp}>
              <Card x={0} y={0} w={64} h={82} color={AMBER} fill="#2a2214" glow={0.8} marks={5} />
            </g>
          )}
          <ScoreToken x={tk[0]} y={tk[1]} r={22} opacity={tokenU * examOp} />
          <Label x={tk[0]} y={tk[1] - 50} size={22} anchor="middle" color={BLUE} opacity={tokenU * examOp * clamp(away * 2)}>
            score
          </Label>
          {ghost > 0.01 && (
            <g opacity={examOp * clamp(ghost * 4)}>
              <circle cx={ghostP[0]} cy={ghostP[1]} r={22} fill={AMBER} opacity={0.12} />
              <circle cx={ghostP[0]} cy={ghostP[1]} r={11} fill={AMBER} fillOpacity={0.25} stroke={AMBER} strokeWidth={3} strokeDasharray="5 3" />
              {drop > 0.5 && <line x1={bE[0] + 14} x2={ghostP[0] - 14} y1={bE[1]} y2={bE[1]} stroke={BLUE} strokeWidth={1.5} strokeDasharray="3 6" opacity={clamp(drop * 2 - 1) * 0.8} />}
            </g>
          )}
          <Label x={640} y={76} size={32} anchor="middle" color={INK} opacity={g(S.runLbl)}>
            run once, on unseen cases
          </Label>
        </g>
      )}

      {/* the last image */}
      <Label x={640} y={452} size={38} anchor="middle" weight={600} color={INK} opacity={g(S.say) > 0 ? 1 : 0}>
        {typed("A loop that runs isn't a loop that improves.", g(S.say))}
      </Label>
      {paper > 0.01 && (
        <g opacity={paper} transform={`translate(0,${(1 - paper) * 12})`}>
          <rect x={250} y={474} width={780} height={124} rx={12} fill="#131a2a" stroke={DIM} strokeWidth={1.5} />
          <Label x={640} y={508} size={28} weight={700} anchor="middle" color={INK}>
            RSI-Exam 1.0: Benchmarking Recursive
          </Label>
          <Label x={640} y={542} size={28} weight={700} anchor="middle" color={INK}>
            Self-Improvement through Executable Research
          </Label>
          <Label x={640} y={580} size={24} anchor="middle" color={INK}>
            arXiv 2612.12838 · github.com/aiming-lab/RSI-Exam
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
