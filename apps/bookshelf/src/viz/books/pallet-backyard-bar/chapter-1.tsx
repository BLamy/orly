// The Pallet Bar, chapter 1: four salvage pallets judged against a 47 x 40 in
// stencil chalked on the floor, until one survives and stands up as the bar face.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  AMBER_TEXT,
  Clock,
  Cross,
  KEEP,
  Motes,
  PalletEdge,
  PalletEnd,
  PalletFace,
  REJECT,
  Ruler,
  STOOL,
  Saw,
  Solids,
  Stool,
  TEXT,
  Tick,
  Txt,
  WOOD_FRONT,
  WireBox,
  WoodDefs,
  boards,
  boxFaces,
  clamp01,
  lerp,
  palletMarks,
  proj,
  smooth,
  span,
  stag,
} from './cast';
import type { BoardLayout, Crack, V3, View } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'pallet-backyard-bar-1';

// ---------------------------------------------------------------------------
// Geometry. 1 in = 9 px. The stencil (47 x 40) sits with its bottom at y 480.
// ---------------------------------------------------------------------------
const K = 9;
const SX = 388; // stencil left
const SB = 480; // stencil bottom
const X = (inch: number) => SX + inch * K;
const Y = (inch: number) => SB - inch * K;

interface Cand {
  len: number;
  ht: number;
  layout: BoardLayout;
  tone: string;
  seed: number;
}
const SPEC: Cand = { len: 47, ht: 40, layout: boards(40, 5, 6), tone: '#857c70', seed: 31 };
const A: Cand = { len: 40, ht: 32, layout: boards(32, 5, 5), tone: '#857a69', seed: 11 };
const B: Cand = { len: 47, ht: 40, layout: boards(40, 5, 6), tone: '#8c6a45', seed: 12 };
const D: Cand = { len: 47, ht: 40, layout: boards(40, 8, 3.5), tone: '#94795a', seed: 14 };
const C: Cand = { len: 47, ht: 40, layout: boards(40, 5, 6), tone: WOOD_FRONT, seed: 13 };
const C_MARKS = palletMarks(C.seed, C.len, C.layout);

// The salvage pile: pallets lying flat, seen from the side.
const PILE_TONES = ['#6f6a62', '#7b6b58', '#67625b', '#85735c', '#706657', '#7d7466', '#6a5f52'];
const PILE_JIT = [
  { dx: 6, rot: -1.2 },
  { dx: -14, rot: 2.2 },
  { dx: 18, rot: -2.6 },
  { dx: -4, rot: 1.4 },
  { dx: 22, rot: -3.4 },
  { dx: -20, rot: 2.8 },
  { dx: 8, rot: -4.2 },
];
const SPEC_SLAB = 3; // the one that glows and becomes the stencil
const PILE_BIG = { x: SX, s: 1 };
const PILE_SMALL = { x: 64, s: 0.4 };

/** where slot i of the pile is, at pile pose u (0 big, 1 small) */
function pileSlot(u: number, i: number) {
  const s = lerp(PILE_BIG.s, PILE_SMALL.s, u);
  const x = lerp(PILE_BIG.x, PILE_SMALL.x, u);
  const h = 6 * K * s;
  return { x, y: SB - (i + 1) * h, s, h };
}

// The bar's 3D frame: x across the face, y up, z toward the viewer. The front
// pallet pivots on its near bottom edge, lying flat (alpha 0) or standing (90).
function frontBox(alpha: number) {
  const a = (alpha * Math.PI) / 180;
  const ay: V3 = [0, Math.sin(a), -Math.cos(a)];
  const az: V3 = [0, Math.cos(a), Math.sin(a)];
  return { o: [-23.5, 0, 0] as V3, ay, az };
}
const T_TAU = voice.on(8, 'comes off');

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const ch = (name: string, v = 0) => tl.channel(name, v);
  const up = (c: ReturnType<typeof ch>, at: number, dur = 0.6, to = 1, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  // line 0: the pile, carpentry → shopping, which pallet?
  const pileIn = ch('pileIn');
  up(pileIn, 0, 0.5);
  const saw0 = ch('saw0');
  up(saw0, voice.on(0, 'carpentry'), 0.6);
  up(saw0, voice.on(0, 'shopping'), 0.6, 0, ease.move);
  const shop = ch('shop');
  up(shop, voice.on(0, 'shopping'), 0.7);
  up(shop, voice.end(0) + 0.6, 0.5, 0);
  const glow = ch('glow');
  up(glow, voice.on(0, 'which'), 0.5);
  const which = ch('which');
  up(which, voice.on(0, 'which'), 0.5);
  up(which, voice.on(1, 'specification') - 0.1, 0.5, 0);

  // line 1: the spec
  const pile = ch('pile');
  up(pile, voice.on(1, 'specification') - 0.1, 1.2, 1, ease.move);
  const fly = ch('fly');
  up(fly, voice.on(1, 'specification'), 1.2, 1, ease.move);
  const drop = ch('drop');
  up(drop, voice.on(1, 'specification') + 0.6, 0.6, 1, ease.move);
  const woodOut = ch('woodOut');
  up(woodOut, voice.on(1, 'specification') + 1.1, 0.9, 1, ease.move);
  const saw1 = ch('saw1');
  up(saw1, voice.on(1, 'instead') - 0.1, 0.4);
  const sawX = ch('sawX');
  up(sawX, voice.on(1, 'saw'), 0.5);
  up(saw1, voice.end(1) - 9.5, 0.5, 0);
  const r47 = ch('r47');
  up(r47, voice.on(1, 'forty-seven'), 0.9, 1, ease.draw);
  const r40 = ch('r40');
  up(r40, voice.on(1, 'forty inches'), 0.9, 1, ease.draw);
  const b6 = ch('b6');
  up(b6, voice.on(1, 'six-inch'), 0.5);
  const brk = ch('brk');
  up(brk, voice.on(1, 'not a single'), 0.5);
  const specOut = ch('specOut');
  up(specOut, voice.end(1) + 0.3, 0.5);

  // line 2: candidate A
  const pA = ch('pA');
  up(pA, voice.at(2), 1.0, 1, ease.move);
  const aLen = ch('aLen');
  up(aLen, voice.on(2, 'forty'), 0.8, 1, ease.draw);
  const aHt = ch('aHt');
  up(aHt, voice.on(2, 'thirty-two'), 0.8, 1, ease.draw);
  const lean = ch('lean');
  up(lean, voice.on(2, 'leaning') - 0.1, 0.9, 1, ease.move);
  const strikeA = ch('strikeA');
  up(strikeA, voice.on(2, 'put'), 0.4, 1, ease.draw);
  const aOut = ch('aOut');
  up(aOut, voice.on(2, 'back'), 0.5);
  tl.tween(pA, 2, { at: voice.on(2, 'back'), dur: 1.0, ease: ease.move });

  // line 3: candidate B
  const pB = ch('pB');
  up(pB, voice.at(3), 0.9, 1, ease.move);
  const bSize = ch('bSize');
  up(bSize, voice.on(3, 'right size'), 0.5);
  const crack = ch('crack');
  up(crack, voice.on(3, 'two'), 0.7, 0.45, ease.move);
  up(crack, voice.on(3, 'forklift') + 0.2, 0.7, 1, ease.move);
  const failed = ch('failed');
  up(failed, voice.on(3, 'failed'), 0.5);
  const fork = ch('fork');
  up(fork, voice.on(3, 'forklift') - 0.1, 0.5, 1, ease.move);
  up(fork, voice.on(3, 'forklift') + 1.2, 0.6, 0, ease.move);
  const elbow = ch('elbow');
  up(elbow, voice.on(3, 'lean'), 0.5, 1, ease.move);
  const strikeB = ch('strikeB');
  up(strikeB, voice.on(3, 'on.') - 0.1, 0.4, 1, ease.draw);
  const bOut = ch('bOut');
  up(bOut, voice.end(3) + 0.15, 0.5);
  tl.tween(pB, 2, { at: voice.end(3) + 0.15, dur: 1.0, ease: ease.move });

  // line 4: candidate D
  const pD = ch('pD');
  up(pD, voice.at(4), 0.9, 1, ease.move);
  const dFit = ch('dFit');
  up(dFit, voice.on(4, 'perfectly'), 0.5, 1, ease.pop);
  const stub = ch('stub');
  up(stub, voice.on(4, 'three'), 0.9, 1, ease.move);
  const stub6 = ch('stub6');
  up(stub6, voice.on(4, 'three') + 0.5, 0.6);
  const less = ch('less');
  up(less, voice.on(4, 'less'), 0.5);
  const screw = ch('screw');
  up(screw, voice.on(4, 'drive'), 0.8, 1, ease.move);
  const strikeD = ch('strikeD');
  up(strikeD, voice.end(4) - 0.1, 0.4, 1, ease.draw);
  const dOut = ch('dOut');
  up(dOut, voice.end(4) + 0.25, 0.5);
  tl.tween(pD, 2, { at: voice.end(4) + 0.25, dur: 1.0, ease: ease.move });

  // line 5: candidate C, the one
  const pC = ch('pC');
  up(pC, voice.on(5, 'leaves'), 1.0, 1, ease.move);
  const one = ch('one');
  up(one, voice.on(5, 'one.'), 0.5, 1, ease.pop);
  const green = ch('green');
  up(green, voice.on(5, 'forty-seven'), 0.5);
  const ticks = ch('ticks');
  up(ticks, voice.on(5, 'six-inch'), 1.0, 1, ease.linear);
  const bright = ch('bright');
  up(bright, voice.on(5, 'excellent'), 0.8, 1, ease.move);
  const ref = ch('ref');
  const stamp = ch('stamp');
  up(stamp, voice.on(5, 'stamp'), 0.6, 1, ease.pop);
  const mb = ch('mb');
  up(mb, voice.on(5, 'skip'), 0.5);
  up(ref, voice.on(5, 'measured'), 1.1, 1, ease.draw);
  const cOut = ch('cOut');
  up(cOut, voice.end(5) + 0.4, 0.5);

  // line 6: no cuts; time at the pile
  const saw2 = ch('saw2');
  up(saw2, voice.on(6, 'notice'), 1.0, 1, ease.move);
  up(saw2, voice.on(6, 'cutting'), 1.2, 2, ease.move);
  const zero = ch('zero');
  up(zero, voice.on(6, 'no cutting'), 0.6, 1, ease.pop);
  const patience = ch('patience');
  up(patience, voice.on(6, 'patience'), 1.3, 1, ease.move);
  const pileTicks = ch('pileTicks');
  up(pileTicks, voice.on(6, 'salvage'), 0.9, 1, ease.linear);
  const l6Out = ch('l6Out');
  up(l6Out, voice.end(6) + 0.3, 0.5);
  const pileGone = ch('pileGone');
  up(pileGone, voice.end(6) + 0.4, 1.0, 1, ease.move);

  // line 7: a light sand; keep the look
  const sand = ch('sand');
  up(sand, voice.on(7, 'sanded'), 2.6, 1, ease.move);
  const light = ch('light');
  up(light, voice.on(7, 'lightly'), 0.5);
  const ringG = ch('ringG');
  up(ringG, voice.on(7, 'grey'), 0.4);
  const ringD = ch('ringD');
  up(ringD, voice.on(7, 'dented'), 0.4);
  const ringH = ch('ringH');
  up(ringH, voice.on(7, 'well-travelled'), 0.4);
  const keep = ch('keep');
  up(keep, voice.on(7, 'grey'), 0.5);
  const l7Out = ch('l7Out');
  up(l7Out, voice.end(7) + 0.15, 0.5);
  const zeroSmall = ch('zeroSmall');
  up(zeroSmall, voice.end(7) + 0.2, 0.8, 1, ease.move);

  // line 8: off the ground and up on its long edge
  const mode3d = ch('mode3d');
  tl.set(mode3d, 1, T_TAU);
  const tau = ch('tau', 90);
  tl.tween(tau, 22, { at: T_TAU, dur: 1.4, ease: ease.move });
  const alpha = ch('alpha', 0);
  tl.tween(alpha, 90, { at: voice.on(8, 'stands') - 0.1, dur: 1.3, ease: ease.move });
  const h40 = ch('h40');
  up(h40, voice.on(8, 'forty'), 0.9, 1, ease.draw);
  const barBand = ch('barBand');
  up(barBand, voice.on(8, 'forty') + 0.4, 0.6);
  const stool = ch('stool');
  up(stool, voice.on(8, 'bar stool'), 1.3, 1, ease.move);
  const seatBand = ch('seatBand');
  up(seatBand, voice.on(8, 'stool') + 0.3, 0.6);
  const bandsOut = ch('bandsOut');
  up(bandsOut, voice.end(8) + 0.3, 0.5);

  // line 9: the face of the bar; next, two sides and a top
  const face = ch('face');
  up(face, voice.on(9, 'face'), 0.6);
  const sides = ch('sides');
  up(sides, voice.on(9, 'two'), 0.8, 1, ease.draw);
  const top = ch('top');
  up(top, voice.on(9, 'top'), 0.6, 1, ease.draw);
  const yaw = ch('yaw');
  tl.tween(yaw, 24, { at: voice.at(9), dur: 1.8, ease: ease.move });

  return {
    tl, cam, life, pileIn, saw0, shop, glow, which, pile, fly, drop, woodOut, saw1, sawX, r47, r40, b6, brk, specOut,
    pA, aLen, aHt, lean, strikeA, aOut, pB, bSize, crack, failed, fork, elbow, strikeB, bOut, pD, dFit, stub, stub6,
    less, screw, strikeD, dOut, pC, one, green, ticks, bright, stamp, mb, ref, cOut, saw2, zero, patience, pileTicks, l6Out,
    pileGone, sand, light, ringG, ringD, ringH, keep, l7Out, zeroSmall, mode3d, tau, alpha, h40, barBand, stool,
    seatBand, bandsOut, face, sides, top, yaw,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------

/** a candidate at pose u: 0 in the pile slot, 1 on the stencil, 2 back in the pile */
function CandAt({
  c,
  u,
  from,
  to,
  pileU,
  drop,
  cracks,
  bow,
  bright = 0,
  marks = false,
  splinters = 0,
  hi,
  lift = 0,
}: {
  c: Cand;
  u: number;
  from: number;
  to: number;
  pileU: number;
  drop: number;
  cracks?: Crack[];
  bow?: { board: number; amt: number };
  bright?: number;
  marks?: boolean;
  splinters?: number;
  hi?: Record<number, string>;
  lift?: number;
}) {
  const away = u <= 1 ? 1 - u : u - 1;
  if (u <= 0.001) return null;
  const slot = pileSlot(pileU, (u <= 1 ? from : to) - drop * 0);
  const e = smooth(away);
  const s = lerp(1, slot.s, e);
  const sq = lerp(1, 6 / c.ht, Math.pow(e, 0.6));
  const x = lerp(SX, slot.x, e);
  const yb = lerp(SB, slot.y + slot.h, e) - lift;
  const faceO = smooth(span(1 - away, 0.05, 0.5));
  const o = u <= 1 ? smooth(span(u, 0, 0.12)) : 1;
  return (
    <g opacity={o}>
      <g transform={`translate(${x} ${yb}) scale(${s * K} ${s * K * sq}) translate(0 ${-c.ht})`}>
        {faceO < 0.999 && (
          <g transform={`scale(1 ${c.ht / 6})`} opacity={1 - faceO}>
            <PalletEdge length={c.len} tone={c.tone} />
          </g>
        )}
        {faceO > 0.001 && (
          <g opacity={faceO}>
            <PalletFace
              id={ID}
              length={c.len}
              height={c.ht}
              layout={c.layout}
              tone={c.tone}
              seed={c.seed}
              cracks={cracks}
              bow={bow}
              bright={bright}
              marks={marks}
              splinters={splinters}
              hi={hi}
            />
          </g>
        )}
      </g>
    </g>
  );
}

function Strike({ x1, y1, x2, y2, p }: { x1: number; y1: number; x2: number; y2: number; p: number }) {
  if (p <= 0.002) return null;
  return (
    <g>
      <line x1={x1} y1={y1} x2={lerp(x1, x2, p)} y2={lerp(y1, y2, p)} stroke="#120c07" strokeWidth={18} strokeLinecap="round" opacity={0.6} />
      <line x1={x1} y1={y1} x2={lerp(x1, x2, p)} y2={lerp(y1, y2, p)} stroke={REJECT} strokeWidth={11} strokeLinecap="round" />
    </g>
  );
}

/** a person seen from the side, bending toward the left over a low top */
function Leaner({ b, o }: { b: number; o: number }) {
  if (o <= 0.002) return null;
  const hip = { x: 915, y: Y(38) };
  const th = lerp(20, 78, b) * (Math.PI / 180);
  const sh = { x: hip.x - 180 * Math.sin(th), y: hip.y - 180 * Math.cos(th) };
  const head = { x: sh.x - 46 * Math.sin(th + 0.25), y: sh.y - 46 * Math.cos(th + 0.25) };
  const glass = { x: 700, y: Y(32) };
  const hand = { x: lerp(sh.x - 40, glass.x + 4, b), y: lerp(sh.y + 140, glass.y - 18, b) };
  const elbowP = { x: (sh.x + hand.x) / 2 + 30, y: (sh.y + hand.y) / 2 + 10 };
  const col = '#a7adb6';
  return (
    <g opacity={o} strokeLinecap="round" strokeLinejoin="round" fill="none">
      {/* the drink on the low top */}
      <rect x={glass.x - 12} y={glass.y - 34} width={24} height={34} rx={3} fill="#e9d9b8" opacity={0.85} />
      <rect x={glass.x - 12} y={glass.y - 22} width={24} height={22} rx={3} fill={AMBER} opacity={0.9} />
      <path d={`M${hip.x},${hip.y} L${hip.x + 18},${Y(19)} L${hip.x + 8},${SB - 4}`} stroke={col} strokeWidth={28} />
      <path d={`M${hip.x + 12},${SB - 6} l34,0`} stroke={col} strokeWidth={14} />
      <path d={`M${hip.x},${hip.y} L${sh.x},${sh.y}`} stroke={col} strokeWidth={38} />
      <path d={`M${sh.x},${sh.y} L${elbowP.x},${elbowP.y} L${hand.x},${hand.y}`} stroke={col} strokeWidth={18} />
      <circle cx={head.x} cy={head.y} r={25} fill={col} />
    </g>
  );
}

function Sander({ p }: { p: number }) {
  if (p <= 0.001 || p >= 0.999) return null;
  const x = lerp(SX - 120, X(47) + 120, p);
  const y = Y(22);
  const o = smooth(span(p, 0, 0.08)) * smooth(span(1 - p, 0, 0.08));
  return (
    <g opacity={o}>
      {/* dust lifting behind the block */}
      {Array.from({ length: 14 }, (_, i) => {
        const age = (p * 14 - i) / 3;
        if (age < 0 || age > 1) return null;
        const dx = lerp(SX - 120, X(47) + 120, i / 14) + 40;
        return <circle key={i} cx={dx - 20 + (i % 3) * 14} cy={y + 20 - age * 90 - (i % 4) * 8} r={4 + age * 6} fill="#f5dcb0" opacity={(1 - age) * 0.55} />;
      })}
      <rect x={x - 70} y={y - 34} width={140} height={60} rx={16} fill="#2f3b4a" />
      <rect x={x - 74} y={y + 16} width={148} height={14} rx={4} fill="#c79a5b" />
      <rect x={x - 60} y={y - 28} width={120} height={10} rx={5} fill="#fff" opacity={0.12} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const pileIn = s.get(S.pileIn);
  const pileU = s.get(S.pile);
  const pileGone = s.get(S.pileGone);
  const glow = s.get(S.glow);
  const fly = s.get(S.fly);
  const drop = s.get(S.drop);
  const woodOut = s.get(S.woodOut);
  const mode3d = s.get(S.mode3d) > 0.5;
  const tau = s.get(S.tau);
  const alpha = s.get(S.alpha);
  const ref = s.get(S.ref);
  const green = s.get(S.green);
  const cOut = s.get(S.cOut);
  const settle = clamp01(life / 12);

  const stencilO = smooth(span(woodOut, 0.1, 0.9)) * (1 - smooth(span(ref, 0, 0.5)));
  const dash = -life * 6;

  // the pile, after the spec slab left it
  const pileX = -pileGone * 300;
  const pileSlabs = PILE_TONES.map((tone, i) => {
    if (i === SPEC_SLAB && fly > 0.001) return null;
    const idx = i > SPEC_SLAB ? i - drop : i;
    const sl = pileSlot(pileU, idx);
    const j = PILE_JIT[i];
    const r = j.rot * (1 - 0.55 * settle) * (1 - pileU * 0.5);
    const isSpec = i === SPEC_SLAB;
    return (
      <g key={i} transform={`translate(${sl.x + j.dx * sl.s + pileX} ${sl.y}) rotate(${r} ${(47 * K * sl.s) / 2} ${sl.h})`}>
        <g transform={`scale(${K * sl.s})`}>
          <PalletEdge length={47} tone={tone} />
        </g>
        {isSpec && glow > 0.01 && (
          <rect x={-4} y={-4} width={47 * K * sl.s + 8} height={sl.h + 8} rx={6} fill="none" stroke={AMBER_TEXT} strokeWidth={5} opacity={glow} />
        )}
        {isSpec && glow > 0.01 && <rect x={0} y={0} width={47 * K * sl.s} height={sl.h} fill={AMBER} opacity={glow * 0.35} />}
      </g>
    );
  });

  // the spec slab flying out of the pile to become the stencil
  const flyFrom = pileSlot(pileU, SPEC_SLAB);
  const specSlab =
    fly > 0.001 && woodOut < 0.999 ? (
      <g opacity={1 - woodOut}>
        {(() => {
          const e = fly;
          const sc = lerp(flyFrom.s, 1, e);
          const sq = lerp(6 / 40, 1, Math.pow(e, 1.4));
          const x = lerp(flyFrom.x + PILE_JIT[SPEC_SLAB].dx * flyFrom.s, SX, e);
          const yb = lerp(flyFrom.y + flyFrom.h, SB, e) - Math.sin(e * Math.PI) * 60;
          return (
            <g transform={`translate(${x} ${yb}) scale(${sc * K} ${sc * K * sq}) translate(0 -40)`}>
              <PalletFace id={ID} length={47} height={40} layout={SPEC.layout} tone={SPEC.tone} seed={SPEC.seed} />
              <rect width={47} height={40} fill={AMBER} opacity={0.3 * glow} />
            </g>
          );
        })()}
      </g>
    ) : null;

  // ---------------- candidates (2D, from above) ----------------
  const pA = s.get(S.pA);
  const pB = s.get(S.pB);
  const pD = s.get(S.pD);
  const pC = s.get(S.pC);
  const crack = s.get(S.crack);
  const fork = s.get(S.fork);
  const elbow = s.get(S.elbow);
  const bright = s.get(S.bright);
  const sand = s.get(S.sand);

  const ringG = s.get(S.ringG);
  const ringD = s.get(S.ringD);
  const ringH = s.get(S.ringH);
  const l7Out = s.get(S.l7Out);

  // ---------------- 3D view for the stand-up ----------------
  const yawV = s.get(S.yaw);
  const view: View = { yaw: yawV, tilt: tau, k: K, cx: SX + 23.5 * K + yawV * 1.5, cy: SB };
  const fb = frontBox(alpha);
  const faces = mode3d
    ? boxFaces({
        key: 'front',
        o: fb.o,
        ay: fb.ay,
        az: fb.az,
        size: [47, 40, 6],
        draw: {
          front: (w, h) => (
            <PalletFace id={ID} length={w} height={h} layout={C.layout} tone={C.tone} seed={C.seed} bright={1} marks />
          ),
          back: (w, h) => <PalletFace id={ID} length={w} height={h} layout={C.layout} tone="#6e5233" seed={77} />,
          top: (w) => <PalletEdge length={w} tone={C.tone} />,
          bottom: (w) => <PalletEdge length={w} tone={C.tone} />,
          left: () => <PalletEnd height={40} layout={C.layout} tone={C.tone} />,
          right: () => <PalletEnd height={40} layout={C.layout} tone={C.tone} />,
        },
      })
    : [];
  const floorO = mode3d ? smooth(span(90 - tau, 10, 60)) : 0;
  const floor = mode3d
    ? [
        [-320, -300],
        [320, -300],
        [320, 120],
        [-320, 120],
      ].map(([x, z]) => proj(view, [x, 0, z]))
    : [];

  // stand-up measurements
  const h40 = s.get(S.h40);
  const barBand = s.get(S.barBand);
  const stool = s.get(S.stool);
  const seatBand = s.get(S.seatBand);
  const bandsOut = s.get(S.bandsOut);
  const P = (x: number, y: number, z: number) => proj(view, [x, y, z]);
  const cosT = Math.cos((tau * Math.PI) / 180);
  const rx = -31 - (yawV / 24) * 13;

  // final outlines
  const sides = s.get(S.sides);
  const top = s.get(S.top);
  const face = s.get(S.face);

  const zero = s.get(S.zero);
  const zeroSmall = s.get(S.zeroSmall);
  const saw2 = s.get(S.saw2);
  const patience = s.get(S.patience);
  const l6Out = s.get(S.l6Out);

  // sheen across the hero, the slow life of the wood
  const sheenX = SX - 300 + ((life * 55) % 1100);

  const zx = lerp(1050, 190, zeroSmall);
  const zy = lerp(250, 205, zeroSmall);
  const zs = lerp(118, 44, zeroSmall);

  return (
    <Camera {...s.get(S.cam)}>
      <WoodDefs id={ID} />
      <defs>
        <clipPath id={`${ID}-hero`}>
          <rect x={SX} y={Y(40)} width={47 * K} height={40 * K} />
        </clipPath>
        <linearGradient id={`${ID}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a2a1a" stopOpacity={0} />
          <stop offset="0.5" stopColor="#3a2a1a" stopOpacity={0.55} />
          <stop offset="1" stopColor="#3a2a1a" stopOpacity={0.15} />
        </linearGradient>
      </defs>
      {/* lamp light */}
      <ellipse cx={600} cy={320} rx={560} ry={330} fill={`url(#${ID}-pool)`} />
      <Motes t={life} />

      {/* ---------------- line 0: the pile ---------------- */}
      <g opacity={pileIn * (1 - pileGone)}>{pileSlabs}</g>
      <Saw x={1150} y={240} s={1.1} o={s.get(S.saw0) * 0.9} rot={-8} />
      <Txt x={1110} y={210} o={smooth(span(s.get(S.saw0), 0.3, 1))} size={34} color="#c9bfb2">
        carpentry?
      </Txt>
      {(() => {
        const sh = s.get(S.shop);
        return (
          <g opacity={sh}>
            <Txt x={1040} y={lerp(300, 250, sh)} size={84} weight={800} color={AMBER_TEXT}>
              Shopping
            </Txt>
            <Txt x={1040} y={lerp(355, 318, sh)} size={34} color="#cfc4b6">
              not carpentry
            </Txt>
          </g>
        );
      })()}
      {(() => {
        const w = s.get(S.which);
        const sl = pileSlot(0, SPEC_SLAB);
        return w > 0.01 ? (
          <g opacity={w}>
            <Txt x={300} y={sl.y + sl.h / 2} size={36} anchor="end" color={AMBER_TEXT}>
              Which pallet?
            </Txt>
            <line x1={312} y1={sl.y + sl.h / 2} x2={SX - 14} y2={sl.y + sl.h / 2} stroke={AMBER_TEXT} strokeWidth={4} strokeLinecap="round" />
          </g>
        ) : null;
      })()}

      {/* ---------------- line 1: the stencil ---------------- */}
      {specSlab}
      {stencilO > 0.002 && (
        <rect
          x={SX}
          y={Y(40)}
          width={47 * K}
          height={40 * K}
          fill={AMBER}
          fillOpacity={0.05}
          stroke={AMBER}
          strokeWidth={4}
          strokeDasharray="16 10"
          strokeDashoffset={dash}
          opacity={stencilO}
        />
      )}
      {stencilO > 0.002 && (
        <g opacity={stencilO * 0.5} fill="none" stroke={AMBER} strokeWidth={1.6}>
          {SPEC.layout.y.map((by, i) => (
            <rect key={i} x={SX + 6} y={Y(40) + by * K + 3} width={47 * K - 12} height={6 * K - 6} rx={3} />
          ))}
          {[1.75, 23.5, 45.25].map((c, i) => (
            <line key={i} x1={X(c)} y1={Y(40) + 6} x2={X(c)} y2={Y(0) - 6} strokeDasharray="6 8" />
          ))}
        </g>
      )}
      {(() => {
        const o = s.get(S.saw1);
        return (
          <g opacity={o}>
            <Saw x={1150} y={230} s={1.1} o={1} rot={-8} />
            <Cross x={1060} y={250} r={46} p={s.get(S.sawX)} w={10} />
          </g>
        );
      })()}

      {/* spec rulers: 47 along the top, 40 down the side */}
      {!mode3d && (
        <g opacity={1 - smooth(span(ref, 0, 0.3))}>
          <Ruler x1={X(0)} y1={Y(40) - 26} x2={X(47)} y2={Y(40) - 26} p={s.get(S.r47)} label="47 in" off={-30} color={green > 0.5 ? KEEP : AMBER} textColor={green > 0.5 ? KEEP : AMBER_TEXT} />
        </g>
      )}
      {!mode3d && (
        <Ruler x1={X(0) - 30} y1={Y(0)} x2={X(0) - 30} y2={Y(40)} p={s.get(S.r40)} label="40 in" off={-58} color={green > 0.5 && cOut < 1 ? KEEP : AMBER} textColor={green > 0.5 && cOut < 1 ? KEEP : AMBER_TEXT} o={1 - s.get(S.l7Out) * 0} />
      )}
      {(() => {
        const o = s.get(S.b6) * (1 - s.get(S.specOut));
        const y0 = Y(40);
        return o > 0.01 ? (
          <g opacity={o}>
            <rect x={SX} y={y0} width={47 * K * s.get(S.b6)} height={6 * K} fill={AMBER} opacity={0.4} />
            <rect x={SX} y={y0} width={47 * K} height={6 * K} fill="none" stroke={AMBER_TEXT} strokeWidth={3} />
            <Txt x={X(47) + 30} y={y0 + 3 * K} size={32} anchor="start" color={AMBER_TEXT}>
              6 in boards
            </Txt>
          </g>
        ) : null;
      })()}
      {(() => {
        const o = s.get(S.brk) * (1 - s.get(S.specOut));
        const cx = X(47) + 56;
        const cy = Y(40) + 140;
        return o > 0.01 ? (
          <g opacity={o}>
            <rect x={cx - 26} y={cy - 12} width={52} height={24} rx={3} fill="#8c6a45" />
            <path d={`M${cx - 2},${cy - 12} l6,8 l-8,6 l6,10`} stroke="#1a0f07" strokeWidth={3} fill="none" />
            <circle cx={cx} cy={cy} r={34} fill="none" stroke={REJECT} strokeWidth={6} />
            <line x1={cx - 24} y1={cy + 24} x2={cx + 24} y2={cy - 24} stroke={REJECT} strokeWidth={6} />
            <Txt x={cx + 50} y={cy} size={32} anchor="start">
              nothing broken
            </Txt>
          </g>
        ) : null;
      })()}

      {/* ---------------- candidates on the stencil ---------------- */}
      <g opacity={1 - pileGone}>
        <CandAt c={A} u={pA} from={6 - 0} to={6} pileU={pileU} drop={drop} />
        <CandAt
          c={B}
          u={pB}
          from={6}
          to={7}
          pileU={pileU}
          drop={drop}
          lift={fork * 8}
          cracks={[
            { board: 1, at: 0.36, open: crack },
            { board: 3, at: 0.62, open: crack },
          ]}
          bow={{ board: 0, amt: elbow * 0.9 }}
        />
        <CandAt c={D} u={pD} from={6} to={8} pileU={pileU} drop={drop} hi={s.get(S.stub) > 0.01 && s.get(S.dOut) < 1 ? { 3: AMBER } : undefined} />
      </g>
      {!mode3d && (
        <CandAt
          c={C}
          u={pC}
          from={6}
          to={6}
          pileU={pileU}
          drop={drop}
          bright={bright}
          marks={bright > 0.01}
          splinters={1 - sand}
        />
      )}

      {/* ---------------- A: too small ---------------- */}
      {(() => {
        const out = s.get(S.aOut);
        const vis = smooth(span(pA, 0.6, 1)) * (1 - out);
        if (vis <= 0.002) return null;
        const aLen = s.get(S.aLen);
        const aHt = s.get(S.aHt);
        const lean = s.get(S.lean);
        return (
          <g opacity={vis}>
            {aLen > 0.01 && <rect x={X(40)} y={Y(40)} width={7 * K} height={40 * K} fill={`url(#${ID}-hatch)`} opacity={smooth(aLen)} />}
            {aHt > 0.01 && <rect x={X(0)} y={Y(40)} width={40 * K} height={8 * K} fill={`url(#${ID}-hatch)`} opacity={smooth(aHt)} />}
            {lean > 0.01 && (
              <g opacity={lean}>
                <rect x={X(0) - 8} y={Y(36)} width={47 * K + 110} height={2 * K} fill="#c9ced6" opacity={0.28} />
                <line x1={X(0) - 8} y1={Y(36)} x2={X(47) + 100} y2={Y(36)} stroke="#c9ced6" strokeWidth={2.5} />
                <line x1={X(0) - 8} y1={Y(34)} x2={X(47) + 100} y2={Y(34)} stroke="#c9ced6" strokeWidth={2.5} />
                <Txt x={X(0) - 64} y={Y(35) - 18} size={28} anchor="end" color="#dfe3ea">
                  counter height
                </Txt>
                <Txt x={X(0) - 64} y={Y(35) + 16} size={28} anchor="end" color="#dfe3ea">
                  34 to 36 in
                </Txt>
              </g>
            )}
            <Leaner b={lean} o={smooth(lean * 1.6)} />
            <Ruler x1={X(0)} y1={Y(32) - 14} x2={X(40)} y2={Y(32) - 14} p={aLen} label="40 in" off={-26} color={TEXT} textColor={TEXT} />
            <Ruler x1={X(40) + 16} y1={Y(0)} x2={X(40) + 16} y2={Y(32)} p={aHt} label="32 in" off={42} color={TEXT} textColor={TEXT} />
            <Txt x={1110} y={330} size={44} weight={800} color={REJECT} o={lean}>
              too short
            </Txt>
            <Strike x1={X(0) + 10} y1={Y(0) - 10} x2={X(40) - 10} y2={Y(32) + 10} p={s.get(S.strikeA)} />
          </g>
        );
      })()}

      {/* ---------------- B: right size, split boards ---------------- */}
      {(() => {
        const out = s.get(S.bOut);
        const vis = smooth(span(pB, 0.6, 1)) * (1 - out);
        if (vis <= 0.002) return null;
        const bs = B.layout;
        const cy1 = Y(40) + (bs.y[1] + bs.bw / 2) * K;
        const cy3 = Y(40) + (bs.y[3] + bs.bw / 2) * K;
        const cr = smooth(span(crack, 0.05, 0.45));
        const lift = fork * 8;
        return (
          <g opacity={vis}>
            <Txt x={1080} y={150} size={44} weight={800}>47 × 40 in</Txt>
            <Txt x={1080} y={202} size={34} color={KEEP} o={s.get(S.bSize)}>right size</Txt>
            <Txt x={1080} y={278} size={36} weight={700} color={REJECT} o={cr}>2 split boards</Txt>
            <Txt x={1080} y={330} size={32} color="#e8c6b8" o={s.get(S.failed)}>failed once already</Txt>
            {cr > 0.01 && (
              <g opacity={cr} fill="none" stroke={REJECT} strokeWidth={5}>
                <ellipse cx={X(48 * 0.36)} cy={cy1 - lift} rx={52} ry={40} />
                <ellipse cx={X(48 * 0.62)} cy={cy3 - lift} rx={52} ry={40} />
              </g>
            )}
            {fork > 0.01 && (
              <g opacity={smooth(fork * 2)}>
                {[X(14), X(34)].map((fx, i) => (
                  <g key={i}>
                    <rect x={fx - 22} y={SB - lift + lerp(120, 0, fork)} width={44} height={130} fill="#f2b632" />
                    <rect x={fx - 22} y={SB - lift + lerp(120, 0, fork)} width={12} height={130} fill="#fff" opacity={0.25} />
                  </g>
                ))}
                <Txt x={X(24)} y={SB + 40 - lerp(-80, 0, fork)} size={28} color="#f2c862">forklift</Txt>
              </g>
            )}
            {elbow > 0.01 && (
              <g opacity={smooth(elbow * 2)}>
                {[X(12), X(36)].map((ex, i) => (
                  <g key={i} transform={`translate(${ex} ${Y(40) + 3 * K + elbow * 7}) rotate(${i ? 12 : -12})`}>
                    <rect x={i ? -10 : -150} y={-20} width={160} height={40} rx={20} fill="#c4ae9c" />
                    <rect x={i ? -10 : -150} y={-20} width={160} height={12} rx={6} fill="#fff" opacity={0.2} />
                    <circle cx={i ? -2 : 2} cy={0} r={22} fill="#b39a86" />
                  </g>
                ))}
              </g>
            )}
            <Strike x1={X(0) + 10} y1={Y(0) - 10} x2={X(47) - 10} y2={Y(40) + 10} p={s.get(S.strikeB)} />
          </g>
        );
      })()}

      {/* ---------------- D: narrow boards ---------------- */}
      {(() => {
        const out = s.get(S.dOut);
        const vis = smooth(span(pD, 0.6, 1)) * (1 - out);
        if (vis <= 0.002) return null;
        const st = s.get(S.stub);
        const st6 = s.get(S.stub6);
        const sc = s.get(S.screw);
        const by = Y(40) + D.layout.y[3] * K;
        const bx0 = 900;
        const len = 250;
        const K2 = K * 2;
        // the 3.5-in board slides out of the pallet to the right, at true scale
        const y35 = lerp(by, 180, st);
        const x35 = lerp(X(0), bx0, st);
        const w35 = lerp(47 * K, len, st);
        const k35 = lerp(K, K2, st);
        const y6 = 318;
        const scr = (cx: number, cy: number, w: number, p: number, solid: boolean) => {
          if (p <= 0.01) return null;
          const r = lerp(48, 15, p);
          return (
            <g opacity={solid ? 1 : 0.85}>
              {p > 0.95 && (
                <g>
                  <line x1={cx} y1={cy - w / 2} x2={cx} y2={cy + w / 2} stroke={AMBER_TEXT} strokeWidth={14} opacity={0.5} />
                </g>
              )}
              <circle cx={cx} cy={cy} r={r} fill="#d6dbe2" opacity={smooth(p * 1.5)} />
              <path d={`M${cx - r * 0.6},${cy} h${r * 1.2} M${cx},${cy - r * 0.6} v${r * 1.2}`} stroke="#5a6170" strokeWidth={3} opacity={smooth(p * 1.5)} />
            </g>
          );
        };
        return (
          <g opacity={vis}>
            <Tick x={X(47) + 40} y={Y(40) - 30} s={1.4} p={s.get(S.dFit)} />
            {st > 0.01 && (
              <g>
                <g transform={`translate(${x35} ${y35}) scale(${k35})`}>
                  <rect width={w35 / k35} height={3.5} fill={D.tone} />
                  <rect width={w35 / k35} height={3.5} fill={`url(#${ID}-bd)`} />
                  <rect width={w35 / k35} height={3.5} fill={AMBER} opacity={0.25} />
                </g>
                <Txt x={bx0 + len / 2} y={150} size={32} color={AMBER_TEXT} o={smooth(span(st, 0.6, 1))}>
                  3.5 in boards
                </Txt>
              </g>
            )}
            {st6 > 0.01 && (
              <g opacity={st6}>
                <g transform={`translate(${bx0} ${y6}) scale(${K2})`}>
                  <rect width={len / K2} height={6} fill={C.tone} />
                  <rect width={len / K2} height={6} fill={`url(#${ID}-bd)`} />
                </g>
                <Txt x={bx0 + len / 2} y={y6 - 28} size={32}>
                  6 in boards
                </Txt>
              </g>
            )}
            {scr(bx0 + len / 2, 180 + 1.75 * K2, 3.5 * K2, sc, true)}
            {scr(bx0 + len / 2, y6 + 3 * K2, 6 * K2, sc, false)}
            <Txt x={bx0 + len / 2} y={470} size={32} color={AMBER_TEXT} o={s.get(S.less)}>
              less wood for a screw
            </Txt>
            <Strike x1={X(0) + 10} y1={Y(0) - 10} x2={X(47) - 10} y2={Y(40) + 10} p={s.get(S.strikeD)} />
          </g>
        );
      })()}

      {/* ---------------- C: the one ---------------- */}
      {!mode3d &&
        (() => {
          const vis = smooth(span(pC, 0.7, 1));
          if (vis <= 0.002) return null;
          const one = s.get(S.one);
          const ticks = s.get(S.ticks);
          const o = 1 - cOut;
          return (
            <g opacity={vis}>
              <rect x={SX} y={Y(40)} width={47 * K} height={40 * K} fill="none" stroke={KEEP} strokeWidth={7} opacity={one * o} />
              {C.layout.y.map((by, i) => (
                <g key={i} opacity={o}><Tick x={X(47) - 34} y={Y(40) + (by + 3) * K} s={1.2} p={stag(ticks, i, 5, 1)} color="#7dffad" /></g>
              ))}
              <g opacity={o}>
                <Txt x={1080} y={150} size={52} weight={800} color={KEEP} o={one}>The one</Txt>
                <Txt x={1080} y={218} size={40} weight={700} o={green}>47 × 40 in</Txt>
                <Txt x={1080} y={272} size={34} o={smooth(ticks * 2)}>6 in boards</Txt>
                <Txt x={1080} y={322} size={34} o={smooth(bright * 1.5)}>no cracks</Txt>
                <g opacity={s.get(S.stamp)}>
                  <rect x={1016} y={366} width={128} height={78} rx={8} fill="none" stroke={AMBER_TEXT} strokeWidth={4} />
                  <Txt x={1080} y={416} size={52} weight={800} color={AMBER_TEXT}>HT</Txt>
                  <Txt x={1080} y={486} size={32}>heat treated</Txt>
                </g>
                <Txt x={1080} y={536} size={32} color={REJECT} o={s.get(S.mb)}>MB: skip it</Txt>
              </g>
              {/* the reference ruler, now the pallet itself */}
              <Ruler x1={X(0)} y1={Y(40) - 26} x2={X(47)} y2={Y(40) - 26} p={ref} label="47 in" off={-30} o={1 - s.get(S.l7Out) * 0 - s.get(S.zeroSmall)} />
            </g>
          );
        })()}

      {/* sheen across the hero while it is flat */}
      {!mode3d && (pC > 0.9 || stencilO > 0.5) && (
        <g clipPath={`url(#${ID}-hero)`}>
          <rect x={sheenX} y={Y(40)} width={240} height={40 * K} fill={`url(#${ID}-sheen)`} transform={`skewX(-18)`} />
        </g>
      )}

      {/* ---------------- line 6: zero cuts, time at the pile ---------------- */}
      {saw2 > 0.001 && saw2 < 1.999 && (
        <Saw
          x={lerp(1350, 900, smooth(Math.min(1, saw2))) + Math.max(0, saw2 - 1) * 520}
          y={lerp(140, 200, Math.min(1, saw2)) - Math.max(0, saw2 - 1) * 260 + Math.sin(life * 1.6) * 6}
          s={1.25}
          rot={-14 + Math.sin(life * 1.2) * 3}
          o={1 - Math.max(0, saw2 - 1)}
        />
      )}
      {zero > 0.001 && (
        <Txt x={zx} y={zy} size={zs} weight={800} color={AMBER_TEXT} o={smooth(zero * 2)}>
          0 cuts
        </Txt>
      )}
      {patience > 0.001 && l6Out < 1 && (
        <g opacity={1 - l6Out}>
          <Clock
            x={lerp(880, 150, patience)}
            y={lerp(190, 200, patience) - Math.sin(patience * Math.PI) * 60}
            r={30}
            turn={life * 0.8}
          />
          <Txt x={150} y={250} size={30} color={AMBER_TEXT} o={smooth(span(patience, 0.5, 1))}>
            time spent here
          </Txt>
          {[6, 7, 8].map((slot, i) => {
            const sl = pileSlot(1, slot);
            return <Tick key={i} x={sl.x + (47 * K * sl.s) / 2} y={sl.y + sl.h / 2} s={0.75} p={stag(s.get(S.pileTicks), i, 3, 1)} />;
          })}
        </g>
      )}

      {/* ---------------- line 7: sanding, the marks that stay ---------------- */}
      {!mode3d && <Sander p={sand} />}
      <Txt x={1080} y={385} size={34} o={s.get(S.light) * (1 - l7Out)}>a light sand</Txt>
      {(ringG > 0.001 || ringD > 0.001 || ringH > 0.001) && !mode3d && (
        <g opacity={1 - l7Out} fill="none" stroke={AMBER_TEXT} strokeWidth={4}>
          {C_MARKS.streaks.map((m, i) => (
            <rect key={`s${i}`} x={X(m.x) - 8} y={Y(40) + m.y * K - 12} width={m.w * K + 16} height={24} rx={12} opacity={ringG} />
          ))}
          {C_MARKS.dents.map((m, i) => (
            <circle key={`d${i}`} cx={X(m.x)} cy={Y(40) + m.y * K} r={lerp(40, 22, ringD)} opacity={ringD} />
          ))}
          {C_MARKS.holes.map((m, i) => (
            <circle key={`h${i}`} cx={X(m.x)} cy={Y(40) + m.y * K} r={lerp(30, 14, ringH)} opacity={ringH} />
          ))}
        </g>
      )}
      <g opacity={s.get(S.keep) * (1 - l7Out)}>
        <Txt x={1080} y={448} size={32} color={AMBER_TEXT}>keep the grey,</Txt>
        <Txt x={1080} y={486} size={32} color={AMBER_TEXT}>dented look</Txt>
      </g>

      {/* ---------------- line 8: up on its long edge ---------------- */}
      {mode3d && (
        <g>
          {floorO > 0.002 && (
            <g opacity={floorO}>
              <polygon points={floor.map((p) => `${p[0]},${p[1]}`).join(' ')} fill={`url(#${ID}-floor)`} />
            </g>
          )}
          <ellipse cx={view.cx} cy={P(0, 0, 3)[1] + 4} rx={47 * K * 0.62} ry={22} fill={`url(#${ID}-shadow)`} opacity={smooth(alpha / 90)} />
          <Solids view={view} faces={faces} />
          {/* bar-height band */}
          {(() => {
            const o = barBand * (1 - bandsOut);
            if (o <= 0.002) return null;
            const y40 = P(0, 40, 6)[1];
            const y42 = P(0, 42, 6)[1];
            return (
              <g opacity={o}>
                <rect x={X(0) - 10} y={y42} width={X(47) - X(0) + 260} height={y40 - y42} fill="#f4e4c4" opacity={0.25} />
                <line x1={X(0) - 10} y1={y42} x2={X(47) + 250} y2={y42} stroke="#f4e4c4" strokeWidth={2.5} />
                <line x1={X(0) - 10} y1={y40} x2={X(47) + 250} y2={y40} stroke="#f4e4c4" strokeWidth={2.5} />
                <Txt x={1050} y={y42 - 52} size={30} anchor="start">Bar height</Txt>
                <Txt x={1050} y={y42 - 18} size={30} anchor="start" color="#f4e4c4">40 to 42 in</Txt>
              </g>
            );
          })()}
          {(() => {
            const o = stool;
            if (o <= 0.002) return null;
            const sx = lerp(1400, P(40, 0, 8)[0], o);
            const seatTop = SB - 29 * K * cosT;
            const so = seatBand * (1 - bandsOut);
            return (
              <g>
                {so > 0.002 && (
                  <g opacity={so}>
                    <rect x={X(47) + 40} y={SB - 30 * K * cosT} width={230} height={2 * K * cosT} fill={STOOL} opacity={0.3} />
                    <Txt x={1050} y={seatTop + 48} size={30} anchor="start">Stool seat</Txt>
                    <Txt x={1050} y={seatTop + 82} size={30} anchor="start" color="#d4d8de">28 to 30 in</Txt>
                  </g>
                )}
                <Stool x={sx} y={P(40, 0, 8)[1]} k={K} seat={29 * cosT} />
              </g>
            );
          })()}
          <Ruler x1={P(rx, 0, 6)[0]} y1={P(rx, 0, 6)[1]} x2={P(rx, 40, 6)[0]} y2={P(rx, 40, 6)[1]} p={h40} label="40 in" off={-50} />
          {/* where the rest goes */}
          <WireBox view={view} o={[-29.5, 0, -18]} size={[6, 40, 24]} p={sides} fill={AMBER} />
          <WireBox view={view} o={[23.5, 0, -18]} size={[6, 40, 24]} p={sides} fill={AMBER} />
          <WireBox view={view} o={[-32.5, 40, -3.5]} size={[65, 1.5, 17.5]} p={top} fill={AMBER} />
          <Txt x={P(-26.5, 40, -18)[0]} y={P(-26.5, 40, -18)[1] - 30} size={30} color={AMBER_TEXT} o={smooth(span(sides, 0.4, 1))}>side</Txt>
          <Txt x={P(29.5, 40, -18)[0] + 96} y={Math.max(112, P(29.5, 40, -18)[1] + 40)} size={30} anchor="start" color={AMBER_TEXT} o={smooth(span(sides, 0.4, 1))}>side</Txt>
          <Txt x={view.cx} y={P(0, 41.5, -3.5)[1] - 30} size={30} color={AMBER_TEXT} o={smooth(span(top, 0.4, 1))}>top</Txt>
          <Txt x={view.cx} y={P(0, 20, 6)[1]} size={38} weight={800} o={face}>The face of the bar</Txt>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
