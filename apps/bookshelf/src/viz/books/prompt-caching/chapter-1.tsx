// Prompt Caching, chapter 1: the transcript becomes a stack of cells that is re-read every turn; each turn's read is
// left standing as a column, the columns make a staircase, and its area is the bill.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ReactElement } from 'react';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  CastDefs,
  Cell,
  DIM,
  Flag,
  GREEN,
  HEAD,
  INK,
  Label,
  MSG,
  NEW,
  PAPER,
  PAPER_INK,
  ReadHead,
  SOFT,
  SYS,
  Shelf,
  ShelfGlow,
  bump,
  clamp01,
  fmt,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'prompt-caching-1';

// ── the example: 1 cell = 1,000 tokens; turn n reads 4 + 3(n − 1) cells ────
const TURNS = 10;
const N = Array.from({ length: TURNS }, (_, i) => 4 + 3 * i); // 4, 7, 10 … 31
const BASE_Y = 500; // the floor the columns stand on

// layouts of the staircase, by how many turns are on the stage
type Layout = { pitch: number; colW: number; gap: number; x0: number };
const L1: Layout = { pitch: 64, colW: 150, gap: 170, x0: 430 };
const L2: Layout = { pitch: 50, colW: 130, gap: 170, x0: 300 };
const L3: Layout = { pitch: 38, colW: 110, gap: 140, x0: 200 };
const L6: Layout = { pitch: 21, colW: 76, gap: 100, x0: 100 };
const L10: Layout = { pitch: 13, colW: 52, gap: 66, x0: 90 };

// the transcript of the first two lines: a system bubble and four messages
type R = { x: number; y: number; w: number; h: number };
const BUB_A: R[] = [
  { x: 100, y: 150, w: 420, h: 80 },
  { x: 230, y: 250, w: 290, h: 54 },
  { x: 100, y: 318, w: 290, h: 54 },
  { x: 230, y: 386, w: 290, h: 54 },
  { x: 100, y: 454, w: 290, h: 40 },
];
const BUB_B: R[] = [
  { x: 440, y: 110, w: 400, h: 70 },
  { x: 570, y: 196, w: 270, h: 46 },
  { x: 440, y: 256, w: 270, h: 46 },
  { x: 570, y: 316, w: 270, h: 46 },
  { x: 440, y: 376, w: 270, h: 46 },
];
const REPLY_B: R = { x: 440, y: 436, w: 270, h: 46 };
const ENV_A = { x: 310, y: 320 };
const SERVER = { x: 850, y: 160, w: 240, h: 320 };
const ENV_S = { x: SERVER.x + SERVER.w / 2, y: SERVER.y + 170 };

// the tape after it falls over at the end
const H_PITCH = 36;
const H_W = 32;
const H_H = 56;
const H_X0 = Math.round((1280 - (N[9] * H_PITCH - 4)) / 2);
const H_Y = 290;
const SAVED = 28; // cells already read in turn 9, filed on the shelf

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // ── line 0: the conversation, the server, the envelope ──
  const bubIn = tl.channel('bubIn', 0);
  const srvIn = tl.channel('srvIn', 0);
  const empty = tl.channel('empty', 0);
  const fold = tl.channel('fold', 0);
  const fly = tl.channel('fly', 0);
  tl.tween(bubIn, 1, { at: 0.05, dur: 1.0, ease: ease.enter });
  tl.tween(srvIn, 1, { at: 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(empty, 1, { at: voice.on(0, 'does not live'), dur: 0.6, ease: ease.enter });
  tl.tween(fold, 1, { at: voice.on(0, 'lives inside'), dur: 0.9, ease: ease.move });
  tl.tween(fly, 1, { at: voice.on(0, 'next request') + 0.3, dur: voice.on(1, 'ships') - voice.on(0, 'next request') - 0.1, ease: ease.move });

  // ── line 1: inside the server, the transcript is read ──
  const zoom = tl.channel('zoom', 0);
  const spill = tl.channel('spill', 0);
  const lblSys = tl.channel('lblSys', 0);
  const lblMsg = tl.channel('lblMsg', 0);
  const scan = tl.channel('scan', 0);
  const replyB = tl.channel('replyB', 0);
  tl.tween(zoom, 1, { at: voice.on(1, 'ships') + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(spill, 1, { at: voice.on(1, 'entire transcript') + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(lblSys, 1, { at: voice.on(1, 'system prompt'), dur: 0.5, ease: ease.enter });
  tl.tween(lblMsg, 1, { at: voice.on(1, 'every message'), dur: 0.5, ease: ease.enter });
  tl.tween(scan, 1, { at: voice.on(1, 'reads'), dur: voice.on(1, 'says') - voice.on(1, 'reads'), ease: ease.linear });
  tl.tween(replyB, 1, { at: voice.on(1, 'says'), dur: 0.6, ease: ease.enter });

  // ── line 2: turn one ──
  const collapse = tl.channel('collapse', 0);
  const flat = tl.channel('flat', 0);
  const turnLbl = tl.channel('turnLbl', 0);
  const unitLbl = tl.channel('unitLbl', 0);
  const head0 = tl.channel('head0', 0);
  const reply = tl.channel('reply', 0);
  tl.tween(collapse, 1, { at: voice.at(2), dur: 0.7, ease: ease.move });
  tl.tween(turnLbl, 1, { at: voice.on(2, 'turn one'), dur: 0.5, ease: ease.enter });
  tl.tween(flat, 1, { at: voice.on(2, 'flattens'), dur: 1.0, ease: ease.move });
  tl.tween(unitLbl, 1, { at: voice.on(2, 'tape of tokens'), dur: 0.5, ease: ease.enter });
  tl.tween(head0, 1, { at: voice.on(2, 'read head'), dur: 0.4, ease: ease.enter });
  tl.tween(reply, 1, { at: voice.on(2, 'reply'), dur: 0.8, ease: ease.enter });

  // ── the columns: each turn is copied to the right, gets three new cells, and is swept ──
  const lay = tl.channel<Layout>('lay', L1);
  const slide = N.map((_, i) => tl.channel(`slide${i}`, 0));
  const drop = N.map((_, i) => tl.channel(`drop${i}`, 0));
  const sweep = N.map((_, i) => tl.channel(`sweep${i}`, 0));
  const turn = (i: number, at: number, sweepAt: number, sweepDur: number, slideDur = 0.8) => {
    tl.tween(slide[i], 1, { at, dur: slideDur, ease: ease.move });
    tl.tween(drop[i], 1, { at: at + slideDur * 0.45, dur: 0.5, ease: ease.enter });
    tl.tween(sweep[i], 1, { at: sweepAt, dur: sweepDur, ease: ease.linear });
  };
  tl.tween(sweep[0], 1, { at: voice.on(2, 'sweeps'), dur: 1.7, ease: ease.linear });

  // line 3: turn two
  tl.tween(lay, L2, { at: voice.at(3), dur: 0.9, ease: ease.move });
  turn(1, voice.at(3), voice.on(3, 're-reads'), 1.8);
  const badge2 = tl.channel('badge2', 0);
  const price = tl.channel('price', 0);
  const p2 = tl.channel('p2', 0);
  tl.tween(p2, 1, { at: voice.on(3, 'appends'), dur: 0.5, ease: ease.enter });
  tl.tween(badge2, 1, { at: voice.on(3, 'a moment ago'), dur: 0.5, ease: ease.pop });
  tl.tween(price, 1, { at: voice.on(3, 'full price'), dur: 0.5, ease: ease.pop });
  tl.tween(p2, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(badge2, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(price, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });

  // line 4: turn three, then four and five, turn after turn
  tl.tween(lay, L3, { at: voice.at(4), dur: 0.9, ease: ease.move });
  turn(2, voice.at(4), voice.at(4) + 0.9, 1.5);
  const stateless = tl.channel('stateless', 0);
  const badge3 = tl.channel('badge3', 0);
  tl.tween(stateless, 1, { at: voice.on(4, 'stateless'), dur: 0.5, ease: ease.pop });
  tl.tween(badge3, 1, { at: voice.at(4) + 2.4, dur: 0.4, ease: ease.pop });
  tl.tween(badge3, 0, { at: voice.on(4, 'turn after turn'), dur: 0.3, ease: ease.enter });
  tl.tween(lay, L6, { at: voice.on(4, 'turn after turn'), dur: 1.0, ease: ease.move });
  turn(3, voice.on(4, 'turn after turn'), voice.on(4, 'turn after turn') + 0.7, 1.0, 0.7);
  turn(4, voice.on(4, 'same opening') + 0.1, voice.on(4, 'same opening') + 0.8, 1.1, 0.6);
  tl.tween(stateless, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });

  // line 5: turn six, mostly history
  turn(5, voice.at(5), voice.on(5, 'head'), 2.2, 0.7);
  const p6 = tl.channel('p6', 0);
  const seen = tl.channel('seen', 0);
  tl.tween(p6, 1, { at: voice.on(5, 'six'), dur: 0.5, ease: ease.enter });
  tl.tween(seen, 1, { at: voice.on(5, 'almost everything'), dur: 0.8, ease: ease.move });
  tl.tween(p6, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(seen, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });

  // line 6: the system prompt alone, read six times
  const focus = tl.channel('focus', 0);
  const pulse = tl.channel('pulse', 0);
  const p7 = tl.channel('p7', 0);
  const never = tl.channel('never', 0);
  tl.tween(focus, 1, { at: voice.on(6, 'system prompt'), dur: 0.7, ease: ease.move });
  tl.tween(p7, 1, { at: voice.on(6, 'system prompt'), dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(6, 'six turns'), dur: voice.after(6, 'tokens') - voice.on(6, 'six turns'), ease: ease.linear });
  tl.tween(never, 1, { at: voice.on(6, 'nothing'), dur: 0.5, ease: ease.enter });
  tl.tween(focus, 0, { at: voice.at(7), dur: 0.7, ease: ease.move });
  tl.tween(p7, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });
  tl.tween(never, 0, { at: voice.at(7), dur: 0.4, ease: ease.enter });

  // line 7: the staircase and its area
  const nums = tl.channel('nums', 0);
  const stair = tl.channel('stair', 0);
  const area = tl.channel('area', 0);
  const t7a = tl.channel('t7a', 0);
  const t7b = tl.channel('t7b', 0);
  tl.tween(nums, 1, { at: voice.on(7, 'each turn'), dur: 1.4, ease: ease.linear });
  tl.tween(stair, 1, { at: voice.on(7, 'staircase'), dur: 1.2, ease: ease.draw });
  tl.tween(area, 1, { at: voice.on(7, 'the bill'), dur: 1.3, ease: ease.linear });
  tl.tween(t7a, 1, { at: voice.on(7, 'the bill'), dur: 0.5, ease: ease.enter });
  tl.tween(t7b, 1, { at: voice.on(7, 'area'), dur: 0.5, ease: ease.enter });

  // line 8: on to ten turns; read once against re-read every turn
  const t8a = tl.channel('t8a', 0);
  const t8b = tl.channel('t8b', 0);
  const once = tl.channel('once', 0);
  const quad = tl.channel('quad', 0);
  tl.tween(t7a, 0, { at: voice.on(8, 're-read tax') - 0.35, dur: 0.3, ease: ease.enter });
  tl.tween(t8a, 1, { at: voice.on(8, 're-read tax'), dur: 0.5, ease: ease.pop });
  const longAt = voice.on(8, 'long conversations');
  tl.tween(t7b, 0, { at: longAt, dur: 0.4, ease: ease.enter });
  tl.tween(lay, L10, { at: longAt, dur: 1.0, ease: ease.move });
  for (let k = 0; k < 4; k++) turn(6 + k, longAt + 0.6 * k, longAt + 0.6 * k + 0.25, 0.45, 0.35);
  tl.tween(once, 1, { at: voice.on(8, 'linearly'), dur: 0.9, ease: ease.move });
  tl.tween(t8b, 1, { at: longAt + 2.7, dur: 0.5, ease: ease.enter });
  tl.tween(quad, 1, { at: voice.on(8, 'quadratically'), dur: 1.4, ease: ease.linear });

  // line 9: the staircase goes, the last tape falls onto its side and onto a shelf
  const clear = tl.channel('clear', 0);
  const topple = tl.channel('topple', 0);
  const shelf = tl.channel('shelf', 0);
  const flag = tl.channel('flag', 0);
  const headH = tl.channel('headH', 0);
  const sweepH = tl.channel('sweepH', 0);
  const title = tl.channel('title', 0);
  tl.tween(clear, 1, { at: voice.at(9), dur: 0.7, ease: ease.move });
  tl.tween(topple, 1, { at: voice.at(9), dur: 1.1, ease: ease.move });
  tl.tween(shelf, 1, { at: voice.on(9, 'saved'), dur: 0.8, ease: ease.move });
  tl.tween(flag, 1, { at: voice.on(9, 'prefix'), dur: 0.5, ease: ease.pop });
  tl.tween(headH, 1, { at: voice.on(9, 'picked'), dur: 0.3, ease: ease.enter });
  tl.tween(sweepH, 1, { at: voice.on(9, 'picked') + 0.3, dur: 1.0, ease: ease.linear });
  tl.tween(headH, 0, { at: voice.on(9, 'picked') + 1.4, dur: 0.4, ease: ease.enter });
  tl.tween(title, 1, { at: voice.on(9, 'prompt caching'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, bubIn, srvIn, empty, fold, fly, zoom, spill, lblSys, lblMsg, scan, replyB, collapse, flat, turnLbl,
    unitLbl, head0, reply, lay, slide, drop, sweep, badge2, price, p2, stateless, badge3, p6, seen, focus, pulse, p7,
    never, nums, stair, area, t7a, t7b, t8a, t8b, once, quad, clear, topple, shelf, flag, headH, sweepH, title,
  };
}
const scene = buildScene();

// ── small drawings for this chapter ───────────────────────────────────────
function Bubble({ r, fill, lit, opacity, life, k }: { r: R; fill: string; lit: number; opacity: number; life: number; k: number }) {
  if (opacity <= 0.003 || r.w < 2) return null;
  const left = k % 2 === 0;
  const tx = left ? r.x + 18 : r.x + r.w - 18;
  const tail = `M${tx - 8},${r.y + r.h - 2} L${tx + (left ? -12 : 12)},${r.y + r.h + 10} L${tx + 8},${r.y + r.h - 2} Z`;
  const lines = r.h > 50 ? [0.36, 0.56, 0.76] : [0.42, 0.68];
  const marks = lines
    .map((f, i) => `M${r.x + r.w * 0.08},${r.y + r.h * f} h${r.w * (0.78 - 0.18 * ((i + k) % 3)) }`)
    .join('');
  const c = mix(fill, HEAD, 0.75 * lit);
  return (
    <g opacity={opacity} transform={`translate(0,${Math.sin(life * 0.9 + k) * 1.5})`}>
      <path d={tail} fill={c} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={Math.min(18, r.h / 2)} fill={c} stroke={mix(c, '#ffffff', 0.4)} strokeWidth={1.2} />
      <rect x={r.x + 3} y={r.y + 2} width={r.w - 6} height={r.h * 0.42} rx={Math.min(14, r.h / 2)} fill={`url(#${UID}-gloss)`} />
      <path d={marks} stroke={mix(c, '#0b1020', 0.45)} strokeWidth={Math.max(3, r.h * 0.08)} strokeLinecap="round" opacity={0.55} />
    </g>
  );
}

function Server({ opacity, scale, empty, life }: { opacity: number; scale: number; empty: number; life: number }) {
  if (opacity <= 0.003) return null;
  const { x, y, w, h } = SERVER;
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g opacity={opacity} transform={`translate(${cx},${cy}) scale(${scale}) translate(${-cx},${-cy})`}>
      <rect x={x + 6} y={y + 10} width={w} height={h} rx={18} fill="#000000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={18} fill="#1b2333" stroke="#55627a" strokeWidth={2} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={40} rx={15} fill={`url(#${UID}-gloss)`} opacity={0.35} />
      {[0, 1, 2].map((i) => {
        const ly = y + 30 + i * 36;
        const on = 0.5 + 0.5 * Math.sin(life * (2.1 + i * 0.7) + i * 2);
        return (
          <g key={i}>
            <rect x={x + 22} y={ly} width={w - 44} height={22} rx={5} fill="#0e1420" stroke="#36425a" />
            <circle cx={x + w - 38} cy={ly + 11} r={4.5} fill={i === 1 ? '#f4b740' : GREEN} opacity={0.35 + 0.65 * on} />
            <rect x={x + 34} y={ly + 9} width={60} height={4} rx={2} fill="#36425a" />
          </g>
        );
      })}
      <rect
        x={x + 22}
        y={y + 160}
        width={w - 44}
        height={130}
        rx={10}
        fill="#0a0f18"
        stroke={empty > 0 ? mix('#36425a', '#cfd7e4', empty) : '#36425a'}
        strokeWidth={2}
        strokeDasharray={empty > 0 ? '7 6' : undefined}
      />
      <Label x={cx} y={y + 234} size={26} anchor="middle" color={SOFT} opacity={empty}>
        nothing kept
      </Label>
    </g>
  );
}

function Envelope({ x, y, s, opacity }: { x: number; y: number; s: number; opacity: number }) {
  if (opacity <= 0.003 || s <= 0.01) return null;
  const w = 190 * s;
  const h = 120 * s;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2 + 4} y={y - h / 2 + 6} width={w} height={h} rx={8 * s} fill="#000000" opacity={0.3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8 * s} fill={PAPER} />
      <path d={`M${x - w / 2},${y - h / 2} L${x},${y + h * 0.08} L${x + w / 2},${y - h / 2}`} fill="none" stroke="#b9b2a0" strokeWidth={2.5 * s} />
      <path d={`M${x - w / 2},${y + h / 2} L${x - w * 0.1},${y}`} stroke="#d4cdbb" strokeWidth={2 * s} />
      <path d={`M${x + w / 2},${y + h / 2} L${x + w * 0.1},${y}`} stroke="#d4cdbb" strokeWidth={2 * s} />
    </g>
  );
}

function PriceTag({ x, y, text, s, color }: { x: number; y: number; text: string; s: number; color: string }) {
  if (s <= 0.01) return null;
  const w = text.length * 13 + 44;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d={`M0,0 L18,-20 H${w} V20 H18 Z`} fill={color} stroke="#ffffff" strokeOpacity={0.4} />
      <circle cx={16} cy={0} r={4} fill="#121826" />
      <text x={30} y={8} fontSize={23} fontWeight={700} fill={PAPER_INK} fontFamily="inherit">
        {text}
      </text>
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const life = g(scene.life);
  const lay = g(scene.lay);
  const { pitch, colW, gap, x0 } = lay;
  const cellH = pitch * 0.8;
  const simple = pitch < 30;
  const colLeft = (i: number) => x0 + i * gap;
  const cellTop = (j: number) => BASE_Y - j * pitch - cellH;

  const slide = scene.slide.map((c) => g(c));
  const drop = scene.drop.map((c) => g(c));
  const sweep = scene.sweep.map((c) => g(c));
  const flat = g(scene.flat);
  const collapse = g(scene.collapse);
  const spill = g(scene.spill);
  const fold = g(scene.fold);
  const fly = g(scene.fly);
  const zoom = g(scene.zoom);
  const scan = g(scene.scan);
  const reply = g(scene.reply);
  const seen = g(scene.seen);
  const focus = g(scene.focus);
  const pulse = g(scene.pulse);
  const area = g(scene.area);
  const nums = g(scene.nums);
  const stair = g(scene.stair);
  const clear = g(scene.clear);
  const topple = g(scene.topple);
  const quad = g(scene.quad);
  const once = g(scene.once);
  const shelfP = g(scene.shelf);
  const sweepH = g(scene.sweepH);

  const nodes: ReactElement[] = [];

  // ── lines 0–1: the transcript as bubbles ──
  const bubOp = g(scene.bubIn);
  const showA = fold < 1 && spill === 0;
  const bubbles: ReactElement[] = [];
  for (let k = 0; k < 5; k++) {
    const fill = k === 0 ? SYS : MSG;
    if (showA) {
      const u = smooth(fold);
      const a = BUB_A[k];
      const sc = 1 - 0.85 * u;
      const cx = lerp(a.x + a.w / 2, ENV_A.x, u);
      const cy = lerp(a.y + a.h / 2, ENV_A.y, u);
      const r = { x: cx - (a.w * sc) / 2, y: cy - (a.h * sc) / 2, w: a.w * sc, h: a.h * sc };
      bubbles.push(<Bubble key={k} r={r} fill={fill} lit={0} opacity={stag(bubOp, k, 5, 2) * (1 - u)} life={life} k={k} />);
    } else if (spill > 0 && flat < 1) {
      const u = stag(spill, k, 5, 2);
      const b = BUB_B[k];
      const sc = lerp(0.15, 1, u);
      const cx = lerp(ENV_S.x, b.x + b.w / 2, u);
      const cy = lerp(ENV_S.y, b.y + b.h / 2, u);
      const r = { x: cx - (b.w * sc) / 2, y: cy - (b.h * sc) / 2, w: b.w * sc, h: b.h * sc };
      const scanY = lerp(96, 436, scan);
      const lit = scan > 0 && scan < 1 ? clamp01(1 - Math.abs(scanY - (b.y + b.h / 2)) / (b.h * 0.8)) : 0;
      const gone = k === 0 ? 0 : collapse;
      if (k === 0 && flat > 0) continue;
      const rr = gone > 0 ? { x: r.x + (r.w * gone) / 2, y: r.y + (r.h * gone) / 2, w: r.w * (1 - gone), h: r.h * (1 - gone) } : r;
      bubbles.push(<Bubble key={k} r={rr} fill={fill} lit={lit} opacity={clamp01(u * 3) * (1 - gone)} life={life} k={k} />);
    }
  }
  const replyBubble = g(scene.replyB);
  if (replyBubble > 0 && collapse < 1) {
    const sc = replyBubble * (1 - collapse);
    const r = REPLY_B;
    bubbles.push(
      <Bubble
        key="reply"
        r={{ x: r.x + (r.w * (1 - sc)) / 2, y: r.y + (r.h * (1 - sc)) / 2, w: r.w * sc, h: r.h * sc }}
        fill={NEW}
        lit={0}
        opacity={1 - collapse}
        life={life}
        k={0}
      />,
    );
  }
  // the system bubble splitting into four cells
  if (flat > 0 && flat < 1) {
    const b = BUB_B[0];
    for (let j = 0; j < 4; j++) {
      const u = smooth(clamp01(flat * 1.3 - j * 0.1));
      const from = { x: b.x + j * (b.w / 4), y: b.y, w: b.w / 4 - 4, h: b.h };
      const to = { x: colLeft(0), y: cellTop(j), w: colW, h: cellH };
      nodes.push(
        <Cell
          key={`m${j}`}
          uid={UID}
          x={lerp(from.x, to.x, u)}
          y={lerp(from.y, to.y, u) - Math.sin(Math.PI * u) * 40}
          w={lerp(from.w, to.w, u)}
          h={lerp(from.h, to.h, u)}
          fill={SYS}
          seed={j}
        />,
      );
    }
  }

  // ── the columns ──
  const fadeOld = clear;
  const sweepingIdx = sweep.findIndex((v) => v > 0 && v < 1);
  for (let i = 0; i < TURNS; i++) {
    if (i === 0 ? flat < 1 : slide[i] <= 0) continue;
    if (i === TURNS - 1 && topple > 0) continue; // drawn lying down below
    const n = N[i];
    const prevN = i === 0 ? 0 : N[i - 1];
    const carry = i === 1 ? 5 : prevN;
    const hp = sweep[i] * n;
    const sweeping = sweep[i] > 0 && sweep[i] < 1;
    const op = i < TURNS - 1 ? 1 - fadeOld : 1;
    if (op <= 0.003) continue;
    const shrink = i < TURNS - 1 ? 1 - 0.6 * fadeOld : 1;
    const areaT = i < 6 ? stag(area, i, 6, 1.5) : 0;
    for (let j = 0; j < n; j++) {
      let x = colLeft(i);
      let y = BASE_Y - (BASE_Y - cellTop(j)) * shrink;
      let cop = 1;
      if (i > 0 && j < carry) x = lerp(colLeft(i - 1), colLeft(i), slide[i]);
      if (i > 0 && j >= carry) {
        y -= (1 - drop[i]) * 90;
        cop = drop[i];
      }
      let fill = j < 4 ? SYS : i > 0 && j >= n - 3 ? NEW : MSG;
      if (i > 0 && j >= 4 && j >= prevN - 3 && j < prevN && i !== 1) fill = mix(NEW, MSG, slide[i]);
      const lit = sweeping ? clamp01(1 - Math.abs(hp - (j + 0.5)) / 1.2) : 0;
      // the orange of the bill: earlier turns tint all at once, later ones as the head passes
      const tint = i < 6 ? areaT : area > 0 ? clamp01(hp - j) : 0;
      if (tint > 0) fill = mix(fill, HEAD, 0.62 * tint);
      if (tint > 0 && quad > 0) fill = mix(fill, '#ffc08f', 0.45 * bump(quad * 2 - (i / TURNS) * 0.8));
      let edge: string | undefined;
      if (i === 5 && seen > 0) {
        if (j < 16) fill = mix(fill, '#363d4b', 0.6 * seen);
        else edge = mix(mix(fill, '#ffffff', 0.45), '#ffffff', seen);
      }
      if (focus > 0) {
        if (j < 4) {
          const hit = i < 6 ? bump(pulse * 6.6 - i) : 0;
          if (hit > 0.02) edge = mix('#9cc4ff', '#ffffff', hit);
          fill = mix(fill, '#8fb9ff', 0.5 * hit);
        } else fill = mix(fill, '#232a37', 0.62 * focus);
      }
      nodes.push(
        <Cell
          key={`c${i}-${j}`}
          uid={UID}
          x={x}
          y={y}
          w={colW}
          h={cellH * shrink}
          fill={fill}
          lit={lit}
          opacity={cop * op}
          simple={simple}
          seed={i * 7 + j}
          sheen={Math.sin(life * 1.3 - j * 0.35 + i * 0.6)}
          edge={edge}
        />,
      );
    }
  }
  // the reply cell, before the next turn carries it away
  if (reply > 0 && slide[1] <= 0) {
    const sc = smooth(reply);
    nodes.push(
      <Cell key="reply" uid={UID} x={colLeft(0)} y={cellTop(4) - (1 - sc) * 30} w={colW} h={cellH} fill={NEW} opacity={sc} seed={11} edge="#ffffff" />,
    );
    for (let d = 0; d < 4; d++) {
      const u = clamp01(reply * 1.6 - d * 0.15);
      if (u > 0 && u < 1)
        nodes.push(<circle key={`rd${d}`} cx={colLeft(0) + colW / 2} cy={lerp(cellTop(3), cellTop(4) + cellH / 2, u)} r={4} fill="#ffffff" opacity={1 - u} />);
    }
  }

  // the read head, as a blade sweeping up a column
  let head: ReactElement | null = null;
  const h0 = g(scene.head0);
  if (sweepingIdx >= 0 || (h0 > 0 && sweep[0] === 0)) {
    const i = sweepingIdx >= 0 ? sweepingIdx : 0;
    const v = sweepingIdx >= 0 ? sweep[i] : 0;
    const op = sweepingIdx >= 0 ? clamp01(Math.min(v, 1 - v) * 30) : h0;
    const hy = BASE_Y - v * N[i] * pitch + (pitch - cellH) * 0.5;
    head = <ReadHead uid={UID} orient="h" at={hy} from={colLeft(i) - 16} to={colLeft(i) + colW + 16} opacity={op} shimmer={life * 7} />;
  }

  // the staircase outline over the finished columns
  let stairPath: ReactElement | null = null;
  if (stair > 0 && fadeOld < 1) {
    let last = -1;
    for (let i = 0; i < TURNS; i++) if (sweep[i] >= 1 && (i < 6 || area > 0)) last = i;
    if (topple > 0) last = Math.min(last, TURNS - 2);
    if (last >= 0) {
      const top = (i: number) => BASE_Y - N[i] * pitch + (pitch - cellH) - 6;
      let d = `M${colLeft(0) - 6},${BASE_Y} V${top(0)}`;
      for (let i = 0; i < last; i++) d += ` H${colLeft(i + 1) - 6} V${top(i + 1)}`;
      d += ` H${colLeft(last) + colW + 6} V${BASE_Y}`;
      stairPath = (
        <path d={d} fill="none" stroke="#ffd9b8" strokeWidth={3} strokeLinejoin="round" opacity={1 - fadeOld} pathLength={1} strokeDasharray={`${stair} 2`} />
      );
    }
  }

  // the numbers on top of the columns (thousands of tokens)
  const numLabels: ReactElement[] = [];
  for (let i = 0; i < TURNS; i++) {
    const shown = i < 6 ? stag(nums, i, 6, 1) : nums >= 1 && sweep[i] >= 1 ? 1 : 0;
    if (shown <= 0 || (i === TURNS - 1 && topple > 0)) continue;
    const op = shown * (1 - fadeOld);
    numLabels.push(
      <Label key={`n${i}`} x={colLeft(i) + colW / 2} y={BASE_Y - N[i] * pitch + (pitch - cellH) - 14} size={22} anchor="middle" color="#ffe2c8" weight={700} opacity={op}>
        {N[i]}
      </Label>,
    );
  }

  // the "read once" column beside the staircase: every token read a single time
  const onceNodes: ReactElement[] = [];
  if (once > 0 && fadeOld < 1) {
    const ox = 790;
    for (let j = 0; j < N[9]; j++) {
      const u = stag(once, j, N[9], 6);
      if (u <= 0) continue;
      onceNodes.push(
        <Cell key={`o${j}`} uid={UID} x={ox} y={cellTop(j)} w={colW} h={cellH} fill={j < 4 ? SYS : MSG} opacity={u * (1 - fadeOld)} simple seed={j} />,
      );
    }
  }

  // ── line 9: the last tape on its side, on a shelf ──
  const lying: ReactElement[] = [];
  if (topple > 0) {
    const i = TURNS - 1;
    const n = N[i];
    for (let j = 0; j < n; j++) {
      const u = smooth(clamp01(topple * 1.4 - (j / n) * 0.4));
      const fx = colLeft(i);
      const fy = cellTop(j);
      const tx = H_X0 + j * H_PITCH;
      let fill = j < 4 ? SYS : j >= n - 3 ? NEW : MSG;
      const wasTint = mix(fill, HEAD, 0.62);
      fill = mix(wasTint, fill, u);
      const passed = clamp01(sweepH * 3 - (j - SAVED));
      const litNow = j >= SAVED ? passed : 0;
      lying.push(
        <Cell
          key={`h${j}`}
          uid={UID}
          x={lerp(fx, tx, u)}
          y={lerp(fy, H_Y, u) - Math.sin(Math.PI * u) * 50}
          w={lerp(colW, H_W, u)}
          h={lerp(cellH, H_H, u)}
          fill={fill}
          lit={litNow}
          seed={j}
          sheen={Math.sin(life * 1.3 - j * 0.35)}
        />,
      );
    }
  }
  const shelfW = SAVED * H_PITCH + 24;
  const shelfX = H_X0 - 14;
  const headHop = g(scene.headH);
  const hx = H_X0 + SAVED * H_PITCH - 2 + sweepH * 3 * H_PITCH;

  // ── text ──
  const unit = g(scene.unitLbl);
  const turnLbl = g(scene.turnLbl);
  const p2 = g(scene.p2);
  const p6 = g(scene.p6);
  const p7 = g(scene.p7);
  const t7a = g(scene.t7a);
  const t7b = g(scene.t7b);
  const t8a = g(scene.t8a);
  const t8b = g(scene.t8b);
  const counter = (i: number) => Math.min(N[i], Math.floor(sweep[i] * N[i] + 1e-6)) * 1000;
  const PX = 790;
  const sysLblU = smooth(flat);
  const sysLblOp = g(scene.lblSys) * (1 - clamp01((s.t - voice.at(4)) / 0.4));
  const sysLblX = lerp(420, colLeft(0) - 18, sysLblU);
  const sysLblY = lerp(BUB_B[0].y + 44, cellTop(1) + cellH * 0.5 + 10, sysLblU);
  const msgOp = g(scene.lblMsg) * (1 - collapse);
  const env = (() => {
    if (fold <= 0) return null;
    const u = smooth(fly);
    const x = lerp(ENV_A.x, ENV_S.x, u);
    const y = lerp(ENV_A.y, ENV_S.y, u) - Math.sin(Math.PI * u) * 90;
    const sc = lerp(0.3, 1, clamp01(fold * 1.5)) * lerp(1, 0.45, clamp01((fly - 0.75) * 4));
    const op = clamp01(fold * 2) * (1 - clamp01((fly - 0.9) * 10));
    return { x, y, sc, op };
  })();

  return (
    <g>
      <CastDefs uid={UID} />
      {/* the server, swelling around us as we go inside it */}
      <Server opacity={g(scene.srvIn) * (1 - zoom)} scale={1 + 2.6 * zoom * zoom} empty={g(scene.empty)} life={life} />
      <Label x={SERVER.x + SERVER.w / 2} y={SERVER.y - 44} size={32} anchor="middle" color={SOFT} opacity={g(scene.srvIn) * (1 - clamp01(zoom * 3))}>
        server
      </Label>
      <Label x={SERVER.x + SERVER.w / 2} y={SERVER.y - 14} size={22} anchor="middle" color={DIM} opacity={g(scene.srvIn) * (1 - clamp01(zoom * 3))}>
        Messages API
      </Label>
      <Label x={310} y={124} size={30} anchor="middle" color={SOFT} opacity={bubOp * (1 - clamp01(fold * 2))}>
        your chat
      </Label>
      {env && <Envelope x={env.x} y={env.y} s={env.sc} opacity={env.op} />}
      {env && (
        <Label x={env.x} y={env.y + 92 * env.sc} size={26} anchor="middle" color={SOFT} opacity={env.op * clamp01((fold - 0.5) * 2) * (1 - clamp01((fly - 0.7) * 5))}>
          next request
        </Label>
      )}
      {bubbles}
      {scan > 0 && scan < 1 && <ReadHead uid={UID} orient="h" at={lerp(96, 436, scan)} from={410} to={870} opacity={clamp01(Math.min(scan, 1 - scan) * 20)} shimmer={life * 7} />}
      <Label x={sysLblX} y={sysLblY} size={28} anchor="end" color="#9cc4ff" opacity={sysLblOp}>
        system prompt
      </Label>
      <Label x={420} y={315} size={28} anchor="end" color={SOFT} opacity={msgOp}>
        messages
      </Label>
      <Label x={REPLY_B.x + REPLY_B.w + 18} y={REPLY_B.y + 32} size={26} color={INK} opacity={replyBubble * (1 - collapse)}>
        reply
      </Label>

      {/* the columns */}
      {stairPath}
      {nodes}
      {onceNodes}
      {head}
      {numLabels}

      {/* turn numbers under the columns */}
      {turnLbl > 0 && (
        <g opacity={turnLbl * (1 - nums)}>
          <Label x={colLeft(0) - 14} y={BASE_Y + 34} size={22} anchor="end" color={DIM}>
            turn
          </Label>
          {N.map((_, i) =>
            (i === 0 || slide[i] > 0) && !(i === 9 && topple > 0) ? (
              <Label key={i} x={colLeft(i) + colW / 2} y={BASE_Y + 34} size={22} anchor="middle" color={SOFT} opacity={i === 0 ? 1 : slide[i]}>
                {i + 1}
              </Label>
            ) : null,
          )}
        </g>
      )}

      <Label x={60} y={64} size={22} color={DIM} opacity={unit}>
        1 cell = 1,000 tokens · an example
      </Label>

      {/* turn 1 */}
      <g opacity={(sweep[0] > 0 ? 1 : 0) * (1 - clamp01((s.t - voice.at(3)) / 0.4))}>
        <Label x={PX} y={330} size={96} weight={700} color={HEAD} font={mono}>
          {fmt(counter(0))}
        </Label>
        <Label x={PX} y={378} size={28} color={SOFT}>
          tokens read
        </Label>
      </g>
      <Label x={colLeft(0) + colW + 18} y={cellTop(4) + cellH * 0.62} size={26} color={INK} opacity={reply * (1 - clamp01((s.t - voice.at(3)) / 0.4))}>
        reply
      </Label>

      {/* turn 2 */}
      <g opacity={p2}>
        {sweep[1] > 0 && (
          <Label x={PX} y={320} size={96} weight={700} color={HEAD} font={mono}>
            {fmt(counter(1))}
          </Label>
        )}
        {sweep[1] > 0 && (
          <Label x={PX} y={366} size={28} color={SOFT}>
            tokens read
          </Label>
        )}
        <Label x={PX} y={410} size={30} color={SOFT} font={mono} opacity={clamp01((sweep[1] - 0.98) * 50)}>
          = 4,000 + 3,000
        </Label>
        <Label x={colLeft(1) + colW + 18} y={cellTop(5) - 8} size={26} color={INK} opacity={sweep[1] >= 1 ? 0 : 1}>
          reply +
        </Label>
        <Label x={colLeft(1) + colW + 18} y={cellTop(5) + 24} size={26} color={INK} opacity={sweep[1] >= 1 ? 0 : 1}>
          new message
        </Label>
      </g>
      {(() => {
        const b = g(scene.badge2);
        const pr = g(scene.price);
        if (b <= 0 && pr <= 0) return null;
        const bx = colLeft(1) + colW + 14;
        return (
          <g>
            <g opacity={b}>
              <path d={`M${bx},${cellTop(3)} h8 V${BASE_Y} h-8`} fill="none" stroke="#ffd9b8" strokeWidth={2.5} />
              <Label x={bx + 20} y={cellTop(2) + 6} size={40} weight={800} color={HEAD}>
                ×2
              </Label>
              <Label x={bx + 20} y={cellTop(2) + 36} size={22} color={SOFT}>
                read twice
              </Label>
            </g>
            <PriceTag x={bx + 20} y={cellTop(0) + cellH * 0.55} text="full price" s={pr} color="#ffb070" />
          </g>
        );
      })()}

      {/* turn 3 */}
      <Label x={PX} y={250} size={76} weight={800} color={INK} opacity={g(scene.stateless)}>
        stateless
      </Label>
      {(() => {
        const b = g(scene.badge3);
        if (b <= 0) return null;
        const bx = colLeft(2) + colW + 14;
        return (
          <g opacity={b}>
            <path d={`M${bx},${cellTop(3)} h8 V${BASE_Y} h-8`} fill="none" stroke="#ffd9b8" strokeWidth={2.5} />
            <Label x={bx + 20} y={cellTop(1) + 10} size={40} weight={800} color={HEAD}>
              ×3
            </Label>
          </g>
        );
      })()}

      {/* turn 6 */}
      <g opacity={p6}>
        <Label x={100} y={130} size={30} color={SOFT}>
          turn 6
        </Label>
        <Label x={100} y={172} size={26} color={SOFT} font={mono}>
          4,000 + 3,000 × 5
        </Label>
        <Label x={100} y={236} size={64} weight={700} color={INK} font={mono}>
          = 19,000
        </Label>
        <Label x={100} y={272} size={26} color={SOFT}>
          tokens
        </Label>
      </g>
      {seen > 0 && (
        <g opacity={seen}>
          <path d={`M${colLeft(5) + colW + 12},${cellTop(15)} h8 V${BASE_Y} h-8`} fill="none" stroke={DIM} strokeWidth={2.5} />
          <Label x={colLeft(5) + colW + 34} y={cellTop(9)} size={52} weight={700} color={SOFT} font={mono}>
            16,000
          </Label>
          <Label x={colLeft(5) + colW + 34} y={cellTop(9) + 34} size={26} color={DIM}>
            seen before
          </Label>
          <path d={`M${colLeft(5) + colW + 12},${cellTop(18)} h8 V${cellTop(16) + cellH} h-8`} fill="none" stroke="#ffffff" strokeWidth={2.5} />
          <Label x={colLeft(5) + colW + 34} y={cellTop(17) + 12} size={28} weight={700} color={INK}>
            3,000 new
          </Label>
        </g>
      )}

      {/* the system prompt, read six times */}
      {(() => {
        if (p7 <= 0) return null;
        const count = Math.max(1, Math.min(6, Math.floor(pulse * 6.6 + 0.5)));
        const x = colLeft(5) + colW + 30;
        return (
          <g opacity={p7}>
            <line x1={colLeft(0)} y1={cellTop(2) - (pitch - cellH) / 2} x2={colLeft(5) + colW} y2={cellTop(2) - (pitch - cellH) / 2} stroke="#cfe0ff" strokeWidth={2} strokeDasharray="4 6" opacity={0.8} />
            <Label x={x} y={250} size={30} color={SOFT}>
              read
            </Label>
            <Label x={x} y={355} size={120} weight={800} color="#9cc4ff" font={mono}>
              {pulse > 0 ? String(count) : ''}
            </Label>
            <Label x={x + 86} y={355} size={30} color={SOFT} opacity={pulse > 0 ? 1 : 0}>
              times
            </Label>
            <Label x={x} y={cellTop(1) + 4} size={30} weight={700} color="#9cc4ff">
              same 4 cells
            </Label>
            <Label x={x} y={cellTop(1) - 36} size={24} color={GREEN} opacity={g(scene.never)}>
              never changed
            </Label>
          </g>
        );
      })()}

      {/* the bill is the area */}
      <Label x={100} y={130} size={30} weight={700} color="#ffd9b8" opacity={t7a * (1 - fadeOld)}>
        the bill = the area
      </Label>
      <g opacity={t7b * (1 - fadeOld)}>
        <Label x={100} y={172} size={26} color={SOFT} font={mono}>
          4+7+10+13+16+19
        </Label>
        <Label x={100} y={236} size={64} weight={700} color={HEAD} font={mono}>
          = 69,000
        </Label>
      </g>

      {/* the re-read tax */}
      <Label x={100} y={140} size={36} weight={800} color={HEAD} opacity={t8a * (1 - fadeOld)}>
        re-read tax
      </Label>
      <g opacity={t8b * (1 - fadeOld)}>
        <Label x={100} y={212} size={64} weight={700} color={HEAD} font={mono}>
          175,000
        </Label>
        <Label x={100} y={248} size={24} color={SOFT}>
          re-read each turn
        </Label>
      </g>
      <g opacity={clamp01(once * 2) * (1 - fadeOld)}>
        <Label x={866} y={330} size={28} color={SOFT}>
          read once
        </Label>
        <Label x={866} y={396} size={64} weight={700} color={INK} font={mono}>
          31,000
        </Label>
      </g>

      {/* the shelf */}
      <ShelfGlow uid={UID} x={shelfX} y={H_Y + H_H / 2} w={shelfW * shelfP} h={80} opacity={shelfP} />
      {lying}
      <Shelf uid={UID} x={shelfX} y={H_Y + H_H + 10} w={shelfW * smooth(shelfP)} opacity={clamp01(shelfP * 3)} />
      <Label x={shelfX + shelfW / 2} y={H_Y + H_H + 72} size={28} anchor="middle" color={GREEN} weight={700} opacity={clamp01((shelfP - 0.5) * 2)}>
        saved work
      </Label>
      <Flag x={H_X0 + SAVED * H_PITCH - 2} y={H_Y - 2} h={62} opacity={g(scene.flag)} scale={g(scene.flag)} wave={life * 3} />
      <ReadHead uid={UID} at={hx} from={H_Y - 14} to={H_Y + H_H + 14} opacity={headHop} shimmer={life * 7} />
      <Label x={640} y={190} size={64} weight={800} anchor="middle" color={INK} opacity={g(scene.title)}>
        prompt caching
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
