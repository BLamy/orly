// Where They Look, chapter 3: the reply lies down as a strip of twelve sentence blocks under a reading window; moving
// the line that matters into the window shortens the conversation, measured as stacks of turn tiles.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  CARD,
  COL,
  CYAN,
  DIM,
  GREEN,
  INK,
  LEN,
  Label,
  MUTED,
  Motes,
  N,
  REPLY,
  ROSE,
  Sheet,
  WindowFrame,
  clamp,
  lerp,
  mix,
  rowY,
  rr,
  stag,
  wordsPath,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'where-they-look-3';

// ── the strip ──
const X0 = 60;
const W = 840;
const GAP = 8;
const TOP = 200;
const H = 150;
const UNIT = (W - (N - 1) * GAP) / LEN.reduce((a, b) => a + b, 0);
const BW = LEN.map((l) => l * UNIT);
/** the key instruction (the repair steps): block 9 */
const KEY = 8;
/** the routine sign-off: block 12 */
const SIGN = 11;
const SIGN_TEXT = 'let me know if this helps';

function pack(order: number[], widths: number[] = BW): number[] {
  const xs = new Array<number>(N).fill(0);
  let x = X0;
  for (const i of order) {
    xs[i] = x;
    x += widths[i] + GAP;
  }
  return xs;
}
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, k) => a + k);
const O0 = range(0, N);
const OKEY = [KEY, ...O0.filter((i) => i !== KEY)];
const ORAND = [3, 10, 6, 0, 11, 5, 8, 1, 9, 2, 7, 4];
const OLAST = [SIGN, ...O0.filter((i) => i !== SIGN)];
const OCLOSE = [SIGN, KEY, ...O0.filter((i) => i !== SIGN && i !== KEY)];
const withSign = (w: number) => BW.map((b, i) => (i === SIGN ? w : b));

// the last frame: the wide guess's strip, small, over three stacks of turns
const WIN40 = W * 0.4;
/** the wide guess names three setup lines; fronted and wide, they fill the window */
const WIDE_PICK = [1, 4, 6];
const WIDE_ORDER = [...WIDE_PICK, KEY, ...O0.filter((i) => !WIDE_PICK.includes(i) && i !== KEY)];
const WIDE_W = BW.map((b, i) => (WIDE_PICK.includes(i) ? 112 : b));
const WIDE_X = pack(WIDE_ORDER, WIDE_W);
/** the strip shrinks a little and rises to sit over the stacks */
const ZOOM = { k: 0.9, x: 640, y: 190, cx: X0 + W / 2, cy: TOP + H / 2 };
const zoomAt = (u: number) => {
  const k = lerp(1, ZOOM.k, u);
  return `translate(${(lerp(ZOOM.cx, ZOOM.x, u) - ZOOM.cx * k).toFixed(1)} ${(lerp(ZOOM.cy, ZOOM.y, u) - ZOOM.cy * k).toFixed(1)}) scale(${k.toFixed(4)})`;
};
/** the three stacks of the last frame (Table C.6: 22.04, 14.82, and 13.56 / 12.86 turns) */
const END = { base: 512, tile: 8, gap: 2, a: 164, b: 560, c1: 900, c2: 990, w: 72 };
const endTop = (n: number) => END.base - n * (END.tile + END.gap) + END.gap;
const WIDE_TINT = '#7cc4e6';

// ── the right side ──
const BASE = 462;
const PER = 3;
const valY = (v: number) => BASE - v * PER;
const TILE = { h: 11, gap: 3 };
const stackTop = (n: number) => BASE - n * (TILE.h + TILE.gap) + TILE.gap;
const STK = { a: 926, b: 1030, c: 1150, w: 54 };

/** the five settings: mean change in task success after the cut, points (Table B.2) */
const SETTINGS = [
  { name: 'Telecom', d: 2.41 },
  { name: 'Code', d: 0.53 },
  { name: 'Code (proactive)', d: 3.31 },
  { name: 'Math', d: 1.25 },
  { name: 'Math (proactive)', d: 0.75 },
];
const BIG = 2;
/** each panel: its name, a zero line and a short bar hanging down by the drop (12 px a point); no before/after pair,
 * because the paper prints the changes, not the levels */
const SET = { x: 932, top: 210, step: 64, perPt: 12, bx: 1120, bw: 18 };
const SET_NOTES = ['Telecom: multi-step troubleshooting tasks', 'Code and Math: coding and maths tasks', '(proactive): assistant asks and guides'];

// Telecom: solved out of 100, full replies against the opening greeting only
const TEL = { a: 944, b: 1064, w: 64 };
// solved in 100 by order (second test, 200-step cap), as rows: the original order is the start mark, the two
// reorderings are bars, and full replies are a dashed line
const ORD = { x: 940, perPt: 2.9, rows: [222, 308], h: 26 };
const ordX = (v: number) => ORD.x + v * ORD.perPt;
/** the two Telecom tests: their titles stand top right, where one replaces the other */
const TITLE = { x: 1240, y: 60 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const m = tl.channel('m', 0);
  const xs = tl.channel<number[]>('xs', pack(O0));
  const ws = tl.channel<number[]>('ws', BW.slice());
  const sy = tl.channel('sy', TOP);
  const sh = tl.channel('sh', H);
  const lift = tl.channel('lift', 0);
  const keyAmb = tl.channel('keyAmb', 0);
  const win = tl.channel('win', W);
  const winOp = tl.channel('winOp', 0);
  const shade = tl.channel('shade', 0);
  const user = tl.channel('user', 0);
  const reads = tl.channel('reads', 0);
  const asst = tl.channel('asst', 0);
  const setOp = tl.channel('setOp', 0);
  const setIn = tl.channel('setIn', 0);
  const setDrop = tl.channel('setDrop', 0);
  const setTitle = tl.channel('setTitle', 0);
  const setBig = tl.channel('setBig', 0);
  const telOp = tl.channel('telOp', 0);
  const telName = tl.channel('telName', 0);
  const telScale = tl.channel('telScale', 0);
  const tel1 = tl.channel('tel1', 0);
  const tel2Op = tl.channel('tel2Op', 0);
  const tel2 = tl.channel('tel2', 0);
  const task = tl.channel('task', 0);
  const n61 = tl.channel('n61', 0);
  const n14 = tl.channel('n14', 0);
  const order = tl.channel('order', 0);
  const pct40 = tl.channel('pct40', 0);
  const stackA = tl.channel('stackA', 0);
  const stackOp = tl.channel('stackOp', 0);
  const n114 = tl.channel('n114', 0);
  const stackB = tl.channel('stackB', 0);
  const n42 = tl.channel('n42', 0);
  const metOp = tl.channel('metOp', 0);
  const ord1 = tl.channel('ord1', 0);
  const ord2 = tl.channel('ord2', 0);
  const ord3Op = tl.channel('ord3Op', 0);
  const ord3 = tl.channel('ord3', 0);
  const n71 = tl.channel('n71', 0);
  const n76 = tl.channel('n76', 0);
  const predLbl = tl.channel('predLbl', 0);
  const title2 = tl.channel('title2', 0);
  const setupLbl = tl.channel('setupLbl', 0);
  const fixLbl = tl.channel('fixLbl', 0);
  const n77 = tl.channel('n77', 0);
  const n100 = tl.channel('n100', 0);
  const lblRand = tl.channel('lblRand', 0);
  const lblLast = tl.channel('lblLast', 0);
  const signTxt = tl.channel('signTxt', 0);
  const repair = tl.channel('repair', 0);
  const crowd = tl.channel('crowd', 0);
  const setNotes = tl.channel('setNotes', 0);
  const zoom = tl.channel('zoom', 0);
  const guess8 = tl.channel('guess8', 0);
  const endOp = tl.channel('endOp', 0);
  const endWide = tl.channel('endWide', 0);
  const endWideLbl = tl.channel('endWideLbl', 0);
  const setupDef = tl.channel('setupDef', 0);
  const narrowRing = tl.channel('narrowRing', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the column lies down; an AI model plays the user and reads only the front; the assistant sees it all
  tl.tween(m, 1, { at: 0.2, dur: 2.4, ease: ease.move });
  tl.tween(user, 1, { at: voice.on(0, 'AI'), dur: 0.6, ease: ease.enter });
  tl.set(win, W * 0.3, voice.on(0, 'simulated') - 0.01);
  tl.tween(winOp, 1, { at: voice.on(0, 'simulated'), dur: 0.6, ease: ease.enter });
  tl.tween(reads, 1, { at: voice.on(0, 'first'), dur: 0.5, ease: ease.enter });
  tl.tween(shade, 1, { at: voice.on(0, 'first'), dur: 0.7, ease: ease.move });
  tl.tween(asst, 1, { at: voice.on(0, 'assistant'), dur: 0.7, ease: ease.enter });

  // 1 — cut where real focus lands, keeping most: down a little in all five settings
  tl.tween(asst, 0, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(win, W * 0.81, { at: voice.on(1, 'cut'), dur: 1.0, ease: ease.move });
  tl.tween(user, 0, { at: voice.on(1, 'keeping'), dur: 0.6, ease: ease.move });
  tl.tween(reads, 0, { at: voice.on(1, 'keeping'), dur: 0.6, ease: ease.move });
  tl.tween(setOp, 1, { at: voice.on(1, 'five'), dur: 0.3, ease: ease.enter });
  tl.tween(setIn, 1, { at: voice.on(1, 'five'), dur: 1.2, ease: ease.linear });
  tl.tween(setNotes, 1, { at: voice.on(1, 'all'), dur: 1.2, ease: ease.linear });
  tl.tween(setNotes, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(setTitle, 1, { at: voice.on(1, 'fell'), dur: 0.5, ease: ease.enter });
  tl.tween(setDrop, 1, { at: voice.on(1, 'fell') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(setBig, 1, { at: voice.on(1, '3.3'), dur: 0.5, ease: ease.enter });

  // 2 — tighten it and success collapses: 61 against 14 in 100
  tl.tween(win, W * 0.25, { at: voice.on(2, 'tighten'), dur: 0.9, ease: ease.move });
  tl.tween(setOp, 0, { at: voice.on(2, 'telecom') - 0.35, dur: 0.45, ease: ease.move });
  tl.tween(telOp, 1, { at: voice.on(2, 'telecom'), dur: 0.5, ease: ease.enter });
  const tTask = voice.on(2, 'a task');
  tl.tween(task, 1, { at: tTask, dur: 0.5, ease: ease.enter });
  tl.tween(win, W, { at: voice.on(2, 'full'), dur: 0.9, ease: ease.move });
  // the bar rises on the number; its scale and 100 come up on "in 100"
  tl.tween(tel1, 60.53, { at: voice.on(2, '61') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(n61, 1, { at: voice.on(2, '61'), dur: 0.4, ease: ease.enter });
  tl.tween(telName, 1, { at: voice.on(2, '61'), dur: 0.4, ease: ease.enter });
  tl.tween(telScale, 1, { at: voice.on(2, 'in 100'), dur: 0.5, ease: ease.enter });
  tl.tween(win, W * 0.035, { at: voice.on(2, 'only'), dur: 1.0, ease: ease.move });
  tl.tween(tel2Op, 1, { at: voice.on(2, 'only'), dur: 0.5, ease: ease.enter });
  tl.tween(tel2, 14.04, { at: voice.on(2, '14') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(n14, 1, { at: voice.on(2, '14'), dur: 0.4, ease: ease.enter });

  // 3 — keep every word, change only the order
  const t3 = voice.at(3);
  tl.tween(task, 0, { at: t3, dur: 0.6, ease: ease.move });
  // the 61 and 14 chart leaves as the line starts
  tl.tween(telOp, 0, { at: t3, dur: 0.6, ease: ease.move });
  tl.tween(win, W * 0.4, { at: t3, dur: 1.0, ease: ease.move });
  tl.tween(order, 1, { at: voice.on(3, 'keep'), dur: 0.6, ease: ease.enter });
  // the amber block lifts out of the strip on "change only the order" …
  tl.tween(keyAmb, 1, { at: voice.on(3, 'change') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(3, 'change'), dur: 0.6, ease: ease.move });
  // … and slides to the front on "First comes"; it is named on "predicts"
  tl.tween(xs, pack(OKEY), { at: voice.on(3, 'first') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(lift, 0, { at: voice.on(3, 'first') + 1.0, dur: 0.6, ease: ease.move });
  tl.tween(predLbl, 1, { at: voice.on(3, 'predicts'), dur: 0.4, ease: ease.enter });

  // 4 — 40% visible, original order: about 22 turns
  const t4 = voice.at(4);
  tl.tween(order, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(predLbl, 0, { at: t4, dur: 0.5, ease: ease.move });
  // the title changes: this is a new test, with another assistant, and it stays through line 8
  tl.tween(title2, 1, { at: voice.on(4, 'another'), dur: 0.5, ease: ease.enter });
  tl.tween(pct40, 1, { at: voice.on(4, '40'), dur: 0.5, ease: ease.enter });
  tl.tween(xs, pack(O0), { at: voice.on(4, 'original'), dur: 1.0, ease: ease.move });
  // the stack starts on "original order", one tile per turn, and stops on the spoken 22
  const tOrig4 = voice.on(4, 'original order');
  tl.tween(stackOp, 1, { at: tOrig4, dur: 0.3, ease: ease.enter });
  tl.tween(stackA, 22.04, { at: tOrig4, dur: voice.on(4, '22') + 0.2 - tOrig4, ease: ease.linear });
  tl.tween(n114, 1, { at: voice.on(4, '22'), dur: 0.5, ease: ease.enter });

  // 5 — the guessed line first: 13 to 14 turns, up to 42% fewer
  tl.tween(xs, pack(OKEY), { at: voice.on(5, 'front') - 0.15, dur: 1.0, ease: ease.move });
  tl.tween(stackB, 1, { at: voice.on(5, '13'), dur: 0.9, ease: ease.move });
  tl.tween(n42, 1, { at: voice.on(5, '42'), dur: 0.5, ease: ease.enter });

  // 6 — a random shuffle does about as well as the original; the last line first does worse: 71, down from 77
  for (const c of [stackOp, n42, n114]) tl.tween(c, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });
  // the chart comes up with its first mark, the dashed full-replies line, as the stacks leave
  tl.tween(metOp, 1, { at: voice.at(6) + 0.3, dur: 0.6, ease: ease.enter });
  const tRand = voice.on(6, 'random shuffle');
  tl.tween(xs, pack(ORAND), { at: tRand, dur: 1.0, ease: ease.move });
  tl.tween(lblRand, 1, { at: tRand, dur: 0.5, ease: ease.enter });
  tl.tween(ord2, 1, { at: tRand, dur: 0.8, ease: ease.move });
  tl.tween(n76, 1, { at: tRand, dur: 0.4, ease: ease.enter });
  // the start mark lands at 77 on "original order", and the scale label names it
  const tOrig = voice.on(6, 'original order');
  tl.tween(ord1, 1, { at: tOrig, dur: 0.7, ease: ease.draw });
  tl.tween(n77, 1, { at: tOrig, dur: 0.4, ease: ease.enter });
  tl.tween(lblRand, 0, { at: voice.on(6, 'always') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(xs, pack(OLAST), { at: voice.on(6, 'always'), dur: 1.0, ease: ease.move });
  tl.tween(lblLast, 1, { at: voice.on(6, 'always'), dur: 0.5, ease: ease.enter });
  tl.tween(ord3Op, 1, { at: voice.on(6, 'always'), dur: 0.5, ease: ease.enter });
  tl.tween(ord3, 1, { at: voice.on(6, '71') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(n71, 1, { at: voice.on(6, '71'), dur: 0.4, ease: ease.enter });

  // 7 — the sign-off fills the window and pushes the repair steps out
  const t7 = voice.at(7);
  tl.tween(lblLast, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(xs, pack(OCLOSE), { at: t7, dur: 1.0, ease: ease.move });
  for (const c of [metOp, n71, n76, n77, n100]) tl.tween(c, 0, { at: voice.on(7, 'routine'), dur: 0.6, ease: ease.move });
  const w240 = withSign(236);
  tl.tween(ws, w240, { at: voice.on(7, 'sign-off'), dur: 0.9, ease: ease.move });
  tl.tween(xs, pack(OCLOSE, w240), { at: voice.on(7, 'sign-off'), dur: 0.9, ease: ease.move });
  tl.tween(signTxt, 1, { at: voice.on(7, 'let'), dur: 0.6, ease: ease.enter });
  const w300 = withSign(300);
  tl.tween(ws, w300, { at: voice.on(7, 'fills'), dur: 0.9, ease: ease.move });
  tl.tween(xs, pack(OCLOSE, w300), { at: voice.on(7, 'fills'), dur: 0.9, ease: ease.move });
  tl.tween(crowd, 1, { at: voice.on(7, 'fills'), dur: 0.5, ease: ease.enter });
  const w350 = withSign(350);
  tl.tween(ws, w350, { at: voice.on(7, 'repair') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(xs, pack(OCLOSE, w350), { at: voice.on(7, 'repair') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(repair, 1, { at: voice.on(7, 'repair'), dur: 0.5, ease: ease.enter });

  // 8 — from one test: gains hinge on a precise guess; a wider guess used up the window on setup lines and cost turns
  const t8 = voice.at(8);
  for (const c of [crowd, signTxt, repair, pct40]) tl.tween(c, 0, { at: t8, dur: 0.5, ease: ease.move });
  tl.tween(ws, BW.slice(), { at: t8, dur: 1.0, ease: ease.move });
  tl.tween(xs, pack(O0), { at: t8, dur: 1.0, ease: ease.move });
  tl.tween(zoom, 1, { at: t8, dur: 1.2, ease: ease.move });
  // the original 22 and the narrow pair stand from the start of the line
  tl.tween(endOp, 1, { at: t8 + 0.9, dur: 0.6, ease: ease.enter });
  // gains hinge on a precise guess: the narrow pair's stacks are ringed
  tl.tween(narrowRing, 1, { at: voice.on(8, 'hinged on a precise guess'), dur: 0.8, ease: ease.draw });
  // the wide guess names three setup lines …
  tl.tween(guess8, 1, { at: voice.on(8, 'a wider one'), dur: 0.6, ease: ease.enter });
  // … which take much of the window, pushing the repair steps out into shadow
  tl.tween(ws, WIDE_W, { at: voice.on(8, 'much of what'), dur: 1.0, ease: ease.move });
  tl.tween(xs, WIDE_X, { at: voice.on(8, 'much of what'), dur: 1.0, ease: ease.move });
  const tSetup = voice.on(8, 'setup lines');
  tl.tween(setupLbl, 1, { at: tSetup, dur: 0.5, ease: ease.enter });
  tl.tween(fixLbl, 1, { at: tSetup + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(setupDef, 1, { at: tSetup, dur: 0.5, ease: ease.enter });
  // it cost more turns: the middle stack grows to 14.82, a notch above the narrow pair
  tl.tween(endWide, 14.82, { at: voice.on(8, 'more turns') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(endWideLbl, 1, { at: voice.on(8, 'more turns') - 0.1, dur: 0.4, ease: ease.enter });

  return {
    tl, cam, life, m, xs, ws, sy, sh, lift, keyAmb, win, winOp, shade, user, reads, asst, setOp, setIn, setDrop, setTitle,
    setBig, telOp, telName, telScale, tel1, tel2Op, tel2, task, n61, n14, order, pct40, stackA, stackOp, n114, stackB,
    n42, metOp, ord1, ord2, ord3Op, ord3, n71, n77, n100, lblRand, lblLast, signTxt, repair, crowd, setNotes, zoom,
    guess8, endOp, endWide, endWideLbl, n76, predLbl, title2, setupLbl, fixLbl, setupDef, narrowRing,
  };
}
const scene = buildScene();

/** One block's rows of words, as one path. */
function rowsPath(i: number, x: number, y: number, w: number, h: number) {
  const pad = Math.min(12, w * 0.16);
  const rows = h > 110 ? 5 : 4;
  const rh = h > 110 ? 11 : 9;
  const m = h > 110 ? 14 : 11;
  const step = (h - 2 * m - rh) / (rows - 1);
  let d = '';
  for (let r = 0; r < rows; r++) {
    const len = r === rows - 1 ? 0.55 : 1;
    d += wordsPath(i * 3 + r, x + pad, y + m + r * step, Math.max(4, (w - 2 * pad) * len), rh);
  }
  return d;
}

function Stack({ x, w, n, op, color, label, lblX, anchor = 'middle' }: { x: number; w: number; n: number; op: number; color: string; label?: string; lblX?: number; anchor?: 'start' | 'middle' }) {
  if (op <= 0.003 || n <= 0) return null;
  const whole = Math.ceil(n);
  return (
    <g opacity={op}>
      {Array.from({ length: whole }, (_, k) => {
        const frac = clamp(n - k);
        const y = BASE - (k + 1) * (TILE.h + TILE.gap) + TILE.gap;
        return <rect key={k} x={x} y={y + TILE.h * (1 - frac)} width={w} height={TILE.h * frac} rx={3} fill={color} />;
      })}
      {label && <Label x={lblX ?? x + w / 2} y={stackTop(n) - 14} text={label} size={30} color={INK} anchor={anchor} weight={700} />}
    </g>
  );
}

/** A stack of turn tiles for the last frame; partial tiles fill from the bottom. */
function EndStack({ x, n, color }: { x: number; n: number; color: string }) {
  if (n <= 0.02) return null;
  return (
    <g>
      {Array.from({ length: Math.ceil(n) }, (_, k) => {
        const frac = clamp(n - k);
        const y = END.base - (k + 1) * (END.tile + END.gap) + END.gap;
        return <rect key={k} x={x} y={y + END.tile * (1 - frac)} width={END.w} height={END.tile * frac} rx={2.5} fill={color} />;
      })}
    </g>
  );
}

/** An AI model: a small rounded robot head. */
function Bot({ x, y, op, color = CARD }: { x: number; y: number; op: number; color?: string }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op} transform={`translate(${x} ${y})`}>
      <line x1={0} y1={-26} x2={0} y2={-16} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <circle cx={0} cy={-29} r={4.5} fill={color} />
      <rect x={-21} y={-16} width={42} height={34} rx={10} fill={color} />
      <rect x={-26} y={-6} width={5} height={13} rx={2} fill={color} />
      <rect x={21} y={-6} width={5} height={13} rx={2} fill={color} />
      <circle cx={-8} cy={-1} r={4} fill="#1a2132" />
      <circle cx={8} cy={-1} r={4} fill="#1a2132" />
      <rect x={-8} y={8} width={16} height={3.5} rx={1.75} fill="#1a2132" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const m = s.get(S.m);
  const xs = s.get(S.xs);
  const ws = s.get(S.ws);
  const sy = s.get(S.sy);
  const sh = s.get(S.sh);
  const lift = s.get(S.lift);
  const zoom = s.get(S.zoom);
  const guess8 = s.get(S.guess8);
  const keyAmb = s.get(S.keyAmb);
  const win = s.get(S.win);
  const winOp = s.get(S.winOp);
  const shade = s.get(S.shade);
  const float = Math.sin(life * Math.PI * 2 * 7) * 2;
  const winRight = X0 - 12 + win + 12;
  const stripRight = Math.max(...O0.map((i) => xs[i] + ws[i])) + 16;

  // ── blocks ──
  const blocks = O0.map((i) => {
    const bx = xs[i];
    const bw = ws[i];
    const by = sy - (i === KEY ? lift * 64 : 0) + float;
    const x = lerp(COL.x, bx, m);
    const y = lerp(rowY(i), by, m);
    const w = lerp(COL.w * LEN[i], bw, m);
    const h = lerp(COL.h, sh, m);
    const isKey = i === KEY;
    const amb = isKey ? keyAmb : 0;
    // a block lifted out of the strip is held up to the light, not left in the shadow
    const outside = winOp > 0 ? clamp((x + w * 0.5 - winRight) / 30 + 0.5) * shade * (isKey ? 1 - lift : 1) : 0;
    let tone = mix(REPLY, AMBER, amb);
    tone = mix(tone, DIM, outside * 0.65);
    return { i, x, y, w, h, amb, tone, outside };
  });

  const stackOp = s.get(S.stackOp);
  const stackA = s.get(S.stackA);
  const stackB = s.get(S.stackB);
  const n42 = s.get(S.n42);
  const keyBlock = blocks[KEY];
  const signBlock = blocks[SIGN];
  const signTxt = s.get(S.signTxt);
  const user = s.get(S.user);
  const asst = s.get(S.asst);

  const setOp = s.get(S.setOp);
  const telOp = s.get(S.telOp);
  const metOp = s.get(S.metOp);

  return (
    <>
    <Camera {...s.get(S.cam)}>
      <defs>
        <linearGradient id={`${ID}-cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.02} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0.13} />
        </linearGradient>
        <linearGradient id={`${ID}-cone2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={CYAN} stopOpacity={0.02} />
          <stop offset="1" stopColor={CYAN} stopOpacity={0.12} />
        </linearGradient>
        <clipPath id={`${ID}-sign`}>
          <rect x={signBlock.x} y={signBlock.y} width={signBlock.w} height={signBlock.h} rx={10} />
        </clipPath>
      </defs>
      <Motes life={life} />
      <Sheet id={ID} op={1 - clamp(m * 2)} life={life * 5} />

      {/* the simulated user (an AI model) and what it can see */}
      {user > 0.003 && winOp > 0.003 && (
        <path d={`M100,${130 + float} L${X0 - 12},${TOP - 18} L${winRight},${TOP - 18} Z`} fill={`url(#${ID}-cone)`} opacity={user * winOp} />
      )}
      <Bot x={100} y={108 + float} op={user} />
      <Label x={144} y={110} text="simulated user (an AI model)" size={28} color={INK} op={user} />
      <Label x={144} y={146} text="reads the first part only" size={24} color={MUTED} op={s.get(S.reads)} weight={500} />

      {/* the assistant sees the whole reply */}
      {asst > 0.003 && <path d={`M880,${130 + float} L${X0 - 12},${TOP - 18} L912,${TOP - 18} Z`} fill={`url(#${ID}-cone2)`} opacity={asst} />}
      <Bot x={880} y={108 + float} op={asst} color="#bfe9ff" />
      <Label x={924} y={110} text="assistant" size={28} color="#bfe9ff" op={asst} />
      <Label x={924} y={146} text="sees it all" size={24} color={MUTED} op={asst} weight={500} />

      <g transform={zoom > 0.001 ? zoomAt(zoom) : undefined}>
      {/* the blocks */}
      {blocks.map((b) => {
        const one = 1 - clamp(m * 2.2);
        const four = clamp(m * 2 - 0.8);
        return (
          <g key={b.i}>
            {b.amb > 0.003 && (
              <g opacity={b.amb * (1 - b.outside * 0.7)}>
                {[24, 14, 6].map((p, k) => (
                  <path key={p} d={rr(b.x - p, b.y - p, b.w + 2 * p, b.h + 2 * p, 12 + p)} fill={AMBER} opacity={[0.06, 0.1, 0.16][k]} />
                ))}
              </g>
            )}
            {four > 0.003 && (
              <path d={rr(b.x, b.y, b.w, b.h, 10)} fill={mix('#1b2232', '#3a2a12', b.amb)} stroke={b.amb > 0.5 ? AMBER : '#ffffff'} strokeOpacity={b.amb > 0.5 ? 0.8 : 0.16} strokeWidth={1.5} opacity={four} />
            )}
            {one > 0.003 && <path d={wordsPath(b.i, b.x, b.y, b.w, b.h)} fill={b.tone} opacity={one} />}
            {four > 0.003 && <path d={rowsPath(b.i, b.x, b.y, b.w, b.h)} fill={b.tone} opacity={four * (b.i === SIGN ? 1 - signTxt : 1)} />}
            {guess8 > 0.003 && WIDE_PICK.includes(b.i) && (
              <path d={rr(b.x - 6, b.y - 6, b.w + 12, b.h + 12, 13)} fill={CYAN} fillOpacity={0.07} stroke={CYAN} strokeWidth={4} strokeDasharray="12 8" opacity={guess8} />
            )}
          </g>
        );
      })}

      {/* the sign-off's words */}
      {signTxt > 0.003 && (
        <g clipPath={`url(#${ID}-sign)`} opacity={signTxt}>
          <text x={signBlock.x + 14} y={signBlock.y + sh / 2 + 8} fontSize={23} fill={REPLY} fontWeight={600} fontFamily="sans-serif" fontStyle="italic">
            {SIGN_TEXT}
          </text>
        </g>
      )}

      {/* shadow beyond the window */}
      {shade * winOp > 0.003 && (
        <rect x={winRight} y={sy - 30} width={Math.max(0, stripRight - winRight)} height={sh + 60} rx={12} fill="#03050a" opacity={0.5 * shade * winOp} />
      )}
      <WindowFrame x={X0 - 12} y={sy - 18 + float} w={win + 12 + 12} h={sh + 36} op={winOp} />
      <Label x={winRight} y={sy - 34} text="40% visible" size={32} color="#ffffff" anchor="end" op={s.get(S.pct40) * (1 - signTxt)} />

      {/* names on the strip */}
      <Label x={keyBlock.x} y={sy + sh + 50} text="predicted line" size={26} color={AMBER} op={s.get(S.predLbl)} />
      <Label x={keyBlock.x + keyBlock.w / 2} y={keyBlock.y + sh + 40} text="repair steps" size={26} color={AMBER} anchor="middle" op={s.get(S.repair)} />
      <Label x={signBlock.x + 8} y={sy - 32} text="sign-off" size={26} color={REPLY} op={signTxt} />
      {/* the last frame: the wide guess's three setup lines fill the window, the fix sits outside it */}
      <Label x={(blocks[WIDE_PICK[0]].x + blocks[WIDE_PICK[2]].x + blocks[WIDE_PICK[2]].w) / 2} y={sy - 34} text="setup lines" size={30} color={CYAN} anchor="middle" op={s.get(S.setupLbl)} weight={700} />
      <Label x={keyBlock.x + keyBlock.w / 2} y={sy + sh + 58} text="the fix" size={30} color={AMBER} anchor="middle" op={s.get(S.fixLbl)} weight={700} />
      </g>
      <Label x={X0} y={452} text="same words, new order" size={30} color={INK} op={s.get(S.order)} />
      <Label x={X0} y={452} text="random order" size={30} color={INK} op={s.get(S.lblRand)} />
      <Label x={X0} y={452} text="last line first" size={30} color={INK} op={s.get(S.lblLast)} />
      <Label x={X0} y={452} text="the close crowds out the fix" size={30} color={INK} op={s.get(S.crowd)} />
      <Label x={X0} y={452} text="task = one troubleshooting case" size={26} color={MUTED} op={s.get(S.task)} weight={500} />

      {/* the last frame: turns per task, original order against the wide guess and the narrow pair */}
      {s.get(S.endOp) > 0.003 && (
        <g opacity={s.get(S.endOp)}>
          <EndStack x={END.a} n={22.04} color="#9aa6bd" />
          <EndStack x={END.c1} n={13.56} color={AMBER} />
          <EndStack x={END.c2} n={12.86} color={AMBER} />
          <line x1={END.a - 30} x2={END.c2 + END.w + 30} y1={END.base + 6} y2={END.base + 6} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={1.5} />
          <Label x={END.a + END.w / 2} y={END.base + 42} text="original order: 22 turns" size={28} color={INK} anchor="middle" weight={700} />
          <Label x={(END.c1 + END.c2 + END.w) / 2} y={END.base + 42} text="narrow guess: 13 to 14 turns," size={28} color={AMBER} anchor="middle" weight={700} />
          <Label x={(END.c1 + END.c2 + END.w) / 2} y={END.base + 74} text="82 solved" size={28} color={AMBER} anchor="middle" weight={600} />
          {/* gains hinge on a precise guess: the narrow pair ringed */}
          {s.get(S.narrowRing) > 0.003 && (
            <path d={rr(END.c1 - 16, endTop(13.56) - 16, END.c2 + END.w - END.c1 + 32, END.base - endTop(13.56) + 24, 16)} fill="none" stroke={INK} strokeWidth={2.6} pathLength={1} strokeDasharray={`${clamp(s.get(S.narrowRing))} 2`} />
          )}
        </g>
      )}
      {/* what "setup lines" means, on two lines at the right, clear of "the fix" under the strip */}
      <Label x={1236} y={316} text="setup lines =" size={24} color={CYAN} anchor="end" weight={600} op={s.get(S.setupDef)} />
      <Label x={1236} y={344} text="lines ahead of the fix" size={24} color={CYAN} anchor="end" weight={600} op={s.get(S.setupDef)} />
      <EndStack x={END.b} n={s.get(S.endWide)} color={WIDE_TINT} />
      <Label x={END.b + END.w / 2} y={END.base + 42} text="wide guess: 15 turns," size={28} color={WIDE_TINT} anchor="middle" weight={700} op={s.get(S.endWideLbl)} />
      <Label x={END.b + END.w / 2} y={END.base + 74} text="75 solved" size={28} color={WIDE_TINT} anchor="middle" weight={600} op={s.get(S.endWideLbl)} />

      {/* five settings, each a little lower after the cut */}
      {setOp > 0.003 && (
        <g opacity={setOp}>
          <Label x={SET.x} y={116} text="average task success" size={22} color={MUTED} weight={500} />
          <Label x={SET.x} y={150} text="down in all 5 settings" size={26} color={INK} op={s.get(S.setTitle)} weight={700} />
          {SETTINGS.map((st, k) => {
            const p = stag(s.get(S.setIn), k, SETTINGS.length, 0.4);
            if (p <= 0.003) return null;
            const y = SET.top + k * SET.step;
            const drop = s.get(S.setDrop);
            const big = k === BIG ? s.get(S.setBig) : 0;
            const quiet = k === BIG ? 1 : 1 - 0.3 * s.get(S.setBig);
            const tone = k === BIG ? mix('#c5cede', ROSE, big) : '#c5cede';
            // the zero line sits at the name's cap height; the bar hangs from it by the drop
            const y0 = y - 16;
            const hBar = st.d * SET.perPt * drop;
            return (
              <g key={st.name} opacity={p}>
                <Label x={SET.x} y={y} text={st.name} size={20} color={tone} op={quiet} />
                <line x1={SET.bx - 7} x2={SET.bx + SET.bw + 7} y1={y0} y2={y0} stroke="#8d99b0" strokeWidth={2} opacity={quiet} />
                {hBar > 0.5 && <rect x={SET.bx} y={y0} width={SET.bw} height={hBar} rx={3} fill={k === BIG ? mix('#d6dcea', ROSE, big) : '#d6dcea'} opacity={quiet} />}
                <Label x={SET.bx + SET.bw + 9} y={y} text={`-${st.d.toFixed(1)}${k === BIG ? ' points' : ''}`} size={k === BIG ? 21 : 20} color={tone} weight={700} op={drop * quiet} />
              </g>
            );
          })}
          <Label x={SET.x - 40} y={SET.top + SETTINGS.length * SET.step - 10} text="bars show each drop, not the score" size={20} color={MUTED} weight={500} op={clamp(s.get(S.setIn) * 3)} />
        </g>
      )}
      {/* what the settings are */}
      {SET_NOTES.map((t, k) => (
        <Label key={t} x={X0} y={428 + k * 34} text={t} size={22} color="#c5cede" weight={500} op={stag(s.get(S.setNotes), k, 3, 0.5)} />
      ))}

      {/* Telecom: solved out of 100, full replies against the opening greeting only */}
      {telOp > 0.003 && (
        <g opacity={telOp}>
          <Label x={TITLE.x} y={TITLE.y} text="Telecom, first test: Nex-N2-Pro, 4-run average" size={28} color={INK} weight={700} anchor="end" />
          <Label x={TEL.a - 20} y={139} text="solved out of 100" size={22} color={INK} op={s.get(S.telScale)} weight={500} />
          {[TEL.a, TEL.b].map((x) => (
            <rect key={x} x={x} y={valY(100)} width={TEL.w} height={100 * PER} rx={8} fill="#222a3a" opacity={s.get(S.telScale)} />
          ))}
          <Label x={TEL.a - 10} y={valY(100) + 8} text="100" size={20} color={MUTED} anchor="end" weight={500} op={s.get(S.telScale)} />
          <Label x={TEL.a - 10} y={BASE} text="0" size={20} color={MUTED} anchor="end" weight={500} op={s.get(S.telScale)} />
          {s.get(S.tel1) > 0.05 && <rect x={TEL.a} y={valY(s.get(S.tel1))} width={TEL.w} height={s.get(S.tel1) * PER} rx={8} fill="#d6dcea" />}
          <Label x={TEL.a + TEL.w / 2} y={valY(60.53) - 14} text="61" size={52} color="#d6dcea" op={s.get(S.n61)} weight={700} anchor="middle" />
          {/* each bar named by its test, so this 61 is never read as the second test's 82 */}
          <Label x={TEL.a + TEL.w + 6} y={BASE + 34} text="full replies, first test: 61" size={22} color={INK} op={s.get(S.telName)} anchor="end" />
          {s.get(S.tel2) > 0.05 && <rect x={TEL.b} y={valY(s.get(S.tel2))} width={TEL.w} height={s.get(S.tel2) * PER} rx={8} fill={ROSE} />}
          <Label x={TEL.b + TEL.w / 2} y={valY(14.04) - 14} text="14" size={52} color={ROSE} op={s.get(S.n14)} weight={700} anchor="middle" />
          <Label x={TEL.b - 6} y={BASE + 34} text="greeting only: 14" size={22} color={INK} op={s.get(S.n14)} />
        </g>
      )}

      {/* solved in 100 by order, second test: the original order is the start mark, the reorderings are bars */}
      {metOp > 0.003 && (() => {
        const x77 = ordX(77.19);
        const x82 = ordX(82.46);
        const [rA, rB] = ORD.rows;
        const v2 = 76.32 * s.get(S.ord2);
        const v3 = 71.05 * s.get(S.ord3);
        return (
          <g opacity={metOp}>
            {/* the scale's name carries the base; its end sits over the start mark */}
            <Label x={x77 - 196} y={150} text="solved in 100" size={22} color={INK} anchor="end" />
            <Label x={x77 - 188} y={150} text="· original order: 77" size={22} color={INK} op={s.get(S.n77)} />
            {[rA, rB].map((y) => (
              <rect key={y} x={ORD.x} y={y} width={100 * ORD.perPt} height={ORD.h} rx={ORD.h / 2} fill="#222a3a" />
            ))}
            {v2 > 0.3 && <rect x={ORD.x} y={rA} width={Math.max(ORD.h, v2 * ORD.perPt)} height={ORD.h} rx={ORD.h / 2} fill="#d6dcea" />}
            {v3 > 0.3 && <rect x={ORD.x} y={rB} width={Math.max(ORD.h, v3 * ORD.perPt)} height={ORD.h} rx={ORD.h / 2} fill={mix('#d6dcea', ROSE, s.get(S.ord3))} />}
            <Label x={ORD.x} y={rA - 12} text="random order: 76" size={22} color={INK} op={s.get(S.n76)} />
            <Label x={ORD.x} y={rB - 12} text="last line first: 71" size={22} color={mix(INK, ROSE, 0.6)} op={s.get(S.n71)} />
            {/* the start mark at 77, drawn down from the scale name */}
            <line x1={x77} x2={x77} y1={160} y2={lerp(160, rB + ORD.h + 12, s.get(S.ord1))} stroke="#ffffff" strokeWidth={2.4} opacity={0.9 * clamp(s.get(S.ord1) * 4)} />
            {/* full replies in the same test: every bar sits below it */}
            <line x1={x82} x2={x82} y1={178} y2={rB + ORD.h + 64} stroke={GREEN} strokeWidth={2.4} strokeDasharray="8 6" />
            <Label x={x82 + 40} y={rB + ORD.h + 92} text="full replies, second test (200-step cap): 82" size={21} color={GREEN} weight={600} anchor="end" />
          </g>
        );
      })()}

      {/* turns per task: the original order against the two models' guesses moved to the front */}
      {/* the second Telecom test, with another assistant: its title stays through the last line */}
      <Label x={TITLE.x} y={TITLE.y} text="Telecom again: DeepSeek-V4.1-Flash" size={30} color={INK} weight={700} anchor="end" op={s.get(S.title2)} />

      <Stack x={STK.a} w={STK.w} n={stackA} op={stackOp} color="#9aa6bd" />
      <Label x={STK.a + STK.w / 2} y={stackTop(22.04) - 16} text="original order" size={24} color={INK} anchor="middle" op={stackOp} />
      {/* the stack's label, with what a turn is, from the moment it starts to grow; the 22 lands on its word */}
      <Label x={STK.a + STK.w + 6} y={BASE + 34} text="turns" size={28} color={INK} anchor="end" op={stackOp} weight={700} />
      <Label x={STK.a + STK.w + 6 - 78} y={BASE + 34} text="22" size={28} color={INK} anchor="end" op={stackOp * s.get(S.n114)} weight={700} />
      <Label x={STK.a + STK.w + 6} y={BASE + 64} text="(1 turn = a round of back-and-forth)" size={20} color={MUTED} anchor="end" op={stackOp} weight={500} />
      <Stack x={STK.b} w={STK.w} n={13.56 * stackB} op={stackOp} color={AMBER} />
      <Stack x={STK.c} w={STK.w} n={12.86 * stackB} op={stackOp} color={AMBER} />
      <Label x={(STK.b + STK.c + STK.w) / 2} y={stackTop(13.56) - 16} text="13 to 14" size={30} color={INK} anchor="middle" op={stackOp * clamp(stackB * 3 - 2)} weight={700} />
      <Label x={STK.b + STK.w / 2} y={BASE + 30} text="GLM-5.3" size={24} color={AMBER} anchor="middle" op={stackOp * clamp(stackB * 2)} />
      <Label x={STK.c + STK.w / 2} y={BASE + 30} text="DeepSeek" size={24} color={AMBER} anchor="middle" op={stackOp * clamp(stackB * 2)} />
      <Label x={STK.c + STK.w / 2} y={BASE + 58} text="V4-Pro" size={24} color={AMBER} anchor="middle" op={stackOp * clamp(stackB * 2)} />
      {n42 > 0.003 && (
        <g opacity={n42}>
          <path d={`M${STK.a + STK.w + 6},${stackTop(22.04)} h8 V${stackTop(13.56)} h-8`} fill="none" stroke={AMBER} strokeWidth={2.5} />
          <Label x={STK.a + STK.w + 22} y={stackTop(22.04) + 40} text="up to 42% fewer" size={24} color={AMBER} weight={700} />
        </g>
      )}
    </Camera>
    {/* one quiet note: the strip is the report, laid on its side */}
    {/* (it steps aside while the five settings' names are defined, so the stage stays readable) */}
    <Label x={40} y={34} text="the report is our picture; the numbers are the paper's" size={20} color={MUTED} weight={500} op={1 - clamp(s.get(S.setNotes) * 3)} />
    </>
  );
}
export const vizScene = () => scene;
