// The Missing Layer, chapter 2: one example repository tree is scoped, framed, folded into a skill, split into a
// small graph, attacked by checks, repaired in one place, and shelved.
import { line as d3line, curveCatmullRomClosed, polygonHull } from 'd3';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import type { ReactNode } from 'react';
import { C, Check, FONT, Glow, Label, Pin, SkillCard, clamp, lerp, mix, skillLayers, smooth, stag } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'repo-to-skill-2';

// ── the example repository ──
const ROW_H = 40;
const ROW0 = 92;
const rowY = (i: number) => ROW0 + i * ROW_H;
const ROOT_X = 372;
const TRUNK_X = 384;
const GLYPH_X = 412;
const NAME_X = 438;
const TILE_X = 626;
const TILE_P = 27;
const TILE_W = 19;
const TILE_H = 26;
const ROWS = [
  { name: 'repo', n: 0 },
  { name: 'source', n: 14 },
  { name: 'docs', n: 8 },
  { name: 'examples', n: 7 },
  { name: 'tests', n: 10 },
  { name: 'config', n: 5 },
  { name: 'scripts', n: 6 },
  { name: 'build output', n: 11 },
  { name: 'vendor', n: 13 },
  { name: 'cache', n: 9 },
  { name: 'internals', n: 7 },
];
const TREE_C = { x: 690, y: 292 };
const MINI = { x: 520, y: 210, k: 0.36 };
const FRAME = { x: 352, x1: 1034, y0: rowY(1) - 22, y1: rowY(6) + 22 };
/** which layer of the skill each retained folder's files fold into: 0 entry, 1 references, 2 helpers */
const LAYER_OF = [0, 1, 0, 1, 2, 1, 2, 2];

type Tile = { row: number; k: number; x: number; y: number; layer: number; sx: number; sy: number; order: number };
const CARD = { cx: 600, cy: 300, w: 480, h: 360 };
const LAYERS = skillLayers(CARD.cy, CARD.w, CARD.h);
const TILES: Tile[] = [];
{
  const fill = [0, 0, 0];
  ROWS.forEach((r, row) =>
    Array.from({ length: r.n }, (_, k) => {
      const layer = row <= 7 ? LAYER_OF[row] : -1;
      let sx = 0;
      let sy = 0;
      if (layer >= 0) {
        const L = LAYERS[layer];
        const slot = fill[layer]++;
        const cols = 12;
        sx = CARD.cx - L.w / 2 + 40 + (slot % cols) * ((L.w - 80) / (cols - 1));
        sy = L.cy + (Math.floor(slot / cols) % 2 === 0 ? -6 : 8);
      }
      TILES.push({ row, k, x: TILE_X + k * TILE_P + TILE_W / 2, y: rowY(row), layer, sx, sy, order: TILES.length });
    }),
  );
}
// three capabilities worth exposing, each cutting across several folders (an example)
const pick = (row: number, ks: number[]) => ks.map((k) => [TILE_X + k * TILE_P + TILE_W / 2, rowY(row)] as [number, number]);
const BUBBLE_PTS: [number, number][][] = [
  [...pick(1, [0, 1, 2, 3]), ...pick(3, [0, 1]), ...pick(5, [0, 1, 2]), ...pick(6, [0, 1])],
  [...pick(1, [6, 7, 8, 9]), ...pick(2, [5, 6]), ...pick(4, [5, 6, 7, 8])],
  [...pick(2, [1, 2]), ...pick(3, [4, 5, 6]), ...pick(4, [2, 3]), ...pick(6, [4, 5])],
];
const BUBBLES = BUBBLE_PTS.map((pts) => {
  const hull = polygonHull(pts) ?? pts;
  const cx = hull.reduce((a, p) => a + p[0], 0) / hull.length;
  const cy = hull.reduce((a, p) => a + p[1], 0) / hull.length;
  const padded = hull.map(([x, y]) => {
    const d = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / d) * 30, y + ((y - cy) / d) * 30] as [number, number];
  });
  return { d: d3line().curve(curveCatmullRomClosed.alpha(0.5))(padded) ?? '', cx, cy };
});

// ── the skill graph ──
type Node = { cx: number; cy: number; w: number; h: number };
const ROUTER_WIDE: Node = { cx: 640, cy: 150, w: 400, h: 180 };
const ROUTER_TIGHT: Node = { cx: 450, cy: 140, w: 290, h: 140 };
const COMP_NAMES = ['setup', 'evaluation', 'diagnosis', 'repair'];
const compWide = (i: number): Node => ({ cx: 220 + i * 280, cy: 400, w: 210, h: 150 });
const compTight = (i: number): Node => ({ cx: 150 + i * 193, cy: 390, w: 168, h: 130 });
const OWNER = 2;
const lerpNode = (a: Node, b: Node, u: number): Node => ({ cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
const PROBE_X = 1050;
const PROBES = [
  { y: 170, name: 'usability cases' },
  { y: 300, name: 'safe native checks' },
  { y: 420, name: 'static gates' },
];
// ── the shelf ──
const SHELF_Y = 430;
const SPINES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => ({ x: 560 + i * 58 + (i >= 5 ? 66 : 0), h: 150 + ((i * 37) % 60), w: 46 }));
const SLOT = { x: 560 + 5 * 58, w: 52, h: 205 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // L0: the anchor, and what can sit under it
  const pin = tl.channel('pin', 0);
  tl.tween(pin, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const pinDrop = tl.channel('pinDrop', 0);
  tl.tween(pinDrop, 1, { at: voice.on(0, 'anchor') - 0.1, dur: 0.6, ease: ease.pop });
  const src = tl.channel('src', 0);
  tl.tween(src, 1, { at: voice.on(0, 'source'), dur: 0.6, ease: ease.enter });
  const task = tl.channel('task', 0);
  tl.tween(task, 1, { at: voice.on(0, 'task'), dur: 0.6, ease: ease.enter });
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.end(0) + 0.05, dur: 1.3, ease: ease.move });
  tl.tween(task, 0, { at: voice.end(0) + 0.05, dur: 0.5, ease: ease.move });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: voice.end(0) + 0.9, dur: 0.5, ease: ease.enter });

  // L1: scope
  const bub = tl.channel('bub', 0);
  tl.tween(bub, 1, { at: voice.on(1, 'scope'), dur: 0.9, ease: ease.enter });
  const worth = tl.channel('worth', 0);
  tl.tween(worth, 1, { at: voice.on(1, 'worth'), dur: 0.5, ease: ease.enter });
  const fade = tl.channel('fade', 0); // folders fade back
  tl.tween(fade, 1, { at: voice.on(1, 'is not'), dur: 0.8, ease: ease.move });
  const notB = tl.channel('notB', 0);
  tl.tween(notB, 1, { at: voice.on(1, 'is not'), dur: 0.5, ease: ease.enter });
  tl.tween(bub, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(worth, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(notB, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(fade, 0, { at: voice.at(2), dur: 0.7, ease: ease.move });

  // L2: the evidence boundary closes, folder by folder
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: voice.on(2, 'admissible'), dur: 1.0, ease: ease.draw });
  const lit = tl.channel('lit', 0); // folders lit, 0..6
  ['source', 'documentation', 'examples', 'tests', 'configuration', 'repository-owned'].forEach((w, i) =>
    tl.tween(lit, i + 1, { at: voice.on(2, w), dur: 0.45, ease: ease.enter }),
  );
  // L3: what stays out, and the gate
  const out = tl.channel('out', 0); // struck, 0..4
  ['Generated', 'vendored', 'caches', 'unrelated'].forEach((w, i) => tl.tween(out, i + 1, { at: voice.on(3, w), dur: 0.5, ease: ease.enter }));
  const outside = tl.channel('outside', 0);
  tl.tween(outside, 1, { at: voice.on(3, 'stay outside'), dur: 0.5, ease: ease.enter });
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: voice.on(3, 'unless'), dur: 1.0, ease: ease.move });
  const wf = tl.channel('wf', 0);
  tl.tween(wf, 1, { at: voice.on(3, 'workflow'), dur: 0.5, ease: ease.enter });

  // L4: fold into three layers
  const c0 = voice.at(4);
  tl.tween(outside, 0, { at: c0, dur: 0.5, ease: ease.move });
  tl.tween(wf, 0, { at: c0, dur: 0.5, ease: ease.move });
  const treeOut = tl.channel('treeOut', 0);
  tl.tween(treeOut, 1, { at: c0, dur: 0.8, ease: ease.move });
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.on(4, 'folds'), dur: 1.8, ease: ease.move });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(4, 'folds') + 1.0, dur: 0.8, ease: ease.enter });
  const l0 = tl.channel('l0', 0);
  const l1 = tl.channel('l1', 0);
  const l2 = tl.channel('l2', 0);
  tl.tween(l0, 1, { at: voice.on(4, 'entry'), dur: 0.5, ease: ease.enter });
  tl.tween(l1, 1, { at: voice.on(4, 'deeper'), dur: 0.5, ease: ease.enter });
  tl.tween(l2, 1, { at: voice.on(4, 'executable'), dur: 0.5, ease: ease.enter });
  const layerNames = tl.channel('layerNames', 0);
  tl.tween(layerNames, 1, { at: voice.on(4, 'entry'), dur: 0.5, ease: ease.enter });

  // L5: the entry shrinks to a router; components drop below it
  const router = tl.channel('router', 0);
  tl.tween(router, 1, { at: voice.on(5, 'concise') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(layerNames, 0, { at: voice.on(5, 'concise') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(l1, 0, { at: voice.on(5, 'concise') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(l2, 0, { at: voice.on(5, 'concise') - 0.1, dur: 0.6, ease: ease.move });
  const routes = tl.channel('routes', 0);
  tl.tween(routes, 1, { at: voice.on(5, 'entry'), dur: 0.5, ease: ease.enter });
  const reach = tl.channel('reach', 0);
  tl.tween(reach, 1, { at: voice.on(5, 'routes'), dur: 1.8, ease: ease.draw });
  const comps = tl.channel('comps', 0);
  ['setup', 'evaluation', 'diagnosis', 'repair'].forEach((w, i) => tl.tween(comps, i + 1, { at: voice.on(5, w) - 0.1, dur: 0.6, ease: ease.enter }));

  // L6: checks attack it
  const compact = tl.channel('compact', 0);
  tl.tween(compact, 1, { at: voice.at(6), dur: 1.0, ease: ease.move });
  tl.tween(routes, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const probes = tl.channel('probes', 0);
  ['usability', 'safe', 'static'].forEach((w, i) => tl.tween(probes, i + 1, { at: voice.on(6, w) - 0.1, dur: 0.6, ease: ease.enter }));
  const assertion = tl.channel('assertion', 0);
  tl.tween(assertion, 1, { at: voice.on(6, 'usability'), dur: 0.5, ease: ease.enter });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(6, 'static'), dur: 1.3, ease: ease.move });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(6, 'gates') - 0.2, dur: 0.9, ease: ease.linear });

  // L7: one gap, traced back, one repair
  const gap = tl.channel('gap', 0);
  tl.tween(gap, 1, { at: voice.on(7, 'gap') - 0.1, dur: 0.4, ease: ease.enter });
  const quiet = tl.channel('quiet', 0); // the two passing probes leave
  tl.tween(quiet, 1, { at: voice.at(7), dur: 0.6, ease: ease.move });
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: voice.on(7, 'travels'), dur: 1.6, ease: ease.move });
  const trace = tl.channel('trace', 0);
  tl.tween(trace, 1, { at: voice.on(7, 'travels'), dur: 0.5, ease: ease.enter });
  const owner = tl.channel('owner', 0);
  tl.tween(owner, 1, { at: voice.on(7, 'owning'), dur: 0.4, ease: ease.enter });
  const part = tl.channel('part', 0); // which part of the owner is being named: 1 skill, 2 reference, 3 script, 4 route
  ['skill', 'reference', 'script', 'route'].forEach((w, i) => tl.set(part, i + 1, voice.on(7, w)));
  tl.set(part, 0, voice.on(7, 'repaired'));
  const fixed = tl.channel('fixed', 0);
  tl.tween(fixed, 1, { at: voice.on(7, 'repaired'), dur: 0.7, ease: ease.enter });
  const repairOut = tl.channel('repairOut', 0);
  tl.tween(repairOut, 1, { at: voice.on(8, 'construction') - 0.3, dur: 0.5, ease: ease.move });

  // L8: record R
  const r0 = voice.at(8);
  tl.tween(probes, 0, { at: r0, dur: 0.5, ease: ease.move });
  tl.tween(gap, 0, { at: r0, dur: 0.5, ease: ease.move });
  tl.tween(trace, 0, { at: r0, dur: 0.5, ease: ease.move });
  const ledger = tl.channel('ledger', 0);
  tl.tween(ledger, 1, { at: voice.on(8, 'construction'), dur: 0.8, ease: ease.move });
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: voice.on(8, 'construction') + 0.4, dur: 1.2, ease: ease.linear });
  const ink = tl.channel('ink', 0);
  tl.tween(ink, 1, { at: voice.on(8, 'instead'), dur: 1.2, ease: ease.draw });

  // L9: accepted, shelved
  const accepted = tl.channel('accepted', 0);
  tl.tween(accepted, 1, { at: voice.on(9, 'accepted'), dur: 0.7, ease: ease.enter });
  tl.tween(ledger, 0, { at: voice.at(9), dur: 0.6, ease: ease.move });
  const shelf = tl.channel('shelf', 0);
  tl.tween(shelf, 1, { at: voice.on(9, 'enters') - 0.4, dur: 0.7, ease: ease.enter });
  const toShelf = tl.channel('toShelf', 0);
  tl.tween(toShelf, 1, { at: voice.on(9, 'enters'), dur: 1.3, ease: ease.move });
  const summary = tl.channel('summary', 0);
  tl.tween(summary, 1, { at: voice.on(9, 'Verification'), dur: 0.7, ease: ease.enter });
  const verdict = tl.channel('verdict', 0);
  tl.tween(verdict, 1, { at: voice.on(9, 'separates'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, pin, pinDrop, src, task, grow, example, bub, worth, fade, notB, frame, lit, out, outside, gate, wf, treeOut,
    fold, card, l0, l1, l2, layerNames, router, routes, comps, compact, probes, assertion, scan, ticks, gap, quiet, back,
    trace, owner, part, fixed, reach, repairOut, ledger, rows, ink, accepted, shelf, toShelf, summary, verdict,
  };
}
const scene = buildScene();

function Folder({ x, y, c, o = 1 }: { x: number; y: number; c: string; o?: number }) {
  return (
    <path d={`M ${x - 13} ${y - 8} h 9 l 3 3 h 14 v 14 h -26 z`} fill={c} opacity={o} />
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const grow = smooth(s.get(scene.grow));
  const src = s.get(scene.src);
  const k = lerp(MINI.k, 1, grow);
  const tx = lerp(MINI.x, TREE_C.x, grow);
  const ty = lerp(MINI.y, TREE_C.y, grow);
  const fade = s.get(scene.fade);
  const lit = s.get(scene.lit);
  const out = s.get(scene.out);
  const gate = smooth(s.get(scene.gate));
  const frame = s.get(scene.frame);
  const treeOut = s.get(scene.treeOut);
  const fold = s.get(scene.fold);
  const cardO = s.get(scene.card);
  const router = smooth(s.get(scene.router));
  const compact = smooth(s.get(scene.compact));
  const comps = s.get(scene.comps);
  const toShelf = smooth(s.get(scene.toShelf));
  const treeO = src * (1 - treeOut);

  // ── the tree ──
  const rowState = (row: number) => {
    // lit: 0..1, struck: 0..1, inside after the gate
    const litU = row >= 1 && row <= 6 ? clamp(lit - (row - 1)) : row === 7 ? gate : 0;
    const struck = row >= 7 ? clamp(out - (row - 7)) * (row === 7 ? 1 - gate : 1) : 0;
    return { litU, struck };
  };
  const tree =
    treeO > 0.001 ? (
      <g opacity={treeO} transform={`translate(${tx},${ty}) scale(${k}) translate(${-TREE_C.x},${-TREE_C.y})`}>
        <line x1={TRUNK_X} y1={rowY(0) + 16} x2={TRUNK_X} y2={rowY(10)} stroke="#55657a" strokeWidth={2.5} opacity={1 - fade} />
        {ROWS.map((r, row) => {
          const { litU, struck } = rowState(row);
          const y = rowY(row);
          const nameC = row === 0 ? C.text : struck > 0 ? mix(C.muted, '#5d6b7d', struck) : mix(C.muted, C.text, litU);
          const glyphC = mix('#6f7f93', C.tealHi, litU);
          const dim = 1 - fade;
          const nameO = dim * clamp((k - 0.7) / 0.25);
          return (
            <g key={row}>
              {row > 0 && <line x1={TRUNK_X} y1={y} x2={GLYPH_X - 16} y2={y} stroke="#55657a" strokeWidth={2.5} opacity={dim} />}
              {row > 0 ? <Folder x={GLYPH_X} y={y} c={glyphC} o={dim} /> : <Folder x={ROOT_X - 2} y={y} c="#9fb0c4" o={0} />}
              <text
                x={row === 0 ? ROOT_X - 10 : NAME_X}
                y={y}
                fontSize={row === 0 ? 30 : 26}
                fontWeight={row === 0 ? 700 : 600}
                fill={nameC}
                fontFamily={FONT}
                dominantBaseline="middle"
                opacity={nameO}
              >
                {r.name}
              </text>
              {struck > 0 && (
                <line x1={NAME_X - 4} y1={y} x2={lerp(NAME_X - 4, TILE_X + r.n * TILE_P, struck)} y2={y} stroke={C.red} strokeWidth={3.5} strokeLinecap="round" opacity={0.9} />
              )}
            </g>
          );
        })}
      </g>
    ) : null;

  // the files: in the tree, then flying into the skill's layers
  const tiles: ReactNode[] = [];
  if (src > 0.001 && cardO < 0.999) {
    for (const t of TILES) {
      const { litU, struck } = rowState(t.row);
      const retained = t.row <= 7 && (t.row <= 6 || gate > 0.5);
      const f = retained ? smooth(stag(fold, t.row - 1, 7, 2)) : 0;
      // in tree coordinates, then to stage
      const px = lerp(t.x, t.sx, f);
      const py = lerp(t.y, t.sy, f);
      const sx = f > 0 ? px : tx + (t.x - TREE_C.x) * k;
      const sy = f > 0 ? py : ty + (t.y - TREE_C.y) * k;
      const scale = f > 0 ? lerp(1, 0.7, f) : k;
      let o = src * (retained ? 1 - cardO : 1 - treeOut);
      const inBubble = 0;
      o *= 1 - fade * 0.35 + inBubble;
      if (o <= 0.01) continue;
      const fillC = struck > 0 ? mix('#2b3542', '#1d232b', struck) : mix('#2b3542', C.teal, litU);
      const w = TILE_W * scale;
      const h = TILE_H * scale;
      tiles.push(
        <g key={t.order} opacity={o}>
          <rect x={sx - w / 2} y={sy - h / 2} width={w} height={h} rx={3 * scale} fill={fillC} stroke={mix('#4d5d70', C.tealHi, litU)} strokeWidth={1.2} />
          <line x1={sx - w * 0.28} y1={sy - h * 0.12} x2={sx + w * 0.28} y2={sy - h * 0.12} stroke={mix('#5d6d80', '#0a2a28', litU)} strokeWidth={1.6 * scale} />
          <line x1={sx - w * 0.28} y1={sy + h * 0.12} x2={sx + w * 0.12} y2={sy + h * 0.12} stroke={mix('#5d6d80', '#0a2a28', litU)} strokeWidth={1.6 * scale} />
        </g>,
      );
    }
  }

  // ── the graph ──
  const card = lerpNode({ ...CARD }, lerpNode(ROUTER_WIDE, ROUTER_TIGHT, compact), router);
  const graphScale = 1 - toShelf;
  const fixed = s.get(scene.fixed);
  const owner = s.get(scene.owner);
  const part = s.get(scene.part);
  const back = s.get(scene.back);
  const compNodes = COMP_NAMES.map((_, i) => lerpNode(compWide(i), compTight(i), compact));
  const ownerC = (i: number) => (i === OWNER ? mix(mix(C.teal, C.red, owner * (1 - fixed)), C.green, fixed) : C.teal);
  const accepted = s.get(scene.accepted);

  // the shelf spot the graph shrinks into
  const spineX = SLOT.x + SLOT.w / 2;
  const spineY = SHELF_Y - SLOT.h / 2;
  const gcx = 450;
  const gcy = 260;
  const gk = lerp(1, 0.22, toShelf);
  const gx = lerp(0, spineX - gcx * gk, toShelf);
  const gy = lerp(0, spineY - gcy * gk, toShelf);
  const graphO = clamp(1 - toShelf * 1.4);

  const usab = PROBES[0];
  const ownerNode = compNodes[OWNER];
  const beamStart: [number, number] = [PROBE_X - 140, usab.y];
  const beamEnd: [number, number] = [ownerNode.cx + ownerNode.w * 0.3, ownerNode.cy - ownerNode.h / 2 + 8];
  const beamCtl: [number, number] = [ownerNode.cx + 150, usab.y - 10];
  const beamAt = (u: number): [number, number] => [
    (1 - u) * (1 - u) * beamStart[0] + 2 * u * (1 - u) * beamCtl[0] + u * u * beamEnd[0],
    (1 - u) * (1 - u) * beamStart[1] + 2 * u * (1 - u) * beamCtl[1] + u * u * beamEnd[1],
  ];
  const beamD = (u: number) => {
    let d = `M ${beamStart[0]} ${beamStart[1]}`;
    for (let j = 1; j <= 24; j++) {
      const [x, y] = beamAt((u * j) / 24);
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };

  return (
    <g fontFamily={FONT}>
      {/* L0: the anchor and its two kinds */}
      {(() => {
        const p = s.get(scene.pin);
        const drop = s.get(scene.pinDrop);
        const g = grow;
        if (p <= 0.001) return null;
        const px = lerp(190, ROOT_X - 50 + (TREE_C.x - TREE_C.x), g);
        const py = lerp(lerp(200, 330, drop), rowY(0) + 14, g);
        const task = s.get(scene.task);
        return (
          <g>
            <g opacity={1 - g}>
              <path d={`M 210 318 C 290 300 300 ${MINI.y} 380 ${MINI.y}`} fill="none" stroke="#5d6b7d" strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" opacity={src} />
              <path d={`M 210 318 C 290 340 300 430 380 430`} fill="none" stroke="#5d6b7d" strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" opacity={task} />
              <Label x={190} y={378} size={34} weight={700} opacity={drop}>
                Anchor
              </Label>
              <Label x={700} y={MINI.y - 18} size={28} anchor="start" weight={600} opacity={src}>
                a source,
              </Label>
              <Label x={700} y={MINI.y + 18} size={26} anchor="start" weight={500} color={C.muted} opacity={src}>
                distilled ahead of time
              </Label>
            </g>
            {task > 0.001 && (
              <g opacity={task}>
                <rect x={410} y={372} width={220} height={120} rx={16} fill="#1a2430" stroke="#5f6f84" strokeWidth={2} />
                {[0, 1, 2].map((i) => (
                  <rect key={i} x={432} y={396 + i * 26} width={i === 1 ? 70 : 140} height={8} rx={4} fill="#4b5b6e" />
                ))}
                <rect x={512} y={418} width={76} height={18} rx={4} fill="none" stroke={C.redHi} strokeWidth={2} strokeDasharray="4 4" />
                {(() => {
                  const mx = 560 + Math.sin(life * 1.4) * 22;
                  const my = 432 + Math.cos(life * 1.1) * 10;
                  return (
                    <g>
                      <circle cx={mx} cy={my} r={20} fill="#ffffff10" stroke={C.text} strokeWidth={4} />
                      <line x1={mx + 14} y1={my + 14} x2={mx + 30} y2={my + 30} stroke={C.text} strokeWidth={6} strokeLinecap="round" />
                    </g>
                  );
                })()}
                <Label x={700} y={414} size={28} anchor="start" weight={600}>
                  a task,
                </Label>
                <Label x={700} y={450} size={26} anchor="start" weight={500} color={C.muted}>
                  gaps found on demand
                </Label>
              </g>
            )}
            {treeO > 0.001 && <Pin x={px} y={py} s={lerp(1.3, 0.75, g)} color={C.run} opacity={p * (1 - treeOut)} />}
          </g>
        );
      })()}

      {tree}
      {tiles}
      <Label x={1230} y={82} size={22} anchor="end" weight={500} color={C.muted} opacity={s.get(scene.example) * (1 - treeOut)}>
        an example
      </Label>
      <Label x={1230} y={110} size={22} anchor="end" weight={500} color={C.muted} opacity={s.get(scene.example) * (1 - treeOut)}>
        repository
      </Label>

      {/* L1: three capabilities worth exposing, across the folders */}
      {s.get(scene.bub) > 0.001 &&
        BUBBLES.map((b, i) => {
          const u = clamp(s.get(scene.bub) * 1.4 - i * 0.2);
          const breathe = 1 + 0.015 * Math.sin(life * 1.3 + i * 2);
          return (
            <g key={i} transform={`translate(${b.cx},${b.cy}) scale(${(0.6 + 0.4 * smooth(u)) * breathe}) translate(${-b.cx},${-b.cy})`} opacity={u}>
              <path d={b.d} fill={C.teal} fillOpacity={0.2} stroke={C.tealHi} strokeWidth={3} />
            </g>
          );
        })}
      <Label x={810} y={50} size={30} weight={700} color={C.tealHi} opacity={s.get(scene.worth)}>
        scope: worth exposing
      </Label>
      <g opacity={s.get(scene.notB)}>
        <Label x={190} y={250} size={26} weight={600} color={C.muted}>
          folders are not
        </Label>
        <Label x={190} y={284} size={26} weight={600} color={C.muted}>
          skill boundaries
        </Label>
      </g>

      {/* L2-L3: the evidence boundary */}
      {frame > 0.001 && treeO > 0.001 && (
        <g opacity={1 - treeOut}>
          {(() => {
            const y1 = lerp(FRAME.y1, rowY(7) + 22, gate);
            const w = FRAME.x1 - FRAME.x;
            const h = y1 - FRAME.y0;
            const per = 2 * (w + h);
            return (
              <g>
                <rect x={FRAME.x} y={FRAME.y0} width={w} height={h} rx={18} fill={C.teal} fillOpacity={0.06 * frame} stroke={C.tealHi} strokeWidth={4} strokeDasharray={`${per * frame} ${per}`} />
                {gate > 0.001 && gate < 0.999 && (
                  <line x1={FRAME.x + 120} y1={y1} x2={FRAME.x1 - 120} y2={y1} stroke={C.tealHi} strokeWidth={4} strokeDasharray="10 10" opacity={1 - gate} />
                )}
              </g>
            );
          })()}
          <Label x={330} y={rowY(3) + 2} size={28} anchor="end" weight={700} color={C.tealHi} opacity={frame}>
            evidence
          </Label>
          <Label x={330} y={rowY(3) + 36} size={28} anchor="end" weight={700} color={C.tealHi} opacity={frame}>
            boundary
          </Label>
          <Label x={330} y={rowY(8.5)} size={28} anchor="end" weight={700} color={C.redHi} opacity={s.get(scene.outside)}>
            outside
          </Label>
          {s.get(scene.wf) > 0.001 && (
            <g opacity={s.get(scene.wf)}>
              <path d={`M 1060 ${rowY(7)} h -${36 + 8 * Math.sin(life * 3)}`} stroke={C.text} strokeWidth={4} strokeLinecap="round" />
              <path d={`M ${1024 - 8 * Math.sin(life * 3)} ${rowY(7) - 10} l -12 10 l 12 10`} fill="none" stroke={C.text} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              <Label x={1072} y={rowY(7) - 16} size={26} anchor="start" weight={600}>
                the requested
              </Label>
              <Label x={1072} y={rowY(7) + 16} size={26} anchor="start" weight={600}>
                workflow
              </Label>
            </g>
          )}
        </g>
      )}

      {/* L4-L9: the skill, then the graph */}
      {cardO > 0.001 && graphO > 0.001 && (
        <g opacity={graphO} transform={`translate(${gx},${gy + Math.sin(life * 0.9) * 4 * (1 - compact)}) scale(${gk})`}>
          {/* routes */}
          {compNodes.map((n, i) => {
            const a = Math.max(clamp(comps - i), s.get(scene.reach) > 0 ? 1 : 0);
            if (a <= 0.001) return null;
            const reach = clamp(s.get(scene.reach) * 1.3 - i * 0.1);
            const x0 = card.cx + (i - 1.5) * card.w * 0.18;
            const y0 = card.cy + card.h / 2 + 6;
            const y1 = n.cy - n.h / 2 - 34;
            const red = i === OWNER ? (s.get(scene.part) === 4 ? 1 : 0) : 0;
            return (
              <path
                key={i}
                d={`M ${x0} ${y0} C ${x0} ${(y0 + y1) / 2} ${n.cx} ${(y0 + y1) / 2} ${n.cx} ${y1}`}
                pathLength={100}
                strokeDasharray={`${100 * reach} 100`}
                fill="none"
                stroke={red ? C.redHi : i === OWNER && fixed > 0 ? mix(C.tealHi, C.greenHi, fixed) : '#6fa9a4'}
                strokeWidth={red ? 5 : 3}
                opacity={a * 0.9}
              />
            );
          })}
          <SkillCard
            id={`${ID}-entry`}
            cx={card.cx}
            cy={card.cy}
            w={card.w}
            h={card.h}
            lit={[s.get(scene.l0), s.get(scene.l1), s.get(scene.l2)]}
            opacity={cardO}
            names={1}
            nameSize={lerp(28, 20, router)}
          />
          {compNodes.map((n, i) => {
            const a = clamp(comps - i);
            if (a <= 0.001) return null;
            const isOwner = i === OWNER;
            const pulse = isOwner && part > 0 ? [1, 0, 0] : [0.55, 0.15, 0.15];
            const litArr = isOwner && part >= 1 && part <= 3 ? [part === 1 ? 1 : 0.3, part === 2 ? 1 : 0.15, part === 3 ? 1 : 0.15] : isOwner && fixed > 0 ? [lerp(0.55, 1, fixed), lerp(0.15, 1, fixed), lerp(0.15, 1, fixed)] : pulse;
            return (
              <g key={i} opacity={a} transform={`translate(0,${(1 - a) * -40})`}>
                {isOwner && owner > 0.001 && <Glow x={n.cx} y={n.cy} r={n.w * 1.1} color={fixed > 0.5 ? C.greenHi : C.red} opacity={owner} />}
                <SkillCard id={`${ID}-c${i}`} cx={n.cx} cy={n.cy} w={n.w} h={n.h} lit={litArr} names={0} tint={ownerC(i)} />
                <Label x={n.cx} y={n.cy - n.h / 2 - 22} size={26} weight={600} color={isOwner && owner > 0 ? mix(mix(C.text, C.redHi, owner), C.greenHi, fixed) : C.text}>
                  {COMP_NAMES[i]}
                </Label>
              </g>
            );
          })}
          {/* the router's own name */}
          <g opacity={s.get(scene.routes) * (1 - compact)}>
            <Label x={card.cx + card.w / 2 + 28} y={card.cy - 16} size={28} anchor="start" weight={700}>
              entry skill
            </Label>
            <Label x={card.cx + card.w / 2 + 28} y={card.cy + 20} size={26} anchor="start" weight={500} color={C.muted}>
              routes only
            </Label>
          </g>
          <Check x={card.cx + card.w / 2 + 6} y={card.cy - card.h / 2 + 4} r={30} p={accepted} />
        </g>
      )}
      {/* L4 layer names */}
      {s.get(scene.layerNames) > 0.001 && (
        <g opacity={s.get(scene.layerNames)}>
          <Label x={CARD.cx + CARD.w / 2 + 30} y={LAYERS[0].cy} size={28} anchor="start" weight={600} opacity={s.get(scene.l0)}>
            entry instructions
          </Label>
          <Label x={CARD.cx + CARD.w / 2 + 30} y={LAYERS[2].cy} size={28} anchor="start" weight={600} opacity={s.get(scene.l2)}>
            executable helpers
          </Label>
        </g>
      )}

      {/* L6-L7: the checks */}
      {s.get(scene.probes) > 0.001 &&
        PROBES.map((p, i) => {
          const a = clamp(s.get(scene.probes) - i);
          if (a <= 0.001) return null;
          const passing = i > 0;
          const o = a * (passing ? 1 - s.get(scene.quiet) : 1);
          if (o <= 0.001) return null;
          const gapU = i === 0 ? s.get(scene.gap) : 0;
          const col = i === 0 ? mix(mix(C.text, C.redHi, gapU), C.greenHi, fixed) : C.text;
          return (
            <g key={i} opacity={o}>
              {i === 0 && (
                <g>
                  <circle cx={beamStart[0]} cy={beamStart[1]} r={8} fill={col} />
                  <path d={beamD(a)} fill="none" stroke={col} strokeWidth={4} strokeDasharray="14 10" strokeDashoffset={-life * 60} opacity={0.85} />
                  <circle cx={beamEnd[0]} cy={beamEnd[1]} r={10 + 4 * Math.sin(life * 6)} fill={col} opacity={a * 0.8} />
                </g>
              )}
              {i === 1 &&
                (() => {
                  const n = compNodes[3];
                  const ex = n.cx + n.w / 2 + 6;
                  const ey = n.cy;
                  return (
                    <g>
                      <circle cx={PROBE_X - 160} cy={p.y} r={8} fill={C.text} />
                      <path d={`M ${PROBE_X - 160} ${p.y} C ${PROBE_X - 220} ${p.y} ${ex + 60} ${ey} ${ex} ${ey}`} fill="none" stroke={C.text} strokeWidth={4} strokeDasharray="14 10" strokeDashoffset={-life * 60} opacity={0.85} />
                      <circle cx={ex} cy={ey} r={9 + 3 * Math.sin(life * 6 + 1)} fill={C.text} opacity={0.8} />
                    </g>
                  );
                })()}
              {i === 2 &&
                (() => {
                  const sc = s.get(scene.scan);
                  const x = lerp(60, 830, sc);
                  return sc > 0 && sc < 1 ? <rect x={x - 3} y={60} width={6} height={420} fill={C.text} opacity={0.7 * Math.sin(sc * Math.PI)} /> : null;
                })()}
              <Label x={PROBE_X + 100} y={p.y} size={28} weight={700} color={col}>
                {p.name}
              </Label>
              {i === 0 && (
                <Label x={PROBE_X + 100} y={p.y + 36} size={22} weight={500} color={C.muted} opacity={s.get(scene.assertion)}>
                  with assertions
                </Label>
              )}
              {i === 2 &&
                ['metadata', 'links', 'self-contained'].map((t, j) => {
                  const u = clamp(s.get(scene.ticks) * 3 - j);
                  return (
                    <g key={j} opacity={u}>
                      <path d={`M ${PROBE_X - 30} ${p.y + 40 + j * 32} l 6 6 l 11 -12`} fill="none" stroke={C.greenHi} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                      <Label x={PROBE_X - 4} y={p.y + 42 + j * 32} size={22} anchor="start" weight={500} color={C.muted}>
                        {t}
                      </Label>
                    </g>
                  );
                })}
            </g>
          );
        })}
      {/* the red pulse going back to the owner */}
      {back > 0.001 && back < 0.999 && (
        (() => {
          const u = back;
          const [x, y] = beamAt(u);
          return (
            <g>
              <Glow x={x} y={y} r={46} color={C.red} />
              <circle cx={x} cy={y} r={11} fill={C.redHi} />
            </g>
          );
        })()
      )}
      <g opacity={s.get(scene.gap) * (1 - fixed)}>
        <Label x={PROBE_X + 100} y={PROBES[0].y + 80} size={28} weight={700} color={C.redHi}>
          gap found
        </Label>
      </g>
      <Label x={PROBE_X + 60} y={PROBES[0].y + 130} size={26} weight={600} color={C.muted} opacity={s.get(scene.trace)}>
        trace back to the owner
      </Label>
      <Label x={PROBE_X + 60} y={PROBES[0].y + 176} size={28} weight={700} color={C.greenHi} opacity={fixed * (1 - s.get(scene.repairOut))}>
        repair only that node
      </Label>

      {/* L8: the record */}
      {s.get(scene.ledger) > 0.001 && (
        (() => {
          const u = smooth(s.get(scene.ledger));
          const x0 = lerp(1300, 900, u);
          const rowsU = s.get(scene.rows);
          const items = ['evidence used', 'checks performed', 'unresolved gaps'];
          return (
            <g opacity={clamp(u * 2)}>
              <rect x={x0} y={110} width={330} height={360} rx={20} fill="#18202b" stroke="#6b7a8e" strokeWidth={2} />
              <rect x={x0} y={110} width={330} height={64} rx={20} fill="#222c39" />
              <Label x={x0 + 24} y={143} size={32} anchor="start" weight={800}>
                Record R
              </Label>
              {items.map((t, j) => {
                const a = clamp(rowsU * 3 - j);
                const y = 214 + j * 82;
                const open = j === 2;
                return (
                  <g key={j} opacity={a}>
                    <line x1={x0 + 20} y1={y + 38} x2={x0 + 310} y2={y + 38} stroke="#33404f" strokeWidth={1.5} />
                    {open ? (
                      <circle cx={x0 + 34} cy={y} r={11} fill="none" stroke={C.redHi} strokeWidth={3.5} />
                    ) : (
                      <path d={`M ${x0 + 24} ${y} l 7 7 l 13 -14`} fill="none" stroke={C.tealHi} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                    )}
                    <Label x={x0 + 60} y={y} size={26} anchor="start" weight={600} color={open ? C.redHi : C.text}>
                      {t}
                    </Label>
                  </g>
                );
              })}
              {/* the gap, written in */}
              {s.get(scene.ink) > 0 && (
                <path
                  d={`M ${x0 + 60} ${214 + 2 * 82 + 30} q 20 -10 40 0 t 40 0 t 40 0 t 40 0 t 40 0`}
                  fill="none"
                  stroke={C.redHi}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  strokeDasharray={`${220 * s.get(scene.ink)} 400`}
                />
              )}
            </g>
          );
        })()
      )}

      {/* L9: the library */}
      {s.get(scene.shelf) > 0.001 && (
        <g opacity={s.get(scene.shelf)}>
          <rect x={520} y={SHELF_Y} width={720 - 20} height={16} rx={4} fill="#4a3a2a" />
          <rect x={520} y={SHELF_Y + 16} width={700} height={8} fill="#2a2018" />
          {SPINES.map((sp, i) => (
            <g key={i}>
              <rect x={sp.x} y={SHELF_Y - sp.h} width={sp.w} height={sp.h} rx={5} fill={mix('#1e4a47', '#2a5d59', (i % 3) / 2)} stroke={C.teal} strokeOpacity={0.5} strokeWidth={1.5} />
              <rect x={sp.x + 8} y={SHELF_Y - sp.h + 18} width={sp.w - 16} height={5} rx={2} fill={C.tealHi} opacity={0.35} />
              <rect x={sp.x + 8} y={SHELF_Y - 30} width={sp.w - 16} height={5} rx={2} fill={C.tealHi} opacity={0.25} />
            </g>
          ))}
          <Label x={880} y={150} size={36} weight={700} color={C.text}>
            Library
          </Label>
        </g>
      )}
      {toShelf > 0.001 && (
        <g opacity={clamp((toShelf - 0.5) / 0.4)}>
          <rect x={SLOT.x} y={SHELF_Y - SLOT.h} width={SLOT.w} height={SLOT.h} rx={6} fill={C.teal} stroke={C.tealHi} strokeWidth={2.5} />
          <rect x={SLOT.x + 9} y={SHELF_Y - SLOT.h + 22} width={SLOT.w - 18} height={6} rx={3} fill="#0a2a28" opacity={0.6} />
          <Glow x={SLOT.x + SLOT.w / 2} y={SHELF_Y - SLOT.h / 2} r={150 + 12 * Math.sin(life * 1.5)} color={C.tealHi} opacity={0.7} />
          <Check x={SLOT.x + SLOT.w / 2} y={SHELF_Y - SLOT.h + 70} r={22} p={1} />
          <Label x={SLOT.x + SLOT.w / 2} y={SHELF_Y + 56} size={26} weight={700} color={C.greenHi} opacity={s.get(scene.verdict)}>
            Distillation: verified
          </Label>
        </g>
      )}
      <Label x={card.cx + card.w / 2 + 50} y={card.cy - card.h / 2 - 20} size={30} anchor="start" weight={700} color={C.greenHi} opacity={accepted * (1 - toShelf)}>
        accepted graph G
      </Label>
      {s.get(scene.summary) > 0.001 && (
        <g opacity={s.get(scene.summary)}>
          {[0, 1, 2, 3].map((j) => (
            <g key={j} transform={`translate(${190 + j * 6},${250 + j * 14}) rotate(${(j - 1.5) * 2.5})`}>
              <rect x={-90} y={-60} width={180} height={150} rx={8} fill={mix('#3a4350', '#56606d', j / 3)} stroke="#717b88" strokeWidth={1.5} />
              {j === 3 &&
                [0, 1, 2, 3, 4, 5].map((r) => <rect key={r} x={-70} y={-40 + r * 20} width={r % 2 ? 120 : 140} height={6} rx={3} fill="#8a939f" opacity={0.7} />)}
            </g>
          ))}
          <Label x={200} y={150} size={30} weight={700} color={C.muted}>
            Summary
          </Label>
          <Label x={200} y={SHELF_Y + 56} size={26} weight={700} color={C.muted} opacity={s.get(scene.verdict)}>
            Summary: unchecked
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
