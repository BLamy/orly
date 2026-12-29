// Test-Time Compute, chapter 5: two reported results on cards, then one compute chart where a small model with a
// checker beats a ten-times-dearer big one (90% for 8 units against 75% for 10), and compute per answer becomes a dial.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-5.voice.json';
import {
  BIG,
  Bead,
  CRIMSON_LIT,
  CastDefs,
  Coins,
  DIM,
  GOLD,
  GREYB,
  INK,
  Lens,
  M,
  RIGHT_LIT,
  SOFT,
  SUITE_P,
  T,
  Ticket,
  VOTE,
  bump,
  clamp01,
  heat,
  lerp,
  smooth,
  stag,
  ui,
  voteSweep,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-test-time-5';

// ── our toy: the same 300 problems; big = right if any of 3 small tries is ──
const P = SUITE_P;
const PB = P.map((p) => 1 - (1 - p) ** 3);
const NS = [1, 2, 4, 8, 16, 32, 64, 128];
const passN = (probs: number[], N: number) => probs.reduce((a, p) => a + (1 - (1 - p) ** N), 0) / M;
const SMALL = NS.map((n) => ({ cost: n, acc: passN(P, n) })); // 49.7% … 89.7% at 8 … 100%
const BIGC = NS.map((n) => ({ cost: n * 10, acc: passN(PB, n) })); // 74.6% at 10 … 1,280 units
const VOTE_C = voteSweep().CURVE.map((c) => ({ cost: c.n, acc: c.vote })); // the voting plateau from chapter 2

// ── the compute chart ──────────────────────────────────────────────────────
const CX0 = 170;
const CX1 = 980;
const CB = 450;
const CT = 112;
const LOGMAX = Math.log10(1280);
const xs = (cost: number) => CX0 + (Math.log10(cost) / LOGMAX) * (CX1 - CX0);
const ys = (v: number) => CB - v * (CB - CT);
type Pt = { x: number; y: number };
const ptsOf = (c: { cost: number; acc: number }[]) => c.map((p) => ({ x: xs(p.cost), y: ys(p.acc) }));
const SMALL_P = ptsOf(SMALL);
const BIG_P = ptsOf(BIGC);
const VOTE_P = ptsOf(VOTE_C);
function partial(pts: Pt[], f: number) {
  if (f <= 0) return '';
  const n = Math.floor(f);
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 1; i <= Math.min(n, pts.length - 1); i++) d += `L${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)}`;
  if (n < pts.length - 1) {
    const u = f - n;
    d += `L${lerp(pts[n].x, pts[n + 1].x, u).toFixed(1)},${lerp(pts[n].y, pts[n + 1].y, u).toFixed(1)}`;
  }
  return d;
}

// ── the reported cards ─────────────────────────────────────────────────────
const CARD_W = 370;
const CARD_H = 340;
const CARD_Y = 104;
const cardX2 = [245, 665]; // two cards, centred
const cardX3 = [55, 455, 855]; // three cards
const LOG300 = Math.log10(300);
const cpx = (x: number, n: number) => x + 50 + (Math.log10(n) / LOG300) * 290;
const cpy = (v: number) => CARD_Y + 256 - v * 160;

// ── the closing dial ───────────────────────────────────────────────────────
const IDEAS = [
  { key: 'ticket', name: 'one ticket', ang: 200 },
  { key: 'pass', name: 'pass at N', ang: 236 },
  { key: 'vote', name: 'vote', ang: 270 },
  { key: 'judge', name: 'process judge', ang: 304 },
  { key: 'search', name: 'search', ang: 340 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 · the toys leave, the reported cards arrive
  const toysIn = ch('toysIn');
  tl.tween(toysIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const toyStamp = ch('toyStamp');
  tl.tween(toyStamp, 1, { at: voice.on(0, 'toy'), dur: 0.5, ease: ease.pop });
  const toysOut = ch('toysOut');
  tl.tween(toysOut, 1, { at: voice.on(0, 'two published'), dur: 1.0, ease: ease.move });
  const cardsIn = ch('cardsIn');
  tl.tween(cardsIn, 1, { at: voice.on(0, 'two published') + 0.2, dur: 1.1, ease: ease.move });
  const repStamp = ch('repStamp');
  tl.tween(repStamp, 1, { at: voice.on(0, 'reported'), dur: 0.5, ease: ease.pop });

  // line 1 · the reported numbers
  const c1T = ch('c1T');
  tl.tween(c1T, 1, { at: voice.on(1, 'Self-consistency') - 0.1, dur: 0.5, ease: ease.enter });
  const c2T = ch('c2T');
  tl.tween(c2T, 1, { at: voice.on(1, 'repeated sampling') - 0.1, dur: 0.5, ease: ease.enter });
  const c1Sub = ch('c1Sub');
  tl.tween(c1Sub, 1, { at: voice.on(1, 'five hundred'), dur: 0.5, ease: ease.enter });
  const c1a = ch('c1a');
  tl.tween(c1a, 1, { at: voice.on(1, 'fifty six'), dur: 0.5, ease: ease.pop });
  const c1Line = ch('c1Line');
  tl.tween(c1Line, 1, { at: voice.on(1, 'seventy four') - 0.1, dur: 0.8, ease: ease.draw });
  const c1n = ch('c1n');
  tl.tween(c1n, 1, { at: voice.on(1, 'forty sampled'), dur: 0.5, ease: ease.enter });
  const c2Sub = ch('c2Sub');
  tl.tween(c2Sub, 1, { at: voice.on(1, 'software'), dur: 0.5, ease: ease.enter });
  const c2a = ch('c2a');
  tl.tween(c2a, 1, { at: voice.on(1, 'sixteen'), dur: 0.5, ease: ease.pop });
  const c2Line = ch('c2Line');
  tl.tween(c2Line, 1, { at: voice.on(1, 'fifty six#2') - 0.1, dur: 0.8, ease: ease.draw });
  const c2n = ch('c2n');
  tl.tween(c2n, 1, { at: voice.on(1, 'two hundred'), dur: 0.5, ease: ease.enter });

  // line 2 · straight on a log axis; voting levels off; o1
  const logU = ch('logU');
  tl.tween(logU, 1, { at: voice.on(2, 'Coverage'), dur: 0.8, ease: ease.move });
  const levelU = ch('levelU');
  tl.tween(levelU, 1, { at: voice.on(2, 'Voting'), dur: 0.9, ease: ease.draw });
  const threeU = ch('threeU');
  tl.tween(threeU, 1, { at: voice.on(2, 'OpenAI') - 0.1, dur: 1.0, ease: ease.move });
  const o1T = ch('o1T');
  tl.tween(o1T, 1, { at: voice.on(2, 'o1') - 0.1, dur: 0.4, ease: ease.pop });
  const o1Line = ch('o1Line');
  tl.tween(o1Line, 1, { at: voice.on(2, 'improving'), dur: 1.0, ease: ease.draw });

  // line 3 · our toy: big and small
  const cardsOut = ch('cardsOut');
  tl.tween(cardsOut, 1, { at: voice.on(3, 'economic'), dur: 1.0, ease: ease.move });
  const bigIn = ch('bigIn');
  tl.tween(bigIn, 1, { at: voice.on(3, 'big model'), dur: 0.6, ease: ease.enter });
  const merge = ch('merge');
  tl.tween(merge, 1, { at: voice.on(3, 'any of three'), dur: 1.2, ease: ease.move });
  const tenU = ch('tenU');
  tl.tween(tenU, 1, { at: voice.on(3, 'ten units'), dur: 0.7, ease: ease.move });
  const smallIn = ch('smallIn');
  tl.tween(smallIn, 1, { at: voice.on(3, 'small one'), dur: 0.6, ease: ease.enter });
  const oneU = ch('oneU');
  tl.tween(oneU, 1, { at: voice.on(3, 'one unit'), dur: 0.5, ease: ease.pop });
  const axisU = ch('axisU');
  tl.tween(axisU, 1, { at: voice.on(3, 'our toy'), dur: 1.2, ease: ease.draw });
  const axisLbl = ch('axisLbl');
  tl.tween(axisLbl, 1, { at: voice.on(3, 'compute per answer'), dur: 0.5, ease: ease.enter });

  // line 4 · the big model
  const bigDot = ch('bigDot');
  tl.tween(bigDot, 1, { at: voice.on(4, 'big model'), dur: 0.5, ease: ease.pop });
  const b75 = ch('b75');
  tl.tween(b75, 1, { at: voice.on(4, 'seventy five'), dur: 0.5, ease: ease.enter });
  const bigF = ch('bigF');
  tl.tween(bigF, 7, { at: voice.on(4, 'more samples'), dur: voice.on(4, 'over a thousand') - voice.on(4, 'more samples'), ease: ease.move });
  const b1280 = ch('b1280');
  tl.tween(b1280, 1, { at: voice.on(4, 'over a thousand'), dur: 0.5, ease: ease.enter });
  const b1280Out = ch('b1280Out');
  tl.tween(b1280Out, 1, { at: voice.on(5, 'budget') - 0.4, dur: 0.5, ease: ease.move });

  // line 5 · the small model with a checker
  const smallF = ch('smallF');
  tl.tween(smallF, 7, { at: voice.on(5, 'small model'), dur: voice.on(5, 'budget') - voice.on(5, 'small model'), ease: ease.move });
  const smallLbl = ch('smallLbl');
  tl.tween(smallLbl, 1, { at: voice.on(5, 'verifier'), dur: 0.5, ease: ease.enter });
  const budget = ch('budget');
  tl.tween(budget, 1, { at: voice.on(5, 'budget'), dur: 0.9, ease: ease.draw });
  const bigPulse = ch('bigPulse');
  tl.tween(bigPulse, 1, { at: voice.on(5, 'seventy five'), dur: 1.0, ease: ease.linear });
  const tix = ch('tix');
  tl.tween(tix, 1, { at: voice.on(5, 'eight lottery'), dur: 0.9, ease: ease.move });
  const cash = ch('cash');
  tl.tween(cash, 1, { at: voice.on(5, 'cashed'), dur: 0.7, ease: ease.move });
  const s90 = ch('s90');
  tl.tween(s90, 1, { at: voice.on(5, 'ninety'), dur: 0.5, ease: ease.pop });
  const less = ch('less');
  tl.tween(less, 1, { at: voice.on(5, 'less money'), dur: 0.5, ease: ease.enter });

  // line 6 · caveats
  const noCheck = ch('noCheck');
  tl.tween(noCheck, 1, { at: voice.on(6, 'verify') - 0.1, dur: 1.4, ease: ease.move });
  const plateauLbl = ch('plateauLbl');
  tl.tween(plateauLbl, 1, { at: voice.on(6, 'voting plateau') - 0.1, dur: 0.5, ease: ease.enter });
  const once = ch('once');
  tl.tween(once, 1, { at: voice.on(6, 'pay for') - 0.1, dur: 0.6, ease: ease.pop });
  const meter = ch('meter');
  tl.tween(meter, 1, { at: voice.on(6, 'but you pay'), dur: voice.end(6) + 0.8 - voice.on(6, 'but you pay'), ease: ease.linear });
  const billLbl = ch('billLbl');
  tl.tween(billLbl, 1, { at: voice.on(6, 'every single'), dur: 0.5, ease: ease.enter });

  // line 7 · both dials; where it pays
  const chartOut = ch('chartOut');
  tl.tween(chartOut, 1, { at: voice.on(7, 'reinforcement') - 0.6, dur: 0.6, ease: ease.move });
  const dialA = ch('dialA');
  tl.tween(dialA, 1, { at: voice.on(7, 'reinforcement'), dur: 0.8, ease: ease.move });
  const dialB = ch('dialB');
  tl.tween(dialB, 1, { at: voice.on(7, 'extra thinking'), dur: 0.8, ease: ease.move });
  const diffU = ch('diffU');
  tl.tween(diffU, 1, { at: voice.on(7, 'pays most'), dur: 0.7, ease: ease.move });
  const bandU = ch('bandU');
  tl.tween(bandU, 1, { at: voice.on(7, 'medium-hard'), dur: 0.6, ease: ease.pop });
  const hardU = ch('hardU');
  tl.tween(hardU, 1, { at: voice.on(7, 'bigger model'), dur: 0.5, ease: ease.pop });

  // line 8 · the dial
  const finale = ch('finale');
  tl.tween(finale, 1, { at: voice.on(8, 'journey') - 0.2, dur: 1.4, ease: ease.move });
  const ideas = ch('ideas');
  const at = [voice.on(8, 'lottery'), voice.on(8, 'pass at'), voice.on(8, 'vote'), voice.on(8, 'process judge'), voice.on(8, 'search')];
  at.forEach((t0, i) => tl.tween(ideas, i + 1, { at: t0 - 0.1, dur: 0.6, ease: ease.pop }));
  const turn = ch('turn');
  tl.tween(turn, 1, { at: voice.on(8, 'dial') - 0.1, dur: 1.4, ease: ease.move });
  const dialLbl = ch('dialLbl');
  tl.tween(dialLbl, 1, { at: voice.on(8, 'compute per answer'), dur: 0.6, ease: ease.enter });

  return {
    tl,
    life,
    toysIn,
    toyStamp,
    toysOut,
    cardsIn,
    repStamp,
    c1T,
    c2T,
    o1T,
    c1Sub,
    c1a,
    c1Line,
    c1n,
    c2Sub,
    c2a,
    c2Line,
    c2n,
    logU,
    levelU,
    threeU,
    o1Line,
    cardsOut,
    bigIn,
    merge,
    tenU,
    smallIn,
    oneU,
    axisU,
    axisLbl,
    bigDot,
    b75,
    bigF,
    b1280,
    b1280Out,
    smallF,
    smallLbl,
    budget,
    bigPulse,
    tix,
    cash,
    s90,
    less,
    noCheck,
    plateauLbl,
    once,
    meter,
    billLbl,
    chartOut,
    dialA,
    dialB,
    diffU,
    bandU,
    hardU,
    finale,
    ideas,
    turn,
    dialLbl,
  };
}
const scene = buildScene();
type Sc = typeof scene;
type Num = { [K in keyof Sc]: Sc[K] extends ChannelRef<number> ? K : never }[keyof Sc];

/** a small isometric block: a model */
function Block({ x, y, s, c, o = 1 }: { x: number; y: number; s: number; c: string; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <path d="M-40,-18L0,-38L40,-18L40,28L0,48L-40,28Z" fill={c} fillOpacity={0.35} stroke={c} strokeWidth={2.5 / s} />
      <path d="M-40,-18L0,-38L40,-18L0,2Z" fill={c} fillOpacity={0.55} />
      <path d="M0,2V48" stroke={c} strokeWidth={2 / s} opacity={0.8} />
    </g>
  );
}

/** a semicircular gauge; `a` 0..1 is the needle */
function Dial({ x, y, r, a, c, o = 1 }: { x: number; y: number; r: number; a: number; c: string; o?: number }) {
  if (o <= 0.01) return null;
  const arc = (r0: number) => `M${x - r0},${y}A${r0},${r0} 0 0 1 ${x + r0},${y}`;
  const na = Math.PI * (1 + clamp01(a));
  const ticks: ReactNode[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = Math.PI * (1 + i / 10);
    ticks.push(<line key={i} x1={x + Math.cos(t) * r * 0.86} y1={y + Math.sin(t) * r * 0.86} x2={x + Math.cos(t) * r * 0.96} y2={y + Math.sin(t) * r * 0.96} stroke={SOFT} strokeWidth={i % 5 === 0 ? 3 : 1.6} opacity={0.6} />);
  }
  return (
    <g opacity={o}>
      <path d={`${arc(r)}Z`} fill="#161a24" />
      <path d={arc(r)} fill="none" stroke={c} strokeWidth={Math.max(4, r * 0.06)} strokeLinecap="round" opacity={0.9} />
      <path d={arc(r * 0.78)} fill="none" stroke={c} strokeWidth={r * 0.12} opacity={0.12} />
      {ticks}
      <line x1={x} y1={y} x2={x + Math.cos(na) * r * 0.8} y2={y + Math.sin(na) * r * 0.8} stroke={INK} strokeWidth={Math.max(3, r * 0.035)} strokeLinecap="round" />
      <circle cx={x} cy={y} r={Math.max(6, r * 0.07)} fill={c} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (k: Num) => s.get(scene[k] as ChannelRef<number>);
  const life = v('life');

  // cards: two centred, then three
  const three = smooth(v('threeU'));
  const cardsO = smooth(v('cardsIn')) * (1 - smooth(v('cardsOut')));
  const cardsDy = -60 * smooth(v('cardsOut'));
  const cx1 = lerp(cardX2[0], cardX3[0], three);
  const cx2 = lerp(cardX2[1], cardX3[1], three);
  const cx3 = lerp(1300, cardX3[2], three);
  const slideIn = (1 - smooth(v('cardsIn'))) * 400;
  const bob = (i: number) => 4 * Math.sin(life * Math.PI * 2 * 22 + i * 1.7);
  const subO = 1 - three;

  // chart
  const chartO = 1 - smooth(v('chartOut'));
  const axisU = v('axisU');
  const bigF = v('bigF');
  const smallF = v('smallF');
  const noCheck = smooth(v('noCheck'));
  // the small curve without its checker sinks onto the voting plateau
  const smallPts = SMALL_P.map((p, i) => ({ x: p.x, y: lerp(p.y, VOTE_P[i].y, noCheck) }));
  const smallCol = noCheck > 0.5 ? VOTE : RIGHT_LIT;

  // right column (models)
  const merge = smooth(v('merge'));
  const colO = smooth(v('bigIn')) * chartO;

  // finale
  const fin = smooth(v('finale'));
  const dialBx = lerp(860, 640, fin);
  const dialBy = lerp(300, 420, fin);
  const dialBr = lerp(130, 200, fin);
  const needle = lerp(0.35 + 0.05 * Math.sin(life * Math.PI * 2 * 9), 0.92, smooth(v('turn')));

  return (
    <g>
      <CastDefs uid={UID} />
      <ellipse cx={640} cy={330} rx={560} ry={300} fill={`url(#${UID}-glow)`} opacity={0.16} />

      {/* ── line 0: the toys, stamped and sent off ── */}
      {v('toysOut') < 1 && (
        <g opacity={v('toysIn') * (1 - smooth(v('toysOut')))} transform={`translate(${-500 * smooth(v('toysOut'))},0)`}>
          {/* a small reasoning tree */}
          <g transform="translate(440,290)">
            {[0, 1, 2].map((a) => {
              const t0 = -Math.PI / 2 + (a * Math.PI * 2) / 3 + life * 0.6;
              return (
                <g key={a}>
                  <line x1={0} y1={0} x2={Math.cos(t0) * 60} y2={Math.sin(t0) * 60} stroke={a === 0 ? RIGHT_LIT : GREYB} strokeWidth={3} />
                  {[-1, 0, 1].map((b) => {
                    const t1 = t0 + b * 0.5;
                    return (
                      <g key={b}>
                        <line x1={Math.cos(t0) * 60} y1={Math.sin(t0) * 60} x2={Math.cos(t1) * 120} y2={Math.sin(t1) * 120} stroke={a === 0 && b === 0 ? RIGHT_LIT : '#6f7f9e'} strokeWidth={2} />
                        <circle cx={Math.cos(t1) * 120} cy={Math.sin(t1) * 120} r={5} fill="#8fa0c2" />
                      </g>
                    );
                  })}
                  <Bead uid={UID} x={Math.cos(t0) * 60} y={Math.sin(t0) * 60} r={10} state={a === 0 ? 'ok' : 'grey'} />
                </g>
              );
            })}
            <Bead uid={UID} x={0} y={0} r={16} state="ok" />
          </g>
          {/* a pool of chains */}
          <g transform="translate(760,200)">
            {[0, 1, 2, 3, 4, 5].map((r) => {
              const brk = [-1, 2, -1, 1, 3, 0][r];
              return (
                <g key={r}>
                  <line x1={0} y1={r * 36} x2={4 * 40} y2={r * 36} stroke={GREYB} strokeWidth={2} />
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Bead key={i} uid={UID} x={i * 40} y={r * 36 + 2 * Math.sin(life * 60 + r)} r={13} state={brk < 0 || i < brk ? 'ok' : i === brk ? 'bad' : 'grey'} />
                  ))}
                </g>
              );
            })}
          </g>
          <g opacity={v('toyStamp')} transform={`translate(640,470) rotate(-6) scale(${lerp(1.6, 1, v('toyStamp'))})`}>
            <rect x={-90} y={-36} width={180} height={64} rx={10} fill="none" stroke={CRIMSON_LIT} strokeWidth={4} />
            <text x={0} y={14} fontSize={44} fontWeight={800} fontFamily={ui} fill={CRIMSON_LIT} textAnchor="middle" letterSpacing={6}>
              TOY
            </text>
          </g>
        </g>
      )}

      {/* ── lines 0–2: the reported cards ── */}
      {cardsO > 0.01 && (
        <g opacity={cardsO} transform={`translate(${slideIn},${cardsDy})`}>
          {[
            {
              x: cx1,
              title: 'self-consistency',
              tU: v('c1T'),
              sub: 'PaLM-540B: 540 billion parameters',
              subU: v('c1Sub'),
              from: 0.565,
              to: 0.744,
              n: 40,
              fromL: '56.5%',
              toL: '74.4%',
              nL: '40 paths',
              aU: v('c1a'),
              lineU: v('c1Line'),
              nU: v('c1n'),
              col: VOTE,
              src: 'Wang et al.',
            },
            {
              x: cx2,
              title: 'repeated sampling',
              tU: v('c2T'),
              sub: 'software patch coverage',
              subU: v('c2Sub'),
              from: 0.159,
              to: 0.56,
              n: 250,
              fromL: '15.9%',
              toL: '56%',
              nL: '250 samples',
              aU: v('c2a'),
              lineU: v('c2Line'),
              nU: v('c2n'),
              col: RIGHT_LIT,
              src: 'Brown et al.',
            },
          ].map((c, i) => {
            const x0 = cpx(c.x, 1);
            const x1 = cpx(c.x, c.n);
            const y0 = cpy(c.from);
            const y1 = cpy(c.to);
            return (
              <g key={i} transform={`translate(0,${bob(i)})`}>
                <rect x={c.x} y={CARD_Y} width={CARD_W} height={CARD_H} rx={18} fill="#171b26" stroke={SOFT} strokeOpacity={0.25} strokeWidth={2} />
                <T x={c.x + 24} y={CARD_Y + 44} s={30} a="start" w={700} o={c.tU}>
                  {c.title}
                </T>
                <T x={c.x + 24} y={CARD_Y + 76} s={22} a="start" c={DIM} o={c.subU * subO}>
                  {c.sub}
                </T>
                {/* axis */}
                <line x1={cpx(c.x, 1) - 8} y1={cpy(0)} x2={c.x + CARD_W - 20} y2={cpy(0)} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
                {c.aU > 0.01 && (
                  <g>
                    <circle cx={x0} cy={y0} r={7} fill={c.col} opacity={c.aU} />
                    <T x={x0 - 6} y={y0 - 16} s={30} a="start" c={c.col} o={c.aU} w={700}>
                      {c.fromL}
                    </T>
                    <T x={x0} y={cpy(0) + 28} s={22} c={SOFT} o={c.aU * subO}>
                      1
                    </T>
                  </g>
                )}
                {c.lineU > 0.01 && (
                  <g>
                    <line x1={x0} y1={y0} x2={lerp(x0, x1, c.lineU)} y2={lerp(y0, y1, c.lineU)} stroke={c.col} strokeWidth={5} strokeLinecap="round" />
                    <circle cx={x1} cy={y1} r={7} fill={c.col} opacity={smooth((c.lineU - 0.8) * 5)} />
                    <T x={x1 + 8} y={y1 - 18} s={30} a="end" c={c.col} o={smooth((c.lineU - 0.6) / 0.4)} w={700}>
                      {c.toL}
                    </T>
                  </g>
                )}
                <T x={i === 1 ? x1 + 14 : x1} y={cpy(0) + 28} s={22} c={SOFT} a={i === 1 ? 'end' : 'middle'} o={c.nU}>
                  {c.nL}
                </T>
                {/* the reported stamp */}
                <g opacity={v('repStamp')} transform={`translate(${c.x + CARD_W - 24},${CARD_Y + CARD_H - 18}) rotate(-3)`}>
                  <text x={0} y={0} fontSize={22} fontWeight={800} fontFamily={ui} fill={CRIMSON_LIT} textAnchor="end">
                    {`reported · ${c.src}`}
                  </text>
                </g>
                {/* line 2 */}
                {i === 1 && v('logU') > 0.01 && (
                  <g opacity={v('logU')}>
                    {[1, 10, 100].map((n) => (
                      <line key={n} x1={cpx(c.x, n)} y1={cpy(0) - 6} x2={cpx(c.x, n)} y2={cpy(0) + 6} stroke={SOFT} strokeWidth={2} />
                    ))}
                    <T x={cpx(c.x, 10)} y={cpy(0) + 28} s={22} c={SOFT} o={subO}>
                      10
                    </T>
                    <T x={c.x + CARD_W / 2} y={CARD_Y + CARD_H + 40} s={26} c={RIGHT_LIT}>
                      coverage: straight on a log axis
                    </T>
                    <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={RIGHT_LIT} strokeWidth={14} strokeLinecap="round" opacity={0.18 * bump(v('logU'))} />
                  </g>
                )}
                {i === 0 && v('levelU') > 0.01 && (
                  <g>
                    <line x1={x1} y1={y1} x2={lerp(x1, c.x + CARD_W - 24, v('levelU'))} y2={y1} stroke={VOTE} strokeWidth={4} strokeDasharray="8 7" opacity={0.85} />
                    <T x={c.x + CARD_W / 2} y={CARD_Y + CARD_H + 40} s={26} c={VOTE} o={v('levelU')}>
                      voting: levels off
                    </T>
                  </g>
                )}
              </g>
            );
          })}
          {/* the o1 card: no numbers */}
          {three > 0.01 && (
            <g transform={`translate(0,${bob(2)})`}>
              <rect x={cx3} y={CARD_Y} width={CARD_W} height={CARD_H} rx={18} fill="#171b26" stroke={SOFT} strokeOpacity={0.25} strokeWidth={2} />
              <T x={cx3 + 24} y={CARD_Y + 44} s={30} a="start" w={700} o={v('o1T')}>
                o1
              </T>

              <line x1={cx3 + 42} y1={cpy(0)} x2={cx3 + CARD_W - 20} y2={cpy(0)} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
              <T x={cx3 + CARD_W / 2} y={cpy(0) + 28} s={22} c={SOFT}>
                thinking time →
              </T>
              <text x={cx3 + CARD_W - 24} y={CARD_Y + CARD_H - 18} transform={`rotate(-3 ${cx3 + CARD_W - 24} ${CARD_Y + CARD_H - 18})`} fontSize={22} fontWeight={800} fontFamily={ui} fill={CRIMSON_LIT} textAnchor="end">
                a sketch, not data
              </text>
              <path
                d={(() => {
                  let d = '';
                  const n = 30;
                  for (let i = 0; i <= n * v('o1Line'); i++) {
                    const u = i / n;
                    d += `${i === 0 ? 'M' : 'L'}${(cx3 + 50 + u * 290).toFixed(1)},${cpy(0.25 + 0.5 * u).toFixed(1)}`;
                  }
                  return d;
                })()}
                fill="none"
                stroke={BIG}
                strokeWidth={5}
                strokeLinecap="round"
              />
              <T x={cx3 + CARD_W / 2} y={CARD_Y + CARD_H + 40} s={26} c={BIG} o={v('o1Line')}>
                better the longer it thinks
              </T>
            </g>
          )}
        </g>
      )}

      {/* ── lines 3–6: the compute chart ── */}
      {chartO > 0.01 && axisU > 0.01 && (
        <g opacity={chartO}>
          <line x1={CX0 - 14} y1={CB} x2={lerp(CX0 - 14, CX1 + 14, axisU)} y2={CB} stroke={SOFT} strokeWidth={2} strokeOpacity={0.7} />
          <line x1={CX0 - 14} y1={ys(1)} x2={lerp(CX0 - 14, CX1 + 14, axisU)} y2={ys(1)} stroke={SOFT} strokeOpacity={0.12} strokeWidth={1.5} />
          <line x1={CX0 - 14} y1={ys(0.5)} x2={lerp(CX0 - 14, CX1 + 14, axisU)} y2={ys(0.5)} stroke={SOFT} strokeOpacity={0.08} strokeWidth={1.5} />
          <T x={CX0 - 24} y={ys(1) + 8} s={24} c={DIM} a="end" o={axisU}>
            100%
          </T>
          <T x={CX0 - 24} y={ys(0.5) + 8} s={24} c={DIM} a="end" o={axisU}>
            50%
          </T>
          {[1, 10, 100, 1000].map((n) => (
            <g key={n} opacity={clamp01(axisU * 2 - 0.3)}>
              <line x1={xs(n)} y1={CB} x2={xs(n)} y2={CB + 8} stroke={SOFT} strokeWidth={2} />
              <T x={xs(n)} y={CB + 34} s={24} c={SOFT}>
                {n === 1000 ? '1,000' : String(n)}
              </T>
            </g>
          ))}
          <T x={(CX0 + CX1) / 2} y={CB + 68} s={26} c={DIM} o={v('axisLbl')}>
            compute per answer (units, log scale)
          </T>
        </g>
      )}
      {chartO > 0.01 && (
        <g opacity={chartO}>
          {/* the budget line */}
          {v('budget') > 0.01 && (
            <g>
              <line x1={xs(10)} y1={CB} x2={xs(10)} y2={lerp(CB, ys(1) - 10, v('budget'))} stroke={GOLD} strokeWidth={2.5} strokeDasharray="7 6" />
              <T x={xs(10)} y={ys(1) - 18} s={26} c={GOLD} o={v('budget')}>
                budget: 10 units
              </T>
            </g>
          )}
          {/* big model */}
          {v('bigDot') > 0.01 && (
            <g>
              <path d={partial(BIG_P, bigF)} fill="none" stroke={BIG} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
              {BIG_P.map((p, i) => (i <= bigF + 0.001 ? <circle key={i} cx={p.x} cy={p.y} r={i === 0 ? 10 + 6 * bump(v('bigPulse')) : 6} fill={BIG} opacity={i === 0 ? v('bigDot') : 1} /> : null))}
              <T x={BIG_P[0].x + 22} y={BIG_P[0].y + 40} s={30} a="start" c={BIG} o={v('b75') * (1 - noCheck)} w={700}>
                big model: 75% at 10 units
              </T>
              <T x={CX1} y={ys(1) - 18} s={26} a="end" c={BIG} o={v('b1280') * (1 - v('b1280Out'))}>
                near 100% at 128 × 10 = 1,280 units
              </T>
            </g>
          )}
          {/* small model with a checker, then without */}
          {smallF > 0 && (
            <g>
              <path d={partial(smallPts, smallF)} fill="none" stroke={smallCol} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
              {smallPts.map((p, i) => (i <= smallF + 0.001 ? <circle key={i} cx={p.x} cy={p.y} r={i === 3 ? 9 + 5 * bump(v('s90')) : 6} fill={smallCol} /> : null))}
              <T x={SMALL_P[0].x + 14} y={SMALL_P[0].y + 42} s={28} a="start" c={RIGHT_LIT} o={v('smallLbl') * (1 - noCheck)} w={700}>
                small model + checker
              </T>
              <g opacity={(1 - noCheck)}>
                <T x={SMALL_P[3].x - 20} y={SMALL_P[3].y - 16} s={30} a="end" c={RIGHT_LIT} o={v('s90')} w={800}>
                  90% at 8 units
                </T>
                <T x={710} y={ys(0.2)} s={28} c={SOFT} o={v('less')}>
                  8 units against 10: less money
                </T>
              </g>
              <T x={SMALL_P[4].x} y={VOTE_P[4].y + 44} s={28} c={VOTE} o={v('plateauLbl') * smooth(v('noCheck'))} w={700}>
                no checker: back to the voting plateau
              </T>
            </g>
          )}
          {/* eight tickets, cashed by the checker */}
          {v('tix') > 0.01 && noCheck < 1 && (
            <g opacity={1 - noCheck}>
              {Array.from({ length: 8 }, (_, i) => {
                const u = smooth(stag(v('tix'), i, 8, 3));
                const winner = i === 5;
                const lift = winner ? 26 * smooth(v('cash')) : 0;
                return (
                  <Ticket
                    key={i}
                    uid={UID}
                    x={lerp(SMALL_P[3].x, 560 + i * 54, u)}
                    y={lerp(SMALL_P[3].y, 332, u) - lift + 3 * Math.sin(life * 90 + i)}
                    w={46}
                    h={30}
                    rot={-8 + i * 2}
                    face={winner && v('cash') > 0.4 ? 'right' : 'back'}
                    from="back"
                    flip={winner ? clamp01(v('cash') * 1.6) : 1}
                    o={u}
                    glow={winner ? v('cash') : 0}
                  />
                );
              })}
              <Lens uid={UID} x={lerp(540, 830, smooth(v('cash')))} y={lerp(284, 296, smooth(v('cash'))) + 4 * Math.sin(life * Math.PI * 40)} r={30} o={smooth(v('tix'))} />
            </g>
          )}
          {noCheck > 0.01 && noCheck < 1 && <Lens uid={UID} x={830} y={296 - 180 * noCheck} r={30} o={1 - noCheck} />}
        </g>
      )}

      {/* ── the right column: the two models, then the two bills ── */}
      {colO > 0.01 && (
        <g opacity={colO}>
          {/* big: three small tries merged */}
          {merge < 1 &&
            [-1, 0, 1].map((k) => (
              <Block key={k} x={1130 + k * 44 * (1 - merge)} y={150 + Math.abs(k) * 8 * (1 - merge)} s={0.42 + 0.3 * merge} c={RIGHT_LIT} o={smooth(v('bigIn')) * (1 - merge)} />
            ))}
          <Block x={1130} y={150} s={0.9} c={BIG} o={merge} />
          <T x={1130} y={232} s={28} c={BIG} w={700} o={smooth(v('bigIn'))}>
            big model
          </T>
          <T x={1130} y={262} s={22} c={SOFT} o={merge * (1 - clamp01(smallF))}>
            right if any of
          </T>
          <T x={1130} y={288} s={22} c={SOFT} o={merge * (1 - clamp01(smallF))}>
            3 small tries is
          </T>
          <Coins uid={UID} x={1214} base={186} n={10 * smooth(v('tenU'))} t={4} rx={18} o={v('tenU')} />
          <T x={1214} y={128} s={24} c="#e0a070" o={v('tenU')} w={700}>
            10 units
          </T>
          <g opacity={v('once')}>
            <T x={1130} y={268} s={24} c={SOFT}>
              training: paid once
            </T>
          </g>
          {/* small */}
          <Block x={1130} y={372} s={0.5} c={RIGHT_LIT} o={smooth(v('smallIn'))} />
          <T x={1130} y={428} s={28} c={RIGHT_LIT} w={700} o={smooth(v('smallIn'))}>
            small model
          </T>
          <T x={1130} y={458} s={22} c={SOFT} o={v('oneU') * (1 - v('billLbl'))}>
            1 unit a sample
          </T>
          <Coins uid={UID} x={1200} base={392} n={1 + Math.floor(v('meter') * 14)} t={4} rx={16} o={v('oneU')} />
          <T x={1130} y={458} s={22} c={SOFT} o={v('billLbl')}>
            a bill on every query
          </T>
        </g>
      )}

      {/* ── line 7: two dials and where it pays ── */}
      {v('dialA') > 0.01 && (
        <g opacity={smooth(v('dialA')) * (1 - fin)}>
          <Dial x={420} y={300} r={130} a={0.4 + 0.04 * Math.sin(life * Math.PI * 2 * 7)} c={BIG} />
          <T x={420} y={350} s={30} c={BIG} w={700}>
            train-time compute
          </T>
          <T x={420} y={384} s={24} c={SOFT}>
            reinforcement learning
          </T>
        </g>
      )}
      {v('dialB') > 0.01 && (
        <g opacity={smooth(v('dialB'))}>
          <Dial x={dialBx} y={dialBy} r={dialBr} a={needle} c={RIGHT_LIT} />
          <T x={860} y={350} s={30} c={RIGHT_LIT} o={1 - fin} w={700}>
            test-time compute
          </T>
          <T x={860} y={384} s={24} c={SOFT} o={1 - fin}>
            extra thinking time
          </T>
        </g>
      )}
      {v('diffU') > 0.01 && (
        <g opacity={smooth(v('diffU')) * (1 - fin)}>
          <defs>
            <linearGradient id={`${UID}-diff`} x1="0" x2="1" y1="0" y2="0">
              {[0, 0.25, 0.5, 0.75, 1].map((u) => (
                <stop key={u} offset={u} stopColor={heat(0.95 - u * 0.9)} />
              ))}
            </linearGradient>
          </defs>
          <rect x={260} y={448} width={760} height={18} rx={9} fill={`url(#${UID}-diff)`} />
          <T x={260} y={500} s={24} c={SOFT} a="start">
            easy
          </T>
          <T x={1020} y={500} s={24} c={SOFT} a="end">
            hardest
          </T>
          <g opacity={v('bandU')}>
            <rect x={260 + 760 * 0.45} y={438} width={760 * 0.3} height={38} rx={12} fill="none" stroke={INK} strokeWidth={3} />
            <T x={260 + 760 * 0.6} y={428} s={28} w={700}>
              medium-hard: pays most
            </T>
          </g>
          <g opacity={v('hardU')}>
            <Block x={1135} y={450} s={0.62} c={BIG} />
            <T x={1135} y={512} s={24} c={BIG} w={700}>
              bigger model
            </T>
          </g>
        </g>
      )}

      {/* ── line 8: the five ideas around one dial ── */}
      {fin > 0.01 && (
        <g>
          {IDEAS.map((idea, i) => {
            const u = clamp01(v('ideas') - i);
            if (u <= 0) return null;
            const a = (idea.ang * Math.PI) / 180;
            const rr = 300;
            const x = dialBx + Math.cos(a) * rr;
            const y = dialBy + Math.sin(a) * rr;
            const k = lerp(1.5, 1, smooth(u));
            return (
              <g key={idea.key} opacity={smooth(u)}>
                <g transform={`translate(${x},${y}) scale(${k})`}>
                  {idea.key === 'ticket' && <Ticket uid={UID} x={0} y={0} w={66} h={40} face="right" />}
                  {idea.key === 'pass' && <path d="M-34,20C-20,-4,-4,-14,34,-20" fill="none" stroke={RIGHT_LIT} strokeWidth={6} strokeLinecap="round" />}
                  {idea.key === 'vote' && <path d="M-34,16L-16,-6L34,-6" fill="none" stroke={VOTE} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
                  {idea.key === 'judge' && (
                    <g>
                      <line x1={-32} x2={32} y1={0} y2={0} stroke={GREYB} strokeWidth={2} />
                      {[0, 1, 2, 3, 4].map((j) => (
                        <Bead key={j} uid={UID} x={-32 + j * 16} y={0} r={7} state="ok" />
                      ))}
                    </g>
                  )}
                  {idea.key === 'search' && (
                    <g>
                      {[-1, 0, 1].map((kk) => (
                        <line key={kk} x1={-24} y1={0} x2={24} y2={kk * 20} stroke={kk === 0 ? RIGHT_LIT : GREYB} strokeWidth={3} />
                      ))}
                      <Bead uid={UID} x={-24} y={0} r={10} state="ok" />
                      {[-1, 0, 1].map((kk) => (
                        <Bead key={kk} uid={UID} x={26} y={kk * 20} r={7} state={kk === 0 ? 'ok' : 'grey'} />
                      ))}
                    </g>
                  )}
                </g>
                <T x={x} y={y + 50} s={26} c={SOFT}>
                  {idea.name}
                </T>
              </g>
            );
          })}
          <T x={dialBx} y={dialBy + 60} s={36} w={800} o={v('dialLbl')}>
            compute per answer
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
