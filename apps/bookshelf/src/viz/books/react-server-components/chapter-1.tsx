// React Server Components, chapter 1: one component tree is pulled apart across a gap — server parts run and dissolve
// into their output, the use client Counter seals into a reference, and a Flight stream carries it across the wire.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BrowserPanel,
  C,
  CastDefs,
  Clock,
  CodeIcon,
  CounterButton,
  Cross,
  Cursor,
  Database,
  FONT,
  FileCard,
  Halo,
  Padlock,
  Ripple,
  ServerPanel,
  Slab,
  TEXT,
  Txt,
  clamp01,
  lerp,
  seg,
} from './cast';
import type { Kind } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'react-server-components-1';

// --- the cast of nodes ----------------------------------------------------------------------------------------------
// index: 0 App, 1 Container, 2 todos, 3 note, 4 Form, 5 Counter, 6 database
const APP = 0;
const CONT = 1;
const TODOS = 2;
const NOTE = 3;
const FORM = 4;
const COUNTER = 5;
const DB = 6;
const N = 7;

const SIZE: [number, number][] = [
  [220, 96],
  [230, 76],
  [210, 118],
  [200, 86],
  [210, 110],
  [220, 84],
  [76, 96],
];
const KIND: Kind[] = ['server', 'server', 'server', 'client', 'client', 'client', 'server'];

type Layout = number[]; // [x, y, s] per node
const L = (pts: [number, number, number][]): Layout => pts.flat();

const ONE: Layout = L([
  [668, 150, 1],
  [668, 268, 1],
  [300, 410, 1],
  [545, 410, 1],
  [790, 410, 1],
  [1035, 410, 1],
  [96, 300, 0.9],
]);
const SPLIT: Layout = L([
  [235, 192, 1],
  [235, 300, 1],
  [200, 432, 1],
  [960, 205, 1],
  [960, 452, 1],
  [960, 322, 1],
  [415, 440, 0.9],
]);
const ALL_BROWSER: Layout = L([
  [880, 205, 0.74],
  [880, 318, 0.74],
  [880, 440, 0.74],
  [1110, 205, 0.74],
  [1110, 440, 0.74],
  [1110, 318, 0.74],
  [150, 470, 0.8],
]);
const ALL_SERVER: Layout = L([
  [170, 195, 0.74],
  [170, 305, 0.74],
  [170, 425, 0.74],
  [395, 195, 0.74],
  [395, 425, 0.74],
  [395, 305, 0.74],
  [282, 512, 0.7],
]);
// the tug of line 2, before the split
const TUG: Layout = ONE.slice();
TUG[TODOS * 3] = 262;
TUG[COUNTER * 3] = 1068;

const SRV = { x: 50, y: 84, w: 460, h: 478 };
const BRW = { x: 770, y: 84, w: 460, h: 478 };
const WIRE_Y = 300;
const WIRE_A = SRV.x + SRV.w;
const WIRE_B = BRW.x;
const GAP_X = (WIRE_A + WIRE_B) / 2;
const TAG = { x: 432, y: WIRE_Y, s: 0.6 }; // where the sealed Counter waits, on the server end of the wire
const HOLE = { x: SPLIT[COUNTER * 3], y: SPLIT[COUNTER * 3 + 1] };

// the bundle of line 3, drawn to scale: 4 px per K, from the bar's base
const PX_PER_K = 4;
const BAR = { x: GAP_X, base: 528, w: 190 };
const MARKED_K = 11.2;
const SANITIZE_K = 63.3;

// App's code, crumbling: fixed marks inside App's box
const rand = mulberry32(17);
const DUST = Array.from({ length: 70 }, () => ({
  x: (rand() - 0.5) * 200,
  y: (rand() - 0.5) * 80,
  vx: (rand() - 0.5) * 70,
  vy: 40 + rand() * 120,
  d: rand() * 0.35,
  r: 1.6 + rand() * 2.6,
}));


// --- timeline -------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the question, the UI in two places
  const ui = tl.channel('ui', 0);
  const uiSplit = tl.channel('uiSplit', 0);
  const qMark = tl.channel('qMark', 0);
  const qType = tl.channel('qType', 0);
  const qO = tl.channel('qO', 0);
  const progO = tl.channel('progO', 0);
  tl.tween(ui, 1, { at: 0, dur: 0.45, ease: ease.enter });
  tl.tween(qMark, 1, { at: 0.1, dur: 0.6, ease: ease.enter });
  tl.set(qO, 1, voice.on(0, 'where') - 0.05);
  tl.tween(qType, 1, { at: voice.on(0, 'where') - 0.05, dur: voice.after(0, 'live') - voice.on(0, 'where'), ease: ease.linear });
  tl.tween(qMark, 0, { at: voice.on(0, 'in two places'), dur: 0.5, ease: ease.enter });
  tl.tween(uiSplit, 1, { at: voice.on(0, 'in two places'), dur: 1.1, ease: ease.move });
  tl.tween(progO, 1, { at: voice.on(0, 'single program'), dur: 0.5, ease: ease.enter });
  tl.tween(qO, 0, { at: voice.end(0) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(progO, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });

  // line 1: the fixture's tree grows out of the page
  tl.tween(uiSplit, 0, { at: voice.at(1), dur: 1.0, ease: ease.move });
  const fixO = tl.channel('fixO', 0);
  tl.tween(fixO, 1, { at: voice.on(1, "react's"), dur: 0.5, ease: ease.enter });
  const toApp = tl.channel('toApp', 0);
  tl.tween(toApp, 1, { at: voice.on(1, 'an app'), dur: 0.8, ease: ease.move });
  const at = [
    voice.on(1, 'container'),
    voice.on(1, 'note'),
    voice.on(1, 'list of todos'),
    voice.on(1, 'counter'),
    voice.on(1, 'form'),
  ];
  // order of appearance by name: Container, note, todos, Counter, Form
  const order = [CONT, NOTE, TODOS, COUNTER, FORM];
  const shown = tl.channel<number[]>('shown', [1, 0, 0, 0, 0, 0, 0]);
  const vis = [1, 0, 0, 0, 0, 0, 0];
  order.forEach((node, k) => {
    vis[node] = 1;
    tl.tween(shown, vis.slice(), { at: at[k], dur: 0.6, ease: ease.enter });
  });
  const outline = tl.channel('outline', 0);
  tl.tween(outline, 1, { at: voice.on(1, 'one tree'), dur: 1.0, ease: ease.draw });
  const progO2 = tl.channel('progO2', 0);
  tl.tween(progO2, 1, { at: voice.on(1, 'one program'), dur: 0.5, ease: ease.enter });
  tl.tween(fixO, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(progO2, 0, { at: voice.on(2, 'splits in two'), dur: 0.4, ease: ease.enter });

  // line 2: the pieces pull apart; the machine splits
  const pos = tl.channel<number[]>('pos', ONE);
  const wobble = tl.channel('wobble', 0);
  tl.tween(wobble, 1, { at: voice.on(2, 'want different homes'), dur: 0.6, ease: ease.enter });
  tl.tween(wobble, 0, { at: voice.on(2, 'splits in two'), dur: 0.8, ease: ease.enter });
  const dbO = tl.channel('dbO', 0);
  const tintT = tl.channel('tintT', 0);
  const tintC = tl.channel('tintC', 0);
  const tintAll = tl.channel('tintAll', 0);
  const readsO = tl.channel('readsO', 0);
  const curO = tl.channel('curO', 0);
  const clicksO = tl.channel('clicksO', 0);
  const tug1 = ONE.slice();
  tug1[TODOS * 3] = TUG[TODOS * 3];
  tl.tween(dbO, 1, { at: voice.on(2, 'todo list'), dur: 0.5, ease: ease.enter });
  tl.tween(pos, tug1, { at: voice.on(2, 'todo list') + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(tintT, 1, { at: voice.on(2, 'todo list'), dur: 0.6, ease: ease.enter });
  tl.tween(readsO, 1, { at: voice.on(2, 'the data') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(curO, 1, { at: voice.on(2, 'counter'), dur: 0.5, ease: ease.enter });
  tl.tween(tintC, 1, { at: voice.on(2, 'counter'), dur: 0.6, ease: ease.enter });
  tl.tween(pos, TUG, { at: voice.on(2, 'counter') + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(clicksO, 1, { at: voice.on(2, 'where the clicks'), dur: 0.5, ease: ease.enter });
  const split = tl.channel('split', 0);
  const wire = tl.channel('wire', 0);
  tl.tween(split, 1, { at: voice.on(2, 'splits in two'), dur: 1.0, ease: ease.move });
  tl.tween(pos, SPLIT, { at: voice.on(2, 'splits in two'), dur: 1.1, ease: ease.move });
  tl.tween(wire, 1, { at: voice.on(2, 'splits in two'), dur: 1.1, ease: ease.move });
  tl.tween(readsO, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(clicksO, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(curO, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  const namesO = tl.channel('namesO', 1);
  const codeLine = tl.channel('codeLine', 1);
  tl.tween(codeLine, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(codeLine, 1, { at: voice.at(5) + 0.3, dur: 0.5, ease: ease.enter });

  // line 3: the old answers
  const tShip = voice.on(3, 'ship everything');
  tl.tween(namesO, 0, { at: tShip - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(pos, ALL_BROWSER, { at: tShip, dur: 1.2, ease: ease.move });
  tl.tween(wire, 0, { at: tShip, dur: 1.0, ease: ease.move });
  const bunA = tl.channel('bunA', 0);
  const bunB = tl.channel('bunB', 0);
  const bunO = tl.channel('bunO', 0);
  tl.tween(bunO, 1, { at: voice.on(3, 'bundle'), dur: 0.3, ease: ease.enter });
  tl.tween(bunA, 1, { at: voice.on(3, 'bundle'), dur: 0.6, ease: ease.move });
  tl.tween(bunB, 1, { at: voice.on(3, 'swells'), dur: 1.0, ease: ease.move });
  const totO = tl.channel('totO', 0);
  tl.tween(totO, 1, { at: voice.on(3, 'only reads data'), dur: 0.5, ease: ease.enter });
  const tRender = voice.on(3, 'render plain markup');
  tl.tween(bunO, 0, { at: tRender, dur: 0.5, ease: ease.enter });
  tl.tween(totO, 0, { at: tRender, dur: 0.4, ease: ease.enter });
  tl.tween(bunA, 0, { at: tRender, dur: 0.5, ease: ease.enter });
  tl.tween(bunB, 0, { at: tRender, dur: 0.5, ease: ease.enter });
  tl.tween(pos, ALL_SERVER, { at: tRender, dur: 1.2, ease: ease.move });
  const printP = tl.channel('printP', 0);
  tl.tween(printP, 1, { at: voice.on(3, 'markup') + 0.1, dur: 1.1, ease: ease.move });
  const dead = tl.channel('dead', 0);
  const deadCur = tl.channel('deadCur', 0);
  const deadO = tl.channel('deadO', 0);
  tl.tween(deadCur, 1, { at: voice.on(3, 'counter') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(dead, 1, { at: voice.on(3, 'forgets'), dur: 0.7, ease: ease.linear });
  tl.tween(dead, 2, { at: voice.on(3, 'count#2') - 0.1, dur: 0.7, ease: ease.linear });
  tl.tween(deadO, 1, { at: voice.on(3, 'forgets'), dur: 0.5, ease: ease.enter });

  // line 4: each where it belongs; the boundary; they execute and vanish
  const tAns = voice.at(4);
  tl.tween(printP, 2, { at: tAns, dur: 0.6, ease: ease.enter });
  tl.tween(deadO, 0, { at: tAns, dur: 0.4, ease: ease.enter });
  tl.tween(deadCur, 0, { at: tAns, dur: 0.4, ease: ease.enter });
  tl.tween(pos, SPLIT, { at: tAns + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(wire, 1, { at: tAns + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(tintAll, 1, { at: voice.on(4, 'where it belongs') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(namesO, 1, { at: voice.on(4, 'where it belongs'), dur: 0.5, ease: ease.enter });
  const bound = tl.channel('bound', 0);
  tl.tween(bound, 1, { at: voice.on(4, 'above the boundary'), dur: 0.9, ease: ease.draw });
  const clockO = tl.channel('clockO', 0);
  const buildO = tl.channel('buildO', 0);
  tl.tween(clockO, 1, { at: voice.on(4, 'at request time'), dur: 0.5, ease: ease.enter });
  tl.tween(buildO, 1, { at: voice.on(4, 'request time') + 0.3, dur: 0.5, ease: ease.enter });
  const exec = tl.channel('exec', 0);
  tl.tween(exec, 1, { at: voice.on(4, 'execute'), dur: 0.25, ease: ease.enter });
  tl.tween(exec, 0, { at: voice.on(4, 'execute') + 0.3, dur: 0.6, ease: ease.enter });
  const contGone = tl.channel('contGone', 0);
  tl.tween(contGone, 1, { at: voice.on(4, 'vanish'), dur: 0.8, ease: ease.move });

  // line 5: App runs once, reads its todos, dissolves into its output
  tl.tween(bound, 0, { at: voice.end(4) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(clockO, 0, { at: voice.end(4) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(buildO, 0, { at: voice.end(4) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 318, k: 1.04 }, { at: voice.at(5), dur: 1.3, ease: ease.move });
  const once = tl.channel('once', 0);
  tl.tween(once, 1, { at: voice.on(5, 'runs once'), dur: 1.0, ease: ease.enter });
  const onceO = tl.channel('onceO', 0);
  tl.tween(onceO, 1, { at: voice.on(5, 'runs once'), dur: 0.4, ease: ease.enter });
  const fetchP = tl.channel('fetchP', 0);
  tl.tween(fetchP, 1, { at: voice.on(5, 'reads its todos'), dur: 1.3, ease: ease.linear });
  const dust = tl.channel('dust', 0);
  tl.tween(dust, 1, { at: voice.on(5, 'dissolves'), dur: 1.6, ease: ease.linear });
  tl.tween(onceO, 0, { at: voice.on(5, 'dissolves'), dur: 0.4, ease: ease.enter });
  const wallO = tl.channel('wallO', 0);
  tl.tween(wallO, 1, { at: voice.on(5, 'no trace'), dur: 0.6, ease: ease.enter });
  const codeTry = tl.channel('codeTry', 0);
  tl.tween(codeTry, 1, { at: voice.on(5, 'no trace'), dur: 1.4, ease: ease.move });
  const survO = tl.channel('survO', 0);
  tl.tween(survO, 1, { at: voice.on(5, 'only what it rendered'), dur: 0.5, ease: ease.enter });
  const survGo = tl.channel('survGo', 0);
  tl.tween(survGo, 1, { at: voice.on(5, 'what survives'), dur: 1.6, ease: ease.move });
  tl.tween(survGo, 0, { at: voice.at(6), dur: 0.01, ease: ease.linear });

  // line 6: the Counter seals into a reference
  tl.tween(cam, CAMERA_HOME, { at: voice.at(6), dur: 1.3, ease: ease.move });
  tl.tween(wallO, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(codeTry, 2, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(survO, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  const fileO = tl.channel('fileO', 0);
  tl.tween(fileO, 1, { at: voice.on(6, 'its file') - 0.1, dur: 0.5, ease: ease.enter });
  const useO = tl.channel('useO', 0);
  tl.tween(useO, 1, { at: voice.on(6, 'use client') - 0.05, dur: 0.4, ease: ease.enter });
  const cGo = tl.channel('cGo', 0); // 0 at home in the browser, 1 at the server end of the wire, 2 in the ribbon, 3 back home
  const lock = tl.channel('lock', 0);
  tl.tween(cGo, 1, { at: voice.on(6, 'react seals') + 0.2, dur: 1.1, ease: ease.move });
  tl.tween(fileO, 0, { at: voice.on(6, 'react seals'), dur: 0.5, ease: ease.enter });
  tl.tween(lock, 1, { at: voice.on(6, 'shut'), dur: 0.6, ease: ease.pop });
  const refO = tl.channel('refO', 0);
  tl.tween(refO, 1, { at: voice.on(6, 'a reference'), dur: 0.5, ease: ease.enter });
  const promise = tl.channel('promise', 0);
  tl.tween(promise, 1, { at: voice.on(6, 'promise'), dur: 1.2, ease: ease.draw });
  const laterO = tl.channel('laterO', 0);
  tl.tween(laterO, 1, { at: voice.on(6, 'real code'), dur: 0.5, ease: ease.enter });

  // line 7: neither markup nor program — a stream called Flight, with holes
  tl.tween(laterO, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(promise, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(refO, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  const htmlO = tl.channel('htmlO', 0);
  const htmlX = tl.channel('htmlX', 0);
  const codeO = tl.channel('codeO', 0);
  const codeX = tl.channel('codeX', 0);
  tl.tween(htmlO, 1, { at: voice.on(7, 'markup') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(htmlX, 1, { at: voice.on(7, 'markup') + 0.3, dur: 0.5, ease: ease.draw });
  tl.tween(codeO, 1, { at: voice.on(7, 'program') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(codeX, 1, { at: voice.on(7, 'program') + 0.3, dur: 0.5, ease: ease.draw });
  tl.tween(htmlO, 0, { at: voice.on(7, 'stream') - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(codeO, 0, { at: voice.on(7, 'stream') - 0.5, dur: 0.5, ease: ease.enter });
  const ribbon = tl.channel('ribbon', 0);
  tl.tween(ribbon, 1, { at: voice.on(7, 'stream'), dur: 0.9, ease: ease.move });
  const flightO = tl.channel('flightO', 0);
  tl.tween(flightO, 1, { at: voice.on(7, 'flight'), dur: 0.5, ease: ease.enter });
  tl.tween(cGo, 2, { at: voice.on(7, 'holes') - 0.1, dur: 0.9, ease: ease.move });
  const holeO = tl.channel('holeO', 0);
  tl.tween(holeO, 1, { at: voice.on(7, 'holes'), dur: 0.5, ease: ease.enter });

  // line 8: the browser reads it, the code drops in, the tree stands up
  tl.tween(flightO, 0, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  tl.tween(holeO, 0, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(8, 'reads'), dur: 1.4, ease: ease.linear });
  const drop = tl.channel('drop', 0);
  tl.tween(cGo, 3, { at: voice.on(8, 'downloads'), dur: 1.0, ease: ease.move });
  tl.tween(drop, 1, { at: voice.on(8, 'downloads') + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(lock, 0, { at: voice.on(8, 'hole'), dur: 0.5, ease: ease.enter });
  const stand = tl.channel('stand', 0);
  tl.tween(stand, 1, { at: voice.on(8, 'stands the tree'), dur: 1.0, ease: ease.pop });
  tl.tween(ribbon, 0, { at: voice.on(8, 'stands the tree'), dur: 0.9, ease: ease.move });
  const dataGlow = tl.channel('dataGlow', 0);
  tl.tween(dataGlow, 1, { at: voice.on(8, 'server data'), dur: 0.4, ease: ease.enter });
  tl.tween(dataGlow, 0, { at: voice.on(8, 'client interactivity'), dur: 0.6, ease: ease.enter });
  const click = tl.channel('click', 0);
  tl.tween(click, 1, { at: voice.on(8, 'client interactivity'), dur: 1.2, ease: ease.linear });
  const oneO = tl.channel('oneO', 0);
  tl.tween(oneO, 1, { at: voice.on(8, 'one tree again'), dur: 0.7, ease: ease.draw });

  // line 9: the wire, and what comes next
  const glow = tl.channel('glow', 0);
  tl.tween(glow, 1, { at: voice.on(9, 'wire'), dur: 0.8, ease: ease.enter });
  const signs = tl.channel('signs', 0);
  tl.tween(signs, 1, { at: voice.on(9, 'tape'), dur: 0.5, ease: ease.enter });
  tl.tween(signs, 2, { at: voice.on(9, 'gate'), dur: 0.5, ease: ease.enter });
  tl.tween(signs, 3, { at: voice.on(9, 'trip back') - 0.1, dur: 0.5, ease: ease.enter });
  const twoO = tl.channel('twoO', 0);
  tl.tween(twoO, 1, { at: voice.on(9, 'two computers'), dur: 0.6, ease: ease.enter });

  return {
    tl,
    cam,
    life,
    ui,
    uiSplit,
    qMark,
    qType,
    qO,
    progO,
    fixO,
    toApp,
    shown,
    outline,
    progO2,
    pos,
    wobble,
    dbO,
    tintT,
    tintC,
    tintAll,
    readsO,
    curO,
    clicksO,
    split,
    wire,
    namesO,
    codeLine,
    bunA,
    bunB,
    bunO,
    totO,
    printP,
    dead,
    deadCur,
    deadO,
    bound,
    clockO,
    buildO,
    exec,
    contGone,
    once,
    onceO,
    fetchP,
    dust,
    wallO,
    codeTry,
    survO,
    survGo,
    fileO,
    useO,
    cGo,
    lock,
    refO,
    promise,
    laterO,
    htmlO,
    htmlX,
    codeO,
    codeX,
    ribbon,
    flightO,
    holeO,
    scan,
    drop,
    stand,
    dataGlow,
    click,
    oneO,
    glow,
    signs,
    twoO,
  };
}
const scene = buildScene();

// --- drawing helpers ------------------------------------------------------------------------------------------------

type P = { x: number; y: number };
const at3 = (a: P, b: P, u: number): P => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });

/** The edge between two node centres: a vertical S-curve when wire = 0, routed through the wire when wire = 1. */
function edgePath(s: P, e: P, wire: number, through: boolean): string {
  const my = (s.y + e.y) / 2;
  const m = { x: (s.x + e.x) / 2, y: my };
  const v = [s, { x: s.x, y: (s.y + my) / 2 }, { x: (3 * s.x + e.x) / 4, y: (s.y + 3 * my) / 4 }, m, m, { x: (s.x + 3 * e.x) / 4, y: (e.y + 3 * my) / 4 }, { x: e.x, y: (e.y + my) / 2 }, e];
  if (!through) {
    return `M${s.x} ${s.y} C${v[1].x} ${v[1].y} ${v[2].x} ${v[2].y} ${m.x} ${m.y} C${v[5].x} ${v[5].y} ${v[6].x} ${v[6].y} ${e.x} ${e.y}`;
  }
  const w1 = { x: WIRE_A, y: WIRE_Y };
  const w2 = { x: WIRE_B, y: WIRE_Y };
  const h = [
    s,
    { x: s.x + (w1.x - s.x) * 0.55, y: s.y },
    { x: w1.x - (w1.x - s.x) * 0.3, y: w1.y },
    w1,
    w2,
    { x: w2.x + (e.x - w2.x) * 0.3, y: w2.y },
    { x: e.x - (e.x - w2.x) * 0.55, y: e.y },
    e,
  ];
  const p = v.map((pt, i) => at3(pt, h[i], wire));
  return `M${p[0].x} ${p[0].y} C${p[1].x} ${p[1].y} ${p[2].x} ${p[2].y} ${p[3].x} ${p[3].y} L${p[4].x} ${p[4].y} C${p[5].x} ${p[5].y} ${p[6].x} ${p[6].y} ${p[7].x} ${p[7].y}`;
}

function Bars({ x, y, w, rows, o = 1, lit = 0 }: { x: number; y: number; w: number; rows: number; o?: number; lit?: number }) {
  return (
    <g opacity={o}>
      {Array.from({ length: rows }, (_, i) => (
        <g key={i}>
          <circle cx={x + 8} cy={y + i * 26} r={5} fill={lit > 0 ? '#ffffff' : C.neutral} opacity={0.6 + 0.4 * lit} />
          <rect x={x + 22} y={y + i * 26 - 6} width={w - 30 - i * 26} height={12} rx={6} fill={lit > 0 ? '#e9f1fb' : C.neutral} opacity={0.35 + 0.55 * lit} />
        </g>
      ))}
    </g>
  );
}

/** One node of the tree, drawn by what it is. */
function NodeArt({
  i,
  x,
  y,
  s,
  o,
  tint,
  extra,
}: {
  i: number;
  x: number;
  y: number;
  s: number;
  o: number;
  tint: number;
  extra: { contGone: number; dust: number; fetch: number; exec: number; lit: number; dataGlow: number; code: number };
}) {
  if (o <= 0.01) return null;
  const [w, h] = SIZE[i];
  const kind: Kind = tint > 0.5 ? KIND[i] : 'neutral';
  const titleCol = kind === 'server' ? '#eaf3ff' : kind === 'client' ? '#fff1df' : TEXT;
  const g = (children: ReactNode) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      {children}
    </g>
  );
  if (i === APP) {
    const d = extra.dust;
    if (d >= 1) return null;
    const boxO = 1 - seg(d, 0, 0.35);
    return g(
      <>
        <Slab id={ID} x={0} y={0} w={w} h={h} kind={kind} o={boxO} glow={extra.exec} />
        <Txt x={0} y={-6} text="App" size={34} weight={800} color={titleCol} o={boxO} />
        <Txt x={0} y={30} text="await fetch(…)" size={21} mono weight={500} color={kind === 'server' ? '#cfe1f5' : C.neutral} o={boxO * (0.7 + 0.3 * extra.fetch) * extra.code} />
        {d > 0 &&
          DUST.map((p, k) => {
            const u = clamp01((d - p.d) / (1 - p.d));
            if (u <= 0 || u >= 1) return null;
            return <circle key={k} cx={p.x + p.vx * u} cy={p.y + p.vy * u * u + 20 * u} r={p.r} fill={C.serverHi} opacity={1 - u} />;
          })}
      </>,
    );
  }
  if (i === CONT) {
    const u = extra.contGone;
    return g(
      <>
        <Slab id={ID} x={0} y={0} w={w} h={h} kind={kind} o={1 - u} glow={extra.exec} />
        <Txt x={0} y={11} text="Container" size={32} weight={800} color={titleCol} o={1 - u} />
        <Slab id={ID} x={0} y={0} w={w} h={h} kind="output" o={u} />
        <Txt x={0} y={11} text="<div>" size={32} mono weight={700} color="#e9eef5" o={u} />
      </>,
    );
  }
  if (i === TODOS) {
    return g(
      <>
        <Slab id={ID} x={0} y={0} w={w} h={h} kind={kind === 'neutral' ? 'neutral' : 'output'} glow={extra.dataGlow} />
        {kind !== 'neutral' && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill="none" stroke={C.serverHi} strokeWidth={2.5} />}
        <Txt x={-w / 2 + 20} y={-h / 2 + 38} text="todos" size={28} weight={800} anchor="start" color={kind === 'server' ? '#dcebfb' : TEXT} />
        <Bars x={-w / 2 + 18} y={-h / 2 + 66} w={w - 40} rows={2} lit={extra.lit} />
      </>,
    );
  }
  if (i === NOTE) {
    return g(
      <>
        <Slab id={ID} x={0} y={0} w={w} h={h} kind={kind} />
        <Txt x={-w / 2 + 22} y={-h / 2 + 38} text="note" size={28} weight={800} anchor="start" color={titleCol} />
        <rect x={-w / 2 + 22} y={-h / 2 + 54} width={w - 60} height={11} rx={5.5} fill={kind === 'client' ? C.browserHi : C.neutral} opacity={0.5} />
      </>,
    );
  }
  if (i === FORM) {
    return g(
      <>
        <Slab id={ID} x={0} y={0} w={w} h={h} kind={kind} />
        <Txt x={-w / 2 + 22} y={-h / 2 + 38} text="Form" size={28} weight={800} anchor="start" color={titleCol} />
        <rect x={-w / 2 + 22} y={-h / 2 + 56} width={w - 108} height={32} rx={7} fill="#0d1219" stroke={kind === 'client' ? C.browserHi : C.neutral} strokeOpacity={0.7} strokeWidth={1.8} />
        <rect x={w / 2 - 76} y={-h / 2 + 56} width={54} height={32} rx={7} fill={kind === 'client' ? C.browser : C.neutral} opacity={0.85} />
      </>,
    );
  }
  return null;
}

// --- render ---------------------------------------------------------------------------------------------------------

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const t = life * voice.duration;
  const pos = s.get(S.pos);
  const shown = s.get(S.shown);
  const wobble = s.get(S.wobble);
  const split = s.get(S.split);
  const wire = s.get(S.wire);
  const toApp = s.get(S.toApp);
  const tintT = s.get(S.tintT);
  const tintC = s.get(S.tintC);
  const tintAll = s.get(S.tintAll);
  const namesO = s.get(S.namesO);
  const contGone = s.get(S.contGone);
  const dust = s.get(S.dust);
  const fetchP = s.get(S.fetchP);
  const exec = s.get(S.exec);
  const cGo = s.get(S.cGo);
  const lock = s.get(S.lock);
  const ribbon = s.get(S.ribbon);
  const stand = s.get(S.stand);
  const glow = s.get(S.glow);
  const oneO = s.get(S.oneO);
  const outline = s.get(S.outline);

  // where each node is now
  const P = (i: number) => {
    let x = pos[i * 3];
    let y = pos[i * 3 + 1];
    let sc = pos[i * 3 + 2];
    if (wobble > 0) {
      x += Math.sin(t * 9 + i * 1.7) * 5 * wobble;
      y += Math.cos(t * 7 + i * 2.3) * 3 * wobble;
    }
    if (stand > 0 && stand < 1.2 && i !== DB) sc *= 1 + 0.06 * Math.sin(Math.PI * clamp01(stand));
    y += Math.sin(t * 0.9 + i) * 2.2; // the slow breath
    return { x, y, s: sc };
  };
  const tint = (i: number) => Math.max(tintAll, i === TODOS ? tintT : 0, i === COUNTER ? tintC : 0);

  // the Counter's journey: home -> server end of the wire -> riding the ribbon -> home
  const home = P(COUNTER);
  const rideX = lerp(TAG.x, WIRE_B - 40, 0.42);
  let cx = home.x;
  let cy = home.y;
  let cs = home.s;
  if (cGo > 0) {
    if (cGo <= 1) {
      cx = lerp(home.x, TAG.x, cGo);
      cy = lerp(home.y, TAG.y, cGo);
      cs = lerp(1, TAG.s, cGo);
    } else if (cGo <= 2) {
      cx = lerp(TAG.x, rideX, cGo - 1);
      cy = TAG.y;
      cs = TAG.s;
    } else {
      const u = Math.min(1, cGo - 2);
      cx = lerp(rideX, HOME_X(), u);
      cy = lerp(TAG.y, HOLE.y, u);
      cs = lerp(TAG.s, 1, u);
    }
  }
  const sealed = cGo > 0.5 && lock > 0.05 ? 1 : 0;
  const holeO = clamp01(cGo * 2) * (cGo < 2.6 ? 1 : clamp01((3 - cGo) * 2.5));

  // line 0 / 1: the page in two places, then turning into App
  const ui = s.get(S.ui);
  const uiSplit = s.get(S.uiSplit);
  const qType = s.get(S.qType);
  const QUESTION = 'Where does the UI live?';
  const qChars = Math.round(qType * QUESTION.length);
  const pageO = ui * (1 - seg(toApp, 0.55, 1));
  const appO = seg(toApp, 0.45, 1);

  const app = P(APP);
  const pageW = lerp(400, SIZE[APP][0], toApp);
  const pageH = lerp(270, SIZE[APP][1], toApp);
  const pageX = lerp(640, app.x, toApp);
  const pageY = lerp(310, app.y, toApp);
  const dx = uiSplit * 300;
  const pageScale = 1 - 0.22 * uiSplit;

  // panels
  const srvO = split;
  const outlineRect = (u: number) => {
    // one outline around the tree, splitting into the two panels
    const a = { x0: 168, y0: 84, x1: 1176, y1: 520 };
    const left = { x0: lerp(a.x0, SRV.x, u), y0: lerp(a.y0, SRV.y, u), x1: lerp(672, SRV.x + SRV.w, u), y1: lerp(a.y1, SRV.y + SRV.h, u) };
    const right = { x0: lerp(672, BRW.x, u), y0: lerp(a.y0, BRW.y, u), x1: lerp(a.x1, BRW.x + BRW.w, u), y1: lerp(a.y1, BRW.y + BRW.h, u) };
    return { a, left, right };
  };
  const rects = outlineRect(split);

  const cont = P(CONT);
  const todos = P(TODOS);
  const db = P(DB);
  const edgeO = (i: number) => Math.min(shown[i], shown[CONT]) * appO;
  const contS = { x: cont.x + (wire * SIZE[CONT][0] * cont.s) / 2, y: cont.y + ((1 - wire) * SIZE[CONT][1] * cont.s) / 2 };
  const clientEdge = (i: number, e: P, sc: number) =>
    edgePath(contS, { x: e.x - (wire * SIZE[i][0] * sc) / 2, y: e.y - ((1 - wire) * SIZE[i][1] * sc) / 2 }, wire, true);
  const appEdgeO = appO * (1 - seg(dust, 0, 0.4));

  // camera
  const cam = s.get(S.cam);

  // bundle
  const bunA = s.get(S.bunA);
  const bunB = s.get(S.bunB);
  const bunO = s.get(S.bunO);
  const hA = MARKED_K * PX_PER_K * bunA;
  const hB = SANITIZE_K * PX_PER_K * bunB;

  // printout of plain markup
  const printP = s.get(S.printP);
  const printO = printP <= 1 ? clamp01(printP * 2) : clamp01(2 - printP);
  const printX = lerp(GAP_X, 1000, Math.min(1, printP));
  const dead = s.get(S.dead);
  const deadCur = s.get(S.deadCur);

  // line 5
  const once = s.get(S.once);
  const fetchLine = seg(fetchP, 0, 0.45);
  const fetchBack = seg(fetchP, 0.45, 1);
  const lit = seg(fetchP, 0.85, 1);
  const codeTry = s.get(S.codeTry);

  // line 7/8 ribbon and the reading head
  const scan = s.get(S.scan);
  const drop = s.get(S.drop);
  const click = s.get(S.click);
  const signs = s.get(S.signs);

  const browserLit = Math.max(scan > 0 && scan < 1 ? 1 : 0, 0);
  const wireO = wire * appO;

  return (
    <Camera {...cam}>
      <CastDefs id={ID} />

      {/* panels: the one outline that splits in two */}
      {outline > 0.01 && split < 0.02 && (
        <rect
          x={rects.a.x0}
          y={rects.a.y0}
          width={rects.a.x1 - rects.a.x0}
          height={rects.a.y1 - rects.a.y0}
          rx={26}
          fill="none"
          stroke={C.neutral}
          strokeOpacity={0.7}
          strokeWidth={2.5}
          pathLength={1}
          strokeDasharray={`${outline} 1`}
        />
      )}
      {split >= 0.02 && (
        <>
          <rect x={rects.left.x0} y={rects.left.y0} width={rects.left.x1 - rects.left.x0} height={rects.left.y1 - rects.left.y0} rx={24} fill="none" stroke={C.neutral} strokeOpacity={0.7 * (1 - split)} strokeWidth={2.5} />
          <rect x={rects.right.x0} y={rects.right.y0} width={rects.right.x1 - rects.right.x0} height={rects.right.y1 - rects.right.y0} rx={24} fill="none" stroke={C.neutral} strokeOpacity={0.7 * (1 - split)} strokeWidth={2.5} />
          <ServerPanel id={ID} t={t} x={rects.left.x0} y={rects.left.y0} w={rects.left.x1 - rects.left.x0} h={rects.left.y1 - rects.left.y0} o={srvO} lit={exec + glow * 0.6} />
          <BrowserPanel id={ID} x={rects.right.x0} y={rects.right.y0} w={rects.right.x1 - rects.right.x0} h={rects.right.y1 - rects.right.y0} o={srvO} lit={browserLit + glow * 0.6} />
        </>
      )}
      <Txt x={672} y={rects.a.y1 + 40} text="one program" size={30} weight={700} color={C.neutral} o={s.get(S.progO2) * (1 - split)} />

      {/* one tree again: an outline around both computers */}
      {oneO > 0.01 && (
        <rect x={42} y={68} width={1196} height={508} rx={30} fill="none" stroke={TEXT} strokeOpacity={0.75} strokeWidth={2.5} pathLength={1} strokeDasharray={`${oneO} 1`} />
      )}

      {/* the boundary */}
      {s.get(S.bound) > 0.01 && (
        <g>
          <path d={`M${GAP_X} 150 V${150 + 400 * s.get(S.bound)}`} stroke={TEXT} strokeWidth={3} strokeDasharray="12 10" opacity={0.85} />
          <Txt x={GAP_X} y={130} text="the boundary" size={28} weight={700} o={seg(s.get(S.bound), 0, 0.4)} />
        </g>
      )}

      {/* the wire: client edges share one cable across the gap */}
      {wireO > 0.01 && (
        <g opacity={wireO}>
          <path d={`M${WIRE_A} ${WIRE_Y} H${WIRE_B}`} stroke={`url(#${ID}-wire)`} strokeWidth={6 + 6 * glow} strokeLinecap="round" opacity={0.55 + 0.45 * glow} />
          {Array.from({ length: 7 }, (_, k) => {
            const u = (k / 7 + life * 60) % 1;
            return <circle key={k} cx={lerp(WIRE_A, WIRE_B, u)} cy={WIRE_Y} r={3.5 + 2 * glow} fill="#ffffff" opacity={0.5 + 0.5 * glow} />;
          })}
          {glow > 0.01 && <ellipse cx={GAP_X} cy={WIRE_Y} rx={170} ry={50} fill={`url(#${ID}-gT)`} opacity={glow} />}
        </g>
      )}

      {/* edges */}
      <g fill="none" strokeLinecap="round">
        {appEdgeO > 0.01 && <path d={`M${app.x} ${app.y + (SIZE[APP][1] * app.s) / 2} L${cont.x} ${cont.y - (SIZE[CONT][1] * cont.s) / 2}`} stroke={C.neutral} strokeWidth={3} opacity={appEdgeO * 0.8} />}
        {edgeO(TODOS) > 0.01 && <path d={edgePath({ x: cont.x, y: cont.y + (SIZE[CONT][1] * cont.s) / 2 }, { x: todos.x, y: todos.y - (SIZE[TODOS][1] * todos.s) / 2 }, 0, false)} stroke={C.neutral} strokeWidth={3} opacity={edgeO(TODOS) * 0.8} />}
        {[NOTE, FORM].map((i) => {
          const p = P(i);
          return edgeO(i) > 0.01 ? <path key={i} d={clientEdge(i, p, p.s)} stroke={tint(i) > 0.5 ? C.browserHi : C.neutral} strokeWidth={3} opacity={edgeO(i) * 0.75} /> : null;
        })}
        {edgeO(COUNTER) > 0.01 && (
          <path d={clientEdge(COUNTER, { x: cGo > 0 && cGo < 3 ? HOLE.x : cx, y: cGo > 0 && cGo < 3 ? HOLE.y : cy }, cGo > 0 && cGo < 3 ? 1 : cs)} stroke={tint(COUNTER) > 0.5 ? C.browserHi : C.neutral} strokeWidth={3} opacity={edgeO(COUNTER) * 0.75} />
        )}
        {/* the data line between todos and the database */}
        {s.get(S.dbO) * namesO > 0.01 && (
          <path
            d={`M${todos.x + (Math.sign(db.x - todos.x) * SIZE[TODOS][0] * todos.s) / 2} ${todos.y} L${db.x - Math.sign(db.x - todos.x) * 40 * db.s} ${db.y}`}
            stroke={C.serverHi}
            strokeWidth={2.5}
            strokeDasharray="6 7"
            opacity={0.6 * s.get(S.dbO) * namesO}
          />
        )}
      </g>

      {/* the ribbon of Flight text along the wire */}
      {ribbon > 0.01 && <Ribbon u={ribbon} life={life} scan={scan} />}
      <Txt x={GAP_X} y={WIRE_Y - 46} text="Flight" size={36} weight={800} color={C.tapeHi} o={s.get(S.flightO)} />

      {/* line 0: the question and the page in two places */}
      <Txt x={640} y={92} text={QUESTION.slice(0, qChars)} size={44} weight={700} o={s.get(S.qO)} anchor="middle" />
      {pageO > 0.01 &&
        (uiSplit > 0.01 ? [-1, 1] : [0]).map((side) => (
          <g key={side} transform={`translate(${pageX + side * dx} ${pageY}) scale(${pageScale})`} opacity={pageO}>
            <PageArt w={pageW} h={pageH} />
          </g>
        ))}
      {uiSplit > 0.01 && pageO > 0.01 && (
        <g opacity={pageO * uiSplit}>
          {dx > 150 && <rect x={640 - dx + 150} y={pageY - 7} width={2 * dx - 300} height={14} rx={7} fill={C.neutral} opacity={0.75} />}
          <Txt x={640} y={pageY + 52} text="a single program" size={32} weight={700} color={TEXT} o={s.get(S.progO)} />
        </g>
      )}
      {s.get(S.qMark) > 0.01 && (
        <text x={890} y={260 + Math.sin(t * 2) * 6} fontSize={150} fontWeight={800} fontFamily={FONT.ui} fill={C.neutral} opacity={s.get(S.qMark) * 0.9}>
          ?
        </text>
      )}

      {/* line 1: the fixture */}
      {s.get(S.fixO) > 0.01 && (
        <g opacity={s.get(S.fixO)}>
          <FileCard x={86} y={78} w={44} h={54} color={C.neutral} />
          <Txt x={124} y={88} text="React's own test fixture" size={28} weight={600} anchor="start" color={C.neutral} />
        </g>
      )}

      {/* the database */}
      <Database id={ID} x={db.x} y={db.y} s={db.s} o={s.get(S.dbO)} glow={fetchLine > 0 && fetchBack < 1 ? 0.8 : 0} />

      <Txt x={Math.max(db.x, 104)} y={lerp(db.y - 60, db.y + 84, split)} text="the data" size={28} weight={700} color={C.serverHi} o={s.get(S.readsO)} />

      {/* the nodes */}
      {[CONT, TODOS, NOTE, FORM, APP].map((i) => {
        const p = P(i);
        const o = i === APP ? appO : shown[i] * appO;
        return (
          <NodeArt
            key={i}
            i={i}
            x={p.x}
            y={p.y}
            s={p.s}
            o={o}
            tint={tint(i)}
            extra={{ contGone, dust, fetch: fetchLine, exec, lit: i === TODOS ? lit : 0, dataGlow: s.get(S.dataGlow), code: s.get(S.codeLine) }}
          />
        );
      })}

      {/* the Counter: home in the browser, the hole it leaves, the sealed reference on its trip */}
      {holeO > 0.01 && cGo > 0 && (
        <rect x={HOLE.x - 110} y={HOLE.y - 42} width={220} height={84} rx={18} fill="none" stroke={C.browserHi} strokeWidth={2.5} strokeDasharray="10 8" opacity={holeO * 0.8} />
      )}
      {shown[COUNTER] * appO > 0.01 && (
        <g>
          <CounterButton
            id={ID}
            x={cx}
            y={cy}
            s={cs}
            count={0}
            o={shown[COUNTER] * appO}
            sealed={sealed}
            dead={tint(COUNTER) > 0.5 ? 0 : 1}
            press={click > 0 && click < 0.3 ? Math.sin((click / 0.3) * Math.PI) : 0}
          />
          {tint(COUNTER) <= 0.5 && (
            <rect x={cx - 110 * cs} y={cy - 42 * cs} width={220 * cs} height={84 * cs} rx={18} fill="none" stroke={C.neutral} strokeWidth={3} />
          )}
          <Padlock x={cx + 0 * cs} y={cy - 4} s={1.1} closed={lock} o={cGo > 0.4 ? clamp01(lock * 3) : 0} />
        </g>
      )}
      <Ripple x={HOME_X() + 40} y={HOLE.y + 10} u={click} color={C.browserHi} r={90} />

      {/* names beside nodes */}
      <Txt
        x={lerp(P(COUNTER).x, P(COUNTER).x + 128, wire)}
        y={lerp(P(COUNTER).y + 82, P(COUNTER).y + 10, wire)}
        text="Counter"
        size={28}
        weight={700}
        anchor={wire > 0.5 ? 'start' : 'middle'}
        color={tint(COUNTER) > 0.5 ? C.browserHi : TEXT}
        o={namesO * shown[COUNTER] * appO * (cGo > 0.05 && cGo < 2.9 ? 0 : 1)}
      />

      {/* line 2: the cursor where the clicks are */}
      <Cursor x={lerp(1150, 1110, split)} y={lerp(430, 352, split)} o={s.get(S.curO)} s={1.1} />
      <Txt x={lerp(1068, 1100, split)} y={lerp(342, 522, split)} text="takes clicks" size={28} weight={700} color={C.browserHi} o={s.get(S.clicksO) * clamp01(Math.abs(split - 0.5) * 4 - 1)} />

      {/* line 3: the bundle swells, drawn to scale */}
      {bunO > 0.01 && (
        <g opacity={bunO}>
          <rect x={BAR.x - BAR.w / 2} y={BAR.base - hA} width={BAR.w} height={Math.max(0, hA)} rx={6} fill={C.error} fillOpacity={0.55} stroke={C.errorHi} strokeWidth={2} />
          <rect x={BAR.x - BAR.w / 2} y={BAR.base - hA - hB} width={BAR.w} height={Math.max(0, hB)} rx={6} fill={C.error} fillOpacity={0.8} stroke={C.errorHi} strokeWidth={2} />
          <path d={`M${BAR.x - BAR.w / 2 - 12} ${BAR.base} H${BAR.x + BAR.w / 2 + 12}`} stroke={TEXT} strokeWidth={2.5} opacity={0.7} />
          <Txt x={BAR.x} y={BAR.base - hA / 2 + 8} text="marked 11.2K" size={24} weight={800} color="#fff4f5" o={seg(bunA, 0.7, 1)} />
          <Txt x={BAR.x} y={BAR.base - hA - hB / 2 - 6} text="sanitize-html" size={26} weight={800} color="#fff4f5" o={seg(bunB, 0.85, 1)} />
          <Txt x={BAR.x} y={BAR.base - hA - hB / 2 + 30} text="63.3K" size={30} weight={800} color="#fff4f5" o={seg(bunB, 0.85, 1)} />
          <Txt x={BAR.x} y={BAR.base - (MARKED_K + SANITIZE_K) * PX_PER_K - 50} text="75K" size={34} weight={800} o={s.get(S.totO)} />
          <Txt x={BAR.x} y={BAR.base - (MARKED_K + SANITIZE_K) * PX_PER_K - 16} text="gzipped extra" size={24} weight={700} o={s.get(S.totO)} />
        </g>
      )}

      {/* line 3: plain markup in the browser, and a counter that cannot count */}
      {printO > 0.01 && (
        <g opacity={printO} transform={`translate(${printX} 330)`}>
          <rect x={-190} y={-170} width={380} height={330} rx={18} fill="#e9eef5" fillOpacity={0.08} stroke="#c3ccd8" strokeWidth={2} />
          <Txt x={-160} y={-122} text="plain HTML" size={28} anchor="start" weight={800} color="#c3ccd8" />
          <Bars x={-162} y={-82} w={300} rows={2} />
          <CounterButton id={ID} x={0} y={42} count={0} dead={1} />
          <Ripple x={72} y={62} u={dead % 1} color="#c3ccd8" r={70} />
          <Txt x={0} y={130} text="Counter: no clicks" size={28} weight={700} color={C.errorHi} o={s.get(S.deadO)} />
        </g>
      )}
      <Cursor x={printX + 72} y={392} o={deadCur * printO} />

      {/* line 4: request time */}
      <Clock x={446} y={186} r={30} turn={life * 30} o={s.get(S.clockO)} />
      <Txt x={446} y={248} text="at request time" size={24} weight={700} color={C.serverHi} o={s.get(S.clockO)} />
      <Txt x={446} y={276} text="or at build time" size={22} weight={600} color={C.muted} o={s.get(S.buildO)} />

      {/* line 5: App runs once, fetches, dissolves */}
      {once > 0.01 && once < 1 && <circle cx={app.x} cy={app.y} r={70 + 90 * once} fill="none" stroke={C.serverHi} strokeWidth={5 * (1 - once) + 1} opacity={1 - once} />}
      <Txt x={app.x + 124} y={app.y + 10} text="App runs once" size={26} weight={700} anchor="start" color={C.serverHi} o={s.get(S.onceO)} />
      {fetchP > 0.01 && fetchP < 1 && (
        <g>
          <path d={`M${app.x + 60} ${app.y + 40} Q ${db.x + 30} ${app.y + 60} ${db.x} ${db.y - 40}`} fill="none" stroke={C.serverHi} strokeWidth={3} pathLength={1} strokeDasharray={`${fetchLine} 1`} />
          {fetchBack > 0 &&
            [0, 1].map((k) => {
              const u = clamp01(fetchBack * 1.4 - k * 0.4);
              return <rect key={k} x={lerp(db.x, todos.x - 70, u) - 30} y={lerp(db.y - 10, todos.y + 6 + k * 26, u) - 6} width={60} height={12} rx={6} fill="#e9f1fb" opacity={u > 0 && u < 1 ? 1 : 0} />;
            })}
        </g>
      )}
      {s.get(S.wallO) > 0.01 && (
        <g opacity={s.get(S.wallO)}>
          <path d={`M${WIRE_A} ${SRV.y + 20} V${SRV.y + SRV.h - 20}`} stroke={C.errorHi} strokeWidth={5} strokeDasharray="4 10" strokeLinecap="round" />
          <CodeIcon x={lerp(app.x + 60, WIRE_A - 56, Math.min(1, codeTry))} y={app.y - 14} s={0.7} color={C.serverHi} o={codeTry <= 1 ? clamp01(codeTry * 3) : clamp01(2 - codeTry)} />
          <Txt x={WIRE_A - 16} y={app.y + 62} text="code stays here" size={26} weight={700} anchor="end" color={C.errorHi} />
        </g>
      )}
      <Txt x={app.x} y={app.y + 10} text="output survives" size={30} weight={800} color={C.tapeHi} o={s.get(S.survO)} />
      {s.get(S.survGo) > 0.01 && s.get(S.survGo) < 1 && (() => {
        const u = s.get(S.survGo);
        const gx = u < 0.25 ? lerp(cont.x + 120, WIRE_A, u / 0.25) : lerp(WIRE_A, WIRE_B, (u - 0.25) / 0.75);
        const gy = u < 0.25 ? lerp(cont.y, WIRE_Y, u / 0.25) : WIRE_Y;
        return (
          <g opacity={1 - seg(u, 0.9, 1)}>
            <circle cx={gx} cy={gy} r={26} fill={C.tapeHi} opacity={0.22} />
            <circle cx={gx} cy={gy} r={10} fill={C.tapeHi} />
          </g>
        );
      })()}
      <Ripple x={WIRE_B} y={WIRE_Y} u={seg(s.get(S.survGo), 0.85, 1)} color={C.tapeHi} r={60} />

      {/* line 6: the file says use client; the reference and its promise */}
      {s.get(S.fileO) > 0.01 && (
        <g opacity={s.get(S.fileO)}>
          <FileCard x={GAP_X} y={190} w={250} h={110} color={C.browserHi}>
            <Txt x={GAP_X - 98} y={168} text="Counter.js" size={22} anchor="start" mono weight={600} color={C.muted} />
            <Txt x={GAP_X} y={214} text="'use client'" size={30} mono weight={700} color={C.browserHi} o={s.get(S.useO)} />
          </FileCard>
          <path d={`M${GAP_X + 90} 246 Q ${HOLE.x - 120} 250 ${HOLE.x - 112} ${HOLE.y - 20}`} fill="none" stroke={C.browserHi} strokeWidth={2.5} strokeDasharray="5 6" />
        </g>
      )}
      <Txt x={TAG.x} y={TAG.y + 66} text="a reference" size={26} weight={700} color={C.markerHi} o={s.get(S.refO)} />
      {s.get(S.promise) > 0.01 && (
        <path d={`M${TAG.x + 70} ${TAG.y - 30} Q ${GAP_X} ${TAG.y - 130} ${HOLE.x - 120} ${HOLE.y - 30}`} fill="none" stroke={C.browserHi} strokeWidth={3} strokeDasharray="7 8" pathLength={1} opacity={0.9} />
      )}
      <Txt x={GAP_X} y={172} text="real code" size={28} weight={700} color={C.browserHi} o={s.get(S.laterO)} />
      <Txt x={GAP_X} y={206} text="comes later" size={28} weight={700} color={C.browserHi} o={s.get(S.laterO)} />

      {/* line 7: not HTML, not code */}
      {s.get(S.htmlO) > 0.01 && (
        <g opacity={s.get(S.htmlO)}>
          <rect x={GAP_X - 60} y={150} width={120} height={70} rx={12} fill="#141b26" stroke={C.neutral} strokeWidth={2.5} />
          <Txt x={GAP_X} y={196} text="<html>" size={28} mono weight={700} color={C.neutral} />
          <Cross x={GAP_X} y={185} r={40} u={s.get(S.htmlX)} />
          <Txt x={GAP_X} y={254} text="not HTML" size={26} weight={700} color={C.errorHi} o={s.get(S.htmlX)} />
        </g>
      )}
      {s.get(S.codeO) > 0.01 && (
        <g opacity={s.get(S.codeO)}>
          <CodeIcon x={GAP_X} y={400} s={0.85} color={C.neutral} />
          <Cross x={GAP_X} y={400} r={40} u={s.get(S.codeX)} />
          <Txt x={GAP_X} y={466} text="not code" size={26} weight={700} color={C.errorHi} o={s.get(S.codeX)} />
        </g>
      )}
      <Txt x={rideX} y={WIRE_Y + 74} text="a hole" size={28} weight={700} color={C.markerHi} o={s.get(S.holeO)} />

      {/* line 8: the Counter's code drops into its hole */}
      {drop > 0.01 && drop < 1 && (
        <FileCard x={HOLE.x} y={lerp(120, HOLE.y, drop)} w={150} h={64} color={C.browserHi} o={1 - seg(drop, 0.8, 1)}>
          <Txt x={HOLE.x} y={lerp(120, HOLE.y, drop) + 8} text="Counter.js" size={22} mono weight={700} color={C.browserHi} />
        </FileCard>
      )}

      {/* one tree again, then the roadmap */}
      <Txt x={GAP_X} y={124} text="one tree" size={32} weight={800} o={oneO} />
      <Txt x={GAP_X} y={162} text="again" size={30} weight={700} color={C.muted} o={oneO * (1 - s.get(S.twoO))} />
      <Txt x={GAP_X} y={162} text="two computers" size={30} weight={800} o={s.get(S.twoO)} />
      {['the tape', 'the gate', 'the trip back'].map((label, k) => {
        const u = clamp01(signs - k);
        if (u <= 0.01) return null;
        const y = 372 + k * 54;
        return (
          <g key={label} opacity={u} transform={`translate(0 ${(1 - u) * -14})`}>
            <path d={`M${GAP_X} ${k === 0 ? WIRE_Y + 6 : y - 66} V${y - 28}`} stroke={C.tapeHi} strokeWidth={2} opacity={0.7} />
            <rect x={GAP_X - 100} y={y - 28} width={200} height={42} rx={21} fill="#0f2a20" stroke={C.tapeHi} strokeWidth={2} />
            <Txt x={GAP_X} y={y + 1} text={label} size={26} weight={700} color={C.tapeHi} />
          </g>
        );
      })}
    </Camera>
  );
}

const HOME_X = () => HOLE.x;

/** Flight text streaming along the wire, from the server's edge into the browser's: short pieces of rows. */
const PIECES = ['0:[…]', '$L2', '1:[…]', '2:I[…]', '3:T…', '$@5', '4:{…}'];
function Ribbon({ u, life, scan }: { u: number; life: number; scan: number }) {
  const x0 = WIRE_A - 30;
  const x1 = WIRE_B + 30;
  const w = (x1 - x0) * clamp01(u * 1.05);
  const h = 58;
  const gap = 120;
  const span = PIECES.length * gap;
  const shift = (life * 4200) % span;
  return (
    <g opacity={clamp01(u * 2)}>
      <ellipse cx={(x0 + x1) / 2} cy={WIRE_Y} rx={200} ry={70} fill={`url(#${ID}-gT)`} />
      <rect x={x0} y={WIRE_Y - h / 2} width={w} height={h} rx={12} fill={`url(#${ID}-paper)`} stroke={C.tapeHi} strokeWidth={2} />
      {PIECES.map((p, k) => {
        const px = x0 + 14 + ((k * gap + shift) % span);
        const pw = p.length * 22 * 0.602;
        if (px + pw > x0 + w - 10 || px > x1 - 14 - pw) return null;
        const edge = Math.min(1, (px - x0) / 40, (x1 - (px + pw)) / 40);
        return (
          <text key={k} x={px} y={WIRE_Y + 8} fontSize={22}  fontWeight={700} fill={p.startsWith('$') ? C.markerHi : C.tapeHi} opacity={clamp01(edge)} style={{ whiteSpace: 'pre', fontFamily: FONT.mono }}>
            {p}
          </text>
        );
      })}
      {scan > 0 && scan < 1 && <rect x={lerp(x0, x1, scan) - 30} y={WIRE_Y - h / 2} width={60} height={h} rx={10} fill="#ffffff" opacity={0.3} />}
    </g>
  );
}

/** The browser page of line 0: a window with a heading, a list and a button. */
function PageArt({ w, h }: { w: number; h: number }) {
  return (
    <g>
      <rect x={-w / 2} y={-h / 2 + 10} width={w} height={h} rx={20} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={20} fill={`url(#${ID}-neu)`} stroke={C.neutral} strokeWidth={2.5} />
      {h > 150 && (
        <>
          <path d={`M${-w / 2} ${-h / 2 + 46} H${w / 2}`} stroke={C.neutral} strokeOpacity={0.5} strokeWidth={2} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={-w / 2 + 24 + i * 20} cy={-h / 2 + 23} r={6} fill={C.neutral} opacity={0.6} />
          ))}
          <rect x={-w / 2 + 34} y={-h / 2 + 72} width={w * 0.45} height={20} rx={10} fill={C.neutral} opacity={0.75} />
          <Bars x={-w / 2 + 30} y={-h / 2 + 122} w={w * 0.6} rows={2} />
          <rect x={-w / 2 + 34} y={h / 2 - 72} width={130} height={44} rx={12} fill="none" stroke={C.neutral} strokeWidth={2.5} />
          <rect x={w / 2 - 170} y={-h / 2 + 110} width={130} height={110} rx={12} fill={C.neutral} opacity={0.18} />
        </>
      )}
    </g>
  );
}

export const vizScene = () => scene;
