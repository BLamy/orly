// Hybrid Attention, chapter 1: the blue shelf that grows and the amber grid that doesn't, probed, priced, then stacked together.
import type { ReactNode } from 'react';
import { curveMonotoneX, line } from 'd3';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  BLUE_LIT,
  CastDefs,
  DIM,
  GOLD,
  GOLD_LIT,
  INK,
  KVTile,
  Label,
  RIGHT,
  SOFT,
  Slab,
  StateCells,
  TROUBLE,
  Vignette,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-hybrid-attention-1';

// ── the toy: one 48-step stream, a six-number diagonal recurrence ──────────
const N = 6;
const T = 48;
const rand = mulberry32(20260717);
const X: number[] = Array.from(
  { length: T },
  (_, t) => Math.sin(t * 0.31) * 0.7 + Math.sin(t * 0.13 + 0.7) * 0.5 + (t > 30 && t < 36 ? 0.8 : 0),
);
const A: number[] = Array.from({ length: N }, (_, i) => Math.exp(-(0.05 + 0.16 * i)));
const B: number[] = Array.from({ length: N }, () => rand() * 0.8 + 0.2);
const H: number[][] = (() => {
  const out: number[][] = [];
  let h = new Array(N).fill(0) as number[];
  for (let t = 0; t < T; t++) {
    h = h.map((hi, i) => A[i] * hi + B[i] * X[t]);
    out.push([...h]);
  }
  return out;
})();
const HMAX = Array.from({ length: N }, (_, i) => Math.max(...H.map((r) => Math.abs(r[i]))));

function solveSym(G: number[][], b: number[]): number[] {
  const n = b.length;
  const M = G.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    const tmp = M[c];
    M[c] = M[p];
    M[p] = tmp;
    const piv = M[c][c];
    for (let k = c; k <= n; k++) M[c][k] /= piv;
    for (let r = 0; r < n; r++)
      if (r !== c && M[r][c] !== 0) {
        const f = M[r][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
  }
  return M.map((r) => r[n]);
}
/** best least-squares readout of the state for the input `lag` steps back */
function fitLag(lag: number): { err: number; coef: number[] } {
  const G = Array.from({ length: N }, () => new Array(N).fill(0) as number[]);
  const b = new Array(N).fill(0) as number[];
  for (let t = lag; t < T; t++)
    for (let i = 0; i < N; i++) {
      b[i] += H[t][i] * X[t - lag];
      for (let j = 0; j < N; j++) G[i][j] += H[t][i] * H[t][j];
    }
  for (let i = 0; i < N; i++) G[i][i] += 1e-8;
  const coef = solveSym(G, b);
  let se = 0;
  let sy = 0;
  for (let t = lag; t < T; t++) {
    const p = coef.reduce((a, c, i) => a + c * H[t][i], 0);
    se += (p - X[t - lag]) ** 2;
    sy += X[t - lag] ** 2;
  }
  return { err: Math.sqrt(se / sy), coef };
}
const ERR = Array.from({ length: 21 }, (_, l) => fitLag(l).err); // 0.019 … 0.208 at 8 … 0.371 at 20
const PROBE_LAG = 8;
const PROBE_TRUE = X[T - 1 - PROBE_LAG];
const PROBE_GUESS = fitLag(PROBE_LAG).coef.reduce((a, c, i) => a + c * H[T - 1][i], 0);

const XMIN = Math.min(...X);
const XMAX = Math.max(...X);
const markOf = (v: number) => 0.12 + 0.88 * ((v - XMIN) / (XMAX - XMIN));

// ── layout ─────────────────────────────────────────────────────────────────
const SX = (i: number) => 100 + i * (1080 / (T - 1));
const SY = (v: number) => 104 - v * 28;
const TILE_W = 24;
const TILE_H = 40;
const PER_ROW = 16;
const SHELF_X = 110;
const tilePos = (i: number) => ({ x: SHELF_X + (i % PER_ROW) * 30, y: 392 - Math.floor(i / PER_ROW) * 48 });
const BLUE_CX = 348;
const AMB_CX = 950;
const CELL = 66;
const GAP = 10;
const GRID_X = AMB_CX - (3 * CELL + 2 * GAP) / 2;
const GRID_Y = 432 - (2 * CELL + GAP);
const PAIR_HUES = ['#2dd4bf', '#a78bfa', '#f472b6', '#a3e635'];

// chart
const CX0 = 200;
const CX1 = 1100;
const CY0 = 470;
const ex = (l: number) => CX0 + (l / 20) * (CX1 - CX0);
const ey = (e: number) => CY0 - (e / 0.4) * 300;
const curve = line<[number, number]>()
  .x((d) => d[0])
  .y((d) => d[1])
  .curve(curveMonotoneX);
const errAt = (l: number) => {
  const i = Math.min(19, Math.floor(l));
  return lerp(ERR[i], ERR[i + 1], l - i);
};

// camps and the final stack
const BASE = { blue: { x: 96, w: 504 }, amber: { x: 698, w: 504 }, y: 462, h: 22 };
const CAMP_W = 300;
const FINAL_W = 400;
const FINAL_X = 560 - FINAL_W / 2;
const FINAL_BOTTOM = 484;
const FINAL_PITCH = 26;
const FINAL_BLUE = [3, 11];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const fade = (c: ReturnType<typeof ch>, at: number, to = 1, dur = 0.5) => tl.tween(c, to, { at, dur, ease: ease.enter });

  // line 0: two memories watching one stream
  const slabsIn = ch('slabsIn');
  fade(slabsIn, 0.05, 1, 0.6);
  const eyes = ch('eyes');
  fade(eyes, 0.3, 1, 0.5);
  const blueEyeOut = ch('blueEyeOut');
  fade(blueEyeOut, voice.on(1, 'attention'), 1, 0.4);
  const amberEyeOut = ch('amberEyeOut');
  fade(amberEyeOut, voice.on(2, 'recurrent'), 1, 0.4);
  const rail = ch('rail');
  tl.tween(rail, 1, { at: 0.1, dur: 1.2, ease: ease.draw });
  const tokA = ch('tokA');
  tl.tween(tokA, 20, { at: 0.4, dur: voice.on(0, 'forty') - 0.5, ease: ease.linear });
  tl.tween(tokA, 48, { at: voice.on(0, 'forty') - 0.05, dur: 1.7, ease: ease.linear });
  const cnt = ch('cnt');
  fade(cnt, voice.on(0, 'forty') - 0.1);
  const pairLbl = ch('pairLbl');
  fade(pairLbl, voice.on(0, 'both'));
  tl.tween(pairLbl, 0, { at: voice.at(1) + 0.4, dur: 0.4 });

  // line 1: the cache writes every token down
  const cacheName = ch('cacheName');
  fade(cacheName, voice.on(1, 'attention'));
  const bigTile = ch('bigTile');
  tl.tween(bigTile, 1, { at: voice.on(1, 'writes'), dur: 0.7, ease: ease.move });
  const bigShrink = ch('bigShrink');
  tl.tween(bigShrink, 1, { at: voice.on(1, 'one') - 0.25, dur: 0.5, ease: ease.move });
  const slots = ch('slots');
  tl.tween(slots, 1, { at: voice.on(1, 'one') + 0.2, dur: 0.05 });
  tl.tween(slots, 48, { at: voice.on(1, 'new'), dur: 1.25, ease: ease.linear });
  tl.tween(slots, 64, { at: voice.on(1, 'never'), dur: 1.0, ease: ease.linear });
  tl.tween(slots, 70, { at: voice.on(1, 'never') + 1.0, dur: 12, ease: ease.linear });
  const sub1 = ch('sub1');
  fade(sub1, voice.on(1, 'one'));
  tl.tween(sub1, 0, { at: voice.after(1, 'step') + 0.1, dur: 0.3 });
  const sub2 = ch('sub2');
  fade(sub2, voice.after(1, 'step') + 0.1);
  tl.tween(sub2, 0, { at: voice.on(1, 'never') - 0.05, dur: 0.3 });
  const sub3 = ch('sub3');
  fade(sub3, voice.on(1, 'never'));
  tl.tween(sub3, 0, { at: voice.on(3, 'probe'), dur: 0.4 });
  const readA = ch('readA');
  fade(readA, voice.on(1, 'exact') - 0.1, 1, 0.3);
  tl.tween(readA, 0, { at: voice.on(1, 'distance'), dur: 0.3 });
  const readB = ch('readB');
  fade(readB, voice.on(1, 'distance') - 0.05, 1, 0.3);
  tl.tween(readB, 0, { at: voice.end(1) + 0.3, dur: 0.4 });

  // line 2: the recurrent state
  const gridIn = ch('gridIn');
  tl.tween(gridIn, 1, { at: voice.on(2, 'recurrent'), dur: 0.7, ease: ease.pop });
  const recName = ch('recName');
  fade(recName, voice.on(2, 'recurrent'));
  const recSub1 = ch('recSub1');
  fade(recSub1, voice.on(2, 'state#2'));
  tl.tween(recSub1, 0, { at: voice.on(2, 'it') - 0.1, dur: 0.3 });
  const recSub2 = ch('recSub2');
  fade(recSub2, voice.on(2, 'it'));
  tl.tween(recSub2, 0, { at: voice.on(4, 'cache') - 0.4, dur: 0.3 });
  const tokB = ch('tokB');
  tl.tween(tokB, 48, { at: voice.on(2, 'updates'), dur: 2.2, ease: ease.linear });
  const sizeFrame = ch('sizeFrame');
  fade(sizeFrame, voice.on(2, 'never'), 1, 0.4);
  const pairsP = ch('pairsP');
  tl.tween(pairsP, 3, { at: voice.on(2, 'holds') - 0.1, dur: 1.1, ease: ease.linear });
  const pair4 = ch('pair4');
  tl.tween(pair4, 1, { at: voice.on(2, 'exact') - 0.05, dur: 0.55, ease: ease.move });
  const pairsOut = ch('pairsOut');
  tl.tween(pairsOut, 1, { at: voice.after(3, 'both') + 0.3, dur: 0.5 });
  tl.tween(sizeFrame, 0, { at: voice.after(3, 'both') + 0.3, dur: 0.5 });

  // line 3: probe both
  const scrub = ch('scrub');
  tl.tween(scrub, 1, { at: voice.on(3, 'probe'), dur: 1.3, ease: ease.move });
  const ask = ch('ask');
  tl.tween(ask, 1, { at: voice.on(3, 'what') - 0.1, dur: 0.9, ease: ease.draw });
  const readP = ch('readP');
  tl.tween(readP, 1, { at: voice.on(3, 'error') - 0.1, dur: 0.8, ease: ease.move });

  // line 4: the chart
  const probeEnd = ch('probeEnd');
  tl.tween(probeEnd, 1, { at: voice.at(4) - 0.25, dur: 0.5, ease: ease.move });
  const memVis = ch('memVis', 1);
  tl.tween(memVis, 0, { at: voice.at(4) - 0.2, dur: 0.6, ease: ease.move });
  const chartIn = ch('chartIn');
  tl.tween(chartIn, 1, { at: voice.at(4), dur: 0.8, ease: ease.move });
  const blueLine = ch('blueLine');
  tl.tween(blueLine, 1, { at: voice.on(4, 'flat') - 0.05, dur: 1.0, ease: ease.draw });
  const dotIn = ch('dotIn');
  fade(dotIn, voice.on(4, 'two') - 0.1, 1, 0.4);
  const lag = ch('lag');
  tl.tween(lag, 8, { at: voice.on(4, 'error#2'), dur: voice.on(4, 'eight') - voice.on(4, 'error#2'), ease: ease.move });
  tl.tween(lag, 20, { at: voice.on(4, 'eight') + 0.6, dur: voice.on(4, 'twenty') - voice.on(4, 'eight') - 0.6, ease: ease.move });
  const pin0 = ch('pin0');
  fade(pin0, voice.on(4, 'two') - 0.05);
  const pin8 = ch('pin8');
  fade(pin8, voice.on(4, 'eight') - 0.05);
  const pin20 = ch('pin20');
  fade(pin20, voice.on(4, 'twenty') - 0.05);
  const toyTag = ch('toyTag');
  fade(toyTag, voice.on(4, 'state'));
  const chartOut = ch('chartOut');
  tl.tween(chartOut, 1, { at: voice.on(5, 'price') - 0.1, dur: 0.6, ease: ease.move });

  // line 5: price tags
  tl.tween(memVis, 1, { at: voice.at(5) + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(slots, 80, { at: voice.on(5, 'grow'), dur: voice.end(5) - voice.on(5, 'grow'), ease: ease.linear });
  const tagBlue = ch('tagBlue');
  tl.tween(tagBlue, 1, { at: voice.on(5, 'exact') - 0.1, dur: 0.7, ease: ease.pop });
  const tagAmber = ch('tagAmber');
  tl.tween(tagAmber, 1, { at: voice.on(5, 'lossy') - 0.1, dur: 0.7, ease: ease.pop });
  const forever = ch('forever');
  tl.tween(forever, 1, { at: voice.on(5, 'forever') - 0.1, dur: 0.7, ease: ease.move });
  const toySub = ch('toySub');
  fade(toySub, voice.on(5, 'fixed'));

  // line 6: two camps
  const tagsOut = ch('tagsOut');
  tl.tween(tagsOut, 1, { at: voice.at(6), dur: 0.6, ease: ease.move });
  const shelfOut = ch('shelfOut');
  tl.tween(shelfOut, 1, { at: voice.at(6) + 0.2, dur: 1.2, ease: ease.move });
  const camp = ch('camp');
  tl.tween(camp, 1, { at: voice.on(6, 'treated'), dur: 1.4, ease: ease.move });
  const choiceLbl = ch('choiceLbl');
  fade(choiceLbl, voice.on(6, 'choice') - 0.1);
  tl.tween(choiceLbl, 0, { at: voice.on(6, 'stopped'), dur: 0.4 });
  const transLbl = ch('transLbl');
  fade(transLbl, voice.on(6, 'transformers') - 0.05);
  const recLbl = ch('recLbl');
  fade(recLbl, voice.on(6, 'recurrent') - 0.05);
  const choose = ch('choose');
  tl.tween(choose, 1, { at: voice.on(6, 'stopped') - 0.1, dur: 1.2, ease: ease.move });
  const namesLbl = ch('namesLbl');
  fade(namesLbl, voice.after(6, 'choosing') - 0.1);

  // line 7: interleave
  const mix7 = ch('mix7');
  tl.tween(mix7, 1, { at: voice.on(7, 'interleave'), dur: 1.4, ease: ease.move });
  tl.tween(transLbl, 0, { at: voice.on(7, 'interleave'), dur: 0.4 });
  tl.tween(recLbl, 0, { at: voice.on(7, 'interleave'), dur: 0.4 });
  tl.tween(namesLbl, 0, { at: voice.on(7, 'few') + 0.4, dur: 0.4 });
  const fewGlow = ch('fewGlow');
  tl.tween(fewGlow, 1, { at: voice.on(7, 'few') - 0.05, dur: 0.6, ease: ease.enter });
  const fewLbl = ch('fewLbl');
  fade(fewLbl, voice.on(7, 'few') + 0.1);
  const manyLbl = ch('manyLbl');
  fade(manyLbl, voice.on(7, 'many') - 0.05);
  const ask7 = ch('ask7');
  fade(ask7, voice.on(7, 'how') - 0.1, 1, 0.6);
  tl.tween(cam, { x: 640, y: 350, k: 0.95 }, { at: voice.on(7, 'few'), dur: 9, ease: ease.move });

  return {
    tl, cam, life, cnt, probeEnd, slabsIn, eyes, blueEyeOut, amberEyeOut, rail, tokA, pairLbl, cacheName, bigTile, bigShrink, slots,
    sub1, sub2, sub3, readA, readB, gridIn, recName, recSub1, recSub2, tokB, sizeFrame, pairsP, pair4, pairsOut, scrub,
    ask, readP, memVis, chartIn, blueLine, dotIn, lag, pin0, pin8, pin20, toyTag, chartOut, tagBlue, tagAmber, forever,
    toySub, tagsOut, shelfOut, camp, choiceLbl, transLbl, recLbl, choose, namesLbl, mix7, fewGlow, fewLbl, manyLbl, ask7,
  };
}
const scene = buildScene();

function Eye({ cx, cy, look, color, op }: { cx: number; cy: number; look: number; color: string; op: number }) {
  if (op <= 0.01) return null;
  const w = 34;
  const h = 18 * op;
  return (
    <g opacity={op}>
      <path d={`M${cx - w},${cy} Q${cx},${cy - h * 2} ${cx + w},${cy} Q${cx},${cy + h * 2} ${cx - w},${cy} Z`} fill="#0f1629" stroke={color} strokeWidth={3} />
      <circle cx={cx + look * 14} cy={cy} r={Math.min(12, h * 0.75)} fill={color} />
      <circle cx={cx + look * 14 + 3} cy={cy - 3} r={3} fill="#ffffff" opacity={0.8} />
    </g>
  );
}

interface SlabBox {
  x: number;
  bottom: number;
  w: number;
  h: number;
  blue: number;
  op: number;
  glow: number;
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const memVis = v(scene.memVis);
  const slabsIn = v(scene.slabsIn);
  const camp = v(scene.camp);
  const choose = v(scene.choose);
  const mix7 = v(scene.mix7);
  const shelfOut = v(scene.shelfOut);
  const chartIn = v(scene.chartIn) * (1 - v(scene.chartOut));
  const out: ReactNode[] = [];

  // ── the stream ──
  const tokA = v(scene.tokA);
  const tokB = v(scene.tokB);
  const scrub = v(scene.scrub);
  const slots = v(scene.slots);
  const streamOp = memVis * (1 - shelfOut) * (v(scene.chartOut) > 0 ? 0 : 1);
  const shown = Math.ceil(tokA - 0.001);
  const writeHead = slots >= 1 && slots < 48 ? Math.floor(slots) : -1;
  const updHead = tokB > 0 && tokB < 48 ? Math.floor(tokB) : -1;
  if (streamOp > 0.01) {
    const railU = v(scene.rail);
    const st: ReactNode[] = [];
    if (railU > 0) st.push(<line key="rail" x1={SX(0) - 20} y1={104} x2={SX(0) - 20 + (SX(47) - SX(0) + 40) * railU} y2={104} stroke={DIM} strokeOpacity={0.35} strokeWidth={1.5} />);
    const pts: string[] = [];
    for (let i = 0; i < shown; i++) pts.push(`${SX(i)},${SY(X[i])}`);
    if (pts.length > 1) st.push(<polyline key="sig" points={pts.join(' ')} fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={2} />);
    for (let i = 0; i < shown; i++) {
      const arrive = clamp01(tokA - i);
      const hot = i === writeHead || i === updHead;
      const probed = scrub > 0.5 && i === T - 1 - PROBE_LAG;
      const r = hot ? 7 : probed ? 7.5 : 4.5;
      st.push(
        <circle key={`b${i}`} cx={SX(i) - (1 - arrive) * 30} cy={SY(X[i])} r={r} fill={probed ? GOLD : hot ? (i === updHead ? AMBER_LIT : BLUE_LIT) : INK} opacity={arrive} />,
      );
    }
    // read pointers to the stream
    out.push(<g key="stream" opacity={streamOp}>{st}</g>);
    if (shown > 0 && v(scene.chartOut) === 0) {
      out.push(
        <Label key="cnt" x={1180} y={52} size={28} anchor="end" fill={INK} op={streamOp * v(scene.cnt)}>
          48 tokens
        </Label>,
      );
      out.push(
        <Label key="ex" x={100} y={52} size={22} anchor="start" fill={DIM} weight={500} op={streamOp * clamp01(tokA)}>
          an example stream
        </Label>,
      );
    }
  }

  // ── slabs (memories, camps, the final stack) ──
  const boxes: SlabBox[] = [];
  const base = (kind: 'blue' | 'amber'): SlabBox => ({
    x: BASE[kind].x,
    bottom: BASE.y,
    w: BASE[kind].w,
    h: BASE.h,
    blue: kind === 'blue' ? 1 : 0,
    op: slabsIn * memVis,
    glow: 0,
  });
  const lerpBox = (a: SlabBox, b: SlabBox, u: number): SlabBox => ({
    x: lerp(a.x, b.x, u),
    bottom: lerp(a.bottom, b.bottom, u),
    w: lerp(a.w, b.w, u),
    h: lerp(a.h, b.h, u),
    blue: lerp(a.blue, b.blue, u),
    op: lerp(a.op, b.op, u),
    glow: lerp(a.glow, b.glow, u),
  });
  const campBox = (kind: 'blue' | 'amber', k: number): SlabBox => ({
    x: (kind === 'blue' ? BLUE_CX : AMB_CX) - CAMP_W / 2,
    bottom: BASE.y - k * 34,
    w: CAMP_W,
    h: 20,
    blue: kind === 'blue' ? 1 : 0,
    op: 1,
    glow: 0,
  });
  const col10Box = (j: number, blue: number): SlabBox => ({ x: AMB_CX - CAMP_W / 2, bottom: BASE.y - j * 31, w: CAMP_W, h: 20, blue, op: 1, glow: blue * 0.6 });
  const finalBox = (f: number, blue: number): SlabBox => ({
    x: FINAL_X,
    bottom: FINAL_BOTTOM - f * FINAL_PITCH,
    w: FINAL_W,
    h: 17,
    blue,
    op: 1,
    glow: blue * v(scene.fewGlow),
  });
  const COL10_AMBER = [0, 1, 2, 4, 5, 6, 7, 9];
  const FINAL_AMBER = [0, 1, 2, 4, 5, 6, 7, 12];
  for (const kind of ['blue', 'amber'] as const) {
    for (let k = 0; k < 8; k++) {
      let b = base(kind);
      if (k > 0) b = { ...b, op: b.op * clamp01(camp * 4) };
      if (camp > 0) b = lerpBox(b, campBox(kind, k), smooth(camp));
      if (kind === 'amber') {
        if (choose > 0) b = lerpBox(b, col10Box(COL10_AMBER[k], 0), choose);
        if (mix7 > 0) b = lerpBox(b, finalBox(FINAL_AMBER[k], 0), mix7);
      } else if (k >= 6) {
        const j = k === 6 ? 3 : 8;
        if (choose > 0) {
          const nb = lerpBox(b, col10Box(j, 1), choose);
          nb.bottom -= 90 * bump(choose);
          b = nb;
        }
        if (mix7 > 0) b = lerpBox(b, finalBox(FINAL_BLUE[k - 6], 1), mix7);
      } else if (mix7 > 0) {
        b = { ...b, op: b.op * (1 - smooth(mix7 * 1.6)), w: b.w * (1 - 0.6 * smooth(mix7 * 1.6)), x: b.x + b.w * 0.3 * smooth(mix7 * 1.6) };
      }
      boxes.push(b);
    }
  }
  const NEW_F = [8, 9, 10, 13, 14, 15];
  if (mix7 > 0)
    NEW_F.forEach((f, i) => {
      const u = smooth(mix7 * 1.4 - i * 0.06);
      const fb = finalBox(f, 0);
      boxes.push({ ...fb, x: fb.x + (fb.w * (1 - u)) / 2, w: fb.w * u, op: u });
    });
  // draw highest first so lower top faces overlap
  const drawn = boxes
    .filter((b) => b.op > 0.01)
    .sort((a, b) => a.bottom - b.bottom)
    .map((b, i) => (
      <Slab key={`s${i}`} id={ID} x={b.x} y={b.bottom - b.h} w={b.w} h={b.h} d={b.h * 0.95} color={mix(AMBER, BLUE, b.blue)} lit={mix(AMBER_LIT, BLUE_LIT, b.blue)} glow={b.glow} />
    ));

  // ── the shelf ──
  const shelf: ReactNode[] = [];
  const shelfOp = memVis * (1 - shelfOut);
  if (shelfOp > 0.01) {
    const n = Math.min(80, Math.ceil(slots - 0.001));
    for (let i = 0; i < n; i++) {
      const p = tilePos(i);
      let u = i === 0 ? 1 : clamp01((slots - i) / 6);
      if (i >= 48) u = clamp01((slots - i) * 1.5);
      const fromX = i < 48 ? SX(i) : p.x;
      const fromY = i < 48 ? SY(X[i]) : p.y - 30;
      const e = smooth(u);
      const x = lerp(fromX, p.x, e);
      const y = lerp(fromY, p.y, e);
      const sink = shelfOut > 0 ? smooth(shelfOut) : 0;
      const readHi = (i === 2 ? v(scene.readA) : 0) + (i === 39 ? v(scene.readB) : 0) + (i === 47 ? v(scene.readP) * (1 - v(scene.probeEnd)) : 0);
      shelf.push(
        <KVTile
          key={`t${i}`}
          x={x}
          y={lerp(y, 440, sink)}
          w={TILE_W}
          h={TILE_H * (1 - sink)}
          keyFill={BLUE_LIT}
          valFill={BLUE}
          mark={i < 48 ? markOf(X[i]) : markOf(X[i % 48])}
          op={(i === 0 ? smooth(v(scene.bigShrink) * 3) : Math.min(1, u * 3)) * (1 - sink)}
          glow={Math.min(1, readHi)}
        />,
      );
    }
    // the first token, magnified, naming the two halves
    const bt = v(scene.bigTile);
    const bs = v(scene.bigShrink);
    if (bt > 0 && bs < 1) {
      const p0 = tilePos(0);
      const fx = lerp(SX(0), BLUE_CX - 80, smooth(bt));
      const fy = lerp(SY(X[0]), 200, smooth(bt));
      const fw = lerp(TILE_W, 160, smooth(bt));
      const fh = lerp(TILE_H, 104, smooth(bt));
      const x = lerp(fx, p0.x, smooth(bs));
      const y = lerp(fy, p0.y, smooth(bs));
      const w = lerp(fw, TILE_W, smooth(bs));
      const h = lerp(fh, TILE_H, smooth(bs));
      const lab = clamp01(bt * 2 - 1) * (1 - clamp01(bs * 3));
      shelf.push(<KVTile key="big" x={x} y={y} w={w} h={h} keyFill={BLUE_LIT} valFill={BLUE} mark={markOf(X[0])} op={1} />);
      shelf.push(
        <Label key="bk" x={x + w * 0.25} y={y - 14} size={28} fill={BLUE_LIT} op={lab}>
          key
        </Label>,
      );
      shelf.push(
        <Label key="bv" x={x + w * 0.75} y={y - 14} size={28} fill={INK} op={lab}>
          value
        </Label>,
      );
      shelf.push(
        <Label key="bo" x={x + w + 20} y={y + h / 2 + 9} size={24} anchor="start" fill={SOFT} weight={500} op={lab}>
          of one token
        </Label>,
      );
    }
    // read-back pointers: exact at any distance
    for (const [idx, u] of [
      [2, v(scene.readA)],
      [39, v(scene.readB)],
    ] as const) {
      if (u <= 0.01) continue;
      const p = tilePos(idx);
      shelf.push(<line key={`rl${idx}`} x1={p.x + TILE_W / 2} y1={p.y} x2={SX(idx)} y2={SY(X[idx]) + 8} stroke={GOLD} strokeWidth={2.5} opacity={u} strokeDasharray="6 5" />);
      shelf.push(<circle key={`rc${idx}`} cx={SX(idx)} cy={SY(X[idx])} r={11} fill="none" stroke={GOLD} strokeWidth={3} opacity={u} />);
      shelf.push(
        <Label key={`rx${idx}`} x={SX(idx) + 16} y={SY(X[idx]) + 44} size={26} anchor="start" fill={RIGHT} op={u}>
          {idx === 2 ? 'exact, step 3' : 'exact, step 40'}
        </Label>,
      );
    }
    // growth chevrons
    const s3 = v(scene.sub3) * (1 - v(scene.readP));
    if (s3 > 0.01 && n > 48) {
      const top = tilePos(n - 1).y;
      const tx = tilePos(n - 1).x + 40;
      const ph = (life * 160) % 1;
      for (let c = 0; c < 3; c++) {
        const yy = top - 6 - ((c + ph) / 3) * 40;
        shelf.push(<path key={`ch${c}`} d={`M${tx - 10},${yy + 8} L${tx},${yy} L${tx + 10},${yy + 8}`} fill="none" stroke={BLUE_LIT} strokeWidth={3} opacity={s3 * bump((c + ph) / 3)} />);
      }
    }
  }

  // ── the amber state ──
  const grid: ReactNode[] = [];
  const gridIn = v(scene.gridIn);
  const gridOp = memVis * (1 - shelfOut) * clamp01(gridIn * 1.4);
  if (gridOp > 0.01) {
    const t = tokB > 0 && tokB < 48 ? Math.floor(tokB) : T - 1;
    const vals = H[t].map((h, i) => Math.abs(h) / HMAX[i]).map((x, i) => clamp01(x * (0.92 + 0.08 * Math.sin(life * 220 + i * 1.7))));
    const sc = 0.6 + 0.4 * gridIn;
    const gw = 3 * CELL + 2 * GAP;
    const gh = 2 * CELL + GAP;
    // pairs written into the grid tint the columns
    const pp = v(scene.pairsP) * (1 - v(scene.pairsOut));
    const p4 = v(scene.pair4) * (1 - v(scene.pairsOut));
    grid.push(
      <g key="cells" transform={`translate(${AMB_CX},${GRID_Y + gh}) scale(${sc}) translate(${-AMB_CX},${-(GRID_Y + gh)})`}>
        <StateCells x={GRID_X} y={GRID_Y} cols={3} rows={2} cell={CELL} gap={GAP} values={vals} />
        {[0, 1, 2].map((c) => {
          const u = clamp01(pp - c) * (pp > 0 ? 1 : 0);
          if (u <= 0.01) return null;
          const hue = PAIR_HUES[c];
          return (
            <g key={`tint${c}`} opacity={0.7 * u}>
              {[0, 1].map((r) => (
                <rect key={r} x={GRID_X + c * (CELL + GAP)} y={GRID_Y + r * (CELL + GAP)} width={CELL} height={CELL} rx={CELL * 0.16} fill={c === 0 && p4 > 0.5 ? `url(#${ID}-blur)` : hue} />
              ))}
            </g>
          );
        })}
      </g>,
    );
    // never grows: a fixed size frame
    const sf = v(scene.sizeFrame);
    if (sf > 0.01) {
      grid.push(<rect key="sf" x={GRID_X - 14} y={GRID_Y - 14} width={gw + 28} height={gh + 28} rx={14} fill="none" stroke={AMBER_LIT} strokeWidth={2} strokeDasharray="8 6" opacity={sf * (1 - clamp01(pp))} />);
      grid.push(
        <Label key="ng" x={AMB_CX} y={GRID_Y - 34} size={28} fill={AMBER_LIT} op={sf * (1 - clamp01(p4 * 2))}>
          never grows
        </Label>,
      );
    }
    // pairs: three fly in and read back clean, the fourth blurs
    for (let c = 0; c < 4; c++) {
      const u = c < 3 ? clamp01(pp - c) : p4;
      if (u <= 0.01 || (c < 3 && pp <= 0)) continue;
      const col = c < 3 ? c : 0;
      const tx = GRID_X + col * (CELL + GAP) + CELL / 2 - 20;
      const ty = GRID_Y + CELL / 2 - 14;
      const fx = AMB_CX - 60 + c * 40;
      const fy = 160;
      const e = smooth(Math.min(1, u * 1.3));
      if (e < 1)
        grid.push(<KVTile key={`fly${c}`} x={lerp(fx, tx, e)} y={lerp(fy, ty, e)} w={40} h={28} keyFill={SOFT} valFill={PAIR_HUES[c]} op={1 - e * 0.9} />);
      // read-backs
      if (c < 3) {
        const ro = clamp01(u * 1.3 - 0.3);
        const blurred = c === 0 && p4 > 0.5;
        grid.push(
          <g key={`rb${c}`} opacity={ro}>
            <rect x={1110} y={GRID_Y + 4 + c * 46} width={40} height={34} rx={6} fill={blurred ? `url(#${ID}-blur)` : PAIR_HUES[c]} stroke={blurred ? TROUBLE : 'none'} strokeWidth={3} />
          </g>,
        );
      }
    }
    if (pp > 0.01)
      grid.push(
        <Label key="rbl" x={1130} y={GRID_Y - 12} size={22} fill={SOFT} weight={500} op={clamp01(pp)}>
          reads
        </Label>,
      );
    if (p4 > 0.3) {
      grid.push(
        <Label key="lim1" x={AMB_CX} y={GRID_Y - 66} size={26} fill={TROUBLE} op={clamp01((p4 - 0.5) * 2.5)}>
          limit: about one exact pair
        </Label>,
      );
      grid.push(
        <Label key="lim2" x={AMB_CX} y={GRID_Y - 34} size={26} fill={TROUBLE} op={clamp01((p4 - 0.5) * 2.5)}>
          per key dimension
        </Label>,
      );
    }
  }

  // ── eyes, line 0 ──
  const eyes = v(scene.eyes);
  const cursorX = shown > 0 && tokA < 48 ? SX(shown - 1) : 640;
  const lookOf = (cx: number) => Math.max(-1, Math.min(1, (cursorX - cx) / 400));
  const eyeEls = (
    <g key="eyes" opacity={memVis}>
      <Eye cx={BLUE_CX} cy={300} look={lookOf(BLUE_CX)} color={BLUE_LIT} op={eyes * (1 - v(scene.blueEyeOut))} />
      <Eye cx={AMB_CX} cy={300} look={lookOf(AMB_CX)} color={AMBER_LIT} op={eyes * (1 - v(scene.amberEyeOut))} />
    </g>
  );

  // ── names under the memories ──
  const names = (
    <g key="names" opacity={memVis * (1 - shelfOut)}>
      <Label x={BLUE_CX} y={500} size={32} fill={BLUE_LIT} op={v(scene.cacheName)}>
        attention: KV cache
      </Label>
      <Label x={BLUE_CX} y={536} size={24} fill={SOFT} weight={500} op={v(scene.sub1)}>
        1 new slot per token
      </Label>
      <Label x={BLUE_CX} y={536} size={24} fill={SOFT} weight={500} op={v(scene.sub2)}>
        48 tokens = 48 slots
      </Label>
      <Label x={BLUE_CX} y={536} size={24} fill={SOFT} weight={500} op={v(scene.sub3)}>
        keeps growing
      </Label>
      <Label x={AMB_CX} y={500} size={32} fill={AMBER_LIT} op={v(scene.recName)}>
        recurrent state
      </Label>
      <Label x={AMB_CX} y={536} size={24} fill={SOFT} weight={500} op={v(scene.recSub1)}>
        state space, delta rule layers
      </Label>
      <Label x={AMB_CX} y={536} size={24} fill={SOFT} weight={500} op={Math.max(v(scene.recSub2), v(scene.toySub))}>
        this toy: 6 numbers
      </Label>
    </g>
  );

  // ── line 0 pair label ──
  const pl = v(scene.pairLbl);

  // ── probe (line 3) ──
  const probe: ReactNode[] = [];
  const probeOp = 1 - v(scene.probeEnd);
  if (scrub > 0.01 && probeOp > 0.01) {
    const now = SX(T - 1);
    const then = SX(T - 1 - PROBE_LAG);
    const px = lerp(now, then, smooth(scrub));
    probe.push(<line key="scr" x1={px} y1={62} x2={px} y2={146} stroke={GOLD} strokeWidth={3} opacity={probeOp} />);
    probe.push(<circle key="scrh" cx={px} cy={62} r={6} fill={GOLD} opacity={probeOp} />);
    const bu = clamp01(scrub * 2 - 1);
    probe.push(<path key="br" d={`M${then},150 L${then},158 L${now},158 L${now},150`} fill="none" stroke={GOLD_LIT} strokeWidth={2} opacity={probeOp * bu} />);
    probe.push(
      <Label key="kago" x={(then + now) / 2} y={190} size={26} fill={GOLD_LIT} op={probeOp * bu}>
        k steps ago
      </Label>,
    );
    // asks: dashed arcs from the probed token down to each memory's read-out
    const BX = 606;
    const AX = 1088;
    const ZY = 312;
    const ak = v(scene.ask);
    if (ak > 0.01) {
      const d1 = `M${then},${SY(PROBE_TRUE) + 10} C${then - 120},210 ${BX + 150},200 ${BX + 39},${ZY - 70}`;
      const d2 = `M${then},${SY(PROBE_TRUE) + 10} C${then + 20},200 ${AX + 30},210 ${AX + 39},${ZY - 70}`;
      probe.push(<path key="a1" d={d1} fill="none" stroke={GOLD} strokeWidth={2.5} strokeDasharray="7 6" opacity={probeOp * ak} />);
      probe.push(<path key="a2" d={d2} fill="none" stroke={GOLD} strokeWidth={2.5} strokeDasharray="7 6" opacity={probeOp * ak} />);
    }
    // read-outs: the true value beside each memory's guess, signed bars from a zero line
    const rp = v(scene.readP);
    if (rp > 0.01) {
      const K = 160 * smooth(rp);
      const readout = (x: number, guess: number, color: string, key: string) => {
        const tH = -PROBE_TRUE * K;
        const gH = -guess * K;
        return (
          <g key={key} opacity={probeOp * clamp01(rp * 2)}>
            <line x1={x - 8} y1={ZY} x2={x + 98} y2={ZY} stroke={DIM} strokeWidth={2} />
            <rect x={x} y={ZY} width={30} height={tH} rx={3} fill={INK} />
            <rect x={x + 60} y={ZY} width={30} height={gH} rx={3} fill={color} />
            {Math.abs(tH - gH) > 0.5 && <rect x={x + 56} y={ZY + Math.min(tH, gH)} width={38} height={Math.abs(tH - gH)} fill={TROUBLE} />}
            <line x1={x - 4} y1={ZY + tH} x2={x + 96} y2={ZY + tH} stroke={INK} strokeDasharray="4 3" strokeWidth={1.5} />
          </g>
        );
      };
      probe.push(readout(BX, PROBE_TRUE, BLUE_LIT, 'rdb'));
      probe.push(readout(AX, PROBE_GUESS, AMBER, 'rda'));
      for (const [x, key] of [
        [BX, 'b'],
        [AX, 'a'],
      ] as const) {
        probe.push(
          <Label key={`tl${key}`} x={x + 13} y={ZY - 12} size={20} fill={INK} weight={500} op={probeOp * rp}>
            true
          </Label>,
        );
        probe.push(
          <Label key={`gl${key}`} x={x + 77} y={ZY - 12} size={20} fill={key === 'b' ? BLUE_LIT : AMBER_LIT} weight={500} op={probeOp * rp}>
            guess
          </Label>,
        );
      }
      probe.push(
        <Label key="rdbe" x={BX + 45} y={ZY - 44} size={28} fill={RIGHT} op={probeOp * rp}>
          error 0
        </Label>,
      );
      probe.push(
        <Label key="rdae" x={AX + 45} y={ZY - 44} size={28} fill={TROUBLE} op={probeOp * rp}>
          error
        </Label>,
      );
    }
  }

  // ── the error chart (line 4) ──
  const chart: ReactNode[] = [];
  if (chartIn > 0.01) {
    const bl = v(scene.blueLine);
    const dotIn = v(scene.dotIn);
    const lg = v(scene.lag);
    chart.push(<line key="ax" x1={CX0} y1={CY0} x2={CX0 + (CX1 - CX0 + 30) * chartIn} y2={CY0} stroke={DIM} strokeWidth={2} />);
    chart.push(<line key="ay" x1={CX0} y1={CY0} x2={CX0} y2={CY0 - 320 * chartIn} stroke={DIM} strokeWidth={2} />);
    chart.push(<line key="g40" x1={CX0} y1={ey(0.4)} x2={CX1} y2={ey(0.4)} stroke={DIM} strokeOpacity={0.18 * chartIn} strokeDasharray="4 6" />);
    chart.push(<line key="g20" x1={CX0} y1={ey(0.2)} x2={CX1} y2={ey(0.2)} stroke={DIM} strokeOpacity={0.18 * chartIn} strokeDasharray="4 6" />);
    chart.push(
      <Label key="ylab" x={CX0 - 14} y={ey(0.4) + 8} size={22} anchor="end" fill={DIM} weight={500} op={chartIn}>
        40%
      </Label>,
    );
    chart.push(
      <Label key="ylab2" x={CX0 - 14} y={ey(0.2) + 8} size={22} anchor="end" fill={DIM} weight={500} op={chartIn}>
        20%
      </Label>,
    );
    chart.push(
      <Label key="yt" x={CX0 + 12} y={ey(0.4) - 26} size={26} anchor="start" fill={SOFT} op={chartIn}>
        recall error
      </Label>,
    );
    chart.push(
      <Label key="xt" x={CX1 + 30} y={CY0 + 42} size={24} anchor="end" fill={SOFT} weight={500} op={chartIn}>
        steps into the past →
      </Label>,
    );
    // the cache: flat at zero
    if (bl > 0) {
      chart.push(<line key="bln" x1={ex(0)} y1={CY0 - 2} x2={ex(20 * bl)} y2={CY0 - 2} stroke={BLUE_LIT} strokeWidth={6} strokeLinecap="round" opacity={chartIn} />);
      const gx = ex(((life * 90) % 1) * 20);
      chart.push(<circle key="glint" cx={gx} cy={CY0 - 2} r={7} fill="#ffffff" opacity={0.6 * chartIn * clamp01(bl * 3 - 2)} />);
      chart.push(
        <Label key="bll" x={ex(20)} y={CY0 - 22} size={28} anchor="end" fill={BLUE_LIT} op={chartIn * clamp01(bl * 2 - 0.6)}>
          cache: 0% at every distance
        </Label>,
      );
    }
    // the state: a measured curve, drawn behind a travelling dot
    if (dotIn > 0.01) {
      const pts: [number, number][] = [];
      for (let l = 0; l <= Math.floor(lg); l++) pts.push([ex(l), ey(ERR[l])]);
      if (lg > Math.floor(lg)) pts.push([ex(lg), ey(errAt(lg))]);
      if (pts.length > 1) chart.push(<path key="crv" d={curve(pts) ?? ''} fill="none" stroke={AMBER} strokeWidth={6} strokeLinecap="round" opacity={chartIn} />);
      chart.push(<circle key="dotg" cx={ex(lg)} cy={ey(errAt(lg))} r={22} fill={AMBER} opacity={0.25 * dotIn * chartIn} />);
      chart.push(<circle key="dot" cx={ex(lg)} cy={ey(errAt(lg))} r={10} fill={AMBER_LIT} stroke="#ffffff" strokeWidth={2} opacity={dotIn * chartIn} />);
    }
    const p0 = v(scene.pin0);
    const p8 = v(scene.pin8);
    const p20 = v(scene.pin20);
    chart.push(
      <g key="pins" opacity={chartIn}>
        <Label x={CX0 - 16} y={CY0 - 6} size={56} anchor="end" fill={AMBER_LIT} weight={700} op={p0}>
          2%
        </Label>
        <Label x={CX0 - 16} y={CY0 + 30} size={24} anchor="end" fill={SOFT} weight={500} op={p0}>
          now
        </Label>
        {p8 > 0.01 && <circle cx={ex(8)} cy={ey(ERR[8])} r={8} fill={AMBER_LIT} opacity={p8} />}
        <Label x={ex(8)} y={ey(ERR[8]) + 76} size={64} fill={AMBER_LIT} weight={700} op={p8}>
          21%
        </Label>
        <Label x={ex(8)} y={ey(ERR[8]) + 110} size={24} fill={SOFT} weight={500} op={p8}>
          8 steps back
        </Label>
        <Label x={ex(20) - 30} y={ey(ERR[20]) + 22} size={72} anchor="end" fill={AMBER_LIT} weight={700} op={p20}>
          37%
        </Label>
        <Label x={ex(20) - 30} y={ey(ERR[20]) + 56} size={24} anchor="end" fill={SOFT} weight={500} op={p20}>
          20 steps back
        </Label>
        <Label x={ex(12.4)} y={ey(0.4) - 26} size={26} fill={AMBER_LIT} op={v(scene.toyTag)}>
          toy state (an example)
        </Label>
      </g>,
    );
  }

  // ── price tags (line 5) ──
  const tags: ReactNode[] = [];
  const tagsOut = v(scene.tagsOut);
  const nTok = Math.min(80, slots);
  const tagOf = (cx: number, u: number, color: string, lit: string, title: string, plot: ReactNode, key: string) => {
    if (u <= 0.01 || tagsOut >= 1) return null;
    const sw = Math.sin((1 - u) * 4) * 0.12 * (1 - u);
    return (
      <g key={key} opacity={clamp01(u * 2) * (1 - tagsOut)} transform={`rotate(${sw * 57},${cx},40)`}>
        <line x1={cx} y1={40} x2={cx} y2={62} stroke={lit} strokeWidth={2} />
        <path d={`M${cx - 190},74 L${cx - 20},74 L${cx},62 L${cx + 20},74 L${cx + 190},74 L${cx + 190},190 L${cx - 190},190 Z`} fill="#0e1424" stroke={color} strokeWidth={2.5} />
        <circle cx={cx} cy={72} r={4} fill={lit} />
        <Label x={cx} y={112} size={26} fill={lit}>
          {title}
        </Label>
        {plot}
      </g>
    );
  };
  {
    const px0 = BLUE_CX - 160;
    const pw = 320;
    const steps: string[] = [`M${px0},178`];
    const nn = Math.floor(nTok);
    for (let i = 1; i <= nn; i++) {
      const x = px0 + (i / 80) * pw;
      const y = 178 - (i / 80) * 52;
      steps.push(`H${x} V${y}`);
    }
    const bplot = <path d={steps.join(' ')} fill="none" stroke={BLUE_LIT} strokeWidth={3} />;
    tags.push(tagOf(BLUE_CX, v(scene.tagBlue), BLUE, BLUE_LIT, 'cost grows with every token', bplot, 'tb'));
    const fe = v(scene.forever);
    const ax0 = AMB_CX - 160;
    const aplot = (
      <g>
        <line x1={ax0} y1={164} x2={ax0 + (nTok / 80) * 320 + fe * 30} y2={164} stroke={AMBER_LIT} strokeWidth={3} />
        {fe > 0.01 && <path d={`M${ax0 + (nTok / 80) * 320 + fe * 30 - 2},156 l12,8 l-12,8`} fill="none" stroke={AMBER_LIT} strokeWidth={3} opacity={fe} />}
      </g>
    );
    tags.push(tagOf(AMB_CX, v(scene.tagAmber), AMBER, AMBER_LIT, fe > 0.5 ? 'fixed size, forever' : 'fixed size', aplot, 'ta'));
  }

  // ── camps, line 6 and 7 labels ──
  const campLbls = (
    <g key="campl">
      <Label x={BLUE_CX} y={150} size={34} fill={BLUE_LIT} op={v(scene.transLbl)}>
        transformers
      </Label>
      <Label x={AMB_CX} y={150 - 60 * choose} size={34} fill={AMBER_LIT} op={v(scene.recLbl)}>
        recurrent models
      </Label>
      <Label x={640} y={330} size={34} fill={SOFT} op={v(scene.choiceLbl)}>
        a choice
      </Label>
      <Label x={AMB_CX} y={512} size={24} fill={DIM} weight={500} op={v(scene.namesLbl)}>
        open models that mix both:
      </Label>
      <Label x={AMB_CX} y={548} size={28} fill={INK} op={v(scene.namesLbl)}>
        Jamba, Nemotron-H, Kimi Linear
      </Label>
    </g>
  );
  const fl = v(scene.fewLbl);
  const ml = v(scene.manyLbl);
  const a7 = v(scene.ask7);
  const yb = (f: number) => FINAL_BOTTOM - f * FINAL_PITCH - 8;
  const finalLbls = (
    <g key="finl">
      {fl > 0.01 &&
        FINAL_BLUE.map((f) => (
          <line key={f} x1={FINAL_X - 20} y1={yb(f)} x2={FINAL_X - 60} y2={yb(f)} stroke={BLUE_LIT} strokeWidth={2} opacity={fl} />
        ))}
      {fl > 0.01 && <line x1={FINAL_X - 60} y1={yb(3)} x2={FINAL_X - 60} y2={yb(11)} stroke={BLUE_LIT} strokeWidth={2} opacity={fl} />}
      <Label x={FINAL_X - 76} y={(yb(3) + yb(11)) / 2 - 4} size={30} anchor="end" fill={BLUE_LIT} op={fl}>
        a few attention
      </Label>
      <Label x={FINAL_X - 76} y={(yb(3) + yb(11)) / 2 + 34} size={30} anchor="end" fill={AMBER_LIT} op={ml}>
        many recurrent
      </Label>
      <Label x={FINAL_X + FINAL_W / 2 + 10} y={FINAL_BOTTOM + 44} size={22} fill={DIM} weight={500} op={fl}>
        input ↑
      </Label>
      <Label x={1010} y={270} size={38} fill={INK} weight={700} op={a7}>
        how much of each
      </Label>
      <Label x={1010} y={320} size={38} fill={INK} weight={700} op={a7}>
        to buy?
      </Label>
    </g>
  );

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-blur`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={PAIR_HUES[0]} />
          <stop offset="50%" stopColor={mix(PAIR_HUES[0], PAIR_HUES[3], 0.5)} />
          <stop offset="100%" stopColor={PAIR_HUES[3]} />
        </linearGradient>
      </defs>
      <Vignette id={ID} />
      {out}
      {drawn}
      {shelf}
      {grid}
      {eyeEls}
      {names}
      <Label x={640} y={300 + 8} size={30} fill={SOFT} op={pl * memVis}>
        two memories, one stream
      </Label>
      {probe}
      {chart}
      {tags}
      {campLbls}
      {finalLbls}
    </Camera>
  );
}

export const vizScene = () => scene;
