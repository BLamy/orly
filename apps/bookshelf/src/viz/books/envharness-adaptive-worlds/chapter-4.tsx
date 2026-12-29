// Awakening Static Worlds, chapter 4: the rigger reads five attempts, writes a layer, checks it and keeps it or not.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AGENT,
  AMBER,
  ActionToken,
  CastDefs,
  DIM,
  FAIL,
  GREEN_LIT,
  GREY,
  Glow,
  INK,
  Learner,
  Membrane,
  RED,
  RED_LIT,
  Txt,
  UI,
  WORLD_LIT,
  World,
  clamp,
  lerp,
  mixHex,
  quad,
  roundedPath,
  smooth,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry and the example data
// ---------------------------------------------------------------------------
const WX = 880;
const WY = 285;
const WS = 250;
const SETUP = WS + 56;
const RULES = WS + 132;
const BAND = 20;
const BX = 150; // the black box
const BY = 285;
const AX = 160; // the harness agent
const AY = 108;
const LANES = [165, 225, 285, 345, 405];
const LANE_X0 = 280;
const DOT_X = 782;
/** the baseline attempts: an example pattern, not measured */
const BASE = ['ok', 'fail', 'fail', 'ok', 'fail'] as const;
/** the fresh attempts through the new layer: also an example */
const FRESH = ['ok', 'ok', 'fail', 'ok', 'time'] as const;
const PROC_X = 545;
const GATE_X = 610;
/** Table 11, ALFWorld: design tokens */
const ENV_TOKENS = 1.46; // million
const GEN_TOKENS = 0.038; // million (38K)
const BAR_X = 400;
const BAR_MAX = 520;

function lanePath(i: number): string {
  const y = LANES[i];
  return `M${BX + 54} ${BY} C${BX + 100} ${BY} ${LANE_X0 - 50} ${y} ${LANE_X0} ${y} L${DOT_X} ${y}`;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ChannelRef<number>, at: number, dur = 0.5, to = 1, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  const enter = ch('enter');
  on(enter, 0, 0.45);
  const worldLab = ch('worldLab');
  on(worldLab, 0.2, 0.5);
  on(worldLab, voice.on(1, 'Successes'), 0.4, 0);
  // line 0: a black box, five baseline rollouts
  const seal = ch('seal');
  on(seal, voice.on(0, 'black box'), 0.7, 1, ease.move);
  const runs = ch('runs');
  tl.tween(runs, 1, { at: voice.on(0, 'five'), dur: 1.6, ease: ease.linear });
  const runsLab = ch('runsLab');
  on(runsLab, voice.on(0, 'five'));
  on(runsLab, voice.on(2, 'diagnosis'), 0.4, 0);
  // line 1: the fingerprint; one verdict hides it
  const okC = ch('okC');
  on(okC, voice.on(1, 'Successes'), 0.4);
  const failC = ch('failC');
  on(failC, voice.on(1, 'failures'), 0.4);
  const fpLab = ch('fpLab');
  on(fpLab, voice.on(1, 'fingerprint'));
  on(fpLab, voice.on(1, 'One verdict') - 0.1, 0.3, 0);
  on(fpLab, voice.at(2) + 0.2, 0.4);
  on(fpLab, voice.at(3) - 0.1, 0.4, 0);
  const merge = ch('merge');
  on(merge, voice.on(1, 'One verdict'), 0.8, 1, ease.move);
  on(merge, voice.at(2) - 0.1, 0.7, 0, ease.move);
  const exLab = ch('exLab');
  on(exLab, voice.on(1, 'Successes'));
  on(exLab, voice.at(3) - 0.1, 0.4, 0);
  // line 2: the diagnosis names a behaviour
  const lens = ch('lens');
  tl.tween(lens, 1, { at: voice.on(2, 'names'), dur: voice.end(2) - voice.on(2, 'names'), ease: ease.linear });
  const lensA = ch('lensA');
  on(lensA, voice.on(2, 'names') - 0.2, 0.4);
  on(lensA, voice.end(2) + 0.2, 0.4, 0);
  const tag0 = ch('tag0');
  on(tag0, voice.on(2, 'action loop'), 0.45, 1, ease.pop);
  const tag1 = ch('tag1');
  on(tag1, voice.on(2, 'missed'), 0.45, 1, ease.pop);
  const tag2 = ch('tag2');
  on(tag2, voice.on(2, 'observation'), 0.45, 1, ease.pop);
  const pick = ch('pick');
  on(pick, voice.end(2) - 0.1, 0.5);
  const lanesOut = ch('lanesOut');
  on(lanesOut, voice.at(3) + 0.4, 0.6);
  // line 3: the harness agent writes the layer
  const agent = ch('agent');
  on(agent, voice.on(3, 'harness agent') - 0.1, 0.5, 1, ease.pop);
  const ring = ch('ring');
  tl.tween(ring, 1, { at: voice.on(3, 'writes'), dur: 1.5, ease: ease.draw });
  const code = ch('code');
  tl.tween(code, 1, { at: voice.on(3, 'writes') + 0.3, dur: 3.2, ease: ease.linear });
  const beam = ch('beam');
  on(beam, voice.on(3, 'writes'), 0.3);
  on(beam, voice.on(3, 'code') + 0.5, 0.5, 0);
  const codeLab = ch('codeLab');
  on(codeLab, voice.on(3, 'Rules code'));
  on(codeLab, voice.on(4, 'Rules') - 0.1, 0.3, 0);
  const tape = ch('tape');
  tl.tween(tape, 1, { at: voice.on(3, 'Setup'), dur: 0.8, ease: ease.enter });
  const tapeLab = ch('tapeLab');
  on(tapeLab, voice.on(3, 'Setup'));
  on(tapeLab, voice.on(4, 'Setup') - 0.1, 0.3, 0);
  // line 4: Rules(Setup(world)), one process each
  const split = ch('split');
  on(split, voice.on(4, 'Rules'), 1.0, 1, ease.move);
  const tapeIn = ch('tapeIn');
  on(tapeIn, voice.on(4, 'Setup'), 0.8, 1, ease.move);
  const setupRing = ch('setupRing');
  tl.tween(setupRing, 1, { at: voice.on(4, 'Setup') + 0.2, dur: 0.9, ease: ease.draw });
  const labRules = ch('labRules');
  on(labRules, voice.on(4, 'Rules'));
  const labSetup = ch('labSetup');
  on(labSetup, voice.on(4, 'Setup'));
  const labWorld = ch('labWorld');
  on(labWorld, voice.on(4, 'base world'));
  for (const c of [labRules, labSetup, labWorld]) on(c, voice.at(5) + 1.2, 0.4, 0);
  const procs = ch('procs');
  tl.tween(procs, 1, { at: voice.on(4, 'gives'), dur: 1.4, ease: ease.linear });
  const procsOut = ch('procsOut');
  on(procsOut, voice.at(5) - 0.2, 0.5);
  // line 5: broken code never reaches the world
  const gate = ch('gate');
  on(gate, voice.on(5, 'Malformed'), 0.5);
  on(gate, voice.end(5) + 0.5, 0.5, 0);
  const bad = ch('bad');
  tl.tween(bad, 1, { at: voice.on(5, 'Malformed'), dur: 1.5, ease: ease.move });
  const badHit = ch('badHit');
  on(badHit, voice.on(5, 'code') + 0.1, 0.3);
  const trace = ch('trace');
  tl.tween(trace, 1, { at: voice.on(5, 'error trace'), dur: 1.2, ease: ease.move });
  const badOut = ch('badOut');
  on(badOut, voice.on(5, 'before'), 0.5);
  const traceLab = ch('traceLab');
  on(traceLab, voice.on(5, 'error'));
  on(traceLab, voice.on(5, 'One bad') - 0.1, 0.4, 0);
  const notStarted = ch('notStarted');
  on(notStarted, voice.on(5, 'expensive'));
  on(notStarted, voice.on(5, 'cannot'), 0.4, 0);
  const dimW = ch('dimW');
  on(dimW, voice.on(5, 'Malformed'), 0.6, 0.7);
  on(dimW, voice.on(5, 'cannot') + 0.3, 0.8, 0);
  const good = ch('good');
  tl.tween(good, 1, { at: voice.on(5, 'One bad') + 0.6, dur: 1.4, ease: ease.move });
  const goesOn = ch('goesOn');
  on(goesOn, voice.on(5, 'cannot kill'));
  on(goesOn, voice.at(6) + 1.0, 0.4, 0);
  // line 6: five fresh trajectories, three meters
  const fresh = ch('fresh');
  tl.tween(fresh, 1, { at: voice.on(6, 'Five'), dur: 1.4, ease: ease.linear });
  const freshC = ch('freshC');
  on(freshC, voice.on(6, 'judged'), 0.4);
  const m0 = ch('m0');
  on(m0, voice.on(6, 'success rate'), 0.45, 1, ease.pop);
  const m1 = ch('m1');
  on(m1, voice.on(6, 'failure shape'), 0.45, 1, ease.pop);
  const m2 = ch('m2');
  on(m2, voice.on(6, 'timeouts'), 0.45, 1, ease.pop);
  const together = ch('together');
  on(together, voice.on(6, 'together'), 0.5);
  const freshOut = ch('freshOut');
  on(freshOut, voice.on(7, 'Refine') - 0.3, 0.5);
  // line 7: accept, refine, reject
  const accept = ch('accept');
  on(accept, voice.on(7, 'Accept'), 0.4, 1, ease.pop);
  on(accept, voice.on(7, 'Refine') + 0.2, 0.5, 0);
  const acceptLab = ch('acceptLab');
  on(acceptLab, voice.on(7, 'Accept'));
  on(acceptLab, voice.on(7, 'Reject') - 0.2, 0.4, 0);
  const refine = ch('refine');
  tl.tween(refine, 1, { at: voice.on(7, 'Refine'), dur: 1.8, ease: ease.move });
  const refineLab = ch('refineLab');
  on(refineLab, voice.on(7, 'Refine'));
  on(refineLab, voice.at(8) + 0.4, 0.4, 0);
  const reject = ch('reject');
  tl.tween(reject, 1, { at: voice.on(7, 'Reject'), dur: 1.2, ease: ease.enter });
  const rejectLab = ch('rejectLab');
  on(rejectLab, voice.on(7, 'Reject'));
  on(rejectLab, voice.at(8) + 1.0, 0.4, 0);
  const fresh2 = ch('fresh2');
  tl.tween(fresh2, 1, { at: voice.on(7, 'different'), dur: 1.0, ease: ease.move });
  // line 8: five rounds; the cost
  const rounds = ch('rounds');
  tl.tween(rounds, 5, { at: voice.at(8), dur: voice.after(8, 'rounds') - voice.at(8), ease: ease.linear });
  const roundsLab = ch('roundsLab');
  on(roundsLab, voice.on(8, 'five'));
  const lessons = ch('lessons');
  on(lessons, voice.on(8, 'next lessons'), 0.6);
  const shrink = ch('shrink');
  on(shrink, voice.on(8, 'design') - 0.2, 1.0, 1, ease.move);
  const bar1 = ch('bar1');
  on(bar1, voice.on(8, 'one point four'), 1.0, 1, ease.move);
  const bar2 = ch('bar2');
  on(bar2, voice.on(8, 'thirty-eight'), 0.6, 1, ease.move);
  const whole = ch('whole');
  on(whole, voice.on(8, 'the runs cost far more'), 0.5);

  return {
    tl, cam, life, enter, worldLab, seal, runs, runsLab, okC, failC, fpLab, merge, exLab, lens, lensA, tag0, tag1, tag2, pick,
    lanesOut, agent, ring, code, beam, codeLab, tape, tapeLab, split, tapeIn, setupRing, labRules, labSetup, labWorld,
    procs, procsOut, gate, bad, badHit, trace, badOut, traceLab, notStarted, dimW, good, goesOn, fresh, freshC, m0, m1, m2,
    together, freshOut, accept, acceptLab, refine, refineLab, reject, rejectLab, fresh2, rounds, roundsLab, lessons,
    shrink, bar1, bar2, whole,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Agent({ x, y, u, rounds, life }: { x: number; y: number; u: number; rounds: number; life: number }) {
  if (u <= 0.01) return null;
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${x + Math.cos(a) * 28},${y + Math.sin(a) * 28}`;
  }).join(' ');
  return (
    <g opacity={clamp(u)} transform={`translate(${x} ${y}) scale(${u}) translate(${-x} ${-y})`}>
      <Glow x={x} y={y} r={60} color={AGENT} opacity={0.7} />
      <polygon points={pts} fill="#2a1f4a" stroke={AGENT} strokeWidth={3} />
      <circle cx={x} cy={y} r={8 + 1.5 * Math.sin(life * 3)} fill={AGENT} />
      {rounds > 0.01 &&
        Array.from({ length: 5 }, (_, i) => {
          const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / 5 + 0.08;
          const a1 = a0 + (2 * Math.PI) / 5 - 0.16;
          const R = 40;
          const lit = clamp(rounds - i);
          return (
            <path
              key={i}
              d={`M${x + Math.cos(a0) * R} ${y + Math.sin(a0) * R} A${R} ${R} 0 0 1 ${x + Math.cos(a1) * R} ${y + Math.sin(a1) * R}`}
              fill="none"
              stroke={lit > 0.5 ? AGENT : '#3a3158'}
              strokeWidth={6}
              strokeLinecap="round"
            />
          );
        })}
    </g>
  );
}

function Outcome({ x, y, kind, c, r = 13 }: { x: number; y: number; kind: 'ok' | 'fail' | 'time'; c: number; r?: number }) {
  const col = kind === 'ok' ? GREEN_LIT : kind === 'fail' ? FAIL : AMBER;
  const fill = mixHex('#e6edf6', col, c);
  return (
    <g>
      <circle cx={x} cy={y} r={r * 1.8} fill={fill} opacity={0.15} />
      <circle cx={x} cy={y} r={r} fill={fill} />
      {c > 0.5 && kind === 'fail' && (
        <path d={`M${x - 5} ${y - 5} L${x + 5} ${y + 5} M${x + 5} ${y - 5} L${x - 5} ${y + 5}`} stroke="#3a0a20" strokeWidth={3} strokeLinecap="round" />
      )}
      {c > 0.5 && kind === 'ok' && (
        <path d={`M${x - 6} ${y} L${x - 2} ${y + 5} L${x + 6} ${y - 5}`} fill="none" stroke="#06301a" strokeWidth={3} strokeLinecap="round" />
      )}
      {c > 0.5 && kind === 'time' && (
        <path d={`M${x - 5} ${y - 6} L${x + 5} ${y - 6} L${x - 5} ${y + 6} L${x + 5} ${y + 6} Z`} fill="#3a2a05" />
      )}
    </g>
  );
}

function MiniStack({ x, y, k, opacity, spin }: { x: number; y: number; k: number; opacity: number; spin: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x={-34} y={-30} width={68} height={60} rx={10} fill="#111a25" stroke="#4a5a6e" strokeWidth={1.5} />
      <rect x={-13} y={-13} width={26} height={26} rx={5} fill="#5b7c99" />
      <rect x={-18} y={-18} width={36} height={36} rx={8} fill="none" stroke={RED_LIT} strokeWidth={2} opacity={0.8} />
      <rect x={-24} y={-24} width={48} height={48} rx={11} fill="none" stroke={RED_LIT} strokeWidth={2} opacity={0.8} />
      <path d={`M${44} 0 A10 10 0 1 1 ${44 + 10 * Math.cos(spin)} ${10 * Math.sin(spin)}`} fill="none" stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

function Meter({ x, y, u, kind, c }: { x: number; y: number; u: number; kind: 0 | 1 | 2; c: number }) {
  if (u <= 0.01) return null;
  const R = 34;
  const segs = kind === 0 ? FRESH.map((k) => (k === 'ok' ? GREEN_LIT : '#2a3442')) : kind === 2 ? FRESH.map((k) => (k === 'time' ? AMBER : '#2a3442')) : null;
  return (
    <g opacity={clamp(u)} transform={`translate(${x} ${y}) scale(${0.7 + 0.3 * u})`}>
      <circle r={R + 10} fill="#0f1621" stroke="#3a4a5e" strokeWidth={2} />
      {segs &&
        segs.map((col, i) => {
          const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / 5 + 0.1;
          const a1 = a0 + (2 * Math.PI) / 5 - 0.2;
          return (
            <path
              key={i}
              d={`M${Math.cos(a0) * R} ${Math.sin(a0) * R} A${R} ${R} 0 0 1 ${Math.cos(a1) * R} ${Math.sin(a1) * R}`}
              fill="none"
              stroke={c > 0.5 ? col : '#2a3442'}
              strokeWidth={9}
              strokeLinecap="round"
            />
          );
        })}
      {kind === 1 && (
        <g>
          <circle r={R} fill="none" stroke="#2a3442" strokeWidth={9} />
          <circle cx={0} cy={-4} r={11} fill="none" stroke={FAIL} strokeWidth={3.5} />
          <path d="M-14 12 L14 12" stroke={FAIL} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>): number => s.get(c);
  const life = g(scene.life);
  const enter = g(scene.enter);
  const seal = g(scene.seal);
  const runs = g(scene.runs);
  const okC = g(scene.okC);
  const failC = g(scene.failC);
  const merge = g(scene.merge);
  const lanesA = 1 - g(scene.lanesOut);
  const pick = g(scene.pick);
  const ring = g(scene.ring);
  const split = g(scene.split);
  const setupRing = g(scene.setupRing);
  const shrink = g(scene.shrink);
  const sk = lerp(1, 0.72, shrink);
  const stackT = `translate(${lerp(0, 1080 - 1080 * sk, shrink)} ${lerp(0, 225 - 225 * sk, shrink)}) scale(${sk})`;
  const lessons = g(scene.lessons);
  const accept = g(scene.accept);

  // the outer ring: the candidate, then Rules
  const outSize = lerp(SETUP, RULES, smooth(split));
  const outR = lerp(62, 100, smooth(split));

  // baseline lanes
  const lanes: ReactElement[] = [];
  if (runs > 0 && lanesA > 0.01) {
    LANES.forEach((y, i) => {
      const u = clamp(runs * 1.6 - i * 0.15);
      if (u <= 0.01) return;
      const kind = BASE[i];
      const c = kind === 'ok' ? okC : failC;
      const col = mixHex('#c7d3e0', kind === 'ok' ? GREEN_LIT : FAIL, c);
      const dim = pick > 0.01 && i !== 1 ? 1 - 0.6 * pick : 1;
      lanes.push(
        <path key={`l${i}`} d={lanePath(i)} fill="none" stroke={col} strokeWidth={3} opacity={0.75 * dim} pathLength={1} strokeDasharray={`${u} 1`} />,
      );
      if (u >= 0.99) {
        const my = lerp(y, BY, smooth(merge));
        lanes.push(
          <g key={`d${i}`} opacity={(1 - 0.85 * smooth(merge)) * dim}>
            <Outcome x={DOT_X} y={my} kind={kind} c={c} />
          </g>,
        );
      }
    });
  }

  // fresh lanes (line 6), through the new layer
  const fresh = g(scene.fresh);
  const freshC = g(scene.freshC);
  const freshA = 1 - g(scene.freshOut);
  const freshEls: ReactElement[] = [];
  if (fresh > 0 && freshA > 0.01) {
    LANES.forEach((y, i) => {
      const u = clamp(fresh * 1.6 - i * 0.15);
      if (u <= 0.01) return;
      const kind = FRESH[i];
      const col = mixHex('#c7d3e0', kind === 'ok' ? GREEN_LIT : kind === 'fail' ? FAIL : AMBER, freshC);
      freshEls.push(<path key={`f${i}`} d={lanePath(i)} fill="none" stroke={col} strokeWidth={3} opacity={0.75 * freshA} pathLength={1} strokeDasharray={`${u} 1`} />);
      if (u >= 0.99)
        freshEls.push(
          <g key={`fd${i}`} opacity={freshA}>
            <Outcome x={DOT_X} y={y} kind={kind} c={freshC} />
          </g>,
        );
    });
  }

  // the lens (line 2)
  const lens = g(scene.lens);
  const lensA = g(scene.lensA);
  const lensStops: [number, number][] = [
    [330, LANES[1]],
    [440, LANES[1]],
    [470, LANES[2]],
    [470, LANES[4]],
    [440, LANES[4]],
  ];
  const lp = lens * (lensStops.length - 1);
  const li = Math.min(lensStops.length - 2, Math.floor(lp));
  const lf = smooth(lp - li);
  const lensX = lerp(lensStops[li][0], lensStops[li + 1][0], lf);
  const lensY = lerp(lensStops[li][1], lensStops[li + 1][1], lf) - 4;

  // processes (line 4)
  const procs = g(scene.procs);
  const procsA = 1 - g(scene.procsOut);

  // the bad candidate and the trace (line 5)
  const bad = g(scene.bad);
  const badHit = g(scene.badHit);
  const badOut = g(scene.badOut);
  const trace = g(scene.trace);
  const good = g(scene.good);
  const badP = quad([AX + 30, AY + 20], [GATE_X - 120, AY], [GATE_X - 44, WY], smooth(bad));
  const goodP =
    good < 0.6
      ? quad([AX + 30, AY + 20], [GATE_X - 120, AY], [GATE_X + 30, WY], smooth(good / 0.6))
      : ([lerp(GATE_X + 30, WX, smooth((good - 0.6) / 0.4)), WY] as [number, number]);
  const goodK = good < 0.6 ? 1 : lerp(1, 6.2, smooth((good - 0.6) / 0.4));
  const tr = quad([GATE_X - 50, WY], [GATE_X - 200, AY + 120], [AX + 40, AY + 30], smooth(trace));

  // refine and reject (line 7)
  const refine = g(scene.refine);
  const reject = g(scene.reject);
  const fresh2 = g(scene.fresh2);
  const refP = quad([WX - 200, WY - 80], [480, 60], [AX + 40, AY], smooth(refine));

  const m = [g(scene.m0), g(scene.m1), g(scene.m2)];
  const meterA = freshA;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      {/* the stack: the world and its layers */}
      <g transform={stackT} opacity={enter}>
        <World cx={WX} cy={WY} size={WS} shimmer={life} dim={g(scene.dimW)} />
        <Membrane id="setup" cx={WX} cy={WY} w={SETUP} h={SETUP} r={62} band={BAND} draw={setupRing} glow={0.2 * lessons} />
        <Membrane id="rules" cx={WX} cy={WY} w={outSize} h={outSize} r={outR} band={BAND} draw={ring} glow={0.25 + 0.5 * lessons + 0.3 * accept} />
        <g opacity={ring}>
          <path
            d={roundedPath(WX, WY, outSize, outSize, outR)}
            fill="none"
            stroke="#ffe0e2"
            strokeWidth={4}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${0.012} ${0.008}`}
            opacity={0.75}
          />
          {/* cover the part not yet written */}
          <path
            d={roundedPath(WX, WY, outSize, outSize, outR)}
            fill="none"
            stroke="#3a0c10"
            strokeWidth={6}
            pathLength={1}
            strokeDasharray={`0 ${g(scene.code)} ${1 - g(scene.code) + 0.001} 0`}
          />
        </g>
        {accept > 0.01 && (
          <g opacity={accept}>
            <path d={roundedPath(WX, WY, outSize + 34, outSize + 34, outR + 17)} fill="none" stroke={GREEN_LIT} strokeWidth={3} />
            <circle cx={WX + outSize / 2 + 4} cy={WY - outSize / 2 - 4} r={20} fill={GREEN_LIT} />
            <path
              d={`M${WX + outSize / 2 - 6} ${WY - outSize / 2 - 4} L${WX + outSize / 2 + 1} ${WY - outSize / 2 + 4} L${WX + outSize / 2 + 14} ${WY - outSize / 2 - 10}`}
              fill="none"
              stroke="#06301a"
              strokeWidth={4}
              strokeLinecap="round"
            />
          </g>
        )}
      </g>

      {/* the black box */}
      <g opacity={enter}>
        <Learner x={BX} y={BY} r={36} glow={0.4} opacity={1 - 0.7 * seal} />
        {seal > 0.01 && (
          <g opacity={seal}>
            <rect x={BX - 52} y={BY - 52} width={104} height={104} rx={14} fill="#0c0f14" stroke="#4a5262" strokeWidth={2.5} />
            <rect x={BX - 52} y={BY - 52} width={104} height={104} rx={14} fill="none" stroke={AMBER} strokeWidth={1.5} opacity={0.25 + 0.15 * Math.sin(life * 2)} />
            <rect x={BX + 30} y={BY - 18} width={4} height={36} rx={2} fill={AMBER} opacity={0.7} />
          </g>
        )}
        <Txt x={BX} y={BY + 92} size={28} color={AMBER}>
          policy
        </Txt>
        <Txt x={BX} y={BY + 120} size={22} color={DIM} opacity={seal}>
          a black box
        </Txt>
      </g>

      <Txt x={WX} y={132} size={30} color={WORLD_LIT} opacity={g(scene.worldLab)}>
        world
      </Txt>
      {lanes}
      {freshEls}
      {/* the merged verdict hides the pattern */}
      {merge > 0.01 && (
        <g opacity={smooth(merge)}>
          <circle cx={DOT_X} cy={BY} r={44} fill="#3a4454" stroke="#8a97aa" strokeWidth={3} />
          <text x={DOT_X} y={BY + 12} fontSize={34} fontFamily={UI} fontWeight={800} textAnchor="middle" fill="#c7d0dc">
            ?
          </text>
        </g>
      )}
      <Txt x={DOT_X} y={128} size={26} color={INK} opacity={g(scene.fpLab)}>
        fingerprint
      </Txt>
      <Txt x={DOT_X} y={128} size={26} color={INK} opacity={smooth(merge) * (1 - g(scene.fpLab))}>
        one verdict
      </Txt>
      <Txt x={DOT_X} y={462} size={20} color={DIM} weight={500} opacity={g(scene.exLab)}>
        an example pattern
      </Txt>
      <Txt x={470} y={128} size={26} color={INK} opacity={g(scene.runsLab)}>
        5 baseline attempts
      </Txt>

      {/* diagnosis tags */}
      {g(scene.tag0) > 0.01 && (
        <g opacity={clamp(g(scene.tag0)) * lanesA}>
          {pick > 0.01 && <rect x={330} y={LANES[1] - 62} width={240} height={80} rx={12} fill={AGENT} opacity={0.12 * pick} stroke={AGENT} strokeWidth={2} />}
          <circle cx={430} cy={LANES[1] - 16} r={15} fill="none" stroke={FAIL} strokeWidth={3} />
          <path d="M440 -5 L446 6 L433 6" transform={`translate(0 ${LANES[1] - 22})`} fill={FAIL} />
          <Txt x={490} y={LANES[1] - 30} size={24} color={FAIL} anchor="start">
            action loop
          </Txt>
        </g>
      )}
      {g(scene.tag1) > 0.01 && (
        <g opacity={clamp(g(scene.tag1)) * lanesA * (1 - 0.6 * pick)}>
          <line x1={430} y1={LANES[2] - 22} x2={430} y2={LANES[2] + 22} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <line x1={420} y1={LANES[2] - 22} x2={440} y2={LANES[2] - 22} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Txt x={452} y={LANES[2] - 12} size={24} color={FAIL} anchor="start">
            missed constraint
          </Txt>
        </g>
      )}
      {g(scene.tag2) > 0.01 && (
        <g opacity={clamp(g(scene.tag2)) * lanesA * (1 - 0.6 * pick)}>
          <rect x={300} y={LANES[4] - 16} width={150} height={32} rx={4} fill="#e9f2fa" />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={308} y={LANES[4] - 10 + k * 8} width={134} height={3.5} rx={1.5} fill="#4a6178" />
          ))}
          <Txt x={370} y={LANES[4] + 46} size={24} color={FAIL}>
            observation too long to parse
          </Txt>
        </g>
      )}
      {lensA > 0.01 && (
        <g opacity={lensA} transform={`translate(${lensX} ${lensY})`}>
          <circle r={30} fill="#ffffff" opacity={0.08} stroke={INK} strokeWidth={4} />
          <line x1={21} y1={21} x2={44} y2={44} stroke={INK} strokeWidth={7} strokeLinecap="round" />
        </g>
      )}

      {/* the harness agent */}
      <Agent x={AX} y={AY} u={g(scene.agent)} rounds={g(scene.rounds)} life={life} />
      <Txt x={AX + 54} y={AY + 9} size={26} color={AGENT} anchor="start" opacity={g(scene.agent)}>
        harness agent
      </Txt>
      {g(scene.beam) > 0.01 && (
        <line x1={AX + 30} y1={AY + 10} x2={WX - SETUP / 2 + 10} y2={WY - SETUP / 2 + 30} stroke={AGENT} strokeWidth={2.5} strokeDasharray="6 6" opacity={g(scene.beam)} />
      )}
      <Txt x={WX + SETUP / 2 + 30} y={150} size={26} color={RED_LIT} anchor="start" opacity={g(scene.codeLab)}>
        Rules code
      </Txt>
      {/* Setup actions: a short tape of moves that slides into the inner ring */}
      {g(scene.tape) > 0.01 && g(scene.tapeIn) < 0.99 && (
        <g opacity={clamp(g(scene.tape)) * (1 - g(scene.tapeIn))}>
          {[0, 1, 2].map((i) => {
            const u = clamp(g(scene.tape) * 3 - i);
            const x0 = lerp(470 + i * 46, WX - SETUP / 2, smooth(g(scene.tapeIn)));
            const y0 = lerp(470, WY, smooth(g(scene.tapeIn)));
            return (
              <g key={i} opacity={u}>
                <rect x={x0 - 20} y={y0 - 20} width={40} height={40} rx={6} fill="#16222f" stroke="#9fb3c6" strokeWidth={1.5} />
                <ActionToken x={x0} y={y0} s={18} />
              </g>
            );
          })}
        </g>
      )}
      <Txt x={490} y={530} size={24} color={RED_LIT} opacity={g(scene.tapeLab)}>
        Setup actions
      </Txt>

      {/* Rules(Setup(world)) */}
      <Txt x={1095} y={108} size={28} color={RED_LIT} anchor="start" opacity={g(scene.labRules)}>
        Rules
      </Txt>
      <Txt x={1095} y={168} size={28} color={RED_LIT} anchor="start" opacity={g(scene.labSetup)}>
        Setup
      </Txt>
      <Txt x={1095} y={228} size={28} color={WORLD_LIT} anchor="start" opacity={g(scene.labWorld)}>
        world
      </Txt>
      {g(scene.labSetup) > 0.01 && (
        <line x1={WX + SETUP / 2 + 12} y1={160} x2={1086} y2={160} stroke={RED_LIT} strokeWidth={1.5} opacity={0.7 * g(scene.labSetup)} />
      )}
      {g(scene.labWorld) > 0.01 && (
        <line x1={WX + WS / 2 - 6} y1={220} x2={1086} y2={220} stroke={WORLD_LIT} strokeWidth={1.5} opacity={0.7 * g(scene.labWorld)} />
      )}

      {/* one process per rollout */}
      {procs > 0.01 &&
        LANES.map((y, i) => {
          const u = smooth(clamp(procs * 1.8 - i * 0.2));
          return (
            <MiniStack
              key={i}
              x={lerp(WX - 120, PROC_X, u)}
              y={lerp(WY, y, u)}
              k={lerp(0.5, 1, u)}
              opacity={u * procsA}
              spin={life * 5 + i}
            />
          );
        })}
      <Txt x={PROC_X} y={118} size={24} color={INK} opacity={clamp(procs * 2) * procsA}>
        one process per attempt
      </Txt>

      {/* the check gate, the bad candidate, the trace */}
      {g(scene.gate) > 0.01 && (
        <g opacity={g(scene.gate)}>
          <rect x={GATE_X - 7} y={WY - 110} width={14} height={220} rx={7} fill="#1a2433" stroke={INK} strokeWidth={2.5} />
          <Txt x={GATE_X} y={WY - 126} size={22} color={INK}>
            check
          </Txt>
        </g>
      )}
      {bad > 0.01 && badOut < 1 && (
        <g opacity={1 - badOut} transform={`translate(${badP[0] + (badHit > 0 && badHit < 1 ? Math.sin(badHit * 30) * 4 : 0)} ${badP[1]})`}>
          <rect x={-34} y={-34} width={68} height={68} rx={18} fill="none" stroke={mixHex(RED_LIT, FAIL, badHit)} strokeWidth={8} opacity={0.85} />
          <path d="M-22 -8 L-10 4 L0 -10 L10 6 L22 -6" fill="none" stroke={FAIL} strokeWidth={3} opacity={badHit} />
        </g>
      )}
      {trace > 0.01 && trace < 1 && (
        <g transform={`translate(${tr[0]} ${tr[1]})`}>
          <rect x={-46} y={-14} width={92} height={28} rx={5} fill="#3a0f24" stroke={FAIL} strokeWidth={2} />
          {[0, 1].map((k) => (
            <rect key={k} x={-38} y={-7 + k * 9} width={k ? 50 : 76} height={4} rx={2} fill={FAIL} />
          ))}
        </g>
      )}
      <Txt x={GATE_X - 150} y={WY + 150} size={24} color={FAIL} opacity={g(scene.traceLab)}>
        broken code → error trace
      </Txt>
      <Txt x={1095} y={WY + 8} size={24} color={DIM} anchor="start" opacity={g(scene.notStarted)}>
        not started
      </Txt>
      {good > 0.01 && good < 1 && (
        <g transform={`translate(${goodP[0]} ${goodP[1]}) scale(${good < 0.6 ? 1 : 1})`} opacity={good < 0.6 ? 1 : 1 - smooth((good - 0.6) / 0.4)}>
          <rect
            x={-34 * goodK}
            y={-34 * goodK}
            width={68 * goodK}
            height={68 * goodK}
            rx={18 * goodK}
            fill="none"
            stroke={RED_LIT}
            strokeWidth={8}
            opacity={0.85}
          />
        </g>
      )}
      <Txt x={GATE_X - 150} y={WY + 150} size={24} color={INK} opacity={g(scene.goesOn)}>
        the search goes on
      </Txt>

      {/* three meters */}
      {(['success rate', 'failure shape', 'timeouts'] as const).map((name, i) => (
        <g key={name} opacity={meterA}>
          <Meter x={1158} y={130 + i * 140} u={m[i]} kind={i as 0 | 1 | 2} c={freshC} />
          <Txt x={1158} y={130 + i * 140 + 72} size={22} color={INK} opacity={clamp(m[i])}>
            {name}
          </Txt>
        </g>
      ))}
      {g(scene.together) > 0.01 && (
        <g opacity={g(scene.together) * freshA}>
          <path
            d={`M${DOT_X + 30} ${LANES[0] - 10} Q${DOT_X + 50} ${LANES[0] - 10} ${DOT_X + 50} ${LANES[0] + 20} L${DOT_X + 50} ${BY - 14} L${DOT_X + 64} ${BY} L${DOT_X + 50} ${BY + 14} L${DOT_X + 50} ${LANES[4] - 20} Q${DOT_X + 50} ${LANES[4] + 10} ${DOT_X + 30} ${LANES[4] + 10}`}
            fill="none"
            stroke={INK}
            strokeWidth={3}
          />
        </g>
      )}
      <Txt x={520} y={470} size={20} color={DIM} weight={500} opacity={freshC * freshA}>
        an example
      </Txt>

      {/* accept, refine, reject */}
      <Txt x={WX} y={62} size={26} color={GREEN_LIT} opacity={g(scene.acceptLab)}>
        accept: keep it
      </Txt>
      {refine > 0.01 && refine < 1 && (
        <g transform={`translate(${refP[0]} ${refP[1]}) scale(${lerp(1, 0.4, refine)})`} opacity={1 - smooth((refine - 0.8) / 0.2)}>
          <rect x={-40} y={-40} width={80} height={80} rx={20} fill="none" stroke={RED_LIT} strokeWidth={8} opacity={0.8} />
          {FRESH.map((k, i) => (
            <circle key={i} cx={-30 + i * 15} cy={58} r={6} fill={k === 'ok' ? GREEN_LIT : k === 'fail' ? FAIL : AMBER} />
          ))}
        </g>
      )}
      <Txt x={AX + 54} y={AY + 72} size={24} color={INK} anchor="start" opacity={g(scene.refineLab)}>
        refine: back to writing, with the traces
      </Txt>
      {reject > 0.01 && reject < 1 && (
        <g transform={`translate(560 ${WY})`} opacity={1 - reject}>
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            const d = 40 + 90 * reject;
            return (
              <rect
                key={i}
                x={Math.cos(a) * d - 8}
                y={Math.sin(a) * d - 4 + 60 * reject * reject}
                width={16}
                height={8}
                rx={2}
                fill={RED_LIT}
                transform={`rotate(${i * 40 + 200 * reject} ${Math.cos(a) * d} ${Math.sin(a) * d})`}
              />
            );
          })}
        </g>
      )}
      {fresh2 > 0.01 && fresh2 < 1 && (
        <g transform={`translate(${lerp(AX + 30, 520, smooth(fresh2))} ${lerp(AY + 30, WY - 40, smooth(fresh2))})`} opacity={1 - smooth((fresh2 - 0.7) / 0.3)}>
          <rect x={-30} y={-30} width={60} height={60} rx={16} fill="none" stroke={RED_LIT} strokeWidth={7} opacity={0.85} />
        </g>
      )}
      <Txt x={560} y={WY + 130} size={24} color={INK} opacity={g(scene.rejectLab)}>
        reject: start fresh
      </Txt>

      {/* five rounds; the cost */}
      <Txt x={AX + 54} y={AY + 48} size={24} color={AGENT} anchor="start" opacity={g(scene.roundsLab) * (1 - g(scene.refineLab))}>
        at most 5 rounds
      </Txt>
      <Txt x={WX} y={62} size={26} color={RED_LIT} opacity={lessons * (1 - shrink)}>
        the next lessons
      </Txt>
      <Txt x={lerp(WX, 1080 - (1080 - WX) * 0.72, shrink)} y={lerp(62, 92, shrink)} size={26} color={RED_LIT} opacity={lessons * shrink}>
        the next lessons
      </Txt>
      <Cost s={s} />
    </Camera>
  );
}

function Cost({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>): number => s.get(c);
  const b1 = g(scene.bar1);
  const b2 = g(scene.bar2);
  if (b1 <= 0.01) return null;
  const w1 = BAR_MAX * b1;
  const w2 = Math.max(2, ((BAR_MAX * GEN_TOKENS) / ENV_TOKENS) * b2);
  const y1 = 452;
  const y2 = 512;
  return (
    <g>
      <Txt x={BAR_X} y={y1 - 48} size={22} color={DIM} anchor="start" opacity={b1}>
        design tokens, ALFWorld
      </Txt>
      <line x1={BAR_X} y1={y1 - 30} x2={BAR_X} y2={y2 + 24} stroke="#5b6b80" strokeWidth={2} opacity={b1} />
      <Txt x={BAR_X - 16} y={y1 + 9} size={26} color={RED_LIT} anchor="end" opacity={b1}>
        EnvHarness
      </Txt>
      <rect x={BAR_X} y={y1 - 18} width={w1} height={36} rx={6} fill={RED_LIT} />
      <Txt x={BAR_X + w1 + 14} y={y1 + 12} size={34} color={INK} anchor="start" weight={800} opacity={clamp(b1 * 2 - 1)}>
        1.46M
      </Txt>
      {b2 > 0.01 && (
        <g opacity={clamp(b2 * 2)}>
          <Txt x={BAR_X - 16} y={y2 + 9} size={26} color={GREY} anchor="end">
            GenEnv
          </Txt>
          <rect x={BAR_X} y={y2 - 18} width={w2} height={36} rx={2} fill={GREY} />
          <Txt x={BAR_X + w2 + 14} y={y2 + 12} size={34} color={INK} anchor="start" weight={800}>
            38K
          </Txt>
          <Txt x={BAR_X} y={y2 + 62} size={26} color={INK} anchor="start" weight={600} opacity={g(scene.whole)}>
            whole run: 228.0M vs 64.2M · GenEnv's runs simulated
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;

void RED;
