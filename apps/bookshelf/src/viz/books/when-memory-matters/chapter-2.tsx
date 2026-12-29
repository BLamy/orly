// When Memory Matters, chapter 2: the tape breaks into a grid of 1,169 probes; forty reach back, twenty five of
// those were already on screen; two other samples stand apart; and a ruler shows how far back the evidence sits.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  CastDefs,
  DIM,
  Glow,
  INK,
  Probe,
  RED,
  Room,
  SLATE,
  SLATE_DIM,
  SLATE_LIT,
  Tag,
  Tape,
  Tick,
  Txt,
  VIOLET,
  arc,
  arcAt,
  clamp,
  dotsPath,
  drawDash,
  hash,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'when-memory-matters-2';

// ---------------------------------------------------------------------------
// Data (plan): 1,169 scoreable natural-rate probes; 40 reach beyond the thread; 25 of those were clear.
// 364 enriched, 434 cold openers. Median furthest evidence 2,157 messages back; the on-screen check reads 10 turns.
// ---------------------------------------------------------------------------
const N = 1169;
const N_MEM = 40;
const N_CLEAR = 25;
const N_ENR = 364; // 28 × 13
const N_ABS = 434; // 31 × 14
const REACH = 2157;

const COLS = 46;
const G = { x0: 80, y0: 150 };
const gridAt = (i: number, pitch: number) => ({ x: G.x0 + (i % COLS) * pitch, y: G.y0 + Math.floor(i / COLS) * pitch });

// the forty memory-bearing probes: spread through the grid, repeatably
const MEM = (() => {
  const idx = Array.from({ length: N }, (_, i) => i).sort((a, b) => hash(a * 31 + 7) - hash(b * 31 + 7));
  return idx.slice(0, N_MEM).sort((a, b) => a - b);
})();
const MEM_SET = new Map(MEM.map((g, k) => [g, k]));
// which of the forty were already on screen (25 of them), chosen repeatably
const CLEAR = new Set(
  Array.from({ length: N_MEM }, (_, k) => k)
    .sort((a, b) => hash(a * 13 + 5) - hash(b * 13 + 5))
    .slice(0, N_CLEAR),
);
const KEPT = Array.from({ length: N_MEM }, (_, k) => k).filter((k) => !CLEAR.has(k));

// first 700 dots come straight off the tape; the rest fill in
const FROM_TAPE = 700;

// right-hand panel
const ROW = { x0: 684, y: 262, pitch: 13 };
const rowX = (k: number) => ROW.x0 + k * ROW.pitch;
const keptX = (j: number) => ROW.x0 + j * 22;
// the sketch strip of ten turns
const STRIP = { x0: 790, pitch: 36, y: 350, h: 58 };
const OLD_X = 712;

// samples after line 5, at the small pitch
const SMALL = 8;
const ENR = { x0: 572, y0: 165, cols: 28 };
const ABS = { x0: 572, y0: 330, cols: 31 };

// the ruler
const RUL = { x0: 100, x1: 1180, y: 452, amp: 26 };
const RS = (RUL.x1 - RUL.x0) / REACH;
const ARC_BOW = 390;

// fraction tokens: stacked (line 2) and in one line (line 3 on)
type Pose = { x: number; y: number; s: number };
const pose = (a: Pose, b: Pose, u: number): Pose => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u) });
const STACK = {
  num: { x: 780, y: 232, s: 76 },
  den: { x: 780, y: 344, s: 76 },
  eq: { x: 922, y: 306, s: 70 },
  rate: { x: 1100, y: 326, s: 104 },
};
const INLINE = (y: number) => ({
  num: { x: 690, y, s: 46 },
  div: { x: 748, y, s: 46 },
  den: { x: 832, y, s: 46 },
  eq: { x: 918, y, s: 46 },
  rate: { x: 1004, y, s: 46 },
});
const L1Y = 118;
const L2Y = 196;

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const go = (c: ReturnType<typeof ch>, to: number, at: number, dur: number, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  const drift = ch('drift');
  go(drift, 1, 0, D, ease.linear);

  // line 0
  const unravel = ch('unravel');
  go(unravel, 1, 0.1, 3.4, ease.linear);
  const now = ch('now');
  go(now, 1, voice.on(0, 'happening') - 0.1, 0.7);
  const legend = ch('legend');
  go(legend, 1, voice.on(0, 'concern'), 0.6);

  // line 1
  const sample = ch('sample');
  go(sample, 1, voice.on(1, 'used'), 0.6);
  const fill = ch('fill');
  go(fill, 1, voice.on(1, 'contains'), voice.after(1, 'nine') - voice.on(1, 'contains'), ease.linear);
  const big = ch('big');
  go(big, 1, voice.on(1, 'eleven'), 0.6);

  // line 2
  const forty = ch('forty');
  go(forty, 1, voice.on(2, 'Forty'), 1.6, ease.linear);
  const frac = ch('frac');
  go(frac, 1, voice.on(2, 'Forty'), 0.9, ease.move);
  const rate = ch('rate');
  go(rate, 1, voice.on(2, 'three') - 0.05, 0.6, ease.pop);

  // line 3
  const compact = ch('compact');
  go(compact, 1, voice.at(3), 0.9, ease.move);
  const lift = ch('lift');
  go(lift, 1, voice.at(3) + 0.1, 1.1, ease.move);
  const ring = ch('ring');
  go(ring, 1, voice.on(3, 'already'), 0.9, ease.linear);
  const strip = ch('strip');
  go(strip, 1, voice.on(3, 'recent'), 0.8, ease.move);
  const older = ch('older');
  go(older, 1, voice.on(3, 'older'), 0.8, ease.draw);
  const stripOut = ch('stripOut');
  go(stripOut, 1, voice.at(4) - 0.5, 0.5);

  // line 4
  const remove = ch('remove');
  go(remove, 1, voice.on(4, 'Remove'), 1.1, ease.move);
  const fifteen = ch('fifteen');
  go(fifteen, 1, voice.on(4, 'fifteen'), 0.6);
  const strict = ch('strict');
  go(strict, 1, voice.on(4, 'one point') - 0.05, 0.6, ease.pop);
  const reader = ch('reader');
  go(reader, 1, voice.on(4, 'One reader'), 0.6);
  const range = ch('range');
  go(range, 1, voice.on(4, 'range'), 0.9, ease.move);

  // line 5
  const t5 = voice.at(5);
  const panelOut = ch('panelOut');
  go(panelOut, 1, t5 - 0.9, 0.7);
  const shrink = ch('shrink');
  go(shrink, 1, t5 - 0.7, 1.2, ease.move);
  const enr = ch('enr');
  go(enr, 1, voice.on(5, 'separate'), 1.3, ease.move);
  const enrLbl = ch('enrLbl');
  go(enrLbl, 1, voice.on(5, 'adds'), 0.6);

  // line 6
  const rangeOut = ch('rangeOut');
  go(rangeOut, 1, voice.at(6), 0.5);
  const wall = ch('wall');
  go(wall, 1, voice.on(6, 'cannot'), 0.6, ease.draw);
  const bounce = ch('bounce');
  go(bounce, 1, voice.on(6, 'cannot'), 1.3, ease.linear);
  const denom = ch('denom');
  go(denom, 1, voice.on(6, 'denominator'), 0.6);

  // line 7
  const abs = ch('abs');
  go(abs, 1, voice.on(7, 'Another'), 1.4, ease.move);
  const absLbl = ch('absLbl');
  go(absLbl, 1, voice.on(7, 'four'), 0.6);
  const hold = ch('hold');
  go(hold, 1, voice.on(7, 'hold'), 0.6, ease.pop);

  // line 8
  const gridsOut = ch('gridsOut');
  go(gridsOut, 1, voice.at(8), 0.9, ease.move);
  const ruler = ch('ruler');
  go(ruler, 1, voice.at(8) + 0.2, 1.4, ease.draw);
  const far = ch('far');
  go(far, 1, voice.on(8, 'furthest'), 0.6);
  const reach = ch('reach');
  go(reach, 1, voice.on(8, 'more than'), 1.2, ease.draw);
  const ten = ch('ten');
  go(ten, 1, voice.after(8, 'back') + 0.1, 0.6);

  // line 9
  const keepOut = ch('keepOut');
  go(keepOut, 1, voice.end(8), 0.6, ease.move);
  const qWhen = ch('qWhen');
  go(qWhen, 1, voice.on(9, 'when'), 0.7, ease.move);
  const flip = ch('flip');
  go(flip, 1, voice.on(9, 'remember'), 0.5, ease.move);
  const qFar = ch('qFar');
  go(qFar, 1, voice.on(9, 'how far'), 0.7, ease.move);
  const slide = ch('slide');
  go(slide, 1, voice.on(9, 'how far'), 1.2, ease.move);

  return {
    tl,
    c: {
      drift, unravel, now, legend, sample, fill, big, forty, frac, rate, compact, lift, ring, strip, older, stripOut,
      remove, fifteen, strict, reader, range, panelOut, shrink, enr, enrLbl, rangeOut, wall, bounce, denom,
      abs, absLbl, hold, gridsOut, ruler, far, reach, ten, keepOut, qWhen, flip, qFar, slide,
    },
  };
}
const scene = buildScene();
type Key = keyof typeof scene.c;

function Fig({ x, y, s = 1, color = INK, u = 1 }: { x: number; y: number; s?: number; color?: string; u?: number }) {
  if (u <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={u}>
      <circle cy={-14} r={8} fill={color} />
      <path d="M-12 14 Q-12 -2 0 -2 Q12 -2 12 14 Z" fill={color} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const v = (k: Key) => s.get(scene.c[k]);
  const drift = v('drift');
  const wave = (x: number, y: number) => 0.5 + 0.5 * Math.sin(drift * 60 - x * 0.018 - y * 0.01);

  const unravel = v('unravel');
  const fill = v('fill');
  const forty = v('forty');
  const lift = v('lift');
  const ring = v('ring');
  const remove = v('remove');
  const shrink = v('shrink');
  const gridsOut = v('gridsOut');
  const pitch = lerp(12.5, SMALL, smooth(shrink));
  const r0 = lerp(4.4, 3, smooth(shrink));
  const gOut = smooth(gridsOut);
  const gx = (x: number) => lerp(x, 60 + (x - 60) * 0.3, gOut);
  const gy = (y: number) => lerp(y, 300 + (y - 300) * 0.3, gOut);

  // ----- main grid dots
  const blue: { x: number; y: number; r: number }[] = [];
  const violet: { x: number; y: number; r: number }[] = [];
  const hollow: { x: number; y: number; r: number }[] = [];
  const slots: { x: number; y: number; r: number }[] = [];
  const halos: { x: number; y: number; r: number }[] = [];
  const gridOpPre = 1 - smooth(span(gridsOut, 0.3, 1));
  const backHome = smooth(shrink); // the forty return to the grid on line 5
  for (let i = 0; i < N; i++) {
    let p: number;
    let sx: number;
    let sy: number;
    if (i < FROM_TAPE) {
      p = smooth(stag(unravel, i, FROM_TAPE, 260));
      sx = 80 + (i / FROM_TAPE) * 1120;
      sy = 400 + (hash(i * 5 + 1) - 0.5) * 50;
    } else {
      p = smooth(stag(fill, i - FROM_TAPE, N - FROM_TAPE, 40));
      const g0 = gridAt(i, 12.5);
      sx = g0.x;
      sy = g0.y - 16;
    }
    if (p <= 0.01) continue;
    const g = gridAt(i, pitch);
    const x = gx(lerp(sx, g.x, p));
    const y = gy(lerp(sy, g.y, p) - (i >= FROM_TAPE ? 0 : Math.sin(p * Math.PI) * 30));
    const r = (i >= FROM_TAPE ? r0 * p : r0) * (0.85 + 0.25 * wave(x, y)) * (1 - gOut * 0.4);
    const k = MEM_SET.get(i);
    if (k === undefined) {
      blue.push({ x, y, r });
      continue;
    }
    const turned = stag(forty, k, N_MEM, 8) > 0.5;
    if (!turned) {
      blue.push({ x, y, r });
      continue;
    }
    // lifted into the row (line 3), and home again (line 5)
    const away = smooth(stag(lift, k, N_MEM, 12)) * (1 - backHome);
    if (away > 0.01) slots.push({ x, y, r: r * 0.9 });
    let tx = rowX(k);
    let ty = ROW.y;
    const clear = CLEAR.has(k);
    if (!clear) {
      const j = KEPT.indexOf(k);
      tx = lerp(rowX(k), keptX(j), smooth(remove));
    } else {
      ty = ROW.y + smooth(remove) * 60;
    }
    const fade = clear ? 1 - smooth(span(remove, 0.3, 1)) : 1;
    const ax = lerp(x, tx, away);
    const ay = lerp(y, ty, away) - Math.sin(away * Math.PI) * 40;
    const ar = lerp(r * 1.45, 5.5, away);
    if (away < 0.5 && gridOpPre > 0.01) halos.push({ x: ax, y: ay, r: 11 });
    const ringed = clear && stag(ring, CLEAR.size > 0 ? [...CLEAR].indexOf(k) : 0, N_CLEAR, 6) > 0.5;
    if (away > 0.01 && fade <= 0.01) continue;
    if (ringed) hollow.push({ x: ax, y: ay, r: ar * (away > 0.01 ? fade : 1) });
    else violet.push({ x: ax, y: ay, r: ar });
  }

  // ----- the other two samples
  const enr = v('enr');
  const abs = v('abs');
  const enrDots: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < N_ENR; i++) {
    const p = smooth(stag(enr, i, N_ENR, 120));
    if (p <= 0.01) continue;
    const x = ENR.x0 + (i % ENR.cols) * SMALL;
    const y = ENR.y0 + Math.floor(i / ENR.cols) * SMALL;
    enrDots.push({ x: gx(x + (1 - p) * 500), y: gy(y), r: 3 * (1 - gOut * 0.4) });
  }
  const absDots: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < N_ABS; i++) {
    const p = smooth(stag(abs, i, N_ABS, 140));
    if (p <= 0.01) continue;
    const x = ABS.x0 + (i % ABS.cols) * SMALL;
    const y = ABS.y0 + Math.floor(i / ABS.cols) * SMALL;
    absDots.push({ x: gx(x), y: gy(y + (1 - p) * 30), r: 2.6 * p * (1 - gOut * 0.4) });
  }
  const gridOp = 1 - smooth(span(gridsOut, 0.3, 1));

  // ----- panel values
  const panelOut = v('panelOut');
  const pan = 1 - panelOut;
  const compact = smooth(v('compact'));
  const frac = smooth(v('frac'));
  const big = v('big');
  const fortyCount = Math.round(clamp(forty * (N_MEM + 8) / N_MEM) * N_MEM);
  const inl1 = INLINE(L1Y);
  const inl2 = INLINE(L2Y);
  const BIG: Pose = { x: 930, y: 318, s: 120 };
  const denP = pose(pose(BIG, STACK.den, frac), inl1.den, compact);
  const numP = pose(STACK.num, inl1.num, compact);
  const eqP = pose(STACK.eq, inl1.eq, compact);
  const rateP = pose(STACK.rate, inl1.rate, compact);
  const fillCount = Math.min(N, Math.round(FROM_TAPE + (N - FROM_TAPE) * clamp(fill * 1.03)));
  const shownN = fill > 0 ? fillCount : FROM_TAPE;
  const strip = v('strip') * (1 - v('stripOut'));
  const range = v('range');
  const rangeOut = v('rangeOut');
  // range bar: on the right on line 4, under the main grid on line 5
  const RA = { x0: lerp(700, G.x0, smooth(shrink)), w: lerp(500, 360, smooth(shrink)), y: lerp(440, 410, smooth(shrink)) };
  const pctX = (pc: number) => RA.x0 + (pc / 5) * RA.w;

  // ----- ruler
  const ruler = v('ruler');
  const far = v('far');
  const reach = v('reach');
  const rx = (m: number) => RUL.x1 - m * RS; // m messages back from the probe
  const probeX = RUL.x1;
  const farX = rx(REACH);
  const qWhen = v('qWhen');
  const qFar = v('qFar');
  const flip = v('flip');
  const slide = v('slide');
  const rulerTapeMax = Math.round(ruler * (REACH + 80));

  return (
    <g>
      <CastDefs id={ID} />
      <Room id={ID} />

      {/* line 0: the tape that becomes the grid */}
      {unravel < 1 && (
        <g opacity={1 - smooth(span(unravel, 0.1, 0.8))}>
          <Tape
            x={(m) => 80 + m * (1120 / 12627)}
            y={400}
            amp={28}
            m0={Math.floor(unravel * 1.4 * 12627)}
            m1={12626}
            scale={1120 / 12627}
            runs={[{ a: 0, b: 12626, color: SLATE }]}
          />
        </g>
      )}

      {/* the grids */}
      {gridOp > 0.01 && (
        <g opacity={gridOp}>
          {slots.length > 0 && <path d={dotsPath(slots)} fill="none" stroke={VIOLET} strokeOpacity={0.35} strokeWidth={1.2} />}
          <path d={dotsPath(blue)} fill={BLUE} opacity={0.9} />
          {halos.length > 0 && <path d={dotsPath(halos)} fill={VIOLET} opacity={0.16} />}
          <path d={dotsPath(violet)} fill={VIOLET} />
          {hollow.length > 0 && <path d={dotsPath(hollow)} fill="none" stroke={VIOLET} strokeWidth={2} />}
          {enrDots.length > 0 && <path d={dotsPath(enrDots)} fill={VIOLET} opacity={0.95} />}
          {absDots.length > 0 && <path d={dotsPath(absDots)} fill="none" stroke={SLATE_LIT} strokeWidth={1.2} opacity={0.9} />}
        </g>
      )}

      {/* line 0-1 words over the grid */}
      <Txt x={G.x0 + 287} y={118} size={64} color={BLUE} weight={700} opacity={v('now') * (1 - v('sample'))}>
        now
      </Txt>
      {v('sample') > 0.01 && (
        <Tag x={G.x0} y={124} anchor="start" color={INK} size={24} opacity={v('sample') * (1 - smooth(span(shrink, 0, 0.5))) * gridOp}>
          the natural sample
        </Tag>
      )}
      <g opacity={v('legend') * (1 - v('forty'))}>
        <Txt x={G.x0} y={496} size={24} anchor="start" color={DIM} weight={500}>
          each dot = one probe
        </Txt>
        <circle cx={G.x0 + 270} cy={488} r={6} fill={BLUE} />
        <Txt x={G.x0 + 284} y={496} size={24} anchor="start" color={BLUE} weight={600}>
          the recent thread is enough
        </Txt>
      </g>

      {/* ===== right panel: count, fraction, rates ===== */}
      {big > 0.01 && pan > 0.01 && (
        <g opacity={pan}>
          {/* the count, which becomes the denominator */}
          <Txt x={denP.x} y={denP.y} size={denP.s} weight={700} opacity={big}>
            {shownN.toLocaleString('en-US')}
          </Txt>
          <Txt x={BIG.x} y={BIG.y + 50} size={30} color={DIM} weight={500} opacity={big * (1 - frac)}>
            scoreable probes
          </Txt>
          <Txt x={BIG.x} y={BIG.y + 90} size={22} color={DIM} weight={500} opacity={big * (1 - frac)}>
            1,227 released, 1,169 scoreable
          </Txt>
          {frac > 0.01 && (
            <g>
              <Txt x={numP.x} y={numP.y} size={numP.s} weight={700} color={VIOLET} opacity={frac}>
                {String(fortyCount)}
              </Txt>
              <Txt x={STACK.num.x} y={STACK.num.y - 92} size={24} color={VIOLET} opacity={frac * (1 - compact)}>
                reach beyond the recent thread
              </Txt>
              <line x1={710} x2={710 + 140 * frac} y1={268} y2={268} stroke={INK} strokeWidth={5} opacity={1 - compact} strokeLinecap="round" />
              <Txt x={inl1.div.x} y={inl1.div.y} size={46} weight={600} opacity={compact}>
                ÷
              </Txt>
              <Txt x={eqP.x} y={eqP.y} size={eqP.s} weight={500} opacity={v('rate')}>
                =
              </Txt>
              <Txt x={rateP.x} y={rateP.y} size={rateP.s} weight={800} color={AMBER_LIT} opacity={v('rate')}>
                3.4%
              </Txt>
              <Txt
                x={lerp(STACK.rate.x, inl1.rate.x + 96, compact)}
                y={lerp(STACK.rate.y + 52, L1Y - 2, compact)}
                size={lerp(28, 24, compact)}
                color={DIM}
                anchor={compact > 0.5 ? 'start' : 'middle'}
                opacity={v('rate')}
              >
                recorded
              </Txt>
            </g>
          )}
          {/* the stricter reading */}
          {v('strict') > 0.01 && (
            <g opacity={v('strict')}>
              <Txt x={inl2.num.x} y={L2Y} size={46} weight={700} color={VIOLET}>
                15
              </Txt>
              <Txt x={inl2.div.x} y={L2Y} size={46} weight={600}>
                ÷
              </Txt>
              <Txt x={inl2.den.x} y={L2Y} size={46} weight={700}>
                1,169
              </Txt>
              <Txt x={inl2.eq.x} y={L2Y} size={46} weight={500}>
                =
              </Txt>
              <Txt x={inl2.rate.x} y={L2Y} size={46} weight={800} color={AMBER_LIT}>
                1.3%
              </Txt>
              <Txt x={inl2.rate.x + 96} y={L2Y - 2} size={24} color={DIM} anchor="start">
                stricter
              </Txt>
            </g>
          )}
          {/* row labels */}
          <Txt x={ROW.x0} y={ROW.y + 46} size={26} anchor="start" color={VIOLET} opacity={smooth(ring * 2) * (1 - v('fifteen'))}>
            25 of 40: answer already on screen
          </Txt>
          {Array.from({ length: N_MEM }, (_, k) =>
            CLEAR.has(k) && stag(ring, [...CLEAR].indexOf(k), N_CLEAR, 6) > 0.5 && remove < 0.3 ? (
              <circle key={k} cx={rowX(k)} cy={ROW.y} r={2} fill={VIOLET} opacity={lift} />
            ) : null,
          )}
          <Txt x={ROW.x0} y={ROW.y + 46} size={30} anchor="start" color={VIOLET} opacity={v('fifteen')}>
            {'40 − 25 = 15 left'}
          </Txt>
          {/* the sketch strip */}
          {strip > 0.01 && (
            <g opacity={strip}>
              {Array.from({ length: 10 }, (_, k) => {
                const x = STRIP.x0 + k * STRIP.pitch;
                const isProbe = k === 9;
                const isAnswer = k === 5;
                const u = smooth(stag(v('strip'), k, 10, 4));
                return (
                  <rect
                    key={k}
                    x={x - 10}
                    y={STRIP.y + (1 - u) * 20}
                    width={20}
                    height={STRIP.h}
                    rx={5}
                    fill={isProbe ? AMBER : isAnswer ? BLUE : SLATE_DIM}
                    stroke={isAnswer ? BLUE : 'none'}
                    opacity={u}
                  />
                );
              })}
              <Glow id={ID} name="blue" x={STRIP.x0 + 5 * STRIP.pitch} y={STRIP.y + 29} r={50} opacity={0.8} />
              <path d={`M${STRIP.x0 - 12} ${STRIP.y + STRIP.h + 12} v8 H${STRIP.x0 + 9 * STRIP.pitch + 12} v-8`} stroke={BLUE} strokeWidth={2} fill="none" />
              <Txt x={STRIP.x0 + 4.5 * STRIP.pitch} y={STRIP.y + STRIP.h + 46} size={24} color={BLUE}>
                the last 10 turns
              </Txt>
              <path d="M716 380 h14 M738 380 h14" stroke={SLATE} strokeWidth={3} strokeLinecap="round" />
              <Tick x={OLD_X} y={STRIP.y + 29} amp={29} color={VIOLET} u={v('older')} width={5} />
              {v('older') > 0.01 && (
                <path
                  d={arc(STRIP.x0 + 9 * STRIP.pitch, STRIP.y - 4, OLD_X, STRIP.y - 4, -60)}
                  stroke={VIOLET}
                  strokeWidth={2.5}
                  fill="none"
                  {...drawDash(v('older'), 560)}
                />
              )}
              <Txt x={OLD_X} y={STRIP.y + STRIP.h + 46} size={24} color={VIOLET} opacity={v('older')}>
                older citation
              </Txt>
              <Tag x={1200} y={STRIP.y + STRIP.h + 88} anchor="end" dashed size={20} color={DIM}>
                a sketch, not data
              </Tag>
            </g>
          )}
          {/* one reader */}
          {v('reader') > 0.01 && (
            <g opacity={v('reader')}>
              <Fig x={680} y={352} s={1.1} />
              <Txt x={706} y={364} size={26} anchor="start">
                one reader made these calls
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* the range: 1.3% to 3.4% */}
      {range > 0.01 && rangeOut < 1 && (
        <g opacity={range * (1 - rangeOut)}>
          <line x1={RA.x0} x2={RA.x0 + RA.w} y1={RA.y} y2={RA.y} stroke={SLATE} strokeWidth={2} />
          {[0, 1, 2, 3, 4, 5].map((pc) => (
            <line key={pc} x1={pctX(pc)} x2={pctX(pc)} y1={RA.y - 5} y2={RA.y + 5} stroke={SLATE} strokeWidth={2} />
          ))}
          <rect
            x={pctX(1.3)}
            y={RA.y - 9}
            width={(pctX(3.4) - pctX(1.3)) * smooth(range)}
            height={18}
            rx={9}
            fill={AMBER}
            opacity={0.85}
          />
          <Txt x={pctX(1.3)} y={RA.y + 44} size={30} weight={700} color={AMBER_LIT}>
            1.3%
          </Txt>
          <Txt x={pctX(3.4)} y={RA.y + 44} size={30} weight={700} color={AMBER_LIT} opacity={smooth(span(range, 0.5, 1))}>
            3.4%
          </Txt>
        </g>
      )}

      {/* line 5-7 labels and the wall */}
      {gridOp > 0.01 && (
        <g opacity={gridOp}>
          <Txt x={820} y={208} size={56} weight={700} color={VIOLET} anchor="start" opacity={v('enrLbl')}>
            364
          </Txt>
          <Txt x={938} y={206} size={26} anchor="start" opacity={v('enrLbl')}>
            added on purpose
          </Txt>
          <Txt x={820} y={244} size={22} color={DIM} anchor="start" weight={500} opacity={v('enrLbl')}>
            all need memory
          </Txt>
          <Txt x={820} y={276} size={22} color={RED} anchor="start" weight={600} opacity={v('denom') * (1 - v('abs'))}>
            kept out of the rate
          </Txt>
          {v('wall') > 0.01 && (
            <line x1={506} x2={506} y1={150} y2={150 + 310 * v('wall')} stroke={RED} strokeWidth={4} strokeDasharray="12 9" />
          )}
          {v('bounce') > 0.01 && v('bounce') < 1 && (() => {
            const b = v('bounce');
            const x = b < 0.5 ? lerp(660, 518, smooth(b * 2)) : lerp(518, 610, smooth((b - 0.5) * 2));
            return (
              <g opacity={bumpOp(b)}>
                <path d={`M${x + 90} 214 H${x} M${x + 20} 196 L${x} 214 L${x + 20} 232`} stroke={VIOLET} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })()}
          {v('denom') > 0.01 && (
            <g opacity={v('denom')}>
              <path d={`M${G.x0} 368 v8 H${G.x0 + 45 * SMALL} v-8`} stroke={INK} strokeWidth={2} fill="none" />
              <Txt x={G.x0 + (45 * SMALL) / 2} y={410} size={28}>
                {'the denominator: 1,169'}
              </Txt>
            </g>
          )}
          {/* abstention control */}
          {abs > 0.01 && (
            <g>
              <rect x={ABS.x0 - 14} y={ABS.y0 - 14} width={31 * SMALL + 20} height={14 * SMALL + 20} rx={10} fill="none" stroke={SLATE_LIT} strokeWidth={2} strokeDasharray="8 6" opacity={smooth(abs)} />
              <Txt x={850} y={378} size={56} weight={700} anchor="start" opacity={v('absLbl')}>
                434
              </Txt>
              <Txt x={972} y={376} size={26} anchor="start" opacity={v('absLbl')}>
                cold openers
              </Txt>
              <Txt x={850} y={412} size={22} color={DIM} anchor="start" weight={500} opacity={v('absLbl')}>
                scored apart, in no rate
              </Txt>
              <Txt x={696} y={430} size={110} weight={800} color={AMBER_LIT} opacity={v('hold')}>
                ?
              </Txt>
              <Txt x={850} y={446} size={26} color={AMBER_LIT} anchor="start" opacity={v('hold')}>
                will the system hold back?
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 8: which probes the median is taken over */}
      <Tag x={60} y={70} anchor="start" color={AMBER_LIT} size={24} opacity={v('gridsOut') * (1 - v('keepOut'))}>
        404 need memory: 40 sampled + 364 added on purpose
      </Tag>

      {/* ===== the ruler: how far back ===== */}
      {ruler > 0.01 && (
        <g>
          <Tape
            x={rx}
            y={RUL.y}
            amp={RUL.amp}
            m0={0}
            m1={REACH + 80}
            scale={RS}
            runs={[{ a: 1, b: Math.min(REACH + 80, rulerTapeMax), color: SLATE }]}
            left={40}
            right={1240}
          />
          <Probe id={ID} x={probeX} y={RUL.y} amp={RUL.amp} u={smooth(clamp(ruler * 3))} />
          {/* the ten turns the on-screen check reads, at the same scale */}
          {v('ten') > 0.01 && (
            <g opacity={v('ten')}>
              <rect x={rx(10)} y={RUL.y - RUL.amp - 4} width={10 * RS} height={RUL.amp * 2 + 8} fill={BLUE} opacity={0.9} />
              <path d={`M${rx(10)} ${RUL.y + RUL.amp + 10} v10 M${rx(10)} ${RUL.y + RUL.amp + 20} H${rx(10) - 60}`} stroke={BLUE} strokeWidth={2} fill="none" />
              <Txt x={rx(10) - 70} y={RUL.y + RUL.amp + 28} size={24} anchor="end" color={BLUE}>
                the on-screen check reads 10 turns
              </Txt>
            </g>
          )}
          <Glow id={ID} name="violet" x={farX} y={RUL.y} r={60} opacity={far} />
          <Tick x={farX} y={RUL.y} amp={RUL.amp * 1.3} color={VIOLET} u={far} width={5} />
          <Txt x={farX + 6} y={RUL.y + RUL.amp + 34} size={24} color={VIOLET} anchor="start" opacity={far}>
            furthest evidence
          </Txt>
          {reach > 0.01 && (
            <g>
              <path d={arc(probeX, RUL.y - RUL.amp - 14, farX, RUL.y - RUL.amp - 14, ARC_BOW)} stroke={VIOLET} strokeWidth={3.5} fill="none" {...drawDash(reach, 1500)} />
              <Txt x={640} y={338} size={104} weight={800} opacity={smooth(span(reach, 0.3, 0.9))}>
                2,157
              </Txt>
              <Txt x={640} y={398} size={28} color={DIM} weight={500} opacity={smooth(span(reach, 0.3, 0.9))}>
                messages back, the median of those 404
              </Txt>
            </g>
          )}
          {reach >= 1 &&
            (() => {
              const u = (drift * 14) % 1;
              const p = arcAt(probeX, RUL.y - RUL.amp - 14, farX, RUL.y - RUL.amp - 14, ARC_BOW, u);
              return <Glow id={ID} name="violet" x={p.x} y={p.y} r={26} opacity={Math.sin(u * Math.PI)} />;
            })()}
          {/* line 9: when to remember, how far to reach */}
          {qFar > 0.01 && (
            <g opacity={qFar}>
              <Txt x={380} y={150} size={44} weight={700} color={VIOLET}>
                how far to reach
              </Txt>
              {(() => {
                const p = arcAt(probeX, RUL.y - RUL.amp - 14, farX, RUL.y - RUL.amp - 14, ARC_BOW, lerp(0.15, 0.82, smooth(slide)) + 0.03 * Math.sin(drift * 40));
                return <circle cx={p.x} cy={p.y} r={11} fill={VIOLET} stroke={INK} strokeWidth={2.5} />;
              })()}
            </g>
          )}
          {qWhen > 0.01 && (
            <g opacity={qWhen}>
              <Txt x={1000} y={150} size={44} weight={700} color={AMBER_LIT}>
                when to remember
              </Txt>
              <line x1={1180} y1={RUL.y - RUL.amp * 1.5} x2={1100} y2={226} stroke={AMBER} strokeWidth={2} opacity={0.8} />
              <rect x={1040} y={184} width={120} height={46} rx={23} fill={SLATE_DIM} stroke={flip > 0.5 ? AMBER : SLATE} strokeWidth={2.5} />
              <circle cx={lerp(1064, 1136, smooth(flip))} cy={207} r={17} fill={flip > 0.5 ? AMBER : SLATE} />
              <Txt x={lerp(1122, 1078, smooth(flip))} y={215} size={20} color={INK} weight={700}>
                {flip > 0.5 ? 'yes' : 'no'}
              </Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
function bumpOp(b: number): number {
  return Math.min(1, Math.sin(clamp(b) * Math.PI) * 2.5);
}
export const vizScene = () => scene;
