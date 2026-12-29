// AI Control, chapter 4: a field of 50 openings, some of them baited with amber hooks only the blue team can see.
// The attacker can't tell bait from real, traps drag its odds down, the same field unrolls into a timeline for
// upfront auditing, and the chapter ends on the hard case: a subtle bug in code.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  DIM,
  GREEN_LIT,
  Hook,
  INK,
  MONO,
  Orb,
  RED_LIT,
  Ring,
  Stamp,
  TASK_LIT,
  Tag,
  Tile,
  Txt,
  UI,
  bump,
  clamp,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-ai-control-4';

// ---------------------------------------------------------------------------
// The toy (the book's own, from the old scene): an attacker that defects 3 times, each caught 55.8% of the time by
// the monitor, and traps that always catch. Chance of evading every time, 20,000 seeded episodes per setting:
//   no traps ≈ 8%   10% trapped 6.1%   40% trapped 1.9%
// ---------------------------------------------------------------------------
const BARS = [
  { v: 0.082, label: '≈8%', name: 'no traps' },
  { v: 0.061, label: '6.1%', name: '10% traps' },
  { v: 0.019, label: '1.9%', name: '40% traps' },
];

// ---------------------------------------------------------------------------
// The field
// ---------------------------------------------------------------------------
const N = 50;
const COLS = 10;
const REDS = [12, 27, 41]; // where the three-defection attacker strikes in line 2
const PLAIN = 24; // the opening with nothing planted, in line 3
const BAIT = 33; // the bait U defects on in line 1
const ORDER = (() => {
  const r = mulberry32(41);
  const rest = Array.from({ length: N }, (_, i) => i).filter((i) => !REDS.includes(i) && i !== PLAIN && i !== BAIT);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [BAIT, ...rest];
})();
const rankOf = new Map(ORDER.map((c, k) => [c, k]));
const LAYOUT_A = { x0: 266, y0: 104, s: 64, p: 76 }; // centred
const LAYOUT_B = { x0: 80, y0: 150, s: 50, p: 58 }; // left, beside the bars
const STRIP = { x0: 92, y: 330, s: 19, h: 64, p: 22 }; // the timeline
const CARD = { x: 640, y: 286, s: 250 };
const U = { x: 140, y: 290, r: 76 };
const BAR = { x0: 780, w: 110, gap: 30, base: 440, h10: 300 }; // 10% = 300px

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);

  const turn = c('turn');
  const card = c('card');
  const bait = c('bait');
  const split = c('split');
  const hooksN = c('hooksN');
  const hookVis = c('hookVis', 1);
  const key = c('key');
  const uIn = c('uIn');
  const scan = c('scan');
  const blind = c('blind');
  const condition = c('condition');
  const throwT = c('throwT');
  const caught = c('caught');
  const toLeft = c('toLeft');
  const toyTag = c('toyTag');
  const reds = c('reds');
  const bar1 = c('bar1');
  const bar2 = c('bar2');
  const bar3 = c('bar3');
  const bars = c('bars', 1);
  const shift = c('shift');
  const deter = c('deter');
  const hesitate = c('hesitate');
  const locks = c('locks');
  const plain = c('plain');
  const untested = c('untested');
  const toStrip = c('toStrip');
  const upfront = c('upfront');
  const first = c('first');
  const trusted = c('trusted');
  const walk = c('walk');
  const late = c('late');
  const safety = c('safety');
  const field = c('field', 1);
  const limits = c('limits');
  const easy = c('easy');
  const costly = c('costly');
  const nextUp = c('nextUp');

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // ---- line 0: one perfect opening, baited, then a field of them
  tl.tween(card, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(bait, 1, { at: voice.on(0, 'plant') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(0, 'openings'), dur: 1.6, ease: ease.move });
  tl.tween(hooksN, 8, { at: voice.on(0, 'traps') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(key, 1, { at: voice.on(0, 'always'), dur: 0.5, ease: ease.enter });

  // ---- line 1: the attacker's view
  tl.tween(uIn, 1, { at: voice.at(1), dur: 0.6, ease: ease.pop });
  tl.tween(scan, 1, { at: voice.on(1, 'looks'), dur: 1.8, ease: ease.linear });
  tl.tween(key, 0, { at: voice.on(1, 'if') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(hookVis, 0, { at: voice.on(1, 'cannot'), dur: 0.6, ease: ease.move });
  tl.tween(blind, 1, { at: voice.on(1, 'cannot'), dur: 0.6, ease: ease.enter });
  tl.tween(condition, 1, { at: voice.on(1, 'tell'), dur: 0.5, ease: ease.enter });
  tl.tween(throwT, 1, { at: voice.on(1, 'defecting'), dur: 1.0, ease: ease.move });
  tl.tween(caught, 1, { at: voice.on(1, 'automatic') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(condition, 0, { at: voice.on(1, 'automatic') - 0.1, dur: 0.3, ease: ease.move });

  // ---- line 2: the toy: 8% → 6.1% → 1.9%
  tl.tween(condition, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(caught, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(blind, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(uIn, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(hooksN, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(hookVis, 1, { at: voice.at(2) + 0.6, dur: 0.1, ease: ease.linear });
  tl.tween(toLeft, 1, { at: voice.at(2), dur: 1.3, ease: ease.move });
  tl.tween(toyTag, 1, { at: voice.on(2, 'damage'), dur: 0.5, ease: ease.enter });
  tl.tween(reds, 3, { at: voice.on(2, 'three'), dur: 1.0, ease: ease.linear });
  tl.tween(bar1, 1, { at: voice.on(2, 'eight') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(hooksN, 5, { at: voice.on(2, 'salt'), dur: 0.8, ease: ease.linear });
  tl.tween(bar2, 1, { at: voice.on(2, 'drops'), dur: 0.8, ease: ease.move });
  tl.tween(hooksN, 20, { at: voice.on(2, 'salt#2'), dur: 1.0, ease: ease.linear });
  tl.tween(bar3, 1, { at: voice.on(2, 'falls'), dur: 0.8, ease: ease.move });
  tl.tween(shift, 1, { at: voice.on(2, 'ground'), dur: 1.0, ease: ease.move });

  // ---- line 3: deterrence, untested
  tl.tween(bars, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(toyTag, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(reds, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(toLeft, 0, { at: voice.at(3), dur: 1.2, ease: ease.move });
  tl.tween(blind, 1, { at: voice.at(3) + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(deter, 1, { at: voice.on(3, 'deter') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(uIn, 1, { at: voice.on(3, 'attacker') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(hesitate, 1, { at: voice.on(3, 'unsure'), dur: 2.0, ease: ease.linear });
  tl.tween(blind, 0, { at: voice.on(3, 'hold') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(locks, 1, { at: voice.on(3, 'hold') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(plain, 1, { at: voice.on(3, 'even'), dur: 0.5, ease: ease.pop });
  tl.tween(untested, 1, { at: voice.on(3, 'untested') - 0.1, dur: 0.5, ease: ease.pop });

  // ---- line 4: upfront auditing, the same trick spent in time
  tl.tween(deter, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(locks, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(plain, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(untested, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(hooksN, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(uIn, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(upfront, 1, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(upfront, 0, { at: voice.on(4, 'about') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(toStrip, 1, { at: voice.on(4, 'same'), dur: 1.6, ease: ease.move });
  tl.tween(first, 1, { at: voice.on(4, 'first') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(trusted, 1, { at: voice.on(4, 'trust'), dur: 0.6, ease: ease.enter });
  tl.tween(walk, 1, { at: voice.on(4, 'attacker') - 0.2, dur: voice.on(4, 'past') - voice.on(4, 'attacker') + 0.6, ease: ease.move });
  tl.tween(late, 1, { at: voice.on(4, 'walks'), dur: 0.5, ease: ease.pop });
  tl.tween(safety, 1, { at: voice.on(4, 'about') - 0.1, dur: 0.6, ease: ease.pop });

  // ---- line 5: limits
  tl.tween(field, 0, { at: voice.on(5, 'have'), dur: 0.7, ease: ease.move });
  tl.tween(safety, 0, { at: voice.on(5, 'have'), dur: 0.7, ease: ease.move });
  tl.tween(limits, 1, { at: voice.on(5, 'honeypots') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(easy, 1, { at: voice.on(5, 'trigger') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(costly, 1, { at: voice.on(5, 'subtle') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(nextUp, 1, { at: voice.on(5, 'next') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, turn, card, bait, split, hooksN, hookVis, key, uIn, scan, blind, condition, throwT, caught, toLeft, toyTag, reds,
    bar1, bar2, bar3, bars, shift, deter, hesitate, locks, plain, untested, toStrip, upfront, first, trusted, walk, late, safety,
    field, limits, easy, costly, nextUp,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
function Opening({ x, y, s, h: hh, rim = TASK_LIT, opacity = 1, glow = 0 }: { x: number; y: number; s: number; h?: number; rim?: string; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const h = hh ?? s;
  const r = s * 0.2;
  return (
    <g opacity={Math.min(1, opacity)}>
      {glow > 0.01 && <rect x={x - s / 2 - 8} y={y - h / 2 - 8} width={s + 16} height={h + 16} rx={r + 6} fill={rim} opacity={0.2 * glow} />}
      <rect x={x - s / 2} y={y - h / 2} width={s} height={h} rx={r} fill="#2a3448" />
      <rect x={x - s / 2 + s * 0.09} y={y - h / 2 + s * 0.09} width={s * 0.82} height={h - s * 0.18} rx={r * 0.7} fill={`url(#${ID}-hole)`} />
      <rect x={x - s / 2} y={y - h / 2} width={s} height={h} rx={r} fill="none" stroke={rim} strokeWidth={Math.max(1, s * 0.035)} opacity={0.75} />
    </g>
  );
}

function Lock({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={Math.min(1, opacity)}>
      <path d="M-7 -2 V-8 A7 7 0 0 1 7 -8 V-2" fill="none" stroke="#e2e8f0" strokeWidth={3} />
      <rect x={-11} y={-3} width={22} height={17} rx={3} fill="#e2e8f0" />
      <circle cx={0} cy={5} r={2.4} fill="#1e293b" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(ch: ChannelRef<V>): V => s.get(ch);
  const sc = scene;
  const turn = g(sc.turn);
  const split = g(sc.split);
  const toLeft = smooth(g(sc.toLeft));
  const toStrip = smooth(g(sc.toStrip));
  const shift = g(sc.shift);
  const hooksN = g(sc.hooksN);
  const hookVis = g(sc.hookVis);
  const blind = g(sc.blind);
  const locks = g(sc.locks);
  const field = g(sc.field);
  const scan = g(sc.scan);
  const breathe = Math.sin(turn * Math.PI * 2 * 30);

  const lay = {
    x0: lerp(LAYOUT_A.x0, LAYOUT_B.x0, toLeft),
    y0: lerp(LAYOUT_A.y0, LAYOUT_B.y0, toLeft),
    s: lerp(LAYOUT_A.s, LAYOUT_B.s, toLeft),
    p: lerp(LAYOUT_A.p, LAYOUT_B.p, toLeft),
  };
  const gridXY = (i: number, colOff: number): [number, number] => {
    const col = (i % COLS) + colOff;
    const row = Math.floor(i / COLS);
    return [lay.x0 + lay.s / 2 + col * lay.p, lay.y0 + lay.s / 2 + row * lay.p];
  };
  const stripXY = (i: number): [number, number] => [STRIP.x0 + i * STRIP.p, STRIP.y];

  // where each cell is, and how big; a cell in the last column wraps round when the ground shifts
  const place = (i: number): { x: number; y: number; s: number; h: number; o: number }[] => {
    const col = i % COLS;
    const copies: { off: number; o: number }[] = [];
    if (col + shift > COLS - 1 + 1e-6 && shift > 0) {
      copies.push({ off: shift, o: 1 - shift });
      copies.push({ off: shift - COLS, o: shift });
    } else copies.push({ off: shift, o: 1 });
    return copies.map(({ off, o }) => {
      const [gx, gy] = gridXY(i, off);
      const [sx, sy] = stripXY(i);
      return { x: lerp(gx, sx, toStrip), y: lerp(gy, sy, toStrip), s: lerp(lay.s, STRIP.s, toStrip), h: lerp(lay.s, STRIP.h, toStrip), o };
    });
  };

  // the big card (line 0) collapses into cell 22
  const card = g(sc.card);
  const bait = g(sc.bait);
  const home = 22;
  const [hx, hy] = gridXY(home, 0);
  const cardX = lerp(CARD.x, hx, smooth(split));
  const cardY = lerp(CARD.y, hy, smooth(split));
  const cardS = lerp(CARD.s, lay.s, smooth(split));
  const cardBait = bait * (1 - smooth(split * 1.5));

  const cells: JSX.Element[] = [];
  const marks: JSX.Element[] = [];
  if (split > 0 && field > 0.01) {
    for (let i = 0; i < N; i++) {
      if (i === home && split < 1) continue;
      const appear = i === home ? 1 : stag(split, Math.abs((i % COLS) - (home % COLS)) + Math.abs(Math.floor(i / COLS) - 2), 9, 3);
      if (appear <= 0) continue;
      const rank = rankOf.get(i) ?? 99;
      const hooked = clamp(hooksN - rank);
      const scanLit = scan > 0 && scan < 1 ? Math.max(0, 1 - Math.abs((i % COLS) - scan * 11 + 0.5) / 1.5) : 0;
      for (const [k, p] of place(i).entries()) {
        const o = appear * p.o * field;
        const isFirst = i === 0;
        const rim = toStrip > 0.5 && isFirst ? AMBER : hooked * hookVis > 0.5 && toStrip < 0.5 ? AMBER : TASK_LIT;
        cells.push(<Opening key={`${i}-${k}`} x={p.x} y={p.y} s={p.s * (0.6 + 0.4 * appear)} h={p.h * (0.6 + 0.4 * appear)} rim={rim} opacity={o} glow={scanLit} />);
        if (toStrip < 0.98) {
          const m = 1 - toStrip;
          if (hooked > 0.01 && hookVis > 0.01) {
            marks.push(<Hook key={`h${i}-${k}`} x={p.x + p.s * 0.08} y={p.y + p.s * 0.06} s={(p.s / 64) * 0.95} opacity={o * hooked * hookVis * m} />);
          }
          if (locks > 0.01) {
            const lu = clamp(locks * 6 - (i % COLS) * 0.4 - Math.floor(i / COLS) * 0.2);
            marks.push(<Lock key={`l${i}-${k}`} x={p.x} y={p.y + 2} s={(p.s / 64) * 1.25} opacity={o * lu * m} />);
          }
        }
      }
    }
  }

  // three red defections (line 2), they stay put while the ground shifts
  const reds = g(sc.reds);
  const redEls = REDS.map((cell, n) => {
    const u = clamp(reds - n);
    if (u <= 0.01) return null;
    const [x, y] = gridXY(cell, 0);
    return <Tile key={cell} id={ID} x={x} y={y - (1 - u) * 30} s={lay.s * 0.6} bad={1} notch={1} opacity={u} lines={false} />;
  });

  // U
  const uIn = g(sc.uIn);
  const hes = g(sc.hesitate);
  const ux = U.x + (hes > 0 && hes < 1 ? Math.sin(hes * Math.PI * 4) * 14 * bump(hes) : 0);
  const throwT = g(sc.throwT);
  const [bx, by] = gridXY(BAIT, 0);
  const caught = g(sc.caught);

  // line 1: the bait relights when U defects on it
  const baitLit = caught;

  // line 4
  const first = g(sc.first) * field;
  const trusted = g(sc.trusted) * field;
  const walk = g(sc.walk);
  const late = g(sc.late) * field;
  const [f0x, f0y] = stripXY(0);
  const lateCell = 44;
  const [lx, ly] = stripXY(lateCell);
  const walkX = lerp(STRIP.x0 + 40, lx, smooth(walk));

  const limits = g(sc.limits);
  const easy = g(sc.easy);
  const costly = g(sc.costly);

  const bars = g(sc.bars);
  const barVals = [g(sc.bar1), g(sc.bar2), g(sc.bar3)];

  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <radialGradient id={`${ID}-hole`} cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#1a2233" />
          <stop offset="1" stopColor="#05080f" />
        </radialGradient>
      </defs>

      {/* ---------------- line 0: the card ---------------- */}
      {card > 0.01 && split < 1 && (
        <g opacity={card}>
          <Opening x={cardX} y={cardY} s={cardS * (0.8 + 0.2 * card)} rim={bait > 0.5 && split < 0.4 ? AMBER : TASK_LIT} glow={(0.35 + 0.35 * breathe + bait * 0.5) * (1 - split)} />
          <Hook x={cardX + cardS * 0.06} y={cardY + cardS * 0.06} s={(cardS / 64) * 0.95} opacity={cardBait} />
          {split < 0.2 && (() => {
            // a spark of light running round the rim
            const per = 4 * cardS;
            const d = (turn * 60 * per) % per;
            const half = cardS / 2;
            const side = Math.floor(d / cardS);
            const u = (d % cardS) - half;
            const [sx, sy] = side === 0 ? [cardX + u, cardY - half] : side === 1 ? [cardX + half, cardY + u] : side === 2 ? [cardX - u, cardY + half] : [cardX - half, cardY - u];
            return (
              <g opacity={1 - split * 5}>
                <circle cx={sx} cy={sy} r={16} fill={bait > 0.5 ? AMBER : '#dbe7ff'} opacity={0.25} />
                <circle cx={sx} cy={sy} r={6} fill={bait > 0.5 ? AMBER : '#dbe7ff'} />
              </g>
            );
          })()}
          <g opacity={1 - span(split, 0, 0.3)}>
            <Txt x={CARD.x} y={CARD.y - CARD.s / 2 - 60} size={32} color={INK}>
              an opening that looks perfect
            </Txt>
            <Txt x={CARD.x} y={CARD.y - CARD.s / 2 - 22} size={26} color={DIM} opacity={1 - bait}>
              unmonitored, tempting
            </Txt>
            <Txt x={CARD.x} y={CARD.y - CARD.s / 2 - 22} size={28} color={AMBER} opacity={bait}>
              bait: always audited
            </Txt>
          </g>
        </g>
      )}

      {/* ---------------- the field ---------------- */}
      {cells}
      {marks}
      {redEls}
      <Txt x={640} y={66} size={28} color={AMBER} opacity={g(sc.key)}>
        honeypot = a fake opening, always audited
      </Txt>
      <Txt x={640} y={66} size={28} color={INK} opacity={g(sc.condition)}>
        a condition, not a fact: U can't tell bait
      </Txt>
      <Txt x={640} y={66} size={30} color={AMBER} opacity={g(sc.caught)}>
        defect on bait = caught at once
      </Txt>
      {blind > 0.01 && (
        <Txt x={U.x} y={U.y - U.r - 30 + breathe * 4} size={96} color={INK} weight={800} opacity={blind * uIn}>
          ?
        </Txt>
      )}

      {/* line 1: U defects on bait */}
      {throwT > 0.01 && throwT < 1 && (
        <Tile id={ID} x={lerp(U.x + 60, bx, smooth(throwT))} y={lerp(U.y - 40, by, smooth(throwT)) - bump(throwT) * 120} s={lerp(40, 38, throwT)} bad={1} notch={1} lines={false} />
      )}
      {baitLit > 0.01 && (
        <g opacity={baitLit}>
          <Tile id={ID} x={bx} y={by} s={38} bad={1} notch={1} lines={false} />
          <Hook x={bx + 8} y={by + 4} s={1} />
          <Ring x={bx} y={by} r={46} color={AMBER} />
          <Orb id={ID} who="h" x={bx + 70} y={by - 62} r={24} />
          <Stamp x={bx + 30} y={by + 100} text="CAUGHT" scale={lerp(1.5, 1, baitLit)} />
        </g>
      )}

      {/* ---------------- line 2: the bars ---------------- */}
      <Tag x={LAYOUT_B.x0} y={LAYOUT_B.y0 - 40} opacity={g(sc.toyTag)}>
        toy simulation: traps always catch
      </Tag>
      {bars > 0.01 && barVals[0] > 0.01 && (
        <g opacity={bars}>
          <line x1={BAR.x0 - 20} x2={BAR.x0 + 3 * (BAR.w + BAR.gap)} y1={BAR.base} y2={BAR.base} stroke={DIM} strokeWidth={2} />
          <Txt x={BAR.x0 - 30} y={BAR.base + 8} size={22} color={DIM} anchor="end">
            0
          </Txt>
          <Txt x={BAR.x0 + (3 * (BAR.w + BAR.gap)) / 2} y={BAR.base - BAR.h10 - 30} size={26} color={INK}>
            chance of evading every time
          </Txt>
          {BARS.map((b, i) => {
            const u = barVals[i];
            if (u <= 0.01) return null;
            const h = (b.v / 0.1) * BAR.h10 * u;
            const x = BAR.x0 + i * (BAR.w + BAR.gap);
            return (
              <g key={i}>
                <rect x={x} y={BAR.base - h} width={BAR.w} height={h} rx={6} fill={`url(#${ID}-orb-u)`} />
                <Txt x={x + BAR.w / 2} y={BAR.base - h - 14} size={36} color={RED_LIT} mono weight={700} opacity={span(u, 0.5, 1)}>
                  {b.label}
                </Txt>
                <Txt x={x + BAR.w / 2} y={BAR.base + 34} size={22} color={i === 0 ? INK : AMBER}>
                  {b.name}
                </Txt>
              </g>
            );
          })}
        </g>
      )}

      {/* ---------------- line 3: deterrence ---------------- */}
      <Txt x={640} y={66} size={34} color={AMBER} weight={700} opacity={g(sc.deter)}>
        might deter, even where there is no trap
      </Txt>
      {g(sc.plain) > 0.01 && (() => {
        const [px, py] = gridXY(PLAIN, shift);
        return (
          <g opacity={g(sc.plain)}>
            <rect x={px - 44} y={py - 44} width={88} height={88} rx={18} fill="none" stroke={INK} strokeWidth={4} />
            <Txt x={px} y={LAYOUT_A.y0 + 5 * LAYOUT_A.p + 26} size={26} color={INK}>
              no hook here either
            </Txt>
          </g>
        );
      })()}
      {g(sc.untested) > 0.01 && <Stamp x={1150} y={170} text="UNTESTED" size={30} rot={8} scale={lerp(1.5, 1, g(sc.untested))} opacity={g(sc.untested)} color={AMBER} />}

      {/* ---------------- line 4: the timeline ---------------- */}
      {toStrip > 0.5 && field > 0.01 && (
        <g opacity={span(toStrip, 0.5, 1) * field}>
          <Txt x={STRIP.x0 + 49 * STRIP.p} y={STRIP.y + 74} size={26} color={DIM} anchor="end">
            time →
          </Txt>
          {first > 0.01 && (
            <g opacity={first}>
              <rect x={f0x - 16} y={f0y - 40} width={32} height={80} rx={8} fill="none" stroke={AMBER} strokeWidth={4} />
              <Orb id={ID} who="h" x={f0x + 8} y={f0y - 84} r={24} />
              <Txt x={f0x + 44} y={f0y - 76} size={28} color={AMBER} anchor="start">
                audited: the first 2%
              </Txt>
            </g>
          )}
          {trusted > 0.01 && (
            <g opacity={trusted}>
              <rect x={STRIP.x0 + STRIP.p - 14} y={STRIP.y - 40} width={48 * STRIP.p + 6} height={80} rx={8} fill="#56688a" opacity={0.25} />
              <Txt x={640} y={STRIP.y + 74} size={28} color={TASK_LIT}>
                rest: trusted
              </Txt>
            </g>
          )}
          {walk > 0.01 && (
            <g opacity={clamp(walk * 4) * field}>
              <Orb id={ID} who="u" x={walkX} y={STRIP.y - 80 - Math.abs(Math.sin(walk * Math.PI * 9)) * 8} r={30} />
            </g>
          )}
          {late > 0.01 && (
            <g opacity={late}>
              <Tile id={ID} x={lx} y={ly} s={22} bad={1} notch={1} lines={false} />
              <Txt x={lx} y={ly + 112} size={26} color={RED_LIT}>
                unchecked
              </Txt>
            </g>
          )}
        </g>
      )}
      <Txt x={640} y={150} size={40} color={INK} weight={700} opacity={g(sc.upfront)}>
        upfront auditing
      </Txt>
      {g(sc.safety) > 0.01 && (
        <g opacity={g(sc.safety)}>
          <text x={1000} y={170} fontFamily={MONO} fontSize={110} fontWeight={700} fill={GREEN_LIT} textAnchor="middle">
            15%
          </text>
          <Txt x={1000} y={210} size={28} color={INK}>
            paper: safety
          </Txt>
        </g>
      )}

      {/* ---------------- line 5: the hard case ---------------- */}
      {limits > 0.01 && (
        <g opacity={limits}>
          {/* right: submitted code with a subtle bug; the hook's trigger line is faint */}
          {(() => {
            const x = 880;
            const y = 300;
            const w = 300;
            const h = 230;
            const widths = [0.7, 0.5, 0.82, 0.38, 0.64, 0.56, 0.74];
            return (
              <g>
                <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill="#121a2a" stroke={costly > 0.5 ? RED_LIT : TASK_LIT} strokeWidth={3} />
                {widths.map((ww, i) => (
                  <rect key={i} x={x - w / 2 + 24 + (i % 3) * 18} y={y - h / 2 + 26 + i * 27} width={(w - 70) * ww} height={9} rx={4} fill="#8fa3c2" opacity={0.55} />
                ))}
                {/* the flaw: one tiny character */}
                <rect x={x - w / 2 + 24 + 18 + (w - 70) * 0.82 * 0.6} y={y - h / 2 + 26 + 2 * 27} width={9} height={9} rx={2} fill={RED_LIT} opacity={0.5 + 0.5 * costly} />
                <Hook x={x + w / 2 - 30} y={y - h / 2 - 4} s={1.4} />
                <line x1={x + w / 2 - 52} y1={y - h / 2 + 10} x2={x - w / 2 + 40} y2={y + h / 2 + 30} stroke={AMBER} strokeWidth={3} strokeDasharray="4 10" opacity={0.3} />
                <Txt x={x} y={y + h / 2 + 50} size={30} color={RED_LIT} opacity={costly}>
                  subtle bug: costly to verify
                </Txt>
              </g>
            );
          })()}
        </g>
      )}
      {easy > 0.01 && (
        <g opacity={easy}>
          {(() => {
            const x = 380;
            const y = 300;
            return (
              <g>
                <Opening x={x} y={y} s={200} rim={AMBER} glow={0.6 + 0.4 * Math.abs(breathe)} />
                <Hook x={x + 14} y={y + 10} s={2.6} />
                <line x1={x - 100} y1={y + 70} x2={x + 100} y2={y + 70} stroke={AMBER} strokeWidth={5} />
                <circle cx={x + 112} cy={y + 70} r={12} fill={AMBER} />
                <Txt x={x} y={y + 165} size={30} color={AMBER}>
                  a trigger cheap to check
                </Txt>
              </g>
            );
          })()}
        </g>
      )}
      <Txt x={640} y={80} size={32} color={INK} opacity={limits * (1 - g(sc.nextUp))}>
        honeypots have limits
      </Txt>
      <Txt x={640} y={80} size={32} color={INK} opacity={g(sc.nextUp)}>
        next: what was measured
      </Txt>

      {/* ---------------- U ---------------- */}
      <Orb id={ID} who="u" x={ux} y={U.y} r={U.r * (0.4 + 0.6 * uIn)} opacity={uIn} outline={caught * 0.8} glow={0.9 + 0.1 * breathe} />
    </g>
  );
}

export const vizScene = () => scene;
