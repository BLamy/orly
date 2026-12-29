// Jeva: Fresh Decisions, chapter 2: candidates ride a score ruler; competition splits a ribbon into shares,
// coverage reads the best score against a red threshold on a meter, and the rest of the open ribbon is null.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CastDefs,
  Crown,
  DIM,
  INK,
  Label,
  OPT,
  OptionDisc,
  SOFT,
  THRESH,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  textWidth,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'jeva-fresh-decisions-2';

// ── the numbers (τ_dec = 0.20, τ_cov = 0.15, b_cov = 0.50, from the paper's Figure 4) ──
const TAU_DEC = 0.2;
const TAU_COV = 0.15;
const B_COV = 0.5;
const softmax = (xs: number[]) => {
  const ex = xs.map((x) => Math.exp(x / TAU_DEC));
  const s = ex.reduce((a, b) => a + b, 0);
  return ex.map((e) => e / s);
};
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const Q2 = softmax([0.8, 0.6]); // 0.731, 0.269 (the same for 0.3, 0.1)
const Q3 = softmax([0.3, 0.1, 0.2]); // 0.506, 0.186, 0.307
const RHO_HI = sigmoid((0.8 - B_COV) / TAU_COV); // 0.881
const RHO_LO = sigmoid((0.3 - B_COV) / TAU_COV); // 0.209
const pct = (v: number) => `${Math.round(v * 100)}%`;

// ── layout ──
const RX0 = 90;
const RX1 = 850;
const sx = (v: number) => RX0 + (RX1 - RX0) * v;
const RY = 196; // the ruler
const DISC_Y = RY - 52;
const R1Y = 326; // ribbon 1 top
const R2Y = 434; // ribbon 2 top
const RH = 56;
const MCX = 1070; // meter
const MCY = 250;
const MR = 132;
const meterPt = (u: number, r = MR): [number, number] => {
  const a = Math.PI * (1 - u);
  return [MCX + Math.cos(a) * r, MCY - Math.sin(a) * r];
};
const FALSE_C = '#55657e';
const TRUE_C = '#e9eef6';
const SCORE_C = ['#55657e', '#97a6bd', '#e9eef6'];
const COVER = '#2dd4bf';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const L = voice.on.bind(voice);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', { x: 300, y: 214, k: 1.75 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: L(1, 'Competition') - 0.3, dur: 1.4, ease: ease.move });

  // line 0 — a favourite among poor options
  const ruler = tl.channel('ruler', 0);
  tl.tween(ruler, 1, { at: 0, dur: 1.0, ease: ease.draw });
  const mk = tl.channel('mk', 0); // markers appear
  tl.tween(mk, 1, { at: 0.3, dur: 0.6, ease: ease.enter });
  const strong = tl.channel('strong', 0); // dim → bright when they become the example
  const sA = tl.channel('sA', 0.22);
  const sB = tl.channel('sB', 0.13);
  const sC = tl.channel('sC', 0.2);
  const favLab = tl.channel('favLab', 0);
  tl.tween(favLab, 1, { at: L(0, 'favorite'), dur: 0.4, ease: ease.enter });
  tl.tween(favLab, 0, { at: L(1, 'Competition'), dur: 0.4, ease: ease.move });
  const neq = tl.channel('neq', 0);
  tl.tween(neq, 1, { at: L(0, 'poor answer'), dur: 0.5, ease: ease.enter });
  tl.tween(neq, 0, { at: L(0, 'separates') - 0.1, dur: 0.4, ease: ease.move });
  const jobs = tl.channel('jobs', 0);
  tl.tween(jobs, 1, { at: L(0, 'competition'), dur: 0.5, ease: ease.enter });
  tl.tween(jobs, 0, { at: L(1, 'Competition') + 0.2, dur: 0.4, ease: ease.move });
  const cov0 = tl.channel('cov0', 0);
  tl.tween(cov0, 1, { at: L(0, 'coverage'), dur: 0.5, ease: ease.enter });
  tl.tween(cov0, 0, { at: L(1, 'Competition') + 0.4, dur: 0.4, ease: ease.move });

  // line 1 — competition: shares
  const ex = tl.channel('ex', 0); // the "an example" tag
  tl.tween(ex, 1, { at: L(1, 'Competition'), dur: 0.5, ease: ease.enter });
  tl.tween(strong, 1, { at: L(1, 'Competition'), dur: 0.8, ease: ease.enter });
  tl.tween(sA, 0.8, { at: L(1, 'Competition'), dur: 1.1, ease: ease.move });
  tl.tween(sB, 0.6, { at: L(1, 'Competition'), dur: 1.1, ease: ease.move });
  const scoreLab = tl.channel('scoreLab', 0);
  tl.tween(scoreLab, 1, { at: L(1, 'Competition') + 0.9, dur: 0.4, ease: ease.enter });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: L(1, 'Competition') + 0.5, dur: 0.5, ease: ease.enter });
  const r1 = tl.channel('r1', 0);
  tl.tween(r1, 1, { at: L(1, 'score differences'), dur: 1.4, ease: ease.move });
  const r1Lab = tl.channel('r1Lab', 0);
  tl.tween(r1Lab, 1, { at: L(1, 'score differences'), dur: 0.5, ease: ease.enter });
  const rule1 = tl.channel('rule1', 0);
  tl.tween(rule1, 1, { at: L(1, 'into'), dur: 0.5, ease: ease.enter });
  tl.tween(rule1, 0, { at: voice.at(3) - 0.3, dur: 0.4, ease: ease.move });
  const swell = tl.channel('swell', 0);
  tl.tween(swell, 1, { at: L(1, 'first'), dur: 1.6, ease: ease.linear });
  const pctLab = tl.channel('pctLab', 0);
  tl.tween(pctLab, 1, { at: L(1, 'seventy') - 0.1, dur: 0.4, ease: ease.enter });

  // line 2 — lower both scores
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: L(2, 'Lower'), dur: 0.4, ease: ease.enter });
  tl.tween(sA, 0.3, { at: L(2, 'Lower'), dur: 1.4, ease: ease.move });
  tl.tween(sB, 0.1, { at: L(2, 'Lower'), dur: 1.4, ease: ease.move });
  const shift = tl.channel('shift', 0);
  tl.tween(shift, 1, { at: L(2, 'same amount'), dur: 0.5, ease: ease.enter });
  tl.tween(shift, 0, { at: L(2, 'absolute') - 0.4, dur: 0.4, ease: ease.move });
  const same1 = tl.channel('same1', 0);
  tl.tween(same1, 1, { at: L(2, 'relative'), dur: 0.4, ease: ease.enter });
  tl.tween(same1, 0, { at: voice.at(3) + 0.6, dur: 0.4, ease: ease.move });
  const glint = tl.channel('glint', 0);
  tl.tween(glint, 1, { at: L(2, 'relative'), dur: 1.4, ease: ease.linear });
  const support = tl.channel('support', 0);
  tl.tween(support, 1, { at: L(2, 'absolute'), dur: 0.4, ease: ease.enter });
  tl.tween(support, 0, { at: voice.at(3) + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });

  // line 3 — coverage: the best score against a threshold, through a sigmoid
  tl.tween(sA, 0.8, { at: L(3, 'Coverage'), dur: 1.1, ease: ease.move });
  tl.tween(sB, 0.6, { at: L(3, 'Coverage'), dur: 1.1, ease: ease.move });
  const best = tl.channel('best', 0);
  tl.tween(best, 1, { at: L(3, 'strongest'), dur: 1.4, ease: ease.linear });
  const thr = tl.channel('thr', 0);
  tl.tween(thr, 1, { at: L(3, 'learned') - 0.1, dur: 0.8, ease: ease.move });
  const gap = tl.channel('gap', 0);
  tl.tween(gap, 1, { at: L(3, 'threshold') + 0.1, dur: 0.6, ease: ease.enter });
  const meter = tl.channel('meter', 0);
  tl.tween(meter, 1, { at: L(3, 'sigmoid'), dur: 0.6, ease: ease.enter });
  const rho = tl.channel('rho', 0);
  tl.tween(rho, RHO_HI, { at: L(3, 'converts'), dur: 1.2, ease: ease.move });
  const f3 = tl.channel('f3', 0);
  tl.tween(f3, 1, { at: L(3, 'margin'), dur: 0.5, ease: ease.enter });
  tl.tween(f3, 0, { at: L(4, 'lower'), dur: 0.3, ease: ease.move });
  const anyQ = tl.channel('anyQ', 0);
  tl.tween(anyQ, 1, { at: L(3, 'answer'), dur: 0.5, ease: ease.enter });
  tl.tween(anyQ, 0, { at: L(4, 'falls'), dur: 0.4, ease: ease.move });

  // line 4 — lower scores: coverage falls, the shares stay
  tl.tween(sA, 0.3, { at: L(4, 'lower'), dur: 1.1, ease: ease.move });
  tl.tween(sB, 0.1, { at: L(4, 'lower'), dur: 1.1, ease: ease.move });
  const ghostNeedle = tl.channel('ghostNeedle', 0);
  tl.tween(ghostNeedle, 1, { at: L(4, 'eighty') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(rho, RHO_LO, { at: L(4, 'percent') - 0.05, dur: 1.0, ease: ease.move });
  const f4 = tl.channel('f4', 0);
  tl.tween(f4, 1, { at: L(4, 'twenty'), dur: 0.5, ease: ease.enter });
  tl.tween(f4, 0, { at: L(5, 'scales') - 0.5, dur: 0.4, ease: ease.move });
  const same2 = tl.channel('same2', 0);
  tl.tween(same2, 1, { at: L(4, 'relative'), dur: 0.4, ease: ease.enter });
  tl.tween(same2, 0, { at: L(5, 'open') + 0.4, dur: 0.4, ease: ease.move });
  const glint2 = tl.channel('glint2', 0);
  tl.tween(glint2, 1, { at: L(4, 'relative'), dur: 1.4, ease: ease.linear });
  tl.tween(gap, 0, { at: L(5, 'open'), dur: 0.4, ease: ease.move });
  tl.tween(ghostNeedle, 0, { at: L(5, 'open'), dur: 0.4, ease: ease.move });

  // line 5 — open choice: scale by coverage, the rest is null
  const born = tl.channel('born', 0);
  tl.tween(born, 1, { at: L(5, 'open'), dur: 1.0, ease: ease.move });
  const scale2 = tl.channel('scale2', 1);
  tl.tween(scale2, RHO_LO, { at: L(5, 'scales'), dur: 1.3, ease: ease.move });
  const f5 = tl.channel('f5', 0);
  tl.tween(f5, 1, { at: L(5, 'scales') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(f5, 0, { at: voice.end(5) + 1.8, dur: 0.4, ease: ease.move });
  const nullIn = tl.channel('nullIn', 0);
  tl.tween(nullIn, 1, { at: L(5, 'belongs') - 0.1, dur: 1.0, ease: ease.move });
  const f5n = tl.channel('f5n', 0);
  tl.tween(f5n, 1, { at: L(5, 'belongs'), dur: 0.5, ease: ease.enter });
  tl.tween(f5n, 0, { at: voice.end(5) + 1.8, dur: 0.4, ease: ease.move });
  const noneLab = tl.channel('noneLab', 0);
  tl.tween(noneLab, 1, { at: L(5, 'no acceptable'), dur: 0.5, ease: ease.enter });
  tl.tween(noneLab, 0, { at: L(6, 'Competition'), dur: 0.4, ease: ease.move });

  // line 6 — a weaker candidate: coverage unchanged, competition redistributes
  const cIn = tl.channel('cIn', 0);
  tl.tween(cIn, 1, { at: L(6, 'weaker') - 0.1, dur: 0.7, ease: ease.enter });
  const unch = tl.channel('unch', 0);
  tl.tween(unch, 1, { at: L(6, 'leaves'), dur: 0.4, ease: ease.enter });
  tl.tween(unch, 0, { at: L(6, 'Competition'), dur: 0.4, ease: ease.move });
  const meterPulse = tl.channel('meterPulse', 0);
  tl.tween(meterPulse, 1, { at: L(6, 'leaves'), dur: 1.4, ease: ease.linear });
  const held = tl.channel('held', 0);
  tl.tween(held, 1, { at: L(6, 'held'), dur: 0.4, ease: ease.enter });
  tl.tween(held, 0, { at: L(7, 'fixed') - 0.2, dur: 0.3, ease: ease.move });
  const three = tl.channel('three', 0); // shares re-divide among three
  tl.tween(three, 1, { at: L(6, 'redistributes'), dur: 1.3, ease: ease.move });

  // line 7 — in a full request the scores can move
  const fixedNote = tl.channel('fixedNote', 0);
  tl.tween(fixedNote, 1, { at: L(7, 'fixed') + 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(fixedNote, 0, { at: L(7, 'full') - 0.3, dur: 0.3, ease: ease.move });
  const fullNote = tl.channel('fullNote', 0);
  tl.tween(fullNote, 1, { at: L(7, 'full'), dur: 0.4, ease: ease.enter });
  tl.tween(fullNote, 0, { at: voice.at(8) + 1.0, dur: 0.4, ease: ease.move });
  const wob = tl.channel('wob', 0);
  tl.tween(wob, 1, { at: L(7, 'adding'), dur: 0.6, ease: ease.enter });
  tl.tween(wob, 0, { at: voice.at(8) + 0.6, dur: 0.6, ease: ease.move });

  // line 8 — closed and open choice
  const closedLab = tl.channel('closedLab', 0);
  tl.tween(closedLab, 1, { at: L(8, 'closed'), dur: 0.4, ease: ease.enter });
  const crownA = tl.channel('crownA', 0);
  tl.tween(crownA, 1, { at: L(8, 'conditional') - 0.1, dur: 0.5, ease: ease.pop });
  const openLab = tl.channel('openLab', 0);
  tl.tween(openLab, 1, { at: L(8, 'open'), dur: 0.4, ease: ease.enter });
  const crownN = tl.channel('crownN', 0);
  tl.tween(crownN, 1, { at: L(8, 'allows'), dur: 0.5, ease: ease.pop });
  const tieLab = tl.channel('tieLab', 0);
  tl.tween(tieLab, 1, { at: L(8, 'wins') - 0.1, dur: 0.4, ease: ease.enter });

  // line 9 — two more readings, made-up numbers
  const away = tl.channel('away', 0); // ruler, meter, markers step aside
  tl.tween(away, 1, { at: voice.at(9) - 0.4, dur: 0.6, ease: ease.move });
  for (const ch of [closedLab, openLab, crownA, crownN, tieLab]) tl.tween(ch, 0, { at: voice.at(9) - 0.4, dur: 0.5, ease: ease.move });
  const boolMix = tl.channel('boolMix', 0);
  tl.tween(boolMix, 1, { at: L(9, 'Boolean'), dur: 0.9, ease: ease.move });
  const boolOut = tl.channel('boolOut', 0);
  tl.tween(boolOut, 1, { at: L(9, 'true'), dur: 1.0, ease: ease.move });
  const scoreMix = tl.channel('scoreMix', 0);
  tl.tween(scoreMix, 1, { at: L(9, 'score') - 0.1, dur: 0.9, ease: ease.move });
  const prod = tl.channel('prod', 0);
  tl.tween(prod, 1, { at: L(9, 'using'), dur: 0.6, ease: ease.enter });
  const sumOut = tl.channel('sumOut', 0);
  tl.tween(sumOut, 1, { at: L(9, 'conditional'), dur: 0.9, ease: ease.move });

  // line 10 — two readings of the same decision
  const back = voice.at(10) - 0.2;
  tl.tween(away, 0, { at: back + 0.3, dur: 0.8, ease: ease.move });
  for (const ch of [boolMix, scoreMix, boolOut, prod, sumOut]) tl.tween(ch, 0, { at: back, dur: 0.6, ease: ease.move });
  const which = tl.channel('which', 0);
  tl.tween(which, 1, { at: L(10, 'which'), dur: 0.5, ease: ease.enter });
  const anyGood = tl.channel('anyGood', 0);
  tl.tween(anyGood, 1, { at: L(10, 'coverage'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, cam, ruler, mk, strong, sA, sB, sC, favLab, neq, jobs, cov0, ex, scoreLab, ticks, r1, r1Lab, rule1, swell, pctLab,
    ghost, shift, same1, glint, support, best, thr, gap, meter, rho, f3, anyQ, ghostNeedle, f4, same2, glint2,
    born, scale2, f5, nullIn, f5n, noneLab, cIn, unch, meterPulse, held, three, fixedNote, fullNote, wob,
    closedLab, crownA, openLab, crownN, tieLab, away, boolMix, boolOut, scoreMix, prod, sumOut, which, anyGood,
  };
}
const scene = buildScene();

interface Block {
  w: number;
  fill: string;
  label?: string;
  labelOp?: number;
  dark?: boolean;
  glow?: number;
}

/** A ribbon: blocks laid left to right, each as wide as its share. */
function Ribbon({ x, y, w, blocks, t, opacity = 1, glint = 0 }: { x: number; y: number; w: number; blocks: Block[]; t: number; opacity?: number; glint?: number }) {
  if (opacity <= 0.01) return null;
  let cx = x;
  const id = `${UID}-rib-${Math.round(y)}`;
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={id}>
          <rect x={x} y={y} width={w} height={RH} rx={12} />
        </clipPath>
        <linearGradient id={`${id}-gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.28} />
          <stop offset="45%" stopColor="#ffffff" stopOpacity={0.04} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0.25} />
        </linearGradient>
      </defs>
      <rect x={x - 4} y={y - 4} width={w + 8} height={RH + 8} rx={15} fill="#0c1424" stroke="#5c6b86" strokeOpacity={0.5} strokeWidth={1.5} />
      <g clipPath={`url(#${id})`}>
        {blocks.map((b, i) => {
          const bx = cx;
          cx += b.w;
          if (b.w <= 0.3) return null;
          return (
            <g key={i}>
              <rect x={bx} y={y} width={Math.max(0, b.w - 2)} height={RH} fill={b.fill} />
              {b.glow && b.glow > 0.01 ? <rect x={bx} y={y} width={Math.max(0, b.w - 2)} height={RH} fill="#ffffff" fillOpacity={0.25 * b.glow} /> : null}
            </g>
          );
        })}
        <rect x={x} y={y} width={w} height={RH} fill={`url(#${id}-gloss)`} />
        {glint > 0.01 && glint < 0.99 ? <path d={`M${x - 80 + (w + 160) * glint},${y + RH} l20,${-RH} h50 l-20,${RH} Z`} fill="#ffffff" fillOpacity={0.25} /> : null}
        <rect x={x + ((t * 40) % (w + 200)) - 100} y={y + 4} width={90} height={3} rx={1.5} fill="#ffffff" fillOpacity={0.12} />
      </g>
      {(() => {
        let lx = x;
        return blocks.map((b, i) => {
          const bx = lx;
          lx += b.w;
          if (!b.label || (b.labelOp ?? 1) <= 0.01) return null;
          const tw = textWidth(b.label, 28, 700);
          if (tw + 12 > b.w) return null;
          return (
            <text key={i} x={bx + b.w / 2} y={y + RH / 2 + 10} textAnchor="middle" fontSize={28} fontWeight={700} fontFamily={ui} fill={b.dark === false ? INK : '#06101f'} fillOpacity={b.labelOp ?? 1}>
              {b.label}
            </text>
          );
        });
      })()}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const k = scene;
  const t = s.get(k.life);
  const away = s.get(k.away);
  const stay = 1 - away;
  const W = RX1 - RX0;

  // the shares
  const three = s.get(k.three);
  const q = [lerp(Q2[0], Q3[0], three), lerp(Q2[1], Q3[1], three), Q3[2] * three];
  const r1 = s.get(k.r1);
  const born = s.get(k.born);
  const scale2 = s.get(k.scale2);
  const nullIn = s.get(k.nullIn);
  const rho = s.get(k.rho);
  const boolMix = s.get(k.boolMix);
  const scoreMix = s.get(k.scoreMix);

  const sA = s.get(k.sA);
  const sB = s.get(k.sB);
  const sC = s.get(k.sC);
  const cIn = s.get(k.cIn);
  const strong = s.get(k.strong);
  const mk = s.get(k.mk);
  const thr = s.get(k.thr);
  const best = Math.max(sA, sB, cIn > 0.5 ? sC : 0);
  const wob = s.get(k.wob);

  const pctOn = s.get(k.pctLab);
  const q2Label = three < 0.02;
  const q3Label = three > 0.98;

  // the ribbon's y while the two readouts take the stage
  const r1y = lerp(R1Y, 214, away);
  const r2y = lerp(R2Y, 392, away);
  const r2yNow = lerp(r1y, r2y, smooth(born));

  const ribbon1: Block[] = [
    { w: W * q[0] * smooth(r1), fill: `url(#${UID}-rA)`, label: q2Label ? `A ${pct(Q2[0])}` : q3Label ? `A ${pct(Q3[0])}` : undefined, labelOp: q3Label ? 1 : pctOn, glow: bump(s.get(k.swell)) + s.get(k.crownA) * 0.6 + s.get(k.which) * 0.5 },
    { w: W * q[1] * smooth(r1), fill: `url(#${UID}-rB)`, label: q2Label ? `B ${pct(Q2[1])}` : q3Label ? 'B' : undefined, labelOp: q3Label ? 1 : pctOn },
    { w: W * q[2] * smooth(r1), fill: `url(#${UID}-rC)`, label: 'C' },
  ];
  const ribbon2: Block[] = [
    { w: W * q[0] * scale2, fill: `url(#${UID}-rA)`, label: q2Label && scale2 < 0.25 ? `A ${pct(Q2[0] * RHO_LO)}` : q2Label && scale2 > 0.99 ? `A ${pct(Q2[0])}` : 'A', labelOp: 1 },
    { w: W * q[1] * scale2, fill: `url(#${UID}-rB)`, label: q2Label && scale2 > 0.99 ? `B ${pct(Q2[1])}` : undefined },
    { w: W * q[2] * scale2, fill: `url(#${UID}-rC)` },
    {
      w: W * (1 - scale2) * nullIn,
      fill: `url(#${UID}-null)`,
      label: s.get(k.noneLab) > 0.5 ? `null ${pct(1 - RHO_LO)}: none acceptable` : `null ${pct(1 - RHO_LO)}`,
      dark: false,
      labelOp: clamp01((nullIn - 0.6) / 0.4),
      glow: s.get(k.crownN) * 0.5 + s.get(k.anyGood) * 0.4,
    },
  ];
  const boolBlocks: Block[] = [
    { w: W * 0.2, fill: FALSE_C, label: 'false 20%', dark: false },
    { w: W * 0.8, fill: TRUE_C, label: 'true 80%', glow: bump(s.get(k.boolOut)) },
  ];
  const scoreBlocks: Block[] = [
    { w: W * 0.2, fill: SCORE_C[0], label: '0 · 20%', dark: false },
    { w: W * 0.3, fill: SCORE_C[1], label: '1 · 30%' },
    { w: W * 0.5, fill: SCORE_C[2], label: '2 · 50%' },
  ];

  const markers = [
    { L: 'A', v: sA, show: mk, wph: 0 },
    { L: 'B', v: sB, show: mk, wph: 2.1 },
    { L: 'C', v: sC, show: cIn, wph: 4.2 },
  ];
  const fmt = (v: number) => (Math.abs(v * 10 - Math.round(v * 10)) < 0.004 ? v.toFixed(1) : '');
  const needleU = rho;
  const coverTxt = pct(rho);
  const rhoSettled = Math.abs(rho - RHO_HI) < 0.004 || Math.abs(rho - RHO_LO) < 0.004;

  return (
    <Camera {...s.get(k.cam)}>
      <CastDefs uid={UID} />
      <defs>
        {(['A', 'B', 'C'] as const).map((Lt) => (
          <linearGradient key={Lt} id={`${UID}-r${Lt}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={mix(OPT[Lt], '#ffffff', 0.25)} />
            <stop offset="100%" stopColor={mix(OPT[Lt], '#000000', 0.2)} />
          </linearGradient>
        ))}
        <linearGradient id={`${UID}-track`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3a4a66" />
          <stop offset="100%" stopColor="#7b8db0" />
        </linearGradient>
        <linearGradient id={`${UID}-cov`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={THRESH} />
          <stop offset="50%" stopColor="#f5c26b" />
          <stop offset="100%" stopColor={COVER} />
        </linearGradient>
      </defs>

      {/* ── the ruler ── */}
      <g opacity={stay}>
        {(() => {
          const u = smooth(s.get(k.ruler));
          const x1 = lerp(RX0, RX1, u);
          return (
            <g>
              <line x1={RX0} y1={RY} x2={x1} y2={RY} stroke={`url(#${UID}-track)`} strokeWidth={6} strokeLinecap="round" />
              {Array.from({ length: 21 }, (_, i) => {
                const x = sx(i / 20);
                if (x > x1) return null;
                const major = i % 10 === 0;
                return <line key={i} x1={x} y1={RY - (major ? 12 : 6)} x2={x} y2={RY + (major ? 12 : 6)} stroke="#9fb0cc" strokeOpacity={major ? 0.8 : 0.4} strokeWidth={major ? 2 : 1.2} />;
              })}
              {/* drifting light along the track */}
              {u > 0.99 ? [0, 0.25, 0.5, 0.75].map((o) => <circle key={o} cx={sx((t * 0.06 + o) % 1)} cy={RY} r={2.4} fill="#dbe6f7" fillOpacity={0.5} />) : null}
            </g>
          );
        })()}
        {/* support: from zero up to the best score */}
        {mk > 0.01 ? (
          <g>
            <line x1={RX0} y1={RY} x2={sx(best)} y2={RY} stroke="#e8eef8" strokeOpacity={0.25 + 0.55 * Math.max(s.get(k.support), s.get(k.cov0))} strokeWidth={10} strokeLinecap="round" />
            {s.get(k.support) > 0.01 ? (
              <g opacity={s.get(k.support)}>
                <line x1={sx(0.8)} y1={RY - 14} x2={sx(0.8)} y2={RY + 14} stroke="#e8eef8" strokeWidth={2} strokeDasharray="3 3" />
                <Label x={RX0} y={RY + 70} text="support fell" size={28} color={INK} anchor="start" weight={700} />
              </g>
            ) : null}
          </g>
        ) : null}
        <Label x={RX0} y={RY + 70} text="coverage: is any one good enough?" size={28} color={INK} anchor="start" opacity={s.get(k.cov0)} />
        <g opacity={s.get(k.ticks)}>
          <Label x={sx(0)} y={RY + 36} text="0" size={24} color={DIM} opacity={1 - thr} />
          <Label x={sx(1)} y={RY + 36} text="1" size={24} color={DIM} opacity={1 - thr} />
          <Label x={sx(0.5)} y={RY + 36} text="0.5" size={24} color={DIM} opacity={1 - thr} />
        </g>

        {/* threshold */}
        {thr > 0.01 ? (
          <g opacity={clamp01(thr * 2)}>
            <line x1={sx(B_COV)} y1={RY + 18} x2={sx(B_COV)} y2={lerp(RY + 18, 92, smooth(thr))} stroke={THRESH} strokeWidth={3} strokeDasharray="9 6" />
            <Label x={sx(B_COV)} y={80} text="threshold 0.50" size={28} color={THRESH} weight={700} opacity={clamp01(thr * 1.5 - 0.5)} />
          </g>
        ) : null}

        {/* the gap from the best score to the threshold */}
        {s.get(k.gap) > 0.01
          ? (() => {
              const x0 = sx(B_COV);
              const x1 = sx(best);
              const y = RY + 44;
              const g = best - B_COV;
              const settled = Math.abs(g - 0.3) < 0.003 || Math.abs(g + 0.2) < 0.003;
              const col = g >= 0 ? COVER : THRESH;
              return (
                <g opacity={s.get(k.gap)}>
                  <line x1={x0} y1={y} x2={x1} y2={y} stroke={col} strokeWidth={3} />
                  <line x1={x0} y1={y - 8} x2={x0} y2={y + 8} stroke={col} strokeWidth={3} />
                  <line x1={x1} y1={y - 8} x2={x1} y2={y + 8} stroke={col} strokeWidth={3} />
                  <Label x={(x0 + x1) / 2} y={y + 32} text={g >= 0 ? `gap +${g.toFixed(2)}` : `gap −${(-g).toFixed(2)}`} size={28} color={col} weight={700} opacity={settled ? 1 : 0} />
                </g>
              );
            })()
          : null}

        {/* lowered by the same amount */}
        {s.get(k.shift) > 0.01 ? (
          <g opacity={s.get(k.shift)}>
            <line x1={sx(0.8) - 4} y1={RY + 44} x2={sx(0.3) + 14} y2={RY + 44} stroke={SOFT} strokeWidth={2.5} />
            <path d={`M${sx(0.3) + 2},${RY + 44} l14,-7 v14 Z`} fill={SOFT} />
            <Label x={sx(0.55)} y={RY + 76} text="−0.5 each" size={28} color={INK} weight={700} />
          </g>
        ) : null}

        {/* ghost markers where the scores were */}
        {s.get(k.ghost) > 0.01
          ? [0.8, 0.6].map((v, i) => <OptionDisc key={i} uid={UID} x={sx(v)} y={DISC_Y} r={22} letter={i ? 'B' : 'A'} ghost opacity={s.get(k.ghost) * 0.8} />)
          : null}

        {/* the candidates */}
        {markers.map((m) => {
          if (m.show <= 0.01) return null;
          const x = sx(m.v);
          const bob = Math.sin(t * 1.6 + m.wph) * 2.5;
          const drop = m.L === 'C' ? (1 - smooth(m.show)) * -60 : 0;
          const op = smooth(m.show) * lerp(0.45, 1, strong);
          const glow = m.L === 'A' ? bump(s.get(k.best)) : 0;
          const label = fmt(m.v);
          return (
            <g key={m.L}>
              <line x1={x} y1={DISC_Y + 22} x2={x} y2={RY - 4} stroke={OPT[m.L]} strokeOpacity={0.8 * op} strokeWidth={2.5} />
              <OptionDisc uid={UID} x={x} y={DISC_Y + bob + drop} r={22} letter={m.L} opacity={op} glow={glow} />
              {wob > 0.01 ? (
                <g opacity={wob * 0.85}>
                  {[0, 1].map((j) => {
                    const dx = Math.sin(t * (2.2 + j * 0.7) + m.wph + j * 2) * 34;
                    return <circle key={j} cx={x + dx} cy={DISC_Y} r={22} fill="none" stroke={OPT[m.L]} strokeWidth={2} strokeDasharray="5 4" />;
                  })}
                </g>
              ) : null}
              <Label x={x} y={DISC_Y - 34} text={wob > 0.3 ? '?' : label} size={28} color={OPT[m.L]} weight={700} opacity={(m.L === 'C' ? smooth(m.show) : s.get(k.scoreLab)) * (label || wob > 0.3 ? 1 : 0)} />
            </g>
          );
        })}
        <Label x={sx(0.22) + 34} y={DISC_Y + 10} text="favorite" size={28} color={OPT.A} anchor="start" opacity={s.get(k.favLab) * (1 - strong)} />
        {s.get(k.jobs) > 0.01 ? (
          <g opacity={s.get(k.jobs)}>
            <path d={`M${sx(0.13)},${DISC_Y - 34} v-8 H${sx(0.22)} v8`} fill="none" stroke={SOFT} strokeWidth={2} />
            <Label x={RX0 - 40 + 20} y={DISC_Y - 54} text="competition: which one?" size={28} color={INK} anchor="start" />
          </g>
        ) : null}
      </g>
      <Label x={300} y={RY + 76} text="favorite ≠ good answer" size={34} color={INK} weight={700} opacity={s.get(k.neq)} />

      {/* ── the ribbons ── */}
      <Ribbon x={RX0} y={r1y} w={W} blocks={ribbon1} t={t} opacity={Math.min(1, r1 * 3) * (1 - boolMix)} glint={Math.max(s.get(k.glint), s.get(k.glint2))} />
      <Ribbon x={RX0} y={r1y} w={W} blocks={boolBlocks} t={t} opacity={boolMix} />
      <Ribbon x={RX0} y={r2yNow} w={W} blocks={ribbon2} t={t + 3} opacity={Math.min(1, born * 3) * (1 - scoreMix) * stay} />
      <Ribbon x={RX0} y={r2y} w={W} blocks={scoreBlocks} t={t + 5} opacity={scoreMix} />

      {/* small shares that don't fit inside their block */}
      <Label x={RX0 + W * Q2[0] * RHO_LO + (W * Q2[1] * RHO_LO) / 2} y={r2yNow - 12} text={pct(Q2[1] * RHO_LO)} size={24} color={OPT.B} weight={700} opacity={born > 0.99 && scale2 < 0.22 && q2Label ? (1 - scoreMix) * clamp01(s.get(k.f5) * 2) : 0} />

      {/* lane names, at the right end of each ribbon */}
      {(() => {
        const r1Name =
          s.get(k.which) > 0.5
            ? 'which one? A 51%'
            : s.get(k.closedLab) > 0.01
              ? 'closed: pick from the list'
              : s.get(k.same1) > 0.01 || s.get(k.same2) > 0.01
                ? 'competition: same shares'
                : 'competition';
        const r1Op = boolMix > 0.5 ? 0 : Math.max(s.get(k.r1Lab), 0) * (s.get(k.closedLab) > 0.01 && s.get(k.closedLab) < 1 ? 1 : 1);
        const r2Name = s.get(k.openLab) > 0.01 ? "open: 'none' allowed" : 'open choice';
        return (
          <g>
            <Label x={RX1} y={r1y - 14} text={r1Name} size={26} color={s.get(k.which) > 0.5 ? OPT.A : SOFT} anchor="end" weight={600} opacity={r1Op * (1 - boolMix)} />
            <Label x={RX1} y={r2yNow - 14} text={r2Name} size={26} color={SOFT} anchor="end" opacity={born * (1 - scoreMix) * stay} />
            <Label x={RX1} y={r1y - 14} text="Boolean" size={28} color={INK} anchor="end" weight={700} opacity={boolMix} />
            <Label x={RX1} y={r2y - 14} text="Score" size={28} color={INK} anchor="end" weight={700} opacity={scoreMix} />
          </g>
        );
      })()}
      <Crown x={RX0 + (W * q[0]) / 2} y={r1y - 18} opacity={s.get(k.crownA)} />
      <Crown x={RX0 + W * RHO_LO + (W * (1 - RHO_LO)) / 2} y={r2yNow - 20} opacity={s.get(k.crownN)} />

      {/* Boolean: the true share is the output */}
      {s.get(k.boolOut) > 0.01
        ? (() => {
            const u = smooth(s.get(k.boolOut));
            const fx = lerp(RX0 + W * 0.6, 1010, u);
            const fy = lerp(r1y + RH / 2, r1y + RH / 2, u);
            return (
              <g>
                <path d={`M${RX1 + 14},${r1y + RH / 2} H${lerp(RX1 + 14, 960, u)}`} stroke={TRUE_C} strokeWidth={3} />
                <path d={`M${lerp(RX1 + 14, 960, u)},${r1y + RH / 2} l-14,-8 v16 Z`} fill={TRUE_C} opacity={u} />
                <Label x={fx + 70} y={fy + 30} text="0.8" size={86} color={TRUE_C} weight={800} opacity={clamp01(u * 1.5 - 0.3)} />
              </g>
            );
          })()
        : null}
      {/* Score: each share times its value, added */}
      {s.get(k.prod) > 0.01 ? (
        <g opacity={s.get(k.prod) * scoreMix}>
          <Label x={RX0 + W * 0.1} y={r2y + RH + 40} text="0" size={28} color={SOFT} weight={700} />
          <Label x={RX0 + W * 0.35} y={r2y + RH + 40} text="1 × 0.3 = 0.3" size={28} color={SOFT} weight={700} />
          <Label x={RX0 + W * 0.75} y={r2y + RH + 40} text="2 × 0.5 = 1.0" size={28} color={SOFT} weight={700} />
          <Label x={RX0 + W / 2} y={r2y + RH + 86} text="0·0.2 + 1·0.3 + 2·0.5 = 1.3" size={28} color={INK} weight={600} opacity={s.get(k.sumOut)} />
        </g>
      ) : null}
      {s.get(k.sumOut) > 0.01
        ? (() => {
            const u = smooth(s.get(k.sumOut));
            return (
              <g opacity={scoreMix}>
                <path d={`M${RX1 + 14},${r2y + RH / 2} H${lerp(RX1 + 14, 960, u)}`} stroke={TRUE_C} strokeWidth={3} />
                <path d={`M${lerp(RX1 + 14, 960, u)},${r2y + RH / 2} l-14,-8 v16 Z`} fill={TRUE_C} opacity={u} />
                <Label x={1080} y={r2y + RH / 2 + 30} text="1.3" size={86} color={TRUE_C} weight={800} opacity={clamp01(u * 1.5 - 0.3)} />
              </g>
            );
          })()
        : null}
      <Label x={1080} y={r1y - 20} text="output" size={26} color={DIM} opacity={clamp01(s.get(k.boolOut) * 2) * boolMix} />

      {/* ── the coverage meter ── */}
      {s.get(k.meter) > 0.01 ? (
        <g opacity={s.get(k.meter) * stay}>
          {(() => {
            const [x0, y0] = meterPt(0);
            const [x1, y1] = meterPt(1);
            const [xv, yv] = meterPt(needleU);
            const [nx, ny] = meterPt(needleU, MR - 26);
            const pulse = bump(s.get(k.meterPulse));
            return (
              <g>
                <circle cx={MCX} cy={MCY} r={MR + 30} fill={COVER} fillOpacity={0.03 + pulse * 0.05} />
                <path d={`M${x0},${y0} A${MR},${MR} 0 0 1 ${x1},${y1}`} fill="none" stroke="#1c2638" strokeWidth={22} strokeLinecap="round" />
                {needleU > 0.005 ? <path d={`M${x0},${y0} A${MR},${MR} 0 0 1 ${xv},${yv}`} fill="none" stroke={`url(#${UID}-cov)`} strokeWidth={22} strokeLinecap="round" /> : null}
                {[0, 0.25, 0.5, 0.75, 1].map((u) => {
                  const [a, b] = meterPt(u, MR + 16);
                  const [c, d] = meterPt(u, MR + 24);
                  return <line key={u} x1={a} y1={b} x2={c} y2={d} stroke="#9fb0cc" strokeOpacity={0.6} strokeWidth={2} />;
                })}
                {s.get(k.ghostNeedle) > 0.01
                  ? (() => {
                      const [gx, gy] = meterPt(RHO_HI, MR - 26);
                      const lx = 1236;
                      const ly = 178;
                      return (
                        <g opacity={s.get(k.ghostNeedle)}>
                          <line x1={MCX} y1={MCY} x2={gx} y2={gy} stroke={SOFT} strokeWidth={3} strokeDasharray="6 5" />
                          <Label x={lx} y={ly} text="88%" size={26} color={SOFT} weight={700} anchor="end" />
                        </g>
                      );
                    })()
                  : null}
                {wob > 0.01
                  ? (() => {
                      const [gx, gy] = meterPt(clamp01(needleU + Math.sin(t * 2.6) * 0.12), MR - 26);
                      return <line x1={MCX} y1={MCY} x2={gx} y2={gy} stroke={SOFT} strokeOpacity={wob * 0.8} strokeWidth={3} strokeDasharray="6 5" />;
                    })()
                  : null}
                <line x1={MCX} y1={MCY} x2={nx} y2={ny} stroke="#f4f7fb" strokeWidth={4.5} strokeLinecap="round" />
                <circle cx={MCX} cy={MCY} r={9} fill="#f4f7fb" />
                <Label x={MCX} y={MCY - 44} text={wob > 0.3 ? '?' : coverTxt} size={64} color={INK} weight={800} opacity={rhoSettled || rho > 0.01 ? 1 : 0} />
              </g>
            );
          })()}
          <Label x={MCX} y={MCY + 46} text={s.get(k.anyGood) > 0.5 ? 'any good one? coverage' : 'coverage'} size={30} color={COVER} weight={700} />
        </g>
      ) : null}
      {/* notes under the meter */}
      <g opacity={stay}>
        <Label x={MCX} y={MCY + 84} text="is any answer here?" size={26} color={SOFT} opacity={s.get(k.anyQ)} />
        <Label x={MCX} y={MCY + 84} text="unchanged" size={28} color={SOFT} weight={700} opacity={s.get(k.unch)} />
        <Label x={MCX} y={MCY + 144} text="(0.80 − 0.50) ÷ 0.15 = 2" size={24} color={SOFT} opacity={s.get(k.f3)} />
        <Label x={MCX} y={MCY + 178} text="sigmoid(2) ≈ 88%" size={24} color={SOFT} opacity={s.get(k.f3)} />
        <Label x={MCX} y={MCY + 210} text="sigmoid: any number → 0 to 1" size={22} color={SOFT} opacity={s.get(k.f3)} />
        <Label x={MCX} y={MCY + 144} text="(0.30 − 0.50) ÷ 0.15 = −1.33" size={24} color={SOFT} opacity={s.get(k.f4)} />
        <Label x={MCX} y={MCY + 178} text="sigmoid(−1.33) ≈ 21%" size={24} color={SOFT} opacity={s.get(k.f4)} />
        <Label x={MCX} y={MCY + 144} text="A: 0.21 × 73% ≈ 15%" size={24} color={OPT.A} opacity={s.get(k.f5)} />
        <Label x={MCX} y={MCY + 178} text="B: 0.21 × 27% ≈ 6%" size={24} color={OPT.B} opacity={s.get(k.f5)} />
        <Label x={MCX} y={MCY + 212} text="null: 1 − 0.21 ≈ 79%" size={24} color={SOFT} opacity={s.get(k.f5n)} />
        <Label x={MCX} y={MCY + 160} text="null 79% ≥ best 11%" size={28} color={INK} weight={700} opacity={s.get(k.tieLab)} />
        <Label x={MCX} y={MCY + 196} text="a tie goes to null too" size={24} color={SOFT} opacity={s.get(k.tieLab)} />
      </g>
      <Label x={MCX} y={MCY + 160} text="score ÷ 0.20, then share" size={24} color={SOFT} opacity={s.get(k.rule1)} />

      {/* ── notes at the top ── */}
      <Label x={56} y={74} text={boolMix > 0.5 ? 'made-up example' : 'an example'} size={24} color={DIM} anchor="start" opacity={s.get(k.ex)} />
      <Label x={RX0} y={RY + 76} text="scores held fixed" size={28} color={INK} anchor="start" weight={700} opacity={s.get(k.held) * stay} />
      <Label x={RX0} y={RY + 76} text="fixed scores: coverage unchanged" size={28} color={INK} anchor="start" weight={700} opacity={s.get(k.fixedNote) * stay} />
      <Label x={RX0} y={RY + 76} text="full request: scores can move" size={28} color={INK} anchor="start" weight={700} opacity={s.get(k.fullNote) * stay} />
    </Camera>
  );
}

export const vizScene = () => scene;
