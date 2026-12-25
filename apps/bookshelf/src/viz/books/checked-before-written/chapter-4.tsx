// Checked Before Written, chapter 4: a wall of tiles, one per task, lights up as the loop passes more of them; each
// result gets its own true count (114, 17, 108, 24) and its own object, and the chapter ends at the ledger with the rule.
import { Timeline, ease, voiceTrack } from '../../core';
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
const hiddenOS = (i: number) => i % 19 === 18;
/** on the desktop test, the lit tiles are the first nine of the top row: 3, then 9 */
const rankOS = (i: number) => (i < 9 ? i : 999);
// the 17 game tasks: the bottom row, less its two end tiles
const GAME: number[] = [];
for (let c = 1; c < 18; c++) GAME.push((ROWS - 1) * 19 + c);
const GAME_SLOT = new Map(GAME.map((t, k) => [t, k]));
// the video-stream task
const VID = 2 * 19 + 11;

const HOME = { x: 640, y: 322, k: 1 };
// line 3: the Terminal-Bench window and its 0 to 100% gauge
const TERM = { x: 640, y: 300, w: 640, h: 250 };
const TERM_INK = [scribble(-260, -60, 300, 431, 2.4), scribble(-260, -24, 420, 432, 2.4), scribble(-260, 12, 220, 433, 2.4)];
const TG = { x0: 360, x1: 920, y: 476 };
const tgX = (v: number) => TG.x0 + (TG.x1 - TG.x0) * v;
const SIDE = { x: 372, y: 300, k: 0.66 };
type W = { x: number; y: number; k: number };
type XY = { x: number; y: number };

// line 4: the video stream job, grown out of the wall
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

// line 6: math and coding, a checker can send a wrong result back but can't add a skill
const CLUSTER = [0, 1, 2, 3, 4, 5].map((k) => ({ x: 420 + (k % 3) * 86, y: 268 + Math.floor(k / 3) * 86 }));
const WRONG = 2;
const LOCKED = { x: 420 + 3 * 86 + 30, y: 354 };
const BOARD6 = { x: 1060, y: 300 };
const tripTo = (from: XY, u: number): XY => {
  const e = clamp(u);
  const to = { x: BOARD6.x - 50, y: BOARD6.y - 10 };
  return { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) - Math.sin(Math.PI * e) * 120 };
};
const ARROW = `M${CLUSTER[WRONG].x + 30},${CLUSTER[WRONG].y - 40} C${760},${80} ${980},${90} ${BOARD6.x - 40},${BOARD6.y - 80}`;

// line 7: the data-science runs: 6 by 4 = 24, 19 lit, then 16
const DS = Array.from({ length: 24 }, (_, k) => ({ x: 330 + (k % 6) * 78, y: 232 + Math.floor(k / 6) * 78 }));
const DS_DARK = [3, 10, 20, 23, 14];
const DS_DROP = [1, 8, 17];
const DS_ORDER = Array.from({ length: 24 }, (_, k) => k).filter((k) => !DS_DARK.includes(k));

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
const LED = { x: 640, y: 150, s: 0.74 };
const ledRow = (i: number) => LED.y + (74 + 36 * i) * LED.s;
const HANDS9 = { x: 250, y: 300 };
const LENS9 = { x: 1050, y: 262 };
const SLIP9 = { x: 1050, y: 432 };
const SOURCE_Y = 622;
const SLIP9_INK = [scribble(-86, 4, 150, 981, 2.2), scribble(-86, 26, 120, 982, 2.2)];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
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
  const gamesLbl = tl.channel('gamesLbl', 0);
  const gauges = tl.channel('gauges', 0);
  const gWeak = tl.channel('gWeak', 0);
  const gStrong = tl.channel('gStrong', 0);
  const gFillL = tl.channel('gFillL', 0);
  const gFillR = tl.channel('gFillR', 0);
  const face = tl.channel('face', 0);
  const layout = tl.channel('layout', 0);
  const term = tl.channel('term', 0);
  const tTB = tl.channel('tTB', 0);
  const screensLbl = tl.channel('screensLbl', 0);
  const tbGauge = tl.channel('tbGauge', 0);
  const tbVal = tl.channel('tbVal', 0.697);
  const tbAfter = tl.channel('tbAfter', 0);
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
  // line 7
  const ds = tl.channel('ds', 0);
  const dsDrop = tl.channel('dsDrop', 0);
  const dsLit = tl.channel('dsLit', 0);
  const n079 = tl.channel('n079', 0);
  const n067 = tl.channel('n067', 0);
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

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — a wall of 114 tiles rises, one per task: a benchmark, WeaveBench; clicking and typing
  tl.tween(rise, 1, { at: 0, dur: 1.8, ease: ease.linear });
  tl.tween(benchLbl, 1, { at: voice.on(0, 'benchmark') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(benchLbl, 0, { at: voice.on(0, 'WeaveBench') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(tWB, 1, { at: voice.on(0, 'WeaveBench') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(t114, 1, { at: voice.on(0, '114') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(gCursor, 1, { at: voice.on(0, 'clicking') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gPrompt, 1, { at: voice.on(0, 'typing') - 0.1, dur: 0.6, ease: ease.enter });

  // 1 — alone: 51.8% of the tiles light; inside the loop: 80.7%
  tl.tween(gCursor, 0, { at: voice.at(1) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(gPrompt, 0, { at: voice.at(1) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(scan, 1, { at: voice.on(1, 'one') - 0.1, dur: voice.on(1, '51.8') - voice.on(1, 'one'), ease: ease.linear });
  tl.tween(passLbl, 1, { at: voice.on(1, 'passed') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wbLit, 59, { at: voice.on(1, '51.8') - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(n518, 1, { at: voice.on(1, '51.8') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(wbLit, 92, { at: voice.on(1, 'inside') - 0.1, dur: voice.on(1, '80.7') - voice.on(1, 'inside') + 0.4, ease: ease.linear });
  tl.tween(n518, 0, { at: voice.on(1, '80.7') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(n807, 1, { at: voice.on(1, '80.7') - 0.05, dur: 0.5, ease: ease.pop });

  // 2 — the 17 game tasks slide out; Qwen 3.7-Plus in the loop, 0.73, against Claude Opus 4.7 alone, 0.68
  const l2 = voice.at(2) - 0.3;
  tl.tween(n807, 0, { at: l2, dur: 0.4, ease: ease.enter });
  tl.tween(passLbl, 0, { at: l2, dur: 0.4, ease: ease.enter });
  tl.tween(wall, SIDE, { at: voice.on(2, '17') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(gameOut, 1, { at: voice.on(2, '17') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(gamesLbl, 1, { at: voice.on(2, 'game') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gauges, 1, { at: voice.on(2, 'Qwen') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(gWeak, 1, { at: voice.on(2, 'Qwen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gFillL, 1, { at: voice.on(2, 'averaged') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(gStrong, 1, { at: voice.on(2, 'Claude') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gFillR, 1, { at: voice.on(2, 'Opus') - 0.05, dur: 0.8, ease: ease.move });

  // 3 — the strip goes back and the wall gives way to one terminal window: Terminal-Bench 2.1, no screens;
  //     a 0 to 100% gauge, alone 69.7%, climbs a little to 77.2% in the loop
  const l3 = voice.at(3) - 0.3;
  tl.tween(gauges, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(gamesLbl, 0, { at: l3, dur: 0.4, ease: ease.enter });
  tl.tween(gameOut, 0, { at: l3, dur: 1.0, ease: ease.move });
  tl.tween(wall, HOME, { at: l3, dur: 1.0, ease: ease.move });
  tl.tween(tWB, 0, { at: voice.on(3, 'second') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(t114, 0, { at: voice.on(3, 'second') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(wallA, 0, { at: l3 + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(term, 1, { at: l3 + 1.1, dur: 0.6, ease: ease.enter });
  tl.tween(tTB, 1, { at: voice.on(3, 'Terminal-Bench') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(screensLbl, 1, { at: voice.on(3, 'command') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tbGauge, 1, { at: voice.on(3, 'line') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(tbVal, 0.772, { at: voice.on(3, 'rose') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(tbAfter, 1, { at: voice.on(3, 'rose') - 0.05, dur: 0.5, ease: ease.enter });

  // 4 — back to the video stream job: its tile grows out of the WeaveBench wall, back and dimmed; alone 0.59, in the
  //     loop 0.92; the evidence fills
  const l4 = voice.at(4) - 0.3;
  tl.tween(tTB, 0, { at: l4, dur: 0.4, ease: ease.enter });
  tl.tween(screensLbl, 0, { at: l4, dur: 0.4, ease: ease.enter });
  tl.tween(tbGauge, 0, { at: l4, dur: 0.4, ease: ease.enter });
  tl.tween(term, 0, { at: l4, dur: 0.5, ease: ease.enter });
  tl.set(wall, SIDE, l4);
  tl.set(wallDim, 1, l4);
  tl.tween(wallA, 1, { at: l4 + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(vidOut, 1, { at: voice.on(4, 'video') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(vidTitle, 1, { at: voice.on(4, 'stream'), dur: 0.5, ease: ease.enter });
  tl.tween(vidGauge, 1, { at: voice.on(4, 'Alone') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vidVal, 0.59, { at: voice.on(4, '0.59') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(n059, 1, { at: voice.on(4, '0.59') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(loop4, 1, { at: voice.on(4, 'loop') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vidVal, 0.92, { at: voice.on(4, '0.92') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(n092, 1, { at: voice.on(4, '0.92') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(cards, 1, { at: voice.on(4, 'later') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(cardInk, 1, { at: voice.on(4, 'missing') - 0.1, dur: 1.2, ease: ease.draw });

  // 5 — OSWorld 2.0, 108 tasks: 3 lit, the published score; on "tripled" 9, in the loop; the 9 against the 99
  const l5 = voice.at(5) - 0.3;
  for (const c of [vidGauge, n059, n092, loop4, cards, vidTitle]) tl.tween(c, 0, { at: l5, dur: 0.5, ease: ease.enter });
  tl.tween(vidOut, 0, { at: l5, dur: 0.9, ease: ease.move });
  tl.tween(wall, HOME, { at: l5 + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(wallDim, 0, { at: l5 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(face, 1, { at: voice.on(5, 'OSWorld') - 0.15, dur: 1.2, ease: ease.linear });
  tl.tween(layout, 1, { at: voice.on(5, 'OSWorld') - 0.15, dur: 1.2, ease: ease.move });
  tl.tween(tOS, 1, { at: voice.on(5, 'OSWorld'), dur: 0.5, ease: ease.enter });
  tl.tween(t108, 1, { at: voice.on(5, '108') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(osLit, 3, { at: voice.on(5, 'desktop') - 0.05, dur: 0.5, ease: ease.linear });
  tl.tween(pubLbl, 1, { at: voice.on(5, 'desktop'), dur: 0.5, ease: ease.enter });
  tl.tween(osLit, 9, { at: voice.on(5, 'tripled') - 0.05, dur: 0.7, ease: ease.linear });
  tl.tween(loopLbl5, 1, { at: voice.on(5, 'tripled'), dur: 0.5, ease: ease.enter });
  tl.tween(bracket, 1, { at: voice.on(5, 'most') - 0.1, dur: 0.8, ease: ease.draw });

  // 6 — the wall goes; math and coding: the lens spots one wrong tile and sends it back, lit; a locked skill comes back
  //     dark, twice
  const l6 = voice.at(6) - 0.3;
  for (const c of [tOS, t108, pubLbl, loopLbl5, bracket]) tl.tween(c, 0, { at: l6, dur: 0.4, ease: ease.enter });
  tl.tween(wallA, 0, { at: l6, dur: 0.8, ease: ease.enter });
  tl.tween(cluster, 1, { at: voice.on(6, 'math') - 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(board6, 1, { at: voice.on(6, 'coding') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lensA, 1, { at: voice.on(6, 'checker') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lens, { x: CLUSTER[0].x, y: CLUSTER[0].y - 4 }, { at: voice.on(6, 'checker') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(lens, { x: CLUSTER[WRONG].x, y: CLUSTER[WRONG].y - 4 }, { at: voice.on(6, 'catch') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(flag, 1, { at: voice.on(6, 'wrong') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(lens, { x: CLUSTER[0].x - 96, y: CLUSTER[0].y + 44 }, { at: voice.on(6, 'send') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(arrow, 1, { at: voice.on(6, 'send'), dur: 0.7, ease: ease.draw });
  tl.tween(trip1, 1, { at: voice.on(6, 'back') - 0.4, dur: 1.3, ease: ease.linear });
  tl.tween(flag, 0, { at: voice.on(6, 'back') + 0.3, dur: 0.3, ease: ease.enter });
  // the skill it lacks: in fully lit just before "add a skill the model lacks", sent twice and back dark both times,
  // home and still by the line's end; held lit until the scene fades
  tl.tween(lockA, 1, { at: voice.on(6, "can't") - 0.25, dur: 0.4, ease: ease.enter });
  tl.tween(lens, { x: LOCKED.x, y: LOCKED.y - 4 }, { at: voice.on(6, "can't") - 0.25, dur: 0.45, ease: ease.move });
  tl.tween(lockFlag, 1, { at: voice.on(6, 'add') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(lens, { x: CLUSTER[0].x - 96, y: CLUSTER[0].y + 44 }, { at: voice.on(6, 'add') + 0.15, dur: 0.45, ease: ease.move });
  tl.tween(trip2, 1, { at: voice.on(6, 'add') + 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(trip3, 1, { at: voice.on(6, 'add') + 0.75, dur: 0.6, ease: ease.linear });

  // 7 — data-science, 24 runs: 19 lit, 0.79; three dim one by one, edged in rose; 16 lit, 0.67
  const l7 = voice.at(7) - 0.35;
  for (const c of [cluster, board6, lensA, arrow, lockA, lockFlag]) tl.tween(c, 0, { at: l7, dur: 0.4, ease: ease.enter });
  tl.tween(ds, 1, { at: voice.at(7) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(dsLit, 19, { at: voice.at(7) + 0.2, dur: voice.on(7, 'data-science') - voice.at(7) - 0.4, ease: ease.linear });
  tl.tween(n079, 1, { at: voice.on(7, 'data-science') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(dsDrop, 3, { at: voice.on(7, 'went') - 0.35, dur: 0.8, ease: ease.linear });
  tl.tween(n067, 1, { at: voice.on(7, 'went') - 0.05, dur: 0.5, ease: ease.pop });

  // 8 — tokens per task on the game tasks, to one scale: Qwen 10.7M to 34.3M; Opus 16.5M to 11.1M
  const l8 = voice.at(8) - 0.3;
  tl.tween(ds, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(n067, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(n079, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(barsTitle, 1, { at: voice.at(8) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(qName, 1, { at: voice.on(8, 'uneven') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(oName, 1, { at: voice.on(8, 'uneven') + 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(legA, 1, { at: voice.on(8, 'game') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(qAlone, 10.7, { at: voice.on(8, 'game') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(oAlone, 16.5, { at: voice.on(8, 'game') + 0.15, dur: 0.7, ease: ease.move });
  tl.tween(legL, 1, { at: voice.on(8, 'inside') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(qHi, 1, { at: voice.on(8, 'weaker') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(qLoop, 34.3, { at: voice.on(8, 'three') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(qHi, 0, { at: voice.on(8, 'stronger') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(oHi, 1, { at: voice.on(8, 'stronger') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(oLoopA, 1, { at: voice.on(8, 'stronger') + 0.2, dur: 0.3, ease: ease.enter });
  tl.set(oLoop, 16.5, voice.on(8, 'stronger') + 0.2);
  tl.tween(oLoop, 11.1, { at: voice.on(8, 'third') - 0.05, dur: 0.8, ease: ease.move });

  // 9 — the answer: the ledger; the worker's hands stay still; the checker's lens looks, doesn't touch, and decides one
  //     row; a misread test can still fool it
  const l9 = voice.at(9) - 0.3;
  tl.tween(bars, 0, { at: l9, dur: 0.6, ease: ease.enter });
  tl.tween(ledger, 1, { at: l9 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(slip9, 1, { at: l9 + 0.6, dur: 0.8, ease: ease.enter });
  tl.tween(hands, 1, { at: voice.on(9, 'not') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lens2A, 1, { at: voice.on(9, 'checker') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lens2, LENS9, { at: voice.on(9, 'checker') - 0.2, dur: 0.7, ease: ease.move });
  // the plain "checker" label and "the checker decides" share a place, so they are never up together: one is fully
  // out before the other starts in
  tl.tween(checkerLbl, 1, { at: voice.on(9, 'checker') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(checkerLbl, 0, { at: voice.on(9, 'decides') - 0.35, dur: 0.3, ease: ease.enter });
  tl.tween(lens2, { x: LED.x - 40, y: ledRow(3) }, { at: voice.on(9, 'look') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(decided, 1, { at: voice.on(9, 'decides') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(decideLbl, 1, { at: voice.on(9, 'decides') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lens2, LENS9, { at: voice.on(9, 'decides') + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(q9, 1, { at: voice.on(9, 'misread') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(unlessLbl, 1, { at: voice.on(9, 'misread') - 0.05, dur: 0.5, ease: ease.enter });

  // 10 — the rule; "the checker decides" and its caveat go fully out before the plain "checker" label comes back
  tl.tween(decideLbl, 0, { at: voice.at(10) - 0.45, dur: 0.3, ease: ease.enter });
  tl.tween(unlessLbl, 0, { at: voice.at(10) - 0.45, dur: 0.3, ease: ease.enter });
  tl.tween(checkerLbl, 1, { at: voice.at(10) - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(slip9, 0, { at: voice.at(10) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(q9, 0, { at: voice.at(10) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(rule, 1, { at: voice.on(10, 'one') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(handsGlow, 1, { at: voice.on(10, 'work') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(handsGlow, 0, { at: voice.on(10, 'marks') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(ruleLit, 1, { at: voice.on(10, 'marks') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(source, 1, { at: voice.on(10, 'marks') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, life, rise, wall, wallA, wallDim, benchLbl, tWB, t114, gCursor, gPrompt, wbLit, scan, n518, n807, passLbl, gameOut,
    gamesLbl, gauges, gWeak, gStrong, gFillL, gFillR, face, layout, term, tTB, screensLbl, tbGauge, tbVal, tbAfter, vidOut,
    vidTitle, vidGauge, vidVal, n059, n092, loop4, cards, cardInk, tOS, t108, osLit, pubLbl, loopLbl5, bracket, cluster, board6,
    lensA, lens, flag, arrow, trip1, lockA, lockFlag, trip2, trip3, ds, dsDrop, dsLit, n079, n067, barsTitle, qName, oName, qAlone, qLoop,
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

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const rise = s.get(scene.rise);
  const W = s.get(scene.wall);
  const wallA = s.get(scene.wallA);
  const wallDim = s.get(scene.wallDim);
  const faceV = s.get(scene.face);
  const layout = s.get(scene.layout);
  const wbLit = s.get(scene.wbLit);
  const osLit = s.get(scene.osLit);
  const gCursor = s.get(scene.gCursor);
  const gPrompt = s.get(scene.gPrompt);
  const gameOut = s.get(scene.gameOut);
  const vidOut = s.get(scene.vidOut);
  const scan = s.get(scene.scan);
  const k0 = 0;
  const fk = faceV;

  const toStage = (lx: number, ly: number): [number, number] => [W.x + lx * W.k, W.y + ly * W.k];

  /** how lit tile i is, on face d */
  const litOn = (i: number, d: number): number => {
    if (d === 0) return clamp(wbLit - RANK[i]);
    return clamp(osLit - rankOS(i));
  };

  const tiles = [];
  if (wallA > 0.001) {
    for (let i = 0; i < N; i++) {
      const [x19, y] = posIn(i, 19);
      const x = x19 + (P / 2) * layout;
      const col = (x + 475) / 950;
      const p = clamp(fk * 1.7 - col * 0.7);
      const d = p > 0.5 ? k0 + 1 : k0;
      const sx = Math.abs(Math.cos(Math.PI * p));
      const appear = clamp(rise * 1.8 - col * 0.8);
      let a = appear * wallA * (1 - 0.65 * wallDim);
      if (hiddenOS(i)) a *= 1 - layout;
      if (GAME_SLOT.has(i) && gameOut > 0.001) a = 0;
      if (i === VID && vidOut > 0.001) a = 0;
      const lit = litOn(i, d);
      let glyph = 0;
      let glyphKind = 0;
      if (d === 0) {
        glyph = i % 2 === 0 ? gCursor : gPrompt;
        glyphKind = i % 2 === 0 ? 0 : 1;
      }
      const sweep = scan > 0 && scan < 1 ? clamp(1 - Math.abs(col - scan * 1.2 + 0.1) * 9) : 0;
      tiles.push(<Tile key={i} x={x} y={y + (1 - appear) * 30} lit={lit} sx={sx} glyph={glyph} glyphKind={glyphKind} a={a} hi={sweep * 0.8} />);
    }
  }
  const litFrac = faceV < 0.5 ? wbLit / N : osLit / 108;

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
          return <Tile key={t} x={lerp(sx0, tx, u)} y={lerp(sy0, ty, u)} s={lerp(W.k, 0.95, u)} lit={litOn(t, 0)} />;
        })
      : null;

  // the video-stream tile
  const [vx0, vy0] = toStage(...posIn(VID, 19));
  const vidS = lerp(W.k, VID_AT.s, vidOut);
  const vidX = lerp(vx0, VID_AT.x, vidOut);
  const vidY = lerp(vy0, VID_AT.y, vidOut);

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

  // line 6
  const cluster = s.get(scene.cluster);
  const board6 = s.get(scene.board6);
  const trip1 = s.get(scene.trip1);
  const trip2 = s.get(scene.trip2);
  const trip3 = s.get(scene.trip3);
  const lockA = s.get(scene.lockA);
  const wrongAt = tripTo(CLUSTER[WRONG], trip1 < 0.5 ? trip1 * 2 : 2 - trip1 * 2);
  const lockTrip = trip3 > 0 ? trip3 : trip2;
  const lockAt = tripTo(LOCKED, lockTrip < 0.5 ? lockTrip * 2 : 2 - lockTrip * 2);
  const backs = (trip2 >= 1 ? 1 : 0) + (trip3 >= 1 ? 1 : 0);

  // line 7
  const ds = s.get(scene.ds);
  const dsDrop = s.get(scene.dsDrop);
  const dsLit = s.get(scene.dsLit);

  // line 8
  const bars = s.get(scene.bars);
  const barVals = [s.get(scene.qAlone), s.get(scene.qLoop), s.get(scene.oAlone), s.get(scene.oLoop)];

  // the ending
  const rows = Array.from({ length: 8 }, (_, i) => {
    const done = i === 0 || i === 2 || i === 5 ? 1 : 0;
    return { done: i === 3 ? decided : done, eye: i === 3 ? decided : done, rose: i === 4 ? 1 : 0, lock: i === 6 ? 1 : 0 };
  });
  const ledgerA = s.get(scene.ledger);
  const ledY = LED.y + (1 - ledgerA) * 60;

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
      {wallA > 0.001 && <ellipse cx={W.x} cy={W.y} rx={620 * W.k} ry={330 * W.k} fill={`url(#${ID}-glow)`} opacity={litFrac * rise * wallA * (1 - wallDim)} />}
      <g transform={`translate(${W.x},${W.y}) scale(${W.k})`}>
        {tiles}
        {/* the nine finished, bracketed against the 99 that were not */}
        {bracket > 0.01 && (
          <rect
            x={posIn(0, 18)[0] - 30 + (P / 2) * 0}
            y={posIn(0, 18)[1] - 30}
            width={8 * P + 60}
            height={60}
            rx={12}
            fill="none"
            stroke={YELLOW}
            strokeWidth={4}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - bracket}
          />
        )}
      </g>

      {/* titles over the wall */}
      <Label x={640} y={122} size={40} a={s.get(scene.benchLbl)}>
        benchmark
      </Label>
      <g opacity={s.get(scene.tWB)}>
        <text x={165} y={116} fontFamily={FONT} fontSize={36} fontWeight={800} fill={TXT}>
          WeaveBench<tspan opacity={s.get(scene.t114)} fill={DIM}> · 114 tasks</tspan>
        </text>
      </g>
      <Label x={165} y={152} size={22} anchor="start" color={DIM} a={s.get(scene.passLbl)}>
        pass = a score of 0.8 or more, out of 1
      </Label>
      <Label x={1115} y={142} size={96} anchor="end" weight={800} color={TXT} a={s.get(scene.n518)}>
        51.8%
      </Label>
      <Label x={1115} y={142} size={96} anchor="end" weight={800} color={YELLOW} a={s.get(scene.n807)}>
        80.7%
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
          <text x={-TERM.w / 2 + 40} y={TERM.h / 2 - 44} fontFamily="ui-monospace, Menlo, monospace" fontSize={64} fontWeight={700} fill={YELLOW}>
            &gt;<tspan opacity={0.35 + 0.65 * (Math.floor(life * voice.duration * 1.6) % 2)}>_</tspan>
          </text>
        </g>
      )}
      <Label x={165} y={116} size={36} anchor="start" weight={800} a={s.get(scene.tTB)}>
        Terminal-Bench 2.1
      </Label>
      <Label x={165} y={152} size={24} anchor="start" color={TXT} a={s.get(scene.tTB) * s.get(scene.screensLbl)}>
        no screens
      </Label>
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
          <text x={tgX(0.697) - 8} y={TG.y + 44} textAnchor="end" fontFamily={FONT} fontSize={26} fontWeight={800} fill={TXT}>
            <tspan fill={DIM} fontWeight={400}>alone </tspan>69.7%
          </text>
          <g opacity={s.get(scene.tbAfter)}>
            <line x1={tgX(0.772)} y1={TG.y - 13} x2={tgX(0.772)} y2={TG.y + 13} stroke={YELLOW} strokeWidth={2.5} />
            <text x={tgX(0.772) + 8} y={TG.y + 44} fontFamily={FONT} fontSize={26} fontWeight={800} fill={YELLOW}>
              <tspan fontWeight={400}>in the loop </tspan>77.2%
            </text>
          </g>
        </g>
      )}
      <g opacity={s.get(scene.tOS)}>
        <text x={165} y={116} fontFamily={FONT} fontSize={36} fontWeight={800} fill={TXT}>
          OSWorld 2.0<tspan opacity={s.get(scene.t108)} fill={DIM}> · 108 tasks</tspan>
        </text>
      </g>
      <Label x={165} y={152} size={22} anchor="start" weight={800} color={TXT} a={s.get(scene.pubLbl)}>
        published baseline, GUI only
      </Label>
      <Label x={1115} y={112} size={28} anchor="end" color={TXT} a={s.get(scene.pubLbl)}>
        published score: 3 of 108 · 2.8%
      </Label>
      <Label x={1115} y={150} size={24} anchor="end" color={YELLOW} weight={800} a={s.get(scene.loopLbl5)}>
        in the loop, with shell tools: 9 of 108 · 8.3%
      </Label>

      {/* the game tasks and their two gauges, both from zero on a 0 to 1 scale */}
      {gameTiles}
      <Label x={985} y={104} size={26} color={TXT} a={s.get(scene.gamesLbl)}>
        17 game tasks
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
            { x: 880, v: 0.733, a: s.get(scene.gWeak), f: gFillL, n1: 'Qwen 3.7-Plus', n2: '+ loop', c: YELLOW, n: '0.73' },
            { x: 1100, v: 0.68, a: s.get(scene.gStrong), f: gFillR, n1: 'Claude Opus 4.7', n2: 'alone', c: '#d6cdbb', n: '0.68' },
          ].map((g) => (
            <g key={g.n1} opacity={g.a}>
              <rect x={g.x - 36} y={240} width={72} height={200} rx={4} fill="none" stroke={DIM} strokeWidth={1} strokeDasharray="3 5" opacity={0.5} />
              <rect x={g.x - 36} y={440 - 200 * g.v * g.f} width={72} height={200 * g.v * g.f} rx={4} fill={g.c} />
              <Label x={g.x} y={440 - 200 * g.v * g.f - 14} size={40} weight={800} color={g.c} a={span(g.f, 0.6, 1)}>
                {g.n}
              </Label>
              <Label x={g.x} y={472} size={26}>
                {g.n1}
              </Label>
              <Label x={g.x} y={498} size={22} color={DIM}>
                {g.n2}
              </Label>
            </g>
          ))}
        </g>
      )}

      {/* the video stream job */}
      {vidOut > 0.001 && (
        <g>
          <Tile x={vidX} y={vidY} s={vidS} lit={lerp(0.25, 1, s.get(scene.n092)) * vidOut} />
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
          <line x1={VG.x0} y1={VG.y} x2={VG.x0 + 480 * vidVal} y2={VG.y} stroke={vidVal > 0.6 ? YELLOW : ROSE} strokeWidth={10} strokeLinecap="round" />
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

      {/* math and coding: what a checker can and can't do */}
      {cluster > 0.01 && (
        <g opacity={cluster}>
          <Label x={CLUSTER[1].x} y={CLUSTER[0].y - 62} size={32} weight={800}>
            math · coding
          </Label>
          {CLUSTER.map((c, k) =>
            k === WRONG ? null : <Tile key={k} x={c.x} y={c.y} s={1.6} lit={1} />,
          )}
          {/* the wrong tile's place, while it is away */}
          <rect x={CLUSTER[WRONG].x - 34} y={CLUSTER[WRONG].y - 34} width={68} height={68} rx={10} fill="none" stroke={DIM} strokeWidth={1.5} strokeDasharray="5 5" opacity={0.6} />
        </g>
      )}
      {lockA > 0.01 && (
        <g opacity={lockA * cluster}>
          <rect x={LOCKED.x - 40} y={LOCKED.y - 40} width={80} height={80} rx={12} fill="none" stroke={DIM} strokeWidth={1.5} strokeDasharray="5 5" />
          <Label x={LOCKED.x} y={LOCKED.y + 80} size={26} color={TXT}>
            skill it lacks
          </Label>
        </g>
      )}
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
          <path d={ARROW} fill="none" stroke={CYAN} strokeWidth={3} strokeDasharray={600} strokeDashoffset={600 * (1 - s.get(scene.arrow))} markerEnd={`url(#${ID}-arrow)`} />
          <Label x={800} y={108} size={28} color={CYAN} a={span(s.get(scene.arrow), 0.5, 1)}>
            checker sends it back
          </Label>
        </g>
      )}
      {cluster > 0.01 && (
        <g opacity={cluster}>
          <Tile x={wrongAt.x} y={wrongAt.y} s={1.6} lit={trip1 >= 0.5 ? span(trip1, 0.5, 0.65) : 0} rose={trip1 < 0.5 ? s.get(scene.flag) : 0} />
          <Flag x={wrongAt.x} y={wrongAt.y} a={s.get(scene.flag)} />
          {lockA > 0.01 && (
            <g opacity={lockA}>
              <Tile x={lockAt.x} y={lockAt.y} s={1.6} lit={0} rose={s.get(scene.lockFlag) * 0.8} />
              <Padlock x={lockAt.x} y={lockAt.y + 2} s={1.1} />
              <Flag x={lockAt.x} y={lockAt.y} a={s.get(scene.lockFlag)} />
            </g>
          )}
          {backs > 0 && (
            <Label x={LOCKED.x + 64} y={LOCKED.y + 10} size={30} anchor="start" color={ROSE} weight={800} a={lockA}>
              {backs === 1 ? '×1' : '×2'}
            </Label>
          )}
        </g>
      )}
      <Lens id={`${ID}-lens`} x={lens.x} y={lens.y} r={44} opacity={s.get(scene.lensA) * cluster} />

      {/* data-science, 24 runs */}
      {ds > 0.01 && (
        <g opacity={ds}>
          <Label x={640} y={128} size={30} weight={800} color={TXT}>
            Qwen 3.7-Plus · Terminal-Bench 2.1 · data-science<tspan fill={ROSE} opacity={s.get(scene.n067)}> ↓</tspan>
          </Label>
          <Label x={640} y={164} size={22} color={DIM}>
            24 runs
          </Label>
          {DS.map((p, k) => {
            const dark = DS_DARK.includes(k);
            const drop = DS_DROP.indexOf(k);
            const order = DS_ORDER.indexOf(k);
            const on = order < 0 ? 0 : clamp(dsLit - order);
            const lit = dark ? 0 : drop >= 0 ? on * (1 - clamp(dsDrop - drop)) : on;
            const rose = drop >= 0 ? clamp(dsDrop - drop) : 0;
            return <Tile key={k} x={p.x} y={p.y} s={1.45} lit={lit} rose={rose} />;
          })}
          {/* one label over the pair: "alone" over 0.79, then "in the loop" over 0.67 */}
          <Label x={990} y={lerp(194, 392, s.get(scene.n067))} size={26} color={DIM} a={s.get(scene.n079) * (1 - s.get(scene.n067))}>
            alone
          </Label>
          <Label x={990} y={lerp(194, 392, s.get(scene.n067))} size={26} color={TXT} a={s.get(scene.n067)}>
            in the loop
          </Label>
          <Label x={990} y={lerp(310, 290, s.get(scene.n067))} size={lerp(110, 60, s.get(scene.n067))} weight={800} color={n067Color(s.get(scene.n067))} a={s.get(scene.n079)}>
            0.79
          </Label>
          <Label x={990} y={350} size={40} color={ROSE} a={s.get(scene.n067)}>
            ↓
          </Label>
          <Label x={990} y={500} size={110} weight={800} color={ROSE} a={s.get(scene.n067)}>
            0.67
          </Label>
        </g>
      )}

      {/* tokens per task, game tasks: to one scale from zero */}
      {bars > 0.01 && (
        <g opacity={bars}>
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
          {s.get(scene.qName) > 0.01 && <line x1={BAR0} y1={186} x2={BAR0} y2={460} stroke={DIM} strokeWidth={2} opacity={s.get(scene.qName)} />}
        </g>
      )}

      {/* the ending: the ledger, the worker's still hands, the checker's lens, the manager's test */}
      <Ledger id={`${ID}-led`} x={LED.x} y={ledY} s={LED.s} rows={rows} opacity={ledgerA} />
      <Glow x={HANDS9.x} y={HANDS9.y} r={150} color={ORANGE} a={s.get(scene.handsGlow) * 1.4} />
      <Hands x={HANDS9.x} y={HANDS9.y} s={0.9} busy={0} opacity={s.get(scene.hands)} />
      <Label x={HANDS9.x} y={HANDS9.y + 96} size={30} color={ORANGE} a={s.get(scene.hands)}>
        worker
      </Label>
      {s.get(scene.slip9) > 0.01 && (
        <g opacity={s.get(scene.slip9)} transform={`translate(${SLIP9.x},${SLIP9.y})`}>
          <rect x={-104} y={-40} width={208} height={80} rx={6} fill="#fbf3de" stroke={mix('#b9a57c', ROSE, s.get(scene.q9))} strokeWidth={lerp(1.5, 3.5, s.get(scene.q9))} />
          <text x={-88} y={-10} fontFamily={FONT} fontSize={22} fontWeight={800} fill="#9a6a08">
            test
          </text>
          {SLIP9_INK.map((d, k) => (
            <path key={k} d={d} fill="none" stroke={INK} strokeWidth={1.8} opacity={0.6} />
          ))}
        </g>
      )}
      {s.get(scene.q9) > 0.01 && (
        <g transform={`translate(${SLIP9.x + 104},${SLIP9.y - 40}) scale(${lerp(0.5, 1, s.get(scene.q9))})`} opacity={s.get(scene.q9)}>
          <circle r={22} fill="#2a0c14" stroke={ROSE} strokeWidth={3} />
          <text y={11} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={900} fill={ROSE}>
            ?
          </text>
        </g>
      )}
      <Lens id={`${ID}-lens2`} x={lens2.x} y={lens2.y} r={56} opacity={s.get(scene.lens2A)} />
      <Label x={LENS9.x} y={LENS9.y - 84} size={30} color={CYAN} a={s.get(scene.lens2A) * s.get(scene.checkerLbl)}>
        checker
      </Label>
      <Label x={LENS9.x} y={LENS9.y - 112} size={32} color={CYAN} weight={800} a={s.get(scene.decideLbl)}>
        the checker decides
      </Label>
      <Label x={LENS9.x} y={LENS9.y - 80} size={22} color={ROSE} weight={800} a={s.get(scene.unlessLbl)}>
        unless the test is misread
      </Label>
      {decided > 0.01 && decided < 0.99 && (
        <g transform={`translate(${LED.x + -232 * LED.s},${ledRow(3)}) scale(${3 - 2 * decided})`} opacity={1 - decided}>
          <path d={CHECK} fill="none" stroke={YELLOW} strokeWidth={2} strokeLinecap="round" />
        </g>
      )}
      {rule > 0.01 && (
        <g opacity={rule} transform={`translate(640,${100 + (1 - rule) * 10})`}>
          <text textAnchor="middle" fontFamily={FONT} fontSize={56} fontWeight={800} fill={mix('#8a7d68', YELLOW, ruleLit)}>
            Don&rsquo;t mark your own work done.
          </text>
        </g>
      )}
      <Label x={640} y={SOURCE_Y} size={20} color="#8a8172" a={s.get(scene.source)}>
        LongHorizon-Harness · arXiv 2608.01964
      </Label>
      {life < 0 && <circle r={1} />}
    </g>
  );
}
const n067Color = (u: number) => mix(TXT, '#8a8172', u);
export const vizScene = () => scene;
