// TanStack DB, chapter 2: a query card unfolds into a dataflow pipeline over 10,000 todo dots, and one delta rides it alone.
import { Camera, CAMERA_HOME, CanvasLayer, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CARD,
  CastDefs,
  DELTA,
  DIM,
  DeltaChip,
  FONT,
  GREEN,
  Glow,
  INK,
  Label,
  MAG,
  MONO,
  Note,
  RED,
  StoreBox,
  breathe,
  clamp,
  lerp,
  pathD,
  smooth,
  span,
  stag,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const P = 'tanstack-db-2';

// ───────────────────────── layout ─────────────────────────
const ROW_MAIN = 320;
const ROW_FINAL = 200;
const ROW_B = 420;
const SLOT = [340, 560, 780];
const BOX_W = 160;
const BOX_H = 110;
const SRC_X = 135;
const SRC_W = 130;
const RES_X = 960;
const RES_W = 140;
const LIST_X = 1140;

// clauses in the query, in the order they are written
const CLAUSES = [
  { code: 'from todos', a: 'from', b: 'todos' },
  { code: 'where not done', a: 'where', b: 'not done' },
  { code: 'join users', a: 'join', b: 'users' },
  { code: 'select title, owner', a: 'select', b: 'title, owner' },
];
const CARD_X = 330;
const CARD_LINE_Y = (i: number) => 214 + 70 * i;

// 10,000 made-up todos: a 50 × 200 grid of dots
const COLS = 50;
const ROWS = 200;
const N_DOTS = COLS * ROWS;
const DOT_SHADE = (() => {
  const r = mulberry32(7);
  return Float32Array.from({ length: N_DOTS }, () => 0.55 + 0.45 * r());
})();
const LIT = { c: 31, r: 46 }; // the todo that gets checked off

// the first run streams rows through: one particle per 25 rows
const N_PART = 400;
const PARTS = (() => {
  const r = mulberry32(11);
  return Array.from({ length: N_PART }, (_, i) => ({
    start: (i / N_PART) * 0.62,
    jit: (r() - 0.5) * 2,
    drop: r() < 0.38,
    fall: 0.6 + r() * 0.8,
    src: Math.floor(r() * N_DOTS),
  }));
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel<number>(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0–1: the query card
  const card = ch('card');
  tl.tween(card, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const live = ch('live');
  tl.tween(live, 1, { at: voice.on(0, 'never stops'), dur: 0.5, ease: ease.pop });
  const builder = ch('builder');
  tl.tween(builder, 1, { at: voice.on(1, 'query builder'), dur: 0.5, ease: ease.enter });
  const lit = CLAUSES.map((_, i) => ch(`lit${i}`));
  tl.tween(lit[0], 1, { at: voice.on(1, 'take'), dur: 0.4, ease: ease.enter });
  tl.tween(lit[1], 1, { at: voice.on(1, 'keep'), dur: 0.4, ease: ease.enter });
  tl.tween(lit[2], 1, { at: voice.on(1, 'join'), dur: 0.4, ease: ease.enter });
  tl.tween(lit[3], 1, { at: voice.on(1, 'project'), dur: 0.4, ease: ease.enter });

  // line 2: compiled into a pipeline
  const notOrder = ch('notOrder');
  tl.tween(notOrder, 1, { at: voice.on(2, 'execute'), dur: 0.8, ease: ease.draw });
  const unfold = ch('unfold');
  tl.tween(unfold, 1, { at: voice.on(2, 'compiles'), dur: 1.8, ease: ease.move });
  tl.tween(cam, { x: 470, y: 300, k: 1.34 }, { at: voice.on(2, 'compiles') + 0.3, dur: 1.8, ease: ease.move });
  const ops = ch('ops');
  tl.tween(ops, 1, { at: voice.on(2, 'operator'), dur: 0.5, ease: ease.enter });
  const wires = ch('wires');
  tl.tween(wires, 1, { at: voice.on(2, 'wired'), dur: 0.8, ease: ease.draw });

  // line 3: the optimizer moves the filter ahead of the join
  const shuffle = ch('shuffle');
  tl.tween(shuffle, 1, { at: voice.on(3, 'rearranges'), dur: 0.8, ease: ease.pulse });
  const slide = ch('slide');
  tl.tween(slide, 1, { at: voice.on(3, 'filter slide'), dur: 1.8, ease: ease.move });
  const firstTag = ch('firstTag');
  tl.tween(firstTag, 1, { at: voice.on(3, 'ahead'), dur: 0.5, ease: ease.enter });
  const demo = ch('demo');
  tl.tween(demo, 1, { at: voice.on(3, 'rows are dropped') - 0.2, dur: 2.0, ease: ease.linear });
  const l3Out = ch('l3Out');
  tl.tween(l3Out, 1, { at: voice.at(4), dur: 0.5, ease: ease.move });

  // line 4: the first run
  const grow = ch('grow');
  tl.tween(grow, 1, { at: voice.on(4, 'first run'), dur: 1.2, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(4), dur: 1.3, ease: ease.move });
  const stream = ch('stream');
  tl.tween(stream, 1, { at: voice.on(4, 'every row'), dur: 3.0, ease: ease.linear });
  const resLabel = ch('resLabel');
  tl.tween(resLabel, 1, { at: voice.on(4, 'results'), dur: 0.5, ease: ease.enter });
  const list = ch('list');
  tl.tween(list, 1, { at: voice.on(4, 'component'), dur: 0.9, ease: ease.enter });

  // line 5: one todo checked off
  const l4Out = ch('l4Out');
  tl.tween(l4Out, 1, { at: voice.at(5), dur: 0.6, ease: ease.move });
  const dim = ch('dim');
  tl.tween(dim, 1, { at: voice.at(5), dur: 0.8, ease: ease.move });
  const one = ch('one');
  tl.tween(one, 1, { at: voice.on(5, 'One todo'), dur: 0.5, ease: ease.pop });
  const tick = ch('tick');
  tl.tween(tick, 1, { at: voice.on(5, 'checked'), dur: 0.4, ease: ease.enter });
  const counter = ch('counter');
  tl.tween(counter, 1, { at: voice.on(5, 'One row'), dur: 0.5, ease: ease.pop });
  const counterOf = ch('counterOf');
  tl.tween(counterOf, 1, { at: voice.on(5, 'ten thousand'), dur: 0.4, ease: ease.enter });

  // line 6: the delta rides the pipeline
  const chip = ch('chip');
  tl.tween(chip, 1, { at: voice.on(6, 'delta'), dur: 0.6, ease: ease.move });
  const minus = ch('minus');
  tl.tween(minus, 1, { at: voice.on(6, 'minus'), dur: 0.3, ease: ease.enter });
  const defTag = ch('defTag');
  tl.tween(defTag, 1, { at: voice.on(6, 'delta'), dur: 0.5, ease: ease.enter });
  const hop = ch('hop');
  tl.tween(hop, 1, { at: voice.on(6, 'Each operator'), dur: 1.0, ease: ease.move });
  tl.tween(hop, 2, { at: voice.on(6, 'transforms'), dur: 1.0, ease: ease.move });
  tl.tween(hop, 3, { at: voice.on(6, 'delta#2'), dur: 0.8, ease: ease.move });
  tl.tween(hop, 4, { at: voice.on(6, 'hands'), dur: 0.8, ease: ease.move });
  const gone = ch('gone');
  tl.tween(gone, 1, { at: voice.after(6, 'hands it on') - 0.1, dur: 0.8, ease: ease.move });
  const sleep = ch('sleep');
  tl.tween(sleep, 1, { at: voice.on(6, 'sleep'), dur: 0.8, ease: ease.enter });

  // line 7: under a millisecond
  const l6Out = ch('l6Out');
  tl.tween(l6Out, 1, { at: voice.at(7), dur: 0.5, ease: ease.move });
  const ms = ch('ms');
  tl.tween(ms, 1, { at: voice.on(7, 'under a millisecond'), dur: 0.5, ease: ease.pop });
  const docs = ch('docs');
  tl.tween(docs, 1, { at: voice.after(7, 'millisecond') + 0.1, dur: 0.6, ease: ease.enter });
  const path = ch('path');
  tl.tween(path, 1, { at: voice.on(7, 'the work'), dur: 1.4, ease: ease.draw });

  // line 8: the join's index
  const l7Out = ch('l7Out');
  tl.tween(l7Out, 1, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: 600, y: 290, k: 1.42 }, { at: voice.at(8), dur: 1.3, ease: ease.move });
  const index = ch('index');
  tl.tween(index, 1, { at: voice.on(8, 'keeps'), dur: 1.0, ease: ease.enter });
  const look = ch('look');
  tl.tween(look, 1, { at: voice.on(8, 'new delta'), dur: 1.2, ease: ease.move });
  const mem = ch('mem');
  tl.tween(mem, 1, { at: voice.on(8, 'memory'), dur: 0.5, ease: ease.enter });
  const growIdx = ch('growIdx');
  tl.tween(growIdx, 1, { at: voice.on(8, 'grows'), dur: 1.6, ease: ease.move });
  const cheap = ch('cheap');
  tl.tween(cheap, 1, { at: voice.on(8, 'each change'), dur: 0.5, ease: ease.enter });

  // line 9: an edit is two deltas
  tl.tween(cam, CAMERA_HOME, { at: voice.at(9), dur: 1.2, ease: ease.move });
  const l8Out = ch('l8Out');
  tl.tween(l8Out, 1, { at: voice.at(9), dur: 0.6, ease: ease.move });
  const edit = ch('edit');
  tl.tween(edit, 1, { at: voice.on(9, 'two deltas'), dur: 0.5, ease: ease.pop });
  const oldHop = ch('oldHop');
  tl.tween(oldHop, 4, { at: voice.on(9, 'old row'), dur: 2.0, ease: ease.move });
  const newHop = ch('newHop');
  tl.tween(newHop, 4, { at: voice.on(9, 'new row'), dur: 2.0, ease: ease.move });
  const rails = ch('rails');
  tl.tween(rails, 1, { at: voice.on(9, 'Same rails'), dur: 0.5, ease: ease.enter });

  // line 10: a live query on a live query
  const l9Out = ch('l9Out');
  tl.tween(l9Out, 1, { at: voice.at(10), dur: 0.6, ease: ease.move });
  const lay = ch('lay');
  tl.tween(lay, 1, { at: voice.on(10, 'result'), dur: 1.4, ease: ease.move });
  const second = ch('second');
  tl.tween(second, 1, { at: voice.on(10, 'hang'), dur: 1.6, ease: ease.move });
  const pulse = ch('pulse');
  tl.tween(pulse, 1, { at: voice.on(10, 'Pipelines'), dur: 0.6, ease: ease.enter });

  // line 11: differential dataflow, in a browser tab
  const dd = ch('dd');
  tl.tween(dd, 1, { at: voice.on(11, 'differential'), dur: 0.6, ease: ease.enter });
  const frame = ch('frame');
  tl.tween(frame, 1, { at: voice.on(11, 'running'), dur: 1.2, ease: ease.draw });
  const once = ch('once');
  tl.tween(once, 1, { at: voice.on(11, 'Write'), dur: 0.6, ease: ease.enter });
  const fresh = ch('fresh');
  tl.tween(fresh, 1, { at: voice.on(11, 'keeps'), dur: 1.0, ease: ease.move });

  return {
    tl, cam, clock, card, live, builder, lit, notOrder, unfold, ops, wires, shuffle, slide, firstTag, demo, l3Out,
    grow, stream, resLabel, list, l4Out, dim, one, tick, counter, counterOf, chip, minus, defTag, hop, gone, sleep,
    l6Out, ms, docs, path, l7Out, index, look, mem, growIdx, cheap, l8Out, edit, oldHop, newHop, rails, l9Out, lay,
    second, pulse, dd, frame, once, fresh,
  };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────
function OpBox({ x, y, a, b, op = 1, hot = 0, w = BOX_W, h = BOX_H }: { x: number; y: number; a?: string; b?: string; op?: number; hot?: number; w?: number; h?: number }) {
  if (op <= 0.001) return null;
  return (
    <g opacity={op}>
      {hot > 0 && <Glow x={x} y={y} r={110} color={DELTA} op={hot} />}
      <rect x={x - w / 2 + 5} y={y - h / 2 + 10} width={w} height={h} rx={18} fill="#05070c" opacity={0.5} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill="#1a1f2c" stroke={hot > 0.05 ? DELTA : '#8b95ab'} strokeWidth={3} />
      <path d={`M${x - w / 2 + 16},${y - h / 2 + 3} L${x + w / 2 - 16},${y - h / 2 + 3}`} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={2} strokeLinecap="round" />
      {a && <Label x={x} y={b ? y - 16 : y} text={a} size={32} weight={800} font={MONO} halo={false} />}
      {b && <Label x={x} y={a ? y + 24 : y} text={b} size={22} color={DIM} weight={600} halo={false} />}
    </g>
  );
}

function ResultBox({ x, y, rows, op, glow = 0, h = 140, removing = -1, remove = 0 }: { x: number; y: number; rows: number; op: number; glow?: number; h?: number; removing?: number; remove?: number }) {
  if (op <= 0.001) return null;
  const n = Math.floor(rows);
  return (
    <g opacity={op}>
      <StoreBox p={P} x={x - RES_W / 2} y={y - h / 2} w={RES_W} h={h} glow={0.25 + glow * 0.6} />
      {Array.from({ length: n }, (_, i) => {
        const gone = i === removing ? remove : 0;
        const shift = removing >= 0 && i > removing ? remove : 0;
        return (
          <rect
            key={i}
            x={x - RES_W / 2 + 18 + gone * 60}
            y={y - h / 2 + 18 + (i - shift) * ((h - 36) / 6)}
            width={RES_W - 36}
            height={(h - 36) / 6 - 5}
            rx={3}
            fill={i === removing && remove > 0 ? DELTA : CARD}
            opacity={(i < n ? 1 : 0) * (1 - gone)}
          />
        );
      })}
    </g>
  );
}

function ListCard({ x, y, rows, op, removing = -1, remove = 0, h = 200, title = true }: { x: number; y: number; rows: number; op: number; removing?: number; remove?: number; h?: number; title?: boolean }) {
  if (op <= 0.001) return null;
  const w = 150;
  const n = Math.floor(rows);
  const rh = (h - 60) / 6;
  return (
    <g opacity={op}>
      <rect x={x - w / 2 + 5} y={y - h / 2 + 10} width={w} height={h} rx={18} fill="#05070c" opacity={0.5} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill="#121722" stroke="#5d6a82" strokeWidth={3} />
      {title && <Label x={x - w / 2 + 16} y={y - h / 2 + 24} text="list" size={24} anchor="start" weight={700} halo={false} />}
      {Array.from({ length: n }, (_, i) => {
        // rows below the removed one move up into its place
        const gone = i === removing ? remove : 0;
        const shift = removing >= 0 && i > removing ? remove : 0;
        return (
          <g key={i} opacity={1 - gone}>
            <rect x={x - w / 2 + 12 + gone * 40} y={y - h / 2 + 48 + (i - shift) * rh} width={w - 24} height={rh - 6} rx={5} fill={CARD} />
            <rect x={x - w / 2 + 22 + gone * 40} y={y - h / 2 + 48 + (i - shift) * rh + rh * 0.3} width={(w - 50) * (0.45 + 0.12 * (i % 3))} height={5} rx={2.5} fill="#9aa3b3" />
          </g>
        );
      })}
    </g>
  );
}

/** Where a hopping chip is: stations are the source, the three operators and the result. */
function hopAt(pos: number, rowY: number, start: Pt): { x: number; y: number; s: number; o: number } {
  const xs = [start[0], SLOT[0], SLOT[1], SLOT[2], RES_X];
  const ys = [start[1], rowY, rowY, rowY, rowY];
  const k = Math.min(3, Math.floor(clamp(pos, 0, 3.999)));
  const f = clamp(pos - k);
  const x = lerp(xs[k], xs[k + 1], f);
  const y = lerp(ys[k], ys[k + 1], f) - (k === 0 ? 40 : 100) * Math.sin(Math.PI * f);
  const s = 0.85 + 0.15 * Math.sin(Math.PI * f);
  // inside an operator the chip is hidden: it goes in, and comes out changed
  const near = k === 0 ? 1 - f : Math.min(f, 1 - f);
  const o = k === 0 && f < 0.5 ? 1 : clamp((near - 0.1) / 0.14);
  return { x, y, s, o };
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const clock = v(scene.clock);
  const card = v(scene.card);
  const unfold = v(scene.unfold);
  const slide = v(scene.slide);
  const lay = v(scene.lay);
  const rowY = lerp(ROW_MAIN, ROW_FINAL, smooth(lay));
  const grow = v(scene.grow);
  const srcH = lerp(lerp(BOX_H, 300, grow), BOX_H, smooth(lay));
  const srcTop = rowY - srcH / 2;
  const dim = v(scene.dim);
  const sleep = v(scene.sleep);
  const stream = v(scene.stream);
  const second = v(scene.second);
  const pulse = v(scene.pulse);
  const fresh = v(scene.fresh);

  // operator positions: compiled order is join, where, select; the optimizer swaps the first two
  const slideU = smooth(slide);
  const whereX = lerp(SLOT[1], SLOT[0], slideU);
  const joinX = lerp(SLOT[0], SLOT[1], slideU);
  const lift = Math.sin(Math.PI * slideU) * 120;
  const opPos: Record<number, Pt> = {
    0: [SRC_X, rowY],
    1: [whereX, rowY - lift],
    2: [joinX, rowY + Math.sin(Math.PI * slideU) * 0],
    3: [SLOT[2], rowY],
  };

  const opsOp = v(scene.ops);
  const wires = v(scene.wires);
  const shuffle = v(scene.shuffle);
  const jiggle = Math.sin(shuffle * Math.PI * 4) * 6 * (1 - shuffle);

  // delta chip on the rails
  const hop = v(scene.hop);
  const chipIn = v(scene.chip);
  const gone = v(scene.gone);
  const litX = SRC_X - SRC_W / 2 + 6 + (LIT.c + 0.5) * ((SRC_W - 12) / COLS);
  const litY = srcTop + 8 + (LIT.r + 0.5) * ((srcH - 16) / ROWS);
  const rest: Pt = [lerp(litX, 250, smooth(chipIn)), lerp(litY, 196, smooth(chipIn))];
  const chipAt = hopAt(hop, rowY, rest);
  const chipText = hop < 2 ? (v(scene.minus) > 0.5 ? 'this row −1' : 'this row') : hop < 3 ? 'row + user −1' : 'title, owner −1';
  const hotOf = (station: number, pos: number) => (pos > 0 ? Math.max(0, 1 - Math.abs(pos - station) * 2.2) : 0);

  const resRows = 6 * smooth(span(stream, 0.55, 1));
  const listOp = v(scene.list);

  const l3Out = v(scene.l3Out);
  const l4Out = v(scene.l4Out);
  const l6Out = v(scene.l6Out);
  const l7Out = v(scene.l7Out);
  const l8Out = v(scene.l8Out);
  const l9Out = v(scene.l9Out);

  // edit chips
  const edit = v(scene.edit) * (1 - l9Out);
  const oldHop = v(scene.oldHop);
  const newHop = v(scene.newHop);
  const oldAt = hopAt(oldHop, rowY, [450, 176]);
  const newAt = hopAt(newHop, rowY, [450, 228]);

  // the second pipeline (line 10): result → down → two operators → result 2 → list 2, right to left
  const B_OPS = [780, 580];
  const RES2_X = 390;
  const LIST2_X = 175;
  const s2 = (i: number) => smooth(stag(second, i, 4, 0.45));

  const frame = v(scene.frame);
  const dd = v(scene.dd);
  const once = v(scene.once);

  // the whole chain, for pulses
  const chain: Pt[] = [
    [SRC_X + SRC_W / 2, rowY],
    [RES_X, rowY],
    [RES_X, ROW_B],
    [RES2_X, ROW_B],
  ];
  const chainLen = [RES_X - SRC_X - SRC_W / 2, ROW_B - rowY, RES_X - RES2_X];
  const total = chainLen[0] + chainLen[1] * second + chainLen[2] * second;
  const pulseAt = (f: number): Pt => {
    let d = f * total;
    for (let i = 0; i < 3; i++) {
      const L = i === 0 ? chainLen[0] : chainLen[i] * second;
      if (d <= L || i === 2) {
        const u = L > 0 ? clamp(d / L) : 0;
        return [lerp(chain[i][0], chain[i + 1][0], u), lerp(chain[i][1], chain[i + 1][1], u)];
      }
      d -= L;
    }
    return chain[3];
  };

  // the source as a box (before line 4) or as the slab of dots
  const slab = grow;
  const dotsOp = smooth(span(grow, 0.3, 1));

  const drawDots = (ctx: CanvasRenderingContext2D) => {
    if (dotsOp <= 0.001) return;
    const x0 = SRC_X - SRC_W / 2 + 6;
    const y0 = srcTop + 8;
    const dx = (SRC_W - 12) / COLS;
    const dy = (srcH - 16) / ROWS;
    const sweepRow = stream * ROWS * 1.1;
    const base = 1 - dim * 0.72 - sleep * 0.08;
    for (let r = 0; r < ROWS; r++) {
      const hot = stream > 0 && stream < 1 ? Math.max(0, 1 - Math.abs(r - sweepRow) / 14) : 0;
      for (let c = 0; c < COLS; c++) {
        const k = r * COLS + c;
        const a = DOT_SHADE[k] * base * dotsOp + hot * 0.6;
        ctx.fillStyle = hot > 0.2 ? `rgba(255,236,170,${clamp(a)})` : `rgba(214,222,236,${clamp(a)})`;
        ctx.fillRect(x0 + c * dx, y0 + r * dy, dx * 0.62, Math.max(0.7, dy * 0.72));
      }
    }
    // the first run: rows stream through the operators
    if (stream > 0 && stream < 1) {
      for (const p of PARTS) {
        const q = clamp((stream - p.start) / 0.36);
        if (q <= 0 || q >= 1) continue;
        const xEnd = p.drop ? SLOT[0] : RES_X - 40;
        const xStart = SRC_X + SRC_W / 2;
        let x = lerp(xStart, RES_X - 40, q);
        let y = rowY + p.jit * 14;
        let a = 0.9;
        if (p.drop && x > xEnd) {
          const fall = (x - xEnd) / 120;
          x = xEnd + fall * 20;
          y += fall * fall * 160 * p.fall + BOX_H / 2 * Math.min(1, fall * 4);
          a = 0.9 * (1 - clamp(fall / 1.3));
        }
        ctx.fillStyle = p.drop && x >= xEnd ? `rgba(251,113,133,${a})` : `rgba(255,240,200,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  // line 3 demo: a few rows reach the filter; the dropped ones fall before the join
  const demo = v(scene.demo) * (1 - l3Out);
  const drawDemo = (ctx: CanvasRenderingContext2D) => {
    if (demo <= 0 || demo >= 1) return;
    for (let i = 0; i < 70; i++) {
      const p = PARTS[i];
      const q = clamp((v(scene.demo) - (i / 70) * 0.6) / 0.4);
      if (q <= 0 || q >= 1) continue;
      let x = lerp(SRC_X + SRC_W / 2, SLOT[1], q);
      let y = rowY + p.jit * 12;
      let a = 1;
      if (p.drop && x > SLOT[0]) {
        const fall = (x - SLOT[0]) / 120;
        x = SLOT[0] + fall * 20;
        y += fall * fall * 170 * p.fall + (BOX_H / 2) * Math.min(1, fall * 4);
        a = 1 - clamp(fall / 1.2);
      }
      ctx.fillStyle = p.drop && x >= SLOT[0] ? `rgba(251,113,133,${a})` : `rgba(255,240,200,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // the join's index (line 8)
  const index = v(scene.index) * (1 - l8Out);
  const growIdx = v(scene.growIdx);
  const nIdx = Math.round(8 + 6 * growIdx);
  const look = v(scene.look);
  const mem = v(scene.mem) * (1 - l8Out);
  const cheap = v(scene.cheap) * (1 - l8Out);
  const IDX_LIT = 3;

  // code card lines and their unfolding into boxes
  const boxAt = (i: number): Pt => (i === 0 ? [SRC_X, rowY] : opPos[i]);
  const flowDash = -((clock * 40) % 40);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />

      {/* the code card (lines 0–2) */}
      {card * (1 - smooth(span(unfold, 0.3, 0.9))) > 0.001 && (
        <g opacity={card * (1 - smooth(span(unfold, 0.3, 0.9)))}>
          <rect x={CARD_X - 50 + 6} y={140 + 12} width={720} height={330} rx={26} fill="#05070c" opacity={0.5} />
          <rect x={CARD_X - 50} y={140} width={720} height={330} rx={26} fill="#151a26" stroke="#4b5670" strokeWidth={3} />
          <rect x={CARD_X - 50} y={140} width={720} height={330} rx={26} fill="none" stroke={MAG} strokeOpacity={0.25} strokeWidth={8} />
        </g>
      )}
      {CLAUSES.map((c, i) => {
        if (card <= 0.001) return null;
        const u = smooth(stag(unfold, i, 4, 0.55));
        const litU = v(scene.lit[i]);
        const [bx, by] = boxAt(i);
        const tx = lerp(CARD_X, bx - 60, u);
        const ty = lerp(CARD_LINE_Y(i), by, u);
        const textOp = card * (1 - smooth(span(u, 0.25, 0.6)));
        return (
          <g key={c.code}>
            {litU > 0 && textOp > 0 && <rect x={tx - 18} y={ty - 30} width={c.code.length * 25.5 + 36} height={60} rx={12} fill={MAG} opacity={0.22 * litU * textOp} />}
            {textOp > 0.001 && (
              <text x={tx} y={ty + 2} fontSize={lerp(44, 30, u)} fontFamily={MONO} fontWeight={700} fill={litU > 0 ? '#ffffff' : '#c7cfdd'} opacity={textOp} dominantBaseline="middle">
                <tspan fill={litU > 0.5 ? '#ffb3dc' : '#c7cfdd'}>{c.code.split(' ')[0]}</tspan>
                {' ' + c.code.split(' ').slice(1).join(' ')}
              </text>
            )}
          </g>
        );
      })}
      {/* live: never stops being right */}
      {v(scene.live) * card * (1 - smooth(span(unfold, 0.3, 0.9))) > 0.001 && (
        <g opacity={v(scene.live) * (1 - smooth(span(unfold, 0.3, 0.9)))}>
          <circle cx={935} cy={185} r={14 + 10 * breathe(clock, 1.2)} fill={GREEN} opacity={0.25 * (1 - breathe(clock, 1.2))} />
          <circle cx={935} cy={185} r={11} fill={GREEN} />
          <Label x={910} y={186} text="live" size={26} color={GREEN} anchor="end" weight={700} />
        </g>
      )}
      <Label x={640} y={98} text="a query builder, like Kysely or Drizzle" size={26} color={DIM} op={v(scene.builder) * (1 - v(scene.notOrder))} weight={600} />
      {/* not run in call order */}
      {v(scene.notOrder) > 0.001 && (
        <g opacity={1 - smooth(span(unfold, 0.25, 0.6))}>
          <line x1={250} y1={190} x2={250} y2={lerp(190, 430, v(scene.notOrder))} stroke={DIM} strokeWidth={5} strokeLinecap="round" />
          <path d="M238,414 L250,432 L262,414" fill="none" stroke={DIM} strokeWidth={5} strokeLinecap="round" opacity={span(v(scene.notOrder), 0.8, 1)} />
          <path d="M226,286 L274,334 M274,286 L226,334" stroke={RED} strokeWidth={7} strokeLinecap="round" opacity={span(v(scene.notOrder), 0.6, 1)} />
          <Label x={640} y={98} text="not run in call order" size={30} color={RED} op={span(v(scene.notOrder), 0.5, 1)} weight={700} />
        </g>
      )}

      {/* wires between operators */}
      {wires > 0.001 && (
        <g opacity={wires}>
          {[
            [SRC_X + SRC_W / 2, SLOT[0] - BOX_W / 2],
            [SLOT[0] + BOX_W / 2, SLOT[1] - BOX_W / 2],
            [SLOT[1] + BOX_W / 2, SLOT[2] - BOX_W / 2],
            [SLOT[2] + BOX_W / 2, RES_X - RES_W / 2],
          ].map(([a, b], i) => {
            if (i === 3 && stream <= 0) return null;
            const u = i === 3 ? smooth(span(stream, 0.1, 0.3)) : clamp(wires * 4 - i);
            return (
              <g key={i}>
                <line x1={a} y1={rowY} x2={lerp(a, b, u)} y2={rowY} stroke="#8b95ab" strokeWidth={5} strokeLinecap="round" />
                <line x1={a} y1={rowY} x2={lerp(a, b, u)} y2={rowY} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} strokeDasharray="6 34" strokeDashoffset={flowDash} />
              </g>
            );
          })}
        </g>
      )}

      {/* pulses along the whole chain */}
      {pulse > 0.001 &&
        [0, 0.33, 0.66].map((o, i) => {
          const f = (clock * 0.32 + o) % 1;
          const [x, y] = pulseAt(f);
          return <circle key={i} cx={x} cy={y} r={9} fill={MAG} opacity={pulse * Math.min(1, f * 10, (1 - f) * 10)} stroke="#ffe1f1" strokeWidth={2} />;
        })}

      {/* the lit path: the work follows the change */}
      {v(scene.path) * (1 - l7Out) > 0.001 && (
        <g opacity={1 - l7Out}>
          <path d={pathD([[litX, litY], [SRC_X + SRC_W / 2, rowY], [lerp(SRC_X + SRC_W / 2, RES_X, v(scene.path)), rowY]])} fill="none" stroke={DELTA} strokeWidth={4} strokeLinecap="round" />
          <circle cx={litX} cy={litY} r={7} fill={DELTA} />
        </g>
      )}

      {/* operators */}
      {[1, 2, 3].map((i) => {
        const c = CLAUSES[i];
        const [x, y] = opPos[i];
        const u = smooth(span(stag(unfold, i, 4, 0.55), 0.1, 0.7));
        const hot = Math.max(hotOf(i, hop) * (1 - gone), hotOf(i, oldHop), hotOf(i, newHop), i === 2 ? look * (1 - l8Out) * 0.6 : 0);
        return <OpBox key={c.code} x={x + (i === 1 ? jiggle : -jiggle)} y={y} a={c.a} b={c.b} op={u} hot={hot} />;
      })}
      {/* the source: a box, then the slab of 10,000 todos */}
      {(() => {
        const u = smooth(span(stag(unfold, 0, 4, 0.55), 0.1, 0.7));
        if (u <= 0.001) return null;
        return (
          <g opacity={u}>
            <rect x={SRC_X - SRC_W / 2 + 5} y={srcTop + 10} width={SRC_W} height={srcH} rx={18} fill="#05070c" opacity={0.5} />
            <rect x={SRC_X - SRC_W / 2} y={srcTop} width={SRC_W} height={srcH} rx={18} fill="#1a1f2c" stroke="#8b95ab" strokeWidth={3} />
            <g opacity={1 - slab}>
              <Label x={SRC_X} y={rowY - 16} text="from" size={32} weight={800} font={MONO} halo={false} />
              <Label x={SRC_X} y={rowY + 24} text="todos" size={22} color={DIM} weight={600} halo={false} />
            </g>
          </g>
        );
      })()}
      <CanvasLayer state={s} draw={(ctx) => { drawDots(ctx); drawDemo(ctx); }} />
      <Label x={60} y={srcTop - 28} text="10,000 todos (an example)" size={24} anchor="start" op={smooth(span(grow, 0.5, 1)) * (1 - lay) * (1 - l7Out + l8Out)} weight={700} />
      <Note x={62} y={rowY + BOX_H / 2 + 26} anchor="start" text="todos (an example)" op={smooth(span(lay, 0.6, 1))} size={20} />
      {/* operators: one name for the four */}
      {opsOp > 0.001 && (
        <g opacity={opsOp * (1 - smooth(span(slide, 0, 0.3)))}>
          <path d={`M${SRC_X - SRC_W / 2},${rowY - 78} L${SRC_X - SRC_W / 2},${rowY - 92} L${SLOT[2] + BOX_W / 2},${rowY - 92} L${SLOT[2] + BOX_W / 2},${rowY - 78}`} fill="none" stroke={DIM} strokeWidth={3} />
          <Label x={(SRC_X - SRC_W / 2 + SLOT[2] + BOX_W / 2) / 2} y={rowY - 118} text="each clause: an operator" size={26} color={INK} weight={600} />
          <Label x={(SRC_X - SRC_W / 2 + SLOT[2] + BOX_W / 2) / 2} y={rowY + 118} text="compiled order: join, then where" size={24} color={DIM} weight={600} />
        </g>
      )}
      <Label x={450} y={150} text="filter first, join later" size={30} color={DELTA} op={v(scene.firstTag) * (1 - l3Out)} weight={700} />
      <Note x={SLOT[0] + 170} y={rowY + 100} text="dropped rows never reach the join" op={smooth(span(v(scene.demo), 0.25, 0.4)) * (1 - l3Out)} size={22} />

      {/* result collection and the list */}
      <ResultBox x={RES_X} y={rowY} rows={resRows} op={smooth(span(stream, 0.22, 0.4))} glow={lay > 0 && lay < 1 ? Math.sin(Math.PI * lay) : pulse * 0.3} removing={2} remove={smooth(gone)} />
      <Label x={925} y={rowY - 134} text="result = a new collection" size={26} op={v(scene.resLabel) * (1 - l4Out)} weight={700} />
      {listOp > 0.001 && (
        <g>
          <line x1={RES_X + RES_W / 2} y1={rowY} x2={LIST_X - 75} y2={rowY} stroke="#8b95ab" strokeWidth={5} opacity={listOp} />
          <ListCard x={LIST_X} y={rowY} rows={6 * smooth(span(listOp, 0.3, 1))} op={listOp} removing={2} remove={smooth(gone)} h={lerp(220, 150, lay)} />
        </g>
      )}

      {/* line 5: one todo checked off */}
      {v(scene.one) > 0.001 && v(scene.edit) < 1 && (
        <g opacity={1 - l9Out}>
          <Glow x={litX} y={litY} r={50 + 8 * breathe(clock, 1.6)} color={DELTA} op={v(scene.one)} />
          <rect x={litX - 15} y={litY - 15} width={30} height={30} rx={6} fill={v(scene.tick) > 0.05 ? '#1f9d63' : '#ffffff'} stroke={DELTA} strokeWidth={3} opacity={v(scene.one)} />
          <path d={`M${litX - 8},${litY} L${litX - 2},${litY + 7} L${litX + 9},${litY - 7}`} fill="none" stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={30} strokeDashoffset={30 * (1 - v(scene.tick))} />
        </g>
      )}
      {v(scene.counter) * (1 - l7Out) > 0.001 && (
        <g opacity={1 - l7Out}>
          <Label x={560} y={150} text={v(scene.counterOf) > 0.5 ? '1 of 10,000' : '1'} size={64} weight={800} color={DELTA} op={v(scene.counter)} />
        </g>
      )}
      {/* zzz: the other rows sleep */}
      {sleep * (1 - l7Out) > 0.001 &&
        [0, 1, 2].map((i) => {
          const ph = (clock * 0.35 + i / 3) % 1;
          return (
            <Label key={i} x={SRC_X - 30 + i * 26 + ph * 20} y={rowY + 90 - ph * 140} text="z" size={24 + i * 4} color={DIM} op={sleep * (1 - l7Out) * Math.sin(Math.PI * ph)} weight={800} />
          );
        })}

      {/* line 6: the delta */}
      {chipIn > 0.001 && gone < 1 && (
        <DeltaChip p={P} x={chipAt.x} y={chipAt.y} text={chipText} size={24} scale={chipAt.s} op={chipIn * (hop > 0 ? chipAt.o : 1)} />
      )}
      <Label x={950} y={150} text="delta = one change, +1 or −1" size={26} color={DELTA} op={v(scene.defTag) * (1 - l6Out)} weight={700} />

      {/* line 7 */}
      {v(scene.ms) * (1 - l7Out) > 0.001 && (
        <g opacity={1 - l7Out}>
          <Label x={RES_X} y={126} text="usually < 1 ms" size={40} weight={800} color={DELTA} op={v(scene.ms)} />
          <Note x={RES_X} y={176} text="docs: 100,000 items, ~0.7ms" op={v(scene.docs)} size={22} />
        </g>
      )}

      {/* line 8: the join keeps an index of every row it has seen */}
      {index > 0.001 && (
        <g opacity={index}>
          {Array.from({ length: nIdx }, (_, i) => {
            const y = rowY - BOX_H / 2 - 16 - i * 11;
            const isLit = i === IDX_LIT && look > 0.6;
            const appear = i >= 8 ? clamp(growIdx * 6 - (i - 8)) : 1;
            return <rect key={i} x={SLOT[1] - 60} y={y} width={120} height={8} rx={3} fill={isLit ? DELTA : '#cbd3e1'} opacity={appear * (isLit ? 1 : 0.75)} />;
          })}
          <Label x={SLOT[1] - 100} y={rowY - BOX_H / 2 - 130} text="join index =" size={22} anchor="end" weight={700} />
          <Label x={SLOT[1] - 100} y={rowY - BOX_H / 2 - 102} text="every row seen so far" size={22} anchor="end" weight={500} color={DIM} />
          {/* the memory meter */}
          <g opacity={mem}>
            <rect x={SLOT[1] + 92} y={rowY - BOX_H / 2 - 175} width={18} height={160} rx={9} fill="none" stroke={DIM} strokeWidth={2} />
            <rect x={SLOT[1] + 94} y={rowY - BOX_H / 2 - 15 - (8 * 11 + 6 * 11 * growIdx)} width={14} height={8 * 11 + 6 * 11 * growIdx - 2} rx={7} fill={RED} />
            <Label x={SLOT[1] + 124} y={rowY - BOX_H / 2 - 130} text="memory grows" size={22} anchor="start" weight={700} color={RED} />
            <Label x={SLOT[1] + 124} y={rowY - BOX_H / 2 - 102} text="with the data" size={22} anchor="start" weight={500} color={DIM} />
          </g>
          <Label x={SLOT[1]} y={rowY + BOX_H / 2 + 34} text="one lookup per change" size={22} weight={700} color={DELTA} op={cheap} />
        </g>
      )}
      {/* the lookup: a delta goes from the join to one row of its index */}
      {index > 0.001 && look > 0 && look < 1 && (() => {
        const from: Pt = [SLOT[0] + BOX_W / 2, rowY];
        const to: Pt = [SLOT[1] - 80, rowY - BOX_H / 2 - 16 - IDX_LIT * 11 + 4];
        const f = smooth(look);
        return <DeltaChip p={P} x={lerp(from[0], to[0], f)} y={lerp(from[1], to[1], f) - Math.sin(Math.PI * f) * 30} text="delta" size={20} op={index * Math.min(1, look * 5)} />;
      })()}
      {index > 0.001 && look >= 1 && <DeltaChip p={P} x={SLOT[1] - 112} y={rowY - BOX_H / 2 - 16 - IDX_LIT * 11 + 4} text="delta" size={20} op={index} />}

      {/* line 9: an edit, two deltas */}
      {edit > 0.001 && (
        <g>
          <DeltaChip p={P} x={oldAt.x} y={oldAt.y} text="title: before  −1" size={22} scale={oldAt.s} op={edit * (oldHop > 0 ? oldAt.o : 1) * (oldHop >= 3.99 ? 0 : 1)} />
          <DeltaChip p={P} x={newAt.x} y={newAt.y} text="title: after  +1" size={22} scale={newAt.s} op={edit * (newHop > 0 ? newAt.o : 1) * (newHop >= 3.99 ? 0 : 1)} />
          <Note x={450} y={136} text="made-up titles" op={edit} size={21} />
        </g>
      )}
      <Label x={900} y={136} text="an edit = two deltas, same rails" size={28} op={v(scene.rails) * (1 - l9Out)} weight={700} color={INK} />

      {/* line 10: a second pipeline hangs off the result */}
      {second > 0.001 && (
        <g>
          <line x1={RES_X} y1={rowY + 70} x2={RES_X} y2={lerp(rowY + 70, ROW_B, s2(0))} stroke="#8b95ab" strokeWidth={5} strokeLinecap="round" />
          <line x1={RES_X} y1={ROW_B} x2={lerp(RES_X, RES2_X, s2(1))} y2={ROW_B} stroke="#8b95ab" strokeWidth={5} strokeLinecap="round" opacity={s2(0) >= 1 ? 1 : 0} />
          <line x1={RES2_X} y1={ROW_B} x2={lerp(RES2_X, LIST2_X, s2(3))} y2={ROW_B} stroke="#8b95ab" strokeWidth={5} opacity={s2(3) > 0 ? 1 : 0} />
          {B_OPS.map((x, i) => (
            <OpBox key={i} x={x} y={ROW_B} op={s2(1 + i * 0.5)} w={140} h={96} b="operator" />
          ))}
          <ResultBox x={RES2_X} y={ROW_B} rows={5 * s2(2)} op={s2(2)} h={110} />
          <ListCard x={LIST2_X} y={ROW_B} rows={3 * s2(3)} op={s2(3)} h={130} />
          <Label x={680} y={310} text="a live query on a live query" size={28} op={s2(1)} weight={700} color="#ffb3dc" />
        </g>
      )}
      {/* line 11: differential dataflow, running in a browser tab */}
      {frame > 0.001 && (
        <g>
          <rect x={48} y={112} width={1184} height={392} rx={22} fill="none" stroke="#c7cfdd" strokeWidth={3} strokeDasharray={3200} strokeDashoffset={3200 * (1 - frame)} />
          <path d={`M60,112 L80,74 L440,74 L460,112`} fill="#1a1f2c" stroke="#c7cfdd" strokeWidth={3} opacity={smooth(span(frame, 0.3, 0.7))} />
        </g>
      )}
      <Label x={260} y={94} text="differential dataflow" size={28} op={dd} weight={800} color="#ffffff" />
      <Note x={480} y={94} text="a TypeScript implementation" op={dd} anchor="start" size={22} />
      <Label x={1010} y={94} text="fresh while something watches" size={26} op={once} weight={700} color={GREEN} />
      {fresh > 0 && fresh < 1 && <Glow x={LIST_X} y={rowY} r={110} color={GREEN} op={Math.sin(Math.PI * fresh)} />}
      {fresh > 0 && fresh < 1 && <Glow x={LIST2_X} y={ROW_B} r={90} color={GREEN} op={Math.sin(Math.PI * clamp(fresh * 1.3 - 0.3))} />}
    </Camera>
  );
}

export const vizScene = () => scene;
