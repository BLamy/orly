// Two Models, One Log, chapter 1: a strip of turn cards inside your laptop (each a request cap, a stack of tool-call
// beads and an answer cap), all wired to a cloud tower, splits into tall blue turns and short amber ones — and a thread
// between them that might not hold.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  BLUE,
  BLUE_HI,
  CREAM,
  Card,
  CastDefs,
  Chips,
  Cube,
  DIM,
  DocIcon,
  Example,
  FONT,
  Gate,
  Glow,
  Grid,
  INK,
  Label,
  ROSE,
  Thread,
  Tower,
  VBrace,
  along,
  clamp,
  curvePts,
  cut,
  lerp,
  mix,
  pathD,
  span,
  stag,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'two-models-one-log-1';

// ── layout ──
const X0 = 140;
const SW = 96;
const SG = 16;
const N = 7;
const slotX = (i: number) => X0 + i * (SW + SG);
const BASE = 400;
const BAND = 24;
const H = [230, 64, 170, 60, 196, 56, 150];
const TALL = [0, 2, 4, 6];
const SHORT = [1, 3, 5];
const TOWER = { x: 1110, top: 92, h: 250 };
const CUBE = { x: 168, y: 494, s: 56 };
const EDGE_X = 950; // right edge of the laptop outline
const LAP = { x0: 60, y0: 118, x1: EDGE_X, y1: 520 };
const LAP_X0_WIDE = -200; // the outline opens leftwards to make room for the router at the end
// every turn is three parts: a request cap, tool-call beads, an answer cap. Short turns are nearly all cap.
const isShort = (i: number) => SHORT.includes(i);
const capOf = (i: number) => (isShort(i) ? 19 : 14);
const footOf = (i: number) => (isShort(i) ? 17 : 12);

const cx = (i: number) => slotX(i) + SW / 2;
const towerThread = (i: number): Pt[] => {
  const k = TALL.indexOf(i);
  return curvePts([cx(i), BASE - H[i]], [TOWER.x - 46, 196 + k * 28], i === 0 ? 22 : 30, 48);
};
const cubeThread = (i: number): Pt[] => curvePts([cx(i), BASE + BAND], [CUBE.x + 14, CUBE.y - 36], i === 1 ? 12 : 60, 40);
const ARCS: Pt[][] = [
  curvePts([cx(5) - 20, BASE - H[5]], [slotX(0) + SW - 10, BASE - H[0] + 6], -210, 60),
  curvePts([cx(3) - 16, BASE - H[3]], [slotX(0) + SW - 22, BASE - H[0] + 12], -140, 60),
];
const PAIR: Pt[] = curvePts([cx(1), BASE - H[1]], [slotX(0) + SW, BASE - H[0] + 60], -36, 40);

/** where the first card's beads sit (from the bottom up), above its answer cap */
const beadY = (k: number) => BASE - 27 - k * 17;
/** the router at the end: a gate in front of the strip, fed by your request and up to two earlier exchanges */
const GATE = { x: 72, y: 334 };
const TAG = { x: -80, y: 304, w: 124, h: 70 };
/** the two earlier exchanges, each a request card and a reply card, older one on top */
const EX = { x: -180, w: 80, h: 42, gap: 10, rows: [184, 236] };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 205, y: 300, k: 1.85 }, cameraInterp);
  const life = tl.channel('life', 0);
  const slide = tl.channel('slide', 0);
  const h1 = tl.channel('h1', 0);
  const t1Lbl = tl.channel('t1Lbl', 0);
  const docs = tl.channel('docs', 0);
  const code = tl.channel('code', 0);
  const grid = tl.channel('grid', 0);
  const inner = tl.channel('inner', 1);
  const beads = tl.channel('beads', 0);
  const toolLbl = tl.channel('toolLbl', 0);
  const tape = tl.channel('tape', 0);
  const tower = tl.channel('tower', 0);
  const cloudLbl = tl.channel('cloudLbl', 0);
  const wire = tl.channel('wire', 0);
  const travel = tl.channel('travel', 0);
  const ride = tl.channel('ride', 0);
  const lap = tl.channel('lap', 0);
  const leave = tl.channel('leave', 0);
  const leaveLbl = tl.channel('leaveLbl', 0);
  const meter = tl.channel('meter', 0);
  const meterLbl = tl.channel('meterLbl', 0);
  const cap1 = tl.channel('cap1', 0);
  const foot1 = tl.channel('foot1', 0);
  const beadLit = tl.channel('beadLit', 0);
  const bracket = tl.channel('bracket', 0);
  const def1 = tl.channel('def1', 0);
  const def2 = tl.channel('def2', 0);
  const def3 = tl.channel('def3', 0);
  const defOut = tl.channel('defOut', 0);
  const h2 = tl.channel('h2', 0);
  const t2beads = tl.channel('t2beads', 0);
  const t2Lbl = tl.channel('t2Lbl', 0);
  const cube = tl.channel('cube', 0);
  const cubeWire = tl.channel('cubeWire', 0);
  const cubeLbl = tl.channel('cubeLbl', 0);
  const safe = tl.channel('safe', 0);
  const workx = tl.channel('workx', 0);
  const chips = tl.channel('chips', 0);
  const more = tl.channel('more', 0);
  const hard = tl.channel('hard', 0);
  const home = tl.channel('home', 0);
  const arcs = tl.channel('arcs', 0);
  const arcDim = tl.channel('arcDim', 1);
  const dim = tl.channel('dim', 0);
  const pair = tl.channel('pair', 0);
  const strain = tl.channel('strain', 0);
  const question = tl.channel('question', 0);
  const gate = tl.channel('gate', 0);
  const deciderLbl = tl.channel('deciderLbl', 0);
  const fork = tl.channel('fork', 0);
  const wide = tl.channel('wide', 0);
  const hush = tl.channel('hush', 0);
  const tag = tl.channel('tag', 0);
  const exch = tl.channel('exch', 0);
  const gloss = tl.channel('gloss', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the strip slides in; the first card is a big job
  tl.tween(slide, 1, { at: 0, dur: 1.8, ease: ease.move });
  tl.tween(h1, 150, { at: voice.on(0, 'sales'), dur: 0.9, ease: ease.enter });
  tl.tween(t1Lbl, 1, { at: voice.on(0, 'sales'), dur: 0.6, ease: ease.enter });
  tl.tween(docs, 1, { at: voice.on(0, 'opens'), dur: 1.3, ease: ease.linear });
  tl.tween(code, 1, { at: voice.on(0, 'runs code'), dur: 1.6, ease: ease.linear });
  tl.tween(grid, 1, { at: voice.on(0, 'writes'), dur: 0.9, ease: ease.enter });

  // 1 — the card breaks into tool calls that stack up; the record lengthens
  tl.tween(t1Lbl, 0, { at: voice.on(1, 'tool call') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(inner, 0, { at: voice.on(1, 'tool call'), dur: 0.5, ease: ease.enter });
  tl.tween(beads, 6, { at: voice.on(1, 'tool call'), dur: 0.9, ease: ease.move });
  tl.tween(toolLbl, 1, { at: voice.on(1, 'tool call'), dur: 0.5, ease: ease.enter });
  tl.tween(tape, 6, { at: voice.on(1, 'tool call'), dur: 0.9, ease: ease.move });
  tl.tween(cam, { x: 330, y: 300, k: 1.45 }, { at: voice.on(1, 'long'), dur: 1.4, ease: ease.move });
  tl.tween(beads, 11, { at: voice.on(1, 'chains'), dur: 3.4, ease: ease.linear });
  tl.tween(h1, 230, { at: voice.on(1, 'chains'), dur: 3.4, ease: ease.linear });
  tl.tween(tape, 11, { at: voice.on(1, 'chains'), dur: 3.4, ease: ease.linear });
  tl.tween(toolLbl, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });

  // 2 — a big model far away; the documents and the record travel to it
  tl.tween(cam, CAMERA_HOME, { at: voice.on(2, 'big'), dur: 1.6, ease: ease.move });
  tl.tween(tower, 1, { at: voice.on(2, 'big'), dur: 1.6, ease: ease.enter });
  tl.tween(cloudLbl, 1, { at: voice.on(2, 'data center'), dur: 0.6, ease: ease.enter });
  tl.tween(wire, 1, { at: voice.on(2, 'thinking') - 0.3, dur: 1.1, ease: ease.draw });
  tl.tween(travel, 1, { at: voice.on(2, 'travel'), dur: 2.2, ease: ease.linear });
  tl.tween(tape, 14, { at: voice.on(2, 'growing'), dur: 1.0, ease: ease.move });
  tl.tween(ride, 1, { at: voice.on(2, 'growing'), dur: 2.0, ease: ease.move });

  // 3 — files leave the machine; the meter runs
  tl.tween(lap, 1, { at: voice.on(3, 'price'), dur: 0.9, ease: ease.enter });
  tl.tween(leave, 1, { at: voice.on(3, 'leave'), dur: 0.5, ease: ease.enter });
  tl.tween(leaveLbl, 1, { at: voice.on(3, 'leave'), dur: 0.5, ease: ease.enter });
  tl.tween(meter, 0.62, { at: voice.on(3, 'bills'), dur: voice.on(6, 'Hard') - voice.on(3, 'bills'), ease: ease.linear });
  tl.tween(meter, 0.86, { at: voice.on(6, 'Hard'), dur: D - 1 - voice.on(6, 'Hard'), ease: ease.linear });
  tl.tween(meterLbl, 1, { at: voice.on(3, 'bills'), dur: 0.5, ease: ease.enter });
  tl.tween(cloudLbl, 0, { at: voice.on(3, 'bills') - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(leaveLbl, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(meterLbl, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.enter });

  // 4 — a turn is three parts: the request cap, its tool-call beads, the answer cap; then a second, short one
  tl.tween(cam, { x: 400, y: 285, k: 1.3 }, { at: voice.at(4) - 0.4, dur: 1.3, ease: ease.move });
  tl.tween(bracket, 1, { at: voice.on(4, 'Call'), dur: 0.8, ease: ease.draw });
  tl.tween(def1, 1, { at: voice.on(4, 'request'), dur: 0.4, ease: ease.enter });
  tl.tween(cap1, 1, { at: voice.on(4, 'request'), dur: 0.4, ease: ease.enter });
  tl.tween(def2, 1, { at: voice.on(4, 'the tool calls'), dur: 0.4, ease: ease.enter });
  tl.tween(cap1, 0.3, { at: voice.on(4, 'the tool calls'), dur: 0.4, ease: ease.enter });
  tl.tween(beadLit, 1, { at: voice.on(4, 'the tool calls'), dur: 1.0, ease: ease.linear });
  tl.tween(def3, 1, { at: voice.on(4, 'its answer'), dur: 0.4, ease: ease.enter });
  tl.tween(foot1, 1, { at: voice.on(4, 'its answer'), dur: 0.4, ease: ease.enter });
  tl.tween(cap1, 1, { at: voice.on(4, 'a turn'), dur: 0.4, ease: ease.enter });
  tl.tween(cap1, 0, { at: voice.on(4, 'Not every'), dur: 0.6, ease: ease.enter });
  tl.tween(foot1, 0, { at: voice.on(4, 'Not every'), dur: 0.6, ease: ease.enter });
  tl.tween(beadLit, 0, { at: voice.on(4, 'Not every'), dur: 0.6, ease: ease.enter });
  tl.tween(h2, H[1], { at: voice.on(4, 'Not every'), dur: 0.8, ease: ease.enter });
  tl.tween(t2Lbl, 1, { at: voice.on(4, 'Ask'), dur: 0.5, ease: ease.enter });
  tl.tween(t2beads, 1, { at: voice.on(4, 'filter rules'), dur: 0.4, ease: ease.enter });
  tl.tween(t2beads, 2, { at: voice.on(4, 'records'), dur: 0.4, ease: ease.enter });
  tl.tween(t2beads, 0, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(t2Lbl, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.enter });
  // the quiet after line 4: the three parts light again under the bracket, and all of it leaves as line 5 begins
  tl.tween(cap1, 1, { at: voice.end(4) + 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(foot1, 1, { at: voice.end(4) + 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(beadLit, 1, { at: voice.end(4) + 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(defOut, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(cap1, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(foot1, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(beadLit, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });

  // 5 — a small model at home handles it, and nothing crosses the edge
  tl.tween(cam, CAMERA_HOME, { at: voice.at(5), dur: 1.3, ease: ease.move });
  tl.tween(cube, 1, { at: voice.on(5, 'small'), dur: 0.8, ease: ease.enter });
  tl.tween(cubeLbl, 1, { at: voice.on(5, 'laptop'), dur: 0.6, ease: ease.enter });
  tl.tween(cubeWire, 1, { at: voice.on(5, 'small') + 0.3, dur: 0.8, ease: ease.draw });
  tl.tween(safe, 1, { at: voice.on(5, 'leave'), dur: 0.5, ease: ease.enter });
  tl.tween(safe, 0, { at: voice.end(5) + 0.5, dur: 0.8, ease: ease.enter });
  tl.tween(cubeLbl, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.enter });

  // 6 — a model for every turn: hard ones up, easy ones home
  tl.tween(workx, 1, { at: voice.on(6, 'WorkX'), dur: 0.5, ease: ease.enter });
  tl.tween(more, 1, { at: voice.on(6, 'picks'), dur: 1.4, ease: ease.move });
  tl.tween(hard, 1, { at: voice.on(6, 'Hard'), dur: 1.0, ease: ease.move });
  tl.tween(home, 1, { at: voice.on(6, 'stay'), dur: 1.0, ease: ease.move });
  tl.tween(chips, 1, { at: voice.on(6, 'Hard'), dur: 0.6, ease: ease.enter });
  tl.tween(workx, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });

  // 7 — a later turn needs what an early one built
  tl.tween(arcs, 1, { at: voice.on(7, 'much') - 0.1, dur: 1.3, ease: ease.draw });

  // 8 — the question: can the small model keep the thread? The whole stage stays in frame; everything dims but the
  // first blue card, the amber card after it, the thread between them, and the tower (at 40%) with its one line
  tl.tween(dim, 1, { at: voice.on(8, 'question'), dur: 0.9, ease: ease.move });
  tl.tween(pair, 1, { at: voice.on(8, 'When'), dur: 1.0, ease: ease.draw });
  tl.tween(question, 1, { at: voice.on(8, 'can it'), dur: 0.6, ease: ease.enter });
  tl.tween(strain, 1, { at: voice.on(8, 'keep'), dur: 1.2, ease: ease.move });

  // 9 — first, something must decide which turns are easy, from your request and up to two earlier exchanges, before
  // anything is read: the models stay dark until the gate has decided
  tl.tween(dim, 0, { at: voice.at(9), dur: 1.0, ease: ease.move });
  tl.tween(arcDim, 0.4, { at: voice.at(9), dur: 1.0, ease: ease.move });
  tl.tween(cam, { x: 520, y: 330, k: 0.84 }, { at: voice.at(9), dur: 1.4, ease: ease.move });
  tl.tween(wide, 1, { at: voice.at(9), dur: 1.4, ease: ease.move });
  tl.tween(hush, 1, { at: voice.at(9), dur: 0.9, ease: ease.move });
  tl.tween(gate, 1, { at: voice.on(9, 'decide'), dur: 0.7, ease: ease.pop });
  tl.tween(deciderLbl, 1, { at: voice.on(9, 'decide'), dur: 0.5, ease: ease.enter });
  tl.tween(tag, 1, { at: voice.on(9, 'your request'), dur: 0.6, ease: ease.enter });
  tl.tween(exch, 1, { at: voice.on(9, 'up to two'), dur: voice.after(9, 'exchanges') - voice.on(9, 'up to two'), ease: ease.move });
  tl.tween(gloss, 1, { at: voice.on(9, 'two earlier'), dur: 0.5, ease: ease.enter });
  tl.tween(fork, 1, { at: voice.on(9, 'before'), dur: 1.0, ease: ease.draw });
  tl.tween(hush, 0, { at: voice.on(9, 'before') + 1.0, dur: 0.8, ease: ease.move });

  return {
    tl, cam, life, slide, h1, t1Lbl, docs, code, grid, inner, beads, toolLbl, tape, tower, cloudLbl, wire, travel, ride,
    lap, leave, leaveLbl, meter, meterLbl, cap1, foot1, beadLit, bracket, def1, def2, def3, defOut, h2, t2beads, t2Lbl,
    cube, cubeWire, cubeLbl, safe, workx, chips, more, hard, home, arcs, arcDim, dim, pair, strain, question, gate, deciderLbl, fork,
    wide, hush, tag, exch, gloss,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const D = voice.duration;
  const tsec = life * D;
  const slide = v(scene.slide);
  const dx = (1 - slide) * -900;
  const dim = v(scene.dim);
  const hard = v(scene.hard);
  const home = v(scene.home);
  const more = v(scene.more);
  const towerU = v(scene.tower);
  const leave = v(scene.leave);
  const lap = v(scene.lap);
  const hush = v(scene.hush);
  const lapX0 = lerp(LAP.x0, LAP_X0_WIDE, v(scene.wide));

  const heightOf = (i: number) => {
    if (i === 0) return v(scene.h1);
    if (i === 1) return v(scene.h2);
    const order = [2, 3, 4, 5, 6].indexOf(i);
    return H[i] * stag(more, order, 5, 0.45);
  };
  const tintOf = (i: number) => (TALL.includes(i) ? mix(CREAM, BLUE, hard) : mix(CREAM, AMBER, home));
  const keep = (i: number) => (i <= 1 ? 1 : 1 - 0.82 * dim);

  // ── the laptop outline ──
  const outline: ReactNode = lap > 0.01 && (
    <g opacity={lap}>
      <rect x={lapX0} y={LAP.y0} width={LAP.x1 - lapX0} height={LAP.y1 - LAP.y0} rx={24} fill="#ffffff" fillOpacity={0.018} stroke={DIM} strokeOpacity={0.45 * (1 - 0.6 * dim)} strokeWidth={2} />
      <path d={`M${lapX0 - 16},${LAP.y1 + 8} H${LAP.x1 + 16} L${LAP.x1 - 4},${LAP.y1 + 24} H${lapX0 + 4} Z`} fill={DIM} fillOpacity={0.12} stroke={DIM} strokeOpacity={0.4 * (1 - 0.6 * dim)} strokeWidth={1.5} />
      {v(scene.safe) > 0 && (
        <rect x={lapX0} y={LAP.y0} width={LAP.x1 - lapX0} height={LAP.y1 - LAP.y0} rx={24} fill="none" stroke={AMBER} strokeOpacity={0.7 * v(scene.safe)} strokeWidth={3} />
      )}
    </g>
  );

  // ── the film strip band ──
  const holes: ReactNode[] = [];
  for (let k = 0; k < 40; k++) {
    const x = X0 - 12 + k * 20;
    if (x > slotX(N - 1) + SW + 6) break;
    holes.push(<rect key={`a${k}`} x={x} y={BASE + 5} width={9} height={5} rx={1.5} fill={CREAM} opacity={0.35} />);
    holes.push(<rect key={`b${k}`} x={x} y={BASE + 14} width={9} height={5} rx={1.5} fill={CREAM} opacity={0.35} />);
  }
  const band = (
    <g transform={`translate(${dx},0)`} opacity={1 - 0.75 * dim}>
      <rect x={X0 - 20} y={BASE} width={slotX(N - 1) + SW + 20 - (X0 - 20)} height={BAND} rx={4} fill={CREAM} fillOpacity={0.07} stroke={CREAM} strokeOpacity={0.55} strokeWidth={1.2} />
      {holes}
      {Array.from({ length: N }, (_, i) => (
        <rect key={i} x={slotX(i)} y={BASE - 40} width={SW} height={40} rx={8} fill="none" stroke={CREAM} strokeOpacity={0.16 * (1 - clamp(heightOf(i) / 30))} strokeDasharray="4 5" />
      ))}
    </g>
  );

  // ── the record tape ──
  const tapeLen = v(scene.tape) * 34;
  const tapeEl = tapeLen > 1 && (
    <g transform={`translate(${dx},0)`} opacity={1 - 0.75 * dim}>
      <rect x={X0 - 20} y={BASE + BAND + 9} width={tapeLen} height={8} rx={4} fill={CREAM} opacity={0.85} />
      {Array.from({ length: Math.floor(v(scene.tape)) }, (_, k) => (
        <line key={k} x1={X0 - 20 + (k + 1) * 34} x2={X0 - 20 + (k + 1) * 34} y1={BASE + BAND + 9} y2={BASE + BAND + 17} stroke="#000" strokeOpacity={0.45} strokeWidth={1.5} />
      ))}
    </g>
  );

  // ── the first card's insides ──
  const c0x = slotX(0);
  const h1 = v(scene.h1);
  const innerOp = v(scene.inner);
  const docsU = v(scene.docs);
  const codeU = v(scene.code);
  const gridU = v(scene.grid);
  const insides: ReactNode[] = [];
  if (innerOp > 0.01 && h1 > 40) {
    for (let k = 0; k < 3; k++) {
      const u = stag(docsU, k, 3, 0.5);
      if (u <= 0 || u >= 1) continue;
      insides.push(<DocIcon key={`d${k}`} x={c0x + 30 + k * 18} y={lerp(BASE - 20, BASE - h1 + 40, u)} s={1.15} op={Math.sin(Math.PI * u) * innerOp} />);
    }
    if (codeU > 0) {
      const lens = [52, 34, 60, 28, 46, 38, 56];
      lens.forEach((L, k) => {
        const y = BASE - 30 - ((k * 12 + codeU * 60) % 84);
        const fade = Math.min(1, (y - (BASE - h1 + 24)) / 18, (BASE - 20 - y) / 18);
        if (fade <= 0) return;
        insides.push(<rect key={`c${k}`} x={c0x + 14 + (k % 3) * 6} y={y} width={L} height={4} rx={2} fill={k % 2 ? AMBER_HI : BLUE_HI} opacity={fade * 0.75 * innerOp * clamp(codeU * 6)} />);
      });
    }
    insides.push(<Grid key="grid" x={c0x + 14} y={BASE - h1 + 26} w={SW - 28} h={56} cols={4} rows={4} fill={gridU} op={innerOp} />);
  }
  const nb = v(scene.beads);
  const lit = (tsec * 2.2) % Math.max(1, Math.ceil(nb));
  const swept = v(scene.beadLit) * (Math.ceil(nb) + 1);
  for (let k = 0; k < Math.ceil(nb); k++) {
    const u = clamp(nb - k);
    const hot = Math.max(0, 1 - Math.abs(lit - k) / 1.2, clamp(swept - k));
    insides.push(
      <g key={`b${k}`} opacity={u}>
        <circle cx={c0x + SW / 2} cy={beadY(k)} r={6.2} fill={CREAM} opacity={0.35 + 0.65 * hot} />
        <circle cx={c0x + SW / 2} cy={beadY(k)} r={6.2} fill="none" stroke={CREAM} strokeWidth={1} />
      </g>,
    );
  }

  // ── the cards: a request cap, tool-call beads, an answer cap ──
  const bead = (x: number, y: number, hot: number, key: string) => (
    <g key={key}>
      <circle cx={x} cy={y} r={6.2} fill={CREAM} opacity={0.35 + 0.65 * hot} />
      <circle cx={x} cy={y} r={6.2} fill="none" stroke={CREAM} strokeWidth={1} />
    </g>
  );
  const t2beads = v(scene.t2beads);
  const beadsOf = (i: number, h: number): ReactNode => {
    if (i === 0) return insides;
    const room = h - capOf(i) - footOf(i);
    if (isShort(i)) {
      if (room < 14) return null;
      const y = BASE - footOf(i) - room / 2;
      return [0, 1].map((k) => bead(cx(i) + (k ? 14 : -14), y, i === 1 ? clamp(t2beads - k) : 0, `sb${k}`));
    }
    const n = Math.floor((room - 14) / 17);
    return Array.from({ length: Math.max(0, n) }, (_, k) => bead(cx(i), beadY(k), 0, `tb${k}`));
  };
  const cards = Array.from({ length: N }, (_, i) => {
    const h = heightOf(i);
    if (h <= 0.5) return null;
    return (
      <Card
        key={i}
        id={ID}
        x={slotX(i)}
        base={BASE}
        w={SW}
        h={h}
        tint={tintOf(i)}
        op={keep(i)}
        cap={capOf(i)}
        foot={footOf(i)}
        capLit={i === 0 ? v(scene.cap1) : 0}
        footLit={i === 0 ? v(scene.foot1) : 0}
      >
        {beadsOf(i, h)}
      </Card>
    );
  });

  // ── threads to the tower and the cube, with things flowing along them ──
  const wire = v(scene.wire);
  const threads: ReactNode[] = [];
  const flows: ReactNode[] = [];
  const flow = (pts: Pt[], color: string, n: number, speed: number, key: string, crossing: boolean, op: number) => {
    for (let k = 0; k < n; k++) {
      const f = (tsec * speed + k / n) % 1;
      const p = along(pts, f);
      const out = crossing && leave > 0 && p[0] > EDGE_X;
      const c = out ? mix(color, ROSE, leave) : color;
      flows.push(
        <g key={`${key}${k}`} opacity={op * Math.min(1, f * 8, (1 - f) * 8)}>
          {out && <circle cx={p[0]} cy={p[1]} r={11} fill={ROSE} opacity={0.22 * leave} />}
          <circle cx={p[0]} cy={p[1]} r={3.4} fill={c} />
        </g>,
      );
    }
  };
  let thread0: ReactNode = null;
  TALL.forEach((i) => {
    const pts = towerThread(i);
    const drawn = i === 0 ? wire : hard;
    if (drawn <= 0 || heightOf(i) < 10) return;
    const col = mix(CREAM, BLUE, i === 0 ? Math.max(hard, 0.15) : hard);
    threads.push(<path key={`t${i}`} d={pathD(cut(pts, drawn))} fill="none" stroke={col} strokeWidth={1.6} strokeOpacity={0.75 * keep(i)} />);
    // while the rest dims, the first card keeps one thin blue line to the tower
    if (i === 0) thread0 = <path d={pathD(cut(pts, drawn))} fill="none" stroke={BLUE} strokeWidth={1.6} strokeOpacity={0.85} />;
    if (drawn >= 1) flow(pts, mix(CREAM, BLUE_HI, hard), 4, 0.16, `ft${i}`, true, keep(i));
  });
  SHORT.forEach((i) => {
    const pts = cubeThread(i);
    const drawn = i === 1 ? v(scene.cubeWire) : home;
    if (drawn <= 0 || heightOf(i) < 10) return;
    threads.push(<path key={`s${i}`} d={pathD(cut(pts, drawn))} fill="none" stroke={AMBER} strokeWidth={1.8} strokeOpacity={0.85 * keep(i)} />);
    if (drawn >= 1) flow(pts, AMBER_HI, 2, 0.22, `fs${i}`, false, keep(i) * (1 - 0.8 * dim));
  });

  // documents and the record travelling up the first wire
  const p0 = towerThread(0);
  const travel = v(scene.travel);
  for (let k = 0; k < 3; k++) {
    const u = stag(travel, k, 3, 0.55);
    if (u <= 0 || u >= 1) continue;
    const p = along(p0, u);
    flows.push(<DocIcon key={`doc${k}`} x={p[0]} y={p[1]} s={1.2} op={Math.min(1, u * 6, (1 - u) * 6)} />);
  }
  const ride = v(scene.ride);
  if (ride > 0 && ride < 1) {
    const seg = cut(p0, ride).slice(-8);
    flows.push(<path key="ride" d={pathD(seg)} fill="none" stroke={CREAM} strokeWidth={7} strokeLinecap="round" opacity={Math.min(1, (1 - ride) * 5)} />);
  }
  // the crossing flash on the outline's edge
  const crossY = (p0.find((p) => p[0] >= EDGE_X) ?? p0[p0.length - 1])[1];

  // ── the meter beside the tower ──
  const meterU = v(scene.meter);
  const segs: ReactNode[] = [];
  const NS = 22;
  if (towerU > 0.3) {
    for (let k = 0; k < NS; k++) {
      const on = meterU * NS > k + 0.5;
      segs.push(<rect key={k} x={1194} y={340 - (k + 1) * 11 + 2} width={16} height={8} rx={2} fill={on ? BLUE : 'none'} stroke={BLUE} strokeOpacity={0.4} opacity={on ? 0.95 : 0.6} />);
    }
  }

  // ── arcs back to the first card ──
  const arcsU = v(scene.arcs);
  const arcEls = ARCS.map((pts, k) => {
    const u = stag(arcsU, k, 2, 0.7);
    if (u <= 0) return null;
    return <Thread key={k} pts={cut(pts, u)} width={k === 0 ? 3 : 2} glow={1} op={v(scene.arcDim) * (1 - 0.85 * dim)} />;
  });

  // ── the pair ──
  const pairU = v(scene.pair);
  const strain = v(scene.strain);

  // ── gate and fork, fed by your request and up to two earlier exchanges ──
  const gateU = v(scene.gate);
  const forkU = v(scene.fork);
  const GX = GATE.x;
  const GY = GATE.y;
  const forkUp = curvePts([GX, GY - 42], [GX + 26, GY - 170], -30, 24);
  const forkDown = curvePts([GX, GY + 54], [CUBE.x - 34, CUBE.y - 30], 30, 24);
  const tagU = v(scene.tag);
  const exch = v(scene.exch);
  const slip = (x: number, y: number, op: number, ghost: boolean, key: string) => (
    <g key={key} opacity={op}>
      <rect x={x - TAG.w / 2} y={y - TAG.h / 2} width={TAG.w} height={TAG.h} rx={10} fill="#05070c" fillOpacity={0.85} />
      <rect x={x - TAG.w / 2} y={y - TAG.h / 2} width={TAG.w} height={TAG.h} rx={10} fill={CREAM} fillOpacity={ghost ? 0.07 : 0.16} stroke={CREAM} strokeOpacity={ghost ? 0.7 : 0.95} strokeWidth={1.6} strokeDasharray={ghost ? '6 4' : undefined} />
      <rect x={x - TAG.w / 2 + 5} y={y - TAG.h / 2 + 5} width={TAG.w - 10} height={8} rx={3} fill={CREAM} opacity={ghost ? 0.35 : 0.6} />
      <rect x={x - TAG.w / 2 + 12} y={y - 1} width={TAG.w * 0.55} height={5} rx={2.5} fill={CREAM} opacity={ghost ? 0.35 : 0.7} />
      <rect x={x - TAG.w / 2 + 12} y={y + 10} width={TAG.w * 0.38} height={5} rx={2.5} fill={CREAM} opacity={ghost ? 0.35 : 0.7} />
    </g>
  );
  /** a small ghost card: the request has its cap on top, the reply its closing cap at the bottom (as on a turn card) */
  const ghost = (x: number, y: number, reply: boolean, key: string) => (
    <g key={key}>
      <rect x={x} y={y} width={EX.w} height={EX.h} rx={8} fill="#05070c" fillOpacity={0.85} />
      <rect x={x} y={y} width={EX.w} height={EX.h} rx={8} fill={CREAM} fillOpacity={0.07} stroke={CREAM} strokeOpacity={0.75} strokeWidth={1.5} strokeDasharray="6 4" />
      <rect x={x + 5} y={reply ? y + EX.h - 13 : y + 5} width={EX.w - 10} height={8} rx={3} fill={CREAM} opacity={0.4} />
      <rect x={x + 10} y={reply ? y + 10 : y + 20} width={EX.w * 0.55} height={4} rx={2} fill={CREAM} opacity={0.4} />
      <rect x={x + 10} y={reply ? y + 19 : y + 29} width={EX.w * 0.36} height={4} rx={2} fill={CREAM} opacity={0.4} />
    </g>
  );
  const feedEls: ReactNode[] = [];
  const feedLine = (from: Pt, op: number, key: string, bow: number) => {
    const feed = curvePts(from, [GX - 44, GY - 18], bow, 20);
    feedEls.push(<path key={`${key}l`} d={pathD(feed)} fill="none" stroke={CREAM} strokeOpacity={0.35 * op} strokeWidth={1.4} strokeDasharray="3 5" />);
    for (let k = 0; k < 3; k++) {
      const f = (tsec * 0.7 + k / 3) % 1;
      const p = along(feed, f);
      feedEls.push(<circle key={`${key}${k}`} cx={p[0]} cy={p[1]} r={3.6} fill={CREAM} opacity={op * Math.min(1, f * 6, (1 - f) * 6)} />);
    }
  };
  if (tagU > 0.01) {
    // exactly two earlier exchanges, each a request card and a reply card, sliding in one after the other
    EX.rows.forEach((y, k) => {
      const u = stag(exch, k, 2, 0.6);
      if (u <= 0.01) return;
      const off = (1 - u) * -40;
      feedEls.push(
        <g key={`ex${k}`} opacity={u}>
          {ghost(EX.x + off, y - EX.h / 2 - 2, false, 'q')}
          {ghost(EX.x + EX.w + EX.gap + off, y - EX.h / 2 + 2, true, 'a')}
        </g>,
      );
      if (u >= 1) feedLine([EX.x + 2 * EX.w + EX.gap + 6, y + 4], tagU, `fx${k}`, -14);
    });
    feedEls.push(slip(TAG.x, TAG.y, tagU, false, 'tag'));
    feedLine([TAG.x + TAG.w / 2 + 6, TAG.y], tagU, 'fd', -10);
  }

  const cam = s.get(scene.cam);
  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      <Camera {...cam}>
        {outline}
        {lap > 0 && leave > 0 && (
          <g opacity={leave * (0.6 + 0.4 * Math.sin(tsec * 5)) * (1 - dim)}>
            <circle cx={EDGE_X} cy={crossY} r={22} fill={ROSE} opacity={0.25} />
            <line x1={EDGE_X} x2={EDGE_X} y1={crossY - 34} y2={crossY + 34} stroke={ROSE} strokeWidth={3} strokeLinecap="round" />
          </g>
        )}
        <g opacity={(1 - 0.6 * dim) * (1 - 0.7 * hush)}>
          <Tower id={ID} x={TOWER.x} top={TOWER.top} h={TOWER.h} rise={towerU} busy={tsec * 0.35} glow={0.6 * (1 - hush)} />
        </g>
        <g opacity={(1 - 0.8 * dim) * (1 - 0.7 * hush)}>
          <g opacity={towerU}>{segs}</g>
        </g>
        <Cube x={CUBE.x} y={CUBE.y} s={CUBE.s} wake={v(scene.cube)} dark={0.85 * hush} op={clamp(v(scene.cube) * 2) * (1 - 0.7 * dim)} pulse={Math.sin(tsec * 2)} />
        <g opacity={(1 - 0.8 * dim) * (1 - 0.6 * hush)}>{threads}</g>
        <g opacity={dim * (1 - 0.6 * hush)}>{thread0}</g>
        {band}
        {tapeEl}
        <g transform={`translate(${dx},0)`}>{cards}</g>
        <g opacity={1 - 0.75 * hush}>{flows}</g>
        {arcEls}
        {pairU > 0 && (
          <Thread
            pts={cut(PAIR, pairU)}
            width={4}
            glow={1 - strain}
            thin={strain}
            wave={tsec * 6}
            waveAmp={5 * strain}
            op={dim}
          />
        )}
        {feedEls}
        <Gate x={GX} y={GY} s={1.85} op={gateU} spin={tsec * 1.4} />
        {forkU > 0 && (
          <g>
            <path d={pathD(cut(forkUp, forkU))} fill="none" stroke={BLUE} strokeWidth={4} strokeLinecap="round" />
            <path d={pathD(cut(forkDown, forkU))} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
            <Glow x={GX} y={GY} r={50} color={CREAM} op={forkU * 0.6} />
          </g>
        )}

        {/* labels */}
        <Label x={slotX(0) - 6} y={BASE - 150 - 36} text="Turn 1: sales report" size={18} anchor="start" op={v(scene.t1Lbl)} />
        <Example x={slotX(0) - 6} y={BASE - 150 - 14} op={v(scene.t1Lbl)} anchor="start" size={13} />
        {/* a turn = request + tool calls + answer */}
        <VBrace x={slotX(0) - 16} y0={BASE - H[0] - 2} y1={BASE + 2} side={-1} color={CREAM} op={1 - v(scene.defOut)} grow={v(scene.bracket)} />
        {v(scene.def1) > 0.01 && (
          <text x={slotX(0) - 18} y={BASE - H[0] - 32} fontSize={24} fontFamily={FONT} fontWeight={600} fill={INK} dominantBaseline="middle" opacity={1 - v(scene.defOut)}>
            <tspan fillOpacity={v(scene.def1)}>turn = request</tspan>
            <tspan fillOpacity={v(scene.def2)}> + tool calls</tspan>
            <tspan fillOpacity={v(scene.def3)}> + answer</tspan>
          </text>
        )}
        <g opacity={v(scene.toolLbl)}>
          <line x1={c0x + SW / 2 + 10} y1={beadY(3)} x2={c0x + SW + 26} y2={beadY(3)} stroke={CREAM} strokeWidth={1.2} opacity={0.7} />
          <Label x={c0x + SW + 32} y={beadY(3)} text="tool call" size={22} anchor="start" />
        </g>
        <Label x={TOWER.x} y={TOWER.top + TOWER.h + 34} text="cloud model" size={28} color={BLUE_HI} op={v(scene.cloudLbl)} />
        <Label x={EDGE_X + 8} y={crossY + 64} text="files leave" size={26} color={ROSE} op={v(scene.leaveLbl)} />
        <Label x={TOWER.x + 20} y={TOWER.top + TOWER.h + 34} text="meter running" size={26} color={BLUE_HI} op={v(scene.meterLbl)} />
        <Label x={slotX(1) + 2} y={BASE - H[1] - 54} text="Turn 2: why was an order left out?" size={22} anchor="start" op={v(scene.t2Lbl)} />
        <Example x={slotX(1) + 2} y={BASE - H[1] - 26} op={v(scene.t2Lbl)} anchor="start" size={18} />
        <Label x={CUBE.x + 50} y={CUBE.y + 6} text="laptop model" size={28} color={AMBER_HI} anchor="start" op={v(scene.cubeLbl)} />
        <Label x={505} y={154} text="WorkX" size={34} weight={700} spacing={1} op={v(scene.workx)} />
        <Label x={EX.x - 2} y={LAP.y0 - 20} text="up to two earlier exchanges" size={27} anchor="start" color={CREAM} op={clamp(exch * 2)} />
        {/* what an exchange is, right over the two ghost pairs (each a request card and a reply card) */}
        <Label x={EX.x - 2} y={EX.rows[0] - EX.h / 2 - 22} text="exchange = request + reply" size={25} weight={500} anchor="start" color="#d9d1bd" op={v(scene.gloss)} />
        <Label x={TAG.x} y={TAG.y + TAG.h / 2 + 28} text="your request" size={27} op={tagU} />
        {/* the post that decides, named here; chapter two calls it the router */}
        <Label x={GATE.x - 8} y={GATE.y + 80} text="the decider" size={27} anchor="end" op={v(scene.deciderLbl)} />
      </Camera>
      <Chips x={48} y={44} op={v(scene.chips)} />
      <Label x={640} y={92} text="Can it keep the thread?" size={46} weight={700} color={INK} op={v(scene.question)} />
    </g>
  );
}
export const vizScene = () => scene;
