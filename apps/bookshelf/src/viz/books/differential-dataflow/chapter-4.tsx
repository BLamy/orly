// Differential Dataflow, chapter 4: one long time axis. Updates float above it as molten amber dots; the magenta
// frontier sweeps right and crystallizes everything it passes into settled slate. Then the axis unfolds into a
// round × iteration grid and the frontier becomes a staircase.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  CastDefs,
  CHIP_INK,
  CHIP_SOFT,
  FrontierDefs,
  FrontierLine,
  Glow,
  INK,
  Label,
  MAGENTA_LIT,
  MINUS,
  PLUS,
  PLUS_LIT,
  SLATE,
  SLATE_LIT,
  SOFT,
  Tag,
  bump,
  clamp01,
  diffText,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  ui,
  vis,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'differential-dataflow-4';

// ── the axis ──
const X = (t: number) => 120 + t * 170;
const X2 = (t: number) => 490 + t * 118; // the small axis of the last line
const AXIS_Y = 440;
const T_MAX = 6.5;

// updates (example times)
const DOTS = [
  { t: 0.5, y: 330 },
  { t: 1.2, y: 384 },
  { t: 1.8, y: 300 },
  { t: 2.4, y: 368 },
  { t: 3.0, y: 316 },
  { t: 3.6, y: 390 },
];
const NEW_DOTS = [
  { t: 4.4, y: 336 },
  { t: 4.9, y: 380 },
  { t: 5.4, y: 310 },
  { t: 5.8, y: 364 },
  { t: 6.3, y: 326 },
];
const CHIP_Y = 232;

// ── the grid (lines 7–9) ──
const G0 = { x: 400, y: 500 };
const CELL = 88;
const GMAX = 4.6;
const gx = (a: number) => G0.x + a * CELL;
const gy = (b: number) => G0.y - b * CELL;
const STAIR = [
  [1, 3],
  [2, 1],
  [3, 0],
];
const SETTLED_POLY: [number, number][] = [
  [0, 0],
  [3, 0],
  [3, 1],
  [2, 1],
  [2, 3],
  [1, 3],
  [1, GMAX],
  [0, GMAX],
];
const MOLTEN_POLY: [number, number][] = [
  [1, GMAX],
  [1, 3],
  [2, 3],
  [2, 1],
  [3, 1],
  [3, 0],
  [GMAX, 0],
  [GMAX, GMAX],
];
const STAIR_PATH: [number, number][] = [
  [1, GMAX],
  [1, 3],
  [2, 3],
  [2, 1],
  [3, 1],
  [3, 0],
  [GMAX, 0],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the output at time 3, and the question
  const axis = tl.channel('axis', 0);
  tl.tween(axis, 1, { at: 0, dur: 1.2, ease: ease.draw });
  const outIn = vis(tl, 'outIn', voice.on(0, 'output') - 0.05, undefined, 0.6);
  const outLbl = vis(tl, 'outLbl', voice.on(0, 'stamped') - 0.05, voice.at(1) + 0.5, 0.45, 0.4);
  const racer = tl.channel('racer', 0);
  tl.tween(racer, 1, { at: voice.on(0, 'still') - 0.3, dur: 1.2, ease: ease.enter });
  tl.tween(racer, 2, { at: voice.at(1) + 0.4, dur: 0.6, ease: ease.move });
  const ask = vis(tl, 'ask', voice.on(0, 'could') - 0.05, voice.at(1) + 0.4, 0.45, 0.5);

  // line 1: molten
  const dotsIn = tl.channel('dotsIn', 0);
  tl.tween(dotsIn, 1, { at: voice.on(1, 'every') - 0.05, dur: 1.2, ease: ease.linear });
  const molten = vis(tl, 'molten', voice.on(1, 'molten') - 0.05, voice.at(3), 0.45, 0.4);
  const noAct = vis(tl, 'noAct', voice.on(1, 'read') - 0.05, voice.at(2) + 0.3, 0.45, 0.4);

  // line 2: the input promises 4
  const inputIn = vis(tl, 'inputIn', voice.on(2, 'input') - 0.05, voice.on(7, 'inside') - 0.1, 0.5, 0.5);
  const adv = tl.channel('adv', 0);
  tl.tween(adv, 1, { at: voice.on(2, 'Calling') - 0.05, dur: 0.4, ease: ease.enter });
  const band = tl.channel('band', 0);
  tl.tween(band, 1, { at: voice.on(2, 'four') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(band, 0, { at: voice.on(3, 'frontier') - 0.05, dur: 0.6, ease: ease.move });
  const promise = vis(tl, 'promise', voice.on(2, 'no') - 0.05, voice.at(3) + 0.2, 0.45, 0.4);
  const promised = tl.channel('promised', 4);
  tl.set(promised, 5, voice.on(6, 'commitment') - 0.05);
  tl.set(promised, 6, voice.on(6, 'one') - 0.05);

  // line 3: the frontier sweeps and crystallizes
  const fOn = vis(tl, 'fOn', voice.on(3, 'frontier') - 0.05, voice.on(7, 'inside') - 0.1, 0.5, 0.5);
  const front = tl.channel('front', 0);
  tl.tween(front, 1.85, { at: voice.on(3, 'sweeps') - 0.05, dur: 4.2, ease: ease.move });
  const fLbl = vis(tl, 'fLbl', voice.on(3, 'frontier') - 0.05, voice.on(7, 'inside') - 0.1, 0.45, 0.4);
  const committed = vis(tl, 'committed', voice.on(3, 'Committed') - 0.05, voice.at(4) + 0.2, 0.4, 0.4);
  const final = vis(tl, 'final', voice.on(3, 'Final') - 0.05, voice.at(4) + 0.2, 0.4, 0.4);

  // line 4: held outputs commit when the frontier passes them
  const pen = vis(tl, 'pen', voice.on(4, 'counts') - 0.05, voice.on(4, 'commit') + 0.6, 0.5, 0.5);
  const heldLbl = vis(tl, 'heldLbl', voice.on(4, 'held') - 0.05, voice.on(4, 'commit') + 0.6, 0.45, 0.4);
  tl.tween(front, 3.62, { at: voice.on(4, 'moment') - 0.05, dur: 1.9, ease: ease.linear });
  const down = tl.channel('down', 0);
  tl.tween(down, 1, { at: voice.on(4, 'commit') - 0.05, dur: 0.9, ease: ease.move });
  const downLbl = vis(tl, 'downLbl', voice.on(4, 'commit') - 0.05, voice.at(5) + 0.3, 0.45, 0.4);

  // line 5: the probe
  const probeIn = vis(tl, 'probeIn', voice.on(5, 'probe') - 0.05, voice.at(6) - 0.1, 0.5, 0.4);
  const codeIn = vis(tl, 'codeIn', voice.on(5, 'caller') - 0.05, voice.at(6) - 0.1, 0.5, 0.4);
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: voice.on(5, 'steps') - 0.05, dur: 1.9, ease: ease.linear });
  tl.tween(front, 4.0, { at: voice.on(5, 'until') - 0.05, dur: 0.8, ease: ease.move });
  const lamp = tl.channel('lamp', 0);
  tl.tween(lamp, 1, { at: voice.on(5, 'yes') - 0.15, dur: 0.3, ease: ease.enter });
  const timely = vis(tl, 'timely', voice.on(5, 'Timely') - 0.05, voice.at(6) - 0.1, 0.5, 0.4);

  // line 6: new updates land ahead; commitment rolls on
  const newIn = tl.channel('newIn', 0);
  tl.tween(newIn, 1, { at: voice.on(6, 'New') - 0.05, dur: 1.8, ease: ease.linear });
  tl.tween(newIn, 2, { at: voice.on(6, 'commitment') + 0.6, dur: 2.6, ease: ease.linear });
  const aheadLbl = vis(tl, 'aheadLbl', voice.on(6, 'landing') - 0.05, voice.on(6, 'commitment') - 0.1, 0.45, 0.4);
  tl.tween(front, 4.12, { at: voice.on(6, 'Nothing') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(front, 5.0, { at: voice.on(6, 'commitment') - 0.05, dur: 1.8, ease: ease.move });
  tl.tween(front, 6.0, { at: voice.on(6, 'one') - 0.05, dur: 1.5, ease: ease.move });
  const nextLbl = vis(tl, 'nextLbl', voice.on(6, 'commitment') - 0.05, voice.on(7, 'inside') - 0.1, 0.45, 0.4);

  // line 7: the axis unfolds into a grid
  const lineOut = tl.channel('lineOut', 0);
  tl.tween(lineOut, 1, { at: voice.on(7, 'inside') - 0.1, dur: 0.8, ease: ease.move });
  const toGrid = tl.channel('toGrid', 0);
  tl.tween(toGrid, 1, { at: voice.on(7, 'inside') - 0.05, dur: 1.4, ease: ease.move });
  const yAxis = tl.channel('yAxis', 0);
  tl.tween(yAxis, 1, { at: voice.on(7, 'timestamp') - 0.05, dur: 1.2, ease: ease.draw });
  const pair = vis(tl, 'pair', voice.on(7, 'coordinate') - 0.05, voice.on(7, 'partially') - 0.1, 0.45, 0.4);
  const xName = vis(tl, 'xName', voice.on(7, 'input') - 0.05, voice.on(9, 'decides') - 0.1, 0.45, 0.4);
  const yName = vis(tl, 'yName', voice.on(7, 'loop#2') - 0.05, voice.on(9, 'decides') - 0.1, 0.45, 0.4);
  const neither = vis(tl, 'neither', voice.on(7, 'partially') - 0.05, voice.at(8) + 0.2, 0.45, 0.4);
  const gridTag = vis(tl, 'gridTag', voice.on(7, 'coordinate') - 0.05, undefined, 0.45);

  // line 8: the staircase
  const stair = tl.channel('stair', 0);
  tl.tween(stair, 1, { at: voice.on(8, 'staircase') - 0.05, dur: 1.2, ease: ease.draw });
  const marks = vis(tl, 'marks', voice.on(8, 'set') - 0.05, undefined, 0.45);
  const setLbl = vis(tl, 'setLbl', voice.on(8, 'set') - 0.05, voice.on(9, 'decides') - 0.1, 0.45, 0.4);
  const anti = vis(tl, 'anti', voice.on(8, 'incomparable') - 0.05, voice.on(9, 'decides') - 0.1, 0.45, 0.4);
  const settled = vis(tl, 'settled', voice.on(8, 'history') - 0.05, undefined, 0.7);
  const settledLbl = vis(tl, 'settledLbl', voice.on(8, 'settled') - 0.1, voice.on(9, 'decides') - 0.1, 0.45, 0.4);
  const moltenG = vis(tl, 'moltenG', voice.on(8, 'still') - 0.05, undefined, 0.7);
  const moltenLbl = vis(tl, 'moltenLbl', voice.on(8, 'still') - 0.05, voice.on(9, 'decides') - 0.1, 0.45, 0.4);

  // line 9: both pictures, and the answer you can trust
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: voice.on(9, 'decides') - 0.05, dur: 1.2, ease: ease.move });
  const backAxis = tl.channel('backAxis', 0);
  tl.tween(backAxis, 1, { at: voice.on(9, 'output') - 0.05, dur: 1.2, ease: ease.draw });
  const finished = vis(tl, 'finished', voice.on(9, 'frontier') - 0.05, undefined, 0.5);
  const trust = vis(tl, 'trust', voice.on(9, 'trust') - 0.1, undefined, 0.45);

  return {
    tl,
    life,
    axis,
    outIn,
    outLbl,
    racer,
    ask,
    dotsIn,
    molten,
    noAct,
    inputIn,
    adv,
    band,
    promise,
    promised,
    fOn,
    front,
    fLbl,
    committed,
    final,
    pen,
    heldLbl,
    down,
    downLbl,
    probeIn,
    codeIn,
    steps,
    lamp,
    timely,
    newIn,
    aheadLbl,
    nextLbl,
    lineOut,
    toGrid,
    yAxis,
    pair,
    xName,
    yName,
    neither,
    gridTag,
    stair,
    marks,
    setLbl,
    anti,
    settled,
    settledLbl,
    moltenG,
    moltenLbl,
    shrink,
    backAxis,
    finished,
    trust,
  };
}
const scene = buildScene();

/** an update: molten (amber, shimmering halo) until the frontier passes it, then settled slate */
function Dot({ x, y, settle, life, i, opacity = 1, r = 19 }: { x: number; y: number; settle: number; life: number; i: number; opacity?: number; r?: number }) {
  if (opacity <= 0.01) return null;
  const m = 1 - clamp01(settle);
  const sh = 0.5 + 0.5 * Math.sin(life * 3.2 + i * 1.9);
  const jx = Math.sin(life * 5.1 + i * 2.3) * 1.6 * m;
  return (
    <g opacity={clamp01(opacity)}>
      {m > 0.01 && <circle cx={x + jx} cy={y} r={r * (2.1 + 0.5 * sh)} fill={AMBER_LIT} opacity={0.16 * m} />}
      {m > 0.01 && <circle cx={x + jx} cy={y} r={r * 1.35} fill={AMBER_LIT} opacity={0.22 * m * (0.6 + 0.4 * sh)} />}
      <circle cx={x + jx} cy={y} r={r} fill={mix(AMBER, SLATE, settle)} stroke={mix(AMBER_LIT, SLATE_LIT, settle)} strokeWidth={2.5} />
      {m > 0.01 && <circle cx={x + jx - r * 0.3} cy={y - r * 0.32} r={r * 0.35} fill="#fff3d6" opacity={0.7 * m} />}
      {settle > 0.5 && (
        <g transform={`translate(${x} ${y + 1}) scale(0.42)`} opacity={(settle - 0.5) * 2}>
          <path d="M-9,-4 L-9,-12 A9,9 0 0 1 9,-12 L9,-4" fill="none" stroke="#c9d3e1" strokeWidth={4} />
          <rect x={-14} y={-5} width={28} height={22} rx={4} fill="#c9d3e1" />
        </g>
      )}
      <line x1={x} y1={y + r} x2={x} y2={AXIS_Y - 4} stroke={mix(AMBER_LIT, SLATE_LIT, settle)} strokeWidth={1.5} strokeDasharray="3 5" opacity={0.45} />
    </g>
  );
}

/** an output difference: out · time · diff, molten or settled */
function OutChip({ x, y, time, diff, settle, life, opacity = 1, s = 1, check = 0 }: { x: number; y: number; time: string; diff: number; settle: number; life: number; opacity?: number; s?: number; check?: number }) {
  if (opacity <= 0.01) return null;
  const m = 1 - clamp01(settle);
  const sh = 0.5 + 0.5 * Math.sin(life * 3 + x * 0.01);
  const w = 176;
  const h = 46;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(opacity)}>
      {m > 0.01 && <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} rx={22} fill={AMBER_LIT} opacity={(0.14 + 0.12 * sh) * m} />}
      <rect x={-w / 2 + 2} y={-h / 2 + 5} width={w} height={h} rx={10} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={mix('#fff6e4', '#eef1f5', settle)} stroke={mix(AMBER, SLATE_LIT, settle)} strokeWidth={3} />
      <rect x={-w / 2 + 120} y={-h / 2 + 5} width={w - 125} height={h - 10} rx={8} fill={diff > 0 ? PLUS : MINUS} />
      <text y={2} fontSize={22} fontFamily={mono} textAnchor="middle" dominantBaseline="middle">
        <tspan x={-w / 2 + 34} fontSize={24} fontWeight={800} fill={CHIP_INK}>
          out
        </tspan>
        <tspan x={-w / 2 + 88} fontSize={22} fontWeight={700} fill={CHIP_SOFT}>
          {time}
        </tspan>
        <tspan x={-w / 2 + 120 + (w - 125) / 2} fontSize={25} fontWeight={800} fill="#fff" fontFamily={ui}>
          {diffText(diff)}
        </tspan>
      </text>
      {check > 0.01 && (
        <g transform={`translate(${w / 2 + 30} 0) scale(${0.6 + 0.4 * check})`} opacity={check}>
          <circle r={20} fill={PLUS_LIT} />
          <path d="M-9,1 L-2,8 L10,-7" fill="none" stroke="#0b1a17" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const front = g(S.front);
  const lineOut = g(S.lineOut);
  const lineOp = 1 - lineOut;
  const toGrid = g(S.toGrid);
  const shrink = g(S.shrink);
  const settleAt = (t: number) => smooth((front - t) / 0.12 + 0.5);

  // ── the main axis (lines 0–6), morphing into the grid's x axis (line 7) ──
  const axis = g(S.axis);
  const tg = smooth(toGrid);
  const ax0 = lerp(X(0), gx(0), tg);
  const ax1 = lerp(X(0) + (X(T_MAX) - X(0)) * axis, gx(GMAX), tg);
  const ay = lerp(AXIS_Y, G0.y, tg);
  const axisEl =
    axis > 0.01 && toGrid < 0.999 ? (
      <g opacity={1 - tg}>
        <line x1={ax0} y1={ay} x2={ax1} y2={ay} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
        {[0, 1, 2, 3, 4, 5, 6].map((t) => (
          <line key={t} x1={X(t)} y1={AXIS_Y} x2={X(t)} y2={AXIS_Y + 12} stroke={SOFT} strokeWidth={3} opacity={clamp01(axis * 7 - t) * lineOp} />
        ))}
        <text fontSize={24} fontWeight={700} fontFamily={ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle" opacity={lineOp * clamp01(axis * 2)}>
          {[0, 1, 2, 3, 4, 5, 6].map((t) => (
            <tspan key={t} x={X(t)} y={AXIS_Y + 34}>
              {t}
            </tspan>
          ))}
        </text>
      </g>
    ) : null;

  // ── settled band behind the frontier ──
  const fOn = g(S.fOn);
  const bandEl =
    fOn > 0.01 ? (
      <rect x={X(0)} y={AXIS_Y - 6} width={Math.max(0, X(front) - X(0))} height={12} rx={6} fill={SLATE_LIT} opacity={0.8 * fOn * lineOp} />
    ) : null;

  // ── dots ──
  const dotsIn = g(S.dotsIn);
  const newIn = g(S.newIn);
  const dotEls: ReactNode[] = [];
  DOTS.forEach((d, i) => {
    const u = stag(dotsIn, i, DOTS.length, 2);
    if (u <= 0.01) return;
    dotEls.push(<Dot key={`d${i}`} x={X(d.t)} y={lerp(d.y - 60, d.y, smooth(u))} settle={fOn > 0 ? settleAt(d.t) : 0} life={life} i={i} opacity={u * lineOp} />);
  });
  NEW_DOTS.forEach((d, i) => {
    const u = i < 3 ? stag(clamp01(newIn), i, 3, 1.2) : stag(clamp01(newIn - 1), i - 3, 2, 1.2);
    if (u <= 0.01) return;
    dotEls.push(<Dot key={`n${i}`} x={X(d.t)} y={lerp(120, d.y, smooth(u))} settle={settleAt(d.t)} life={life} i={i + 7} opacity={clamp01(u * 2) * lineOp} />);
  });

  // ── the output chips ──
  const outIn = g(S.outIn);
  const pen = g(S.pen);
  const down = g(S.down);
  const outEls: ReactNode[] = [];
  const chipFor = (t: number, diff: number, key: string, op: number) => {
    if (op <= 0.01) return;
    const st = settleAt(t) * (fOn > 0 ? 1 : 0);
    const y = lerp(CHIP_Y, 128, smooth(down) * st);
    outEls.push(<OutChip key={key} x={X(t)} y={y} time={`t${t}`} diff={diff} settle={st} life={life} opacity={op * lineOp} />);
  };
  chipFor(3, 1, 'o3', outIn);
  chipFor(2, 1, 'o2', pen);
  const penEl =
    pen > 0.01 ? (
      <g opacity={pen * (1 - smooth(down)) * lineOp}>
        <rect x={X(2) - 110} y={CHIP_Y - 40} width={X(3) - X(2) + 220} height={80} rx={18} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} strokeDasharray="8 7" />
        {[2, 3].map((t) => {
          const open = settleAt(t);
          return (
            <g key={t} transform={`translate(${X(t) + 66} ${CHIP_Y - 38})`}>
              <path d={`M-7,-2 L-7,-9 A7,7 0 0 1 7,-9 L7,${-2 - open * 7}`} fill="none" stroke={mix(AMBER_LIT, PLUS_LIT, open)} strokeWidth={3.5} transform={`rotate(${open * -25} 7 -2)`} />
              <rect x={-11} y={-3} width={22} height={17} rx={3} fill={mix(AMBER_LIT, PLUS_LIT, open)} />
            </g>
          );
        })}
      </g>
    ) : null;

  // the racer: another update for time 3, not yet landed
  const racer = g(S.racer);
  const racerEl =
    racer > 0.01 && racer < 2 ? (
      <g opacity={clamp01(racer * 2) * (1 - clamp01(racer - 1))}>
        <line x1={lerp(1260, X(4.4), smooth(Math.min(racer, 1))) + 30} y1={300} x2={1260} y2={300} stroke={AMBER_LIT} strokeWidth={3} strokeDasharray="2 10" opacity={0.6} />
        <Dot x={lerp(1260, X(4.4), smooth(Math.min(racer, 1)))} y={300} settle={0} life={life} i={11} />
        <text x={lerp(1260, X(4.4), smooth(Math.min(racer, 1)))} y={258} fontSize={40} fontWeight={800} fontFamily={ui} fill={AMBER_LIT} textAnchor="middle" dominantBaseline="middle">
          ?
        </text>
      </g>
    ) : null;

  // ── the input and its promise ──
  const inputIn = g(S.inputIn);
  const adv = g(S.adv);
  const band = g(S.band);
  const promised = g(S.promised);
  const inputEl =
    inputIn > 0.01 ? (
      <g opacity={inputIn * lineOp}>
        <rect x={72} y={70} width={270} height={92} rx={16} fill="#1f2738" stroke={MAGENTA_LIT} strokeWidth={3} />
        <text x={207} fontSize={24} fontFamily={ui} textAnchor="middle" dominantBaseline="middle">
          <tspan x={207} y={98} fontSize={26} fontWeight={800} fill={INK}>
            input
          </tspan>
          <tspan x={207} y={136} fontSize={25} fontWeight={700} fill={MAGENTA_LIT} fontFamily={mono} fillOpacity={adv}>
            {`advance_to(${promised})`}
          </tspan>
        </text>
      </g>
    ) : null;
  const bandEl2 =
    band > 0.01 ? (
      <g opacity={band * lineOp}>
        <rect x={X(0)} y={AXIS_Y - 16} width={(X(4) - X(0)) * clamp01(band * 1.2)} height={32} rx={16} fill={MAGENTA_LIT} opacity={0.35} />
        <rect x={X(0)} y={AXIS_Y - 5} width={(X(4) - X(0)) * clamp01(band * 1.2)} height={10} rx={5} fill="#ffd6ee" />
      </g>
    ) : null;

  // ── the probe ──
  const probeIn = g(S.probeIn);
  const lamp = g(S.lamp);
  const steps = g(S.steps);
  const probeEl =
    probeIn > 0.01 ? (
      <g opacity={probeIn}>
        <rect x={880} y={64} width={330} height={100} rx={16} fill="#1f2738" stroke={lamp > 0.5 ? PLUS_LIT : SOFT} strokeWidth={3} />
        <Label x={1000} y={100} text="probe" size={30} weight={800} color={INK} />
        <Label x={1000} y={138} text="reached time 4?" size={24} weight={600} color={SOFT} />
        <circle cx={1160} cy={114} r={26} fill={lamp > 0.01 ? mix('#39415a', PLUS_LIT, lamp) : '#39415a'} stroke={SOFT} strokeWidth={2} />
        {lamp > 0.01 && <circle cx={1160} cy={114} r={52} fill={PLUS_LIT} opacity={0.2 * lamp} />}
        {/* the worker being stepped: a looping arrow */}
        {steps > 0 && steps < 1 && (
          <g transform={`translate(1160 114) rotate(${steps * 720})`} opacity={bump(steps) * 1.4}>
            <path d="M0,-40 A40,40 0 1 1 -34,-21" fill="none" stroke={MAGENTA_LIT} strokeWidth={4} />
            <path d="M-34,-21 l-2,-14 l12,6 Z" fill={MAGENTA_LIT} />
          </g>
        )}
      </g>
    ) : null;

  // ── the grid ──
  const yAxis = g(S.yAxis);
  const stair = g(S.stair);
  const marks = g(S.marks);
  const settled = g(S.settled);
  const moltenG = g(S.moltenG);
  const gridOn = toGrid > 0.01;
  const sk = smooth(shrink);
  const GS = lerp(1, 0.6, sk);
  const gTx = lerp(0, 150 - G0.x * 0.6 + 0 * G0.x, sk);
  const gTy = lerp(0, 470 - G0.y * 0.6, sk);
  const poly = (pts: [number, number][]) => pts.map(([a, b]) => `${gx(a)},${gy(b)}`).join(' ');
  const stairPts = STAIR_PATH.map(([a, b]) => `${gx(a)},${gy(b)}`).join(' ');
  const shimmer = 0.5 + 0.5 * Math.sin(life * 2.6);
  const gridEl = gridOn ? (
    <g transform={`translate(${gTx} ${gTy}) scale(${GS})`}>
      <defs>
        <clipPath id={`${UID}-gridClip`}>
          <rect x={gx(0)} y={gy(GMAX)} width={GMAX * CELL} height={GMAX * CELL} />
        </clipPath>
      </defs>
      {settled > 0.01 && <polygon points={poly(SETTLED_POLY)} fill={`url(#${UID}-slate)`} opacity={0.95 * settled} />}
      {moltenG > 0.01 && (
        <g clipPath={`url(#${UID}-gridClip)`} opacity={moltenG}>
          <polygon points={poly(MOLTEN_POLY)} fill={AMBER} opacity={0.18 + 0.1 * shimmer} />
          {Array.from({ length: 14 }, (_, i) => {
            const a = 1.2 + ((i * 0.83) % 3.3);
            const b = 0.4 + ((i * 1.37) % 4.0);
            const inside = !(a < 1 || (a < 2 && b < 3) || (a < 3 && b < 1));
            if (!inside) return null;
            const sh = 0.5 + 0.5 * Math.sin(life * 3 + i * 1.7);
            return <circle key={i} cx={gx(a)} cy={gy(b)} r={6 + 3 * sh} fill={AMBER_LIT} opacity={0.35 + 0.35 * sh} />;
          })}
        </g>
      )}
      {/* grid lines */}
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k} opacity={0.5 * clamp01(yAxis * 1.5)}>
          <line x1={gx(k)} y1={gy(0)} x2={gx(k)} y2={gy(GMAX)} stroke={SOFT} strokeWidth={1} opacity={0.35} />
          <line x1={gx(0)} y1={gy(k)} x2={gx(GMAX)} y2={gy(k)} stroke={SOFT} strokeWidth={1} opacity={0.35} />
        </g>
      ))}
      <line x1={gx(0)} y1={gy(0)} x2={gx(GMAX)} y2={gy(0)} stroke={SOFT} strokeWidth={4} opacity={tg} />
      <line x1={gx(0)} y1={gy(0)} x2={gx(0)} y2={gy(GMAX * yAxis)} stroke={SOFT} strokeWidth={4} />
      <text fontSize={22} fontWeight={700} fontFamily={ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle" opacity={clamp01(yAxis * 1.5) * (1 - sk)}>
        {[0, 1, 2, 3, 4].map((k) => (
          <tspan key={`x${k}`} x={gx(k)} y={gy(0) + 24}>
            {k}
          </tspan>
        ))}
      </text>
      <text fontSize={22} fontWeight={700} fontFamily={ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle" opacity={clamp01(yAxis * 1.5) * (1 - sk)}>
        {[1, 2, 3, 4].map((k) => (
          <tspan key={`y${k}`} x={gx(0) - 22} y={gy(k)}>
            {k}
          </tspan>
        ))}
      </text>
      {stair > 0.01 && (
        <polyline points={stairPts} fill="none" stroke={MAGENTA_LIT} strokeWidth={7} strokeLinejoin="round" pathLength={1} strokeDasharray={`${stair} 1`} />
      )}
      {stair > 0.01 && <polyline points={stairPts} fill="none" stroke={MAGENTA_LIT} strokeWidth={18} opacity={0.18} pathLength={1} strokeDasharray={`${stair} 1`} />}
      {/* the example pairs */}
      {g(S.pair) > 0.01 && <circle cx={gx(2)} cy={gy(1)} r={12} fill={INK} opacity={g(S.pair)} />}
      {g(S.pair) > 0.01 && <Label x={gx(2) + 18} y={gy(1) - 26} text="(2, 1)" size={30} weight={800} anchor="start" color={INK} opacity={g(S.pair)} />}
      {g(S.neither) > 0.01 && (
        <g opacity={g(S.neither)}>
          {[
            [1, 3],
            [2, 1],
          ].map(([a, b]) => (
            <g key={`${a}${b}`}>
              <circle cx={gx(a)} cy={gy(b)} r={22} fill={PLUS_LIT} opacity={0.25} />
              <circle cx={gx(a)} cy={gy(b)} r={12} fill={PLUS_LIT} />
            </g>
          ))}
          <text fontSize={28} fontWeight={800} fontFamily={ui} fill={PLUS_LIT} dominantBaseline="middle">
            <tspan x={gx(1) + 20} y={gy(3) - 26}>
              (1, 3)
            </tspan>
            <tspan x={gx(2) + 20} y={gy(1) - 26}>
              (2, 1)
            </tspan>
          </text>
        </g>
      )}
      {marks > 0.01 &&
        STAIR.map(([a, b], i) => (
          <g key={i} opacity={stag(marks, i, 3, 1)}>
            <circle cx={gx(a)} cy={gy(b)} r={16} fill={MAGENTA_LIT} />
            <circle cx={gx(a)} cy={gy(b)} r={7} fill="#fff" />
          </g>
        ))}
      <Label x={gx(1.1)} y={gy(0.55)} text="settled" size={30} weight={800} color="#dfe6f0" opacity={g(S.settledLbl)} />
      <Label x={gx(3.3)} y={gy(3.4)} text="still molten" size={30} weight={800} color={AMBER_LIT} opacity={g(S.moltenLbl)} />
    </g>
  ) : null;

  // ── line 9: the axis comes back, small, on the right ──
  const backAxis = g(S.backAxis);
  const finalF = 4.4 + 0.4 * clamp01((life - voice.at(9)) / 8);
  const backEl =
    backAxis > 0.01 ? (
      <g>
        <line x1={X2(0)} y1={AXIS_Y} x2={X2(0) + (X2(6) - X2(0)) * backAxis} y2={AXIS_Y} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
        <rect x={X2(0)} y={AXIS_Y - 6} width={(X2(finalF) - X2(0)) * clamp01(backAxis * 1.3)} height={12} rx={6} fill={SLATE_LIT} opacity={0.8} />
        <text fontSize={22} fontWeight={700} fontFamily={ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle" opacity={clamp01(backAxis * 2 - 1)}>
          {[0, 2, 4, 6].map((t) => (
            <tspan key={t} x={X2(t)} y={AXIS_Y + 30}>
              {t}
            </tspan>
          ))}
        </text>
        {[...DOTS, ...NEW_DOTS.slice(0, 3)].map((d, i) => {
          const u = clamp01(backAxis * 2 - i * 0.08);
          if (u <= 0.01) return null;
          return <Dot key={i} x={X2(d.t)} y={d.y + 20} r={13} settle={smooth((finalF - d.t) / 0.1 + 0.5)} life={life} i={i} opacity={u} />;
        })}
        <FrontierLine uid={UID} x={X2(finalF)} y0={250} y1={AXIS_Y + 18} phase={life * 2.2} amp={5} opacity={clamp01(backAxis * 2 - 0.6)} />
        <OutChip x={X2(3)} y={CHIP_Y + 6} time="t3" diff={1} settle={1} life={life} s={0.9} check={g(S.trust)} opacity={clamp01(backAxis * 2 - 0.8)} />
      </g>
    ) : null;

  const fx = X(front);
  const nextP = promised;

  return (
    <g>
      <CastDefs uid={UID} />
      <FrontierDefs uid={UID} />
      <Glow uid={UID} id="gPaper" x={640} y={360} r={720} opacity={0.5} />
      {axisEl}
      {bandEl}
      {bandEl2}
      {dotEls}
      {racerEl}
      {penEl}
      {outEls}
      {inputEl}
      <FrontierLine uid={UID} x={fx} y0={170} y1={AXIS_Y + 20} phase={life * 2.2} amp={6} opacity={fOn * lineOp} />
      {probeEl}
      {gridEl}
      {backEl}
      {/* labels */}
      <Label x={X(3)} y={CHIP_Y - 52} text="output · time 3" size={30} weight={800} color={AMBER_LIT} opacity={g(S.outLbl)} />
      <Label x={X(4.6)} y={366} text="could another still arrive?" size={32} weight={700} color={INK} opacity={g(S.ask)} />
      <Label x={X(1.5)} y={250} text="molten" size={40} weight={800} color={AMBER_LIT} opacity={g(S.molten) * lineOp} />
      <Label x={X(3) + 110} y={CHIP_Y} text="can read, must not act" size={28} weight={700} anchor="start" color={SOFT} opacity={g(S.noAct)} />
      <Label x={X(2)} y={AXIS_Y - 300 + 60} text="no update earlier than 4" size={32} weight={800} color={MAGENTA_LIT} opacity={g(S.promise)} />
      <Label x={fx} y={498} text="frontier" size={30} weight={800} color={MAGENTA_LIT} opacity={g(S.fLbl) * lineOp} />
      <Label x={X(0.5)} y={DOTS[0].y + 48} text="committed" size={26} weight={700} color="#c9d3e1" opacity={g(S.committed)} />
      <Label x={X(1.2)} y={DOTS[1].y + 46} text="final" size={26} weight={700} color="#c9d3e1" opacity={g(S.final)} />
      <Label x={X(2) - 124} y={CHIP_Y} text="held back" size={28} weight={700} anchor="end" color={AMBER_LIT} opacity={g(S.heldLbl) * lineOp} />
      <Label x={X(2.5)} y={74} text="commits downstream" size={30} weight={700} color={PLUS_LIT} opacity={g(S.downLbl)} />
      {g(S.codeIn) > 0.01 && <Label x={918} y={200} text="while probe.less_than(time) { worker.step(); }" size={22} weight={500} family={mono} color={SOFT} opacity={g(S.codeIn)} />}
      {g(S.timely) > 0.01 && (
        <g opacity={g(S.timely)}>
          <rect x={890} y={232} width={300} height={44} rx={22} fill={MAGENTA_LIT} opacity={0.12 + 0.08 * Math.sin(life * 4)} />
          <Label x={1040} y={255} text="timely progress tracking" size={24} weight={700} color={INK} />
        </g>
      )}
      <Label x={X(5.1)} y={250} text="new updates land ahead" size={28} weight={700} color={AMBER_LIT} opacity={g(S.aheadLbl)} />
      <Label x={Math.min(fx + 16, 1000)} y={146} text={`next promise: ${nextP}`} size={30} weight={800} anchor="start" color={MAGENTA_LIT} opacity={g(S.nextLbl) * lineOp} />
      <Label x={gx(GMAX / 2)} y={gy(0) + 60} text="input round" size={28} weight={700} color={INK} opacity={g(S.xName)} />
      {g(S.yName) > 0.01 && (
        <text x={gx(0) - 62} y={gy(GMAX / 2)} fontSize={28} fontWeight={700} fontFamily={ui} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={g(S.yName)} transform={`rotate(-90 ${gx(0) - 62} ${gy(GMAX / 2)})`}>
          loop iteration
        </text>
      )}
      <Label x={1040} y={200} text="(1,3) vs (2,1): neither first" size={28} weight={700} color={PLUS_LIT} opacity={g(S.neither)} />
      <Label x={1040} y={200} text="frontier = a set of times" size={30} weight={800} color={MAGENTA_LIT} opacity={g(S.setLbl)} />
      <Label x={1040} y={250} text="antichain" size={30} weight={700} color={SOFT} opacity={g(S.anti)} />
      <Tag x={1040} y={300} text="an example" opacity={g(S.gridTag) * (1 - smooth(shrink))} />
      <Label x={760} y={150} text="the frontier says what is finished" size={34} weight={800} color={INK} opacity={g(S.finished)} />
      <Label x={X2(3)} y={CHIP_Y - 46} text="output · time 3 · committed" size={26} weight={700} color={PLUS_LIT} opacity={g(S.trust)} />
    </g>
  );
}

export const vizScene = () => scene;
