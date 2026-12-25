// Where They Look, chapter 4: model after model drops a cyan marker onto the reply and most miss the amber line;
// at the end the same reply is reordered so the line that matters sits on top.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  CARD,
  COL,
  CYAN,
  DIM,
  Eye,
  FONT,
  Gauge,
  INK,
  LEN,
  Label,
  MARK_X,
  MUTED,
  Marker,
  Motes,
  N,
  REPLY,
  ROSE,
  Reply,
  SHEET_C,
  bar,
  clamp,
  lerp,
  mix,
  placeAt,
  rowMid,
  rowY,
  rr,
  stag,
} from './cast';
import type { BarState } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'where-they-look-4';

/** the answered line: line 3, squeezed shorter as in chapter 2 */
const ANS = 2;
const ANS_LEN = 0.55;
const LAST = N - 1;

// eight models, six families (tints), each landing somewhere near line 3
const TINTS = ['#5ad1ff', '#5ad1ff', '#7fc4ff', '#46dfd6', '#9fdcff', '#9fdcff', '#6aa6ff', '#b8eeff'];
const ROW = { x: 854, y: 300, dx: 50 };
const LAND = [2, 1, 3, 2, 4, 3, 1, 2];
const slotOf = (land: number[]) => land.map((b, k) => land.slice(0, k).filter((x) => x === b).length);
const LAND_SLOT = slotOf(LAND);

// lines 1 and 2: every gauge is full-scale 0 to 100
const G = { x: 760, w: 470, h: 30 };
const GY = { models: 140, all: 298, mid: 390 };
const gx = (v: number) => G.x + (G.w * v) / 100;

// one family, four versions (Table C.4): each line on its own scale, so both are seen at their true shape
const VER_X = [842, 962, 1082, 1200];
const CAP = [280.04, 284.99, 300.64, 319.91].map((v) => 250 - ((v - 270) / 60) * 90);
const ACC = [46.82, 46.36, 50.68, 46.14].map((v) => 420 - ((v - 40) / 16) * 90);
const linePath = (ys: number[]) => ys.map((y, k) => `${k ? 'L' : 'M'}${VER_X[k]},${y.toFixed(1)}`).join(' ');

// fine-tuning: example turns drop into a press
const PRESS = { x: 1030, y: 222 };
const STACK = { x: 716, y: 116 };
/** each example's answered line (lines 2, 4, 5 and 3 of six, never the last) */
const EXAMPLES = [1, 3, 4, 2];
/** the example cards are drawn large: 1.4 × 112 = 157 px wide */
const CARD_K = 1.4;
const MINI = { w: 112, h: 90, rows: 6, len: [0.86, 0.7, 0.92, 0.62, 0.8, 0.5] };
const GY4 = 452;
const TUNED = { inX: 905, outX: 1184, y: PRESS.y };

/** change in mid-reply Hit@1 against no memory, points (Table C.11): eleven frameworks, then OpenClaw */
const MEM = [1.18, 0.82, 0.77, 0.77, 0.67, 0.62, 0.51, 0.46, 0.41, 0.05, -0.1];
const OPENCLAW = -4.94;
const SCL = { x0: 400, x1: 1220, y: 330, lo: -5.5, hi: 5.5, r: 7 };
const sx = (v: number) => SCL.x0 + ((v - SCL.lo) / (SCL.hi - SCL.lo)) * (SCL.x1 - SCL.x0);
/** the eleven dots stacked where they would overlap */
const MEM_Y = (() => {
  const placed: { x: number; l: number }[] = [];
  return MEM.map((v) => {
    const x = sx(v);
    let l = 0;
    while (placed.some((p) => p.l === l && Math.abs(p.x - x) < 2 * SCL.r + 2)) l++;
    placed.push({ x, l });
    return SCL.y - SCL.r - 3 - l * (2 * SCL.r + 2);
  });
})();
/** the twelve notebooks, drawn 30 px wide */
const NOTE = { x: 66, y: 424, dx: 40, k: 1 };
const MEM_HOME = { x: 192, y: 236, k: 0.44 };

// the closing scatter: many guesses, few on line 3
const SCATTER = [0, 1, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 3];
const SCATTER_SLOT = slotOf(SCATTER);
/** writing code: one faint code-editor tint, and the indents of code */
const CODE_TINT = '#a6d9b8';
const INDENT = [0, 1, 1, 2, 2, 1, 0, 1, 2, 2, 1, 0];
/** where the small model's wrong pick lands when the answer is the last line */
const WRONG = 6;
const SLOT_X = 716;

/** each example card's flight as a share of the feed: one after another, the last landing at the end */
const FEED_SPAN = 0.34;
const FEED_STEP = (1 - FEED_SPAN) / 3;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const enter = ch('enter');
  const nums = ch('nums', 1);
  const row = ch('row');
  const fam = ch('fam');
  const n8 = ch('n8');
  const n6 = ch('n6');
  const allT = ch('allT');
  const midT = ch('midT');
  const mid = ch('mid');
  const drop = ch('drop');
  const g1Op = ch('g1Op');
  const g1 = ch('g1');
  const n46 = ch('n46');
  const shrinkM = ch('shrinkM');
  const rule = ch('rule');
  const divider = ch('divider');
  const g2Op = ch('g2Op');
  const g2 = ch('g2');
  const byDef = ch('byDef');
  const modelsOut = ch('modelsOut');
  const verOp = ch('verOp');
  const ver = ch('ver');
  const capName = ch('capName');
  const cap = ch('cap');
  const capUp = ch('capUp');
  const accName = ch('accName');
  const acc = ch('acc');
  const accNo = ch('accNo');
  const pressOp = ch('pressOp');
  const feed = ch('feed');
  const press = ch('press');
  const tunedOp = ch('tunedOp');
  const tx = ch('tx');
  const sharp = ch('sharp');
  const smallLbl = ch('smallLbl');
  const g4Op = ch('g4Op');
  const g4 = ch('g4');
  const n52 = ch('n52');
  const trainOp = ch('trainOp');
  const trainTag = ch('trainTag');
  const lastAmb = ch('lastAmb');
  const hopT = ch('hopT');
  const wrong = ch('wrong');
  const slots = ch('slots');
  const slotLbl = ch('slotLbl');
  const tools = ch('tools');
  const broken = ch('broken');
  const blank = ch('blank');
  const memShrink = ch('memShrink');
  const books = ch('books');
  const n12 = ch('n12');
  const scale = ch('scale');
  const dots = ch('dots');
  const band = ch('band');
  const claw = ch('claw');
  const eye = ch('eye');
  const eyeX = ch('eyeX');
  const code = ch('code');
  const codeLbl = ch('codeLbl');
  const scatter = ch('scatter');
  const notYet = ch('notYet');
  const second = ch('second');
  const slot = ch('slot');
  const firstLbl = ch('firstLbl');
  const firstTag = ch('firstTag');
  const hingeTag = ch('hingeTag');
  const midCap4 = ch('midCap4');
  const n310 = ch('n310');
  const rise = ch('rise');
  const dimRest = ch('dimRest');
  const now = ch('now');
  const refs = ch('refs');
  const out = (cs: ReturnType<typeof ch>[], at: number, dur = 0.6) => {
    for (const c of cs) tl.tween(c, 0, { at, dur, ease: ease.move });
  };

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — eight models, six families; tested on all turns and on mid-reply turns
  tl.tween(enter, 1, { at: 0, dur: 1.3, ease: ease.move });
  tl.tween(row, 1, { at: voice.on(0, 'eight'), dur: 1.0, ease: ease.enter });
  tl.tween(n8, 1, { at: voice.on(0, 'eight'), dur: 0.5, ease: ease.enter });
  tl.tween(fam, 1, { at: voice.on(0, 'six'), dur: 0.8, ease: ease.enter });
  tl.tween(n6, 1, { at: voice.on(0, 'six'), dur: 0.5, ease: ease.enter });
  tl.tween(allT, 1, { at: voice.on(0, 'all'), dur: 0.5, ease: ease.enter });
  tl.tween(midT, 1, { at: voice.on(0, 'mid-reply'), dur: 0.5, ease: ease.enter });
  tl.tween(mid, 1, { at: voice.on(0, 'before'), dur: 0.9, ease: ease.draw });

  // 1 — on mid-reply turns, the first guess was right less than 46 times in 100, for all eight
  const tG = voice.on(1, 'mid-reply');
  // the last beat's labels leave as the gauge arrives; the line numbers go too, to keep the stage calm
  out([n8, n6, fam, allT, midT, nums], tG - 0.3, 0.5);
  tl.tween(g1Op, 1, { at: tG, dur: 0.5, ease: ease.enter });
  tl.tween(g1, 45.71, { at: voice.on(1, '46') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(n46, 1, { at: voice.on(1, '46'), dur: 0.4, ease: ease.enter });
  // "first guess" is chapter 2's "top pick": one ranked group, which can name several lines
  tl.tween(firstTag, 1, { at: voice.on(1, 'first guess'), dur: 0.4, ease: ease.enter });
  const tEvery = voice.on(1, 'every');
  tl.tween(mid, 0, { at: tEvery - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(drop, 1, { at: tEvery, dur: 1.6, ease: ease.linear });

  // 2 — a fixed rule, always the last line: over half of all turns, and none of the mid-reply ones, by definition
  const tFix = voice.on(2, 'fixed');
  tl.tween(shrinkM, 1, { at: tFix - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(divider, 1, { at: tFix + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(rule, 1, { at: voice.on(2, 'always'), dur: 0.9, ease: ease.move });
  const tHalf = voice.on(2, 'just');
  tl.tween(g2Op, 1, { at: tHalf, dur: 0.4, ease: ease.enter });
  tl.tween(g2, 54.59, { at: tHalf, dur: 1.0, ease: ease.move });
  tl.tween(byDef, 1, { at: voice.on(2, 'by'), dur: 0.4, ease: ease.enter });

  // 3 — four versions of one family: general capability kept rising, mid-reply accuracy didn't
  const t3 = voice.at(3);
  out([g1Op, n46, shrinkM, rule, divider, g2Op, byDef, firstTag], t3);
  tl.tween(modelsOut, 1, { at: t3, dur: 0.6, ease: ease.move });
  tl.tween(verOp, 1, { at: voice.on(3, 'four'), dur: 0.5, ease: ease.enter });
  tl.tween(ver, 1, { at: voice.on(3, 'four'), dur: 1.4, ease: ease.linear });
  tl.tween(capName, 1, { at: voice.on(3, 'general'), dur: 0.5, ease: ease.enter });
  tl.tween(cap, 1, { at: voice.on(3, 'kept'), dur: 1.0, ease: ease.draw });
  tl.tween(capUp, 1, { at: voice.on(3, 'rising'), dur: 0.5, ease: ease.enter });
  tl.tween(accName, 1, { at: voice.on(3, 'mid-reply'), dur: 0.5, ease: ease.enter });
  tl.tween(acc, 1, { at: voice.on(3, 'accuracy'), dur: 0.9, ease: ease.draw });
  tl.tween(accNo, 1, { at: voice.on(3, "didn't"), dur: 0.4, ease: ease.enter });

  // 4 — fine-tuning: three example turns drop into the press; the small model comes out and climbs 22 to 52
  const t4 = voice.at(4);
  tl.tween(verOp, 0, { at: t4, dur: 0.6, ease: ease.move });
  const tFine = voice.on(4, 'fine-tuning');
  tl.tween(pressOp, 1, { at: tFine - 0.5, dur: 0.5, ease: ease.enter });
  const tEx = tFine + 0.1;
  const FEED = voice.on(4, 'job') + 0.3 - tEx;
  tl.tween(feed, 1, { at: tEx, dur: FEED, ease: ease.linear });
  for (let k = 0; k < EXAMPLES.length; k++) {
    const t = tEx + FEED * (k * FEED_STEP + FEED_SPAN * 0.8);
    tl.tween(press, 1, { at: t - 0.12, dur: 0.18, ease: ease.move });
    tl.tween(press, 0, { at: t + 0.1, dur: 0.25, ease: ease.move });
  }
  const tSmall = voice.on(4, 'small model');
  // the marker passes through the press as the last example goes in, so it is out, and named, on "small model"
  const tPass = tSmall - 1.0;
  tl.tween(tunedOp, 1, { at: tPass - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tx, 1, { at: tPass, dur: 1.0, ease: ease.move });
  tl.tween(press, 1, { at: tPass + 0.35, dur: 0.18, ease: ease.move });
  tl.tween(press, 0, { at: tPass + 0.6, dur: 0.3, ease: ease.move });
  tl.tween(sharp, 1, { at: tPass + 0.6, dur: 0.4, ease: ease.pop });
  tl.tween(smallLbl, 1, { at: tSmall, dur: 0.4, ease: ease.enter });
  tl.tween(g4Op, 1, { at: voice.on(4, '22'), dur: 0.4, ease: ease.enter });
  tl.tween(g4, 22.01, { at: voice.on(4, '22'), dur: 0.6, ease: ease.enter });
  tl.tween(g4, 52.34, { at: voice.on(4, '52'), dur: 1.0, ease: ease.move });
  tl.tween(n52, 1, { at: voice.on(4, '52'), dur: 0.3, ease: ease.enter });
  tl.tween(midCap4, 1, { at: voice.on(4, 'mid-reply turns'), dur: 0.4, ease: ease.enter });

  // 5 — the price: trained only on mid-reply turns, it almost never picks the last line, and almost never makes a valid tool call
  const t5 = voice.at(5);
  tl.tween(pressOp, 0, { at: t5, dur: 0.6, ease: ease.move });
  const tTrained = voice.on(5, 'trained');
  out([g4Op, n52, smallLbl, midCap4], tTrained - 0.2, 0.5);
  tl.tween(trainOp, 1, { at: tTrained, dur: 0.6, ease: ease.enter });
  tl.tween(trainTag, 1, { at: voice.on(5, 'only'), dur: 0.4, ease: ease.enter });
  const tAlmost = voice.on(5, 'almost');
  tl.tween(lastAmb, 1, { at: tAlmost - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(hopT, 1, { at: tAlmost, dur: 0.7, ease: ease.move });
  tl.tween(wrong, 1, { at: voice.on(5, 'never'), dur: 0.4, ease: ease.pop });
  tl.tween(slots, 1, { at: voice.on(5, 'picked'), dur: 0.9, ease: ease.linear });
  tl.tween(slotLbl, 1, { at: voice.on(5, 'last'), dur: 0.4, ease: ease.enter });
  out([trainOp, trainTag], voice.on(5, 'and'), 0.5);
  tl.tween(tools, 1, { at: voice.on(5, 'calling'), dur: 0.5, ease: ease.enter });
  tl.tween(broken, 1, { at: voice.on(5, 'almost never made'), dur: 1.0, ease: ease.move });

  // 6 — a dozen memory systems: most move the score under 1.5 points; OpenClaw lowers it
  const t6 = voice.at(6);
  out([tools, broken, tunedOp, wrong, slots, slotLbl, lastAmb], t6, 0.5);
  tl.tween(blank, 1, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(memShrink, 1, { at: t6 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(books, 1, { at: voice.on(6, 'dozen'), dur: 1.3, ease: ease.linear });
  tl.tween(n12, 1, { at: voice.on(6, 'dozen'), dur: 0.5, ease: ease.enter });
  const tUnder = voice.on(6, 'under');
  tl.tween(scale, 1, { at: tUnder - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(band, 1, { at: tUnder, dur: 0.5, ease: ease.enter });
  tl.tween(dots, 1, { at: tUnder, dur: 1.1, ease: ease.linear });
  tl.tween(claw, 1, { at: voice.on(6, 'OpenClaw'), dur: 0.8, ease: ease.move });

  // 7 — limits: inferred, not eye-tracked; mostly code
  const t7 = voice.at(7);
  out([books, scale, n12, band, claw], t7, 0.5);
  tl.tween(memShrink, 0, { at: t7 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(blank, 0, { at: t7 + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(eye, 1, { at: voice.on(7, 'inferred'), dur: 0.5, ease: ease.enter });
  tl.tween(eyeX, 1, { at: voice.on(7, 'not'), dur: 0.7, ease: ease.draw });
  tl.tween(code, 1, { at: voice.on(7, 'writing'), dur: 0.7, ease: ease.move });
  tl.tween(codeLbl, 1, { at: voice.on(7, 'writing'), dur: 0.4, ease: ease.enter });

  // 8 — not reliably, yet: the right line is in the list, not first
  const t8 = voice.at(8);
  out([eye, eyeX, code, codeLbl], t8);
  tl.tween(scatter, 1, { at: voice.on(8, 'answer'), dur: 1.4, ease: ease.linear });
  tl.tween(notYet, 1, { at: voice.on(8, 'not'), dur: 0.5, ease: ease.pop });
  tl.tween(second, 1, { at: voice.on(8, 'somewhere'), dur: 0.5, ease: ease.pop });
  tl.tween(slot, 1, { at: voice.on(8, 'put'), dur: 0.4, ease: ease.enter });
  tl.tween(firstLbl, 1, { at: voice.on(8, 'put'), dur: 0.4, ease: ease.enter });
  // chapter 3's fix needs exactly this first place
  tl.tween(hingeTag, 1, { at: voice.on(8, 'put it first'), dur: 0.4, ease: ease.enter });

  // 9 — picture a reply like that report, with the line you need on top
  const t9 = voice.at(9);
  out([scatter, notYet, second, firstLbl, slot, hingeTag], t9);
  tl.tween(n310, 1, { at: voice.on(9, 'report'), dur: 0.5, ease: ease.enter });
  tl.tween(rise, 1, { at: voice.on(9, 'line'), dur: 1.2, ease: ease.move });
  tl.tween(now, 1, { at: voice.on(9, 'right'), dur: 0.6, ease: ease.enter });
  tl.tween(refs, 1, { at: voice.on(9, 'right') + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(dimRest, 1, { at: voice.on(9, 'look'), dur: 0.7, ease: ease.move });

  return {
    tl, cam, life, enter, nums, row, fam, n8, n6, allT, midT, mid, drop, g1Op, g1, n46, shrinkM, rule, divider, g2Op, g2,
    byDef, modelsOut, verOp, ver, capName, cap, capUp, accName, acc, accNo, pressOp, feed, press, tunedOp, tx, sharp,
    smallLbl, g4Op, g4, n52, trainOp, trainTag, lastAmb, hopT, wrong, slots, slotLbl, tools, broken, blank, memShrink,
    books, n12, scale, dots, band, claw, eye, eyeX, code, codeLbl, scatter, notYet, second, slot, firstLbl, firstTag, hingeTag, midCap4, n310, rise,
    dimRest, now, refs,
  };
}
const scene = buildScene();

function Notebook({ x, y, op, k = 1 }: { x: number; y: number; op: number; k?: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={clamp(op)} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})`}>
      <path d={rr(-15, -19, 30, 38, 4)} fill="#c9d2e3" />
      <rect x={-15} y={-19} width={7} height={38} rx={2} fill="#8d99b0" />
      <line x1={-3} x2={10} y1={-8} y2={-8} stroke="#5c6478" strokeWidth={2} />
      <line x1={-3} x2={10} y1={-1} y2={-1} stroke="#5c6478" strokeWidth={2} />
      <line x1={-3} x2={6} y1={6} y2={6} stroke="#5c6478" strokeWidth={2} />
    </g>
  );
}

function Toolbox({ x, y, op, broken }: { x: number; y: number; op: number; broken: number }) {
  if (op <= 0.003) return null;
  const b = broken;
  const piece = (dx: number, dy: number, rot: number) => `translate(${(dx * b).toFixed(1)} ${(dy * b + 40 * b * b).toFixed(1)}) rotate(${(rot * b).toFixed(1)})`;
  const toolColor = mix('#d6dcea', ROSE, b);
  return (
    <g opacity={op} transform={`translate(${x} ${y})`}>
      <g transform={piece(-30, -20, -50)}>
        <path d="M-34,-60 l10,10 l-6,28" stroke={toolColor} strokeWidth={8} strokeLinecap="round" fill="none" />
        <circle cx={-34} cy={-62} r={10} fill="none" stroke={toolColor} strokeWidth={6} />
      </g>
      <g transform={piece(-10, 26, 70)}>
        <path d="M-30,-22 l-4,18" stroke={toolColor} strokeWidth={8} strokeLinecap="round" />
      </g>
      <g transform={piece(36, -24, 60)}>
        <rect x={14} y={-66} width={14} height={26} rx={5} fill={toolColor} />
      </g>
      <g transform={piece(24, 30, -80)}>
        <path d="M21,-40 v32" stroke={toolColor} strokeWidth={4.5} strokeLinecap="round" />
      </g>
      <path d={rr(-62, -12, 124, 64, 9)} fill="#2a3346" stroke="#ffffff" strokeOpacity={0.25} strokeWidth={1.5} />
      <path d="M-20,-12 v-10 h40 v10" fill="none" stroke="#8d99b0" strokeWidth={5} />
      <rect x={-62} y={8} width={124} height={4} fill="#ffffff" opacity={0.12} />
    </g>
  );
}

/** One example turn: a six-line mini reply with its answered line ringed amber, and the follow-up's chip beside it. */
function MiniCard({ x, y, amber, op = 1, k = 1, chip = true }: { x: number; y: number; amber: number; op?: number; k?: number; chip?: boolean }) {
  if (op <= 0.003) return null;
  const ry = (r: number) => 13 + r * 12.5;
  return (
    <g opacity={clamp(op)} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})`}>
      <path d={rr(3, 5, MINI.w, MINI.h, 10)} fill="#000" opacity={0.3} />
      <path d={rr(0, 0, MINI.w, MINI.h, 10)} fill="#1b2232" stroke="#ffffff" strokeOpacity={0.22} strokeWidth={1.5} />
      {MINI.len.map((l, r) => (
        <path key={r} d={rr(12, ry(r), (MINI.w - 24) * l, 7, 3.5)} fill={r === amber ? AMBER : REPLY} opacity={r === amber ? 1 : 0.7} />
      ))}
      <path d={rr(6, ry(amber) - 5, (MINI.w - 24) * MINI.len[amber] + 12, 17, 7)} fill="none" stroke={AMBER} strokeWidth={2.2} />
      {chip && (
        <g>
          <line x1={(MINI.w - 24) * MINI.len[amber] + 18} y1={ry(amber) + 3.5} x2={MINI.w + 8} y2={ry(amber) + 3.5} stroke={CARD} strokeWidth={1.5} opacity={0.7} />
          <path d={rr(MINI.w + 8, ry(amber) - 4, 34, 15, 7.5)} fill={CARD} />
        </g>
      )}
    </g>
  );
}

/** A thin dashed line at 46 on a 0 to 100 gauge. */
function Mark46({ y0, y1, op }: { y0: number; y1: number; op: number }) {
  if (op <= 0.003) return null;
  return <line x1={gx(46)} x2={gx(46)} y1={y0} y2={y1} stroke="#cfeeff" strokeWidth={2.4} strokeDasharray="6 5" opacity={clamp(op)} />;
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const enter = s.get(S.enter);
  const float = Math.sin(life * Math.PI * 2 * 7) * 2;
  const lastAmb = s.get(S.lastAmb);
  const blank = s.get(S.blank);
  const code = s.get(S.code);
  const rise = s.get(S.rise);
  const dimRest = s.get(S.dimRest);

  // ── the reply ──
  const bars: BarState[] = [];
  for (let i = 0; i < N; i++) {
    const isAns = i === ANS;
    const amb = isAns ? (1 - lastAmb) * (1 - blank) : i === LAST ? lastAmb : 0;
    let tone = isAns || i === LAST ? mix(REPLY, AMBER, amb) : REPLY;
    if (!isAns) tone = mix(tone, CODE_TINT, code * 0.85 * (1 - amb));
    if (!isAns) tone = mix(tone, DIM, dimRest * 0.8);
    const dy = isAns ? -2 * COL.gap * rise : i < ANS ? COL.gap * rise : 0;
    const e = stag(enter, i, N, 0.4);
    bars.push(
      bar(i, {
        tone,
        op: e,
        dx: (1 - e) * -60 + INDENT[i] * 22 * code,
        dy: dy + float,
        len: isAns ? ANS_LEN : LEN[i],
        glow: amb * (0.8 + 0.3 * rise),
        numColor: amb > 0.5 ? AMBER : dimRest > 0.5 ? '#4b5468' : '#7f8aa0',
        soft: isAns ? 0 : dimRest,
      }),
    );
  }
  const memShrink = s.get(S.memShrink);
  const replyAt = memShrink > 0.001 ? placeAt(lerp(SHEET_C.x, MEM_HOME.x, memShrink), lerp(SHEET_C.y, MEM_HOME.y, memShrink), lerp(1, MEM_HOME.k, memShrink)) : undefined;

  // ── the eight models ──
  const rowP = s.get(S.row);
  const fam = s.get(S.fam);
  const drop = s.get(S.drop);
  const modelsOut = s.get(S.modelsOut);
  const models = TINTS.map((tint, k) => {
    const p = stag(drop, k, TINTS.length, 0.35);
    const e = p * p * (3 - 2 * p);
    const x0 = ROW.x + k * ROW.dx;
    const y0 = ROW.y + float;
    const x1 = MARK_X + LAND_SLOT[k] * 28;
    const y1 = rowMid(LAND[k]) + float;
    const x = lerp(x0, x1, e);
    const y = lerp(y0, y1, e) - Math.sin(e * Math.PI) * 60;
    const color = mix(CYAN, tint, fam);
    const op = clamp(rowP * 1.4 - k * 0.05) * (1 - modelsOut);
    return <Marker key={k} x={x} y={y} r={11} op={op} color={color} life={life + k * 0.01} />;
  });

  // ── lines 1 and 2 ──
  const g1Op = s.get(S.g1Op);
  const shrinkM = s.get(S.shrinkM);
  const n46 = s.get(S.n46);
  const g1h = lerp(G.h, 8, shrinkM);
  const rule = s.get(S.rule);
  const divider = s.get(S.divider);
  const g2Op = s.get(S.g2Op);
  const byDef = s.get(S.byDef);

  // ── the small model ──
  const tx = s.get(S.tx);
  const sharp = s.get(S.sharp);
  const hopT = s.get(S.hopT);
  const hop = hopT * hopT * (3 - 2 * hopT);
  const tunedOp = s.get(S.tunedOp);
  const wrong = s.get(S.wrong);
  const tX = lerp(lerp(TUNED.inX, TUNED.outX, tx), MARK_X, hop);
  const tY = lerp(TUNED.y, rowMid(WRONG), hop) + float - Math.sin(hop * Math.PI) * 60;
  const press = s.get(S.press);
  const pressOp = s.get(S.pressOp);
  const feed = s.get(S.feed);
  const g4Op = s.get(S.g4Op);
  const n52 = s.get(S.n52);

  // ── memory systems ──
  const books = s.get(S.books);
  const scale = s.get(S.scale);
  const dots = s.get(S.dots);
  const band = s.get(S.band);
  const claw = s.get(S.claw);
  const noteXY = (k: number) => ({ x: NOTE.x + k * NOTE.dx, y: NOTE.y + float });
  const flight = (k: number, p: number, tx2: number, ty2: number) => {
    const e = p * p * (3 - 2 * p);
    const n = noteXY(k);
    return { x: lerp(n.x, tx2, e), y: lerp(n.y - 16, ty2, e) - Math.sin(e * Math.PI) * 70 };
  };

  const scatter = s.get(S.scatter);
  const slot = s.get(S.slot);
  const verOp = s.get(S.verOp);
  const ver = s.get(S.ver);
  const slots = s.get(S.slots);

  return (
    <>
    <Camera {...s.get(S.cam)}>
      <Motes life={life} />
      <Reply id={ID} bars={bars} op={clamp(enter * 2)} life={life * 5} numbers={s.get(S.nums) * (1 - memShrink)} at={replyAt}>
        {slot > 0.003 && <path d={rr(COL.x - 10, rowY(0) - 10 + float, COL.w * LEN[0] + 20, COL.h + 20, 10)} fill="none" stroke={ROSE} strokeWidth={2.6} strokeDasharray="9 7" opacity={slot} />}
      </Reply>

      {/* mid-reply: the answered line comes before the last */}
      {s.get(S.mid) > 0.003 && (
        <g opacity={s.get(S.mid)}>
          <path d={`M${MARK_X - 6},${rowY(ANS + 1) - 4} q10,0 10,12 V${rowY(LAST) + COL.h - 8} q0,12 -10,12`} fill="none" stroke={MUTED} strokeWidth={2.5} pathLength={1} strokeDasharray={`${s.get(S.mid)} 2`} />
          <Label x={MARK_X + 18} y={rowMid(6.5) + 10} text="mid-reply" size={30} color={INK} />
        </g>
      )}

      {/* eight models, six families, two kinds of turn */}
      {models}
      <Label x={ROW.x - 14} y={256} text="8 models" size={30} color={INK} op={s.get(S.n8)} weight={700} />
      <Label x={ROW.x + 140} y={256} text="6 families" size={28} color={INK} op={s.get(S.n6)} />
      <Label x={ROW.x - 14} y={350} text="tinted by family" size={22} color={MUTED} op={fam * s.get(S.n6)} weight={500} />
      <Label x={ROW.x - 14} y={430} text="all turns" size={28} color={INK} op={s.get(S.allT)} />
      {s.get(S.midT) > 0.003 && <circle cx={ROW.x + 124} cy={421} r={3.5} fill={MUTED} opacity={s.get(S.midT)} />}
      <Label x={ROW.x + 142} y={430} text="mid-reply turns" size={28} color={INK} op={s.get(S.midT)} weight={700} />

      {/* the 8 models on mid-reply turns: under 46 in 100; then a thin row with its dashed 46 mark */}
      <Label x={G.x} y={GY.models - 14} text="best of the 8 models, as tested" size={28} color={CYAN} op={g1Op * (1 - shrinkM)} weight={700} />
      <Label x={G.x} y={GY.models - 14} text="the 8 models, mid-reply turns" size={24} color={CYAN} op={g1Op * shrinkM} weight={700} />
      <Gauge x={G.x} y={GY.models} w={G.w} h={g1h} value={s.get(S.g1)} op={g1Op} color={CYAN} />
      <Mark46 y0={GY.models - 8} y1={GY.models + g1h + 8} op={g1Op * n46} />
      <Label x={G.x} y={GY.models + G.h + 26} text="first guess = top pick, can name several lines" size={22} color="#cfeeff" op={s.get(S.firstTag) * (1 - shrinkM)} weight={600} />
      <Label x={G.x} y={GY.models + G.h + 56} text="mid-reply turns only · 1,945 turns" size={24} color={MUTED} op={g1Op * (1 - shrinkM)} weight={500} />
      <Label x={G.x} y={GY.models + G.h + 98} text="under 46 in 100" size={36} color={CYAN} op={n46 * (1 - shrinkM)} weight={700} />
      <Label x={gx(46) + 10} y={GY.models + g1h + 30} text="best of the 8: 45.7" size={22} color="#cfeeff" op={g1Op * shrinkM} weight={600} />

      {/* a fixed rule: always the last line */}
      {divider > 0.003 && <line x1={G.x} x2={G.x + G.w} y1={212} y2={212} stroke="#ffffff" strokeOpacity={0.28 * divider} strokeWidth={1.5} />}
      <Label x={G.x} y={244} text="a fixed rule: always the last line" size={24} color={CARD} op={divider} weight={700} />
      <Label x={G.x} y={GY.all - 14} text="all turns: just over half" size={22} color={INK} op={g2Op} weight={500} />
      <Gauge x={G.x} y={GY.all} w={G.w} h={G.h} value={s.get(S.g2)} op={g2Op} color={CARD} />
      <Label x={G.x} y={GY.mid - 14} text="mid-reply turns: none, by definition" size={24} color={ROSE} op={byDef} weight={700} />
      <Gauge x={G.x} y={GY.mid} w={G.w} h={G.h} value={0} op={byDef} color={CARD} track="#3a2530" />
      <Label x={G.x} y={GY.mid + G.h + 36} text="mid-reply = the answer is not the last line" size={22} color={MUTED} op={byDef} weight={500} />
      <Marker x={MARK_X + 6} y={lerp(ROW.y - 160, rowMid(LAST), rule) + float} r={11} op={rule} color={CARD} life={life} />

      {/* one family, four versions: general capability climbs, mid-reply accuracy doesn't; each line on its own scale */}
      {verOp > 0.003 && (
        <g opacity={verOp}>
          <Label x={790} y={104} text="one model family, four versions" size={26} color={MUTED} />
          {VER_X.map((x, k) => {
            const p = stag(ver, k, 4, 0.5);
            return p > 0.003 ? (
              <g key={k} opacity={p}>
                <line x1={x} x2={x} y1={158} y2={436} stroke="#ffffff" strokeOpacity={0.07} strokeWidth={1.5} />
                <Marker x={x + (1 - p) * -30} y={140 + float} r={12} op={1} life={life + k * 0.02} />
              </g>
            ) : null;
          })}
          {/* two faint scales, one for each line */}
          <g opacity={s.get(S.capName) * 0.6}>
            <line x1={804} x2={804} y1={160} y2={250} stroke="#d6dcea" strokeWidth={1.5} strokeOpacity={0.45} />
            {[160, 205, 250].map((y) => <line key={y} x1={798} x2={810} y1={y} y2={y} stroke="#d6dcea" strokeWidth={1.5} strokeOpacity={0.45} />)}
          </g>
          <g opacity={s.get(S.accName) * 0.6}>
            <line x1={804} x2={804} y1={330} y2={420} stroke={CYAN} strokeWidth={1.5} strokeOpacity={0.45} />
            {[330, 375, 420].map((y) => <line key={y} x1={798} x2={810} y1={y} y2={y} stroke={CYAN} strokeWidth={1.5} strokeOpacity={0.45} />)}
          </g>
          {s.get(S.cap) > 0.003 && (
            <g>
              <path d={linePath(CAP)} fill="none" stroke="#d6dcea" strokeWidth={3.5} strokeLinejoin="round" pathLength={1} strokeDasharray={`${s.get(S.cap)} 2`} />
              {CAP.map((y, k) => (s.get(S.cap) * 3 >= k ? <circle key={k} cx={VER_X[k]} cy={y} r={6} fill="#d6dcea" /> : null))}
            </g>
          )}
          {/* named in the voice's word; what it did follows on "rising" */}
          {s.get(S.capName) > 0.003 && (
            <text x={826} y={284} fontSize={26} fontFamily={FONT} opacity={s.get(S.capName)}>
              <tspan fontSize={26} fontWeight={700} fill="#d6dcea">general ability</tspan>
              <tspan fontSize={22} fontWeight={600} fill={MUTED} opacity={s.get(S.capUp)}>: up each time</tspan>
            </text>
          )}
          <Label x={826} y={310} text="(Artificial Analysis score)" size={20} color={MUTED} weight={500} op={s.get(S.capName)} />
          {s.get(S.acc) > 0.003 && (
            <g>
              <path d={linePath(ACC)} fill="none" stroke={CYAN} strokeWidth={3.5} strokeLinejoin="round" pathLength={1} strokeDasharray={`${s.get(S.acc)} 2`} />
              {ACC.map((y, k) => (s.get(S.acc) * 3 >= k ? <circle key={k} cx={VER_X[k]} cy={y} r={6} fill={CYAN} /> : null))}
            </g>
          )}
          <Label x={826} y={456} text="mid-reply accuracy" size={26} color={CYAN} weight={700} op={s.get(S.accName)} />
          <Label x={1236} y={456} text="no steady rise" size={22} color={MUTED} op={s.get(S.accNo)} anchor="end" />
          <Label x={790} y={500} text="each line on its own scale" size={20} color={MUTED} weight={500} op={s.get(S.capName)} />
          <Label x={790} y={526} text="a 1,000-turn sample, not the 1,945-turn test" size={20} color={MUTED} weight={500} op={s.get(S.accName)} />
        </g>
      )}

      {/* fine-tuning: example turns drop into the press */}
      {pressOp > 0.003 && (
        <g opacity={pressOp}>
          <Label x={PRESS.x} y={104} text="fine-tuning" size={30} color={INK} anchor="middle" weight={700} />
          {/* the stack of examples behind */}
          {[3, 2, 1].map((d) => (
            <path key={d} d={rr(STACK.x + d * 7, STACK.y + d * 7, MINI.w * CARD_K, MINI.h * CARD_K, 12)} fill="#151b28" stroke="#ffffff" strokeOpacity={0.16} strokeWidth={1.5} opacity={clamp(feed * 6)} />
          ))}
          {/* the stack's top card shows what every card is: a reply with its answered line ringed */}
          <MiniCard x={STACK.x} y={STACK.y} amber={2} k={CARD_K} op={clamp(feed * 6)} chip={false} />
          <Label x={STACK.x} y={STACK.y + MINI.h * CARD_K + 58} text="14,657" size={26} color={INK} op={clamp(feed * 6)} weight={700} />
          <Label x={STACK.x} y={STACK.y + MINI.h * CARD_K + 88} text="training turns" size={26} color={INK} op={clamp(feed * 6)} weight={700} />
          {EXAMPLES.map((a, k) => {
            const p = clamp((feed - k * FEED_STEP) / FEED_SPAN);
            if (p <= 0 || p >= 1) return null;
            const e = p * p * (3 - 2 * p);
            const kk = lerp(CARD_K, 0.6, clamp((p - 0.65) / 0.35));
            const cx = lerp(STACK.x, PRESS.x - (MINI.w * kk) / 2, e);
            const cy = lerp(STACK.y, PRESS.y - (MINI.h * kk) / 2, e) - Math.sin(e * Math.PI) * 22;
            return <MiniCard key={k} x={cx} y={cy} amber={a} k={kk} op={1 - clamp((p - 0.85) / 0.15)} chip={p < 0.7} />;
          })}
          {/* the press's frame: two rails holding the plates */}
          <rect x={PRESS.x - 84} y={124} width={8} height={176} rx={4} fill="#5c6478" />
          <rect x={PRESS.x + 76} y={124} width={8} height={176} rx={4} fill="#5c6478" />
          {press > 0.05 && <circle cx={PRESS.x} cy={PRESS.y + float} r={40 + 50 * press} fill={CYAN} opacity={0.14 * press} />}
          <path d={rr(PRESS.x - 72, lerp(140, 194, press), 144, 22, 6)} fill="#9aa6bd" />
          <path d={rr(PRESS.x - 72, lerp(282, 228, press), 144, 22, 6)} fill="#9aa6bd" />
          <rect x={PRESS.x - 72} y={lerp(140, 194, press)} width={144} height={4} rx={2} fill="#ffffff" opacity={0.35} />
          <rect x={PRESS.x - 72} y={lerp(282, 228, press)} width={144} height={4} rx={2} fill="#ffffff" opacity={0.35} />
        </g>
      )}

      {/* the small model's gauge: 22 to 52, across the 8 models' best */}
      <Label x={G.x} y={GY4 - 48} text={n52 > 0.01 ? '22 → 52 in 100' : '22 in 100'} size={40} color={CYAN} op={g4Op * clamp(s.get(S.g4) / 5)} weight={700} />
      <Label x={G.x} y={GY4 - 12} text="mid-reply turns" size={22} color={MUTED} op={g4Op * s.get(S.midCap4)} weight={500} />
      <Gauge x={G.x} y={GY4} w={G.w} h={G.h} value={s.get(S.g4)} op={g4Op} color={CYAN} />
      <Mark46 y0={GY4 - 10} y1={GY4 + G.h + 10} op={g4Op} />
      {/* where it started: a tick at 22 that stays, so both ends of 22 → 52 are drawn */}
      <line x1={gx(22.01)} x2={gx(22.01)} y1={GY4 - 8} y2={GY4 + G.h + 8} stroke="#ffffff" strokeWidth={3} opacity={g4Op * clamp((s.get(S.g4) - 20) / 2)} />
      <Label x={gx(46) + 10} y={GY4 - 12} text="best of the 8" size={22} color="#cfeeff" op={g4Op} weight={600} />
      <Label x={G.x} y={GY4 + G.h + 34} text="small model, not one of the 8: trained further" size={20} color={MUTED} op={g4Op} weight={500} />

      {/* trained only on mid-reply turns: no example is ringed on its last line */}
      {s.get(S.trainOp) > 0.003 &&
        EXAMPLES.slice(0, 3).map((a, k) => <MiniCard key={k} x={760 + k * 30} y={100 + k * 20} amber={a} k={CARD_K} op={s.get(S.trainOp)} chip={false} />)}
      <Label x={760} y={316} text="no answer on a last line" size={26} color={INK} op={s.get(S.trainTag)} weight={700} />
      <Label x={760} y={348} text="in any of them" size={26} color={INK} op={s.get(S.trainTag)} weight={700} />

      {/* where its first guess lands, in many long replies: never on the last line */}
      {slots > 0.003 &&
        Array.from({ length: N }, (_, i) => {
          const p = stag(slots, i, N, 0.35);
          const y = rowMid(i) + float;
          const last = i === LAST;
          return (
            <g key={i} opacity={clamp(p * 1.5)}>
              <path d={rr(SLOT_X - 10, y - 10, 20, 20, 5)} fill="none" stroke={last ? ROSE : CYAN} strokeWidth={1.8} strokeOpacity={last ? 0.9 : 0.5} strokeDasharray={last ? '4 3' : undefined} />
              {!last && <circle cx={SLOT_X} cy={y} r={5 * p} fill={CYAN} />}
            </g>
          );
        })}
      <Label x={SLOT_X + 24} y={rowMid(LAST) + 8} text="almost never picks the last line" size={24} color={ROSE} op={s.get(S.slotLbl) * clamp(slots * 3)} weight={700} />

      {tunedOp > 0.003 && (
        <g opacity={tunedOp}>
          <Marker x={tX} y={tY} r={lerp(11, 15, sharp)} color={mix('#4f7f95', CYAN, sharp)} life={life} fill={Math.max(sharp * 0.4, wrong * 2.5)} op={1} />
          {wrong > 0.003 && (
            <path d={`M${tX - 9},${tY - 9} L${tX + 9},${tY + 9} M${tX + 9},${tY - 9} L${tX - 9},${tY + 9}`} stroke={ROSE} strokeWidth={4} strokeLinecap="round" opacity={wrong} />
          )}
          {/* its name rides above it, and shows only once it is out of the press */}
          {/* its name, "small model: Qwen3-8B", comes on the spoken "small model", once it is out of the press */}
          <Label x={tX} y={tY - 28} text="Qwen3-8B" size={22} color="#9fd8ef" anchor="middle" op={clamp((tx - 0.85) / 0.15) * Math.max(s.get(S.smallLbl), hop) * (hop > 0.1 && hop < 0.9 ? 0 : 1)} weight={700} />
          <Label x={tX} y={tY + 44} text="small model" size={20} color={MUTED} anchor="middle" op={s.get(S.smallLbl) * clamp((tx - 0.85) / 0.15) * (1 - hop)} weight={500} />
        </g>
      )}

      {/* the tools */}
      <Toolbox x={1040} y={240} op={s.get(S.tools)} broken={s.get(S.broken)} />
      <Label x={1040} y={372} text="valid tool calls: 60.8% → 0.0%" size={26} color={ROSE} anchor="middle" op={s.get(S.broken)} weight={700} />

      {/* a dozen memory systems: a row of notebooks, each dropping its dot onto one scale */}
      {Array.from({ length: 12 }, (_, k) => {
        const p = clamp(books * 13 - k);
        const n = noteXY(k);
        return <Notebook key={k} x={n.x} y={n.y + (1 - p) * 16} op={p} k={NOTE.k} />;
      })}
      <Label x={NOTE.x - 14} y={NOTE.y + 52} text="12 memory systems" size={26} color={INK} op={s.get(S.n12)} weight={700} />
      {scale > 0.003 && (
        <g opacity={scale}>
          <Label x={SCL.x0} y={186} text="change in mid-reply score, points" size={24} color={MUTED} weight={600} />
          {band > 0.003 && <rect x={sx(-1.5)} y={SCL.y - 110} width={sx(1.5) - sx(-1.5)} height={126} rx={10} fill={CYAN} opacity={0.11 * band} />}
          <line x1={SCL.x0} x2={SCL.x1} y1={SCL.y} y2={SCL.y} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
          {[-5, -1.5, 0, 1.5, 5].map((v) => (
            <g key={v}>
              <line x1={sx(v)} x2={sx(v)} y1={SCL.y - (v === 0 ? 120 : 8)} y2={SCL.y + 8} stroke="#ffffff" strokeOpacity={v === 0 ? 0.35 : 0.5} strokeWidth={2} />
              <Label x={sx(v)} y={SCL.y + 34} text={v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'} size={22} color={MUTED} anchor="middle" weight={600} />
            </g>
          ))}
          <Label x={sx(0)} y={SCL.y + 74} text="most within 1.5 points of zero" size={24} color={INK} anchor="middle" op={band} weight={600} />
        </g>
      )}
      {dots > 0.003 &&
        MEM.map((v, k) => {
          const p = stag(dots, k, MEM.length, 0.35);
          if (p <= 0.003) return null;
          const f = flight(k, p, sx(v), MEM_Y[k]);
          return <circle key={k} cx={f.x} cy={f.y} r={SCL.r} fill={CYAN} opacity={scale} />;
        })}
      {claw > 0.003 && (() => {
        const f = flight(11, claw, sx(OPENCLAW), SCL.y - SCL.r - 3);
        return <circle cx={f.x} cy={f.y} r={SCL.r + 1} fill={ROSE} opacity={scale} />;
      })()}
      <Label x={sx(OPENCLAW)} y={SCL.y - 30} text="OpenClaw: −4.9" size={24} color={ROSE} anchor="middle" op={clamp(claw * 2 - 1) * scale} weight={700} />

      {/* limits */}
      <Eye x={1000} y={236} s={1.2} op={s.get(S.eye)} cross={s.get(S.eyeX)} look={Math.sin(life * 60) * 0.6} />
      <Label x={1000} y={336} text="inferred, not eye-tracked" size={28} color={INK} anchor="middle" op={s.get(S.eye)} />
      <Label x={1000} y={420} text="mostly code" size={30} color={CODE_TINT} anchor="middle" op={s.get(S.codeLbl)} mono />

      {/* the closing scatter: the right line is somewhere in the list, but not first */}
      {scatter > 0.003 &&
        SCATTER.map((b, k) => {
          const p = clamp(scatter * (SCATTER.length + 2) - k);
          return <Marker key={k} x={MARK_X + SCATTER_SLOT[k] * 28} y={rowMid(b) + float - (1 - p) * 30} r={10} op={p} color={TINTS[k % TINTS.length]} life={life + k * 0.01} />;
        })}
      {s.get(S.second) > 0.003 && (
        <g opacity={s.get(S.second)}>
          <circle cx={COL.x + COL.w * ANS_LEN + 26} cy={rowMid(ANS) + float} r={9 + 3 * (1 - s.get(S.second))} fill="none" stroke={CYAN} strokeWidth={2.6} />
          <Label x={COL.x + COL.w * ANS_LEN + 44} y={rowMid(ANS) + 8 + float} text="in the list" size={22} color={CYAN} weight={700} />
        </g>
      )}
      <Label x={MARK_X + 56} y={rowMid(0) + 8 + float} text="first guess: wrong" size={24} color={ROSE} op={s.get(S.firstLbl)} weight={700} />
      <Label x={MARK_X + 56} y={rowMid(0) - 30 + float} text="reorder gains hinge on a precise guess" size={20} color={AMBER} op={s.get(S.hingeTag)} weight={600} />
      <Label x={800} y={276} text="Not reliably," size={60} color={INK} op={s.get(S.notYet)} weight={800} />
      <Label x={800} y={344} text="yet." size={60} color={INK} op={s.get(S.notYet)} weight={800} />

      {/* the report again, the line you need on top */}
      <Label x={800} y={196} text="310" size={72} color={INK} op={s.get(S.n310)} weight={700} />
      <Label x={942} y={196} text="words" size={30} color={MUTED} op={s.get(S.n310)} />
      <Label x={800} y={318} text="what matters" size={48} color={AMBER} op={s.get(S.now)} weight={800} />
      <Label x={800} y={376} text="right now" size={48} color={AMBER} op={s.get(S.now)} weight={800} />
      <Label x={1236} y={548} text="arXiv 2612.11568" size={20} color={MUTED} op={s.get(S.refs) * 0.85} anchor="end" weight={500} />
      <Label x={1236} y={576} text="github.com/Linxi000/attention-misalignment" size={20} color={MUTED} op={s.get(S.refs) * 0.85} anchor="end" weight={500} mono />
    </Camera>
    {/* one quiet note: the report on the stage is our picture (it arrives as the line numbers leave, to keep line 0 calm) */}
    <Label x={40} y={34} text="the report is our picture; the numbers are the paper's" size={20} color={MUTED} weight={500} op={clamp(enter * 2) * (1 - s.get(S.nums))} />
    </>
  );
}
export const vizScene = () => scene;
