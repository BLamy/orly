// Training T-Rex, chapter 1: one block of weights too big for a chip cracks into 128 chips, which regroup into
// four pipeline stages of 32 lanes, carry a micro-batch, hold 32 model copies, and show the pipeline bubble.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import { C, Card, Chip, ChipDefs, Glow, T, braceH, braceV, clamp01, fmt, lerp, popS, seg, smooth, stag } from './cast';

const voice = voiceTrack(recording);
const ID = 'slai-t-rex-1';

// ------------------------------------------------------------------ geometry
type Box = { x: number; y: number; w: number; h: number };
const N = 128;
const nodeOf = (i: number) => i >> 4;
const slotOf = (i: number) => i & 15;
const stageOf = (i: number) => nodeOf(i) >> 1;
const colOf = (i: number) => (nodeOf(i) & 1) * 16 + slotOf(i);

// the block of weights, 16 x 8 tiles fused together
const BLK = { x: 200, y: 150, t: 34 };
const BLK_C = { x: BLK.x + 8 * BLK.t, y: BLK.y + 4 * BLK.t };
const ONE_CHIP = { x: 1080, y: 286, s: 64 };
// 8 servers x 16 chips
const G8 = { x: 270, y: 120, p: 46, c: 38 };
// 4 stages x 32 lanes
const GX = 300;
const GP = 28.75;
const CW = 24;
const ROW_FULL = [150, 245, 340, 435];
const H_FULL = 62;
const ROW_COMP = [125, 180, 235, 290];
const H_COMP = 44;
// stage 1 swollen into expert lanes
const LANE = { x: 300, p: 25, w: 21, top: 135, h: 320 };
const SHARED = { x: 1150, w: 62 };
// the time chart
const CH = { x: 300, p: 90, cw: 82, rows: [170, 245, 320, 395], ch: 64, head: 232 };

const rand = (() => {
  let s = 7;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
})();
const JIT = Array.from({ length: N }, () => ({ dx: rand() * 2 - 1, dy: rand() * 2 - 1, r: rand() * 2 - 1 }));

const L_BLOCK: Box[] = [];
const L_CRACK: Box[] = [];
const L_G8: Box[] = [];
const L_FULL: Box[] = [];
const L_COMP: Box[] = [];
const L_EXP: Box[] = [];
const L_CHART: Box[] = [];
for (let i = 0; i < N; i++) {
  const n = nodeOf(i);
  const j = slotOf(i);
  const s = stageOf(i);
  const c = colOf(i);
  const bx = BLK.x + BLK.t / 2 + BLK.t * j;
  const by = BLK.y + BLK.t / 2 + BLK.t * n;
  L_BLOCK.push({ x: bx, y: by, w: BLK.t, h: BLK.t });
  L_CRACK.push({
    x: BLK_C.x + (bx - BLK_C.x) * 1.2 + JIT[i].dx * 6,
    y: BLK_C.y + (by - BLK_C.y) * 1.14 + JIT[i].dy * 5,
    w: 28,
    h: 28,
  });
  L_G8.push({ x: G8.x + G8.p / 2 + G8.p * j, y: G8.y + G8.p / 2 + G8.p * n, w: G8.c, h: G8.c });
  const fx = GX + GP / 2 + GP * c;
  L_FULL.push({ x: fx, y: ROW_FULL[s], w: CW, h: H_FULL });
  L_COMP.push({ x: fx, y: ROW_COMP[s], w: CW, h: H_COMP });
  L_EXP.push(
    s === 0
      ? { x: LANE.x + LANE.p / 2 + LANE.p * c, y: LANE.top + LANE.h / 2, w: LANE.w, h: LANE.h }
      : { x: fx, y: ROW_FULL[s] + 330, w: CW, h: H_FULL },
  );
  L_CHART.push(c === 0 ? { x: CH.head, y: CH.rows[s], w: 54, h: 54 } : { x: fx, y: ROW_COMP[s], w: CW * 0.2, h: H_COMP * 0.2 });
}
const mix = (a: Box, b: Box, u: number): Box =>
  u <= 0 ? a : u >= 1 ? b : { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) };

// the token's six routed experts: [lane, cell]
const ROUTED: [number, number][] = [
  [3, 5],
  [8, 1],
  [13, 6],
  [19, 2],
  [24, 4],
  [29, 0],
];
const CELL_H = (LANE.h - 8) / 8;
const cellY = (k: number) => LANE.top + 4 + CELL_H * k + CELL_H / 2;

// GPipe chart: micro-batch m on stage s at time slot m + s
const BUSY = (s: number, t: number) => t - s >= 0 && t - s < 4;
const MB_SHADE = ['#fdba74', '#fb923c', '#f97316', '#ea580c'];

// ------------------------------------------------------------------ timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the block, the chip, the sum, the crack
  const blockIn = ch('blockIn');
  tl.tween(blockIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const paramLbl = ch('paramLbl');
  tl.tween(paramLbl, 1, { at: voice.on(0, '280'), dur: 0.5, ease: ease.enter });
  const nameLbl = ch('nameLbl');
  tl.tween(nameLbl, 1, { at: voice.at(0) + 0.5, dur: 0.5, ease: ease.enter });
  const chipIn = ch('chipIn');
  tl.tween(chipIn, 1, { at: voice.on(0, 'accelerator') - 1.6, dur: 0.5, ease: ease.enter });
  const sumIn = ch('sumIn');
  tl.tween(sumIn, 1, { at: voice.after(0, 'parameters') - 0.2, dur: 0.6, ease: ease.enter });
  const fit = ch('fit');
  tl.tween(fit, 1, { at: voice.on(0, 'does not fit'), dur: 0.9, ease: ease.move });
  const crack = ch('crack');
  const tCrack = voice.on(0, 'choreography');
  tl.tween(crack, 1, { at: tCrack, dur: 0.8, ease: ease.pop });
  tl.tween(chipIn, 0, { at: tCrack - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(sumIn, 0, { at: tCrack - 0.05, dur: 0.4, ease: ease.move });
  const choreo = ch('choreo');
  tl.tween(choreo, 1, { at: tCrack, dur: 0.7, ease: ease.enter });
  tl.tween(choreo, 0, { at: voice.on(1, 'eight') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(paramLbl, 0, { at: voice.on(1, 'eight') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(nameLbl, 0, { at: voice.on(1, 'eight') - 0.3, dur: 0.4, ease: ease.move });

  // line 1: 8 nodes x 16 chips = 128 workers
  const toG8 = ch('toG8');
  tl.tween(toG8, 1, { at: voice.on(1, 'eight'), dur: 1.3, ease: ease.move });
  const nodesLbl = ch('nodesLbl');
  tl.tween(nodesLbl, 1, { at: voice.on(1, 'nodes'), dur: 0.5, ease: ease.enter });
  const sixteen = ch('sixteen');
  tl.tween(sixteen, 1, { at: voice.on(1, 'sixteen'), dur: 1.0, ease: ease.linear });
  const workerLbl = ch('workerLbl');
  tl.tween(workerLbl, 1, { at: voice.on(1, 'accelerators'), dur: 0.5, ease: ease.enter });
  const count = ch('count');
  tl.tween(count, 128, { at: voice.on(1, 'one hundred'), dur: 1.4, ease: ease.linear });
  const countIn = ch('countIn');
  tl.tween(countIn, 1, { at: voice.on(1, 'one hundred') - 0.1, dur: 0.4, ease: ease.enter });

  // line 2: slice 44 layers into four stages
  const tSlice = voice.on(2, 'slice');
  const stackIn = ch('stackIn');
  tl.tween(stackIn, 1, { at: tSlice + 0.3, dur: 0.6, ease: ease.enter });
  const layersLbl = ch('layersLbl');
  tl.tween(layersLbl, 1, { at: voice.on(2, 'forty-four'), dur: 0.5, ease: ease.enter });
  const tFour = voice.on(2, 'four pipeline');
  const cut = ch('cut');
  tl.tween(cut, 1, { at: tFour, dur: 1.0, ease: ease.move });
  const toStages = ch('toStages');
  tl.tween(toStages, 1, { at: tFour, dur: 1.2, ease: ease.move });
  tl.tween(nodesLbl, 0, { at: tSlice, dur: 0.35, ease: ease.move });
  tl.tween(workerLbl, 0, { at: tFour - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(countIn, 0, { at: tFour - 0.1, dur: 0.4, ease: ease.move });
  const stageLbl = ch('stageLbl');
  tl.tween(stageLbl, 1, { at: voice.on(2, 'stages') - 0.1, dur: 0.5, ease: ease.enter });
  const own = ch('own');
  tl.tween(own, 1, { at: voice.on(2, 'band'), dur: 1.6, ease: ease.linear });
  tl.tween(layersLbl, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });

  // line 3: stage 1 swells into 32 expert lanes; a token picks 6 + 1 shared
  const expert = ch('expert');
  tl.tween(expert, 1, { at: voice.at(3), dur: 1.3, ease: ease.move });
  const cells = ch('cells');
  tl.tween(cells, 1, { at: voice.on(3, 'fans'), dur: 1.4, ease: ease.linear });
  const expLbl = ch('expLbl');
  tl.tween(expLbl, 1, { at: voice.on(3, 'experts'), dur: 0.5, ease: ease.enter });
  const laneLbl = ch('laneLbl');
  tl.tween(laneLbl, 1, { at: voice.on(3, 'thirty-two'), dur: 0.5, ease: ease.enter });
  const token = ch('token');
  tl.tween(token, 1, { at: voice.on(3, 'Each token') - 0.1, dur: 0.6, ease: ease.enter });
  const routed = ch('routed');
  tl.tween(routed, 1, { at: voice.on(3, 'six'), dur: 0.9, ease: ease.linear });
  const shared = ch('shared');
  tl.tween(shared, 1, { at: voice.on(3, 'shared'), dur: 0.5, ease: ease.enter });
  const tE3 = voice.end(3);
  for (const c of [token, routed, shared, expLbl, laneLbl]) tl.tween(c, 0, { at: tE3 + 0.15, dur: 0.4, ease: ease.move });
  tl.tween(cells, 0, { at: tE3 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(expert, 0, { at: tE3 + 0.3, dur: 1.0, ease: ease.move });

  // line 4: TP = 1, CP = 1; a TP = 4 ghost piles up chatter
  const compact = ch('compact');
  tl.tween(compact, 1, { at: tE3 + 0.3, dur: 1.0, ease: ease.move });
  const tpDial = ch('tpDial');
  tl.tween(tpDial, 1, { at: voice.on(4, 'Tensor') - 0.1, dur: 0.6, ease: ease.enter });
  const cpDial = ch('cpDial');
  tl.tween(cpDial, 1, { at: voice.on(4, 'context') - 0.1, dur: 0.6, ease: ease.enter });
  const ghost = ch('ghost');
  tl.tween(ghost, 1, { at: voice.on(4, 'not blindly'), dur: 0.6, ease: ease.enter });
  const chatter = ch('chatter');
  tl.tween(chatter, 1, { at: voice.on(4, 'not blindly'), dur: 1.4, ease: ease.linear });
  const tE4 = voice.end(4);
  tl.tween(ghost, 0, { at: tE4 + 0.25, dur: 0.45, ease: ease.move });
  tl.tween(chatter, 0, { at: tE4 + 0.25, dur: 0.45, ease: ease.move });
  tl.tween(tpDial, 0, { at: tE4 + 0.35, dur: 0.4, ease: ease.move });
  tl.tween(cpDial, 0, { at: tE4 + 0.35, dur: 0.4, ease: ease.move });
  tl.tween(compact, 0, { at: tE4 + 0.45, dur: 0.9, ease: ease.move });

  // line 5: one micro-batch crosses the four bands
  const mbIn = ch('mbIn');
  tl.tween(mbIn, 1, { at: voice.on(5, 'micro-batch') - 0.1, dur: 0.6, ease: ease.enter });
  const route = ch('route');
  tl.tween(route, 1, { at: voice.on(5, 'cross'), dur: 1.2, ease: ease.draw });
  const hop = ch('hop'); // 0 above stage 1, 1 on stage 1, 2 on stage 2 ...
  tl.tween(hop, 1, { at: voice.on(5, 'four'), dur: 0.6, ease: ease.move });
  const tHand = voice.on(5, 'hands');
  tl.tween(hop, 2, { at: tHand - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(hop, 3, { at: tHand + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(hop, 4, { at: tHand + 1.5, dur: 0.4, ease: ease.move });
  const tE5 = voice.end(5);
  tl.tween(mbIn, 0, { at: tE5 + 0.65, dur: 0.35, ease: ease.move });
  tl.tween(route, 0, { at: tE5 + 0.65, dur: 0.35, ease: ease.move });
  tl.tween(compact, 1, { at: tE5 + 0.65, dur: 0.9, ease: ease.move });

  // line 6: 4,096 and 8,192 token sequences
  const cptName = ch('cptName');
  tl.tween(cptName, 1, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  const cpt = ch('cpt');
  tl.tween(cpt, 1, { at: voice.on(6, 'four-thousand') - 0.1, dur: 1.1, ease: ease.move });
  const sftIn = ch('sftIn');
  tl.tween(sftIn, 1, { at: voice.on(6, 'Supervised') - 0.1, dur: 0.6, ease: ease.enter });
  const sft = ch('sft');
  tl.tween(sft, 1, { at: voice.on(6, 'stretches'), dur: 1.2, ease: ease.move });
  const tE6 = voice.end(6);
  tl.tween(cpt, 0, { at: tE6 + 1.05, dur: 0.05, ease: ease.linear });
  tl.tween(cptName, 0, { at: tE6 + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(sftIn, 0, { at: tE6 + 0.6, dur: 0.4, ease: ease.move });

  // line 7: 128 sequences, one per micro-batch, 32 copies run 4 each
  const deck = ch('deck');
  tl.tween(deck, 1, { at: voice.on(7, 'global') - 0.1, dur: 0.9, ease: ease.linear });
  const lift = ch('lift');
  tl.tween(lift, 1, { at: voice.on(7, 'Each micro-batch'), dur: 0.6, ease: ease.move });
  tl.tween(lift, 0, { at: voice.on(7, 'thirty-two') - 0.6, dur: 0.5, ease: ease.move });
  const copies = ch('copies');
  tl.tween(copies, 1, { at: voice.on(7, 'thirty-two'), dur: 0.9, ease: ease.linear });
  const deal = ch('deal');
  tl.tween(deal, 1, { at: voice.on(7, 'four') - 0.1, dur: 1.1, ease: ease.linear });

  // line 8: one copy tips into a GPipe time chart
  const tE7 = voice.end(7);
  const chart = ch('chart');
  tl.tween(chart, 1, { at: voice.at(8) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(deck, 0, { at: voice.at(8) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(copies, 0, { at: voice.at(8) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(deal, 0, { at: Math.max(tE7 + 0.3, voice.at(8) - 0.2), dur: 0.5, ease: ease.move });
  const sweep = ch('sweep');
  tl.tween(sweep, 7, { at: voice.on(8, 'four micro-batches'), dur: 2.0, ease: ease.linear });
  const idle = ch('idle');
  tl.tween(idle, 1, { at: voice.on(8, 'three-sevenths'), dur: 0.6, ease: ease.enter });
  const pct = ch('pct');
  tl.tween(pct, 1, { at: voice.on(8, 'forty-three'), dur: 0.6, ease: ease.enter });
  const gp16 = ch('gp16');
  tl.tween(gp16, 1, { at: voice.on(8, 'virtual'), dur: 0.6, ease: ease.enter });
  const pays = ch('pays');
  tl.tween(pays, 1, { at: voice.on(8, 'recipe') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pays, 0, { at: voice.end(8) + 0.4, dur: 0.4, ease: ease.move });
  const tE8 = voice.end(8);
  for (const c of [idle, pct, gp16]) tl.tween(c, 0, { at: tE8 + 0.4, dur: 0.45, ease: ease.move });
  tl.tween(sweep, 0, { at: tE8 + 0.4, dur: 0.45, ease: ease.move });
  tl.tween(chart, 0, { at: tE8 + 0.5, dur: 1.1, ease: ease.move });
  tl.tween(compact, 0, { at: tE8 + 0.5, dur: 1.1, ease: ease.move });

  // line 9: not 128 copies; 32 copies, experts spread; one batch moves through
  const ghosts = ch('ghosts');
  tl.tween(ghosts, 1, { at: voice.on(9, 'copied'), dur: 0.9, ease: ease.linear });
  const wipe = ch('wipe');
  tl.tween(wipe, 1, { at: voice.on(9, 'times') - 0.1, dur: 0.7, ease: ease.move });
  const final = ch('final');
  tl.tween(final, 1, { at: voice.on(9, 'layers'), dur: 0.8, ease: ease.enter });
  const spread = ch('spread');
  tl.tween(spread, 1, { at: voice.on(9, 'experts'), dur: 0.8, ease: ease.linear });
  const flow = ch('flow');
  tl.tween(flow, 1, { at: voice.on(9, 'one batch'), dur: 1.9, ease: ease.linear });
  const totalLbl = ch('totalLbl');
  tl.tween(totalLbl, 1, { at: voice.on(9, 'whole'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, blockIn, paramLbl, nameLbl, chipIn, sumIn, fit, crack, choreo, toG8, nodesLbl, sixteen, workerLbl, count,
    countIn, stackIn, layersLbl, cut, toStages, stageLbl, own, expert, cells, expLbl, laneLbl, token, routed, shared,
    compact, tpDial, cpDial, ghost, chatter, mbIn, route, hop, cptName, cpt, sftIn, sft, deck, lift, copies, deal, chart, pays,
    sweep, idle, pct, gp16, ghosts, wipe, final, spread, flow, totalLbl,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ pieces

function Dial({ x, y, r, value, max = 8, color, o, dashed = false }: { x: number; y: number; r: number; value: number; max?: number; color: string; o: number; dashed?: boolean }) {
  if (o <= 0.002) return null;
  const a0 = Math.PI * 0.8;
  const a1 = Math.PI * 2.2;
  const ang = (v: number) => a0 + (a1 - a0) * (Math.log2(v) / Math.log2(max));
  const ticks = [1, 2, 4, 8].filter((v) => v <= max);
  const a = ang(value);
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="#0b120e" fillOpacity={0.85} stroke={color} strokeWidth={3} strokeDasharray={dashed ? '8 6' : undefined} />
      {ticks.map((v) => {
        const t = ang(v);
        return (
          <g key={v}>
            <line x1={x + Math.cos(t) * (r - 6)} y1={y + Math.sin(t) * (r - 6)} x2={x + Math.cos(t) * (r - 16)} y2={y + Math.sin(t) * (r - 16)} stroke={color} strokeWidth={v === value ? 4 : 2} opacity={v === value ? 1 : 0.5} />
          </g>
        );
      })}
      <line x1={x} y1={y} x2={x + Math.cos(a) * (r - 20)} y2={y + Math.sin(a) * (r - 20)} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={6} fill={color} />
    </g>
  );
}

// ------------------------------------------------------------------ render
export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof typeof scene>(k: K) => s.get(scene[k] as never) as number;
  const life = g('life');
  const crack = g('crack');
  const toG8 = g('toG8');
  const toStages = g('toStages');
  const expert = g('expert');
  const compact = g('compact');
  const chart = g('chart');
  const fit = g('fit');
  const blockIn = g('blockIn');
  const hop = g('hop');
  const mbIn = g('mbIn');
  const count = g('count');
  const sixteen = g('sixteen');
  const own = g('own');
  const cells = g('cells');
  const routed = g('routed');
  const shared = g('shared');
  const token = g('token');
  const copies = g('copies');
  const deal = g('deal');
  const deck = g('deck');
  const lift = g('lift');
  const sweep = g('sweep');
  const idle = g('idle');
  const ghosts = g('ghosts');
  const wipe = g('wipe');
  const final = g('final');
  const spread = g('spread');
  const flow = g('flow');
  const chatter = g('chatter');
  const stackIn = g('stackIn');
  const cut = g('cut');

  // where each row of stages sits now (for labels and the stack)
  const rowY = (st: number) => {
    let y = lerp(ROW_FULL[st], ROW_COMP[st], compact);
    if (st === 0) y = lerp(y, LANE.top + LANE.h / 2, expert);
    else y = lerp(y, ROW_FULL[st] + 330, expert);
    return lerp(y, CH.rows[st], chart);
  };
  const rowH = lerp(lerp(H_FULL, H_COMP, compact), 54, chart);

  // ---------------------------------------------------------------- chips
  const chips: ReactNode[] = [];
  const fused = 1 - crack;
  for (let i = 0; i < N; i++) {
    const n = nodeOf(i);
    const j = slotOf(i);
    const st = stageOf(i);
    const c = colOf(i);
    let b = mix(L_BLOCK[i], L_CRACK[i], crack);
    b = mix(b, L_G8[i], stag(toG8, n, 8, 3));
    b = mix(b, L_FULL[i], smooth(toStages));
    b = mix(b, L_EXP[i], expert);
    b = mix(b, L_COMP[i], compact * (1 - chart));
    b = mix(b, L_CHART[i], chart);
    let o = blockIn;
    if (st > 0) o *= 1 - expert;
    if (c !== 0) o *= 1 - seg(chart, 0, 0.6);
    if (o <= 0.002) continue;
    // light
    let lit = 0.06 + 0.06 * Math.sin(life * 1.4 + i * 0.77);
    if (count > 0 && toStages < 0.5) lit = Math.max(lit, i < count ? 0.55 : 0);
    if (sixteen > 0 && sixteen < 1) lit = Math.max(lit, Math.abs(j - sixteen * 16) < 1.5 ? 0.9 : 0);
    if (own > 0 && own < 1) lit = Math.max(lit, Math.abs(st - own * 4 + 0.5) < 0.5 ? 0.6 : 0);
    if (mbIn > 0.01) {
      const on = hop - 1;
      const k = 1 - Math.min(1, Math.abs(st - on) * 1.6);
      lit = Math.max(lit, clamp01(k) * 0.85 * mbIn);
    }
    if (flow > 0 && flow < 1) {
      const head = flow * 5.2 - 0.6;
      lit = Math.max(lit, clamp01(1 - Math.abs(st - head)) * 0.85);
    }
    if (final > 0 && flow >= 1) lit = Math.max(lit, 0.18 * final);
    const rot = JIT[i].r * 14 * crack * (1 - toG8);
    const tint = toStages > 0.5 ? C.stage[st] : undefined;
    const chipNode = <Chip id={ID} x={b.x} y={b.y} w={b.w} h={b.h} lit={lit} tint={tint} o={o} rim={fused > 0.5 ? '#5fae66' : undefined} />;
    chips.push(rot !== 0 ? <g key={i} transform={`rotate(${rot.toFixed(2)} ${b.x} ${b.y})`}>{chipNode}</g> : <g key={i}>{chipNode}</g>);
  }

  // block overlay while fused
  const blockOverlay =
    fused > 0.01 && blockIn > 0.01 ? (
      <g opacity={blockIn * fused}>
        <rect x={BLK.x - 6} y={BLK.y - 6} width={16 * BLK.t + 12} height={8 * BLK.t + 12} rx={12} fill={`url(#${ID}-slab)`} opacity={0.75} />
        <rect x={BLK.x - 6} y={BLK.y - 6} width={16 * BLK.t + 12} height={8 * BLK.t + 12} rx={12} fill="none" stroke={fit > 0.5 ? C.bad : '#8fe39a'} strokeWidth={3} opacity={0.5 + 0.5 * fit} />
        {fit > 0.01 &&
          [0, 1, 2, 3].map((k) => {
            const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]][k];
            const cx = BLK_C.x + dirs[0] * (ONE_CHIP.s / 2 + 10);
            const cy = BLK_C.y + dirs[1] * (ONE_CHIP.s / 2 + 10);
            const ex = BLK_C.x + dirs[0] * (8 * BLK.t - 10);
            const ey = BLK_C.y + dirs[1] * (4 * BLK.t - 10);
            return <line key={k} x1={cx} y1={cy} x2={lerp(cx, ex, smooth(fit))} y2={lerp(cy, ey, smooth(fit))} stroke={C.bad} strokeWidth={3} strokeDasharray="6 5" opacity={fit} />;
          })}
      </g>
    ) : null;

  // the one chip of 64 GB
  const chipIn = g('chipIn');
  const oc = { x: lerp(ONE_CHIP.x, BLK_C.x, smooth(fit)), y: lerp(ONE_CHIP.y, BLK_C.y, smooth(fit)) };
  const oneChip =
    chipIn > 0.01 ? (
      <g opacity={chipIn}>
        <Glow x={oc.x} y={oc.y} r={70} color="#c8f7cf" />
        <Chip id={ID} x={oc.x} y={oc.y} w={ONE_CHIP.s} h={ONE_CHIP.s} lit={0.8} rim="#ffffff" />
        <rect x={oc.x - 112} y={oc.y + 44} width={224} height={40} rx={10} fill="#07110a" fillOpacity={lerp(0, 0.85, fit)} />
        <T x={oc.x} y={oc.y + 64} size={28} anchor="middle">one chip: 64 GB</T>
      </g>
    ) : null;

  // ---------------------------------------------------------------- the layer stack
  let stack: ReactNode = null;
  if (stackIn > 0.01) {
    const slabs: ReactNode[] = [];
    const sx = 210;
    const swid = 64;
    for (let l = 0; l < 44; l++) {
      const st = Math.floor(l / 11);
      const k = l % 11;
      const contY = 170 + l * 6.4;
      const pitch = rowH / 11;
      const grpY = rowY(st) - rowH / 2 + pitch * k + pitch / 2;
      const y = lerp(contY, grpY, smooth(cut));
      const h = Math.max(2, lerp(4.4, pitch * 0.7, smooth(cut)));
      let o = stag(stackIn, l, 44, 10);
      if (st > 0) o *= 1 - expert;
      if (chart > 0) o *= 1 - seg(chart, 0, 0.5);
      if (o <= 0.002) continue;
      const col = cut > 0.5 ? C.stage[st] : '#7fbf88';
      const noop = l === 43;
      slabs.push(
        <rect key={l} x={sx} y={y - h / 2} width={swid} height={h} rx={1.5} fill={noop ? 'none' : col} stroke={noop ? C.text : 'none'} strokeWidth={1.2} strokeDasharray={noop ? '3 2' : undefined} opacity={o * (noop ? 0.9 : 0.85)} />,
      );
    }
    stack = <g>{slabs}</g>;
  }

  // ---------------------------------------------------------------- labels
  const labels: ReactNode[] = [];
  const paramLbl = g('paramLbl');
  labels.push(
    <T key="param" x={BLK_C.x} y={108} size={32} anchor="middle" o={paramLbl}>
      about 280 billion parameters
    </T>,
    <T key="name" x={BLK_C.x} y={66} size={32} anchor="middle" weight={700} color={C.chipLit} o={g('nameLbl')}>
      DeepSeek-V4-Flash
    </T>,
  );
  const sumIn = g('sumIn');
  if (sumIn > 0.01) {
    labels.push(
      <g key="sum" opacity={sumIn}>
        <T x={BLK_C.x} y={470} size={24} anchor="middle" mono color={C.text} weight={500}>
          43 × 256 × 3 × 4096 × 2048 = 277 billion
        </T>
        <T x={BLK_C.x} y={504} size={22} anchor="middle" color={C.muted} weight={500}>
          + attention and embeddings
        </T>
      </g>,
    );
  }
  labels.push(
    <T key="choreo" x={BLK_C.x} y={480} size={44} anchor="middle" weight={700} color={C.chipLit} o={g('choreo')} ls={1}>
      choreography
    </T>,
  );
  // line 1
  const nodesLbl = g('nodesLbl');
  if (nodesLbl > 0.01) {
    labels.push(
      <g key="nodes" opacity={nodesLbl}>
        <path d={braceV(G8.x - 12, G8.y + 4, G8.y + 8 * G8.p - 4, 12)} fill="none" stroke={C.muted} strokeWidth={2} />
        <T x={G8.x - 36} y={G8.y + 4 * G8.p - 22} size={32} anchor="end" weight={700}>8 nodes</T>
        <T x={G8.x - 36} y={G8.y + 4 * G8.p + 14} size={24} anchor="end" color={C.muted} weight={500}>node =</T>
        <T x={G8.x - 36} y={G8.y + 4 * G8.p + 42} size={24} anchor="end" color={C.muted} weight={500}>one server</T>
        <rect x={G8.x - 2} y={G8.y + 2} width={16 * G8.p + 4} height={G8.p - 4} rx={8} fill="none" stroke={C.chipRim} strokeWidth={2} opacity={0.7} />
      </g>,
    );
  }
  if (sixteen > 0.01 && nodesLbl > 0.01) {
    const o = clamp01(sixteen * 3) * nodesLbl;
    labels.push(
      <g key="16" opacity={o}>
        <path d={braceH(G8.x + 4, G8.x + 16 * G8.p - 4, G8.y - 4, 12, false)} fill="none" stroke={C.muted} strokeWidth={2} />
        <T x={G8.x + 8 * G8.p} y={G8.y - 40} size={30} anchor="middle" weight={700}>16 chips per node</T>
      </g>,
    );
  }
  const workerLbl = g('workerLbl');
  if (workerLbl > 0.01) {
    const cx = G8.x + G8.p * 15.5;
    const cy = G8.y + G8.p * 0.5;
    labels.push(
      <g key="worker" opacity={workerLbl}>
        <line x1={cx + 26} y1={cy} x2={1050} y2={cy} stroke={C.muted} strokeWidth={2} />
        <circle cx={cx + 24} cy={cy} r={3.5} fill={C.muted} />
        <T x={1062} y={cy - 14} size={26} weight={700}>worker =</T>
        <T x={1062} y={cy + 18} size={26} weight={700}>one chip</T>
      </g>,
    );
  }
  const countIn = g('countIn');
  if (countIn > 0.01) {
    labels.push(
      <g key="count" opacity={countIn}>
        <T x={1132} y={262} size={30} anchor="middle" color={C.muted}>8 × 16 =</T>
        <T x={1132} y={334} size={96} anchor="middle" weight={800} color={C.chipLit}>{fmt(count)}</T>
        <T x={1132} y={398} size={30} anchor="middle">workers</T>
      </g>,
    );
  }
  // line 2
  const layersLbl = g('layersLbl');
  labels.push(
    <T key="layers" x={760} y={78} size={30} anchor="middle" o={layersLbl * seg(cut, 0.35, 0.7)}>
      44 slots ÷ 4 stages = 11 each
    </T>,
  );
  labels.push(
    <T key="layers44" x={262} y={146} size={26} anchor="end" o={layersLbl * (1 - seg(cut, 0, 0.25))} weight={700}>
      44 layer slots
    </T>,
  );
  const stageLbl = g('stageLbl');
  if (stageLbl > 0.01) {
    for (let st = 0; st < 4; st++) {
      let o = stageLbl;
      if (st > 0) o *= 1 - expert;
      if (o <= 0.002) continue;
      const y = rowY(st);
      labels.push(
        <T key={`st${st}`} x={192} y={y} size={28} anchor="end" color={C.stage[st]} o={o} weight={700}>
          {`stage ${st + 1}`}
        </T>,
      );
    }
    const noopO = stageLbl * (1 - expert) * (1 - chart) * (1 - compact) * (1 - final);
    labels.push(
      <T key="noop" x={192} y={rowY(3) + 30} size={22} anchor="end" color={C.muted} o={noopO} weight={500}>
        1 empty slot
      </T>,
    );
  }

  // ---------------------------------------------------------------- line 3: experts
  const exp: ReactNode[] = [];
  if (cells > 0.01 || expert > 0.5) {
    for (let c = 0; c < 32; c++) {
      const x = LANE.x + LANE.p / 2 + LANE.p * c;
      for (let k = 0; k < 8; k++) {
        const o = stag(cells, c, 32, 6) * expert;
        if (o <= 0.002) continue;
        const r = ROUTED.findIndex(([lc, lk]) => lc === c && lk === k);
        const on = r >= 0 ? stag(routed, r, 6, 1.5) : 0;
        exp.push(
          <rect key={`${c}-${k}`} x={x - LANE.w / 2 + 2} y={cellY(k) - CELL_H / 2 + 2} width={LANE.w - 4} height={CELL_H - 4} rx={3} fill={on > 0.5 ? C.orange : '#2f6b37'} stroke={on > 0.5 ? C.orangeHi : C.chipRim} strokeOpacity={0.6} strokeWidth={1} opacity={o} />,
        );
      }
    }
  }
  const tokenO = g('token');
  const tok = { x: 640, y: lerp(40, 96, popS(token)) };
  if (tokenO > 0.01) {
    ROUTED.forEach(([c, k], r) => {
      const u = stag(routed, r, 6, 1.5);
      if (u <= 0) return;
      const x = LANE.x + LANE.p / 2 + LANE.p * c;
      const y = cellY(k);
      exp.push(<line key={`rt${r}`} x1={tok.x} y1={tok.y} x2={lerp(tok.x, x, u)} y2={lerp(tok.y, y, u)} stroke={C.orange} strokeWidth={2.5} opacity={0.85 * tokenO} />);
    });
    if (shared > 0.01) {
      const sx = SHARED.x + SHARED.w / 2;
      exp.push(<line key="rtS" x1={tok.x} y1={tok.y} x2={lerp(tok.x, sx, shared)} y2={lerp(tok.y, LANE.top + 30, shared)} stroke={C.orange} strokeWidth={2.5} opacity={0.85 * tokenO} />);
    }
    exp.push(
      <g key="tok" opacity={Math.min(1, token * 2)}>
        <Glow x={tok.x} y={tok.y} r={40} color={C.orange} />
        <circle cx={tok.x} cy={tok.y} r={13} fill={C.orange} stroke={C.orangeHi} strokeWidth={2} />
        <T x={tok.x - 26} y={tok.y} size={28} anchor="end" weight={700} color={C.orange}>token</T>
        <rect x={tok.x + 18} y={tok.y - 19} width={shared > 0.5 ? 372 : 228} height={38} rx={10} fill="#0b0f0c" fillOpacity={0.9 * clamp01(routed * 3)} />
        <T x={tok.x + 26} y={tok.y} size={26} weight={600} o={clamp01(routed * 3)}>
          {shared > 0.5 ? '6 routed experts + 1 shared' : '6 routed experts'}
        </T>
      </g>,
    );
  }
  if (shared > 0.01) {
    exp.push(
      <g key="shared" opacity={shared}>
        <rect x={SHARED.x} y={LANE.top} width={SHARED.w} height={LANE.h} rx={8} fill={C.orange} fillOpacity={0.3} stroke={C.orange} strokeWidth={2.5} />
        <g transform={`rotate(-90 ${SHARED.x + SHARED.w / 2} ${LANE.top + LANE.h / 2})`}>
          <T x={SHARED.x + SHARED.w / 2} y={LANE.top + LANE.h / 2} size={28} anchor="middle" weight={700} color={C.orangeHi}>
            shared expert
          </T>
        </g>
      </g>,
    );
  }
  const expLbl = g('expLbl');
  const laneLbl = g('laneLbl');
  if (expLbl > 0.01) {
    exp.push(
      <g key="explbl">
        <T x={LANE.x} y={480} size={28} o={expLbl} weight={700}>256 experts</T>
        <T x={LANE.x + 166} y={480} size={28} o={laneLbl} color={C.muted} weight={600}>÷ 32 lanes = 8 per lane</T>
      </g>,
    );
  }

  // ---------------------------------------------------------------- line 4: dials, chatter
  const tpDial = g('tpDial');
  const cpDial = g('cpDial');
  const ghost = g('ghost');
  const dials: ReactNode[] = [];
  if (tpDial > 0.01) {
    dials.push(
      <g key="tp" opacity={tpDial}>
        <T x={430} y={352} size={30} anchor="middle" weight={700}>TP = 1</T>
        <Dial x={430} y={420} r={46} value={1} color={C.chipLit} o={1} />
        <T x={430} y={488} size={22} anchor="middle" color={C.muted} weight={500}>no split inside a layer</T>
      </g>,
    );
  }
  if (cpDial > 0.01) {
    dials.push(
      <g key="cp" opacity={cpDial}>
        <T x={720} y={352} size={30} anchor="middle" weight={700}>CP = 1</T>
        <Dial x={720} y={420} r={46} value={1} color={C.chipLit} o={1} />
        <T x={720} y={488} size={22} anchor="middle" color={C.muted} weight={500}>no sequence split</T>
      </g>,
    );
  }
  if (ghost > 0.01) {
    dials.push(
      <g key="ghost" opacity={ghost}>
        <T x={1010} y={352} size={30} anchor="middle" weight={700} color={C.bad}>if TP = 4</T>
        <Dial x={1010} y={420} r={46} value={4} color={C.bad} o={1} dashed />
        <T x={1010} y={488} size={22} anchor="middle" color={C.bad} weight={600}>more chatter</T>
      </g>,
    );
  }
  const chat: ReactNode[] = [];
  if (chatter > 0.01) {
    for (let st = 0; st < 4; st++) {
      const y = rowY(st) - rowH / 2;
      for (let gq = 0; gq < 8; gq++) {
        for (let p = 0; p < 3; p++) {
          for (let layer = 0; layer < 2; layer++) {
            const u = stag(chatter, layer * 3 + p, 6, 3);
            if (u <= 0) continue;
            const c = gq * 4 + p;
            const x1 = GX + GP / 2 + GP * c;
            const x2 = x1 + GP;
            const hh = 8 + layer * 7 + 3 * Math.sin(life * 6 + c + st);
            chat.push(<path key={`${st}-${gq}-${p}-${layer}`} d={`M ${x1} ${y} Q ${(x1 + x2) / 2} ${y - hh * 2} ${x2} ${y}`} fill="none" stroke={C.bad} strokeWidth={3} opacity={u * 0.85} />);
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------- line 5: micro-batch crossing
  const mb: ReactNode[] = [];
  const route = g('route');
  const MBX = 1060;
  if (mbIn > 0.01) {
    if (route > 0.01) {
      const y0 = ROW_FULL[0] - 60;
      const y1 = ROW_FULL[3];
      mb.push(<line key="route" x1={MBX} y1={y0} x2={MBX} y2={lerp(y0, y1, route)} stroke={C.orange} strokeWidth={2} strokeDasharray="6 6" opacity={0.6 * mbIn} />);
    }
    const yAt = (h: number) => (h <= 1 ? lerp(ROW_FULL[0] - 66, ROW_FULL[0], h) : lerp(ROW_FULL[Math.floor(h) - 1], ROW_FULL[Math.min(3, Math.ceil(h) - 1)], h - Math.floor(h)));
    const y = yAt(hop);
    const asCard = hop < 1.5;
    const flat = smooth(seg(hop, 1.2, 1.7));
    mb.push(
      <g key="mb" opacity={mbIn}>
        <Glow x={MBX} y={y} r={56} color={C.orange} o={0.8} />
        {asCard ? (
          <Card x={MBX} y={y} w={lerp(64, 110, flat)} h={lerp(40, 16, flat)} />
        ) : (
          <rect x={MBX - 55} y={y - 8} width={110} height={16} rx={6} fill={C.orange} stroke={C.orangeHi} strokeWidth={2} />
        )}
        <rect x={MBX - 320} y={y - 20} width={254} height={40} rx={10} fill="#0b0f0c" fillOpacity={0.9} />
        <T x={MBX - 76} y={y} size={28} weight={700} color={C.orange} anchor="end">
          {hop < 0.97 ? 'micro-batch' : Math.abs(hop - Math.round(hop)) < 0.03 ? `stage ${Math.round(hop)} computes` : 'activations'}
        </T>
      </g>,
    );
  }

  // ---------------------------------------------------------------- line 6: sequence strips
  const cpt = g('cpt');
  const sftIn = g('sftIn');
  const sft = g('sft');
  const strips: ReactNode[] = [];
  const SX = 140;
  const SW = 1000; // 8,192 tokens
  const strip = (key: string, y: number, len: number, o: number) => {
    const w = (SW * len) / 8192;
    const marks: ReactNode[] = [];
    for (let k = 1; k * 128 < len; k++) {
      const x = SX + (SW * k * 128) / 8192;
      marks.push(<line key={k} x1={x} y1={y + 3} x2={x} y2={y + 21} stroke="#2a1708" strokeWidth={k % 8 === 0 ? 2 : 1} opacity={k % 8 === 0 ? 0.9 : 0.45} />);
    }
    return (
      <g key={key} opacity={o}>
        <rect x={SX} y={y} width={w} height={24} rx={5} fill={C.orange} opacity={0.9} />
        {marks}
        <rect x={SX} y={y} width={w} height={24} rx={5} fill="none" stroke={C.orangeHi} strokeWidth={1.5} />
      </g>
    );
  };
  const cptName = g('cptName');
  if (cpt > 0.01) strips.push(strip('cpt', 380, 4096 * smooth(cpt), clamp01(cpt * 4) * g('cptName')));
  if (cptName > 0.01) {
    const len = 4096 * smooth(cpt);
    strips.push(
      <g key="cptl" opacity={cptName}>
        <T x={SX} y={356} size={30} weight={700}>{cpt > 0.01 ? `CPT: ${fmt(len)} tokens` : 'CPT'}</T>
        <T x={SX + 330} y={356} size={24} color={C.muted} weight={500}>continued pre-training</T>
      </g>,
    );
  }
  if (sftIn > 0.01) {
    const len = 4096 + 4096 * smooth(sft);
    strips.push(strip('sft', 462, len, sftIn));
    strips.push(
      <g key="sftl" opacity={sftIn}>
        <T x={SX} y={438} size={30} weight={700}>{sft > 0.01 ? `SFT: ${fmt(len)} tokens` : 'SFT'}</T>
        <T x={SX + 330} y={438} size={24} color={C.muted} weight={500}>supervised fine-tuning</T>
      </g>,
    );
  }

  // ---------------------------------------------------------------- line 7: global batch, copies, dealing
  const batch: ReactNode[] = [];
  const DK = { x: 500, y: 392, px: 18, py: 12 };
  if (deck > 0.01) {
    for (let k = 0; k < 128; k++) {
      const appear = stag(deck, k, 128, 20);
      if (appear <= 0) continue;
      const dx = DK.x + (k % 16) * DK.px;
      const dy = DK.y + Math.floor(k / 16) * DK.py;
      const copy = Math.floor(k / 4);
      const inPile = k % 4;
      const px = GX + GP / 2 + GP * copy;
      const py = ROW_COMP[3] + H_COMP / 2 + 18 + inPile * 9;
      const u = smooth(stag(deal, copy, 32, 8));
      let x = lerp(dx, px, u);
      let y = lerp(dy, py, u);
      let w = 14;
      let h = 9;
      const isLift = k === 0;
      if (isLift && lift > 0) {
        x = lerp(x, 640, smooth(lift));
        y = lerp(y, 372, smooth(lift));
        w = lerp(14, 70, smooth(lift));
        h = lerp(9, 42, smooth(lift));
      }
      batch.push(
        isLift && lift > 0.05 ? (
          <Card key={k} x={x} y={y} w={w} h={h} o={appear} />
        ) : (
          <rect key={k} x={x - w / 2} y={y - h / 2} width={w} height={h} rx={2} fill={C.orange} fillOpacity={0.55} stroke={C.orange} strokeWidth={1} opacity={appear} />
        ),
      );
    }
    const pre = clamp01(deck * 3);
    batch.push(
      <g key="gb" opacity={pre}>
        <T x={440} y={418} size={72} anchor="end" weight={800} color={C.orange}>128</T>
        <T x={440} y={472} size={26} anchor="end" weight={600}>global batch</T>
      </g>,
    );
    if (lift > 0.01) {
      batch.push(
        <T key="mbl" x={690} y={372} size={28} weight={700} color={C.orange} o={clamp01(lift * 2)}>
          micro-batch = 1 sequence
        </T>,
      );
    }
    if (deal > 0.01) {
      batch.push(
        <T key="each" x={1050} y={430} size={30} anchor="middle" weight={700} o={clamp01(deal * 2)}>
          128 ÷ 32 = 4 each
        </T>,
      );
    }
  }
  if (copies > 0.01) {
    for (let c = 0; c < 32; c++) {
      const o = stag(copies, c, 32, 6);
      if (o <= 0) continue;
      const x = GX + GP / 2 + GP * c;
      const top = ROW_COMP[0] - H_COMP / 2 - 6;
      const bot = ROW_COMP[3] + H_COMP / 2 + 6;
      batch.push(<rect key={`col${c}`} x={x - GP / 2 + 1.5} y={top} width={GP - 3} height={bot - top} rx={8} fill="none" stroke={C.text} strokeWidth={1.6} opacity={o * 0.7} />);
    }
    batch.push(
      <T key="copiesl" x={760} y={72} size={30} anchor="middle" weight={700} o={clamp01(copies * 2)}>
        32 model copies, 4 chips each
      </T>,
    );
  }

  // ---------------------------------------------------------------- line 8: the GPipe chart
  const chartEl: ReactNode[] = [];
  if (chart > 0.01) {
    const co = seg(chart, 0.5, 1);
    for (let st = 0; st < 4; st++) {
      for (let t = 0; t < 7; t++) {
        const x = CH.x + CH.p * t;
        const y = CH.rows[st] - CH.ch / 2;
        const busy = BUSY(st, t);
        const on = busy ? clamp01(sweep - t) : 0;
        const id = !busy ? idle : 0;
        const pulse = id > 0 ? 0.5 + 0.2 * Math.sin(life * 4) : 0;
        chartEl.push(
          <g key={`${st}-${t}`} opacity={co}>
            <rect x={x} y={y} width={CH.cw} height={CH.ch} rx={8} fill={busy ? MB_SHADE[t - st] : C.bad} fillOpacity={busy ? 0.85 * on : pulse * 0.45} stroke={busy ? (on > 0.5 ? C.orangeHi : C.muted) : id > 0.5 ? C.bad : C.muted} strokeOpacity={busy ? 0.4 + 0.6 * on : 0.35 + 0.65 * id} strokeWidth={2} />
            {busy && st === 0 && on > 0.3 && (
              <T x={x + CH.cw / 2} y={CH.rows[st]} size={28} anchor="middle" weight={800} color="#2a1708" o={on}>
                {`${t - st + 1}`}
              </T>
            )}
          </g>,
        );
      }
    }
    // a playhead keeps time moving
    const ph = CH.x + ((life * 40) % (CH.p * 7));
    chartEl.push(<line key="ph" x1={ph} y1={CH.rows[0] - 44} x2={ph} y2={CH.rows[3] + 40} stroke={C.text} strokeWidth={1.5} opacity={0.25 * co} />);
    chartEl.push(
      <T key="time" x={CH.x + CH.p * 3.5} y={CH.rows[0] - 60} size={26} anchor="middle" color={C.muted} o={co} weight={600}>
        time →
      </T>,
    );
    chartEl.push(
      <T key="mbs" x={CH.x + CH.p * 3.5} y={CH.rows[3] + 64} size={24} anchor="middle" color={C.orange} o={clamp01(sweep) * co * (1 - g('gp16'))} weight={600}>
        4 micro-batches over 4 stages
      </T>,
    );
    const pct = g('pct');
    chartEl.push(
      <g key="pct">
        <T x={1110} y={180} size={30} anchor="middle" o={idle} weight={700} color={C.bad}>12 of 28 idle</T>
        <T x={1110} y={218} size={26} anchor="middle" o={idle} color={C.muted} weight={600}>= 3/7</T>
        <T x={1110} y={288} size={28} anchor="middle" o={pct} color={C.muted} weight={600}>about</T>
        <T x={1110} y={356} size={110} anchor="middle" o={pct} weight={800} color={C.bad}>43%</T>
        <T x={1110} y={428} size={30} anchor="middle" o={pct} weight={700}>idle</T>
        <T x={1110} y={474} size={24} anchor="middle" o={g('pays') * co} weight={700} color={C.amber}>this recipe pays it</T>
      </g>,
    );
    chartEl.push(
      <T key="gp16" x={CH.x + CH.p * 3.5} y={CH.rows[3] + 64} size={26} anchor="middle" o={g('gp16')} weight={700} color={C.good}>
        V4-Pro, 1.6T: finer virtual stages, less waiting
      </T>,
    );
  }

  // ---------------------------------------------------------------- line 9: not 128 copies
  const fin: ReactNode[] = [];
  if (ghosts > 0.01) {
    const wx = lerp(GX - 40, GX + 32 * GP + 40, wipe);
    for (let i = 0; i < N; i++) {
      const b = L_FULL[i];
      const o = stag(ghosts, colOf(i), 32, 6) * (b.x > wx ? 1 : 0);
      if (o <= 0.01) continue;
      fin.push(
        <g key={`gh${i}`} opacity={o}>
          <rect x={b.x - 10} y={b.y - 24} width={20} height={48} rx={4} fill="#1a0a0d" stroke={C.bad} strokeWidth={1.5} />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={b.x - 7} y={b.y - 20 + k * 11} width={14} height={8} rx={1.5} fill={C.stage[k]} opacity={0.9} />
          ))}
        </g>,
      );
    }
    if (wipe > 0.01 && wipe < 0.99) fin.push(<line key="wipe" x1={wx} y1={90} x2={wx} y2={480} stroke={C.bad} strokeWidth={4} opacity={0.9} />);
    const go = clamp01(ghosts * 3) * (1 - seg(final, 0, 0.6));
    fin.push(
      <g key="g128" opacity={go}>
        <T x={760} y={72} size={32} anchor="middle" weight={800} color={C.bad}>128 full copies?</T>
        <line x1={760 - 136} y1={72} x2={lerp(760 - 136, 760 + 136, wipe)} y2={72} stroke={C.bad} strokeWidth={4} />
      </g>,
    );
  }
  if (final > 0.01) {
    for (let c = 0; c < 32; c++) {
      const x = GX + GP / 2 + GP * c;
      const top = ROW_FULL[0] - H_FULL / 2 - 6;
      const bot = ROW_FULL[3] + H_FULL / 2 + 6;
      fin.push(<rect key={`fc${c}`} x={x - GP / 2 + 1.5} y={top} width={GP - 3} height={bot - top} rx={8} fill="none" stroke={C.text} strokeWidth={1.4} opacity={final * 0.45} />);
    }
    fin.push(
      <T key="fcl" x={760} y={72} size={30} anchor="middle" weight={700} o={final}>
        32 copies, each split over 4 chips
      </T>,
    );
  }
  if (spread > 0.01) {
    for (let i = 0; i < N; i++) {
      const b = L_FULL[i];
      const o = stag(spread, colOf(i), 32, 8);
      if (o <= 0) continue;
      fin.push(
        <g key={`ex${i}`} opacity={o}>
          {[0, 1, 2, 3].map((k) => (
            <circle key={k} cx={b.x - 4 + (k % 2) * 8} cy={b.y - 9 + Math.floor(k / 2) * 18} r={2.6} fill={C.orangeHi} />
          ))}
        </g>,
      );
    }
    fin.push(
      <T key="spl" x={760} y={510} size={28} anchor="middle" weight={700} color={C.orangeHi} o={spread}>
        experts spread, not copied
      </T>,
    );
  }
  const totalLbl = g('totalLbl');
  if (totalLbl > 0.01) {
    fin.push(
      <T key="tot" x={60} y={72} size={28} color={C.chipLit} o={totalLbl} weight={700}>
        4 × 32 = 128 chips
      </T>,
    );
  }

  return (
    <g>
      <defs>
        <ChipDefs id={ID} />
        <linearGradient id={`${ID}-slab`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5fbf66" />
          <stop offset="0.5" stopColor="#2f7a35" />
          <stop offset="1" stopColor="#163d1a" />
        </linearGradient>
        <radialGradient id={`${ID}-bg`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#3a8b3a" stopOpacity={0.16} />
          <stop offset="1" stopColor="#3a8b3a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-bg)`} />
      {stack}
      {chat}
      {chips}
      {blockOverlay}
      {oneChip}
      {exp}
      {batch}
      {chartEl}
      {mb}
      {strips}
      {dials}
      {fin}
      {labels}
    </g>
  );
}

export const vizScene = () => scene;
