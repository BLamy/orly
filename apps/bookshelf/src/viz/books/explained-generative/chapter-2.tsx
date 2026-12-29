// Generative Models, chapter 2: a tilted cloud of 160 grey points and the orange line of a real linear autoencoder.
// One point is squeezed to a single number and rebuilt; every rebuild lands on the line; 160 red gaps hang from it;
// gradient descent swings the line onto the cloud's long axis, where the exact PCA line already lies; what is left
// is sideways scatter. Then a random code decodes to a point far from the data.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AE_CODES,
  AE_FINAL,
  AE_RUN,
  AE_STEPS,
  CLOUD,
  DIM,
  GREEN,
  GREY,
  GlowDefs,
  INK,
  LIT,
  ORANGE,
  PCA_DIR,
  RED,
  SOFT,
  TEAL,
  Txt,
  aeAt,
  aeRecon,
  blip,
  clamp01,
  fmt,
  glow,
  keyed,
  lerp,
  mono,
  rgba,
  stag,
  unit,
  win,
} from './cast';
import type { AeSnap, P } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-generative-2';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tCoords = voice.on(0, 'two coordinates');
const tSingle = voice.on(0, 'single number');
const tRebuild = voice.on(0, 'rebuild');

const tEncoder = voice.on(1, 'encoder');
const tBottleneck = voice.on(1, 'bottleneck');
const tDecoder = voice.on(1, 'decoder');
const tGap = voice.on(1, 'gap');
const end1 = voice.end(1);

const t2 = voice.at(2);
const tTwoW = voice.on(2, 'two weights');
const tTwoMore = voice.on(2, 'two more');
const tEverything = voice.on(2, 'everything');
const tLine = voice.on(2, 'line');
const tOrigin = voice.on(2, 'origin');

const t3 = voice.at(3);
const tAcross = voice.on(3, 'across');
const tSegment = voice.on(3, 'Every faint');
const tError = voice.on(3, 'reconstruction error');

const t4 = voice.at(4);
const tDescend = voice.on(4, 'descend');
const tSwing = voice.on(4, 'swing');
const tLossCurve = voice.on(4, 'loss curve');

const t5 = voice.at(5);
const tSettles = voice.on(5, 'settles');
const tLongAxis = voice.on(5, 'long axis');
const tPosition = voice.on(5, 'position');
const end5 = voice.end(5);

const t6 = voice.at(6);
const tDashed = voice.on(6, 'dashed');
const tPCA = voice.on(6, 'principal');
const tTrained = voice.on(6, 'trained decoder');
const tOnTop = voice.on(6, 'lies on top');

const t7 = voice.at(7);
const tNotZero = voice.on(7, 'not reach zero');
const tFloor = voice.on(7, 'noise floor');
const tSideways = voice.on(7, 'sideways');
const end7 = voice.end(7);

const t8 = voice.at(8);
const tCoordinate = voice.on(8, 'coordinate');
const tBend = voice.on(8, 'bend');
const tCurved = voice.on(8, 'curved');

const t9 = voice.at(9);
const tCompress = voice.on(9, 'Compress');
const tRebuilt = voice.on(9, 'rebuild');
const tPunish = voice.on(9, 'punish');
const tNoLabels = voice.on(9, 'no labels');

const t10 = voice.at(10);
const tCodes = voice.on(10, 'codes');
const tRandom = voice.on(10, 'random code');
const tDecode = voice.on(10, 'decode');
const tNowhere = voice.on(10, 'nowhere');

// ── geometry ───────────────────────────────────────────────────────────────
const OX = 470;
const OY = 300;
const K = 115;
const toP = (p: P): P => [OX + p[0] * K, OY - p[1] * K];
const START = AE_RUN[0];
const LITP = CLOUD[LIT];
const NRM: P = [-PCA_DIR[1], PCA_DIR[0]];

// the training clock: the swing is in the first dozen steps, the rest is the slow settle
const stepAt = (T: number) =>
  keyed(T, [
    [tSwing, 0],
    [tSwing + 4.2, 12],
    [tSwing + 6.8, 40],
    [tSettles + 1.4, AE_STEPS],
  ]);

// the cloud's spread along and across its long axis (for the ellipse)
const ALONG_SD = Math.sqrt(CLOUD.reduce((a, x) => a + (x[0] * PCA_DIR[0] + x[1] * PCA_DIR[1]) ** 2, 0) / CLOUD.length);
const SIDE_SD = Math.sqrt(CLOUD.reduce((a, x) => a + (x[0] * NRM[0] + x[1] * NRM[1]) ** 2, 0) / CLOUD.length);
const ANGLE = (-Math.atan2(PCA_DIR[1], PCA_DIR[0]) * 180) / Math.PI;

// loss chart
const LOSS0 = AE_RUN[0].loss;
const LOSSN = AE_FINAL.loss;
const LC = { x0: 890, x1: 1200, y0: 482, y1: 336 };
const lcX = (st: number) => lerp(LC.x0, LC.x1, st / AE_STEPS);
const lcY = (l: number) => lerp(LC.y0, LC.y1, l / LOSS0);

// a random code, far outside the range the 160 real codes used
const RANDOM_Z = 6;
const RULER = { x0: 905, x1: 1215, y: 330, z0: -3, z1: 7 };
const rzX = (z: number) => lerp(RULER.x0, RULER.x1, (z - RULER.z0) / (RULER.z1 - RULER.z0));

// ── the timeline ───────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** the part of the line origin + t·dir that stays inside the visible plane */
function clipT(dir: P, box: [number, number, number, number]): [number, number] {
  let lo = -1e9;
  let hi = 1e9;
  const [x0, y0, x1, y1] = box;
  const sx = dir[0] * K;
  const sy = -dir[1] * K;
  const lim = (o: number, s: number, a: number, b: number) => {
    if (Math.abs(s) < 1e-9) return;
    const ta = (a - o) / s;
    const tb = (b - o) / s;
    lo = Math.max(lo, Math.min(ta, tb));
    hi = Math.min(hi, Math.max(ta, tb));
  };
  lim(OX, sx, x0, x1);
  lim(OY, sy, y0, y1);
  return [lo, hi];
}

function Network({ T, cx, cy, sc, vals, snap }: { T: number; cx: number; cy: number; sc: number; vals: number; snap: AeSnap }) {
  const show = win(T, tSingle - 3.2, 0.6);
  if (show <= 0.01) return null;
  const n = (x: number, y: number): P => [cx + x * sc, cy + y * sc];
  const in1 = n(-140, -52);
  const in2 = n(-140, 52);
  const zc = n(0, 0);
  const o1 = n(140, -52);
  const o2 = n(140, 52);
  const r = 34 * sc;
  const zOn = win(T, tSingle, 0.5);
  const outOn = win(T, tRebuild, 0.5);
  const wGlow = blip(T, tTwoW, 1.2);
  const vGlow = blip(T, tTwoMore, 1.2);
  const enc = win(T, tEncoder, 0.5);
  const bot = win(T, tBottleneck, 0.5);
  const dec = win(T, tDecoder, 0.5);
  const z = snap.w[0] * LITP[0] + snap.w[1] * LITP[1];
  const rb = aeRecon(LITP, snap);
  const edge = (a: P, b: P, u: number, c: string, wdt: number) =>
    u > 0.01 && <line x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], u)} y2={lerp(a[1], b[1], u)} stroke={c} strokeWidth={wdt} strokeLinecap="round" />;
  const node = (p: P, c: string, label: string, v: string, u: number) =>
    u > 0.01 && (
      <g opacity={u}>
        <circle cx={p[0]} cy={p[1]} r={r} fill="rgba(16,24,36,0.95)" stroke={c} strokeWidth={2.5} />
        {vals > 0.01 && (
          <Txt x={p[0]} y={p[1] + 1} size={21} font={mono} color={INK} opacity={vals} halo={false}>
            {v}
          </Txt>
        )}
        {vals < 0.99 && (
          <Txt x={p[0]} y={p[1] + 1} size={22} color={c} opacity={1 - vals} halo={false} italic>
            {label}
          </Txt>
        )}
      </g>
    );
  const wc = lerp(0, 1, wGlow);
  const vc = lerp(0, 1, vGlow);
  return (
    <g opacity={show}>
      {edge(in1, zc, zOn, wc > 0.05 ? INK : SOFT, 2.5 + 3 * wc)}
      {edge(in2, zc, zOn, wc > 0.05 ? INK : SOFT, 2.5 + 3 * wc)}
      {edge(zc, o1, outOn, vc > 0.05 ? INK : ORANGE, 2.5 + 3 * vc)}
      {edge(zc, o2, outOn, vc > 0.05 ? INK : ORANGE, 2.5 + 3 * vc)}
      {node(in1, GREY, 'x', fmt(LITP[0]), 1)}
      {node(in2, GREY, 'y', fmt(LITP[1]), 1)}
      {node(zc, TEAL, 'z', fmt(z), zOn)}
      {node(o1, ORANGE, 'x̂', fmt(rb[0]), outOn)}
      {node(o2, ORANGE, 'ŷ', fmt(rb[1]), outOn)}
      {vals > 0.01 && (
        <g opacity={vals}>
          <Txt x={in1[0] - r - 12} y={in1[1]} size={26} anchor="end" color={SOFT} italic>
            x
          </Txt>
          <Txt x={in2[0] - r - 12} y={in2[1]} size={26} anchor="end" color={SOFT} italic>
            y
          </Txt>
          <Txt x={zc[0]} y={zc[1] - r - 18} size={26} color={TEAL} italic opacity={zOn}>
            z
          </Txt>
          <Txt x={o1[0] + r + 12} y={o1[1]} size={26} anchor="start" color={ORANGE} italic opacity={outOn}>
            x̂
          </Txt>
          <Txt x={o2[0] + r + 12} y={o2[1]} size={26} anchor="start" color={ORANGE} italic opacity={outOn}>
            ŷ
          </Txt>
        </g>
      )}
      <Txt x={zc[0] - 16} y={in1[1] - r - 22} size={24} color={SOFT} opacity={enc} anchor="end">
        encoder
      </Txt>
      <Txt x={zc[0] + 16} y={o1[1] - r - 22} size={24} color={ORANGE} opacity={dec} anchor="start">
        decoder
      </Txt>
      <Txt x={zc[0]} y={zc[1] + r + 22} size={24} color={TEAL} opacity={bot}>
        bottleneck
      </Txt>
      {wGlow > 0.01 && (
        <Txt x={lerp(in1[0], zc[0], 0.5) - 4} y={lerp(in1[1], zc[1], 0.5) + 30 * sc} size={26} italic opacity={wGlow}>
          w
        </Txt>
      )}
      {vGlow > 0.01 && (
        <Txt x={lerp(o1[0], zc[0], 0.5) + 4} y={lerp(o1[1], zc[1], 0.5) + 30 * sc} size={26} italic color={ORANGE} opacity={vGlow}>
          v
        </Txt>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const out: ReactElement[] = [];

  // the training state
  const step = T < tSwing ? 0 : stepAt(T);
  const snap = aeAt(step);
  const vdir = unit(snap.v);

  // ── camera: a slow drift; at the end it pulls back to make room beyond the cloud ──
  const back = win(T, t10 + 1.4, 1.6, ease.move);
  const k = lerp(1 + 0.04 * (T / D), 0.62, back);
  const cx = lerp(OX, 360, back);
  const cy = lerp(OY, 360, back);
  const scr = (p: P): P => [(p[0] - OX) * k + cx, (p[1] - OY) * k + cy];
  const inv = (x: number, y: number): P => [(x - cx) / k + OX, (y - cy) / k + OY];
  const tl0 = inv(70, 40);
  const br0 = inv(870, 530);
  const box: [number, number, number, number] = [tl0[0], tl0[1], br0[0], br0[1]];
  const plane: ReactElement[] = [];

  plane.push(<ellipse key="floor" cx={OX} cy={OY} rx={460} ry={300} fill={`url(#${UID}-floor)`} />);

  // axes through the origin
  const axes = win(T, 0.1, 0.8);
  plane.push(
    <g key="axes" opacity={0.5 * axes}>
      <line x1={box[0]} y1={OY} x2={box[2]} y2={OY} stroke={DIM} strokeWidth={1.2} />
      <line x1={OX} y1={box[1]} x2={OX} y2={box[3]} stroke={DIM} strokeWidth={1.2} />
    </g>,
  );

  // the bend sketch (L8): the straight line becomes an S, then a sheet
  const bend = win(T, tBend, 1.3, ease.move) * (1 - win(T, tCompress, 1.2, ease.move));
  const sheet = win(T, tCurved, 1.0) * (1 - win(T, tCompress, 0.9, ease.move));
  const bendPt = (t: number, off: P = [0, 0]): P => {
    const bb = 0.42 * Math.sin(t * 1.05) * bend;
    return toP([t * vdir[0] + bb * -vdir[1] + off[0], t * vdir[1] + bb * vdir[0] + off[1]]);
  };

  // error segments (L3 on), they shrink as the line swings
  const segIn = win(T, tSegment, 1.4, ease.linear);
  const segFade = 1 - 0.85 * bend;
  const sidewaysHi = win(T, tSideways, 0.6) * (1 - win(T, t8, 0.8, ease.move));
  if (segIn > 0.01) {
    let d = '';
    CLOUD.forEach((x, i) => {
      const u = stag(segIn, i, CLOUD.length, 30);
      if (u <= 0) return;
      const [ax, ay] = toP(x);
      const [bx, by] = toP(aeRecon(x, snap));
      d += `M${ax.toFixed(1)} ${ay.toFixed(1)}L${lerp(ax, bx, u).toFixed(1)} ${lerp(ay, by, u).toFixed(1)}`;
    });
    plane.push(<path key="segs" d={d} stroke={RED} strokeWidth={1.6 + sidewaysHi * 1.2} opacity={(0.55 + 0.4 * sidewaysHi) * segFade} fill="none" />);
  }

  // the cloud's long axis (L5)
  const ell = win(T, tLongAxis, 1.0, ease.draw) * (1 - win(T, t6, 0.8, ease.move));
  if (ell > 0.01) {
    const rx = 2.2 * ALONG_SD * K;
    const ry = 2.2 * SIDE_SD * K;
    const end = toP([2.2 * ALONG_SD * PCA_DIR[0], 2.2 * ALONG_SD * PCA_DIR[1]]);
    const sideA = toP([1.2 * ALONG_SD * PCA_DIR[0], 1.2 * ALONG_SD * PCA_DIR[1]]);
    const sideB = toP([1.2 * ALONG_SD * PCA_DIR[0] + 2.2 * SIDE_SD * NRM[0], 1.2 * ALONG_SD * PCA_DIR[1] + 2.2 * SIDE_SD * NRM[1]]);
    const small = win(T, tLongAxis + 0.6, 0.6);
    plane.push(
      <g key="ell" opacity={ell}>
        <ellipse cx={OX} cy={OY} rx={rx} ry={ry} transform={`rotate(${ANGLE} ${OX} ${OY})`} fill="rgba(255,255,255,0.04)" stroke={INK} strokeWidth={2} strokeDasharray="10 8" />
        <Txt x={end[0] + 10} y={end[1] + 34} size={28} anchor="start">
          long axis
        </Txt>
        <g opacity={small}>
          <line x1={sideA[0]} y1={sideA[1]} x2={sideB[0]} y2={sideB[1]} stroke={INK} strokeWidth={2.5} />
          <path d={`M${sideB[0]} ${sideB[1]} l${-NRM[0] * 0 - 6} ${10}`} stroke="none" />
          <circle cx={sideB[0]} cy={sideB[1]} r={4} fill={INK} />
          <Txt x={sideB[0] - 12} y={sideB[1] - 18} size={24} anchor="end" color={SOFT}>
            small spread
          </Txt>
        </g>
      </g>,
    );
  }

  // the sideways band (L7)
  if (sidewaysHi > 0.01) {
    const [lo, hi] = clipT(PCA_DIR, box);
    const band = (sgn: number) => {
      const o: P = [sgn * 1.6 * SIDE_SD * NRM[0], sgn * 1.6 * SIDE_SD * NRM[1]];
      const a = toP([lo * 0.75 * PCA_DIR[0] + o[0], lo * 0.75 * PCA_DIR[1] + o[1]]);
      const b = toP([hi * 0.75 * PCA_DIR[0] + o[0], hi * 0.75 * PCA_DIR[1] + o[1]]);
      return <line key={sgn} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={RED} strokeWidth={1.5} strokeDasharray="6 6" opacity={0.8} />;
    };
    const lab = toP([-0.5 * PCA_DIR[0] - 1.25 * NRM[0], -0.5 * PCA_DIR[1] - 1.25 * NRM[1]]);
    plane.push(
      <g key="band" opacity={sidewaysHi}>
        {band(1)}
        {band(-1)}
        <Txt x={lab[0]} y={lab[1] - 16} size={28} color={RED} anchor="start">
          left over:
        </Txt>
        <Txt x={lab[0]} y={lab[1] + 18} size={28} color={RED} anchor="start">
          sideways scatter
        </Txt>
      </g>,
    );
  }

  // the exact PCA line (L6 on)
  const pca = win(T, tDashed, 1.2, ease.draw) * (1 - 0.9 * bend);
  if (pca > 0.01) {
    const [lo, hi] = clipT(PCA_DIR, box);
    const a = toP([lo * PCA_DIR[0], lo * PCA_DIR[1]]);
    const b = toP([lerp(lo, hi, pca) * PCA_DIR[0], lerp(lo, hi, pca) * PCA_DIR[1]]);
    plane.push(<line key="pca" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={GREEN} strokeWidth={4} strokeDasharray="14 10" opacity={pca} />);
  }

  // the decoder line
  const lineIn = win(T, tLine - 0.1, 1.2, ease.draw);
  if (lineIn > 0.01) {
    const [lo, hi] = clipT(vdir, box);
    const m = (lo + hi) / 2;
    const a0 = lerp(m, lo, lineIn);
    const a1 = lerp(m, hi, lineIn);
    const pulse = blip(T, tAcross, 1.0) + blip(T, tTrained, 1.0);
    if (bend > 0.01) {
      let d = '';
      let d2 = '';
      const n = 40;
      for (let i = 0; i <= n; i++) {
        const t = lerp(a0 * 0.92, a1 * 0.92, i / n);
        const p = bendPt(t);
        const q = bendPt(t, [0.32, 0.46]);
        d += `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
        d2 += `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
      }
      if (sheet > 0.01) {
        let fillD = d;
        for (let i = n; i >= 0; i--) {
          const t = lerp(a0 * 0.92, a1 * 0.92, i / n);
          const q = bendPt(t, [0.32, 0.46]);
          fillD += `L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
        }
        const rungs: ReactElement[] = [];
        for (let i = 0; i <= 10; i++) {
          const t = lerp(a0 * 0.92, a1 * 0.92, i / 10);
          const p = bendPt(t);
          const q = bendPt(t, [0.32, 0.46]);
          rungs.push(<line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={ORANGE} strokeWidth={1} opacity={0.45} />);
        }
        plane.push(
          <g key="sheet" opacity={sheet}>
            <path d={fillD + 'Z'} fill={rgba(ORANGE, 0.12)} />
            <path d={d2} fill="none" stroke={ORANGE} strokeWidth={1.6} opacity={0.6} />
            {rungs}
          </g>,
        );
      }
      plane.push(<path key="dline" d={d} fill="none" stroke={ORANGE} strokeWidth={5} strokeLinecap="round" />);
    } else {
      const a = toP([a0 * vdir[0], a0 * vdir[1]]);
      const b = toP([a1 * vdir[0], a1 * vdir[1]]);
      plane.push(
        <g key="dline">
          <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={ORANGE} strokeWidth={14 + 10 * pulse} opacity={0.12} strokeLinecap="round" />
          <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={ORANGE} strokeWidth={4.5 + 2 * pulse} strokeLinecap="round" />
        </g>,
      );
    }
  }

  // the data
  CLOUD.forEach((x, i) => {
    const u = win(T, 0.05 + (i % 40) * 0.025 + Math.floor(i / 40) * 0.08, 0.5);
    if (u <= 0) return;
    const [px, py] = toP(x);
    plane.push(<circle key={`d${i}`} cx={px} cy={py} r={4.6 * u} fill={GREY} opacity={0.9} />);
  });

  // every rebuild: hollow orange marks that fly onto the line (L2), then follow it
  const rbIn = win(T, tEverything, 1.3, ease.move);
  const rbOn = rbIn * (1 - bend);
  if (rbOn > 0.01) {
    CLOUD.forEach((x, i) => {
      if (i === LIT) return;
      const [ax, ay] = toP(x);
      const [bx, by] = toP(aeRecon(x, snap));
      const u = rbIn;
      plane.push(<circle key={`r${i}`} cx={lerp(ax, bx, u)} cy={lerp(ay, by, u)} r={3.2} fill="none" stroke={ORANGE} strokeWidth={1.6} opacity={0.85 * rbOn} />);
    });
  }

  // the lit point, its coordinates, its rebuild and its gap
  const lit = win(T, tCoords, 0.5) * (1 - win(T, t4, 0.8, ease.move));
  const litP = toP(LITP);
  const litRb = toP(aeRecon(LITP, snap));
  if (lit > 0.01) {
    const coords = 1 - win(T, tEncoder - 1.5, 0.6, ease.move);
    plane.push(
      <g key="lit" opacity={lit}>
        {coords > 0.01 && (
          <g opacity={coords}>
            <line x1={litP[0]} y1={litP[1]} x2={litP[0]} y2={OY} stroke={INK} strokeWidth={1.5} strokeDasharray="5 5" />
            <line x1={litP[0]} y1={litP[1]} x2={OX} y2={litP[1]} stroke={INK} strokeWidth={1.5} strokeDasharray="5 5" />
            <Txt x={litP[0]} y={OY + 24} size={24} font={mono}>
              {`x = ${fmt(LITP[0])}`}
            </Txt>
            <Txt x={OX - 10} y={litP[1]} size={24} font={mono} anchor="end">
              {`y = ${fmt(LITP[1])}`}
            </Txt>
          </g>
        )}
        <circle cx={litP[0]} cy={litP[1]} r={14 + 4 * blip(T, tCoords, 0.9)} fill="none" stroke={INK} strokeWidth={2.5} />
        <circle cx={litP[0]} cy={litP[1]} r={6} fill={INK} />
      </g>,
    );
    const rbA = win(T, tRebuild, 0.6) * (1 - win(T, t4, 0.8, ease.move));
    const gap = win(T, tGap, 0.6, ease.draw) * (1 - win(T, t4, 0.8, ease.move));
    if (gap > 0.01) {
      plane.push(
        <g key="gap">
          <line x1={litP[0]} y1={litP[1]} x2={lerp(litP[0], litRb[0], gap)} y2={lerp(litP[1], litRb[1], gap)} stroke={RED} strokeWidth={4} />
          <Txt x={lerp(litP[0], litRb[0], 0.5) + 16} y={lerp(litP[1], litRb[1], 0.5) - 14} size={28} color={RED} anchor="start" opacity={gap * (1 - win(T, t3, 0.6, ease.move))}>
            the gap
          </Txt>
        </g>,
      );
    }
    if (rbA > 0.01) {
      plane.push(
        <g key="rb" opacity={rbA}>
          <circle cx={litRb[0]} cy={litRb[1]} r={10} fill="rgba(10,14,26,0.6)" stroke={ORANGE} strokeWidth={3.5} />
          <Txt x={litRb[0] + 18} y={litRb[1] + 2} size={26} color={ORANGE} anchor="start" opacity={1 - win(T, t2, 0.6, ease.move)}>
            rebuilt
          </Txt>
        </g>,
      );
    }
  }

  // the origin and "rebuilds lie on one line"
  const org = win(T, tOrigin, 0.5) * (1 - win(T, t3 + 0.5, 0.6, ease.move));
  if (org > 0.01) {
    plane.push(
      <g key="org" opacity={org}>
        <circle cx={OX} cy={OY} r={9} fill="none" stroke={INK} strokeWidth={2.5} />
        <Txt x={OX + 16} y={OY + 26} size={24} color={SOFT} anchor="start">
          origin
        </Txt>
      </g>,
    );
  }
  const onLine = win(T, tLine + 0.4, 0.6) * (1 - win(T, tAcross + 1.5, 0.6, ease.move));
  if (onLine > 0.01) {
    const p = toP([-1.8 * START.v[0] / Math.hypot(...START.v), -1.8 * START.v[1] / Math.hypot(...START.v)]);
    plane.push(
      <g key="online" opacity={onLine}>
        <Txt x={p[0] + 22} y={p[1] + 8} size={28} color={ORANGE} anchor="start">
          {T < t3 ? 'rebuilds lie on one line' : 'the line points across the data'}
        </Txt>
      </g>,
    );
  }

  // reconstruction error tag
  const errT = win(T, tError, 0.5) * (1 - win(T, t4 + 0.5, 0.6, ease.move));
  if (errT > 0.01) {
    plane.push(
      <Txt key="errt" x={150} y={104} size={28} color={RED} anchor="start" opacity={errT}>
        red = reconstruction error
      </Txt>,
    );
  }

  // the code as a coordinate (L5 "position", L8 "coordinate")
  const posA = win(T, tPosition, 0.6) * (1 - win(T, t6, 0.6, ease.move));
  const coordA = win(T, tCoordinate, 0.6) * (1 - win(T, tCompress, 0.6, ease.move));
  if (posA > 0.01) {
    const z = AE_FINAL.w[0] * LITP[0] + AE_FINAL.w[1] * LITP[1];
    const proj = toP([AE_FINAL.v[0] * z, AE_FINAL.v[1] * z]);
    plane.push(
      <g key="pos" opacity={posA}>
        <line x1={litP[0]} y1={litP[1]} x2={proj[0]} y2={proj[1]} stroke={INK} strokeWidth={1.8} strokeDasharray="5 5" />
        <circle cx={litP[0]} cy={litP[1]} r={6} fill={INK} />
        <line x1={OX} y1={OY} x2={proj[0]} y2={proj[1]} stroke={TEAL} strokeWidth={8} strokeLinecap="round" opacity={0.9} />
        <circle cx={proj[0]} cy={proj[1]} r={8} fill={TEAL} stroke="#fff" strokeWidth={1.5} />
        <Txt x={proj[0] + 14} y={proj[1] + 30} size={28} color={TEAL} anchor="start">
          keep this position
        </Txt>
      </g>,
    );
  }
  if (coordA > 0.01) {
    const zt = lerp(-2.6, 3.0, 0.5 + 0.5 * Math.sin((T - tCoordinate) * 0.9 - Math.PI / 2));
    const p = bendPt(zt);
    plane.push(
      <g key="coord" opacity={coordA}>
        <circle cx={p[0]} cy={p[1]} r={20} fill={glow(UID, 'teal')} />
        <circle cx={p[0]} cy={p[1]} r={9} fill={TEAL} stroke="#fff" strokeWidth={2} />
        <Txt x={p[0] + 8} y={p[1] - 30} size={28} color={TEAL} font={mono} anchor="middle">
          {`z = ${fmt(zt / Math.hypot(AE_FINAL.v[0], AE_FINAL.v[1]), 1)}`}
        </Txt>
      </g>,
    );
  }

  // the sketch label
  const sk = win(T, tBend, 0.6) * (1 - win(T, tCompress, 0.6, ease.move));
  if (sk > 0.01) {
    plane.push(
      <g key="sk" opacity={sk}>
        <Txt x={540} y={452} size={28} anchor="start" color={ORANGE}>
          a sketch, not computed:
        </Txt>
        <Txt x={540} y={488} size={28} anchor="start" color={ORANGE}>
          deep autoencoders bend the line
        </Txt>
      </g>,
    );
  }

  // the learned line (L9 on)
  const learned = win(T, tCompress + 0.8, 0.6) * (1 - win(T, t10 + 1, 0.6, ease.move));
  if (learned > 0.01) {
    const p = toP([-2.3 * PCA_DIR[0], -2.3 * PCA_DIR[1]]);
    plane.push(
      <Txt key="learned" x={p[0] + 26} y={p[1] + 22} size={28} color={ORANGE} anchor="start" opacity={learned}>
        the learned line
      </Txt>,
    );
  }

  // PCA naming on the plane
  const pcaL = win(T, tPCA, 0.6) * (1 - win(T, t7, 0.6, ease.move));
  const cmp = win(T, tOnTop, 0.6) * (1 - win(T, t7 + 0.4, 0.7, ease.move));
  if (pcaL > 0.01 || cmp > 0.01) {
    const vd = unit(AE_FINAL.v);
    plane.push(
      <g key="pcal">
        <Txt x={150} y={104} size={34} color={GREEN} anchor="start" opacity={pcaL}>
          PCA
        </Txt>
        <Txt x={232} y={106} size={24} color={SOFT} anchor="start" opacity={pcaL}>
          = the direction of most spread
        </Txt>
        <g opacity={cmp}>
          <Txt x={150} y={150} size={26} color={ORANGE} anchor="start" font={mono}>
            {`decoder (${vd[0].toFixed(3)}, ${vd[1].toFixed(3)})`}
          </Txt>
          <Txt x={150} y={186} size={26} color={GREEN} anchor="start" font={mono}>
            {`PCA     (${PCA_DIR[0].toFixed(3)}, ${PCA_DIR[1].toFixed(3)})`}
          </Txt>
          <Txt x={150} y={224} size={26} color={INK} anchor="start">
            same line
          </Txt>
        </g>
      </g>,
    );
  }

  // the random code's decoded point (L10)
  const rdec = win(T, tDecode, 0.9, ease.move);
  if (rdec > 0.01) {
    const q = toP([AE_FINAL.v[0] * RANDOM_Z, AE_FINAL.v[1] * RANDOM_Z]);
    const far = win(T, tNowhere, 0.5);
    plane.push(
      <g key="rdec" opacity={Math.min(1, rdec * 1.5)}>
        <circle cx={q[0]} cy={q[1]} r={22 / k} fill={glow(UID, 'red')} />
        <circle cx={q[0]} cy={q[1]} r={(12 + 30 * (((T - tDecode) * 0.7) % 1)) / k} fill="none" stroke={RED} strokeWidth={2 / k} opacity={1 - (((T - tDecode) * 0.7) % 1)} />
        <circle cx={q[0]} cy={q[1]} r={10 / k} fill="none" stroke={RED} strokeWidth={3.5 / k} />
        <text x={q[0]} y={q[1] - 22 / k} fontSize={40 / k} fill={RED} textAnchor="middle" fontWeight={700} fontFamily="inherit">
          ?
        </text>
        <g opacity={far}>
          <text x={q[0] - 20 / k} y={q[1] - 52 / k} fontSize={28 / k} fill={RED} textAnchor="end" fontWeight={600}>
            nowhere near the data
          </text>
        </g>
      </g>,
    );
  }

  out.push(
    <g key="plane" transform={`translate(${cx} ${cy}) scale(${k}) translate(${-OX} ${-OY})`}>
      {plane}
    </g>,
  );

  // the example note, for the whole chapter
  out.push(
    <Txt key="ex2" x={70} y={52} size={22} color={DIM} anchor="start" opacity={win(T, 0.3, 0.8)}>
      160 made-up points: an example
    </Txt>,
  );

  // ── the right-hand column ──
  const shrinkNet = win(T, t4, 1.0, ease.move);
  const netY = lerp(210, 118, shrinkNet);
  const netS = lerp(1, 0.72, shrinkNet);
  const vals = 1 - win(T, t4, 0.5, ease.move);
  out.push(<Network key="net" T={T} cx={1055} cy={netY} sc={netS} vals={vals} snap={T < tSwing ? START : snap} />);

  // equations (L2)
  const eq1 = win(T, tTwoW + 0.3, 0.5) * (1 - win(T, t3, 0.6, ease.move));
  const eq2 = win(T, tTwoMore + 0.3, 0.5) * (1 - win(T, t3, 0.6, ease.move));
  if (eq1 > 0.01) {
    out.push(
      <Txt key="eq1" x={1055} y={372} size={32} font={mono} opacity={eq1}>
        z = w·x
      </Txt>,
    );
  }
  if (eq2 > 0.01) {
    out.push(
      <Txt key="eq2" x={1055} y={420} size={32} font={mono} color={ORANGE} opacity={eq2}>
        x̂ = v z
      </Txt>,
    );
  }
  // teacher = the gap (L1)
  const teach = win(T, tGap, 0.6) * (1 - win(T, t2, 0.6, ease.move));
  if (teach > 0.01) {
    out.push(
      <g key="teach" opacity={teach}>
        <line x1={960} y1={390} x2={1000} y2={390} stroke={RED} strokeWidth={4} />
        <Txt x={1012} y={390} size={30} anchor="start">
          teacher = the gap
        </Txt>
      </g>,
    );
  }

  // the loss: a number from L3, a curve from L4, the floor in L7
  const lossA = win(T, tError + 0.2, 0.6) * (1 - win(T, t8, 0.8, ease.move));
  if (lossA > 0.01) {
    const curveA = win(T, tSwing - 0.4, 0.6);
    const yNum = lerp(410, 282, win(T, t4, 1.0, ease.move));
    const cur = T < tSwing ? LOSS0 : snap.loss;
    let d = `M${lcX(0).toFixed(1)} ${lcY(LOSS0).toFixed(1)}`;
    const whole = Math.floor(step);
    for (let i = 1; i <= whole; i++) d += `L${lcX(i).toFixed(1)} ${lcY(AE_RUN[i].loss).toFixed(1)}`;
    if (step > whole) d += `L${lcX(step).toFixed(1)} ${lcY(snap.loss).toFixed(1)}`;
    const zero = win(T, tNotZero, 0.6) * (1 - win(T, t8, 0.8, ease.move));
    const floor = win(T, tFloor, 0.6) * (1 - win(T, t8, 0.8, ease.move));
    const fromTo = win(T, t7 + 0.2, 0.6) * (1 - win(T, t8, 0.8, ease.move));
    out.push(
      <g key="loss" opacity={lossA}>
        <Txt x={1055} y={yNum - 46} size={26} color={SOFT}>
          {T < tDescend ? 'start: loss' : fromTo > 0.5 ? `loss ${LOSS0.toFixed(2)} → ${LOSSN.toFixed(2)}` : 'loss'}
        </Txt>
        <Txt x={1055} y={yNum + 6} size={58} weight={700} font={mono} color={RED}>
          {cur.toFixed(2)}
        </Txt>
        {curveA > 0.01 && (
          <g opacity={curveA}>
            <line x1={LC.x0} y1={LC.y0} x2={LC.x1} y2={LC.y0} stroke={zero > 0.01 ? INK : DIM} strokeWidth={1.5 + zero} />
            <path d={d} fill="none" stroke={RED} strokeWidth={3.5} strokeLinejoin="round" />
            <circle cx={lcX(step)} cy={lcY(cur)} r={6} fill={RED} stroke="#fff" strokeWidth={1.5} />
            <Txt x={LC.x1} y={LC.y0 + 26} size={22} color={DIM} anchor="end">
              {T < t5 + 1 || T > t7 ? `step ${Math.round(step)} / ${AE_STEPS}` : `step ${Math.round(step)} / ${AE_STEPS}`}
            </Txt>
            {zero > 0.01 && (
              <g opacity={zero}>
                <Txt x={LC.x0 - 10} y={LC.y0} size={24} anchor="end" font={mono}>
                  0
                </Txt>
                <line x1={LC.x1 - 30} y1={lcY(LOSSN) + 4} x2={LC.x1 - 30} y2={LC.y0 - 4} stroke={INK} strokeWidth={2} />
                <Txt x={LC.x1 - 40} y={lcY(LOSSN) - 26} size={24} anchor="end" color={INK}>
                  {floor > 0.5 ? 'the noise floor' : 'not zero'}
                </Txt>
              </g>
            )}
          </g>
        )}
      </g>,
    );
  }
  const curveLabel = win(T, tLossCurve, 0.5) * (1 - win(T, t5 + 1, 0.6, ease.move));
  if (curveLabel > 0.01) {
    out.push(
      <Txt key="lc" x={LC.x0 + 120} y={LC.y1 + 30} size={24} color={SOFT} anchor="start" opacity={curveLabel}>
        the loss curve
      </Txt>,
    );
  }

  // compress · rebuild · punish the gap
  const word = (tt: number) => win(T, tt, 0.45, ease.pop) * (1 - win(T, t10 + 0.2, 0.6, ease.move));
  const ws: [number, string, string][] = [
    [tCompress, 'compress', TEAL],
    [tRebuilt, 'rebuild', ORANGE],
    [tPunish, 'punish the gap', RED],
  ];
  ws.forEach(([tt, w, c], i) => {
    const a = word(tt);
    if (a > 0.01) {
      out.push(
        <Txt key={`w${i}`} x={900} y={292 + i * 58} size={38} anchor="start" color={c} opacity={Math.min(1, a)}>
          {w}
        </Txt>,
      );
    }
  });
  const nl = word(tNoLabels);
  if (nl > 0.01) {
    out.push(
      <Txt key="nl" x={900} y={470} size={30} anchor="start" color={SOFT} opacity={Math.min(1, nl)}>
        no labels
      </Txt>,
    );
  }

  // the codes on a ruler, and a random code far outside them (L10)
  const ruler = win(T, tCodes, 0.7);
  if (ruler > 0.01) {
    const pick = win(T, tRandom, 0.7, ease.pop);
    const px = rzX(lerp(0, RANDOM_Z, clamp01(pick)));
    out.push(
      <g key="ruler" opacity={ruler}>
        <line x1={RULER.x0} y1={RULER.y} x2={RULER.x1} y2={RULER.y} stroke={SOFT} strokeWidth={2} />
        {AE_CODES.map((z, i) => {
          const u = stag(ruler, i, AE_CODES.length, 40);
          return u > 0 ? <line key={i} x1={rzX(z)} y1={RULER.y - 14 * u} x2={rzX(z)} y2={RULER.y + 14 * u} stroke={TEAL} strokeWidth={1.5} opacity={0.8} /> : null;
        })}
        <Txt x={rzX(0.5)} y={RULER.y + 42} size={26} color={TEAL}>
          the 160 codes
        </Txt>
        {pick > 0.01 && (
          <g opacity={Math.min(1, pick)}>
            <path d={`M${px} ${RULER.y - 8} l-11 -20 h22 z`} fill={RED} />
            <Txt x={px + 24} y={RULER.y - 48} size={28} color={RED} anchor="end">
              a random code?
            </Txt>
          </g>
        )}
      </g>,
    );
  }

  return (
    <g>
      <GlowDefs uid={UID} />
      {out}
    </g>
  );
}

export const vizScene = () => scene;
