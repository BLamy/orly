// Graph Learning, chapter 2: every disc carries its feature (a coral share and a blue share). Three neighbours and
// itself vote at the bridge node, 3 ÷ 4 = 0.75, then every node averages at once, and a second layer carries the
// blend one ring deeper.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBER_LIT,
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
  GREY,
  INK,
  Label,
  N,
  NB,
  Pool,
  Pulse,
  at,
  blip,
  clamp01,
  drift,
  featColor,
  lerp,
  mix,
  mono,
  placeLerp,
  rgba,
  span,
  win,
} from './cast';
import type { Place } from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;
const UID = 'explained-graphs-2';
type P = [number, number];

// ── the real averaging: mean of itself and its neighbours ──────────────────
const H0 = Array.from({ length: N }, (_, i) => (i < 5 ? 1 : 0)); // red share; blue = 1 − red
const layer = (h: number[]) => h.map((_, i) => {
  const s = [i, ...NB[i]];
  return s.reduce((a, j) => a + h[j], 0) / s.length;
});
const H1 = layer(H0); // node 4 = 0.75, node 5 = 0.2
const H2 = layer(H1); // node 0, 3 = 0.9375; 4 = 0.7375; 5 = 0.19; 6, 7 = 0.05; 9 = 0.0667

// ── when ───────────────────────────────────────────────────────────────────
const tOrder = voice.on(0, 'fixed order');
const tNeither = voice.on(0, 'neither');
const tFour = voice.on(0, 'node four');
const tFive = voice.on(0, 'node five');
const tConnected = voice.on(0, 'just connected');
const tFeature = voice.on(1, 'feature vector');
const tTrading = voice.on(1, 'trading messages');
const tNobody = voice.on(1, 'nobody else');
const tWatch = voice.at(2);
const tRed = voice.on(2, 'fully red');
const tThree = voice.on(2, 'three neighbors');
const tSends = voice.on(3, 'sends');
const tEdge = voice.after(3, 'edge');
const tCollects = voice.on(3, 'collects');
const tOwn = voice.on(3, 'adds its own');
const tAvg = voice.on(3, 'takes the average');
const tLater = voice.on(3, 'learned weights');
const tRedVotes = voice.on(4, 'three red votes');
const tBlueVote = voice.on(4, 'one blue vote');
const tAveraged = voice.on(4, 'averaged');
const tQuarters = voice.on(4, 'three quarters red');
const tQuarter = voice.on(4, 'one quarter blue');
const tLearned = voice.on(4, 'just learned');
const tBack = voice.at(5);
const tEvery = voice.on(5, 'every node does this');
const tRule = voice.on(5, 'with the same rule');
const tOneLayer = voice.on(5, 'one layer');
const tOnly = voice.on(6, 'only the bridge');
const tHop = voice.on(6, 'every node has learned');
const tSecond = voice.on(7, 'stack a second layer');
const tTwoHops = voice.on(7, 'two hops');
const tTint = voice.on(7, 'purple tint');
const tReach = voice.on(7, 'depth in a graph');
const tWeights = voice.on(8, 'learned weights');
const tTrust = voice.on(8, 'how much to trust');
const tSkeleton = voice.on(8, 'but the skeleton');
const tLocal = voice.on(9, 'local exchanges');
const tSums = voice.on(9, 'sums up');
const tLimit = voice.on(9, 'but message passing has a limit');
const tPlaces = voice.on(9, 'some different places');
const tSame = voice.on(9, 'look exactly the same');

// layer moments: the pulses run, then the discs change
const L1_SEND = tEvery;
const L1_LAND = tEvery + 1.1;
const L2_SEND = tSecond + 0.2;
const L2_LAND = tSecond + 1.3;

// ── where ──────────────────────────────────────────────────────────────────
const PFULL: Place = { cx: 640, cy: 294, s: 500 };
const PZOOM: Place = { cx: 590, cy: 340, s: 560 }; // every node stays on the stage
const PLEFT: Place = { cx: 372, cy: 300, s: 345 };
const ROW_ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const SHUF1 = [7, 2, 9, 4, 0, 6, 1, 8, 5, 3]; // slot of each node after the first jumble
const SHUF2 = [3, 8, 0, 6, 9, 1, 5, 2, 7, 4];
const slotX = (k: number) => 190 + k * 100;
const VX = 486; // first vote dot
const VSTEP = 72; // four characters of 30px mono, so the sums sit under the dots
const VY = 168;

// dials and trust widths for the "learned weights" sketch
const rnd = mulberry32(17);
const DIAL = EDGES.map(() => -2.2 + rnd() * 4.4);
const TRUST = EDGES.map(() => 0.45 + rnd() * 1.9);

// the twin places: a ring of six and two triangles, every node with two neighbours
const HEX: P[] = Array.from({ length: 6 }, (_, k) => [850 + 88 * Math.cos((Math.PI / 3) * k - Math.PI / 2), 300 + 88 * Math.sin((Math.PI / 3) * k - Math.PI / 2)]);
const TRI: P[] = [
  ...Array.from({ length: 3 }, (_, k): P => [1110 + 58 * Math.cos(((2 * Math.PI) / 3) * k - Math.PI / 2), 222 + 58 * Math.sin(((2 * Math.PI) / 3) * k - Math.PI / 2)]),
  ...Array.from({ length: 3 }, (_, k): P => [1110 + 58 * Math.cos(((2 * Math.PI) / 3) * k + Math.PI / 2), 392 + 58 * Math.sin(((2 * Math.PI) / 3) * k + Math.PI / 2)]),
];
const HEX_E: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]];
const TRI_E: [number, number][] = [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]];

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

  // ── place of the graph ──
  const zoomIn = win(T, tWatch, 1.4, ease.move);
  const zoomOut = win(T, tBack, 1.3, ease.move);
  const toLeft = win(T, tLimit, 1.3, ease.move);
  let place = placeLerp(PFULL, PZOOM, zoomIn * (1 - zoomOut));
  place = placeLerp(place, PLEFT, toLeft);
  const r0 = place.s * 0.068;

  // ── the row of slots (line 0) ──
  const toRow = win(T, tOrder, 0.9, ease.move);
  const backToGraph = win(T, tConnected, 1.0, ease.move);
  const rowness = toRow * (1 - backToGraph);
  const sh1 = win(T, tNeither, 0.6, ease.move);
  const sh2 = win(T, tNeither + 1.3, 0.6, ease.move);
  const slotOf = (i: number) => lerp(lerp(ROW_ORDER.indexOf(i), SHUF1[i], sh1), SHUF2[i], sh2);

  const pos = (i: number): P => {
    const g = at(i, place);
    const d = drift(i, T, 2.5);
    const gx = g[0] + d[0];
    const gy = g[1] + d[1];
    if (rowness <= 0.001) return [gx, gy];
    const hop = Math.sin(Math.PI * clamp01(sh1 < 1 ? sh1 : sh2)) * (i % 2 ? -36 : 36) * (sh1 > 0 && sh2 < 1 ? 1 : 0);
    return [lerp(gx, slotX(slotOf(i)), rowness), lerp(gy, 300 + hop, rowness)];
  };

  // ── feature values right now ──
  const land1 = win(T, L1_LAND, 0.7, ease.move);
  const land2 = win(T, L2_LAND, 0.9, ease.move);
  const node4Quarter = win(T, tQuarters, 0.9, ease.move);
  const red = (i: number) => {
    let v = lerp(H0[i], H1[i], land1);
    if (i === 4) v = lerp(H0[4], H1[4], Math.max(node4Quarter, land1));
    return lerp(v, H2[i], land2);
  };

  // ── focus on node 4 ──
  const focus = zoomIn * (1 - zoomOut);
  const big4 = focus;
  const dimFar = (i: number) => (i === 4 || i === 0 || i === 3 || i === 5 ? 1 : 1 - 0.68 * focus);
  const nbRings = span(T, tThree, tBack, 0.4, 0.6);

  // votes travelling in (line 3)
  const vote = (k: number) => win(T, tSends + 0.12 * k, tEdge - tSends + 0.1, ease.move); // along the edge; k: 0 from node 0, 1 from node 3, 2 from node 5
  const lift = (k: number) => win(T, tCollects + 0.12 * k, 0.9, ease.move); // then up into the row
  const ownVote = win(T, tOwn, 0.8, ease.pop);
  const votesIntoNode = win(T, tQuarters, 0.9, ease.move);
  const votesO = 1 - votesIntoNode;
  const avgLbl = span(T, tAvg, tBack, 0.5, 0.5);
  const laterLbl = span(T, tLater, tBack, 0.5, 0.5);
  const redRow = span(T, tRedVotes, tBack, 0.5, 0.5);
  const blueRow = span(T, tBlueVote, tBack, 0.5, 0.5);
  const resRed = span(T, tAveraged, tBack, 0.5, 0.5);
  const resBlue = span(T, tAveraged + 0.2, tBack, 0.5, 0.5);
  const eqRed = win(T, tQuarters, 0.4);
  const eqBlue = win(T, tQuarter, 0.4);

  // labels on node 4 / node 5 values
  const tag4 = span(T, tRed, voice.end(7) + 0.6, 0.5, 0.6);
  const tag5 = span(T, L1_LAND + 0.3, voice.end(7) + 0.6, 0.5, 0.6);

  const pulsesAt = (t0: number, T1: number) => (T1 > t0 && T1 < t0 + 1.4 ? (T1 - t0) / 1.1 : -1);
  const p1 = pulsesAt(L1_SEND, T);
  const p2 = pulsesAt(L2_SEND, T);
  const pTrade = T > tTrading && T < tNobody + 0.4 ? ((T - tTrading) / 1.15) % 1 : -1;
  const pLoop = T > tLocal && T < tLimit + 0.2 ? ((T - tLocal) / 1.3) % 1 : -1;

  const halo1 = span(T, tHop, tTwoHops, 0.8, 0.6);
  const reach2 = span(T, tTwoHops, tWeights - 0.3, 0.8, 0.6);
  const changed = span(T, tOnly, tSecond, 0.5, 0.5);
  const tinted2 = span(T, tTint, D + 1, 0.6, 0.6) * (1 - toLeft * 0);
  const dials = span(T, tWeights, tSkeleton, 0.6, 0.6);
  const trust = span(T, tTrust, tSkeleton, 0.8, 0.8);
  const sumsGlow = span(T, tSums, tLimit, 0.6, 0.6);

  const layerN = T >= L2_LAND ? 2 : T >= L1_LAND ? 1 : 0;
  const layerO = span(T, tOneLayer - 0.6, tLimit, 0.5, 0.5);

  // the jumble labels
  const orderLbl = span(T, tNeither, tConnected + 0.4, 0.4, 0.5);

  const twin = win(T, tLimit + 0.6, 1.0, ease.move);
  const twinSame = win(T, tSame, 0.6);

  return (
    <g>
      <CastDefs uid={UID} />
      <Pool uid={UID} x={place.cx} y={place.cy + 20} rx={place.s * 1.25} ry={place.s * 0.8} />

      {/* slots of a fixed-size input */}
      {rowness > 0.01 && (
        <g opacity={rowness}>
          {Array.from({ length: N }, (_, k) => (
            <rect key={k} x={slotX(k) - 42} y={300 - 42} width={84} height={84} rx={12} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="6 6" opacity={0.6} />
          ))}
        </g>
      )}
      <Label x={640} y={180} size={34} opacity={orderLbl}>
        no first, no last
      </Label>

      {/* reach: the edges a node has heard along, glowing purple */}
      {(halo1 > 0.01 || reach2 > 0.01) &&
        EDGES.map(([a, b], k) => {
          const one = a === 4 || b === 4 || a === 5 || b === 5 ? halo1 : 0;
          const ring2 = [0, 3, 6, 7, 9];
          const two = k !== BRIDGE && (ring2.includes(a) || ring2.includes(b)) && !(a === 4 || b === 4 || a === 5 || b === 5) ? reach2 : 0;
          const near = (a === 4 || b === 4 || a === 5 || b === 5) ? reach2 : 0;
          const o = Math.max(one, near, two * 0.8);
          if (o <= 0.01) return null;
          return <EdgeLine key={`r${k}`} a={pos(a)} b={pos(b)} color={mix(CORAL_LIT, BLUE_LIT, 0.5)} width={place.s * 0.034} opacity={0.32 * o} />;
        })}

      {/* edges */}
      {EDGES.map(([a, b], k) => {
        const isBridge = k === BRIDGE;
        const inRow = rowness;
        const show = isBridge ? Math.max(1 - inRow, 0) : 1 - inRow;
        const op = Math.min(dimFar(a), dimFar(b));
        const w = (isBridge ? 2.4 : 1) * place.s * 0.009 * lerp(1, TRUST[k], trust);
        const into4 = (a === 4 || b === 4) && k !== BRIDGE ? 0 : 0;
        return (
          <g key={k} opacity={op}>
            {isBridge && <EdgeLine a={pos(a)} b={pos(b)} color={AMBER} width={w * 3} opacity={0.16 * show} />}
            <EdgeLine
              a={pos(a)}
              b={pos(b)}
              color={isBridge ? AMBER : mix(EDGE, '#ffffff', into4 + 0.25 * trust)}
              width={w * (1 + 0.6 * blip(T, tConnected + 0.4, 1.2) * (isBridge ? 1 : 0))}
              opacity={(isBridge ? 0.95 : 0.7) * show}
            />
          </g>
        );
      })}

      {/* messages: along edges only */}
      {[pTrade, p1, p2, pLoop].map((u, w) =>
        u < 0
          ? null
          : EDGES.map(([a, b], k) => [
              <Pulse key={`${w}-${k}a`} a={pos(a)} b={pos(b)} u={u} color={featColor(red(a))} r={6} />,
              <Pulse key={`${w}-${k}b`} a={pos(b)} b={pos(a)} u={u} color={featColor(red(b))} r={6} />,
            ]),
      )}
      {/* nobody else: a message with no edge goes nowhere */}
      {span(T, tNobody, tNobody + 1.6, 0.3, 0.5) > 0.01 &&
        (() => {
          const A = pos(2);
          const B = pos(7);
          const o = span(T, tNobody, tNobody + 1.6, 0.3, 0.5);
          const mx = (A[0] + B[0]) / 2;
          const my = (A[1] + B[1]) / 2 + 70;
          return (
            <g opacity={o}>
              <path d={`M ${A[0]} ${A[1]} Q ${mx} ${my + 60} ${B[0]} ${B[1]}`} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="6 8" />
              <circle cx={mx} cy={my + 30} r={20} fill="rgba(6,9,18,0.9)" stroke={INK} strokeWidth={3} />
              <line x1={mx - 10} y1={my + 20} x2={mx + 10} y2={my + 40} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
              <line x1={mx + 10} y1={my + 20} x2={mx - 10} y2={my + 40} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
            </g>
          );
        })()}

      {/* dials: a learned number on every message */}
      {dials > 0.01 &&
        EDGES.map(([a, b], k) => {
          const A = pos(a);
          const B = pos(b);
          const mx = (A[0] + B[0]) / 2;
          const my = (A[1] + B[1]) / 2;
          const ang = DIAL[k] + Math.sin(T * 1.4 + k) * 0.25;
          return (
            <g key={`d${k}`} opacity={dials}>
              <circle cx={mx} cy={my} r={17} fill="#121829" stroke={INK} strokeWidth={2} />
              <line x1={mx} y1={my} x2={mx + Math.sin(ang) * 13} y2={my - Math.cos(ang) * 13} stroke={AMBER_LIT} strokeWidth={3} strokeLinecap="round" />
              <circle cx={mx} cy={my} r={2.5} fill={INK} />
            </g>
          );
        })}

      {/* nodes */}
      {Array.from({ length: N }, (_, i) => {
        const p = pos(i);
        const r = i === 4 ? lerp(r0, r0 * 1.55, big4) : r0;
        const v = red(i);
        const watch = i === 4 ? span(T, tWatch, tBack, 0.5, 0.6) : 0;
        const nb = i === 0 || i === 3 || i === 5 ? nbRings : 0;
        const hl = (i === 4 ? blip(T, tFour, 1.4) : 0) + (i === 5 ? blip(T, tFive, 1.4) : 0);
        const ch = (i === 4 || i === 5) ? changed : 0;
        const t2 = tinted2 * (H2[i] > 0.001 && H2[i] < 0.999 ? 1 : 0);
        const mixed = Math.max(ch, t2);
        const glow = Math.max(hl, blip(T, tFeature, 1.2), sumsGlow * 0.55, blip(T, L1_LAND, 1.0) * (i === 4 || i === 5 ? 1 : 0), blip(T, L2_LAND, 1.0) * (H2[i] !== H1[i] ? 1 : 0));
        return (
          <g key={i} opacity={dimFar(i)}>
            {mixed > 0.01 && <circle cx={p[0]} cy={p[1]} r={r + 10} fill="none" stroke={mix(CORAL_LIT, BLUE_LIT, 0.5)} strokeWidth={4} opacity={mixed} />}
            {watch > 0.01 && <circle cx={p[0]} cy={p[1]} r={r + 12} fill="none" stroke="#ffffff" strokeWidth={3.5} opacity={watch} />}
            {nb > 0.01 && <circle cx={p[0]} cy={p[1]} r={r + 9} fill="none" stroke="#ffffff" strokeWidth={2} opacity={nb * 0.85} strokeDasharray="5 5" />}
            {(i === 4 || i === 5) && <circle cx={p[0]} cy={p[1]} r={r + 5} fill="none" stroke={AMBER} strokeWidth={2.5} opacity={0.75 * (1 - rowness) * (1 - watch)} />}
            <Disc uid={UID} x={p[0]} y={p[1]} r={r} red={v} label={String(i)} glow={glow} glowColor={featColor(v)} />
          </g>
        );
      })}

      {/* the votes at node 4 */}
      {T > tSends && votesO > 0.01 && (
        <g opacity={votesO * (1 - zoomOut)}>
          {[0, 3, 5, 4].map((src, k) => {
            const u = k < 3 ? vote(k) : ownVote;
            if (u <= 0.001) return null;
            const from = pos(src);
            const p4 = pos(4);
            const to: P = [VX + k * VSTEP, VY];
            // travel along the edge into node 4, then up into the row
            let x: number;
            let y: number;
            if (k < 3) {
              const b = lift(k);
              const a = lerp(0.18 + 0.44 * u, 1, b); // from the rim of its own node to the rim of node 4, then in
              x = lerp(lerp(from[0], p4[0], a), to[0], b);
              y = lerp(lerp(from[1], p4[1], a), to[1], b);
            } else {
              x = lerp(p4[0], to[0], u);
              y = lerp(p4[1], to[1], u);
            }
            const tgt = pos(4);
            const into = votesIntoNode;
            x = lerp(x, tgt[0], into);
            y = lerp(y, tgt[1], into);
            const col = src === 5 ? BLUE : CORAL;
            const pulse = (k < 3 && col === CORAL ? blip(T, tRedVotes, 1.0) : 0) + (src === 5 ? blip(T, tBlueVote, 1.0) : 0);
            return <Disc key={k} uid={UID} x={x} y={y} r={27 + 5 * pulse} red={src === 5 ? 0 : 1} label={String(src)} glow={pulse} />;
          })}
          {/* the two sums, one under the other, each digit under its vote */}
          <text x={VX - 9} y={VY + 70} fontFamily={mono} fontSize={30} fontWeight={700} fill={CORAL_LIT} opacity={redRow} style={{ paintOrder: 'stroke' }} stroke="rgba(6,9,18,0.85)" strokeWidth={4}>
            1 + 1 + 1 + 0 = 3
          </text>
          <text x={VX - 9} y={VY + 108} fontFamily={mono} fontSize={30} fontWeight={700} fill={BLUE_LIT} opacity={blueRow} style={{ paintOrder: 'stroke' }} stroke="rgba(6,9,18,0.85)" strokeWidth={4}>
            0 + 0 + 0 + 1 = 1
          </text>
        </g>
      )}
      {/* the results */}
      <g opacity={1 - zoomOut}>
        <Label x={1000} y={170} size={44} weight={700} color={CORAL_LIT} anchor="start" opacity={resRed}>
          {`3 ÷ 4${eqRed > 0.5 ? ' = 0.75' : ''}`}
        </Label>
        <Label x={1000} y={232} size={44} weight={700} color={BLUE_LIT} anchor="start" opacity={resBlue}>
          {`1 ÷ 4${eqBlue > 0.5 ? ' = 0.25' : ''}`}
        </Label>
      </g>
      <Label x={575} y={92} size={28} opacity={avgLbl * (1 - zoomOut)}>
        new = average of itself + 3 neighbors
      </Label>
      <Label x={575} y={126} size={22} color={DIM} weight={500} opacity={laterLbl * (1 - win(T, tRedVotes, 0.5)) * (1 - zoomOut)}>
        the averaging step; learned weights come later
      </Label>

      {/* values on node 4 and node 5 */}
      {(() => {
        const p4 = pos(4);
        const p5 = pos(5);
        const r4 = lerp(r0, r0 * 1.55, big4);
        const v4 = red(4);
        const txt4 = v4 > 0.999 ? 'node 4: all red (1, 0)' : `(${v4.toFixed(v4 > 0.74 && v4 < 0.76 ? 2 : 4)}, ${(1 - v4).toFixed(v4 > 0.74 && v4 < 0.76 ? 2 : 4)})`;
        const v5 = red(5);
        const txt5 = `(${v5.toFixed(2)}, ${(1 - v5).toFixed(2)})`;
        const settled4 = v4 > 0.999 || Math.abs(v4 - 0.75) < 0.002 || Math.abs(v4 - 0.7375) < 0.0005;
        const settled5 = Math.abs(v5 - 0.2) < 0.002 || Math.abs(v5 - 0.19) < 0.002;
        return (
          <g>
            <Label x={p4[0] - (1 - focus) * 30} y={p4[1] + r4 + 40} size={28} color={INK} opacity={tag4 * (settled4 ? 1 : 0.0) * (1 - span(T, tSends, tCollects + 0.9, 0.4, 0.4))} anchor="middle">
              {txt4}
            </Label>
            <Label x={p5[0] + 30} y={p5[1] + r0 + 40} size={28} color={INK} opacity={tag5 * (settled5 ? 1 : 0) * (1 - focus)}>
              {txt5}
            </Label>
          </g>
        );
      })()}

      {/* feature vector names */}
      {(() => {
        const o = span(T, tFeature, tWatch, 0.5, 0.5);
        const p0 = pos(0);
        const p9 = pos(9);
        return (
          <g opacity={o}>
            <Label x={640} y={64} size={30}>
              feature vector = (red share, blue share)
            </Label>
            <Label x={p0[0] - r0 - 14} y={p0[1] + 10} size={28} color={CORAL_LIT} anchor="end">
              (1, 0)
            </Label>
            <Label x={p9[0]} y={p9[1] + r0 + 38} size={28} color={BLUE_LIT}>
              (0, 1)
            </Label>
            <Label x={640} y={98} size={22} color={DIM} weight={500}>
              made-up starting values
            </Label>
          </g>
        );
      })()}

      {/* layer counter and rule */}
      <Label x={70} y={84} size={44} weight={700} anchor="start" opacity={layerO * (layerN > 0 ? 1 : 0)}>
        {`layer ${layerN}`}
      </Label>
      <Label x={640} y={64} size={30} opacity={span(T, tRule, voice.end(5) + 0.8, 0.5, 0.5)}>
        same rule, all nodes, at once
      </Label>
      <Label x={640} y={64} size={30} opacity={span(T, tOnly, tHop - 0.1, 0.5, 0.4)}>
        nodes 4 and 5 changed
      </Label>
      <Label x={640} y={64} size={30} opacity={span(T, tHop, tSecond, 0.5, 0.4)}>
        one layer = one hop
      </Label>
      <Label x={640} y={64} size={30} opacity={span(T, tTwoHops, tReach, 0.5, 0.4)}>
        2 layers = 2 hops: node 5’s blue reaches 0 and 3
      </Label>
      <Label x={640} y={64} size={34} weight={700} opacity={span(T, tReach, voice.end(7) + 0.6, 0.5, 0.5)}>
        depth = reach
      </Label>
      <Label x={640} y={64} size={30} opacity={span(T, tWeights, tSkeleton, 0.5, 0.4)}>
        a learned dial on every message
      </Label>
      <Label x={640} y={98} size={22} color={DIM} weight={500} opacity={span(T, tWeights, tSkeleton, 0.5, 0.4)}>
        a sketch: made-up weights
      </Label>
      <Label x={640} y={64} size={30} opacity={span(T, tSkeleton, tLimit - 0.2, 0.5, 0.5)}>
        the averaging is the skeleton
      </Label>

      {/* the limit: different places that look the same */}
      {twin > 0.01 && (
        <g opacity={twin}>
          {HEX_E.map(([a, b], k) => (
            <EdgeLine key={`he${k}`} a={HEX[a]} b={HEX[b]} color={mix(EDGE, '#ffffff', twinSame * (k === 5 || k === 0 ? 1 : 0))} width={3} opacity={0.8} u={win(T, tLimit + 0.6 + k * 0.08, 0.5, ease.draw)} />
          ))}
          {TRI_E.map(([a, b], k) => (
            <EdgeLine key={`te${k}`} a={TRI[a]} b={TRI[b]} color={mix(EDGE, '#ffffff', twinSame * (k === 0 || k === 2 ? 1 : 0))} width={3} opacity={0.8} u={win(T, tLimit + 0.9 + k * 0.08, 0.5, ease.draw)} />
          ))}
          {HEX.map((q, k) => (
            <g key={`h${k}`}>
              {k === 0 && <circle cx={q[0]} cy={q[1]} r={30} fill="none" stroke="#ffffff" strokeWidth={3} opacity={twinSame} />}
              <Disc uid={UID} x={q[0] + Math.sin(T * 0.7 + k) * 1.5} y={q[1]} r={20} fill={GREY} />
            </g>
          ))}
          {TRI.map((q, k) => (
            <g key={`t${k}`}>
              {k === 0 && <circle cx={q[0]} cy={q[1]} r={30} fill="none" stroke="#ffffff" strokeWidth={3} opacity={twinSame} />}
              <Disc uid={UID} x={q[0] + Math.sin(T * 0.7 + k + 2) * 1.5} y={q[1]} r={20} fill={GREY} />
            </g>
          ))}
          <Label x={985} y={312} size={48} weight={700} opacity={twinSame}>
            =
          </Label>
          <Label x={975} y={92} size={28} opacity={win(T, tPlaces, 0.5)}>
            different places, same view
          </Label>
          <Label x={975} y={500} size={22} color={DIM} weight={500} opacity={twinSame}>
            the Weisfeiler-Lehman limit · a sketch
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
