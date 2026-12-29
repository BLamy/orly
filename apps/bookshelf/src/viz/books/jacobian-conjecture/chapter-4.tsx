// Jacobian Conjecture, chapter 4: the map crushes a flat plane and a curved surface onto one plane of targets; the
// three preimages become three dancing roots of a cubic, and then a stack of three sheets over the target.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  C,
  Check,
  Dot,
  FONT,
  GlassBox,
  Label,
  Ring,
  Sheet,
  Strike,
  TEXT,
  VISITOR,
  clamp01,
  lerp,
  mapF,
  pathOf,
  project,
  rootsAt,
  seg,
  smooth,
  trackX,
} from './cast';
import type { Cx, View } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------------------------------------------
// Source box (same scale as chapter 3): x ∈ [−1.5, 1.5], y ∈ [−2, 2], z ∈ [−1, 7].
// Target plane: drawn monotonically squeezed so far targets still fit: (tanh((v₁ − 0.6)/2.2), tanh(v₂/2.2)).
// ---------------------------------------------------------------------------------------------------------------
type V3 = [number, number, number];
const toSrc = (p: V3): V3 => [p[0] / 1.5, p[1] / 2, (p[2] - 3) / 4];
const tgtXY = (v1: number, v2: number): [number, number] => [Math.tanh((v1 - 0.6) / 2.2), Math.tanh(v2 / 2.2)];
const TPLANE_Z = -0.35;

const PTS: V3[] = [
  [0, 0, -0.25],
  [1, -1.5, 6.5],
  [-1, 1.5, 6.5],
];

// The curved surface 2 − 3xy − x²z = 0, i.e. z = (2 − 3xy)/x², sampled where it lies inside the box.
const SX = [0.55, 0.65, 0.75, 0.87, 1.0, 1.12, 1.25, 1.37, 1.5];
const SY = Array.from({ length: 11 }, (_, i) => -2 + i * 0.4);
const surfZ = (x: number, y: number) => (2 - 3 * x * y) / (x * x);
const inBox = (z: number) => z >= -1 && z <= 7;
interface SurfCell {
  corners: V3[];
}
function buildSurface(sign: 1 | -1): { cells: SurfCell[]; lines: V3[][] } {
  const cells: SurfCell[] = [];
  const lines: V3[][] = [];
  for (let i = 0; i < SX.length - 1; i++)
    for (let j = 0; j < SY.length - 1; j++) {
      const c: V3[] = [
        [sign * SX[i], SY[j], 0],
        [sign * SX[i + 1], SY[j], 0],
        [sign * SX[i + 1], SY[j + 1], 0],
        [sign * SX[i], SY[j + 1], 0],
      ].map(([x, y]) => [x, y, surfZ(x, y)] as V3);
      if (c.every((q) => inBox(q[2]))) cells.push({ corners: c });
    }
  // lines of constant x, broken where they leave the box
  for (const x0 of SX) {
    let run: V3[] = [];
    for (let k = 0; k <= 40; k++) {
      const y = -2 + k * 0.1;
      const z = surfZ(sign * x0, y);
      if (inBox(z)) run.push([sign * x0, y, z]);
      else if (run.length) {
        if (run.length > 1) lines.push(run);
        run = [];
      }
    }
    if (run.length > 1) lines.push(run);
  }
  // and lines of constant y, curving in x
  for (const y0 of SY) {
    let run: V3[] = [];
    for (let k = 0; k <= 24; k++) {
      const x = sign * (0.5 + k * 0.0417);
      const z = surfZ(x, y0);
      if (inBox(z)) run.push([x, y0, z]);
      else if (run.length) {
        if (run.length > 1) lines.push(run);
        run = [];
      }
    }
    if (run.length > 1) lines.push(run);
  }
  return { cells, lines };
}
const SURF = [buildSurface(1), buildSurface(-1)];
// the flat plane x = 0 as cells, so its crushed copy can be drawn
const PLANE_CELLS: V3[][] = [];
for (let i = 0; i < 8; i++)
  for (let j = 0; j < 8; j++) {
    const y0 = -2 + i * 0.5;
    const z0 = -1 + j;
    PLANE_CELLS.push([
      [0, y0, z0],
      [0, y0 + 0.5, z0],
      [0, y0 + 0.5, z0 + 1],
      [0, y0, z0 + 1],
    ]);
  }

// Points on the flat plane x = 0 and where they land: (0, y, z) → (z + 4y², y, 0).
const FLAT_PTS: V3[] = [PTS[0], [0, -0.7, 1.2], [0, 0.7, 2.4], [0, -0.45, 4.0], [0, 0.5, -0.6]];
// Addresses that receive two visitors from the surface: x = ±2/√(v₂² − 16v₁), y = v₂/4 − 3/(2x), z = (2 − 3xy)/x².
const PAIR_TARGETS: [number, number][] = [
  [-0.125, -1],
  [-0.125, 1],
  [0, 1.5],
];
const PAIRS = PAIR_TARGETS.map(([v1, v2]) => {
  const x = 2 / Math.sqrt(v2 * v2 - 16 * v1);
  return [x, -x].map((X) => {
    const y = v2 / 4 - 3 / (2 * X);
    return [X, y, (2 - 3 * X * y) / (X * X)] as V3;
  });
});

// The three dancers: x-roots of c₃x³ + (4 − 3v₂v₃)x − 2v₃ along an example loop of complex targets that starts and
// ends at (−1/4, 0, 0), where the roots are 0, 1, −1. On it c₃ and the a₂ factor stay well away from 0.
const T2 = 2 * Math.PI;
const loopPath = (t: number): [Cx, Cx, Cx] => {
  const th = T2 * t;
  return [
    [-0.25 + 0.15 * (Math.cos(th) - 1), 0.15 * Math.sin(th)],
    [0.6 * Math.sin(th), 0.36 * Math.sin(2 * th)],
    [0.5 * Math.sin(2 * th), 0.5 * Math.sin(th)],
  ];
};
const DANCE = trackX(loopPath, 480, [
  [0, 0],
  [1, 0],
  [-1, 0],
]);
const markerAt = (t: number): [number, number] => {
  const [, b, c] = loopPath(t);
  return [b[0] + 0.5 * c[0], b[1] + 0.5 * c[1]];
};

// The stack: three sheets over the target plane, and the wall's trace across it.
const KV0 = { cx: 640, cy: 318, s: 170, pitch: 0.55 };
const SHEET_Z = [-0.08, 0.27, 0.62];
const PLANE_Z = -0.78;
const wallXY = (u: number): [number, number] => [0.42 + 0.3 * u * u + 0.1 * u, -1 + 2 * u];
const rnd = mulberry32(4120);
const SWARM: [number, number][] = [];
while (SWARM.length < 140) {
  const p: [number, number] = [rnd() * 2 - 1, rnd() * 2 - 1];
  const w = wallXY((p[1] + 1) / 2);
  if (Math.abs(p[0] - w[0]) > 0.07) SWARM.push(p);
}

const CP = { x: 470, y: 316, unit: 150 }; // the complex plane of x
const MINI = { x: 1040, y: 300 }; // the small target map

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const srcIn = tl.channel('srcIn', 0);
  const lay = tl.channel('lay', 0); // 0: source alone, 1: source + target
  const dots3 = tl.channel('dots3', 1);
  const f3 = tl.channel('f3', 0);
  const factor = tl.channel('factor', 0);
  const plane = tl.channel('plane', 0);
  const surf = tl.channel('surf', 0);
  const tgt = tl.channel('tgt', 0);
  const crush = tl.channel('crush', 0);
  const crushOn = tl.channel('crushOn', 0);
  const tplaneLbl = tl.channel('tplaneLbl', 0);
  const flatFly = tl.channel('flatFly', 0);
  const flatOn = tl.channel('flatOn', 0);
  const flatTick = tl.channel('flatTick', 0);
  const flatF = tl.channel('flatF', 0);
  const sLbl = tl.channel('sLbl', 0);
  const quad = tl.channel('quad', 0);
  const pairFly = tl.channel('pairFly', 0);
  const pairOn = tl.channel('pairOn', 0);
  const noSol = tl.channel('noSol', 0);
  const ring = tl.channel('ring', 0);
  const ringLbl = tl.channel('ringLbl', 0);
  const v0 = tl.channel('v0', 0);
  const vpm = tl.channel('vpm', 0);
  const xl1 = tl.channel('xl1', 0);
  const xl2 = tl.channel('xl2', 0);
  const collide = tl.channel('collide', 0);
  const wander = tl.channel('wander', 0);
  const boxOut = tl.channel('boxOut', 0);
  const cplane = tl.channel('cplane', 0);
  const cubic = tl.channel('cubic', 0);
  const unknown = tl.channel('unknown', 0);
  const dancers = tl.channel('dancers', 0);
  const dance = tl.channel('dance', 0);
  const mini = tl.channel('mini', 0);
  const halos = tl.channel('halos', 0);
  const stack = tl.channel('stack', 0);
  const drop = tl.channel('drop', 0);
  const wall = tl.channel('wall', 0);
  const leak = tl.channel('leak', 0);
  const swarm = tl.channel('swarm', 0);
  const one = tl.channel('one', 0);
  const times3 = tl.channel('times3', 0);
  const loop = tl.channel('loop', 0);
  const mark = tl.channel('mark', 0);
  const gap = tl.channel('gap', 0);

  // ---- line 0: lose track of three points; the third coordinate factors
  tl.tween(srcIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(dots3, 0.15, { at: voice.on(0, 'lose'), dur: 1.0, ease: ease.move });
  tl.tween(f3, 1, { at: voice.on(0, 'third'), dur: 0.6, ease: ease.enter });
  tl.tween(factor, 1, { at: voice.on(0, 'factors') - 0.1, dur: 0.8, ease: ease.move });

  // ---- line 1: two worlds, crushed onto one plane
  tl.tween(dots3, 0, { at: voice.at(1), dur: 0.4 });
  tl.tween(plane, 1, { at: voice.on(1, 'flat') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(surf, 1, { at: voice.on(1, 'curved') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(f3, 0, { at: voice.on(1, 'The map'), dur: 0.4 });
  tl.tween(factor, 0, { at: voice.on(1, 'The map'), dur: 0.4 });
  tl.tween(lay, 1, { at: voice.on(1, 'The map') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(tgt, 1, { at: voice.on(1, 'The map'), dur: 0.8, ease: ease.draw });
  tl.tween(crushOn, 1, { at: voice.on(1, 'crushes'), dur: 0.3 });
  tl.tween(crush, 1, { at: voice.on(1, 'crushes'), dur: 1.6, ease: ease.move });
  tl.tween(tplaneLbl, 1, { at: voice.on(1, 'same plane'), dur: 0.5, ease: ease.enter });

  // ---- line 2: the flat world is honest
  tl.tween(crushOn, 0, { at: voice.at(2), dur: 0.5 });
  tl.tween(surf, 0, { at: voice.at(2), dur: 0.5 });
  tl.tween(flatF, 1, { at: voice.on(2, 'honest'), dur: 0.5, ease: ease.enter });
  tl.tween(flatOn, 1, { at: voice.on(2, 'Each'), dur: 0.3 });
  tl.tween(flatFly, 1, { at: voice.on(2, 'Each'), dur: 2.6, ease: ease.linear });
  tl.tween(flatTick, 1, { at: voice.on(2, 'no collisions'), dur: 0.5, ease: ease.pop });

  // ---- line 3: the curved world is the trick: two visitors per address
  tl.tween(flatOn, 0, { at: voice.at(3), dur: 0.5 });
  tl.tween(flatTick, 0, { at: voice.at(3), dur: 0.5 });
  tl.tween(flatF, 0, { at: voice.at(3), dur: 0.5 });
  tl.tween(plane, 0, { at: voice.at(3), dur: 0.5 });
  tl.tween(surf, 1, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(sLbl, 1, { at: voice.on(3, 'Substitute'), dur: 0.5, ease: ease.pop });
  tl.tween(quad, 1, { at: voice.on(3, 'quadratic') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pairOn, 1, { at: voice.on(3, 'almost'), dur: 0.3 });
  tl.tween(pairFly, 1, { at: voice.on(3, 'almost'), dur: 2.8, ease: ease.linear });
  tl.tween(noSol, 1, { at: voice.on(3, 'two visitors'), dur: 0.8, ease: ease.draw });

  // ---- line 4: over (−1/4, 0, 0): one from the plane, two from the surface
  tl.tween(sLbl, 0, { at: voice.at(4), dur: 0.4 });
  tl.tween(quad, 0, { at: voice.at(4), dur: 0.4 });
  tl.tween(pairOn, 0, { at: voice.at(4), dur: 0.4 });
  tl.tween(noSol, 0, { at: voice.at(4), dur: 0.4 });
  tl.tween(plane, 1, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(4, 'minus') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(ringLbl, 1, { at: voice.on(4, 'minus') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(v0, 1, { at: voice.on(4, 'one visitor'), dur: 1.0, ease: ease.move });
  tl.tween(vpm, 1, { at: voice.on(4, 'two from'), dur: 1.2, ease: ease.move });
  tl.tween(xl1, 1, { at: voice.on(4, 'x equals one') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(xl2, 1, { at: voice.on(4, 'x equals minus') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(collide, 1, { at: voice.on(4, 'collision'), dur: 0.6, ease: ease.pop });

  // ---- line 5: change variables: one cubic in one unknown
  for (const ch of [xl1, xl2, collide, ringLbl, tplaneLbl]) tl.tween(ch, 0, { at: voice.at(5), dur: 0.4 });
  tl.tween(v0, 0, { at: voice.on(5, 'bigger'), dur: 0.4 });
  tl.tween(vpm, 0, { at: voice.on(5, 'bigger'), dur: 0.4 });
  tl.tween(wander, 1, { at: voice.on(5, 'bigger'), dur: voice.on(5, 'Change') - voice.on(5, 'bigger'), ease: ease.linear });
  tl.tween(ring, 0, { at: voice.on(5, 'Change'), dur: 0.5 });
  tl.tween(mini, 1, { at: voice.on(5, 'Change') + 0.3, dur: 0.7, ease: ease.move });
  tl.tween(boxOut, 1, { at: voice.on(5, 'Change'), dur: 0.9, ease: ease.move });
  tl.tween(cplane, 1, { at: voice.on(5, 'Change'), dur: 1.0, ease: ease.move });
  tl.tween(cubic, 1, { at: voice.on(5, 'single'), dur: 0.7, ease: ease.enter });
  tl.tween(unknown, 1, { at: voice.on(5, 'one unknown'), dur: 0.5, ease: ease.enter });

  // ---- line 6: three roots, three dancers
  tl.tween(dancers, 1, { at: voice.on(6, 'three roots') - 0.1, dur: 0.6, ease: ease.pop });
  const danceStart = voice.on(6, 'target wanders');
  const dropAt = voice.on(7, 'three to one');
  tl.tween(dance, 1, { at: danceStart, dur: dropAt - danceStart, ease: ease.linear });

  // ---- line 7: no folds; a three-to-one covering, except on one surface
  tl.tween(halos, 1, { at: voice.on(7, 'no folds'), dur: 0.6, ease: ease.enter });
  tl.tween(unknown, 0, { at: voice.on(7, 'no folds'), dur: 0.4 });
  tl.tween(cubic, 0, { at: dropAt - 0.4, dur: 0.4 });
  tl.tween(mini, 0, { at: dropAt - 0.4, dur: 0.4 });
  tl.tween(halos, 0, { at: dropAt, dur: 0.4 });
  tl.tween(stack, 1, { at: dropAt, dur: 1.0, ease: ease.move });
  tl.tween(drop, 1, { at: dropAt, dur: 1.0, ease: ease.move });
  tl.tween(cplane, 0, { at: dropAt, dur: 0.8, ease: ease.move });
  tl.tween(wall, 1, { at: voice.on(7, 'except'), dur: 0.9, ease: ease.draw });
  tl.tween(leak, 1, { at: voice.on(7, 'points escape') - 0.1, dur: voice.duration - voice.on(7, 'points escape'), ease: ease.linear });

  // ---- line 8: three preimages almost everywhere; invertible would be one; ×3
  tl.tween(drop, 2, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(swarm, 1, { at: voice.on(8, 'Almost'), dur: 1.6, ease: ease.linear });
  tl.tween(one, 1, { at: voice.on(8, 'invertible'), dur: 0.5, ease: ease.enter });
  tl.tween(times3, 1, { at: voice.on(8, 'factor'), dur: 0.5, ease: ease.pop });

  // ---- line 9: a three-sheeted cover of a simply connected space: impossible? the loophole
  tl.tween(swarm, 0, { at: voice.at(9), dur: 0.5 });
  tl.tween(one, 0, { at: voice.at(9), dur: 0.5 });
  tl.tween(times3, 0, { at: voice.at(9), dur: 0.5 });
  tl.tween(loop, 1, { at: voice.on(9, 'simply'), dur: 1.8, ease: ease.move });
  tl.tween(mark, 1, { at: voice.on(9, 'supposed'), dur: 0.5, ease: ease.pop });
  tl.tween(gap, 1, { at: voice.on(9, 'loophole') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, srcIn, lay, dots3, f3, factor, plane, surf, tgt, crush, crushOn, tplaneLbl, flatFly, flatOn,
    flatTick, flatF, sLbl, quad, pairFly, pairOn, noSol, ring, ringLbl, v0, vpm, xl1, xl2, collide, wander, boxOut, cplane,
    cubic, unknown, dancers, dance, mini, halos, stack, drop, wall, leak, swarm, one, times3, loop, mark, gap,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------

function arcPath(a: [number, number], b: [number, number], liftPx: number, p: number) {
  const c: [number, number] = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - liftPx];
  const at = (u: number): [number, number] => [
    (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0],
    (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1],
  ];
  const ptsArr: [number, number][] = [];
  for (let k = 0; k <= 24; k++) ptsArr.push(at((k / 24) * p));
  return { d: pathOf(ptsArr), head: at(p) };
}

export function Render({ s }: { s: SceneState }) {
  const g = scene;
  const t = s.get(g.life);
  const lay = smooth(s.get(g.lay));
  const boxOut = s.get(g.boxOut);
  const yaw = 0.58 + 0.12 * Math.sin(t * 0.2);
  const SV: View = { cx: lerp(640, 330, lay), cy: lerp(352, 338, lay), s: lerp(140, 118, lay), yaw, pitch: 0.4 };
  const TV: View = { cx: 950, cy: 338, s: 118, yaw, pitch: 0.4 };
  const P = (v: View, q: V3): [number, number] => {
    const r = project(v, q[0], q[1], q[2]);
    return [r[0], r[1]];
  };
  const S = (q: V3) => P(SV, toSrc(q));
  const Tp = (v1: number, v2: number) => {
    const [a, b] = tgtXY(v1, v2);
    return P(TV, [a, b, TPLANE_Z]);
  };

  const srcIn = s.get(g.srcIn) * (1 - boxOut);
  const tgtIn = s.get(g.tgt) * (1 - boxOut);
  const plane = s.get(g.plane);
  const surf = s.get(g.surf);
  const crush = s.get(g.crush);
  const crushOn = s.get(g.crushOn);

  // the flat plane x = 0, as a sheet in the source box
  const planeC: [number, number][] = [
    S([0, -2, -1]),
    S([0, 2, -1]),
    S([0, 2, 7]),
    S([0, -2, 7]),
  ];
  const planeGrow = smooth(plane);
  const planeCorners = planeC.map((q, i) => {
    const mid = (i < 2 ? planeC[i] : planeC[i]) as [number, number];
    const base = i < 2 ? planeC[i] : planeC[i === 2 ? 1 : 0];
    return [lerp(base[0], mid[0], planeGrow), lerp(base[1], mid[1], planeGrow)] as [number, number];
  });

  // the surface swells out of the plane: (x, y, z) from (0, y, clamp z) to its true place
  const swell = smooth(surf);
  const surfPt = (q: V3): [number, number] => S([q[0] * swell, q[1], lerp(Math.min(7, Math.max(-1, q[2])), q[2], swell)]);

  // crushing: copies of both sheets fly to the target plane at their true images (third output 0)
  const crushPt = (q: V3): [number, number] => {
    const a = S(q);
    const v = mapF(q[0], q[1], q[2]);
    const b = Tp(v[0], v[1]);
    const u = smooth(crush);
    const lift = Math.sin(Math.PI * u) * 70;
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - lift];
  };

  // target plane corners
  const tplane: [number, number][] = [P(TV, [-1, -1, TPLANE_Z]), P(TV, [1, -1, TPLANE_Z]), P(TV, [1, 1, TPLANE_Z]), P(TV, [-1, 1, TPLANE_Z])];
  const wd = s.get(g.wander);
  const ringXY = Tp(-0.25 + 1.1 * Math.sin(Math.PI * wd) * Math.sin(Math.PI * wd), 1.6 * Math.sin(2 * Math.PI * wd));

  // the line on the target plane where (v₂² − 16v₁) = 0: no solutions
  const noSol = s.get(g.noSol);
  const noSolPts: [number, number][] = [];
  for (let k = 0; k <= 30 * noSol; k++) {
    const v2 = -3.2 + (6.4 * k) / 30;
    noSolPts.push(Tp((v2 * v2) / 16, v2));
  }

  // ---- complex plane, dancers, stack
  const cplane = s.get(g.cplane);
  const dance = s.get(g.dance);
  const roots = rootsAt(DANCE, dance);
  const rootXY = roots.map((r) => [CP.x + r[0] * CP.unit, CP.y - r[1] * CP.unit] as [number, number]);
  const KV: View = { cx: KV0.cx, cy: KV0.cy, s: KV0.s, yaw: 0.5 + 0.1 * Math.sin(t * 0.18), pitch: KV0.pitch };
  const stack = s.get(g.stack);
  const drop = s.get(g.drop);
  const markerPos: [number, number] = [0.05, -0.15];
  const sheetCorners = (z: number): [number, number][] => [P(KV, [-1, -1, z]), P(KV, [1, -1, z]), P(KV, [1, 1, z]), P(KV, [-1, 1, z])];
  const wall = s.get(g.wall);
  const wallPts = (z: number, upto = 1): [number, number][] => {
    const out: [number, number][] = [];
    for (let k = 0; k <= 24 * upto; k++) {
      const [x, y] = wallXY(k / 24);
      out.push(P(KV, [x, y, z]));
    }
    return out;
  };
  const leak = s.get(g.leak);
  const swarm = s.get(g.swarm);
  const loop = s.get(g.loop);
  const gap = s.get(g.gap);

  const mini = s.get(g.mini);
  const mk = markerAt(dance);
  const miniXY: [number, number] = [MINI.x + mk[0] * 110, MINI.y - mk[1] * 110];

  return (
    <Camera {...s.get(g.cam)}>
      <defs>
        <radialGradient id="jacobian-conjecture-4-amber">
          <stop offset="0" stopColor={C.ring} stopOpacity={0.4} />
          <stop offset="1" stopColor={C.ring} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="jacobian-conjecture-4-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.wall} stopOpacity={0.02} />
          <stop offset="1" stopColor={C.wall} stopOpacity={0.32} />
        </linearGradient>
      </defs>

      {/* ---------------- the target box and its plane of targets */}
      <GlassBox v={TV} id="jacobian-conjecture-4-t" color="#e9c27c" opacity={tgtIn} grow={s.get(g.tgt)} label="target" labelColor={C.ring} axes={false}>
        <Sheet corners={tplane} color={C.ring} fillOpacity={0.1} lines={6} opacity={s.get(g.tgt)} />
      </GlassBox>
      {tgtIn > 0 && (
        <Label x={TV.cx} y={520} size={26} color={C.ring} opacity={s.get(g.tplaneLbl) * tgtIn}>
          target plane: third output = 0
        </Label>
      )}

      {/* ---------------- the source box, its plane and its surface */}
      <GlassBox v={SV} id="jacobian-conjecture-4-s" opacity={srcIn} label={lay > 0.5 ? 'source' : undefined} labelColor={C.glass} axisLabels={lay < 0.5 || lay > 0.99}>
        {/* the smooth grid of space, no folds */}
        {plane <= 0 && surf <= 0 && (
          <g opacity={0.5}>
            {[-0.5, 0, 0.5].map((z) => (
              <Sheet key={z} corners={[P(SV, [-1, -1, z]), P(SV, [1, -1, z]), P(SV, [1, 1, z]), P(SV, [-1, 1, z])]} color={C.grid} fillOpacity={0.03} lines={6} edge={0.35} />
            ))}
          </g>
        )}
        {plane > 0 && <Sheet corners={planeCorners} color={C.p0} fillOpacity={0.16} lines={8} opacity={Math.min(1, plane * 1.5)} />}
        {surf > 0 &&
          SURF.map((sf, k) => (
            <g key={k} opacity={Math.min(1, surf * 1.5)}>
              {sf.cells.map((c, i) => (
                <polygon key={i} points={c.corners.map((q) => surfPt(q).map((v) => v.toFixed(1)).join(',')).join(' ')} fill={C.pPlus} fillOpacity={0.16} />
              ))}
              {sf.lines.map((ln, i) => (
                <path key={i} d={pathOf(ln.map(surfPt))} fill="none" stroke={C.pPlus} strokeOpacity={0.75} strokeWidth={1.4} />
              ))}
            </g>
          ))}
      </GlassBox>

      {/* the three dots of chapter 3, losing track */}
      {s.get(g.dots3) > 0 &&
        PTS.map((p, i) => {
          const [x, y] = S(p);
          return <Dot key={i} x={x} y={y} color={VISITOR[i]} r={11} opacity={s.get(g.dots3) * srcIn} />;
        })}

      {/* sheet labels */}
      <Label x={SV.cx - 40} y={lay > 0.5 ? 520 : 560} size={28} family={FONT.mono} color={C.p0} anchor="end" opacity={plane * (surf > 0.5 && lay < 0.5 ? 1 : 1) * srcIn}>
        x = 0 (flat)
      </Label>
      <Label x={SV.cx + (lay > 0.5 ? -40 : 40)} y={lay > 0.5 ? 556 : 560} size={28} family={FONT.mono} color={C.pPlus} anchor={lay > 0.5 ? 'end' : 'start'} opacity={surf * srcIn}>
        {lay > 0.5 ? '2 − 3xy − x²z = 0' : '2 − 3xy − x²z = 0 (curved)'}
      </Label>

      {/* the crush */}
      {crushOn > 0 && crush > 0 && (
        <g opacity={crushOn}>
          {PLANE_CELLS.map((c, i) => (
            <polygon key={i} points={c.map((q) => crushPt(q).map((v) => v.toFixed(1)).join(',')).join(' ')} fill={C.p0} fillOpacity={0.16} stroke={C.p0} strokeOpacity={0.35} strokeWidth={0.8} />
          ))}
          {SURF.map((sf, k) => (
            <g key={k}>
              {sf.cells.map((c, i) => (
                <polygon key={i} points={c.corners.map((q) => crushPt(q).map((v) => v.toFixed(1)).join(',')).join(' ')} fill={C.pPlus} fillOpacity={0.2} stroke={C.pPlus} strokeOpacity={0.35} strokeWidth={0.8} />
              ))}
            </g>
          ))}
        </g>
      )}

      {/* the flat world: one visitor per address */}
      <Label x={640} y={78} size={34} family={FONT.mono} color={C.p0} opacity={s.get(g.flatF)}>
        (0, y, z) → (z + 4y², y, 0)
      </Label>
      <Label x={640} y={124} size={28} family={FONT.mono} color={C.muted} opacity={s.get(g.flatF)}>
        back: (0, v₂, v₁ − 4v₂²)
      </Label>
      {s.get(g.flatOn) > 0 &&
        FLAT_PTS.map((q, i) => {
          const a = S(q);
          const v = mapF(q[0], q[1], q[2]);
          const b = Tp(v[0], v[1]);
          const u = clamp01(s.get(g.flatFly) * 1.6 - i * 0.15);
          const arc = arcPath(a, b, 120, smooth(u));
          return (
            <g key={i} opacity={s.get(g.flatOn)}>
              <circle cx={b[0]} cy={b[1]} r={11} fill="none" stroke={C.ring} strokeWidth={2.5} opacity={0.9} />
              <path d={arc.d} fill="none" stroke={C.p0} strokeWidth={2} strokeDasharray="3 6" opacity={0.7} />
              <Dot x={arc.head[0]} y={arc.head[1]} color={C.p0} r={7} />
              <Dot x={a[0]} y={a[1]} color={C.p0} r={6} opacity={0.6} />
            </g>
          );
        })}
      {s.get(g.flatTick) > 0 && (
        <g opacity={s.get(g.flatTick)}>
          <Check x={TV.cx - 110} y={548} size={30} p={s.get(g.flatTick)} width={5} />
          <Label x={TV.cx - 84} y={560} size={28} color={C.right} anchor="start">
            one per address
          </Label>
        </g>
      )}

      {/* the curved world: two visitors per address */}
      {s.get(g.sLbl) > 0 && (
        <Label x={640} y={86} size={44} family={FONT.mono} weight={700} color={C.pPlus} opacity={s.get(g.sLbl)}>
          s = 1/x
        </Label>
      )}
      {s.get(g.quad) > 0 && (
        <g opacity={s.get(g.quad)}>
          <Label x={640} y={140} size={34} family={FONT.mono} color={C.white}>
            (v₂² − 16v₁)·x² = 4
          </Label>
          <Label x={640} y={182} size={28} color={C.pPlus}>
            two roots: x and −x
          </Label>
        </g>
      )}
      {s.get(g.pairOn) > 0 &&
        PAIRS.map((pair, i) => {
          const b = Tp(PAIR_TARGETS[i][0], PAIR_TARGETS[i][1]);
          return (
            <g key={i} opacity={s.get(g.pairOn)}>
              <circle cx={b[0]} cy={b[1]} r={12} fill="none" stroke={C.ring} strokeWidth={2.5} />
              {pair.map((q, k) => {
                const a = S(q);
                const u = clamp01(s.get(g.pairFly) * 1.6 - i * 0.25 - k * 0.08);
                const arc = arcPath(a, b, 120 + k * 30, smooth(u));
                const col = k === 0 ? C.pPlus : C.pMinus;
                return (
                  <g key={k}>
                    <path d={arc.d} fill="none" stroke={col} strokeWidth={2} strokeDasharray="3 6" opacity={0.75} />
                    <Dot x={arc.head[0] + (u >= 1 ? (k ? 5 : -5) : 0)} y={arc.head[1]} color={col} r={6.5} />
                  </g>
                );
              })}
            </g>
          );
        })}
      {noSol > 0 && (
        <g>
          <path d={pathOf(noSolPts)} fill="none" stroke={C.wall} strokeWidth={3} strokeLinecap="round" />
          <Label x={TV.cx + 70} y={482} size={24} color={C.wall} anchor="middle">
            no solution here
          </Label>
        </g>
      )}

      {/* the collision of chapter 3: three visitors on one address */}
      {s.get(g.ring) > 0 && <circle cx={ringXY[0]} cy={ringXY[1]} r={58} fill="url(#jacobian-conjecture-4-amber)" opacity={s.get(g.ring)} />}
      <Ring x={ringXY[0]} y={ringXY[1]} r={18} opacity={s.get(g.ring)} pulse={(t * 0.7) % 1} />
      <Label x={ringXY[0]} y={ringXY[1] + 58} size={28} family={FONT.mono} weight={600} color={C.ring} opacity={s.get(g.ringLbl)}>
        target (−1/4, 0, 0)
      </Label>
      {[0, 1, 2].map((i) => {
        const u = i === 0 ? s.get(g.v0) : clamp01(s.get(g.vpm) * 1.3 - (i - 1) * 0.3);
        if (u <= 0) return null;
        const a = S(PTS[i]);
        const arc = arcPath(a, ringXY, 140 + i * 26, smooth(u));
        const off = u >= 1 ? [-10, 0, 10][i] : 0;
        return (
          <g key={i}>
            <path d={arc.d} fill="none" stroke={VISITOR[i]} strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />
            <Dot x={a[0]} y={a[1]} color={VISITOR[i]} r={10} />
            <Dot x={arc.head[0] + off} y={arc.head[1]} color={VISITOR[i]} r={8} />
          </g>
        );
      })}
      {s.get(g.xl1) > 0 && (
        <Label x={S(PTS[1])[0] + 26} y={S(PTS[1])[1] + 10} size={30} family={FONT.mono} weight={700} color={C.pPlus} anchor="start" opacity={s.get(g.xl1)}>
          x = 1
        </Label>
      )}
      {s.get(g.xl2) > 0 && (
        <Label x={S(PTS[2])[0] - 26} y={S(PTS[2])[1] + 10} size={30} family={FONT.mono} weight={700} color={C.pMinus} anchor="end" opacity={s.get(g.xl2)}>
          x = −1
        </Label>
      )}
      {s.get(g.collide) > 0 && (
        <Label x={640} y={90} size={34} weight={600} color={C.white} opacity={s.get(g.collide)}>
          the same three as last chapter
        </Label>
      )}

      {/* ---------------- the complex plane of x, and the three dancers */}
      {cplane > 0 && (
        <g opacity={cplane}>
          {[0.5, 1, 1.5].map((r) => (
            <circle key={r} cx={CP.x} cy={CP.y} r={r * CP.unit * (0.6 + 0.4 * smooth(cplane))} fill="none" stroke={C.grid} strokeOpacity={r === 1 ? 0.45 : 0.25} strokeWidth={1.4} />
          ))}
          <line x1={CP.x - 270} y1={CP.y} x2={CP.x + 270} y2={CP.y} stroke={C.grid} strokeOpacity={0.5} strokeWidth={1.6} />
          <line x1={CP.x} y1={CP.y - 220} x2={CP.x} y2={CP.y + 200} stroke={C.grid} strokeOpacity={0.5} strokeWidth={1.6} />
          <Label x={CP.x - 260} y={CP.y - 196} size={28} color={C.glass} anchor="start">
            complex plane of x
          </Label>
        </g>
      )}
      {s.get(g.cubic) > 0 && (
        <g opacity={s.get(g.cubic)}>
          <text x={640} y={74} fontFamily={FONT.mono} fontSize={36} textAnchor="middle" fill={C.white}>
            <tspan fill={C.wall} fontWeight={700}>
              c₃
            </tspan>
            <tspan>·</tspan>
            <tspan fontWeight={800}>x</tspan>
            <tspan>³ + </tspan>
            <tspan fill={C.glass}>(4 − 3v₂v₃)</tspan>
            <tspan fontWeight={800}>x</tspan>
            <tspan fill={C.glass}> − 2v₃</tspan>
            <tspan> = 0</tspan>
          </text>
          <Label x={1040} y={500} size={26} color={C.wall} opacity={s.get(g.unknown)}>
            c₃ = the x³ coefficient
          </Label>
          <Label x={1040} y={540} size={26} color={C.white} opacity={s.get(g.unknown)}>
            x is the only unknown
          </Label>
        </g>
      )}
      {mini > 0 && (
        <g opacity={mini}>
          <polygon points={`${MINI.x - 150},${MINI.y + 80} ${MINI.x + 110},${MINI.y + 80} ${MINI.x + 150},${MINI.y - 80} ${MINI.x - 110},${MINI.y - 80}`} fill={C.ring} fillOpacity={0.08} stroke={C.ring} strokeOpacity={0.6} strokeWidth={2} />
          {dance > 0 && (
            <path
              d={pathOf(
                Array.from({ length: Math.max(2, Math.ceil(dance * 60)) }, (_, k) => {
                  const m = markerAt((k / 60) * Math.min(1, dance / Math.max(dance, 1e-6)) * 1);
                  return [MINI.x + m[0] * 110, MINI.y - m[1] * 110] as [number, number];
                }),
              )}
              fill="none"
              stroke={C.ring}
              strokeOpacity={0.5}
              strokeWidth={2}
            />
          )}
          <circle cx={miniXY[0]} cy={miniXY[1]} r={9} fill={C.ring} />
          <circle cx={miniXY[0]} cy={miniXY[1]} r={16} fill="none" stroke={C.ring} strokeWidth={2} />
          <Label x={MINI.x} y={MINI.y - 102} size={28} color={C.ring}>
            target
          </Label>
          <Label x={MINI.x} y={MINI.y + 120} size={22} color={C.muted}>
            an example path
          </Label>
        </g>
      )}
      {s.get(g.dancers) > 0 && drop < 0.01 && (
        <g>
          {dance > 0 &&
            [0, 1, 2].map((i) => {
              const tr: [number, number][] = [];
              for (let k = 0; k <= 16; k++) {
                const r = rootsAt(DANCE, Math.max(0, dance - 0.06 + (0.06 * k) / 16))[i];
                tr.push([CP.x + r[0] * CP.unit, CP.y - r[1] * CP.unit]);
              }
              return <path key={i} d={pathOf(tr)} fill="none" stroke={VISITOR[i]} strokeOpacity={0.5} strokeWidth={4} strokeLinecap="round" />;
            })}
          {rootXY.map(([x, y], i) => (
            <g key={i}>
              {s.get(g.halos) > 0 && <circle cx={x} cy={y} r={34} fill="none" stroke={VISITOR[i]} strokeOpacity={0.7 * s.get(g.halos)} strokeWidth={2.5} />}
              <Dot x={x} y={y} color={VISITOR[i]} r={13 * (0.5 + 0.5 * smooth(s.get(g.dancers)))} opacity={s.get(g.dancers)} />
            </g>
          ))}
          <Label x={CP.x + 150} y={CP.y + 236} size={28} color={TEXT} opacity={s.get(g.dancers) * (1 - s.get(g.halos))}>
            3 roots of the cubic
          </Label>
          <Label x={CP.x + 150} y={CP.y + 236} size={28} color={TEXT} opacity={s.get(g.halos)}>
            never merging: no folds
          </Label>
        </g>
      )}

      {/* ---------------- the stack of three sheets over the target plane */}
      {stack > 0 && (
        <g opacity={stack}>
          <Sheet corners={sheetCorners(PLANE_Z)} color={C.ring} fillOpacity={0.12} lines={8} />
          {/* the swarm: almost every target */}
          {swarm > 0 &&
            SWARM.map(([x, y], i) => {
              const p = clamp01(swarm * 1.5 - (i / SWARM.length) * 0.5);
              const [px, py] = P(KV, [x, y, PLANE_Z]);
              return <circle key={i} cx={px} cy={py} r={3.2} fill={C.ring} opacity={p * 0.85} />;
            })}
          {/* the wall: its trace on the plane and a curtain rising through the sheets */}
          {wall > 0 && (
            <g>
              <path
                d={`${pathOf(wallPts(PLANE_Z, wall))} L ${wallPts(0.95, wall).reverse().map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' L ')} Z`}
                fill="url(#jacobian-conjecture-4-wall)"
              />
              <path d={pathOf(wallPts(PLANE_Z, wall))} fill="none" stroke={C.wall} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
          {SHEET_Z.map((z, i) => {
            const rise = clamp01(stack * 1.6 - i * 0.2);
            const zz = lerp(PLANE_Z, z, smooth(rise));
            return <Sheet key={i} corners={sheetCorners(zz)} color={C.grid} fillOpacity={0.1 + 0.03 * i} lines={8} edge={0.8} />;
          })}
          {/* the dancers drop onto the sheets, one on each, above the marker */}
          {drop > 0 &&
            [0, 1, 2].map((i) => {
              const d = smooth(clamp01(drop));
              const onSheet = P(KV, [markerPos[0], markerPos[1], SHEET_Z[2 - i]]);
              const from = rootXY[i];
              const x = lerp(from[0], onSheet[0], d);
              const y = lerp(from[1], onSheet[1], d);
              const fade = 1 - clamp01(drop - 1);
              return <Dot key={i} x={x} y={y} color={VISITOR[i]} r={10} opacity={fade} />;
            })}
          {drop > 0 && drop < 2 && (
            <g opacity={1 - clamp01(drop - 1)}>
              <line x1={P(KV, [markerPos[0], markerPos[1], PLANE_Z])[0]} y1={P(KV, [markerPos[0], markerPos[1], PLANE_Z])[1]} x2={P(KV, [markerPos[0], markerPos[1], SHEET_Z[2]])[0]} y2={P(KV, [markerPos[0], markerPos[1], SHEET_Z[2]])[1]} stroke={C.ring} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="4 6" />
              <circle cx={P(KV, [markerPos[0], markerPos[1], PLANE_Z])[0]} cy={P(KV, [markerPos[0], markerPos[1], PLANE_Z])[1]} r={8} fill={C.ring} />
            </g>
          )}
          {/* points escaping at the wall */}
          {leak > 0 &&
            [0, 1, 2].flatMap((i) =>
              [0.25, 0.55, 0.85].map((u, k) => {
                const ph = (leak * 18 + k * 0.33 + i * 0.21) % 1;
                const [wx, wy] = wallXY(u);
                const a = P(KV, [wx, wy, SHEET_Z[i]]);
                const b = P(KV, [wx + 0.5, wy + 0.25, SHEET_Z[i] + 0.25]);
                const x = lerp(a[0], b[0], ph);
                const y = lerp(a[1], b[1], ph);
                return <circle key={`${i}${k}`} cx={x} cy={y} r={4.5} fill={C.wall} opacity={(1 - ph) * Math.min(1, leak * 30)} />;
              }),
            )}
          {swarm > 0 &&
            (() => {
              const a = P(KV, [wallXY(0.12)[0], wallXY(0.12)[1], PLANE_Z]);
              const c = P(KV, [wallXY(0.4)[0], wallXY(0.4)[1], PLANE_Z]);
              return (
                <g opacity={seg(swarm, 0.4, 1)}>
                  <circle cx={c[0]} cy={c[1]} r={8} fill="#0b111c" stroke={C.wall} strokeWidth={3} />
                  <Label x={a[0] + 40} y={a[1] + 30} size={24} color={C.wall} anchor="start">
                    on the wall: 1
                  </Label>
                  <Label x={c[0] - 22} y={c[1] + 8} size={24} color={C.wall} anchor="end">
                    on one curve C: 0
                  </Label>
                </g>
              );
            })()}
          <Label x={KV0.cx - 390} y={200} size={32} weight={600} color={C.white} anchor="middle" opacity={seg(stack, 0.5, 1)}>
            3-to-1 covering
          </Label>
          <Label x={P(KV, [wallXY(1)[0], 1, PLANE_Z])[0] + 30} y={P(KV, [wallXY(1)[0], 1, PLANE_Z])[1] + 40} size={28} color={C.wall} anchor="start" opacity={wall}>
            except on one surface
          </Label>
        </g>
      )}

      {/* ---------------- counts */}
      {swarm > 0 && (
        <g opacity={swarm}>
          <Label x={150} y={300} size={120} weight={700} family={FONT.mono} color={C.ring}>
            3
          </Label>
          <Label x={150} y={350} size={26} color={C.ring}>
            most targets:
          </Label>
          <Label x={150} y={382} size={26} color={C.ring}>
            3 preimages
          </Label>

        </g>
      )}
      {s.get(g.one) > 0 && (
        <g opacity={s.get(g.one) * (1 - s.get(g.times3))}>
          <Label x={1110} y={420} size={96} weight={700} family={FONT.mono} color={C.white} opacity={0.9}>
            1
          </Label>
          <Label x={1110} y={462} size={24} color={C.muted}>
            invertible would be: 1
          </Label>
        </g>
      )}
      {s.get(g.times3) > 0 && (
        <g opacity={s.get(g.times3)}>
          <Label x={1110} y={430} size={120} weight={800} family={FONT.mono} color={C.ring}>
            ×3
          </Label>
          <Label x={1110} y={472} size={24} color={C.muted}>
            invertible would be: 1
          </Label>
        </g>
      )}

      {/* ---------------- simply connected; impossible?; the loophole */}
      {loop > 0 && (
        <g>
          {(() => {
            const r = 0.42 * (1 - smooth(clamp01((loop - 0.35) / 0.65)));
            const ptsL: [number, number][] = [];
            for (let k = 0; k <= 40 * clamp01(loop * 3); k++) {
              const a = (k / 40) * T2;
              ptsL.push(P(KV, [-0.45 + r * Math.cos(a), 0.1 + r * Math.sin(a), PLANE_Z]));
            }
            const c = P(KV, [-0.45, 0.1, PLANE_Z]);
            return (
              <>
                <path d={pathOf(ptsL)} fill="none" stroke={C.white} strokeWidth={3.5} />
                <circle cx={c[0]} cy={c[1]} r={5} fill={C.white} opacity={seg(loop, 0.8, 1)} />
              </>
            );
          })()}
          <Label x={150} y={470} size={26} color={C.white} opacity={clamp01(loop * 3)}>
            simply connected:
          </Label>
          <Label x={150} y={502} size={26} color={C.white} opacity={clamp01(loop * 3)}>
            every loop shrinks
          </Label>
        </g>
      )}
      {s.get(g.mark) > 0 && (
        <g opacity={s.get(g.mark)}>
          <Strike x1={KV0.cx - 420} y1={170} x2={KV0.cx - 360} y2={230} p={s.get(g.mark)} />
          <Strike x1={KV0.cx - 420} y1={230} x2={KV0.cx - 360} y2={170} p={s.get(g.mark)} />
          <Label x={KV0.cx - 390} y={276} size={30} color={C.wall}>
            3 sheets: impossible?
          </Label>
        </g>
      )}
      {gap > 0 && (
        <g opacity={gap}>
          {(() => {
            const [gx, gy] = P(KV, [wallXY(1)[0], 1, SHEET_Z[1]]);
            return (
              <>
                <circle cx={gx} cy={gy} r={60 + 8 * Math.sin(t * 3)} fill="url(#jacobian-conjecture-4-amber)" />
                <circle cx={gx} cy={gy} r={9} fill={C.ring} />
                <Label x={gx + 28} y={gy - 18} size={28} weight={600} color={C.ring} anchor="start">
                  the loophole
                </Label>
              </>
            );
          })()}
        </g>
      )}

      {/* the third coordinate, factored */}
      {s.get(g.f3) > 0 && (
        <g opacity={s.get(g.f3)}>
          <Label x={640} y={76} size={44} family={FONT.mono} color={C.white}>
            2x − 3x²y − x³z
          </Label>
          {s.get(g.factor) > 0 && (
            <text x={640} y={130} fontFamily={FONT.mono} fontSize={40} textAnchor="middle" opacity={s.get(g.factor)}>
              <tspan fill={C.white}>= </tspan>
              <tspan fill={C.p0} fontWeight={800}>
                x
              </tspan>
              <tspan fill={C.white}> · </tspan>
              <tspan fill={C.pPlus} fontWeight={700}>
                (2 − 3xy − x²z)
              </tspan>
            </text>
          )}
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
