// The wasm-vm Proof Loop, chapter 1: the queue of 760 tasks gives up one cell, which becomes a task card; the worker's
// "it works" floats up as a light claim, the recorded run unspools as heavy tape and tips the scale; the card walks
// pending → in progress → implemented, a wall only the critic opens, and falls back on refuted; the grid returns with
// 559 of 760 lit.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BAD, CLAIM, CRITIC, Check, ClaimBubble, Cross, DIM, Defs, FONT, GOOD, Glow, HALO, INK, Lock, MONO, Magnifier,
  CodeLines, Pill, QCOLS, QUEUE_RANK, QUEUE_TOTAL, QUEUE_VERIFIED, Reel, SLATE, STATUS_COLOR, Stamp, TEAL, TEAL_HI, Tape,
  TaskCard, Token, Txt, WORKER, along, bump, cellXY, clamp, gridPaths, lerp, polyD, smooth, stag,
} from './cast';
import type { GridGeom, Pt } from './cast';

const voice = voiceTrack(recording);
const ID = 'wasm-vm-loop-1';

// ---------------------------------------------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------------------------------------------
const G: GridGeom = { x0: 92, y0: 122, pitch: 20, size: 16 };
const GRID_W = QCOLS * G.pitch;
const RIGHT_X = 1060; // the column for the big number
const CHOSEN = 23; // the task the worker takes: the top one whose dependencies are verified
const DEPS = [4, 12, 17];
const SNAKE: Pt[] = (() => {
  const pts: Pt[] = [];
  for (let r = 0; r < 20; r++) {
    const a = cellXY(G, r * QCOLS);
    const b = cellXY(G, r * QCOLS + QCOLS - 1);
    if (r % 2 === 0) pts.push(a, b);
    else pts.push(b, a);
  }
  return pts;
})();

const CARD = { x: 560, y: 318, w: 460, h: 280 };
const CARD_SMALL = { x: 330, y: 186, k: 0.8 };

// the tape across the stage
const TAPE = { x: 150, y: 412, w: 1050, h: 96, cell: 42 };
const ECALLS = [5, 12, 19];

// the balance scale
const PIVOT = { x: 640, y: 206 };
const ARM = 280;
const STRING = 136;

// the rail
const RAIL_Y = 330;
const STOPS = [250, 470, 690, 1050];
const STOP_NAMES = ['pending', 'in progress', 'implemented', 'verified'];
const WALL_X = 870;
const RCARD = { w: 200, h: 112, y: 252 };
const W_Y = 446; // the worker walks below the rail
const LOOP: Pt[] = [
  { x: STOPS[2], y: RCARD.y },
  { x: 790, y: 330 },
  { x: 790, y: 450 },
  { x: STOPS[1], y: 450 },
  { x: STOPS[1], y: RCARD.y },
];
const LOOP_ARROW: Pt[] = [
  { x: 800, y: 372 },
  { x: 800, y: 452 },
  { x: STOPS[1] - 10, y: 452 },
  { x: STOPS[1] - 10, y: 372 },
];

// ---------------------------------------------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const fin = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const fout = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0: the queue
  const gridOp = ch('gridOp');
  const rustLbl = ch('rustLbl');
  const loopBadge = ch('loopBadge');
  const lit = ch('lit');
  const counter = ch('counter');
  const snake = ch('snake');
  const head = ch('head');
  fin(gridOp, 0, 0.45);
  fin(rustLbl, voice.on(0, 'full processor') - 0.05, 0.5);
  fin(loopBadge, voice.on(0, 'built by') - 0.05, 0.6, ease.pop);
  tl.tween(lit, 1, { at: voice.on(0, 'Seven'), dur: 1.8, ease: ease.linear });
  fin(counter, voice.on(0, 'Seven') - 0.1, 0.4);
  tl.tween(snake, 1, { at: voice.on(0, 'one ordered') - 0.05, dur: 1.1, ease: ease.draw });
  tl.tween(head, CHOSEN, { at: voice.on(0, 'worked'), dur: voice.on(1, 'top') - voice.on(0, 'worked'), ease: ease.linear });
  fout(rustLbl, voice.end(0) + 0.2, 0.5);
  fout(loopBadge, voice.end(0) + 0.2, 0.5);

  // line 1: a worker takes the top ready task
  const worker = ch('worker');
  const walk = ch('walk');
  const deps = ch('deps');
  const depsOk = ch('depsOk');
  const lift = ch('lift');
  const ico = ch('ico'); // 0..3, the three steps
  const satisfied = ch('satisfied');
  fin(worker, voice.at(1) - 0.1, 0.4);
  tl.tween(walk, 1, { at: voice.at(1), dur: voice.on(1, 'top') - voice.at(1), ease: ease.move });
  tl.tween(deps, 1, { at: voice.on(1, 'whose'), dur: 0.8, ease: ease.draw });
  tl.tween(depsOk, 1, { at: voice.on(1, 'all verified'), dur: 0.5, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.after(1, 'verified') + 0.05, dur: 0.9, ease: ease.move });
  fout(gridOp, voice.after(1, 'verified') + 0.05, 0.7);
  tl.tween(ico, 1, { at: voice.on(1, 'reads'), dur: 0.5, ease: ease.enter });
  tl.tween(ico, 2, { at: voice.on(1, 'implements'), dur: 0.5, ease: ease.enter });
  tl.tween(ico, 3, { at: voice.on(1, 'runs'), dur: 0.5, ease: ease.enter });
  fin(satisfied, voice.on(1, 'satisfied') - 0.1, 0.5, ease.pop);
  fout(counter, voice.end(1) + 0.3, 0.5);

  // line 2: "it works" is a claim
  const bubble = ch('bubble');
  const claimTag = ch('claimTag');
  tl.tween(cam, { x: 640, y: 330, k: 1.07 }, { at: voice.at(2), dur: 4.0, ease: ease.move });
  tl.tween(bubble, 1, { at: voice.on(2, 'says') - 0.1, dur: 0.9, ease: ease.enter });
  fin(claimTag, voice.on(2, 'that is a claim'), 0.45, ease.pop);

  // line 3: the recording is evidence; the scale
  const shift = ch('shift');
  const tape = ch('tape');
  const ticks = ch('ticks');
  const ecall = ch('ecall');
  const chips = ch('chips');
  const replay = ch('replay');
  const evid = ch('evid');
  const scaleOp = ch('scaleOp');
  const toPans = ch('toPans');
  const tilt = ch('tilt');
  const cardOut = ch('cardOut');
  tl.tween(cam, CAMERA_HOME, { at: voice.at(3) - 0.6, dur: 1.0, ease: ease.move });
  tl.tween(shift, 1, { at: voice.at(3) - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(tape, 1, { at: voice.on(3, 'deterministic'), dur: 1.8, ease: ease.move });
  tl.tween(ticks, 1, { at: voice.on(3, 'every instruction'), dur: 1.3, ease: ease.linear });
  fin(ecall, voice.on(3, 'syscall') - 0.1, 0.5, ease.pop);
  fin(chips, voice.on(3, 'syscall') + 0.4, 0.6);
  tl.tween(replay, 1, { at: voice.on(3, 'replayable'), dur: 1.9, ease: ease.linear });
  fin(evid, voice.on(3, 'that is evidence'), 0.45, ease.pop);
  fout(ecall, voice.on(3, 'The scale') - 0.4, 0.4);
  fin(cardOut, voice.on(3, 'The scale') - 0.3, 0.5);
  fin(scaleOp, voice.on(3, 'The scale') - 0.1, 0.5);
  tl.tween(toPans, 1, { at: voice.on(3, 'The scale'), dur: 0.9, ease: ease.move });
  tl.tween(tilt, 1, { at: voice.on(3, 'tips') - 0.1, dur: 1.0, ease: ease.pop });

  // line 4: the doctrine
  const toDoctrine = ch('toDoctrine');
  const trustText = ch('trustText');
  const strike = ch('strike');
  const tape2 = ch('tape2');
  const sweep = ch('sweep');
  const lens = ch('lens');
  const sessionLbl = ch('sessionLbl');
  fout(scaleOp, voice.at(4) - 0.4, 0.5);
  tl.tween(toDoctrine, 1, { at: voice.at(4) - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(trustText, 1, { at: voice.on(4, 'doctrine'), dur: 0.6, ease: ease.move });
  tl.tween(strike, 1, { at: voice.on(4, 'not trust'), dur: 0.6, ease: ease.draw });
  fout(bubble, voice.on(4, 'here is the session') - 0.1, 0.5);
  tl.tween(tape2, 1, { at: voice.on(4, 'here is the session'), dur: 1.0, ease: ease.move });
  tl.tween(sweep, 1, { at: voice.on(4, 'worked'), dur: 1.3, ease: ease.linear });
  fin(sessionLbl, voice.on(4, 'session') - 0.1, 0.5);
  tl.tween(lens, 1, { at: voice.on(4, 'Interrogate'), dur: 0.6, ease: ease.pop });

  // line 5: the rail
  const tape2Out = ch('tape2Out');
  const rail = ch('rail');
  const rcard = ch('rcard');
  const stopLit = ch('stopLit'); // 0..3
  const cardStop = ch('cardStop');
  const wall = ch('wall');
  const bumpW = ch('bumpW');
  tl.tween(tape2Out, 1, { at: voice.at(5) - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(rail, 1, { at: voice.at(5), dur: 1.0, ease: ease.draw });
  fin(rcard, voice.on(5, 'task') - 0.1, 0.6, ease.pop);
  tl.tween(stopLit, 1, { at: voice.on(5, 'Pending') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(stopLit, 2, { at: voice.on(5, 'in progress') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(cardStop, 1, { at: voice.on(5, 'in progress') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(stopLit, 3, { at: voice.on(5, 'implemented') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(cardStop, 2, { at: voice.on(5, 'implemented') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(wall, 1, { at: voice.on(5, 'hard wall') - 0.1, dur: 0.55, ease: ease.pop });
  tl.tween(bumpW, 1, { at: voice.on(5, 'Implemented is') , dur: 1.2, ease: ease.linear });

  // line 6: only the verifier
  const critic = ch('critic');
  const door = ch('door');
  const vStop = ch('vStop');
  const lock = ch('lock');
  const selfStamp = ch('selfStamp');
  const selfCross = ch('selfCross');
  fin(critic, voice.on(6, 'separate') - 0.1, 0.6, ease.pop);
  fin(vStop, voice.on(6, 'grant') - 0.15, 0.4);
  tl.tween(door, 1, { at: voice.on(6, 'grant') - 0.15, dur: 0.4, ease: ease.move });
  tl.tween(cardStop, 3, { at: voice.on(6, 'grant') + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(door, 0, { at: voice.on(6, 'grant') + 1.1, dur: 0.4, ease: ease.move });
  fin(lock, voice.on(6, 'Verified') - 0.05, 0.5, ease.pop);
  tl.tween(selfStamp, 1, { at: voice.on(6, 'no worker') - 0.2, dur: 0.6, ease: ease.move });
  fin(selfCross, voice.on(6, 'stamps') - 0.1, 0.35, ease.pop);

  // line 7: refuted, back to in progress
  const back = ch('back');
  const card2 = ch('card2');
  const refStamp = ch('refStamp');
  const loopU = ch('loopU');
  const arrow = ch('arrow');
  const teeth = ch('teeth');
  const bite = ch('bite');
  fout(selfStamp, voice.end(6) + 0.2, 0.4);
  fout(selfCross, voice.end(6) + 0.2, 0.4);
  tl.tween(back, 1, { at: voice.at(7) - 0.3, dur: 1.0, ease: ease.move });
  fin(card2, voice.at(7) - 0.1, 0.5, ease.pop);
  tl.tween(refStamp, 1, { at: voice.on(7, 'breaks') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(arrow, 1, { at: voice.on(7, 'drops') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(loopU, 1, { at: voice.on(7, 'drops'), dur: voice.after(7, 'in progress') - voice.on(7, 'drops'), ease: ease.move });
  fin(teeth, voice.on(7, 'teeth') - 0.15, 0.5, ease.pop);
  tl.tween(bite, 1, { at: voice.on(7, 'bite') - 0.1, dur: 0.6, ease: ease.linear });

  // line 8: back to the grid, 559 lit
  const railOut = ch('railOut');
  const home = ch('home');
  const grid2 = ch('grid2');
  const ver = ch('ver');
  const big = ch('big');
  const of760 = ch('of760');
  const verWord = ch('verWord');
  const criticOver = ch('criticOver');
  const darkTag = ch('darkTag');
  const peek = ch('peek');
  fin(railOut, voice.at(8) - 0.2, 0.6);
  tl.tween(home, 1, { at: voice.at(8) - 0.1, dur: 0.9, ease: ease.move });
  fin(grid2, voice.at(8) - 0.2, 0.6);
  fin(big, voice.at(8), 0.4);
  tl.tween(ver, 1, { at: voice.at(8) + 0.1, dur: 1.5, ease: ease.move });
  fin(of760, voice.on(8, '760') - 0.05, 0.45);
  fin(verWord, voice.on(8, 'verified') - 0.05, 0.45);
  fin(darkTag, voice.after(8, 'far') , 0.5);
  fin(criticOver, voice.on(8, 'critic') - 0.6, 0.6);
  tl.tween(peek, 1, { at: voice.on(8, 'Next') - 0.05, dur: 0.9, ease: ease.move });

  return {
    tl, cam, life, gridOp, rustLbl, loopBadge, lit, counter, snake, head, worker, walk, deps, depsOk, lift, ico, satisfied,
    bubble, claimTag, shift, tape, ticks, ecall, chips, replay, evid, scaleOp, toPans, tilt, cardOut, toDoctrine, trustText,
    strike, tape2, sweep, lens, sessionLbl, tape2Out, rail, rcard, stopLit, cardStop, wall, bumpW, critic, door, vStop, lock,
    selfStamp, selfCross, back, card2, refStamp, loopU, arrow, teeth, bite, railOut, home, grid2, ver, big, of760, verWord,
    criticOver, darkTag, peek,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------------------------------------------
function StepIcon({ x, kind, on, label }: { x: number; kind: 0 | 1 | 2; on: number; label: string }) {
  const c = on > 0.5 ? TEAL_HI : '#6f8296';
  const s = 1 + 0.12 * bump(on);
  return (
    <g transform={`translate(${x},-8) scale(${s})`}>
      <rect x={-44} y={-44} width={88} height={88} rx={16} fill={HALO} fillOpacity={0.5} stroke={c} strokeWidth={3} />
      {kind === 0 && (
        <g stroke={c} strokeWidth={4} strokeLinecap="round" fill="none">
          <path d="M-18,-26h26l10,10v42h-36z" />
          <path d="M-10,-6h20M-10,4h20M-10,14h14" />
        </g>
      )}
      {kind === 1 && (
        <text y={12} fontFamily={MONO} fontSize={34} fontWeight={800} fill={c} textAnchor="middle">
          {'</>'}
        </text>
      )}
      {kind === 2 && <path d="M-12,-20L20,0L-12,20Z" fill={c} />}
      {on > 0.01 && <Check x={30} y={-34} s={14} u={on} width={6} />}
      <text y={76} fontFamily={FONT} fontSize={25} fontWeight={700} fill={c} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);

  // ---- the grid (lines 0-1 and 8) ----
  const gridOp = g(scene.gridOp);
  const grid2 = g(scene.grid2);
  const lit = g(scene.lit);
  const litN = Math.round(lit * QUEUE_TOTAL);
  const ver = g(scene.ver);
  const verN = Math.round(ver * QUEUE_VERIFIED);
  const depsOk = g(scene.depsOk);
  const head = g(scene.head);
  const headI = Math.floor(head);
  const lift = g(scene.lift);
  const home = g(scene.home);

  let gridEl = null;
  if (gridOp > 0.01) {
    const [dark, litP, teal] = gridPaths(
      G,
      (i) => {
        if (i === CHOSEN && lift > 0.02) return -1;
        if (DEPS.includes(i) && depsOk > 0.5) return 2;
        return i < litN ? 1 : 0;
      },
      3,
    );
    const hp = cellXY(G, headI);
    gridEl = (
      <g opacity={gridOp}>
        <path d={dark} fill="#141c2a" stroke="#33415c" strokeWidth={1} />
        <path d={litP} fill={SLATE} />
        <path d={teal} fill={TEAL} />
        {g(scene.snake) > 0.01 && (
          <path d={polyD(SNAKE)} fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={1.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g(scene.snake)} />
        )}
        {head > 0.01 || g(scene.snake) > 0.9 ? (
          <g>
            <circle cx={hp.x} cy={hp.y} r={20} fill={`url(#${ID}-glow-teal)`} />
            <rect x={hp.x - 10} y={hp.y - 10} width={20} height={20} rx={3} fill={TEAL_HI} stroke={HALO} strokeWidth={2} />
          </g>
        ) : null}
      </g>
    );
  }

  let grid2El = null;
  if (grid2 > 0.01) {
    const [dark, teal] = gridPaths(G, (i) => (i === CHOSEN && home < 0.98 ? -1 : QUEUE_RANK[i] < verN ? 1 : 0), 2);
    grid2El = (
      <g opacity={grid2}>
        <path d={dark} fill="#141c2a" stroke="#26324a" strokeWidth={1} />
        <path d={teal} fill={TEAL} />
      </g>
    );
  }

  // ---- worker token ----
  const worker = g(scene.worker);
  const walk = g(scene.walk);
  const chosen = cellXY(G, CHOSEN);
  const shift = g(scene.shift);
  const cardOut = g(scene.cardOut);
  const railOut = g(scene.railOut);
  const rcard = g(scene.rcard);
  const cardStop = g(scene.cardStop);
  const bumpW = g(scene.bumpW);
  const wall = g(scene.wall);
  const bob = Math.sin(life * 2.1) * 3;
  const back = g(scene.back);

  const wTop: Pt = { x: lerp(110, chosen.x - 34, smooth(walk)), y: 80 };
  const wCard: Pt = { x: CARD.x - CARD.w / 2 - 90, y: CARD.y + 40 };
  const wSmall: Pt = { x: 96, y: 186 };
  let wp = lift > 0 ? { x: lerp(wTop.x, wCard.x, smooth(lift)), y: lerp(wTop.y, wCard.y, smooth(lift)) } : wTop;
  if (shift > 0) wp = { x: lerp(wp.x, wSmall.x, smooth(shift)), y: lerp(wp.y, wSmall.y, smooth(shift)) };
  let workerOp = worker * (1 - cardOut);
  // on the rail: behind the card, then against the wall
  const stopX = (k: number) => {
    const i = Math.min(2, Math.floor(k));
    return lerp(STOPS[i], STOPS[Math.min(3, i + 1)], k - i);
  };
  const railCardX = stopX(cardStop);
  if (rcard > 0.01) {
    const behind = Math.min(railCardX, STOPS[2]);
    const atWall = WALL_X - 18 - 32;
    const push = bumpW > 0 ? smooth(clamp(bumpW * 2)) - 0.12 * bump(clamp((bumpW - 0.5) * 2)) : 0;
    wp = { x: lerp(lerp(behind, atWall, push), STOPS[0], smooth(back)), y: W_Y };
    workerOp = rcard * (1 - railOut);
  }

  // ---- card (lines 1-4) ----
  const ico = g(scene.ico);
  const satisfied = g(scene.satisfied);
  const cardK = lerp(G.size / CARD.w, 1, smooth(lift));
  let cx = lerp(chosen.x, CARD.x, smooth(lift));
  let cy = lerp(chosen.y, CARD.y, smooth(lift));
  let ck = cardK;
  if (shift > 0) {
    cx = lerp(cx, CARD_SMALL.x, smooth(shift));
    cy = lerp(cy, CARD_SMALL.y, smooth(shift));
    ck = lerp(ck, CARD_SMALL.k, smooth(shift));
  }
  const cardOp = clamp(lift * 4) * (1 - cardOut);

  // ---- bubble ----
  const bubble = g(scene.bubble);
  const claimTag = g(scene.claimTag);
  const toPans = g(scene.toPans);
  const tilt = g(scene.tilt);
  const toDoctrine = g(scene.toDoctrine);
  const trustText = g(scene.trustText);
  const strike = g(scene.strike);
  const angle = -14 * tilt * Math.PI / 180 * -1; // right side down
  const panL: Pt = { x: PIVOT.x - Math.cos(angle) * ARM, y: PIVOT.y - Math.sin(angle) * ARM + STRING };
  const panR: Pt = { x: PIVOT.x + Math.cos(angle) * ARM, y: PIVOT.y + Math.sin(angle) * ARM + STRING };
  const bA: Pt = { x: 900, y: lerp(270, 196, smooth(bubble)) };
  const bB: Pt = { x: 700, y: 150 };
  let bp = { x: lerp(bA.x, bB.x, smooth(shift)), y: lerp(bA.y, bB.y, smooth(shift)) };
  bp = { x: lerp(bp.x, panL.x, smooth(toPans)), y: lerp(bp.y, panL.y - 46, smooth(toPans)) };
  bp = { x: lerp(bp.x, 640, smooth(toDoctrine)), y: lerp(bp.y, 270, smooth(toDoctrine)) };
  const bScale = lerp(1, 0.78, smooth(toPans) * (1 - smooth(toDoctrine)));
  const bubbleBob = Math.sin(life * 1.6) * 4;

  // ---- tape (line 3) ----
  const tape = g(scene.tape);
  const ticks = g(scene.ticks);
  const ecall = g(scene.ecall);
  const chips = g(scene.chips);
  const replay = g(scene.replay);
  const evid = g(scene.evid);
  const tapeScroll = life * 0.6;
  const coil = smooth(toPans);
  const tapeOp = 1 - coil;

  // ---- tape again (line 4) ----
  const tape2 = g(scene.tape2);
  const sweep = g(scene.sweep);
  const lens = g(scene.lens);
  const sessionLbl = g(scene.sessionLbl);
  const tape2Out = g(scene.tape2Out);

  // ---- rail (lines 5-7) ----
  const rail = g(scene.rail);
  const stopLit = g(scene.stopLit);
  const critic = g(scene.critic);
  const door = g(scene.door);
  const vStop = g(scene.vStop);
  const lock = g(scene.lock);
  const selfStamp = g(scene.selfStamp);
  const selfCross = g(scene.selfCross);
  const card2 = g(scene.card2);
  const refStamp = g(scene.refStamp);
  const loopU = g(scene.loopU);
  const arrow = g(scene.arrow);
  const teeth = g(scene.teeth);
  const bite = g(scene.bite);
  const railOp = rail > 0 ? 1 - railOut : 0;
  const statusAt = (k: number) => STOP_NAMES[Math.min(3, Math.round(k))];

  // ---- end (line 8) ----
  const big = g(scene.big);
  const of760 = g(scene.of760);
  const verWord = g(scene.verWord);
  const criticOver = g(scene.criticOver);
  const darkTag = g(scene.darkTag);
  const peek = g(scene.peek);

  // the card on the rail; at the end it shrinks home into its cell
  const loopP = along(LOOP, loopU);
  const c2x = loopU > 0 ? loopP.x : STOPS[2];
  const c2y = loopU > 0 ? loopP.y : RCARD.y;
  const c2k = loopU > 0 ? 1 - 0.2 * bump(loopU) : 1;
  const c2status = loopU <= 0 ? 'implemented' : loopU < 0.96 ? 'refuted' : 'in progress';
  const homeX = lerp(c2x, chosen.x, smooth(home));
  const homeY = lerp(c2y, chosen.y, smooth(home));
  const homeK = lerp(c2k, G.size / RCARD.w, smooth(home));

  const cam = s.get(scene.cam);
  return (
    <Camera {...cam}>
      <Defs id={ID} />
      <Glow id={ID} x={640} y={330} r={620} tone="stage" />

      {gridEl}
      {grid2El}

      {/* line 0 labels */}
      <Txt x={G.x0} y={92} size={28} anchor="start" color={DIM} opacity={g(scene.rustLbl)}>
        a processor emulator, written in Rust
      </Txt>
      {g(scene.loopBadge) > 0.01 && (
        <g transform={`translate(${G.x0 + GRID_W - 30},${88}) rotate(${life * 40}) scale(${g(scene.loopBadge)})`}>
          <path d="M-16,-10A19,19 0 1 1 -12,14" fill="none" stroke={TEAL_HI} strokeWidth={4.5} strokeLinecap="round" />
          <path d="M-24,-14L-15,-1L-6,-14Z" fill={TEAL_HI} />
        </g>
      )}
      <Txt x={G.x0 + GRID_W - 64} y={98} size={24} anchor="end" color={TEAL_HI} opacity={g(scene.loopBadge)}>
        agent loop
      </Txt>
      {g(scene.counter) > 0.01 && (
        <g opacity={g(scene.counter)}>
          <Txt x={RIGHT_X} y={300} size={124} weight={800} color={INK}>
            {litN}
          </Txt>
          <Txt x={RIGHT_X} y={352} size={34} color={DIM}>
            tasks
          </Txt>
          <Txt x={RIGHT_X} y={410} size={28} color={DIM} opacity={clamp(g(scene.snake) * 2)}>
            one ordered queue
          </Txt>
          <Txt x={RIGHT_X} y={452} size={28} color={TEAL_HI} opacity={clamp(head)}>
            one at a time
          </Txt>
        </g>
      )}

      {/* dependency lines */}
      {gridOp > 0.01 && g(scene.deps) > 0.01 && (
        <g opacity={gridOp}>
          {DEPS.map((d, k) => {
            const a = cellXY(G, d);
            const p = `M${chosen.x},${chosen.y}Q${(a.x + chosen.x) / 2},${a.y - 46 - k * 10} ${a.x},${a.y}`;
            return (
              <path key={d} d={p} fill="none" stroke={depsOk > 0.5 ? TEAL_HI : INK} strokeWidth={2.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g(scene.deps)} />
            );
          })}
          {DEPS.map((d) => {
            const a = cellXY(G, d);
            return <Check key={`c${d}`} x={a.x} y={a.y - 22} s={9} u={depsOk} width={4} color={GOOD} />;
          })}
          <Txt x={cellXY(G, 12).x} y={cellXY(G, 12).y + 58} size={24} color={TEAL_HI} opacity={depsOk * (1 - lift)}>
            dependencies verified
          </Txt>
        </g>
      )}

      {/* the card of lines 1-4 */}
      {cardOp > 0.01 && (
        <TaskCard id={ID} x={cx} y={cy + bob * shift} w={CARD.w} h={CARD.h} scale={ck} opacity={cardOp} status="in progress" statusU={clamp((lift - 0.5) * 2)} glow={0.5 * lift}>
          <StepIcon x={-130} kind={0} on={clamp(ico)} label="read" />
          <StepIcon x={0} kind={1} on={clamp(ico - 1)} label="implement" />
          <StepIcon x={130} kind={2} on={clamp(ico - 2)} label="run" />
          {satisfied > 0.01 && (
            <g transform={`translate(0,${102}) scale(${0.7 + 0.3 * satisfied})`}>
              <Pill x={0} y={0} text="satisfied" color={WORKER} filled size={26} opacity={satisfied} />
            </g>
          )}
        </TaskCard>
      )}

      {/* the tape of line 3 */}
      {tape > 0.01 && tapeOp > 0.01 && (
        <g opacity={tapeOp} transform={`translate(${coil * 400},${-coil * 60}) `}>
          <Reel id={ID} x={TAPE.x - 50} y={TAPE.y} r={44} spin={life * 90} />
          <Tape
            id={ID}
            x={TAPE.x}
            y={TAPE.y}
            w={TAPE.w}
            h={TAPE.h}
            cell={TAPE.cell}
            reveal={tape}
            ticks={ticks}
            chipsEvery={6}
            chips={chips}
            mark={(i, mx, my) =>
              ECALLS.includes(i) && ecall > 0.01 ? (
                <g opacity={ecall}>
                  <rect x={mx - TAPE.cell / 2 + 2} y={my - 30} width={TAPE.cell - 4} height={60} fill={CRITIC} fillOpacity={0.35} />
                </g>
              ) : null
            }
          />
          {ecall > 0.01 && (
            <path
              d={ECALLS.map((i) => `M${TAPE.x + (i + 0.5) * TAPE.cell},${TAPE.y + 52}V${TAPE.y + 64}`).join('') + `M${TAPE.x + (ECALLS[0] + 0.5) * TAPE.cell},${TAPE.y + 64}H${TAPE.x + (ECALLS[2] + 0.5) * TAPE.cell}`}
              stroke={CRITIC}
              strokeWidth={3}
              opacity={ecall}
              fill="none"
            />
          )}
          <Txt x={TAPE.x + (ECALLS[1] + 0.5) * TAPE.cell} y={TAPE.y + 96} size={26} color={CRITIC} opacity={ecall}>
            ecall = a system call by the emulated program
          </Txt>
          {replay > 0.01 && replay < 0.999 && (
            <g>
              <rect x={TAPE.x + replay * TAPE.w - 3} y={TAPE.y - 62} width={6} height={124} rx={3} fill={INK} />
              <Pill x={TAPE.x + replay * TAPE.w} y={TAPE.y - 82} text="replay" color={INK} size={22} />
            </g>
          )}
          {replay > 0.999 && <Glow id={ID} x={TAPE.x + 24 * TAPE.cell} y={TAPE.y - 48} r={40} tone="teal" opacity={1 - evid * 0.5} />}
          {evid > 0.01 && (
            <g transform={`translate(${TAPE.x + TAPE.w * 0.72},${TAPE.y - 84}) scale(${0.6 + 0.4 * evid})`}>
              <Pill x={0} y={0} text="EVIDENCE" color={TEAL_HI} filled size={28} opacity={evid} />
            </g>
          )}
        </g>
      )}

      {/* the balance scale */}
      {g(scene.scaleOp) > 0.01 && (
        <g opacity={g(scene.scaleOp)}>
          <path d={`M${PIVOT.x},${PIVOT.y}V${PIVOT.y + 250}M${PIVOT.x - 70},${PIVOT.y + 250}H${PIVOT.x + 70}`} stroke="#7d8aa0" strokeWidth={8} strokeLinecap="round" />
          <path d={`M${panL.x},${panL.y - STRING}L${panR.x},${panR.y - STRING}`} stroke="#c7d0dc" strokeWidth={9} strokeLinecap="round" />
          <circle cx={PIVOT.x} cy={PIVOT.y} r={11} fill={TEAL_HI} stroke={HALO} strokeWidth={3} />
          {[panL, panR].map((p, k) => (
            <g key={k}>
              <path d={`M${p.x},${p.y - STRING}L${p.x - 70},${p.y}M${p.x},${p.y - STRING}L${p.x + 70},${p.y}`} stroke="#8995a8" strokeWidth={2.5} />
              <path d={`M${p.x - 86},${p.y}H${p.x + 86}A86,26 0 0 1 ${p.x - 86},${p.y}Z`} fill="#2a3446" stroke="#c7d0dc" strokeWidth={3} />
            </g>
          ))}
          <Reel id={ID} x={panR.x} y={panR.y - 40} r={lerp(8, 40, coil)} spin={life * 60} />
          <Txt x={panL.x} y={panL.y + 68} size={34} color={CLAIM} weight={700}>
            claim
          </Txt>
          <Txt x={panR.x} y={panR.y + 68} size={34} color={TEAL_HI} weight={700}>
            evidence
          </Txt>
        </g>
      )}

      {/* the bubble: "it works", later "trust me, I checked" */}
      {bubble > 0.01 && (
        <g transform={`translate(0,${bubbleBob * (1 - toPans) })`}>
          <ClaimBubble x={bp.x} y={bp.y} text="“It works.”" size={40} scale={bScale} opacity={bubble * (1 - trustText)} />
          <ClaimBubble x={bp.x} y={bp.y} text="“Trust me, I checked.”" size={46} opacity={bubble * trustText} />
          {strike > 0.01 && (
            <g opacity={bubble}>
              <line x1={bp.x - 290} y1={bp.y + 34} x2={bp.x - 290 + 580 * strike} y2={bp.y + 34 - 70 * strike} stroke={HALO} strokeWidth={16} strokeLinecap="round" />
              <line x1={bp.x - 290} y1={bp.y + 34} x2={bp.x - 290 + 580 * strike} y2={bp.y + 34 - 70 * strike} stroke={BAD} strokeWidth={9} strokeLinecap="round" />
            </g>
          )}
          {claimTag > 0.01 && toPans < 0.5 && (
            <g transform={`translate(${bp.x},${bp.y + 74}) scale(${0.6 + 0.4 * claimTag})`}>
              <Pill x={0} y={0} text="= a claim" color={CLAIM} filled size={28} opacity={claimTag * (1 - clamp(toPans * 2))} />
            </g>
          )}
        </g>
      )}

      {/* the whole session, line 4 */}
      {tape2 > 0.01 && tape2Out < 0.99 && (
        <g opacity={1 - tape2Out}>
          <Reel id={ID} x={150 - 50} y={360} r={44} spin={life * 90} />
          <Tape id={ID} x={150} y={360} w={1050} h={96} cell={42} reveal={tape2 * (1 - tape2Out)} chipsEvery={6} scroll={tapeScroll} glow={sweep > 0 ? 1 : 0} />
          {sweep > 0.01 && (
            <rect x={150} y={360 - 58} width={1050 * sweep} height={116} rx={10} fill="none" stroke={TEAL_HI} strokeWidth={4} opacity={0.9} />
          )}
          <Txt x={640} y={270} size={36} color={TEAL_HI} weight={700} opacity={sessionLbl}>
            The session, in full
          </Txt>
          {lens > 0.01 && (
            <g>
              <Magnifier x={760} y={lerp(120, 352, lens)} r={46} rot={0} opacity={clamp(lens * 3)} />
              <Txt x={900} y={500} size={34} color={CRITIC} weight={700} opacity={lens}>
                Interrogate it
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* the rail */}
      {railOp > 0.01 && (
        <g opacity={railOp}>
          <line x1={150} y1={RAIL_Y} x2={150 + 1020 * rail} y2={RAIL_Y} stroke={TEAL} strokeOpacity={0.18} strokeWidth={30} strokeLinecap="round" />
          <line x1={150} y1={RAIL_Y} x2={150 + 1020 * rail} y2={RAIL_Y} stroke="#7d8ba3" strokeWidth={10} strokeLinecap="round" />
          <line x1={150} y1={RAIL_Y} x2={150 + 1020 * rail} y2={RAIL_Y} stroke={INK} strokeOpacity={0.12} strokeWidth={10} strokeDasharray="4 22" strokeDashoffset={-life * 20} />
          {STOPS.map((x, i) => {
            const on = i < 3 ? clamp(stopLit - i) : vStop;
            if (i === 3 && vStop < 0.01) return null;
            const c = STATUS_COLOR[STOP_NAMES[i]];
            return (
              <g key={i}>
                <circle cx={x} cy={RAIL_Y} r={18} fill={on > 0.5 ? c : '#223047'} stroke={on > 0.01 ? c : '#56657e'} strokeWidth={4} opacity={i === 3 ? vStop : rail > 0.3 ? 1 : 0} />
                <Txt x={x} y={RAIL_Y + 52} size={28} color={c} opacity={on}>
                  {STOP_NAMES[i]}
                </Txt>
              </g>
            );
          })}
          {/* the wall */}
          {wall > 0.01 && (
            <g>
              <rect x={WALL_X - 18} y={W_Y + 40 - 330 * wall} width={36} height={330 * wall} rx={6} fill="#3a4458" stroke="#b9c3d2" strokeWidth={3} />
              {door > 0.01 && (
                <rect x={WALL_X - 20} y={RAIL_Y - 136} width={40} height={150 * door} fill={HALO} />
              )}
              {teeth > 0.01 &&
                [0, 1, 2, 3, 4, 5].map((k) => {
                  const ty = RAIL_Y - 160 + k * 34;
                  const sz = 14 * teeth * (1 + 0.5 * bump(bite));
                  return (
                    <path key={k} d={`M${WALL_X - 18},${ty}l${-sz},${8}l${sz},${8}M${WALL_X + 18},${ty}l${sz},${8}l${-sz},${8}`} fill={BAD} stroke={BAD} strokeWidth={2} strokeLinejoin="round" />
                  );
                })}
              <Txt x={WALL_X} y={W_Y + 40 - 330 - 14} size={28} color="#c9d2de" opacity={clamp(wall * 2) * (1 - critic)}>
                wall
              </Txt>
            </g>
          )}
          {/* the critic, beyond the wall */}
          {critic > 0.01 && (
            <g>
              <Token id={ID} x={975} y={112} kind="C" r={32} opacity={critic} />
              <Txt x={1030} y={112} size={30} anchor="start" color={CRITIC} weight={700} opacity={critic}>
                critic
              </Txt>
              <Txt x={1030} y={146} size={24} anchor="start" color={CRITIC} opacity={critic * vStop}>
                only the verifier
              </Txt>
            </g>
          )}
          {/* verified is final */}
          <Txt x={STOPS[3]} y={RAIL_Y + 90} size={26} color={GOOD} opacity={lock}>
            verified = final
          </Txt>

          {/* the refutation loop */}
          {arrow > 0.01 && (
            <g>
              <path d={polyD(LOOP_ARROW)} fill="none" stroke={BAD} strokeWidth={5} strokeDasharray="12 8" strokeDashoffset={-life * 30} opacity={0.9} clipPath={`url(#${ID}-loopclip)`} />
              <defs>
                <clipPath id={`${ID}-loopclip`}>
                  <rect x={STOPS[1] - 40} y={360} width={(800 - STOPS[1] + 60) * 1} height={110 * clamp(arrow * 3)} />
                </clipPath>
              </defs>
              <path d={`M${STOPS[1] - 24},${386}L${STOPS[1] - 10},${364}L${STOPS[1] + 4},${386}Z`} fill={BAD} opacity={clamp((arrow - 0.8) * 5)} />
              {teeth > 0.01 &&
                [0, 1, 2, 3, 4, 5, 6].map((k) => {
                  const tx = STOPS[1] + 30 + k * 44;
                  const sz = 13 * teeth * (1 + 0.6 * bump(clamp(bite * 2 - k * 0.1)));
                  return <path key={k} d={`M${tx - 9},452L${tx},${452 - sz}L${tx + 9},452Z`} fill={BAD} />;
                })}
              <Txt x={(STOPS[1] + 800) / 2} y={498} size={28} color={BAD} weight={700} opacity={clamp(arrow * 2)}>
                refuted → in progress
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* worker token */}
      {workerOp > 0.01 && (
        <g>
          <Token id={ID} x={wp.x} y={wp.y + (rcard > 0 ? 0 : bob)} kind="W" r={rcard > 0 ? 28 : 26} opacity={workerOp} />
          <Txt
            x={rcard > 0 ? wp.x - 42 : lift > 0.5 ? wp.x : wp.x + 40}
            y={rcard > 0 ? wp.y + 9 : lift > 0.5 ? wp.y + 62 : wp.y + 9}
            size={26}
            anchor={rcard > 0 ? 'end' : lift > 0.5 ? 'middle' : 'start'}
            color={WORKER}
            weight={700}
            opacity={workerOp * (shift > 0.5 && rcard <= 0 ? 0 : 1)}
          >
            {rcard > 0 ? 'worker' : 'a worker'}
          </Txt>
          {selfStamp > 0.01 && (
            <g opacity={selfStamp}>
              <circle cx={wp.x + 4 + 14 * selfStamp} cy={wp.y - 58 - 10 * selfStamp} r={20} fill={HALO} stroke={GOOD} strokeWidth={5} />
              <Check x={wp.x + 4 + 14 * selfStamp} y={wp.y - 58 - 10 * selfStamp} s={9} width={4} />
              <Cross x={wp.x + 4 + 14 * selfStamp} y={wp.y - 58 - 10 * selfStamp} s={26} opacity={selfCross} />
            </g>
          )}
        </g>
      )}

      {/* the card on the rail (first task), then the next task */}
      {rcard > 0.01 && railOut < 0.99 && (
        <TaskCard
          id={ID}
          x={railCardX}
          y={RCARD.y}
          rim={STATUS_COLOR[statusAt(cardStop)]}
          w={RCARD.w}
          h={RCARD.h}
          scale={0.6 + 0.4 * rcard}
          opacity={rcard * (1 - railOut)}
        >
          <CodeLines x={-76} y={2} w={lock > 0.01 ? 96 : 150} lines={3} gap={18} seed={3} thick={6} color="#5f7f8c" />
          {lock > 0.01 && <Lock x={66} y={8} s={1.25 * (0.6 + 0.4 * lock)} closed={lock} color={GOOD} opacity={clamp(lock * 3)} />}
        </TaskCard>
      )}
      {card2 > 0.01 && (
        <TaskCard
          id={ID}
          x={home > 0 ? homeX : c2x}
          y={home > 0 ? homeY : c2y}
          w={RCARD.w}
          h={RCARD.h}
          rim={STATUS_COLOR[c2status]}
          scale={(0.6 + 0.4 * card2) * (home > 0 ? homeK : c2k)}
          opacity={card2 * (1 - clamp((home - 0.55) * 4))}
        >
          <CodeLines x={-76} y={2} w={150} lines={3} gap={18} seed={5} thick={6} color="#5f7f8c" />
          <Stamp x={0} y={14} kind="refuted" land={refStamp} size={0.62} />
        </TaskCard>
      )}

      {/* the end: 559 of 760 */}
      {big > 0.01 && (
        <g opacity={big}>
          <Txt x={RIGHT_X} y={292} size={124} weight={800} color={TEAL_HI}>
            559
          </Txt>
          <Txt x={RIGHT_X - 6} y={346} size={38} color={INK} anchor="end" opacity={of760}>
            / 760
          </Txt>
          <Txt x={RIGHT_X + 6} y={346} size={38} color={TEAL_HI} anchor="start" opacity={verWord}>
            verified
          </Txt>
        </g>
      )}
      {darkTag > 0.01 && (
        <g opacity={darkTag}>
          <rect x={RIGHT_X - 150} y={412} width={24} height={24} rx={3} fill="#141c2a" stroke="#4a5873" strokeWidth={2} />
          <Txt x={RIGHT_X - 116} y={432} size={24} anchor="start" color={DIM}>
            not verified:
          </Txt>
          <Txt x={RIGHT_X} y={470} size={24} color={DIM}>
            pending · blocked · cancelled
          </Txt>
        </g>
      )}
      {criticOver > 0.01 && (
        <g opacity={criticOver}>
          <Token id={ID} x={lerp(220, 700, 0.5 + 0.5 * Math.sin(life * 0.5))} y={lerp(210, 330, 0.5 + 0.5 * Math.sin(life * 0.37 + 1))} kind="C" r={30} label="critic" labelSize={26} />
        </g>
      )}
      {peek > 0.01 && (
        <g opacity={peek}>
          <Tape id={ID} x={1280 - 150 * smooth(peek)} y={560} w={300} h={70} cell={34} scroll={life * 0.8} chipsEvery={5} />
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
