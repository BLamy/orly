// Awakening Static Worlds, chapter 2: the world opens into a room; Setup changes its start, three gates reshape each step.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  ActionToken,
  CastDefs,
  DIM,
  FAIL,
  FROST,
  GREEN_LIT,
  Glow,
  ID,
  INK,
  Learner,
  Membrane,
  OBS,
  ObsToken,
  RED,
  RED_LIT,
  Txt,
  UI,
  Verifier,
  World,
  clamp,
  lerp,
  mixHex,
  quad,
  smooth,
  span,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const WX = 770;
const WY = 290;
const WS = 330;
const X0 = WX - WS / 2; // 605
const Y0 = WY - WS / 2; // 125
const RING = WS + 56;
const BAND = 22;
const LX = 125;
const LY = 290;
const VX = 1160;
const VY = 290;
const LANE = 290;
const GATE = { action: 290, observation: 390, transition: 490 } as const;
const TOK0 = LX + 44; // where a token leaves the learner
const ROOM_IN = 655; // where a token disappears into the room
const FLOOR = Y0 + 232;
const MUG_COUNTER: [number, number] = [672, FLOOR - 38];
const MUG_HELD: [number, number] = [742, Y0 + 92];
const MUG_DRAWER: [number, number] = [862, FLOOR - 18];
const DRAWER = { x: 818, y: FLOOR - 40, w: 92, h: 40 };
const DESK_Y = FLOOR - 54;
const TAPE = ['take mug 1', 'open drawer 1', 'put mug 1 in drawer 1', 'close drawer 1'];
const TAPE_Y0 = 196;
const TAPE_DY = 52;

/** a token's x along the lane, from the learner (0) to the room (1) */
const laneX = (p: number): number => lerp(TOK0, ROOM_IN, p);
const laneP = (x: number): number => (x - TOK0) / (ROOM_IN - TOK0);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ChannelRef<number>, at: number, dur = 0.5, to = 1, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  // line 0: lever 1, where the task begins
  const enter = ch('enter');
  on(enter, 0, 0.5);
  const lever1 = ch('lever1');
  on(lever1, 0.2, 0.5);
  on(lever1, voice.on(1, 'Stage') - 0.3, 0.4, 0);
  const startSlide = ch('startSlide');
  on(startSlide, voice.on(0, 'begins'), 0.8, 1, ease.move);
  on(startSlide, voice.on(0, 'success') + 0.1, 0.8, 0, ease.move);
  const unchanged = ch('unchanged');
  on(unchanged, voice.on(0, 'success'));
  on(unchanged, voice.at(1) + 1.6, 0.4, 0);
  const startLab = ch('startLab', 0);
  on(startLab, 0.3);
  on(startLab, voice.at(1), 0.4, 0);

  // line 1: Stage = Setup, a fixed action list
  const stageTag = ch('stageTag');
  on(stageTag, voice.on(1, 'Stage'));
  on(stageTag, voice.on(1, 'Setup'), 0.4, 0);
  const setupTag = ch('setupTag');
  on(setupTag, voice.on(1, 'Setup'));
  on(setupTag, voice.on(2, 'same task') - 0.3, 0.4, 0);
  const tape = ch('tape');
  tl.tween(tape, 1, { at: voice.on(1, 'deterministic'), dur: 1.6, ease: ease.linear });
  const tapeOut = ch('tapeOut');
  on(tapeOut, voice.on(2, 'same task'), 0.6, 1, ease.move);
  const sameList = ch('sameList');
  on(sameList, voice.on(1, 'deterministic') + 0.6);
  on(sameList, voice.at(2) - 0.1, 0.4, 0);

  // line 2: the replay, then the policy looks
  const eye = ch('eye', 1);
  on(eye, voice.at(2) - 0.2, 0.3, 0);
  const playT0 = voice.on(2, 'replay');
  const play = ch('play'); // 0..4: which action of the tape is playing
  tl.tween(play, 4, { at: playT0, dur: 2.8, ease: ease.linear });
  on(eye, playT0 + 2.9, 0.35, 1);
  const mug = ch('mug'); // 0 counter, 1 held, 2 in the drawer
  tl.tween(mug, 1, { at: playT0, dur: 0.65, ease: ease.move });
  tl.tween(mug, 2, { at: playT0 + 1.4, dur: 0.65, ease: ease.move });
  const drawer = ch('drawer'); // 0 closed, 1 open
  tl.tween(drawer, 1, { at: playT0 + 0.7, dur: 0.6, ease: ease.move });
  tl.tween(drawer, 0, { at: playT0 + 2.1, dur: 0.6, ease: ease.move });
  const firstObs = ch('firstObs');
  tl.tween(firstObs, 1, { at: playT0 + 2.9, dur: 1.3, ease: ease.move });
  const newStart = ch('newStart');
  on(newStart, voice.on(2, 'same task'));
  on(newStart, voice.at(3) - 0.2, 0.4, 0);
  const hidden = ch('hidden');
  on(hidden, voice.on(2, 'new starting'));
  on(hidden, voice.on(5, 'untouched') - 0.5, 0.4, 0);

  // line 3: three gates
  const lever2 = ch('lever2');
  on(lever2, voice.on(3, 'second lever'));
  on(lever2, voice.on(3, 'Contract') - 0.3, 0.4, 0);
  const gates = ch('gates');
  tl.tween(gates, 1, { at: voice.on(3, 'rewrites'), dur: 1.3, ease: ease.linear });
  const contractTag = ch('contractTag');
  on(contractTag, voice.on(3, 'Contract'));
  on(contractTag, voice.on(3, 'Rules'), 0.4, 0);
  const rulesTag = ch('rulesTag');
  on(rulesTag, voice.on(3, 'Rules'));
  on(rulesTag, voice.on(8, 'live') - 0.5, 0.4, 0);
  const gatesOut = ch('gatesOut');
  on(gatesOut, voice.on(8, 'live') - 0.5, 0.6);

  // line 4: pass, reshape, block
  const aLit = ch('aLit');
  on(aLit, voice.on(4, 'action gate'), 0.4);
  on(aLit, voice.end(5), 0.6, 0);
  const pGate = laneP(GATE.action);
  const DUR = 1.7;
  const t1 = ch('t1');
  tl.tween(t1, 1, { at: voice.on(4, 'pass') - pGate * DUR, dur: DUR, ease: ease.linear });
  const t2 = ch('t2');
  tl.tween(t2, 1, { at: voice.on(4, 'change shape') - pGate * DUR, dur: DUR, ease: ease.linear });
  const t3 = ch('t3');
  tl.tween(t3, pGate, { at: voice.on(4, 'bounce') - pGate * DUR, dur: pGate * DUR, ease: ease.linear });
  tl.tween(t3, pGate - 0.08, { at: voice.on(4, 'bounce'), dur: 0.35, ease: ease.enter });
  tl.tween(t3, 0, { at: voice.on(5, 'blocked') - 0.1, dur: 0.7, ease: ease.move });
  const stamp = ch('stamp');
  on(stamp, voice.on(4, 'bounce'), 0.35, 1, ease.pop);
  on(stamp, voice.on(5, 'leaves'), 0.4, 0);
  const words = ch('words'); // 0..3 how many of pass · reshape · block are shown
  tl.set(words, 1, voice.on(4, 'pass'));
  tl.set(words, 2, voice.on(4, 'change shape'));
  tl.set(words, 3, voice.on(4, 'bounce'));
  const wordsA = ch('wordsA');
  on(wordsA, voice.on(4, 'pass'), 0.3);
  on(wordsA, voice.end(5) - 0.2, 0.4, 0);

  // line 5: world untouched, observation with a reason
  const untouched = ch('untouched');
  on(untouched, voice.on(5, 'untouched'));
  on(untouched, voice.on(6, 'new state') - 0.4, 0.4, 0);
  const reasonObs = ch('reasonObs'); // 0 room → 1 learner
  tl.tween(reasonObs, 0.6, { at: voice.on(5, 'returns'), dur: 1.6, ease: ease.move });
  tl.tween(reasonObs, 1, { at: voice.on(5, 'reason') + 0.4, dur: 0.8, ease: ease.move });
  const note = ch('note');
  on(note, voice.on(5, 'reason') - 0.1, 0.4, 1, ease.pop);

  // line 6: a real step, then 1 2 3
  const t4 = ch('t4');
  tl.tween(t4, 1, { at: voice.on(6, 'real'), dur: 1.4, ease: ease.linear });
  const open2 = voice.on(6, 'real') + 1.4;
  tl.tween(drawer, 1, { at: open2, dur: 0.6, ease: ease.move });
  const snap = ch('snap');
  on(snap, voice.on(6, 'new state'), 0.3);
  on(snap, voice.on(6, 'new state') + 0.9, 0.6, 0.35);
  on(snap, voice.end(6) + 0.6, 0.5, 0);
  const resp = ch('resp'); // the response, 0 room → 1 learner
  const pT = 1 - laneP(GATE.transition);
  const pO = 1 - laneP(GATE.observation);
  tl.tween(resp, pT, { at: voice.on(6, 'transforms') - 0.4, dur: 1.0, ease: ease.linear });
  tl.tween(resp, pO, { at: voice.on(6, 'transition'), dur: voice.on(6, 'observation') - voice.on(6, 'transition'), ease: ease.linear });
  tl.tween(resp, 1, { at: voice.on(6, 'observation'), dur: 0.9, ease: ease.linear });
  const rewrite = ch('rewrite');
  on(rewrite, voice.on(6, 'transition'), 0.3);
  const trim = ch('trim');
  on(trim, voice.on(6, 'observation'), 0.4);
  const badge1 = ch('badge1');
  on(badge1, voice.on(6, 'new state'), 0.4, 1, ease.pop);
  const badge2 = ch('badge2');
  on(badge2, voice.on(6, 'transition'), 0.4, 1, ease.pop);
  const badge3 = ch('badge3');
  on(badge3, voice.on(6, 'observation'), 0.4, 1, ease.pop);
  for (const b of [badge1, badge2, badge3]) on(b, voice.at(7) + 1.4, 0.4, 0);
  const tLit = ch('tLit');
  on(tLit, voice.on(6, 'transition'), 0.3);
  on(tLit, voice.on(6, 'transition') + 1.2, 0.5, 0);
  const oLit = ch('oLit');
  on(oLit, voice.on(6, 'observation'), 0.3);
  on(oLit, voice.end(6) + 0.6, 0.5, 0);

  // line 7: the verdict bypasses the gates; the reward does not
  const vline = ch('vline');
  tl.tween(vline, 1, { at: voice.on(7, 'bypasses'), dur: 1.0, ease: ease.draw });
  const vLab = ch('vLab');
  on(vLab, voice.on(7, 'final verdict'));
  on(vLab, voice.on(8, 'resets') , 0.4, 0);
  const thump = ch('thump');
  on(thump, voice.on(7, 'trusted'), 0.3);
  on(thump, voice.on(7, 'last word'), 0.6, 0, ease.move);
  const vlock = ch('vlock');
  on(vlock, voice.on(7, 'keeps'), 0.4, 1, ease.pop);
  const coin = ch('coin'); // room → learner
  tl.tween(coin, pT, { at: voice.on(7, 'per-step'), dur: voice.on(7, 'rewrite') - voice.on(7, 'per-step'), ease: ease.move });
  tl.tween(coin, 1, { at: voice.after(7, 'rewrite it') + 0.1, dur: 1.0, ease: ease.move });
  const coinNew = ch('coinNew');
  on(coinNew, voice.on(7, 'rewrite'), 0.3);
  const coinLab = ch('coinLab');
  on(coinLab, voice.on(7, 'per-step'));
  on(coinLab, voice.on(8, 'same state'), 0.4, 0);
  const tLit2 = ch('tLit2');
  on(tLit2, voice.on(7, 'rewrite'), 0.3);
  on(tLit2, voice.end(7) + 0.4, 0.5, 0);

  // line 8: reset to the same state; live services left out
  const dial = ch('dial');
  on(dial, voice.on(8, 'resets') - 0.1, 0.4, 1, ease.pop);
  const spin = ch('spin');
  tl.tween(spin, 1, { at: voice.on(8, 'resets'), dur: 0.9, ease: ease.move });
  tl.tween(spin, 2, { at: voice.on(8, 'every'), dur: 0.9, ease: ease.move });
  tl.tween(mug, 0, { at: voice.on(8, 'resets') + 0.05, dur: 0.85, ease: ease.move });
  tl.tween(drawer, 0, { at: voice.on(8, 'resets'), dur: 0.6, ease: ease.move });
  const flash = ch('flash');
  on(flash, voice.on(8, 'every') + 0.85, 0.15);
  on(flash, voice.on(8, 'every') + 1.0, 0.5, 0);
  const sameLab = ch('sameLab');
  on(sameLab, voice.on(8, 'same state'));
  const leftOut = ch('leftOut');
  on(leftOut, voice.on(8, 'live services'));
  const email = ch('email');
  on(email, voice.on(8, 'sent email') - 0.1, 0.5, 1, ease.pop);
  const order = ch('order');
  on(order, voice.on(8, 'placed order') - 0.1, 0.5, 1, ease.pop);
  const cross = ch('cross');
  on(cross, voice.on(8, "can't"), 0.5, 1, ease.draw);

  return {
    tl, cam, life, enter, lever1, startSlide, unchanged, startLab, stageTag, setupTag, tape, tapeOut, sameList, eye, play,
    mug, drawer, firstObs, newStart, hidden, lever2, gates, contractTag, rulesTag, gatesOut, aLit, t1, t2, t3, stamp, words,
    wordsA, untouched, reasonObs, note, t4, snap, resp, rewrite, trim, badge1, badge2, badge3, tLit, oLit, vline, vLab, thump,
    vlock, coin, coinNew, coinLab, tLit2, dial, spin, flash, sameLab, leftOut, email, order, cross,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// The room
// ---------------------------------------------------------------------------
function Mug({ x, y, k = 1, opacity = 1 }: { x: number; y: number; k?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse cx={0} cy={17} rx={17} ry={4} fill="#000" opacity={0.3} />
      <path d="M11 -6 C24 -6 24 10 11 10" fill="none" stroke="#f3f6fa" strokeWidth={4.5} />
      <rect x={-14} y={-16} width={28} height={32} rx={5} fill="#f3f6fa" />
      <rect x={-14} y={-16} width={10} height={32} rx={5} fill="#ffffff" />
      <ellipse cx={0} cy={-16} rx={14} ry={3.5} fill="#cfdbe6" />
    </g>
  );
}

function Room({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>): number => s.get(c);
  const m = g(scene.mug);
  const dr = g(scene.drawer);
  const slide = g(scene.startSlide);
  const mugPos: [number, number] =
    m <= 1
      ? quad(MUG_COUNTER, [MUG_COUNTER[0] + 10, MUG_HELD[1] - 10], MUG_HELD, smooth(m))
      : quad(MUG_HELD, [MUG_DRAWER[0] - 10, MUG_HELD[1]], MUG_DRAWER, smooth(m - 1));
  const inDrawer = m > 1.7;
  const dOff = dr * 24; // the drawer comes toward us: down and a little larger
  const sx = lerp(690, 870, slide);
  const goalX = 900;
  return (
    <g>
      {/* wall and floor */}
      <rect x={X0} y={Y0} width={WS} height={FLOOR - Y0} fill="#5d7f9e" />
      <rect x={X0} y={Y0} width={WS} height={60} fill="#6c8eac" opacity={0.6} />
      <path d={`M${X0} ${FLOOR} L${X0 + WS} ${FLOOR} L${X0 + WS} ${Y0 + WS} L${X0} ${Y0 + WS} Z`} fill="#344f69" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <line
          key={i}
          x1={X0 + 30 + i * 45}
          y1={FLOOR}
          x2={X0 - 40 + i * 70}
          y2={Y0 + WS}
          stroke="#7d9cb8"
          strokeWidth={1}
          opacity={0.3}
        />
      ))}
      <line x1={X0} y1={FLOOR} x2={X0 + WS} y2={FLOOR} stroke="#a9c4da" strokeWidth={2} opacity={0.6} />
      {/* a window on the wall, for depth */}
      <rect x={X0 + 120} y={Y0 + 34} width={86} height={64} rx={6} fill="#2b4560" stroke="#a9c4da" strokeWidth={2} opacity={0.8} />
      <line x1={X0 + 163} y1={Y0 + 34} x2={X0 + 163} y2={Y0 + 98} stroke="#a9c4da" strokeWidth={2} opacity={0.6} />
      {/* the counter, where the mug starts */}
      <rect x={628} y={FLOOR - 22} width={92} height={10} rx={3} fill="#d7e6f3" />
      <rect x={632} y={FLOOR - 12} width={84} height={70} fill="#2c445c" />
      {/* the desk, with drawer 1 */}
      <rect x={790} y={DESK_Y} width={134} height={12} rx={3} fill="#d7e6f3" />
      <rect x={796} y={DESK_Y + 12} width={8} height={100} fill="#9fb7cc" />
      <rect x={912} y={DESK_Y + 12} width={8} height={100} fill="#9fb7cc" />
      {/* drawer cavity when open */}
      {dr > 0.01 && (
        <path
          d={`M${DRAWER.x} ${DRAWER.y} L${DRAWER.x + DRAWER.w} ${DRAWER.y} L${DRAWER.x + DRAWER.w + 4 * dr} ${DRAWER.y + dOff} L${DRAWER.x - 4 * dr} ${DRAWER.y + dOff} Z`}
          fill="#0f1c29"
        />
      )}
      {inDrawer && dr > 0.3 && <Mug x={MUG_DRAWER[0]} y={DRAWER.y + dOff - 12} k={0.7} opacity={clamp((dr - 0.3) / 0.4)} />}
      <g transform={`translate(${DRAWER.x + DRAWER.w / 2} ${DRAWER.y + DRAWER.h / 2 + dOff}) scale(${1 + 0.08 * dr})`}>
        <rect x={-DRAWER.w / 2} y={-DRAWER.h / 2} width={DRAWER.w} height={DRAWER.h} rx={4} fill="#b9cde0" stroke="#e6f1fa" strokeWidth={1.5} />
        <text x={0} y={-1} fontSize={20} fontFamily={UI} fontWeight={700} textAnchor="middle" fill="#1d3247">
          drawer 1
        </text>
        <rect x={-14} y={9} width={28} height={5} rx={2.5} fill="#1d3247" />
      </g>
      {/* the goal: the mug's place on the desk */}
      <rect x={842} y={DESK_Y - 30} width={28} height={30} rx={5} fill="none" stroke={GREEN_LIT} strokeWidth={2} strokeDasharray="4 4" />
      <line x1={goalX} y1={DESK_Y} x2={goalX} y2={DESK_Y - 52} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d={`M${goalX} ${DESK_Y - 52} L${goalX + 24} ${DESK_Y - 44} L${goalX} ${DESK_Y - 36} Z`} fill={GREEN_LIT} />
      {/* the mug, when it is not in the drawer */}
      {!inDrawer && <Mug x={mugPos[0]} y={mugPos[1]} />}
      {/* the start marker */}
      <ellipse cx={sx} cy={FLOOR + 62} rx={26} ry={9} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray="6 4" />
      <circle cx={sx} cy={FLOOR + 62} r={4} fill={AMBER} />
    </g>
  );
}

function Gate({ x, grow, lit, opacity }: { x: number; grow: number; lit: number; opacity: number }) {
  if (grow <= 0.01 || opacity <= 0.01) return null;
  const ry = 92 * smooth(grow);
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <ellipse cx={x} cy={LANE} rx={34} ry={ry + 18} fill={RED_LIT} opacity={0.14 * lit} />}
      <ellipse cx={x} cy={LANE} rx={18} ry={ry} fill="none" stroke={RED} strokeWidth={12} opacity={0.45 + 0.3 * lit} />
      <ellipse cx={x} cy={LANE} rx={18} ry={ry} fill="none" stroke={mixHex(RED_LIT, '#ffe0e2', lit)} strokeWidth={2.4} />
      <ellipse cx={x + 3} cy={LANE} rx={12} ry={Math.max(0, ry - 8)} fill="none" stroke="#ffd0d2" strokeWidth={1} opacity={0.4} />
    </g>
  );
}

function Badge({ x, y, n, u }: { x: number; y: number; n: number; u: number }) {
  if (u <= 0.01) return null;
  return (
    <g opacity={clamp(u)} transform={`translate(${x} ${y}) scale(${u})`}>
      <circle r={16} fill={INK} />
      <text y={7} fontSize={20} fontFamily={UI} fontWeight={800} textAnchor="middle" fill="#0a0e1a">
        {n}
      </text>
    </g>
  );
}

function Response({ x, y, rewrite, trim }: { x: number; y: number; rewrite: number; trim: number }) {
  const lines = 4 - Math.round(2 * clamp(trim));
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-46} y={-24} width={92} height={48} rx={14} fill="#10202e" stroke={mixHex('#e6edf6', RED_LIT, rewrite)} strokeWidth={2.5} />
      <circle cx={-24} cy={0} r={11} fill={`url(#${ID}-obs)`} />
      {Array.from({ length: lines }, (_, i) => (
        <rect key={i} x={-6} y={-14 + i * 8} width={i === lines - 1 ? 20 : 36} height={4} rx={2} fill={OBS} opacity={0.9} />
      ))}
    </g>
  );
}

function Card({ x, y, u, kind, cross }: { x: number; y: number; u: number; kind: 'email' | 'order'; cross: number }) {
  if (u <= 0.01) return null;
  const k = 0.6 + 0.4 * u;
  return (
    <g opacity={clamp(u)} transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x={-62} y={-44} width={124} height={88} rx={12} fill="#1a2230" stroke="#7d8798" strokeWidth={2} />
      {kind === 'email' ? (
        <g stroke="#aab4c3" strokeWidth={3} fill="none" strokeLinejoin="round">
          <rect x={-34} y={-22} width={68} height={44} rx={4} />
          <path d="M-34 -20 L0 6 L34 -20" />
        </g>
      ) : (
        <g stroke="#aab4c3" strokeWidth={3} fill="none" strokeLinejoin="round">
          <path d="M-30 -22 L22 -22 L36 0 L22 22 L-30 22 Z" />
          <circle cx={20} cy={0} r={5} />
          <line x1={-20} y1={-6} x2={6} y2={-6} />
          <line x1={-20} y1={6} x2={0} y2={6} />
        </g>
      )}
      {cross > 0.01 && (
        <path
          d="M-50 -34 L50 34 M50 -34 L-50 34"
          stroke={FAIL}
          strokeWidth={5}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${cross} 1`}
          fill="none"
        />
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>): number => s.get(c);
  const life = g(scene.life);
  const enter = g(scene.enter);
  const gates = g(scene.gates);
  const gatesA = 1 - g(scene.gatesOut);
  const tape = g(scene.tape);
  const tapeOut = g(scene.tapeOut);
  const play = g(scene.play);
  const aLit = g(scene.aLit);

  const tokens: ReactElement[] = [];
  // the three moves at the action gate
  const t1 = g(scene.t1);
  if (t1 > 0 && t1 < 1) tokens.push(<ActionToken key="t1" x={laneX(t1)} y={LANE} opacity={clamp((1 - t1) * 8)} />);
  const t2 = g(scene.t2);
  if (t2 > 0 && t2 < 1) {
    const x = laneX(t2);
    tokens.push(<ActionToken key="t2" x={x} y={LANE} morph={span(x, GATE.action - 14, GATE.action + 14)} opacity={clamp((1 - t2) * 8)} />);
  }
  const t3 = g(scene.t3);
  const stamp = g(scene.stamp);
  if (t3 > 0.005) tokens.push(<ActionToken key="t3" x={laneX(t3)} y={LANE} />);
  // the real step
  const t4 = g(scene.t4);
  if (t4 > 0 && t4 < 1) tokens.push(<ActionToken key="t4" x={laneX(t4)} y={LANE} opacity={clamp((1 - t4) * 8)} />);

  // observations
  const firstObs = g(scene.firstObs);
  if (firstObs > 0 && firstObs < 1) tokens.push(<ObsToken key="o1" x={laneX(1 - firstObs)} y={LANE} opacity={clamp(firstObs * 8) * clamp((1 - firstObs) * 8)} />);
  const ro = g(scene.reasonObs);
  const note = g(scene.note);
  if (ro > 0 && ro < 1) {
    const x = laneX(1 - ro);
    tokens.push(<ObsToken key="o2" x={x} y={LANE} opacity={clamp(ro * 8) * clamp((1 - ro) * 8)} />);
    if (note > 0.01)
      tokens.push(
        <g key="note" opacity={clamp(note) * clamp((1 - ro) * 8)} transform={`translate(${x} ${LANE - 58}) scale(${note})`}>
          <line x1={0} y1={22} x2={0} y2={44} stroke="#f5e6b8" strokeWidth={2} />
          <rect x={-104} y={-20} width={208} height={42} rx={8} fill="#f5e6b8" />
          <text y={9} fontSize={21} fontFamily={UI} fontWeight={700} textAnchor="middle" fill="#2a1f05">
            not holding the mug
          </text>
        </g>,
      );
  }
  const resp = g(scene.resp);
  if (resp > 0 && resp < 1)
    tokens.push(
      <Response
        key="resp"
        x={laneX(1 - resp)}
        y={LANE}
        rewrite={g(scene.rewrite)}
        trim={g(scene.trim)}
      />,
    );
  const coin = g(scene.coin);
  const coinNew = g(scene.coinNew);
  if (coin > 0 && coin < 1) {
    const x = laneX(1 - coin);
    tokens.push(
      <g key="coin" transform={`translate(${x} ${LANE})`} opacity={clamp((1 - coin) * 8)}>
        <circle r={30} fill="#7a5a10" />
        <circle r={26} fill={mixHex('#f2c14e', '#ffd978', coinNew)} stroke={coinNew > 0.5 ? RED_LIT : '#ffe9a8'} strokeWidth={coinNew > 0.5 ? 3 : 1.5} />
        <text y={8} fontSize={22} fontFamily={UI} fontWeight={800} textAnchor="middle" fill="#3a2a05">
          {coinNew > 0.5 ? '1.0' : '0.5'}
        </text>
      </g>,
    );
  }

  const snap = g(scene.snap);
  const vline = g(scene.vline);
  const thump = g(scene.thump);
  const spin = g(scene.spin);
  const dial = g(scene.dial);
  const flash = g(scene.flash);
  const words = g(scene.words);
  const wordsA = g(scene.wordsA);
  const wordList = ['pass', 'reshape', 'block'];

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      <defs>
        <clipPath id={`${ID}-2-room`}>
          <rect x={X0} y={Y0} width={WS} height={WS} rx={WS * 0.13} />
        </clipPath>
      </defs>
      {/* the world, opened into a room */}
      <g opacity={enter}>
        <World cx={WX} cy={WY} size={WS} tiles={false}>
          <g clipPath={`url(#${ID}-2-room)`}>
            <Room s={s} />
          </g>
        </World>
        {/* snapshot of the new state */}
        {snap > 0.01 && (
          <g stroke={INK} strokeWidth={4} fill="none" opacity={snap} strokeLinecap="round">
            {[
              [X0 - 8, Y0 - 8, 1, 1],
              [X0 + WS + 8, Y0 - 8, -1, 1],
              [X0 - 8, Y0 + WS + 8, 1, -1],
              [X0 + WS + 8, Y0 + WS + 8, -1, -1],
            ].map(([x, y, dx, dy], i) => (
              <path key={i} d={`M${x} ${y + dy * 34} L${x} ${y} L${x + dx * 34} ${y}`} />
            ))}
          </g>
        )}
        {flash > 0.01 && <rect x={X0} y={Y0} width={WS} height={WS} rx={WS * 0.13} fill="#ffffff" opacity={0.25 * flash} />}
        <Membrane id="ring" cx={WX} cy={WY} w={RING} h={RING} r={70} band={BAND} glow={0.2 + 0.15 * Math.sin(life * 1.3)} />
      </g>

      {/* the verdict line: no gate on it */}
      {vline > 0.01 && (
        <g>
          <line x1={X0 + WS - 10} y1={VY} x2={lerp(X0 + WS - 10, VX - 44, vline)} y2={VY} stroke={GREEN_LIT} strokeWidth={4} />
          {vline >= 1 && <circle cx={lerp(X0 + WS, VX - 44, (life * 0.6) % 1)} cy={VY} r={5} fill="#c9ffd9" />}
        </g>
      )}
      <Txt x={1048} y={VY - 18} size={22} color={GREEN_LIT} opacity={g(scene.vLab)}>
        final verdict
      </Txt>
      <g opacity={enter} transform={`translate(${VX} ${VY}) scale(${1 + 0.15 * thump}) translate(${-VX} ${-VY})`}>
        <Verifier x={VX} y={VY} r={40} lit={0.75 + 0.25 * thump} lock={g(scene.vlock)} />
      </g>
      <Txt x={VX} y={VY + 80} size={26} color={GREEN_LIT} opacity={enter}>
        verifier
      </Txt>
      <Txt x={VX} y={VY + 110} size={22} color={INK} opacity={g(scene.unchanged)}>
        unchanged
      </Txt>

      {/* labels inside the room */}
      <Txt x={900} y={DESK_Y - 66} size={22} color={GREEN_LIT} opacity={enter}>
        goal
      </Txt>
      <Txt x={lerp(690, 870, g(scene.startSlide))} y={FLOOR + 102} size={22} color={AMBER} opacity={g(scene.startLab)}>
        start
      </Txt>
      <Txt x={WX} y={62} size={26} color={AMBER} opacity={g(scene.hidden)}>
        the mug is now in drawer 1
      </Txt>

      {/* the rewind dial */}
      {dial > 0.01 && (
        <g opacity={dial} transform={`translate(1075 140) rotate(${-360 * spin})`}>
          <circle r={34} fill="#13202e" stroke={FROST} strokeWidth={3} />
          <path d="M0 -22 A22 22 0 1 0 22 0" fill="none" stroke={FROST} strokeWidth={4} strokeLinecap="round" />
          <path d="M-6 -30 L4 -22 L-6 -13" fill="none" stroke={FROST} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      <Txt x={1075} y={204} size={22} color={FROST} opacity={g(scene.sameLab)}>
        same start
      </Txt>

      {/* tag slot: lever names */}
      <Txt x={400} y={98} size={30} color={RED_LIT} opacity={g(scene.lever1)}>
        lever 1
      </Txt>
      <Txt x={400} y={130} size={23} color={INK} opacity={g(scene.lever1)}>
        where the task begins
      </Txt>
      <Txt x={400} y={98} size={32} color={RED_LIT} opacity={g(scene.stageTag)}>
        Stage
      </Txt>
      <Txt x={400} y={130} size={22} color={DIM} opacity={g(scene.stageTag)}>
        the paper's name
      </Txt>
      <Txt x={400} y={98} size={32} color={RED_LIT} mono opacity={g(scene.setupTag)}>
        Setup
      </Txt>
      <Txt x={400} y={130} size={22} color={DIM} opacity={g(scene.setupTag)}>
        the code's name
      </Txt>
      <Txt x={400} y={98} size={28} color={AMBER} opacity={g(scene.newStart)}>
        same task, new start
      </Txt>
      <Txt x={400} y={98} size={30} color={RED_LIT} opacity={g(scene.lever2)}>
        lever 2
      </Txt>
      <Txt x={400} y={130} size={23} color={INK} opacity={g(scene.lever2)}>
        the interaction
      </Txt>
      <Txt x={400} y={98} size={32} color={RED_LIT} opacity={g(scene.contractTag)}>
        Contract
      </Txt>
      <Txt x={400} y={130} size={22} color={DIM} opacity={g(scene.contractTag)}>
        the paper's name
      </Txt>
      <Txt x={400} y={98} size={32} color={RED_LIT} mono opacity={g(scene.rulesTag)}>
        Rules
      </Txt>
      <Txt x={400} y={130} size={22} color={DIM} opacity={g(scene.rulesTag) * (1 - g(scene.aLit))}>
        the code's name
      </Txt>
      <Txt x={400} y={98} size={28} color={DIM} opacity={g(scene.leftOut)}>
        left out: live services
      </Txt>

      {/* the Setup tape */}
      {tape > 0.01 &&
        TAPE.map((a, i) => {
          const u = smooth(clamp(tape * 4.6 - i));
          if (u <= 0.01) return null;
          const y = TAPE_Y0 + i * TAPE_DY - 14 * (1 - u) - tapeOut * 30;
          const now = play > i && play < i + 1;
          const done = play >= i + 1;
          const a2 = u * (1 - tapeOut);
          return (
            <g key={a} opacity={a2}>
              <rect
                x={252}
                y={y - 20}
                width={296}
                height={40}
                rx={8}
                fill={now ? '#4a3510' : '#16222f'}
                stroke={now ? AMBER : done ? '#6f8193' : '#9fb3c6'}
                strokeWidth={now ? 3 : 1.5}
              />
              <text x={268} y={y + 8} fontSize={22} fontFamily={UI} fontWeight={600} fill={now ? '#ffe2a6' : INK}>
                {a}
              </text>
            </g>
          );
        })}
      <Txt x={400} y={TAPE_Y0 + 4 * TAPE_DY + 8} size={22} color={DIM} opacity={g(scene.sameList)}>
        the same list, every time
      </Txt>

      {/* the three gates */}
      <Gate x={GATE.action} grow={smooth(clamp(gates * 2.2))} lit={aLit} opacity={gatesA} />
      <Gate x={GATE.observation} grow={smooth(clamp(gates * 2.2 - 0.6))} lit={g(scene.oLit)} opacity={gatesA} />
      <Gate x={GATE.transition} grow={smooth(clamp(gates * 2.2 - 1.2))} lit={Math.max(g(scene.tLit), g(scene.tLit2))} opacity={gatesA} />
      <Txt x={GATE.action} y={172} size={24} color={RED_LIT} opacity={clamp(gates * 2.2) * gatesA}>
        action
      </Txt>
      <Txt x={GATE.transition} y={172} size={24} color={RED_LIT} opacity={clamp(gates * 2.2 - 1.2) * gatesA}>
        transition
      </Txt>
      <Txt x={GATE.observation} y={422} size={24} color={RED_LIT} opacity={clamp(gates * 2.2 - 0.6) * gatesA}>
        observation
      </Txt>
      <Badge x={GATE.transition - 70} y={164} n={2} u={g(scene.badge2)} />
      <Badge x={GATE.observation - 86} y={414} n={3} u={g(scene.badge3)} />

      {/* pass · reshape · block */}
      {wordsA > 0.01 && (
        <g opacity={wordsA}>
          {wordList.map((w, i) =>
            words > i ? (
              <Txt key={w} x={300 + i * 120} y={480} size={26} color={i === 2 ? RED_LIT : INK}>
                {w}
              </Txt>
            ) : null,
          )}
        </g>
      )}
      {stamp > 0.01 && (
        <g opacity={clamp(stamp)} transform={`translate(${GATE.action - 4} ${LANE - 62}) rotate(-8) scale(${stamp})`}>
          <rect x={-56} y={-20} width={112} height={40} rx={6} fill="#3a0a0e" stroke={RED_LIT} strokeWidth={3} />
          <text y={8} fontSize={22} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={RED_LIT}>
            blocked
          </text>
        </g>
      )}

      {/* the world untouched / new state, above the ring */}
      <Txt x={WX} y={62} size={26} color={FROST} opacity={g(scene.untouched)}>
        world unchanged
      </Txt>
      <Txt x={WX + 14} y={62} size={26} color={INK} opacity={g(scene.badge1)}>
        new state
      </Txt>
      <Badge x={WX - 76} y={53} n={1} u={g(scene.badge1)} />

      {/* reward */}
      <Txt x={400} y={480} size={26} color="#ffd978" opacity={g(scene.coinLab)}>
        {coinNew > 0.5 ? 'reward 0.5 → 1.0' : 'reward 0.5'}
      </Txt>
      <Txt x={400} y={510} size={20} color={DIM} weight={500} opacity={g(scene.coinLab)}>
        an example from the code's tests
      </Txt>

      {/* live services, left out */}
      <Card x={300} y={250} u={g(scene.email)} kind="email" cross={g(scene.cross)} />
      <Txt x={300} y={330} size={24} color={INK} opacity={g(scene.email)}>
        sent email
      </Txt>
      <Card x={470} y={250} u={g(scene.order)} kind="order" cross={g(scene.cross)} />
      <Txt x={470} y={330} size={24} color={INK} opacity={g(scene.order)}>
        placed order
      </Txt>

      {/* tokens over everything else */}
      {tokens}

      {/* the learner */}
      <Learner x={LX} y={LY} r={40} eye={g(scene.eye)} glow={0.5} opacity={enter} />
      <Glow x={LX} y={LY} r={70} color={OBS} opacity={firstObs > 0.9 && firstObs < 1 ? 0.6 : 0} />
      <Txt x={LX} y={LY + 76} size={28} color={AMBER} opacity={enter}>
        learner
      </Txt>
    </Camera>
  );
}
export const vizScene = () => scene;
