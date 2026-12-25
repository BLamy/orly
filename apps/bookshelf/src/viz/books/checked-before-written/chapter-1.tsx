// Checked Before Written, chapter 1: one paper scroll is the agent's whole history; it unrolls and unrolls, the same
// frozen dialog stamped down its length, until the to-do list at its head is buried and the question is asked.
import { Camera, Timeline, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CHECK,
  DIM,
  EvidenceCard,
  FONT,
  Glow,
  INK,
  Label,
  Lamp,
  Lens,
  MONO,
  ORANGE,
  PAPER,
  PEND,
  Pen,
  ROSE,
  SERIF,
  Stamp,
  TXT,
  YELLOW,
  clamp,
  easeIn,
  lerp,
  mix,
  readable,
  scribble,
  span,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const TEAL = colors.TEAL;
const ID = 'checked-before-written-1';

// ── the scroll, in its own (document) units ──
const PX0 = 320;
const PX1 = 960;
const ROD_Y = 70;
const TOP = 78;
const FROZEN_Y = 436;
const LOOP_ROWS = [540, 576, 612, 648, 684, 720, 756, 792, 828, 866, 904];
/** the bottom of the scroll once the loop's rows are all down */
const CTX_FRONT = 922;
/**
 * The rows that keep dropping on, about one a second, from "collected" in line 4 to "notebook" in line 5: a stamp and
 * ink, a block of ink, a stamp and ink. They are drawn large (a row is about 56 units tall, at least 24 px on screen),
 * and once the camera has backed off as far as it may, the older history folds away under the head of the scroll.
 */
const TAIL_P = 62;
const TAIL_N = 16;
const TAIL_ROWS = Array.from({ length: TAIL_N }, (_, i) => 966 + i * TAIL_P);
/** the front that shows row i in full */
const tailFront = (i: number) => TAIL_ROWS[i] + 14;
const TAIL_STAMP = 1.45;
/** where the history folds away under the head (document units), and the camera's farthest zoom-out */
const FOLD = 300;
const K_MIN0 = 0.56;
const K_MIN1 = 0.5;

type Mark = { kind: 'ink' | 'stamp'; x: number; y: number; d?: string; s?: number; w?: number };
const rand = mulberry32(17);
const MARKS: Mark[] = [];
const ink = (x: number, y: number, len: number) => MARKS.push({ kind: 'ink', x, y, d: scribble(x, y, len, Math.floor(rand() * 1e6), 3) });
for (const y of [322, 346, 370, 394]) ink(352 + rand() * 10, y, 220 + rand() * 330);
MARKS.push({ kind: 'stamp', x: 384, y: FROZEN_Y });
for (const y of [480, 504]) ink(352, y, 200 + rand() * 300);
for (const y of LOOP_ROWS) {
  MARKS.push({ kind: 'stamp', x: 384, y });
  ink(430, y + 2, 90 + rand() * 160);
}
const rand2 = mulberry32(29);
TAIL_ROWS.forEach((y, i) => {
  const seed = () => Math.floor(rand2() * 1e6);
  if (i % 3 === 1) {
    // a block of writing: three heavy lines of ink
    for (const dy of [-17, 0, 17]) MARKS.push({ kind: 'ink', x: 352, y: y + dy, d: scribble(352, y + dy, 260 + rand2() * 270, seed(), 4.2), w: 3.6 });
  } else {
    MARKS.push({ kind: 'stamp', x: 392, y, s: TAIL_STAMP });
    for (const dy of [-9, 11]) MARKS.push({ kind: 'ink', x: 452, y: y + dy, d: scribble(452, y + dy, 170 + rand2() * 300, seed(), 4), w: 3.4 });
  }
});
const TODO = ['find the drop', 'browser charts', 'packet capture'];
const ROLL_STRIPES = [0, 1, 2, 3];
/** the sheet's three bands at the end (document units): the notes, the work, the agent's own grading */
const BAND_NOTES = { y0: 98, y1: 300 };
const BAND_WORK = { y0: 312, y1: 520 };
const BAND_GRADE = { y0: 524, y1: 680 };
const GRADE_TICKS = [540, 576, 612, 648];

// ── the before-and-after pair (stage units) ──
const PAIR_W = 220;
const START_X0 = 272;
const LATER_X0 = 690;
const PAIR_ROD = 76;
const PAIR_TOP = 84;
const H0 = 80;
const H_LATER = 5 * H0;
const LIST_H = 26;
const HIST_TOP = PAIR_TOP + 32;
const TILE_W = 22;
const TILE_H = 16;
const HIST_W = 9 * TILE_W;
/** the history on the 'later' scroll ends here; the row line 7 ticks sits under it, and three rows more under that */
const HIST_END = HIST_TOP + 23 * TILE_H;
const TICK_ROW = HIST_END + TILE_H / 2;
const LATER_END = HIST_END + TILE_H;
const LATER_ROWS = [0, 1, 2].map((i) => LATER_END + TILE_H / 2 + i * TILE_H);
/** where the 'later' scroll is moved to for lines 7 and 8 */
const SLIDE = { dx: 560 - LATER_X0, dy: -28 };
/** stamps that land on the 'later' list */
const PILE = Array.from({ length: 7 }, (_, i) => ({
  x: LATER_X0 + 24 + i * 27 + ((i * 7) % 5),
  y: PAIR_TOP + 8 + ((i * 5) % 3) * 6,
  r: ((i * 37) % 30) - 15,
}));

// ── the opening: an agent (a speech bubble) at a computer screen ──
const SCR = { x0: 470, y0: 112, x1: 970, y1: 412 };
const BUBBLE = { x: 452, y: 384 };
const BTN = { x: 566, y: 194 };
const BOX = { x: 700, y: 194 };
const TERM = { x: 560, y: 282 };
const TYPED = 'hello world';
/** the three lanes of the stream on the job card; the top one goes flat for a while */
const lanePath = (y: number, seed: number, flatFrom = -1, flatTo = -1) => {
  let d = '';
  for (let x = 658; x <= 914; x += 6) {
    const flat = x >= flatFrom && x <= flatTo;
    const yy = flat ? y + 3 : y + Math.sin(x * 0.11 + seed) * 2.6 + Math.sin(x * 0.037 + seed * 2) * 1.4;
    d += `${d ? 'L' : 'M'}${x},${yy.toFixed(1)}`;
  }
  return d;
};
const LANES = [lanePath(154, 1), lanePath(166, 2.3), lanePath(178, 4.1)];
const LANE_FLAT = 'M806,157 L862,157';
/** tally marks for the steps: 80 bundles of five */
const TALLY = Array.from({ length: 80 }, (_, i) => {
  const c = i % 10;
  const r = Math.floor(i / 10);
  const x = 962 + c * 28;
  const y = 136 + r * 28;
  let d = '';
  for (let k = 0; k < 4; k++) d += `M${x + k * 5},${y} v20 `;
  d += `M${x - 3},${y + 16} L${x + 19},${y + 4}`;
  return d;
});

/**
 * The camera keeps the whole scroll in frame, its roller near the top of the stage, until it reaches `kMin`; after
 * that the scroll's bottom stays put and the history that no longer fits folds away under the head (`feed` units).
 */
function fit(bottom: number, kMin: number) {
  const k = Math.max(kMin, Math.min(1, 530 / (bottom - ROD_Y + 30)));
  const feed = Math.max(0, bottom - (ROD_Y - 30 + 530 / k));
  return { x: 640, y: ROD_Y + 310 / k, k, feed };
}
/** the last frame: one sheet cropped to its head, on the left half */
const SHEET = { x: 1027.5, y: ROD_Y + 304 / 0.8, k: 0.8 };
const SHEET_CUT = 700;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const roll = tl.channel('roll', 0);
  /** the one long scroll, as a whole: it gives way to the pair in line 6 and comes back as the last sheet */
  const docA = tl.channel('docA', 1);
  const bubble = tl.channel('bubble', 0);
  const agentLbl = tl.channel('agentLbl', 0);
  const screen = tl.channel('screen', 0);
  const cursor = tl.channel('cursor', 0);
  const cur = tl.channel<{ x: number; y: number }>('cur', { x: 820, y: 330 });
  const press = tl.channel('press', 0);
  const typed = tl.channel('typed', 0);
  const cmd = tl.channel('cmd', 0);
  const shrink = tl.channel('shrink', 0);
  const front = tl.channel('front', 0);
  const card = tl.channel('card', 0);
  const lanes = tl.channel('lanes', 0);
  const todo = tl.channel('todo', 0);
  const chart = tl.channel('chart', 0);
  const shark = tl.channel('shark', 0);
  const frozen = tl.channel('frozen', 0);
  const note = tl.channel('note', 0);
  const frozenLbl = tl.channel('frozenLbl', 0);
  const count = tl.channel('count', 0);
  const tallyA = tl.channel('tallyA', 0);
  const countA = tl.channel('countA', 0);
  const plus = tl.channel('plus', 0);
  const cards = tl.channel('cards', 0);
  const score = tl.channel('score', 0);
  const perfect = tl.channel('perfect', 0);
  const kMin = tl.channel('kMin', K_MIN0);
  const ctx = tl.channel('ctx', 0);
  const ctxLbl = tl.channel('ctxLbl', 0);
  const work = tl.channel('work', 0);
  const notebook = tl.channel('notebook', 0);
  // the before-and-after pair
  const pair = tl.channel('pair', 0);
  const startA = tl.channel('startA', 0);
  const grow = tl.channel('grow', 0);
  const search = tl.channel('search', 0);
  const searchA = tl.channel('searchA', 0);
  const todoLbl = tl.channel('todoLbl', 0);
  /** 'notebook' and 'workbench' on the two parts of the 'later' scroll, from the split to the end of line 6 */
  const halves = tl.channel('halves', 0);
  const pile = tl.channel('pile', 0);
  const buried = tl.channel('buried', 0);
  const slide = tl.channel('slide', 0);
  const tickRow = tl.channel('tickRow', 0);
  const pen = tl.channel('pen', 0);
  const tick = tl.channel('tick', 0);
  const selfLbl = tl.channel('selfLbl', 0);
  const ghost = tl.channel('ghost', 0);
  const lean = tl.channel('lean', 0);
  // the last sheet
  const sheet = tl.channel('sheet', 0);
  const grade = tl.channel('grade', 0);
  const tags = tl.channel('tags', 0);
  const ring = tl.channel('ring', 0);
  const dim = tl.channel('dim', 0);
  const ask = tl.channel('ask', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — an agent: a speech bubble at a computer; it clicks, types, runs a command; on "hours" the screen becomes the
  //     scroll's rod and the history unrolls out of it
  tl.tween(bubble, 1, { at: voice.on(0, 'agent') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(agentLbl, 1, { at: voice.on(0, 'agent'), dur: 0.5, ease: ease.enter });
  tl.tween(screen, 1, { at: voice.on(0, 'computer') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cursor, 1, { at: voice.on(0, 'computer') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(cur, BTN, { at: voice.on(0, 'clicks') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(press, 1, { at: voice.on(0, 'clicks'), dur: 0.1, ease: ease.enter });
  tl.tween(press, 0, { at: voice.on(0, 'clicks') + 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(cur, BOX, { at: voice.on(0, 'types') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(typed, TYPED.length, { at: voice.on(0, 'types'), dur: 0.9, ease: ease.linear });
  tl.tween(cur, TERM, { at: voice.on(0, 'runs') - 0.15, dur: 0.3, ease: ease.move });
  tl.tween(cmd, 1, { at: voice.on(0, 'commands') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(cursor, 0, { at: voice.on(0, 'hours') - 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(bubble, 0, { at: voice.on(0, 'hours'), dur: 0.6, ease: ease.enter });
  tl.tween(agentLbl, 0, { at: voice.on(0, 'hours'), dur: 0.5, ease: ease.enter });
  tl.tween(shrink, 1, { at: voice.on(0, 'hours') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(roll, 1, { at: voice.on(0, 'hours') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(front, 290, { at: voice.on(0, 'hours') + 0.6, dur: 2.4, ease: ease.move });

  // 1 — the job is written at the head: three lanes of a stream, one going flat; the list STILL TO DO
  tl.tween(card, 1, { at: voice.on(1, 'Here') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(front, 306, { at: voice.on(1, 'Here') + 0.8, dur: 9, ease: ease.linear });
  tl.tween(todo, 1, { at: voice.on(1, 'find'), dur: 0.6, ease: ease.enter });
  tl.tween(lanes, 1, { at: voice.on(1, 'layer') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(todo, 2, { at: voice.on(1, 'charts'), dur: 0.6, ease: ease.enter });
  tl.tween(chart, 1, { at: voice.on(1, 'charts'), dur: 0.9, ease: ease.draw });
  tl.tween(todo, 3, { at: voice.on(1, 'Wireshark'), dur: 0.6, ease: ease.enter });
  tl.tween(shark, 1, { at: voice.on(1, 'Wireshark'), dur: 0.7, ease: ease.enter });

  // 2 — work is written; on "stops responding" the frozen window is stamped; the note goes down into the history
  tl.tween(front, 412, { at: voice.at(2), dur: voice.on(2, 'stops') - voice.at(2) - 0.1, ease: ease.linear });
  tl.tween(front, 462, { at: voice.on(2, 'stops') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(frozen, 1, { at: voice.on(2, 'stops') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(frozenLbl, 1, { at: voice.on(2, 'stops') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(frozen, 0, { at: voice.on(2, 'running'), dur: 0.8, ease: ease.enter });
  tl.tween(note, 1, { at: voice.on(2, 'writes'), dur: 0.9, ease: ease.draw });
  tl.tween(front, 524, { at: voice.on(2, 'running'), dur: 1.3, ease: ease.move });

  // 3 — the same click, again and again, faster; tally marks pile up and become 400+
  const c0 = voice.on(3, 'clicks');
  const c1 = voice.on(3, 'four');
  tl.tween(front, 840, { at: c0 - 0.1, dur: c1 - c0, ease: easeIn });
  tl.tween(tallyA, 1, { at: c0, dur: 0.3, ease: ease.enter });
  tl.tween(count, TALLY.length, { at: c0, dur: c1 - c0, ease: easeIn });
  tl.tween(tallyA, 0, { at: c1, dur: 0.5, ease: ease.enter });
  tl.tween(countA, 1, { at: c1 - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(plus, 1, { at: voice.on(3, 'hundred'), dur: 0.4, ease: ease.pop });
  // the last two rows of the loop land one by one
  tl.tween(front, 876, { at: c1 + 0.7, dur: 0.5, ease: ease.move });
  tl.tween(front, CTX_FRONT, { at: voice.on(4, 'evidence'), dur: 0.5, ease: ease.move });

  // 4 — the rest of the evidence stays blank; on "0.59" the slip, its whole 0-to-1 bar and its 0 end land at once; the
  //     other end, '1 · perfect', on "perfect". They stay at full strength through the line and the quiet after it.
  //     From "collected" a large new row drops onto the scroll about every second, through the quiet and all of line 5
  tl.tween(countA, 0, { at: voice.at(4) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(cards, 1, { at: voice.on(4, 'never') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(score, 1, { at: voice.on(4, '0.59') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(perfect, 1, { at: voice.on(4, 'perfect'), dur: 0.4, ease: ease.enter });
  const t0 = voice.on(4, 'collected');
  const rowEvery = (voice.on(5, 'notebook') - t0) / (TAIL_N - 1);
  for (let i = 0; i < TAIL_N; i++) tl.tween(front, tailFront(i), { at: t0 + i * rowEvery, dur: 0.5, ease: ease.move });

  // 5 — the camera stays close; a bracket down the side from the line's first second, named on "context"; the rows
  //     keep dropping and the camera backs off a little; on "workbench" the rows glow orange, on "notebook" the list
  //     glows yellow
  const quiet4 = voice.end(4) + 0.6;
  tl.tween(cards, 0, { at: quiet4, dur: 0.5, ease: ease.enter });
  tl.tween(score, 0, { at: quiet4, dur: 0.5, ease: ease.enter });
  tl.tween(perfect, 0, { at: quiet4, dur: 0.5, ease: ease.enter });
  const l5 = voice.at(5);
  tl.tween(kMin, K_MIN1, { at: l5, dur: voice.end(5) - l5, ease: ease.linear });
  tl.tween(ctx, 1, { at: l5 + 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(ctxLbl, 1, { at: voice.on(5, 'context') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(work, 1, { at: voice.on(5, 'workbench') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(notebook, 1, { at: voice.on(5, 'notebook') - 0.05, dur: 0.5, ease: ease.enter });

  // 6 — the one scroll gives way to a pair at one scale: 'start' and 'later'; on "longer it grows" the later one
  //     unrolls to five times the length; a lens hunts down it for the list; on "buried" stamps pile over the list
  const out5 = voice.end(5) + 0.15;
  tl.tween(docA, 0, { at: out5, dur: 0.6, ease: ease.enter });
  tl.tween(ctx, 0, { at: out5, dur: 0.5, ease: ease.enter });
  tl.tween(ctxLbl, 0, { at: out5, dur: 0.5, ease: ease.enter });
  tl.tween(work, 0, { at: out5, dur: 0.5, ease: ease.enter });
  tl.tween(notebook, 0, { at: out5, dur: 0.5, ease: ease.enter });
  tl.tween(pair, 1, { at: out5 + 0.25, dur: 0.6, ease: ease.enter });
  tl.tween(startA, 1, { at: out5 + 0.25, dur: 0.6, ease: ease.enter });
  tl.tween(halves, 1, { at: out5 + 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(grow, 1, { at: voice.on(6, 'longer') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(searchA, 1, { at: voice.on(6, 'harder') - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(search, 1, { at: voice.on(6, 'harder'), dur: voice.after(6, 'undone') - voice.on(6, 'harder') + 0.2, ease: ease.linear });
  tl.tween(todoLbl, 1, { at: voice.on(6, 'still') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(pile, 1, { at: voice.on(6, 'buried') - 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(buried, 1, { at: voice.on(6, 'buried'), dur: 0.8, ease: ease.enter });
  tl.tween(searchA, 0, { at: voice.end(6) + 0.1, dur: 0.4, ease: ease.enter });

  // 7 — 'start' leaves; the camera comes in on the end of 'later' with its roller still in frame; the agent's own pen
  //     ticks a step done
  tl.tween(todoLbl, 0, { at: voice.end(6) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(halves, 0, { at: voice.end(6) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(startA, 0, { at: voice.end(6) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(slide, 1, { at: voice.at(7) - 0.5, dur: 1.4, ease: ease.move });
  tl.tween(tickRow, 1, { at: voice.at(7) + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(pen, 1, { at: voice.on(7, 'agent'), dur: 0.6, ease: ease.enter });
  tl.tween(tick, 1, { at: voice.on(7, 'decides'), dur: 0.8, ease: ease.draw });
  tl.tween(selfLbl, 1, { at: voice.on(7, 'itself'), dur: 0.5, ease: ease.enter });

  // 8 — the tick sits on nothing; later steps lean on it
  tl.tween(pen, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(8, 'mistake') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(lean, 1, { at: voice.on(8, 'later') - 0.05, dur: 1.8, ease: ease.draw });

  // 9 — one sheet, cropped to its head and big enough to read; the agent's own ticks on its last band; a tag pinned
  //     on each band as it is named, one ring round all three; then the question
  const out8 = voice.end(8) + 0.1;
  tl.tween(pair, 0, { at: out8, dur: 0.4, ease: ease.enter });
  tl.tween(selfLbl, 0, { at: out8, dur: 0.4, ease: ease.enter });
  tl.set(sheet, 1, out8 + 0.1);
  tl.tween(docA, 1, { at: out8 + 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(tags, 1, { at: voice.on(9, 'Work') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(tags, 2, { at: voice.on(9, 'notes') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(grade, 1, { at: voice.on(9, 'grading') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(tags, 3, { at: voice.on(9, 'grading') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(ring, 1, { at: voice.on(9, 'all happen') - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(dim, 1, { at: voice.on(9, 'question') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(9, 'question'), dur: 0.9, ease: ease.enter });

  return {
    tl, life, roll, docA, bubble, agentLbl, screen, cursor, cur, press, typed, cmd, shrink, front, card, lanes, todo, chart, shark,
    frozen, note, frozenLbl, count, tallyA, countA, plus, cards, score, perfect, kMin, ctx, ctxLbl, work, notebook, pair, startA, grow, search, searchA,
    todoLbl, halves, pile, buried, slide, tickRow, pen, tick, selfLbl, ghost, lean, sheet, grade, tags, ring, dim, ask,
  };
}
const scene = buildScene();

const reveal = (front: number, y: number) => clamp((front - y + 20) / 30);

/** one paper scroll of the pair, in stage units: a rod, the paper with its list on top, stamps below, a roll at its foot */
function PairScroll({
  id,
  x0,
  height,
  hist,
  extra = 0,
  listA,
  stripes,
}: {
  id: string;
  x0: number;
  height: number;
  /** where the history of stamps stops */
  hist: number;
  /** rows drawn under the ticked row, from LATER_END */
  extra?: number;
  /** 1 bright, 0 a faint smudge */
  listA: number;
  stripes: number;
}) {
  const bottom = PAIR_TOP + height;
  return (
    <g>
      <defs>
        <pattern id={`${id}-st`} patternUnits="userSpaceOnUse" x={x0 + 10} y={HIST_TOP} width={TILE_W} height={TILE_H}>
          <rect x={2} y={2} width={18} height={12} rx={1.5} fill="#ece3cf" stroke="#a3495a" strokeWidth={0.9} />
          <rect x={2} y={2} width={18} height={3.4} rx={1.2} fill={ROSE} />
          <circle cx={11} cy={9.6} r={2.4} fill="none" stroke="#a3495a" strokeWidth={1} />
        </pattern>
        <pattern id={`${id}-st2`} patternUnits="userSpaceOnUse" x={x0 + 10} y={LATER_END} width={TILE_W} height={TILE_H}>
          <rect x={2} y={2} width={18} height={12} rx={1.5} fill="#ece3cf" stroke="#a3495a" strokeWidth={0.9} />
          <rect x={2} y={2} width={18} height={3.4} rx={1.2} fill={ROSE} />
          <circle cx={11} cy={9.6} r={2.4} fill="none" stroke="#a3495a" strokeWidth={1} />
        </pattern>
      </defs>
      <rect x={x0 + 6} y={PAIR_TOP + 5} width={PAIR_W} height={height} fill="#000" opacity={0.35} />
      <rect x={x0} y={PAIR_TOP} width={PAIR_W} height={height} fill={`url(#${ID}-paper)`} />
      {/* the list STILL TO DO: a yellow-edged block, three rows */}
      <g opacity={lerp(0.22, 1, listA)}>
        <rect x={x0 + 10} y={PAIR_TOP + 4} width={HIST_W} height={LIST_H} rx={4} fill={mix('#d8cdb3', '#fbe7a0', listA)} stroke={mix('#b9ad94', YELLOW, listA)} strokeWidth={2} />
        {[0, 1, 2].map((i) => (
          <g key={i} opacity={listA}>
            <rect x={x0 + 16} y={PAIR_TOP + 7.5 + i * 7.5} width={5} height={5} rx={1} fill={PEND} stroke="#8f8676" strokeWidth={0.8} />
            <rect x={x0 + 25} y={PAIR_TOP + 8.6 + i * 7.5} width={[120, 96, 140][i]} height={2.8} rx={1.4} fill={INK} opacity={0.7} />
          </g>
        ))}
      </g>
      {hist > HIST_TOP && <rect x={x0 + 10} y={HIST_TOP} width={HIST_W} height={Math.min(hist, HIST_END) - HIST_TOP} fill={`url(#${id}-st)`} />}
      {extra > 0 && <rect x={x0 + 10} y={LATER_END} width={HIST_W} height={extra} fill={`url(#${id}-st2)`} />}
      {/* the roll at its foot */}
      <rect x={x0 - 6} y={bottom - 7} width={PAIR_W + 12} height={15} rx={7.5} fill={`url(#${ID}-roll)`} />
      {ROLL_STRIPES.map((i) => {
        const ph = stripes + (i * Math.PI) / 2;
        if (Math.sin(ph) < 0) return null;
        return <line key={i} x1={x0 - 2} x2={x0 + PAIR_W + 2} y1={bottom + 6 * Math.cos(ph)} y2={bottom + 6 * Math.cos(ph)} stroke="#a8936a" strokeWidth={1} opacity={0.6} />;
      })}
      {/* its rod */}
      <rect x={x0 - 14} y={PAIR_ROD - 6} width={PAIR_W + 28} height={12} rx={6} fill={`url(#${ID}-rod)`} />
      <circle cx={x0 - 16} cy={PAIR_ROD} r={8} fill="#c89b4a" />
      <circle cx={x0 + PAIR_W + 16} cy={PAIR_ROD} r={8} fill="#c89b4a" />
    </g>
  );
}

/** the agent: a speech bubble with two dots for eyes */
function Agent({ x, y, a, life }: { x: number; y: number; a: number; life: number }) {
  if (a <= 0.001) return null;
  const bob = Math.sin(life * Math.PI * 2 * 22) * 3;
  const blink = (life * 84.6) % 4 < 0.12 ? 0.2 : 1;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${lerp(0.6, 1, a)})`} opacity={clamp(a * 1.4)}>
      <path d="M-86,-58 H86 Q100,-58 100,-44 V40 Q100,54 86,54 H10 L-16,82 L-12,54 H-86 Q-100,54 -100,40 V-44 Q-100,-58 -86,-58 Z" fill="#f4eee2" stroke="#c9bda4" strokeWidth={3} />
      <path d="M-86,-58 H86 Q100,-58 100,-44 V-30 Q0,-44 -100,-30 V-44 Q-100,-58 -86,-58 Z" fill="#ffffff" opacity={0.5} />
      <ellipse cx={-30} cy={-2} rx={11} ry={13 * blink} fill={INK} />
      <ellipse cx={30} cy={-2} rx={11} ry={13 * blink} fill={INK} />
    </g>
  );
}

/** a tag pinned on the sheet */
function Tag({ x, y, text, color, a }: { x: number; y: number; text: string; color: string; a: number }) {
  if (a <= 0.001) return null;
  const w = 26 + text.length * 17;
  return (
    <g opacity={clamp(a * 1.5)} transform={`translate(${x},${y - (1 - a) * 18})`}>
      <rect x={3} y={-21} width={w} height={46} rx={10} fill="#000" opacity={0.35} />
      <rect x={0} y={-24} width={w} height={46} rx={10} fill="#1d1710" stroke={color} strokeWidth={3} />
      <circle cx={0} cy={-1} r={7} fill={color} stroke="#1d1710" strokeWidth={2} />
      <text x={w / 2 + 4} y={9} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={700} fill={color}>
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const roll = s.get(scene.roll);
  const docA = s.get(scene.docA);
  const front = s.get(scene.front);
  const bottom = Math.max(TOP + 4, front + 50);
  const sheet = s.get(scene.sheet);
  const f = sheet > 0.5 ? { ...SHEET, feed: 0 } : fit(bottom, s.get(scene.kMin));
  /** the history folded away under the head, and the bottom of the scroll as it is drawn */
  const feed = f.feed;
  const shown = bottom - feed;
  const drift = 1 + 0.012 * Math.sin(life * Math.PI);
  const cam = { x: f.x, y: f.y, k: f.k * drift };
  const toS = (x: number, y: number): [number, number] => [(x - cam.x) * cam.k + 640, (y - cam.y) * cam.k + 360];

  const card = s.get(scene.card);
  const lanes = s.get(scene.lanes);
  const todo = s.get(scene.todo);
  const chart = s.get(scene.chart);
  const shark = s.get(scene.shark);
  const frozen = s.get(scene.frozen);
  const note = s.get(scene.note);
  const work = s.get(scene.work);
  const notebook = s.get(scene.notebook);
  const dim = s.get(scene.dim);
  const k = cam.k;
  const textA = readable(26, k);
  const stripes = front / 16;

  // screen-space positions
  const [, sTop] = toS(0, ROD_Y - 10);
  const [sRight, sBottom] = toS(PX1, shown + 14);
  const [sLeft] = toS(PX0, 0);
  const [, sList] = toS(0, 200);
  const [, sWork] = toS(0, Math.min(700, (TOP + shown) / 2 + 60));

  const count = s.get(scene.count);
  const tallyA = s.get(scene.tallyA);
  const countA = s.get(scene.countA);
  const plus = s.get(scene.plus);
  const cards = s.get(scene.cards);
  const score = s.get(scene.score);
  const perfect = s.get(scene.perfect);
  const ctx = s.get(scene.ctx);
  const ctxLbl = s.get(scene.ctxLbl);
  const ask = s.get(scene.ask);
  const selfLbl = s.get(scene.selfLbl);

  // the opening
  const bubble = s.get(scene.bubble);
  const screenA = s.get(scene.screen);
  const shrink = s.get(scene.shrink);
  const cursor = s.get(scene.cursor);
  const cur = s.get(scene.cur);
  const press = s.get(scene.press);
  const typed = Math.floor(s.get(scene.typed));
  const cmd = s.get(scene.cmd);
  const rodA = span(shrink, 0.85, 1);
  const contentA = screenA * (1 - span(shrink, 0, 0.3));
  const scr = {
    x0: lerp(SCR.x0, PX0 - 30, shrink),
    x1: lerp(SCR.x1, PX1 + 30, shrink),
    y0: lerp(SCR.y0, toS(0, ROD_Y - 9)[1], shrink),
    y1: lerp(SCR.y1, toS(0, ROD_Y + 9)[1], shrink),
  };

  // the pair
  const pair = s.get(scene.pair);
  const startA = s.get(scene.startA);
  const grow = s.get(scene.grow);
  const buried = s.get(scene.buried);
  const pile = s.get(scene.pile);
  const slide = s.get(scene.slide);
  const tickRow = s.get(scene.tickRow);
  const tick = s.get(scene.tick);
  const pen = s.get(scene.pen);
  const ghost = s.get(scene.ghost);
  const lean = s.get(scene.lean);
  const laterH = lerp(H0, H_LATER, grow) + TILE_H * tickRow + 3 * TILE_H * clamp(lean * 1.6);
  const laterHist = PAIR_TOP + lerp(H0, H_LATER, grow);
  const extra = 3 * TILE_H * clamp(lean * 1.6);
  const search = s.get(scene.search);
  const searchA = s.get(scene.searchA);
  const lensY = lerp(HIST_TOP + 34, HIST_END - 40, search);
  const lensX = LATER_X0 + PAIR_W / 2 + Math.sin(search * Math.PI * 3) * 50;
  const sdx = SLIDE.dx * slide;
  const sdy = SLIDE.dy * slide;

  // where the tick's pen is along the stroke
  const tickPts: [number, number][] = [
    [-6, 0.5],
    [-1.8, 5],
    [6.5, -5.5],
  ];
  const tp = clamp(tick);
  const seg = tp < 0.3 ? tp / 0.3 : (tp - 0.3) / 0.7;
  const [a0, a1] = tp < 0.3 ? [tickPts[0], tickPts[1]] : [tickPts[1], tickPts[2]];
  const TS = 2.6;
  const TICK_X = LATER_X0 + 36;
  const nibX = TICK_X + lerp(a0[0], a1[0], seg) * TS;
  const nibY = TICK_ROW + lerp(a0[1], a1[1], seg) * TS;

  // the last sheet
  const grade = s.get(scene.grade);
  const tags = s.get(scene.tags);
  const ring = s.get(scene.ring);
  const [, bNotes] = toS(0, (BAND_NOTES.y0 + BAND_NOTES.y1) / 2);
  const [, bWork] = toS(0, (BAND_WORK.y0 + BAND_WORK.y1) / 2);
  const [, bGrade] = toS(0, (BAND_GRADE.y0 + BAND_GRADE.y1) / 2);
  const [ringX0, ringY0] = toS(PX0 - 14, ROD_Y - 26);
  const [, ringY1] = toS(PX1, SHEET_CUT + 4);
  const ringX1 = toS(PX1, 0)[0] + 130;
  const ringR = 18;
  const ringLen = 2 * (ringX1 - ringX0 + ringY1 - ringY0);
  const [sheetX1] = toS(PX1, 0);

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-paper`} x1="0" x2="1">
          <stop offset="0" stopColor="#d9c79e" />
          <stop offset="0.08" stopColor={PAPER} />
          <stop offset="0.9" stopColor="#f5ead1" />
          <stop offset="1" stopColor="#cdb98d" />
        </linearGradient>
        <linearGradient id={`${ID}-roll`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff6df" />
          <stop offset="0.45" stopColor={PAPER} />
          <stop offset="1" stopColor="#a8936a" />
        </linearGradient>
        <linearGradient id={`${ID}-rod`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8a5a34" />
          <stop offset="0.4" stopColor="#5e3a20" />
          <stop offset="1" stopColor="#2c190c" />
        </linearGradient>
        <linearGradient id={`${ID}-screen`} x1="0" x2="0.4" y1="0" y2="1">
          <stop offset="0" stopColor="#1c2a33" />
          <stop offset="1" stopColor="#0e161b" />
        </linearGradient>
        {/* the last sheet is cut off softly below its third band */}
        <linearGradient id={`${ID}-cutfade`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        {/* the history fades into the fold under the head */}
        <linearGradient id={`${ID}-foldfade`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id={`${ID}-fold`} maskUnits="userSpaceOnUse" x={0} y={-400} width={1400} height={4400}>
          <rect x={0} y={FOLD + 34} width={1400} height={4000} fill="#fff" />
          <rect x={0} y={FOLD} width={1400} height={34} fill={`url(#${ID}-foldfade)`} />
        </mask>
        <linearGradient id={`${ID}-crease`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#6b5636" stopOpacity={0.55} />
          <stop offset="1" stopColor="#6b5636" stopOpacity={0} />
        </linearGradient>
        <mask id={`${ID}-cut`} maskUnits="userSpaceOnUse" x={0} y={-400} width={1400} height={2400}>
          <rect x={0} y={-400} width={1400} height={SHEET_CUT - 60 + 400} fill="#fff" />
          <rect x={0} y={SHEET_CUT - 60} width={1400} height={60} fill={`url(#${ID}-cutfade)`} />
        </mask>
      </defs>
      <Lamp id={ID} x={640} y={300} r={620} />

      {/* the opening: the computer; it shrinks into the scroll's rod */}
      {screenA > 0.001 && rodA < 1 && (
        <g opacity={screenA * (1 - rodA)}>
          <g opacity={1 - span(shrink, 0, 0.3)}>
            <rect x={690} y={SCR.y1} width={60} height={40} fill="#2b3236" />
            <rect x={620} y={SCR.y1 + 36} width={200} height={12} rx={6} fill="#3a4247" />
          </g>
          <rect x={scr.x0} y={scr.y0} width={scr.x1 - scr.x0} height={scr.y1 - scr.y0} rx={lerp(14, 9, shrink)} fill={mix('#3a4247', '#5e3a20', shrink)} />
          <rect x={scr.x0 + 14 * (1 - shrink)} y={scr.y0 + 14 * (1 - shrink)} width={Math.max(0, scr.x1 - scr.x0 - 28 * (1 - shrink))} height={Math.max(0, scr.y1 - scr.y0 - 28 * (1 - shrink))} rx={6} fill={`url(#${ID}-screen)`} opacity={1 - shrink} />
          <g opacity={contentA}>
            <rect x={SCR.x0 + 14} y={SCR.y0 + 14} width={SCR.x1 - SCR.x0 - 28} height={22} rx={5} fill="#2b3a44" />
            {[0, 1, 2].map((i) => (
              <circle key={i} cx={SCR.x0 + 30 + i * 16} cy={SCR.y0 + 25} r={4.5} fill={['#d77a6a', '#d9b25c', '#7fb88a'][i]} />
            ))}
            {/* a button */}
            <g transform={`translate(0,${press * 3})`}>
              <rect x={BTN.x - 60} y={BTN.y - 20} width={120} height={40} rx={9} fill={mix('#3d7fa6', '#24506b', press)} />
              <text x={BTN.x} y={BTN.y + 8} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={700} fill="#f4fbff">
                OK
              </text>
            </g>
            {press > 0.01 && <circle cx={BTN.x} cy={BTN.y} r={20 + 30 * press} fill="none" stroke="#bfe6ff" strokeWidth={2} opacity={0.6 * press} />}
            {/* a text box */}
            <rect x={BOX.x - 54} y={BOX.y - 20} width={288} height={40} rx={6} fill="#f4eee2" stroke="#9fb2bd" strokeWidth={2} />
            <text x={BOX.x - 40} y={BOX.y + 8} fontFamily={MONO} fontSize={22} fill={INK}>
              {TYPED.slice(0, typed)}
              <tspan opacity={typed > 0 && typed < TYPED.length ? 1 : (life * 84.6) % 1 < 0.5 ? 1 : 0}>|</tspan>
            </text>
            {/* a terminal */}
            <rect x={SCR.x0 + 36} y={232} width={SCR.x1 - SCR.x0 - 72} height={150} rx={6} fill="#070a0c" stroke="#2b3a44" strokeWidth={1.5} />
            <text x={SCR.x0 + 56} y={270} fontFamily={MONO} fontSize={24} fontWeight={700} fill={TEAL}>
              {'>'}
              <tspan fill="#d9efe9">{cmd > 0.05 ? ' ls'.slice(0, 1 + Math.ceil(span(cmd, 0.05, 0.4) * 2)) : ''}</tspan>
              <tspan opacity={cmd < 0.4 ? 1 : 0}>_</tspan>
            </text>
            {[0, 1, 2].map((i) => {
              const u = span(cmd, 0.45 + i * 0.15, 0.6 + i * 0.15);
              return u > 0 ? <rect key={i} x={SCR.x0 + 56} y={292 + i * 26} width={[220, 150, 260][i] * u} height={10} rx={5} fill="#5fa898" opacity={0.85} /> : null;
            })}
          </g>
        </g>
      )}
      <Agent x={BUBBLE.x} y={BUBBLE.y} a={bubble} life={life} />
      <Label x={BUBBLE.x - 120} y={BUBBLE.y + 12} size={34} anchor="end" color={TXT} a={s.get(scene.agentLbl)}>
        agent
      </Label>

      {/* the one long scroll, in document units */}
      {(roll > 0.001 || rodA > 0.001) && docA > 0.001 && (
        <g opacity={docA * (1 - 0.5 * dim)}>
          <Camera {...cam}>
            <g mask={sheet > 0.5 ? `url(#${ID}-cut)` : undefined}>
              <g opacity={roll}>
                {/* paper */}
                <rect x={PX0 + 8} y={TOP + 6} width={PX1 - PX0} height={Math.max(0, shown - TOP)} fill="#000" opacity={0.35} />
                <rect x={PX0} y={TOP} width={PX1 - PX0} height={Math.max(0, shown - TOP)} fill={`url(#${ID}-paper)`} />
                {/* the head: what is left to do, and the job */}
                <Glow x={480} y={190} r={240} color={YELLOW} a={notebook * 1.2} />
                {notebook > 0.01 && <rect x={PX0 + 14} y={102} width={300} height={172} rx={10} fill={YELLOW} opacity={0.36 * notebook} />}
                <g opacity={readable(21, k) * clamp(todo)}>
                  <text x={352} y={134} fontFamily={FONT} fontSize={21} fontWeight={800} letterSpacing={2} fill={INK}>
                    STILL TO DO
                  </text>
                </g>
                {TODO.map((item, i) => {
                  const u = clamp(todo - i);
                  if (u <= 0) return null;
                  const y = 176 + i * 40;
                  return (
                    <g key={item} opacity={u}>
                      <rect x={354} y={y - 18} width={20} height={20} rx={3} fill={PEND} stroke="#8f8676" strokeWidth={1.5} />
                      <g opacity={textA}>
                        <text x={386} y={y} fontFamily={SERIF} fontStyle="italic" fontSize={26} fill={INK}>
                          {item}
                        </text>
                      </g>
                      <path d={`M386,${y - 8} h${150 + i * 10}`} stroke={notebook > 0.01 ? '#b08a1c' : '#8f8676'} strokeWidth={9} strokeLinecap="round" opacity={0.45 * span(1 - textA, 0.75, 1)} />
                    </g>
                  );
                })}
                <g opacity={card} transform={`translate(0,${(1 - card) * 10})`}>
                  <rect x={640} y={102} width={292} height={180} rx={8} fill="#fbf4e2" stroke="#b9a57c" strokeWidth={1.6} />
                  <g opacity={readable(24, k)}>
                    <text x={786} y={136} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={700} fill={INK}>
                      Video stream job
                    </text>
                  </g>
                  {/* three lanes of a stream; the top one goes flat */}
                  {lanes > 0.001 && (
                    <g>
                      {LANES.map((d, i) => (
                        <path key={i} d={d} fill="none" stroke={i === 0 ? '#4d6f82' : '#8a9aa3'} strokeWidth={2.2} strokeLinecap="round" strokeDasharray={300} strokeDashoffset={300 * (1 - span(lanes, i * 0.12, 0.7 + i * 0.12))} />
                      ))}
                      <path d={LANE_FLAT} stroke="#b0573f" strokeWidth={3.2} strokeLinecap="round" opacity={span(lanes, 0.6, 1)} />
                    </g>
                  )}
                  {/* a sketched line chart */}
                  <g opacity={chart > 0 ? 1 : 0}>
                    <path d="M664,272 V198 M664,272 H772" stroke={INK} strokeWidth={2} fill="none" opacity={0.6} />
                    <path d="M670,240 L688,228 L704,234 L720,214 L736,222 L750,256 L766,262" fill="none" stroke="#b0573f" strokeWidth={3} strokeLinejoin="round" strokeDasharray={150} strokeDashoffset={150 * (1 - chart)} />
                  </g>
                  {/* a small window with a shark fin */}
                  <g opacity={shark} transform={`translate(855,234) scale(${0.7 + 0.3 * shark}) translate(-855,-234)`}>
                    <rect x={800} y={196} width={112} height={76} rx={5} fill="#e6dcc6" stroke={INK} strokeWidth={1.8} />
                    <rect x={800} y={196} width={112} height={12} rx={4} fill="#6f8fa0" />
                    <path d="M824,258 Q850,248 846,218 Q864,234 874,258 Z" fill="#4d6f82" />
                    <path d="M808,260 q10,-6 20,0 t20,0 t20,0 t20,0 t20,0" fill="none" stroke="#4d6f82" strokeWidth={2.2} />
                  </g>
                </g>
                {/* the work glows orange */}
                {work > 0.01 && <rect x={338} y={306} width={606} height={Math.max(0, shown - 320)} rx={18} fill={ORANGE} opacity={0.12 * work} />}
                {/* the history; once it no longer fits, its older part folds away under the head */}
                <g mask={feed > 0.5 ? `url(#${ID}-fold)` : undefined}>
                  <g transform={feed > 0.5 ? `translate(0,${-feed})` : undefined}>
                    {MARKS.map((m, i) => {
                      const a = reveal(front, m.y);
                      if (a <= 0 || m.y - feed < FOLD - 40) return null;
                      const w = m.w ?? 1.9;
                      if (m.kind === 'ink') return <path key={i} d={m.d} fill="none" stroke={mix(INK, '#c2621a', work)} strokeWidth={w + 0.7 * work} strokeLinecap="round" opacity={0.7 * a} />;
                      return <Stamp key={i} x={m.x} y={m.y} s={(m.s ?? 1) * (1 + 0.6 * (1 - a))} a={a} tint={work} glow={work} />;
                    })}
                    {/* the window that froze, stamped on "stops responding" */}
                    {frozen > 0.01 && (
                      <g>
                        <circle cx={384} cy={FROZEN_Y} r={30 + 40 * frozen} fill="none" stroke={ROSE} strokeWidth={3} opacity={0.7 * (1 - clamp(frozen))} />
                        <Stamp x={384} y={FROZEN_Y} s={1 + 0.5 * clamp(frozen)} a={clamp(frozen * 2)} glow={0} />
                      </g>
                    )}
                    <g opacity={s.get(scene.frozenLbl) * readable(28, k)}>
                      <text x={432} y={FROZEN_Y + 10} fontFamily={SERIF} fontStyle="italic" fontSize={30} fill="#9a2f44">
                        dialog frozen
                      </text>
                    </g>
                    {note > 0 && <path d={`M432,${FROZEN_Y + 18} h${200 * note}`} stroke="#9a2f44" strokeWidth={1.5} opacity={0.5} />}
                  </g>
                </g>
                {/* the fold: the paper bends away under the head, its folded edge thickening as the history grows */}
                {feed > 0.5 && (
                  <g opacity={span(feed, 0, 30)}>
                    <rect x={PX0} y={FOLD} width={PX1 - PX0} height={30} fill={`url(#${ID}-crease)`} />
                    {Array.from({ length: Math.min(7, 1 + Math.floor(feed / 90)) }, (_, j) => (
                      <line key={j} x1={PX0 - 4 - j} x2={PX1 + 4 + j} y1={FOLD - 1 - j * 3.4} y2={FOLD - 1 - j * 3.4} stroke={j % 2 ? '#b8a477' : '#efe2c2'} strokeWidth={2.6} strokeLinecap="round" />
                    ))}
                  </g>
                )}
                {/* the agent's own ticks, on the sheet's last band */}
                {grade > 0.001 &&
                  GRADE_TICKS.map((y, i) => {
                    const u = stag(grade, i, GRADE_TICKS.length, 0.4);
                    return u > 0 ? (
                      <g key={y} transform={`translate(880,${y + 2}) scale(2.6)`}>
                        <path d={CHECK} fill="none" stroke="#c99a12" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={20} strokeDashoffset={20 * (1 - u)} />
                      </g>
                    ) : null;
                  })}
                {/* the roll of paper at the bottom */}
                {sheet < 0.5 && (
                  <g>
                    <rect x={PX0 - 10} y={shown - 14} width={PX1 - PX0 + 20} height={30} rx={15} fill={`url(#${ID}-roll)`} />
                    {ROLL_STRIPES.map((i) => {
                      const ph = stripes + (i * Math.PI) / 2;
                      const c = Math.cos(ph);
                      if (Math.sin(ph) < 0) return null;
                      return <line key={i} x1={PX0 - 4} x2={PX1 + 4} y1={shown + 1 + 13 * c} y2={shown + 1 + 13 * c} stroke="#a8936a" strokeWidth={1.2} opacity={0.6} />;
                    })}
                  </g>
                )}
              </g>
            </g>
            {/* the rod: what the screen became */}
            <g opacity={rodA}>
              <rect x={PX0 - 30} y={ROD_Y - 9} width={PX1 - PX0 + 60} height={18} rx={9} fill={`url(#${ID}-rod)`} />
              <circle cx={PX0 - 34} cy={ROD_Y} r={13} fill="#c89b4a" />
              <circle cx={PX1 + 34} cy={ROD_Y} r={13} fill="#c89b4a" />
            </g>
          </Camera>
        </g>
      )}

      {/* a cursor on the screen */}
      {cursor > 0.01 && (
        <g transform={`translate(${cur.x + 8},${cur.y + 6})`} opacity={cursor * contentA}>
          <path d="M0,0 L0,30 L8,23 L14,36 L19,34 L13,21 L23,21 Z" fill="#f8f4ea" stroke="#1a140c" strokeWidth={1.6} strokeLinejoin="round" />
        </g>
      )}

      {/* the steps, counted in tallies, then 400+ */}
      {tallyA > 0.01 && (
        <g opacity={tallyA} stroke={ROSE} strokeWidth={2.6} strokeLinecap="round" fill="none">
          {TALLY.map((d, i) => (count > i ? <path key={i} d={d} opacity={clamp(count - i)} /> : null))}
        </g>
      )}
      <g opacity={countA} transform={`translate(1070,300) scale(${lerp(0.7, 1, countA)})`}>
        <text textAnchor="middle" fontFamily={FONT} fontSize={124} fontWeight={800} fill={ROSE}>
          400<tspan opacity={plus}>+</tspan>
        </text>
        <Label x={0} y={66} size={34} color={DIM}>
          steps
        </Label>
      </g>

      {/* the evidence it never collected */}
      <EvidenceCard x={190} y={190} kind="chart" ink={0} a={cards} label="chart" s={0.95} />
      <EvidenceCard x={190} y={400} kind="packets" ink={0} a={cards} label="packets" s={0.95} />

      {/* alone, 0.59 out of 1: the slip and its whole bar, together */}
      {score > 0.001 && (
        <g opacity={clamp(score)} transform={`translate(0,${(1 - score) * 14})`}>
          <Label x={1060} y={150} size={36} color={DIM}>
            alone
          </Label>
          <text x={1060} y={270} textAnchor="middle" fontFamily={FONT} fontSize={116} fontWeight={800} fill={TXT}>
            0.59
          </text>
          <line x1={920} y1={336} x2={1200} y2={336} stroke={DIM} strokeWidth={4} strokeLinecap="round" />
          <line x1={920} y1={326} x2={920} y2={346} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <line x1={1200} y1={326} x2={1200} y2={346} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <line x1={920} y1={336} x2={920 + 280 * 0.59} y2={336} stroke={ROSE} strokeWidth={10} strokeLinecap="round" />
          <circle cx={920 + 280 * 0.59} cy={336} r={11} fill={ROSE} stroke="#2a1a10" strokeWidth={2} />
          <Label x={920} y={382} size={26} color={DIM}>
            0
          </Label>
          <Label x={1210} y={382} size={26} color={DIM} anchor="end" a={perfect}>
            1 · perfect
          </Label>
        </g>
      )}

      {/* the context: a bracket down the whole length, from the line's first second; named on its word */}
      {ctx > 0.01 && (
        <g opacity={Math.min(1, ctx * 1.5)}>
          <path d={`M${sRight + 16},${sTop} h14 V${sBottom} h-14`} fill="none" stroke={TXT} strokeWidth={3} strokeDasharray={1400} strokeDashoffset={1400 * (1 - clamp(ctx))} opacity={0.85} />
        </g>
      )}
      <Label x={sRight + 46} y={(sTop + sBottom) / 2 + 12} size={36} anchor="start" a={ctxLbl}>
        context
      </Label>
      <Label x={sLeft - 24} y={sWork + 10} size={30} anchor="end" color={ORANGE} a={work}>
        the steps it takes
      </Label>
      <Label x={sLeft - 24} y={sList + 10} size={30} anchor="end" color={YELLOW} a={notebook}>
        the notes: what is left
      </Label>

      {/* the pair: 'start' and 'later', at one scale */}
      {pair > 0.001 && (
        <g opacity={pair}>
          <g opacity={startA}>
            <PairScroll id={`${ID}-start`} x0={START_X0} height={H0} hist={PAIR_TOP + H0} listA={1} stripes={0} />
            <Label x={START_X0 + PAIR_W / 2} y={PAIR_TOP + H0 + 56} size={32}>
              start
            </Label>
            <Label x={START_X0 - 24} y={PAIR_TOP + 24} size={28} anchor="end" color={YELLOW} a={s.get(scene.todoLbl)}>
              still to do
            </Label>
          </g>
          <g transform={`translate(${sdx},${sdy})`}>
            <PairScroll id={`${ID}-later`} x0={LATER_X0} height={laterH} hist={laterHist} extra={extra} listA={1 - 0.85 * buried} stripes={laterH / 6} />
            {/* stamps pile over its list */}
            {PILE.map((p, i) => {
              const u = stag(pile, i, PILE.length, 0.35);
              if (u <= 0) return null;
              return (
                <g key={i} transform={`rotate(${p.r} ${p.x} ${p.y})`}>
                  <Stamp x={p.x} y={p.y} s={0.42 + 0.4 * (1 - u)} a={u} />
                </g>
              );
            })}
            <Label x={LATER_X0 + PAIR_W + 30} y={PAIR_TOP + 26} size={32} anchor="start" a={1 - slide}>
              later
            </Label>
            {/* the row it ticks itself, and the false 'done' */}
            {ghost > 0.01 && (
              <rect x={LATER_X0 + 8} y={TICK_ROW - 13} width={96} height={26} rx={5} fill={ROSE} fillOpacity={0.14 * ghost} stroke={ROSE} strokeWidth={2.5} strokeDasharray="7 5" opacity={ghost} />
            )}
            {tick > 0.01 && (
              <g transform={`translate(${TICK_X},${TICK_ROW}) scale(${TS})`}>
                <path d={CHECK} fill="none" stroke={YELLOW} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={20} strokeDashoffset={20 * (1 - tick)} />
              </g>
            )}
            {LATER_ROWS.map((y, i) => {
              const u = stag(lean, i, LATER_ROWS.length, 0.5);
              if (u <= 0) return null;
              const d = `M${LATER_X0 + 8},${y} C${LATER_X0 - 26 - i * 8},${y} ${LATER_X0 - 26 - i * 8},${TICK_ROW} ${LATER_X0 + 6},${TICK_ROW}`;
              return <path key={y} d={d} fill="none" stroke={ROSE} strokeWidth={2.6} strokeDasharray={160} strokeDashoffset={160 * (1 - u)} opacity={0.95} />;
            })}
            <Pen id={`${ID}-pen`} x={nibX} y={nibY} angle={28} s={0.5} color={ORANGE} opacity={pen} />
            <Label x={LATER_X0 - 60} y={TICK_ROW - 12} size={32} anchor="end" color={YELLOW} a={selfLbl}>
              self-graded
            </Label>
            <Label x={LATER_X0 - 60} y={TICK_ROW + 30} size={30} anchor="end" color={ROSE} a={ghost * selfLbl}>
              false &lsquo;done&rsquo;
            </Label>
          </g>
          {/* which part of 'later' is which: the list at its head is the notebook, the stamps under it the workbench */}
          {(() => {
            const h = s.get(scene.halves);
            // the workbench label waits for the stamps it names: it comes as 'later' unrolls past it
            const wy = HIST_TOP + (H_LATER - 32) / 2 + 10;
            const wA = h * span(grow, 0.45, 0.8);
            return (
              <g>
                <Label x={LATER_X0 - 40} y={PAIR_TOP + 26} size={26} anchor="end" color={YELLOW} a={h}>
                  notebook
                </Label>
                <Label x={LATER_X0 - 40} y={wy} size={26} anchor="end" color={ORANGE} a={wA}>
                  workbench
                </Label>
                <g opacity={h} strokeWidth={2.5} strokeLinecap="round">
                  <path d={`M${LATER_X0 - 32},${PAIR_TOP + 17} H${LATER_X0 + 8}`} stroke={YELLOW} />
                  <circle cx={LATER_X0 + 8} cy={PAIR_TOP + 17} r={4} fill={YELLOW} />
                </g>
                <g opacity={wA} strokeWidth={2.5} strokeLinecap="round">
                  <path d={`M${LATER_X0 - 32},${wy - 9} H${LATER_X0 + 8}`} stroke={ORANGE} />
                  <circle cx={LATER_X0 + 8} cy={wy - 9} r={4} fill={ORANGE} />
                </g>
              </g>
            );
          })()}
          {/* a lens hunts down 'later' for the yellow list, and finds only stamps */}
          {searchA > 0.001 && (
            <Lens id={`${ID}-search`} x={lensX} y={lensY} r={44} grey={0.7} opacity={searchA}>
              <g transform={`translate(${lensX},${lensY}) scale(1.9) translate(${-lensX},${-lensY})`}>
                <rect x={LATER_X0 + 10} y={HIST_TOP} width={HIST_W} height={HIST_END - HIST_TOP} fill={`url(#${ID}-later-st)`} />
              </g>
            </Lens>
          )}
        </g>
      )}

      {/* the last sheet: three tags, one ring round them */}
      {sheet > 0.5 && (
        <g opacity={1 - 0.5 * dim}>
          {ring > 0.001 && (
            <path
              d={`M${ringX0 + ringR},${ringY0} H${ringX1 - ringR} Q${ringX1},${ringY0} ${ringX1},${ringY0 + ringR} V${ringY1 - ringR} Q${ringX1},${ringY1} ${ringX1 - ringR},${ringY1} H${ringX0 + ringR} Q${ringX0},${ringY1} ${ringX0},${ringY1 - ringR} V${ringY0 + ringR} Q${ringX0},${ringY0} ${ringX0 + ringR},${ringY0} Z`}
              fill="none"
              stroke={TXT}
              strokeWidth={3.5}
              strokeDasharray={ringLen}
              strokeDashoffset={ringLen * (1 - clamp(ring))}
              opacity={0.9}
            />
          )}
          <Tag x={sheetX1 - 36} y={bWork} text="work" color={ORANGE} a={clamp(tags)} />
          <Tag x={sheetX1 - 36} y={bNotes} text="notes" color={YELLOW} a={clamp(tags - 1)} />
          <Tag x={sheetX1 - 36} y={bGrade} text="grading" color="#f4eee2" a={clamp(tags - 2)} />
        </g>
      )}

      {/* the question */}
      {ask > 0.01 && (
        <g opacity={ask}>
          <rect x={0} y={190} width={1280} height={116} fill="#0b0805" opacity={0.7} />
          <g transform={`translate(640,${277 + (1 - ask) * 16})`}>
            <text textAnchor="middle" fontFamily={FONT} fontSize={84} fontWeight={800} fill={TXT}>
              Who says it&rsquo;s <tspan fill={mix('#f4eee2', YELLOW, ask)}>done</tspan>?
            </text>
          </g>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
