// Where Examples End, chapter 1: one big two-half puzzle board, the rule hiding in its examples, a chatbot's word
// stream that loops back on itself, then silent teal bars, and an empty answer slot with the book's question.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AnswerBoard,
  BOARD,
  CastDefs,
  EXAMPLES,
  ExamplePair,
  INK,
  Label,
  MEMORY,
  Padlock,
  PuzzleBoard,
  QUERY,
  RIGHT,
  THINK,
  ThinkingBars,
  TokenPill,
  WORDS,
  WordChip,
  LIST_N,
  barHeights,
  boardCell,
  both,
  bump,
  chipWidth,
  clamp,
  lerp,
  smooth,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'where-examples-end-1';

const SOFT = '#aab0ba'; // small tags
const S = 72; // main board cell
const BX0 = 388; // board alone, centered
const BX = 290; // board with its answer beside it
const BY0 = 192;
const BY1 = 146;
const GAP = 52; // board → answer
const ES = 16; // example cell
const EX = 50;
const ANS = both(QUERY);
const PAIRS = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((k) => QUERY.a[k] && QUERY.b[k]);

// the chatbot's words (illustration): two rows across the top
const STREAM = ['Left', 'half:', 'top', 'row', 'blue,', 'empty,', 'blue.', 'Right', 'half:', 'top', 'row', 'blue,'];
const ROW_X = 60;
const ROW_END = 1130;
const CHIPS = (() => {
  const out: { x: number; y: number; w: number; word: string }[] = [];
  let x = ROW_X;
  for (const word of STREAM) {
    const w = chipWidth(word);
    out.push({ x, y: 104, w, word });
    x += w + 8;
  }
  return out;
})();
// further back in the chain, words become blank tokens: a second row that runs on
const PILLS = (() => {
  const rand = mulberry32(41);
  const out: { x: number; w: number }[] = [];
  let x = ROW_X;
  for (;;) {
    const w = 34 + Math.floor(rand() * 46);
    if (x + w > ROW_END) break;
    out.push({ x, w });
    x += w + 7;
  }
  return out;
})();
const WORDS_TOTAL = CHIPS.length + PILLS.length;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 300, k: 1.28 }, cameraInterp);
  const boardIn = tl.channel('boardIn', 0);
  const cellsIn = tl.channel('cellsIn', 0);
  const divGlow = tl.channel('divGlow', 0);
  const bx = tl.channel('bx', BX0);
  const by = tl.channel('by', BY0);
  const ansIn = tl.channel('ansIn', 0);
  const ansLit = tl.channel('ansLit', 0);
  const exIn = tl.channel('exIn', 0);
  const exPulse = tl.channel('exPulse', 0);
  const exLabel = tl.channel('exLabel', 0);
  const pairs = tl.channel('pairs', 0);
  const threads = tl.channel('threads', 0);
  const ansGlow = tl.channel('ansGlow', 0);
  const bothLabel = tl.channel('bothLabel', 0);
  const arc = tl.channel('arc', 0);
  const lean = tl.channel('lean', 0);
  const typed = tl.channel('typed', 0);
  const loops = tl.channel('loops', 0);
  const streamLabel = tl.channel('streamLabel', 0);
  const moreLabel = tl.channel('moreLabel', 0);
  const dissolve = tl.channel('dissolve', 0);
  const clockIn = tl.channel('clockIn', 0);
  const clockSpin = tl.channel('clockSpin', 0);
  const meter = tl.channel('meter', 0);
  const meterIn = tl.channel('meterIn', 0);
  const barsIn = tl.channel('barsIn', 0);
  const pass = tl.channel('pass', 0);
  const settle = tl.channel('settle', 0);
  const noWords = tl.channel('noWords', 0);
  const ask = tl.channel('ask', 0);
  const question = tl.channel('question', 0);
  const exBright = tl.channel('exBright', 0);
  const gather = tl.channel('gather', 0);
  const slot = tl.channel('slot', 0);
  const lock = tl.channel('lock', 0);
  const illus = tl.channel('illus', 0);
  const chainTag = tl.channel('chainTag', 0);
  const listLabel = tl.channel('listLabel', 0);
  const lesson = tl.channel('lesson', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the board, its gray column, its answer
  tl.tween(boardIn, 1, { at: 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(illus, 1, { at: 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(cellsIn, 1, { at: voice.on(0, 'grid'), dur: 1.6, ease: ease.linear });
  tl.tween(divGlow, 1, { at: voice.on(0, 'gray'), dur: 0.5, ease: ease.enter });
  tl.tween(divGlow, 0, { at: voice.after(0, 'column'), dur: 1.2, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(0, 'answer') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(bx, BX, { at: voice.on(0, 'answer') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(ansIn, 1, { at: voice.on(0, 'answer'), dur: 0.7, ease: ease.enter });
  tl.tween(ansLit, 1, { at: voice.on(0, 'few'), dur: 0.6, ease: ease.enter });

  // 1 — three examples
  tl.tween(exIn, 1, { at: voice.on(1, 'three'), dur: 0.8, ease: ease.enter });
  tl.tween(exLabel, 1, { at: voice.on(1, 'three'), dur: 0.6, ease: ease.enter });
  tl.tween(exPulse, 1, { at: voice.on(1, 'examples'), dur: 1.6, ease: ease.linear });
  tl.tween(exPulse, 2, { at: voice.on(1, 'work'), dur: 1.4, ease: ease.linear });

  // 2 — colored in both halves
  tl.tween(pairs, 1, { at: voice.on(2, 'both'), dur: 0.6, ease: ease.enter });
  tl.tween(threads, 1, { at: voice.on(2, 'both') + 0.1, dur: 1.3, ease: ease.draw });
  tl.tween(ansGlow, 1, { at: voice.on(2, 'colored#2'), dur: 0.5, ease: ease.enter });
  tl.tween(bothLabel, 1, { at: voice.on(2, 'halves'), dur: 0.6, ease: ease.enter });
  const SAYS = voice.on(2, 'says');
  tl.tween(threads, 0, { at: SAYS, dur: 0.6, ease: ease.move });
  tl.tween(pairs, 0, { at: SAYS, dur: 0.6, ease: ease.move });
  tl.tween(bothLabel, 0, { at: SAYS, dur: 0.5, ease: ease.move });
  tl.tween(ansGlow, 0, { at: SAYS, dur: 0.6, ease: ease.move });

  // 3 — ARC; the examples lean in
  tl.tween(arc, 1, { at: voice.on(3, 'ARC'), dur: 0.6, ease: ease.enter });
  tl.tween(lean, 1, { at: voice.on(3, 'its examples specify it'), dur: 1.2, ease: ease.move });

  // 4 — a chatbot writes, one word at a time, and reads it all back
  const L4 = voice.at(4);
  tl.tween(arc, 0, { at: L4, dur: 0.6, ease: ease.move });
  tl.tween(exLabel, 0, { at: L4, dur: 0.6, ease: ease.move });
  tl.tween(illus, 0, { at: L4, dur: 0.5, ease: ease.move });
  tl.tween(lean, 0, { at: L4, dur: 1.0, ease: ease.move });
  tl.tween(ansLit, 0, { at: voice.on(4, 'chatbot'), dur: 0.8, ease: ease.move });
  tl.tween(streamLabel, 1, { at: voice.on(4, 'one'), dur: 0.5, ease: ease.enter });
  tl.tween(chainTag, 1, { at: voice.on(4, 'one'), dur: 0.5, ease: ease.enter });
  tl.tween(typed, 10, { at: voice.on(4, 'one'), dur: voice.end(4) - voice.on(4, 'one'), ease: ease.linear });
  tl.tween(loops, 1, { at: voice.on(4, 'reads'), dur: 0.6, ease: ease.enter });

  // 5 — longer chains, more waiting, more computing
  tl.tween(typed, WORDS_TOTAL, { at: voice.at(5), dur: voice.end(5) - voice.at(5), ease: ease.linear });

  tl.tween(clockIn, 1, { at: voice.on(5, 'waiting'), dur: 0.5, ease: ease.enter });
  tl.tween(clockSpin, 3, { at: voice.on(5, 'waiting'), dur: voice.end(5) + 1.5 - voice.on(5, 'waiting'), ease: ease.linear });
  tl.tween(meterIn, 1, { at: voice.on(5, 'computing'), dur: 0.5, ease: ease.enter });
  tl.tween(meter, 1, { at: voice.on(5, 'computing'), dur: voice.end(5) - voice.on(5, 'computing'), ease: ease.linear });
  tl.tween(streamLabel, 0, { at: voice.on(5, 'computing') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(moreLabel, 1, { at: voice.on(5, 'computing'), dur: 0.5, ease: ease.enter });

  // 6 — another way: thinking kept inside, as numbers
  tl.tween(dissolve, 1, { at: voice.on(6, 'another'), dur: voice.after(6, 'numbers') - voice.on(6, 'another'), ease: ease.linear });
  tl.tween(chainTag, 0, { at: voice.on(6, 'another'), dur: 0.8, ease: ease.move });
  tl.tween(loops, 0, { at: voice.on(6, 'another'), dur: 0.8, ease: ease.move });
  tl.tween(moreLabel, 0, { at: voice.on(6, 'another'), dur: 0.6, ease: ease.move });
  tl.tween(clockIn, 0, { at: voice.on(6, 'another'), dur: 0.6, ease: ease.move });
  tl.tween(meterIn, 0, { at: voice.on(6, 'another'), dur: 0.6, ease: ease.move });
  tl.tween(by, BY1, { at: voice.on(6, 'model'), dur: 1.2, ease: ease.move });
  tl.tween(illus, 1, { at: voice.on(6, 'model'), dur: 0.6, ease: ease.enter });
  tl.tween(barsIn, 1, { at: voice.on(6, 'keep'), dur: 1.2, ease: ease.enter });
  tl.tween(pass, 1, { at: voice.on(6, 'as numbers'), dur: 0.9, ease: ease.move });
  tl.tween(listLabel, 1, { at: voice.on(6, 'as numbers'), dur: 0.5, ease: ease.enter });
  tl.tween(ansLit, 1, { at: voice.on(6, 'final'), dur: 0.6, ease: ease.enter });
  tl.tween(noWords, 1, { at: voice.on(6, 'no'), dur: 0.5, ease: ease.enter });

  // 7 — the question
  tl.tween(noWords, 0, { at: voice.on(7, 'how'), dur: 0.5, ease: ease.move });
  tl.tween(exBright, 1, { at: voice.on(7, 'examples'), dur: 0.7, ease: ease.enter });
  tl.tween(ask, 1, { at: voice.on(7, 'how'), dur: 0.8, ease: ease.move });
  tl.tween(question, 1, { at: voice.on(7, 'how'), dur: 0.7, ease: ease.enter });

  // 8 — where do the examples go?
  tl.tween(exBright, 0, { at: voice.at(8), dur: 0.8, ease: ease.move });
  tl.tween(slot, 1, { at: voice.on(8, 'carry'), dur: 0.6, ease: ease.enter });
  tl.tween(gather, 1, { at: voice.on(8, 'carry'), dur: 1.4, ease: ease.move });
  tl.tween(lock, 1, { at: voice.on(8, 'nothing'), dur: 0.5, ease: ease.pop });
  tl.tween(question, 0, { at: voice.on(8, 'carry') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(lesson, 1, { at: voice.on(8, 'carry') + 0.2, dur: 0.6, ease: ease.enter });

  return {
    tl, life, cam, boardIn, cellsIn, divGlow, bx, by, ansIn, ansLit, exIn, exPulse, exLabel, pairs, threads, ansGlow,
    bothLabel, arc, lean, typed, loops, streamLabel, moreLabel, dissolve, clockIn, clockSpin, meter, meterIn, barsIn,
    pass, settle, noWords, ask, question, exBright, gather, slot, lock, illus, chainTag, listLabel, lesson,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const float = Math.sin(life * Math.PI * 2 * 5) * 3;
  const bx = v(scene.bx);
  const by = v(scene.by) + float;
  const ax = bx + 7 * S + GAP;
  const cellsIn = v(scene.cellsIn);
  const pairs = v(scene.pairs);
  const threads = v(scene.threads);
  const ansGlow = v(scene.ansGlow);
  const gather = smooth(v(scene.gather));
  const lean = v(scene.lean);
  const exIn = v(scene.exIn);
  const exPulse = v(scene.exPulse);
  const exBright = v(scene.exBright);
  const boardIn = v(scene.boardIn);

  // cells pop in across the board in reading order (both halves together)
  const cellOp = (side: number, k: number) => {
    const order = (k % 3) + Math.floor(k / 3) * 3 + side * 0.5;
    const pop = clamp(cellsIn * 10.5 - order);
    const paired = QUERY.a[k] && QUERY.b[k];
    return pop * (paired ? 1 : 1 - 0.6 * pairs);
  };
  const cellGlow = (side: number, k: number) => (QUERY.a[k] && QUERY.b[k] ? pairs * (0.7 + 0.3 * Math.sin(life * 300 + k)) : 0);

  // example column positions (they gather toward the amber slot at the end)
  const exPos = (i: number) => {
    const y0 = by - float + 10 + i * 76;
    const y1 = 326 + i * 56;
    const x0 = EX - 40 * (1 - smooth(exIn)) + 14 * smooth(lean);
    const x1 = 44;
    return { x: lerp(x0, x1, gather), y: lerp(y0, y1, gather) };
  };

  // the chatbot's word stream
  const typedN = v(scene.typed);
  const dissolve = v(scene.dissolve);
  const loops = v(scene.loops);
  const chips: ReactNode[] = [];
  const arcs: ReactNode[] = [];
  CHIPS.forEach((c, i) => {
    const a = clamp((typedN - i) * 2.5) * (1 - stag(dissolve, i, WORDS_TOTAL, 6));
    if (a <= 0.01) return;
    chips.push(<WordChip key={i} x={c.x} y={c.y} word={c.word} opacity={a} />);
    if (i > 0 && loops > 0.01) {
      const x1 = c.x + c.w / 2;
      const x0 = CHIPS[0].x + CHIPS[0].w / 2;
      const depth = 9 + (x1 - x0) * 0.006;
      const newest = clamp(1 - (typedN - i - 1) * 0.8);
      arcs.push(
        <path
          key={i}
          d={`M${x1},${c.y + 19} C${x1},${c.y + 19 + depth} ${x0},${c.y + 19 + depth} ${x0},${c.y + 21}`}
          fill="none"
          stroke={WORDS}
          strokeWidth={1.6}
          strokeOpacity={a * loops * (0.3 + 0.6 * newest)}
        />,
      );
    }
  });
  PILLS.forEach((p, j) => {
    const i = CHIPS.length + j;
    const a = clamp((typedN - i) * 2.5) * (1 - stag(dissolve, i, WORDS_TOTAL, 6));
    if (a > 0.01) chips.push(<TokenPill key={`p${j}`} x={p.x} y={152} w={p.w} opacity={a} />);
  });
  if (loops > 0.01 && chips.length) {
    const x0 = CHIPS[0].x + CHIPS[0].w / 2;
    arcs.push(<path key="head" d={`M${x0 - 6},${130} l6,-9 l6,9`} fill="none" stroke={WORDS} strokeWidth={1.8} strokeOpacity={loops} />);
  }

  // bars beneath the board
  const settle = v(scene.settle);
  const barsIn = v(scene.barsIn);
  const heights = barHeights(v(scene.pass), LIST_N, settle).map(
    (h, i) => h + 0.025 * Math.sin(life * 90 + i * 0.7),
  );
  const barBase = by + 3 * S + 118;

  // clock + meter at the right edge
  const clockIn = v(scene.clockIn);
  const meterIn = v(scene.meterIn);
  const meterTicks = Math.floor(v(scene.meter) * 14 + 0.001);
  const spin = v(scene.clockSpin) * Math.PI * 2;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />


      {/* the question, once asked */}
      <Label x={640} y={72} size={38} opacity={v(scene.question)} weight={600}>
        How far past the examples?
      </Label>
      <Label x={640} y={72} size={38} opacity={v(scene.lesson)} weight={600}>
        Where does the lesson go?
      </Label>

      {/* word stream */}
      <g>
        {arcs}
        {chips}
      </g>
      <Label x={ROW_X} y={58} size={26} anchor="start" color={WORDS} opacity={v(scene.streamLabel)}>
        one word at a time
      </Label>
      <Label x={ROW_X} y={58} size={26} anchor="start" color={WORDS} opacity={v(scene.moreLabel)}>
        more words, more computing
      </Label>
      <Label x={ROW_END} y={58} size={22} anchor="end" color="#aab0ba" opacity={v(scene.chainTag)}>
        an example of written thinking
      </Label>

      {/* clock and compute meter */}
      {clockIn > 0.01 && (
        <g opacity={clockIn}>
          <circle cx={1186} cy={238} r={28} fill="#1b1e24" stroke={WORDS} strokeWidth={2.5} />
          {[0, 1, 2, 3].map((q) => (
            <path key={q} d={`M${1186 + 22 * Math.sin((q * Math.PI) / 2)},${238 - 22 * Math.cos((q * Math.PI) / 2)}L${1186 + 27 * Math.sin((q * Math.PI) / 2)},${238 - 27 * Math.cos((q * Math.PI) / 2)}`} stroke={WORDS} strokeWidth={2} />
          ))}
          <path d={`M1186,238L${1186 + 20 * Math.sin(spin)},${238 - 20 * Math.cos(spin)}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <circle cx={1186} cy={238} r={3.5} fill={INK} />
          <Label x={1186} y={194} size={22} color={WORDS}>
            waiting
          </Label>
        </g>
      )}
      {meterIn > 0.01 && (
        <g opacity={meterIn}>
          <rect x={1172} y={286} width={28} height={196} rx={6} fill="#1b1e24" stroke={WORDS} strokeWidth={1.5} />
          {Array.from({ length: meterTicks }, (_, i) => (
            <rect key={i} x={1176} y={474 - (i + 1) * 13.4} width={20} height={10} rx={2} fill={i > 9 ? colors.NEGATIVE : WORDS} />
          ))}
          <Label x={1186} y={512} size={22} color={WORDS}>
            compute
          </Label>
        </g>
      )}

      {/* the examples */}
      {[0, 1, 2].map((i) => {
        const p = exPos(i);
        const pulse = bump(clamp((exPulse - i * 0.22) / 0.56)) + bump(clamp((exPulse - 1 - i * 0.22) / 0.56));
        const link = smooth(clamp(lean * 1.3 - i * 0.15));
        return (
          <g key={i}>
            {link > 0.01 && (
              <path
                d={`M${p.x + 160},${p.y + 21} C${p.x + 200},${p.y + 21} ${bx - 50},${by + 108} ${bx - 6},${by + 108}`}
                fill="none"
                stroke={BOARD}
                strokeOpacity={0.55}
                strokeWidth={1.5}
                pathLength={1}
                strokeDasharray={`${link} 1`}
              />
            )}
            <ExamplePair x={p.x} y={p.y} s={ES} pair={EXAMPLES[i]} id={ID} opacity={smooth(exIn) * (0.85 + 0.15 * exBright)} glow={Math.max(pulse, exBright)} />
          </g>
        );
      })}
      <Label x={EX + 78} y={by - float - 14} size={28} opacity={v(scene.exLabel)}>
        3 examples
      </Label>

      {/* the amber slot the examples will need */}
      {v(scene.slot) > 0.01 && (
        <g opacity={v(scene.slot)}>
          <rect x={238} y={334} width={44} height={144} rx={10} fill={MEMORY} opacity={0.06} />
          <rect x={238} y={334} width={44} height={144} rx={10} fill="none" stroke={MEMORY} strokeWidth={2} strokeDasharray="8 7" />
          <Label x={260} y={419} size={36} color={MEMORY} weight={500}>
            ?
          </Label>
          <Label x={260} y={506} size={22} color={MEMORY}>
            what it carries
          </Label>
          <Label x={260} y={532} size={20} color={SOFT}>
            (our reading)
          </Label>
        </g>
      )}

      {/* the puzzle board */}
      <g opacity={boardIn} transform={`translate(0 ${(1 - boardIn) * 14})`}>
        {v(scene.divGlow) > 0.01 && (
          <rect x={bx + 3 * S - 8} y={by - 8} width={S + 16} height={3 * S + 16} rx={10} fill={BOARD} opacity={0.16 * v(scene.divGlow)} />
        )}
        <PuzzleBoard x={bx} y={by} s={S} pair={QUERY} id={ID} cellOpacity={cellOp} glow={cellGlow} />
        {/* threads joining the cells colored in both halves, and on into the answer */}
        {threads > 0.01 &&
          PAIRS.map((k, j) => {
            const a = boardCell(bx, by, S, 0, k);
            const b = boardCell(bx, by, S, 1, k);
            const r = Math.floor(k / 3);
            const c = k % 3;
            const t = { x: ax + c * S + S / 2, y: by + r * S + S / 2 };
            const lift = 30;
            const d = `M${a.x},${a.y} C${a.x + 60},${a.y - lift} ${b.x - 60},${b.y - lift} ${b.x},${b.y} S${t.x - 60},${t.y - lift} ${t.x},${t.y}`;
            const u = clamp(threads * 1.3 - j * 0.15);
            return (
              <g key={k}>
                <path d={d} fill="none" stroke={THINK} strokeOpacity={0.25} strokeWidth={9} pathLength={1} strokeDasharray={`${u} 1`} strokeLinecap="round" />
                <path d={d} fill="none" stroke="#c9fff8" strokeWidth={2.5} pathLength={1} strokeDasharray={`${u} 1`} strokeLinecap="round" />
              </g>
            );
          })}
      </g>
      <Label x={bx + 7 * S} y={by - 18} size={22} anchor="end" color="#aab0ba" opacity={v(scene.illus) * boardIn * (1 - v(scene.ask))}>
        an example
      </Label>
      {/* once its answer is "?", the puzzle is the question, not an example */}
      <Label x={bx + 7 * S} y={by - 18} size={22} anchor="end" color="#aab0ba" opacity={v(scene.illus) * boardIn * v(scene.ask)}>
        question
      </Label>

      {/* the answer */}
      {v(scene.ansIn) > 0.01 && (
        <g>
          <g opacity={v(scene.ansIn)}>
            <path d={`M${bx + 7 * S + 12},${by + 1.5 * S}h${GAP - 26}`} stroke={BOARD} strokeOpacity={0.6} strokeWidth={2.5} />
            <path d={`M${ax - 16},${by + 1.5 * S - 8}l8,8l-8,8`} stroke={BOARD} strokeOpacity={0.6} strokeWidth={2.5} fill="none" />
          </g>
          <AnswerBoard
            x={ax}
            y={by}
            s={S}
            bits={ANS}
            id={ID}
            lit={v(scene.ansLit)}
            opacity={v(scene.ansIn)}
            ask={v(scene.ask)}
            glow={(k) => (ANS[k] ? ansGlow : 0)}
          />
        </g>
      )}
      <Label x={ax + 1.5 * S} y={by + 3 * S + 44} size={28} color={RIGHT} opacity={v(scene.bothLabel)}>
        colored in both
      </Label>
      <Label x={ax + 1.5 * S} y={by + 3 * S + 44} size={28} color={THINK} opacity={v(scene.noWords)}>
        no words in between
      </Label>

      {/* ARC */}
      <Label x={bx + (7 * S + GAP + 3 * S) / 2} y={by + 3 * S + 108} size={104} weight={700} spacing={10} opacity={v(scene.arc)}>
        ARC
      </Label>
      <Label x={bx + (7 * S + GAP + 3 * S) / 2} y={by + 3 * S + 152} size={30} weight={500} color="#c3c9d3" opacity={v(scene.arc)}>
        Abstraction and Reasoning Corpus
      </Label>

      {/* the silent bars */}
      <ThinkingBars cx={bx + 3.5 * S} base={barBase} width={440} maxH={96} heights={heights} id={ID} opacity={smooth(barsIn)} grow={barsIn} />
      <Label x={bx + 3.5 * S} y={barBase + 40} size={28} color={THINK} opacity={v(scene.listLabel) * smooth(barsIn)}>
        a list of numbers
      </Label>
      {v(scene.lock) > 0.01 && (
        <g>
          <Padlock x={bx + 3.5 * S + 252} y={barBase - 30} s={v(scene.lock)} color={BOARD} />
          <Label x={bx + 3.5 * S + 282} y={barBase - 20} size={26} anchor="start" color={BOARD} opacity={clamp(v(scene.lock))}>
            not retrained
          </Label>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
