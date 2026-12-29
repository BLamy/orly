// The Loop That Went Deep, chapter 2: eight visits' gradients land in one shared box, then lie head to tail and are measured.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Arrow,
  BLOCKS,
  Backdrop,
  CastDefs,
  Check,
  GOOD,
  GREY,
  Glow,
  RED,
  RULE,
  SIGNAL,
  SOFT,
  Slab,
  TEXT,
  Txt,
  WARM,
  clamp01,
  lerp,
  math,
  mix,
  smooth,
  span,
  win,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-deeploop-2';
const D = voice.duration;

// ── the arrows ─────────────────────────────────────────────────────────────
// Eight visits of equal length. Toy loop: average pairwise cosine 0.53 (computed on a width-8 weight-tied block, one
// seed), so the summed length is √(8 + 56 × 0.53) = 6.14. We draw eight unit arrows whose directions give exactly that
// sum, spread evenly either side of the sum's direction. Random control: eight unit arrows in seeded random directions,
// opened or closed until their sum is exactly √8 = 2.83.
const SIGNAL_RING = '#fdba74';
const U = 100; // one visit's gradient, in stage units
const AVG_COS = 0.53;
const TOY_LEN = Math.sqrt(8 + 56 * AVG_COS);
const RAND_LEN = Math.sqrt(8);
const TOY_DEV: number[] = (() => {
  let lo = 0;
  let hi = Math.PI;
  for (let i = 0; i < 60; i++) {
    const a = (lo + hi) / 2;
    let c = 0;
    for (let k = 0; k < 8; k++) c += Math.cos((a * (k - 3.5)) / 3.5);
    if (c > TOY_LEN) lo = a;
    else hi = a;
  }
  const a = (lo + hi) / 2;
  const dev = Array.from({ length: 8 }, (_, k) => (a * (3.5 - k)) / 3.5);
  // laid in this order the chain bends gently instead of arching
  return [0, 3, 4, 7, 1, 2, 5, 6].map((k) => dev[k]);
})();
function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const RAND_ANG: number[] = (() => {
  const r = mulberry(33);
  const th = Array.from({ length: 8 }, () => r() * 2 * Math.PI);
  const sumAt = (lam: number) => {
    const dir = Math.atan2(th.reduce((s, x) => s + Math.sin(x), 0), th.reduce((s, x) => s + Math.cos(x), 0));
    const angs = th.map((x) => {
      let d = x - dir;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      return d * lam;
    });
    return { angs, len: Math.hypot(angs.reduce((s, x) => s + Math.cos(x), 0), angs.reduce((s, x) => s + Math.sin(x), 0)) };
  };
  let lo = 0.5;
  let hi = 1.5;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (sumAt(m).len > RAND_LEN) lo = m;
    else hi = m;
  }
  const { angs } = sumAt((lo + hi) / 2);
  const dir = Math.atan2(angs.reduce((s, x) => s + Math.sin(x), 0), angs.reduce((s, x) => s + Math.cos(x), 0));
  return angs.map((x) => x - dir);
})();
const LEAN = (35 * Math.PI) / 180; // the toy fan leans up and to the right
const dirOf = (a: number): Pt => [Math.cos(a), -Math.sin(a)];
const chain = (start: Pt, angs: number[]): Pt[] => {
  const out: Pt[] = [start];
  angs.forEach((a) => {
    const [dx, dy] = dirOf(a);
    const p = out[out.length - 1];
    out.push([p[0] + dx * U, p[1] + dy * U]);
  });
  return out;
};
const TOY_START: Pt = [240, 262];
const RAND_START: Pt = [240, 432];
// while the random chain is alone (line 3) it sits larger in the middle
const RAND_C: Pt = [RAND_START[0] + (RAND_LEN * U) / 2, RAND_START[1]];
const SOLO_C: Pt = [600, 320];
const SOLO_K = 1.55;
const TOY_CHAIN = chain(TOY_START, TOY_DEV);
const RAND_CHAIN = chain(RAND_START, RAND_ANG);
const TOY_END = TOY_START[0] + TOY_LEN * U;
const RAND_END = RAND_START[0] + RAND_LEN * U;

// ── times ──────────────────────────────────────────────────────────────────
const t = {
  owns: voice.on(0, 'each layer owns'),
  loop: voice.on(0, 'Train a loop'),
  every: voice.on(0, 'every visit'),
  shared: voice.on(0, 'same shared weights'),
  l1: voice.at(1),
  sum: voice.on(1, 'sum'),
  eight: voice.on(1, 'Eight visits'),
  contrib: voice.on(1, 'eight contributions'),
  box: voice.on(1, 'one parameter box'),
  l2: voice.at(2),
  doThose: voice.on(2, 'Do those'),
  same: voice.on(2, 'same direction'),
  random: voice.on(2, 'random'),
  l3: voice.at(3),
  cancel: voice.on(3, 'partly cancel'),
  grow: voice.on(3, 'grow'),
  sqrt: voice.on(3, 'square root'),
  l4: voice.at(4),
  toy: voice.on(4, 'toy loop'),
  cosine: voice.on(4, 'average pairwise'),
  half: voice.on(4, 'around one half'),
  lean: voice.on(4, 'lean the same way'),
  l5: voice.at(5),
  head: voice.on(5, 'head to tail'),
  barely: voice.on(5, 'barely'),
  shUpd: voice.on(5, 'shared update'),
  double: voice.on(5, 'more than double'),
  l6: voice.at(6),
  coeff: voice.on(6, 'visit-alignment'),
  zero: voice.on(6, 'Zero'),
  near: voice.on(6, 'near the loop count'),
  compound: voice.on(6, 'compound'),
  l7: voice.at(7),
  shift: voice.on(7, 'shift'),
  bounded: voice.on(7, 'bounded'),
  depth: voice.on(7, 'depth'),
  align: voice.on(7, 'alignment'),
  squared: voice.on(7, 'squared'),
  l8: voice.at(8),
  product: voice.on(8, 'product'),
  stays: voice.on(8, 'stays bounded'),
  never: voice.on(8, 'never measured'),
  worst: voice.on(8, 'worst case'),
  fix: voice.on(8, 'The fix'),
};
const DROP_T = (k: number) => t.eight - 0.05 + k * 0.2;

// ── layout ─────────────────────────────────────────────────────────────────
const BOX0 = { x: 880, y: 300, w: 300, h: 210 };
const BOX1 = { x: 640, y: 290, w: 380, h: 250 };
const STD_X = 300;
const STD_Y = [452, 372, 292, 212];
const STD_HUES = ['#e06c75', '#e5c07b', '#61d68a', '#5fa8ee'];
const FAN_L: Pt = [400, 330];
const FAN_R: Pt = [880, 330];
const FAN4: Pt = [300, 250];
const DIAL = { x: 1000, y: 330, r: 150 };
const KBAR = { x0: 200, x1: 1080, y: 360 };
const kx = (k: number) => lerp(KBAR.x0, KBAR.x1, k / 8);

// the formula: pieces at their own x, then slid together into the box
const F_Y = 300;
const PIECES = [
  { key: 'dF', s: '‖ΔF‖', x: 345, x2: 345 },
  { key: 'le', s: '≲', x: 505, x2: 505 },
  { key: 'M', s: 'M', x: 600, x2: 330 },
  { key: 'd1', s: '·', x: 665, x2: 395 },
  { key: 'k', s: 'κ', x: 725, x2: 455 },
  { key: 'd2', s: '·', x: 785, x2: 515 },
  { key: 'ba', s: '(β/α)²', x: 935, x2: 665 },
];

type Arw = { x: number; y: number; a: number; len: number; o: number };
function arrowEl(key: string, s: Arw, color: string, dash?: string, width = 5) {
  if (s.o <= 0.01) return null;
  const [dx, dy] = dirOf(s.a);
  return <Arrow key={key} x1={s.x} y1={s.y} x2={s.x + dx * s.len} y2={s.y + dy * s.len} color={color} width={width} head={Math.min(18, s.len * 0.28)} opacity={s.o} dash={dash} />;
}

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

  // ── the shared box: three blocks merge into it, it moves to the middle, then empties into the fans ──
  const merge = win(T, 0.2, 1.3, ease.move);
  const toMid = win(T, t.l1 + 0.1, 1.1, ease.move);
  const boxOut = win(T, t.same - 0.2, 0.8, ease.move);
  const bx = lerp(BOX0.x, BOX1.x, toMid);
  const by = lerp(BOX0.y, BOX1.y, toMid) - 40 * boxOut;
  const bw = lerp(BOX0.w, BOX1.w, toMid) * (1 - 0.25 * boxOut);
  const bh = lerp(BOX0.h, BOX1.h, toMid) * (1 - 0.25 * boxOut);
  const boxO = 1 - boxOut;
  const ring = Math.max(win(T, t.shared - 0.1, 0.4) * (1 - win(T, t.l1, 0.5)), win(T, t.box - 0.1, 0.4) * (1 - win(T, t.l2 + 0.3, 0.5)));

  // line 0: the standard stack and its arrows
  const stdO = Math.min(win(T, 0.3, 0.6), 1 - win(T, t.l1, 0.5));
  const stdArr = (i: number) => win(T, t.owns - 0.1 + i * 0.18, 0.5, ease.move);
  const loopArr = (k: number) => win(T, t.every - 0.1 + k * 0.17, 0.5, ease.move) * (1 - win(T, t.l1, 0.4));
  const loopLbl = span(T, t.loop - 0.1, t.l1, 0.5, 0.4);

  // line 1: g1..g8 drop in, Σ counts
  const drops = Array.from({ length: 8 }, (_, k) => win(T, DROP_T(k), 0.45, ease.move));
  const nIn = drops.filter((d) => d >= 1).length;
  const updLbl = span(T, t.sum - 0.1, t.same - 0.2, 0.5, 0.4);
  const toyTag = span(T, t.eight - 0.2, t.l3, 0.5, 0.4);

  // line 2: two fans
  const fanL = win(T, t.same - 0.2, 0.9, ease.move);
  const fanR = win(T, t.random - 0.15, 0.9, ease.move);
  const fanLOut = win(T, t.l3, 0.5);
  const fanRtoChain = (i: number) => win(T, t.cancel - 0.6 + i * 0.2, 0.7, ease.move);
  const qO = span(T, t.random + 0.2, t.l3, 0.4, 0.4);

  // line 3: random chain and its length
  const randRuler = win(T, t.grow - 0.1, 0.8, ease.draw);
  const solo = 1 - win(T, t.l4, 1.0, ease.move);
  const sk = lerp(1, SOLO_K, solo);
  const scx = lerp(RAND_C[0], SOLO_C[0], solo);
  const scy = lerp(RAND_C[1], SOLO_C[1], solo);
  const soloXf = solo > 0 ? `translate(${scx},${scy}) scale(${sk}) translate(${-RAND_C[0]},${-RAND_C[1]})` : undefined;
  const toGroup = (st: Arw): Arw => ({ ...st, x: (st.x - scx) / sk + RAND_C[0], y: (st.y - scy) / sk + RAND_C[1], len: st.len / sk });
  const scrX = (x: number) => scx + (x - RAND_C[0]) * sk;
  const randLbl = win(T, t.sqrt - 0.1, 0.5);
  const unitLbl = span(T, t.cancel, t.l6, 0.5, 0.4);

  // line 4: toy fan and the cosine dial
  const toyFan = win(T, t.toy - 0.1, 0.8, ease.move);
  const dialO = Math.min(win(T, t.cosine - 0.1, 0.5), 1 - win(T, t.head - 0.1, 0.5));
  const needle = win(T, t.cosine + 0.3, 2.0, ease.move) * AVG_COS;
  const cosNum = win(T, t.half - 0.1, 0.4);
  const leanGlow = span(T, t.lean - 0.1, t.head, 0.3, 0.4);
  const toyLbl = span(T, t.toy - 0.1, t.l6, 0.5, 0.4);

  // line 5: toy chain, ruler, ×2.2
  const toyToChain = (i: number) => win(T, t.head - 0.1 + i * 0.18, 0.8, ease.move);
  const toyRuler = win(T, t.barely + 0.4, 0.8, ease.draw);
  const toyNum = win(T, t.barely + 0.9, 0.5);
  const copies = win(T, t.double - 0.15, 1.0, ease.move);
  const ratio = win(T, t.double + 0.4, 0.5);

  // line 6: chains shrink onto the κ bar
  const shrink = win(T, t.l6 + 0.1, 1.2, ease.move);
  const chainLblO = 1 - win(T, t.l6, 0.4);
  const barO = Math.min(win(T, t.l6 + 0.3, 0.6), 1 - win(T, t.l7, 0.5));
  const barDraw = win(T, t.l6 + 0.3, 1.0, ease.draw);
  const kTitle = win(T, t.coeff - 0.1, 0.5);
  const zeroLbl = win(T, t.zero - 0.1, 0.5);
  const nearLbl = win(T, t.near - 0.1, 0.5);
  const chainsO = 1 - win(T, t.l7, 0.5);

  // line 7–8: the bound
  const fO = (key: string) => {
    const at: Record<string, number> = { dF: t.shift - 0.1, le: t.bounded - 0.1, M: t.depth - 0.1, d1: t.align - 0.2, k: t.align - 0.1, d2: t.squared - 0.3, ba: t.squared - 0.1 };
    return win(T, at[key], 0.5);
  };
  const slide = win(T, t.product - 0.2, 1.0, ease.move);
  const lhsO = 1 - win(T, t.product - 0.3, 0.5);
  const lit = (at: number, end: number) => span(T, at - 0.1, end, 0.3, 0.5);
  const gl = {
    dF: lit(t.shift, t.product),
    M: lit(t.depth, t.product),
    k: lit(t.align, t.product),
    ba: lit(t.squared, t.product),
  };
  const boxP = win(T, t.product - 0.1, 0.8, ease.draw);
  const o1 = win(T, t.product + 0.2, 0.5);
  const tick = win(T, t.stays - 0.1, 0.6, ease.pop);
  const o1Gloss = span(T, t.stays - 0.1, t.never - 0.2, 0.5, 0.4);
  const hatch = win(T, t.never - 0.1, 0.6);
  const stamp = win(T, t.worst - 0.1, 0.45, ease.pop);
  const circ = win(T, t.fix - 0.1, 0.9, ease.draw);
  const pieceX = (p: (typeof PIECES)[number]) => lerp(p.x, p.x2, slide);
  const kX = pieceX(PIECES[4]);
  const baX = pieceX(PIECES[6]);

  // ── arrow states ──
  const fanArrow = (o: Pt, a: number, len: number, op: number): Arw => ({ x: o[0], y: o[1], a, len, o: op });
  const toyAt = (i: number): Arw | null => {
    // in the box (line 1) → left fan (line 2) → gone (line 3) → fan at FAN4 (line 4) → chain (line 5) → marker (line 6)
    const a0 = TOY_DEV[i] + LEAN;
    if (T < t.l3 + 0.5) {
      const d = drops[i];
      if (d <= 0) return null;
      const inBox: Arw = { x: bx, y: by + 20, a: a0, len: 78, o: 1 };
      const fromTop: Arw = { x: bx + (i - 3.5) * 44, y: 40, a: a0, len: 78, o: 0 };
      let st: Arw = {
        x: lerp(fromTop.x, inBox.x, d),
        y: lerp(fromTop.y, inBox.y, d),
        a: a0,
        len: 78,
        o: clamp01(d * 4),
      };
      if (fanL > 0) st = { x: lerp(st.x, FAN_L[0], fanL), y: lerp(st.y, FAN_L[1], fanL), a: a0, len: lerp(78, U, fanL), o: 1 };
      return { ...st, o: st.o * (1 - fanLOut) };
    }
    if (T < t.toy - 0.1) return null;
    const f = toyFan;
    let st = fanArrow(FAN4, a0, U * (0.4 + 0.6 * f), f);
    const c = toyToChain(i);
    if (c > 0) {
      const p = TOY_CHAIN[i];
      st = { x: lerp(st.x, p[0], c), y: lerp(st.y, p[1], c), a: lerp(a0, TOY_DEV[i], c), len: U, o: 1 };
    }
    return st;
  };
  const randAt = (i: number): Arw | null => {
    if (fanR <= 0) return null;
    const a = RAND_ANG[i];
    // splits off the bunched fan and scatters
    let st: Arw = { x: lerp(FAN_L[0], FAN_R[0], fanR), y: FAN_L[1], a: lerp(TOY_DEV[i] + LEAN, a, fanR), len: U, o: clamp01(fanR * 3) };
    const c = fanRtoChain(i);
    if (c > 0) {
      const p = RAND_CHAIN[i];
      const g = toGroup(st);
      st = { x: lerp(g.x, p[0], c), y: lerp(g.y, p[1], c), a, len: lerp(g.len, U, c), o: 1 };
    } else st = toGroup(st);
    return st;
  };

  // chains shrink onto the κ bar in line 6: a transform about each chain's start
  const toyMk = { x: kx(6.2), y: KBAR.y - 118 };
  const randMk = { x: kx(1), y: KBAR.y - 92 };
  const chainXf = (start: Pt, len: number, mk: { x: number; y: number }) => {
    const k = lerp(1, 0.34, shrink);
    const cx = start[0] + (len * U) / 2;
    const tx = lerp(0, mk.x - cx * k, shrink);
    const ty = lerp(0, mk.y - start[1] * k, shrink);
    return shrink > 0 ? `translate(${tx},${ty}) scale(${k})` : undefined;
  };

  const toyStates = Array.from({ length: 8 }, (_, i) => toyAt(i));
  const randStates = Array.from({ length: 8 }, (_, i) => randAt(i));
  const showChains = T < t.l7 + 0.6;

  return (
    <g>
      <CastDefs id={UID} />
      <defs>
        <pattern id={`${UID}-hatch`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="10" fill={RED} opacity={0.12} />
          <line x1="0" y1="0" x2="0" y2="10" stroke={RED} strokeWidth="3" opacity={0.6} />
        </pattern>
        <linearGradient id={`${UID}-kbar`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={GREY} />
          <stop offset="1" stopColor={GOOD} />
        </linearGradient>
      </defs>
      <Backdrop id={UID} T={T} />

      {/* line 0: three blocks fold into the shared box */}
      {merge < 1 &&
        [2, 1].map((b) => (
          <Slab key={b} id={UID} x={BOX0.x} y={lerp(BOX0.y - (b === 2 ? 150 : 75) + 30, BOX0.y, merge)} w={lerp(260, BOX0.w, merge)} h={lerp(66, BOX0.h * 0.5, merge)} color={BLOCKS[b]} opacity={1 - merge} />
        ))}
      {boxO > 0 && (
        <g opacity={boxO}>
          {ring > 0 && <Glow x={bx} y={by} r={bw * 0.85} color={SIGNAL} opacity={ring} />}
          <Slab id={UID} x={bx} y={by} w={bw} h={lerp(66, bh, merge)} color={mix(BLOCKS[0], '#1e293b', merge * 0.55)} r={22} />
          <rect x={bx - bw / 2} y={by - lerp(66, bh, merge) / 2} width={bw} height={lerp(66, bh, merge)} rx={22} fill="none" stroke={SIGNAL} strokeWidth={6} opacity={merge} />
          {ring > 0 && <rect x={bx - bw / 2 - 12} y={by - bh / 2 - 12} width={bw + 24} height={bh + 24} rx={30} fill="none" stroke={SIGNAL_RING} strokeWidth={3} opacity={ring} />}
          <Txt x={bx} y={by - bh / 2 + 34} size={34} weight={700} opacity={merge}>shared W</Txt>
          <Txt x={bx} y={by + bh / 2 - 30} size={26} color={SOFT} opacity={win(T, DROP_T(0) + 0.4, 0.3) * (1 - win(T, t.l2 + 0.5, 0.4))}>
            {`Σ of ${nIn} visit${nIn === 1 ? '' : 's'}`}
          </Txt>
        </g>
      )}
      <Txt x={BOX0.x} y={BOX0.y - BOX0.h / 2 - 36} size={30} color={SOFT} opacity={loopLbl}>loop: many arrows, one box</Txt>

      {/* line 0: the standard stack, one arrow per layer */}
      {stdO > 0 && (
        <g opacity={stdO}>
          <Txt x={STD_X} y={150} size={30} color={SOFT}>standard: one each</Txt>
          {STD_Y.map((y, i) => (
            <g key={i}>
              <Slab id={UID} x={STD_X} y={y} w={200} h={52} color={STD_HUES[i]} />
              {arrowEl(`sa${i}`, { x: STD_X - 200, y: y - 4, a: 0, len: 92 * stdArr(i), o: stdArr(i) }, GOOD)}
            </g>
          ))}
        </g>
      )}
      {Array.from({ length: 8 }, (_, k) => {
        const u = loopArr(k);
        if (u <= 0) return null;
        const ang = Math.PI * (0.78 + (k / 7) * 0.44); // a fan from the left
        const R0 = 300;
        const tipR = 160;
        const ox = BOX0.x + Math.cos(ang) * R0;
        const oy = BOX0.y - Math.sin(ang) * R0 * 0.75;
        const tx = BOX0.x + Math.cos(ang) * tipR;
        const ty = BOX0.y - Math.sin(ang) * tipR * 0.75;
        return <Arrow key={`la${k}`} x1={ox} y1={oy} x2={lerp(ox, tx, u)} y2={lerp(oy, ty, u)} color={GOOD} width={4} head={14} opacity={clamp01(u * 3)} />;
      })}

      {/* line 1 */}
      <Txt x={640} y={498} size={34} font={math} opacity={updLbl}>
        update = g₁+g₂+ … +g₈
      </Txt>
      <Txt x={640} y={64} size={24} color={SOFT} opacity={toyTag}>
        toy loop: 1 block, 8 visits
      </Txt>
      {drops.map((d, k) =>
        d > 0 && d < 1 ? (
          <Txt key={`gl${k}`} x={lerp(bx + (k - 3.5) * 44, bx, d) + 26} y={lerp(40, by, d) - 16} size={26} font={math} color={GOOD} opacity={1 - d}>
            {`g${'₁₂₃₄₅₆₇₈'[k]}`}
          </Txt>
        ) : null,
      )}

      {/* line 2 */}
      <Txt x={FAN_L[0]} y={FAN_L[1] + 90} size={32} opacity={span(T, t.same - 0.1, t.l3, 0.4, 0.4)}>same way?</Txt>
      <Txt x={FAN_R[0]} y={FAN_R[1] + 90} size={32} opacity={span(T, t.random - 0.1, t.cancel - 0.6, 0.4, 0.4)}>or random?</Txt>
      <Txt x={640} y={330} size={96} weight={700} color={WARM} opacity={qO}>?</Txt>

      {/* lines 3–6: the chains */}
      {showChains && (
        <g opacity={chainsO}>
          <g transform={chainXf(RAND_START, RAND_LEN, randMk)}>
          <g transform={soloXf}>
            {randRuler > 0 && (
              <g>
                <line x1={RAND_START[0]} y1={RAND_START[1]} x2={lerp(RAND_START[0], RAND_END, randRuler)} y2={RAND_START[1]} stroke={WARM} strokeWidth={4} strokeLinecap="round" opacity={0.9} />
                <line x1={RAND_START[0]} y1={RAND_START[1] - 14} x2={RAND_START[0]} y2={RAND_START[1] + 14} stroke={WARM} strokeWidth={4} />
                <line x1={RAND_END} y1={RAND_START[1] - 14} x2={RAND_END} y2={RAND_START[1] + 14} stroke={WARM} strokeWidth={4} opacity={randRuler >= 1 ? 1 : 0} />
              </g>
            )}
            {randStates.map((st, i) => (st ? arrowEl(`r${i}`, st, GREY, '9 7', 4.5) : null))}
          </g>
          </g>
          <g transform={chainXf(TOY_START, TOY_LEN, toyMk)}>
            {toyRuler > 0 && (
              <g>
                <line x1={TOY_START[0]} y1={TOY_START[1]} x2={lerp(TOY_START[0], TOY_END, toyRuler)} y2={TOY_START[1]} stroke={WARM} strokeWidth={4} strokeLinecap="round" opacity={0.9} />
                <line x1={TOY_START[0]} y1={TOY_START[1] - 14} x2={TOY_START[0]} y2={TOY_START[1] + 14} stroke={WARM} strokeWidth={4} />
                <line x1={TOY_END} y1={TOY_START[1] - 14} x2={TOY_END} y2={TOY_START[1] + 14} stroke={WARM} strokeWidth={4} opacity={toyRuler >= 1 ? 1 : 0} />
              </g>
            )}
            {leanGlow > 0 && <Glow x={FAN4[0] + 60} y={FAN4[1] - 50} r={150} color={GOOD} opacity={leanGlow * 0.8} />}
            {toyStates.map((st, i) => (st ? arrowEl(`t${i}`, st, GOOD) : null))}
          </g>
          {/* the random length, copied twice under the toy length */}
          {copies > 0 && chainLblO > 0 &&
            [0, 1].map((k) => {
              const x0 = lerp(RAND_START[0], RAND_START[0] + k * RAND_LEN * U, copies);
              const y0 = lerp(RAND_START[1], TOY_START[1] + 26, copies);
              return (
                <g key={`cp${k}`} opacity={chainLblO}>
                  <line x1={x0 + 3} y1={y0} x2={x0 + RAND_LEN * U - 3} y2={y0} stroke={GREY} strokeWidth={5} strokeLinecap="round" strokeDasharray="10 6" />
                  <line x1={x0 + RAND_LEN * U} y1={y0 - 9} x2={x0 + RAND_LEN * U} y2={y0 + 9} stroke={GREY} strokeWidth={3} />
                </g>
              );
            })}
        </g>
      )}
      <Txt x={scrX(RAND_END) + 26} y={scy} size={32} anchor="start" color={TEXT} opacity={randLbl * chainLblO}>
        √8 ≈ <tspan fill={WARM} fontWeight={700}>2.8</tspan>
      </Txt>
      <Txt x={scrX(RAND_START[0]) - 22} y={scy} size={30} anchor="end" color={GREY} opacity={Math.min(randLbl, chainLblO)}>random</Txt>
      <Txt x={TOY_START[0] - 22} y={TOY_START[1]} size={30} anchor="end" color={GOOD} opacity={Math.min(toyNum, chainLblO)}>toy</Txt>
      <Txt x={TOY_END + 26} y={TOY_START[1]} size={32} anchor="start" opacity={toyNum * chainLblO}>
        ≈ <tspan fill={WARM} fontWeight={700}>6.1</tspan>
      </Txt>
      <Txt x={TOY_END + 26} y={TOY_START[1] + 44} size={24} anchor="start" color={SOFT} font={math} opacity={toyNum * chainLblO}>
        √(8+56×0.53)
      </Txt>
      <Txt x={1050} y={150} size={40} weight={700} color={WARM} opacity={ratio * chainLblO}>6.1 ÷ 2.8 ≈ 2.2</Txt>
      <Txt x={60} y={60} size={22} anchor="start" color={SOFT} opacity={unitLbl}>
        1 arrow = 1 visit, all equal
      </Txt>
      <Txt x={FAN4[0] - 20} y={110} size={28} color={GOOD} opacity={toyLbl * (1 - win(T, t.head + 0.6, 0.4))}>
        toy loop, computed
      </Txt>

      {/* line 4: the cosine dial */}
      {dialO > 0 && (
        <g opacity={dialO}>
          <path d={`M${DIAL.x - DIAL.r},${DIAL.y} A${DIAL.r},${DIAL.r} 0 0 1 ${DIAL.x + DIAL.r},${DIAL.y}`} fill="none" stroke="#2a3550" strokeWidth={22} strokeLinecap="round" />
          <path d={`M${DIAL.x - DIAL.r},${DIAL.y} A${DIAL.r},${DIAL.r} 0 0 1 ${DIAL.x + DIAL.r * Math.cos(Math.PI * (1 - needle))},${DIAL.y - DIAL.r * Math.sin(Math.PI * (1 - needle))}`} fill="none" stroke={GOOD} strokeWidth={22} strokeLinecap="round" opacity={needle > 0.005 ? 1 : 0} />
          {[0, 0.5, 1].map((v) => (
            <line key={v} x1={DIAL.x + (DIAL.r - 22) * Math.cos(Math.PI * (1 - v))} y1={DIAL.y - (DIAL.r - 22) * Math.sin(Math.PI * (1 - v))} x2={DIAL.x + (DIAL.r - 34) * Math.cos(Math.PI * (1 - v))} y2={DIAL.y - (DIAL.r - 34) * Math.sin(Math.PI * (1 - v))} stroke={SOFT} strokeWidth={3} />
          ))}
          <line x1={DIAL.x} y1={DIAL.y} x2={DIAL.x + (DIAL.r - 10) * Math.cos(Math.PI * (1 - needle))} y2={DIAL.y - (DIAL.r - 10) * Math.sin(Math.PI * (1 - needle))} stroke="#fff7ed" strokeWidth={5} strokeLinecap="round" />
          <circle cx={DIAL.x} cy={DIAL.y} r={10} fill="#fff7ed" />
          <Txt x={DIAL.x - DIAL.r} y={DIAL.y + 38} size={26} color={SOFT}>0</Txt>
          <Txt x={DIAL.x + DIAL.r} y={DIAL.y + 38} size={26} color={SOFT}>1</Txt>
          <Txt x={DIAL.x - DIAL.r - 10} y={DIAL.y + 72} size={22} color={SOFT}>right angle</Txt>
          <Txt x={DIAL.x + DIAL.r + 10} y={DIAL.y + 72} size={22} color={SOFT}>parallel</Txt>
          <Txt x={DIAL.x} y={DIAL.y - DIAL.r - 44} size={30}>average cosine</Txt>
          <Txt x={DIAL.x} y={DIAL.y + 64} size={72} weight={700} color={WARM} opacity={cosNum}>0.53</Txt>
        </g>
      )}
      {/* line 6: the κ bar */}
      {barO > 0 && (
        <g opacity={barO}>
          <rect x={KBAR.x0} y={KBAR.y - 9} width={(KBAR.x1 - KBAR.x0) * barDraw} height={18} rx={9} fill={`url(#${UID}-kbar)`} />
          {Array.from({ length: 9 }, (_, k) => (
            <line key={k} x1={kx(k)} y1={KBAR.y + 14} x2={kx(k)} y2={KBAR.y + (k === 0 || k === 8 ? 30 : 22)} stroke={SOFT} strokeWidth={2.5} opacity={clamp01(barDraw * 9 - k)} />
          ))}
          <Txt x={kx(0)} y={KBAR.y + 56} size={32} weight={700}>0</Txt>
          <Txt x={kx(8)} y={KBAR.y + 56} size={32} weight={700}>R = 8</Txt>
          <Txt x={kx(0) + 10} y={KBAR.y + 100} size={28} color={GREY} anchor="start" opacity={zeroLbl}>perfect cancellation</Txt>
          <Txt x={kx(8)} y={KBAR.y + 100} size={28} color={GOOD} anchor="end" opacity={nearLbl}>visits compound</Txt>
          <Txt x={640} y={150} size={40} weight={700} opacity={kTitle}>
            visit-alignment coefficient <tspan fill={WARM} fontFamily={math}>κ</tspan>
          </Txt>
          {[
            { x: randMk.x, c: GREY, n: 'random', y: KBAR.y - 40 },
            { x: toyMk.x, c: GOOD, n: 'toy', y: KBAR.y - 40 },
          ].map((m) => (
            <g key={m.n} opacity={win(T, t.l6 + 1.2, 0.5)}>
              <path d={`M${m.x},${KBAR.y - 12} l-9,-14 l18,0 Z`} fill={m.c} />
              <Txt x={m.x + 16} y={m.y - 10} size={24} color={m.c} anchor="start">{m.n}</Txt>
            </g>
          ))}
        </g>
      )}

      {/* lines 7–8: the bound */}
      {T > t.l7 &&
        PIECES.map((p) => {
          const o = fO(p.key) * (p.key === 'dF' || p.key === 'le' ? lhsO : 1);
          if (o <= 0) return null;
          const g = (gl as Record<string, number>)[p.key] ?? 0;
          const x = pieceX(p);
          const col = p.key === 'k' ? WARM : p.key === 'ba' ? (circ > 0 ? RULE : TEXT) : TEXT;
          return (
            <g key={p.key}>
              {g > 0 && <Glow x={x} y={F_Y} r={90} color={p.key === 'k' ? WARM : '#cbd5e1'} opacity={g * (0.7 + 0.3 * Math.sin(T * 3))} />}
              <Txt x={x} y={F_Y} size={p.key === 'd1' || p.key === 'd2' ? 70 : 84} font={math} weight={500} color={col} opacity={o}>
                {p.s}
              </Txt>
            </g>
          );
        })}
      {T > t.l7 && (
        <g>
          <Txt x={PIECES[0].x} y={F_Y + 84} size={24} color={SOFT} opacity={fO('dF') * lhsO}>how far the</Txt>
          <Txt x={PIECES[0].x} y={F_Y + 114} size={24} color={SOFT} opacity={fO('dF') * lhsO}>output moves</Txt>
          <Txt x={pieceX(PIECES[2])} y={F_Y + 84} size={26} color={SOFT} opacity={fO('M') * (1 - slide)}>depth</Txt>
          <Txt x={kX} y={F_Y + 84} size={26} color={WARM} opacity={fO('k') * (1 - slide)}>alignment</Txt>
          <Txt x={baX} y={F_Y + 84} size={26} color={SOFT} opacity={fO('ba') * (1 - slide)}>update ÷ residual</Txt>
          {/* the box round the product, = O(1), the tick */}
          {boxP > 0 && (
            <rect x={PIECES[2].x2 - 60} y={F_Y - 70} width={(PIECES[6].x2 + 130 - (PIECES[2].x2 - 60)) * boxP} height={140} rx={22} fill="none" stroke={SOFT} strokeWidth={3} />
          )}
          {hatch > 0 && <rect x={kX - 34} y={F_Y - 48} width={68} height={96} rx={10} fill={`url(#${UID}-hatch)`} opacity={hatch} />}
          <Txt x={PIECES[6].x2 + 255} y={F_Y} size={72} font={math} opacity={o1 * slide}>
            = O(1)
          </Txt>
          <Check x={PIECES[6].x2 + 455} y={F_Y} r={34} p={tick} />
          <Txt x={PIECES[6].x2 + 300} y={F_Y + 100} size={24} color={SOFT} opacity={o1Gloss}>doesn't grow with the loop count</Txt>
          <Txt x={kX} y={F_Y + 112} size={28} color={RED} opacity={hatch}>never measured in a real model</Txt>
          {hatch > 0 && <line x1={kX} y1={F_Y + 54} x2={kX} y2={F_Y + 90} stroke={RED} strokeWidth={3} opacity={hatch} />}
          {stamp > 0 && (
            <g transform={`translate(${kX + 30},${F_Y + 190}) rotate(-7) scale(${lerp(1.6, 1, stamp)})`} opacity={clamp01(stamp * 1.4)}>
              <rect x={-120} y={-34} width={240} height={68} rx={10} fill="none" stroke={RED} strokeWidth={4} strokeDasharray="12 7" />
              <Txt x={0} y={2} size={40} weight={800} color={RED} spacing={3}>WORST CASE</Txt>
            </g>
          )}
          {circ > 0 && (
            <g>
              <ellipse cx={baX} cy={F_Y} rx={128} ry={72} fill="none" stroke={RULE} strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - circ} />
              <Txt x={baX} y={F_Y - 112} size={34} weight={700} color={RULE} opacity={smooth(circ * 1.5)}>the fix lives here</Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
