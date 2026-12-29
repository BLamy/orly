// Reading Between the Dots, chapter 1: a question, ten dots and an empty answer slot; the dots turn out to do work
// (54 → 72, 31 → 61), are cut open to show hidden states, swallow a readable sum, and a teal lens arrives to read them.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_HI,
  AnswerSlot,
  BigQ,
  CastDefs,
  Check,
  Dot,
  ExampleTag,
  Eye,
  GREEN_HI,
  GREY_HI,
  Label,
  Lens,
  MONO,
  QuestionCard,
  SOFT,
  TEAL_HI,
  VIOLET_INK,
  clamp01,
  lerp,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-filler-tokens-1';

// ── the strip, in its own coordinates (drawn at home: centre 640, 330) ────
const CY = 330;
const CARD = { x: 160, w: 232, h: 150 };
const ANS = { x: 1150, w: 172, h: 104 };
const N = 10;
const R = 32;
const DX0 = 322;
const DX1 = 1020;
const DOT_X = Array.from({ length: N }, (_, i) => DX0 + ((DX1 - DX0) * i) / (N - 1));
// two pairs of identical dots trade places to show they are interchangeable
const SWAPS: [number, number][] = [
  [1, 6],
  [3, 8],
];

// ── the bars (paper numbers, DeepSeek V3) ───────────────────────────────
const BASE = 470;
const PX100 = 300; // 100% = 300 px
const BW = 112;
const BARS = [
  { x: 330, v: 54, label: '54%', grey: true },
  { x: 462, v: 72, label: '72%', grey: false },
  { x: 712, v: 31, label: '31%', grey: true },
  { x: 844, v: 61, label: '61%', grey: false },
];

// ── the written sum that gets smeared into the dots (an example) ─────────
const SUM = '14 + 62 = 76';
const SUM_Y = 182;
const SUM_FS = 62;
const CH_W = SUM_FS * 0.6;
const SUM_X0 = 640 - (SUM.length * CH_W) / 2;
const GLYPHS = SUM.split('')
  .map((c, k) => ({ c, x: SUM_X0 + k * CH_W + CH_W / 2 }))
  .filter((g) => g.c !== ' ');
const GLYPH_DOT = GLYPHS.map((_, g) => Math.round((g * (N - 1)) / (GLYPHS.length - 1)));

// ── the tiny machine of line 6 (stage coordinates) ──────────────────────
const TOY = { x0: 92, y0: 130, box: 50, gap: 14, rowGap: 14 };
const toyX = (i: number) => TOY.x0 + i * (TOY.box + TOY.gap) + TOY.box / 2;
const toyY = (r: number) => TOY.y0 + r * (TOY.box + TOY.rowGap) + TOY.box / 2;
const TOY_CX = toyX(2.5);
const TOY_CY = toyY(1);

// the strip's final place, and where a strip point lands on the stage
const END = { x: 640, y: 452, k: 0.85 };
const LENS_DOT = 2;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — the strip assembles
  const track = tl.channel('track', 0);
  const ansIn = tl.channel('ansIn', 0);
  const cardIn = tl.channel('cardIn', 0);
  const cardFrame = tl.channel('cardFrame', 0);
  tl.tween(cardFrame, 1, { at: 0.25, dur: 0.6, ease: ease.enter });
  const dotsIn = tl.channel('dotsIn', 0);
  const tenLbl = tl.channel('tenLbl', 0);
  const lit = tl.channel('lit', 0);
  const ripple = tl.channel('ripple', 0);
  tl.tween(ansIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const rings = tl.channel('rings', 0);
  tl.tween(rings, 1, { at: 0.15, dur: 1.2, ease: ease.linear });
  tl.tween(track, 1, { at: 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(cardIn, 1, { at: voice.on(0, 'question') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(dotsIn, 1, { at: voice.on(0, 'row of dots') - 0.1, dur: 1.3, ease: ease.linear });
  tl.tween(tenLbl, 1, { at: voice.on(0, 'dots#2'), dur: 0.5, ease: ease.enter });
  tl.tween(lit, 1, { at: voice.on(0, 'still use them'), dur: 0.9, ease: ease.move });
  tl.tween(ripple, 1, { at: voice.on(0, 'still use them'), dur: 1.5, ease: ease.linear });

  // line 1 — inert? no: it moves. Then the dots go up and the model is named.
  tl.tween(lit, 0.12, { at: voice.on(1, 'inert'), dur: 0.7, ease: ease.move });
  const ripple2 = tl.channel('ripple2', 0);
  tl.tween(lit, 1, { at: voice.on(1, 'It moves'), dur: 0.5, ease: ease.enter });
  tl.tween(ripple2, 1, { at: voice.on(1, 'It moves'), dur: 1.3, ease: ease.linear });
  const up = tl.channel('up', 0); // 0 = big row, 1 = small row at the top
  tl.tween(up, 1, { at: voice.on(1, 'Here are'), dur: 1.2, ease: ease.move });
  tl.tween(tenLbl, 0, { at: voice.on(1, 'Here are'), dur: 0.4, ease: ease.enter });
  const tag = tl.channel('tag', 0);
  const tagMove = tl.channel('tagMove', 0);
  tl.tween(tag, 1, { at: voice.on(1, 'frontier open weights model') - 0.1, dur: 0.6, ease: ease.enter });

  // line 2 — the bars
  tl.tween(tagMove, 1, { at: voice.on(2, 'fact'), dur: 0.9, ease: ease.move });
  const g1 = tl.channel('g1', 0);
  const g2 = tl.channel('g2', 0);
  tl.tween(g1, 1, { at: voice.on(2, 'fact') + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(g2, 1, { at: voice.on(2, 'small'), dur: 0.6, ease: ease.enter });
  const bar = [0, 1, 2, 3].map((i) => tl.channel(`bar${i}`, 0));
  const num = [0, 1, 2, 3].map((i) => tl.channel(`num${i}`, 0));
  tl.tween(bar[0], 1, { at: voice.on(2, 'fifty four'), dur: 0.8, ease: ease.move });
  tl.tween(num[0], 1, { at: voice.on(2, 'fifty four'), dur: 0.5, ease: ease.enter });
  tl.tween(bar[1], 1, { at: voice.on(2, 'seventy two'), dur: 0.9, ease: ease.move });
  tl.tween(num[1], 1, { at: voice.on(2, 'seventy two'), dur: 0.5, ease: ease.enter });
  tl.tween(bar[2], 1, { at: voice.on(2, 'nearly doubles') - 0.1, dur: 0.7, ease: ease.move });
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(2, 'doubles'), dur: 0.8, ease: ease.move });
  tl.tween(bar[3], 1, { at: voice.on(2, 'doubles') + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(num[2], 1, { at: voice.on(2, 'thirty one'), dur: 0.5, ease: ease.enter });
  tl.tween(num[3], 1, { at: voice.on(2, 'sixty one'), dur: 0.5, ease: ease.enter });
  const foot = tl.channel('foot', 0);
  tl.tween(foot, 1, { at: voice.after(2, 'sixty one') + 0.1, dur: 0.6, ease: ease.enter });

  // line 3 — bars fold, the row comes back big, identical, swapped, cut open
  const fold = tl.channel('fold', 0);
  const notAt = voice.on(3, 'Not');
  tl.tween(fold, 1, { at: notAt, dur: 0.7, ease: ease.move });
  tl.tween(tag, 0, { at: notAt, dur: 0.5, ease: ease.enter });
  tl.tween(up, 0, { at: notAt + 0.3, dur: 1.3, ease: ease.move });
  const bracket = tl.channel('bracket', 0);
  tl.tween(bracket, 1, { at: voice.on(3, 'identical') - 0.1, dur: 0.7, ease: ease.draw });
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(3, 'interchangeable') - 0.1, dur: 1.3, ease: ease.move });
  const open = tl.channel('open', 0);
  const hsLbl = tl.channel('hsLbl', 0);
  const hsAt = voice.on(3, 'hidden states');
  tl.tween(open, 1, { at: hsAt - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(bracket, 0, { at: hsAt - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hsLbl, 1, { at: hsAt, dur: 0.5, ease: ease.enter });

  // line 4 — a readable sum, then smeared into the dots
  const l4 = voice.at(4);
  tl.tween(hsLbl, 0, { at: l4 + 0.7, dur: 0.5, ease: ease.enter });
  tl.tween(open, 0, { at: l4 + 0.7, dur: 0.9, ease: ease.move });
  const sumIn = tl.channel('sumIn', 0);
  const overs = tl.channel('overs', 0);
  const smear = tl.channel('smear', 0);
  const invis = tl.channel('invis', 0);
  tl.tween(sumIn, 1, { at: voice.on(4, 'reasoning') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(overs, 1, { at: voice.on(4, 'oversight'), dur: 0.5, ease: ease.enter });
  tl.tween(smear, 1, { at: voice.on(4, 'smeared') - 0.1, dur: 2.0, ease: ease.linear });
  tl.tween(overs, 0, { at: voice.on(4, 'smeared') + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(invis, 1, { at: voice.on(4, 'decode'), dur: 0.5, ease: ease.enter });

  // line 5 — the sharp question, oversight beaten, the lens is built
  const qIn = tl.channel('qIn', 0);
  const qGrow = tl.channel('qGrow', 0);
  tl.tween(qIn, 1, { at: voice.on(5, 'question'), dur: 0.7, ease: ease.pop });
  tl.tween(invis, 0, { at: voice.on(5, 'question'), dur: 0.5, ease: ease.enter });
  const eyeIn = tl.channel('eyeIn', 0);
  const eyeX = tl.channel('eyeX', 0);
  tl.tween(eyeIn, 1, { at: voice.on(5, 'behavioral') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(eyeX, 1, { at: voice.on(5, 'defeats') + 0.05, dur: 0.5, ease: ease.move });
  tl.tween(eyeIn, 0, { at: voice.on(5, 'internal'), dur: 0.5, ease: ease.enter });
  const trace = tl.channel('trace', 0);
  tl.tween(open, 1, { at: voice.on(5, 'internal trace'), dur: 0.9, ease: ease.move });
  tl.tween(trace, 1, { at: voice.on(5, 'internal trace'), dur: 0.5, ease: ease.enter });
  const lensDraw = tl.channel('lensDraw', 0);
  const lensP = tl.channel('lensP', 0); // 0 = off left, 1 = on the row, 2 = on the toy, 3 = back on the row
  tl.tween(lensDraw, 1, { at: voice.on(5, 'building'), dur: 0.8, ease: ease.draw });
  tl.tween(lensP, 1, { at: voice.on(5, 'building'), dur: 1.1, ease: ease.move });
  tl.tween(trace, 0, { at: voice.on(5, 'decoder') - 0.3, dur: 0.3, ease: ease.enter });
  const dec = tl.channel('dec', 0);
  tl.tween(dec, 1, { at: voice.on(5, 'decoder'), dur: 0.6, ease: ease.enter });
  tl.tween(qGrow, 1, { at: voice.on(5, 'decoder'), dur: 1.0, ease: ease.move });

  // line 6 — the strip steps down, a tiny machine where the answer is known
  const away = tl.channel('away', 0);
  tl.tween(away, 1, { at: voice.on(6, 'build'), dur: 1.3, ease: ease.move });
  tl.tween(dec, 0, { at: voice.on(6, 'build') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(lensP, 2, { at: voice.on(6, 'tiny'), dur: 1.3, ease: ease.move });
  const toyIn = tl.channel('toyIn', 0);
  tl.tween(toyIn, 1, { at: voice.on(6, 'tiny transformer') - 0.1, dur: 1.0, ease: ease.linear });
  const toyNums = tl.channel('toyNums', 0);
  tl.tween(toyNums, 1, { at: voice.on(6, 'visible') - 0.1, dur: 0.9, ease: ease.linear });
  const check = tl.channel('check', 0);
  tl.tween(check, 1, { at: voice.on(6, 'construction'), dur: 0.6, ease: ease.draw });
  tl.tween(lensP, 3, { at: voice.on(6, 'same instruments') - 0.1, dur: 1.5, ease: ease.move });

  return {
    tl,
    life,
    track,
    rings,
    cardFrame,
    ansIn,
    cardIn,
    dotsIn,
    tenLbl,
    lit,
    ripple,
    ripple2,
    up,
    tag,
    tagMove,
    g1,
    g2,
    bar,
    num,
    ghost,
    foot,
    fold,
    bracket,
    swap,
    open,
    hsLbl,
    sumIn,
    overs,
    smear,
    invis,
    qIn,
    qGrow,
    eyeIn,
    eyeX,
    trace,
    lensDraw,
    lensP,
    dec,
    away,
    toyIn,
    toyNums,
    check,
  };
}
const scene = buildScene();

const wave = (p: number, i: number): number => {
  if (p <= 0 || p >= 1) return 0;
  const c = p * (N + 3) - 1.5;
  return Math.exp(-((c - i) * (c - i)) / 1.6);
};

export function Render({ s }: { s: SceneState }): ReactElement {
  const t = s.get(scene.life);
  const up = s.get(scene.up);
  const away = s.get(scene.away);
  const lit = s.get(scene.lit);
  const open = s.get(scene.open);
  const swap = s.get(scene.swap);
  const smear = s.get(scene.smear);
  const r1 = s.get(scene.ripple);
  const r2 = s.get(scene.ripple2);
  const fold = s.get(scene.fold);

  // strip transform: home → line-6 place
  const sx = lerp(640, END.x, away);
  const sy = lerp(CY, END.y, away);
  const sk = lerp(1, END.k, away);
  const toStage = (x: number, y: number): [number, number] => [sx + (x - 640) * sk, sy + (y - CY) * sk];

  // the dot row: while `up`, only the dots shrink to the top
  const rowK = lerp(1, 0.55, up);
  const rowY = lerp(CY, 112, up);
  const ends = 1 - clamp01(up * 1.6);
  const dotsIn = s.get(scene.dotsIn);

  // a dot flashes as a smeared glyph lands in it
  const flash = new Array<number>(N).fill(0);
  if (smear > 0 && smear < 1) {
    GLYPHS.forEach((_, k) => {
      const u = stag(smear, k, GLYPHS.length, 3);
      const after = smear * (GLYPHS.length + 2) - (k + 1);
      const f = u < 1 ? clamp01((u - 0.75) / 0.25) : clamp01(1 - after / 1.5);
      flash[GLYPH_DOT[k]] = Math.max(flash[GLYPH_DOT[k]], f);
    });
  }
  const dotPos = (i: number): [number, number] => {
    let x = DOT_X[i];
    let y = CY;
    for (const [a, b] of SWAPS) {
      if (i === a || i === b) {
        const other = i === a ? b : a;
        x = lerp(DOT_X[i], DOT_X[other], swap);
        y = CY + Math.sin(Math.PI * swap) * (i === a ? -70 : 70);
      }
    }
    return [640 + (x - 640) * rowK, rowY + (y - CY) * rowK];
  };

  // lens position along its path
  const lensP = s.get(scene.lensP);
  const rowLens = toStage(DOT_X[LENS_DOT], CY);
  const homeLens: [number, number] = [DOT_X[LENS_DOT], CY];
  const pts: [number, number, number][] = [
    [-120, CY, 62],
    [homeLens[0], homeLens[1], 62],
    [TOY_CX, TOY_CY + 6, 100],
    [rowLens[0], rowLens[1], 62 * END.k],
  ];
  const seg = Math.min(2, Math.floor(lensP));
  const lu = lensP - seg;
  // while the strip moves (lensP between 1 and 2 starts after `away`), keep the lens riding the row
  const from: [number, number, number] =
    seg === 1 ? [toStage(homeLens[0], homeLens[1])[0], toStage(homeLens[0], homeLens[1])[1], 62 * sk] : pts[seg];
  const to = pts[seg + 1];
  const lx = lerp(from[0], to[0], lu);
  const ly = lerp(from[1], to[1], lu) - Math.sin(Math.PI * lu) * (seg === 2 ? 60 : 0);
  const lr = lerp(from[2], to[2], lu);

  const tag = s.get(scene.tag);
  const tm = s.get(scene.tagMove);
  const qIn = s.get(scene.qIn);
  const qGrow = s.get(scene.qGrow);
  const toyIn = s.get(scene.toyIn);
  const toyNums = s.get(scene.toyNums);
  const sumIn = s.get(scene.sumIn);

  return (
    <g>
      <CastDefs id={ID} />

      {/* ── bars (stage coords) ── */}
      {fold < 1 && s.get(scene.g1) > 0 && (
        <g opacity={1 - fold}>
          {BARS.map((b, i) => {
            const v = s.get(scene.bar[i]);
            const grp = i < 2 ? s.get(scene.g1) : s.get(scene.g2);
            if (v <= 0.001 && grp <= 0.001) return null;
            const h = ((b.v * PX100) / 100) * v * (1 - fold);
            const n = s.get(scene.num[i]);
            return (
              <g key={i}>
                {v > 0.001 && (
                  <g>
                    <rect x={b.x} y={BASE - h} width={BW} height={h} rx={6} fill={`url(#${ID}-${b.grey ? 'gbar' : 'vbar'})`} />
                    <rect x={b.x} y={BASE - h} width={BW} height={Math.min(h, 4)} rx={2} fill="#fff" opacity={0.25} />
                  </g>
                )}
                <Label
                  x={b.x + BW / 2}
                  y={BASE - h - (b.grey ? 34 : 44)}
                  size={b.grey ? 50 : 68}
                  weight={800}
                  color={b.grey ? GREY_HI : VIOLET_INK}
                  op={n}
                >
                  {b.label}
                </Label>
              </g>
            );
          })}
          {/* the doubling: the grey 31 stacked on itself */}
          {s.get(scene.ghost) > 0.001 && (
            <rect
              x={BARS[2].x}
              y={BASE - ((31 * PX100) / 100) * (1 + s.get(scene.ghost)) * (1 - fold)}
              width={BW}
              height={((31 * PX100) / 100) * s.get(scene.ghost) * (1 - fold)}
              rx={6}
              fill="none"
              stroke={GREY_HI}
              strokeWidth={2.5}
              strokeDasharray="8 7"
              opacity={0.9}
            />
          )}
          {/* baselines arrive with their first bar */}
          {[0, 2].map((i) => {
            const v = s.get(scene.bar[i]);
            return v > 0 ? (
              <line
                key={i}
                x1={BARS[i].x - 18}
                x2={BARS[i].x - 18 + (2 * BW + 56) * Math.min(1, v * 2)}
                y1={BASE}
                y2={BASE}
                stroke="#cfd6e2"
                strokeOpacity={0.6}
                strokeWidth={2}
              />
            ) : null;
          })}
          <Label x={BARS[0].x + BW / 2} y={BASE + 26} size={22} color={GREY_HI} op={s.get(scene.bar[0])}>
            no dots
          </Label>
          <Label x={BARS[1].x + BW / 2} y={BASE + 26} size={22} color={VIOLET_INK} op={s.get(scene.bar[1])}>
            100–500 dots
          </Label>
          <Label x={BARS[0].x + BW + 10} y={BASE + 66} size={28} weight={600} op={s.get(scene.g1)}>
            fact + arithmetic
          </Label>
          <Label x={BARS[2].x + BW + 10} y={BASE + 66} size={28} weight={600} op={s.get(scene.g2)}>
            small equations
          </Label>
          <Label x={640} y={BASE + 108} size={21} color={SOFT} op={s.get(scene.foot)} italic>
            two-fact addition: only 21% → 24%
          </Label>
        </g>
      )}

      {/* ── the model tag ── */}
      {tag > 0 && (
        <g opacity={tag}>
          <Label
            x={lerp(640, 1238, tm)}
            y={lerp(310, 70, tm)}
            size={lerp(50, 28, tm)}
            weight={800}
            anchor={tm > 0.5 ? 'end' : 'middle'}
          >
            DeepSeek V3
          </Label>
          <Label
            x={lerp(640, 1238, tm)}
            y={lerp(366, 102, tm)}
            size={lerp(32, 22, tm)}
            color={SOFT}
            anchor={tm > 0.5 ? 'end' : 'middle'}
          >
            671 billion parameters
          </Label>
          <Label x={640} y={420} size={25} color={TEAL_HI} op={1 - clamp01(tm * 2)}>
            open weights = anyone can download it
          </Label>
        </g>
      )}

      {/* ── the strip ── */}
      <g transform={`translate(${sx} ${sy}) scale(${sk}) translate(${-640} ${-CY})`}>
        {/* the track the row sits on */}
        <line
          x1={CARD.x + CARD.w / 2}
          x2={CARD.x + CARD.w / 2 + (ANS.x - ANS.w / 2 - CARD.x - CARD.w / 2) * s.get(scene.track)}
          y1={CY}
          y2={CY}
          stroke="#9d6fe0"
          strokeOpacity={0.3 * ends}
          strokeWidth={2}
        />
        <QuestionCard
          id={ID}
          x={CARD.x - 40 * (1 - s.get(scene.cardFrame))}
          y={CY}
          w={CARD.w}
          h={CARD.h}
          lines={['What is the age', 'at which Mozart', 'died plus 93?']}
          size={25}
          op={s.get(scene.cardFrame) * ends}
          textOp={s.get(scene.cardIn)}
        />
        <AnswerSlot id={ID} x={ANS.x} y={CY} w={ANS.w} h={ANS.h} op={s.get(scene.ansIn) * ends} />

        {/* the empty row: hollow rings, filled when the dots arrive */}
        {DOT_X.map((x, i) => {
          const u = stag(s.get(scene.rings), i, N, 3);
          const filled = stag(dotsIn, i, N, 3);
          const op = u * (1 - filled);
          return op > 0.003 ? (
            <circle key={i} cx={x} cy={CY} r={R - 2} fill="#0b0f18" stroke="#8d96aa" strokeOpacity={0.7} strokeWidth={2.5} opacity={op} />
          ) : null;
        })}
        {/* a soft floor under the row */}
        <ellipse cx={670} cy={rowY + R * rowK * 1.25} rx={380 * rowK} ry={16 * rowK} fill={`url(#${ID}-glow)`} opacity={lit * 0.8 * clamp01(dotsIn * 2)} />
        {/* dots */}
        {DOT_X.map((_, i) => {
          const u = stag(dotsIn, i, N, 3);
          if (u <= 0) return null;
          const e = 1 - (1 - u) * (1 - u) * (1 - u);
          const [x, y0] = dotPos(i);
          const bob = Math.sin(t * 1.4 + i * 0.7) * 2.5;
          const y = y0 - (1 - e) * 110 + bob;
          const w = Math.max(wave(r1, i), wave(r2, i), flash[i]);
          const breathe = 0.28 + 0.1 * Math.sin(t * 2 + i * 0.9);
          return (
            <Dot
              key={i}
              id={ID}
              x={x}
              y={y}
              r={R * rowK * (1 + 0.08 * open) * (1 + 0.12 * w)}
              lit={lit}
              open={open}
              glow={lit * breathe + w * 0.9}
              op={e}
              seed={i}
            />
          );
        })}
        <Label x={670} y={CY + 64} size={26} color={SOFT} op={s.get(scene.tenLbl)}>
          ten dots
        </Label>

        {/* identical bracket */}
        {s.get(scene.bracket) > 0 && (
          <g opacity={s.get(scene.bracket)}>
            <path
              d={`M ${DX0 - 30} ${CY - 50} L ${DX0 - 30} ${CY - 64} L ${DX1 + 30} ${CY - 64} L ${DX1 + 30} ${CY - 50}`}
              fill="none"
              stroke={VIOLET_INK}
              strokeWidth={2.5}
              pathLength={1}
              strokeDasharray={`${s.get(scene.bracket)} 1`}
            />
            <Label x={670} y={CY - 96} size={32} weight={700} color={VIOLET_INK}>
              identical
            </Label>
          </g>
        )}
        <Label x={670} y={CY + 72} size={27} op={s.get(scene.hsLbl)}>
          hidden state = the model’s numbers here
        </Label>

        {/* the readable sum, then its glyphs drift into the dots */}
        {sumIn > 0 && smear < 1 && (
          <g>
            <Label x={640} y={SUM_Y - 70} size={28} op={sumIn * (1 - clamp01(smear * 2))}>
              <tspan>reasoning you can read</tspan>
              <tspan fill={TEAL_HI} fillOpacity={s.get(scene.overs)}>
                {' '}= oversight
              </tspan>
            </Label>
            <Eye x={SUM_X0 - 52} y={SUM_Y} s={0.9} op={sumIn * (1 - clamp01(smear * 2))} color={TEAL_HI} />
            <ExampleTag x={640} y={SUM_Y + 58} op={sumIn * (1 - clamp01(smear * 1.5))} />
            {GLYPHS.map((g, k) => {
              const u = stag(smear, k, GLYPHS.length, 3);
              const e = u * u * (3 - 2 * u);
              const [dx, dy] = dotPos(GLYPH_DOT[k]);
              const x = lerp(g.x, dx, e);
              const y = lerp(SUM_Y, dy, e) - Math.sin(Math.PI * e) * 30;
              const fs = lerp(SUM_FS, 16, e);
              const op = sumIn * (1 - clamp01((e - 0.7) / 0.3));
              if (op <= 0.003) return null;
              return (
                <text
                  key={k}
                  x={x}
                  y={y}
                  fontSize={fs}
                  fill="#f4f8ff"
                  opacity={op}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontFamily={MONO}
                  fontWeight={700}
                >
                  {g.c}
                </text>
              );
            })}
          </g>
        )}
        <Label x={640} y={CY - 92} size={27} color={SOFT} op={s.get(scene.invis)}>
          invisible unless decoded
        </Label>

        {/* the sharp question */}
        <BigQ x={lerp(640, 900, away)} y={SUM_Y + 4} size={150 * (0.6 + 0.4 * qIn) * (1 + 0.25 * qGrow)} op={qIn} />
        {s.get(scene.eyeIn) > 0 && (
          <g>
            <Eye x={410} y={SUM_Y} s={1.1} op={s.get(scene.eyeIn)} cross={s.get(scene.eyeX)} />
            <Label x={410} y={SUM_Y + 52} size={24} color={SOFT} op={s.get(scene.eyeIn)}>
              behavioral oversight
            </Label>
          </g>
        )}
        <Label x={670} y={CY + 72} size={27} color={VIOLET_INK} op={s.get(scene.trace)}>
          the internal trace
        </Label>
        <g opacity={s.get(scene.dec)}>
          <Label x={760} y={CY + 72} size={27} op={s.get(scene.dec)}>
            hidden states in, a guess out
          </Label>
          <Label x={760} y={CY + 110} size={23} color={SOFT} op={s.get(scene.dec)}>
            no labels, no training
          </Label>
          <Label x={DOT_X[LENS_DOT]} y={CY - 98} size={32} weight={700} color={TEAL_HI} op={s.get(scene.dec)}>
            decoder
          </Label>
        </g>
      </g>

      {/* ── the tiny machine (line 6) ── */}
      {toyIn > 0 && (
        <g>
          <Label x={toyX(2.5)} y={TOY.y0 - 36} size={30} weight={700} op={clamp01(toyIn * 2)}>
            tiny transformer
          </Label>
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4, 5].map((i) => {
              const u = stag(toyIn, r * 6 + i, 18, 4);
              if (u <= 0) return null;
              const x = toyX(i);
              const y = toyY(r);
              const isDot = i >= 2 && i <= 4;
              return (
                <g key={`${r}-${i}`} opacity={u}>
                  <rect
                    x={x - TOY.box / 2}
                    y={y - TOY.box / 2}
                    width={TOY.box}
                    height={TOY.box}
                    rx={9}
                    fill={isDot ? '#2a1846' : i === 5 ? '#16304f' : '#1c2333'}
                    stroke={isDot ? '#9d6fe0' : i === 5 ? '#5b97de' : '#7b8496'}
                    strokeWidth={2}
                  />
                </g>
              );
            }),
          )}
          {/* the known numbers inside it */}
          {(
            [
              [0, 0, '7', AMBER_HI],
              [1, 0, '6', AMBER_HI],
              [2, 1, '7', AMBER_HI],
              [3, 1, '6', AMBER_HI],
              [5, 2, '13', GREEN_HI],
            ] as [number, number, string, string][]
          ).map(([i, r, v, c], k) => (
            <Label key={k} x={toyX(i)} y={toyY(r) + 1} size={24} weight={800} color={c} op={stag(toyNums, k, 5, 2)}>
              {v}
            </Label>
          ))}
          <Check x={toyX(5) + 62} y={toyY(2)} s={1.3} p={s.get(scene.check)} />
          <Label x={toyX(5) + 90} y={toyY(2)} size={26} anchor="start" color={GREEN_HI} op={s.get(scene.check)}>
            answer known
          </Label>
        </g>
      )}

      <Lens id={ID} x={lx} y={ly} r={lr} draw={s.get(scene.lensDraw)} handle={seg === 1 ? 1 - lu : seg === 2 ? lu : 1} />
    </g>
  );
}

export const vizScene = () => scene;
