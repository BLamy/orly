// The Side Table, chapter 1: a table sketch falls apart into sixteen identical planks; four of them get one teal
// triangle drawn across them all, travel, come back with one board turned round, and the broken triangle gives it away.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD_LIT,
  Cross,
  DIM,
  Defs,
  FONT,
  GLUE,
  GOOD_LIT,
  INK,
  Label,
  MARK,
  MARK_LIT,
  MarkSegs,
  Plank,
  STAIN,
  Spot,
  Tick,
  clamp,
  clipX,
  fragments,
  lerp,
  smooth,
  trianglePath,
} from './cast';
import type { Pt, Seg } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'kitchen-side-table-1';

// ---------------------------------------------------------------------------------------------------------------
// The table, in front view, made of exactly sixteen parts (back parts sit up and to the right, in shadow).
// ---------------------------------------------------------------------------------------------------------------
interface Part {
  x: number;
  y: number;
  w: number;
  h: number;
  shade: number;
}
const BX = 16;
const BY = -12;
const PARTS: Part[] = [
  // legs: back left, back right, front left, front right
  { x: 330 + BX, y: 132 + BY, w: 32, h: 396, shade: 0.45 },
  { x: 718 + BX, y: 132 + BY, w: 32, h: 396, shade: 0.45 },
  { x: 330, y: 132, w: 32, h: 396, shade: 0 },
  { x: 718, y: 132, w: 32, h: 396, shade: 0 },
  // aprons: upper back, lower back, upper front, lower front
  { x: 362 + BX, y: 146 + BY, w: 356, h: 18, shade: 0.45 },
  { x: 362 + BX, y: 488 + BY, w: 356, h: 22, shade: 0.45 },
  { x: 362, y: 146, w: 356, h: 16, shade: 0 },
  { x: 362, y: 488, w: 356, h: 22, shade: 0 },
  // side aprons, seen edge on between front and back legs
  { x: 340, y: 150, w: 20, h: 16, shade: 0.3 },
  { x: 340, y: 490, w: 20, h: 20, shade: 0.3 },
  { x: 750, y: 140, w: 16, h: 18, shade: 0.3 },
  { x: 750, y: 480, w: 16, h: 22, shade: 0.3 },
  // compartment bottoms
  { x: 362, y: 300, w: 356, h: 18, shade: 0.1 },
  { x: 362, y: 470, w: 356, h: 18, shade: 0.1 },
  // the top, then the lid
  { x: 300, y: 104, w: 480, h: 26, shade: 0 },
  { x: 362, y: 130, w: 356, h: 16, shade: 0.05 },
];
const DRAW_ORDER = [0, 1, 4, 5, 8, 9, 10, 11, 12, 13, 6, 7, 2, 3, 15, 14];

interface Pose {
  cx: number;
  cy: number;
  len: number;
  wid: number;
  angle: number;
}
const sketchPose = (p: Part): Pose =>
  p.h > p.w ? { cx: p.x + p.w / 2, cy: p.y + p.h / 2, len: p.h, wid: p.w, angle: 90 } : { cx: p.x + p.w / 2, cy: p.y + p.h / 2, len: p.w, wid: p.h, angle: 0 };

// The grid of sixteen identical planks.
const GRID_LEN = 205;
const GRID_WID = 44;
const slotPose = (s: number): Pose => ({ cx: 640 + ((s % 4) - 1.5) * 235, cy: 262 + Math.floor(s / 4) * 68, len: GRID_LEN, wid: GRID_WID, angle: 0 });
// The parts land in the order legs, aprons, sides, bottoms, top, lid.
// After the shuffle, part i sits in slot SHUF[i].
const SHUF = [9, 3, 14, 6, 11, 0, 8, 13, 2, 15, 5, 10, 7, 12, 1, 4];
const PICK = 6; // the plank that is picked up and put back
// The four that become the group: whatever sits in the third row after the shuffle, in column order.
const GROUP: number[] = [8, 9, 10, 11].map((s) => SHUF.indexOf(s));

// ---------------------------------------------------------------------------------------------------------------
// The group of four boards and its triangle.
// ---------------------------------------------------------------------------------------------------------------
const BW = 128;
const BL = 430;
const GAP = 0; // pressed edge to edge, as they are when the mark is struck
const bxAt = (k: number, gap: number) => (k - 1.5) * (BW + gap);
const BXS = [0, 1, 2, 3].map((k) => bxAt(k, GAP));
const TRI: Pt[] = [
  [0, -150],
  [230, 155],
  [-230, 155],
];
const FRAG: Seg[][] = fragments(TRI, BXS, BW);
// Where the lines should meet board 3 (index 2): ends of board 2's pieces at its right edge, board 4's at its left.
const GAP_PTS: Pt[] = (() => {
  const out: Pt[] = [];
  const edges: [number, number][] = [
    [1, BXS[1] + BW / 2],
    [3, BXS[3] - BW / 2],
  ];
  for (const [, ex] of edges) {
    for (let e = 0; e < 3; e++) {
      const s = clipX(TRI[e], TRI[(e + 1) % 3], ex - (ex > 0 ? 0 : BW), ex + (ex > 0 ? BW : 0));
      if (!s) continue;
      for (const p of s) if (Math.abs(p[0] - ex) < 0.5) out.push(p);
    }
  }
  return out;
})();

const G1 = { x: 640, y: 322 }; // where the group is drawn on
const G2 = { x: 560, y: 322 }; // where it comes back to
const APART = [
  { x: 205, y: 318, a: 90 - 7 },
  { x: 495, y: 342, a: 90 + 4 },
  { x: 790, y: 316, a: 90 - 3 },
  { x: 1075, y: 338, a: 90 + 6 },
];
const LEAN = [-5, 4, -4, 5];
const ALONE = { x: 1075, y: 312 };
const SMALL_A = { x: 255, y: 250, k: 0.5 };

// Other groups, each with its own triangle (chapter 1, line 7).
const BOT = { x: 640, y: 250 };
const FRM = { x: 1020, y: 250 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the table
  const table = c('table');
  tl.tween(table, 1, { at: 0, dur: 1.6, ease: ease.enter });
  const lumber = c('lumber');
  tl.tween(lumber, 1, { at: voice.on(0, 'one-by-eight') - 0.1, dur: 0.6, ease: ease.enter });
  const comps = c('comps');
  tl.tween(comps, 1, { at: voice.on(0, 'compartments'), dur: 0.6, ease: ease.enter });
  tl.tween(comps, 0, { at: voice.on(0, 'storage') - 0.2, dur: 0.5, ease: ease.move });
  const baskets = c('baskets');
  tl.tween(baskets, 1, { at: voice.on(0, 'storage') - 0.1, dur: 0.6, ease: ease.pop });
  const bottles = c('bottles');
  tl.tween(bottles, 1, { at: voice.on(0, 'bottles') - 0.1, dur: 0.6, ease: ease.pop });

  // line 1: sixteen planks
  const props = c('props'); // baskets, bottles and their words leave
  tl.tween(props, 1, { at: voice.at(1), dur: 0.6, ease: ease.move });
  const lumberCorner = c('lumberCorner');
  tl.tween(lumberCorner, 1, { at: voice.at(1), dur: 0.9, ease: ease.move });
  const lumberOut = c('lumberOut');
  tl.tween(lumberOut, 1, { at: voice.end(1) + 0.1, dur: 0.5, ease: ease.move });
  const fly = c('fly'); // parts 0..13
  tl.tween(fly, 1, { at: voice.on(1, 'sixteen') - 0.1, dur: 1.9, ease: ease.linear });
  const flyTop = c('flyTop');
  tl.tween(flyTop, 1, { at: voice.on(1, 'sixteen') + 1.5, dur: 0.75, ease: ease.move });
  const flyLid = c('flyLid');
  tl.tween(flyLid, 1, { at: voice.on(1, 'sixteen') + 1.8, dur: 0.75, ease: ease.move });
  const count = c('count');
  tl.tween(count, 1, { at: voice.on(1, 'sixteen'), dur: 0.5, ease: ease.enter });
  const pick = c('pick');
  tl.tween(pick, 1, { at: voice.on(1, 'quiet'), dur: 0.6, ease: ease.move });
  tl.tween(pick, 0, { at: voice.on(1, 'milled'), dur: 0.6, ease: ease.move });
  const shuffle = c('shuffle');
  tl.tween(shuffle, 1, { at: voice.on(1, 'they#2') - 0.1, dur: 1.5, ease: ease.move });
  const same = c('same');
  tl.tween(same, 1, { at: voice.on(1, 'all'), dur: 0.5, ease: ease.enter });
  tl.tween(same, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });

  // line 2: four boards, one triangle
  const toGroup = c('toGroup');
  tl.tween(toGroup, 1, { at: voice.at(2), dur: 1.5, ease: ease.move });
  const tri = c('tri');
  tl.tween(tri, 1, { at: voice.on(2, 'one') - 0.05, dur: 2.8, ease: ease.draw });
  const four = c('four');
  tl.tween(four, 1, { at: voice.on(2, 'Not'), dur: 0.4, ease: ease.pop });
  const fourX = c('fourX');
  tl.tween(fourX, 1, { at: voice.on(2, 'marks'), dur: 0.4, ease: ease.enter });
  const fourOut = c('fourOut');
  tl.tween(fourOut, 1, { at: voice.on(2, 'One#2') - 0.1, dur: 0.5, ease: ease.move });
  const oneLbl = c('oneLbl');
  tl.tween(oneLbl, 1, { at: voice.on(2, 'One#2'), dur: 0.5, ease: ease.enter });
  tl.tween(oneLbl, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  const span = c('span');
  tl.tween(span, 1, { at: voice.on(2, 'spanning'), dur: 0.5, ease: ease.enter });
  tl.tween(span, 0, { at: voice.end(2), dur: 0.8, ease: ease.move });
  const countOut = c('countOut');
  tl.tween(countOut, 1, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.move });

  // line 3: apart, planed, stood up
  const apart = c('apart');
  tl.tween(apart, 1, { at: voice.on(3, 'apart') - 0.3, dur: 1.5, ease: ease.move });
  const plane = c('plane', -1);
  tl.set(plane, 0, voice.on(3, 'joint') - 0.1);
  tl.tween(plane, 1, { at: voice.on(3, 'joint') - 0.1, dur: 1.6, ease: ease.linear });
  tl.set(plane, -1, voice.on(3, 'joint') + 1.55);
  const stand = c('stand');
  tl.tween(stand, 1, { at: voice.on(3, 'stand'), dur: 0.9, ease: ease.move });
  const fragLbl = c('fragLbl');
  tl.tween(fragLbl, 1, { at: voice.on(3, 'Each'), dur: 0.5, ease: ease.enter });
  tl.tween(fragLbl, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  const fragBold = c('fragBold');
  tl.tween(fragBold, 1, { at: voice.on(3, 'fragment'), dur: 0.4, ease: ease.enter });
  tl.tween(fragBold, 0, { at: voice.at(4), dur: 0.6, ease: ease.move });

  // line 4: back to the bench, one turned round
  const back = c('back');
  tl.tween(back, 1, { at: voice.on(4, 'come') - 0.1, dur: 1.4, ease: ease.move });
  const spin = c('spin');
  tl.tween(spin, 1, { at: voice.on(4, 'turned'), dur: 1.0, ease: ease.move });
  const fit = c('fit');
  tl.tween(fit, 1, { at: voice.on(4, 'Every'), dur: 0.5, ease: ease.pop });
  const glint = c('glint', -1);
  tl.set(glint, 0, voice.on(4, 'grain'));
  tl.tween(glint, 1, { at: voice.on(4, 'grain'), dur: 1.3, ease: ease.linear });
  tl.set(glint, -1, voice.on(4, 'grain') + 1.3);
  const grainLbl = c('grainLbl');
  tl.tween(grainLbl, 1, { at: voice.on(4, 'grain'), dur: 0.5, ease: ease.enter });
  const glue = c('glue');
  tl.tween(glue, 1, { at: voice.on(4, 'glue-up'), dur: 1.1, ease: ease.draw });
  const stain = c('stain');
  tl.tween(stain, 1, { at: voice.on(4, 'finished') - 0.1, dur: 1.0, ease: ease.move });
  const l4Out = c('l4Out');
  tl.tween(l4Out, 1, { at: voice.at(5), dur: 0.5, ease: ease.move });

  // line 5: the triangle does not line up
  const unstain = c('unstain');
  tl.tween(unstain, 1, { at: voice.at(5), dur: 0.9, ease: ease.move });
  const gaps = c('gaps');
  tl.tween(gaps, 1, { at: voice.on(5, 'does'), dur: 0.5, ease: ease.pop });
  const alone = c('alone');
  tl.tween(alone, 1, { at: voice.on(5, 'mark') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(alone, 0, { at: voice.on(5, 'and') - 0.2, dur: 0.8, ease: ease.move });
  const aloneLbl = c('aloneLbl');
  tl.tween(aloneLbl, 1, { at: voice.on(5, 'means'), dur: 0.4, ease: ease.enter });
  tl.tween(aloneLbl, 0, { at: voice.on(5, 'and') - 0.1, dur: 0.4, ease: ease.move });
  const broken = c('broken');
  tl.tween(broken, 1, { at: voice.on(5, 'obviously'), dur: 0.5, ease: ease.pop });

  // line 6: turned back, lines meet; one glance, no tape
  const spinBack = c('spinBack');
  tl.tween(spinBack, 1, { at: voice.on(6, 'Turn'), dur: 1.1, ease: ease.move });
  const l5Out = c('l5Out');
  tl.tween(l5Out, 1, { at: voice.on(6, 'Turn'), dur: 0.5, ease: ease.move });
  const meet = c('meet');
  tl.tween(meet, 1, { at: voice.on(6, 'meet'), dur: 0.5, ease: ease.pop });
  tl.tween(meet, 0.35, { at: voice.end(6) + 0.2, dur: 0.8, ease: ease.move });
  const watch = c('watch');
  tl.tween(watch, 1, { at: voice.on(6, 'glance') - 0.4, dur: 0.4, ease: ease.enter });
  const watchRun = c('watchRun');
  tl.tween(watchRun, 1, { at: voice.on(6, 'glance') - 0.2, dur: 0.6, ease: ease.move });
  const tape = c('tape');
  tl.tween(tape, 1, { at: voice.on(6, 'without'), dur: 0.5, ease: ease.enter });
  const tapeX = c('tapeX');
  tl.tween(tapeX, 1, { at: voice.on(6, 'measuring'), dur: 0.4, ease: ease.pop });
  const tapeOut = c('tapeOut');
  tl.tween(tapeOut, 1, { at: voice.at(7), dur: 0.5, ease: ease.move });

  // line 7: every group its own triangle
  const shrink = c('shrink');
  tl.tween(shrink, 1, { at: voice.on(7, 'every') - 0.1, dur: 1.2, ease: ease.move });
  const watchCorner = c('watchCorner');
  tl.tween(watchCorner, 1, { at: voice.on(7, 'every') - 0.1, dur: 1.2, ease: ease.move });
  const watchOut = c('watchOut');
  tl.tween(watchOut, 1, { at: voice.end(7) + 0.1, dur: 0.5, ease: ease.move });
  const topLbl = c('topLbl');
  tl.tween(topLbl, 1, { at: voice.on(7, 'top'), dur: 0.4, ease: ease.enter });
  const bot = c('bot');
  tl.tween(bot, 1, { at: voice.on(7, 'compartment') - 0.1, dur: 0.8, ease: ease.move });
  const frm = c('frm');
  tl.tween(frm, 1, { at: voice.on(7, 'side') - 0.1, dur: 0.8, ease: ease.move });
  const jobs = ['marking', 'joinery', 'finishing', 'assembly'].map((w, i) => {
    const ch = c(`job${i}`);
    tl.tween(ch, 1, { at: voice.on(7, w) - 0.05, dur: 0.35, ease: ease.enter });
    return ch;
  });
  const l7Out = c('l7Out');
  tl.tween(l7Out, 1, { at: voice.at(8), dur: 0.6, ease: ease.move });

  // line 8: back to the four, into a wide panel
  const grow = c('grow');
  tl.tween(grow, 1, { at: voice.at(8), dur: 1.4, ease: ease.move });
  const panel = c('panel');
  tl.tween(panel, 1, { at: voice.on(8, 'wide') - 0.1, dur: 0.9, ease: ease.draw });
  const close = c('close');
  tl.tween(close, 1, { at: voice.on(8, 'wide'), dur: 1.3, ease: ease.move });
  const next = c('next');
  tl.tween(next, 1, { at: voice.on(8, 'panels'), dur: 0.6, ease: ease.enter });

  return {
    tl,
    ch: {
      life, table, lumber, comps, baskets, bottles, props, lumberCorner, lumberOut, fly, flyTop, flyLid, count, pick, shuffle, same,
      toGroup, tri, four, fourX, fourOut, oneLbl, span, countOut, apart, plane, stand, fragLbl, fragBold, back, spin, fit, glint,
      grainLbl, glue, stain, l4Out, unstain, gaps, alone, aloneLbl, broken, spinBack, l5Out, meet, watch, watchRun, tape, tapeX,
      tapeOut, shrink, watchCorner, watchOut, topLbl, bot, frm, l7Out, grow, panel, close, next,
    },
    jobs,
  };
}
const scene = buildScene();

const lerpPose = (a: Pose, b: Pose, u: number): Pose => ({
  cx: lerp(a.cx, b.cx, u),
  cy: lerp(a.cy, b.cy, u),
  len: lerp(a.len, b.len, u),
  wid: lerp(a.wid, b.wid, u),
  angle: lerp(a.angle, b.angle, u),
});

// ---------------------------------------------------------------------------------------------------------------
// Pieces of the picture.
// ---------------------------------------------------------------------------------------------------------------
function Basket({ x, y, s }: { x: number; y: number; s: number }) {
  if (s <= 0.01) return null;
  const w = 136;
  const h = 104;
  return (
    <g transform={`translate(${x},${y}) scale(${s}) translate(${-w / 2},${-h})`}>
      <path d={`M6,18 L${w - 6},18 L${w - 14},${h} L14,${h} Z`} fill="#b07a42" stroke="#6e4520" strokeWidth={3} />
      {[30, 46, 62, 78, 94].map((yy) => (
        <line key={yy} x1={8 + (yy / h) * 6} y1={yy} x2={w - 8 - (yy / h) * 6} y2={yy} stroke="#e0b277" strokeWidth={3} opacity={0.7} />
      ))}
      {[0.2, 0.4, 0.6, 0.8].map((f) => (
        <line key={f} x1={w * f} y1={20} x2={w * f + (f - 0.5) * -10} y2={h - 2} stroke="#7d4f25" strokeWidth={2.5} opacity={0.7} />
      ))}
      <rect x={0} y={10} width={w} height={14} rx={7} fill="#c98f52" stroke="#6e4520" strokeWidth={3} />
    </g>
  );
}
function Bottle({ x, y, s }: { x: number; y: number; s: number }) {
  if (s <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-22,0 L-22,-86 Q-22,-104 -8,-112 L-8,-138 L8,-138 L8,-112 Q22,-104 22,-86 L22,0 Z" fill={`url(#${ID}-glass)`} stroke="#1f4a35" strokeWidth={2.5} />
      <rect x={-9} y={-146} width={18} height={10} rx={2} fill="#7a5a3a" />
      <rect x={-22} y={-62} width={44} height={30} fill="#efe3c8" opacity={0.85} />
      <line x1={-13} y1={-96} x2={-13} y2={-10} stroke="#d8f5e2" strokeWidth={4} opacity={0.45} strokeLinecap="round" />
    </g>
  );
}
/** Two end-grain cross-sections, at the proportions of their nominal sizes (20 px an inch). */
function LumberEnds({ x, y, s, o }: { x: number; y: number; s: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <rect x={0} y={0} width={160} height={20} rx={2} fill={`url(#${ID}-end)`} stroke="#8f673b" strokeWidth={2.5} />
      <Label x={176} y={19} size={30} anchor="start">1×8</Label>
      <rect x={0} y={44} width={80} height={40} rx={2} fill={`url(#${ID}-end)`} stroke="#8f673b" strokeWidth={2.5} />
      <path d="M8,84 A40,30 0 0 1 72,84" fill="none" stroke="#b8894f" strokeWidth={1.5} />
      <path d="M20,84 A26,20 0 0 1 60,84" fill="none" stroke="#b8894f" strokeWidth={1.5} />
      <Label x={96} y={74} size={30} anchor="start">2×4</Label>
      <Label x={0} y={124} size={28} anchor="start" color={DIM} weight={600}>lumber</Label>
    </g>
  );
}
/** The eye that checks at a glance: it opens with `run`. */
function Eye({ x, y, s, run, o }: { x: number; y: number; s: number; run: number; o: number }) {
  if (o <= 0.01) return null;
  const h = 50 * Math.max(0.06, run);
  const lids = `M-78,0 Q0,${-h * 1.35} 78,0 Q0,${h * 1.35} -78,0 Z`;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <path d={lids} fill="#f3ede2" stroke="#c9cfd3" strokeWidth={6} strokeLinejoin="round" />
      <g transform={`scale(1 ${Math.max(0.06, run)})`}>
        <circle r={27} fill="#2f7f7a" stroke="#174643" strokeWidth={3} />
        <circle r={12} fill="#0b0907" />
        <circle cx={-8} cy={-9} r={5} fill="#ffffff" />
      </g>
    </g>
  );
}
function TapeMeasure({ x, y, o, crossed }: { x: number; y: number; o: number; crossed: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      <rect x={-70} y={-6} width={110} height={16} fill="#f0cf4a" stroke="#8a7420" strokeWidth={2} />
      {Array.from({ length: 10 }, (_, i) => (
        <line key={i} x1={-66 + i * 11} y1={-6} x2={-66 + i * 11} y2={i % 2 ? 0 : 4} stroke="#3a3010" strokeWidth={2} />
      ))}
      <rect x={20} y={-34} width={72} height={66} rx={14} fill="#3a3a3a" stroke="#9aa0a4" strokeWidth={3} />
      <circle cx={56} cy={-1} r={16} fill="#555" stroke="#9aa0a4" strokeWidth={2} />
      <Cross x={0} y={0} s={2.3} opacity={crossed} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const ch = scene.ch;
  const v = <T,>(c: ChannelRef<T>): T => s.get(c);
  const life = v(ch.life);
  const table = v(ch.table);
  const props = v(ch.props);
  const fly = v(ch.fly);
  const flyTop = v(ch.flyTop);
  const flyLid = v(ch.flyLid);
  const pick = v(ch.pick);
  const shuffle = v(ch.shuffle);
  const toGroup = v(ch.toGroup);
  const apart = v(ch.apart);
  const stand = v(ch.stand);
  const back = v(ch.back);
  const spin = v(ch.spin);
  const alone = v(ch.alone);
  const spinBack = v(ch.spinBack);
  const shrink = v(ch.shrink);
  const l7Out = v(ch.l7Out);
  const grow = v(ch.grow);
  const close = v(ch.close);
  const stain = v(ch.stain) * (1 - v(ch.unstain));
  const triP = v(ch.tri);
  const plane = v(ch.plane);
  const glint = v(ch.glint);
  const meet = v(ch.meet);
  const gaps = v(ch.gaps) * (1 - v(ch.l5Out));

  // ---- the sixteen parts, until they become planks in the grid
  const flyOf = (i: number) => (i === 14 ? flyTop : i === 15 ? flyLid : smooth(clamp(fly * 17 - i * 0.93, 0, 1) / 1));
  const partPose = (i: number): Pose => {
    const a = sketchPose(PARTS[i]);
    const f = flyOf(i);
    const g0 = slotPose(i);
    let p = lerpPose(a, g0, smooth(f));
    p.cy -= Math.sin(Math.PI * f) * 40;
    if (shuffle > 0) {
      const g1 = slotPose(SHUF[i]);
      p = lerpPose(p, g1, shuffle);
      p.cy += Math.sin(Math.PI * shuffle) * (i % 2 ? -26 : 26);
    }
    return p;
  };

  // ---- the four boards after they are chosen
  const groupX = (k: number, gap = GAP) => bxAt(k, gap);
  const boardPose = (k: number): { x: number; y: number; a: number; sc: number; lift: number } => {
    // drawn on
    let x = G1.x + groupX(k);
    let y = G1.y;
    let a = 90;
    let sc = 1;
    let lift = 0;
    // apart, and stood against the wall
    if (apart > 0) {
      const t = APART[k];
      x = lerp(x, t.x, apart);
      y = lerp(y, t.y - 14 * stand, apart);
      a = lerp(a, t.a + LEAN[k] * stand, apart);
      sc = lerp(1, 0.8, apart);
      lift = Math.sin(Math.PI * apart) * 0.8 + stand * 0.4;
    }
    // back on the bench; board 3 is held up while it turns round
    if (back > 0) {
      const hold = k === 2 ? 1 - smooth((spin - 0.65) / 0.35) : 0;
      x = lerp(x, G2.x + groupX(k), back);
      y = lerp(y, G2.y - 46 * hold, back);
      a = lerp(a, 90, back);
      sc = lerp(sc, 1 + 0.06 * hold, back);
      lift = lerp(lift, hold, back);
    }
    if (k === 2) {
      a += 180 * spin;
      if (alone > 0) {
        x = lerp(x, ALONE.x, alone);
        y = lerp(y, ALONE.y, alone);
        sc = lerp(sc, 0.82, alone);
        lift = Math.max(lift, alone);
      }
      a -= 180 * spinBack;
      const up = Math.sin(Math.PI * spinBack);
      y -= 40 * up;
      lift = Math.max(lift, up);
    }
    // shrink to the left third, then grow back and close up
    if (shrink > 0 || grow > 0) {
      const gx = lerp(lerp(G2.x, SMALL_A.x, shrink), G2.x, grow);
      const gy = lerp(lerp(G2.y, SMALL_A.y, shrink), G2.y, grow);
      const gk = lerp(lerp(1, SMALL_A.k, shrink), 1, grow);
      x = gx + groupX(k, 30 * smooth(grow * 1.4) * (1 - close)) * gk;
      y = gy;
      sc = gk;
    }
    return { x, y, a, sc, lift };
  };

  const groupVisible = toGroup > 0;
  const gridVisible = toGroup < 1;

  // ---- words
  const lumberO = v(ch.lumber) * (1 - v(ch.lumberOut));
  const lc = v(ch.lumberCorner);
  const countIn = v(ch.count);
  const countOut = v(ch.countOut);
  const cx = lerp(1010, 160, toGroup);
  const cy = lerp(150, 96, toGroup);
  const ck = lerp(1, 0.55, toGroup);
  const drift = 1;
  const sway = Math.sin(life * Math.PI * 2 * 5);

  return (
    <g>
      <Defs id={ID} />
      <Spot id={ID} cx={640 + sway * 60} cy={330} />
      <g transform={`translate(640,330) scale(${drift}) translate(-640,-330)`}>
        {/* ---------------- line 0: the table, and line 1: its parts ---------------- */}
        {gridVisible && (
          <g>
            {/* compartments glow */}
            {v(ch.comps) > 0.01 && (
              <g opacity={v(ch.comps)}>
                <rect x={366} y={166} width={348} height={132} rx={6} fill="#ffcf8a" opacity={0.14} stroke="#ffcf8a" strokeWidth={3} />
                <rect x={366} y={322} width={348} height={146} rx={6} fill="#ffcf8a" opacity={0.14} stroke="#ffcf8a" strokeWidth={3} />
              </g>
            )}
            {DRAW_ORDER.map((i) => {
              const p = partPose(i);
              const appear = clamp(table * 2.2 - (1 - (PARTS[i].y + PARTS[i].h) / 540) * 1.2, 0, 1);
              const f = flyOf(i);
              const isGroup = GROUP.indexOf(i);
              let o = appear;
              let px = p.cx;
              let py = p.cy;
              if (toGroup > 0 && isGroup < 0) {
                o *= 1 - smooth(toGroup * 1.6);
                px = 640 + (p.cx - 640) * (1 + 0.5 * toGroup);
                py = 330 + (p.cy - 330) * (1 + 0.5 * toGroup);
              }
              if (isGroup >= 0 && toGroup > 0) return null;
              const lifted = i === PICK ? pick : 0;
              return (
                <Plank
                  key={i}
                  id={ID}
                  cx={px}
                  cy={py - lifted * 30}
                  len={p.len * (1 + 0.06 * lifted)}
                  wid={p.wid * (1 + 0.06 * lifted)}
                  angle={p.angle}
                  seed={i + 3}
                  opacity={o}
                  shade={PARTS[i].shade * (1 - smooth(f))}
                  lift={lifted}
                />
              );
            })}
            {/* baskets and bottles */}
            <g opacity={1 - props}>
              <Basket x={455} y={298} s={v(ch.baskets) * (1 - props)} />
              <Basket x={625} y={298} s={v(ch.baskets) * (1 - props)} />
              <Bottle x={455} y={468} s={v(ch.bottles) * (1 - props)} />
              <Bottle x={540} y={468} s={v(ch.bottles) * (1 - props)} />
              <Bottle x={625} y={468} s={v(ch.bottles) * (1 - props)} />
            </g>
            {/* their names */}
            {v(ch.baskets) > 0.01 && props < 1 && (
              <g opacity={smooth(v(ch.baskets)) * (1 - props)}>
                <line x1={712} y1={250} x2={842} y2={250} stroke={DIM} strokeWidth={2.5} />
                <Label x={856} y={262} size={34} anchor="start">2 baskets</Label>
              </g>
            )}
            {v(ch.bottles) > 0.01 && props < 1 && (
              <g opacity={smooth(v(ch.bottles)) * (1 - props)}>
                <line x1={668} y1={410} x2={842} y2={410} stroke={DIM} strokeWidth={2.5} />
                <Label x={856} y={422} size={34} anchor="start">bottles</Label>
              </g>
            )}
          </g>
        )}
        {/* the four boards in the group, once chosen */}
        {gridVisible &&
          toGroup > 0 &&
          GROUP.map((i, k) => {
            const p0 = partPose(i);
            const target: Pose = { cx: G1.x + groupX(k), cy: G1.y, len: BL, wid: BW, angle: 90 };
            const p = lerpPose(p0, target, toGroup);
            if (toGroup >= 1) return null;
            return <Plank key={`m${k}`} id={ID} cx={p.cx} cy={p.cy} len={p.len} wid={p.wid} angle={p.angle} seed={i + 3} />;
          })}

        {/* ---------------- the group of four ---------------- */}
        {toGroup >= 1 && (
          <g opacity={1}>
            {/* other groups (line 7) */}
            <OtherGroups bot={v(ch.bot) * (1 - l7Out)} frm={v(ch.frm) * (1 - l7Out)} />
            {(() => {
              const poses = [0, 1, 2, 3].map(boardPose);
              const order = [0, 1, 3, 2];
              return order.map((k) => {
                const b = poses[k];
                const boldW = 10 + 4 * v(ch.fragBold);
                const tone = k === 2 ? 0.55 : 0.8;
                return (
                  <g key={k} transform={`translate(${b.x.toFixed(1)},${b.y.toFixed(1)}) scale(${b.sc.toFixed(3)})`}>
                    <Plank
                      id={ID}
                      cx={0}
                      cy={0}
                      len={BL}
                      wid={BW}
                      angle={b.a}
                      seed={GROUP[k] + 3}
                      lift={b.lift}
                      sheen={plane >= 0 ? plane : glint >= 0 ? glint : -1}
                    >
                      <MarkSegs segs={FRAG[k]} draw={1} w={boldW} opacity={triP >= 1 ? 1 : 0} />
                      {stain > 0.01 && <rect x={-BL / 2} y={-BW / 2} width={BL} height={BW} rx={3} fill={STAIN} opacity={stain * tone} />}
                    </Plank>
                  </g>
                );
              });
            })()}
            {/* while it is being drawn, the triangle is one stroke across the group */}
            {triP > 0 && triP < 1 && (
              <path d={trianglePath(TRI, triP)} transform={`translate(${G1.x},${G1.y})`} fill="none" stroke={MARK} strokeWidth={10} strokeLinejoin="miter" />
            )}
            <GroupMarks s={s} />
          </g>
        )}
        {/* the drawn-on stroke while boards are still morphing (never: the triangle starts after toGroup) */}
      </g>

      {/* ---------------- words that stay put ---------------- */}
      <LumberEnds x={lerp(870, 52, lc)} y={lerp(66, 48, lc)} s={lerp(1, 0.75, lc)} o={lumberO} />
      {countIn > 0.01 && countOut < 1 && (
        <g transform={`translate(${cx},${cy}) scale(${ck})`} opacity={countIn * (1 - countOut)}>
          <text textAnchor="middle" fontFamily={FONT} fontSize={40} fill={INK} fontWeight={800} stroke="#0b0907" strokeOpacity={0.55} strokeWidth={6} paintOrder="stroke">
            <tspan fontSize={40} fontWeight={600} fill={DIM}>about </tspan>
            <tspan fontSize={92}>16</tspan>
            <tspan fontSize={40} fontWeight={600} fill={DIM}> pieces</tspan>
          </text>
        </g>
      )}
      <Label x={1010} y={208} size={32} color={DIM} weight={600} opacity={v(ch.same)}>
        they all look the same
      </Label>
      {/* meet glow */}
      {meet > 0.01 && toGroup >= 1 && shrink < 1 && (
        <path d={trianglePath(TRI, 1)} transform={`translate(${G2.x},${G2.y})`} fill="none" stroke={GOOD_LIT} strokeWidth={22} opacity={0.3 * meet * (1 - shrink)} strokeLinejoin="round" />
      )}
      <Eye
        x={lerp(1050, 1182, v(ch.watchCorner))}
        y={lerp(188, 92, v(ch.watchCorner))}
        s={lerp(1, 0.5, v(ch.watchCorner)) * (0.7 + 0.3 * v(ch.watch))}
        run={v(ch.watchRun)}
        o={v(ch.watch) * (1 - v(ch.watchOut))}
      />
      <Label
        x={lerp(1050, 1138, v(ch.watchCorner))}
        y={lerp(300, 102, v(ch.watchCorner))}
        size={lerp(38, 28, v(ch.watchCorner))}
        anchor={v(ch.watchCorner) > 0.5 ? 'end' : 'middle'}
        opacity={smooth(v(ch.watchRun) * 3) * (1 - v(ch.watchOut))}
      >
        one glance
      </Label>
      <TapeMeasure x={1040} y={392} o={v(ch.tape) * (1 - v(ch.tapeOut))} crossed={v(ch.tapeX)} />
      <Label x={1050} y={472} size={30} opacity={v(ch.tapeX) * (1 - v(ch.tapeOut))}>
        no measuring
      </Label>
      {/* line 7: names and jobs */}
      <Label x={SMALL_A.x} y={402} size={30} opacity={v(ch.topLbl) * (1 - l7Out)}>
        top
      </Label>
      <Label x={BOT.x} y={402} size={30} opacity={v(ch.bot) * (1 - l7Out)}>
        compartment bottoms
      </Label>
      <Label x={FRM.x} y={402} size={30} opacity={v(ch.frm) * (1 - l7Out)}>
        side frames
      </Label>
      {['marking', 'joinery', 'finishing', 'assembly'].map((w, i) => (
        <Label key={w} x={340 + i * 200} y={476} size={34} color={MARK_LIT} opacity={s.get(scene.jobs[i]) * (1 - l7Out)}>
          {w}
        </Label>
      ))}
      {v(ch.panel) > 0.01 && (
        <rect
          x={G2.x - 2 * BW - 14}
          y={G2.y - BL / 2 - 14}
          width={4 * BW + 28}
          height={BL + 28}
          rx={10}
          fill="none"
          stroke={INK}
          strokeWidth={4}
          strokeDasharray="18 12"
          pathLength={1000}
          strokeDashoffset={0}
          opacity={0.9 * v(ch.panel)}
        />
      )}
      <Label x={1065} y={300} size={34} opacity={v(ch.next)}>
        next:
      </Label>
      <Label x={1065} y={346} size={34} opacity={v(ch.next)}>
        wide panels
      </Label>
    </g>
  );
}

/** Marks, ticks, gaps and words around the group of four. */
function GroupMarks({ s }: { s: SceneState }) {
  const ch = scene.ch;
  const v = <T,>(c: ChannelRef<T>): T => s.get(c);
  const four = v(ch.four) * (1 - v(ch.fourOut));
  const fourX = v(ch.fourX);
  const oneLbl = v(ch.oneLbl);
  const span = v(ch.span);
  const apart = v(ch.apart);
  const back = v(ch.back);
  const fit = v(ch.fit) * (1 - v(ch.l4Out));
  const glue = v(ch.glue) * (1 - v(ch.unstain));
  const gaps = v(ch.gaps) * (1 - v(ch.l5Out));
  const broken = v(ch.broken) * (1 - v(ch.l5Out));
  const alone = v(ch.alone);
  const shrink = v(ch.shrink);
  const life = v(ch.life);
  const pulse = 0.75 + 0.25 * Math.sin(life * Math.PI * 2 * 60);
  return (
    <g>
      {/* four little marks, one a board, crossed out */}
      {four > 0.01 && apart < 0.01 &&
        [0, 1, 2, 3].map((k) => {
          const x = G1.x + BXS[k];
          const y = G1.y - 178;
          return (
            <g key={k} opacity={four}>
              <path d={`M${x - 16},${y - 8} L${x - 4},${y + 10} L${x + 18},${y - 14}`} fill="none" stroke={MARK} strokeWidth={6} strokeLinecap="round" />
              <Cross x={x} y={y} s={1} opacity={fourX} ring={false} />
            </g>
          );
        })}
      {/* one mark */}
      {span > 0.01 && apart < 0.01 && (
        <path d={trianglePath(TRI, 1)} transform={`translate(${G1.x},${G1.y})`} fill="none" stroke={MARK_LIT} strokeWidth={22} opacity={0.28 * span} strokeLinejoin="round" />
      )}
      <Label x={1075} y={300} size={36} opacity={oneLbl}>
        one mark,
      </Label>
      <Label x={1075} y={346} size={36} opacity={oneLbl}>
        four boards
      </Label>
      <Label x={640} y={86} size={34} opacity={v(ch.fragLbl)}>
        each board keeps a fragment
      </Label>
      {/* seams fit; glue */}
      {back > 0.5 && shrink < 0.01 &&
        [0, 1, 2].map((j) => {
          const x = G2.x + (j - 1) * (BW + GAP);
          return (
            <g key={j}>
              {glue > 0.01 && <line x1={x} y1={G2.y - BL / 2 + 6} x2={x} y2={G2.y - BL / 2 + 6 + (BL - 12) * glue} stroke={GLUE} strokeWidth={7} strokeLinecap="round" opacity={0.95 * (1 - v(ch.unstain))} />}
              <Tick x={x} y={G2.y + 100} s={1} opacity={fit} />
            </g>
          );
        })}
      <Label x={900} y={432} size={34} anchor="start" opacity={fit}>
        edges fit
      </Label>
      <Label x={900} y={260} size={34} anchor="start" opacity={v(ch.grainLbl) * (1 - v(ch.l4Out))}>
        grain looks fine
      </Label>
      {/* where the lines should meet board 3 */}
      {gaps > 0.01 &&
        GAP_PTS.map((p, i) => (
          <g key={i} opacity={gaps}>
            <circle cx={G2.x + p[0]} cy={G2.y + p[1]} r={26} fill={`url(#${ID}-glowR)`} opacity={pulse} />
            <circle cx={G2.x + p[0]} cy={G2.y + p[1]} r={15} fill="none" stroke={BAD_LIT} strokeWidth={4.5} />
          </g>
        ))}
      <Label x={1072} y={96} size={30} opacity={v(ch.aloneLbl) * smooth(alone * 1.5)}>
        alone: just two strokes
      </Label>
      <Cross x={1060} y={290} s={2.6} opacity={broken} />
      <Label x={1060} y={400} size={36} color={BAD_LIT} opacity={broken}>
        together: broken
      </Label>
    </g>
  );
}

/** The compartment bottoms and the side frame, each with its own triangle. */
function OtherGroups({ bot, frm }: { bot: number; frm: number }) {
  const botBoards = [-1, 0, 1].map((k) => ({ x: BOT.x + k * 70, y: BOT.y }));
  const tb: Pt[] = [
    [BOT.x, BOT.y - 82],
    [BOT.x + 92, BOT.y + 80],
    [BOT.x - 92, BOT.y + 80],
  ];
  const legs = [-86, 86].map((d) => ({ x: FRM.x + d, y: FRM.y }));
  const tf: Pt[] = [
    [FRM.x, FRM.y - 100],
    [FRM.x + 100, FRM.y + 82],
    [FRM.x - 100, FRM.y + 82],
  ];
  return (
    <g>
      <defs>
        <clipPath id={`${ID}-clipB`}>
          {botBoards.map((b, i) => (
            <rect key={i} x={b.x - 33} y={b.y - 108} width={66} height={216} />
          ))}
        </clipPath>
        <clipPath id={`${ID}-clipF`}>
          {legs.map((b, i) => (
            <rect key={i} x={b.x - 18} y={b.y - 110} width={36} height={220} />
          ))}
          <rect x={FRM.x - 68} y={FRM.y - 104} width={136} height={30} />
          <rect x={FRM.x - 68} y={FRM.y + 62} width={136} height={30} />
        </clipPath>
      </defs>
      {bot > 0.01 && (
        <g opacity={smooth(bot * 1.5)} transform={`translate(${(1 - bot) * 260},0)`}>
          {botBoards.map((b, i) => (
            <Plank key={i} id={ID} cx={b.x} cy={b.y} len={216} wid={66} angle={90} seed={40 + i} />
          ))}
          <path d={trianglePath(tb, 1)} fill="none" stroke={MARK} strokeWidth={8} clipPath={`url(#${ID}-clipB)`} />
        </g>
      )}
      {frm > 0.01 && (
        <g opacity={smooth(frm * 1.5)} transform={`translate(${(1 - frm) * 260},0)`}>
          {legs.map((b, i) => (
            <Plank key={i} id={ID} cx={b.x} cy={b.y} len={220} wid={36} angle={90} seed={50 + i} />
          ))}
          <Plank id={ID} cx={FRM.x} cy={FRM.y - 89} len={136} wid={30} seed={55} />
          <Plank id={ID} cx={FRM.x} cy={FRM.y + 77} len={136} wid={30} seed={56} />
          <path d={trianglePath(tf, 1)} fill="none" stroke={MARK} strokeWidth={8} clipPath={`url(#${ID}-clipF)`} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
