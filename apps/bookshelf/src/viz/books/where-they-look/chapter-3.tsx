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
const NARROW = BW.map((b, i) => (i === KEY ? BW[KEY] * 0.6 : b));

// the last frame: two guesses over two thinner copies of the strip
const S_TOP = { y: 178, h: 90 };
const S_BOT = { y: 368, h: 90 };
const WIN40 = W * 0.4;
/** the wide guess fronts three setup lines, wide enough to fill the window */
const WIDE_PICK = [1, 4, 6];
const WIDE_ORDER = [...WIDE_PICK, KEY, ...O0.filter((i) => !WIDE_PICK.includes(i) && i !== KEY)];
const WIDE_W = BW.map((b, i) => (WIDE_PICK.includes(i) ? 112 : b));
const WIDE_X = pack(WIDE_ORDER, WIDE_W);

// ── the right side ──
const BASE = 462;
const PER = 3;
const valY = (v: number) => BASE - v * PER;
const TILE = { h: 11, gap: 3 };
const stackTop = (n: number) => BASE - n * (TILE.h + TILE.gap) + TILE.gap;
const STK = { a: 930, b: 1030, c: 1130, w: 58 };

/** the five settings: mean change in task success after the cut, points (Table B.2) */
const SETTINGS = [
  { name: 'Telecom', d: 2.41 },
  { name: 'Code', d: 0.53 },
  { name: 'Code (proactive)', d: 3.31 },
  { name: 'Math', d: 1.25 },
  { name: 'Math (proactive)', d: 0.75 },
];
const BIG = 2;
const SET = { x: 940, w: 220, top: 192, step: 62, perPt: 10 };

// Telecom: solved out of 100, full replies against the opening greeting only
const TEL = { a: 960, b: 1110, w: 64 };
// solved out of 100 by order, given plenty of turns
const ORD = [
  { x: 940, v: 77.19, name: ['original', 'order'] },
  { x: 1040, v: 76.32, name: ['random', 'order'] },
  { x: 1140, v: 71.05, name: ['last line', 'first'] },
];
const ORD_W = 58;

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
  const n77 = tl.channel('n77', 0);
  const n100 = tl.channel('n100', 0);
  const lblRand = tl.channel('lblRand', 0);
  const lblLast = tl.channel('lblLast', 0);
  const signTxt = tl.channel('signTxt', 0);
  const repair = tl.channel('repair', 0);
  const crowd = tl.channel('crowd', 0);
  const narrow = tl.channel('narrow', 0);
  const wide = tl.channel('wide', 0);
  const guessRing = tl.channel('guessRing', 0);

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
  tl.tween(setTitle, 1, { at: voice.on(1, 'fell'), dur: 0.5, ease: ease.enter });
  tl.tween(setDrop, 1, { at: voice.on(1, 'fell') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(setBig, 1, { at: voice.on(1, '3.3'), dur: 0.5, ease: ease.enter });

  // 2 — tighten it and success collapses: 61 against 14 in 100
  tl.tween(win, W * 0.25, { at: voice.on(2, 'tighten'), dur: 0.9, ease: ease.move });
  tl.tween(setOp, 0, { at: voice.on(2, 'telecom'), dur: 0.6, ease: ease.move });
  const tTask = voice.on(2, 'a task');
  tl.tween(telOp, 1, { at: tTask, dur: 0.5, ease: ease.enter });
  tl.tween(task, 1, { at: tTask, dur: 0.5, ease: ease.enter });
  tl.tween(win, W, { at: voice.on(2, 'full'), dur: 0.9, ease: ease.move });
  tl.tween(telName, 1, { at: voice.on(2, 'full'), dur: 0.5, ease: ease.enter });
  tl.tween(telScale, 1, { at: voice.on(2, 'in 100'), dur: 0.5, ease: ease.enter });
  tl.tween(tel1, 60.53, { at: voice.on(2, 'about'), dur: 0.9, ease: ease.move });
  tl.tween(n61, 1, { at: voice.on(2, '61'), dur: 0.4, ease: ease.enter });
  tl.tween(win, W * 0.035, { at: voice.on(2, 'only'), dur: 1.0, ease: ease.move });
  tl.tween(tel2Op, 1, { at: voice.on(2, 'only'), dur: 0.5, ease: ease.enter });
  tl.tween(tel2, 14.04, { at: voice.on(2, '14') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(n14, 1, { at: voice.on(2, '14'), dur: 0.4, ease: ease.enter });

  // 3 — keep every word, change only the order
  const t3 = voice.at(3);
  tl.tween(task, 0, { at: t3, dur: 0.6, ease: ease.move });
  tl.tween(win, W * 0.4, { at: t3, dur: 1.0, ease: ease.move });
  tl.tween(order, 1, { at: voice.on(3, 'keep'), dur: 0.6, ease: ease.enter });
  tl.tween(keyAmb, 1, { at: voice.on(3, 'change'), dur: 0.6, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(3, 'change'), dur: 0.7, ease: ease.move });
  tl.tween(xs, pack(OKEY), { at: voice.on(3, 'comes') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lift, 0, { at: voice.on(3, 'comes') + 0.6, dur: 0.6, ease: ease.move });

  // 4 — 40% visible, original order: about 22 turns
  const t4 = voice.at(4);
  tl.tween(telOp, 0, { at: t4, dur: 0.6, ease: ease.move });
  tl.tween(order, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(pct40, 1, { at: voice.on(4, '40'), dur: 0.5, ease: ease.enter });
  tl.tween(xs, pack(O0), { at: voice.on(4, 'original'), dur: 1.0, ease: ease.move });
  tl.tween(stackOp, 1, { at: voice.on(4, 'took') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(stackA, 22.04, { at: voice.on(4, 'took') - 0.3, dur: 1.0, ease: ease.linear });
  tl.tween(n114, 1, { at: voice.on(4, '22'), dur: 0.5, ease: ease.enter });

  // 5 — the guessed line first: 13 to 14 turns, up to 42% fewer
  tl.tween(xs, pack(OKEY), { at: voice.on(5, 'front') - 0.15, dur: 1.0, ease: ease.move });
  tl.tween(stackB, 1, { at: voice.on(5, '13'), dur: 0.9, ease: ease.move });
  tl.tween(n42, 1, { at: voice.on(5, '42'), dur: 0.5, ease: ease.enter });

  // 6 — a random shuffle does about as well as the original; the last line first does worse: 71, down from 77
  for (const c of [stackOp, n42, n114]) tl.tween(c, 0, { at: voice.on(6, 'random'), dur: 0.6, ease: ease.move });
  tl.tween(xs, pack(ORAND), { at: voice.on(6, 'random'), dur: 1.0, ease: ease.move });
  tl.tween(lblRand, 1, { at: voice.on(6, 'random'), dur: 0.5, ease: ease.enter });
  const tOrig = voice.on(6, 'original');
  tl.tween(metOp, 1, { at: tOrig, dur: 0.5, ease: ease.enter });
  tl.tween(ord1, 1, { at: tOrig, dur: 0.8, ease: ease.move });
  tl.tween(ord2, 1, { at: tOrig + 0.5, dur: 0.8, ease: ease.move });
  tl.tween(lblRand, 0, { at: voice.on(6, 'always') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(xs, pack(OLAST), { at: voice.on(6, 'always'), dur: 1.0, ease: ease.move });
  tl.tween(lblLast, 1, { at: voice.on(6, 'always'), dur: 0.5, ease: ease.enter });
  tl.tween(ord3Op, 1, { at: voice.on(6, 'always'), dur: 0.5, ease: ease.enter });
  tl.tween(ord3, 1, { at: voice.on(6, '71') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(n71, 1, { at: voice.on(6, '71'), dur: 0.4, ease: ease.enter });
  tl.tween(n100, 1, { at: voice.on(6, 'in 100'), dur: 0.4, ease: ease.enter });
  tl.tween(n77, 1, { at: voice.on(6, '77'), dur: 0.4, ease: ease.enter });

  // 7 — the sign-off fills the window and pushes the repair steps out
  const t7 = voice.at(7);
  tl.tween(lblLast, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(xs, pack(OCLOSE), { at: t7, dur: 1.0, ease: ease.move });
  for (const c of [metOp, n71, n77, n100]) tl.tween(c, 0, { at: voice.on(7, 'routine'), dur: 0.6, ease: ease.move });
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

  // 8 — precise guesses helped most: a narrow guess beside a wide one
  const t8 = voice.at(8);
  for (const c of [crowd, signTxt, repair]) tl.tween(c, 0, { at: t8, dur: 0.5, ease: ease.move });
  const tPre = voice.on(8, 'precise');
  tl.tween(ws, NARROW, { at: tPre - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(xs, pack(OKEY, NARROW), { at: tPre - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(sy, S_TOP.y, { at: tPre - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(sh, S_TOP.h, { at: tPre - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(pct40, 0, { at: tPre - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(narrow, 1, { at: tPre, dur: 0.6, ease: ease.enter });
  tl.tween(stackOp, 1, { at: tPre + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(wide, 1, { at: voice.on(8, 'named'), dur: 0.8, ease: ease.move });
  tl.tween(guessRing, 1, { at: voice.on(8, 'before'), dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, m, xs, ws, sy, sh, lift, keyAmb, win, winOp, shade, user, reads, asst, setOp, setIn, setDrop, setTitle,
    setBig, telOp, telName, telScale, tel1, tel2Op, tel2, task, n61, n14, order, pct40, stackA, stackOp, n114, stackB,
    n42, metOp, ord1, ord2, ord3Op, ord3, n71, n77, n100, lblRand, lblLast, signTxt, repair, crowd, narrow, wide, guessRing,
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

/** A thinner copy of the strip for the last frame: the wide guess, three setup lines fronted, the repair steps out. */
function WideStrip({ op, life }: { op: number; life: number }) {
  if (op <= 0.003) return null;
  const y = S_BOT.y + (1 - op) * 30 + Math.sin(life * Math.PI * 2 * 7 + 1) * 2;
  const h = S_BOT.h;
  const winR = X0 + WIN40;
  return (
    <g opacity={op}>
      <clipPath id={`${ID}-wide`}>
        <rect x={0} y={y - 40} width={912} height={h + 80} />
      </clipPath>
      <g clipPath={`url(#${ID}-wide)`}>
        {WIDE_ORDER.map((i) => {
          const x = WIDE_X[i];
          const w = WIDE_W[i];
          const isKey = i === KEY;
          const guess = WIDE_PICK.includes(i);
          const out = x + w / 2 > winR;
          let tone = isKey ? AMBER : REPLY;
          if (out) tone = mix(tone, DIM, 0.65);
          return (
            <g key={i}>
              <path d={rr(x, y, w, h, 10)} fill={isKey ? '#3a2a12' : '#1b2232'} stroke={isKey ? AMBER : '#ffffff'} strokeOpacity={isKey ? 0.6 : 0.16} strokeWidth={1.5} />
              <path d={rowsPath(i, x, y, w, h)} fill={tone} opacity={guess ? 0.9 : 1} />
            </g>
          );
        })}
        <rect x={winR} y={y - 12} width={912 - winR} height={h + 24} rx={12} fill="#03050a" opacity={0.5} />
      </g>
      {/* the guess: three lines, drawn round in cyan like every guess */}
      <path d={rr(X0 - 7, y - 7, WIDE_X[WIDE_PICK[2]] + WIDE_W[WIDE_PICK[2]] - X0 + 14, h + 14, 13)} fill="none" stroke={CYAN} strokeWidth={2.2} strokeDasharray="7 5" />
      <WindowFrame x={X0 - 12} y={y - 18} w={WIN40 + 24} h={h + 36} op={1} />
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
    const outside = winOp > 0 ? clamp((x + w * 0.5 - winRight) / 30 + 0.5) * shade : 0;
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
  const narrow = s.get(S.narrow);
  const wide = s.get(S.wide);

  const setOp = s.get(S.setOp);
  const telOp = s.get(S.telOp);
  const metOp = s.get(S.metOp);

  return (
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
      <Label x={winRight} y={sy - 34} text="40% visible" size={28} color="#ffffff" anchor="end" op={s.get(S.pct40) * (1 - signTxt)} />

      {/* names on the strip */}
      <Label x={keyBlock.x + keyBlock.w / 2} y={keyBlock.y - 22} text="predicted line" size={26} color={AMBER} anchor="middle" op={lift} />
      <Label x={keyBlock.x + keyBlock.w / 2} y={keyBlock.y + sh + 40} text="repair steps" size={26} color={AMBER} anchor="middle" op={s.get(S.repair)} />
      <Label x={signBlock.x + 8} y={sy - 32} text="sign-off" size={26} color={REPLY} op={signTxt} />
      <Label x={signBlock.x + 8} y={sy + sh + 36} text="an example" size={20} color={MUTED} op={signTxt} weight={500} />
      <Label x={X0} y={452} text="same words, new order" size={30} color={INK} op={s.get(S.order)} />
      <Label x={X0} y={452} text="random order" size={30} color={INK} op={s.get(S.lblRand)} />
      <Label x={X0} y={452} text="last line first" size={30} color={INK} op={s.get(S.lblLast)} />
      <Label x={X0} y={452} text="the close crowds out the fix" size={30} color={INK} op={s.get(S.crowd)} />
      <Label x={X0} y={452} text="task = one troubleshooting case" size={26} color={MUTED} op={s.get(S.task)} weight={500} />

      {/* the last frame: a narrow guess and a wide one */}
      {narrow > 0.003 && (
        <path d={rr(keyBlock.x - 7, keyBlock.y - 7, keyBlock.w + 14, keyBlock.h + 14, 13)} fill={CYAN} fillOpacity={0.08 * s.get(S.guessRing)} stroke={CYAN} strokeWidth={2.2 + 1.2 * s.get(S.guessRing)} strokeDasharray="7 5" opacity={narrow} />
      )}
      <Label x={X0 - 12} y={S_TOP.y - 30} text="narrow guess: few lines" size={28} color={AMBER} op={narrow} weight={700} />
      <Label x={X0 + W - 12} y={S_TOP.y - 30} text="an example" size={20} color={MUTED} op={narrow} anchor="end" weight={500} />
      <WideStrip op={wide} life={life} />
      <Label x={X0 - 12} y={S_BOT.y - 30 + (1 - wide) * 30} text="wide guess: crowds the window" size={28} color={INK} op={wide} weight={700} />
      <Label x={X0 + W - 12} y={S_BOT.y - 30 + (1 - wide) * 30} text="an example" size={20} color={MUTED} op={wide} anchor="end" weight={500} />
      {/* five settings, each a little lower after the cut */}
      {setOp > 0.003 && (
        <g opacity={setOp}>
          <Label x={SET.x} y={116} text="average task success" size={22} color={MUTED} weight={500} />
          <Label x={SET.x} y={150} text="down in all 5 settings" size={26} color={INK} op={s.get(S.setTitle)} weight={700} />
          {SETTINGS.map((st, k) => {
            const p = stag(s.get(S.setIn), k, SETTINGS.length, 0.4);
            if (p <= 0.003) return null;
            const y = SET.top + k * SET.step;
            const cut = st.d * SET.perPt * s.get(S.setDrop);
            const big = k === BIG ? s.get(S.setBig) : 0;
            return (
              <g key={st.name} opacity={p}>
                <Label x={SET.x} y={y} text={st.name} size={22} color={k === BIG ? mix('#c5cede', ROSE, big) : '#c5cede'} />
                <rect x={SET.x} y={y + 8} width={SET.w * p} height={13} rx={6.5} fill="#8d99b0" />
                <rect x={SET.x} y={y + 30} width={Math.max(0, SET.w * p - cut)} height={13} rx={6.5} fill="#d6dcea" />
                {cut > 0.5 && <rect x={SET.x + SET.w - cut} y={y + 30} width={cut} height={13} rx={4} fill="none" stroke={ROSE} strokeWidth={1.6} strokeDasharray="3 2" />}
                {k === 0 && (
                  <g>
                    <Label x={SET.x + SET.w + 10} y={y + 21} text="before" size={20} color={MUTED} weight={500} />
                    <Label x={SET.x + SET.w + 10} y={y + 43} text="after" size={20} color={MUTED} weight={500} op={s.get(S.setDrop)} />
                  </g>
                )}
                {k === BIG && <Label x={1236} y={y} text="3.3 points" size={22} color={ROSE} op={big} anchor="end" weight={700} />}
              </g>
            );
          })}
        </g>
      )}

      {/* Telecom: solved out of 100, full replies against the opening greeting only */}
      {telOp > 0.003 && (
        <g opacity={telOp}>
          <Label x={TEL.a - 20} y={112} text="Telecom" size={30} color={INK} weight={700} op={s.get(S.telName)} />
          <Label x={TEL.a - 20} y={142} text="solved out of 100" size={24} color={MUTED} op={s.get(S.telScale)} />
          {[TEL.a, TEL.b].map((x) => (
            <rect key={x} x={x} y={valY(100)} width={TEL.w} height={100 * PER} rx={8} fill="#222a3a" />
          ))}
          <Label x={TEL.a - 10} y={valY(100) + 8} text="100" size={20} color={MUTED} anchor="end" weight={500} op={s.get(S.telScale)} />
          <Label x={TEL.a - 10} y={BASE} text="0" size={20} color={MUTED} anchor="end" weight={500} op={s.get(S.telScale)} />
          <rect x={TEL.a} y={valY(s.get(S.tel1))} width={TEL.w} height={s.get(S.tel1) * PER} rx={8} fill="#d6dcea" />
          <Label x={TEL.a + TEL.w / 2} y={valY(60.53) - 14} text="61" size={52} color="#d6dcea" op={s.get(S.n61)} weight={700} anchor="middle" />
          <Label x={TEL.a + TEL.w / 2} y={BASE + 32} text="full replies" size={24} color={INK} op={s.get(S.telName)} anchor="middle" />
          {s.get(S.tel2) > 0.05 && <rect x={TEL.b} y={valY(s.get(S.tel2))} width={TEL.w} height={s.get(S.tel2) * PER} rx={8} fill={ROSE} />}
          <Label x={TEL.b + TEL.w / 2} y={valY(14.04) - 14} text="14" size={52} color={ROSE} op={s.get(S.n14)} weight={700} anchor="middle" />
          <Label x={TEL.b + TEL.w / 2} y={BASE + 32} text="greeting only" size={24} color={INK} op={s.get(S.tel2Op)} anchor="middle" />
        </g>
      )}

      {/* solved out of 100 by order, given plenty of turns */}
      {metOp > 0.003 && (
        <g opacity={metOp}>
          <Label x={ORD[0].x - 10} y={112} text="tasks solved" size={26} color={INK} weight={700} />
          <Label x={ORD[0].x - 12} y={valY(100) + 8} text="100" size={20} color={MUTED} anchor="end" weight={500} op={s.get(S.n100)} />
          <Label x={ORD[0].x - 12} y={BASE} text="0" size={20} color={MUTED} anchor="end" weight={500} op={s.get(S.n100)} />
          <Label x={ORD[0].x - 10} y={140} text="given plenty of turns" size={22} color={MUTED} weight={500} />
          {ORD.map((o, k) => {
            const p = [s.get(S.ord1), s.get(S.ord2), s.get(S.ord3)][k];
            const op = k === 2 ? s.get(S.ord3Op) : clamp(p * 3);
            if (op <= 0.003) return null;
            const v = o.v * p;
            const color = k === 2 ? mix('#d6dcea', ROSE, p) : '#d6dcea';
            return (
              <g key={k} opacity={op}>
                <rect x={o.x} y={valY(100)} width={ORD_W} height={100 * PER} rx={8} fill="#222a3a" />
                <rect x={o.x} y={valY(v)} width={ORD_W} height={v * PER} rx={8} fill={color} />
                <Label x={o.x + ORD_W / 2} y={BASE + 28} text={o.name[0]} size={20} color={INK} anchor="middle" />
                <Label x={o.x + ORD_W / 2} y={BASE + 52} text={o.name[1]} size={20} color={INK} anchor="middle" />
              </g>
            );
          })}
          <line x1={ORD[0].x - 8} x2={ORD[2].x + ORD_W + 8} y1={valY(77.19)} y2={valY(77.19)} stroke="#ffffff" strokeWidth={2} strokeDasharray="6 4" opacity={s.get(S.ord1)} />
          <Label x={ORD[0].x + ORD_W / 2} y={valY(77.19) - 14} text="77" size={40} color={INK} op={s.get(S.n77)} weight={700} anchor="middle" />
          <Label x={ORD[2].x + ORD_W / 2} y={valY(71.05) + 42} text="71" size={38} color="#2a0d14" op={s.get(S.n71)} weight={800} anchor="middle" />
        </g>
      )}

      {/* turns per task: the original order against the two models' guesses moved to the front */}
      <Stack x={STK.a} w={STK.w} n={stackA} op={stackOp} color="#9aa6bd" label="22" />
      <Label x={STK.a + STK.w / 2} y={stackTop(22.04) - 52} text="turns" size={22} color={MUTED} anchor="middle" op={stackOp * clamp(stackA / 22)} weight={500} />
      <Label x={STK.a + STK.w + 14} y={stackTop(22.04) - 14} text="114 tasks" size={22} color={MUTED} op={s.get(S.n114) * stackOp} weight={500} />
      <Label x={STK.a + STK.w / 2} y={BASE + 28} text="original" size={20} color={INK} anchor="middle" op={stackOp * clamp(stackA / 22)} />
      <Label x={STK.a + STK.w / 2} y={BASE + 52} text="order" size={20} color={INK} anchor="middle" op={stackOp * clamp(stackA / 22)} />
      <Stack x={STK.b} w={STK.w} n={13.56 * stackB} op={stackOp} color={AMBER} />
      <Stack x={STK.c} w={STK.w} n={12.86 * stackB} op={stackOp} color={AMBER} />
      <Label x={(STK.b + STK.c + STK.w) / 2} y={stackTop(13.56) - 16} text="13 to 14" size={30} color={INK} anchor="middle" op={stackOp * clamp(stackB * 3 - 2)} weight={700} />
      <Label x={STK.b + STK.w / 2} y={BASE + 28} text="GLM-5.3" size={20} color={AMBER} anchor="middle" op={stackOp * clamp(stackB * 2)} />
      <Label x={STK.c + STK.w / 2} y={BASE + 28} text="DeepSeek" size={20} color={AMBER} anchor="middle" op={stackOp * clamp(stackB * 2)} />
      <Label x={STK.c + STK.w / 2} y={BASE + 52} text="V4-Pro" size={20} color={AMBER} anchor="middle" op={stackOp * clamp(stackB * 2)} />
      {n42 > 0.003 && (
        <g opacity={n42}>
          <path d={`M${STK.a + STK.w + 6},${stackTop(22.04)} h8 V${stackTop(13.56)} h-8`} fill="none" stroke={AMBER} strokeWidth={2.5} />
          <Label x={STK.a + STK.w + 22} y={stackTop(22.04) + 40} text="up to 42% fewer" size={24} color={AMBER} weight={700} />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
