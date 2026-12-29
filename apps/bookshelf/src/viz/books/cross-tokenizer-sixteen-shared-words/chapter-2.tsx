// Sixteen Shared Words, chapter 2: the two next-token slots open into one comb of paired bars; unshared entries fall,
// the student lights its sixteen, the teacher is read in those columns, both rows renormalise, the loss adds up,
// and then the paper's measured mass, retained gain and the k sweep.
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Block, C, CastDefs, Dust, Halo, IS_TOP, K, MadeUp, N_SHARED, Numeral, PS, PS_OWN, PT, PT_OWN, QS, QT, RANK_S, RKL,
  RKL_TERMS, TOP, T_FAV, Txt, clamp01, lerp, life, mono, pr,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'cross-tokenizer-sixteen-shared-words-2';
const on = voice.on;

const T = {
  predict: on(0, 'predict'),
  entries0: on(0, 'entries'),
  l1: voice.at(1),
  gathers: on(1, 'gathers'),
  matching: on(1, 'matching'),
  eachCol: on(1, 'Each'),
  candidate: on(1, 'same'),
  l2: voice.at(2),
  sixteen: on(2, 'sixteen'),
  entries2: on(2, 'entries'),
  evaluated: on(2, 'evaluated'),
  l3: voice.at(3),
  notPick: on(3, 'does'),
  gathered: on(3, 'gathered'),
  l4: voice.at(4),
  normalized: on(4, 'normalized'),
  selected4: on(4, 'selected'),
  sums: on(4, 'sums'),
  l5: voice.at(5),
  divergence: on(5, 'divergence'),
  weights: on(5, 'weights'),
  logp: on(5, 'log'),
  studentP: on(5, "student's"),
  l6: voice.at(6),
  training: on(6, 'training'),
  original: on(6, 'original'),
  selected6: on(6, 'selected'),
  l7: voice.at(7),
  three: on(7, 'three'),
  atLeast: on(7, 'at'),
  ninety3: on(7, 'ninety-three'),
  teacherProb: on(7, 'teacher'),
  l8: voice.at(8),
  sixteen8: on(8, 'sixteen'),
  entries8: on(8, 'entries'),
  preserves: on(8, 'preserves'),
  atLeast8: on(8, 'at'),
  ninety6: on(8, 'ninety-six'),
  l9: voice.at(9),
  example: on(9, 'example'),
  notOpt: on(9, 'not'),
  compact: on(9, 'compact'),
};

// ── the comb ─────────────────────────────────────────────────────────────
const XL = 190;
const P = 26; // column pitch with 28 or 30 columns
const PW = 46; // column pitch with 16
const CL0 = 290; // centre line
const SC = 180 / Math.max(...QS, ...QT); // px per unit probability
const x30 = (p: number) => XL + (p + 0.5) * P;
const x28 = (i: number) => XL + (i + 0.5) * P;
const x16 = (k: number) => XL + (k + 0.5) * PW;
// each side's own vocabulary order: 30 entries, its 2 own among them
const S_POS = Array.from({ length: N_SHARED }, (_, i) => i + (i >= 9 ? 1 : 0) + (i >= 21 ? 1 : 0));
const S_OWN_POS = [9, 22];
const T_PERM = (() => {
  const rand = mulberry32(11);
  const a = Array.from({ length: 30 }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  const pos = new Array<number>(30);
  a.forEach((item, p) => (pos[item] = p));
  return pos;
})();
const T_POS = T_PERM.slice(0, N_SHARED);
const T_OWN_POS = T_PERM.slice(N_SHARED);
const TOP_K = Array.from({ length: N_SHARED }, (_, i) => TOP.indexOf(i));
const WORDS: [number, string][] = [[1, '␣models'], [11, '␣apps'], [17, '␣tools']];

// reverse KL strip
const TS = 4500; // px per unit of a loss term
const STRIP_Y = 474;
const STRIP_X = 190;
const POS_TERMS = TOP.filter((i) => RKL_TERMS[i] > 0);
const NEG_TERMS = TOP.filter((i) => RKL_TERMS[i] <= 0);
const POS_SUM = POS_TERMS.reduce((a, i) => a + RKL_TERMS[i], 0);
const stripStart = new Map<number, number>();
{
  let x = 0;
  for (const i of POS_TERMS) {
    stripStart.set(i, x);
    x += RKL_TERMS[i];
  }
  for (const i of NEG_TERMS) {
    stripStart.set(i, x);
    x += RKL_TERMS[i];
  }
}

// measured
const MASS = [
  { name: 'Qwen → Llama', v: 93.92 },
  { name: 'Granite → Phi', v: 93.54 },
  { name: 'Granite → Qwen', v: 97.67 },
];
const MB_X = 160;
const MB_W = 700;
const MB_Y = [196, 300, 404];
const MB_H = 56;
const GAINS = [
  { name: 'Qwen → Llama', full: 5.9, top: 5.68 },
  { name: 'Granite → Phi', full: 5.94, top: 5.71 },
  { name: 'Granite → Qwen', full: 17.79, top: 17.5 },
];
const G_X = 300;
const G_SC = 36; // px per point
const G_Y = [236, 342, 448];
const KS = [4, 8, 16, 32, 64, 128];
const KMASS = [89.81, 92.43, 93.92, 94.77, 95.29, 95.63];
const kx = (i: number) => 260 + i * 150;
const ky = (v: number) => 420 - (v - 89) * 34;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Bar({ x, y, w, h, up, color, op, lit = 0, hatch, ring }: {
  x: number; y: number; w: number; h: number; up: boolean; color: string; op: number; lit?: number; hatch?: string; ring?: string;
}) {
  if (op <= 0.01 || h <= 0.2) return null;
  const top = up ? y - h : y;
  return (
    <g opacity={op}>
      {lit > 0.01 && <rect x={x - w / 2 - 5} y={top - 5} width={w + 10} height={h + 10} rx={6} fill={color} opacity={0.22 * lit} />}
      <rect x={x - w / 2} y={top} width={w} height={h} rx={Math.min(4, w / 4)} fill={hatch ?? color} fillOpacity={hatch ? 1 : 0.55 + 0.45 * lit} />
      {(lit > 0.01 || ring) && (
        <rect x={x - w / 2 - 1.5} y={top - 1.5} width={w + 3} height={h + 3} rx={5} fill="none" stroke={ring ?? '#ffffff'} strokeWidth={2.2}
          opacity={ring ? 1 : lit} />
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);

  // phases
  const open = pr(t, T.predict, 0.8);
  const grow = clamp01((t - T.predict - 0.2) / 1.4);
  const drop = pr(t, T.gathers, 1.1, ease.linear);
  const slide = pr(t, T.matching - 0.2, 1.4);
  const dim = pr(t, T.entries2, 0.5);
  const fall12 = pr(t, T.normalized, 0.8, ease.linear);
  const wide = pr(t, T.normalized + 0.6, 1.1);
  const norm = pr(t, T.selected4, 1.0);
  const sq = pr(t, T.l5, 0.9) * (1 - pr(t, T.l6 + 0.4, 0.9));
  const back = pr(t, T.original, 1.2);
  const hatchP = pr(t, T.selected6, 0.6, ease.enter);
  const combOp = 1 - pr(t, T.l7, 0.8);
  const CL = lerp(CL0, 250, sq);
  const hs = lerp(1, 0.55, sq);
  const W = lerp(lerp(17, 30, wide), 17, back);

  const sheen = ((t * 90) % 1500) - 200;

  // slots from chapter 1
  const SLOT_W = 400;
  const SLOT_H = 92;
  const slotOp = 1 - open;
  const slotSY = lerp(214, CL0 - 6, open);
  const slotTY = lerp(366, CL0 + 6, open);
  const slotH = lerp(SLOT_H, 4, open);

  const comb: ReactElement[] = [];
  const rankMarks: { x: number; y: number; r: number; op: number }[] = [];
  if (combOp > 0.01) {
    for (let i = 0; i < N_SHARED; i++) {
      const top = IS_TOP[i];
      const k = TOP_K[i];
      const gx = (pos: number) => {
        let x = lerp(x30(pos), x28(i), slide);
        if (top) x = lerp(x, x16(k), wide);
        return lerp(x, x28(i), back);
      };
      const xs = gx(S_POS[i]);
      const xt = gx(T_POS[i]);
      const appear = clamp01(grow * 1.6 - (S_POS[i] / 30) * 0.6);
      const appearT = clamp01(grow * 1.6 - (T_POS[i] / 30) * 0.6);
      const n = top ? norm * (1 - back) : 0;
      const hS = SC * hs * lerp(PS[i], QS[i] || PS[i], n) * appear;
      const hT = SC * hs * lerp(PT[i], QT[i] || PT[i], n) * appearT;
      const litS = top ? pr(t, T.sixteen + RANK_S[i] * 0.1, 0.25, ease.enter) * (1 - pr(t, T.l4, 0.6)) : 0;
      const litT = top ? pr(t, T.evaluated + k * 0.04, 0.25, ease.enter) * (1 - pr(t, T.l4, 0.6)) : 0;
      const away = top ? 0 : fall12 * (1 - back);
      const offOp = top ? 1 : (1 - 0.6 * dim) * (1 - away);
      const sheenLit = Math.exp(-(((xs - sheen) / 90) ** 2)) * 0.35;
      const yOff = away * 260;
      const fav = i === T_FAV ? life(t, T.notPick, T.l4 - 0.2, 0.4, 0.4) : 0;
      comb.push(
        <g key={i} transform={`translate(0 ${yOff})`}>
          <Bar x={xs} y={CL - 2} w={W} h={hS} up color={C.student} op={offOp} lit={Math.max(litS, sheenLit)} />
          <Bar x={xt} y={CL + 2} w={W} h={hT} up={false} color={C.teacher} op={offOp} lit={litT}
            hatch={!top && hatchP > 0.5 && back > 0.5 ? `url(#${ID}-hatchV)` : undefined} ring={fav > 0.3 ? C.teacher : undefined} />
        </g>,
      );
      if (litS > 0.01) rankMarks.push({ x: xs, y: CL - hS - 10, r: RANK_S[i] + 1, op: litS });
      // the index rail: from the student's column straight down to the teacher's
      if (top) {
        const rail = pr(t, T.gathered + k * 0.08, 0.45, ease.draw) * (1 - pr(t, T.l4, 0.5));
        if (rail > 0.01) {
          const y0 = CL - hS - 2;
          const y1 = CL + hT + 2;
          const yy = lerp(y0, y1, rail);
          comb.push(
            <g key={`r${i}`}>
              <line x1={xs} y1={y0} x2={xs} y2={yy} stroke={C.white} strokeWidth={2.5} opacity={0.9} />
              <circle cx={xs} cy={yy} r={4.5} fill={C.white} />
            </g>,
          );
        }
      }
    }
  }

  // one-sided entries: fall when the shared columns are gathered
  const own: ReactElement[] = [];
  if (drop < 1 && combOp > 0.01) {
    const fy = drop * drop * 520;
    const op = 1 - drop;
    [0, 1].forEach((j) => {
      const appearS = clamp01(grow * 1.6 - (S_OWN_POS[j] / 30) * 0.6);
      const appearT = clamp01(grow * 1.6 - (T_OWN_POS[j] / 30) * 0.6);
      own.push(
        <g key={`o${j}`} transform={`translate(0 ${fy})`}>
          <Bar x={x30(S_OWN_POS[j])} y={CL - 2} w={17} h={SC * PS_OWN[j] * appearS} up color={C.student} op={op} ring={drop > 0 ? C.bad : undefined} />
          <Bar x={x30(T_OWN_POS[j])} y={CL + 2} w={17} h={SC * PT_OWN[j] * appearT} up={false} color={C.teacher} op={op} ring={drop > 0 ? C.bad : undefined} />
        </g>,
      );
    });
  }

  // word labels on three columns
  const wordOp = life(t, T.predict + 1.2, T.l2, 0.5, 0.5) * combOp;
  const wordLabels = WORDS.map(([i, w]) => {
    const xs = lerp(x30(S_POS[i]), x28(i), slide);
    const xt = lerp(x30(T_POS[i]), x28(i), slide);
    return (
      <g key={w}>
        <Txt x={xs} y={CL - SC * PS[i] - 12} size={22} anchor="middle" font={mono} fill={C.soft} op={wordOp} weight={600}>{w}</Txt>
        <Txt x={xt} y={CL + SC * PT[i] + 30} size={22} anchor="middle" font={mono} fill={C.soft} op={wordOp} weight={600}>{w}</Txt>
      </g>
    );
  });

  // row labels: from the slots to the comb
  const rowLabelX = lerp(640 - SLOT_W / 2 - 26, XL - 22, open);
  const sLabelY = lerp(214 + SLOT_H / 2 + 11, CL - 14, open);
  const tLabelY = lerp(366 + SLOT_H / 2 + 11, CL + 34, open);
  const rowLabOp = combOp;

  // meters (line 4): each row's sixteen stacked to 1.00
  const meter = pr(t, T.sums, 1.1, ease.move);
  const meterOp = life(t, T.sums - 0.1, T.l5 + 0.3, 0.3, 0.6);
  const M_H = 150;
  const meterBars = (q: number[], up: boolean, color: string) => {
    let acc = 0;
    return TOP.map((i, kk) => {
      const h = q[i] * M_H;
      const shown = clamp01(meter * 17 - kk);
      const y = up ? CL0 - acc - h : CL0 + acc;
      acc += h;
      if (shown <= 0) return null;
      return <rect key={kk} x={960} y={y} width={40} height={h} fill={color} opacity={0.85 * shown} stroke="#0b1220" strokeWidth={1} />;
    });
  };

  // the loss terms (line 5)
  const termGrow = pr(t, T.logp, 1.0);
  const pour = pr(t, T.studentP, 1.2);
  const termOp = life(t, T.logp, T.l6 + 0.4, 0.3, 0.6);
  const terms =
    termOp > 0.01
      ? TOP.map((i, kk) => {
          const v = RKL_TERMS[i];
          const hgt = Math.abs(v) * TS * termGrow;
          const col = v > 0 ? C.skip : C.strict;
          // under its column, standing on the baseline
          const ax = x16(kk) - 6;
          const ay = v > 0 ? STRIP_Y - hgt : STRIP_Y;
          // in the strip: laid end to end, the positive ones forward, the negative ones back
          const s0 = STRIP_X + (stripStart.get(i) ?? 0) * TS;
          const len = v * TS;
          const bx = v > 0 ? s0 : s0 + len;
          const by = v > 0 ? STRIP_Y - 14 : STRIP_Y + 4;
          const x = lerp(ax, bx, pour);
          const y = lerp(ay, by, pour);
          const w = lerp(12, Math.abs(len), pour);
          const h = lerp(hgt, 12, pour);
          return <rect key={i} x={x} y={y} width={w} height={h} rx={2} fill={col} opacity={0.9} />;
        })
      : null;
  const sumOp = life(t, T.studentP + 1.2, T.l6 + 0.4, 0.4, 0.6);
  const sumX = STRIP_X + RKL * TS;

  // teacher mass meter (line 6)
  const massOp = life(t, T.selected6, T.l7, 0.5, 0.7);
  const keptH = 160;

  // measured bars (line 7)
  const mbOp = life(t, T.three - 0.3, T.l8 + 0.2, 0.5, 0.5);
  const mbFill = MASS.map((_, j) => pr(t, T.three + j * 0.25, 1.1));
  const lowRing = pr(t, T.atLeast, 0.5, ease.enter);

  // gains (line 8)
  const gOp = life(t, T.l8 + 0.45, T.l9 - 0.2, 0.5, 0.5);
  const gFull = GAINS.map((_, j) => pr(t, T.l8 + 0.45 + j * 0.25, 0.9));
  const gTop = GAINS.map((_, j) => pr(t, T.preserves + j * 0.12, 0.9));
  const gRing = pr(t, T.atLeast8, 0.5, ease.enter);

  // k sweep (line 9)
  const kOp = pr(t, T.l9 + 0.3, 0.6, ease.enter);
  const dotP = KS.map((_, i) => (i === 2 ? pr(t, T.l9, 0.5, ease.pop) : pr(t, T.notOpt + [0, 0.18, 0, 0.36, 0.54, 0.72][i], 0.45, ease.pop)));
  const lineP = pr(t, T.notOpt, 1.3, ease.draw);
  const ring16 = pr(t, T.example, 0.5, ease.enter);

  return (
    <g>
      <CastDefs id={ID} />
      <Dust t={t} />
      <Halo id={ID} x={600} y={300} rx={640} ry={300} />

      {/* slots, opening into the comb */}
      {slotOp > 0.01 && (
        <g opacity={slotOp}>
          <Block id={ID} x={640 - SLOT_W / 2} y={slotSY} w={SLOT_W} h={slotH} tone="student" glow={0.6} r={18} />
          <Block id={ID} x={640 - SLOT_W / 2} y={slotTY + (SLOT_H - slotH) * 0} w={SLOT_W} h={slotH} tone="teacher" glow={0.6} r={18} />
          <Txt x={640} y={214 + SLOT_H / 2 + 20} size={56} anchor="middle" weight={700} op={1 - open * 2}>?</Txt>
          <Txt x={640} y={366 + SLOT_H / 2 + 20} size={56} anchor="middle" weight={700} op={1 - open * 2}>?</Txt>
          <rect x={635} y={214 + SLOT_H + 2} width={10} height={366 - 214 - SLOT_H - 4} rx={5} fill={C.strict} opacity={1 - open * 2} />
          <Txt x={640 + SLOT_W / 2 + 30} y={(214 + 366 + SLOT_H) / 2 + 12} size={34} weight={700} op={1 - open * 2}>next token</Txt>
        </g>
      )}

      {/* centre line */}
      {combOp > 0.01 && open > 0.01 && (
        <line x1={XL - 8} y1={CL} x2={lerp(lerp(XL + 30 * P + 8, XL + 28 * P + 8, slide), XL + 16 * PW + 8, wide * (1 - back)) * 1}
          y2={CL} stroke={C.grey} strokeWidth={1.5} opacity={open * combOp} />
      )}
      {own}
      {comb}
      {wordLabels}
      {rankMarks.length > 0 && (
        <text fontSize={20} textAnchor="middle" fontFamily={mono} style={{ fontFamily: mono }} fontWeight={700} fill={C.white}>
          {rankMarks.map((m) => (
            <tspan key={m.r} x={m.x} y={m.y} fillOpacity={m.op}>{m.r}</tspan>
          ))}
        </text>
      )}
      <Txt x={rowLabelX} y={sLabelY} size={30} anchor="end" fill={C.student} op={rowLabOp} weight={600}>student</Txt>
      <Txt x={rowLabelX} y={tLabelY} size={30} anchor="end" fill={C.teacher} op={rowLabOp} weight={600}>teacher</Txt>

      {/* top line */}
      <Txt x={XL} y={86} size={36} font={mono} fill={C.white} op={life(t, 0, T.l2, 0.4, 0.5)} weight={600}>We build …</Txt>
      <Txt x={1236} y={86} size={26} anchor="end" fill={C.soft} op={life(t, T.entries0, T.l1 + 1.2, 0.4, 0.5)}>entry = one token the model can pick</Txt>
      <Txt x={640} y={86} size={28} anchor="middle" fill={C.white} op={life(t, T.eachCol, T.l2, 0.4, 0.5)} weight={600}>same word, same column</Txt>
      <Numeral x={1236} y={108} anchor="end" op={life(t, T.candidate, T.l2 + 0.6, 0.5, 0.5)} size={72}>109,567</Numeral>
      <Txt x={1236} y={144} size={24} anchor="end" fill={C.soft} op={life(t, T.candidate, T.l2 + 0.6, 0.5, 0.5)} weight={600}>shared entries · real Qwen–Llama</Txt>
      <Txt x={950} y={240} size={28} fill={C.white} op={life(t, T.matching + 1.1, T.sixteen, 0.5, 0.5)} weight={600}>28 in this toy</Txt>
      <MadeUp x={1236} y={CL + 8} op={life(t, T.predict + 0.8, T.l7, 0.5, 0.7)} text="made-up bars" />

      {/* line 2–3 names */}
      <Txt x={950} y={150} size={28} fill={C.student} op={life(t, T.sixteen + 0.4, T.l4, 0.4, 0.5)} weight={700}>student's top 16</Txt>
      <Txt x={950} y={440} size={28} fill={C.teacher} op={life(t, T.evaluated, T.l4, 0.4, 0.5)} weight={700}>teacher:</Txt>
      <Txt x={950} y={476} size={28} fill={C.teacher} op={life(t, T.evaluated, T.l4, 0.4, 0.5)} weight={700}>same 16 columns</Txt>
      {(() => {
        const op = life(t, T.notPick, T.l4 - 0.2, 0.4, 0.4) * combOp;
        if (op <= 0.01) return null;
        const x = x28(T_FAV);
        const yb = CL + SC * PT[T_FAV] + 6;
        return (
          <g opacity={op}>
            <line x1={x} y1={yb} x2={x} y2={388} stroke={C.teacher} strokeWidth={2} />
            <Txt x={x + 12} y={414} size={26} anchor="end" fill={C.teacher} weight={600}>teacher's own favourite:</Txt>
            <Txt x={x + 12} y={446} size={26} anchor="end" fill={C.soft} weight={600}>not picked</Txt>
          </g>
        );
      })()}
      <Txt x={950} y={196} size={26} fill={C.white} op={life(t, T.gathered, T.l4, 0.4, 0.5)} weight={600}>one list, picked</Txt>
      <Txt x={950} y={228} size={26} fill={C.white} op={life(t, T.gathered, T.l4, 0.4, 0.5)} weight={600}>by the student</Txt>

      {/* line 4 meters */}
      {meterOp > 0.01 && (
        <g opacity={meterOp}>
          {meterBars(QS, true, C.student)}
          {meterBars(QT, false, C.teacher)}
          <line x1={952} y1={CL0 - M_H} x2={1008} y2={CL0 - M_H} stroke={C.white} strokeWidth={2.5} />
          <line x1={952} y1={CL0 + M_H} x2={1008} y2={CL0 + M_H} stroke={C.white} strokeWidth={2.5} />
          <Txt x={1018} y={CL0 - M_H + 10} size={28} fill={C.student} weight={700}>student = 1.00</Txt>
          <Txt x={1018} y={CL0 + M_H + 10} size={28} fill={C.teacher} weight={700}>teacher = 1.00</Txt>
        </g>
      )}

      {/* line 5: the loss */}
      <Txt x={640} y={62} size={26} anchor="middle" fill={C.soft} op={life(t, T.divergence, T.l6 + 0.4, 0.5, 0.6)}>reverse KL = how far apart two rows are</Txt>
      <Txt x={640} y={106} size={32} anchor="middle" fill={C.white} op={life(t, T.weights, T.l6 + 0.4, 0.5, 0.6)} weight={600}>
        <tspan fill={C.student}>student p</tspan> × (log <tspan fill={C.student}>student p</tspan> − log <tspan fill={C.teacher}>teacher p</tspan>)
      </Txt>
      {terms}
      {termOp > 0.01 && (
        <line x1={STRIP_X - 10} y1={STRIP_Y} x2={STRIP_X + 16 * PW} y2={STRIP_Y} stroke={C.grey} strokeWidth={1.5} opacity={termOp * (1 - pour)} />
      )}
      {sumOp > 0.01 && (
        <g opacity={sumOp}>
          <line x1={sumX} y1={STRIP_Y - 30} x2={sumX} y2={STRIP_Y + 30} stroke={C.white} strokeWidth={3} />
          <line x1={STRIP_X} y1={STRIP_Y + 24} x2={sumX} y2={STRIP_Y + 24} stroke={C.white} strokeWidth={3} />
          <Txt x={STRIP_X + POS_SUM * TS + 24} y={STRIP_Y + 12} size={30} fill={C.soft} weight={700}>
            = {RKL.toFixed(2)}
          </Txt>
          <Txt x={STRIP_X + POS_SUM * TS + 124} y={STRIP_Y + 12} size={26} fill={C.soft}>add up the sixteen = the loss</Txt>
        </g>
      )}

      {/* line 6: kept by the sixteen, before training */}
      <Txt x={640} y={86} size={28} anchor="middle" fill={C.white} op={life(t, T.training, T.l7, 0.5, 0.6)} weight={600}>before training · original probabilities</Txt>
      {massOp > 0.01 && (
        <g opacity={massOp}>
          <rect x={1000} y={CL0 + 4} width={40} height={keptH * (PT.reduce((a, v, i) => a + (IS_TOP[i] ? v : 0), 0))} fill={C.teacher} opacity={0.9} />
          {(() => {
            const kept = PT.reduce((a, v, i) => a + (IS_TOP[i] ? v : 0), 0);
            return (
              <>
                <rect x={1000} y={CL0 + 4 + keptH * kept} width={40} height={keptH * (1 - kept)} fill={`url(#${ID}-hatchV)`} stroke={C.teacher} strokeWidth={1.5} />
                <Txt x={1056} y={CL0 + 4 + (keptH * kept) / 2 + 9} size={26} fill={C.teacher} weight={700}>kept by the 16</Txt>
                <Txt x={1056} y={CL0 + 4 + keptH * kept + (keptH * (1 - kept)) / 2 + 9} size={26} fill={C.soft} weight={600}>left out</Txt>
              </>
            );
          })()}
        </g>
      )}

      {/* line 7: measured teacher mass */}
      {mbOp > 0.01 && (
        <g opacity={mbOp}>
          <Txt x={MB_X} y={110} size={30} weight={700}>teacher probability kept by the student's 16</Txt>
          <Txt x={MB_X} y={146} size={22} fill={C.grey} weight={600}>mean over positions, before training</Txt>
          {MASS.map((m, j) => {
            const y = MB_Y[j];
            const fillW = (MB_W * m.v * mbFill[j]) / 100;
            const low = j === 1;
            return (
              <g key={m.name}>
                <Txt x={MB_X} y={y - 12} size={26} fill={C.soft} weight={600}>{m.name}</Txt>
                <rect x={MB_X} y={y} width={MB_W} height={MB_H} rx={10} fill={`url(#${ID}-hatchV)`} stroke={C.faint} strokeWidth={1.5} opacity={mbFill[j]} />
                <rect x={MB_X} y={y} width={fillW} height={MB_H} rx={10} fill={`url(#${ID}-teacher)`} stroke={C.teacher} strokeWidth={2} />
                {low && lowRing > 0.01 && (
                  <rect x={MB_X - 6} y={y - 6} width={MB_W + 12} height={MB_H + 12} rx={14} fill="none" stroke={C.white} strokeWidth={3} opacity={lowRing} />
                )}
                {!low && (
                  <Txt x={MB_X + MB_W + 28} y={y + MB_H / 2 + 14} size={40} weight={700} op={mbFill[j]}>{m.v.toFixed(2)}%</Txt>
                )}
              </g>
            );
          })}
          <Txt x={MB_X} y={500} size={24} fill={C.soft} font={mono} op={pr(t, T.teacherProb, 0.5, ease.enter)}>100 − 93.54 = 6.46% left out of the loss</Txt>
        </g>
      )}
      <Numeral x={MB_X + MB_W + 24} y={MB_Y[1] + MB_H / 2 + 30} op={Math.min(mbOp, pr(t, T.ninety3, 0.5, ease.enter))}>93.54%</Numeral>
      <Txt x={MB_X + MB_W + 28} y={MB_Y[1] + MB_H / 2 + 66} size={24} fill={C.soft} op={Math.min(mbOp, pr(t, T.ninety3, 0.5, ease.enter))} weight={600}>
        lowest of the three
      </Txt>

      {/* line 8: retained gain */}
      {gOp > 0.01 && (
        <g opacity={gOp}>
          <Txt x={G_X} y={112} size={24} fill={C.soft} font={mono} weight={600}>Qwen → Llama, full vocabulary: 32.86 − 26.96 = 5.90 points</Txt>
          <Txt x={G_X} y={148} size={24} fill={C.student} font={mono} weight={700} op={gTop[0]}>top-16: 32.64 − 26.96 = 5.68 points (untrained: 26.96)</Txt>
          {GAINS.map((g, j) => {
            const y = G_Y[j];
            const wf = g.full * G_SC * gFull[j];
            const wt = g.top * G_SC * gTop[j];
            return (
              <g key={g.name}>
                <Txt x={G_X - 22} y={y + 9} size={26} anchor="end" fill={C.soft} weight={600} op={clamp01(gFull[j] * 3)}>{g.name}</Txt>
                <rect x={G_X - 5} y={y - 26} width={wf + 10 * gFull[j]} height={52} rx={10} fill="none" stroke={C.soft} strokeWidth={2.5} strokeDasharray="7 5" />
                <rect x={G_X} y={y - 19} width={wt} height={38} rx={6} fill={`url(#${ID}-student)`} stroke={C.student} strokeWidth={2} />
                {j === 1 && gRing > 0.01 && (
                  <rect x={G_X - 7} y={y - 33} width={g.full * G_SC + 14} height={66} rx={14} fill="none" stroke={C.white} strokeWidth={3} opacity={gRing} />
                )}
              </g>
            );
          })}
          <Txt x={G_X + 5.9 * G_SC + 24} y={G_Y[0] + 10} size={28} font={mono} weight={700} op={gTop[0]}>5.68 ÷ 5.90 = 96.3%</Txt>
          <Txt x={G_X + 17.79 * G_SC + 20} y={G_Y[2] + 12} size={32} weight={700} op={gTop[2]}>98.4%</Txt>
        </g>
      )}
      <Numeral x={G_X + 5.94 * G_SC + 30} y={G_Y[1] + 30} op={Math.min(gOp, pr(t, T.ninety6, 0.5, ease.enter))}>96.1%</Numeral>
      <Txt x={G_X + 5.94 * G_SC + 330} y={G_Y[1] + 16} size={24} fill={C.soft} op={Math.min(gOp, pr(t, T.ninety6, 0.5, ease.enter))} weight={600}>
        lowest of the three pairs
      </Txt>

      {/* line 9: the k sweep */}
      {kOp > 0.01 && (
        <g opacity={kOp}>
          <Txt x={200} y={146} size={24} fill={C.grey} weight={600}>teacher mass kept · Qwen → Llama</Txt>
          <line x1={210} y1={440} x2={1060} y2={440} stroke={C.grey} strokeWidth={1.5} />
          <polyline
            points={KS.map((_, i) => `${kx(i)},${ky(KMASS[i])}`).join(' ')}
            fill="none" stroke={C.teacher} strokeWidth={3} pathLength={1} strokeDasharray={`${lineP} 1`} opacity={0.8} />
          {KS.map((k, i) => (
            <g key={k} opacity={dotP[i] > 0 ? 1 : 0}>
              <circle cx={kx(i)} cy={ky(KMASS[i])} r={11 * dotP[i]} fill={C.teacher} stroke={C.white} strokeWidth={2} />
              <Txt x={kx(i)} y={476} size={26} anchor="middle" fill={i === 2 ? C.white : C.soft} font={mono} weight={i === 2 ? 700 : 500} op={dotP[i]}>
                {i === 0 ? `k = ${k}` : String(k)}
              </Txt>
            </g>
          ))}
          <Txt x={kx(0) + 18} y={ky(KMASS[0]) + 8} size={26} fill={C.white} op={dotP[0]} weight={600}>89.81</Txt>
          <Txt x={kx(5)} y={ky(KMASS[5]) - 22} size={26} fill={C.white} anchor="middle" op={dotP[5]} weight={600}>95.63</Txt>
          <Txt x={kx(2) - 18} y={ky(KMASS[2]) - 16} size={26} fill={C.white} anchor="end" op={dotP[2]} weight={600}>93.92</Txt>
          {ring16 > 0.01 && (
            <g opacity={ring16}>
              <circle cx={kx(2)} cy={ky(KMASS[2])} r={24} fill="none" stroke={C.white} strokeWidth={3} />
              <Txt x={kx(2) + 10} y={ky(KMASS[2]) + 62} size={28} fill={C.white} weight={700}>16 = the example script's setting</Txt>
            </g>
          )}
        </g>
      )}
      <Txt x={640} y={92} size={32} anchor="middle" fill={C.white} op={pr(t, T.compact, 0.6, ease.enter)} weight={700}>a small comparison keeps most of the teacher’s probability</Txt>
    </g>
  );
}

export const vizScene = () => scene;
