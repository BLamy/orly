// Test-Time Compute, chapter 3: six five-bead chains get answer stamps; the outcome judge reads the stamps and picks
// a lucky broken chain, the process judge grades every bead and picks a solid one; then 4,000 trials per count.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Bead,
  CastDefs,
  DIM,
  GREYB,
  INK,
  Lens,
  OUTCOME,
  PROCESS,
  RIGHT_LIT,
  SOFT,
  Stamp,
  T,
  WRONG_LIT,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import type { BeadState } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-test-time-3';

// ── the simulation, actually run (the book's earlier drawing, same seed) ───
const L = 5;
const NS = [1, 2, 4, 8, 16, 32, 64, 128];
const CURVE = (() => {
  const rand = mulberry32(13);
  const g = gaussian(rand);
  const mk = () => {
    const ok: number[] = [];
    let alive = true;
    for (let i = 0; i < L; i++) {
      if (alive && rand() < 0.8) ok.push(1);
      else {
        ok.push(0);
        alive = false;
      }
    }
    const solid = ok[L - 1] === 1;
    return { ok, solid, ansOK: solid || rand() < 0.2 };
  };
  return NS.map((N) => {
    let orm = 0;
    let prm = 0;
    for (let k = 0; k < 4000; k++) {
      let bo = -1e9;
      let boS = 0;
      let bp = -1e9;
      let bpS = 0;
      for (let j = 0; j < N; j++) {
        const c = mk();
        const o = (c.ansOK ? 1 : 0) + 0.35 * g();
        const p = Math.min(...c.ok.map((st) => st + 0.35 * g()));
        if (o > bo) {
          bo = o;
          boS = c.solid ? 1 : 0;
        }
        if (p > bp) {
          bp = p;
          bpS = c.solid ? 1 : 0;
        }
      }
      orm += boS;
      prm += bpS;
    }
    return { n: N, orm: orm / 4000, prm: prm / 4000 };
  });
})();
const BASE = Math.pow(0.8, 5); // 0.328

// ── the example pool (the plan's six chains) ───────────────────────────────
// chain A solid, B cracked at step 3 (lucky ✓), C solid, D cracked at 2, E at 4, F at 1
const BREAK = [-1, 2, -1, 1, 3, 0];
const STAMP_OK = [true, true, true, false, false, false];
const GRADES = [
  [0.93, 0.88, 0.95, 0.84, 0.9],
  [0.91, 0.86, 0.12, 0.2, 0.08],
  [0.89, 0.79, 0.94, 0.91, 0.86],
  [0.95, 0.17, 0.1, 0.22, 0.05],
  [0.92, 0.87, 0.9, 0.15, 0.11],
  [0.09, 0.14, 0.06, 0.18, 0.12],
];
const SCORE = GRADES.map((g) => Math.min(...g));
const MIN_AT = GRADES.map((g) => g.indexOf(Math.min(...g)));
const beadState = (row: number, i: number): BeadState => (BREAK[row] < 0 || i < BREAK[row] ? 'ok' : i === BREAK[row] ? 'bad' : 'grey');

const RY = (r: number) => 150 + r * 62;
const BX = (i: number) => 360 + i * 78;
const BR = 23;
const STAMP_X = 760;
const SCORE_X = 850;
const JUDGE = { x: 1090, y: 196 };

// ── chart ──────────────────────────────────────────────────────────────────
const CX0 = 430;
const CX1 = 1160;
const CB = 450;
const CT = 110;
const cx = (i: number) => CX0 + (i / 7) * (CX1 - CX0);
const cy = (v: number) => CB - v * (CB - CT);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 · a chain, then six
  const heroIn = ch('heroIn');
  tl.tween(heroIn, 1, { at: 0, dur: voice.after(0, 'steps') + 0.1, ease: ease.linear });
  const crack = ch('crack');
  tl.tween(crack, 1, { at: voice.on(0, 'bad link') - 0.1, dur: 0.4, ease: ease.enter });
  const cascade = ch('cascade');
  tl.tween(cascade, 1, { at: voice.on(0, 'breaks'), dur: voice.after(0, 'after it') - voice.on(0, 'breaks'), ease: ease.linear });
  const settle = ch('settle');
  tl.tween(settle, 1, { at: voice.on(0, 'six real') - 0.1, dur: 1.2, ease: ease.move });
  const rowsIn = ch('rowsIn');
  tl.tween(rowsIn, 1, { at: voice.on(0, 'six real'), dur: 1.6, ease: ease.move });
  const p8 = ch('p8');
  tl.tween(p8, 1, { at: voice.on(0, 'zero point eight'), dur: 0.5, ease: ease.enter });
  const p8Out = ch('p8Out');
  tl.tween(p8Out, 1, { at: voice.end(1) + 0.4, dur: 0.5, ease: ease.move });

  // line 1 · the cruel part
  const brokenU = ch('brokenU');
  tl.tween(brokenU, 1, { at: voice.on(1, 'broken chain'), dur: 0.5, ease: ease.enter });
  const fifthU = ch('fifthU');
  tl.tween(fifthU, 1, { at: voice.on(1, 'twenty percent'), dur: 0.5, ease: ease.enter });
  const luckU = ch('luckU');
  tl.tween(luckU, 1, { at: voice.on(1, 'by luck'), dur: 0.5, ease: ease.pop });
  const stampsU = ch('stampsU');
  tl.tween(stampsU, 1, { at: voice.on(1, 'answer stamps') - 0.1, dur: 1.1, ease: ease.linear });
  const claimU = ch('claimU');
  tl.tween(claimU, 1, { at: voice.on(1, 'claim'), dur: 0.5, ease: ease.enter });
  const earnedU = ch('earnedU');
  tl.tween(earnedU, 1, { at: voice.on(1, 'earned'), dur: 0.5, ease: ease.enter });
  const claimOut = ch('claimOut');
  tl.tween(claimOut, 1, { at: voice.on(2, 'In this pool'), dur: 0.5, ease: ease.move });
  const fifthOut = ch('fifthOut');
  tl.tween(fifthOut, 1, { at: voice.end(2) + 0.4, dur: 0.5, ease: ease.move });

  // line 2 · the outcome judge
  const ormU = ch('ormU');
  tl.tween(ormU, 1, { at: voice.on(2, 'outcome') - 0.1, dur: 0.6, ease: ease.enter });
  const blur = ch('blur');
  tl.tween(blur, 1, { at: voice.on(2, 'grades only'), dur: 0.6, ease: ease.move });
  tl.tween(blur, 0, { at: voice.on(2, 'broken spine'), dur: 0.6, ease: ease.move });
  const pickB = ch('pickB');
  tl.tween(pickB, 1, { at: voice.on(2, 'picks'), dur: 0.6, ease: ease.pop });
  const spineU = ch('spineU');
  tl.tween(spineU, 1, { at: voice.on(2, 'broken spine'), dur: 1.4, ease: ease.linear });
  const sameU = ch('sameU');
  tl.tween(sameU, 1, { at: voice.on(2, 'luck and logic'), dur: 0.6, ease: ease.enter });
  const sameOut = ch('sameOut');
  tl.tween(sameOut, 1, { at: voice.end(2) + 0.9, dur: 0.5, ease: ease.move });

  // line 3 · the process judge
  const prmU = ch('prmU');
  tl.tween(prmU, 1, { at: voice.on(3, 'process') - 0.1, dur: 0.7, ease: ease.move });
  const wash = ch('wash');
  tl.tween(wash, 1, { at: voice.on(3, 'grades every'), dur: 1.8, ease: ease.linear });
  const weakU = ch('weakU');
  tl.tween(weakU, 1, { at: voice.on(3, 'weakest'), dur: 1.0, ease: ease.move });
  const redU = ch('redU');
  tl.tween(redU, 1, { at: voice.on(3, 'light up') - 0.1, dur: 1.2, ease: ease.linear });

  // line 4 · the new pick
  const jump = ch('jump');
  tl.tween(jump, 1, { at: voice.on(4, 'pick lands') - 0.1, dur: 0.9, ease: ease.move });
  const trace = ch('trace');
  tl.tween(trace, 1, { at: voice.on(4, 'solid'), dur: 1.4, ease: ease.move });
  const solidLbl = ch('solidLbl');
  tl.tween(solidLbl, 1, { at: voice.on(4, 'solid'), dur: 0.5, ease: ease.enter });

  // line 5 · measured
  const chip = ch('chip');
  tl.tween(chip, 1, { at: voice.on(5, 'Measure'), dur: 1.3, ease: ease.move });
  const sprayU = ch('sprayU');
  tl.tween(sprayU, 1, { at: voice.on(5, 'four thousand'), dur: voice.on(5, 'both judges') - voice.on(5, 'four thousand'), ease: ease.move });
  const noisyU = ch('noisyU');
  tl.tween(noisyU, 1, { at: voice.on(5, 'both judges'), dur: 0.6, ease: ease.enter });
  const baseU = ch('baseU');
  tl.tween(baseU, 1, { at: voice.on(5, 'base rate'), dur: 0.9, ease: ease.draw });
  const noisyOut = ch('noisyOut');
  tl.tween(noisyOut, 1, { at: voice.end(5) + 0.6, dur: 0.5, ease: ease.move });

  // line 6 · the outcome judge's ceiling
  const ormF = ch('ormF');
  tl.tween(ormF, 7, { at: voice.on(6, 'outcome judge'), dur: voice.after(6, 'seventy') - voice.on(6, 'outcome judge'), ease: ease.move });
  const o70 = ch('o70');
  tl.tween(o70, 1, { at: voice.on(6, 'seventy'), dur: 0.5, ease: ease.pop });
  const garbage = ch('garbage');
  tl.tween(garbage, 1, { at: voice.on(6, 'lucky garbage') - 0.1, dur: voice.after(6, 'chains') - voice.on(6, 'lucky garbage'), ease: ease.linear });
  const apartU = ch('apartU');
  tl.tween(apartU, 1, { at: voice.on(6, 'cannot tell') - 0.1, dur: 0.5, ease: ease.enter });
  const garbageOut = ch('garbageOut');
  tl.tween(garbageOut, 1, { at: voice.end(6) + 1.6, dur: 0.6, ease: ease.move });

  // line 7 · the process judge keeps climbing
  const prmF = ch('prmF');
  tl.tween(prmF, 3, { at: voice.on(7, 'process judge'), dur: voice.on(7, 'ninety four') - voice.on(7, 'process judge') + 0.1, ease: ease.move });
  tl.tween(prmF, 7, { at: voice.on(7, 'ninety nine') - 0.2, dur: voice.after(7, 'twenty eight') - voice.on(7, 'ninety nine') + 0.2, ease: ease.move });
  const p94 = ch('p94');
  tl.tween(p94, 1, { at: voice.on(7, 'ninety four'), dur: 0.5, ease: ease.pop });
  const p999 = ch('p999');
  tl.tween(p999, 1, { at: voice.on(7, 'ninety nine'), dur: 0.5, ease: ease.pop });

  // line 8 · our toy beside the published bars
  const panel = ch('panel');
  tl.tween(panel, 1, { at: voice.on(8, 'shape') - 0.1, dur: 1.2, ease: ease.move });
  const pubU = ch('pubU');
  tl.tween(pubU, 1, { at: voice.on(8, 'published'), dur: 1.0, ease: ease.move });
  const toyU = ch('toyU');
  tl.tween(toyU, 1, { at: voice.on(8, 'toy'), dur: 0.5, ease: ease.enter });
  const forkU = ch('forkU');
  tl.tween(forkU, 1, { at: voice.on(8, 'search') - 0.1, dur: 1.2, ease: ease.move });

  return {
    tl,
    life,
    heroIn,
    crack,
    cascade,
    settle,
    rowsIn,
    p8,
    p8Out,
    brokenU,
    fifthU,
    luckU,
    stampsU,
    claimU,
    earnedU,
    claimOut,
    fifthOut,
    ormU,
    blur,
    pickB,
    spineU,
    sameU,
    sameOut,
    prmU,
    wash,
    weakU,
    redU,
    jump,
    trace,
    solidLbl,
    chip,
    sprayU,
    noisyU,
    baseU,
    noisyOut,
    ormF,
    o70,
    garbage,
    apartU,
    garbageOut,
    prmF,
    p94,
    p999,
    panel,
    pubU,
    toyU,
    forkU,
  };
}
const scene = buildScene();
type Sc = typeof scene;
type Num = { [K in keyof Sc]: Sc[K] extends ChannelRef<number> ? K : never }[keyof Sc];

const ORM_PTS = CURVE.map((c, i) => ({ x: cx(i), y: cy(c.orm) }));
const PRM_PTS = CURVE.map((c, i) => ({ x: cx(i), y: cy(c.prm) }));
type Pt = { x: number; y: number };
function partial(pts: Pt[], f: number) {
  if (f <= 0) return '';
  const n = Math.floor(f);
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i <= Math.min(n, pts.length - 1); i++) d += `L${pts[i].x},${pts[i].y}`;
  if (n < pts.length - 1) {
    const u = f - n;
    d += `L${lerp(pts[n].x, pts[n + 1].x, u)},${lerp(pts[n].y, pts[n + 1].y, u)}`;
  }
  return d;
}
function headAt(pts: Pt[], f: number) {
  const n = Math.min(pts.length - 2, Math.floor(f));
  const u = f - n;
  return { x: lerp(pts[n].x, pts[n + 1].x, u), y: lerp(pts[n].y, pts[n + 1].y, u) };
}
// a seeded spray of trial dots for line 5
const SPRAY = (() => {
  const r = mulberry32(31);
  return Array.from({ length: 90 }, () => ({ a: r() * Math.PI * 2, d: 40 + r() * 220, solid: r() < BASE }));
})();
// lucky garbage: right answers on broken chains
const GARB = [2, 1, 3, 2, 0, 1, 3, 2];

export function Render({ s }: { s: SceneState }) {
  const v = (k: Num) => s.get(scene[k] as ChannelRef<number>);
  const life = v('life');
  const settle = v('settle');
  const rowsIn = v('rowsIn');
  const chip = v('chip');
  const panel = v('panel');
  const blur = v('blur');
  const wash = v('wash');
  const weakU = v('weakU');
  const jump = v('jump');

  // pool → chip in the top-left corner (line 5), then gone (line 8)
  const ck = smooth(chip);
  const poolScale = lerp(1, 0.34, ck);
  const poolTx = lerp(0, 60 - 330 * 0.34, ck);
  const poolTy = lerp(0, 70 - 125 * 0.34, ck);
  const poolO = 1 - smooth(panel * 2);
  const inChip = ck > 0.02;

  // chart mapping: full, then the left panel in line 8
  const pk = smooth(panel);
  const mx = (x: number) => lerp(x, 90 + (x - CX0) * 0.62, pk);
  const my = (y: number) => lerp(y, 470 + (y - CB) * 0.78, pk);
  const map = (p: Pt) => ({ x: mx(p.x), y: my(p.y) });
  const chartO = smooth(clamp01((chip - 0.3) / 0.7));
  const ormF = v('ormF');
  const prmF = v('prmF');

  // the pool
  const rows = [];
  if (poolO > 0.01) {
    for (let r = 0; r < 6; r++) {
      const isB = r === 1;
      const rIn = isB ? 1 : smooth(stag(rowsIn, [0, 0, 1, 2, 3, 4][r], 5, 2));
      if (rIn <= 0) continue;
      const slide = (1 - rIn) * 500;
      const bob = 2.5 * Math.sin(2 * Math.PI * (life * 24 + r * 0.17));
      const beads = [];
      for (let i = 0; i < 5; i++) {
        let x = BX(i) + slide;
        let y = RY(r) + bob;
        let br = BR;
        if (isB) {
          // the hero chain: big in the middle, then into its row
          const hx = 640 + (i - 2) * 132;
          const hy = 330;
          x = lerp(hx, BX(i), smooth(settle));
          y = lerp(hy, RY(1), smooth(settle));
          br = lerp(38, BR, smooth(settle));
        }
        let st = beadState(r, i);
        let appear = 1;
        if (isB) {
          appear = smooth(clamp01(v('heroIn') * 6 - i * 0.9));
          if (st === 'bad' && v('crack') < 0.5) st = 'ok';
          if (st === 'grey' && clamp01(v('cascade') * 2.2 - (i - 3)) < 0.5) st = 'ok';
        }
        let glow = 0;
        if (isB && st === 'bad') glow = bump(v('crack')) + bump(v('spineU')) * 1.2;
        if (st === 'bad') glow += bump(stag(v('redU'), r, 6, 2)) * 1.4 + v('redU') * 0.4;
        if (i === MIN_AT[r]) glow += bump(stag(weakU, r, 6, 2));
        // trace along chain A
        if (r === 0) glow += Math.max(0, 1 - Math.abs(v('trace') * 5.5 - 0.5 - i)) * bump(v('trace')) * 1.6;
        const o = appear * lerp(1, 0.22, blur);
        // the process judge's grade ring
        const gu = clamp01(wash * 7 - i * 1.3 - r * 0.15);
        const g = GRADES[r][i];
        beads.push(
          <g key={i}>
            <Bead uid={UID} x={x} y={y} r={br} state={st} o={o} glow={glow * (1 - blur)} />
            {gu > 0 && (
              <circle
                cx={x}
                cy={y}
                r={br + 6}
                fill="none"
                stroke={mix(WRONG_LIT, PROCESS, g)}
                strokeWidth={4}
                strokeDasharray={`${2 * Math.PI * (br + 6) * g * gu} ${2 * Math.PI * (br + 6)}`}
                transform={`rotate(-90 ${x} ${y})`}
                strokeLinecap="round"
                opacity={o}
              />
            )}
          </g>,
        );
      }
      const x0 = (isB ? lerp(640 - 264, BX(0), smooth(settle)) : BX(0) + slide);
      const x1 = (isB ? lerp(640 + 264, BX(4), smooth(settle)) : BX(4) + slide);
      const yy = (isB ? lerp(330, RY(1), smooth(settle)) : RY(r)) + bob;
      const threadO = (isB ? clamp01(v('heroIn') * 3) : rIn) * lerp(1, 0.22, blur);
      // stamps
      const su = r === 1 ? v('luckU') : smooth(stag(v('stampsU'), [0, 0, 1, 2, 3, 4][r], 5, 1));
      rows.push(
        <g key={r} opacity={rIn}>
          <line x1={x0} y1={yy} x2={x1} y2={yy} stroke={GREYB} strokeWidth={3} opacity={threadO} />
          {beads}
          {su > 0.01 && (
            <g transform={`translate(${STAMP_X + slide},${RY(r) + bob}) scale(${lerp(1.8, 1, smooth(su))})`} opacity={smooth(su)}>
              <Stamp x={0} y={0} r={22} ok={STAMP_OK[r]} />
            </g>
          )}
          {/* the row's score: its weakest step */}
          {weakU > 0.01 && (
            <T x={SCORE_X} y={RY(r) + 10} s={30} c={mix(WRONG_LIT, PROCESS, SCORE[r])} o={smooth(stag(weakU, r, 6, 2)) * (1 - smooth(chip * 3))} w={700}>
              {SCORE[r].toFixed(2)}
            </T>
          )}
        </g>,
      );
    }
  }

  // pick ring: on B (outcome judge), then on A (process judge)
  const pickO = v('pickB');
  const ringY = lerp(RY(1), RY(0), smooth(jump));
  const ringCol = jump > 0.5 ? PROCESS : OUTCOME;

  // judges
  const ormO = v('ormU') * (1 - smooth(v('prmU')));
  const prmO = v('prmU');

  // line 8 bars (published)
  const pubU = v('pubU');
  const BAR_X = 730;
  const BAR_W = 450;

  return (
    <g>
      <CastDefs uid={UID} />
      <ellipse cx={640} cy={330} rx={560} ry={300} fill={`url(#${UID}-glow)`} opacity={0.16} />

      {/* ── the pool ── */}
      {poolO > 0.01 && (
        <g opacity={poolO} transform={`translate(${poolTx},${poolTy}) scale(${poolScale})`}>
          {/* outcome judge reads only the stamp column */}
          {blur > 0.01 && <rect x={STAMP_X - 34} y={RY(0) - 36} width={68} height={RY(5) - RY(0) + 72} rx={18} fill={OUTCOME} opacity={0.16 * blur} />}
          {/* the process judge's scan */}
          {wash > 0 && wash < 1 && <rect x={lerp(BX(0) - 40, BX(4) + 40, wash) - 6} y={RY(0) - 40} width={12} height={RY(5) - RY(0) + 80} rx={6} fill={PROCESS} opacity={0.35 * bump(wash)} />}
          {rows}
          {pickO > 0.01 && (
            <rect
              x={BX(0) - 46}
              y={ringY - 34}
              width={lerp(STAMP_X + 40, SCORE_X + 56, smooth(weakU)) - (BX(0) - 46)}
              height={68}
              rx={34}
              fill="none"
              stroke={ringCol}
              strokeWidth={lerp(3.5, 5, bump(jump))}
              opacity={pickO}
            />
          )}
        </g>
      )}

      {/* ── pool labels (full size only) ── */}
      {!inChip && (
        <g>
          <T x={640} y={418} s={30} c={SOFT} o={clamp01(v('heroIn') * 3) * (1 - smooth(settle))}>
            a chain = 5 steps
          </T>
          <g opacity={smooth(rowsIn)}>
            <T x={250} y={RY(2) + 26} s={72} a="end" w={800}>
              6
            </T>
            <T x={250} y={RY(3) + 16} s={26} c={DIM} a="end">
              example
            </T>
            <T x={250} y={RY(3) + 48} s={26} c={DIM} a="end">
              chains
            </T>
          </g>
          <T x={640} y={66} s={30} o={v('p8') * (1 - v('p8Out'))}>
            each step holds with probability 0.8
          </T>
          <T x={640} y={106} s={28} c="#f0c070" o={v('fifthU') * (1 - v('fifthOut'))}>
            a broken chain guesses right 1 in 5 (example)
          </T>
          {/* claim vs earned */}
          <g opacity={v('claimU') * (1 - v('claimOut'))}>
            <path d={`M${STAMP_X + 40},${RY(0) - 20}h12V${RY(2) + 20}h-12`} fill="none" stroke={SOFT} strokeWidth={2.5} />
            <T x={STAMP_X + 70} y={RY(1) - 4} s={30} a="start" w={700}>
              claim ✓: 3 chains
            </T>
            <T x={STAMP_X + 70} y={RY(1) + 34} s={30} a="start" c={RIGHT_LIT} o={v('earnedU')} w={700}>
              earned ✓: 2 chains
            </T>
          </g>
          {/* luck = logic */}
          <g opacity={v('sameU') * (1 - v('sameOut'))}>
            <T x={STAMP_X + 58} y={RY(0) + 9} s={28} a="start" c={RIGHT_LIT}>
              ✓ by logic
            </T>
            <T x={STAMP_X + 36} y={RY(1) + 9} s={28} a="start" c="#f0c070">
              = ✓ by luck
            </T>
          </g>
          {/* judges */}
          <Lens uid={UID} x={JUDGE.x} y={JUDGE.y + 4 * Math.sin(life * Math.PI * 50)} r={44} color={OUTCOME} o={ormO} rot={-90} />
          <T x={JUDGE.x} y={JUDGE.y + 84} s={30} c={OUTCOME} o={ormO * (1 - v('sameU'))} w={700}>
            outcome judge
          </T>
          <T x={JUDGE.x} y={JUDGE.y + 118} s={26} c={SOFT} o={ormO * (1 - v('sameU'))}>
            reads only the stamp
          </T>
          <Lens uid={UID} x={JUDGE.x} y={JUDGE.y + 4 * Math.sin(life * Math.PI * 50)} r={44} color={PROCESS} o={prmO} rot={-90} />
          <T x={JUDGE.x} y={JUDGE.y + 84} s={30} c={PROCESS} o={prmO} w={700}>
            process judge
          </T>
          <T x={JUDGE.x} y={JUDGE.y + 118} s={26} c={SOFT} o={prmO * (1 - weakU)}>
            grades each step 0 to 1
          </T>
          <T x={JUDGE.x} y={JUDGE.y + 118} s={26} c={SOFT} o={weakU}>
            score = lowest step
          </T>
          <T x={JUDGE.x} y={JUDGE.y + 148} s={22} c={DIM} o={weakU}>
            in this example
          </T>
          <T x={JUDGE.x} y={JUDGE.y + 178} s={22} c={DIM} o={weakU}>
            the paper: multiply them
          </T>
          <T x={640} y={80} s={32} c={PROCESS} o={v('solidLbl')} w={700}>
            picked: solid in all 5 steps
          </T>
        </g>
      )}

      {/* ── the chart ── */}
      {chartO > 0.01 && (
        <g opacity={chartO}>
          <line x1={mx(CX0 - 14)} y1={my(CB)} x2={mx(CX1 + 14)} y2={my(CB)} stroke={SOFT} strokeWidth={2} strokeOpacity={0.7} />
          <line x1={mx(CX0 - 14)} y1={my(cy(1))} x2={mx(CX1 + 14)} y2={my(cy(1))} stroke={SOFT} strokeOpacity={0.1} strokeWidth={1.5} />
          <T x={mx(CX0 - 24)} y={my(cy(1)) + 8} s={24} c={DIM} a="end" o={1 - pk}>
            100%
          </T>
          {NS.map((n, i) => (
            <T key={n} x={mx(cx(i))} y={my(CB) + 32} s={24} c={SOFT} o={i === 0 || i === 7 ? 1 : 1 - pk}>
              {String(n)}
            </T>
          ))}
          <T x={(CX0 + CX1) / 2} y={CB + 66} s={26} c={DIM} o={1 - pk}>
            chains to pick from
          </T>
          <T x={CX0 + 10} y={CT - 22} s={26} c={DIM} a="start" o={(1 - pk) * (1 - v('p94'))}>
            how often the pick is truly solid
          </T>
          {/* the floor */}
          {v('baseU') > 0.01 && (
            <g>
              <line x1={mx(CX0 - 14)} y1={my(cy(BASE))} x2={mx(lerp(CX0 - 14, CX1 + 14, v('baseU')))} y2={my(cy(BASE))} stroke={SOFT} strokeWidth={2.5} strokeDasharray="9 7" opacity={0.8} />
              <text x={CX1} y={cy(BASE) + 38} fontSize={28} fontWeight={600} fill={SOFT} textAnchor="end" opacity={v('baseU') * (1 - pk) * (1 - smooth(v('garbage') * 3))} stroke="rgba(10,12,18,0.82)" strokeWidth={4} paintOrder="stroke">
                {'base rate: 0.8'}
                <tspan dy={-12} fontSize={20}>
                  5
                </tspan>
                <tspan dy={12}>{' = 0.33'}</tspan>
              </text>
            </g>
          )}
          {/* spray of trials collapsing into the first point */}
          {v('sprayU') > 0 && v('sprayU') < 1 && (
            <g>
              {SPRAY.map((d, i) => {
                const u = v('sprayU');
                const k = 1 - smooth(u);
                return <circle key={i} cx={cx(0) + Math.cos(d.a) * d.d * k * 0.6 + 60 * k} cy={cy(CURVE[0].orm) + Math.sin(d.a) * d.d * k * 0.5} r={3.5} fill={d.solid ? RIGHT_LIT : SOFT} opacity={0.75 * bump(u * 0.9 + 0.1)} />;
              })}
            </g>
          )}
          {v('sprayU') > 0.6 && <circle cx={mx(cx(0))} cy={my(cy(CURVE[0].orm))} r={8} fill={INK} />}
          <T x={CX0 + 40} y={cy(0.5)} s={28} c={SOFT} a="start" o={smooth(clamp01(v('sprayU') * 4)) * (1 - v('noisyOut'))}>
            4,000 trials per sample count
          </T>
          {/* two judges, the same noise */}
          {v('noisyU') > 0.01 && (
            <g opacity={v('noisyU') * (1 - v('noisyOut'))}>
              {[OUTCOME, PROCESS].map((c, i) => {
                const jit = 6 * Math.sin(life * Math.PI * 2 * 70) + 3 * Math.sin(life * Math.PI * 2 * 113);
                return (
                  <g key={i}>
                    <Lens uid={UID} x={870 + i * 120} y={150 + jit} r={34} color={c} rot={-90} />
                  </g>
                );
              })}
              <T x={930} y={228} s={28} c={SOFT}>
                both judges equally noisy
              </T>
            </g>
          )}
          {/* outcome judge curve */}
          {ormF > 0 && (
            <g>
              <path d={partial(ORM_PTS.map(map), ormF)} fill="none" stroke={OUTCOME} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
              {ORM_PTS.map((p, i) => (i <= ormF + 0.001 ? <circle key={i} cx={mx(p.x)} cy={my(p.y)} r={6} fill={OUTCOME} /> : null))}
              {ormF < 7 && <circle cx={mx(headAt(ORM_PTS, ormF).x)} cy={my(headAt(ORM_PTS, ormF).y)} r={8} fill={OUTCOME} />}
              <g opacity={v('o70') * (1 - pk)}>
                <line x1={cx(2)} y1={cy(0.7)} x2={CX1 + 14} y2={cy(0.7)} stroke={OUTCOME} strokeWidth={2} strokeDasharray="6 6" opacity={0.7} />
                <T x={CX1} y={cy(0.7) + 40} s={30} c={OUTCOME} a="end" w={700}>
                  outcome judge: ceiling about 70%
                </T>
              </g>
            </g>
          )}
          {/* process judge curve */}
          {prmF > 0 && (
            <g>
              <path d={partial(PRM_PTS.map(map), prmF)} fill="none" stroke={PROCESS} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
              {PRM_PTS.map((p, i) => (i <= prmF + 0.001 ? <circle key={i} cx={mx(p.x)} cy={my(p.y)} r={6} fill={PROCESS} /> : null))}
              {prmF < 7 && <circle cx={mx(headAt(PRM_PTS, prmF).x)} cy={my(headAt(PRM_PTS, prmF).y)} r={8} fill={PROCESS} />}
              <g opacity={v('p94') * (1 - pk)}>
                <T x={PRM_PTS[3].x + 18} y={PRM_PTS[3].y + 44} s={30} c={PROCESS} a="start" w={700}>
                  process judge: 94% at 8
                </T>
              </g>
              <g opacity={v('p999') * (1 - pk)}>
                <T x={PRM_PTS[7].x} y={PRM_PTS[7].y - 18} s={30} c={PROCESS} a="end" w={700}>
                  99.9% at 128
                </T>
              </g>
            </g>
          )}
          {/* lucky garbage: right stamps over cracked beads */}
          {v('garbage') > 0.01 && v('garbageOut') < 1 && (
            <g opacity={1 - v('garbageOut')}>
              {GARB.map((brk, j) => {
                const u = smooth(stag(v('garbage'), j, GARB.length, 2));
                if (u <= 0) return null;
                const col = j % 2;
                const row = Math.floor(j / 2);
                const x0 = 820 + col * 180;
                const y0 = 355 + row * 25 - (1 - u) * 20;
                return (
                  <g key={j} opacity={u}>
                    <line x1={x0} y1={y0} x2={x0 + 4 * 24} y2={y0} stroke={GREYB} strokeWidth={2} />
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Bead key={i} uid={UID} x={x0 + i * 24} y={y0} r={9} state={i < brk ? 'ok' : i === brk ? 'bad' : 'grey'} />
                    ))}
                    <Stamp x={x0 + 4 * 24 + 30} y={y0} r={10} ok />
                  </g>
                );
              })}
              <T x={800} y={386} s={28} c={SOFT} a="end" o={v('apartU')}>
                right answer, broken chain:
              </T>
              <T x={800} y={420} s={28} c={SOFT} a="end" o={v('apartU')}>
                look the same
              </T>
            </g>
          )}
          {/* line 8: the toy's gap */}
          {pk > 0.01 && (
            <g opacity={smooth((panel - 0.5) * 2)}>
              <T x={mx((CX0 + CX1) / 2)} y={150} s={30} o={v('toyU')} w={700}>
                our toy example
              </T>
              <path d={`M${mx(CX1) + 18},${my(cy(CURVE[7].prm))}h10V${my(cy(CURVE[7].orm))}h-10`} fill="none" stroke={SOFT} strokeWidth={2.5} />
              <T x={mx(CX1) + 38} y={(my(cy(CURVE[7].prm)) + my(cy(CURVE[7].orm))) / 2 + 2} s={26} a="start" c={SOFT}>
                about
              </T>
              <T x={mx(CX1) + 38} y={(my(cy(CURVE[7].prm)) + my(cy(CURVE[7].orm))) / 2 + 32} s={26} a="start" c={SOFT}>
                30 points
              </T>
            </g>
          )}
        </g>
      )}

      {/* ── line 8: the published bars ── */}
      {pubU > 0.01 && (
        <g opacity={smooth(pubU * 1.5)}>
          <T x={BAR_X} y={168} s={32} a="start" w={700}>
            published, 1,860 samples
          </T>
          {[
            { name: 'process judge', val: 0.782, c: PROCESS, y: 250 },
            { name: 'outcome judge', val: 0.724, c: OUTCOME, y: 340 },
          ].map((b) => (
            <g key={b.name}>
              <T x={BAR_X} y={b.y - 14} s={28} a="start" c={b.c} w={700}>
                {b.name}
              </T>
              <rect x={BAR_X} y={b.y} width={BAR_W} height={30} rx={8} fill="#232733" />
              <rect x={BAR_X} y={b.y} width={BAR_W * b.val * smooth(pubU)} height={30} rx={8} fill={b.c} />
              <T x={BAR_X + BAR_W * b.val - 10} y={b.y - 14} s={30} a="end" c={INK} w={800}>
                {`${(b.val * 100).toFixed(1)}%`}
              </T>
            </g>
          ))}
          <T x={BAR_X} y={420} s={28} a="start" c={SOFT}>
            78.2 − 72.4 = 5.8 points
          </T>
          <T x={BAR_X} y={456} s={26} a="start" c={DIM}>
            same shape, much smaller gap
          </T>
        </g>
      )}

      {/* ── a bead forks: the next chapter ── */}
      {v('forkU') > 0.01 && (
        <g transform="translate(1010,96)">
          {[-1, 0, 1].map((k) => {
            const u = smooth(v('forkU'));
            return (
              <g key={k}>
                <line x1={0} y1={0} x2={90 * u} y2={k * 34 * u} stroke={k === 0 ? RIGHT_LIT : GREYB} strokeWidth={3} />
                <Bead uid={UID} x={90 * u} y={k * 34 * u} r={12} state={k === 0 ? 'ok' : 'grey'} o={u} />
              </g>
            );
          })}
          <Bead uid={UID} x={0} y={0} r={18} state="ok" o={smooth(v('forkU') * 2)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
