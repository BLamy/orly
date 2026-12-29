// Durable Evals, chapter 4: Humanity's Last Exam as a bank of question dots and a sieve. The sieve throws out what the
// frontier can answer; a toy bank of 400 shows what that buys (a low start, bigger late gaps) and what it doesn't: the
// sieve ran once, the floor moved, and a durable exam needs the sieve to keep running.
import { CanvasLayer, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  Bracket,
  CastDefs,
  CrossMark,
  DIM,
  GREEN,
  GREEN_LIT,
  GREY,
  Glow,
  INK,
  Magnifier,
  QDot,
  RED,
  RED_LIT,
  Sieve,
  Tag,
  Txt,
  YELLOW,
  bump,
  clamp,
  lerp,
  mixHex,
  sigmoid,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-durable-evals-4';
const VIOLET = '#a78bfa';
const WHITE_SET = '#e2e8f0';

// ---------------------------------------------------------------------------
// The toy bank: 400 difficulties b = 1.2 × N(0,1); P(right) = σ(1.6(a − b)); generation g has ability −1 + 0.7g.
// The seed is the one whose computed numbers are the ones the narration reads: 228 survive, 7.5% and 26.9% at
// generation 0, late gaps of 4 and 7 points.
// ---------------------------------------------------------------------------
const gBank = gaussian(mulberry32(231405));
const BANK: number[] = Array.from({ length: 400 }, () => 1.2 * gBank());
const SORTED = [...BANK].sort((x, y) => x - y);
const pRight = (a: number, b: number): number => sigmoid(1.6 * (a - b));
const abilityOf = (g: number): number => -1 + 0.7 * g;
const P0 = SORTED.map((b) => pRight(abilityOf(0), b));
const N_EASY = P0.filter((p) => p >= 0.25).length; // 172
const ADV = SORTED.slice(N_EASY); // 228
const mean = (set: number[], a: number): number => (100 * set.reduce((s, b) => s + pRight(a, b), 0)) / set.length;
const GENS = 7;
const RAND = Array.from({ length: GENS }, (_, g) => mean(SORTED, abilityOf(g)));
const ADVS = Array.from({ length: GENS }, (_, g) => mean(ADV, abilityOf(g)));
const LATE_R = RAND[6] - RAND[5]; // 4.1
const LATE_A = ADVS[6] - ADVS[5]; // 7.0

// The real launch (HLE paper, Table 1) and the leaderboard of September 2026
const LAUNCH = [
  { name: 'GPT-4o', v: 2.7 },
  { name: 'o1', v: 8.0 },
  { name: 'DeepSeek-R1', v: 8.5 },
  { name: 'o3-mini', v: 13.4 },
];
const SEP26 = { v: 54.8, err: 1.94 };

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const WALL = { cols: 100, x0: 168, y0: 236, d: 9.5 };
const PILE = { x0: 520, y0: 384, d: 2.4 };
const SIEVE_C = { x: 640, y: 222, w: 430 };
const MODEL = { x: 640, y: 112 };
const BIN = { x: 1016, y: 392 };
// toy rows: 40 columns × 10 rows, sorted easy (left) to hard (right), column by column
const ROWS = { x0: 200, y0: 262, d: 22 };
const rowXY = (k: number) => ({ x: ROWS.x0 + Math.floor(k / 10) * ROWS.d, y: ROWS.y0 + (k % 10) * ROWS.d });
const SURV = { cols: 19, x0: 150, y0: 262, d: 19 };
const survXY = (j: number) => ({ x: SURV.x0 + (j % SURV.cols) * SURV.d, y: SURV.y0 + Math.floor(j / SURV.cols) * SURV.d });
// L3 panel: 0..20%
const PAN = { ax: 640, y0: 470, y1: 250, max: 20, xs: [690, 800, 910, 1040, 1180] };
// L4–L5 chart
const CH = { x0: 200, x1: 860, y0: 470, y1: 190 };
const gX = (g: number): number => CH.x0 + (g / 6) * (CH.x1 - CH.x0);
const sY = (v: number): number => CH.y0 - (v / 100) * (CH.y0 - CH.y1);
const BANKB = { cols: 20, x0: 920, y0: 236, d: 12.5 };
// order of the bank's 400 in the little block: random, so easy and hard are mixed as in a real sample
const BANK_ORDER = (() => {
  const r = mulberry32(400);
  const a = Array.from({ length: 400 }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
})();
// L6 real chart: 0..60%
const RC = { ax: 300, y0: 470, y1: 150, max: 60, xs: [380, 500, 620, 740], sep: 1000 };
const rY = (v: number): number => RC.y0 - (v / RC.max) * (RC.y0 - RC.y1);
// L1 demonstration: questions arriving, tried by the model, thrown out or kept
const DEMO = [0, 1, 0, 1, 1, 0, 1, 0]; // 1 = the model failed it: kept
// L7: a block of chemistry and biology questions, 29 of 100 likely wrong
const CHEM = { x0: 790, y0: 250, d: 27 };
const WRONG = (() => {
  const r = mulberry32(29);
  const a = Array.from({ length: 100 }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return new Set(a.slice(0, 29));
})();

// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (k: string, v = 0): ChannelRef<number> => tl.channel(k, v);
  const E = ease.enter;
  const M = ease.move;
  const life = ch('life');
  const wall = ch('wall');
  const date = ch('date');
  const who = ch('who');
  const front = ch('front');
  const title = ch('title');
  const n2500 = ch('n2500');
  const prize = ch('prize');
  const toPile = ch('toPile');
  const sieve = ch('sieve');
  const model = ch('model');
  const demo = ch('demo');
  const advTag = ch('advTag');
  const l1Out = ch('l1Out');
  const toy = ch('toy');
  const toyTag = ch('toyTag');
  const sweep = ch('sweep');
  const thresh = ch('thresh');
  const toss = ch('toss');
  const repack = ch('repack');
  const n228 = ch('n228');
  const panel = ch('panel');
  const toyBar = ch('toyBar');
  const manuf = ch('manuf');
  const real = ch('real');
  const l3Out = ch('l3Out');
  const panelOut = ch('panelOut');
  const chart = ch('chart');
  const gStep = ch('gStep');
  const bank = ch('bank');
  const p27 = ch('p27');
  const randC = ch('randC');
  const advC = ch('advC');
  const gaps = ch('gaps');
  const gapLbl = ch('gapLbl');
  const late4 = ch('late4');
  const record = ch('record');
  const bankOut = ch('bankOut');
  const chemL = ch('chemL');
  const own18 = ch('own18');
  const late7 = ch('late7');
  const l5Out = ch('l5Out');
  const rc = ch('rc');
  const rBars = ch('rBars');
  const march = ch('march');
  const sepBar = ch('sepBar');
  const floor = ch('floor');
  const notForever = ch('notForever');
  const l6Out = ch('l6Out');
  const frozen = ch('frozen');
  const rise = ch('rise');
  const noRefilter = ch('noRefilter');
  const audit = ch('audit');
  const wrong = ch('wrong');
  const rolling = ch('rolling');
  const l7Out = ch('l7Out');
  const center = ch('center');
  const filterW = ch('filterW');
  const decay = ch('decay');
  const running = ch('running');
  const flow = ch('flow');
  const next = ch('next');

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // L0 — January 2025, CAIS + Scale AI; designed against the frontier; 2,500 questions; $500,000
  tl.tween(wall, 1, { at: 0, dur: 1.4, ease: ease.linear });
  tl.tween(date, 1, { at: voice.on(0, 'January') - 0.1, dur: 0.5, ease: E });
  tl.tween(who, 1, { at: voice.on(0, 'Center'), dur: 0.5, ease: E });
  tl.tween(front, 1, { at: voice.on(0, 'frontier'), dur: 0.5, ease: E });
  tl.tween(title, 1, { at: voice.on(0, 'Humanity'), dur: 0.6, ease: E });
  tl.tween(n2500, 1, { at: voice.on(0, 'Twenty') - 0.1, dur: 0.5, ease: E });
  tl.tween(prize, 1, { at: voice.on(0, 'half') - 0.1, dur: 0.5, ease: ease.pop });

  // L1 — only questions the frontier failed advanced; adversarially sourced
  tl.tween(front, 0, { at: voice.at(1) + 0.3, dur: 0.4, ease: E });
  tl.tween(toPile, 1, { at: voice.at(1), dur: 1.3, ease: M });
  tl.tween(sieve, 1, { at: voice.on(1, 'design'), dur: 1.0, ease: M });
  tl.tween(model, 1, { at: voice.on(1, 'submitted'), dur: 0.6, ease: ease.pop });
  tl.tween(demo, 1, { at: voice.on(1, 'submitted'), dur: voice.end(1) - voice.on(1, 'submitted') + 0.6, ease: ease.linear });
  tl.tween(advTag, 1, { at: voice.on(1, 'adversarially'), dur: 0.5, ease: ease.pop });

  // L2 — the toy sieve: 400 sorted easy to hard; generation 0 throws out anything it has a 25%+ chance on
  tl.tween(l1Out, 1, { at: voice.at(2), dur: 0.7, ease: E });
  tl.tween(toy, 1, { at: voice.on(2, 'four') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(toyTag, 1, { at: voice.on(2, 'toy'), dur: 0.5, ease: E });
  tl.tween(sweep, 1, { at: voice.on(2, 'generation'), dur: 2.8, ease: ease.linear });
  tl.tween(thresh, 1, { at: voice.on(2, 'least') - 0.2, dur: 0.6, ease: ease.draw });
  tl.tween(toss, 1, { at: voice.on(2, 'thrown') - 0.2, dur: 1.2, ease: M });

  // L3 — 228 survive; generation 0 scores 7.5%: manufactured; real launch 2.7 / 8.0 / 8.5 / 13.4
  tl.tween(repack, 1, { at: voice.at(3) - 0.2, dur: 1.1, ease: M });
  tl.tween(n228, 1, { at: voice.at(3), dur: 0.5, ease: E });
  tl.tween(panel, 1, { at: voice.on(3, 'Score'), dur: 0.6, ease: ease.draw });
  tl.tween(toyBar, 1, { at: voice.on(3, 'seven') - 0.1, dur: 0.8, ease: M });
  tl.tween(manuf, 1, { at: voice.on(3, 'manufactured') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(real, 1, { at: voice.on(3, 'Real'), dur: 3.4, ease: ease.linear });

  // L4 — improve the models; a random sample starts at 27% and saturates fast
  tl.tween(l3Out, 1, { at: voice.at(4), dur: 0.6, ease: E });
  tl.tween(panelOut, 1, { at: voice.on(4, 'generation') - 0.2, dur: 0.6, ease: E });
  tl.tween(chart, 1, { at: voice.on(4, 'generation'), dur: 0.8, ease: ease.draw });
  tl.tween(gStep, 6, { at: voice.on(4, 'generation'), dur: 1.8, ease: ease.linear });
  tl.tween(bank, 1, { at: voice.on(4, 'random') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(p27, 1, { at: voice.on(4, 'twenty') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(randC, 1, { at: voice.on(4, 'starts'), dur: 2.6, ease: ease.draw });

  // L5 — the adversarial set starts near the floor; gaps between generations: late, 4 against 7
  tl.tween(advC, 1, { at: voice.on(5, 'adversarial') - 0.1, dur: 2.6, ease: ease.draw });
  tl.tween(gaps, 1, { at: voice.on(5, 'gaps'), dur: 1.4, ease: ease.linear });
  tl.tween(bankOut, 1, { at: voice.on(5, 'Late') - 0.4, dur: 0.6, ease: E });
  tl.tween(gapLbl, 1, { at: voice.on(5, 'gap#2') - 0.1, dur: 0.5, ease: E });
  tl.tween(late4, 1, { at: voice.on(5, 'random') - 0.2, dur: 0.6, ease: E });
  tl.tween(late7, 1, { at: voice.on(5, 'adversarial#2') - 0.1, dur: 0.6, ease: E });

  // L6 — the public record: 8 to 13% at launch, around 50 by September 2026; a moving floor, not immortality
  tl.tween(l5Out, 1, { at: voice.at(6), dur: 0.6, ease: E });
  tl.tween(record, 1, { at: voice.on(6, 'public') - 0.1, dur: 0.6, ease: E });
  tl.tween(rc, 1, { at: voice.at(6) + 0.3, dur: 0.7, ease: ease.draw });
  tl.tween(rBars, 1, { at: voice.on(6, 'launch') - 0.2, dur: 1.8, ease: ease.linear });
  tl.tween(march, 1, { at: voice.on(6, 'By') - 0.2, dur: 1.2, ease: M });
  tl.tween(sepBar, 1, { at: voice.on(6, 'September'), dur: 1.9, ease: M });
  tl.tween(floor, 1, { at: voice.on(6, 'buys') - 0.1, dur: 1.2, ease: M });
  tl.tween(notForever, 1, { at: voice.on(6, 'not') - 0.1, dur: 0.6, ease: ease.pop });

  // L7 — the sieve ran once; 29% of chemistry and biology answers likely wrong; the fix: a refreshed version
  tl.tween(l6Out, 1, { at: voice.at(7), dur: 0.6, ease: E });
  tl.tween(frozen, 1, { at: voice.at(7), dur: 0.8, ease: M });
  tl.tween(rise, 1, { at: voice.on(7, 'once'), dur: 3.0, ease: ease.linear });
  tl.tween(noRefilter, 1, { at: voice.on(7, 're-filter') - 0.2, dur: 0.6, ease: ease.pop });
  tl.tween(audit, 1, { at: voice.on(7, 'outside'), dur: 1.0, ease: M });
  tl.tween(chemL, 1, { at: voice.on(7, 'text-only') - 0.1, dur: 0.4, ease: E });
  tl.tween(wrong, 1, { at: voice.on(7, 'twenty') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(own18, 1, { at: voice.on(7, 'own') - 0.1, dur: 0.6, ease: E });
  tl.tween(rolling, 1, { at: voice.on(7, 'refresh') - 0.2, dur: 1.0, ease: M });

  // L8 — a filter with a half-life; the sieve must keep running; design is next
  tl.tween(l7Out, 1, { at: voice.on(8, 'filter') - 0.6, dur: 0.8, ease: E });
  tl.tween(center, 1, { at: voice.on(8, 'filter') - 0.6, dur: 1.2, ease: M });
  tl.tween(filterW, 1, { at: voice.on(8, 'filter') - 0.1, dur: 0.5, ease: E });
  tl.tween(decay, 1, { at: voice.on(8, 'filters'), dur: 2.4, ease: ease.linear });
  tl.tween(running, 1, { at: voice.on(8, 'durable') - 0.2, dur: 0.8, ease: E });
  tl.tween(flow, 1, { at: voice.on(8, 'durable') - 0.2, dur: voice.duration - voice.on(8, 'durable') + 0.2, ease: ease.linear });
  tl.tween(next, 1, { at: voice.on(8, 'design#2') - 0.1, dur: 0.8, ease: M });

  return {
    tl, life, wall, date, who, front, title, n2500, prize, toPile, sieve, model, demo, advTag, l1Out, toy, toyTag, sweep,
    thresh, toss, repack, n228, panel, toyBar, manuf, real, l3Out, panelOut, chart, gStep, bank, p27, randC, advC, gaps,
    gapLbl, late4, late7, record, bankOut, chemL, own18, l5Out, rc, rBars, march, sepBar, floor, notForever, l6Out, frozen, rise, noRefilter, audit,
    wrong, rolling, l7Out, center, filterW, decay, running, flow, next,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
function drawWall(ctx: CanvasRenderingContext2D, st: SceneState) {
  const sc = scene;
  const w = st.get(sc.wall);
  if (w <= 0) return;
  const out = st.get(sc.l1Out);
  if (out >= 1) return;
  const life = st.get(sc.life);
  const pile = smooth(st.get(sc.toPile));
  ctx.fillStyle = '#f1f5f9';
  for (let i = 0; i < 2500; i++) {
    const c = i % WALL.cols;
    const r = Math.floor(i / WALL.cols);
    const a = smooth(stag(w, c, WALL.cols, 20));
    if (a <= 0) continue;
    const x = lerp(WALL.x0 + c * WALL.d, PILE.x0 + c * PILE.d, pile);
    const y = lerp(WALL.y0 + r * WALL.d, PILE.y0 + r * PILE.d, pile);
    const rad = lerp(2.7, 1.05, pile);
    const tw = 0.7 + 0.3 * Math.sin(life * 400 + i * 1.7);
    ctx.globalAlpha = a * tw * (1 - out);
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** A model: a violet orb with a small face of light. */
function ModelOrb({ id, x, y, r = 26, opacity = 1 }: { id: string; x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <circle cx={x} cy={y} r={r * 1.7} fill={VIOLET} opacity={0.12} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-violet)`} stroke={VIOLET} strokeWidth={2} />
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.22} fill="#ffffff" opacity={0.55} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const sc = scene;
  const life = g(sc.life);
  const out: JSX.Element[] = [];
  const l1Out = g(sc.l1Out);
  const l3Out = g(sc.l3Out);
  const l5Out = g(sc.l5Out);
  const l6Out = g(sc.l6Out);
  const l7Out = g(sc.l7Out);

  // --- L0: the bank and its facts ---------------------------------------------------------------------------------
  {
    const w = smooth(clamp(g(sc.wall) * 1.5));
    const pl = smooth(g(sc.toPile));
    const o = w * (1 - l1Out);
    if (o > 0.01) {
      const x0 = lerp(WALL.x0 - 18, PILE.x0 - 12, pl);
      const y0 = lerp(WALL.y0 - 18, PILE.y0 - 12, pl);
      const x1 = lerp(WALL.x0 + 99 * WALL.d + 18, PILE.x0 + 99 * PILE.d + 12, pl);
      const y1 = lerp(WALL.y0 + 24 * WALL.d + 18, PILE.y0 + 24 * PILE.d + 12, pl);
      out.push(<rect key="wallPanel" x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={12} fill="#1e293b" fillOpacity={0.55} stroke="#64748b" strokeOpacity={0.6} strokeWidth={2} opacity={o} />);
    }
  }
  out.push(<CanvasLayer key="wall" state={s} draw={drawWall} />);
  {
    const o0 = 1 - l1Out;
    const tl = smooth(g(sc.toPile));
    out.push(
      <Txt key="date" x={WALL.x0 - 4} y={96} size={30} color={INK} anchor="start" weight={700} opacity={g(sc.date) * (1 - tl)}>
        January 2025
      </Txt>,
      <Txt key="who" x={WALL.x0 - 4} y={134} size={26} color={DIM} anchor="start" weight={600} opacity={g(sc.who) * (1 - tl)}>
        Center for AI Safety + Scale AI
      </Txt>,
      <Txt key="n2500" x={1112} y={96} size={36} color={INK} anchor="end" weight={800} opacity={g(sc.n2500) * o0 * (1 - tl * 0.0)}>
        2,500 questions
      </Txt>,
      <Txt key="prize" x={1112} y={136} size={32} color={YELLOW} anchor="end" weight={800} opacity={g(sc.prize) * o0}>
        $500,000 in prizes
      </Txt>,
      <Tag key="front" x={640} y={494} anchor="middle" opacity={g(sc.front)}>
        frontier = the strongest models available
      </Tag>,
    );
    // the title: big over the bank, then small in the corner
    const t = g(sc.title) * (1 - l1Out);
    if (t > 0.01) {
      out.push(
        <Txt key="title" x={lerp(640, WALL.x0 - 4, tl)} y={lerp(200, 70, tl)} size={lerp(50, 28, tl)} color={INK} anchor={tl > 0.5 ? 'start' : 'middle'} weight={800} opacity={t}>
          Humanity&apos;s Last Exam
        </Txt>,
      );
    }
  }

  // --- L1: the sieve and the rule ---------------------------------------------------------------------------------
  const sieveU = g(sc.sieve);
  const center = smooth(g(sc.center));
  const frozen = smooth(g(sc.frozen));
  {
    // the sieve's place: L1 over the pile; L7 frozen on the left; L8 big in the middle
    const sx = lerp(lerp(SIEVE_C.x, 330, frozen), 640, center);
    const sy = lerp(lerp(lerp(-120, SIEVE_C.y, smooth(sieveU)), 250, frozen), 250, center);
    const sw = lerp(lerp(SIEVE_C.w, 380, frozen), 560, center);
    const shown = clamp(sieveU * (1 - l1Out) + frozen + center);
    const run = g(sc.running);
    const col = frozen > 0.01 && run < 0.01 ? mixHex(GREEN_LIT, GREY, frozen) : GREEN_LIT;
    const shimmer = run > 0 || frozen < 0.01 ? life * 30 : 0;
    if (shown > 0.01) {
      out.push(<Sieve key="sieve" x={sx} y={sy} w={sw} color={col} shimmer={shimmer} opacity={Math.min(1, shown)} />);
      if (g(sc.running) > 0.01) out.push(<Glow key="sg" id={ID} x={sx} y={sy + sw * 0.15} r={sw * 0.6} tone="g" opacity={run * (0.5 + 0.2 * Math.sin(life * 300))} />);
    }
    // the pile of the exam's questions, under the sieve
    const pileLbl = smooth(g(sc.toPile)) * (1 - l1Out);
    out.push(
      <Txt key="pileL" x={640} y={474} size={26} color={INK} weight={700} opacity={pileLbl * g(sc.model)}>
        failed: to expert review
      </Txt>,
      <Txt key="binL" x={BIN.x} y={474} size={26} color={DIM} weight={700} opacity={pileLbl * g(sc.model)}>
        answered: out
      </Txt>,
    );
    const m = g(sc.model) * (1 - l1Out);
    if (m > 0.01) {
      out.push(
        <ModelOrb key="model" id={ID} x={MODEL.x} y={MODEL.y} r={28} opacity={m} />,
        <Txt key="modelL" x={MODEL.x - 50} y={MODEL.y + 10} size={28} color={VIOLET} anchor="end" weight={700} opacity={m}>
          frontier model
        </Txt>,
        // the bin
        <g key="bin" opacity={m}>
          <path d={`M${BIN.x - 60},${BIN.y - 30} L${BIN.x - 48},${BIN.y + 40} H${BIN.x + 48} L${BIN.x + 60},${BIN.y - 30}`} fill="#1e293b" stroke={GREY} strokeWidth={3} strokeLinejoin="round" />
          <line x1={BIN.x - 68} x2={BIN.x + 68} y1={BIN.y - 30} y2={BIN.y - 30} stroke={GREY} strokeWidth={4} strokeLinecap="round" />
        </g>,
      );
      // the questions going through
      const d = g(sc.demo);
      const T = (voice.end(1) - voice.on(1, 'submitted') + 0.6) * d;
      DEMO.forEach((kept, k) => {
        const t0 = k * 1.25;
        const u = (T - t0) / 2.4;
        if (u <= 0 || u >= 1) return;
        const a = clamp(u / 0.4);
        const b = clamp((u - 0.55) / 0.45);
        let x = lerp(150, SIEVE_C.x, smooth(a));
        let y = lerp(SIEVE_C.y - 10, SIEVE_C.y + 6, smooth(a));
        if (b > 0) {
          if (kept) {
            x = SIEVE_C.x + (k % 3 - 1) * 30 * b;
            y = lerp(SIEVE_C.y + 6, PILE.y0 + 20, b * b);
          } else {
            x = lerp(SIEVE_C.x, BIN.x, b);
            y = lerp(SIEVE_C.y, BIN.y - 10, b) - Math.sin(b * Math.PI) * 120;
          }
        }
        const testing = clamp((u - 0.4) / 0.15) * (1 - b);
        out.push(<QDot key={`dq${k}`} id={ID} x={x} y={y} r={11} opacity={1 - clamp((u - 0.92) / 0.08)} />);
        if (testing > 0.01) {
          out.push(
            <line key={`beam${k}`} x1={MODEL.x} y1={MODEL.y + 28} x2={x} y2={y - 11} stroke={VIOLET} strokeWidth={3} strokeDasharray="5 5" opacity={testing} />,
            <g key={`res${k}`} opacity={testing}>
              {kept ? <CrossMark x={x + 34} y={y - 26} s={0.55} width={5} /> : <path d={`M${x + 20},${y - 26} l8,8 l16,-16`} fill="none" stroke={GREEN_LIT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
            </g>,
          );
        }
      });
      out.push(
        <Tag key="adv" x={110} y={166} anchor="start" color={GREEN_LIT} opacity={g(sc.advTag) * (1 - l1Out)}>
          adversarial = chosen to beat the models
        </Tag>,
      );
    }
  }

  // --- L2–L3: the toy bank -----------------------------------------------------------------------------------------
  const toy = g(sc.toy) * (1 - l3Out);
  if (toy > 0.01) {
    const sweep = g(sc.sweep);
    const toss = g(sc.toss);
    const repack = smooth(g(sc.repack));
    const dots: JSX.Element[] = [];
    const sweepX = lerp(ROWS.x0 - 40, ROWS.x0 + 40 * ROWS.d, sweep);
    for (let k = 0; k < 400; k++) {
      const p = rowXY(k);
      const u = smooth(stag(toy, Math.floor(k / 10), 40, 10));
      if (u <= 0) continue;
      const easy = k < N_EASY;
      const tried = sweep > 0 && p.x < sweepX ? 1 : 0;
      if (easy) {
        const tt = smooth(stag(toss, Math.floor(k / 10), 18, 8));
        if (tt >= 1) continue;
        const x = p.x - tt * 160 - (k % 10) * 6 * tt;
        const y = p.y - tt * 260;
        const tint = tried ? clamp(P0[k] * 1.4) : 0;
        dots.push(<circle key={k} cx={x} cy={y} r={7} fill={mixHex('#f1f5f9', YELLOW, tint)} opacity={u * (1 - tt)} />);
      } else {
        const j = k - N_EASY;
        const q = survXY(j);
        const x = lerp(p.x, q.x, repack);
        const y = lerp(p.y, q.y, repack);
        const lit = toss > 0.5 ? 1 : 0;
        dots.push(<circle key={k} cx={x} cy={y} r={7} fill={lit ? GREEN_LIT : '#f1f5f9'} opacity={u * (tried && !lit ? 0.55 : 1)} />);
      }
    }
    out.push(<g key="toy">{dots}</g>);
    const lab = 1 - repack;
    out.push(
      <Txt key="easy" x={ROWS.x0 - 8} y={ROWS.y0 - 24} size={28} color={INK} anchor="start" weight={700} opacity={toy * lab}>
        easy
      </Txt>,
      <Txt key="hard" x={ROWS.x0 + 39 * ROWS.d + 8} y={ROWS.y0 - 24} size={28} color={INK} anchor="end" weight={700} opacity={toy * lab}>
        hard
      </Txt>,
      <path key="arrow" d={`M${ROWS.x0 + 70},${ROWS.y0 - 33} H${ROWS.x0 + 39 * ROWS.d - 70}`} stroke={DIM} strokeWidth={2} opacity={toy * lab * 0.7} />,
    );
    // the model of generation 0 sweeping the rows
    if (sweep > 0.001 && toss < 0.999) {
      const ox = sweepX;
      out.push(
        <ModelOrb key="g0" id={ID} x={ox} y={186} r={20} opacity={1 - toss} />,
        <line key="g0b" x1={ox} x2={ox} y1={206} y2={ROWS.y0 + 9 * ROWS.d + 8} stroke={VIOLET} strokeWidth={2} strokeDasharray="4 5" opacity={(1 - toss) * (sweep < 1 ? 0.8 : 0)} />,
        <Txt key="g0l" x={ox < 640 ? ox + 32 : ox - 32} y={195} size={26} color={VIOLET} anchor={ox < 640 ? 'start' : 'end'} weight={700} opacity={1 - toss}>
          generation 0
        </Txt>,
      );
    }
    const th = g(sc.thresh) * (1 - repack);
    if (th > 0.01) {
      const x = ROWS.x0 + (N_EASY / 10) * ROWS.d - ROWS.d / 2 + 4;
      out.push(
        <g key="th" opacity={th}>
          <line x1={x} x2={x} y1={ROWS.y0 - 14} y2={lerp(ROWS.y0 - 14, ROWS.y0 + 10 * ROWS.d - 6, th)} stroke={YELLOW} strokeWidth={3} strokeDasharray="6 5" />
          <Txt x={x - 12} y={ROWS.y0 - 54} size={26} color={YELLOW} anchor="end" weight={700}>
            25%+ chance: out
          </Txt>
        </g>,
      );
    }
    out.push(
      <Txt key="n228" x={SURV.x0 - 7} y={SURV.y0 - 30} size={34} color={GREEN_LIT} anchor="start" weight={800} opacity={g(sc.n228) * (1 - l3Out)}>
        228 of 400 survive
      </Txt>,
    );
  }
  out.push(
    <Tag key="toyTag" x={ROWS.x0 - 8} y={112} anchor="start" opacity={g(sc.toyTag) * (1 - l5Out)}>
      toy: 400 made-up questions
    </Tag>,
  );

  // --- L3: our sieve 7.5% beside the real launch ---------------------------------------------------------------------
  const pan = g(sc.panel) * (1 - g(sc.panelOut));
  if (pan > 0.01) {
    const pY = (v: number): number => PAN.y0 - (v / PAN.max) * (PAN.y0 - PAN.y1);
    const tb = g(sc.toyBar);
    const rl = g(sc.real);
    out.push(
      <g key="pan" opacity={pan}>
        <line x1={PAN.ax} x2={PAN.ax} y1={PAN.y0} y2={lerp(PAN.y0, PAN.y1, pan)} stroke={DIM} strokeWidth={2} />
        <line x1={PAN.ax} x2={1220} y1={PAN.y0} y2={PAN.y0} stroke={DIM} strokeWidth={2} />
        {[0, 10, 20].map((t) => (
          <Txt key={t} x={PAN.ax - 12} y={pY(t) + 8} size={22} color={DIM} anchor="end" weight={500}>
            {`${t}%`}
          </Txt>
        ))}
        <rect x={PAN.xs[0] - 26} y={pY(7.5 * tb)} width={52} height={PAN.y0 - pY(7.5 * tb)} rx={6} fill={GREEN_LIT} />
        <Txt x={PAN.xs[0]} y={pY(7.5 * tb) - 12} size={34} color={GREEN_LIT} weight={800} opacity={clamp(tb * 3)}>
          7.5%
        </Txt>
        <Txt x={PAN.xs[0]} y={PAN.y0 + 30} size={22} color={GREEN_LIT} weight={700} opacity={clamp(tb * 3)}>
          our sieve
        </Txt>
        {LAUNCH.map((m, k) => {
          const u = smooth(stag(rl, k, 4, 1.5));
          if (u <= 0) return null;
          const x = PAN.xs[k + 1];
          return (
            <g key={m.name} opacity={clamp(u * 3)}>
              <rect x={x - 26} y={pY(m.v * u)} width={52} height={PAN.y0 - pY(m.v * u)} rx={6} fill={WHITE_SET} />
              <Txt x={x} y={pY(m.v * u) - 12} size={28} color={INK} weight={800}>
                {m.v.toFixed(1)}
              </Txt>
              <Txt x={x} y={PAN.y0 + 30} size={22} color={INK} weight={700}>
                {m.name}
              </Txt>
            </g>
          );
        })}
        <Txt x={(PAN.xs[1] + PAN.xs[4]) / 2} y={PAN.y1 - 6} size={26} color={DIM} weight={700} opacity={clamp(rl * 3)}>
          real launch, % right
        </Txt>
      </g>,
    );
    const mf = g(sc.manuf) * (1 - g(sc.panelOut));
    if (mf > 0.01) {
      out.push(
        <g key="manuf" opacity={mf} transform={`translate(${PAN.xs[0] + 30} 196) rotate(-8) scale(${lerp(1.4, 1, smooth(mf))})`}>
          <rect x={-104} y={-24} width={208} height={42} rx={8} fill="#1a1405" fillOpacity={0.85} stroke={YELLOW} strokeWidth={3} />
          <Txt x={0} y={6} size={28} color={YELLOW} weight={900}>
            manufactured
          </Txt>
        </g>,
      );
    }
  }

  // --- L4–L5: two ways of scoring the same generations -----------------------------------------------------------
  const chartU = g(sc.chart) * (1 - l5Out);
  if (chartU > 0.01) {
    const gs = g(sc.gStep);
    const rc = g(sc.randC);
    const ac = g(sc.advC);
    const pathTo = (vals: number[], upto: number): string => {
      const pts: string[] = [];
      const n = Math.floor(upto);
      for (let k = 0; k <= n && k < GENS; k++) pts.push(`${gX(k).toFixed(1)},${sY(vals[k]).toFixed(1)}`);
      const f = upto - n;
      if (f > 0.001 && n < GENS - 1) pts.push(`${gX(n + f).toFixed(1)},${sY(lerp(vals[n], vals[n + 1], f)).toFixed(1)}`);
      return pts.length > 1 ? `M${pts.join(' L')}` : '';
    };
    out.push(
      <g key="chart" opacity={chartU}>
        <line x1={CH.x0} x2={CH.x0} y1={CH.y0} y2={lerp(CH.y0, CH.y1, chartU)} stroke={DIM} strokeWidth={2} />
        <line x1={CH.x0} x2={CH.x1 + 14} y1={CH.y0} y2={CH.y0} stroke={DIM} strokeWidth={2} />
        {[0, 100].map((t) => (
          <Txt key={t} x={CH.x0 - 12} y={sY(t) + 8} size={22} color={DIM} anchor="end" weight={500}>
            {`${t}%`}
          </Txt>
        ))}
        <line x1={CH.x0} x2={CH.x1} y1={sY(100)} y2={sY(100)} stroke={INK} strokeOpacity={0.25} strokeDasharray="4 8" />
        {Array.from({ length: GENS }, (_, k) => {
          const u = clamp(gs - k + 1);
          return (
            <g key={k} opacity={u}>
              <circle cx={gX(k)} cy={CH.y0} r={5 + k * 1.1} fill={VIOLET} opacity={0.85} />
              {(k === 0 || k === GENS - 1) && (
                <Txt x={gX(k)} y={CH.y0 + 34} size={22} color={DIM} weight={600}>
                  {k === 0 ? 'generation 0' : 'generation 6'}
                </Txt>
              )}
            </g>
          );
        })}
      </g>,
    );
    if (g(sc.bank) > 0.01) {
      const d = pathTo(RAND, 6 * rc);
      out.push(
        <g key="rand" opacity={chartU * g(sc.bank)}>
          {d && <path d={d} fill="none" stroke={WHITE_SET} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
          {g(sc.p27) > 0.01 && <circle cx={gX(0)} cy={sY(RAND[0])} r={9 * g(sc.p27)} fill={WHITE_SET} />}
          <Txt x={gX(0) + 18} y={sY(RAND[0]) - 14} size={34} color={INK} anchor="start" weight={800} opacity={g(sc.p27) * (1 - g(sc.advC) * 0)}>
            27%
          </Txt>
          <Txt x={gX(3.4)} y={sY(RAND[3]) - 22} size={26} color={INK} anchor="end" weight={700} opacity={1}>
            random sample
          </Txt>
        </g>,
      );
    }
    if (ac > 0.001) {
      const d = pathTo(ADVS, 6 * ac);
      out.push(
        <g key="adv" opacity={chartU}>
          {d && <path d={d} fill="none" stroke={GREEN_LIT} strokeOpacity={0.2} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />}
          {d && <path d={d} fill="none" stroke={GREEN_LIT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
          <circle cx={gX(0)} cy={sY(ADVS[0])} r={9} fill={GREEN_LIT} />
          <Txt x={gX(0) + 18} y={sY(ADVS[0]) + 8} size={30} color={GREEN_LIT} anchor="start" weight={800}>
            7.5%
          </Txt>
          <Txt x={gX(3.3) + 12} y={sY(ADVS[3]) + 30} size={26} color={GREEN_LIT} anchor="start" weight={700} opacity={clamp(ac * 5)}>
            adversarial set
          </Txt>
        </g>,
      );
    }
    // the gaps between consecutive generations
    const gp = g(sc.gaps);
    if (gp > 0.01) {
      const l4 = g(sc.late4);
      const l7 = g(sc.late7);
      const br: JSX.Element[] = [];
      for (let k = 0; k < GENS - 1; k++) {
        const u = smooth(stag(gp, k, 6, 2));
        if (u <= 0) continue;
        const late = k === GENS - 2;
        const xr = gX(k + 1) + 14;
        const xa = gX(k + 1) + 30;
        const hiR = late ? l4 : 0;
        const hiA = late ? l7 : 0;
        br.push(
          <Bracket key={`r${k}`} x1={xr} y1={sY(RAND[k])} x2={xr} y2={sY(RAND[k + 1])} color={WHITE_SET} width={2.5 + hiR * 2} foot={6} side={-1} opacity={u * (0.75 + 0.25 * hiR)} />,
          <Bracket key={`a${k}`} x1={xa} y1={sY(ADVS[k])} x2={xa} y2={sY(ADVS[k + 1])} color={GREEN_LIT} width={2.5 + hiA * 2} foot={6} side={-1} opacity={u * (0.75 + 0.25 * hiA)} />,
        );
      }
      out.push(<g key="gaps" opacity={chartU}>{br}</g>);
      out.push(
        <Txt key="gapL" x={CH.x1} y={CH.y0 - 16} size={26} color={INK} anchor="end" weight={600} opacity={g(sc.gapLbl) * chartU * (1 - l4)}>
          gap = what tells generations apart
        </Txt>,
      );
      // the last step close up: each set's score at generation 5 and at generation 6
      if (l4 > 0.01) {
        const zy = (v: number): number => 366 - ((v - 84) / 14) * 170;
        const step = (key: string, x: number, a: number, b: number, col: string, o: number, points: string, name: string) => (
          <g key={key} opacity={o}>
            {[a, b].map((v, k) => (
              <g key={k}>
                <line x1={x - 30} x2={x + 30} y1={zy(v)} y2={zy(v)} stroke={col} strokeWidth={5} strokeLinecap="round" />
                <Txt x={x - 42} y={zy(v) + 8} size={22} color={DIM} anchor="end" weight={600}>
                  {`G${5 + k}`}
                </Txt>
              </g>
            ))}
            <Bracket x1={x + 42} y1={zy(a)} x2={x + 42} y2={zy(b)} color={col} width={4} foot={8} side={-1} />
            <Txt x={x} y={414} size={32} color={col} weight={800}>
              {points}
            </Txt>
            <Txt x={x} y={446} size={22} color={DIM} weight={600}>
              {name}
            </Txt>
          </g>
        );
        out.push(
          <g key="close" opacity={l4 * chartU}>
            <rect x={918} y={130} width={326} height={334} rx={16} fill="#1e293b" fillOpacity={0.5} stroke={GREY} strokeWidth={2} />
            <Txt x={1081} y={166} size={24} color={INK} weight={700}>
              the last step, close up
            </Txt>
            {step('cr', 1010, RAND[5], RAND[6], WHITE_SET, 1, `${Math.round(LATE_R)} points`, 'random set')}
            {step('ca', 1164, ADVS[5], ADVS[6], GREEN_LIT, l7, `${Math.round(LATE_A)} points`, 'adversarial')}
          </g>,
        );
      }
    }
  }
  // the bank of 400 beside the chart: a random sample, then its adversarial 228
  const bankU = g(sc.bank) * (1 - l5Out) * (1 - g(sc.bankOut));
  if (bankU > 0.01) {
    const ac = g(sc.advC);
    const dots: JSX.Element[] = [];
    BANK_ORDER.forEach((k, pos) => {
      const u = smooth(stag(bankU, pos, 400, 80));
      if (u <= 0) return;
      const x = BANKB.x0 + (pos % BANKB.cols) * BANKB.d;
      const y = BANKB.y0 + Math.floor(pos / BANKB.cols) * BANKB.d;
      const hard = k >= N_EASY;
      const col = hard ? mixHex('#f1f5f9', GREEN_LIT, ac > 0 ? 1 : 0) : '#f1f5f9';
      dots.push(<circle key={k} cx={x} cy={y} r={4.4} fill={col} opacity={u * (hard || ac <= 0 ? 1 : 0.25)} />);
    });
    out.push(<g key="bank">{dots}</g>);
    out.push(
      <Txt key="bankL" x={BANKB.x0 - 5} y={BANKB.y0 - 22} size={26} color={INK} anchor="start" weight={700} opacity={bankU * (1 - span(ac, 0, 0.2))}>
        random sample: all 400
      </Txt>,
      <Txt key="bankA" x={BANKB.x0 - 5} y={BANKB.y0 - 22} size={26} color={GREEN_LIT} anchor="start" weight={700} opacity={bankU * span(ac, 0, 0.2)}>
        adversarial: the hard 228
      </Txt>,
    );
  }

  // --- L6: the public record ----------------------------------------------------------------------------------------
  const rcU = g(sc.rc) * (1 - l6Out);
  if (rcU > 0.01) {
    const rb = g(sc.rBars);
    const march = smooth(g(sc.march));
    const sep = g(sc.sepBar);
    const fl = smooth(g(sc.floor));
    const flShow = clamp(span(rb, 0.6, 1) + fl);
    const floorV = lerp(13.4, SEP26.v, fl);
    out.push(
      <g key="rc" opacity={rcU}>
        {flShow > 0.01 && (
          <g opacity={flShow}>
            <rect x={RC.ax} y={rY(floorV)} width={RC.sep + 70 - RC.ax} height={RC.y0 - rY(floorV)} fill={GREEN} opacity={0.14} />
            <line x1={RC.ax} x2={RC.sep + 70} y1={rY(floorV)} y2={rY(floorV)} stroke={GREEN_LIT} strokeWidth={3} strokeDasharray="10 7" />
            <Txt x={RC.ax + 14} y={rY(floorV) - 14} size={32} color={GREEN_LIT} anchor="start" weight={800} opacity={fl}>
              best score
            </Txt>
          </g>
        )}
        <line x1={RC.ax} x2={RC.ax} y1={RC.y0} y2={lerp(RC.y0, RC.y1, rcU)} stroke={DIM} strokeWidth={2} />
        <line x1={RC.ax} x2={RC.sep + 80} y1={RC.y0} y2={RC.y0} stroke={DIM} strokeWidth={2} />
        {[0, 50].map((t) => (
          <Txt key={t} x={RC.ax - 12} y={rY(t) + 8} size={22} color={DIM} anchor="end" weight={500}>
            {`${t}%`}
          </Txt>
        ))}
        {LAUNCH.map((m, k) => {
          const u = smooth(stag(rb, k, 4, 1.5));
          if (u <= 0) return null;
          const x = RC.xs[k];
          return (
            <g key={m.name} opacity={clamp(u * 3)}>
              <rect x={x - 30} y={rY(m.v * u)} width={60} height={RC.y0 - rY(m.v * u)} rx={5} fill={WHITE_SET} />
              <Txt x={x} y={rY(m.v * u) - 10} size={24} color={INK} weight={800}>
                {m.v.toFixed(1)}
              </Txt>
              <Txt x={x} y={RC.y0 + 30} size={22} color={INK} weight={700}>
                {m.name}
              </Txt>
            </g>
          );
        })}
        <Txt x={(RC.xs[0] + RC.xs[3]) / 2} y={rY(13.4) - 46} size={28} color={DIM} weight={700} opacity={clamp(rb * 3)}>
          launch, Jan 2025
        </Txt>
        {march > 0.01 && (
          <g>
            <path d={`M${RC.xs[3] + 50},${rY(18)} H${lerp(RC.xs[3] + 50, RC.sep - 60, march)}`} stroke={INK} strokeWidth={3} strokeDasharray="7 7" />
            {march > 0.95 && <path d={`M${RC.sep - 74},${rY(18) - 10} l14,10 l-14,10`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        )}
        {sep > 0.01 && (
          <g>
            <rect x={RC.sep - 34} y={rY(SEP26.v * smooth(sep))} width={68} height={RC.y0 - rY(SEP26.v * smooth(sep))} rx={6} fill={WHITE_SET} />
            <line x1={RC.sep} x2={RC.sep} y1={rY(SEP26.v + SEP26.err)} y2={rY(SEP26.v - SEP26.err)} stroke="#0b1020" strokeWidth={3} opacity={span(sep, 0.9, 1)} />
            <Txt x={RC.sep} y={RC.y0 + 30} size={22} color={INK} weight={700}>
              Sep 2026
            </Txt>
            <Txt x={RC.sep} y={rY(SEP26.v) - 18} size={36} color={INK} weight={800} opacity={span(sep, 0.6, 1)}>
              54.8%
            </Txt>
            <Txt x={RC.sep} y={rY(SEP26.v) - 58} size={22} color={DIM} weight={600} opacity={span(sep, 0.8, 1)}>
              best listed: 54.80 ± 1.94
            </Txt>
          </g>
        )}
      </g>,
    );
    out.push(
      <Txt key="record" x={RC.ax + 14} y={lerp(110, 80, smooth(g(sc.floor)))} size={lerp(40, 30, smooth(g(sc.floor)))} color={INK} anchor="start" weight={800} opacity={g(sc.record) * (1 - l6Out)}>
        the public record
      </Txt>,
    );
    const nf = g(sc.notForever) * (1 - l6Out);
    if (nf > 0.01) {
      const x = 800;
      const y = 250;
      out.push(
        <g key="nf" opacity={nf}>
          <path d={`M${x - 30},${y + 46} V${y + 6} A30,24 0 0 1 ${x + 30},${y + 6} V${y + 46} Z`} fill="#161b24" stroke={GREY} strokeWidth={3} />
          <Txt x={x} y={y + 86} size={30} color={INK} weight={800}>
            not forever
          </Txt>
        </g>,
      );
    }
  }

  // --- L7: the sieve ran once; the audit; HLE-Rolling ---------------------------------------------------------------
  if (frozen > 0.01 && l7Out < 0.99) {
    const o = frozen * (1 - l7Out);
    const rise = g(sc.rise);
    // later models growing past the frozen filter
    [0, 1, 2].forEach((k) => {
      const u = smooth(stag(rise, k, 3, 1.2));
      if (u <= 0) return;
      const x = 230 + k * 100;
      const r = 16 + k * 7;
      const y = lerp(470, 196, u);
      out.push(<ModelOrb key={`lm${k}`} id={ID} x={x} y={y} r={r} opacity={o * clamp(u * 3)} />);
    });
    out.push(
      <Txt key="once" x={330} y={134} size={30} color={INK} weight={800} opacity={o}>
        the sieve ran once
      </Txt>,
      <Txt key="jan" x={330} y={96} size={24} color={DIM} weight={700} opacity={o}>
        January 2025
      </Txt>,
      <Txt key="later" x={330} y={488} size={24} color={VIOLET} weight={700} opacity={o * span(rise, 0.2, 0.5)}>
        later models
      </Txt>,
    );
    const nr = g(sc.noRefilter) * (1 - l7Out);
    if (nr > 0.01) {
      const cx = 560;
      const cy = 260;
      out.push(
        <g key="nr" opacity={nr}>
          <path d={`M${cx + 26},${cy - 16} A30,30 0 1 0 ${cx + 30},${cy + 8}`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${cx + 18},${cy - 28} l10,13 l-15,4`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <CrossMark x={cx} y={cy} s={0.7} width={5} />
          <Txt x={cx} y={cy + 66} size={24} color={INK} weight={700}>
            can&apos;t re-filter
          </Txt>
        </g>,
      );
    }
    // the block of chemistry and biology questions
    const au = g(sc.audit) * (1 - l7Out);
    if (au > 0.01) {
      const wr = g(sc.wrong);
      const ro = smooth(g(sc.rolling));
      const dots: JSX.Element[] = [];
      for (let i = 0; i < 100; i++) {
        const x = CHEM.x0 + (i % 10) * CHEM.d;
        const y = CHEM.y0 + Math.floor(i / 10) * CHEM.d;
        const isW = WRONG.has(i) && wr * 1.2 - (i % 10) / 10 > 0;
        const col = isW ? (ro > 0.5 ? GREEN_LIT : RED) : ro > 0.5 ? GREEN_LIT : '#f1f5f9';
        dots.push(<circle key={i} cx={x + (isW ? ro * 0 : 0)} cy={y} r={9} fill={col} opacity={au * (isW && ro > 0.01 && ro < 0.5 ? 1 - ro * 2 : 1)} />);
      }
      const mx = lerp(1200, CHEM.x0 + 4.5 * CHEM.d + 40, smooth(au));
      out.push(
        <g key="chem">
          <rect x={CHEM.x0 - 24} y={CHEM.y0 - 24} width={10 * CHEM.d + 21} height={10 * CHEM.d + 21} rx={14} fill="#1e293b" fillOpacity={0.5} stroke={ro > 0.5 ? GREEN_LIT : GREY} strokeWidth={2.5} opacity={au} />
          {dots}
          <Txt x={CHEM.x0 + 4.5 * CHEM.d} y={CHEM.y0 - 40} size={26} color={INK} weight={700} opacity={au * (1 - ro) * (1 - g(sc.chemL))}>
            an outside audit
          </Txt>
          <Txt x={CHEM.x0 + 4.5 * CHEM.d} y={CHEM.y0 - 40} size={26} color={INK} weight={700} opacity={au * (1 - ro) * g(sc.chemL)}>
            text-only chemistry and biology
          </Txt>
          <Txt x={CHEM.x0 + 4.5 * CHEM.d} y={CHEM.y0 - 40} size={32} color={GREEN_LIT} weight={800} opacity={au * ro}>
            HLE-Rolling: refreshed
          </Txt>
          <Txt x={CHEM.x0 + 4.5 * CHEM.d} y={CHEM.y0 + 10 * CHEM.d + 30} size={30} color={RED_LIT} weight={800} opacity={clamp(wr * 3) * (1 - l7Out) * (1 - ro)}>
            about 29% likely wrong
          </Txt>
          <Txt x={CHEM.x0 + 4.5 * CHEM.d} y={CHEM.y0 + 10 * CHEM.d + 62} size={24} color={INK} weight={700} opacity={g(sc.own18) * (1 - l7Out) * (1 - ro)}>
            the authors’ own check: about 18%
          </Txt>
          <Txt x={CHEM.x0 + 4.5 * CHEM.d} y={CHEM.y0 + 10 * CHEM.d + 30} size={26} color={GREEN_LIT} weight={700} opacity={au * ro}>
            some easy questions replaced
          </Txt>
          {ro < 0.99 && <Magnifier x={mx} y={CHEM.y0 + 4 * CHEM.d} s={2} color={INK} opacity={au * (1 - ro)} />}
        </g>,
      );
    }
  }

  // --- L8: a filter with a half-life; keep the sieve running ---------------------------------------------------------
  if (center > 0.01) {
    const fw = g(sc.filterW);
    out.push(
      <Txt key="filter" x={340} y={262} size={40} anchor="end" color={GREEN_LIT} weight={800} opacity={fw * (1 - g(sc.running))}>
        a filter
      </Txt>,
    );
    const dc = g(sc.decay);
    if (dc > 0.01) {
      const run = g(sc.running);
      const x0 = 380;
      const x1 = 900;
      const yTop = 110;
      const yBot = 180;
      const pts: string[] = [];
      for (let k = 0; k <= 40; k++) {
        const u = k / 40;
        if (u > dc) break;
        pts.push(`${(x0 + u * (x1 - x0)).toFixed(1)},${(yBot - (yBot - yTop) * Math.pow(0.5, u * 3)).toFixed(1)}`);
      }
      out.push(
        <g key="decay" opacity={1 - run}>
          {pts.length > 1 && <path d={`M${pts.join(' L')}`} fill="none" stroke={GREY} strokeWidth={4} strokeLinecap="round" />}
          {[1, 2, 3].map((k) => (
            <g key={k} opacity={clamp(dc * 3 - (k - 1) * 0.9)}>
              <line x1={x0 + (k / 3) * (x1 - x0)} x2={x0 + (k / 3) * (x1 - x0)} y1={yBot + 4} y2={yBot + 16} stroke={GREY} strokeWidth={3} />
              <Txt x={x0 + (k / 3) * (x1 - x0)} y={yBot + 42} size={22} color={DIM} weight={700}>
                {`G${k}`}
              </Txt>
            </g>
          ))}
          <Txt x={x0 - 14} y={yTop + 16} size={26} color={INK} anchor="end" weight={700}>
            half-life
          </Txt>
        </g>,
      );
    }
    // fresh questions flowing through the running sieve
    const fl = g(sc.flow);
    if (fl > 0) {
      const T = fl * (voice.duration - voice.on(8, 'durable') + 0.2);
      const dots: JSX.Element[] = [];
      for (let k = 0; k < 64; k++) {
        const t0 = k * 0.24;
        const u = (T - t0) / 2.2;
        if (u <= 0 || u >= 1) continue;
        const kept = (k * 7) % 3 !== 0;
        const lane = ((k * 37) % 9) - 4;
        let x = 640 + lane * 40;
        let y = lerp(130, 250, smooth(clamp(u / 0.5)));
        if (u > 0.5) {
          const b = (u - 0.5) / 0.5;
          if (kept) {
            y = lerp(250, 420, b);
          } else {
            x = x + b * (lane >= 0 ? 260 : -260);
            y = 250 - Math.sin(b * Math.PI) * 70 + b * 40;
          }
        }
        dots.push(<QDot key={k} id={ID} x={x} y={y} r={8} opacity={clamp(u * 6) * clamp((1 - u) * 6)} />);
      }
      const ru = g(sc.running);
      out.push(
        <ModelOrb key="today" id={ID} x={640} y={84} r={26} opacity={ru} />,
        <Txt key="todayL" x={690} y={93} size={24} color={VIOLET} anchor="start" weight={700} opacity={ru}>
          today&apos;s models
        </Txt>,
      );
      out.push(<g key="flow">{dots}</g>);
      out.push(
        <Txt key="keep" x={640} y={474} size={34} color={GREEN_LIT} weight={800} opacity={g(sc.running)}>
          keep the sieve running
        </Txt>,
      );
    }
    const nx = smooth(g(sc.next));
    if (nx > 0.01) {
      const x = lerp(1320, 1090, nx);
      out.push(
        <g key="next" opacity={nx}>
          <path d={`M${x - 104},${300} H${x + 70} L${x + 102},${334} L${x + 70},${368} H${x - 104} Z`} fill={GREEN} fillOpacity={0.18} stroke={GREEN_LIT} strokeWidth={3} strokeLinejoin="round" />
          <Txt x={x - 14} y={344} size={30} color={INK} weight={800}>
            next: design
          </Txt>
          <line x1={x - 40} x2={x - 40} y1={368} y2={470} stroke={GREEN_LIT} strokeWidth={4} />
        </g>,
      );
    }
  }

  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <radialGradient id={`${ID}-violet`} cx="0.36" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#ede9fe" />
          <stop offset="0.45" stopColor={VIOLET} />
          <stop offset="1" stopColor="#3b2a6b" />
        </radialGradient>
      </defs>
      {out}
    </g>
  );
}

export const vizScene = () => scene;
