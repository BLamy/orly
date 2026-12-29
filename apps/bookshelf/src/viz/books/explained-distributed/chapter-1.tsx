// Distributed Systems, chapter 1: twelve keys in three columns scatter when a fourth column comes, then the columns
// bend into one big hash ring where servers own arcs, a new server takes one slice, a dead one hands its slice on,
// and four virtual nodes each even out the load.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  DIM,
  GOLD,
  INK,
  ITEM,
  Item,
  LOST,
  OWNER,
  SLATE,
  SLATE_LINE,
  SOFT,
  Server,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';
import type { Owner } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-1';

// ── mod N: the twelve example keys ───────────────────────────────────────
// dropped with the three keys that keep their home first, so they sit at the bottom of their column both times
const HASHES = [36, 49, 14, 7, 22, 41, 58, 63, 80, 95, 29, 52];
const col3 = HASHES.map((h) => h % 3);
const col4 = HASHES.map((h) => h % 4);
const slotsOf = (cols: number[]) => cols.map((c, i) => cols.slice(0, i).filter((d) => d === c).length);
const slot3 = slotsOf(col3);
const slot4 = slotsOf(col4);
const MOVED = HASHES.map((_, i) => col3[i] !== col4[i]);
if (MOVED.filter(Boolean).length !== 9) throw new Error('mod N should move 9 of 12');

const X3 = [365, 535, 705];
const X4 = [280, 450, 620, 790];
const BADGE_Y = 160;
const FLOOR = 500;
const slotY = (s: number) => FLOOR - 38 - s * 58;
const KEY_R = 26;

// ── the ring ──────────────────────────────────────────────────────────────
const CX = 560;
const CY = 300;
const R = 205;
const LINE_Y = 500;
const LINE_L = 800;
/** a point on the ring; degrees clockwise from the top */
const ringPt = (deg: number, r = R) => {
  const a = (deg * Math.PI) / 180;
  return { x: CX + r * Math.sin(a), y: CY - r * Math.cos(a) };
};
/** the line bending into the ring: s is 0..1 along the hash range, u is 0 (straight) .. 1 (closed ring).
 *  The ends rise and meet at the top; hash 0 is the line's right end, so the ring counts up clockwise. */
function bentPt(s: number, u: number) {
  const len = lerp(LINE_L, 2 * Math.PI * R, u);
  const sigma = (0.5 - s) * len;
  const k = (u * 2 * Math.PI) / len;
  const px = k < 1e-6 ? sigma : Math.sin(sigma * k) / k;
  const py = k < 1e-6 ? 0 : -(1 - Math.cos(sigma * k)) / k;
  return { x: CX + px, y: lerp(LINE_Y, CY + R, u) + py };
}

// the 40 example keys and the servers, in degrees (worked out so the counts come out as the plan says)
const KEYS = [
  1.3, 9.2, 28.7, 33.3, 42.5, 54.8, 72.5, 86.1, 92.4, 97.5, 103.1, 121, 126, 132.8, 138.6, 143.4, 151.3, 159.3, 164.3,
  169.2, 174.9, 180.6, 186.8, 193.4, 206, 210.6, 218.3, 224.4, 230.7, 240.4, 245.1, 258.8, 264.5, 274, 294.4, 301.9,
  316.8, 329, 342, 353.7,
];
const HOME: Record<Owner, number> = { A: 20, B: 110, C: 285, D: 200 };
const VNODES: { s: Owner; a: number }[] = [
  { s: 'A', a: 20.2 },
  { s: 'C', a: 48.6 },
  { s: 'D', a: 82.5 },
  { s: 'A', a: 112.3 },
  { s: 'C', a: 147 },
  { s: 'D', a: 172.1 },
  { s: 'A', a: 200.1 },
  { s: 'C', a: 227.6 },
  { s: 'D', a: 268 },
  { s: 'A', a: 299.2 },
  { s: 'C', a: 322.4 },
  { s: 'D', a: 356.9 },
];
type Point = { s: Owner; a: number };
const cw = (from: number, to: number) => (((to - from) % 360) + 360) % 360;
const ownerOf = (a: number, pts: Point[]): Owner => {
  let best = pts[0];
  let bd = 999;
  for (const p of pts) {
    const d = cw(a, p.a);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best.s;
};
const RING0: Point[] = (['A', 'B', 'C'] as Owner[]).map((s) => ({ s, a: HOME[s] }));
const RING1: Point[] = (['A', 'B', 'C', 'D'] as Owner[]).map((s) => ({ s, a: HOME[s] }));
const RING2: Point[] = (['A', 'C', 'D'] as Owner[]).map((s) => ({ s, a: HOME[s] }));
const OWN = [RING0, RING1, RING2, VNODES].map((ring) => KEYS.map((a) => ownerOf(a, ring)));
const count = (own: Owner[], s: Owner) => own.filter((o) => o === s).length;
const MOVED_ADD = KEYS.map((_, i) => OWN[0][i] !== OWN[1][i]);
const MOVED_DIE = KEYS.map((_, i) => OWN[1][i] !== OWN[2][i]);
const LOAD_BEFORE = (['A', 'C', 'D'] as Owner[]).map((s) => count(OWN[2], s));
const LOAD_AFTER = (['A', 'C', 'D'] as Owner[]).map((s) => count(OWN[3], s));
if (MOVED_ADD.filter(Boolean).length !== 13 || MOVED_DIE.filter(Boolean).length !== 9) throw new Error('ring moves drifted');
if (LOAD_BEFORE.join() !== '8,10,22' || LOAD_AFTER.join() !== '12,14,14') throw new Error('ring loads drifted');
// keys that walk slowly so the rule is plain: one in each arc
const SLOW = [KEYS.indexOf(329), KEYS.indexOf(72.5), KEYS.indexOf(151.3), KEYS.indexOf(240.4)];
// three of B's keys whose copies are shown on the next servers clockwise
const COPIED = [KEYS.indexOf(42.5), KEYS.indexOf(72.5), KEYS.indexOf(97.5)];

function arcD(a0: number, a1: number, r: number) {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 3));
  let d = '';
  for (let i = 0; i <= n; i++) {
    const p = ringPt(lerp(a0, a1, i / n), r);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  return d;
}

// the dial around the ring: a tick every 5°, a longer one every 45°
const TICKS = Array.from({ length: 72 }, (_, i) => {
  const major = i % 9 === 0;
  const a = ringPt(i * 5, R + 18);
  const b = ringPt(i * 5, R + (major ? 30 : 24));
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, major };
});

// load bars (right side)
const BAR_X = [905, 1025, 1145];
const BAR_BASE = 470;
const BAR_K = 10;
const BAR_W = 72;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the columns and the formula
  const colIn = c('colIn');
  const formula = c('formula');
  const nBox = c('nBox');
  const drop = c('drop');
  tl.tween(colIn, 1, { at: 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(formula, 1, { at: voice.on(0, 'server'), dur: 0.6, ease: ease.enter });
  tl.tween(nBox, 1, { at: voice.on(0, 'Three'), dur: 0.5, ease: ease.pop });
  tl.tween(drop, 1, { at: voice.on(0, 'twelve'), dur: 2.7, ease: ease.linear });

  // line 1: a fourth column, N flips, nine keys hop
  const shuffle = c('shuffle');
  const nFlip = c('nFlip');
  const hop = c('hop');
  tl.tween(shuffle, 1, { at: voice.on(1, 'add'), dur: 1.0, ease: ease.move });
  tl.tween(nFlip, 1, { at: voice.on(1, '4') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(hop, 1, { at: voice.on(1, 'hash') - 0.1, dur: 1.7, ease: ease.linear });

  // line 2: 9 of 12
  const flash = c('flash');
  const big9 = c('big9');
  const big34 = c('big34');
  const stamp = c('stamp');
  const numsOut = c('numsOut');
  tl.tween(numsOut, 1, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(flash, 1, { at: voice.on(2, '9'), dur: 0.5, ease: ease.enter });
  tl.tween(big9, 1, { at: voice.on(2, '9'), dur: 0.5, ease: ease.pop });
  tl.tween(big34, 1, { at: voice.after(2, '12'), dur: 0.5, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(2, 'cache'), dur: 0.5, ease: ease.enter });

  // line 3: the columns melt into one line, the line bends into a ring, servers land
  const melt = c('melt');
  const bend = c('bend');
  const srv = c('srv');
  const zero = c('zero');
  const wrap = c('wrap');
  const lap = c('lap');
  tl.tween(melt, 1, { at: voice.on(3, 'bends'), dur: 0.9, ease: ease.move });
  tl.tween(bend, 1, { at: voice.on(3, 'ring') - 0.15, dur: 1.6, ease: ease.move });
  tl.tween(srv, 1, { at: voice.on(3, 'servers'), dur: 1.1, ease: ease.linear });
  tl.tween(zero, 1, { at: voice.on(3, '0'), dur: 0.5, ease: ease.enter });
  tl.tween(wrap, 1, { at: voice.on(3, '2³²'), dur: 0.5, ease: ease.enter });
  tl.tween(lap, 1, { at: voice.on(3, 'around'), dur: 1.6, ease: ease.move });
  tl.tween(big9, 0, { at: voice.end(3), dur: 0.5, ease: ease.move });
  tl.tween(big34, 0, { at: voice.end(3), dur: 0.5, ease: ease.move });

  // line 4: forty keys land, each walks clockwise
  const keysIn = c('keysIn');
  const walkSlow = c('walkSlow');
  const walkFast = c('walkFast');
  const walkOut = c('walkOut');
  const rule = c('rule');
  tl.tween(keysIn, 1, { at: voice.on(4, 'land'), dur: 1.3, ease: ease.linear });
  tl.tween(rule, 1, { at: voice.on(4, 'clockwise'), dur: 0.5, ease: ease.enter });
  tl.tween(walkSlow, 1, { at: voice.on(4, 'clockwise'), dur: 1.4, ease: ease.draw });
  tl.tween(walkFast, 1, { at: voice.on(4, 'clockwise') + 1.3, dur: 1.3, ease: ease.linear });

  // line 5: colour by owner, arcs
  const paint = c('paint');
  const arcs = c('arcs');
  const arcLbl = c('arcLbl');
  tl.tween(paint, 1, { at: voice.on(5, 'Color'), dur: 1.2, ease: ease.linear });
  tl.tween(walkOut, 1, { at: voice.on(5, 'Color'), dur: 0.8, ease: ease.move });
  tl.tween(arcs, 1, { at: voice.on(5, 'ownership'), dur: 1.0, ease: ease.move });
  tl.tween(arcLbl, 1, { at: voice.on(5, 'ownership'), dur: 0.5, ease: ease.enter });
  tl.tween(rule, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });

  // line 6: D joins and claims one slice
  const dIn = c('dIn');
  const dFly = c('dFly');
  const dim = c('dim');
  const flipD = c('flipD');
  tl.tween(dIn, 1, { at: voice.on(6, 'Add'), dur: 0.5, ease: ease.pop });
  tl.tween(dFly, 1, { at: voice.on(6, 'claims'), dur: 0.9, ease: ease.move });
  tl.tween(arcLbl, 0, { at: voice.on(6, 'claims'), dur: 0.4, ease: ease.move });
  tl.tween(dim, 1, { at: voice.on(6, 'slice'), dur: 0.5, ease: ease.move });
  tl.tween(flipD, 1, { at: voice.on(6, 'keys'), dur: 1.1, ease: ease.move });

  // line 7: 13 moved, 27 stayed, and the comparison with mod N
  const c13 = c('c13');
  const c27 = c('c27');
  const glow27 = c('glow27');
  const cmp = c('cmp');
  tl.tween(c13, 1, { at: voice.on(7, '13'), dur: 0.5, ease: ease.pop });
  tl.tween(dim, 0, { at: voice.on(7, '13'), dur: 0.6, ease: ease.move });
  tl.tween(c27, 1, { at: voice.on(7, '27'), dur: 0.5, ease: ease.enter });
  tl.tween(glow27, 1, { at: voice.on(7, 'never'), dur: 0.6, ease: ease.enter });
  tl.tween(glow27, 0, { at: voice.on(7, 'Growth'), dur: 0.6, ease: ease.move });
  tl.tween(cmp, 1, { at: voice.on(7, '13'), dur: 0.9, ease: ease.move });

  // line 8: B dies, its keys walk on to D
  const bDead = c('bDead');
  const bWalk = c('bWalk');
  tl.tween(bDead, 1, { at: voice.on(8, 'dies') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(bWalk, 1, { at: voice.on(8, 'walking'), dur: 1.6, ease: ease.linear });
  tl.tween(c13, 0, { at: voice.end(8), dur: 0.5, ease: ease.move });
  tl.tween(c27, 0, { at: voice.end(8), dur: 0.5, ease: ease.move });
  tl.tween(cmp, 0, { at: voice.end(8), dur: 0.5, ease: ease.move });

  // line 9: 9 moved, 31 stayed, copies on the next servers
  const c9 = c('c9');
  const c31 = c('c31');
  const copies = c('copies');
  tl.tween(c9, 1, { at: voice.on(9, '9'), dur: 0.5, ease: ease.pop });
  tl.tween(c31, 1, { at: voice.on(9, 'everyone'), dur: 0.5, ease: ease.enter });
  tl.tween(copies, 1, { at: voice.on(9, 'copies'), dur: 1.3, ease: ease.linear });

  // line 10: lopsided loads, then four virtual nodes each
  const bGone = c('bGone');
  const loads = c('loads');
  const split = c('split');
  const vnLbl = c('vnLbl');
  tl.tween(bGone, 1, { at: voice.at(10), dur: 0.6, ease: ease.move });
  tl.tween(copies, 0, { at: voice.at(10), dur: 0.5, ease: ease.move });
  tl.tween(loads, 1, { at: voice.on(10, 'poor') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(10, 'four'), dur: 1.2, ease: ease.move });
  tl.tween(vnLbl, 1, { at: voice.on(10, 'virtual'), dur: 0.5, ease: ease.enter });
  tl.tween(c9, 0, { at: voice.end(10), dur: 0.5, ease: ease.move });
  tl.tween(c31, 0, { at: voice.end(10), dur: 0.5, ease: ease.move });

  // line 11: twelve small arcs, the load evens out, K/n
  const arcs12 = c('arcs12');
  const paint12 = c('paint12');
  const even = c('even');
  const kn = c('kn');
  tl.tween(arcs12, 1, { at: voice.at(11), dur: 1.2, ease: ease.move });
  tl.tween(paint12, 1, { at: voice.on(11, 'small'), dur: 1.2, ease: ease.linear });
  tl.tween(vnLbl, 0, { at: voice.on(11, 'load'), dur: 0.5, ease: ease.move });
  tl.tween(even, 1, { at: voice.on(11, 'load'), dur: 1.2, ease: ease.move });
  tl.tween(kn, 1, { at: voice.on(11, 'K/n') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl,
    ch: {
      life, colIn, formula, numsOut, nBox, drop, shuffle, nFlip, hop, flash, big9, big34, stamp, melt, bend, srv, zero,
      wrap, lap, keysIn, walkSlow, walkFast, walkOut, rule, paint, arcs, arcLbl, dIn, dFly, dim, flipD, c13, c27,
      glow27, cmp, bDead, bWalk, c9, c31, copies, bGone, loads, split, vnLbl, arcs12, paint12, even, kn,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

// ── part one: the columns ─────────────────────────────────────────────────
function Columns({ v }: { v: V }) {
  const m = v.melt;
  if (m >= 1) return null;
  const show = v.colIn * (1 - m);
  const colX = (col: number) => (col === 3 ? lerp(1360, X4[3], v.shuffle) : lerp(X3[col], X4[col], v.shuffle));
  const life = v.life;
  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-bucket`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24314a" stopOpacity={0.35} />
          <stop offset="1" stopColor="#1a2335" stopOpacity={0.95} />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3].map((col) => {
        if (col === 3 && v.shuffle <= 0) return null;
        const x = colX(col);
        const top = BADGE_Y + 44;
        const h = (FLOOR - top) * (1 - m);
        const pulse = col === 3 ? bump(clamp01((life - voice.on(2, 'cache')) / 1.2)) * v.stamp : 0;
        return (
          <g key={col} opacity={show}>
            <rect x={x - 64} y={FLOOR - h * v.colIn} width={128} height={h * v.colIn} rx={18} fill={`url(#${ID}-bucket)`} stroke={mix('#3b4a66', LOST, pulse)} strokeWidth={2.5} />
            <Server x={x} y={BADGE_Y} size={70} name={String(col)} color={OWNER.A} opacity={1 - m} glow={pulse * 0.8} />
          </g>
        );
      })}
      {HASHES.map((h, i) => {
        const p = stag(v.drop, i, HASHES.length, 2.2);
        if (p <= 0) return null;
        const fall = p * p;
        const x3 = colX(col3[i]);
        const y3 = lerp(BADGE_Y + 70, slotY(slot3[i]), fall);
        const hp = MOVED[i] ? stag(v.hop, [3, 4, 5, 6, 7, 8, 9, 10, 11].indexOf(i), 9, 2.5) : 0;
        const e = smooth(hp);
        const x4 = colX(col4[i]);
        const y4 = slotY(slot4[i]);
        const x = lerp(x3, x4, e);
        let y = lerp(y3, y4, e) - Math.sin(Math.PI * e) * 70;
        // melting: the keys sink into the line and go
        y = lerp(y, LINE_Y, smooth(m * 1.4));
        const red = MOVED[i] ? v.flash : 0;
        const fill = mix(ITEM, '#fecdd3', red);
        const r = KEY_R * (1 - smooth(m * 1.3));
        const bob = Math.sin(life * 1.7 + i) * 1.5 * (1 - hp);
        return (
          <Item key={i} x={x} y={y + bob} r={Math.max(0.1, r)} color={fill} ring={red > 0.02 ? LOST : undefined} ringWidth={3 + red} opacity={clamp01(p * 3) * (1 - m)} textSize={22}>
            {v.numsOut < 1 ? <tspan fillOpacity={1 - v.numsOut}>{h}</tspan> : undefined}
          </Item>
        );
      })}
      {v.nBox > 0 && <rect x={918} y={40} width={178} height={68} rx={14} fill="#2a2210" stroke={GOLD} strokeWidth={3} opacity={v.nBox * (1 - m)} />}
      <Txt x={535} y={88} size={46} anchor="middle" family={mono} weight={700} opacity={v.formula * (1 - m)}>
        server = hash(key) mod N
        {v.nBox > 0 && (
          <tspan x={948} fill={GOLD} fillOpacity={v.nBox} textAnchor="start">
            N = <tspan dy={v.nFlip < 0.5 ? -v.nFlip * 50 : (1 - v.nFlip) * 50} fillOpacity={Math.abs(1 - 2 * v.nFlip) * v.nBox} strokeOpacity={Math.abs(1 - 2 * v.nFlip)}>{v.nFlip < 0.5 ? '3' : '4'}</tspan>
          </tspan>
        )}
      </Txt>
      <Txt x={200} y={160} size={28} anchor="end" color={SOFT} opacity={v.colIn * clamp01((v.life - voice.on(0, 'Three')) / 0.5) * (1 - m)}>
        servers
        <tspan x={200} dy={34}>
          (caches)
        </tspan>
        <tspan x={200} dy={216} fontSize={24} fill={DIM} fillOpacity={clamp01(v.drop * 4) * (1 - v.numsOut)} strokeOpacity={clamp01(v.drop * 4) * (1 - v.numsOut)}>
          made-up
        </tspan>
        <tspan x={200} dy={30} fontSize={24} fill={DIM} fillOpacity={clamp01(v.drop * 4) * (1 - v.numsOut)} strokeOpacity={clamp01(v.drop * 4) * (1 - v.numsOut)}>
          hash numbers
        </tspan>
      </Txt>
      <Txt x={1062} y={430} size={26} anchor="middle" color={SOFT} opacity={v.stamp * (1 - m)}>
        stampede: all those
        <tspan x={1062} dy={34}>
          keys miss at once
        </tspan>
      </Txt>
    </g>
  );
}

// ── part two: the ring ────────────────────────────────────────────────────
/** who owns the ring at an angle, right now */
function ownerAt(a: number, v: V): Owner {
  if (v.arcs12 > 0 && a <= 360 * v.arcs12) return ownerOf(a, VNODES);
  if (v.bWalk > 0 && a > 20 && a <= 110 && a <= 20 + 90 * smooth(v.bWalk * 1.15)) return 'D';
  if (v.bDead >= 1 && v.bWalk >= 1 && a > 20 && a <= 110) return 'D';
  if (v.flipD > 0 && a > 110 && a <= 110 + 90 * v.flipD) return 'D';
  return ownerOf(a, RING0);
}

function Ring({ v }: { v: V }) {
  if (v.melt <= 0) return null;
  const u = v.bend;
  const N = 150;
  let d = '';
  for (let i = 0; i <= N; i++) {
    const p = bentPt(i / N, u);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  const lineIn = smooth(v.melt);
  const closed = u >= 0.999;
  // ownership arcs, merged into runs of one colour
  const runs: { a0: number; a1: number; s: Owner }[] = [];
  if (closed && v.arcs > 0) {
    const sweep = 360 * v.arcs;
    for (let a = 0; a < sweep; a += 2) {
      const s = ownerAt(a + 1, v);
      const last = runs[runs.length - 1];
      if (last && last.s === s && Math.abs(last.a1 - a) < 0.01) last.a1 = Math.min(a + 2, sweep);
      else runs.push({ a0: a, a1: Math.min(a + 2, sweep), s });
    }
  }
  const glint = (v.life * 22) % 360;
  const lapA = 360 * v.lap;
  return (
    <g opacity={lineIn}>
      <defs>
        <radialGradient id={`${ID}-disc`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.7" stopColor="#0f1626" stopOpacity={0} />
          <stop offset="0.93" stopColor="#1b2740" stopOpacity={0.6} />
          <stop offset="1" stopColor="#1b2740" stopOpacity={0} />
        </radialGradient>
      </defs>
      {closed && <circle cx={CX} cy={CY} r={R + 40} fill={`url(#${ID}-disc)`} />}
      <path d={d} fill="none" stroke="#000000" strokeOpacity={0.35} strokeWidth={30} strokeLinecap="round" transform="translate(0 4)" />
      <path d={d} fill="none" stroke={SLATE} strokeWidth={26} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#2c3a57" strokeWidth={24} strokeLinecap="round" strokeDasharray="1.5 9" />
      {runs.map((r, i) => {
        const inSlice = r.a0 >= 110 && r.a1 <= 200;
        const op = 1 - v.dim * (inSlice ? 0 : 0.55);
        return (
          <g key={i} opacity={op}>
            <path d={arcD(r.a0, r.a1, R)} fill="none" stroke={OWNER[r.s]} strokeOpacity={0.55} strokeWidth={22} />
            <path d={arcD(r.a0, r.a1, R + 11)} fill="none" stroke={OWNER[r.s]} strokeWidth={3} />
          </g>
        );
      })}
      {v.dim > 0 && <path d={arcD(110, 200, R)} fill="none" stroke={OWNER.D} strokeWidth={34} strokeOpacity={0.18 * v.dim} />}
      <path d={d} fill="none" stroke="#6b80a8" strokeWidth={1.5} opacity={0.6} transform="translate(0 -11)" style={{ display: closed ? 'none' : undefined }} />
      {closed && (
        <>
          {TICKS.map((t, i) => (
            <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="#7d92b8" strokeWidth={t.major ? 2.5 : 1.5} opacity={t.major ? 0.55 : 0.3} />
          ))}
          <path d={arcD(235, 335, R + 6)} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={5} strokeLinecap="round" />
          <circle cx={CX} cy={CY} r={R + 12} fill="none" stroke="#6b80a8" strokeOpacity={0.45} strokeWidth={1.5} />
          <circle cx={CX} cy={CY} r={R - 12} fill="none" stroke="#6b80a8" strokeOpacity={0.3} strokeWidth={1.5} />
          <path d={arcD(glint, glint + 16, R)} fill="none" stroke="#ffffff" strokeOpacity={0.16} strokeWidth={20} strokeLinecap="round" />
          {v.lap > 0 && v.lap < 1 && <path d={arcD(Math.max(0, lapA - 40), lapA, R)} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={22} strokeLinecap="round" />}
        </>
      )}
      {/* the seam at the top, where 2³² comes back round to 0 */}
      {v.zero > 0 && (
        <g opacity={v.zero}>
          <line x1={CX} y1={CY - R - 20} x2={CX} y2={CY - R + 20} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Txt x={CX - 18} y={180} size={30} anchor="middle" weight={700}>
            0
          </Txt>
          <Txt x={CX + 2} y={180} size={30} weight={700} opacity={v.wrap}>
            = 2³²
          </Txt>
        </g>
      )}
    </g>
  );
}

function keyColor(i: number, v: V) {
  let col = ITEM;
  col = mix(col, OWNER[OWN[0][i]], stag(v.paint, i, KEYS.length, 4));
  if (MOVED_ADD[i]) col = mix(col, OWNER[OWN[1][i]], v.flipD > 0 ? clamp01((v.flipD * 90 - (KEYS[i] - 110)) / 8) : 0);
  if (MOVED_DIE[i]) col = mix(col, OWNER[OWN[2][i]], clamp01(v.bWalk * 1.6 - COPY_ORDER(i) * 0.06 - 0.5));
  if (OWN[3][i] !== OWN[2][i] || v.paint12 > 0) col = mix(col, OWNER[OWN[3][i]], stag(v.paint12, i, KEYS.length, 4));
  return col;
}
const B_KEYS = KEYS.map((_, i) => i).filter((i) => MOVED_DIE[i]);
const COPY_ORDER = (i: number) => Math.max(0, B_KEYS.indexOf(i));

function Keys({ v }: { v: V }) {
  if (v.keysIn <= 0) return null;
  return (
    <g>
      {KEYS.map((a, i) => {
        const p = stag(v.keysIn, i, KEYS.length, 6);
        if (p <= 0) return null;
        const e = smooth(p);
        const pt = ringPt(a, lerp(R + 70, R, e));
        const col = keyColor(i, v);
        const pulse13 = MOVED_ADD[i] ? bump(clamp01((v.life - voice.on(7, '13')) / 0.9)) * v.c13 : 0;
        const pulse9 = MOVED_DIE[i] ? bump(clamp01((v.life - voice.on(9, '9')) / 0.9)) * v.c9 : 0;
        const calm = !MOVED_ADD[i] ? v.glow27 : 0;
        const dimmed = v.dim > 0 && !(a > 110 && a <= 200) ? 1 - 0.5 * v.dim : 1;
        const r = 12 + 4 * (pulse13 + pulse9);
        return (
          <g key={i} opacity={e * dimmed}>
            {calm > 0.01 && <circle cx={pt.x} cy={pt.y} r={17} fill={INK} opacity={0.22 * calm} />}
            <Item x={pt.x} y={pt.y} r={r} color={col} />
          </g>
        );
      })}
    </g>
  );
}

/** an arc with an arrowhead, drawn on with u */
function WalkArc({ a0, a1, r, u, color, op = 1 }: { a0: number; a1: number; r: number; u: number; color: string; op?: number }) {
  if (u <= 0 || op <= 0.01 || a1 - a0 < 3) return null;
  const end = lerp(a0, a1, clamp01(u));
  const tip = ringPt(end, r);
  const deg = end + 0; // tangent of a clockwise walk points along +angle
  return (
    <g opacity={op}>
      <path d={arcD(a0, end, r)} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      <path d="M-7 -6 L5 0 L-7 6 Z" fill={color} transform={`translate(${tip.x} ${tip.y}) rotate(${deg})`} />
    </g>
  );
}

/** a ghost of a key travelling clockwise along the ring, with a short fading tail */
function Comet({ a, r, color, op = 1, size = 7 }: { a: number; r: number; color: string; op?: number; size?: number }) {
  if (op <= 0.01) return null;
  const p = ringPt(a, r);
  return (
    <g opacity={op}>
      <path d={arcD(a - 16, a - 1, r)} fill="none" stroke={color} strokeWidth={size * 0.9} strokeLinecap="round" opacity={0.35} />
      <path d={arcD(a - 7, a, r)} fill="none" stroke={color} strokeWidth={size * 1.3} strokeLinecap="round" opacity={0.6} />
      <circle cx={p.x} cy={p.y} r={size} fill={color} />
    </g>
  );
}

function Walks({ v }: { v: V }) {
  const out = 1 - v.walkOut;
  const items: ReactElement[] = [];
  if (v.walkSlow > 0 && out > 0) {
    const fast = KEYS.map((_, i) => i).filter((i) => !SLOW.includes(i));
    KEYS.forEach((a, i) => {
      const owner = RING0.find((p) => p.s === OWN[0][i]) as Point;
      const a1 = a + cw(a, owner.a) - 8;
      if (SLOW.includes(i)) {
        items.push(<WalkArc key={`w${i}`} a0={a + 2} a1={a1} r={R - 32} u={v.walkSlow} color={INK} op={out} />);
      } else {
        const u = stag(v.walkFast, fast.indexOf(i), fast.length, 7);
        if (u > 0 && u < 1) items.push(<Comet key={`w${i}`} a={lerp(a, a1, smooth(u))} r={R - 32} color={SOFT} op={out * bump(u) * 1.4} size={6} />);
      }
    });
  }
  if (v.bWalk > 0 && v.bWalk < 1) {
    B_KEYS.forEach((i, j) => {
      const a = KEYS[i];
      const u = clamp01(v.bWalk * 1.6 - j * 0.075);
      if (u > 0 && u < 1) items.push(<Comet key={`b${i}`} a={lerp(a, HOME.D - 8, smooth(u))} r={R - 32} color={OWNER.D} op={Math.min(1, bump(u) * 1.6)} />);
    });
  }
  if (v.copies > 0 && v.copies < 1) {
    COPIED.forEach((i, j) => {
      const a = KEYS[i];
      const u = clamp01(v.copies * 1.25 - j * 0.12);
      if (u > 0 && u < 1) items.push(<Comet key={`c${i}`} a={lerp(a, HOME.C - 6, smooth(u))} r={R - 34} color={INK} op={Math.min(1, bump(u) * 1.6)} />);
    });
  }
  return <g>{items}</g>;
}

/** has copy comet j passed the angle yet */
function copyPassed(v: V, j: number, at: number) {
  const a = KEYS[COPIED[j]];
  const u = clamp01(v.copies * 1.25 - j * 0.12);
  return lerp(a, HOME.C - 6, smooth(u)) >= at;
}

function Copies({ v }: { v: V }) {
  if (v.copies <= 0) return null;
  return (
    <g>
      {COPIED.map((i, j) =>
        [HOME.D, HOME.C].map((h) => {
          const p = ringPt(h, R - 52 - j * 25);
          return copyPassed(v, j, h - 14) ? <Item key={`${i}-${h}`} x={p.x} y={p.y} r={12} color={OWNER.D} dashed /> : null;
        }),
      )}
      <Txt x={300} y={322} size={26} anchor="end" color={SOFT} opacity={clamp01(v.copies * 3)}>
        copies on the next
        <tspan x={300} dy={34}>
          servers clockwise
        </tspan>
      </Txt>
    </g>
  );
}

function Servers({ v }: { v: V }) {
  if (v.srv <= 0) return null;
  const out: ReactElement[] = [];
  const fullSize = 64;
  const vnSize = 36;
  (['A', 'B', 'C'] as Owner[]).forEach((s, i) => {
    const p = stag(v.srv, i, 3, 1.6);
    if (p <= 0) return;
    if (s === 'B') {
      const pt = ringPt(HOME.B);
      out.push(<Server key="B" x={pt.x} y={pt.y - (1 - smooth(p)) * 60} size={fullSize} name="B" color={OWNER.B} opacity={clamp01(p * 2) * (1 - v.bGone)} dead={v.bDead} glow={0.25 * (1 - v.bDead)} />);
      return;
    }
    if (v.split <= 0) {
      const pt = ringPt(HOME[s]);
      out.push(<Server key={s} x={pt.x} y={pt.y - (1 - smooth(p)) * 60} size={fullSize} name={s} color={OWNER[s]} opacity={clamp01(p * 2)} glow={0.25} />);
    }
  });
  // D: pops in at the centre, then flies to its slice
  if (v.dIn > 0 && v.split <= 0) {
    const pt = ringPt(HOME.D);
    const e = smooth(v.dFly);
    const x = lerp(CX, pt.x, e);
    const y = lerp(CY, pt.y, e) - Math.sin(Math.PI * e) * 40;
    out.push(<Server key="D" x={x} y={y} size={lerp(84, fullSize, e) * v.dIn} name="D" color={OWNER.D} glow={0.5} />);
  }
  // four virtual nodes each, travelling along the ring from home
  if (v.split > 0) {
    VNODES.forEach((n, k) => {
      const home = HOME[n.s];
      let delta = n.a - home;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      const order = VNODES.filter((m) => m.s === n.s).indexOf(n);
      const u = smooth(clamp01(v.split * 1.4 - order * 0.12));
      const pt = ringPt(home + delta * u);
      const size = lerp(fullSize, vnSize, smooth(v.split * 2));
      if (order === 0 && v.split < 0.25) {
        out.push(<Server key={`v${k}`} x={pt.x} y={pt.y} size={size} name={n.s} color={OWNER[n.s]} nameSize={29} glow={0.2} />);
      } else {
        const fill = mix(SLATE, OWNER[n.s], smooth(v.split * 2));
        out.push(
          <g key={`v${k}`}>
            <rect x={pt.x - size / 2} y={pt.y - size / 2} width={size} height={size} rx={size * 0.24} fill={fill} stroke={mix(OWNER[n.s], '#0b1020', 0.35)} strokeWidth={3} />
            <rect x={pt.x - size * 0.32} y={pt.y - size * 0.36} width={size * 0.64} height={size * 0.2} rx={size * 0.1} fill="#ffffff" opacity={0.25} />
          </g>,
        );
      }
    });
  }
  return <g>{out}</g>;
}

function Center({ v }: { v: V }) {
  return (
    <g>
      <Txt x={CX} y={292} size={36} anchor="middle" opacity={v.rule}>
        walk clockwise
      </Txt>
      <Txt x={CX} y={340} size={36} anchor="middle" opacity={v.rule}>
        → first server
      </Txt>
      {/* moved / stayed counters */}
      {[
        { a: v.c13, b: v.c27, n: '13', m: '27' },
        { a: v.c9, b: v.c31, n: '9', m: '31' },
      ].map((row, i) =>
        row.a > 0.01 ? (
          <g key={i}>
            <Txt x={CX - 6} y={318} size={104} anchor="end" weight={800} color={OWNER.D} opacity={row.a}>
              {row.n}
            </Txt>
            <Txt x={CX + 6} y={316} size={38} opacity={row.a}>
              moved
            </Txt>
            <Txt x={CX - 6} y={386} size={60} anchor="end" weight={800} opacity={row.b}>
              {row.m}
            </Txt>
            <Txt x={CX + 6} y={384} size={32} color={SOFT} opacity={row.b}>
              stayed
            </Txt>
          </g>
        ) : null,
      )}
      {v.kn > 0 && (
        <Txt x={CX} y={262} size={28} anchor="middle" color={SOFT} opacity={v.kn}>
          one of 3 leaves: about
          <tspan x={CX} dy={56} fontSize={44} fontWeight={800} fill={INK} fontFamily={mono}>
            K ÷ n
          </tspan>
          <tspan x={CX} dy={58} fontSize={44} fontWeight={800} fill={GOLD} fontFamily={mono}>
            40 ÷ 3 ≈ 13
          </tspan>
        </Txt>
      )}
    </g>
  );
}

/** the comparison with mod N, and later the load bars */
function Panel({ v }: { v: V }) {
  const out: ReactElement[] = [];
  // part one: 9 of 12, = 3 in 4
  if (v.big9 > 0) {
    out.push(
      <g key="nine">
        <Txt x={1062} y={312} size={90} anchor="middle" weight={800} color={LOST} opacity={v.big9}>
          9 <tspan fill={INK}>of 12</tspan>
        </Txt>
        <Txt x={1062} y={378} size={46} anchor="middle" weight={700} opacity={v.big34}>
          = 3 in 4
        </Txt>
      </g>,
    );
  }
  // line 7: mod N vs the ring, as shares of the keys that moved
  if (v.cmp > 0) {
    const W = 340;
    const rows = [
      { lbl: 'mod N: 9 of 12', frac: '3 in 4', share: 9 / 12, color: LOST, y: 250 },
      { lbl: 'ring: 13 of 40', frac: 'about 1 in 3', share: 13 / 40, color: OWNER.D, y: 380 },
    ];
    out.push(
      <g key="cmp" opacity={clamp01(v.cmp * 2)}>
        <Txt x={870} y={200} size={26} color={DIM}>
          share of keys moved
        </Txt>
        {rows.map((r) => (
          <g key={r.lbl}>
            <Txt x={870} y={r.y} size={28} weight={700}>
              {r.lbl}
            </Txt>
            <rect x={870} y={r.y + 14} width={W} height={36} rx={6} fill="#1f2a40" stroke="#3b4a66" strokeWidth={1.5} />
            <rect x={870} y={r.y + 14} width={W * r.share * smooth(v.cmp)} height={36} rx={6} fill={r.color} />
            <Txt x={870} y={r.y + 86} size={28} color={r.color} weight={700}>
              {r.frac}
            </Txt>
          </g>
        ))}
      </g>,
    );
  }
  // lines 10–11: keys per server
  if (v.loads > 0) {
    const names: Owner[] = ['A', 'C', 'D'];
    out.push(
      <g key="loads">
        <Txt x={1025} y={170} size={28} anchor="middle" color={SOFT} opacity={clamp01(v.loads * 2)}>
          keys per server
        </Txt>
        <line x1={870} y1={BAR_BASE} x2={1200} y2={BAR_BASE} stroke={SLATE_LINE} strokeWidth={2} opacity={clamp01(v.loads * 2)} />
        <line x1={870} y1={BAR_BASE - 20 * BAR_K} x2={1200} y2={BAR_BASE - 20 * BAR_K} stroke={DIM} strokeWidth={2} strokeDasharray="8 7" opacity={clamp01(v.loads * 2) * (1 - v.even)} />
        <Txt x={870} y={BAR_BASE - 20 * BAR_K - 10} size={22} color={DIM} opacity={clamp01(v.loads * 2) * (1 - v.even)}>
          half = 20
        </Txt>
        {names.map((s, i) => {
          const grow = stag(v.loads, i, 3, 1.5);
          const before = LOAD_BEFORE[i];
          const after = LOAD_AFTER[i];
          const val = lerp(before, after, smooth(v.even));
          const h = val * BAR_K * smooth(grow);
          const x = BAR_X[i] - BAR_W / 2;
          return (
            <g key={s} opacity={clamp01(grow * 3)}>
              {v.even > 0 && (
                <rect x={x} y={BAR_BASE - before * BAR_K} width={BAR_W} height={before * BAR_K} rx={6} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="6 5" opacity={0.7 * clamp01(v.even * 2)} />
              )}
              <rect x={x} y={BAR_BASE - h} width={BAR_W} height={h} rx={6} fill={OWNER[s]} opacity={0.9} />
              <rect x={x + 6} y={BAR_BASE - h + 6} width={10} height={Math.max(0, h - 12)} rx={4} fill="#ffffff" opacity={0.18} />
              <Txt x={BAR_X[i]} y={BAR_BASE - h - 12} size={36} anchor="middle" weight={800}>
                {Math.round(lerp(before, after, clamp01(v.even * 1.25))) * (grow > 0.98 ? 1 : 1)}
              </Txt>
              <Txt x={BAR_X[i]} y={BAR_BASE + 36} size={30} anchor="middle" weight={800} color={OWNER[s]}>
                {s}
              </Txt>
            </g>
          );
        })}
        <Txt x={1025} y={208} size={24} anchor="middle" color={DIM} opacity={clamp01(v.even * 2)}>
          before: 8 · 10 · 22
        </Txt>
      </g>,
    );
  }
  return <g>{out}</g>;
}

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]);
  const ringOn = v.melt > 0;
  return (
    <g>
      <Columns v={v} />
      {ringOn && (
        <>
          <Ring v={v} />
          <Walks v={v} />
          <Keys v={v} />
          <Copies v={v} />
          <Servers v={v} />
          <Center v={v} />
          <Txt x={60} y={78} size={26} color={DIM} opacity={clamp01(v.keysIn * 3)}>
            40 keys (an example)
          </Txt>
          <Txt x={380} y={130} size={28} anchor="end" color={SOFT} opacity={v.arcLbl}>
            arc = what one
          </Txt>
          <Txt x={380} y={164} size={28} anchor="end" color={SOFT} opacity={v.arcLbl}>
            server owns
          </Txt>
          <Txt x={330} y={130} size={28} anchor="end" color={SOFT} opacity={v.vnLbl}>
            virtual nodes:
          </Txt>
          <Txt x={330} y={164} size={28} anchor="end" color={SOFT} opacity={v.vnLbl}>
            4 per server
          </Txt>
        </>
      )}
      <Panel v={v} />
    </g>
  );
}
export const vizScene = () => scene;
