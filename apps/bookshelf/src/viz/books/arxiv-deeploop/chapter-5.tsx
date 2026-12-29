// The Loop That Went Deep, chapter 5: the loop as a dial. Stored blocks stay put while the blocks applied grow; one
// tied rule hunts √2; the dial between attention and recurrence; the loop counts tested; 3 owned against 24 applied.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BLOCKS,
  Backdrop,
  CastDefs,
  DIM,
  GOOD,
  Glow,
  RED,
  RULE,
  RuleText,
  SIGNAL,
  SOFT,
  Slab,
  TEXT,
  Txt,
  WARM,
  clamp01,
  lerp,
  mono,
  span,
  win,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-deeploop-5';
const D = voice.duration;

// ── the book's own example: one tied update x ← x − 0.3(x² − 2), from x₀ = 2, eight visits ───────────────────
const XS: number[] = (() => {
  let x = 2;
  const out = [x];
  for (let r = 0; r < 8; r++) {
    x = x - 0.3 * (x * x - 2);
    out.push(x);
  }
  return out;
})();
const ERRS = XS.map((x) => Math.abs(x - Math.SQRT2)); // 0.586, 0.014, 0.0022, … 2.7e-8
const K = 3; // stored blocks, as in chapter 1
const TOY_C = '#a78bfa';
const SECOND = '#c4b5fd'; // recurrence
const B_ATT = '#f0abfc'; // attention

// ── times ──────────────────────────────────────────────────────────────────
const t = {
  dial: voice.on(0, 'dial'),
  fixed: voice.on(0, 'parameters stay fixed'),
  choose: voice.on(0, 'You choose'),
  l1: voice.at(1),
  tied: voice.on(1, 'single tied update'),
  sqrt2: voice.on(1, 'square root of two'),
  watch: voice.on(1, 'Watch the error'),
  log: voice.on(1, 'logarithmic'),
  tick: voice.on(1, 'visits tick by'),
  l2: voice.at(2),
  sameRule: voice.on(2, 'same rule'),
  pt6: voice.on(2, 'around point six'),
  hundredM: voice.on(2, 'a few parts'),
  eightV: voice.on(2, 'eight visits'),
  depthDid: voice.on(2, 'Depth did that'),
  newW: voice.on(2, 'not new weights'),
  l3: voice.at(3),
  spend: voice.on(3, 'spend more compute'),
  accuracy: voice.on(3, 'more accuracy'),
  without: voice.on(3, 'without touching'),
  l4: voice.at(4),
  recurrent: voice.on(4, 'Recurrent state machines'),
  fixedSize: voice.on(4, 'fixed-size state'),
  inPlace: voice.on(4, 'updated in place'),
  history: voice.on(4, 'carrying the whole history'),
  l5: voice.at(5),
  between: voice.on(5, 'sit between'),
  attention: voice.on(5, 'attention keeps'),
  recurrence: voice.on(5, 'recurrence lends'),
  onlyIf: voice.on(5, 'only if training'),
  l6: voice.at(6),
  count: voice.on(6, 'Count depth'),
  anchor: voice.on(6, 'anchor the residual'),
  trained: voice.on(6, 'the dial trained'),
  upTo: voice.on(6, 'up to seven'),
  single: voice.on(6, 'single runs'),
  l7: voice.at(7),
  own: voice.on(7, 'how many weights'),
  transformed: voice.on(7, 'how many times'),
};
const VISIT_T = (k: number) => (k === 0 ? t.tick : t.sameRule + 0.1 + (k - 1) * 0.6); // visit k (0 = the start)

// ── the dial ───────────────────────────────────────────────────────────────
const DIAL_R = 140;
const angOf = (r: number) => ((-135 + ((r - 1) / 7) * 270) * Math.PI) / 180; // from straight up, clockwise
const onRing = (cx: number, cy: number, rad: number, a: number): Pt => [cx + Math.sin(a) * rad, cy - Math.cos(a) * rad];
type DialPose = { x: number; y: number; k: number };
const POSE = {
  l0: { x: 380, y: 290, k: 1 },
  l1: { x: 170, y: 170, k: 0.5 },
  l3: { x: 640, y: 280, k: 0.9 },
  l6: { x: 420, y: 290, k: 1 },
  l7: { x: 330, y: 290, k: 0.92 },
};

// ── the cells: one cell per block ──────────────────────────────────────────
const CELL_W = 19;
const CELL_GAP = 3;
const CELL_H = 38;

// ── solver layout ──────────────────────────────────────────────────────────
const NL = { x0: 560, x1: 1180, y: 140, lo: 1.2, hi: 2.1 };
const nlx = (v: number) => lerp(NL.x0, NL.x1, (v - NL.lo) / (NL.hi - NL.lo));
const EP = { x0: 620, x1: 1160, y0: 222, y1: 462 };
const epx = (k: number) => lerp(EP.x0, EP.x1, k / 8);
const epy = (e: number) => lerp(EP.y0, EP.y1, -Math.log10(e) / 8);
const RULE_BOX = { x: 290, y: 380, w: 400, h: 86 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Cells({ x, y, n, u = 1, opacity = 1, h = CELL_H }: { x: number; y: number; n: number; u?: number; opacity?: number; h?: number }) {
  if (opacity <= 0.01) return null;
  const whole = Math.floor(n);
  const frac = n - whole;
  return (
    <g opacity={opacity}>
      {Array.from({ length: Math.ceil(n) }, (_, i) => {
        const f = i < whole ? 1 : frac;
        return <rect key={i} x={x + i * (CELL_W + CELL_GAP)} y={y - h / 2} width={CELL_W * f * u} height={h} rx={4} fill={BLOCKS[i % 3]} />;
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── where the dial is, and what it reads ──
  const m1 = win(T, t.l1, 1.0, ease.move);
  const m3 = win(T, t.l3, 1.1, ease.move);
  const m6 = win(T, t.l6 - 0.1, 1.0, ease.move);
  const m7 = win(T, t.l7 - 0.2, 1.0, ease.move);
  const lp = (a: DialPose, b: DialPose, u: number): DialPose => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), k: lerp(a.k, b.k, u) });
  let pose = lp(POSE.l0, POSE.l1, m1);
  pose = lp(pose, POSE.l3, m3);
  pose = lp(pose, POSE.l6, m6);
  pose = lp(pose, POSE.l7, m7);

  const visits = Array.from({ length: 9 }, (_, k) => win(T, VISIT_T(k), 0.45, ease.move));
  const nVisits = visits.slice(1).filter((v) => v >= 1).length;
  let R = 1;
  R = lerp(R, 8, win(T, t.choose, 2.6, ease.move));
  R = lerp(R, 1, win(T, t.l1, 0.9, ease.move));
  if (T > t.l1 + 0.9 && T < t.l3 + 0.2) R = 1 + visits.slice(2).reduce((a, v) => a + v, 0); // the knob follows the visits
  R = T >= t.l3 + 0.2 ? 8 : R;
  R = lerp(R, 1, win(T, t.l3 + 0.2, 0.9, ease.move));
  R = lerp(R, 8, win(T, t.spend - 0.1, 3.0, ease.move));
  if (T > t.spend + 3 && T < t.l6) R -= 0.25 * (0.5 - 0.5 * Math.cos((T - t.spend - 3) * 1.6)); // the knob idles, never past 7.75
  // line 6: it visits the tested loop counts, then rests at 7
  const testedP = win(T, t.trained - 0.1, 1.6, ease.linear);
  if (T > t.l6) {
    R = lerp(R, 1, win(T, t.l6, 0.8, ease.move));
    const stops = [1, 3, 5, 7];
    const f = testedP * 3;
    const k = Math.min(2, Math.floor(f));
    if (testedP > 0) R = lerp(stops[k], stops[k + 1], ease.move(clamp01(f - k)));
  }
  R = lerp(R, 8, win(T, t.l7 - 0.2, 1.0, ease.move));
  const Rround = Math.round(R);

  const dialO = win(T, 0, 0.5);
  const greenTicks = (r: number) => (T > t.l6 ? win(T, t.trained - 0.1 + [0, 0.53, 1.07, 1.6][[1, 3, 5, 7].indexOf(r)], 0.3) : 0);
  const untested = win(T, t.upTo - 0.1, 0.6) * (1 - win(T, t.l7, 0.5));

  // ── line 0: stored vs applied ──
  const barsO = Math.min(win(T, t.fixed - 0.1, 0.5), 1 - win(T, t.l1, 0.5));
  const appliedO = Math.min(win(T, t.choose - 0.15, 0.5), 1 - win(T, t.l1, 0.5));

  // ── lines 1–2: the solver ──
  const solverO = Math.min(win(T, t.tied - 0.1, 0.6), 1 - win(T, t.l3, 0.6));
  const nlO = Math.min(win(T, t.sqrt2 - 0.2, 0.6), 1 - win(T, t.l3, 0.6));
  const epO = Math.min(win(T, t.watch - 0.1, 0.6), 1 - win(T, t.l3, 0.6));
  const logO = win(T, t.log - 0.1, 0.8);
  let xNow = XS[0];
  visits.forEach((v, k) => {
    if (k > 0 && v > 0) xNow = lerp(XS[k - 1], XS[k], v);
  });
  const pulse = visits.slice(1).reduce((m, v) => Math.max(m, v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0), 0);
  const v0Lbl = win(T, t.pt6 - 0.1, 0.5);
  const v8Lbl = win(T, t.hundredM - 0.1, 0.6, ease.pop);
  const sameW = win(T, t.newW - 0.1, 0.5);

  // ── lines 3–5: the neighbours ──
  const ttcO = Math.min(win(T, t.spend - 0.1, 0.6), 1 - win(T, t.l4 + 0.6, 0.6));
  const accU = clamp01((R - 1) / 7) * (T > t.l3 + 1 && T < t.l5 + 0.5 ? 1 : 0);
  const accO = Math.min(win(T, t.accuracy - 0.6, 0.5), 1 - win(T, t.l4 + 0.6, 0.6));
  const withoutO = span(T, t.without - 0.1, t.l4 + 1.0, 0.5, 0.4);
  const recO = Math.min(win(T, t.recurrent - 0.1, 0.6), 1 - win(T, t.recurrence - 0.1, 0.5));
  const inPlaceO = win(T, t.inPlace - 0.1, 0.5);
  const tapeO = win(T, t.history - 0.1, 0.5);
  const attO = Math.min(win(T, t.attention - 0.1, 0.6), 1 - win(T, t.l6 - 0.1, 0.5));
  const recuO = Math.min(win(T, t.recurrence - 0.1, 0.6), 1 - win(T, t.l6 - 0.1, 0.5));
  const ltO = Math.min(win(T, t.between - 0.1, 0.5), 1 - win(T, t.l6 - 0.1, 0.5));
  const ifO = Math.min(win(T, t.onlyIf - 0.1, 0.5), 1 - win(T, t.l6 - 0.1, 0.5));

  // ── line 6 ──
  const ruleO = Math.min(win(T, t.anchor - 0.1, 0.6), 1 - win(T, t.l7 - 0.2, 0.5));
  const nO = Math.min(win(T, t.count - 0.1, 0.6), 1 - win(T, t.l7 - 0.2, 0.5));
  const testedLbl = Math.min(win(T, t.trained - 0.1, 0.6), 1 - win(T, t.l7 - 0.2, 0.5));

  // ── line 7 ──
  const ownO = win(T, t.l7 - 0.1, 0.6);
  const ownLbl = win(T, t.own - 0.1, 0.5);
  const trU = win(T, t.l7 + 0.1, 1.2, ease.linear);
  const trLbl = win(T, t.transformed - 0.1, 0.5);

  // ── the dial ──
  const dial = (() => {
    const { x, y, k } = pose;
    const r = DIAL_R * k;
    const showNums = k > 0.7;
    const a = angOf(R);
    const tip = onRing(x, y, r * 0.78, a);
    const arc = (r0: number, r1: number, rad: number) => {
      const p0 = onRing(x, y, rad, angOf(r0));
      const p1 = onRing(x, y, rad, angOf(r1));
      const large = angOf(r1) - angOf(r0) > Math.PI ? 1 : 0;
      return `M${p0[0]},${p0[1]} A${rad},${rad} 0 ${large} 1 ${p1[0]},${p1[1]}`;
    };
    return (
      <g opacity={dialO}>
        <Glow x={x} y={y} r={r * 1.6} color={SIGNAL} opacity={0.35} />
        {/* the track */}
        <path d={arc(1, 8, r * 1.2)} fill="none" stroke="#273349" strokeWidth={12 * k} strokeLinecap="round" />
        {R > 1.01 && <path d={arc(1, R, r * 1.2)} fill="none" stroke={SIGNAL} strokeWidth={12 * k} strokeLinecap="round" />}
        {untested > 0 && <path d={arc(7, 8, r * 1.2)} fill="none" stroke={DIM} strokeWidth={14 * k} strokeDasharray="6 6" opacity={untested} />}
        {Array.from({ length: 8 }, (_, i) => {
          const rr = i + 1;
          const g = greenTicks(rr);
          const p0 = onRing(x, y, r * 1.09, angOf(rr));
          const p1 = onRing(x, y, r * 1.31, angOf(rr));
          const pn = onRing(x, y, r * 1.5, angOf(rr));
          const lit = rr <= Rround + 0.01;
          return (
            <g key={rr}>
              <line x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={g > 0 ? GOOD : lit ? '#fff7ed' : SOFT} strokeWidth={(g > 0 ? 6 : 3) * k} strokeLinecap="round" />
              {g > 0 && <circle cx={pn[0]} cy={pn[1]} r={22 * k} fill={GOOD} opacity={0.22 * g} />}
              {showNums && (
                <Txt x={pn[0]} y={pn[1]} size={26 * k} weight={700} color={g > 0 ? GOOD : rr === 8 && untested > 0 ? DIM : lit ? TEXT : SOFT}>
                  {rr}
                </Txt>
              )}
            </g>
          );
        })}
        {/* the knob */}
        <circle cx={x} cy={y + 8 * k} r={r} fill="#05070c" opacity={0.6} />
        <circle cx={x} cy={y} r={r} fill={`url(#${UID}-knob)`} />
        <circle cx={x} cy={y} r={r - 2} fill="none" stroke="#94a3b8" strokeWidth={2.5} opacity={0.6} />
        {Array.from({ length: 36 }, (_, i) => {
          const aa = (i / 36) * Math.PI * 2;
          const p0 = onRing(x, y, r * 0.9, aa);
          const p1 = onRing(x, y, r * 0.97, aa);
          return <line key={i} x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke="#cbd5e1" strokeWidth={1.5} opacity={0.25} />;
        })}
        <line x1={onRing(x, y, r * 0.55, a)[0]} y1={onRing(x, y, r * 0.55, a)[1]} x2={tip[0]} y2={tip[1]} stroke={SIGNAL} strokeWidth={8 * k} strokeLinecap="round" />
        <circle cx={tip[0]} cy={tip[1]} r={9 * k} fill="#fff7ed" />
        <Txt x={x} y={y - 8 * k} size={70 * k} weight={800} color={TEXT}>
          {Rround}
        </Txt>
        <Txt x={x} y={y + 44 * k} size={Math.max(20, 24 * k)} color={SOFT} opacity={k > 0.6 ? 1 : 0}>
          loops R
        </Txt>
      </g>
    );
  })();

  // the tape of tokens feeding the recurrent state (line 4)
  const REC = { x: 1060, y: 270 };

  return (
    <g>
      <CastDefs id={UID} />
      <defs>
        <radialGradient id={`${UID}-knob`} cx="0.38" cy="0.32" r="0.85">
          <stop offset="0" stopColor="#3a4660" />
          <stop offset="0.6" stopColor="#1b2333" />
          <stop offset="1" stopColor="#0d121c" />
        </radialGradient>
      </defs>
      <Backdrop id={UID} T={T} cx={pose.x} cy={pose.y} r={480} />

      {dial}

      {/* line 0: stored vs applied, one cell per block */}
      <g opacity={barsO}>
        <Txt x={660} y={176} size={28} anchor="start">stored blocks</Txt>
        <Txt x={660 + 3 * (CELL_W + CELL_GAP) + 16} y={222} size={36} anchor="start" weight={700} color={TEXT}>
          K = 3 · fixed
        </Txt>
        <Cells x={660} y={222} n={K} />
      </g>
      <g opacity={appliedO}>
        <Txt x={660} y={300} size={28} anchor="start">blocks applied</Txt>
        <Cells x={660} y={346} n={K * R} />
        <Txt x={660} y={408} size={34} anchor="start" weight={700} color={WARM}>
          N = 3 × {Rround} = {3 * Rround}
        </Txt>
      </g>

      {/* lines 1–2: one tied rule hunts √2 */}
      {solverO > 0 && (
        <g opacity={solverO}>
          {pulse > 0 && <Glow x={RULE_BOX.x} y={RULE_BOX.y} r={260} color={TOY_C} opacity={pulse * 0.8} />}
          <Slab id={UID} x={RULE_BOX.x} y={RULE_BOX.y} w={RULE_BOX.w} h={RULE_BOX.h} color={TOY_C} dots={false} lit={pulse} />
          <Txt x={RULE_BOX.x} y={RULE_BOX.y} size={32} font={mono} weight={700} color={TEXT} halo={false}>
            x ← x − 0.3(x² − 2)
          </Txt>
          <path d={`M${RULE_BOX.x + 150},${RULE_BOX.y - 52} C${RULE_BOX.x + 120},${RULE_BOX.y - 130} ${RULE_BOX.x - 120},${RULE_BOX.y - 130} ${RULE_BOX.x - 150},${RULE_BOX.y - 52}`} fill="none" stroke={TOY_C} strokeWidth={3} strokeDasharray="9 7" strokeDashoffset={-T * 20} />
          <path d={`M${RULE_BOX.x - 150},${RULE_BOX.y - 52} l-3,-15 M${RULE_BOX.x - 150},${RULE_BOX.y - 52} l13,-7`} stroke={TOY_C} strokeWidth={3} strokeLinecap="round" />
          <Txt x={RULE_BOX.x} y={RULE_BOX.y + 70} size={24} color={TOY_C}>
            same rule every visit
          </Txt>
          <Txt x={RULE_BOX.x} y={RULE_BOX.y + 102} size={22} color={SOFT} opacity={1 - sameW}>
            toy, computed
          </Txt>
          <Txt x={RULE_BOX.x} y={RULE_BOX.y + 102} size={24} color={TEXT} opacity={sameW}>
            8 visits, no new weights
          </Txt>
        </g>
      )}
      {nlO > 0 && (
        <g opacity={nlO}>
          <line x1={NL.x0} y1={NL.y} x2={NL.x1} y2={NL.y} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
          {[1.2, 1.5, 1.8, 2.1].map((v) => (
            <line key={v} x1={nlx(v)} y1={NL.y - 8} x2={nlx(v)} y2={NL.y + 8} stroke={SOFT} strokeWidth={2} />
          ))}
          <line x1={nlx(Math.SQRT2)} y1={NL.y - 26} x2={nlx(Math.SQRT2)} y2={NL.y + 26} stroke={GOOD} strokeWidth={4} />
          <Txt x={nlx(Math.SQRT2)} y={NL.y - 48} size={28} color={GOOD} weight={700}>√2 = 1.414</Txt>
          <Txt x={nlx(2)} y={NL.y - 34} size={22} color={SOFT}>start: 2</Txt>
          <Glow x={nlx(xNow)} y={NL.y} r={36} color={SIGNAL} />
          <circle cx={nlx(xNow)} cy={NL.y} r={11} fill={SIGNAL} stroke="#fff7ed" strokeWidth={2} />
        </g>
      )}
      {epO > 0 && (
        <g opacity={epO}>
          {Array.from({ length: 9 }, (_, d) => (
            <line key={d} x1={EP.x0} y1={lerp(EP.y0, EP.y1, d / 8)} x2={EP.x1} y2={lerp(EP.y0, EP.y1, d / 8)} stroke="#334155" strokeWidth={1.2} opacity={logO} />
          ))}
          <line x1={EP.x0} y1={EP.y0 - 6} x2={EP.x0} y2={EP.y1} stroke={SOFT} strokeWidth={2.5} />
          <line x1={EP.x0} y1={EP.y1} x2={EP.x1} y2={EP.y1} stroke={SOFT} strokeWidth={2.5} />
          {[0, 4, 8].map((d) => (
            <Txt key={d} x={EP.x0 - 12} y={lerp(EP.y0, EP.y1, d / 8)} size={22} color={SOFT} anchor="end">
              {d === 0 ? '10⁰' : d === 4 ? '10⁻⁴' : '10⁻⁸'}
            </Txt>
          ))}
          <Txt x={EP.x0} y={EP.y0 - 30} size={24} anchor="start">error = distance from √2</Txt>
          <Txt x={(EP.x0 + EP.x1) / 2} y={EP.y1 + 28} size={22} color={SOFT}>visits</Txt>
          <Txt x={EP.x0} y={EP.y1 + 28} size={22} color={SOFT}>0</Txt>
          <Txt x={EP.x1} y={EP.y1 + 28} size={22} color={SOFT}>8</Txt>
          {visits.map((v, k) => {
            if (v <= 0) return null;
            const prev = k > 0 ? [epx(k - 1), epy(ERRS[k - 1])] : null;
            const cur: Pt = [epx(k), epy(ERRS[k])];
            return (
              <g key={k}>
                {prev && <line x1={prev[0]} y1={prev[1]} x2={lerp(prev[0], cur[0], v)} y2={lerp(prev[1], cur[1], v)} stroke={SIGNAL} strokeWidth={4} strokeLinecap="round" />}
                {v >= 1 && <circle cx={cur[0]} cy={cur[1]} r={7} fill={SIGNAL} />}
              </g>
            );
          })}
          <Txt x={epx(0) + 16} y={epy(ERRS[0]) + 2} size={24} anchor="start" color={TEXT} opacity={v0Lbl}>2 − √2 = 0.586</Txt>
          {v8Lbl > 0 && (
            <g opacity={clamp01(v8Lbl * 1.4)}>
              <circle cx={epx(8)} cy={epy(ERRS[8])} r={18} fill="none" stroke={WARM} strokeWidth={3} />
              <line x1={epx(8)} y1={epy(ERRS[8]) - 18} x2={epx(8) - 10} y2={EP.y0 + 92} stroke={WARM} strokeWidth={2} opacity={0.7} />
              <Txt x={EP.x1} y={EP.y0 + 70} size={30} anchor="end" weight={700} color={WARM}>
                error 2.7 × 10⁻⁸
              </Txt>
            </g>
          )}
          <Txt x={EP.x1} y={EP.y0 + 10} size={24} anchor="end" color={TEXT} opacity={nVisits > 0 ? 1 : 0}>
            {`visit ${nVisits}`}
          </Txt>
        </g>
      )}

      {/* line 3: test-time compute, and accuracy rising as the dial turns */}
      <g opacity={ttcO}>
        <Txt x={220} y={150} size={30} weight={700} color={WARM}>test-time compute</Txt>
        <Txt x={220} y={190} size={24} color={SOFT}>more thinking per answer,</Txt>
        <Txt x={220} y={222} size={24} color={SOFT}>same weights</Txt>
      </g>
      {accO > 0 && (
        <g opacity={accO}>
          <rect x={196} y={280} width={48} height={180} rx={10} fill="none" stroke={SOFT} strokeWidth={2} />
          <rect x={202} y={454 - 168 * (0.15 + 0.85 * accU)} width={36} height={168 * (0.15 + 0.85 * accU)} rx={6} fill={GOOD} />
          <Txt x={220} y={490} size={24} color={GOOD}>accuracy ↑</Txt>
        </g>
      )}
      <Txt x={pose.x} y={pose.y + 232} size={24} color={TEXT} opacity={withoutO}>
        weights untouched
      </Txt>

      {/* line 4: the recurrent state */}
      {recO > 0 && (
        <g opacity={recO}>
          <Txt x={REC.x} y={96} size={30} weight={700} color={SECOND}>recurrent state machine</Txt>
          <rect x={REC.x - 100} y={REC.y - 46} width={200} height={92} rx={16} fill="#111827" stroke={SECOND} strokeWidth={4} />
          <Txt x={REC.x} y={REC.y - 12} size={24} color={TEXT} opacity={win(T, t.fixedSize - 0.1, 0.4)}>one fixed-size</Txt>
          <Txt x={REC.x} y={REC.y + 18} size={24} color={TEXT} opacity={win(T, t.fixedSize - 0.1, 0.4)}>state</Txt>
          <g opacity={inPlaceO}>
            <path d={`M${REC.x + 60},${REC.y - 50} C${REC.x + 60},${REC.y - 110} ${REC.x - 60},${REC.y - 110} ${REC.x - 60},${REC.y - 50}`} fill="none" stroke={SECOND} strokeWidth={3} strokeDasharray="9 7" strokeDashoffset={-T * 20} />
            <path d={`M${REC.x - 60},${REC.y - 50} l-7,-13 M${REC.x - 60},${REC.y - 50} l8,-12`} stroke={SECOND} strokeWidth={3} strokeLinecap="round" />
            <Txt x={REC.x} y={REC.y - 120} size={22} color={SECOND}>same rule, in place</Txt>
          </g>
          {tapeO > 0 &&
            Array.from({ length: 9 }, (_, n) => {
              const ph = (((T - t.history) * 0.45 + n / 9) % 1 + 1) % 1;
              const x = lerp(REC.x + 160, REC.x + 4, ph);
              const y = lerp(REC.y + 190, REC.y + 50, ph);
              return <rect key={n} x={x - 12} y={y - 9} width={24} height={18} rx={4} fill={SOFT} opacity={tapeO * (ph < 0.85 ? 0.85 : (1 - ph) * 5)} />;
            })}
          <Txt x={REC.x} y={REC.y + 216} size={22} color={SOFT} opacity={tapeO}>the whole history, squeezed in</Txt>
        </g>
      )}

      {/* line 5: between the two */}
      {attO > 0 && (
        <g opacity={attO}>
          {Array.from({ length: 5 }, (_, i) => {
            const xi = 120 + i * 50;
            return (
              <g key={i}>
                {Array.from({ length: 5 }, (_, j) =>
                  j > i ? <path key={j} d={`M${xi},${300} Q${(xi + 120 + j * 50) / 2},${300 - 22 * (j - i)} ${120 + j * 50},${300}`} fill="none" stroke={B_ATT} strokeWidth={2} opacity={0.8} /> : null,
                )}
                <rect x={xi - 14} y={300} width={28} height={22} rx={5} fill={B_ATT} />
              </g>
            );
          })}
          <Txt x={220} y={190} size={30} weight={700} color={B_ATT}>attention</Txt>
          <Txt x={220} y={370} size={26} color={TEXT}>exact memory</Txt>
        </g>
      )}
      <Txt x={REC.x} y={96} size={30} weight={700} color={SECOND} opacity={recuO}>recurrence</Txt>
      {recuO > 0 && (
        <g opacity={recuO}>
          <rect x={REC.x - 100} y={REC.y - 46} width={200} height={92} rx={16} fill="#111827" stroke={SECOND} strokeWidth={4} />
          <path d={`M${REC.x + 60},${REC.y - 50} C${REC.x + 60},${REC.y - 110} ${REC.x - 60},${REC.y - 110} ${REC.x - 60},${REC.y - 50}`} fill="none" stroke={SECOND} strokeWidth={3} strokeDasharray="9 7" strokeDashoffset={-T * 20} />
          <Txt x={REC.x} y={REC.y + 2} size={24} color={TEXT}>same weights</Txt>
          <Txt x={REC.x} y={REC.y + 100} size={26} color={TEXT}>parameter thrift</Txt>
        </g>
      )}
      <Txt x={640} y={76} size={34} weight={700} color={SIGNAL} opacity={ltO}>looped transformer</Txt>
      {ifO > 0 && (
        <g opacity={ifO}>
          <rect x={430} y={448} width={420} height={44} rx={22} fill="none" stroke={RED} strokeWidth={2.5} strokeDasharray="10 6" strokeDashoffset={-T * 16} />
          <Txt x={640} y={470} size={26} color={RED}>…if training survives the revisits</Txt>
        </g>
      )}

      {/* line 6: the tested range and the rule */}
      <Txt x={pose.x} y={60} size={28} color={GOOD} opacity={testedLbl}>tested: 1 · 3 · 5 · 7 loops</Txt>
      <Txt x={pose.x + 150} y={500} size={24} color={DIM} anchor="start" opacity={untested}>beyond 7: not tested</Txt>
      <RuleText x={940} y={220} exp="½" size={46} color={RULE} opacity={ruleO} only="a" />
      <Txt x={940} y={290} size={32} opacity={nO}>N = blocks × loops</Txt>
      <Txt x={940} y={370} size={22} color={SOFT} opacity={testedLbl}>GPT-2 small and medium,</Txt>
      <Txt x={940} y={400} size={22} color={SOFT} opacity={testedLbl}>one run each</Txt>

      {/* line 7: owned against transformed */}
      <g opacity={ownO}>
        <Txt x={600} y={190} size={30} anchor="start">weights owned</Txt>
        <Cells x={600} y={240} n={K} h={46} />
        <Txt x={600 + 3 * (CELL_W + CELL_GAP) + 20} y={240} size={60} weight={800} anchor="start" opacity={ownLbl}>3</Txt>
      </g>
      <g opacity={ownO}>
        <Txt x={600} y={320} size={30} anchor="start">blocks the signal passes through</Txt>
        <Cells x={600} y={370} n={K * 8 * trU} h={46} />
        <Txt x={600 + 24 * (CELL_W + CELL_GAP) - CELL_GAP} y={436} size={60} weight={800} anchor="end" color={WARM} opacity={trLbl}>
          3 × 8 = 24
        </Txt>
      </g>
    </g>
  );
}
export const vizScene = () => scene;
