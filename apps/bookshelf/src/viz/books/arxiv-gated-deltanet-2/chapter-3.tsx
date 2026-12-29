// Erase, Then Write, chapter 3: one scalar clobbers memory A; separate erase and write gates land a point no scalar can reach.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  DIM,
  Dial,
  ERASE,
  ERASE_LIT,
  ExampleTag,
  FAINT,
  INK,
  Label,
  MEM_A,
  MEM_A_LIT,
  MEM_B,
  MEM_B_LIT,
  RIGHT,
  SOFT,
  StateGrid,
  Strip,
  TROUBLE,
  VBracket,
  WRITE,
  WRITE_LIT,
  clamp01,
  cosine,
  lerp,
  lerpMat,
  outer,
  readOut,
  smooth,
  ui,
} from './cast';
import type { Mat } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-gated-deltanet-2-3';

// ── the toy: d = 8 ─────────────────────────────────────────────────────────
const D = 8;
const norm = (v: number[]) => {
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};
const KEY_A = norm([1, 1, 1, 1, 0, 0, 0, 0]);
const KEY_B = norm([0, 1, 1, 1, 1, 0, 0, 0]); // overlaps A on channels 1 to 3
const VAL_A = norm([1, 0, 1, 0, -1, 0, 1, 0]);
const VAL_B = norm([0, 1, 0, -1, 0, 1, 0, 1]); // at right angles to VAL_A
/** the old rule, with alpha = 1: one scalar beta erases and writes */
function coupled(S: Mat, beta: number): Mat {
  const r = readOut(S, KEY_B);
  return S.map((row, i) => row.map((x, j) => x - beta * KEY_B[i] * r[j] + beta * KEY_B[i] * VAL_B[j]));
}
/** the paper's rule with D = I: erase gate on the key side, write gate on the value side */
function decoupled(S: Mat, bg: number[], w: number[]): Mat {
  const r = readOut(S, KEY_B.map((k, i) => bg[i] * k));
  return S.map((row, i) => row.map((x, j) => x - KEY_B[i] * r[j] + KEY_B[i] * w[j] * VAL_B[j]));
}
const S_A = outer(KEY_A, VAL_A);
const recalls = (S: Mat) => ({ A: cosine(readOut(S, KEY_A), VAL_A), B: cosine(readOut(S, KEY_B), VAL_B) });
const N_BETA = 200;
const FRONTIER = Array.from({ length: N_BETA + 1 }, (_, i) => recalls(coupled(S_A, i / N_BETA)));
const frontierAt = (b: number) => {
  const f = clamp01(b) * N_BETA;
  const i = Math.floor(f);
  if (i >= N_BETA) return FRONTIER[N_BETA];
  const u = f - i;
  return { A: lerp(FRONTIER[i].A, FRONTIER[i + 1].A, u), B: lerp(FRONTIER[i].B, FRONTIER[i + 1].B, u) };
};
// where the curve crosses the diagonal: both recalls 0.86
const BEST_BETA = (() => {
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    const r = recalls(coupled(S_A, m));
    if (r.A > r.B) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
})();
const S_1 = coupled(S_A, 1); // A 0.50, B 1.00
const ERASE_GATE = [1, 1, 1, 1, 0.4, 0.4, 0.4, 0.4];
const WRITE_GATE = [1, 0.2, 0.2, 0.2, 0.5, 0.2, 1, 0.2];
const S_DEC = decoupled(S_A, ERASE_GATE, WRITE_GATE);
const DEC = recalls(S_DEC); // A 0.946, B 1.000
const HEAT = 0.27;

// ── layout ─────────────────────────────────────────────────────────────────
const G = { x: 240, y: 124, p: 44 };
const rowY = (i: number) => G.y + i * G.p;
const GR = G.x + 8 * G.p; // grid right edge
const P = { x0: 820, x1: 1170, y0: 470, y1: 140 };
const px = (b: number) => P.x0 + b * (P.x1 - P.x0);
const py = (a: number) => P.y0 - a * (P.y0 - P.y1);
const A_BAR_X = 784;
const B_BAR_Y = 486;
const DIAL = { x: 688, y: 282, r: 40 };
const ES = { x: 150, y: G.y }; // erase strip
const WS = { x: G.x, y: 62 }; // write strip

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const gridIn = ch('gridIn');
  const stampA = ch('stampA');
  const bandA = ch('bandA');
  const keyA = ch('keyA');
  const aBar = ch('aBar');
  const aVal = ch('aVal', 0);
  const bandB = ch('bandB');
  const overlap = ch('overlap');
  const dial = ch('dial');
  const arrows = ch('arrows');
  const commitW = ch('commitW');
  const commitE = ch('commitE');
  const wave = ch('wave');
  const bBar = ch('bBar');
  const bVal = ch('bVal', 0);
  const bigA = ch('bigA');
  const bigB = ch('bigB');
  const fell = ch('fell');
  const live = ch('live');
  const beta = ch('beta', 1);
  const trail = ch('trail');
  const plotIn = ch('plotIn');
  const lblLow = ch('lblLow');
  const lblHigh = ch('lblHigh');
  const diag = ch('diag');
  const lblBest = ch('lblBest');
  const lblOut = ch('lblOut');
  const subOut = ch('subOut');
  const cut = ch('cut');
  const flyE = ch('flyE');
  const flyW = ch('flyW');
  const eShown = ch('eShown');
  const wShown = ch('wShown');
  const eLbl = ch('eLbl');
  const wLbl = ch('wLbl');
  const disagree = ch('disagree');
  const eVals = tl.channel<number[]>('eVals', [1, 1, 1, 1, 1, 1, 1, 1]);
  const wVals = tl.channel<number[]>('wVals', [1, 1, 1, 1, 1, 1, 1, 1]);
  const hardGlow = ch('hardGlow');
  const lightMark = ch('lightMark');
  const hand = ch('hand');
  const learned = ch('learned');
  const dec = ch('dec');
  const point = ch('point');
  const still = ch('still');
  const pulse = ch('pulse');
  const outline = ch('outline');
  const ePulse = ch('ePulse');
  const wPulse = ch('wPulse');
  const finale = ch('finale');

  tl.tween(life, voice.duration * 0.5, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the state holds memory A on channels 0 to 3; recall is perfect
  tl.tween(gridIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(stampA, 1, { at: 0.3, dur: 1.2, ease: ease.move });
  tl.tween(bandA, 1, { at: voice.on(0, 'memory A'), dur: 0.5, ease: ease.enter });
  tl.tween(keyA, 1, { at: voice.on(0, 'key'), dur: 0.5, ease: ease.enter });
  tl.tween(aBar, 1, { at: voice.on(0, 'recall'), dur: 0.4, ease: ease.enter });
  tl.tween(bigA, 1, { at: voice.on(0, 'recall'), dur: 0.4, ease: ease.enter });
  tl.tween(aVal, 1, { at: voice.on(0, 'recall'), dur: 0.9, ease: ease.move });

  // line 1: memory B arrives over channels 1 to 4; overlap on three; one scalar does both
  tl.tween(keyA, 0, { at: voice.on(1, 'second'), dur: 0.4, ease: ease.move });
  tl.tween(bandB, 1, { at: voice.on(1, 'second'), dur: 0.8, ease: ease.move });
  tl.tween(overlap, 1, { at: voice.on(1, 'overlaps'), dur: 0.6, ease: ease.enter });
  tl.tween(dial, 1, { at: voice.on(1, 'one scalar'), dur: 0.5, ease: ease.enter });
  tl.tween(arrows, 1, { at: voice.on(1, 'erases'), dur: 0.5, ease: ease.enter });

  // line 2: B lands perfectly, but the erase reaches through the overlap and A falls to 0.50
  tl.tween(overlap, 0, { at: voice.on(2, 'damage'), dur: 0.4, ease: ease.move });
  tl.tween(commitW, 1, { at: voice.on(2, 'Memory'), dur: 1.0, ease: ease.move });
  tl.tween(bBar, 1, { at: voice.on(2, 'Memory'), dur: 0.4, ease: ease.enter });
  tl.tween(bigB, 1, { at: voice.on(2, 'Memory'), dur: 0.4, ease: ease.enter });
  tl.tween(bVal, 1, { at: voice.on(2, 'lands'), dur: 0.8, ease: ease.move });
  tl.tween(wave, 1, { at: voice.on(2, 'erasing'), dur: voice.after(2, 'overlap') - voice.on(2, 'erasing'), ease: ease.linear });
  tl.tween(commitE, 1, { at: voice.on(2, 'erasing') + 0.3, dur: voice.on(2, 'clobbered') - voice.on(2, 'erasing'), ease: ease.move });
  tl.tween(aVal, FRONTIER[N_BETA].A, { at: voice.on(2, 'clobbered'), dur: voice.after(2, 'five') - voice.on(2, 'clobbered'), ease: ease.move });
  tl.tween(fell, 1, { at: voice.on(2, 'fell'), dur: 0.5, ease: ease.enter });

  // line 3: turn the dial down, then sweep it 0 to 1 and plot one recall against the other
  tl.set(live, 1, voice.on(3, 'scalar') - 0.05);
  tl.tween(fell, 0, { at: voice.on(3, 'scalar') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(beta, 0.6, { at: voice.on(3, 'scalar'), dur: 1.0, ease: ease.move });
  tl.tween(beta, 0, { at: voice.on(3, 'Sweep'), dur: 1.0, ease: ease.move });
  const sweepAt = voice.on(3, 'one') - 0.05;
  const sweepEnd = voice.end(3);
  tl.tween(beta, 1, { at: sweepAt, dur: sweepEnd - sweepAt, ease: ease.linear });
  tl.tween(trail, 1, { at: sweepAt, dur: sweepEnd - sweepAt, ease: ease.linear });
  tl.tween(plotIn, 1, { at: voice.on(3, 'plot'), dur: 0.7, ease: ease.move });
  tl.tween(bigA, 0, { at: voice.on(3, 'plot'), dur: 0.5, ease: ease.move });
  tl.tween(bigB, 0, { at: voice.on(3, 'plot'), dur: 0.5, ease: ease.move });

  // line 4: the three points on the curve
  tl.tween(beta, 0.04, { at: voice.on(4, 'protect'), dur: 1.2, ease: ease.move });
  tl.tween(lblLow, 1, { at: voice.on(4, 'barely'), dur: 0.5, ease: ease.enter });
  tl.tween(beta, 1, { at: voice.on(4, 'Commit'), dur: 1.3, ease: ease.move });
  tl.tween(lblHigh, 1, { at: voice.on(4, 'falls'), dur: 0.5, ease: ease.enter });
  tl.tween(diag, 1, { at: voice.on(4, 'best'), dur: 0.8, ease: ease.draw });
  tl.tween(beta, BEST_BETA, { at: voice.on(4, 'best'), dur: 1.3, ease: ease.move });
  tl.tween(lblBest, 1, { at: voice.on(4, 'zero'), dur: 0.5, ease: ease.enter });

  // line 5: the weld is cut; the halves become an erase gate (key side) and a write gate (value side)
  tl.tween(cut, 1, { at: voice.on(5, 'cuts'), dur: 0.7, ease: ease.move });
  tl.tween(flyE, 1, { at: voice.on(5, 'Erasing'), dur: 0.8, ease: ease.move });
  tl.tween(eShown, 8, { at: voice.on(5, 'Erasing') + 0.5, dur: 1.2, ease: ease.linear });
  tl.tween(eLbl, 1, { at: voice.on(5, 'channel-wise'), dur: 0.5, ease: ease.enter });
  tl.tween(flyW, 1, { at: voice.on(5, 'writing'), dur: 0.8, ease: ease.move });
  tl.tween(wShown, 8, { at: voice.on(5, 'writing') + 0.5, dur: 1.2, ease: ease.linear });
  tl.tween(wLbl, 1, { at: voice.on(5, 'channel-wise#2'), dur: 0.5, ease: ease.enter });
  tl.tween(disagree, 1, { at: voice.on(5, 'They'), dur: 1.4, ease: ease.linear });

  // line 6: the hand-set gates
  tl.tween(lblOut, 1, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(subOut, 1, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(hardGlow, 1, { at: voice.on(6, 'hard'), dur: 0.5, ease: ease.enter });
  tl.tween(eVals, ERASE_GATE, { at: voice.on(6, 'light'), dur: 0.8, ease: ease.move });
  tl.tween(lightMark, 1, { at: voice.on(6, 'light'), dur: 0.5, ease: ease.enter });
  tl.tween(hardGlow, 0, { at: voice.on(6, 'new'), dur: 0.5, ease: ease.move });
  tl.tween(wVals, WRITE_GATE, { at: voice.on(6, 'new') , dur: 0.9, ease: ease.move });
  tl.tween(hand, 1, { at: voice.on(6, 'set'), dur: 0.4, ease: ease.enter });
  tl.tween(learned, 1, { at: voice.on(6, 'model'), dur: 0.5, ease: ease.move });

  // line 7: the decoupled point lands above the curve; same 8 × 8 state
  tl.tween(dec, 1, { at: voice.on(7, 'lands'), dur: 1.4, ease: ease.move });
  tl.tween(point, 1, { at: voice.on(7, 'lands'), dur: 0.9, ease: ease.pop });
  tl.tween(hand, 0, { at: voice.on(7, 'Same') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(still, 1, { at: voice.on(7, 'Same'), dur: 0.4, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(7, 'Same'), dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(7, 'Same') + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(outline, 1, { at: voice.on(7, 'No'), dur: 0.8, ease: ease.draw });

  // line 8: the whole paper in one picture
  tl.tween(still, 0, { at: voice.at(8), dur: 0.4, ease: ease.move });
  tl.tween(finale, 1, { at: voice.on(8, 'idea'), dur: 0.6, ease: ease.enter });
  tl.tween(ePulse, 1, { at: voice.on(8, 'erase'), dur: 1.2, ease: ease.linear });
  tl.tween(wPulse, 1, { at: voice.on(8, 'write'), dur: 1.2, ease: ease.linear });
  tl.tween(ePulse, 2, { at: voice.on(8, 'two'), dur: 1.6, ease: ease.linear });
  tl.tween(wPulse, 2, { at: voice.on(8, 'two') + 0.5, dur: 1.6, ease: ease.linear });

  return {
    tl, cam, life, gridIn, stampA, bandA, keyA, aBar, aVal, bandB, overlap, dial, arrows, commitW, commitE, wave, bBar,
    bVal, bigA, bigB, fell, live, beta, trail, plotIn, lblLow, lblHigh, diag, lblBest, lblOut, subOut, cut, flyE, flyW, eShown, wShown,
    eLbl, wLbl, disagree, eVals, wVals, hardGlow, lightMark, hand, learned, dec, point, still, pulse, outline, ePulse,
    wPulse, finale,
  };
}
const scene = buildScene();

const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const live = s.get(scene.live);
  const beta = s.get(scene.beta);
  const dec = smooth(s.get(scene.dec));
  const commitW = s.get(scene.commitW);
  const commitE = s.get(scene.commitE);
  const stampA = s.get(scene.stampA);
  const plotIn = smooth(s.get(scene.plotIn));
  const nodes: ReactNode[] = [];

  // ── the state's values ───────────────────────────────────────────────────
  let values: Mat;
  if (live < 0.5) {
    values = S_A.map((row, i) =>
      row.map((x, j) => {
        const a = x * smooth(clamp01(stampA * 1.8 - (i + j) / 14));
        const u = i >= 1 && i <= 3 ? commitE : commitW;
        return lerp(a, S_1[i][j], u);
      }),
    );
  } else {
    values = coupled(S_A, beta);
    if (dec > 0) values = lerpMat(values, S_DEC, dec);
  }
  // recalls shown on the bars
  let A = s.get(scene.aVal);
  let B = s.get(scene.bVal);
  if (live > 0.5) {
    const f = frontierAt(beta);
    A = lerp(f.A, DEC.A, dec);
    B = lerp(f.B, DEC.B, dec);
  }

  // ── bands for memories A and B ───────────────────────────────────────────
  const bandA = s.get(scene.bandA);
  const bandB = s.get(scene.bandB);
  const overlap = s.get(scene.overlap);
  const pulse = s.get(scene.pulse);
  const bandEls: ReactNode[] = [];
  if (bandA > 0.001)
    bandEls.push(
      <rect key="ba" x={G.x - 6} y={rowY(0) - 4} width={8 * G.p + 12} height={4 * G.p + 4} rx={10} fill={MEM_A} fillOpacity={0.08} stroke={MEM_A_LIT} strokeWidth={2.5} opacity={bandA} />,
    );
  if (bandB > 0.001) {
    const slide = (1 - smooth(bandB)) * 260;
    bandEls.push(
      <rect key="bb" x={G.x - 2 + slide} y={rowY(1) + 2} width={8 * G.p + 4} height={4 * G.p - 4} rx={9} fill={MEM_B} fillOpacity={0.08} stroke={MEM_B_LIT} strokeWidth={2.5} strokeDasharray="10 5" opacity={smooth(bandB)} />,
    );
  }
  if (overlap > 0.001)
    bandEls.push(<rect key="ov" x={G.x} y={rowY(1) + 4} width={8 * G.p} height={3 * G.p - 8} rx={6} fill={`url(#${ID}-stripe)`} opacity={0.55 * overlap} />);

  // the red wave that runs down rows 1 to 3 as the erase reaches through the overlap
  const wave = s.get(scene.wave);
  if (wave > 0.001 && wave < 1) {
    const y = lerp(rowY(1), rowY(4), wave);
    bandEls.push(
      <g key="wave" opacity={Math.sin(Math.PI * wave)}>
        <rect x={G.x - 10} y={y - 14} width={8 * G.p + 20} height={28} rx={14} fill={TROUBLE} opacity={0.35} />
        <rect x={G.x - 10} y={y - 3} width={8 * G.p + 20} height={6} rx={3} fill={TROUBLE} />
      </g>,
    );
  }

  // ── left edge: channel numbers, A's key bracket; right edge: B's bracket ──
  const keyA = s.get(scene.keyA);
  const lightMark = s.get(scene.lightMark);
  const digitSpans: ReactNode[] = [];
  for (let i = 0; i <= 4; i++) {
    const inA = i <= 3;
    const inB = i >= 1 && i <= 4;
    let c = DIM;
    if (bandA > 0.5 && inA) c = MEM_A_LIT;
    if (bandB > 0.5 && inB && !inA) c = MEM_B_LIT;
    if (bandB > 0.5 && inA && inB) c = INK;
    digitSpans.push(
      <tspan key={i} x={G.x - 18} y={rowY(i) + G.p / 2 + 8} fill={c}>
        {i}
      </tspan>,
    );
  }
  const digits = (
    <text fontFamily={ui} fontSize={22} fontWeight={600} textAnchor="end" opacity={s.get(scene.gridIn)}>
      {digitSpans}
    </text>
  );
  const aTag = bandA;
  const bTag = smooth(bandB);

  // ── gate strips ──────────────────────────────────────────────────────────
  const eShown = s.get(scene.eShown);
  const wShown = s.get(scene.wShown);
  const eVals = s.get(scene.eVals);
  const wVals = s.get(scene.wVals);
  const hardGlow = s.get(scene.hardGlow);
  const dis = s.get(scene.disagree);
  const eP = s.get(scene.ePulse);
  const wP = s.get(scene.wPulse);
  const wavePulse = (p: number, i: number) => (p > 0 && p < 2 ? Math.max(0, Math.sin(Math.PI * clamp01((p % 1) * 1.6 - i * 0.08))) : 0);
  const eGlow = eVals.map((_, i) => Math.max(i <= 3 ? hardGlow : 0, dis > 0 && dis < 1 ? Math.max(0, Math.sin(Math.PI * clamp01(dis * 2 - i * 0.1))) : 0, wavePulse(eP, i)));
  const wGlow = wVals.map((_, i) => Math.max(dis > 0 && dis < 1 ? Math.max(0, Math.sin(Math.PI * clamp01(dis * 2 - 0.8 - i * 0.1))) : 0, wavePulse(wP, i)));

  // ── the dial, its arrows, its cut, and the halves that fly to the strips ──
  const dial = s.get(scene.dial);
  const arrows = s.get(scene.arrows);
  const cut = s.get(scene.cut);
  const flyE = smooth(s.get(scene.flyE));
  const flyW = smooth(s.get(scene.flyW));
  const swing = Math.sin(life * 6) * 6 * arrows * (1 - cut);
  const dialEls: ReactNode[] = [];
  if (dial > 0.001 && (flyE < 1 || flyW < 1)) {
    const sep = 16 * smooth(cut);
    const full = cut < 0.02;
    if (full) {
      dialEls.push(<Dial key="dl" id={`${ID}-beta`} cx={DIAL.x} cy={DIAL.y} r={DIAL.r} value={beta} color="#5a6b8a" lit={INK} opacity={dial} />);
    } else {
      // two halves, left to erase, right to write
      const half = (side: -1 | 1, fly: number, tx: number, ty: number, color: string) => {
        const cx = lerp(DIAL.x + side * sep, tx, fly);
        const cy = lerp(DIAL.y, ty, fly);
        const r = DIAL.r * 0.7 * (1 - 0.6 * fly);
        const d = side < 0 ? `M${cx},${cy - r} A${r},${r} 0 0 0 ${cx},${cy + r} Z` : `M${cx},${cy - r} A${r},${r} 0 0 1 ${cx},${cy + r} Z`;
        return <path key={`h${side}`} d={d} fill={color} stroke={INK} strokeWidth={1.5} opacity={1 - smooth((fly - 0.7) * 3.3)} />;
      };
      dialEls.push(half(-1, flyE, ES.x + 18, ES.y + 18, ERASE));
      dialEls.push(half(1, flyW, WS.x + 22, WS.y + 18, WRITE));
      if (cut < 1) dialEls.push(<line key="cutl" x1={DIAL.x} y1={DIAL.y - 60} x2={DIAL.x} y2={DIAL.y + 60} stroke="#ffffff" strokeWidth={3} opacity={Math.sin(Math.PI * cut)} />);
    }
    const lblOp = dial * (1 - smooth(cut * 2));
    dialEls.push(
      <g key="dlbl" opacity={lblOp}>
        <Label x={DIAL.x} y={DIAL.y - 60} size={26} anchor="middle" weight={700}>beta = {fmt2(beta)}</Label>
        <Label x={DIAL.x} y={DIAL.y + 74} size={21} anchor="middle" color={DIM} opacity={1 - plotIn}>one number</Label>
        <g opacity={arrows * (1 - plotIn)}>
          <g transform={`rotate(${swing} ${DIAL.x} ${DIAL.y + 86})`}>
            <path d={`M${DIAL.x - 8},${DIAL.y + 92} L${DIAL.x - 40},${DIAL.y + 128}`} stroke={ERASE_LIT} strokeWidth={4} strokeLinecap="round" />
            <path d={`M${DIAL.x + 8},${DIAL.y + 92} L${DIAL.x + 40},${DIAL.y + 128}`} stroke={WRITE_LIT} strokeWidth={4} strokeLinecap="round" />
          </g>
          <Label x={DIAL.x - 44} y={DIAL.y + 156} size={24} anchor="middle" weight={600} color={ERASE_LIT}>erase</Label>
          <Label x={DIAL.x + 44} y={DIAL.y + 156} size={24} anchor="middle" weight={600} color={WRITE_LIT}>write</Label>
        </g>
      </g>,
    );
  }

  // ── the bars on the plot's axes and the plot ─────────────────────────────
  const aBar = s.get(scene.aBar);
  const bBar = s.get(scene.bBar);
  const trail = s.get(scene.trail);
  const plotEls: ReactNode[] = [];
  const outline = s.get(scene.outline);
  if (plotIn > 0.001) {
    const pts: string[] = [];
    const n = Math.round(trail * N_BETA);
    for (let i = 0; i <= n; i++) pts.push(`${px(FRONTIER[i].B)},${py(FRONTIER[i].A)}`);
    if (trail * N_BETA > n) {
      const f = frontierAt(trail);
      pts.push(`${px(f.B)},${py(f.A)}`);
    }
    const diag = s.get(scene.diag);
    plotEls.push(
      <g key="plot" opacity={plotIn}>
        <line x1={P.x0} y1={P.y0} x2={P.x1} y2={P.y0} stroke={FAINT} strokeWidth={2} />
        <line x1={P.x0} y1={P.y0} x2={P.x0} y2={P.y1} stroke={FAINT} strokeWidth={2} />
        <line x1={P.x0} y1={py(1)} x2={P.x1} y2={py(1)} stroke={FAINT} strokeWidth={1} strokeDasharray="3 6" />
        <line x1={px(1)} y1={P.y0} x2={px(1)} y2={P.y1} stroke={FAINT} strokeWidth={1} strokeDasharray="3 6" />
        {diag > 0.001 && <line x1={P.x0} y1={P.y0} x2={lerp(P.x0, P.x1, diag)} y2={lerp(P.y0, P.y1, diag)} stroke={SOFT} strokeWidth={1.5} strokeDasharray="6 6" opacity={0.6} />}
        {outline > 0.001 && <polyline points={pts.join(' ')} fill="none" stroke={SOFT} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" opacity={0.18 * outline} />}
        <polyline points={pts.join(' ')} fill="none" stroke={outline > 0 ? '#c9d3e3' : '#9aa7bc'} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" />
        <Label x={(P.x0 + P.x1) / 2} y={P.y0 - 14} size={24} anchor="middle" color={MEM_B_LIT} weight={600}>recall of B</Label>
        <text x={P.x0 + 24} y={385} fontFamily={ui} fontSize={24} fontWeight={600} fill={MEM_A_LIT} textAnchor="middle" transform={`rotate(-90 ${P.x0 + 24} 385)`}>
          recall of A
        </text>
      </g>,
    );
  }
  // the bars themselves (before and after the plot)
  const aTop = py(A);
  const bEnd = px(B);
  const barEls: ReactNode[] = [];
  if (aBar > 0.001)
    barEls.push(
      <g key="abar" opacity={aBar}>
        <rect x={A_BAR_X - 7} y={P.y0 - (P.y0 - P.y1)} width={14} height={P.y0 - P.y1} rx={7} fill="#132a2e" />
        <rect x={A_BAR_X - 7} y={aTop} width={14} height={Math.max(0, P.y0 - aTop)} rx={7} fill={MEM_A_LIT} />
      </g>,
    );
  if (bBar > 0.001)
    barEls.push(
      <g key="bbar" opacity={bBar}>
        <rect x={P.x0} y={B_BAR_Y} width={P.x1 - P.x0} height={14} rx={7} fill="#2e2113" />
        <rect x={P.x0} y={B_BAR_Y} width={Math.max(0, bEnd - P.x0)} height={14} rx={7} fill={MEM_B_LIT} />
      </g>,
    );
  // tip numbers once the plot is up
  if (plotIn > 0.001) {
    barEls.push(
      <Label key="atip" x={A_BAR_X - 14} y={aTop - 12} size={26} anchor="middle" weight={700} color={MEM_A_LIT} opacity={plotIn} family={mono}>{A.toFixed(2)}</Label>,
    );
    barEls.push(
      <Label key="btip" x={bEnd + 10} y={B_BAR_Y + 13} size={26} weight={700} color={MEM_B_LIT} opacity={plotIn} family={mono}>{B.toFixed(2)}</Label>,
    );
    // the current point and its guides
    const dotX = px(frontierAt(beta).B);
    const dotY = py(frontierAt(beta).A);
    const showDot = live > 0.5;
    if (showDot) {
      barEls.push(
        <g key="dot" opacity={plotIn}>
          <line x1={A_BAR_X + 8} y1={dotY} x2={dotX} y2={dotY} stroke={MEM_A_LIT} strokeWidth={1.5} strokeDasharray="4 5" opacity={0.6 * (1 - dec)} />
          <line x1={dotX} y1={B_BAR_Y} x2={dotX} y2={dotY} stroke={MEM_B_LIT} strokeWidth={1.5} strokeDasharray="4 5" opacity={0.6 * (1 - dec)} />
          <circle cx={dotX} cy={dotY} r={16} fill="#ffffff" opacity={0.15} />
          <circle cx={dotX} cy={dotY} r={8} fill="#ffffff" />
        </g>,
      );
    }
  }
  // the decoupled point
  const point = s.get(scene.point);
  if (point > 0.001) {
    const gx = px(DEC.B);
    const gy = py(DEC.A);
    barEls.push(
      <g key="gp">
        <line x1={A_BAR_X + 8} y1={py(A)} x2={px(B)} y2={py(A)} stroke={RIGHT} strokeWidth={1.5} strokeDasharray="4 5" opacity={0.6 * dec} />
        <circle cx={gx} cy={gy - (1 - Math.min(1, point)) * 60} r={24 * Math.min(1.2, point)} fill={RIGHT} opacity={0.2} />
        <circle cx={gx} cy={gy - (1 - Math.min(1, point)) * 60} r={11 * Math.min(1.2, point)} fill={RIGHT} stroke="#ffffff" strokeWidth={2} />
        <Label x={gx - 22} y={gy - 18} size={24} anchor="end" weight={700} color={RIGHT} opacity={clamp01(point) * (1 - s.get(scene.finale))}>two gates</Label>
      </g>,
    );
  }

  // big readouts before the plot exists
  const bigA = s.get(scene.bigA);
  const bigB = s.get(scene.bigB);
  const fell = s.get(scene.fell);
  const big: ReactNode[] = [];
  if (bigA > 0.001)
    big.push(
      <g key="biga" opacity={bigA}>
        <Label x={880} y={200} size={26} color={MEM_A_LIT} weight={600}>recall of A</Label>
        <Label x={880} y={290} size={88} weight={700} color={A < 0.9 ? TROUBLE : MEM_A_LIT} family={mono}>{A.toFixed(2)}</Label>
        <Label x={1110} y={290} size={30} color={SOFT} opacity={fell}>was 1.00</Label>
      </g>,
    );
  if (bigB > 0.001)
    big.push(
      <g key="bigb" opacity={bigB}>
        <Label x={880} y={366} size={26} color={MEM_B_LIT} weight={600}>recall of B</Label>
        <Label x={880} y={452} size={88} weight={700} color={MEM_B_LIT} family={mono}>{B.toFixed(2)}</Label>
      </g>,
    );

  // labels on the curve
  const lblLow = s.get(scene.lblLow);
  const lblHigh = s.get(scene.lblHigh);
  const lblBest = s.get(scene.lblBest);
  const curveLbls = (
    <g key="clbl" opacity={plotIn}>
      <g opacity={lblLow * (1 - s.get(scene.lblOut))}>
        <Label x={P.x0 + 18} y={py(1) + 44} size={22} color={SOFT}>{'beta near 0:\nA 1.00, B near 0'}</Label>
      </g>
      <g opacity={lblHigh * (1 - s.get(scene.lblOut))}>
        <Label x={P.x1 - 4} y={py(0.5) + 40} size={22} anchor="end" color={SOFT}>{'beta = 1:\nA 0.50, B 1.00'}</Label>
      </g>
      <g opacity={lblBest}>
        <Label x={px(0.857) - 20} y={py(0.857) + 64} size={26} anchor="end" weight={700} color={INK}>best: 0.86 / 0.86</Label>
      </g>
    </g>
  );

  // text above the grid (lines 0 to 4)
  const keyTxt = (
    <g key="ktxt">
      <Label x={G.x} y={96} size={26} weight={600} color={MEM_A_LIT} opacity={keyA}>key A: channels 0 to 3</Label>
      <Label x={G.x} y={96} size={26} weight={600} color={MEM_B_LIT} opacity={smooth(bandB) * (1 - overlap) * (1 - s.get(scene.live))}>
        key B: channels 1 to 4
      </Label>
      <Label x={G.x} y={96} size={26} weight={600} color={INK} opacity={overlap}>overlap: 3 channels</Label>
    </g>
  );

  const eLbl = s.get(scene.eLbl);
  const wLbl = s.get(scene.wLbl);
  const hand = s.get(scene.hand);
  const learned = s.get(scene.learned);
  const still = s.get(scene.still);
  const finale = s.get(scene.finale);
  const plotNow = plotIn;

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <pattern id={`${ID}-stripe`} width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={8} height={16} fill={MEM_A_LIT} />
          <rect x={8} width={8} height={16} fill={MEM_B_LIT} />
        </pattern>
      </defs>
      <StateGrid id={ID} x={G.x} y={G.y} size={8 * G.p} values={values} heat={HEAT} gamma={0.8} opacity={s.get(scene.gridIn)} life={life} sweep={life * 0.05} pulse={pulse}>
        {bandEls}
      </StateGrid>
      {digits}
      <VBracket x={G.x - 44} y0={rowY(0) + 4} y1={rowY(4) - 4} color={MEM_A_LIT} side={1} opacity={aTag * (1 - smooth(eShown / 2))} />
      <VBracket x={GR + 22} y0={rowY(1) + 4} y1={rowY(5) - 4} color={MEM_B_LIT} side={-1} opacity={bTag} />
      {/* tags A and B on the right edge */}
      <g opacity={aTag}>
        <rect x={GR + 34} y={rowY(0) + 6} width={36} height={32} rx={8} fill={MEM_A} />
        <Label x={GR + 52} y={rowY(0) + 30} size={22} anchor="middle" weight={700} color="#04211f">A</Label>
        <Label x={GR + 80} y={rowY(0) + 30} size={24} color={MEM_A_LIT} weight={600} opacity={1 - bTag}>memory A</Label>
      </g>
      <g opacity={bTag}>
        <rect x={GR + 34} y={rowY(4) + 6} width={36} height={32} rx={8} fill={MEM_B} />
        <Label x={GR + 52} y={rowY(4) + 30} size={22} anchor="middle" weight={700} color="#2a1500">B</Label>
      </g>
      {/* channel 4 belongs only to B */}
      {lightMark > 0.001 && <circle cx={ES.x + 47} cy={rowY(4) + G.p / 2} r={6} fill={MEM_B_LIT} opacity={lightMark} />}
      {keyTxt}

      <Strip x={ES.x} y={ES.y} values={eVals} color={ERASE} lit={ERASE_LIT} dir="v" pitch={G.p} cell={36} shown={eShown} glow={eGlow} />
      <Strip x={WS.x} y={WS.y} values={wVals} color={WRITE} lit={WRITE_LIT} dir="h" pitch={G.p} cell={36} shown={wShown} glow={wGlow} />
      <g opacity={eLbl}>
        <Label x={ES.x + 18} y={82} size={26} anchor="middle" weight={700} color={ERASE_LIT}>erase gate</Label>
        <Label x={ES.x + 18} y={108} size={21} anchor="middle" color={SOFT} opacity={1 - s.get(scene.subOut)}>per key channel</Label>
      </g>
      <g opacity={wLbl}>
        <Label x={GR + 16} y={80} size={26} weight={700} color={WRITE_LIT}>write gate</Label>
        <Label x={GR + 16} y={106} size={21} color={SOFT} opacity={1 - s.get(scene.subOut)}>per value channel</Label>
      </g>
      <VBracket x={ES.x - 10} y0={rowY(0) + 6} y1={rowY(4) - 6} color={ERASE_LIT} side={1} opacity={Math.max(hardGlow, lightMark)} />
      <Label x={ES.x - 18} y={rowY(2) + 8} size={24} anchor="end" color={ERASE_LIT} weight={700} opacity={Math.max(hardGlow, lightMark)}>1.0</Label>
      <Label x={ES.x - 22} y={rowY(4) + 30} size={24} anchor="end" color={SOFT} weight={700} opacity={lightMark}>0.4</Label>

      {/* between grid and plot: hand-set / learned, still 8 × 8 */}
      <g opacity={hand}>
        <Label x={700} y={410} size={22} anchor="middle" color={SOFT} opacity={1 - learned}>{'set by hand\nin this example'}</Label>
        <Label x={700} y={410} size={22} anchor="middle" color={INK} weight={600} opacity={learned}>{'in the paper:\nlearned'}</Label>
      </g>
      <Label x={700} y={420} size={28} anchor="middle" weight={700} color={INK} opacity={still}>still 8 × 8</Label>

      {dialEls}
      {plotEls}
      {barEls}
      {big}
      {curveLbls}
      <ExampleTag x={1222} y={58} text="toy example, computed" opacity={Math.max(s.get(scene.bBar), plotNow)} />
      <Label x={(P.x0 + P.x1) / 2} y={104} size={25} anchor="middle" weight={700} color={INK} opacity={finale}>in this toy, two gates beat one scalar</Label>
    </Camera>
  );
}
const fmt2 = (b: number) => (b > 0.995 ? '1' : b < 0.005 ? '0' : b.toFixed(2));
export const vizScene = () => scene;
