// The Key-Value Store, chapter 3: the five-machine ring with user:42 at B — one copy dies with B, then the write fans
// clockwise to C and D, a year of days shows what three copies buy, and B dies again without losing the key.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BAD,
  CopyCard,
  DIM,
  FONT,
  GOOD,
  INK,
  KEY,
  KeyChip,
  Label,
  MONO,
  NODE_IDS,
  NODE_S,
  NodeTile,
  OUR_S,
  Pool,
  Ring,
  backOut,
  clamp,
  depthScale,
  lerp,
  mix,
  ramp,
  ringPt,
  span,
  win,
} from './cast';
import type { NodeId, RingGeom } from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;

const T = {
  e0: voice.end(0),
  nodeB: voice.on(0, 'node B'),
  oneCopy: voice.on(0, 'one copy'),
  l1: voice.at(1),
  fails: voice.on(1, 'fails'),
  copied: voice.on(1, 'copied anywhere else'),
  gone: voice.on(1, 'simply gone'),
  e1: voice.end(1),
  die: voice.on(2, 'node B die'),
  hadOne: voice.on(2, 'copy'),
  zero: voice.on(2, 'now it has zero'),
  e2: voice.end(2),
  bet: voice.on(3, 'a bet'),
  rewind: voice.on(3, 'Rewind'),
  e3: voice.end(3),
  write: voice.on(4, 'write'),
  hands: voice.on(4, 'hands copies'),
  cAnd: voice.on(4, 'C and'),
  dDot: voice.on(4, 'D'),
  three: voice.on(4, 'Three copies'),
  thatsN: voice.on(4, "That's N"),
  e4: voice.end(4),
  l5: voice.at(5),
  pref: voice.on(5, 'preference list'),
  hold: voice.on(5, 'hold your replicas'),
  e5: voice.end(5),
  l6: voice.at(6),
  oneNode: voice.on(6, 'One node'),
  nines: voice.on(6, 'three nines'),
  down: voice.on(6, 'down almost nine hours'),
  parallel: voice.on(6, 'Put three in parallel'),
  inParallel: voice.on(6, 'parallel'),
  e6: voice.end(6),
  nine: voice.on(7, 'Nine nines'),
  rounding: voice.on(7, 'rounding error'),
  different: voice.on(7, 'different machines'),
  e7: voice.end(7),
  l8: voice.at(8),
  kill: voice.on(8, 'kill B again'),
  reads: voice.on(8, 'reads'),
  route: voice.on(8, 'route to the survivors'),
  e8: voice.end(8),
  outlives: voice.on(9, 'outlives the writer'),
  comeBack: voice.on(9, 'B can even come back'),
  catchUp: voice.on(9, 'quietly catch up'),
  e9: voice.end(9),
  truth: voice.on(10, 'three copies of the truth'),
  disagree: voice.on(10, 'disagree'),
  right: voice.on(10, "who's right"),
};

// ───────────────────────── geometry ─────────────────────────

const G: RingGeom = { cx: 560, cy: 290, rx: 330, ry: 178 };
const CARD_UP = 60;
const at = (s: number) => ringPt(((s % 1) + 1) % 1, G);
const cardAt = (s: number) => {
  const p = at(s);
  return { x: p.x, y: p.y - CARD_UP * depthScale(p.depth) };
};

const PREF: NodeId[] = ['B', 'C', 'D', 'E', 'A'];
const STRIP_Y = 300;
const stripX = (i: number) => G.cx + (i - 2) * 74;

// a year: one square per day, 33 × 12, the first 365 used
const COLS = 33;
const PITCH = 17;
const SQ = 14;
const GRID_X = 470;
const GRID_Y = 196;
const SLIVER_DAY = 205;
const dayXY = (d: number) => ({ x: GRID_X + (d % COLS) * PITCH, y: GRID_Y + Math.floor(d / COLS) * PITCH });
const SLIVER = (8 + 45 / 60 + 57 / 3600) / 24; // 8 h 45 min 57 s of one day

// the dissolving copy: specks that drift and fade
const rnd = mulberry32(303);
const SPECKS = Array.from({ length: 14 }, () => ({ dx: (rnd() - 0.5) * 120, dy: -20 + rnd() * 110, r: 3 + rnd() * 4 }));

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ───────────────────────── render ─────────────────────────

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);

  const appear = ramp(t, 0, 1.3, backOut);
  const rew = ramp(t, T.rewind, 1.2);
  const sOff = -rew; // one full turn back: every position returns where it was
  const spin = t * 0.6;

  // ── node states
  const deadB = Math.max(ramp(t, T.die, 0.7) * (1 - ramp(t, T.rewind + 0.5, 0.6)), ramp(t, T.kill + 0.2, 0.7) * (1 - ramp(t, T.comeBack, 0.8)));
  const flickerB = T.fails <= t && t < T.fails + 1 ? 0.5 + 0.5 * Math.cos((t - T.fails) * 30) : 1;
  const landC = ramp(t, T.cAnd - 0.25, 0.3);
  const landD = ramp(t, T.dDot - 0.1, 0.3);
  const shrink = ramp(t, T.l6, 1.3) * (1 - ramp(t, T.l8 - 0.2, 1.3));

  // ── B's own card
  const firstCard = ramp(t, T.oneCopy, 0.5, backOut);
  const dissolve = ramp(t, T.hadOne + 0.3, 1.3, (u) => u);
  const restoreCard = ramp(t, T.rewind + 0.6, 0.5, backOut);
  const goneFlicker = T.gone <= t && t < T.gone + 0.9 ? 0.35 + 0.65 * Math.abs(Math.cos((t - T.gone) * 9)) : 1;
  const bCardOp = t < T.rewind ? firstCard * (1 - dissolve) * goneFlicker : t < T.kill ? restoreCard : 1 - ramp(t, T.kill + 0.3, 0.9);
  const catchCard = ramp(t, T.catchUp, 1.2);

  // ── the fan-out: copies walking clockwise to C and D
  const toC = ramp(t, T.hands + 0.3, T.cAnd - T.hands - 0.3);
  const toD = ramp(t, T.hands, T.dDot + 0.15 - T.hands);
  const flying = t >= T.hands && t < T.dDot + 0.2;

  // ── versions at the end
  const disagree = ramp(t, T.truth, 0.8);
  const newAtB = T.disagree + 0.5;
  const newAtC = T.disagree + 1.4;
  const ver = (id: NodeId) => ((id === 'B' && t >= newAtB) || (id === 'C' && t >= newAtC) ? 'v2' : 'v1');
  const cardScale = 1 + disagree * 0.3;
  const newFly = ramp(t, newAtB, newAtC - newAtB);

  const litOf = (id: NodeId) => {
    if (id === 'B') return Math.max(bCardOp, catchCard) * (1 - deadB) * flickerB;
    if (id === 'C') return landC;
    if (id === 'D') return landD;
    return 0;
  };
  const glowOf = (id: NodeId) => {
    if (id === 'B') return ramp(t, T.nodeB, 0.6) * (1 - ramp(t, T.e1, 1)) + ramp(t, T.comeBack, 0.5) * (1 - ramp(t, T.e9, 0.8)) * 0.6;
    const outl = Math.sin(Math.PI * span(t, T.outlives, T.outlives + 1.4));
    const diff = ramp(t, T.different, 0.5) * (1 - ramp(t, T.e7 + 0.1, 0.5));
    if (id === 'C' || id === 'D') return Math.max(ramp(t, T.three, 0.5) * (1 - ramp(t, T.e4, 0.8)), outl, diff, ramp(t, T.kill + 0.6, 0.5) * (1 - ramp(t, T.e8, 0.8)));
    return 0;
  };

  // ── ring group transform (shrinks aside for the year)
  const rk = lerp(1, 0.46, shrink);
  const rx = lerp(G.cx, 210, shrink);
  const ry = lerp(G.cy, 300, shrink);
  const ringXf = `translate(${rx},${ry}) scale(${rk}) translate(${-G.cx},${-G.cy})`;

  // nodes sorted back to front
  const nodes = NODE_IDS.map((id) => ({ id, p: at(NODE_S[id] + sOff) })).sort((a, b) => a.p.depth - b.p.depth);

  // three glowing arc B → D
  const arcOp = ramp(t, T.three, 0.6) * (1 - ramp(t, T.e4, 0.8));
  let arcD = '';
  for (let k = 0; k <= 40; k++) {
    const p = at(lerp(NODE_S.B, NODE_S.D, k / 40) + sOff);
    arcD += `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }

  // dashed empty paths B → C and B → D (line 1)
  const emptyOp = win(t, T.copied, T.e1, 0.5, 0.5);
  const ghostPath = (s1: number) => {
    let d = '';
    for (let k = 0; k <= 30; k++) {
      const p = cardAt(lerp(NODE_S.B, s1, k / 30));
      d += `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }
    return d;
  };

  // read path around dead B to C (line 8)
  const readDraw = ramp(t, T.route, 1.0, (u) => u);
  const readOp = win(t, T.route, T.e8 + 0.4, 0.2, 0.6);
  const pB = at(NODE_S.B);
  const pC = at(NODE_S.C);
  const readD = `M150,124 C${pB.x - 60},${pB.y - 150} ${pB.x + 160},${pB.y - 170} ${pC.x - 40},${pC.y - 64}`;

  const ourP = at(OUR_S + sOff);

  // counter
  const counterOp = ramp(t, T.oneCopy, 0.5) * (1 - ramp(t, T.l6, 0.6));
  let count = '1';
  if (t >= T.zero) count = '0';
  if (t >= T.rewind + 0.6) count = '1';
  if (t >= T.cAnd) count = '2';
  if (t >= T.dDot) count = '3';
  const zeroRed = t >= T.zero && t < T.rewind + 0.6;

  // ── the year
  const yearOp = ramp(t, T.l6 + 0.7, 0.6) * (1 - ramp(t, T.l8 - 0.2, 0.8));
  const gridIn = ramp(t, T.l6 + 0.7, 1.6, (u) => u);
  const sliverK = ramp(t, T.down, 0.9) * (1 - ramp(t, T.rounding, 1.0));
  const lensOp = ramp(t, T.down, 0.6) * yearOp;
  const nineDigits = Math.floor(ramp(t, T.nine, 0.9, (u) => u) * 6);
  const pct = `99.9${'999999'.slice(0, nineDigits)}%`;
  const parallelOn = t >= T.inParallel;
  const gaugeOp = ramp(t, T.nines, 0.4) * (1 - ramp(t, T.inParallel, 0.35)) + ramp(t, T.nine, 0.4);
  const downOp = ramp(t, T.down, 0.5) * (1 - ramp(t, T.inParallel, 0.35)) + ramp(t, T.rounding, 0.5);

  const squares: ReactNode[] = [];
  if (yearOp > 0) {
    for (let d = 0; d < 365; d++) {
      const { x, y } = dayXY(d);
      const op = clamp(gridIn * 1.4 - (d / 365) * 0.4);
      if (op <= 0) continue;
      squares.push(<rect key={d} x={x} y={y} width={SQ} height={SQ} rx={2.5} fill="#2f6f6a" opacity={op * 0.9} />);
    }
  }
  const sl = dayXY(SLIVER_DAY);
  const LENS = { x: 1130, y: 290, r: 76 };

  return (
    <g>
      <Pool x={lerp(G.cx, 210, shrink)} y={300} rx={lerp(560, 260, shrink)} ry={lerp(300, 160, shrink)} opacity={appear} />

      <g transform={ringXf} opacity={Math.min(1, appear * 1.5)}>
        <g transform={`translate(${G.cx},${G.cy}) scale(${0.9 + 0.1 * appear}) translate(${-G.cx},${-G.cy})`}>
          <Ring g={G} spin={spin + sOff * 96} />
          {arcOp > 0 && (
            <g opacity={arcOp}>
              <path d={arcD} fill="none" stroke={INK} strokeWidth={30} opacity={0.08} strokeLinecap="round" />
              <path d={arcD} fill="none" stroke="#e8f1ff" strokeWidth={6} opacity={0.8} strokeLinecap="round" />
            </g>
          )}
          {emptyOp > 0 && (
            <g opacity={emptyOp}>
              {[NODE_S.C, NODE_S.D].map((s1, k) => {
                const c = cardAt(s1);
                return (
                  <g key={k}>
                    <path d={ghostPath(s1)} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="6 10" strokeDashoffset={-t * 16} />
                    <rect x={c.x - 36} y={c.y - 21} width={72} height={42} rx={8} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="6 6" />
                  </g>
                );
              })}
            </g>
          )}
          {/* user:42 just before B */}
          <circle cx={ourP.x} cy={ourP.y} r={10} fill={KEY} stroke="#2a1606" strokeWidth={2} />
          {nodes.map(({ id, p }) => (
            <NodeTile key={id} id={id} x={p.x} y={p.y} size={62 * depthScale(p.depth) * lerp(1, 1.6, shrink)} lit={litOf(id)} dead={id === 'B' ? deadB : 0} glow={glowOf(id)} />
          ))}
        </g>
      </g>

      {/* ── cards (screen space, follow the ring) ── */}
      {shrink < 0.05 && (
        <g>
          {(() => {
            const out: ReactNode[] = [];
            const b = cardAt(NODE_S.B + sOff);
            if (bCardOp > 0 && t < T.catchUp) {
              const stamp = t < T.rewind ? lerp(1.5, 1, firstCard) : lerp(1.5, 1, restoreCard);
              out.push(<CopyCard key="b" x={b.x} y={b.y} v={ver('B')} opacity={clamp(bCardOp)} scale={stamp * cardScale} />);
            }
            if (dissolve > 0 && dissolve < 1 && t < T.rewind)
              SPECKS.forEach((sp, k) =>
                out.push(<rect key={`sp${k}`} x={b.x + sp.dx * dissolve - sp.r} y={b.y + sp.dy * dissolve - sp.r} width={sp.r * 2} height={sp.r * 2} rx={1} fill="#f2efe6" opacity={(1 - dissolve) * 0.9} />),
              );
            if (t >= T.kill && t < T.kill + 1.4) {
              const u = ramp(t, T.kill + 0.3, 1.0, (x) => x);
              SPECKS.forEach((sp, k) =>
                out.push(<rect key={`sq${k}`} x={b.x + sp.dx * u - sp.r} y={b.y + sp.dy * u - sp.r} width={sp.r * 2} height={sp.r * 2} rx={1} fill="#f2efe6" opacity={(1 - u) * 0.9 * (u > 0 ? 1 : 0)} />),
              );
            }
            // the fan-out
            if (flying || t >= T.cAnd) {
              const sC = lerp(NODE_S.B, NODE_S.C, toC);
              const sD = lerp(NODE_S.B, NODE_S.D, toD);
              const pc0 = cardAt(sC);
              const pc = { x: pc0.x, y: pc0.y - 34 * Math.sin(Math.PI * toC) };
              const pd = cardAt(sD);
              const tc = at(sC);
              const td = at(sD);
              out.push(
                <CopyCard key="d" x={pd.x} y={pd.y} v={ver('D')} stale={ramp(t, newAtC, 0.5)} scale={cardScale} opacity={clamp((toD - 0.04) / 0.08)} trail={toD < 1 ? { dx: td.tx, dy: td.ty, len: 70 } : undefined} />,
                <CopyCard key="c" x={pc.x} y={pc.y} v={ver('C')} scale={cardScale} opacity={clamp((toC - 0.06) / 0.1)} trail={toC < 1 ? { dx: tc.tx, dy: tc.ty, len: 70 } : undefined} />,
              );
            }
            // the new write's copy walks from B to C; D never gets it
            if (newFly > 0 && newFly < 1) {
              const sv = lerp(NODE_S.B, NODE_S.C, newFly);
              const p0 = cardAt(sv);
              const tp = at(sv);
              out.push(<CopyCard key="nw" x={p0.x} y={p0.y - 40 * Math.sin(Math.PI * newFly)} v="v2" scale={cardScale} trail={{ dx: tp.tx, dy: tp.ty, len: 70 }} />);
            }
            // B catches up from C
            if (catchCard > 0) {
              const sv = lerp(NODE_S.C, NODE_S.B, catchCard);
              const p = cardAt(sv);
              const tp = at(sv);
              out.push(<CopyCard key="cu" x={p.x} y={p.y} v={ver('B')} scale={cardScale} trail={catchCard < 1 ? { dx: -tp.tx, dy: -tp.ty, len: 70 } : undefined} />);
            }
            return out;
          })()}
        </g>
      )}

      {/* user:42 label */}
      {(() => {
        const op = appear * (1 - shrink);
        if (op <= 0) return null;
        return (
          <g opacity={op}>
            <line x1={ourP.x - 12} y1={ourP.y} x2={ourP.x - 62} y2={ourP.y + 6} stroke={KEY} strokeWidth={3} />
            <KeyChip x={ourP.x - 122} y={ourP.y + 10} />
          </g>
        );
      })()}

      <Label x={G.cx} y={70} size={30} weight={700} opacity={win(t, 0.5, T.e0 + 0.2, 0.6, 0.5)}>
        five machines: A to E
      </Label>

      {/* counter of copies */}
      {counterOp > 0 && (
        <g opacity={counterOp}>
          <Label x={1095} y={250} size={zeroRed ? 84 : 110} weight={800} color={zeroRed ? BAD : INK}>
            {t >= T.zero && t < T.rewind + 0.6 ? '1 → 0' : count}
          </Label>
          <Label x={1095} y={298} size={30} color={DIM}>
            {count === '1' && !zeroRed ? 'copy' : 'copies'}
          </Label>
          <Label x={1095} y={356} size={30} weight={700} opacity={ramp(t, T.thatsN, 0.5)}>
            N = 3 copies
          </Label>
        </g>
      )}

      {/* line 1 */}
      <Label x={G.cx} y={300} size={30} opacity={win(t, T.copied, T.e1 + 0.1, 0.5, 0.5)}>
        not copied yet: can be lost
      </Label>

      {/* line 3: a bet, rewind */}
      {(() => {
        const op = win(t, T.bet, T.rewind - 0.25, 0.3, 0.25);
        if (op <= 0) return null;
        const b = at(NODE_S.B);
        return (
          <g opacity={op}>
            <Label x={b.x} y={b.y - 70} size={96} weight={800} color={BAD}>
              ?
            </Label>
            <Label x={G.cx} y={300} size={40} weight={800}>
              a bet
            </Label>
          </g>
        );
      })()}
      {(() => {
        const op = win(t, T.rewind + 0.02, T.e3 + 0.6, 0.3, 0.5);
        if (op <= 0) return null;
        return (
          <g opacity={op} transform={`translate(${G.cx},292)`}>
            <g transform={`rotate(${-rew * 360})`}>
              <path d="M0,-34 A34,34 0 1 0 34,0" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
              <path d="M-12,-46 L6,-34 L-12,-22 Z" fill={INK} />
            </g>
            <Label x={0} y={84} size={34} weight={700}>
              rewind
            </Label>
          </g>
        );
      })()}

      {/* line 4 */}
      {(() => {
        const op = win(t, T.write, T.hands + 0.6, 0.3, 0.5);
        if (op <= 0) return null;
        const b = at(NODE_S.B);
        const u = ramp(t, T.write, 0.8);
        const x = lerp(120, b.x - 40, u);
        const y = lerp(100, b.y - 90, u);
        return (
          <g opacity={op}>
            <line x1={110} y1={92} x2={x} y2={y} stroke={INK} strokeWidth={4} strokeLinecap="round" />
            <path d="M0,0 L-16,-9 L-16,9 Z" fill={INK} transform={`translate(${x},${y}) rotate(${(Math.atan2(b.y - 90 - 100, b.x - 40 - 120) * 180) / Math.PI})`} />
            <Label x={110} y={78} size={28} weight={700}>
              write
            </Label>
          </g>
        );
      })()}
      <Label x={G.cx} y={300} size={30} weight={700} opacity={win(t, T.three, T.e4 + 0.2, 0.5, 0.5)}>
        B, then C, then D
      </Label>

      {/* line 5: the preference list */}
      {(() => {
        const op = ramp(t, T.pref - 0.2, 0.4) * (1 - ramp(t, T.e5 + 0.1, 0.6));
        if (op <= 0) return null;
        const bracket = ramp(t, T.hold, 0.6);
        return (
          <g opacity={op}>
            <Label x={G.cx} y={STRIP_Y - 54} size={28} weight={700}>
              preference list
            </Label>
            {PREF.map((id, i) => {
              const u = ramp(t, T.pref + i * 0.16, 0.7);
              const from = at(NODE_S[id]);
              const x = lerp(from.x, stripX(i), u);
              const y = lerp(from.y, STRIP_Y, u);
              const dim = i >= 3 ? 1 - bracket * 0.55 : 1;
              return <NodeTile key={id} id={id} x={x} y={y} size={lerp(62, 54, u)} lit={i < 3 ? bracket : 0} opacity={u * dim} />;
            })}
            {bracket > 0 && (
              <g opacity={bracket}>
                <path d={`M${stripX(0) - 32},${STRIP_Y + 44} L${stripX(0) - 32},${STRIP_Y + 56} L${stripX(2) + 32},${STRIP_Y + 56} L${stripX(2) + 32},${STRIP_Y + 44}`} fill="none" stroke={INK} strokeWidth={3} />
                <Label x={stripX(1)} y={STRIP_Y + 92} size={26}>
                  the first three hold replicas
                </Label>
              </g>
            )}
          </g>
        );
      })()}

      {/* lines 6–7: a year of days */}
      {yearOp > 0 && (
        <g opacity={yearOp}>
          <Label x={727} y={78} size={28} color={DIM} opacity={ramp(t, T.oneNode, 0.5)}>
            {parallelOn ? 'three in parallel' : 'one node'}
          </Label>
          <Label x={727} y={150} size={80} weight={800} color={t >= T.nine ? GOOD : INK} opacity={gaugeOp}>
            {pct}
          </Label>
          <Label x={GRID_X} y={GRID_Y - 12} anchor="start" size={22} color={DIM}>
            a year: one square per day
          </Label>
          {squares}
          {/* the downtime on one day */}
          <rect x={sl.x} y={sl.y} width={SQ} height={SQ} rx={2.5} fill="#2f6f6a" />
          {sliverK > 0 && <rect x={sl.x} y={sl.y} width={SQ * SLIVER * sliverK} height={SQ} fill={BAD} />}
          {lensOp > 0 && (
            <g opacity={lensOp}>
              <line x1={sl.x + SQ} y1={sl.y + SQ / 2} x2={LENS.x - LENS.r} y2={LENS.y} stroke={DIM} strokeWidth={2} />
              <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="#0d1422" stroke={INK} strokeWidth={3} />
              <rect x={LENS.x - 48} y={LENS.y - 48} width={96} height={96} rx={10} fill="#2f6f6a" />
              {sliverK > 0 && <rect x={LENS.x - 48} y={LENS.y - 48} width={96 * SLIVER * sliverK} height={96} fill={BAD} />}
              <Label x={LENS.x} y={LENS.y + LENS.r + 32} size={22} color={DIM}>
                one day
              </Label>
            </g>
          )}
          <Label x={727} y={GRID_Y + 12 * PITCH + 50} size={30} weight={700} color={t >= T.rounding ? GOOD : BAD} opacity={downOp}>
            {t >= T.rounding ? 'about 0.03 s down a year' : 'down 8 h 45 min 57 s a year'}
          </Label>
          <Label x={727} y={GRID_Y + 12 * PITCH + 96} size={28} font={MONO} opacity={win(t, T.parallel, T.different - 0.2, 0.5, 0.4)}>
            1 − (1 − A)(1 − A)(1 − A)
          </Label>
          <Label x={727} y={GRID_Y + 12 * PITCH + 96} size={28} opacity={ramp(t, T.different, 0.5)}>
            only if they fail independently
          </Label>
        </g>
      )}

      {/* line 8: reads route around B */}
      {readOp > 0 && (
        <g opacity={readOp}>
          <path d={readD} fill="none" stroke={GOOD} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${readDraw} 1`} />
          {readDraw > 0.97 && <circle cx={pC.x - 40} cy={pC.y - 64} r={8} fill={GOOD} />}
          <Label x={150} y={104} size={28} weight={700} color={GOOD}>
            read
          </Label>
        </g>
      )}
      <Label x={G.cx} y={300} size={30} weight={700} opacity={win(t, T.reads, T.e8 + 0.2, 0.5, 0.5)}>
        reads go to C and D
      </Label>

      {/* line 9 */}
      {(() => {
        const op = win(t, T.catchUp, D, 0.5, 0.5) * (1 - ramp(t, T.truth - 0.3, 0.5));
        if (op <= 0) return null;
        return (
          <Label x={G.cx} y={300} size={30} weight={700} opacity={op}>
            B catches up
          </Label>
        );
      })()}

      {/* line 10: three copies disagree */}
      {(() => {
        const op = win(t, T.disagree - 0.1, D, 0.3, 0.5);
        if (op <= 0) return null;
        const b = at(NODE_S.B);
        const u = ramp(t, T.disagree - 0.1, 0.6);
        const x = lerp(120, b.x - 40, u);
        const y = lerp(100, b.y - 90, u);
        const arrowOp = op * (1 - ramp(t, T.right, 0.5));
        return (
          <g>
            {arrowOp > 0 && (
              <g opacity={arrowOp}>
                <line x1={110} y1={92} x2={x} y2={y} stroke={INK} strokeWidth={4} strokeLinecap="round" />
                <path d="M0,0 L-16,-9 L-16,9 Z" fill={INK} transform={`translate(${x},${y}) rotate(${(Math.atan2(b.y - 90 - 100, b.x - 40 - 120) * 180) / Math.PI})`} />
                <Label x={110} y={78} size={28} weight={700}>
                  new write
                </Label>
              </g>
            )}
            <Label x={G.cx} y={250} size={26} color={DIM} opacity={ramp(t, newAtC, 0.5)}>
              an example: D missed it
            </Label>
          </g>
        );
      })()}
      {(() => {
        const q = ramp(t, T.right, 0.8, backOut);
        if (q <= 0) return null;
        return (
          <g>
            <text x={G.cx} y={360} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={120 * q} fill={mix(INK, '#ffd27a', 0.2)} opacity={clamp(q)}>
              ?
            </text>
            <Label x={G.cx} y={410} size={34} weight={800} opacity={clamp(q)}>
              {"who's right?"}
            </Label>
          </g>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;
