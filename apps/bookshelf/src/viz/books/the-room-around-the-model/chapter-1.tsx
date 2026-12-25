// The Room Around the Model, chapter 1: Sam's keys on a card, the small model scoring a coin flip, and the question.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  BAD,
  BIG,
  BLUE,
  Builder,
  Card,
  Cube,
  Dots,
  DIM,
  FONT,
  GOOD,
  INKD,
  Lattice,
  Lock,
  MUTED,
  T,
  TESTS,
  TEST_COUNTS,
  TEST_NAMES,
  bump,
  clamp,
  f2,
  lerp,
  mix,
  smooth,
  thousands,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const ID = 'the-room-around-the-model-1';

// ── the big card and its little play ────────────────────────────────────────
const CARD = { x: 640, y: 266, w: 820, h: 387 };
/** the play is drawn in these units, then scaled to the card */
const BASE = { w: 720, h: 340 };
const STACK = { w: 380, h: 250 };
const SMALL = { w: 270, h: 180 };
const ROW = 292;
/** the row of four named tests */
const ROW_Y = 220;
/** where each test card goes when the two yes-or-no tests come forward (BigToM and MMToM-QA get dials) */
const FORWARD = [
  { x: 400, yes: true },
  { x: 125, yes: false },
  { x: 880, yes: true },
  { x: 1155, yes: false },
];
const DIAL_Y = 250;
/** top of the coin-flip line on a dial, card units */
const COIN_TOP = -72;
/** the grids of answers sit here */
const GRID_Y = 232;
const KEY_C = '#b7791f';
const PRIYA_C = '#6b46a8';
const DRAWER = { x: -235, y: 42 };
const SHELF = { x: 232, y: -36 };
const SAM_HOME = -105;

// The 100 answers: which ones are right, scattered evenly.
function rightSet(n: number, seed: number): Set<number> {
  const r = mulberry32(seed);
  const idx = Array.from({ length: 100 }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return new Set(idx.slice(0, n));
}
const RIGHT49 = rightSet(49, 41);
const RIGHT62 = rightSet(62, 62);
const revealOrder = (() => {
  const r = mulberry32(7);
  return Array.from({ length: 100 }, (_, i) => (i % 10) * 0.6 + Math.floor(i / 10) * 0.4 + r() * 2);
})();
const REVEAL_MAX = Math.max(...revealOrder);

// letters of the question that tangle
const QUESTION = ['Where will', 'Sam look?'];
const tangleRand = mulberry32(19);
const TANGLE = QUESTION.map((ln) => Array.from(ln).map(() => ({ dx: (tangleRand() - 0.5) * 16, dy: (tangleRand() - 0.5) * 22, r: (tangleRand() - 0.5) * 70 })));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: the little play
  const cardIn = tl.channel('cardIn', 0);
  tl.tween(cardIn, 1, { at: 0.2, dur: 0.9, ease: ease.enter });
  const samX = tl.channel('samX', -470);
  tl.tween(samX, SAM_HOME, { at: voice.on(0, 'Sam') - 0.5, dur: 0.9, ease: ease.enter });
  const keyIn = tl.channel('keyIn', 0); // hand → drawer
  tl.tween(keyIn, 1, { at: voice.on(0, 'puts'), dur: 0.9, ease: ease.move });
  tl.tween(samX, -480, { at: voice.on(0, 'leaves'), dur: 1.1, ease: ease.move });
  const priyaX = tl.channel('priyaX', 470);
  tl.tween(priyaX, 40, { at: voice.on(0, 'While'), dur: 0.9, ease: ease.enter });
  const keyMove = tl.channel('keyMove', 0); // drawer → shelf
  tl.tween(keyMove, 1, { at: voice.on(0, 'moves'), dur: 1.0, ease: ease.move });
  tl.tween(priyaX, 480, { at: voice.after(0, 'shelf') + 0.1, dur: 1.1, ease: ease.move });
  tl.tween(samX, SAM_HOME, { at: voice.on(0, 'Where'), dur: 1.0, ease: ease.enter });
  const qmark = tl.channel('qmark', 0);
  tl.tween(qmark, 1, { at: voice.on(0, 'Where'), dur: 0.5, ease: ease.pop });

  // line 1: the drawer, and what Sam believes
  const answer = tl.channel('answer', 0);
  tl.tween(answer, 1, { at: voice.on(1, 'drawer'), dur: 0.6, ease: ease.enter });
  const bubble = tl.channel('bubble', 0);
  tl.tween(bubble, 1, { at: voice.on(1, 'believes'), dur: 0.7, ease: ease.pop });
  const tom = tl.channel('tom', 0);
  tl.tween(tom, 1, { at: voice.on(1, 'theory'), dur: 0.6, ease: ease.enter });

  // line 2: a set of questions, a benchmark, four of them
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: voice.on(2, 'sets'), dur: 1.2, ease: ease.move });
  tl.tween(tom, 0, { at: voice.on(2, 'sets'), dur: 0.5, ease: ease.enter });
  tl.tween(bubble, 0, { at: voice.on(2, 'sets'), dur: 0.4, ease: ease.enter });
  const brk = tl.channel('brk', 0);
  tl.tween(brk, 1, { at: voice.on(2, 'benchmark'), dur: 0.6, ease: ease.enter });
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.after(2, 'sets') + 0.4, dur: 2.6, ease: ease.linear });
  const fan = tl.channel('fan', 0);
  tl.tween(fan, 1, { at: voice.on(2, 'four'), dur: 1.0, ease: ease.move });
  // 3,900 questions: the four counts are added up, card by card
  const tally = tl.channel('tally', 0);
  tl.tween(tally, 1, { at: voice.on(2, '3,900'), dur: 1.3, ease: ease.linear });
  // the small model arrives, named in full once
  const cubeIn = tl.channel('cubeIn', 0);
  tl.tween(cubeIn, 1, { at: voice.on(2, 'small') - 0.1, dur: 0.9, ease: ease.enter });
  const fullName = tl.channel('fullName', 0);
  tl.tween(fullName, 1, { at: voice.on(2, 'GPT') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fullName, 0, { at: voice.at(3) + 0.3, dur: 0.6, ease: ease.enter });

  // line 3: the small model reads them; two dials; a coin flip
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(3, 'On'), dur: 0.9, ease: ease.linear });
  tl.tween(brk, 0, { at: voice.on(3, 'yes'), dur: 0.5, ease: ease.enter });
  const dial = tl.channel('dial', 0); // the two yes-or-no tests come forward, the other two step back
  tl.tween(dial, 1, { at: voice.on(3, 'yes'), dur: 1.1, ease: ease.move });
  const face0 = tl.channel('face0', 0);
  tl.tween(face0, 1, { at: voice.on(3, 'BigToM'), dur: 0.6, ease: ease.enter });
  const face2 = tl.channel('face2', 0);
  tl.tween(face2, 1, { at: voice.on(3, 'MMToM'), dur: 0.6, ease: ease.enter });
  const n1 = tl.channel('n1', 0);
  tl.tween(n1, 50, { at: voice.on(3, '50') - 0.12, dur: 0.45, ease: ease.enter });
  const n2 = tl.channel('n2', 0);
  tl.tween(n2, 41, { at: voice.on(3, '41') - 0.12, dur: 0.45, ease: ease.enter });
  const coin = tl.channel('coin', 0);
  tl.tween(coin, 1, { at: voice.on(3, 'coin'), dur: 0.6, ease: ease.enter });
  const half = tl.channel('half', 0);
  tl.tween(half, 1, { at: voice.on(3, 'gets half'), dur: 0.5, ease: ease.enter });

  // line 4: across all four, 100 answers, 49 right
  const merge = tl.channel('merge', 0);
  tl.tween(merge, 1, { at: voice.at(4), dur: 1.2, ease: ease.move });
  tl.tween(coin, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(4, '49') - 0.5, dur: 0.6, ease: ease.linear });
  const outOf = tl.channel('outOf', 0);
  tl.tween(outOf, 1, { at: voice.on(4, 'out'), dur: 0.4, ease: ease.enter });
  const key = tl.channel('key', 0);
  tl.tween(key, 1, { at: voice.on(4, 'averages'), dur: 0.6, ease: ease.enter });

  // line 5: the bigger model, 62
  const big = tl.channel('big', 0);
  tl.tween(big, 1, { at: voice.on(5, 'bigger'), dur: 1.0, ease: ease.move });
  const bigName = tl.channel('bigName', 0);
  tl.tween(bigName, 1, { at: voice.on(5, 'GPT') - 0.1, dur: 0.5, ease: ease.enter });
  const count2 = tl.channel('count2', 0);
  tl.tween(count2, 1, { at: voice.on(5, '62') - 0.5, dur: 0.6, ease: ease.linear });

  // line 6: distillation pours the big model into the small one
  const clear = tl.channel('clear', 0);
  tl.tween(clear, 1, { at: voice.on(6, 'training') - 0.3, dur: 0.6, ease: ease.enter });
  const pourPos = tl.channel('pourPos', 0);
  tl.tween(pourPos, 1, { at: voice.on(6, 'training') - 0.3, dur: 1.1, ease: ease.move });
  const pour = tl.channel('pour', 0);
  tl.tween(pour, 1, { at: voice.on(6, 'training'), dur: 0.8, ease: ease.enter });
  const distil = tl.channel('distil', 0);
  tl.tween(distil, 1, { at: voice.on(6, 'distillation'), dur: 0.6, ease: ease.enter });
  const shade = tl.channel('shade', 0);
  tl.tween(shade, 1, { at: voice.on(6, 'changes'), dur: 0.9, ease: ease.move });

  // line 7: maybe it's the question
  const bigOut = tl.channel('bigOut', 0);
  tl.tween(bigOut, 1, { at: voice.at(7), dur: 0.9, ease: ease.move });
  tl.tween(pour, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(distil, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  const qcard = tl.channel('qcard', 0);
  tl.tween(qcard, 1, { at: voice.at(7) + 0.2, dur: 0.7, ease: ease.enter });
  const tangle = tl.channel('tangle', 0);
  tl.tween(tangle, 1, { at: voice.on(7, 'how'), dur: 0.9, ease: ease.move });
  tl.tween(shade, 0, { at: voice.on(7, 'not only'), dur: 0.9, ease: ease.move });

  // line 8: the question, a lock, the builder
  tl.tween(qcard, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.at(8), dur: 1.0, ease: ease.move });
  const builder = tl.channel('builder', 0);
  tl.tween(builder, 1, { at: voice.on(8, 'strong'), dur: 1.1, ease: ease.linear });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(8, 'better'), dur: 0.6, ease: ease.enter });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(8, 'without'), dur: 0.7, ease: ease.move });

  // line 9: the model stays, the room changes
  tl.tween(ask, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  const stays = tl.channel('stays', 0);
  tl.tween(stays, 1, { at: voice.on(9, 'stays'), dur: 0.6, ease: ease.enter });
  const rails = tl.channel('rails', 0);
  tl.tween(rails, 1, { at: voice.on(9, 'build'), dur: 1.4, ease: ease.draw });
  const room = tl.channel('room', 0);
  tl.tween(room, 1, { at: voice.on(9, 'build'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, drop, cardIn, samX, keyIn, priyaX, keyMove, qmark, answer, bubble, tom, shrink, brk, fan, tally, cubeIn,
    fullName, scan, dial, face0, face2, n1, n2, coin, half, merge, count, outOf, key, big, bigName, count2, clear, pourPos,
    pour, distil, shade, bigOut, qcard, tangle, lift, builder, ask, lock, stays, rails, room,
  };
}
const scene = buildScene();

// ── drawing helpers ─────────────────────────────────────────────────────────
function Figure({ x, color, label, hair = false, o = 1 }: { x: number; color: string; label: string; hair?: boolean; o?: number }) {
  if (o <= 0.01) return null;
  const ph = x * 0.085;
  const sw = Math.sin(ph) * 15;
  return (
    <g opacity={o}>
      <circle cx={f2(x)} cy={-4} r={16} fill="none" stroke={color} strokeWidth={4.5} />
      {hair && <path d={`M${f2(x - 15)},${-10} q15,-22 30,0 q4,10 12,18`} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" />}
      <line x1={f2(x)} y1={12} x2={f2(x)} y2={74} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      <line x1={f2(x)} y1={74} x2={f2(x - sw)} y2={130} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      <line x1={f2(x)} y1={74} x2={f2(x + sw)} y2={130} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      <line x1={f2(x)} y1={30} x2={f2(x - 22 + sw * 0.4)} y2={62} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      <line x1={f2(x)} y1={30} x2={f2(x + 22 - sw * 0.4)} y2={62} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      <text x={f2(x)} y={-34} fontSize={28} fontWeight={700} fill={color} textAnchor="middle" fontFamily={FONT}>
        {label}
      </text>
    </g>
  );
}

function Key({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${f2(x)},${f2(y)}) scale(${f2(s)})`} opacity={o}>
      <circle cx={-10} cy={0} r={8} fill="none" stroke={KEY_C} strokeWidth={4.5} />
      <line x1={-2} y1={0} x2={18} y2={0} stroke={KEY_C} strokeWidth={4.5} strokeLinecap="round" />
      <line x1={12} y1={0} x2={12} y2={7} stroke={KEY_C} strokeWidth={4} strokeLinecap="round" />
      <line x1={18} y1={0} x2={18} y2={6} stroke={KEY_C} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

function Dresser({ glow = 0, mini = false }: { glow?: number; mini?: boolean }) {
  const st = { fill: 'none', stroke: INKD, strokeWidth: mini ? 3 : 3.5 };
  return (
    <g>
      <rect x={-300} y={10} width={130} height={120} rx={6} {...st} />
      <rect x={-290} y={22} width={110} height={40} rx={4} {...st} fill={glow > 0.01 ? mix('#f2efe6', GOOD, 0.35 * glow) : 'none'} />
      <rect x={-290} y={72} width={110} height={46} rx={4} {...st} />
      <circle cx={-235} cy={42} r={0} fill={INKD} />
      <line x1={-247} y1={95} x2={-223} y2={95} stroke={INKD} strokeWidth={3.5} strokeLinecap="round" />
      {glow > 0.01 && <rect x={-298} y={14} width={126} height={56} rx={8} fill="none" stroke="#0f9d6b" strokeWidth={4} opacity={glow} />}
    </g>
  );
}

function Shelf() {
  return (
    <g>
      <line x1={175} y1={-20} x2={325} y2={-20} stroke={INKD} strokeWidth={5} strokeLinecap="round" />
      <path d="M190,-20 v24 h18" fill="none" stroke={INKD} strokeWidth={3} />
      <path d="M310,-20 v24 h-18" fill="none" stroke={INKD} strokeWidth={3} />
      <rect x={282} y={-66} width={12} height={46} rx={2} fill="none" stroke={INKD} strokeWidth={3} />
      <rect x={297} y={-58} width={12} height={38} rx={2} fill="none" stroke={INKD} strokeWidth={3} />
    </g>
  );
}

const qBezier = (a: { x: number; y: number }, c: { x: number; y: number }, b: { x: number; y: number }, u: number) => ({
  x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x,
  y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y,
});

/** the dial on a yes-or-no card: 0 at left, 50 straight up, 100 at right */
function DialFace({ v, o, coin, bad }: { v: number; o: number; coin: number; bad: number }) {
  if (o <= 0.01) return null;
  const R = 92;
  const cy = 40;
  const ang = (val: number) => Math.PI * (1 - val / 100);
  const pt = (val: number, r: number) => ({ x: Math.cos(ang(val)) * r, y: cy - Math.sin(ang(val)) * r });
  const ticks = Array.from({ length: 11 }, (_, i) => i * 10);
  const tip = pt(v, R - 14);
  const col = mix(INKD, '#d6264f', bad);
  return (
    <g opacity={o}>
      <path d={`M${-R},${cy} A${R},${R} 0 0 1 ${R},${cy}`} fill="none" stroke="#cfc8b6" strokeWidth={12} strokeLinecap="round" />
      <path
        d={`M${-R},${cy} A${R},${R} 0 0 1 ${f2(pt(v, R).x)},${f2(pt(v, R).y)}`}
        fill="none"
        stroke={col}
        strokeWidth={12}
        strokeLinecap="round"
        opacity={v > 0.5 ? 0.85 : 0}
      />
      {ticks.map((tk) => {
        const a = pt(tk, R + 12);
        const b = pt(tk, R + (tk === 50 ? 26 : 18));
        return <line key={tk} x1={f2(a.x)} y1={f2(a.y)} x2={f2(b.x)} y2={f2(b.y)} stroke={INKD} strokeWidth={tk === 50 ? 3 : 1.6} opacity={0.6} />;
      })}
      {coin > 0.01 && <line x1={0} y1={cy} x2={0} y2={COIN_TOP} stroke="#0f766e" strokeWidth={3} strokeDasharray="6 5" opacity={coin} />}
      <line x1={0} y1={cy} x2={f2(tip.x)} y2={f2(tip.y)} stroke={col} strokeWidth={5} strokeLinecap="round" />
      <circle cx={0} cy={cy} r={8} fill={col} />
      <text x={0} y={cy + 86} fontSize={68} fontWeight={800} fill={col} textAnchor="middle" fontFamily={FONT} opacity={clamp(v / 4)}>
        {Math.round(v)}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const cardIn = s.get(scene.cardIn);
  const samX = s.get(scene.samX);
  const keyIn = s.get(scene.keyIn);
  const priyaX = s.get(scene.priyaX);
  const keyMove = s.get(scene.keyMove);
  const qmark = s.get(scene.qmark);
  const answer = s.get(scene.answer);
  const bubble = s.get(scene.bubble);
  const tom = s.get(scene.tom);
  const shrink = s.get(scene.shrink);
  const drop = s.get(scene.drop);
  const brk = s.get(scene.brk);
  const fan = s.get(scene.fan);
  const tally = s.get(scene.tally);
  const cubeIn = s.get(scene.cubeIn);
  const fullName = s.get(scene.fullName);
  const scan = s.get(scene.scan);
  const dial = s.get(scene.dial);
  const face0 = s.get(scene.face0);
  const face2 = s.get(scene.face2);
  const key = s.get(scene.key);
  const bigName = s.get(scene.bigName);
  const n1 = s.get(scene.n1);
  const n2 = s.get(scene.n2);
  const coin = s.get(scene.coin);
  const half = s.get(scene.half);
  const merge = s.get(scene.merge);
  const count = s.get(scene.count);
  const outOf = s.get(scene.outOf);
  const big = s.get(scene.big);
  const count2 = s.get(scene.count2);
  const clear = s.get(scene.clear);
  const pourPos = s.get(scene.pourPos);
  const pour = s.get(scene.pour);
  const distil = s.get(scene.distil);
  const shade = s.get(scene.shade);
  const bigOut = s.get(scene.bigOut);
  const qcard = s.get(scene.qcard);
  const tangle = s.get(scene.tangle);
  const lift = s.get(scene.lift);
  const builder = s.get(scene.builder);
  const ask = s.get(scene.ask);
  const lock = s.get(scene.lock);
  const stays = s.get(scene.stays);
  const rails = s.get(scene.rails);
  const room = s.get(scene.room);

  const t = s.t;
  const yaw = 0.55 + life * Math.PI * 2;

  // ── the cards (lines 0–4) ──
  const cards: ReactNode[] = [];
  const bob = Math.sin(life * 40) * 3;
  const stackGone = merge > 0.99;
  if (cardIn > 0.01 && !stackGone) {
    for (let i = 3; i >= 0; i--) {
      // where card i sits: one pile → a row of four → two big dials (0, 1) → merged into the grid
      const rowX = 640 + (i - 1.5) * ROW;
      let x = lerp(CARD.x, rowX, fan);
      let y = lerp(lerp(CARD.y + bob, 262, shrink), ROW_Y, fan);
      let w = lerp(lerp(CARD.w, STACK.w, shrink), SMALL.w, fan);
      let h = lerp(lerp(CARD.h, STACK.h, shrink), SMALL.h, fan);
      let o = cardIn;
      let cs = 1;
      if (i > 0 && fan < 0.01) {
        // before the fan the other three drop in, one by one, behind the first: a set of questions
        const pi = smooth(drop * 3.2 - (i - 1) * 1.1);
        x += i * 12;
        y -= i * 12 + (1 - pi) * 120;
        o = clamp(pi * 3);
      }
      // the two yes-or-no tests come forward for their dials; the other two step back, dimmed, in place
      const fw = FORWARD[i];
      const dd = smooth(dial);
      x = lerp(x, fw.x, dd);
      y = lerp(y, DIAL_Y, dd);
      if (fw.yes) {
        w = lerp(w, 300, dd);
        h = lerp(h, 300, dd);
      } else {
        cs = lerp(1, 0.6, dd);
        o *= lerp(1, 0.42, dd);
      }
      // all four come back together into one square that turns into dots
      const back = smooth(merge);
      if (merge > 0) {
        x = lerp(x, 640, back);
        y = lerp(y, GRID_Y, back);
        w = lerp(w, 290, back);
        h = lerp(h, 290, back);
        cs = lerp(cs, 1, back);
        if (!fw.yes) o = lerp(o, cardIn, back);
        o *= 1 - smooth((merge - 0.6) / 0.4);
      }
      const sc = w / BASE.w;
      const scanLit = cubeIn > 0 ? bump(scan * 4 - i, 0, 1) : 0;
      // each card lights as its questions are added to the count
      const tallied = bump(tally * 4.4 - i, 0, 1.2);
      const isFront = i === 0 && fan < 0.01;
      const nameO = clamp(fan * 2 - 1) * (1 - clamp(merge * 3));
      const countO = nameO * (1 - clamp(dial * 2));
      const face = i === 0 ? face0 : i === 2 ? face2 : 0;
      cards.push(
        <g key={i}>
          {Math.max(scanLit, tallied) > 0.01 && (
            <rect
              x={f2(x - w / 2 - 8)}
              y={f2(y - h / 2 - 8)}
              width={f2(w + 16)}
              height={f2(h + 16)}
              rx={18}
              fill="none"
              stroke={scanLit > tallied ? BLUE : TESTS[i]}
              strokeWidth={4}
              opacity={Math.max(scanLit, tallied)}
            />
          )}
          <Card x={x} y={y} w={w} h={h} o={o} s={cs} edge={fan > 0.01 || merge > 0 ? mix('#f2efe6', TESTS[i], Math.max(fan, merge > 0 ? 1 : 0)) : undefined}>
            {/* the test's name, big, and its size, small */}
            {nameO > 0.01 && (
              <g opacity={nameO}>
                <text x={f2(-w / 2 + 20)} y={f2(-h / 2 + 48)} fontSize={34} fontWeight={800} fill={INKD} fontFamily={FONT}>
                  {TEST_NAMES[i]}
                </text>
                <text x={f2(-w / 2 + 21)} y={f2(-h / 2 + 76)} fontSize={22} fontWeight={600} fill="#6b6458" fontFamily={FONT} opacity={countO / Math.max(nameO, 0.01)}>
                  {thousands(TEST_COUNTS[i])} questions
                </text>
              </g>
            )}
            {/* the little play, only on the front card while it's big */}
            {isFront && shrink < 0.95 && (
              <g transform={`scale(${f2(sc)})`} opacity={clamp(1 - shrink * 1.6)}>
                <clipPath id={`${ID}-clip`}>
                  <rect x={-BASE.w / 2} y={-BASE.h / 2} width={BASE.w} height={BASE.h} rx={12} />
                </clipPath>
                <g clipPath={`url(#${ID}-clip)`}>
                  <line x1={-340} y1={130} x2={340} y2={130} stroke={INKD} strokeWidth={2} opacity={0.3} />
                  <Dresser glow={answer} />
                  <Shelf />
                  <text x={-235} y={160} fontSize={22} fontWeight={600} fill="#6b6458" textAnchor="middle" fontFamily={FONT}>
                    drawer
                  </text>
                  <text x={250} y={30} fontSize={22} fontWeight={600} fill="#6b6458" textAnchor="middle" fontFamily={FONT}>
                    shelf
                  </text>
                  <Figure x={samX} color={INKD} label="Sam" />
                  <Figure x={priyaX} color={PRIYA_C} label="Priya" hair />
                  {(() => {
                    // the keys: in Sam's hand → the drawer → the shelf
                    const hand = { x: samX + 24, y: 62 };
                    let k = qBezier(hand, { x: (hand.x + DRAWER.x) / 2, y: -10 }, DRAWER, keyIn);
                    if (keyMove > 0) k = qBezier(DRAWER, { x: 0, y: -150 }, SHELF, keyMove);
                    return <Key x={k.x} y={k.y} s={1.5} o={1} />;
                  })()}
                  {qmark > 0.01 && (
                    <g opacity={qmark}>
                      <text x={-235} y={f2(-20 - 10 * qmark)} fontSize={56} fontWeight={800} fill={mix('#8a8170', '#0f9d6b', answer)} textAnchor="middle" fontFamily={FONT}>
                        {answer > 0.5 ? '✓' : '?'}
                      </text>
                      <text x={232} y={f2(-78 - 10 * qmark)} fontSize={56} fontWeight={800} fill="#8a8170" textAnchor="middle" fontFamily={FONT} opacity={1 - answer}>
                        ?
                      </text>
                    </g>
                  )}
                  {bubble > 0.01 && (
                    <g opacity={clamp(bubble)} transform={`translate(0,${f2(Math.sin(life * 25) * 3)})`}>
                      <circle cx={f2(samX + 30)} cy={-4} r={5} fill="none" stroke={INKD} strokeWidth={2.5} />
                      <circle cx={f2(samX + 58)} cy={-24} r={8} fill="none" stroke={INKD} strokeWidth={2.5} />
                      <ellipse cx={f2(samX + 145)} cy={-92} rx={f2(80 * bubble)} ry={f2(52 * bubble)} fill="#fffdf6" stroke={INKD} strokeWidth={3} />
                      <g transform={`translate(${f2(samX + 145)},-92) scale(${f2(0.44 * bubble)})`}>
                        <rect x={-75} y={-30} width={150} height={60} rx={8} fill={mix('#fffdf6', GOOD, 0.3)} stroke={INKD} strokeWidth={6} />
                        <Key x={-12} y={0} s={2.6} />
                      </g>
                    </g>
                  )}
                </g>
              </g>
            )}
            {/* written questions: grey lines once the card is small */}
            {shrink > 0.3 && dial < 0.5 && merge < 0.3 && (
              <g opacity={clamp((shrink - 0.5) * 2) * (1 - clamp(dial * 3)) * (1 - clamp(merge * 4))}>
                {[0, 1, 2, 3].map((r) => (
                  <rect
                    key={r}
                    x={f2(-w * 0.38)}
                    y={f2(lerp(-h * 0.22, -h / 2 + 98, fan) + r * lerp(h * 0.15, 19, fan))}
                    width={f2(w * (r === 3 ? 0.45 : 0.76))}
                    height={f2(lerp(9, 7, fan))}
                    rx={4}
                    fill="#b9b2a2"
                  />
                ))}
              </g>
            )}
            {fw.yes && <DialFace v={i === 0 ? n1 : n2} o={face * (1 - clamp(merge * 3))} coin={coin} bad={i === 2 ? half : 0} />}
          </Card>
        </g>,
      );
    }
  }

  // ── the cube's place across the chapter ──
  // while the grids are up (lines 4–5) the cubes sit a little lower, to leave room for the grid's key
  const gridPhase = smooth(merge) * (1 - clear);
  let cubeX = 640;
  let cubeY = lerp(640, 480, cubeIn) + 26 * gridPhase;
  cubeX = lerp(lerp(cubeX, 600, merge), 330, big * (1 - pourPos));
  if (pourPos > 0) cubeX = lerp(330, 640, pourPos);
  cubeY = lerp(cubeY, 400, lift);
  const cubeColor = mix(BLUE, '#b9a2ff', shade);

  // the grids of answers (lines 4–5)
  const gridO = smooth((merge - 0.55) / 0.45) * (1 - clear);
  const g1x = lerp(600, 330, big);
  const g2x = 900;
  const gridAt = (gx: number, p: number, set: Set<number>) => (
    <Dots
      x={gx - 140}
      y={GRID_Y - 140}
      cols={10}
      rows={10}
      gap={28}
      r={9.5}
      color={(i) => {
        const lit = clamp(p * (REVEAL_MAX + 1.2) - revealOrder[i], 0, 1);
        if (lit <= 0) return { fill: DIM, o: 1 };
        return { fill: mix('#6b7488', set.has(i) ? GOOD : BAD, lit), o: 1, r: 9.5 + bump(lit, 0, 1) * 3 };
      }}
    />
  );
  const shown = (p: number, set: Set<number>) => {
    let k = 0;
    for (let i = 0; i < 100; i++) if (set.has(i) && p * (REVEAL_MAX + 1.2) - revealOrder[i] >= 1) k++;
    return k;
  };

  // the bigger model
  const bigO = big * (1 - bigOut);
  const bigX = lerp(900, 330, pourPos) - bigOut * 500;
  const bigY = lerp(486 + 26 * gridPhase, 235, pourPos);

  // the pour: grains of light from the big cube into the small one
  const grains: ReactNode[] = [];
  if (pour > 0.01) {
    const a = { x: bigX + 30, y: bigY + 20 };
    const b = { x: cubeX - 10, y: cubeY - 30 };
    const c = { x: (a.x + b.x) / 2 + 90, y: Math.min(a.y, b.y) - 30 };
    for (let i = 0; i < 44; i++) {
      const u = (life * 70 + i / 44) % 1;
      const p = qBezier(a, c, b, u);
      const wob = Math.sin(i * 2.3 + life * 300) * 7 * Math.sin(u * Math.PI);
      grains.push(
        <circle key={i} cx={f2(p.x + wob)} cy={f2(p.y - wob * 0.5)} r={f2(2.5 + 3.5 * Math.sin(u * Math.PI))} fill={mix(BIG, '#b9a2ff', u)} opacity={pour * (0.35 + 0.65 * Math.sin(u * Math.PI))} />,
      );
    }
    grains.push(
      <path
        key="arc"
        d={`M${f2(a.x)},${f2(a.y)} Q${f2(c.x)},${f2(c.y)} ${f2(b.x)},${f2(b.y)}`}
        fill="none"
        stroke={BIG}
        strokeWidth={22}
        opacity={0.12 * pour}
        strokeLinecap="round"
      />,
    );
  }

  // the room's view (line 9)
  const view = { cx: 640, cy: 400, s: 118, yaw: yaw * 0.5 + 0.3, pitch: 0.36 };
  const builderFlicker = builder < 1 ? clamp(0.3 + 0.7 * Math.abs(Math.sin(builder * 19)) * builder + builder * 0.5) : 1;

  const smallLabelO = cubeIn * (1 - clamp(qcard * 0)) * 1;
  const labelX = rails > 0 || room > 0 ? lerp(cubeX + 62, 820, room) : cubeX + 62;
  const labelY = lerp(cubeY + 12, 412, room);

  return (
    <g>
      {cards}

      {/* theory of mind, under the card */}
      <T x={640} y={494} size={36} o={tom} color={'#f2efe6'}>
        theory of mind
      </T>
      <T x={1050} y={494} size={22} o={cardIn * (1 - clamp(shrink * 3))} color={MUTED} weight={500} anchor="end">
        an example
      </T>

      {/* benchmark bracket → 4 tests */}
      {brk > 0.01 && (
        <g opacity={brk}>
          {(() => {
            const x0 = lerp(450, 68, fan);
            const x1 = lerp(866, 1212, fan);
            const y0 = lerp(402, ROW_Y + 106, fan);
            return (
              <g>
                <path d={`M${f2(x0)},${f2(y0)} v12 H${f2(x1)} v-12`} fill="none" stroke={'#f2efe6'} strokeWidth={2.5} opacity={0.8} />
                <T x={640} y={lerp(454, ROW_Y + 156, fan)} size={34} o={1 - clamp(fan * 3)}>
                  benchmark
                </T>
              </g>
            );
          })()}
        </g>
      )}
      {/* 4 tests, and the questions in them added up; it moves above the cards when the dials come */}
      {(() => {
        const o = clamp(fan * 2 - 1) * (1 - clamp(merge * 3));
        if (o <= 0.01) return null;
        // the running sum: each card's questions join the count in turn
        let sum = 0;
        TEST_COUNTS.forEach((c, i) => (sum += tally * 4.4 - i > 0 ? c : 0));
        const dd = smooth(dial);
        return (
          <T x={640} y={lerp(ROW_Y + 156, 66, dd)} size={lerp(34, 30, dd)} o={o}>
            4 tests
            <tspan opacity={clamp(tally * 6)} fill={'#f2efe6'}>
              {' · '}
              <tspan fontWeight={800}>{thousands(sum)}</tspan> questions
            </tspan>
          </T>
        );
      })()}

      {/* coin flip: the 50 line on both dials */}
      {coin > 0.01 && (
        <g opacity={coin * (1 - clamp(merge * 3))}>
          <line x1={400} y1={DIAL_Y + COIN_TOP} x2={562} y2={DIAL_Y + COIN_TOP} stroke="#5eead4" strokeWidth={2.5} strokeDasharray="7 6" opacity={0.7} />
          <line x1={718} y1={DIAL_Y + COIN_TOP} x2={880} y2={DIAL_Y + COIN_TOP} stroke="#5eead4" strokeWidth={2.5} strokeDasharray="7 6" opacity={0.7} />
          <T x={640} y={DIAL_Y + COIN_TOP + 8} size={30} color="#99f6e4">
            coin flip
          </T>
          <T x={640} y={DIAL_Y + COIN_TOP + 42} size={30} color="#99f6e4">
            = half
          </T>
        </g>
      )}

      {/* grids */}
      {gridO > 0.01 && (
        <g opacity={gridO}>
          {gridAt(g1x, count, RIGHT49)}
          <T x={g1x + 166} y={GRID_Y + 52} size={120} anchor="start" weight={800} o={clamp(count * 8)}>
            {shown(count, RIGHT49)}
          </T>
          <T x={g1x + 171} y={GRID_Y + 106} size={28} anchor="start" color={MUTED} weight={500} o={outOf}>
            out of 100
          </T>
          {big > 0.01 && (
            <g opacity={big}>
              {gridAt(g2x, count2, RIGHT62)}
              <T x={g2x + 166} y={GRID_Y + 52} size={120} anchor="start" weight={800} o={clamp(count2 * 8)}>
                {shown(count2, RIGHT62)}
              </T>
            </g>
          )}
          {/* what a dot is */}
          <T x={lerp(600, 615, big)} y={GRID_Y + 172} size={22} weight={600} color={MUTED} o={key}>
            1 dot = 1 of 100 questions · <tspan fill={GOOD}>green right</tspan> · <tspan fill={BAD}>red wrong</tspan> · a sketch
          </T>
        </g>
      )}

      {/* the bigger model: named at its side, then above it while it pours */}
      {bigO > 0.01 && (
        <g>
          <Cube id={`${ID}-big`} x={bigX} y={bigY} size={52 * lerp(0.7, 1, smooth(big))} yaw={yaw + 0.4} color={BIG} o={bigO} />
          {[0, 1].map((k) => {
            // k = 0 beside it (line 5), k = 1 above it while it pours (line 6)
            const o = bigO * (k === 0 ? 1 - smooth(pourPos * 2) : smooth(pourPos * 2 - 1));
            const x = k === 0 ? bigX + 86 : bigX;
            const y = k === 0 ? bigY + 2 : bigY - 118;
            const a = k === 0 ? 'start' : 'middle';
            return (
              <g key={k} opacity={o}>
                <T x={x} y={y} size={30} anchor={a} color={BIG}>
                  bigger model
                </T>
                <T x={x + (k === 0 ? 1 : 0)} y={y + 34} size={26} anchor={a} color={BIG} weight={500} o={bigName}>
                  GPT-5.4
                </T>
              </g>
            );
          })}
        </g>
      )}
      {grains}
      <T x={560} y={300} size={34} o={distil} color={'#cdbfff'} anchor="start">
        distillation
      </T>

      {/* the question card, tangled */}
      {qcard > 0.01 && (
        <g>
          <Card x={640} y={222 + (1 - qcard) * -40} w={360} h={186} o={qcard} rot={Math.sin(t * 31) * 2.5 * bump(tangle, 0, 1)}>
            {QUESTION.map((ln, li) => {
              // one text per line; each letter is nudged and turned by its own amount as the words tangle
              const offs = TANGLE[li];
              const dx = offs.map((o, ci) => f2((o.dx - (ci > 0 ? offs[ci - 1].dx : 0)) * tangle)).join(' ');
              const dy = offs.map((o, ci) => f2((o.dy - (ci > 0 ? offs[ci - 1].dy : 0)) * tangle)).join(' ');
              const rot = offs.map((o) => f2(o.r * tangle)).join(' ');
              return (
                <text key={li} x={0} y={-12 + li * 56} fontSize={40} fontWeight={800} fill={INKD} textAnchor="middle" fontFamily={FONT} dx={dx} dy={dy} rotate={rot}>
                  {ln}
                </text>
              );
            })}
          </Card>
          <T x={640} y={370} size={32} o={qcard * tangle} color="#f2efe6">
            the question, not the skill?
          </T>
        </g>
      )}

      {/* the builder (lines 8–9) */}
      <Builder id={ID} x={300} y={150} h={270} o={clamp(builder * 1.5)} flicker={builderFlicker} glow={bump(rails, 0, 1)} />
      <T x={300} y={462} size={28} o={clamp(builder * 1.5)} color={AMBER}>
        strong model
      </T>

      {/* lines sketched from the builder to the room */}
      {rails > 0.01 &&
        [
          [-1, 1, -1],
          [-1, 1, 1],
          [-1, -1, 1],
        ].map((c, i) => {
          const sx = 300;
          const sy = 186;
          const v = view;
          const cyaw = Math.cos(v.yaw);
          const syaw = Math.sin(v.yaw);
          const xr = c[0] * cyaw - c[2] * syaw;
          const zr = c[0] * syaw + c[2] * cyaw;
          const ex = v.cx + xr * v.s;
          const ey = v.cy - (c[1] * Math.cos(v.pitch) - zr * Math.sin(v.pitch)) * v.s;
          const p = clamp(rails * 2.2 - i * 0.25);
          const o = 1 - clamp((rails - 0.5) * 2);
          return (
            <line key={i} x1={sx} y1={sy} x2={f2(lerp(sx, ex, p))} y2={f2(lerp(sy, ey, p))} stroke={AMBER} strokeWidth={2} opacity={0.8 * o} strokeDasharray="3 6" />
          );
        })}

      {/* the room, back half */}
      <Lattice view={view} build={rails * 0.62} gates={clamp(rails * 2 - 0.8)} o={room} layer="back" outline={0} />

      {/* the small model */}
      <Cube id={ID} x={cubeX} y={cubeY} size={40} yaw={yaw} color={cubeColor} o={cubeIn} glow={bump(scan, 0, 1) * 0.8 + stays * bump(t, voice.on(9, 'stays'), voice.on(9, 'stays') + 2) * 0.6} />
      <Lock x={cubeX} y={cubeY + 6 + (1 - lock) * -30} closed={lock} o={lock} />
      {/* scanning beams to the four cards */}
      {cubeIn > 0.01 && scan > 0.01 && scan < 1 &&
        [0, 1, 2, 3].map((i) => {
          const b = bump(scan * 4 - i, 0, 1);
          if (b <= 0.01) return null;
          return <line key={i} x1={cubeX} y1={cubeY - 40} x2={640 + (i - 1.5) * ROW} y2={ROW_Y + 94} stroke={BLUE} strokeWidth={3} opacity={0.6 * b} />;
        })}

      {/* the room, front half */}
      <Lattice view={view} build={rails * 0.62} gates={clamp(rails * 2 - 0.8)} o={room} layer="front" outline={0} />

      <T x={labelX} y={labelY} size={30} anchor="start" o={smallLabelO} color={BLUE}>
        small model
      </T>
      <T x={labelX + 172} y={labelY} size={30} anchor="start" o={smallLabelO * fullName} color={BLUE} weight={500}>
        · GPT-5.4-mini
      </T>

      {/* the question, then the answer to how */}
      <T x={640} y={112} size={38} o={ask} color="#f2efe6">
        Better without changing it?
      </T>
      <T x={640} y={112} size={38} o={stays} color="#f2efe6">
        <tspan fill={BLUE}>the model stays.</tspan>
        <tspan fill={AMBER} opacity={room}>
          {' '}
          the room changes.
        </tspan>
      </T>
    </g>
  );
}
export const vizScene = () => scene;
