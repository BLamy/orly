// The World Compiler, chapter 2: one big gate. The engine's dense ticks line its posts, the
// developer's single purple stamp stands beside it, and the reward only flows once the gate passes.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  Booth,
  Cabinet,
  CheckDot,
  Chip,
  DIM,
  FAIL,
  INK,
  PASS,
  PURPLE,
  PURPLE_DEEP,
  Planter,
  Room,
  RoomDefs,
  Txt,
  Walker,
  clamp,
  hash,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-world-compiler-2';

// Gate geometry (stage units, gate centred on x = 640)
const GROUND = 490;
const LINTEL_Y = 96;
const LINTEL_H = 50;
const POST_W = 78;
const HALF = 140; // half the doorway's width
const BAR_Y = 322;
const BAR_H = 36;

// Ticks: two columns down each post. Some are named when the voice names them.
const ROWS = 15;
const TICKS = Array.from({ length: ROWS * 4 }, (_, i) => {
  const side = i < ROWS * 2 ? -1 : 1;
  const j = i % (ROWS * 2);
  const col = j % 2;
  const row = Math.floor(j / 2);
  return { side, col, row, i, tw: hash(i, 3) * Math.PI * 2 };
});
const NAMED = [
  { word: 'collision', side: -1, col: 0, row: 3 },
  { word: 'lighting', side: 1, col: 0, row: 8 },
  { word: 'navigation', side: 1, col: 1, row: 3 },
  { word: 'playability', side: -1, col: 0, row: 10 },
];
// the lighting tick is the one that flags a fault: a dark corner of the room behind the door
const RED_TICK = { side: 1, col: 0, row: 8 };
const CORNER = { x: 728, y: 440 };
const tickY = (row: number) => LINTEL_Y + LINTEL_H + 24 + row * 22;
const tickX = (side: number, col: number, half: number) =>
  side < 0 ? 640 - half - POST_W + 22 + col * 34 : 640 + half + 22 + col * 34;

// Table 3, quality at 720 training examples
const BARS = [
  { name: 'Full RLHEV', value: 0.8197, color: PASS },
  { name: 'engine only', value: 0.7934, color: AMBER },
  { name: 'human only', value: 0.7652, color: PURPLE },
];
const BAR_SCALE = 300; // px for a score of 1.0
const SEEDS = 8;
const BEST = 5;
// Figure 4, best of eight seeds: Full RLHEV 0.681, the strongest non-full baseline 0.098 behind
const BEST_SCORE = 0.681;
const GAP = 0.098;
const GAP_SCALE = 380; // px for a score of 1.0
const GAP_X = 900;
const NUM_Y = 300;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  const gateIn = tl.channel('gateIn', 0);
  tl.tween(gateIn, 1, { at: 0, dur: 0.45, ease: ease.enter });

  // line 0
  const walk = tl.channel('walk', 0);
  const door = tl.channel('door', 0); // 0 shut, 1 open
  const tick = tl.channel('tick', 0);
  const doubt = tl.channel('doubt', 0);
  const probe = tl.channel('probe', 0);
  tl.tween(walk, 1, { at: voice.on(0, 'prove'), dur: 1.1, ease: ease.linear });
  tl.tween(door, 1, { at: voice.on(0, 'door'), dur: 0.65, ease: ease.move });
  tl.tween(tick, 1, { at: voice.on(0, 'opens'), dur: 0.45, ease: ease.pop });
  tl.tween(probe, 1, { at: voice.on(0, 'cannot'), dur: 0.8, ease: ease.move });
  tl.tween(doubt, 1, { at: voice.on(0, 'decide'), dur: 0.6, ease: ease.enter });
  const out0 = voice.end(0) + 0.35;
  tl.tween(walk, 2, { at: out0, dur: 0.5, ease: ease.linear });
  tl.tween(tick, 0, { at: out0, dur: 0.4, ease: ease.move });
  tl.tween(doubt, 0, { at: out0, dur: 0.5, ease: ease.move });
  tl.tween(probe, 0, { at: out0, dur: 0.5, ease: ease.move });

  // line 1: the structural gate
  const bar = tl.channel('bar', 0); // 0 door, 1 bar
  tl.tween(door, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(bar, 1, { at: voice.at(1) + 0.5, dur: 0.6, ease: ease.move });
  const gateTag = tl.channel('gateTag', 0);
  tl.tween(gateTag, 1, { at: voice.on(1, 'structural'), dur: 0.5, ease: ease.enter });
  const card = tl.channel('card', 0); // 0 off-left, 1 at the bar, 2 bounced back
  tl.tween(card, 1, { at: voice.on(1, 'If') - 0.1, dur: voice.on(1, 'fails') - voice.on(1, 'If') + 0.1, ease: ease.linear });
  tl.tween(card, 2, { at: voice.on(1, 'fails'), dur: 0.7, ease: ease.enter });
  const barRed = tl.channel('barRed', 0);
  tl.tween(barRed, 1, { at: voice.on(1, 'fails'), dur: 0.2, ease: ease.enter });
  const meter = tl.channel('meter', 0);
  const noReward = tl.channel('noReward', 0);
  tl.tween(meter, 1, { at: voice.on(1, 'scene'), dur: 0.5, ease: ease.enter });
  tl.tween(noReward, 1, { at: voice.on(1, 'collect'), dur: 0.45, ease: ease.pop });
  const out1 = voice.end(1) + 0.3;
  tl.tween(card, 3, { at: out1, dur: 0.5, ease: ease.move });
  tl.tween(meter, 0, { at: out1, dur: 0.5, ease: ease.move });
  tl.tween(noReward, 0, { at: out1, dur: 0.5, ease: ease.move });
  tl.tween(gateTag, 0, { at: out1, dur: 0.5, ease: ease.move });
  tl.tween(barRed, 0, { at: out1, dur: 0.6, ease: ease.move });

  // line 2: dense ticks
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(2, 'Dense'), dur: 1.0, ease: ease.linear });
  const named = tl.channel('named', 0);
  NAMED.forEach((n, i) => tl.tween(named, i + 1, { at: voice.on(2, n.word), dur: 0.4, ease: ease.enter }));
  const redTick = tl.channel('redTick', 0); // 0 amber, 1 red
  const corner = tl.channel('corner', 0); // the dark corner in the room
  tl.tween(corner, 1, { at: voice.on(2, 'problems'), dur: 0.6, ease: ease.move });
  tl.tween(redTick, 1, { at: voice.on(2, 'check'), dur: 0.3, ease: ease.enter });
  const fixArrow = tl.channel('fixArrow', 0); // the cord from the red tick to the place it points to
  tl.tween(fixArrow, 1, { at: voice.on(2, 'easy'), dur: 0.6, ease: ease.draw });
  const out2 = voice.end(2) + 0.3;
  tl.tween(named, 5, { at: out2, dur: 0.5, ease: ease.move });
  tl.tween(fixArrow, 0, { at: out2, dur: 0.4, ease: ease.move });
  tl.tween(corner, 0, { at: out2, dur: 0.5, ease: ease.move });
  tl.tween(redTick, 0, { at: out2, dur: 0.5, ease: ease.move });

  // line 3: the developer's stamp
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(3, 'developer'), dur: 0.8, ease: ease.enter });
  const oneTag = tl.channel('oneTag', 0);
  tl.tween(oneTag, 1, { at: voice.on(3, 'sparse'), dur: 0.5, ease: ease.enter });
  const face = tl.channel('face', 0);
  tl.tween(face, 1, { at: voice.on(3, 'accept') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(face, 2, { at: voice.on(3, 'reject') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(face, 3, { at: voice.on(3, 'repair') - 0.1, dur: 0.4, ease: ease.move });

  // line 4: split in two
  const split = tl.channel('split', 0);
  tl.tween(oneTag, 0, { at: voice.at(4) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(split, 1, { at: voice.at(4), dur: 1.0, ease: ease.move });
  const leftTag = tl.channel('leftTag', 0);
  const rightTag = tl.channel('rightTag', 0);
  const sweep = tl.channel('sweep', 0);
  tl.tween(leftTag, 1, { at: voice.on(4, 'misses'), dur: 0.5, ease: ease.enter });
  tl.tween(rightTag, 1, { at: voice.on(4, 'Human-only'), dur: 0.5, ease: ease.enter });
  tl.tween(sweep, 1, { at: voice.on(4, 'throws'), dur: 1.4, ease: ease.move });

  // line 5: back together, the gate passes, both signals flow
  const out4 = voice.end(4) + 0.3;
  tl.tween(leftTag, 0, { at: out4, dur: 0.4, ease: ease.move });
  tl.tween(rightTag, 0, { at: out4, dur: 0.4, ease: ease.move });
  tl.tween(split, 0, { at: voice.at(5), dur: 1.0, ease: ease.move });
  tl.tween(sweep, 0, { at: voice.at(5), dur: 0.8, ease: ease.move });
  const acro = tl.channel('acro', 0);
  tl.tween(acro, 1, { at: voice.on(5, 'Reinforcement'), dur: 0.5, ease: ease.enter });
  tl.tween(acro, 0, { at: voice.on(5, 'mixes') - 0.3, dur: 0.3, ease: ease.move });
  const formula = tl.channel('formula', 0);
  tl.tween(formula, 1, { at: voice.on(5, 'mixes'), dur: 0.6, ease: ease.enter });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(5, 'after') - 0.1, dur: 0.7, ease: ease.move });
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: voice.on(5, 'gate') + 0.1, dur: 0.6, ease: ease.enter });
  const cost = tl.channel('cost', 0);
  tl.tween(cost, 1, { at: voice.on(5, 'A cost'), dur: 0.5, ease: ease.enter });
  const zero = tl.channel('zero', 0); // "the main result sets it to zero"
  tl.tween(zero, 1, { at: voice.on(5, 'zero'), dur: 0.5, ease: ease.move });
  const unless = tl.channel('unless', 0);
  tl.tween(unless, 1, { at: voice.on(5, 'unless'), dur: 0.5, ease: ease.enter });
  const out5 = voice.end(5) + 0.4;
  tl.tween(formula, 0, { at: out5, dur: 0.5, ease: ease.move });
  tl.tween(cost, 0, { at: out5, dur: 0.5, ease: ease.move });
  tl.tween(unless, 0, { at: out5, dur: 0.5, ease: ease.move });
  tl.tween(flow, 0, { at: out5, dur: 0.6, ease: ease.move });
  tl.tween(stamp, 0, { at: out5, dur: 0.6, ease: ease.move });

  // line 6: eight seeds, best of eight
  const seeds = tl.channel('seeds', 0);
  tl.tween(seeds, 1, { at: voice.on(6, 'eight') - 0.05, dur: 0.8, ease: ease.linear });
  const runs = tl.channel('runs', 0); // "each a separate training run"
  tl.tween(runs, 1, { at: voice.on(6, 'separate'), dur: 0.5, ease: ease.move });
  const best = tl.channel('best', 0);
  tl.tween(best, 1, { at: voice.on(6, 'highest'), dur: 0.9, ease: ease.move });
  const bestTag = tl.channel('bestTag', 0);
  tl.tween(bestTag, 1, { at: voice.on(6, 'best-of-eight'), dur: 0.5, ease: ease.enter });
  const notAvg = tl.channel('notAvg', 0);
  tl.tween(notAvg, 1, { at: voice.on(6, 'primary'), dur: 0.4, ease: ease.pop });
  const modest = tl.channel('modest', 0); // the gap to the next method, drawn to scale
  tl.tween(modest, 1, { at: voice.on(6, '0.098') - 0.05, dur: 0.9, ease: ease.move });
  const out6 = voice.end(6) + 0.35;
  for (const c of [seeds, runs, best, bestTag, notAvg, modest]) tl.tween(c, 0, { at: out6, dur: 0.5, ease: ease.move });

  // line 7: three bars rise out of the doorway
  const header = tl.channel('header', 0);
  tl.tween(header, 1, { at: voice.on(7, 'fresh'), dur: 0.5, ease: ease.enter });
  const budget = tl.channel('budget', 0);
  tl.tween(budget, 1, { at: voice.on(7, '720'), dur: 0.5, ease: ease.enter });
  const widen = tl.channel('widen', 0);
  tl.tween(widen, 1, { at: voice.on(7, 'fresh'), dur: 1.0, ease: ease.move });
  const bars = BARS.map((b, i) => tl.channel(`bar${i}`, 0));
  tl.tween(bars[0], 1, { at: voice.on(7, 'same'), dur: 0.9, ease: ease.move });
  tl.tween(bars[1], 1, { at: voice.on(7, 'engine-only'), dur: 0.9, ease: ease.move });
  tl.tween(bars[2], 1, { at: voice.on(7, 'quality'), dur: 0.9, ease: ease.move });
  const twoJudges = tl.channel('twoJudges', 0);
  tl.tween(twoJudges, 1, { at: voice.on(7, 'Two'), dur: 0.5, ease: ease.enter });
  const thisTest = tl.channel('thisTest', 0);
  tl.tween(thisTest, 1, { at: voice.on(7, 'this'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, gateIn, walk, door, tick, doubt, probe, bar, gateTag, card, barRed, meter, noReward, ticks, named, redTick,
    fixArrow, stamp, oneTag, face, split, leftTag, rightTag, sweep, formula, lift, flow, cost, seeds, best, bestTag,
    notAvg, modest, header, widen, bars, twoJudges, corner, acro, zero, unless, runs, budget, thisTest,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------

interface GateLook {
  half: number;
  door: number;
  bar: number;
  barRed: number;
  lift: number;
  ticks: number;
  tickDrop: number;
  named: number;
  redTick: number;
  life: number;
  doubt: number;
  showRoom: number;
  roomLit: number;
}

function Gate(g: GateLook) {
  const { half } = g;
  const L = 640 - half;
  const R = 640 + half;
  const top = LINTEL_Y + LINTEL_H;
  // the door leaf morphs into the bar
  const leafW = 2 * half * (1 - 0.86 * g.door);
  const by = lerp(top, BAR_Y, smooth(g.bar));
  const bh = lerp(GROUND - top, BAR_H, smooth(g.bar));
  const bx = lerp(L, L - 26, g.bar);
  const bw = lerp(leafW, 2 * half + 52, g.bar);
  const liftDy = -g.lift * (BAR_Y - LINTEL_Y);
  const leafColor = g.barRed > 0 ? mix('#55627e', FAIL, g.barRed) : g.lift > 0 ? mix('#55627e', PASS, g.lift) : '#55627e';
  return (
    <g>
      {/* what lies behind the doorway */}
      <defs>
        <clipPath id={`${ID}-door-${Math.round(half)}`}>
          <rect x={L} y={top} width={2 * half} height={GROUND - top} />
        </clipPath>
      </defs>
      <rect x={L} y={top} width={2 * half} height={GROUND - top} fill="#080c17" />
      {g.showRoom > 0.01 && (
        <g clipPath={`url(#${ID}-door-${Math.round(half)})`} opacity={g.showRoom}>
          <g transform={`translate(640,${GROUND}) scale(0.72) translate(-560,-470)`}>
            <Room id={ID} lit={g.roomLit} life={g.life}>
              <Booth id={ID} x={400} />
              <Cabinet id={ID} />
              <Planter id={ID} x={950} />
            </Room>
          </g>
        </g>
      )}
      {/* the big question over the room */}
      {g.doubt > 0.01 && (
        <g opacity={g.doubt}>
          <text x={640} y={330} fontSize={170} fontWeight={800} fill={DIM} textAnchor="middle" fontFamily="inherit" opacity={0.9} style={{ paintOrder: 'stroke', stroke: '#0b1020', strokeWidth: 8 }}>?</text>
        </g>
      )}
      {/* door leaf or bar */}
      {(g.bar < 0.01 && g.door > 0.99) || g.lift >= 0.99 ? null : (
        <g transform={`translate(0,${liftDy})`} opacity={1 - clamp((g.lift - 0.7) / 0.3)}>
          <rect x={bx} y={by} width={bw} height={bh} rx={4} fill={leafColor} stroke="#0b1020" strokeWidth={2} />
          <rect x={bx} y={by} width={bw} height={Math.min(8, bh)} rx={3} fill="#ffffff" opacity={0.18} />
          {g.bar < 0.5 && <circle cx={bx + bw - 22} cy={by + bh * 0.52} r={7} fill="#c6d0e0" opacity={1 - g.bar * 2} />}
          {g.bar > 0.5 &&
            [0, 1, 2, 3, 4, 5].map((k) => (
              <rect key={k} x={bx + 18 + k * (bw - 36) / 6} y={by + 6} width={(bw - 36) / 12} height={bh - 12} fill="#0b1020" opacity={0.22} />
            ))}
          {g.barRed > 0.05 && <rect x={bx - 8} y={by - 8} width={bw + 16} height={bh + 16} rx={8} fill={FAIL} opacity={0.22 * g.barRed} />}
        </g>
      )}
      {/* posts and lintel */}
      {[-1, 1].map((side) => {
        const x = side < 0 ? L - POST_W : R;
        return (
          <g key={side}>
            <rect x={x} y={top} width={POST_W} height={GROUND - top} fill={`url(#${ID}-post)`} />
            <rect x={side < 0 ? x : x + POST_W - 6} y={top} width={6} height={GROUND - top} fill="#ffffff" opacity={0.12} />
          </g>
        );
      })}
      <rect x={L - POST_W - 22} y={LINTEL_Y} width={2 * half + 2 * POST_W + 44} height={LINTEL_H} rx={6} fill={`url(#${ID}-lintel)`} />
      <rect x={L - POST_W - 22} y={LINTEL_Y} width={2 * half + 2 * POST_W + 44} height={7} rx={3} fill="#ffffff" opacity={0.2} />
      <rect x={L - POST_W - 50} y={GROUND} width={2 * half + 2 * POST_W + 100} height={18} rx={4} fill="#3a4761" />
      {/* the engine's ticks */}
      {g.ticks > 0.01 &&
        TICKS.map((t) => {
          const u = stag(g.ticks, t.row, ROWS, 4);
          if (u <= 0.01) return null;
          const isRed = t.side === RED_TICK.side && t.col === RED_TICK.col && t.row === RED_TICK.row;
          const ni = NAMED.findIndex((n) => n.side === t.side && n.col === t.col && n.row === t.row);
          const swell = ni >= 0 ? clamp(g.named - ni) * (1 - clamp(g.named - 4)) : 0;
          const drop = g.tickDrop;
          const dy = drop * (140 + hash(t.i, 5) * 160);
          const dx = drop * (hash(t.i, 6) - 0.2) * 120;
          const op = u * (1 - drop);
          if (op <= 0.01) return null;
          const tw = 0.75 + 0.25 * Math.sin(g.life * 2.2 + t.tw);
          const x = tickX(t.side, t.col, half) + dx;
          const y = tickY(t.row) + dy;
          let color = AMBER;
          if (isRed) color = mix(AMBER, FAIL, g.redTick);
          const r = 5.5 + swell * 7 + (isRed && g.redTick > 0 ? 3 : 0);
          return (
            <g key={t.i} opacity={op}>
              {swell > 0.05 || (isRed && g.redTick > 0.05) ? <circle cx={x} cy={y} r={r * 2} fill={color} opacity={0.2} /> : null}
              <circle cx={x} cy={y} r={r} fill={color} opacity={swell > 0 || isRed ? 1 : tw} />
            </g>
          );
        })}
    </g>
  );
}

function GateDefs() {
  return (
    <defs>
      <linearGradient id={`${ID}-post`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#2a3550" />
        <stop offset="0.45" stopColor="#3d4b6b" />
        <stop offset="1" stopColor="#1e2840" />
      </linearGradient>
      <linearGradient id={`${ID}-lintel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a5a7e" />
        <stop offset="1" stopColor="#253050" />
      </linearGradient>
      <linearGradient id={`${ID}-scan`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={AMBER} stopOpacity="0" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0.4" />
      </linearGradient>
      <radialGradient id={`${ID}-orb`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="0.35" stopColor="#e9d5ff" stopOpacity="0.6" />
        <stop offset="1" stopColor={PURPLE} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** The developer's stamp: a handle on a block, the face shows the current verdict. */
function DevStamp({ x, y, k, face }: { x: number; y: number; k: number; face: number }) {
  const faces = [
    { text: '', color: PURPLE },
    { text: 'accept', color: PASS },
    { text: 'reject', color: FAIL },
    { text: 'repair', color: AMBER },
  ];
  const idx = Math.min(3, Math.round(face));
  const frac = face - Math.floor(face);
  const flip = Math.abs(Math.cos(Math.PI * frac));
  const f = faces[idx];
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      <ellipse cx={0} cy={-128} rx={40} ry={30} fill={PURPLE} />
      <ellipse cx={-10} cy={-138} rx={14} ry={9} fill="#ffffff" opacity={0.3} />
      <rect x={-16} y={-104} width={32} height={50} fill={PURPLE_DEEP} />
      <rect x={-110} y={-58} width={220} height={60} rx={10} fill={PURPLE_DEEP} stroke={PURPLE} strokeWidth={3} />
      <rect x={-104} y={-54} width={208} height={10} rx={5} fill="#ffffff" opacity={0.15} />
      <g transform={`translate(0,${30}) scale(1,${Math.max(0.05, flip)})`}>
        <rect x={-118} y={-26} width={236} height={58} rx={8} fill="#0b1020" stroke={f.color} strokeWidth={4} />
        {f.text && (
          <text x={0} y={14} fontSize={38} fontWeight={800} fill={f.color} textAnchor="middle" letterSpacing={2}>
            {f.text.toUpperCase()}
          </text>
        )}
      </g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const split = s.get(scene.split);
  const widen = s.get(scene.widen);
  const half = lerp(HALF, 300, widen);
  const stamp = s.get(scene.stamp);
  const face = s.get(scene.face);
  const lift = s.get(scene.lift);
  const flow = s.get(scene.flow);

  const look: GateLook = {
    half,
    door: s.get(scene.door),
    bar: s.get(scene.bar),
    barRed: s.get(scene.barRed),
    lift,
    ticks: s.get(scene.ticks),
    tickDrop: 0,
    named: s.get(scene.named),
    redTick: s.get(scene.redTick),
    life,
    doubt: s.get(scene.doubt),
    showRoom: clamp(1 - widen - flow),
    roomLit: 0.55 + 0.45 * s.get(scene.doubt),
  };

  // during the split there are two gates; the stamp rides with the right one
  const leftCx = lerp(640, 330, split);
  const rightCx = lerp(640, 950, split);
  const k = lerp(1, 0.7, split);
  const gy = 300;
  const stampX = lerp(1040, rightCx, split);
  const stampY = lerp(330, gy + 10, split);
  const stampK = lerp(0.9, 0.55, split);
  const sweep = s.get(scene.sweep);
  const rise = 1 - stamp;

  const card = s.get(scene.card);
  const cardX = card <= 1 ? lerp(-200, 330, card) : card <= 2 ? lerp(330, 190, smooth(card - 1)) : 190;
  const cardOp = card <= 0 ? 0 : card <= 2 ? 1 : 1 - (card - 2);

  const walk = s.get(scene.walk);
  const walkX = walk <= 1 ? lerp(300, 470, walk) : 470;

  return (
    <g>
      <RoomDefs id={ID} />
      <GateDefs />

      <g opacity={s.get(scene.gateIn)}>
        {split < 0.001 ? (
          <Gate {...look} />
        ) : (
          <>
            <g transform={`translate(${leftCx},${gy}) scale(${k}) translate(-640,${-gy})`}>
              <Gate {...look} />
              {/* an empty place where the developer's stamp should be */}
              <g opacity={split}>
                <rect x={640 - 120} y={250} width={240} height={110} rx={12} fill="none" stroke={DIM} strokeWidth={4} strokeDasharray="12 9" />
                <text x={640} y={330} fontSize={70} fontWeight={800} fill={DIM} textAnchor="middle">?</text>
              </g>
            </g>
            <g transform={`translate(${rightCx},${gy}) scale(${k}) translate(-640,${-gy})`}>
              <Gate {...look} tickDrop={sweep} />
            </g>
          </>
        )}
      </g>

      {/* line 0: the walker, the tick and the question */}
      <Walker x={walkX} y={GROUND} phase={walk * 16} opacity={walk > 0 ? (walk <= 1 ? clamp(walk * 6) : 1 - (walk - 1) * 2) : 0} scale={1.3} />
      {s.get(scene.tick) > 0.01 && (
        <g opacity={clamp(s.get(scene.tick))}>
          <CheckDot x={640} y={LINTEL_Y + LINTEL_H / 2} state={1} r={20 * clamp(s.get(scene.tick), 0, 1.2)} />
          <path d={`M630,${LINTEL_Y + LINTEL_H / 2} l7,7 l13,-14`} stroke="#0b1020" strokeWidth={4} fill="none" strokeLinecap="round" />
          <Txt x={640} y={72} size={32} weight={700} color={PASS}>one test run</Txt>
        </g>
      )}
      <Txt x={1010} y={250} size={34} weight={700} color={INK} opacity={s.get(scene.doubt)}>worth keeping?</Txt>
      {s.get(scene.probe) > 0.01 && (() => {
        const px = lerp(200, 640 - HALF - POST_W - 14, smooth(s.get(scene.probe)));
        return (
          <g opacity={s.get(scene.probe)}>
            <rect x={px - 130} y={LINTEL_Y + LINTEL_H} width={130} height={GROUND - LINTEL_Y - LINTEL_H} fill={`url(#${ID}-scan)`} />
            <rect x={px - 2} y={LINTEL_Y + LINTEL_H - 8} width={5} height={GROUND - LINTEL_Y - LINTEL_H + 16} rx={2} fill={AMBER_LIT} />
            <Txt x={px - 40} y={GROUND + 44} size={28} weight={700} color={AMBER}>engine</Txt>
          </g>
        );
      })()}

      {/* line 1: structural gate */}
      <Txt x={640} y={72} size={34} weight={700} color={INK} opacity={s.get(scene.gateTag)}>structural gate</Txt>
      {cardOp > 0.01 && (
        <g opacity={cardOp} transform={`translate(${cardX},${BAR_Y + 18})`}>
          <rect x={-95} y={-62} width={190} height={124} rx={10} fill="#141b2b" stroke={FAIL} strokeWidth={3} />
          <g transform="translate(0,46) scale(0.19) translate(-640,-470)">
            <Room id={ID} lit={1}>
              <Booth id={ID} x={476} glow={1} />
              <Cabinet id={ID} glow={1} />
              <Planter id={ID} x={1008} />
            </Room>
          </g>
          <Txt x={0} y={-80} size={28} weight={700} color={FAIL}>broken scene</Txt>
        </g>
      )}
      {s.get(scene.meter) > 0.01 && (
        <g opacity={s.get(scene.meter)}>
          <rect x={905} y={170} width={36} height={300} rx={18} fill="#141b2b" stroke="#55627e" strokeWidth={3} />
          <line x1={889} x2={957} y1={452} y2={452} stroke={INK} strokeWidth={3} />
          <Txt x={971} y={462} size={30} anchor="start" weight={700}>0</Txt>
          <Txt x={923} y={150} size={30} weight={700}>reward</Txt>
          <rect x={911} y={448} width={24} height={4} fill={FAIL} />
        </g>
      )}
      <Chip x={1100} y={330} text="no positive reward" color={FAIL} size={24} opacity={clamp(s.get(scene.noReward))} scale={clamp(s.get(scene.noReward), 0, 1.15)} />

      {/* line 2: the named ticks */}
      {NAMED.map((n, i) => {
        const op = clamp(s.get(scene.named) - i) * (1 - clamp(s.get(scene.named) - 4));
        const x = tickX(n.side, n.col, half);
        const y = tickY(n.row);
        return (
          <Txt key={n.word} x={n.side < 0 ? x - 26 : x + 26} y={y + 10} size={30} anchor={n.side < 0 ? 'end' : 'start'} weight={700} color={AMBER_LIT} opacity={op}>
            {n.word}
          </Txt>
        );
      })}
      {s.get(scene.corner) > 0.01 && split < 0.001 && (() => {
        const c = s.get(scene.corner);
        const f = s.get(scene.fixArrow);
        const x = tickX(RED_TICK.side, RED_TICK.col, half);
        const y = tickY(RED_TICK.row);
        const ex = CORNER.x + 30;
        const ey = CORNER.y - 44;
        return (
          <g>
            <defs>
              <radialGradient id={`${ID}-dark`} cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#02040a" stopOpacity="0.97" />
                <stop offset="0.65" stopColor="#02040a" stopOpacity="0.85" />
                <stop offset="1" stopColor="#02040a" stopOpacity="0" />
              </radialGradient>
              <clipPath id={`${ID}-corner`}>
                <rect x={640 - HALF} y={LINTEL_Y + LINTEL_H} width={2 * HALF} height={GROUND - LINTEL_Y - LINTEL_H} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${ID}-corner)`} opacity={c}>
              <ellipse cx={CORNER.x + 20} cy={CORNER.y + 10} rx={86} ry={70} fill={`url(#${ID}-dark)`} />
            </g>
            <circle cx={CORNER.x} cy={CORNER.y} r={46} fill="none" stroke={FAIL} strokeWidth={4} strokeDasharray="10 7" opacity={c * s.get(scene.redTick)} />
            {f > 0.01 && (
              <path d={`M${x - 10},${y + 8} L${lerp(x - 10, ex, f)},${lerp(y + 8, ey, f)}`} stroke={FAIL} strokeWidth={4} fill="none" strokeLinecap="round" />
            )}
            <Txt x={CORNER.x - 20} y={GROUND + 52} size={30} weight={700} color={FAIL} opacity={c * s.get(scene.redTick)}>dark corner</Txt>
          </g>
        );
      })()}

      {/* line 3..5: the developer's stamp */}
      {stamp > 0.01 && (
        <g opacity={clamp(stamp * 1.5)}>
          <DevStamp x={stampX} y={stampY + rise * 120} k={stampK} face={face} />
        </g>
      )}
      <Txt x={1040} y={142} size={32} weight={700} color={PURPLE} opacity={s.get(scene.oneTag)}>one judgment</Txt>
      {(() => {
        const words = ['accept', 'reject', 'repair'];
        const cols = [PASS, FAIL, AMBER];
        const op = s.get(scene.oneTag);
        if (op <= 0.01) return null;
        return words.map((w, i) => {
          const on = clamp(face - i);
          if (on <= 0.01) return null;
          return (
            <Txt key={w} x={930 + i * 112} y={478} size={28} weight={700} color={Math.round(face) - 1 === i ? cols[i] : DIM} opacity={on * op}>
              {w}
            </Txt>
          );
        });
      })()}

      {/* line 4: the two halves */}
      <Txt x={330} y={124} size={30} weight={700} color={AMBER_LIT} opacity={s.get(scene.leftTag)}>engine only: misses intent</Txt>
      <Txt x={950} y={124} size={30} weight={700} color={PURPLE} opacity={s.get(scene.rightTag)}>human only: drops engine checks</Txt>

      {/* line 5: the gate passes and both signals flow into one reward */}
      {flow > 0.01 && (() => {
        const dots: ReactElement[] = [];
        const target = { x: 640, y: 330 };
        // engine: 0.35 of the mix, from the left post's ticks
        for (let i = 0; i < 14; i++) {
          const u = (life * 0.55 + i / 14) % 1;
          const sx = tickX(-1, i % 2, half);
          const sy = tickY((i * 3) % ROWS);
          const x = lerp(sx, target.x, u);
          const y = lerp(sy, target.y, u) - Math.sin(Math.PI * u) * 30;
          dots.push(<circle key={`e${i}`} cx={x} cy={y} r={7} fill={AMBER} opacity={flow * Math.sin(Math.PI * u)} />);
        }
        // human: 0.65 of the mix, from the stamp
        for (let i = 0; i < 26; i++) {
          const u = (life * 0.55 + i / 26) % 1;
          const sx = 1040 - 60 + (i % 5) * 30;
          const sy = 350 + Math.floor(i / 5) % 2 * 10;
          const x = lerp(sx, target.x, u);
          const y = lerp(sy, target.y, u) - Math.sin(Math.PI * u) * 40;
          dots.push(<circle key={`h${i}`} cx={x} cy={y} r={7} fill={PURPLE} opacity={flow * Math.sin(Math.PI * u)} />);
        }
        const pulse = 1 + 0.05 * Math.sin(life * 3);
        return (
          <g>
            {dots}
            <circle cx={target.x} cy={target.y} r={80 * flow * pulse} fill={`url(#${ID}-orb)`} />
            <Txt x={target.x} y={target.y + 118} size={32} weight={700} opacity={flow}>reward</Txt>
          </g>
        );
      })()}
      {s.get(scene.formula) > 0.01 && (
        <text x={180} y={72} fontSize={34} fontWeight={700} fill={INK} opacity={s.get(scene.formula)} style={{ paintOrder: 'stroke', stroke: '#0b1020', strokeWidth: 5 }}>
          <tspan fill={lift > 0.5 ? PASS : INK}>gate</tspan>
          <tspan> × (</tspan>
          <tspan fill={PURPLE}>0.65 human</tspan>
          <tspan> + </tspan>
          <tspan fill={AMBER}>0.35 engine</tspan>
          <tspan>)</tspan>
        </text>
      )}
      <Txt x={640} y={72} size={34} weight={700} color={INK} opacity={s.get(scene.acro)}>RLHEV</Txt>
      {s.get(scene.cost) > 0.01 && (
        <g opacity={s.get(scene.cost)}>
          <rect x={790} y={36} width={300} height={50} rx={10} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="9 7" />
          <Txt x={940} y={72} size={30} weight={700} color={DIM} opacity={1 - s.get(scene.zero)}>− cost, optional</Txt>
          <Txt x={940} y={72} size={30} weight={700} color={INK} opacity={s.get(scene.zero)}>− cost = 0</Txt>
        </g>
      )}
      <Txt x={1030} y={124} size={26} weight={600} color={DIM} opacity={s.get(scene.unless)}>unless a gate rejects</Txt>

      {/* line 6: eight seeds, the best one */}
      {s.get(scene.seeds) > 0.01 && (
        <g>
          {Array.from({ length: SEEDS }, (_, i) => {
            const u = stag(s.get(scene.seeds), i, SEEDS, 3);
            const isBest = i === BEST;
            const b = isBest ? smooth(s.get(scene.best)) : 0;
            const x0 = 470 + i * 48;
            const y0 = 64;
            const x = lerp(x0, 1070, b);
            const y = lerp(y0, NUM_Y - 115, b) - Math.sin(Math.PI * b) * 40;
            const bob = Math.sin(life * 1.6 + i) * 3;
            return <CheckDot key={i} x={x} y={y + bob * (1 - b)} state={isBest ? b : 0.0} r={lerp(12, 20, b)} />;
          })}
          <Txt x={440} y={74} size={28} anchor="end" weight={700} color={INK} opacity={s.get(scene.seeds) * (1 - s.get(scene.runs))}>eight seeds</Txt>
          <Txt x={440} y={74} size={28} anchor="end" weight={700} color={INK} opacity={s.get(scene.seeds) * s.get(scene.runs)}>eight separate runs</Txt>
        </g>
      )}
      {s.get(scene.best) > 0.01 && (
        <g opacity={clamp(s.get(scene.best) * 2 - 1)}>
          <Txt x={1070} y={NUM_Y} size={110} weight={800} color={PASS}>{BEST_SCORE.toFixed(3)}</Txt>
        </g>
      )}
      <Txt x={1070} y={NUM_Y + 46} size={28} weight={700} color={INK} opacity={s.get(scene.bestTag)}>Full RLHEV, best of eight</Txt>
      <Chip x={1070} y={NUM_Y + 94} text="not an average" color={DIM} size={24} opacity={clamp(s.get(scene.notAvg))} scale={clamp(s.get(scene.notAvg), 0, 1.15)} />
      {s.get(scene.modest) > 0.01 && (() => {
        const m = s.get(scene.modest);
        const top = NUM_Y + 140;
        const w1 = BEST_SCORE * GAP_SCALE;
        const w2 = (BEST_SCORE - GAP) * GAP_SCALE * clamp(m * 1.4);
        const bx = GAP_X + w1 + 14;
        const y1 = top + 13;
        const y2 = top + 51;
        const br = clamp(m * 2 - 1);
        return (
          <g opacity={clamp(m * 3)}>
            <rect x={GAP_X} y={top - 2} width={w1} height={30} rx={5} fill={PASS} />
            <Txt x={GAP_X + 10} y={top + 21} size={21} anchor="start" weight={800} color="#0b1020" halo={false}>Full RLHEV</Txt>
            <rect x={GAP_X} y={top + 36} width={w2} height={30} rx={5} fill="#8a96ad" />
            <Txt x={GAP_X + 10} y={top + 59} size={21} anchor="start" weight={800} color="#0b1020" halo={false} opacity={clamp(m * 3 - 1)}>next method</Txt>
            {br > 0.01 && (
              <g opacity={br}>
                <line x1={GAP_X + w2} x2={GAP_X + w1} y1={y2} y2={y2} stroke={INK} strokeWidth={2} strokeDasharray="4 4" />
                <path d={`M${bx},${y1} h10 V${y2} h-10`} stroke={INK} strokeWidth={3} fill="none" />
              </g>
            )}
            <Txt x={GAP_X + w1 + 30} y={top + 112} size={28} anchor="end" weight={800} color={PASS} opacity={br}>ahead by 0.098</Txt>
          </g>
        );
      })()}

      {/* line 7: the three bars */}
      <Txt x={640} y={72} size={32} weight={700} color={INK} opacity={s.get(scene.header)}>fresh Unity generation · mean quality</Txt>
      <Txt x={640} y={552} size={30} weight={700} color={DIM} opacity={s.get(scene.budget)}>720 training examples</Txt>
      {BARS.map((b, i) => {
        const u = s.get(scene.bars[i]);
        if (u <= 0.01) return null;
        const cx = 640 + (i - 1) * 190;
        const h = b.value * BAR_SCALE * u;
        const glow = i === 0 ? s.get(scene.twoJudges) : 0;
        return (
          <g key={b.name}>
            {glow > 0.02 && <rect x={cx - 56} y={GROUND - h - 6} width={112} height={h + 6} rx={10} fill={b.color} opacity={0.2 * glow} />}
            <rect x={cx - 46} y={GROUND - h} width={92} height={h} rx={6} fill={b.color} opacity={0.9} />
            <rect x={cx - 46} y={GROUND - h} width={14} height={h} rx={4} fill="#ffffff" opacity={0.18} />
            <Txt x={cx} y={GROUND - h - 16} size={32} weight={800} color={b.color} opacity={clamp(u * 2 - 1)}>{b.value.toFixed(4)}</Txt>
            <Txt x={cx} y={GROUND - h - 56} size={26} weight={700} color={INK} opacity={clamp(u * 2 - 1)}>{b.name}</Txt>
          </g>
        );
      })}
      <Txt x={148} y={286} size={34} weight={800} color={PASS} opacity={s.get(scene.twoJudges)}>two judges</Txt>
      <Txt x={148} y={330} size={34} weight={800} color={PASS} opacity={s.get(scene.twoJudges)}>beat one</Txt>
      <Txt x={148} y={372} size={26} weight={600} color={DIM} opacity={s.get(scene.thisTest)}>on this test</Txt>
    </g>
  );
}
export const vizScene = () => scene;
