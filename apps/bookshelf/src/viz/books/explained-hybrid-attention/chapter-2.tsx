// Hybrid Attention, chapter 2: one row of stored pairs, lit by a blue spotlight and an amber floodlight, then measured.
import type { ReactNode } from 'react';
import { curveMonotoneX, line } from 'd3';
import { Camera, CAMERA_HOME, CanvasLayer, Timeline, cameraInterp, ease, gaussian, mulberry32, voiceTrack } from '../../core';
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
  GREY,
  INK,
  KVTile,
  Label,
  QueryKey,
  RIGHT,
  SOFT,
  Slab,
  StateCells,
  TROUBLE,
  Vignette,
  bump,
  clamp01,
  hash,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-hybrid-attention-2';

// ── the toy: 24 random unit keys in 16 dimensions, the query is key 6 ─────
const D = 16;
const P = 24;
const NEEDLE = 5;
const demoG = gaussian(mulberry32(9));
const unit = (): number[] => {
  const v = Array.from({ length: D }, () => demoG());
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};
const KEYS = Array.from({ length: P }, unit);
const Q = KEYS[NEEDLE];
const SCORES = KEYS.map((k) => k.reduce((a, x, i) => a + x * Q[i], 0));
const SOFT_W = (() => {
  const w = SCORES.map((x) => Math.exp(8 * x));
  const Z = w.reduce((a, x) => a + x, 0);
  return w.map((x) => x / Z);
})();
// the linear memory S = sum k v^T, shown as a 4x4 summary of |S|
const VALS = Array.from({ length: P }, unit);
const S_BLOCKS = (() => {
  const S = Array.from({ length: D }, () => new Array(D).fill(0) as number[]);
  for (let p = 0; p < P; p++) for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) S[i][j] += KEYS[p][i] * VALS[p][j];
  const b: number[] = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      let a = 0;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) a += Math.abs(S[r * 4 + i][c * 4 + j]);
      b.push(a / 16);
    }
  const m = Math.max(...b);
  return b.map((x) => x / m);
})();
const HUE = (i: number) => {
  const h = (i * 137.5) % 360;
  return `hsl(${h.toFixed(0)},62%,62%)`;
};
const HUES = Array.from({ length: P }, (_, i) => HUE(i));
const KEY_FILL = (i: number) => (i === NEEDLE ? GOLD : mix('#4b5a78', '#7a88a6', hash(i, 3)));

// running summary: the decaying average of a made-up feature
const FEAT = Array.from({ length: P }, (_, i) => Math.sin(i * 0.5) * 0.6 + KEYS[i][0]);
const EMA: number[] = (() => {
  const out: number[] = [];
  let m = 0;
  for (let i = 0; i < P; i++) {
    m = 0.85 * m + 0.15 * FEAT[i];
    out.push(m);
  }
  return out;
})();

const EMA_MIN = Math.min(...EMA);
const EMA_MAX = Math.max(...EMA);

// the measured hit rates (plan): store sizes 2..64, 300 trials each
const SIZES = [2, 4, 8, 16, 32, 64];
const RATE = [1.0, 1.0, 0.99, 0.92, 0.54, 0.31];
const TRIALS = 300;
const HITS = RATE.map((r) => Math.round(r * TRIALS));
const WAFFLE = SIZES.map((_, c) => {
  const rnd = mulberry32(100 + c);
  const perm = Array.from({ length: TRIALS }, (_, i) => i);
  for (let i = TRIALS - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = perm[i];
    perm[i] = perm[j];
    perm[j] = t;
  }
  const missSet = new Set(perm.slice(0, TRIALS - HITS[c]));
  const scrambled = Array.from({ length: TRIALS }, (_, i) => i);
  for (let i = TRIALS - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = scrambled[i];
    scrambled[i] = scrambled[j];
    scrambled[j] = t;
  }
  let h = 0;
  let m = 0;
  return Array.from({ length: TRIALS }, (_, j) => {
    const miss = missSet.has(j);
    const sorted = miss ? HITS[c] + m++ : h++;
    return { miss, from: scrambled[j], to: sorted };
  });
});

// ── layout ─────────────────────────────────────────────────────────────────
const TW = 34;
const TH = 52;
const TP = 41;
const RX = 70;
const RY = 392;
const tileX = (i: number) => RX + i * TP;
const BASE_Y = 330;
const BAR_K = 110;
const SLAB_Y = 160;
const SLAB_H = 40;
const BLUE_SLAB = { x: 100, w: 480 };
const AMB_SLAB = { x: 700, w: 480 };
const GRID = { x: 896, y: 50, cell: 18, gap: 5 };
const GRID_C = { x: GRID.x + 2 * 23 - 2.5, y: GRID.y + 2 * 23 - 2.5 };
const QX = 1084;
const QY = 418;
const ANS = { x: 1100, y: 290, w: 66, h: 46 };
// waffle chart
const WX0 = 200;
const WCOL = 160;
const WP = 9;
const WB = 430;
const W_TOP = WB - 30 * WP;
const wCell = (c: number, s: number) => ({ x: WX0 + c * WCOL + (s % 10) * WP, y: WB - (Math.floor(s / 10) + 1) * WP });
const rateY = (r: number) => WB - r * 30 * WP;
const colMid = (c: number) => WX0 + c * WCOL + 45;
// running summary
const FX0 = 110;
const FX1 = 770;
const fx = (i: number) => FX0 + (i / (P - 1)) * (FX1 - FX0);
const fy = (v: number) => 300 - v * 95;
const BIG = { x: 900, y: 150, cell: 54, gap: 8 };
const HOT = 5;
const smoothLine = line<[number, number]>()
  .x((d) => d[0])
  .y((d) => d[1])
  .curve(curveMonotoneX);
// stacks
const STACK0 = { x: 440, w: 400, bottom: 484, pitch: 26, h: 17, blue: [3, 11] };
const S8 = { x: 140, w: 380, bottom: 500, pitch: 33, h: 21, n: 12, blue: [2, 6, 10] };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const fade = (c: ChannelRef<number>, at: number, to = 1, dur = 0.5) => tl.tween(c, to, { at, dur, ease: ease.enter });
  const out = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0
  const pull = ch('pull');
  tl.tween(pull, 1, { at: voice.on(0, 'both') - 0.1, dur: 1.4, ease: ease.move });
  const rowIn = ch('rowIn');
  tl.tween(rowIn, 1, { at: voice.on(0, 'twenty') - 0.1, dur: 1.4, ease: ease.linear });
  const rowLbl = ch('rowLbl');
  fade(rowLbl, voice.on(0, 'pairs'));
  const query = ch('query');
  tl.tween(query, 1, { at: voice.on(0, 'one') - 0.1, dur: 0.9, ease: ease.move });
  const askLbl = ch('askLbl');
  fade(askLbl, voice.on(0, 'what'));
  out(askLbl, voice.at(1) + 0.3);
  const needleHint = ch('needleHint');
  fade(needleHint, voice.on(0, 'exact') - 0.1, 1, 0.6);

  // line 1: scores, softmax, spotlight
  const scores = ch('scores');
  tl.tween(scores, 1, { at: voice.on(1, 'scores'), dur: 1.6, ease: ease.linear });
  const scoreLbl = ch('scoreLbl');
  fade(scoreLbl, voice.on(1, 'scores'));
  out(scoreLbl, voice.on(1, 'softmax') + 0.6);
  const soft = ch('soft');
  tl.tween(soft, 1, { at: voice.on(1, 'softmax') - 0.1, dur: 1.9, ease: ease.linear });
  const weightLbl = ch('weightLbl');
  fade(weightLbl, voice.on(1, 'one#2'));
  const cone = ch('cone');
  tl.tween(cone, 1, { at: voice.on(1, 'spotlight') - 0.1, dur: 0.6, ease: ease.enter });
  const ans1 = ch('ans1');
  tl.tween(ans1, 1, { at: voice.on(1, 'spotlight'), dur: 0.5, ease: ease.pop });
  const blueOff = ch('blueOff');
  tl.tween(blueOff, 1, { at: voice.at(2) + 0.2, dur: 0.6, ease: ease.move });

  // line 2: fold, read back, floodlight
  const fold = ch('fold');
  tl.tween(fold, 1, { at: voice.on(2, 'folded'), dur: voice.after(2, 'arrived') - voice.on(2, 'folded'), ease: ease.linear });
  const qUp = ch('qUp');
  tl.tween(qUp, 1, { at: voice.on(2, 'reading') - 0.1, dur: 0.7, ease: ease.move });
  const rays = ch('rays');
  tl.tween(rays, 1, { at: voice.on(2, 'touches') - 0.05, dur: 0.6, ease: ease.enter });
  const rawW = ch('rawW');
  tl.tween(rawW, 1, { at: voice.on(2, 'weighted'), dur: 0.8, ease: ease.move });
  const rawLbl = ch('rawLbl');
  fade(rawLbl, voice.on(2, 'raw'));
  const flood = ch('flood');
  tl.tween(flood, 1, { at: voice.on(2, 'floodlight') - 0.1, dur: 0.7, ease: ease.enter });
  const ans2 = ch('ans2');
  tl.tween(ans2, 1, { at: voice.on(2, 'every#2') - 0.05, dur: 0.9, ease: ease.move });
  const part1Out = ch('part1Out');
  tl.tween(part1Out, 1, { at: voice.at(3) - 0.05, dur: 0.7, ease: ease.move });

  // lines 3-4: trials
  const waffle = ch('waffle');
  tl.tween(waffle, 1, { at: voice.on(3, 'three') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(waffle, 6, { at: voice.on(3, 'each'), dur: 2.8, ease: ease.linear });
  const trialLbl = ch('trialLbl');
  fade(trialLbl, voice.on(3, 'three'));
  const hitLbl = ch('hitLbl');
  fade(hitLbl, voice.on(3, 'point') - 0.1);
  const dimLbl = ch('dimLbl');
  fade(dimLbl, voice.on(4, 'random'));
  const attLine = ch('attLine');
  tl.tween(attLine, 1, { at: voice.on(4, 'attention'), dur: 1.0, ease: ease.draw });
  const sortP = ch('sortP');
  tl.tween(sortP, 1, { at: voice.on(4, 'the#2') - 0.1, dur: 1.2, ease: ease.move });
  const linLine = ch('linLine');
  tl.tween(linLine, 1, { at: voice.on(4, 'linear') - 0.1, dur: 1.8, ease: ease.draw });
  const chartOut = ch('chartOut');
  tl.tween(chartOut, 1, { at: voice.on(5, 'flip') - 0.1, dur: 0.9, ease: ease.move });

  // line 5: running summary
  const featIn = ch('featIn');
  tl.tween(featIn, 1, { at: voice.on(5, 'running') - 0.1, dur: 1.1, ease: ease.draw });
  const bigGrid = ch('bigGrid');
  tl.tween(bigGrid, 1, { at: voice.on(5, 'needle') - 0.1, dur: 0.8, ease: ease.pop });
  const emaP = ch('emaP');
  tl.tween(emaP, 1, { at: voice.on(5, 'decaying') - 0.05, dur: 2.4, ease: ease.linear });
  const emaLbl = ch('emaLbl');
  fade(emaLbl, voice.on(5, 'decaying'));
  const match = ch('match');
  tl.tween(match, 1, { at: voice.on(5, 'it is') - 0.05, dur: 1.1, ease: ease.linear });
  const featOut = ch('featOut');
  tl.tween(featOut, 1, { at: voice.at(6) + 0.1, dur: 0.6, ease: ease.move });

  // line 6: constant time vs re-scan
  const step = ch('step');
  tl.tween(step, 24, { at: voice.at(6) + 0.3, dur: voice.end(6) - voice.at(6) - 0.2, ease: ease.linear });
  const slotLbl = ch('slotLbl');
  fade(slotLbl, voice.on(6, 'constant') - 0.1);
  const shelfIn = ch('shelfIn');
  tl.tween(shelfIn, 1, { at: voice.at(6) + 0.2, dur: 0.6, ease: ease.enter });
  const scanLbl = ch('scanLbl');
  fade(scanLbl, voice.on(6, 're-scanning') - 0.1);

  // line 7: haystack, then Kimi Linear
  const l6Out = ch('l6Out');
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.1, dur: 0.45, ease: ease.move });
  const hay = ch('hay');
  tl.tween(hay, 1, { at: voice.at(7) - 0.05, dur: 2.6, ease: ease.move });
  const hayLbl = ch('hayLbl');
  fade(hayLbl, voice.on(7, 'lookup'));
  const neckLbl = ch('neckLbl');
  fade(neckLbl, voice.on(7, 'bottleneck') - 0.1);
  const kimi = ch('kimi');
  tl.tween(kimi, 1, { at: voice.on(7, 'kimi') - 0.1, dur: 1.0, ease: ease.move });
  const kimiBlue = ch('kimiBlue');
  tl.tween(kimiBlue, 1, { at: voice.on(7, 'keeps') - 0.1, dur: 0.9, ease: ease.move });

  // line 8: the hybrid stack, spotlights and floodlights
  const s8 = ch('s8');
  tl.tween(s8, 1, { at: voice.at(8) - 0.1, dur: 1.2, ease: ease.move });
  const spot8 = ch('spot8');
  tl.tween(spot8, 1, { at: voice.on(8, 'spotlight') - 0.1, dur: 0.8, ease: ease.enter });
  const flood8 = ch('flood8');
  tl.tween(flood8, 1, { at: voice.on(8, 'floodlights') - 0.1, dur: 0.8, ease: ease.enter });
  const lbl8Out = ch('lbl8Out');
  tl.tween(lbl8Out, 1, { at: voice.on(8, 'how') - 0.55, dur: 0.35, ease: ease.move });
  const thin = ch('thin');
  tl.tween(thin, 2, { at: voice.on(8, 'how') - 0.1, dur: 1.0, ease: ease.linear });
  const ask8 = ch('ask8');
  fade(ask8, voice.on(8, 'how') - 0.1, 1, 0.6);

  return {
    tl, cam, life, pull, rowIn, rowLbl, query, askLbl, needleHint, scores, scoreLbl, soft, weightLbl, cone, ans1, blueOff, fold, qUp,
    rays, rawW, rawLbl, flood, ans2, part1Out, waffle, trialLbl, hitLbl, dimLbl, attLine, sortP, linLine, chartOut, featIn, bigGrid,
    emaP, emaLbl, match, featOut, step, slotLbl, shelfIn, scanLbl, hay, l6Out, lbl8Out, hayLbl, neckLbl, kimi, kimiBlue, s8, spot8, flood8, thin, ask8,
  };
}
const scene = buildScene();

function drawWaffle(ctx: CanvasRenderingContext2D, wf: number, sortP: number, op: number, shift: number) {
  if (op <= 0.01) return;
  ctx.save();
  ctx.translate(shift, 0);
  ctx.globalAlpha = op;
  const e = sortP * sortP * (3 - 2 * sortP);
  for (let c = 0; c < SIZES.length; c++) {
    const shown = clamp01(wf - c) * TRIALS;
    if (shown <= 0) continue;
    const cells = WAFFLE[c];
    for (let j = 0; j < Math.min(TRIALS, Math.ceil(shown)); j++) {
      const t = cells[j];
      const a = wCell(c, t.from);
      const b = wCell(c, t.to);
      const x = a.x + (b.x - a.x) * e;
      const y = a.y + (b.y - a.y) * e;
      ctx.fillStyle = t.miss ? TROUBLE : AMBER;
      if (t.miss) {
        ctx.globalAlpha = op * 0.75;
        ctx.fillRect(x + 1.5, y + 1.5, WP - 4, WP - 4);
        ctx.globalAlpha = op;
      } else ctx.fillRect(x, y, WP - 1.5, WP - 1.5);
    }
  }
  ctx.restore();
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const pull = v(scene.pull);
  const p1 = 1 - v(scene.part1Out);
  const blueOff = v(scene.blueOff);
  const els: ReactNode[] = [];

  // ── the stack from chapter 1, two slabs pulled out of it ──
  if (pull < 1) {
    const st: ReactNode[] = [];
    for (let f = 15; f >= 0; f--) {
      const isB = STACK0.blue.includes(f);
      if (f === 11 || f === 8) continue;
      const u = smooth(pull * 1.3);
      st.push(
        <Slab key={f} id={ID} x={STACK0.x + (STACK0.w * u) / 2} y={STACK0.bottom - STACK0.h - f * STACK0.pitch} w={STACK0.w * (1 - u)} h={STACK0.h} color={isB ? BLUE : AMBER} op={1 - u} />,
      );
    }
    els.push(<g key="stack0">{st}</g>);
  }
  // the two working slabs
  const workOp = p1;
  const slabAt = (f: number, to: { x: number; w: number }) => {
    const e = smooth(pull);
    const arc = -40 * bump(pull);
    return {
      x: lerp(STACK0.x, to.x, e),
      w: lerp(STACK0.w, to.w, e),
      y: lerp(STACK0.bottom - STACK0.h - f * STACK0.pitch, SLAB_Y, e) + arc,
      h: lerp(STACK0.h, SLAB_H, e),
    };
  };
  const bs = slabAt(11, BLUE_SLAB);
  const as = slabAt(8, AMB_SLAB);

  // ── row of pairs ──
  const rowIn = v(scene.rowIn);
  const fold = v(scene.fold);
  const tiles: ReactNode[] = [];
  const needleHint = v(scene.needleHint);
  if (p1 > 0.01 && rowIn > 0) {
    for (let i = 0; i < P; i++) {
      const u = stag(rowIn, i, P, 4);
      if (u <= 0) continue;
      const e = smooth(u);
      const glow = i === NEEDLE ? needleHint * (0.55 + 0.25 * Math.sin(life * 400)) + v(scene.cone) * 0.5 : 0;
      tiles.push(<KVTile key={`t${i}`} x={tileX(i)} y={RY - 40 * (1 - e)} w={TW} h={TH} keyFill={KEY_FILL(i)} valFill={HUES[i]} op={e} glow={glow} />);
      // copies folding into the amber grid
      const fu = stag(fold, i, P, 3);
      if (fu > 0 && fu < 1) {
        const fe = smooth(fu);
        const sc = 1 - 0.75 * fe;
        tiles.push(
          <KVTile key={`f${i}`} x={lerp(tileX(i), GRID_C.x - (TW * sc) / 2, fe)} y={lerp(RY, GRID_C.y - (TH * sc) / 2, fe) - 60 * bump(fu)} w={TW * sc} h={TH * sc} keyFill={KEY_FILL(i)} valFill={HUES[i]} op={1 - fe * 0.6} />,
        );
      }
    }
    els.push(
      <g key="rowlbl" opacity={p1}>
        <Label x={tileX(0) + (P * TP) / 2} y={490} size={28} fill={INK} op={v(scene.rowLbl)}>
          24 pairs went by earlier
        </Label>
        <Label x={tileX(0) + (P * TP) / 2} y={524} size={22} fill={DIM} weight={500} op={v(scene.rowLbl)}>
          an example: made-up pairs
        </Label>
      </g>,
    );
  }

  // ── line 1: score bars → softmax weights, then the spotlight ──
  const scores = v(scene.scores);
  const soft = v(scene.soft);
  const bar1Op = p1 * (1 - blueOff);
  if (scores > 0 && bar1Op > 0.01) {
    const bars: ReactNode[] = [];
    const bandX = lerp(tileX(0) - 60, tileX(P - 1) + 80, soft);
    for (let i = 0; i < P; i++) {
      const u = smooth(stag(scores, i, P, 4));
      if (u <= 0) continue;
      const passed = clamp01((bandX - (tileX(i) + TW / 2)) / 40);
      const val = lerp(SCORES[i], SOFT_W[i], smooth(passed));
      const h = val * BAR_K * u;
      const x = tileX(i) + 5;
      const color = i === NEEDLE ? GOLD : val >= 0 ? BLUE_LIT : TROUBLE;
      bars.push(<rect key={`b${i}`} x={x} y={h >= 0 ? BASE_Y - h : BASE_Y} width={TW - 10} height={Math.abs(h)} rx={3} fill={color} opacity={i === NEEDLE ? 1 : 0.85} />);
    }
    bars.push(<line key="base" x1={tileX(0) - 6} y1={BASE_Y} x2={tileX(P - 1) + TW + 6} y2={BASE_Y} stroke={DIM} strokeWidth={1.5} opacity={clamp01(scores * 3)} />);
    if (soft > 0 && soft < 1) {
      bars.push(<rect key="band" x={bandX - 26} y={200} width={52} height={190} rx={10} fill={BLUE_LIT} opacity={0.16} />);
      bars.push(
        <Label key="bandl" x={bandX} y={190} size={28} fill={BLUE_LIT}>
          softmax
        </Label>,
      );
    }
    els.push(<g key="bars" opacity={bar1Op}>{bars}</g>);
    els.push(
      <g key="barl" opacity={bar1Op}>
        <Label x={760} y={250} size={28} fill={SOFT} op={v(scene.scoreLbl)}>
          scores: key · query
        </Label>
        <Label x={760} y={250} size={28} fill={SOFT} op={v(scene.weightLbl)}>
          weights, summing to 1
        </Label>
      </g>,
    );
  }
  // spotlight cone from the blue slab
  const cone = v(scene.cone) * (1 - blueOff) * p1;
  const ncx = tileX(NEEDLE) + TW / 2;
  const coneEl =
    cone > 0.01 ? (
      <g key="cone" opacity={cone}>
        <polygon points={`${ncx - 14},${SLAB_Y + SLAB_H} ${ncx + 14},${SLAB_Y + SLAB_H} ${ncx + 34},${RY + TH + 6} ${ncx - 34},${RY + TH + 6}`} fill={`url(#${ID}-spot)`} />
        <ellipse cx={ncx} cy={RY + TH + 4} rx={40} ry={8} fill={BLUE_LIT} opacity={0.5} />
        <Label x={ncx + 50} y={300} size={40} anchor="start" fill={BLUE_LIT} weight={700}>
          spotlight
        </Label>
      </g>
    ) : null;

  // ── line 2: the amber grid, rays and floodlight ──
  const rays = v(scene.rays) * p1;
  const rawW = v(scene.rawW);
  const flood = v(scene.flood) * p1;
  const rayEls: ReactNode[] = [];
  if (rays > 0.01) {
    for (let i = 0; i < P; i++) {
      const sc = SCORES[i];
      const w = lerp(2.5, 1 + 9 * Math.abs(sc), rawW);
      const col = rawW > 0.5 ? (sc >= 0 ? GOLD_LIT : TROUBLE) : AMBER_LIT;
      rayEls.push(<line key={`r${i}`} x1={GRID_C.x} y1={SLAB_Y + SLAB_H} x2={tileX(i) + TW / 2} y2={RY - 2} stroke={col} strokeWidth={w} strokeLinecap="round" opacity={rays * (0.35 + 0.6 * lerp(1, Math.abs(sc), rawW))} />);
    }
  }
  const floodEl =
    flood > 0.01 ? (
      <polygon key="flood" points={`${AMB_SLAB.x},${SLAB_Y + SLAB_H} ${AMB_SLAB.x + AMB_SLAB.w},${SLAB_Y + SLAB_H} ${tileX(P - 1) + TW + 20},${RY + TH + 8} ${tileX(0) - 20},${RY + TH + 8}`} fill={`url(#${ID}-flood)`} opacity={flood} />
    ) : null;
  const gridVals = S_BLOCKS.map((b, i) => clamp01(b * smooth(fold) * (0.9 + 0.1 * Math.sin(life * 300 + i))) + (rays > 0 ? 0.15 * rays : 0));

  // ── the query and the answer ──
  const q = v(scene.query) * p1;
  const qUp = v(scene.qUp);
  const qx = lerp(lerp(1300, QX, smooth(v(scene.query))), GRID_C.x + 60, smooth(qUp));
  const qy = lerp(QY, GRID_C.y, smooth(qUp)) - 50 * bump(qUp);
  const ans1 = v(scene.ans1) * (1 - blueOff) * p1;
  const ans2 = v(scene.ans2) * p1;
  const ansEls: ReactNode[] = [];
  if (ans1 > 0.01 || ans2 > 0.01) {
    const a = Math.max(ans1, ans2);
    ansEls.push(
      <Label key="al" x={ANS.x + ANS.w / 2} y={ANS.y - 14} size={26} fill={INK} op={a}>
        answer
      </Label>,
    );
    if (ans1 > 0.01)
      ansEls.push(<rect key="a1" x={ANS.x} y={ANS.y} width={ANS.w} height={ANS.h} rx={8} fill={HUES[NEEDLE]} stroke={RIGHT} strokeWidth={4} opacity={ans1} />);
    if (ans2 > 0.01) {
      const tot = SCORES.reduce((acc, x) => acc + Math.abs(x), 0);
      let x0 = ANS.x;
      const stripes: ReactNode[] = [];
      const order = SCORES.map((x, i) => i).sort((i, j) => (i === NEEDLE ? -1 : j === NEEDLE ? 1 : i - j));
      for (const i of order) {
        const w = (Math.abs(SCORES[i]) / tot) * ANS.w;
        stripes.push(<rect key={`st${i}`} x={x0} y={ANS.y} width={w + 0.4} height={ANS.h} fill={HUES[i]} />);
        x0 += w;
      }
      ansEls.push(
        <g key="a2" opacity={ans2}>
          <clipPath id={`${ID}-ans`}>
            <rect x={ANS.x} y={ANS.y} width={ANS.w} height={ANS.h} rx={8} />
          </clipPath>
          <g clipPath={`url(#${ID}-ans)`}>{stripes}</g>
          <rect x={ANS.x} y={ANS.y} width={ANS.w} height={ANS.h} rx={8} fill="none" stroke={TROUBLE} strokeWidth={4} />
          <Label x={ANS.x + ANS.w / 2} y={ANS.y + ANS.h + 34} size={24} fill={TROUBLE}>
            blurred
          </Label>
        </g>,
      );
    }
  }

  // ── lines 3-4: the waffle chart ──
  const wf = v(scene.waffle);
  const chartOp = clamp01(wf * 4) * (1 - v(scene.chartOut));
  const chartShift = -400 * smooth(v(scene.chartOut));
  const chartEls: ReactNode[] = [];
  if (chartOp > 0.01) {
    const al = v(scene.attLine);
    const ll = v(scene.linLine);
    chartEls.push(<line key="wb" x1={WX0 - 16} y1={WB + 4} x2={WX0 + 5 * WCOL + 106} y2={WB + 4} stroke={DIM} strokeWidth={2} />);
    for (let c = 0; c < SIZES.length; c++)
      chartEls.push(
        <Label key={`xs${c}`} x={colMid(c)} y={WB + 36} size={26} fill={SOFT} op={clamp01((wf - c) * 3)}>
          {String(SIZES[c])}
        </Label>,
      );
    chartEls.push(
      <Label key="xt" x={WX0 + 5 * WCOL + 104} y={WB + 70} size={24} anchor="end" fill={DIM} weight={500}>
        pairs stored
      </Label>,
    );
    chartEls.push(
      <Label key="y100" x={WX0 - 20} y={W_TOP + 8} size={22} anchor="end" fill={DIM} weight={500}>
        100%
      </Label>,
    );
    chartEls.push(
      <Label key="y0" x={WX0 - 20} y={WB + 8} size={22} anchor="end" fill={DIM} weight={500}>
        0%
      </Label>,
    );
    chartEls.push(
      <Label key="tl" x={WX0} y={96} size={26} anchor="start" fill={SOFT} op={v(scene.dimLbl) > 0.5 ? 0 : v(scene.trialLbl)}>
        toy: 300 trials at each store size
      </Label>,
    );
    chartEls.push(
      <Label key="tl2" x={WX0} y={96} size={26} anchor="start" fill={SOFT} op={v(scene.dimLbl)}>
        toy: random 16-dimension keys, 300 trials
      </Label>,
    );
    chartEls.push(
      <Label key="hl" x={WX0 + 5 * WCOL + 104} y={96} size={26} anchor="end" fill={AMBER_LIT} op={v(scene.hitLbl) * (1 - v(scene.sortP))}>
        hit = closest to the right value
      </Label>,
    );
    const sp = v(scene.sortP);
    chartEls.push(
      <g key="regions" opacity={sp}>
        <Label x={WX0 + 5 * WCOL + 106} y={rateY(0.31) - 40} size={24} anchor="start" fill={TROUBLE}>
          miss
        </Label>
        <Label x={WX0 + 5 * WCOL + 106} y={WB - 30} size={24} anchor="start" fill={AMBER_LIT}>
          hit
        </Label>
      </g>,
    );
    if (al > 0) {
      chartEls.push(<line key="att" x1={WX0 - 8} y1={W_TOP - 6} x2={lerp(WX0 - 8, WX0 + 5 * WCOL + 98, al)} y2={W_TOP - 6} stroke={BLUE_LIT} strokeWidth={6} strokeLinecap="round" />);
      chartEls.push(
        <Label key="attl" x={WX0} y={W_TOP - 24} size={28} anchor="start" fill={BLUE_LIT} op={clamp01(al * 2)}>
          attention: 100% at every size
        </Label>,
      );
    }
    if (ll > 0) {
      const pts: [number, number][] = RATE.map((r, c) => [colMid(c), rateY(r)]);
      const n = ll * (pts.length - 1);
      const part: [number, number][] = pts.slice(0, Math.floor(n) + 1);
      const k = Math.floor(n);
      if (k < pts.length - 1) part.push([lerp(pts[k][0], pts[k + 1][0], n - k), lerp(pts[k][1], pts[k + 1][1], n - k)]);
      chartEls.push(<path key="lin" d={smoothLine(part) ?? ''} fill="none" stroke={AMBER_LIT} strokeWidth={5} />);
      chartEls.push(
        <Label key="linl" x={colMid(4) + 70} y={rateY(0.54) - 50} size={28} anchor="start" fill={AMBER_LIT} op={clamp01(ll * 4)}>
          linear memory
        </Label>,
      );
      for (let c = 3; c < 6; c++) {
        const u = clamp01(n - c + 1);
        if (u <= 0) continue;
        chartEls.push(<circle key={`d${c}`} cx={colMid(c)} cy={rateY(RATE[c])} r={9} fill={AMBER_LIT} stroke="#ffffff" strokeWidth={2} opacity={u} />);
        chartEls.push(
          <Label key={`dl${c}`} x={colMid(c)} y={rateY(RATE[c]) + (c === 3 ? 56 : -20)} size={44} fill={INK} weight={700} op={u}>
            {`${Math.round(RATE[c] * 100)}%`}
          </Label>,
        );
      }
    }
  }

  // ── line 5: running summary; line 6: per-step cost ──
  const featIn = v(scene.featIn);
  const featOp = 1 - v(scene.featOut);
  const sumEls: ReactNode[] = [];
  if (featIn > 0 && featOp > 0.01) {
    const n = featIn * (P - 1);
    const fpts: [number, number][] = [];
    for (let i = 0; i <= Math.floor(n); i++) fpts.push([fx(i), fy(FEAT[i])]);
    sumEls.push(<path key="fl" d={smoothLine(fpts) ?? ''} fill="none" stroke={SOFT} strokeWidth={2.5} opacity={0.6} />);
    for (let i = 0; i <= Math.floor(n); i++) sumEls.push(<circle key={`fd${i}`} cx={fx(i)} cy={fy(FEAT[i])} r={4} fill={SOFT} />);
    sumEls.push(
      <Label key="fll" x={FX0} y={150} size={26} anchor="start" fill={SOFT} op={featIn}>
        a feature of the stream (an example)
      </Label>,
    );
    const e = v(scene.emaP) * (P - 1);
    if (e > 0) {
      const epts: [number, number][] = [];
      for (let i = 0; i <= Math.floor(e); i++) epts.push([fx(i), fy(EMA[i])]);
      const k = Math.floor(e);
      if (k < P - 1) epts.push([lerp(fx(k), fx(k + 1), e - k), fy(lerp(EMA[k], EMA[k + 1], e - k))]);
      sumEls.push(<path key="em" d={smoothLine(epts) ?? ''} fill="none" stroke={INK} strokeWidth={5} />);
      const head = epts[epts.length - 1];
      sumEls.push(<circle key="eh" cx={head[0]} cy={head[1]} r={8} fill={INK} />);
      const hc = { x: BIG.x + (HOT % 4) * (BIG.cell + BIG.gap), y: BIG.y + Math.floor(HOT / 4) * (BIG.cell + BIG.gap) };
      sumEls.push(<line key="conn" x1={head[0] + 10} y1={head[1]} x2={hc.x - 6} y2={hc.y + BIG.cell / 2} stroke={AMBER_LIT} strokeWidth={2} strokeDasharray="6 6" opacity={0.7 * (1 - v(scene.match))} />);
    }
    sumEls.push(
      <Label key="eml" x={FX0} y={470} size={28} anchor="start" fill={INK} op={v(scene.emaLbl) * (1 - clamp01(v(scene.match) * 3))}>
        decaying average: recent steps count more
      </Label>,
    );
    const m = v(scene.match);
    if (m > 0) {
      for (let i = 0; i < P; i++) {
        const u = clamp01(m * (P + 4) - i);
        if (u <= 0) continue;
        sumEls.push(<circle key={`md${i}`} cx={fx(i)} cy={fy(EMA[i])} r={7} fill={AMBER} stroke={AMBER_LIT} strokeWidth={2} opacity={u} />);
      }
      sumEls.push(
        <Label key="mtl" x={FX0} y={470} size={28} anchor="start" fill={AMBER_LIT} op={clamp01(m * 3 - 0.5)}>
          the amber cell and the curve match
        </Label>,
      );
    }
  }
  // the big amber grid (lines 5-7)
  const bigIn = v(scene.bigGrid);
  const hay = v(scene.hay);
  const kimi = v(scene.kimi);
  const step = v(scene.step);
  const stepI = Math.floor(step);
  const stepFrac = step - stepI;
  const gridEls: ReactNode[] = [];
  const gridOp = clamp01(bigIn * 1.5) * (1 - v(scene.l6Out));
  if (gridOp > 0.01) {
    const ei = v(scene.emaP) * (P - 1);
    const emaNow = step > 0 ? EMA[Math.min(P - 1, stepI)] : EMA[Math.min(P - 1, Math.floor(ei))];
    const vals = Array.from({ length: 16 }, (_, i) => (i === HOT ? clamp01(0.35 + 0.65 * ((emaNow - EMA_MIN) / (EMA_MAX - EMA_MIN))) : 0.25 + 0.55 * hash(i, 7) + 0.08 * Math.sin(life * 260 + i)));
    const sc = 0.7 + 0.3 * bigIn;
    const gw = 4 * BIG.cell + 3 * BIG.gap;
    const cx = BIG.x + gw / 2;
    gridEls.push(
      <g key="bg" opacity={gridOp} transform={`translate(${cx},${BIG.y + gw}) scale(${sc}) translate(${-cx},${-(BIG.y + gw)})`}>
        <Slab id={ID} x={BIG.x - 30} y={BIG.y + gw + 12} w={gw + 60} h={30} color={AMBER} />
        <StateCells x={BIG.x} y={BIG.y} cols={4} rows={4} cell={BIG.cell} gap={BIG.gap} values={vals} outline={HOT} />
      </g>,
    );
    gridEls.push(
      <Label key="bgl" x={cx} y={BIG.y + gw + 90} size={30} fill={AMBER_LIT} op={gridOp}>
        recurrent state
      </Label>,
    );
    gridEls.push(
      <Label key="bgl2" x={cx} y={BIG.y + gw + 124} size={24} fill={SOFT} weight={500} op={gridOp * v(scene.slotLbl)}>
        one small update per step
      </Label>,
    );
    // the tiny constant update arrow, once per step
    if (step > 0 && step < 24) {
      const hc = { x: BIG.x + (HOT % 4) * (BIG.cell + BIG.gap), y: BIG.y + Math.floor(HOT / 4) * (BIG.cell + BIG.gap) };
      const a = bump(stepFrac);
      gridEls.push(<path key="upd" d={`M${hc.x + BIG.cell / 2},${hc.y - 34 + 10 * stepFrac} l0,22 m-7,-8 l7,8 l7,-8`} fill="none" stroke={GOLD_LIT} strokeWidth={3.5} opacity={a * gridOp} />);
    }
  }
  // the blue shelf that re-scans (line 6) and becomes the haystack (line 7)
  const shelfIn = v(scene.shelfIn);
  const shelfEls: ReactNode[] = [];
  if (shelfIn > 0.01 && kimi < 1) {
    const nShelf = Math.max(1, Math.min(24, stepI + 1));
    const nHay = Math.round(lerp(nShelf, 150, smooth(hay)));
    const pitch = Math.min(26, 1120 / nHay);
    const tw = pitch * 0.82;
    const x0 = lerp(100, 80, smooth(hay));
    const y0 = lerp(300, 340, smooth(hay));
    const passkey = 7;
    const op = clamp01(shelfIn * 1.5) * (1 - smooth(kimi * 1.6));
    const sweepPos = stepFrac * (nShelf + 2) - 1;
    for (let i = 0; i < nHay; i++) {
      const lit = hay < 0.05 && step < 24 ? clamp01(1 - Math.abs(i - sweepPos) / 1.6) : 0;
      const isKey = hay > 0.05 && i === passkey;
      shelfEls.push(
        <KVTile key={`h${i}`} x={x0 + i * pitch} y={y0} w={tw} h={44} keyFill={isKey ? GOLD : mix(BLUE_LIT, GREY, smooth(hay))} valFill={isKey ? GOLD_LIT : mix(BLUE, '#5a6478', smooth(hay))} glow={lit + (isKey ? 0.8 : 0)} glowColor={isKey ? GOLD : BLUE_LIT} />,
      );
    }
    if (hay < 0.05 && step > 0 && step < 24) {
      const sx = x0 + clamp01(sweepPos / nShelf) * nShelf * pitch;
      shelfEls.push(<rect key="sweep" x={x0 - 4} y={y0 - 10} width={Math.max(0, sx - x0 + 4)} height={64} rx={8} fill={BLUE_LIT} opacity={0.22} />);
      shelfEls.push(<rect key="sweeph" x={sx - 3} y={y0 - 16} width={6} height={76} rx={3} fill="#ffffff" opacity={0.9} />);
    }
    els.push(<g key="shelfg" opacity={op}>{shelfEls}</g>);
    if (hay < 0.3)
      els.push(
        <g key="shelfslab" opacity={op * (1 - v(scene.l6Out))}>
          <Slab id={ID} x={86} y={354} w={660} h={26} color={BLUE} />
          <Label x={416} y={426} size={30} fill={BLUE_LIT}>
            attention: KV cache
          </Label>
          <Label x={416} y={460} size={24} fill={SOFT} weight={500} op={v(scene.scanLbl)}>
            re-reads every cached token, every step
          </Label>
        </g>,
      );
    // haystack: an amber floodlight from above that loses the passkey
    if (hay > 0.05) {
      const hop = op * clamp01(hay * 3);
      const lost = smooth(clamp01(hay * 1.6 - 0.3));
      els.push(
        <g key="hayfl" opacity={hop}>
          <polygon points={`420,214 860,214 1200,${y0 + 52} 80,${y0 + 52}`} fill={`url(#${ID}-flood)`} opacity={0.8} />
          <Slab id={ID} x={420} y={176} w={440} h={38} color={AMBER} />
          <Label x={640} y={202} size={26} fill="#2a1500" weight={700} halo={false}>
            linear layer
          </Label>
          <Label x={x0 + passkey * pitch + tw / 2} y={y0 - 16} size={26} fill={GOLD_LIT}>
            passkey
          </Label>
          <Label x={1120} y={150} size={24} fill={INK} anchor="middle">
            readout
          </Label>
          <rect x={1086} y={164} width={68} height={44} rx={8} fill={lost > 0.5 ? mix(GREY, TROUBLE, lost * 2 - 1) : mix(GOLD, GREY, lost * 2)} stroke={lost > 0.6 ? TROUBLE : 'none'} strokeWidth={3} />
          <Label x={640} y={470} size={26} fill={SOFT} op={v(scene.hayLbl) * (1 - v(scene.neckLbl))}>
            passkey = find one hidden code in long text
          </Label>
          <Label x={640} y={470} size={28} fill={TROUBLE} op={v(scene.neckLbl)}>
            pure linear: long lookup is the bottleneck
          </Label>
        </g>,
      );
    }
  }
  // step counter (line 6)
  if (step > 0 && v(scene.l6Out) < 1)
    els.push(
      <Label key="stepn" x={640} y={110} size={40} fill={INK} weight={700} op={1 - v(scene.l6Out)}>
        {`step ${Math.min(24, stepI + 1)}`}
      </Label>,
    );
  // Kimi Linear's column
  const kimiEls: ReactNode[] = [];
  const s8 = v(scene.s8);
  if (kimi > 0.01 && s8 < 1) {
    const kb = v(scene.kimiBlue);
    const op = clamp01(kimi * 2) * (1 - smooth(s8 * 2));
    for (let i = 2; i >= 0; i--) kimiEls.push(<Slab key={`ka${i}`} id={ID} x={440} y={460 - i * 50 - 30} w={400} h={30} color={AMBER} op={smooth(kimi)} />);
    kimiEls.push(<Slab key="kb" id={ID} x={lerp(-420, 440, smooth(kb))} y={460 - 3 * 50 - 30} w={400} h={30} color={BLUE} glow={kb} op={kb > 0 ? 1 : 0} />);
    els.push(
      <g key="kimi" opacity={op}>
        {kimiEls}
        <Label x={640} y={180} size={36} fill={INK} weight={700} op={kimi}>
          Kimi Linear
        </Label>
        <Label x={880} y={400} size={28} anchor="start" fill={AMBER_LIT} op={kimi}>
          linear layers
        </Label>
        <Label x={880} y={300} size={28} anchor="start" fill={BLUE_LIT} op={kb}>
          full attention
        </Label>
      </g>,
    );
  }
  // line 8: the hybrid stack with spotlights and floodlights
  const s8Els: ReactNode[] = [];
  if (s8 > 0.01) {
    const sp = v(scene.spot8);
    const fl = v(scene.flood8);
    const thin = v(scene.thin);
    const e = smooth(s8);
    const blueOf = (i: number) => {
      if (!S8.blue.includes(i)) return 0;
      if (i === 10) return 1 - smooth(clamp01(thin));
      if (i === 2) return 1 - smooth(clamp01(thin - 1));
      return 1;
    };
    const fy8 = (i: number) => S8.bottom - S8.h - i * S8.pitch;
    const xr = S8.x + S8.w + 12;
    // floodlights first (behind), then spotlights
    if (fl > 0.01) {
      const top = fy8(S8.n - 1);
      const bot = fy8(0) + S8.h;
      s8Els.push(<polygon key="wash" points={`${xr},${top} ${xr},${bot} 1220,${bot + 40} 1220,${top - 40}`} fill={`url(#${ID}-wash)`} opacity={fl * e} />);
      for (let i = 0; i < S8.n; i++) {
        const b = blueOf(i);
        const y = fy8(i) + S8.h / 2;
        if (1 - b > 0.01)
          s8Els.push(<polygon key={`fl${i}`} points={`${xr},${y - 3} ${xr},${y + 3} 1220,${y + 26 + (y - 300) * 0.25} 1220,${y - 26 + (y - 300) * 0.25}`} fill={AMBER_LIT} opacity={0.07 * fl * (1 - b) * e} />);
      }
    }
    for (let i = 0; i < S8.n; i++) {
      const b = blueOf(i);
      const y = fy8(i) + S8.h / 2;
      if (b > 0.01 && sp > 0.01) {
        const ty = 150 + hash(i, 2) * 280;
        s8Els.push(<polygon key={`sp${i}`} points={`${xr},${y - 6} ${xr},${y + 6} 1080,${ty + 12} 1080,${ty - 12}`} fill={`url(#${ID}-beam)`} opacity={sp * b * e} />);
        s8Els.push(<rect key={`nd${i}`} x={1084} y={ty - 13} width={26} height={26} rx={5} fill={GOLD} opacity={sp * b * e} />);
        s8Els.push(<rect key={`ndg${i}`} x={1076} y={ty - 21} width={42} height={42} rx={9} fill={GOLD} opacity={0.25 * sp * b * e} />);
      }
    }
    for (let i = S8.n - 1; i >= 0; i--) {
      const b = blueOf(i);
      s8Els.push(<Slab key={`s${i}`} id={ID} x={S8.x + (1 - e) * 200} y={fy8(i)} w={S8.w} h={S8.h} color={mix(AMBER, BLUE, b)} lit={mix(AMBER_LIT, BLUE_LIT, b)} glow={b * sp} op={e} />);
    }
    els.push(<g key="s8">{s8Els}</g>);
    els.push(
      <g key="s8l">
        <Label x={1110} y={110} size={30} anchor="end" fill={BLUE_LIT} op={sp * (1 - v(scene.lbl8Out))}>
          spotlights for needles
        </Label>
        <Label x={1110} y={505} size={30} anchor="end" fill={AMBER_LIT} op={fl * (1 - v(scene.lbl8Out))}>
          floodlights for the rest
        </Label>
        <Label x={880} y={110} size={44} fill={INK} weight={700} op={v(scene.ask8)}>
          how few is a few?
        </Label>
      </g>,
    );
  }

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-spot`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={BLUE_LIT} stopOpacity={0.85} />
          <stop offset="100%" stopColor={BLUE_LIT} stopOpacity={0.25} />
        </linearGradient>
        <linearGradient id={`${ID}-flood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={AMBER} stopOpacity={0.45} />
          <stop offset="100%" stopColor={AMBER} stopOpacity={0.12} />
        </linearGradient>
        <linearGradient id={`${ID}-wash`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={AMBER} stopOpacity={0.4} />
          <stop offset="100%" stopColor={AMBER} stopOpacity={0.06} />
        </linearGradient>
        <linearGradient id={`${ID}-beam`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={BLUE_LIT} stopOpacity={0.9} />
          <stop offset="100%" stopColor={BLUE_LIT} stopOpacity={0.3} />
        </linearGradient>
      </defs>
      <Vignette id={ID} />
      {floodEl}
      {rayEls.length > 0 && <g opacity={1}>{rayEls}</g>}
      {coneEl}
      {els}
      {workOp > 0.01 && (
        <g opacity={workOp}>
          <Slab id={ID} x={bs.x} y={bs.y} w={bs.w} h={bs.h} color={BLUE} glow={v(scene.cone) * (1 - blueOff)} />
          <Slab id={ID} x={as.x} y={as.y} w={as.w} h={as.h} color={AMBER} glow={flood} />
          <Label x={bs.x + bs.w / 2} y={bs.y + bs.h / 2 + 10} size={28} fill="#06132c" weight={700} halo={false} op={smooth(pull * 2 - 1)}>
            attention layer
          </Label>
          <Label x={as.x + as.w / 2} y={as.y + as.h / 2 + 10} size={28} fill="#2a1500" weight={700} halo={false} op={smooth(pull * 2 - 1)}>
            linear (recurrent) layer
          </Label>
          <StateCells x={GRID.x} y={GRID.y} cols={4} rows={4} cell={GRID.cell} gap={GRID.gap} values={gridVals} op={clamp01(fold * 3)} />
        </g>
      )}
      {tiles}
      {q > 0.01 && <QueryKey x={qx} y={qy} s={1.1} op={q} />}
      {q > 0.01 && (
        <Label x={1170} y={350} size={26} anchor="end" fill={GOLD_LIT} op={v(scene.askLbl) * p1}>
          which value goes with this key?
        </Label>
      )}
      {ansEls}
      {(rays > 0.01 || flood > 0.01) && (
        <g>
          <Label x={560} y={300} size={40} fill={AMBER_LIT} weight={700} op={flood}>
            floodlight
          </Label>
          <Label x={560} y={250} size={26} fill={SOFT} op={v(scene.rawLbl) * p1}>
            raw overlap, no softmax
          </Label>
        </g>
      )}
      <CanvasLayer state={s} draw={(ctx, st) => drawWaffle(ctx, st.get(scene.waffle), st.get(scene.sortP), clamp01(st.get(scene.waffle) * 4) * (1 - st.get(scene.chartOut)), -400 * smooth(st.get(scene.chartOut)))} />
      <g transform={`translate(${chartShift},0)`} opacity={chartOp}>
        {chartEls}
      </g>
      {sumEls}
      {gridEls}
    </Camera>
  );
}

export const vizScene = () => scene;
