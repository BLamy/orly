// Experts in a Smaller Room, chapter 5: the honest ledger. A page whose left column fills with what LatentMoE costs
// (throughput, projection compute, partial scope, reused settings) while the right side shows the evidence; then the
// book retraced in five stops, the two axes of the new scoreboard, serving and architecture meeting at the expert layer,
// and the ledger again: measured wins, named costs, accuracy per FLOP and per parameter.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  CREAM,
  CastDefs,
  COST,
  GOLD,
  GOLD_LIT,
  Gate,
  Glow,
  Label,
  SLATE,
  SLATE_LIT,
  SOFT,
  Slab,
  Strip,
  Tick,
  WIRE,
  clamp01,
  lerp,
  mix,
  smooth,
  vis,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const UID = 'arxiv-latent-moe-5';

// Table 5: tokens per second per GPU (latent / standard)
const TP = { c128: [1625.8, 1725.9], c1: [181.6, 206.6] };
const TP_SC = 560 / 1800;
const DX = 480; // detail area left

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const end = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, end, { at: 0, dur: end, ease: ease.linear });

  // the page
  const page = tl.channel('page', 0);
  tl.tween(page, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(page, 0, { at: voice.at(3), dur: 0.8, ease: ease.move });
  const head = vis(tl, 'head', 0.2, voice.at(3), 0.5, 0.5);

  // line 0: throughput
  const kern = vis(tl, 'kern', voice.on(0, 'current'), voice.at(1), 0.5, 0.5);
  const rowA = tl.channel('rowA', 0);
  tl.tween(rowA, 1, { at: voice.on(0, 'loses'), dur: 1.0, ease: ease.move });
  const e1 = vis(tl, 'e1', voice.on(0, 'six'), voice.at(3), 0.5, 0.5);
  const rowB = tl.channel('rowB', 0);
  tl.tween(rowB, 1, { at: voice.on(0, 'twelve'), dur: 0.8, ease: ease.move });
  const e2 = vis(tl, 'e2', voice.on(0, 'twelve'), voice.at(3), 0.5, 0.5);
  const tpOut = tl.channel('tpOut', 1);
  tl.tween(tpOut, 0, { at: voice.end(0) + 0.4, dur: 0.6, ease: ease.move });

  // line 1: bounded
  const comp = tl.channel('comp', 0);
  tl.tween(comp, 1, { at: voice.on(1, 'latent'), dur: 0.9, ease: ease.move });
  const sliver = tl.channel('sliver', 0);
  tl.tween(sliver, 1, { at: voice.on(1, 'nine'), dur: 0.6, ease: ease.move });
  const e3 = vis(tl, 'e3', voice.on(1, 'nine'), voice.at(3), 0.5, 0.5);
  const stdBar = tl.channel('stdBar', 0);
  tl.tween(stdBar, 1, { at: voice.on(1, 'standard'), dur: 0.9, ease: ease.move });
  const range = tl.channel('range', 0);
  tl.tween(range, 1, { at: voice.on(1, 'one'), dur: 2.6, ease: ease.move });
  const bOut = tl.channel('bOut', 1);
  tl.tween(bOut, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  const bounded = vis(tl, 'bounded', voice.on(1, 'real'), voice.at(2), 0.5, 0.5);

  // line 2: partial, untuned
  const sketch = vis(tl, 'sketch', voice.at(2) + 0.2, voice.at(3), 0.7, 0.6);
  const shared = tl.channel('shared', 0);
  tl.tween(shared, 1, { at: voice.on(2, 'shared'), dur: 0.6, ease: ease.enter });
  const router = vis(tl, 'router', voice.on(2, 'router'), voice.at(3), 0.5, 0.5);
  const e4 = vis(tl, 'e4', voice.on(2, 'partial'), voice.at(3), 0.5, 0.5);
  const lock = vis(tl, 'lock', voice.on(2, 'reused'), voice.at(3), 0.5, 0.5);
  const e5 = vis(tl, 'e5', voice.on(2, 'reused'), voice.at(3), 0.5, 0.5);
  const tune = tl.channel('tune', 0);
  tl.tween(tune, 1, { at: voice.on(2, 'more'), dur: 0.9, ease: ease.move });

  // line 3: five stops
  const stops = [
    voice.on(3, 'two'),
    voice.on(3, 'hidden'),
    voice.on(3, 'four'),
    voice.on(3, 'argument'),
    voice.on(3, 'receipts'),
  ].map((at, k) => vis(tl, `stop${k}`, at, voice.at(4), 0.6, 0.6));
  const path = tl.channel('path', 0);
  tl.tween(path, 1, { at: voice.on(3, 'two'), dur: voice.on(3, 'receipts') - voice.on(3, 'two') + 0.6, ease: ease.linear });
  const strip = vis(tl, 'strip', voice.at(3) + 0.3, voice.at(4), 0.7, 0.5);

  // line 4: the axes
  const tall = vis(tl, 'tall', voice.on(4, 'accuracy'), voice.on(4, 'accuracy#2'), 0.5, 0.6);
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: voice.on(4, 'price') - 0.2, dur: 0.5, ease: ease.draw });
  const ax = tl.channel('ax', 0);
  tl.tween(ax, 1, { at: voice.on(4, 'accuracy#2'), dur: 1.1, ease: ease.draw });
  const ay = tl.channel('ay', 0);
  tl.tween(ay, 1, { at: voice.on(4, 'per#2'), dur: 1.1, ease: ease.draw });
  const bills = tl.channel('bills', 0);
  tl.tween(bills, 1, { at: voice.on(4, 'Those'), dur: 2.4, ease: ease.linear });
  const axesOut = tl.channel('axesOut', 1);
  tl.tween(axesOut, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });

  // line 5: below and above
  const meetOff = voice.on(6, 'measured') - 0.9;
  const spines = vis(tl, 'spines', voice.on(5, 'Earlier'), meetOff, 0.7, 0.6);
  const layer = vis(tl, 'layer', voice.on(5, 'serving'), meetOff, 0.7, 0.6);
  const up = tl.channel('up', 0);
  tl.tween(up, 1, { at: voice.on(5, 'below'), dur: 1.0, ease: ease.move });
  const upLbl = vis(tl, 'upLbl', voice.on(5, 'memory'), meetOff, 0.5, 0.5);
  const down = tl.channel('down', 0);
  tl.tween(down, 1, { at: voice.on(5, 'above'), dur: 0.9, ease: ease.move });
  const downLbl = vis(tl, 'downLbl', voice.on(5, 'above'), meetOff, 0.5, 0.5);
  const narrow = tl.channel('narrow', 0);
  tl.tween(narrow, 1, { at: voice.on(5, 'moves'), dur: 1.4, ease: ease.move });

  // line 6: the ledger again
  const page2 = vis(tl, 'page2', meetOff + 0.2, undefined, 0.8);
  const l1 = tl.channel('l1', 0);
  tl.tween(l1, 1, { at: voice.on(6, 'measured'), dur: 0.7, ease: ease.move });
  const l2 = tl.channel('l2', 0);
  tl.tween(l2, 1, { at: voice.on(6, 'named'), dur: 0.7, ease: ease.move });
  const l3 = tl.channel('l3', 0);
  tl.tween(l3, 1, { at: voice.on(6, 'scoreboard'), dur: 0.8, ease: ease.move });
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: voice.on(6, 'what'), dur: 1.3, ease: ease.draw });

  return {
    tl, life, page, head, kern, rowA, e1, rowB, e2, tpOut, comp, sliver, e3, stdBar, range, bOut, bounded, sketch, shared,
    router, e4, lock, e5, tune, stops, path, strip, tall, cross, ax, ay, bills, axesOut, spines, layer, up, upLbl, down,
    downLbl, narrow, page2, l1, l2, l3, frame,
  };
}
const scene = buildScene();

/** one ledger entry: a big value and what it is */
function Entry({ y, value, name, color, u }: { y: number; value: string; name: string; color: string; u: number }) {
  if (u <= 0.01) return null;
  return (
    <g opacity={u} transform={`translate(${lerp(-20, 0, smooth(u))} 0)`}>
      <Label x={120} y={y} size={44} weight={800} color={color} anchor="start">{value}</Label>
      <Label x={122} y={y + 28} size={22} weight={500} color={SOFT} anchor="start">{name}</Label>
    </g>
  );
}

function Arrow({ x, y1, y2, u, color, life = 0, op = 1 }: { x: number; y1: number; y2: number; u: number; color: string; life?: number; op?: number }) {
  if (u <= 0.01 || op <= 0.01) return null;
  const y = lerp(y1, y2, smooth(u));
  const dir = y2 > y1 ? 1 : -1;
  return (
    <g opacity={clamp01(u * 3) * op}>
      <line x1={x} y1={y1} x2={x} y2={y - dir * 14} stroke={color} strokeWidth={10} strokeLinecap="round" />
      {u > 0.99 &&
        [0, 1, 2].map((k) => {
          const f = (life * 0.6 + k / 3) % 1;
          const yy = lerp(y1, y2, f);
          return <circle key={k} cx={x} cy={yy} r={7} fill="#ffffff" opacity={0.7 * Math.sin(Math.PI * f)} />;
        })}
      <path d={`M${x - 22},${y - dir * 22} L${x},${y + dir * 6} L${x + 22},${y - dir * 22} Z`} fill={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (ch: ChannelRef<number>) => s.get(ch);
  const life = v(scene.life);
  const out: ReactNode[] = [];

  // ── the page and its ledger column ──
  const page = v(scene.page);
  if (page > 0.01) {
    out.push(
      <g key="page" opacity={page}>
        <rect x={80} y={50} width={1120} height={470} rx={22} fill={`url(#${UID}-page)`} stroke={SOFT} strokeOpacity={0.22} />
        <line x1={430} x2={430} y1={84} y2={490} stroke={SOFT} strokeOpacity={0.2} strokeWidth={1.5} />
        <Label x={120} y={102} size={34} weight={800} color={COST} anchor="start" opacity={v(scene.head)}>costs</Label>
        <Entry y={170} value="−6%" name="at high concurrency" color={COST} u={v(scene.e1)} />
        <Entry y={250} value="−12%" name="at concurrency one" color={COST} u={v(scene.e2)} />
        <Entry y={330} value="+9%" name="projection compute" color={COST} u={v(scene.e3)} />
        <Entry y={410} value="partial" name="shared, router: full width" color={CREAM} u={v(scene.e4)} />
        <Entry y={490} value="untuned" name="baseline settings" color={CREAM} u={v(scene.e5)} />
      </g>,
    );
  }

  // line 0: throughput, from zero
  const tpOut = v(scene.tpOut);
  if (tpOut > 0.01 && v(scene.rowA) > 0.001) {
    const a = smooth(v(scene.rowA));
    const b = smooth(v(scene.rowB));
    const bar = (y: number, val: number, color: string, u: number) => (
      <>
        <rect x={DX} y={y} width={val * TP_SC * u} height={30} rx={6} fill={color} />
        <Label x={DX + val * TP_SC * u + 12} y={y + 24} size={24} weight={700} color={color} anchor="start" opacity={u}>{val.toFixed(1)}</Label>
      </>
    );
    out.push(
      <g key="tp" opacity={tpOut}>
        <Label x={DX} y={112} size={24} weight={600} color={SOFT} anchor="start">tokens per second per GPU</Label>
        <Label x={DX} y={144} size={22} weight={500} color={SOFT} anchor="start" opacity={v(scene.kern)}>current kernels: two H100s, vLLM</Label>
        <Label x={DX} y={200} size={26} weight={700} anchor="start" opacity={a}>concurrency 128</Label>
        {bar(214, TP.c128[0], GOLD_LIT, a)}
        {bar(250, TP.c128[1], CREAM, a)}
        <Label x={DX} y={340} size={26} weight={700} anchor="start" opacity={b}>concurrency 1</Label>
        {bar(354, TP.c1[0], GOLD_LIT, b)}
        {bar(390, TP.c1[1], CREAM, b)}
        <line x1={DX} x2={DX} y1={176} y2={436} stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />
        <rect x={DX} y={462} width={20} height={20} rx={4} fill={GOLD_LIT} />
        <Label x={DX + 30} y={480} size={22} weight={600} anchor="start" color={GOLD_LIT}>LatentMoE</Label>
        <rect x={DX + 180} y={462} width={20} height={20} rx={4} fill={CREAM} />
        <Label x={DX + 210} y={480} size={22} weight={600} anchor="start">standard</Label>
      </g>,
    );
  }

  out.push(<Label key="bnd" x={DX} y={112} size={30} weight={700} color={CREAM} anchor="start" opacity={v(scene.bounded) * v(scene.page)}>real, but bounded</Label>);
  // line 1: compute with its sliver, and the standard model's slowdown range
  const bOut = v(scene.bOut);
  if (bOut > 0.01 && v(scene.comp) > 0.001) {
    const c = smooth(v(scene.comp));
    const sl = smooth(v(scene.sliver));
    const sb = smooth(v(scene.stdBar));
    const rg = smooth(v(scene.range));
    const U = 190;
    out.push(
      <g key="bound" opacity={bOut}>
        <Label x={DX} y={170} size={24} weight={600} color={SOFT} anchor="start">compute</Label>
        <rect x={DX} y={186} width={U * c} height={36} rx={6} fill={GOLD_LIT} />
        <rect x={DX + U} y={186} width={U * 0.09 * sl} height={36} rx={3} fill={COST} />
        <Label x={DX + U * 1.09 + 14} y={214} size={30} weight={800} color={COST} anchor="start" opacity={sl}>+9%</Label>
        <Label x={DX} y={300} size={24} weight={600} color={SOFT} anchor="start" opacity={sb}>time per token</Label>
        <rect x={DX} y={316} width={U * sb} height={32} rx={6} fill={GOLD_LIT} opacity={sb} />
        <Label x={DX + U + 12} y={341} size={22} weight={600} color={GOLD_LIT} anchor="start" opacity={sb}>LatentMoE 1T</Label>
        <rect x={DX} y={364} width={U * 1.24 * sb} height={32} rx={6} fill={CREAM} />
        <rect x={DX + U * 1.24} y={364} width={U * (3.46 - 1.24) * rg} height={32} rx={6} fill={CREAM} opacity={0.35} />
        <line x1={DX + U * 1.24} x2={DX + U * (1.24 + 2.22 * rg)} y1={412} y2={412} stroke={COST} strokeWidth={3} />
        <line x1={DX + U * 1.24} x2={DX + U * 1.24} y1={404} y2={420} stroke={COST} strokeWidth={3} opacity={rg > 0.01 ? 1 : 0} />
        <line x1={DX + U * 3.46} x2={DX + U * 3.46} y1={404} y2={420} stroke={COST} strokeWidth={3} opacity={rg > 0.98 ? 1 : 0} />
        <Label x={DX + U * 2.35} y={450} size={30} weight={800} color={COST} opacity={clamp01(rg * 2 - 0.6)}>1.24× to 3.46× slower</Label>
        <Label x={DX} y={436} size={22} weight={600} color={CREAM} anchor="start" opacity={sb}>standard 1.35T</Label>
        <Label x={DX} y={490} size={22} weight={500} color={SOFT} anchor="start" opacity={sb}>a simulator projection</Label>
      </g>,
    );
  }

  // line 2: a sketch of the layer, partial; the settings reused
  const sketch = v(scene.sketch);
  if (sketch > 0.01) {
    const sh = v(scene.shared);
    const tune = smooth(v(scene.tune));
    const slims: ReactNode[] = [];
    for (let k = 0; k < 32; k++) {
      const r = Math.floor(k / 16);
      const c = k % 16;
      const tw = 0.8 + 0.2 * Math.sin(life * 1.3 + k);
      slims.push(<rect key={k} x={656 + c * 8.5} y={262 + r * 44} width={6} height={36} rx={1.5} fill={mix('#7a5a06', '#d4a52a', tw)} />);
    }
    const dots: ReactNode[] = [];
    for (let k = 0; k < 8; k++) {
      const u = (life * 0.4 + k / 8) % 1;
      const x = k % 2 === 0 ? 576 : 910;
      dots.push(<circle key={k} cx={x} cy={lerp(176, 400, u)} r={3.5} fill={CREAM} opacity={0.8 * Math.sin(Math.PI * u) * sh} />);
    }
    out.push(
      <g key="sketch" opacity={sketch}>
        <Strip x={490} y={150} w={460} h={20} cells={40} />
        <Gate uid={UID} cx={720} y1={178} y2={224} w1={460} w2={115} glow={0.2} />
        <Strip x={662.5} y={232} w={115} h={16} cells={10} u={1} />
        {slims}
        {dots}
        <Glow uid={UID} x={530} y={320} r={110} kind="cream" opacity={0.4 * sh} />
        <Glow uid={UID} x={910} y={320} r={110} kind="cream" opacity={0.4 * sh} />
        <Slab uid={UID} x={490} base={400} w={84} h={110} depth={8} tone="cream" opacity={0.55 + 0.45 * sh} />
        <Slab uid={UID} x={866} base={400} w={84} h={110} depth={8} tone="cream" opacity={0.55 + 0.45 * sh} />
        <Label x={720} y={480} size={26} weight={600} color={GOLD_LIT}>routed: ¼ width</Label>
        <Label x={530} y={436} size={24} weight={600} color={CREAM} opacity={sh}>shared experts</Label>
        <Label x={910} y={436} size={24} weight={600} color={CREAM} opacity={sh}>full width</Label>
        <g opacity={v(scene.router)}>
          <path d="M532,196 l14,14 l-14,14 l-14,-14 Z" fill={CREAM} />
          <Label x={532} y={258} size={24} weight={600} color={CREAM}>router</Label>
        </g>
        <g opacity={v(scene.lock)}>
          <rect x={1000} y={128} width={26} height={22} rx={4} fill={GOLD_LIT} />
          <path d="M1005,128 v-5 a8,8 0 0 1 16,0 v5" fill="none" stroke={GOLD_LIT} strokeWidth={3.5} />
          <Label x={1036} y={148} size={22} weight={600} color={GOLD_LIT} anchor="start">same settings</Label>
          <rect x={1060} y={440 - 150} width={56} height={150} rx={6} fill={GOLD} />
          <rect x={1060} y={440 - 150 - 50 * tune} width={56} height={50 * tune} rx={6} fill="none" stroke={CREAM} strokeWidth={2} strokeDasharray="5 5" />
          <Label x={1088} y={440 - 150 - 50 * tune - 12} size={40} weight={800} color={CREAM} opacity={tune}>?</Label>
          <Label x={1088} y={470} size={22} weight={600} color={SOFT}>accuracy</Label>
        </g>
      </g>,
    );
  }

  // line 3: the five stops
  const strip = v(scene.strip);
  if (strip > 0.01) {
    const xs = [170, 405, 640, 875, 1110];
    const p = v(scene.path);
    const st = scene.stops.map((c) => v(c));
    const Y = 300;
    const icons: ReactNode[] = [];
    // 1: two regimes: a heavy pipe and wires
    icons.push(
      <g key="i0" opacity={st[0]}>
        <rect x={xs[0] - 18} y={Y + 10} width={36} height={60} fill={SLATE} />
        <Slab uid={UID} x={xs[0] - 34} base={Y + 14} w={68} h={86} depth={8} tone="teal" />
        {[0, 1, 2].map((k) => (
          <path key={k} d={`M${xs[0] - 70 + k * 8},${Y - 60} Q${xs[0]},${Y - 140 - k * 14} ${xs[0] + 70 - k * 8},${Y - 60}`} fill="none" stroke={WIRE} strokeWidth={2.5} opacity={0.85} />
        ))}
      </g>,
    );
    // 2: the width d
    icons.push(
      <g key="i1" opacity={st[1]}>
        <Label x={xs[1]} y={Y - 50} size={34} weight={800} color={GOLD_LIT}>d = 4096</Label>
        <path d={`M${xs[1] - 80},${Y - 22} v-10 h160 v10`} fill="none" stroke={GOLD_LIT} strokeWidth={2.5} />
        <Strip x={xs[1] - 80} y={Y - 10} w={160} h={22} cells={20} lit={0.5 + 0.5 * Math.sin(life * 1.2)} litW={0.2} />
      </g>,
    );
    // 3: the funnel with 512 slims
    const sl: ReactNode[] = [];
    for (let k = 0; k < 48; k++) sl.push(<rect key={k} x={xs[2] - 72 + (k % 24) * 6} y={Y - 2 + Math.floor(k / 24) * 30} width={4} height={24} rx={1} fill={mix('#8a6a10', '#e0b030', 0.6 + 0.4 * Math.sin(life * 1.5 + k))} />);
    icons.push(
      <g key="i2" opacity={st[2]}>
        <Gate uid={UID} cx={xs[2]} y1={Y - 80} y2={Y - 20} w1={170} w2={44} glow={0.2} />
        {sl}
        <Label x={xs[2]} y={Y - 92} size={30} weight={800} color={GOLD_LIT}>512</Label>
      </g>,
    );
    // 4: the argument: units tally and a choice field
    const ta: ReactNode[] = [];
    for (let k = 0; k < 8; k++) ta.push(<rect key={`t${k}`} x={xs[3] - 60} y={Y + 50 - (k + 1) * 16} width={36} height={12} rx={2} fill={GOLD_LIT} />);
    for (let k = 0; k < 16; k++) {
      const on = (k * 7 + Math.floor(life * 2)) % 5 === 0;
      ta.push(<rect key={`f${k}`} x={xs[3] + (k % 8) * 10} y={Y - 50 + Math.floor(k / 8) * 46} width={7} height={38} rx={1.5} fill={on ? '#fff0c2' : '#8a6a10'} />);
    }
    icons.push(<g key="i3" opacity={st[3]}>{ta}</g>);
    // 5: the receipts: three scales
    icons.push(
      <g key="i4" opacity={st[4]}>
        {['95B', '73B', '1T'].map((c, k) => (
          <g key={c}>
            <rect x={xs[4] - 46} y={Y - 92 + k * 54} width={92} height={42} rx={21} fill="none" stroke={GOLD_LIT} strokeWidth={2} />
            <Label x={xs[4]} y={Y - 63 + k * 54} size={24} weight={700} color={GOLD_LIT}>{c}</Label>
          </g>
        ))}
      </g>,
    );
    const names = [
      ['two regimes', ''],
      ['the culprit', ''],
      ['the funnel', ''],
      ['the argument', 'a bound plus counting'],
      ['the receipts', 'three scales'],
    ];
    out.push(
      <g key="stops" opacity={strip}>
        <line x1={xs[0]} x2={lerp(xs[0], xs[4], p)} y1={Y + 100} y2={Y + 100} stroke={GOLD_LIT} strokeOpacity={0.6} strokeWidth={3} />
        {xs.map((x, k) => (
          <circle key={k} cx={x} cy={Y + 100} r={9} fill={st[k] > 0.5 ? GOLD_LIT : '#3a3f48'} />
        ))}
        {icons}
        {names.map(([n, sub], k) => (
          <g key={n} opacity={st[k]}>
            <Label x={xs[k]} y={Y + 146} size={28} weight={700}>{n}</Label>
            {sub && <Label x={xs[k]} y={Y + 176} size={22} weight={500} color={SOFT}>{sub}</Label>}
          </g>
        ))}
        <Label x={640} y={96} size={30} weight={700} color={CREAM}>looking back</Label>
      </g>,
    );
  }

  // line 4: the axes
  const axesOut = v(scene.axesOut);
  if (axesOut > 0.01 && (v(scene.tall) > 0.01 || v(scene.ax) > 0.01)) {
    const tall = v(scene.tall);
    const cr = v(scene.cross);
    const ax = smooth(v(scene.ax));
    const ay = smooth(v(scene.ay));
    const bl = v(scene.bills);
    const OX = 380;
    const OY = 440;
    out.push(
      <g key="axes" opacity={axesOut}>
        <g opacity={tall}>
          <Glow uid={UID} x={640} y={280} r={220} kind="cream" opacity={0.4} sy={1.2} />
          <rect x={570} y={120} width={140} height={320} rx={10} fill={CREAM} opacity={0.9} />
          <Label x={640} y={96} size={26} weight={600} color={CREAM}>accuracy at any price</Label>
          <path d={`M560,${150} L${560 + 160 * cr},${150 + 260 * cr}`} stroke={COST} strokeWidth={8} strokeLinecap="round" />
          <path d={`M720,${150} L${720 - 160 * cr},${150 + 260 * cr}`} stroke={COST} strokeWidth={8} strokeLinecap="round" opacity={cr > 0.01 ? 1 : 0} />
        </g>
        <Glow uid={UID} x={OX} y={OY} r={160 + 40 * Math.sin(bl * Math.PI * 2)} kind="gold" opacity={0.5 * Math.min(ax, ay)} />
        {ax > 0.01 && <line x1={OX} y1={OY} x2={lerp(OX, 1080, ax)} y2={OY} stroke={GOLD_LIT} strokeWidth={5} strokeLinecap="round" />}
        <path d={`M${lerp(OX, 1080, ax) - 4},${OY - 14} l18,14 l-18,14`} fill="none" stroke={GOLD_LIT} strokeWidth={5} strokeLinejoin="round" opacity={ax > 0.9 ? 1 : 0} />
        {ay > 0.01 && <line x1={OX} y1={OY} x2={OX} y2={lerp(OY, 110, ay)} stroke={GOLD_LIT} strokeWidth={5} strokeLinecap="round" />}
        <path d={`M${OX - 14},${lerp(OY, 110, ay) + 4} l14,-18 l14,18`} fill="none" stroke={GOLD_LIT} strokeWidth={5} strokeLinejoin="round" opacity={ay > 0.9 ? 1 : 0} />
        <Label x={1080} y={OY + 48} size={34} weight={700} color={GOLD_LIT} anchor="end" opacity={ax}>accuracy per FLOP</Label>
        <Label x={OX + 26} y={124} size={34} weight={700} color={GOLD_LIT} anchor="start" opacity={ay}>accuracy per parameter</Label>
        {ax > 0.99 && ay > 0.99 && (
          <rect x={OX} y={110} width={700} height={OY - 110} fill="none" stroke={GOLD_LIT} strokeOpacity={0.18 + 0.12 * Math.sin(bl * Math.PI * 3)} strokeWidth={2} strokeDasharray="6 8" />
        )}
      </g>,
    );
  }

  // line 5: the shelf, serving from below, the paper from above
  const layer = v(scene.layer);
  const spines = v(scene.spines);
  if (spines > 0.01 || layer > 0.01) {
    const nr = smooth(v(scene.narrow));
    const books: ReactNode[] = [];
    const cols = ['#3c5a73', '#6b4f3a', '#4b6b4f', '#6a5a2a', '#5a4a6b'];
    for (let k = 0; k < 5; k++) {
      const x = 90 + k * 34 + lerp(-60, 0, smooth(spines));
      books.push(<rect key={k} x={x} y={220 + (k % 2) * 14} width={28} height={220 - (k % 2) * 14} rx={3} fill={cols[k]} stroke="#000" strokeOpacity={0.3} />);
    }
    const slabs: ReactNode[] = [];
    for (let k = 0; k < 6; k++) {
      const cxk = 420 + k * 88;
      const w = lerp(70, 18, nr);
      for (let q = 0; q < (nr > 0.05 ? 4 : 1); q++) {
        const a = q === 0 ? 1 : clamp01((nr - 0.4) * 2);
        const x = cxk - 35 + q * 18 * nr + (q === 0 ? 0 : 0);
        slabs.push(<Slab key={`${k}-${q}`} uid={UID} x={q === 0 ? cxk - 35 : x} base={340} w={w} h={110} depth={8} tone={nr > 0.5 ? 'gold' : 'teal'} opacity={a * layer} glow={false} />);
      }
    }
    out.push(
      <g key="meet">
        <g opacity={spines}>
          {books}
          <Label x={175} y={478} size={24} weight={600} color={SOFT}>earlier on this shelf</Label>
        </g>
        <Glow uid={UID} x={640} y={290} r={330} kind={nr > 0.5 ? 'gold' : 'teal'} opacity={0.3 * layer} sy={0.45} />
        {slabs}
        <Label x={640} y={376} size={24} weight={600} color={nr > 0.5 ? GOLD_LIT : '#7fd6cf'} opacity={layer}>the expert layer</Label>
        <Arrow x={640} y1={520} y2={394} u={v(scene.up)} color={SLATE_LIT} life={life} op={layer} />
        <Label x={672} y={478} size={26} weight={600} color={SLATE_LIT} anchor="start" opacity={v(scene.upLbl)}>serving: the memory wall and the network</Label>
        <Arrow x={640} y1={60} y2={212} u={v(scene.down)} color={GOLD_LIT} life={life} op={layer} />
        <Label x={672} y={128} size={26} weight={600} color={GOLD_LIT} anchor="start" opacity={v(scene.downLbl)}>this paper: change the architecture</Label>
      </g>,
    );
  }

  // line 6: the ledger again
  const page2 = v(scene.page2);
  if (page2 > 0.01) {
    const l1 = smooth(v(scene.l1));
    const l2 = smooth(v(scene.l2));
    const l3 = smooth(v(scene.l3));
    const fr = v(scene.frame);
    const per = 2 * (800 + 380);
    out.push(
      <g key="ledger" opacity={page2}>
        <Glow uid={UID} x={640} y={290} r={500 + 40 * Math.sin(life * 1.1)} kind="gold" opacity={0.18 + 0.1 * Math.sin(life * 1.1) + 0.2 * fr} sy={0.45} />
        <rect x={240} y={100} width={800} height={380} rx={24} fill={`url(#${UID}-page)`} />
        <rect x={240} y={100} width={800} height={380} rx={24} fill="none" stroke={GOLD_LIT} strokeWidth={4} strokeDasharray={per} strokeDashoffset={per * (1 - clamp01(fr))} />
        <Tick x={320} y={182} s={40} u={l1} color={GOLD_LIT} width={6} />
        <Label x={370} y={198} size={44} weight={800} anchor="start" opacity={l1}>measured wins</Label>
        <Tick x={320} y={292} s={40} u={l2} color={COST} width={6} />
        <Label x={370} y={308} size={44} weight={800} anchor="start" opacity={l2}>named costs</Label>
        <Tick x={320} y={402} s={40} u={l3} color={CREAM} width={6} />
        <Label x={370} y={406} size={32} weight={700} anchor="start" color={GOLD_LIT} opacity={l3}>accuracy per FLOP</Label>
        <Label x={370} y={442} size={32} weight={700} anchor="start" color={GOLD_LIT} opacity={l3}>and per parameter</Label>
      </g>,
    );
  }

  return (
    <>
      <CastDefs uid={UID} />
      {out}
    </>
  );
}
export const vizScene = () => scene;
