// Durable Evals, chapter 1: one big score-over-time chart. Four benchmarks climb, bend and go flat; the steep part
// glows green, the flat top goes grey, and the chart ends on the book's question: how long does it keep measuring?
import { CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  Bracket,
  CastDefs,
  DIM,
  GREEN_LIT,
  GREY,
  GREY_DIM,
  Glow,
  INK,
  NoiseBand,
  RED,
  Tag,
  Txt,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-durable-evals-1';

// ---------------------------------------------------------------------------
// The chart: years 2018..2026 across, score 30%..100% up.
// ---------------------------------------------------------------------------
const X = (yr: number): number => 200 + (yr - 2018) * 113.75;
const Y = (s: number): number => 520 - (s - 30) * (400 / 70);

/** Monotone cubic through the points (Fritsch–Carlson), so a replot never overshoots. */
function monotone(pts: [number, number][]): (x: number) => number {
  const n = pts.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  const m: number[] = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x: number) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const hh = pts[i + 1][0] - pts[i][0];
    const t = (x - pts[i][0]) / hh;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * pts[i][1] +
      (t3 - 2 * t2 + t) * hh * m[i] +
      (-2 * t3 + 3 * t2) * pts[i + 1][1] +
      (t3 - t2) * hh * m[i + 1]
    );
  };
}

interface Series {
  name: string;
  col: string;
  pts: [number, number][];
  /** where the curve has gone flat */
  flatFrom: number;
  f: (yr: number) => number;
  launch: number;
  end: number;
  /** name label, relative to the launch dot */
  nameDx: number;
  nameDy: number;
  nameAnchor: 'start' | 'middle' | 'end';
}

// Reported best scores, replotted roughly (the plan's shape points). GSM8K is drawn pink, not green: green means
// "still telling models apart" in this book.
const mk = (
  name: string,
  col: string,
  pts: [number, number][],
  flatFrom: number,
  nameDx: number,
  nameDy: number,
  nameAnchor: 'start' | 'middle' | 'end',
): Series => ({ name, col, pts, flatFrom, f: monotone(pts), launch: pts[0][0], end: pts[pts.length - 1][0], nameDx, nameDy, nameAnchor });
const SERIES: Series[] = [
  mk('GLUE', '#7dd3fc', [[2018.4, 70], [2018.8, 80], [2019.5, 88], [2020.2, 90], [2020.8, 91], [2022.6, 91.2]], 2020.3, 0, 60, 'middle'),
  mk('SuperGLUE', '#c4b5fd', [[2019.5, 72], [2019.9, 85], [2020.3, 89], [2021.0, 90], [2021.6, 90.6], [2023.2, 90.8]], 2021.0, 12, 30, 'start'),
  mk('MMLU', '#fcd34d', [[2020.7, 43.9], [2022.3, 67.5], [2022.9, 75.2], [2023.2, 86.4], [2024.5, 90], [2026, 90.4]], 2024.2, 0, 42, 'middle'),
  mk('GSM8K', '#f0abfc', [[2021.8, 35], [2022.5, 74], [2023.2, 92], [2024.3, 92.6], [2026, 92.9]], 2023.3, 14, 26, 'start'),
];
const [GLUE, SUPER, MMLU, GSM] = SERIES;
// the human baselines: no number is printed for them
const HUMAN_GLUE = 87.1;
const HUMAN_SUPER = 89.8;
const crossing = (s: Series, level: number): number => {
  for (let yr = s.launch; yr < s.end; yr += 0.005) if (s.f(yr) >= level) return yr;
  return s.end;
};
const CROSS_GLUE = crossing(GLUE, HUMAN_GLUE);
const CROSS_SUPER = crossing(SUPER, HUMAN_SUPER);

// ---------------------------------------------------------------------------
// The study: 60 benchmarks as small panels, nearly half (28) gone flat.
// ---------------------------------------------------------------------------
const GRID = { cols: 10, rows: 6, w: 64, h: 40, gap: 12, cx: 640, cy: 345 };
const GW = GRID.cols * GRID.w + (GRID.cols - 1) * GRID.gap;
const GH = GRID.rows * GRID.h + (GRID.rows - 1) * GRID.gap;
const PANELS = Array.from({ length: 60 }, (_, i) => ({
  x: GRID.cx - GW / 2 + (i % GRID.cols) * (GRID.w + GRID.gap),
  y: GRID.cy - GH / 2 + Math.floor(i / GRID.cols) * (GRID.h + GRID.gap),
}));
const GREY_SET = (() => {
  const r = mulberry32(60);
  const idx = PANELS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, 28);
})();
const IS_GREY = new Set(GREY_SET);
// the four that become the curves: grey ones (all four ran out of room)
const FOUR = [GREY_SET[0], GREY_SET[1], GREY_SET[2], GREY_SET[3]];
const MINI = { x: 200, y: 44, k: 0.2 };
// a little S inside each panel: rising (still measuring) or flat at the top (out of room)
const PANEL_S = (x: number, y: number, flat: boolean): string => {
  const pts: string[] = [];
  for (let k = 0; k <= 12; k++) {
    const u = k / 12;
    const v = flat ? 1 / (1 + Math.exp(-10 * (u - 0.35))) : 0.62 / (1 + Math.exp(-7 * (u - 0.7)));
    pts.push(`${(x + 6 + u * (GRID.w - 12)).toFixed(1)},${(y + GRID.h - 6 - v * (GRID.h - 14)).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
};

// six top models near the ceiling, within about a point of each other (an example)
const SIX = [90.0, 90.6, 90.3, 90.9, 90.2, 90.7].map((s, i) => ({ yr: 2024.95 + i * 0.16, s }));
const BAND = { lo: 88.8, hi: 92.1 };
const ZOOM: CameraState = { x: 1036, y: 180, k: 4 };

// The readout on the right: one benchmark's name and number while it is being told.
const RO = { x: 975, name: 300, sub: 338, num: 468, big: 104 };

// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (k: string, v = 0): ChannelRef<number> => tl.channel(k, v);
  const life = ch('life');
  const view = tl.channel<CameraState>('view', CAMERA_HOME, cameraInterp);
  const axes = ch('axes');
  const ceil = ch('ceil');
  const defn = ch('defn');
  const gridIn = ch('gridIn');
  const grey = ch('grey');
  const shrink = ch('shrink');
  const fly = ch('fly');
  const miniOut = ch('miniOut');
  const years = ch('years');
  const approx = ch('approx');
  const head = SERIES.map((s, i) => ch(`head${i}`, s.launch));
  // readouts
  const roName = SERIES.map((_, i) => ch(`roName${i}`));
  const roSub = SERIES.map((_, i) => ch(`roSub${i}`));
  const glue70 = ch('glue70');
  const glueCount = ch('glueCount');
  const glueMig = ch('glueMig');
  const glue70Out = ch('glue70Out');
  const bert = ch('bert');
  const humanG = ch('humanG');
  const humanGOut = ch('humanGOut');
  const crossG = ch('crossG');
  const sgYear = ch('sgYear');
  const sgPass = ch('sgPass');
  const humanS = ch('humanS');
  const brackets = ch('brackets');
  const bracketGlow = ch('bracketGlow');
  const l2Out = ch('l2Out');
  const chips = ch('chips');
  const chipsOut = ch('chipsOut');
  const m44 = ch('m44');
  const m44Mig = ch('m44Mig');
  const m86 = ch('m86');
  const m86Mig = ch('m86Mig');
  const m90 = ch('m90');
  const m90Mig = ch('m90Mig');
  const mOut = ch('mOut');
  const g92 = ch('g92');
  const g92Mig = ch('g92Mig');
  const oneShape = ch('oneShape');
  const steep = ch('steep');
  const six = ch('six');
  const band = ch('band');
  const gapLbl = ch('gapLbl');
  const zoomOut = ch('zoomOut');
  const numsOut = ch('numsOut');
  const l3Out = ch('l3Out');
  const ceilLbl = ch('ceilLbl', 1);
  const fact = ch('fact');
  const strike = ch('strike');
  const instr = ch('instr');
  const wear = ch('wear');
  const right6Out = ch('right6Out');
  const howLong = ch('howLong');
  const lifespan = ch('lifespan');
  const prevBook = ch('prevBook');
  const thisBook = ch('thisBook');
  const slots = ch('slots');

  const E = ease.enter;
  const M = ease.move;
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // L0 — many run out of room; a study of sixty; here are four
  tl.tween(axes, 1, { at: 0, dur: 0.5, ease: E });
  tl.tween(defn, 1, { at: 0.1, dur: 0.5, ease: E });
  tl.tween(ceil, 1, { at: voice.on(0, 'run') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(defn, 0, { at: voice.on(0, 'In') + 0.2, dur: 0.5, ease: E });
  tl.tween(gridIn, 1, { at: voice.on(0, 'sixty') - 0.12, dur: 0.7, ease: E });
  tl.tween(grey, 1, { at: voice.on(0, 'nearly'), dur: 0.7, ease: M });
  tl.tween(shrink, 1, { at: voice.on(0, 'Here'), dur: 1.1, ease: M });
  tl.tween(fly, 1, { at: voice.on(0, 'Here'), dur: 1.2, ease: M });
  tl.tween(years, 1, { at: voice.on(0, 'year') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(approx, 1, { at: voice.on(0, 'redrawn'), dur: 0.5, ease: E });

  // L1 — GLUE
  tl.tween(roName[0], 1, { at: voice.on(1, 'glue'), dur: 0.5, ease: E });
  tl.tween(roSub[0], 1, { at: voice.on(1, 'general'), dur: 0.5, ease: E });
  tl.tween(roSub[0], 0, { at: voice.on(1, 'seventy') - 0.4, dur: 0.4, ease: E });
  tl.tween(glue70, 1, { at: voice.on(1, 'seventy') - 0.1, dur: 0.5, ease: E });
  tl.tween(head[0], 2018.8, { at: voice.on(1, 'Bert'), dur: 0.8, ease: M });
  tl.tween(bert, 1, { at: voice.on(1, 'Bert'), dur: 0.5, ease: ease.pop });
  tl.tween(head[0], 2020.8, { at: voice.on(1, 'within'), dur: 2.4, ease: M });
  tl.tween(glueCount, 1, { at: voice.on(1, 'within'), dur: 2.4, ease: M });
  tl.tween(humanG, 1, { at: voice.on(1, 'above') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(crossG, 1, { at: voice.on(1, 'human'), dur: 0.5, ease: ease.pop });
  tl.tween(head[0], GLUE.end, { at: voice.on(1, 'Then'), dur: 1.3, ease: ease.linear });
  tl.tween(bert, 0, { at: voice.end(1) + 0.1, dur: 0.4, ease: E });
  tl.tween(roName[0], 0, { at: voice.end(1) + 0.1, dur: 0.6, ease: E });
  tl.tween(glueMig, 1, { at: voice.end(1) + 0.1, dur: 0.9, ease: M });
  tl.tween(miniOut, 1, { at: voice.end(1) + 0.1, dur: 0.6, ease: E });

  // L2 — SuperGLUE
  tl.tween(roName[1], 1, { at: voice.on(2, 'SuperGLUE'), dur: 0.5, ease: E });
  tl.tween(roSub[1], 1, { at: voice.on(2, 'deliberately'), dur: 0.5, ease: E });
  tl.tween(brackets, 1, { at: voice.on(2, 'lasted'), dur: 0.8, ease: ease.draw });
  tl.tween(roSub[1], 0, { at: voice.on(2, 'past') - 0.3, dur: 0.4, ease: E });
  tl.tween(sgYear, 1, { at: voice.on(2, 'twenty') - 0.1, dur: 0.5, ease: E });
  tl.tween(head[1], 2020.3, { at: voice.on(2, 'launched'), dur: 2.4, ease: M });
  tl.tween(humanS, 1, { at: voice.on(2, 'past'), dur: 0.8, ease: ease.draw });
  tl.tween(humanGOut, 1, { at: voice.on(2, 'past'), dur: 0.6, ease: E });
  tl.tween(head[1], CROSS_SUPER + 0.05, { at: voice.on(2, 'by') - 0.2, dur: 1.4, ease: M });
  tl.tween(sgPass, 1, { at: voice.on(2, 'early') - 0.1, dur: 0.5, ease: E });
  tl.tween(head[1], SUPER.end, { at: voice.on(2, 'harder#2'), dur: 1.4, ease: ease.linear });
  tl.tween(bracketGlow, 1, { at: voice.on(2, 'bought'), dur: 1.6, ease: ease.linear });
  tl.tween(l2Out, 1, { at: voice.end(2) + 0.1, dur: 0.6, ease: E });
  tl.tween(roName[1], 0, { at: voice.end(2) + 0.1, dur: 0.6, ease: E });
  tl.tween(glue70Out, 1, { at: voice.end(2) + 0.1, dur: 0.6, ease: E });

  // L3 — MMLU
  tl.tween(l3Out, 1, { at: voice.at(3), dur: 0.5, ease: E });
  tl.tween(ceilLbl, 0, { at: voice.end(1), dur: 0.5, ease: E });
  tl.tween(ceilLbl, 1, { at: voice.on(5, 'Where') + 0.6, dur: 0.6, ease: E });
  tl.tween(ceilLbl, 0, { at: voice.at(6) + 0.1, dur: 0.5, ease: E });
  tl.tween(roName[2], 1, { at: voice.at(3), dur: 0.5, ease: E });
  tl.tween(chips, 1, { at: voice.on(3, 'fifty'), dur: 1.4, ease: ease.linear });
  tl.tween(chipsOut, 1, { at: voice.on(3, 'forty') - 0.3, dur: 0.5, ease: E });
  tl.tween(m44, 1, { at: voice.on(3, 'forty') - 0.1, dur: 0.5, ease: E });
  tl.tween(head[2], 2022.9, { at: voice.on(3, 'real'), dur: 2.3, ease: M });
  tl.tween(m44Mig, 1, { at: voice.on(3, 'GPT-4'), dur: 0.9, ease: M });
  tl.tween(head[2], 2023.2, { at: voice.on(3, 'GPT-4'), dur: 1.5, ease: M });
  tl.tween(m86, 1, { at: voice.on(3, 'eighty') - 0.1, dur: 0.5, ease: E });
  tl.tween(head[2], 2024.5, { at: voice.on(3, 'later'), dur: 1.6, ease: M });
  tl.tween(m86Mig, 1, { at: voice.on(3, 'parked') - 0.2, dur: 0.9, ease: M });
  tl.tween(m90, 1, { at: voice.on(3, 'ninety'), dur: 0.5, ease: E });
  tl.tween(head[2], MMLU.end, { at: voice.on(3, 'parked'), dur: 1.3, ease: ease.linear });
  tl.tween(roName[2], 0, { at: voice.end(3) + 0.1, dur: 0.6, ease: E });
  tl.tween(m90Mig, 1, { at: voice.end(3) + 0.1, dur: 0.9, ease: M });

  // L4 — GSM8K, faster; four instruments, one shape
  tl.tween(roName[3], 1, { at: voice.at(4), dur: 0.5, ease: E });
  tl.tween(roSub[3], 1, { at: voice.on(4, 'Grade'), dur: 0.5, ease: E });
  tl.tween(head[3], 2022.5, { at: voice.on(4, 'low'), dur: 1.6, ease: M });
  tl.tween(head[3], 2023.2, { at: voice.on(4, 'ninety') - 0.5, dur: 0.9, ease: M });
  tl.tween(g92, 1, { at: voice.on(4, 'ninety') - 0.1, dur: 0.5, ease: E });
  tl.tween(head[3], GSM.end, { at: voice.on(4, 'then'), dur: 1.0, ease: ease.linear });
  tl.tween(roSub[3], 0, { at: voice.on(4, 'ninety') - 0.5, dur: 0.4, ease: E });
  tl.tween(g92Mig, 1, { at: voice.on(4, 'Four') - 0.3, dur: 0.9, ease: M });
  tl.tween(oneShape, 1, { at: voice.on(4, 'Four'), dur: 0.6, ease: E });
  tl.tween(roName[3], 0, { at: voice.end(4) + 0.1, dur: 0.6, ease: E });
  tl.tween(mOut, 1, { at: voice.end(4) + 0.1, dur: 0.6, ease: E });

  // L5 — only the steep part measures; near the ceiling the gap is smaller than the noise
  tl.tween(oneShape, 0, { at: voice.at(5) + 0.3, dur: 0.6, ease: E });
  tl.tween(steep, 1, { at: voice.on(5, 'steep') - 0.1, dur: 0.9, ease: M });
  tl.tween(view, ZOOM, { at: voice.on(5, 'Where'), dur: 1.4, ease: M });
  tl.tween(six, 1, { at: voice.on(5, 'all'), dur: 1.0, ease: ease.linear });
  tl.tween(band, 1, { at: voice.on(5, 'leftover'), dur: 0.8, ease: E });
  tl.tween(gapLbl, 1, { at: voice.on(5, 'smaller') - 0.1, dur: 0.5, ease: E });

  // L6 — not a fact: an instrument, and it wears out
  tl.tween(zoomOut, 1, { at: voice.at(6) + 0.1, dur: 0.5, ease: E });
  tl.tween(numsOut, 1, { at: voice.at(6) + 0.1, dur: 0.5, ease: E });
  tl.tween(view, CAMERA_HOME, { at: voice.at(6), dur: 1.4, ease: M });
  tl.tween(fact, 1, { at: voice.on(6, 'not') - 0.1, dur: 0.5, ease: E });
  tl.tween(strike, 1, { at: voice.on(6, 'fact'), dur: 0.5, ease: ease.draw });
  tl.tween(fact, 0, { at: voice.on(6, 'an') - 0.2, dur: 0.4, ease: E });
  tl.tween(instr, 1, { at: voice.on(6, 'an'), dur: 0.6, ease: ease.pop });
  tl.tween(wear, 1, { at: voice.on(6, 'wear') - 0.1, dur: 0.7, ease: E });
  tl.tween(howLong, 1, { at: voice.on(6, 'how'), dur: 1.0, ease: ease.draw });
  tl.tween(right6Out, 1, { at: voice.end(6) + 0.3, dur: 0.6, ease: E });

  // L7 — this book is about that lifespan
  tl.tween(lifespan, 1, { at: voice.on(7, 'lifespan') - 0.1, dur: 0.6, ease: E });
  tl.tween(prevBook, 1, { at: voice.on(7, 'The'), dur: 0.6, ease: E });
  tl.tween(thisBook, 1, { at: voice.on(7, 'will'), dur: 0.7, ease: E });
  tl.tween(slots, 1, { at: voice.on(7, 'First'), dur: 1.0, ease: ease.linear });

  return {
    tl, life, view, axes, ceil, defn, gridIn, grey, shrink, fly, miniOut, years, approx, head,
    roName, roSub, glue70, glueCount, glueMig, glue70Out, bert, humanG, humanGOut, crossG, sgYear, sgPass, humanS,
    brackets, bracketGlow, l2Out, chips, chipsOut, m44, m44Mig, m86, m86Mig, m90, m90Mig, mOut, g92, g92Mig,
    oneShape, steep, six, band, gapLbl, zoomOut, numsOut, l3Out, ceilLbl, fact, strike, instr, wear, right6Out, howLong, lifespan,
    prevBook, thisBook, slots,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
type Pt = { x: number; y: number };

/** A number that starts big in the readout and flies to its place on the chart, shrinking. */
function Flying({
  from,
  to,
  m,
  sizeFrom,
  sizeTo,
  children,
  color = INK,
  opacity,
  anchorTo = 'middle',
}: {
  from: Pt;
  to: Pt;
  m: number;
  sizeFrom: number;
  sizeTo: number;
  children: string;
  color?: string;
  opacity: number;
  anchorTo?: 'start' | 'middle' | 'end';
}) {
  const u = smooth(m);
  return (
    <Txt x={lerp(from.x, to.x, u)} y={lerp(from.y, to.y, u)} size={lerp(sizeFrom, sizeTo, u)} color={color} weight={700} anchor={u > 0.5 ? anchorTo : 'middle'} opacity={opacity}>
      {children}
    </Txt>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const sc = scene;
  const life = g(sc.life);
  const v = g(sc.view);
  const vx = (bx: number): number => 640 + (bx - v.x) * v.k;
  const vy = (by: number): number => 360 + (by - v.y) * v.k;
  const zoomed = span(v.k, 1, 1.5);
  const steep = g(sc.steep);
  const wear = g(sc.wear);
  const fly = g(sc.fly);
  /** stage opacity factor for a label at (x, y): gone once it is near or past an edge */
  const onStage = (x: number, y: number): number => clamp(Math.min(x - 50, 1230 - x, y - 50, 600 - y) / 40);

  const pX = (_i: number, yr: number): number => vx(X(yr));
  const pY = (sv: number): number => vy(Y(sv));
  const pathOf = (i: number, y0: number, y1: number): string => {
    if (y1 <= y0) return '';
    const S = SERIES[i];
    const pts: string[] = [];
    const n = Math.max(2, Math.ceil((y1 - y0) / 0.02));
    for (let k = 0; k <= n; k++) {
      const yr = y0 + ((y1 - y0) * k) / n;
      pts.push(`${pX(i, yr).toFixed(1)},${pY(S.f(yr)).toFixed(1)}`);
    }
    return `M${pts.join(' L')}`;
  };

  const out: JSX.Element[] = [];

  // --- axes, ceiling -------------------------------------------------------------------------------------------
  const axes = g(sc.axes) * (1 - zoomed);
  if (axes > 0.01) {
    out.push(
      <g key="axes" opacity={axes}>
        {[40, 60, 80].map((t) => (
          <line key={t} x1={X(2018)} x2={X(2026)} y1={Y(t)} y2={Y(t)} stroke={GREY_DIM} strokeOpacity={0.35} strokeDasharray="2 8" />
        ))}
        <line x1={X(2018)} x2={X(2018)} y1={Y(30)} y2={Y(100)} stroke={DIM} strokeWidth={2} />
        <line x1={X(2018)} x2={X(2026)} y1={Y(30)} y2={Y(30)} stroke={DIM} strokeWidth={2} />
        {[40, 100].map((t) => (
          <Txt key={t} x={X(2018) - 12} y={Y(t) + 8} size={22} color={DIM} anchor="end" weight={500}>
            {`${t}%`}
          </Txt>
        ))}
        {Array.from({ length: 5 }, (_, k) => {
          const o = clamp(g(sc.years) * 5 - k);
          return (
            <Txt key={k} x={X(2018 + 2 * k)} y={Y(30) + 34} size={22} color={DIM} weight={500} opacity={o}>
              {`${2018 + 2 * k}`}
            </Txt>
          );
        })}
      </g>,
    );
  }
  const ceil = g(sc.ceil);
  if (ceil > 0.01) {
    const x0 = vx(X(2018));
    const x1 = vx(X(2026));
    const yC = vy(Y(100));
    out.push(
      <g key="ceil">
        <line x1={x0} x2={lerp(x0, x1, ceil)} y1={yC} y2={yC} stroke={INK} strokeOpacity={0.75} strokeWidth={2.5} />
        <Txt x={Math.min(x1 + 10, 1150)} y={yC + 8} size={24} color={INK} anchor="start" weight={600} opacity={span(ceil, 0.7, 1) * g(sc.ceilLbl) * onStage(Math.min(x1 + 50, 1150), yC + 40)}>
          <tspan x={Math.min(x1 + 10, 1150)}>perfect</tspan>
          <tspan x={Math.min(x1 + 10, 1150)} dy={28}>
            score
          </tspan>
        </Txt>
      </g>,
    );
  }
  out.push(
    <Txt key="defn" x={640} y={340} size={36} color={INK} opacity={g(sc.defn)} weight={600}>
      benchmark = a fixed test with a score
    </Txt>,
  );
  out.push(<Tag key="approx" x={1110} y={84} anchor="end" opacity={g(sc.approx)}>approximate replot</Tag>);

  // --- the study of sixty ------------------------------------------------------------------------------------
  const gridIn = g(sc.gridIn);
  const greyU = g(sc.grey);
  const shrink = smooth(g(sc.shrink));
  const miniOut = g(sc.miniOut);
  if (gridIn > 0.01 && miniOut < 0.99) {
    const k = lerp(1, MINI.k, shrink);
    const ox = lerp(GRID.cx - GW / 2, MINI.x, shrink);
    const oy = lerp(GRID.cy - GH / 2, MINI.y, shrink);
    const panels: JSX.Element[] = [];
    PANELS.forEach((p, i) => {
      if (FOUR.includes(i) && fly > 0) return;
      const appear = stag(gridIn, i, 60, 12);
      if (appear <= 0) return;
      const isG = IS_GREY.has(i);
      const col = isG ? mixHex(GREEN_LIT, GREY, greyU) : GREEN_LIT;
      const lx = p.x - (GRID.cx - GW / 2);
      const ly = p.y - (GRID.cy - GH / 2);
      panels.push(
        <g key={i} transform={`translate(${ox + lx * k},${oy + ly * k}) scale(${k})`} opacity={appear}>
          <rect x={0} y={0} width={GRID.w} height={GRID.h} rx={7} fill={col} fillOpacity={0.1} stroke={col} strokeWidth={2} />
          <path d={PANEL_S(0, 0, isG && greyU > 0.5)} fill="none" stroke={col} strokeWidth={2.4} />
        </g>,
      );
    });
    out.push(
      <g key="grid" opacity={1 - miniOut}>
        {panels}
      </g>,
    );
    const bigLbl = 1 - span(shrink, 0, 0.4);
    out.push(
      <Txt key="g60" x={640} y={172} size={34} color={INK} opacity={gridIn * bigLbl}>
        60 benchmarks studied
      </Txt>,
      <Txt key="ghalf" x={640} y={528} size={30} color={GREY} opacity={greyU * bigLbl}>
        nearly half ran out of room
      </Txt>,
      <Txt key="gmini" x={MINI.x + GW * MINI.k + 14} y={MINI.y + 34} size={22} color={DIM} anchor="start" weight={600} opacity={span(shrink, 0.7, 1) * (1 - miniOut)}>
        of 60 studied, nearly half out of room
      </Txt>,
    );
  }
  // the four panels fly into the launch dots of the four curves
  if (fly > 0.01 && fly < 0.99) {
    FOUR.forEach((pi, i) => {
      const S = SERIES[i];
      const p = PANELS[pi];
      const u = smooth(stag(fly, i, 4, 1.2));
      const tx = pX(i, S.launch);
      const ty = pY(S.f(S.launch));
      const x = lerp(p.x + GRID.w / 2, tx, u);
      const y = lerp(p.y + GRID.h / 2, ty, u);
      const w = lerp(GRID.w, 16, u);
      const h = lerp(GRID.h, 16, u);
      const col = mixHex(GREY, S.col, u);
      out.push(<rect key={`fly${i}`} x={x - w / 2} y={y - h / 2} width={w} height={h} rx={lerp(7, 8, u)} fill={col} fillOpacity={lerp(0.1, 1, u)} stroke={col} strokeWidth={2} />);
    });
  }

  // --- the human baselines and lifespan brackets (L1–L2) --------------------------------------------------------
  const l2Out = g(sc.l2Out);
  const humanG = g(sc.humanG) * (1 - g(sc.humanGOut));
  if (humanG > 0.01) {
    const x0 = X(2018.2);
    const x1 = X(GLUE.end);
    out.push(
      <g key="hG" opacity={clamp(humanG * 3)}>
        <line x1={x0} x2={lerp(x0, x1, g(sc.humanG))} y1={Y(HUMAN_GLUE)} y2={Y(HUMAN_GLUE)} stroke={INK} strokeWidth={2} strokeDasharray="8 7" strokeOpacity={0.8} />
        <Txt x={x1 + 10} y={Y(HUMAN_GLUE) + 8} size={24} color={INK} anchor="start" weight={500} opacity={span(g(sc.humanG), 0.6, 1)}>
          human baseline
        </Txt>
      </g>,
    );
  }
  const humanS = g(sc.humanS) * (1 - l2Out);
  if (humanS > 0.01) {
    const x0 = X(2019.3);
    const x1 = X(SUPER.end);
    out.push(
      <g key="hS" opacity={clamp(humanS * 3)}>
        <line x1={x0} x2={lerp(x0, x1, g(sc.humanS))} y1={Y(HUMAN_SUPER)} y2={Y(HUMAN_SUPER)} stroke={INK} strokeWidth={2} strokeDasharray="8 7" strokeOpacity={0.8} />
        <Txt x={x1 + 10} y={Y(HUMAN_SUPER) + 8} size={24} color={INK} anchor="start" weight={500} opacity={span(g(sc.humanS), 0.6, 1)}>
          human baseline
        </Txt>
      </g>,
    );
  }
  const brackets = g(sc.brackets) * (1 - l2Out);
  if (brackets > 0.01) {
    const glow = bump(g(sc.bracketGlow) * 2) * 0.6 + bump(g(sc.bracketGlow)) * 0.4;
    const yG = 376;
    const yS = 423;
    const gx1 = lerp(X(GLUE.launch), X(CROSS_GLUE), g(sc.brackets));
    const sHead = Math.min(g(sc.head[1]), CROSS_SUPER);
    const sx1 = X(sHead);
    out.push(
      <g key="br" opacity={clamp(brackets * 3)}>
        <line x1={X(CROSS_GLUE)} x2={X(CROSS_GLUE)} y1={Y(HUMAN_GLUE)} y2={yG} stroke={GLUE.col} strokeWidth={1.5} strokeDasharray="3 6" opacity={span(g(sc.brackets), 0.8, 1)} />
        <Bracket x1={X(GLUE.launch)} y1={yG} x2={gx1} y2={yG} color={GLUE.col} width={4} side={1} foot={12} />
        <Txt x={(X(GLUE.launch) + X(CROSS_GLUE)) / 2} y={yG + 28} size={22} color={GLUE.col} weight={700} opacity={span(g(sc.brackets), 0.8, 1)}>
          about 1 year
        </Txt>
        {sHead > SUPER.launch + 0.02 && (
          <g>
            <line x1={sx1} x2={sx1} y1={pY(SUPER.f(sHead))} y2={yS} stroke={SUPER.col} strokeWidth={1.5} strokeDasharray="3 6" />
            <Bracket x1={X(SUPER.launch)} y1={yS} x2={sx1} y2={yS} color={SUPER.col} width={4 + glow * 3} side={1} foot={12} />
            <Txt x={X(CROSS_SUPER) + 14} y={yS + 4} size={22} color={SUPER.col} anchor="start" weight={700} opacity={span(g(sc.brackets), 0.8, 1)}>
              about 1½ years
            </Txt>
          </g>
        )}
      </g>,
    );
  }

  // --- the curves ------------------------------------------------------------------------------------------------
  const oneShape = g(sc.oneShape);
  SERIES.forEach((S, i) => {
    // the launch dots are drawn by the flying panels until they land
    if (fly < 0.99) return;
    const h = g(sc.head[i]);
    const steepEnd = Math.min(h, S.flatFrom);
    const steepCol = mixHex(S.col, GREEN_LIT, steep);
    const w = 4.5 + oneShape * 1.5;
    const glowW = 14 + steep * 6;
    if (h > S.launch + 0.001) {
      const dS = pathOf(i, S.launch, steepEnd);
      out.push(
        <g key={`c${i}`}>
          {oneShape > 0.01 && (
            <path d={pathOf(i, S.launch, h)} fill="none" stroke="#ffffff" strokeOpacity={0.22 * oneShape} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
          )}
          <path d={dS} fill="none" stroke={steepCol} strokeOpacity={0.14 + 0.18 * steep} strokeWidth={glowW} strokeLinecap="round" strokeLinejoin="round" />
          <path d={dS} fill="none" stroke={steepCol} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
          {h > S.flatFrom && (
            <path d={pathOf(i, S.flatFrom, h)} fill="none" stroke={mixHex(GREY, '#d1d5db', wear * 0.5)} strokeWidth={w + wear * 1.5} strokeLinecap="round" strokeOpacity={0.95} />
          )}
        </g>,
      );
      // a light that keeps running along the drawn curve
      const t = (life * 24 + i * 0.27) % 1;
      const yr = S.launch + t * (h - S.launch);
      out.push(<circle key={`cm${i}`} cx={pX(i, yr)} cy={pY(S.f(yr))} r={4} fill="#ffffff" opacity={0.75 * bump(t)} />);
      // the head while it is still being drawn
      if (h < S.end - 0.01) {
        out.push(<Glow key={`hd${i}`} id={ID} x={pX(i, h)} y={pY(S.f(h))} r={22 + 4 * Math.sin(life * 300)} opacity={0.8} />);
      }
    }
    // launch dot and name
    const lx = pX(i, S.launch);
    const ly = pY(S.f(S.launch));
    out.push(<rect key={`ld${i}`} x={lx - 8} y={ly - 8} width={16} height={16} rx={8} fill={S.col} stroke="#0b1020" strokeWidth={1.5} />);
    const nx = lx + S.nameDx;
    const ny = ly + S.nameDy;
    const hl = g(sc.roName[i]);
    out.push(
      <Txt key={`nm${i}`} x={nx} y={ny + hl * 4} size={28 + hl * 8} color={S.col} anchor={S.nameAnchor} weight={700 + Math.round(hl) * 100} opacity={(1 - zoomed) * onStage(nx, ny)}>
        {S.name}
      </Txt>,
    );
  });

  // --- markers and readouts ---------------------------------------------------------------------------------------
  const RN = (i: number) => g(sc.roName[i]);
  void RN;
  out.push(
    <Txt key="sub0" x={RO.x} y={RO.sub} size={28} color={GLUE.col} weight={600} opacity={g(sc.roSub[0])}>
      general language understanding
    </Txt>,
    <Txt key="sub1" x={RO.x} y={RO.sub} size={28} color={SUPER.col} weight={600} opacity={g(sc.roSub[1]) * (1 - l2Out)}>
      deliberately harder
    </Txt>,
    <Txt key="sub3" x={RO.x} y={RO.sub} size={28} color={GSM.col} weight={600} opacity={g(sc.roSub[3])}>
      grade school math
    </Txt>,
  );
  // GLUE: 70, counting up to 91, then 91 flies to its plateau and 70 sits by the launch dot
  {
    const c = g(sc.glueCount);
    const mig = g(sc.glueMig);
    const val = Math.round(lerp(70, 91, c));
    const o70 = g(sc.glue70);
    if (o70 > 0.01) {
      if (mig < 0.01) {
        out.push(
          <Txt key="g70big" x={RO.x} y={RO.num} size={RO.big} color={INK} weight={800} opacity={o70}>
            {`${val}%`}
          </Txt>,
        );
      } else {
        const to = { x: vx(X(2021.3)), y: vy(Y(91.1) - 16) };
        out.push(
          <Flying key="g91" from={{ x: RO.x, y: RO.num }} to={to} m={mig} sizeFrom={RO.big} sizeTo={28} opacity={onStage(to.x, to.y) * (1 - zoomed) * (1 - g(sc.l3Out))}>
            91%
          </Flying>,
        );
      }
      {
        const o = span(c, 0, 0.15) * (1 - g(sc.glue70Out));
        const lx = vx(X(GLUE.launch));
        const ly = vy(Y(70)) + 32;
        out.push(
          <Txt key="g70s" x={lx} y={ly} size={24} color={INK} anchor="middle" weight={600} opacity={o * (1 - zoomed)}>
            70%
          </Txt>,
        );
      }
    }
  }
  out.push(
    <g key="bert" opacity={g(sc.bert)}>
      <circle cx={X(2018.8)} cy={Y(80)} r={11} fill="none" stroke={INK} strokeWidth={3} />
      <Txt x={X(2018.8) + 18} y={Y(80) + 26} size={26} color={INK} anchor="start" weight={700}>
        BERT
      </Txt>
    </g>,
  );
  {
    const o = g(sc.crossG) * (1 - l2Out);
    if (o > 0.01) out.push(<circle key="xg" cx={X(CROSS_GLUE)} cy={Y(HUMAN_GLUE)} r={10 * clamp(o * 1.4)} fill="none" stroke={GLUE.col} strokeWidth={3.5} opacity={o} />);
    const os = g(sc.sgPass) * (1 - l2Out);
    if (os > 0.01) out.push(<circle key="xs" cx={X(CROSS_SUPER)} cy={Y(HUMAN_SUPER)} r={10 * clamp(os * 1.4)} fill="none" stroke={SUPER.col} strokeWidth={3.5} opacity={os} />);
  }
  // SuperGLUE readout
  out.push(
    <Txt key="sgy" x={RO.x} y={RO.num - 34} size={44} color={INK} weight={700} opacity={g(sc.sgYear) * (1 - l2Out)}>
      launched 2019
    </Txt>,
    <Txt key="sgp" x={RO.x} y={RO.num + 22} size={28} color={INK} weight={600} opacity={g(sc.sgPass) * (1 - l2Out)}>
      passed humans, early 2021
    </Txt>,
  );
  // MMLU: 57 subjects as chips, 44, GPT-4 86, about 90
  {
    const c = g(sc.chips) * (1 - g(sc.chipsOut));
    if (c > 0.01) {
      const chips: JSX.Element[] = [];
      for (let k = 0; k < 57; k++) {
        const u = stag(g(sc.chips), k, 57, 10);
        if (u <= 0) continue;
        const col = k % 19;
        const row = Math.floor(k / 19);
        const x = RO.x - 142 + col * 15;
        const y = 372 + row * 17 - (1 - smooth(u)) * 40;
        chips.push(<rect key={k} x={x} y={y} width={12} height={13} rx={3} fill={MMLU.col} opacity={smooth(u) * 0.9} />);
      }
      out.push(
        <g key="chips" opacity={1 - g(sc.chipsOut)}>
          <Txt x={RO.x} y={RO.sub} size={28} color={INK} weight={600}>
            57 subjects
          </Txt>
          {chips}
        </g>,
      );
    }
    const mOut = g(sc.mOut);
    const o44 = g(sc.m44);
    if (o44 > 0.01) {
      const to = { x: vx(X(MMLU.launch)) - 16, y: vy(Y(43.9)) + 8 };
      out.push(
        <Flying key="m44" from={{ x: RO.x, y: RO.num }} to={to} m={g(sc.m44Mig)} sizeFrom={RO.big} sizeTo={24} anchorTo="end" opacity={o44 * (1 - mOut)}>
          44%
        </Flying>,
      );
    }
    const o86 = g(sc.m86);
    if (o86 > 0.01) {
      const mx = pX(2, 2023.2);
      const my = pY(86.4);
      const to = { x: mx + 18, y: my + 30 };
      const mig = g(sc.m86Mig);
      out.push(
        <g key="m86" opacity={o86 * (1 - mOut)}>
          <circle cx={mx} cy={my} r={11} fill="none" stroke={INK} strokeWidth={3} />
          <Txt x={RO.x} y={RO.num - 112} size={34} color={INK} weight={700} opacity={1 - span(mig, 0, 0.3)}>
            GPT-4
          </Txt>
          <Flying from={{ x: RO.x, y: RO.num }} to={to} m={mig} sizeFrom={RO.big} sizeTo={24} anchorTo="start" opacity={1}>
            {mig > 0.5 ? 'GPT-4 86%' : '86%'}
          </Flying>
        </g>,
      );
    }
    const o90 = g(sc.m90);
    if (o90 > 0.01) {
      const to = { x: vx(X(2025.3)), y: vy(Y(90.3)) + 36 };
      out.push(
        <Flying key="m90" from={{ x: RO.x, y: RO.num }} to={to} m={g(sc.m90Mig)} sizeFrom={RO.big * 0.8} sizeTo={24} anchorTo="middle" opacity={o90 * (1 - zoomed) * (1 - g(sc.numsOut))}>
          about 90%
        </Flying>,
      );
    }
    const o92 = g(sc.g92);
    if (o92 > 0.01) {
      const mx = pX(3, 2023.2);
      const my = pY(92);
      const mig = g(sc.g92Mig);
      const to = { x: mx + 18, y: my - 20 };
      out.push(
        <g key="g92" opacity={o92}>
          <circle cx={mx} cy={my} r={11} fill="none" stroke={INK} strokeWidth={3} opacity={(1 - zoomed) * (1 - g(sc.numsOut))} />
          <Txt x={RO.x} y={RO.num - 112} size={34} color={INK} weight={700} opacity={1 - span(mig, 0, 0.3)}>
            GPT-4
          </Txt>
          <Flying from={{ x: RO.x, y: RO.num }} to={to} m={mig} sizeFrom={RO.big} sizeTo={24} anchorTo="start" opacity={(1 - zoomed) * (1 - g(sc.numsOut))}>
            {mig > 0.5 ? 'GPT-4 92%' : '92%'}
          </Flying>
        </g>,
      );
    }
  }
  out.push(
    <Txt key="oneshape" x={RO.x} y={RO.num - 40} size={42} color={INK} weight={700} opacity={g(sc.oneShape)}>
      four curves, one shape
    </Txt>,
  );

  // --- L5: near the ceiling, the gap is smaller than the noise -------------------------------------------------
  {
    const zo = 1 - g(sc.zoomOut);
    const six = g(sc.six) * zo;
    const band = g(sc.band) * zo;
    if (band > 0.01) {
      const xs = SIX.map((d) => vx(X(d.yr)));
      out.push(
        <NoiseBand key="band" id={ID} x={(xs[0] + xs[5]) / 2} y1={vy(Y(BAND.hi))} y2={vy(Y(BAND.lo))} w={(xs[5] - xs[0]) * band + 90} opacity={band} />,
        <Txt key="noise" x={(xs[0] + xs[5]) / 2} y={vy(Y(BAND.hi)) - 12} size={28} color={GREY} anchor="middle" weight={600} opacity={band}>
          noise
        </Txt>,
      );
    }
    if (six > 0.01) {
      SIX.forEach((d, k) => {
        const u = stag(six, k, 6, 2);
        if (u <= 0) return;
        out.push(<circle key={`six${k}`} cx={vx(X(d.yr))} cy={vy(Y(d.s))} r={11 * smooth(u)} fill="#e2e8f0" stroke="#0b1020" strokeWidth={2} />);
      });
      out.push(
        <Txt key="flat" x={70} y={vy(Y(90.45)) - 90} size={30} color={INK} anchor="start" weight={700} opacity={six}>
          the curves flatten near 90%
        </Txt>,
        <Txt key="sixl" x={vx(X(2025.35))} y={vy(Y(90.45)) + 98} size={30} color={INK} opacity={six}>
          six top models
        </Txt>,
        <Tag key="sixt" x={vx(X(2025.35))} y={vy(Y(90.45)) + 140} anchor="middle" opacity={six}>
          an example
        </Tag>,
      );
    }
    const gl = g(sc.gapLbl) * zo;
    out.push(
      <Txt key="gapl" x={vx(X(2025.75)) + 70} y={vy(Y(90.45)) + 12} size={36} color={INK} anchor="start" weight={700} opacity={gl}>
        gap &lt; noise
      </Txt>,
    );
    if (steep > 0.01 && zoomed < 0.5) {
      out.push(
        <Txt key="steepl" x={RO.x} y={RO.num - 60} size={34} color={GREEN_LIT} weight={700} opacity={steep * (1 - zoomed * 2) * (1 - g(sc.zoomOut))}>
          steep part: tells models apart
        </Txt>,
      );
    }
  }

  // --- L6–L7: an instrument, its lifespan, the question ----------------------------------------------------------
  {
    const r6 = 1 - g(sc.right6Out);
    const f = g(sc.fact);
    if (f > 0.01) {
      const st = g(sc.strike);
      out.push(
        <g key="fact" opacity={f}>
          <Txt x={RO.x} y={RO.num - 60} size={54} color={INK} weight={700}>
            a fact
          </Txt>
          <line x1={RO.x - 90} x2={RO.x - 90 + 180 * st} y1={RO.num - 78} y2={RO.num - 78} stroke={RED} strokeWidth={7} strokeLinecap="round" />
        </g>,
      );
    }
    out.push(
      <Txt key="instr" x={RO.x} y={RO.num - 60} size={54} color={GREEN_LIT} weight={800} opacity={g(sc.instr) * r6}>
        an instrument
      </Txt>,
      <Txt key="wear" x={RO.x} y={RO.num} size={36} color={GREY} weight={700} opacity={g(sc.wear) * r6}>
        that wears out
      </Txt>,
    );
    const hl = g(sc.howLong);
    if (hl > 0.01) {
      const x0 = X(GLUE.launch);
      const x1 = X(GLUE.flatFrom);
      const yB = Y(96.5);
      const pulse = bump(span(g(sc.lifespan), 0, 1)) * 0.6;
      out.push(
        <g key="how">
          <Bracket x1={x0} y1={yB} x2={lerp(x0, x1, hl)} y2={yB} color={GREEN_LIT} width={5 + pulse * 4} side={-1} foot={14} />
          <Txt x={(x0 + x1) / 2} y={Y(100) - 14} size={30} color={GREEN_LIT} weight={700} opacity={span(hl, 0.6, 1) * (1 - g(sc.lifespan))}>
            how long?
          </Txt>
          <Txt x={(x0 + x1) / 2} y={Y(100) - 14} size={30} color={GREEN_LIT} weight={700} opacity={g(sc.lifespan)}>
            lifespan
          </Txt>
        </g>,
      );
    }
    const pb = g(sc.prevBook);
    const tb = g(sc.thisBook);
    out.push(
      <Txt key="pb" x={RO.x} y={290} size={26} color={DIM} weight={500} opacity={pb}>
        earlier book: is one result real?
      </Txt>,
      <Txt key="tb1" x={RO.x} y={360} size={46} color={GREEN_LIT} weight={800} opacity={tb}>
        still measuring
      </Txt>,
      <Txt key="tb2" x={RO.x} y={412} size={46} color={GREEN_LIT} weight={800} opacity={tb}>
        in two years?
      </Txt>,
    );
    const sl = g(sc.slots);
    if (sl > 0.01) {
      [0, 1, 2].forEach((k) => {
        const u = stag(sl, k, 3, 1.5);
        if (u <= 0) return;
        const cx = RO.x - 150 + k * 62;
        out.push(
          <g key={`slot${k}`} opacity={smooth(u)}>
            <rect x={cx - 24} y={446 + (1 - smooth(u)) * 16} width={48} height={48} rx={12} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="7 5" />
          </g>,
        );
      });
      out.push(
        <Txt key="slotl" x={RO.x + 50} y={479} size={26} color={INK} anchor="start" weight={600} opacity={span(sl, 0.5, 1)}>
          3 ways it stops
        </Txt>,
      );
    }
  }

  return (
    <g>
      <CastDefs id={ID} />
      {out}
    </g>
  );
}

export const vizScene = () => scene;
