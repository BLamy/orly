// AI Control, chapter 2: every submission lands as a dot on one suspicion line; honest and backdoored work pile
// into two overlapping bells, and an amber audit threshold sweeps in, then turns like a dial.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  DIM,
  GREEN_LIT,
  INK,
  MONO,
  Orb,
  RED_LIT,
  Ring,
  Tag,
  Tile,
  Txt,
  clamp,
  lerp,
  mixHex,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-ai-control-2';

// ---------------------------------------------------------------------------
// The toy (the book's own): honest scores ~ N(0,1), backdoored ~ N(2.2,1). The audit line sits where a share c
// of honest work is to its right; the catch rate is the share of backdoors to its right. Exact, from the bells:
//   0.5% → 35.5%   2% → 55.8%   10% → 82.1%
// ---------------------------------------------------------------------------
const D = 2.2;
function erf(x: number): number {
  // Abramowitz and Stegun 7.1.26
  const sgn = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return sgn * y;
}
const tail = (z: number) => 0.5 * (1 - erf(z / Math.SQRT2)); // share of N(0,1) above z
const catchAt = (thr: number) => tail(thr - D);
const budgetAt = (thr: number) => tail(thr);

// ---------------------------------------------------------------------------
// The dots on the stage: drawn evenly from each bell (inverse CDF), so the picture holds the same shares.
// ---------------------------------------------------------------------------
function invNorm(p: number): number {
  // Acklam's rational approximation
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858589580705, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - pl) return -invNorm(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
const pdf = (z: number) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);

const AX = { x0: 120, x1: 1160, y: 452, s0: -3.4, s1: 5.8 };
const X = (score: number) => lerp(AX.x0, AX.x1, (score - AX.s0) / (AX.s1 - AX.s0));
const HPX = 640; // px per unit of density
const N_DOT = 360;
interface Dot {
  score: number;
  v: number;
  order: number;
  phase: number;
}
function makeDots(mean: number, seed: number): Dot[] {
  const r = mulberry32(seed);
  const dots: Dot[] = [];
  for (let i = 0; i < N_DOT; i++) dots.push({ score: mean + invNorm((i + 0.5) / N_DOT), v: 0.04 + 0.92 * r(), order: 0, phase: r() * Math.PI * 2 });
  // land in a shuffled order so the pile fills evenly
  const idx = dots.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  idx.forEach((d, k) => (dots[d].order = k));
  return dots;
}
const THR05 = D + invNorm(1 - 0.355); // the 0.5% line, placed where the toy catches 35.5%
const THR2 = invNorm(1 - 0.02);
const THR10 = invNorm(1 - 0.1);
const HONEST = makeDots(0, 77);
const BACKDOOR = makeDots(D, 91);
// in the last line most backdoors vanish: the attacker defects rarely. These few stay.
const KEEP = new Set(BACKDOOR.filter((d) => d.order % 24 === 3).map((d) => d.order));
const LONELY = BACKDOOR.reduce((best, d) => (KEEP.has(d.order) && d.score > THR2 + 0.3 && d.score < 3.4 ? d : best), BACKDOOR[0]);
const dotPos = (d: Dot, mean: number): [number, number] => [X(d.score), AX.y - 4 - d.v * pdf(d.score - mean) * HPX];

const T = { x: 150, y: 128, r: 50 };
const RING = { x: 290, y: 212, r: 32 };
const H = { x: 1196, y: 262, r: 24 };
const BAR = { x: 330, y: 92, w10: 400 }; // H's budget bar: 10% = 400px
const READ = { toy: 1060, paper: 790, newer: 530, y: 112 };
const STREAM = { x0: 300, x1: 640, y: 96, gap: 48 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);

  const turn = c('turn');
  const axis = c('axis');
  const tIn = c('tIn');
  const tLabel = c('tLabel');
  const feed = c('feed');
  const landH = c('landH');
  const landR = c('landR');
  const alarm = c('alarm');
  const weak = c('weak');
  const smell = c('smell');
  const sweepGlow = c('sweepGlow');
  const toyTag = c('toyTag');
  const names = c('names');
  const curves = c('curves');
  const ghost = c('ghost');
  const hIn = c('hIn');
  const hLabel = c('hLabel');
  const humanTime = c('humanTime');
  const thr = c('thr', 6.4);
  const zone = c('zone');
  const lineLabel = c('lineLabel');
  const humanReads = c('humanReads');
  const ringZone = c('ringZone');
  const toy = c('toy');
  const paper = c('paper');
  const newer = c('newer');
  const dial = c('dial');
  const bar = c('bar');
  const row05 = c('row05');
  const row10 = c('row10');
  const row2 = c('row2');
  const words05 = c('words05');
  const words10 = c('words10');
  const stream = c('stream');
  const streamMove = c('streamMove');
  const strike = c('strike');
  const rare = c('rare');
  const thin = c('thin');
  const lonely = c('lonely');
  const nextUp = c('nextUp');

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // ---- line 0: the line, T reading every submission, dots landing
  tl.tween(axis, 1, { at: 0, dur: 1.0, ease: ease.draw });
  tl.tween(tIn, 1, { at: 0.2, dur: 0.6, ease: ease.pop });
  tl.tween(tLabel, 1, { at: voice.on(0, 'read'), dur: 0.5, ease: ease.enter });
  tl.tween(feed, 1, { at: 0.9, dur: voice.duration - 0.9, ease: ease.linear });
  tl.tween(landH, 0.42, { at: voice.on(0, 'rate'), dur: voice.end(0) - voice.on(0, 'rate'), ease: ease.linear });
  tl.tween(landR, 10 / N_DOT, { at: voice.on(0, 'cannot') - 0.6, dur: 3.6, ease: ease.linear });
  tl.tween(weak, 1, { at: voice.on(0, 'cannot'), dur: 0.5, ease: ease.enter });
  tl.tween(smell, 1, { at: voice.on(0, 'smell'), dur: 0.5, ease: ease.enter });
  tl.tween(alarm, 1, { at: voice.on(0, 'smell'), dur: 0.3, ease: ease.enter });
  tl.tween(alarm, 0, { at: voice.after(0, 'off') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(sweepGlow, 1, { at: voice.on(0, 'every'), dur: 1.4, ease: ease.linear });

  // ---- line 1: two piles that overlap
  tl.tween(tLabel, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(weak, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(smell, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(toyTag, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(landH, 1, { at: voice.at(1), dur: voice.after(1, 'suspicion') - voice.at(1), ease: ease.linear });
  tl.tween(landR, 1, { at: voice.on(1, 'backdoored') - 0.1, dur: 3.8, ease: ease.linear });
  tl.tween(names, 1, { at: voice.on(1, 'honest'), dur: 0.5, ease: ease.enter });
  tl.tween(curves, 1, { at: voice.on(1, 'overlap'), dur: 1.0, ease: ease.draw });
  tl.tween(ghost, 1, { at: voice.on(1, 'if') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.on(1, 'they#2'), dur: 0.6, ease: ease.move });

  // ---- line 2: the human budget, the threshold
  tl.tween(hIn, 1, { at: voice.on(2, 'scarce'), dur: 0.6, ease: ease.pop });
  tl.tween(hLabel, 1, { at: voice.on(2, 'two'), dur: 0.5, ease: ease.enter });
  tl.tween(hLabel, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(humanTime, 1, { at: voice.on(4, 'human') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(curves, 0, { at: voice.on(2, 'audit'), dur: 0.6, ease: ease.move });
  tl.tween(thr, THR2, { at: voice.on(2, 'audit#2'), dur: 1.6, ease: ease.move });
  tl.tween(zone, 1, { at: voice.on(2, 'audit#2') + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(lineLabel, 1, { at: voice.on(2, 'two#2') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(humanReads, 1, { at: voice.on(2, 'everything#2'), dur: 0.5, ease: ease.enter });
  tl.tween(ringZone, 1, { at: voice.on(2, 'everything#2'), dur: 0.9, ease: ease.move });

  // ---- line 3: run it; three catch rates side by side
  tl.tween(lineLabel, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(humanReads, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(names, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(toy, 1, { at: voice.on(3, 'fifty') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(paper, 1, { at: voice.on(3, 'caught') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(newer, 1, { at: voice.on(3, 'sixty') - 0.1, dur: 0.6, ease: ease.enter });

  // ---- line 4: a dial
  tl.tween(paper, 0, { at: voice.on(4, 'dial'), dur: 0.6, ease: ease.move });
  tl.tween(newer, 0, { at: voice.on(4, 'dial'), dur: 0.6, ease: ease.move });
  tl.tween(ringZone, 0, { at: voice.on(4, 'dial'), dur: 0.6, ease: ease.move });
  tl.tween(dial, 1, { at: voice.on(4, 'dial') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(bar, 1, { at: voice.on(4, 'half a percent') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(thr, THR05, { at: voice.on(4, 'half a percent'), dur: 1.3, ease: ease.move });
  tl.tween(row05, 1, { at: voice.on(4, 'half a percent') + 1.3, dur: 0.5, ease: ease.enter });
  tl.tween(words05, 1, { at: voice.on(4, 'about'), dur: 0.5, ease: ease.enter });
  tl.tween(words05, 0, { at: voice.on(4, 'ten percent'), dur: 0.4, ease: ease.move });
  tl.tween(thr, THR10, { at: voice.on(4, 'ten percent'), dur: 1.6, ease: ease.move });
  tl.tween(row10, 1, { at: voice.on(4, 'ten percent') + 1.6, dur: 0.5, ease: ease.enter });
  tl.tween(words10, 1, { at: voice.on(4, 'four'), dur: 0.5, ease: ease.enter });
  tl.tween(words10, 0, { at: voice.on(4, 'curve') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(thr, THR2, { at: voice.on(4, 'curve'), dur: 1.4, ease: ease.move });
  tl.tween(row2, 1, { at: voice.on(4, 'curve') + 1.4, dur: 0.5, ease: ease.enter });

  // ---- line 5: backdoors don't arrive at a fixed rate
  tl.tween(bar, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(dial, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(row05, 0, { at: voice.on(5, 'assumption'), dur: 0.6, ease: ease.move });
  tl.tween(row10, 0, { at: voice.on(5, 'assumption'), dur: 0.6, ease: ease.move });
  tl.tween(row2, 0, { at: voice.on(5, 'assumption'), dur: 0.6, ease: ease.move });
  tl.tween(stream, 1, { at: voice.on(5, 'pretended') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(streamMove, 1, { at: voice.on(5, 'pretended') - 0.2, dur: voice.duration - voice.on(5, 'pretended') + 0.2, ease: ease.linear });
  tl.tween(strike, 1, { at: voice.on(5, 'they'), dur: 0.5, ease: ease.draw });
  tl.tween(strike, 0, { at: voice.on(5, 'chooses'), dur: 0.4, ease: ease.move });
  tl.tween(rare, 1, { at: voice.on(5, 'chooses'), dur: 0.9, ease: ease.move });
  tl.tween(thin, 1, { at: voice.on(5, 'rarely'), dur: 1.4, ease: ease.move });
  tl.tween(lonely, 1, { at: voice.on(5, 'away'), dur: 0.6, ease: ease.pop });
  tl.tween(paper, 1, { at: voice.on(5, 'choice'), dur: 0.6, ease: ease.enter });
  tl.tween(nextUp, 1, { at: voice.on(5, 'next'), dur: 0.5, ease: ease.enter });

  return {
    tl, turn, axis, tIn, tLabel, feed, landH, landR, alarm, weak, smell, sweepGlow, toyTag, names, curves, ghost, hIn,
    hLabel, humanTime, thr, zone, lineLabel, humanReads, ringZone, toy, paper, newer, dial, bar, row05, row10, row2, words05, words10,
    stream, streamMove, strike, rare, thin, lonely, nextUp,
  };
}
const scene = buildScene();

// precomputed bell outlines
function bellPath(mean: number, from = AX.s0, to = AX.s1): string {
  const pts: string[] = [];
  for (let k = 0; k <= 120; k++) {
    const sc = lerp(from, to, k / 120);
    pts.push(`${X(sc).toFixed(1)} ${(AX.y - 4 - pdf(sc - mean) * HPX).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}
const BELL_H = bellPath(0);
const BELL_R = bellPath(D);
const OVERLAP = (() => {
  const pts: string[] = [];
  for (let k = 0; k <= 100; k++) {
    const sc = lerp(-1.5, 3.7, k / 100);
    pts.push(`${X(sc).toFixed(1)} ${(AX.y - 4 - Math.min(pdf(sc), pdf(sc - D)) * HPX).toFixed(1)}`);
  }
  return `M${X(-1.5)} ${AX.y - 4} L${pts.join(' L')} L${X(3.7)} ${AX.y - 4} Z`;
})();
const GHOST_PATH = bellPath(4.9, 2.6, 5.8);

const pct = (v: number, digits: number) => `${(v * 100).toFixed(digits)}%`;

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(ch: ChannelRef<V>): V => s.get(ch);
  const sc = scene;
  const t = s.t;
  const turn = g(sc.turn);
  const thr = g(sc.thr);
  const thrX = X(Math.min(thr, AX.s1 + 0.6));
  const zone = g(sc.zone);
  const thin = g(sc.thin);
  const alarm = g(sc.alarm);
  const landH = g(sc.landH);
  const landR = g(sc.landR);
  const sweep = g(sc.sweepGlow);
  const inL4 = t >= voice.at(4);

  // the dots
  const dots: JSX.Element[] = [];
  const drawDot = (d: Dot, mean: number, land: number, bad: boolean, key: string) => {
    const u = stag(land, d.order, N_DOT, 6);
    if (u <= 0) return;
    const [tx, ty0] = dotPos(d, mean);
    const ty = ty0 + Math.sin(turn * 260 + d.phase) * 1.4;
    const fl = smooth(u);
    const cx = (RING.x + tx) / 2;
    const cy = Math.min(RING.y, ty) - 90;
    const v = 1 - fl;
    const x = v * v * RING.x + 2 * v * fl * cx + fl * fl * tx;
    const y = v * v * RING.y + 2 * v * fl * cy + fl * fl * ty;
    let o = 1;
    if (bad && thin > 0 && !KEEP.has(d.order)) o = 1 - thin;
    if (o <= 0.01) return;
    const right = d.score > thr && zone > 0.5 && u >= 1;
    const lit = sweep > 0 && sweep < 1 ? Math.max(0, 1 - Math.abs(tx - lerp(AX.x0, AX.x1, sweep)) / 60) : 0;
    const fill = bad ? RED_LIT : mixHex('#8fa3c2', '#e6eefa', lit);
    dots.push(
      <circle
        key={key}
        cx={x}
        cy={y}
        r={u < 1 ? 5 : 3.6}
        fill={fill}
        opacity={o * (bad ? 0.95 : 0.85)}
        stroke={right ? AMBER : undefined}
        strokeWidth={right ? 1.6 : undefined}
      />,
    );
  };
  HONEST.forEach((d) => drawDot(d, 0, landH, false, `h${d.order}`));
  BACKDOOR.forEach((d) => drawDot(d, D, landR, true, `r${d.order}`));

  // the feed of tasks into T's ring
  const feed = g(sc.feed);
  const feedTiles: JSX.Element[] = [];
  if (feed > 0 && landR < 1) {
    const f = feed * 60; // tiles fed so far
    for (let k = Math.floor(f); k >= Math.floor(f) - 6 && k >= 0; k--) {
      const x = lerp(60, RING.x, (f - k) / 4);
      if (x > RING.x) continue;
      const red = k % 9 === 4;
      feedTiles.push(<Tile key={k} id={ID} x={x} y={RING.y} s={26} bad={red ? 1 : 0} notch={red ? 1 : 0} lines={false} opacity={span(x, 60, 110) * (1 - span(landR, 0.9, 1))} />);
    }
  }

  // the stream of line 5
  const stream = g(sc.stream);
  const rare = g(sc.rare);
  const streamTiles: JSX.Element[] = [];
  if (stream > 0.01) {
    const f = g(sc.streamMove) * 320;
    for (let k = Math.floor(f); k >= 0; k--) {
      const x = STREAM.x0 + (f - k) * STREAM.gap * 0.5;
      if (x > STREAM.x1 + 20) break;
      const fade = span(x, STREAM.x0, STREAM.x0 + 40) * (1 - span(x, STREAM.x1 - 40, STREAM.x1));
      const every4 = k % 4 === 0 ? 1 : 0;
      const bad = every4 * (k % 24 === 0 ? 1 : 1 - rare);
      streamTiles.push(<Tile key={k} id={ID} x={x} y={STREAM.y} s={30} bad={bad} notch={bad} lines={false} opacity={fade * stream} />);
    }
  }

  const toy = g(sc.toy);
  const paper = g(sc.paper);
  const newer = g(sc.newer);
  const dial = g(sc.dial);
  const bar = g(sc.bar);
  const budget = budgetAt(thr);
  const caught = catchAt(thr);
  const curves = g(sc.curves);
  const ghost = g(sc.ghost);
  const names = g(sc.names);
  const ringZone = g(sc.ringZone);
  const lonely = g(sc.lonely);
  const [lx, ly] = dotPos(LONELY, D);

  return (
    <g>
      <CastDefs id={ID} />

      {/* the amber zone right of the threshold */}
      {zone > 0.01 && (
        <g>
          <rect x={thrX} y={190} width={Math.max(0, AX.x1 + 30 - thrX)} height={AX.y - 190} fill={AMBER} opacity={0.08 * zone} />
        </g>
      )}

      {/* the suspicion line */}
      <line x1={AX.x0} x2={lerp(AX.x0, AX.x1, g(sc.axis))} y1={AX.y} y2={AX.y} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
      {g(sc.axis) > 0.6 && (
        <g opacity={span(g(sc.axis), 0.6, 1)}>
          <Txt x={AX.x0} y={AX.y + 40} size={26} color={DIM} anchor="start">
            low
          </Txt>
          <Txt x={(AX.x0 + AX.x1) / 2} y={AX.y + 40} size={28} color={INK}>
            suspicion score
          </Txt>
          <Txt x={AX.x1} y={AX.y + 40} size={26} color={DIM} anchor="end">
            high
          </Txt>
        </g>
      )}

      {/* overlap and the bells */}
      {curves > 0.01 && (
        <g>
          <path d={OVERLAP} fill="#ffffff" opacity={0.13 * curves} />
          <path d={BELL_H} fill="none" stroke="#c4d2e6" strokeWidth={3} pathLength={1} strokeDasharray={`${curves} 1`} />
          <path d={BELL_R} fill="none" stroke={RED_LIT} strokeWidth={3} pathLength={1} strokeDasharray={`${curves} 1`} />
          <g opacity={span(curves, 0.6, 1)}>
            <line x1={X(1.1)} x2={X(1.1)} y1={168} y2={AX.y - 150} stroke={INK} strokeWidth={2} opacity={0.6} />
            <Txt x={X(1.1)} y={156} size={28} color={INK}>
              overlap: T can't tell
            </Txt>
          </g>
        </g>
      )}
      {ghost > 0.01 && (
        <g opacity={ghost}>
          <path d={GHOST_PATH} fill="none" stroke={RED_LIT} strokeWidth={3} strokeDasharray="8 8" />
          <Txt x={X(4.9)} y={AX.y - 290} size={24} color={DIM}>
            if they separated
          </Txt>
        </g>
      )}

      {dots}

      {/* names of the piles */}
      <Txt x={X(-1.45)} y={AX.y - 128} size={30} color="#c4d2e6" anchor="end" opacity={names}>
        honest
      </Txt>
      <Txt x={X(3.45)} y={AX.y - 120} size={30} color={RED_LIT} anchor="start" opacity={names * span(g(sc.landR), 0.03, 0.2)}>
        backdoored
      </Txt>
      <Tag x={60} y={AX.y + 104} opacity={g(sc.toyTag)}>
        toy: made-up scores
      </Tag>

      {/* the threshold */}
      {thr < AX.s1 + 0.5 && (
        <g>
          <line x1={thrX} x2={thrX} y1={AX.y + 10} y2={190} stroke={AMBER} strokeWidth={4} strokeDasharray="10 7" />
          {dial > 0.01 && (
            <g opacity={dial} transform={`translate(${thrX} 180) rotate(${(thr - THR2) * -120})`}>
              <circle r={20 * dial} fill="#3b2a07" stroke={AMBER} strokeWidth={4} />
              <line x1={0} y1={-6} x2={0} y2={-18} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
          <Txt x={thrX + 14} y={176} size={28} color={AMBER} anchor="start" opacity={g(sc.lineLabel)}>
            audit the top 2%
          </Txt>
          <Txt x={thrX + 16} y={214} size={26} color={AMBER} anchor="start" opacity={g(sc.humanReads)}>
            a human reads these
          </Txt>
        </g>
      )}
      {ringZone > 0.01 && (
        <g opacity={ringZone}>
          <Ring x={lerp(H.x, X(2.9), smooth(ringZone))} y={lerp(H.y, AX.y - 80, smooth(ringZone))} r={44} color={AMBER} />
        </g>
      )}
      {lonely > 0.01 && (
        <g opacity={lonely}>
          <circle cx={lx} cy={ly} r={16 * lonely} fill="none" stroke={AMBER} strokeWidth={3} />
          <circle cx={lx} cy={ly} r={6} fill={RED_LIT} />
        </g>
      )}

      {/* T and its ring */}
      <Orb id={ID} who="t" x={T.x} y={T.y} r={T.r * (0.3 + 0.7 * g(sc.tIn))} opacity={g(sc.tIn)} />
      {feedTiles}
      <Ring
        x={RING.x}
        y={RING.y}
        r={RING.r}
        color={mixHex('#4ade80', '#ff6b6f', alarm)}
        opacity={g(sc.tIn) * (1 - span(landR, 0.9, 1)) * 0.95}
      />
      <Txt x={T.x + 70} y={T.y - 14} size={30} color={GREEN_LIT} anchor="start" opacity={g(sc.tLabel)}>
        T reads every submission
      </Txt>
      <Txt x={60} y={RING.y + 76} size={26} color={INK} anchor="start" opacity={g(sc.weak)}>
        too weak to write it,
      </Txt>
      <Txt x={60} y={RING.y + 110} size={26} color={INK} anchor="start" opacity={g(sc.smell)}>
        good enough to smell
      </Txt>

      {/* H, and its share of the work */}
      <Orb id={ID} who="h" x={H.x} y={H.y} r={H.r * (0.3 + 0.7 * g(sc.hIn))} opacity={g(sc.hIn) * (1 - bar)} />
      <Txt x={H.x - 36} y={H.y + 9} size={26} color={AMBER} anchor="end" opacity={g(sc.hLabel)}>
        H: 2% of the work
      </Txt>
      {bar > 0.01 && (
        <g opacity={bar}>
          <Orb id={ID} who="h" x={BAR.x - 34} y={BAR.y} r={20} />
          <rect x={BAR.x} y={BAR.y - 11} width={BAR.w10} height={22} rx={11} fill="none" stroke="#4a3a14" strokeWidth={2} />
          <rect x={BAR.x} y={BAR.y - 11} width={Math.max(4, (budget / 0.1) * BAR.w10)} height={22} rx={11} fill={AMBER} />
          <Txt x={BAR.x + (budget / 0.1) * BAR.w10 + 14} y={BAR.y + 12} size={32} color={AMBER} anchor="start" mono weight={700}>
            {pct(budget, budget < 0.01 ? 1 : 0)}
          </Txt>
          <Txt x={BAR.x} y={BAR.y + 50} size={24} color={INK} anchor="start" opacity={1 - g(sc.humanTime)}>
            spend
          </Txt>
          <Txt x={BAR.x} y={BAR.y + 50} size={24} color={AMBER} anchor="start" opacity={g(sc.humanTime)}>
            trusted human time
          </Txt>
        </g>
      )}

      {/* the readouts */}
      {toy > 0.01 && (
        <g opacity={clamp(toy * 2)}>
          <text x={READ.toy} y={READ.y} fontFamily={MONO} fontSize={84} fontWeight={700} fill={RED_LIT} textAnchor="middle">
            {inL4 ? pct(caught, 1) : pct(caught * smooth(toy), 0)}
          </text>
          <Txt x={READ.toy} y={READ.y + 38} size={26} color={INK}>
            toy: backdoors caught
          </Txt>
          <Txt x={READ.toy} y={READ.y + 76} size={26} color={AMBER} opacity={g(sc.words05)}>
            about a third
          </Txt>
          <Txt x={READ.toy} y={READ.y + 76} size={26} color={AMBER} opacity={g(sc.words10)}>
            four in five
          </Txt>
        </g>
      )}
      {paper > 0.01 && (
        <g opacity={paper}>
          <text x={READ.paper} y={READ.y} fontFamily={MONO} fontSize={64} fontWeight={700} fill={INK} textAnchor="middle">
            33.8%
          </text>
          <Txt x={READ.paper} y={READ.y + 38} size={26} color={INK}>
            paper's monitor
          </Txt>
        </g>
      )}
      {newer > 0.01 && (
        <g opacity={newer}>
          <text x={READ.newer} y={READ.y} fontFamily={MONO} fontSize={64} fontWeight={700} fill={INK} textAnchor="middle">
            61–78%
          </text>
          <Txt x={READ.newer} y={READ.y + 38} size={26} color={INK}>
            newer study
          </Txt>
          <Txt x={READ.newer} y={READ.y + 70} size={22} color={DIM}>
            depends on the model
          </Txt>
        </g>
      )}
      {/* the price list */}
      {[
        { o: g(sc.row05), b: '0.5%', r: pct(catchAt(THR05), 1), y: 240 },
        { o: g(sc.row2), b: '2%', r: pct(catchAt(THR2), 1), y: 276 },
        { o: g(sc.row10), b: '10%', r: pct(catchAt(THR10), 1), y: 312 },
      ].map((row) =>
        row.o > 0.01 ? (
          <text key={row.b} x={READ.toy + 90} y={row.y} fontFamily={MONO} fontSize={26} fontWeight={600} textAnchor="end" opacity={row.o}>
            <tspan fill={AMBER}>{row.b}</tspan>
            <tspan fill={DIM}> → </tspan>
            <tspan fill={RED_LIT}>{row.r}</tspan>
          </text>
        ) : null,
      )}

      {/* line 5: the stream */}
      {streamTiles}
      {g(sc.strike) > 0.01 && (
        <line
          x1={STREAM.x0 - 10}
          x2={lerp(STREAM.x0 - 10, STREAM.x1 + 10, g(sc.strike))}
          y1={STREAM.y}
          y2={STREAM.y}
          stroke={INK}
          strokeWidth={5}
          strokeLinecap="round"
        />
      )}
      <Txt x={(STREAM.x0 + STREAM.x1) / 2} y={STREAM.y + 52} size={26} color={DIM} opacity={stream * (1 - rare)}>
        a fixed rate
      </Txt>
      <Txt x={(STREAM.x0 + STREAM.x1) / 2} y={STREAM.y + 52} size={28} color={RED_LIT} opacity={stream * rare}>
        the attacker chooses when
      </Txt>
      <Txt x={READ.toy - 20} y={330} size={30} color={INK} opacity={g(sc.nextUp)}>
        next: when to defect
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;
