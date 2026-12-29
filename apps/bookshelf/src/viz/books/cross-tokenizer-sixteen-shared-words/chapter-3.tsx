// Sixteen Shared Words, chapter 3: the skipped group, enlarged and weighed (probabilities, logs, the squared gap),
// filled by a weight λ; then the measured scores against that weight, all below the strict baseline, the gradient
// arrows that suggest why, and the book's three steps as miniatures.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  ArrowRight, Block, C, CastDefs, Dust, GROUPS, Halo, MadeUp, MiniComb, MiniPlot, MiniRibbon, Numeral, SENT, SWEEP_L, SWEEP_QL,
  S_CUT, T_CUT, Txt, clamp01, glyph, lerp, life, mono, pr, ui,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'cross-tokenizer-sixteen-shared-words-3';
const on = voice.on;

const T = {
  groups: on(0, 'groups'),
  skips: on(0, 'skips'),
  extra: on(0, 'extra'),
  l1: voice.at(1),
  probability: on(1, 'probability'),
  observed: on(1, 'observed'),
  multiply: on(1, 'multiply'),
  l2: voice.at(2),
  logs: on(2, 'logarithms'),
  turns: on(2, 'turns'),
  squares: on(2, 'squares'),
  difference: on(2, 'difference'),
  twoSpan: on(2, 'two'),
  l3: voice.at(3),
  controls: on(3, 'controls'),
  positive: on(3, 'positive'),
  fills: on(3, 'fills'),
  l4: voice.at(4),
  better: on(4, 'better'),
  measures: on(4, 'measures'),
  accuracy: on(4, 'accuracy'),
  sweeping: on(4, 'sweeping'),
  l5: voice.at(5),
  full: on(5, 'full'),
  thirty2: on(5, 'thirty-two'),
  noAdded: on(5, 'no'),
  l6: voice.at(6),
  tested: on(6, 'tested'),
  below: on(6, 'below'),
  thirty1: on(6, 'thirty-one'),
  l7: voice.at(7),
  three: on(7, 'three'),
  all2: on(7, 'all#2'),
  spanLoss: on(7, 'span'),
  l8: voice.at(8),
  span8: on(8, 'span'),
  agrees: on(8, 'agrees'),
  against: on(8, 'sometimes'),
  relative: on(8, 'relative'),
  grows: on(8, 'while'),
  l9: voice.at(9),
  response: on(9, 'response'),
  align: on(9, 'align'),
  compare: on(9, 'compare'),
  judge: on(9, 'judge'),
  more: on(9, 'More'),
};

// ── the group, full size ─────────────────────────────────────────────────
const GX0 = 280; // byte 2
const GBW = 120;
const SYc = 230;
const TYc = 382;
const BH = 96;
const FR = { x: 264, y: 124, w: 752, h: 364 };
const FCX = FR.x + FR.w / 2;
const FCY = FR.y + FR.h / 2;
// log bars
const LX0 = 280;
const LSC = 400; // px per unit of log
const LOGS = { s: Math.log(0.25), t1: Math.log(0.5), t2: Math.log(0.4) };
const SEND = LX0 - LOGS.s * LSC; // 834.5
const T1END = LX0 - LOGS.t1 * LSC;
const TEND = LX0 - (LOGS.t1 + LOGS.t2) * LSC; // 923.8
const GAP = TEND - SEND;

// the mini ribbon the chapter starts from
const MBW = 40;

// ── the plot ─────────────────────────────────────────────────────────────
const PX = (l: number) => 200 + (l / 1.5) * 880;
const PY = (v: number) => 470 - (v - 30.9) * 154.5;
const PAIRS = [
  { name: 'Qwen → Llama', base: 32.86, v: SWEEP_QL },
  { name: 'Granite → Phi', base: 42.49, v: [42.49, 41.88, 41.81, 42.09, 41.42, 42.02, 41.69] },
  { name: 'Granite → Qwen', base: 47.35, v: [47.35, 47.03, 47.08, 46.82, 46.51, 46.79, 46.55] },
];
const MX = (l: number) => 430 + (l / 1.5) * 470;
const MBASE = [136, 256, 376];
const MY = (j: number, v: number) => MBASE[j] + (PAIRS[j].base - v) * 77;
const LAND = SWEEP_L.map((_, i) => (i === 0 ? T.thirty2 : T.tested + (i - 1) * 0.36));

// ── the arrows ───────────────────────────────────────────────────────────
const AO = { x: 470, y: 360 };
const AL = 220;
const COS0 = 0.03;
const COS1 = -0.021;
const R0 = 0.294;
const R1 = 1.942;
const GQ0 = -0.36;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Arrow({ x, y, dx, dy, color, w = 9, op = 1 }: { x: number; y: number; dx: number; dy: number; color: string; w?: number; op?: number }) {
  const len = Math.hypot(dx, dy);
  if (op <= 0.01 || len < 2) return null;
  const ux = dx / len;
  const uy = dy / len;
  const head = Math.min(26, len * 0.6);
  const bx = x + dx - ux * head;
  const by = y + dy - uy * head;
  const px = -uy * head * 0.55;
  const py = ux * head * 0.55;
  return (
    <g opacity={op}>
      <line x1={x} y1={y} x2={bx} y2={by} stroke={color} strokeWidth={w + 10} strokeLinecap="round" opacity={0.15} />
      <line x1={x} y1={y} x2={bx} y2={by} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={`M${x + dx},${y + dy} L${bx + px},${by + py} L${bx - px},${by - py} Z`} fill={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);

  // ── the group ──
  const zoom = pr(t, T.groups, 1.5);
  const others = 1 - pr(t, T.groups, 0.8);
  const probs = pr(t, T.probability, 0.6, ease.enter) * (1 - pr(t, T.l2, 0.5));
  const compact = pr(t, T.probability - 0.2, 0.7);
  const arcs = pr(t, T.observed, 0.9, ease.draw) * (1 - pr(t, T.l2, 0.5));
  const times = pr(t, T.multiply, 0.5, ease.pop) * (1 - pr(t, T.l2 + 0.6, 0.5));
  const morphIn = pr(t, T.turns, 1.2);
  const back3 = pr(t, T.l3, 1.2);
  const morph = morphIn * (1 - back3);
  const lettersOp = (1 - pr(t, T.logs, 0.5) * (1 - back3)) * (1 - pr(t, T.l4, 0.5));
  const frameOp = 1 - pr(t, T.logs, 0.6) * (1 - back3);
  const fillP = pr(t, T.fills, 0.8);
  const leave4 = pr(t, T.l4, 1.3);
  const groupOp = 1 - pr(t, T.l4 + 0.4, 1.0);
  const gk = lerp(lerp(1, 0.6, back3), 0.22, leave4);
  const gcx = lerp(lerp(FCX, 420, back3), 150, leave4);
  const gcy = lerp(lerp(FCY, 300, back3), 96, leave4);
  // the ribbon's byte width and where byte 5 sits, as the camera closes in on the group
  const bw = lerp(MBW, GBW, zoom);
  const bc = lerp(8, 5, zoom);
  const bxAt = (b: number) => FCX + (b - bc) * bw;
  const rowS = lerp(268, SYc, zoom);
  const rowT = lerp(330, TYc, zoom);
  const bh = lerp(50, BH, zoom);
  const fs = lerp(30, 60, zoom);
  const frameShow = zoom; // the group's own frame grows with it

  const groupBlocks = (() => {
    const out: ReactElement[] = [];
    const blk = (row: 'student' | 'teacher', a: number, b: number, key: string, op: number) => {
      const y = row === 'student' ? rowS : rowT;
      let x0 = bxAt(a) + 4;
      let x1 = bxAt(b) - 4;
      let y0 = y - bh / 2;
      let h = bh;
      if (morph > 0) {
        // into a bar on the log line
        let tx0 = LX0;
        let tx1 = SEND;
        if (row === 'teacher') {
          tx0 = a === 2 ? LX0 : T1END;
          tx1 = a === 2 ? T1END : TEND;
        }
        x0 = lerp(x0, tx0, morph);
        x1 = lerp(x1, tx1, morph);
        y0 = lerp(y0, y - 25, morph);
        h = lerp(h, 50, morph);
      }
      out.push(
        <Block key={key} id={ID} x={x0} y={y0} w={x1 - x0} h={h} tone={row} op={op} r={lerp(14, 8, morph)}
          lit={Math.exp(-((((x0 + x1) / 2 - (((t * 90) % 1500) - 200)) / 160) ** 2)) * 0.4} />,
      );
      return { x0, x1, y };
    };
    S_CUT.forEach(([a, b], i) => blk('student', a, b, `s${i}`, a === 2 ? 1 : others));
    T_CUT.forEach(([a, b], i) => blk('teacher', a, b, `t${i}`, a === 2 || a === 5 ? 1 : others));
    return out;
  })();

  // letters: on their byte cells, then gathered to the left of each block once probabilities are shown
  const letterText = (row: 'student' | 'teacher') => {
    const y = row === 'student' ? rowS : rowT;
    const cut = row === 'student' ? S_CUT : T_CUT;
    return cut.map(([a, b], bi) => {
      const inGroup = a >= 2 && b <= 8;
      const op = inGroup ? 1 : others;
      if (op <= 0.01) return null;
      return (
        <text key={`${row}${bi}`} y={y + fs * 0.36} fontSize={fs} textAnchor="middle" fontFamily={mono} style={{ fontFamily: mono }} fontWeight={600}
          fill={C.white} opacity={lettersOp * op}>
          {SENT.slice(a, b).split('').map((ch, jj) => {
            const j = a + jj;
            const cell = bxAt(j + 0.5);
            const left = bxAt(a) + 22;
            const cx = left + (jj + 0.5) * fs * 0.62;
            const x = inGroup ? lerp(cell, cx, compact) : cell;
            const isSpace = ch === ' ';
            return (
              <tspan key={j} x={x} fill={isSpace ? C.grey : C.white} fillOpacity={isSpace ? 0.7 : 1}>
                {glyph(ch)}
              </tspan>
            );
          })}
        </text>
      );
    });
  };
  // the other groups' frames (only at the start)
  const otherFrames =
    others > 0.01
      ? GROUPS.map((g, i) => {
          if (i === 1) return null;
          const x = bxAt(g.a) + 1;
          const w = (g.b - g.a) * bw - 2;
          return (
            <g key={i} opacity={others}>
              <rect x={x - 3} y={rowS - bh / 2 - 12} width={w + 6} height={rowT - rowS + bh + 24} rx={12} fill={C.strict} opacity={0.08} />
              <rect x={x - 3} y={rowS - bh / 2 - 12} width={w + 6} height={rowT - rowS + bh + 24} rx={12} fill="none" stroke={C.strict} strokeWidth={2.5} />
              <rect x={x + w / 2 - 4} y={rowS + bh / 2 + 2} width={8} height={rowT - rowS - bh - 4} rx={4} fill={C.strict} />
            </g>
          );
        })
      : null;

  // the skipped group's frame
  const fx = lerp(bxAt(2) - 3 + 1, FR.x, zoom);
  const fw = lerp(6 * bw + 4, FR.w, zoom);
  const fy = lerp(rowS - bh / 2 - 12, FR.y, zoom);
  const fh = lerp(rowT - rowS + bh + 24, FR.h, zoom);
  const qPulse = life(t, T.skips - 0.3, T.l1 + 0.3, 0.5, 0.5) * (0.75 + 0.25 * Math.sin(t * 4));

  const group = groupOp > 0.01 && (
    <g opacity={groupOp} transform={`translate(${gcx} ${gcy}) scale(${gk}) translate(${-FCX} ${-FCY})`}>
      {otherFrames}
      <g opacity={frameOp}>
        {fillP > 0.01 && (
          <>
            <rect x={fx - 14} y={fy - 14} width={fw + 28} height={fh + 28} rx={30} fill={C.skip} opacity={0.08 * fillP} />
            <rect x={fx} y={fy} width={fw} height={fh} rx={20} fill={C.skip} opacity={0.2 * fillP} />
          </>
        )}
        <rect x={fx} y={fy} width={fw} height={fh} rx={20} fill={`url(#${ID}-hatch)`} opacity={1 - fillP} />
        <rect x={fx} y={fy} width={fw} height={fh} rx={20} fill="none" stroke={C.skip} strokeWidth={3.5}
          strokeDasharray={fillP > 0.5 ? undefined : '14 9'} opacity={frameShow * 0.6 + 0.4} />
      </g>
      {groupBlocks}
      {letterText('student')}
      {letterText('teacher')}
      {fillP > 0.01 && <rect x={FCX - 6} y={SYc + BH / 2 + 4} width={12} height={(TYc - SYc - BH - 8) * fillP} rx={6} fill={C.skip} />}
      {/* probabilities, in the blocks */}
      <Txt x={1000 - 30} y={SYc + 14} size={40} anchor="end" fill={C.soft} op={probs * lettersOp} weight={700}>0.25</Txt>
      <Txt x={640 - 26} y={TYc + 14} size={40} anchor="end" fill={C.soft} op={probs * lettersOp} weight={700}>0.5</Txt>
      <Txt x={1000 - 30} y={TYc + 14} size={40} anchor="end" fill={C.soft} op={probs * lettersOp} weight={700}>0.4</Txt>
      {/* the observed paths */}
      {arcs > 0.01 && (
        <g fill="none" strokeWidth={3} strokeLinecap="round">
          <path d={`M300,${SYc - 54} Q640,${SYc - 104} 980,${SYc - 54}`} stroke={C.student} pathLength={1} strokeDasharray={`${arcs} 1`} />
          <path d={`M300,${TYc + 54} Q466,${TYc + 96} 632,${TYc + 54}`} stroke={C.teacher} pathLength={1} strokeDasharray={`${clamp01(arcs * 2)} 1`} />
          <path d={`M648,${TYc + 54} Q814,${TYc + 96} 980,${TYc + 54}`} stroke={C.teacher} pathLength={1} strokeDasharray={`${clamp01(arcs * 2 - 1)} 1`} />
          <circle cx={980} cy={SYc - 54} r={6} fill={C.student} stroke="none" opacity={arcs} />
          <circle cx={632} cy={TYc + 54} r={6} fill={C.teacher} stroke="none" opacity={clamp01(arcs * 2)} />
          <circle cx={980} cy={TYc + 54} r={6} fill={C.teacher} stroke="none" opacity={clamp01(arcs * 2 - 1)} />
        </g>
      )}
      {times > 0.01 && (
        <g transform={`translate(640 ${TYc}) scale(${times})`}>
          <circle r={26} fill="#0b1220" stroke={C.white} strokeWidth={2.5} />
          <path d="M-9,-9 L9,9 M9,-9 L-9,9" stroke={C.white} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
    </g>
  );

  // ── log line (line 2) ──
  const logOp = life(t, T.logs, T.l3, 0.6, 0.6);
  const gapOp = life(t, T.squares - 0.1, T.l3, 0.4, 0.5);
  const sqP = pr(t, T.difference, 0.8, ease.pop);
  const sqLabel = life(t, T.twoSpan, T.l3 + 0.3, 0.4, 0.5);

  // ── the dial (line 3) ──
  const dialOp = life(t, T.controls - 0.4, T.l4 + 0.2, 0.5, 0.8);
  const lam = lerp(0, 0.6, pr(t, T.positive, 0.8)) * (1 - pr(t, T.l4, 0.6));
  const dialAng = (l: number) => ((210 - (l / 1.5) * 240) * Math.PI) / 180;
  const DCX = 1000;
  const DCY = 300;
  const DR = 112;

  // ── the plot (lines 4–7) ──
  const axisP = pr(t, T.l4 + 0.6, 1.0, ease.draw);
  const yAxis = pr(t, T.accuracy, 0.7, ease.enter);
  const plotOp = 1 - pr(t, T.l8, 0.8);
  const split = pr(t, T.three - 0.3, 1.2);
  const axesOp = plotOp * (1 - split);
  const sweep = pr(t, T.sweeping, 1.3, ease.move);
  const knobX = lerp(PX(0), PX(1.5), sweep);
  const knobOp = life(t, T.l4 + 0.6, T.l5 + 0.4, 0.5, 0.5);
  const betterOp = life(t, T.better, T.l5 + 0.2, 0.5, 0.5);
  const land = LAND.map((at) => pr(t, at, 0.45, ease.pop));
  const baseLine = pr(t, T.noAdded, 0.9, ease.draw);
  const linkP = pr(t, T.tested + 0.2, 2.4, ease.linear);
  const glossFull = life(t, T.full, T.l6 + 0.4, 0.5, 0.5);
  const n32 = life(t, T.thirty2, T.three - 0.3, 0.5, 0.5);
  const n31 = life(t, T.thirty1, T.three - 0.3, 0.5, 0.5);
  const belowLbl = life(t, T.below, T.three - 0.3, 0.5, 0.5);
  const pairLand = [1, 2].map((j) => SWEEP_L.map((_, i) => pr(t, (j === 1 ? T.all2 : T.all2 + 0.85) + i * 0.14, 0.35, ease.pop)));
  const pairIn = [1, 2].map((j) => pr(t, T.three + (j - 1) * 0.3, 0.7, ease.enter));
  const counted = Math.round(
    6 * pr(t, T.three, 0.6, ease.linear) + pairLand.reduce((a, row) => a + row.slice(1).filter((u) => u >= 0.99).length, 0),
  );
  const counterOp = pr(t, T.all2 - 0.2, 0.4, ease.enter) * plotOp;

  // ── arrows (line 8) ──
  const arrOp = life(t, T.l8 + 0.4, T.l9 + 0.1, 0.6, 0.7);
  const strictLen = pr(t, T.l8 + 0.4, 0.9) * AL;
  const spanIn = pr(t, T.span8, 0.7, ease.enter);
  const swing = pr(t, T.grows, 2.0);
  const cosNow = lerp(COS0, COS1, swing);
  const rNow = lerp(R0, R1, swing);
  const th = Math.acos(cosNow);
  const spanLen = rNow * AL * spanIn;
  const protractor = pr(t, T.agrees, 0.9, ease.draw);
  const gqTick = pr(t, T.against, 0.6, ease.enter);
  const agreeRow = pr(t, T.agrees, 0.5, ease.enter);
  const ratioRow = pr(t, T.relative, 0.5, ease.enter);
  const done = pr(t, T.grows + 2.0, 0.4, ease.enter);
  const arcPt = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    return [AO.x + r * Math.sin(a), AO.y - r * Math.cos(a)] as const;
  };

  // ── miniatures (line 9) ──
  const m1 = pr(t, T.response, 0.6, ease.enter);
  const m1Label = pr(t, T.align, 0.5, ease.enter);
  const m2 = pr(t, T.compare, 0.6, ease.enter);
  const m3 = pr(t, T.judge, 0.6, ease.enter);
  const moreOp = pr(t, T.more, 0.6, ease.enter);

  return (
    <g>
      <CastDefs id={ID} />
      <Dust t={t} />
      <Halo id={ID} x={640} y={300} rx={640} ry={300} />

      {group}
      <Txt x={FR.x} y={104} size={30} fill={C.skip} op={life(t, T.skips - 0.2, T.l2, 0.4, 0.5) * groupOp} weight={700}>skipped by strict loss</Txt>
      <Txt x={FR.x + FR.w} y={104} size={30} anchor="end" fill={C.white} op={life(t, T.extra, T.l1 + 1.4, 0.4, 0.5)} weight={600}>
        an extra loss for these spans?
      </Txt>
      {qPulse > 0.01 && (
        <g opacity={qPulse}>
          <circle cx={1128} cy={300} r={70} fill={C.skip} opacity={0.1} />
          <circle cx={1128} cy={300} r={46} fill={C.skip} opacity={0.12} />
          <Txt x={1128} y={340} size={120} anchor="middle" fill={C.skip} weight={800}>?</Txt>
        </g>
      )}
      <MadeUp x={1236} y={60} op={life(t, 0.3, T.l1, 0.4, 0.3) * groupOp} />
      <MadeUp x={1236} y={60} op={life(t, T.l1, T.l4 + 1.2, 0.3, 0.6)} text="made-up probabilities" />

      {/* path values, right of the group */}
      <Txt x={1040} y={SYc + 14} size={36} fill={C.soft} op={life(t, T.observed, T.l2 + 0.6, 0.5, 0.5)} weight={700}>= 0.25</Txt>
      <Txt x={1040} y={TYc - 2} size={28} fill={C.soft} font={mono} op={life(t, T.multiply, T.l2 + 0.6, 0.5, 0.5)}>0.5 × 0.4</Txt>
      <Txt x={1040} y={TYc + 40} size={36} fill={C.soft} op={life(t, T.multiply, T.l2 + 0.6, 0.5, 0.5)} weight={700}>= 0.20</Txt>
      <Txt x={1040} y={SYc - 70} size={24} fill={C.student} op={life(t, T.observed, T.l2 + 0.6, 0.5, 0.5)} weight={600}>path: 1 step</Txt>
      <Txt x={1040} y={TYc + 92} size={24} fill={C.teacher} op={life(t, T.observed, T.l2 + 0.6, 0.5, 0.5)} weight={600}>path: 2 steps</Txt>

      {/* the log line */}
      {logOp > 0.01 && (
        <g opacity={logOp}>
          <line x1={LX0} y1={470} x2={LX0 + 1.75 * LSC} y2={470} stroke={C.grey} strokeWidth={1.5} />
          {[0, -0.5, -1, -1.5].map((v) => (
            <g key={v}>
              <line x1={LX0 - v * LSC} y1={462} x2={LX0 - v * LSC} y2={478} stroke={C.grey} strokeWidth={2} />
              <Txt x={LX0 - v * LSC} y={504} size={22} anchor="middle" fill={C.grey} font={mono}>{v === 0 ? '0' : v.toFixed(1).replace('-', '−')}</Txt>
            </g>
          ))}
          <Txt x={LX0 - 24} y={478} size={24} anchor="end" fill={C.grey} weight={600}>log p</Txt>
          <Txt x={(LX0 + SEND) / 2} y={SYc + 9} size={26} anchor="middle" font={mono} weight={700} op={morph}>log 0.25 = −1.3863</Txt>
          <Txt x={(LX0 + T1END) / 2} y={TYc + 9} size={26} anchor="middle" font={mono} weight={700} op={morph}>−0.6931</Txt>
          <Txt x={(T1END + TEND) / 2} y={TYc + 9} size={26} anchor="middle" font={mono} weight={700} op={morph}>+ −0.9163</Txt>
          <Txt x={TEND + 18} y={TYc + 10} size={30} font={mono} weight={700} op={morph}>= −1.6094</Txt>
        </g>
      )}
      {gapOp > 0.01 && (
        <g opacity={gapOp}>
          <line x1={SEND} y1={SYc - 34} x2={SEND} y2={TYc + 34} stroke={C.skip} strokeWidth={2.5} strokeDasharray="6 5" />
          <line x1={TEND} y1={SYc - 34} x2={TEND} y2={TYc + 34} stroke={C.skip} strokeWidth={2.5} strokeDasharray="6 5" />
          <rect x={SEND} y={SYc - 34} width={GAP} height={8} fill={C.skip} />
          {sqP > 0.01 && (
            <rect x={SEND} y={(SYc + TYc) / 2 - (GAP * sqP) / 2} width={GAP} height={GAP * sqP} fill={C.skip} fillOpacity={0.35} stroke={C.skip} strokeWidth={2.5} />
          )}
          <Txt x={TEND + 18} y={SYc + 2} size={28} fill={C.skip} weight={700}>gap = 0.2231</Txt>
          <Txt x={TEND + 18} y={(SYc + TYc) / 2 + 10} size={28} fill={C.skip} weight={700} op={sqLabel / Math.max(gapOp, 0.01)}>
            gap² = 0.0498
          </Txt>
        </g>
      )}

      {/* the weight */}
      <Txt x={640} y={96} size={34} anchor="middle" op={life(t, T.controls, T.l4 + 0.2, 0.5, 0.6)} weight={700}>
        total = <tspan fill={C.strict}>strict loss</tspan> + λ × <tspan fill={C.skip}>span loss</tspan>
      </Txt>
      {dialOp > 0.01 && (
        <g opacity={dialOp}>
          <path
            d={`M${DCX + DR * Math.cos(dialAng(0))},${DCY - DR * Math.sin(dialAng(0))} A${DR},${DR} 0 1 1 ${DCX + DR * Math.cos(dialAng(1.5))},${DCY - DR * Math.sin(dialAng(1.5))}`}
            fill="none" stroke={C.faint} strokeWidth={14} strokeLinecap="round" />
          {lam > 0.001 && (
            <path
              d={`M${DCX + DR * Math.cos(dialAng(0))},${DCY - DR * Math.sin(dialAng(0))} A${DR},${DR} 0 0 1 ${DCX + DR * Math.cos(dialAng(lam))},${DCY - DR * Math.sin(dialAng(lam))}`}
              fill="none" stroke={C.skip} strokeWidth={14} strokeLinecap="round" />
          )}
          <line x1={DCX} y1={DCY} x2={DCX + (DR - 24) * Math.cos(dialAng(lam))} y2={DCY - (DR - 24) * Math.sin(dialAng(lam))} stroke={C.white} strokeWidth={5} strokeLinecap="round" />
          <circle cx={DCX} cy={DCY} r={10} fill={C.white} />
          <Txt x={DCX + (DR + 26) * Math.cos(dialAng(0))} y={DCY - (DR + 26) * Math.sin(dialAng(0)) + 8} size={24} anchor="middle" fill={C.grey} font={mono}>0</Txt>
          <Txt x={DCX + (DR + 30) * Math.cos(dialAng(1.5))} y={DCY - (DR + 30) * Math.sin(dialAng(1.5)) + 8} size={24} anchor="middle" fill={C.grey} font={mono}>1.5</Txt>
          <Txt x={DCX} y={DCY + 64} size={44} anchor="middle" weight={700} fill={C.skip}>λ</Txt>
          <Txt x={DCX} y={472} size={28} anchor="middle" fill={C.strict} op={1 - pr(t, T.positive, 0.4)} weight={700}>λ = 0: strict only</Txt>
          <Txt x={DCX} y={472} size={28} anchor="middle" fill={C.skip} op={pr(t, T.fills, 0.5, ease.enter)} weight={700}>any λ &gt; 0: every group covered</Txt>
        </g>
      )}

      {/* the plot */}
      {plotOp > 0.01 && (
        <g opacity={plotOp}>
          <g opacity={axesOp}>
            <line x1={PX(0)} y1={470} x2={PX(0) + (PX(1.5) - PX(0) + 30) * axisP} y2={470} stroke={C.grey} strokeWidth={2} />
            {SWEEP_L.map((l) => {
              const passed = clamp01((knobX - PX(l) + 4) / 10) * knobOp + (t > T.l5 ? 1 : 0);
              return (
                <g key={l} opacity={clamp01(passed)}>
                  <line x1={PX(l)} y1={462} x2={PX(l)} y2={478} stroke={C.grey} strokeWidth={2} />
                  {[0, 0.5, 1, 1.5].includes(l) && <Txt x={PX(l)} y={504} size={22} anchor="middle" fill={C.grey} font={mono}>{String(l)}</Txt>}
                </g>
              );
            })}
            <Txt x={PX(1.5) + 30} y={454} size={26} anchor="end" fill={C.skip} op={axisP} weight={600}>weight λ</Txt>
            <g opacity={yAxis}>
              <line x1={PX(0)} y1={470} x2={PX(0)} y2={130} stroke={C.grey} strokeWidth={2} />
              {[31, 32, 33].map((v) => (
                <g key={v}>
                  <line x1={PX(0) - 8} y1={PY(v)} x2={PX(0)} y2={PY(v)} stroke={C.grey} strokeWidth={2} />
                  <Txt x={PX(0) - 14} y={PY(v) + 8} size={22} anchor="end" fill={C.grey} font={mono}>{`${v}%`}</Txt>
                </g>
              ))}
              <text transform={`translate(96 300) rotate(-90)`} fontSize={26} textAnchor="middle" fill={C.soft} fontFamily={ui}
                style={{ fontFamily: ui }} fontWeight={600}>
                accuracy
              </text>
            </g>
            {knobOp > 0.01 && (
              <g opacity={knobOp}>
                <circle cx={knobX} cy={470} r={13} fill={C.skip} stroke={C.white} strokeWidth={2.5} />
              </g>
            )}
            <Txt x={660} y={300} size={84} anchor="middle" weight={800} op={betterOp}>better?</Txt>
            <Txt x={660} y={364} size={26} anchor="middle" fill={C.soft} op={life(t, T.accuracy, T.l5 + 0.2, 0.5, 0.5)}>
              downstream accuracy = math and code scores
            </Txt>
            <Txt x={660} y={360} size={26} anchor="middle" fill={C.soft} op={glossFull}>full average = mean of Math and Code</Txt>
            <Txt x={660} y={400} size={26} anchor="middle" fill={C.soft} font={mono} op={glossFull}>(26.60 + 39.11) ÷ 2 ≈ 32.86</Txt>
          </g>
          {/* Qwen → Llama: the big plot, then the top small one */}
          {(() => {
            const xs = (l: number) => lerp(PX(l), MX(l), split);
            const ys = (v: number) => lerp(PY(v), MY(0, v), split);
            const pts = SWEEP_L.map((l, i) => [xs(l), ys(SWEEP_QL[i])] as const);
            const nLink = linkP * 6;
            const linkPts = pts.slice(0, Math.max(1, Math.floor(nLink) + 1)).map((p) => p.join(','));
            const fi = Math.floor(nLink);
            if (fi < 6 && fi >= 0 && linkP > 0) {
              const a = pts[fi];
              const b = pts[fi + 1];
              const f = nLink - fi;
              linkPts.push(`${lerp(a[0], b[0], f)},${lerp(a[1], b[1], f)}`);
            }
            return (
              <g>
                {baseLine > 0.01 && (
                  <line x1={xs(0) - 10} y1={ys(32.86)} x2={xs(0) + (xs(1.5) - xs(0) + 24) * baseLine} y2={ys(32.86)} stroke={C.white} strokeWidth={2.5} strokeDasharray="10 8" />
                )}
                {linkP > 0 && <polyline points={linkPts.join(' ')} fill="none" stroke={C.skip} strokeWidth={3} strokeOpacity={0.75} />}
                {pts.map(([x, y], i) => {
                  const u = land[i];
                  if (u <= 0.01) return null;
                  return <circle key={i} cx={x} cy={y - (1 - u) * 40} r={i === 0 ? 11 : 9} fill={i === 0 ? C.white : C.skip} stroke="#0b1220" strokeWidth={2} opacity={clamp01(u * 2)} />;
                })}
                <Txt x={MX(0) - 30} y={MBASE[0] + 9} size={26} anchor="end" fill={C.soft} op={split} weight={600}>Qwen → Llama: 32.86</Txt>
              </g>
            );
          })()}
          <Numeral x={PX(0) + 30} y={150} op={n32 * (1 - split)}>32.86%</Numeral>
          <Txt x={PX(0) + 34} y={208} size={28} fill={C.white} op={n32 * (1 - split)} weight={600}>strict only (λ = 0)</Txt>
          <Txt x={PX(0) + 34} y={430} size={28} fill={C.skip} op={belowLbl * (1 - split)} weight={700}>every λ &gt; 0 is below the line</Txt>
          <Numeral x={PX(1.5)} y={300} anchor="end" op={n31 * (1 - split)}>31.84%</Numeral>
          {n31 > 0.01 && split < 0.99 && (
            <g opacity={n31 * (1 - split)}>
              <path d={`M${PX(1.5) + 14},${PY(32.86)} h10 V${PY(31.84)} h-10`} fill="none" stroke={C.white} strokeWidth={2.5} />
              <Txt x={PX(1.5)} y={218} size={24} anchor="end" font={mono} fill={C.white} weight={600}>31.84 − 32.86 = −1.02 points</Txt>
            </g>
          )}
          {/* the other two pairs */}
          {[1, 2].map((j) => {
            const inP = pairIn[j - 1];
            if (inP <= 0.01) return null;
            const row = pairLand[j - 1];
            const dy = (1 - inP) * 40;
            const pts = SWEEP_L.map((l, i) => [MX(l), MY(j, PAIRS[j].v[i]) + dy] as const);
            const shown = row.filter((u) => u > 0.5).length;
            return (
              <g key={j} opacity={inP}>
                <line x1={MX(0) - 10} y1={MBASE[j] + dy} x2={MX(1.5) + 14} y2={MBASE[j] + dy} stroke={C.white} strokeWidth={2.5} strokeDasharray="10 8" />
                {shown > 1 && <polyline points={pts.slice(0, shown).map((p) => p.join(',')).join(' ')} fill="none" stroke={C.skip} strokeWidth={3} strokeOpacity={0.75} />}
                {pts.map(([x, y], i) => {
                  const u = i === 0 ? 1 : row[i];
                  if (u <= 0.01) return null;
                  return <circle key={i} cx={x} cy={y - (1 - u) * 30} r={i === 0 ? 10 : 8} fill={i === 0 ? C.white : C.skip} stroke="#0b1220" strokeWidth={2} />;
                })}
                <Txt x={MX(0) - 30} y={MBASE[j] + dy + 9} size={26} anchor="end" fill={C.soft} weight={600}>{`${PAIRS[j].name}: ${PAIRS[j].base.toFixed(2)}`}</Txt>
              </g>
            );
          })}
          {counterOp > 0.01 && (
            <g opacity={counterOp}>
              <Numeral x={1100} y={300} anchor="middle" size={120}>{String(counted)}</Numeral>
              <Txt x={1100} y={346} size={28} anchor="middle" fill={C.white} weight={700}>of 18 below</Txt>
              <Txt x={1100} y={384} size={24} anchor="middle" fill={C.soft} op={pr(t, T.spanLoss, 0.5, ease.enter)} weight={600}>for this span loss</Txt>
            </g>
          )}
        </g>
      )}

      {/* gradient arrows */}
      {arrOp > 0.01 && (
        <g opacity={arrOp}>
          {protractor > 0.01 && (
            <g opacity={protractor}>
              <path d={`M${arcPt(0, AL)[0]},${arcPt(0, AL)[1]} A${AL},${AL} 0 0 1 ${arcPt(125 * protractor, AL)[0]},${arcPt(125 * protractor, AL)[1]}`}
                fill="none" stroke={C.grey} strokeWidth={2} strokeDasharray="5 7" />
              <Txt x={AO.x + 16} y={AO.y - AL - 14} size={26} fill={C.soft} weight={600}>same way</Txt>
              <Txt x={arcPt(90, AL)[0] + 12} y={AO.y - 18} size={26} fill={C.soft} weight={600}>unrelated</Txt>
              <Txt x={arcPt(125, AL)[0] + 14} y={arcPt(125, AL)[1] + 14} size={26} fill={C.soft} weight={600}>against</Txt>
            </g>
          )}
          {gqTick > 0.01 && (
            <g opacity={gqTick}>
              {(() => {
                const deg = (Math.acos(GQ0) * 180) / Math.PI;
                const [x1, y1] = arcPt(deg, AL - 16);
                const [x2, y2] = arcPt(deg, AL + 16);
                return (
                  <>
                    <line x1={AO.x} y1={AO.y} x2={x2} y2={y2} stroke={C.skip} strokeWidth={2} strokeDasharray="4 6" opacity={0.6} />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.skip} strokeWidth={5} strokeLinecap="round" />
                    <Txt x={x2 + 14} y={y2 + 10} size={24} fill={C.skip} weight={600}>Granite → Qwen starts at −0.360</Txt>
                  </>
                );
              })()}
            </g>
          )}
          <Arrow x={AO.x} y={AO.y} dx={0} dy={-strictLen} color={C.strict} />
          <Txt x={AO.x - 18} y={AO.y - AL * 0.55} size={30} anchor="end" fill={C.strict} op={strictLen / AL} weight={700}>strict</Txt>
          <Arrow x={AO.x} y={AO.y} dx={Math.sin(th) * spanLen} dy={-Math.cos(th) * spanLen} color={C.skip} op={spanIn} />
          <Txt x={AO.x + Math.sin(th) * spanLen + 12} y={AO.y - Math.cos(th) * spanLen + lerp(44, -24, swing)} size={30} anchor={swing > 0.5 ? 'end' : 'start'} fill={C.skip} op={spanIn} weight={700}>
            span
          </Txt>
          <Txt x={AO.x + Math.sin(th) * spanLen + 12} y={AO.y - Math.cos(th) * spanLen + lerp(78, 42, swing)} size={24} anchor={swing > 0.5 ? 'end' : 'start'} fill={C.grey} op={spanIn} weight={600}>
            {swing < 0.98 ? 'step 0' : 'step 100'}
          </Txt>
          <Txt x={800} y={120} size={24} fill={C.grey} op={agreeRow} weight={600}>Qwen → Llama</Txt>
          <Txt x={800} y={160} size={26} fill={C.soft} op={agreeRow} weight={600}>agreement</Txt>
          <Txt x={800} y={206} size={42} fill={C.white} op={agreeRow} weight={700}>
            0.030<tspan opacity={done}> → −0.021</tspan>
          </Txt>
          <Txt x={800} y={250} size={26} fill={C.soft} op={ratioRow} weight={600}>span size ÷ strict size</Txt>
          <Txt x={800} y={296} size={42} fill={C.white} op={ratioRow} weight={700}>
            0.294<tspan opacity={done}> → 1.942</tspan>
          </Txt>
        </g>
      )}

      {/* the three steps */}
      <g transform="translate(240 240) scale(1.25) translate(-240 -240)">
        <MiniRibbon id={ID} x={240} y={240} op={m1} />
      </g>
      <g transform="translate(640 250) scale(1.25) translate(-640 -250)">
        <MiniComb x={640} y={250} op={m2} />
      </g>
      <g transform="translate(1040 230) scale(1.25) translate(-1040 -230)">
        <MiniPlot x={1040} y={230} op={m3} />
      </g>
      <ArrowRight x={400} y={250} len={72} op={m2} />
      <ArrowRight x={800} y={250} len={72} op={m3} />
      <Txt x={240} y={378} size={28} anchor="middle" op={m1Label} weight={700}>align spans</Txt>
      <Txt x={640} y={378} size={28} anchor="middle" op={m2} weight={700}>compare shared predictions</Txt>
      <Txt x={1040} y={378} size={28} anchor="middle" op={m3} weight={700}>judge by learning</Txt>
      <Txt x={640} y={470} size={46} anchor="middle" op={moreOp} weight={800}>more coverage is not the goal</Txt>
    </g>
  );
}

export const vizScene = () => scene;
