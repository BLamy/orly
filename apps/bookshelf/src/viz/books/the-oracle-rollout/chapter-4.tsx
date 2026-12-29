// The Oracle Rollout, chapter 4: one training step as a conveyor the camera travels along: the video is decoded once
// into one frame crate, the crate feeds nine rows, two jobs run side by side, the driver keeps four, the actor takes
// them; then the step times are compared and the whole step folds into five stamps.
import type { ReactNode } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  ADV,
  AMBER,
  AMBER_LIT,
  AnnotationCard,
  BLUE,
  BLUE_LIT,
  CREAM,
  CastDefs,
  DIM,
  DOWN,
  DOWN_LIT,
  Filmstrip,
  GREY,
  INK,
  KEPT,
  Label,
  Lock,
  MEAN,
  MODEL_LIT,
  ModelOrb,
  ORACLE_ADV,
  SOFT,
  Slab,
  UP,
  UP_LIT,
  bump,
  clamp01,
  lerp,
  mono,
  smooth,
  stag,
  starPath,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'the-oracle-rollout-4';

// ── the world: stations along one conveyor ─────────────────────────────────
const STRIP = { x: 100, y: 112, w: 1080, h: 140 };
const CRATE = { x: 380, y: 236, w: 520, h: 200 };
const GATE = { x: 1640, y0: 150, y1: 440 };
const VM = { cx: 1900, cy: 290, r: 58 }; // the video model
const ACTOR = { cx: 4850, cy: 290, r: 58 };
const LANES = { x0: 2970, x1: 3420, yR: 198, yL: 352, h: 54 };
const JOIN = { x: 3580, y: 290 };
const DRIVER = { x0: 4060, x1: 4670, y0: 86, y1: 482 };
const ZERO_X = 4535;
const BAR = 140;
const RAW = [...ADV, ORACLE_ADV];

/** the nine rows as one column: left x, top y, slab size, pitch */
interface Col {
  x: number;
  y: number;
  w: number;
  h: number;
  p: number;
}
const COL_L3: Col = { x: 2090, y: 100, w: 340, h: 31, p: 38 };
const COL_L4: Col = { x: 2640, y: 170, w: 190, h: 22, p: 30 };
const COL_L5: Col = { x: 4100, y: 118, w: 236, h: 31, p: 38 };
const rowTop = (c: Col, i: number) => c.y + c.p * i + (i === 8 ? 8 : 0);

// the step times (Table 11, Section 4.12)
const TIMES = [
  { name: 'OraRL', s: 62.4, col: UP },
  { name: 'plain GRPO, no chain of thought', s: 93.9, col: '#7f8aa0' },
  { name: 'GRPO + chain of thought', s: 135.6, col: '#a1a9b8' },
];
const TX0 = 170;
const TPX = 5.6;

const STAMPS = ['serialize', 'compare', 'balance', 'reuse', 'update'];

const NAMES = [
  'life', 'filmIn', 'expensive', 'press', 'stack', 'once', 'l0Out', 'crate', 'cFrames', 'cMeta', 'cPath', 'contractL',
  'l1Out', 'ride', 'enter', 'noSample', 'noResize', 'l2Out', 'fan', 'oracle', 'group', 'count9', 'l3Out', 'travel4',
  'lanes', 'fill', 'join', 'l4Out', 'travel5', 'driver', 'bars', 'lockU', 'rings', 'l5Out', 'lit9', 'collapse', 'into',
  'actor', 'fwd', 'count4', 'c4Out', 'worldOut', 't1', 't2', 't3', 'cot', 'chartOut', 'stampsIn', 's0', 's1', 's2', 's3', 's4',
  'recap',
] as const;
type Num = (typeof NAMES)[number];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 360, k: 1 }, cameraInterp);
  const col = tl.channel<Col>('col', COL_L3);
  const ch = {} as Record<Num, ChannelRef<number>>;
  for (const n of NAMES) ch[n] = tl.channel(n, 0);
  const go = (n: Num, at: number, dur = 0.6, e = ease.enter, to = 1) => tl.tween(ch[n], to, { at, dur, ease: e });

  go('life', 0, voice.duration, ease.linear);

  // line 0: the expensive input, decoded once
  go('filmIn', 0.05, 0.6);
  go('expensive', voice.on(0, 'expensive') - 0.1, 0.6);
  go('press', voice.on(0, 'decode') - 0.1, 0.5, (u) => u * u);
  go('stack', voice.on(0, 'decode') + 0.35, 0.9, ease.move);
  go('once', voice.on(0, 'once') - 0.1, 0.5, ease.pop);
  go('l0Out', voice.at(1) - 0.1, 0.6, ease.move);

  // line 1: the contract carries frames, metadata, original paths
  go('crate', voice.on(1, 'contract') - 0.1, 0.8, ease.move);
  go('contractL', voice.on(1, 'contract') - 0.1, 0.5);
  go('cFrames', voice.on(1, 'frame tensors') - 0.1, 0.5);
  go('cMeta', voice.on(1, 'metadata') - 0.1, 0.5);
  go('cPath', voice.on(1, 'original paths') - 0.1, 0.8, ease.draw);
  go('l1Out', voice.at(2) - 0.1, 0.5);

  // line 2: to the rollout worker and the video model, no re-sampling or resizing
  tl.tween(cam, { x: 1920, y: 360, k: 1 }, { at: voice.at(2), dur: 1.6, ease: ease.move });
  go('ride', voice.at(2), 2.0, ease.move);
  go('enter', voice.on(2, 'video model') - 0.2, 0.9, ease.move);
  go('noSample', voice.on(2, 'without sampling') - 0.05, 0.6, ease.pop);
  go('noResize', voice.on(2, 'resizing') - 0.1, 0.6, ease.pop);
  go('l2Out', voice.at(3) - 0.1, 0.5);

  // line 3: eight responses, one appended oracle, one group
  go('fan', voice.on(3, 'eight') - 0.1, 1.5, ease.linear);
  go('oracle', voice.on(3, 'appends') - 0.05, 0.9, ease.move);
  go('group', voice.on(3, 'same group') - 0.1, 0.7);
  go('count9', voice.on(3, 'appends') + 0.3, 0.6);
  go('l3Out', voice.at(4) - 0.05, 0.6);

  // line 4: reward and old log-probs at the same time, then they meet
  tl.tween(cam, { x: 3200, y: 360, k: 1 }, { at: voice.at(4) - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(col, COL_L4, { at: voice.at(4) - 0.1, dur: 1.6, ease: ease.move });
  go('lanes', voice.at(4) + 0.4, 0.7);
  go('fill', voice.on(4, 'overlaps') - 0.05, 3.6, ease.linear);
  go('join', voice.on(4, 'meet') - 0.1, 0.9, ease.move);
  go('l4Out', voice.at(5) - 0.1, 0.6);

  // line 5: the driver builds advantages, locks the anchor, selects four
  tl.tween(cam, { x: 4400, y: 360, k: 1 }, { at: voice.at(5) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(col, COL_L5, { at: voice.at(5) - 0.3, dur: 1.4, ease: ease.move });
  go('driver', voice.on(5, 'driver') - 0.1, 0.6);
  go('bars', voice.on(5, 'constructs'), 1.0, ease.move);
  go('lockU', voice.on(5, 'detached') - 0.1, 0.6, ease.pop);
  go('rings', voice.on(5, 'sign-balanced') - 0.05, 0.9, ease.linear);

  // line 6: nine collapse to four, into the actor
  go('lit9', voice.on(6, 'nine'), 1.0, ease.linear);
  go('collapse', voice.on(6, 'collapse') - 0.05, 0.9, ease.move);
  go('count4', voice.on(6, 'four') - 0.1, 0.5);
  go('actor', voice.on(6, 'nine') - 0.1, 0.6);
  go('into', voice.on(6, 'before'), 1.1, ease.move);
  go('fwd', voice.on(6, 'forward') - 0.1, 1.0, ease.move);
  tl.tween(cam, { x: 4760, y: 360, k: 1 }, { at: voice.on(6, 'before') + 0.6, dur: 1.4, ease: ease.move });

  // line 7: matched step times
  go('c4Out', voice.at(7) - 0.05, 0.5);
  go('worldOut', voice.on(7, 'this step') - 0.1, 0.8, ease.move);
  go('t1', voice.on(7, 'sixty-two') - 0.1, 0.9, ease.move);
  go('t2', voice.on(7, 'ninety-three') - 0.1, 0.9, ease.move);
  go('t3', voice.on(7, 'one hundred') - 0.1, 1.1, ease.move);
  go('cot', voice.on(7, 'chain') - 0.1, 0.5);
  go('chartOut', voice.at(8) - 0.05, 0.6, ease.move);

  // line 8: five stamps
  go('stampsIn', voice.at(8) - 0.05, 0.7, ease.move);
  go('s0', voice.on(8, 'serialize') - 0.05, 0.6, ease.pop);
  go('s1', voice.on(8, 'protect') - 0.05, 0.6, ease.pop);
  go('s2', voice.on(8, 'keep both') - 0.05, 0.6, ease.pop);
  go('s3', voice.on(8, 'reuse') - 0.05, 0.6, ease.pop);
  go('s4', voice.on(8, 'spend') - 0.05, 0.6, ease.pop);
  go('recap', voice.on(8, 'only on') - 0.1, 0.7);
  return { tl, cam, col, ch };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Frame({ x, y, w, h, k }: { x: number; y: number; w: number; h: number; k: number }) {
  const hue = ['#2d4f7a', '#3d5e86', '#4a4f7d', '#2f6170', '#5b4b6e'][k % 5];
  return (
    <g>
      <rect x={x + 3} y={y + 4} width={w} height={h} rx={4} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} rx={4} fill={hue} stroke="#9fb3d1" strokeOpacity={0.5} strokeWidth={1.5} />
      <circle cx={x + w * (0.3 + 0.1 * (k % 3))} cy={y + h * 0.36} r={h * 0.13} fill="#f6d38a" opacity={0.85} />
      <path d={`M${x},${y + h} L${x + w * 0.35},${y + h * 0.55} L${x + w * 0.6},${y + h * 0.78} L${x + w * 0.8},${y + h * 0.6} L${x + w},${y + h} Z`} fill="#1c2d44" />
    </g>
  );
}

function Strike({ x, y, text, u, code }: { x: number; y: number; text: string; u: number; code: string }) {
  if (u <= 0.001) return null;
  const w = text.length * 14 + 30;
  return (
    <g opacity={clamp01(u * 2)} transform={`translate(${x},${y}) scale(${lerp(0.8, 1, u)})`}>
      <rect x={0} y={-30} width={w} height={44} rx={10} fill="#1b2232" stroke={DIM} strokeWidth={1.5} />
      <text x={15} y={0} fontSize={26} fontWeight={700} fill={SOFT} fontFamily={ui}>
        {text}
      </text>
      <line x1={8} y1={-8} x2={8 + (w - 16) * clamp01(u * 1.5)} y2={-8} stroke={DOWN_LIT} strokeWidth={4} strokeLinecap="round" />
      <text x={2} y={44} fontSize={22} fontWeight={600} fill={DIM} fontFamily={mono}>
        {code}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (n: Num) => s.get(scene.ch[n]);
  const life = v('life');
  const c = s.get(scene.col);
  const worldOut = smooth(v('worldOut'));
  const under: ReactNode[] = [];
  const world: ReactNode[] = [];
  const inCrate: ReactNode[] = [];
  const screen: ReactNode[] = [];

  // ── station A: the video and its one decode ──────────────────────────────
  const film = v('filmIn');
  const l0Out = smooth(v('l0Out'));
  if (film > 0) {
    const sy = lerp(STRIP.y, 44, l0Out);
    const sh = lerp(STRIP.h, 84, l0Out);
    world.push(<Filmstrip key="film" uid={UID} x={STRIP.x} y={sy} w={STRIP.w} h={sh} scroll={life * 18} opacity={film} glow={0.6 * v('expensive') * (1 - l0Out)} />);
    const ex = v('expensive') * (1 - l0Out);
    world.push(
      <g key="exL" opacity={ex}>
        <Label x={STRIP.x} y={88} size={30} anchor="start" weight={800}>
          about 120K tokens per video
        </Label>
        <Label x={STRIP.x + STRIP.w} y={88} size={26} anchor="end" color={SOFT} weight={600}>
          2 frames per second
        </Label>
        <Label x={STRIP.x} y={292} size={22} anchor="start" color={SOFT} weight={500}>
          token = a chunk the model reads
        </Label>
      </g>,
    );
  }
  // the decoder press
  const press = v('press');
  if (press > 0 && l0Out < 1) {
    const py = lerp(-120, STRIP.y - 26, press);
    const o = 1 - l0Out;
    world.push(
      <g key="press" opacity={o}>
        <rect x={600} y={py - 60} width={80} height={60} fill="#2b3446" />
        <rect x={548} y={py} width={184} height={STRIP.h + 52} rx={12} fill="#3a465c" fillOpacity={0.55} stroke="#c3cede" strokeWidth={2.5} />
        <text x={640} y={py + 34} fontSize={26} fontWeight={800} fill={INK} textAnchor="middle" fontFamily={ui}>
          decode
        </text>
      </g>,
    );
  }
  // frames dropping into a stack, then into the crate
  const stack = smooth(v('stack'));
  const crate = smooth(v('crate'));
  const ride = smooth(v('ride'));
  const enter = smooth(v('enter'));
  // where the crate is: at home, riding to the gate, entering the video model
  const crX = lerp(lerp(CRATE.x, GATE.x - CRATE.w * 0.5 - 60, ride), VM.cx - CRATE.w * 0.5 * 0.2, enter);
  const crK = lerp(lerp(1, 0.62, ride), 0.12, enter);
  const crY = lerp(lerp(CRATE.y, VM.cy - CRATE.h * 0.31, ride), VM.cy - CRATE.h * 0.06, enter);
  const crO = enter < 1 ? 1 : 0;
  if (stack > 0 && crO > 0) {
    const n = 5;
    for (let k = 0; k < n; k++) {
      const u = smooth(stag(stack, k, n, 1.5));
      if (u <= 0) continue;
      const fx0 = 560 + 16;
      const fy0 = STRIP.y + 30;
      // in the stack below the strip, then packed into the crate's frames compartment
      const sx = 520 + k * 10;
      const sy = 330 - k * 10;
      const inX = crX + (24 + k * 8) * crK;
      const inY = crY + (70 - k * 8) * crK;
      const x = lerp(lerp(fx0, sx, u), inX, crate);
      const y = lerp(lerp(fy0, sy, u), inY, crate);
      const w = lerp(150, 190 * crK, crate);
      const h = lerp(100, 120 * crK, crate);
      inCrate.push(<Frame key={`fr${k}`} x={x} y={y} w={w} h={h} k={k} />);
    }
  }
  const once = v('once') * (1 - v('l1Out'));
  if (once > 0)
    world.push(
      <g key="once" opacity={once} transform={`translate(${lerp(780, 980, crate)},${lerp(392, 330, crate)}) scale(${lerp(1.4, 1, v('once'))})`}>
        <text x={0} y={0} fontSize={40} fontWeight={800} fill={INK} fontFamily={ui}>
          decode: 1×
        </text>
      </g>,
    );

  // the crate (the contract)
  if (crate > 0 && crO > 0) {
    const w = CRATE.w * crK;
    const h = CRATE.h * crK;
    const glowF = bump(v('cFrames'));
    const glowM = bump(v('cMeta'));
    const glowP = bump(v('cPath') * 0.8);
    const lblO = (1 - v('l1Out')) * crate;
    const d1 = crX + w * 0.44;
    const d2 = crX + w * 0.72;
    world.push(
      <g key="crate" opacity={clamp01(crate * 2)}>
        <rect x={crX + 5} y={crY + 8} width={w} height={h} rx={14 * crK} fill="#000" opacity={0.3} />
        <rect x={crX} y={crY} width={w} height={h} rx={14 * crK} fill={`url(#${UID}-crate)`} stroke="#d9c7a0" strokeOpacity={0.7} strokeWidth={2} />
        {glowF > 0.01 && <rect x={crX} y={crY} width={w * 0.44} height={h} rx={14 * crK} fill={BLUE_LIT} opacity={0.25 * glowF} />}
        {glowM > 0.01 && <rect x={d1} y={crY} width={w * 0.28} height={h} fill={MODEL_LIT} opacity={0.25 * glowM} />}
        {glowP > 0.01 && <rect x={d2} y={crY} width={w * 0.28} height={h} rx={14 * crK} fill={CREAM} opacity={0.25 * glowP} />}
        <line x1={d1} y1={crY + 10 * crK} x2={d1} y2={crY + h - 10 * crK} stroke="#2a2014" strokeOpacity={0.6} strokeWidth={3} />
        <line x1={d2} y1={crY + 10 * crK} x2={d2} y2={crY + h - 10 * crK} stroke="#2a2014" strokeOpacity={0.6} strokeWidth={3} />
        {/* metadata: a clock */}
        <g transform={`translate(${crX + w * 0.58},${crY + h * 0.5}) scale(${crK})`}>
          <circle r={30} fill="#1d2433" stroke={MODEL_LIT} strokeWidth={3} />
          <line x1={0} y1={0} x2={0} y2={-20} stroke={MODEL_LIT} strokeWidth={3} strokeLinecap="round" transform={`rotate(${life * 720})`} />
          <line x1={0} y1={0} x2={13} y2={0} stroke={MODEL_LIT} strokeWidth={3} strokeLinecap="round" />
        </g>
        {/* original path: a little tag on a string */}
        <g transform={`translate(${crX + w * 0.86},${crY + h * 0.5}) scale(${crK})`}>
          <path d="M-22,-26 H14 L26,-14 V26 H-22 Z" fill={CREAM} />
          <path d="M14,-26 V-14 H26" fill="#c9b78c" />
          <rect x={-14} y={-6} width={28} height={4} rx={2} fill="#7a6a48" />
          <rect x={-14} y={4} width={20} height={4} rx={2} fill="#7a6a48" />
        </g>
        {lblO > 0 && (
          <g opacity={lblO}>
            <Label x={crX + w * 0.22} y={crY + h + 34} size={26} weight={700} color={BLUE_LIT} opacity={v('cFrames')}>
              frames
            </Label>
            <Label x={crX + w * 0.58} y={crY + h + 34} size={24} weight={700} color={MODEL_LIT} opacity={v('cMeta')}>
              metadata
            </Label>
            <Label x={crX + w * 0.86 + 16} y={crY + h + 34} size={24} weight={700} color={CREAM} opacity={clamp01(v('cPath') * 2)}>
              original path
            </Label>
          </g>
        )}
      </g>,
    );
    // the path back to the video: traceability
    const cp = v('cPath') * (1 - v('l1Out'));
    if (cp > 0) {
      const x0 = crX + w * 0.86;
      const y0 = crY + h * 0.5 - 30;
      const x1 = 1000;
      const y1 = 132;
      world.push(
        <path key="trace" d={`M${x0},${y0} Q${x0 + 120},${(y0 + y1) / 2} ${lerp(x0, x1, cp)},${lerp(y0, y1, cp)}`} fill="none" stroke={CREAM} strokeWidth={3} strokeDasharray="3 8" strokeLinecap="round" opacity={cp} />,
      );
    }
  }
  const cl = v('contractL') * (1 - v('l1Out'));
  if (cl > 0) {
    world.push(
      <g key="contractL" opacity={cl}>
        <Label x={560} y={204} size={26} color={INK} weight={600}>
          contract = one package that travels together
        </Label>
      </g>,
    );
    world.push(
      <Label key="tensors" x={CRATE.x - 20} y={CRATE.y + CRATE.h * 0.58} size={22} anchor="end" color={SOFT} weight={500} opacity={v('cFrames') * (1 - v('l1Out'))}>
        tensors: grids of numbers
      </Label>,
    );
  }

  // ── station B: the rollout worker and the video model ────────────────────
  const gateO = clamp01(ride * 1.5);
  if (gateO > 0) {
    world.push(
      <g key="gate" opacity={gateO * (1 - v('l3Out') * 0.0)}>
        <rect x={GATE.x - 14} y={GATE.y0} width={14} height={GATE.y1 - GATE.y0} rx={4} fill="#5d6b85" />
        <rect x={GATE.x + 60} y={GATE.y0} width={14} height={GATE.y1 - GATE.y0} rx={4} fill="#5d6b85" />
        <rect x={GATE.x - 24} y={GATE.y0 - 16} width={108} height={18} rx={5} fill="#8796ae" />
        <Label x={GATE.x + 30} y={GATE.y0 - 30} size={28} weight={700}>
          rollout worker
        </Label>
      </g>,
    );
  }
  const vmO = Math.max(clamp01(ride * 1.5 - 0.3), 0) * (1 - smooth(v('l3Out')) * 0);
  if (vmO > 0) {
    world.push(<ModelOrb key="vm" uid={UID} cx={VM.cx} cy={VM.cy} r={VM.r} turn={life * 7} opacity={vmO} pulse={bump(enter) + bump(v('fan'))} />);
    world.push(
      <Label key="vmL" x={VM.cx} y={VM.cy - VM.r - 34} size={28} color={MODEL_LIT} weight={800} opacity={vmO}>
        video model
      </Label>,
    );
    if (enter > 0.5) {
      // the crate now sits inside the model
      world.push(<rect key="crIn" x={VM.cx - 16} y={VM.cy - 8} width={32} height={18} rx={3} fill={`url(#${UID}-crate)`} opacity={0.9} />);
    }
  }
  const l2Out = v('l2Out');
  world.push(<Strike key="ns" x={VM.cx + 100} y={210} text="sample frames again" u={v('noSample') * (1 - l2Out)} code="do_sample_frames = False" />);
  world.push(<Strike key="nr" x={VM.cx + 100} y={340} text="resize again" u={v('noResize') * (1 - l2Out)} code="do_resize = False" />);

  // ── the nine rows (lines 3 to 6) ─────────────────────────────────────────
  const fan = v('fan');
  const oracle = smooth(v('oracle'));
  const l3Out = v('l3Out');
  const bars = smooth(v('bars'));
  const rings = v('rings');
  const lit9 = bump(v('lit9'));
  const collapse = smooth(v('collapse'));
  const into = smooth(v('into'));
  const fill = v('fill');
  const lanesO = v('lanes') * (1 - v('l4Out'));
  // links back to the model while the rows are made
  if (fan > 0 && l3Out < 1) {
    for (let i = 0; i < 9; i++) {
      const u = i < 8 ? smooth(stag(fan, i, 8, 1.2)) : oracle;
      if (u <= 0.05 || i === 8) continue;
      const y = rowTop(c, i) + c.h / 2;
      world.push(<line key={`lk${i}`} x1={VM.cx + VM.r * 0.8} y1={VM.cy} x2={c.x - 6} y2={y} stroke={MODEL_LIT} strokeOpacity={0.35 * u * (1 - l3Out)} strokeWidth={2} />);
    }
  }
  for (let i = 0; i < 9; i++) {
    const kept = KEPT.includes(i);
    const born = i < 8 ? smooth(stag(fan, i, 8, 1.2)) : oracle;
    if (born <= 0) continue;
    const gone = kept ? 0 : collapse;
    if (gone >= 1) continue;
    let x = c.x;
    let y = rowTop(c, i);
    let w = c.w;
    let h = c.h;
    if (i < 8 && born < 1) {
      x = lerp(VM.cx, c.x, born);
      y = lerp(VM.cy - c.h / 2, y, born);
      w = c.w * lerp(0.2, 1, born);
      h = c.h * lerp(0.4, 1, born);
    }
    if (i === 8 && born < 1) y = lerp(y - 140, y, born);
    // collapse: the dropped rows fall away; the kept four close up, then go into the actor
    y += gone * 60;
    if (kept && collapse > 0) {
      const ki = KEPT.indexOf(i);
      const yK = 170 + ki * 52;
      y = lerp(y, yK, collapse);
    }
    let k = 1;
    if (kept && into > 0) {
      x = lerp(x, ACTOR.cx - 20, into);
      y = lerp(y, ACTOR.cy - 10 + (KEPT.indexOf(i) - 1.5) * 8, into);
      k = lerp(1, 0.12, into);
    }
    if (into >= 1 && kept) continue;
    const ringU = kept ? clamp01(rings * 4 - KEPT.indexOf(i)) : 0;
    const glow = Math.max(lit9 * 0.8, ringU * 0.4, bump(fill * 1.0) * 0.5 * lanesO);
    world.push(
      <Slab key={`row${i}`} uid={UID} x={x} y={y} w={w * k} h={h * k} n={i + 1} kind={i === 8 ? 'amber' : 'blue'} opacity={clamp01(born * 3) * (1 - gone)} glow={glow} lines={1} num={clamp01((h * k - 29.5) / 1.5)} />,
    );
    // advantage bars at the driver
    if (bars > 0 && into < 1) {
      const a = RAW[i] * bars * (1 - gone);
      const bw = Math.abs(a) * BAR * (1 - into);
      const by = y + 3;
      const bh = h - 6;
      const colr = i === 8 ? AMBER : RAW[i] > 0.0001 ? UP : RAW[i] < -0.0001 ? DOWN : GREY;
      if (bw > 0.5) world.push(<rect key={`bar${i}`} x={a >= 0 ? ZERO_X : ZERO_X - bw} y={by} width={bw} height={bh} rx={3} fill={colr} opacity={1 - gone} />);
      else if (Math.abs(RAW[i]) < 0.0001)
        world.push(<rect key={`bar${i}`} x={ZERO_X - 5} y={by + bh / 2 - 5} width={10} height={10} fill={GREY} transform={`rotate(45 ${ZERO_X} ${by + bh / 2})`} opacity={(1 - gone) * bars} />);
      if (ringU > 0 && collapse < 1) {
        world.push(
          <rect key={`ring${i}`} x={x - 10} y={y - 5} width={DRIVER.x1 - 16 - (x - 10)} height={h + 10} rx={(h + 10) / 2} fill="none" stroke={i === 8 ? AMBER_LIT : MEAN} strokeWidth={i === 8 ? 4 : 3} opacity={ringU * (1 - into)} />,
        );
      }
      if (i === 8 && v('lockU') > 0 && into < 0.5)
        world.push(<Lock key="lock" cx={x - 32} cy={y + h / 2 - 2} s={0.85 * v('lockU')} opacity={1 - into * 2} />);
    }
  }
  // the group outline and the counts (line 3)
  const grp = v('group') * (1 - l3Out);
  if (grp > 0) {
    const y0 = rowTop(c, 0) - 14;
    const y1 = rowTop(c, 8) + c.h + 14;
    world.push(
      <g key="grp" opacity={grp}>
        <rect x={c.x - 14} y={y0} width={c.w + 28} height={y1 - y0} rx={16} fill="none" stroke={MEAN} strokeWidth={2.5} />
        <rect x={c.x + c.w / 2 - 82} y={y0 - 17} width={164} height={34} rx={17} fill="#1d2636" stroke={MEAN} strokeWidth={2} />
        <Label x={c.x + c.w / 2} y={y0 + 8} size={24} weight={700}>
          same group
        </Label>
      </g>,
    );
  }
  const c9 = v('count9') * (1 - l3Out);
  if (c9 > 0)
    world.push(
      <g key="c9" opacity={c9}>
        <Label x={VM.cx} y={VM.cy + VM.r + 64} size={34} weight={800}>
          8 + 1 = 9 rows
        </Label>
        <Label x={VM.cx} y={VM.cy + VM.r + 100} size={26} color={SOFT} weight={600}>
          1 video decode
        </Label>
      </g>,
    );
  if (oracle > 0 && l3Out < 1)
    world.push(
      <Label key="orL" x={c.x + c.w / 2} y={rowTop(c, 8) + c.h + 46} size={24} color={AMBER_LIT} weight={700} opacity={clamp01(oracle * 2) * (1 - l3Out)}>
        serialized oracle
      </Label>,
    );

  // ── station C: two jobs at once ──────────────────────────────────────────
  if (lanesO > 0) {
    const fR = clamp01(fill / 0.7);
    const fL = clamp01(fill / 0.95);
    const join = smooth(v('join'));
    const startX = c.x + c.w + 16;
    const midY = rowTop(c, 4) + c.h / 2;
    const lane = (y: number, f: number, color: string, key: string) => (
      <g key={key}>
        <path d={`M${startX},${midY} C${startX + 60},${midY} ${LANES.x0 - 60},${y + LANES.h / 2} ${LANES.x0},${y + LANES.h / 2}`} fill="none" stroke={color} strokeWidth={3} strokeOpacity={0.6} />
        <rect x={LANES.x0} y={y} width={LANES.x1 - LANES.x0} height={LANES.h} rx={12} fill="#161e2e" stroke={color} strokeOpacity={0.7} strokeWidth={2} />
        <rect x={LANES.x0 + 4} y={y + 4} width={(LANES.x1 - LANES.x0 - 8) * f} height={LANES.h - 8} rx={9} fill={color} opacity={0.75} />
        <path d={`M${LANES.x1},${y + LANES.h / 2} C${LANES.x1 + 70},${y + LANES.h / 2} ${JOIN.x - 70},${JOIN.y} ${JOIN.x},${JOIN.y}`} fill="none" stroke={color} strokeWidth={3} strokeOpacity={0.6 * join + 0.15} />
      </g>
    );
    world.push(
      <g key="lanes" opacity={lanesO}>
        {lane(LANES.yR, fR, UP_LIT, 'laneR')}
        {lane(LANES.yL, fL, BLUE_LIT, 'laneL')}
        <Label x={LANES.x0} y={LANES.yR - 14} size={28} anchor="start" weight={800} color={UP_LIT}>
          reward
        </Label>
        <Label x={LANES.x0} y={LANES.yL - 14} size={24} anchor="start" weight={700} color={BLUE_LIT}>
          old log-probs: how likely before the update
        </Label>
        <Label x={(LANES.x0 + LANES.x1) / 2} y={LANES.yL + LANES.h + 50} size={28} weight={700} opacity={clamp01(fill * 4)}>
          run at the same time
        </Label>
        <circle cx={JOIN.x} cy={JOIN.y} r={14 + 6 * bump(join)} fill={MEAN} opacity={0.25 + 0.6 * join} />
        {join > 0 && <path d={`M${JOIN.x + 16},${JOIN.y} H${lerp(JOIN.x + 16, JOIN.x + 200, join)}`} stroke={MEAN} strokeWidth={5} strokeLinecap="round" />}
        {join > 0.6 && <path d={`M${JOIN.x + 214},${JOIN.y} l-18,-11 v22 z`} fill={MEAN} />}
      </g>,
    );
    // packets running both lanes at once
    for (let k = 0; k < 6; k++) {
      const pR = clamp01(fR * 1.3 - k * 0.06);
      const pL = clamp01(fL * 1.3 - k * 0.06);
      if (pR > 0 && pR < 1) world.push(<circle key={`pr${k}`} cx={lerp(LANES.x0 + 14, LANES.x1 - 14, pR)} cy={LANES.yR + LANES.h / 2} r={6} fill="#fff" opacity={0.85 * lanesO} />);
      if (pL > 0 && pL < 1) world.push(<circle key={`pl${k}`} cx={lerp(LANES.x0 + 14, LANES.x1 - 14, pL)} cy={LANES.yL + LANES.h / 2} r={6} fill="#fff" opacity={0.85 * lanesO} />);
    }
  }

  // ── station D: the driver ────────────────────────────────────────────────
  const drv = v('driver') * (1 - smooth(v('into')) * 0.5) * (1 - worldOut);
  if (drv > 0) {
    under.push(
      <g key="driver" opacity={drv * (1 - collapse * 0.4)}>
        <rect x={DRIVER.x0} y={DRIVER.y0} width={DRIVER.x1 - DRIVER.x0} height={DRIVER.y1 - DRIVER.y0} rx={20} fill="#121a29" fillOpacity={0.6} stroke="#6b7a95" strokeWidth={2} />
        <rect x={(DRIVER.x0 + DRIVER.x1) / 2 - 230} y={DRIVER.y0 - 19} width={460} height={38} rx={19} fill="#1d2636" stroke="#6b7a95" strokeWidth={2} />
        <Label x={(DRIVER.x0 + DRIVER.x1) / 2} y={DRIVER.y0 + 9} size={24} weight={700}>
          driver = the trainer’s main process
        </Label>
        <line x1={ZERO_X} y1={DRIVER.y0 + 26} x2={ZERO_X} y2={DRIVER.y1 - 30} stroke={MEAN} strokeOpacity={0.45 * bars} strokeWidth={2} />
      </g>,
    );
    const step = (o: number, text: string, y: number, color: string, key: string) =>
      o > 0 && (
        <Label key={key} x={DRIVER.x0 - 20} y={y} size={26} anchor="end" weight={700} color={color} opacity={o * (1 - collapse)}>
          {text}
        </Label>
      );
    world.push(step(clamp01(bars * 2), 'advantages', 190, INK, 'stA'));
    world.push(step(v('lockU'), 'detached anchor', 240, AMBER_LIT, 'stB'));
    world.push(step(clamp01(rings * 2), 'selection: keep 4', 290, MEAN, 'stC'));
    world.push(
      <Label key="ex" x={DRIVER.x0 - 20} y={340} size={22} anchor="end" color={SOFT} weight={500} opacity={clamp01(bars * 2) * (1 - collapse)}>
        same made-up example
      </Label>,
    );
  }

  // ── the actor ────────────────────────────────────────────────────────────
  const actO = v('actor') * (1 - worldOut);
  if (actO > 0) {
    const fwd = v('fwd');
    world.push(
      <g key="actor" opacity={actO}>
        <ModelOrb uid={UID} cx={ACTOR.cx} cy={ACTOR.cy} r={ACTOR.r} turn={life * 8} pulse={bump(into) + bump(fwd)} />
        <path d={`M${ACTOR.cx - 66},${ACTOR.cy - 52} A84,84 0 0 1 ${ACTOR.cx + 66},${ACTOR.cy - 52}`} fill="none" stroke={MODEL_LIT} strokeWidth={4} strokeDasharray={`${210 * smooth(fwd)} 500`} />
        <path d={`M${ACTOR.cx + 66},${ACTOR.cy + 52} A84,84 0 0 1 ${ACTOR.cx - 66},${ACTOR.cy + 52}`} fill="none" stroke={MODEL_LIT} strokeWidth={4} strokeDasharray={`${210 * smooth(fwd * 1.4 - 0.4)} 500`} />
        {fwd > 0.6 && <path d={`M${ACTOR.cx + 66},${ACTOR.cy - 52} l-16,-3 l10,14 z`} fill={MODEL_LIT} />}
        {fwd > 0.95 && <path d={`M${ACTOR.cx - 66},${ACTOR.cy + 52} l16,3 l-10,-14 z`} fill={MODEL_LIT} />}
        <Label x={ACTOR.cx} y={ACTOR.cy - 110} size={30} color={MODEL_LIT} weight={800}>
          actor
        </Label>
        <Label x={ACTOR.cx} y={ACTOR.cy + 124} size={22} color={SOFT} weight={500}>
          the model being trained
        </Label>
        <Label x={ACTOR.cx} y={ACTOR.cy + 158} size={24} color={INK} weight={700} opacity={clamp01(fwd * 2)}>
          forward + backward
        </Label>
      </g>,
    );
  }
  const c4 = v('count4') * (1 - v('c4Out'));
  if (c4 > 0)
    world.push(
      <Label key="c4" x={4400 + 560} y={70} size={34} anchor="end" weight={800} opacity={c4}>
        9 rows → 4 rows
      </Label>,
    );

  // ── line 7: step times (screen space) ────────────────────────────────────
  const chartO = clamp01(worldOut * 1.2) * (1 - smooth(v('chartOut')));
  if (chartO > 0) {
    const ys = [190, 312, 434];
    const us = [smooth(v('t1')), smooth(v('t2')), smooth(v('t3'))];
    screen.push(
      <g key="chart" opacity={chartO}>
        <Label x={TX0} y={92} size={24} anchor="start" color={SOFT} weight={600}>
          seconds per training step, the paper’s setup
        </Label>
        <Label x={1200} y={92} size={22} anchor="end" color={SOFT} weight={500} opacity={us[1]}>
          GRPO = compares a group of answers
        </Label>
        {TIMES.map((t, j) => {
          const y = ys[j];
          const len = t.s * TPX * us[j];
          return (
            <g key={j} opacity={Math.max(0.4, clamp01(us[j] * 3))}>
              <Label x={TX0} y={y - 36} size={28} anchor="start" weight={700} color={j === 0 ? UP_LIT : INK}>
                {t.name}
              </Label>
              <rect x={TX0} y={y - 22} width={len} height={58} rx={8} fill={t.col} />
              <rect x={TX0} y={y - 22} width={len} height={14} rx={7} fill="#fff" opacity={0.16} />
              <Label x={TX0 + t.s * TPX + 16} y={y + 20} size={40} anchor="start" weight={800} color={j === 0 ? UP_LIT : INK} opacity={clamp01(us[j] * 2 - 0.6)}>
                {`${t.s.toFixed(1)} s`}
              </Label>
            </g>
          );
        })}
        <Label x={TX0} y={ys[2] + 62} size={22} anchor="start" color={SOFT} weight={500} opacity={v('cot')}>
          chain of thought = the model writes out its reasoning first
        </Label>
      </g>,
    );
  }

  // ── line 8: five stamps ──────────────────────────────────────────────────
  const stIn = smooth(v('stampsIn'));
  if (stIn > 0) {
    const sx = (j: number) => 200 + j * 220;
    const sy = 262;
    const lit = [v('s0'), v('s1'), v('s2'), v('s3'), v('s4')];
    screen.push(
      <line key="stLine" x1={sx(0)} y1={sy} x2={lerp(sx(0), sx(4), stIn)} y2={sy} stroke="#4b5872" strokeWidth={4} />,
    );
    STAMPS.forEach((name, j) => {
      const u = lit[j];
      const r = 78 * lerp(0.85, 1, smooth(u)) * stIn;
      const ring = u > 0 ? (j === 0 ? AMBER : j === 1 ? MEAN : j === 2 ? UP : j === 3 ? BLUE : MODEL_LIT) : '#4b5872';
      screen.push(
        <g key={`st${j}`} opacity={clamp01(stIn * 2)}>
          {u > 0.01 && <circle cx={sx(j)} cy={sy} r={r * 1.5} fill={`url(#${UID}-glow)`} opacity={0.35 * smooth(u)} />}
          <circle cx={sx(j)} cy={sy} r={r} fill="#151d2d" stroke={ring} strokeWidth={u > 0 ? 5 : 3} />
          <g opacity={0.35 + 0.65 * smooth(u)}>{stampIcon(j, sx(j), sy, life)}</g>
          <Label x={sx(j)} y={sy + 122} size={30} weight={800} color={u > 0 ? INK : DIM}>
            {name}
          </Label>
        </g>,
      );
    });
    screen.push(
      <Label key="recap" x={640} y={470} size={32} weight={700} opacity={v('recap')}>
        9 evaluated · 4 updated · 1 decode
      </Label>,
    );
  }

  const camS = s.get(scene.cam);
  return (
    <>
      <Camera {...camS}>
        <CastDefs uid={UID} />
        <defs>
          <linearGradient id={`${UID}-crate`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6b5636" />
            <stop offset="0.5" stopColor="#56452b" />
            <stop offset="1" stopColor="#3f3220" />
          </linearGradient>
        </defs>
        <g opacity={1 - worldOut} transform={`translate(${-260 * worldOut},0)`}>
          {worldOut < 1 && under}
          {worldOut < 1 && world}
          {worldOut < 1 && inCrate}
        </g>
      </Camera>
      <g>{screen}</g>
    </>
  );
}

/** the five stamps: small pictures of the book's five ideas */
function stampIcon(j: number, x: number, y: number, life: number): ReactNode {
  if (j === 0)
    return (
      <g>
        <AnnotationCard uid={UID} cx={x - 22} cy={y - 4} w={40} h={52} title={false} />
        <path d={`M${x - 2},${y - 4} h12`} stroke={SOFT} strokeWidth={3} />
        <rect x={x + 14} y={y - 13} width={32} height={18} rx={4} fill={AMBER} />
        <path d={starPath(x + 21, y - 4, 5)} fill="#fff3d6" />
      </g>
    );
  if (j === 1) {
    const t = Math.sin(life * Math.PI * 2 * 6) * 3;
    return (
      <g>
        <g transform={`rotate(${t} ${x} ${y + 4})`}>
          <rect x={x - 46} y={y} width={92} height={7} rx={3.5} fill="#a9b6cb" />
          <circle cx={x - 34} cy={y - 8} r={8} fill={BLUE} />
          <circle cx={x - 6} cy={y - 8} r={8} fill={BLUE} />
          <circle cx={x + 30} cy={y - 8} r={8} fill={BLUE} />
        </g>
        <path d={`M${x - 8},${y + 30} L${x},${y + 8} L${x + 8},${y + 30} Z`} fill="#a9b6cb" />
      </g>
    );
  }
  if (j === 2)
    return (
      <g>
        <line x1={x} y1={y - 34} x2={x} y2={y + 34} stroke={SOFT} strokeWidth={2} />
        <rect x={x} y={y - 26} width={36} height={14} rx={3} fill={UP} />
        <rect x={x} y={y - 6} width={22} height={14} rx={3} fill={AMBER} />
        <rect x={x - 40} y={y + 14} width={40} height={14} rx={3} fill={DOWN} />
      </g>
    );
  if (j === 3) return <Filmstrip uid={UID} x={x - 50} y={y - 22} w={100} h={44} scroll={life * 10} />;
  return <ModelOrb uid={UID} cx={x} cy={y} r={30} turn={life * 6} />;
}

export const vizScene = () => scene;
