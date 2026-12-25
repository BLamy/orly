// The Key-Value Store, chapter 5: one write in flight to B, C and D; C dies mid-write, the copy walks clockwise past D
// to E with a sticky note, waits in E's side pocket, and walks home when C returns — then the whole book in four words.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BAD,
  Check,
  CopyCard,
  DIM,
  Dial,
  FONT,
  GOOD,
  HintNote,
  INK,
  KEY,
  KeyChip,
  Label,
  NODE_IDS,
  NODE_LIGHT,
  NODE_S,
  NodeTile,
  OUR_S,
  Pool,
  Ring,
  Stamp,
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
  dies0: voice.on(0, 'a node dies'),
  write0: voice.on(0, 'write'),
  air: voice.on(0, 'in the air'),
  e0: voice.end(0),
  fans: voice.on(1, 'fans out'),
  bLand: voice.on(1, 'B'),
  dLand: voice.on(1, 'D'),
  wThree: voice.on(1, 'W is three'),
  allThree: voice.on(1, 'all three to confirm'),
  e1: voice.end(1),
  cDies: voice.on(2, 'node C dies'),
  thuds: voice.on(2, 'thuds'),
  dead: voice.on(2, 'dead machine'),
  e2: voice.end(2),
  l3: voice.at(3),
  error: voice.on(3, 'return an error'),
  consist: voice.on(3, 'Consistency protected'),
  sacrificed: voice.on(3, 'availability sacrificed'),
  e3: voice.end(3),
  stay: voice.on(4, 'Stay available'),
  sloppy: voice.on(4, 'sloppy quorum'),
  overlap: voice.on(4, 'overlap'),
  noLonger: voice.on(4, 'no longer guaranteed'),
  e4: voice.end(4),
  l5: voice.at(5),
  walking: voice.on(5, 'walking clockwise'),
  pastD: voice.on(5, 'past D'),
  ownCopy: voice.on(5, 'a copy of its own'),
  nodeE: voice.on(5, 'node E'),
  e5: voice.end(5),
  l6: voice.at(6),
  hint: voice.on(6, 'a hint'),
  pocket: voice.on(6, 'side pocket'),
  e6: voice.end(6),
  eAck: voice.on(7, 'E acknowledges'),
  count: voice.on(7, 'count reaches three'),
  succeeds: voice.on(7, 'the write succeeds'),
  held: voice.on(7, 'Availability held'),
  e7: voice.end(7),
  l8: voice.at(8),
  comes: voice.on(8, 'C comes back'),
  stale: voice.on(8, 'stale'),
  hands: voice.on(8, 'hands the hinted write home'),
  empties: voice.on(8, 'side pocket empties'),
  e8: voice.end(8),
  l9: voice.at(9),
  agrees: voice.on(9, 'agrees again'),
  handoff: voice.on(9, 'hinted handoff'),
  e9: voice.end(9),
  l10: voice.at(10),
  point: voice.on(10, 'a point on a ring'),
  home: voice.on(10, 'a home and two understudies'),
  dials: voice.on(10, 'two dials'),
  e10: voice.end(10),
  l11: voice.at(11),
  dies11: voice.on(11, 'machine dies'),
  hintWalks: voice.on(11, 'a hint walks'),
  corpse: voice.on(11, 'around the corpse'),
  w1: voice.on(11, 'Partition'),
  w2: voice.on(11, 'replicate'),
  w3: voice.on(11, 'tune'),
  w4: voice.on(11, 'survive'),
};

// ───────────────────────── geometry ─────────────────────────

const G: RingGeom = { cx: 560, cy: 282, rx: 330, ry: 175 };
const CARD_UP = 60;
const AIR = { x: 560, y: 64 };
const COUNTER_X = 1088;
const SLOT_Y = 252;
const slotX = (i: number) => COUNTER_X + (i - 1) * 44;
const at = (s: number) => ringPt(((s % 1) + 1) % 1, G);
const cardAt = (s: number, out = 0) => {
  const p = at(s);
  // `out` pushes a walking card off the band, away from the ring's centre
  const dx = p.x - G.cx;
  const dy = (p.y - G.cy) * 1.8;
  const l = Math.hypot(dx, dy) || 1;
  return { x: p.x + (dx / l) * out, y: p.y - CARD_UP * depthScale(p.depth) + (dy / l) * out * 0.4 };
};
const PE = at(NODE_S.E);
const POCKET = { x: PE.x + 100, y: PE.y + 66 }; // below and outside E, clear of D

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
  const recenter = ramp(t, T.l11, 1.6);
  const gx = recenter * 80;

  // ── C's life
  const cDead = Math.max(ramp(t, T.cDies, 0.7) * (1 - ramp(t, T.comes, 0.8)), ramp(t, T.dies11, 0.6) * (1 - ramp(t, T.corpse + 1.6, 0.8)) * 0.85);
  const warn = T.dies0 <= t && t < T.dies0 + 1.6 ? Math.abs(Math.sin((t - T.dies0) * 7)) : 0;

  // ── the write: in the air, then three copies
  const airIn = ramp(t, T.write0, 0.6, backOut);
  const airOp = airIn * (1 - ramp(t, T.fans, 0.2));
  const toB = ramp(t, T.fans, T.bLand - T.fans + 0.1);
  const toD = ramp(t, T.fans, T.dLand - T.fans + 0.2);
  // C's copy is slow: most of the way quickly, then it creeps until it thuds
  const cFast = ramp(t, T.fans, 2.6) * 0.82;
  const cCreep = clamp((t - T.fans - 2.6) / (T.thuds - T.fans - 2.6)) * 0.18;
  const toC = Math.min(1, cFast + cCreep);
  const thud = T.thuds <= t ? 1 : 0;
  const thudShake = T.thuds <= t && t < T.thuds + 0.5 ? Math.sin((t - T.thuds) * 50) * 6 * (1 - (t - T.thuds) / 0.5) : 0;

  // ── the walk C → D → E, the hint, the pocket, and home again
  const walk1 = ramp(t, T.walking, T.pastD + 0.3 - T.walking);
  const walk2 = ramp(t, T.ownCopy + 1.0, T.nodeE + 0.2 - T.ownCopy - 1.0);
  const intoPocket = ramp(t, T.pocket, 0.8);
  const pocketOpen = ramp(t, T.pocket - 0.3, 0.5) * (1 - ramp(t, T.empties, 0.6));
  const homeWalk = ramp(t, T.hands, 1.9);
  const noteOp = ramp(t, T.hint, 0.5, backOut) * (1 - ramp(t, T.agrees, 0.6));
  // L11: one last walk around the corpse and back
  const lastOut = ramp(t, T.hintWalks, 1.3);
  const lastBack = ramp(t, T.corpse + 0.6, 1.3);
  const lastOp = win(t, T.hintWalks - 0.2, T.corpse + 2.0, 0.3, 0.5);

  // ── counter
  const acks = t >= T.count ? 3 : t >= T.thuds + 0.9 ? 2 : t >= T.allThree ? 1 : 0;
  const counterOp = ramp(t, T.wThree, 0.5) * (1 - ramp(t, T.e8, 0.6));
  const ackFly = (from: { x: number; y: number }, at0: number, slot: number): ReactNode => {
    const u = ramp(t, at0, 0.8);
    if (u <= 0 || u >= 1) return null;
    const x = lerp(from.x, slotX(slot), u);
    const y = lerp(from.y, SLOT_Y, u) - Math.sin(Math.PI * u) * 60;
    return <Check key={`af${slot}`} x={x} y={y} r={14} />;
  };

  // ── node states
  const litOf = (id: NodeId) => {
    if (id === 'B') return toB >= 1 ? 1 : 0;
    if (id === 'D') return toD >= 1 ? 1 : 0;
    if (id === 'E') return ramp(t, T.nodeE, 0.4) * (1 - ramp(t, T.empties, 0.6));
    if (id === 'C') return ramp(t, T.hands + 1.8, 0.4) * (1 - cDead);
    return 0;
  };
  const glowOf = (id: NodeId) => {
    const agree = ramp(t, T.agrees, 0.5) * (1 - ramp(t, T.e9, 0.8));
    const home = ramp(t, T.home, 0.5) * (1 - ramp(t, T.l11, 0.8));
    if (id === 'B') return Math.max(agree, home);
    if (id === 'C' || id === 'D') return Math.max(agree, home * 0.55, id === 'D' ? Math.sin(Math.PI * span(t, T.ownCopy, T.ownCopy + 1.2)) : 0);
    if (id === 'E') return Math.sin(Math.PI * span(t, T.eAck, T.eAck + 1.4));
    return 0;
  };

  const nodes = NODE_IDS.map((id) => ({ id, p: at(NODE_S[id]) })).sort((a, b) => a.p.depth - b.p.depth);
  const ourP = at(OUR_S);
  const pC = at(NODE_S.C);

  // ── cards
  const cards: ReactNode[] = [];
  const fly = (to: { x: number; y: number }, u: number) => ({ x: lerp(AIR.x, to.x, u), y: lerp(AIR.y, to.y, u) - Math.sin(Math.PI * u) * 30 });
  const endFade = 1 - ramp(t, T.l11 + 0.4, 0.8); // the last frame keeps only the ring and four words
  if (t >= T.fans) {
    const bP = fly(cardAt(NODE_S.B), toB);
    const dP = fly(cardAt(NODE_S.D), toD);
    const agreePulse = 1 + 0.12 * Math.sin(Math.PI * span(t, T.agrees, T.agrees + 1.0));
    cards.push(<CopyCard key="b" x={bP.x} y={bP.y} v="v2" scale={agreePulse} opacity={endFade} />);
    cards.push(<CopyCard key="d" x={dP.x} y={dP.y} v="v2" scale={agreePulse * (1 + 0.15 * Math.sin(Math.PI * span(t, T.ownCopy, T.ownCopy + 1.2)))} opacity={endFade} />);
  }
  // C's own old copy, when it comes back
  const oldC = ramp(t, T.comes + 0.4, 0.5) * (1 - ramp(t, T.hands + 1.7, 0.3));
  if (oldC > 0) {
    const p = cardAt(NODE_S.C);
    cards.push(<CopyCard key="oldc" x={p.x} y={p.y} v="v1" stale={0.8} opacity={oldC} />);
  }
  // the copy meant for C: flight, thud, walk, pocket, home
  let hint: { x: number; y: number; op: number; trail?: { dx: number; dy: number; len: number } } | null = null;
  if (t >= T.fans) {
    const cTarget = cardAt(NODE_S.C);
    if (t < T.walking) {
      const short = { x: lerp(AIR.x, cTarget.x, 0.94), y: lerp(AIR.y, cTarget.y, 0.94) };
      const base = fly(thud ? cTarget : short, toC);
      const p = thud ? { x: lerp(short.x, cTarget.x - 6, 1) + thudShake, y: cTarget.y - 18 } : base;
      hint = { x: p.x, y: p.y, op: 1 };
    } else if (t < T.pocket) {
      let sv: number;
      if (walk2 > 0) sv = lerp(NODE_S.D, NODE_S.E, walk2);
      else sv = lerp(NODE_S.C, NODE_S.D, walk1);
      const nearD = Math.sin(Math.PI * span(sv, NODE_S.D - 0.05, NODE_S.D + 0.05));
      const p = cardAt(sv, 95 * nearD);
      const tp = at(sv);
      const moving = (walk1 > 0 && walk1 < 1) || (walk2 > 0 && walk2 < 1);
      hint = { x: p.x, y: p.y, op: 1, trail: moving ? { dx: tp.tx, dy: tp.ty, len: 60 } : undefined };
    } else if (t < T.hands) {
      const e = cardAt(NODE_S.E);
      hint = { x: lerp(e.x, POCKET.x, intoPocket), y: lerp(e.y, POCKET.y - 8, intoPocket), op: 1 };
    } else if (t < T.l11) {
      if (homeWalk < 0.15) {
        const e = cardAt(NODE_S.E);
        const u = homeWalk / 0.15;
        hint = { x: lerp(POCKET.x, e.x, u), y: lerp(POCKET.y - 8, e.y, u), op: 1 };
      } else {
        const sv = lerp(NODE_S.E, NODE_S.C, (homeWalk - 0.15) / 0.85);
        const p = cardAt(sv, 95 * Math.sin(Math.PI * span(sv, NODE_S.D - 0.05, NODE_S.D + 0.05)));
        const tp = at(sv);
        hint = { x: p.x, y: p.y, op: 1, trail: homeWalk < 1 ? { dx: -tp.tx, dy: -tp.ty, len: 60 } : undefined };
      }
    } else if (lastOp > 0) {
      const sv = lastBack > 0 ? lerp(NODE_S.E, NODE_S.C, lastBack) : lerp(NODE_S.C, NODE_S.E, lastOut);
      const p = cardAt(sv, 95 * Math.sin(Math.PI * span(sv, NODE_S.D - 0.05, NODE_S.D + 0.05)));
      hint = { x: p.x, y: p.y, op: lastOp };
    }
  }
  const hintScale = 1;
  const stuckDim = thud && t < T.walking ? 0.35 : 0;

  // the courier glow along E → C (line 9)
  const courier = ramp(t, T.handoff, 1.2, (u) => u);
  const courierOp = win(t, T.handoff, T.e9 + 0.3, 0.2, 0.6);
  let courierD = '';
  if (courierOp > 0) {
    const s0 = NODE_S.E;
    const s1 = lerp(NODE_S.E, NODE_S.C, courier);
    for (let k = 0; k <= 30; k++) {
      const p = at(lerp(s0, s1, k / 30));
      courierD += `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }
  }

  // CAP buttons in the right column
  const btnOp = ramp(t, T.consist, 0.5) * (1 - ramp(t, T.e8, 0.6));
  const consLit = ramp(t, T.consist, 0.4) * (1 - ramp(t, T.stay, 0.5));
  const availLit = ramp(t, T.stay, 0.5);
  const availX = ramp(t, T.sacrificed, 0.4) * (1 - ramp(t, T.stay, 0.4));
  const heldGlow = Math.sin(Math.PI * span(t, T.held, T.held + 1.4));

  // center words: one at a time
  const center = (text: string, a: number, b: number, y = 300, o: { size?: number; color?: string; weight?: number } = {}) => {
    const op = win(t, a, b, 0.45, 0.45);
    if (op <= 0) return null;
    return (
      <Label key={text} x={G.cx} y={y} size={o.size ?? 30} color={o.color ?? INK} weight={o.weight ?? 700} opacity={op}>
        {text}
      </Label>
    );
  };

  const words: Array<[string, number, number, number]> = [
    ['partition', T.w1, 175, 180],
    ['replicate', T.w2, 1105, 180],
    ['tune', T.w3, 1105, 410],
    ['survive', T.w4, 175, 410],
  ];

  return (
    <g>
      <Pool x={G.cx + gx} y={300} rx={560} ry={300} opacity={appear} />
      <g transform={`translate(${gx},0)`}>
        <g opacity={Math.min(1, appear * 1.5)} transform={`translate(${G.cx},${G.cy}) scale(${0.9 + 0.1 * appear}) translate(${-G.cx},${-G.cy})`}>
          <Ring g={G} spin={t * 0.6} />
          {courierOp > 0 && (
            <g opacity={courierOp}>
              <path d={courierD} fill="none" stroke="#fff3b0" strokeWidth={26} opacity={0.12} strokeLinecap="round" />
              <path d={courierD} fill="none" stroke="#ffe98a" strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
          <circle cx={ourP.x} cy={ourP.y} r={10 + 4 * Math.sin(Math.PI * span(t, T.point, T.point + 1))} fill={KEY} stroke="#2a1606" strokeWidth={2} />
          {warn > 0 && <circle cx={pC.x} cy={pC.y} r={50} fill="none" stroke={BAD} strokeWidth={4} opacity={warn} />}
          {nodes.map(({ id, p }) => (
            <NodeTile key={id} id={id} x={p.x} y={p.y} size={62 * depthScale(p.depth)} lit={litOf(id)} dead={id === 'C' ? cDead : 0} glow={glowOf(id)} />
          ))}
          {/* E's side pocket */}
          {pocketOpen > 0 && (
            <g opacity={pocketOpen} transform={`translate(${lerp(PE.x + 30, POCKET.x, pocketOpen)},${lerp(PE.y + 20, POCKET.y, pocketOpen)})`}>
              <rect x={-58} y={-34} width={116} height={68} rx={12} fill="#1a1416" stroke={NODE_LIGHT.E} strokeWidth={3} />
              <rect x={-50} y={-26} width={100} height={8} rx={4} fill="#ffffff" opacity={0.08} />
              <line x1={-58} y1={-20} x2={-80} y2={-46} stroke={NODE_LIGHT.E} strokeWidth={3} />
            </g>
          )}
        </g>

        {cards}
        {hint && (
          <g opacity={hint.op}>
            <CopyCard x={hint.x} y={hint.y} v="v2" scale={hintScale} stale={stuckDim} trail={hint.trail} />
            <HintNote x={hint.x + 30} y={hint.y - 32} scale={1} opacity={noteOp > 0 ? noteOp : t >= T.l11 ? 1 : 0} />
          </g>
        )}
        {pocketOpen > 0 && intoPocket > 0.6 && t < T.hands && (
          <rect x={POCKET.x - 58} y={POCKET.y + 2} width={116} height={32} rx={10} fill="#2a1c1e" stroke={NODE_LIGHT.E} strokeWidth={3} opacity={pocketOpen} />
        )}

        {/* user:42 */}
        {(() => {
          const op = appear * (1 - ramp(t, T.l11 + 0.4, 0.8));
          if (op <= 0) return null;
          return (
            <g opacity={op}>
              <line x1={ourP.x - 12} y1={ourP.y} x2={ourP.x - 62} y2={ourP.y + 6} stroke={KEY} strokeWidth={3} />
              <KeyChip x={ourP.x - 122} y={ourP.y + 10} />
            </g>
          );
        })()}

        {/* the write in the air */}
        {airOp > 0 && (
          <g opacity={airOp}>
            <CopyCard x={AIR.x} y={AIR.y + Math.sin(t * 2.2) * 4} v="v2" />
          </g>
        )}
        <Label x={AIR.x + 54} y={AIR.y + 10} anchor="start" size={28} weight={700} opacity={win(t, T.write0, T.e0 + 0.6, 0.4, 0.5)}>
          a write in flight
        </Label>

        {/* centre words */}
        {center('C is down', T.cDies, T.l3, 222, { color: BAD })}
        {(() => {
          const op = win(t, T.error, T.stay, 0.3, 0.5);
          if (op <= 0) return null;
          return <Stamp x={G.cx} y={262} text="strict quorum: return an error" color={BAD} size={26} opacity={op} scale={lerp(1.4, 1, ramp(t, T.error, 0.4))} />;
        })()}
        {center('consistency kept, availability lost', T.sacrificed, T.stay, 330, { size: 26 })}
        {center('Dynamo: stay available', T.stay, T.l5, 232, { size: 32, color: GOOD })}
        {center('sloppy quorum: first N healthy nodes', T.sloppy, T.l5 + 0.4, 280, { size: 26 })}
        {(() => {
          const op = win(t, T.overlap, T.l5 + 0.4, 0.4, 0.45);
          if (op <= 0) return null;
          const cut = ramp(t, T.noLonger, 0.5);
          return (
            <g opacity={op}>
              <text x={G.cx} y={348} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={44} fill={INK}>
                <tspan fill="#7dd3fc">W</tspan>
                <tspan>{' + '}</tspan>
                <tspan fill="#d8b4fe">R</tspan>
                <tspan>{' > N'}</tspan>
              </text>
              {cut > 0 && <line x1={G.cx - 104} y1={344} x2={G.cx - 104 + 208 * cut} y2={326} stroke={BAD} strokeWidth={6} strokeLinecap="round" />}
              <Label x={G.cx} y={384} size={24} color={BAD} opacity={cut}>
                overlap not guaranteed
              </Label>
            </g>
          );
        })()}
        {center('next healthy node: E', T.nodeE, T.l6 + 1, 300)}
        {center('hint: for C', T.hint, T.e6 + 0.3, 300, { color: '#f2d45c' })}
        {(() => {
          const op = win(t, T.succeeds, T.l8, 0.3, 0.5);
          if (op <= 0) return null;
          return <Stamp x={G.cx} y={290} text="write succeeded" color={GOOD} opacity={op} scale={lerp(1.4, 1, ramp(t, T.succeeds, 0.4))} />;
        })()}
        {center('C is back, still stale', T.stale, T.hands, 300, { color: '#f5b971' })}
        {center('E hands it home', T.hands, T.e8 + 0.2, 300)}
        {center('B, C, D all hold v2', T.agrees, T.e9 + 0.3, 270, { size: 32, color: GOOD })}
        {center('hinted handoff', T.handoff, T.e9 + 0.3, 322, { size: 30, color: '#ffe98a' })}
        {center('a point on a ring', T.point, T.l11, 196, { size: 28 })}
        {center('a home and two understudies', T.home, T.l11, 244, { size: 28 })}
        {center('two dials: W and R', T.dials, T.l11, 292, { size: 28 })}
        {(() => {
          const op = win(t, T.dials, T.l11, 0.5, 0.5);
          if (op <= 0) return null;
          return (
            <g opacity={op}>
              <Dial x={G.cx - 60} y={378} r={36} name="" value={2} shown={null} color="#7dd3fc" />
              <Dial x={G.cx + 60} y={378} r={36} name="" value={2} shown={null} color="#d8b4fe" />
              <Label x={G.cx - 60} y={372 - 46} size={22} color="#7dd3fc">
                W
              </Label>
              <Label x={G.cx + 60} y={372 - 46} size={22} color="#d8b4fe">
                R
              </Label>
            </g>
          );
        })()}
        <Label x={POCKET.x + 70} y={POCKET.y + 10} anchor="start" size={26} color={NODE_LIGHT.E} opacity={win(t, T.pocket, T.e6 + 0.4, 0.4, 0.5)}>
          {"E's side pocket"}
        </Label>
      </g>

      {/* ── right column: W, acks, and the C–A choice ── */}
      {counterOp > 0 && (
        <g opacity={counterOp}>
          <Label x={COUNTER_X} y={96} size={28} weight={700}>
            W = 3: need 3 confirms
          </Label>
          <Label x={COUNTER_X} y={150} size={26} color={DIM}>
            acks
          </Label>
          <Label x={COUNTER_X} y={222} size={68} weight={800} color={acks === 3 ? GOOD : acks === 2 && t >= T.l3 && t < T.stay ? BAD : INK}>
            {`${acks} of 3`}
          </Label>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={slotX(i)} cy={SLOT_Y} r={14} fill={i < acks ? GOOD : 'none'} stroke={i < acks ? GOOD : '#56627a'} strokeWidth={3} />
          ))}
        </g>
      )}
      {ackFly(cardAt(NODE_S.B), T.allThree - 0.8, 0)}
      {ackFly(cardAt(NODE_S.D), T.thuds + 0.1, 1)}
      {ackFly({ x: PE.x + gx, y: PE.y }, T.eAck, 2)}
      {btnOp > 0 && (
        <g opacity={btnOp}>
          {(
            [
              ['consistent', 330, consLit, 0],
              ['available', 400, availLit + heldGlow * 0.3, availX],
            ] as Array<[string, number, number, number]>
          ).map(([label, y, lit, x]) => (
            <g key={label} transform={`translate(${COUNTER_X},${y})`}>
              {lit > 0.9 && <rect x={-128} y={-36} width={256} height={72} rx={36} fill={GOOD} opacity={0.08 + 0.1 * heldGlow} />}
              <rect x={-116} y={-27} width={232} height={54} rx={27} fill={mix('#0d1422', '#123826', clamp(lit))} stroke={mix('#56627a', GOOD, clamp(lit))} strokeWidth={3} />
              <text y={10} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={INK}>
                {label}
              </text>
              {x > 0 && <path d="M-96,-18 L96,18 M-96,18 L96,-18" stroke={BAD} strokeWidth={5} opacity={x} strokeLinecap="round" />}
            </g>
          ))}
        </g>
      )}

      {/* the four words */}
      {words.map(([w, a, x, y]) => {
        const u = ramp(t, a, 0.5, backOut);
        if (u <= 0) return null;
        return (
          <g key={w} transform={`translate(${x},${y}) scale(${0.8 + 0.2 * u})`}>
            <Label x={0} y={0} size={44} weight={800} color={mix('#ffffff', '#cfe0ff', 0.3)} opacity={clamp(u)}>
              {w}
            </Label>
          </g>
        );
      })}
    </g>
  );
}

export const vizScene = () => scene;
