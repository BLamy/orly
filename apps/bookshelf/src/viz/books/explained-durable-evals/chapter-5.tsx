// Durable Evals, chapter 5: designing for durability. One chart of the gap between two models half a point of ability
// apart, on the made-up 300-question benchmark of chapter two: frozen it collapses, refreshed it stays level. The chart
// keeps its place while a study and six rules stack beside it; then the arena warning; and the end is the benchmark
// panel holding against its own success, beside the one line that says what that takes.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  A_COL,
  B_COL,
  Bracket,
  Canary,
  CastDefs,
  DIM,
  GREEN,
  GREEN_LIT,
  GREY,
  GREY_DIM,
  Glow,
  INK,
  ITEMS,
  Magnifier,
  Padlock,
  RED,
  RED_LIT,
  Sieve,
  Tag,
  TaskCard,
  TickMark,
  Txt,
  YELLOW,
  benchScore,
  clamp,
  lerp,
  mixHex,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-durable-evals-5';
const VIOLET = '#a78bfa';

// ---------------------------------------------------------------------------
// Data: the chapter-two benchmark. Gap = score(a + 0.5) − score(a), in points. Frozen: 13.3, 11.7, 6.9, 2.7, 0.7 at
// a = −0.5 … 3.5. Refreshed (every item shifted to sit at model A's level): 13.2 at every ability, by construction.
// ---------------------------------------------------------------------------
const A_LO = -0.5;
const A_HI = 3.5;
const S_GRID: number[] = Array.from({ length: 121 }, (_, i) => benchScore(-6 + i * 0.1));
const S = (a: number): number => {
  const f = (a + 6) / 0.1;
  const i = Math.max(0, Math.min(119, Math.floor(f)));
  return lerp(S_GRID[i], S_GRID[i + 1], clamp(f - i, 0, 1));
};
const gapFrozen = (a: number): number => 100 * (S(a + 0.5) - S(a));
const FIVE = [-0.5, 0.5, 1.5, 2.5, 3.5].map((a) => ({ a, v: 100 * (benchScore(a + 0.5) - benchScore(a)) }));
const GAP_REFRESH = 100 * (benchScore(0.5) - benchScore(0)); // 13.16

// The noise floor example: 300 questions, a 50% score
const SE = Math.sqrt((0.5 * 0.5) / 300); // 0.0289

// The study's 60 benchmarks in their real split (section 4.1): 4 with a private test set, 56 public.
const PANELS = Array.from({ length: 60 }, (_, i) =>
  i < 4 ? { half: 0, col: i % 2, row: Math.floor(i / 2) } : { half: 1, col: (i - 4) % 10, row: Math.floor((i - 4) / 10) },
);

// 27 private variants: the winner is #19 in the grid
const WINNER = 19;

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const BIG = { x0: 200, x1: 820, y0: 440, y1: 170 };
const SMALL = { x0: 110, x1: 440, y0: 330, y1: 160 };
const GMAX = 15;
const MINI = { x0: 935, x1: 1215, y0: 320, y1: 160, aLo: -3, aHi: 5 };
const miniX = (a: number): number => MINI.x0 + ((a - MINI.aLo) / (MINI.aHi - MINI.aLo)) * (MINI.x1 - MINI.x0);
const miniY = (s: number): number => MINI.y0 - s * (MINI.y0 - MINI.y1);
const STRIP_Y = 352;
const STUDY = { x0: 560, x1: 716, y0: 196, cw: 51, rh: 42 };
const CARD = { x0: 540, x1: 1220, y0: 122, h: 50, gap: 60 };
const NOISE = { cx: 260, y: 430, ppt: 44 }; // pixels per point
const PANEL = { x0: 390, x1: 890, y0: 170, y1: 400 };
const PANEL_END = { x0: 150, x1: 560, y0: 170, y1: 420 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (k: string, v = 0): ChannelRef<number> => tl.channel(k, v);
  const E = ease.enter;
  const M = ease.move;
  const life = ch('life');
  const chart = ch('chart');
  const simTag = ch('simTag');
  const mini = ch('mini');
  const lock = ch('lock');
  const a = ch('a', -2);
  const ab = ch('ab');
  const half = ch('half');
  const drawF = ch('drawF');
  const frozenL = ch('frozenL');
  const refresh = ch('refresh');
  const drawR = ch('drawR');
  const constr = ch('constr');
  const v132 = ch('v132');
  const pen = ch('pen');
  const shrink = ch('shrink');
  const priv = ch('priv');
  const study = ch('study');
  const grey = ch('grey');
  const little = ch('little');
  const curate = ch('curate');
  const studyOut = ch('studyOut');
  const cards = [0, 1, 2, 3, 4, 5].map((k) => ch(`card${k}`));
  const crack = ch('crack');
  const noise = ch('noise');
  const gain = ch('gain');
  const floorL = ch('floorL');
  const toolsOut = ch('toolsOut');
  const arena = ch('arena');
  const rounds = ch('rounds');
  const newP = ch('newP');
  const audit = ch('audit');
  const approval = ch('approval');
  const arenaOut = ch('arenaOut');
  const variants = ch('variants');
  const publish = ch('publish');
  const n27 = ch('n27');
  const varOut = ch('varOut');
  const flatter = ch('flatter');
  const syco = ch('syco');
  const flatOut = ch('flatOut');
  const leakGame = ch('leakGame');
  const goodhart = ch('goodhart');
  const l6Out = ch('l6Out');
  const panel = ch('panel');
  const claim = ch('claim');
  const thesis = ch('thesis');
  const l8 = ch('l8');
  const wave = ch('wave');
  const survive = ch('survive');
  const arrows = ch('arrows');
  const trophy = ch('trophy');
  const price = ch('price');
  const settle = ch('settle');
  const line = ch('line');
  const barG = ch('barG');
  const barS = ch('barS');

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // L0 — the chart; the chapter-two benchmark; frozen; models improve; the gap collapses 13.3 → 0.7
  tl.tween(chart, 1, { at: 0.2, dur: 1.2, ease: ease.draw });
  tl.tween(mini, 1, { at: voice.on(0, 'made-up') - 0.1, dur: 0.8, ease: E });
  tl.tween(simTag, 1, { at: voice.on(0, 'benchmark') - 0.2, dur: 0.5, ease: E });
  tl.tween(lock, 1, { at: voice.on(0, 'freeze') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(ab, 1, { at: voice.on(0, 'models') - 0.2, dur: 0.5, ease: E });
  tl.tween(a, A_LO, { at: voice.on(0, 'improve') - 0.4, dur: voice.on(0, 'two#2') - voice.on(0, 'improve') + 0.4, ease: M });
  tl.tween(half, 1, { at: voice.on(0, 'half') - 0.1, dur: 0.5, ease: E });
  const fStart = voice.on(0, 'thirteen') - 0.1;
  const fDur = voice.on(0, 'one#2') - fStart;
  tl.tween(drawF, 1, { at: fStart, dur: fDur, ease: ease.linear });
  tl.tween(a, A_HI, { at: fStart, dur: fDur, ease: ease.linear });
  tl.tween(frozenL, 1, { at: voice.on(0, 'one#2'), dur: 0.5, ease: E });

  // L1 — refresh around each frontier: the gap stays near 13 (by construction), if fresh items keep coming
  tl.tween(lock, 0, { at: voice.on(1, 'refresh') - 0.1, dur: 0.5, ease: E });
  tl.tween(refresh, 1, { at: voice.on(1, 'refresh'), dur: 1.0, ease: M });
  tl.tween(a, A_LO, { at: voice.on(1, 'refresh'), dur: 1.0, ease: M });
  tl.tween(constr, 1, { at: voice.on(1, 'assumed') - 0.1, dur: 0.5, ease: E });
  const rStart = voice.on(1, 'frontier') - 0.1;
  const rDur = voice.on(1, 'thirteen') - rStart;
  tl.tween(drawR, 1, { at: rStart, dur: rDur, ease: ease.linear });
  tl.tween(a, A_HI, { at: rStart, dur: rDur, ease: ease.linear });
  tl.tween(v132, 1, { at: voice.on(1, 'thirteen') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(pen, 1, { at: voice.on(1, 'fresh') - 0.1, dur: 0.6, ease: E });

  // L2 — a private test set alone did little in 60 benchmarks; expert curation mattered more
  tl.tween(shrink, 1, { at: voice.at(2) - 0.2, dur: 1.0, ease: M });
  tl.tween(priv, 1, { at: voice.on(2, 'private'), dur: 0.6, ease: ease.pop });
  tl.tween(study, 1, { at: voice.on(2, 'sixty') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(grey, 1, { at: voice.on(2, 'benchmarks'), dur: 1.9, ease: ease.linear });
  tl.tween(little, 1, { at: voice.on(2, 'little') - 0.1, dur: 0.5, ease: E });
  tl.tween(curate, 1, { at: voice.on(2, 'Expert') - 0.1, dur: 0.6, ease: E });

  // L3–L4 — six rules stack up; the tests themselves need auditing; the noise floor example
  tl.tween(studyOut, 1, { at: voice.at(3) - 0.3, dur: 0.6, ease: E });
  const cardAt = [
    voice.on(3, 'private') - 0.2,
    voice.on(3, 'Refresh') - 0.1,
    voice.on(3, 'Score') - 0.1,
    voice.on(4, 'Source') - 0.1,
    voice.on(4, 'Plant') - 0.1,
    voice.on(4, 'report') - 0.1,
  ];
  cards.forEach((c, k) => tl.tween(c, 1, { at: cardAt[k], dur: 0.7, ease: M }));
  tl.tween(crack, 1, { at: voice.on(3, 'audit') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(noise, 1, { at: voice.on(4, 'variance') - 0.1, dur: 0.8, ease: M });
  tl.tween(gain, 1, { at: voice.on(4, 'point') - 0.1, dur: 0.8, ease: M });
  tl.tween(floorL, 1, { at: voice.on(4, 'noise') - 0.1, dur: 0.5, ease: E });

  // L5 — the arena: every prompt is new; the 2025 audit; the score is human approval
  tl.tween(toolsOut, 1, { at: voice.at(5) + 0.2, dur: 1.0, ease: M });
  tl.tween(arena, 1, { at: voice.on(5, 'design') - 0.2, dur: 0.9, ease: M });
  tl.tween(rounds, 1, { at: voice.on(5, 'Pairwise'), dur: voice.end(5) - voice.on(5, 'Pairwise') + 0.8, ease: ease.linear });
  tl.tween(newP, 1, { at: voice.on(5, 'every') - 0.1, dur: 0.5, ease: E });
  tl.tween(audit, 1, { at: voice.on(5, 'twenty') - 0.1, dur: 0.9, ease: M });
  tl.tween(approval, 1, { at: voice.on(5, 'human') - 0.2, dur: 0.6, ease: ease.pop });

  // L6 — 27 private variants, one published; flattering answers win votes; can't leak, can be gamed; every rule's Goodhart
  tl.tween(arenaOut, 1, { at: voice.at(6) - 0.2, dur: 0.7, ease: E });
  tl.tween(variants, 1, { at: voice.on(6, 'privately'), dur: voice.on(6, 'published') - voice.on(6, 'privately') - 0.2, ease: ease.linear });
  tl.tween(publish, 1, { at: voice.on(6, 'published'), dur: 1.0, ease: M });
  tl.tween(n27, 1, { at: voice.on(6, 'twenty') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(varOut, 1, { at: voice.on(6, 'votes') - 0.3, dur: 0.6, ease: M });
  tl.tween(flatter, 1, { at: voice.on(6, 'votes') - 0.1, dur: 1.8, ease: ease.linear });
  tl.tween(syco, 1, { at: voice.on(6, 'flattering') - 0.1, dur: 0.5, ease: E });
  tl.tween(flatOut, 1, { at: voice.on(6, 'arena') - 0.3, dur: 0.5, ease: E });
  tl.tween(leakGame, 1, { at: voice.on(6, 'arena') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(goodhart, 1, { at: voice.on(6, 'Every') - 0.1, dur: 1.2, ease: ease.linear });

  // L7 — a benchmark is a claim about capability; a durable one survives its own success
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.1, dur: 0.6, ease: E });
  tl.tween(panel, 1, { at: voice.at(7), dur: 1.0, ease: M });
  tl.tween(thesis, 1, { at: voice.on(7, 'shelf') - 0.1, dur: 0.5, ease: E });
  tl.tween(claim, 1, { at: voice.on(7, 'benchmark') - 0.1, dur: 0.5, ease: E });
  tl.tween(l8, 1, { at: voice.at(8) - 0.3, dur: 0.6, ease: E });
  tl.tween(wave, 1, { at: voice.on(7, 'durable') - 0.3, dur: voice.end(7) - voice.on(7, 'durable') + 1.2, ease: ease.linear });
  tl.tween(survive, 1, { at: voice.on(7, 'built') - 0.1, dur: 0.5, ease: E });

  // L8 — saturation, leakage, Goodhart: the price of winning; harder to game than the task is to solve
  tl.tween(arrows, 3, { at: voice.at(8) - 0.1, dur: voice.on(8, 'Goodhart') - voice.at(8) + 0.6, ease: ease.linear });
  tl.tween(trophy, 1, { at: voice.on(8, 'winning') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(price, 1, { at: voice.on(8, 'looks') - 0.1, dur: 0.5, ease: E });
  tl.tween(settle, 1, { at: voice.on(8, 'eval') - 0.3, dur: 1.2, ease: M });
  tl.tween(line, 1, { at: voice.on(8, 'harder') - 0.2, dur: 0.6, ease: E });
  tl.tween(barG, 1, { at: voice.on(8, 'game') - 0.1, dur: 1.0, ease: M });
  tl.tween(barS, 1, { at: voice.on(8, 'task') - 0.1, dur: 1.0, ease: M });

  return {
    tl, life, chart, simTag, mini, lock, a, ab, half, drawF, frozenL, refresh, drawR, constr, v132, pen, shrink, priv,
    study, grey, little, curate, studyOut, cards, crack, noise, gain, floorL, toolsOut, arena, rounds, newP, audit,
    approval, arenaOut, variants, publish, n27, varOut, flatter, syco, flatOut, leakGame, goodhart, l6Out, panel, claim,
    wave, survive, thesis, l8, arrows, trophy, price, settle, line, barG, barS,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Small icons
// ---------------------------------------------------------------------------
function Pen({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x},${y}) scale(${s}) rotate(-40)`}>
      <rect x={-5} y={-24} width={10} height={36} rx={2} fill={color} />
      <path d="M-5,12 L0,24 L5,12 Z" fill={color} />
      <rect x={-5} y={-24} width={10} height={6} fill={GREY_DIM} />
    </g>
  );
}

function Calendar({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-18} y={-14} width={36} height={32} rx={4} fill="none" stroke={color} strokeWidth={3} />
      <rect x={-18} y={-14} width={36} height={9} rx={3} fill={color} />
      <path d="M-9,-19 V-10 M9,-19 V-10" stroke={color} strokeWidth={3} strokeLinecap="round" />
      <path d="M-7,6 L-1,11 L9,-1" fill="none" stroke={GREEN_LIT} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Person({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x},${y}) scale(${s})`}>
      <circle cx={0} cy={-16} r={10} fill={color} />
      <path d="M-18,18 Q-18,-2 0,-2 Q18,-2 18,18 Z" fill={color} />
    </g>
  );
}

function Thumb({ x, y, s = 1, color = GREEN_LIT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-16} y={-2} width={8} height={20} rx={2} fill={color} />
      <path d="M-6,-2 L2,-18 Q8,-20 8,-12 L6,-4 H16 Q21,-4 20,2 L17,16 Q16,18 13,18 H-6 Z" fill={color} />
    </g>
  );
}

function Bullseye({ x, y, r, color = RED, opacity = 1 }: { x: number; y: number; r: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={Math.max(2, r * 0.12)} />
      <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke={color} strokeWidth={Math.max(2, r * 0.12)} />
      <circle cx={x} cy={y} r={r * 0.24} fill={color} />
    </g>
  );
}

function Trophy({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-22,-26 H22 V-8 Q22,14 0,16 Q-22,14 -22,-8 Z" fill={YELLOW} />
      <path d="M-22,-20 H-32 Q-34,0 -18,4 M22,-20 H32 Q34,0 18,4" fill="none" stroke={YELLOW} strokeWidth={4} />
      <rect x={-5} y={16} width={10} height={12} fill={YELLOW} />
      <rect x={-18} y={28} width={36} height={8} rx={2} fill={YELLOW} />
    </g>
  );
}

/** A tiny benchmark panel: a rounded rect with a rising curve inside. */
function MiniPanel({ x, y, w, h, color, opacity = 1 }: { x: number; y: number; w: number; h: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={x} y={y} width={w} height={h} rx={5} fill={color} fillOpacity={0.16} stroke={color} strokeWidth={2} />
      <path d={`M${x + 6},${y + h - 6} C${x + w * 0.45},${y + h - 6} ${x + w * 0.55},${y + 6} ${x + w - 6},${y + 6}`} fill="none" stroke={color} strokeWidth={2.2} />
    </g>
  );
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const sc = scene;
  const life = g(sc.life);
  const out: JSX.Element[] = [];
  const toolsOut = smooth(g(sc.toolsOut));
  const shrink = smooth(g(sc.shrink));
  const a = g(sc.a);
  const refresh = g(sc.refresh);
  const shift = a * refresh;

  // --- the hero chart: the gap against model ability ------------------------------------------------------------
  const chartO = g(sc.chart) * (1 - toolsOut);
  if (chartO > 0.01) {
    const F = {
      x0: lerp(BIG.x0, SMALL.x0, shrink) - toolsOut * 300,
      x1: lerp(BIG.x1, SMALL.x1, shrink) - toolsOut * 300,
      y0: lerp(BIG.y0, SMALL.y0, shrink),
      y1: lerp(BIG.y1, SMALL.y1, shrink),
    };
    const X = (v: number): number => F.x0 + ((v - A_LO) / (A_HI - A_LO)) * (F.x1 - F.x0);
    const Y = (v: number): number => F.y0 - (v / GMAX) * (F.y0 - F.y1);
    const big = 1 - shrink;
    const cu = g(sc.chart);
    const parts: JSX.Element[] = [];
    parts.push(
      <line key="ya" x1={F.x0} x2={F.x0} y1={F.y0} y2={lerp(F.y0, F.y1 - 10, cu)} stroke={DIM} strokeWidth={2} />,
      <line key="xa" x1={F.x0} x2={lerp(F.x0, F.x1 + 14, cu)} y1={F.y0} y2={F.y0} stroke={DIM} strokeWidth={2} />,
      <Txt key="yl" x={F.x0} y={F.y1 - 26} size={24} color={DIM} anchor="start" weight={700} opacity={cu * big}>
        gap, A vs B (points)
      </Txt>,
      <Txt key="xl" x={(F.x0 + F.x1) / 2} y={F.y0 + 32} size={24} color={DIM} weight={700} opacity={cu * big}>
        model ability →
      </Txt>,
      <Txt key="t0" x={F.x0} y={F.y0 + 32} size={22} color={DIM} weight={500} opacity={cu * big}>
        −0.5
      </Txt>,
      <Txt key="t1" x={F.x1} y={F.y0 + 32} size={22} color={DIM} weight={500} opacity={cu * big}>
        3.5
      </Txt>,
    );
    // the head of the current sweep
    const sweeping = (g(sc.drawF) > 0 && g(sc.drawF) < 1) || (g(sc.drawR) > 0 && g(sc.drawR) < 1) || (g(sc.ab) > 0 && a >= A_LO - 0.01 && g(sc.drawF) <= 0);
    if (sweeping && a >= A_LO - 0.01 && shrink < 0.5) {
      parts.push(<line key="mk" x1={X(a)} x2={X(a)} y1={F.y0} y2={F.y1} stroke={INK} strokeOpacity={0.25} strokeWidth={2} strokeDasharray="4 6" />);
    }
    // the frozen line: red
    const df = g(sc.drawF);
    if (df > 0) {
      const pts: string[] = [];
      const n = 80;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        if (u > df) break;
        const av = A_LO + u * (A_HI - A_LO);
        pts.push(`${X(av).toFixed(1)},${Y(gapFrozen(av)).toFixed(1)}`);
      }
      const end = A_LO + df * (A_HI - A_LO);
      pts.push(`${X(end).toFixed(1)},${Y(gapFrozen(end)).toFixed(1)}`);
      parts.push(<path key="fz" d={`M${pts.join(' L')}`} fill="none" stroke={RED} strokeWidth={lerp(5, 4, shrink)} strokeLinecap="round" strokeLinejoin="round" />);
      FIVE.forEach((p, k) => {
        const on = clamp((df - k / 4) * 40 + 1);
        if (on <= 0) return;
        parts.push(
          <circle key={`fp${k}`} cx={X(p.a)} cy={Y(p.v)} r={lerp(8, 5, shrink)} fill={RED} opacity={on} />,
          <Txt key={`fl${k}`} x={X(p.a) + (k === 4 ? 16 : 12)} y={Y(p.v) + (k === 4 ? 10 : 34)} size={28} color={RED_LIT} anchor="start" weight={800} opacity={on * big}>
            {p.v.toFixed(1)}
          </Txt>,
        );
      });
      parts.push(
        <Txt key="frozenL" x={lerp(F.x1 + 16, F.x1 + 12, shrink)} y={Y(FIVE[4].v) + lerp(-26, 8, shrink)} size={lerp(26, 20, shrink)} color={RED_LIT} anchor="start" weight={700} opacity={g(sc.frozenL)}>
          {shrink > 0.5 ? 'frozen' : 'frozen questions'}
        </Txt>,
      );
    }
    // the refreshed line: green
    const dr = g(sc.drawR);
    if (dr > 0) {
      const yR = Y(GAP_REFRESH);
      const xe = X(A_LO + dr * (A_HI - A_LO));
      parts.push(<path key="rf" d={`M${X(A_LO)},${yR} H${xe}`} fill="none" stroke={GREEN_LIT} strokeWidth={lerp(5, 4, shrink)} strokeLinecap="round" />);
      FIVE.forEach((p, k) => {
        const on = clamp((dr - k / 4) * 40 + 1);
        if (on <= 0) return;
        parts.push(<circle key={`rp${k}`} cx={X(p.a)} cy={yR} r={lerp(8, 5, shrink)} fill={GREEN_LIT} opacity={on} />);
      });
      const pn = g(sc.pen);
      if (pn > 0.01) {
        parts.push(
          <path key="dash" d={`M${X(A_HI)},${yR} H${X(A_HI) + 46 * pn}`} stroke={GREEN_LIT} strokeWidth={4} strokeDasharray="6 7" opacity={big} />,
          <Pen key="pen" x={X(A_HI) + 62} y={yR - 4} s={0.9} color={GREEN_LIT} opacity={pn * big} />,
          <Txt key="penL" x={X(A_HI)} y={yR - 66} size={24} color={GREEN_LIT} anchor="end" weight={700} opacity={pn * big}>
            needs experts to keep curating
          </Txt>,
        );
      }
      parts.push(
        <Txt key="v132" x={X(A_HI)} y={yR - 18} size={30} color={GREEN_LIT} anchor="end" weight={800} opacity={g(sc.v132) * big}>
          {`${GAP_REFRESH.toFixed(1)} at every ability`}
        </Txt>,
        <Txt key="refL" x={F.x1} y={yR - 14} size={20} color={GREEN_LIT} anchor="end" weight={700} opacity={shrink}>
          refreshed
        </Txt>,
      );
    }
    out.push(<g key="chart" opacity={chartO}>{parts}</g>);
    out.push(
      <Tag key="sim" x={110} y={64} anchor="start" opacity={g(sc.simTag) * (1 - toolsOut)}>
        simulated: made-up benchmark
      </Tag>,
      <Tag key="constr" x={1222} y={64} anchor="end" color={GREEN_LIT} opacity={g(sc.constr) * (1 - shrink)}>
        assumed in this simulation, not measured
      </Tag>,
    );
  }

  // --- the mini S-curve: chapter two's benchmark, with A and B and the questions --------------------------------
  const miniO = g(sc.mini) * (1 - shrink);
  if (miniO > 0.01) {
    const pts: string[] = [];
    for (let i = 0; i <= 64; i++) {
      const av = MINI.aLo + (i / 64) * (MINI.aHi - MINI.aLo);
      pts.push(`${miniX(av).toFixed(1)},${miniY(S(av - shift)).toFixed(1)}`);
    }
    const dots: JSX.Element[] = [];
    ITEMS.forEach((b, i) => {
      const x = miniX(b + shift);
      const edge = Math.min(x - MINI.x0, MINI.x1 - x);
      if (edge < 0) return;
      const y = STRIP_Y + ((i * 37) % 23) - 11;
      dots.push(<circle key={i} cx={x} cy={y} r={2.6} fill="#f1f5f9" opacity={clamp(edge / 20) * 0.85} />);
    });
    const ab = g(sc.ab);
    const xa = miniX(a);
    const xb = miniX(a + 0.5);
    const ya = miniY(S(a - shift));
    const yb = miniY(S(a + 0.5 - shift));
    out.push(
      <g key="mini" opacity={miniO}>
        <rect x={MINI.x0 - 16} y={MINI.y1 - 20} width={MINI.x1 - MINI.x0 + 32} height={STRIP_Y + 28 - MINI.y1 + 20} rx={12} fill="#1e293b" fillOpacity={0.5} stroke="#64748b" strokeOpacity={0.5} strokeWidth={2} />
        <path d={`M${pts.join(' L')}`} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={3} />
        {dots}
        <Txt x={MINI.x0 - 16} y={MINI.y1 - 34} size={22} color={DIM} anchor="start" weight={700}>
          300 questions, chapter 2
        </Txt>
      </g>,
    );
    if (ab > 0.01) {
      out.push(
        <g key="ab" opacity={miniO * ab}>
          <Bracket x1={xb + 16} y1={ya} x2={xb + 16} y2={yb} color={g(sc.drawR) > 0 ? GREEN_LIT : RED_LIT} width={3} foot={6} side={-1} />
          <circle cx={xa} cy={ya} r={9} fill={`url(#${ID}-orb-a)`} stroke={A_COL} strokeWidth={1.5} />
          <circle cx={xb} cy={yb} r={9} fill={`url(#${ID}-orb-b)`} stroke={B_COL} strokeWidth={1.5} />
          <Txt x={xa - 12} y={ya + 20} size={20} color={A_COL} anchor="end" weight={800}>
            A
          </Txt>
          <Txt x={xb + 2} y={yb - 14} size={20} color={B_COL} anchor="end" weight={800}>
            B
          </Txt>
        </g>,
      );
      const hf = g(sc.half) * miniO * (1 - clamp(g(sc.drawF) * 8));
      if (hf > 0.01) {
        out.push(
          <g key="half" opacity={hf}>
            <path d={`M${xa},${MINI.y0 + 4} V${MINI.y0 - 4} M${xa},${MINI.y0} H${xb} M${xb},${MINI.y0 + 4} V${MINI.y0 - 4}`} stroke={INK} strokeWidth={2.5} />
            <Txt x={(xa + xb) / 2} y={Math.min(ya, yb) - 34} size={22} color={INK} weight={700}>
              ½ point apart
            </Txt>
          </g>,
        );
      }
    }
    const lk = g(sc.lock);
    const lockShown = clamp(lk * 4) + (refresh > 0 && refresh < 1 ? 1 - refresh : 0);
    out.push(<Padlock key="lock" x={MINI.x0 - 2} y={STRIP_Y - 6} s={0.62} open={1 - lk} color={lk > 0.5 ? INK : GREEN_LIT} opacity={miniO * clamp(lockShown)} />);
  }

  // --- L2: a private test set; the study of 60 -----------------------------------------------------------------
  const studyOut = smooth(g(sc.studyOut));
  const pv = g(sc.priv) * (1 - studyOut);
  const st = g(sc.study);
  if (pv > 0.01) {
    // the private test set: a file with a lock, which becomes the study's "private" header
    const u = smooth(st);
    const x = lerp(860, STUDY.x0 + 14, u);
    const y = lerp(270, 160, u);
    const sz = lerp(1, 0.45, u);
    out.push(
      <g key="priv" opacity={pv}>
        <path d={`M${x - 60 * sz},${y - 76 * sz} H${x + 36 * sz} L${x + 60 * sz},${y - 52 * sz} V${y + 76 * sz} H${x - 60 * sz} Z`} fill="#1e293b" stroke={GREY} strokeWidth={3 * sz} opacity={1 - u} />
        <Padlock x={x} y={y - (1 - u) * 6} s={lerp(1.5, 0.55, u)} />
        <Txt x={x} y={y + 116} size={28} color={INK} weight={800} opacity={1 - u}>
          private test set
        </Txt>
        <Txt x={x + 22} y={y + 8} size={22} color={INK} anchor="start" weight={700} opacity={u}>
          private: 4
        </Txt>
        <Txt x={STUDY.x1} y={y + 8} size={22} color={DIM} anchor="start" weight={700} opacity={u}>
          public: 56
        </Txt>
      </g>,
    );
  }
  if (st > 0.01 && studyOut < 0.99) {
    const cur = g(sc.curate);
    const els: JSX.Element[] = [];
    // a light runs over the panels once: the study looked at every one of them
    const scan = g(sc.grey) * 72 - 6;
    PANELS.forEach((p, i) => {
      const u = smooth(stag(st, i, 60, 14));
      if (u <= 0) return;
      const x = (p.half ? STUDY.x1 : STUDY.x0) + p.col * STUDY.cw;
      const y = STUDY.y0 + p.row * STUDY.rh;
      const lit = clamp(1 - Math.abs(scan - i) / 5);
      els.push(<MiniPanel key={i} x={x} y={y} w={44} h={30} color={mixHex(p.half ? GREY : '#f5ead0', '#ffffff', lit)} opacity={u * (1 - studyOut)} />);
    });
    out.push(<g key="study">{els}</g>);
    const o = 1 - studyOut;
    out.push(
      <Txt key="studyT" x={STUDY.x0} y={118} size={28} color={INK} anchor="start" weight={800} opacity={span(st, 0, 0.3) * o}>
        study of 60 benchmarks
      </Txt>,
      <Txt key="little" x={STUDY.x0} y={486} size={26} color={INK} anchor="start" weight={700} opacity={g(sc.little) * o}>
        no meaningful difference in saturation
      </Txt>,
      <Pen key="curPen" x={STUDY.x0 + 14} y={516} s={0.7} color={GREEN_LIT} opacity={cur * o} />,
      <Txt key="cur" x={STUDY.x0 + 40} y={526} size={26} color={GREEN_LIT} anchor="start" weight={800} opacity={cur * o}>
        expert-curated: less saturated at the same age
      </Txt>,
    );
  }

  // --- L3–L4: six rules ---------------------------------------------------------------------------------------
  const CARD_TEXT = [
    'private split: check climbs',
    'refresh past every cutoff',
    'tests, not judges',
    'keep the sieve running',
    'plant a canary',
    'noise floor = random wobble',
  ];
  sc.cards.forEach((c, k) => {
    const u = g(c);
    if (u <= 0.01) return;
    const o = clamp(u * 2) * (1 - toolsOut);
    if (o <= 0.01) return;
    const y = CARD.y0 + k * CARD.gap + (1 - smooth(u)) * 30;
    const x0 = CARD.x0 + toolsOut * 700;
    const cy = y + CARD.h / 2;
    const fresh = bumpOf(u);
    const ix = x0 + 84;
    let icon: JSX.Element | null = null;
    if (k === 0) icon = <Padlock x={ix} y={cy - 4} s={0.6} />;
    else if (k === 1) icon = <Calendar x={ix} y={cy} s={0.85} />;
    else if (k === 2) icon = <TickMark x={ix} y={cy} s={0.6} width={5} />;
    else if (k === 3) icon = <Sieve x={ix - 4} y={cy - 8} w={52} shimmer={life * 60} />;
    else if (k === 4) icon = <Canary id={ID} x={ix} y={cy + 2} s={0.5} />;
    else
      icon = (
        <g>
          <path d={`M${ix - 20},${cy} H${ix + 20} M${ix - 20},${cy - 9} V${cy + 9} M${ix + 20},${cy - 9} V${cy + 9}`} stroke={INK} strokeWidth={3} />
          <circle cx={ix} cy={cy} r={6} fill={A_COL} />
        </g>
      );
    out.push(
      <g key={`card${k}`} opacity={o}>
        <rect x={x0} y={y} width={CARD.x1 - CARD.x0} height={CARD.h} rx={10} fill={GREEN} fillOpacity={0.1 + 0.15 * fresh} stroke={GREEN_LIT} strokeOpacity={0.5 + 0.5 * fresh} strokeWidth={2} />
        <circle cx={x0 + 30} cy={cy} r={7} fill={GREEN_LIT} opacity={0.5 + 0.5 * fresh} />
        {icon}
        <Txt x={x0 + 128} y={cy + 9} size={25} color={INK} anchor="start" weight={700}>
          {CARD_TEXT[k]}
        </Txt>
      </g>,
    );
    if (k === 2) {
      const cr = g(sc.crack) * (1 - toolsOut);
      if (cr > 0.01) {
        out.push(
          <g key="crack" opacity={cr}>
            <path d={`M${ix + 4},${y + 2} l-8,14 l10,8 l-7,12 l6,12`} fill="none" stroke={RED} strokeWidth={3} strokeLinejoin="round" />
            <Txt x={CARD.x1 - 16 + toolsOut * 700} y={cy + 8} size={22} color={RED_LIT} anchor="end" weight={800}>
              can be gamed, and wrong
            </Txt>
          </g>,
        );
      }
    }
  });

  // the noise floor example, under the chart
  const nz = g(sc.noise) * (1 - toolsOut);
  if (nz > 0.01) {
    const cx = NOISE.cx - toolsOut * 300;
    const y = NOISE.y;
    const half = SE * 100 * NOISE.ppt * smooth(nz);
    const gn = smooth(g(sc.gain));
    const wob = Math.sin(life * 700) * 0.25 * NOISE.ppt;
    out.push(
      <g key="noise" opacity={nz}>
        <rect x={cx - half} y={y - 16} width={half * 2} height={32} rx={8} fill={GREY} opacity={0.22} />
        <path d={`M${cx - half},${y} H${cx + half} M${cx - half},${y - 16} V${y + 16} M${cx + half},${y - 16} V${y + 16}`} stroke={INK} strokeWidth={3} />
        <circle cx={cx + wob} cy={y} r={9} fill={INK} />
        <Txt x={cx} y={y - 30} size={28} color={INK} weight={800}>
          50%
        </Txt>
        <Txt x={cx + half + 12} y={y + 8} size={24} color={INK} anchor="start" weight={700} opacity={span(nz, 0.6, 1)}>
          {`± ${(SE * 100).toFixed(1)}`}
        </Txt>
        {gn > 0.01 && (
          <g opacity={gn}>
            <circle cx={cx + NOISE.ppt * gn} cy={y} r={8} fill={A_COL} />
            <path d={`M${cx + 12},${y + 26} H${cx + NOISE.ppt * gn}`} stroke={A_COL} strokeWidth={3} />
            <Txt x={cx + NOISE.ppt + 14} y={y + 52} size={22} color={A_COL} anchor="start" weight={800}>
              +1 point
            </Txt>
          </g>
        )}
      </g>,
      <Txt key="formula" x={cx - 170} y={NOISE.y - 62} size={20} color={DIM} anchor="start" weight={600} opacity={nz}>
        standard error: √(0.5 × 0.5 ÷ 300) = 0.029
      </Txt>,
    );
  }

  // --- L5: the arena --------------------------------------------------------------------------------------------
  const arenaOut = smooth(g(sc.arenaOut));
  const ar = g(sc.arena) * (1 - arenaOut);
  if (ar > 0.01) {
    const rd = g(sc.rounds);
    const T = rd * (voice.end(5) - voice.on(5, 'Pairwise') + 0.8);
    const period = 2.2;
    const n = Math.floor(T / period);
    const f = rd > 0 ? (T - n * period) / period : 0.6;
    const drop = smooth(clamp(f / 0.25));
    const pick = (n * 7 + 3) % 3 === 0 ? 0 : 1;
    const vote = smooth(clamp((f - 0.45) / 0.3));
    const slide = (1 - smooth(ar)) * 120;
    const L = { x: 370 + slide, y: 210 };
    const R = { x: 660 + slide, y: 210 };
    const w = 250;
    const h = 150;
    const won = vote > 0.95;
    out.push(
      <g key="arena" opacity={ar}>
        <Txt x={640} y={86} size={30} color={INK} weight={800}>
          Chatbot Arena: people pick the better answer
        </Txt>
        <TaskCard id={ID} x={520 + slide} y={lerp(98, 112, drop)} w={240} h={56} lines={2 + (n % 2)} edge={INK} opacity={drop} />
        <TaskCard id={ID} x={L.x} y={L.y} w={w} h={h} lines={3 + (n % 2)} edge={won && pick === 0 ? GREEN_LIT : GREY_DIM} opacity={clamp(f * 4)} />
        <TaskCard id={ID} x={R.x} y={R.y} w={w} h={h} lines={4 - (n % 2)} edge={won && pick === 1 ? GREEN_LIT : GREY_DIM} opacity={clamp(f * 4)} />
        <Txt x={L.x + w / 2} y={L.y + h + 30} size={24} color={DIM} weight={700}>
          answer 1
        </Txt>
        <Txt x={R.x + w / 2} y={R.y + h + 30} size={24} color={DIM} weight={700}>
          answer 2
        </Txt>
        <Person x={640 + slide} y={448} s={1.1} color={INK} />
        {vote > 0.01 && vote < 1 && (
          <circle cx={lerp(640 + slide, (pick ? R.x : L.x) + w / 2, vote)} cy={lerp(430, L.y + h - 10, vote)} r={8} fill={GREEN_LIT} />
        )}
        {won && <Thumb x={(pick ? R.x : L.x) + w - 28} y={L.y + 28} s={0.9} />}
      </g>,
      <Tag key="newP" x={780 + slide} y={140} anchor="start" color={INK} opacity={g(sc.newP) * ar}>
        every prompt is new
      </Tag>,
    );
    const au = g(sc.audit) * (1 - arenaOut);
    if (au > 0.01) {
      const mx = lerp(1300, 1060, smooth(au));
      out.push(
        <g key="audit" opacity={au}>
          <Magnifier x={mx} y={300} s={1.4} color={INK} />
          <Txt x={mx} y={222} size={26} color={INK} weight={800}>
            2025 audit:
          </Txt>
          <Txt x={mx - 10} y={252} size={22} color={INK} weight={700}>
            Leaderboard Illusion
          </Txt>
        </g>,
      );
    }
    const ap = g(sc.approval) * (1 - arenaOut);
    if (ap > 0.01) {
      out.push(
        <g key="appr" opacity={ap}>
          <Thumb x={170} y={300} s={2.2 * lerp(1.3, 1, smooth(ap))} />
          <Txt x={170} y={384} size={26} color={GREEN_LIT} weight={800}>
            the score =
          </Txt>
          <Txt x={170} y={416} size={26} color={GREEN_LIT} weight={800}>
            human approval
          </Txt>
        </g>,
      );
    }
  }

  // --- L6: 27 private variants; flattery; can't leak, can be gamed; every rule's Goodhart ---------------------------
  const l6Out = smooth(g(sc.l6Out));
  const vr = g(sc.variants);
  const varOut = smooth(g(sc.varOut));
  if (vr > 0.01 && varOut < 0.99) {
    const pb = smooth(g(sc.publish));
    const els: JSX.Element[] = [];
    for (let k = 0; k < 27; k++) {
      const u = smooth(stag(vr, k, 27, 4));
      if (u <= 0) continue;
      const col = k % 9;
      const row = Math.floor(k / 9);
      let x = 120 + col * 74;
      let y = 168 + row * 92;
      const isW = k === WINNER;
      let o = u;
      if (isW) {
        x = lerp(x, 912, pb);
        y = lerp(y, 186, pb);
      } else o = u * (1 - 0.72 * pb);
      x = lerp(x, 210 + col * 14, varOut);
      y = lerp(y, 96, varOut);
      els.push(<TaskCard key={k} id={ID} x={x} y={y} w={60} h={76} lines={3} fill={'#2e2650'} edge={isW && pb > 0.5 ? GREEN_LIT : VIOLET} opacity={o * (1 - varOut)} />);
    }
    out.push(<g key="vars">{els}</g>);
    const o = 1 - varOut;
    out.push(
      <Txt key="privV" x={120} y={140} size={26} color={VIOLET} anchor="start" weight={700} opacity={span(vr, 0, 0.2) * (1 - g(sc.n27)) * o}>
        private variants
      </Txt>,
      <Txt key="n27" x={120} y={140} size={32} color={VIOLET} anchor="start" weight={800} opacity={g(sc.n27) * o}>
        27 private variants of one release
      </Txt>,
      <g key="board" opacity={span(vr, 0.3, 0.8) * o}>
        <rect x={880} y={160} width={320} height={200} rx={12} fill="#1e293b" fillOpacity={0.55} stroke="#64748b" strokeWidth={2} />
        <Txt x={1040} y={146} size={24} color={DIM} weight={700}>
          leaderboard
        </Txt>
        {[0, 1, 2].map((r) => (
          <rect key={r} x={1000} y={186 + r * 52} width={160 - r * 30} height={26} rx={5} fill={r === 0 ? GREEN_LIT : GREY_DIM} opacity={r === 0 ? 0.2 + 0.6 * pb : 0.7} />
        ))}
        <Txt x={1040} y={400} size={28} color={GREEN_LIT} weight={800} opacity={g(sc.n27)}>
          1 published
        </Txt>
      </g>,
    );
  }
  const fl = g(sc.flatter) * (1 - g(sc.flatOut));
  if (fl > 0.01) {
    const votes = Math.round(smooth(fl) * 9);
    const card = (x: number, txt: string, good: boolean, n: number) => (
      <g>
        <rect x={x} y={200} width={400} height={110} rx={14} fill="#1e293b" stroke={good ? GREEN_LIT : GREY_DIM} strokeWidth={3} />
        <Txt x={x + 200} y={266} size={30} color={INK} weight={700}>
          {txt}
        </Txt>
        {Array.from({ length: n }, (_, i) => (
          <circle key={i} cx={x + 24 + i * 28} cy={334} r={9} fill={good ? GREEN_LIT : GREY} />
        ))}
      </g>
    );
    out.push(
      <g key="flat" opacity={clamp(fl * 4) * (1 - g(sc.flatOut))}>
        {card(190, 'You’re so right!', true, votes)}
        {card(690, 'No, that’s wrong.', false, Math.round(votes / 4))}
        <Thumb x={560} y={226} s={1} opacity={span(fl, 0.4, 0.6)} />
        <Txt x={640} y={176} size={24} color={DIM} weight={700}>
          an example
        </Txt>
      </g>,
      <Tag key="syco" x={640} y={392} anchor="middle" color={INK} opacity={g(sc.syco) * (1 - g(sc.flatOut))}>
        sycophancy = flattering agreement
      </Tag>,
    );
  }
  const lg = g(sc.leakGame) * (1 - l6Out);
  if (lg > 0.01) {
    const gh = smooth(g(sc.goodhart));
    const lockO = clamp(lg * 3) * (1 - clamp(gh * 3));
    out.push(
      <g key="lg">
        <Padlock x={430} y={250} s={3.2} color={INK} opacity={lockO} />
        <Txt x={430} y={400} size={32} color={INK} weight={800} opacity={lockO}>
          can&apos;t leak
        </Txt>
        <Bullseye x={lerp(850, 640, gh)} y={260} r={lerp(100, 90, gh)} opacity={span(lg, 0.4, 0.8)} />
        <Txt x={850} y={400} size={32} color={RED_LIT} weight={800} opacity={span(lg, 0.4, 0.8) * (1 - clamp(gh * 3))}>
          can be gamed
        </Txt>
      </g>,
    );
    if (gh > 0.01) {
      const names = ['tests', 'judges', 'votes'];
      out.push(
        <g key="gh" opacity={gh}>
          {names.map((nm, k) => {
            const ang = (-150 + k * 60) * (Math.PI / 180);
            const u = smooth(stag(gh, k, 3, 1.2));
            const x = 640 + Math.cos(ang) * 200 * u;
            const y = 260 + Math.sin(ang) * 130 * u + 10;
            return (
              <Txt key={nm} x={x} y={y} size={28} color={INK} weight={800} opacity={u}>
                {nm}
              </Txt>
            );
          })}
          <Txt x={640} y={420} size={32} color={INK} weight={800} opacity={span(gh, 0.35, 1)}>
            every scoring rule has its own Goodhart
          </Txt>
        </g>,
      );
    }
  }

  // --- L7–L8: the benchmark panel holding against its own success -----------------------------------------------
  const pn = g(sc.panel);
  if (pn > 0.01) {
    const se = smooth(g(sc.settle));
    const P = {
      x0: lerp(PANEL.x0, PANEL_END.x0, se),
      x1: lerp(PANEL.x1, PANEL_END.x1, se),
      y0: lerp(PANEL.y0, PANEL_END.y0, se),
      y1: lerp(PANEL.y1, PANEL_END.y1, se),
    };
    const wv = g(sc.wave);
    const pw = P.x1 - P.x0;
    const ph = P.y1 - P.y0;
    const dots: JSX.Element[] = [];
    for (let i = 0; i < 60; i++) {
      const c = i % 12;
      const r = Math.floor(i / 12);
      const x = P.x0 + pw * (0.1 + (c / 11) * 0.8);
      const y = P.y0 + ph * (0.28 + (r / 4) * 0.6);
      const tw = 0.6 + 0.4 * Math.sin(life * 500 + i * 1.3);
      dots.push(<circle key={i} cx={x} cy={y} r={Math.max(5, pw * 0.015)} fill={GREEN_LIT} opacity={tw * smooth(pn)} />);
    }
    out.push(
      <g key="panel" opacity={smooth(pn)}>
        <rect x={P.x0} y={P.y0} width={pw} height={ph} rx={18} fill="#10261a" />
        <rect x={P.x0} y={P.y0} width={pw} height={ph} rx={18} fill={`url(#${ID}-panel)`} stroke={GREEN_LIT} strokeWidth={4} />
        <rect x={P.x0 + 20} y={P.y0 + 18} width={pw * 0.45} height={12} rx={4} fill={INK} opacity={0.7} />
        {dots}
        <Padlock x={P.x1 + 30} y={P.y0 + 52} s={0.7} color={INK} />
        <Pen x={P.x1 + 30} y={P.y0 + 118} s={1} color={INK} />
      </g>,
    );
    out.push(
      <Txt key="thesis" x={640} y={124} size={32} color={DIM} weight={800} opacity={g(sc.thesis) * (1 - g(sc.claim))}>
        the shelf&apos;s thesis
      </Txt>,
      <Txt key="claim" x={640} y={124} size={32} color={INK} weight={800} opacity={g(sc.claim) * (1 - g(sc.l8))}>
        a benchmark is a claim about capability
      </Txt>,
      <Txt key="survive" x={640} y={458} size={30} color={GREEN_LIT} weight={800} opacity={g(sc.survive) * (1 - se)}>
        built to survive its own success
      </Txt>,
    );
    // the wave of model dots rolling up against the panel
    if (wv > 0.01 && g(sc.l8) < 0.99) {
      const els: JSX.Element[] = [];
      for (let i = 0; i < 70; i++) {
        const col = i % 10;
        const row = Math.floor(i / 10);
        const t = wv * 1.6 - col * 0.06;
        if (t <= 0) continue;
        const crest = Math.sin(clamp(t) * Math.PI);
        const x = Math.min(P.x0 - 18, 80 + col * 30 + t * 40);
        const y = P.y1 - 10 - row * 26 * (0.4 + crest) - Math.sin(life * 300 + col) * 4;
        els.push(<circle key={i} cx={x} cy={y} r={8} fill={VIOLET} opacity={clamp(t * 3) * (1 - g(sc.l8))} />);
      }
      out.push(<g key="wave">{els}</g>);
    }
    // the three arrows of success
    const ars = g(sc.arrows) * (1 - se);
    if (ars > 0.01) {
      const names = ['saturation', 'leakage', 'Goodhart'];
      const els: JSX.Element[] = [];
      names.forEach((nm, k) => {
        const u = smooth(clamp(ars - k));
        if (u <= 0) return;
        const y = P.y0 + 50 + k * 76;
        const xe = lerp(60, P.x0 - 12, u);
        els.push(
          <g key={nm} opacity={clamp(u * 3)}>
            <path d={`M${xe - 250},${y} H${xe}`} stroke={RED_LIT} strokeWidth={5} strokeLinecap="round" />
            <path d={`M${xe - 14},${y - 12} L${xe + 2},${y} L${xe - 14},${y + 12}`} fill="none" stroke={RED_LIT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
            <Txt x={xe - 130} y={y - 14} size={28} color={INK} weight={800}>
              {nm}
            </Txt>
          </g>,
        );
      });
      out.push(<g key="arrows">{els}</g>);
      out.push(
        <Txt key="price" x={200} y={P.y1 + 50} size={28} color={RED_LIT} weight={800} opacity={g(sc.price) * (1 - se)}>
          the price of winning
        </Txt>,
      );
    }
    const tr = g(sc.trophy) * (1 - se);
    if (tr > 0.01) out.push(<Trophy key="trophy" x={(P.x0 + P.x1) / 2} y={P.y0 - 44} s={lerp(1.6, 1.2, smooth(tr))} opacity={tr} />);
    // the last image: two bars and the line
    const ln = g(sc.line);
    out.push(
      <Txt key="line" x={640} y={100} size={36} color={INK} weight={800} opacity={ln}>
        harder to game than the task is to solve
      </Txt>,
    );
    const bg = smooth(g(sc.barG));
    const bs = smooth(g(sc.barS));
    const base = PANEL_END.y1;
    if (bg > 0.01) {
      out.push(
        <g key="bg" opacity={clamp(bg * 3)}>
          <rect x={720} y={base - 230 * bg} width={130} height={230 * bg} rx={10} fill={GREEN_LIT} />
          <Txt x={785} y={base + 36} size={26} color={GREEN_LIT} weight={800}>
            effort to game
          </Txt>
        </g>,
      );
    }
    if (bs > 0.01) {
      out.push(
        <g key="bs" opacity={clamp(bs * 3)}>
          <rect x={960} y={base - 120 * bs} width={130} height={120 * bs} rx={10} fill={GREY} />
          <Txt x={1025} y={base + 36} size={26} color={INK} weight={800}>
            effort to solve
          </Txt>
        </g>,
      );
    }
    if (bg > 0.01) {
      out.push(<line key="base" x1={690} x2={1120} y1={base} y2={base} stroke={DIM} strokeWidth={2} opacity={bg} />);
    }
  }

  return (
    <g>
      <CastDefs id={ID} />
      {out}
    </g>
  );
}

function bumpOf(u: number): number {
  return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0;
}

export const vizScene = () => scene;
