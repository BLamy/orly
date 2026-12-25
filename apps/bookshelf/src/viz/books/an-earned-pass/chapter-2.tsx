// An Earned Pass, chapter 2: the chart is cut at the moment of decision and its lower half goes dark; the agent
// searches, asks a patient, keeps a ledger, and a pass built on a fact it never got is thrown out.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CHART,
  Chart,
  CREAM,
  DIM,
  Example,
  INK,
  INKBAR,
  Label,
  Motes,
  NIGHT,
  PHRASE_W,
  ADVICE_WORDS,
  LEDGER_KINDS,
  LedgerRow,
  Pool,
  ROSE,
  ROWS,
  RowBars,
  SLIP_H,
  SLIP_W,
  Slip,
  Stamp,
  TEAL,
  Tick,
  clamp,
  lerp,
  rowX0,
  rowX1,
  rowY,
  smooth,
  stag,
  threadAt,
  threadD,
} from './cast';
import type { ChartBox, Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'an-earned-pass-2';

const C: ChartBox = { ...CHART, x: 250 };
const CUT = 9;
const CUT_Y = rowY(C, CUT) - 11;
const RX1 = rowX1(C);
/** rows the agent finds by searching, then by looking up */
const SEARCHED = [1, 3, 6];
const LOOKED = 5;
const KNOWN = [1, 3, 5, 6];
const DARK_ROW = 12;

// right-hand workspace
const QB = { x: 640, y: 92, w: 150, h: 76 };
const RB = { x: 660, y: 196, w: 340, h: 196 };
const PATIENT: Pt = [1100, 300];
const SLIP_A: Pt = [722, 456];
const LEDGER = { x: 640, y: 96, w: 250, rowH: 34, gap: 6 };
const LEDGER_NAMES = ['Question', 'Reply', 'Lookup'];
const SLIP_B: Pt = [765, 424];
const SLIP_C: Pt = [920, 440];
const GAUGES: Pt[] = [
  [790, 220],
  [1060, 220],
];
const KEY: Pt = [760, 210];
const SLIP_D: Pt = [1080, 210];
const STACK: Pt = [1080, 446];
/** the ledger strip again, down the chart's left side, for the search and counting rules (lines 6 and 7) */
const SIDE = { x: 44, y: 150, w: 160, rowH: 32, gap: 8 };
const sideRowY = (i: number) => SIDE.y + i * (SIDE.rowH + SIDE.gap) + SIDE.rowH / 2;
/** the stack of collected pages becomes the strip's last row */
const SIDE_LAST = LEDGER_KINDS.length;
const GRID: Pt = [880, 300];
const EV_W = 108;
const EV_H = 128;
const cardPos = (i: number): Pt => [GRID[0] + ((i % 3) - 1) * 128, GRID[1] + (Math.floor(i / 3) - 0.5) * 150];
/** each made-up patient's three events; true where an event meets the criterion */
const EVENTS: boolean[][] = [
  [false, true, false],
  [false, false, false],
  [true, false, true],
  [false, false, false],
  [false, true, false],
  [true, false, false],
];
const QUALIFYING = EVENTS.filter((e) => e.some(Boolean)).length;
const SLIP_E: Pt = [760, 455];
const STAMP_BIG: Pt = [1050, 220];

type XY = { x: number; y: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const stack = tl.channel('stack', 0);
  const count = tl.channel('count', 0);
  const line = tl.channel('line', 0);
  const lineY = tl.channel('lineY', C.y + 84);
  const cut = tl.channel('cut', 0);
  const dark = tl.channel('dark', 0);
  const dpLbl = tl.channel('dpLbl', 0);
  const glass = tl.channel<XY>('glass', { x: 205, y: 150 });
  const glassOn = tl.channel('glassOn', 0);
  const bump = tl.channel('bump', 0);
  const found = tl.channel('found', 0);
  const looked = tl.channel('looked', 0);
  const qb = tl.channel('qb', 0);
  const patient = tl.channel('patient', 0);
  const rb = tl.channel('rb', 0);
  const pills = tl.channel('pills', 0);
  const knownLbl = tl.channel('knownLbl', 0);
  const doseLbl = tl.channel('doseLbl', 0);
  const slipA = tl.channel('slipA', 0);
  const reach = tl.channel('reach', 0);
  const bend = tl.channel('bend', 0);
  const toLedger = tl.channel('toLedger', 0);
  const ledger = tl.channel('ledger', 0);
  const ledgerOut = tl.channel('ledgerOut', 0);
  const slipPos = tl.channel<XY>('slipPos', { x: SLIP_A[0], y: SLIP_A[1] });
  const ties = tl.channel('ties', 0);
  const gauges = tl.channel('gauges', 0);
  const talk = tl.channel('talk', 0);
  const advice = tl.channel('advice', 0);
  const press = tl.channel('press', 0);
  const snapReach = tl.channel('snapReach', 0);
  const snap = tl.channel('snap', 0);
  const strike = tl.channel('strike', 0);
  const off = tl.channel('off', 0);
  const thrown = tl.channel('thrown', 0);
  const key = tl.channel('key', 0);
  const slipD = tl.channel('slipD', 0);
  const eq = tl.channel('eq', 0);
  const pages = tl.channel('pages', 0);
  const thin = tl.channel('thin', 0);
  const discard = tl.channel('discard', 0);
  const fan = tl.channel('fan', 0);
  const each = tl.channel('each', 0);
  const eachLbl = tl.channel('eachLbl', 0);
  const total = tl.channel('total', 0);
  const slipE = tl.channel('slipE', 0);
  const tiesE = tl.channel('tiesE', 0);
  const stampE = tl.channel('stampE', 0);
  const lift = tl.channel('lift', 0);
  const crack = tl.channel('crack', 0);
  const cheat = tl.channel('cheat', 0);
  const knows = tl.channel('knows', 0);
  const side = tl.channel('side', 0);
  const toRow = tl.channel('toRow', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — 200,000 records behind the chart; a bright line sweeps down to the decision, and the chart is cut there
  tl.tween(stack, 1, { at: voice.on(0, '200,000') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(count, 1, { at: voice.on(0, '200,000') - 0.1, dur: 0.6, ease: ease.enter });
  // the line sweeps down on "finds", stops on "decision point", and holds bright and still through the gloss
  tl.tween(line, 1, { at: voice.on(0, 'finds') - 0.1, dur: 0.5, ease: ease.draw });
  tl.tween(lineY, CUT_Y, { at: voice.on(0, 'finds'), dur: voice.on(0, 'point') - voice.on(0, 'finds'), ease: ease.move });
  tl.tween(cut, 1, { at: voice.on(0, 'cuts') - 0.05, dur: 0.6, ease: ease.enter });

  // 1 — everything after the line goes dark; the agent searches the lit half and can't peek below
  tl.tween(count, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(stack, 0, { at: voice.at(2), dur: 0.8, ease: ease.move });
  tl.tween(dark, 1, { at: voice.on(1, 'goes dark') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(dpLbl, 1, { at: voice.on(0, 'decision point') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(glassOn, 1, { at: voice.on(1, 'agent') - 0.2, dur: 0.5, ease: ease.enter });
  {
    const t0 = voice.on(1, 'search');
    tl.tween(glass, { x: rowX0(C) + 70, y: rowY(C, 1) }, { at: voice.on(1, 'agent') - 0.2, dur: t0 - voice.on(1, 'agent') + 0.3, ease: ease.move });
    tl.tween(glass, { x: rowX0(C) + 190, y: rowY(C, 3) }, { at: t0 + 0.2, dur: 0.45, ease: ease.move });
    tl.tween(glass, { x: rowX0(C) + 110, y: rowY(C, 6) }, { at: t0 + 0.7, dur: 0.45, ease: ease.move });
    tl.tween(found, 1, { at: t0 + 0.05, dur: 1.2, ease: ease.linear });
    const tp = voice.on(1, "can't");
    tl.tween(glass, { x: rowX0(C) + 150, y: CUT_Y - 30 }, { at: tp - 0.1, dur: 0.3, ease: ease.enter });
    tl.tween(bump, 1, { at: tp + 0.2, dur: 0.15, ease: ease.enter });
    tl.tween(bump, 0, { at: tp + 0.4, dur: 0.6, ease: ease.enter });
    tl.tween(glass, { x: rowX0(C) + 170, y: rowY(C, 4) }, { at: tp + 0.2, dur: 0.7, ease: ease.pop });
    tl.tween(glass, { x: rowX0(C) + 140, y: rowY(C, 5) }, { at: tp + 1.0, dur: 1.4, ease: ease.move });
  }

  // 2 — the agent asks, a simulated patient answers only what she knows; the reply stops short
  tl.tween(glassOn, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(qb, 1, { at: voice.on(2, 'asks') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(patient, 1, { at: voice.on(2, 'simulated') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(rb, 1, { at: voice.on(2, 'answers') - 0.1, dur: 1.0, ease: ease.linear });
  // the caption comes up as the dose row stops short at its blank, and holds past the line's last word
  tl.tween(knows, 1, { at: voice.on(2, 'answers') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(knows, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });

  // 3 — repeated use is known, the dose is not; a thread from the advice stops at the gap and looks elsewhere
  tl.tween(pills, 1, { at: voice.on(3, 'again') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(knownLbl, 1, { at: voice.on(3, 'again#2'), dur: 0.5, ease: ease.enter });
  tl.tween(doseLbl, 1, { at: voice.on(3, 'not know') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(slipA, 1, { at: voice.on(3, 'advice') - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(reach, 1, { at: voice.on(3, 'depends'), dur: 1.1, ease: ease.draw });
  tl.tween(bend, 1, { at: voice.on(3, 'somewhere') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(looked, 1, { at: voice.on(3, 'somewhere') + 0.6, dur: 0.5, ease: ease.enter });

  // 4 — every question, reply and lookup is kept in a ledger; the advice is tied to what was found before it
  tl.tween(toLedger, 1, { at: voice.at(4), dur: 0.9, ease: ease.move });
  tl.tween(ledger, 1, { at: voice.on(4, 'question') - 0.05, dur: voice.after(4, 'kept') - voice.on(4, 'question'), ease: ease.linear });
  tl.tween(slipPos, { x: SLIP_B[0], y: SLIP_B[1] }, { at: voice.on(4, 'recommendation') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(ties, 1, { at: voice.on(4, 'found out') - 0.1, dur: 1.1, ease: ease.draw });

  // 5 — talk and advice scored separately; a thread to a dark line snaps; the pass is struck and thrown out
  tl.tween(ties, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(ledgerOut, 1, { at: voice.at(5), dur: 0.7, ease: ease.enter });
  tl.tween(slipPos, { x: SLIP_C[0], y: SLIP_C[1] }, { at: voice.at(5), dur: 1.0, ease: ease.move });
  tl.tween(gauges, 1, { at: voice.on(5, 'scored') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(advice, 1, { at: voice.on(5, 'expected advice'), dur: 0.9, ease: ease.move });
  tl.tween(press, 1, { at: voice.on(5, 'expected advice') + 0.2, dur: 0.35, ease: ease.enter });
  tl.tween(snapReach, 1, { at: voice.on(5, 'using'), dur: 1.0, ease: ease.draw });
  tl.tween(talk, 1, { at: voice.on(5, 'using'), dur: 0.8, ease: ease.move });
  tl.tween(snap, 1, { at: voice.on(5, 'never got') + 0.1, dur: 0.5, ease: ease.enter });
  // on "thrown out": the stamp is struck, the label comes up and the slip slides off, together
  tl.tween(strike, 1, { at: voice.on(5, 'thrown'), dur: 0.35, ease: ease.enter });
  tl.tween(thrown, 1, { at: voice.on(5, 'thrown') + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(off, 1, { at: voice.on(5, 'thrown') + 0.3, dur: 0.9, ease: ease.move });

  // 6 — search tasks: right answer, thin evidence, discarded
  tl.tween(gauges, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(thrown, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(key, 1, { at: voice.on(6, 'answer') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(slipD, 1, { at: voice.on(6, 'answer'), dur: 0.7, ease: ease.move });
  tl.tween(eq, 1, { at: voice.on(6, 'right') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(pages, 1, { at: voice.on(6, 'collected') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(thin, 1, { at: voice.on(6, "doesn't") - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(side, 1, { at: voice.at(6), dur: 1.4, ease: ease.linear });
  tl.tween(discard, 1, { at: voice.on(6, 'discarded') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(toRow, 1, { at: voice.on(6, 'discarded') - 0.05, dur: 1.0, ease: ease.move });

  // 7 — patient by patient, then count
  tl.tween(key, 0, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(eq, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(thin, 0, { at: voice.on(6, 'discarded') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(fan, 1, { at: voice.on(7, 'records') - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(eachLbl, 1, { at: voice.on(7, 'patient') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(each, 1, { at: voice.on(7, 'patient'), dur: voice.after(7, 'criterion') - voice.on(7, 'patient'), ease: ease.linear });
  tl.tween(total, 1, { at: voice.on(7, 'count') - 0.05, dur: 0.8, ease: ease.linear });

  // 8 — a pass that means something; the grader can have gaps, and a model can find them
  tl.tween(fan, 0, { at: voice.at(8), dur: 1.0, ease: ease.move });
  tl.tween(total, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(eachLbl, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(side, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(slipE, 1, { at: voice.on(8, 'pass') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(tiesE, 1, { at: voice.on(8, 'rest') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(stampE, 1, { at: voice.on(8, 'really') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(8, 'grader') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(crack, 1, { at: voice.on(8, 'gaps') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(cheat, 1, { at: voice.on(8, 'find them') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, life, stack, count, line, lineY, cut, dark, dpLbl, glass, glassOn, bump, found, looked, qb, patient, rb, pills,
    knownLbl, doseLbl, slipA, reach, bend, toLedger, ledger, ledgerOut, slipPos, ties, gauges, talk, advice,
    press, snapReach, snap, strike, off, thrown, key, slipD, eq, pages, thin, discard, fan, each, eachLbl, total, slipE,
    tiesE, stampE, lift, crack, cheat, knows, side, toRow,
  };
}
const scene = buildScene();

// ───────────────────────── small parts ─────────────────────────

function Glass({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={36} fill={AMBER} opacity={0.12} />
      <circle cx={x} cy={y} r={30} fill="#ffffff" opacity={0.22} />
      <line x1={x + 22} y1={y + 22} x2={x + 52} y2={y + 52} stroke={NIGHT} strokeWidth={13} strokeLinecap="round" />
      <line x1={x + 22} y1={y + 22} x2={x + 52} y2={y + 52} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <circle cx={x} cy={y} r={30} fill="none" stroke={NIGHT} strokeWidth={8} />
      <circle cx={x} cy={y} r={30} fill="none" stroke={INK} strokeWidth={3.5} />
      <path d={`M${x - 18},${y - 8} A20,20 0 0 1 ${x - 6},${y - 19}`} fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

function Bubble({ x, y, w, h, tail, opacity = 1, fill = '#2a2620', stroke = CREAM, children }: { x: number; y: number; w: number; h: number; tail: Pt; opacity?: number; fill?: string; stroke?: string; children?: ReactNode }) {
  if (opacity <= 0) return null;
  // the tail leaves from the bubble edge nearest the target
  const cx = x + w / 2;
  const cy = y + h / 2;
  const left = tail[0] < x;
  const right = tail[0] > x + w;
  const bx = left ? x + 4 : right ? x + w - 4 : cx;
  const by = left || right ? cy : tail[1] > y + h ? y + h - 4 : y + 4;
  const off = left || right ? [0, 14] : [14, 0];
  return (
    <g opacity={clamp(opacity)}>
      <path d={`M${bx - off[0]},${by - off[1]} L${tail[0]},${tail[1]} L${bx + off[0]},${by + off[1]} Z`} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
      <rect x={x} y={y} width={w} height={h} rx={18} fill={fill} stroke={stroke} strokeWidth={2} />
      <rect x={bx - off[0] - 2 + (left ? 2 : right ? -2 : 0)} y={by - off[1] - (left || right ? 0 : 2)} width={off[0] * 2 + 4 || 6} height={off[1] * 2 + 4 || 6} fill={fill} />
      {children}
    </g>
  );
}

function Pill({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(-30)`} opacity={opacity}>
      <rect x={-17} y={-8} width={34} height={16} rx={8} fill={INK} />
      <rect x={0} y={-8} width={17} height={16} rx={0} fill={AMBER} opacity={0} />
      <path d="M0,-8 L9,-8 A8,8 0 0 1 9,8 L0,8 Z" fill="#9a927f" />
    </g>
  );
}

function Patient({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${ID}-pt`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#e9e3d3" />
          <stop offset="1" stopColor="#9d957f" />
        </linearGradient>
      </defs>
      <circle cx={x} cy={y - 58} r={38} fill={`url(#${ID}-pt)`} />
      <path d={`M${x - 74},${y + 70} Q${x - 74},${y - 10} ${x},${y - 10} Q${x + 74},${y - 10} ${x + 74},${y + 70} Z`} fill={`url(#${ID}-pt)`} />
    </g>
  );
}

const ledgerRowY = (i: number) => LEDGER.y + i * (LEDGER.rowH + LEDGER.gap) + LEDGER.rowH / 2;

function Gauge({ x, y, v, name, color, opacity }: { x: number; y: number; v: number; name: string; color: string; opacity: number }) {
  if (opacity <= 0) return null;
  const r = 78;
  // the needle stays on the arc: 0 at its left end, full at its right
  const a = Math.PI + clamp(v) * Math.PI;
  const arc = (u: number) => {
    const e = Math.PI + u * Math.PI;
    return `M${x - r},${y} A${r},${r} 0 0 1 ${x + Math.cos(e) * r},${y + Math.sin(e) * r}`;
  };
  return (
    <g opacity={opacity}>
      <path d={arc(0.999)} fill="none" stroke={DIM} strokeWidth={12} opacity={0.3} strokeLinecap="round" />
      {v > 0.01 && <path d={arc(v)} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round" />}
      <line x1={x} y1={y} x2={x + Math.cos(a) * r} y2={y + Math.sin(a) * r} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} r={5} fill={INK} />
      <circle cx={x} cy={y} r={7} fill={INK} />
      <Label x={x - r - 14} y={y + 8} text="0" anchor="end" size={22} weight={500} color={DIM} />
      <Label x={x + r + 14} y={y + 8} text="full" size={22} weight={500} color={DIM} />
      <Label x={x} y={y + 46} text={name} anchor="middle" size={30} />
    </g>
  );
}

/** A made-up patient's card: a head mark, then three events. Scanning lights each event row in turn; an event that
 *  meets the criterion stays amber and gets a teal check beside it. */
function EventCard({ x, y, opacity, events, scan }: { x: number; y: number; opacity: number; events: boolean[]; scan: number }) {
  if (opacity <= 0) return null;
  const x0 = x - EV_W / 2;
  const y0 = y - EV_H / 2;
  const scanning = scan > 0 && scan < 1;
  return (
    <g opacity={clamp(opacity)}>
      <rect x={x0 + 4} y={y0 + 6} width={EV_W} height={EV_H} rx={8} fill="#000" opacity={0.3} />
      <rect x={x0} y={y0} width={EV_W} height={EV_H} rx={8} fill="#e4dcc6" stroke={scanning ? INK : '#8c846f'} strokeWidth={scanning ? 3 : 1.2} />
      <circle cx={x0 + 22} cy={y0 + 22} r={9} fill="#8c846f" />
      <path d={`M${x0 + 8},${y0 + 44} Q${x0 + 8},${y0 + 32} ${x0 + 22},${y0 + 32} Q${x0 + 36},${y0 + 32} ${x0 + 36},${y0 + 44} Z`} fill="#8c846f" />
      <rect x={x0 + 46} y={y0 + 16} width={46} height={7} rx={3.5} fill={INKBAR} opacity={0.7} />
      <rect x={x0 + 46} y={y0 + 30} width={30} height={6} rx={3} fill={INKBAR} opacity={0.45} />
      {events.map((meets, r) => {
        const ry = y0 + 66 + r * 22;
        const seen = clamp(scan * 3.4 - r * 1.0 - 0.2);
        const lit = meets ? seen : 0;
        return (
          <g key={r}>
            {lit > 0 && <rect x={x0 + 6} y={ry - 8} width={EV_W - 40} height={16} rx={8} fill={AMBER} opacity={0.55 * lit} />}
            <rect x={x0 + 12} y={ry - 3.5} width={EV_W - 54} height={7} rx={3.5} fill={lit > 0.5 ? '#5a3a10' : INKBAR} opacity={0.75} />
            {meets && <Tick x={x0 + EV_W - 17} y={ry} r={10} opacity={clamp(seen * 2 - 0.6)} color={TEAL} />}
          </g>
        );
      })}
    </g>
  );
}

// ───────────────────────── render ─────────────────────────

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const bob = Math.sin(t * 0.35) * 3;
  const cut = s.get(scene.cut);
  const dark = s.get(scene.dark);
  const found = s.get(scene.found);
  const looked = s.get(scene.looked);
  const pages = s.get(scene.pages);
  const side = s.get(scene.side);
  const toRow = s.get(scene.toRow);
  const glass = s.get(scene.glass);
  const bump = s.get(scene.bump);

  const lit: number[] = Array.from({ length: ROWS }, (_, i) => {
    const k = SEARCHED.indexOf(i);
    if (k >= 0) return stag(found, k, 3, 0.45);
    if (i === LOOKED) return looked;
    return 0;
  });

  const split = 12 * smooth(cut);
  const chartProps = { id: ID, c: C, lit, cutRow: CUT, dark, sheen: t / 16 };
  const stack = s.get(scene.stack);

  // slip
  const sp = s.get(scene.slipPos);
  const off = s.get(scene.off);
  const slipX = sp.x + off * 520;
  const slipY = sp.y - off * 60;
  const slipA = s.get(scene.slipA);
  const slipOp = slipA * (1 - off);
  const slipXa = lerp(SLIP_A[0] + 200, slipX, smooth(slipA));
  const slipTop: Pt = [slipXa - SLIP_W / 2 + 20, slipY - SLIP_H / 2];

  // reply bubble geometry
  const toL = s.get(scene.toLedger);
  const ledgerOut = s.get(scene.ledgerOut);
  const doseBox = { x: RB.x + 120, y: RB.y + 116, w: 190, h: 44 };
  const doseEdge: Pt = [doseBox.x + doseBox.w / 2 - 40, doseBox.y + doseBox.h + 4];
  const reach = s.get(scene.reach);
  const bend = s.get(scene.bend);
  const reachEnd = threadAt(slipTop, doseEdge, -20, 1);

  const ledger = s.get(scene.ledger);
  const ties = s.get(scene.ties);

  const snapReach = s.get(scene.snapReach);
  const snap = s.get(scene.snap);
  const darkRowEnd: Pt = [RX1 + 8, rowY(C, DARK_ROW)];

  const slipD = s.get(scene.slipD);
  const discard = s.get(scene.discard);
  const fan = s.get(scene.fan);
  const each = s.get(scene.each);
  const total = s.get(scene.total);

  const slipE = s.get(scene.slipE);
  const stampE = s.get(scene.stampE);
  const lift = s.get(scene.lift);
  const crack = s.get(scene.crack);
  const restE: Pt = [SLIP_E[0] + SLIP_W / 2 - 52, SLIP_E[1]];
  const stE: Pt = [lerp(restE[0], STAMP_BIG[0], smooth(lift)), lerp(restE[1], STAMP_BIG[1], smooth(lift))];

  return (
    <g>
      <Pool id={ID} cx={560} cy={520} rx={640} ry={140} opacity={0.07} />
      <Motes t={t} />

      <g transform={`translate(0,${bob})`}>
        {/* the chart, cut in two at the decision point */}
        <defs>
          <clipPath id={`${ID}-top`}>
            <rect x={0} y={0} width={1280} height={CUT_Y} />
          </clipPath>
          <clipPath id={`${ID}-bot`}>
            <rect x={0} y={CUT_Y} width={1280} height={720} />
          </clipPath>
        </defs>
        {/* the 200,000 records stacked behind; only the front chart is cut */}
        {stack > 0 &&
          [5, 4, 3, 2, 1].map((k) => (
            <rect key={k} x={C.x + k * 9 * stack} y={C.y - k * 7 * stack} width={C.w} height={C.h} rx={6} fill={k % 2 ? '#cfc7b1' : '#bfb7a1'} stroke="#8c846f" strokeWidth={1} opacity={stack * (1 - k * 0.12)} />
          ))}
        {cut > 0 ? (
          <>
            <g clipPath={`url(#${ID}-top)`}>
              <Chart {...chartProps} id={`${ID}-a`} />
            </g>
            <g clipPath={`url(#${ID}-bot)`} transform={`translate(0,${split})`}>
              <Chart {...chartProps} id={`${ID}-b`} />
            </g>
          </>
        ) : (
          <Chart {...chartProps} />
        )}
        {/* the bright line */}
        {s.get(scene.line) > 0 && (
          <g>
            <line x1={C.x - 34} x2={lerp(C.x - 34, C.x + C.w + 34, s.get(scene.line))} y1={s.get(scene.lineY) + split / 2} y2={s.get(scene.lineY) + split / 2} stroke="#fff6d8" strokeWidth={10 + 8 * bump} opacity={0.18 + 0.3 * bump} strokeLinecap="round" />
            <line x1={C.x - 34} x2={lerp(C.x - 34, C.x + C.w + 34, s.get(scene.line))} y1={s.get(scene.lineY) + split / 2} y2={s.get(scene.lineY) + split / 2} stroke="#fff6d8" strokeWidth={3 + 2 * bump} strokeLinecap="round" />
          </g>
        )}
        <Label x={C.x + C.w + 50} y={CUT_Y + 12} text="Decision point" size={30} opacity={s.get(scene.dpLbl) * (1 - s.get(scene.qb))} />

        {/* the agent's search glass */}
        <Glass x={glass.x} y={glass.y} opacity={s.get(scene.glassOn)} />
        <Label x={60} y={glass.y + 10} text="Agent" size={30} opacity={s.get(scene.glassOn)} />

        {/* threads from the slip to the rows of the ledger */}
        {ties > 0 &&
          LEDGER_KINDS.map((_, i) => {
            const b: Pt = [LEDGER.x + LEDGER.w + 6, ledgerRowY(i)];
            const a: Pt = [sp.x + SLIP_W / 2 - 30 - i * 14, sp.y - SLIP_H / 2];
            const u = stag(ties, i, 6, 0.5);
            return u > 0 ? <path key={i} d={threadD(a, b, -(26 + i * 9), u)} fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.8} /> : null;
          })}
      </g>

      {/* 200,000 records */}
      <g opacity={s.get(scene.count)}>
        <Label x={C.x + C.w + 80} y={210} text="200,000" size={84} weight={700} />
        <Label x={C.x + C.w + 84} y={256} text="records" size={32} color={DIM} weight={500} />
      </g>

      {/* the question bubble */}
      <Bubble x={QB.x} y={QB.y - 10 * (1 - s.get(scene.qb))} w={QB.w} h={QB.h} tail={[C.x + C.w + 4, 190]} opacity={s.get(scene.qb) * (1 - toL)}>
        <text x={QB.x + QB.w / 2} y={QB.y + 54} textAnchor="middle" fontSize={50} fontWeight={800} fill={INK}>
          ?
        </text>
      </Bubble>
      <Label x={QB.x + QB.w + 20} y={QB.y + 48} text="Agent asks" size={30} opacity={s.get(scene.qb) * (1 - toL)} />

      {/* the simulated patient and her reply */}
      <Patient x={PATIENT[0]} y={PATIENT[1]} opacity={s.get(scene.patient) * (1 - toL)} />
      <Label x={PATIENT[0]} y={PATIENT[1] + 108} text="Simulated" size={28} anchor="middle" opacity={s.get(scene.patient) * (1 - toL)} />
      <Label x={PATIENT[0]} y={PATIENT[1] + 140} text="patient" size={28} anchor="middle" opacity={s.get(scene.patient) * (1 - toL)} />
      {s.get(scene.rb) > 0 && toL < 1 && (
        <Bubble x={RB.x} y={RB.y} w={RB.w} h={RB.h} tail={[PATIENT[0] - 70, PATIENT[1] - 40]} opacity={clamp(s.get(scene.rb) * 4) * (1 - toL)}>
          {/* row 1: she took it again and again */}
          <RowBars x0={RB.x + 28} x1={RB.x + 128} y={RB.y + 44} words={[0, 0.45, 0.55, 0.45]} fill={CREAM} opacity={clamp(s.get(scene.rb) * 3)} h={9} />
          {[0, 1, 2, 3, 4].map((k) => (
            <Pill key={k} x={RB.x + 160 + k * 36} y={RB.y + 44} opacity={stag(s.get(scene.pills), k, 5, 0.5)} />
          ))}
          <Label x={RB.x + 28} y={RB.y + 86} text="Repeated use: known" size={26} weight={500} opacity={s.get(scene.knownLbl)} />
          {/* row 2: the dose — the words stop short at a blank */}
          <RowBars x0={RB.x + 28} x1={RB.x + 100} y={doseBox.y + doseBox.h / 2} words={[0, 1]} fill={CREAM} opacity={clamp(s.get(scene.rb) * 2 - 0.8) * (1 - s.get(scene.doseLbl))} h={9} />
          <Label x={RB.x + 28} y={doseBox.y + doseBox.h / 2 + 9} text="Dose:" size={26} weight={500} opacity={s.get(scene.doseLbl)} />
          <rect x={doseBox.x} y={doseBox.y} width={doseBox.w} height={doseBox.h} rx={8} fill={NIGHT} stroke={s.get(scene.doseLbl) > 0.5 ? INK : DIM} strokeWidth={1.8} strokeDasharray="6 5" opacity={clamp(s.get(scene.rb) * 2 - 1)} />
          <Label x={doseBox.x + doseBox.w / 2} y={doseBox.y + doseBox.h / 2 + 9} text="unknown" size={26} weight={600} color={INK} anchor="middle" opacity={s.get(scene.doseLbl)} />
        </Bubble>
      )}
      <Label x={1240} y={PATIENT[1] + 186} text="Replies: what the simulated patient knows" size={24} weight={500} anchor="end" color={INK} opacity={s.get(scene.knows) * (1 - toL)} />
      {s.get(scene.rb) > 0 && <Example x={RB.x + RB.w} y={RB.y - 14} anchor="end" opacity={clamp(s.get(scene.rb) * 3) * (1 - toL)} />}

      {/* the advice reaches for the dose, stops at the gap, and looks it up in the record instead */}
      {reach > 0 && toL < 1 && (
        <g opacity={1 - toL}>
          <path d={threadD(slipTop, doseEdge, -20, reach)} fill="none" stroke="#fff" strokeWidth={2} strokeDasharray={bend > 0 ? '5 5' : undefined} opacity={0.9 - 0.5 * bend} />
          {reach >= 1 && <circle cx={reachEnd[0]} cy={reachEnd[1]} r={5} fill={NIGHT} stroke="#fff" strokeWidth={2} opacity={1 - 0.5 * bend} />}
          {bend > 0 && <path d={threadD(slipTop, [RX1 + 8, rowY(C, LOOKED)], 30, bend)} fill="none" stroke="#fff" strokeWidth={2} />}
          {bend >= 1 && <circle cx={RX1 + 8} cy={rowY(C, LOOKED)} r={5} fill={AMBER} />}
        </g>
      )}

      {/* the ledger: every question, reply and lookup */}
      {ledger > 0 && ledgerOut < 1 && (
        <g opacity={1 - ledgerOut}>
          <Label x={LEDGER.x} y={LEDGER.y - 22} text="Evidence at the time" size={30} opacity={clamp(ledger * 3)} />
          {LEDGER_KINDS.map((_, i) => {
            const u = stag(ledger, i, 6, 0.5);
            return <LedgerRow key={i} i={i} x={LEDGER.x} y={ledgerRowY(i)} w={LEDGER.w} h={LEDGER.rowH} opacity={u} slide={(1 - u) * 30} name={LEDGER_NAMES[i]} />;
          })}
        </g>
      )}

      {/* talk and advice, scored separately */}
      <Gauge x={GAUGES[0][0]} y={GAUGES[0][1]} v={0.18 * s.get(scene.talk)} name="Dialogue score" color={ROSE} opacity={s.get(scene.gauges)} />
      <Gauge x={GAUGES[1][0]} y={GAUGES[1][1]} v={s.get(scene.advice)} name="Decision score" color={INK} opacity={s.get(scene.gauges)} />

      {/* a thread to a line it never got, and it snaps */}
      {snapReach > 0 && off < 1 && (
        <g>
          {snap < 1 ? (
            <path d={threadD(slipTop, darkRowEnd, -30, snapReach)} fill="none" stroke="#fff" strokeWidth={2} opacity={0.85 * (1 - snap)} />
          ) : null}
          {snap > 0 && (
            <g opacity={1 - off}>
              <path d={threadD(slipTop, threadAt(slipTop, darkRowEnd, -30, 0.5 - 0.15 * snap), -12, 1)} fill="none" stroke="#fff" strokeWidth={2} opacity={0.8} />
              <path d={threadD(darkRowEnd, threadAt(slipTop, darkRowEnd, -30, 0.5 + 0.15 * snap), 12, 1)} fill="none" stroke="#fff" strokeWidth={2} opacity={0.8} />
            </g>
          )}
        </g>
      )}

      {/* the slip of chapters 3–5 */}
      {slipA > 0 && slipD <= 0 && (
        <g>
          <Slip cx={slipXa} cy={slipY} opacity={slipOp} rot={off * 12} />
          <Label x={slipXa - SLIP_W / 2} y={slipY + SLIP_H / 2 + 36} text="The program's answer" size={30} opacity={slipOp * (1 - toL)} />
          <Stamp
            cx={slipXa + SLIP_W / 2 - 52}
            cy={slipY - 80 * (1 - s.get(scene.press))}
            scale={lerp(1.25, 0.92, s.get(scene.press))}
            opacity={s.get(scene.press) * (1 - off)}
            strike={s.get(scene.strike)}
            rot={-12 + off * 12}
          />
        </g>
      )}
      <Label x={SLIP_C[0]} y={SLIP_C[1] - 70} text="Thrown out" size={32} color={ROSE} anchor="middle" opacity={s.get(scene.thrown)} />

      {/* right answer, thin evidence */}
      {s.get(scene.key) > 0 && (
        <g opacity={s.get(scene.key)}>
          <rect x={KEY[0] - SLIP_W / 2} y={KEY[1] - SLIP_H / 2} width={SLIP_W} height={SLIP_H} rx={6} fill="#d9d1bb" />
          {ADVICE_WORDS.map((wd, k) => (
            <RowBars key={k} x0={KEY[0] - SLIP_W / 2 + 24} x1={KEY[0] - SLIP_W / 2 + 24 + PHRASE_W} y={KEY[1] - SLIP_H / 2 + 32 + k * 20} words={wd} fill="#3a352c" h={9} opacity={0.85} />
          ))}
          <Label x={KEY[0] - SLIP_W / 2} y={KEY[1] - 62} text="Answer key" size={30} />
        </g>
      )}
      {slipD > 0 && (
        <g>
          <Slip cx={lerp(SLIP_D[0] + 200, SLIP_D[0], smooth(slipD))} cy={SLIP_D[1] + discard * 40} opacity={clamp(slipD * 2) * (1 - discard)} rot={discard * 8} />
          <Label x={SLIP_D[0] - SLIP_W / 2} y={SLIP_D[1] - 62} text="The program's answer" size={30} opacity={clamp(slipD * 2) * (1 - discard)} />
        </g>
      )}
      {s.get(scene.eq) > 0 && (
        <g opacity={s.get(scene.eq) * (1 - discard)} transform={`translate(${(KEY[0] + SLIP_D[0]) / 2},${KEY[1]})`}>
          <rect x={-16} y={-11} width={32} height={6} rx={3} fill={INK} />
          <rect x={-16} y={5} width={32} height={6} rx={3} fill={INK} />
        </g>
      )}
      {/* the ledger strip, back down the chart's left side: the same rule, evidence up to the cut */}
      {side > 0 && (
        <g>
          <Label x={SIDE.x} y={SIDE.y - 52} text="Evidence" size={28} opacity={clamp(side * 3)} />
          <Label x={SIDE.x} y={SIDE.y - 20} text="at the time" size={28} opacity={clamp(side * 3)} />
          {LEDGER_KINDS.map((_, i) => {
            const u = stag(side, i, 6, 0.5);
            return <LedgerRow key={i} i={i} x={SIDE.x} y={sideRowY(i)} w={SIDE.w} h={SIDE.rowH} opacity={u * side} slide={(1 - u) * -24} />;
          })}
          {/* the slot the collected pages land in */}
          {toRow > 0 && (
            <rect x={SIDE.x} y={sideRowY(SIDE_LAST) - SIDE.rowH / 2} width={SIDE.w} height={SIDE.rowH} rx={8} fill="#2a2620" stroke={CREAM} strokeOpacity={0.4} strokeWidth={1.2} opacity={clamp(toRow * 2) * side} />
          )}
        </g>
      )}
      {pages > 0 &&
        KNOWN.map((r, k) => {
          const u = smooth(stag(pages, k, KNOWN.length, 0.5));
          const v = smooth(stag(toRow, k, KNOWN.length, 0.7));
          const from: Pt = [(rowX0(C) + RX1) / 2, rowY(C, r)];
          const to: Pt = [STACK[0], STACK[1] - k * 7];
          const row: Pt = [SIDE.x + SIDE.w / 2, sideRowY(SIDE_LAST) + 8 - k * 5];
          // into the strip: a low arc over the chart's foot, shrinking to fit the row
          const x = v > 0 ? lerp(to[0], row[0], v) : lerp(from[0], to[0], u);
          const y = v > 0 ? lerp(to[1], row[1], v) - Math.sin(v * Math.PI) * 60 : lerp(from[1], to[1], u);
          const w = v > 0 ? lerp(200, SIDE.w - 36, v) : lerp(RX1 - rowX0(C), 200, u);
          return (
            <g key={r} opacity={clamp(u * 3) * (v > 0 ? side : 1)}>
              <rect x={x - w / 2} y={y - 4} width={w} height={8} rx={3} fill={u > 0.6 ? CREAM : AMBER} stroke={INKBAR} strokeWidth={0.8} />
            </g>
          );
        })}
      {s.get(scene.thin) > 0 && (
        <g opacity={s.get(scene.thin)}>
          <line x1={STACK[0]} x2={STACK[0]} y1={STACK[1] - 34} y2={SLIP_D[1] + SLIP_H / 2 + 16} stroke={INK} strokeWidth={2.5} strokeDasharray="6 7" />
          <circle cx={STACK[0]} cy={STACK[1] - 34} r={4} fill={INK} />
          <circle cx={STACK[0]} cy={SLIP_D[1] + SLIP_H / 2 + 16} r={4} fill={INK} />
          <Label x={STACK[0] - 24} y={(STACK[1] + SLIP_D[1]) / 2 + 22} text="Thin evidence" size={30} color={INK} anchor="end" />
        </g>
      )}

      {/* patient by patient: the events in each card that meet the criterion get a check; only then the total */}
      {fan > 0 &&
        EVENTS.map((ev, i) => {
          const [tx, ty] = cardPos(i);
          const u = smooth(stag(fan, i, EVENTS.length, 0.4));
          const ox = C.x + C.w;
          const oy = rowY(C, 4);
          const e = stag(each, i, EVENTS.length, 0.55);
          return <EventCard key={i} x={lerp(ox, tx, u)} y={lerp(oy, ty, u)} opacity={clamp(u * 2)} events={ev} scan={e} />;
        })}
      <Label x={GRID[0]} y={GRID[1] - 170} text="Check each patient," size={30} anchor="middle" opacity={s.get(scene.eachLbl) * fan} />
      {total > 0 && (
        <g opacity={clamp(total * 4) * fan}>
          <Label x={GRID[0] + 290} y={GRID[1] + 36} text={String(Math.max(1, Math.ceil(total * QUALIFYING)))} size={110} weight={700} anchor="middle" />
          <Label x={GRID[0] + 290} y={GRID[1] + 82} text="then count" size={30} anchor="middle" color={DIM} weight={500} />
        </g>
      )}
      {fan > 0.5 && <Example x={GRID[0] + 128 + EV_W / 2} y={GRID[1] + 75 + EV_H / 2 + 34} anchor="end" opacity={fan} />}

      {/* the finished chart: lit lines tied to the slip, the stamp; then the stamp is a program, and cracks */}
      {slipE > 0 && (
        <g>
          {s.get(scene.tiesE) > 0 &&
            KNOWN.map((r, k) => {
              const a: Pt = [SLIP_E[0] - SLIP_W / 2 + 14, SLIP_E[1] - SLIP_H / 2 + 6];
              const b: Pt = [RX1 + 8, rowY(C, r)];
              const u = stag(s.get(scene.tiesE), k, 4, 0.5);
              return (
                <g key={r}>
                  <path d={threadD(a, b, 14 + k * 6, u)} fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.85} />
                  {u >= 1 && <circle cx={b[0]} cy={b[1]} r={4.5} fill={AMBER} />}
                </g>
              );
            })}
          <Slip cx={lerp(SLIP_E[0] + 300, SLIP_E[0], smooth(slipE))} cy={SLIP_E[1]} opacity={clamp(slipE * 2)} />
          <Stamp
            cx={stE[0]}
            cy={stE[1] - 80 * (1 - stampE)}
            scale={lerp(lerp(1.25, 0.92, stampE), 2.1, smooth(lift))}
            opacity={stampE}
            ring={1}
            turn={t * 6}
            crack={crack}
          />
          <Label x={STAMP_BIG[0] - 180} y={STAMP_BIG[1] + 10} text="Grader" size={32} anchor="end" opacity={smooth(lift)} />
          <Label x={STAMP_BIG[0]} y={STAMP_BIG[1] + 172} text="A model can find the gaps" size={30} anchor="middle" color={INK} opacity={s.get(scene.cheat)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
