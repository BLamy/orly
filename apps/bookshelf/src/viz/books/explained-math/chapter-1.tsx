// The Math, chapter 1: one spinning arrow unrolls a sine wave; odd harmonics bolted on tip to tail square it off, the
// spectrum grows out of the arrows, the Gibbs bump refuses to shrink, and 128 retuned circles draw a star.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { AMBER, BigNumber, DIM, INK, Label, Pool, ROSE, SKY, SKY_HI, Spoke, clamp, lerp } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-math-1';

// ───────────────────────── geometry ─────────────────────────

const CX = 290; // the big circle
const CY = 345;
const R = 140; // arrow length 1, in stage units
const X0 = 600; // the wave's head, level with the tip
const X1 = 1230;
const V = 80; // stage units of wave per second of clock
const W = Math.PI / 2; // one lap every 4 seconds
const SPIN0 = voice.on(0, 'spinning');
const UNROLL = voice.on(1, 'Unrolled');

const ODD = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];
const EXTRA = [27, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47, 49, 51, 53, 55, 57, 59, 61, 63, 65, 67, 69, 71, 73, 75];

// the three harmonics of line 2, in a row above the wave, then bolted on
const ROW_Y = 118;
const ROW_X = [630, 860, 1060];
const ROW_ON = [voice.on(2, '3'), voice.on(2, '5'), voice.on(2, '7')];
const FLY = [voice.on(3, 'Tip'), voice.on(3, 'Tip') + 0.3, voice.on(3, 'Tip') + 0.6];
const FLY_DUR = 1.0;
// harmonics 9..25, cranked in one by one from "Crank", the last one in place on "twenty-fifth"
const ADD0 = voice.on(5, 'Crank');
const ADD_STEP = (voice.on(5, 'twenty-fifth') - 0.125 - ADD0) / 11;

// the spectrum, in the band above the wave
const SPX = (n: number) => 660 + (n - 1) * 22;
const BASE = 190;
const SH = 112;

// when the paper stops for the Gibbs zoom
const T_STOP = voice.at(6) - 0.3;
const T_FROZE = T_STOP + 0.4;
const RESUME = voice.at(7);

const moveE = ease.move;
/** progress of harmonic k (index into ODD) being part of the sum, at clock time c */
function weight(k: number, c: number): number {
  if (k === 0) return 1;
  if (k <= 3) {
    const p = moveE(clamp((c - FLY[k - 1]) / FLY_DUR));
    return clamp((p - 0.55) / 0.45);
  }
  return clamp((c - (ADD0 + (k - 4) * ADD_STEP)) / 0.25);
}
/** where flying harmonic k is on its way from the row to the chain */
const flyP = (k: number, c: number) => moveE(clamp((c - FLY[k - 1]) / FLY_DUR));
const thetaAt = (c: number) => W * Math.max(0, c - SPIN0);

/** the sum, in units of the first arrow, at clock time c, with the extra harmonics' weights */
function sumAt(c: number, xw: number[]): number {
  const th = thetaAt(c);
  let v = 0;
  for (let k = 0; k < ODD.length; k++) {
    const w = weight(k, c);
    if (w > 0) v += (w / ODD[k]) * Math.sin(ODD[k] * th);
  }
  for (let j = 0; j < xw.length; j++) if (xw[j] > 0) v += (xw[j] / EXTRA[j]) * Math.sin(EXTRA[j] * th);
  return v;
}

// The rising jump the camera looks into, frozen at x = XJ.
const XJ = X0 + V * (T_FROZE - (SPIN0 + 4 * 10));
// close enough to read the bump, far enough that the whole ±1 wave sits above the caption, zero line mid-stage
const ZOOM_K = 1.5;
const ZOOM: CameraState = { x: XJ - 40, y: CY + 15 / ZOOM_K, k: ZOOM_K };
const TROUGH = CY + (Math.PI / 4) * R;
const PLATEAU = CY - (Math.PI / 4) * R;

// ───────────────────────── the star ─────────────────────────

const STAR_C = { x: 640, y: 300 };
type Term = { f: number; re: number; im: number; amp: number };
const STAR_TERMS: Term[] = (() => {
  const verts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 205 : 82;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    verts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  const lens = verts.map((p, i) => Math.hypot(verts[(i + 1) % 10][0] - p[0], verts[(i + 1) % 10][1] - p[1]));
  const total = lens.reduce((a, b) => a + b, 0);
  const N = 256;
  const pts: [number, number][] = [];
  for (let k = 0; k < N; k++) {
    let d = (k / N) * total;
    let e = 0;
    while (d > lens[e]) d -= lens[e++];
    const a = verts[e];
    const b = verts[(e + 1) % 10];
    const u = d / lens[e];
    pts.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]);
  }
  const terms: Term[] = [];
  for (let f = -64; f < 64; f++) {
    let re = 0;
    let im = 0;
    for (let k = 0; k < N; k++) {
      const a = (-2 * Math.PI * f * k) / N;
      re += pts[k][0] * Math.cos(a) - pts[k][1] * Math.sin(a);
      im += pts[k][0] * Math.sin(a) + pts[k][1] * Math.cos(a);
    }
    re /= N;
    im /= N;
    terms.push({ f, re, im, amp: Math.hypot(re, im) });
  }
  return terms.sort((a, b) => b.amp - a.amp);
})();
function starVec(i: number, phi: number): [number, number] {
  const t = STAR_TERMS[i];
  const c = Math.cos(t.f * phi);
  const s = Math.sin(t.f * phi);
  return [t.re * c - t.im * s, t.re * s + t.im * c];
}
function starTip(phi: number): [number, number] {
  let x = 0;
  let y = 0;
  for (let i = 0; i < STAR_TERMS.length; i++) {
    const v = starVec(i, phi);
    x += v[0];
    y += v[1];
  }
  return [x, y];
}
const STAR_PATH: [number, number][] = Array.from({ length: 721 }, (_, i) => starTip((i / 720) * 2 * Math.PI));

const RETUNE = voice.on(7, 'retune');
const PHI_SPEED = (2 * Math.PI) / 5.3; // one lap of the star in 5.3 s
const DRAW0 = voice.on(7, 'drawing');

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  const fade = (name: string, on: number, off: number | null, dIn = 0.45, dOut = 0.4) => {
    const ch = tl.channel(name, 0);
    tl.tween(ch, 1, { at: on, dur: dIn, ease: ease.enter });
    if (off != null) tl.tween(ch, 0, { at: off, dur: dOut, ease: ease.move });
    return ch;
  };

  // the paper's clock: real time, then a stop for the zoom, then on again
  tl.tween(clock, T_STOP, { at: 0, dur: T_STOP, ease: ease.linear });
  tl.tween(clock, T_FROZE, { at: T_STOP, dur: 1.2, ease: ease.enter });
  tl.tween(clock, T_FROZE + 0.4, { at: RESUME, dur: 1.2, ease: (u: number) => u * u * u });
  tl.tween(clock, T_FROZE + 0.4 + (D - RESUME - 1.2), { at: RESUME + 1.2, dur: D - RESUME - 1.2, ease: ease.linear });

  const intro = fade('intro', 0, null, 0.45);
  const lblArrow = fade('lblArrow', voice.on(0, 'arrow'), voice.end(1) + 0.15);
  const bracket = fade('bracket', voice.on(0, 'height') - 0.1, voice.end(1) + 0.2);
  const lblHeight = fade('lblHeight', voice.on(0, 'height') - 0.1, voice.end(1) + 0.2);
  const axis = fade('axis', UNROLL, null, 0.8);
  const lblSine = fade('lblSine', voice.on(1, 'sine'), voice.end(1) + 0.2);
  const lblFreq = fade('lblFreq', voice.on(1, 'One'), voice.end(1) + 0.2);
  const rowName = fade('rowName', voice.on(2, 'harmonics'), FLY[0] - 0.05, 0.45, 0.3);
  const rowNum = fade('rowNum', ROW_ON[0], FLY[0] - 0.05, 0.3, 0.3);
  const rowLong = fade('rowLong', voice.on(2, '1/n'), FLY[0] - 0.05, 0.45, 0.3);
  const rowFast = fade('rowFast', voice.on(2, 'times'), FLY[0] - 0.05, 0.4, 0.3);
  const lblAdd = fade('lblAdd', voice.on(3, 'Tip'), voice.end(4) + 0.2);
  const spec = fade('spec', voice.on(4, 'spectrum') - 0.1, null, 0.6);
  const barFly = tl.channel('barFly', 0);
  tl.tween(barFly, 1, { at: voice.on(4, 'One'), dur: 1.8, ease: ease.linear });
  const barNums = fade('barNums', voice.on(4, 'frequency'), null);
  const lblH = fade('lblH', voice.on(4, 'height'), null);
  const bigN = fade('bigN', ADD0, voice.on(6, 'sharpen') + 0.6);
  const tag25 = fade('tag25', voice.on(5, 'smaller'), null);
  const specOut = tl.channel('specOut', 0);
  tl.tween(specOut, 1, { at: voice.at(6) + 0.1, dur: 0.6, ease: ease.move });
  // the zoom into one jump
  tl.tween(cam, ZOOM, { at: voice.on(6, 'corners') - 0.1, dur: 1.4, ease: ease.move });
  const nx = tl.channel('nx', 25);
  tl.tween(nx, 75, { at: voice.on(6, 'sharpen'), dur: voice.end(6) - voice.on(6, 'sharpen'), ease: ease.linear });
  const plateau = fade('plateau', voice.on(6, 'corners') + 0.9, RESUME, 0.6, 0.4);
  const over = fade('over', voice.on(6, 'overshoot'), RESUME, 0.5, 0.4);
  const gibbs = fade('gibbs', voice.on(6, 'Gibbs'), RESUME, 0.4, 0.4);
  const pct = fade('pct', voice.on(6, 'nine') - 0.1, RESUME, 0.4, 0.4);
  const jump = fade('jump', voice.on(6, 'jump#2') - 0.1, RESUME, 0.4, 0.4);
  tl.tween(cam, CAMERA_HOME, { at: RESUME, dur: 1.3, ease: ease.move });
  // the star
  const waveOut = tl.channel('waveOut', 0);
  tl.tween(waveOut, 1, { at: RESUME + 0.1, dur: 1.2, ease: ease.move });
  const center = tl.channel('center', { x: CX, y: CY });
  tl.tween(center, STAR_C, { at: RESUME + 0.3, dur: 1.3, ease: ease.move });
  const retune = tl.channel('retune', 0);
  tl.tween(retune, 1, { at: RETUNE, dur: 1.5, ease: ease.move });
  const phi = tl.channel('phi', 0);
  tl.tween(phi, PHI_SPEED * (D - RETUNE), { at: RETUNE, dur: D - RETUNE, ease: ease.linear });
  const n128 = fade('n128', RETUNE, null, 0.5);
  // the target outline, shown on "drawing" and traced over in the next lap
  const ghost = fade('ghost', DRAW0 - 0.1, DRAW0 + 5.3, 0.4, 0.8);
  const lblRetune = fade('lblRetune', RETUNE + 0.2, voice.end(7) + 0.2);
  const ending = fade('ending', voice.on(8, 'Any'), null, 0.6);
  const ending2 = fade('ending2', voice.on(8, 'circles'), null, 0.6);
  const chainDim = tl.channel('chainDim', 0);
  tl.tween(chainDim, 1, { at: DRAW0 + 5.3, dur: 0.8, ease: ease.move });

  return {
    tl, cam, clock, intro, lblArrow, bracket, lblHeight, axis, lblSine, lblFreq, rowName, rowNum, rowLong, rowFast, lblAdd, spec,
    barFly, barNums, lblH, bigN, tag25, specOut, nx, plateau, over, gibbs, pct, jump, ghost, waveOut, center, retune, phi, n128, lblRetune,
    ending, ending2, chainDim,
  };
}
const scene = buildScene();

// ───────────────────────── render ─────────────────────────

const f1 = (v: number) => v.toFixed(1);

function extraWeights(nx: number): number[] {
  return EXTRA.map((n) => clamp((nx - n) / 2 + 1));
}

/** The wave: a sample of the tip's height for every point of paper still on the stage. */
function wavePath(c: number, xw: number[], dense: boolean, lo: number, hi: number): { d: string; fill: string; peak: [number, number] | null } {
  const tauMax = Math.min((X1 - X0) / V, c - UNROLL);
  if (tauMax <= 0) return { d: '', fill: '', peak: null };
  const xs: number[] = [];
  const xEnd = X0 + tauMax * V;
  if (dense) {
    for (let x = X0; x < XJ - 150; x += 2) xs.push(x);
    for (let x = XJ - 150; x < XJ + 60; x += 0.35) xs.push(x);
    for (let x = XJ + 60; x < xEnd; x += 2) xs.push(x);
  } else {
    for (let x = X0; x < xEnd; x += 2) xs.push(x);
  }
  xs.push(xEnd);
  const keep = xs.filter((x) => x >= lo && x <= hi);
  if (keep.length < 2) return { d: '', fill: '', peak: null };
  xs.length = 0;
  xs.push(...keep);
  let d = '';
  let peak: [number, number] | null = null;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const y = CY - R * sumAt(c - (x - X0) / V, xw);
    d += (i ? 'L' : 'M') + f1(x) + ',' + f1(y);
    if (dense && x > XJ - 60 && x < XJ && (!peak || y < peak[1])) peak = [x, y];
  }
  const fill = d + `L${f1(xs[xs.length - 1])},${CY}L${f1(xs[0])},${CY}Z`;
  return { d, fill, peak };
}

type Arm = { x1: number; y1: number; x2: number; y2: number; r: number; k: number };

export function Render({ s }: { s: SceneState }) {
  const c = s.get(scene.clock);
  const camS = s.get(scene.cam);
  const intro = s.get(scene.intro);
  const nx = s.get(scene.nx);
  const xw = extraWeights(nx);
  const retune = s.get(scene.retune);
  const phi = s.get(scene.phi);
  const cen = s.get(scene.center);
  const waveOut = s.get(scene.waveOut);
  const th = thetaAt(c);

  // the chain of arrows: the square-wave recipe, blending into the star's
  const sqVecs: [number, number][] = ODD.map((n, k) => {
    const w = weight(k, c);
    const L = (R / n) * w;
    return [L * Math.cos(n * th), -L * Math.sin(n * th)];
  });
  xw.forEach((w, j) => {
    if (w > 0) {
      const n = EXTRA[j];
      const L = (R / n) * w;
      sqVecs.push([L * Math.cos(n * th), -L * Math.sin(n * th)]);
    }
  });
  const nArms = retune > 0 ? STAR_TERMS.length : sqVecs.length;
  const arms: Arm[] = [];
  let px = cen.x;
  let py = cen.y;
  for (let i = 0; i < nArms; i++) {
    const a = sqVecs[i] ?? [0, 0];
    const b = retune > 0 ? starVec(i, phi) : [0, 0];
    const vx = lerp(a[0], b[0], retune);
    const vy = lerp(a[1], b[1], retune);
    const r = Math.hypot(vx, vy);
    arms.push({ x1: px, y1: py, x2: px + vx, y2: py + vy, r, k: i });
    px += vx;
    py += vy;
  }
  const tip: [number, number] = [px, py];

  // the three harmonics in their row, then flying onto the chain
  const flying = [1, 2, 3].map((k) => {
    const n = ODD[k];
    const appear = clamp((s.t - ROW_ON[k - 1]) / 0.5);
    const p = flyP(k, c);
    const target = arms[k] ?? arms[arms.length - 1];
    const cx = lerp(ROW_X[k - 1], target.x1, p);
    const cy = lerp(ROW_Y, target.y1, p);
    const L = R / n;
    return { n, k, appear, p, cx, cy, ex: cx + L * Math.cos(n * th), ey: cy - L * Math.sin(n * th), L };
  });

  const showWave = waveOut < 1;
  const dense = camS.k > 1.05;
  // only the part of the paper that is on the screen (the camera may be zoomed in)
  const lo = camS.x + (44 - 640) / camS.k;
  const hi = camS.x + (1236 - 640) / camS.k;
  const wave = showWave ? wavePath(c, xw, dense, lo, hi) : { d: '', fill: '', peak: null };
  const headY = CY - R * sumAt(c, xw);
  const axisO = s.get(scene.axis) * (1 - waveOut);

  const starO = retune;
  const chainDim = s.get(scene.chainDim);

  // the star's trace, from where the lap began when the voice said "drawing"
  const phiStart = PHI_SPEED * (DRAW0 - RETUNE);
  const drawn = clamp((phi - phiStart) / (2 * Math.PI));
  let trace = '';
  if (retune > 0 && drawn > 0) {
    const n = Math.max(2, Math.round(drawn * 720));
    const startI = Math.round(((phiStart / (2 * Math.PI)) % 1) * 720);
    for (let i = 0; i <= n; i++) {
      const p = STAR_PATH[(startI + i) % 720];
      trace += (i ? 'L' : 'M') + f1(STAR_C.x + p[0]) + ',' + f1(STAR_C.y + p[1]);
    }
    if (drawn >= 1) trace += 'Z';
  }

  // the spectrum
  const specO = s.get(scene.spec) * (1 - s.get(scene.specOut));
  const barFly = s.get(scene.barFly);

  // the Gibbs overlay lives in screen space: project stage points through the camera
  const proj = (x: number, y: number): [number, number] => [640 + camS.k * (x - camS.x), 360 + camS.k * (y - camS.y)];

  const nArrows = ODD.filter((_, k) => weight(k, c) > 0.5).length;
  const maxN = ODD[Math.max(0, nArrows - 1)];

  return (
    <g>
      <Camera {...camS}>
        <Pool x={cen.x} y={cen.y} r={R * 2.4} color={SKY} id={`${ID}-pool`} opacity={intro} />

        {/* the time axis under the wave, and the wave itself */}
        {showWave && (
          <g transform={`translate(${700 * waveOut} 0)`} opacity={1 - waveOut}>
            {axisO > 0 && (
              <line x1={X0} y1={CY} x2={X1} y2={CY} stroke={DIM} strokeOpacity={0.35 * axisO} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            )}
            {wave.d && (
              <g>
                <path d={wave.fill} fill={`url(#${ID}-fill)`} stroke="none" />
                <path d={wave.d} fill="none" stroke={SKY} strokeWidth={12} strokeOpacity={0.12} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <path d={wave.d} fill="none" stroke={SKY} strokeWidth={5} strokeOpacity={0.35} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <path d={wave.d} fill="none" stroke={SKY_HI} strokeWidth={2.4} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </g>
            )}
          </g>
        )}

        {/* the dotted line from the tip to the wave's head */}
        {showWave && retune === 0 && intro > 0 && (
          <g opacity={intro * (1 - waveOut)}>
            <line x1={tip[0]} y1={tip[1]} x2={X0} y2={headY} stroke={INK} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="3 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <circle cx={X0} cy={headY} r={5} fill={SKY_HI} />
          </g>
        )}

        {/* the height bracket */}
        {s.get(scene.bracket) > 0 && (
          <g opacity={s.get(scene.bracket)}>
            <line x1={455} y1={CY} x2={455} y2={headY} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
            <line x1={445} y1={CY} x2={465} y2={CY} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
            <line x1={445} y1={headY} x2={465} y2={headY} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
          </g>
        )}

        {/* the chain: circles first, arrows on top */}
        <g opacity={intro}>
          {arms.map((a) => {
            if (a.r < 1.2) return null;
            if (a.k >= 1 && a.k <= 3 && retune === 0 && flying[a.k - 1].p < 1) return null;
            const big = a.k === 0 && retune === 0;
            const rimO = retune > 0 ? lerp(0.55, 0.4, retune) * (1 - 0.35 * chainDim) : big ? 0.85 : 0.55;
            return (
              <circle
                key={`c${a.k}`}
                cx={a.x1}
                cy={a.y1}
                r={a.r}
                fill={big ? `url(#${ID}-disc)` : 'none'}
                stroke={SKY}
                strokeOpacity={rimO}
                strokeWidth={big ? 2.5 : 1.4}
              />
            );
          })}
          {retune > 0 ? (
            <polyline
              points={arms.map((a) => `${f1(a.x1)},${f1(a.y1)}`).join(' ') + ` ${f1(tip[0])},${f1(tip[1])}`}
              fill="none"
              stroke={INK}
              strokeOpacity={lerp(0.9, 0.55, chainDim)}
              strokeWidth={lerp(3, 1.8, retune)}
              strokeLinejoin="round"
            />
          ) : (
            arms.map((a) => {
              if (a.r < 0.8) return null;
              if (a.k >= 1 && a.k <= 3 && flying[a.k - 1].p < 1) return null;
              const w = clamp(2 + 5 * Math.sqrt(a.r / R), 2, 7);
              return <Spoke key={`a${a.k}`} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} width={w} />;
            })
          )}
          {retune > 0 && retune < 1 &&
            arms.slice(0, 13).map((a) => (
              <line key={`s${a.k}`} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} stroke={SKY} strokeWidth={4 * (1 - retune)} strokeLinecap="round" />
            ))}
        </g>

        {/* harmonics 3, 5, 7 in their row and in flight */}
        {retune === 0 &&
          flying.map((h) => {
            if (h.appear <= 0 || h.p >= 1) return null;
            const w = clamp(2 + 5 * Math.sqrt(h.L / R), 2, 7);
            return (
              <g key={`f${h.n}`} opacity={h.appear}>
                <circle cx={h.cx} cy={h.cy} r={h.L} fill={SKY} fillOpacity={0.06} stroke={SKY} strokeOpacity={0.75} strokeWidth={2} />
                <Spoke x1={h.cx} y1={h.cy} x2={h.ex} y2={h.ey} width={w} />
              </g>
            );
          })}

        {/* the target: the star the arrows are about to draw */}
        {s.get(scene.ghost) > 0 && (
          <path
            d={'M' + STAR_PATH.map((p) => `${f1(STAR_C.x + p[0])},${f1(STAR_C.y + p[1])}`).join('L') + 'Z'}
            fill="none"
            stroke={SKY_HI}
            strokeOpacity={0.5 * s.get(scene.ghost)}
            strokeWidth={2.5}
            strokeDasharray="6 9"
            strokeLinejoin="round"
          />
        )}

        {/* the star's outline, drawn by the tip */}
        {trace && (
          <g opacity={starO}>
            {drawn >= 1 && <path d={trace} fill={SKY} fillOpacity={0.1 * s.get(scene.chainDim)} stroke="none" />}
            <path d={trace} fill="none" stroke={SKY} strokeWidth={16} strokeOpacity={0.14} strokeLinejoin="round" strokeLinecap="round" />
            <path d={trace} fill="none" stroke={SKY} strokeWidth={7} strokeOpacity={0.4} strokeLinejoin="round" strokeLinecap="round" />
            <path d={trace} fill="none" stroke="#f0f9ff" strokeWidth={3.2} strokeLinejoin="round" strokeLinecap="round" />
          </g>
        )}
        {retune > 0 && <circle cx={tip[0]} cy={tip[1]} r={6} fill={INK} opacity={retune} />}

        <defs>
          <radialGradient id={`${ID}-disc`} cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor={SKY} stopOpacity={0.22} />
            <stop offset="70%" stopColor={SKY} stopOpacity={0.07} />
            <stop offset="100%" stopColor={SKY} stopOpacity={0.02} />
          </radialGradient>
          <linearGradient id={`${ID}-fill`} gradientUnits="userSpaceOnUse" x1="0" y1={CY - R} x2="0" y2={CY + R}>
            <stop offset="0%" stopColor={SKY} stopOpacity={0.5} />
            <stop offset="50%" stopColor={SKY} stopOpacity={0.06} />
            <stop offset="100%" stopColor={SKY} stopOpacity={0.5} />
          </linearGradient>
          <linearGradient id={`${ID}-bar`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={SKY} stopOpacity={0.55} />
            <stop offset="100%" stopColor={SKY_HI} stopOpacity={1} />
          </linearGradient>
        </defs>

        {/* the spectrum: one bar per arrow, frequency n along, height 1/n */}
        {specO > 0 && (
          <g opacity={specO}>
            <line x1={SPX(1) - 24} y1={BASE} x2={SPX(25) + 20} y2={BASE} stroke={DIM} strokeOpacity={0.7} strokeWidth={2} />
            {ODD.map((n, k) => {
              let h = 0;
              if (k < 4) h = clamp((barFly * 4.6 - k) / 1.6);
              else h = weight(k, c);
              if (h <= 0) return null;
              const full = SH / n;
              if (k < 4 && h < 1) {
                // the arrow itself flies over and stands up as the bar
                const a = arms[k];
                const u = ease.move(h);
                const x1 = lerp(a.x1, SPX(n), u);
                const y1 = lerp(a.y1, BASE, u);
                const x2 = lerp(a.x2, SPX(n), u);
                const y2 = lerp(a.y2, BASE - full, u);
                return <line key={n} x1={x1} y1={y1} x2={x2} y2={y2} stroke={SKY_HI} strokeWidth={lerp(6, 14, u)} strokeLinecap={u < 0.9 ? 'round' : 'butt'} />;
              }
              return <rect key={n} x={SPX(n) - 7} y={BASE - full * h} width={14} height={full * h} fill={`url(#${ID}-bar)`} />;
            })}
            {[1, 3, 5, 7].map((n) => (
              <Label key={n} x={SPX(n)} y={BASE - SH / n - 20} size={22} color={SKY_HI} opacity={s.get(scene.barNums)}>
                {n}
              </Label>
            ))}
            <Label x={1210} y={86} size={34} anchor="end" opacity={s.get(scene.spec)}>
              spectrum
            </Label>
            <Label x={1210} y={124} size={26} anchor="end" color={DIM} opacity={s.get(scene.lblH)}>
              height = 1/n
            </Label>
            <Label x={SPX(25)} y={BASE - SH / 25 - 22} size={24} color={SKY_HI} opacity={s.get(scene.tag25)}>
              1/25
            </Label>
          </g>
        )}
      </Camera>

      {/* ── words, in stage space ── */}
      <Label x={CX} y={170} size={32} opacity={s.get(scene.lblArrow)}>
        one arrow
      </Label>
      <Label x={CX} y={170} size={32} opacity={s.get(scene.lblAdd)}>
        add the arrows
      </Label>
      <Label x={472} y={(CY + headY) / 2} size={28} anchor="start" color={AMBER} opacity={s.get(scene.lblHeight)}>
        height
      </Label>
      <Label x={915} y={160} size={36} color={SKY_HI} opacity={s.get(scene.lblSine)}>
        sine wave
      </Label>
      <Label x={915} y={104} size={28} opacity={s.get(scene.lblFreq)}>
        one circle = one frequency
      </Label>

      {/* the row's tags: the harmonic's number on its word, then how long and how fast */}
      <Label x={845} y={56} size={30} color={DIM} opacity={s.get(scene.rowName)}>
        harmonics
      </Label>
      {flying.map((h, i) => {
        const x = ROW_X[i] + h.L + 16;
        const o = h.appear;
        return (
          <g key={`t${h.n}`}>
            <Label x={x} y={ROW_Y - 16} size={26} weight={700} color={SKY_HI} anchor="start" opacity={o * s.get(scene.rowNum)}>
              {h.n}
            </Label>
            <Label x={x + 16} y={ROW_Y - 16} size={26} weight={700} color={SKY_HI} anchor="start" opacity={o * s.get(scene.rowFast)}>
              × as fast
            </Label>
            <Label x={x} y={ROW_Y + 18} size={24} anchor="start" opacity={o * s.get(scene.rowLong)}>
              {`1/${h.n} as long`}
            </Label>
          </g>
        );
      })}

      <BigNumber x={CX} y={94} value={`n = ${maxN}`} name={`${nArrows} arrows`} opacity={s.get(scene.bigN)} />

      {/* the Gibbs bump, measured */}
      {s.get(scene.plateau) > 0 && (() => {
        const o = s.get(scene.plateau);
        const [ax, ay] = proj(XJ - 75, PLATEAU);
        const [bx] = proj(XJ - 5, PLATEAU);
        const pk = wave.peak;
        const [pxs, pys] = pk ? proj(pk[0], pk[1]) : [bx, ay];
        const bxk = pxs + 0; // bracket stands at the peak
        const oo = s.get(scene.over);
        return (
          <g>
            <line x1={40} y1={ay} x2={1240} y2={ay} stroke={INK} strokeOpacity={0.55 * o} strokeWidth={2} strokeDasharray="10 9" />
            <Label x={ax - 60} y={ay + 44} size={24} color={DIM} opacity={o} anchor="end">
              square wave's level
            </Label>
            {oo > 0 && (
              <g opacity={oo}>
                <line x1={bxk - 34} y1={pys} x2={bxk + 4} y2={pys} stroke={ROSE} strokeWidth={3} />
                <line x1={bxk - 26} y1={pys} x2={bxk - 26} y2={ay} stroke={ROSE} strokeWidth={4} />
                <line x1={bxk - 34} y1={ay} x2={bxk - 18} y2={ay} stroke={ROSE} strokeWidth={3} />
                <circle cx={pxs} cy={pys} r={7} fill={ROSE} />
                <Label x={bxk - 40} y={pys - 34} size={32} anchor="end" color={ROSE}>
                  overshoot
                </Label>
              </g>
            )}
            <Label x={bxk - 212} y={pys - 34} size={32} weight={700} anchor="end" color={ROSE} opacity={s.get(scene.gibbs)}>
              Gibbs
            </Label>
            {s.get(scene.jump) > 0 && (() => {
              const [jx, jt] = proj(XJ + 26, PLATEAU);
              const [, jb] = proj(XJ + 26, TROUGH);
              const jo = s.get(scene.jump);
              return (
                <g opacity={jo}>
                  <line x1={jx} y1={jt} x2={jx} y2={jb} stroke={INK} strokeOpacity={0.8} strokeWidth={3} />
                  <line x1={jx - 9} y1={jt} x2={jx + 9} y2={jt} stroke={INK} strokeOpacity={0.8} strokeWidth={3} />
                  <line x1={jx - 9} y1={jb} x2={jx + 9} y2={jb} stroke={INK} strokeOpacity={0.8} strokeWidth={3} />
                  <Label x={jx + 18} y={(jt + jb) / 2} size={28} anchor="start" opacity={1}>
                    jump
                  </Label>
                </g>
              );
            })()}
            <Label x={pxs + 40} y={pys - 34} size={32} weight={700} anchor="start" color={ROSE} opacity={s.get(scene.pct)}>
              ≈ 9% of the jump
            </Label>
          </g>
        );
      })()}

      {/* the star's numbers and words */}
      <BigNumber x={205} y={270} value="128" name="circles" opacity={s.get(scene.n128)} />
      <Label x={1065} y={270} size={28} color={DIM} opacity={s.get(scene.lblRetune)}>
        same arrows,
      </Label>
      <Label x={1065} y={308} size={28} color={DIM} opacity={s.get(scene.lblRetune)}>
        new sizes and speeds
      </Label>
      <Label x={1065} y={262} size={34} opacity={s.get(scene.ending)}>
        any drawing =
      </Label>
      <Label x={1065} y={306} size={34} color={SKY_HI} opacity={s.get(scene.ending2)}>
        circles on circles
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
