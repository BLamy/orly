// The Sealed Exam, chapter 4: nineteen agents as bars against one fixed 0-to-100 ruler; every bar's practice mark sits
// above its unseen score; one bar run three times; the limits as objects on the chart; the sealed exam once more;
// and the two lines from the start, split.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  Agent,
  BIG,
  BLUE,
  Card,
  DIM,
  Dot,
  GREY,
  INK,
  Label,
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

// Table 2 overall scores (the hidden, unseen scores), strongest first
const SCORES = [48.7, 47.2, 45.5, 45.2, 44.9, 43.3, 42.1, 41.2, 38.9, 36.4, 36.1, 35.6, 35.2, 34.6, 32.3, 32.1, 31.4, 28.5, 27.3];
const N = SCORES.length;
// Practice minus unseen, in points, where the paper gives it: Claude Fable 5.2, Claude Opus 5.5 (4.0 of 49.5 = 8.1%),
// GPT-6 Astra (53.5 against 45.2), Claude Fable 5.1, Kimi K3.1 Pro. Those five get a solid tick with its points beside
// it. For the other fourteen (Hy4 preview among them: the paper gives only its percentage) it says only that practice
// is 5.0 to 8.8 points higher, so each gets a dashed box over that range, never an exact tick.
const GAP: Record<number, number> = { 1: 4.5, 2: 4.0, 3: 8.3, 7: 4.6, 11: 8.8 };
const BAND = [5.0, 8.8];
const SMALL = 2;
const LARGE = 16;
const TRIPLE = 5; // GPT-6.2 Sol, run twice more: 43.35, 43.32, 43.20
const RUNS = [43.35, 43.32, 43.2];

// one fixed ruler: 0 at the floor, 100 at the top; it never rescales (drawn tall, so a 5-point gap reads)
const FLOOR = 560;
const PPP = 4.84;
const yOf = (v: number) => FLOOR - v * PPP;
const RX = 176;
const X0 = 230;
const PITCH = 43;
const BW = 28;
const barX = (i: number) => X0 + i * PITCH;
const RIGHT = barX(N - 1) + 26;
const TAG_Y = 576;
/** the top of a bar's practice mark: the tick, or the top of the dashed box */
const markTop = (i: number) => (GAP[i] !== undefined ? yOf(SCORES[i] + GAP[i]) - 2.5 : yOf(SCORES[i] + BAND[1]));
/** the top of a bar's mark and, for a tick, the points written above it */
const labelTop = (i: number) => (GAP[i] !== undefined ? yOf(SCORES[i] + GAP[i]) - 28 : markTop(i));
// words in the chart's empty top band: the left column under the ceiling, and the legend on the right
const LEFT_X = RX + 20;
const NOTE_Y = [110, 142];
const HDR_Y = 162;
const LEG_X = 700;
const LEG_Y = [124, 156, 188];

// a task's own 0-to-1 score ruler, before it stretches onto the fixed one
const SMALL_R = { x: 1060, y0: 372, y1: 212 };
// the two candidates for the reference, the same size, standing on the 60 line
const CANDS = [
  { x: 330, label: "task author's solution" },
  { x: 560, label: "best AI agent's" },
];
const CAND = { w: 50, h: 66, ly: 222 };
// the triple: one bar pulled out and drawn three times
const TRI_X = [1056, 1120, 1184];
const TRI_R = 1230;
// the clock ring around the whole chart
const RING = { x0: 40, y0: 44, x1: 1240, y1: 600, r: 56 };
// the enlarged agent key, and the lifted pair
const KEY: Pt = [640, 196];
const LIFT_S = 3.2;
const LIFT_Y = 180;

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
const GHOST_X = 770;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const ruler = ch('ruler');
  const grow = ch('grow');
  const n19 = ch('n19');
  const tagChip = ch('tagChip');
  const tagProg = ch('tagProg');
  const tagsOut = ch('tagsOut');
  const keyChip = ch('keyChip');
  const keyProg = ch('keyProg');
  const keyHarness = ch('keyHarness');
  const keyOut = ch('keyOut');
  const own = ch('own');
  const stretch = ch('stretch');
  const ownOut = ch('ownOut');
  const startLit = ch('startLit');
  const refLit = ch('refLit');
  const wordsOut = ch('wordsOut');
  const cands = ch('cands');
  const better = ch('better');
  const candA = ch('candA');
  const candB = ch('candB');
  const slot = ch('slot');
  const ceil = ch('ceil');
  const ceilLbl = ch('ceilLbl');
  const note1 = ch('note1');
  const note2 = ch('note2');
  const note3 = ch('note3');
  const best = ch('best');
  const blueU = ch('blueU');
  const legU = ch('legU');
  const legTB = ch('legTB');
  const legOut = ch('legOut');
  const legUOut = ch('legUOut');
  const ticks = ch('ticks');
  const hdr = ch('hdr');
  const focus = ch('focus');
  const small = ch('small');
  const large = ch('large');
  const calS = ch('calS');
  const calL = ch('calL');
  const key1 = ch('key1');
  const key2 = ch('key2');
  const oneRun = ch('oneRun');
  const pull = ch('pull');
  const triName = ch('triName');
  const copy2 = ch('copy2');
  const copy3 = ch('copy3');
  const hair = ch('hair');
  const bandLbl = ch('bandLbl');
  const lossLbl = ch('lossLbl');
  const triOut = ch('triOut');
  const sixtyOff = ch('sixtyOff');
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
  const nums = ch('nums');
  const eqn = ch('eqn');
  const examOut = ch('examOut');
  const final = ch('final');
  const paper = ch('paper');

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the ruler's bare line and floor; nineteen neutral bars grow; each agent is model + harness
  tl.tween(ruler, 1, { at: 0, dur: 0.6, ease: ease.draw });
  tl.tween(grow, 1, { at: voice.on(0, 'coding') - 0.05, dur: 2.2, ease: ease.linear });
  tl.tween(n19, 1, { at: voice.on(0, 'agents'), dur: 0.5, ease: ease.enter });
  tl.tween(tagChip, 1, { at: voice.on(0, 'model') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(keyChip, 1, { at: voice.on(0, 'model'), dur: 0.5, ease: ease.pop });
  tl.tween(tagProg, 1, { at: voice.on(0, 'program') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(keyProg, 1, { at: voice.on(0, 'program'), dur: 0.5, ease: ease.pop });
  tl.tween(keyHarness, 1, { at: voice.on(0, 'harness'), dur: 0.4, ease: ease.enter });

  // 1 — a task's own 0-to-1 score stretches onto the one scale; start 0, reference 60, the better of two solutions
  tl.tween(n19, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(keyOut, 1, { at: voice.on(1, 'mapped') - 0.3, dur: 0.5, ease: ease.enter });
  // the small ruler comes up with the line, so its label can be read, and stretches on "mapped onto one scale"
  tl.tween(own, 1, { at: voice.at(1), dur: 0.5, ease: ease.draw });
  const stretchAt = voice.on(1, 'one scale') - 0.1;
  tl.tween(stretch, 1, { at: stretchAt, dur: 1.3, ease: ease.move });
  tl.tween(ownOut, 1, { at: stretchAt + 1.3 + 2.0, dur: 0.5, ease: ease.enter });
  tl.tween(startLit, 1, { at: voice.on(1, 'gets'), dur: 0.5, ease: ease.enter });
  tl.tween(refLit, 1, { at: voice.on(1, 'reference'), dur: 0.5, ease: ease.enter });
  tl.tween(cands, 1, { at: voice.on(1, 'better') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(better, 1, { at: voice.on(1, 'better'), dur: 0.5, ease: ease.enter });
  tl.tween(candA, 1, { at: voice.on(1, 'task') - 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(candB, 1, { at: voice.on(1, 'best'), dur: 0.6, ease: ease.linear });
  tl.tween(slot, 1, { at: voice.end(1) + 0.05, dur: 1.0, ease: ease.move });

  // 2 — nothing about the ceiling until "100": then the dashed line across the whole chart and its label; what it is,
  //     a piece on each of its words; the best agent averaged 48.7
  const c100 = voice.on(2, '100');
  tl.tween(ceil, 1, { at: c100 - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(ceilLbl, 1, { at: c100, dur: 0.5, ease: ease.enter });
  tl.tween(note2, 1, { at: voice.on(2, 'upper bound'), dur: 0.5, ease: ease.enter });
  tl.tween(note1, 1, { at: voice.on(2, 'math, physics'), dur: 0.5, ease: ease.enter });
  tl.tween(note3, 1, { at: voice.on(2, 'relaxed version of the problem'), dur: 0.5, ease: ease.enter });
  tl.tween(best, 1, { at: voice.on(2, '48.7') - 0.05, dur: 0.5, ease: ease.pop });

  // 3 — on "unseen" the bars turn pale blue; then one practice mark lands above every bar, left to right
  const v3 = voice.at(3);
  tl.tween(best, 0, { at: v3, dur: 0.5, ease: ease.enter });
  tl.tween(note1, 0, { at: v3, dur: 0.5, ease: ease.enter });
  tl.tween(note2, 0, { at: v3, dur: 0.5, ease: ease.enter });
  tl.tween(note3, 0, { at: v3, dur: 0.5, ease: ease.enter });
  tl.tween(wordsOut, 1, { at: v3, dur: 0.5, ease: ease.enter });
  // the model and harness icons under the bars have left at "mapped", so the chart holds only bars and marks; they
  // come back for the limits in line 6
  tl.tween(blueU, 1, { at: voice.on(3, 'unseen'), dur: 1.2, ease: ease.linear });
  tl.tween(legU, 1, { at: voice.on(3, 'unseen'), dur: 0.5, ease: ease.enter });
  tl.tween(tagsOut, 1, { at: voice.on(1, 'mapped') - 0.3, dur: 0.6, ease: ease.enter });
  const marksAt = voice.on(3, 'Every one') - 0.05;
  tl.tween(ticks, 1, { at: marksAt, dur: voice.after(3, 'agents') + 0.3 - marksAt, ease: ease.linear });
  tl.tween(legTB, 1, { at: voice.on(3, 'Every one') + 0.1, dur: 0.5, ease: ease.enter });

  // 4 — the other bars dim; the smallest and the largest loss, each in percent and in points
  const v4 = voice.at(4);
  tl.tween(legOut, 1, { at: v4, dur: 0.4, ease: ease.enter });
  tl.tween(focus, 1, { at: voice.on(4, 'Claude'), dur: 0.6, ease: ease.move });
  tl.tween(small, 1, { at: voice.on(4, 'Opus') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(calS, 1, { at: voice.on(4, '8.1'), dur: 0.5, ease: ease.enter });
  tl.tween(key1, 1, { at: voice.on(4, 'percent'), dur: 0.5, ease: ease.enter });
  tl.tween(key2, 1, { at: voice.on(4, 'score'), dur: 0.5, ease: ease.enter });
  tl.tween(large, 1, { at: voice.on(4, '20.4') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(calL, 1, { at: voice.on(4, '20.4'), dur: 0.5, ease: ease.enter });

  // 5 — all 19 practice above unseen; each bar is one run per task; one agent run twice more
  const v5 = voice.at(5);
  for (const c of [focus, small, large, calS, calL, key1, key2]) tl.tween(c, 0, { at: v5, dur: 0.4, ease: ease.enter });
  tl.tween(sixtyOff, 1, { at: v5, dur: 0.4, ease: ease.enter });
  // the title comes up alone on "Not one agent"; it and the run note have gone before the three runs are labelled,
  // so no more than six labels stand at once; the unseen chip stays as the key to the blue
  tl.tween(hdr, 1, { at: voice.on(5, 'Not one agent'), dur: 0.4, ease: ease.enter });
  tl.tween(oneRun, 1, { at: voice.on(5, 'Each'), dur: 0.5, ease: ease.enter });
  tl.tween(hdr, 0, { at: voice.on(5, 'repeated') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(oneRun, 0, { at: voice.on(5, 'repeated') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(pull, 1, { at: voice.on(5, 'repeated') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(triName, 1, { at: voice.on(5, 'repeated') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(copy2, 1, { at: voice.on(5, 'twice'), dur: 0.5, ease: ease.move });
  tl.tween(copy3, 1, { at: voice.on(5, 'more'), dur: 0.5, ease: ease.move });
  const at15 = voice.on(5, '0.15 at most');
  tl.tween(triName, 0, { at: at15 - 0.35, dur: 0.35, ease: ease.enter });
  tl.tween(hair, 1, { at: at15 - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(bandLbl, 1, { at: at15, dur: 0.5, ease: ease.enter });
  tl.tween(lossLbl, 1, { at: at15 + 0.3, dur: 0.5, ease: ease.enter });

  // 6 — the limits, as objects: a clock ring round the chart, one harness each, one pair lifted off whole
  const lim = voice.on(6, 'limits');
  for (const c of [bandLbl, lossLbl, hair, legUOut]) tl.tween(c, c === legUOut ? 1 : 0, { at: lim, dur: 0.4, ease: ease.enter });
  tl.tween(tagsOut, 0, { at: lim, dur: 0.6, ease: ease.enter });
  tl.tween(triOut, 1, { at: lim, dur: 0.4, ease: ease.enter });
  tl.tween(pull, 0, { at: lim + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(sixtyOff, 0, { at: lim, dur: 0.5, ease: ease.enter });
  tl.tween(dimAll, 1, { at: lim, dur: 0.7, ease: ease.move });
  tl.tween(ring, 1, { at: voice.on(6, 'capped') - 0.05, dur: voice.after(6, 'day') - voice.on(6, 'capped') + 0.2, ease: ease.move });
  tl.tween(bolt, 1, { at: voice.on(6, 'only') - 0.05, dur: 0.5, ease: ease.draw });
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
  // the amber end dot's height is carried across the wall and comes to rest level with the blue dot
  tl.tween(ghost, 1, { at: voice.on(7, "hadn't") - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(drop, 1, { at: voice.on(7, 'carried') + 0.05, dur: 0.5, ease: ease.move });
  tl.tween(nums, 1, { at: voice.on(7, "hadn't"), dur: 0.5, ease: ease.enter });
  tl.tween(eqn, 1, { at: voice.on(7, 'carried'), dur: 0.4, ease: ease.enter });

  // 8 — everything else fades; the split pair and the paper's card (the sentence itself is in the caption, not typed)
  const v8 = voice.at(8);
  tl.tween(examOut, 1, { at: v8 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(final, 1, { at: v8 - 0.1, dur: 1.0, ease: ease.move });
  // the paper's card slides in on "A loop", is complete on "improves", and holds through the quiet after it
  const aLoop = voice.on(8, 'A loop');
  tl.tween(paper, 1, { at: aLoop, dur: voice.on(8, 'improves') + 0.1 - aLoop, ease: ease.move });

  return {
    tl, D, life, ruler, grow, n19, tagChip, tagProg, tagsOut, keyChip, keyProg, keyHarness, keyOut, own, stretch,
    ownOut, startLit, refLit, wordsOut, cands, better, candA, candB, slot, ceil, ceilLbl, note1, note2, note3, best, blueU, legU,
    legTB, legOut, legUOut, ticks, hdr, focus, small, large, calS, calL, key1, key2, oneRun, pull, triName, copy2,
    copy3, hair, bandLbl, lossLbl, triOut, sixtyOff, dimAll, ring, bolt, bolts, oneLbl, lift, barsOut, exam, runLbl, pass, lid, cases, run,
    token, away, power, ghost, drop, nums, eqn, examOut, final, paper,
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

/** One agent under its bar, in three parts: the model chip and the program that runs it (the two parts of chapter
 *  one's agent: its chip and its body), and the effort dial. `link` draws the plain square bracket joining chip and
 *  harness. Neutral grey, so amber on this chart means practice only. */
function Tag({ x, y, s = 1, chip = 1, prog = 1, dial = 1, link = 0, opacity = 1 }: { x: number; y: number; s?: number; chip?: number; prog?: number; dial?: number; link?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const na = (-50 * Math.PI) / 180;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {chip > 0.01 && (
        <g opacity={chip} transform="translate(-14,0)">
          {[-1.9, 0, 1.9].map((p) => (
            <g key={p}>
              <line x1={-6} x2={-4} y1={p} y2={p} stroke={GREY} strokeWidth={0.9} />
              <line x1={4} x2={6} y1={p} y2={p} stroke={GREY} strokeWidth={0.9} />
            </g>
          ))}
          <rect x={-4} y={-3.4} width={8} height={6.8} rx={1.1} fill="#1b1f2a" stroke={GREY} strokeWidth={0.9} />
          <rect x={-1.6} y={-1.3} width={3.2} height={2.6} rx={0.4} fill={GREY} />
        </g>
      )}
      {prog > 0.01 && <path d="M-5.6,-4.6 Q0,-5.8 5.6,-4.6 L1.6,4.4 Q0,5.4 -1.6,4.4 Z" fill={GREY} opacity={prog} />}
      {dial > 0.01 && (
        <g opacity={dial} transform="translate(13,0)">
          <circle r={4.5} fill="#1d2436" stroke={GREY} strokeWidth={1.2} />
          <line x1={0} y1={0} x2={Math.cos(na) * 3.3} y2={Math.sin(na) * 3.3} stroke={GREY} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )}
      {link > 0.01 && (
        <path d="M-19,7.5 L-19,10.5 L5.6,10.5 L5.6,7.5" fill="none" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" pathLength={1} strokeDasharray={`${link} 1`} />
      )}
    </g>
  );
}

/** The rounded-rectangle clock ring, starting at the top middle and running clockwise. */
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
  const blueU = g(S.blueU);
  const focus = g(S.focus);
  const small = g(S.small);
  const large = g(S.large);
  const pull = g(S.pull);
  const dimAll = g(S.dimAll);
  const best = g(S.best);
  const bolt = g(S.bolt);
  const bolts = g(S.bolts);
  const lift = g(S.lift);
  const tagChip = g(S.tagChip);
  const tagProg = g(S.tagProg);
  const tagsOn = 1 - g(S.tagsOut);

  // ── the bars ──
  const barEls: ReactNode[] = [];
  const tagEls: ReactNode[] = [];
  if (keep > 0.001) {
    for (let i = 0; i < N; i++) {
      const x = barX(i);
      const u = smooth(stag(grow, i, N, 0.3));
      const h = SCORES[i] * PPP * u;
      const top = FLOOR - h;
      const pulled = i === TRIPLE ? pull : 0;
      const slice = i === SMALL ? small : i === LARGE ? large : 0;
      const op = keep * (1 - 0.45 * dimAll) * (1 - 0.75 * focus * (1 - slice)) * (i === TRIPLE ? 1 - 0.65 * pull : 1 - 0.7 * pull);
      const blue = smooth(stag(blueU, i, N, 0.3));
      const t = smooth(stag(ticks, i, N, 0.3));
      const known = GAP[i] !== undefined;
      const drift = (1 - t) * -36;
      const shimmer = 0.5 + 0.5 * Math.sin(lifeT * 1.3 - i * 0.45);
      barEls.push(
        <g key={`b${i}`} opacity={op}>
          {i === 0 && best > 0.01 && <rect x={x - BW / 2 - 9} y={top - 9} width={BW + 18} height={h + 9} rx={9} fill={INK} opacity={0.18 * best} />}
          <rect x={x - BW / 2} y={top} width={BW} height={h} rx={4} fill={`url(#${ID}-slate)`} />
          {blue > 0.01 && <rect x={x - BW / 2} y={top} width={BW} height={h} rx={4} fill={`url(#${ID}-glass)`} opacity={blue} />}
          <rect x={x - BW / 2 + 4} y={top + 4} width={5} height={Math.max(0, h - 8)} rx={2.5} fill="#ffffff" opacity={0.08 + 0.07 * shimmer} />
          <rect x={x - BW / 2} y={top} width={BW} height={3} rx={1.5} fill={blue > 0.5 ? '#e3edff' : '#d6dce8'} opacity={u > 0.02 ? 0.9 : 0} />
          {t > 0.01 && known && (
            <g opacity={t}>
              {/* the paper's practice score: a solid tick at its height, on a thin stem down to the blue top, and the
                  points it is above the unseen score */}
              <line x1={x} x2={x} y1={yOf(SCORES[i] + GAP[i]) + drift} y2={top} stroke={AMBER} strokeWidth={1.6} opacity={clamp((t - 0.6) / 0.4)} />
              <rect x={x - BW / 2} y={yOf(SCORES[i] + GAP[i]) - 2.5 + drift} width={BW} height={5} rx={2} fill={AMBER} />
              <Label x={x} y={yOf(SCORES[i] + GAP[i]) - 10 + drift} size={20} weight={700} anchor="middle" color={AMBER} opacity={(1 - focus * (1 - slice)) * (1 - dimAll) * (1 - pull)}>
                {`+${GAP[i].toFixed(1)}`}
              </Label>
            </g>
          )}
          {t > 0.01 && !known && (
            /* practice is somewhere 5.0 to 8.8 points above the blue top */
            <rect x={x - BW / 2 + 1} y={yOf(SCORES[i] + BAND[1]) + drift} width={BW - 2} height={(BAND[1] - BAND[0]) * PPP} rx={2} fill={AMBER} fillOpacity={0.1} stroke={AMBER} strokeWidth={1.8} strokeDasharray="4 3" opacity={t} />
          )}
          {slice > 0.01 && (
            <rect x={x - BW / 2 - 10} y={labelTop(i) - 6} width={BW + 20} height={FLOOR - labelTop(i) + 6} rx={6} fill="none" stroke={INK} strokeWidth={2.5} opacity={slice} />
          )}
          {pulled > 0.01 && <rect x={x - BW / 2} y={top} width={BW} height={h} rx={4} fill="none" stroke={BLUE} strokeWidth={1.5} strokeDasharray="4 4" opacity={pulled} />}
        </g>,
      );
      // the agent under each bar: model chip and harness; the bracket joins them
      const cu = stag(tagChip, i, N, 0.3);
      if (cu > 0.01) {
        const link = i === 0 ? bolt : smooth(stag(bolts, i - 1, N - 1, 0.3));
        const gone = i === 0 && lift > 0.001 ? 0 : 1;
        tagEls.push(
          <Tag
            key={`t${i}`}
            x={x}
            y={TAG_Y}
            chip={cu * gone}
            prog={stag(tagProg, i, N, 0.3) * gone}
            dial={0}
            link={link * gone}
            opacity={keep * (1 - 0.35 * dimAll) * tagsOn}
          />,
        );
      }
    }
  }

  // ── the ruler ──
  const rulerU = g(S.ruler);
  const startLit = g(S.startLit);
  const refLit = g(S.refLit);
  const ceil = g(S.ceil);
  const slot = g(S.slot);
  const wordsOn = 1 - g(S.wordsOut);
  const markPulse = (v: number) => (v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0);
  const sixtyPulse = markPulse(clamp((slot - 0.6) / 0.4));
  const rulerTop = lerp(FLOOR, yOf(100), rulerU);
  const marks: { v: number; word: string; lit: number }[] = [
    { v: 0, word: 'start', lit: startLit },
    { v: 60, word: 'reference', lit: refLit },
    { v: 100, word: '', lit: smooth(clamp(ceil * 2)) },
  ];

  // a task's own score ruler, stretching onto the fixed one
  const own = g(S.own);
  const stretch = g(S.stretch);
  const ownOp = own * (1 - g(S.ownOut));
  const ownX = lerp(SMALL_R.x, RX + 20, stretch);
  const ownY0 = lerp(SMALL_R.y0, FLOOR, stretch);
  const ownY1 = lerp(SMALL_R.y1, yOf(100), stretch);

  // the two candidates for the reference: the same size, both slotting into the 60 mark
  const cands = g(S.cands);
  const candEls: ReactNode[] = [];
  if (cands > 0.01) {
    CANDS.forEach((c, k) => {
      const go = smooth(slot);
      const fade = 1 - clamp((slot - 0.75) / 0.25);
      const x = lerp(c.x, RX, go);
      const y = lerp(yOf(60), yOf(60), go);
      const sc = lerp(1, 0.25, go);
      candEls.push(
        <g key={`c${k}`} opacity={cands * fade * keep}>
          <Card x={x} y={y} w={CAND.w * sc} h={CAND.h * sc} color={k === 0 ? INK : BLUE} fill="#151c2e" glow={clamp(slot * 3)} marks={3} />
          <Label x={c.x} y={CAND.ly} size={22} anchor="middle" color={INK} opacity={1 - clamp(slot * 2)}>
            {typed(c.label, k === 0 ? g(S.candA) : g(S.candB))}
          </Label>
        </g>,
      );
    });
  }

  // ── the triple ──
  const copies = [pull, g(S.copy2), g(S.copy3)];
  const triOut = g(S.triOut);
  const triEls: ReactNode[] = [];
  if (keep > 0.01 && pull > 0.001) {
    copies.forEach((u, k) => {
      if (u <= 0.01) return;
      const h = RUNS[k] * PPP * (k === 0 ? 1 : smooth(u));
      const x = k === 0 ? lerp(barX(TRIPLE), TRI_X[0], smooth(u)) : TRI_X[k];
      const arc = k === 0 ? Math.sin(Math.PI * u) * 70 : 0;
      triEls.push(
        <g key={`r${k}`} transform={`translate(0,${-arc})`} opacity={keep * (k === 0 ? 1 : clamp(u * 2) * (1 - triOut))}>
          <rect x={x - BW / 2} y={FLOOR - h} width={BW} height={h} rx={4} fill={`url(#${ID}-glass)`} />
          <rect x={x - BW / 2} y={FLOOR - h} width={BW} height={3} rx={1.5} fill="#e3edff" opacity={0.9} />
          {/* each run's mean over its bar, once the bar has settled */}
          <Label x={x} y={FLOOR - h - 12} size={20} weight={700} anchor="middle" color={BLUE} opacity={clamp(k === 0 ? (u - 0.8) * 5 : u * 2 - 1) * (1 - triOut)}>
            {RUNS[k].toFixed(2)}
          </Label>
        </g>,
      );
    });
  }
  const hair = g(S.hair);

  // ── the clock ring and the lifted pair ──
  const ringU = g(S.ring);
  const ringPulse = 0.75 + 0.25 * Math.sin(lifeT * 2.2);
  const liftU = smooth(lift);
  const liftS = lerp(1, LIFT_S, liftU);
  // the chip and harness centre (6.5 left of the tag's origin) ends on x 640
  const lifted: Pt = [lerp(barX(0), 640 + 6.5 * LIFT_S, liftU), lerp(TAG_Y, LIFT_Y, liftU) - Math.sin(Math.PI * lift) * 30];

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
  const tk: Pt = [lerp(BOX.x, BOX.x + 140, smooth(away)), lerp(boxTop - 40, boxTop - 96, smooth(away)) + Math.sin(lifeT * 2) * 4];
  const breath = 0.5 + 0.5 * Math.sin(lifeT * 1.5);

  // the ghost of the amber end dot, carried across the wall and dropped level with the blue dot
  const aE = apply(EXAM_CHART, G.aEnd);
  const bE = apply(EXAM_CHART, G.bEnd);
  const ghost = g(S.ghost);
  const drop = g(S.drop);
  const ghostP: Pt = [lerp(aE[0], GHOST_X, smooth(ghost)), lerp(aE[1], bE[1], smooth(drop))];
  const numsU = g(S.nums);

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

  // the enlarged key of one agent's three parts
  const keyOp = 1 - g(S.keyOut);
  const keyChip = g(S.keyChip);

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE} stopOpacity={0.95} />
          <stop offset="1" stopColor={BLUE} stopOpacity={0.35} />
        </linearGradient>
        <linearGradient id={`${ID}-slate`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9aa5ba" stopOpacity={0.9} />
          <stop offset="1" stopColor="#5b6b8c" stopOpacity={0.45} />
        </linearGradient>
      </defs>

      {/* the fixed ruler: its bare line and floor first; each number on its word */}
      {keep > 0.01 && (
        <g opacity={keep}>
          <line x1={RX} x2={RX} y1={FLOOR} y2={rulerTop} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.8} />
          {Array.from({ length: 11 }, (_, k) => k * 10).map((v) => (
            <line key={v} x1={RX - (v % 50 === 0 || v === 60 ? 10 : 5)} x2={RX} y1={yOf(v)} y2={yOf(v)} stroke={DIM} strokeWidth={2} opacity={startLit} />
          ))}
          <line x1={RX} x2={RIGHT} y1={FLOOR} y2={FLOOR} stroke={INK} strokeWidth={2} opacity={0.55 * rulerU} />
          <line x1={RX} x2={RIGHT} y1={yOf(60)} y2={yOf(60)} stroke={INK} strokeWidth={2} strokeDasharray="10 8" opacity={(0.4 * refLit + 0.4 * sixtyPulse) * (1 - 0.4 * dimAll) * (1 - g(S.sixtyOff))} />
          {ceil > 0.01 && (
            <line x1={RX} x2={lerp(RX, RIGHT, ceil)} y1={yOf(100)} y2={yOf(100)} stroke={AMBER} strokeWidth={3} strokeDasharray="12 8" opacity={1 - 0.4 * dimAll} />
          )}
          <Label x={RIGHT + 12} y={yOf(100) + 8} size={22} color={INK} opacity={g(S.ceilLbl) * (1 - 0.3 * dimAll)}>
            ceiling = 100
          </Label>
          {marks.map((m) => (
            <g key={m.v}>
              <Label x={RX - 16} y={yOf(m.v) + 10} size={28} anchor="end" weight={700} color={INK} opacity={m.lit}>
                {String(m.v)}
              </Label>
              {m.word && (
                <Label x={RX - 16} y={yOf(m.v) - 18} size={21} anchor="end" color={INK} opacity={m.lit * wordsOn}>
                  {m.word}
                </Label>
              )}
            </g>
          ))}
        </g>
      )}

      {/* a task's own 0-to-1 score, stretched onto the one scale */}
      {ownOp > 0.01 && (
        <g opacity={ownOp}>
          <line x1={ownX} x2={ownX} y1={ownY0} y2={lerp(ownY0, ownY1, clamp(own * 1.2))} stroke={GREY} strokeWidth={3} strokeLinecap="round" />
          <line x1={ownX - 9} x2={ownX + 9} y1={ownY0} y2={ownY0} stroke={GREY} strokeWidth={2.5} />
          <line x1={ownX - 9} x2={ownX + 9} y1={ownY1} y2={ownY1} stroke={GREY} strokeWidth={2.5} opacity={clamp(own * 2 - 1)} />
          {/* one task's own scale, not a rule for every task: native scores differ in scale and direction */}
          <Label x={ownX} y={ownY1 - 48} size={22} anchor="middle" color={INK} opacity={clamp(own * 2 - 1) * (1 - clamp((stretch - 0.45) / 0.25))}>
            one task's own scale,
          </Label>
          <Label x={ownX} y={ownY1 - 20} size={22} anchor="middle" color={INK} opacity={clamp(own * 2 - 1) * (1 - clamp((stretch - 0.45) / 0.25))}>
            e.g. power lines 0 to 1
          </Label>
          <Label x={ownX + 16} y={ownY1 + 32} size={22} color={INK} opacity={clamp((stretch - 0.7) / 0.3)}>
            same task, 0 to 100
          </Label>
        </g>
      )}

      {barEls}
      {tagEls}
      {candEls}
      <Label x={445} y={180} size={24} anchor="middle" color={INK} opacity={g(S.better) * (1 - clamp(slot * 2)) * keep}>
        the better of the two, task by task
      </Label>

      {/* one agent, enlarged: model + harness */}
      {keyOp > 0.01 && keyChip > 0.01 && (
        <g opacity={keyOp}>
          <Tag x={KEY[0] + 7 * 3.4} y={KEY[1]} s={3.4} chip={keyChip} prog={g(S.keyProg)} dial={0} />
          <Label x={KEY[0]} y={KEY[1] + 66} size={26} anchor="middle" color={INK}>
            <tspan>model</tspan>
            <tspan fillOpacity={g(S.keyHarness)}> + harness</tspan>
          </Label>
        </g>
      )}
      <Label x={640} y={124} size={34} anchor="middle" color={INK} opacity={g(S.n19)}>
        19 agents
      </Label>

      {/* what a ceiling is, each piece on its words */}
      <Label x={LEFT_X} y={NOTE_Y[0]} size={22} color={INK} opacity={g(S.note2) * keep}>
        upper bound: no solution can score higher
      </Label>
      <Label x={LEFT_X} y={NOTE_Y[1]} size={22} color={INK} opacity={Math.max(g(S.note1), g(S.note3)) * keep}>
        <tspan fillOpacity={g(S.note1)}>a math or physics limit</tspan>
        <tspan fillOpacity={g(S.note3)}>, or a relaxed problem</tspan>
      </Label>

      {/* the best average, still neutral */}
      <Label x={barX(0) + 22} y={yOf(SCORES[0]) - 9} size={26} weight={700} color={INK} opacity={best * keep}>
        best overall: 48.7, GPT-6.2 Astra + Codex
      </Label>

      {/* the axis title, the header and the legend, from "unseen" until line 4 */}
      {(() => {
        const legOp = keep * (1 - g(S.legOut));
        const box = (x: number, y: number) => <rect x={x + 3} y={y - 17} width={18} height={14} rx={2} fill={AMBER} fillOpacity={0.1} stroke={AMBER} strokeWidth={1.8} strokeDasharray="4 3" />;
        return (
          <g>
            {/* the unseen chip stays, as the key to the blue, until the limits */}
            <g opacity={g(S.legU) * keep * (1 - g(S.legUOut))}>
              <rect x={LEG_X} y={LEG_Y[0] - 17} width={24} height={18} rx={2} fill={BLUE} opacity={0.85} />
              <Label x={LEG_X + 34} y={LEG_Y[0]} size={21} color={INK}>
                unseen = the exam's own score
              </Label>
            </g>
            <g opacity={g(S.legTB) * legOp}>
              <line x1={LEG_X + 12} x2={LEG_X + 12} y1={LEG_Y[1] - 8} y2={LEG_Y[1] + 2} stroke={AMBER} strokeWidth={1.6} />
              <rect x={LEG_X} y={LEG_Y[1] - 12} width={24} height={5} rx={2} fill={AMBER} />
              <Label x={LEG_X + 34} y={LEG_Y[1]} size={21} color={INK}>
                tick: practice = unseen + the points given
              </Label>
              {box(LEG_X, LEG_Y[2])}
              <Label x={LEG_X + 34} y={LEG_Y[2]} size={21} color={INK}>
                box: practice is 5.0 to 8.8 points higher
              </Label>
            </g>
          </g>
        );
      })()}
      <Label x={LEFT_X} y={HDR_Y} size={30} weight={700} color={INK} opacity={g(S.hdr) * keep}>
        all 19: practice above unseen
      </Label>

      {/* the two named bars: percent and points tied on one bar */}
      <g opacity={g(S.calS) * keep}>
        <Label x={barX(SMALL) - 54} y={214} size={24} weight={700} color={INK}>
          Claude Opus 5.5: 8.1%, or 4.0 points
        </Label>
        <line x1={barX(SMALL)} x2={barX(SMALL)} y1={224} y2={labelTop(SMALL) - 9} stroke={INK} strokeWidth={1.5} opacity={0.7} />
      </g>
      <g opacity={g(S.calL) * keep}>
        <Label x={1180} y={248} size={24} weight={700} anchor="end" color={INK}>
          Hy4 preview: 20.4% of its practice score
        </Label>
        <line x1={barX(LARGE)} x2={barX(LARGE)} y1={258} y2={labelTop(LARGE) - 9} stroke={INK} strokeWidth={1.5} opacity={0.7} />
      </g>
      <Label x={LEFT_X} y={NOTE_Y[0]} size={22} color={INK} opacity={g(S.key1) * keep}>
        percent: of the system's own practice score
      </Label>
      <Label x={LEFT_X} y={NOTE_Y[1]} size={22} color={INK} opacity={g(S.key2) * keep}>
        points: on the 0 to 100 scale
      </Label>

      <Label x={LEFT_X} y={HDR_Y + 36} size={22} color={DIM} opacity={g(S.oneRun) * keep}>
        each bar: 1 run per task
      </Label>

      {/* one agent, three runs */}
      {triEls}
      {hair > 0.01 && (
        <rect x={TRI_X[0] - BW / 2 - 8} y={yOf(RUNS[0])} width={(TRI_X[2] - TRI_X[0] + BW + 16) * hair} height={Math.max(1.5, (RUNS[0] - RUNS[2]) * PPP)} fill={INK} opacity={hair * keep} />
      )}
      <Label x={TRI_R} y={290} size={22} weight={700} anchor="end" color={INK} opacity={g(S.triName) * keep}>
        GPT-6.2 Sol, run 3 times
      </Label>
      <Label x={TRI_R} y={290} size={22} weight={700} anchor="end" color={INK} opacity={g(S.bandLbl) * keep}>
        43.35, 43.32, 43.20: 0.15 apart at most
      </Label>
      <Label x={TRI_R} y={258} size={22} anchor="end" color={INK} opacity={g(S.lossLbl) * keep}>
        losses above: 4.0 to 8.8 points
      </Label>

      {/* the limits: a clock ring round the whole chart; one harness each; one pair lifted off whole */}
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
      <Label x={640} y={130} size={26} anchor="middle" color={INK} opacity={g(S.oneLbl) * keep}>
        one harness each
      </Label>
      {lift > 0.001 && keep > 0.01 && (
        <g opacity={keep}>
          <Tag x={lifted[0]} y={lifted[1]} s={liftS} dial={0} link={1} />
          <Label x={640} y={LIFT_Y + 10.5 * LIFT_S + 34} size={24} anchor="middle" color={INK} opacity={clamp(lift * 2 - 1)}>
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
          <Label x={cA[0] + 10} y={cA[1] - 20} size={22} anchor="end" color={AMBER} opacity={chartOp}>
            <tspan fillOpacity={numsU}>0.916 </tspan>practice
          </Label>
          <Label x={cB[0] + 10} y={cB[1] + 36} size={22} anchor="end" color={BLUE} opacity={chartOp}>
            <tspan fillOpacity={numsU}>0.848 </tspan>unseen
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
          <Label x={GHOST_X + 28} y={aE[1] - 8} size={22} weight={700} color={INK} opacity={g(S.eqn) * examOp}>
            0.916 − 0.848 = 0.068
          </Label>
          <Label x={640} y={76} size={32} anchor="middle" color={INK} opacity={g(S.runLbl)}>
            run once, on unseen cases
          </Label>
        </g>
      )}

      {/* the last image: the paper's card (the sentence is in the caption under the stage) */}
      {paper > 0.01 && (
        <g opacity={clamp(paper * 1.5)} transform={`translate(${(1 - paper) * 60},0)`}>
          <rect x={220} y={468} width={840} height={130} rx={12} fill="#131a2a" stroke={DIM} strokeWidth={1.5} />
          <Label x={640} y={500} size={26} weight={700} anchor="middle" color={INK}>
            RSI-Exam 1.0: Benchmarking Recursive
          </Label>
          <Label x={640} y={532} size={26} weight={700} anchor="middle" color={INK}>
            Self-Improvement through Executable Research
          </Label>
          <Label x={640} y={576} size={28} anchor="middle" color={INK}>
            arXiv 2612.12838 · github.com/aiming-lab/RSI-Exam
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
