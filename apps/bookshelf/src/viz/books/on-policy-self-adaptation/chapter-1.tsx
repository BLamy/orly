// The Lowest Fifth, chapter 1: one student-written answer, scored by a teacher, then pushed on by itself.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  BLUE_LIT,
  CORAL,
  CastDefs,
  Chip,
  DIM,
  ExampleBadge,
  GREEN,
  HALO,
  Label,
  Motes,
  Pool,
  PushArrow,
  SOFT,
  ScorePill,
  Strike,
  TeacherBadge,
  TokenCard,
  VIOLET,
  chipW,
  clamp01,
  lerp,
  makeMotes,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'on-policy-self-adaptation-1';

// ── the answer ─────────────────────────────────────────────────────────────
const TOKENS = ['Let', 'x', '=', '3', ',', 'so', '2x', '+', '1', '= 7'];
const LIKELY = [0.62, 0.55, 0.9, 0.08, 0.8, 0.45, 0.38, 0.85, 0.12, 0.7];
const N = TOKENS.length;
const CW = 92;
const GAP = 14;
const X0 = 640 - (N * CW + (N - 1) * GAP) / 2;
const TOP = 165;
const CH = 210;
const ROW_CY = TOP + CH / 2;
const cardX = (i: number) => X0 + i * (CW + GAP);
const cardCx = (i: number) => cardX(i) + CW / 2;
const LOW = [3, 8]; // ' 3' and ' 1', the two shortest bars
const PILL_UP = [true, false, true, true, true, true, false, true, true, true];
const FLIPPED = [3, 6];
const PILL_Y = TOP - 30;
const PX = 118; // arrow length for a push of 1.0

// ── the three training curves: a sketch that ends in one place ─────────────
const CHART = { x0: 190, x1: 900, y0: 470, y1: 250 };
const CURVES = [
  { name: 'keep all', color: BLUE_LIT, reach: 0.66 },
  { name: 'noisy only', color: CORAL, reach: 0.84 },
  { name: 'noise removed', color: GREEN, reach: 0.52 },
];
const curveY = (reach: number, u: number) => 1 - Math.pow(1 - Math.min(u / reach, 1), 2.4);
const curvePts = CURVES.map((c) =>
  Array.from({ length: 61 }, (_, k) => {
    const u = k / 60;
    const wob = Math.sin(u * 23 + c.reach * 9) * 0.018 * (1 - u);
    return [lerp(CHART.x0, CHART.x1, u), lerp(CHART.y0, CHART.y1, 0.04 + 0.96 * curveY(c.reach, u) + wob)] as [number, number];
  }),
);

// ── noise rates, the paper's own ───────────────────────────────────────────
const RATES = [
  { name: '4B teacher', v: 30.6 },
  { name: '30B-A3B teacher', v: 34.7 },
  { name: '235B-A22B teacher', v: 50.6 },
];
const BAR_X = 640;
const BAR_W = 520; // = 100%
const motes = makeMotes(mulberry32(71), 34);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const write = tl.channel('write', 0);
  tl.tween(write, 1, { at: 0.1, dur: 2.4, ease: ease.linear });
  const teach = tl.channel('teach', 0);
  tl.tween(teach, 1, { at: voice.on(0, 'stronger teacher') - 0.05, dur: 0.6, ease: ease.enter });
  const pills = tl.channel('pills', 0);
  tl.tween(pills, 1, { at: voice.on(0, 'score'), dur: 1.6, ease: ease.linear });
  const wordpiece = tl.channel('wordpiece', 0);
  tl.tween(wordpiece, 1, { at: voice.on(0, 'tokens'), dur: 0.5, ease: ease.enter });
  const stud = tl.channel('stud', 0);
  tl.tween(stud, 1, { at: voice.on(0, 'smaller student'), dur: 0.5, ease: ease.enter });

  // line 1
  const onp = tl.channel('onp', 0);
  tl.tween(onp, 1, { at: voice.on(1, 'on-policy'), dur: 0.6, ease: ease.move });
  const offp = tl.channel('offp', 0);
  tl.tween(offp, 1, { at: voice.on(1, 'off-policy'), dur: 0.6, ease: ease.move });
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: voice.on(1, 'disagree') - 0.1, dur: 0.7, ease: ease.move });
  const dis = tl.channel('dis', 0);
  tl.tween(dis, 1, { at: voice.on(1, 'scores') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wordpiece, 0, { at: voice.at(1) + 1.5, dur: 0.5, ease: ease.move });

  // line 2: the row lifts, the final answer is scored wrongly both ways, then the noise rates
  const lift = tl.channel('lift', 0);
  const l2 = voice.on(2, 'noisy');
  tl.tween(lift, 1, { at: l2, dur: 1.0, ease: ease.move });
  tl.tween(dis, 0, { at: l2 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(stud, 0, { at: l2 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(offp, 0, { at: l2 - 0.3, dur: 0.5, ease: ease.move });
  const teachPos = tl.channel('teachPos', 0);
  tl.tween(teachPos, 1, { at: l2 - 0.3, dur: 0.6, ease: ease.move });
  const finalGlow = tl.channel('finalGlow', 0);
  tl.tween(finalGlow, 1, { at: voice.on(2, 'final answers'), dur: 0.5, ease: ease.enter });
  const right = tl.channel('right', 0);
  tl.tween(right, 1, { at: voice.on(2, 'right'), dur: 0.8, ease: ease.move });
  const wrong = tl.channel('wrong', 0);
  tl.tween(wrong, 1, { at: voice.on(2, 'wrong'), dur: 0.8, ease: ease.move });
  const stampR = tl.channel('stampR', 0);
  tl.tween(stampR, 1, { at: voice.on(2, 'down'), dur: 0.35, ease: ease.pop });
  const stampW = tl.channel('stampW', 0);
  tl.tween(stampW, 1, { at: voice.on(2, 'up'), dur: 0.35, ease: ease.pop });
  const rates = tl.channel('rates', 0);
  tl.tween(rates, 1, { at: voice.on(2, 'Bigger teachers') - 0.05, dur: 1.9, ease: ease.linear });
  const panel = tl.channel('panel', 1);
  tl.tween(panel, 0, { at: voice.at(3) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(finalGlow, 0, { at: voice.at(3) + 0.1, dur: 0.6, ease: ease.move });

  // line 3: the noisy pills are lifted out, three curves end in one place
  const filt = tl.channel('filt', 0);
  tl.tween(filt, 1, { at: voice.on(3, 'filtering'), dur: 1.2, ease: ease.move });
  const curves = tl.channel('curves', 0);
  tl.tween(curves, 1, { at: voice.on(3, 'filtering'), dur: voice.on(3, 'converges') - voice.on(3, 'filtering') + 0.4, ease: ease.draw });
  const axes = tl.channel('axes', 0);
  tl.tween(axes, 1, { at: voice.on(3, 'filtering') - 0.1, dur: 0.6, ease: ease.enter });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(3, 'barely changes'), dur: 0.6, ease: ease.enter });
  const chartOut = tl.channel('chartOut', 0);
  tl.tween(chartOut, 1, { at: voice.at(4), dur: 0.7, ease: ease.move });

  // line 4: back to centre; the teacher turns to a ghost and a question rises
  tl.tween(lift, 0, { at: voice.at(4) + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(teachPos, 0, { at: voice.at(4) + 0.6, dur: 0.8, ease: ease.move });
  const tSlide = tl.channel('tSlide', 0);
  tl.tween(tSlide, 1, { at: voice.on(4, 'not the teacher'), dur: 0.9, ease: ease.move });
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(4, 'not the teacher'), dur: 0.7, ease: ease.move });
  const ques = tl.channel('ques', 0);
  tl.tween(ques, 1, { at: voice.on(4, 'not the teacher') + 0.1, dur: 0.8, ease: ease.enter });

  // line 5: the bars rise, the likely cards dim, two stay lit
  const goneT = tl.channel('goneT', 0);
  tl.tween(goneT, 1, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(ques, 0, { at: voice.on(5, 'concentrates'), dur: 0.5, ease: ease.move });
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(5, 'concentrates'), dur: 1.4, ease: ease.linear });
  const barNote = tl.channel('barNote', 0);
  tl.tween(barNote, 1, { at: voice.on(5, 'concentrates') + 0.2, dur: 0.5, ease: ease.enter });
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: voice.on(5, 'least likely'), dur: 0.8, ease: ease.move });
  const fifth = tl.channel('fifth', 0);
  tl.tween(fifth, 1, { at: voice.on(5, 'likely'), dur: 0.6, ease: ease.enter });

  // line 6: one fixed push down; no teacher
  tl.tween(barNote, 0, { at: voice.at(6) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(fifth, 0, { at: voice.on(6, 'one fixed') - 0.2, dur: 0.5, ease: ease.move });
  const push = tl.channel('push', 0);
  tl.tween(push, 0.5, { at: voice.on(6, 'one fixed'), dur: 1.0, ease: ease.move });
  const push8 = tl.channel('push8', 0);
  tl.tween(push8, 0.5, { at: voice.on(6, 'one fixed'), dur: 1.0, ease: ease.move });
  const nums = tl.channel('nums', 0);
  tl.tween(nums, 1, { at: voice.on(6, 'negative advantage'), dur: 0.5, ease: ease.enter });
  const advNote = tl.channel('advNote', 0);
  tl.tween(advNote, 1, { at: voice.on(6, 'negative advantage') + 0.2, dur: 0.5, ease: ease.enter });
  const noT = tl.channel('noT', 0);
  tl.tween(noT, 1, { at: voice.on(6, 'teacher') - 0.1, dur: 0.5, ease: ease.enter });

  // line 7: the method's name; entropy grows; the pressure varies
  tl.tween(noT, 0, { at: voice.at(7) - 0.1, dur: 0.4, ease: ease.move });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.at(7), dur: 0.6, ease: ease.pop });
  tl.tween(advNote, 0, { at: voice.on(7, 'keeps') , dur: 0.5, ease: ease.move });
  const ent = tl.channel('ent', 0);
  tl.tween(ent, 1, { at: voice.on(7, 'entropy') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(push8, 1.0, { at: voice.on(7, 'vary'), dur: 1.0, ease: ease.move });
  const range = tl.channel('range', 0);
  tl.tween(range, 1, { at: voice.on(7, 'vary') + 0.3, dur: 0.5, ease: ease.enter });

  // line 8: three chips struck out; the row feeds itself
  tl.tween(title, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(range, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  const chips = [
    { show: tl.channel('c0', 0), strike: tl.channel('s0', 0), word: 'teacher model' },
    { show: tl.channel('c1', 0), strike: tl.channel('s1', 0), word: 'reward model' },
    { show: tl.channel('c2', 0), strike: tl.channel('s2', 0), word: 'reference forward pass' },
  ];
  chips.forEach((c, i) => {
    tl.tween(c.show, 1, { at: voice.on(8, c.word) - 0.1, dur: 0.45, ease: ease.enter });
    tl.tween(c.strike, 1, { at: voice.on(8, c.word) + 0.45, dur: 0.4, ease: ease.move });
    void i;
  });
  const entNote = tl.channel('entNote', 0);
  tl.tween(entNote, 1, { at: voice.on(7, 'entropy'), dur: 0.5, ease: ease.enter });
  tl.tween(entNote, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  const loop = tl.channel('loop', 0);
  tl.tween(loop, 1, { at: voice.on(8, 'the policy becomes'), dur: 1.3, ease: ease.draw });
  const own = tl.channel('own', 0);
  tl.tween(own, 1, { at: voice.on(8, 'its own'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, write, teach, pills, wordpiece, stud, onp, offp, flip, dis, lift, teachPos, finalGlow, right, wrong,
    stampR, stampW, rates, panel, filt, curves, axes, same, chartOut, ghost, ques, tSlide, goneT, bars, barNote, pick, fifth,
    push, push8, nums, advNote, noT, title, ent, range, chips, entNote, loop, own,
  };
}
const scene = buildScene();

function Stamp({ x, y, p }: { x: number; y: number; p: number }) {
  if (p <= 0.01) return null;
  const s = lerp(1.6, 1, smooth(p));
  return (
    <g transform={`translate(${x} ${y}) rotate(-10) scale(${s})`} opacity={clamp01(p * 1.5)}>
      <rect x={-62} y={-24} width={124} height={44} rx={6} fill="rgba(20,14,2,0.7)" stroke={AMBER} strokeWidth={3} />
      <text x={0} y={10} fontSize={28} fontFamily={ui} fontWeight={800} letterSpacing={3} fill={AMBER} textAnchor="middle">
        NOISY
      </text>
    </g>
  );
}

function Verdict({ x, y, ok, p, stamp }: { x: number; y: number; ok: boolean; p: number; stamp: number }) {
  if (p <= 0.01) return null;
  // the card leaves the final-answer slot in the lifted row and lands here
  const fx = cardCx(N - 1);
  const fy = 136;
  const u = smooth(p);
  const cx = lerp(fx, x, u);
  const cy = lerp(fy, y, u);
  const k = lerp(0.4, 1, u);
  const w = 150;
  const h = 160;
  const col = ok ? GREEN : CORAL;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${k})`}>
      <TokenCard id={ID} x={-w / 2} y={-h / 2} w={w} h={h} text="" />
      {ok ? (
        <path d="M-34,-8 L-10,18 L36,-40" fill="none" stroke={col} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M-28,-38 L28,18 M28,-38 L-28,18" fill="none" stroke={col} strokeWidth={12} strokeLinecap="round" />
      )}
      <g transform="scale(1.5)">
        <ScorePill x={0} y={-h / 2 / 1.5 - 20} up={!ok} show={u} />
      </g>
      <Label x={0} y={h / 2 + 42} text={ok ? 'right answer' : 'wrong answer'} size={28} color={col} opacity={u} />
      <Stamp x={0} y={h / 2 - 14} p={stamp} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const write = s.get(scene.write);
  const lift = s.get(scene.lift);
  const k = lerp(1, 0.62, lift);
  const rowCy = lerp(ROW_CY, 136, lift) + Math.sin(t * 0.6) * 3;
  const sweepX = X0 - 260 + ((t * 115) % 1700);
  const bars = s.get(scene.bars);
  const pick = s.get(scene.pick);
  const ent = s.get(scene.ent);
  const pills = s.get(scene.pills);
  const flip = s.get(scene.flip);
  const filt = s.get(scene.filt);
  const ghost = s.get(scene.ghost);
  const goneT = s.get(scene.goneT);
  const teachPos = s.get(scene.teachPos);
  const finalGlow = s.get(scene.finalGlow);
  const panel = s.get(scene.panel);
  const chartOut = s.get(scene.chartOut);
  const push = s.get(scene.push);
  const push8 = s.get(scene.push8);
  const loop = s.get(scene.loop);
  const nums = s.get(scene.nums);

  // map a point in row coordinates to the stage
  const rowT = `translate(640 ${rowCy}) scale(${k}) translate(-640 ${-ROW_CY})`;

  const curvesP = s.get(scene.curves);
  const chartA = (1 - smooth(chartOut)) * smooth(s.get(scene.axes));
  const chartDrop = smooth(chartOut) * 60;

  // the loop back: from each arrow tip round the side and into the row's end
  const tip3 = TOP + CH + push * PX;
  const tip8 = TOP + CH + push8 * PX;
  const loopL = `M${cardCx(3)},${tip3 + 10} C${cardCx(3) - 200},${tip3 + 48} 70,${tip3 + 40} 70,${ROW_CY + 70} S${X0 - 30},${ROW_CY} ${X0 - 6},${ROW_CY}`;
  const loopR = `M${cardCx(8)},${tip8 + 8} C${cardCx(8) + 140},${tip8 + 16} 1210,${tip8 - 20} 1210,${ROW_CY + 80} S${cardX(9) + CW + 30},${ROW_CY} ${cardX(9) + CW + 6},${ROW_CY}`;

  return (
    <g>
      <CastDefs id={ID} />
      <Motes pts={motes} t={t} />
      <Pool id={ID} cx={640} cy={rowCy + 10} rx={620 * k} ry={190 * k} />

      {/* the row: the student's answer */}
      <g transform={rowT}>
        {TOKENS.map((tok, i) => {
          const show = stag(write, i, N, 0.6);
          const isLow = LOW.includes(i);
          const bright = isLow ? 1 : lerp(1, 0.25, smooth(pick));
          const glowFinal = i === N - 1 ? finalGlow : 0;
          return (
            <g key={i}>
              {glowFinal > 0.01 && (
                <rect x={cardX(i) - 8} y={TOP - 8} width={CW + 16} height={CH + 16} rx={22} fill="none" stroke={AMBER} strokeWidth={4} opacity={glowFinal} />
              )}
              <TokenCard
                id={ID}
                x={cardX(i)}
                y={TOP}
                w={CW}
                h={CH}
                text={tok}
                textSize={34}
                bar={LIKELY[i]}
                barGrow={stag(bars, i, N, 2)}
                show={show}
                bright={bright}
                coral={isLow ? smooth(pick) : 0}
                glow={isLow ? smooth(pick) * 0.8 : 0}
                ent={i === 3 ? 0.3 : i === 8 ? 0.95 : 0}
                entGrow={isLow ? ent : 0}
                sheen={(sweepX - cardX(i)) / CW}
                textTop={smooth(stag(bars, i, N, 2))}
              />
            </g>
          );
        })}

        {/* the teacher's score pills */}
        {TOKENS.map((_, i) => {
          const drop = stag(pills, i, N, 1);
          if (drop <= 0.01) return null;
          const isNoisy = FLIPPED.includes(i);
          const away = isNoisy ? smooth(filt) : 0;
          const gone = smooth(goneT);
          return (
            <ScorePill
              key={i}
              x={cardCx(i)}
              y={PILL_Y - (1 - smooth(drop)) * 50 - away * 90}
              up={PILL_UP[i]}
              show={smooth(drop) * (1 - away) * (1 - gone)}
              flip={isNoisy ? flip : 0}
              grey={away}
              ghost={ghost}
            />
          );
        })}

        {/* disagree: rings on the two flipped pills, joined to a word under the row */}
        {s.get(scene.dis) > 0.01 && (
          <g opacity={s.get(scene.dis)}>
            {FLIPPED.map((i) => (
              <g key={i}>
                <circle cx={cardCx(i)} cy={PILL_Y} r={34} fill="none" stroke={CORAL} strokeWidth={3} />
                <line x1={cardCx(i)} y1={TOP + CH + 6} x2={lerp(cardCx(i), 960, 0.92)} y2={TOP + CH + 46} stroke={CORAL} strokeWidth={2.5} strokeDasharray="5 5" opacity={0.8} />
              </g>
            ))}
            <Label x={960} y={TOP + CH + 82} text="scores can disagree" size={32} color={CORAL} />
          </g>
        )}

        {/* the push down */}
        <PushArrow id={ID} x={cardCx(3)} y={TOP + CH + 4} len={push * PX} width={30} />
        <PushArrow id={ID} x={cardCx(8)} y={TOP + CH + 4} len={push8 * PX} width={30} />
        {nums > 0.01 && (
          <g>
            <Label x={cardCx(3) - 26} y={TOP + CH + push * PX * 0.5 + 22} text="−0.5" size={48} color={CORAL} anchor="end" weight={800} opacity={nums} />
            <Label x={cardCx(8) + 26} y={TOP + CH + push8 * PX * 0.5 + 22} text={push8 > 0.75 ? '−1.0' : '−0.5'} size={48} color={CORAL} anchor="start" weight={800} opacity={nums} />
          </g>
        )}

        {/* the loop: its own words become the signal */}
        {loop > 0.01 && (
          <g fill="none" stroke={CORAL} strokeWidth={5} strokeLinecap="round" opacity={0.95}>
            <path d={loopL} pathLength={1} strokeDasharray={`${smooth(loop)} 1`} />
            <path d={loopR} pathLength={1} strokeDasharray={`${smooth(loop)} 1`} />
          </g>
        )}
        {loop > 0.9 && (
          <g opacity={clamp01((loop - 0.9) * 10)}>
            <path d={`M${X0 - 4},${ROW_CY} l-18,-11 l0,22 Z`} fill={CORAL} />
            <path d={`M${cardX(9) + CW + 4},${ROW_CY} l18,-11 l0,22 Z`} fill={CORAL} />
          </g>
        )}
      </g>

      {/* labels under and around the row (row coordinates match the stage when the row is home) */}
      <Label x={cardX(N - 1) + CW} y={TOP + CH + 64} text="token = a word-piece" size={28} color={DIM} anchor="end" opacity={s.get(scene.wordpiece) * (1 - lift)} />
      {(() => {
        const st = s.get(scene.stud);
        const on = s.get(scene.onp);
        if (st <= 0.01) return null;
        return (
          <g opacity={st}>
            <Label x={X0} y={TOP + CH + 64} text="student: the small model" size={30} color={BLUE_LIT} anchor="start" opacity={1 - on} />
            <Label x={X0} y={TOP + CH + 64} text="the student wrote these words" size={30} color={BLUE_LIT} anchor="start" opacity={on} />
          </g>
        );
      })()}

      {/* the teacher */}
      {(() => {
        const show = s.get(scene.teach) * (1 - smooth(goneT)) * (1 - smooth(teachPos));
        const tx = lerp(640, 250, smooth(s.get(scene.tSlide)));
        const off = s.get(scene.offp);
        const subs = show * (1 - smooth(s.get(scene.tSlide)));
        return (
          <g>
            <TeacherBadge id={ID} x={tx} y={82} show={show} ghost={ghost} />
            <Label x={488} y={92} text="a bigger model" size={28} color={AMBER} anchor="end" opacity={subs * (1 - off) * (1 - s.get(scene.lift))} />
            <Label x={488} y={92} text="the teacher would not have" size={28} color={AMBER} anchor="end" opacity={subs * off} />
          </g>
        );
      })()}

      {/* line 2: the final answer scored the wrong way, and how often */}
      {panel > 0.01 && (
        <g opacity={panel}>
          <Verdict x={225} y={346} ok p={s.get(scene.right)} stamp={s.get(scene.stampR)} />
          <Verdict x={435} y={346} ok={false} p={s.get(scene.wrong)} stamp={s.get(scene.stampW)} />
          {(() => {
            const r = s.get(scene.rates);
            if (r <= 0.01) return null;
            return (
              <g>
                <line x1={BAR_X + BAR_W / 2} y1={252} x2={BAR_X + BAR_W / 2} y2={490} stroke={SOFT} strokeWidth={2} strokeDasharray="6 6" opacity={0.45 * clamp01(r * 4)} />
                {RATES.map((row, i) => {
                  const u = smooth(stag(r, i, 3, 0.4));
                  if (u <= 0.01) return null;
                  const y = 300 + i * 80;
                  const w = (BAR_W * row.v) / 100;
                  return (
                    <g key={i} opacity={clamp01(u * 3)}>
                      <rect x={BAR_X} y={y} width={BAR_W} height={26} rx={8} fill="rgba(148,163,184,0.12)" />
                      <rect x={BAR_X} y={y} width={w * u} height={26} rx={8} fill={AMBER} opacity={0.92} />
                      <text x={BAR_X} y={y - 12} fontSize={26} fontFamily={ui} fontWeight={650} fill={SOFT} stroke={HALO} strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">
                        <tspan fontSize={26}>{row.name}</tspan>
                        <tspan fontSize={40} fontWeight={800} fill={AMBER} dx={16}>{`${(row.v * u).toFixed(1)}%`}</tspan>
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })()}
        </g>
      )}

      {/* line 3: three curves that end in one place (a sketch) */}
      {chartA > 0.01 && (
        <g opacity={chartA} transform={`translate(0 ${chartDrop})`}>
          <line x1={CHART.x0} y1={CHART.y0} x2={CHART.x1 + 20} y2={CHART.y0} stroke={DIM} strokeWidth={2} opacity={0.6} />
          <line x1={CHART.x0} y1={CHART.y0} x2={CHART.x0} y2={CHART.y1 - 30} stroke={DIM} strokeWidth={2} opacity={0.6} />
          <Label x={CHART.x1 + 20} y={CHART.y0 - 14} text="training steps" size={24} color={DIM} anchor="end" />
          <Label x={CHART.x0 + 12} y={CHART.y1 - 20} text="score" size={24} color={DIM} anchor="start" />
          <Label x={CHART.x0 + 110} y={CHART.y1 - 20} text="a sketch, not data" size={22} color={DIM} anchor="start" weight={500} />
          {CURVES.map((c, ci) => {
            const pts = curvePts[ci];
            const m = Math.max(1, Math.round(curvesP * (pts.length - 1)));
            const d = `M${pts.slice(0, m + 1).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}`;
            const [ex, ey] = pts[m];
            return (
              <g key={ci}>
                <path d={d} fill="none" stroke={c.color} strokeWidth={10} opacity={0.18} strokeLinecap="round" />
                <path d={d} fill="none" stroke={c.color} strokeWidth={4} strokeLinecap="round" />
                <circle cx={ex} cy={ey} r={7} fill={c.color} />
              </g>
            );
          })}
          {CURVES.map((c, ci) => (
            <Label key={ci} x={CHART.x1 + 40} y={CHART.y1 - 18 + ci * 40} text={c.name} size={28} color={c.color} anchor="start" opacity={clamp01(curvesP * 3)} />
          ))}
          {(() => {
            const u = s.get(scene.same);
            if (u <= 0.01) return null;
            const y = CHART.y1 + 4;
            return (
              <g opacity={u}>
                <circle cx={CHART.x1} cy={y} r={24} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="5 4" opacity={0.8} />
                <path d={`M${CHART.x1 + 34},${CHART.y1 + 92} l14,0 l0,-${92 + 40} l-14,0`} fill="none" stroke={SOFT} strokeWidth={2.5} opacity={0} />
                <text x={CHART.x1 + 40} y={CHART.y1 + 150} fontFamily={ui} fontWeight={650} fontSize={30} fill={SOFT}>
                  <tspan x={CHART.x1 + 40}>all end in</tspan>
                  <tspan x={CHART.x1 + 40} dy={38}>the same place</tspan>
                </text>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 4: the question */}
      {(() => {
        const q = s.get(scene.ques);
        if (q <= 0.01) return null;
        const rise = (1 - smooth(q)) * 30;
        return (
          <g opacity={smooth(q)} transform={`translate(0 ${rise})`}>
            <text x={690} y={140} fontSize={120} fontFamily={ui} fontWeight={800} fill={SOFT} textAnchor="end">
              ?
            </text>
            <Label x={710} y={110} text="so what is it" size={34} color={SOFT} anchor="start" />
            <Label x={710} y={150} text="learning from?" size={34} color={SOFT} anchor="start" />
          </g>
        );
      })()}

      {/* line 5: what the bar is, and the lowest fifth */}
      <Label x={X0} y={112} text="bar = how likely" size={30} color={SOFT} anchor="start" opacity={s.get(scene.barNote)} />
      <Label x={X0} y={148} text="the student thought it" size={26} color={DIM} anchor="start" opacity={s.get(scene.barNote)} />
      {(() => {
        const u = s.get(scene.fifth);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <Label x={746} y={448} text="2 of 10 = 20%" size={60} color={SOFT} weight={800} />
            <Label x={746} y={490} text="learning happens here" size={26} color={CORAL} />
          </g>
        );
      })()}

      {/* line 6: what an advantage is; no teacher */}
      {(() => {
        const u = s.get(scene.advNote);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <Label x={746} y={440} text="advantage = a push" size={32} color={SOFT} />
            <Label x={746} y={480} text="negative = push down" size={30} color={CORAL} />
          </g>
        );
      })()}
      {(() => {
        const u = s.get(scene.noT);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <TeacherBadge id={ID} x={640} y={82} show={1} ghost={1} label="no teacher" />
            <Label x={640} y={150} text="same results as with a teacher" size={28} color={GREEN} />
          </g>
        );
      })()}

      {/* line 7: the method, entropy, the range */}
      {(() => {
        const u = s.get(scene.title);
        if (u <= 0.01) return null;
        return (
          <g opacity={clamp01(u)} transform={`translate(640 110) scale(${lerp(1.25, 1, clamp01(u))})`}>
            <text x={0} y={0} fontSize={50} fontFamily={ui} fontWeight={800} fill={SOFT} textAnchor="middle" letterSpacing={0.5}>
              On-Policy Self-Adaptation
            </text>
          </g>
        );
      })()}
      {(() => {
        const u = s.get(scene.entNote);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <Label x={746} y={424} text="entropy =" size={32} color={VIOLET} weight={700} />
            <Label x={746} y={458} text="how undecided the model was" size={26} color={VIOLET} />
          </g>
        );
      })()}
      <Label x={746} y={500} text="−0.5 … −1.0" size={36} color={CORAL} weight={800} opacity={s.get(scene.range)} />

      {/* line 8: what it does not need */}
      {scene.chips.map((c, i) => {
        const show = s.get(c.show);
        if (show <= 0.01) return null;
        const x = [300, 610, 930][i];
        const word = ['teacher model', 'reward model', 'reference pass'][i];
        const w = chipW(word);
        return (
          <g key={i}>
            <Chip x={x} y={104} text={word} show={show} />
            <Strike x1={x - w / 2 + 10} x2={x + w / 2 - 10} y={104} p={s.get(c.strike)} />
          </g>
        );
      })}
      <Label x={746} y={462} text="its own words are the signal" size={32} color={SOFT} opacity={s.get(scene.own)} />

      <ExampleBadge opacity={clamp01(write * 4)} x={1236} y={72} />
    </g>
  );
}

export const vizScene = () => scene;
