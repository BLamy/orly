// Test-Time Compute, chapter 2: the face-down pile either meets a checker or votes; nine ballots elect the trap,
// then the pile becomes a chart where voting flattens at 68% and the checker's pass at N climbs to 100%.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-2.voice.json';
import {
  Bead,
  CastDefs,
  Coins,
  DIM,
  GOLD,
  GOLD_LIT,
  GREYB,
  INK,
  Lens,
  M,
  MINI_TICKET,
  PILE,
  PILE_ORDER,
  RIGHT_LIT,
  SOFT,
  SUITE_P,
  SUITE_Q,
  Stamp,
  T,
  Ticket,
  VOTE,
  WRONG_LIT,
  bump,
  clamp01,
  lerp,
  smooth,
  stag,
  ui,
  voteSweep,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-test-time-2';

// ── the sweep, actually run: 300 problems × 40 runs at every N (in the cast, shared with chapter 5)
const P = SUITE_P;
const Q = SUITE_Q;
const { NS, CURVE, RUN1 } = voteSweep();

// the showcased election: a problem whose trap beats the truth, nine ballots actually drawn
const VOTES: ('c' | 'trap' | 'stray')[] = (() => {
  let idx = 0;
  for (let i = 0; i < M; i++)
    if (P[i] > 0.2 && P[i] < 0.35 && (1 - P[i]) * Q[i] > P[i] + 0.08) {
      idx = i;
      break;
    }
  const r = mulberry32(55);
  const out: ('c' | 'trap' | 'stray')[] = [];
  for (let j = 0; j < 9; j++) {
    if (r() < P[idx]) out.push('c');
    else if (r() < Q[idx]) out.push('trap');
    else {
      r(); // which stray answer (it is the only one in this draw)
      out.push('stray');
    }
  }
  return out; // stray, trap, c, trap × 6
})();
const ANSWER = { c: '12', trap: '8', stray: '15' } as const;

// ── chart geometry ─────────────────────────────────────────────────────────
const CX0 = 450;
const CX1 = 1160;
const CB = 450; // 0%
const CT = 100; // 100%
const cx = (i: number) => CX0 + (i / (NS.length - 1)) * (CX1 - CX0);
const cy = (v: number) => CB - v * (CB - CT);
const cxN = (n: number) => cx(Math.log2(n));
const VOTE_PTS = CURVE.map((c, i) => ({ x: cx(i), y: cy(c.vote) }));
const PASS_PTS = CURVE.map((c, i) => ({ x: cx(i), y: cy(c.pass) }));
/** the polyline up to fractional index f (0..7) */
function partial(pts: { x: number; y: number }[], f: number) {
  if (f <= 0) return '';
  const n = Math.floor(f);
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i <= Math.min(n, pts.length - 1); i++) d += `L${pts[i].x},${pts[i].y}`;
  if (n < pts.length - 1) {
    const u = f - n;
    const a = pts[n];
    const b = pts[n + 1];
    d += `L${lerp(a.x, b.x, u)},${lerp(a.y, b.y, u)}`;
  }
  return d;
}
function headAt(pts: { x: number; y: number }[], f: number) {
  const n = Math.min(pts.length - 2, Math.floor(f));
  const u = f - n;
  return { x: lerp(pts[n].x, pts[n + 1].x, u), y: lerp(pts[n].y, pts[n + 1].y, u) };
}

// ── the pile: full stage at first, then the small well on the left ─────────
const WELL = { x: 215, y: 470, k: 0.42 };
const BALLOT_K = PILE_ORDER.slice(-9).reverse(); // the nine on top
const KEEP_K = PILE_ORDER[PILE_ORDER.length - 12];
const ballotRow = (i: number) => ({ x: 640 + (i - 4) * 124, y: 214 });
const STACK_X = { trap: 540, c: 800, stray: 1030 } as const;
const STACK_BASE = 450;
const STACK_PITCH = 36;
const stackIdx = (() => {
  const seen = { c: 0, trap: 0, stray: 0 };
  return VOTES.map((v) => seen[v]++);
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 · check or vote
  const verU = ch('verU');
  tl.tween(verU, 1, { at: voice.on(0, 'verify') - 0.1, dur: 0.5, ease: ease.enter });
  const sweep = ch('sweep');
  tl.tween(sweep, 1, { at: voice.on(0, 'verify'), dur: voice.on(0, 'keep') - voice.on(0, 'verify'), ease: ease.move });
  const testsU = ch('testsU');
  tl.tween(testsU, 1, { at: voice.on(0, 'run the tests'), dur: 0.5, ease: ease.enter });
  const keepU = ch('keepU');
  tl.tween(keepU, 1, { at: voice.on(0, 'keep the best'), dur: 0.9, ease: ease.move });
  const cannotU = ch('cannotU');
  tl.tween(cannotU, 1, { at: voice.on(0, 'cannot'), dur: 0.8, ease: ease.move });
  const voteLbl = ch('voteLbl');
  tl.tween(voteLbl, 1, { at: voice.on(0, 'let the samples'), dur: 0.5, ease: ease.enter });

  // line 1 · nine ballots
  const ballotU = ch('ballotU');
  tl.tween(ballotU, 1, { at: voice.on(1, 'Nine samples') - 0.1, dur: 1.6, ease: ease.move });
  const corrU = ch('corrU');
  tl.tween(corrU, 1, { at: voice.on(1, 'single vote'), dur: 0.5, ease: ease.enter });
  const trapU = ch('trapU');
  tl.tween(trapU, 1, { at: voice.on(1, 'trap'), dur: 0.5, ease: ease.enter });

  // line 2 · the count
  const countU = ch('countU');
  tl.tween(countU, 1, { at: voice.on(2, 'Count'), dur: 1.3, ease: ease.move });
  const winsU = ch('winsU');
  tl.tween(winsU, 1, { at: voice.on(2, 'wins'), dur: 0.6, ease: ease.pop });
  const confU = ch('confU');
  tl.tween(confU, 1, { at: voice.on(2, 'confidently'), dur: 0.7, ease: ease.enter });

  // line 3 · the chart opens
  const chartU = ch('chartU');
  tl.tween(chartU, 1, { at: voice.on(3, 'sample counts') - 0.1, dur: 1.1, ease: ease.move });
  const runsU = ch('runsU');
  tl.tween(runsU, 1, { at: voice.on(3, 'forty full runs'), dur: 0.6, ease: ease.enter });
  const mergeU = ch('mergeU');
  tl.tween(mergeU, 1, { at: voice.on(3, 'genuinely'), dur: 1.0, ease: ease.move });
  const votingU = ch('votingU');
  tl.tween(votingU, 1, { at: voice.on(3, 'voting'), dur: 0.5, ease: ease.enter });
  const runsOut = ch('runsOut');
  tl.tween(runsOut, 1, { at: voice.end(3) + 1.5, dur: 0.5, ease: ease.move });

  // line 4 · voting climbs and flattens
  const voteF = ch('voteF');
  tl.tween(voteF, 2, { at: voice.on(4, 'forty nine'), dur: voice.after(4, 'four samples') - voice.on(4, 'forty nine'), ease: ease.move });
  tl.tween(voteF, 7, { at: voice.on(4, 'flattens'), dur: 1.3, ease: ease.move });
  const v68 = ch('v68');
  tl.tween(v68, 1, { at: voice.on(4, 'sixty eight'), dur: 0.5, ease: ease.pop });
  const realU = ch('realU');
  tl.tween(realU, 1, { at: voice.on(4, 'Real models'), dur: 0.6, ease: ease.enter });
  const coinU = ch('coinU');
  tl.tween(coinU, 1, { at: voice.on(4, 'each sample'), dur: 1.0, ease: ease.move });
  const l4Out = ch('l4Out');
  tl.tween(l4Out, 1, { at: voice.at(5) + 1.4, dur: 0.6, ease: ease.move });

  // line 5 · the checker
  const lensOn = ch('lensOn');
  tl.tween(lensOn, 1, { at: voice.on(5, 'verifier') - 0.1, dur: 0.6, ease: ease.enter });
  const scan = ch('scan');
  tl.tween(scan, 1, { at: voice.on(5, 'verifier'), dur: voice.on(5, 'pass at') - voice.on(5, 'verifier'), ease: ease.move });
  const passLbl = ch('passLbl');
  tl.tween(passLbl, 1, { at: voice.on(5, 'pass at'), dur: 0.5, ease: ease.enter });
  const passF = ch('passF');
  tl.tween(passF, 3, { at: voice.on(5, 'keeps climbing') - 0.2, dur: voice.on(5, 'ninety') - voice.on(5, 'keeps climbing') + 0.1, ease: ease.move });
  tl.tween(passF, 7, { at: voice.on(5, 'every problem') - 0.2, dur: voice.after(5, 'twenty eight') - voice.on(5, 'every problem'), ease: ease.move });
  const p90 = ch('p90');
  tl.tween(p90, 1, { at: voice.on(5, 'ninety'), dur: 0.5, ease: ease.pop });
  const p100 = ch('p100');
  tl.tween(p100, 1, { at: voice.on(5, 'one twenty eight'), dur: 0.5, ease: ease.pop });
  const l5Out = ch('l5Out');
  tl.tween(l5Out, 1, { at: voice.end(5) + 2.0, dur: 0.6, ease: ease.move });

  // line 6 · checkers fail both ways
  const flakyU = ch('flakyU');
  tl.tween(flakyU, 1, { at: voice.on(6, 'flaky tests'), dur: 0.7, ease: ease.move });
  const weakU = ch('weakU');
  tl.tween(weakU, 1, { at: voice.on(6, 'weak tests'), dur: 0.7, ease: ease.move });
  const elevenU = ch('elevenU');
  tl.tween(elevenU, 1, { at: voice.on(6, 'eleven'), dur: 0.9, ease: ease.move });
  const hadU = ch('hadU');
  tl.tween(hadU, 1, { at: voice.on(6, 'flaky tests#2'), dur: 0.5, ease: ease.enter });
  const heldU = ch('heldU');
  tl.tween(heldU, 1, { at: voice.on(6, 'held'), dur: 0.5, ease: ease.enter });
  const l6Out = ch('l6Out');
  tl.tween(l6Out, 1, { at: voice.end(6) + 0.6, dur: 0.6, ease: ease.move });

  // line 7 · the ceiling and the share kept
  const ceilU = ch('ceilU');
  tl.tween(ceilU, 1, { at: voice.on(7, 'ceiling'), dur: 0.9, ease: ease.draw });
  const keepLens = ch('keepLens');
  tl.tween(keepLens, 1, { at: voice.on(7, 'checker') - 0.15, dur: 0.9, ease: ease.move });
  const chainU = ch('chainU');
  tl.tween(chainU, 1, { at: voice.on(7, 'reasoning'), dur: 1.4, ease: ease.linear });

  return {
    tl,
    life,
    verU,
    sweep,
    testsU,
    keepU,
    cannotU,
    voteLbl,
    ballotU,
    corrU,
    trapU,
    countU,
    winsU,
    confU,
    chartU,
    runsU,
    mergeU,
    votingU,
    runsOut,
    voteF,
    v68,
    realU,
    coinU,
    l4Out,
    lensOn,
    scan,
    passLbl,
    passF,
    p90,
    p100,
    l5Out,
    flakyU,
    weakU,
    elevenU,
    hadU,
    heldU,
    l6Out,
    ceilU,
    keepLens,
    chainU,
  };
}
const scene = buildScene();
type Sc = typeof scene;
type Num = { [K in keyof Sc]: Sc[K] extends ChannelRef<number> ? K : never }[keyof Sc];

const KEEP_SPAN = { lo: CURVE[7].vote, hi: CURVE[7].pass };

export function Render({ s }: { s: SceneState }) {
  const v = (k: Num) => s.get(scene[k] as ChannelRef<number>);
  const life = v('life');
  const ballotU = v('ballotU');
  const countU = v('countU');
  const chartU = v('chartU');
  const cannotU = v('cannotU');
  const keepU = v('keepU');
  const lensOn = v('lensOn');
  const scan = v('scan');
  const keepLens = v('keepLens');
  const l6Out = v('l6Out');

  // pile → well (when the count begins)
  const wellU = smooth(countU);
  const pileMap = (x: number, y: number) => ({
    x: lerp(x, WELL.x + (x - 640) * WELL.k, wellU),
    y: lerp(y, WELL.y + (y - 470) * WELL.k, wellU),
  });
  const pileScale = lerp(1.1, 1.1 * WELL.k * 1.3, wellU);
  const pileFade = 1 - smooth(v('hadU') * 1.5);
  const pileO = pileFade * (1 - smooth(v('ceilU')));

  const pile: ReactNode[] = [];
  if (pileO > 0.01) {
    for (const k of PILE_ORDER) {
      if (k === KEEP_K && keepU > 0 && cannotU < 1) continue;
      const bi = BALLOT_K.indexOf(k);
      if (bi >= 0 && ballotU > 0) continue;
      const pp = PILE[k];
      const m = pileMap(pp.x, pp.y);
      pile.push(
        <g key={k} transform={`translate(${m.x},${m.y}) rotate(${pp.rot}) scale(${pileScale})`}>
          <path d={MINI_TICKET} fill={`url(#${UID}-back)`} stroke="#e7798f" strokeOpacity={0.5} strokeWidth={1} />
        </g>,
      );
    }
  }

  // the lens: over the pile (line 0), gone to a ring (no checker), back in the well (line 5), to the chart (line 7)
  const sw = v('sweep');
  let lensX = 640 + Math.sin(sw * Math.PI * 2) * 230 * bump(sw);
  let lensY = 238 + 6 * Math.sin(life * Math.PI * 36);
  const lensR = 64;
  if (keepU > 0) {
    lensX = lerp(lensX, 800, smooth(keepU));
    lensY = lerp(lensY, 205, smooth(keepU));
  }
  const ringO = cannotU * (1 - smooth(ballotU * 2));
  const lensO = (1 - cannotU) * 1;
  // well lens (line 5 on)
  const wellLensO = lensOn * (1 - smooth(keepLens));
  let wlX = WELL.x + Math.sin(scan * Math.PI * 2) * 90 * bump(scan);
  let wlY = 290 + 5 * Math.sin(life * Math.PI * 40);
  {
    const f = smooth(v('flakyU'));
    const w2 = smooth(v('weakU'));
    const back = smooth(v('l6Out'));
    const vx = lerp(lerp(WELL.x, 860 + 64, f), 1070 + 64, w2);
    const vy = lerp(290, 262, f);
    const back2 = Math.max(back, smooth(v('elevenU')));
    wlX = lerp(wlX, vx, f * (1 - back2));
    wlY = lerp(wlY, vy, f * (1 - back2));
    wlY = lerp(wlY, 172, smooth(v('elevenU')));
  }

  // ballots
  const corrU = v('corrU');
  const trapU = v('trapU');
  const winsU = v('winsU');
  const confU = v('confU');
  const toChart = smooth(chartU);
  const ballotsO = 1 - toChart;

  // chart
  const axisO = clamp01(chartU * 2);
  const voteF = v('voteF');
  const passF = v('passF');
  const l4Out = v('l4Out');
  const l5Out = v('l5Out');
  const runsO = v('runsU') * (1 - v('runsOut'));
  const merge = v('mergeU');

  // the checker keeping a share at 128 samples
  const keepH = lerp(KEEP_SPAN.lo + 0.03, KEEP_SPAN.hi, 0.5 + 0.5 * Math.sin(life * Math.PI * 2 * 9));
  const kLensY = cy(keepH);
  const kLensX = CX1 - 2;
  const keepShade = smooth(keepLens);

  return (
    <g>
      <CastDefs uid={UID} />
      <ellipse cx={640} cy={330} rx={560} ry={300} fill={`url(#${UID}-glow)`} opacity={0.16} />

      {/* ── the chart ── */}
      {axisO > 0.01 && (
        <g opacity={axisO}>
          <line x1={CX0 - 14} y1={CB} x2={CX1 + 14} y2={CB} stroke={SOFT} strokeWidth={2} strokeOpacity={0.7} />
          {[0.5, 1].map((g) => (
            <line key={g} x1={CX0 - 14} y1={cy(g)} x2={CX1 + 14} y2={cy(g)} stroke={SOFT} strokeOpacity={0.1} strokeWidth={1.5} />
          ))}
          <T x={CX0 - 24} y={cy(1) + 8} s={24} c={DIM} a="end">
            100%
          </T>
          {NS.map((n, i) => (
            <T key={n} x={cx(i)} y={CB + 32} s={24} c={SOFT}>
              {String(n)}
            </T>
          ))}
          <T x={(CX0 + CX1) / 2} y={CB + 66} s={26} c={DIM}>
            samples per problem
          </T>
        </g>
      )}

      {/* forty runs at one sample, merging into their average */}
      {runsO > 0.01 && (
        <g>
          {RUN1.map((r, i) => {
            const spread = 1 - merge;
            const x = cx(0) + (((i * 37) % 40) / 40 - 0.5) * 70 * spread;
            const y = cy(r) + (cy(CURVE[0].vote) - cy(r)) * merge;
            return <circle key={i} cx={x} cy={y} r={4} fill={VOTE} opacity={0.6 * runsO} />;
          })}
          <T x={(CX0 + CX1) / 2} y={70} s={28} c={SOFT} o={runsO}>
            300 problems × 40 runs per point
          </T>
        </g>
      )}

      {/* coin stacks: one coin per sample */}
      {v('coinU') > 0.01 && l4Out < 1 && (
        <g opacity={1 - l4Out}>
          {NS.map((n, i) => (
            <Coins key={n} uid={UID} x={cx(i)} base={CB - 4} n={n * smooth(stag(v('coinU'), i, 8, 3))} t={1.5} rx={17} />
          ))}
          <T x={cx(0) + 20} y={CB - 60} s={26} c="#e0a070" a="start">
            each sample = one more coin
          </T>
        </g>
      )}

      {/* the ceiling and the checker's share */}
      {v('ceilU') > 0.01 && (
        <g>
          <line x1={CX0 - 14} y1={cy(1)} x2={lerp(CX0 - 14, CX1 + 14, v('ceilU'))} y2={cy(1)} stroke={INK} strokeWidth={3} strokeDasharray="12 8" />
          <T x={CX0} y={cy(1) - 18} s={28} a="start" o={v('ceilU')}>
            ceiling = what your samples can solve
          </T>
        </g>
      )}
      {keepShade > 0.01 && (
        <g>
          <rect x={kLensX - 20} y={kLensY} width={40} height={CB - kLensY} rx={6} fill={GOLD} opacity={0.32 * keepShade} />
          <T x={kLensX - 70} y={cy(0.36)} s={28} c={GOLD_LIT} a="end" o={keepShade}>
            the checker decides
          </T>
          <T x={kLensX - 70} y={cy(0.36) + 36} s={28} c={GOLD_LIT} a="end" o={keepShade}>
            how much you keep
          </T>
        </g>
      )}

      {/* voting */}
      {chartU > 0.3 && (
        <g>
          <path d={partial(VOTE_PTS, voteF)} fill="none" stroke={VOTE} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          {VOTE_PTS.map((p, i) => (i <= voteF + 0.001 ? <circle key={i} cx={p.x} cy={p.y} r={7} fill={VOTE} /> : null))}
          {voteF > 0 && voteF < 7 && <circle cx={headAt(VOTE_PTS, voteF).x} cy={headAt(VOTE_PTS, voteF).y} r={9} fill={VOTE} />}
          <circle cx={VOTE_PTS[0].x} cy={VOTE_PTS[0].y} r={9} fill={v('votingU') > 0 ? VOTE : INK} opacity={clamp01((chartU - 0.6) * 3) * (runsO > 0.5 && merge < 1 ? merge : 1)} />
          <T x={VOTE_PTS[0].x + 20} y={VOTE_PTS[0].y + 48} s={30} c={VOTE} a="start" o={v('votingU')} w={700}>
            voting, no checker
          </T>
          <g opacity={(1 - l4Out) * clamp01(voteF * 3)}>
            <T x={VOTE_PTS[0].x - 22} y={VOTE_PTS[0].y - 18} s={30} c={VOTE} a="end" w={700}>
              49%
            </T>
          </g>
          <g opacity={v('v68') * (1 - l5Out)}>
            <T x={VOTE_PTS[2].x} y={VOTE_PTS[2].y + 46} s={30} c={VOTE} w={700}>
              68% at 4
            </T>
          </g>
          <g opacity={v('realU') * (1 - l4Out)}>
            <line x1={cxN(100)} y1={CB} x2={cxN(100)} y2={cy(CURVE[6].vote) + 14} stroke={DIM} strokeWidth={2} strokeDasharray="5 5" />
            <T x={cxN(100) - 14} y={cy(0.8)} s={26} c={DIM} a="end">
              published models: flat near 100
            </T>
          </g>
        </g>
      )}

      {/* pass at N */}
      {passF > 0 && (
        <g>
          <path d={partial(PASS_PTS, passF)} fill="none" stroke={RIGHT_LIT} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          {PASS_PTS.map((p, i) => (i <= passF + 0.001 ? <circle key={i} cx={p.x} cy={p.y} r={7} fill={RIGHT_LIT} /> : null))}
          {passF < 7 && <circle cx={headAt(PASS_PTS, passF).x} cy={headAt(PASS_PTS, passF).y} r={9} fill={RIGHT_LIT} />}
        </g>
      )}
      <T x={cx(5) - 10} y={cy(0.8)} s={30} c={RIGHT_LIT} o={v('passLbl')} w={700}>
        checker: pass at N
      </T>
      <g opacity={v('p90') * (1 - l5Out)}>
        <T x={PASS_PTS[3].x - 18} y={PASS_PTS[3].y - 18} s={30} c={RIGHT_LIT} a="end" w={700}>
          90% at 8
        </T>
      </g>
      <g opacity={v('p100') * (1 - l5Out)}>
        <T x={PASS_PTS[7].x} y={PASS_PTS[7].y - 20} s={30} c={RIGHT_LIT} a="end" w={700}>
          100% at 128
        </T>
      </g>

      {/* ── the pile ── */}
      {pile.length > 0 && <g opacity={pileO}>{pile}</g>}

      {/* line 0: one ticket kept by the checker */}
      {keepU > 0 && cannotU < 1 && (() => {
        const pp = PILE[KEEP_K];
        const u = smooth(keepU) * (1 - smooth(cannotU));
        return (
          <Ticket uid={UID} x={lerp(pp.x, 640, u)} y={lerp(pp.y, 200, u) - 40 * bump(u)} w={lerp(33, 220, u)} h={lerp(22, 120, u)} rot={lerp(pp.rot, 0, u)} face="right" from="back" flip={clamp01(u * 1.4 - 0.2)} glow={u} />
        );
      })()}
      <T x={640} y={84} s={30} c={GOLD_LIT} o={v('testsU') * (1 - cannotU)}>
        checker: run the tests, check the proof
      </T>
      <T x={640} y={84} s={30} c={SOFT} o={v('voteLbl') * (1 - smooth(ballotU * 2))}>
        no checker: let them vote
      </T>
      {lensO > 0.01 && (
        <Lens uid={UID} x={lensX} y={lensY} r={lensR} o={lensO}>
          {v('verU') < 1 ? (
            <text y={22} fontSize={64} fontWeight={800} fontFamily={ui} fill={GOLD_LIT} textAnchor="middle" opacity={1 - v('verU')}>
              ?
            </text>
          ) : null}
          <Stamp x={0} y={0} r={26} ok o={v('verU')} />
        </Lens>
      )}
      {ringO > 0.01 && <Lens uid={UID} x={lensX} y={lensY} r={lensR} rot={life * 720} o={ringO * 0.8} empty />}

      {/* lines 1–2: nine ballots, then three stacks */}
      {ballotU > 0 && ballotsO > 0.01 && (
        <g opacity={ballotsO}>
          {VOTES.map((vt, i) => {
            const pp = PILE[BALLOT_K[i]];
            const u = smooth(stag(ballotU, i, 9, 3));
            const row = ballotRow(i);
            let x = lerp(pp.x, row.x, u);
            let y = lerp(pp.y, row.y, u) - 70 * bump(u) + 3 * u * Math.sin(2 * Math.PI * (life * 34 + i * 0.11));
            let w = lerp(33, 108, u);
            let h = lerp(22, 62, u);
            const cu = smooth(stag(countU, i, 9, 4));
            if (cu > 0) {
              const sx = STACK_X[vt];
              const sy = STACK_BASE - h / 2 - stackIdx[i] * STACK_PITCH;
              x = lerp(x, sx, cu);
              y = lerp(y, sy, cu) - 50 * bump(cu) + 2.5 * cu * Math.sin(2 * Math.PI * (life * 30 + stackIdx[i] * 0.08 + (vt === 'trap' ? 0 : 0.4)));
              w = lerp(w, 130, cu);
            }
            // shrink into the first point of the chart
            const pt = { x: cx(0), y: cy(CURVE[0].vote) };
            x = lerp(x, pt.x, toChart);
            y = lerp(y, pt.y, toChart);
            w = lerp(w, 10, toChart);
            h = lerp(h, 8, toChart);
            const col = vt === 'c' ? RIGHT_LIT : vt === 'trap' ? WRONG_LIT : '#c98a90';
            const halo = vt === 'c' ? corrU : vt === 'trap' ? trapU * (0.7 + 0.6 * confU) : trapU * 0.5;
            return (
              <g key={i}>
                {halo > 0.01 && <rect x={x - w / 2 - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={12} fill={col} opacity={0.28 * halo + (vt === 'trap' ? 0.2 * confU : 0)} />}
                <Ticket uid={UID} x={x} y={y} w={w} h={h} rot={lerp(pp.rot, 0, u)} face="blank" from="back" flip={clamp01(u * 1.3 - 0.15)} label={u > 0.5 ? ANSWER[vt] : undefined} labelColor={vt === 'c' ? '#1f6b47' : vt === 'trap' ? '#9a2430' : '#6b4a4e'} />
              </g>
            );
          })}
          {/* row labels */}
          <g opacity={1 - smooth(countU * 2)}>
            <T x={640} y={84} s={32} o={clamp01(ballotU * 2 - 0.5)}>
              9 samples, 9 ballots
            </T>
            <T x={640} y={126} s={26} c={DIM} o={clamp01(ballotU * 2 - 0.5)}>
              an example problem with a trap
            </T>
            <T x={ballotRow(2).x} y={290} s={30} c={RIGHT_LIT} o={corrU} w={700}>
              correct
            </T>
            <T x={(ballotRow(3).x + ballotRow(8).x) / 2} y={290} s={30} c={WRONG_LIT} o={trapU} w={700}>
              the trap
            </T>
            <T x={ballotRow(0).x} y={290} s={26} c="#c98a90" o={trapU}>
              stray
            </T>
          </g>
          {/* stack labels */}
          <g opacity={smooth((countU - 0.6) / 0.4) * (1 - smooth(chartU * 4))}>
            <T x={STACK_X.trap} y={STACK_BASE - 62 - 6 * STACK_PITCH - 22} s={30} c={WRONG_LIT} w={700}>
              the trap: 7 votes
            </T>
            <T x={STACK_X.stray} y={STACK_BASE - 84} s={26} c="#c98a90">
              stray: 1
            </T>
            <T x={STACK_X.c} y={STACK_BASE - 84} s={30} c={RIGHT_LIT} w={700}>
              correct: 1 vote
            </T>
            <T x={640} y={84} s={36} c={WRONG_LIT} o={winsU} w={800}>
              7 of 9 votes: the trap wins
            </T>
            <T x={STACK_X.c} y={STACK_BASE + 46} s={26} c={DIM}>
              an example problem with a trap
            </T>
          </g>
        </g>
      )}

      {/* the empty ring in the well while nothing checks (lines 3–4) */}
      {countU > 0.5 && (
        <Lens uid={UID} x={WELL.x} y={290} r={50} rot={life * 720} o={smooth((countU - 0.5) * 2) * (1 - lensOn) * 0.8} empty />
      )}
      {wellLensO > 0.01 && (
        <Lens uid={UID} x={wlX} y={wlY} r={50} o={wellLensO}>
          <Stamp x={0} y={0} r={20} ok o={1} />
        </Lens>
      )}
      {countU > 0.5 && (
        <T x={WELL.x} y={200} s={28} c={lensOn > 0.5 ? GOLD_LIT : DIM} o={smooth((countU - 0.5) * 2) * (1 - smooth(v('flakyU') * 2)) * (1 - keepLens)}>
          {lensOn > 0.5 ? 'checker' : 'no checker'}
        </T>
      )}

      {/* line 6: the checker fails both ways (inside the chart's empty floor) */}
      {v('flakyU') > 0.01 && v('elevenU') < 1 && (
        <g opacity={1 - smooth(v('elevenU') * 1.5)}>
          {[
            { u: v('flakyU'), x: 860, truth: 'right', verdict: false, name: 'flaky test' },
            { u: v('weakU'), x: 1070, truth: 'wrong', verdict: true, name: 'weak test' },
          ].map((c, i) => {
            const flick = i === 0 ? 0.55 + 0.45 * Math.sin(life * Math.PI * 2 * 70) : 1;
            const su = smooth(clamp01((c.u - 0.4) / 0.6));
            return (
              <g key={i} opacity={smooth(c.u * 2)}>
                <Ticket uid={UID} x={c.x} y={340} w={196} h={80} face="blank" label={c.truth} labelColor={c.truth === 'right' ? '#1f6b47' : '#9a2430'} />
                <g opacity={(i === 0 ? flick : 1) * su} transform={`translate(${c.x + 64},${340}) scale(${lerp(1.6, 1, su)})`}>
                  <Stamp x={0} y={0} r={28} ok={c.verdict} />
                </g>
                <T x={c.x} y={420} s={28} c={WRONG_LIT} w={700}>
                  {c.name}
                </T>
              </g>
            );
          })}
        </g>
      )}
      {v('hadU') > 0.01 && l6Out < 1 && (
        <g opacity={1 - l6Out}>
          <g opacity={v('elevenU')}>
            <T x={70} y={300} s={56} c={WRONG_LIT} a="start" w={800}>
              11.3%
            </T>
            <rect x={70} y={318} width={300} height={20} rx={10} fill="#262a36" />
            <rect x={70} y={318} width={300 * 0.113 * smooth(v('elevenU'))} height={20} rx={10} fill={WRONG_LIT} />
          </g>
          <T x={70} y={374} s={26} c={SOFT} a="start" o={v('hadU')}>
            of problems had
          </T>
          <T x={70} y={406} s={26} c={SOFT} a="start" o={v('hadU')}>
            flaky tests
          </T>
          <T x={70} y={458} s={26} c={RIGHT_LIT} a="start" o={v('heldU')}>
            results held without them
          </T>
        </g>
      )}

      {/* the checker on the chart (line 7) */}
      {keepShade > 0.01 && (
        <Lens uid={UID} x={lerp(wlX, kLensX, keepShade)} y={lerp(wlY, kLensY, keepShade)} r={lerp(50, 34, keepShade)} o={keepShade} />
      )}

      {/* line 7: a chain of five beads, the next chapter */}
      {v('chainU') > 0.01 && (
        <g>
          <line x1={95} x2={95 + 4 * 62} y1={300} y2={300} stroke={GREYB} strokeWidth={3} opacity={clamp01(v('chainU') * 4)} />
          {[0, 1, 2, 3, 4].map((i) => {
            const u = clamp01(v('chainU') * 5.5 - i);
            return <Bead key={i} uid={UID} x={95 + i * 62} y={300} r={22} state="ok" o={smooth(u)} glow={bump(u)} />;
          })}
          <T x={95 + 2 * 62} y={360} s={28} c={SOFT} o={clamp01(v('chainU') * 2)}>
            step by step
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
