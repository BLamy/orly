// Hybrid Attention, chapter 5: the serve-time payoff. One accelerator's 80 GB, two chats under full attention, eighteen under the hybrid.
import type { ReactNode } from 'react';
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
  INK,
  KVTile,
  Label,
  SOFT,
  Slab,
  Stack,
  StateCells,
  TROUBLE,
  Vignette,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-hybrid-attention-5';

// ── the example's numbers (plan) ───────────────────────────────────────────
const CARD_GB = 80; // H100 SXM: 80 GB
const WEIGHTS_GB = 24; // ~12 billion parameters in 16-bit numbers
const ROOM_GB = CARD_GB - WEIGHTS_GB; // 56
const FULL_CHAT_GB = 24; // full attention, 131,072 tokens
const HYB_CACHE_GB = 3; // 6 attention layers x 4 KB x 131,072
const STATE_GB = 42 / 1024; // fixed recurrent state, 42 MB (assumed, as in chapter 3)
const HYB_CHAT_GB = HYB_CACHE_GB + STATE_GB; // about 3.04
const FULL_CHATS = Math.floor(ROOM_GB / FULL_CHAT_GB); // 2
const HYB_CHATS = Math.floor(ROOM_GB / HYB_CHAT_GB); // 18

// ── bar geometry: x0 = left edge, ppg = px per GB ──────────────────────────
interface Geo {
  x0: number;
  ppg: number;
  y: number;
  h: number;
}
const SINGLE: Geo = { x0: 80, ppg: 14, y: 250, h: 100 };
const TOP: Geo = { x0: 70, ppg: 11.25, y: 120, h: 70 };
const BOTTOM: Geo = { x0: 70, ppg: 11.25, y: 350, h: 70 };
const ROW_A: Geo = { x0: 120, ppg: 14, y: 170, h: 60 };
const ROW_B: Geo = { x0: 120, ppg: 14, y: 330, h: 60 };
const geoLerp = (a: Geo, b: Geo, u: number): Geo => ({ x0: lerp(a.x0, b.x0, u), ppg: lerp(a.ppg, b.ppg, u), y: lerp(a.y, b.y, u), h: lerp(a.h, b.h, u) });
const gx = (g: Geo, gb: number) => g.x0 + gb * g.ppg;
const RIGHT_COL = 1110;
const CHIP5 = { x: 1140, y: 280 };
const PANEL_X = [212, 500, 790, 1078];
// where each picture first appears: in the free space right of the ones already placed
const BIG_X = [640, 820, 950, 1078];
const BIG_K = [1.8, 1.7, 1.6, 1.2];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const fade = (c: ChannelRef<number>, at: number, to = 1, dur = 0.5) => tl.tween(c, to, { at, dur, ease: ease.enter });
  const out = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const go = (c: ChannelRef<number>, at: number, dur: number, e = ease.move) => tl.tween(c, 1, { at, dur, ease: e });

  // line 0: the stack folds into a chip; the 80 GB bar opens
  const stackIn = ch('stackIn');
  fade(stackIn, 0.05, 1, 0.4);
  const serveLbl = ch('serveLbl');
  fade(serveLbl, voice.on(0, 'serving') - 0.05);
  out(serveLbl, voice.on(0, 'here') - 0.1, 0.4);
  const toChip = ch('toChip');
  go(toChip, voice.on(0, 'here') - 0.1, 0.9);
  const chipLbl = ch('chipLbl');
  fade(chipLbl, voice.on(0, 'accelerator') - 0.1);
  const grow = ch('grow');
  go(grow, voice.on(0, 'eighty') - 0.1, 1.1);
  const bigNum = ch('bigNum');
  fade(bigNum, voice.on(0, 'eighty') + 0.3, 1, 0.6);
  const bubbles = ch('bubbles');
  go(bubbles, voice.on(0, 'long') - 0.1, 0.9, ease.enter);
  out(bubbles, voice.on(1, 'share') - 0.1, 0.6);

  // line 1: weights drop in and lock; the rest is working room
  const wDrop = ch('wDrop');
  go(wDrop, voice.on(1, 'weights') - 0.1, 1.0, ease.pop);
  const numMove = ch('numMove');
  go(numMove, voice.on(1, 'weights') - 0.1, 0.9);
  const wLbl = ch('wLbl');
  fade(wLbl, voice.on(1, 'twenty') - 0.1);
  out(wLbl, voice.at(2) + 0.6, 0.5);
  const lock = ch('lock');
  go(lock, voice.on(1, 'never') - 0.1, 0.6, ease.pop);
  const room = ch('room');
  go(room, voice.on(1, 'working') - 0.1, 0.8, ease.enter);
  const chipOut = ch('chipOut');
  go(chipOut, voice.at(2) + 0.2, 0.6);

  // line 2: two 24 GB chats, nearly full; a third bounces off
  const c1 = ch('c1');
  go(c1, voice.on(2, 'twenty four') - 0.1, 1.2);
  const roomDown = ch('roomDown');
  go(roomDown, voice.on(2, 'twenty four') - 0.1, 0.9);
  const h1 = ch('h1');
  fade(h1, voice.on(2, 'twenty four') + 0.1);
  out(h1, voice.on(2, 'two') - 0.15, 0.3);
  const c2 = ch('c2');
  go(c2, voice.on(2, 'watch') - 0.1, 1.8);
  const h2 = ch('h2');
  fade(h2, voice.on(2, 'two') - 0.05);
  out(h2, voice.on(3, 'three') - 0.2, 0.3);
  const third = ch('third');
  go(third, voice.on(2, 'card') - 0.1, 1.6, ease.linear);
  const thirdOut = ch('thirdOut');
  go(thirdOut, voice.on(3, 'one-in-eight') - 0.05, 0.5);

  // line 3: swap in the hybrid; each chat shrinks to 3 GB plus a hairline of state
  const hybStack = ch('hybStack');
  go(hybStack, voice.on(3, 'one-in-eight') - 0.1, 0.8, ease.enter);
  const hy = ch('hy');
  go(hy, voice.on(3, 'three') - 0.1, 1.6);
  const h3 = ch('h3');
  fade(h3, voice.on(3, 'three') + 0.1);
  const tag3 = ch('tag3');
  fade(tag3, voice.on(3, 'instead') - 0.1);
  const hair = ch('hair');
  go(hair, voice.on(3, 'recurrent') - 0.1, 0.7, ease.enter);

  // line 4: two bars; eighteen small chats fill the same room
  const duo = ch('duo');
  go(duo, voice.on(4, 'same') - 0.15, 1.2);
  const sumTop = ch('sumTop');
  fade(sumTop, voice.on(4, 'fifty') - 0.1);
  const fill = ch('fill');
  go(fill, voice.on(4, 'now') - 0.1, 1.8, ease.linear);
  const sumBot = ch('sumBot');
  fade(sumBot, voice.on(4, 'eighteen') - 0.1);
  const cnt18 = ch('cnt18');
  fade(cnt18, voice.on(4, 'eighteen') + 0.1);
  const cnt2 = ch('cnt2');
  fade(cnt2, voice.on(4, 'instead') - 0.1);
  const nine = ch('nine');
  go(nine, voice.on(4, 'nine') - 0.1, 0.7, ease.pop);

  // line 5: bytes per token
  const rows = ch('rows');
  go(rows, voice.at(5) - 0.1, 1.4);
  const recap9 = ch('recap9');
  fade(recap9, voice.at(5) + 0.3);
  const bw = ch('bw');
  fade(bw, voice.on(5, 'memory-bandwidth') - 0.1);
  const streams = ch('streams');
  go(streams, voice.on(5, 'streams') - 0.1, 0.8, ease.enter);
  const ghost = ch('ghost');
  go(ghost, voice.on(5, 'eighth-size') - 0.1, 1.4);
  const wFull = ch('wFull');
  go(wFull, voice.on(5, 'weights#2') - 0.1, 0.7, ease.enter);
  const rowsOut = ch('rowsOut');
  go(rowsOut, voice.on(6, 'two') - 0.35, 0.5);

  // line 6: the book's four pictures
  const p1 = ch('p1');
  go(p1, voice.on(6, 'two') - 0.1, 0.7, ease.enter);
  const p2 = ch('p2');
  go(p2, voice.on(6, 'specialists') - 0.1, 0.7, ease.enter);
  const p3 = ch('p3');
  go(p3, voice.on(6, 'ratio') - 0.1, 0.7, ease.enter);
  const p4 = ch('p4');
  go(p4, voice.on(6, 'placement') - 0.1, 0.7, ease.enter);
  const panelsOut = ch('panelsOut');
  go(panelsOut, voice.at(7) - 0.15, 0.5);

  // line 7: the closing picture
  const fin = ch('fin');
  go(fin, voice.at(7) - 0.05, 1.2);
  const finCnt = ch('finCnt');
  fade(finCnt, voice.on(7, 'payoff') - 0.1);
  const fin9 = ch('fin9');
  go(fin9, voice.on(7, 'nine') - 0.1, 0.7, ease.pop);
  const cacheLn = ch('cacheLn');
  fade(cacheLn, voice.on(7, 'card') + 0.2, 1, 0.6);
  const book = ch('book');
  go(book, voice.on(7, 'inference') - 0.1, 0.7, ease.pop);

  return {
    tl, cam, life, stackIn, serveLbl, toChip, chipLbl, grow, bigNum, bubbles, wDrop, numMove, wLbl, lock, room, chipOut, c1, roomDown, h1, c2, h2,
    third, thirdOut, hybStack, hy, h3, tag3, hair, duo, sumTop, fill, sumBot, cnt18, cnt2, nine, rows, recap9, bw, streams, ghost, wFull, rowsOut,
    p1, p2, p3, p4, panelsOut, fin, finCnt, fin9, cacheLn, book,
  };
}
const scene = buildScene();

// ── small drawings ─────────────────────────────────────────────────────────
function Seg({ x, y, w, h, fill, edge, op = 1, glow = 0, k }: { x: number; y: number; w: number; h: number; fill: string; edge: string; op?: number; glow?: number; k: string }) {
  if (op <= 0.01 || w <= 0.2) return null;
  const r = Math.min(7, w / 2);
  return (
    <g key={k} opacity={op}>
      {glow > 0.01 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={r + 5} fill={edge} opacity={0.22 * glow} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${ID}-sheen)`} />
      <rect x={x + 0.75} y={y + 0.75} width={Math.max(0, w - 1.5)} height={h - 1.5} rx={r} fill="none" stroke={edge} strokeOpacity={0.7} strokeWidth={1.5} />
    </g>
  );
}

function Padlock({ x, y, s, op }: { x: number; y: number; s: number; op: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-9,-2 L-9,-11 A9,9 0 0 1 9,-11 L9,-2" fill="none" stroke={INK} strokeWidth={4} />
      <rect x={-14} y={-3} width={28} height={22} rx={4} fill={INK} />
      <circle cx={0} cy={6} r={3.2} fill="#3a4152" />
      <rect x={-1.4} y={6} width={2.8} height={7} fill="#3a4152" />
    </g>
  );
}

function Bubble({ x, y, op, k }: { x: number; y: number; op: number; k: string }) {
  if (op <= 0.01) return null;
  return (
    <g key={k} opacity={op}>
      <path d={`M${x - 26},${y - 18} h52 a8,8 0 0 1 8,8 v20 a8,8 0 0 1 -8,8 h-30 l-12,12 l2,-12 h-12 a8,8 0 0 1 -8,-8 v-20 a8,8 0 0 1 8,-8 z`} fill="#16244a" stroke={BLUE_LIT} strokeWidth={2.2} />
      <line x1={x - 18} y1={y - 6} x2={x + 20} y2={y - 6} stroke={BLUE_LIT} strokeWidth={2.4} strokeLinecap="round" opacity={0.8} />
      <line x1={x - 18} y1={y + 3} x2={x + 8} y2={y + 3} stroke={BLUE_LIT} strokeWidth={2.4} strokeLinecap="round" opacity={0.8} />
    </g>
  );
}

function Book({ x, y, s, op }: { x: number; y: number; s: number; op: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op} transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-34} y={-44} width={68} height={88} rx={5} fill="#1d2b52" stroke={BLUE_LIT} strokeWidth={2.5} />
      <rect x={-34} y={-44} width={12} height={88} rx={4} fill={BLUE} />
      <line x1={-12} y1={-24} x2={24} y2={-24} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
      <line x1={-12} y1={-12} x2={16} y2={-12} stroke={SOFT} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      <rect x={-10} y={8} width={30} height={22} rx={3} fill="none" stroke={GOLD} strokeWidth={2.5} />
    </g>
  );
}

/** The 80 GB frame: dark well, a top glint that never stops moving. */
function BarFrame({ g, gb, op, t, k }: { g: Geo; gb: number; op: number; t: number; k: string }) {
  if (op <= 0.01 || gb <= 0.05) return null;
  const w = gb * g.ppg;
  const els: ReactNode[] = [];
  els.push(<rect key="well" x={g.x0 - 6} y={g.y - 6} width={w + 12} height={g.h + 12} rx={12} fill="#0f1628" stroke={SOFT} strokeOpacity={0.55} strokeWidth={2} />);
  for (let i = 4; i < gb; i += 4) {
    const xx = g.x0 + i * g.ppg;
    els.push(<line key={`t${i}`} x1={xx} y1={g.y - 6} x2={xx} y2={g.y - 1} stroke={SOFT} strokeOpacity={i % 20 === 0 ? 0.6 : 0.25} strokeWidth={1.5} />);
  }
  const span = w + 260;
  const gxp = g.x0 - 130 + ((t * 150) % span);
  const a = Math.max(g.x0, gxp - 70);
  const b = Math.min(g.x0 + w, gxp + 70);
  if (b > a) els.push(<line key="glint" x1={a} y1={g.y - 6} x2={b} y2={g.y - 6} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={2.5} strokeLinecap="round" />);
  return (
    <g key={k} opacity={op}>
      {els}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const t = v(scene.life) * voice.duration;
  const els: ReactNode[] = [];
  const labels: ReactNode[] = [];

  const duo = smooth(v(scene.duo));
  const rows = smooth(v(scene.rows));
  const rowsOut = smooth(v(scene.rowsOut));
  const fin = smooth(v(scene.fin));
  // during line 7 the bars come back in their two-bar places
  const R = fin > 0 ? 0 : rows;
  const D = fin > 0 ? 1 : duo;
  const barsOp = fin > 0 ? fin : 1 - rowsOut;
  const frameOp = (1 - R) * barsOp;
  const mainG = geoLerp(geoLerp(SINGLE, BOTTOM, D), ROW_B, R);
  const topG = geoLerp(TOP, ROW_A, R);

  // ── line 0: the stack folds into the chip ──
  const toChip = smooth(v(scene.toChip));
  const chipOut = smooth(v(scene.chipOut));
  if (toChip < 1) {
    const k = lerp(1, 0.16, toChip);
    const cx = lerp(640, 140, toChip);
    const cy = lerp(330, 150, toChip);
    const band = (t * 0.32) % 1.3;
    els.push(
      <g key="stack" opacity={v(scene.stackIn) * (1 - smooth(clamp01((toChip - 0.6) / 0.4)))} transform={`translate(${cx},${cy}) scale(${k}) translate(-640,-330)`}>
        <Stack id={ID} x={510} yBottom={490} n={48} pitch={6.6} w={260} h={5} d={10} blueOf={(i) => (i % 8 === 7 ? 1 : 0)} glowOf={(i) => bump((i / 48 - band + 0.15) / 0.3) * 0.8} />
      </g>,
    );
  }
  labels.push(
    <Label key="serve" x={640} y={110} size={34} fill={INK} op={v(scene.serveLbl)}>
      serving: where the hybrid cashes out
    </Label>,
  );
  const chipOp = clamp01((toChip - 0.55) / 0.3) * (1 - chipOut);
  els.push(<Chip key="chip" cx={140} cy={150} s={64} op={chipOp} glow={0.4 + 0.25 * Math.sin(t * 2.2)} />);
  labels.push(
    <Label key="acc" x={200} y={162} size={32} anchor="start" fill={INK} op={v(scene.chipLbl) * (1 - chipOut)}>
      one accelerator
    </Label>,
  );
  // conversations waiting
  const bub = v(scene.bubbles);
  if (bub > 0.01) {
    const b: ReactNode[] = [];
    for (let i = 0; i < 4; i++) {
      const u = smooth(stag(bub, i, 4, 1.5));
      b.push(<Bubble key={`b${i}`} k={`b${i}`} x={900 + i * 82} y={150 + Math.sin(t * 2 + i) * 3 - (1 - u) * 20} op={u} />);
    }
    els.push(<g key="bubbles">{b}</g>);
    labels.push(
      <Label key="bubl" x={1023} y={218} size={24} fill={BLUE_LIT} op={clamp01(bub * 2)}>
        long conversations, waiting
      </Label>,
    );
  }

  // ── the main bar (one accelerator; later the hybrid bar, later row B) ──
  const grow = smooth(v(scene.grow));
  const gbShown = fin > 0 ? CARD_GB : CARD_GB * grow;
  els.push(<BarFrame key="mainf" k="mainf" g={mainG} gb={gbShown} op={frameOp} t={t} />);
  const topOp = (fin > 0 ? fin : duo * (1 - rowsOut));
  els.push(<BarFrame key="topf" k="topf" g={topG} gb={CARD_GB} op={topOp * (1 - R)} t={t + 3} />);

  // 80 GB: big inside the empty bar, then a tag over the bar's right end
  const nm = smooth(v(scene.numMove));
  const numOp = v(scene.bigNum) * (1 - duo) * (fin > 0 ? 0 : 1);
  labels.push(
    <Label key="80" x={lerp(780, gx(SINGLE, CARD_GB), nm)} y={lerp(334, 232, nm)} size={lerp(100, 34, nm)} anchor="end" fill={INK} weight={800} op={numOp}>
      80 GB
    </Label>,
  );
  labels.push(
    <Label key="80s" x={790} y={318} size={30} anchor="start" fill={SOFT} op={v(scene.bigNum) * (1 - nm)}>
      of fast memory
    </Label>,
  );

  // weights block (both bars)
  const wDrop = v(scene.wDrop);
  const wFull = smooth(v(scene.wFull));
  const lock = v(scene.lock);
  const drawWeights = (g: Geo, k: string, op: number, dropY: number, same = 0) => {
    if (op <= 0.01) return;
    const x = gx(g, 0);
    const w = WEIGHTS_GB * g.ppg;
    els.push(<Seg key={k} k={k} x={x} y={g.y + dropY} w={w} h={g.h} fill="#5d6677" edge="#c8d0dc" op={op} glow={wFull * (0.6 + 0.3 * Math.sin(t * 3))} />);
    const big = g.h > 90;
    els.push(<Padlock key={`${k}lk`} x={x + (big ? 44 : 30)} y={g.y + dropY + g.h / 2 - 4} s={(big ? 1.1 : 0.8) * lerp(0.6, 1, clamp01(lock))} op={op * clamp01(lock * 2)} />);
    labels.push(
      <Label key={`${k}l`} x={x + w / 2 + (big ? 22 : 18)} y={g.y + dropY + g.h / 2 + (big ? 6 : 9)} size={big ? 26 : 24} fill={INK} op={op * (1 - same)} halo={false}>
        weights 24 GB
      </Label>,
      <Label key={`${k}s`} x={x + w / 2 + 18} y={g.y + dropY + g.h / 2 + 9} size={24} fill={INK} op={op * same} halo={false}>
        same weights
      </Label>,
    );
  };
  const dropY = -(1 - clamp01(wDrop)) * 170;
  const mainWOp = clamp01(wDrop * 3) * barsOp;
  drawWeights(mainG, 'wm', mainWOp, fin > 0 ? 0 : dropY, D);
  drawWeights(topG, 'wt', topOp, 0);
  labels.push(
    <Label key="wlbl" x={gx(SINGLE, 12)} y={226} size={26} fill={SOFT} op={v(scene.wLbl)}>
      example weights: 24 GB, fixed
    </Label>,
  );

  // working room
  const room = v(scene.room);
  const roomDown = smooth(v(scene.roomDown));
  const roomOp = room * (1 - duo) * (fin > 0 ? 0 : 1);
  if (roomOp > 0.01) {
    const x0 = gx(SINGLE, WEIGHTS_GB);
    const x1 = gx(SINGLE, CARD_GB);
    els.push(<rect key="stripes" x={x0 + 2} y={SINGLE.y} width={(x1 - x0 - 2) * smooth(room)} height={SINGLE.h} fill={`url(#${ID}-stripes)`} opacity={roomOp * (1 - 0.7 * roomDown)} />);
    els.push(
      <path key="brk" d={`M${x0},${SINGLE.y + SINGLE.h + 12} v10 H${x1} v-10`} fill="none" stroke={SOFT} strokeWidth={2} opacity={roomOp * roomDown} />,
    );
    labels.push(
      <Label key="roomL" x={(x0 + x1) / 2} y={lerp(SINGLE.y + 62, SINGLE.y + SINGLE.h + 58, roomDown)} size={lerp(34, 28, roomDown)} fill={INK} op={roomOp}>
        room left: 80 − 24 = 56 GB
      </Label>,
    );
  }

  // the chats in the main bar
  const hy = smooth(v(scene.hy));
  const c1 = smooth(v(scene.c1));
  const c2 = smooth(v(scene.c2));
  const fillP = fin > 0 ? 1 : v(scene.fill);
  const hair = fin > 0 ? 1 : v(scene.hair);
  const size = lerp(FULL_CHAT_GB, HYB_CHAT_GB, hy);
  for (let k = 0; k < HYB_CHATS; k++) {
    let u: number;
    if (fin > 0) u = 1;
    else if (k === 0) u = c1;
    else if (k === 1) u = c2;
    else u = smooth(stag(fillP, k - 2, 16, 3));
    if (u <= 0.001) continue;
    const off = k < 2 ? (1 - u) * 60 : (1 - u) * 10;
    const gb0 = WEIGHTS_GB + k * (k < 2 ? size : HYB_CHAT_GB) + off;
    const sz = k < 2 ? size : HYB_CHAT_GB;
    const keep = k === 0 ? 1 : 1 - smooth(clamp01(R * 2));
    const op = clamp01(u * 3) * barsOp * keep;
    const x = gx(mainG, gb0);
    // row B shows the cache bytes only: 3 GB
    const w = (R > 0 && k === 0 ? lerp(sz, HYB_CACHE_GB, R) : sz) * mainG.ppg;
    els.push(<Seg key={`mc${k}`} k={`mc${k}`} x={x} y={mainG.y} w={w} h={mainG.h} fill={BLUE} edge={BLUE_LIT} op={op} glow={k === 0 ? v(scene.ghost) > 0 ? bump(v(scene.ghost)) : 0 : 0} />);
    if (hy > 0.9 && hair > 0.01 && R < 0.5) {
      const hx = x + w - 1.5;
      els.push(<line key={`hl${k}`} x1={hx} y1={mainG.y + 3} x2={hx} y2={mainG.y + mainG.h - 3} stroke={AMBER_LIT} strokeWidth={2.4} opacity={op * clamp01(hair) * (1 - R * 2)} />);
    }
    if (k < 2 && hy < 0.6 && u > 0.5) {
      labels.push(
        <Label key={`mcl${k}`} x={x + w / 2} y={mainG.y + mainG.h / 2 + 13} size={36} weight={800} fill={INK} halo={false} op={op * (1 - hy / 0.6)}>
          24 GB
        </Label>,
      );
    }
  }
  // ghost outlines of the old 24 GB chats while they shrink
  if (hy > 0.01 && duo < 1 && fin === 0) {
    for (let k = 0; k < 2; k++) {
      const x = gx(SINGLE, WEIGHTS_GB + k * FULL_CHAT_GB);
      els.push(
        <rect key={`gh${k}`} x={x + 2} y={SINGLE.y + 2} width={FULL_CHAT_GB * SINGLE.ppg - 4} height={SINGLE.h - 4} rx={7} fill="none" stroke={BLUE_LIT} strokeDasharray="8 7" strokeWidth={1.8} opacity={0.45 * clamp01(hy * 3) * (1 - duo)} />,
      );
    }
  }
  // the 8 GB sliver
  const sliverMain = clamp01((c2 - 0.8) / 0.2) * (1 - clamp01(hy * 4));
  if (sliverMain > 0.01) {
    const x = gx(SINGLE, WEIGHTS_GB + 2 * FULL_CHAT_GB);
    labels.push(
      <Label key="sl8" x={x + (8 * SINGLE.ppg) / 2} y={SINGLE.y + SINGLE.h / 2 + 10} size={28} fill={SOFT} op={sliverMain}>
        8 GB
      </Label>,
    );
  }
  labels.push(
    <Label key="h1" x={430} y={110} size={30} fill={BLUE_LIT} op={v(scene.h1)}>
      example: 24 GB of cache per 128K chat
    </Label>,
  );
  labels.push(
    <Label key="h2" x={430} y={110} size={30} fill={INK} op={v(scene.h2)}>
      2 chats = 48 GB; 8 GB left
    </Label>,
  );

  // a third chat tries the 8 GB sliver and bounces
  const th = v(scene.third);
  const thOp = clamp01(th * 5) * (1 - smooth(v(scene.thirdOut)));
  if (thOp > 0.01) {
    const hit = 0.42;
    const yTop = th < hit ? lerp(110, 168, (th / hit) * (th / hit)) : lerp(168, 128, smooth(clamp01((th - hit) / 0.45)));
    const x0 = gx(SINGLE, CARD_GB) - FULL_CHAT_GB * SINGLE.ppg;
    const hurt = th > hit - 0.03 ? 1 : 0;
    els.push(
      <g key="third" opacity={thOp}>
        <rect x={x0} y={yTop} width={FULL_CHAT_GB * SINGLE.ppg} height={80} rx={8} fill={hurt ? '#3a1622' : '#16244a'} stroke={hurt ? TROUBLE : BLUE_LIT} strokeWidth={2.5} strokeDasharray="10 7" />
        <text x={x0 + (FULL_CHAT_GB * SINGLE.ppg) / 2} y={yTop + 52} fontSize={34} fontWeight={800} fill={hurt ? TROUBLE : BLUE_LIT} textAnchor="middle" fontFamily="inherit">
          24 GB
        </text>
      </g>,
    );
    labels.push(
      <Label key="thl" x={x0 - 24} y={192} size={26} anchor="end" fill={TROUBLE} op={thOp * clamp01((th - hit) * 4)}>
        a third needs 24 GB: it does not fit
      </Label>,
    );
  }

  // ── line 3: the hybrid stack, 3 GB, the hairline ──
  const hs = v(scene.hybStack);
  const lineOut3 = 1 - duo;
  if (hs > 0.01 && lineOut3 > 0.01) {
    const u = smooth(hs);
    els.push(
      <g key="hstack" opacity={u * lineOut3}>
        <Stack id={ID} x={1050} yBottom={190 - (1 - u) * 20} n={16} pitch={7} w={130} h={5} d={9} blueOf={(i) => (i % 8 === 7 ? 1 : 0)} glowOf={(i) => (i % 8 === 7 ? 0.6 + 0.3 * Math.sin(t * 3) : 0)} />
      </g>,
    );
    labels.push(
      <Label key="hsl" x={1026} y={146} size={30} anchor="end" fill={INK} op={u * lineOut3}>
        one-in-eight hybrid
      </Label>,
    );
  }
  labels.push(
    <Label key="h3" x={430} y={110} size={30} fill={BLUE_LIT} op={v(scene.h3) * lineOut3}>
      24 GB becomes 3 GB per chat
    </Label>,
  );
  labels.push(
    <Label key="tag3" x={gx(SINGLE, WEIGHTS_GB + HYB_CHAT_GB) + 10} y={236} size={24} anchor="end" fill={INK} op={v(scene.tag3) * lineOut3 * clamp01(hy * 2 - 1)}>
      3 GB each
    </Label>,
  );
  if (hair > 0.01 && lineOut3 > 0.01 && fin === 0) {
    const hx = gx(SINGLE, WEIGHTS_GB + 2 * HYB_CHAT_GB) - 1.5;
    const u = smooth(clamp01(hair));
    els.push(<path key="hlead" d={`M${hx + 4},${SINGLE.y - 4} L${hx + 60},${200} L${hx + 90},${200}`} fill="none" stroke={AMBER_LIT} strokeWidth={2} opacity={u * lineOut3} />);
    els.push(<circle key="hdot" cx={hx} cy={SINGLE.y + SINGLE.h / 2} r={11 + 3 * Math.sin(t * 4)} fill="none" stroke={AMBER_LIT} strokeWidth={2} opacity={u * lineOut3} />);
    labels.push(
      <Label key="hairl" x={hx + 98} y={208} size={26} anchor="start" fill={AMBER_LIT} op={u * lineOut3}>
        state: 42 MB (assumed), a hairline
      </Label>,
    );
  }

  // ── top bar (full attention) for lines 4 and 7, and row A in line 5 ──
  if (topOp > 0.01) {
    for (let k = 0; k < FULL_CHATS; k++) {
      const keep = k === 0 ? 1 : 1 - smooth(clamp01(R * 2));
      const x = gx(topG, WEIGHTS_GB + k * FULL_CHAT_GB);
      const w = FULL_CHAT_GB * topG.ppg;
      els.push(<Seg key={`tc${k}`} k={`tc${k}`} x={x} y={topG.y} w={w} h={topG.h} fill={BLUE} edge={BLUE_LIT} op={topOp * keep} />);
      labels.push(
        <Label key={`tcl${k}`} x={x + w / 2} y={topG.y + topG.h / 2 + 11} size={30} weight={800} fill={INK} halo={false} op={topOp * keep}>
          24 GB
        </Label>,
      );
    }
    labels.push(
      <Label key="t8" x={gx(topG, 76)} y={topG.y + topG.h / 2 + 9} size={24} fill={SOFT} op={topOp * (1 - R) * (fin > 0 ? 0 : 1)}>
        8 GB
      </Label>,
    );
  }
  // names and sums over the bars
  const nameTop = topOp;
  const nameBot = (fin > 0 ? fin : duo * (1 - rowsOut));
  const streams = fin > 0 ? 0 : v(scene.streams);
  labels.push(
    <Label key="ntop" x={lerp(70, 120, R)} y={lerp(105, 150, R)} size={30} anchor="start" fill={BLUE_LIT} op={nameTop * (1 - streams)}>
      full attention
    </Label>,
    <Label key="ntopS" x={120} y={150} size={30} anchor="start" fill={BLUE_LIT} op={nameTop * streams}>
      full attention: 24 + 24 = 48 GB per token
    </Label>,
    <Label key="nbot" x={lerp(70, 120, R)} y={lerp(335, 310, R)} size={30} anchor="start" fill={AMBER_LIT} op={nameBot * (1 - streams)}>
      one-in-eight hybrid
    </Label>,
    <Label key="nbotS" x={120} y={310} size={30} anchor="start" fill={AMBER_LIT} op={nameBot * streams}>
      hybrid: 24 + 3 = 27 GB per token
    </Label>,
  );
  const l4 = 1 - R;
  const sumOp = fin > 0 ? 0 : l4;
  labels.push(
    <Label key="sumT" x={970} y={105} size={24} anchor="end" fill={SOFT} op={v(scene.sumTop) * sumOp}>
      56 / 24 = 2.3: 2 chats
    </Label>,
    <Label key="sumB" x={970} y={335} size={24} anchor="end" fill={SOFT} op={v(scene.sumBot) * sumOp}>
      56 / 3.04 = 18.4: 18 chats
    </Label>,
  );
  // counts and the 9x
  const cOp2 = (fin > 0 ? v(scene.finCnt) : v(scene.cnt2) * l4);
  const cOp18 = (fin > 0 ? v(scene.finCnt) : v(scene.cnt18) * l4);
  const nineU = fin > 0 ? v(scene.fin9) : v(scene.nine) * l4;
  labels.push(
    <Label key="cnt2" x={RIGHT_COL} y={172} size={44} weight={800} fill={BLUE_LIT} op={cOp2}>
      2 chats
    </Label>,
    <Label key="cnt18" x={RIGHT_COL} y={405} size={44} weight={800} fill={AMBER_LIT} op={cOp18}>
      18 chats
    </Label>,
  );
  if (nineU > 0.01) {
    const pulse = 1 + 0.03 * Math.sin(t * 2.4);
    labels.push(
      <g key="nine" transform={`translate(${RIGHT_COL},${272}) scale(${lerp(0.6, 1, clamp01(nineU)) * pulse}) translate(${-RIGHT_COL},${-272})`}>
        <circle cx={RIGHT_COL} cy={252} r={78} fill={`url(#${ID}-gold)`} opacity={0.5 * clamp01(nineU)} />
        <Label x={RIGHT_COL} y={290} size={110} weight={800} fill={GOLD_LIT} op={clamp01(nineU * 2)}>
          9×
        </Label>
      </g>,
      <Label key="n9a" x={RIGHT_COL} y={326} size={24} fill={SOFT} op={clamp01(nineU * 2) * (fin > 0 ? 0 : 1)}>
        18 / 2 = 9
      </Label>,
      <Label key="n9b" x={RIGHT_COL} y={352} size={22} fill={DIM} op={clamp01(nineU * 2)}>
        in this example
      </Label>,
    );
  }

  // ── line 5: bytes per token into the chip ──
  const rowsOp = rows * (1 - rowsOut) * (fin > 0 ? 0 : 1);
  if (rowsOp > 0.01) {
    const bwU = v(scene.bw);
    labels.push(
      <Label key="bw" x={120} y={84} size={30} anchor="start" fill={INK} op={bwU * (1 - rowsOut)}>
        decoding is memory-bandwidth bound
      </Label>,
      <Label key="rc9" x={1200} y={84} size={28} anchor="end" fill={GOLD_LIT} op={v(scene.recap9) * (1 - rowsOut)}>
        2 → 18 chats: 9×
      </Label>,
    );
    els.push(<Chip key="chip5" cx={CHIP5.x} cy={CHIP5.y} s={84 * lerp(0.6, 1, bwU)} op={bwU * (1 - rowsOut)} glow={0.5 + 0.4 * v(scene.streams) * (0.5 + 0.5 * Math.sin(t * 5))} />);
    // the streams
    const st = smooth(v(scene.streams)) * (1 - rowsOut);
    if (st > 0.01) {
      const ends = [
        { x: gx(ROW_A, WEIGHTS_GB + FULL_CHAT_GB), y: ROW_A.y + ROW_A.h / 2, w: 48 / 3.2, c: BLUE_LIT },
        { x: gx(ROW_B, WEIGHTS_GB + HYB_CACHE_GB), y: ROW_B.y + ROW_B.h / 2, w: 27 / 3.2, c: AMBER_LIT },
      ];
      ends.forEach((e, i) => {
        const d = `M${e.x + 8},${e.y} C${e.x + 200},${e.y} ${CHIP5.x - 220},${CHIP5.y} ${CHIP5.x - 52},${CHIP5.y}`;
        els.push(<path key={`sb${i}`} d={d} fill="none" stroke={e.c} strokeOpacity={0.16 * st} strokeWidth={e.w + 8} strokeLinecap="round" />);
        els.push(<path key={`sd${i}`} d={d} fill="none" stroke={e.c} strokeOpacity={0.85 * st} strokeWidth={e.w} strokeDasharray="14 12" strokeDashoffset={-t * 90} />);
      });
    }
    // the hybrid's cache was 24 GB a moment ago: a dashed outline collapses to 3 GB
    const gh = v(scene.ghost);
    if (gh > 0.01) {
      const w = lerp(FULL_CHAT_GB, HYB_CACHE_GB, smooth(gh)) * ROW_B.ppg;
      const op = clamp01(gh * 5) * (1 - smooth(clamp01((gh - 0.75) / 0.25)));
      els.push(<rect key="gh5" x={gx(ROW_B, WEIGHTS_GB)} y={ROW_B.y - 3} width={w} height={ROW_B.h + 6} rx={8} fill="none" stroke={BLUE_LIT} strokeWidth={2} strokeDasharray="8 6" opacity={op * (1 - rowsOut)} />);
      labels.push(
        <Label key="c8" x={gx(ROW_B, WEIGHTS_GB)} y={428} size={26} anchor="start" fill={BLUE_LIT} op={clamp01(gh * 2) * (1 - rowsOut)}>
          cache: 8× smaller
        </Label>,
      );
    }
    if (wFull > 0.01) {
      const xa = gx(ROW_A, 0);
      const xb = gx(ROW_A, WEIGHTS_GB);
      els.push(
        <g key="wguide" opacity={wFull * (1 - rowsOut)}>
          <line x1={xa} y1={ROW_A.y - 14} x2={xa} y2={ROW_B.y + ROW_B.h + 16} stroke={SOFT} strokeWidth={1.6} strokeDasharray="5 6" />
          <line x1={xb} y1={ROW_A.y - 14} x2={xb} y2={ROW_B.y + ROW_B.h + 16} stroke={SOFT} strokeWidth={1.6} strokeDasharray="5 6" />
        </g>,
      );
      labels.push(
        <Label key="wfl" x={(xa + xb) / 2} y={474} size={26} fill={INK} op={wFull * (1 - rowsOut)}>
          weights: read in full either way
        </Label>,
      );
    }
  }

  // ── line 6: four pictures from the book ──
  const pOut = smooth(v(scene.panelsOut));
  const panelU = [v(scene.p1), v(scene.p2), v(scene.p3), v(scene.p4)];
  if (panelU[0] > 0.01 && pOut < 1) {
    const pe: ReactNode[] = [];
    const pOp = (i: number) => clamp01(panelU[i] * 1.5) * (1 - pOut);
    const rise = (i: number) => (1 - smooth(panelU[i])) * 24;
    // each picture arrives big in the middle, then steps aside when the next one comes
    const slotU = (i: number) => (i === 3 ? 1 : smooth(panelU[i + 1]));
    const tf = (i: number) => {
      const u = slotU(i);
      const x = lerp(BIG_X[i], PANEL_X[i], u);
      const y = lerp(262, 270, u);
      const k = lerp(BIG_K[i], 1.2, u);
      return `translate(${x},${y}) scale(${k}) translate(${-PANEL_X[i]},-280)`;
    };
    const lit = (i: number) => {
      const next = i < 3 ? panelU[i + 1] : 0;
      return clamp01(panelU[i]) * (1 - 0.6 * smooth(next));
    };
    // 1: the shelf that grows beside the grid that stays
    {
      const cx = PANEL_X[0];
      const op = pOp(0);
      if (op > 0.01) {
        const n = Math.min(25, 8 + Math.floor(clamp01(panelU[0]) * 4 + Math.max(0, t - 73.6) * 3.5));
        const tiles: ReactNode[] = [];
        for (let i = 0; i < n; i++) {
          const r = Math.floor(i / 5);
          const c = i % 5;
          tiles.push(<KVTile key={`k${i}`} x={cx - 135 + c * 28} y={322 - r * 24 + rise(0)} w={24} h={19} keyFill={BLUE} valFill={mix(BLUE, '#ffffff', 0.3)} glow={i === n - 1 ? 0.7 : 0} glowColor={BLUE_LIT} />);
        }
        const vals = [0.5, 0.8, 0.35, 0.9, 0.6, 0.4, 0.7, 0.3, 0.85].map((x, i) => clamp01(x + 0.15 * Math.sin(t * 1.6 + i)));
        pe.push(
          <g key="pn1" opacity={op} transform={tf(0)}>
            {tiles}
            <StateCells x={cx + 25} y={245 + rise(0)} cols={3} rows={3} cell={28} gap={6} values={vals} />
          </g>,
        );
      }
    }
    // 2: a spotlight on one pair, a floodlight over many
    {
      const cx = PANEL_X[1];
      const op = pOp(1);
      if (op > 0.01) {
        const y = 330 + rise(1);
        const tiles: ReactNode[] = [];
        for (let i = 0; i < 7; i++) tiles.push(<KVTile key={`t${i}`} x={cx - 118 + i * 34} y={y} w={26} h={20} keyFill={i === 1 ? GOLD : '#3b4b6e'} valFill={i === 1 ? GOLD_LIT : '#53658c'} glow={i === 1 ? 0.7 : 0} />);
        const spotX = cx - 118 + 34 + 13;
        const fl = 0.55 + 0.15 * Math.sin(t * 2.2);
        pe.push(
          <g key="pn2" opacity={op} transform={tf(1)}>
            <polygon points={`${cx + 50},${y - 150} ${cx + 62},${y - 150} ${cx + 116},${y - 4} ${cx - 50},${y - 4}`} fill={AMBER} opacity={0.22 * fl} />
            <polygon points={`${cx - 64},${y - 150} ${cx - 52},${y - 150} ${spotX + 12},${y - 4} ${spotX - 12},${y - 4}`} fill={BLUE_LIT} opacity={0.5} />
            <circle cx={cx - 58} cy={y - 154} r={9} fill={BLUE_LIT} />
            <circle cx={cx + 56} cy={y - 154} r={9} fill={AMBER_LIT} />
            {tiles}
          </g>,
        );
      }
    }
    // 3: the ratio axis, every published hybrid near the low end
    {
      const cx = PANEL_X[2];
      const op = pOp(2);
      if (op > 0.01) {
        const y = 330 + rise(2);
        const ax0 = cx - 110;
        const ax1 = cx + 110;
        const dots = [
          { r: 0.08, k: 0 },
          { r: 0.125, k: 0 },
          { r: 0.125, k: 1 },
          { r: 0.25, k: 0 },
        ];
        pe.push(
          <g key="pn3" opacity={op} transform={tf(2)}>
            <line x1={ax0} y1={y} x2={ax1} y2={y} stroke={SOFT} strokeWidth={2.5} />
            <line x1={ax0} y1={y - 8} x2={ax0} y2={y + 8} stroke={SOFT} strokeWidth={2} />
            <line x1={ax1} y1={y - 8} x2={ax1} y2={y + 8} stroke={SOFT} strokeWidth={2} />
            <rect x={ax0} y={y - 6} width={(ax1 - ax0) * 0.25} height={12} rx={4} fill={BLUE} opacity={0.35 + 0.15 * Math.sin(t * 2)} />
            {dots.map((d, i) => (
              <circle key={i} cx={ax0 + d.r * (ax1 - ax0)} cy={y - 22 - d.k * 22} r={9} fill={BLUE_LIT} stroke="#0b1020" strokeWidth={2} />
            ))}
            <Label x={ax0} y={y + 30} size={20} fill={DIM} halo={false}>
              0
            </Label>
            <Label x={ax1} y={y + 30} size={20} fill={DIM} halo={false}>
              1
            </Label>
          </g>,
        );
      }
    }
    // 4: the block with attention on top, a cleaned cue arriving
    {
      const cx = PANEL_X[3];
      const op = pOp(3);
      if (op > 0.01) {
        const slabs: ReactNode[] = [];
        for (let j = 3; j >= 0; j--) slabs.push(<Slab key={j} id={ID} x={cx - 85} y={330 - j * 40 + rise(3)} w={150} h={24} d={18} color={j === 3 ? BLUE : AMBER} lit={j === 3 ? BLUE_LIT : AMBER_LIT} glow={j === 3 ? 0.5 : 0} />);
        const ph = (t * 0.45) % 1;
        const cyy = lerp(372, 200, ph) + rise(3);
        const r = lerp(10, 5, ph);
        pe.push(
          <g key="pn4" opacity={op} transform={tf(3)}>
            {slabs}
            <circle cx={cx + 98} cy={cyy} r={r + 6} fill={GOLD} opacity={0.2 * (1 - ph)} />
            <circle cx={cx + 98} cy={cyy} r={r} fill={mix(GOLD, GOLD_LIT, ph)} />
          </g>,
        );
      }
    }
    els.push(<g key="panels">{pe}</g>);
    const caps: [string, string][] = [
      ['two memories,', 'opposite price tags'],
      ['specialists,', 'not rivals'],
      ['a low ratio,', ''],
      ['a placement', 'to test'],
    ];
    caps.forEach((c, i) => {
      const op = pOp(i);
      const col = mix(SOFT, INK, lit(i));
      const u = slotU(i);
      const x = lerp(BIG_X[i], PANEL_X[i], u);
      const y = lerp(490, 444, u);
      const sz = lerp(32, 26, u);
      labels.push(
        <Label key={`cap${i}a`} x={x} y={y} size={sz} fill={col} op={op}>
          {c[0]}
        </Label>,
      );
      if (c[1])
        labels.push(
          <Label key={`cap${i}b`} x={x} y={y + sz * 1.25} size={sz} fill={col} op={op}>
            {c[1]}
          </Label>,
        );
    });
  }

  // ── line 7 extras ──
  if (fin > 0.01) {
    labels.push(
      <Label key="cache" x={70} y={486} size={28} anchor="start" fill={SOFT} op={v(scene.cacheLn)}>
        the cache itself: 24 GB to 3 GB, 8× smaller
      </Label>,
    );
    const bk = v(scene.book);
    els.push(<Book key="book" x={1160} y={500 + Math.sin(t * 2) * 2} s={0.9 * lerp(0.6, 1, clamp01(bk))} op={clamp01(bk * 2)} />);
    labels.push(
      <Label key="bookl" x={1110} y={510} size={26} anchor="end" fill={BLUE_LIT} op={clamp01(bk * 2)}>
        the inference book
      </Label>,
    );
  }

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <defs>
        <pattern id={`${ID}-stripes`} width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={16} height={16} fill="#121b31" />
          <rect width={6} height={16} fill={FAINT} opacity={0.8} />
        </pattern>
      </defs>
      <Vignette id={ID} />
      {els}
      {labels}
    </Camera>
  );
}

export const vizScene = () => scene;
