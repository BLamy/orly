// Probability, chapter 1: a crowd of 2,000 is sorted in front of us, and the 196 who test positive are counted.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  UI, AMBER, BLUE, BLUE_HI, DIM, GREY, INK, ROSE, SHADOW, T, bump, clamp, fmt, lerp, ramp, smooth, stagger, Strike,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-probability-1';

// ───────────── the crowd: 50 × 40, an example ─────────────
const COLS = 50;
const ROWS = 40;
const N = COLS * ROWS;
const PITCH = 12.5;
const GX = 96;
const GY = 60;
const DOT = 4.3;
const gx = (i: number) => GX + (i % COLS) * PITCH;
const gy = (i: number) => GY + Math.floor(i / COLS) * PITCH;
const CROWD_CX = GX + ((COLS - 1) * PITCH) / 2;
const CROWD_CY = GY + ((ROWS - 1) * PITCH) / 2;

const rand = mulberry32(7);
const YOU = 15 * COLS + 31;

// 20 sick (1%), one in each 10 × 10 block, so they are spread through the crowd.
const SICK: number[] = [];
for (let by = 0; by < 4; by++)
  for (let bx = 0; bx < 5; bx++) {
    let i = YOU;
    while (i === YOU) i = (by * 10 + Math.floor(rand() * 10)) * COLS + bx * 10 + Math.floor(rand() * 10);
    SICK.push(i);
  }
// shuffle so the order they turn and light in is scattered
for (let k = SICK.length - 1; k > 0; k--) {
  const j = Math.floor(rand() * (k + 1));
  [SICK[k], SICK[j]] = [SICK[j], SICK[k]];
}
const LIT_SICK = SICK.slice(0, 18); // 90% caught
// 178 false alarms (9% of 1,980): 177 others and you
const FALSE: number[] = [];
{
  const taken = new Set<number>([...SICK, YOU]);
  while (FALSE.length < 177) {
    const i = Math.floor(rand() * N);
    if (!taken.has(i)) {
      taken.add(i);
      FALSE.push(i);
    }
  }
}

// Per dot: 0 healthy, 1 sick and caught, 2 sick and missed, 3 false alarm, 4 you.
const KIND = new Uint8Array(N);
const RANK = new Int16Array(N); // order within its group
SICK.forEach((i, k) => {
  KIND[i] = k < 18 ? 1 : 2;
  RANK[i] = k;
});
FALSE.forEach((i, k) => {
  KIND[i] = 3;
  RANK[i] = k;
});
KIND[YOU] = 4;
const PHASE = Float32Array.from({ length: N }, () => rand() * Math.PI * 2);

// the order dots appear in: a ripple from the middle
const DIST = Float32Array.from({ length: N }, (_, i) => Math.hypot(gx(i) - CROWD_CX, (gy(i) - CROWD_CY) * 1.15));
const MAXD = Math.max(...DIST);
const SORTED_D = Array.from(DIST).sort((a, b) => a - b);
const appearOf = (p: number, i: number) => clamp((p * MAXD * 1.12 - DIST[i]) / (MAXD * 0.12));
const countShown = (p: number) => {
  const th = p * MAXD * 1.12 - MAXD * 0.06;
  let lo = 0;
  let hi = N;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (SORTED_D[m] <= th) lo = m + 1;
    else hi = m;
  }
  return p >= 1 ? N : lo;
};

// ───────────── the cluster of 196 who lit up ─────────────
const GOLD = Math.PI * (3 - Math.sqrt(5));
const LIT = [...LIT_SICK, ...FALSE, YOU];
const SLOT = new Int16Array(N).fill(-1);
{
  const slots = Array.from({ length: LIT.length }, (_, k) => k).filter((k) => k !== 70);
  for (let k = slots.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [slots[k], slots[j]] = [slots[j], slots[k]];
  }
  SLOT[YOU] = 70;
  let s = 0;
  for (const i of LIT) if (i !== YOU) SLOT[i] = slots[s++];
}
const COUNT_ORDER = [...LIT_SICK].sort((a, b) => SLOT[a] - SLOT[b]);
const COUNT_IDX = new Int16Array(N).fill(-1);
COUNT_ORDER.forEach((i, k) => (COUNT_IDX[i] = k));
const sunflower = (slot: number, pitch: number, rot: number): [number, number] => {
  const r = pitch * Math.sqrt((slot + 0.5) / Math.PI);
  const a = slot * GOLD + rot;
  return [r * Math.cos(a), r * Math.sin(a)];
};
const clusterR = (n: number, pitch: number) => pitch * Math.sqrt(n / Math.PI) + pitch * 0.5;

// ───────────── the second, sicker crowd (10% sick) ─────────────
const P2 = 7.5;
const G2X = 900 - ((COLS - 1) * P2) / 2;
const G2Y = 250 - ((ROWS - 1) * P2) / 2;
const rand2 = mulberry32(99);
const KIND2 = new Uint8Array(N); // 0 healthy, 1 sick lit, 2 sick missed, 3 false alarm
const RANK2 = new Int16Array(N);
const SLOT2 = new Int16Array(N).fill(-1);
{
  const order = Array.from({ length: N }, (_, i) => i);
  for (let k = N - 1; k > 0; k--) {
    const j = Math.floor(rand2() * (k + 1));
    [order[k], order[j]] = [order[j], order[k]];
  }
  order.slice(0, 180).forEach((i, k) => ((KIND2[i] = 1), (RANK2[i] = k)));
  order.slice(180, 200).forEach((i, k) => ((KIND2[i] = 2), (RANK2[i] = k)));
  order.slice(200, 362).forEach((i, k) => ((KIND2[i] = 3), (RANK2[i] = k + 180)));
  const lit = order.slice(0, 180).concat(order.slice(200, 362));
  const slots = lit.map((_, k) => k);
  for (let k = slots.length - 1; k > 0; k--) {
    const j = Math.floor(rand2() * (k + 1));
    [slots[k], slots[j]] = [slots[j], slots[k]];
  }
  lit.forEach((i, k) => (SLOT2[i] = slots[k]));
}
const D2 = Float32Array.from({ length: N }, (_, i) => Math.hypot((i % COLS) - 24.5, Math.floor(i / COLS) - 19.5));
const D2MAX = Math.max(...D2);

// ───────────── layout of the two clusters at the end ─────────────
const C1 = { x: 400, y: 300 }; // the cluster while it is the only one
const L1 = { x: 330, y: 250, pitch: 12 }; // left, at the end
const R2 = { x: 900, y: 250, pitch: 12 }; // right, at the end

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const ch = {
    life: c('life'),
    appear: c('appear'),
    you: c('you'),
    tested: c('tested'),
    youSmall: c('youSmall'),
    head: c('head'),
    sick: c('sick'),
    twenty: c('twenty'),
    prior: c('prior'),
    priorOut: c('priorOut'),
    priorName: c('priorName'),
    sweep: c('sweep'),
    catch: c('catch'),
    catchTxt: c('catchTxt'),
    c18: c('c18'),
    fa: c('fa'),
    faTxt: c('faTxt'),
    huge: c('huge'),
    youLit: c('youLit'),
    gather: c('gather'),
    sum: c('sum'),
    grow: c('grow'),
    question: c('question'),
    count: c('count'),
    frac: c('frac'),
    outline: c('outline'),
    pct: c('pct'),
    not90: c('not90'),
    strike: c('strike'),
    work: c('work'),
    formula: c('formula'),
    fNames: c('fNames'),
    f1: c('f1'),
    f2: c('f2'),
    f3: c('f3'),
    row: c('row'),
    clear: c('clear'),
    side: c('side'),
    crowd2: c('crowd2'),
    lit2: c('lit2'),
    gather2: c('gather2'),
    pct2: c('pct2'),
    depends: c('depends'),
    common: c('common'),
  };
  const E = ease;
  tl.tween(ch.life, voice.duration, { at: 0, dur: voice.duration, ease: E.linear });
  // 0 · two thousand people
  tl.tween(ch.appear, 1, { at: 0.05, dur: voice.on(0, 'thousand') + 0.3, ease: E.linear });
  // 1 · you, about to be tested
  tl.tween(ch.you, 1, { at: voice.on(1, 'you'), dur: 0.6, ease: E.pop });
  tl.tween(ch.tested, 1, { at: voice.on(1, 'tested'), dur: 0.5, ease: E.enter });
  tl.tween(ch.youSmall, 1, { at: voice.end(1) + 0.15, dur: 0.6, ease: E.move });
  // 2 · 1%, twenty people, the prior
  tl.tween(ch.head, 1, { at: voice.end(1) + 0.2, dur: 0.9, ease: E.move });
  tl.tween(ch.sick, 1, { at: voice.on(2, '1%'), dur: 1.0, ease: E.linear });
  tl.tween(ch.twenty, 1, { at: voice.on(2, 'Twenty') - 0.05, dur: 0.6, ease: E.linear });
  tl.tween(ch.prior, 1, { at: voice.on(2, 'Before'), dur: 0.5, ease: E.enter });
  tl.tween(ch.priorName, 1, { at: voice.on(2, 'the prior'), dur: 0.5, ease: E.pop });
  // 3 · run the test, 18 of 20
  tl.tween(ch.sweep, 1, { at: voice.on(3, 'run'), dur: 1.2, ease: E.linear });
  tl.tween(ch.catch, 1, { at: voice.on(3, 'catches'), dur: 1.3, ease: E.linear });
  tl.tween(ch.catchTxt, 1, { at: voice.on(3, 'catches'), dur: 0.5, ease: E.enter });
  tl.tween(ch.priorOut, 1, { at: voice.on(3, 'catches') - 0.3, dur: 0.3, ease: E.move });
  tl.tween(ch.c18, 1, { at: voice.on(3, 'Eighteen'), dur: 0.5, ease: E.enter });
  tl.tween(ch.catchTxt, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: E.move });
  // 4 · 178 false alarms
  tl.tween(ch.fa, 1, { at: voice.on(4, 'fires'), dur: voice.on(4, '178') + 0.2 - voice.on(4, 'fires'), ease: E.linear });
  tl.tween(ch.faTxt, 1, { at: voice.on(4, '9%'), dur: 0.5, ease: E.enter });
  tl.tween(ch.huge, 1, { at: voice.on(4, 'so many'), dur: 1.8, ease: E.linear });
  // 5 · you tested positive; everyone who lit up gathers
  tl.tween(ch.youLit, 1, { at: voice.on(5, 'tested'), dur: 0.5, ease: E.pop });
  tl.tween(ch.gather, 1, { at: voice.on(5, 'live'), dur: 2.0, ease: E.linear });
  tl.tween(ch.sum, 1, { at: voice.on(5, 'everyone'), dur: 0.9, ease: E.move });
  // 6 · how many are sick? count
  tl.tween(ch.grow, 1, { at: voice.at(6), dur: 1.4, ease: E.move });
  tl.tween(ch.question, 1, { at: voice.on(6, 'how many'), dur: 0.5, ease: E.enter });
  tl.tween(ch.count, 1, { at: voice.on(6, 'Count'), dur: 1.65, ease: E.linear });
  // 7 · 18 out of 196, about 9%, not 90
  tl.tween(ch.frac, 1, { at: voice.on(7, 'Eighteen') - 0.05, dur: 0.8, ease: E.move });
  tl.tween(ch.outline, 1, { at: voice.on(7, 'out of'), dur: 0.8, ease: E.draw });
  tl.tween(ch.pct, 1, { at: voice.on(7, 'About'), dur: 0.6, ease: E.enter });
  tl.tween(ch.not90, 1, { at: voice.on(7, 'Not') + 0.1, dur: 0.4, ease: E.enter });
  tl.tween(ch.strike, 1, { at: voice.on(7, '90') + 0.25, dur: 0.4, ease: E.move });
  tl.tween(ch.work, 1, { at: voice.on(7, 'prior'), dur: 1.4, ease: E.linear });
  tl.tween(ch.not90, 0, { at: voice.end(7) + 0.1, dur: 0.5, ease: E.move });
  // 8 · the whole formula, every factor a share
  tl.tween(ch.formula, 1, { at: voice.at(8), dur: 1.0, ease: E.move });
  tl.tween(ch.fNames, 1, { at: voice.on(8, 'formula'), dur: 0.5, ease: E.enter });
  tl.tween(ch.f1, 1, { at: voice.on(8, 'Every'), dur: 0.5, ease: E.enter });
  tl.tween(ch.f2, 1, { at: voice.on(8, 'factor'), dur: 0.5, ease: E.enter });
  tl.tween(ch.f3, 1, { at: voice.on(8, 'is a'), dur: 0.5, ease: E.enter });
    tl.tween(ch.row, 1, { at: voice.on(8, 'you just'), dur: 0.9, ease: E.move });
  // 9 · same test, sicker crowd
  tl.tween(ch.clear, 1, { at: voice.on(9, 'Same') + 0.5, dur: 0.6, ease: E.move });
  tl.tween(ch.side, 1, { at: voice.on(9, 'Same'), dur: 1.2, ease: E.move });
  tl.tween(ch.crowd2, 1, { at: voice.on(9, 'sicker'), dur: 0.6, ease: E.linear });
  tl.tween(ch.lit2, 1, { at: voice.on(9, 'and a'), dur: 0.5, ease: E.linear });
  tl.tween(ch.gather2, 1, { at: voice.on(9, 'positive'), dur: 1.2, ease: E.linear });
  tl.tween(ch.pct2, 1, { at: voice.on(9, 'far'), dur: 0.7, ease: E.enter });
  tl.tween(ch.depends, 1, { at: voice.on(9, 'depends'), dur: 0.7, ease: E.move });
  tl.tween(ch.common, 1, { at: voice.on(9, 'common'), dur: 0.6, ease: E.pop });
  return { tl, ch };
}
const scene = buildScene();
const { ch } = scene;

type S = SceneState;
const g = (s: S, k: keyof typeof ch) => s.get(ch[k]);

/** Where the main cluster sits, how far apart its dots are, and how it has turned. */
function cluster1(s: S) {
  const grow = smooth(g(s, 'grow'));
  const side = smooth(g(s, 'side'));
  const pitch = lerp(lerp(21, 26, grow), L1.pitch, side);
  return {
    x: lerp(C1.x, L1.x, side),
    y: lerp(C1.y, L1.y, side),
    pitch,
    rot: g(s, 'life') * 0.018,
  };
}

const CV = { x: 40, y: 30, w: 1200, h: 600 };
function drawDots(ctx: CanvasRenderingContext2D, s: S) {
  ctx.save();
  ctx.translate(-CV.x, -CV.y);
  const life = g(s, 'life');
  const appear = g(s, 'appear');
  const sick = g(s, 'sick');
  const sweep = g(s, 'sweep');
  const sweepX = lerp(40, 760, sweep);
  const sweepOn = sweep > 0 && sweep < 1;
  const caught = g(s, 'catch');
  const fa = g(s, 'fa');
  const huge = g(s, 'huge');
  const hugeX = lerp(40, 800, huge);
  const gather = g(s, 'gather');
  const youLit = g(s, 'youLit');
  const count = g(s, 'count');
  const work = g(s, 'work');
  const f1 = g(s, 'f1') * (1 - g(s, 'f2'));
  const K = cluster1(s);

  if (gather < 1) {
    // a soft band of light for the test sweep
    if (sweepOn) {
      const grad = ctx.createLinearGradient(sweepX - 60, 0, sweepX + 60, 0);
      grad.addColorStop(0, 'rgba(147,197,253,0)');
      grad.addColorStop(0.5, 'rgba(147,197,253,0.22)');
      grad.addColorStop(1, 'rgba(147,197,253,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sweepX - 60, GY - 20, 120, ROWS * PITCH + 30);
    }
  }

  const unlitFade = 1 - ramp(gather, 0, 0.3);
  for (let i = 0; i < N; i++) {
    const kind = KIND[i];
    const a = appearOf(appear, i);
    if (a <= 0) continue;
    const isLit = kind === 1 || kind === 3 || kind === 4;
    if (!isLit && unlitFade <= 0) continue;
    let x = gx(i);
    let y = gy(i);
    let r = DOT * (0.55 + 0.45 * a) * (1 + 0.07 * Math.sin(life * 1.4 + PHASE[i]));
    let alpha = a;
    let fill = GREY;
    let halo = 0;
    let haloColor = BLUE;
    let ring = 0;

    // the sick turn rose
    if (kind === 1 || kind === 2) {
      const u = stagger(sick, RANK[i], 20, 2);
      if (u > 0) fill = ROSE;
      r *= 1 + 0.6 * bump(u) + 0.55 * smooth(u) * (1 - ramp(gather, 0.1, 0.5));
      if (u > 0) halo = Math.max(halo, 0.8 * u);
      haloColor = ROSE;
      if (kind === 2 && caught > 0.5) alpha *= 0.75;
    }
    // the test lights 18 of them: a blue-white flash, then rose with a blue glow
    if (kind === 1) {
      const u = stagger(caught, RANK[i], 18, 2);
      if (u > 0) {
        if (u < 0.6) fill = BLUE_HI;
        r *= 1 + 0.7 * bump(u);
        halo = Math.max(halo, u);
        if (u > 0.5) haloColor = BLUE;
      }
    }
    // the healthy step back while the sick are pointed out, so the 20 stand out
    if (kind === 0) alpha *= 1 - 0.45 * sick;
    // false alarms pop blue (and come back to full strength as they do)
    if (kind === 3) {
      const u = stagger(fa, RANK[i], 177, 0);
      alpha *= 1 - 0.45 * sick * (1 - u);
      if (u > 0) {
        fill = BLUE;
        r *= 1 + 0.9 * bump(u);
        halo = u * 0.7;
      }
    }
    if (kind === 4) {
      fill = INK;
      halo = youLit;
    }
    // the sweep and the "so many healthy" wave brighten what they pass
    if (sweepOn) alpha = Math.min(1, alpha + 0.6 * Math.exp(-(((x - sweepX) / 40) ** 2)));
    if (kind === 0 && huge > 0 && huge < 1) {
      const w = Math.exp(-(((x - hugeX) / 70) ** 2));
      r *= 1 + 0.35 * w;
      if (w > 0.3) fill = '#c4cedd';
    }

    if (!isLit) {
      alpha *= unlitFade;
    } else if (gather > 0) {
      const st = (SLOT[i] / LIT.length) * 0.35;
      const u = smooth(ramp(gather, 0.15 + st, 0.6 + st));
      const [ox, oy] = sunflower(SLOT[i], K.pitch, K.rot);
      x = lerp(x, K.x + ox, u);
      y = lerp(y, K.y + oy, u);
      r = lerp(r, K.pitch * 0.34 * (1 + 0.05 * Math.sin(life * 1.4 + PHASE[i])), u);
      if (kind === 3 && work > 0) {
        const w = bump(ramp(work, (SLOT[i] / LIT.length) * 0.5, 0.5 + (SLOT[i] / LIT.length) * 0.5));
        r *= 1 + 0.35 * w;
      }
      if (kind === 1) {
        const ci = COUNT_IDX[i];
        const cu = stagger(count, ci, 18, 0.5);
        if (cu > 0) ring = cu;
        r *= 1 + 0.3 * bump(cu) + 0.25 * bump(ramp(f1, 0, 1));
      }
    }
    if (alpha <= 0.01) continue;

    ctx.globalAlpha = alpha;
    if (halo > 0) {
      ctx.globalAlpha = alpha * 0.3 * halo;
      ctx.fillStyle = haloColor;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
    }
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 1 && halo > 0.6) {
      ctx.strokeStyle = BLUE_HI;
      ctx.lineWidth = Math.max(1.2, r * 0.28);
      ctx.beginPath();
      ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ring > 0) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = alpha * Math.min(1, ring * 2);
      ctx.beginPath();
      ctx.arc(x, y, r * (1.7 + 0.8 * bump(ring)), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // the second crowd
  const crowd2 = g(s, 'crowd2');
  if (crowd2 > 0) {
    const lit2 = g(s, 'lit2');
    const gather2 = g(s, 'gather2');
    const fade2 = 1 - ramp(gather2, 0, 0.3);
    for (let i = 0; i < N; i++) {
      const kind = KIND2[i];
      const isLit = kind === 1 || kind === 3;
      if (!isLit && fade2 <= 0) continue;
      const a = clamp((crowd2 * D2MAX * 1.2 - D2[i]) / (D2MAX * 0.2));
      if (a <= 0) continue;
      let x = G2X + (i % COLS) * P2;
      let y = G2Y + Math.floor(i / COLS) * P2;
      let r = 2.7 * (0.5 + 0.5 * a);
      let fill = kind === 1 || kind === 2 ? ROSE : GREY;
      let halo = 0;
      let alpha = a * (isLit ? 1 : fade2);
      if (isLit) {
        const u = stagger(lit2, RANK2[i], 342, 30);
        if (u > 0) {
          if (kind === 3) fill = BLUE;
          halo = u;
          r *= 1 + 0.6 * bump(u);
        }
        if (gather2 > 0) {
          const st = (SLOT2[i] / 342) * 0.35;
          const u2 = smooth(ramp(gather2, 0.15 + st, 0.6 + st));
          const [ox, oy] = sunflower(SLOT2[i], R2.pitch, life * 0.018);
          x = lerp(x, R2.x + ox, u2);
          y = lerp(y, R2.y + oy, u2);
          r = lerp(r, R2.pitch * 0.34 * (1 + 0.05 * Math.sin(life * 1.4 + PHASE[i])), u2);
        }
      } else if (kind === 2 && lit2 > 0.5) alpha *= 0.75;
      ctx.globalAlpha = alpha;
      if (halo > 0) {
        ctx.globalAlpha = alpha * 0.3 * halo;
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha;
      }
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (kind === 1 && halo > 0.6) {
        ctx.strokeStyle = BLUE_HI;
        ctx.lineWidth = Math.max(1, r * 0.28);
        ctx.beginPath();
        ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** A small test tube, tilted. */
function TestTube({ x, y, o }: { x: number; y: number; o: number }) {
  if (o < 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(18)`} opacity={o}>
      <rect x={-8} y={-26} width={16} height={46} rx={8} fill="none" stroke={INK} strokeWidth={2.5} />
      <rect x={-5} y={0} width={10} height={17} rx={5} fill={BLUE} />
      <line x1={-11} y1={-26} x2={11} y2={-26} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

const X = 800; // the column of numbers on the right

// line 8: each factor's share, and where it lands in the row 0.90 × 0.01 ÷ 0.098 ≈ 9%
const SHARES = [
  { dec: '0.90', rx: 668, color: INK },
  { dec: '0.01', rx: 796, color: AMBER },
  { dec: '0.098', rx: 916, color: INK },
];
const OPS = [752, 876];
const ROW_PCT_X = 1030;

export function Render({ s }: { s: SceneState }) {
  const appear = g(s, 'appear');
  const you = g(s, 'you');
  const tested = g(s, 'tested');
  const youSmall = smooth(g(s, 'youSmall'));
  const head = smooth(g(s, 'head'));
  const sick = g(s, 'sick');
  const twenty = smooth(g(s, 'twenty'));
  const twentyIn = ramp(g(s, 'twenty'), 0.45, 1);
  const prior = g(s, 'prior') * (1 - g(s, 'priorOut'));
  const priorName = g(s, 'priorName');
  const catchTxt = g(s, 'catchTxt');
  const c18 = g(s, 'c18');
  const fa = g(s, 'fa');
  const faTxt = g(s, 'faTxt');
  const huge = g(s, 'huge');
  const youLit = g(s, 'youLit');
  const gather = g(s, 'gather');
  const sum = smooth(g(s, 'sum'));
  const question = g(s, 'question');
  const frac = smooth(g(s, 'frac'));
  const outline = g(s, 'outline');
  const pct = g(s, 'pct');
  const not90 = g(s, 'not90');
  const strike = g(s, 'strike');
  const formula = smooth(g(s, 'formula'));
  const fNames = g(s, 'fNames');
  const f1 = g(s, 'f1');
  const f2 = g(s, 'f2');
  const f3 = g(s, 'f3');
  const row = g(s, 'row');
  const clear = g(s, 'clear');
  const side = smooth(g(s, 'side'));
  const crowd2 = g(s, 'crowd2');
  const gather2 = g(s, 'gather2');
  const pct2 = g(s, 'pct2');
  const depends = g(s, 'depends');
  const common = g(s, 'common');
  const life = g(s, 'life');
  const K = cluster1(s);

  // where "you" is drawn now
  const yu = smooth(ramp(gather, 0.15 + (70 / LIT.length) * 0.35, 0.6 + (70 / LIT.length) * 0.35));
  const [yox, yoy] = sunflower(70, K.pitch, K.rot);
  const youX = lerp(gx(YOU), K.x + yox, yu);
  const youY = lerp(gy(YOU), K.y + yoy, yu);
  const youR = lerp(DOT, K.pitch * 0.34, yu);
  const youO = you * (1 - side);

  // header: 2,000 people
  const headO = Math.min(1, appear * 8) * (1 - ramp(gather, 0, 0.3));
  const headSize = lerp(120, 56, head);
  const headY = lerp(262, 118, head);
  const peopleX = lerp(X, X + 175, head);
  const peopleY = lerp(312, 118, head);

  // slot 1 (the sick), slot 2 (the false alarms), and how they merge into 196
  const s1O = Math.min(1, sick * 3) * (1 - sum);
  const s2O = Math.min(1, fa * 6) * (1 - sum);
  const big18x = lerp(X, X, sum);
  const n178 = Math.round(177 * fa) + (fa >= 1 ? 1 : 0);
  // after the merge
  const mergeO = sum * (1 - frac);
  const n196O = ramp(sum, 0.45, 1);
  // the fraction 18 / 196 (line 7) and where its parts go in the formula (line 8)
  const numX = lerp(lerp(X, 870, frac), X + 30, formula);
  const numY = lerp(lerp(lerp(250, 388, sum), 225, frac), 248, formula);
  const numSize = lerp(lerp(lerp(100, 34, sum), 100, frac), 34, formula);
  const denX = lerp(lerp(X, 870, frac), X + 30, formula);
  const denY = lerp(lerp(240, 335, frac), 448, formula);
  const denSize = lerp(lerp(110, 100, frac), 34, formula);
  const fracO = (frac > 0 ? 1 : 0) * (1 - clear);
  const rowU = smooth(g(s, 'row'));
  const pctX = lerp(lerp(985, X, formula), ROW_PCT_X, smooth(ramp(g(s, 'row'), 0, 0.5)));
  const pctY = lerp(312, 128, formula);
  const pctSize = lerp(lerp(96, 72, formula), 60, rowU);

  // the cluster outline
  const R1 = clusterR(LIT.length, K.pitch);
  const R2r = clusterR(342, R2.pitch);
  const exampleTxt = side > 0.5 ? 'example crowds' : 'an example crowd';

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-you`}>
          <stop offset="0" stopColor={AMBER} stopOpacity={0.45} />
          <stop offset="1" stopColor={AMBER} stopOpacity={0} />
        </radialGradient>
      </defs>

      <CanvasLayer state={s} draw={drawDots} x={CV.x} y={CV.y} width={CV.w} height={CV.h} />

      {/* the outline of the 196 */}
      {outline > 0.01 && (
        <circle
          cx={K.x} cy={K.y} r={R1 + 8}
          fill="none" stroke={INK} strokeWidth={2.5} strokeOpacity={0.8}
          strokeDasharray={`${2 * Math.PI * (R1 + 8) * outline} 9999`}
          transform={`rotate(-90 ${K.x} ${K.y})`}
        />
      )}
      {gather2 > 0.6 && (
        <circle cx={R2.x} cy={R2.y} r={R2r + 8} fill="none" stroke={INK} strokeWidth={2.5}
          strokeOpacity={0.8 * ramp(gather2, 0.6, 1)} />
      )}

      {/* you */}
      {youO > 0.01 && (
        <g opacity={youO}>
          <circle cx={youX} cy={youY} r={youR * 5} fill={`url(#${ID}-you)`} />
          <circle cx={youX} cy={youY} r={youR * (2.2 + 0.15 * Math.sin(life * 3))} fill="none" stroke={AMBER} strokeWidth={3} />
          {youLit > 0.01 && (
            <circle cx={youX} cy={youY} r={youR * (2.2 + 1.4 * youLit)} fill="none" stroke={BLUE_HI} strokeWidth={2}
              opacity={1 - youLit} />
          )}
          {/* the callout: big while it is introduced, then a small tag */}
          <g opacity={1 - youSmall}>
            <line x1={youX + youR * 2.4} y1={youY - youR * 2.4} x2={youX + 34} y2={youY - 52} stroke={AMBER} strokeWidth={2} />
            <rect x={youX + 30} y={youY - 128} width={270} height={84} rx={14} fill={SHADOW} opacity={0.88} />
            <T x={youX + 50} y={youY - 86} size={34} color={AMBER} weight={700}>you</T>
            <T x={youX + 50} y={youY - 56} size={22} o={tested}>about to be tested</T>
            <TestTube x={youX + 260} y={youY - 90} o={tested} />
          </g>
          <T x={youX + youR * 2.6 + 4} y={youY - youR * 2.4 - 2} size={26} color={AMBER} weight={700} halo o={youSmall}>
            you
          </T>
          <T x={youX + youR * 2.6 + 58} y={youY - youR * 2.4 - 2} size={24} color={BLUE_HI} weight={600} halo
            o={youSmall * youLit * (1 - ramp(gather, 0.3, 0.6))}>
            positive
          </T>
        </g>
      )}

      {/* ── the column ── */}
      {headO > 0.01 && (
        <g opacity={headO}>
          <T x={X} y={headY} size={headSize} weight={700}>{fmt(countShown(appear))}</T>
          <T x={peopleX} y={peopleY} size={lerp(36, 34, head)} color={INK}>people</T>
        </g>
      )}

      {/* slot 1: the sick */}
      {s1O > 0.01 && (
        <g opacity={s1O}>
          {/* 1% (big) → slides into "sick = 1%" as 20 arrives → 18 */}
          <T x={lerp(X, X + 98, twenty)} y={lerp(250, 290, twenty)} size={lerp(100, 30, twenty)}
            weight={lerp(700, 500, twenty)} color={twenty > 0.5 ? INK : ROSE} o={1 - c18}>
            1%
          </T>
          <T x={X} y={250} size={100} weight={700} color={ROSE} o={twentyIn * (1 - c18)}>20</T>
          <T x={big18x} y={250} size={100} weight={700} color={ROSE} o={c18}>18</T>
          <T x={X + 4} y={290} size={30} o={1 - c18}>sick</T>
          <T x={X + 70} y={290} size={30} o={twenty * (1 - c18)}>=</T>
          <T x={X + 4} y={290} size={30} o={c18}>of 20 sick lit up</T>
          <g opacity={prior}>
            <T x={X + 4} y={332} size={28} color={AMBER} weight={700} o={priorName}>the prior</T>
            <T x={X + 140} y={332} size={24} color={DIM}>before any test</T>
          </g>
          <T x={X + 4} y={332} size={26} color={BLUE_HI} o={catchTxt}>the test catches 90%</T>
        </g>
      )}

      {/* slot 2: the false alarms */}
      {s2O > 0.01 && (
        <g opacity={s2O}>
          <T x={X} y={430} size={100} weight={700} color={BLUE}>{n178}</T>
          <T x={X + 4} y={470} size={30}>healthy, lit up</T>
          <g opacity={faTxt}>
            <T x={X + 4} y={508} size={24} color={DIM}>9% of</T>
            <T x={X + 74} y={508} size={24 + 6 * bump(huge)} color={huge > 0 ? INK : DIM} weight={huge > 0 ? 700 : 500}>
              1,980 healthy
            </T>
          </g>
        </g>
      )}

      {/* the merge: 18 + 178 = 196 */}
      {sum > 0.01 && (
        <g>
          <g opacity={mergeO}>
            <T x={lerp(X, X + 76, sum)} y={lerp(430, 388, sum)} size={lerp(100, 34, sum)} weight={700} color={BLUE}>
              178
            </T>
            <T x={X + 48} y={388} size={34} weight={700} color={DIM} o={ramp(sum, 0.5, 1)}>+</T>
            <T x={X + 4} y={290} size={32} o={ramp(sum, 0.5, 1)}>lit up</T>
            <T x={X} y={450} size={34} o={question}>how many are</T>
            <T x={X} y={490} size={34} o={question}>really sick?</T>
          </g>
          {/* 18 travels: slot 1 → the sum → the numerator → the formula */}
          <T x={numX} y={numY} size={numSize} weight={700} color={ROSE} anchor={frac > 0.5 && formula < 0.5 ? 'middle' : 'start'}
            o={(1 - clear) * (frac > 0 ? 1 : sum)}>
            18
          </T>
          {/* 196 */}
          <T x={denX} y={denY} size={denSize} weight={700} color={frac > 0 ? INK : BLUE_HI}
            anchor={frac > 0.5 && formula < 0.5 ? 'middle' : 'start'} o={n196O * (1 - clear)}>
            196
          </T>
          {fracO > 0.01 && (
            <line x1={805} x2={935} y1={258} y2={258} stroke={INK} strokeWidth={5} strokeLinecap="round"
              opacity={frac * (1 - formula)} />
          )}
        </g>
      )}

      {/* about 9% — the new guess */}
      {pct > 0.01 && (
        <g opacity={pct * (1 - clear)}>
          <T x={pctX} y={pctY} size={pctSize} weight={700} color={AMBER}>≈ 9%</T>
          <T x={X + 188} y={124} size={26} color={DIM} o={fNames * (1 - ramp(rowU, 0, 0.3))}>the answer</T>
        </g>
      )}
      {not90 > 0.01 && (
        <g opacity={not90}>
          <T x={870} y={450} size={48} anchor="middle" color={DIM} weight={600}>not 90%</T>
          <Strike x1={772} x2={968} y={434} u={strike} color={INK} />
        </g>
      )}

      {/* the formula: every factor a share, and the shares in one row that works out */}
      {formula > 0.01 && (
        <g opacity={1 - clear}>
          <T x={X} y={208} size={26} color={DIM} o={fNames}>= likelihood</T>
          <text x={X} y={308} fontSize={26} fontFamily={UI} opacity={fNames}>
            <tspan fill={DIM}>× </tspan>
            <tspan fill={AMBER} fontWeight={700}>prior</tspan>
          </text>
          <T x={X} y={408} size={26} color={DIM} o={fNames}>÷ evidence</T>
          <T x={X + 78} y={248} size={34} o={f1}>of 20 sick</T>
          <T x={X + 30} y={348} size={34} o={f2}>20 of 2,000</T>
          <T x={X + 98} y={448} size={34} o={f3}>of 2,000</T>
          {SHARES.map((sh, k) => {
            const u = [f1, f2, f3][k];
            if (u <= 0.01) return null;
            const r = smooth(ramp(row, 0.25 + k * 0.1, 0.8 + k * 0.1));
            const x = lerp(1078, sh.rx, r);
            const y = lerp(248 + k * 100, 128, r);
            return (
              <g key={k} opacity={u}>
                <T x={x} y={y} size={34} color={DIM} o={1 - r}>=</T>
                <T x={x + lerp(30, 0, r)} y={y} size={34} weight={700} color={sh.color}>{sh.dec}</T>
              </g>
            );
          })}
          <T x={OPS[0]} y={128} size={34} color={DIM} o={ramp(row, 0.5, 0.9)}>×</T>
          <T x={OPS[1]} y={128} size={34} color={DIM} o={ramp(row, 0.6, 1)}>÷</T>
        </g>
      )}

      {/* the end: two crowds, two clusters */}
      {side > 0.01 && (
        <g>
          <T x={640} y={72} size={34} anchor="middle" weight={600} o={side * (1 - depends)}>same test, sicker crowd</T>
          <T x={640} y={72} size={34} anchor="middle" weight={600} o={depends}>depends on how common it is</T>
          <g opacity={ramp(side, 0.5, 1)}>
            <T x={L1.x} y={452} size={84} anchor="middle" weight={700} color={AMBER}>≈ 9%</T>
            <T x={L1.x} y={494} size={32} anchor="middle">18 of 196</T>
            <T x={L1.x - clusterR(196, L1.pitch) - 24} y={240} size={34 + 4 * bump(common)} anchor="end" color={ROSE}
              weight={700}>
              1%
            </T>
            <T x={L1.x - clusterR(196, L1.pitch) - 24} y={274} size={28} anchor="end" color={ROSE}>sick</T>
          </g>
          <g opacity={Math.min(1, crowd2 * 3)}>
            <T x={R2.x + 196} y={240} size={34 + 4 * bump(common)} color={ROSE} weight={700}>10%</T>
            <T x={R2.x + 196} y={274} size={28} color={ROSE}>sick</T>
          </g>
          <T x={R2.x} y={452} size={84} anchor="middle" weight={700} color={AMBER} o={pct2}>
            ≈ 53%
          </T>
          {/* the 342 who lit up, as the dots show them: 180 sick + 162 healthy */}
          <text x={R2.x} y={494} fontSize={32} fontFamily={UI} textAnchor="middle" opacity={g(s, 'lit2')}>
            <tspan fill={ROSE} fontWeight={700}>180</tspan>
            <tspan fill={INK}> of </tspan>
            <tspan fill={ROSE} fontWeight={700}>180</tspan>
            <tspan fill={DIM}> + </tspan>
            <tspan fill={BLUE} fontWeight={700}>162</tspan>
          </text>
        </g>
      )}

      <T x={side > 0.5 ? 640 : X} y={560} size={22} color={DIM} anchor={side > 0.5 ? 'middle' : 'start'}
        o={Math.min(1, appear * 4) * (1 - 0.0 * clear) * (side > 0 && side < 1 ? Math.abs(side - 0.5) * 2 : 1)}>
        {exampleTxt}
      </T>
    </g>
  );
}
export const vizScene = () => scene;
