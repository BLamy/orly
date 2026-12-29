// React Server Components, chapter 3: the customs gate — one big scanner arch over a belt; values ride in whole from
// the server and come out as text; functions and class instances are stopped; the Counter crosses as a reference.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Arch, C, CastDefs, CodeIcon, Cross, FONT, FileCard, FlightText, Halo, Padlock, Pill, TEXT, Txt, clamp01, lerp, monoW, seg } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'react-server-components-3';

// --- layout ---------------------------------------------------------------------------------------------------------
const BELT_Y = 462;
const ARCH = { x: 610, foot: BELT_Y, w: 280, h: 330 };
const X0 = 150; // where travellers appear
const X_IN = ARCH.x; // the middle of the arch
const X1 = 1150; // into the browser
const BRW = { x: 1088, y: 334, w: 150, h: 128 };
const TAPE = { x: 780, y: 118, w: 452 };
const ROW_Y = (k: number) => TAPE.y + 50 + k * 46;

/** where a traveller is along the belt: 0 appears, 0.5 in the arch, 1 into the browser */
const X = (p: number): number => (p <= 0.5 ? lerp(X0, X_IN, p / 0.5) : lerp(X_IN, X1, (p - 0.5) / 0.5));

type Kind = 'json' | 'str' | 'num' | 'date' | 'map' | 'set' | 'promise' | 'fn' | 'class' | 'plain' | 'nested' | 'proxy';
const OUT: Record<Kind, string> = {
  json: '{"todo":"…"}',
  str: '"hello"',
  num: '42',
  date: '"$D2026-07-16T09:00:00.000Z"',
  map: '"$Q6"',
  set: '"$W7"',
  promise: '"$@5"',
  fn: '',
  class: '',
  plain: '{"a":1}',
  nested: '{"a":{"b":{"c":1}}}',
  proxy: '',
};

const TRAVELLERS: Kind[] = ['json', 'str', 'num', 'date', 'map', 'set', 'promise', 'fn', 'class', 'plain', 'nested'];

// --- timeline -------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });
  const p: Record<string, ReturnType<typeof tl.channel<number>>> = {};
  TRAVELLERS.forEach((k) => (p[k] = tl.channel(`p-${k}`, 0)));
  const go = (k: Kind, to: number, at: number, dur: number, e = ease.move) => tl.tween(p[k], to, { at, dur, ease: e });

  // line 0: a stream of text; the gate; flattened, revived
  const stage = tl.channel('stage', 0);
  tl.tween(stage, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 1, { at: voice.on(0, 'stream'), dur: 0.6, ease: ease.enter });
  tl.tween(stream, 0, { at: voice.on(0, 'every value') - 0.3, dur: 0.6, ease: ease.enter });
  const gateO = tl.channel('gateO', 0);
  tl.tween(gateO, 1, { at: voice.on(0, 'gate'), dur: 0.5, ease: ease.enter });
  go('json', 0.5, voice.on(0, 'every value'), voice.on(0, 'flattened') - voice.on(0, 'every value'));
  const flatO = tl.channel('flatO', 0);
  tl.tween(flatO, 1, { at: voice.on(0, 'flattened'), dur: 0.5, ease: ease.enter });
  go('json', 1, voice.on(0, 'flattened') + 0.2, voice.on(0, 'revived') - voice.on(0, 'flattened'));
  const memO = tl.channel('memO', 0);
  tl.tween(memO, 1, { at: voice.on(0, 'revived'), dur: 0.5, ease: ease.pop });
  tl.tween(gateO, 0, { at: voice.end(0) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(flatO, 0, { at: voice.end(0) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(memO, 0, { at: voice.at(1) + 0.4, dur: 0.5, ease: ease.enter });

  // line 1: strings, numbers, dates
  go('str', 0.5, voice.on(1, 'easy') - 0.2, voice.on(1, 'strings') - voice.on(1, 'easy') + 0.2);
  go('str', 1, voice.on(1, 'strings'), 1.8);
  go('num', 0.5, voice.on(1, 'sail'), voice.on(1, 'numbers') - voice.on(1, 'sail'));
  go('num', 0.86, voice.on(1, 'numbers'), 1.0);
  go('num', 1, voice.on(1, 'a date') - 0.2, 0.8);
  const numO = tl.channel('numO', 0);
  tl.tween(numO, 1, { at: voice.on(1, 'numbers') + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(numO, 0, { at: voice.on(1, 'a date') - 0.3, dur: 0.4, ease: ease.enter });
  go('date', 0.5, voice.on(1, 'already'), voice.on(1, 'marker') - voice.on(1, 'already'));
  go('date', 0.78, voice.on(1, 'marker') + 0.1, 0.8);
  const dateO = tl.channel('dateO', 0);
  tl.tween(dateO, 1, { at: voice.on(1, 'marker'), dur: 0.5, ease: ease.enter });
  go('date', 1, voice.on(1, 'revived'), 0.8);
  const clockO = tl.channel('clockO', 0);
  tl.tween(clockO, 1, { at: voice.on(1, 'revived') + 0.6, dur: 0.5, ease: ease.pop });
  [dateO, clockO].forEach((ch) => tl.tween(ch, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.enter }));

  // line 2: maps and sets get rows of their own
  go('map', 0.44, voice.on(2, 'maps'), 1.6);
  go('set', 0.24, voice.on(2, 'sets'), 1.4);
  const tapeO = tl.channel('tapeO', 0);
  tl.tween(tapeO, 1, { at: voice.on(2, 'unrolls') - 0.3, dur: 0.5, ease: ease.enter });
  const rowMap = tl.channel('rowMap', 0);
  const rowSet = tl.channel('rowSet', 0);
  go('map', 0.46, voice.on(2, 'unrolls'), 0.6);
  tl.tween(rowMap, 1, { at: voice.on(2, 'row of its own') - 0.2, dur: 1.0, ease: ease.move });
    tl.tween(rowSet, 1, { at: voice.on(2, 'its own') + 0.1, dur: 1.0, ease: ease.move });
  go('map', 0.86, voice.on(2, 'short address'), 0.9);
  go('set', 0.68, voice.on(2, 'short address') + 0.2, 0.9);
  const mapLab = tl.channel('mapLab', 0);
  tl.tween(mapLab, 1, { at: voice.on(2, 'short address') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(mapLab, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.enter });
  go('map', 1, voice.end(2) + 0.2, 0.8);
  go('set', 1, voice.end(2) + 0.3, 0.9);

  // line 3: a promise boards as an address; its row follows
  go('promise', 0.5, voice.on(3, 'promise'), voice.on(3, 'crosses') - voice.on(3, 'promise'));
  go('promise', 0.8, voice.on(3, 'address'), 0.9);
  const slot5 = tl.channel('slot5', 0);
  tl.tween(slot5, 1, { at: voice.on(3, "doesn't exist"), dur: 0.5, ease: ease.enter });
  const promLab = tl.channel('promLab', 0);
  tl.tween(promLab, 1, { at: voice.on(3, 'address') + 0.3, dur: 0.5, ease: ease.enter });
  const sand = tl.channel('sand', 0);
  tl.tween(sand, 1, { at: voice.on(3, 'crosses'), dur: voice.on(3, 'follows') - voice.on(3, 'crosses'), ease: ease.linear });
  const resolve = tl.channel('resolve', 0);
  tl.tween(resolve, 1, { at: voice.on(3, 'follows'), dur: 0.9, ease: ease.move });
  const laterLab = tl.channel('laterLab', 0);
  tl.tween(laterLab, 1, { at: voice.on(3, 'follows') + 0.4, dur: 0.5, ease: ease.enter });
  const tClear = Math.max(voice.end(3) + 0.2, voice.on(3, 'follows') + 0.9 + 2.0);
  [promLab, laterLab, slot5, tapeO].forEach((ch) => tl.tween(ch, 0, { at: tClear, dur: 0.5, ease: ease.enter }));
  tl.tween(rowMap, 2, { at: tClear, dur: 0.5, ease: ease.enter });
  tl.tween(rowSet, 2, { at: tClear, dur: 0.5, ease: ease.enter });
  go('promise', 1, voice.end(3) + 0.1, 0.8);

  // line 4: a function walks up; the gate slams shut
  go('fn', 0.4, voice.on(4, 'function'), 1.5, ease.linear);
  const shut = tl.channel('shut', 0);
  tl.tween(shut, 1, { at: voice.on(4, 'slams'), dur: 0.35, ease: ease.pop });
  const errA = tl.channel('errA', 0);
  tl.tween(errA, 1, { at: voice.on(4, 'slams') + 0.1, dur: 0.4, ease: ease.enter });
  const closure = tl.channel('closure', 0);
  tl.tween(closure, 1, { at: voice.on(4, 'closure'), dur: 1.2, ease: ease.draw });
  const memLab = tl.channel('memLab', 0);
  tl.tween(memLab, 1, { at: voice.on(4, 'memory'), dur: 0.4, ease: ease.enter });
  const lie = tl.channel('lie', 0);
  tl.tween(lie, 1, { at: voice.on(4, 'flatten'), dur: 0.5, ease: ease.enter });
  const lieX = tl.channel('lieX', 0);
  tl.tween(lieX, 1, { at: voice.on(4, 'lie'), dur: 0.5, ease: ease.draw });

  // line 5: React refuses loudly; two ways through
  tl.tween(errA, 0, { at: voice.on(5, 'refuses') - 0.2, dur: 0.3, ease: ease.enter });
  const errB = tl.channel('errB', 0);
  tl.tween(errB, 1, { at: voice.on(5, 'refuses'), dur: 0.4, ease: ease.pop });
  [lie, lieX, closure, memLab].forEach((ch) => tl.tween(ch, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter }));
  const doors = tl.channel('doors', 0);
  tl.tween(doors, 1, { at: voice.on(5, 'client module'), dur: 0.5, ease: ease.enter });
  tl.tween(doors, 2, { at: voice.on(5, 'use server'), dur: 0.5, ease: ease.enter });
  const ways = tl.channel('ways', 0);
  tl.tween(ways, 1, { at: voice.on(5, 'two ways'), dur: 0.5, ease: ease.enter });
  const fnDoor = tl.channel('fnDoor', 0);
  tl.tween(fnDoor, 1, { at: voice.on(5, 'use server') + 0.3, dur: 1.1, ease: ease.move });
  const hold = tl.channel('hold', 0);
  tl.tween(hold, 1, { at: voice.on(5, 'hold that thought'), dur: 0.5, ease: ease.enter });
  [errB, doors, hold, ways].forEach((ch) => tl.tween(ch, 0, { at: voice.end(5) + 0.2, dur: 0.5, ease: ease.enter }));
  tl.tween(shut, 0, { at: voice.end(5) + 0.2, dur: 0.5, ease: ease.enter });

  // line 6: class instances bounce; plain objects board
  go('class', 0.4, voice.at(6) - 0.2, 1.1);
  const bounce = tl.channel('bounce', 0);
  tl.tween(bounce, 1, { at: voice.on(6, 'bounce'), dur: 0.8, ease: ease.move });
  const errC = tl.channel('errC', 0);
  tl.tween(errC, 1, { at: voice.on(6, 'bounce'), dur: 0.4, ease: ease.pop });
  tl.set(p.plain, 0.27, voice.on(6, 'only plain') - 0.3);
  go('plain', 0.5, voice.on(6, 'only plain'), voice.on(6, 'board') - voice.on(6, 'only plain'));
  go('plain', 0.86, voice.on(6, 'board'), 0.9);
  const protoLab = tl.channel('protoLab', 0);
  tl.tween(protoLab, 1, { at: voice.on(6, 'methods'), dur: 0.5, ease: ease.enter });
  const plainLab = tl.channel('plainLab', 0);
  tl.tween(plainLab, 1, { at: voice.on(6, 'board') + 0.5, dur: 0.5, ease: ease.enter });
  const refusedLab = tl.channel('refusedLab', 0);
  tl.tween(refusedLab, 1, { at: voice.on(6, 'bounce') + 0.5, dur: 0.5, ease: ease.enter });
  [errC, protoLab, plainLab, refusedLab].forEach((ch) => tl.tween(ch, 0, { at: voice.end(6) + 0.2, dur: 0.5, ease: ease.enter }));
  go('plain', 1, voice.end(6) + 0.2, 0.8);
  const classGone = tl.channel('classGone', 0);
  tl.tween(classGone, 1, { at: voice.end(6) + 0.2, dur: 0.6, ease: ease.enter });

  // line 7: the gate is recursive; no diplomatic pouch
  go('nested', 0.46, voice.at(7), voice.on(7, 'every prop') - voice.at(7));
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(7, 'every prop'), dur: 0.5, ease: ease.enter });
  tl.tween(scan, 2, { at: voice.on(7, 'every child'), dur: 0.5, ease: ease.enter });
  tl.tween(scan, 3, { at: voice.on(7, 'every value'), dur: 0.5, ease: ease.enter });
  const nestLab = tl.channel('nestLab', 0);
  tl.tween(nestLab, 1, { at: voice.on(7, 'every prop'), dur: 0.5, ease: ease.enter });
  go('nested', 0.86, voice.on(7, 'same walk') - 0.3, 1.0);
  const pouch = tl.channel('pouch', 0);
  tl.tween(pouch, 1, { at: voice.on(7, 'there is') - 0.4, dur: 0.9, ease: ease.move });
  const tear = tl.channel('tear', 0);
  tl.tween(tear, 1, { at: voice.on(7, 'diplomatic'), dur: 0.5, ease: ease.pop });
  const exemptO = tl.channel('exemptO', 0);
  tl.tween(exemptO, 1, { at: voice.on(7, 'pouch'), dur: 0.4, ease: ease.enter });
  [nestLab, pouch, exemptO, scan].forEach((ch) => tl.tween(ch, 0, { at: voice.end(7) + 0.2, dur: 0.5, ease: ease.enter }));
  go('nested', 1, voice.end(7) + 0.2, 0.8);

  // line 8: the Counter's code never runs on the server; a sealed proxy that throws
  const file = tl.channel('file', 0);
  tl.tween(file, 1, { at: voice.on(8, 'counter'), dur: 0.6, ease: ease.enter });
  const notLoaded = tl.channel('notLoaded', 0);
  tl.tween(notLoaded, 1, { at: voice.on(8, 'never even loaded'), dur: 0.6, ease: ease.draw });
  const proxy = tl.channel('proxy', 0);
  tl.tween(proxy, 1, { at: voice.on(8, 'sealed proxy'), dur: 0.6, ease: ease.pop });
  const poke = tl.channel('poke', 0);
  tl.tween(poke, 1, { at: voice.on(8, 'try to call') - 0.2, dur: voice.on(8, 'throws') - voice.on(8, 'try to call') + 0.2, ease: ease.move });
  const spark = tl.channel('spark', 0);
  tl.tween(spark, 1, { at: voice.on(8, 'throws'), dur: 0.7, ease: ease.linear });
  const throwLab = tl.channel('throwLab', 0);
  tl.tween(throwLab, 1, { at: voice.on(8, 'throws'), dur: 0.4, ease: ease.enter });
  [file, notLoaded, throwLab, poke].forEach((ch) => tl.tween(ch, 0, { at: voice.end(8) + 0.2, dur: 0.5, ease: ease.enter }));

  // line 9: the proxy is a reference — directions to code, never the code
  const toArch = tl.channel('toArch', 0);
  tl.tween(toArch, 1, { at: voice.on(9, 'proxy'), dur: 1.0, ease: ease.move });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(9, 'module address'), dur: 0.5, ease: ease.enter });
  tl.tween(open, 2, { at: voice.on(9, 'export name'), dur: 0.5, ease: ease.enter });
  tl.tween(open, 3, { at: voice.on(9, 'promise of script'), dur: 0.6, ease: ease.enter });
  const board = tl.channel('board', 0);
  tl.tween(board, 1, { at: voice.on(9, 'boards'), dur: 1.0, ease: ease.move });
  const neverO = tl.channel('neverO', 0);
  tl.tween(neverO, 1, { at: voice.on(9, 'never the code'), dur: 0.5, ease: ease.enter });
  [neverO, board].forEach((ch) => tl.tween(ch, 0, { at: voice.end(9) + 0.2, dur: 0.5, ease: ease.enter }));
  tl.tween(proxy, 0, { at: voice.end(9) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(open, 0, { at: voice.end(9) + 0.2, dur: 0.5, ease: ease.enter });

  // line 10: one law, three lanes
  const lanes = tl.channel('lanes', 0);
  tl.tween(lanes, 1, { at: voice.on(10, 'data crosses'), dur: 0.6, ease: ease.enter });
  tl.tween(lanes, 2, { at: voice.on(10, 'components'), dur: 0.6, ease: ease.enter });
  tl.tween(lanes, 3, { at: voice.on(10, 'other functions'), dur: 0.6, ease: ease.enter });
  tl.tween(lanes, 4, { at: voice.on(10, 'unless'), dur: 0.6, ease: ease.enter });
  const laneRun = tl.channel('laneRun', 0);
  tl.tween(laneRun, 1, { at: voice.on(10, 'data crosses'), dur: voice.duration - 1 - voice.on(10, 'data crosses'), ease: ease.linear });

  return {
    tl,
    cam,
    life,
    p,
    stage,
    stream,
    gateO,
    flatO,
    memO,
    numO,
    dateO,
    clockO,
    tapeO,
    rowMap,
    rowSet,
    mapLab,
    slot5,
    promLab,
    sand,
    resolve,
    laterLab,
    shut,
    errA,
    closure,
    memLab,
    lie,
    lieX,
    errB,
    doors,
    ways,
    fnDoor,
    hold,
    bounce,
    classGone,
    errC,
    protoLab,
    plainLab,
    refusedLab,
    scan,
    nestLab,
    pouch,
    tear,
    exemptO,
    file,
    notLoaded,
    proxy,
    poke,
    spark,
    throwLab,
    toArch,
    open,
    board,
    neverO,
    lanes,
    laneRun,
  };
}
const scene = buildScene();

// --- the travellers ---------------------------------------------------------------------------------------------------

/** A value as it lives in memory, standing on the belt at x. */
function Thing({ kind, x, s = 1, t }: { kind: Kind; x: number; s?: number; t: number }) {
  const y = BELT_Y;
  const g = (c: ReactNode) => <g transform={`translate(${x} ${y}) scale(${s})`}>{c}</g>;
  const card = (w: number, h: number, fill: string, stroke: string) => (
    <>
      <rect x={-w / 2} y={-h + 6} width={w} height={h} rx={14} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h} width={w} height={h} rx={14} fill={fill} stroke={stroke} strokeWidth={2.5} />
    </>
  );
  switch (kind) {
    case 'json':
      return g(
        <>
          {card(150, 90, '#1a2533', C.serverHi)}
          <Txt x={0} y={-36} text="{ todo }" size={28} mono weight={700} color={C.serverHi} />
        </>,
      );
    case 'str':
      return g(
        <>
          {card(150, 70, '#1a2533', C.neutral)}
          <Txt x={0} y={-26} text={'"hello"'} size={28} mono weight={700} color={TEXT} />
        </>,
      );
    case 'num':
      return g(
        <>
          {card(100, 90, '#1a2533', C.neutral)}
          <Txt x={0} y={-30} text="42" size={44} mono weight={800} color={TEXT} />
        </>,
      );
    case 'date':
      return g(
        <>
          {card(110, 110, '#1a2533', C.neutral)}
          <rect x={-55} y={-110} width={110} height={30} rx={12} fill={C.errorHi} opacity={0.8} />
          <Txt x={0} y={-30} text="16" size={40} weight={800} color={TEXT} />
        </>,
      );
    case 'map':
      return g(
        <>
          {card(150, 100, '#1a2533', C.serverHi)}
          <Txt x={0} y={-62} text="Map" size={28} weight={800} color={C.serverHi} />
          <Txt x={0} y={-24} text={'"a" → 1'} size={24} mono weight={700} color={TEXT} />
        </>,
      );
    case 'set':
      return g(
        <>
          {card(130, 100, '#1a2533', C.serverHi)}
          <Txt x={0} y={-62} text="Set" size={28} weight={800} color={C.serverHi} />
          <Txt x={0} y={-24} text={'{ "x" }'} size={24} mono weight={700} color={TEXT} />
        </>,
      );
    case 'promise': {
      const sand = 0.5 + 0.5 * Math.sin(t * 3);
      return g(
        <>
          <path d="M-34 -116 H34 L6 -62 L34 -8 H-34 L-6 -62 Z" fill="#1a2533" stroke={C.markerHi} strokeWidth={3} strokeLinejoin="round" />
          <path d={`M-20 -100 H20 L4 -66 H-4 Z`} fill={C.markerHi} opacity={0.4 + 0.3 * sand} />
          <path d="M-14 -14 H14 L0 -34 Z" fill={C.markerHi} opacity={0.7} />
        </>,
      );
    }
    case 'fn': {
      const bob = Math.abs(Math.sin(t * 6)) * 6;
      return g(
        <g transform={`translate(0 ${-bob})`}>
          {card(190, 80, '#2a1a1a', C.errorHi)}
          <Txt x={0} y={-48} text="onClick" size={26} weight={800} color={C.errorHi} />
          <Txt x={0} y={-16} text="() => …" size={24} mono weight={700} color={TEXT} />
        </g>,
      );
    }
    case 'class':
      return g(
        <>
          {card(150, 118, '#262a33', C.neutral)}
          <circle cx={-30} cy={-78} r={18} fill="none" stroke={C.neutral} strokeWidth={4} strokeDasharray="6 4" />
          <rect x={6} y={-96} width={44} height={36} rx={6} fill="none" stroke={C.neutral} strokeWidth={2.5} />
          <rect x={-60} y={-46} width={120} height={30} rx={6} fill={C.markerHi} opacity={0.85} />
          <Txt x={0} y={-24} text="methods" size={20} weight={800} color="#1b1305" />
        </>,
      );
    case 'plain':
      return g(
        <>
          {card(150, 80, '#1a2533', C.neutral)}
          <Txt x={0} y={-30} text="{ a: 1 }" size={28} mono weight={700} color={TEXT} />
        </>,
      );
    case 'nested':
      return g(
        <>
          {card(150, 120, '#1a2533', C.serverHi)}
          <rect x={-52} y={-102} width={104} height={84} rx={10} fill="none" stroke={C.serverHi} strokeWidth={2} />
          <rect x={-34} y={-86} width={68} height={52} rx={8} fill="none" stroke={C.serverHi} strokeWidth={2} />
          <rect x={-16} y={-70} width={32} height={20} rx={5} fill={C.serverHi} opacity={0.6} />
        </>,
      );
    default:
      return null;
  }
}

/** What a value becomes once it has passed the gate: text on the wire. */
function Flat({ kind, x }: { kind: Kind; x: number }) {
  const text = OUT[kind];
  if (!text) return null;
  const size = kind === 'date' ? 22 : 28;
  const w = monoW(text.length, size) + 26;
  const y = BELT_Y - 34;
  return (
    <g>
      <rect x={x - w / 2} y={y - 26} width={w} height={46} rx={10} fill="#0f3527" stroke={C.tapeHi} strokeWidth={2} />
      <FlightText x={x - w / 2 + 13} y={y + 6} text={text} size={size} withId={false} pills={1} color="#e7f5ee" />
    </g>
  );
}

// --- render ---------------------------------------------------------------------------------------------------------

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const t = life * voice.duration;
  const stage = s.get(S.stage);
  const shut = s.get(S.shut);
  const bounce = s.get(S.bounce);
  const lanes = s.get(S.lanes);
  const toArch = s.get(S.toArch);
  const open = s.get(S.open);
  const board = s.get(S.board);
  const proxy = s.get(S.proxy);

  // the arch lights green while something passes, red when it refuses
  let pass = 0;
  for (const k of TRAVELLERS) {
    const x = X(s.get(S.p[k]));
    if (k !== 'fn' && k !== 'class') pass = Math.max(pass, clamp01(1 - Math.abs(x - X_IN) / 70));
  }
  const refuse = Math.max(shut, s.get(S.errC) * (bounce > 0 && bounce < 1 ? 1 : 0.6), s.get(S.spark) > 0 && s.get(S.spark) < 1 ? 0.7 : 0);
  const archState = refuse > 0.05 ? -refuse : pass;

  const traveller = (k: Kind) => {
    let pk = s.get(S.p[k]);
    if (k === 'class' && bounce > 0) pk = lerp(pk, 0.1, Math.min(1, bounce));
    if (pk <= 0.001 || pk >= 0.999) return null;
    const x = X(pk);
    const appear = clamp01(pk / 0.06) * (k === 'class' ? 1 - s.get(S.classGone) : 1);
    if (appear <= 0.01) return null;
    // object before the arch, text after; squeeze through the middle
    const before = x < X_IN - 14;
    const squeeze = clamp01(1 - Math.abs(x - X_IN) / 40);
    if (k === 'fn' || k === 'class') {
      const fnUp = k === 'fn' ? s.get(S.fnDoor) : 0;
      if (fnUp >= 0.99) return null;
      return (
        <g key={k} opacity={appear * (1 - fnUp)}>
          <g transform={`translate(${lerp(0, DOOR_US.x - x, fnUp)} ${lerp(0, DOOR_US.y + 60 - BELT_Y, fnUp)})`}>
            <Thing kind={k} x={x} t={t} s={1 - 0.4 * fnUp} />
          </g>
        </g>
      );
    }
    if (before) {
      return (
        <g key={k} opacity={appear}>
          <g transform={`translate(${x} ${BELT_Y}) scale(${1 - squeeze * 0.6} ${1 - squeeze * 0.2}) translate(${-x} ${-BELT_Y})`}>
            <Thing kind={k} x={x} t={t} />
          </g>
        </g>
      );
    }
    const fade = k === 'json' || k === 'date' ? 1 : clamp01((X1 - 30 - x) / 60);
    return (
      <g key={k} opacity={fade}>
        <Flat kind={k} x={x} />
      </g>
    );
  };

  const closure = s.get(S.closure);
  const fnX = X(s.get(S.p.fn));

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs id={ID} />
      <g opacity={stage}>
        {/* the two sides */}
        <rect x={44} y={110} width={ARCH.x - ARCH.w / 2 - 70} height={BELT_Y - 100} rx={24} fill={`url(#${ID}-srvPanel)`} opacity={0.6} />
        <Txt x={70} y={150} text="SERVER" size={28} weight={800} anchor="start" color={C.serverHi} spacing={3} />
        <g opacity={1 - clamp01(lanes)}>
          <BrowserBox t={t} lit={s.get(S.memO)} clock={s.get(S.clockO)} />
        </g>

        {/* the belt */}
        <Belt t={t} />
      </g>

      {/* line 0: text streaming over the wire */}
      {s.get(S.stream) > 0.01 &&
        [0, 1, 2, 3].map((k) => {
          const u = (k / 4 + t * 0.12) % 1;
          const x = lerp(X_IN + 60, X1 - 40, u);
          const txt = ['"hello"', '42', '{…}', '"$L2"'][k];
          return (
            <g key={k} opacity={s.get(S.stream) * clamp01(Math.min(u * 6, (1 - u) * 6))}>
              <FlightText x={x - monoW(txt.length, 24) / 2} y={BELT_Y - 22} text={txt} size={24} withId={false} pills={1} color={C.tapeHi} />
            </g>
          );
        })}

      {/* the tape slips: rows of their own */}
      {s.get(S.tapeO) > 0.01 && (
        <g opacity={s.get(S.tapeO)}>
          <rect x={TAPE.x} y={TAPE.y} width={TAPE.w} height={178} rx={14} fill={`url(#${ID}-paper)`} stroke={C.tapeHi} strokeOpacity={0.6} strokeWidth={2} />
          <Txt x={TAPE.x + 20} y={TAPE.y + 34} text="the tape" size={24} weight={700} anchor="start" color={C.tapeHi} />
          <Txt x={TAPE.x + TAPE.w - 18} y={TAPE.y + 34} text="an example" size={22} weight={600} anchor="end" color={C.muted} />
        </g>
      )}
      <TapeRow text={'6:[["a",1]]'} k={0.45} u={s.get(S.rowMap)} />
      <TapeRow text={'7:["x"]'} k={1.45} u={s.get(S.rowSet)} />
      {s.get(S.slot5) > 0.01 && (
        <g opacity={s.get(S.slot5)}>
          {s.get(S.resolve) < 0.85 ? (
            <>
              <FlightText x={TAPE.x + 24} y={ROW_Y(2.6)} text="5:" size={28} />
              <rect x={TAPE.x + 24 + monoW(2.3, 28)} y={ROW_Y(2.6) - 28} width={90} height={38} rx={8} fill="none" stroke={C.markerHi} strokeWidth={2.5} strokeDasharray="7 6" />
            </>
          ) : (
            <FlightText x={TAPE.x + 24} y={ROW_Y(2.6)} text="5:42" size={28} />
          )}
        </g>
      )}

      {/* the arch */}
      <Arch id={ID} x={ARCH.x} y={ARCH.foot} w={ARCH.w} h={ARCH.h} state={archState} />
      {shut > 0.01 && (
        <g opacity={shut}>
          <rect x={ARCH.x - ARCH.w / 2 + 34} y={BELT_Y - 170 * shut} width={ARCH.w - 68} height={170 * shut} rx={6} fill={C.error} opacity={0.35} />
          {[0, 1, 2, 3, 4].map((k) => (
            <path key={k} d={`M${ARCH.x - ARCH.w / 2 + 50 + k * 45} ${BELT_Y - 170 * shut} V${BELT_Y}`} stroke={C.errorHi} strokeWidth={5} />
          ))}
        </g>
      )}
      <Txt x={ARCH.x} y={ARCH.foot - ARCH.h - 18} text="the gate" size={32} weight={800} color={C.serverHi} o={s.get(S.gateO)} />

      {/* travellers */}
      {TRAVELLERS.map((k) => traveller(k))}

      {/* line 0 */}
      <Txt x={ARCH.x + ARCH.w / 2 + 160} y={BELT_Y - 100} text="flattened into text" size={28} weight={700} color={C.tapeHi} o={s.get(S.flatO)} />
      {s.get(S.memO) > 0.01 && (
        <g opacity={s.get(S.memO)}>
          <rect x={BRW.x + 25} y={BRW.y + 54} width={100} height={60} rx={10} fill="#1a2533" stroke={C.serverHi} strokeWidth={2} />
          <Txt x={BRW.x + 75} y={BRW.y + 92} text="{ }" size={28} mono weight={700} color={C.serverHi} />
        </g>
      )}

      {/* line 1 */}
      <Txt x={X(0.86)} y={BELT_Y - 100} text="42 → 42" size={30} weight={800} o={s.get(S.numO)} />
      <Txt x={X(0.78)} y={BELT_Y - 100} text="new Date() → $D…" size={28} weight={800} o={s.get(S.dateO)} />
      <Txt x={X(0.78)} y={BELT_Y - 140} text="an example date" size={22} weight={600} color={C.muted} o={s.get(S.dateO)} />

      {/* line 2 */}
      <Txt x={X(0.77)} y={BELT_Y - 100} text="Map → $Q… + its row" size={28} weight={800} o={s.get(S.mapLab)} />
      <Txt x={X(0.77)} y={BELT_Y - 136} text="Set → $W… + its row" size={28} weight={800} o={s.get(S.mapLab)} />

      {/* line 3: the promise that stays behind until it resolves */}
      <Txt x={X(0.8)} y={BELT_Y - 100} text="a promise → $@5" size={28} weight={800} o={s.get(S.promLab)} />
      {s.get(S.sand) > 0.01 && s.get(S.resolve) < 1 && (
        <g opacity={clamp01(s.get(S.sand) * 5) * (1 - s.get(S.resolve))}>
          <Hourglass x={330} y={BELT_Y} u={s.get(S.sand)} />
        </g>
      )}
      {s.get(S.resolve) > 0.01 && s.get(S.resolve) < 0.9 && (
        <Txt
          x={lerp(330, TAPE.x + 24 + monoW(3, 28), s.get(S.resolve))}
          y={lerp(BELT_Y - 70, ROW_Y(2.6), s.get(S.resolve)) - Math.sin(Math.PI * s.get(S.resolve)) * 110}
          text="42"
          size={32}
          mono
          weight={800}
          color={C.markerHi}
        />
      )}
      <Txt x={TAPE.x + 24 + monoW(5, 28) + 20} y={ROW_Y(2.6)} text="comes later" size={26} weight={700} anchor="start" color={C.tapeHi} o={s.get(S.laterLab)} />

      {/* line 4: the closure and the lie */}
      {closure > 0.01 && (
        <g>
          <rect x={110} y={196} width={170} height={84} rx={14} fill="#16202d" stroke={C.serverHi} strokeWidth={2.5} opacity={clamp01(closure * 2)} />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={126 + k * 50} y={214} width={38} height={48} rx={6} fill={C.serverHi} opacity={0.3 * clamp01(closure * 2)} />
          ))}
          {[0, 1, 2].map((k) => (
            <path
              key={k}
              d={`M${fnX - 40 + k * 40} ${BELT_Y - 82} C ${fnX - 40 + k * 40} ${330} ${145 + k * 50} ${330} ${145 + k * 50} ${262}`}
              fill="none"
              stroke={C.errorHi}
              strokeWidth={2.5}
              pathLength={1}
              strokeDasharray={`${closure} 1`}
              opacity={0.85}
            />
          ))}
          <Txt x={195} y={182} text="its memory, its scope" size={24} weight={700} color={C.serverHi} o={s.get(S.memLab)} />
        </g>
      )}
      {s.get(S.lie) > 0.01 && (
        <g opacity={s.get(S.lie)}>
          <rect x={X(0.78) - 100} y={BELT_Y - 60} width={200} height={46} rx={10} fill="none" stroke={C.tapeHi} strokeWidth={2} strokeDasharray="7 6" />
          <Txt x={X(0.78)} y={BELT_Y - 28} text={'"() => …"'} size={26} mono weight={700} color={C.tapeHi} />
          <Cross x={X(0.78)} y={BELT_Y - 37} r={30} u={s.get(S.lieX)} />
          <Txt x={X(0.78)} y={BELT_Y - 86} text="a lie" size={28} weight={800} color={C.errorHi} o={s.get(S.lieX)} />
        </g>
      )}
      <ErrorCard o={s.get(S.errA)} lines={['Event handlers cannot', 'be passed to Client', 'Component props.']} />
      <ErrorCard o={s.get(S.errB)} lines={['Functions cannot be', 'passed directly to', 'Client Components']} />
      <ErrorCard o={s.get(S.errC)} lines={['Classes or null prototypes', 'are not supported.']} />

      {/* line 5: two ways through */}
      {s.get(S.doors) > 0.01 && (
        <g>
          <Door x={DOOR_CM.x} y={DOOR_CM.y} label="client module" o={clamp01(s.get(S.doors))} lit={0} />
          <Door x={DOOR_US.x} y={DOOR_US.y} label="use server" o={clamp01(s.get(S.doors) - 1)} lit={s.get(S.fnDoor)} />
          <Txt x={DOOR_US.x} y={DOOR_US.y + 150} text="hold that thought" size={24} weight={700} color={C.markerHi} o={s.get(S.hold)} />
        </g>
      )}
      <Txt x={(DOOR_CM.x + DOOR_US.x) / 2} y={DOOR_CM.y - 44} text="two ways through" size={28} weight={800} color={C.tapeHi} o={s.get(S.ways)} />

      {/* line 6: the prototype; the class instance is refused, the plain object boards */}
      <Txt x={250} y={BELT_Y - 150} text="prototype = a class's shared methods" size={22} weight={700} color={C.markerHi} o={s.get(S.protoLab)} />
      <Txt x={X(0.86)} y={BELT_Y - 76} text="plain object" size={26} weight={700} color={C.tapeHi} o={s.get(S.plainLab)} />
      <Txt x={250} y={BELT_Y + 64} text="refused" size={26} weight={800} color={C.errorHi} o={s.get(S.refusedLab)} />

      {/* line 7: scanned all the way down; the pouch torn open */}
      {s.get(S.scan) > 0.01 && (
        <g>
          {[0, 1, 2].map((k) => {
            const u = clamp01(s.get(S.scan) - k);
            if (u <= 0.01) return null;
            const r = 70 - k * 20;
            return <circle key={k} cx={X(0.46)} cy={BELT_Y - 62 + k * 8} r={r + 12 * (1 - u)} fill="none" stroke={C.tapeHi} strokeWidth={3} opacity={u} />;
          })}
          <Txt x={X_IN} y={ARCH.foot - ARCH.h - 18} text="every nested value is scanned" size={28} weight={800} color={C.tapeHi} o={s.get(S.nestLab)} />
        </g>
      )}
      {s.get(S.pouch) > 0.01 && <Pouch x={lerp(200, X_IN - 120, s.get(S.pouch))} y={BELT_Y} tear={s.get(S.tear)} o={s.get(S.pouch)} />}
      <Txt x={X_IN - 120} y={BELT_Y - 150} text="nothing is exempt" size={28} weight={800} color={C.errorHi} o={s.get(S.exemptO)} />

      {/* line 8: the Counter's file, the proxy, the throw */}
      {s.get(S.file) > 0.01 && (
        <g opacity={s.get(S.file)}>
          <FileCard x={160} y={300} w={200} h={130} color={C.browserHi} o={1 - 0.6 * s.get(S.notLoaded)}>
            <Txt x={160} y={278} text="Counter.js" size={24} mono weight={700} color={C.browserHi} />
            <Txt x={160} y={318} text="'use client'" size={22} mono weight={600} color={C.muted} />
          </FileCard>
          <Cross x={160} y={300} r={44} u={s.get(S.notLoaded)} />
          <Txt x={160} y={396} text="code never runs" size={26} weight={700} color={C.errorHi} o={s.get(S.notLoaded)} />
        </g>
      )}
      {proxy > 0.01 && (
        <Proxy
          x={lerp(420, X_IN, toArch)}
          y={BELT_Y}
          o={proxy * (1 - seg(board, 0.5, 1))}
          open={open}
          spark={s.get(S.spark)}
          poke={s.get(S.poke)}
          throwO={s.get(S.throwLab)}
          labelO={1 - toArch}
        />
      )}
      {open > 0.01 && (
        <g opacity={(1 - seg(board, 0, 0.6)) * clamp01(open)}>
          <Txt x={X_IN} y={ARCH.foot - ARCH.h - 18} text="address + export name" size={28} weight={800} color={C.browserHi} />
          <Txt x={X_IN} y={BELT_Y - 196} text={'"./src/Counter.js"'} size={28} mono weight={700} color={TEXT} />
          <Txt x={X_IN} y={BELT_Y - 156} text={'"Counter"'} size={28} mono weight={700} color={TEXT} o={clamp01(open - 1)} />
          <Txt x={X_IN} y={BELT_Y - 116} text={'["c3","chunk-c3.js"]'} size={26} mono weight={600} color={C.muted} o={clamp01(open - 2)} />
        </g>
      )}
      {board > 0.01 && (
        <g opacity={clamp01(board * 2) * (s.get(S.lanes) > 0 ? 1 - clamp01(s.get(S.lanes)) : 1)}>
          <rect x={86} y={50} width={1108} height={54} rx={12} fill={`url(#${ID}-paper)`} stroke={C.tapeHi} strokeWidth={2} />
          <FlightText x={104} y={87} text={'2:I["./src/Counter.js",["c3","chunk-c3.js"],"Counter"]'} size={26} chars={board * 60} />
        </g>
      )}
      {s.get(S.neverO) > 0.01 && (
        <g opacity={s.get(S.neverO)}>
          <CodeIcon x={940} y={300} s={1.1} color={C.neutral} />
          <Cross x={940} y={300} r={46} />
          <Txt x={940} y={384} text="never the code" size={28} weight={800} color={C.errorHi} />
        </g>
      )}

      {/* line 10: the law, three lanes through the arch */}
      {lanes > 0.01 && <Lanes u={lanes} run={s.get(S.laneRun)} t={t} />}
    </Camera>
  );
}

const DOOR_CM = { x: 140, y: 236 };
const DOOR_US = { x: 340, y: 236 };

function Belt({ t }: { t: number }) {
  const x0 = 44;
  const x1 = 1236;
  const shift = (t * 60) % 40;
  return (
    <g>
      <rect x={x0} y={BELT_Y} width={x1 - x0} height={26} rx={13} fill="#1a2029" stroke="#566174" strokeWidth={2} />
      <clipPath id={`${ID}-belt`}>
        <rect x={x0} y={BELT_Y} width={x1 - x0} height={26} rx={13} />
      </clipPath>
      <g clipPath={`url(#${ID}-belt)`}>
        {Array.from({ length: 32 }, (_, k) => (
          <path key={k} d={`M${x0 + k * 40 + shift} ${BELT_Y + 4} l-10 18`} stroke="#566174" strokeWidth={3} />
        ))}
      </g>
      {Array.from({ length: 14 }, (_, k) => (
        <circle key={k} cx={x0 + 30 + k * 87} cy={BELT_Y + 13} r={4} fill="#8794a8" />
      ))}
    </g>
  );
}

function BrowserBox({ t, lit, clock }: { t: number; lit: number; clock: number }) {
  const { x, y, w, h } = BRW;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={16} fill={`url(#${ID}-brwPanel)`} stroke={C.browserHi} strokeWidth={2.5} strokeOpacity={0.6 + 0.4 * lit} />
      <path d={`M${x} ${y + 40} H${x + w}`} stroke={C.browserHi} strokeOpacity={0.5} strokeWidth={2} />
      <Txt x={x + w / 2} y={y + 29} text="BROWSER" size={22} weight={800} color={C.browserHi} spacing={2} />
      {clock > 0.01 && (
        <g opacity={clock} transform={`translate(${x + w / 2} ${y + 86}) scale(${0.6 + 0.4 * clock})`}>
          <circle r={30} fill="#101722" stroke={C.browserHi} strokeWidth={3} />
          <path d={`M0 0 L0 -20`} stroke="#fff" strokeWidth={3} strokeLinecap="round" transform={`rotate(${t * 90})`} />
          <path d={`M0 0 L14 0`} stroke={C.browserHi} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function TapeRow({ text, k, u }: { text: string; k: number; u: number }) {
  if (u <= 0.01 || u >= 1.99) return null;
  const into = Math.min(1, u);
  const o = u <= 1 ? clamp01(u * 3) : clamp01(2 - u);
  const x = lerp(X_IN - monoW(text.length, 28) / 2, TAPE.x + 24, into);
  const y = lerp(BELT_Y - 60, ROW_Y(k), into);
  return (
    <g opacity={o}>
      <FlightText x={x} y={y} text={text} size={28} />
    </g>
  );
}

function Hourglass({ x, y, u }: { x: number; y: number; u: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-30 -104 H30 L5 -56 L30 -8 H-30 L-5 -56 Z" fill="#1a2533" stroke={C.markerHi} strokeWidth={3} strokeLinejoin="round" opacity={0.85} />
      <path d={`M${-18 * (1 - u)} ${-92 + 30 * u} H${18 * (1 - u)} L2 -60 H-2 Z`} fill={C.markerHi} opacity={0.6} />
      <path d={`M${-22 * u} -14 H${22 * u} L0 ${-14 - 26 * u} Z`} fill={C.markerHi} opacity={0.8} />
      <Txt x={0} y={-118} text="still on the server" size={22} weight={600} color={C.muted} />
    </g>
  );
}

function ErrorCard({ o, lines }: { o: number; lines: string[] }) {
  if (o <= 0.01) return null;
  const x = 1004;
  const y = 196;
  const h = 64 + 34 * lines.length;
  return (
    <g opacity={o} transform={`translate(${x} ${y}) scale(${0.94 + 0.06 * o}) translate(${-x} ${-y})`}>
      <rect x={x - 228} y={y - h / 2} width={456} height={h} rx={16} fill="#2a1312" stroke={C.errorHi} strokeWidth={3} />
      <circle cx={x - 200} cy={y - h / 2 + 28} r={14} fill={C.errorHi} />
      <Txt x={x - 200} y={y - h / 2 + 35} text="!" size={22} weight={900} color="#2a1312" />
      {lines.map((l, k) => (
        <Txt key={k} x={x + 12} y={y + 9 - (34 * (lines.length - 1)) / 2 + k * 34} text={l} size={26} weight={700} color="#ffd9d4" />
      ))}
    </g>
  );
}

function Door({ x, y, label, o, lit }: { x: number; y: number; label: string; o: number; lit: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      <ellipse cx={x} cy={y + 60} rx={90} ry={90} fill={`url(#${ID}-gT)`} opacity={0.4 + 0.6 * lit} />
      <path d={`M${x - 78} ${y + 120} V${y + 38} a78 78 0 0 1 156 0 V${y + 120} Z`} fill="#0f2a20" stroke={C.tapeHi} strokeWidth={3} />
      <Txt x={x} y={y + 76} text={label} size={22} weight={800} color={C.tapeHi} />
    </g>
  );
}

function Pouch({ x, y, tear, o }: { x: number; y: number; tear: number; o: number }) {
  const gapW = 26 * tear;
  return (
    <g opacity={o} transform={`translate(${x} ${y})`}>
      <path d={`M${-60 - gapW} -10 Q${-70 - gapW} -90 ${-20 - gapW} -110 L${-gapW} -110 L${-gapW} -10 Z`} fill="#3b2c1c" stroke={C.markerHi} strokeWidth={2.5} />
      <path d={`M${60 + gapW} -10 Q${70 + gapW} -90 ${20 + gapW} -110 L${gapW} -110 L${gapW} -10 Z`} fill="#3b2c1c" stroke={C.markerHi} strokeWidth={2.5} />
      {tear < 0.5 && <Padlock x={0} y={-60} s={0.8} closed={1} />}
      {tear > 0.3 && <rect x={-16} y={-64} width={32} height={40} rx={4} fill="#e9eef5" opacity={tear} />}
    </g>
  );
}

function Proxy({ x, y, o, open, spark, poke, throwO, labelO }: { x: number; y: number; o: number; open: number; spark: number; poke: number; throwO: number; labelO: number }) {
  if (o <= 0.01) return null;
  const lid = clamp01(open) * 40;
  return (
    <g opacity={o}>
      <rect x={x - 70} y={y - 100 + 6} width={140} height={100} rx={14} fill="#000" opacity={0.35} />
      <rect x={x - 70} y={y - 100} width={140} height={100} rx={14} fill="#2b2013" stroke={C.browserHi} strokeWidth={3} strokeDasharray="10 7" />
      <rect x={x - 76} y={y - 112 - lid} width={152} height={20} rx={8} fill={C.browserHi} opacity={0.85} />
      <Padlock x={x} y={y - 46} s={1.2} closed={1 - clamp01(open)} o={1 - clamp01(open)} />
      <Txt x={x} y={y - 128 - lid} text="a sealed proxy" size={26} weight={800} color={C.browserHi} o={labelO} />
      {poke > 0.01 && (
        <g transform={`translate(${lerp(x + 220, x + 84, poke)} ${y - 40})`} opacity={clamp01(poke * 3)}>
          <path d="M0 0 h50 a10 10 0 0 1 0 20 h-50 Z" fill="#e9eef5" />
          <path d="M-4 -6 h18 v32 h-18 a14 14 0 0 1 0 -32 Z" fill="#e9eef5" />
        </g>
      )}
      {spark > 0.01 && spark < 1 && (
        <g>
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            const r0 = 10 + 50 * spark;
            return (
              <path
                key={k}
                d={`M${x + 74 + Math.cos(a) * r0} ${y - 40 + Math.sin(a) * r0} l${Math.cos(a) * 18} ${Math.sin(a) * 18}`}
                stroke={C.errorHi}
                strokeWidth={4}
                strokeLinecap="round"
                opacity={1 - spark}
              />
            );
          })}
        </g>
      )}
      <Txt x={x + 150} y={y - 150} text="calling it throws" size={26} weight={800} color={C.errorHi} o={throwO} />
    </g>
  );
}

function Lanes({ u, run, t }: { u: number; run: number; t: number }) {
  const ys = [192, 286, 380];
  const lab = ['Data: by value', 'Components: by reference', 'Other functions: blocked'];
  const col = [C.tapeHi, C.browserHi, C.errorHi];
  return (
    <g>
      {ys.map((y, k) => {
        const o = clamp01(u - k);
        if (o <= 0.01) return null;
        const loop = (run * 9 + k * 0.33) % 1;
        const x = k === 2 ? lerp(200, X_IN - 120, Math.min(1, loop * 1.4)) : lerp(180, 720, loop);
        return (
          <g key={k} opacity={o}>
            <path d={`M120 ${y + 26} H${k === 2 ? X_IN - 60 : 760}`} stroke={col[k]} strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" opacity={0.6} />
            {k === 0 &&
              (x < X_IN ? (
                <g>
                  <rect x={x - 50} y={y - 30} width={100} height={52} rx={10} fill="#1a2533" stroke={C.neutral} strokeWidth={2.5} />
                  <Txt x={x} y={y + 6} text="{ a }" size={26} mono weight={700} />
                </g>
              ) : (
                <g>
                  <rect x={x - 60} y={y - 26} width={120} height={46} rx={10} fill="#0f3527" stroke={C.tapeHi} strokeWidth={2} />
                  <Txt x={x} y={y + 6} text={'{"a":1}'} size={24} mono weight={700} color={C.tapeHi} />
                </g>
              ))}
            {k === 1 &&
              (x < X_IN ? (
                <g>
                  <rect x={x - 60} y={y - 32} width={120} height={56} rx={12} fill="none" stroke={C.browserHi} strokeWidth={2.5} strokeDasharray="8 6" />
                  <Padlock x={x} y={y - 2} s={0.8} closed={1} />
                </g>
              ) : (
                <Pill x={x} y={y + 8} text="$L2" size={28} anchor="middle" />
              ))}
            {k === 2 && (
              <g>
                <rect x={x - 70} y={y - 30} width={140} height={52} rx={10} fill="#2a1a1a" stroke={C.errorHi} strokeWidth={2.5} />
                <Txt x={x} y={y + 6} text="() => …" size={24} mono weight={700} />
              </g>
            )}
            <Txt x={786} y={y + 10} text={lab[k]} size={28} weight={800} anchor="start" color={col[k]} />
          </g>
        );
      })}
      <Txt x={786} y={418} text="unless: client module," size={24} weight={700} anchor="start" color={C.tapeHi} o={clamp01(u - 3)} />
      <Txt x={786} y={446} text="or use server" size={24} weight={700} anchor="start" color={C.tapeHi} o={clamp01(u - 3)} />
      {void t}
    </g>
  );
}

export const vizScene = () => scene;
