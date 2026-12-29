// Long Context, chapter 1: four clock dials turn with a token's position; the score of query against key
// stays 0.39 wherever the pair sits, and the same computation swept over the gap becomes one curve.
import { MathLabel, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  CastDefs,
  DANGER,
  DANGER_LIT,
  DIM,
  Dial,
  HAND,
  HAND_LIT,
  HAND_PALE,
  Hand,
  K,
  K_LIT,
  Label,
  Q,
  Q_LIT,
  SOFT,
  TILE,
  TILE_LIT,
  clamp01,
  lerp,
  linePath,
  mix,
  mono,
  ui,
  smooth,
  stag,
  wedgePath,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-long-context-1';

// ── real RoPE, an 8-number head: four pairs, base 100 ──────────────────────
const PAIRS = 4;
const THETA = Array.from({ length: PAIRS }, (_, j) => Math.pow(100, (-2 * j) / (2 * PAIRS))); // 1, .316, .1, .0316
const RATE_TEXT = ['1 radian / token', '0.32', '0.1', '0.03'];
const rot = (p: [number, number], a: number): [number, number] => [
  p[0] * Math.cos(a) - p[1] * Math.sin(a),
  p[0] * Math.sin(a) + p[1] * Math.cos(a),
];
/** the actual dot product of the rotated query (position m) and key (position n); q = k, 0.5 per pair */
const score = (m: number, n: number) => {
  let acc = 0;
  for (let j = 0; j < PAIRS; j++) {
    const a = rot([0.5, 0], m * THETA[j]);
    const b = rot([0.5, 0], n * THETA[j]);
    acc += a[0] * b[0] + a[1] * b[1];
  }
  return acc;
};
/** the same computation as a function of the gap alone */
const kernel = (gap: number) => THETA.reduce((a, t) => a + 0.25 * Math.cos(t * gap), 0);
// score(5,2) = score(20,17) = score(80,77) = 0.386; kernel(0)=1, (1)=0.871, (4)=0.390, (16)=0.057

// ── words ──────────────────────────────────────────────────────────────────
const WORDS = ['I', 'saw', 'a', 'red', 'fox', 'run'];
const SHUF = [3, 0, 5, 1, 4, 2]; // red, I, run, saw, fox, a
const SLOT_OF = WORDS.map((_, w) => SHUF.indexOf(w));
const CHIP_W = 150;
const CHIP_H = 84;
const CHIP_Y = 330;
const chipX = (slot: number) => 225 + slot * 166;
const FOX = 4;
const ARC_W = [0.2, 0.3, 0.15, 0.95, 0, 0.55]; // made-up scores from "fox" to each word

// ── dials ──────────────────────────────────────────────────────────────────
const ROW = { x0: 205, dx: 290, y: 310, r: 110 };
const CMP = { x0: 128, dx: 216, y: 300, r: 90 };
const dialPos = (j: number, L: number, off: number) => ({
  cx: lerp(ROW.x0 + j * ROW.dx, CMP.x0 + j * CMP.dx, L) - 1100 * off * off,
  cy: lerp(ROW.y, CMP.y, L),
  r: lerp(ROW.r, CMP.r, L),
});

// ── position tape ──────────────────────────────────────────────────────────
const SW = 110;
const TAPE_Y = 92;
const TAPE_H = 50;

// ── the curve ──────────────────────────────────────────────────────────────
const GMAX = 32;
const cx0 = 200;
const cx1 = 1140;
const gx = (g: number) => cx0 + ((cx1 - cx0) * g) / GMAX;
const sy = (v: number) => 330 - v * 205;
const sample = (f: (g: number) => number, gMax = GMAX): [number, number][] =>
  Array.from({ length: Math.round(gMax * 12) + 1 }, (_, i) => {
    const g = (i / (gMax * 12)) * gMax;
    return [g, f(g)];
  });
const CURVE = sample(kernel);
/** the two fast hands' share of the score, and the two slow hands' share; they add up to the curve */
const FAST = sample((g) => 0.25 * (Math.cos(THETA[0] * g) + Math.cos(THETA[1] * g)), 2.6);
const SLOW = sample((g) => 0.25 * (Math.cos(THETA[2] * g) + Math.cos(THETA[3] * g)));
const STOPS = [
  { g: 0, text: '1', dx: -18, dy: 16, anchor: 'end' as const },
  { g: 1, text: '0.87', dx: 16, dy: -12, anchor: 'start' as const },
  { g: 4, text: '0.39', dx: 0, dy: 52, anchor: 'middle' as const },
  { g: 16, text: '0.06', dx: 0, dy: 84, anchor: 'middle' as const },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const chipsIn = tl.channel('chipsIn', 0);
  const arcsIn = tl.channel('arcsIn', 0);
  const shuffle = tl.channel('shuffle', 0);
  const same = tl.channel('same', 0);
  const where = tl.channel('where', 0);
  const toTape = tl.channel('toTape', 0);
  const rope = tl.channel('rope', 0);
  const head = tl.channel('head', 0);
  const split = tl.channel('split', 0);
  const grow = tl.channel('grow', 0);
  const pairTxt = tl.channel('pairTxt', 0);
  const pos = tl.channel('pos', 0);
  const trail = tl.channel('trail', 0);
  const laterTxt = tl.channel('laterTxt', 0);
  const rates = tl.channel('rates', 0);
  const example = tl.channel('example', 0);
  const qOn = tl.channel('qOn', 0);
  const kOn = tl.channel('kOn', 0);
  const kpos = tl.channel('kpos', 2);
  const wedge = tl.channel('wedge', 0);
  const L = tl.channel('L', 0);
  const scoreOn = tl.channel('scoreOn', 0);
  const rows = tl.channel('rows', 0);
  const tapeC = tl.channel('tapeC', 2.5);
  const fifteen = tl.channel('fifteen', 0);
  const eq = tl.channel('eq', 0);
  const gap = tl.channel('gap', 0);
  const off = tl.channel('off', 0);
  const plot = tl.channel('plot', 0);
  const dot = tl.channel('dot', 0);
  const stops = tl.channel('stops', 0);
  const fast = tl.channel('fast', 0);
  const slow = tl.channel('slow', 0);
  const stamp = tl.channel('stamp', 0);
  const plotLabels = tl.channel('plotLabels', 1);
  const flat = tl.channel('flat', 0);
  const onlyGap = tl.channel('onlyGap', 0);
  const anyLen = tl.channel('anyLen', 0);
  const crack = tl.channel('crack', 0);

  const D = voice.duration;
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: six words, scores, shuffle, where?
  tl.tween(chipsIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(arcsIn, 1, { at: voice.on(0, 'Attention'), dur: 0.9, ease: ease.draw });
  tl.tween(shuffle, 1, { at: voice.on(0, 'shuffle'), dur: 1.5, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(0, 'scores'), dur: 0.5, ease: ease.enter });
  tl.tween(where, 1, { at: voice.on(0, 'where') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(arcsIn, 0, { at: voice.on(0, 'where') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(same, 0, { at: voice.on(0, 'where') - 0.1, dur: 0.4, ease: ease.move });

  // line 1: the words become slots; a head splits into pairs; pairs become clock hands
  tl.tween(where, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(rope, 1, { at: voice.on(1, 'rotary'), dur: 0.6, ease: ease.enter });
  tl.tween(toTape, 1, { at: voice.on(1, 'position'), dur: 1.3, ease: ease.move });
  tl.tween(head, 1, { at: voice.on(1, 'Split'), dur: 0.6, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(1, 'pairs'), dur: 0.9, ease: ease.move });
  tl.tween(rope, 0, { at: voice.on(1, 'tiny'), dur: 0.5, ease: ease.move });
  tl.tween(grow, 1, { at: voice.on(1, 'tiny'), dur: 1.1, ease: ease.move });
  tl.tween(pairTxt, 1, { at: voice.on(1, 'clock'), dur: 0.5, ease: ease.enter });
  tl.tween(pos, 1, { at: voice.on(1, 'later') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(laterTxt, 1, { at: voice.on(1, 'later') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(trail, 1, { at: voice.on(1, 'rotates'), dur: 0.6, ease: ease.enter });

  // line 2: rates fast to slow; the token slides 0 to 5
  tl.tween(pairTxt, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(laterTxt, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(pos, 0, { at: voice.at(2), dur: 1.1, ease: ease.move });
  tl.tween(example, 1, { at: voice.on(2, 'four'), dur: 0.5, ease: ease.enter });
  tl.tween(rates, 1, { at: voice.on(2, 'fast'), dur: 1.0, ease: ease.linear });
  tl.tween(pos, 5, { at: voice.on(2, 'slides'), dur: voice.on(2, 'five') - voice.on(2, 'slides') + 0.2, ease: ease.move });

  // line 3: query at 5, key at 2, dot product 0.39
  tl.tween(trail, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(qOn, 1, { at: voice.on(3, 'query'), dur: 0.5, ease: ease.enter });
  tl.tween(kOn, 1, { at: voice.on(3, 'key'), dur: 0.8, ease: ease.enter });
  tl.tween(L, 1, { at: voice.on(3, 'dot'), dur: 1.2, ease: ease.move });
  tl.tween(wedge, 1, { at: voice.on(3, 'dot'), dur: 1.0, ease: ease.enter });
  tl.tween(scoreOn, 1, { at: voice.on(3, 'zero') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(rows, 1, { at: voice.on(3, 'zero') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: both slide 15 later; same score; the rotations cancel to the gap
  const s4 = voice.on(4, 'Slide');
  const d4 = voice.after(4, 'seventeen') - s4;
  tl.tween(pos, 20, { at: s4, dur: d4, ease: ease.move });
  tl.tween(kpos, 17, { at: s4, dur: d4, ease: ease.move });
  tl.tween(tapeC, 17.5, { at: s4, dur: d4, ease: ease.move });
  tl.tween(fifteen, 1, { at: voice.on(4, 'fifteen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fifteen, 0, { at: voice.on(5, 'Push'), dur: 0.4, ease: ease.move });
  tl.tween(rows, 2, { at: voice.on(4, 'zero') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(eq, 1, { at: voice.on(4, 'cancel') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(gap, 1, { at: voice.on(4, 'gap') - 0.1, dur: 0.6, ease: ease.enter });

  // line 5: 80 and 77
  const s5 = voice.on(5, 'Push');
  const d5 = voice.after(5, 'seven') - s5 + 0.2;
  tl.tween(pos, 80, { at: s5, dur: d5, ease: ease.move });
  tl.tween(kpos, 77, { at: s5, dur: d5, ease: ease.move });
  tl.tween(tapeC, 77.5, { at: s5, dur: d5, ease: ease.move });
  tl.tween(rows, 3, { at: voice.on(5, 'same') - 0.1, dur: 0.5, ease: ease.enter });

  // line 6: the dials leave; the gap swept becomes one curve
  const s6 = voice.on(6, 'sweep');
  tl.tween(off, 1, { at: s6, dur: 1.2, ease: ease.move });
  tl.tween(plot, 1, { at: s6 + 0.3, dur: 1.6, ease: ease.draw });
  tl.tween(stops, 1, { at: voice.on(6, 'one') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dot, 1, { at: voice.on(6, 'point') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(stops, 2, { at: voice.on(6, 'point') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dot, 2, { at: voice.on(6, 'point#2') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(stops, 3, { at: voice.on(6, 'point#2') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dot, 3, { at: voice.on(6, 'nearly') - 0.15, dur: 0.9, ease: ease.move });
  tl.tween(stops, 4, { at: voice.on(6, 'nearly') - 0.1, dur: 0.4, ease: ease.enter });

  // line 7: fast hands near, slow hands far; a fingerprint
  tl.tween(fast, 1, { at: voice.on(7, 'fast'), dur: 0.7, ease: ease.enter });
  tl.tween(slow, 1, { at: voice.on(7, 'slow'), dur: 0.9, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(7, 'fingerprint') - 0.1, dur: 0.6, ease: ease.pop });

  // line 8: the curve flattens into an endless ruler, which cracks
  tl.tween(plotLabels, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(stamp, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(flat, 1, { at: voice.on(8, 'score'), dur: 1.4, ease: ease.move });
  tl.tween(onlyGap, 1, { at: voice.on(8, 'only'), dur: 0.5, ease: ease.enter });
  tl.tween(anyLen, 1, { at: voice.on(8, 'any'), dur: 0.5, ease: ease.enter });
  tl.tween(crack, 1, { at: voice.on(8, 'breaks') - 0.1, dur: 0.8, ease: ease.move });

  return {
    tl, life, chipsIn, arcsIn, shuffle, same, where, toTape, rope, head, split, grow, pairTxt, pos, trail, laterTxt,
    rates, example, fifteen, qOn, kOn, kpos, wedge, L, scoreOn, rows, tapeC, eq, gap, off, plot, dot, stops, fast, slow, stamp,
    plotLabels, flat, onlyGap, anyLen, crack,
  };
}
const scene = buildScene();

function chipCenter(w: number, sh: number, toTape: number, tapeX: (p: number) => number) {
  const from = chipX(w);
  const to = chipX(SLOT_OF[w]);
  const u = smooth(sh);
  const dir = SLOT_OF[w] > w ? -1 : 1;
  const x0 = lerp(from, to, u);
  const y0 = CHIP_Y + dir * 104 * Math.sin(Math.PI * u) * (SLOT_OF[w] === w ? 0 : 1);
  const slot = SLOT_OF[w];
  return { x: lerp(x0, tapeX(slot), toTape), y: lerp(y0, TAPE_Y + TAPE_H / 2, toTape) };
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const chipsIn = s.get(scene.chipsIn);
  const arcsIn = s.get(scene.arcsIn);
  const shuffle = s.get(scene.shuffle);
  const same = s.get(scene.same);
  const where = s.get(scene.where);
  const toTape = s.get(scene.toTape);
  const rope = s.get(scene.rope);
  const head = s.get(scene.head);
  const split = s.get(scene.split);
  const grow = s.get(scene.grow);
  const pairTxt = s.get(scene.pairTxt);
  const pos = s.get(scene.pos);
  const trail = s.get(scene.trail);
  const laterTxt = s.get(scene.laterTxt);
  const rates = s.get(scene.rates);
  const example = s.get(scene.example);
  const qOn = s.get(scene.qOn);
  const kOn = s.get(scene.kOn);
  const kpos = s.get(scene.kpos);
  const wedge = s.get(scene.wedge);
  const L = s.get(scene.L);
  const scoreOn = s.get(scene.scoreOn);
  const rows = s.get(scene.rows);
  const tapeC = s.get(scene.tapeC);
  const fifteen = s.get(scene.fifteen);
  const eq = s.get(scene.eq);
  const gapOn = s.get(scene.gap);
  const off = s.get(scene.off);
  const plot = s.get(scene.plot);
  const dot = s.get(scene.dot);
  const stops = s.get(scene.stops);
  const fast = s.get(scene.fast);
  const slow = s.get(scene.slow);
  const stamp = s.get(scene.stamp);
  const plotLabels = s.get(scene.plotLabels);
  const flat = s.get(scene.flat);
  const onlyGap = s.get(scene.onlyGap);
  const anyLen = s.get(scene.anyLen);
  const crack = s.get(scene.crack);

  const T = life * voice.duration;
  const leave = 1 - off;
  const tapeMid = lerp(640, 455, L);
  const tapeX = (p: number) => tapeMid + (p - tapeC) * SW;
  const wordsOp = chipsIn * (1 - smooth(toTape * 1.6));
  const tapeOp = clamp01(toTape * 1.5 - 0.3) * leave;
  const dialsOn = grow > 0.001 && off < 0.999;
  const qCol = mix(HAND_LIT, Q, qOn);
  const qColLit = mix(HAND_PALE, Q_LIT, qOn);

  // ── line 0: arcs from "fox" ────────────────────────────────────────────
  const arcs =
    arcsIn > 0.001 && toTape < 0.01
      ? WORDS.map((_, w) => {
          if (w === FOX) return null;
          const a = chipCenter(FOX, shuffle, 0, tapeX);
          const b = chipCenter(w, shuffle, 0, tapeX);
          const top = CHIP_Y - CHIP_H / 2;
          const ya = a.y - CHIP_H / 2 - 4;
          const yb = b.y - CHIP_H / 2 - 4;
          const lift = Math.min(170, 40 + Math.abs(b.x - a.x) * 0.24);
          const midX = (a.x + b.x) / 2;
          const d = `M${a.x},${ya}Q${midX},${top - lift * 2 + 20} ${b.x},${yb}`;
          const len = 1;
          return (
            <path
              key={w}
              d={d}
              fill="none"
              stroke={HAND_LIT}
              strokeOpacity={0.35 + 0.6 * ARC_W[w]}
              strokeWidth={3 + 14 * ARC_W[w]}
              strokeLinecap="round"
              pathLength={len}
              strokeDasharray={`${arcsIn} 1`}
            />
          );
        })
      : null;
  const redTop = (() => {
    const a = chipCenter(FOX, shuffle, 0, tapeX);
    const b = chipCenter(3, shuffle, 0, tapeX);
    const lift = Math.min(170, 40 + Math.abs(b.x - a.x) * 0.24);
    return { x: (a.x + b.x) / 2, y: CHIP_Y - CHIP_H / 2 - lift + 10 };
  })();

  // ── head bar and pairs (line 1) ─────────────────────────────────────────
  const headTiles =
    head > 0.001 && grow < 0.999
      ? Array.from({ length: 8 }, (_, i) => {
          const j = Math.floor(i / 2);
          const side = i % 2;
          const barX = 640 - 332 + i * 84 + 36;
          const pairX = ROW.x0 + j * ROW.dx + (side ? 31 : -31);
          const x = lerp(barX, pairX, smooth(split));
          const y = lerp(CHIP_Y + 20, ROW.y, smooth(split));
          const k = 1 - smooth(grow);
          const sz = lerp(72, 58, smooth(split)) * k;
          return (
            <g key={i} opacity={head * k}>
              <rect x={x - sz / 2} y={y - sz / 2} width={sz} height={sz} rx={8} fill={TILE} stroke={HAND_LIT} strokeWidth={2} />
              <rect x={x - sz / 2 + 3} y={y - sz / 2 + 3} width={Math.max(0, sz - 6)} height={sz * 0.3} rx={5} fill="#fff" opacity={0.08} />
            </g>
          );
        })
      : null;

  // ── the dials ───────────────────────────────────────────────────────────
  const dials = dialsOn
    ? THETA.map((th, j) => {
        const { cx, cy, r } = dialPos(j, L, off);
        const rr = r * smooth(grow);
        const aq = pos * th;
        const ak = kpos * th;
        const handW = Math.max(3, r * 0.075);
        const swept = Math.min(aq, Math.PI * 2 - 0.001);
        return (
          <g key={j}>
            <Dial id={ID} cx={cx} cy={cy} r={rr} opacity={leave} glow={0.45 + 0.15 * Math.sin(T * 0.7 + j)}>
              {trail > 0.001 && aq > 0.002 && (
                <path d={wedgePath(cx, cy, rr * 0.88, 0, swept)} fill={HAND_LIT} opacity={0.22 * trail} />
              )}
              {wedge > 0.001 && kOn > 0.001 && (
                <path
                  d={wedgePath(cx, cy, rr * 0.7, ak, aq)}
                  fill={Q}
                  opacity={(0.28 + 0.08 * Math.sin(T * 2.2)) * wedge * kOn}
                />
              )}
              {kOn > 0.001 && (
                <Hand cx={cx} cy={cy} r={rr * 0.66 * smooth(kOn)} a={ak} color={K} width={handW * 0.62} opacity={kOn} />
              )}
              <Hand cx={cx} cy={cy} r={rr * 0.84} a={aq} color={qCol} width={handW} />
            </Dial>
            <Label
              x={cx}
              y={cy + r + 46}
              text={RATE_TEXT[j]}
              size={j === 0 ? 26 : 32}
              color={HAND_PALE}
              family={mono}
              opacity={stag(rates, j, 4, 0.6) * leave * (1 - L * 0.0)}
            />
          </g>
        );
      })
    : null;

  // ── tape ────────────────────────────────────────────────────────────────
  const tape =
    tapeOp > 0.001
      ? (() => {
          const span = lerp(5.2, 3.6, L);
          const lo = Math.max(0, Math.floor(tapeC - span));
          const hi = Math.ceil(tapeC + span);
          const out = [];
          for (let p = lo; p <= hi; p++) {
            const x = tapeX(p);
            const edge = Math.min(clamp01((span + 0.5 - Math.abs(p - tapeC)) * 1.2), clamp01(Math.min(x - 80, 1200 - x) / 60));
            if (edge <= 0) continue;
            const showNum = 1 - kOn;
            out.push(
              <g key={p} opacity={edge * tapeOp}>
                <rect x={x - 48} y={TAPE_Y} width={96} height={TAPE_H} rx={9} fill="#121a28" stroke={TILE_LIT} strokeOpacity={0.6} strokeWidth={1.5} />
                {showNum > 0.001 && (
                  <text x={x} y={TAPE_Y + 34} textAnchor="middle" fontSize={24} fontFamily={mono} fill={DIM} opacity={showNum}>
                    {p}
                  </text>
                )}
              </g>,
            );
          }
          return out;
        })()
      : null;

  const markerOp = clamp01(grow * 2) * leave;
  const qx = tapeX(pos);
  const kx = tapeX(kpos);
  const qTag = qOn > 0.5 ? `Q ${Math.round(pos)}` : 'token';

  // ── score column ────────────────────────────────────────────────────────
  const SX = 1062;
  const liveScore = score(pos, kpos);
  const ROWS = ['Q 5 · K 2', 'Q 20 · K 17', 'Q 80 · K 77'];

  // ── curve ───────────────────────────────────────────────────────────────
  const plotOn = plot > 0.001;
  const fl = smooth(flat);
  const rulerX = (gg: number) => lerp(gx(gg), -60 + (gg / GMAX) * 1400 - ((life * 900) % 35) * fl * 0, fl);
  const curvePts: [number, number][] = plotOn
    ? CURVE.slice(0, Math.max(2, Math.round(CURVE.length * clamp01(plot)))).map(([gg, v]) => [rulerX(gg), lerp(sy(v), 300, fl)])
    : [];
  const dotG = dot <= 1 ? lerp(0, 1, smooth(dot)) : dot <= 2 ? lerp(1, 4, smooth(dot - 1)) : lerp(4, 16, smooth(dot - 2));
  const fastPts = FAST.map(([gg, v]) => [gx(gg), sy(v)] as [number, number]);
  const slowPts = SLOW.map(([gg, v]) => [gx(gg), sy(v)] as [number, number]);
  const parts = Math.max(fast, slow);
  const glintG = ((T - 90) / 7) * GMAX; // a glint that runs the curve every 7s
  const axesOp = clamp01(plot * 3) * (1 - fl);

  // ruler (line 8)
  const crackX = 1000;
  const tilt = smooth(crack) * 14;
  const scroll = ((T * 26) % 47) - 47;

  return (
    <g>
      <CastDefs id={ID} />

      {/* line 0: the words, their scores, the shuffle */}
      {wordsOp > 0.001 && (
        <g>
          {arcs}
          {WORDS.map((w, i) => {
            const c = chipCenter(i, shuffle, toTape, tapeX);
            const wdt = lerp(CHIP_W, 96, toTape);
            const hgt = lerp(CHIP_H, TAPE_H, toTape);
            const bob = Math.sin(T * 1.3 + i * 0.9) * 3 * (1 - toTape);
            return (
              <g key={w} opacity={wordsOp}>
                <rect x={c.x - wdt / 2} y={c.y - hgt / 2 + bob} width={wdt} height={hgt} rx={14} fill="url(#explained-long-context-1-tile)" stroke={i === FOX ? HAND_LIT : TILE_LIT} strokeWidth={i === FOX ? 3 : 1.5} />
                <text x={c.x} y={c.y + 14 + bob} textAnchor="middle" fontSize={lerp(40, 24, toTape)} fontFamily={mono} fontWeight={600} fill={SOFT}>
                  {w}
                </text>
                {where > 0.001 && (
                  <Label x={c.x} y={c.y - CHIP_H / 2 - 24 - 30 * smooth(where)} text="?" size={60} color={Q_LIT} opacity={where} weight={800} />
                )}
              </g>
            );
          })}
          <Label x={redTop.x} y={redTop.y - 10} text="score" size={28} color={HAND_PALE} opacity={arcsIn * (1 - shuffle * 0) * wordsOp} />
          <Label x={640} y={410} text="an example sentence" size={24} color={DIM} opacity={chipsIn * wordsOp} weight={500} />
          <Label x={640} y={480} text="same tokens, new order: same scores" size={30} color={SOFT} opacity={same * wordsOp} />
          <Label x={640} y={480} text="where is each token?" size={30} color={Q_LIT} opacity={where * wordsOp} />
        </g>
      )}

      {/* the position tape */}
      {tape}
      {markerOp > 0.001 && (
        <g opacity={markerOp}>
          {kOn > 0.001 && (
            <g opacity={kOn}>
              <rect x={kx - 48} y={TAPE_Y - 2} width={96} height={TAPE_H + 4} rx={10} fill={K} fillOpacity={0.28} stroke={K_LIT} strokeWidth={3} />
              <Label x={kx} y={TAPE_Y - 14} text={`K ${Math.round(kpos)}`} size={28} color={K_LIT} family={mono} />
            </g>
          )}
          <rect x={qx - 48} y={TAPE_Y - 2} width={96} height={TAPE_H + 4} rx={10} fill={qCol} fillOpacity={0.3} stroke={qColLit} strokeWidth={3} />
          <Label x={qx} y={TAPE_Y - 14} text={qTag} size={28} color={qColLit} family={mono} />
          {gapOn > 0.001 && (
            <g opacity={gapOn}>
              <path
                d={`M${kx},${TAPE_Y + TAPE_H + 10}v10H${qx}v-10`}
                fill="none"
                stroke={SOFT}
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
              <Label x={(kx + qx) / 2} y={TAPE_Y + TAPE_H + 48} text="gap 3" size={26} color={SOFT} />
            </g>
          )}
        </g>
      )}

      <Label x={60} y={76} text="15 steps later" size={28} color={SOFT} anchor="start" opacity={fifteen * leave} />
      <Label x={640} y={225} text="rotary position embedding (RoPE)" size={36} color={HAND_PALE} opacity={rope} />
      <Label x={640} y={420} text="a head: 8 numbers, in 4 pairs" size={28} color={DIM} opacity={head * (1 - smooth(grow * 3))} weight={500} />

      {headTiles}
      {dials}

      <Label x={640} y={182} text="one token later: every hand turns" size={26} color={HAND_PALE} opacity={laterTxt} />
      <Label x={640} y={478} text="one pair of numbers = one clock hand" size={28} color={SOFT} opacity={pairTxt} />
      <Label
        x={lerp(640, 455, L)}
        y={182}
        text="an example head: 4 hands"
        size={24}
        color={DIM}
        weight={500}
        opacity={example * leave * (1 - L)}
      />

      {/* the score */}
      {scoreOn > 0.001 && leave > 0.001 && (
        <g opacity={leave}>
          <Label x={SX} y={196} text="score" size={30} color={SOFT} opacity={scoreOn} />
          <Label x={SX} y={312} text={liveScore.toFixed(2)} size={112} color={Q_LIT} family={mono} weight={700} opacity={scoreOn} />
          {ROWS.map((t, i) => (
            <g key={t} opacity={clamp01(rows - i)}>
              <text x={SX - 150} y={372 + i * 40} fontSize={24} fontFamily={mono} fill={DIM}>
                {t}
              </text>
              <text x={SX + 150} y={372 + i * 40} fontSize={24} fontFamily={mono} fontWeight={700} fill={Q_LIT} textAnchor="end">
                0.39
              </text>
            </g>
          ))}
          <Label x={SX} y={494} text="our example head" size={22} color={DIM} weight={500} opacity={scoreOn * L} />
        </g>
      )}
      <MathLabel
        tex="(R_m\,q)\cdot(R_n\,k) = q\cdot R_{n-m}\,k"
        x={455}
        y={478}
        fontSize={32}
        color={SOFT}
        opacity={eq * leave}
      />

      {/* the curve */}
      {plotOn && (
        <g>
          {axesOp > 0.001 && (
            <g opacity={axesOp}>
              <line x1={cx0} y1={sy(1.08)} x2={cx0} y2={sy(-0.6)} stroke={DIM} strokeOpacity={0.5} strokeWidth={2} />
              <line x1={cx0} y1={sy(0)} x2={cx1 + 10} y2={sy(0)} stroke={DIM} strokeOpacity={0.5} strokeWidth={2} />
              <Label x={gx(24.5)} y={sy(0) + 40} text="gap" size={28} color={DIM} opacity={plotLabels} />
              <text
                x={cx0 - 34}
                y={sy(0.45)}
                fontSize={28}
                fontFamily={ui}
                fontWeight={600}
                fill={DIM}
                textAnchor="middle"
                transform={`rotate(-90 ${cx0 - 34} ${sy(0.45)})`}
                opacity={plotLabels}
              >
                score
              </text>
              <Label x={1130} y={128} text="our example head" size={26} color={DIM} anchor="end" weight={500} opacity={plotLabels * (1 - clamp01(stamp * 2))} />
            </g>
          )}
          {/* the curve itself */}
          <path d={linePath(curvePts)} fill="none" stroke={HAND} strokeWidth={14} strokeOpacity={0.35 * (1 - 0.6 * parts)} strokeLinecap="round" strokeLinejoin="round" opacity={1 - fl} />
          <path d={linePath(curvePts)} fill="none" stroke={HAND_LIT} strokeWidth={5} strokeOpacity={1 - 0.65 * parts} strokeLinecap="round" strokeLinejoin="round" opacity={1 - fl} />
          {T > 90 && plotLabels > 0.001 && glintG >= 0 && (
            <circle cx={gx(glintG % GMAX)} cy={sy(kernel(glintG % GMAX))} r={9} fill={HAND_PALE} opacity={0.5 * plotLabels * (1 - parts * 0.7)} />
          )}
          {fast > 0.001 && (
            <g opacity={fast * plotLabels}>
              <path d={linePath(fastPts)} fill="none" stroke={HAND_PALE} strokeWidth={4} strokeLinecap="round" strokeDasharray={`${fast} 1`} pathLength={1} />
              <Label x={gx(2.8)} y={172} text="fast hands: neighbors" size={30} color={HAND_PALE} anchor="start" />
            </g>
          )}
          {slow > 0.001 && (
            <g opacity={slow * plotLabels}>
              <path d={linePath(slowPts)} fill="none" stroke={SOFT} strokeWidth={14} strokeOpacity={0.14} strokeLinecap="round" />
              <path d={linePath(slowPts)} fill="none" stroke={SOFT} strokeWidth={4} strokeLinecap="round" strokeDasharray={`${slow} 1`} pathLength={1} />
              <Label x={gx(25)} y={sy(0.68)} text="slow hands: far, faint" size={30} color={SOFT} />
            </g>
          )}
          {stops > 0.001 &&
            STOPS.map((st, i) => {
              const op = clamp01(stops - i) * plotLabels;
              if (op <= 0.001) return null;
              const x = gx(st.g);
              const y = sy(kernel(st.g));
              return (
                <g key={st.text} opacity={op}>
                  <circle cx={x} cy={y} r={7} fill={Q_LIT} />
                  <Label x={x + st.dx} y={y + st.dy} text={st.text} size={44} color={Q_LIT} family={mono} weight={700} anchor={st.anchor} />
                  {i > 0 && i < 3 && <Label x={x} y={sy(0) + 38} text={String(st.g)} size={26} color={DIM} family={mono} />}
                  {i === 3 && <Label x={x} y={sy(0) + 38} text="16" size={26} color={DIM} family={mono} />}
                </g>
              );
            })}
          {stops > 0.001 && plotLabels > 0.001 && (
            <g opacity={plotLabels}>
              <circle cx={gx(dotG)} cy={sy(kernel(dotG))} r={18} fill={Q} opacity={0.25} />
              <circle cx={gx(dotG)} cy={sy(kernel(dotG))} r={10} fill={Q_LIT} />
            </g>
          )}
          {stamp > 0.001 && (
            <g opacity={clamp01(stamp)} transform={`translate(${958} ${118}) rotate(-5) scale(${lerp(1.5, 1, clamp01(stamp))})`}>
              <rect x={-190} y={-36} width={380} height={58} rx={10} fill="none" stroke={Q_LIT} strokeWidth={3} />
              <text x={0} y={4} textAnchor="middle" fontSize={30} fontWeight={700} fontFamily={ui} fill={Q_LIT}>
                this example: base 100
              </text>
            </g>
          )}
        </g>
      )}

      {/* line 8: an endless ruler */}
      {fl > 0.001 && (
        <g opacity={fl}>
          <g transform={`rotate(${tilt} ${crackX} 300)`}>
            <g clipPath={undefined}>
              <rect x={crackX} y={280} width={360} height={40} rx={20} fill={HAND} opacity={0.25 * (1 - smooth(crack))} />
              <rect x={crackX} y={291} width={360} height={18} rx={4} fill="url(#explained-long-context-1-blue)" />
              <rect x={crackX} y={291} width={360} height={18} rx={4} fill={DANGER} opacity={smooth(crack)} />
              {Array.from({ length: 9 }, (_, i) => {
                const x = crackX + 10 + i * 47 + ((scroll + 47) % 47);
                return <line key={i} x1={x} y1={270} x2={x} y2={291} stroke={mix(HAND_PALE, DANGER_LIT, smooth(crack))} strokeWidth={3} strokeLinecap="round" />;
              })}
            </g>
          </g>
          <rect x={-60} y={280} width={crackX + 80} height={40} rx={20} fill={HAND} opacity={0.25} />
          <rect x={-60} y={291} width={crackX + 60 - 6 * smooth(crack)} height={18} rx={4} fill="url(#explained-long-context-1-blue)" />
          {Array.from({ length: 24 }, (_, i) => {
            const x = -60 + i * 47 + ((scroll + 47) % 47);
            if (x > crackX - 4) return null;
            return <line key={i} x1={x} y1={i % 5 === 0 ? 258 : 270} x2={x} y2={291} stroke={HAND_PALE} strokeWidth={3} strokeLinecap="round" />;
          })}
          <Label x={560} y={210} text="only the gap matters" size={36} color={SOFT} opacity={onlyGap} />
          <Label x={560} y={390} text="any length should work?" size={32} color={HAND_PALE} opacity={anyLen} />
          {crack > 0.001 && (
            <g opacity={clamp01(crack * 1.5)}>
              <path d={`M${crackX - 4},284 l8,8 l-7,6 l9,8 l-6,8`} fill="none" stroke={DANGER_LIT} strokeWidth={3} strokeLinejoin="round" />
              <Label x={crackX + 70} y={225} text="?" size={96} color={DANGER_LIT} weight={800} />
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
