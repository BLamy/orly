// Teach Without the Robot, chapter 2: six pixel frames fold into one 3D workspace seen from behind the rig; two
// independently tracked wrist ribbons drift apart, one steady head path anchors both hands through their marker cubes,
// and the two composed ribbons keep millimetre handwriting while global drift stays at centimetres.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  CAM,
  DIM,
  GOOD,
  INK,
  Label,
  MarkerCube,
  ORANGE,
  RIG,
  Ribbon,
  SOFT,
  Strike,
  VIOLET_LIT,
  clamp01,
  lerp,
  linePath,
  steps,
  vis,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);

// ── the demonstration, in metres: X right, Y up, Z away from us ──
type V3 = [number, number, number];
const headAt = (u: number): V3 => [-0.85 + 1.7 * u, 1.5 + 0.04 * Math.sin(6 * u), 0.05 + 0.25 * Math.sin(Math.PI * u)];
const leftAt = (u: number): V3 => {
  const h = headAt(u);
  return [h[0] - 0.36 + 0.09 * Math.sin(9 * u), h[1] - 0.62 + 0.1 * Math.sin(7 * u + 1), h[2] + 0.55 + 0.1 * Math.cos(5 * u)];
};
const rightAt = (u: number): V3 => {
  const h = headAt(u);
  return [h[0] + 0.36 + 0.1 * Math.sin(8 * u + 2), h[1] - 0.66 + 0.12 * Math.sin(11 * u), h[2] + 0.6 + 0.12 * Math.sin(6 * u + 1)];
};
// a sketch of drift, not data: grows with time, a different way for each wrist
const driftL = (u: number): V3 => [-0.3 * u * u, 0.22 * u * u, 0.25 * u * u];
const driftR = (u: number): V3 => [0.28 * u * u, -0.2 * u * u, 0.35 * u * u + 0.03 * Math.sin(10 * u) * u];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ── camera: behind and above the rig ──
const EYE: V3 = [0, 2.0, -1.9];
const TARGET: V3 = [0, 1.0, 0.9];
const PIVOT: V3 = [0, 1.0, 0.8];
const F = 1150;
const CX = 640;
const CY = 310;
/** where the whole space sits on the stage: set once per frame from the view channel */
const VIEW = { dx: 0, k: 1 };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const FWD = norm(sub(TARGET, EYE));
const RIGHT = norm(cross([0, 1, 0], FWD));
const UP = cross(FWD, RIGHT);
function proj(p: V3, yaw: number): Pt {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const dx = p[0] - PIVOT[0];
  const dz = p[2] - PIVOT[2];
  const q: V3 = [PIVOT[0] + dx * c + dz * s, p[1], PIVOT[2] - dx * s + dz * c];
  const d = sub(q, EYE);
  const z = dot3(d, FWD);
  return [CX + ((F * dot3(d, RIGHT)) / z) * VIEW.k + VIEW.dx, CY - ((F * dot3(d, UP)) / z) * VIEW.k];
}

const N = 90;
const US = Array.from({ length: N + 1 }, (_, i) => i / N);
function pathOf(f: (u: number) => V3, yaw: number, u0 = 0, u1 = 1): string {
  const pts: Pt[] = [];
  for (const u of US) if (u >= u0 - 1e-9 && u <= u1 + 1e-9) pts.push(proj(f(u), yaw));
  return linePath(pts);
}

// the tabletop: a dot grid at hand height
const TABLE_Y = 0.78;
const GRID: V3[] = [];
for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) GRID.push([-1.2 + i * 0.2, TABLE_Y, 0.35 + j * 0.2]);

// six video frames of "pixels"
const PIX_R = mulberry32(2207);
const PALETTE = ['#2b3550', '#3d4b6e', '#56658a', '#7a6a8f', '#a08a6a', '#5f7d78', '#c2b29a', '#384260'];
const FRAMES = Array.from({ length: 6 }, () => Array.from({ length: 12 * 7 }, () => Math.floor(PIX_R() * PALETTE.length)));
const FW = 228;
const FH = 138;
const frameXY = (i: number): Pt => [84 + (i % 3) * (FW + 16), 176 + Math.floor(i / 3) * (FH + 20)];

// a made-up example word, in cursive, for the handwriting lens
const WORD: Pt[] = [
  [0, 0.25], [0.04, 0.8], [0.22, 1.0], [0.42, 0.8], [0.47, 0.22], [0.5, 0.85], [0.62, 1.0], [0.76, 0.92], [0.79, 0.32],
  [0.95, 0.15], [1.07, 0.35], [1.09, 1.0], [1.12, 0.35], [1.28, 0.15], [1.41, 0.35], [1.44, 1.0], [1.47, 0.38],
  [1.62, 0.17], [1.75, 0.38], [1.78, 0.92], [1.9, 1.0], [2.02, 0.9], [2.06, 0.3], [2.08, 0.92], [2.2, 1.0],
];
function catmull(pts: Pt[]): string {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(3)},${c1[1].toFixed(3)} ${c2[0].toFixed(3)},${c2[1].toFixed(3)} ${p2[0].toFixed(3)},${p2[1].toFixed(3)}`;
  }
  return d;
}
const WORD_D = catmull(WORD);

const LENS: Pt = [1060, 200];
const LENS_R = 110;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const end = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, end, { at: 0, dur: end, ease: ease.linear });

  // line 0: pixels, not actions
  const frames = vis(tl, 'frames', 0, undefined, 0.5);
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.at(1) - 0.1, dur: 1.2, ease: ease.move });
  const pixLbl = vis(tl, 'pixLbl', voice.on(0, 'pixels') - 0.1, voice.at(1) - 0.1, 0.4, 0.4);
  const act = vis(tl, 'act', voice.on(0, 'not') - 0.1, voice.at(1) - 0.1, 0.5, 0.4);

  // the 3D space
  const space = vis(tl, 'space', voice.at(1) + 0.2, undefined, 1.0);

  // demo time: the hands' and head's progress through the gesture
  const u = tl.channel('u', 0);
  tl.tween(u, 1, { at: voice.on(1, 'each') - 0.1, dur: voice.end(1) - voice.on(1, 'each') + 0.1, ease: ease.linear });
  tl.set(u, 0, voice.at(2) - 0.05);
  tl.tween(u, 1, { at: voice.on(2, 'steadier'), dur: 4.0, ease: ease.linear });
  tl.tween(u, 0.62, { at: voice.on(2, 'using') - 0.1, dur: 2.2, ease: ease.move });
  tl.tween(u, 0.72, { at: voice.at(3), dur: voice.end(3) - voice.at(3), ease: ease.linear });

  // line 1: two wrists on their own, drifting
  const each = vis(tl, 'each', voice.on(1, 'Track'), voice.end(1) + 0.3);
  const drift = vis(tl, 'drift', voice.at(1), voice.end(1) + 0.4, 0.5, 0.6);
  const driftLbl = vis(tl, 'driftLbl', voice.on(1, 'drift'), voice.end(1) + 0.3);
  const gapLbl = vis(tl, 'gapLbl', voice.on(1, 'relationship') - 0.1, voice.end(1) + 0.3);

  // line 2: the head path, offline, past and future
  const headPath = vis(tl, 'headPath', voice.on(2, 'steadier') - 0.1, undefined, 0.5);
  const headLbl = vis(tl, 'headLbl', voice.on(2, 'head trajectory') - 0.1, voice.end(2) + 0.3);
  const sensors = vis(tl, 'sensors', voice.on(2, 'stereo') - 0.1, voice.end(2) + 0.3);
  const timeline = vis(tl, 'timeline', voice.on(2, 'offline') - 0.1, voice.end(2) + 0.4);
  const win = steps(tl, 'win', 0, [[voice.on(2, 'using') - 0.05, 1, 1.0]]);
  const futLbl = vis(tl, 'futLbl', voice.on(2, 'future') - 0.05, voice.end(2) + 0.4);
  const pastLbl = vis(tl, 'pastLbl', voice.on(2, 'past') - 0.05, voice.end(2) + 0.4);

  // line 3: marker cubes in one shared camera frame
  const sight = vis(tl, 'sight', voice.on(3, 'see') - 0.1, voice.end(3) + 0.3);
  const cubes = vis(tl, 'cubes', voice.on(3, 'marker') - 0.1, undefined, 0.5);
  const cubeLbl = vis(tl, 'cubeLbl', voice.on(3, 'marker') - 0.1, voice.end(3) + 0.3);
  const frame = vis(tl, 'frame', voice.on(3, 'one shared') - 0.1, voice.end(3) + 0.3, 0.6);
  const handsUp = vis(tl, 'handsUp', voice.on(3, 'both hands') - 0.1, undefined, 0.5);

  // line 4: compose → two ribbons in one frame
  const arrows = vis(tl, 'arrows', voice.on(4, 'each hand') - 0.1, voice.end(4) + 0.3, 0.8);
  const compLbl = vis(tl, 'compLbl', voice.on(4, 'Compose'), voice.on(4, 'two globally') - 0.2);
  const ribbons = tl.channel('ribbons', 0);
  tl.tween(ribbons, 1, { at: voice.on(4, 'two globally') - 0.1, dur: 2.2, ease: ease.draw });
  const oneLbl = vis(tl, 'oneLbl', voice.on(4, 'two globally'), voice.end(4) + 0.3);
  const uHold = steps(tl, 'uHold', 0.72, [[voice.at(4), 1, 2.0]]);

  // line 5: inter-gripper pose, measured directly
  const pair = vis(tl, 'pair', voice.on(5, 'intergripper') - 0.1, voice.end(5) + 0.4);
  const native = vis(tl, 'native', voice.on(5, 'measured') - 0.05, voice.end(5) + 0.4);
  const later = vis(tl, 'later', voice.on(5, 'instead') - 0.05, voice.end(5) + 0.4);
  const laterX = vis(tl, 'laterX', voice.on(5, 'reconstructed'), undefined, 0.5);

  // line 6: the sliding window, no loop closure, a world that moves
  const slide = vis(tl, 'slide', voice.on(6, 'dynamic') - 0.1, voice.end(6) + 0.4);
  const w = tl.channel('w', 0.15);
  tl.tween(w, 0.85, { at: voice.on(6, 'dynamic') - 0.1, dur: voice.end(6) - voice.on(6, 'dynamic') + 0.4, ease: ease.linear });
  const loop = vis(tl, 'loop', voice.on(6, 'loop') - 0.1, voice.end(6) + 0.4);
  const loopX = vis(tl, 'loopX', voice.on(6, 'closure'), undefined, 0.5);
  const box = vis(tl, 'box', voice.on(6, 'moving') - 0.1, voice.end(6) + 0.4);
  const boxMove = tl.channel('boxMove', 0);
  tl.tween(boxMove, 1, { at: voice.on(6, 'moving'), dur: 2.0, ease: ease.move });

  // line 7: millimetre handwriting, centimetre drift
  const lens = vis(tl, 'lens', voice.on(7, 'millimeter') - 0.1, undefined, 0.6);
  const write = tl.channel('write', 0);
  tl.tween(write, 1, { at: voice.on(7, 'millimeter'), dur: 2.4, ease: ease.linear });
  const mmLbl = vis(tl, 'mmLbl', voice.on(7, 'millimeter') - 0.05, voice.end(7) + 0.4);
  const band = vis(tl, 'band', voice.on(7, 'global') - 0.1, voice.end(7) + 0.4, 0.8);
  const cmLbl = vis(tl, 'cmLbl', voice.on(7, 'centimeter') - 0.1, voice.end(7) + 0.4);

  const view = steps(tl, 'view', 0, [[voice.on(7, 'millimeter') - 0.4, 1, 1.0]]);

  // line 8: 3 mm against tracking ground truth
  const swap = steps(tl, 'swap', 0, [[voice.end(7) + 0.4, 1, 0.8]]);
  const truth = vis(tl, 'truth', voice.on(8, 'tracking') - 0.1, undefined, 0.6);
  const rec = vis(tl, 'rec', voice.on(8, 'recovered') - 0.1, undefined, 0.5);
  const mm3 = vis(tl, 'mm3', voice.on(8, 'three') - 0.05, undefined, 0.5);
  const meters = vis(tl, 'meters', voice.on(8, 'evaluated') - 0.1, undefined, 0.6);

  return {
    tl, life, frames, fold, pixLbl, act, space, u, each, drift, driftLbl, gapLbl, headPath, headLbl, sensors, timeline,
    win, futLbl, pastLbl, sight, cubes, cubeLbl, frame, handsUp, arrows, compLbl, ribbons, oneLbl, uHold, pair, native,
    later, laterX, view, slide, w, loop, loopX, box, boxMove, lens, write, mmLbl, band, cmLbl, swap, truth, rec, mm3, meters,
  };
}
const scene = buildScene();

function HeadGlyph({ x, y, k = 1, opacity = 1 }: { x: number; y: number; k?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={34 * k} fill={RIG} opacity={0.12} />
      <ellipse cx={x} cy={y} rx={20 * k} ry={24 * k} fill="#2f2549" stroke={RIG} strokeWidth={2.4} />
      <rect x={x - 22 * k} y={y - 6 * k} width={44 * k} height={10 * k} rx={4 * k} fill={RIG} opacity={0.9} />
    </g>
  );
}

function HandDot({ p, color, opacity = 1, r = 11 }: { p: Pt; color: string; opacity?: number; r?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={p[0]} cy={p[1]} r={r * 2.2} fill={color} opacity={0.18} />
      <circle cx={p[0]} cy={p[1]} r={r} fill={color} stroke="#fff" strokeWidth={2} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life);
  const vw = s.get(S.view);
  VIEW.dx = -170 * vw;
  VIEW.k = 1 - 0.22 * vw;
  const yaw = 0.12 * Math.sin(t * 0.09) - 0.04;
  const fold = s.get(S.fold);
  const space = s.get(S.space);
  const uRun = s.get(S.u);
  const uHold = s.get(S.uHold);
  const u = t >= voice.at(4) ? uHold : uRun;

  // line 1: drifted ribbons
  const drift = s.get(S.drift);
  const dL = (x: number) => add(leftAt(x), driftL(x));
  const dR = (x: number) => add(rightAt(x), driftR(x));
  const uDraw = t < voice.at(2) ? uRun : 1;

  const headPath = s.get(S.headPath);
  const ribbons = s.get(S.ribbons);
  const cubes = s.get(S.cubes);
  const swap = s.get(S.swap);

  const hP = proj(headAt(u), yaw);
  const lP = proj(leftAt(u), yaw);
  const rP = proj(rightAt(u), yaw);

  // sliding window on the right ribbon
  const slide = s.get(S.slide);
  const wc = s.get(S.w);
  const w0 = Math.max(0, wc - 0.12);
  const w1 = Math.min(1, wc + 0.12);

  // moving box on the table
  const box = s.get(S.box);
  const bm = s.get(S.boxMove);
  const boxC: V3 = [0.15 + 0.4 * bm, TABLE_Y, 1.35];

  // handwriting lens
  const lens = s.get(S.lens);
  const write = s.get(S.write);
  const page = proj(rightAt(1), yaw);
  const lensC: Pt = [lerp(page[0], LENS[0], lens), lerp(page[1], LENS[1], lens)];
  const lensR = LENS_R * lens;

  const timeline = s.get(S.timeline);
  const win = s.get(S.win);

  return (
    <g>
      <defs>
        <clipPath id="hifi-umi-2-lens">
          <circle cx={lensC[0]} cy={lensC[1]} r={Math.max(1, lensR - 3)} />
        </clipPath>
      </defs>
      {/* ── line 0: six frames of pixels ── */}
      {s.get(S.frames) * (1 - fold) > 0.01 && (
        <g opacity={s.get(S.frames) * (1 - fold)}>
          {FRAMES.map((px, i) => {
            const [fx0, fy0] = frameXY(i);
            const fx = lerp(fx0, hP[0] - FW / 2, fold);
            const fy = lerp(fy0, hP[1] - FH / 2, fold);
            const k = 1 - 0.85 * fold;
            return (
              <g key={i} transform={`translate(${fx + (FW * (1 - k)) / 2},${fy + (FH * (1 - k)) / 2}) scale(${k})`}>
                <rect x={-4} y={-4} width={FW + 8} height={FH + 8} rx={8} fill="#141a2a" stroke={CAM} strokeWidth={2} />
                {px.map((c, j) => {
                  const shimmer = (c + Math.floor(t * 2.2 + j * 0.37 + i)) % PALETTE.length;
                  return <rect key={j} x={(j % 12) * (FW / 12)} y={Math.floor(j / 12) * (FH / 7)} width={FW / 12 - 1} height={FH / 7 - 1} fill={PALETTE[(j + i) % 5 === 0 ? shimmer : c]} />;
                })}
              </g>
            );
          })}
        </g>
      )}
      <Label x={440} y={150} size={34} color={CAM} opacity={s.get(S.pixLbl)}>
        pixels
      </Label>
      {s.get(S.act) > 0.01 && (
        <g opacity={s.get(S.act)}>
          {/* an empty robot-arm readout */}
          <rect x={880} y={176} width={310} height={296} rx={18} fill="#121726" stroke="#4a5370" strokeWidth={2} strokeDasharray="8 6" />
          <path d="M940,440 L980,360 L1070,335 L1120,380" fill="none" stroke="#5b6480" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 14" />
          <circle cx={980} cy={360} r={9} fill="none" stroke="#5b6480" strokeWidth={3} />
          <circle cx={1070} cy={335} r={9} fill="none" stroke="#5b6480" strokeWidth={3} />
          <Label x={1035} y={300} size={120} weight={700} color={INK}>
            ?
          </Label>
          <Label x={1035} y={150} size={34} color={INK}>
            actions?
          </Label>
        </g>
      )}

      {/* ── the 3D space ── */}
      {space > 0.01 && (
        <g opacity={space}>
          {GRID.map((g, i) => {
            const p = proj(g, yaw);
            return <circle key={i} cx={p[0]} cy={p[1]} r={1.6 + (1.8 - g[2]) * 1.3 * VIEW.k} fill="#5f6890" opacity={0.75} />;
          })}
        </g>
      )}

      {/* moving box */}
      {box > 0.01 &&
        (() => {
          const c = boxC;
          const h = 0.1;
          const q = (dx: number, dy: number, dz: number) => proj([c[0] + dx, c[1] + dy, c[2] + dz], yaw);
          const top = [q(-h, 2 * h, -h), q(h, 2 * h, -h), q(h, 2 * h, h), q(-h, 2 * h, h)];
          const front = [q(-h, 0, -h), q(h, 0, -h), q(h, 2 * h, -h), q(-h, 2 * h, -h)];
          const side = [q(h, 0, -h), q(h, 0, h), q(h, 2 * h, h), q(h, 2 * h, -h)];
          return (
            <g opacity={box}>
              {bm > 0.02 && bm < 0.98 && <path d={linePath([proj([0.15, TABLE_Y, 1.35], yaw), proj(c, yaw)])} stroke={SOFT} strokeWidth={3} strokeDasharray="6 6" opacity={0.6} />}
              <path d={linePath(front) + 'Z'} fill="#6b5640" stroke="#e2c79e" strokeWidth={1.5} />
              <path d={linePath(side) + 'Z'} fill="#54432f" stroke="#e2c79e" strokeWidth={1.5} />
              <path d={linePath(top) + 'Z'} fill="#8a7152" stroke="#e2c79e" strokeWidth={1.5} />
              <Label x={proj(c, yaw)[0]} y={proj(c, yaw)[1] - 62} size={28} color={SOFT}>
                the world moves
              </Label>
            </g>
          );
        })()}

      {/* line 1: drifting wrist ribbons with their true paths as ghosts */}
      {drift > 0.01 && (
        <g opacity={drift}>
          <path d={pathOf(leftAt, yaw, 0, uDraw)} fill="none" stroke={VIOLET_LIT} strokeWidth={2} strokeDasharray="6 7" opacity={0.6} />
          <path d={pathOf(rightAt, yaw, 0, uDraw)} fill="none" stroke={ORANGE} strokeWidth={2} strokeDasharray="6 7" opacity={0.6} />
          <Ribbon d={pathOf(dL, yaw, 0, uDraw)} color={VIOLET_LIT} width={6} />
          <Ribbon d={pathOf(dR, yaw, 0, uDraw)} color={ORANGE} width={6} />
          {(() => {
            const a = proj(dL(uDraw), yaw);
            const b = proj(dR(uDraw), yaw);
            const ta = proj(rightAt(uDraw), yaw);
            const gl = s.get(S.gapLbl);
            const dl = s.get(S.driftLbl);
            return (
              <g>
                <HandDot p={a} color={VIOLET_LIT} />
                <HandDot p={b} color={ORANGE} />
                {dl > 0.01 && (
                  <g opacity={dl}>
                    <line x1={ta[0]} y1={ta[1]} x2={b[0]} y2={b[1]} stroke={BAD} strokeWidth={3} strokeDasharray="5 5" />
                    <Label x={b[0] + 26} y={b[1] + 10} size={32} anchor="start" color={BAD}>
                      drift
                    </Label>
                  </g>
                )}
                {gl > 0.01 && (
                  <g opacity={gl}>
                    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={3} />
                    <circle cx={a[0]} cy={a[1]} r={4} fill={INK} />
                    <circle cx={b[0]} cy={b[1]} r={4} fill={INK} />
                    <Label x={(a[0] + b[0]) / 2} y={Math.min(a[1], b[1]) - 34} size={30} color={INK}>
                      hand-to-hand gap wanders
                    </Label>
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}
      <Label x={640} y={78} size={32} color={SOFT} opacity={s.get(S.each)}>
        each wrist on its own
      </Label>

      {/* line 2: the head path */}
      {headPath > 0.01 && (
        <g>
          <Ribbon d={pathOf(headAt, yaw, 0, t < voice.at(4) ? Math.max(u, t > voice.on(2, 'using') ? 1 : 0) : 1)} color={RIG} width={5} opacity={headPath} />
          {timeline > 0.01 && win > 0.01 && (
            <Ribbon d={pathOf(headAt, yaw, Math.max(0, u - 0.25 * win), Math.min(1, u + 0.25 * win))} color="#ffffff" width={7} opacity={timeline * 0.8} />
          )}
        </g>
      )}
      <Label x={proj(headAt(0.08), yaw)[0]} y={proj(headAt(0.08), yaw)[1] + 48} size={30} anchor="start" color={RIG} opacity={s.get(S.headLbl)}>
        head path
      </Label>

      {/* line 2: offline window on a timeline */}
      {timeline > 0.01 && (
        <g opacity={timeline}>
          <line x1={340} y1={92} x2={940} y2={92} stroke="#4a5370" strokeWidth={4} strokeLinecap="round" />
          {win > 0.01 && (
            <g>
              <rect x={340 + 600 * Math.max(0, u - 0.25 * win)} y={80} width={600 * (Math.min(1, u + 0.25 * win) - Math.max(0, u - 0.25 * win))} height={24} rx={12} fill={RIG} opacity={0.25} />
            </g>
          )}
          <circle cx={340 + 600 * u} cy={92} r={10} fill="#fff" />
          <Label x={340 + 600 * u - 70 * win - 10} y={140} size={28} anchor="end" color={SOFT} opacity={s.get(S.pastLbl)}>
            past
          </Label>
          <Label x={340 + 600 * u + 70 * win + 10} y={140} size={28} anchor="start" color={INK} opacity={s.get(S.futLbl)}>
            future
          </Label>
          <Label x={320} y={102} size={30} anchor="end" color={INK}>
            offline
          </Label>
        </g>
      )}

      {/* line 4: hand-to-head arrows composed with the head path */}
      {s.get(S.arrows) > 0.01 &&
        [0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map((x) => {
          const h = proj(headAt(x), yaw);
          const l = proj(leftAt(x), yaw);
          const r = proj(rightAt(x), yaw);
          const o = s.get(S.arrows) * clamp01((uHold - x) * 8 + 1);
          return (
            <g key={x} opacity={o}>
              <line x1={h[0]} y1={h[1]} x2={l[0]} y2={l[1]} stroke={VIOLET_LIT} strokeWidth={2} />
              <line x1={h[0]} y1={h[1]} x2={r[0]} y2={r[1]} stroke={ORANGE} strokeWidth={2} />
              <circle cx={h[0]} cy={h[1]} r={4} fill={RIG} />
            </g>
          );
        })}

      {/* the composed ribbons */}
      {ribbons > 0.001 && (
        <g>
          {(() => {
            const band = s.get(S.band);
            return band > 0.01 ? (
              <g opacity={band}>
                <path d={pathOf(rightAt, yaw)} fill="none" stroke={ORANGE} strokeWidth={34} opacity={0.13} strokeLinecap="round" strokeLinejoin="round" />
                <path d={pathOf(leftAt, yaw)} fill="none" stroke={VIOLET_LIT} strokeWidth={34} opacity={0.13} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ) : null;
          })()}
          <Ribbon d={pathOf(leftAt, yaw)} color={VIOLET_LIT} width={6} draw={ribbons} opacity={1 - 0.45 * slide} />
          <Ribbon d={pathOf(rightAt, yaw)} color={ORANGE} width={6} draw={ribbons} opacity={1 - 0.45 * slide} />
          {slide > 0.01 && <Ribbon d={pathOf(rightAt, yaw, w0, w1)} color={ORANGE} width={7} opacity={slide} />}
          {s.get(S.truth) > 0.01 && (
            <path d={pathOf((x) => add(rightAt(x), [0.025, 0.03, 0]), yaw)} fill="none" stroke="#f4f1ff" strokeWidth={2.5} opacity={0.75 * s.get(S.truth)} />
          )}
        </g>
      )}
      {slide > 0.01 &&
        (() => {
          const a = proj(rightAt(w0), yaw);
          const b = proj(rightAt(w1), yaw);
          const xs = [a[0], b[0]];
          const ys = [a[1], b[1]];
          for (let x = w0; x <= w1; x += 0.02) {
            const p = proj(rightAt(x), yaw);
            xs.push(p[0]);
            ys.push(p[1]);
          }
          const x0 = Math.min(...xs) - 22;
          const x1 = Math.max(...xs) + 22;
          const y0 = Math.min(...ys) - 22;
          const y1 = Math.max(...ys) + 22;
          return (
            <g opacity={slide}>
              <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={14} fill="none" stroke={INK} strokeWidth={2.5} />
              <Label x={(x0 + x1) / 2} y={y1 + 36} size={30} color={INK}>
                sliding window
              </Label>
            </g>
          );
        })()}

      {/* head glyph and hands */}
      {headPath > 0.01 && <HeadGlyph x={hP[0]} y={hP[1]} opacity={headPath} />}
      {s.get(S.sensors) > 0.01 && (
        <Label x={Math.min(hP[0], 1010)} y={hP[1] + 66} size={26} color={SOFT} opacity={s.get(S.sensors)}>
          stereo cameras + inertial sensor
        </Label>
      )}
      {cubes > 0.01 && (
        <g>
          {s.get(S.sight) > 0.01 && (
            <g opacity={s.get(S.sight)} stroke={CAM} strokeWidth={2.5} strokeDasharray="8 6">
              <line x1={hP[0]} y1={hP[1]} x2={lP[0]} y2={lP[1] - 22} />
              <line x1={hP[0]} y1={hP[1]} x2={rP[0]} y2={rP[1] - 22} />
            </g>
          )}
          <HandDot p={lP} color={VIOLET_LIT} opacity={cubes * (0.5 + 0.5 * s.get(S.handsUp))} />
          <HandDot p={rP} color={ORANGE} opacity={cubes * (0.5 + 0.5 * s.get(S.handsUp))} />
          <MarkerCube x={lP[0]} y={lP[1] - 30} size={34} opacity={cubes} glow={s.get(S.handsUp) * 0.6} />
          <MarkerCube x={rP[0]} y={rP[1] - 30} size={34} opacity={cubes} glow={s.get(S.handsUp) * 0.6} />
          <Label x={(lP[0] + rP[0]) / 2} y={Math.max(lP[1], rP[1]) + 64} size={30} color={INK} opacity={s.get(S.cubeLbl)}>
            marker cube on each hand
          </Label>
          {s.get(S.frame) > 0.01 &&
            (() => {
              const o = s.get(S.frame);
              const x0 = Math.min(lP[0], rP[0]) - 60;
              const x1 = Math.max(lP[0], rP[0]) + 60;
              const y0 = Math.min(lP[1], rP[1]) - 80;
              const y1 = Math.max(lP[1], rP[1]) + 30;
              return (
                <g opacity={o}>
                  <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={10} fill={CAM} fillOpacity={0.06} stroke={CAM} strokeWidth={3} />
                  {[
                    [x0, y0, 1, 1],
                    [x1, y0, -1, 1],
                    [x0, y1, 1, -1],
                    [x1, y1, -1, -1],
                  ].map(([x, y, a, b], i) => (
                    <path key={i} d={`M${x},${y + 26 * b} L${x},${y} L${x + 26 * a},${y}`} fill="none" stroke="#bff6ee" strokeWidth={5} strokeLinecap="round" />
                  ))}
                  <Label x={(x0 + x1) / 2} y={y0 - 16} size={30} color={CAM}>
                    one shared camera frame
                  </Label>
                </g>
              );
            })()}
        </g>
      )}

      <Label x={640} y={78} size={30} color={SOFT} opacity={s.get(S.compLbl)}>
        head motion + hand-to-head pose
      </Label>
      <Label x={640} y={78} size={30} color={INK} opacity={s.get(S.oneLbl)}>
        two hand trajectories, one frame
      </Label>

      {/* line 5: gripper-to-gripper pose */}
      {s.get(S.pair) > 0.01 &&
        (() => {
          const m: Pt = [(lP[0] + rP[0]) / 2, (lP[1] + rP[1]) / 2 - 30];
          return (
            <g opacity={s.get(S.pair)}>
              <line x1={lP[0]} y1={lP[1] - 30} x2={rP[0]} y2={rP[1] - 30} stroke={GOOD} strokeWidth={12} opacity={0.25} />
              <line x1={lP[0]} y1={lP[1] - 30} x2={rP[0]} y2={rP[1] - 30} stroke={GOOD} strokeWidth={4} />
              <line x1={m[0]} y1={m[1]} x2={m[0] + 40} y2={m[1] + 90} stroke={GOOD} strokeWidth={2} />
              <Label x={m[0] + 40} y={m[1] + 126} size={32} color={INK}>
                gripper-to-gripper pose
              </Label>
              <Label x={m[0] + 40} y={m[1] + 164} size={30} color={GOOD} opacity={s.get(S.native)}>
                measured directly
              </Label>
            </g>
          );
        })()}
      {s.get(S.later) > 0.01 &&
        (() => {
          const m: Pt = [(lP[0] + rP[0]) / 2 + 40, (lP[1] + rP[1]) / 2 + 186];
          return (
            <g opacity={s.get(S.later)}>
              <Label x={m[0]} y={m[1]} size={28} color={DIM}>
                rebuilt after the fact
              </Label>
              <Strike x1={m[0] - 140} x2={m[0] + 140} y={m[1] - 9} u={s.get(S.laterX)} />
            </g>
          );
        })()}

      {/* line 6: no loop closure */}
      {s.get(S.loop) > 0.01 && (
        <g opacity={s.get(S.loop)}>
          <path d="M462,80 a32,32 0 1 1 -22,-28" fill="none" stroke={DIM} strokeWidth={5} strokeLinecap="round" />
          <path d="M436,42 l14,12 l-18,6 Z" fill={DIM} />
          <line x1={400} y1={112} x2={480} y2={40} stroke={BAD} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={`${s.get(S.loopX)} 1`} />
          <Label x={500} y={86} size={30} anchor="start" color={SOFT}>
            no loop closure
          </Label>
        </g>
      )}

      {/* lines 7 and 8: the lens */}
      {lens > 0.01 && (
        <g>
          <line x1={page[0]} y1={page[1]} x2={lensC[0] - lensR * 0.7} y2={lensC[1] + lensR * 0.7} stroke={SOFT} strokeWidth={2} opacity={0.6 * lens} />
          <circle cx={page[0]} cy={page[1]} r={10} fill="none" stroke={SOFT} strokeWidth={2} opacity={lens} />
          <circle cx={lensC[0]} cy={lensC[1]} r={lensR} fill="#f3eee4" opacity={0.95 * lens} />
          <g clipPath="url(#hifi-umi-2-lens)">
            {swap < 0.99 && (
              <g opacity={1 - swap} transform={`translate(${lensC[0] - 92 * lens},${lensC[1] - 44 * lens}) scale(${84 * lens})`}>
                <path d={WORD_D} fill="none" stroke={ORANGE} strokeWidth={0.07} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${write} 1`} />
                {write > 0.97 && <circle cx={2.07} cy={-0.08} r={0.06} fill={ORANGE} />}
              </g>
            )}
            {swap > 0.01 && (
              <g opacity={swap}>
                <path d={`M${lensC[0] - 130},${lensC[1] + 10} C${lensC[0] - 40},${lensC[1] - 60} ${lensC[0] + 40},${lensC[1] + 70} ${lensC[0] + 130},${lensC[1] - 10}`} fill="none" stroke={ORANGE} strokeWidth={8} strokeLinecap="round" />
                {s.get(S.truth) > 0.01 && (
                  <path d={`M${lensC[0] - 130},${lensC[1] - 26} C${lensC[0] - 40},${lensC[1] - 96} ${lensC[0] + 40},${lensC[1] + 34} ${lensC[0] + 130},${lensC[1] - 46}`} fill="none" stroke="#8b8fa3" strokeWidth={6} strokeLinecap="round" opacity={s.get(S.truth)} />
                )}
                {s.get(S.mm3) > 0.01 && (
                  <g opacity={s.get(S.mm3)} stroke="#1a1d2a" strokeWidth={4} strokeLinecap="round">
                    <line x1={lensC[0]} y1={lensC[1] - 18} x2={lensC[0]} y2={lensC[1] + 16} />
                    <line x1={lensC[0] - 12} y1={lensC[1] - 18} x2={lensC[0] + 12} y2={lensC[1] - 18} />
                    <line x1={lensC[0] - 12} y1={lensC[1] + 16} x2={lensC[0] + 12} y2={lensC[1] + 16} />
                  </g>
                )}
              </g>
            )}
          </g>
          <circle cx={lensC[0]} cy={lensC[1]} r={lensR} fill="none" stroke={INK} strokeWidth={3} opacity={lens} />
          <Label x={LENS[0]} y={LENS[1] - LENS_R - 20} size={24} color={DIM} opacity={s.get(S.mmLbl) * (1 - swap)}>
            an example word
          </Label>
          <Label x={LENS[0]} y={LENS[1] + LENS_R + 40} size={30} color={INK} opacity={s.get(S.mmLbl) * (1 - swap)}>
            local: millimeters
          </Label>
        </g>
      )}
      {s.get(S.cmLbl) > 0.01 && (
        <Label x={proj(leftAt(0.45), yaw)[0]} y={490} size={30} anchor="middle" color={SOFT} opacity={s.get(S.cmLbl)}>
          global drift: bounded to centimeters
        </Label>
      )}

      {/* line 8 labels */}
      {s.get(S.truth) > 0.01 && (
        <g>
          <Label x={LENS[0]} y={LENS[1] - LENS_R - 20} size={28} color="#c9cbd8" opacity={s.get(S.truth) * swap}>
            tracking ground truth
          </Label>
          <Label x={LENS[0]} y={LENS[1] + LENS_R + 38} size={28} color={ORANGE} opacity={s.get(S.rec) * swap}>
            recovered
          </Label>
        </g>
      )}
      {s.get(S.meters) > 0.01 &&
        (() => {
          const a = proj(headAt(0.5), yaw);
          return (
            <Label x={a[0]} y={a[1] - 34} size={30} color={RIG} opacity={s.get(S.meters)}>
              about 2 m of motion
            </Label>
          );
        })()}
      {s.get(S.mm3) > 0.01 && (
        <g opacity={s.get(S.mm3)}>
          <Label x={LENS[0]} y={LENS[1] + LENS_R + 144} size={108} weight={700} color={INK}>
            3 mm
          </Label>
          <Label x={LENS[0]} y={LENS[1] + LENS_R + 182} size={26} color={SOFT}>
            mean local error
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
