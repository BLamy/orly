// Test-Time Compute, chapter 4: the first bead forks into a radial tree of 729 endings; greedy turns the wrong way at
// the first fork, beam search keeps four paths and the right one wins; widths 1, 4, 16 cost 18, 60, 183 nodes.
import { CanvasLayer, Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-4.voice.json';
import {
  BIG,
  Bead,
  CastDefs,
  Coins,
  DIM,
  GOLD,
  GREYB,
  INK,
  Lens,
  RIGHT_LIT,
  SOFT,
  T,
  Ticket,
  VOTE,
  WRONG_LIT,
  bump,
  clamp01,
  lerp,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-test-time-4';

// ── the search, actually run (the book's earlier drawing, same seeds) ──────
const D = 6;
const B = 3;
const SIG = 0.8;
const SWEEP = [1, 4, 16].map((w) => {
  const rand = mulberry32(17 + w);
  const g = gaussian(rand);
  let hit = 0;
  let exp = 0;
  for (let k = 0; k < 4000; k++) {
    let beams = [{ on: true, score: 0 }];
    for (let d = 0; d < D; d++) {
      const cand: { on: boolean; score: number }[] = [];
      for (const b of beams)
        for (let c = 0; c < B; c++) {
          exp++;
          const on = b.on && c === 0;
          cand.push({ on, score: b.score + (on ? 1 : 0) + SIG * g() });
        }
      cand.sort((a, b2) => b2.score - a.score);
      beams = cand.slice(0, w);
    }
    if (beams.some((b) => b.on)) hit++;
  }
  return { w, success: hit / 4000, nodes: Math.round(exp / 4000), hits: hit };
});
const GREEDY_HITS = SWEEP[0].hits; // 455 of 4000
// the showcased tree (seed 301): greedy dies at the first fork, beam 4 recovers
const { SCORES, GREEDY, LEVELS } = (() => {
  const rand = mulberry32(301);
  const g = gaussian(rand);
  const memo = new Map<string, number>();
  const sc = (path: string): number => {
    if (!memo.has(path)) memo.set(path, ([...path].every((c) => c === '0') ? 1 : 0) + SIG * g());
    return memo.get(path) as number;
  };
  let gp = '';
  for (let d = 0; d < D; d++) {
    let best = -1e9;
    let bc = 0;
    for (let c = 0; c < B; c++) {
      const s = sc(gp + c);
      if (s > best) {
        best = s;
        bc = c;
      }
    }
    gp += bc;
  }
  let beams = [{ path: '', score: 0 }];
  const levels: { kept: string[]; dropped: string[]; greenRank: number }[] = [];
  for (let d = 0; d < D; d++) {
    const cand: { path: string; score: number }[] = [];
    for (const b of beams)
      for (let c = 0; c < B; c++) {
        const p = b.path + c;
        cand.push({ path: p, score: b.score + sc(p) });
      }
    cand.sort((a, b2) => b2.score - a.score);
    const green = '0'.repeat(d + 1);
    levels.push({
      kept: cand.slice(0, 4).map((x) => x.path),
      dropped: cand.slice(4).map((x) => x.path),
      greenRank: cand.findIndex((x) => x.path === green) + 1,
    });
    beams = cand.slice(0, 4);
  }
  return { SCORES: [0, 1, 2].map((c) => sc(String(c))), GREEDY: gp, LEVELS: levels };
})();

// ── the tree, radial, in local coordinates around (0, 0) ───────────────────
const R = (d: number) => (d === 0 ? 0 : 24 + d * 37);
const OFF = [0, 1, 2, 1, 0, 2];
interface Node {
  path: string;
  d: number;
  ang: number;
  x: number;
  y: number;
  parent: string;
}
const NODES = new Map<string, Node>();
const BY_LEVEL: Node[][] = Array.from({ length: D + 1 }, () => []);
(() => {
  const add = (path: string, d: number, a0: number, a1: number) => {
    const ang = (a0 + a1) / 2;
    const n: Node = { path, d, ang, x: R(d) * Math.cos(ang), y: R(d) * Math.sin(ang), parent: path.slice(0, -1) };
    NODES.set(path, n);
    BY_LEVEL[d].push(n);
    if (d === D) return;
    const w = (a1 - a0) / 3;
    for (let c = 0; c < 3; c++) {
      const slot = (c + OFF[d]) % 3;
      const s0 = a0 + slot * w;
      const mid = s0 + w / 2;
      const half = (w / 2) * 0.93;
      add(path + c, d + 1, mid - half, mid + half);
    }
  };
  const th0 = -Math.PI / 2 - Math.PI / 3;
  add('', 0, th0, th0 + Math.PI * 2);
})();
const polar = (ang: number, r: number) => ({ x: r * Math.cos(ang), y: r * Math.sin(ang) });
function edgeD(n: Node, u = 1) {
  const p = NODES.get(n.parent) as Node;
  const rm = (R(p.d) + R(n.d)) / 2;
  const P0 = { x: p.x, y: p.y };
  const P1 = polar(p.d === 0 ? n.ang : p.ang, rm);
  const P2 = polar(n.ang, rm);
  const P3 = { x: n.x, y: n.y };
  if (u >= 1) return `M${P0.x.toFixed(1)},${P0.y.toFixed(1)}C${P1.x.toFixed(1)},${P1.y.toFixed(1)} ${P2.x.toFixed(1)},${P2.y.toFixed(1)} ${P3.x.toFixed(1)},${P3.y.toFixed(1)}`;
  const L = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });
  const A = L(P0, P1);
  const Bm = L(P1, P2);
  const C = L(P2, P3);
  const AB = L(A, Bm);
  const BC = L(Bm, C);
  const E = L(AB, BC);
  return `M${P0.x.toFixed(1)},${P0.y.toFixed(1)}C${A.x.toFixed(1)},${A.y.toFixed(1)} ${AB.x.toFixed(1)},${AB.y.toFixed(1)} ${E.x.toFixed(1)},${E.y.toFixed(1)}`;
}
const LEVEL_EDGES = BY_LEVEL.map((ns, d) => (d === 0 ? '' : ns.map((n) => edgeD(n)).join('')));
const NODE_R = [0, 10, 6.5, 4.2, 3, 2.1, 1.6];
const LEVEL_DOTS = BY_LEVEL.map((ns, d) =>
  d === 0 ? '' : ns.map((n) => `M${(n.x - NODE_R[d]).toFixed(1)},${n.y.toFixed(1)}a${NODE_R[d]},${NODE_R[d]} 0 1,0 ${2 * NODE_R[d]},0a${NODE_R[d]},${NODE_R[d]} 0 1,0 ${-2 * NODE_R[d]},0`).join(''),
);
const prefixes = (p: string) => Array.from({ length: p.length }, (_, i) => p.slice(0, i + 1));
const GREEN_PATH = prefixes('000000');
const GREEDY_PATH = prefixes(GREEDY);
const pathD = (ps: string[]) => ps.map((p) => edgeD(NODES.get(p) as Node)).join('');
const GREEN_D = pathD(GREEN_PATH);
const GREEDY_D = pathD(GREEDY_PATH);
// everything below the right first step (for "gone for good")
const LOST_D = [...NODES.values()].filter((n) => n.path.startsWith('0') && n.d > 1).map((n) => edgeD(n)).join('');

// the 4,000 greedy runs as a field of dots, 455 of them green
const FIELD_COLS = 80;
const FIELD_ROWS = 50;
const FIELD = { x: 860, y: 190, cell: 4.4 };
const FIELD_GREEN = (() => {
  const r = mulberry32(404);
  const idx = Array.from({ length: 4000 }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const set = new Uint8Array(4000);
  for (let i = 0; i < GREEDY_HITS; i++) set[idx[i]] = 1;
  return set;
})();
const FIELD_ORDER = (() => {
  const r = mulberry32(405);
  return Array.from({ length: 4000 }, () => r());
})();

const TC0 = { x: 540, y: 306 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 · a chain forks into a tree
  const chainIn = ch('chainIn');
  tl.tween(chainIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const unfinished = ch('unfinished');
  tl.tween(unfinished, 1, { at: voice.on(0, 'finish') - 0.1, dur: 0.6, ease: ease.move });
  const fork = ch('fork');
  tl.tween(fork, 1, { at: voice.on(0, 'fork') - 0.15, dur: 0.9, ease: ease.move });
  const grow1 = ch('grow1');
  tl.tween(grow1, 1, { at: voice.on(0, 'three ways'), dur: 0.8, ease: ease.move });
  const right1 = ch('right1');
  tl.tween(right1, 1, { at: voice.on(0, 'one of them'), dur: 0.5, ease: ease.enter });
  const grow = ch('grow', 1);
  tl.tween(grow, 6, { at: voice.on(0, 'Six forks'), dur: voice.on(0, 'tree') - voice.on(0, 'Six forks'), ease: ease.linear });
  const treeLbl = ch('treeLbl');
  tl.tween(treeLbl, 1, { at: voice.on(0, 'tree') - 0.1, dur: 0.6, ease: ease.pop });
  const l0Out = ch('l0Out');
  tl.tween(l0Out, 1, { at: voice.on(1, 'step scorer') - 0.3, dur: 0.5, ease: ease.move });

  // the camera: in on the first fork for lines 1–2, out again as greedy walks
  const zoom = ch('zoom');
  tl.tween(zoom, 1, { at: voice.on(1, 'At every') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(zoom, 0, { at: voice.on(2, 'turns'), dur: 1.3, ease: ease.move });

  // line 1 · the scorer
  const scorer = ch('scorer');
  tl.tween(scorer, 1, { at: voice.on(1, 'step scorer'), dur: 0.6, ease: ease.enter });
  const plus = ch('plus');
  tl.tween(plus, 1, { at: voice.on(1, 'plus one') - 0.1, dur: 0.6, ease: ease.pop });
  const noise = ch('noise');
  tl.tween(noise, 1, { at: voice.on(1, 'buried'), dur: 0.6, ease: ease.enter });
  const greenU = ch('greenU');
  tl.tween(greenU, 1, { at: voice.on(1, 'Green'), dur: 1.4, ease: ease.draw });
  const scorerOut = ch('scorerOut');
  tl.tween(scorerOut, 1, { at: voice.on(2, 'Greedy') - 0.1, dur: 0.5, ease: ease.move });

  // line 2 · greedy
  const gMark = ch('gMark');
  tl.tween(gMark, 1, { at: voice.on(2, 'Greedy'), dur: 0.5, ease: ease.pop });
  const chips = ch('chips');
  tl.tween(chips, 1, { at: voice.on(2, 'very first') - 0.1, dur: 0.6, ease: ease.enter });
  const shout = ch('shout');
  tl.tween(shout, 1, { at: voice.on(2, 'noise outshouts'), dur: 0.7, ease: ease.pop });
  const gWalk = ch('gWalk');
  tl.tween(gWalk, 6, { at: voice.on(2, 'turns'), dur: voice.after(2, 'way') - voice.on(2, 'turns') + 0.6, ease: ease.move });
  const lost = ch('lost');
  tl.tween(lost, 1, { at: voice.on(2, 'gone') - 0.1, dur: 0.9, ease: ease.move });
  const chipsOut = ch('chipsOut');
  tl.tween(chipsOut, 1, { at: voice.on(2, 'turns'), dur: 0.5, ease: ease.move });

  // line 3 · four thousand trees
  const field = ch('field');
  tl.tween(field, 1, { at: voice.on(3, 'four thousand'), dur: voice.on(3, 'eleven') - voice.on(3, 'four thousand') - 0.1, ease: ease.linear });
  const eleven = ch('eleven');
  tl.tween(eleven, 1, { at: voice.on(3, 'eleven'), dur: 0.6, ease: ease.pop });
  const fatal = ch('fatal');
  tl.tween(fatal, 1, { at: voice.on(3, 'early mistake'), dur: 1.2, ease: ease.linear });
  const sixF = ch('sixF');
  tl.tween(sixF, 1, { at: voice.on(3, 'six forks'), dur: 1.4, ease: ease.linear });
  const fieldOut = ch('fieldOut');
  tl.tween(fieldOut, 1, { at: voice.on(4, 'Beam'), dur: 0.6, ease: ease.move });

  // line 4 · beam search
  const beamOn = ch('beamOn');
  tl.tween(beamOn, 1, { at: voice.on(4, 'Beam'), dur: 0.7, ease: ease.move });
  const beamL = ch('beamL');
  const lv = [voice.on(4, 'four best'), voice.on(4, 'alive'), voice.on(4, 'every level'), voice.on(4, 'survivors'), voice.on(4, 'stays'), voice.on(4, 'bottom')];
  lv.forEach((t0, i) => tl.tween(beamL, i + 1, { at: t0 - 0.1, dur: 0.6, ease: ease.move }));
  const sumLbl = ch('sumLbl');
  tl.tween(sumLbl, 1, { at: voice.on(4, 'On this same'), dur: 0.5, ease: ease.enter });
  const wins = ch('wins');
  tl.tween(wins, 1, { at: voice.on(4, 'wins'), dur: 0.6, ease: ease.pop });

  // line 5 · widths 1, 4, 16
  const slide = ch('slide');
  tl.tween(slide, 1, { at: voice.on(5, 'Sweep'), dur: 1.2, ease: ease.move });
  const names = ch('names');
  tl.tween(names, 1, { at: voice.on(5, 'successes'), dur: 0.6, ease: ease.enter });
  const w1 = ch('w1');
  tl.tween(w1, 1, { at: voice.on(5, 'Width one'), dur: 1.0, ease: ease.move });
  const w4 = ch('w4');
  tl.tween(w4, 1, { at: voice.on(5, 'Width four'), dur: 1.0, ease: ease.move });
  const w16 = ch('w16');
  tl.tween(w16, 1, { at: voice.on(5, 'Width sixteen'), dur: 1.2, ease: ease.move });

  // line 6 · only this example; the published shape
  const thisEx = ch('thisEx');
  tl.tween(thisEx, 1, { at: voice.on(6, 'this example'), dur: 0.5, ease: ease.enter });
  const colsOut = ch('colsOut');
  tl.tween(colsOut, 1, { at: voice.on(6, 'published') - 0.2, dur: 0.6, ease: ease.move });
  const sketch = ch('sketch');
  tl.tween(sketch, 1, { at: voice.on(6, 'published'), dur: 0.6, ease: ease.enter });
  const beamLine = ch('beamLine');
  tl.tween(beamLine, 1, { at: voice.on(6, 'beam search'), dur: 1.4, ease: ease.draw });
  const bonLine = ch('bonLine');
  tl.tween(bonLine, 1, { at: voice.on(6, 'best-of-N') - 0.2, dur: 1.4, ease: ease.draw });
  const sketchOut = ch('sketchOut');
  tl.tween(sketchOut, 1, { at: voice.at(7) - 0.1, dur: 0.6, ease: ease.move });

  // line 7 · four ways to spend inference; the economic question
  const icons = ch('icons');
  const ic = [voice.on(7, 'Sampling'), voice.on(7, 'voting'), voice.on(7, 'grading'), voice.on(7, 'searching')];
  ic.forEach((t0, i) => tl.tween(icons, i + 1, { at: t0, dur: 0.5, ease: ease.pop }));
  const moreInf = ch('moreInf');
  tl.tween(moreInf, 1, { at: voice.on(7, 'more inference'), dur: 1.0, ease: ease.move });
  const question = ch('question');
  tl.tween(question, 1, { at: voice.on(7, 'economic') - 0.1, dur: 1.0, ease: ease.move });
  const bigM = ch('bigM');
  tl.tween(bigM, 1, { at: voice.on(7, 'bigger model') - 0.1, dur: 0.6, ease: ease.pop });

  return {
    tl,
    life,
    chainIn,
    unfinished,
    fork,
    grow1,
    right1,
    grow,
    treeLbl,
    l0Out,
    zoom,
    scorer,
    plus,
    noise,
    greenU,
    scorerOut,
    gMark,
    chips,
    shout,
    gWalk,
    lost,
    chipsOut,
    field,
    eleven,
    fatal,
    sixF,
    fieldOut,
    beamOn,
    beamL,
    sumLbl,
    wins,
    slide,
    names,
    w1,
    w4,
    w16,
    thisEx,
    colsOut,
    sketch,
    beamLine,
    bonLine,
    sketchOut,
    icons,
    moreInf,
    question,
    bigM,
  };
}
const scene = buildScene();
type Sc = typeof scene;
type Num = { [K in keyof Sc]: Sc[K] extends ChannelRef<number> ? K : never }[keyof Sc];

// beam sweep columns
const COLS = [
  { key: 'w1' as const, x: 720, ...SWEEP[0], pct: '11%' },
  { key: 'w4' as const, x: 900, ...SWEEP[1], pct: '47%' },
  { key: 'w16' as const, x: 1080, ...SWEEP[2], pct: '77%' },
];
const COIN_T = 190 / 183;

// the published shape, a sketch with no numbers
const SK = { x0: 680, x1: 1180, y0: 420, y1: 150 };
const skPath = (f: (u: number) => number, upto: number) => {
  let d = '';
  const n = 40;
  for (let i = 0; i <= n * upto; i++) {
    const u = i / n;
    d += `${i === 0 ? 'M' : 'L'}${lerp(SK.x0, SK.x1, u).toFixed(1)},${lerp(SK.y0, SK.y1, f(u)).toFixed(1)}`;
  }
  return d;
};
const beamF = (u: number) => 0.35 + 0.42 * (1 - Math.exp(-u * 5));
const bonF = (u: number) => 0.12 + 0.72 * Math.pow(u, 0.75);

export function Render({ s }: { s: SceneState }) {
  const v = (k: Num) => s.get(scene[k] as ChannelRef<number>);
  const life = v('life');
  const fork = v('fork');
  const grow = v('grow');
  const zoom = smooth(v('zoom'));
  const slide = smooth(v('slide'));
  const greenU = v('greenU');
  const lost = v('lost');
  const beamOn = v('beamOn');
  const beamL = v('beamL');

  // tree placement: centre, then left and smaller for the sweep
  const tScale = lerp(1, 0.7, slide);
  const tx = lerp(TC0.x, 300, slide);
  const ty = lerp(TC0.y, 300, slide);
  const rot = life * 14; // a slow turn, degrees
  // camera on the first fork
  const camK = lerp(1, 2.3, zoom);
  const camX = lerp(640, tx, zoom);
  const camY = lerp(360, ty, zoom);
  const toStage = (lx: number, ly: number) => {
    const a = (rot * Math.PI) / 180;
    const x = tx + tScale * (lx * Math.cos(a) - ly * Math.sin(a));
    const y = ty + tScale * (lx * Math.sin(a) + ly * Math.cos(a));
    return { x: (x - camX) * camK + 640, y: (y - camY) * camK + 360 };
  };
  const treeT = `translate(640,360) scale(${camK}) translate(${-camX},${-camY}) translate(${tx},${ty}) scale(${tScale}) rotate(${rot})`;
  const sw = 1 / (tScale * camK); // keep strokes steady under zoom

  // growth of levels 2..6
  const levelU = (d: number) => (d === 1 ? v('grow1') : clamp01(grow - (d - 1) + 1));
  const treeO = smooth(fork);

  // chain of five beads before the fork
  const chainO = v('chainIn') * (1 - smooth(fork));

  // greedy marker
  const gWalk = v('gWalk');
  const gStep = Math.floor(gWalk);
  const gFrac = gWalk - gStep;
  const gFrom = gStep === 0 ? NODES.get('') : NODES.get(GREEDY.slice(0, gStep));
  const gTo = NODES.get(GREEDY.slice(0, Math.min(6, gStep + 1)));
  const gPos = gFrom && gTo ? { x: lerp(gFrom.x, gTo.x, smooth(gFrac)), y: lerp(gFrom.y, gTo.y, smooth(gFrac)) } : { x: 0, y: 0 };
  const greedyO = v('gMark') * (1 - smooth(beamOn));

  // beam rings
  const beamRings: ReactNode[] = [];
  const beamEdges: string[] = [];
  if (beamOn > 0.01) {
    for (let d = 0; d < D; d++) {
      const u = clamp01(beamL - d);
      if (u <= 0) break;
      const lvl = LEVELS[d];
      for (const p of lvl.kept) {
        beamEdges.push(edgeD(NODES.get(p) as Node, Math.min(1, u * 1.4)));
        const n = NODES.get(p) as Node;
        const isG = p === '0'.repeat(d + 1);
        beamRings.push(<circle key={`k${p}`} cx={n.x} cy={n.y} r={(NODE_R[d + 1] + 5) * sw * 1.1} fill="none" stroke={isG ? RIGHT_LIT : INK} strokeWidth={2.4 * sw} opacity={smooth(u)} />);
      }
      // the ones that just dropped out flash, then go
      if (u < 1)
        for (const p of lvl.dropped) {
          const n = NODES.get(p) as Node;
          beamRings.push(<circle key={`d${p}`} cx={n.x} cy={n.y} r={(NODE_R[d + 1] + 3) * sw} fill={WRONG_LIT} opacity={0.7 * bump(u)} />);
        }
    }
  }
  const curLevel = Math.max(0, Math.min(D - 1, Math.ceil(beamL) - 1));
  const greenRank = LEVELS[curLevel].greenRank;
  const gNode = NODES.get('0'.repeat(curLevel + 1)) as Node;
  const gStage = toStage(gNode.x, gNode.y);

  // the first fork's children on stage (for the scorer and chips)
  const kid = [0, 1, 2].map((c) => NODES.get(String(c)) as Node);
  const kidStage = kid.map((n) => toStage(n.x, n.y));
  const scorerO = v('scorer') * (1 - v('scorerOut'));
  const chipsO = v('chips') * (1 - v('chipsOut'));

  // field of 4000 runs
  const fieldO = clamp01(v('field') * 6) * (1 - v('fieldOut'));

  // sweep columns
  const colsO = smooth(slide) * (1 - v('colsOut'));
  const sketchO = v('sketch') * (1 - v('sketchOut'));
  const iconsN = v('icons');
  const q = smooth(v('question'));

  return (
    <g>
      <CastDefs uid={UID} />
      <ellipse cx={TC0.x} cy={TC0.y} rx={420} ry={300} fill={`url(#${UID}-glow)`} opacity={0.18} />

      {/* ── line 0: the chain before the fork ── */}
      {chainO > 0.01 && (
        <g opacity={chainO}>
          <line x1={TC0.x} y1={TC0.y} x2={TC0.x + 4 * 90} y2={TC0.y} stroke={GREYB} strokeWidth={3} opacity={1 - v('unfinished') * 0.6} />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              {i === 0 && <Bead uid={UID} x={TC0.x} y={TC0.y} r={26} state="ok" />}
              {i > 0 && <Bead uid={UID} x={TC0.x + i * 90} y={TC0.y} r={26} state="ok" o={1 - v('unfinished')} />}
              {i > 0 && <Bead uid={UID} x={TC0.x + i * 90} y={TC0.y} r={26} state="none" o={v('unfinished')} />}
            </g>
          ))}
          <T x={TC0.x + 180} y={TC0.y + 80} s={28} c={SOFT} o={v('unfinished')}>
            why wait for the end?
          </T>
        </g>
      )}

      {/* ── the tree ── */}
      {treeO > 0.01 && (
        <g transform={treeT} opacity={treeO}>
          {[1, 2, 3, 4, 5, 6].map((d) => {
            const u = levelU(d);
            if (u <= 0) return null;
            const dimLost = 1;
            const edges = u >= 1 ? LEVEL_EDGES[d] : BY_LEVEL[d].map((n) => edgeD(n, smooth(u))).join('');
            return (
              <g key={d} opacity={dimLost}>
                <path d={edges} fill="none" stroke="#6f7f9e" strokeWidth={[0, 2.6, 2, 1.5, 1.1, 0.8, 0.6][d] * sw * 1.2} opacity={[0, 0.9, 0.85, 0.8, 0.7, 0.62, 0.55][d]} />
                {u > 0.85 && <path d={LEVEL_DOTS[d]} fill={d === 6 ? '#b8c6e0' : '#8fa0c2'} opacity={smooth((u - 0.85) / 0.15) * (d === 6 ? 0.85 : 0.9)} />}
              </g>
            );
          })}
          {/* the right branch, then lost */}
          {lost > 0.01 && beamOn < 1 && <path d={LOST_D} fill="none" stroke="#14171f" strokeWidth={3 * sw} opacity={0.75 * lost * (1 - beamOn)} />}
          {greenU > 0.01 && (
            <path
              d={GREEN_D}
              fill="none"
              stroke={RIGHT_LIT}
              strokeWidth={5 * sw}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${greenU} 1`}
              opacity={1 - 0.75 * lost * (1 - beamOn)}
            />
          )}
          {/* beam: the kept paths */}
          {beamEdges.length > 0 && <path d={beamEdges.join('')} fill="none" stroke={INK} strokeWidth={3.2 * sw} opacity={0.9 * beamOn} strokeLinecap="round" />}
          {beamOn > 0.01 && greenU > 0 && <path d={GREEN_D} fill="none" stroke={RIGHT_LIT} strokeWidth={5 * sw} strokeLinecap="round" pathLength={1} strokeDasharray={`${clamp01(beamL / 6)} 1`} opacity={beamOn} />}
          {beamRings}
          {/* greedy */}
          {greedyO > 0.01 && gWalk > 0 && (
            <path d={GREEDY_D} fill="none" stroke={WRONG_LIT} strokeWidth={4.5 * sw} strokeLinecap="round" pathLength={1} strokeDasharray={`${clamp01(gWalk / 6)} 1`} opacity={greedyO} />
          )}

          {/* six forks on greedy's path */}
          {v('sixF') > 0.01 &&
            GREEDY_PATH.map((p, i) => {
              const n = NODES.get(p) as Node;
              const u = clamp01(v('sixF') * 7 - i);
              return <circle key={p} cx={n.x} cy={n.y} r={(9 - i) * sw * 1.2} fill={GOLD} opacity={smooth(u) * (1 - beamOn)} />;
            })}
          {/* root and first children as beads */}
          <Bead uid={UID} x={0} y={0} r={15 * sw * 1.4} state="ok" />
          {kid.map((n, c) => {
            const u = smooth(v('grow1'));
            const st = c === 0 && v('right1') > 0.5 ? 'ok' : 'grey';
            return <Bead key={c} uid={UID} x={n.x * u} y={n.y * u} r={10 * sw * 1.4} state={st} o={u} glow={c === 0 ? bump(v('right1')) : 0} />;
          })}
          {greedyO > 0.01 && <circle cx={gPos.x} cy={gPos.y} r={30 * sw} fill="none" stroke={INK} strokeWidth={4 * sw} opacity={greedyO} />}
        </g>
      )}

      {/* ── line 0 labels ── */}
      <g opacity={v('right1') * (1 - v('l0Out'))}>
        <T x={170} y={250} s={30} c={SOFT}>
          3 ways on,
        </T>
        <T x={170} y={288} s={30} c={RIGHT_LIT}>
          1 right
        </T>
      </g>
      <g opacity={v('treeLbl') * (1 - v('l0Out'))}>
        <T x={1050} y={290} s={110} w={800}>
          729
        </T>
        <T x={1050} y={340} s={30} c={SOFT}>
          endings
        </T>
        <text x={1050} y={392} fontSize={30} fontWeight={600} fontFamily={ui} fill={DIM} textAnchor="middle">
          {'6 forks deep: 3'}
          <tspan dy={-12} fontSize={20}>
            6
          </tspan>
        </text>
      </g>

      {/* ── line 1: the scorer at the first fork ── */}
      {scorerO > 0.01 && (
        <g opacity={scorerO}>
          {kidStage.map((p, c) => {
            const wob = v('noise') * 0.8 * Math.sin(2 * Math.PI * (life * (40 + c * 7) + c * 0.3));
            const base = 0.5 + wob * 0.45;
            const bump1 = c === 0 ? v('plus') : 0;
            const h = 70 * Math.max(0.12, base) + 70 * bump1;
            const bx = p.x + (c === 0 ? -56 : 50);
            return (
              <g key={c}>
                <rect x={bx - 13} y={p.y + 30 - h} width={26} height={h} rx={7} fill={c === 0 ? RIGHT_LIT : '#b8c6e0'} stroke="#0c0e14" strokeWidth={2} />
              </g>
            );
          })}
          <T x={kidStage[0].x - 80} y={kidStage[0].y + 30 - 70 * (0.5 + v('plus')) + 10} s={34} c={RIGHT_LIT} a="end" o={v('plus')} w={800}>
            +1
          </T>
          <T x={640} y={64} s={30}>
            scorer: +1 for the right child, plus noise
          </T>
          <T x={640} y={102} s={26} c={DIM} o={v('noise')}>
            noise ±0.8
          </T>
        </g>
      )}
      {/* ── line 2: greedy at the first fork ── */}
      {chipsO > 0.01 && (
        <g opacity={chipsO}>
          {kidStage.map((p, c) => {
            const big = c === 1 ? v('shout') : 0;
            return (
              <g key={c}>
                <T x={p.x + (c === 0 ? -14 : 14)} y={p.y + (c === 0 ? -34 : 52)} s={30 + 8 * big} c={c === 0 ? RIGHT_LIT : c === 1 ? WRONG_LIT : SOFT} a={c === 0 ? 'end' : 'start'} w={800}>
                  {SCORES[c].toFixed(2)}
                </T>
              </g>
            );
          })}
          <T x={640} y={64} s={30} c={SOFT}>
            greedy: take the highest score
          </T>
          <T x={640} y={102} s={28} c={WRONG_LIT} o={v('shout')}>
            {`this tree: wrong ${SCORES[1].toFixed(2)} beats right ${SCORES[0].toFixed(2)}`}
          </T>
        </g>
      )}
      <T x={640} y={64} s={30} c={WRONG_LIT} o={v('lost') * (1 - smooth(clamp01(v('field') * 4)))} w={700}>
        right path lost
      </T>
      {greedyO > 0.01 && gWalk > 0.5 && (
        <T x={toStage(gPos.x, gPos.y).x + 22} y={toStage(gPos.x, gPos.y).y - 16} s={28} a="start" c={INK} o={greedyO * (1 - v('lost'))}>
          greedy
        </T>
      )}

      {/* ── line 3: four thousand trees ── */}
      {fieldO > 0.01 && (
        <g opacity={fieldO}>
          <CanvasLayer
            state={s}
            x={FIELD.x}
            y={FIELD.y}
            width={FIELD_COLS * FIELD.cell + 2}
            height={FIELD_ROWS * FIELD.cell + 2}
            draw={(ctx, st) => {
              const f = st.get(scene.field);
              const e = st.get(scene.eleven);
              for (let i = 0; i < 4000; i++) {
                if (FIELD_ORDER[i] > f) continue;
                const cx = (i % FIELD_COLS) * FIELD.cell + 2;
                const cy = Math.floor(i / FIELD_COLS) * FIELD.cell + 2;
                const g = FIELD_GREEN[i] === 1;
                ctx.fillStyle = g ? (e > 0 ? RIGHT_LIT : '#7d8aa6') : e > 0 ? '#3a4152' : '#7d8aa6';
                ctx.globalAlpha = g && e > 0 ? 1 : 0.85;
                ctx.fillRect(cx, cy, FIELD.cell - 1.2, FIELD.cell - 1.2);
              }
            }}
          />
          <T x={FIELD.x} y={FIELD.y - 20} s={28} c={SOFT} a="start">
            4,000 trees tried
          </T>
          <g opacity={v('eleven')}>
            <T x={FIELD.x} y={FIELD.y + FIELD_ROWS * FIELD.cell + 72} s={64} c={RIGHT_LIT} a="start" w={800}>
              11.4%
            </T>
            <T x={FIELD.x} y={FIELD.y + FIELD_ROWS * FIELD.cell + 108} s={26} c={SOFT} a="start">
              greedy finds the right end
            </T>
          </g>
        </g>
      )}
      {v('fatal') > 0.01 && beamOn < 1 && (
        <T x={toStage(kid[1].x, kid[1].y).x + 28} y={toStage(kid[1].x, kid[1].y).y + 8} s={28} a="start" c={WRONG_LIT} o={bump(v('fatal')) * 0.6 + 0.4 * clamp01(v('fatal') * 3) * (1 - beamOn)}>
          one wrong turn
        </T>
      )}
      {v('sixF') > 0.01 && beamOn < 1 && (
        <T x={TC0.x} y={64} s={30} c={GOLD} o={clamp01(v('sixF') * 2) * (1 - beamOn)}>
          6 forks, 6 chances to slip
        </T>
      )}

      {/* ── line 4: beam labels ── */}
      {beamOn > 0.01 && slide < 1 && (
        <g opacity={beamOn * (1 - slide)}>
          <T x={1010} y={150} s={30} a="middle" w={700}>
            beam width 4
          </T>
          <T x={1010} y={186} s={26} c={SOFT}>
            keep the 4 best paths
          </T>
          <T x={1010} y={240} s={26} c={DIM} o={v('sumLbl')}>
            path score = sum of
          </T>
          <T x={1010} y={270} s={26} c={DIM} o={v('sumLbl')}>
            its step scores
          </T>
          {beamL > 0.5 && (
            <g>
              <T x={1010} y={380} s={30} c={RIGHT_LIT} w={700}>
                {`right path: #${greenRank} of 4`}
              </T>
              <line x1={gStage.x} y1={gStage.y} x2={900} y2={372} stroke={RIGHT_LIT} strokeWidth={1.5} opacity={0.5} />
            </g>
          )}
          <T x={1010} y={430} s={40} c={RIGHT_LIT} o={v('wins')} w={800}>
            it wins
          </T>
        </g>
      )}

      {/* ── line 5: the sweep ── */}
      {colsO > 0.01 && (
        <g opacity={colsO}>
          <g opacity={v('names')}>
            <T x={600} y={202} s={26} c={RIGHT_LIT} a="end">
              right end
            </T>
            <T x={600} y={232} s={26} c={RIGHT_LIT} a="end">
              found
            </T>
            <T x={600} y={420} s={26} c="#e0a070" a="end">
              nodes
            </T>
            <T x={600} y={450} s={26} c="#e0a070" a="end">
              expanded
            </T>
          </g>
          {COLS.map((c) => {
            const u = smooth(v(c.key));
            if (u <= 0.01) return null;
            const rr = 48;
            const circ = 2 * Math.PI * rr;
            const h = c.nodes * COIN_T * u;
            return (
              <g key={c.key} opacity={clamp01(u * 3)}>
                <T x={c.x} y={104} s={28} c={SOFT}>
                  {`width ${c.w}`}
                </T>
                <circle cx={c.x} cy={180} r={rr} fill="none" stroke="#262b38" strokeWidth={14} />
                <circle cx={c.x} cy={180} r={rr} fill="none" stroke={RIGHT_LIT} strokeWidth={14} strokeDasharray={`${circ * c.success * u} ${circ}`} transform={`rotate(-90 ${c.x} 180)`} strokeLinecap="butt" />
                <T x={c.x} y={192} s={34} w={800}>
                  {c.pct}
                </T>
                <Coins uid={UID} x={c.x} base={480} n={c.nodes * u} t={COIN_T} rx={30} />
                <T x={c.x} y={480 - h - 22} s={28} c="#e0a070" w={700}>
                  {String(c.nodes)}
                </T>
              </g>
            );
          })}
          <T x={900} y={80} s={26} c={DIM} o={v('thisEx')}>
            this example
          </T>
        </g>
      )}

      {/* ── line 6: the published shape ── */}
      {sketchO > 0.01 && (
        <g opacity={sketchO}>
          <line x1={SK.x0} y1={SK.y0 + 20} x2={SK.x1} y2={SK.y0 + 20} stroke={SOFT} strokeWidth={2} opacity={0.6} />
          <T x={(SK.x0 + SK.x1) / 2} y={SK.y0 + 54} s={26} c={DIM}>
            compute budget →
          </T>
          <T x={(SK.x0 + SK.x1) / 2} y={96} s={28} c={SOFT}>
            sketch of the shape, not data
          </T>
          <path d={skPath(beamF, v('beamLine'))} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <path d={skPath(bonF, v('bonLine'))} fill="none" stroke={VOTE} strokeWidth={5} strokeLinecap="round" strokeDasharray="1 0" />
          <T x={SK.x0 + 40} y={316} s={28} a="start" o={v('beamLine')} w={700}>
            beam search wins
          </T>
          <T x={SK.x1} y={lerp(SK.y0, SK.y1, bonF(1)) - 26} s={28} a="end" c={VOTE} o={smooth((v('bonLine') - 0.6) / 0.4)} w={700}>
            best-of-N catches up
          </T>
        </g>
      )}

      {/* ── line 7: four ways to spend, then the question ── */}
      {iconsN > 0.01 && (
        <g>
          {[0, 1, 2, 3].map((i) => {
            const u = clamp01(iconsN - i);
            if (u <= 0) return null;
            const x0 = 700 + i * 150;
            const y0 = lerp(200, 112, q);
            const k = lerp(1, 0.72, q);
            return (
              <g key={i} transform={`translate(${x0},${y0}) scale(${k * lerp(1.5, 1, u)})`} opacity={clamp01(u * 2)}>
                {i === 0 && <Ticket uid={UID} x={0} y={0} w={78} h={46} face="right" />}
                {i === 1 && (
                  <g>
                    <rect x={-34} y={-14} width={68} height={44} rx={6} fill="#3a4152" stroke={SOFT} strokeWidth={2} />
                    <rect x={-20} y={-20} width={40} height={8} rx={3} fill={SOFT} />
                    <Ticket uid={UID} x={0} y={-28} w={40} h={26} rot={-8} face="blank" />
                  </g>
                )}
                {i === 2 && <Lens uid={UID} x={-6} y={-6} r={26} />}
                {i === 3 && (
                  <g>
                    {[-1, 0, 1].map((kk) => (
                      <line key={kk} x1={-28} y1={0} x2={22} y2={kk * 22} stroke={kk === 0 ? RIGHT_LIT : GREYB} strokeWidth={3} />
                    ))}
                    <Bead uid={UID} x={-28} y={0} r={11} state="ok" />
                    {[-1, 0, 1].map((kk) => (
                      <Bead key={kk} uid={UID} x={26} y={kk * 22} r={7} state={kk === 0 ? 'ok' : 'grey'} />
                    ))}
                  </g>
                )}
                <T x={0} y={62} s={28} c={SOFT}>
                  {['sampling', 'voting', 'grading', 'searching'][i]}
                </T>
              </g>
            );
          })}
          {/* the bill grows with each */}
          <Coins uid={UID} x={1196} base={470} n={Math.min(4, iconsN) * 14 + v('moreInf') * 22} t={2} rx={26} o={clamp01(iconsN)} />
          <T x={1228} y={470 - (Math.min(4, iconsN) * 14 + v('moreInf') * 22) * 2 - 22} s={24} c="#e0a070" a="end" o={v('moreInf')}>
            inference
          </T>
          {q > 0.01 && (
            <g opacity={q}>
              <g transform={`translate(800,${300})`}>
                <path d="M-46,-20L0,-44L46,-20L46,34L0,58L-46,34Z" fill="#4a3a7a" stroke={BIG} strokeWidth={2.5} />
                <path d="M-46,-20L0,4L46,-20M0,4V58" fill="none" stroke={BIG} strokeWidth={2} opacity={0.7} />
                <path d="M-46,-20L0,-44L46,-20L0,4Z" fill={BIG} opacity={0.45} />
              </g>
              <g transform="translate(1010,306)">
                {[-2, -1, 0, 1, 2].map((kk) => (
                  <Ticket key={kk} uid={UID} x={kk * 12} y={Math.abs(kk) * 4} w={64} h={38} rot={kk * 12} face="back" />
                ))}
              </g>
              <T x={800} y={396} s={28} c={BIG} o={v('bigM')} w={700}>
                bigger model
              </T>
              <T x={1010} y={396} s={28} c={SOFT} w={700}>
                more tries
              </T>
              <T x={880} y={462} s={36} w={800}>
                bigger model, or more tries?
              </T>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
