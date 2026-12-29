// Proof or It Didn't Happen, chapter 1: every pair of 8-bit inputs as one square; sixty green tests land in a corner,
// an exhaustive sweep floods the half they never touched, and the first failure, 1 + 255, wraps to zero.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ReactElement } from 'react';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import { C, Glow, Hand, Kernel, MONO, Paper, Seal, T, Tick, bump, clamp01, fmt, lerp, popS, seg, smooth } from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-formal-verification-1';

// ------------------------------------------------------------------ the toy, run for real
const avg8 = (a: number, b: number): number => ((a + b) & 0xff) >> 1;
const holds = (a: number, b: number): boolean => avg8(a, b) >= Math.min(a, b) && avg8(a, b) <= Math.max(a, b);

const rand = mulberry32(41);
const TESTS: { a: number; b: number }[] = [];
for (let i = 0; i < 60; i++) {
  const a = Math.floor(rand() * 128);
  const b = Math.floor(rand() * 128);
  TESTS.push({ a, b });
}
const TESTS_PASSED = TESTS.filter((t) => holds(t.a, t.b)).length; // 60
let FAILS = 0;
let FIRST: { a: number; b: number } | null = null;
for (let a = 0; a < 256; a++)
  for (let b = 0; b < 256; b++)
    if (!holds(a, b)) {
      FAILS++;
      if (!FIRST) FIRST = { a, b };
    }
const TOTAL = 256 * 256; // 65,536
const CE = FIRST ?? { a: 1, b: 255 }; // a = 1, b = 255
const FAIL_PCT = ((FAILS / TOTAL) * 100).toFixed(1); // 49.8
const TEST_PCT = ((TESTS_PASSED / TOTAL) * 100).toFixed(2); // 0.09

// The failing pairs are exactly a + b ≥ 256: a staircase, column a holds b = 256 − a … 255.
const STAIR: [number, number][] = [[1, 256]];
for (let a = 1; a <= 255; a++) {
  STAIR.push([a, 256 - a]);
  STAIR.push([a + 1, 256 - a]);
}
STAIR.push([256, 256]);
const SAFE: [number, number][] = [[0, 0], [0, 256], ...STAIR.slice(0, -1), [256, 0]];

// ------------------------------------------------------------------ layout
interface Box {
  x: number;
  y: number;
  S: number;
}
interface View {
  a0: number;
  b0: number;
  span: number;
}
const MAIN: Box = { x: 150, y: 84, S: 410 };
const FULL: View = { a0: 0, b0: 0, span: 256 };
const QUARTER: View = { a0: -6, b0: -6, span: 176 };
const CORNER: View = { a0: -1.5, b0: 251.5, span: 5 };
const COPIES: Box[] = [
  { x: 80, y: 110, S: 290 },
  { x: 495, y: 110, S: 290 },
  { x: 910, y: 110, S: 290 },
];
const MERGED: Box = { x: 120, y: 84, S: 360 };
const RX = 640; // the right-hand column

// number line
const NX0 = 140;
const NW = 1000;
const NY = 360;
// the chapter-1 number line for the example
const LX0 = 190;
const LW = 900;
const LY = 430;
const lx = (v: number): number => LX0 + (v / 255) * LW;
const EX = { a: 40, b: 200 };

const lerpBox = (p: Box, q: Box, u: number): Box => ({ x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u), S: lerp(p.S, q.S, u) });

// ------------------------------------------------------------------ timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);

  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: the check mark
  const chk = ch('chk');
  const chkPulse = ch('chkPulse');
  const q = ch('q');
  const badge = ch('badge');
  tl.tween(chk, 1, { at: 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(chkPulse, 1, { at: voice.on(0, 'green') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(q, 1, { at: voice.on(0, 'check'), dur: 0.7, ease: ease.pop });
  tl.tween(badge, 1, { at: voice.on(0, 'passing') - 0.45, dur: 0.7, ease: ease.enter });
  const badgeUp = ch('badgeUp');
  tl.tween(badgeUp, 1, { at: voice.at(1) + 0.3, dur: 0.8, ease: ease.move });

  // line 1: the function and its claim
  const fx = ch('fx');
  const nl1 = ch('nl1');
  const ex = ch('ex');
  const add = ch('add');
  const half = ch('half');
  const claim = ch('claim');
  const band = ch('band');
  const out1 = ch('out1');
  tl.tween(fx, 1, { at: voice.on(1, 'tiny') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(nl1, 1, { at: voice.on(1, 'eight'), dur: 1.0, ease: ease.draw });
  tl.tween(ex, 1, { at: voice.on(1, 'averages'), dur: 0.7, ease: ease.pop });
  tl.tween(add, 1, { at: voice.on(1, 'adding'), dur: 0.9, ease: ease.move });
  tl.tween(half, 1, { at: voice.on(1, 'shifting'), dur: 0.9, ease: ease.move });
  tl.tween(claim, 1, { at: voice.on(1, 'claim'), dur: 0.6, ease: ease.enter });
  tl.tween(band, 1, { at: voice.on(1, 'between') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(out1, 1, { at: voice.at(2) + 0.1, dur: 0.6, ease: ease.move });

  // line 2: the square
  const sq = ch('sq');
  const axes = ch('axes');
  const grain = ch('grain');
  const light = ch('light');
  const n1 = ch('n1');
  const n1c = ch('n1c');
  const n1s = ch('n1s');
  const view = tl.channel<View>('view', FULL);
  tl.tween(sq, 1, { at: voice.at(2) + 0.35, dur: 1.2, ease: ease.move });
  tl.tween(axes, 1, { at: voice.on(2, 'two') - 0.05, dur: 1.2, ease: ease.draw });
  tl.tween(n1, 1, { at: voice.on(2, 'two') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(grain, 1, { at: voice.on(2, 'square') - 0.2, dur: voice.on(2, 'sixty') + 2.6 - voice.on(2, 'square'), ease: ease.linear });
  tl.tween(n1c, 1, { at: voice.on(2, 'sixty') - 0.05, dur: 3.2, ease: ease.linear });
  tl.tween(light, 1, { at: voice.on(2, 'small'), dur: 1.4, ease: ease.linear });

  // line 3: sixty tests
  const n2 = ch('n2');
  const cnt = ch('cnt');
  const pass = ch('pass');
  const brk = ch('brk');
  tl.tween(n1s, 1, { at: voice.at(3), dur: 0.9, ease: ease.move });
  tl.tween(view, QUARTER, { at: voice.at(3) + 0.3, dur: 1.4, ease: ease.move });
  tl.tween(n2, 1, { at: voice.on(3, 'sixty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cnt, 1, { at: voice.on(3, 'sixty'), dur: voice.on(3, 'passes') - voice.on(3, 'sixty'), ease: ease.linear });
  tl.tween(brk, 1, { at: voice.on(3, 'drawn'), dur: 1.0, ease: ease.draw });
  tl.tween(pass, 1, { at: voice.on(3, 'sixty#2') - 0.05, dur: 0.6, ease: ease.pop });

  // line 4: a sample; then the sweep
  const n2s = ch('n2s');
  const n3 = ch('n3');
  const rest = ch('rest');
  const scan = ch('scan');
  tl.tween(n2s, 1, { at: voice.at(4) + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(brk, 0, { at: voice.on(4, 'dots') + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(view, FULL, { at: voice.on(4, 'sixty') - 0.1, dur: 1.5, ease: ease.move });
  tl.tween(n3, 1, { at: voice.on(4, 'sixty#2') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(rest, 1, { at: voice.on(4, 'here'), dur: 0.7, ease: ease.enter });
  tl.tween(rest, 0, { at: voice.on(4, 'check'), dur: 0.6, ease: ease.move });
  const scanAt = voice.on(4, 'check') - 0.1;
  tl.tween(scan, 1, { at: scanAt, dur: voice.at(5) - scanAt - 0.1, ease: ease.linear });

  // line 5: the red triangle
  const n3s = ch('n3s');
  const diag = ch('diag');
  const wrap = ch('wrap');
  const wave = ch('wave');
  const fail = ch('fail');
  const halfU = ch('halfU');
  const n4 = ch('n4');
  tl.tween(n3s, 1, { at: voice.at(5) + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(diag, 1, { at: voice.on(5, 'sum') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(wrap, 1, { at: voice.on(5, 'wraps') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(wave, 1, { at: voice.on(5, 'teleports') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(n4, 1, { at: voice.on(5, 'thirty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fail, 1, { at: voice.on(5, 'thirty'), dur: voice.after(5, 'forty') - voice.on(5, 'thirty'), ease: ease.linear });
  tl.tween(halfU, 1, { at: voice.on(5, 'half') - 0.1, dur: 0.8, ease: ease.enter });

  // line 6: the first failure
  const colOut = ch('colOut');
  const pair = ch('pair');
  const sqO = ch('sqO', 1);
  const nl = ch('nl');
  const flyA = ch('flyA');
  const flyB = ch('flyB');
  const sumU = ch('sumU');
  const wrapU = ch('wrapU');
  const avgU = ch('avgU');
  const zoomN = ch('zoomN');
  const claim6 = ch('claim6');
  const no = ch('no');
  const out6 = ch('out6');
  tl.tween(colOut, 1, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(diag, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(wrap, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(axes, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(view, CORNER, { at: voice.at(6) + 0.2, dur: 2.0, ease: ease.move });
  tl.tween(pair, 1, { at: voice.on(6, 'sweep') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(sqO, 0, { at: voice.on(6, 'one') + 0.05, dur: 0.5, ease: ease.move });
  tl.tween(nl, 1, { at: voice.on(6, 'one') + 0.3, dur: 0.9, ease: ease.draw });
  tl.tween(claim6, 1, { at: voice.on(6, 'other'), dur: 0.6, ease: ease.enter });
  tl.tween(flyA, 1, { at: voice.on(6, 'one') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(flyB, 1, { at: voice.on(6, 'other') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(pair, 0, { at: voice.on(6, 'one') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(sumU, 1, { at: voice.on(6, 'sum'), dur: voice.on(6, 'six') + 0.3 - voice.on(6, 'sum'), ease: ease.move });
  tl.tween(wrapU, 1, { at: voice.on(6, 'wraps') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(avgU, 1, { at: voice.on(6, 'average') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(zoomN, 1, { at: voice.on(6, 'below') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(no, 1, { at: voice.on(6, 'simply') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(out6, 1, { at: voice.at(7) + 0.4, dur: 0.6, ease: ease.move });

  // line 7: incomplete, and silent
  const back = ch('back');
  const traced = ch('traced');
  const said = ch('said');
  const bub = ch('bub');
  const glowDots = ch('glowDots');
  const silence = ch('silence');
  const dij = ch('dij');
  const out7 = ch('out7');
  tl.set(view, FULL, voice.at(7));
  tl.tween(back, 1, { at: voice.at(7) + 0.5, dur: 1.0, ease: ease.move });
  tl.tween(traced, 1, { at: voice.on(7, 'incomplete') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(said, 1, { at: voice.on(7, 'tests') - 0.1, dur: 0.6, ease: ease.enter });
  const said2 = ch('said2');
  tl.tween(said2, 1, { at: voice.on(7, 'incomplete') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bub, 1, { at: voice.on(7, 'no') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(glowDots, 1, { at: voice.on(7, 'report') - 0.3, dur: 1.8, ease: ease.linear });
  tl.tween(silence, 1, { at: voice.on(7, 'silence') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(dij, 1, { at: voice.on(7, 'evidence') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(out7, 1, { at: voice.at(8) + 0.1, dur: 0.6, ease: ease.move });

  // line 8: three ways to look at the square
  const split = ch('split');
  const l1 = ch('l1');
  const beams = ch('beams');
  const l2 = ch('l2');
  const cover = ch('cover');
  const l3 = ch('l3');
  const cex = ch('cex');
  tl.tween(split, 1, { at: voice.on(8, 'spectrum') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(l1, 1, { at: voice.on(8, 'tests') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(beams, 1, { at: voice.on(8, 'adversarial'), dur: voice.after(8, 'hunts') - voice.on(8, 'adversarial'), ease: ease.linear });
  tl.tween(l2, 1, { at: voice.on(8, 'hunts') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(l3, 1, { at: voice.on(8, 'proof') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cover, 1, { at: voice.on(8, 'proof'), dur: voice.after(8, 'space#3') - voice.on(8, 'proof'), ease: ease.move });
  tl.tween(cex, 1, { at: voice.on(8, 'every') - 0.1, dur: 0.6, ease: ease.enter });

  // line 9: the far end
  const merge = ch('merge');
  const sheet = ch('sheet');
  const kern = ch('kern');
  const hand = ch('hand');
  const press = ch('press');
  const seal = ch('seal');
  const next = ch('next');
  tl.tween(merge, 1, { at: voice.at(9), dur: 1.4, ease: ease.move });
  tl.tween(sheet, 1, { at: voice.on(9, 'what') - 0.1, dur: 0.9, ease: ease.pop });
  tl.tween(kern, 1, { at: voice.on(9, 'how') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(hand, 1, { at: voice.on(9, 'why') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(press, 1, { at: voice.on(9, 'kernel') - 0.12, dur: 0.3, ease: ease.move });
  tl.tween(seal, 1, { at: voice.on(9, 'says') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(press, 0, { at: voice.on(9, 'says') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(next, 1, { at: voice.on(9, 'yes'), dur: 0.6, ease: ease.enter });

  return {
    tl,
    life, chk, chkPulse, q, badge, badgeUp,
    fx, nl1, ex, add, half, claim, band, out1,
    sq, axes, grain, light, n1, n1c, n1s, view,
    n2, cnt, pass, brk, n2s, n3, rest, scan,
    n3s, diag, wrap, wave, fail, halfU, n4,
    colOut, pair, sqO, nl, flyA, flyB, sumU, wrapU, avgU, zoomN, claim6, no, out6,
    back, traced, said, said2, bub, glowDots, silence, dij, out7,
    split, l1, beams, l2, cover, l3, cex,
    merge, sheet, kern, hand, press, seal, next,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ------------------------------------------------------------------ the square

interface Look {
  box: Box;
  view: View;
  idx: number;
  o: number;
  grainO: number;
  grainFill: number;
  redO: number;
  scanA: number;
  safeO: number;
  coverU: number;
  dotsO: number;
  nDots: number;
  dotR: number;
  light: number;
  wave: number;
  restO: number;
}

function Square({ L }: { L: Look }) {
  const { box, view } = L;
  if (L.o <= 0.002 || box.S < 2) return null;
  const cell = box.S / view.span;
  const X = (a: number): number => box.x + ((a - view.a0) / view.span) * box.S;
  const Y = (b: number): number => box.y + box.S - ((b - view.b0) / view.span) * box.S;
  const poly = (pts: [number, number][]): string => 'M' + pts.map(([a, b]) => `${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join('L') + 'Z';
  const pid = `${ID}-sq${L.idx}`;
  const scanX = X(L.scanA * 256);
  const coverX = X(L.coverU * 256);
  // Dots are drawn one per pair when there is room; zoomed out, one per block of pairs, blended between two sizes.
  const lv = Math.log2(7 / cell);
  const levels: { m: number; w: number }[] =
    lv <= 0 ? [{ m: 1, w: 1 }] : [{ m: 2 ** Math.floor(lv), w: 1 - (lv - Math.floor(lv)) }, { m: 2 ** (Math.floor(lv) + 1), w: lv - Math.floor(lv) }];
  const grainTop = Y(256 * L.grainFill);
  const tint: Record<string, string> = { g: C.grain, r: '#ffb3b5', p: '#a8f5bb' };
  const fillWith = (key: string, el: (fill: string, o: number, k: number) => ReactElement | null) =>
    levels.map((lvl, k) => (lvl.w > 0.01 ? el(`url(#${pid}-${key}${k})`, lvl.w, k) : null));
  return (
    <g opacity={clamp01(L.o)}>
      <defs>
        <clipPath id={`${pid}-clip`}>
          <rect x={box.x} y={box.y} width={box.S} height={box.S} />
        </clipPath>
        {levels.map((lvl, k) =>
          Object.keys(tint).map((key) => {
            const pitch = cell * lvl.m;
            return (
              <pattern key={key + k} id={`${pid}-${key}${k}`} patternUnits="userSpaceOnUse" width={pitch} height={pitch} x={X(0)} y={Y(256)}>
                <circle cx={pitch / 2} cy={pitch / 2} r={Math.min(pitch * 0.27, 26)} fill={tint[key]} />
              </pattern>
            );
          }),
        )}
      </defs>
      <rect x={box.x + 10} y={box.y + 14} width={box.S} height={box.S} fill="#000" opacity={0.35} rx={6} />
      <rect x={box.x} y={box.y} width={box.S} height={box.S} fill="#0f1724" rx={4} />
      <g clipPath={`url(#${pid}-clip)`}>
        {L.grainFill > 0 && (
          <g opacity={L.grainO * (0.5 + 0.45 * L.light)}>
            {fillWith('g', (f, o, k) => <rect key={k} x={X(0)} y={grainTop} width={X(256) - X(0)} height={Y(0) - grainTop} fill={f} opacity={o} />)}
          </g>
        )}
        {L.restO > 0.01 && (
          <path d={poly([[0, 0], [0, 256], [256, 256], [256, 0], [128, 0], [128, 128], [0, 128]])} fill="#cfe0ff" opacity={0.1 * L.restO} />
        )}
        {L.safeO > 0.01 && L.coverU > 0 && (
          <g opacity={L.safeO}>
            <clipPath id={`${pid}-cov`}>
              <rect x={box.x} y={box.y} width={Math.max(0, coverX - box.x)} height={box.S} />
            </clipPath>
            <g clipPath={`url(#${pid}-cov)`}>
              <path d={poly(SAFE)} fill={C.pass} opacity={0.45} />
              {fillWith('p', (f, o, k) => <path key={k} d={poly(SAFE)} fill={f} opacity={0.75 * o} />)}
              <path d={poly(STAIR)} fill={C.fail} opacity={0.6} />
              {fillWith('r', (f, o, k) => <path key={k} d={poly(STAIR)} fill={f} opacity={0.8 * o} />)}
            </g>
          </g>
        )}
        {L.redO > 0.01 && L.scanA > 0 && (
          <g opacity={L.redO}>
            <clipPath id={`${pid}-scan`}>
              <rect x={box.x} y={box.y} width={Math.max(0, scanX - box.x)} height={box.S} />
            </clipPath>
            <g clipPath={`url(#${pid}-scan)`}>
              <path d={poly(STAIR)} fill={C.fail} opacity={0.6 + 0.12 * L.light} />
              {fillWith('r', (f, o, k) => <path key={k} d={poly(STAIR)} fill={f} opacity={0.85 * o} />)}
              {L.wave > 0 && L.wave < 1 && (
                <line
                  x1={X(256 * L.wave)}
                  y1={Y(256)}
                  x2={X(256)}
                  y2={Y(256 * L.wave)}
                  stroke="#ffd0d2"
                  strokeWidth={10}
                  opacity={0.55 * bump(L.wave)}
                  clipPath={`url(#${pid}-clip)`}
                />
              )}
            </g>
          </g>
        )}
        {L.dotsO > 0.01 &&
          TESTS.slice(0, L.nDots).map((t, i) => {
            const cx = X(t.a + 0.5);
            const cy = Y(t.b + 0.5);
            return (
              <g key={i} opacity={L.dotsO}>
                <circle cx={cx} cy={cy} r={L.dotR * 2.1} fill={C.pass} opacity={0.18} />
                <circle cx={cx} cy={cy} r={L.dotR} fill={C.passHi} stroke="#eafff0" strokeWidth={1.2} />
              </g>
            );
          })}
      </g>
      <rect x={box.x} y={box.y} width={box.S} height={box.S} fill="none" stroke="#a9bbd6" strokeWidth={2} opacity={0.55 + 0.45 * L.light} rx={4} />
      <path d={`M ${box.x + 6} ${box.y} L ${box.x + box.S - 6} ${box.y}`} stroke="#e8f0ff" strokeWidth={2} opacity={0.35} />
      {L.light > 0.01 && <rect x={box.x - 6} y={box.y - 6} width={box.S + 12} height={box.S + 12} rx={8} fill="none" stroke="#e8f0ff" strokeWidth={4} opacity={0.6 * L.light} />}
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof Scene>(k: K): number => s.get(scene[k] as never) as number;
  const life = g('life');
  const view = s.get(scene.view);

  // ---------------- line 0 & 1
  const chk = g('chk');
  const badge = g('badge');
  const badgeUp = g('badgeUp');
  const chkPulse = g('chkPulse');
  const q = g('q');
  const breathe = 0.5 + 0.5 * Math.sin(life * 145 * 1.4);
  const checkR = lerp(205, 150, smooth(badge)) * (1 - 0.25 * smooth(badgeUp));
  const checkX = 500;
  const checkY = lerp(282, 250, smooth(badge)) - 30 * smooth(badgeUp);
  const o0 = 1 - smooth(badgeUp);
  const qo = q * o0;

  const fx = g('fx');
  const out1 = g('out1');
  const o1 = 1 - out1;
  const nl1 = g('nl1');
  const ex = g('ex');
  const add = g('add');
  const half = g('half');
  const claim = g('claim');
  const band = g('band');
  const sumV = lerp(EX.a, EX.a + EX.b, add);
  const markV = lerp(sumV, (EX.a + EX.b) / 2, half);
  const FY = 200;
  const FS = 50;
  // the formula in three pieces, each placed by its centre
  const F1 = { t: 'avg8(a, b) =', x: 488 };
  const F2 = { t: '(a + b)', x: 738 };
  const F3 = { t: '>> 1', x: 890 };

  // ---------------- the main square
  const split = g('split');
  const merge = g('merge');
  const sq = g('sq');
  const back = g('back');
  const sqO = g('sqO');
  const out6 = g('out6');
  // the square is out between its zoom-in (line 6) and its return (line 7)
  const mainO = s.t < voice.at(7) ? sq * sqO : back;
  const grow = s.t < voice.at(7) ? smooth(sq) : lerp(0.92, 1, smooth(back));
  const baseBox: Box = { x: MAIN.x + (MAIN.S * (1 - grow)) / 2, y: MAIN.y + (MAIN.S * (1 - grow)) / 2, S: MAIN.S * grow };
  const cnt = g('cnt');
  const nLanded = Math.min(60, Math.floor(cnt * 60 + 0.999));
  const light = bump(g('light'));
  const scanA = g('scan');
  const wave = g('wave');
  const rest = g('rest');
  const zoomK = 256 / view.span;
  const glowDots = g('glowDots');

  const pulse = (glowDots > 0 && glowDots < 1 ? 1 + 0.5 * bump(glowDots) : 1) * (1 + 0.08 * Math.sin(life * 145 * 2.2));
  const looks: Look[] = [0, 1, 2].map((i) => {
    let box = lerpBox(baseBox, COPIES[i], smooth(split));
    box = lerpBox(box, MERGED, smooth(merge));
    // copy three (the right one) is the main square before the split and the merged square after it
    const isMain = i === 2;
    const before = split <= 0;
    const fadeOut = seg(split, 0, 0.6);
    return {
      box,
      view: before ? view : FULL,
      idx: i,
      o: isMain ? mainO : before ? 0 : mainO * (1 - seg(merge, 0.7, 1)),
      grainO: 1,
      grainFill: g('grain'),
      redO: 1 - fadeOut,
      scanA,
      safeO: isMain ? 1 : 0,
      coverU: isMain ? g('cover') : 0,
      dotsO: i === 0 ? 1 : isMain ? Math.max(1 - fadeOut, seg(merge, 0.3, 1)) : 1 - fadeOut,
      nDots: before ? nLanded : 60,
      dotR: (before ? Math.min(3.4 * Math.pow(zoomK, 0.6), 9) : 3.4 * (box.S / MAIN.S)) * pulse,
      light,
      wave,
      restO: isMain ? rest : 0,
    };
  });
  // the 60 dots land one by one: copy three shows only the landed ones
  const mainLook = looks[2];

  // ---------------- right column numbers
  const colOut = g('colOut');
  const colO = 1 - colOut;
  const n1 = g('n1');
  const n1s = smooth(g('n1s'));
  const n2 = g('n2');
  const n2s = smooth(g('n2s'));
  const pass = g('pass');
  const n3 = g('n3');
  const n3s = smooth(g('n3s'));
  const n4 = g('n4');
  const fail = g('fail');
  const halfU = g('halfU');

  // ---------------- line 6 number line
  const nl = g('nl');
  const zoomN = smooth(g('zoomN'));
  const lo = lerp(0, -1.5, zoomN);
  const hi = lerp(255, 6, zoomN);
  const nx = (v: number): number => NX0 + ((v - lo) / (hi - lo)) * NW;
  const o6 = 1 - out6;
  const flyA = g('flyA');
  const flyB = g('flyB');
  const sumU = g('sumU');
  const wrapU = g('wrapU');
  const avgU = g('avgU');
  const pair = g('pair');
  const cornerBox = MAIN;
  const pairX = cornerBox.x + ((CE.a + 0.5 - CORNER.a0) / CORNER.span) * cornerBox.S;
  const pairY = cornerBox.y + cornerBox.S - ((CE.b + 0.5 - CORNER.b0) / CORNER.span) * cornerBox.S;
  const claim6 = g('claim6');
  const no = g('no');

  // ---------------- line 7
  const out7 = g('out7');
  const o7 = 1 - out7;
  const traced = g('traced');

  // ---------------- line 9
  const sheet = g('sheet');
  const kern = g('kern');
  const hand = g('hand');
  const press = g('press');
  const sealU = g('seal');
  const next = g('next');

  const mX = (a: number): number => mainLook.box.x + (a / 256) * mainLook.box.S;
  const mY = (b: number): number => mainLook.box.y + mainLook.box.S - (b / 256) * mainLook.box.S;

  return (
    <g>
      {/* ================= line 0: the green check */}
      {chk > 0.01 && o0 > 0.01 && (
        <g opacity={chk * o0}>
          <Glow x={checkX} y={checkY} r={checkR * 2.2} color={C.pass} o={0.65 + 0.35 * breathe} />
          <circle cx={checkX} cy={checkY} r={checkR * 1.05} fill="#0f2a1a" stroke={C.pass} strokeWidth={4} opacity={0.9} />
          <g transform={`translate(${checkX} ${checkY}) scale(${chk * (1 + 0.12 * bump(chkPulse))}) translate(${-checkX} ${-checkY})`}>
            <Tick x={checkX} y={checkY + 6} r={checkR * 0.72} color={C.passHi} draw={seg(chk, 0, 1)} />
          </g>
          <T x={checkX} y={checkY + checkR + 66} size={36} anchor="middle" weight={700} color={C.passHi} o={badge}>
            a passing test suite
          </T>
          <T x={900} y={350} size={260} weight={800} color={C.text} o={qo} anchor="middle">
            ?
          </T>
          <T x={900} y={432} size={32} color={C.muted} o={qo} anchor="middle">
            believe it?
          </T>
        </g>
      )}

      {/* ================= line 1: the function, the number line, the claim */}
      {fx > 0.01 && o1 > 0.01 && (
        <g opacity={o1} transform={`translate(0 ${-30 * out1})`}>
          {[F1, F2, F3].map((F, i) => (
            <text key={i} x={F.x} y={FY} textAnchor="middle" fontFamily={MONO} fontSize={FS} fontWeight={700} fill={C.text} opacity={fx}>
              {F.t}
            </text>
          ))}
          {add > 0.01 && <rect x={F2.x - 92} y={FY - 44} width={184} height={60} rx={10} fill="#60a5fa" opacity={0.2 * add * (1 - 0.5 * half)} />}
          {half > 0.01 && (
            <g opacity={half}>
              <rect x={F3.x - 60} y={FY - 44} width={120} height={60} rx={10} fill={C.judge} opacity={0.22} />
              <T x={F3.x} y={FY + 50} size={28} color={C.judgeHi} anchor="middle">
                shift right = ÷ 2
              </T>
            </g>
          )}
          {claim > 0.01 && (
            <g opacity={claim}>
              <T x={640} y={300} size={34} anchor="middle" weight={600}>
                <tspan fill={C.judgeHi}>claim: </tspan>avg is always between a and b
              </T>
            </g>
          )}
          {nl1 > 0.01 && (
            <g>
              <line x1={lx(0)} x2={lerp(lx(0), lx(255), nl1)} y1={LY} y2={LY} stroke="#a9bbd6" strokeWidth={4} strokeLinecap="round" />
              {[0, 255].map((v) => (
                <g key={v} opacity={nl1}>
                  <line x1={lx(v)} x2={lx(v)} y1={LY - 12} y2={LY + 12} stroke="#a9bbd6" strokeWidth={3} />
                  <T x={lx(v)} y={LY + 46} size={26} anchor="middle" color={C.muted}>
                    {v}
                  </T>
                </g>
              ))}
              <T x={640} y={LY + 46} size={26} anchor="middle" color={C.muted} o={nl1}>
                8 bit: whole numbers 0 to 255
              </T>
            </g>
          )}
          {band > 0.01 && (
            <rect x={lx(EX.a)} y={LY - 16} width={(lx(EX.b) - lx(EX.a)) * band} height={32} rx={8} fill={C.pass} opacity={0.3} />
          )}
          {ex > 0.01 && (
            <g opacity={clamp01(ex)}>
              <T x={LX0 + LW} y={LY - 92} size={24} color={C.muted} anchor="end">
                an example
              </T>
              {[EX.a, EX.b].map((v, i) => (
                <g key={v} transform={`translate(${lx(v)} ${LY - 40 * (1 - popS(ex))})`}>
                  <circle r={13} fill="#60a5fa" stroke="#dbeafe" strokeWidth={2} />
                  <T x={0} y={-30} size={28} anchor="middle" color="#bfdbfe">
                    {i === 0 ? `a = ${v}` : `b = ${v}`}
                  </T>
                </g>
              ))}
            </g>
          )}
          {add > 0.01 && (
            <g transform={`translate(${lx(markV)} ${LY})`}>
              <circle r={15} fill={band > 0.5 ? C.passHi : C.judge} stroke="#fff3e0" strokeWidth={2.5} />
              {band > 0.01 && <circle r={26} fill={C.pass} opacity={0.25 * band} />}
              <T x={0} y={-32} size={28} anchor="middle" color={band > 0.5 ? C.passHi : C.judgeHi} o={1 - half}>
                {`a + b = ${Math.round(sumV)}`}
              </T>
              <T x={0} y={-32} size={28} anchor="middle" color={band > 0.5 ? C.passHi : C.judgeHi} o={half}>
                {`avg = ${(EX.a + EX.b) / 2}`}
              </T>
            </g>
          )}
        </g>
      )}

      {/* ================= the square(s) */}
      {looks.map((L) => (
        <Square key={L.idx} L={{ ...L, dotsO: L.dotsO }} />
      ))}
      {/* tests land one by one, drawn over copy three while it is the main square */}
      {mainO > 0.01 && split === 0 && cnt > 0 && cnt < 1 && (
        <g>
          {TESTS.slice(0, nLanded).map((t, i) => {
            const age = clamp01((cnt * 60 - i) / 3);
            if (age >= 1) return null;
            const X = MAIN.x + ((t.a + 0.5 - view.a0) / view.span) * MAIN.S;
            const Y = MAIN.y + MAIN.S - ((t.b + 0.5 - view.b0) / view.span) * MAIN.S;
            return <circle key={i} cx={X} cy={Y} r={6 + 22 * age} fill="none" stroke={C.passHi} strokeWidth={2} opacity={1 - age} />;
          })}
        </g>
      )}

      {/* axes for the main square */}
      {g('axes') > 0.01 && mainO > 0.01 && split === 0 && (
        <g opacity={g('axes') * mainO}>
          {[0, 128, 255].map((v) => {
            const X = MAIN.x + ((v + 0.5 - view.a0) / view.span) * MAIN.S;
            const Y = MAIN.y + MAIN.S - ((v + 0.5 - view.b0) / view.span) * MAIN.S;
            const inX = X >= MAIN.x - 2 && X <= MAIN.x + MAIN.S + 2;
            const inY = Y >= MAIN.y - 2 && Y <= MAIN.y + MAIN.S + 2;
            return (
              <g key={v}>
                {inX && (
                  <g opacity={seg(g('axes'), v / 400, v / 400 + 0.35)}>
                    <line x1={X} x2={X} y1={MAIN.y + MAIN.S} y2={MAIN.y + MAIN.S + 10} stroke="#a9bbd6" strokeWidth={2} />
                    <T x={X} y={MAIN.y + MAIN.S + 34} size={22} anchor="middle" color={C.muted}>
                      {v}
                    </T>
                  </g>
                )}
                {inY && (
                  <g opacity={seg(g('axes'), v / 400, v / 400 + 0.35)}>
                    <line x1={MAIN.x - 10} x2={MAIN.x} y1={Y} y2={Y} stroke="#a9bbd6" strokeWidth={2} />
                    <T x={MAIN.x - 16} y={Y + 8} size={22} anchor="end" color={C.muted}>
                      {v}
                    </T>
                  </g>
                )}
              </g>
            );
          })}
          <T x={MAIN.x + MAIN.S + 16} y={MAIN.y + MAIN.S + 8} size={30} weight={700} color="#bfdbfe">
            a
          </T>
          <T x={MAIN.x - 8} y={MAIN.y - 16} size={30} weight={700} color="#bfdbfe" anchor="end">
            b
          </T>
        </g>
      )}

      {/* quarter bracket: typical values */}
      {g('brk') > 0.01 && split === 0 && (
        <g opacity={clamp01(g('brk') * 2)}>
          {(() => {
            const X0 = MAIN.x + ((0 - view.a0) / view.span) * MAIN.S;
            const X1 = MAIN.x + ((128 - view.a0) / view.span) * MAIN.S;
            const Y1 = MAIN.y + MAIN.S - ((128 - view.b0) / view.span) * MAIN.S;
            const Y0 = MAIN.y + MAIN.S - ((0 - view.b0) / view.span) * MAIN.S;
            return (
              <g>
                <rect x={X0} y={Y1} width={X1 - X0} height={Y0 - Y1} fill="none" stroke={C.passHi} strokeWidth={3} strokeDasharray="10 8" opacity={0.9} />
                <T x={(X0 + X1) / 2} y={Y1 - 14} size={26} anchor="middle" color={C.passHi} o={seg(g('brk'), 0.4, 1)}>
                  both inputs under 128
                </T>
              </g>
            );
          })()}
        </g>
      )}

      {/* never touched */}
      {rest > 0.01 && (
        <T x={MAIN.x + MAIN.S * 0.66} y={MAIN.y + MAIN.S * 0.3} size={32} anchor="middle" o={rest} weight={700}>
          never tested
        </T>
      )}

      {/* the sweep */}
      {scanA > 0 && scanA < 1 && (
        <g>
          <line x1={MAIN.x + scanA * MAIN.S} x2={MAIN.x + scanA * MAIN.S} y1={MAIN.y - 8} y2={MAIN.y + MAIN.S + 8} stroke="#fff" strokeWidth={3} opacity={0.9} />
          <rect x={MAIN.x + scanA * MAIN.S - 18} y={MAIN.y} width={18} height={MAIN.S} fill="#fff" opacity={0.08} />
          <T x={MAIN.x + scanA * MAIN.S} y={MAIN.y - 18} size={24} anchor="middle" color="#fff" o={seg(scanA, 0.1, 0.2)}>
            checking every pair
          </T>
        </g>
      )}

      {/* the diagonal and the wrap */}
      {g('diag') > 0.01 && split === 0 && mainO > 0.01 && (
        <g opacity={mainO}>
          <line
            x1={mX(0)}
            y1={mY(256)}
            x2={lerp(mX(0), mX(256), g('diag'))}
            y2={lerp(mY(256), mY(0), g('diag'))}
            stroke="#ffe0e1"
            strokeWidth={5}
            strokeLinecap="round"
          />
          <g transform={`translate(${mX(172) + 22} ${mY(84) - 22}) rotate(45)`}>
            <T x={0} y={-6} size={28} anchor="middle" color="#fff" o={seg(g('diag'), 0.4, 1)} weight={700}>
              a + b over 255
            </T>
          </g>
        </g>
      )}
      {g('wrap') > 0.01 && split === 0 && mainO > 0.01 && (
        <g opacity={g('wrap') * mainO} transform={`translate(${mX(192)} ${mY(228)})`}>
          <path d="M 0 -30 A 30 30 0 1 1 -28 10" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeDasharray={170} strokeDashoffset={170 * (1 - g('wrap'))} />
          <path d="M -40 4 L -28 14 L -18 0" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <T x={0} y={74} size={28} anchor="middle" color="#fff" weight={700}>
            wraps to 0
          </T>
        </g>
      )}

      {/* right-hand numbers, lines 2–5 */}
      {colO > 0.01 && (
        <g opacity={colO}>
          {n1 > 0.01 && (
            <g opacity={n1}>
              <T x={RX} y={lerp(206, 120, n1s)} size={lerp(48, 30, n1s)} color={C.muted} o={1 - n1s}>
                256 × 256 =
              </T>
              <T x={RX} y={lerp(316, 130, n1s)} size={lerp(104, 36, n1s)} weight={800} color={C.text} o={clamp01(g('n1c') * 20)}>
                {fmt(TOTAL * g('n1c'))}
              </T>
              <T x={lerp(RX, RX + 150, n1s)} y={lerp(362, 130, n1s)} size={lerp(32, 30, n1s)} color={C.muted} o={clamp01(g('n1c') * 20)}>
                pairs
              </T>
            </g>
          )}
          {n2 > 0.01 && (
            <g opacity={n2}>
              <T x={RX} y={lerp(320, 186, n2s)} size={lerp(104, 36, n2s)} weight={800} color={C.passHi}>
                {pass > 0.5 ? `${TESTS_PASSED} / 60` : `${nLanded}`}
              </T>
              <T x={lerp(RX, RX + 150, n2s)} y={lerp(364, 186, n2s)} size={lerp(32, 30, n2s)} color={C.passHi}>
                {pass > 0.5 ? 'tests pass' : 'seeded tests'}
              </T>
              {pass > 0.01 && <Tick x={lerp(RX + 470, RX + 330, n2s)} y={lerp(284, 176, n2s)} r={lerp(42, 16, n2s)} color={C.passHi} draw={pass} />}
            </g>
          )}
          {n3 > 0.01 && (
            <g opacity={n3}>
              <T x={RX} y={lerp(286, 240, n3s)} size={lerp(44, 30, n3s)} color={C.text}>
                {n3s > 0.5 ? `60 ÷ 65,536 ≈ ${TEST_PCT}%` : '60 ÷ 65,536'}
              </T>
              <T x={RX} y={lerp(380, 240, n3s)} size={lerp(92, 30, n3s)} weight={800} color={C.text} o={1 - seg(n3s, 0, 0.5)}>
                {`≈ ${TEST_PCT}%`}
              </T>
              <T x={RX} y={lerp(424, 240, n3s)} size={30} color={C.muted} o={1 - seg(n3s, 0, 0.4)}>
                of the space was tested
              </T>
            </g>
          )}
          {n4 > 0.01 && (
            <g opacity={n4}>
              <T x={RX} y={372} size={104} weight={800} color={C.failHi}>
                {fmt(FAILS * fail)}
              </T>
              <T x={RX} y={418} size={32} color={C.failHi}>
                pairs fail
              </T>
              <T x={RX} y={474} size={40} weight={700} color={C.text} o={halfU}>
                {`${FAIL_PCT}%: about half`}
              </T>
            </g>
          )}
        </g>
      )}

      {/* ================= line 6: the first failure, on a number line */}
      {pair > 0.01 && (
        <g opacity={pair}>
          <circle cx={pairX} cy={pairY} r={36 * popS(pair)} fill="none" stroke="#fff" strokeWidth={4} />
        </g>
      )}
      {nl > 0.01 && o6 > 0.01 && (
        <g opacity={o6}>
          <line x1={nx(Math.max(lo, 0))} x2={lerp(nx(Math.max(lo, 0)), nx(Math.min(hi, 255)), nl)} y1={NY} y2={NY} stroke="#a9bbd6" strokeWidth={4} strokeLinecap="round" />
          {[0, 64, 128, 192, 255].map((v) => (
            <g key={`b${v}`} opacity={nl * (1 - zoomN)}>
              <line x1={nx(v)} x2={nx(v)} y1={NY - 12} y2={NY + 12} stroke="#a9bbd6" strokeWidth={3} />
              <T x={nx(v)} y={NY + 46} size={24} anchor="middle" color={C.muted}>
                {v}
              </T>
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5].map((v) => (
            <g key={`s${v}`} opacity={zoomN}>
              <line x1={nx(v)} x2={nx(v)} y1={NY - 12} y2={NY + 12} stroke="#a9bbd6" strokeWidth={3} />
              <T x={nx(v)} y={NY + 46} size={24} anchor="middle" color={C.muted}>
                {v}
              </T>
            </g>
          ))}
          {/* the interval the claim promises */}
          {zoomN > 0.01 && (
            <g opacity={zoomN}>
              <rect x={nx(1)} y={NY - 18} width={NX0 + NW + 40 - nx(1)} height={36} rx={8} fill={C.pass} opacity={0.28} />
              <T x={(nx(1) + NX0 + NW) / 2} y={NY - 34} size={28} color={C.passHi} weight={700} anchor="middle">
                between a and b
              </T>
            </g>
          )}
          {/* the wrap arc */}
          {wrapU > 0.01 && wrapU < 1 && (
            <path
              d={`M ${nx(255) + 8} ${NY + 8} C ${nx(255) + 60} ${NY + 150}, ${nx(0) - 60} ${NY + 150}, ${nx(0)} ${NY + 12}`}
              fill="none"
              stroke={C.failHi}
              strokeWidth={3}
              strokeDasharray="8 8"
              opacity={bump(wrapU) * 0.9}
            />
          )}
        </g>
      )}
      {/* a and b fly out of the pair onto the line */}
      {flyA > 0.001 && o6 > 0.01 && (
        <g opacity={o6} transform={`translate(${lerp(pairX, nx(CE.a), smooth(flyA))} ${lerp(pairY, NY, smooth(flyA))})`}>
          <circle r={14} fill="#60a5fa" stroke="#dbeafe" strokeWidth={2.5} />
          <T x={0} y={-30} size={30} anchor="middle" color="#bfdbfe" weight={700} o={seg(flyA, 0.6, 1)}>
            a = 1
          </T>
        </g>
      )}
      {flyB > 0.001 && o6 > 0.01 && (
        <g opacity={o6} transform={`translate(${lerp(pairX, Math.min(nx(CE.b), NX0 + NW), smooth(flyB))} ${lerp(pairY, NY, smooth(flyB))})`}>
          <circle r={14} fill="#60a5fa" stroke="#dbeafe" strokeWidth={2.5} />
          <T x={zoomN > 0.5 ? -10 : 0} y={-30} size={30} anchor={zoomN > 0.5 ? 'end' : 'middle'} color="#bfdbfe" weight={700} o={seg(flyB, 0.6, 1)}>
            {zoomN > 0.5 ? 'b = 255 →' : 'b = 255'}
          </T>
        </g>
      )}
      {/* the sum, then the wrap, then the average */}
      {sumU > 0.001 && o6 > 0.01 && (
        <g opacity={o6}>
          {(() => {
            let px: number;
            let py: number;
            if (wrapU <= 0) {
              px = nx(lerp(1, 256, sumU)) + (sumU > 0.98 ? 14 * seg(sumU, 0.98, 1) : 0);
              py = NY;
            } else {
              // along the arc under the line, from the far end back to 0
              const u = smooth(wrapU);
              const p0 = [nx(255) + 8, NY + 8];
              const p1 = [nx(255) + 60, NY + 150];
              const p2 = [nx(0) - 60, NY + 150];
              const p3 = [nx(0), NY];
              const m = 1 - u;
              px = m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0];
              py = m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1];
            }
            const red = wrapU > 0.5;
            return (
              <g transform={`translate(${px} ${py})`}>
                <rect x={-16} y={-16} width={32} height={32} rx={6} transform="rotate(45)" fill={red ? C.fail : C.judge} stroke="#fff3e0" strokeWidth={2.5} />
                {avgU > 0.01 && <circle r={30 + 6 * bump(avgU)} fill={C.fail} opacity={0.3 * avgU} />}
                <T x={zoomN > 0.3 ? 0 : -20} y={zoomN > 0.3 ? 104 : 96} size={30} anchor={zoomN > 0.3 ? 'middle' : 'start'} color={C.failHi} weight={700} o={avgU}>
                  {zoomN > 0.3 ? 'avg = 0: below both' : 'avg = 0 ÷ 2 = 0'}
                </T>
              </g>
            );
          })()}
          <text x={640} y={250} textAnchor="middle" fontFamily={MONO} fontSize={52} fontWeight={700} fill={C.text}>
            <tspan>1 + 255 = </tspan>
            <tspan fill={wrapU > 0.3 ? C.failHi : C.judgeHi} opacity={seg(sumU, 0.75, 1)}>
              256
            </tspan>
            <tspan fill={C.failHi} opacity={seg(wrapU, 0.2, 0.6)}>
              {' → 0'}
            </tspan>
          </text>
        </g>
      )}
      {claim6 > 0.01 && o6 > 0.01 && (
        <g opacity={claim6 * o6}>
          <T x={640} y={150} size={36} anchor="middle" weight={650}>
            <tspan fill={C.judgeHi}>claim: </tspan>avg is between a and b
          </T>
          {no > 0.01 && (
            <g>
              <line x1={380} x2={lerp(380, 900, seg(no, 0, 0.6))} y1={138} y2={138} stroke={C.fail} strokeWidth={6} strokeLinecap="round" />
              <g transform={`translate(1010 136) scale(${popS(no)})`}>
                <rect x={-80} y={-36} width={160} height={64} rx={12} fill={C.fail} opacity={0.22} stroke={C.fail} strokeWidth={4} transform="rotate(-6)" />
                <T x={0} y={12} size={38} anchor="middle" color={C.failHi} weight={800}>
                  false
                </T>
              </g>
            </g>
          )}
        </g>
      )}

      {/* ================= line 7: what the tests can say */}
      {traced > 0.01 && o7 > 0.01 && split === 0 && (
        <g opacity={o7}>
          <rect
            x={mX(0) - 8}
            y={mY(128) - 8}
            width={mX(128) - mX(0) + 16}
            height={mY(0) - mY(128) + 16}
            rx={10}
            fill="none"
            stroke={C.passHi}
            strokeWidth={3.5}
            strokeDasharray="3 9"
            strokeLinecap="round"
            opacity={traced}
          />
          <T x={mX(64)} y={mY(128) - 22} size={26} anchor="middle" color={C.passHi} o={seg(traced, 0.5, 1)} weight={700}>
            tested here
          </T>
        </g>
      )}
      {g('bub') > 0.01 && o7 > 0.01 && split === 0 && (
        <g opacity={o7} transform={`translate(${mX(206)} ${mY(222)}) scale(${popS(g('bub'))})`}>
          <path d="M -60 40 L -86 78 L -30 40 Z" fill="#f4f1ea" />
          <rect x={-90} y={-38} width={180} height={80} rx={34} fill="#f4f1ea" />
          {[-28, 0, 28].map((dx) => (
            <circle key={dx} cx={dx} cy={2} r={6} fill="#b9b3a6" />
          ))}
        </g>
      )}
      {g('silence') > 0.01 && o7 > 0.01 && split === 0 && (
        <g opacity={g('silence') * o7}>
          <T x={mX(198)} y={mY(140)} size={28} anchor="middle" weight={700}>
            no dot here,
          </T>
          <T x={mX(198)} y={mY(140) + 34} size={28} anchor="middle" weight={700}>
            so no report
          </T>
        </g>
      )}
      {g('said') > 0.01 && o7 > 0.01 && (
        <g opacity={g('said') * o7}>
          <T x={RX} y={222} size={30} color={C.muted}>
            the tests:
          </T>
          <T x={RX} y={276} size={44} weight={750} o={g('said2')}>
            incomplete, not wrong
          </T>
          <T x={RX} y={380} size={30} color={C.muted} o={g('dij')}>
            Dijkstra:
          </T>
          <T x={RX} y={424} size={34} weight={650} o={g('dij')}>
            tests can’t show absence
          </T>
        </g>
      )}

      {/* ================= line 8: three ways */}
      {split > 0.01 && merge < 1 && (
        <g opacity={1 - smooth(seg(merge, 0, 0.5))}>
          {[
            { u: g('l1'), t: 'tests: sample', c: C.passHi },
            { u: g('l2'), t: 'critic: hunts', c: C.judgeHi },
            { u: g('l3'), t: 'proof: covers', c: C.kernelHi },
          ].map((L, i) => (
            <T key={i} x={COPIES[i].x + COPIES[i].S / 2} y={COPIES[i].y + COPIES[i].S + 52} size={34} anchor="middle" color={L.c} o={L.u} weight={750}>
              {L.t}
            </T>
          ))}
          {/* critic's beams */}
          {g('beams') > 0.01 && (
            <g>
              {(() => {
                const B = COPIES[1];
                const ox = B.x - 10;
                const oy = B.y + B.S + 10;
                const u = g('beams');
                const angs = [0.18, 0.42, 0.66, 0.9].map((a0, k) => a0 + 0.12 * Math.sin(u * 6 + k * 1.7));
                const hitU = seg(u, 0.78, 0.95);
                const hx = B.x + B.S * 0.78;
                const hy = B.y + B.S * 0.2;
                return (
                  <g>
                    <clipPath id={`${ID}-beamclip`}>
                      <rect x={B.x} y={B.y} width={B.S} height={B.S} />
                    </clipPath>
                    <g clipPath={`url(#${ID}-beamclip)`}>
                      {angs.map((a, k) => {
                        const th = (a * Math.PI) / 2;
                        const L = B.S * 1.5;
                        return <line key={k} x1={ox} y1={oy} x2={ox + Math.cos(th) * L} y2={oy - Math.sin(th) * L} stroke={C.judgeHi} strokeWidth={3} opacity={0.55 * seg(u, k * 0.08, k * 0.08 + 0.2)} />;
                      })}
                      <line x1={ox} y1={oy} x2={hx} y2={hy} stroke={C.judgeHi} strokeWidth={4} opacity={hitU} />
                    </g>
                    {hitU > 0 && (
                      <g>
                        <circle cx={hx} cy={hy} r={10 + 6 * hitU} fill={C.fail} />
                        <circle cx={hx} cy={hy} r={22 + 10 * hitU} fill="none" stroke={C.failHi} strokeWidth={3} opacity={hitU} />
                      </g>
                    )}
                  </g>
                );
              })()}
            </g>
          )}
          {g('cex') > 0.01 && (
            <g opacity={g('cex')}>
              <T x={COPIES[2].x + COPIES[2].S - 14} y={COPIES[2].y + 48} size={26} anchor="end" weight={750}>
                counterexample
              </T>
              <T x={COPIES[2].x + 14} y={COPIES[2].y + COPIES[2].S - 22} size={26} weight={750}>
                every pair
              </T>
            </g>
          )}
        </g>
      )}

      {/* ================= line 9: the proof, the kernel, the proposer */}
      {sheet > 0.01 && (
        <g>
          <g transform={`translate(820 350) scale(${0.6 + 0.4 * popS(sheet)}) translate(-820 -350)`} opacity={clamp01(sheet * 2)}>
            <Paper x={700} y={222} w={240} h={256} rule={34} top={92} />
            <T x={820} y={276} size={lerp(26, 40, smooth(sheet))} anchor="middle" weight={800} color={C.ink}>
              proof
            </T>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={724} y={306 + i * 34} width={[150, 110, 170, 120][i]} height={9} rx={4} fill={C.inkSoft} opacity={0.5} />
            ))}
          </g>
          <Seal x={858} y={392} r={44} ok o={sealU} s={0.8 + 0.2 * popS(sealU)} />
        </g>
      )}
      {kern > 0.01 && (
        <g>
          <Kernel uid={`${ID}-k`} x={830} y={lerp(lerp(30, 200, smooth(kern)), 420, press) + 4 * Math.sin(life * 140)} s={0.78} o={kern} lit={sealU} slot={sealU > 0 ? C.passHi : C.kernelHi} />
          <T x={920} y={140} size={34} weight={750} color={C.kernelHi} o={kern}>
            kernel
          </T>
        </g>
      )}
      {hand > 0.01 && (
        <g>
          <Hand uid={`${ID}-h`} x={lerp(1360, 964, smooth(hand))} y={470} s={0.9} o={hand} flip />
          <T x={lerp(1360, 1000, smooth(hand))} y={424} size={30} color={C.propHi} o={hand} weight={700}>
            language model
          </T>
        </g>
      )}
      {next > 0.01 && (
        <T x={1230} y={300} size={32} anchor="end" color={C.text} o={next} weight={650}>
          next: the kernel
        </T>
      )}
      {/* names on the merged square */}
      {merge > 0.3 && (
        <g opacity={seg(merge, 0.5, 1)}>
          <T x={MERGED.x + MERGED.S / 2} y={MERGED.y + MERGED.S + 46} size={28} anchor="middle" color={C.muted}>
            {`${fmt(FAILS)} of ${fmt(TOTAL)} pairs fail`}
          </T>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
