// Graph Learning, chapter 1: four loose pictures melt into one ten-node graph, which then writes itself out as its
// own 10 × 10 adjacency matrix beside it: the bridge as one line and two mirrored cells, degrees as row sums, two
// dense blocks, and how empty it is.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  ADJ,
  AMBER,
  AMBER_LIT,
  BLUE,
  BRIDGE,
  CORAL,
  CastDefs,
  DEG,
  DIM,
  Disc,
  EDGE,
  EDGES,
  EdgeLine,
  Glow,
  INK,
  Label,
  N,
  Pool,
  Pulse,
  at,
  blip,
  clamp01,
  commColor,
  drift,
  lerp,
  mix,
  placeLerp,
  rgba,
  span,
  stag,
  ui,
  win,
} from './cast';
import type { Place } from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;
const UID = 'explained-graphs-1';

// ── when ───────────────────────────────────────────────────────────────────
const tRefuse = voice.on(0, 'refuses');
const tPic = [voice.on(0, 'molecules'), voice.on(0, 'friendships'), voice.on(0, 'road maps'), voice.on(0, 'the web')];
const tTouch = voice.on(0, 'what they touch');
const tGraph = voice.at(1);
const tNodes = voice.on(1, 'nodes');
const tEdges = voice.on(1, 'edges');
const tTen = voice.on(1, 'ten nodes');
const tFifteen = voice.on(1, 'fifteen edges');
const tTable = voice.on(2, 'written');
const tRow = voice.on(2, 'row four');
const tCol = voice.on(2, 'column five');
const tOne = voice.on(2, 'holds a one');
const tTouches = voice.on(2, 'node four touches');
const tAdj = voice.on(2, 'adjacency matrix');
const tBridge = voice.on(3, 'bridge');
const tSingle = voice.on(3, 'single line');
const tMirror = voice.on(3, 'two mirrored cells');
const tSum = voice.on(4, 'sum a row');
const tDegree = voice.on(4, 'degree');
const tBusiest = voice.on(4, 'busiest');
const tQuietest = voice.on(4, 'quietest');
const tOrder = voice.on(5, 'community');
const tBlocks = voice.on(5, 'two dense blocks');
const tPair = voice.on(5, 'one lonely pair');
const tAgain = voice.on(5, 'the bridge again');
const tEmpty = voice.on(6, 'how empty');
const tCould = voice.on(6, 'ten nodes could');
const tFortyFive = voice.on(6, 'forty five');
const tUses = voice.on(6, 'fifteen');
const tReal = voice.on(6, 'real graphs');
const tThisMatrix = voice.on(7, 'this matrix');
const tFeatures = voice.on(7, 'features');
const tMessages = voice.on(7, 'messages');
const tCommunities = voice.on(7, 'communities');
const tMissing = voice.on(7, 'missing links');
const tTight = voice.on(8, 'two tight neighborhoods');
const tThin = voice.on(8, 'one thin bridge');
const tPush = voice.on(8, 'push something across it');

// ── where ──────────────────────────────────────────────────────────────────
const P1: Place = { cx: 520, cy: 322, s: 440 };
const P2: Place = { cx: 372, cy: 318, s: 330 };
const X0 = 806;
const Y0 = 118;
const PITCH = 38;
const CELL = 33;
const cx0 = (j: number) => X0 + j * PITCH;
const cy0 = (i: number) => Y0 + i * PITCH;

// ── the opening: 28 dots, a grid first, then four loose pictures ───────────
type P = [number, number];
interface Pic {
  c: P;
  pts: P[];
  links: [number, number][];
  name: string;
}
const hexPt = (k: number): P => [58 * Math.cos(((-90 + 60 * k) * Math.PI) / 180), 58 * Math.sin(((-90 + 60 * k) * Math.PI) / 180)];
const PICS: Pic[] = [
  {
    c: [300, 165],
    pts: [hexPt(0), hexPt(1), hexPt(2), hexPt(3), hexPt(4), hexPt(5), [104, -60]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 6]],
    name: 'molecules',
  },
  {
    c: [985, 165],
    pts: [[-100, -24], [-42, -62], [34, -54], [98, -8], [62, 52], [-8, 34], [-74, 46]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [1, 5], [2, 5]],
    name: 'friendships',
  },
  {
    c: [300, 392],
    pts: [[-112, -40], [-28, -58], [62, -44], [116, 12], [40, 42], [-50, 34], [-104, 52]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [1, 5], [2, 4]],
    name: 'road maps',
  },
  {
    c: [985, 392],
    pts: [[-104, -30], [-32, -62], [52, -42], [112, 18], [30, 46], [-48, 40], [-112, 42]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1], [5, 4], [6, 5], [0, 6], [5, 2]],
    name: 'the web',
  },
];
const DOTS = 28;
const lattice = (k: number): P => [640 + ((k % 7) - 3) * 70, 300 + (Math.floor(k / 7) - 1.5) * 62];
// a loose cloud they drift into once they leave the grid
const loose = (k: number): P => {
  const a = k * 2.399;
  const r = 90 + ((k * 37) % 150);
  return [640 + Math.cos(a) * r * 1.9, 300 + Math.sin(a) * r * 0.9];
};
const picPt = (k: number): P => {
  const p = PICS[Math.floor(k / 7)];
  const q = p.pts[k % 7];
  return [p.c[0] + q[0] * 1.3, p.c[1] + q[1] * 1.3];
};

// upper triangle (the 45 possible pairs) as one outline, along the gaps between cells
const gl = (k: number) => X0 + k * PITCH - (PITCH - CELL) / 2;
const gy = (k: number) => Y0 + k * PITCH - (PITCH - CELL) / 2;
const TRI = (() => {
  let d = `M ${gl(1)} ${gy(0)} L ${gl(10)} ${gy(0)} L ${gl(10)} ${gy(9)}`;
  for (let i = 8; i >= 0; i--) d += ` L ${gl(i + 1)} ${gy(i + 1)} L ${gl(i + 1)} ${gy(i)}`;
  return d + ' Z';
})();

// the 30 absent pairs (for "how empty")
const ABSENT: [number, number][] = [];
for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (!ADJ[i][j]) ABSENT.push([i, j]);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── opening pictures ──
  const picsOn = T < tGraph + 2.2;
  const loosen = win(T, tRefuse, 1.6, ease.move);
  const gather = (p: number) => win(T, tPic[p], 0.9, ease.move);
  const linkDraw = (p: number) => win(T, tPic[p] + 0.45, 0.8, ease.draw);
  const touch = win(T, tTouch, 0.6, ease.move);
  const melt = win(T, tGraph + 0.15, 1.4, ease.move);
  const linksGone = 1 - win(T, tGraph, 0.5);
  const labelsGone = 1 - win(T, tGraph, 0.5);

  // ── the graph ──
  const slide = win(T, voice.at(2) + 0.1, 1.3, ease.move);
  const place = placeLerp(P1, P2, slide);
  const rBase = place.s * 0.068;
  const nodeGrow = (i: number) => win(T, tNodes + i * 0.12, 0.45, ease.pop);
  const edgeDraw = (k: number) => win(T, tEdges + k * 0.1, 0.5, ease.draw);
  const nodesShown = Array.from({ length: N }, (_, i) => (T >= tNodes + i * 0.12 + 0.15 ? 1 : 0)).reduce<number>((a, b) => a + b, 0);
  const edgesShown = EDGES.map((_, k) => (T >= tEdges + k * 0.1 + 0.25 ? 1 : 0)).reduce<number>((a, b) => a + b, 0);
  const pos = (i: number): P => {
    const p = at(i, place);
    const d = drift(i, T, 2.5);
    return [p[0] + d[0], p[1] + d[1]];
  };

  const bridgeOn = win(T, tBridge, 0.6);
  const commTint = win(T, tOrder, 0.9, ease.move);
  const featFill = win(T, tFeatures, 0.9, ease.move);
  const halos = win(T, tTight, 1.0, ease.move);

  // ── matrix ──
  const rowIn = (i: number) => win(T, tTable + i * 0.15, 0.4);
  const matOn = T > tTable - 0.1;
  const rowBar = span(T, tRow, tAdj - 0.2, 0.35, 0.5);
  const colBar = span(T, tCol, tAdj - 0.2, 0.35, 0.5);
  const crossPop = win(T, tOne, 0.5, ease.pop);
  const title = span(T, tAdj, tBridge + 0.4, 0.5, 0.5);
  const callout = span(T, tOne, voice.end(3) + 0.5, 0.5, 0.5);
  const mirror = win(T, tMirror, 0.7);
  const beam = clamp01((T - tMirror) / 0.8);
  const sumSweep = clamp01((T - tSum) / 1.2);
  const sumsAll = win(T, tSum + 0.2, 0.6);
  const sumsGone = 1 - win(T, voice.at(5) + 0.3, 0.6);
  const blocks = win(T, tBlocks, 0.8, ease.move);
  const commLabels = span(T, tBlocks, voice.end(5) + 0.6, 0.6, 0.6);
  const pairGlow = win(T, tPair, 0.6);
  const pairLabel = span(T, tPair, voice.end(5) + 0.6, 0.5, 0.6);
  const emptyFlash = blip(T, tEmpty, 2.0);
  const triOn = span(T, tCould, voice.end(6) + 0.3, 0.6, 0.6);
  const possibleLines = span(T, tFortyFive, voice.at(7) - 0.2, 0.8, 0.6);
  const usedFlash = blip(T, tUses, 1.4);
  const n45 = span(T, tFortyFive, voice.end(7) + 0.2, 0.4, 0.6);
  const count45 = Math.round(45 * clamp01((T - tFortyFive) / 0.8));
  const n15 = span(T, tUses, voice.end(7) + 0.2, 0.4, 0.6);
  const realLbl = span(T, tReal, voice.at(7) + 0.4, 0.5, 0.5);
  const matPulse = blip(T, tThisMatrix, 0.9) + blip(T, tMessages, 0.9) + blip(T, tCommunities, 0.9) + blip(T, tMissing, 0.9);
  const branch = [tMessages, tCommunities, tMissing].map((t) => span(T, t, voice.end(7) + 0.5, 0.5, 0.5));
  const finalLbl = win(T, tTight, 0.6);
  const arrow = win(T, tPush, 0.7, ease.move);

  // ── compact counters ──
  const bigCount = span(T, tNodes, voice.at(2) + 0.1, 0.4, 0.5);
  const smallCount = span(T, voice.at(2) + 0.5, voice.end(3) + 0.5, 0.6, 0.6);
  const exampleLbl = span(T, tNodes, D + 1, 0.6, 0.6) * (1 - span(T, voice.at(2) + 0.5, voice.end(3) + 0.5, 0.6, 0.6)) * (1 - span(T, tSum, voice.end(5) + 0.4, 0.4, 0.5)) * (1 - span(T, tFortyFive - 0.5, voice.end(7) + 0.3, 0.4, 0.5));

  // which nodes glow when their row is written
  const rowGlow = (i: number) => blip(T, tTable + i * 0.15, 0.6);

  const graphVisible = T >= tGraph;
  const dotR = 8;

  return (
    <g>
      <CastDefs uid={UID} />
      <Pool uid={UID} x={place.cx} y={place.cy} rx={place.s * 1.25} ry={place.s * 0.8} opacity={win(T, tGraph, 1.5)} />

      {/* ── opening: the grid that the data refuses ── */}
      {picsOn && (
        <g>
          <g opacity={(1 - win(T, tRefuse, 1.2)) * 0.6}>
            {Array.from({ length: 8 }, (_, c) => (
              <line key={`v${c}`} x1={640 + (c - 3.5) * 70} y1={300 - 2 * 62} x2={640 + (c - 3.5) * 70} y2={300 + 2 * 62} stroke={DIM} strokeWidth={1.5} opacity={0.35} />
            ))}
            {Array.from({ length: 5 }, (_, r) => (
              <line key={`h${r}`} x1={640 - 3.5 * 70} y1={300 + (r - 2) * 62} x2={640 + 3.5 * 70} y2={300 + (r - 2) * 62} stroke={DIM} strokeWidth={1.5} opacity={0.35} />
            ))}
          </g>
          {PICS.map((pic, p) => {
            const g = gather(p);
            const ld = linkDraw(p);
            const lit = touch;
            const linkCol = mix('#7d879b', '#f4f7fb', lit);
            const pts = pic.pts.map((_, q) => {
              const k = p * 7 + q;
              const a = lerp(lattice(k)[0], loose(k)[0], loosen);
              const b = lerp(lattice(k)[1], loose(k)[1], loosen);
              const tgt = picPt(k);
              const w: P = [lerp(a, tgt[0], g) + Math.sin(T * 0.8 + k) * 3, lerp(b, tgt[1], g) + Math.cos(T * 0.7 + k) * 3];
              const node = at(k % 10, P1);
              return [lerp(w[0], node[0], melt), lerp(w[1], node[1], melt)] as P;
            });
            return (
              <g key={p}>
                {/* links */}
                <g opacity={ld * linksGone}>
                  {pic.links.map(([a, b], li) => {
                    const A = pts[a];
                    const B = pts[b];
                    if (p === 1) {
                      const mx = (A[0] + B[0]) / 2;
                      const my = (A[1] + B[1]) / 2;
                      const dx = B[0] - A[0];
                      const dy = B[1] - A[1];
                      const L = Math.hypot(dx, dy) || 1;
                      const qx = mx - (dy / L) * 16;
                      const qy = my + (dx / L) * 16;
                      return <path key={li} d={`M ${A[0]} ${A[1]} Q ${qx} ${qy} ${B[0]} ${B[1]}`} fill="none" stroke={linkCol} strokeWidth={3 + lit * 1.5} strokeLinecap="round" />;
                    }
                    if (p === 2) {
                      return (
                        <g key={li}>
                          <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={mix('#3a4254', '#c9d3e3', lit)} strokeWidth={12} strokeLinecap="round" />
                          <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={mix('#9aa3b5', '#ffffff', lit)} strokeWidth={1.8} strokeDasharray="7 7" />
                        </g>
                      );
                    }
                    if (p === 3) {
                      const dx = B[0] - A[0];
                      const dy = B[1] - A[1];
                      const L = Math.hypot(dx, dy) || 1;
                      const ux = dx / L;
                      const uy = dy / L;
                      const ex = B[0] - ux * 18;
                      const ey = B[1] - uy * 18;
                      return (
                        <g key={li}>
                          <line x1={A[0] + ux * 14} y1={A[1] + uy * 14} x2={ex} y2={ey} stroke={linkCol} strokeWidth={2.6 + lit * 1.2} />
                          <path d={`M ${ex + ux * 6} ${ey + uy * 6} L ${ex - ux * 6 - uy * 6} ${ey - uy * 6 + ux * 6} L ${ex - ux * 6 + uy * 6} ${ey - uy * 6 - ux * 6} Z`} fill={linkCol} />
                        </g>
                      );
                    }
                    // molecule: sticks, every other ring bond doubled
                    const dx = B[0] - A[0];
                    const dy = B[1] - A[1];
                    const L = Math.hypot(dx, dy) || 1;
                    const nx = (-dy / L) * 6;
                    const ny = (dx / L) * 6;
                    const dbl = li % 2 === 0 && li < 6;
                    return (
                      <g key={li}>
                        <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={linkCol} strokeWidth={5 + lit * 1.5} strokeLinecap="round" />
                        {dbl && <line x1={A[0] * 0.8 + B[0] * 0.2 + nx * 1.6} y1={A[1] * 0.8 + B[1] * 0.2 + ny * 1.6} x2={A[0] * 0.2 + B[0] * 0.8 + nx * 1.6} y2={A[1] * 0.2 + B[1] * 0.8 + ny * 1.6} stroke={linkCol} strokeWidth={3} strokeLinecap="round" />}
                      </g>
                    );
                  })}
                </g>
                {/* things */}
                {pts.map((q, i) => {
                  const k = p * 7 + i;
                  const fadeDup = k >= 10 ? 1 - clamp01((melt - 0.7) / 0.3) : 1;
                  const op = (0.35 + 0.65 * Math.max(win(T, 0, 0.4), 0)) * (1 - 0.6 * touch * (1 - melt)) * fadeDup;
                  if (op <= 0.01) return null;
                  if (p === 3 && melt < 0.5) {
                    const sz = g;
                    return (
                      <g key={i} opacity={op}>
                        <rect x={q[0] - 7 - 6 * sz} y={q[1] - 8 - 9 * sz} width={14 + 12 * sz} height={16 + 18 * sz} rx={3} fill="#cfd7e4" />
                        <rect x={q[0] - 7 - 6 * sz} y={q[1] - 8 - 9 * sz} width={14 + 12 * sz} height={5 + 4 * sz} rx={2} fill="#7f8aa0" />
                        <line x1={q[0] - 8 * sz} y1={q[1] + 3} x2={q[0] + 8 * sz} y2={q[1] + 3} stroke="#7f8aa0" strokeWidth={2} />
                        <line x1={q[0] - 8 * sz} y1={q[1] + 9} x2={q[0] + 4 * sz} y2={q[1] + 9} stroke="#7f8aa0" strokeWidth={2} />
                      </g>
                    );
                  }
                  const r = lerp(p === 0 ? 7 + 8 * g : p === 1 ? 7 + 6 * g : 7 + 3 * g, dotR, melt);
                  const fill = p === 0 && i === 6 ? mix('#cfd7e4', '#e9eef6', melt) : p === 2 ? '#e6ebf3' : '#cfd7e4';
                  return <Disc key={i} uid={UID} x={q[0]} y={q[1]} r={r} fill={fill} opacity={op} />;
                })}
                <Label x={pic.c[0]} y={pic.c[1] + 118} size={30} opacity={win(T, tPic[p] + 0.2, 0.5) * labelsGone}>
                  {pic.name}
                </Label>
              </g>
            );
          })}
        </g>
      )}

      {/* ── the graph ── */}
      {graphVisible && (
        <g>
          {/* community halos (final image) */}
          {halos > 0.01 &&
            [0, 1].map((c) => {
              const idx = c === 0 ? [0, 1, 2, 3, 4] : [5, 6, 7, 8, 9];
              const mx = idx.reduce((a, i) => a + pos(i)[0], 0) / 5;
              const my = idx.reduce((a, i) => a + pos(i)[1], 0) / 5;
              return <ellipse key={c} cx={mx} cy={my} rx={place.s * 0.42} ry={place.s * 0.42} fill={rgba(c === 0 ? CORAL : BLUE, 0.13)} stroke={rgba(c === 0 ? CORAL : BLUE, 0.5)} strokeWidth={2} opacity={halos} />;
            })}
          {/* the 30 missing pairs, while "how empty" is said */}
          {possibleLines > 0.01 &&
            ABSENT.map(([a, b], k) => <EdgeLine key={`ab${k}`} a={pos(a)} b={pos(b)} color="#6c7894" width={1.6} opacity={0.55 * possibleLines} dash="4 6" />)}
          {EDGES.map(([a, b], k) => {
            const isBridge = k === BRIDGE;
            const u = edgeDraw(k);
            const touchFlash = isBridge ? blip(T, tTouches, 1.4) : 0;
            const deg5 = !isBridge && (a === 5 || b === 5) ? span(T, tBusiest, tQuietest - 0.2, 0.4, 0.4) : 0;
            const deg9 = a === 9 || b === 9 ? span(T, tQuietest, voice.at(5) + 0.3, 0.4, 0.5) : 0;
            const used = usedFlash;
            const glow = Math.max(touchFlash, deg5, deg9, used);
            const col = isBridge ? mix(mix(EDGE, '#ffffff', touchFlash), AMBER, bridgeOn) : mix(EDGE, '#ffffff', glow);
            const w = (isBridge ? 1 + 1.6 * bridgeOn + 0.6 * blip(T, tAgain, 1) + 0.5 * blip(T, tThin, 1) : 1) * place.s * 0.0095;
            return (
              <g key={k}>
                {isBridge && bridgeOn > 0.01 && <EdgeLine a={pos(a)} b={pos(b)} u={u} color={AMBER} width={w * 3.2} opacity={0.18 * bridgeOn} />}
                <EdgeLine a={pos(a)} b={pos(b)} u={u} color={col} width={w} opacity={0.75 + 0.25 * Math.max(glow, isBridge ? bridgeOn : 0)} />
              </g>
            );
          })}
          {/* messages along the edges */}
          {T > tMessages && T < tMessages + 2.6 &&
            EDGES.map(([a, b], k) => {
              const u = (T - tMessages - (k % 3) * 0.12) / 1.0;
              return <Pulse key={`m${k}`} a={pos(a)} b={pos(b)} u={u - Math.floor(Math.max(0, u))} color="#f4f7fb" r={5} opacity={1 - win(T, tMessages + 2.0, 0.5)} />;
            })}
          {/* a missing link: 0 to 3 */}
          {span(T, tMissing, voice.end(7) + 0.4, 0.4, 0.5) > 0.01 && (
            <EdgeLine a={pos(0)} b={pos(3)} color={INK} width={3} opacity={span(T, tMissing, voice.end(7) + 0.4, 0.4, 0.5) * (0.7 + 0.3 * Math.sin(T * 6))} dash="8 8" />
          )}
          {/* the arrow across the bridge */}
          {arrow > 0.01 &&
            (() => {
              const A = pos(4);
              const B = pos(5);
              const y = (A[1] + B[1]) / 2 - rBase * 2.1;
              const x1 = A[0] - 6;
              const x2 = lerp(x1, B[0] + 6, arrow);
              return (
                <g opacity={arrow}>
                  <line x1={x1} y1={y} x2={x2 - 10} y2={y} stroke={AMBER_LIT} strokeWidth={5} strokeLinecap="round" />
                  <path d={`M ${x2 + 6} ${y} L ${x2 - 12} ${y - 11} L ${x2 - 12} ${y + 11} Z`} fill={AMBER_LIT} />
                </g>
              );
            })()}
          {Array.from({ length: N }, (_, i) => {
            const g = nodeGrow(i);
            const p = pos(i);
            const big5 = i === 5 ? span(T, tBusiest, voice.end(5) + 0.4, 0.5, 0.6) : 0;
            const big9 = i === 9 ? span(T, tQuietest, voice.end(5) + 0.4, 0.5, 0.6) : 0;
            const r = lerp(dotR, rBase * (1 + 0.28 * (big5 + big9)), g);
            const ringed = (i === 4 || i === 5) && bridgeOn > 0.01;
            const lit = Math.max(rowGlow(i), i === 4 ? Math.max(rowBar, blip(T, tTouches, 1.4)) : 0, i === 5 ? Math.max(colBar, blip(T, tTouches + 0.5, 1.4)) : 0, i === 5 ? blip(T, tSum + 1.2, 0.9) : 0);
            const tint = commColor(i);
            const fill = mix('#2a3346', mix('#2a3346', tint, 0.35), commTint);
            const fillF = mix(fill, tint, featFill);
            return (
              <g key={i}>
                {ringed && <circle cx={p[0]} cy={p[1]} r={r + 9} fill="none" stroke={AMBER} strokeWidth={3} opacity={bridgeOn} />}
                <Disc
                  uid={UID}
                  x={p[0]}
                  y={p[1]}
                  r={r}
                  fill={g < 1 ? mix('#e6ebf3', fillF, g) : fillF}
                  rim={g > 0.5 ? mix('#c3ccdb', tint, commTint) : undefined}
                  rimW={3}
                  label={g > 0.6 ? String(i) : undefined}
                  glow={lit}
                  glowColor="#ffffff"
                />
              </g>
            );
          })}
          {/* busiest / quietest */}
          {(() => {
            const o5 = span(T, tBusiest, voice.end(5) + 0.4, 0.5, 0.6);
            const o9 = span(T, tQuietest, voice.end(5) + 0.4, 0.5, 0.6);
            const p5 = pos(5);
            const p9 = pos(9);
            return (
              <g>
                <Label x={p5[0] + 4} y={p5[1] - rBase * 1.55 - 6} size={28} opacity={o5}>
                  busiest: 4
                </Label>
                <Label x={p9[0] + rBase * 1.4 + 8} y={p9[1] + 10} size={28} anchor="start" opacity={o9}>
                  quietest: 2
                </Label>
              </g>
            );
          })()}
          {/* the bridge's name */}
          {(() => {
            const o = span(T, tBridge, voice.end(3) + 0.6, 0.5, 0.6);
            const o1 = span(T, tSingle, voice.end(3) + 0.6, 0.5, 0.6);
            const A = pos(4);
            const B = pos(5);
            const mx = (A[0] + B[0]) / 2;
            const my = (A[1] + B[1]) / 2;
            return (
              <g>
                <Label x={mx} y={my + rBase + 48} size={28} color={AMBER_LIT} opacity={o}>
                  {o1 > 0.5 ? 'the bridge: 1 edge' : 'the bridge'}
                </Label>
              </g>
            );
          })()}
          {/* final names */}
          <Label x={pos(1)[0] + 40} y={place.cy + place.s * 0.62} size={28} color={CORAL} opacity={finalLbl}>
            community A
          </Label>
          <Label x={pos(8)[0] - 50} y={place.cy + place.s * 0.62} size={28} color={BLUE} opacity={finalLbl}>
            community B
          </Label>
        </g>
      )}

      {/* ── counters ── */}
      <g opacity={bigCount}>
        <Label x={1110} y={250} size={100} weight={700}>
          {nodesShown}
        </Label>
        <Label x={1110} y={294} size={32} color={DIM} opacity={1}>
          nodes
        </Label>
        <Label x={1110} y={420} size={100} weight={700} opacity={T > tEdges ? 1 : 0.0}>
          {edgesShown}
        </Label>
        <Label x={1110} y={464} size={32} color={DIM} opacity={T > tEdges ? 1 : 0}>
          edges
        </Label>
        <circle cx={1110} cy={215} r={60} fill="none" stroke="#ffffff" strokeWidth={2} opacity={blip(T, tTen, 0.8) * 0.6} />
        <circle cx={1110} cy={385} r={60} fill="none" stroke="#ffffff" strokeWidth={2} opacity={blip(T, tFifteen, 0.8) * 0.6} />
      </g>
      <Label x={P2.cx} y={150} size={30} opacity={smallCount}>
        an example: 10 nodes, 15 edges
      </Label>
      <Label x={lerp(P1.cx, P2.cx, slide)} y={lerp(112, 122, slide)} size={24} color={DIM} weight={500} opacity={exampleLbl}>
        an example graph
      </Label>

      {/* ── the matrix ── */}
      {matOn && (
        <g>
          {/* row and column highlight bars */}
          <rect x={X0 - 6} y={cy0(4) - 3} width={10 * PITCH + 6} height={CELL + 6} rx={6} fill="#ffffff" opacity={0.1 * rowBar} />
          <rect x={cx0(5) - 3} y={Y0 - 6} width={CELL + 6} height={10 * PITCH + 6} rx={6} fill="#ffffff" opacity={0.1 * colBar} />
          <rect x={X0 - 6} y={cy0(5) - 3} width={10 * PITCH + 6} height={CELL + 6} rx={6} fill={AMBER} opacity={0.12 * span(T, tSum, tOrder - 0.3, 0.3, 0.5)} />
          <rect x={X0 - 6} y={cy0(9) - 3} width={10 * PITCH + 6} height={CELL + 6} rx={6} fill={AMBER} opacity={0.12 * span(T, tQuietest, tOrder - 0.3, 0.3, 0.5)} />
          {/* "how empty": the upper triangle of possible pairs */}
          {triOn > 0.01 && <path d={TRI} fill={rgba('#ffffff', 0.05)} stroke={INK} strokeWidth={2} strokeDasharray="6 5" opacity={triOn} />}
          {/* community blocks */}
          {blocks > 0.01 && (
            <g opacity={blocks}>
              <rect x={X0 - 5} y={Y0 - 5} width={5 * PITCH + 4} height={5 * PITCH + 4} rx={8} fill={rgba(CORAL, 0.1)} stroke={CORAL} strokeWidth={3} />
              <rect x={cx0(5) - 5} y={cy0(5) - 5} width={5 * PITCH + 4} height={5 * PITCH + 4} rx={8} fill={rgba(BLUE, 0.1)} stroke={BLUE} strokeWidth={3} />
            </g>
          )}
          {ADJ.map((row, i) =>
            row.map((v, j) => {
              const u = rowIn(i);
              if (u <= 0.01) return null;
              const isPair = (i === 4 && j === 5) || (i === 5 && j === 4);
              const isCross = i === 4 && j === 5;
              const inSum = i === 5 && v === 1 && sumSweep * 10 > j;
              const sumLit = inSum ? 1 - clamp01((T - tSum - 1.4) / 0.6) : 0;
              const upper = j > i;
              let fill: string;
              let op: number;
              if (v) {
                const comm = i < 5 && j < 5 ? CORAL : i >= 5 && j >= 5 ? BLUE : '#f4f7fb';
                fill = mix('#eef2f8', comm, blocks * 0.75);
                if (isPair) fill = mix(fill, AMBER, Math.max(mirror, pairGlow));
                op = 0.92 * (1 - 0.55 * triOn * (upper ? 0 : 1)) + 0.08 * matPulse;
              } else {
                fill = '#273049';
                op = 0.35 + 0.55 * emptyFlash - 0.2 * triOn * (upper ? 0 : 1);
              }
              const pop = isCross ? 1 + 0.35 * blip(T, tOne, 0.6) : 1;
              const usedBoost = v && upper ? usedFlash : 0;
              const x = cx0(j) + CELL / 2;
              const y = cy0(i) + CELL / 2;
              const sz = CELL * pop * (0.6 + 0.4 * u);
              return (
                <g key={`${i}-${j}`} opacity={u}>
                  {v === 1 && (isPair ? Math.max(mirror, pairGlow) : 0) > 0.01 && <rect x={x - sz * 0.85} y={y - sz * 0.85} width={sz * 1.7} height={sz * 1.7} rx={8} fill={AMBER} opacity={0.25 * Math.max(mirror, pairGlow)} />}
                  <rect x={x - sz / 2} y={y - sz / 2} width={sz} height={sz} rx={5} fill={fill} opacity={clamp01(op + usedBoost * 0.3)} />
                  {v === 1 && <rect x={x - sz / 2} y={y - sz / 2} width={sz} height={sz * 0.45} rx={4} fill="#ffffff" opacity={0.18} />}
                  {(sumLit > 0.01 || usedBoost > 0.01) && <rect x={x - sz / 2 - 3} y={y - sz / 2 - 3} width={sz + 6} height={sz + 6} rx={7} fill="none" stroke={usedBoost > 0.01 ? '#ffffff' : AMBER_LIT} strokeWidth={2.5} opacity={Math.max(sumLit, usedBoost)} />}
                  {isCross && crossPop > 0.01 && mirror < 0.5 && (
                    <text x={x} y={y + 8} textAnchor="middle" fontSize={22} fontWeight={800} fontFamily={ui} fill="#0b1020" opacity={crossPop * (1 - blocks)}>
                      1
                    </text>
                  )}
                </g>
              );
            }),
          )}
          {/* row and column numbers: only the ones being talked about */}
          {Array.from({ length: N }, (_, i) => {
            const sweep = blip(T, tTable + i * 0.15, 1.1);
            const rowO = Math.max(
              sweep,
              i === 4 ? span(T, tRow, tSum - 0.3, 0.3, 0.5) : 0,
              i === 5 ? span(T, tMirror, tSum - 0.3, 0.4, 0.3) : 0,
            );
            const colO = Math.max(i === 5 ? span(T, tCol, tSum - 0.3, 0.3, 0.5) : 0, i === 4 ? span(T, tMirror, tSum - 0.3, 0.4, 0.5) : 0);
            const hiR = i === 4 ? rowBar : 0;
            const hiC = i === 5 ? colBar : 0;
            return (
              <g key={`n${i}`}>
                <Label x={X0 - 14} y={cy0(i) + CELL / 2 + 8} size={24} anchor="end" color={mix(DIM, '#ffffff', Math.max(hiR, 0.6))} weight={700} opacity={rowO}>
                  {i}
                </Label>
                <Label x={cx0(i) + CELL / 2} y={Y0 - 12} size={24} color={mix(DIM, '#ffffff', Math.max(hiC, 0.6))} weight={700} opacity={colO}>
                  {i}
                </Label>
              </g>
            );
          })}
          {/* community brackets along the rows and columns */}
          {commTint > 0.01 && (
            <g opacity={commTint}>
              <rect x={X0 - 18} y={Y0} width={6} height={5 * PITCH - 5} rx={3} fill={CORAL} />
              <rect x={X0 - 18} y={cy0(5)} width={6} height={5 * PITCH - 5} rx={3} fill={BLUE} />
              <rect x={X0} y={Y0 - 18} width={5 * PITCH - 5} height={6} rx={3} fill={CORAL} />
              <rect x={cx0(5)} y={Y0 - 18} width={5 * PITCH - 5} height={6} rx={3} fill={BLUE} />
            </g>
          )}
          {/* row sums = degree: row 5 counted, then row 9 */}
          {sumsGone > 0.01 && (
            <g opacity={sumsGone}>
              <Label x={cx0(10) + 20} y={cy0(5) + CELL / 2 + 9} size={28} weight={800} color={AMBER_LIT} opacity={clamp01((T - tSum) / 0.3)}>
                {ADJ[5].slice(0, Math.min(10, Math.floor(sumSweep * 10 + 0.0001))).reduce((a, b) => a + b, 0)}
              </Label>
              <Label x={cx0(10) + 20} y={cy0(9) + CELL / 2 + 9} size={28} weight={800} color={AMBER_LIT} opacity={win(T, tQuietest, 0.4)}>
                2
              </Label>
              <Label x={cx0(10) + 20} y={Y0 - 12} size={24} color={AMBER_LIT} opacity={sumsAll}>
                sum
              </Label>
            </g>
          )}
          {/* the beam from the bridge to its two cells */}
          {beam > 0 && beam < 1 && (
            (() => {
              const A = pos(4);
              const B = pos(5);
              const sx = (A[0] + B[0]) / 2;
              const sy = (A[1] + B[1]) / 2;
              return [
                [cx0(5) + CELL / 2, cy0(4) + CELL / 2],
                [cx0(4) + CELL / 2, cy0(5) + CELL / 2],
              ].map(([tx, ty], k) => {
                const u = ease.move(beam);
                const hx = lerp(sx, tx, u);
                const hy = lerp(sy, ty, u) - Math.sin(Math.PI * u) * (60 + k * 30);
                return (
                  <g key={`b${k}`}>
                    <circle cx={hx} cy={hy} r={16} fill={AMBER} opacity={0.25} />
                    <circle cx={hx} cy={hy} r={7} fill={AMBER_LIT} />
                  </g>
                );
              });
            })()
          )}
          {/* the mirror: a dotted diagonal and a flip between the two cells */}
          {mirror > 0.01 && span(T, tMirror, tSum - 0.3, 0.6, 0.5) > 0.01 && (
            <g opacity={span(T, tMirror, tSum - 0.3, 0.6, 0.5)}>
              <line x1={X0 - 4} y1={Y0 - 4} x2={cx0(10) - (PITCH - CELL) + 4} y2={cy0(10) - (PITCH - CELL) + 4} stroke={INK} strokeWidth={2} strokeDasharray="3 7" opacity={0.7} />
              <path
                d={`M ${cx0(5) + CELL + 6} ${cy0(4) + CELL / 2} C ${cx0(6) + 30} ${cy0(6) + 10}, ${cx0(5) + 10} ${cy0(6) + 40}, ${cx0(4) + CELL / 2} ${cy0(5) + CELL + 6}`}
                fill="none"
                stroke={AMBER_LIT}
                strokeWidth={3}
                strokeDasharray="5 6"
                strokeDashoffset={-T * 18}
              />
              <Label x={cx0(7) + 6} y={cy0(2) + 2} size={28} color={AMBER_LIT}>
                2 cells
              </Label>
            </g>
          )}
          {/* callout under the grid */}
          <Label x={X0 + 5 * PITCH} y={cy0(10) + 36} size={26} opacity={callout}>
            row 4, column 5 = 1
          </Label>
          {/* titles above the grid */}
          <Label x={X0 + 5 * PITCH - 2} y={70} size={32} opacity={title}>
            adjacency matrix
          </Label>
          <Label x={X0 + 2.5 * PITCH - 2} y={72} size={26} color={CORAL} opacity={commLabels}>
            community A
          </Label>
          <Label x={X0 + 7.5 * PITCH - 2} y={72} size={26} color={BLUE} opacity={commLabels}>
            community B
          </Label>
          <Label x={cx0(7) + 16} y={cy0(2) + 4} size={26} color={AMBER_LIT} opacity={pairLabel}>
            2 mirrored cells
          </Label>
          <Label x={cx0(7) + 16} y={cy0(2) + 40} size={28} color={AMBER_LIT} weight={700} opacity={span(T, tAgain, voice.end(5) + 0.6, 0.4, 0.6)}>
            the bridge
          </Label>
          <Label x={X0 + 5 * PITCH - 2} y={72} size={26} opacity={realLbl}>
            real graphs: mostly empty too
          </Label>
          {/* what grows out of the matrix */}
          {['messages', 'communities', 'missing links'].map((w, k) => (
            <Label key={w} x={cx0(7) + CELL / 2} y={cy0(0) + 30 + k * 46} size={28} opacity={branch[k]} color={['#ffffff', INK, INK][k]}>
              {w}
            </Label>
          ))}
          <Label x={X0 + 5 * PITCH - 2} y={72} size={28} opacity={finalLbl}>
            two neighborhoods, one bridge
          </Label>
        </g>
      )}

      {/* ── how empty: 45 possible, 15 used ── */}
      <g>
        <Label x={125} y={118} size={84} weight={700} opacity={n45}>
          {count45}
        </Label>
        <Label x={125} y={152} size={26} color={DIM} opacity={n45}>
          possible
        </Label>
        <Label x={125} y={180} size={22} color={DIM} weight={500} opacity={n45 * win(T, tFortyFive + 0.8, 0.5)}>
          10 × 9 ÷ 2
        </Label>
        <Label x={378} y={118} size={84} weight={700} opacity={n15}>
          15
        </Label>
        <Label x={378} y={152} size={26} color={DIM} opacity={n15}>
          used
        </Label>
      </g>
      {/* glow behind the bridge in the final image */}
      {graphVisible && <Glow uid={UID} x={(pos(4)[0] + pos(5)[0]) / 2} y={pos(4)[1]} r={70} color={AMBER} opacity={0.5 * bridgeOn * (0.6 + 0.4 * Math.sin(T * 1.3))} />}
    </g>
  );
}

export const vizScene = () => scene;
