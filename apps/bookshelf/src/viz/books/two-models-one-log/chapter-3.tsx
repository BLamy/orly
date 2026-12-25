// Two Models, One Log, chapter 3: the log lies flat as a scroll; two glass panes above it show what each model is
// allowed to read — the wide blue one full of work, the narrow amber one with only requests, answers and a summary.
// A key at the top names the parts of a block (cap = request + answer, band = tool calls) and the two colours.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  BLUE,
  BLUE_HI,
  CREAM,
  CastDefs,
  Chips,
  Cube,
  Example,
  Gate,
  Grid,
  INK,
  Label,
  PANE,
  ROSE,
  Tower,
  clamp,
  lerp,
  mix,
  pos,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'two-models-one-log-3';

// ── layout ──
const N = 9;
const X0 = 176;
const BW = 92;
const GAP = 10;
const slot = (i: number) => X0 + i * (BW + GAP);
const slotEnd = (i: number) => slot(i) + BW;
type Who = 'B' | 'A';
const WHO: Who[] = ['B', 'A', 'B', 'B', 'A', 'B', 'B', 'A', 'B'];
const BH = [76, 24, 64, 70, 22, 58, 80, 28, 66];
const SALES = 6;
/** the cloud-made blocks under the amber pane when the cloud finishes the report: their caps go up, their bands come back */
const RISERS = [3, 5, SALES];
const tintOf = (w: Who) => (w === 'B' ? BLUE : AMBER);

const LOG = { y: 382, h: 108 };
const BLUE_ROW = { y: 94, h: 118 };
const AMB_ROW = { y: 240, h: 98 };
const CAP = 16;
const TOWER = { x: 1166, top: 58, h: 168, w: 70 };
const CUBE = { x: 96, y: 290, s: 54 };

// the amber pane's edges over time (in x)
const A_L1 = slot(3) - 8;
const A_R1 = slotEnd(5) + 8;
const A_R2 = slotEnd(6) + 8;
const A_L3 = slot(5) - 44;
const A_R3 = slotEnd(8) + 8;
const B_L = slot(0) - 10;
// the two tool-call formats, right of the amber pane, one above the other with a clear gap: the laptop's card has a
// big square tab on its lower edge; the cloud's card has a round slot in its upper edge, too narrow for the tab
const FMT = { w: 264, h: 40, lapX: 898, lapY: 236, cloudX: 896, cloudY: 330, tab: 40, tabOff: 40, slotR: 17 };
const FMT_C = FMT.lapX + FMT.tabOff + FMT.tab / 2; // the tab's centre, right over the slot
// how far the laptop's card can drop before the tab's corners catch the rim of the round slot
// (the tab is wider than the slot, so it comes to rest on the card's edge, straddling the slot)
const JAM_DROP = FMT.cloudY - (FMT.lapY + FMT.h + FMT.tab) + Math.sqrt(Math.max(0, FMT.slotR ** 2 - (FMT.tab / 2) ** 2));
// the bookmarks: the cloud model has read up to the report (entry 6); the laptop has since written entry 7
const FLAG_BLUE = SALES;
const FLAG_AMBER = 7;
// the before-and-after pair of line 2: the report block lifted out large in the middle (what the cloud model had), and a
// narrow amber pane on its left (what the laptop gets)
const BIG = { x: 450, y: 150, w: 380, cap: 30, band: 214 };
const ROWS = ['opened the sales files', 'applied the filter rules', 'recorded the missing order'];
const NP = { x: 180, y: 150, w: 200, h: 256 };
const NP_CAP = { x: NP.x + 16, y: NP.y + 30, w: NP.w - 32, h: 22 };
const npRowY = (k: number) => NP_CAP.y + NP_CAP.h + 36 + k * 52;
const bigRowY = (k: number) => BIG.y + BIG.cap + 4 + (BIG.band * (k + 0.5)) / 3;
// line 9: the router gate ghost and the small block icon share the glow inside the amber pane
const GATE_X = A_L3 + 78;
const ICON_X = A_L3 + 190;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 628, y: 430, k: 1.2 }, cameraInterp);
  const life = tl.channel('life', 0);
  const unroll = tl.channel('unroll', 0);
  const stamp = tl.channel('stamp', 0);
  const capGlow = tl.channel('capGlow', 0);
  const bandGlow = tl.channel('bandGlow', 0);
  const logLbl = tl.channel('logLbl', 0);
  const panes = tl.channel('panes', 0);
  const wcPulse = tl.channel('wcPulse', 0);
  const wcLbl = tl.channel('wcLbl', 0);
  const blueSales = tl.channel('blueSales', 0);
  const aL = tl.channel('aL', A_L1);
  const aR = tl.channel('aR', A_R1);
  const bR = tl.channel('bR', slotEnd(5) + 8);
  const rise = tl.channel('rise', 0);
  const drop = tl.channel('drop', 0);
  const onlyLbl = tl.channel('onlyLbl', 0);
  const formats = tl.channel('formats', 0);
  const jam = tl.channel('jam', 0);
  const fmtLbl = tl.channel('fmtLbl', 0);
  const key = tl.channel('key', 0);
  const reportLbl = tl.channel('reportLbl', 0);
  const ownLbl = tl.channel('ownLbl', 0);
  const byDefault = tl.channel('byDefault', 0);
  const router = tl.channel('router', 0);
  const unres = tl.channel('unres', 0);
  const keepGlow = tl.channel('keepGlow', 0);
  const open = tl.channel('open', 0);
  const keptLbl = tl.channel('keptLbl', 0);
  const flags = tl.channel('flags', 0);
  const pre7 = tl.channel('pre7', 0);
  const newGlow = tl.channel('newGlow', 0);
  const fresh = tl.channel('fresh', 0);
  const flicker = tl.channel('flicker', 0);
  const redraw = tl.channel('redraw', 1);
  const bmLbl = tl.channel('bmLbl', 0);
  const hand = tl.channel('hand', 0);
  const handLift = tl.channel('handLift', 0);
  const edges = tl.channel('edges', 0);
  const cwLbl = tl.channel('cwLbl', 0);
  const fold = tl.channel('fold', 0);
  const verb = tl.channel('verb', 0);
  const sumLbl = tl.channel('sumLbl', 0);
  const trace = tl.channel('trace', 0);
  const capsOnly = tl.channel('capsOnly', 0);
  const gap = tl.channel('gap', 0);
  const lessLbl = tl.channel('lessLbl', 0);
  const big = tl.channel('big', 0);
  const dim = tl.channel('dim', 0);
  const np = tl.channel('np', 0);
  const npHome = tl.channel('npHome', 0);
  const copy = tl.channel('copy', 0);
  const out = tl.channel('out', 0);
  const pairLbl = tl.channel('pairLbl', 0);
  const rowsU = tl.channel('rowsU', 0);
  const emptyLbl = tl.channel('emptyLbl', 0);
  const chip = tl.channel('chip', 0);
  const costLbl = tl.channel('costLbl', 0);
  const reading = tl.channel('reading', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — every finished turn goes into one shared log
  tl.tween(unroll, 1, { at: 0, dur: 1.8, ease: ease.move });
  tl.tween(stamp, 1, { at: voice.on(0, 'shared') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(logLbl, 1, { at: voice.on(0, 'shared'), dur: 0.5, ease: ease.enter });
  tl.tween(key, 1, { at: voice.on(0, 'shared'), dur: 0.6, ease: ease.enter });
  tl.tween(reportLbl, 1, { at: voice.on(0, 'shared') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(capGlow, 1, { at: voice.on(0, 'your request'), dur: 0.4, ease: ease.enter });
  tl.tween(capGlow, 0, { at: voice.on(0, 'each tool'), dur: 0.4, ease: ease.enter });
  tl.tween(bandGlow, 1, { at: voice.on(0, 'each tool'), dur: 0.4, ease: ease.enter });
  tl.tween(bandGlow, 0, { at: voice.on(0, 'final'), dur: 0.4, ease: ease.enter });
  tl.tween(capGlow, 1, { at: voice.on(0, 'final'), dur: 0.4, ease: ease.enter });
  tl.tween(capGlow, 0, { at: voice.end(0) + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(logLbl, 0, { at: voice.end(0) + 0.4, dur: 0.5, ease: ease.enter });

  // 1 — each model reads through its own pane
  tl.tween(cam, CAMERA_HOME, { at: voice.on(1, 'Neither'), dur: 1.4, ease: ease.move });
  tl.tween(panes, 1, { at: voice.on(1, 'Neither'), dur: 1.4, ease: ease.move });
  tl.tween(wcPulse, 1, { at: voice.on(1, 'working'), dur: 1.2, ease: ease.linear });
  tl.tween(wcLbl, 1, { at: voice.on(1, 'working'), dur: 0.5, ease: ease.enter });
  tl.tween(wcLbl, 0, { at: voice.end(1) + 0.4, dur: 0.5, ease: ease.enter });

  // 2 — the cloud finished the report: the block lifts out of the log and turns large in the middle, the log behind
  // dims; a narrow amber pane on its left gets only the cap; the three rows stay with the big block
  tl.tween(blueSales, 1, { at: voice.on(2, 'finished'), dur: 0.7, ease: ease.enter });
  tl.tween(bR, slotEnd(6) + 8, { at: voice.on(2, 'finished'), dur: 0.8, ease: ease.move });
  tl.tween(big, 1, { at: voice.on(2, 'finished'), dur: 1.3, ease: ease.move });
  tl.tween(dim, 1, { at: voice.on(2, 'finished'), dur: 1.0, ease: ease.move });
  tl.tween(rowsU, 1, { at: voice.on(2, 'sales'), dur: 1.2, ease: ease.linear });
  tl.tween(np, 1, { at: voice.on(2, 'laptop'), dur: 0.7, ease: ease.enter });
  tl.tween(pairLbl, 1, { at: voice.on(2, 'laptop'), dur: 0.5, ease: ease.enter });
  tl.tween(copy, 1, { at: voice.on(2, 'only'), dur: 1.2, ease: ease.move });
  tl.tween(out, 1, { at: voice.on(2, 'stay out'), dur: 1.0, ease: ease.move });
  tl.tween(emptyLbl, 1, { at: voice.on(2, 'stay out') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(emptyLbl, 0, { at: voice.on(3, 'different') - 0.6, dur: 0.5, ease: ease.enter });
  // underneath, at a third of its light, the amber pane takes the caps at once (no second, small copy of the move)
  tl.tween(aR, A_R2, { at: voice.on(2, 'only'), dur: 0.8, ease: ease.move });
  tl.set(rise, 1, voice.on(2, 'only'));
  tl.set(drop, 1, voice.on(2, 'only'));
  tl.tween(pairLbl, 0, { at: voice.on(3, 'different') - 0.6, dur: 0.5, ease: ease.enter });

  // 3 — the formats don't fit: a cloud tool-call card with square teeth jams against the laptop's round slots
  tl.tween(formats, 1, { at: voice.on(3, 'different'), dur: 0.9, ease: ease.move });
  tl.tween(fmtLbl, 1, { at: voice.on(3, 'different'), dur: 0.5, ease: ease.enter });
  // on [replaying] the laptop's square tab drops onto the cloud's round slot, catches on its rim and shakes through
  // [confuse]: no fit
  tl.tween(jam, 1, { at: voice.on(3, 'replaying') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(jam, 2, { at: voice.on(3, 'replaying') + 0.4, dur: voice.after(3, 'confuse') - voice.on(3, 'replaying') - 0.2, ease: ease.linear });
  tl.tween(fmtLbl, 0, { at: voice.at(4) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(formats, 0, { at: voice.at(4) + 0.3, dur: 0.6, ease: ease.enter });
  // the narrow pane folds back into the laptop's pane; on [stays in the log] the big block sinks home, band glowing
  tl.tween(npHome, 1, { at: voice.at(4) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(big, 0, { at: voice.on(4, 'stays'), dur: 1.2, ease: ease.move });
  tl.tween(rowsU, 0, { at: voice.on(4, 'stays'), dur: 0.5, ease: ease.enter });
  tl.tween(dim, 0, { at: voice.on(4, 'stays'), dur: 1.2, ease: ease.move });

  // 4 — nothing thrown away: the trace stays, and any tool call can be opened
  tl.tween(keptLbl, 1, { at: voice.on(4, 'thrown'), dur: 0.5, ease: ease.enter });
  tl.tween(keepGlow, 1, { at: voice.on(4, 'stays'), dur: 0.6, ease: ease.enter });
  tl.tween(open, 1, { at: voice.on(4, 'open'), dur: 1.0, ease: ease.move });
  tl.tween(keepGlow, 0, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(open, 0, { at: voice.end(4) + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(keptLbl, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(reportLbl, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.enter });

  // 5 — bookmarks; read only what's new; rebuild when history changes
  // the laptop has since taken a turn (entry 7), so the two bookmarks stand on different entries
  tl.tween(pre7, 1, { at: voice.at(5) - 0.5, dur: 0.6, ease: ease.pop });
  tl.tween(aR, slotEnd(FLAG_AMBER) + 8, { at: voice.at(5) - 0.4, dur: 0.7, ease: ease.move });
  tl.tween(flags, 1, { at: voice.on(5, 'bookmark'), dur: 0.6, ease: ease.pop });
  tl.tween(bmLbl, 1, { at: voice.on(5, 'bookmark'), dur: 0.5, ease: ease.enter });
  // "Next time": a new entry is stamped after the flags
  tl.tween(fresh, 1, { at: voice.on(5, 'Next time'), dur: 1.0, ease: ease.move });
  // the app's hand, not the model, lifts just the new entries up into the panes on [the app adds]
  tl.tween(hand, 1, { at: voice.on(5, 'the app adds') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(handLift, 1, { at: voice.on(5, 'the app adds'), dur: 1.1, ease: ease.move });
  tl.tween(aR, A_R3, { at: voice.on(5, 'the app adds') + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(aL, A_L3, { at: voice.on(5, 'the app adds') + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(bR, A_R3, { at: voice.on(5, 'the app adds') + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(newGlow, 1, { at: voice.on(5, "only what's new"), dur: 0.5, ease: ease.enter });
  tl.tween(newGlow, 0, { at: voice.on(5, 'unless'), dur: 0.6, ease: ease.enter });
  tl.tween(hand, 0, { at: voice.on(5, 'earlier'), dur: 0.5, ease: ease.enter });
  tl.tween(bmLbl, 0, { at: voice.on(5, 'unless') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(flicker, 1, { at: voice.on(5, 'earlier'), dur: 1.0, ease: ease.linear });
  // the amber pane redraws from the start on [the view is rebuilt]
  tl.set(redraw, 0, voice.on(5, 'the view') - 0.05);
  tl.tween(redraw, 1, { at: voice.on(5, 'the view'), dur: 1.0, ease: ease.linear });

  // 6 — each pane has a hard edge: its context window
  tl.tween(flags, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(edges, 1, { at: voice.on(6, 'context window'), dur: 0.7, ease: ease.enter });
  tl.tween(cwLbl, 1, { at: voice.on(6, 'context window'), dur: 0.5, ease: ease.enter });
  tl.tween(cwLbl, 0, { at: voice.end(6) + 0.2, dur: 0.4, ease: ease.enter });

  // 7 — older turns fold into a summary; the newest stay word for word
  tl.tween(fold, 1, { at: voice.on(7, 'folded'), dur: 1.6, ease: ease.move });
  tl.tween(sumLbl, 1, { at: voice.on(7, 'summary'), dur: 0.5, ease: ease.enter });
  tl.tween(verb, 1, { at: voice.on(7, 'word for word'), dur: 0.6, ease: ease.enter });
  tl.tween(sumLbl, 0, { at: voice.end(7) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(verb, 0, { at: voice.end(7) + 0.3, dur: 0.5, ease: ease.enter });

  // 8 — trimming leaves the log and the other pane alone; the other's turns stay caps
  tl.tween(trace, 1, { at: voice.on(8, 'log'), dur: 1.0, ease: ease.draw });
  tl.tween(trace, 2, { at: voice.on(8, 'Each') , dur: 0.8, ease: ease.enter });
  tl.tween(capsOnly, 1, { at: voice.on(8, 'only'), dur: 0.6, ease: ease.enter });
  tl.tween(byDefault, 1, { at: voice.on(8, 'By default'), dur: 0.4, ease: ease.enter });
  tl.tween(capsOnly, 0, { at: voice.end(8) + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(byDefault, 0, { at: voice.end(8) + 0.4, dur: 0.6, ease: ease.enter });

  // 9 — the laptop sees less
  tl.tween(gap, 1, { at: voice.on(9, 'sees less'), dur: 0.8, ease: ease.enter });
  tl.tween(lessLbl, 1, { at: voice.on(9, 'sees less'), dur: 0.5, ease: ease.enter });
  tl.tween(router, 1, { at: voice.on(9, "router's choices"), dur: 0.8, ease: ease.enter });
  tl.tween(unres, 1, { at: voice.on(9, "can't show"), dur: 0.6, ease: ease.enter });
  tl.tween(reading, 1, { at: voice.on(9, 'In our reading'), dur: 0.5, ease: ease.enter });
  tl.tween(chip, 1, { at: voice.on(9, "chapter four's") - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(costLbl, 1, { at: voice.on(9, 'that cost'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, unroll, stamp, capGlow, bandGlow, logLbl, panes, wcPulse, wcLbl, blueSales, aL, aR, bR, rise, drop,
    onlyLbl, formats, jam, fmtLbl, keepGlow, open, keptLbl, flags, pre7, newGlow, fresh, flicker, redraw, bmLbl, hand, handLift, edges, cwLbl,
    fold, verb, sumLbl, trace, capsOnly, gap, lessLbl, key, reportLbl, ownLbl, byDefault, router, unres,
    big, dim, np, npHome, copy, out, pairLbl, rowsU, chip, costLbl, reading, emptyLbl,
  };
}
const scene = buildScene();

/** One block: a thin cap (request and answer) over a band of tool calls and results. */
function Block({
  x,
  y,
  bh,
  tint,
  band = 1,
  op = 1,
  capGlow = 0,
  bandGlow = 0,
  maxBand = 200,
  noCap = false,
  children,
}: {
  x: number;
  y: number;
  bh: number;
  tint: string;
  band?: number;
  op?: number;
  capGlow?: number;
  bandGlow?: number;
  maxBand?: number;
  /** draw only the band (a band travelling on its own) */
  noCap?: boolean;
  children?: ReactNode;
}) {
  if (op <= 0.01) return null;
  const h = Math.min(bh, maxBand);
  const beads = Math.max(1, Math.floor((h - 8) / 13));
  return (
    <g opacity={op}>
      {band > 0.01 && (
        <g opacity={band}>
          {bandGlow > 0 && <rect x={x - 5} y={y + CAP + 4 - 5} width={BW + 10} height={h + 10} rx={10} fill={tint} opacity={0.25 * bandGlow} />}
          <rect x={x} y={y + CAP + 4} width={BW} height={h} rx={7} fill="#05070c" opacity={0.5} />
          <rect x={x} y={y + CAP + 4} width={BW} height={h} rx={7} fill={tint} opacity={0.2 + 0.2 * bandGlow} />
          <rect x={x + 0.5} y={y + CAP + 4.5} width={BW - 1} height={pos(h - 1)} rx={7} fill="none" stroke={CREAM} strokeOpacity={0.55 + 0.4 * bandGlow} strokeWidth={1.2} />
          {Array.from({ length: beads }, (_, k) => (
            <rect key={k} x={x + 12} y={y + CAP + 10 + k * 13} width={BW - 24 - ((k * 37) % 30)} height={4} rx={2} fill={CREAM} opacity={0.4 + 0.4 * bandGlow} />
          ))}
          {children}
        </g>
      )}
      {!noCap && capGlow > 0 && <rect x={x - 5} y={y - 5} width={BW + 10} height={CAP + 10} rx={8} fill={INK} opacity={0.25 * capGlow} />}
      {!noCap && <rect x={x} y={y} width={BW} height={CAP} rx={5} fill={tint} opacity={0.75 + 0.25 * capGlow} />}
      {!noCap && <rect x={x} y={y} width={BW} height={CAP} rx={5} fill="none" stroke={INK} strokeOpacity={0.55} strokeWidth={1} />}
    </g>
  );
}

/** A glass pane between x0 and x1 on a row. */
function Pane({ x0, x1, y, h, color, op, pulse = 0, edge = 0 }: { x0: number; x1: number; y: number; h: number; color: string; op: number; pulse?: number; edge?: number }) {
  if (op <= 0.01 || x1 - x0 < 2) return null;
  return (
    <g opacity={op}>
      <rect x={x0} y={y} width={x1 - x0} height={h} rx={12} fill={color} fillOpacity={0.13} />
      <path d={`M${x0 + 40},${y + h} L${x0 + 80},${y} H${x0 + 120} L${x0 + 80},${y + h} Z`} fill="#fff" opacity={0.035} />
      <path d={`M${x0 + 140},${y + h} L${x0 + 160},${y} H${x0 + 172} L${x0 + 152},${y + h} Z`} fill="#fff" opacity={0.03} />
      <rect x={x0} y={y} width={x1 - x0} height={h} rx={12} fill={`url(#${ID}-glass)`} />
      <rect x={x0} y={y} width={x1 - x0} height={h} rx={12} fill="none" stroke={color} strokeOpacity={0.55 + 0.45 * pulse} strokeWidth={1.6 + 2 * pulse} />
      <line x1={x0 + 14} x2={x1 - 14} y1={y + 3} y2={y + 3} stroke="#fff" strokeOpacity={0.22} strokeWidth={1.2} />
      {edge > 0 && (
        <g opacity={edge}>
          <rect x={x0 - 3} y={y - 8} width={6} height={h + 16} rx={3} fill={color} />
          <rect x={x1 - 3} y={y - 8} width={6} height={h + 16} rx={3} fill={color} />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const tsec = v(scene.life) * voice.duration;
  const unroll = v(scene.unroll);
  const panesU = v(scene.panes);
  const aL = v(scene.aL);
  const aR = v(scene.aR);
  const bR = v(scene.bR);
  const fresh = v(scene.fresh);
  const fold = v(scene.fold);
  const redraw = v(scene.redraw);
  const blueSales = v(scene.blueSales);
  const stamp = v(scene.stamp);
  const flicker = v(scene.flicker);
  const capsOnly = v(scene.capsOnly);
  const gap = v(scene.gap);
  // entries after a bookmark brighten on [only what's new]
  const newGlow = v(scene.newGlow);

  /** how present block i is in the log */
  const exists = (i: number) => {
    if (i < SALES) return clamp((unroll * 1.15 - i / N) * 6);
    if (i === SALES) return clamp(stamp * 2);
    if (i === 7) return clamp(v(scene.pre7));
    return stag(fresh, 1, 2, 0.6);
  };
  const tint = (i: number) => (i === SALES ? mix(CREAM, BLUE, blueSales) : tintOf(WHO[i]));

  // ── the log scroll ──
  const logX0 = slot(0) - 22;
  const logX1 = lerp(logX0 + 30, slotEnd(N - 1) + 22, unroll);
  const paper: ReactNode[] = [];
  for (let k = 0; k < 6; k++) {
    paper.push(<line key={k} x1={logX0 + 10} x2={logX1 - 10} y1={LOG.y + 8 + k * 19} y2={LOG.y + 8 + k * 19} stroke={CREAM} strokeOpacity={0.05} />);
  }
  const sheen = logX0 + ((tsec * 60) % (slotEnd(N - 1) - logX0 + 300)) - 150;
  const trace = v(scene.trace);
  const traceLen = 2 * (logX1 - logX0 + LOG.h);
  const roll = (x: number) => (
    <g>
      <rect x={x - 11} y={LOG.y - 8} width={22} height={LOG.h + 16} rx={11} fill={CREAM} fillOpacity={0.16} stroke={CREAM} strokeOpacity={0.7} strokeWidth={1.3} />
      <line x1={x - 4} x2={x - 4} y1={LOG.y - 2} y2={LOG.y + LOG.h + 2} stroke="#fff" strokeOpacity={0.3} strokeWidth={2} />
    </g>
  );
  const logEl = (
    <g>
      <rect x={logX0} y={LOG.y} width={logX1 - logX0} height={LOG.h} fill={CREAM} fillOpacity={0.05} stroke={CREAM} strokeOpacity={0.35} />
      {paper}
      {unroll >= 1 && sheen > logX0 && sheen < logX1 && (
        <rect x={sheen - 40} y={LOG.y} width={80} height={LOG.h} fill={CREAM} opacity={0.035} />
      )}
      {roll(logX0)}
      {roll(logX1)}
      {trace > 0 && (
        <rect
          x={logX0 - 6}
          y={LOG.y - 6}
          width={logX1 - logX0 + 12}
          height={LOG.h + 12}
          rx={8}
          fill="none"
          stroke={INK}
          strokeWidth={3}
          strokeDasharray={`${traceLen * clamp(trace)} ${traceLen}`}
          opacity={trace <= 1 ? 1 : 2 - trace}
        />
      )}
    </g>
  );

  // ── blocks in the log ──
  const logBlocks: ReactNode[] = [];
  const drop = v(scene.drop);
  const rise = v(scene.rise);
  for (let i = 0; i < N; i++) {
    const e = exists(i);
    if (e <= 0.01) continue;
    const isSales = i === SALES;
    const yDrop = isSales ? (1 - clamp(stamp)) * -60 : (1 - e) * -30;
    const fl = i === 3 && flicker > 0 && flicker < 1 ? (Math.sin(flicker * 50) > 0 ? 1 : 0.25) : 1;
    const glowKeep = isSales ? v(scene.keepGlow) : 0;
    logBlocks.push(
      <Block
        key={i}
        x={slot(i)}
        y={LOG.y + 8 + yDrop}
        bh={BH[i]}
        tint={tint(i)}
        op={e * fl * (isSales && v(scene.big) > 0.02 ? 0 : 1)}
        capGlow={isSales ? v(scene.capGlow) : i === 3 && flicker > 0 && flicker < 1 ? 1 : i > FLAG_BLUE ? newGlow : 0}
        bandGlow={isSales ? Math.max(v(scene.bandGlow), glowKeep * (0.6 + 0.4 * Math.sin(tsec * 3))) : i > FLAG_BLUE ? newGlow : 0}
        band={1}
      >
        {isSales && <Grid x={slot(i) + 14} y={LOG.y + 8 + yDrop + CAP + 10} w={BW - 28} h={40} cols={4} rows={3} fill={stamp} op={0.9} />}
      </Block>,
    );
  }

  // the cloud-made blocks under the amber pane: their copies rise into it, then their bands slide back to the log
  const riseOf = (i: number) => stag(rise, RISERS.indexOf(i), RISERS.length, 0.6);
  const dropOf = (i: number) => stag(drop, RISERS.indexOf(i), RISERS.length, 0.6);
  const salesCopy: ReactNode[] = [];
  RISERS.forEach((i) => {
    const r = riseOf(i);
    const d = dropOf(i);
    if (r <= 0.01 || d >= 1) return;
    const capY = lerp(LOG.y + 8, AMB_ROW.y + 8, r);
    const bandY = lerp(capY, LOG.y + 8, d);
    salesCopy.push(
      <Block key={`band${i}`} x={slot(i)} y={bandY} bh={BH[i]} tint={BLUE} op={(1 - d) * 0.9 * r} maxBand={lerp(AMB_ROW.h - CAP - 18, BH[i], d)} noCap>
        {i === SALES && <Grid x={slot(SALES) + 14} y={bandY + CAP + 10} w={BW - 28} h={40} cols={4} rows={3} />}
      </Block>,
    );
  });

  // ── pane copies ──
  const inside = (x: number, x0: number, x1: number) => x >= x0 - 2 && x + BW <= x1 + 2;
  const blueCopies: ReactNode[] = [];
  const amberCopies: ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const e = i === SALES ? 1 : exists(i);
    if (e <= 0.01) continue;
    const x = slot(i);
    // blue pane: its own turns in full, the other's as caps
    if (inside(x, B_L, bR) || (i === SALES && blueSales > 0)) {
      const own = WHO[i] === 'B';
      const op = panesU * e * (i === SALES ? blueSales : 1) * (i >= 7 ? clamp((bR - slot(i)) / BW) : 1);
      blueCopies.push(
        <Block
          key={i}
          x={x}
          y={BLUE_ROW.y + 8}
          bh={BH[i]}
          tint={tint(i)}
          band={own ? 1 : 0}
          maxBand={BLUE_ROW.h - CAP - 18}
          op={op}
          capGlow={!own ? capsOnly : 0}
          bandGlow={own ? capsOnly * 0.6 : 0}
        />,
      );
    }
    // amber pane: its own turns in full, the other's as caps; older ones fold into the summary
    const inA = x >= aL - 2 && x + BW <= aR + 2;
    const order = (i - 3) / 6;
    const drawn = redraw >= 1 ? 1 : clamp((redraw - order) * 5);
    const riser = RISERS.includes(i);
    if (riser && fold < 0.01 && riseOf(i) < 1) continue; // not given to the laptop yet, or its copy is still rising
    if (inA && fold < 0.01) {
      const own = WHO[i] === 'A';
      amberCopies.push(
        <Block key={i} x={x} y={AMB_ROW.y + 8} bh={BH[i]} tint={tint(i)} band={own ? 1 : 0} maxBand={AMB_ROW.h - CAP - 18} op={panesU * e * drawn} bandGlow={own && i >= 7 ? v(scene.verb) : 0} capGlow={Math.max(i >= 7 ? v(scene.verb) : 0, riser ? 1 - dropOf(i) : 0)} />,
      );
    } else if (fold > 0.01 && i <= SALES) {
      // folding: the older caps already in the pane slide to its left edge and squash into the slip; they never
      // leave the pane, and nothing rises from the log
      if (!inA) continue;
      const slide = clamp(fold * 1.6 - 0.35);
      const cx = Math.max(aL + 6, lerp(x, aL + 8, slide));
      const w = lerp(BW, 10, slide);
      const op = 1 - clamp((slide - 0.85) * 7);
      if (op > 0.01) amberCopies.push(<rect key={`f${i}`} x={cx} y={AMB_ROW.y + 8} width={w} height={CAP} rx={4} fill={tint(i)} opacity={op * 0.9} />);
    } else if (inA && fold >= 0.01 && i > SALES) {
      const own = WHO[i] === 'A';
      amberCopies.push(
        <Block key={i} x={x} y={AMB_ROW.y + 8} bh={BH[i]} tint={tint(i)} band={own ? 1 : 0} maxBand={AMB_ROW.h - CAP - 18} op={panesU * e} bandGlow={own ? v(scene.verb) : 0} capGlow={v(scene.verb)} />,
      );
    }
  }
  // the rising caps of the cloud-made blocks
  RISERS.forEach((i) => {
    const r = riseOf(i);
    if (r > 0.01 && r < 1 && fold < 0.01) {
      amberCopies.push(<Block key={`cap${i}`} x={slot(i)} y={lerp(LOG.y + 8, AMB_ROW.y + 8, r)} bh={BH[i]} tint={BLUE} band={0} op={r} capGlow={1} />);
    }
  });
  // the summary slip
  const slipU = clamp(fold * 1.6 - 0.75) * 4;
  const slip = slipU > 0.01 && (
    <g opacity={clamp(slipU)}>
      <path
        d={`M${aL + 8},${AMB_ROW.y + 10} l14,6 l-14,6 l14,6 l-14,6 l14,6 l-14,6 l14,6 l-14,6 l14,6 l-14,6 l14,6 l-14,6`}
        fill="none"
        stroke={AMBER_HI}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <rect x={aL + 5} y={AMB_ROW.y + 7} width={20} height={AMB_ROW.h - 14} rx={4} fill={AMBER} opacity={0.22} />
    </g>
  );

  // ── format mismatch: the laptop's card (a square tab) drops onto the cloud's card (a round slot) and won't seat ──
  const formats = v(scene.formats);
  const jam = v(scene.jam);
  const fmt: ReactNode[] = [];
  if (formats > 0.01) {
    const { w, h, tab, slotR } = FMT;
    const down = clamp(jam) * JAM_DROP;
    const shake = jam > 1 && jam < 2 ? Math.sin(jam * 60) * 3 * (2 - jam) : 0;
    const lx = lerp(NP.x + NP.w - w, FMT.lapX, formats) + shake;
    const ly = FMT.lapY + down;
    const tx = lx + FMT.tabOff;
    // the cloud's card comes out of the big report block
    const cx = lerp(BIG.x + BIG.w - w, FMT.cloudX, formats);
    const cy = lerp(BIG.y + BIG.cap + BIG.band / 2, FMT.cloudY, formats);
    const sx = cx + (FMT_C - FMT.cloudX);
    const cloudPath = `M${cx + 8},${cy} H${sx - slotR} A${slotR},${slotR} 0 0 0 ${sx + slotR},${cy} H${cx + w - 8} Q${cx + w},${cy} ${cx + w},${cy + 8} V${cy + h - 8} Q${cx + w},${cy + h} ${cx + w - 8},${cy + h} H${cx + 8} Q${cx},${cy + h} ${cx},${cy + h - 8} V${cy + 8} Q${cx},${cy} ${cx + 8},${cy} Z`;
    const lapPath = `M${lx + 8},${ly} H${lx + w - 8} Q${lx + w},${ly} ${lx + w},${ly + 8} V${ly + h - 8} Q${lx + w},${ly + h} ${lx + w - 8},${ly + h} H${tx + tab} V${ly + h + tab} H${tx} V${ly + h} H${lx + 8} Q${lx},${ly + h} ${lx},${ly + h - 8} V${ly + 8} Q${lx},${ly} ${lx + 8},${ly} Z`;
    const stuck = jam > 1 ? Math.sin(Math.PI * clamp((jam - 1) / 1)) : 0;
    fmt.push(
      <g key="cloud" opacity={formats}>
        <path d={cloudPath} fill="#05070c" />
        <path d={cloudPath} fill={BLUE} fillOpacity={0.26} stroke={BLUE_HI} strokeWidth={1.8} />
      </g>,
      <g key="laptop" opacity={formats}>
        <path d={lapPath} fill="#05070c" />
        <path d={lapPath} fill={AMBER} fillOpacity={0.26} stroke={AMBER_HI} strokeWidth={1.8} />
        {stuck > 0.01 && <circle cx={FMT_C} cy={FMT.cloudY} r={34} fill={ROSE} opacity={0.35 * stuck} />}
      </g>,
      // one label on the notches themselves, in the gap between the square tab and the round slot, riding with them
      <Label key="fmtLbl" x={sx + 46} y={cy - 20} text="formats may differ" size={22} anchor="start" color={INK} op={v(scene.fmtLbl) * formats} />,
    );
  }

  // ── an opened tool call (block 0) ──
  const openU = v(scene.open);
  const opened = openU > 0.01 && (
    <g opacity={clamp(openU * 2)}>
      <line x1={slot(0) + BW / 2} y1={BLUE_ROW.y - 14} x2={slot(0) + BW / 2} y2={LOG.y + 30} stroke={INK} strokeWidth={2} opacity={0.5 * openU} />
      <g transform={`translate(${lerp(slot(0) + BW / 2, 330, openU)},${lerp(LOG.y + 50, AMB_ROW.y + AMB_ROW.h / 2, openU)}) scale(${lerp(0.4, 1, openU)})`}>
        {/* block 0's band, lifted up and opened: its tool calls and results, one per line */}
        <rect x={-110} y={-44} width={220} height={88} rx={12} fill="#0b0f18" />
        <rect x={-110} y={-44} width={220} height={88} rx={12} fill={BLUE} fillOpacity={0.22} stroke={BLUE_HI} strokeWidth={1.8} />
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={-92} y={-30 + k * 17} width={[150, 112, 168, 128][k]} height={6} rx={3} fill={k % 2 ? CREAM : BLUE_HI} opacity={0.85} />
        ))}
      </g>
    </g>
  );

  // ── the gap: the bands the laptop never sees ──
  const gapEls: ReactNode[] = [];
  if (gap > 0.01) {
    for (let i = 7; i < N; i++) {
      if (WHO[i] !== 'B') continue;
      const h = Math.min(BH[i], AMB_ROW.h - CAP - 18);
      gapEls.push(
        <rect key={i} x={slot(i)} y={AMB_ROW.y + 8 + CAP + 4} width={BW} height={h} rx={7} fill={ROSE} fillOpacity={0.12 * gap} stroke={ROSE} strokeWidth={2} strokeDasharray="6 5" opacity={gap * (0.75 + 0.25 * Math.sin(tsec * 3))} />,
      );
    }
    gapEls.push(<rect key="slipgap" x={aL + 30} y={AMB_ROW.y + 8 + CAP + 4} width={slot(7) - aL - 40} height={AMB_ROW.h - CAP - 18} rx={7} fill={ROSE} fillOpacity={0.1 * gap} stroke={ROSE} strokeWidth={2} strokeDasharray="6 5" opacity={gap * (0.75 + 0.25 * Math.sin(tsec * 3))} />);
  }

  // the router's gate from chapter two, ghosted over the gap: two causes on one gap, unresolved
  const routerU = v(scene.router);
  const unres = v(scene.unres);
  const gateX = GATE_X;
  const together = 0.75 + 0.25 * Math.sin(tsec * 3);

  // ── flags (bookmarks) ──
  const flags = v(scene.flags);
  /** a bookmark planted on log entry i: a thin pole standing on the entry's cap, a small flag at its top */
  const bookmark = (i: number, color: string, wave: number) => {
    if (flags * panesU <= 0.01) return null;
    const x = slot(i) + BW - 16;
    const base = LOG.y + 8;
    const top = base - 42 * clamp(flags * 1.4);
    const w = 3 * Math.sin(wave);
    return (
      <g key={i} opacity={clamp(flags * 2) * panesU}>
        <circle cx={x} cy={base} r={3} fill={color} />
        <line x1={x} y1={base} x2={x} y2={top} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
        <path d={`M${x},${top} q10,${-3 + w} 20,0 q-2,7 0,14 q-10,${-3 - w} -20,0 Z`} fill={color} />
      </g>
    );
  };

  // ── line 5: the app's hand under the new entries, lifting them up into the panes ──
  const handU = v(scene.hand);
  const handLift = v(scene.handLift);
  const HAND_X = slot(8) - GAP / 2;
  /** the hand's wrist; its fingertips end just under the scroll and push up against the new entries */
  const handY = LOG.y + LOG.h + 80 - 12 * handLift;
  const handEl = handU > 0.01 && (
    <g opacity={handU}>
      {/* a raised open hand, palm out, under the new entries */}
      <g transform={`translate(${HAND_X},${handY})`} fill={CREAM} fillOpacity={0.92}>
        <rect x={-17} y={-38} width={34} height={38} rx={11} />
        {[
          [-17, -58],
          [-8, -63],
          [1, -61],
          [10, -55],
        ].map(([x, top]) => (
          <rect key={x} x={x} y={top} width={8} height={-top - 26} rx={4} />
        ))}
        <rect x={-6} y={-12} width={8} height={24} rx={4} transform="translate(-20 -16) rotate(-38)" />
      </g>
      {/* a short push-up mark beside the fingertips */}
      <path d={`M${HAND_X + 28},${handY - 46} L${HAND_X + 36},${handY - 56} L${HAND_X + 44},${handY - 46}`} fill="none" stroke={CREAM} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" opacity={clamp(handLift * 2)} />
    </g>
  );

  // ── line 2's pair: the big report block and the narrow amber pane ──
  const bigU = v(scene.big);
  const dimU = v(scene.dim);
  const rowsU = v(scene.rowsU);
  const npU = v(scene.np);
  const npHome = v(scene.npHome);
  const copyU = v(scene.copy);
  const outU = v(scene.out);
  const keepGlowU = v(scene.keepGlow);
  const bigEl = bigU > 0.01 && (() => {
    const bx = lerp(slot(SALES), BIG.x, bigU);
    const by = lerp(LOG.y + 8, BIG.y, bigU);
    const bw = lerp(BW, BIG.w, bigU);
    const ch = lerp(CAP, BIG.cap, bigU);
    const bh = lerp(Math.min(BH[SALES], 200), BIG.band, bigU);
    const top = by + ch + 4;
    const col = tint(SALES);
    const glow = keepGlowU * (0.6 + 0.4 * Math.sin(tsec * 3));
    return (
      <g>
        {glow > 0.01 && <rect x={bx - 8} y={top - 8} width={bw + 16} height={bh + 16} rx={14} fill={col} opacity={0.3 * glow} />}
        <rect x={bx} y={top} width={bw} height={bh} rx={12} fill="#05070c" opacity={0.92} />
        <rect x={bx} y={top} width={bw} height={bh} rx={12} fill={col} opacity={0.2 + 0.15 * glow} />
        <rect x={bx + 0.5} y={top + 0.5} width={pos(bw - 1)} height={pos(bh - 1)} rx={12} fill="none" stroke={CREAM} strokeOpacity={0.7} strokeWidth={1.4} />
        <rect x={bx} y={by} width={bw} height={ch} rx={7} fill={col} opacity={0.9} />
        <rect x={bx} y={by} width={bw} height={ch} rx={7} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={1.2} />
        {bigU < 0.6 && <Grid x={bx + 14} y={top + 6} w={pos(bw - 28)} h={Math.min(40, bh * 0.5)} cols={4} rows={3} op={1 - bigU / 0.6} />}
        {ROWS.map((t, k) => {
          const u = stag(rowsU, k, 3, 0.6) * clamp((bigU - 0.7) / 0.3);
          if (u <= 0.01) return null;
          const y = top + (bh * (k + 0.5)) / 3;
          return (
            <g key={t} opacity={u}>
              <rect x={bx + 18} y={y - 21} width={pos(bw - 36)} height={42} rx={8} fill={BLUE} opacity={0.14} />
              <Label x={bx + 34} y={y + 1} text={t} size={24} anchor="start" color={INK} weight={500} />
            </g>
          );
        })}
        <Example x={bx + bw} y={top + bh + 22} anchor="end" op={clamp((bigU - 0.7) / 0.3) * rowsU} />
      </g>
    );
  })();
  // the narrow pane: born on the left, at the end folds back into the laptop's pane in the diagram
  const npX = lerp(NP.x, A_L1, npHome);
  const npY = lerp(NP.y, AMB_ROW.y, npHome);
  const npW = lerp(NP.w, A_R2 - A_L1, npHome);
  const npH = lerp(NP.h, AMB_ROW.h, npHome);
  const npOp = npU * (1 - npHome);
  // the copy of the cap (and, until [stay out], the ghosts of the rows under it) flies from the big block into the pane
  const capX = lerp(BIG.x, NP_CAP.x, copyU);
  const capY = lerp(BIG.y, NP_CAP.y, copyU);
  const capW = lerp(BIG.w, NP_CAP.w, copyU);
  const capH = lerp(BIG.cap, NP_CAP.h, copyU);
  const npEl = npOp > 0.01 && (
    <g opacity={npOp}>
      <rect x={npX} y={npY} width={npW} height={npH} rx={14} fill="#05070c" opacity={0.85} />
      <rect x={npX} y={npY} width={npW} height={npH} rx={14} fill={AMBER} fillOpacity={0.12} />
      <rect x={npX} y={npY} width={npW} height={npH} rx={14} fill={`url(#${ID}-glass)`} />
      <rect x={npX} y={npY} width={npW} height={npH} rx={14} fill="none" stroke={AMBER} strokeWidth={2.2} />
      <line x1={npX + 16} x2={npX + npW - 16} y1={npY + 4} y2={npY + 4} stroke="#fff" strokeOpacity={0.25} strokeWidth={1.2} />
      {/* where the rows would be: empty, dashed, under the cap, from the moment the rows slide out */}
      {outU > 0.01 &&
        ROWS.map((t, k) => (
          <rect key={t} x={NP_CAP.x} y={npRowY(k) - 18} width={NP_CAP.w} height={36} rx={8} fill="none" stroke={AMBER_HI} strokeOpacity={0.7} strokeDasharray="7 6" strokeWidth={1.6} opacity={clamp(outU * 1.4) * (1 - npHome)} />
        ))}
    </g>
  );
  const copyEl = copyU > 0.01 && (
    <g opacity={1 - npHome}>
      {/* the ghosts of the three rows: they come along with the copy, then slide back out to the big block */}
      {outU < 1 &&
        ROWS.map((t, k) => {
          const fromY = bigRowY(k);
          const y = lerp(lerp(fromY, npRowY(k), copyU), fromY, outU);
          const x = lerp(lerp(BIG.x + 18, NP_CAP.x, copyU), BIG.x + 18, outU);
          const w = lerp(lerp(BIG.w - 36, NP_CAP.w, copyU), BIG.w - 36, outU);
          return <rect key={t} x={x} y={y - 18} width={pos(w)} height={36} rx={8} fill={BLUE} fillOpacity={0.12} stroke={BLUE_HI} strokeOpacity={0.6} strokeDasharray="6 5" strokeWidth={1.4} opacity={(1 - outU) * clamp(copyU * 3)} />;
        })}
      <rect x={lerp(capX, slot(SALES), npHome)} y={lerp(capY, AMB_ROW.y + 8, npHome)} width={lerp(capW, BW, npHome)} height={lerp(capH, CAP, npHome)} rx={6} fill={BLUE} opacity={0.95} />
      <rect x={lerp(capX, slot(SALES), npHome) - 3} y={lerp(capY, AMB_ROW.y + 8, npHome) - 3} width={lerp(capW, BW, npHome) + 6} height={lerp(capH, CAP, npHome) + 6} rx={8} fill="none" stroke={INK} strokeWidth={2} opacity={0.9} />
    </g>
  );

  // ── line 9: the chip that says which scores, and the label that says which cost ──
  const chipU = v(scene.chip);
  const costU = v(scene.costLbl);
  const chipEl = chipU > 0.01 && (
    <g opacity={chipU} transform={`translate(${(1 - chipU) * -40},0)`}>
      {/* a short gauge with its pin, as in chapter 4 */}
      <rect x={A_L3 - 34} y={AMB_ROW.y - 20} width={9} height={46} rx={4.5} fill="#05070c" stroke={CREAM} strokeOpacity={0.8} strokeWidth={1.4} />
      <rect x={A_L3 - 32} y={AMB_ROW.y - 6} width={5} height={30} rx={2.5} fill={AMBER} opacity={0.8} />
      <line x1={A_L3 - 40} x2={A_L3 - 19} y1={AMB_ROW.y - 8} y2={AMB_ROW.y - 8} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d={`M${A_L3 - 48},${AMB_ROW.y - 8} l6,-6 l6,6 l-6,6 Z`} fill={INK} />
      <Label x={A_L3 - 58} y={AMB_ROW.y + 3} text="chapter 4 scores" size={22} anchor="end" color={CREAM} />
    </g>
  );
  // a tiny copy of line 2's block, thin cap over fat band, inside the glow
  const iconEl = costU > 0.01 && (
    <g opacity={costU}>
      <rect x={ICON_X - 24} y={AMB_ROW.y + 28} width={48} height={8} rx={3} fill={BLUE} />
      <rect x={ICON_X - 24} y={AMB_ROW.y + 39} width={48} height={40} rx={5} fill="#05070c" stroke={CREAM} strokeOpacity={0.8} strokeWidth={1.2} />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={ICON_X - 17} y={AMB_ROW.y + 46 + k * 11} width={[34, 28, 32][k]} height={4} rx={2} fill={BLUE_HI} opacity={0.85} />
      ))}
    </g>
  );

  const edges = v(scene.edges);
  const wc = v(scene.wcPulse);
  const pulse = wc > 0 && wc < 1 ? Math.sin(Math.PI * wc) : 0;
  const paneDrop = (1 - panesU) * -60;

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      <Camera {...s.get(scene.cam)}>
        <Tower id={ID} x={TOWER.x} top={TOWER.top} h={TOWER.h} w={TOWER.w} rise={1} op={panesU} busy={tsec * 0.35} glow={0.45} />
        <Cube x={CUBE.x} y={CUBE.y} s={CUBE.s} op={panesU} pulse={Math.sin(tsec * 2)} />
        <g opacity={1 - 0.7 * dimU}>
        {logEl}
        {logBlocks}
        <g transform={`translate(0,${paneDrop})`}>
          <Pane x0={B_L} x1={bR} y={BLUE_ROW.y} h={BLUE_ROW.h} color={PANE} op={panesU} pulse={pulse} edge={edges} />
          {blueCopies}
          <Pane x0={aL} x1={aR} y={AMB_ROW.y} h={AMB_ROW.h} color={AMBER} op={panesU} pulse={pulse} edge={edges} />
          {amberCopies}
          {slip}
          {gapEls}
          <Gate x={gateX} y={AMB_ROW.y + 56} s={1.05} op={routerU * 0.6 * (unres > 0 ? lerp(1, together, unres) : 1)} spin={tsec * lerp(1.1, 0.35, unres)} color={CREAM} />
        </g>
        {bookmark(FLAG_BLUE, BLUE_HI, tsec * 3)}
        {bookmark(FLAG_AMBER, AMBER_HI, tsec * 3 + 1)}
        {salesCopy}
        </g>
        {handEl}
        {npEl}
        {bigEl}
        {copyEl}
        {iconEl}
        {chipEl}
        {fmt}
        {opened}

        {/* labels */}
        <Label x={logX0} y={LOG.y - 30} text="the log" size={30} anchor="start" op={v(scene.logLbl)} />
        <Example x={logX0 + 130} y={LOG.y - 29} anchor="start" op={v(scene.logLbl)} />
        <Label x={slot(SALES) + BW / 2} y={LOG.y + LOG.h + 22} text="report" size={22} op={v(scene.reportLbl) * clamp(stamp * 2) * (1 - dimU)} />
        <Label x={NP.x + NP.w / 2} y={NP.y - 30} text="what the laptop gets" size={26} color={AMBER_HI} op={v(scene.pairLbl) * npOp} />
        <Label x={BIG.x + BIG.w / 2} y={BIG.y - 30} text="what the cloud model had" size={26} color={BLUE_HI} op={v(scene.pairLbl) * clamp((bigU - 0.7) / 0.3)} />
        <Label x={NP.x + NP.w / 2} y={NP.y + NP.h + 24} text="by default, the laptop" size={22} color={AMBER_HI} weight={500} op={v(scene.emptyLbl) * npOp} />
        <Label x={NP.x + NP.w / 2} y={NP.y + NP.h + 50} text="doesn't get these rows" size={22} color={AMBER_HI} weight={500} op={v(scene.emptyLbl) * npOp} />
        {v(scene.wcLbl) > 0.01 && (
          <g opacity={v(scene.wcLbl)}>
            <path d={`M${A_R1 + 40},${AMB_ROW.y - 14} L${A_R1 + 8},${BLUE_ROW.y + BLUE_ROW.h / 2}`} stroke={CREAM} strokeWidth={1.4} opacity={0.7} fill="none" />
            <path d={`M${A_R1 + 40},${AMB_ROW.y - 14} L${A_R1 + 8},${AMB_ROW.y + AMB_ROW.h / 2}`} stroke={CREAM} strokeWidth={1.4} opacity={0.7} fill="none" />
            <Label x={A_R1 + 48} y={AMB_ROW.y - 14} text="working context" size={30} anchor="start" />
          </g>
        )}
        <Label x={slot(0) - 34} y={LOG.y - 24} text="nothing thrown away" size={28} anchor="start" op={v(scene.keptLbl)} />
        <Example x={330} y={AMB_ROW.y - 12} op={v(scene.keptLbl) * clamp(v(scene.open) * 2)} />
        <Label x={slot(FLAG_BLUE) + BW - 26} y={LOG.y - 22} text="bookmark" size={22} anchor="end" color={BLUE_HI} op={v(scene.bmLbl)} />
        <Label x={slot(FLAG_AMBER) + BW + 12} y={LOG.y - 22} text="bookmark" size={22} anchor="start" color={AMBER_HI} op={v(scene.bmLbl)} />
        <Label x={HAND_X - 54} y={LOG.y + LOG.h + 52} text="the app adds only the new entries" size={22} anchor="end" color={CREAM} op={handU} />
        <Label x={A_R3 + 14} y={AMB_ROW.y + 18} text="by default" size={22} anchor="start" color={AMBER_HI} op={v(scene.byDefault)} />
        <Label x={gateX} y={BLUE_ROW.y + BLUE_ROW.h + 14} text="router" size={22} color={CREAM} op={routerU} />
        <Label x={A_L3 - 18} y={AMB_ROW.y + AMB_ROW.h / 2} text="context window" size={30} anchor="end" color={AMBER_HI} op={v(scene.cwLbl)} />
        <Label x={A_L3 - 18} y={AMB_ROW.y + AMB_ROW.h / 2} text="summary" size={30} anchor="end" color={AMBER_HI} op={v(scene.sumLbl)} />
        <Label x={slot(7) + BW + 10} y={AMB_ROW.y + AMB_ROW.h + 26} text="verbatim" size={26} color={AMBER_HI} op={v(scene.verb)} />
        <Label x={A_L3 - 18} y={AMB_ROW.y + AMB_ROW.h / 2} text="sees less" size={34} anchor="end" color={ROSE} weight={700} op={v(scene.lessLbl)} />
        <Label x={A_L3 - 18} y={AMB_ROW.y + AMB_ROW.h / 2 + 34} text="in our reading" size={20} anchor="end" color="#aab3c2" weight={500} op={v(scene.reading)} />
        <Label x={ICON_X + 40} y={BLUE_ROW.y + BLUE_ROW.h + 14} text="cost of seeing less" size={20} color={ROSE} op={costU} />
      </Camera>
      {/* the key: what a block's parts are, and which colour is which model */}
      {v(scene.key) > 0.01 && (
        <g opacity={v(scene.key)}>
          <rect x={48} y={24} width={22} height={12} rx={4} fill={BLUE} />
          <rect x={70} y={24} width={22} height={12} rx={4} fill={AMBER} />
          <rect x={48} y={41} width={44} height={26} rx={6} fill="#05070c" stroke={CREAM} strokeOpacity={0.65} />
          <rect x={55} y={48} width={28} height={4} rx={2} fill={CREAM} opacity={0.6} />
          <rect x={55} y={57} width={18} height={4} rx={2} fill={CREAM} opacity={0.6} />
          <Label x={104} y={31} text="request + answer" size={20} anchor="start" weight={500} />
          <Label x={104} y={56} text="tool calls" size={20} anchor="start" weight={500} />
        </g>
      )}
      <Chips x={290} y={44} op={v(scene.key)} />
    </g>
  );
}
export const vizScene = () => scene;
