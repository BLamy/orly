// Fine-Tuning, chapter 3: 256 made-up weights heaped on one number line; a fine int8 comb is laid over it and every
// dot snaps to a tooth, then the comb loses most of its teeth at int4; one outlier at 5 stretches the comb for
// everyone; blocks with their own combs and a 16-bit lane for the outlier mend it.
import { Camera, Timeline, cameraInterp, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  DIM,
  ERROR,
  ERROR_HI,
  INK,
  Label,
  NUDGE,
  NUDGE_HI,
  WEIGHT,
  WEIGHT_DIM,
  clamp,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-fine-tuning-3';

// ───────────────────────── the numbers ─────────────────────────

const N = 256;
const g = gaussian(mulberry32(31));
/** made-up weights: 256 gaussian draws, standard deviation 0.5 */
const W: number[] = Array.from({ length: N }, () => g() * 0.5);
const absmax = (ws: number[]) => Math.max(...ws.map(Math.abs));
function quantize(ws: number[], bits: number, scale = absmax(ws)) {
  const L = 2 ** (bits - 1) - 1;
  const dq = ws.map((w) => (Math.round((w / scale) * L) / L) * scale);
  const err = ws.map((w, i) => w - dq[i]);
  const rmse = Math.sqrt(err.reduce((a, e) => a + e * e, 0) / ws.length);
  return { dq, err, rmse, scale, L };
}
const Q8 = quantize(W, 8);
const Q4 = quantize(W, 4);
const MAXW = Q8.scale; // ≈ 1.52, the crowd's biggest
const OUT = 0; // the weight that becomes the outlier
const W_OUT = W.map((w, i) => (i === OUT ? 5 : w));
const Q8_OUT = quantize(W_OUT, 8);
/** blocks of 64 consecutive weights, each with its own scale; the outlier is taken out of block 0 */
const BLOCK_SCALE = [0, 1, 2, 3].map((k) => absmax(W.slice(k * 64, k * 64 + 64).filter((_, j) => k * 64 + j !== OUT)));

// error histograms on a shared axis
const HB = 31;
const HR = 0.115;
const hist = (err: number[]) => {
  const h = new Array<number>(HB).fill(0);
  for (const e of err) h[Math.min(HB - 1, Math.max(0, Math.floor(((e + HR) / (2 * HR)) * HB)))]++;
  return h;
};
const H8 = hist(Q8.err);
const H4 = hist(Q4.err);

// ───────────────────────── layout ─────────────────────────

const LINE = 470;
const X0 = 100;
const X1 = 1180;
const VMIN = -1.6;
const R = 7;
const BIN = 0.046;
/** stack each dot above the line in bins of value */
const PILE_Y: number[] = (() => {
  const count = new Map<number, number>();
  return W.map((w) => {
    const b = Math.round(w / BIN);
    const k = count.get(b) ?? 0;
    count.set(b, k + 1);
    return LINE - R - 2 - k * (2 * R);
  });
})();
const LANE_BASE = [302, 362, 422, 482];
const LANE_Y: number[] = (() => {
  const count = new Map<string, number>();
  return W.map((w, i) => {
    const blk = Math.floor(i / 64);
    const key = `${blk}:${Math.round(w / 0.06)}`;
    const k = count.get(key) ?? 0;
    count.set(key, k + 1);
    return LANE_BASE[blk] - 7 - k * 10;
  });
})();
const OUT_BOX = { x: 1110, y: 124 };
const CAM_ZOOM: CameraState = { x: 735, y: 440, k: 8 };

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 360, k: 1 }, cameraInterp);
  const line = tl.channel('line', 0);
  const drop = tl.channel('drop', 0);
  const bits = tl.channel('bits', 0);
  const count = tl.channel('count', 0);
  const madeUp = tl.channel('madeUp', 0);
  const axis = tl.channel('axis', 0);
  const comb8 = tl.channel('comb8', 0);
  const name8 = tl.channel('name8', 0);
  const sub8 = tl.channel('sub8', 0);
  const teeth = tl.channel('teeth', 0);
  const s8 = tl.channel('s8', 0);
  const trail = tl.channel('trail', 0);
  const errName = tl.channel('errName', 0);
  const gauge = tl.channel<number[]>('gauge', [0, 0]);
  const thin = tl.channel('thin', 0);
  const name4 = tl.channel('name4', 0);
  const sub4 = tl.channel('sub4', 0);
  const s4 = tl.channel('s4', 0);
  const longName = tl.channel('longName', 0);
  const hists = tl.channel<number[]>('hists', [0, 0]);
  const wider = tl.channel('wider', 0);
  const noise = tl.channel('noise', 0);
  const vmax = tl.channel('vmax', 1.6);
  const fly = tl.channel('fly', 0);
  const fiveName = tl.channel('fiveName', 0);
  const crowd = tl.channel('crowd', 0);
  const scale = tl.channel('scale', MAXW);
  const spacing = tl.channel('spacing', 0);
  const triple = tl.channel<number[]>('triple', [0, 0]);
  const blocks = tl.channel('blocks', 0);
  const lane16 = tl.channel('lane16', 0);
  const bytes = tl.channel('bytes', 0);
  const faster = tl.channel('faster', 0);
  const paid = tl.channel('paid', 0);
  const fine = tl.channel('fine', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · a pile of numbers on a line
  tl.tween(line, 1, { at: 0, dur: 0.6, ease: ease.draw });
  tl.tween(drop, 1, { at: voice.on(0, 'pile') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(bits, 1, { at: voice.on(0, 'sixteen'), dur: 0.5, ease: ease.enter });
  tl.tween(count, 1, { at: voice.on(0, 'two'), dur: 0.5, ease: ease.enter });
  tl.tween(madeUp, 1, { at: voice.on(0, 'made-up'), dur: 0.5, ease: ease.enter });
  tl.tween(axis, 1, { at: voice.on(0, 'spread'), dur: 0.6, ease: ease.enter });

  // 1 · the int8 comb
  tl.tween(bits, 0, { at: voice.at(1) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(count, 0, { at: voice.at(1) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(comb8, 1, { at: voice.on(1, 'allowing'), dur: 1.1, ease: ease.draw });
  tl.tween(name8, 1, { at: voice.on(1, 'Eight'), dur: 0.5, ease: ease.enter });
  tl.tween(sub8, 1, { at: voice.on(1, 'two'), dur: 0.5, ease: ease.enter });

  // 2 · zoom in: every dot slides to its tooth
  tl.tween(teeth, 1, { at: voice.on(2, 'snaps'), dur: 0.6, ease: ease.enter });
  tl.tween(teeth, 0, { at: voice.on(2, 'Zoom'), dur: 0.6, ease: ease.move });
  tl.tween(cam, CAM_ZOOM, { at: voice.on(2, 'Zoom'), dur: 1.5, ease: ease.move });
  tl.tween(trail, 1, { at: voice.on(2, 'each'), dur: 0.2, ease: ease.enter });
  tl.tween(s8, 1, { at: voice.on(2, 'each'), dur: voice.after(2, 'comb') - voice.on(2, 'each'), ease: ease.move });
  tl.tween(errName, 1, { at: voice.on(2, 'That'), dur: 0.5, ease: ease.enter });

  // 3 · typical int8 error 0.003 against a typical weight 0.5
  const l3 = voice.at(3);
  tl.tween(errName, 0, { at: l3 + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(cam, { x: 640, y: 360, k: 1 }, { at: l3, dur: 1.4, ease: ease.move });
  tl.tween(name8, 0, { at: l3 + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(sub8, 0, { at: l3 + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(gauge, [0, 0.5], { at: voice.on(3, 'typical'), dur: 0.5, ease: ease.enter });
  tl.tween(gauge, [0, 1], { at: voice.on(3, 'zero'), dur: 0.5, ease: ease.enter });
  tl.tween(gauge, [1, 1], { at: voice.on(3, 'typical#2'), dur: 0.6, ease: ease.enter });

  // 4 · four bits: the comb loses its teeth, the slides get long
  tl.tween(name4, 1, { at: voice.on(4, 'Four'), dur: 0.5, ease: ease.enter });
  tl.tween(sub4, 1, { at: voice.on(4, 'fifteen'), dur: 0.5, ease: ease.enter });
  tl.tween(thin, 1, { at: voice.on(4, 'loses'), dur: 1.2, ease: ease.move });
  tl.tween(s4, 1, { at: voice.on(4, 'snaps'), dur: 1.4, ease: ease.move });
  tl.tween(longName, 1, { at: voice.on(4, 'snaps') + 0.4, dur: 0.5, ease: ease.enter });

  // 5 · the honest histograms
  const l5 = voice.at(5) + 0.1;
  tl.tween(gauge, [0, 0], { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(longName, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(sub4, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(hists, [1, 0], { at: voice.on(5, 'eight'), dur: 0.8, ease: ease.move });
  tl.tween(hists, [1, 1], { at: voice.on(5, 'four'), dur: 0.9, ease: ease.move });
  tl.tween(wider, 1, { at: voice.on(5, 'nineteen'), dur: 0.5, ease: ease.enter });
  tl.tween(noise, 1, { at: voice.on(5, 'Every'), dur: 2.6, ease: ease.linear });

  // 6 · one outlier at 5 stretches the comb
  const l6 = voice.at(6) + 0.1;
  tl.tween(hists, [0, 0], { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(wider, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.tween(name4, 0, { at: voice.on(6, 'outliers'), dur: 0.4, ease: ease.move });
  tl.tween(s4, 0, { at: voice.on(6, 'outliers'), dur: 1.0, ease: ease.move });
  tl.tween(s8, 0, { at: voice.on(6, 'outliers'), dur: 1.0, ease: ease.move });
  tl.tween(thin, 0, { at: voice.on(6, 'outliers'), dur: 1.0, ease: ease.move });
  tl.tween(trail, 0, { at: voice.on(6, 'outliers') + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(vmax, 5.4, { at: voice.on(6, 'Set'), dur: 1.0, ease: ease.move });
  tl.tween(fly, 1, { at: voice.on(6, 'five') - 0.6, dur: 0.7, ease: ease.enter });
  tl.tween(fiveName, 1, { at: voice.on(6, 'five'), dur: 0.4, ease: ease.enter });
  tl.tween(crowd, 1, { at: voice.on(6, 'crowd'), dur: 0.5, ease: ease.enter });
  tl.tween(scale, 5, { at: voice.on(6, 'stretch'), dur: 1.4, ease: ease.move });
  tl.tween(spacing, 1, { at: voice.on(6, 'coarser'), dur: 0.5, ease: ease.enter });

  // 7 · the other 255 more than triple; blocks and a 16-bit lane
  tl.tween(crowd, 0, { at: voice.at(7) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(triple, [0.5, 0], { at: voice.on(7, 'error'), dur: 0.5, ease: ease.enter });
  tl.tween(triple, [1, 0], { at: voice.on(7, 'zero'), dur: 0.5, ease: ease.enter });
  tl.tween(triple, [1, 1], { at: voice.on(7, 'to'), dur: 0.9, ease: ease.move });
  tl.tween(spacing, 0, { at: voice.on(7, 'So serious'), dur: 0.4, ease: ease.move });
  tl.tween(blocks, 1, { at: voice.on(7, 'block'), dur: 1.2, ease: ease.move });
  tl.tween(lane16, 1, { at: voice.on(7, 'carry'), dur: 1.0, ease: ease.move });
  tl.tween(vmax, 1.6, { at: voice.on(7, 'carry') + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(fiveName, 0, { at: voice.on(7, 'carry'), dur: 0.4, ease: ease.move });

  // 8 · the bargain
  tl.tween(triple, [0, 0], { at: voice.at(8) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(bytes, 1, { at: voice.on(8, 'four'), dur: 0.7, ease: ease.move });
  tl.tween(faster, 1, { at: voice.on(8, 'about'), dur: 0.5, ease: ease.enter });
  tl.tween(paid, 1, { at: voice.on(8, 'paid'), dur: 0.5, ease: ease.enter });
  tl.tween(fine, 1, { at: voice.on(8, 'comb'), dur: 0.7, ease: ease.enter });

  return {
    tl, life, cam, line, drop, bits, count, madeUp, axis, comb8, name8, sub8, teeth, s8, trail, errName, gauge, thin,
    name4, sub4, s4, longName, hists, wider, noise, vmax, fly, fiveName, crowd, scale, spacing, triple, blocks, lane16,
    bytes, faster, paid, fine,
  };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────

/** One path for a whole comb: teeth at k/L·scale for k = −L..L, clipped to the visible range. */
function combPath(xOf: (v: number) => number, L: number, scale: number, y0: number, y1: number, vlo: number, vhi: number, keep?: (k: number) => number) {
  let d = '';
  for (let k = -L; k <= L; k++) {
    const v = (k / L) * scale;
    if (v < vlo || v > vhi) continue;
    if (keep && keep(k) <= 0.001) continue;
    const x = xOf(v).toFixed(2);
    const h = keep ? keep(k) : 1;
    d += `M ${x} ${y0} V ${(y0 + (y1 - y0) * h).toFixed(1)} `;
  }
  return d;
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const cam = s.get(scene.cam);
  const line = s.get(scene.line);
  const drop = s.get(scene.drop);
  const bits = s.get(scene.bits);
  const count = s.get(scene.count);
  const madeUp = s.get(scene.madeUp);
  const axis = s.get(scene.axis);
  const comb8 = s.get(scene.comb8);
  const name8 = s.get(scene.name8);
  const sub8 = s.get(scene.sub8);
  const teeth = s.get(scene.teeth);
  const s8 = s.get(scene.s8);
  const trail = s.get(scene.trail);
  const errName = s.get(scene.errName);
  const gauge = s.get(scene.gauge);
  const thin = s.get(scene.thin);
  const name4 = s.get(scene.name4);
  const sub4 = s.get(scene.sub4);
  const s4 = s.get(scene.s4);
  const longName = s.get(scene.longName);
  const hists = s.get(scene.hists);
  const wider = s.get(scene.wider);
  const noise = s.get(scene.noise);
  const vmax = s.get(scene.vmax);
  const fly = s.get(scene.fly);
  const fiveName = s.get(scene.fiveName);
  const crowd = s.get(scene.crowd);
  const scale = s.get(scene.scale);
  const spacing = s.get(scene.spacing);
  const triple = s.get(scene.triple);
  const blocks = s.get(scene.blocks);
  const lane16 = s.get(scene.lane16);
  const bytes = s.get(scene.bytes);
  const faster = s.get(scene.faster);
  const paid = s.get(scene.paid);
  const fine = s.get(scene.fine);

  const k = cam.k;
  const xOf = (v: number) => X0 + ((v - VMIN) / (vmax - VMIN)) * (X1 - X0);
  const bl = smooth(blocks);
  const r = lerp(R, 5, bl) / (1 + (k - 1) * 0.9);

  // where each dot is
  const dots: JSX.Element[] = [];
  const trails: JSX.Element[] = [];
  const red = s4 > 0.01;
  for (let i = 0; i < N; i++) {
    if (i === OUT && fly > 0) continue;
    const u = stag(drop, i, N, 0.12);
    if (u <= 0) continue;
    const w = W[i];
    const v = lerp(lerp(w, Q8.dq[i], s8), Q4.dq[i], s4);
    const x = xOf(v);
    const yRest = lerp(PILE_Y[i], LANE_Y[i], bl);
    const y = yRest - (1 - smooth(u)) * 380;
    if (trail > 0.01 && Math.abs(v - w) > 1e-6) {
      trails.push(
        <line key={`t${i}`} x1={xOf(w)} y1={y} x2={x} y2={y} stroke={red ? ERROR_HI : NUDGE_HI} strokeWidth={(red ? 4 : 3.5) / k} strokeLinecap="round" opacity={trail} />,
      );
      if (k > 2) trails.push(<circle key={`h${i}`} cx={xOf(w)} cy={y} r={r} fill="none" stroke={NUDGE_HI} strokeWidth={1.5 / k} opacity={trail * 0.8} />);
    }
    dots.push(<circle key={i} cx={x} cy={y} r={r} fill={WEIGHT} opacity={clamp(u * 2)} />);
  }

  // the outlier: flies in from the right, lands at 5, later moves to its own lane
  const outX = lerp(X1 + 140, xOf(5), smooth(fly));
  const outY = lerp(LINE - R - 2, LINE - R - 2 - 30 * Math.sin(Math.PI * fly), 1);

  // combs
  const combTop = LINE - 190;
  const thinKeep = (kk: number) => 1 - smooth(clamp(thin * 1.6 - ((kk * 37 + 127) % 101) / 101 * 0.6));
  const c8 = comb8 > 0.01 ? combPath(xOf, 127, scale, LINE + 10, combTop + (LINE - combTop) * (1 - comb8), VMIN, vmax, thin > 0 ? thinKeep : undefined) : '';
  const c4 = thin > 0.01 ? combPath(xOf, 7, Q4.scale, LINE + 12, combTop, VMIN, vmax) : '';
  const lineOp = 1 - bl;

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-sweep`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.07} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${ID}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#6a7787" stopOpacity={0.2} />
          <stop offset="100%" stopColor="#6a7787" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={640} cy={400} rx={600} ry={260} fill={`url(#${ID}-halo)`} />
      <ellipse cx={X0 - 200 + ((life * 70) % 1500)} cy={LINE - 90} rx={180} ry={150} fill={`url(#${ID}-sweep)`} />

      <Camera {...cam}>
        {/* the number line */}
        {lineOp > 0.01 && (
          <g opacity={lineOp}>
            <line x1={X0} y1={LINE} x2={X0 + (X1 - X0) * line} y2={LINE} stroke={INK} strokeWidth={4 / k} strokeLinecap="round" />
            {[-1, 0, 1, 5].map((v) => {
              if (v > vmax) return null;
              const op = v === 5 ? fiveName : axis;
              return <line key={v} x1={xOf(v)} y1={LINE} x2={xOf(v)} y2={LINE + 12 / k} stroke={INK} strokeWidth={2.5 / k} opacity={op} />;
            })}
          </g>
        )}
        {/* the combs */}
        {c8 && lineOp > 0.01 && (
          <path d={c8} stroke={teeth > 0 ? NUDGE_HI : '#c9d2dc'} strokeWidth={(1 + teeth * 0.5) / k} opacity={(0.42 + 0.4 * teeth) * comb8 * lineOp * (1 - 0.25 * thin)} fill="none" />
        )}
        {c4 && lineOp > 0.01 && <path d={c4} stroke="#e6ecf3" strokeWidth={3 / k} opacity={0.8 * thin * lineOp} fill="none" />}
        {/* lanes: one block of 64 weights each, its own line and its own comb */}
        {bl > 0.01 &&
          LANE_BASE.map((y, b) => (
            <g key={b} opacity={bl}>
              <line x1={X0} y1={y} x2={X1} y2={y} stroke={INK} strokeWidth={2.5} />
              <path
                d={combPath(xOf, 127, BLOCK_SCALE[b], y + 6, y - 46, VMIN, vmax)}
                stroke={fine > 0 ? NUDGE_HI : '#c9d2dc'}
                strokeWidth={1}
                opacity={0.4 + 0.3 * fine * (0.7 + 0.3 * Math.sin(life * 3 + b))}
                fill="none"
              />
            </g>
          ))}
        {trails}
        {dots}
        {/* the outlier */}
        {fly > 0.01 && lane16 < 0.99 && (
          <g opacity={1 - lane16}>
            <circle cx={lerp(outX, OUT_BOX.x - 60, smooth(lane16))} cy={lerp(outY, OUT_BOX.y, smooth(lane16))} r={R + 2} fill={ERROR_HI} />
          </g>
        )}
      </Camera>

      {/* labels (not scaled by the camera) */}
      <Label x={1180} y={540} text="made-up weights" size={24} anchor="end" color={DIM} opacity={madeUp * (k < 1.2 ? 1 : 0)} />
      {axis > 0.01 && k < 1.2 && bl < 0.5 &&
        [-1, 0, 1].map((v) => <Label key={v} x={xOf(v)} y={LINE + 40} text={v > 0 ? `+${v}` : String(v)} size={26} color={DIM} opacity={axis * (1 - bl * 2)} />)}
      <Label x={xOf(5)} y={LINE + 40} text="5" size={26} color={ERROR_HI} opacity={fiveName * (1 - bl * 2)} />

      {/* 0 · how a weight is stored */}
      {bits > 0.01 && (
        <g opacity={bits}>
          <line x1={xOf(W[40])} y1={PILE_Y[40] - 10} x2={xOf(W[40]) + 40} y2={210} stroke={DIM} strokeWidth={2} />
          {Array.from({ length: 16 }, (_, b) => (
            <rect key={b} x={xOf(W[40]) + 40 + b * 20} y={176} width={16} height={28} rx={3} fill={b % 3 === 0 ? INK : WEIGHT_DIM} opacity={stag(bits, b, 16, 0.4)} />
          ))}
          <Label x={xOf(W[40]) + 40} y={160} text="16 or 32 bits each" size={30} anchor="start" />
        </g>
      )}
      <Label x={X0} y={130} text="256 weights" size={44} weight={700} anchor="start" opacity={count} />

      {/* 1-4 · the code books */}
      <Label x={X0} y={120} text="8 bits = 256 codes" size={40} weight={700} anchor="start" opacity={name8 * (k < 1.2 ? 1 : 0)} />
      <Label x={X0} y={160} text="this scheme uses 255 (−127 … 127)" size={26} anchor="start" color={DIM} opacity={sub8 * (k < 1.2 ? 1 : 0)} />
      <Label x={X0} y={120} text="4 bits = 16 codes" size={40} weight={700} anchor="start" opacity={name4} />
      <Label x={X0} y={160} text="this scheme uses 15 (−7 … 7)" size={26} anchor="start" color={DIM} opacity={sub4} />

      {/* 2 · zoomed: the slide is the error */}
      {errName > 0.01 && (
        <g opacity={errName}>
          <Label x={640} y={110} text="that move = the error" size={40} weight={700} color={NUDGE_HI} />
          <Label x={640} y={152} text="each dot moves to the nearest tooth" size={28} color={INK} />
        </g>
      )}

      {/* 3 · typical error against a typical weight, to scale */}
      {(gauge[0] > 0.01 || gauge[1] > 0.01) && (
        <g>
          <g opacity={gauge[0]}>
            <Label x={760} y={118} text="typical weight" size={28} anchor="start" color={INK} />
            <Label x={1180} y={122} text="0.5" size={44} weight={700} anchor="end" />
            <rect x={760} y={136} width={400 * smooth(gauge[0])} height={16} rx={4} fill={WEIGHT} />
          </g>
          <g opacity={clamp(gauge[1] * 2)}>
            <Label x={760} y={204} text="typical int8 error" size={28} anchor="start" color={NUDGE_HI} />
            <Label x={1180} y={208} text="0.003" size={44} weight={700} anchor="end" color={NUDGE_HI} opacity={span(gauge[1], 0.5, 1)} />
            <rect x={760} y={222} width={400 * (0.0032 / 0.5)} height={16} fill={NUDGE_HI} />
            <circle cx={761} cy={230} r={14} fill="none" stroke={NUDGE_HI} strokeWidth={2} />
          </g>
        </g>
      )}
      <Label x={640} y={250} text="long slides" size={34} weight={700} color={ERROR_HI} opacity={longName} />

      {/* 5 · error histograms */}
      <Hists h={hists} wider={wider} noise={noise} life={life} />

      {/* 6 · the outlier */}
      {fiveName > 0.01 && fly > 0.5 && (
        <Label x={xOf(5) + 24} y={LINE - 50} text="one weight = 5" size={34} weight={700} anchor="end" color={ERROR_HI} opacity={fiveName * (1 - lane16)} />
      )}
      {crowd > 0.01 && (
        <g opacity={crowd}>
          <line x1={xOf(MAXW)} y1={LINE - 30} x2={xOf(MAXW)} y2={LINE - 150} stroke={INK} strokeWidth={2} strokeDasharray="5 5" />
          <Label x={xOf(MAXW) + 12} y={LINE - 128} text="the crowd's biggest ≈ 1.5" size={28} anchor="start" />
        </g>
      )}
      {spacing > 0.01 && (
        <g opacity={spacing}>
          <Label x={640} y={190} text="8 bits: tooth spacing 0.012 → 0.039" size={36} weight={700} color={INK} />
        </g>
      )}

      {/* 7 · the other 255 weights */}
      {(triple[0] > 0.01 || triple[1] > 0.01) && (
        <g opacity={clamp(triple[0] * 2)}>
          <Label x={X0} y={110} text="error of the other 255" size={28} anchor="start" color={INK} />
          <rect x={X0} y={128} width={lerp(0.0032, Q8_OUT_RMSE, smooth(triple[1])) * 30000 * span(triple[0], 0.5, 1)} height={22} rx={5} fill={triple[1] > 0.5 ? ERROR_HI : NUDGE_HI} />
          <Label x={X0 + lerp(0.0032, Q8_OUT_RMSE, smooth(triple[1])) * 30000 + 16} y={148} text={triple[1] > 0.5 ? '0.003 → 0.011' : '0.003'} size={34} weight={700} anchor="start" color={triple[1] > 0.5 ? ERROR_HI : NUDGE_HI} opacity={span(triple[0], 0.5, 1)} />
        </g>
      )}
      <Label x={X0} y={188} text="with the 5.0 set aside: 0.003 again" size={26} weight={700} anchor="start" color={NUDGE_HI} opacity={smooth(lane16) * clamp(triple[0] * 2)} />
      <Label x={X0} y={236} text="block by block: each its own comb" size={28} anchor="start" color={INK} opacity={bl * (1 - smooth(bytes))} />
      {lane16 > 0.01 && (
        <g opacity={smooth(lane16)}>
          <rect x={OUT_BOX.x - 90} y={OUT_BOX.y - 40} width={200} height={80} rx={14} fill="#26161a" stroke={ERROR_HI} strokeWidth={2.5} />
          <circle cx={OUT_BOX.x - 60} cy={OUT_BOX.y} r={R + 2} fill={ERROR_HI} />
          <Label x={OUT_BOX.x + 30} y={OUT_BOX.y + 12} text="5.0" size={36} weight={700} color={INK} mono />
          <Label x={OUT_BOX.x + 10} y={OUT_BOX.y + 76} text="kept in 16-bit" size={28} color={ERROR_HI} />
        </g>
      )}

      {/* 8 · the bargain */}
      {bytes > 0.01 && (
        <g opacity={clamp(bytes * 1.5)}>
          <Label x={X0} y={96} text="32-bit" size={26} anchor="start" color={DIM} />
          {[0, 1, 2, 3].map((b) => (
            <rect key={b} x={X0 + 90 + b * 44} y={74} width={38} height={30} rx={5} fill={WEIGHT_DIM} />
          ))}
          <Label x={X0} y={146} text="8-bit" size={26} anchor="start" color={DIM} />
          <rect x={X0 + 90} y={lerp(74, 124, smooth(bytes))} width={38} height={30} rx={5} fill={NUDGE_HI} />
          <Label x={X0 + 300} y={124} text="4× smaller" size={44} weight={800} anchor="start" color={INK} />
        </g>
      )}
      {faster > 0.01 && (
        <g opacity={faster}>
          <Stopwatch x={694} y={110} life={life} />
          <Label x={730} y={112} text="about 2× faster" size={34} weight={700} anchor="start" color={INK} />
          <Label x={730} y={142} text="than 16-bit" size={24} weight={600} anchor="start" color={DIM} />
        </g>
      )}
      {paid > 0.01 && (
        <g opacity={paid}>
          <path d={noisePath(X0 + 300, 176, 200, life)} stroke={ERROR_HI} strokeWidth={2.5} fill="none" />
          <Label x={X0 + 516} y={186} text="paid in rounding noise" size={28} anchor="start" color={ERROR_HI} />
        </g>
      )}
    </g>
  );
}

const Q8_OUT_RMSE = Math.sqrt(Q8_OUT.err.slice(1).reduce((a, e) => a + e * e, 0) / (N - 1));

function noisePath(x: number, y: number, w: number, life: number) {
  let d = `M ${x} ${y}`;
  for (let i = 1; i <= 46; i++) {
    const t = i / 46;
    d += ` L ${x + w * t} ${y + Math.sin(i * 2.7 + life * 7) * 4 + Math.sin(i * 1.3) * 3}`;
  }
  return d;
}

function Stopwatch({ x, y, life }: { x: number; y: number; life: number }) {
  const a = life * 2.5;
  return (
    <g>
      <circle cx={x} cy={y} r={22} fill="none" stroke={INK} strokeWidth={4} />
      <rect x={x - 5} y={y - 34} width={10} height={8} rx={2} fill={INK} />
      <line x1={x} y1={y} x2={x + Math.sin(a) * 15} y2={y - Math.cos(a) * 15} stroke={NUDGE_HI} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
}

function Hists({ h, wider, noise, life }: { h: number[]; wider: number; noise: number; life: number }) {
  if (h[0] < 0.01 && h[1] < 0.01) return null;
  const base = 236;
  const cx = 640;
  const half = 420;
  const bw = (2 * half) / HB;
  const ky = 150 / Math.max(...H8);
  const xOfE = (e: number) => cx + (e / HR) * half;
  const jitter = noise > 0 && noise < 1 ? Math.sin(noise * Math.PI) : 0;
  return (
    <g>
      <line x1={cx - half - 10} y1={base} x2={cx + half + 10} y2={base} stroke={DIM} strokeWidth={2} opacity={Math.max(h[0], h[1])} />
      {H4.map((c, b) => {
        const hh = c * ky * smooth(h[1]);
        if (hh <= 0.2) return null;
        return <rect key={`4${b}`} x={cx - half + b * bw + 1} y={base - hh} width={bw - 2} height={hh} rx={2} fill={ERROR} opacity={0.9} />;
      })}
      {H8.map((c, b) => {
        const hh = c * ky * smooth(h[0]);
        if (hh <= 0.2) return null;
        return <rect key={`8${b}`} x={cx - half + b * bw + 1} y={base - hh} width={bw - 2} height={hh} rx={2} fill={NUDGE_HI} />;
      })}
      <Label x={cx + 40} y={base - 112} text="int8 error 0.003" size={30} weight={700} anchor="start" color={NUDGE_HI} opacity={h[0]} />
      <Label x={xOfE(0.1)} y={base - 56 - 6 * jitter * Math.sin(life * 20)} text="int4 error 0.062" size={30} weight={700} color={ERROR_HI} opacity={h[1]} />
      {wider > 0.01 && (
        <g opacity={wider}>
          <Label x={xOfE(-0.07)} y={base - 70} text="19× wider" size={40} weight={800} color={ERROR_HI} />
          <path d={`M ${xOfE(-0.108)} ${base - 34} v -8 H ${xOfE(-0.012)} M ${xOfE(0.012)} ${base - 42} H ${xOfE(0.108)} v 8`} fill="none" stroke={ERROR_HI} strokeWidth={2.5} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
