// The Runbook Remembers, chapter 1: a clean four-station plan is buried by a rising grey trace, then lifted back out
// as a crisp board with one amber pointer and a run's own ledger card.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_LIT,
  Arrow,
  BLUE,
  BOARD_FULL,
  BOARD_LEFT,
  CastDefs,
  Cross,
  DIM,
  BoardPanel,
  GREEN,
  GREEN_LIT,
  LEDGER_RIGHT,
  RowText,
  Label,
  LedgerCard,
  PHASES,
  Pointer,
  RED,
  RED_LIT,
  SOFT,
  Scribbles,
  Station,
  TRACE,
  TRACE_ROW_H,
  Tag,
  Trace,
  bump,
  clamp01,
  hash,
  lerp,
  lerpRect,
  mono,
  rectAt,
  smooth,
} from './cast';
import type { Rect } from './cast';

const voice = voiceTrack(recording);
const UID = 'statem-durable-runbooks-1';
const SCROLL_RATE = 3; // trace rows per second, all chapter
const scrollAt = (t: number) => t * SCROLL_RATE;

// the plan buried as a thin thread near the top
const THREAD_Y = 98;
const THIN = PHASES.map((_, i) => rectAt(205 + 290 * i, THREAD_Y, 120, 10));
const TRACE_X0 = 70;
const TRACE_X1 = 1210;

// the four kinds of trace line, each tagged on the word that names it, then riding up with the scroll
const KINDS = [
  { word: 'Commands', text: 'command', x: 150, w: 260 },
  { word: 'observations', text: 'observation', x: 470, w: 300 },
  { word: 'retries', text: 'retry', x: 820, w: 180 },
  { word: 'repairs', text: 'repair', x: 300, w: 220 },
];
const TAG_START_Y = 565;

// three notes that each once looked current (an example)
const NOTES = ['progress: step 2', 'progress: step 3', 'progress: step 2 again'];
const NOTE = { x: 560, w: 420, h: 62, y0: 205, gap: 92 };

// the ledger rows
const L = LEDGER_RIGHT;
const ROW_H = 70;
const HEAD_H = 58;
const rowY = (i: number) => L.y + HEAD_H + ROW_H * i;

// the query card under the pointer
const Q = { x: 190, y: 336, w: 380, head: 44 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const scroll = tl.channel('scroll', 0);
  const life = tl.channel('life', 0);

  const line = tl.channel('line', 0); // the long run, drawn across
  const named = tl.channel('named', 0); // 0..4 stations popped out of it, 5 = all settled
  const planTag = tl.channel('planTag', 0);

  const traceTop = tl.channel('traceTop', 740);
  const traceDim = tl.channel('traceDim', 1);
  const traceName = tl.channel('traceName', 0);
  const kinds = tl.channel('kinds', 0); // 0..4 tags, as a count
  const kindsOut = tl.channel('kindsOut', 0);
  const bury = tl.channel('bury', 0); // 0 board → 1 thread
  const rebuild = tl.channel('rebuild', 0); // thread → board again

  const loop = tl.channel('loop', 0);
  const notes = tl.channel('notes', 0);
  const glow = tl.channel('glow', 0);
  const allCur = tl.channel('allCur', 0);
  const notesOut = tl.channel('notesOut', 0);

  const lens = tl.channel('lens', 0); // 0..1 sweep
  const lensOn = tl.channel('lensOn', 0);
  const guess = tl.channel('guess', 0); // card on
  const qs = tl.channel('qs', 0); // 0..3 questions
  const drift = tl.channel('drift', 0); // questions → one wrong answer
  const truth = tl.channel('truth', 0);
  const wobble = tl.channel('wobble', 0);
  const guessOut = tl.channel('guessOut', 0);

  const names = tl.channel('names', 0);
  const arrows = tl.channel('arrows', 0);
  const yamlTag = tl.channel('yamlTag', 0);
  const skip = tl.channel('skip', 0);
  const skipX = tl.channel('skipX', 0);
  const skipOut = tl.channel('skipOut', 0);
  const staticTag = tl.channel('staticTag', 0);

  const slide = tl.channel('slide', 0); // full board → left, ledger in
  const rows = tl.channel('rows', 0); // 0..4
  const ptr = tl.channel('ptr', 0); // pointer on
  const ptrAt = tl.channel('ptrAt', 0); // station index
  const flip = tl.channel('flip', 0); // prepare → execute row flip
  const flicker = tl.channel('flicker', 0);
  const sparks = tl.channel('sparks', 0);
  const noiseNote = tl.channel('noiseNote', 0);

  const query = tl.channel('query', 0);
  const qRows = tl.channel('qRows', 0);
  const nextLit = tl.channel('nextLit', 0);

  const free = tl.channel('free', 0);
  const freeName = tl.channel('freeName', 0);
  const owns = tl.channel('owns', 0);

  const D = voice.duration;
  tl.tween(scroll, scrollAt(D), { at: 0, dur: D, ease: ease.linear });
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 352, k: 1.02 }, { at: 0, dur: 7, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: 8.2, dur: 6, ease: ease.move });

  // line 0 — the plan, station by station
  tl.tween(line, 1, { at: 0.05, dur: 2.6, ease: ease.draw });
  tl.tween(planTag, 1, { at: voice.on(0, 'plan'), dur: 0.5, ease: ease.enter });
  tl.tween(named, 1, { at: voice.on(0, 'prepare') - 0.05, dur: 0.55, ease: ease.pop });
  tl.tween(named, 2, { at: voice.on(0, 'execute') - 0.05, dur: 0.55, ease: ease.pop });
  tl.tween(named, 3, { at: voice.on(0, 'verify') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(named, 4, { at: voice.on(0, 'hand') - 0.05, dur: 0.55, ease: ease.pop });
  tl.tween(named, 5, { at: voice.end(0) + 0.3, dur: 0.8, ease: ease.move });

  // line 1 — the trace rises and buries the plan
  tl.tween(planTag, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(traceTop, 470, { at: voice.on(1, 'execution'), dur: 1.6, ease: ease.enter });
  tl.tween(traceTop, 330, { at: voice.on(1, 'Commands'), dur: 3.2, ease: ease.linear });
  tl.tween(traceTop, 122, { at: voice.on(1, 'keep'), dur: 3.6, ease: ease.move });
  tl.tween(kinds, 1, { at: voice.on(1, 'Commands'), dur: 0.45, ease: ease.enter });
  tl.tween(kinds, 2, { at: voice.on(1, 'observations'), dur: 0.45, ease: ease.enter });
  tl.tween(kinds, 3, { at: voice.on(1, 'retries'), dur: 0.45, ease: ease.enter });
  tl.tween(kinds, 4, { at: voice.on(1, 'repairs'), dur: 0.45, ease: ease.enter });
  tl.tween(bury, 1, { at: voice.on(1, 'compact'), dur: 2.4, ease: ease.move });
  tl.tween(kindsOut, 1, { at: voice.end(1) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(traceName, 1, { at: voice.on(2, 'trace') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(traceName, 0, { at: voice.on(4, 'moves'), dur: 0.5, ease: ease.move });

  // line 2 — loops, and three notes that each looked current
  tl.tween(loop, 1, { at: voice.on(2, 'Loops') - 0.05, dur: 1.1, ease: ease.draw });
  tl.tween(notes, 1, { at: voice.on(2, 'Several'), dur: 1.4, ease: ease.linear });
  tl.tween(glow, 1, { at: voice.on(2, 'each'), dur: 1.0, ease: ease.linear });
  tl.tween(allCur, 1, { at: voice.on(2, 'looked'), dur: 0.5, ease: ease.enter });
  tl.tween(notesOut, 1, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(loop, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });

  // line 3 — the agent rebuilds state from the trace, and the rebuild drifts
  tl.tween(lensOn, 1, { at: voice.on(3, 'agent'), dur: 0.5, ease: ease.enter });
  tl.tween(lens, 1, { at: voice.on(3, 'reconstruct') - 0.1, dur: 3.0, ease: ease.move });
  tl.tween(guess, 1, { at: voice.on(3, 'reconstruct'), dur: 0.5, ease: ease.enter });
  tl.tween(qs, 1, { at: voice.on(3, 'mutable'), dur: 0.4, ease: ease.enter });
  tl.tween(qs, 2, { at: voice.on(3, 'state'), dur: 0.4, ease: ease.enter });
  tl.tween(qs, 3, { at: voice.on(3, 'append'), dur: 0.4, ease: ease.enter });
  tl.tween(lensOn, 0, { at: voice.after(3, 'history') + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(drift, 1, { at: voice.on(3, 'That'), dur: 0.7, ease: ease.move });
  tl.tween(truth, 1, { at: voice.on(3, 'reconstruction'), dur: 0.6, ease: ease.enter });
  tl.tween(wobble, 1, { at: voice.on(3, 'drift') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(wobble, 0, { at: voice.at(4) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(guessOut, 1, { at: voice.on(4, 'moves') - 0.1, dur: 0.6, ease: ease.move });

  // line 4 — truth leaves the trace: the thread grows back into the board
  tl.tween(rebuild, 1, { at: voice.on(4, 'moves'), dur: 1.9, ease: ease.move });
  tl.tween(traceTop, 478, { at: voice.on(4, 'moves'), dur: 2.0, ease: ease.move });
  tl.tween(traceDim, 0.42, { at: voice.on(4, 'moves'), dur: 2.0, ease: ease.move });
  tl.tween(yamlTag, 1, { at: voice.on(4, 'shared'), dur: 0.5, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(4, 'names') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(arrows, 1, { at: voice.on(4, 'only') - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(skip, 1, { at: voice.on(4, 'transitions'), dur: 0.7, ease: ease.draw });
  tl.tween(skipX, 1, { at: voice.after(4, 'between'), dur: 0.4, ease: ease.enter });

  // line 5 — the runbook stays static; each run keeps its own ledger
  tl.tween(staticTag, 1, { at: voice.on(5, 'stays') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(skipOut, 1, { at: voice.on(5, 'static') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(staticTag, 0, { at: voice.on(5, 'separate') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(slide, 1, { at: voice.on(5, 'separate'), dur: 1.2, ease: ease.move });
  tl.tween(rows, 1, { at: voice.on(5, 'current') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ptr, 1, { at: voice.on(5, 'current') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 2, { at: voice.on(5, 'entry') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 3, { at: voice.on(5, 'specification') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 4, { at: voice.on(5, 'history') - 0.05, dur: 0.5, ease: ease.enter });

  // line 6 — one pointer moves; the noise stays noise
  tl.tween(ptrAt, 1, { at: voice.on(6, 'one') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(flip, 1, { at: voice.on(6, 'pointer'), dur: 0.6, ease: ease.move });
  tl.tween(flicker, 1, { at: voice.on(6, 'old') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(traceDim, 0.75, { at: voice.on(6, 'old') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sparks, 1, { at: voice.on(6, 'noise'), dur: 3.6, ease: ease.linear });
  tl.tween(noiseNote, 1, { at: voice.on(6, 'no'), dur: 0.5, ease: ease.enter });
  tl.tween(flicker, 0.25, { at: voice.end(6) + 0.6, dur: 1.0, ease: ease.move });
  tl.tween(traceDim, 0.42, { at: voice.end(6) + 0.6, dur: 1.0, ease: ease.move });
  tl.tween(noiseNote, 0, { at: voice.at(7) + 0.8, dur: 0.5, ease: ease.move });

  // line 7 — ask where the run is; the record answers
  tl.tween(yamlTag, 0, { at: voice.at(7) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(query, 1, { at: voice.on(7, 'current') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(qRows, 1, { at: voice.on(7, 'active') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(qRows, 2, { at: voice.on(7, 'exit') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(qRows, 3, { at: voice.on(7, 'legal') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(nextLit, 1, { at: voice.on(7, 'legal') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(traceDim, 0.3, { at: voice.on(7, 'remember'), dur: 1.2, ease: ease.move });

  // line 8 — free inside the phase; the record owns the place
  tl.tween(query, 0, { at: voice.at(8) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(nextLit, 0, { at: voice.at(8) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(free, 1, { at: voice.on(8, 'free') - 0.05, dur: 1.2, ease: ease.enter });
  tl.tween(freeName, 1, { at: voice.on(8, 'free') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(owns, 1, { at: voice.on(8, 'position') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(owns, 2, { at: voice.on(8, 'obligations') - 0.05, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, scroll, life, line, named, planTag, traceTop, traceDim, traceName, kinds, kindsOut, bury, rebuild,
    loop, notes, glow, allCur, notesOut, lens, lensOn, guess, qs, drift, truth, wobble, guessOut, names, arrows,
    yamlTag, skip, skipX, skipOut, staticTag, slide, rows, ptr, ptrAt, flip, flicker, sparks, noiseNote, query,
    qRows, nextLit, free, freeName, owns,
  };
}
const scene = buildScene();
const KIND_T = KINDS.map((k) => voice.on(1, k.word));

/** where each station is right now */
function stationRects(bury: number, rebuild: number, slide: number): Rect[] {
  return PHASES.map((_, i) => {
    const full = lerpRect(BOARD_FULL[i], BOARD_LEFT[i], slide);
    if (rebuild > 0) return lerpRect(THIN[i], full, rebuild);
    return lerpRect(BOARD_FULL[i], THIN[i], bury);
  });
}

/** a station growing out of the run line */
const grown = (r: Rect, u: number): Rect => {
  const h = Math.max(6, r.h * u);
  const w = r.w * (0.55 + 0.45 * u);
  return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h };
};

function LedgerRow({ i, p, children }: { i: number; p: number; children?: ReactNode }) {
  if (p <= 0.004) return null;
  return (
    <g opacity={p} transform={`translate(${(1 - p) * 24},0)`} data-row={i}>
      {children}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const scroll = s.get(scene.scroll);
  const lineP = s.get(scene.line);
  const named = s.get(scene.named);
  const bury = s.get(scene.bury);
  const rebuild = s.get(scene.rebuild);
  const slide = s.get(scene.slide);
  const traceTop = s.get(scene.traceTop);
  const traceDim = s.get(scene.traceDim);
  const names = s.get(scene.names);
  const arrows = s.get(scene.arrows);
  const rects = stationRects(bury, rebuild, slide);
  const buried = rebuild > 0 ? 1 - rebuild : bury;
  const t = s.get(scene.life);

  // stations: before the rebuild they carry names from line 0; after it, names come back on "names the phases"
  const firstLife = rebuild <= 0;
  const stationOpacity = (i: number) => (firstLife ? clamp01(named - i) : 1) * lerp(1, 0.75, buried);
  const nameOpacity = (i: number) => (firstLife ? clamp01(named - i) * (1 - clamp01(bury * 2.5)) : clamp01(names * 4.2 - i * 1.05));
  const litOf = (i: number) => (firstLife ? clamp01(named - i) * (1 - clamp01(named - i - 1)) * (1 - bury) : 0);

  // the run line in chapter 0 and the thread when buried
  const lineY = lerp(300, THREAD_Y, smooth(bury));
  const lineX1 = lerp(80, 1200, lineP);
  const threadOp = firstLife ? 1 : 1 - rebuild;

  const ptrOn = s.get(scene.ptr);
  const ptrAt = s.get(scene.ptrAt);
  const pr = lerpRect(rects[0], rects[1], ptrAt);
  const prLifted: Rect = { ...pr, y: pr.y - bump(ptrAt) * 26 };
  const flip = s.get(scene.flip);
  const rowsN = s.get(scene.rows);
  const ledgerIn = smooth(slide * 1.25 - 0.25);
  const ledgerR: Rect = { ...L, x: L.x + (1 - ledgerIn) * 420 };

  // trace rectangle
  const traceR: Rect = { x: TRACE_X0, y: traceTop, w: TRACE_X1 - TRACE_X0, h: Math.max(0, 650 - traceTop) };
  const kindsN = s.get(scene.kinds);
  const kindsOut = s.get(scene.kindsOut);

  // notes
  const notesP = s.get(scene.notes);
  const glowP = s.get(scene.glow);
  const notesOut = s.get(scene.notesOut);
  const loopP = s.get(scene.loop);

  // lens and guess
  const lensP = s.get(scene.lens);
  const lensOn = s.get(scene.lensOn);
  const lensY = lerp(200, 440, lensP);
  const lensX = 300 + Math.sin(lensP * Math.PI * 2.2) * 110;
  const guessP = s.get(scene.guess);
  const guessOut = s.get(scene.guessOut);
  const qs = s.get(scene.qs);
  const drift = s.get(scene.drift);
  const truth = s.get(scene.truth);
  const wob = s.get(scene.wobble);
  const guessOp = guessP * (1 - guessOut);
  const tilt = wob * Math.sin(t * 13) * 3.2;

  const skipP = s.get(scene.skip);
  const skipX = s.get(scene.skipX);
  const skipOut = s.get(scene.skipOut);
  const query = s.get(scene.query);
  const qRows = s.get(scene.qRows);
  const nextLit = s.get(scene.nextLit);
  const free = s.get(scene.free);
  const owns = s.get(scene.owns);
  const sparks = s.get(scene.sparks);

  // the arrows between stations
  const arrowP = (i: number) => (firstLife ? clamp01(named - i - 1) * (1 - clamp01(bury * 3)) : clamp01(arrows * 3.6 - i * 1.2));

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />

      {/* the clean board the runbook is lifted onto */}
      <BoardPanel r={{ x: rects[0].x - 18, y: rects[0].y - 30, w: rects[3].x + rects[3].w - rects[0].x + 36, h: rects[0].h + 60 }} uid={UID} opacity={firstLife ? 0 : smooth(rebuild * 2 - 1)} />

      {/* the plan, sketched along the run line before each station is named */}
      {firstLife &&
        BOARD_FULL.map((r, i) => {
          const sk = clamp01((lineX1 - r.x) / r.w);
          const op = sk * (1 - clamp01(named - i));
          if (op <= 0.004) return null;
          return (
            <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={22} fill={GREEN} fillOpacity={0.08 * op} stroke={GREEN_LIT} strokeOpacity={0.55 * op} strokeWidth={2} strokeDasharray="10 8" />
          );
        })}

      {/* the run line, the thread it becomes */}
      {threadOp > 0.004 && lineP > 0 && (
        <g opacity={threadOp}>
          <line
            x1={80}
            x2={lineX1}
            y1={lineY}
            y2={lineY}
            stroke={GREEN_LIT}
            strokeOpacity={lerp(0.85, 0.7, bury)}
            strokeWidth={lerp(5, 3, bury)}
            strokeLinecap="round"
          />
          {named < 0.5 && lineP > 0 && <circle cx={lineX1} cy={lineY} r={7} fill={GREEN_LIT} opacity={1 - named * 2} />}
        </g>
      )}

      {/* the stations */}
      {rects.map((r, i) => (
        <Station
          key={i}
          r={firstLife ? grown(r, clamp01(named - i)) : r}
          uid={UID}
          name={PHASES[i]}
          nameOpacity={nameOpacity(i)}
          opacity={stationOpacity(i)}
          lit={Math.max(litOf(i), i === 2 ? nextLit * 0.9 : 0)}
          fontSize={slide > 0.5 ? 28 : 32}
        />
      ))}
      {rects.slice(0, 3).map((r, i) => {
        const n = rects[i + 1];
        const live = i === 1 && nextLit > 0;
        return (
          <Arrow
            key={i}
            x1={r.x + r.w + 10}
            y1={r.y + r.h / 2}
            x2={n.x - 10}
            y2={n.y + n.h / 2}
            p={arrowP(i)}
            width={live ? 4 + nextLit * 3 : 4}
            color={live ? '#c9ffc9' : GREEN_LIT}
          />
        );
      })}

      {/* free work inside execute */}
      {free > 0 && <Scribbles r={{ x: rects[1].x + 10, y: rects[1].y + 8, w: rects[1].w - 20, h: rects[1].h - 16 }} uid={UID} t={t * 0.9} p={free} opacity={0.85} />}
      <Label x={rects[1].x + rects[1].w / 2} y={rects[1].y + rects[1].h + 64} text="free inside a phase" size={28} color={GREEN_LIT} opacity={s.get(scene.freeName)} />

      {/* the skip that isn't allowed */}
      {skipP > 0 && (
        <g opacity={1 - skipOut}>
          <path
            d={`M${rects[0].x + rects[0].w / 2},${rects[0].y - 8} C${rects[0].x + 200},${rects[0].y - 150} ${rects[3].x - 120},${rects[3].y - 150} ${rects[3].x + rects[3].w / 2},${rects[3].y - 8}`}
            fill="none"
            stroke={DIM}
            strokeWidth={4}
            strokeDasharray={`${skipP * 1200} 2000`}
            strokeLinecap="round"
          />
          <Cross x={640} y={rects[0].y - 102} size={46} p={skipX} />
          <Label x={680} y={rects[0].y - 92} text="not allowed" size={28} color={RED_LIT} anchor="start" opacity={skipX} />
        </g>
      )}

      {/* the trace */}
      {traceR.h > 2 && (
        <g>
          <rect x={traceR.x - 30} y={traceR.y - 18} width={traceR.w + 60} height={traceR.h + 60} rx={24} fill="#0b0d11" fillOpacity={0.78 * lerp(1, 0.3, 1 - traceDim)} />
          <Trace r={traceR} uid={UID} scroll={scroll} opacity={traceDim} flicker={s.get(scene.flicker)} maskId={`${UID}-traceMask`} />
          <Label x={traceR.x + 10} y={traceR.y + 4} text="the trace" size={26} color={TRACE} anchor="start" opacity={s.get(scene.traceName)} halo />
        </g>
      )}

      {/* the four kinds of trace line, riding up */}
      {KINDS.map((k, i) => {
        const p = clamp01(kindsN - i);
        if (p <= 0) return null;
        const y = TAG_START_Y - (scroll - scrollAt(KIND_T[i])) * TRACE_ROW_H;
        const op = p * (1 - kindsOut) * clamp01((y - traceTop - 10) / 30);
        if (op <= 0.004) return null;
        return (
          <g key={i} opacity={op}>
            <rect x={k.x} y={y - 4} width={k.w * p} height={9} rx={4} fill="#e8ebef" />
            <Label x={k.x + k.w + 14} y={y + 10} text={k.text} size={28} weight={650} color="#e8ebef" anchor="start" halo />
          </g>
        );
      })}

      {/* loops */}
      {loopP > 0 && (
        <g opacity={clamp01(loopP * 3) * (1 - notesOut)}>
          <path
            d="M 300 250 C 470 250 470 450 300 450 C 130 450 130 250 300 250"
            fill="none"
            stroke="#e4e7eb"
            strokeWidth={4}
            strokeDasharray={`${loopP * 700} 900`}
            strokeLinecap="round"
          />
          {[0, 1, 2].map((k) => {
            const u = (t * 0.32 + k / 3) % 1;
            const a = u * Math.PI * 2 - Math.PI / 2;
            return <circle key={k} cx={300 + Math.cos(a) * 128} cy={350 + Math.sin(a) * 100} r={7} fill="#e4e7eb" opacity={loopP} />;
          })}
          <Label x={300} y={362} text="loop" size={30} color="#e4e7eb" halo />
        </g>
      )}

      {/* three notes that each looked current */}
      {notesP > 0 && notesOut < 1 &&
        NOTES.map((n, i) => {
          const p = clamp01(notesP * 3.2 - i * 1.05);
          const gl = clamp01(glowP * 3.2 - i * 1.05);
          if (p <= 0) return null;
          const y = NOTE.y0 + NOTE.gap * i + (1 - p) * 30 - notesOut * 20;
          return (
            <g key={i} opacity={p * (1 - notesOut)}>
              {gl > 0 && <rect x={NOTE.x - 10} y={y - 10} width={NOTE.w + 20} height={NOTE.h + 20} rx={18} fill="none" stroke="#ffffff" strokeOpacity={0.35 * gl * (0.75 + 0.25 * Math.sin(t * 3 + i))} strokeWidth={8} />}
              <rect x={NOTE.x} y={y} width={NOTE.w} height={NOTE.h} rx={12} fill="#2a2e35" stroke="#9aa0a9" strokeOpacity={0.6} strokeWidth={1.5} />
              <Label x={NOTE.x + 22} y={y + 40} text={n} size={27} weight={600} family={mono} color="#e6e8eb" anchor="start" />
            </g>
          );
        })}
      <Label x={NOTE.x + NOTE.w / 2} y={NOTE.y0 + NOTE.gap * 3 + 26} text="all looked current" size={30} color="#ffffff" opacity={s.get(scene.allCur) * (1 - notesOut)} halo />
      <Tag x={NOTE.x + NOTE.w} y={NOTE.y0 - 34} text="an example" anchor="end" opacity={clamp01(notesP * 3) * (1 - notesOut)} />

      {/* the agent's lens */}
      {lensOn > 0 && (
        <g opacity={lensOn}>
          <line x1={lensX + 52} y1={lensY + 52} x2={lensX + 96} y2={lensY + 96} stroke="#c9ced6" strokeWidth={12} strokeLinecap="round" />
          <circle cx={lensX} cy={lensY} r={72} fill="#ffffff" fillOpacity={0.07} stroke="#e6e9ee" strokeWidth={6} />
          <circle cx={lensX} cy={lensY} r={64} fill="none" stroke="#ffffff" strokeOpacity={0.25} strokeWidth={2} />
          <Label x={lensX + 86} y={lensY + 10} text="agent" size={28} color="#e6e9ee" anchor="start" halo />
        </g>
      )}

      {/* the card the agent rebuilds */}
      {guessOp > 0.004 && (
        <g opacity={guessOp} transform={`rotate(${tilt}, 1000, 320)`}>
          <rect x={820} y={190} width={360} height={260} rx={20} fill="#23272e" stroke={wob > 0 ? RED : '#a3a9b2'} strokeOpacity={0.6 + wob * 0.4} strokeWidth={2 + wob * 3} />
          {['done?', 'failed?', 'remains?'].map((q, i) => {
            const p = clamp01(qs - i) * (1 - drift);
            return <Label key={q} x={860} y={262 + i * 68} text={q} size={34} weight={650} color="#e8ebef" anchor="start" opacity={p} />;
          })}
          <Label x={1000} y={300} text="guess:" size={30} color={DIM} opacity={drift} />
          <Label x={1000} y={366} text="verify" size={52} weight={750} color={wob > 0 ? RED_LIT : '#ffffff'} opacity={drift} />
        </g>
      )}
      {/* where the guess points and where the truth is, on the buried thread */}
      {drift > 0 && guessOp > 0.004 && (
        <g opacity={guessOp}>
          <circle cx={785} cy={THREAD_Y} r={26} fill="none" stroke={RED_LIT} strokeWidth={4} strokeDasharray="6 5" opacity={drift} />
          <line x1={785} y1={THREAD_Y + 28} x2={900} y2={190} stroke={RED_LIT} strokeWidth={2.5} strokeDasharray="6 6" opacity={drift} />
        </g>
      )}
      {truth > 0 && guessOp > 0.004 && (
        <g opacity={truth * guessOp}>
          <circle cx={495} cy={THREAD_Y} r={26} fill="none" stroke={AMBER} strokeWidth={4} strokeDasharray="5 5" />
          <Label x={495} y={THREAD_Y + 72} text="truth: execute" size={30} color={AMBER_LIT} halo />
        </g>
      )}

      {/* a plan */}
      <Tag x={BOARD_FULL[0].x} y={BOARD_FULL[0].y - 52} text="a plan" anchor="start" size={26} color={GREEN_LIT} opacity={s.get(scene.planTag)} />
      {/* runbook.yaml and its clamp */}
      <Tag x={rects[0].x} y={rects[0].y + rects[0].h + 44} text="runbook.yaml" anchor="start" size={24} color={GREEN_LIT} family={mono} opacity={s.get(scene.yamlTag)} />
      {(() => {
        const st = s.get(scene.staticTag);
        if (st <= 0) return null;
        return (
          <g transform={`translate(0, ${(1 - Math.min(1, st)) * -30})`}>
            <Tag x={rects[0].x + 222} y={rects[0].y + rects[0].h + 44} text="static · versioned" anchor="start" size={24} color={SOFT} opacity={clamp01(st)} />
          </g>
        );
      })()}

      {/* the ledger */}
      {ledgerIn > 0.004 && (
        <LedgerCard r={ledgerR} uid={UID} title="one run" opacity={ledgerIn} rows={4} rowH={ROW_H} headH={HEAD_H} glow={clamp01(owns) * (0.7 + 0.3 * Math.sin(t * 2.4))}>
          <g transform={`translate(${ledgerR.x - L.x},0)`}>
            <LedgerRow i={0} p={clamp01(rowsN)}>
              <clipPath id={`${UID}-flip`}>
                <rect x={L.x + 16} y={rowY(0) + 8} width={L.w - 32} height={ROW_H - 14} />
              </clipPath>
              <g clipPath={`url(#${UID}-flip)`}>
                <RowText x={L.x + 24} y={rowY(0) + 46 - flip * 40} k="phase" v="prepare" opacity={1 - flip} />
                <RowText x={L.x + 24} y={rowY(0) + 86 - flip * 40} k="phase" v="execute" opacity={flip} />
              </g>
              <circle cx={L.x + L.w - 34} cy={rowY(0) + 38} r={9} fill={AMBER} />
            </LedgerRow>
            <LedgerRow i={1} p={clamp01(rowsN - 1)}>
              <RowText x={L.x + 24} y={rowY(1) + 46} k="entry" v="one visit to a phase" italic opacity={1 - flip} />
              <RowText x={L.x + 24} y={rowY(1) + 46} k="entry" v="e3a1" opacity={flip} />
              <Tag x={L.x + L.w - 22} y={rowY(1) + 37} text="made-up id" anchor="end" size={20} color="#5d6676" fill="rgba(0,0,0,0.04)" opacity={flip} />
            </LedgerRow>
            <LedgerRow i={2} p={clamp01(rowsN - 2)}>
              <RowText x={L.x + 24} y={rowY(2) + 46} k="spec" v="path + hash" />
            </LedgerRow>
            <LedgerRow i={3} p={clamp01(rowsN - 3)}>
              <RowText x={L.x + 24} y={rowY(3) + 46} k="history" v="" />
              {[0, 1, 2, 3, 4].map((k) => (
                <rect key={k} x={L.x + 128 + k * 32} y={rowY(3) + 30} width={22} height={14} rx={4} fill={BLUE} opacity={0.35 + 0.13 * k} />
              ))}
            </LedgerRow>
          </g>
        </LedgerCard>
      )}
      <Label x={L.x + L.w / 2} y={L.y + 4 * ROW_H + HEAD_H + 56} text="the record owns the place" size={26} color={AMBER_LIT} opacity={clamp01(owns)} />
      <Label x={L.x + L.w / 2} y={L.y + 4 * ROW_H + HEAD_H + 94} text="and what's owed" size={26} color="#ffb3a1" opacity={clamp01(owns - 1)} />

      {/* the pointer */}
      {ptrOn > 0 && <Pointer r={prLifted} uid={UID} opacity={ptrOn} pulse={0.5 + 0.5 * Math.sin(t * 2)} />}

      {/* noise that never reaches the board */}
      {sparks > 0 && sparks < 1 &&
        Array.from({ length: 9 }, (_, k) => {
          const u = clamp01(sparks * 1.6 - (k / 9) * 0.6);
          if (u <= 0 || u >= 1) return null;
          const x = 180 + hash(k * 4.3) * 900;
          const y = 560 - u * (90 + hash(k) * 60);
          return <rect key={k} x={x} y={y} width={18 + hash(k * 2) * 40} height={5} rx={2.5} fill="#d2d6dc" opacity={bump(u) * 0.9} />;
        })}
      <Label x={640} y={456} text="noise doesn't move the pointer" size={28} color={SOFT} opacity={s.get(scene.noiseNote)} halo />

      {/* the query: where am I? */}
      {query > 0.004 && (
        <g opacity={clamp01(query * 1.6)}>
          <g transform={`translate(0, ${Q.y}) scale(1, ${query}) translate(0, ${-Q.y})`}>
            <rect x={Q.x} y={Q.y} width={Q.w} height={Q.head + 3 * 38 + 14} rx={14} fill="#1c2330" stroke="#7d8aa0" strokeWidth={1.5} />
            <path d={`M${rects[1].x + rects[1].w / 2 - 12},${Q.y} L${rects[1].x + rects[1].w / 2},${Q.y - 14} L${rects[1].x + rects[1].w / 2 + 12},${Q.y} Z`} fill="#7d8aa0" />
            <Label x={Q.x + 20} y={Q.y + 31} text="ask: where am I?" size={26} weight={700} color="#ffffff" anchor="start" />
            <line x1={Q.x} x2={Q.x + Q.w} y1={Q.y + Q.head} y2={Q.y + Q.head} stroke="#7d8aa0" strokeOpacity={0.6} />
          </g>
          {['prompt', 'exit checks', 'next: verify'].map((r, i) => {
            const p = clamp01(qRows - i) * clamp01(query * 2 - 1);
            const y = Q.y + Q.head + 30 + i * 38;
            return (
              <g key={r} opacity={p}>
                <circle cx={Q.x + 26} cy={y - 8} r={6} fill={i === 2 ? GREEN_LIT : '#b9c3d3'} />
                <Label x={Q.x + 44} y={y} text={r} size={26} color={i === 2 ? GREEN_LIT : SOFT} anchor="start" />
              </g>
            );
          })}
          <Tag x={Q.x + Q.w - 14} y={Q.y + Q.head + 30 + 2 * 38 - 8} text="an example" anchor="end" size={20} opacity={clamp01(qRows - 2)} />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
