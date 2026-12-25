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
  Gauge,
  Ghost,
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
  SHEET,
  Thread,
  bar,
  clamp,
  lerp,
  mix,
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

// the one chart for lines 1 and 2: one 0 to 100 scale
const G = { x: 760, w: 470, h: 30 };
const GY = { models: 140, all: 290, mid: 334 };

// one family, four versions (Table C.4): true heights from one baseline, no axis numbers
const VER_X = [842, 962, 1082, 1200];
const VER_BASE = 470;
const CAP = [280.04, 284.99, 300.64, 319.91].map((v) => VER_BASE - (v / 350) * 320);
const ACC = [46.82, 46.36, 50.68, 46.14].map((v) => VER_BASE - (v / 100) * 320);
const linePath = (ys: number[]) => ys.map((y, k) => `${k ? 'L' : 'M'}${VER_X[k]},${y.toFixed(1)}`).join(' ');

// fine-tuning: example turns, each with one line ringed in amber, feed a press
const PRESS = { x: 1000, y: 222 };
const CARDS = [
  { amber: 2, x: 776, y: 168 },
  { amber: 7, x: 790, y: 184 },
  { amber: 4, x: 804, y: 200 },
  { amber: 10, x: 818, y: 216 },
  { amber: 5, x: 832, y: 232 },
];
const CARD_K = 0.15;

// a dozen memory systems around the reply, each pointing at some line (an example)
const BOOKS = Array.from({ length: 12 }, (_, k) => {
  const a = ((-50 + (100 * k) / 11) * Math.PI) / 180;
  return { x: 650 + 300 * Math.cos(a), y: 300 + 210 * Math.sin(a), land: [0, 4, 6, 1, 8, 3, 10, 5, 0, 7, 11, 4][k] };
});
/** change in mid-reply Hit@1 against no memory, points (Table C.11): eleven frameworks, then OpenClaw */
const MEM = [1.18, 0.82, 0.77, 0.77, 0.67, 0.62, 0.51, 0.46, 0.41, 0.05, -0.1];
const OPENCLAW = -4.94;
const SC = { x: 1004, zero: 262, per: 28, dotX: 1024, dx: 15.5, w: 226 };

// the closing scatter: many guesses, few on line 3
const SCATTER = [0, 1, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 3];
const SCATTER_SLOT = slotOf(SCATTER);
const CODE_TINT = ['#93c5fd', '#c4b5fd', '#aab4c8', '#86efac', '#93c5fd', '#aab4c8', '#c4b5fd', '#aab4c8', '#86efac', '#93c5fd', '#aab4c8', '#c4b5fd'];
const INDENT = [0, 1, 1, 2, 2, 1, 0, 1, 2, 2, 1, 0];
/** where the small model's wrong pick lands when the answer is the last line */
const WRONG = 6;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const enter = tl.channel('enter', 0);
  const nums = tl.channel('nums', 1);
  const row = tl.channel('row', 0);
  const fam = tl.channel('fam', 0);
  const n8 = tl.channel('n8', 0);
  const n6 = tl.channel('n6', 0);
  const allT = tl.channel('allT', 0);
  const midT = tl.channel('midT', 0);
  const mid = tl.channel('mid', 0);
  const drop = tl.channel('drop', 0);
  const g1Op = tl.channel('g1Op', 0);
  const g1 = tl.channel('g1', 0);
  const best = tl.channel('best', 0);
  const n46 = tl.channel('n46', 0);
  const rule = tl.channel('rule', 0);
  const g2Op = tl.channel('g2Op', 0);
  const g2 = tl.channel('g2', 0);
  const g3Op = tl.channel('g3Op', 0);
  const byDef = tl.channel('byDef', 0);
  const modelsOut = tl.channel('modelsOut', 0);
  const verOp = tl.channel('verOp', 0);
  const ver = tl.channel('ver', 0);
  const cap = tl.channel('cap', 0);
  const capUp = tl.channel('capUp', 0);
  const acc = tl.channel('acc', 0);
  const accNo = tl.channel('accNo', 0);
  const pressOp = tl.channel('pressOp', 0);
  const feed = tl.channel('feed', 0);
  const press = tl.channel('press', 0);
  const tunedOp = tl.channel('tunedOp', 0);
  const tx = tl.channel('tx', 0);
  const sharp = tl.channel('sharp', 0);
  const tunedDrop = tl.channel('tunedDrop', 0);
  const g4Op = tl.channel('g4Op', 0);
  const g4 = tl.channel('g4', 0);
  const n52 = tl.channel('n52', 0);
  const gUp = tl.channel('gUp', 0);
  const lastAmb = tl.channel('lastAmb', 0);
  const hop = tl.channel('hop', ANS);
  const wrong = tl.channel('wrong', 0);
  const shortcut = tl.channel('shortcut', 0);
  const tools = tl.channel('tools', 0);
  const broken = tl.channel('broken', 0);
  const books = tl.channel('books', 0);
  const bookThr = tl.channel('bookThr', 0);
  const n12 = tl.channel('n12', 0);
  const scale = tl.channel('scale', 0);
  const dots = tl.channel('dots', 0);
  const band = tl.channel('band', 0);
  const claw = tl.channel('claw', 0);
  const eye = tl.channel('eye', 0);
  const eyeX = tl.channel('eyeX', 0);
  const inferred = tl.channel('inferred', 0);
  const code = tl.channel('code', 0);
  const codeLbl = tl.channel('codeLbl', 0);
  const scatter = tl.channel('scatter', 0);
  const notYet = tl.channel('notYet', 0);
  const slot = tl.channel('slot', 0);
  const n310 = tl.channel('n310', 0);
  const rise = tl.channel('rise', 0);
  const dimRest = tl.channel('dimRest', 0);
  const now = tl.channel('now', 0);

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

  // 1 — on mid-reply turns, the best of eight is right less than 46 times in 100
  tl.tween(g1Op, 1, { at: voice.on(1, 'mid-reply'), dur: 0.5, ease: ease.enter });
  const tEvery = voice.on(1, 'every');
  for (const c of [n8, n6, fam, allT, midT, mid]) tl.tween(c, 0, { at: tEvery - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(drop, 1, { at: tEvery, dur: 1.6, ease: ease.linear });
  tl.tween(best, 1, { at: tEvery, dur: 0.5, ease: ease.enter });
  tl.tween(g1, 45.71, { at: voice.on(1, '46') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(n46, 1, { at: voice.on(1, '46'), dur: 0.4, ease: ease.enter });

  // 2 — always guess last: just over half of all turns, and none of the mid-reply ones, by definition
  tl.tween(rule, 1, { at: voice.on(2, 'always'), dur: 0.9, ease: ease.move });
  tl.tween(g2Op, 1, { at: voice.on(2, 'always'), dur: 0.5, ease: ease.enter });
  tl.tween(g2, 54.59, { at: voice.on(2, 'just'), dur: 1.0, ease: ease.move });
  tl.tween(g3Op, 1, { at: voice.on(2, 'mid-reply'), dur: 0.5, ease: ease.enter });
  tl.tween(byDef, 1, { at: voice.on(2, 'never'), dur: 0.5, ease: ease.enter });

  // 3 — four versions of one family: general ability rises, mid-reply accuracy doesn't
  const t3 = voice.at(3);
  for (const c of [g1Op, best, n46, rule, g2Op, g3Op, byDef]) tl.tween(c, 0, { at: t3, dur: 0.6, ease: ease.move });
  tl.tween(modelsOut, 1, { at: t3, dur: 0.6, ease: ease.move });
  tl.tween(verOp, 1, { at: voice.on(3, 'four'), dur: 0.5, ease: ease.enter });
  tl.tween(ver, 1, { at: voice.on(3, 'four'), dur: 1.4, ease: ease.linear });
  tl.tween(cap, 1, { at: voice.on(3, 'general'), dur: 1.3, ease: ease.draw });
  tl.tween(capUp, 1, { at: voice.on(3, 'rising'), dur: 0.5, ease: ease.enter });
  tl.tween(acc, 1, { at: voice.on(3, 'mid-reply'), dur: 1.2, ease: ease.draw });
  tl.tween(accNo, 1, { at: voice.on(3, "didn't"), dur: 0.5, ease: ease.enter });

  // 4 — fine-tuning: example turns feed a press; the small model, Qwen3-8B, goes from 22 to 52 in 100
  const t4 = voice.at(4);
  tl.tween(verOp, 0, { at: t4, dur: 0.6, ease: ease.move });
  tl.tween(pressOp, 1, { at: voice.on(4, 'fine-tuning'), dur: 0.5, ease: ease.enter });
  tl.tween(feed, 1, { at: voice.on(4, 'examples'), dur: 1.8, ease: ease.linear });
  tl.tween(press, 1, { at: voice.on(4, 'job') - 0.2, dur: 0.3, ease: ease.move });
  tl.tween(press, 0, { at: voice.on(4, 'job') + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(tunedOp, 1, { at: voice.on(4, 'small'), dur: 0.5, ease: ease.enter });
  tl.tween(g4Op, 1, { at: voice.on(4, '22'), dur: 0.4, ease: ease.enter });
  tl.tween(g4, 22.01, { at: voice.on(4, '22'), dur: 0.6, ease: ease.enter });
  tl.tween(tx, 1, { at: voice.on(4, '22') + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(press, 1, { at: voice.on(4, '22') + 0.55, dur: 0.25, ease: ease.move });
  tl.tween(sharp, 1, { at: voice.on(4, '52') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(press, 0, { at: voice.on(4, '52'), dur: 0.4, ease: ease.move });
  tl.tween(g4, 52.34, { at: voice.on(4, '52'), dur: 1.0, ease: ease.move });
  tl.tween(n52, 1, { at: voice.on(4, '52'), dur: 0.4, ease: ease.enter });
  tl.tween(pressOp, 0, { at: voice.on(4, '52') + 0.8, dur: 0.6, ease: ease.move });
  tl.tween(tunedDrop, 1, { at: voice.on(4, '52') + 0.9, dur: 1.0, ease: ease.move });

  // 5 — the price: a shortcut away from the last line, and no valid tool calls
  tl.tween(gUp, 1, { at: voice.at(5) - 0.2, dur: 1.0, ease: ease.move });
  const tShort = voice.on(5, 'shortcut');
  tl.tween(shortcut, 1, { at: tShort, dur: 0.5, ease: ease.enter });
  tl.tween(lastAmb, 1, { at: tShort, dur: 0.7, ease: ease.move });
  tl.tween(hop, WRONG, { at: voice.on(5, 'rarely'), dur: 0.8, ease: ease.move });
  tl.tween(wrong, 1, { at: voice.on(5, 'found'), dur: 0.5, ease: ease.pop });
  tl.tween(tools, 1, { at: voice.on(5, 'calling'), dur: 0.6, ease: ease.enter });
  tl.tween(broken, 1, { at: voice.on(5, 'no'), dur: 1.0, ease: ease.move });

  // 6 — a dozen memory systems: most move the score under 1.5 points; OpenClaw lowers it
  const t6 = voice.at(6);
  for (const c of [g4Op, n52, tools, shortcut, tunedOp, broken, wrong]) tl.tween(c, 0, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(lastAmb, 0, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(books, 1, { at: voice.on(6, 'dozen'), dur: 1.2, ease: ease.linear });
  tl.tween(n12, 1, { at: voice.on(6, 'dozen'), dur: 0.5, ease: ease.enter });
  tl.tween(bookThr, 1, { at: voice.on(6, 'store'), dur: 1.6, ease: ease.linear });
  tl.tween(scale, 1, { at: voice.on(6, 'mostly'), dur: 0.5, ease: ease.enter });
  tl.tween(dots, 1, { at: voice.on(6, 'moved'), dur: 0.9, ease: ease.move });
  tl.tween(band, 1, { at: voice.on(6, 'under'), dur: 0.6, ease: ease.enter });
  tl.tween(claw, 1, { at: voice.on(6, 'OpenClaw'), dur: 0.8, ease: ease.move });

  // 7 — limits: inferred, not eye-tracked; mostly code
  const t7 = voice.at(7);
  for (const c of [books, bookThr, scale, n12]) tl.tween(c, 0, { at: t7, dur: 0.6, ease: ease.move });
  tl.tween(eye, 1, { at: voice.on(7, 'inferred'), dur: 0.5, ease: ease.enter });
  tl.tween(inferred, 1, { at: voice.on(7, 'not'), dur: 0.5, ease: ease.enter });
  tl.tween(eyeX, 1, { at: voice.on(7, 'measured'), dur: 0.6, ease: ease.draw });
  tl.tween(code, 1, { at: voice.on(7, 'writing'), dur: 0.8, ease: ease.move });
  tl.tween(codeLbl, 1, { at: voice.on(7, 'writing'), dur: 0.5, ease: ease.enter });

  // 8 — not reliably, yet
  const t8 = voice.at(8);
  for (const c of [eye, eyeX, inferred, code, codeLbl]) tl.tween(c, 0, { at: t8, dur: 0.6, ease: ease.move });
  tl.tween(scatter, 1, { at: voice.on(8, 'answer'), dur: 1.4, ease: ease.linear });
  tl.tween(notYet, 1, { at: voice.on(8, 'not'), dur: 0.5, ease: ease.pop });
  tl.tween(slot, 1, { at: voice.on(8, 'put'), dur: 0.5, ease: ease.enter });

  // 9 — picture a reply like that report, with the line you need on top
  const t9 = voice.at(9);
  tl.tween(scatter, 0, { at: t9, dur: 0.6, ease: ease.move });
  tl.tween(notYet, 0, { at: t9, dur: 0.6, ease: ease.move });
  tl.tween(nums, 0, { at: t9, dur: 0.8, ease: ease.move });
  tl.tween(n310, 1, { at: voice.on(9, 'report'), dur: 0.5, ease: ease.enter });
  tl.tween(rise, 1, { at: voice.on(9, 'line'), dur: 1.2, ease: ease.move });
  tl.tween(slot, 0, { at: voice.on(9, 'line') + 0.9, dur: 0.4, ease: ease.move });
  tl.tween(now, 1, { at: voice.on(9, 'right'), dur: 0.6, ease: ease.enter });
  tl.tween(dimRest, 1, { at: voice.on(9, 'look'), dur: 0.7, ease: ease.move });

  return {
    tl, cam, life, enter, nums, row, fam, n8, n6, allT, midT, mid, drop, g1Op, g1, best, n46, rule, g2Op, g2, g3Op, byDef,
    modelsOut, verOp, ver, cap, capUp, acc, accNo, pressOp, feed, press, tunedOp, tx, sharp, tunedDrop, g4Op, g4, n52,
    gUp, lastAmb, hop, wrong, shortcut, tools, broken, books, bookThr, n12, scale, dots, band, claw, eye, eyeX, inferred,
    code, codeLbl, scatter, notYet, slot, n310, rise, dimRest, now,
  };
}
const scene = buildScene();

function Notebook({ x, y, op }: { x: number; y: number; op: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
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

/** A name written inside the right end of a gauge's track. */
function Inside({ y, text, op, color = MUTED }: { y: number; text: string; op: number; color?: string }) {
  return <Label x={G.x + G.w - 14} y={y + G.h / 2 + 7} text={text} size={20} color={color} op={op} anchor="end" weight={600} />;
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const enter = s.get(S.enter);
  const float = Math.sin(life * Math.PI * 2 * 7) * 2;
  const lastAmb = s.get(S.lastAmb);
  const code = s.get(S.code);
  const rise = s.get(S.rise);
  const dimRest = s.get(S.dimRest);

  // ── the reply ──
  const bars: BarState[] = [];
  for (let i = 0; i < N; i++) {
    const isAns = i === ANS;
    const amb = isAns ? 1 - lastAmb : i === LAST ? lastAmb : 0;
    let tone = isAns || i === LAST ? mix(REPLY, AMBER, amb) : REPLY;
    if (!isAns) tone = mix(tone, CODE_TINT[i], code * (1 - amb));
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

  // ── the small model ──
  const tx = s.get(S.tx);
  const sharp = s.get(S.sharp);
  const tunedDrop = s.get(S.tunedDrop);
  const hop = s.get(S.hop);
  const tunedOp = s.get(S.tunedOp);
  const td = tunedDrop * tunedDrop * (3 - 2 * tunedDrop);
  const tunedX0 = lerp(812, 1170, tx);
  const tunedY0 = PRESS.y + float;
  const tunedX = lerp(tunedX0, MARK_X, td);
  const tunedY = lerp(tunedY0, rowMid(hop) + float, td) - Math.sin(td * Math.PI) * 50;
  const wrong = s.get(S.wrong);
  const tunedColor = mix(mix('#4f7f95', CYAN, sharp), ROSE, wrong);
  const press = s.get(S.press);
  const pressOp = s.get(S.pressOp);
  const feed = s.get(S.feed);
  const gUp = s.get(S.gUp);
  const g4y = lerp(362, 134, gUp);

  const books = s.get(S.books);
  const bookThr = s.get(S.bookThr);
  const scale = s.get(S.scale);
  const dots = s.get(S.dots);
  const band = s.get(S.band);
  const claw = s.get(S.claw);
  const scatter = s.get(S.scatter);
  const slot = s.get(S.slot);
  const verOp = s.get(S.verOp);
  const ver = s.get(S.ver);
  const rule = s.get(S.rule);

  return (
    <Camera {...s.get(S.cam)}>
      <Motes life={life} />
      <Reply id={ID} bars={bars} op={clamp(enter * 2)} life={life * 5} numbers={s.get(S.nums)}>
        {slot > 0.003 && <path d={rr(COL.x - 10, rowY(0) - 10 + float, COL.w * ANS_LEN + 20, COL.h + 20, 10)} fill="none" stroke={AMBER} strokeWidth={2.6} strokeDasharray="9 7" opacity={slot} />}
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

      {/* the one chart: models' best on mid-reply turns; always-last on all turns and on mid-reply turns */}
      <Label x={G.x} y={GY.models - 14} text="best of 8 models" size={28} color={CYAN} op={s.get(S.best) * s.get(S.g1Op)} weight={700} />
      <Gauge x={G.x} y={GY.models} w={G.w} h={G.h} value={s.get(S.g1)} op={s.get(S.g1Op)} color={CYAN} mark={s.get(S.n46) > 0.003 ? 46 : undefined} />
      <Inside y={GY.models} text="mid-reply turns only" op={s.get(S.g1Op)} />
      <Label x={G.x} y={GY.models + G.h + 54} text="under 46 in 100" size={40} color={CYAN} op={s.get(S.n46)} weight={700} />
      <Label x={G.x + G.w} y={GY.models + G.h + 54} text="1,945 turns" size={22} color={MUTED} op={s.get(S.n46)} anchor="end" weight={500} />

      <Label x={G.x} y={GY.all - 14} text="always guess last" size={28} color={CARD} op={s.get(S.g2Op)} weight={700} />
      <Gauge x={G.x} y={GY.all} w={G.w} h={G.h} value={s.get(S.g2)} op={s.get(S.g2Op)} color={CARD} />
      <Inside y={GY.all} text="all turns" op={s.get(S.g2Op)} />
      <Gauge x={G.x} y={GY.mid} w={G.w} h={G.h} value={0} op={s.get(S.g3Op)} color={CARD} track="#3a2530" />
      <Inside y={GY.mid} text="mid-reply turns only" op={s.get(S.g3Op)} color="#d9a3ae" />
      <Label x={G.x} y={GY.mid + G.h + 40} text="none, by definition" size={28} color={ROSE} op={s.get(S.byDef)} weight={700} />
      <Marker x={MARK_X + 6} y={lerp(ROW.y - 160, rowMid(LAST), rule) + float} r={11} op={rule} color={CARD} life={life} />
      <Label x={MARK_X + 28} y={rowMid(LAST) - 18} text="always last" size={22} color={CARD} op={rule} />

      {/* one family, four versions: general capability climbs, mid-reply accuracy doesn't */}
      {verOp > 0.003 && (
        <g opacity={verOp}>
          <Label x={790} y={104} text="one model family, four versions" size={26} color={MUTED} op={1} />
          <line x1={VER_X[0] - 30} x2={VER_X[3] + 20} y1={VER_BASE} y2={VER_BASE} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={1.5} />
          {VER_X.map((x, k) => {
            const p = stag(ver, k, 4, 0.5);
            return p > 0.003 ? (
              <g key={k} opacity={p}>
                <line x1={x} x2={x} y1={160} y2={VER_BASE} stroke="#ffffff" strokeOpacity={0.08} strokeWidth={1.5} />
                <Marker x={x + (1 - p) * -30} y={140 + float} r={12} op={1} life={life + k * 0.02} />
              </g>
            ) : null;
          })}
          {s.get(S.cap) > 0.003 && (
            <g>
              <path d={linePath(CAP)} fill="none" stroke="#d6dcea" strokeWidth={3.5} strokeLinejoin="round" pathLength={1} strokeDasharray={`${s.get(S.cap)} 2`} />
              {CAP.map((y, k) => (s.get(S.cap) * 3 >= k ? <circle key={k} cx={VER_X[k]} cy={y} r={6} fill="#d6dcea" /> : null))}
              <Label x={790} y={252} text="general capability" size={26} color="#d6dcea" weight={700} op={clamp(s.get(S.cap) * 3)} />
              <Label x={790} y={284} text="up each time" size={24} color={MUTED} op={s.get(S.capUp)} />
            </g>
          )}
          {s.get(S.acc) > 0.003 && (
            <g>
              <path d={linePath(ACC)} fill="none" stroke={CYAN} strokeWidth={3.5} strokeLinejoin="round" pathLength={1} strokeDasharray={`${s.get(S.acc)} 2`} />
              {ACC.map((y, k) => (s.get(S.acc) * 3 >= k ? <circle key={k} cx={VER_X[k]} cy={y} r={6} fill={CYAN} /> : null))}
              <Label x={790} y={372} text="mid-reply accuracy" size={26} color={CYAN} weight={700} op={clamp(s.get(S.acc) * 3)} />
              <Label x={790} y={404} text="no steady rise" size={24} color={MUTED} op={s.get(S.accNo)} />
            </g>
          )}
        </g>
      )}

      {/* fine-tuning: example turns feed the press */}
      {pressOp > 0.003 && (
        <g opacity={pressOp}>
          <Label x={PRESS.x} y={104} text="fine-tuning" size={30} color={INK} anchor="middle" weight={700} />
          {CARDS.map((c, k) => {
            const p = clamp(feed * (CARDS.length + 2) - k);
            const e = p * p * (3 - 2 * p);
            if (feed <= 0.003 || e >= 0.999) return null;
            const cx = lerp(c.x, PRESS.x - (SHEET.w * CARD_K) / 2, e);
            const cy = lerp(c.y, PRESS.y - (SHEET.h * CARD_K) / 2, e);
            return <Ghost key={k} x={cx - SHEET.x * CARD_K} y={cy - SHEET.y * CARD_K} k={CARD_K} op={clamp(feed * 8) * (1 - e * e)} amber={c.amber} />;
          })}
          <Label x={776} y={154} text="examples" size={22} color={MUTED} op={clamp(feed * 6) * (1 - clamp(feed * 1.4 - 0.4))} weight={500} />
          {/* the press's frame: two rails holding the plates */}
          <rect x={PRESS.x - 84} y={124} width={8} height={196} rx={4} fill="#5c6478" />
          <rect x={PRESS.x + 76} y={124} width={8} height={196} rx={4} fill="#5c6478" />
          {press > 0.05 && <circle cx={PRESS.x} cy={PRESS.y + float} r={40 + 50 * press} fill={CYAN} opacity={0.14 * press} />}
          <path d={rr(PRESS.x - 72, lerp(140, 194, press), 144, 22, 6)} fill="#9aa6bd" />
          <path d={rr(PRESS.x - 72, lerp(282, 228, press), 144, 22, 6)} fill="#9aa6bd" />
          <rect x={PRESS.x - 72} y={lerp(140, 194, press)} width={144} height={4} rx={2} fill="#ffffff" opacity={0.35} />
          <rect x={PRESS.x - 72} y={lerp(282, 228, press)} width={144} height={4} rx={2} fill="#ffffff" opacity={0.35} />
        </g>
      )}
      {tunedOp > 0.003 && (
        <g opacity={tunedOp}>
          <Marker x={tunedX} y={tunedY} r={lerp(11, 16, sharp)} color={tunedColor} life={life} fill={sharp * 0.4} op={1} />
          {wrong > 0.003 && (
            <path d={`M${tunedX - 7},${tunedY - 7} L${tunedX + 7},${tunedY + 7} M${tunedX + 7},${tunedY - 7} L${tunedX - 7},${tunedY + 7}`} stroke={ROSE} strokeWidth={3.5} strokeLinecap="round" opacity={wrong} />
          )}
          <Label x={tunedX + (td > 0.5 ? 34 : 0)} y={tunedY + (td > 0.5 ? -24 : 44)} text="Qwen3-8B" size={22} color={mix('#9fd8ef', ROSE, wrong)} anchor={td > 0.5 ? 'start' : 'middle'} op={td > 0.05 && td < 0.95 ? 0 : 1} weight={600} />
        </g>
      )}
      <Label x={MARK_X + 40} y={rowMid(WRONG) + 16} text="shortcut:" size={28} color={ROSE} op={s.get(S.shortcut)} weight={700} />
      <Label x={MARK_X + 40} y={rowMid(WRONG) + 50} text="avoids the last line" size={28} color={ROSE} op={s.get(S.shortcut)} />

      {/* the small model's gauge */}
      <Label x={G.x} y={g4y - 14} text="small model: Qwen3-8B" size={28} color={CYAN} op={s.get(S.g4Op)} weight={700} />
      <Gauge x={G.x} y={g4y} w={G.w} h={G.h} value={s.get(S.g4)} op={s.get(S.g4Op)} color={CYAN} />
      <Inside y={g4y} text="mid-reply turns only" op={s.get(S.g4Op)} />
      <Label x={G.x} y={g4y + G.h + 54} text={s.get(S.n52) > 0.01 ? '22 → 52 in 100' : '22 in 100'} size={40} color={CYAN} op={s.get(S.g4Op) * clamp(s.get(S.g4) / 5)} weight={700} />

      {/* the tools */}
      <Toolbox x={1110} y={350} op={s.get(S.tools)} broken={s.get(S.broken)} />
      <Label x={1110} y={452} text="lost its tools" size={30} color={ROSE} anchor="middle" op={s.get(S.broken)} weight={700} />

      {/* a dozen memory systems */}
      {BOOKS.map((b, k) => {
        const p = clamp(books * 13 - k);
        return (
          <g key={k}>
            <Thread x0={b.x - 16} y0={b.y + float} x1={COL.x + COL.w * (b.land === ANS ? ANS_LEN : LEN[b.land]) + 16} y1={rowMid(b.land) + float} p={clamp(bookThr * 13 - k)} op={p * 0.7} color={CYAN} width={1.3} bow={0.3} />
            <Notebook x={b.x} y={b.y + float} op={p} />
          </g>
        );
      })}
      <Label x={760} y={92} text="12 memory systems" size={28} color={INK} op={s.get(S.n12)} weight={700} />
      <Label x={1236} y={92} text="an example" size={20} color={MUTED} op={s.get(S.n12) * clamp(bookThr * 3)} weight={500} anchor="end" />
      {scale > 0.003 && (
        <g opacity={scale}>
          <Label x={SC.x} y={150} text="change in mid-reply" size={22} color={MUTED} weight={500} />
          <Label x={SC.x} y={176} text="score, points" size={22} color={MUTED} weight={500} />
          {band > 0.003 && <rect x={SC.x + 6} y={SC.zero - 1.5 * SC.per} width={SC.w - 12} height={3 * SC.per} rx={8} fill={CYAN} opacity={0.1 * band} />}
          <line x1={SC.x} x2={SC.x + SC.w} y1={SC.zero} y2={SC.zero} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={2} />
          <Label x={SC.x - 8} y={SC.zero + 7} text="0" size={20} color={MUTED} anchor="end" weight={500} />
          {MEM.map((v, k) => (
            <circle key={k} cx={SC.dotX + k * SC.dx} cy={SC.zero - v * SC.per * dots} r={5} fill={CYAN} opacity={clamp(dots * 4)} />
          ))}
          <Label x={SC.x + 6} y={SC.zero + 1.5 * SC.per + 30} text="most within 1.5" size={22} color={INK} op={band} weight={600} />
          <Label x={SC.x + 6} y={SC.zero + 1.5 * SC.per + 56} text="points of zero" size={22} color={INK} op={band} weight={600} />
          {claw > 0.003 && <circle cx={SC.dotX + 11 * SC.dx + 6} cy={SC.zero - OPENCLAW * SC.per * claw} r={6.5} fill={ROSE} />}
          <Label x={SC.x + SC.w} y={SC.zero - OPENCLAW * SC.per + 40} text="OpenClaw: worse" size={24} color={ROSE} op={clamp(claw * 2 - 1)} anchor="end" weight={700} />
        </g>
      )}

      {/* limits */}
      <Eye x={1000} y={236} s={1.2} op={s.get(S.eye)} cross={s.get(S.eyeX)} look={Math.sin(life * 60) * 0.6} />
      <Label x={1000} y={336} text="inferred, not eye-tracked" size={28} color={INK} anchor="middle" op={s.get(S.inferred)} />
      <Label x={1000} y={420} text="mostly writing code" size={28} color="#c4b5fd" anchor="middle" op={s.get(S.codeLbl)} mono />

      {/* the closing scatter */}
      {scatter > 0.003 &&
        SCATTER.map((b, k) => {
          const p = clamp(scatter * (SCATTER.length + 2) - k);
          return <Marker key={k} x={MARK_X + SCATTER_SLOT[k] * 28} y={rowMid(b) + float - (1 - p) * 30} r={10} op={p} color={TINTS[k % TINTS.length]} life={life + k * 0.01} />;
        })}
      <Label x={800} y={276} text="Not reliably," size={60} color={INK} op={s.get(S.notYet)} weight={800} />
      <Label x={800} y={344} text="yet." size={60} color={INK} op={s.get(S.notYet)} weight={800} />

      {/* the report again, the line you need on top */}
      <Label x={800} y={196} text="310" size={72} color={INK} op={s.get(S.n310)} weight={700} />
      <Label x={942} y={196} text="words" size={30} color={MUTED} op={s.get(S.n310)} />
      <Label x={800} y={318} text="what matters" size={48} color={AMBER} op={s.get(S.now)} weight={800} />
      <Label x={800} y={376} text="right now" size={48} color={AMBER} op={s.get(S.now)} weight={800} />
    </Camera>
  );
}
export const vizScene = () => scene;
