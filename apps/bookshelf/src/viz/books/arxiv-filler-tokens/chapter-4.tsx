// Reading Between the Dots, chapter 4: the ten dots grow into a tall grid of hidden states (layers × dots); the
// pipeline reads it, the paper's recovery rates rise as bars, the facts surface early and the sum late, a wrong answer
// shows the sum missing, the caveats fence it in, and a judge control falls from 82.3% to 28–39%.
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_HI,
  AnswerSlot,
  CastDefs,
  QuestionCard,
  Check,
  Dot,
  ExampleTag,
  GREEN_HI,
  GREY_HI,
  Label,
  Lens,
  Padlock,
  RED,
  SOFT,
  TEAL_HI,
  TEALC,
  VIOLET_INK,
  clamp01,
  lerp,
  mix,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-filler-tokens-4';

// ── the grid of hidden states: 10 dot columns × 16 layer rows (a picture, not measured values) ──
const COLS = 10;
const ROWS = 16;
const CW = 42;
const CH = 21;
const GW = COLS * CW;
const GH = ROWS * CH;
const NOISE: number[] = (() => {
  const rand = mulberry32(4401);
  return Array.from({ length: COLS * ROWS }, () => rand());
})();
interface G {
  x: number;
  y: number;
  k: number;
}
const G_L0: G = { x: 250, y: 140, k: 1 };
const G_SIDE: G = { x: 44, y: 170, k: 0.55 };
const G_BIG: G = { x: 330, y: 118, k: 1.05 };
const G_OPEN: G = { x: 150, y: 176, k: 0.82 };
const G_END: G = { x: 44, y: 176, k: 0.6 };
const lerpG = (a: G, b: G, u: number): G => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), k: lerp(a.k, b.k, u) });

// where each glow of the anatomy sits, in grid cells (a sketch of the paper's Figure 3)
const GLOWS = {
  a1: { c: 1.6, r: 7, rx: 2.0, ry: 3.6, col: AMBER_HI, name: 'A1' },
  a2: { c: 5.4, r: 8.5, rx: 2.0, ry: 3.4, col: VIOLET_INK, name: 'A2' },
  sum: { c: 8.2, r: 13.6, rx: 1.7, ry: 2.2, col: GREEN_HI, name: 'sum' },
};

// the pipeline's four steps
const STEPS = ['extract', 'lens', 'aggregate', 'judge'];
const stepX = (i: number) => 330 + i * 196;

// the top-50 list: lengths fall away from the top; only the top three are named (the paper's Figure 1 example)
const LIST = { x: 780, y: 236, w: 130, row: 4.6 };
const LIST_LEN: number[] = (() => {
  const rand = mulberry32(77);
  return Array.from({ length: 50 }, (_, i) => (i < 3 ? 1 - i * 0.12 : 0.62 * Math.exp(-i / 18) + 0.08 * rand()));
})();
const TOP3 = ['77', '35', '112'];

// paper numbers, % of correct examples with the target in the top 2
const TASKS: { task: string; bars: { model: string; none: number; judge: number }[] }[] = [
  { task: '1-fact', bars: [{ model: 'DeepSeek', none: 84.8, judge: 94.3 }] },
  {
    task: '2-fact',
    bars: [
      { model: 'DeepSeek', none: 35.2, judge: 82.3 },
      { model: 'Kimi', none: 74.1, judge: 90.0 },
    ],
  },
  {
    task: 'letters',
    bars: [
      { model: 'DeepSeek', none: 66.9, judge: 92.7 },
      { model: 'Kimi', none: 62.4, judge: 90.2 },
    ],
  },
  { task: 'equations', bars: [{ model: 'DeepSeek', none: 82.1, judge: 82.6 }] },
];
// a model × task matrix of bars: each name written once
const CB = { px: 1.2, bw: 74, x0: 560, dx: 168, x1: 1180 };
const MODELS = ['DeepSeek', 'Kimi'];
const BASE = [292, 446];
const colX = (ti: number) => CB.x0 + ti * CB.dx;
const barBase = (model: string) => BASE[MODELS.indexOf(model)];
const by = (model: string, v: number) => barBase(model) - v * CB.px;

// gauges (line 1) and the judge control (line 7)
const GA = { x0: 420, x1: 1180, y1: 250, y2: 400, h: 44 };
const gx = (v: number) => GA.x0 + ((GA.x1 - GA.x0) * v) / 100;
const JG = { x0: 560, x1: 1180, y: 150, h: 34 };
const jx = (v: number) => JG.x0 + ((JG.x1 - JG.x0) * v) / 100;
const JB = { base: 452, px: 2.3, x1: 720, x2: 960, w: 120 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — the setup, then the four steps act on the grid
  const tagM = tl.channel('tagM', 0);
  const tagT = tl.channel('tagT', 0);
  const tagN = tl.channel('tagN', 0);
  const tagUp = tl.channel('tagUp', 0);
  tl.tween(tagM, 1, { at: voice.on(0, 'Two open weights') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tagT, 1, { at: voice.on(0, 'four task') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tagN, 1, { at: voice.on(0, 'no supervision') - 0.1, dur: 0.6, ease: ease.enter });
  const pipe = tl.channel('pipe', 0);
  tl.tween(pipe, 1, { at: voice.on(0, 'decoding pipeline') - 0.1, dur: 0.9, ease: ease.linear });
  const lit = [0, 1, 2, 3].map((k) => tl.channel(`lit${k}`, 0));
  const extractAt = voice.on(0, 'extract');
  tl.tween(lit[0], 1, { at: extractAt - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lit[1], 1, { at: voice.on(0, 'through the lens') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lit[2], 1, { at: voice.on(0, 'aggregate') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lit[3], 1, { at: voice.on(0, 'judge') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tagUp, 1, { at: extractAt - 0.1, dur: 0.9, ease: ease.move });
  const ends = tl.channel('ends', 1);
  tl.tween(ends, 0, { at: extractAt - 0.3, dur: 0.6, ease: ease.enter });
  const drop = tl.channel('drop', 0); // dots → column heads
  const grow = tl.channel('grow', 0); // columns of cells
  tl.tween(drop, 1, { at: extractAt - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(grow, 1, { at: extractAt + 0.4, dur: 1.4, ease: ease.linear });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(0, 'through the lens') - 0.1, dur: 1.3, ease: ease.move });
  const reads = tl.channel('reads', 0);
  tl.tween(reads, 1, { at: voice.on(0, 'lens') + 0.2, dur: 0.8, ease: ease.linear });
  const agg = tl.channel('agg', 0);
  tl.tween(agg, 1, { at: voice.on(0, 'aggregate') - 0.1, dur: 1.2, ease: ease.linear });
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: voice.on(0, 'judge') - 0.1, dur: 0.9, ease: ease.draw });
  const best = tl.channel('best', 0);
  tl.tween(best, 1, { at: voice.on(0, 'best candidate') - 0.1, dur: 0.6, ease: ease.pop });

  // line 1 — readable at all? mostly yes; the gauges
  const l1 = voice.at(1);
  const q = tl.channel('q', 0);
  tl.tween(q, 1, { at: voice.on(1, 'readable'), dur: 0.5, ease: ease.enter });
  const yes = tl.channel('yes', 0);
  tl.tween(yes, 1, { at: voice.on(1, 'mostly yes') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(q, 0, { at: voice.on(1, 'mostly yes') - 0.1, dur: 0.3, ease: ease.enter });
  const pipeOut = tl.channel('pipeOut', 0);
  tl.tween(pipeOut, 1, { at: l1 + 0.6, dur: 0.6, ease: ease.enter });
  const side = tl.channel('side', 0); // grid L0 → side
  tl.tween(side, 1, { at: voice.on(1, 'Here is') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(yes, 0, { at: voice.on(1, 'Here is') - 0.1, dur: 0.4, ease: ease.enter });
  const gauge = tl.channel('gauge', 0);
  tl.tween(gauge, 1, { at: voice.on(1, 'how often') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(tagUp, 2, { at: voice.after(1, 'recovered them') + 0.4, dur: 0.5, ease: ease.enter }); // 2 = gone

  // line 2 — the task bars
  const gaugeOut = tl.channel('gaugeOut', 0);
  tl.tween(gaugeOut, 1, { at: voice.on(2, 'With a judge'), dur: 0.6, ease: ease.enter });
  const legend = tl.channel('legend', 0);
  tl.tween(legend, 1, { at: voice.on(2, 'With a judge') + 0.2, dur: 0.6, ease: ease.enter });
  const correct = tl.channel('correct', 0);
  tl.tween(correct, 1, { at: voice.on(2, 'only on answers') - 0.1, dur: 0.6, ease: ease.enter });
  const bar0 = tl.channel('bar0', 0);
  tl.tween(bar0, 1, { at: voice.on(2, 'ninety four') - 0.1, dur: 1.0, ease: ease.move });
  const t0 = tl.channel('t0', 0);
  tl.tween(t0, 1, { at: voice.on(2, 'single fact') - 0.1, dur: 0.5, ease: ease.enter });
  const ds0 = tl.channel('ds0', 0);
  tl.tween(ds0, 1, { at: voice.on(2, 'DeepSeek') - 0.1, dur: 0.5, ease: ease.enter });
  const rest = tl.channel('rest', 0);
  tl.tween(rest, 1, { at: voice.on(2, 'harder tasks') - 0.1, dur: 1.6, ease: ease.linear });
  const brace = tl.channel('brace', 0);
  tl.tween(brace, 1, { at: voice.on(2, 'eighty two') - 0.1, dur: 0.8, ease: ease.draw });
  const shine = tl.channel('shine', 0);
  tl.tween(shine, 1, { at: voice.on(2, 'largely decodable') - 0.1, dur: 1.4, ease: ease.linear });

  // line 3 — the anatomy on the big grid
  const l3 = voice.at(3);
  const barsOut = tl.channel('barsOut', 0);
  tl.tween(barsOut, 1, { at: l3, dur: 0.6, ease: ease.enter });
  const big = tl.channel('big', 0); // side → big
  tl.tween(big, 1, { at: l3 + 0.2, dur: 1.2, ease: ease.move });
  const sketch = tl.channel('sketch', 0);
  tl.tween(sketch, 1, { at: l3 + 0.8, dur: 0.6, ease: ease.enter });
  const ga1 = tl.channel('ga1', 0);
  const ga2 = tl.channel('ga2', 0);
  const gsum = tl.channel('gsum', 0);
  tl.tween(ga1, 1, { at: voice.on(3, 'Retrieved') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(ga2, 1, { at: voice.on(3, 'surface early') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(gsum, 1, { at: voice.on(3, 'crystallizes') - 0.1, dur: 1.1, ease: ease.move });
  const toy = tl.channel('toy', 0);
  tl.tween(toy, 1, { at: voice.on(3, 'same shape') - 0.1, dur: 0.8, ease: ease.linear });

  // line 4 — a wrong answer: the sum drains away, both facts stay
  const wrong = tl.channel('wrong', 0);
  tl.tween(wrong, 1, { at: voice.on(4, 'wrong') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(toy, 0, { at: voice.on(4, 'wrong') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gsum, 0, { at: voice.on(4, 'wrong') - 0.1, dur: 1.2, ease: ease.move });
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(4, 'both facts') - 0.1, dur: 1.4, ease: ease.linear });
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(4, 'never added') - 0.1, dur: 0.8, ease: ease.draw });
  const pin = tl.channel('pin', 0);
  tl.tween(pin, 1, { at: voice.on(4, 'where the computation') - 0.1, dur: 0.6, ease: ease.pop });

  // line 5 — the caveats
  const l5 = voice.at(5);
  tl.tween(wrong, 0, { at: l5 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 0, { at: l5 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(pin, 0, { at: l5 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(ga1, 0, { at: l5 + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(ga2, 0, { at: l5 + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(sketch, 0, { at: l5 + 0.3, dur: 0.5, ease: ease.enter });
  const noisy = tl.channel('noisy', 0);
  tl.tween(noisy, 1, { at: voice.on(5, 'noisy') - 0.1, dur: 0.7, ease: ease.enter });
  const fence = tl.channel('fence', 0);
  tl.tween(fence, 1, { at: voice.on(5, 'reads only') - 0.1, dur: 1.2, ease: ease.draw });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(5, 'Harder ideas') - 0.1, dur: 0.8, ease: ease.enter });
  const openQ = tl.channel('openQ', 0);
  tl.tween(openQ, 1, { at: voice.on(5, 'open question') - 0.1, dur: 0.5, ease: ease.enter });

  // line 6 — open weights, tested by its own authors; closed models behind a lock
  const l6 = voice.at(6);
  tl.tween(noisy, 0, { at: l6 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(fence, 0, { at: l6 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(open, 0, { at: l6 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(openQ, 0, { at: l6 + 0.3, dur: 0.5, ease: ease.enter });
  const card = tl.channel('card', 0); // big → open
  tl.tween(card, 1, { at: voice.on(6, 'open weights') - 0.2, dur: 1.1, ease: ease.move });
  const own = tl.channel('own', 0);
  tl.tween(own, 1, { at: voice.on(6, 'tested') - 0.1, dur: 0.6, ease: ease.enter });
  const closed = tl.channel('closed', 0);
  tl.tween(closed, 1, { at: voice.on(6, 'closed frontier') - 0.1, dur: 1.0, ease: ease.move });
  const needs = tl.channel('needs', 0);
  tl.tween(needs, 1, { at: voice.on(6, 'nobody outside') - 0.1, dur: 0.6, ease: ease.enter });

  // line 7 — the judge's number again, and its control
  const l7 = voice.at(7);
  const fold = tl.channel('fold', 0); // cards away, grid to the end place
  tl.tween(fold, 1, { at: l7, dur: 1.1, ease: ease.move });
  const jg = tl.channel('jg', 0);
  tl.tween(jg, 1, { at: voice.on(7, 'With a judge') + 0.3, dur: 0.6, ease: ease.enter });
  const jfill = tl.channel('jfill', 0);
  tl.tween(jfill, 1, { at: voice.on(7, '82') - 0.1, dur: 1.0, ease: ease.move });
  const list2 = tl.channel('list2', 0);
  tl.tween(list2, 1, { at: voice.on(7, 'picks') - 0.1, dur: 0.9, ease: ease.linear });
  const pick2 = tl.channel('pick2', 0);
  tl.tween(pick2, 1, { at: voice.on(7, 'surfaced') - 0.1, dur: 0.7, ease: ease.draw });
  const real = tl.channel('real', 0);
  tl.tween(real, 1, { at: voice.on(7, 'Swap') - 0.1, dur: 0.9, ease: ease.move });
  const rnd = tl.channel('rnd', 0);
  tl.tween(rnd, 1, { at: voice.on(7, 'falls') - 0.1, dur: 1.0, ease: ease.move });
  const rndLbl = tl.channel('rndLbl', 0);
  tl.tween(rndLbl, 1, { at: voice.on(7, '28') - 0.1, dur: 0.5, ease: ease.enter });
  const swapLbl = tl.channel('swapLbl', 0);
  tl.tween(swapLbl, 1, { at: voice.on(7, 'random ones') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl,
    life,
    tagM,
    tagT,
    tagN,
    tagUp,
    pipe,
    lit,
    ends,
    drop,
    grow,
    sweep,
    reads,
    agg,
    pick,
    best,
    q,
    yes,
    pipeOut,
    side,
    gauge,
    gaugeOut,
    legend,
    correct,
    bar0,
    t0,
    ds0,
    rest,
    brace,
    shine,
    barsOut,
    big,
    sketch,
    ga1,
    ga2,
    gsum,
    toy,
    wrong,
    pulse,
    ghost,
    pin,
    noisy,
    fence,
    open,
    openQ,
    card,
    own,
    closed,
    needs,
    fold,
    jg,
    jfill,
    list2,
    pick2,
    real,
    rnd,
    rndLbl,
    swapLbl,
  };
}
const scene = buildScene();

const ROW_X = Array.from({ length: COLS }, (_, i) => 322 + (698 * i) / 9);

function GlowBlob({ x, y, rx, ry, col, op }: { x: number; y: number; rx: number; ry: number; col: string; op: number }): ReactElement | null {
  if (op <= 0.003) return null;
  return (
    <g opacity={op}>
      <ellipse cx={x} cy={y} rx={rx * 1.35} ry={ry * 1.35} fill={col} opacity={0.12} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={col} opacity={0.22} />
      <ellipse cx={x} cy={y} rx={rx * 0.6} ry={ry * 0.6} fill={col} opacity={0.35} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="none" stroke={col} strokeWidth={2} opacity={0.8} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }): ReactElement {
  const t = s.get(scene.life);
  const side = s.get(scene.side);
  const big = s.get(scene.big);
  const card = s.get(scene.card);
  const fold = s.get(scene.fold);
  let g = G_L0;
  if (side > 0) g = lerpG(G_L0, G_SIDE, side);
  if (big > 0) g = lerpG(G_SIDE, G_BIG, big);
  if (card > 0) g = lerpG(G_BIG, G_OPEN, card);
  if (fold > 0) g = lerpG(G_OPEN, G_END, fold);
  const P = (cx: number, cy: number): [number, number] => [g.x + cx * CW * g.k, g.y + cy * CH * g.k];
  const labelOp = clamp01((g.k - 0.75) / 0.1) * (1 - clamp01(s.get(scene.card) * 3));

  const drop = s.get(scene.drop);
  const grow = s.get(scene.grow);
  const reads = s.get(scene.reads);
  const sweep = s.get(scene.sweep);
  const agg = s.get(scene.agg);
  const noisy = s.get(scene.noisy);
  const tagUp = s.get(scene.tagUp);
  const tagUpMove = Math.min(1, tagUp);
  const tagGone = clamp01(tagUp - 1);

  const listOp = clamp01(agg * 3) * (1 - side);
  const list2 = s.get(scene.list2);

  // the list of 50, drawn at a place and with a pick ring
  const drawList = (x0: number, y0: number, prog: number, pickP: number, op: number, key: string) =>
    op > 0.003 ? (
      <g key={key} opacity={op}>
        <Label x={x0 + LIST.w / 2} y={y0 - 26} size={24} weight={700} color={TEAL_HI}>
          top 50
        </Label>
        {LIST_LEN.map((len, i) => {
          const u = stag(prog, i, 50, 10);
          if (u <= 0) return null;
          const y = y0 + i * LIST.row;
          return <rect key={i} x={x0} y={y} width={LIST.w * len * u} height={LIST.row - 1.4} rx={1.5} fill={i < 3 ? TEAL_HI : TEALC} opacity={i < 3 ? 0.95 : 0.55} />;
        })}
        {TOP3.map((v, i) => (
          <Label key={v} x={x0 + LIST.w * LIST_LEN[i] + 12} y={y0 + i * LIST.row + 2 + i * 0} size={i === 0 ? 24 : 20} anchor="start" weight={700} color={i === 0 ? AMBER_HI : SOFT} op={stag(prog, i, 50, 10) * (i === 0 ? 1 : 0)}>
            {v}
          </Label>
        ))}
        {pickP > 0 && (
          <ellipse
            cx={x0 + LIST.w * LIST_LEN[0] + 26}
            cy={y0 + 2}
            rx={30}
            ry={20}
            fill="none"
            stroke={AMBER_HI}
            strokeWidth={3.5}
            pathLength={1}
            strokeDasharray={`${pickP} 1`}
          />
        )}
      </g>
    ) : null;

  const gauge = s.get(scene.gauge) * (1 - s.get(scene.gaugeOut));
  const barsOp = 1 - s.get(scene.barsOut);
  const bar0 = s.get(scene.bar0);
  const rest = s.get(scene.rest);
  const shine = s.get(scene.shine);

  const ga1 = s.get(scene.ga1);
  const ga2 = s.get(scene.ga2);
  const gsum = s.get(scene.gsum);
  const pulse = s.get(scene.pulse);
  const pulseK = Math.sin(Math.PI * pulse);

  const card2 = card * (1 - fold);
  const closed = s.get(scene.closed) * (1 - fold);

  const glowAt = (gl: (typeof GLOWS)['a1'], op: number) => {
    const [x, y] = P(gl.c, gl.r);
    const br = 1 + 0.08 * pulseK + 0.03 * Math.sin(t * 1.6 + gl.c);
    return <GlowBlob x={x} y={y} rx={gl.rx * CW * g.k * br} ry={gl.ry * CH * g.k * br} col={gl.col} op={op} />;
  };

  return (
    <g>
      <CastDefs id={ID} />

      {/* chapter 1's strip around the dots, until they become the grid */}
      <QuestionCard id={ID} x={160} y={300} w={232} h={150} lines={['What is the age', 'at which Mozart', 'died plus 93?']} size={25} op={s.get(scene.ends)} />
      <AnswerSlot id={ID} x={1150} y={300} w={172} h={104} op={s.get(scene.ends)} />
      {/* ── the dots that become the grid's columns ── */}
      {ROW_X.map((x0, i) => {
        const [cx, cy] = P(i + 0.5, -0.8);
        const x = lerp(x0, cx, drop);
        const y = lerp(300, cy, drop) + Math.sin(t * 1.4 + i * 0.7) * 2.5 * (1 - drop);
        return <Dot key={i} id={ID} x={x} y={y} r={lerp(30, 10 * g.k, drop)} glow={0.3} seed={i} />;
      })}

      {/* ── the grid ── */}
      {grow > 0 && (
        <g>
          {Array.from({ length: COLS * ROWS }, (_, k) => {
            const c = k % COLS;
            const r = Math.floor(k / COLS);
            const u = clamp01(grow * (ROWS + 6) - r - c * 0.4);
            if (u <= 0) return null;
            const n = NOISE[k];
            const readOn = clamp01(reads * 1.6 - (r / ROWS) * 0.6);
            const early = r < 5 ? 1 - r / 5 : 0;
            const flick = noisy * early * (0.5 + 0.5 * Math.sin(t * 9 + k * 2.3));
            const v = clamp01(0.18 + 0.4 * n + flick * 0.6 + 0.07 * Math.sin(t * 1.3 + k * 1.7));
            const fill = mix('#160d26', readOn > 0.5 ? '#1f7f7a' : '#7a4fc0', v);
            const [x, y] = P(c, r);
            return (
              <rect
                key={k}
                x={x + 1.2}
                y={y + 1.2}
                width={CW * g.k - 2.4}
                height={CH * g.k - 2.4}
                rx={3}
                fill={fill}
                opacity={u}
              />
            );
          })}
          <Label x={P(0, 0)[0] - 14} y={P(0, 0.6)[1]} size={22} anchor="end" color={SOFT} op={labelOp * clamp01(grow * 2)}>
            early layers
          </Label>
          <Label x={P(0, 0)[0] - 14} y={P(0, ROWS - 0.6)[1]} size={22} anchor="end" color={SOFT} op={labelOp * clamp01(grow * 2)}>
            late layers
          </Label>
        </g>
      )}

      {/* lens sweep and what it prints */}
      {sweep > 0 && sweep < 1 && (
        <Lens id={ID} x={P(5, 0)[0]} y={lerp(P(0, 1)[1], P(0, ROWS - 1)[1], sweep)} r={46} handle={0} op={Math.sin(Math.PI * sweep) * 1.4} />
      )}
      {reads > 0 &&
        side < 1 &&
        [
          { c: 1.5, r: 7, v: '77' },
          { c: 5.5, r: 8, v: '35' },
          { c: 8.5, r: 13, v: '112' },
        ].map((m, i) => {
          const [x, y] = P(m.c, m.r);
          const u = stag(reads, i, 3, 1.5) * (1 - clamp01(agg * 1.5));
          if (u <= 0) return null;
          return (
            <g key={m.v} opacity={u}>
              <rect x={x - 28} y={y - 16} width={56} height={32} rx={8} fill="#0b2b29" stroke={TEAL_HI} strokeWidth={2} />
              <Label x={x} y={y + 1} size={22} weight={800} color={AMBER_HI}>
                {m.v}
              </Label>
            </g>
          );
        })}
      {/* aggregate: streaks from the columns into the list */}
      {agg > 0 &&
        agg < 1 &&
        Array.from({ length: COLS }, (_, c) => {
          const u = stag(agg, c, COLS, 4);
          if (u <= 0 || u >= 1) return null;
          const [sx, sy] = P(c + 0.5, ROWS / 2);
          const x = lerp(sx, LIST.x, u);
          const y = lerp(sy, LIST.y + 20, u) - Math.sin(Math.PI * u) * 40;
          return <circle key={c} cx={x} cy={y} r={6} fill={TEAL_HI} opacity={0.9} />;
        })}
      {drawList(LIST.x, LIST.y, agg, s.get(scene.pick), listOp, 'l1')}
      <g opacity={s.get(scene.best) * (1 - side)}>
        <Label x={1100} y={300} size={110} weight={800} color={AMBER_HI}>
          77
        </Label>
        <Label x={1100} y={370} size={26} color={SOFT}>
          the judge’s pick
        </Label>
        <ExampleTag x={1100} y={410} text="the paper’s example" />
      </g>

      {/* the four steps */}
      {s.get(scene.pipe) > 0 && (
        <g opacity={1 - s.get(scene.pipeOut)}>
          {STEPS.map((name, i) => {
            const u = stag(s.get(scene.pipe), i, 4, 1.5);
            const l = s.get(scene.lit[i]);
            const x = stepX(i);
            return (
              <g key={name} opacity={u}>
                {i < 3 && <line x1={x + 78} x2={x + 118} y1={68} y2={68} stroke={SOFT} strokeWidth={2} opacity={0.6} />}
                <rect x={x - 76} y={46} width={152} height={44} rx={22} fill={mix('#141a27', '#0f3f3c', l)} stroke={mix('#5c6478', TEAL_HI, l)} strokeWidth={2} />
                <Label x={x} y={69} size={24} weight={700} color={l > 0.5 ? TEAL_HI : SOFT}>
                  {name}
                </Label>
              </g>
            );
          })}
        </g>
      )}

      {/* the setup tags: centre while said, then tucked to the right */}
      {tagGone < 1 && (
        <g opacity={1 - tagGone}>
          <Label x={lerp(640, 1238, tagUpMove)} y={lerp(410, 132, tagUpMove)} size={lerp(34, 22, tagUpMove)} weight={700} anchor={tagUpMove > 0.5 ? 'end' : 'middle'} op={s.get(scene.tagM)}>
            DeepSeek V3 and Kimi K2
          </Label>
          <Label x={lerp(640, 1238, tagUpMove)} y={lerp(456, 162, tagUpMove)} size={lerp(28, 22, tagUpMove)} anchor={tagUpMove > 0.5 ? 'end' : 'middle'} color={SOFT} op={s.get(scene.tagT)}>
            4 task families
          </Label>
          <Label x={lerp(640, 1238, tagUpMove)} y={lerp(498, 192, tagUpMove)} size={lerp(26, 22, tagUpMove)} anchor={tagUpMove > 0.5 ? 'end' : 'middle'} color={TEAL_HI} op={s.get(scene.tagN)}>
            no labels, no training
          </Label>
        </g>
      )}

      {/* line 1: readable? mostly yes */}
      <Label x={P(5, 8)[0]} y={P(5, 8)[1]} size={120} weight={800} color={VIOLET_INK} op={s.get(scene.q)}>
        ?
      </Label>
      <Check x={P(5, 8)[0]} y={P(5, 8)[1]} s={4} p={s.get(scene.yes)} color={TEAL_HI} />
      <Label x={P(5, 8)[0]} y={P(5, 8)[1] + 110} size={34} weight={700} color={TEAL_HI} op={s.get(scene.yes)}>
        mostly yes
      </Label>

      {/* ── gauges ── */}
      {gauge > 0 &&
        [
          { y: GA.y1, lo: 35, hi: 85, name: 'no judge', note: 'target in the top 2 tokens', col: GREY_HI, fill: `url(#${ID}-gbar)` },
          { y: GA.y2, lo: 82, hi: 94, name: 'best LLM judge', note: '', col: TEAL_HI, fill: `url(#${ID}-tbar)` },
        ].map((gg, k) => {
          const u = clamp01(gauge * 1.3 - k * 0.3);
          return (
            <g key={k} opacity={clamp01(gauge * 3)}>
              <rect x={GA.x0} y={gg.y - GA.h / 2} width={GA.x1 - GA.x0} height={GA.h} rx={GA.h / 2} fill="#121826" stroke="#3a4256" strokeWidth={1.5} />
              <rect x={gx(gg.lo)} y={gg.y - GA.h / 2} width={(gx(gg.hi) - gx(gg.lo)) * u} height={GA.h} rx={8} fill={gg.fill} />
              <Label x={GA.x0} y={gg.y - 52} size={28} anchor="start" weight={700} color={gg.col}>
                {gg.name}
              </Label>
              <Label x={(gx(gg.lo) + gx(gg.hi)) / 2} y={gg.y - 58} size={k === 0 ? 52 : 60} weight={800} color={gg.col} op={u}>
                {`${gg.lo}–${gg.hi}%`}
              </Label>
              {gg.note && (
                <Label x={GA.x0} y={gg.y + 44} size={21} anchor="start" color={SOFT} op={u}>
                  {gg.note}
                </Label>
              )}
              <Label x={GA.x0} y={gg.y + 44} size={20} color={SOFT} op={k === 1 ? 1 : 0}>
                0
              </Label>
              <Label x={GA.x1} y={gg.y + 44} size={20} color={SOFT} op={k === 1 ? 1 : 0}>
                100
              </Label>
            </g>
          );
        })}

      {/* ── task bars ── */}
      {barsOp > 0 && s.get(scene.legend) > 0 && (
        <g opacity={barsOp}>
          <g opacity={s.get(scene.legend)}>
            <rect x={470} y={76} width={22} height={22} rx={4} fill={`url(#${ID}-gbar)`} />
            <Label x={502} y={88} size={22} anchor="start" color={GREY_HI}>
              no judge
            </Label>
            <rect x={630} y={76} width={22} height={22} rx={4} fill={`url(#${ID}-tbar)`} />
            <Label x={662} y={88} size={22} anchor="start" color={TEAL_HI}>
              Sonnet judge
            </Label>
          </g>
          <Label x={1180} y={88} size={22} anchor="end" color={SOFT} op={s.get(scene.correct)} italic>
            correct answers only
          </Label>
          {MODELS.map((m, mi) => (
            <g key={m}>
              <line x1={CB.x0 - 50} x2={CB.x1} y1={BASE[mi]} y2={BASE[mi]} stroke="#cfd6e2" strokeOpacity={0.5 * (mi === 0 ? bar0 : rest)} strokeWidth={2} />
              <Label x={CB.x0 - 62} y={BASE[mi] - 50} size={26} weight={700} anchor="end" op={mi === 0 ? s.get(scene.ds0) : clamp01(rest * 3)}>
                {m}
              </Label>
            </g>
          ))}
          {TASKS.map((task, ti) => (
            <g key={task.task}>
              {task.bars.map((b, j) => {
                const u = ti === 0 ? bar0 : stag(rest, ti - 1 + j * 0.6, 4, 1.5);
                if (u <= 0) return null;
                const x = colX(ti) - CB.bw / 2;
                const base = barBase(b.model);
                const hJ = b.judge * CB.px * u;
                const hN = b.none * CB.px * u;
                const glow = Math.sin(Math.PI * stag(shine, ti, 4, 1.5));
                return (
                  <g key={j}>
                    <rect x={x} y={base - hJ} width={CB.bw} height={hJ} rx={5} fill={`url(#${ID}-tbar)`} />
                    <rect x={x} y={base - hJ} width={CB.bw} height={4} rx={2} fill="#eafffd" opacity={0.4 + 0.6 * glow} />
                    <rect x={x + 7} y={base - hN} width={CB.bw - 14} height={hN} rx={4} fill={`url(#${ID}-gbar)`} opacity={0.95} />
                  </g>
                );
              })}
              <Label x={colX(ti)} y={BASE[1] + 30} size={24} weight={700} op={ti === 0 ? s.get(scene.t0) : stag(rest, ti - 1, 4, 1.5)}>
                {task.task}
              </Label>
            </g>
          ))}
          {/* the 1-fact numbers */}
          <Label x={colX(0)} y={by('DeepSeek', 94.3) - 28} size={44} weight={800} color={TEAL_HI} op={clamp01(bar0 * 2 - 1)}>
            94.3
          </Label>
          <Label x={colX(0) + CB.bw / 2 + 10} y={by('DeepSeek', 84.8) + 10} size={24} weight={700} anchor="start" color={GREY_HI} op={clamp01(bar0 * 2 - 1)}>
            84.8
          </Label>
          {/* the harder tasks' span */}
          {s.get(scene.brace) > 0 &&
            (() => {
              const x0 = colX(1) - CB.bw / 2;
              const x1 = colX(3) + CB.bw / 2;
              const y = by('DeepSeek', 93) - 16;
              return (
                <g>
                  <path
                    d={`M ${x0} ${y + 10} L ${x0} ${y} L ${x1} ${y} L ${x1} ${y + 10}`}
                    fill="none"
                    stroke={TEAL_HI}
                    strokeWidth={2.5}
                    pathLength={1}
                    strokeDasharray={`${s.get(scene.brace)} 1`}
                  />
                  <Label x={(x0 + x1) / 2} y={y - 28} size={46} weight={800} color={TEAL_HI} op={s.get(scene.brace)}>
                    82–93%
                  </Label>
                </g>
              );
            })()}
          <Label x={colX(3)} y={BASE[1] - 26} size={21} color={SOFT} op={clamp01(rest * 2 - 1)} italic>
            not tested
          </Label>
        </g>
      )}

      {/* ── anatomy (lines 3–4) ── */}
      {glowAt(GLOWS.a1, ga1)}
      {glowAt(GLOWS.a2, ga2)}
      {glowAt(GLOWS.sum, gsum)}
      {[
        { gl: GLOWS.a1, op: ga1, dx: -1 },
        { gl: GLOWS.a2, op: ga2, dx: 1 },
        { gl: GLOWS.sum, op: gsum, dx: 1 },
      ].map(({ gl, op, dx }) => {
        const [x, y] = P(gl.c + dx * (gl.rx + 0.4), gl.r - gl.ry - 0.2);
        return (
          <Label key={gl.name} x={x} y={y} size={32} weight={800} color={gl.col} op={op * labelOp} anchor={dx < 0 ? 'end' : 'start'}>
            {gl.name}
          </Label>
        );
      })}
      <ExampleTag x={P(5, 0)[0]} y={P(0, ROWS)[1] + 30} text="a sketch of the paper’s Figure 3" op={s.get(scene.sketch)} />
      {/* the toy predicted the same order */}
      {s.get(scene.toy) > 0 && (
        <g opacity={s.get(scene.toy)}>
          <Label x={1080} y={150} size={24} color={SOFT}>
            our toy
          </Label>
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4, 5].map((i) => {
              const col = r === 0 && i === 0 ? AMBER_HI : r === 0 && i === 1 ? VIOLET_INK : r === 1 && i === 2 ? AMBER_HI : r === 1 && i === 3 ? VIOLET_INK : r === 2 && i === 5 ? GREEN_HI : '';
              const u = stag(s.get(scene.toy), r * 6 + i, 18, 4);
              return (
                <rect key={`${r}-${i}`} x={950 + i * 44} y={180 + r * 44} width={36} height={36} rx={7} fill={col || '#161c29'} fillOpacity={col ? 0.85 : 1} stroke={col || '#4a5266'} strokeWidth={1.5} opacity={u} />
              );
            }),
          )}
          <Label x={1080} y={330} size={22} color={SOFT}>
            facts first, sum last
          </Label>
        </g>
      )}
      {/* a wrong answer */}
      <Label x={P(5, 0)[0]} y={P(0, 0)[1] - 44} size={30} weight={800} color={RED} op={s.get(scene.wrong)}>
        wrong answer
      </Label>
      {s.get(scene.ghost) > 0 &&
        (() => {
          const [x, y] = P(GLOWS.sum.c, GLOWS.sum.r);
          const rx = GLOWS.sum.rx * CW * g.k;
          const ry = GLOWS.sum.ry * CH * g.k;
          return (
            <g>
              <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="none" stroke={GREEN_HI} strokeWidth={3} strokeDasharray="8 7" pathLength={1} opacity={s.get(scene.ghost)} />
              <Label x={x + rx + 16} y={y} size={28} weight={700} anchor="start" color={RED} op={s.get(scene.ghost)}>
                sum missing
              </Label>
            </g>
          );
        })()}
      {s.get(scene.pin) > 0 &&
        (() => {
          const [x, y] = P(GLOWS.sum.c, GLOWS.sum.r);
          const u = s.get(scene.pin);
          return (
            <g transform={`translate(${x} ${y - 30 * (1 - u)})`} opacity={clamp01(u * 2)}>
              <path d="M 0 0 C -6 -14 -18 -20 -18 -34 A 18 18 0 1 1 18 -34 C 18 -20 6 -14 0 0 Z" fill={RED} />
              <circle cx={0} cy={-34} r={7} fill="#2a0d14" />
            </g>
          );
        })()}

      {/* ── caveats (line 5) ── */}
      {noisy > 0 && (
        <g opacity={noisy}>
          <rect x={P(0, 0)[0] - 4} y={P(0, 0)[1] - 4} width={GW * g.k + 8} height={5 * CH * g.k + 8} rx={8} fill="none" stroke={GREY_HI} strokeWidth={2} strokeDasharray="5 6" />
          <Label x={P(COLS, 0)[0] + 18} y={P(0, 2.5)[1]} size={26} weight={700} anchor="start" color={GREY_HI}>
            early layers: noisy
          </Label>
        </g>
      )}
      {s.get(scene.fence) > 0 &&
        (() => {
          const f = s.get(scene.fence);
          const [x0, y0] = P(-0.4, -1.6);
          const [x1, y1] = P(COLS + 0.4, ROWS + 0.5);
          return (
            <g>
              <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={14} fill="none" stroke={TEAL_HI} strokeWidth={3.5} pathLength={1} strokeDasharray={`${f} 1`} />
              <Label x={P(COLS, 0)[0] + 18} y={P(0, 8)[1]} size={26} anchor="start" color={TEAL_HI} op={clamp01(f * 2 - 0.6)}>
                reads only what
              </Label>
              <Label x={P(COLS, 0)[0] + 18} y={P(0, 8)[1] + 32} size={26} anchor="start" color={TEAL_HI} op={clamp01(f * 2 - 0.6)}>
                maps to word tokens
              </Label>
            </g>
          );
        })()}
      {s.get(scene.open) > 0 && (
        <g opacity={s.get(scene.open)}>
          <rect x={1000} y={P(0, 10.5)[1]} width={210} height={112} rx={16} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="8 8" />
          <Label x={1105} y={P(0, 10.5)[1] + 38} size={24} color={SOFT}>
            no word for it
          </Label>
          <Label x={1105} y={P(0, 10.5)[1] + 76} size={28} weight={700} op={s.get(scene.openQ)}>
            open question
          </Label>
        </g>
      )}

      {/* ── open vs closed (line 6) ── */}
      {card2 > 0 &&
        (() => {
          const [x0, y0] = P(-0.5, -2.2);
          const [x1, y1] = P(COLS + 0.5, ROWS + 0.6);
          return (
            <g opacity={card2}>
              <rect x={x0} y={y0 - 64} width={x1 - x0} height={y1 - y0 + 64} rx={18} fill="none" stroke={GREEN_HI} strokeWidth={2.5} />
              <Label x={x0 + 20} y={y0 - 34} size={28} weight={800} anchor="start" color={GREEN_HI}>
                open weights
              </Label>
              <Check x={x1 - 34} y={y0 - 34} s={1.2} p={card2} />
              <Label x={(x0 + x1) / 2} y={y1 + 30} size={24} color={SOFT}>
                DeepSeek V3, Kimi K2
              </Label>
              <Label x={(x0 + x1) / 2} y={y1 + 64} size={23} color={SOFT} op={s.get(scene.own)} italic>
                tested by its own authors
              </Label>
            </g>
          );
        })()}
      {closed > 0 && (
        <g opacity={clamp01(closed * 2)} transform={`translate(${(1 - closed) * 160} 0)`}>
          <rect x={720} y={118} width={420} height={330} rx={18} fill="#05070c" stroke="#5c6478" strokeWidth={2.5} />
          <Padlock x={930} y={250} s={2.2} />
          <Label x={930} y={160} size={28} weight={800}>
            closed models
          </Label>
          <Label x={930} y={360} size={26} color={SOFT}>
            Claude, Gemini, GPT
          </Label>
          <Label x={930} y={410} size={24} color={RED} op={s.get(scene.needs)}>
            needs full hidden states
          </Label>
        </g>
      )}

      {/* ── the judge control (line 7) ── */}
      {s.get(scene.jg) > 0 && (
        <g opacity={s.get(scene.jg)}>
          <Label x={JG.x0} y={JG.y - 44} size={28} weight={700} anchor="start" color={TEAL_HI}>
            with a judge
          </Label>
          <rect x={JG.x0} y={JG.y - JG.h / 2} width={JG.x1 - JG.x0} height={JG.h} rx={JG.h / 2} fill="#121826" stroke="#3a4256" strokeWidth={1.5} />
          <rect x={jx(82)} y={JG.y - JG.h / 2} width={(jx(94) - jx(82)) * s.get(scene.jfill)} height={JG.h} rx={8} fill={`url(#${ID}-tbar)`} />
          <Label x={jx(88)} y={JG.y - 50} size={52} weight={800} color={TEAL_HI} op={s.get(scene.jfill)}>
            82–94%
          </Label>
          <Label x={JG.x0} y={JG.y + 36} size={20} color={SOFT}>
            0
          </Label>
          <Label x={JG.x1} y={JG.y + 36} size={20} color={SOFT}>
            100
          </Label>
        </g>
      )}
      {drawList(330, 250, list2, s.get(scene.pick2), clamp01(list2 * 3), 'l2')}
      <Label x={395} y={500} size={22} color={SOFT} op={s.get(scene.pick2)}>
        picks from the list
      </Label>
      {s.get(scene.real) > 0 && (
        <g>
          <line x1={JB.x1 - 30} x2={JB.x2 + JB.w + 30} y1={JB.base} y2={JB.base} stroke="#cfd6e2" strokeOpacity={0.55} strokeWidth={2} />
          {(() => {
            const u = s.get(scene.real);
            const h = 82.3 * JB.px * u;
            return (
              <g>
                <rect x={JB.x1} y={JB.base - h} width={JB.w} height={h} rx={6} fill={`url(#${ID}-tbar)`} />
                <Label x={JB.x1 + JB.w / 2} y={JB.base - h - 30} size={44} weight={800} color={TEAL_HI} op={u}>
                  82.3
                </Label>
                <Label x={JB.x1 + JB.w / 2} y={JB.base + 24} size={22} color={TEAL_HI} op={u}>
                  real addends
                </Label>
              </g>
            );
          })()}
          {s.get(scene.swapLbl) > 0 && (
            <Label x={JB.x2 + JB.w / 2} y={JB.base + 24} size={22} color={RED} op={s.get(scene.swapLbl)}>
              random addends
            </Label>
          )}
          {s.get(scene.rnd) > 0 &&
            (() => {
              const u = s.get(scene.rnd);
              const top = lerp(82.3, 39.2, u);
              const bot = lerp(0, 28.2, u);
              const x = lerp(JB.x1, JB.x2, Math.min(1, u * 1.6));
              return (
                <g>
                  <rect x={x} y={JB.base - top * JB.px} width={JB.w} height={(top - bot) * JB.px} rx={6} fill={`url(#${ID}-rbar)`} opacity={0.95} />
                  <rect x={x} y={JB.base - bot * JB.px} width={JB.w} height={bot * JB.px} rx={6} fill={`url(#${ID}-rbar)`} opacity={0.35} />
                  <Label x={JB.x2 + JB.w / 2} y={JB.base - 39.2 * JB.px - 30} size={44} weight={800} color={RED} op={s.get(scene.rndLbl)}>
                    28–39%
                  </Label>
                </g>
              );
            })()}
          <Label x={(JB.x1 + JB.x2 + JB.w) / 2} y={JB.base + 54} size={21} color={SOFT} op={s.get(scene.real)}>
            two-fact addition
          </Label>
          <Label x={(JB.x1 + JB.x2 + JB.w) / 2} y={JB.base + 82} size={21} color={SOFT} op={s.get(scene.rndLbl)}>
            DeepSeek 82.3 → 39.2 · Kimi K2 90.0 → 28.2
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
