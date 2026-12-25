// The Math, chapter 2: one big plane pushed by A = [[3, 1], [0, 2]]; î and ĵ land on its columns, most arrows are
// knocked off their lines, two glowing directions only stretch (×3, ×2), the unit square grows to 6 = 3 × 2, and on a
// grid drawn along those directions A becomes two plain stretches.
import { interpolateRgb } from 'd3';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  BigNumber,
  DIM,
  GREEN,
  GREEN_HI,
  INK,
  Label,
  NIGHT,
  PLANE,
  Pool,
  ROSE,
  SERIF,
  SKY,
  SKY_HI,
  VIOLET,
  Vector,
  clamp,
  lerp,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-math-2';

// ───────────────────────── the plane ─────────────────────────

const O: Pt = [560, 320];
const U = 80;
const toS = (x: number, y: number): Pt => [O[0] + U * x, O[1] - U * y];
/** M(u) = (1 − u)·I + u·A, A = [[3, 1], [0, 2]] */
const M = (u: number, x: number, y: number): Pt => [(1 + 2 * u) * x + u * y, (1 + u) * y];
/** A pushed by u, then seen with the eigen-grid squared up by sh: (x, y) → (x + sh·y, y) sends (1, −1) straight down. */
const MS = (u: number, x: number, y: number, sh = 0): Pt => {
  const p = M(u, x, y);
  return toS(p[0] + sh * p[1], p[1]);
};
const K = 14; // grid lines −K..K in each family
const DOTS: Pt[] = [];
for (let x = -8; x <= 9; x++) for (let y = -4; y <= 4; y++) DOTS.push([x, y]);

// the dots followed on the rewind
const TRACKED: Pt[] = [
  [1, 1],
  [-2, 1],
  [-1, -1],
  [2, -1],
  [0, 1.5],
];

// the scattered vectors: only (1, 0) and (1, −1) are on lines A keeps
const VECS: Pt[] = [
  [1, 0],
  [1, 1],
  [0, 1.2],
  [-0.6, 1.2],
  [-1.2, 0.5],
  [-1, -0.7],
  [1, -1],
  [0.3, -1],
];
const EIG_A = 0;
const EIG_B = 6;

// the matrix, top right
const MX = 1085;
const MY = 128;
const COL = [MX - 30, MX + 50];
const ROW = [MY - 30, MY + 30];

const toAmber = interpolateRgb('#f1f5f9', AMBER);
const toGreen = interpolateRgb('#f1f5f9', GREEN);
const toRose = interpolateRgb('#f1f5f9', ROSE);
const planeToAmber = interpolateRgb(PLANE, AMBER);
const planeToGreen = interpolateRgb(PLANE, GREEN);

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const fade = (name: string, on: number, off: number | null, dIn = 0.45, dOut = 0.4) => {
    const ch = tl.channel(name, 0);
    tl.tween(ch, 1, { at: on, dur: dIn, ease: ease.enter });
    if (off != null) tl.tween(ch, 0, { at: off, dur: dOut, ease: ease.move });
    return ch;
  };
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // how far the plane has been pushed by A
  const m = tl.channel('m', 0);
  tl.tween(m, 1, { at: voice.on(0, 'picks'), dur: 2.6, ease: ease.move });
  tl.tween(m, 0, { at: voice.end(0) + 0.1, dur: 0.85, ease: ease.move });
  tl.tween(m, 1, { at: voice.on(2, 'Apply'), dur: 2.6, ease: ease.move });
  tl.tween(m, 0, { at: voice.on(3, 'Rewind'), dur: 2.9, ease: ease.move });
  tl.tween(m, 1, { at: voice.on(5, 'Apply'), dur: 2.3, ease: ease.move });
  // back to the flat plane while the knocked-off vectors leave, so the two survivors start line 7 from rest
  tl.tween(m, 0, { at: voice.on(6, 'two'), dur: 1.2, ease: ease.move });
  tl.tween(m, 1, { at: voice.on(7, 'Apply'), dur: 4.5, ease: ease.move });
  tl.tween(m, 0, { at: voice.at(9), dur: 1.1, ease: ease.move });
  tl.tween(m, 1, { at: voice.on(10, 'area'), dur: 1.9, ease: ease.move });
  tl.tween(m, 0, { at: voice.at(11), dur: 1.0, ease: ease.move });
  tl.tween(m, 1, { at: voice.on(12, 'Apply'), dur: 2.0, ease: ease.move });

  const plane = fade('plane', 0, null, 0.4);
  const matrix = fade('matrix', voice.on(0, 'matrix') - 0.1, null, 0.5);
  const machine = fade('machine', voice.on(0, 'machine'), voice.end(0) + 0.1);
  const ripple = tl.channel('ripple', 0);
  tl.tween(ripple, 16, { at: voice.on(1, 'hangs'), dur: 2.4, ease: ease.linear });
  const basisIn = fade('basisIn', voice.on(1, 'two arrows'), voice.on(3, 'Rewind') - 0.2, 0.55, 0.4);
  const iLbl = fade('iLbl', voice.on(1, 'î'), voice.end(2) + 0.15);
  const jLbl = fade('jLbl', voice.on(1, 'ĵ'), voice.end(2) + 0.15);
  const landed = fade('landed', voice.on(2, 'land'), null, 0.3);
  const moving = fade('moving', voice.on(2, 'Apply'), null, 0.3);
  const cols = fade('cols', voice.on(2, 'columns'), voice.end(2) + 0.15, 0.4, 0.4);
  const trails = fade('trails', voice.on(3, 'Rewind'), voice.end(3) + 0.2, 0.3, 0.45);
  const back = fade('back', voice.on(3, 'remembers'), voice.end(3) + 0.2);
  // the scattered vectors
  const scatter = tl.channel('scatter', 0);
  tl.tween(scatter, 1, { at: voice.on(4, 'scatter'), dur: 1.3, ease: ease.linear });
  const pinned = tl.channel('pinned', 0);
  tl.tween(pinned, 1, { at: voice.on(4, 'pinned'), dur: 1.2, ease: ease.draw });
  const ownLbl = fade('ownLbl', voice.on(4, 'own line'), voice.end(4) + 0.15);
  const offC = fade('offC', voice.on(5, 'pushed'), null, 0.5);
  const offLbl = fade('offLbl', voice.on(5, 'pushed'), voice.end(5) + 0.15);
  const others = tl.channel('others', 1);
  tl.tween(others, 0, { at: voice.on(6, 'two'), dur: 0.6, ease: ease.move });
  const survive = fade('survive', voice.on(6, 'survive'), voice.end(6) + 0.1);
  const amberC = fade('amberC', voice.on(6, 'x-axis') - 0.1, null, 0.5);
  const greenC = fade('greenC', voice.on(6, '[1') - 0.1, null, 0.5);
  const amberLine = tl.channel('amberLine', 0);
  tl.tween(amberLine, 1, { at: voice.on(6, 'x-axis') - 0.1, dur: 1.1, ease: ease.draw });
  const greenLine = tl.channel('greenLine', 0);
  tl.tween(greenLine, 1, { at: voice.on(6, '[1') - 0.1, dur: 1.1, ease: ease.draw });
  const dirA = fade('dirA', voice.on(6, 'x-axis'), voice.end(7) + 0.15);
  const dirB = fade('dirB', voice.on(6, '[1'), voice.end(7) + 0.15);
  const rings = fade('rings', voice.on(7, 'Apply'), voice.end(8) + 0.2);
  const x3 = fade('x3', voice.on(7, 'three'), voice.end(8) + 0.2);
  const x2 = fade('x2', voice.on(7, 'two'), voice.end(8) + 0.2);
  const eigval = fade('eigval', voice.on(7, 'eigenvalues') - 0.05, voice.end(8) + 0.2);
  const eigvec = fade('eigvec', voice.on(8, 'eigenvectors'), voice.end(8) + 0.2);
  const vecsOut = tl.channel('vecsOut', 0);
  tl.tween(vecsOut, 1, { at: voice.end(8) + 0.2, dur: 0.5, ease: ease.move });
  // the unit square and its area
  const square = fade('square', voice.on(9, 'shade'), voice.at(11) + 0.1, 0.6, 0.5);
  const sqLbl = fade('sqLbl', voice.on(9, 'shade'), voice.on(10, 'area') + 0.6, 0.6, 0.4);
  const area = fade('area', voice.on(9, 'area') - 0.05, voice.end(11) + 0.2, 0.45, 0.5);
  const detName = fade('detName', voice.on(10, 'determinant'), voice.end(11) + 0.2, 0.45, 0.5);
  const areaM = tl.channel('areaM', 0);
  tl.tween(areaM, 1, { at: voice.on(10, 'area'), dur: 1.9, ease: ease.move });
  const three = tl.channel('three', 0);
  tl.tween(three, 1, { at: voice.on(10, 'three'), dur: 0.8, ease: ease.move });
  const two = tl.channel('two', 0);
  tl.tween(two, 1, { at: voice.on(10, 'two'), dur: 0.8, ease: ease.move });
  const prodOut = tl.channel('prodOut', 0);
  tl.tween(prodOut, 1, { at: voice.end(11) + 0.2, dur: 0.5, ease: ease.move });
  const eigName = fade('eigName', voice.on(10, 'eigenvalues'), voice.end(11) + 0.2, 0.45, 0.5);
  // the new grid
  const basis = tl.channel('basis', 0);
  tl.tween(basis, 1, { at: voice.on(11, 'itself'), dur: 1.9, ease: ease.move });
  const cell = fade('cell', voice.on(11, 'eigenvectors') - 0.1, null, 0.7);
  const newLbl = fade('newLbl', voice.on(11, 'coordinate'), voice.end(11) + 0.2);
  const shearLbl = fade('shearLbl', voice.on(12, 'nothing'), voice.on(12, 'diagonal') - 0.3);
  // on "this grid": square the eigen-grid up, so the stretched cell is seen as a plain 3 × 2 rectangle
  const sh = tl.channel('sh', 0);
  tl.tween(sh, 1, { at: voice.on(12, 'On this grid'), dur: 1.6, ease: ease.move });
  const enough = fade('enough', voice.on(12, 'eigenvectors') - 0.1, null, 0.5);
  // "on this grid" names the squared-up grid; A's old entries dim while they wait to be rewritten
  const onGrid = fade('onGrid', voice.on(12, 'On this grid'), null, 0.5);
  const diag = fade('diag', voice.on(12, 'diagonal'), null, 1.0);
  const side3 = fade('side3', voice.on(12, 'three'), null, 0.4);
  const side2 = fade('side2', voice.on(12, 'two'), null, 0.4);

  return {
    tl, life, m, plane, matrix, machine, ripple, basisIn, iLbl, jLbl, landed, moving, cols, trails, back, scatter, pinned, ownLbl,
    offC, offLbl, others, survive, amberC, greenC, amberLine, greenLine, dirA, dirB, rings, x3, x2, eigval, eigvec, vecsOut,
    square, sqLbl, area, areaM, detName, three, two, prodOut, eigName, basis, cell, newLbl, shearLbl, sh, enough, onGrid, diag, side3, side2,
  };
}
const scene = buildScene();

// ───────────────────────── render ─────────────────────────

const f1 = (v: number) => v.toFixed(1);
const ptsD = (pts: Pt[]) => 'M' + pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join('L');

/** A glowing line through the origin along direction d, drawn outward to fraction g, with light flowing out along it. */
function GlowLine({ d, color, hi, g, life, id, sh = 0 }: { d: Pt; color: string; hi: string; g: number; life: number; id: string; sh?: number }) {
  if (g <= 0) return null;
  const L = 11 * g;
  const n = Math.hypot(d[0], d[1]);
  const ux = d[0] / n;
  const uy = d[1] / n;
  const a = toS(-ux * L - sh * uy * L, -uy * L);
  const b = toS(ux * L + sh * uy * L, uy * L);
  const off = -((life * 60) % 46);
  return (
    <g>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={18} strokeOpacity={0.12} strokeLinecap="round" />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={4} strokeOpacity={0.9} strokeLinecap="round" />
      <line key={id} x1={O[0]} y1={O[1]} x2={b[0]} y2={b[1]} stroke={hi} strokeWidth={4} strokeDasharray="6 40" strokeDashoffset={off} strokeLinecap="round" strokeOpacity={0.9} />
      <line x1={O[0]} y1={O[1]} x2={a[0]} y2={a[1]} stroke={hi} strokeWidth={4} strokeDasharray="6 40" strokeDashoffset={off} strokeLinecap="round" strokeOpacity={0.9} />
    </g>
  );
}

function Entry({ x, y, v, color, opacity = 1 }: { x: number; y: number; v: string; color: string; opacity?: number }) {
  return (
    <Label x={x} y={y} size={46} weight={600} color={color} opacity={opacity} halo={false}>
      {v}
    </Label>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const u = s.get(scene.m);
  const planeO = s.get(scene.plane);
  const basis = s.get(scene.basis);
  const ripple = s.get(scene.ripple);
  const b2: Pt = [lerp(0, -1, basis), 1];
  const sh = s.get(scene.sh);

  // grid lines: family 1 parallel to b1 = (1, 0) through k·b2; family 2 parallel to b2 through k·(1, 0)
  const lines: { d: string; k: number; fam: 0 | 1 }[] = [];
  for (let k = -K; k <= K; k++) {
    const a1 = MS(u, -30 + k * b2[0], k * b2[1], sh);
    const c1 = MS(u, 30 + k * b2[0], k * b2[1], sh);
    lines.push({ d: `M${f1(a1[0])},${f1(a1[1])}L${f1(c1[0])},${f1(c1[1])}`, k, fam: 0 });
    const a2 = MS(u, k - 30 * b2[0], -30 * b2[1], sh);
    const c2 = MS(u, k + 30 * b2[0], 30 * b2[1], sh);
    lines.push({ d: `M${f1(a2[0])},${f1(a2[1])}L${f1(c2[0])},${f1(c2[1])}`, k, fam: 1 });
  }
  const famColor = (fam: 0 | 1) => (fam === 0 ? planeToAmber(basis) : planeToGreen(basis));

  // the scattered vectors
  const scatter = s.get(scene.scatter);
  const others = s.get(scene.others);
  const vecsOut = s.get(scene.vecsOut);
  const offC = s.get(scene.offC);
  const amberC = s.get(scene.amberC);
  const greenC = s.get(scene.greenC);
  const pinned = s.get(scene.pinned);

  const iTip = MS(u, 1, 0);
  const jTip = MS(u, 0, 1);
  const basisIn = s.get(scene.basisIn);
  const landed = s.get(scene.landed);
  const moving = s.get(scene.moving);

  const square = s.get(scene.square);
  const sq = [MS(u, 0, 0), MS(u, 1, 0), MS(u, 1, 1), MS(u, 0, 1)];
  const am = s.get(scene.areaM);
  const areaV = (1 + 2 * am) * (1 + am);
  const areaO = s.get(scene.area);
  const prodO = 1 - s.get(scene.prodOut);
  const three = s.get(scene.three);
  const two = s.get(scene.two);
  const diag = s.get(scene.diag);
  const matrixO = s.get(scene.matrix);
  const colsO = s.get(scene.cols);
  const wait = 1 - 0.55 * s.get(scene.onGrid) * (1 - diag);

  const aTip = MS(u, 1, 0);
  const gTip = MS(u, 1, -1);

  return (
    <g>
      <defs>
        <clipPath id={`${ID}-stage`}>
          <rect x={0} y={0} width={1280} height={720} />
        </clipPath>
        <linearGradient id={`${ID}-cell`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={AMBER} stopOpacity={0.32} />
          <stop offset="100%" stopColor={GREEN} stopOpacity={0.32} />
        </linearGradient>
        <radialGradient id={`${ID}-shade`}>
          <stop offset="0%" stopColor={NIGHT} stopOpacity={0.88} />
          <stop offset="70%" stopColor={NIGHT} stopOpacity={0.7} />
          <stop offset="100%" stopColor={NIGHT} stopOpacity={0} />
        </radialGradient>
      </defs>
      <Pool x={O[0] + Math.sin(life * 0.25) * 60} y={O[1] - 20} r={520} color={SKY} id={`${ID}-pool`} opacity={planeO} />

      {/* the plane */}
      <g clipPath={`url(#${ID}-stage)`} opacity={planeO}>
        {lines.map((l, i) => {
          const axis = l.k === 0;
          const boost = Math.exp(-((Math.abs(l.k) - ripple) ** 2) / 1.2) * (ripple > 0 && ripple < 16 ? 1 : 0);
          const col = axis ? (basis > 0 ? famColor(l.fam) : '#cbd5e1') : famColor(l.fam);
          return (
            <path
              key={i}
              d={l.d}
              stroke={boost > 0.05 ? interpolateRgb(col, SKY_HI)(boost) : col}
              strokeOpacity={axis ? 0.85 : lerp(0.26, 0.8, boost) + 0.06 * basis}
              strokeWidth={axis ? 2.6 : lerp(1.3, 2.6, boost)}
              fill="none"
            />
          );
        })}
        {DOTS.map((p, i) => {
          const q = MS(u, p[0], p[1]);
          if (q[0] < -10 || q[0] > 1290 || q[1] < -10 || q[1] > 730) return null;
          return <circle key={i} cx={q[0]} cy={q[1]} r={2.6} fill={SKY_HI} opacity={0.5 * (1 - basis)} />;
        })}
      </g>

      {/* the stretch directions */}
      <GlowLine d={[1, 0]} color={AMBER} hi={AMBER_HI} g={s.get(scene.amberLine)} life={life} id="a" sh={sh} />
      <GlowLine d={[1, -1]} color={GREEN} hi={GREEN_HI} g={s.get(scene.greenLine)} life={life} id="g" sh={sh} />

      {/* the unit square, and what A makes of it */}
      {square > 0 && (
        <g opacity={square}>
          <path d={ptsD(sq) + 'Z'} fill={SKY} fillOpacity={0.32} stroke={SKY_HI} strokeWidth={3.5} strokeLinejoin="round" />
        </g>
      )}

      {/* one cell of the new grid, with its two edges */}
      {s.get(scene.cell) > 0 && (() => {
        const o = s.get(scene.cell);
        const c0 = MS(u, 0, 0, sh);
        const c1 = MS(u, 1, 0, sh);
        const c2 = MS(u, 2, -1, sh);
        const c3 = MS(u, 1, -1, sh);
        return (
          <g opacity={o}>
            <path d={ptsD([c0, c1, c2, c3]) + 'Z'} fill={`url(#${ID}-cell)`} stroke="none" />
            <Vector x1={c0[0]} y1={c0[1]} x2={c1[0]} y2={c1[1]} color={AMBER} width={6} />
            <Vector x1={c0[0]} y1={c0[1]} x2={c3[0]} y2={c3[1]} color={GREEN} width={6} />
            <line x1={c1[0]} y1={c1[1]} x2={c2[0]} y2={c2[1]} stroke={GREEN_HI} strokeWidth={2} strokeOpacity={0.6} />
            <line x1={c3[0]} y1={c3[1]} x2={c2[0]} y2={c2[1]} stroke={AMBER_HI} strokeWidth={2} strokeOpacity={0.6} />
            <Label x={(c0[0] + c1[0]) / 2} y={c0[1] - 34} size={48} weight={700} color={AMBER_HI} opacity={s.get(scene.side3)}>
              3
            </Label>
            <Label x={c0[0] - 22} y={(c0[1] + c3[1]) / 2} size={48} weight={700} color={GREEN_HI} anchor="end" opacity={s.get(scene.side2)}>
              2
            </Label>
          </g>
        );
      })()}

      {/* î and ĵ */}
      {basisIn > 0 && (
        <g>
          <Vector x1={O[0]} y1={O[1]} x2={lerp(O[0], iTip[0], basisIn)} y2={lerp(O[1], iTip[1], basisIn)} color={SKY} width={6} opacity={basisIn} />
          <Vector x1={O[0]} y1={O[1]} x2={lerp(O[0], jTip[0], basisIn)} y2={lerp(O[1], jTip[1], basisIn)} color={VIOLET} width={6} opacity={basisIn} />
          <Label x={iTip[0] + 8} y={iTip[1] + 38} size={30} color={SKY_HI} opacity={s.get(scene.iLbl) * (1 - moving)}>
            î = (1, 0)
          </Label>
          <Label x={iTip[0] + 8} y={iTip[1] + 38} size={30} color={SKY_HI} opacity={s.get(scene.iLbl) * moving * (1 - landed)}>
            î
          </Label>
          <Label x={iTip[0] + 8} y={iTip[1] + 38} size={30} color={SKY_HI} opacity={s.get(scene.iLbl) * landed}>
            î → (3, 0)
          </Label>
          <Label x={jTip[0] - 18} y={jTip[1] - 26} size={30} color={VIOLET} anchor="end" opacity={s.get(scene.jLbl) * (1 - moving)}>
            ĵ = (0, 1)
          </Label>
          <Label x={jTip[0] - 18} y={jTip[1] - 26} size={30} color={VIOLET} anchor="end" opacity={s.get(scene.jLbl) * moving * (1 - landed)}>
            ĵ
          </Label>
          <Label x={jTip[0] - 18} y={jTip[1] - 26} size={30} color={VIOLET} anchor="end" opacity={s.get(scene.jLbl) * landed}>
            ĵ → (1, 2)
          </Label>
        </g>
      )}

      {/* the dots followed home on the rewind */}
      {s.get(scene.trails) > 0 &&
        TRACKED.map((p, i) => {
          const from = MS(1, p[0], p[1]);
          const at = MS(u, p[0], p[1]);
          const o = s.get(scene.trails);
          return (
            <g key={i} opacity={o}>
              <line x1={from[0]} y1={from[1]} x2={at[0]} y2={at[1]} stroke={SKY} strokeWidth={5} strokeOpacity={0.45} strokeLinecap="round" />
              <circle cx={from[0]} cy={from[1]} r={5} fill="none" stroke={SKY_HI} strokeWidth={2} strokeOpacity={0.7} />
              <circle cx={at[0]} cy={at[1]} r={8} fill={INK} />
            </g>
          );
        })}
      {(() => {
        const at = MS(u, 1, 1);
        return (
          <Label x={300 + 0 * at[0]} y={96} size={30} opacity={s.get(scene.back)}>
            every point goes home
          </Label>
        );
      })()}

      {/* the scattered vectors and their lines */}
      {scatter > 0 &&
        VECS.map((v, i) => {
          const eig = i === EIG_A || i === EIG_B;
          const grow = clamp(scatter * (VECS.length * 0.35 + 1) - i * 0.35);
          if (grow <= 0) return null;
          const o = (eig ? 1 : others) * (1 - vecsOut);
          if (o <= 0.002) return null;
          const tip = MS(u, v[0] * grow, v[1] * grow);
          const n = Math.hypot(v[0], v[1]);
          const L = 11 * pinned;
          const la = toS((-v[0] / n) * L, (-v[1] / n) * L);
          const lb = toS((v[0] / n) * L, (v[1] / n) * L);
          const color = i === EIG_A ? toAmber(amberC) : i === EIG_B ? toGreen(greenC) : toRose(offC);
          return (
            <g key={i} opacity={o}>
              {pinned > 0 && (!eig || (i === EIG_A ? s.get(scene.amberLine) : s.get(scene.greenLine)) < 1) && (
                <line x1={la[0]} y1={la[1]} x2={lb[0]} y2={lb[1]} stroke={INK} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="2 9" strokeLinecap="round" />
              )}
              <Vector x1={O[0]} y1={O[1]} x2={tip[0]} y2={tip[1]} color={color} width={5.5} head={19} />
            </g>
          );
        })}

      {/* the stretch, measured */}
      {s.get(scene.rings) > 0 && (
        <g opacity={s.get(scene.rings)}>
          <circle cx={toS(1, 0)[0]} cy={toS(1, 0)[1]} r={9} fill="none" stroke={AMBER_HI} strokeWidth={3} />
          <circle cx={toS(1, -1)[0]} cy={toS(1, -1)[1]} r={9} fill="none" stroke={GREEN_HI} strokeWidth={3} />
        </g>
      )}
      <Label x={aTip[0] + 6} y={aTip[1] - 44} size={52} weight={700} color={AMBER_HI} opacity={s.get(scene.x3) * (1 - vecsOut)}>
        ×3
      </Label>
      <Label x={gTip[0] + 44} y={gTip[1] - 6} size={52} weight={700} color={GREEN_HI} anchor="start" opacity={s.get(scene.x2) * (1 - vecsOut)}>
        ×2
      </Label>
      <Label x={880} y={392} size={32} color={INK} anchor="start" opacity={s.get(scene.eigval) * (1 - vecsOut)}>
        eigenvalues
      </Label>
      <Label x={330} y={268} size={38} weight={700} opacity={s.get(scene.eigvec)}>
        eigenvectors
      </Label>
      <Label x={1150} y={290} size={32} color={AMBER_HI} opacity={s.get(scene.dirA)}>
        x-axis
      </Label>
      <Label x={355} y={140} size={32} color={GREEN_HI} anchor="end" opacity={s.get(scene.dirB)}>
        (1, −1)
      </Label>
      <Label x={950} y={420} size={40} weight={700} opacity={s.get(scene.survive)}>
        survive
      </Label>
      <Label x={300} y={100} size={30} opacity={s.get(scene.ownLbl)}>
        each has its own line
      </Label>
      {(() => {
        const t = MS(u, -0.6, 1.2);
        return (
          <Label x={t[0] - 24} y={t[1] - 6} size={30} color={ROSE} anchor="end" opacity={s.get(scene.offLbl)}>
            pushed off its line
          </Label>
        );
      })()}
      <Label x={600} y={210} size={28} color={SKY_HI} opacity={s.get(scene.sqLbl)}>
        unit square
      </Label>
      <Label x={300} y={90} size={30} opacity={s.get(scene.newLbl)}>
        new grid: along the eigenvectors
      </Label>
      <Label x={270} y={460} size={32} opacity={s.get(scene.shearLbl)}>
        nothing shears
      </Label>

      {/* the number: the area, the determinant, 3 × 2 */}
      {areaO > 0 && (
        <g opacity={areaO}>
          <ellipse cx={1050} cy={330} rx={230} ry={120} fill={`url(#${ID}-shade)`} />
          <BigNumber x={930} y={310} value={areaV > 5.995 ? '6' : areaV < 1.005 ? '1' : areaV.toFixed(1)} />
          <Label x={930} y={372} size={30} color={DIM} opacity={1 - s.get(scene.detName)}>
            area
          </Label>
          <Label x={930} y={372} size={30} color={INK} opacity={s.get(scene.detName)}>
            determinant
          </Label>
          {(three > 0 || two > 0) && (
            <g opacity={prodO}>
              <Label x={1010} y={312} size={60} weight={700} opacity={three}>
                =
              </Label>
              <Label x={lerp(toS(3, 0)[0], 1068, three)} y={lerp(toS(3, 0)[1], 312, three)} size={60} weight={700} color={AMBER_HI} opacity={three}>
                3
              </Label>
              <Label x={1118} y={312} size={60} weight={700} opacity={two}>
                ×
              </Label>
              <Label x={lerp(toS(2, -2)[0], 1168, two)} y={lerp(toS(2, -2)[1], 312, two)} size={60} weight={700} color={GREEN_HI} opacity={two}>
                2
              </Label>
              <Label x={1118} y={372} size={28} color={DIM} opacity={s.get(scene.eigName)}>
                eigenvalues
              </Label>
            </g>
          )}
        </g>
      )}

      {/* A */}
      {matrixO > 0 && (
        <g opacity={matrixO}>
          <rect x={MX - 168} y={MY - 78} width={318} height={156} rx={18} fill={NIGHT} fillOpacity={0.82} stroke={PLANE} strokeOpacity={0.25} />
          <Label x={MX - 136} y={MY + 2} size={50} font={SERIF} weight={600} halo={false} color={INK}>
            A
          </Label>
          <Label x={MX - 100} y={MY + 2} size={40} halo={false} color={DIM}>
            =
          </Label>
          <path d={`M${MX - 62},${MY - 60}h-10v120h10`} fill="none" stroke={INK} strokeWidth={3} />
          <path d={`M${MX + 82},${MY - 60}h10v120h-10`} fill="none" stroke={INK} strokeWidth={3} />
          {colsO > 0 && (
            <g opacity={colsO}>
              <rect x={COL[0] - 26} y={MY - 62} width={52} height={124} rx={12} fill={SKY} fillOpacity={0.15} stroke={SKY} strokeWidth={2.5} />
              <rect x={COL[1] - 26} y={MY - 62} width={52} height={124} rx={12} fill={VIOLET} fillOpacity={0.15} stroke={VIOLET} strokeWidth={2.5} />
            </g>
          )}
          <Entry x={COL[0]} y={ROW[0]} v="3" color={diag > 0 ? interpolateRgb(INK, AMBER_HI)(diag) : colsO > 0 ? interpolateRgb(INK, SKY_HI)(colsO) : INK} opacity={wait} />
          <Entry x={COL[0]} y={ROW[1]} v="0" color={colsO > 0 ? interpolateRgb(INK, SKY_HI)(colsO) : INK} opacity={wait * (1 - 0.6 * diag)} />
          <Entry x={COL[1]} y={ROW[0] - 24 * diag} v="1" color={colsO > 0 ? interpolateRgb(INK, VIOLET)(colsO) : INK} opacity={wait * (1 - diag)} />
          <Entry x={COL[1]} y={ROW[0] + 24 * (1 - diag)} v="0" color={INK} opacity={0.4 * diag} />
          <Entry x={COL[1]} y={ROW[1]} v="2" color={diag > 0 ? interpolateRgb(INK, GREEN_HI)(diag) : colsO > 0 ? interpolateRgb(INK, VIOLET)(colsO) : INK} opacity={wait} />
          <Label x={MX} y={MY + 112} size={30} opacity={s.get(scene.machine)}>
            a machine
          </Label>
          <Label x={MX} y={MY + 112} size={30} opacity={s.get(scene.onGrid)}>
            on this grid
          </Label>
          <Label x={MX} y={MY + 150} size={24} color={DIM} opacity={s.get(scene.enough)}>
            eigenvectors span the plane
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
