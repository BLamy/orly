// Graph Learning, chapter 3: the ten nodes leave the graph and land on a feature plane as dots. Layer after layer of
// neighbour averaging pulls each cluster tight and the two clusters together; the gap between them is 0.59 of its
// start after 8 layers and 0.36 after 16, and the curve of that gap against depth is over-smoothing.
import { MathLabel, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  BLUE,
  BLUE_LIT,
  BRIDGE,
  CORAL,
  CORAL_LIT,
  CastDefs,
  DIM,
  Disc,
  EDGE,
  EDGES,
  EdgeLine,
  GOOD,
  GREY,
  INK,
  Label,
  N,
  NB,
  Pool,
  at,
  blip,
  clamp01,
  drift,
  lerp,
  mix,
  rgba,
  span,
  stag,
  win,
} from './cast';
import type { Place } from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;
const UID = 'explained-graphs-3';
type P = [number, number];

// ── the example's own computation ──────────────────────────────────────────
// Made-up starting features (red share, blue share): community A near (0.8, 0.2), B near (0.2, 0.8); each node nudged
// by at most 0.12 in either coordinate, the bridge nodes leaning a little toward the other side.
const LEAN = [-0.026, -0.099, -0.099, -0.026, 0.249, -0.14, 0.031, 0.031, 0.071, 0.007];
const X0: P[] = (() => {
  const r = mulberry32(2498);
  return Array.from({ length: N }, (_, i): P => {
    const c: P = i < 5 ? [0.8, 0.2] : [0.2, 0.8];
    const l = (0.6 * LEAN[i] * 0.8485) / Math.SQRT2;
    const p = (r() * 2 - 1) * 0.07;
    const q = (r() * 2 - 1) * 0.07;
    return [c[0] - l + p, c[1] + l + q];
  });
})();
// one layer: every feature becomes the average of itself and its neighbours, the rule of chapter 2
const step = (h: P[]): P[] =>
  h.map((_, i): P => {
    const ids = [i, ...NB[i]];
    return [ids.reduce((a, j) => a + h[j][0], 0) / ids.length, ids.reduce((a, j) => a + h[j][1], 0) / ids.length];
  });
const MAXL = 60;
const XS: P[][] = [X0];
for (let k = 1; k <= MAXL; k++) XS.push(step(XS[k - 1]));
const mean = (h: P[], lo: number): P => [h.slice(lo, lo + 5).reduce((a, q) => a + q[0], 0) / 5, h.slice(lo, lo + 5).reduce((a, q) => a + q[1], 0) / 5];
const gapOf = (h: P[]) => {
  const a = mean(h, 0);
  const b = mean(h, 5);
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
};
// how far the nodes of a community lie from their own centre, the two bridge nodes left out
const spreadOf = (h: P[]) => [[0, 1, 2, 3], [6, 7, 8, 9]].reduce((sum, ids) => {
  const c = [0, 1].map((k) => ids.reduce((a, i) => a + h[i][k], 0) / ids.length);
  return sum + Math.sqrt(ids.reduce((a, i) => a + (h[i][0] - c[0]) ** 2 + (h[i][1] - c[1]) ** 2, 0) / ids.length);
}, 0);
const SPREAD = XS.map((h) => spreadOf(h) / spreadOf(X0)); // 1.00 … 0.30 at 4 … 0.23 at 8
const G0 = gapOf(X0);
const GAP = XS.map((h) => gapOf(h) / G0); // 1.00 … 0.59 at 8 … 0.36 at 16
const featAt = (d: number): P[] => {
  const k = Math.min(MAXL - 1, Math.floor(d));
  const u = clamp01(d - k);
  return XS[k].map((q, i): P => [lerp(q[0], XS[k + 1][i][0], u), lerp(q[1], XS[k + 1][i][1], u)]);
};
const gapAt = (d: number) => {
  const k = Math.min(MAXL - 1, Math.floor(d));
  return lerp(GAP[k], GAP[k + 1], clamp01(d - k));
};

// the two-layer state from chapter 2, for the opening graph
const H0 = Array.from({ length: N }, (_, i) => (i < 5 ? 1 : 0));
const avgSelf = (h: number[]) => h.map((_, i) => [i, ...NB[i]].reduce((a, j) => a + h[j], 0) / (NB[i].length + 1));
const H2 = avgSelf(avgSelf(H0));

// ── when ───────────────────────────────────────────────────────────────────
const tOneHop = voice.on(0, 'one hop');
const tMore = voice.on(0, 'more layers');
const tPile = voice.on(0, 'pile them up');
const tFar = voice.on(0, 'travel far');
const tDots = voice.at(1);
const tClusters = voice.on(1, 'two clean clusters');
const tPersonality = voice.on(1, 'own personality');
const tApply = voice.at(2);
const tNoOwn = voice.on(2, 'the same average');
const tBecomes = voice.on(2, 'every feature becomes');
const tTighten = voice.on(2, 'tighten');
const tDrift = voice.on(2, 'drift toward');
const tKeep = voice.on(3, 'keep stacking');
const tFour = voice.on(3, 'four layers');
const tGone = voice.on(3, 'personalities are fading');
const tClones = voice.on(3, 'the spread inside');
const tEight = voice.on(4, 'by eight layers');
const tHalved = voice.on(4, 'six tenths');
const tSixteen = voice.on(4, 'by sixteen');
const tQuarter = voice.on(4, 'a third');
const tGray = voice.on(4, 'one gray dot');
const tOver = voice.on(5, 'over-smoothing');
const tPlot = voice.on(5, 'plot the separation');
const tDepth = voice.on(5, 'against depth');
const tDecays = voice.on(5, 'decays');
const tMath = voice.on(6, 'the math itself');
const tContraction = voice.on(6, 'averaging is a contraction');
const tForever = voice.on(6, 'apply it forever');
const tEveryStart = voice.on(6, 'every starting point');
const tBlend = voice.on(6, 'same fixed blend');
const tNoBuy = voice.on(7, "more layers don't buy");
const tPulls = voice.on(7, 'averaging pulls');
const tOneValue = voice.on(7, 'one value');
const tPast = voice.on(7, 'with enough layers');
const tPaper = voice.on(8, 'graph convolution');
const tTwoThree = voice.on(8, 'two or three layers');
const tResidual = voice.on(8, 'plain residual');
const tKeepIn = voice.on(8, 'keeping the input');
const tReach = voice.on(9, 'depth is reach');
const tIdentity = voice.on(9, 'identity');
const tForget = voice.on(9, 'without forgetting');

// depth over time: [start, to, duration]
const DEPTH_KEYS: [number, number, number][] = [
  [tBecomes + 0.2, 1, 2.2],
  [tKeep + 0.2, 2, 0.6],
  [tKeep + 0.9, 3, 0.6],
  [tKeep + 1.6, 4, 0.6],
  [tEight, 8, 0.9],
  [tSixteen, 16, 1.2],
  [tForever, MAXL, 2.6],
  [tTwoThree, 2, 1.6],
];
function depthAt(T: number): number {
  let d = 0;
  for (const [t0, to, dur] of DEPTH_KEYS) {
    if (T <= t0) break;
    const u = clamp01((T - t0) / dur);
    d = lerp(d, to, to === MAXL ? 1 - Math.pow(1 - u, 2.2) : ease.move(u));
  }
  return d;
}

// ── where ──────────────────────────────────────────────────────────────────
interface Plane {
  x: number;
  y: number;
  s: number;
}
const PLANE_A: Plane = { x: 236, y: 80, s: 436 };
const PLANE_B: Plane = { x: 70, y: 112, s: 360 };
const GRAPH: Place = { cx: 520, cy: 300, s: 470 };
// chart (lines 5–9)
const CX0 = 676;
const CX1 = 1176;
const CY0 = 462;
const CYS = 300; // pixels per 1.0 of separation
const chx = (k: number) => CX0 + (k / 16) * (CX1 - CX0);
const chy = (g: number) => CY0 - g * CYS;
// bars before the chart: start, 8 layers, 16 layers
const BAR_X = 820;
const BAR_W = 340;
const BARS: { k: number; y: number; label: string }[] = [
  { k: 0, y: 290, label: 'start' },
  { k: 8, y: 362, label: '8 layers' },
  { k: 16, y: 434, label: '16 layers' },
];

// sketches (no numbers): plain residual blurs slower; keeping the input stays apart
const RESID = (k: number) => Math.pow(0.957, k);
const KEEPIN = (k: number) => 0.8 + 0.2 * Math.exp(-k / 2.5);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** colour of a dot from where it sits: full community colour at its start, grey in the middle */
function dotColor(q: P): string {
  const t = (q[0] - q[1] + 1) / 2; // 0.8 for A at the start, 0.2 for B
  return t >= 0.5 ? mix(GREY, CORAL, clamp01((t - 0.5) / 0.3)) : mix(GREY, BLUE, clamp01((0.5 - t) / 0.3));
}

function ellipse(pts: P[]): { cx: number; cy: number; rx: number; ry: number; ang: number } {
  const n = pts.length;
  const cx = pts.reduce((a, q) => a + q[0], 0) / n;
  const cy = pts.reduce((a, q) => a + q[1], 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const q of pts) {
    sxx += (q[0] - cx) ** 2;
    syy += (q[1] - cy) ** 2;
    sxy += (q[0] - cx) * (q[1] - cy);
  }
  sxx /= n;
  syy /= n;
  sxy /= n;
  const tr = sxx + syy;
  const det = sxx * syy - sxy * sxy;
  const l1 = tr / 2 + Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const l2 = tr / 2 - Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const ang = Math.atan2(l1 - sxx, sxy || 1e-9);
  return { cx, cy, rx: 2 * Math.sqrt(Math.max(l1, 0)), ry: 2 * Math.sqrt(Math.max(l2, 0)), ang };
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const d = depthAt(T);
  const feats = featAt(d);

  // plane placement
  const toLeft = win(T, tPlot, 1.3, ease.move);
  const pl: Plane = { x: lerp(PLANE_A.x, PLANE_B.x, toLeft), y: lerp(PLANE_A.y, PLANE_B.y, toLeft), s: lerp(PLANE_A.s, PLANE_B.s, toLeft) };
  const fx = (blue: number) => pl.x + blue * pl.s;
  const fy = (red: number) => pl.y + (1 - red) * pl.s;
  const planeIn = win(T, tDots - 0.1, 1.0, ease.move);
  const fly = win(T, tDots, 1.4, ease.move);
  const graphO = 1 - win(T, tDots + 0.2, 0.8);

  // graph positions (opening)
  const gpos = (i: number): P => {
    const g = at(i, GRAPH);
    const dd = drift(i, T, 2.5);
    return [g[0] + dd[0], g[1] + dd[1]];
  };
  const dotPos = (i: number): P => {
    const q = feats[i];
    const w = drift(i, T, 1.6);
    const amp = 0.45 + 0.55 * (1 - clamp01(d / 8));
    const p: P = [fx(q[1]) + w[0] * amp, fy(q[0]) + w[1] * amp];
    if (fly >= 1) return p;
    const g = gpos(i);
    const u = stag(fly, i, N, 4);
    return [lerp(g[0], p[0], u), lerp(g[1], p[1], u) - Math.sin(Math.PI * u) * 40];
  };

  const plates = Math.max(span(T, tMore, tDots + 0.3, 0.5, 0.6), 0);
  const nPlates = Math.round(1 + 7 * clamp01((T - tPile) / 1.0)) * (T > tMore ? 1 : 0);
  const hopGlow = span(T, tOneHop, tMore, 0.5, 0.5);
  const farGlow = span(T, tFar, tDots + 0.2, 0.4, 0.5);

  const halos = win(T, tClusters, 0.8);
  const spokes = span(T, tPersonality, tGone + 0.6, 0.5, 0.7);
  const gapLine = win(T, tApply, 0.6) * (1 - win(T, tForever, 1.0));
  const noOwn = span(T, tNoOwn, tClones - 0.1, 0.5, 0.4);
  const avgEdges = span(T, tBecomes, tBecomes + 3.0, 0.4, 0.6);
  const counterO = span(T, tApply, D + 1, 0.5, 0.5) * (1 - toLeft);
  const barsO = 1 - toLeft;
  const morph = win(T, tPlot + 0.3, 1.4, ease.move);
  const chartO = win(T, tPlot + 0.2, 0.8);
  const curve = win(T, tDepth, 1.6, ease.draw);
  const overLbl = span(T, tOver, tMath - 0.2, 0.5, 0.5);
  const formula = span(T, tMath, voice.end(6) + 0.6, 0.6, 0.6);
  const ring = span(T, tContraction, tNoBuy, 0.6, 0.6);
  const ghosts = span(T, tEveryStart, tTwoThree, 0.6, 0.6);
  const oneVal = span(T, tBlend, tTwoThree, 0.5, 0.5);
  const oneValTxt = span(T, tBlend, tOneValue - 0.1, 0.5, 0.4);
  const noBuy = span(T, tNoBuy, voice.end(7) + 0.5, 0.5, 0.5);
  const pullLbl = span(T, tOneValue, tTwoThree, 0.5, 0.5);
  const erase = span(T, tPast, tTwoThree, 0.7, 0.6);
  const band = win(T, tTwoThree, 0.6);
  const resid = win(T, tResidual, 1.2, ease.draw);
  const keepin = win(T, tKeepIn, 1.2, ease.draw);
  const reachLbl = win(T, tReach, 0.6);
  const identLbl = win(T, tIdentity, 0.6);
  const loops = win(T, tForget, 0.8);
  const grey = win(T, tGray, 0.8);

  const layerTxt = d > 16.6 ? 'many layers' : `layer ${Math.round(d)}`;
  const g = gapAt(d);

  // cluster means and ellipses
  const ptsA = Array.from({ length: 5 }, (_, i) => dotPos(i));
  const ptsB = Array.from({ length: 5 }, (_, i) => dotPos(i + 5));
  const mA: P = [ptsA.reduce((a, q) => a + q[0], 0) / 5, ptsA.reduce((a, q) => a + q[1], 0) / 5];
  const mB: P = [ptsB.reduce((a, q) => a + q[0], 0) / 5, ptsB.reduce((a, q) => a + q[1], 0) / 5];

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-plane`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={CORAL} stopOpacity={0.16} />
          <stop offset="0.5" stopColor={GREY} stopOpacity={0.04} />
          <stop offset="1" stopColor={BLUE} stopOpacity={0.16} />
        </linearGradient>
      </defs>
      <Pool uid={UID} x={640} y={300} rx={700} ry={420} />

      {/* ── opening: the graph, and a stack of layers ── */}
      {graphO > 0.01 && (
        <g opacity={graphO}>
          {EDGES.map(([a, b], k) => {
            const near4 = a === 4 || b === 4 ? hopGlow : 0;
            const far = farGlow * clamp01((T - tFar) * 2.2 - Math.min(Math.abs(a - 4.5), Math.abs(b - 4.5)) * 0.35);
            return (
              <g key={k}>
                <EdgeLine a={gpos(a)} b={gpos(b)} color={mix(CORAL_LIT, BLUE_LIT, 0.5)} width={18} opacity={0.3 * Math.max(near4, far)} />
                <EdgeLine a={gpos(a)} b={gpos(b)} color={k === BRIDGE ? AMBER : EDGE} width={k === BRIDGE ? 7 : 3.2} opacity={0.75} />
              </g>
            );
          })}
        </g>
      )}
      {plates > 0.01 && (
        <g opacity={plates}>
          {Array.from({ length: nPlates }, (_, k) => {
            const y = 470 - k * 34;
            return (
              <g key={k}>
                <path d={`M 1010 ${y} L 1150 ${y} L 1200 ${y - 26} L 1060 ${y - 26} Z`} fill={rgba('#7f93c4', 0.18)} stroke="#a9b8d8" strokeWidth={1.8} />
              </g>
            );
          })}
          <Label x={1105} y={505} size={28}>
            {`${nPlates} layer${nPlates === 1 ? '' : 's'}`}
          </Label>
          <Label x={1075} y={150} size={28} opacity={win(T, tPile, 0.5)}>
            more layers = more reach?
          </Label>
        </g>
      )}

      {/* ── the feature plane ── */}
      {planeIn > 0.01 && (
        <g opacity={planeIn}>
          <rect x={pl.x} y={pl.y} width={pl.s} height={pl.s} rx={6} fill={`url(#${UID}-plane)`} stroke={rgba('#a9b8d8', 0.45)} strokeWidth={1.5} />
          {[0.25, 0.5, 0.75].map((v) => (
            <g key={v}>
              <line x1={fx(v)} y1={pl.y} x2={fx(v)} y2={pl.y + pl.s} stroke="#a9b8d8" strokeWidth={1} opacity={0.12} />
              <line x1={pl.x} y1={fy(v)} x2={pl.x + pl.s} y2={fy(v)} stroke="#a9b8d8" strokeWidth={1} opacity={0.12} />
            </g>
          ))}
          <Label x={pl.x + pl.s / 2} y={pl.y + pl.s + 34} size={24} color={BLUE_LIT} weight={600}>
            blue share →
          </Label>
          <g transform={`translate(${pl.x - 18}, ${pl.y + pl.s / 2}) rotate(-90)`}>
            <Label x={0} y={0} size={24} color={CORAL_LIT} weight={600}>
              red share →
            </Label>
          </g>
        </g>
      )}

      {/* halos around each community */}
      {halos > 0.01 && fly >= 1 &&
        [ptsA, ptsB].map((pts, c) => {
          const e = ellipse(pts);
          const col = dotColor(feats[c === 0 ? 0 : 5]);
          const pad = 26;
          return (
            <ellipse
              key={c}
              cx={e.cx}
              cy={e.cy}
              rx={e.rx + pad}
              ry={e.ry + pad}
              transform={`rotate(${(e.ang * 180) / Math.PI} ${e.cx} ${e.cy})`}
              fill={rgba(col, 0.14)}
              stroke={rgba(col, 0.55)}
              strokeWidth={2}
              opacity={halos * (1 - oneVal)}
            />
          );
        })}

      {/* personality: a spoke from each dot to its cluster's centre */}
      {spokes > 0.01 &&
        Array.from({ length: N }, (_, i) => {
          const m = i < 5 ? mA : mB;
          const p = dotPos(i);
          return <line key={`sp${i}`} x1={m[0]} y1={m[1]} x2={p[0]} y2={p[1]} stroke={INK} strokeWidth={2} opacity={0.5 * spokes} />;
        })}

      {/* edges in feature space while the averaging is described */}
      {avgEdges > 0.01 &&
        EDGES.map(([a, b], k) => <EdgeLine key={`fe${k}`} a={dotPos(a)} b={dotPos(b)} color={k === BRIDGE ? AMBER : '#c9d3e3'} width={2} opacity={0.45 * avgEdges} />)}

      {/* the contraction ring */}
      {ring > 0.01 &&
        (() => {
          const all = Array.from({ length: N }, (_, i) => dotPos(i));
          const cx = all.reduce((a, q) => a + q[0], 0) / N;
          const cy = all.reduce((a, q) => a + q[1], 0) / N;
          const r = Math.max(...all.map((q) => Math.hypot(q[0] - cx, q[1] - cy))) + 26;
          return (
            <g opacity={ring}>
              <circle cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="7 6" strokeDashoffset={-T * 10} />
              <Label x={cx} y={cy - r - 14} size={26}>
                contraction
              </Label>
            </g>
          );
        })()}

      {/* every starting point lands on the same blend */}
      {ghosts > 0.01 &&
        X0.map((q, i) => {
          const sx = fx(q[1]);
          const sy = fy(q[0]);
          const p = dotPos(i);
          return (
            <g key={`gh${i}`} opacity={ghosts}>
              <line x1={sx} y1={sy} x2={p[0]} y2={p[1]} stroke={i < 5 ? CORAL_LIT : BLUE_LIT} strokeWidth={2} strokeDasharray="4 5" strokeDashoffset={-T * 12} opacity={0.7} />
              <circle cx={sx} cy={sy} r={9} fill="none" stroke={i < 5 ? CORAL_LIT : BLUE_LIT} strokeWidth={2} />
            </g>
          );
        })}

      {/* the gap between the two community centres */}
      {gapLine > 0.01 && fly >= 1 && (
        <g opacity={gapLine}>
          <line x1={mA[0]} y1={mA[1]} x2={mB[0]} y2={mB[1]} stroke="#ffffff" strokeWidth={3} strokeDasharray="3 8" strokeLinecap="round" />
          <Label x={(mA[0] + mB[0]) / 2 + 26} y={(mA[1] + mB[1]) / 2 - 18} size={26} anchor="start" opacity={1 - toLeft}>
            gap
          </Label>
        </g>
      )}

      {/* the dots */}
      {Array.from({ length: N }, (_, i) => {
          const p = dotPos(i);
          const col = fly < 1 ? mix(i < 5 ? CORAL : BLUE, dotColor(feats[i]), fly) : dotColor(feats[i]);
          const r = lerp(GRAPH.s * 0.068, 15, fly);
          const pie = fly < 0.35;
          return <Disc key={i} uid={UID} x={p[0]} y={p[1]} r={r} fill={col} red={pie ? H2[i] : undefined} glow={blip(T, tDots + 0.1 * i, 1.0) * 0.7 + grey * (0.3 + 0.25 * Math.sin(T * 2.2 + i))} glowColor={col} label={fly < 0.35 ? String(i) : undefined} />;
        })}
      {/* identity: a short loop from each dot back to where it started */}
      {loops > 0.01 &&
        X0.map((q, i) => {
          const sx = fx(q[1]);
          const sy = fy(q[0]);
          const p = dotPos(i);
          const mx = (sx + p[0]) / 2 + (sy - p[1]) * 0.35;
          const my = (sy + p[1]) / 2 - (sx - p[0]) * 0.35;
          return (
            <g key={`lp${i}`} opacity={loops}>
              <path d={`M ${p[0]} ${p[1]} Q ${mx} ${my} ${sx} ${sy}`} fill="none" stroke={GOOD} strokeWidth={2.5} strokeDasharray="5 5" strokeDashoffset={-T * 14} />
              <circle cx={sx} cy={sy} r={6} fill={GOOD} />
            </g>
          );
        })}

      {/* ── labels on the plane ── */}
      <Label x={pl.x + pl.s / 2} y={pl.y - 22} size={26} opacity={span(T, tDots + 0.4, tApply, 0.5, 0.5)}>
        dot = one node's feature vector
      </Label>
      <Label x={pl.x + pl.s / 2} y={pl.y - 22} size={26} opacity={noOwn}>
        itself + its neighbors, averaged
      </Label>
      <Label x={pl.x + pl.s / 2} y={pl.y + pl.s + 66} size={22} color={DIM} weight={500} opacity={win(T, tDots + 0.6, 0.5)}>
        an example: made-up starting values
      </Label>
      <Label x={pl.x + pl.s / 2} y={pl.y - 22} size={26} opacity={span(T, tClones + 0.3, tGray - 0.1, 0.5, 0.4)}>
        {`spread inside, bridge nodes aside: ${lerp(SPREAD[Math.floor(d)], SPREAD[Math.min(MAXL, Math.floor(d) + 1)], d - Math.floor(d)).toFixed(2)}×`}
      </Label>
      <Label x={pl.x + pl.s / 2} y={pl.y - 22} size={26} color={INK} opacity={span(T, tGray + 0.3, tOver - 0.15, 0.4, 0.3)}>
        dissolving toward grey
      </Label>

      {/* ── layer counter and the three gap bars ── */}
      <Label x={990} y={190} size={84} weight={700} opacity={counterO}>
        {layerTxt}
      </Label>
      {BARS.map((b, k) => {
        const shown = k === 0 ? win(T, tApply + 0.3, 0.6) : k === 1 ? win(T, tHalved, 0.6) : win(T, tQuarter, 0.6);
        if (shown <= 0.01) return null;
        const val = GAP[b.k];
        // the bar morphs into a column of the chart
        const x = lerp(BAR_X, chx(b.k) - 9, morph);
        const y = lerp(b.y - 13, chy(val), morph);
        const w = lerp(BAR_W * val * shown, 18, morph);
        const h = lerp(26, CY0 - chy(val), morph);
        const col = k === 0 ? '#c9d3e3' : k === 1 ? mix(GREY, '#c9d3e3', 0.5) : GREY;
        return (
          <g key={k}>
            <rect x={x} y={y} width={w} height={h} rx={5} fill={col} opacity={0.9 * (k === 0 ? 0.85 : 1)} />
            <Label x={lerp(BAR_X - 14, chx(b.k) - 14, morph)} y={lerp(b.y + 9, chy(val) - 12, morph)} size={24} anchor="end" color={DIM} opacity={barsO}>
              {b.label}
            </Label>
            {k > 0 && (
              <Label x={lerp(BAR_X + BAR_W * val + 14, chx(b.k) - 8, morph)} y={lerp(b.y + 11, chy(val) - 30, morph)} size={34} weight={700} anchor={morph > 0.5 ? 'middle' : 'start'} opacity={1 - win(T, tResidual - 0.3, 0.4)}>
                {`${val.toFixed(2)}×`}
              </Label>
            )}
          </g>
        );
      })}
      <Label x={BAR_X + BAR_W / 2} y={246} size={26} color={DIM} opacity={win(T, tApply + 0.3, 0.6) * barsO}>
        gap between communities
      </Label>

      {/* ── the chart ── */}
      {chartO > 0.01 && (
        <g opacity={chartO}>
          {/* erased stretch */}
          <rect x={chx(3)} y={chy(1.1)} width={chx(16) - chx(3)} height={CY0 - chy(1.1)} fill="#000" opacity={0.25 * erase} />
          {/* the best depth */}
          <rect x={chx(2) - 4} y={CY0 + 5} width={chx(3) - chx(2) + 8} height={9} rx={4} fill={GOOD} opacity={band} />
          <line x1={CX0} y1={CY0} x2={CX1 + 10} y2={CY0} stroke="#a9b8d8" strokeWidth={2} />
          <line x1={CX0} y1={CY0} x2={CX0} y2={chy(1.1)} stroke="#a9b8d8" strokeWidth={2} />
          {[0, 16].map((k) => (
            <Label key={k} x={chx(k)} y={CY0 + 30} size={22} color={DIM} weight={600}>
              {String(k)}
            </Label>
          ))}
          <Label x={(CX0 + CX1) / 2} y={CY0 + 62} size={24} color={mix(DIM, '#ffffff', reachLbl)}>
            {reachLbl > 0.5 ? 'layers = reach →' : 'layers →'}
          </Label>
          <g transform={`translate(${CX0 - 22}, ${chy(0.55)}) rotate(-90)`}>
            <Label x={0} y={0} size={24} color={mix(DIM, '#ffffff', identLbl)}>
              {identLbl > 0.5 ? 'gap = identity →' : 'gap →'}
            </Label>
          </g>
          {/* the measured curve: one point per layer */}
          <polyline
            points={GAP.slice(0, 17)
              .map((v, k) => `${chx(k)},${chy(v)}`)
              .join(' ')}
            fill="none"
            stroke={AMBER}
            strokeWidth={4}
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={`${curve} 1`}
          />
          {GAP.slice(0, 17).map((v, k) => (
            <circle key={k} cx={chx(k)} cy={chy(v)} r={4.5} fill={AMBER} opacity={clamp01(curve * 17 - k)} />
          ))}
          {/* sketches */}
          {resid > 0.01 && (
            <polyline points={Array.from({ length: 17 }, (_, k) => `${chx(k)},${chy(RESID(k))}`).join(' ')} fill="none" stroke="#a78bfa" strokeWidth={3} strokeDasharray="8 7" opacity={resid} />
          )}
          {keepin > 0.01 && (
            <polyline points={Array.from({ length: 17 }, (_, k) => `${chx(k)},${chy(KEEPIN(k))}`).join(' ')} fill="none" stroke={GOOD} strokeWidth={3.5} strokeDasharray="12 6" opacity={keepin} />
          )}
          <Label x={chx(10.4)} y={chy(RESID(10.4)) - 12} size={22} anchor="start" color="#c4b5fd" opacity={win(T, tResidual + 0.6, 0.5)}>
            residual: slower blur
          </Label>
          <Label x={chx(11)} y={chy(KEEPIN(11)) - 16} size={22} color={GOOD} opacity={win(T, tKeepIn + 0.6, 0.5)}>
            input kept: stays apart
          </Label>
          <Label x={CX1} y={chy(1.1) + 20} size={22} color={DIM} weight={500} anchor="end" opacity={win(T, tResidual, 0.5)}>
            dashed: sketches, not measured
          </Label>
          <Label x={chx(2) - 4} y={CY0 + 36} size={22} color={GOOD} weight={700} anchor="start" opacity={band}>
            paper’s accuracy: best at 2 or 3
          </Label>
          {/* marker follows the depth */}
          {d <= 16.5 && T > tDepth && (
            <circle cx={chx(Math.min(d, 16))} cy={chy(gapAt(Math.min(d, 16)))} r={10} fill="none" stroke="#ffffff" strokeWidth={3} opacity={win(T, tDepth + 1.4, 0.5)} />
          )}
        </g>
      )}

      {/* ── words at the top ── */}
      <Label x={640} y={58} size={34} weight={700} opacity={overLbl}>
        over-smoothing = nodes blur into one
      </Label>
      <MathLabel tex="H_{\text{next}} = (D+I)^{-1}(A+I)\, H" x={640} y={60} fontSize={34} color={INK} opacity={formula * (1 - noBuy)} />
      <Label x={640} y={58} size={32} weight={700} opacity={noBuy}>
        more layers ≠ more useful reach
      </Label>
      <Label x={pl.x + pl.s / 2} y={pl.y - 22} size={26} opacity={pullLbl}>
        one connected group → one value
      </Label>
      <Label x={pl.x + pl.s / 2} y={pl.y - 22} size={26} opacity={oneValTxt}>
        every start → one value
      </Label>
      <Label x={640} y={58} size={24} color={DIM} weight={500} opacity={win(T, tPaper, 0.5) * (1 - win(T, tResidual - 0.5, 0.4))}>
        graph convolution paper (2016)
      </Label>
      <Label x={640} y={58} size={24} color={DIM} weight={500} opacity={win(T, tResidual - 0.1, 0.4) * (1 - win(T, tReach, 0.5))}>
        a later paper, GCNII (2020)
      </Label>
      <Label x={640} y={58} size={32} weight={700} opacity={win(T, tReach, 0.6)}>
        reach ↔ identity
      </Label>
      <Label x={pl.x + pl.s / 2} y={pl.y - 22} size={24} color={GOOD} opacity={loops}>
        green: each node's start
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
