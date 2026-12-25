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
/** the bottom of the scroll as line 5 begins, and after it has doubled */
const CTX_FRONT = 922;
const DOUBLED = 1760;
/** rows written while the history keeps growing, a stamp and two lines of ink each: on line 5 one lands at the foot
 *  about every half second up to "context" (a third longer by then), then more slowly to the line's end; line 6 adds
 *  the last few */
const ROW_P = 60;
const MORE_ROWS = Array.from({ length: 13 }, (_, i) => 964 + i * ROW_P);
/** the front that shows row i in full */
const rowFront = (i: number) => MORE_ROWS[i] + 18;
const L5_FAST = 5;
const L5_ROWS = 10;
/** where the scroll ended when line 5 finished: the mark line 6 leaves as it grows on */
const OLD_BOTTOM = rowFront(L5_ROWS - 1) + 50;
const TICK_Y = 1790;
const LATER_ROWS = [1834, 1870, 1906];

type Mark = { kind: 'ink' | 'stamp'; x: number; y: number; d?: string };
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
// (the rows below once drew on the shared random stream; it is advanced the same amount so what follows is unchanged)
for (let i = 0; i < 46; i++) rand();
const rand2 = mulberry32(29);
for (const y of MORE_ROWS) {
  MARKS.push({ kind: 'stamp', x: 384, y });
  MARKS.push({ kind: 'ink', x: 430, y: y - 9, d: scribble(430, y - 9, 120 + rand2() * 220, Math.floor(rand2() * 1e6), 3) });
  MARKS.push({ kind: 'ink', x: 430, y: y + 13, d: scribble(430, y + 13, 80 + rand2() * 180, Math.floor(rand2() * 1e6), 3) });
}
for (const y of LATER_ROWS) {
  MARKS.push({ kind: 'stamp', x: 384, y });
  ink(430, y + 2, 120 + rand() * 200);
}
/** stamps that pile over the to-do list */
const PILE = Array.from({ length: 10 }, (_, i) => ({
  x: 370 + ((i * 97) % 250) + rand() * 20,
  y: 120 + ((i * 61) % 150) + rand() * 14,
  r: (rand() - 0.5) * 30,
}));
const TODO = ['find the drop', 'browser charts', 'packet capture'];
const ROLL_STRIPES = [0, 1, 2, 3];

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

/** the camera that keeps the whole scroll in frame */
function fit(bottom: number) {
  const k = Math.min(1, 510 / (bottom + 40 - 52));
  return { x: 640, y: 52 + 310 / k, k };
}
const CLOSE = { x: 530, y: TICK_Y + 40, k: 1.05 };
/** close on the head of the scroll, where the list is buried */
const HEAD = { x: 520, y: 230, k: 1.2 };
/** the top tenth of the stage, where the close-up's paper fades out */
const TOP_FADE = 80;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const roll = tl.channel('roll', 0);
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
  /** the length the camera keeps in frame while line 5's rows land; it leads them a little so the camera eases back
   *  smoothly instead of stepping */
  const view = tl.channel('view', 0);
  const card = tl.channel('card', 0);
  const lanes = tl.channel('lanes', 0);
  const todo = tl.channel('todo', 0);
  const chart = tl.channel('chart', 0);
  const shark = tl.channel('shark', 0);
  const frozen = tl.channel('frozen', 0);
  const note = tl.channel('note', 0);
  const count = tl.channel('count', 0);
  const tallyA = tl.channel('tallyA', 0);
  const countA = tl.channel('countA', 0);
  const plus = tl.channel('plus', 0);
  const cards = tl.channel('cards', 0);
  const score = tl.channel('score', 0);
  const scale = tl.channel('scale', 0);
  const ctx = tl.channel('ctx', 0);
  const work = tl.channel('work', 0);
  const workLine = tl.channel('workLine', 0);
  const notebook = tl.channel('notebook', 0);
  const noteLine = tl.channel('noteLine', 0);
  const grow = tl.channel('grow', 0);
  const shrinkList = tl.channel('shrinkList', 0);
  const search = tl.channel('search', 0);
  const searchA = tl.channel('searchA', 0);
  const pile = tl.channel('pile', 0);
  const buried = tl.channel('buried', 0);
  const todoLbl = tl.channel('todoLbl', 0);
  const close = tl.channel('close', 0);
  const head = tl.channel('head', 0);
  const pen = tl.channel('pen', 0);
  const tick = tl.channel('tick', 0);
  const selfLbl = tl.channel('selfLbl', 0);
  const ghost = tl.channel('ghost', 0);
  const lean = tl.channel('lean', 0);
  const lit = tl.channel('lit', 0);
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
  tl.tween(front, CTX_FRONT, { at: c1 + 0.3, dur: voice.on(5, 'read') - 0.1 - (c1 + 0.3), ease: ease.linear });

  // 4 — the rest of the evidence stays blank; alone, 0.59 out of 1
  tl.tween(countA, 0, { at: voice.at(4) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(cards, 1, { at: voice.on(4, 'never') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(score, 1, { at: voice.on(4, '0.59') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(scale, 1, { at: voice.on(4, 'scale'), dur: 0.9, ease: ease.draw });

  // 5 — the whole length is the context; an orange line round the work, a yellow line round the list, on one paper
  tl.tween(cards, 0, { at: voice.at(5) - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(score, 0, { at: voice.at(5) - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(scale, 0, { at: voice.at(5) - 0.4, dur: 0.6, ease: ease.enter });
  // from "read and done" a row lands at the foot every half second, a third longer by "context"; then on, slower, to
  // the line's end; the camera eases back to keep it all in
  const r0 = voice.on(5, 'read') - 0.05;
  const rSlow = voice.on(5, 'context') + 0.6;
  const rPer = (voice.end(5) - 1.0 - rSlow) / (L5_ROWS - L5_FAST - 1);
  const rowAt = (i: number) => (i < L5_FAST ? r0 + i * 0.5 : rSlow + (i - L5_FAST) * rPer);
  for (let i = 0; i < L5_ROWS; i++) tl.tween(front, rowFront(i), { at: rowAt(i), dur: 0.25, ease: ease.move });
  tl.set(view, CTX_FRONT + 50, r0 - 0.4);
  tl.tween(view, rowFront(L5_FAST - 1) + 50, { at: r0 - 0.4, dur: rowAt(L5_FAST - 1) + 0.25 - (r0 - 0.4), ease: ease.linear });
  tl.tween(view, OLD_BOTTOM, { at: rowAt(L5_FAST - 1) + 0.35, dur: rowAt(L5_ROWS - 2) + 0.25 - (rowAt(L5_FAST - 1) + 0.35), ease: ease.linear });
  tl.tween(ctx, 1, { at: voice.on(5, 'context') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(work, 1, { at: voice.on(5, 'workbench'), dur: 0.5, ease: ease.enter });
  tl.tween(workLine, 1, { at: voice.on(5, 'workbench'), dur: 0.9, ease: ease.draw });
  tl.tween(notebook, 1, { at: voice.on(5, 'notebook'), dur: 0.5, ease: ease.enter });
  tl.tween(noteLine, 1, { at: voice.on(5, 'notebook'), dur: 0.8, ease: ease.draw });

  // 6 — it doubles and the list shrinks; a lens looks for the list and misses it; the stamps bury it
  const g0 = voice.on(6, 'longer') - 0.1;
  tl.tween(work, 0, { at: g0, dur: 0.6, ease: ease.enter });
  tl.tween(workLine, 0, { at: g0, dur: 0.6, ease: ease.enter });
  tl.tween(grow, 1, { at: g0, dur: 0.4, ease: ease.enter });
  tl.tween(front, DOUBLED, { at: g0, dur: 1.5, ease: ease.move });
  tl.tween(front, DOUBLED + 12, { at: g0 + 1.5, dur: voice.at(7) - g0 - 1.5, ease: ease.linear });
  tl.tween(shrinkList, 1, { at: g0 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(searchA, 1, { at: voice.on(6, 'harder') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(search, 1, { at: voice.on(6, 'harder'), dur: voice.on(6, 'undone') - voice.on(6, 'harder') + 0.4, ease: ease.linear });
  tl.tween(ctx, 0, { at: voice.on(6, 'harder'), dur: 0.5, ease: ease.enter });
  tl.tween(grow, 0, { at: voice.on(6, 'harder'), dur: 0.5, ease: ease.enter });
  tl.tween(todoLbl, 1, { at: voice.on(6, 'find'), dur: 0.5, ease: ease.enter });
  tl.tween(searchA, 0, { at: voice.on(6, 'undone') + 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(notebook, 0, { at: voice.on(6, 'notebook') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(noteLine, 0, { at: voice.on(6, 'buried') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(head, 1, { at: voice.on(6, 'notebook') - 0.4, dur: 1.1, ease: ease.move });
  tl.tween(pile, 1, { at: voice.on(6, 'buried') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(buried, 1, { at: voice.on(6, 'buried'), dur: 0.8, ease: ease.enter });

  // 7 — close in on the end of the scroll; the agent's own pen ticks a step done
  tl.tween(todoLbl, 0, { at: voice.at(7) - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(close, 1, { at: voice.at(7) - 0.2, dur: 1.6, ease: ease.move });
  tl.tween(head, 0, { at: voice.at(7) + 1.4, dur: 0.1, ease: ease.linear });
  tl.tween(front, TICK_Y + 14, { at: voice.at(7) + 0.4, dur: 1.4, ease: ease.move });
  tl.tween(pen, 1, { at: voice.on(7, 'agent'), dur: 0.6, ease: ease.enter });
  tl.tween(tick, 1, { at: voice.on(7, 'decides'), dur: 0.8, ease: ease.draw });
  tl.tween(selfLbl, 1, { at: voice.on(7, 'itself'), dur: 0.5, ease: ease.enter });

  // 8 — the tick sits on nothing; later steps lean on it
  tl.tween(pen, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(8, 'mistake') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(front, LATER_ROWS[2] + 24, { at: voice.on(8, 'later') - 0.1, dur: 1.8, ease: ease.move });
  tl.tween(lean, 1, { at: voice.on(8, 'later') + 0.2, dur: 1.8, ease: ease.draw });

  // 9 — out to the whole scroll, lit as one band; the question
  tl.tween(selfLbl, 0, { at: voice.at(9) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(close, 0, { at: voice.at(9) - 0.3, dur: 1.6, ease: ease.move });
  tl.tween(lit, 1, { at: voice.on(9, 'all'), dur: 0.8, ease: ease.enter });
  tl.tween(lit, 0, { at: voice.on(9, 'question') - 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(dim, 1, { at: voice.on(9, 'question') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(9, 'question'), dur: 0.9, ease: ease.enter });

  return {
    tl, life, roll, bubble, agentLbl, screen, cursor, cur, press, typed, cmd, shrink, front, view, card, lanes, todo, chart, shark,
    frozen, note, count, tallyA, countA, plus, cards, score, scale, ctx, work, workLine, notebook, noteLine, grow, shrinkList,
    search, searchA, pile, buried, todoLbl, close, head, pen, tick, selfLbl, ghost, lean, lit, dim, ask,
  };
}
const scene = buildScene();

const reveal = (front: number, y: number) => clamp((front - y + 20) / 30);

/** a rounded rectangle outline as a path, starting at its top-left corner, for drawing on */
const outline = (x0: number, y0: number, x1: number, y1: number, r: number) =>
  `M${x0 + r},${y0} H${x1 - r} Q${x1},${y0} ${x1},${y0 + r} V${y1 - r} Q${x1},${y1} ${x1 - r},${y1} H${x0 + r} Q${x0},${y1} ${x0},${y1 - r} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} Z`;
/** the orange line round the work runs to the scroll's foot, wherever that is */
const workBottom = (front: number) => front + 14;
const NOTE_OUTLINE = outline(332, 98, 642, 300, 16);
const NOTE_LEN = 2 * (310 + 202);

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

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const roll = s.get(scene.roll);
  const front = s.get(scene.front);
  const bottom = Math.max(TOP + 4, front + 50);
  const f = fit(Math.max(bottom, s.get(scene.view)));
  const close = s.get(scene.close);
  const head = s.get(scene.head);
  const drift = 1 + 0.012 * Math.sin(life * Math.PI);
  const c0 = { x: lerp(f.x, HEAD.x, head), y: lerp(f.y, HEAD.y, head), k: lerp(f.k, HEAD.k, head) };
  const cam = { x: lerp(c0.x, CLOSE.x, close), y: lerp(c0.y, CLOSE.y, close), k: lerp(c0.k, CLOSE.k, close) * drift };
  const toS = (x: number, y: number): [number, number] => [(x - cam.x) * cam.k + 640, (y - cam.y) * cam.k + 360];

  const card = s.get(scene.card);
  const lanes = s.get(scene.lanes);
  const todo = s.get(scene.todo);
  const chart = s.get(scene.chart);
  const shark = s.get(scene.shark);
  const frozen = s.get(scene.frozen);
  const note = s.get(scene.note);
  const work = s.get(scene.work);
  const workLine = s.get(scene.workLine);
  const notebook = s.get(scene.notebook);
  const noteLine = s.get(scene.noteLine);
  const shrinkList = s.get(scene.shrinkList);
  const pile = s.get(scene.pile);
  const buried = s.get(scene.buried);
  const tick = s.get(scene.tick);
  const pen = s.get(scene.pen);
  const ghost = s.get(scene.ghost);
  const lean = s.get(scene.lean);
  const lit = s.get(scene.lit);
  const dim = s.get(scene.dim);
  const k = cam.k;
  const listS = lerp(1, 0.1, shrinkList);
  const textA = readable(26, k * listS);
  const listA = textA * (1 - buried);

  // where the tick's pen is along the stroke
  const tickPts: [number, number][] = [
    [-6, 0.5],
    [-1.8, 5],
    [6.5, -5.5],
  ];
  const tp = clamp(tick);
  const seg = tp < 0.3 ? tp / 0.3 : (tp - 0.3) / 0.7;
  const [a0, a1] = tp < 0.3 ? [tickPts[0], tickPts[1]] : [tickPts[1], tickPts[2]];
  const TS = 4.2;
  const nibX = 412 + lerp(a0[0], a1[0], seg) * TS;
  const nibY = TICK_Y + lerp(a0[1], a1[1], seg) * TS;

  const stripes = front / 16;
  const workLen = 2 * (606 + workBottom(front) - 250);

  // screen-space positions
  const [, sTop] = toS(0, TOP);
  const [sRight, sBottom] = toS(PX1, bottom);
  const [, sOld] = toS(0, OLD_BOTTOM);
  const [sLeft] = toS(PX0, 0);
  const [, sTick] = toS(0, TICK_Y);
  const [listX, listY] = toS(PX0, 190);
  const [tinyX, tinyY] = toS(352 + 20 * listS, 110 + 15 * listS);

  const count = s.get(scene.count);
  const tallyA = s.get(scene.tallyA);
  const countA = s.get(scene.countA);
  const plus = s.get(scene.plus);
  const cards = s.get(scene.cards);
  const score = s.get(scene.score);
  const scale = s.get(scene.scale);
  const ctx = s.get(scene.ctx);
  const grow = s.get(scene.grow);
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

  // the lens looking for the list
  const search = s.get(scene.search);
  const searchA = s.get(scene.searchA);
  const lensY = lerp(sTop + 40, sBottom - 40, search);
  const lensX = sLeft + 70 + Math.sin(search * Math.PI * 3) * 26;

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

      {/* close in, the scroll's top ends in a soft paper fade under a dark margin, not at the stage's edge */}
      <defs>
        <linearGradient id={`${ID}-topfade`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={1} />
          <stop offset="0.3" stopColor="#000" stopOpacity={1} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <mask id={`${ID}-top`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={1680} height={1120}>
          <rect x={-200} y={-200} width={1680} height={1120} fill="#fff" />
          <rect x={-200} y={-200} width={1680} height={200} fill="#000" opacity={close} />
          <rect x={-200} y={0} width={1680} height={TOP_FADE} fill={`url(#${ID}-topfade)`} opacity={close} />
        </mask>
      </defs>
      <g mask={close > 0.001 ? `url(#${ID}-top)` : undefined}>
      <Camera {...cam}>
        <g opacity={1 - 0.62 * dim}>
          {/* the whole scroll lit as one band */}
          {lit > 0.01 &&
            [60, 40, 22].map((pad) => (
              <rect key={pad} x={PX0 - pad} y={TOP - pad} width={PX1 - PX0 + 2 * pad} height={bottom - TOP + 2 * pad} rx={pad} fill={YELLOW} opacity={0.09 * lit} />
            ))}
          <g opacity={roll}>
            {/* paper */}
            <rect x={PX0 + 8} y={TOP + 6} width={PX1 - PX0} height={Math.max(0, bottom - TOP)} fill="#000" opacity={0.35} />
            <rect x={PX0} y={TOP} width={PX1 - PX0} height={Math.max(0, bottom - TOP)} fill={`url(#${ID}-paper)`} />
            {/* the head: what to do (it shrinks as the history doubles), and the job */}
            <g transform={`translate(332,98) scale(${listS}) translate(-332,-98)`}>
              <Glow x={480} y={190} r={240} color={YELLOW} a={notebook * 1.2} />
              {notebook > 0.01 && <rect x={PX0 + 14} y={102} width={300} height={172} rx={10} fill={YELLOW} opacity={0.32 * notebook} />}
              <g opacity={readable(21, k * listS) * (1 - buried) * clamp(todo)}>
                <text x={352} y={134} fontFamily={FONT} fontSize={21} fontWeight={800} letterSpacing={2} fill={INK}>
                  STILL TO DO
                </text>
              </g>
              {TODO.map((item, i) => {
                const u = clamp(todo - i);
                if (u <= 0) return null;
                const y = 176 + i * 40;
                return (
                  <g key={item} opacity={u * (1 - 0.7 * buried)}>
                    <rect x={354} y={y - 18} width={20} height={20} rx={3} fill={PEND} stroke="#8f8676" strokeWidth={1.5} />
                    <g opacity={listA}>
                      <text x={386} y={y} fontFamily={SERIF} fontStyle="italic" fontSize={26} fill={INK}>
                        {item}
                      </text>
                    </g>
                    <path d={`M386,${y - 8} h${150 + i * 10}`} stroke={notebook > 0.01 ? '#b08a1c' : '#8f8676'} strokeWidth={9} strokeLinecap="round" opacity={0.45 * span(1 - textA, 0.75, 1)} />
                  </g>
                );
              })}
              {noteLine > 0.001 && (
                <path d={NOTE_OUTLINE} fill="none" stroke={YELLOW} strokeWidth={6 / Math.max(listS, 0.3)} strokeDasharray={NOTE_LEN} strokeDashoffset={NOTE_LEN * (1 - clamp(noteLine))} strokeLinecap="round" opacity={Math.min(1, noteLine * 2)} />
              )}
            </g>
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
            {/* the work: an orange line round it */}
            {work > 0.01 && <rect x={338} y={250} width={606} height={workBottom(front) - 250} rx={18} fill={ORANGE} opacity={0.07 * work} />}
            {workLine > 0.001 && (
              <path d={outline(338, 250, 944, workBottom(front), 18)} fill="none" stroke={ORANGE} strokeWidth={6} strokeDasharray={workLen} strokeDashoffset={workLen * (1 - clamp(workLine))} strokeLinecap="round" opacity={Math.min(1, workLine * 2)} />
            )}
            {/* the history */}
            {MARKS.map((m, i) => {
              const a = reveal(front, m.y);
              if (a <= 0) return null;
              if (m.kind === 'ink') return <path key={i} d={m.d} fill="none" stroke={INK} strokeWidth={1.9} strokeLinecap="round" opacity={0.7 * a} />;
              const tint = m.y >= 400 ? work : 0;
              return <Stamp key={i} x={m.x} y={m.y} s={1 + 0.6 * (1 - a)} a={a} tint={tint} glow={tint} />;
            })}
            {/* the window that froze, stamped on "stops responding" */}
            {frozen > 0.01 && (
              <g>
                <circle cx={384} cy={FROZEN_Y} r={30 + 40 * frozen} fill="none" stroke={ROSE} strokeWidth={3} opacity={0.7 * (1 - clamp(frozen))} />
                <Stamp x={384} y={FROZEN_Y} s={1 + 0.5 * clamp(frozen)} a={clamp(frozen * 2)} glow={0} />
              </g>
            )}
            <g opacity={note * readable(28, k)}>
              <text x={432} y={FROZEN_Y + 10} fontFamily={SERIF} fontStyle="italic" fontSize={30} fill="#9a2f44">
                dialog frozen
              </text>
            </g>
            {note > 0 && <path d={`M432,${FROZEN_Y + 18} h${200 * note}`} stroke="#9a2f44" strokeWidth={1.5} opacity={0.5} />}
            {/* where the scroll ended a moment ago */}
            {grow > 0.01 && <line x1={PX0} y1={OLD_BOTTOM} x2={PX1} y2={OLD_BOTTOM} stroke="#8f7a52" strokeWidth={3 / k} strokeDasharray={`${12 / k} ${9 / k}`} opacity={0.8 * grow} />}
            {/* stamps piling over the list */}
            {PILE.map((p, i) => {
              const u = stag(pile, i, PILE.length, 0.35);
              if (u <= 0) return null;
              return (
                <g key={i} transform={`rotate(${p.r} ${p.x} ${p.y})`}>
                  <Stamp x={p.x} y={p.y} s={1.5 + 0.8 * (1 - u)} a={u} />
                </g>
              );
            })}
            {/* the self-graded tick, on a blank spot */}
            {ghost > 0.01 && (
              <rect x={350} y={TICK_Y - 24} width={120} height={48} rx={6} fill={ROSE} fillOpacity={0.12 * ghost} stroke={ROSE} strokeWidth={2.5} strokeDasharray="8 6" opacity={ghost} />
            )}
            {tick > 0.01 && (
              <g transform={`translate(412,${TICK_Y}) scale(${TS})`}>
                <path d={CHECK} fill="none" stroke={YELLOW} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={20} strokeDashoffset={20 * (1 - tick)} />
              </g>
            )}
            {LATER_ROWS.map((y, i) => {
              const u = stag(lean, i, LATER_ROWS.length, 0.5);
              if (u <= 0) return null;
              const d = `M350,${y} C${300 - i * 10},${y - 20} ${300 - i * 10},${TICK_Y + 20} 348,${TICK_Y + 8}`;
              return <path key={y} d={d} fill="none" stroke={ROSE} strokeWidth={2.4} strokeDasharray={240} strokeDashoffset={240 * (1 - u)} opacity={0.9} />;
            })}
            <Pen id={`${ID}-pen`} x={nibX} y={nibY} angle={28} s={0.75} color={ORANGE} opacity={pen} />
            {/* the roll of paper at the bottom */}
            <rect x={PX0 - 10} y={bottom - 14} width={PX1 - PX0 + 20} height={30} rx={15} fill={`url(#${ID}-roll)`} />
            {ROLL_STRIPES.map((i) => {
              const ph = stripes + (i * Math.PI) / 2;
              const c = Math.cos(ph);
              if (Math.sin(ph) < 0) return null;
              return <line key={i} x1={PX0 - 4} x2={PX1 + 4} y1={bottom + 1 + 13 * c} y2={bottom + 1 + 13 * c} stroke="#a8936a" strokeWidth={1.2} opacity={0.6} />;
            })}
            {lit > 0.01 && <rect x={PX0} y={TOP} width={PX1 - PX0} height={bottom - TOP} fill="#fff8dc" opacity={0.25 * lit} />}
          </g>
          {/* the rod: what the screen became */}
          <g opacity={rodA}>
            <rect x={PX0 - 30} y={ROD_Y - 9} width={PX1 - PX0 + 60} height={18} rx={9} fill={`url(#${ID}-rod)`} />
            <circle cx={PX0 - 34} cy={ROD_Y} r={13} fill="#c89b4a" />
            <circle cx={PX1 + 34} cy={ROD_Y} r={13} fill="#c89b4a" />
          </g>
        </g>
      </Camera>
      </g>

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

      {/* alone, 0.59 out of 1 */}
      <Label x={1070} y={150 + (1 - score) * 14} size={36} color={DIM} a={score}>
        alone
      </Label>
      <g opacity={score} transform={`translate(1070,${270 + (1 - score) * 14})`}>
        <text textAnchor="middle" fontFamily={FONT} fontSize={116} fontWeight={800} fill={TXT}>
          0.59
        </text>
      </g>
      {scale > 0.01 && (
        <g opacity={Math.min(1, scale * 2)}>
          <line x1={940} y1={330} x2={940 + 260 * scale} y2={330} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <line x1={940} y1={330} x2={940 + 260 * 0.59 * span(scale, 0.2, 1)} y2={330} stroke={ROSE} strokeWidth={9} strokeLinecap="round" />
          <circle cx={940 + 260 * 0.59} cy={330} r={9} fill={ROSE} opacity={span(scale, 0.7, 1)} />
          <Label x={940} y={372} size={26} color={DIM}>
            0
          </Label>
          <Label x={1200} y={372} size={26} color={DIM} a={span(scale, 0.8, 1)}>
            1
          </Label>
        </g>
      )}

      {/* the context: the whole length; a ghost of where it ended as it doubles */}
      {ctx > 0.01 && (
        <g>
          <path
            d={`M${sRight + 16},${sTop} h14 V${sBottom} h-14`}
            fill="none"
            stroke={TXT}
            strokeWidth={3}
            strokeDasharray={1400}
            strokeDashoffset={1400 * (1 - ctx)}
            opacity={0.85}
          />
          <Label x={sRight + 46} y={(sTop + sBottom) / 2 + 12} size={36} anchor="start" a={span(ctx, 0.4, 1)}>
            context
          </Label>
        </g>
      )}
      {grow > 0.01 && (
        <path d={`M${sRight + 6},${sOld} h-14`} stroke={TXT} strokeWidth={3} opacity={0.7 * grow} />
      )}
      <Label x={sLeft - 24} y={toS(0, 640)[1] + 10} size={30} anchor="end" color={ORANGE} a={work}>
        workbench
      </Label>
      <Label x={listX - 24} y={listY + 10} size={30} anchor="end" color={YELLOW} a={notebook * (1 - shrinkList)}>
        notebook
      </Label>
      <Label x={sLeft - 30} y={tinyY + 10} size={28} anchor="end" color={YELLOW} a={s.get(scene.todoLbl)}>
        still to do
      </Label>
      {s.get(scene.todoLbl) > 0.01 && (
        <path d={`M${sLeft - 22},${tinyY + 1} L${tinyX - 4},${tinyY + 1}`} stroke={YELLOW} strokeWidth={2.5} strokeLinecap="round" opacity={s.get(scene.todoLbl)} />
      )}
      {/* a lens looks down the paper for the list and doesn't find it */}
      <Lens id={`${ID}-search`} x={lensX} y={lensY} r={34} grey={1} opacity={searchA} />

      {/* self-graded, and false done */}
      <Label x={sLeft - 26} y={sTick - 6} size={32} anchor="end" color={YELLOW} a={selfLbl}>
        self-graded
      </Label>
      <Label x={sLeft - 26} y={sTick + 38} size={30} anchor="end" color={ROSE} a={ghost * selfLbl}>
        false &lsquo;done&rsquo;
      </Label>

      {/* the question */}
      {ask > 0.01 && (
        <g opacity={ask} transform={`translate(640,${330 + (1 - ask) * 16})`}>
          <text textAnchor="middle" fontFamily={FONT} fontSize={88} fontWeight={800} fill={TXT}>
            Who says it&rsquo;s <tspan fill={mix(TXT, YELLOW, ask)}>done</tspan>?
          </text>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
