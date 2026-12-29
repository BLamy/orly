// Sealed and Wrapped, chapter 2: one big elliptic curve, y² = x³ + 7. Alice and Bob walk it by their secret numbers
// and land on the same point; its x coordinate falls through HKDF-extract and comes out as one conversation key,
// computed on both machines bit for bit (real HKDF on a made-up point).
import { Player, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  ALICE,
  BOB,
  CONV_KEY,
  CastDefs,
  Cross,
  DIM,
  Halo,
  INK,
  KeyBlock,
  Label,
  Lens,
  MATH,
  Person,
  RED,
  UI,
  VIOLET,
  bitsOf,
  clamp,
  flicker,
  lerp,
  mix,
  mulberryOrder,
  smooth,
  span,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-sealed-and-wrapped-2';

// ───────────── the curve y² = x³ + 7 (a smooth sketch of it over the reals) ─────────────
const X0 = -Math.cbrt(7);
const X_MAX = 2.6;
const CX = (x: number) => 300 + (x - X0) * 165;
const CY = (y: number) => 300 - y * 40;
const fy = (x: number) => Math.sqrt(Math.max(0, x * x * x + 7));
type Pt = { x: number; y: number };
const P = (x: number, sign: 1 | -1): Pt => ({ x: CX(x), y: CY(sign * fy(x)) });

const CURVE_PTS: Pt[] = (() => {
  const n = 140;
  const lower: Pt[] = [];
  const upper: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const x = X0 + (X_MAX - X0) * s * s;
    lower.push(P(x, -1));
    upper.push(P(x, 1));
  }
  return [...lower.reverse(), ...upper.slice(1)];
})();
const CURVE_D = 'M' + CURVE_PTS.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L');
/** beads spaced evenly along the curve, with their share of its length */
const BEADS: { x: number; y: number; f: number }[] = (() => {
  const lens = [0];
  for (let i = 1; i < CURVE_PTS.length; i++) lens.push(lens[i - 1] + Math.hypot(CURVE_PTS[i].x - CURVE_PTS[i - 1].x, CURVE_PTS[i].y - CURVE_PTS[i - 1].y));
  const total = lens[lens.length - 1];
  const out: { x: number; y: number; f: number }[] = [];
  let j = 0;
  for (let d = 0; d <= total; d += 19) {
    while (j < lens.length - 2 && lens[j + 1] < d) j++;
    const u = (d - lens[j]) / (lens[j + 1] - lens[j] || 1);
    out.push({ x: lerp(CURVE_PTS[j].x, CURVE_PTS[j + 1].x, u), y: lerp(CURVE_PTS[j].y, CURVE_PTS[j + 1].y, u), f: d / total });
  }
  return out;
})();

const G = P(-1.0, 1);
const A = P(-1.7, -1);
const B = P(2.0, -1);
const S = P(0.6, 1);
const ALICE_ROUTE = [B, P(0.2, 1), P(1.5, -1), S];
const BOB_ROUTE = [A, P(-0.6, 1), P(2.3, 1), S];

/** the control point of a hop's arc */
const ctrl = (a: Pt, b: Pt, side: 1 | -1) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const lift = Math.min(90, len * 0.35);
  return { x: (a.x + b.x) / 2 + (side * dy * lift) / len, y: (a.y + b.y) / 2 - (side * dx * lift) / len };
};
const bez = (a: Pt, c: Pt, b: Pt, u: number): Pt => ({
  x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x,
  y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y,
});
function walk(route: Pt[], side: 1 | -1, p: number) {
  const pts: Pt[] = [route[0]];
  let at = route[0];
  for (let i = 0; i < route.length - 1; i++) {
    const u = clamp(p - i);
    if (u <= 0) break;
    const c = ctrl(route[i], route[i + 1], side);
    const steps = 18;
    for (let k = 1; k <= steps; k++) {
      const q = bez(route[i], c, route[i + 1], (k / steps) * u);
      pts.push(q);
    }
    at = bez(route[i], c, route[i + 1], u);
  }
  return { d: 'M' + pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' L'), at };
}

// the curve shrinks into the top of the stage from line 3
const C0 = { x: 672, y: 300 };
const C1 = { x: 640, y: 140 };
const K1 = 0.45;
const place = (p: Pt, u: number): Pt => {
  const k = lerp(1, K1, u);
  const cx = lerp(C0.x, C1.x, u);
  const cy = lerp(C0.y, C1.y, u);
  return { x: (p.x - C0.x) * k + cx, y: (p.y - C0.y) * k + cy };
};

// ───────────── the conversation key, bit by bit (real HKDF of a made-up point) ─────────────
const BITS = bitsOf(CONV_KEY);
const ORDER = mulberryOrder(256, 7);
const CELL = 11;
const GAP = 2;
const GRID = 16 * (CELL + GAP) - GAP;
const PANEL_W = 300;
const PANEL_Y = 236;
const PANEL_H = 278;
const PANEL_L = 80;
const PANEL_R = 1200 - PANEL_W;
const GRID_Y = PANEL_Y + 58;
const FUNNEL = { x: 640, top: 300, mid: 382, w: 300, spout: 70 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  const curve = tl.channel('curve', 0);
  const eq = tl.channel('eq', 0);
  const secp = tl.channel('secp', 0);
  const alicePos = tl.channel('alicePos', { x: 110, y: 300 });
  const bobPos = tl.channel('bobPos', { x: 1170, y: 300 });
  const aliceO = tl.channel('aliceO', 0);
  const bobO = tl.channel('bobO', 0);
  const tethers = tl.channel('tethers', 0);
  const secret = tl.channel('secret', 0);
  const never = tl.channel('never', 0);
  const takeB = tl.channel('takeB', 0);
  const takeA = tl.channel('takeA', 0);
  const aWalk = tl.channel('aWalk', 0);
  const bWalk = tl.channel('bWalk', 0);
  const routes = tl.channel('routes', 0);
  const sketch = tl.channel('sketch', 0);
  const pLine = tl.channel('pLine', 0);
  const land = tl.channel('land', 0);
  const f1 = tl.channel('f1', 0);
  const f2 = tl.channel('f2', 0);
  const dh = tl.channel('dh', 0);
  const lens1 = tl.channel('lens1', 0);
  const lens2 = tl.channel('lens2', 0);
  const shrink = tl.channel('shrink', 0);
  const walkO = tl.channel('walkO', 1);
  const xBar = tl.channel('xBar', 0);
  const fall = tl.channel('fall', 0);
  const funnel = tl.channel('funnel', 0);
  const salt = tl.channel('salt', 0);
  const old = tl.channel('old', 0);
  const keyOut = tl.channel('keyOut', 0);
  const panelA = tl.channel('panelA', 0);
  const panelB = tl.channel('panelB', 0);
  const settleA = tl.channel('settleA', 0);
  const settleB = tl.channel('settleB', 0);
  const madeUp = tl.channel('madeUp', 0);
  const keyAway = tl.channel('keyAway', 0);
  const diff = tl.channel('diff', 0);
  const scan = tl.channel('scan', 0);
  const zero = tl.channel('zero', 0);
  const merge = tl.channel('merge', 0);
  const conv = tl.channel('conv', 0);
  const both = tl.channel('both', 0);
  const final = tl.channel('final', 0);
  const w1 = tl.channel('w1', 0);
  const w2 = tl.channel('w2', 0);
  const w3 = tl.channel('w3', 0);
  const factory = tl.channel('factory', 0);

  // line 0: one secret, never sent, on the curve
  tl.tween(curve, 1, { at: 0.05, dur: 2.2, ease: ease.draw });
  tl.tween(eq, 1, { at: 0.9, dur: 0.6, ease: ease.enter });
  tl.tween(aliceO, 1, { at: voice.on(0, 'Alice') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(bobO, 1, { at: voice.on(0, 'Bob') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(tethers, 1, { at: voice.on(0, 'Bob') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(secret, 1, { at: voice.on(0, 'one secret') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(never, 1, { at: voice.on(0, 'without') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(secp, 1, { at: voice.on(0, 'same curve') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(secret, 0, { at: voice.end(0) + 0.6, dur: 0.5, ease: ease.move });

  // line 1: two walks
  tl.tween(takeB, 1, { at: voice.on(1, 'Bob’s public point') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(aWalk, 2, { at: voice.on(1, 'walks it by her'), dur: 1.9, ease: ease.linear });
  tl.tween(takeA, 1, { at: voice.on(1, 'Alice’s public point') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bWalk, 2, { at: voice.on(1, 'walks it by his'), dur: 1.4, ease: ease.linear });
  tl.tween(routes, 1, { at: voice.on(1, 'Different routes') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sketch, 1, { at: voice.on(1, 'smooth') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pLine, 1, { at: voice.on(1, 'prime field') - 0.1, dur: 0.5, ease: ease.enter });

  // line 2: they land on one point
  const l2 = voice.on(2, 'land');
  tl.tween(tethers, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(sketch, 0, { at: voice.at(2) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(pLine, 0, { at: voice.at(2) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(aWalk, 3, { at: l2 - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(bWalk, 3, { at: l2 - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(land, 1, { at: l2 + 0.6, dur: 0.6, ease: ease.pop });
  tl.tween(f1, 1, { at: voice.on(2, 'a times b') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(f2, 1, { at: voice.on(2, 'b times a') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(dh, 1, { at: voice.on(2, 'Diffie') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lens1, 1, { at: voice.on(2, 'Today') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(lens2, 1, { at: voice.on(2, 'powerful') - 0.1, dur: 1.1, ease: ease.move });

  // line 3: the x coordinate through HKDF-extract
  const l3 = voice.at(3);
  for (const c of [f1, f2, dh, lens1, lens2, routes, takeA, takeB]) tl.tween(c, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(walkO, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(shrink, 1, { at: l3 + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(alicePos, { x: 380, y: 140 }, { at: l3 + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(bobPos, { x: 900, y: 140 }, { at: l3 + 0.1, dur: 1.4, ease: ease.move });
  tl.tween(xBar, 1, { at: voice.on(3, 'x coordinate') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(funnel, 1, { at: voice.on(3, 'HKDF') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(fall, 1, { at: voice.on(3, 'extract') - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(salt, 1, { at: voice.on(3, 'salted') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(old, 1, { at: voice.on(3, 'The old') - 0.1, dur: 0.6, ease: ease.enter });

  // line 4: out comes the conversation key, on both machines
  const l4 = voice.at(4);
  tl.tween(keyOut, 1, { at: l4, dur: 0.9, ease: ease.move });
  tl.tween(old, 0, { at: l4 + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(salt, 0, { at: l4 + 0.9, dur: 0.5, ease: ease.move });
  tl.tween(funnel, 0, { at: l4 + 0.9, dur: 0.6, ease: ease.move });
  tl.tween(panelA, 1, { at: voice.on(4, 'Alice derives') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(alicePos, { x: PANEL_L + 30, y: PANEL_Y + 30 }, { at: voice.on(4, 'Alice derives') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(settleA, 1, { at: voice.on(4, 'derives'), dur: 2.6, ease: ease.linear });
  tl.tween(panelB, 1, { at: voice.on(4, 'Bob on') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bobPos, { x: PANEL_R + 30, y: PANEL_Y + 30 }, { at: voice.on(4, 'Bob on') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(settleB, 1, { at: voice.on(4, 'Bob on') + 0.2, dur: 2.6, ease: ease.linear });
  tl.tween(madeUp, 1, { at: voice.on(4, 'made-up') - 0.1, dur: 0.5, ease: ease.enter });

  // line 5: not a single bit differs; one key per pair
  tl.tween(keyAway, 1, { at: voice.on(5, 'not a single') - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(madeUp, 0, { at: voice.on(5, 'not a single') - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(diff, 1, { at: voice.on(5, 'not a single') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(scan, 1, { at: voice.on(5, 'not a single'), dur: 1.0, ease: ease.linear });
  tl.tween(zero, 1, { at: voice.on(5, 'differs') - 0.1, dur: 0.5, ease: ease.pop });
  const one = voice.on(5, 'One symmetric');
  tl.tween(merge, 1, { at: one - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(alicePos, { x: 330, y: 400 }, { at: one - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(bobPos, { x: 950, y: 400 }, { at: one - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(conv, 1, { at: voice.on(5, 'pair of people') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(both, 1, { at: voice.on(5, 'every direction') - 0.1, dur: 0.6, ease: ease.enter });

  // line 6: derived, never sent, identical; next, a key factory
  const l6 = voice.at(6);
  tl.tween(final, 1, { at: l6, dur: 1.1, ease: ease.move });
  tl.tween(conv, 0, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(alicePos, { x: 200, y: 380 }, { at: l6, dur: 1.1, ease: ease.move });
  tl.tween(bobPos, { x: 800, y: 380 }, { at: l6, dur: 1.1, ease: ease.move });
  tl.tween(w1, 1, { at: voice.on(6, 'derived') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(w2, 1, { at: voice.on(6, 'never sent') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(w3, 1, { at: voice.on(6, 'identical') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(factory, 1, { at: voice.on(6, 'key factory') - 0.1, dur: 0.9, ease: ease.enter });

  return {
    tl, life, curve, eq, secp, alicePos, bobPos, aliceO, bobO, tethers, secret, never, takeB, takeA, aWalk, bWalk,
    routes, sketch, pLine, land, f1, f2, dh, lens1, lens2, shrink, walkO, xBar, fall, funnel, salt, old, keyOut,
    panelA, panelB, settleA, settleB, madeUp, keyAway, diff, scan, zero, merge, conv, both, final, w1, w2, w3, factory,
  };
}
const scene = buildScene();

function BitGrid({ x, y, settle, tick, o, sweep = -1 }: { x: number; y: number; settle: number; tick: number; o: number; sweep?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      {BITS.map((bit, i) => {
        const r = Math.floor(i / 16);
        const c = i % 16;
        const settled = settle >= 1 || settle * 1.15 > ORDER[i] / 256 + 0.15 * (1 - settle);
        const v = settled ? bit : flicker(i, tick);
        const lit = sweep >= 0 && Math.floor(sweep * 16) === r;
        return (
          <rect
            key={i}
            x={x + c * (CELL + GAP)}
            y={y + r * (CELL + GAP)}
            width={CELL}
            height={CELL}
            rx={2}
            fill={v ? (settled ? VIOLET : '#6b5aa8') : '#1c2030'}
            stroke={lit ? INK : 'none'}
            strokeWidth={lit ? 1.2 : 0}
          />
        );
      })}
    </g>
  );
}

function Panel({ x, o, name, color, settle, tick, sweep }: { x: number; o: number; name: string; color: string; settle: number; tick: number; sweep: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(0,${(1 - o) * 20})`}>
      <rect x={x} y={PANEL_Y} width={PANEL_W} height={PANEL_H} rx={18} fill="#141a26" stroke={color} strokeOpacity={0.55} strokeWidth={2} />
      <rect x={x} y={PANEL_Y} width={PANEL_W} height={PANEL_H} rx={18} fill={`url(#${ID}-rim)`} opacity={0.25} />
      <text x={x + 54} y={PANEL_Y + 39} fill={color} fontSize={26} fontWeight={650} fontFamily={UI}>
        {name}
      </text>
      <BitGrid x={x + (PANEL_W - GRID) / 2} y={GRID_Y} settle={settle} tick={tick} o={1} sweep={sweep} />
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life) * voice.duration;
  const tick = Math.floor(t * 9);
  const curve = s.get(scene.curve);
  const eq = s.get(scene.eq);
  const secp = s.get(scene.secp);
  const alicePos = s.get(scene.alicePos);
  const bobPos = s.get(scene.bobPos);
  const aliceO = s.get(scene.aliceO);
  const bobO = s.get(scene.bobO);
  const tethers = s.get(scene.tethers);
  const secret = s.get(scene.secret);
  const never = s.get(scene.never);
  const takeB = s.get(scene.takeB);
  const takeA = s.get(scene.takeA);
  const aWalk = s.get(scene.aWalk);
  const bWalk = s.get(scene.bWalk);
  const routes = s.get(scene.routes);
  const sketch = s.get(scene.sketch);
  const pLine = s.get(scene.pLine);
  const land = s.get(scene.land);
  const f1 = s.get(scene.f1);
  const f2 = s.get(scene.f2);
  const dh = s.get(scene.dh);
  const lens1 = s.get(scene.lens1);
  const lens2 = s.get(scene.lens2);
  const shrink = smooth(s.get(scene.shrink));
  const walkO = s.get(scene.walkO);
  const xBar = s.get(scene.xBar);
  const fall = s.get(scene.fall);
  const funnel = s.get(scene.funnel);
  const salt = s.get(scene.salt);
  const old = s.get(scene.old);
  const keyOut = s.get(scene.keyOut);
  const panelA = s.get(scene.panelA);
  const panelB = s.get(scene.panelB);
  const settleA = s.get(scene.settleA);
  const settleB = s.get(scene.settleB);
  const madeUp = s.get(scene.madeUp);
  const keyAway = s.get(scene.keyAway);
  const diff = s.get(scene.diff);
  const scan = s.get(scene.scan);
  const zero = s.get(scene.zero);
  const merge = smooth(s.get(scene.merge));
  const conv = s.get(scene.conv);
  const both = s.get(scene.both);
  const final = smooth(s.get(scene.final));
  const w1 = s.get(scene.w1);
  const w2 = s.get(scene.w2);
  const w3 = s.get(scene.w3);
  const factory = s.get(scene.factory);

  const k = lerp(1, K1, shrink);
  const cx = lerp(C0.x, C1.x, shrink);
  const cy = lerp(C0.y, C1.y, shrink);
  const curveTf = `translate(${cx},${cy}) scale(${k}) translate(${-C0.x},${-C0.y})`;
  const Sp = place(S, shrink);
  const breathe = 0.5 + 0.5 * Math.sin(t * 1.3);

  const aw = walk(ALICE_ROUTE, 1, aWalk);
  const bw = walk(BOB_ROUTE, -1, bWalk);

  // the key: out of the funnel, then centre, then between Alice and Bob
  const keyX = lerp(640, 500, final);
  const keyY = lerp(lerp(FUNNEL.mid + 10, 440, smooth(keyOut)), 400, merge) + (final ? lerp(0, -20, final) : 0);
  const keyO = keyOut * (1 - keyAway) + merge;
  const keyScale = keyOut > 0 && merge <= 0 ? lerp(0.3, 1, smooth(keyOut)) * (1 - 0.6 * smooth(keyAway)) : 1;

  // the lenses of line 2
  const l1x = lens1 < 0.55 ? lerp(1010, Sp.x + 110, smooth(lens1 / 0.55)) : lerp(Sp.x + 110, 1010, smooth((lens1 - 0.55) / 0.45));
  const l1y = lens1 < 0.55 ? lerp(380, Sp.y + 60, smooth(lens1 / 0.55)) : lerp(Sp.y + 60, 215, smooth((lens1 - 0.55) / 0.45));
  const l2x = lerp(1010, Sp.x, lens2);
  const l2y = lerp(420, Sp.y, lens2);

  const panelsO = 1 - merge;
  const leftX = lerp(PANEL_L, 640 - PANEL_W / 2, merge);
  const rightX = lerp(PANEL_R, 640 - PANEL_W / 2, merge);

  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-curve`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="1" stopColor="#e0e7ff" />
        </linearGradient>
      </defs>

      {/* ── the curve ── */}
      <g transform={curveTf}>
        <path d={CURVE_D} fill="none" stroke={VIOLET} strokeOpacity={0.16} strokeWidth={22} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - curve} />
        <path d={CURVE_D} fill="none" stroke={`url(#${ID}-curve)`} strokeWidth={3.5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - curve} />
        {BEADS.map((b, i) =>
          b.f <= curve ? <circle key={i} cx={b.x} cy={b.y} r={2.6 + 1.2 * Math.max(0, Math.sin(t * 2 - b.f * 14))} fill="#ede9fe" opacity={0.75} /> : null,
        )}
        {/* G, the fixed starting point */}
        {secp > 0.01 && (
          <g opacity={secp * walkO}>
            <circle cx={G.x} cy={G.y} r={9} fill={INK} />
            <text x={G.x - 16} y={G.y - 14} textAnchor="end" fill={INK} fontSize={34} fontStyle="italic" fontFamily={MATH}>
              G
            </text>
          </g>
        )}
        {/* the public points A and B */}
        {tethers > 0.01 && (
          <g opacity={tethers}>
            <line x1={alicePos.x + 20} y1={alicePos.y + 8} x2={A.x - 8} y2={A.y - 3} stroke={ALICE} strokeWidth={2} strokeDasharray="5 6" opacity={0.7} />
            <line x1={bobPos.x - 20} y1={bobPos.y + 10} x2={B.x + 10} y2={B.y - 6} stroke={BOB} strokeWidth={2} strokeDasharray="5 6" opacity={0.7} />
          </g>
        )}
        {aliceO > 0.01 && walkO > 0.01 && (
          <g opacity={Math.min(aliceO, walkO)}>
            <circle cx={A.x} cy={A.y} r={10} fill={ALICE} />
            <text x={A.x + 6} y={A.y + 44} fill={ALICE} fontSize={34} fontStyle="italic" fontFamily={MATH}>
              A
            </text>
          </g>
        )}
        {bobO > 0.01 && walkO > 0.01 && (
          <g opacity={Math.min(bobO, walkO)}>
            <circle cx={B.x} cy={B.y} r={10} fill={BOB} />
            <text x={B.x + 18} y={B.y + 30} fill={BOB} fontSize={34} fontStyle="italic" fontFamily={MATH}>
              B
            </text>
          </g>
        )}
        {/* who takes whose point */}
        {takeB > 0.01 && <circle cx={B.x} cy={B.y} r={20 + 4 * breathe} fill="none" stroke={ALICE} strokeWidth={3} opacity={takeB * walkO} />}
        {takeA > 0.01 && <circle cx={A.x} cy={A.y} r={20 + 4 * breathe} fill="none" stroke={BOB} strokeWidth={3} opacity={takeA * walkO} />}

        {/* the two walks */}
        {aWalk > 0 && walkO > 0.01 && (
          <g opacity={walkO}>
            <path d={aw.d} fill="none" stroke={ALICE} strokeWidth={3 + 2 * routes} strokeDasharray="9 7" opacity={0.75 + 0.25 * routes} />
            <Halo id={ID} name="alice" x={aw.at.x} y={aw.at.y} r={40} />
            <circle cx={aw.at.x} cy={aw.at.y} r={11} fill={ALICE} stroke="#fff" strokeWidth={2} />
            {land < 0.5 && (
              <text x={aw.at.x + 18} y={aw.at.y - 16} fill={ALICE} fontSize={34} fontWeight={700} fontFamily={MATH} fontStyle="italic">
                × a
              </text>
            )}
          </g>
        )}
        {bWalk > 0 && walkO > 0.01 && (
          <g opacity={walkO}>
            <path d={bw.d} fill="none" stroke={BOB} strokeWidth={3 + 2 * routes} strokeDasharray="9 7" opacity={0.75 + 0.25 * routes} />
            <Halo id={ID} name="bob" x={bw.at.x} y={bw.at.y} r={40} />
            <circle cx={bw.at.x} cy={bw.at.y} r={11} fill={BOB} stroke="#fff" strokeWidth={2} />
            {land < 0.5 && (
              <text x={bw.at.x + 18} y={bw.at.y + 40} fill={BOB} fontSize={34} fontWeight={700} fontFamily={MATH} fontStyle="italic">
                × b
              </text>
            )}
          </g>
        )}
      </g>

      {/* the shared point */}
      {land > 0.01 && (
        <g>
          <Halo id={ID} name="white" x={Sp.x} y={Sp.y} r={lerp(70, 40, shrink) * (1 + 0.15 * breathe)} o={land} />
          <Halo id={ID} name={lens2 > 0.9 ? 'violet' : 'violet'} x={Sp.x} y={Sp.y} r={lerp(46, 26, shrink)} o={land * 0.8} />
          <circle cx={Sp.x} cy={Sp.y} r={lerp(15, 9, shrink) * (0.7 + 0.3 * land)} fill="#ffffff" />
        </g>
      )}
      <Label x={Sp.x} y={Sp.y - 36} text="shared secret" color={INK} fs={30} anchor="middle" o={dh * (1 - shrink) * (1 - span(lens2, 0.4, 0.7))} />

      {/* equation */}
      {eq > 0.01 && (
        <g opacity={eq * (1 - shrink)}>
          <text x={90} y={108} fill={INK} fontSize={44} fontStyle="italic" fontFamily={MATH}>
            y² = x³ + 7
          </text>
          <text x={92} y={150} fill={VIOLET} fontSize={28} fontWeight={600} fontFamily={UI} opacity={secp}>
            secp256k1
          </text>
        </g>
      )}

      {/* the secret that is never sent */}
      {secret > 0.01 && (
        <g opacity={secret}>
          <line x1={alicePos.x + 30} y1={300} x2={lerp(alicePos.x + 30, bobPos.x - 30, clamp(secret * 1.2))} y2={300} stroke={mix(INK, RED, never)} strokeWidth={3} strokeDasharray="10 9" opacity={0.85} />
          <text x={700} y={282} textAnchor="middle" fill={INK} fontSize={30} fontWeight={600} fontFamily={UI}>
            a secret both know
          </text>
          <Cross x={700} y={300} s={1.4} u={never} />
          <Label x={700} y={350} text="never sent" color={RED} fs={30} anchor="middle" o={never} />
        </g>
      )}

      {/* sketch note */}
      {sketch > 0.01 && (
        <g opacity={sketch}>
          <text x={720} y={78} textAnchor="middle" fill={DIM} fontSize={26} fontFamily={UI}>
            a sketch: real points are counted mod p
          </text>
          <text x={720} y={120} textAnchor="middle" fill={INK} fontSize={30} fontFamily={MATH} opacity={pLine}>
            p = 2²⁵⁶ − 2³² − 977
          </text>
        </g>
      )}

      {/* a·(b·G) = b·(a·G) */}
      {f1 > 0.01 && (
        <g>
          <text x={690} y={92} textAnchor="end" fill={ALICE} fontSize={46} fontStyle="italic" fontFamily={MATH} opacity={f1}>
            a·(b·G)
          </text>
          <text x={720} y={92} textAnchor="middle" fill={INK} fontSize={46} fontFamily={MATH} opacity={f2}>
            =
          </text>
          <text x={750} y={92} fill={BOB} fontSize={46} fontStyle="italic" fontFamily={MATH} opacity={f2}>
            b·(a·G)
          </text>
        </g>
      )}

      {/* today's computers bounce off; a quantum one gets through */}
      {lens1 > 0.01 && (
        <g>
          <Lens id={ID} x={l1x} y={l1y} r={52} o={clamp(lens1 * 6)} glow={0} />
          <rect x={878} y={276} width={264} height={84} rx={14} fill="#0b0f18" fillOpacity={0.85} opacity={span(lens1, 0.5, 0.75)} />
          <text x={1010} y={308} textAnchor="middle" fill={DIM} fontSize={26} fontFamily={UI} opacity={span(lens1, 0.5, 0.75)}>
            <tspan x={1010}>today's computers:</tspan>
            <tspan x={1010} dy={34} fill={INK} fontWeight={600}>
              can't find it
            </tspan>
          </text>
        </g>
      )}
      {lens2 > 0.01 && (
        <g>
          <Lens id={ID} x={l2x} y={l2y} r={56} o={clamp(lens2 * 5)} glow={span(lens2, 0.7, 1)} color={VIOLET} />
          <rect x={430} y={308} width={440} height={46} rx={14} fill="#0b0f18" fillOpacity={0.85} opacity={span(lens2, 0.75, 1)} />
          <text x={650} y={340} textAnchor="middle" fill={VIOLET} fontSize={26} fontWeight={600} fontFamily={UI} opacity={span(lens2, 0.75, 1)}>
            a powerful quantum computer: could
          </text>
        </g>
      )}

      {/* ── line 3: x → HKDF-extract ── */}
      {xBar > 0.01 && fall < 1 && (
        <g opacity={xBar}>
          <line x1={Sp.x} y1={Sp.y + 10} x2={640} y2={lerp(Sp.y, 252, xBar)} stroke={VIOLET} strokeWidth={2} strokeDasharray="4 5" opacity={0.7 * (1 - fall)} />
          <g transform={`translate(640,${lerp(270, FUNNEL.top + 20, smooth(fall))}) scale(${lerp(1, 0.25, smooth(fall))})`}>
            <rect x={-150} y={-26} width={300} height={52} rx={12} fill="#2a1f52" stroke={VIOLET} strokeWidth={2.5} />
            <text x={0} y={9} textAnchor="middle" fill={INK} fontSize={26} fontWeight={600} fontFamily={UI} opacity={1 - clamp(fall * 3)}>
              shared x · 32 bytes
            </text>
          </g>
        </g>
      )}
      {funnel > 0.01 && (
        <g opacity={funnel}>
          <path
            d={`M${FUNNEL.x - FUNNEL.w / 2},${FUNNEL.top} L${FUNNEL.x + FUNNEL.w / 2},${FUNNEL.top} L${FUNNEL.x + FUNNEL.spout / 2},${FUNNEL.mid} L${FUNNEL.x - FUNNEL.spout / 2},${FUNNEL.mid} Z`}
            fill="#1b1730"
            stroke={VIOLET}
            strokeWidth={2.5}
          />
          <ellipse cx={FUNNEL.x} cy={FUNNEL.top} rx={FUNNEL.w / 2} ry={12} fill="#2a2348" stroke={VIOLET} strokeWidth={2} />
          {/* swirl inside while it works */}
          {[0, 1, 2].map((i) => {
            const ph = (t * 0.9 + i / 3) % 1;
            return <ellipse key={i} cx={FUNNEL.x} cy={lerp(FUNNEL.top + 8, FUNNEL.mid - 8, ph)} rx={lerp(FUNNEL.w / 2 - 14, FUNNEL.spout / 2 - 6, ph)} ry={lerp(9, 4, ph)} fill="none" stroke={VIOLET} strokeOpacity={0.5 * (1 - ph)} strokeWidth={2} />;
          })}
          <text x={820} y={330} fill={INK} fontSize={30} fontWeight={650} fontFamily={UI}>
            NIP-44: x → HKDF-extract
          </text>
          <text x={820} y={374} fill={VIOLET} fontSize={28} fontFamily={UI} opacity={salt}>
            salt = “nip44-v2”
          </text>
        </g>
      )}
      {old > 0.01 && (
        <g opacity={old} transform={`translate(${(1 - old) * -30},0)`}>
          <rect x={80} y={262} width={360} height={130} rx={16} fill="#1a1416" stroke={RED} strokeOpacity={0.7} strokeWidth={2} />
          <text x={104} y={306} fill={RED} fontSize={28} fontWeight={650} fontFamily={UI}>
            kind 4:
          </text>
          <text x={104} y={350} fill={INK} fontSize={28} fontFamily={UI}>
            x used as the key
          </text>
          <Cross x={404} y={300} s={1.1} u={clamp(old * 1.5 - 0.3)} />
        </g>
      )}

      {/* ── lines 4–5: two machines ── */}
      {panelsO > 0.01 && (
        <g opacity={panelsO}>
          <Panel x={leftX} o={panelA} name="Alice's machine" color={ALICE} settle={settleA} tick={tick} sweep={diff > 0 && scan < 1 ? scan : -1} />
          <Panel x={rightX} o={panelB} name="Bob's machine" color={BOB} settle={settleB} tick={tick + 3} sweep={diff > 0 && scan < 1 ? scan : -1} />
        </g>
      )}
      {madeUp > 0.01 && (
        <text x={640} y={290} textAnchor="middle" fill={DIM} fontSize={26} fontFamily={UI} opacity={madeUp}>
          <tspan x={640}>made-up point:</tspan>
          <tspan x={640} dy={34} fill={INK}>
            shows the method
          </tspan>
        </text>
      )}
      {diff > 0.01 && merge < 1 && (
        <g opacity={diff * (1 - merge)}>
          <rect x={640 - GRID / 2 - 16} y={GRID_Y - 16} width={GRID + 32} height={GRID + 32} rx={16} fill="#0c1018" stroke="#5b6577" strokeWidth={2} />
          {BITS.map((_, i) => {
            const r = Math.floor(i / 16);
            const c = i % 16;
            const seen = scan * 16 >= r;
            return (
              <rect key={i} x={640 - GRID / 2 + c * (CELL + GAP)} y={GRID_Y + r * (CELL + GAP)} width={CELL} height={CELL} rx={2} fill={seen ? '#151a25' : '#10141d'} stroke={seen ? '#56607a' : '#2a3141'} strokeWidth={1} />
            );
          })}
          <text x={640} y={GRID_Y + 118} textAnchor="middle" fill={INK} fontSize={120} fontWeight={700} fontFamily={UI} opacity={zero}>
            0
          </text>
          <text x={640} y={GRID_Y + 178} textAnchor="middle" fill={INK} fontSize={26} fontWeight={600} fontFamily={UI} opacity={zero}>
            of 256 bits differ
          </text>
        </g>
      )}

      {/* ── the conversation key ── */}
      {keyO > 0.01 && (
        <g transform={`translate(${keyX},${keyY}) scale(${keyScale})`}>
          <KeyBlock id={ID} x={0} y={0} w={330} h={74} name="conversation key" bytes="32 bytes" fs={27} o={clamp(keyO)} glow={0.4 + 0.2 * breathe} />
        </g>
      )}
      {/* one key per pair, both directions */}
      {merge > 0.01 && (
        <g opacity={merge}>
          {[
            [alicePos.x + 30, keyX - 175],
            [keyX + 175, bobPos.x - 30],
          ].map(([x1, x2], i) => (
            <g key={i}>
              <line x1={x1} y1={keyY - 9} x2={x2 - 8} y2={keyY - 9} stroke={ALICE} strokeWidth={3} opacity={0.75} />
              <path d={`M${x2 - 14},${keyY - 16} L${x2 - 4},${keyY - 9} L${x2 - 14},${keyY - 2}`} fill="none" stroke={ALICE} strokeWidth={3} strokeLinejoin="round" opacity={both} />
              <line x1={x1 + 8} y1={keyY + 9} x2={x2} y2={keyY + 9} stroke={BOB} strokeWidth={3} opacity={0.75} />
              <path d={`M${x1 + 14},${keyY + 2} L${x1 + 4},${keyY + 9} L${x1 + 14},${keyY + 16}`} fill="none" stroke={BOB} strokeWidth={3} strokeLinejoin="round" opacity={both} />
              {both > 0.01 && (
                <>
                  <circle cx={lerp(x1, x2, (t * 0.6 + i * 0.3) % 1)} cy={keyY - 9} r={5} fill={ALICE} opacity={both} />
                  <circle cx={lerp(x2, x1, (t * 0.6 + i * 0.3 + 0.5) % 1)} cy={keyY + 9} r={5} fill={BOB} opacity={both} />
                </>
              )}
            </g>
          ))}
        </g>
      )}
      <text x={keyX} y={keyY - 66} textAnchor="middle" fill={INK} fontSize={34} fontStyle="italic" fontFamily={MATH} opacity={conv}>
        conv(a, B) = conv(b, A)
      </text>
      <Label x={640} y={480} text="one key per pair, both directions" color={INK} fs={28} anchor="middle" o={both * (1 - final)} />
      {(w1 > 0.01 || final > 0.01) && (
        <text x={keyX} y={keyY + 82} textAnchor="middle" fontSize={30} fontWeight={650} fontFamily={UI}>
          <tspan fill={INK} opacity={w1}>derived</tspan>
          <tspan fill={DIM} opacity={w2}> · </tspan>
          <tspan fill={INK} opacity={w2}>never sent</tspan>
          <tspan fill={DIM} opacity={w3}> · </tspan>
          <tspan fill={INK} opacity={w3}>identical</tspan>
        </text>
      )}

      {/* the key factory to come */}
      {factory > 0.01 && (
        <g opacity={factory}>
          <path d={`M${keyX + 120},${keyY - 40} Q${(keyX + 1000) / 2},${keyY - 190} ${960},${keyY - 70}`} fill="none" stroke={VIOLET} strokeWidth={2.5} strokeDasharray="6 7" opacity={0.7} />
          <text x={1080} y={keyY - 92} textAnchor="middle" fill={INK} fontSize={26} fontWeight={600} fontFamily={UI}>
            next: fresh keys per message
          </text>
          {[0, 1, 2].map((i) => (
            <g key={i} opacity={clamp(factory * 3 - i)}>
              <rect x={960} y={keyY - 60 + i * 58} width={240} height={46} rx={10} fill="none" stroke={VIOLET} strokeWidth={2} strokeDasharray="7 6" />
              <text x={1080} y={keyY - 29 + i * 58} textAnchor="middle" fill={DIM} fontSize={24} fontFamily={UI}>
                message {i + 1}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* Alice and Bob */}
      <Person id={ID} x={alicePos.x} y={alicePos.y} name="Alice" color={ALICE} r={panelA > 0.5 && merge < 0.5 ? 13 : 20} o={aliceO} label={panelA > 0.5 && merge < 0.5 ? 'none' : shrink > 0.5 && panelA < 0.5 ? 'left' : 'below'} fs={30} />
      <Person id={ID} x={bobPos.x} y={bobPos.y} name="Bob" color={BOB} r={panelB > 0.5 && merge < 0.5 ? 13 : 20} o={bobO} label={panelB > 0.5 && merge < 0.5 ? 'none' : shrink > 0.5 && panelB < 0.5 ? 'right' : 'below'} fs={30} />
    </g>
  );
}

export { Render };
export const vizScene = () => scene;

export function Chapter2() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(st) => <Render s={st} />}
      </Player>
    </div>
  );
}
