// Where Examples End, chapter 2: each example is read into a tall amber note of dots — the old note is copied out as
// a ghost, the example joins it, and a new pattern is written in place, three times. The note never grows while a
// chatbot's stack does. The new grid pours into sixteen teal bars, reshaped pass after pass in silence, then turns
// back into the answer grid.
import type { ReactNode } from 'react';
import { Timeline, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AnswerBoard,
  BOARD,
  CELL,
  CastDefs,
  Cell,
  DIVIDER,
  EMPTY,
  EXAMPLE,
  EXAMPLES,
  ExamplePair,
  INK,
  LIST_N,
  Label,
  MEMORY,
  MemoryNote,
  PuzzleBoard,
  QUERY,
  THINK,
  ThinkingBars,
  WORDS,
  WRONG,
  WordChip,
  barHeights,
  both,
  bump,
  clamp,
  lerp,
  pairWidth,
  smooth,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'where-examples-end-2';

const ES = 18;
const EX = 50;
const EY = [190, 270, 350];
const SLAB = { w: 120, h: 370, y: 104 };
const SLAB_XA = 820; // while the examples are read
const SLAB_X1 = 300; // beside the board
const SLAB_CY = SLAB.y + SLAB.h / 2;
const GHOST_X = 560; // where the old note's copy waits
const BOX = { x: 750, y: SLAB_CY, s: 52 }; // the sealed step
const DOCK = { x: 300, y: SLAB_CY - 1.5 * ES }; // where the next example waits
const STACK_X = 470; // the chatbot's stack
const S = 52; // board cell
const BX = 560;
const BY = 146;
const AX = BX + 7 * S + 40;
const BAR_CX = BX + 3.5 * S;
const BAR_BASE = 470;
const BAR_W = 380;
const ANS = both(QUERY);
const SOFT = '#aab0ba'; // small tags

// three half-built candidates held in the same row of bars (an example)
const CANDIDATES = [barHeights(4, LIST_N), barHeights(9, LIST_N), barHeights(15, LIST_N)];
const CAND_TINTS = ['#4fd1c5', '#7fe3d9', '#2bb3a6'];
const CAND_H = 90; // each guess row, near the list's own size
const CAND_BASES = [BAR_BASE, BAR_BASE - 105, BAR_BASE - 210]; // stacked in the list's one slot

// tiny training puzzles that drift into the model
const DRIFT = (() => {
  const rand = mulberry32(7);
  return Array.from({ length: 9 }, (_, i) => ({
    x: 140 + rand() * 360,
    y: 40 + rand() * 30,
    delay: i * 0.08,
    pair: {
      a: Array.from({ length: 9 }, () => (rand() > 0.5 ? 1 : 0)),
      b: Array.from({ length: 9 }, () => (rand() > 0.5 ? 1 : 0)),
    },
  }));
})();

// the graded puzzles: each has a name tag, two worked examples and a test board (an example)
const GRADED = (() => {
  const rand = mulberry32(31);
  const bits = () => Array.from({ length: 9 }, () => (rand() > 0.5 ? 1 : 0));
  return [0, 1, 2].map((i) => ({
    cx: 850 + i * 155,
    ex: [0, 1].map(() => ({ a: bits(), b: bits() })),
    test: { a: bits(), b: bits() },
  }));
})();

// the harder test board: 5×5 halves (an example)
const HARD = (() => {
  const rand = mulberry32(90);
  return {
    a: Array.from({ length: 25 }, () => (rand() > 0.55 ? 1 : 0)),
    b: Array.from({ length: 25 }, () => (rand() > 0.55 ? 1 : 0)),
  };
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const name = tl.channel('name', 0);
  const slabIn = tl.channel('slabIn', 0);
  const slabX = tl.channel('slabX', SLAB_XA);
  const written = tl.channel('written', 0);
  const pulse = tl.channel('pulse', 0);
  const dock = [tl.channel('dock0', 0), tl.channel('dock1', 0), tl.channel('dock2', 0)];
  const ghost = [tl.channel('ghost0', 0), tl.channel('ghost1', 0), tl.channel('ghost2', 0)];
  const step = [tl.channel('step0', 0), tl.channel('step1', 0), tl.channel('step2', 0)];
  const slide = [tl.channel('slide0', 0), tl.channel('slide1', 0)];
  const lblOld = tl.channel('lblOld', 0);
  const lblNext = tl.channel('lblNext', 0);
  const box = tl.channel('box', 0);
  const boxLabel = tl.channel('boxLabel', 0);
  const cards = tl.channel('cards', 0);
  const cardsOp = tl.channel('cardsOp', 0);
  const sameLabel = tl.channel('sameLabel', 0);
  const memWho = tl.channel('memWho', 0);
  const boardIn = tl.channel('boardIn', 0);
  const barsIn = tl.channel('barsIn', 0);
  const listLabel = tl.channel('listLabel', 0);
  const noWords = tl.channel('noWords', 0);
  const melt = tl.channel('melt', 0);
  const pass = tl.channel('pass', 0);
  const loop = tl.channel('loop', 0);
  const loopLabel = tl.channel('loopLabel', 0);
  const thread = tl.channel('thread', 0);
  const settle = tl.channel('settle', 0);
  const unfold = tl.channel('unfold', 0);
  const ansIn = tl.channel('ansIn', 0);
  const ansBox = tl.channel('ansBox', 0);
  const ansLabel = tl.channel('ansLabel', 0);
  const boardBack = tl.channel('boardBack', 0);
  const tagNew = tl.channel('tagNew', 0);
  const tagBack = tl.channel('tagBack', 0);
  const word = tl.channel('word', 0);
  const guesses = tl.channel('guesses', 0);
  const idea = tl.channel('idea', 0);
  const compact = tl.channel('compact', 0);
  const params = tl.channel('params', 0);
  const drift = tl.channel('drift', 0);
  const graded = tl.channel('graded', 0);
  const wall = tl.channel('wall', 0);
  const feed = tl.channel('feed', 0);
  const finalBoard = tl.channel('finalBoard', 0);
  const harder = tl.channel('harder', 0);
  const exDim = tl.channel('exDim', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — BDH-CQ reads the examples one at a time; each one rewrites the note
  tl.tween(slabIn, 1, { at: 0.2, dur: 1.0, ease: ease.enter });
  tl.tween(name, 1, { at: voice.on(0, 'BDH'), dur: 0.6, ease: ease.enter });
  // the first example slides straight into the note and lands on "one at a time"; the second follows
  const READS = voice.on(0, 'reads');
  const one = voice.on(0, 'one at a time');
  tl.tween(slide[0], 1, { at: READS, dur: one - READS, ease: ease.linear });
  tl.tween(written, 1, { at: one - 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(pulse, 1, { at: one - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: one + 0.3, dur: 0.6, ease: ease.move });
  const EACH = voice.on(0, 'each one rewrites');
  const LAND1 = EACH + 1.15;
  tl.tween(slide[1], 1, { at: EACH, dur: LAND1 - EACH, ease: ease.linear });
  tl.tween(written, 2, { at: LAND1 - 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(pulse, 1, { at: LAND1 - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: LAND1 + 0.3, dur: 0.6, ease: ease.move });

  // 1 — the note is its memory: old note + next example → new version, by a fixed step whose rule is private
  tl.tween(pulse, 1, { at: voice.on(1, 'new version'), dur: 0.4, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.after(1, 'new version'), dur: 0.8, ease: ease.move });
  tl.tween(ghost[2], 1, { at: voice.on(1, 'old note'), dur: 0.8, ease: ease.move });
  tl.tween(lblOld, 1, { at: voice.on(1, 'old note'), dur: 0.5, ease: ease.enter });
  tl.tween(dock[2], 1, { at: voice.on(1, 'next example'), dur: 0.9, ease: ease.move });
  tl.tween(lblNext, 1, { at: voice.on(1, 'next example'), dur: 0.5, ease: ease.enter });
  const STEP1 = voice.on(1, 'same fixed step');
  tl.tween(lblOld, 0, { at: STEP1, dur: 0.4, ease: ease.move });
  tl.tween(lblNext, 0, { at: STEP1, dur: 0.4, ease: ease.move });
  tl.tween(step[2], 1, { at: STEP1, dur: 2.2, ease: ease.linear });
  tl.tween(written, 3, { at: STEP1 + 1.1, dur: 1.2, ease: ease.linear });
  tl.tween(box, 1, { at: voice.on(1, 'exact rule'), dur: 0.5, ease: ease.pop });
  tl.tween(boxLabel, 1, { at: voice.on(1, 'exact rule'), dur: 0.5, ease: ease.enter });

  // 2 — the note doesn't grow; a chatbot's memory does; this one is rewritten in place
  const STEP2 = voice.after(2, 'every example') - 0.3;
  const CHAT = voice.on(2, 'chatbots');
  tl.tween(box, 0, { at: STEP2 + 1.7, dur: 0.5, ease: ease.move });
  tl.tween(boxLabel, 0, { at: STEP2 + 1.5, dur: 0.5, ease: ease.move });
  tl.tween(cardsOp, 1, { at: CHAT, dur: 0.5, ease: ease.enter });
  tl.tween(cards, 3, { at: CHAT, dur: 0.8, ease: ease.move });
  tl.tween(memWho, 1, { at: CHAT + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(cards, 17, { at: voice.on(2, 'keeps growing'), dur: 2.4, ease: ease.linear });
  tl.tween(pulse, 1, { at: voice.on(2, 'rewritten'), dur: 0.4, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.after(2, 'place'), dur: 0.8, ease: ease.move });
  tl.tween(sameLabel, 1, { at: voice.on(2, 'rewritten'), dur: 0.5, ease: ease.enter });

  // 3 — the new grid arrives; thinking in numbers, not words
  const L3 = voice.at(3);
  tl.tween(cardsOp, 0, { at: L3, dur: 0.6, ease: ease.move });
  tl.tween(sameLabel, 0, { at: L3, dur: 0.5, ease: ease.move });
  tl.tween(memWho, 0, { at: L3, dur: 0.5, ease: ease.move });
  tl.tween(name, 0, { at: L3, dur: 0.5, ease: ease.move });
  tl.tween(slabX, SLAB_X1, { at: L3, dur: 1.2, ease: ease.move });
  tl.tween(boardIn, 1, { at: voice.on(3, 'new'), dur: 1.1, ease: ease.move });
  tl.tween(ansBox, 1, { at: voice.on(3, 'new'), dur: 1.1, ease: ease.move });
  tl.tween(tagNew, 1, { at: voice.on(3, 'new'), dur: 0.6, ease: ease.enter });
  tl.tween(barsIn, 1, { at: voice.on(3, 'in numbers'), dur: 0.8, ease: ease.enter });
  tl.tween(pass, 2, { at: voice.on(3, 'in numbers'), dur: 4, ease: ease.linear });
  tl.tween(noWords, 1, { at: voice.on(3, 'words'), dur: 0.5, ease: ease.enter });

  // 4 — the grid becomes a list; the same step, again and again, using the note
  const L4 = voice.at(4);
  tl.tween(noWords, 0, { at: L4, dur: 0.5, ease: ease.move });
  tl.tween(listLabel, 1, { at: voice.on(4, 'list'), dur: 0.5, ease: ease.enter });
  tl.tween(melt, 1, { at: voice.on(4, 'turns'), dur: 1.8, ease: ease.move });
  tl.tween(loop, 1, { at: voice.on(4, 'again'), dur: 0.6, ease: ease.enter });
  tl.tween(loopLabel, 1, { at: voice.on(4, 'same'), dur: 0.5, ease: ease.enter });
  const beats = [
    voice.on(4, 'same'),
    voice.on(4, 'again'),
    voice.on(4, 'again#2'),
    voice.on(4, 'each'),
    voice.on(4, 'reshapes'),
    voice.on(4, 'it#2'),
    voice.on(4, 'using'),
    voice.on(4, 'note'),
    voice.end(4) + 0.2,
    voice.at(5),
  ];
  beats.forEach((t, i) => tl.tween(pass, 3 + i, { at: t, dur: 0.45, ease: ease.move }));
  tl.tween(thread, 1, { at: voice.on(4, 'using'), dur: 0.7, ease: ease.draw });

  // 5 — after the last pass, the list turns back into a grid: the answer
  tl.tween(settle, 1, { at: voice.on(5, 'last'), dur: 0.5, ease: ease.move });
  tl.tween(loop, 0, { at: voice.on(5, 'last'), dur: 0.6, ease: ease.move });
  tl.tween(loopLabel, 0, { at: voice.on(5, 'last'), dur: 0.5, ease: ease.move });
  tl.tween(thread, 0, { at: voice.on(5, 'turn'), dur: 0.6, ease: ease.move });
  tl.tween(unfold, 1, { at: voice.on(5, 'turn'), dur: 1.0, ease: ease.move });
  tl.tween(ansIn, 1, { at: voice.on(5, 'turn') + 0.5, dur: 0.7, ease: ease.enter });
  tl.tween(boardBack, 1, { at: voice.on(5, 'that'), dur: 0.7, ease: ease.enter });
  tl.tween(ansLabel, 1, { at: voice.on(5, 'answer'), dur: 0.5, ease: ease.enter });
  tl.tween(tagBack, 1, { at: voice.on(5, 'answer'), dur: 0.5, ease: ease.enter });

  // 6 — the authors' idea: a list holds several half-built guesses at once; a word is one choice
  const L6 = voice.at(6);
  tl.tween(boardBack, 0, { at: L6, dur: 0.6, ease: ease.move });
  tl.tween(ansIn, 0, { at: L6, dur: 0.6, ease: ease.move });
  tl.tween(ansBox, 0, { at: L6, dur: 0.6, ease: ease.move });
  tl.tween(ansLabel, 0, { at: L6, dur: 0.5, ease: ease.move });
  tl.tween(settle, 0, { at: L6, dur: 0.8, ease: ease.move });
  tl.tween(guesses, 1, { at: voice.on(6, 'several'), dur: 1.2, ease: ease.move });
  tl.tween(idea, 1, { at: voice.on(6, 'several'), dur: 0.6, ease: ease.enter });
  tl.tween(word, 1, { at: voice.on(6, 'word'), dur: 0.5, ease: ease.enter });

  // 7 — small: 150 million parameters, trained on puzzles like these
  const L7 = voice.at(7);
  tl.tween(word, 0, { at: L7, dur: 0.5, ease: ease.move });
  tl.tween(guesses, 0, { at: L7, dur: 0.6, ease: ease.move });
  tl.tween(idea, 0, { at: L7, dur: 0.5, ease: ease.move });
  tl.tween(listLabel, 0, { at: L7, dur: 0.5, ease: ease.move });
  tl.tween(compact, 1, { at: voice.on(7, 'small'), dur: 1.0, ease: ease.move });
  tl.tween(params, 1, { at: voice.on(7, '150'), dur: 0.6, ease: ease.enter });
  tl.tween(drift, 1, { at: voice.on(7, 'mix'), dur: 1.8, ease: ease.linear });

  // 8 — the graded puzzles' names and worked examples were kept out; the examples it reads specify the task
  tl.tween(graded, 1, { at: voice.on(8, 'puzzles'), dur: 0.9, ease: ease.enter });
  tl.tween(wall, 1, { at: voice.on(8, 'kept'), dur: 0.7, ease: ease.move });
  tl.tween(feed, 1, { at: voice.on(8, 'examples#2'), dur: 0.9, ease: ease.draw });
  tl.tween(pulse, 1, { at: voice.on(8, 'reads'), dur: 0.5, ease: ease.enter });

  // 9 — the examples specify the rule; what if the test is harder than any example?
  const L9 = voice.at(9);
  tl.tween(params, 0, { at: L9, dur: 0.6, ease: ease.move });
  tl.tween(graded, 0, { at: L9, dur: 0.6, ease: ease.move });
  tl.tween(pulse, 0.3, { at: L9, dur: 0.8, ease: ease.move });
  tl.tween(feed, 0, { at: voice.on(9, 'strong'), dur: 0.8, ease: ease.move });
  tl.tween(compact, 0, { at: L9, dur: 1.2, ease: ease.move });
  tl.tween(settle, 1, { at: L9 + 0.6, dur: 1.2, ease: ease.move });
  tl.tween(listLabel, 1, { at: L9 + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(finalBoard, 1, { at: voice.on(9, 'specify'), dur: 0.9, ease: ease.enter });
  tl.tween(harder, 1, { at: voice.on(9, 'harder'), dur: 1.0, ease: ease.move });
  tl.tween(exDim, 1, { at: voice.on(9, 'harder'), dur: 0.8, ease: ease.move });

  return {
    tl, life, name, slabIn, slabX, written, pulse, dock, ghost, step, slide, lblOld, lblNext, box, boxLabel, cards, cardsOp,
    sameLabel, memWho, boardIn, barsIn, listLabel, noWords, melt, pass, loop, loopLabel, thread, settle,
    unfold, ansIn, ansBox, ansLabel, boardBack, tagNew, tagBack, word, guesses, idea, compact, params, drift, graded, wall, feed,
    finalBoard, harder, exDim,
  };
}
const scene = buildScene();

/** the growing test board: 3×3 halves become 5×5 halves */
function HardBoard({ cx, top, s, grow, opacity }: { cx: number; top: number; s: number; grow: number; opacity: number }) {
  if (opacity <= 0.005) return null;
  const n = lerp(3, 5, smooth(grow));
  const cols = 2 * n + 1;
  const w = cols * s;
  const h = n * s;
  const x0 = cx - w / 2;
  const cells: ReactNode[] = [];
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 5; c++) {
      const outer = r >= 3 || c >= 3;
      const a = outer ? clamp(grow * 2 - 1) : 1;
      if (a <= 0.01) continue;
      for (const side of [0, 1]) {
        const bits = side ? HARD.b : HARD.a;
        const on = r < 3 && c < 3 ? (side ? QUERY.b : QUERY.a)[r * 3 + c] : bits[r * 5 + c];
        if (!on) continue;
        const col = side ? n + 1 + c : c;
        cells.push(<Cell key={`${side}-${r}-${c}`} x={x0 + col * s} y={top + r * s} s={s} color={`url(#${ID}-input)`} id={ID} opacity={a} />);
      }
    }
  return (
    <g opacity={opacity}>
      <rect x={x0} y={top} width={w} height={h} rx={4} fill={EMPTY} />
      {cells}
      <rect x={x0 + n * s} y={top} width={s} height={h} fill={DIVIDER} opacity={0.9} />
      <rect x={x0} y={top} width={w} height={h} rx={4} fill="none" stroke={BOARD} strokeOpacity={0.8} strokeWidth={2} />
    </g>
  );
}

/** a little arrowhead pointing right at (x, y) */
const head = (x: number, y: number, r = 7) => `M${x - r},${y - r}L${x},${y}L${x - r},${y + r}`;

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const slabX = v(scene.slabX);
  const slabIn = v(scene.slabIn);
  const written = v(scene.written);
  const pulse = v(scene.pulse) + 0.15 * Math.sin(life * Math.PI * 2 * 9);
  const slabCx = slabX + SLAB.w / 2;
  const box = v(scene.box);

  // ── reading the examples: dock, ghost, step ──
  const exDim = v(scene.exDim);
  const examples: ReactNode[] = [];
  const machine: ReactNode[] = [];
  const slides: ReactNode[] = [];
  EXAMPLES.forEach((p, i) => {
    const d = v(scene.dock[i]);
    const g = v(scene.ghost[i]);
    const st = v(scene.step[i]);
    const sl = i < 2 ? v(scene.slide[i]) : 0;
    const sliding = sl > 0.001 && sl < 0.999;
    const active = (d > 0.001 && st < 0.999) || sliding;
    const read = st >= 0.999 || sl >= 0.999;
    // the example in the column: lit while it is being read, quieter once it has been
    const colOp = read ? 0.5 + 0.5 * exDim : 1;
    examples.push(<ExamplePair key={i} x={EX} y={EY[i]} s={ES} pair={p} id={ID} opacity={colOp} glow={active ? 1 : 0} />);
    // the example's copy lifts and slides straight into the note, shrinking as it goes in
    if (sliding) {
      const u = smooth(sl);
      const sc = lerp(1, 0.4, u);
      const x = lerp(EX, slabX + SLAB.w / 2 - (pairWidth(ES) * sc) / 2, u);
      const y = lerp(EY[i], SLAB_CY - 1.5 * ES * sc, u) - bump(sl) * 50;
      slides.push(
        <g key={`s${i}`} transform={`translate(${x} ${y}) scale(${sc})`} opacity={1 - smooth((sl - 0.8) / 0.2)}>
          <ExamplePair x={0} y={0} s={ES} pair={p} id={ID} glow={1} />
        </g>,
      );
    }
    if (!active && g < 0.001) return;
    // the old note's copy slides out of the slab, then into the step
    const gIn = smooth(g);
    const gTo = smooth(clamp((st - 0.1) / 0.45));
    if (g > 0.001 && st < 0.75) {
      const sc = lerp(1, 0.32, gTo);
      const gx = lerp(lerp(SLAB_XA, GHOST_X, gIn), BOX.x - (SLAB.w * sc) / 2, gTo) - (SLAB.w * (1 - sc)) / 2;
      machine.push(
        <g key={`g${i}`} transform={`translate(${gx + (SLAB.w * (1 - sc)) / 2} ${SLAB.y + (SLAB.h * (1 - sc)) / 2}) scale(${sc})`} opacity={(0.5 + 0.3 * gTo) * gIn * (1 - smooth((st - 0.55) / 0.2))}>
          <MemoryNote x={0} y={0} w={SLAB.w} h={SLAB.h} id={ID} written={i} stripes={false} />
          <rect x={0} y={0} width={SLAB.w} height={SLAB.h} rx={12} fill="none" stroke={MEMORY} strokeWidth={2} strokeDasharray="8 7" />
        </g>,
      );
    }
    // the example's copy docks, then joins the old note in the step
    if (d > 0.001 && st < 0.75) {
      const dIn = smooth(d);
      const sTo = smooth(clamp((st - 0.05) / 0.5));
      const x0 = lerp(EX, DOCK.x, dIn);
      const y0 = lerp(EY[i], DOCK.y, dIn);
      const sc = lerp(1, 0.5, sTo);
      const x = lerp(x0, BOX.x - (pairWidth(ES) * sc) / 2, sTo);
      const y = lerp(y0, BOX.y - 1.5 * ES * sc, sTo);
      machine.push(
        <g key={`d${i}`} transform={`translate(${x} ${y}) scale(${sc})`} opacity={1 - smooth((st - 0.55) / 0.2)}>
          <ExamplePair x={0} y={0} s={ES} pair={p} id={ID} glow={1} />
        </g>,
      );
    }
    // the new pattern flows from the step into the slab
    const w = bump(clamp((st - 0.5) / 0.5));
    if (w > 0.01) {
      machine.push(
        <g key={`w${i}`} opacity={w}>
          <path d={`M${BOX.x + BOX.s / 2 + 4},${BOX.y}H${SLAB_XA - 6}`} stroke={MEMORY} strokeWidth={3} />
          <path d={head(SLAB_XA - 6, BOX.y)} stroke={MEMORY} strokeWidth={3} fill="none" />
          <circle cx={BOX.x} cy={BOX.y} r={BOX.s * 0.7} fill={MEMORY} opacity={0.18} />
        </g>,
      );
    }
  });

  // ── the chatbot's growing stack: its top fades on purpose ──
  const cardsN = v(scene.cards);
  const cardsOp = v(scene.cardsOp);
  const cardEls: ReactNode[] = [];
  if (cardsOp > 0.01)
    for (let i = 0; i < Math.ceil(cardsN); i++) {
      const a = clamp(cardsN - i);
      const y = 458 - i * 21;
      const top = clamp((y - 112) / 110);
      cardEls.push(<rect key={i} x={STACK_X} y={y} width={120} height={16} rx={5} fill="#2a2d33" stroke={WORDS} strokeOpacity={0.6} opacity={a * top} />);
    }

  // ── board → bars ──
  const boardIn = v(scene.boardIn);
  const melt = v(scene.melt);
  const boardBack = v(scene.boardBack);
  const bx = BX + (1 - smooth(boardIn)) * 700;
  const settle = v(scene.settle);
  const compact = smooth(v(scene.compact));
  const guesses = v(scene.guesses);
  const heights = barHeights(v(scene.pass), LIST_N, settle).map(
    (h, i) => lerp(h, 0.55 + 0.25 * Math.sin(i * 1.7), compact) + (0.02 + 0.02 * settle + 0.04 * compact) * Math.sin(life * 140 + i * 0.8),
  );
  const barCx = lerp(BAR_CX, 600, compact);
  const barBase = lerp(BAR_BASE, 330, compact);
  const barW = lerp(BAR_W, 160, compact);
  const barH = lerp(110, 90, compact);
  const barsIn = v(scene.barsIn);
  const pitch = BAR_W / LIST_N;

  // the melting cells: each colored cell drops into the bars
  const meltCells: ReactNode[] = [];
  if (melt > 0.005 && melt < 0.999) {
    let j = 0;
    for (let k = 0; k < 21; k++) {
      const c = k % 7;
      const r = Math.floor(k / 7);
      const on = c === 3 ? false : (c < 3 ? QUERY.a : QUERY.b)[r * 3 + (c < 3 ? c : c - 4)];
      if (!on) continue;
      const u = smooth(clamp(melt * 1.6 - j * 0.05));
      const tx = BAR_CX - BAR_W / 2 + ((j * 5 + 2) % LIST_N) * pitch + pitch * 0.15;
      const x = lerp(BX + c * S, tx, u);
      const y = lerp(BY + r * S, BAR_BASE - 60, u);
      const sz = lerp(S, pitch * 0.7, u);
      meltCells.push(<rect key={k} x={x} y={y} width={sz} height={lerp(S, 40, u)} rx={4} fill={u > 0.5 ? THINK : CELL} opacity={1 - smooth((u - 0.7) / 0.3)} />);
      j++;
    }
  }
  const boardOp = smooth(boardIn) * (1 - smooth(melt * 1.6));

  // the loop around the bars
  const loop = v(scene.loop);
  const loopPath = `M${BAR_CX - 230},${BAR_BASE - 50} a230,92 0 1,1 0,1`;

  // the unfolding answer: bar tops rise into the answer grid
  const unfold = v(scene.unfold);
  const rise: ReactNode[] = [];
  if (unfold > 0.01 && unfold < 0.999) {
    for (let k = 0; k < 9; k++) {
      const u = smooth(clamp(unfold * 1.4 - k * 0.05));
      const sx = BAR_CX - 160 + k * 40;
      const tx = AX + (k % 3) * S + S / 2;
      const ty = BY + Math.floor(k / 3) * S + S / 2;
      if (!ANS[k]) continue;
      rise.push(<circle key={k} cx={lerp(sx, tx, u)} cy={lerp(BAR_BASE - 90, ty, u)} r={lerp(5, 12, u)} fill="#bff7f0" opacity={0.95 * (1 - smooth((u - 0.6) / 0.4))} />);
    }
  }

  const word = v(scene.word);
  const drift = v(scene.drift);
  const feed = v(scene.feed);
  const finalBoard = v(scene.finalBoard);
  const harder = v(scene.harder);
  const graded = v(scene.graded);
  const wall = v(scene.wall);
  const memWho = v(scene.memWho);
  const memY = SLAB.y + SLAB.h + 40;

  return (
    <g>
      <CastDefs id={ID} />

      {/* the model's name */}
      <Label x={slabCx} y={70} size={40} weight={700} spacing={1} opacity={v(scene.name)}>
        BDH-CQ
      </Label>

      {/* examples */}
      {examples}

      {/* amber feed from the examples into the note */}
      {feed > 0.01 &&
        [0, 1, 2].map((i) => {
          const d = `M${EX + pairWidth(ES) + 6},${EY[i] + 1.5 * ES} C${EX + pairWidth(ES) + 30},${EY[i] + 1.5 * ES} ${slabX - 30},${SLAB_CY} ${slabX},${SLAB_CY}`;
          return (
            <g key={i}>
              <path d={d} fill="none" stroke={MEMORY} strokeOpacity={0.3} strokeWidth={8} pathLength={1} strokeDasharray={`${feed} 1`} strokeLinecap="round" />
              <path d={d} fill="none" stroke="#ffe2a3" strokeWidth={2.2} pathLength={1} strokeDasharray={`${feed} 1`} strokeLinecap="round" />
            </g>
          );
        })}

      {/* the sealed step: nothing drawn inside, because the paper doesn't say */}
      {box > 0.01 && (
        <g opacity={clamp(box)}>
          <path d={`M${GHOST_X + SLAB.w + 6},${BOX.y}H${BOX.x - BOX.s / 2 - 6}`} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
          <path d={head(BOX.x - BOX.s / 2 - 6, BOX.y, 6)} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} fill="none" />
          <path d={`M${BOX.x + BOX.s / 2 + 6},${BOX.y}H${SLAB_XA - 8}`} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
          <path d={head(SLAB_XA - 8, BOX.y, 6)} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} fill="none" />
          <g transform={`translate(${BOX.x} ${BOX.y}) scale(${box})`}>
            <rect x={-BOX.s / 2} y={-BOX.s / 2} width={BOX.s} height={BOX.s} rx={8} fill="#3a3f48" stroke="#c7cad1" strokeWidth={2.5} />
            <rect x={-BOX.s / 2 + 5} y={-BOX.s / 2 + 5} width={BOX.s - 10} height={BOX.s - 10} rx={5} fill="none" stroke="#c7cad1" strokeOpacity={0.35} strokeWidth={1.5} />
          </g>
        </g>
      )}
      <Label x={BOX.x} y={BOX.y + 64} size={26} color="#c7cad1" opacity={v(scene.boxLabel)}>
        exact rule:
      </Label>
      <Label x={BOX.x} y={BOX.y + 94} size={26} color="#c7cad1" opacity={v(scene.boxLabel)}>
        private
      </Label>
      {machine}
      <Label x={GHOST_X + SLAB.w / 2} y={SLAB.y - 22} size={28} color={MEMORY} opacity={v(scene.lblOld)}>
        old note
      </Label>
      <Label x={DOCK.x + pairWidth(ES) / 2} y={DOCK.y - 22} size={28} color={INK} opacity={v(scene.lblNext)}>
        next example
      </Label>

      {/* the memory note, named the whole chapter */}
      <MemoryNote x={slabX} y={SLAB.y + (1 - slabIn) * 20} w={SLAB.w} h={SLAB.h} id={ID} written={written} stripes={false} sweep opacity={slabIn} pulse={clamp(pulse)} />
      {slides}
      <Label x={slabCx} y={memY} size={32} color={MEMORY} opacity={slabIn * (1 - memWho)}>
        memory
      </Label>
      <Label x={slabCx} y={memY - 4} size={26} color={MEMORY} opacity={memWho}>
        BDH-CQ's memory:
      </Label>
      <Label x={slabCx} y={memY + 28} size={26} color={MEMORY} opacity={v(scene.sameLabel)}>
        doesn't grow
      </Label>

      {/* same height: two ticks */}
      {v(scene.sameLabel) > 0.01 && (
        <g opacity={v(scene.sameLabel)}>
          <path d={`M${slabX + SLAB.w + 14},${SLAB.y}h26M${slabX + SLAB.w + 14},${SLAB.y + SLAB.h}h26M${slabX + SLAB.w + 27},${SLAB.y + 6}V${SLAB.y + SLAB.h - 6}`} stroke={MEMORY} strokeWidth={1.8} strokeDasharray="4 5" />
        </g>
      )}

      {/* the chatbot's growing memory */}
      {cardsOp > 0.01 && (
        <g opacity={cardsOp}>
          {cardEls}
          <Label x={STACK_X + 60} y={memY - 4} size={26} color={SOFT}>
            chatbot's memory:
          </Label>
          <Label x={STACK_X + 60} y={memY + 28} size={26} color={SOFT}>
            keeps growing
          </Label>
        </g>
      )}

      <Label x={BAR_CX + BAR_W / 2 + 28} y={BAR_BASE - 24} size={28} anchor="start" color={WORDS} opacity={v(scene.noWords)}>
        no words
      </Label>

      {/* the new puzzle board */}
      <PuzzleBoard x={bx} y={BY} s={S} pair={QUERY} id={ID} opacity={Math.max(boardOp, boardBack * 0.85)} />
      <Label x={bx + 7 * S} y={BY - 14} size={22} anchor="end" color={SOFT} opacity={Math.max(boardOp * v(scene.tagNew), boardBack * 0.85 * v(scene.tagBack))}>
        new puzzle: a toy sketch
      </Label>
      {meltCells}
      <AnswerBoard x={AX + (1 - smooth(v(scene.ansBox))) * 700 * (1 - boardBack)} y={BY} s={S} bits={ANS} id={ID} lit={v(scene.ansIn)} opacity={smooth(v(scene.ansBox))} />
      <Label x={AX + 1.5 * S} y={BY - 20} size={28} color={THINK} opacity={v(scene.ansLabel)}>
        answer
      </Label>
      {rise}

      {/* loop: the same step, again */}
      {loop > 0.01 && (
        <g opacity={loop}>
          <path d={loopPath} fill="none" stroke={THINK} strokeOpacity={0.22} strokeWidth={2} />
          <path d={loopPath} fill="none" stroke={THINK} strokeWidth={3} pathLength={1} strokeDasharray="0.12 0.88" strokeDashoffset={-life * 40} strokeLinecap="round" />
        </g>
      )}
      <Label x={BAR_CX} y={BAR_BASE - 170} size={28} color={THINK} opacity={v(scene.loopLabel)}>
        same step, again
      </Label>

      {/* the note feeds each pass */}
      {v(scene.thread) > 0.01 && (
        <g opacity={clamp(v(scene.thread) * 2)}>
          <path
            d={`M${slabX + SLAB.w},${SLAB_CY + 40} C${slabX + SLAB.w + 70},${SLAB_CY + 40} ${BAR_CX - 260},${BAR_BASE - 40} ${BAR_CX - 196},${BAR_BASE - 40}`}
            fill="none"
            stroke={MEMORY}
            strokeWidth={2.5}
            pathLength={1}
            strokeDasharray={`${v(scene.thread)} 1`}
          />
          <path
            d={`M${slabX + SLAB.w},${SLAB_CY + 40} C${slabX + SLAB.w + 70},${SLAB_CY + 40} ${BAR_CX - 260},${BAR_BASE - 40} ${BAR_CX - 196},${BAR_BASE - 40}`}
            fill="none"
            stroke="#ffe2a3"
            strokeWidth={5}
            pathLength={1}
            strokeDasharray="0.03 0.17"
            strokeDashoffset={-life * 25}
            strokeLinecap="round"
            opacity={v(scene.thread)}
          />
        </g>
      )}

      {/* one word, one choice */}
      {word > 0.01 && (
        <g opacity={word}>
          <WordChip x={1105 - 47} y={176} word="blue" size={30} />
          <Label x={1105} y={240} size={26} color={SOFT}>
            one word, one choice
          </Label>
          <Label x={1105} y={270} size={22} color={SOFT}>
            (our gloss)
          </Label>
        </g>
      )}

      {/* the thinking bars, and the candidates the authors say they can hold at once */}
      <ThinkingBars cx={barCx} base={barBase} width={barW} maxH={barH} heights={heights} id={ID} opacity={smooth(barsIn) * (1 - smooth(guesses))} grow={barsIn} />
      {guesses > 0.01 && (
        <g opacity={smooth(clamp(guesses * 2))}>
          <rect x={BAR_CX - BAR_W / 2 - 18} y={CAND_BASES[2] - CAND_H - 16} width={BAR_W + 36} height={BAR_BASE - CAND_BASES[2] + CAND_H + 30} rx={12} fill="none" stroke={THINK} strokeOpacity={0.35} strokeWidth={1.5} />
          {CANDIDATES.map((c, j) => (
            <ThinkingBars key={j} cx={BAR_CX} base={CAND_BASES[j]} width={BAR_W} maxH={CAND_H} heights={c} id={ID} color={CAND_TINTS[j]} grow={clamp(guesses * 1.6 - j * 0.3)} />
          ))}
          {CANDIDATES.map((_, j) => (
            <Label key={j} x={BAR_CX - BAR_W / 2 - 34} y={CAND_BASES[j] - CAND_H / 2 + 8} size={22} anchor="end" color={SOFT} opacity={clamp(guesses * 1.6 - j * 0.3)}>
              guess {3 - j}
            </Label>
          ))}
        </g>
      )}
      <Label x={BAR_CX} y={CAND_BASES[2] - CAND_H - 30} size={24} color={SOFT} opacity={v(scene.idea)}>
        the authors' idea, not a measurement
      </Label>
      <Label x={BAR_CX} y={BAR_BASE + 38} size={28} color={THINK} opacity={v(scene.listLabel) * smooth(barsIn)}>
        list of numbers
      </Label>

      {/* 150M parameters */}
      {v(scene.params) > 0.01 && (
        <g opacity={v(scene.params)}>
          <Label x={600} y={438} size={88} weight={700} color={INK}>
            150M
          </Label>
          <Label x={600} y={482} size={30} color={INK} weight={500}>
            parameters
          </Label>
        </g>
      )}
      {drift > 0.01 &&
        DRIFT.map((d, i) => {
          const u = clamp((drift - d.delay) / 0.36);
          if (u <= 0 || u >= 1) return null;
          const e = smooth(u);
          return (
            <g key={i} transform={`translate(${lerp(d.x + 140, 570, e)} ${lerp(d.y, barBase - 50, e)}) scale(${lerp(1, 0.2, e)})`} opacity={1 - smooth((u - 0.6) / 0.4)}>
              <PuzzleBoard x={0} y={0} s={9} pair={d.pair} id={ID} outline={colors.MUTED} />
            </g>
          );
        })}

      {/* the graded puzzles: names and worked examples kept out of training; the test boards are not walled */}
      {graded > 0.01 && (
        <g opacity={graded}>
          <Label x={1005} y={104} size={28} color={INK}>
            graded puzzles
          </Label>
          {GRADED.map((g, i) => (
            <g key={i}>
              {/* name tag */}
              <path d={`M${g.cx - 54},${162}l14,-16h80v32h-80z`} fill="#2a2d33" stroke={EXAMPLE} strokeWidth={1.5} />
              <circle cx={g.cx - 42} cy={162} r={3.5} fill="none" stroke={EXAMPLE} strokeWidth={1.2} />
              <rect x={g.cx - 26} y={157} width={50} height={10} rx={5} fill={EXAMPLE} opacity={0.6} />
              {/* worked examples */}
              {g.ex.map((p, k) => (
                <ExamplePair key={k} x={g.cx - pairWidth(11.5) / 2} y={194 + k * 46} s={11.5} pair={p} id={ID} />
              ))}
              {/* test board */}
              <PuzzleBoard x={g.cx - 3.5 * 17} y={326} s={17} pair={g.test} id={ID} />
            </g>
          ))}
          {wall > 0.01 && (
            <g opacity={wall}>
              <rect x={770} y={130 + (1 - smooth(wall)) * 20} width={470} height={168} rx={10} fill="#07090e" opacity={0.86} />
              <rect x={770} y={130 + (1 - smooth(wall)) * 20} width={470} height={168} rx={10} fill="none" stroke={WRONG} strokeWidth={2} strokeDasharray="8 7" />
              <Label x={1005} y={223} size={28} color={INK}>
                names and examples: kept out
              </Label>
            </g>
          )}
          <Label x={1005} y={414} size={26} color={SOFT}>
            test boards
          </Label>
        </g>
      )}

      {/* the last question: a harder test */}
      <HardBoard cx={800} top={BY - 10} s={lerp(S, 38, smooth(harder))} grow={harder} opacity={smooth(finalBoard)} />
      <AnswerBoard x={1036} y={BY - 10 + 20} s={50} bits={ANS} id={ID} ask={1} opacity={smooth(harder)} />
      <Label x={800} y={BY - 34} size={32} color={INK} opacity={smooth(harder)}>
        harder than any example
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
