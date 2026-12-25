// KTransformers, chapter 3: one cross-section of the machine (card | bus | processor). One token crosses one layer, the
// two sides overlap in time, and the layer stacks into DeepSeek-V3's 61.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  CARD,
  CARD_LIT,
  CPU,
  CPU_LIT,
  CastDefs,
  Glow,
  INK,
  Label,
  PoolRing,
  SOFT,
  StageLight,
  TROUBLE,
  Tile,
  TokenDot,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  vis,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'kt-first-token-3';

// ── the cross-section ──
const TOP = 92;
const BOT = 400;
const CZ = { x: 60, w: 460 }; // card zone
const PZ = { x: 760, w: 460 }; // processor zone
const BUS = { x: 520, w: 240, y: 222, h: 48 };
const BUS_Y = BUS.y + BUS.h / 2;
const ATT = { x: 110, y: 148, w: 360, h: 64 };
const ROUTER = { x: 290, y: 254 };
const HOT = [0, 1, 2, 3].map((i) => ({ x: 110 + i * 95, y: 298, w: 75, h: 50 }));
const HOT_LIT = [1, 2];
const COLD = Array.from({ length: 12 }, (_, i) => ({ x: 800 + (i % 4) * 100, y: 150 + Math.floor(i / 4) * 62, w: 80, h: 48 }));
const COLD_LIT = [0, 3, 5, 6, 9, 10];
const RINGS = [830, 935, 1040, 1145].map((x) => ({ x, y: 366 }));
const POOL_OF = [0, 0, 1, 2, 3, 3]; // which pool takes each lit cold expert
// router scores for the six cold answers: an example, drawn as heights, never written as numbers
const WEIGHTS = [0.3, 0.22, 0.16, 0.13, 0.11, 0.08];

// ── the timeline strip ──
const SY = 440;
const SX0 = 200;
const C_END = 540; // the card's own work ends: it waits from here
const SUBMIT = 340; // cold experts handed over
const P_END = 880; // the processor's work ends: sync
const FIN = 70; // the card finishing after the sync
const SEG = (P_END - SUBMIT) / 6;
const HOP = 300;

// ── the tower ──
const LAYERS = 61;
const TW = { x: 430, w: 420, y: 92, pitch: 6 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0: the machine opens into a cross-section
  const boxIn = tl.channel('boxIn', 0);
  tl.tween(boxIn, 1, { at: 0, dur: 0.8, ease: ease.enter });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(0, 'cross-section') - 0.1, dur: 1.4, ease: ease.move });
  const cardZ = tl.channel('cardZ', 0);
  tl.tween(cardZ, 1, { at: voice.on(0, 'graphics'), dur: 0.8, ease: ease.enter });
  const cpuZ = tl.channel('cpuZ', 0);
  tl.tween(cpuZ, 1, { at: voice.on(0, 'processor'), dur: 0.8, ease: ease.enter });
  const bus = tl.channel('bus', 0);
  tl.tween(bus, 1, { at: voice.on(0, 'bus'), dur: 0.9, ease: ease.draw });

  // L1: a token arrives and passes through attention
  const tokIn = tl.channel('tokIn', 0);
  tl.tween(tokIn, 1, { at: voice.on(1, 'token') - 0.1, dur: 0.9, ease: ease.move });
  const att = tl.channel('att', 0);
  tl.tween(att, 1, { at: voice.on(1, 'Attention'), dur: 0.6, ease: ease.enter });
  const through = tl.channel('through', 0);
  tl.tween(through, 1, { at: voice.on(1, 'Attention'), dur: voice.after(1, 'card') - voice.on(1, 'Attention'), ease: ease.move });

  // L2: the router picks eight
  const toRouter = tl.channel('toRouter', 0);
  tl.tween(toRouter, 1, { at: voice.at(2), dur: voice.on(2, 'router') - voice.at(2) + 0.2, ease: ease.move });
  const router = tl.channel('router', 0);
  tl.tween(router, 1, { at: voice.on(2, 'router'), dur: 0.5, ease: ease.pop });
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: voice.on(2, 'eight'), dur: 0.9, ease: ease.enter });
  const hot = tl.channel('hot', 0);
  tl.tween(hot, 1, { at: voice.on(2, 'Two'), dur: 0.6, ease: ease.enter });

  // L3: the activations cross; the weights stay
  const l2Out = tl.channel('l2Out', 0);
  tl.tween(l2Out, 1, { at: voice.at(3) - 0.1, dur: 0.5, ease: ease.enter });
  const packet = tl.channel('packet', 0);
  tl.tween(packet, 1, { at: voice.on(3, 'token'), dur: 1.4, ease: ease.move });
  const pktLbl = tl.channel('pktLbl', 0);
  tl.tween(pktLbl, 1, { at: voice.on(3, 'about') - 0.1, dur: 0.5, ease: ease.enter });
  const blocks = tl.channel('blocks', 0);
  tl.tween(blocks, 1, { at: voice.on(3, 'not the'), dur: 0.8, ease: ease.move });
  const blkLbl = tl.channel('blkLbl', 0);
  tl.tween(blkLbl, 1, { at: voice.on(3, 'megabytes'), dur: 0.5, ease: ease.enter });

  // L4: the wrapper fans out across thread pools
  const l3Out = tl.channel('l3Out', 0);
  tl.tween(l3Out, 1, { at: voice.at(4) - 0.1, dur: 0.5, ease: ease.enter });
  const wrap = tl.channel('wrap', 0);
  tl.tween(wrap, 1, { at: voice.on(4, 'wrapper'), dur: 0.7, ease: ease.move });
  const pools = tl.channel('pools', 0);
  tl.tween(pools, 1, { at: voice.on(4, 'thread'), dur: 1.0, ease: ease.enter });
  const domain = tl.channel('domain', 0);
  tl.tween(domain, 1, { at: voice.on(4, 'one per'), dur: 0.5, ease: ease.enter });

  // L5: both sides compute at once
  const l4Out = tl.channel('l4Out', 0);
  tl.tween(l4Out, 1, { at: voice.at(5) - 0.1, dur: 0.5, ease: ease.enter });
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: voice.on(5, 'both'), dur: 0.5, ease: ease.enter });
  const sx = tl.channel('sx', SX0);
  tl.tween(sx, SUBMIT, { at: voice.on(5, 'both'), dur: voice.on(5, 'hands') - voice.on(5, 'both'), ease: ease.linear });
  tl.tween(sx, C_END + 100, { at: voice.on(5, 'hands'), dur: voice.after(5, 'working') - voice.on(5, 'hands'), ease: ease.linear });
  tl.tween(sx, P_END, { at: voice.after(5, 'working'), dur: voice.after(5, 'result') - voice.after(5, 'working'), ease: ease.linear });
  tl.tween(sx, P_END + FIN, { at: voice.after(5, 'result'), dur: 0.6, ease: ease.linear });
  const submit = tl.channel('submit', 0);
  tl.tween(submit, 1, { at: voice.on(5, 'hands'), dur: 0.5, ease: ease.pop });
  const waits = tl.channel('waits', 0);
  tl.tween(waits, 1, { at: voice.on(5, 'waits'), dur: 0.5, ease: ease.enter });

  // L6: weighted, summed, sent back
  const stripOut = tl.channel('stripOut', 0);
  tl.tween(stripOut, 1, { at: voice.at(6) - 0.1, dur: 0.5, ease: ease.enter });
  const answers = tl.channel('answers', 0);
  tl.tween(answers, 1, { at: voice.on(6, 'processor'), dur: 0.8, ease: ease.enter });
  const weigh = tl.channel('weigh', 0);
  tl.tween(weigh, 1, { at: voice.on(6, 'weights'), dur: voice.after(6, 'score') - voice.on(6, 'weights'), ease: ease.move });
  const sum = tl.channel('sum', 0);
  tl.tween(sum, 1, { at: voice.on(6, 'adds'), dur: 0.9, ease: ease.move });
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: voice.on(6, 'one summed') - 0.1, dur: 1.3, ease: ease.move });

  // L7: the deferral switch
  const l6Out = tl.channel('l6Out', 0);
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.enter });
  const sw = tl.channel('sw', 0);
  tl.tween(sw, 1, { at: voice.on(7, 'flag'), dur: 0.6, ease: ease.enter });
  const off = tl.channel('off', 0);
  tl.tween(off, 1, { at: voice.on(7, 'off'), dur: 0.5, ease: ease.enter });
  const strip7 = tl.channel('strip7', 0);
  tl.tween(strip7, 1, { at: voice.on(7, 'off'), dur: 0.6, ease: ease.enter });
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: voice.on(7, 'lets'), dur: 0.4, ease: ease.move });
  const pale = tl.channel('pale', 0);
  tl.tween(pale, 1, { at: voice.on(7, 'couple'), dur: 0.6, ease: ease.enter });
  const hop = tl.channel('hop', 0);
  tl.tween(hop, 1, { at: voice.on(7, 'step late') - 0.1, dur: 1.0, ease: ease.move });
  const warn = tl.channel('warn', 0);
  tl.tween(warn, 1, { at: voice.on(7, 'pipeline'), dur: 0.5, ease: ease.pop });

  // L8: every layer
  const l7Out = tl.channel('l7Out', 0);
  tl.tween(l7Out, 1, { at: voice.after(7, 'book') + 0.1, dur: 0.6, ease: ease.enter });
  const stack = tl.channel('stack', 0);
  tl.tween(stack, 1, { at: voice.on(8, 'stack') - 0.1, dur: 1.3, ease: ease.move });
  const count = tl.channel('count', 0);
  tl.tween(count, LAYERS, { at: voice.on(8, 'sixty'), dur: voice.after(8, 'one') - voice.on(8, 'sixty'), ease: ease.enter });
  const moe = tl.channel('moe', 0);
  tl.tween(moe, 1, { at: voice.on(8, 'fifty'), dur: 0.8, ease: ease.enter });
  const fall = tl.channel('fall', 0);
  tl.tween(fall, 1, { at: voice.on(8, 'falls'), dur: voice.on(8, 'next') - voice.on(8, 'falls'), ease: ease.linear });
  const word = tl.channel('word', 0);
  tl.tween(word, 1, { at: voice.on(8, 'next'), dur: 0.5, ease: ease.pop });

  // L9: back to the circuit, which keeps running
  const unstack = tl.channel('unstack', 0);
  tl.tween(unstack, 1, { at: voice.at(9), dur: 1.2, ease: ease.move });
  const home = tl.channel('home', 0);
  tl.tween(home, 1, { at: voice.at(9) + 0.3, dur: 0.6, ease: ease.enter });
  const travel = tl.channel('travel', 0);
  tl.tween(travel, 1, { at: voice.on(9, 'activations'), dur: 0.5, ease: ease.enter });
  const busy = tl.channel('busy', 0);
  tl.tween(busy, 1, { at: voice.on(9, 'both'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, boxIn, open, cardZ, cpuZ, bus, tokIn, att, through, toRouter, router, pick, hot, l2Out, packet, pktLbl, blocks,
    blkLbl, l3Out, wrap, pools, domain, l4Out, strip, sx, submit, waits, stripOut, answers, weigh, sum, back, l6Out, sw, off,
    strip7, flip, pale, hop, warn, l7Out, stack, count, moe, fall, word, unstack, home, travel, busy,
  };
}
const scene = buildScene();

const center = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** a small square packet: what crosses the bus */
function Packet({ x, y, s = 16, color = '#ffffff', opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={s * 1.6} fill={`url(#${UID}-gToken)`} />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={3} fill={color} />
    </g>
  );
}

/** The timeline strip: the card's work on top, the processor's below, time to the right. */
function Strip({ op, sx, submit, waits, defer, hop, pale, life }: { op: number; sx: number; submit: number; waits: number; defer: number; hop: number; pale: number; life: number }) {
  if (op <= 0.01) return null;
  const cy = SY + 2;
  const py = SY + 34;
  const h = 22;
  const syncX = lerp(P_END, P_END - 2 * SEG, hop);
  const cardA = Math.min(sx, C_END);
  const finA = sx > P_END ? Math.min(sx, P_END + FIN) - P_END : 0;
  const finX = defer > 0 ? syncX : P_END;
  const segs: ReactNode[] = [];
  for (let k = 0; k < 6; k++) {
    const x0 = SUBMIT + k * SEG;
    const x1 = Math.min(sx, x0 + SEG);
    if (x1 <= x0) continue;
    const late = k >= 4 && defer > 0;
    const dx = late ? HOP * hop : 0;
    segs.push(
      <rect key={k} x={x0 + dx + 1} y={py} width={x1 - x0 - 2} height={h} rx={4} fill={late ? mix(CPU, '#5a4a30', pale) : CPU} stroke={late && pale > 0 ? CPU_LIT : 'none'} strokeDasharray="5 4" opacity={late ? lerp(1, 0.75, pale) : 1} />,
    );
  }
  return (
    <g opacity={op}>
      <Label x={SX0 - 14} y={cy + 18} text="card busy" size={20} color={CARD_LIT} anchor="end" />
      <Label x={SX0 - 14} y={py + 18} text="processor busy" size={20} color={CPU_LIT} anchor="end" />
      <line x1={SX0} x2={1190} y1={py + h + 8} y2={py + h + 8} stroke="#5d7fa8" strokeOpacity={0.35} />
      {/* the card */}
      <rect x={SX0} y={cy} width={Math.max(0, cardA - SX0)} height={h} rx={4} fill={CARD} />
      {sx > C_END && <rect x={C_END} y={cy + h / 2 - 1.5} width={Math.max(0, Math.min(sx, finX) - C_END)} height={3} fill={CARD_LIT} opacity={0.55} />}
      {finA > 0 && <rect x={finX} y={cy} width={finA} height={h} rx={4} fill={CARD} />}
      {/* the processor */}
      {segs}
      {/* submit and sync */}
      {submit > 0 && (
        <g opacity={submit}>
          <line x1={SUBMIT} x2={SUBMIT} y1={cy - 6} y2={py + h + 4} stroke="#ffffff" strokeWidth={2} />
          <path d={`M ${SUBMIT - 7} ${py - 10} L ${SUBMIT + 7} ${py - 10} L ${SUBMIT} ${py - 2} Z`} fill="#ffffff" />
        </g>
      )}
      {waits > 0 && (
        <g opacity={waits}>
          <rect x={C_END} y={cy - 3} width={syncX - C_END} height={h + 6} rx={5} fill="none" stroke={CARD_LIT} strokeDasharray="4 4" strokeWidth={1.5} opacity={0.8 + 0.2 * Math.sin(life * 4)} />
          <line x1={syncX} x2={syncX} y1={cy - 6} y2={py + h + 4} stroke="#ffffff" strokeWidth={2} />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const open = g(S.open);
  const cardZ = g(S.cardZ);
  const cpuZ = g(S.cpuZ);
  const busK = g(S.bus);
  const l2Out = g(S.l2Out);
  const l3Out = g(S.l3Out);
  const l4Out = g(S.l4Out);
  const l6Out = g(S.l6Out);
  const l7Out = g(S.l7Out);
  const stack = g(S.stack);
  const unstack = g(S.unstack);
  const tower = stack * (1 - unstack); // 1 while the tower stands
  const xsec = 1 - smooth(tower, 0.35, 0.8);

  // the cross-section shrinks into the tower's top slab and grows back out
  const e = smooth(tower, 0, 0.7);
  const k = lerp(1, TW.w / 1160, e);
  const midY = (TOP + BOT) / 2;
  const cyp = lerp(midY, TW.y + ((BOT - TOP) * TW.w) / 1160 / 2, e);
  const xform = `translate(640 ${cyp}) scale(${k}) translate(-640 ${-midY})`;

  // zones slide apart as the machine opens
  const gapHalf = lerp(0, 1, open);
  const czX = lerp(CZ.x + 120 * (1 - gapHalf), CZ.x, gapHalf);

  // token path
  const tokIn = g(S.tokIn);
  const through = g(S.through);
  const toRouter = g(S.toRouter);
  const A = center(ATT);
  let tokX = A.x;
  let tokY = lerp(40, ATT.y - 22, tokIn);
  if (through > 0) tokY = lerp(ATT.y - 22, ATT.y + ATT.h + 16, through);
  if (toRouter > 0) tokY = lerp(ATT.y + ATT.h + 16, ROUTER.y, toRouter);
  const tokOn = tokIn > 0 ? 1 - l2Out : 0;
  const tokBright = 1 + 0.4 * through;

  const pick = g(S.pick);
  const hotK = g(S.hot);
  const blocks = g(S.blocks);
  const home = g(S.home);

  // which tiles are lit: from the router's pick until the summed result has gone back
  const litK = pick * (1 - smooth(g(S.back), 0.8, 1)) + home;

  // ── the router's lines ──
  const lines: ReactNode[] = [];
  if (pick > 0 && l2Out < 1) {
    HOT_LIT.forEach((i, n) => {
      const t = center(HOT[i]);
      const a = clamp01(pick * 2 - n * 0.1);
      lines.push(<line key={`h${i}`} x1={ROUTER.x} y1={ROUTER.y + 18} x2={lerp(ROUTER.x, t.x, a)} y2={lerp(ROUTER.y + 18, HOT[i].y, a)} stroke={CARD_LIT} strokeWidth={2.5} opacity={1 - l2Out} />);
    });
    COLD_LIT.forEach((i, n) => {
      const t = center(COLD[i]);
      const a = clamp01(pick * 2 - 0.2 - n * 0.08);
      const pts = [
        [ROUTER.x + 20, ROUTER.y],
        [BUS.x, BUS_Y - 14 + n * 5.6],
        [BUS.x + BUS.w, BUS_Y - 14 + n * 5.6],
        [t.x, t.y],
      ];
      // draw the polyline up to progress a
      const segL = [0, 1, 2].map((j) => Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]));
      const total = segL[0] + segL[1] + segL[2];
      let left = a * total;
      let d = `M ${pts[0][0]} ${pts[0][1]}`;
      for (let j = 0; j < 3 && left > 0; j++) {
        const f = Math.min(1, left / segL[j]);
        d += ` L ${lerp(pts[j][0], pts[j + 1][0], f)} ${lerp(pts[j][1], pts[j + 1][1], f)}`;
        left -= segL[j];
      }
      lines.push(<path key={`c${i}`} d={d} fill="none" stroke={CPU_LIT} strokeWidth={2} opacity={0.85 * (1 - l2Out)} />);
    });
  }

  // ── the packet crossing the bus ──
  const packet = g(S.packet);
  const pktX = packet < 0.25 ? lerp(ROUTER.x + 20, BUS.x, packet / 0.25) : lerp(BUS.x, PZ.x + 30, (packet - 0.25) / 0.75);
  const pktY = packet < 0.25 ? lerp(ROUTER.y, BUS_Y, packet / 0.25) : BUS_Y;

  // ── pools and answers ──
  const pools = g(S.pools) * (1 - g(S.answers));
  const answers = g(S.answers);
  const weigh = g(S.weigh);
  const sum = g(S.sum);
  const back = g(S.back);
  const ansNodes: ReactNode[] = [];
  if (answers > 0 && back < 1) {
    let stackY = 386;
    WEIGHTS.forEach((w, n) => {
      const h = lerp(40, 150 * w, weigh);
      const x0 = 815 + n * 64;
      const sx = lerp(x0, 800, sum);
      const sy = lerp(386 - h, stackY - h, sum);
      stackY -= h * sum;
      const op = clamp01(answers * 1.5 - n * 0.08) * (1 - smooth(back, 0, 0.25));
      ansNodes.push(<rect key={n} x={sx} y={sy} width={34} height={h} rx={3} fill={CPU_LIT} stroke={CPU} strokeWidth={1.5} opacity={op} />);
    });
  }
  // the summed result crossing back
  const retX = back < 0.3 ? lerp(817, BUS.x + BUS.w, smooth(back, 0.1, 0.3)) : lerp(BUS.x + BUS.w, CZ.x + CZ.w - 40, smooth(back, 0.3, 1));
  const retY = back < 0.3 ? lerp(330, BUS_Y, smooth(back, 0.1, 0.3)) : BUS_Y;

  // ── the deferral switch ──
  const sw = g(S.sw) * (1 - l7Out);
  const flip = g(S.flip);

  // ── strip ──
  const strip5 = g(S.strip) * (1 - g(S.stripOut));
  const strip7 = g(S.strip7) * (1 - l7Out);
  const strip9 = g(S.busy);
  const stripOp = Math.max(strip5, strip7, strip9);
  const sxNow = strip5 > 0.01 ? g(S.sx) : P_END + FIN;

  const zoneIn = g(S.boxIn);

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={640} y={260} rx={760} ry={420} />

      <g transform={xform} opacity={xsec}>
        {/* ── the two neighbourhoods ── */}
        <g opacity={zoneIn}>
          {/* card */}
          <rect x={czX + 8} y={TOP + 10} width={CZ.w} height={BOT - TOP} rx={22} fill="#000" opacity={0.4} />
          <rect x={czX} y={TOP} width={CZ.w} height={BOT - TOP} rx={22} fill={cardZ > 0 ? `url(#${UID}-zoneCard)` : '#141b28'} />
          <rect x={czX} y={TOP} width={CZ.w} height={BOT - TOP} rx={22} fill="none" stroke={mix('#4b5a70', CARD, cardZ)} strokeWidth={2.5} />
          <rect x={czX + 20} y={TOP + 2} width={CZ.w - 40} height={2} fill={CARD_LIT} opacity={0.4 * cardZ} />
          {/* processor */}
          <rect x={PZ.x + 120 * (1 - gapHalf) + 8} y={TOP + 10} width={PZ.w} height={BOT - TOP} rx={22} fill="#000" opacity={0.4} />
          <rect x={PZ.x - 120 * (1 - gapHalf)} y={TOP} width={PZ.w} height={BOT - TOP} rx={22} fill={cpuZ > 0 ? `url(#${UID}-zoneCpu)` : '#141b28'} />
          <rect x={PZ.x - 120 * (1 - gapHalf)} y={TOP} width={PZ.w} height={BOT - TOP} rx={22} fill="none" stroke={mix('#4b5a70', CPU, cpuZ)} strokeWidth={2.5} />
          <rect x={PZ.x + 20 - 120 * (1 - gapHalf)} y={TOP + 2} width={PZ.w - 40} height={2} fill={CPU_LIT} opacity={0.4 * cpuZ} />
        </g>
        <Glow uid={UID} kind="gCard" x={CZ.x + CZ.w / 2} y={(TOP + BOT) / 2} r={300} opacity={0.25 * cardZ * (0.8 + 0.2 * Math.sin(life * 1.3))} />
        <Glow uid={UID} kind="gCpu" x={PZ.x + PZ.w / 2} y={(TOP + BOT) / 2} r={300} opacity={0.22 * cpuZ * (0.8 + 0.2 * Math.sin(life * 1.1 + 1))} />
        <Label x={CZ.x + 26} y={TOP + 38} text="card" size={30} color={CARD_LIT} anchor="start" weight={800} opacity={cardZ} />
        <Label x={PZ.x + 26} y={TOP + 38} text="processor" size={30} color={CPU_LIT} anchor="start" weight={800} opacity={cpuZ} />

        {/* ── the bus ── */}
        {busK > 0.01 && (
          <g>
            <rect x={BUS.x - 4} y={BUS.y} width={(BUS.w + 8) * busK} height={BUS.h} fill="#101827" stroke="#7b8ba3" strokeWidth={1.5} />
            {Array.from({ length: 5 }, (_, i) => {
              const y = BUS.y + 8 + i * 8;
              const off = (life * 40 + i * 13) % 24;
              return <line key={i} x1={BUS.x} x2={BUS.x + BUS.w * busK} y1={y} y2={y} stroke="#9fb3cf" strokeOpacity={0.35} strokeDasharray="12 12" strokeDashoffset={-off} />;
            })}
            <Label x={BUS.x + BUS.w / 2} y={BUS.y - 14} text="bus" size={28} color={INK} opacity={busK} weight={700} />
          </g>
        )}

        {/* ── the card's residents ── */}
        {g(S.att) > 0.01 && (
          <g opacity={g(S.att)}>
            <rect x={ATT.x} y={ATT.y} width={ATT.w} height={ATT.h} rx={10} fill={mix('#1e4b7f', CARD, 0.35 + 0.5 * bump(through))} stroke={CARD_LIT} strokeWidth={2} />
            <rect x={ATT.x + 8} y={ATT.y + 4} width={ATT.w - 16} height={3} rx={1.5} fill="#fff" opacity={0.25} />
            <Label x={A.x} y={A.y + 10} text="attention" size={28} weight={700} halo={false} />
          </g>
        )}
        <Label x={ATT.x + ATT.w + 20} y={ATT.y - 12} text="attention: on the card" size={26} color={CARD_LIT} anchor="end" opacity={vis(smooth(through, 0.6, 1), l2Out)} />
        {HOT.map((t, i) => (
          <Tile key={i} {...t} color={CARD} lit={HOT_LIT.includes(i) ? litK : 0} opacity={cardZ} />
        ))}
        <Label x={CZ.x + CZ.w / 2} y={HOT[0].y + HOT[0].h + 36} text="hot experts" size={24} color={CARD_LIT} opacity={cardZ * (1 - smooth(tower, 0, 0.3))} weight={600} />
        {g(S.router) > 0.01 && (
          <g opacity={g(S.router)}>
            <rect x={ROUTER.x - 18} y={ROUTER.y - 18} width={36} height={36} rx={5} transform={`rotate(45 ${ROUTER.x} ${ROUTER.y})`} fill="#16233a" stroke={CARD_LIT} strokeWidth={2.5} />
            <Label x={ROUTER.x - 34} y={ROUTER.y + 9} text="router" size={26} anchor="end" />
          </g>
        )}

        {/* ── the processor's residents ── */}
        {COLD.map((t, i) => {
          const lit = COLD_LIT.includes(i) ? litK : 0;
          const depth = COLD_LIT.includes(i) ? 12 * Math.max(blocks, home) : 0;
          return (
            <g key={i}>
              {depth > 0.5 && <path d={`M ${t.x} ${t.y} l ${depth} ${-depth} h ${t.w} v ${t.h} l ${-depth} ${depth} Z`} fill="#6b4718" stroke={CPU} strokeWidth={1} opacity={cpuZ} />}
              <Tile {...t} color={CPU} lit={lit} opacity={cpuZ} />
            </g>
          );
        })}
        <Label x={PZ.x + PZ.w / 2} y={HOT[0].y + HOT[0].h + 36} text="cold experts" size={24} color={CPU_LIT} opacity={cpuZ * (1 - g(S.wrap))} weight={600} />

        {/* L4: the wrapper and its pools */}
        {g(S.wrap) > 0.01 && (
          <g opacity={g(S.wrap) * (1 - l4Out)}>
            <rect x={788} y={140} width={404} height={194} rx={12} fill="none" stroke={CPU_LIT} strokeWidth={2.5} strokeDasharray="10 6" />
            <text x={1192} y={130} textAnchor="end" fontFamily={mono} fontSize={24} fontWeight={700} fill={CPU_LIT} style={{ stroke: '#0a0e1a', strokeWidth: 4, paintOrder: 'stroke' }}>
              KTMoEWrapper
            </text>
          </g>
        )}
        {pools > 0.01 &&
          RINGS.map((r, i) => (
            <PoolRing key={i} x={r.x} y={r.y} r={lerp(6, 20, clamp01(pools * 1.4 - i * 0.12))} turn={life * 1.2 + i} opacity={clamp01(pools * 1.4 - i * 0.12)} glow={0.6} />
          ))}
        {pools > 0.01 &&
          COLD_LIT.map((ci, n) => {
            const t = center(COLD[ci]);
            const r = RINGS[POOL_OF[n]];
            const a = clamp01(pools * 1.6 - 0.3 - n * 0.05) * (1 - l4Out);
            return <line key={n} x1={t.x} y1={t.y + 24} x2={lerp(t.x, r.x, a)} y2={lerp(t.y + 24, r.y - 20, a)} stroke={CPU_LIT} strokeWidth={1.5} opacity={0.7 * a} />;
          })}

        {lines}
        {ansNodes}

        {/* the token */}
        <TokenDot uid={UID} x={tokX} y={tokY} r={9 * tokBright} opacity={tokOn} />
        {/* the activations crossing the bus */}
        <Packet x={pktX} y={pktY} s={14} opacity={packet > 0 ? 1 - l3Out : 0} />
        {/* the one summed result going back */}
        <Packet x={retX} y={retY} s={16} color={CPU_LIT} opacity={back > 0.1 ? 1 - smooth(back, 0.92, 1) : 0} />

        {/* L7: the switch on the bus */}
        {sw > 0.01 && (
          <g opacity={sw}>
            <rect x={BUS.x + BUS.w / 2 - 34} y={BUS.y + BUS.h + 22} width={68} height={34} rx={17} fill={mix('#1b2230', '#4a3410', flip)} stroke={mix('#8da2be', '#fbbf24', flip)} strokeWidth={2.5} />
            <circle cx={BUS.x + BUS.w / 2 - 17 + 34 * flip} cy={BUS.y + BUS.h + 39} r={12} fill={mix('#8da2be', '#fbbf24', flip)} />
            <Label x={BUS.x + BUS.w / 2} y={BUS.y + BUS.h + 92} text={flip < 0.5 ? 'default 0 = off' : 'on'} size={24} color={flip < 0.5 ? SOFT : '#fbbf24'} opacity={g(S.off)} weight={700} />
          </g>
        )}

        {/* L9: activations keep travelling */}
        {g(S.travel) > 0.01 && (
          <Packet
            x={lerp(BUS.x - 40, PZ.x + 40, (() => {
              const p = (life * 0.5) % 1;
              return smooth(p < 0.5 ? p * 2 : 2 - p * 2, 0.05, 0.95);
            })())}
            y={BUS_Y}
            s={14}
            opacity={g(S.travel)}
          />
        )}
      </g>

      {/* ── words under and over the cross-section ── */}
      <Label x={640} y={448} text="an example: 2 hot + 6 cold" size={28} opacity={vis(hotK, l2Out)} weight={700} />
      <g opacity={1 - l3Out}>
        <g opacity={g(S.pktLbl)}>
          <rect x={286} y={436} width={14} height={14} rx={3} fill="#ffffff" />
          <Label x={314} y={450} text="token: 7,168 numbers, about 14 KB if 16-bit" size={26} anchor="start" />
        </g>
        <g opacity={g(S.blkLbl)}>
          <path d="M 286 478 l 6 -6 h 14 v 14 l -6 6 h -14 Z" fill={CPU} />
          <Label x={314} y={492} text="one expert: about 44 MB at 1 byte per weight" size={26} anchor="start" color={CPU_LIT} />
        </g>
      </g>
      <Label x={990} y={448} text="one thread pool per memory domain" size={26} color={CPU_LIT} opacity={vis(g(S.domain), l4Out)} weight={700} />
      <Label x={990} y={480} text="four pools: an example" size={22} color={SOFT} opacity={vis(g(S.domain), l4Out)} weight={500} />

      <Strip op={stripOp * (1 - tower)} sx={sxNow} submit={strip5 > 0.01 ? g(S.submit) : 1} waits={strip5 > 0.01 ? g(S.waits) : 1} defer={strip7 > 0.01 ? 1 : 0} hop={strip7 > 0.01 ? g(S.hop) : 0} pale={strip7 > 0.01 ? g(S.pale) : 0} life={life} />
      <Label x={SUBMIT - 10} y={SY - 14} text="submit: does not block" size={24} anchor="end" opacity={vis(g(S.submit), g(S.stripOut))} />
      <Label x={(C_END + P_END) / 2 + 20} y={SY - 14} text="sync: waits for the result" size={24} color={CARD_LIT} opacity={vis(g(S.waits), g(S.stripOut))} />

      <Label x={990} y={448} text="weighted on the processor" size={26} color={CPU_LIT} opacity={vis(smooth(weigh, 0.3, 1), l6Out)} weight={700} />
      <Label x={290} y={448} text="one summed result to the card" size={26} color={INK} opacity={vis(smooth(back, 0.2, 0.6), l6Out)} weight={700} />

      <text x={640} y={64} textAnchor="middle" fontFamily={mono} fontSize={26} fontWeight={700} fill="#fbbf24" opacity={sw} style={{ stroke: '#0a0e1a', strokeWidth: 4, paintOrder: 'stroke' }}>
        --kt-max-deferred-experts-per-token
      </text>
      {g(S.warn) > 0.01 && (
        <g opacity={g(S.warn) * (1 - l7Out)}>
          <rect x={890} y={SY - 33} width={300} height={30} rx={15} fill="#2a0f16" stroke={TROUBLE} strokeWidth={2} />
          <Label x={1040} y={SY - 11} text="trades accuracy for latency" size={22} color={TROUBLE} weight={700} halo={false} />
        </g>
      )}

      {/* ── the tower ── */}
      {tower > 0.01 && <Tower tower={tower} count={g(S.count)} moe={g(S.moe)} fall={g(S.fall)} word={g(S.word)} life={life} />}

      {/* L9 words */}
      <Label x={990} y={62} text="weights stay home" size={28} color={CPU_LIT} opacity={home} weight={700} />
      <Label x={640} y={62} text="activations travel" size={28} color={INK} opacity={g(S.travel)} weight={700} />
      <Label x={640} y={SY - 14} text="the two sides overlap" size={26} color={INK} opacity={strip9} weight={700} />
    </g>
  );
}

function Tower({ tower, count, moe, fall, word, life }: { tower: number; count: number; moe: number; fall: number; word: number; life: number }) {
  const slabs: ReactNode[] = [];
  const shown = Math.max(1, count);
  const blueW = TW.w * 0.4;
  const gap = TW.w * 0.1;
  for (let i = 0; i < LAYERS; i++) {
    const a = clamp01(shown - i) * smooth(tower, 0.3, 0.7);
    if (a <= 0.01) continue;
    const y = TW.y + i * TW.pitch;
    const dense = i < 3;
    const glow = dense ? 0 : moe;
    const sh = 0.85 + 0.15 * Math.sin(life * 2 + i * 0.4);
    slabs.push(
      <g key={i} opacity={a}>
        {dense ? (
          <rect x={TW.x} y={y} width={TW.w} height={TW.pitch - 1.0} rx={1.5} fill={mix('#7b8ba3', '#e8eef7', moe)} />
        ) : (
          <>
            <rect x={TW.x} y={y} width={blueW} height={TW.pitch - 1.4} rx={1.5} fill={mix('#2b4766', CARD, 0.4 + 0.6 * glow)} opacity={sh} />
            <rect x={TW.x + blueW} y={y + TW.pitch / 2 - 1.2} width={gap} height={1.6} fill="#9fb3cf" opacity={0.5} />
            <rect x={TW.x + blueW + gap} y={y} width={TW.w - blueW - gap} height={TW.pitch - 1.4} rx={1.5} fill={mix('#5a4020', CPU, 0.4 + 0.6 * glow)} opacity={sh} />
          </>
        )}
      </g>,
    );
  }
  const bottom = TW.y + LAYERS * TW.pitch;
  const fy = lerp(TW.y - 30, bottom + 18, fall);
  return (
    <g>
      <Glow uid={UID} kind="gCard" x={TW.x + TW.w * 0.2} y={TW.y + 190} r={260} opacity={0.3 * moe} />
      <Glow uid={UID} kind="gCpu" x={TW.x + TW.w * 0.75} y={TW.y + 190} r={260} opacity={0.3 * moe} />
      {slabs}
      <g opacity={smooth(count, 0.5, 3)}>
        <text x={300} y={290} textAnchor="middle" fontSize={120} fontWeight={800} fill={INK}>
          {Math.round(count)}
        </text>
        <Label x={300} y={334} text="layers" size={34} color={SOFT} />
      </g>
      <path d={`M ${TW.x + TW.w + 6} ${TW.y} h 8 v ${3 * TW.pitch - 1} h -8`} fill="none" stroke="#e8eef7" strokeWidth={2} opacity={moe} />
      <Label x={TW.x + TW.w + 26} y={TW.y + 16} text="3 dense" size={28} color="#e8eef7" anchor="start" opacity={moe} weight={700} />
      <Label x={TW.x + TW.w + 26} y={TW.y + 200} text="58 with routed experts" size={28} color={INK} anchor="start" opacity={moe} weight={700} />
      {fall > 0 && fall < 1 && (
        <g>
          <circle cx={640} cy={fy} r={36} fill={`url(#${UID}-gToken)`} />
          <circle cx={640} cy={fy} r={9} fill="#fff" />
        </g>
      )}
      {word > 0.01 && (
        <g opacity={word}>
          <rect x={640 - 90} y={bottom + 18} width={180} height={50} rx={25} fill="#ffffff" />
          <Label x={640} y={bottom + 52} text="next word" size={28} color="#0a0e1a" weight={800} halo={false} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
