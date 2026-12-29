// The Harness Handbook, chapter 3: the field of files is rebuilt in place — tiles become a call graph, the functions
// sort into stage lanes, the lanes fold into the Handbook — then planners with and without it, and the results as bars.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER, AMBER_LIT, COLS, Check, Cross, DIM, Field, FieldDefs, GREEN, GREY, Label, Lens, PITCH, Page, ROSE,
  SITES, SKY, SKY_LIT, SOFT, Tag, Thread, WHITE, bump, clamp01, hash, lerp, mix, pageBands, projector,
  smooth, stag, tileAt, tileFill, tileXY, ui,
} from './cast';
import type { Pt, TileLook, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'dp-harness-handbook-3';
const D = voice.duration;

// ── views of the field ─────────────────────────────────────────────────────
const V0: View = { cx: 640, cy: 392, s: 0.92, elev: 50, yaw: 0 };
const VF: View = { cx: 640, cy: 362, s: 0.8, elev: 74, yaw: 0 };
const VEND: View = { cx: 640, cy: 418, s: 0.66, elev: 50, yaw: 0 };
const lv = (a: View, b: View, u: number): View => ({ cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), s: lerp(a.s, b.s, u), elev: lerp(a.elev, b.elev, u), yaw: lerp(a.yaw, b.yaw, u) });

// ── the functions: 30 tiles that become nodes of the program graph ─────────
const NODES = Array.from({ length: 30 }, (_, k) => {
  const gc = k % 6;
  const gr = Math.floor(k / 6);
  const c = Math.max(0, Math.min(COLS - 1, 2 + gc * 5 + Math.round((hash(k) - 0.5) * 2)));
  const r = Math.max(0, Math.min(12, 1 + gr * 3 + Math.round((hash(k + 40) - 0.5) * 1.6)));
  return { c, r, gc, gr };
});
const nodeAt = new Map<number, number>(NODES.map((n, k) => [n.r * COLS + n.c, k]));
// calls: each function calls one or two of its neighbours
const EDGES: [number, number][] = [];
NODES.forEach((n, k) => {
  if (n.gc < 5) EDGES.push([k, k + 1]);
  if (n.gr < 4 && hash(k + 7) > 0.45) EDGES.push([k, k + 6 + (n.gc < 5 && hash(k + 3) > 0.6 ? 1 : 0)]);
});
const READERS = [11, 23];
const WRITERS = [5, 17];

// Phase II: a proposed stage for each function, then the reviewer moves a few
const LANE_Y = [222, 290, 358, 426, 494];
/** the lanes, pressed together below the overview, before they fold */
const LANE_C = [276, 322, 368, 414, 460];
const CROSSED = [3, 10, 19];
const CHECKED = [1, 14, 22];
const RESTLESS = 26;
const FINAL_LANE = NODES.map((n, k) => (k === 3 ? 1 : k === 10 ? 2 : k === 19 ? 2 : n.gr));
// a moved function takes the free place in its new lane
const SHIFT = NODES.map((n, k) => {
  if (!CROSSED.includes(k)) return 0;
  const lane = FINAL_LANE[k];
  const others = NODES.filter((_, j) => j !== k && FINAL_LANE[j] === lane && !CROSSED.includes(j)).map((m) => m.c * PITCH);
  let best = 0;
  let bestGap = -1;
  for (const sh of [75, -75, 50, -50, 100, -100]) {
    const x = n.c * PITCH + sh;
    const gap = Math.min(...others.map((o) => Math.abs(o - x)));
    if (gap > bestGap) {
      bestGap = gap;
      best = sh;
    }
  }
  return best * VF.s;
});
// Phase III: each lane becomes a stage card; its functions become unit cards under it
const STAGE_X = [260, 415, 570, 725, 880];
const STAGE_W = 140;
const unitSlot = NODES.map((_, k) => {
  const lane = FINAL_LANE[k];
  if (k === RESTLESS) return { lane, i: -1 };
  const mates = NODES.map((m, j) => ({ j, x: m.c * PITCH + SHIFT[j] })).filter(({ j }) => FINAL_LANE[j] === lane && j !== RESTLESS).sort((a, b) => a.x - b.x);
  return { lane, i: mates.findIndex((m) => m.j === k) };
});
const cardRect = (k: number) => {
  const { lane, i } = unitSlot[k];
  return { x: STAGE_X[lane] + (i % 2) * 72, y: 316 + Math.floor(i / 2) * 30, w: 64, h: 22 };
};
const PARK: Pt = [1060, 470];

// ── the results ────────────────────────────────────────────────────────────
const WIN = [
  { name: 'Codex', a: 28.3, b: 38.3, gap: '+10.0' },
  { name: 'Terminus-2', a: 26.7, b: 45.6, gap: '+18.9' },
];
const TOK = [
  { a: 0.102, b: 0.089, gap: '−12.7%' },
  { a: 0.058, b: 0.053, gap: '−8.6%' },
];
const ROW_Y = [190, 340];
const BAR_H = 42;

// two halves: a small piece of the field in each, with three of the behavior's sites
const HALF_CROP: [number, number, number, number] = [7, 21, 3, 12];
const HALF_SITES: Pt[] = [
  [9, 5],
  [15, 10],
  [19, 4],
];
const LEFT_WALK: Pt[] = [
  [8, 11], [9, 11], [10, 10], [11, 10], [12, 9], [12, 8], [11, 7], [10, 6], [9, 5], [10, 4], [11, 4], [12, 5], [13, 6], [14, 6], [15, 7],
];
const RIGHT_WALK: Pt[] = [
  [19, 4], [15, 10], [9, 5],
];
const VL: View = { cx: 330, cy: 352, s: 0.84, elev: 50, yaw: 0 };
const VR: View = { cx: 930, cy: 352, s: 0.84, elev: 50, yaw: 0 };
const HL = { x: 60, y: 176, w: 540, h: 316 };
const HR = { x: 680, y: 176, w: 540, h: 316 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const vis = (name: string, at: number, out?: number, dIn = 0.5, dOut = 0.5, e = ease.enter): ChannelRef<number> => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur: dIn, ease: e });
    if (out !== undefined) tl.tween(c, 0, { at: out, dur: dOut, ease: ease.move });
    return c;
  };

  // 0 — not by hand; three phases, each refining the last
  const fieldOp = tl.channel('fieldOp', 0);
  tl.tween(fieldOp, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const L0END = voice.end(0) + 0.3;
  const pen = vis('pen', voice.on(0, 'written') - 0.05, L0END, 0.5, 0.5, ease.pop);
  const penX = vis('penX', voice.on(0, 'hand') - 0.1, L0END, 0.4, 0.5, ease.pop);
  const auto = vis('auto', voice.on(0, 'constructed') - 0.1, L0END, 0.5, 0.5);
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: voice.on(0, 'three') - 0.1, dur: 0.9, ease: ease.linear });
  const fillP = tl.channel('fillP', 0);
  tl.tween(fillP, 3, { at: voice.on(0, 'each') - 0.05, dur: voice.after(0, 'last') - voice.on(0, 'each') + 0.5, ease: ease.linear });
  const longArrow = vis('longArrow', voice.on(0, 'raw') - 0.1, L0END, 1.4, 0.5, ease.draw);
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(0, 'each') - 0.05, dur: 2.2, ease: ease.linear });

  // which phase is lit: 0 none / all, 1, 2, 3
  const phase = tl.channel('phase', 0);
  tl.set(phase, 1, voice.at(1) - 0.05);
  tl.set(phase, 2, voice.at(2) - 0.05);
  tl.set(phase, 3, voice.at(3) - 0.05);
  const phaseFlash = tl.channel('phaseFlash', 0);
  for (const l of [1, 2, 3]) {
    tl.set(phaseFlash, 0, voice.at(l) - 0.05);
    tl.tween(phaseFlash, 1, { at: voice.at(l) - 0.05, dur: 0.6, ease: ease.enter });
  }

  // 1 — Phase I: the tiles flatten into a program graph: functions, calls, reads and writes of state
  const flat = tl.channel('flat', 0);
  tl.tween(flat, 1, { at: voice.at(1) - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(fillP, 0, { at: voice.at(1) - 0.3, dur: 0.4, ease: ease.move });
  const noLLM = vis('noLLM', voice.on(1, 'static') - 0.1, voice.at(2) - 0.2, 0.5, 0.5, ease.pop);
  const graph = tl.channel('graph', 0);
  tl.tween(graph, 1, { at: voice.on(1, 'Parse') - 0.05, dur: 1.3, ease: ease.move });
  const fnTag = vis('fnTag', voice.on(1, 'functions') - 0.1, voice.at(2) + 0.2, 0.5, 0.5);
  const fnPop = tl.channel('fnPop', 0);
  tl.tween(fnPop, 1, { at: voice.on(1, 'functions') - 0.1, dur: 0.6, ease: ease.linear });
  const calls = tl.channel('calls', 0);
  tl.tween(calls, 1, { at: voice.on(1, 'call') - 0.1, dur: 1.2, ease: ease.linear });
  const callsTag = vis('callsTag', voice.on(1, 'call') + 0.1, voice.at(2) + 0.2, 0.5, 0.5);
  const state = vis('state', voice.on(1, 'state') - 0.1, voice.at(2) + 0.3, 0.5, 0.5, ease.pop);
  const reads = vis('reads', voice.on(1, 'reads') - 0.1, voice.at(2) + 0.3, 0.6, 0.5, ease.draw);
  const writes = vis('writes', voice.on(1, 'writes') - 0.1, voice.at(2) + 0.3, 0.6, 0.5, ease.draw);

  // 2 — Phase II: a model proposes a stage for each; a reviewer checks; rounds repeat until settled or out of budget
  tl.tween(calls, 0, { at: voice.at(2), dur: 0.7, ease: ease.move });
  const lanes = vis('lanes', voice.at(2) + 0.1, voice.on(3, 'stage') + 0.6, 0.8, 0.6);
  const laneTag = vis('laneTag', voice.at(2) + 0.4, voice.at(3) + 0.1, 0.6, 0.5);
  const propose = tl.channel('propose', 0);
  tl.tween(propose, 1, { at: voice.on(2, 'proposes') - 0.1, dur: 1.6, ease: ease.linear });
  const stamps = vis('stamps', voice.on(2, 'check') - 0.1, voice.on(2, 'settles') + 0.2, 0.4, 0.4, ease.pop);
  const fix = tl.channel('fix', 0);
  tl.tween(fix, 1, { at: voice.on(2, 'repeat') - 0.05, dur: 0.8, ease: ease.move });
  const rounds = vis('rounds', voice.on(2, 'repeat') - 0.1, voice.at(3) + 0.1, 0.4, 0.5);
  const round = tl.channel('round', 1);
  tl.tween(round, 3, { at: voice.on(2, 'repeat'), dur: voice.on(2, 'settles') - voice.on(2, 'repeat'), ease: ease.linear });
  const restless = tl.channel('restless', 0);
  tl.tween(restless, 4, { at: voice.on(2, 'repeat'), dur: voice.on(2, 'budget') - voice.on(2, 'repeat'), ease: ease.linear });
  const settled = vis('settled', voice.on(2, 'settles') - 0.05, voice.on(2, 'budget') - 0.1, 0.4, 0.4, ease.pop);
  const budget = tl.channel('budget', 1);
  tl.tween(budget, 0.35, { at: voice.on(2, 'repeat'), dur: voice.on(2, 'settles') - voice.on(2, 'repeat'), ease: ease.linear });
  tl.tween(budget, 0, { at: voice.on(2, 'budget') - 0.05, dur: 0.7, ease: ease.move });
  const park = tl.channel('park', 0);
  tl.tween(park, 1, { at: voice.on(2, 'ends') - 0.1, dur: 0.8, ease: ease.move });
  const openTag = vis('openTag', voice.on(2, 'ends'), voice.end(3) + 0.3, 0.5, 0.5);

  // 3 — Phase III: the lanes fold into the Handbook: overview, stage cards, unit cards, anchors to the code
  const book = vis('book', voice.on(3, 'synthesizes') + 0.6, voice.end(3) + 0.4, 0.7, 0.6);
  const overview = vis('overview', voice.on(3, 'overview') - 0.1, voice.end(3) + 0.4, 0.7, 0.6, ease.draw);
  const compress = tl.channel('compress', 0);
  tl.tween(compress, 1, { at: voice.on(3, 'synthesizes') - 0.1, dur: 1.1, ease: ease.move });
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.on(3, 'stage') - 0.1, dur: 1.0, ease: ease.move });
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: voice.on(3, 'unit') - 0.15, dur: 1.0, ease: ease.move });
  const anchors = tl.channel('anchors', 0);
  tl.tween(anchors, 1, { at: voice.on(3, 'anchored') - 0.1, dur: 1.3, ease: ease.linear });
  const bookTags = [
    vis('tagO', voice.on(3, 'overview') - 0.05, voice.end(3) + 0.4, 0.5, 0.6),
    vis('tagS', voice.on(3, 'stage') - 0.05, voice.end(3) + 0.4, 0.5, 0.6),
    vis('tagU', voice.on(3, 'unit') - 0.05, voice.end(3) + 0.4, 0.5, 0.6),
    vis('tagA', voice.on(3, 'anchored') + 0.3, voice.end(3) + 0.4, 0.5, 0.6),
  ];
  tl.tween(strip, 0, { at: voice.end(3) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(fieldOp, 0, { at: voice.end(3) + 0.3, dur: 0.7, ease: ease.move });
  tl.tween(graph, 0, { at: voice.end(3) + 0.3, dur: 0.7, ease: ease.move });

  // 4 — two halves: the planner alone, and with the Handbook; three judges
  const halves = vis('halves', voice.at(4) - 0.1, voice.on(5, 'On') - 0.05, 0.9, 0.5);
  const walk = tl.channel('walk', 0);
  tl.tween(walk, 1, { at: voice.on(4, 'planner') - 0.1, dur: voice.on(4, 'measured') - voice.on(4, 'planner') + 0.6, ease: ease.linear });
  const reqs = vis('reqs', voice.on(4, 'planner') - 0.1, voice.at(5) + 0.4, 0.5, 0.5);
  const judges = vis('judges', voice.on(4, 'measured') - 0.1, voice.on(5, 'On') - 0.05, 0.6, 0.5, ease.pop);
  const qm = vis('qm', voice.on(4, 'measured') + 0.1, voice.on(5, 'wins') - 0.05, 0.5, 0.4, ease.pop);
  const winner = vis('winner', voice.on(5, 'wins') - 0.1, voice.on(5, 'On') - 0.05, 0.5, 0.5, ease.pop);

  // 5 — the halves become the Codex pair of bars; then Terminus-2; the gaps
  const morph = tl.channel('morph', 0);
  tl.tween(morph, 1, { at: voice.on(5, 'Codex') - 0.15, dur: 1.1, ease: ease.move });
  const growB = tl.channel('growB', 0);
  tl.tween(growB, 1, { at: voice.on(5, 'Terminus') - 0.1, dur: 1.0, ease: ease.move });
  const gapA = vis('gapA', voice.on(5, 'ten') - 0.05, undefined, 0.5, 0.5, ease.pop);
  const gapB = vis('gapB', voice.on(5, 'nineteen') - 0.05, undefined, 0.5, 0.5, ease.pop);
  const winTitle = vis('winTitle', voice.on(5, 'win') - 0.1, undefined, 0.5, 0.5);
  const same = vis('same', voice.on(5, 'Same') - 0.05, voice.end(5) + 0.3, 0.5, 0.5, ease.pop);

  // 6 — the win bars move left; planner tokens grow on the right
  const squeeze = tl.channel('squeeze', 0);
  tl.tween(squeeze, 1, { at: voice.at(6) - 0.05, dur: 1.2, ease: ease.move });
  const tok = tl.channel('tok', 0);
  tl.tween(tok, 1, { at: voice.on(6, 'Planner') - 0.1, dur: 1.4, ease: ease.move });
  const tokGap = vis('tokGap', voice.on(6, 'drops') - 0.1, undefined, 0.5, 0.5, ease.pop);
  const fig = vis('fig', voice.on(6, 'authors') - 0.1, voice.end(6) + 0.5, 0.5, 0.5);

  // 7 — the map returns; better and cheaper; the title
  const fin = tl.channel('fin', 0);
  tl.tween(fin, 1, { at: voice.at(7) - 0.1, dur: 1.3, ease: ease.move });
  const mapIn = tl.channel('mapIn', 0);
  tl.tween(mapIn, 1, { at: voice.on(7, 'readable') - 0.3, dur: 1.2, ease: ease.move });
  const glow = tl.channel('glow', 0);
  tl.tween(glow, 1, { at: voice.on(7, 'map') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(glow, 0.4, { at: voice.on(7, 'map') + 0.9, dur: 1.2, ease: ease.move });
  const better = vis('better', voice.on(7, 'better') - 0.1, undefined, 0.5, 0.5, ease.pop);
  const cheaper = vis('cheaper', voice.on(7, 'cheaper') - 0.1, undefined, 0.5, 0.5, ease.pop);
  const title = vis('title', voice.on(7, 'Harness Handbook') - 0.1, undefined, 0.6, 0.5);
  const arxiv = vis('arxiv', voice.on(7, '2607.13285') - 0.1, undefined, 0.6, 0.5);

  return {
    tl, life, fieldOp, pen, penX, auto, strip, fillP, longArrow, sweep, phase, phaseFlash, flat, noLLM, graph, fnTag,
    fnPop, calls, callsTag, state, reads, writes, lanes, laneTag, propose, stamps, fix, rounds, round, restless,
    settled, budget, park, openTag, book, overview, compress, fold, cards, anchors, bookTags, halves, walk, reqs, judges, qm,
    winner, morph, growB, gapA, gapB, winTitle, same, squeeze, tok, tokGap, fig, fin, mapIn, glow, better, cheaper,
    title, arxiv,
  };
}
const scene = buildScene();

const hop = (s: number) => {
  const i = Math.floor(s);
  return i + smooth((s - i) * 1.8);
};

function Pill({ x, y, text, fill, lit, op = 1 }: { x: number; y: number; text: string; fill: number; lit: number; op?: number }) {
  if (op <= 0.003) return null;
  const w = 176;
  const h = 48;
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#0b1220" stroke={SKY} strokeOpacity={0.35 + 0.65 * lit} strokeWidth={2} />
      <clipPath id={`${ID}-pill-${x}`}>
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} />
      </clipPath>
      <rect x={x - w / 2} y={y - h / 2} width={w * clamp01(fill)} height={h} fill={SKY} opacity={0.32} clipPath={`url(#${ID}-pill-${x})`} />
      <text x={x} y={y + 9} textAnchor="middle" fontFamily={ui} fontSize={26} fontWeight={700} fill={lit > 0.5 ? WHITE : SOFT} opacity={0.55 + 0.45 * lit}>
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const flat = g(scene.flat);
  const fin = g(scene.fin);
  const yaw = (-5 + (10 * life) / D) * (1 - flat);
  const baseView = lv(V0, VF, flat);
  const view: View = { ...baseView, yaw };
  const P = projector(view);
  const fieldOp = g(scene.fieldOp);
  const graph = g(scene.graph);
  const sweep = g(scene.sweep);
  const phase = g(scene.phase);

  // where each function sits, through the phases
  const propose = g(scene.propose);
  const fix = g(scene.fix);
  const restlessV = g(scene.restless);
  const park = g(scene.park);
  const fold = g(scene.fold);
  const compress = g(scene.compress);
  const laneY = (i: number) => lerp(LANE_Y[i], LANE_C[i], compress);
  const cardsP = g(scene.cards);
  const nodePos = NODES.map((n, k): Pt => {
    const [X, Y] = tileXY(n.c, n.r);
    const [x0, y0] = P(X, Y, 0);
    const u = stag(propose, k, NODES.length, 6);
    let y1 = laneY(n.gr);
    let x1 = x0;
    if (CROSSED.includes(k)) {
      y1 = lerp(laneY(n.gr), laneY(FINAL_LANE[k]), fix);
      x1 = x0 + SHIFT[k] * fix;
    }
    if (k === RESTLESS) {
      const hopV = hop(restlessV);
      const wob = Math.abs(Math.sin((hopV * Math.PI) / 2));
      y1 = lerp(laneY(4), laneY(3), wob);
      x1 = lerp(x0, PARK[0], park);
      y1 = lerp(y1, PARK[1], park);
    }
    let p: Pt = [lerp(x0, x1, u), lerp(y0, y1, u)];
    if (cardsP > 0 && k !== RESTLESS) {
      const r = cardRect(k);
      p = [lerp(p[0], r.x + r.w / 2, cardsP), lerp(p[1], r.y + r.h / 2, cardsP)];
    }
    return p;
  });

  const look = (c: number, r: number): TileLook | null => {
    const k = r * COLS + c;
    const ni = nodeAt.get(k);
    const tw = 0.2 * Math.pow(0.5 + 0.5 * Math.sin(life * 1.1 + hash(k + 7) * 60), 16);
    const wave = sweep > 0 && sweep < 1 ? Math.exp(-(((c / (COLS - 1) - lerp(-0.1, 1.1, sweep)) / 0.07) ** 2)) : 0;
    let light = Math.max(tw, wave * 0.5);
    if (ni !== undefined) {
      // a function's tile shrinks into its node
      return { fill: tileFill(r, light), scale: 1 - graph, op: 1 - graph * 0.9 };
    }
    light *= 1 - graph;
    return { fill: tileFill(r, light), op: 1 - graph * 0.72, lift: wave * 8 * (1 - flat) };
  };

  // ── results geometry ──
  const morph = g(scene.morph);
  const growB = g(scene.growB);
  const squeeze = g(scene.squeeze);
  const tokP = g(scene.tok);
  const x0w = lerp(270, 230, squeeze);
  const kw = lerp(12, 5, squeeze);
  const x0t = 740;
  const kt = 2300;
  const chartOp = 1 - fin;

  const strip = g(scene.strip);
  const fillP = g(scene.fillP);
  const phaseFlash = g(scene.phaseFlash);

  const halves = g(scene.halves);
  const walk = g(scene.walk);

  const PL = projector({ ...VL, yaw: -4 + (8 * life) / D });
  const PR = projector({ ...VR, yaw: -4 + (8 * life) / D });
  const lStep = walk * (LEFT_WALK.length - 1);
  const rStep = clamp01(walk * 1.25) * (RIGHT_WALK.length - 1);
  const lensPos = (walkPts: Pt[], st: number): [number, number] => {
    const h = hop(st);
    const i0 = Math.min(walkPts.length - 1, Math.floor(h));
    const i1 = Math.min(walkPts.length - 1, i0 + 1);
    const [ax, ay] = tileXY(...walkPts[i0]);
    const [bx, by] = tileXY(...walkPts[i1]);
    return [lerp(ax, bx, h - i0), lerp(ay, by, h - i0)];
  };
  const [lX, lY] = lensPos(LEFT_WALK, lStep);
  const [rX, rY] = lensPos(RIGHT_WALK, rStep);
  const halfLook = (side: 'L' | 'R') => (c: number, r: number): TileLook | null => {
    const si = HALF_SITES.findIndex(([sc, sr]) => sc === c && sr === r);
    if (side === 'L') {
      const ti = LEFT_WALK.findIndex(([wc, wr]) => wc === c && wr === r);
      const seen = ti >= 0 && ti <= lStep + 0.3 && walk > 0;
      if (si >= 0) {
        const found = seen ? 1 : 0;
        return { fill: found ? AMBER : tileFill(r, 0), lift: found * 6, glow: found * 0.7 };
      }
      return seen ? { fill: mix(tileFill(r, 0), GREY, 0.55) } : null;
    }
    if (si >= 0) {
      const order = RIGHT_WALK.findIndex(([wc, wr]) => wc === c && wr === r);
      const found = walk > 0 && order <= rStep + 0.3 ? 1 : 0;
      return { fill: found ? AMBER : tileFill(r, 0), lift: found * 6, glow: found * 0.7 };
    }
    return null;
  };

  // ── final picture ──
  const mapIn = g(scene.mapIn);
  const PE = projector({ ...VEND, yaw: -5 + (10 * life) / D });
  const endSites = SITES.map(([c, r]) => tileAt(PE, c, r, 12));
  const PAGE_E = { x: 560, y: 160, w: 160, h: 200 };
  const bandsE = pageBands(PAGE_E.x, PAGE_E.y + 30 * (1 - mapIn), PAGE_E.w, PAGE_E.h, 1);

  return (
    <g>
      <FieldDefs id={ID} />

      {/* the field, rebuilt in place */}
      <Field id={ID} view={view} look={look} op={fieldOp} floor={1 - flat} />

      {/* Phase I: the program graph */}
      {graph > 0.003 && (
        <g opacity={graph}>
          {EDGES.map(([a, b], i) => {
            const u = stag(g(scene.calls), i, EDGES.length, 8);
            if (u <= 0) return null;
            const [ax, ay] = nodePos[a];
            const [bx, by] = nodePos[b];
            const ex = lerp(ax, bx, u);
            const ey = lerp(ay, by, u);
            const ang = Math.atan2(by - ay, bx - ax);
            const tx = ex - Math.cos(ang) * 12;
            const ty = ey - Math.sin(ang) * 12;
            return (
              <g key={i} opacity={0.8}>
                <line x1={ax} y1={ay} x2={tx} y2={ty} stroke={SOFT} strokeWidth={1.6} />
                {u > 0.95 && <polygon points={`${tx + Math.cos(ang) * 2},${ty + Math.sin(ang) * 2} ${tx - Math.cos(ang - 0.5) * 9},${ty - Math.sin(ang - 0.5) * 9} ${tx - Math.cos(ang + 0.5) * 9},${ty - Math.sin(ang + 0.5) * 9}`} fill={SOFT} />}
              </g>
            );
          })}
          {/* the lanes of Phase II */}
          {g(scene.lanes) > 0.003 &&
            LANE_Y.map((_, i) => {
              const lh = lerp(54, 38, compress);
              const R = { x: 250, y: laneY(i) - lh / 2, w: 780, h: lh };
              // fold: each lane becomes a stage card
              const T = { x: STAGE_X[i], y: 262, w: STAGE_W, h: 40 };
              const r = { x: lerp(R.x, T.x, fold), y: lerp(R.y, T.y, fold), w: lerp(R.w, T.w, fold), h: lerp(R.h, T.h, fold) };
              return (
                <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={10} fill={SKY} fillOpacity={lerp(0.07, 0.3, fold)} stroke={SKY} strokeOpacity={lerp(0.35, 1, fold)} strokeWidth={1.5} opacity={g(scene.lanes)} />
              );
            })}
          {/* functions: nodes, later unit cards */}
          {NODES.map((n, k) => {
            const [x, y] = nodePos[k];
            const pop = stag(g(scene.fnPop), k, NODES.length, 6);
            const pu = stag(propose, k, NODES.length, 6);
            const flash = pu > 0 && pu < 1 ? bump(pu) : 0;
            const r = 9 + 3 * bump(pop) + 4 * flash;
            const isCard = cardsP > 0 && k !== RESTLESS;
            const open = k === RESTLESS && park > 0;
            if (isCard) {
              const cr = cardRect(k);
              const w = lerp(r * 2, cr.w, cardsP);
              const h = lerp(r * 2, cr.h, cardsP);
              return <rect key={k} x={x - w / 2} y={y - h / 2} width={w} height={h} rx={lerp(r, 5, cardsP)} fill={mix('#e2e8f0', '#0c3b5c', cardsP)} stroke={SKY_LIT} strokeWidth={lerp(0, 1.5, cardsP)} />;
            }
            return (
              <g key={k}>
                {flash > 0 && <circle cx={x} cy={y} r={r + 10 * flash} fill="none" stroke={SKY_LIT} strokeWidth={2} opacity={flash} />}
                <circle cx={x} cy={y} r={r} fill={open ? '#0b1220' : '#e2e8f0'} stroke={open ? ROSE : '#ffffff'} strokeWidth={open ? 2.5 : 1} strokeDasharray={open ? '4 4' : undefined} />
              </g>
            );
          })}
          {/* reviewer's stamps */}
          {g(scene.stamps) > 0.003 &&
            [...CHECKED, ...CROSSED].map((k) => {
              const [x, y] = nodePos[k];
              const ok = CHECKED.includes(k);
              return ok ? <Check key={k} x={x + 16} y={y - 16} s={0.9} opacity={g(scene.stamps)} /> : <Cross key={k} x={x + 16} y={y - 16} s={0.8} opacity={g(scene.stamps)} />;
            })}
        </g>
      )}

      {/* Phase I labels and the state */}
      {(() => {
        const [x0, y0] = nodePos[0];
        const [ax, ay] = nodePos[6];
        const [bx, by] = nodePos[12];
        return (
          <g>
            <Label x={x0 - 22} y={y0 + 9} text="functions" anchor="end" size={28} weight={700} color={WHITE} opacity={g(scene.fnTag)} />
            <Label x={(ax + bx) / 2 - 22} y={(ay + by) / 2 + 9} text="calls" anchor="end" size={28} weight={700} color={SOFT} opacity={g(scene.callsTag)} />
          </g>
        );
      })()}
      {g(scene.state) > 0.003 && (
        <g opacity={g(scene.state)}>
          {READERS.map((k, i) => {
            const [x, y] = nodePos[k];
            return <path key={`r${i}`} d={`M1060,${352 + i * 18} Q${(x + 1060) / 2},${y - 40} ${x + 14},${y}`} pathLength={1} strokeDasharray={`${g(scene.reads)} 1`} fill="none" stroke={SKY_LIT} strokeWidth={2.5} />;
          })}
          {WRITERS.map((k, i) => {
            const [x, y] = nodePos[k];
            return <path key={`w${i}`} d={`M${x + 14},${y} Q${(x + 1060) / 2},${y + 50} 1060,${384 + i * 18}`} pathLength={1} strokeDasharray={`${g(scene.writes)} 1`} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} />;
          })}
          <ellipse cx={1120} cy={338} rx={60} ry={14} fill="#16324a" stroke={SKY} strokeWidth={2} />
          <path d="M1060,338 L1060,410 A60,14 0 0 0 1180,410 L1180,338" fill="#0e2538" stroke={SKY} strokeWidth={2} />
          <ellipse cx={1120} cy={338} rx={60} ry={14} fill="#1d4462" stroke={SKY} strokeWidth={2} />
          <Label x={1120} y={384} text="state" size={28} weight={700} color={WHITE} halo={false} />
          <Label x={1120} y={296} text="reads" size={26} weight={700} color={SKY_LIT} opacity={g(scene.reads)} />
          <Label x={1120} y={456} text="writes" size={26} weight={700} color={AMBER_LIT} opacity={g(scene.writes)} />
        </g>
      )}

      {/* Phase II labels: stages, rounds, budget, settled, left open */}
      <Label x={236} y={LANE_Y[0] + 9} text="stages" anchor="end" size={28} weight={700} color={SKY_LIT} opacity={g(scene.laneTag)} />
      <Label x={236} y={LANE_Y[0] + 40} text="a generic example" anchor="end" size={20} color={DIM} opacity={g(scene.laneTag)} />
      {g(scene.rounds) > 0.003 && (
        <g opacity={g(scene.rounds)}>
          {(() => {
            const rd = Math.min(3, Math.floor(g(scene.round)));
            const a = life * 3;
            return (
              <g>
                <circle cx={1090} cy={240} r={20} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray="90 40" transform={`rotate(${(a * 180) / Math.PI} 1090 240)`} />
                <Label x={1122} y={250} text={`round ${rd}`} anchor="start" size={28} weight={700} color={WHITE} />
                <Label x={1070} y={284} text="an example" anchor="start" size={20} color={DIM} />
                <Label x={1070} y={330} text="budget" anchor="start" size={24} color={SOFT} />
                <rect x={1070} y={342} width={150} height={16} rx={8} fill="none" stroke={SOFT} strokeWidth={1.5} />
                <rect x={1070} y={342} width={150 * g(scene.budget)} height={16} rx={8} fill={g(scene.budget) < 0.2 ? ROSE : SOFT} />
              </g>
            );
          })()}
        </g>
      )}
      <Tag x={1144} y={404} text="settled" color={GREEN} size={26} opacity={g(scene.settled)} />
      <Tag x={PARK[0] + 22} y={PARK[1] + 2} text="left open" anchor="start" color={ROSE} size={24} opacity={g(scene.openTag)} />

      {/* Phase III: the Handbook */}
      {g(scene.book) > 0.003 && (
        <g opacity={g(scene.book)}>
          <rect x={240} y={176} width={800} height={lerp(312, 274, clamp01((fold - 0.6) / 0.4))} rx={16} fill="none" stroke={SKY} strokeWidth={2.4} />
          <rect x={260} y={192} width={760 * g(scene.overview)} height={52} rx={10} fill={SKY} fillOpacity={0.3} stroke={SKY_LIT} strokeWidth={1.5} />
          {g(scene.anchors) > 0 &&
            NODES.map((_, k) => {
              if (k === RESTLESS) return null;
              const u = stag(g(scene.anchors), k, NODES.length, 8);
              if (u <= 0) return null;
              const cr = cardRect(k);
              const x = cr.x + cr.w / 2;
              const y0 = cr.y + cr.h;
              const y1 = 500 + (k % 2) * 10;
              return (
                <g key={k}>
                  <line x1={x} y1={y0} x2={x} y2={lerp(y0, y1, u)} stroke={SKY} strokeWidth={1.4} opacity={0.85} />
                  {u >= 1 && <Check x={x} y={y1 + 6} s={0.55} color={GREEN} />}
                </g>
              );
            })}
        </g>
      )}
      {['overview', 'stage cards', 'unit cards', 'anchors checked'].map((t, i) => (
        <Label key={t} x={228} y={[226, 290, 372, 512][i]} text={t} anchor="end" size={26} weight={700} color={i === 3 ? GREEN : SKY_LIT} opacity={g(scene.bookTags[i])} />
      ))}

      {/* the three phases */}
      {strip > 0.003 &&
        ['1 facts', '2 stages', '3 guide'].map((t, i) => {
          const x = 420 + i * 220;
          const u = stag(strip, i, 3, 1);
          const lit = phase === 0 ? clamp01(fillP - i) : phase === i + 1 ? 1 : 0.15;
          const fill = phase === 0 ? clamp01(fillP - i) : phase === i + 1 ? phaseFlash : 0;
          return (
            <g key={t}>
              <Pill x={x} y={72} text={t} fill={fill} lit={lit} op={u} />
              {i < 2 && <line x1={x + 94} y1={72} x2={x + 124} y2={72} stroke={SKY} strokeWidth={2.5} opacity={u * (0.4 + 0.6 * clamp01(fillP - i - 0.8))} />}
            </g>
          );
        })}
      {g(scene.longArrow) > 0.003 && (
        <g opacity={Math.min(1, g(scene.longArrow) * 3)}>
          <Label x={310} y={80} text="code" anchor="end" size={26} weight={700} color={SOFT} />
          <path d="M330,118 L948,118" pathLength={1} strokeDasharray={`${g(scene.longArrow)} 1`} stroke={SOFT} strokeWidth={2.5} />
          {g(scene.longArrow) > 0.97 && <polygon points="958,118 944,111 944,125" fill={SOFT} />}
        </g>
      )}
      <Tag x={420} y={130} text="no LLM calls" color={SOFT} size={22} opacity={g(scene.noLLM)} />

      {/* not by hand */}
      {g(scene.pen) > 0.003 && (
        <g opacity={g(scene.pen)} transform="translate(300, 194) rotate(35)">
          <rect x={-7} y={-46} width={14} height={40} rx={3} fill="#e2e8f0" />
          <polygon points="-7,-6 7,-6 0,8" fill={AMBER_LIT} />
          <rect x={-7} y={-52} width={14} height={7} rx={2} fill={ROSE} />
        </g>
      )}
      <Cross x={300} y={176} s={2.2} opacity={g(scene.penX)} />
      <Label x={344} y={188} text="built automatically, not by hand" anchor="start" size={30} weight={700} color={WHITE} opacity={g(scene.auto)} />

      {/* two halves: the planner alone, and with the Handbook */}
      {halves > 0.003 && (
        <g opacity={halves}>
          {[HL, HR].map((h, i) => (
            <rect key={i} x={h.x} y={h.y} width={h.w} height={h.h} rx={18} fill={i === 0 ? '#1a2130' : '#0b2a40'} fillOpacity={0.5} stroke={i === 0 ? GREY : SKY} strokeWidth={2} />
          ))}
          <Field id={`${ID}-L`} view={{ ...VL, yaw: -4 + (8 * life) / D }} look={halfLook('L')} crop={HALF_CROP} floor={0} />
          <Field id={`${ID}-R`} view={{ ...VR, yaw: -4 + (8 * life) / D }} look={halfLook('R')} crop={HALF_CROP} floor={0} />
          {/* the Handbook beside the right planner, anchored to the sites */}
          {HALF_SITES.map(([c, r], i) => {
            const [tx, ty] = tileAt(PR, c, r, 6);
            const ox = 1140;
            const oy = 318 + i * 20;
            return <path key={i} d={`M${ox},${oy} Q${(ox + tx) / 2},${ty - 60} ${tx},${ty}`} fill="none" stroke={SKY} strokeWidth={1.6} opacity={0.75} />;
          })}
          <Page id={ID} x={1110} y={228} w={86} h={124} split={1} title={0} levels={0} lines={false} />
          <Lens id={ID} view={{ ...VL, yaw: -4 + (8 * life) / D }} X={lX} Y={lY} R={34} op={clamp01(walk * 8)} />
          <Lens id={ID} view={{ ...VR, yaw: -4 + (8 * life) / D }} X={rX} Y={rY} R={34} op={clamp01(walk * 8)} />
          <Label x={HL.x + HL.w / 2} y={HL.y - 18} text="planner alone" size={32} weight={700} color={GREY} />
          <Label x={HR.x + HR.w / 2} y={HR.y - 18} text="planner + Handbook" size={32} weight={700} color={SKY_LIT} />
          {g(scene.winner) > 0.003 && <rect x={HR.x - 6} y={HR.y - 6} width={HR.w + 12} height={HR.h + 12} rx={22} fill="none" stroke={SKY_LIT} strokeWidth={4} opacity={g(scene.winner)} />}
        </g>
      )}
      <Label x={640} y={60} text="30 requests per harness" size={26} color={SOFT} opacity={g(scene.reqs)} />
      {g(scene.judges) > 0.003 && (
        <g opacity={g(scene.judges)}>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <circle cx={560 + i * 36} cy={106} r={15} fill="#1f2937" stroke={WHITE} strokeWidth={2} />
              <circle cx={560 + i * 36} cy={101} r={4.5} fill={WHITE} />
              <path d={`M${551 + i * 36},${114} Q${560 + i * 36},${104} ${569 + i * 36},${114}`} fill={WHITE} />
            </g>
          ))}
          <Label x={652} y={115} text="3 judges" anchor="start" size={26} weight={700} color={WHITE} />
        </g>
      )}
      <Label x={640} y={370} text="?" size={80} weight={800} color={WHITE} opacity={g(scene.qm)} />

      {/* results: win rate, then planner tokens */}
      {morph > 0.003 && chartOp > 0.003 && (
        <g opacity={chartOp}>
          <Label x={x0w} y={150} text="win rate" anchor="start" size={32} weight={800} color={WHITE} opacity={g(scene.winTitle)} />
          {WIN.map((w, gi) => {
            const y = ROW_Y[gi];
            const grow = gi === 0 ? clamp01(morph * 1.4 - 0.4) : growB;
            if (gi === 1 && growB <= 0) return null;
            const wa = w.a * kw;
            const wb = w.b * kw;
            // the Codex pair grows out of the two halves
            const ra = gi === 0 ? { x: lerp(HL.x, x0w, morph), y: lerp(HL.y, y, morph), w: lerp(HL.w, wa, morph), h: lerp(HL.h, BAR_H, morph) } : { x: x0w, y, w: wa * grow, h: BAR_H };
            const rb = gi === 0 ? { x: lerp(HR.x, x0w, morph), y: lerp(HR.y, y + BAR_H + 8, morph), w: lerp(HR.w, wb, morph), h: lerp(HR.h, BAR_H, morph) } : { x: x0w, y: y + BAR_H + 8, w: wb * grow, h: BAR_H };
            const glint = (life * 0.4 + gi * 0.5) % 1;
            return (
              <g key={w.name}>
                <Label x={x0w - 18} y={y + BAR_H + 14} text={w.name} anchor="end" size={30} weight={700} color={SOFT} opacity={grow} />
                <rect x={ra.x} y={ra.y} width={ra.w} height={ra.h} rx={8} fill={GREY} fillOpacity={lerp(0.25, 1, grow)} stroke={GREY} strokeWidth={2} />
                <rect x={rb.x} y={rb.y} width={rb.w} height={rb.h} rx={8} fill={SKY} fillOpacity={lerp(0.25, 1, grow)} stroke={SKY} strokeWidth={2} />
                {grow >= 1 && <rect x={rb.x + rb.w * glint - 10} y={rb.y + 3} width={20} height={BAR_H - 6} rx={6} fill="#ffffff" opacity={0.18 * bump(glint)} />}
                <Label x={x0w + wa + 12} y={y + 31} text={`${w.a}%`} anchor="start" size={30} weight={700} color={GREY} opacity={clamp01(grow * 3 - 2) * (1 - squeeze)} />
                <Label x={x0w + wb + 12} y={y + BAR_H + 39} text={`${w.b}%`} anchor="start" size={30} weight={800} color={SKY_LIT} opacity={clamp01(grow * 3 - 2) * (1 - squeeze)} />
                {gi === 0 && (
                  <g opacity={clamp01(grow * 3 - 2) * (1 - squeeze)}>
                    <Label x={x0w + 14} y={y + 29} text="planner alone" anchor="start" size={22} weight={700} color="#0b1220" halo={false} />
                    <Label x={x0w + 14} y={y + BAR_H + 37} text="with Handbook" anchor="start" size={22} weight={700} color="#0b1220" halo={false} />
                  </g>
                )}
                <Label x={lerp(1090, x0w + 45.6 * kw + 30, squeeze)} y={y + BAR_H + 24} text={w.gap} anchor={squeeze > 0.5 ? 'start' : 'middle'} size={lerp(60, 36, squeeze)} weight={800} color={GREEN} opacity={gi === 0 ? g(scene.gapA) : g(scene.gapB)} />
              </g>
            );
          })}
          <Tag x={640} y={500} text="same model" color={WHITE} size={26} opacity={g(scene.same)} />
          {tokP > 0.003 && (
            <g>
              <Label x={x0t} y={150} text="tokens per request" anchor="start" size={32} weight={800} color={WHITE} opacity={tokP} />
              {TOK.map((t, gi) => {
                const y = ROW_Y[gi];
                const wa = t.a * kt * tokP;
                const wb = t.b * kt * tokP;
                return (
                  <g key={gi}>
                    <rect x={x0t} y={y} width={wa} height={BAR_H} rx={8} fill={GREY} />
                    <rect x={x0t} y={y + BAR_H + 8} width={wb} height={BAR_H} rx={8} fill={SKY} />
                    <Label x={x0t + t.a * kt + 12} y={y + 31} text={`${t.a}M`} anchor="start" size={26} weight={700} color={GREY} opacity={clamp01(tokP * 3 - 2)} />
                    <Label x={x0t + t.b * kt + 12} y={y + BAR_H + 39} text={`${t.b}M`} anchor="start" size={26} weight={800} color={SKY_LIT} opacity={clamp01(tokP * 3 - 2)} />
                    {gi === 0 && (
                      <g opacity={clamp01(tokP * 3 - 2)}>
                        <Label x={x0t + 12} y={y + 29} text="planner alone" anchor="start" size={22} weight={700} color="#0b1220" halo={false} />
                        <Label x={x0t + 12} y={y + BAR_H + 37} text="with Handbook" anchor="start" size={22} weight={700} color="#0b1220" halo={false} />
                      </g>
                    )}
                    <Label x={1090} y={y + BAR_H + 24} text={t.gap} anchor="start" size={36} weight={800} color={GREEN} opacity={g(scene.tokGap)} />
                  </g>
                );
              })}
              <Label x={x0t} y={500} text="the authors’ numbers, Fig. 3c" anchor="start" size={22} color={DIM} opacity={g(scene.fig)} />
            </g>
          )}
        </g>
      )}

      {/* the end: the map, better and cheaper */}
      {fin > 0.003 && (
        <g>
          <g opacity={mapIn}>
            <Field id={`${ID}-E`} view={{ ...VEND, yaw: -5 + (10 * life) / D }} look={(c, r) => {
              const si = SITES.findIndex(([sc, sr]) => sc === c && sr === r);
              if (si >= 0) return { fill: AMBER, lift: 12, glow: 0.9 };
              const tw = 0.2 * Math.pow(0.5 + 0.5 * Math.sin(life * 1.1 + hash(r * 30 + c + 7) * 60), 16);
              return tw > 0.01 ? { fill: tileFill(r, tw) } : null;
            }} />
            <Thread view={{ ...VEND, yaw: -5 + (10 * life) / D }} sites={SITES} lifts={SITES.map(() => 12)} p={mapIn} />
            {endSites.map(([tx, ty], i) => {
              const b = bandsE[2];
              const ox = b.x + b.w * (0.15 + 0.14 * i);
              const oy = b.y + b.h;
              return <path key={i} d={`M${ox},${oy} Q${(ox + tx) / 2},${(oy + ty) / 2 - 30} ${tx},${ty - 4}`} fill="none" stroke={SKY} strokeWidth={1.8} opacity={0.8 * mapIn} />;
            })}
            <Page id={ID} x={PAGE_E.x} y={PAGE_E.y + 30 * (1 - mapIn)} w={PAGE_E.w} h={PAGE_E.h} split={1} title={0} levels={0} glow={g(scene.glow)} />
          </g>
          {/* better: the win-rate gaps; cheaper: the token savings */}
          {(() => {
            const b = g(scene.better);
            const c = g(scene.cheaper);
            return (
              <g>
                <Label x={200} y={252} text="better ↑" size={44} weight={800} color={GREEN} opacity={b} />
                <Label x={200} y={296} text="win rate +10.0 · +18.9" size={24} weight={600} color={SOFT} opacity={b} />
                <Label x={1080} y={252} text="cheaper ↓" size={44} weight={800} color={GREEN} opacity={c} />
                <Label x={1080} y={296} text="tokens −12.7% · −8.6%" size={24} weight={600} color={SOFT} opacity={c} />
              </g>
            );
          })()}
          <Label x={640} y={86} text="The Harness Handbook" size={44} weight={800} color={WHITE} opacity={g(scene.title)} />
          <Label x={640} y={128} text="arXiv 2607.13285" size={28} weight={600} color={SKY_LIT} opacity={g(scene.arxiv)} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
