// Hybrid Attention, chapter 4: the same one-in-four block built two ways, and why a smoothed cue helps the attention layer.
import type { ReactNode } from 'react';
import { curveMonotoneX, line } from 'd3';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  BLUE_LIT,
  CastDefs,
  Chip,
  DIM,
  FAINT,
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
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-hybrid-attention-4';

// ── the toy's measured hit rates (plan): 24 keys in 32 dims, 400 trials a point ──
const SIGMAS = [0.2, 0.4, 0.6, 0.8, 1.0, 1.2];
const RAW = [0.99, 0.72, 0.36, 0.24, 0.15, 0.15];
const SMOOTHED = [1.0, 0.99, 0.85, 0.69, 0.5, 0.37];
const DEMO = 2; // sigma 0.6

// four noisy mentions of the cue around the true key (an example), and their mean
const R0 = 120;
const MENTIONS = [
  { x: -0.78, y: -0.42 },
  { x: 0.64, y: -0.72 },
  { x: 0.86, y: 0.38 },
  { x: -0.6, y: 0.8 },
];
const MEAN = { x: MENTIONS.reduce((a, m) => a + m.x, 0) / 4, y: MENTIONS.reduce((a, m) => a + m.y, 0) / 4 };
const CUE = { x: 640, y: 290 };
const STRIP_POS = [2, 6, 10, 13];

// ── layout ─────────────────────────────────────────────────────────────────
const BW = 300;
const BH = 44;
const BP = 72;
const BBOT = 470;
const LEFT_CX = 360;
const RIGHT_CX = 920;
const bY = (i: number) => BBOT - BH - i * BP;
const CX0 = 250;
const CX1 = 1000;
const CYB = 490;
const cxs = (sg: number) => CX0 + ((sg - 0.2) / 1.0) * (CX1 - CX0);
const cys = (r: number) => CYB - r * 320;
const curve = line<[number, number]>()
  .x((d) => d[0])
  .y((d) => d[1])
  .curve(curveMonotoneX);
// Qwen3-Next column
const QX = 440;
const QW = 260;
const QBOT = 510;
const QP = 8.6;
const QH = 6.6;
const qY = (i: number) => QBOT - QH - i * QP;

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
  const block = ch('block');
  tl.tween(block, 1, { at: voice.on(0, 'one') - 0.1, dur: 1.2, ease: ease.move });
  const blockLbl = ch('blockLbl');
  fade(blockLbl, voice.on(0, 'one') + 0.3);
  out(blockLbl, voice.on(0, 'attention#2') - 0.1, 0.4);
  const split = ch('split');
  tl.tween(split, 1, { at: voice.on(0, 'two') - 0.1, dur: 1.3, ease: ease.move });
  const firstLbl = ch('firstLbl');
  fade(firstLbl, voice.on(0, 'attention#2') - 0.1);
  const flip = ch('flip');
  tl.tween(flip, 1, { at: voice.on(0, 'attention#3') - 0.1, dur: 0.9, ease: ease.move });
  const lastLbl = ch('lastLbl');
  fade(lastLbl, voice.on(0, 'attention#3') - 0.05);

  // line 1: the cue is noisy
  const aside = ch('aside');
  tl.tween(aside, 1, { at: voice.on(1, 'guess') - 0.1, dur: 1.2, ease: ease.move });
  const key = ch('key');
  tl.tween(key, 1, { at: voice.on(1, 'retrieval') - 0.1, dur: 0.8, ease: ease.enter });
  const blur = ch('blur');
  tl.tween(blur, 1, { at: voice.on(1, 'rarely') - 0.1, dur: 1.2, ease: ease.move });
  const jitter = ch('jitter');
  tl.tween(jitter, 1, { at: voice.on(1, 'noisy') - 0.1, dur: 0.8, ease: ease.move });
  const strip = ch('strip');
  tl.tween(strip, 1, { at: voice.on(1, 'mentioned') - 0.1, dur: 1.0, ease: ease.move });
  const pull = ch('pull');
  tl.tween(pull, 1, { at: voice.on(1, 'lower') - 0.1, dur: 1.6, ease: ease.move });

  // line 2: average four mentions
  const plane = ch('plane');
  tl.tween(plane, 1, { at: voice.at(2) - 0.2, dur: 1.0, ease: ease.move });
  const avg = ch('avg');
  tl.tween(avg, 1, { at: voice.on(2, 'averaging') - 0.1, dur: 1.8, ease: ease.move });
  const halve = ch('halve');
  tl.tween(halve, 1, { at: voice.on(2, 'cuts') - 0.1, dur: 0.9, ease: ease.move });
  const sumLbl = ch('sumLbl');
  fade(sumLbl, voice.on(2, 'cuts') - 0.1);

  // line 3: the experiment
  const planeOut = ch('planeOut');
  tl.tween(planeOut, 1, { at: voice.at(3) - 0.1, dur: 0.6, ease: ease.move });
  const chart = ch('chart');
  tl.tween(chart, 1, { at: voice.on(3, 'experiment') - 0.2, dur: 0.9, ease: ease.move });
  const pairs = ch('pairs');
  tl.tween(pairs, 1, { at: voice.on(3, 'twenty') - 0.1, dur: 0.9, ease: ease.linear });
  const trialLbl = ch('trialLbl');
  fade(trialLbl, voice.on(3, 'four#2') - 0.1);
  out(trialLbl, voice.on(4, 'moderate') - 0.3, 0.4);
  const dial = ch('dial');
  tl.tween(dial, 1, { at: voice.on(3, 'dial') - 0.1, dur: 1.0, ease: ease.move });
  const rawP = ch('rawP');
  tl.tween(rawP, 1, { at: voice.on(3, 'one') - 0.1, dur: 1.8, ease: ease.linear });
  const smP = ch('smP');
  tl.tween(smP, 1, { at: voice.on(3, 'other') - 0.1, dur: 2.0, ease: ease.linear });

  // line 4: the gap
  const marker = ch('marker');
  tl.tween(marker, 1, { at: voice.on(4, 'moderate') - 0.1, dur: 0.6, ease: ease.enter });
  const curvesOut = ch('curvesOut');
  tl.tween(curvesOut, 1, { at: voice.on(4, 'attention') - 0.2, dur: 0.8, ease: ease.move });
  const barRaw = ch('barRaw');
  tl.tween(barRaw, 1, { at: voice.on(4, 'attention') - 0.1, dur: 0.9, ease: ease.move });
  const n40 = ch('n40');
  fade(n40, voice.on(4, 'thirty') - 0.1);
  const barSm = ch('barSm');
  tl.tween(barSm, 1, { at: voice.on(4, 'smoothed') - 0.1, dur: 1.0, ease: ease.move });
  const sameLbl = ch('sameLbl');
  fade(sameLbl, voice.on(4, 'same') - 0.1);
  const n85 = ch('n85');
  tl.tween(n85, 1, { at: voice.on(4, 'eighty') - 0.1, dur: 0.6, ease: ease.pop });

  // line 5: back to placement
  const back = ch('back');
  tl.tween(back, 1, { at: voice.at(5) + 0.1, dur: 1.3, ease: ease.move });
  const cueL = ch('cueL');
  tl.tween(cueL, 1, { at: voice.on(5, 'layer') - 0.2, dur: 2.6, ease: ease.move });
  const cueR = ch('cueR');
  tl.tween(cueR, 1, { at: voice.on(5, 'later') - 0.1, dur: 3.4, ease: ease.linear });
  const same5 = ch('same5');
  fade(same5, voice.on(5, 'same') - 0.1);

  // line 6: Qwen3-Next
  const qwen = ch('qwen');
  tl.tween(qwen, 1, { at: voice.at(6) - 0.1, dur: 1.8, ease: ease.move });
  const qName = ch('qName');
  fade(qName, voice.at(6) + 0.1);
  const fourth = ch('fourth');
  fade(fourth, voice.on(6, 'first') - 0.1, 1, 0.6);
  const noReason = ch('noReason');
  fade(noReason, voice.on(6, 'no') - 0.1);
  const toyLbl = ch('toyLbl');
  fade(toyLbl, voice.on(6, 'noisy-cue') - 0.1);

  // line 7: ratio, placement, serving
  const l6Out = ch('l6Out');
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.move });
  const ratio = ch('ratio');
  fade(ratio, voice.on(7, 'ratio') - 0.1, 1, 0.6);
  const place = ch('place');
  tl.tween(place, 1, { at: voice.on(7, 'placement') - 0.1, dur: 1.4, ease: ease.move });
  const chip = ch('chip');
  tl.tween(chip, 1, { at: voice.on(7, 'one') - 0.1, dur: 0.8, ease: ease.pop });
  const serve = ch('serve');
  fade(serve, voice.on(7, 'what') - 0.1, 1, 0.6);

  return {
    tl, cam, life, block, blockLbl, split, firstLbl, flip, lastLbl, aside, key, blur, jitter, strip, pull, plane, avg, halve, sumLbl,
    planeOut, chart, pairs, trialLbl, dial, rawP, smP, marker, curvesOut, barRaw, n40, barSm, sameLbl, n85, back, cueL, cueR, same5,
    qwen, qName, fourth, noReason, toyLbl, l6Out, ratio, place, chip, serve,
  };
}
const scene = buildScene();

/** One four-layer block, input at the bottom. blueAt: the attention layer's slot (fractional while it moves). */
function Block({ cx, blueAt, op, lit }: { cx: number; blueAt: number; op: number; lit?: number[] }) {
  if (op <= 0.01) return null;
  const ambers = [0, 1, 2].map((j) => lerp(j + 1, j, clamp01(blueAt - j)));
  const slabs = [...ambers.map((pos, j) => ({ pos, blue: 0, key: `a${j}` })), { pos: blueAt, blue: 1, key: 'b' }].sort((p, q) => q.pos - p.pos);
  return (
    <g opacity={op}>
      {slabs.map((sl) => {
        const l = lit ? lit[Math.round(sl.pos)] ?? 0 : 0;
        return (
          <Slab key={sl.key} id={ID} x={cx - BW / 2} y={BBOT - BH - sl.pos * BP} w={BW} h={BH} d={BH * 0.8} color={sl.blue ? BLUE : mix(AMBER, AMBER_LIT, l * 0.5)} lit={sl.blue ? BLUE_LIT : AMBER_LIT} glow={sl.blue ? 0.5 : l} />
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const els: ReactNode[] = [];
  const top: ReactNode[] = [];

  // ── line 0: six blue slabs become one block of four, then two ──
  const block = v(scene.block);
  const split = v(scene.split);
  const flip = v(scene.flip);
  const aside = v(scene.aside);
  const back = v(scene.back);
  const qwen = v(scene.qwen);
  if (block < 1) {
    const six: ReactNode[] = [];
    for (let k = 5; k >= 0; k--) {
      const u = smooth(clamp01(block * 1.4 - (5 - k) * 0.06));
      const keep = k === 0;
      const rise = smooth(clamp01((life * voice.duration - 0.05 - k * 0.12) / 0.6));
      const W6 = lerp(460, BW, keep ? u : 0);
      const y = lerp(330 - k * 40, bY(0), keep ? u : 0) + (1 - rise) * 40;
      six.push(<Slab key={k} id={ID} x={640 - W6 / 2 + (keep ? 0 : (W6 * u) / 2)} y={y} w={keep ? W6 : W6 * (1 - u)} h={keep ? lerp(28, BH, u) : 28} d={keep ? lerp(22, 35, u) : 22} color={BLUE} glow={0.4} op={rise * (keep ? 1 : 1 - u)} />);
    }
    els.push(<g key="six">{six}</g>);
    els.push(
      <Label key="budget" x={640} y={90} size={32} fill={BLUE_LIT} op={smooth(clamp01((life * voice.duration - 0.45) / 0.4)) * (1 - smooth(clamp01(block * 3)))}>
        a fixed budget of attention layers
      </Label>,
    );
  }
  // the two blocks: positions through the chapter
  const sideScale = lerp(1, 0.55, smooth(aside) * (1 - smooth(back)));
  const chartUp = smooth(v(scene.chart)) * (1 - smooth(back));
  const blocksOp = clamp01(block * 2 - 0.4) * (1 - smooth(clamp01(qwen * 2))) * (1 - chartUp);
  const lx = lerp(lerp(640, LEFT_CX, smooth(split)), 170, smooth(aside) * (1 - smooth(back)));
  const rx = lerp(lerp(640, RIGHT_CX, smooth(split)), 1110, smooth(aside) * (1 - smooth(back)));
  // line 5 cue progress lights the right block's slabs
  const cueL = v(scene.cueL);
  const cueR = v(scene.cueR);
  const rLit = [0, 0, 0, 0];
  if (cueR > 0 && cueR < 1) {
    rLit[0] = bump(clamp01((cueR - 0.15) / 0.4));
  }
  const blocks = (
    <g key="blocks">
      {block > 0 && (
        <g transform={`translate(${lx},${BBOT}) scale(${sideScale}) translate(${-lx},${-BBOT})`}>
          <Block cx={lx} blueAt={0} op={blocksOp} />
        </g>
      )}
      {split > 0 && (
        <g transform={`translate(${rx},${BBOT}) scale(${sideScale}) translate(${-rx},${-BBOT})`}>
          <Block cx={rx} blueAt={3 * smooth(flip)} op={blocksOp * (qwen > 0 ? 1 - smooth(qwen * 3) : 1)} lit={rLit} />
        </g>
      )}
    </g>
  );
  els.push(blocks);
  const nameOp = blocksOp * (1 - smooth(aside) * (1 - smooth(back)));
  els.push(
    <g key="names">
      <Label x={640} y={120} size={30} fill={INK} op={v(scene.blockLbl)}>
        1 attention + 3 recurrent per block
      </Label>
      <Label x={LEFT_CX} y={150} size={32} fill={BLUE_LIT} op={v(scene.firstLbl) * nameOp}>
        attention first
      </Label>
      <Label x={RIGHT_CX} y={150} size={32} fill={BLUE_LIT} op={v(scene.lastLbl) * nameOp}>
        attention last
      </Label>
      <Label x={LEFT_CX} y={BBOT + 40} size={22} fill={DIM} weight={500} op={v(scene.firstLbl) * nameOp}>
        input ↑
      </Label>
      <Label x={RIGHT_CX} y={BBOT + 40} size={22} fill={DIM} weight={500} op={v(scene.lastLbl) * nameOp}>
        input ↑
      </Label>
    </g>,
  );

  // ── line 1: one clean key blurs into four noisy mentions ──
  const keyU = v(scene.key);
  const blur = v(scene.blur);
  const jitter = v(scene.jitter);
  const strip = v(scene.strip);
  const pull = v(scene.pull);
  const plane = v(scene.plane);
  const avg = v(scene.avg);
  const halve = v(scene.halve);
  const planeOut = v(scene.planeOut);
  const cueOp = (1 - smooth(planeOut)) * keyU;
  if (cueOp > 0.01) {
    const c: ReactNode[] = [];
    // the strip of tokens
    const sx0 = 380;
    const sp = 34;
    const sy = 450;
    const stripOp = clamp01(strip * 2) * (1 - smooth(plane));
    if (stripOp > 0.01) {
      for (let k = 0; k < 16; k++) c.push(<rect key={`st${k}`} x={sx0 + k * sp} y={sy - 18} width={26} height={36} rx={5} fill="#1d2740" stroke={FAINT} opacity={stripOp} />);
      c.push(
        <Label key="stl" x={640} y={sy + 58} size={26} fill={SOFT} op={stripOp}>
          it is mentioned a few times
        </Label>,
      );
    }
    // the clean key (before it blurs)
    if (blur < 1) c.push(<QueryKey key="qk" x={CUE.x - 70} y={CUE.y} s={1.6} op={1 - smooth(blur)} />);
    c.push(
      <Label key="qkl" x={CUE.x} y={CUE.y - 70} size={28} fill={GOLD_LIT} op={(1 - smooth(blur)) * keyU}>
        the cue: one clean key
      </Label>,
    );
    // four noisy copies → their positions on the strip → into the plane → averaged
    for (let m = 0; m < 4; m++) {
      const M = MENTIONS[m];
      const wob = Math.sin(life * 700 + m * 2.1) * 6 * (1 - avg);
      const jx = CUE.x + M.x * R0 * 0.55 * smooth(jitter) + wob;
      const jy = CUE.y + M.y * R0 * 0.55 * smooth(jitter) + Math.cos(life * 650 + m) * 6 * (1 - avg);
      const tx = sx0 + STRIP_POS[m] * sp + 13;
      let x = lerp(jx, tx, smooth(strip));
      let y = lerp(jy, sy, smooth(strip));
      // lower layers pull them toward each other
      x = lerp(x, lerp(x, 640, 0.25), smooth(pull));
      y = lerp(y, y - 30, smooth(pull));
      // into the plane
      const px = CUE.x + M.x * R0;
      const py = CUE.y + M.y * R0;
      x = lerp(x, px, smooth(plane));
      y = lerp(y, py, smooth(plane));
      // averaged: everyone moves to the mean
      x = lerp(x, CUE.x + MEAN.x * R0, smooth(avg));
      y = lerp(y, CUE.y + MEAN.y * R0, smooth(avg));
      const r = lerp(22, 15, smooth(blur));
      c.push(<circle key={`mg${m}`} cx={x} cy={y} r={r + 14} fill={GOLD} opacity={0.18 * smooth(blur)} />);
      c.push(<circle key={`m${m}`} cx={x} cy={y} r={r} fill={GOLD} stroke={GOLD_LIT} strokeWidth={2} opacity={smooth(blur) * (avg > 0.98 && m > 0 ? 0 : 1)} />);
    }
    c.push(
      <Label key="nl" x={CUE.x} y={CUE.y - R0 * 0.55 - 50} size={28} fill={GOLD_LIT} op={smooth(jitter) * (1 - smooth(strip))}>
        the cue is noisy
      </Label>,
    );
    // arrows from the right block's lower layers, pulling
    if (pull > 0.01 && pull < 1 + 1e-6 && plane < 1) {
      const ax0 = 1110 - BW * 0.55 * 0.5;
      for (let m = 0; m < 2; m++) {
        const yy = BBOT - (BH * 0.55) / 2 - m * BP * 0.55;
        c.push(<path key={`pa${m}`} d={`M${ax0 - 10},${yy} Q${900},${yy - 40} ${780 - m * 80},${sy - 40}`} fill="none" stroke={AMBER_LIT} strokeWidth={3} strokeDasharray="8 6" opacity={smooth(pull) * (1 - smooth(plane))} />);
      }
      c.push(
        <Label key="pl" x={990} y={250} size={26} fill={AMBER_LIT} op={smooth(pull) * (1 - smooth(plane))}>
          lower layers piece it together
        </Label>,
      );
    }
    // line 2: the plane: true key, noise ring, averaging
    if (plane > 0.01) {
      const ringR = lerp(R0 * 1.15, (R0 * 1.15) / 2, smooth(halve));
      c.push(<circle key="ring" cx={CUE.x} cy={CUE.y} r={ringR} fill={AMBER} fillOpacity={0.05} stroke={AMBER_LIT} strokeWidth={2.5} strokeDasharray="10 7" opacity={plane} />);
      c.push(<path key="cross" d={`M${CUE.x - 14},${CUE.y} h28 M${CUE.x},${CUE.y - 14} v28`} stroke={INK} strokeWidth={2.5} opacity={plane} />);
      c.push(
        <Label key="tk" x={CUE.x + 22} y={CUE.y + 34} size={24} anchor="start" fill={INK} weight={500} op={plane * (1 - smooth(avg))}>
          true key
        </Label>,
      );
      c.push(
        <Label key="noise" x={CUE.x + ringR * 0.72 + 12} y={CUE.y - ringR * 0.72 - 8} size={26} anchor="start" fill={AMBER_LIT} op={plane}>
          noise
        </Label>,
      );
      // an amber slab sweeps across: the recurrent layer averaging
      if (avg > 0.01) {
        const u = smooth(clamp01(avg * 3));
        c.push(<Slab key="avgslab" id={ID} x={CUE.x - 170} y={CUE.y + R0 * 1.3} w={340} h={34} color={AMBER} glow={0.4 + 0.6 * bump(avg)} op={u} />);
        c.push(
          <Label key="avgsl" x={CUE.x} y={CUE.y + R0 * 1.3 + 25} size={22} fill="#2a1500" weight={700} halo={false} op={u}>
            running average
          </Label>,
        );
        for (let m = 0; m < 4; m++) {
          const M = MENTIONS[m];
          c.push(<line key={`al${m}`} x1={CUE.x + M.x * R0} y1={CUE.y + M.y * R0} x2={CUE.x + MEAN.x * R0} y2={CUE.y + MEAN.y * R0} stroke={GOLD} strokeWidth={1.5} strokeDasharray="4 5" opacity={0.6 * u * (1 - smooth(halve))} />);
        }
      }
      c.push(
        <Label key="avl" x={CUE.x} y={CUE.y - R0 * 1.15 - 30} size={28} fill={INK} op={smooth(clamp01(avg * 3))}>
          average of 4 noisy mentions
        </Label>,
      );
      c.push(
        <Label key="sum" x={980} y={CUE.y + 12} size={40} fill={INK} weight={700} op={v(scene.sumLbl)}>
          noise ÷ √4 = noise ÷ 2
        </Label>,
      );
    }
    els.push(<g key="cue" opacity={cueOp}>{c}</g>);
  }

  // ── lines 3-4: the experiment ──
  const chartU = v(scene.chart);
  const chartOp = clamp01(chartU * 2) * (1 - smooth(back));
  if (chartOp > 0.01) {
    const c: ReactNode[] = [];
    const co = 1 - smooth(v(scene.curvesOut));
    c.push(<line key="xa" x1={CX0 - 20} y1={CYB} x2={CX1 + 20} y2={CYB} stroke={SOFT} strokeWidth={2} />);
    c.push(<line key="ya" x1={CX0 - 20} y1={CYB} x2={CX0 - 20} y2={cys(1) - 10} stroke={SOFT} strokeWidth={2} opacity={co} />);
    c.push(
      <Label key="y100" x={CX0 - 32} y={cys(1) + 8} size={22} anchor="end" fill={DIM} weight={500} op={co}>
        100%
      </Label>,
    );
    c.push(
      <Label key="y0" x={CX0 - 32} y={CYB + 8} size={22} anchor="end" fill={DIM} weight={500}>
        0%
      </Label>,
    );
    c.push(
      <Label key="yt" x={CX0 - 10} y={cys(1) - 26} size={24} anchor="start" fill={SOFT} op={co}>
        needle found
      </Label>,
    );
    SIGMAS.forEach((sg, i) =>
      c.push(
        <Label key={`xs${i}`} x={cxs(sg)} y={CYB + 34} size={22} fill={i === DEMO ? INK : DIM} weight={500} op={i === DEMO ? 1 : co}>
          {sg.toFixed(1)}
        </Label>,
      ),
    );
    c.push(
      <Label key="xt" x={CX1 + 20} y={CYB + 70} size={24} anchor="end" fill={SOFT} weight={500} op={co}>
        cue noise →
      </Label>,
    );
    // the stored pairs, above
    const pr = v(scene.pairs);
    for (let k = 0; k < 24; k++) {
      const u = stag(pr, k, 24, 4);
      if (u <= 0) continue;
      c.push(<KVTile key={`p${k}`} x={400 + k * 26} y={64} w={20} h={30} keyFill={k === 7 ? GOLD : mix('#4b5a78', '#7a88a6', hash(k, 4))} valFill={`hsl(${(k * 137.5) % 360},60%,60%)`} op={u * co} glow={k === 7 ? 0.6 : 0} />);
    }
    c.push(
      <Label key="pl" x={386} y={88} size={24} anchor="end" fill={SOFT} op={clamp01(pr * 2) * co}>
        24 stored pairs
      </Label>,
    );
    c.push(
      <Label key="tl" x={CX1 + 20} y={128} size={24} anchor="end" fill={DIM} weight={500} op={v(scene.trialLbl)}>
        an example experiment: 400 trials a point
      </Label>,
    );
    // the dial sweeping the noise
    const dl = v(scene.dial);
    if (dl > 0 && dl < 1) c.push(<line key="dl" x1={cxs(0.2 + dl)} y1={CYB} x2={cxs(0.2 + dl)} y2={cys(1)} stroke={GOLD_LIT} strokeWidth={2} strokeDasharray="5 5" opacity={bump(dl)} />);
    // the two curves
    const curveOf = (arr: number[], p: number, color: string, key: string) => {
      const n = p * (arr.length + 1);
      const pts: [number, number][] = [];
      arr.forEach((r, i) => {
        if (n - i > 0) pts.push([cxs(SIGMAS[i]), cys(r)]);
      });
      if (pts.length > 1) c.push(<path key={`${key}-line`} d={curve(pts) ?? ''} fill="none" stroke={color} strokeWidth={5} opacity={co} />);
      arr.forEach((r, i) => {
        const u = clamp01(n - i);
        if (u <= 0) return;
        const keepDot = i === DEMO ? 1 : co;
        c.push(<circle key={`${key}r${i}`} cx={cxs(SIGMAS[i])} cy={cys(r)} r={10 + 26 * (1 - u)} fill="none" stroke={color} strokeWidth={2} opacity={(1 - u) * 0.8} />);
        c.push(<circle key={`${key}d${i}`} cx={cxs(SIGMAS[i])} cy={cys(r)} r={8} fill={color} stroke="#ffffff" strokeWidth={2} opacity={smooth(u) * keepDot} />);
      });
    };
    const rp = v(scene.rawP);
    const sp = v(scene.smP);
    curveOf(RAW, rp, BLUE_LIT, 'raw');
    curveOf(SMOOTHED, sp, AMBER_LIT, 'sm');
    // pipelines beside the curve ends
    const pipe = (y: number, smoothFirst: boolean, op: number, key: string) => {
      if (op <= 0.01) return;
      const x = CX1 + 40;
      c.push(
        <g key={key} opacity={op * co}>
          <circle cx={x} cy={y} r={8} fill={GOLD} />
          {smoothFirst && <rect x={x + 20} y={y - 9} width={48} height={18} rx={3} fill={AMBER} />}
          <rect x={x + (smoothFirst ? 78 : 20)} y={y - 9} width={48} height={18} rx={3} fill={BLUE} />
        </g>,
      );
    };
    pipe(cys(RAW[5]) + 34, false, clamp01(rp * 6 - 5), 'pr');
    pipe(cys(SMOOTHED[5]) - 40, true, clamp01(sp * 6 - 5), 'ps');
    c.push(
      <Label key="rawl" x={CX1 + 40} y={cys(RAW[5]) + 72} size={28} anchor="start" fill={BLUE_LIT} op={clamp01(rp * 3 - 1.8) * co}>
        raw cue
      </Label>,
    );
    c.push(
      <Label key="sml" x={CX1 + 40} y={cys(SMOOTHED[5]) - 60} size={28} anchor="start" fill={AMBER_LIT} op={clamp01(sp * 3 - 1.8) * co}>
        smoothed first
      </Label>,
    );
    // line 4: the marker and the two bars
    const mk = v(scene.marker);
    if (mk > 0.01) {
      const mx = cxs(0.6);
      c.push(<line key="mk" x1={mx} y1={CYB} x2={mx} y2={cys(1) - 10} stroke={INK} strokeWidth={2} strokeDasharray="6 6" opacity={mk * co} />);
      c.push(
        <Label key="mkl" x={mx} y={cys(1) - 26} size={26} fill={INK} op={mk}>
          noise 0.6 (example)
        </Label>,
      );
      const br = v(scene.barRaw);
      const bs = v(scene.barSm);
      const bw = 110;
      if (br > 0.01) {
        const hgt = RAW[DEMO] * 320 * smooth(br);
        c.push(<rect key="brr" x={mx - bw - 40} y={CYB - hgt} width={bw} height={hgt} rx={6} fill={BLUE} />);
        c.push(<rect key="brrs" x={mx - bw - 40} y={CYB - hgt} width={bw * 0.35} height={hgt} rx={6} fill="#ffffff" opacity={0.1} />);
        c.push(
          <Label key="brl" x={mx - bw / 2 - 40} y={CYB + 70} size={26} fill={BLUE_LIT} op={br}>
            raw cue
          </Label>,
        );
        c.push(
          <Label key="n40" x={mx - bw - 64} y={CYB - hgt + 30} size={56} anchor="end" fill={INK} weight={800} op={v(scene.n40)}>
            36%
          </Label>,
        );
        c.push(
          <Label key="n36" x={mx - bw - 64} y={CYB - hgt + 64} size={22} anchor="end" fill={SOFT} weight={500} op={v(scene.n40)}>
            of 400 trials
          </Label>,
        );
      }
      if (bs > 0.01) {
        const hgt = SMOOTHED[DEMO] * 320 * smooth(bs);
        c.push(<rect key="bsr" x={mx + 40} y={CYB - hgt} width={bw} height={hgt} rx={6} fill={AMBER} />);
        c.push(<rect key="bsrs" x={mx + 40} y={CYB - hgt} width={bw * 0.35} height={hgt} rx={6} fill="#ffffff" opacity={0.12} />);
        c.push(
          <Label key="bsl" x={mx + bw / 2 + 40} y={CYB + 70} size={26} fill={AMBER_LIT} op={bs}>
            smoothed cue
          </Label>,
        );
        c.push(
          <Label key="n85" x={mx + bw + 64} y={cys(SMOOTHED[DEMO]) + 24} size={80} anchor="start" fill={INK} weight={800} op={v(scene.n85)}>
            85%
          </Label>,
        );
      }
      const sl = v(scene.sameLbl);
      if (sl > 0.01)
        c.push(
          <Label key="same" x={mx + bw + 64} y={cys(SMOOTHED[DEMO]) + 70} size={28} anchor="start" fill={SOFT} op={sl}>
            same attention layer
          </Label>,
          <Label key="same2" x={mx + bw + 64} y={cys(SMOOTHED[DEMO]) + 102} size={22} anchor="start" fill={DIM} weight={500} op={sl}>
            the book's own toy
          </Label>,
        );
    }
    els.push(<g key="chart" opacity={chartOp}>{c}</g>);
  }

  // ── line 5: bars over the blocks, the cue entering each ──
  if (back > 0.01 && qwen < 1) {
    const op = smooth(back) * (1 - smooth(clamp01(qwen * 2)));
    const c: ReactNode[] = [];
    const barMax = BW;
    const bars = [
      { cx: LEFT_CX, val: RAW[DEMO], txt: 'raw cue: 36%', color: BLUE, lit: BLUE_LIT },
      { cx: RIGHT_CX, val: SMOOTHED[DEMO], txt: 'cue averaged once: 85%', color: AMBER, lit: AMBER_LIT },
    ];
    bars.forEach((b, i) => {
      const x0 = b.cx - barMax / 2;
      c.push(<rect key={`bt${i}`} x={x0} y={92} width={barMax} height={22} rx={6} fill="#1a2238" />);
      c.push(<rect key={`bf${i}`} x={x0} y={92} width={barMax * b.val * smooth(back)} height={22} rx={6} fill={b.color} />);
      c.push(
        <Label key={`bl${i}`} x={x0} y={76} size={28} anchor="start" fill={b.lit}>
          {b.txt}
        </Label>,
      );
    });
    // left: four noisy dots go straight into layer one, a smeared answer comes out
    const lb = { x: LEFT_CX, y: bY(0) + BH / 2 };
    for (let m = 0; m < 4; m++) {
      const M = MENTIONS[m];
      const u = smooth(clamp01(cueL * 1.6));
      const x = lb.x + M.x * 40;
      const y = lerp(BBOT + 60 + M.y * 14, lb.y, u);
      c.push(<circle key={`lm${m}`} cx={x} cy={y} r={9} fill={GOLD} opacity={1 - clamp01(cueL * 2.2 - 1.2)} />);
    }
    if (cueL > 0.55) {
      const u = smooth(clamp01((cueL - 0.55) / 0.45));
      c.push(<ellipse key="smear" cx={lerp(lb.x + BW / 2, lb.x + BW / 2 + 60, u)} cy={lb.y} rx={26 + 10 * u} ry={14} fill={mix(GREY, TROUBLE, 0.4)} opacity={0.9 * u} />);
      c.push(
        <Label key="smearl" x={lb.x + BW / 2 + 60} y={lb.y + 44} size={24} fill={TROUBLE} op={u}>
          smeared
        </Label>,
      );
    }
    // right: the cue climbs; the first amber layer pulls the four dots into one, which reaches the blue slab clean
    const rb = (k: number) => ({ x: RIGHT_CX, y: bY(k) + BH / 2 });
    const climb = cueR * 3.6; // 0..3.6: slots 0 → 3, plus the exit
    const yAt = climb < 0.2 ? lerp(BBOT + 60, rb(0).y, climb / 0.2) : lerp(rb(0).y, rb(3).y, clamp01((climb - 0.6) / 2.4));
    const merge = smooth(clamp01((climb - 0.2) / 0.5));
    for (let m = 0; m < 4; m++) {
      const M = MENTIONS[m];
      const x = rb(0).x + lerp(M.x * 40, MEAN.x * 40, merge);
      const y = yAt + lerp(M.y * 14, MEAN.y * 14, merge);
      if (climb >= 3.05) continue;
      c.push(<circle key={`rm${m}`} cx={x} cy={y} r={lerp(9, 11, merge)} fill={GOLD} stroke={GOLD_LIT} strokeWidth={merge > 0.9 ? 2 : 0} opacity={cueR > 0 ? (merge > 0.95 && m > 0 ? 0 : 1) : 0} />);
    }
    if (climb > 3.0) {
      const u = smooth(clamp01((climb - 3.0) / 0.5));
      c.push(<circle key="clean" cx={lerp(rb(3).x + BW / 2, rb(3).x + BW / 2 + 60, u)} cy={rb(3).y} r={13} fill={GOLD} stroke={RIGHT} strokeWidth={3} opacity={u} />);
      c.push(
        <Label key="cleanl" x={rb(3).x + BW / 2 + 60} y={rb(3).y + 46} size={24} fill={RIGHT} op={u}>
          clean
        </Label>,
      );
    }
    if (merge > 0.01 && climb < 1.4)
      c.push(
        <Label key="avg1" x={RIGHT_CX + BW / 2 + 40} y={rb(0).y + 9} size={24} anchor="start" fill={AMBER_LIT} op={merge * (1 - clamp01((climb - 1.0) * 3))}>
          averaged
        </Label>,
      );
    c.push(
      <Label key="s1" x={640} y={300} size={30} fill={INK} op={v(scene.same5)}>
        same layer,
      </Label>,
    );
    c.push(
      <Label key="s2" x={640} y={340} size={30} fill={INK} op={v(scene.same5)}>
        same budget
      </Label>,
    );
    c.push(
      <Label key="toy" x={640} y={548} size={22} fill={DIM} weight={500} op={smooth(back)}>
        the book's own toy: one averaging step
      </Label>,
    );
    els.push(<g key="l5" opacity={op}>{c}</g>);
  }

  // ── lines 6-7: Qwen3-Next, 12 × (3 recurrent, then 1 attention) ──
  if (qwen > 0.01) {
    const c: ReactNode[] = [];
    const place = v(scene.place);
    const ratio = v(scene.ratio);
    const fourth = v(scene.fourth);
    for (let i = 47; i >= 0; i--) {
      const u = smooth(clamp01(qwen * 1.25 * (48 + 8) / 48 - i / 48));
      if (u <= 0.01) continue;
      const isB = i % 4 === 3;
      const src = { x: RIGHT_CX - BW / 2, y: bY(i % 4), w: BW, h: BH };
      const dst = { x: QX, y: qY(i), w: QW, h: QH };
      const e = i < 4 ? smooth(qwen * 1.6) : 1;
      const x = i < 4 ? lerp(src.x, dst.x, e) : dst.x;
      const y = i < 4 ? lerp(src.y, dst.y, e) : dst.y - (1 - u) * 30;
      const w = i < 4 ? lerp(src.w, dst.w, e) : dst.w;
      const h = i < 4 ? lerp(src.h, dst.h, e) : dst.h;
      const glow = isB ? (i === 3 ? fourth : 0) + ratio * (0.5 + 0.3 * Math.sin(life * 300 + i)) + (i === 31 ? smooth(place) : 0) : 0;
      c.push(<Slab key={i} id={ID} x={x} y={y} w={w} h={h} d={i < 4 ? lerp(35, 9, e) : 9} color={isB ? BLUE : AMBER} lit={isB ? BLUE_LIT : AMBER_LIT} glow={Math.min(1, glow)} op={i < 4 ? 1 : u} />);
    }
    const l6 = 1 - v(scene.l6Out);
    c.push(
      <Label key="qn" x={QX + QW + 50} y={150} size={32} anchor="start" fill={INK} weight={700} op={v(scene.qName) * l6}>
        Qwen3-Next
      </Label>,
    );
    c.push(
      <Label key="qn2" x={QX + QW + 50} y={190} size={26} anchor="start" fill={SOFT} op={v(scene.qName) * l6}>
        3 DeltaNet, then 1 attention
      </Label>,
    );
    c.push(
      <Label key="qn3" x={QX + QW + 50} y={224} size={26} anchor="start" fill={SOFT} op={v(scene.qName) * l6}>
        repeated 12 times (48 layers)
      </Label>,
    );
    if (fourth > 0.01) {
      const yy = qY(3) + QH / 2;
      c.push(<path key="fa" d={`M${QX - 24},${yy} l-40,0`} stroke={BLUE_LIT} strokeWidth={3} opacity={fourth * l6} />);
      c.push(<path key="fah" d={`M${QX - 24},${yy} l-12,-8 m12,8 l-12,8`} fill="none" stroke={BLUE_LIT} strokeWidth={3} opacity={fourth * l6} />);
      c.push(
        <Label key="fl" x={QX - 76} y={yy - 6} size={28} anchor="end" fill={BLUE_LIT} op={fourth * l6}>
          first attention:
        </Label>,
      );
      c.push(
        <Label key="fl2" x={QX - 76} y={yy + 28} size={28} anchor="end" fill={BLUE_LIT} op={fourth * l6}>
          4th from the bottom
        </Label>,
      );
    }
    c.push(
      <Label key="nr" x={QX + QW + 50} y={330} size={26} anchor="start" fill={INK} op={v(scene.noReason) * l6}>
        no reason is given in the model card
      </Label>,
    );
    c.push(
      <Label key="ty" x={QX + QW + 50} y={366} size={24} anchor="start" fill={DIM} weight={500} op={v(scene.toyLbl) * l6}>
        the noisy-cue story is this book's own toy
      </Label>,
    );
    // line 7
    if (ratio > 0.01) {
      c.push(
        <Label key="r1" x={QX + QW + 50} y={190} size={34} anchor="start" fill={INK} weight={700} op={ratio}>
          ratio: how many
        </Label>,
      );
      c.push(
        <Label key="r2" x={QX + QW + 50} y={230} size={26} anchor="start" fill={BLUE_LIT} op={ratio}>
          12 of 48 layers are attention
        </Label>,
      );
    }
    if (place > 0.01) {
      const yy = lerp(qY(0), qY(31), smooth(place)) + QH / 2;
      c.push(<path key="pp" d={`M${QX - 20},${yy} l-36,0 M${QX - 20},${yy} l-12,-8 M${QX - 20},${yy} l-12,8`} fill="none" stroke={GOLD} strokeWidth={3.5} />);
      c.push(
        <Label key="p1" x={QX + QW + 50} y={310} size={34} anchor="start" fill={INK} weight={700} op={clamp01(place * 2)}>
          placement: where
        </Label>,
      );
    }
    const chipU = v(scene.chip);
    if (chipU > 0.01) {
      c.push(<Chip key="chip" cx={QX + QW + 120} cy={440} s={70 * (0.6 + 0.4 * chipU)} op={clamp01(chipU * 2)} glow={0.6} />);
      c.push(
        <Label key="q" x={QX + QW + 200} y={466} size={72} anchor="start" fill={GOLD} weight={800} op={v(scene.serve)}>
          ?
        </Label>,
      );
      c.push(
        <Label key="sv" x={QX + QW + 50} y={540} size={28} anchor="start" fill={INK} op={v(scene.serve)}>
          what does it save when serving?
        </Label>,
      );
    }
    els.push(<g key="qwen">{c}</g>);
  }

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <Vignette id={ID} />
      {els}
      {top}
    </Camera>
  );
}

export const vizScene = () => scene;
