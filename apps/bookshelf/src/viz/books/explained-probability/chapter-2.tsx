// Probability, chapter 2: the same 900 rolls re-sort for one, two, five and thirty dice, and the stacks grow into a bell.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER, AMBER_HI, BLUE, BLUE_HI, DIM, Die, DieDefs, INK, T, bump, clamp, curvePath, lerp, npdf, ramp, smooth, stagger,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-probability-2';

// ───────────── the 900 rolls (a seeded simulation) ─────────────
const SAMPLES = 900;
const NS = [1, 2, 5, 30] as const;
const rand = mulberry32(3077);
const SUMS: number[][] = NS.map((n) =>
  Array.from({ length: SAMPLES }, () => {
    let s = 0;
    for (let d = 0; d < n; d++) s += 1 + Math.floor(rand() * 6);
    return s;
  }),
);

// ───────────── the histogram ─────────────
const FLOOR = 482;
const AX0 = 150;
const AX1 = 1130;
interface Layout {
  lo: number; // first sum on the axis
  hi: number; // last sum on the axis
  bin: number; // sums per column
  k: number; // dots per row in a column
  p: number; // dot pitch
  ticks: number[];
}
const LAYOUTS: Layout[] = [
  { lo: 1, hi: 6, bin: 1, k: 8, p: 15, ticks: [1, 2, 3, 4, 5, 6] },
  { lo: 2, hi: 12, bin: 1, k: 6, p: 13, ticks: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { lo: 5, hi: 30, bin: 1, k: 3, p: 10.5, ticks: [5, 10, 15, 20, 25, 30] },
  { lo: 69, hi: 140, bin: 3, k: 4, p: 10, ticks: [75, 90, 105, 120, 135] },
];
const xOf = (L: Layout, s: number) => AX0 + ((s - L.lo + 0.5) / (L.hi - L.lo + 1)) * (AX1 - AX0);
const sOf = (L: Layout, x: number) => L.lo - 0.5 + ((x - AX0) / (AX1 - AX0)) * (L.hi - L.lo + 1);

// every dot's place in each layout
const PX: Float32Array[] = [];
const PY: Float32Array[] = [];
const COUNTS: Map<number, number>[] = [];
LAYOUTS.forEach((L, ph) => {
  const xs = new Float32Array(SAMPLES);
  const ys = new Float32Array(SAMPLES);
  const fill = new Map<number, number>();
  for (let i = 0; i < SAMPLES; i++) {
    const s = clamp(SUMS[ph][i], L.lo, L.hi);
    const b = Math.floor((s - L.lo) / L.bin);
    const slot = fill.get(b) ?? 0;
    fill.set(b, slot + 1);
    const centre = xOf(L, L.lo + b * L.bin + (L.bin - 1) / 2);
    xs[i] = centre + ((slot % L.k) - (L.k - 1) / 2) * L.p;
    ys[i] = FLOOR - L.p / 2 - Math.floor(slot / L.k) * L.p;
  }
  PX.push(xs);
  PY.push(ys);
  COUNTS.push(fill);
});
const STAG = Float32Array.from({ length: SAMPLES }, () => rand());
const PHASE = Float32Array.from({ length: SAMPLES }, () => rand() * Math.PI * 2);
const colTop = (ph: number, b: number) => {
  const L = LAYOUTS[ph];
  return FLOOR - Math.ceil((COUNTS[ph].get(b) ?? 0) / L.k) * L.p;
};

// the bell, to the same scale as the stacks: expected dots per column ÷ dots per row × pitch
const MU5 = 17.5;
const SD5 = Math.sqrt((5 * 35) / 12);
const MU30 = 105;
const SD30 = Math.sqrt((30 * 35) / 12);
const bellH = (ph: 2 | 3, x: number) => {
  const L = LAYOUTS[ph];
  const s = sOf(L, x);
  const [mu, sd] = ph === 2 ? [MU5, SD5] : [MU30, SD30];
  return (SAMPLES * L.bin * npdf(s, mu, sd) * L.p) / L.k + L.p * 0.5 * (npdf(s, mu, sd) / npdf(mu, mu, sd));
};
// one die, ideal: 150 dots a face
const FLAT_H = (SAMPLES / 6 / LAYOUTS[0].k) * LAYOUTS[0].p;
// two dice, exact: ways out of 36
const ways2 = (s: number) => 6 - Math.abs(s - 7);

// the five-dice gaps between the stacks and the bell
const GAPS: { x: number; y0: number; y1: number }[] = [];
for (let s = LAYOUTS[2].lo; s <= LAYOUTS[2].hi; s++) {
  const x = xOf(LAYOUTS[2], s);
  const top = colTop(2, s - LAYOUTS[2].lo);
  const bell = FLOOR - bellH(2, x);
  if (Math.abs(top - bell) > 9) GAPS.push({ x, y0: top, y1: bell });
}

// the pieces that pour into the bell at the end
const POUR = Array.from({ length: 110 }, (_, i) => {
  const x = lerp(380, 900, rand());
  return { x, x0: x + (rand() - 0.5) * 160, delay: (i / 110) * 0.7, rot: rand() * 90 };
});

// ───────────── the dice ─────────────
const DIE_HOME = { x: 640, y: 104, size: 86 };
// the row of dice at the top left, for 2, 5 and 30 dice
const rowPos = (n: number, j: number) => {
  if (n <= 5) {
    const size = n === 2 ? 62 : 48;
    return { x: 100 + j * (size + 12), y: 100, size };
  }
  return { x: 92 + (j % 15) * 27, y: 84 + Math.floor(j / 15) * 30, size: 23 };
};
// where the rain is when the voice says "900"
const FACES = Array.from({ length: 30 }, () => 1 + Math.floor(rand() * 6));

let rain900 = 0;
// the header beside the row of dice: two, five, thirty
const HEADS = [
  { name: 'two dice, add them', sums: '', x: 250, y: 110 },
  { name: 'five dice', sums: 'sums 5 to 30', x: 370, y: 110 },
  { name: '30 dice', sums: 'sums 30 to 180', x: 500, y: 106 },
];
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const ch = {
    life: c('life'),
    floor: c('floor'),
    drop: c('drop'),
    spin: c('spin'),
    tags: c('tags'),
    oneDie: c('oneDie'),
    outline: c('outline'),
    flat: c('flat'),
    meh: c('meh'),
    rain: c('rain'),
    pulse: c('pulse'),
    each150: c('each150'),
    two: c('two'),
    m12: c('m12'),
    tri: c('tri'),
    seven: c('seven'),
    seven7: c('seven7'),
    twoW: c('twoW'),
    five: c('five'),
    m25: c('m25'),
    bell: c('bell'),
    gaps: c('gaps'),
    knock: c('knock'),
    thirty: c('thirty'),
    m530: c('m530'),
    movesIn: c('movesIn'),
    inset: c('inset'),
    glow: c('glow'),
    noise: c('noise'),
    meas: c('meas'),
    pour: c('pour'),
    caveat: c('caveat'),
  };
  const E = ease;
  tl.tween(ch.life, voice.duration, { at: 0, dur: voice.duration, ease: E.linear });
  // 0 · one die, six faces, six equal chances
  tl.tween(ch.floor, 1, { at: 0.05, dur: 1.0, ease: E.draw });
  tl.tween(ch.drop, 1, { at: 0.05, dur: 0.75, ease: E.linear });
  tl.tween(ch.oneDie, 1, { at: voice.on(0, 'one'), dur: 0.5, ease: E.enter });
  tl.tween(ch.spin, 1, { at: voice.on(0, 'six'), dur: 0.85, ease: E.move });
  tl.tween(ch.tags, 1, { at: voice.on(0, 'six equal'), dur: 0.8, ease: E.linear });
  // 1 · flat; knows nothing
  tl.tween(ch.outline, 1, { at: voice.at(1), dur: 1.0, ease: E.move });
  tl.tween(ch.flat, 1, { at: voice.on(1, 'flat'), dur: 0.8, ease: E.draw });
  tl.tween(ch.meh, 1, { at: voice.on(1, 'knows'), dur: 0.4, ease: E.enter });
  tl.tween(ch.meh, 0, { at: voice.at(2), dur: 0.3, ease: E.enter });
  // 2 · 900 rolls
  tl.tween(ch.rain, 1, { at: voice.on(2, 'roll'), dur: voice.after(2, 'lands') - voice.on(2, 'roll'), ease: E.linear });
  rain900 = (voice.on(2, '900') - voice.on(2, 'roll')) / (voice.after(2, 'lands') - voice.on(2, 'roll'));
  // 3 · flat, as promised
  tl.tween(ch.pulse, 1, { at: voice.at(3), dur: 0.9, ease: E.linear });
  tl.tween(ch.each150, 1, { at: voice.at(3), dur: 0.5, ease: E.enter });
  // 4 · two dice, stack the sums
  tl.tween(ch.two, 1, { at: voice.on(4, 'two'), dur: 0.8, ease: E.move });
  tl.tween(ch.m12, 1, { at: voice.on(4, 'stack'), dur: 1.4, ease: E.linear });
  // 5 · the middle; 7 versus 2
  tl.tween(ch.tri, 1, { at: voice.on(5, 'prefer'), dur: 0.9, ease: E.draw });
  tl.tween(ch.seven, 1, { at: voice.on(5, 'more ways'), dur: 0.9, ease: E.linear });
  tl.tween(ch.seven7, 1, { at: voice.on(5, '7'), dur: 0.4, ease: E.enter });
  tl.tween(ch.twoW, 1, { at: voice.on(5, 'than'), dur: 0.5, ease: E.enter });
  // 6 · five dice, a mound
  tl.tween(ch.five, 1, { at: voice.on(6, 'Five'), dur: 0.7, ease: E.move });
  tl.tween(ch.m25, 1, { at: voice.on(6, 'Five') + 0.3, dur: 1.4, ease: E.linear });
  // 7 · the bell sidles up, almost fits, knocks
  tl.tween(ch.bell, 1, { at: voice.on(7, 'bell'), dur: 1.4, ease: E.move });
  tl.tween(ch.gaps, 1, { at: voice.on(7, 'almost'), dur: 0.6, ease: E.enter });
  tl.tween(ch.knock, 1, { at: voice.on(7, 'knocking'), dur: 0.7, ease: E.linear });
  tl.tween(ch.gaps, 0, { at: voice.end(7) + 0.1, dur: 0.4, ease: E.move });
  // 8 · thirty dice; the bell moves in
  tl.tween(ch.thirty, 1, { at: voice.on(8, 'Thirty'), dur: 0.8, ease: E.move });
  tl.tween(ch.m530, 1, { at: voice.on(8, 'Thirty') + 0.3, dur: 1.5, ease: E.linear });
  tl.tween(ch.movesIn, 1, { at: voice.on(8, 'moves'), dur: 0.6, ease: E.pop });
  // 9 · each die still flat; the sum grew a personality
  tl.tween(ch.inset, 1, { at: voice.on(9, 'individual'), dur: 0.8, ease: E.move });
  tl.tween(ch.glow, 1, { at: voice.on(9, 'sum'), dur: 0.9, ease: E.enter });
  // 10 · noise, measurement error; many small pieces
  tl.tween(ch.noise, 1, { at: voice.on(10, 'Noise'), dur: 0.5, ease: E.enter });
  tl.tween(ch.meas, 1, { at: voice.on(10, 'measurement'), dur: 0.5, ease: E.enter });
  tl.tween(ch.pour, 1, { at: voice.on(10, 'small'), dur: 2.2, ease: E.linear });
  tl.tween(ch.caveat, 1, { at: voice.on(10, 'independent'), dur: 0.6, ease: E.enter });
  return { tl, ch };
}
const scene = buildScene();
const { ch } = scene;
type S = SceneState;
const g = (s: S, k: keyof typeof ch) => s.get(ch[k]);

/** progress of dot i in a re-sort driven by m */
const moveOf = (m: number, i: number) => smooth(clamp(m * 1.6 - STAG[i] * 0.6));

function dotPos(s: S, i: number): [number, number, number] {
  const m12 = g(s, 'm12');
  const m25 = g(s, 'm25');
  const m530 = g(s, 'm530');
  let x = PX[0][i];
  let y = PY[0][i];
  let r = LAYOUTS[0].p * 0.4;
  const steps: [number, number][] = [
    [m12, 1],
    [m25, 2],
    [m530, 3],
  ];
  for (const [m, ph] of steps) {
    if (m <= 0) break;
    const u = moveOf(m, i);
    x = lerp(x, PX[ph][i], u);
    y = lerp(y, PY[ph][i], u) - 70 * bump(u);
    r = lerp(r, LAYOUTS[ph].p * 0.4, u);
  }
  return [x, y, r];
}

const CV = { x: 40, y: 40, w: 1200, h: 560 };
function drawDots(ctx: CanvasRenderingContext2D, s: S) {
  const rain = g(s, 'rain');
  if (rain <= 0) return;
  ctx.save();
  ctx.translate(-CV.x, -CV.y);
  const life = g(s, 'life');
  const glow = g(s, 'glow');
  for (let i = 0; i < SAMPLES; i++) {
    const start = (i / SAMPLES) * 0.9;
    const u = clamp((rain - start) / 0.1);
    if (u <= 0) continue;
    let [x, y, r] = dotPos(s, i);
    if (u < 1) {
      x = lerp(DIE_HOME.x, x, 1 - (1 - u) * (1 - u));
      y = lerp(DIE_HOME.y + 30, y, u * u);
    }
    const tw = 0.82 + 0.18 * Math.sin(life * 2.1 + PHASE[i]);
    ctx.globalAlpha = tw;
    ctx.fillStyle = u < 1 ? BLUE_HI : BLUE;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (glow > 0) {
      ctx.globalAlpha = 0.25 * glow * tw;
      ctx.fillStyle = BLUE_HI;
      ctx.beginPath();
      ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** Tick labels for one layout, faded by o. */
function Ticks({ ph, o }: { ph: number; o: number }) {
  if (o < 0.01) return null;
  const L = LAYOUTS[ph];
  return (
    <g opacity={o}>
      {L.ticks.map((t) => (
        <T key={t} x={xOf(L, t)} y={FLOOR + 38} size={ph === 0 ? 34 : 26} anchor="middle" color={ph === 0 ? INK : DIM}
          weight={ph === 0 ? 700 : 500}>
          {t}
        </T>
      ))}
    </g>
  );
}

/** A pair of small dice, side by side. */
function Pair({ x, y, a, b, o, size = 24 }: { x: number; y: number; a: number; b: number; o: number; size?: number }) {
  if (o < 0.01) return null;
  return (
    <g>
      <Die x={x - size * 0.56} y={y} size={size} face={a} o={o} id={ID} />
      <Die x={x + size * 0.56} y={y} size={size} face={b} o={o} id={ID} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = g(s, 'life');
  const floor = g(s, 'floor');
  const drop = g(s, 'drop');
  const spin = g(s, 'spin');
  const tags = g(s, 'tags');
  const oneDie = g(s, 'oneDie');
  const outline = g(s, 'outline');
  const flat = g(s, 'flat');
  const meh = g(s, 'meh');
  const rain = g(s, 'rain');
  const pulse = g(s, 'pulse');
  const each150 = g(s, 'each150');
  const two = smooth(g(s, 'two'));
  const m12 = g(s, 'm12');
  const tri = g(s, 'tri');
  const seven = g(s, 'seven');
  const twoW = g(s, 'twoW');
  const seven7 = g(s, 'seven7');
  const five = smooth(g(s, 'five'));
  const m25 = g(s, 'm25');
  const bell = g(s, 'bell');
  const gaps = g(s, 'gaps');
  const knock = g(s, 'knock');
  const thirty = smooth(g(s, 'thirty'));
  const m530 = g(s, 'm530');
  const movesIn = g(s, 'movesIn');
  const inset = smooth(g(s, 'inset'));
  const glow = g(s, 'glow');
  const noise = g(s, 'noise');
  const meas = g(s, 'meas');
  const pour = g(s, 'pour');
  const caveat = g(s, 'caveat');

  // which layout the axis shows
  const ax = [1 - ramp(m12, 0.2, 0.5), ramp(m12, 0.5, 0.8) * (1 - ramp(m25, 0.2, 0.5)), ramp(m25, 0.5, 0.8) * (1 - ramp(m530, 0.2, 0.5)), ramp(m530, 0.5, 0.8)];

  // the first die: falls, tumbles, then moves to the row
  const fall = drop;
  const dieY = lerp(-60, DIE_HOME.y, 1 - (1 - fall) ** 2) - 30 * bump(ramp(fall, 0.75, 1));
  const tumble = (1 - fall) * 260 + spin * 360;
  const spinFace = spin > 0 && spin < 1 ? 1 + (Math.floor(spin * 11) % 6) : 5;
  const face = meh > 0.5 ? 0 : spinFace;
  const nDice = thirty > 0 ? 30 : five > 0 ? 5 : 2;
  const rowIn = thirty > 0 ? thirty : five > 0 ? five : two;
  const idle = Math.sin(life * 1.3) * 3;

  // the bell: slides in from the right as five dice, morphs to thirty
  const bellO = smooth(ramp(bell, 0, 0.5));
  const bellDx = (1 - smooth(bell)) * 380;
  const knockY = -14 * (bump(ramp(knock, 0, 0.5)) + 0.6 * bump(ramp(knock, 0.5, 1)));
  const mix = smooth(ramp(m530, 0.25, 0.95));
  const bellF = (x: number) => FLOOR - lerp(bellH(2, x - bellDx), bellH(3, x), mix) + knockY;
  const bellEnd = Math.min(1235, AX1 + bellDx);
  const bellPath = curvePath(bellF, AX0, bellEnd, 200);
  const bellFill = curvePath(bellF, AX0, bellEnd, 200, FLOOR);

  return (
    <g>
      <defs>
        <DieDefs id={ID} />
        <linearGradient id={`${ID}-bell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={AMBER} stopOpacity={0.42} />
          <stop offset="1" stopColor={AMBER} stopOpacity={0.03} />
        </linearGradient>
        <linearGradient id={`${ID}-floor`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={INK} stopOpacity={0} />
          <stop offset="0.12" stopColor={INK} stopOpacity={0.7} />
          <stop offset="0.88" stopColor={INK} stopOpacity={0.7} />
          <stop offset="1" stopColor={INK} stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* the floor */}
      <rect x={640 - 540 * floor} width={1080 * floor} y={FLOOR} height={3} rx={1.5} fill={`url(#${ID}-floor)`} />
      <Ticks ph={0} o={ax[0] * floor} />
      <Ticks ph={1} o={ax[1] * ramp(seven7, 0, 1)} />
      {ax[1] > 0.01 && seven7 < 1 && (
        <g opacity={ax[1] * (1 - seven7)}>
          {LAYOUTS[1].ticks.map((t) => (
            <line key={t} x1={xOf(LAYOUTS[1], t)} x2={xOf(LAYOUTS[1], t)} y1={FLOOR + 10} y2={FLOOR + 20} stroke={DIM} strokeWidth={2} />
          ))}
        </g>
      )}
      <Ticks ph={2} o={ax[2]} />
      <Ticks ph={3} o={ax[3]} />

      {/* one die's ideal: six equal outline bars and a flat line */}
      {outline > 0.01 && ax[0] > 0.01 && (
        <g opacity={ax[0]}>
          {[1, 2, 3, 4, 5, 6].map((f) => {
            const x = xOf(LAYOUTS[0], f);
            const h = FLAT_H * smooth(outline);
            return (
              <rect key={f} x={x - 66} y={FLOOR - h} width={132} height={h} rx={6} fill={AMBER} fillOpacity={0.06}
                stroke={AMBER} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="7 6" />
            );
          })}
        </g>
      )}
      {flat > 0.01 && ax[0] > 0.01 && (
        <g opacity={ax[0]}>
          <line x1={AX0} x2={lerp(AX0, AX1, flat)} y1={FLOOR - FLAT_H} y2={FLOOR - FLAT_H} stroke={AMBER}
            strokeWidth={4 + 4 * bump(pulse)} strokeLinecap="round" />
          <T x={AX1 + 14} y={FLOOR - FLAT_H + 11} size={34} color={AMBER} weight={700} o={ramp(flat, 0.7, 1)}>flat</T>
        </g>
      )}

      {/* the two-dice triangle: ways out of 36, to scale */}
      {tri > 0.01 && ax[1] > 0.01 && (
        <polyline
          points={Array.from({ length: 11 }, (_, k) => {
            const sum = k + 2;
            const L = LAYOUTS[1];
            return `${xOf(L, sum)},${FLOOR - (SAMPLES * ways2(sum)) / 36 / L.k * L.p}`;
          }).join(' ')}
          fill="none" stroke={AMBER} strokeWidth={3.5} strokeLinejoin="round"
          strokeDasharray={`${2000 * tri} 4000`} opacity={ax[1] * (1 - ramp(m25, 0, 0.2))}
        />
      )}

      {bellO > 0.01 && <path d={bellFill} fill={`url(#${ID}-bell)`} opacity={bellO * (0.3 + 0.7 * glow)} />}
      <CanvasLayer state={s} draw={drawDots} x={CV.x} y={CV.y} width={CV.w} height={CV.h} />

      {/* the 1/6 tags ride the tops of the ideal bars */}
      {tags > 0.01 && ax[0] > 0.01 && (
        <g opacity={ax[0] * (1 - each150) * (1 - ramp(rain, 0, 0.06))}>
          {[1, 2, 3, 4, 5, 6].map((f, k) => (
            <T key={f} x={xOf(LAYOUTS[0], f)} y={FLOOR - 18 - FLAT_H * smooth(outline) - (outline > 0 ? 6 : 0)} size={28}
              anchor="middle" color={AMBER} weight={700} o={stagger(tags, k, 6, 1)}>
              1/6
            </T>
          ))}
        </g>
      )}
      {each150 > 0.01 && ax[0] > 0.01 && (
        <g opacity={each150 * ax[0]}>
          <T x={AX1} y={FLOOR - FLAT_H - 22} size={32} anchor="end" weight={700}>about 150 each</T>
        </g>
      )}

      {/* 7 has six ways, 2 has one */}
      {seven > 0.01 && ax[1] > 0.01 && (
        <g opacity={ax[1] * (1 - ramp(five, 0, 0.45))}>
          {[[1, 6], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1]].map(([a, b], k) => {
            const u = stagger(seven, k, 6, 1);
            const tx = 640 + ((k % 3) - 1) * 66;
            const ty = 82 + Math.floor(k / 3) * 34;
            return <Pair key={k} x={lerp(640, tx, smooth(u))} y={lerp(150, ty, smooth(u))} a={a} b={b} o={u} />;
          })}
          <T x={752} y={110} size={30} weight={700} o={seven7}>7: 6 ways of 36</T>
          <rect x={xOf(LAYOUTS[1], 7) - 42} y={colTop(1, 5) - 6} width={84} height={FLOOR - colTop(1, 5) + 6} rx={6}
            fill="none" stroke={INK} strokeWidth={2.5} opacity={ramp(seven, 0.2, 0.6)} />
          <Pair x={xOf(LAYOUTS[1], 2)} y={colTop(1, 0) - 30} a={1} b={1} o={twoW} />
          <rect x={xOf(LAYOUTS[1], 2) - 42} y={colTop(1, 0) - 6} width={84} height={FLOOR - colTop(1, 0) + 6} rx={6}
            fill="none" stroke={INK} strokeWidth={2.5} opacity={twoW} />
          <T x={92} y={206} size={28} weight={700} o={twoW}>2: 1 way of 36</T>
          <line x1={xOf(LAYOUTS[1], 2)} y1={220} x2={xOf(LAYOUTS[1], 2)} y2={colTop(1, 0) - 48} stroke={INK} strokeWidth={2}
            strokeDasharray="4 5" opacity={twoW} />
        </g>
      )}

      {/* the bell */}
      {bellO > 0.01 && (
        <g opacity={bellO}>
          <path d={bellPath} fill="none" stroke={AMBER} strokeWidth={10 + 8 * bump(movesIn)} strokeOpacity={0.15 + 0.15 * glow} />
          <path d={bellPath} fill="none" stroke={glow > 0.5 ? AMBER_HI : AMBER} strokeWidth={4} strokeLinejoin="round" />
          <T x={lerp(780, 770, mix)} y={lerp(lerp(112, 178, smooth(ramp(bell, 0.75, 1))), 210, mix) + knockY} size={30} color={AMBER} weight={700}
            o={(1 - ramp(glow, 0, 0.4)) * ramp(bell, 0, 0.2)}>
            bell curve
          </T>
          <T x={770} y={210} size={30} color={AMBER} weight={700} o={ramp(glow, 0.5, 1)}>the sum: a bell</T>
        </g>
      )}
      {gaps > 0.01 && (
        <g opacity={gaps}>
          {GAPS.map((gp, k) => (
            <line key={k} x1={gp.x} x2={gp.x} y1={gp.y0} y2={gp.y1 + knockY} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          ))}
          <T x={AX1} y={FLOOR - 250} size={34} anchor="end" weight={700}>almost</T>
        </g>
      )}

      {/* the many small pieces pouring into the bell */}
      {pour > 0 && pour < 1 && (
        <g>
          {POUR.map((p, k) => {
            const u = clamp((pour - p.delay) / 0.3);
            if (u <= 0 || u >= 1) return null;
            const y = lerp(150, bellF(p.x) + 30, u * u);
            return (
              <rect key={k} x={lerp(p.x0, p.x, u) - 5} y={y - 5} width={10} height={10} rx={2} fill={BLUE_HI}
                opacity={1 - ramp(u, 0.8, 1)} transform={`rotate(${p.rot * (1 - u)} ${lerp(p.x0, p.x, u)} ${y})`} />
            );
          })}
        </g>
      )}
      {noise > 0.01 && (
        <g>
          <T x={420} y={lerp(300, 340, 1 - noise)} size={32} weight={700} anchor="end" o={noise} halo>noise</T>
          <T x={880} y={lerp(300, 340, 1 - meas)} size={32} weight={700} o={meas} halo>measurement error</T>
        </g>
      )}
      <T x={1200} y={92} size={30} anchor="end" weight={600} o={caveat}>roughly: the pieces need finite variance</T>
      <T x={1200} y={92} size={24} anchor="end" color={DIM} o={ramp(m530, 0.6, 1) * (1 - inset)}>30 is not a magic number</T>

      {/* the dice */}
      {nDice === 2 && two === 0 && (
        <g>
          <Die x={DIE_HOME.x} y={dieY + idle * fall} size={DIE_HOME.size} face={face} rot={tumble} o={Math.min(1, fall * 3)} id={ID} />
          <T x={DIE_HOME.x + 66} y={DIE_HOME.y + 10} size={30} weight={700} o={oneDie * (1 - ramp(rain, 0, 0.1))}>one die</T>
        </g>
      )}
      {two > 0 && (
        <g opacity={1 - inset}>
          {Array.from({ length: nDice }, (_, j) => {
            const to = rowPos(nDice, j);
            const prevN = nDice === 30 ? 5 : nDice === 5 ? 2 : 1;
            const from = j < prevN ? (prevN === 1 ? DIE_HOME : rowPos(prevN, j)) : { ...to, y: to.y - 60 };
            const u = j < prevN ? rowIn : stagger(rowIn, j - prevN, nDice - prevN, 3);
            return (
              <Die key={j} x={lerp(from.x, to.x, u)} y={lerp(from.y, to.y, u) + idle * 0.4} size={lerp(from.size, to.size, u)}
                face={j === 0 && nDice === 2 && u < 1 ? 5 : FACES[j]} rot={(1 - u) * 90} o={j < prevN ? 1 : u} id={ID} />
            );
          })}
          {HEADS.map((h, k) => {
            const mCur = [rowIn, m25, m530][k];
            const next = [five, thirty, 0][k];
            const shown = (k === 0 ? ramp(two, 0.5, 1) : ramp(mCur, 0.15, 0.45)) * (1 - ramp(next, 0, 0.35));
            if (shown < 0.01) return null;
            return (
              <g key={k} opacity={shown}>
                <T x={h.x} y={h.y} size={30} weight={700}>{h.name}</T>
                {h.sums && <T x={h.x} y={h.y + 34} size={24} color={DIM} o={ramp(mCur, 0.4, 0.8)}>{h.sums}</T>}
              </g>
            );
          })}
        </g>
      )}

      {/* one die, still flat */}
      {inset > 0.01 && (
        <g opacity={inset}>
          <Die x={110} y={104} size={56} face={3} rot={idle} id={ID} />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <rect key={k} x={160 + k * 22} y={132 - 52 * inset} width={16} height={52 * inset} rx={3} fill={AMBER} opacity={0.85} />
          ))}
          <T x={160} y={170} size={26} weight={700}>each die: still flat</T>
        </g>
      )}

      {/* counter and the simulation note */}
      {rain > 0 && (
        <g>
          <g opacity={(1 - two) * Math.min(1, rain * 8)}>
            <T x={90} y={112} size={64} weight={700} o={ramp(rain, rain900, rain900 + 0.05)}>900</T>
            <T x={92} y={148} size={28} o={ramp(rain, rain900, rain900 + 0.05)}>rolls</T>
            <rect x={92} y={164} width={150} height={8} rx={4} fill={INK} opacity={0.18} />
            <rect x={92} y={164} width={150 * clamp((rain - 0.1) / 0.9)} height={8} rx={4} fill={BLUE} />
          </g>
          <T x={1130} y={566} size={22} anchor="end" color={DIM} o={Math.min(1, rain * 5)}>900 simulated rolls</T>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
