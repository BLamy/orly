// Graph Learning, chapter 4: two known labels spread over the graph round after round until every node settles on
// its side (node 4 at 5/7 red, pulled both ways); then the thirty missing edges are scored by shared friends, with a
// tie at the top, one in each community, and nothing across the bridge scoring more than one.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  ADJ,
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
  GOOD,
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
  lerp,
  mix,
  placeLerp,
  span,
  win,
} from './cast';
import type { Place } from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;
const UID = 'explained-graphs-4';
type P = [number, number];

// ── label propagation: seeds fixed, every other node takes the mean of its neighbours ─────────────────────────────
const ROUNDS = 24;
const F: number[][] = [Array.from({ length: N }, (_, i) => (i === 0 ? 1 : i === 9 ? 0 : 0.5))];
for (let k = 1; k <= ROUNDS; k++) {
  const f = F[k - 1];
  F.push(f.map((v, i) => (i === 0 || i === 9 ? v : NB[i].reduce((a, j) => a + f[j], 0) / NB[i].length)));
}
// settled: 1, 13/14, 13/14, 6/7, 5/7, 2/7, 3/14, 3/14, 1/7, 0

// ── common neighbours of the absent pairs ─────────────────────────────────
interface Cand {
  a: number;
  b: number;
  shared: number[];
  t: number; // where its badge sits along it
}
const CANDS: Cand[] = [];
for (let a = 0; a < N; a++)
  for (let b = a + 1; b < N; b++)
    if (!ADJ[a][b]) CANDS.push({ a, b, shared: NB[a].filter((k) => ADJ[b][k]), t: 0.5 });
const BADGE_T: Record<string, number> = { '0-3': 0.5, '5-8': 0.7, '1-4': 0.3, '2-4': 0.75, '6-9': 0.25, '7-9': 0.5, '0-5': 0.5, '3-5': 0.5, '4-6': 0.55, '4-7': 0.7, '4-9': 0.5 };
for (const c of CANDS) c.t = BADGE_T[`${c.a}-${c.b}`] ?? 0.5;
const isWinner = (c: Cand) => c.shared.length === 3;
const isTwo = (c: Cand) => c.shared.length === 2;
const ACROSS = ['0-5', '3-5', '4-6', '4-7', '4-9'];
const isAcross = (c: Cand) => ACROSS.includes(`${c.a}-${c.b}`);

// ── when ───────────────────────────────────────────────────────────────────
const tWhat = voice.on(0, 'what is each node');
const tMissing = voice.on(0, 'which edges are missing');
const tRed = voice.on(1, 'this node is red');
const tBlue = voice.on(1, 'that node is blue');
const tEight = voice.on(1, 'the other eight');
const tFlow = voice.on(2, 'labels flow');
const tRound = voice.on(2, 'round after round');
const tEach = voice.on(2, 'each gray node');
const tRace = voice.on(3, 'race outward');
const tMeet = voice.on(3, 'meet at the bridge');
const tSettle = voice.on(3, 'settle');
const tCorrect = voice.on(3, 'every node lands');
const tBridgeNode = voice.on(4, 'bridge node');
const tSeventy = voice.on(4, 'seventy one percent');
const tBoth = voice.on(4, 'evidence on both sides');
const tSplit = voice.on(4, 'split');
const tSecond = voice.at(5);
const tAbsent = voice.on(5, 'which absent edge');
const tCount = voice.on(5, 'count how many');
const tTie = voice.at(6);
const tEachComm = voice.on(6, 'one in each community');
const tThreeF = voice.on(6, 'three friends');
const tBet = voice.on(6, 'bet there');
const tStraddle = voice.on(7, 'no pair straddling');
const tSingle = voice.on(7, 'single neighbor');
const tProtects = voice.on(7, 'protects');
const tFriend = voice.on(8, 'friend suggestions');
const tProtein = voice.on(8, 'protein interactions');
const tFraud = voice.on(8, 'fraud rings');
const tSpread = voice.on(8, 'both tasks spread');
const tLearn = voice.on(8, 'learn how much');

// when each round lands: four slow ones, then faster until settled
const ROUND_AT: number[] = [0];
for (let k = 1; k <= ROUNDS; k++) ROUND_AT.push(k <= 4 ? tRound + (k - 1) * 0.9 : tRound + 3 * 0.9 + 0.9 + ((k - 4) / (ROUNDS - 4)) * (tSettle - (tRound + 3.6)));
const roundAt = (T: number) => {
  let k = 0;
  while (k < ROUNDS && T >= ROUND_AT[k + 1]) k++;
  return k;
};

// ── where ──────────────────────────────────────────────────────────────────
const PFULL: Place = { cx: 640, cy: 318, s: 480 };
const PZOOM: Place = { cx: 582, cy: 330, s: 560 };

const rnd = mulberry32(41);
const DIAL = EDGES.map(() => -2.2 + rnd() * 4.4);

/** a node's colour from its red share: coral, grey in the middle, blue */
const shareColor = (f: number) => (f >= 0.5 ? mix(GREY, CORAL, (f - 0.5) * 2) : mix(GREY, BLUE, (0.5 - f) * 2));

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

  const zoom = win(T, tBridgeNode, 1.3, ease.move) * (1 - win(T, tSecond, 1.3, ease.move));
  const place = placeLerp(PFULL, PZOOM, zoom);
  const r0 = place.s * 0.068;
  const pos = (i: number): P => {
    const g = at(i, place);
    const d = drift(i, T, 2.5);
    return [g[0] + d[0], g[1] + d[1]];
  };

  // values right now
  const k = roundAt(T);
  const u = k < ROUNDS ? ease.move(clamp01((T - ROUND_AT[k]) / 0.35)) : 1;
  const prev = k === 0 ? F[0] : F[k - 1];
  const val = (i: number) => (k === 0 ? F[0][i] : lerp(prev[i], F[k][i], u));
  const seedRed = win(T, tRed, 0.6);
  const seedBlue = win(T, tBlue, 0.6);
  const greyNow = win(T, tEight, 0.6);
  const colorOf = (i: number) => {
    if (i === 0) return mix('#5b6476', CORAL, seedRed);
    if (i === 9) return mix('#5b6476', BLUE, seedBlue);
    return mix('#5b6476', shareColor(val(i)), greyNow);
  };

  const questions = span(T, tWhat, voice.at(1) + 0.6, 0.5, 0.6);
  const q2 = span(T, tMissing, voice.at(1) + 0.6, 0.5, 0.6);
  const known = span(T, tRed, voice.at(5), 0.5, 0.6);
  const knownB = span(T, tBlue, voice.at(5), 0.5, 0.6);
  const pins = win(T, tFlow, 0.6);
  const roundO = span(T, tRound - 0.2, voice.at(4) + 0.4, 0.4, 0.6);
  const ruleO = span(T, tEach, tSettle - 0.1, 0.5, 0.4);
  const settledO = span(T, tSettle, voice.at(4) + 0.3, 0.5, 0.5);
  const ticks = span(T, tCorrect, voice.at(4) + 0.3, 0.5, 0.5);
  const meet = blip(T, tMeet, 1.4);

  const seventy = span(T, tSeventy, voice.end(5) + 0.3, 0.6, 0.6);
  const pulls = span(T, tBoth, tSecond, 0.6, 0.6);
  const node3 = span(T, tBoth + 0.4, tSecond, 0.6, 0.6);
  const splitO = span(T, tSplit, tSecond, 0.5, 0.5);

  const candsIn = win(T, tAbsent, 1.6);
  const candsCount = span(T, tAbsent, tCount - 0.2, 0.5, 0.5);
  const focus03 = span(T, tCount, tTie, 0.5, 0.5);
  const cnRule = span(T, tCount, voice.end(6) + 0.6, 0.5, 0.5);
  const sixOnly = win(T, tTie, 0.7);
  const winners = win(T, tEachComm, 0.6);
  const stars = win(T, tBet, 0.5, ease.pop);
  const across = span(T, tStraddle, tFriend, 0.6, 0.6);
  const acrossLbl = span(T, tStraddle, tFriend, 0.5, 0.5);
  const twosGone = win(T, tStraddle - 0.6, 0.6);
  const protect = win(T, tProtects, 0.8);
  const dials = win(T, tLearn, 0.6);
  const flowing = T > tSpread && T < tSpread + 3.2 ? ((T - tSpread) / 1.1) % 1 : -1;
  const propPulse = T > tFlow && T < tSettle ? ((T - tFlow) / 0.9) % 1 : -1;

  const sharedLit = (n: number) => win(T, tCount + 0.35 + n * 0.42, 0.35, ease.pop);
  const sharedN = [0, 1, 2].filter((n) => T >= tCount + 0.35 + n * 0.42).length;

  return (
    <g>
      <CastDefs uid={UID} />
      <Pool uid={UID} x={place.cx} y={place.cy + 20} rx={place.s * 1.25} ry={place.s * 0.8} />

      {/* candidate edges */}
      {candsIn > 0.01 &&
        CANDS.map((c, n) => {
          const appear = clamp01(candsIn * 32 - n);
          if (appear <= 0) return null;
          const A = pos(c.a);
          const B = pos(c.b);
          const is03 = c.a === 0 && c.b === 3;
          let o = 0.5 * appear;
          let col = '#8f9bb5';
          let w = 2.2;
          // the counting example
          if (focus03 > 0.01) o = lerp(o, is03 ? 1 : 0.15, focus03);
          if (is03 && focus03 > 0.01) col = mix(col, '#ffffff', focus03);
          // six that score at least two
          if (sixOnly > 0.01) {
            const keep = isWinner(c) || isTwo(c);
            o = lerp(o, keep ? 0.85 : 0, sixOnly);
          }
          if (isWinner(c)) {
            col = mix(col, '#ffffff', winners);
            w = 2.2 + 2 * winners;
            o = Math.max(o, sixOnly);
          } else if (isTwo(c)) {
            o *= 1 - 0.55 * winners;
            o *= 1 - twosGone;
          }
          if (isAcross(c)) o = Math.max(o, 0.6 * across);
          if (o <= 0.01) return null;
          return <EdgeLine key={`c${n}`} a={A} b={B} color={col} width={w} opacity={o} dash="7 7" />;
        })}

      {/* edges */}
      {EDGES.map(([a, b], n) => {
        const isB = n === BRIDGE;
        const lit03 = focus03 * (((a === 0 || a === 3) && [1, 2, 4].includes(b)) || ((b === 0 || b === 3) && [1, 2, 4].includes(a)) ? 1 : 0);
        const w = (isB ? 2.4 + 1.2 * protect + 1.2 * meet : 1) * place.s * 0.009;
        return (
          <g key={n}>
            {isB && <EdgeLine a={pos(a)} b={pos(b)} color={AMBER} width={w * 3} opacity={0.16 + 0.2 * protect} />}
            <EdgeLine a={pos(a)} b={pos(b)} color={isB ? AMBER : mix(EDGE, '#ffffff', lit03)} width={w * (1 + lit03)} opacity={isB ? 0.95 : 0.7 + 0.3 * lit03} />
          </g>
        );
      })}

      {/* labels flowing along the edges */}
      {[propPulse, flowing].map((pu, w) =>
        pu < 0
          ? null
          : EDGES.map(([a, b], n) => [
              <Pulse key={`p${w}${n}a`} a={pos(a)} b={pos(b)} u={pu} color={colorOf(a)} r={6} opacity={0.9} />,
              <Pulse key={`p${w}${n}b`} a={pos(b)} b={pos(a)} u={pu} color={colorOf(b)} r={6} opacity={0.9} />,
            ]),
      )}

      {/* the pulls on node 4: one arrow along each of its edges */}
      {pulls > 0.01 &&
        [0, 3, 5].map((src) => {
          const A = pos(src);
          const B = pos(4);
          const dx = B[0] - A[0];
          const dy = B[1] - A[1];
          const L = Math.hypot(dx, dy);
          const ux = dx / L;
          const uy = dy / L;
          const r4 = r0 * 1.3;
          const tip: P = [B[0] - ux * (r4 + 8), B[1] - uy * (r4 + 8)];
          const tail: P = [tip[0] - ux * 90, tip[1] - uy * 90];
          const col = src === 5 ? BLUE_LIT : CORAL_LIT;
          const sl = ((T * 1.2) % 1) * 12;
          return (
            <g key={`pl${src}`} opacity={pulls}>
              <line x1={tail[0]} y1={tail[1]} x2={tip[0] - ux * 12} y2={tip[1] - uy * 12} stroke={col} strokeWidth={8} strokeLinecap="round" strokeDasharray="12 6" strokeDashoffset={-sl} />
              <path d={`M ${tip[0]} ${tip[1]} L ${tip[0] - ux * 22 - uy * 13} ${tip[1] - uy * 22 + ux * 13} L ${tip[0] - ux * 22 + uy * 13} ${tip[1] - uy * 22 - ux * 13} Z`} fill={col} />
            </g>
          );
        })}

      {/* dials: learned weights on the edges */}
      {dials > 0.01 &&
        EDGES.map(([a, b], n) => {
          const A = pos(a);
          const B = pos(b);
          const mx = (A[0] + B[0]) / 2;
          const my = (A[1] + B[1]) / 2;
          const ang = DIAL[n] + Math.sin(T * 1.3 + n) * 0.3;
          return (
            <g key={`d${n}`} opacity={dials}>
              <circle cx={mx} cy={my} r={16} fill="#121829" stroke={INK} strokeWidth={2} />
              <line x1={mx} y1={my} x2={mx + Math.sin(ang) * 12} y2={my - Math.cos(ang) * 12} stroke={AMBER_LIT} strokeWidth={3} strokeLinecap="round" />
            </g>
          );
        })}

      {/* nodes */}
      {Array.from({ length: N }, (_, i) => {
        const p = pos(i);
        const r = i === 4 ? lerp(r0, r0 * 1.3, zoom) : r0;
        const isSeed = i === 0 || i === 9;
        const in03 = focus03 * (i === 0 || i === 3 ? 1 : 0);
        const shared = focus03 > 0.01 && [1, 2, 4].includes(i) ? sharedLit([1, 2, 4].indexOf(i)) * focus03 : 0;
        const col = colorOf(i);
        return (
          <g key={i}>
            {isSeed && pins > 0.01 && <circle cx={p[0]} cy={p[1]} r={r + 11} fill="none" stroke="#ffffff" strokeWidth={3} opacity={pins} />}
            {isSeed && pins > 0.01 && <circle cx={p[0]} cy={p[1]} r={r + 17} fill="none" stroke="#ffffff" strokeWidth={1.5} opacity={pins * 0.6} />}
            {in03 > 0.01 && <circle cx={p[0]} cy={p[1]} r={r + 10} fill="none" stroke="#ffffff" strokeWidth={3} strokeDasharray="6 5" opacity={in03} />}
            {i === 4 && zoom > 0.01 && <circle cx={p[0]} cy={p[1]} r={r + 12} fill="none" stroke="#ffffff" strokeWidth={3} opacity={zoom} />}
            <Disc uid={UID} x={p[0]} y={p[1]} r={r} fill={col} label={String(i)} glow={Math.max(shared, blip(T, tEight + 0.08 * i, 1.0) * (isSeed ? 0 : 0.6), (i === 4 || i === 5) ? meet * 0.8 : 0)} glowColor={shared > 0 ? '#ffffff' : col} />
            {/* a tick: on the correct side */}
            {ticks > 0.01 && (
              <g opacity={ticks * clamp01((T - tCorrect) * 4 - i * 0.35)}>
                <circle cx={p[0] + r * 0.8} cy={p[1] - r * 0.8} r={13} fill={GOOD} />
                <path d={`M ${p[0] + r * 0.8 - 6} ${p[1] - r * 0.8} l 4 5 l 8 -9`} fill="none" stroke="#07140e" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        );
      })}

      {/* badges with the shared-friend counts */}
      {CANDS.map((c, n) => {
        const A = pos(c.a);
        const B = pos(c.b);
        const x = lerp(A[0], B[0], c.t);
        const y = lerp(A[1], B[1], c.t);
        let o = 0;
        let big = 0;
        if (c.a === 0 && c.b === 3) o = Math.max(focus03 * (sharedN > 0 ? 1 : 0), sixOnly);
        else if (isWinner(c) || isTwo(c)) o = sixOnly * (isTwo(c) ? (1 - 0.45 * winners) * (1 - twosGone) : 1);
        if (isAcross(c)) o = across;
        if (isWinner(c)) big = winners;
        if (o <= 0.01) return null;
        const num = c.a === 0 && c.b === 3 && sixOnly < 0.5 ? sharedN : c.shared.length;
        const rr = 18 + 6 * big;
        return (
          <g key={`b${n}`} opacity={o}>
            {isWinner(c) && stars > 0.01 && (
              <path
                d={Array.from({ length: 10 }, (_, q) => {
                  const ang = (Math.PI / 5) * q - Math.PI / 2;
                  const rad = (q % 2 ? 0.45 : 1) * 46 * stars;
                  return `${q ? 'L' : 'M'} ${x + Math.cos(ang) * rad} ${y + Math.sin(ang) * rad}`;
                }).join(' ') + ' Z'}
                fill={AMBER}
                opacity={0.9}
              />
            )}
            <circle cx={x} cy={y} r={rr} fill="#10172a" stroke={isWinner(c) ? '#ffffff' : '#a9b8d8'} strokeWidth={2.5} />
            <text x={x} y={y + rr * 0.42} textAnchor="middle" fontSize={rr * 1.15} fontWeight={800} fill="#ffffff" fontFamily="inherit">
              {num}
            </text>
          </g>
        );
      })}

      {/* ── words ── */}
      <g opacity={questions}>
        <Label x={300} y={72} size={30}>
          what is each node?
        </Label>
        <line x1={300} y1={84} x2={pos(2)[0]} y2={pos(2)[1] - r0 - 6} stroke={INK} strokeWidth={2} opacity={0.5} />
      </g>
      <g opacity={q2}>
        <Label x={980} y={72} size={30}>
          which edges are missing?
        </Label>
        <EdgeLine a={pos(6)} b={pos(9)} color={INK} width={3} dash="7 7" opacity={0.5 + 0.5 * Math.sin(T * 7)} />
      </g>
      <Label x={pos(0)[0] - r0 - 22} y={pos(0)[1] + 9} size={26} anchor="end" color={CORAL_LIT} opacity={known * (1 - zoom)}>
        known: red
      </Label>
      <Label x={pos(9)[0] + r0 + 22} y={pos(9)[1] + 9} size={26} anchor="start" color={BLUE_LIT} opacity={knownB * (1 - zoom)}>
        known: blue
      </Label>
      <Label x={640} y={68} size={30} opacity={span(T, tEight, voice.at(2) + 0.4, 0.5, 0.5)}>
        8 unlabeled
      </Label>
      <Label x={640} y={64} size={30} opacity={ruleO}>
        gray node = average of its neighbors
      </Label>
      <Label x={640} y={98} size={22} color={DIM} weight={500} opacity={ruleO}>
        the two known nodes stay fixed
      </Label>
      <Label x={70} y={84} size={44} weight={700} anchor="start" opacity={roundO * (k > 0 ? 1 : 0)}>
        {`round ${k}`}
      </Label>
      <Label x={640} y={64} size={30} opacity={settledO}>
        {ticks > 0.3 ? 'settled: 5 red-leaning, 5 blue-leaning' : 'settled'}
      </Label>

      {/* node 4: 71% */}
      {(() => {
        const p4 = pos(4);
        const r4 = lerp(r0, r0 * 1.3, zoom);
        return (
          <g>
            <g opacity={seventy * zoom}>
              <Label x={p4[0] + 160} y={p4[1] - 110} size={104} weight={800} color={CORAL_LIT}>
                71%
              </Label>
              <Label x={p4[0] + 160} y={p4[1] - 70} size={26}>
                node 4 red (5/7)
              </Label>
            </g>
            <Label x={p4[0]} y={p4[1] + r4 + 40} size={28} weight={700} color={CORAL_LIT} opacity={seventy * (1 - zoom)}>
              node 4: 71% red
            </Label>
            <Label x={p4[0]} y={p4[1] + r4 + 46} size={28} opacity={splitO * zoom} color={INK}>
              pulled both ways
            </Label>
          </g>
        );
      })()}
      {(() => {
        const p3 = pos(3);
        return (
          <g opacity={node3 * zoom}>
            <Label x={p3[0] - r0 - 24} y={p3[1] - 18} size={44} weight={800} anchor="end" color={CORAL_LIT}>
              86%
            </Label>
            <Label x={p3[0] - r0 - 24} y={p3[1] + 14} size={22} anchor="end" color={INK}>
              node 3 (6/7)
            </Label>
          </g>
        );
      })()}

      <Label x={640} y={64} size={30} opacity={candsCount}>
        45 − 15 = 30 absent edges
      </Label>
      <Label x={640} y={64} size={30} opacity={cnRule}>
        common neighbors = shared friends
      </Label>
      <Label x={640} y={64} size={30} opacity={acrossLbl}>
        across the bridge: 1 shared
      </Label>
      {[
        ['friend suggestions', tFriend, 250],
        ['protein interactions', tProtein, 640],
        ['fraud rings', tFraud, 1030],
      ].map(([w, t, x]) => (
        <Label key={w as string} x={x as number} y={66} size={30} opacity={win(T, t as number, 0.5)}>
          {w as string}
        </Label>
      ))}
      <Label x={640} y={106} size={24} color={DIM} weight={500} opacity={win(T, tLearn, 0.5)}>
        some real systems learn the weights
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
