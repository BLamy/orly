// Checked Before Written, chapter 4: a wall of tiles, one per task, lights up as the loop passes more of them; each
// result gets its own true count (114, 17, 108, 24) and its own object, and the chapter ends at the ledger with the rule.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ReactNode } from 'react';
import type { SceneState } from '../../core';
import {
  CHECK,
  CYAN,
  Chalkboard,
  DIM,
  EvidenceCard,
  FONT,
  Glow,
  Hands,
  INK,
  Label,
  Lamp,
  Ledger,
  Lens,
  ORANGE,
  ROSE,
  Stamp,
  TXT,
  YELLOW,
  clamp,
  lerp,
  mix,
  scribble,
  span,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'checked-before-written-4';

// ── the wall: 19 by 6 = 114 tiles; the desktop test hides its right-hand column, 18 by 6 = 108. It has two faces,
//    WeaveBench (0) and OSWorld (1); Terminal-Bench is a terminal window, not tiles ──
const P = 50;
const S = 42;
const ROWS = 6;
const N = 114;
const posIn = (i: number, cols: number): [number, number] => {
  const c = i % cols;
  const r = Math.floor(i / cols);
  return [(c - (cols - 1) / 2) * P, (r - (ROWS - 1) / 2) * P];
};
let seed = 404;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const shuffled = (n: number) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  const rank = new Array<number>(n);
  a.forEach((tile, r) => (rank[tile] = r));
  return rank;
};
const RANK = shuffled(N);
// the 17 game tasks: the bottom row, less its two end tiles
const GAME: number[] = [];
for (let c = 1; c < 18; c++) GAME.push((ROWS - 1) * 19 + c);
const GAME_SLOT = new Map(GAME.map((t, k) => [t, k]));
// the video-stream task
const VID = 2 * 19 + 11;

const HOME = { x: 640, y: 346, k: 1 };
// line 6: the Terminal-Bench window and its 0 to 100% gauge
const TERM = { x: 640, y: 300, w: 640, h: 220 };
const TERM_INK = [scribble(-260, -60, 300, 431, 2.4), scribble(-260, -24, 420, 432, 2.4), scribble(-260, 12, 220, 433, 2.4)];
const TG = { x0: 360, x1: 920, y: 482 };
const tgX = (v: number) => TG.x0 + (TG.x1 - TG.x0) * v;
const SIDE = { x: 372, y: 300, k: 0.66 };
type W = { x: number; y: number; k: number };
type XY = { x: number; y: number };

// line 3: the video stream job, one tile grown alone
const VID_AT = { x: 760, y: 182, s: 2.4 };
const LANE_CARD = { x: 902, y: 182 };
const lanePath = (y: number, ph: number, flat: boolean) => {
  let d = '';
  for (let x = -50; x <= 50; x += 5) {
    const f = flat && x > 0 && x < 30;
    const yy = f ? y + 3 : y + Math.sin(x * 0.2 + ph) * 3;
    d += `${d ? 'L' : 'M'}${x},${yy.toFixed(1)}`;
  }
  return d;
};
const LANES = [lanePath(-18, 0, true), lanePath(0, 1.7, false), lanePath(18, 3.1, false)];
const VG = { x0: 720, x1: 1200, y: 424 };
/** line 2: the two gauges' centres and their tops (0 to 1 over 200 px, from 440), and the gap bracket between them */
const GX = [886, 1110];
const G_TOP = [440 - 200 * 0.733, 440 - 200 * 0.68];
const GAP_X = (GX[0] + GX[1]) / 2;

// line 4: two walls of 108, side by side: 18 by 6 each
const OS_P = 30;
const OS_COLS = 18;
const OS_L = { x: 335, y: 360 };
const OS_R = { x: 945, y: 360 };
const osPos = (i: number): [number, number] => [((i % OS_COLS) - (OS_COLS - 1) / 2) * OS_P, (Math.floor(i / OS_COLS) - (ROWS - 1) / 2) * OS_P];
/** the right wall's 99 dark tiles: everything but the first nine of the top row */
const DARK99 = (() => {
  const x0 = -(OS_COLS / 2) * OS_P - 6;
  const x9 = 0;
  const x1 = (OS_COLS / 2) * OS_P + 6;
  const y0 = -(ROWS / 2) * OS_P - 6;
  const y1 = -(ROWS / 2 - 1) * OS_P;
  const y2 = (ROWS / 2) * OS_P + 6;
  return `M${x9},${y0} H${x1} V${y2} H${x0} V${y1} H${x9} Z`;
})();

// line 5: two made-up task cards; a checker can send a wrong result back, but it can't add a skill
const CARD_L = { x: 300, y: 300 };
const CARD_R = { x: 690, y: 300 };
const BOARD6 = { x: 1070, y: 300 };
/** a card's trip to the worker's slate and back: u 0..1, there at 0.5 */
const tripTo = (from: XY, u: number): XY & { k: number } => {
  const e = clamp(u < 0.5 ? u * 2 : 2 - u * 2);
  const to = { x: BOARD6.x, y: BOARD6.y };
  return { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) - Math.sin(Math.PI * e) * 110, k: lerp(1, 0.42, e) };
};
const CARD = { w: 340, h: 250 };
const ARROW_L = `M${CARD_L.x + 60},${CARD_L.y - CARD.h / 2 - 8} C${560},${96} ${930},${110} ${BOARD6.x - 30},${BOARD6.y - 76}`;
const ARROW_R = `M${CARD_R.x + 60},${CARD_R.y - CARD.h / 2 - 8} C${830},${150} ${960},${160} ${BOARD6.x - 46},${BOARD6.y - 66}`;

// lines 6 and 7: the data-science category: two plain bars on one 0 to 100 scale (the paper gives only its two scores)
const DSB = { y0: 480, h: 250, xA: 300, xB: 470, w: 120, x0: 214, x1: 556 };
const dsH = (v: number) => DSB.h * v;
/** line 7: the paper's reading, on the right of the bars */
const SEAL7 = { x: 950, y: 300 };
const ANSWER7 = { x: 900, y: 462 };
const ANSWER7_INK = scribble(-112, 14, 140, 977, 2.2);

// line 8: tokens per task on the game tasks, to one scale from zero
const BAR0 = 400;
const PER_M = 19.5;
const BARS = [
  { y: 214, model: 0, loop: false },
  { y: 262, model: 0, loop: true },
  { y: 384, model: 1, loop: false },
  { y: 432, model: 1, loop: true },
];

// the ending
const LED = { x: 640, y: 214, s: 0.7 };
const ledRow = (i: number) => LED.y + (74 + 36 * i) * LED.s;
const HANDS9 = { x: 250, y: 330 };
const LENS9 = { x: 1062, y: 350 };
const SLIP9 = { x: 1062, y: 492 };
/** the page corner the misread test turns rose: the right page's top outer corner */
/** where the misread test goes into the book: the right page */
const INTO = { x: LED.x + 130 * LED.s, y: LED.y + 150 * LED.s };
const LEDGER_EYE_X = -200;
const SLIP9_INK = [scribble(-86, 4, 150, 981, 2.2), scribble(-86, 26, 120, 982, 2.2)];
/** the grey rows the lens stamps, one after another, at the very end; the first is where the worker ticks itself */
const STAMP_ROWS = [1, 5, 7];
/** the tab strip: which part of the chapter this is */
const TABS = ['gains', 'limits', 'cost'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const tabA = tl.channel('tabA', 0);
  const tab = tl.channel('tab', 0);
  /** line 0: the chapter's question, until the tab strip comes in */
  const q0 = tl.channel('q0', 0);
  const qwenTag = tl.channel('qwenTag', 0);
  /** the model's name in the tag lights on "Qwen" */
  const qwenLit = tl.channel('qwenLit', 0);
  /** ' in Claude Code' after the model's name: there from the start, lit on "a standard coding tool" */
  const toolLit = tl.channel('toolLit', 0);
  const ghost518 = tl.channel('ghost518', 0);
  const rise = tl.channel('rise', 0);
  const wall = tl.channel<W>('wall', HOME);
  const wallA = tl.channel('wallA', 1);
  const wallDim = tl.channel('wallDim', 0);
  const benchLbl = tl.channel('benchLbl', 0);
  const tWB = tl.channel('tWB', 0);
  const t114 = tl.channel('t114', 0);
  const gCursor = tl.channel('gCursor', 0);
  const gPrompt = tl.channel('gPrompt', 0);
  const wbLit = tl.channel('wbLit', 0);
  const scan = tl.channel('scan', 0);
  const n518 = tl.channel('n518', 0);
  const n807 = tl.channel('n807', 0);
  const passLbl = tl.channel('passLbl', 0);
  const gameOut = tl.channel('gameOut', 0);
  const gameA = tl.channel('gameA', 1);
  const gamesLbl = tl.channel('gamesLbl', 0);
  const gauges = tl.channel('gauges', 0);
  const gWeak = tl.channel('gWeak', 0);
  const gStrong = tl.channel('gStrong', 0);
  const gFillL = tl.channel('gFillL', 0);
  const gFillR = tl.channel('gFillR', 0);
  /** the Opus gauge's name, lit on "Claude Opus" */
  const gStrongLit = tl.channel('gStrongLit', 0);
  /** the bracket between the two gauges' tops */
  const gap = tl.channel('gap', 0);
  const term = tl.channel('term', 0);
  const tTB = tl.channel('tTB', 0);
  const screensLbl = tl.channel('screensLbl', 0);
  const tbGauge = tl.channel('tbGauge', 0);
  const tbVal = tl.channel('tbVal', 0.697);
  const tbAfter = tl.channel('tbAfter', 0);
  /** the all-tasks result, kept as one line once the data-science runs take the stage */
  const tbSum = tl.channel('tbSum', 0);
  const vidOut = tl.channel('vidOut', 0);
  const vidTitle = tl.channel('vidTitle', 0);
  const vidGauge = tl.channel('vidGauge', 0);
  const vidVal = tl.channel('vidVal', 0);
  const n059 = tl.channel('n059', 0);
  const n092 = tl.channel('n092', 0);
  const loop4 = tl.channel('loop4', 0);
  const cards = tl.channel('cards', 0);
  const cardInk = tl.channel('cardInk', 0);
  const tOS = tl.channel('tOS', 0);
  const t108 = tl.channel('t108', 0);
  const osLit = tl.channel('osLit', 0);
  const pubLbl = tl.channel('pubLbl', 0);
  const loopLbl5 = tl.channel('loopLbl5', 0);
  const bracket = tl.channel('bracket', 0);
  const os2 = tl.channel('os2', 0);
  const osL = tl.channel('osL', 0);
  const osR = tl.channel('osR', 0);
  const hybrid = tl.channel('hybrid', 0);
  // line 6
  const cluster = tl.channel('cluster', 0);
  const board6 = tl.channel('board6', 0);
  const lensA = tl.channel('lensA', 0);
  const lens = tl.channel<XY>('lens', { x: 1180, y: 140 });
  const flag = tl.channel('flag', 0);
  const arrow = tl.channel('arrow', 0);
  const trip1 = tl.channel('trip1', 0);
  const lockA = tl.channel('lockA', 0);
  const lockFlag = tl.channel('lockFlag', 0);
  const trip2 = tl.channel('trip2', 0);
  const trip3 = tl.channel('trip3', 0);
  const arrowR = tl.channel('arrowR', 0);
  const fixedLbl = tl.channel('fixedLbl', 0);
  // line 7
  const ds = tl.channel('ds', 0);
  const dsA = tl.channel('dsA', 0);
  const dsB = tl.channel('dsB', 0);
  const dsScale = tl.channel('dsScale', 1);
  const seal7 = tl.channel('seal7', 0);
  const def7 = tl.channel('def7', 0);
  const readLbl = tl.channel('readLbl', 0);
  const sealRose = tl.channel('sealRose', 0);
  const answer7 = tl.channel('answer7', 0);
  const lens7A = tl.channel('lens7A', 0);
  const lens7 = tl.channel('lens7', 0);
  const tick7 = tl.channel('tick7', 0);
  // line 8
  const barsTitle = tl.channel('barsTitle', 0);
  const qName = tl.channel('qName', 0);
  const oName = tl.channel('oName', 0);
  const qAlone = tl.channel('qAlone', 0);
  const qLoop = tl.channel('qLoop', 0);
  const oAlone = tl.channel('oAlone', 0);
  const oLoop = tl.channel('oLoop', 0);
  const oLoopA = tl.channel('oLoopA', 0);
  const legA = tl.channel('legA', 0);
  const legL = tl.channel('legL', 0);
  const qHi = tl.channel('qHi', 0);
  const oHi = tl.channel('oHi', 0);
  const bars = tl.channel('bars', 1);
  const third = tl.channel('third', 0);
  const suggest = tl.channel('suggest', 0);
  const barsOff = tl.channel('barsOff', 0);
  // the ending
  const ledger = tl.channel('ledger', 0);
  const hands = tl.channel('hands', 0);
  const handsGlow = tl.channel('handsGlow', 0);
  const lens2 = tl.channel<XY>('lens2', { x: 1220, y: 120 });
  const lens2A = tl.channel('lens2A', 0);
  const decided = tl.channel('decided', 0);
  const decideLbl = tl.channel('decideLbl', 0);
  const checkerLbl = tl.channel('checkerLbl', 0);
  const unlessLbl = tl.channel('unlessLbl', 0);
  const source = tl.channel('source', 0);
  const slip9 = tl.channel('slip9', 0);
  const q9 = tl.channel('q9', 0);
  const rule = tl.channel('rule', 0);
  const ruleLit = tl.channel('ruleLit', 0);
  const ask = tl.channel('ask', 0);
  const askUp = tl.channel('askUp', 0);
  const note9 = tl.channel('note9', 0);
  const slipIn = tl.channel('slipIn', 0);
  const corner = tl.channel('corner', 0);
  const selfTick = tl.channel('selfTick', 0);
  const strike = tl.channel('strike', 0);
  /** line 10: the worker's own tick in the first grey row, then the lens's three stamps */
  const selfTick2 = tl.channel('selfTick2', 0);
  const stamp = tl.channel('stamp', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — a wall of 114 tiles rises, one per task: a benchmark, WeaveBench; clicking and typing
  tl.tween(rise, 1, { at: 0, dur: 1.8, ease: ease.linear });
  tl.tween(q0, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(q0, 0, { at: voice.at(1) - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(benchLbl, 1, { at: voice.on(0, 'benchmark') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(benchLbl, 0, { at: voice.on(0, 'WeaveBench') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(tWB, 1, { at: voice.on(0, 'WeaveBench') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(t114, 1, { at: voice.on(0, '114') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(gCursor, 1, { at: voice.on(0, 'clicking') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gPrompt, 1, { at: voice.on(0, 'typing') - 0.1, dur: 0.6, ease: ease.enter });

  // 1 — alone: 51.8% of the tiles light; inside the loop: 80.7%
  tl.tween(gCursor, 0, { at: voice.at(1) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(gPrompt, 0, { at: voice.at(1) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(scan, 1, { at: voice.on(1, 'alone') - 0.1, dur: voice.on(1, '51.8') - voice.on(1, 'alone'), ease: ease.linear });
  tl.tween(passLbl, 1, { at: voice.on(1, 'passed') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wbLit, 59, { at: voice.on(1, '51.8') - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(n518, 1, { at: voice.on(1, '51.8') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(wbLit, 92, { at: voice.on(1, 'inside') - 0.1, dur: voice.on(1, '80.7') - voice.on(1, 'inside') + 0.4, ease: ease.linear });
  tl.tween(n518, 0, { at: voice.on(1, '80.7') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(ghost518, 1, { at: voice.on(1, '80.7') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n807, 1, { at: voice.on(1, '80.7') - 0.05, dur: 0.5, ease: ease.pop });
  // from the line's first word: the tab strip, 'gains' lit, and the model's name
  tl.tween(tabA, 1, { at: voice.at(1) - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(qwenTag, 1, { at: voice.at(1) - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(qwenLit, 1, { at: voice.on(1, 'Qwen') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(toolLit, 1, { at: voice.on(1, 'standard coding tool') - 0.05, dur: 0.5, ease: ease.enter });

  // 2 — the 17 game tasks slide out; Qwen 3.7-Plus in the loop, 0.73, against Claude Opus 4.7 alone, 0.68
  const l2 = voice.at(2) - 0.3;
  tl.tween(n807, 0, { at: l2, dur: 0.4, ease: ease.enter });
  tl.tween(ghost518, 0, { at: l2, dur: 0.4, ease: ease.enter });
  tl.tween(passLbl, 0, { at: l2, dur: 0.4, ease: ease.enter });
  tl.tween(qwenTag, 0, { at: l2, dur: 0.4, ease: ease.enter });
  tl.tween(wall, SIDE, { at: voice.on(2, 'game tasks') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(gameOut, 1, { at: voice.on(2, 'game tasks') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(gamesLbl, 1, { at: voice.on(2, 'game tasks') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gauges, 1, { at: voice.on(2, 'Qwen') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(gWeak, 1, { at: voice.on(2, 'Qwen') - 0.1, dur: 0.5, ease: ease.enter });
  // each gauge fills as its number is said, 0.73 then 0.68; the bracket between their tops comes last; the Opus gauge's
  // name lights on "Claude Opus"
  tl.tween(gFillL, 1, { at: voice.on(2, 'loop') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(gStrong, 1, { at: voice.on(2, 'averaged'), dur: 0.35, ease: ease.enter });
  tl.tween(gFillR, 1, { at: voice.on(2, 'alone'), dur: 0.5, ease: ease.move });
  tl.tween(gap, 1, { at: voice.on(2, '0.68') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(gStrongLit, 1, { at: voice.on(2, 'Claude Opus') - 0.05, dur: 0.4, ease: ease.enter });

  // 3 — the game wall, its strip of 17 and both bars leave completely as the line starts, and no grid stays behind.
  //     One tile grows, alone, on "video stream"; alone 0.59, in the loop 0.92; the evidence fills
  //    The old picture is gone in under half a second, just before "Back"; on "Back" the title and the empty gauge come up
  const out2 = voice.on(3, 'Back') - 0.45;
  for (const c of [tWB, t114, gauges, gamesLbl, gameA, wallA, gap]) tl.tween(c, 0, { at: out2, dur: 0.35, ease: ease.enter });
  tl.set(gameOut, 0, out2 + 0.4);
  tl.tween(vidTitle, 1, { at: voice.on(3, 'Back') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(vidGauge, 1, { at: voice.on(3, 'Back') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(vidOut, 1, { at: voice.on(3, 'video') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(vidVal, 0.59, { at: voice.on(3, '0.59') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(n059, 1, { at: voice.on(3, '0.59') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(loop4, 1, { at: voice.on(3, 'loop') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vidVal, 0.92, { at: voice.on(3, '0.92') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(n092, 1, { at: voice.on(3, '0.92') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(cards, 1, { at: voice.on(3, 'later') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(cardInk, 1, { at: voice.on(3, 'missing') - 0.1, dur: 1.2, ease: ease.draw });

  // 4 — everything from line 3 goes fully dark first. On "not a cure" the tab moves to 'limits'. On "108 desktop
  //     tasks" two separate walls of 108 rise, both dark, each with its header; the left's three are lit from the
  //     start; on "tripled" the right's nine light; on "most stayed unfinished" a bracket round the right's 99; on
  //     "shell tools" a badge beside the right header only: the loop also had shell commands
  const out3 = voice.on(4, 'not') - 0.1;
  for (const c of [vidGauge, n059, n092, loop4, cards, vidTitle, vidOut]) tl.tween(c, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(tab, 1, { at: voice.on(4, 'not') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(tOS, 1, { at: voice.on(4, 'OSWorld') - 0.05, dur: 0.5, ease: ease.enter });
  // the walls start up as the place is named, so the stage isn't bare while it is; they stand by "108"
  const rise4 = voice.on(4, 'OSWorld') - 0.15;
  tl.tween(os2, 1, { at: rise4, dur: 1.4, ease: ease.linear });
  tl.set(osL, 3, rise4);
  tl.tween(pubLbl, 1, { at: rise4 + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(loopLbl5, 1, { at: voice.on(4, 'Qwen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(osR, 9, { at: voice.on(4, 'tripled') - 0.05, dur: 0.7, ease: ease.linear });
  tl.tween(osLit, 1, { at: voice.on(4, 'published') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(osLit, 0, { at: voice.on(4, 'published') + 1.2, dur: 0.4, ease: ease.enter });
  tl.tween(bracket, 1, { at: voice.on(4, 'most') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(hybrid, 1, { at: voice.on(4, 'shell') - 0.05, dur: 0.5, ease: ease.pop });

  // 5 — the walls go; two big cards, both an example. Left, math · coding: the lens catches 17 × 3 = 41, the arrow
  //     carries it to the worker's slate and back as 17 × 3 = 51, ticked. Right, a skill it lacks: flagged, sent back
  //     twice, still wrong. All of it held through the quiet after the line, until line 6's window takes its place
  const l5 = voice.at(5) - 0.3;
  for (const c of [tOS, bracket, hybrid, pubLbl, loopLbl5]) tl.tween(c, 0, { at: l5, dur: 0.4, ease: ease.enter });
  tl.tween(os2, 0, { at: l5, dur: 0.5, ease: ease.enter });
  tl.tween(cluster, 1, { at: voice.on(5, 'math') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(lockA, 1, { at: voice.on(5, "can't") - 0.45, dur: 0.5, ease: ease.enter });
  tl.tween(board6, 1, { at: voice.on(5, 'coding') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lensA, 1, { at: voice.on(5, 'checker') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lens, { x: CARD_L.x - 60, y: CARD_L.y + 14 }, { at: voice.on(5, 'checker') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(lens, { x: CARD_L.x + 112, y: CARD_L.y + 14 }, { at: voice.on(5, 'catch') - 0.05, dur: 0.45, ease: ease.move });
  tl.tween(flag, 1, { at: voice.on(5, 'wrong') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(lens, { x: 495, y: 530 }, { at: voice.on(5, 'send') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(arrow, 1, { at: voice.on(5, 'send') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(trip1, 1, { at: voice.on(5, 'send') + 0.05, dur: 1.5, ease: ease.linear });
  tl.tween(fixedLbl, 1, { at: voice.on(5, 'send') + 1.5, dur: 0.5, ease: ease.enter });
  tl.tween(lens, { x: CARD_R.x, y: CARD_R.y + 22 }, { at: voice.on(5, "can't") - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(lockFlag, 1, { at: voice.on(5, 'skill#2') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(lens, { x: 495, y: 530 }, { at: voice.on(5, 'skill#2') + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(arrowR, 1, { at: voice.on(5, 'skill#2') - 0.05, dur: 0.4, ease: ease.draw });
  tl.tween(trip2, 1, { at: voice.on(5, 'skill#2') + 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(trip3, 1, { at: voice.on(5, 'skill#2') + 0.7, dur: 0.6, ease: ease.linear });

  // 6 — beat one: the cards leave only as line 6 begins, and a terminal window is there the moment they are gone.
  //     On "Terminal-Bench" its name and a 0 to 100% gauge, 69.7% alone; on "rose overall" 77.2% in the loop.
  //     Beat two, on "fell": the window gives way to the 24 data-science runs, 19 lit, 79% alone; three dim one by
  //     one, edged in rose, and 67% in the loop lands. The all-tasks result stays as one line under the name
  //    The cards, padlock and tally stay at full strength through the quiet and "Sometimes it did worse"; the window
  //    replaces them on "Terminal-Bench", where 69.7% lands
  const tb = voice.on(6, 'Terminal-Bench');
  for (const c of [cluster, lockA, board6, lensA, arrow, arrowR, fixedLbl]) tl.tween(c, 0, { at: tb - 0.35, dur: 0.3, ease: ease.enter });
  tl.tween(term, 1, { at: tb - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tTB, 1, { at: tb - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tbGauge, 1, { at: tb - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(screensLbl, 1, { at: voice.on(6, 'command') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tbVal, 0.772, { at: voice.on(6, 'rose overall') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(tbAfter, 1, { at: voice.on(6, 'rose overall') - 0.05, dur: 0.5, ease: ease.enter });
  const fell = voice.on(6, 'fell');
  for (const c of [term, tbGauge, screensLbl]) tl.tween(c, 0, { at: fell - 0.4, dur: 0.3, ease: ease.enter });
  tl.tween(tbSum, 1, { at: fell - 0.1, dur: 0.4, ease: ease.enter });
  // on "fell on data-science tasks": two plain bars, 79.2% alone, then a beat later the shorter 66.7% in the loop
  tl.tween(ds, 1, { at: fell - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dsA, 1, { at: fell - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(dsB, 1, { at: voice.on(6, 'tasks') - 0.15, dur: 0.6, ease: ease.move });

  // 7 — beat three: the grid stays at the left; the figures and the key make room; "the paper's reading" and, on
  //     "a pass rule is hidden", the sealed card, in body-size type; on "confirm a wrong answer" the lens ticks an
  //     answer while the sealed card turns rose. All of it held to the end of the line
  const l7 = voice.at(7) - 0.35;
  // the benchmark's title and the scale's numbers have been read; they go to keep the stage calm
  for (const c of [tbSum, tTB, dsScale]) tl.tween(c, 0, { at: l7, dur: 0.4, ease: ease.enter });
  tl.tween(readLbl, 1, { at: voice.on(7, "paper's") - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(seal7, 1, { at: voice.on(7, 'pass rule is hidden') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(def7, 1, { at: voice.on(7, 'pass rule is hidden') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(answer7, 1, { at: voice.on(7, 'checker') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(lens7A, 1, { at: voice.on(7, 'checker') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(lens7, 1, { at: voice.on(7, 'checker') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(tick7, 1, { at: voice.on(7, 'confirm a wrong answer') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(sealRose, 1, { at: voice.on(7, 'confirm a wrong answer') - 0.05, dur: 0.5, ease: ease.enter });

  // 8 — tokens per task on the game tasks, to one scale: Qwen 10.7M to 34.3M; Opus 16.5M, then 11.1M a beat into
  //     "stronger model"; −⅓ on "a third fewer"; the tab moves to 'cost'
  const l8 = voice.at(8) - 0.3;
  tl.tween(tab, 2, { at: voice.at(8) - 0.05, dur: 0.5, ease: ease.move });
  for (const c of [ds, tTB, readLbl, seal7, def7, answer7, lens7A]) tl.tween(c, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(barsTitle, 1, { at: voice.at(8) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(qName, 1, { at: voice.on(8, 'uneven') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(oName, 1, { at: voice.on(8, 'uneven') + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(legA, 1, { at: voice.on(8, 'game') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(qAlone, 10.7, { at: voice.on(8, 'game') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(oAlone, 16.5, { at: voice.on(8, 'game') + 0.15, dur: 0.7, ease: ease.move });
  tl.tween(legL, 1, { at: voice.on(8, 'loop') - 0.05, dur: 0.5, ease: ease.enter });
  // "the loop about tripled the weaker model's tokens": the long bar fills on "tripled"
  tl.tween(qHi, 1, { at: voice.on(8, 'tripled') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(qLoop, 34.3, { at: voice.on(8, 'tripled') - 0.05, dur: 1.0, ease: ease.move });
  // "and cut the stronger model's by a third"
  tl.tween(qHi, 0, { at: voice.on(8, 'cut') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(oHi, 1, { at: voice.on(8, 'cut') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(oLoopA, 1, { at: voice.on(8, 'cut') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(oLoop, 11.1, { at: voice.on(8, 'cut') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(third, 1, { at: voice.on(8, 'by a third') - 0.05, dur: 0.5, ease: ease.pop });
  // the paper's suggested cause, as a suggestion
  tl.tween(suggest, 1, { at: voice.on(8, 'redid more work') - 0.05, dur: 0.5, ease: ease.enter });

  // 9 — the chapter 1 question comes back as the line begins; the bars stay three seconds after "a third fewer", then
  //     slide away; the ledger rises under the question. Something changes on every sentence:
  //     "not the one who did it": the worker's own orange tick, drawn into a row as the ledger rises, is struck out;
  //     "look but not touch ... decides": the lens passes over that row and it turns yellow with the checker's eye;
  //     "a misread test": a rose "?" on the manager's test, which slides into the book and turns a page corner rose
  //    The bars slide away completely during "The authors' answer"; only then does the ledger rise, with the question
  //    over it, which fades on "not the one who did it"
  const barsAway = voice.on(9, 'answer') + 0.3;
  tl.tween(barsOff, 1, { at: barsAway, dur: 0.5, ease: ease.move });
  tl.tween(bars, 0, { at: barsAway, dur: 0.5, ease: ease.enter });
  tl.tween(tabA, 0, { at: barsAway, dur: 0.4, ease: ease.enter });
  const ledUp = barsAway + 0.5;
  tl.set(askUp, 1, ledUp - 0.01);
  tl.tween(ask, 1, { at: ledUp, dur: 0.4, ease: ease.enter });
  tl.tween(ledger, 1, { at: ledUp, dur: 0.6, ease: ease.move });
  tl.tween(hands, 1, { at: ledUp + 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(selfTick, 1, { at: ledUp + 0.2, dur: 0.5, ease: ease.draw });
  tl.tween(ask, 0, { at: voice.on(9, 'not the one who did it'), dur: 0.9, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(9, 'did') - 0.05, dur: 0.45, ease: ease.draw });
  tl.tween(slip9, 1, { at: voice.on(9, 'A checker') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(lens2A, 1, { at: voice.on(9, 'checker') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lens2, LENS9, { at: voice.on(9, 'checker') - 0.2, dur: 0.7, ease: ease.move });
  // the plain "checker" label and "the checker decides" share a place, so they are never up together: one is fully
  // out before the other starts in
  tl.tween(checkerLbl, 1, { at: voice.on(9, 'checker') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(checkerLbl, 0, { at: voice.on(9, 'decides') - 0.35, dur: 0.3, ease: ease.enter });
  tl.tween(lens2, { x: LED.x - 40, y: ledRow(3) }, { at: voice.on(9, 'look') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(selfTick, 0, { at: voice.on(9, 'decides') - 0.15, dur: 0.3, ease: ease.enter });
  tl.tween(strike, 0, { at: voice.on(9, 'decides') - 0.15, dur: 0.3, ease: ease.enter });
  tl.tween(decided, 1, { at: voice.on(9, 'decides') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(decideLbl, 1, { at: voice.on(9, 'decides') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(unlessLbl, 1, { at: voice.on(9, 'decides') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lens2, LENS9, { at: voice.on(9, 'decides') + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(note9, 1, { at: voice.on(9, 'look but not touch') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(q9, 1, { at: voice.on(9, 'misread') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(slipIn, 1, { at: voice.on(9, 'misread') + 0.45, dur: 0.8, ease: ease.move });
  tl.tween(corner, 1, { at: voice.on(9, 'misread') + 1.2, dur: 0.4, ease: ease.enter });

  // 10 — read slowly. The note goes; the worker's hands light; on "marks it done" the lens stamps its eye on a grey
  //      row, which turns yellow, the rule lights and the paper's name lands beneath it. All of it is complete on the
  //      last word, and nothing moves after it
  tl.tween(decideLbl, 0, { at: voice.at(10) - 0.45, dur: 0.3, ease: ease.enter });
  tl.tween(unlessLbl, 0, { at: voice.at(10) - 0.45, dur: 0.3, ease: ease.enter });
  tl.tween(note9, 0, { at: voice.at(10) - 0.45, dur: 0.3, ease: ease.enter });
  //      "Whoever does the work": the hands light and tick their own row; "shouldn't mark it done": that tick fades;
  //      "Someone else must look": the lens glides down the ledger and stamps its eye on three grey rows about 0.8 s
  //      apart, each turning yellow, and the rule lights; the paper's title is complete on "look"
  tl.tween(checkerLbl, 1, { at: voice.at(10) - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(handsGlow, 1, { at: voice.on(10, 'Whoever does the work') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(selfTick2, 1, { at: voice.on(10, 'Whoever does the work') + 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(rule, 1, { at: voice.on(10, "shouldn't mark it done") - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(handsGlow, 0, { at: voice.on(10, "shouldn't mark it done") - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(selfTick2, 0, { at: voice.on(10, "shouldn't mark it done"), dur: 0.6, ease: ease.enter });
  const look = voice.on(10, 'Someone else must look');
  const STEP = 0.8;
  tl.tween(ruleLit, 1, { at: look - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lens2, { x: LED.x - 40, y: ledRow(STAMP_ROWS[0]) }, { at: look - 0.55, dur: 0.5, ease: ease.move });
  STAMP_ROWS.forEach((r, k) => {
    const at = look + k * STEP;
    if (k > 0) tl.tween(lens2, { x: LED.x - 40, y: ledRow(r) }, { at: at - 0.6, dur: 0.55, ease: ease.move });
    tl.tween(stamp, k + 1, { at: at - 0.05, dur: 0.45, ease: ease.pop });
  });
  tl.tween(lens2, LENS9, { at: look + 2 * STEP + 0.35, dur: 0.6, ease: ease.move });
  tl.tween(source, 1, { at: voice.on(10, 'look') - 0.25, dur: 0.35, ease: ease.enter });

  return {
    tl, life, dsScale, q0, qwenLit, gStrongLit, gap, dsA, dsB, def7, suggest, barsOff, selfTick2, stamp, tabA, tab, qwenTag, toolLit, gameA, tbSum, readLbl, sealRose, answer7, lens7A, lens7, tick7, strike, ghost518, os2, osL, osR, hybrid, arrowR, fixedLbl, seal7, third, ask, askUp, note9,
    slipIn, corner, selfTick, rise, wall, wallA, wallDim, benchLbl, tWB, t114, gCursor, gPrompt, wbLit, scan, n518, n807, passLbl, gameOut,
    gamesLbl, gauges, gWeak, gStrong, gFillL, gFillR, term, tTB, screensLbl, tbGauge, tbVal, tbAfter, vidOut,
    vidTitle, vidGauge, vidVal, n059, n092, loop4, cards, cardInk, tOS, t108, osLit, pubLbl, loopLbl5, bracket, cluster, board6,
    lensA, lens, flag, arrow, trip1, lockA, lockFlag, trip2, trip3, ds, barsTitle, qName, oName, qAlone, qLoop,
    oAlone, oLoop, oLoopA, legA, legL, qHi, oHi, bars, ledger, hands, handsGlow, lens2, lens2A, decided, decideLbl, checkerLbl, unlessLbl, source, slip9, q9, rule, ruleLit,
  };
}
const scene = buildScene();

const CURSOR = 'M-5,-9 L-5,7 L-1,3 L2,10 L5,9 L2,2 L7,2 Z';
const PROMPT = 'M-8,-5 L-2,0 L-8,5 M0,6 H9';

function Tile({ x, y, lit, sx = 1, s = 1, glyph = 0, glyphKind = 0, rose = 0, a = 1, hi = 0 }: { x: number; y: number; lit: number; sx?: number; s?: number; glyph?: number; glyphKind?: number; rose?: number; a?: number; hi?: number }) {
  if (a <= 0.001) return null;
  const fill = mix('#27231d', YELLOW, lit);
  return (
    <g transform={`translate(${x},${y}) scale(${sx * s},${s})`} opacity={a}>
      <rect x={-S / 2} y={-S / 2} width={S} height={S} rx={7} fill={fill} stroke={rose > 0.01 ? ROSE : mix('#4a4236', '#ffe7a0', lit)} strokeWidth={rose > 0.01 ? 3.5 : 1.5} strokeOpacity={rose > 0.01 ? Math.max(rose, 0.3) : 1} />
      <rect x={-S / 2 + 4} y={-S / 2 + 3} width={S - 8} height={9} rx={4} fill="#ffffff" opacity={0.06 + 0.22 * lit} />
      {hi > 0.01 && <rect x={-S / 2 - 4} y={-S / 2 - 4} width={S + 8} height={S + 8} rx={10} fill="none" stroke={TXT} strokeWidth={2} opacity={hi} />}
      {glyph > 0.01 &&
        (glyphKind === 0 ? (
          <path d={CURSOR} fill={lit > 0.5 ? INK : DIM} opacity={glyph} />
        ) : (
          <path d={PROMPT} fill="none" stroke={lit > 0.5 ? INK : DIM} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" opacity={glyph} />
        ))}
    </g>
  );
}

/** a flag on a tile the checker found wrong */
function Flag({ x, y, a }: { x: number; y: number; a: number }) {
  if (a <= 0.01) return null;
  return (
    <g transform={`translate(${x + 18},${y - 22})`} opacity={clamp(a)}>
      <line x1={0} y1={0} x2={0} y2={-34 * clamp(a)} stroke={TXT} strokeWidth={2.4} />
      <path d={`M0,${-34 * clamp(a)} l22,7 l-22,7 Z`} fill={ROSE} />
    </g>
  );
}

function Padlock({ x, y, s = 1, a = 1 }: { x: number; y: number; s?: number; a?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={a}>
      <path d="M-8,-4 v-7 a8,8 0 0 1 16,0 v7" fill="none" stroke="#b9ae9a" strokeWidth={3.4} />
      <rect x={-12} y={-4} width={24} height={19} rx={4} fill="#b9ae9a" />
      <circle cx={0} cy={5} r={2.6} fill="#3b342b" />
    </g>
  );
}

const fmtM = (v: number) => `${v.toFixed(1)}M`;

/** the tab strip at the top: which part of the chapter this is */
function Tabs({ a, at }: { a: number; at: number }) {
  if (a <= 0.001) return null;
  const x0 = 888;
  const w = 112;
  const gap = 8;
  return (
    <g opacity={a}>
      <rect x={x0 + at * (w + gap)} y={22} width={w} height={36} rx={18} fill={YELLOW} />
      {TABS.map((t, k) => {
        const on = clamp(1 - Math.abs(at - k));
        return (
          <g key={t}>
            <rect x={x0 + k * (w + gap)} y={22} width={w} height={36} rx={18} fill="none" stroke="#5a5144" strokeWidth={1.5} />
            <text x={x0 + k * (w + gap) + w / 2} y={48} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={800} fill={mix('#8a8172', INK, on)}>
              {t}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** a made-up task card, "an example" */
function TaskCard({ x, y, k = 1, a = 1, edge, head, children }: { x: number; y: number; k?: number; a?: number; edge: string; head: string; children: ReactNode }) {
  if (a <= 0.001) return null;
  // its words only show at full size: in flight it is a small blank card
  const words = clamp((k - 0.9) / 0.08);
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={a}>
      <rect x={-CARD.w / 2} y={-CARD.h / 2} width={CARD.w} height={CARD.h} rx={14} fill="#fbf4e2" stroke={edge} strokeWidth={4} />
      <g opacity={words}>
        <text x={-CARD.w / 2 + 18} y={-CARD.h / 2 + 30} fontFamily={FONT} fontSize={20} fontStyle="italic" fill="#8a7d68">
          an example
        </text>
        <text x={0} y={-58} textAnchor="middle" fontFamily={FONT} fontSize={28} fontWeight={800} fill={INK}>
          {head}
        </text>
        {children}
      </g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const rise = s.get(scene.rise);
  const W = s.get(scene.wall);
  const wallA = s.get(scene.wallA);
  const wallDim = s.get(scene.wallDim);
  const wbLit = s.get(scene.wbLit);
  const gCursor = s.get(scene.gCursor);
  const gPrompt = s.get(scene.gPrompt);
  const gameOut = s.get(scene.gameOut);
  const vidOut = s.get(scene.vidOut);
  const scan = s.get(scene.scan);

  const toStage = (lx: number, ly: number): [number, number] => [W.x + lx * W.k, W.y + ly * W.k];
  const litOn = (i: number): number => clamp(wbLit - RANK[i]);

  const tiles = [];
  if (wallA > 0.001) {
    for (let i = 0; i < N; i++) {
      const [x, y] = posIn(i, 19);
      const col = (x + 475) / 950;
      const appear = clamp(rise * 1.8 - col * 0.8);
      let a = appear * wallA * (1 - 0.65 * wallDim);
      if (GAME_SLOT.has(i) && gameOut > 0.001) a = 0;
      if (i === VID && vidOut > 0.001) a = 0;
      const glyph = i % 2 === 0 ? gCursor : gPrompt;
      const glyphKind = i % 2 === 0 ? 0 : 1;
      const sweep = scan > 0 && scan < 1 ? clamp(1 - Math.abs(col - scan * 1.2 + 0.1) * 9) : 0;
      tiles.push(<Tile key={i} x={x} y={y + (1 - appear) * 30} lit={litOn(i)} glyph={glyph} glyphKind={glyphKind} a={a} hi={sweep * 0.8} />);
    }
  }
  const litFrac = wbLit / N;

  // game tiles in flight: two rows, 9 and 8
  const gameTiles =
    gameOut > 0.001
      ? GAME.map((t, k) => {
          const [lx, ly] = posIn(t, 19);
          const [sx0, sy0] = toStage(lx, ly);
          const row = k < 9 ? 0 : 1;
          const colk = k < 9 ? k : k - 9;
          const tx = 985 + (colk - (row === 0 ? 4 : 3.5)) * 48;
          const ty = 142 + row * 48;
          const u = clamp(gameOut * 1.25 - (k / GAME.length) * 0.25);
          return <Tile key={t} x={lerp(sx0, tx, u)} y={lerp(sy0, ty, u)} s={lerp(W.k, 0.95, u)} lit={litOn(t)} />;
        })
      : null;

  // the video-stream tile
  // the video-stream tile grows alone, where it will stand: the wall has gone
  const vidS = lerp(0.6, VID_AT.s, vidOut);
  const vidX = VID_AT.x;
  const vidY = VID_AT.y;

  const gFillL = s.get(scene.gFillL);
  const gFillR = s.get(scene.gFillR);
  const vidVal = s.get(scene.vidVal);
  const tbVal = s.get(scene.tbVal);
  const lens = s.get(scene.lens);
  const lens2 = s.get(scene.lens2);
  const rule = s.get(scene.rule);
  const ruleLit = s.get(scene.ruleLit);
  const decided = s.get(scene.decided);
  const bracket = s.get(scene.bracket);

  // line 5: the two walls of 108
  const os2 = s.get(scene.os2);
  const osL = s.get(scene.osL);
  const osR = s.get(scene.osR);
  const osHi = s.get(scene.osLit);
  const wall108 = (c: XY, lit: number, hi: number) =>
    Array.from({ length: 108 }, (_, i) => {
      const [x, y] = osPos(i);
      const col = (i % OS_COLS) / (OS_COLS - 1);
      const appear = clamp(os2 * 1.6 - col * 0.6);
      return <Tile key={i} x={c.x + x} y={c.y + y + (1 - appear) * 20} s={0.6} lit={clamp(lit - i)} a={appear} hi={i < 3 ? hi : 0} />;
    });

  // line 6
  const cluster = s.get(scene.cluster);
  const lockA = s.get(scene.lockA);
  const board6 = s.get(scene.board6);
  const trip1 = s.get(scene.trip1);
  const trip2 = s.get(scene.trip2);
  const trip3 = s.get(scene.trip3);
  const flag = s.get(scene.flag);
  const lockFlag = s.get(scene.lockFlag);
  const atL = tripTo(CARD_L, trip1);
  const fixed = trip1 >= 0.5 ? 1 : 0;
  const lockTrip = trip3 > 0 ? trip3 : trip2;
  const atR = tripTo(CARD_R, lockTrip);
  const backs = (trip2 >= 1 ? 1 : 0) + (trip3 >= 1 ? 1 : 0);

  // lines 6 and 7
  const ds = s.get(scene.ds);
  const dsA = s.get(scene.dsA);
  const dsB = s.get(scene.dsB);

  // line 8
  const bars = s.get(scene.bars);
  const barVals = [s.get(scene.qAlone), s.get(scene.qLoop), s.get(scene.oAlone), s.get(scene.oLoop)];

  // the ending
  const stamp = s.get(scene.stamp);
  const stampOf = (k: number) => clamp(stamp - k);
  const rows = Array.from({ length: 8 }, (_, i) => {
    const done = i === 0 || i === 2 ? 1 : 0;
    if (i === 3) return { done: decided, eye: decided };
    const k = STAMP_ROWS.indexOf(i);
    if (k >= 0) return { done: stampOf(k), eye: stampOf(k) };
    return { done, eye: done, rose: i === 4 ? 1 : 0, lock: i === 6 ? 1 : 0 };
  });
  const ledgerA = s.get(scene.ledger);
  const ledY = LED.y + (1 - ledgerA) * 60;
  const askUp = s.get(scene.askUp);
  const q9 = s.get(scene.q9);
  const slipIn = s.get(scene.slipIn);
  const slipX = lerp(SLIP9.x, INTO.x, slipIn);
  const slipY = lerp(SLIP9.y, INTO.y, slipIn) - Math.sin(Math.PI * slipIn) * 60;
  const slipK = lerp(1, 0.35, slipIn);
  const slipA = s.get(scene.slip9) * (1 - span(slipIn, 0.75, 1));
  const selfTick = s.get(scene.selfTick);

  return (
    <g>
      <Lamp id={ID} x={640} y={300} r={660} />
      <defs>
        <radialGradient id={`${ID}-glow`}>
          <stop offset="0" stopColor="#ffcf55" stopOpacity={0.2} />
          <stop offset="0.6" stopColor="#ffcf55" stopOpacity={0.06} />
          <stop offset="1" stopColor="#ffcf55" stopOpacity={0} />
        </radialGradient>
        <marker id={`${ID}-arrow`} viewBox="0 0 10 10" refX={5} refY={5} markerWidth={6} markerHeight={6} orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 Z" fill={CYAN} />
        </marker>
      </defs>
      <Tabs a={s.get(scene.tabA)} at={s.get(scene.tab)} />
      {/* line 0: the chapter's question, until the tab strip comes in */}
      <Label x={640} y={64} size={30} weight={800} color={YELLOW} a={s.get(scene.q0)}>
        What does the checker buy?
      </Label>
      {wallA > 0.001 && <ellipse cx={W.x} cy={W.y} rx={620 * W.k} ry={330 * W.k} fill={`url(#${ID}-glow)`} opacity={litFrac * rise * wallA * (1 - wallDim)} />}
      <g transform={`translate(${W.x},${W.y}) scale(${W.k})`}>{tiles}</g>

      {/* titles over the wall */}
      <Label x={640} y={122} size={40} a={s.get(scene.benchLbl)}>
        benchmark
      </Label>
      <g opacity={s.get(scene.tWB)}>
        <text x={165} y={116} fontFamily={FONT} fontSize={36} fontWeight={800} fill={TXT}>
          WeaveBench<tspan opacity={s.get(scene.t114)} fill={DIM}> · 114 tasks</tspan>
        </text>
      </g>
      {/* the model, named from the line's first word */}
      <Label x={165} y={154} size={28} anchor="start" weight={800} color={YELLOW} a={s.get(scene.qwenTag) * s.get(scene.tWB)}>
        <tspan fill={mix('#7d7466', YELLOW, s.get(scene.qwenLit))}>Qwen 3.7-Plus</tspan>
        <tspan fill={mix('#7d7466', TXT, s.get(scene.toolLit))}> in Claude Code</tspan>
      </Label>
      <Label x={165} y={186} size={22} anchor="start" color={DIM} a={s.get(scene.passLbl)}>
        pass = a score of 0.8 or more, out of 1
      </Label>
      <Label x={1115} y={142} size={96} anchor="end" weight={800} color={TXT} a={s.get(scene.n518)}>
        51.8%
      </Label>
      <Label x={1115} y={190} size={24} anchor="end" color={DIM} a={s.get(scene.n518)}>
        alone
      </Label>
      <g opacity={s.get(scene.ghost518) * 0.75}>
        <Label x={790} y={132} size={40} anchor="end" weight={800} color="#8a8172">
          51.8%
        </Label>
        <Label x={790} y={164} size={22} anchor="end" color="#8a8172">
          alone
        </Label>
      </g>
      <Label x={1115} y={142} size={96} anchor="end" weight={800} color={YELLOW} a={s.get(scene.n807)}>
        80.7%
      </Label>
      <Label x={1115} y={190} size={24} anchor="end" weight={800} color={YELLOW} a={s.get(scene.n807)}>
        in the loop
      </Label>

      {/* Terminal-Bench: one terminal window, no screens; a 0 to 100% gauge, alone then in the loop */}
      {s.get(scene.term) > 0.01 && (
        <g opacity={s.get(scene.term)} transform={`translate(${TERM.x},${TERM.y + (1 - s.get(scene.term)) * 16})`}>
          <rect x={-TERM.w / 2} y={-TERM.h / 2} width={TERM.w} height={TERM.h} rx={14} fill="#0f0d0b" stroke="#5a5144" strokeWidth={2} />
          <path d={`M${-TERM.w / 2 + 14},${-TERM.h / 2 + 1} H${TERM.w / 2 - 14} a13,13 0 0 1 13,13 V${-TERM.h / 2 + 34} H${-TERM.w / 2 + 1} V${-TERM.h / 2 + 14} a13,13 0 0 1 13,-13 Z`} fill="#2b2620" />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={-TERM.w / 2 + 24 + k * 22} cy={-TERM.h / 2 + 17} r={6} fill={['#b0573f', '#c9a23a', '#6f8f5a'][k]} opacity={0.8} />
          ))}
          {TERM_INK.map((d, k) => (
            <path key={k} d={d} fill="none" stroke="#7d7462" strokeWidth={3} strokeLinecap="round" opacity={0.55} />
          ))}
          <text x={-TERM.w / 2 + 40} y={TERM.h / 2 - 34} fontFamily="ui-monospace, Menlo, monospace" fontSize={56} fontWeight={700} fill={YELLOW}>
            &gt;<tspan opacity={0.35 + 0.65 * (Math.floor(life * voice.duration * 1.6) % 2)}>_</tspan>
          </text>
        </g>
      )}
      <g opacity={s.get(scene.tTB)}>
        <text x={165} y={116} fontFamily={FONT} fontSize={36} fontWeight={800} fill={TXT}>
          Terminal-Bench 2.1<tspan fill={YELLOW}> · Qwen 3.7-Plus</tspan>
        </text>
      </g>
      <Label x={165} y={152} size={24} anchor="start" color={TXT} a={s.get(scene.tTB) * s.get(scene.screensLbl)}>
        all tasks, all command line
      </Label>
      <text x={165} y={152} fontFamily={FONT} fontSize={26} fontWeight={600} fill={DIM} opacity={s.get(scene.tTB) * s.get(scene.tbSum)}>
        all tasks: 69.7% <tspan fill={YELLOW} fontWeight={800}>→ 77.2%</tspan>
      </text>
      {s.get(scene.tbGauge) > 0.01 && (
        <g opacity={s.get(scene.tbGauge)}>
          <line x1={TG.x0} y1={TG.y} x2={TG.x1} y2={TG.y} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <line x1={TG.x0} y1={TG.y} x2={tgX(tbVal)} y2={TG.y} stroke={YELLOW} strokeWidth={10} strokeLinecap="round" />
          <line x1={tgX(0.697)} y1={TG.y - 13} x2={tgX(0.697)} y2={TG.y + 13} stroke={TXT} strokeWidth={2.5} />
          <Label x={TG.x0 - 16} y={TG.y + 7} size={20} anchor="end" color={DIM}>
            0
          </Label>
          <Label x={TG.x1 + 16} y={TG.y + 7} size={20} anchor="start" color={DIM}>
            100%
          </Label>
          <text x={tgX(0.697) - 10} y={TG.y + 62} textAnchor="end" fontFamily={FONT} fontSize={48} fontWeight={800} fill={TXT}>
            <tspan fill={DIM} fontSize={28} fontWeight={600}>alone </tspan>69.7%
          </text>
          <g opacity={s.get(scene.tbAfter)}>
            <line x1={tgX(0.772)} y1={TG.y - 13} x2={tgX(0.772)} y2={TG.y + 13} stroke={YELLOW} strokeWidth={2.5} />
            <text x={tgX(0.772) + 10} y={TG.y + 62} fontFamily={FONT} fontSize={48} fontWeight={800} fill={YELLOW}>
              <tspan fontSize={28} fontWeight={600}>in the loop </tspan>77.2%
            </text>
          </g>
        </g>
      )}

      {/* OSWorld: two walls of 108, published on the left, in the loop on the right */}
      <g opacity={s.get(scene.tOS)}>
        <text x={165} y={116} fontFamily={FONT} fontSize={36} fontWeight={800} fill={TXT}>
          OSWorld 2.0
        </text>
      </g>
      {os2 > 0.001 && (
        <g opacity={clamp(os2 * 3)}>
          {wall108(OS_L, osL, osHi)}
          {wall108(OS_R, osR, 0)}
        </g>
      )}
      <g opacity={s.get(scene.pubLbl) * clamp(os2 * 3)}>
        <Label x={OS_L.x} y={212} size={24} color={DIM}>
          published, mostly screen actions
        </Label>
        <Label x={OS_L.x} y={250} size={32} weight={800} color={TXT}>
          3 of 108
        </Label>
      </g>
      <Label x={OS_R.x} y={212} size={24} color={YELLOW} a={s.get(scene.loopLbl5) * clamp(os2 * 3)}>
        in the loop
      </Label>
      <Label x={OS_R.x} y={250} size={32} weight={800} color={YELLOW} a={clamp(osR) * clamp(os2 * 3)}>
        9 of 108
      </Label>
      {/* the loop also had shell commands: a badge beside the right header only */}
      {s.get(scene.hybrid) > 0.01 && (
        <g opacity={clamp(s.get(scene.hybrid)) * clamp(os2 * 3)} transform={`translate(${OS_R.x + 100},205) scale(${s.t < voice.at(5) - 0.4 ? lerp(0.7, 1, clamp(s.get(scene.hybrid))) : 1})`}>
          <rect x={0} y={-19} width={190} height={36} rx={8} fill="#0f0d0b" stroke={YELLOW} strokeWidth={2} />
          <text x={95} y={7} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={800} fill={YELLOW}>
            + shell commands
          </text>
        </g>
      )}
      {bracket > 0.01 && (
        <g opacity={clamp(os2 * 3)}>
          <path d={DARK99} transform={`translate(${OS_R.x},${OS_R.y})`} fill="none" stroke={ROSE} strokeWidth={3.5} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - bracket} />
          <Label x={OS_R.x} y={530} size={28} weight={800} color={ROSE} a={span(bracket, 0.5, 1)}>
            99 of 108 not finished
          </Label>
        </g>
      )}

      {/* the game tasks and their two gauges, both from zero on a 0 to 1 scale */}
      {gameTiles && <g opacity={s.get(scene.gameA)}>{gameTiles}</g>}
      <Label x={985} y={104} size={26} weight={800} color={TXT} a={s.get(scene.gamesLbl)}>
        17 game tasks<tspan fontSize={22} fontWeight={600} fill={DIM}> = WeaveBench&rsquo;s Games group</tspan>
      </Label>
      {s.get(scene.gauges) > 0.01 && (
        <g opacity={s.get(scene.gauges)}>
          <line x1={790} y1={440} x2={1190} y2={440} stroke={DIM} strokeWidth={2} />
          <Label x={782} y={448} size={20} anchor="end" color={DIM}>
            0
          </Label>
          <Label x={782} y={248} size={20} anchor="end" color={DIM}>
            1
          </Label>
          {[
            { x: GX[0], v: 0.733, a: s.get(scene.gWeak), f: gFillL, n1: 'Qwen 3.7-Plus', n2: '+ loop', c: YELLOW, n: '0.73', lit: 1 },
            { x: GX[1], v: 0.68, a: s.get(scene.gStrong), f: gFillR, n1: 'Claude Opus 4.7', n2: 'alone', c: '#d6cdbb', n: '0.68', lit: s.get(scene.gStrongLit) },
          ].map((g) => (
            <g key={g.n1} opacity={g.a}>
              <rect x={g.x - 36} y={240} width={72} height={200} rx={4} fill="none" stroke={DIM} strokeWidth={1} strokeDasharray="3 5" opacity={0.5} />
              <rect x={g.x - 36} y={440 - 200 * g.v * g.f} width={72} height={200 * g.v * g.f} rx={4} fill={g.c} />
              <Label x={g.x} y={440 - 200 * g.v * g.f - 14} size={40} weight={800} color={g.c} a={span(g.f, 0.6, 1)}>
                {g.n}
              </Label>
              <Label x={g.x} y={472} size={26} color={mix(DIM, TXT, g.lit)}>
                {g.n1}
              </Label>
              <Label x={g.x} y={498} size={22} color={DIM}>
                {g.n2}
              </Label>
            </g>
          ))}
          {/* the gap between their tops, to scale, named in body-size type between the bars */}
          {s.get(scene.gap) > 0.01 && (
            <g opacity={s.get(scene.gap)}>
              <path d={`M${GX[0] + 36},${G_TOP[0]} H${GAP_X + 12} M${GX[1] - 36},${G_TOP[1]} H${GAP_X - 12}`} stroke={TXT} strokeWidth={2} strokeDasharray="4 4" opacity={0.8} />
              <path d={`M${GAP_X - 7},${G_TOP[0]} H${GAP_X + 7} M${GAP_X},${G_TOP[0]} V${G_TOP[1]} M${GAP_X - 7},${G_TOP[1]} H${GAP_X + 7}`} stroke={TXT} strokeWidth={3} strokeLinecap="round" fill="none" />
              <Label x={GAP_X} y={G_TOP[1] + 38} size={24} weight={700}>
                gap 0.05,
              </Label>
              <Label x={GAP_X} y={G_TOP[1] + 66} size={24} weight={700}>
                17 tasks
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the video stream job */}
      {vidOut > 0.001 && (
        <g>
          <Tile x={vidX} y={vidY} s={vidS} lit={lerp(0.25, 1, s.get(scene.n092)) * vidOut} a={span(vidOut, 0, 0.35)} />
          <g opacity={span(vidOut, 0.6, 1)}>
            <Stamp x={vidX - 30} y={vidY - 30} s={0.9} />
            <g transform={`translate(${LANE_CARD.x},${LANE_CARD.y})`}>
              <rect x={-62} y={-46} width={124} height={92} rx={6} fill="#fbf4e2" stroke="#b9a57c" strokeWidth={1.5} />
              {LANES.map((d, i) => (
                <path key={i} d={d} fill="none" stroke={i === 0 ? '#4d6f82' : '#8a9aa3'} strokeWidth={2.4} strokeLinecap="round" />
              ))}
              <path d="M2,-15 L28,-15" stroke="#b0573f" strokeWidth={3.4} strokeLinecap="round" />
            </g>
          </g>
        </g>
      )}
      <Label x={830} y={96} size={32} weight={800} a={s.get(scene.vidTitle)}>
        Video stream job
      </Label>
      {s.get(scene.vidGauge) > 0.01 && (
        <g opacity={s.get(scene.vidGauge)}>
          <line x1={VG.x0} y1={VG.y} x2={VG.x1} y2={VG.y} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          {vidVal > 0.005 && <line x1={VG.x0} y1={VG.y} x2={VG.x0 + 480 * vidVal} y2={VG.y} stroke={vidVal > 0.6 ? YELLOW : ROSE} strokeWidth={10} strokeLinecap="round" />}
          <circle cx={VG.x0 + 480 * 0.59} cy={VG.y} r={9} fill={ROSE} opacity={s.get(scene.n059)} />
          <Label x={VG.x0} y={VG.y + 34} size={22} color={DIM}>
            0
          </Label>
          <Label x={VG.x1} y={VG.y + 34} size={22} color={DIM}>
            1
          </Label>
          <g opacity={s.get(scene.n059)}>
            <Label x={VG.x0 + 480 * 0.59} y={VG.y - 84} size={26} color={DIM}>
              alone
            </Label>
            <Label x={VG.x0 + 480 * 0.59} y={VG.y - 26} size={52} weight={800} color={ROSE}>
              0.59
            </Label>
          </g>
          <Label x={VG.x0 + 480 * 0.92 - 10} y={VG.y - 84} size={26} color={TXT} a={s.get(scene.loop4)}>
            in the loop
          </Label>
          <g opacity={s.get(scene.n092)}>
            <Label x={VG.x0 + 480 * 0.92 - 10} y={VG.y - 26} size={52} weight={800} color={YELLOW}>
              0.92
            </Label>
          </g>
        </g>
      )}
      <EvidenceCard x={1060} y={176} kind="chart" ink={s.get(scene.cardInk)} a={s.get(scene.cards)} s={0.62} />
      <EvidenceCard x={1180} y={176} kind="packets" ink={s.get(scene.cardInk)} a={s.get(scene.cards)} s={0.62} />
      <Label x={1060} y={240} size={22} a={s.get(scene.cards)}>
        chart
      </Label>
      <Label x={1180} y={240} size={22} a={s.get(scene.cards)}>
        packets
      </Label>

      {/* what a checker can and can't do: two made-up task cards and the worker's slate */}
      {board6 > 0.01 && (
        <g opacity={board6}>
          <Chalkboard id={`${ID}-board`} x={BOARD6.x} y={BOARD6.y} s={0.62} />
          <Label x={BOARD6.x} y={BOARD6.y + 92} size={26} color={ORANGE}>
            worker
          </Label>
        </g>
      )}
      {s.get(scene.arrow) > 0.01 && (
        <g opacity={cluster}>
          <path d={ARROW_L} fill="none" stroke={CYAN} strokeWidth={3} strokeDasharray={900} strokeDashoffset={900 * (1 - s.get(scene.arrow))} markerEnd={`url(#${ID}-arrow)`} />
          <Label x={690} y={84} size={26} color={CYAN} weight={800} a={span(s.get(scene.arrow), 0.5, 1)}>
            checker sends it back
          </Label>
        </g>
      )}
      {s.get(scene.arrowR) > 0.01 && (
        <path d={ARROW_R} fill="none" stroke={CYAN} strokeWidth={3} strokeDasharray={600} strokeDashoffset={600 * (1 - s.get(scene.arrowR))} markerEnd={`url(#${ID}-arrow)`} opacity={lockA} />
      )}
      {lockA > 0.01 && (
        <TaskCard x={atR.x} y={atR.y} k={atR.k} a={lockA} edge={mix('#b9a57c', ROSE, lockFlag)} head="skill it lacks">
          <rect x={-40} y={-6} width={80} height={76} rx={10} fill={mix('#efe4c8', '#f6d6dc', lockFlag)} stroke={mix('#8f8676', ROSE, lockFlag)} strokeWidth={3.5} />
          <text x={0} y={50} textAnchor="middle" fontFamily={FONT} fontSize={52} fontWeight={900} fill={mix('#6b6253', ROSE, lockFlag)}>
            ?
          </text>
          <Padlock x={0} y={-16} s={1.3} />
          {backs > 0 && (
            <text x={0} y={106} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={800} fill="#b03050">
              {backs === 1 ? 'sent back 1×' : 'sent back 2×, still wrong'}
            </text>
          )}
          {lockTrip > 0 && lockTrip < 1 && <Flag x={34} y={6} a={lockFlag} />}
        </TaskCard>
      )}
      {lockA > 0.01 && (lockTrip <= 0 || lockTrip >= 1) && <Flag x={atR.x + 34} y={atR.y + 6} a={lockFlag * lockA} />}
      {cluster > 0.01 && (
        <TaskCard x={atL.x} y={atL.y} k={atL.k} a={cluster} edge={fixed ? '#c99a1c' : mix('#b9a57c', ROSE, flag)} head="math · coding">
          <text x={0} y={44} textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontSize={42} fontWeight={700} fill={INK}>
            17 × 3 = <tspan fill={fixed ? '#9a6a08' : mix(INK, '#b03050', flag)}>{fixed ? '51' : '41'}</tspan>
          </text>
          {fixed > 0 && (
            <g transform="translate(112,-14) scale(2.2)">
              <path d={CHECK} fill="none" stroke="#c99a1c" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          <text x={0} y={104} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={800} fill="#9a6a08" opacity={s.get(scene.fixedLbl)}>
            sent back, fixed
          </text>
        </TaskCard>
      )}
      {cluster > 0.01 && trip1 <= 0 && <Flag x={CARD_L.x + 112} y={CARD_L.y - 4} a={flag * cluster} />}
      <Lens id={`${ID}-lens`} x={lens.x} y={lens.y} r={44} opacity={s.get(scene.lensA)} />

      {/* data-science, 24 runs: two plain bars on one 0 to 100 scale, alone then in the loop */}
      {ds > 0.01 && (
        <g opacity={ds}>
          <Label x={165} y={198} size={28} anchor="start" weight={800} color={TXT}>
            data-science, 24 runs: 79.2%<tspan fill={ROSE} opacity={dsB}> → 66.7%</tspan>
          </Label>
          {/* the scale: 0 to 100 up the left side, and the baseline */}
          <path d={`M${DSB.x0 - 6},${DSB.y0 - DSB.h} H${DSB.x0} V${DSB.y0} H${DSB.x1}`} fill="none" stroke={DIM} strokeWidth={2.5} />
          <Label x={DSB.x0 - 12} y={DSB.y0 - DSB.h + 7} size={20} anchor="end" color={DIM} a={s.get(scene.dsScale)}>
            100
          </Label>
          <Label x={DSB.x0 - 12} y={DSB.y0 + 7} size={20} anchor="end" color={DIM} a={s.get(scene.dsScale)}>
            0
          </Label>
          {[
            { x: DSB.xA, v: 0.792, u: dsA, fill: '#d6cdbb', n: '79.2%', c: TXT, name: 'alone' },
            { x: DSB.xB, v: 0.667, u: dsB, fill: ROSE, n: '66.7%', c: ROSE, name: 'in the loop' },
          ].map((b) =>
            b.u > 0.001 ? (
              <g key={b.name}>
                <rect x={b.x - DSB.w / 2} y={DSB.y0 - dsH(b.v) * b.u} width={DSB.w} height={dsH(b.v) * b.u} rx={6} fill={b.fill} />
                <Label x={b.x} y={DSB.y0 - dsH(b.v) * b.u - 14} size={44} weight={800} color={b.c} a={span(b.u, 0.5, 1)}>
                  {b.n}
                </Label>
                <Label x={b.x} y={DSB.y0 + 32} size={24} color={b.c === ROSE ? ROSE : DIM} weight={700} a={clamp(b.u * 2)}>
                  {b.name}
                </Label>
              </g>
            ) : null,
          )}
        </g>
      )}
      {/* line 7: the paper's reading, a sealed card in body-size type; the lens ticks an answer, the seal turns rose */}
      <Label x={SEAL7.x} y={SEAL7.y - 76} size={28} color={DIM} a={s.get(scene.readLbl) * ds}>
        the paper&rsquo;s reading
      </Label>
      {s.get(scene.seal7) > 0.01 && (
        <g opacity={clamp(s.get(scene.seal7)) * ds} transform={`translate(${SEAL7.x},${SEAL7.y + (1 - s.get(scene.seal7)) * 14})`}>
          <rect x={-240} y={-46} width={480} height={92} rx={10} fill={mix('#fbf4e2', '#f9dde2', s.get(scene.sealRose))} stroke={mix('#b9a57c', ROSE, s.get(scene.sealRose))} strokeWidth={lerp(2, 4, s.get(scene.sealRose))} />
          <text x={-28} y={10} textAnchor="middle" fontFamily={FONT} fontSize={28} fontWeight={800} fill={INK}>
            pass rule: can be hidden
          </text>
          <circle cx={196} cy={0} r={24} fill="#9b2c3c" stroke="#5a1020" strokeWidth={2} />
          <circle cx={196} cy={0} r={13} fill="none" stroke="#e9a3ad" strokeWidth={2} opacity={0.7} />
        </g>
      )}
      <Label x={SEAL7.x} y={SEAL7.y + 84} size={28} weight={600} color={TXT} a={s.get(scene.def7) * ds}>
        pass rule = the official pass/fail check
      </Label>
      {s.get(scene.answer7) > 0.01 && (
        <g opacity={s.get(scene.answer7) * ds} transform={`translate(${ANSWER7.x},${ANSWER7.y})`}>
          <rect x={-130} y={-44} width={260} height={88} rx={8} fill="#fbf4e2" stroke="#b9a57c" strokeWidth={2} />
          <text x={-112} y={-14} fontFamily={FONT} fontSize={24} fontWeight={800} fill="#8a7d68">
            answer
          </text>
          <path d={ANSWER7_INK} fill="none" stroke={INK} strokeWidth={2} opacity={0.6} />
          {s.get(scene.tick7) > 0.01 && (
            <g transform="translate(90,0) scale(3.4)">
              <path d={CHECK} fill="none" stroke={YELLOW} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - s.get(scene.tick7)} />
            </g>
          )}
        </g>
      )}
      <Lens id={`${ID}-lens7`} x={lerp(1200, ANSWER7.x + 204, s.get(scene.lens7))} y={lerp(600, ANSWER7.y, s.get(scene.lens7))} r={44} opacity={s.get(scene.lens7A) * ds} />

      {/* tokens per task, game tasks: to one scale from zero */}
      {bars > 0.01 && (
        <g opacity={bars} transform={`translate(${-700 * s.get(scene.barsOff) ** 2},0)`}>
          <Label x={640} y={112} size={32} weight={800} a={s.get(scene.barsTitle)}>
            tokens per task, game tasks
          </Label>
          {/* the legend, written once */}
          <g opacity={s.get(scene.legA)}>
            <rect x={BAR0} y={146} width={26} height={18} rx={4} fill="#d6cdbb" />
            <Label x={BAR0 + 36} y={163} size={24} anchor="start" color={DIM}>
              alone
            </Label>
            <g opacity={s.get(scene.legL)}>
              <rect x={BAR0 + 130} y={146} width={26} height={18} rx={4} fill={YELLOW} />
              <Label x={BAR0 + 166} y={163} size={24} anchor="start" color={YELLOW}>
                in the loop
              </Label>
            </g>
          </g>
          {[
            { y: 238, a: s.get(scene.qName), hi: s.get(scene.qHi), n1: 'Qwen 3.7-Plus', n2: 'weaker' },
            { y: 408, a: s.get(scene.oName), hi: s.get(scene.oHi), n1: 'Claude Opus 4.7', n2: 'stronger' },
          ].map((m) => (
            <g key={m.n1} opacity={m.a}>
              <Label x={BAR0 - 18} y={m.y - 2} size={28} anchor="end" weight={800} color={mix(TXT, YELLOW, m.hi)}>
                {m.n1}
              </Label>
              <Label x={BAR0 - 18} y={m.y + 28} size={22} anchor="end" color={DIM}>
                {m.n2}
              </Label>
            </g>
          ))}
          {BARS.map((b, k) => {
            const v = barVals[k];
            const a = k === 3 ? s.get(scene.oLoopA) : span(v, 0, 0.5);
            if (a <= 0.01) return null;
            const w = v * PER_M;
            return (
              <g key={k} opacity={a}>
                <rect x={BAR0} y={b.y - 19} width={w} height={38} rx={6} fill={b.loop ? YELLOW : '#d6cdbb'} />
                <Label x={BAR0 + Math.max(w, 110) - 12} y={b.y + 10} size={28} anchor="end" weight={800} color={INK}>
                  {fmtM(v)}
                </Label>
              </g>
            );
          })}
          {/* a third fewer */}
          <g opacity={s.get(scene.third)} transform={`translate(${BAR0 + 11.1 * PER_M + 22},${BARS[3].y + 13}) scale(${lerp(0.6, 1, s.get(scene.third))})`}>
            <text fontFamily={FONT} fontSize={40} fontWeight={900} fill={YELLOW}>
              −⅓
            </text>
          </g>
          {s.get(scene.qName) > 0.01 && <line x1={BAR0} y1={186} x2={BAR0} y2={460} stroke={DIM} strokeWidth={2} opacity={s.get(scene.qName)} />}
          <Label x={640} y={506} size={26} weight={700} color={TXT} a={s.get(scene.suggest)}>
            the paper <tspan fill={YELLOW}>suggests</tspan>: weaker model, more rounds
          </Label>
        </g>
      )}

      {/* the question comes back: under the bars, then up over the ledger as it rises */}
      <Label x={640} y={lerp(548, 160, askUp)} size={44} weight={800} color={TXT} a={s.get(scene.ask)}>
        Who says it&rsquo;s done?
      </Label>

      {/* the ending: the ledger, the worker's still hands, the checker's lens, the manager's test */}
      <Ledger id={`${ID}-led`} x={LED.x} y={ledY} s={LED.s} rows={rows} lectern={0} opacity={ledgerA} />
      {s.get(scene.corner) > 0.01 && (
        <g transform={`translate(${LED.x},${ledY}) scale(${LED.s})`} opacity={s.get(scene.corner) * ledgerA}>
          <path d="M226,1 L270,4 L270,46 Z" fill={ROSE} stroke="#8a2034" strokeWidth={2} />
        </g>
      )}
      <Glow x={HANDS9.x} y={HANDS9.y} r={150} color={ORANGE} a={s.get(scene.handsGlow) * 1.4} />
      <Hands x={HANDS9.x} y={HANDS9.y} s={0.9} busy={0} opacity={s.get(scene.hands)} />
      <Label x={HANDS9.x} y={HANDS9.y + 96} size={30} color={ORANGE} a={s.get(scene.hands)}>
        worker
      </Label>
      {/* the worker's own tick, in its own orange, drawn into a row of the book; struck out on "not the one who did it" */}
      {selfTick > 0.01 && (
        <g transform={`translate(${LED.x + -232 * LED.s},${ledY + (74 + 36 * 3) * LED.s})`} opacity={clamp(selfTick * 3) * ledgerA}>
          <g transform="translate(-4,-6) scale(3.4)">
            <path d={CHECK} fill="none" stroke={ORANGE} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(selfTick * 1.5)} />
          </g>
          {s.get(scene.strike) > 0.01 && (
            <path d="M-34,10 L30,-22" stroke={ROSE} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(s.get(scene.strike))} />
          )}
        </g>
      )}
      {slipA > 0.01 && (
        <g opacity={slipA} transform={`translate(${slipX},${slipY}) scale(${slipK})`}>
          <rect x={-104} y={-40} width={208} height={80} rx={6} fill="#fbf3de" stroke={mix('#b9a57c', ROSE, q9)} strokeWidth={lerp(1.5, 3.5, q9)} />
          <text x={-88} y={-10} fontFamily={FONT} fontSize={22} fontWeight={800} fill="#9a6a08" opacity={clamp((slipK - 0.84) / 0.12)}>
            test
          </text>
          {SLIP9_INK.map((d, k) => (
            <path key={k} d={d} fill="none" stroke={INK} strokeWidth={1.8} opacity={0.6} />
          ))}
          {q9 > 0.01 && (
            <g transform={`translate(104,-40) scale(${lerp(0.5, 1, q9)})`} opacity={q9}>
              <circle r={22} fill="#2a0c14" stroke={ROSE} strokeWidth={3} />
              <text y={11} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={900} fill={ROSE}>
                ?
              </text>
            </g>
          )}
        </g>
      )}
      <Lens id={`${ID}-lens2`} x={lens2.x} y={lens2.y} r={56} opacity={s.get(scene.lens2A)} />
      <Label x={LENS9.x} y={LENS9.y - 84} size={30} color={CYAN} a={s.get(scene.lens2A) * s.get(scene.checkerLbl)}>
        checker
      </Label>
      <Label x={LENS9.x} y={LENS9.y - 130} size={30} color={CYAN} weight={800} a={s.get(scene.decideLbl)}>
        the checker decides
      </Label>
      <Label x={LENS9.x} y={LENS9.y - 90} size={30} color={ROSE} weight={800} a={s.get(scene.unlessLbl)}>
        can still be wrong
      </Label>
      <Label x={LED.x} y={520} size={26} weight={600} color={TXT} a={s.get(scene.note9)}>
        whole-loop results; checker alone untested
      </Label>
      {decided > 0.01 && decided < 0.99 && (
        <g transform={`translate(${LED.x + -232 * LED.s},${ledRow(3)}) scale(${3 - 2 * decided})`} opacity={1 - decided}>
          <path d={CHECK} fill="none" stroke={YELLOW} strokeWidth={2} strokeLinecap="round" />
        </g>
      )}
      {STAMP_ROWS.map((r, k) => {
        const u = stampOf(k);
        return u > 0.01 && u < 0.99 ? (
          <g key={r} transform={`translate(${LED.x + LEDGER_EYE_X * LED.s},${ledRow(r)}) scale(${3 - 2 * u})`} opacity={1 - u}>
            <path d="M-11,0 Q0,-9 11,0 Q0,9 -11,0 Z" fill="none" stroke={CYAN} strokeWidth={1.5} />
          </g>
        ) : null;
      })}
      {/* line 10: the worker ticks its own row, and the tick fades */}
      {s.get(scene.selfTick2) > 0.01 && (
        <g transform={`translate(${LED.x - 232 * LED.s - 4},${ledRow(STAMP_ROWS[0]) - 6}) scale(3.4)`} opacity={clamp(s.get(scene.selfTick2) * 3) * ledgerA}>
          <path d={CHECK} fill="none" stroke={ORANGE} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(s.get(scene.selfTick2))} />
        </g>
      )}
      {rule > 0.01 && (
        <g opacity={rule} transform={`translate(640,${92 + (1 - rule) * 10})`}>
          <text textAnchor="middle" fontFamily={FONT} fontSize={56} fontWeight={800} fill={mix('#8a7d68', YELLOW, ruleLit)}>
            Don&rsquo;t mark your own work done.
          </text>
        </g>
      )}
      <Label x={640} y={138} size={26} weight={700} color={TXT} a={s.get(scene.source)}>
        LongHorizon-Harness: Advancing Long-Horizon Agents for Real-World Tasks
      </Label>
      <Label x={640} y={170} size={24} weight={600} color={TXT} a={s.get(scene.source)}>
        arXiv 2608.01964
      </Label>
      {life < 0 && <circle r={1} />}
    </g>
  );
}
export const vizScene = () => scene;
