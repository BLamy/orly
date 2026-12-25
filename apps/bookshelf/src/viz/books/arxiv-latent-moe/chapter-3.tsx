// Experts in a Smaller Room, chapter 3: one tall expert slab made of unit rows. Squeezed to a quarter it seems to lose a
// quarter of its mind; the rows show the budget is units (error ~ 1/units, whatever the width), six slabs become
// twenty-four, a field of 16 splits into 64 and the ways to choose explode, and the ablation holds to four.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  CastDefs,
  COST,
  GOLD,
  GOLD_LIT,
  Glow,
  Label,
  RIGHT,
  SOFT,
  Slab,
  Tick,
  clamp01,
  lerp,
  mix,
  smooth,
  vis,
} from './cast';
import type { Tone } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'arxiv-latent-moe-3';
const ROWS = 20;
const FULL = 240;

// ── toy counting, exact ──
function choose(n: number, k: number) {
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
}
const C16 = choose(16, 2); // 120
const C64 = choose(64, 8); // 4,426,165,368
const BITS16 = Math.log2(C16); // 6.91
const BITS64 = Math.log2(C64); // 32.04

// subsets that flicker through the field
const rnd = mulberry32(37);
const pick = (n: number, k: number) => {
  const s = new Set<number>();
  while (s.size < k) s.add(Math.floor(rnd() * n));
  return s;
};
const SUBS64 = Array.from({ length: 60 }, () => pick(64, 8));
const SUBS16 = Array.from({ length: 30 }, () => pick(16, 2));
const FIX64 = SUBS64[7];
const FIX16 = new Set([5, 10]);

// ── field geometry: 4×4 slots of a full slab, each splitting into 4 slims ──
const F_CP = 80;
const F_W = 60;
const F_RP = 80;
const F_H = 62;
const F_Y = 110;
const slotX = (x0: number, s: number) => x0 + (s % 4) * F_CP;
const slotBase = (s: number) => F_Y + Math.floor(s / 4) * F_RP + F_H;
const slimX = (x0: number, s: number, q: number) => slotX(x0, s) + q * (F_W / 4) + 0.6;

// ── row of six ──
const SIX_X = 96;
const SIX_P = 114;
const SIX_W = 100;
const SIX_H = 200;
const SIX_B = 450;

// ── the curve: error ~ 1/u ──
const PX0 = 690;
const PX1 = 1150;
const PY0 = 420;
const curveX = (u: number) => PX0 + ((u - 1) / 21) * (PX1 - PX0);
const curveY = (u: number) => PY0 - 245 / u;

// ── tally ──
const T_X = 860;
const T_SEG = 15;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const end = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, end, { at: 0, dur: end, ease: ease.linear });

  // the slab's geometry
  const cx = tl.channel('cx', 640);
  const w = tl.channel('w', FULL);
  const h = tl.channel('h', 330);
  const base = tl.channel('base', 450);
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const big = tl.channel('big', 1);

  // line 0
  tl.tween(w, FULL / 4, { at: voice.on(0, 'squeezed'), dur: 1.3, ease: ease.move });
  const qLbl = vis(tl, 'qLbl', voice.on(0, 'quarter'), voice.at(1), 0.5, 0.5);
  const chunk = tl.channel('chunk', 0);
  tl.tween(chunk, 1, { at: voice.on(0, 'quarter#2'), dur: 1.0, ease: ease.move });
  tl.tween(chunk, 0, { at: voice.at(1) + 0.2, dur: 1.0, ease: ease.move });
  const doors = vis(tl, 'doors', voice.on(0, 'two'), undefined, 0.6);
  const doorT = vis(tl, 'doorT', voice.on(0, 'theory'), undefined, 0.5);
  const doorA = vis(tl, 'doorA', voice.on(0, 'ablation'), voice.at(1), 0.5, 0.5);

  // line 1: the theory
  tl.tween(cx, 380, { at: voice.at(1), dur: 1.2, ease: ease.move });
  const toPlot = tl.channel('toPlot', 0);
  tl.tween(toPlot, 1, { at: voice.at(1), dur: 1.3, ease: ease.move });
  const unitsLbl = vis(tl, 'unitsLbl', voice.on(1, 'simple'), voice.at(2), 0.5, 0.5);
  const unitFlash = tl.channel('unitFlash', 0);
  tl.tween(unitFlash, 1, { at: voice.on(1, 'simple'), dur: 1.4, ease: ease.linear });
  const units = tl.channel('units', 0);
  tl.tween(units, 1, { at: voice.on(1, 'how'), dur: 2.6, ease: ease.linear });
  const errLbl = vis(tl, 'errLbl', voice.on(1, 'activates'), voice.at(2), 0.5, 0.5);
  tl.tween(w, FULL, { at: voice.on(1, 'not'), dur: 0.9, ease: ease.move });
  tl.tween(w, FULL / 4, { at: voice.on(1, 'not') + 1.0, dur: 0.9, ease: ease.move });
  const sameLbl = vis(tl, 'sameLbl', voice.on(1, 'not'), voice.at(2), 0.5, 0.5);
  const plotOut = tl.channel('plotOut', 1);
  tl.tween(plotOut, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });

  // line 2: the budget
  tl.tween(cx, SIX_X + SIX_W / 2, { at: voice.at(2), dur: 1.2, ease: ease.move });
  tl.tween(w, SIX_W, { at: voice.at(2), dur: 1.2, ease: ease.move });
  tl.tween(h, SIX_H, { at: voice.at(2), dur: 1.2, ease: ease.move });
  tl.tween(units, 0, { at: voice.at(2), dur: 0.8, ease: ease.move });
  const p6 = tl.channel('p6', 0);
  tl.tween(p6, 1, { at: voice.on(2, 'active#2'), dur: 1.2, ease: ease.move });
  const tally = vis(tl, 'tally', voice.on(2, 'active#2'), undefined, 0.5);
  const mLbl = vis(tl, 'mLbl', voice.on(2, 'inner'), voice.on(2, 'Compressing'), 0.5, 0.4);
  const budLbl = vis(tl, 'budLbl', voice.on(2, 'times'), undefined, 0.5);
  const pNarrow = tl.channel('pNarrow', 0);
  tl.tween(pNarrow, 1, { at: voice.on(2, 'Compressing'), dur: 1.1, ease: ease.move });
  const sameT = vis(tl, 'sameT', voice.on(2, 'holds'), voice.on(2, 'recommended'), 0.5, 0.4);
  const p24 = tl.channel('p24', 0);
  tl.tween(p24, 1, { at: voice.on(2, 'recommended'), dur: 1.1, ease: ease.move });
  const tally24 = tl.channel('tally24', 0);
  tl.tween(tally24, 1, { at: voice.on(2, 'quadruples'), dur: 1.0, ease: ease.move });
  const fourT = vis(tl, 'fourT', voice.on(2, 'quadruples'), undefined, 0.5);
  const tallyOut = tl.channel('tallyOut', 1);
  tl.tween(tallyOut, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });

  // line 3: the field
  tl.set(big, 0, voice.at(2) + 1.25);
  const pField = tl.channel('pField', 0);
  tl.tween(pField, 1, { at: voice.at(3), dur: 1.3, ease: ease.move });
  const pSplit = tl.channel('pSplit', 0);
  tl.tween(pSplit, 1, { at: voice.on(3, 'more'), dur: 1.2, ease: ease.move });
  const flick = tl.channel('flick', 0);
  tl.tween(flick, 14, { at: voice.on(3, 'Count'), dur: voice.on(3, 'explodes') - voice.on(3, 'Count'), ease: ease.linear });
  tl.tween(flick, 52, { at: voice.on(3, 'explodes'), dur: voice.end(3) - voice.on(3, 'explodes') + 0.6, ease: ease.linear });
  const flickOn = vis(tl, 'flickOn', voice.on(3, 'Count'), voice.on(4, 'Eight') - 0.05, 0.3, 0.2);
  const waysLbl = vis(tl, 'waysLbl', voice.on(3, 'ways'), voice.at(4), 0.5, 0.5);
  const boom = tl.channel('boom', 0);
  tl.tween(boom, 1, { at: voice.on(3, 'explodes'), dur: 0.6, ease: ease.pop });

  // line 4: count it
  const apart = tl.channel('apart', 0);
  tl.tween(apart, 1, { at: voice.at(4), dur: 1.2, ease: ease.move });
  const left16 = vis(tl, 'left16', voice.on(4, 'Two'), undefined, 0.6);
  const l16Lbl = vis(tl, 'l16Lbl', voice.on(4, 'Two'), undefined, 0.5);
  const bits7 = tl.channel('bits7', 0);
  tl.tween(bits7, 1, { at: voice.on(4, 'about'), dur: 0.8, ease: ease.move });
  const fix64 = vis(tl, 'fix64', voice.on(4, 'Eight'), undefined, 0.3);
  const r64Lbl = vis(tl, 'r64Lbl', voice.on(4, 'Eight'), undefined, 0.5);
  const bits32 = tl.channel('bits32', 0);
  tl.tween(bits32, 1, { at: voice.on(4, 'about#2'), dur: 1.2, ease: ease.move });
  const mill = tl.channel('mill', 0);
  tl.tween(mill, 1, { at: voice.on(4, 'thirty seven'), dur: 0.7, ease: ease.pop });
  const toy = vis(tl, 'toy', voice.on(4, 'toy'), undefined, 0.5);
  const fieldsOut = tl.channel('fieldsOut', 1);
  tl.tween(fieldsOut, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });

  // line 5: the ablation
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: voice.at(5), dur: 0.8, ease: ease.enter });
  tl.set(cx, 640, voice.at(5));
  tl.set(w, FULL, voice.at(5));
  tl.set(h, 300, voice.at(5));
  tl.set(base, 420, voice.at(5));
  tl.set(big, 1, voice.at(5));
  const row = vis(tl, 'row', voice.on(5, 'sweep'), undefined, 0.6);
  const t1 = tl.channel('t1', 0);
  tl.tween(t1, 1, { at: voice.on(5, 'Quality'), dur: 0.5, ease: ease.draw });
  const t2 = tl.channel('t2', 0);
  tl.tween(t2, 1, { at: voice.on(5, 'two'), dur: 0.5, ease: ease.draw });
  tl.tween(w, FULL / 2, { at: voice.on(5, 'two'), dur: 0.7, ease: ease.move });
  const t4 = tl.channel('t4', 0);
  tl.tween(t4, 1, { at: voice.on(5, 'four'), dur: 0.5, ease: ease.draw });
  tl.tween(w, FULL / 4, { at: voice.on(5, 'four'), dur: 0.7, ease: ease.move });
  const holdLbl = vis(tl, 'holdLbl', voice.on(5, 'Quality'), voice.at(6), 0.5, 0.5);
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(5, 'adopts'), dur: 0.8, ease: ease.draw });
  const beyond = tl.channel('beyond', 0);
  tl.tween(beyond, 1, { at: voice.on(5, 'doesn'), dur: 1.0, ease: ease.draw });

  // line 6: the control
  const rowOut = tl.channel('rowOut', 1);
  tl.tween(rowOut, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(rowOut, 1, { at: voice.on(7, 'Ablations'), dur: 0.7, ease: ease.enter });
  tl.tween(cx, 420, { at: voice.at(6), dur: 1.0, ease: ease.move });
  const qBar = vis(tl, 'qBar', voice.at(6) + 0.4, voice.at(7), 0.6, 0.6);
  const red = tl.channel('red', 0);
  tl.tween(red, 1, { at: voice.on(6, 'shrink'), dur: 0.7, ease: ease.move });
  tl.tween(red, 0, { at: voice.on(6, 'Add'), dur: 0.7, ease: ease.move });
  const noLbl = vis(tl, 'noLbl', voice.on(6, 'without'), voice.on(6, 'Add') - 0.1, 0.5, 0.4);
  const qual = tl.channel('qual', 1);
  tl.tween(qual, 0.32, { at: voice.on(6, 'quality'), dur: 1.2, ease: ease.move });
  tl.tween(qual, 0.88, { at: voice.on(6, 'recovers'), dur: 1.2, ease: ease.move });
  const addSl = tl.channel('addSl', 0);
  tl.tween(addSl, 1, { at: voice.on(6, 'Add'), dur: 1.0, ease: ease.move });
  tl.tween(addSl, 0, { at: voice.at(7), dur: 0.6, ease: ease.move });
  const yesLbl = vis(tl, 'yesLbl', voice.on(6, 'recovers'), voice.at(7), 0.5, 0.5);
  const lock = vis(tl, 'lock', voice.on(6, 'original'), voice.at(7), 0.5, 0.5);

  // line 7: the closing picture
  tl.tween(cx, 250, { at: voice.at(7), dur: 1.2, ease: ease.move });
  tl.tween(h, 330, { at: voice.at(7), dur: 1.2, ease: ease.move });
  tl.tween(base, 450, { at: voice.at(7), dur: 1.2, ease: ease.move });
  const unitsEnd = tl.channel('unitsEnd', 0);
  tl.tween(unitsEnd, 1, { at: voice.on(7, 'active'), dur: 1.4, ease: ease.linear });
  const auLbl = vis(tl, 'auLbl', voice.on(7, 'active'), undefined, 0.5);
  const choices = vis(tl, 'choices', voice.on(7, 'routing'), undefined, 0.7);
  const flick2 = tl.channel('flick2', 0);
  tl.tween(flick2, 20, { at: voice.on(7, 'routing'), dur: end - voice.on(7, 'routing') - 0.9, ease: ease.linear });
  const rowEnd = tl.channel('rowEnd', 0);
  tl.tween(rowEnd, 1, { at: voice.at(7), dur: 0.01 });
  const task = tl.channel('task', 0);
  tl.tween(task, 1, { at: voice.on(7, 'limit'), dur: 0.8, ease: ease.draw });
  const budgetEnd = vis(tl, 'budgetEnd', voice.on(7, 'budget'), undefined, 0.6);

  return {
    tl, life, cx, w, h, base, grow, big, qLbl, chunk, doors, doorT, doorA, toPlot, unitsLbl, unitFlash, units, errLbl,
    sameLbl, plotOut, p6, tally, mLbl, budLbl, pNarrow, sameT, p24, tally24, fourT, tallyOut, pField, pSplit, flick,
    flickOn, waysLbl, boom, apart, left16, l16Lbl, bits7, fix64, r64Lbl, bits32, mill, toy, fieldsOut, back, row,
    t1, t2, t4, holdLbl, ring, beyond, rowOut, qBar, red, noLbl, qual, addSl, yesLbl, lock, unitsEnd, auLbl, choices,
    flick2, rowEnd, task, budgetEnd,
  };
}
const scene = buildScene();

/** the hero slab with its unit rows */
function UnitSlab({ x, base, w, h, lit, flash, chunk, tone, opacity = 1, life = 0 }: { x: number; base: number; w: number; h: number; lit: number; flash: number; chunk: number; tone: Tone; opacity?: number; life?: number }) {
  const rows: ReactNode[] = [];
  const rh = h / ROWS;
  const chunkRows = ROWS / 4;
  for (let i = 0; i < ROWS; i++) {
    const fromBottom = ROWS - 1 - i;
    const on = clamp01(lit * ROWS - fromBottom);
    const fl = flash > 0 && flash < 1 ? Math.max(0, 1 - Math.abs(flash * (ROWS + 4) - 2 - i) / 2) : 0;
    const inChunk = i < chunkRows;
    const dx = inChunk ? chunk * 70 : 0;
    const dy = 0;
    const restC = tone === 'gold' ? '#7a5a06' : tone === 'red' ? '#6f2522' : '#1e5c58';
    const sh = 0.1 + 0.1 * Math.sin(life * 1.4 - i * 0.45);
    const c = inChunk && chunk > 0.02 ? mix(restC, COST, chunk) : mix(restC, '#ffcf73', Math.max(on, fl, sh));
    rows.push(<rect key={i} x={x + 5 + dx} y={base - h + i * rh + 2 + dy} width={Math.max(1, w - 10)} height={Math.max(1, rh - 3.5)} rx={1.5} fill={c} opacity={inChunk ? 1 - chunk * 0.35 : 1} />);
  }
  return (
    <g opacity={opacity}>
      <Slab uid={UID} x={x} base={base} w={w} h={h} depth={16} tone={tone} fire={lit * 0.35} />
      {rows}
    </g>
  );
}

function SettingsRow({ x0, y, gap, t1, t2, t4, ring, beyond, opacity, beyondText, arrow = 1.5, textX }: { x0: number; y: number; gap: number; t1: number; t2: number; t4: number; ring: number; beyond: number; opacity: number; beyondText: string; arrow?: number; textX?: number }) {
  if (opacity <= 0.01) return null;
  const xs = [x0, x0 + gap, x0 + gap * 2];
  const ticks = [t1, t2, t4];
  const circ = 2 * Math.PI * 34;
  return (
    <g opacity={opacity}>
      {['1×', '2×', '4×'].map((t, k) => (
        <g key={t}>
          <Label x={xs[k]} y={y + 13} size={36} weight={700} color={k === 2 ? GOLD_LIT : CREAM}>{t}</Label>
          <Tick x={xs[k]} y={y - 62} s={26} u={ticks[k]} />
        </g>
      ))}
      <circle cx={xs[2]} cy={y} r={34} fill="none" stroke={GOLD_LIT} strokeWidth={3.5} strokeDasharray={circ} strokeDashoffset={circ * (1 - clamp01(ring))} transform={`rotate(-90 ${xs[2]} ${y})`} />
      <line x1={xs[2] + 46} y1={y} x2={xs[2] + 46 + (gap * arrow) * clamp01(beyond)} y2={y} stroke={SOFT} strokeWidth={3} strokeDasharray="4 8" strokeLinecap="round" />
      <Label x={textX ?? xs[2] + 46 + gap * 0.75} y={y + (textX ? 72 : 44)} size={24} weight={500} color={SOFT} opacity={clamp01(beyond * 2 - 0.6)}>{beyondText}</Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (ch: ChannelRef<number>) => s.get(ch);
  const life = v(scene.life);
  const cx = v(scene.cx);
  const w = v(scene.w);
  const h = v(scene.h) * smooth(v(scene.grow));
  const base = v(scene.base);
  const big = v(scene.big);
  const out: ReactNode[] = [];

  // doors / the plot frame
  const doors = v(scene.doors);
  const toPlot = smooth(v(scene.toPlot));
  const plotOut = v(scene.plotOut);
  if (doors > 0.01 && plotOut > 0.01) {
    const dT = v(scene.doorT);
    const dA = v(scene.doorA);
    const fx = lerp(170, 650, toPlot);
    const fy = lerp(190, 120, toPlot);
    const fw = lerp(160, 540, toPlot);
    const fh = lerp(220, 340, toPlot);
    out.push(
      <g key="doors" opacity={doors * plotOut}>
        <rect x={fx} y={fy} width={fw} height={fh} rx={16} fill="#11161e" stroke={mix('#55606e', GOLD_LIT, dT)} strokeWidth={2.5} />
        <Glow uid={UID} x={fx + fw / 2} y={fy + fh / 2} r={fw * 0.7} kind="gold" opacity={dT * 0.25 * (1 - toPlot)} />
        <Label x={fx + fw / 2} y={fy + fh / 2 + 12} size={34} weight={700} color={mix('#9aa3b0', GOLD_LIT, dT)} opacity={1 - toPlot}>theory</Label>
        <Label x={fx + 22} y={fy - 14} size={26} weight={600} color={GOLD_LIT} anchor="start" opacity={toPlot}>theory</Label>
        {toPlot < 0.99 && (
          <g opacity={1 - toPlot}>
            <rect x={950} y={190} width={160} height={220} rx={16} fill="#11161e" stroke={mix('#55606e', GOLD_LIT, dA)} strokeWidth={2.5} />
            <Glow uid={UID} x={1030} y={300} r={110} kind="gold" opacity={dA * 0.25} />
            <Label x={1030} y={312} size={34} weight={700} color={mix('#9aa3b0', GOLD_LIT, dA)}>ablation</Label>
          </g>
        )}
      </g>,
    );
    // the curve: error ~ 1/units
    const u = v(scene.units);
    if (toPlot > 0.5) {
      const uNow = 1 + 21 * u;
      const pts: string[] = [];
      for (let k = 1; k <= uNow + 1e-6; k += 0.25) pts.push(`${curveX(k).toFixed(1)},${curveY(k).toFixed(1)}`);
      const op = clamp01((toPlot - 0.5) * 2) * plotOut;
      out.push(
        <g key="plot" opacity={op}>
          <line x1={PX0} y1={PY0} x2={PX1 + 10} y2={PY0} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
          <line x1={PX0} y1={PY0} x2={PX0} y2={150} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={PX1 + 10} y={PY0 + 30} size={24} weight={500} color={SOFT} anchor="end">units</Label>
          <Label x={PX0 + 12} y={166} size={24} weight={500} color={SOFT} anchor="start">error</Label>
          {pts.length > 1 && <polyline points={pts.join(' ')} fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
          {u > 0 && <circle cx={curveX(uNow)} cy={curveY(uNow)} r={7} fill="#ffe2a0" />}
          <Label x={960} y={220} size={28} color={AMBER} opacity={v(scene.errLbl)}>error falls as 1 / units</Label>
          <Label x={960} y={290} size={26} weight={600} color={CREAM} opacity={v(scene.sameLbl)}>wider or narrower input:</Label>
          <Label x={960} y={324} size={26} weight={600} color={CREAM} opacity={v(scene.sameLbl)}>same curve</Label>
        </g>,
      );
    }
  }

  // the hero slab
  const chunk = v(scene.chunk);
  const tone: Tone = v(scene.red) > 0.5 ? 'red' : w < FULL * 0.6 ? 'gold' : 'teal';
  const lit = Math.max(v(scene.units), v(scene.unitsEnd));
  const back = v(scene.back);
  const inLine5 = s.t >= voice.at(5) - 0.01;
  if (big > 0.5) {
    out.push(
      <g key="slab" opacity={inLine5 ? back : 1}>
        <StageGlow x={cx + 8} y={base - h / 2} r={Math.max(w, 140) * 1.5} kind={tone === 'red' ? 'red' : tone === 'gold' ? 'gold' : 'teal'} />
        {w < FULL - 1 && s.t < voice.at(6) && (
          <rect x={cx - FULL / 2} y={base - h} width={FULL} height={h} rx={3} fill="none" stroke={GOLD_LIT} strokeOpacity={0.45 * clamp01((FULL - w) / 40) * (inLine5 ? 1 : 1 - v(scene.toPlot))} strokeWidth={1.5} strokeDasharray="6 6" />
        )}
        <UnitSlab x={cx - w / 2} base={base} w={w} h={h} lit={lit} flash={v(scene.unitFlash)} chunk={chunk} tone={tone} life={life} />
      </g>,
    );
  }
  // line 0 labels
  out.push(
    <g key="l0">
      <Label x={640} y={92} size={32} weight={700} color={GOLD_LIT} opacity={v(scene.qLbl)}>a quarter of the width</Label>
      <Label x={cx + 110} y={base - h + 70} size={84} weight={800} color={COST} opacity={chunk} anchor="start">?</Label>
      <Label x={cx + 165} y={base - h + 44} size={28} weight={600} color={COST} opacity={chunk} anchor="start">a quarter of</Label>
      <Label x={cx + 165} y={base - h + 78} size={28} weight={600} color={COST} opacity={chunk} anchor="start">the intelligence?</Label>
      <Label x={cx - w / 2 - 22} y={base - h / 2 + 8} size={28} color={'#ffcf73'} anchor="end" opacity={v(scene.unitsLbl)}>units</Label>
    </g>,
  );

  // line 2: six slabs → narrow → 24; line 3: 24 → field of 16 → 64
  const p6 = smooth(v(scene.p6));
  const pN = smooth(v(scene.pNarrow));
  const p24 = v(scene.p24);
  const pF = smooth(v(scene.pField));
  const pS = smooth(v(scene.pSplit));
  const apart = smooth(v(scene.apart));
  const fieldsOut = v(scene.fieldsOut);
  const flickOn = v(scene.flickOn);
  const fix64 = v(scene.fix64);
  const sub = SUBS64[Math.floor(v(scene.flick)) % SUBS64.length];
  const fieldX0 = lerp(480, 780, apart);
  if (s.t >= voice.at(2) + 1.2 && s.t < voice.at(5) + 0.7) {
    const els: ReactNode[] = [];
    for (let i = 0; i < 24; i++) {
      const k = Math.floor(i / 4);
      const j = i % 4;
      if (k > 0 && p6 <= 0) continue;
      if (j > 0 && p24 <= 0) continue;
      // row-of-six geometry
      const sx = SIX_X + k * SIX_P;
      const spread = k === 0 ? 1 : clamp01(p6 * 1.4 - (k - 1) * 0.08);
      let x = lerp(SIX_X, sx, smooth(spread));
      let ww = lerp(SIX_W, SIX_W / 4 - 4, pN);
      x = x + (pN * 2);
      const copy = j === 0 ? 1 : smooth(clamp01(p24 * 1.5 - (j - 1) * 0.25));
      x = lerp(x, sx + j * (SIX_W / 4) + 2, j === 0 ? pN : copy);
      let hh = SIX_H;
      let bb = SIX_B;
      let op = (k === 0 ? 1 : clamp01(spread * 3)) * (j === 0 ? 1 : copy);
      let fire = j > 0 || p24 > 0.5 ? smooth(p24) * 0.85 : 0;
      // into the field (first 16 only)
      if (pF > 0) {
        if (i < 16) {
          x = lerp(x, slotX(480, i), pF);
          ww = lerp(ww, F_W, pF);
          hh = lerp(hh, F_H, pF);
          bb = lerp(bb, slotBase(i), pF);
          fire = fire * (1 - pF);
        } else op *= 1 - clamp01(pF * 2);
      }
      if (op <= 0.01) continue;
      if (pS > 0 && i < 16) {
        // split into four slims, gold
        for (let q = 0; q < 4; q++) {
          const idx = i * 4 + q;
          const xs = lerp(slotX(fieldX0, i), slimX(fieldX0, i, q), pS);
          const ws = lerp(F_W, F_W / 4 - 1.6, pS);
          const on = Math.max(flickOn * (sub.has(idx) ? 1 : 0), fix64 * (FIX64.has(idx) ? 1 : 0));
          const qop = q === 0 ? 1 : clamp01(pS * 3);
          const tw = 0.85 + 0.15 * Math.sin(life * 1.2 + idx);
          els.push(<rect key={`f${idx}`} x={xs} y={slotBase(i) - F_H} width={ws} height={F_H} rx={1.5} fill={mix(mix('#8a6a10', '#d4a52a', tw), '#fff4d0', on)} opacity={qop * fieldsOut} />);
        }
        continue;
      }
      const t: Tone = pN > 0.5 || pF > 0.5 ? 'gold' : 'teal';
      els.push(<Slab key={`s${i}`} uid={UID} x={x} base={bb} w={ww} h={hh} depth={pF > 0.5 ? 6 : 12} tone={t} fire={fire} opacity={op * fieldsOut} glow={false} />);
    }
    out.push(
      <g key="many">
        {pF > 0.3 && <Glow uid={UID} x={fieldX0 + 150} y={260} r={260} kind="gold" opacity={0.3 * fieldsOut} sy={0.9} />}
        {els}
        <Label x={fieldX0 + 150} y={448} size={28} weight={600} color={CREAM} opacity={clamp01((pF - 0.6) * 3) * (1 - pS) * (1 - apart)}>16 experts</Label>
        <Label x={fieldX0 + 150} y={448} size={28} weight={600} color={GOLD_LIT} opacity={pS * (1 - apart)}>64 smaller experts</Label>
      </g>,
    );
  }
  // the tally: budget K × m
  const tally = v(scene.tally);
  const tallyOut = v(scene.tallyOut);
  if (tally > 0.01 && tallyOut > 0.01) {
    const n = 6 + Math.round(18 * smooth(v(scene.tally24)));
    const segs: ReactNode[] = [];
    const shown6 = Math.round(6 * clamp01(p6 * 1.2));
    for (let k = 0; k < n; k++) {
      if (k < 6 && k >= Math.max(1, shown6)) continue;
      segs.push(<rect key={k} x={T_X} y={SIX_B - (k + 1) * T_SEG + 1.5} width={64} height={T_SEG - 3} rx={2} fill={k < 6 ? (pN > 0.5 ? GOLD : '#3fa7a0') : GOLD_LIT} />);
    }
    out.push(
      <g key="tally" opacity={tally * tallyOut}>
        <Glow uid={UID} x={T_X + 32} y={SIX_B - n * T_SEG * 0.5} r={n * 9 + 40} kind="gold" opacity={0.3} sy={1.4} />
        <line x1={T_X - 14} x2={T_X + 78} y1={SIX_B} y2={SIX_B} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
        {segs}
        <line x1={T_X - 14} x2={T_X + 78} y1={SIX_B - 6 * T_SEG} y2={SIX_B - 6 * T_SEG} stroke={CREAM} strokeOpacity={0.6 * v(scene.sameT)} strokeWidth={2} strokeDasharray="5 5" />
        <Label x={T_X + 94} y={256} size={34} weight={700} color={GOLD_LIT} anchor="start" opacity={v(scene.budLbl)}>budget</Label>
        <Label x={T_X + 94} y={292} size={28} weight={600} anchor="start" opacity={v(scene.budLbl)}>K × m</Label>
        <Label x={T_X + 94} y={384} size={26} weight={600} color={CREAM} anchor="start" opacity={v(scene.sameT)}>compress only:</Label>
        <Label x={T_X + 94} y={416} size={26} weight={600} color={CREAM} anchor="start" opacity={v(scene.sameT)}>same</Label>
        <Label x={T_X + 94} y={130} size={28} weight={700} color={GOLD_LIT} anchor="start" opacity={v(scene.fourT)}>recommended:</Label>
        <Label x={T_X + 94} y={164} size={28} weight={700} color={GOLD_LIT} anchor="start" opacity={v(scene.fourT)}>4 times as much</Label>
      </g>,
    );
    // m: the height of one slab
    const mL = v(scene.mLbl);
    if (mL > 0.01) {
      const x = SIX_X + 5 * SIX_P + SIX_W + 26;
      out.push(
        <g key="m" opacity={mL} stroke={CREAM} strokeWidth={2.5} strokeLinecap="round">
          <line x1={x} x2={x} y1={SIX_B - SIX_H} y2={SIX_B} />
          <line x1={x - 7} x2={x + 7} y1={SIX_B - SIX_H} y2={SIX_B - SIX_H} />
          <line x1={x - 7} x2={x + 7} y1={SIX_B} y2={SIX_B} />
          <Label x={x + 16} y={SIX_B - SIX_H / 2 + 10} size={30} weight={700} anchor="start" color={CREAM}>m</Label>
        </g>,
      );
    }
  }
  // line 3 label
  const boom = v(scene.boom);
  out.push(
    <Label key="ways" x={830} y={270} size={30 * (1 + 0.18 * boom)} weight={700} color={mix('#e6edf6', GOLD_LIT, boom)} anchor="start" opacity={v(scene.waysLbl) * (1 - apart)}>ways to pick who fires</Label>,
  );
  // line 4: the 16 field on the left, bits, the big ratio
  const left16 = v(scene.left16);
  if (left16 > 0.01 && fieldsOut > 0.01) {
    const els: ReactNode[] = [];
    const sub16 = SUBS16[Math.floor(v(scene.flick)) % SUBS16.length];
    for (let i = 0; i < 16; i++) {
      const on = FIX16.has(i) ? 1 : flickOn * (sub16.has(i) ? 0 : 0);
      els.push(<Slab key={i} uid={UID} x={slotX(180, i)} base={slotBase(i)} w={F_W} h={F_H} depth={6} tone="teal" fire={on} glow={false} />);
    }
    out.push(<g key="l16" opacity={left16 * fieldsOut}>{els}</g>);
  }
  if (apart > 0.01 && fieldsOut > 0.01) {
    const b7 = smooth(v(scene.bits7)) * BITS16 * 10;
    const b32 = smooth(v(scene.bits32)) * BITS64 * 10;
    const mill = v(scene.mill);
    out.push(
      <g key="count" opacity={fieldsOut}>
        <Label x={340} y={94} size={32} weight={700} color={CREAM} opacity={v(scene.l16Lbl)}>2 of 16</Label>
        <Label x={940} y={94} size={32} weight={700} color={GOLD_LIT} opacity={v(scene.r64Lbl)}>8 of 64</Label>
        <Label x={340} y={448} size={28} weight={600} opacity={clamp01(v(scene.bits7) * 3)}>{`${C16} ways · 7 bits`}</Label>
        <Label x={940} y={448} size={28} weight={600} opacity={clamp01(v(scene.bits32) * 3)}>4.4 billion ways · 32 bits</Label>
        <rect x={180} y={462} width={b7} height={18} rx={4} fill={CREAM} />
        <rect x={780} y={462} width={b32} height={18} rx={4} fill={GOLD_LIT} />
        <Label x={640} y={244} size={46 * (0.7 + 0.3 * clamp01(mill))} weight={800} color={GOLD_LIT} opacity={clamp01(mill * 1.5)}>37 million×</Label>
        <Label x={640} y={278} size={26} weight={600} color={CREAM} opacity={clamp01(mill * 1.5)}>the combinations</Label>
        <Label x={640} y={58} size={22} weight={500} color={SOFT} opacity={v(scene.toy)}>a toy example</Label>
        <Label x={640} y={520} size={22} weight={500} color={SOFT} opacity={clamp01(v(scene.bits7) * 2)}>a bit = one yes/no question</Label>
      </g>,
    );
  }

  // line 5: the settings row under the slab; line 7 it moves to the right
  const row = v(scene.row);
  const rowOut = v(scene.rowOut);
  const endPhase = s.t >= voice.at(7);
  out.push(
    <g key="row">
      <Label x={640} y={86} size={32} weight={700} color={RIGHT} opacity={v(scene.holdLbl)}>quality preserved up to 4×</Label>
      <SettingsRow
        x0={endPhase ? 880 : 470}
        y={endPhase ? 300 : 484}
        gap={endPhase ? 100 : 170}
        arrow={endPhase ? 0.85 : 1.5}
        textX={endPhase ? 1000 : undefined}
        t1={v(scene.t1)}
        t2={v(scene.t2)}
        t4={v(scene.t4)}
        ring={v(scene.ring)}
        beyond={endPhase ? v(scene.task) : v(scene.beyond)}
        opacity={row * rowOut}
        beyondText={endPhase ? 'limit: depends on the task' : 'beyond 4×: not stated'}
      />
    </g>,
  );

  // line 6: quality bar, red slab, slims added back
  const qBar = v(scene.qBar);
  if (qBar > 0.01) {
    const QB = 420;
    const QH = 280;
    const q = v(scene.qual);
    const add = v(scene.addSl);
    const lock = v(scene.lock);
    const slims: ReactNode[] = [];
    for (let k = 1; k <= 3; k++) {
      const a = clamp01(add * 1.6 - (k - 1) * 0.3);
      if (a <= 0) continue;
      slims.push(<Slab key={k} uid={UID} x={cx - w / 2 + k * (w + 14) * smooth(a)} base={base} w={w} h={h} depth={16} tone="gold" opacity={a} glow={false} />);
    }
    out.push(
      <g key="ctl" opacity={qBar}>
        {slims}
        <rect x={830} y={QB - QH - 20} width={130} height={QH + 26} rx={14} fill="#10141b" stroke={SOFT} strokeOpacity={0.35} />
        <rect x={845} y={QB - QH * q} width={100} height={QH * q - 4} rx={8} fill={q < 0.5 ? COST : RIGHT} opacity={0.9} />
        <line x1={815} x2={975} y1={QB - QH} y2={QB - QH} stroke={CREAM} strokeWidth={2.5} strokeDasharray="7 6" />
        <Label x={990} y={QB - QH + 8} size={24} weight={600} anchor="start" color={CREAM}>baseline</Label>
        <Label x={895} y={QB - QH - 40} size={28} weight={700}>quality</Label>
        <Label x={990} y={QB - 30} size={22} weight={500} anchor="start" color={SOFT}>a sketch, not data</Label>
        <Label x={cx} y={base + 44} size={26} weight={600} color={COST} opacity={v(scene.noLbl)}>no extra experts: quality drops</Label>
        <Label x={cx + 110} y={base + 44} size={26} weight={600} color={RIGHT} opacity={v(scene.yesLbl)}>extra experts: much of the loss mitigated</Label>
        <g opacity={lock} transform={`translate(1000, ${QB - QH + 60})`}>
          <rect x={0} y={14} width={30} height={24} rx={4} fill={GOLD_LIT} />
          <path d="M6,14 v-6 a9,9 0 0 1 18,0 v6" fill="none" stroke={GOLD_LIT} strokeWidth={4} />
          <Label x={42} y={34} size={24} weight={600} anchor="start" color={GOLD_LIT}>same settings</Label>
          <Label x={42} y={64} size={24} weight={600} anchor="start" color={GOLD_LIT}>as the baseline</Label>
        </g>
      </g>,
    );
  }

  // line 7: active units + routing choices
  const choices = v(scene.choices);
  if (choices > 0.01) {
    const subE = SUBS64[Math.floor(v(scene.flick2)) % SUBS64.length];
    const els: ReactNode[] = [];
    for (let i = 0; i < 16; i++)
      for (let q = 0; q < 4; q++) {
        const idx = i * 4 + q;
        const on = subE.has(idx) ? 1 : 0;
        els.push(<rect key={idx} x={slimX(420, i, q)} y={slotBase(i) - F_H + 20} width={F_W / 4 - 1.6} height={F_H} rx={1.5} fill={on ? '#fff0c2' : '#8a6a10'} />);
      }
    out.push(
      <g key="choices" opacity={choices}>
        <Glow uid={UID} x={580} y={290} r={220} kind="gold" opacity={0.3} sy={0.8} />
        {els}
        <Label x={580} y={474} size={28} weight={600} color={GOLD_LIT}>routing choices</Label>
      </g>,
    );
  }
  out.push(
    <g key="end">
      <Label x={cx} y={base + 40} size={28} weight={600} color={'#ffcf73'} opacity={v(scene.auLbl)}>active units</Label>
      <Label x={640} y={86} size={34} weight={700} color={CREAM} opacity={v(scene.budgetEnd)}>the budget is units and choices, not width</Label>
    </g>,
  );

  return (
    <>
      <CastDefs uid={UID} />
      {out}
    </>
  );
}

function StageGlow({ x, y, r, kind }: { x: number; y: number; r: number; kind: 'teal' | 'gold' | 'red' }) {
  return <Glow uid={UID} x={x} y={y} r={r} kind={kind} opacity={0.35} sy={1.1} />;
}
export const vizScene = () => scene;
