// The Cedar Bench, chapter 1: seven eight-foot boards under one ruler, cut in front of us into four coloured
// lengths, gathered into four piles, and stacked into the bench they will become.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BAD,
  Board,
  CUT,
  Clamp,
  DIMINK,
  GOOD,
  INK,
  LEN_COLOR,
  LEN_NAME,
  Label,
  STEEL,
  Spotlight,
  WoodDefs,
  clamp,
  lerp,
  smooth,
  stag,
} from './cast';
import type { Len } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'cedar-garden-bench-1';

// ---------------------------------------------------------------------------------------------------------------
// Geometry: 8.5 px to the inch, the whole way through.
// ---------------------------------------------------------------------------------------------------------------
const PPI = 8.5;
const XS = 412; // the clean (trimmed) end of every board
const XE = XS + (96 - 0.125) * PPI; // the far end
const TRIM = 12; // the trimmed sliver, drawn much wider than ⅛ in so it can be seen
const ROW_H = 40;
const rowY = (b: number) => 146 + b * 52;
const GAP = 3;

type Kind = Len | 'stub';
interface Seg {
  len: number;
  kind: Kind;
  from: number;
}
const schedule = (lens: Kind[], stub: number): Seg[] => {
  const segs: Seg[] = [];
  let from = 0;
  for (const k of lens) {
    const len = k === 'stub' ? 0 : k;
    segs.push({ len, kind: k, from });
    from += len;
  }
  segs.push({ len: stub, kind: 'stub', from });
  return segs;
};
const BOARDS: Seg[][] = [
  ...Array.from({ length: 5 }, () => schedule([48, 18, 14.5, 14.5], 0.875)),
  schedule([48, 14.5, 14.5], 18.875),
  schedule([3.5, 3.5, 3.5, 3.5, 3.5], 78.375),
];
// how crooked each board's raw end is: the slant of the sliver (top, bottom inset in px)
const SLANT: [number, number][] = [
  [0, 6],
  [5, 0],
  [1, 7],
  [6, 2],
  [0, 5],
  [7, 1],
  [2, 8],
];

// ---------------------------------------------------------------------------------------------------------------
// The piles: every cut part, by length, lying flat.
// ---------------------------------------------------------------------------------------------------------------
const KINDS: Len[] = [48, 18, 14.5, 3.5];
const PILE_BOTTOM = 400;
const PILE_TH = 16;
const PILE_PITCH = 19;
const PILE_GAP = 58;
const pileX: Record<number, number> = {};
{
  const total = KINDS.reduce((s, k) => s + k * PPI, 0) + PILE_GAP * 3;
  let x = 640 - total / 2;
  for (const k of KINDS) {
    pileX[k] = x;
    x += k * PPI + PILE_GAP;
  }
}
const COUNTS: Record<number, number> = { 48: 6, 18: 5, 14.5: 12, 3.5: 5 };

// Every part, with where it sits in its pile and in the tower.
interface Part {
  b: number;
  i: number;
  kind: Len;
  slot: number;
}
const PARTS: Part[] = [];
{
  const seen: Record<number, number> = { 48: 0, 18: 0, 14.5: 0, 3.5: 0 };
  BOARDS.forEach((segs, b) =>
    segs.forEach((s, i) => {
      if (s.kind !== 'stub') PARTS.push({ b, i, kind: s.kind, slot: seen[s.kind]++ });
    }),
  );
}

// The tower: four layers, each a 48 on two legs; legs are an 18, or a 14½ with a 3½ block on top (14½ + 3½ = 18).
const TX = 416;
const TY = 230;
const RAIL_W = 48 * PPI;
const T35 = 3.5 * PPI;
const LAYER_D: [number, number] = [15, -13];
interface Place {
  cx: number;
  cy: number;
  len: number;
  th: number;
  rot: number;
  layer: number;
}
const towerPlace = (p: Part): Place | null => {
  const at = (layer: number, x: number, y: number, w: number, h: number, vertical: boolean): Place => ({
    cx: x + w / 2 + layer * LAYER_D[0],
    cy: y + h / 2 + layer * LAYER_D[1],
    len: vertical ? h : w,
    th: vertical ? w : h,
    rot: vertical ? 90 : 0,
    layer,
  });
  const legX = (side: number) => (side ? TX + RAIL_W - T35 : TX);
  if (p.kind === 48 && p.slot < 4) return at(3 - p.slot, TX, TY, RAIL_W, T35, false);
  if (p.kind === 18 && p.slot < 4) {
    const layer = p.slot < 2 ? 3 : 1;
    return at(layer, legX(p.slot % 2), TY + T35, T35, 18 * PPI, true);
  }
  if (p.kind === 14.5 && p.slot < 4) {
    const layer = p.slot < 2 ? 2 : 0;
    return at(layer, legX(p.slot % 2), TY + 2 * T35, T35, 14.5 * PPI, true);
  }
  if (p.kind === 3.5 && p.slot < 4) {
    const layer = p.slot < 2 ? 2 : 0;
    return at(layer, legX(p.slot % 2), TY + T35, T35, T35, false);
  }
  return null;
};
const TOWER_CENTER: [number, number] = [TX + RAIL_W / 2 + 22, TY + 80];
const CAM_TOWER: CameraState = { x: 652, y: 312, k: 1.65 };
// the trim close-up: all seven raw ends, every board clear of the caption
const CAM_END: CameraState = { x: XS + 157, y: 335, k: 1.4 };

// The leftover row: board 7's long piece, board 6's, then the five little ends of boards 1 to 5.
const STUB_ORDER = [6, 5, 0, 1, 2, 3, 4];
const STUB_ROW_Y = 448;
const STUB_ROW_H = 34;
const stubRowX: number[] = [];
{
  const total = STUB_ORDER.reduce((s, b) => s + BOARDS[b][BOARDS[b].length - 1].len * PPI, 0) + 2 * 6;
  let x = 640 - total / 2;
  for (const b of STUB_ORDER) {
    stubRowX[b] = x;
    x += BOARDS[b][BOARDS[b].length - 1].len * PPI + 2;
  }
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);

  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = ch('life');
  const arrive = ch('arrive');
  const col7 = ch('col7');
  const tag = ch('tag');
  const tint = tl.channel('tint', '#6f8f4e');
  const tintO = ch('tintO');
  const sp = ch('sp'); // how many species have been named, 0..3
  const spO = ch('spO');
  const rot = ch('rot'); // spruce left outside: greys and cracks
  const trim0 = ch('trim0');
  const trimRest = ch('trimRest');
  const trimLab = ch('trimLab');
  const sliverO = ch('sliverO', 1);
  const square = ch('square');
  const tape = ch('tape');
  const ruler = ch('ruler');
  const c1 = ch('c1');
  const lab1 = ch('lab1');
  const tot = ch('tot');
  const totO = ch('totO');
  const of96 = ch('of96');
  const c25 = ch('c25');
  const stop = ch('stop');
  const once = ch('once');
  const pulses = ch('pulses');
  const five = ch('five');
  const c6 = ch('c6');
  const lab6 = ch('lab6');
  const glow7 = ch('glow7');
  const c7 = ch('c7');
  const lab7 = ch('lab7');
  const rows = ch('rows', 1); // the leftover ends in their rows
  const piles: Record<number, ReturnType<typeof ch>> = { 48: ch('p48'), 18: ch('p18'), 14.5: ch('p14'), 3.5: ch('p35') };
  const pileLab = ch('pileLab');
  const bracket = ch('bracket');
  const sum28 = ch('sum28');
  const stubBack = ch('stubBack');
  const stubRow = ch('stubRow');
  const left100 = ch('left100');
  const long78 = ch('long78');
  const stamp = ch('stamp');
  const tower = ch('tower');
  const towerLab = ch('towerLab');
  const clamps = ch('clamps');
  const clampLab = ch('clampLab');

  tl.tween(life, 1, { at: 0, dur: T, ease: ease.linear });

  // 0 — seven boards, 2×4, 8 ft; the species can change and the bench stays the same.
  tl.tween(arrive, 1, { at: 0, dur: 0.9, ease: ease.enter });
  tl.tween(arrive, 7, { at: voice.on(0, 'seven'), dur: 1.5, ease: ease.move });
  tl.tween(col7, 1, { at: voice.on(0, 'seven'), dur: 0.5, ease: ease.enter });
  tl.tween(tag, 1, { at: voice.on(0, 'two-by-fours'), dur: 0.5, ease: ease.enter });
  tl.tween(ruler, 1, { at: voice.on(0, 'eight'), dur: 1.0, ease: ease.draw });
  tl.tween(sp, 1, { at: voice.on(0, 'cedar'), dur: 0.4, ease: ease.enter });
  tl.tween(spO, 1, { at: voice.on(0, 'cedar'), dur: 0.4, ease: ease.enter });
  tl.tween(sp, 2, { at: voice.on(0, 'pressure-treated'), dur: 0.4, ease: ease.enter });
  tl.tween(tintO, 0.5, { at: voice.on(0, 'pressure-treated'), dur: 0.5, ease: ease.move });
  tl.set(tint, '#6f8f4e', 0);
  tl.tween(tint, '#efdcae', { at: voice.on(0, 'spruce'), dur: 0.5, ease: ease.move });
  tl.tween(sp, 3, { at: voice.on(0, 'spruce'), dur: 0.4, ease: ease.enter });
  tl.tween(tintO, 0, { at: voice.on(0, 'same'), dur: 0.7, ease: ease.move });
  tl.tween(rot, 1, { at: voice.on(0, 'left') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(spO, 0, { at: voice.end(0) + 0.15, dur: 0.4, ease: ease.move });

  // 1 — the ⅛ in trim, from close up.
  tl.tween(cam, CAM_END, { at: voice.at(1) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(trim0, 1, { at: voice.on(1, 'eighth') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(trimLab, 1, { at: voice.on(1, 'eighth'), dur: 0.4, ease: ease.enter });
  tl.tween(trimRest, 1, { at: voice.on(1, 'each'), dur: 1.4, ease: ease.move });
  tl.tween(square, 1, { at: voice.on(1, 'rarely'), dur: 0.6, ease: ease.enter });
  tl.tween(tape, 1, { at: voice.on(1, 'taken'), dur: 1.0, ease: ease.draw });
  tl.tween(trimLab, 0, { at: voice.end(1) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(sliverO, 0, { at: voice.end(1) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(square, 0, { at: voice.end(1) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(tape, 0, { at: voice.end(1) + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.end(1) + 0.15, dur: 1.2, ease: ease.move });
  tl.tween(col7, 0, { at: voice.end(1) + 0.15, dur: 0.4, ease: ease.move });
  tl.tween(tag, 0, { at: voice.end(1) + 0.15, dur: 0.4, ease: ease.move });

  // 2 — board one: 48, 18, 14½, 14½ = 95 of 96.
  tl.tween(c1, 1, { at: voice.on(2, 'Forty-eight') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(lab1, 1, { at: voice.on(2, 'Forty-eight'), dur: 0.4, ease: ease.enter });
  tl.tween(c1, 2, { at: voice.on(2, 'eighteen') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(c1, 4, { at: voice.on(2, 'fourteen') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(totO, 1, { at: voice.on(2, 'ninety-five') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(tot, 95, { at: voice.on(2, 'ninety-five') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(of96, 1, { at: voice.on(2, 'ninety-six'), dur: 0.4, ease: ease.enter });

  // 3 — boards two to five are the same board; the stop block.
  tl.tween(c25, 4, { at: voice.on(3, 'same') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(ruler, 0, { at: voice.on(3, 'This'), dur: 0.5, ease: ease.move });
  tl.tween(stop, 1, { at: voice.on(3, 'stop') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(once, 1, { at: voice.on(3, 'once'), dur: 0.5, ease: ease.enter });
  tl.tween(pulses, 5, { at: voice.on(3, 'every'), dur: voice.on(3, 'five') + 0.3 - voice.on(3, 'every'), ease: ease.linear });
  tl.tween(five, 1, { at: voice.on(3, 'five'), dur: 0.4, ease: ease.pop });
  const end3 = voice.end(3) + 0.15;
  tl.tween(stop, 0, { at: end3, dur: 0.5, ease: ease.move });
  tl.tween(once, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(five, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(totO, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(of96, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(lab1, 0, { at: end3, dur: 0.4, ease: ease.move });

  // 4 — board six, then board seven and its five blocks.
  tl.tween(c6, 1, { at: voice.on(4, 'forty-eight') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(lab6, 1, { at: voice.on(4, 'forty-eight'), dur: 0.4, ease: ease.enter });
  tl.tween(c6, 3, { at: voice.on(4, 'fourteen') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(glow7, 1, { at: voice.on(4, 'seventh') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(c7, 5, { at: voice.on(4, 'three') - 0.05, dur: 1.8, ease: ease.linear });
  tl.tween(lab7, 1, { at: voice.on(4, 'three'), dur: 0.5, ease: ease.enter });
  tl.tween(glow7, 0, { at: voice.on(4, 'cut'), dur: 0.8, ease: ease.move });
  const end4 = voice.end(4) + 0.15;
  tl.tween(lab6, 0, { at: end4, dur: 0.4, ease: ease.move });
  tl.tween(lab7, 0, { at: end4, dur: 0.4, ease: ease.move });

  // 5 — the parts go to four piles as they are counted.
  tl.tween(rows, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(pileLab, 1, { at: voice.on(5, 'six') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(piles[48], 1, { at: voice.on(5, 'six') - 0.25, dur: 1.4, ease: ease.linear });
  tl.tween(piles[18], 1, { at: voice.on(5, 'five') - 0.25, dur: 1.2, ease: ease.linear });
  tl.tween(piles[14.5], 1, { at: voice.on(5, 'twelve') - 0.25, dur: 1.6, ease: ease.linear });
  tl.tween(piles[3.5], 1, { at: voice.on(5, 'five#2') - 0.25, dur: 1.1, ease: ease.linear });
  tl.tween(bracket, 1, { at: voice.on(5, 'Four'), dur: 0.8, ease: ease.draw });

  // 6 — 28 parts, about 100 in left, most of it one piece of board seven.
  tl.tween(bracket, 0, { at: voice.at(6) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(sum28, 1, { at: voice.on(6, 'Twenty-eight') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(stubBack, 1, { at: voice.on(6, 'about') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(stubRow, 1, { at: voice.on(6, 'about') + 0.15, dur: 1.1, ease: ease.move });
  tl.tween(left100, 1, { at: voice.on(6, 'hundred') + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(long78, 1, { at: voice.on(6, 'one'), dur: 0.5, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(6, 'design') - 0.05, dur: 0.35, ease: ease.pop });

  // 7 — four lengths, one stack, clamps.
  const end6 = voice.end(6) + 0.2;
  for (const c of [sum28, stubBack, left100, long78, stamp]) tl.tween(c, 0, { at: end6, dur: 0.5, ease: ease.move });
  tl.tween(pileLab, 0, { at: end6, dur: 0.4, ease: ease.move });
  tl.tween(towerLab, 1, { at: voice.on(7, 'Four'), dur: 0.4, ease: ease.enter });
  tl.tween(tower, 1, { at: voice.on(7, 'bench') - 0.2, dur: 1.6, ease: ease.linear });
  tl.tween(cam, CAM_TOWER, { at: voice.on(7, 'bench') - 0.2, dur: 1.6, ease: ease.move });
  tl.tween(towerLab, 2, { at: voice.on(7, 'stack'), dur: 0.4, ease: ease.enter });
  tl.tween(clamps, 1, { at: voice.on(7, 'nothing') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(clampLab, 1, { at: voice.on(7, 'clamps'), dur: 0.4, ease: ease.enter });

  return { tl, cam, life, arrive, col7, tag, tint, tintO, sp, spO, rot, trim0, trimRest, trimLab, sliverO, square, tape, ruler, c1, lab1, tot, totO, of96, c25, stop, once, pulses, five, c6, lab6, glow7, c7, lab7, rows, piles, pileLab, bracket, sum28, stubBack, stubRow, left100, long78, stamp, tower, towerLab, clamps, clampLab };
}
const scene = buildScene();

// how far along each part's cut is
function cutProg(s: SceneState, b: number, i: number): number {
  if (b === 0) return clamp(s.get(scene.c1) - i);
  if (b <= 4) return clamp(s.get(scene.c25) - i);
  if (b === 5) return clamp(s.get(scene.c6) - i);
  return clamp(s.get(scene.c7) - i);
}

function mixHex(a: string, b: string, u: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(lerp(ch(a, i), ch(b, i), clamp(u))).toString(16).padStart(2, '0'));
  return `#${out.join('')}`;
}

function fmt(v: number): string {
  return String(Math.round(v));
}

export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const life = s.get(scene.life);
  const arrive = s.get(scene.arrive);
  const tint = s.get(scene.tint);
  const tintO = s.get(scene.tintO);
  const trim0 = s.get(scene.trim0);
  const trimRest = s.get(scene.trimRest);
  const rows = s.get(scene.rows);
  const tower = s.get(scene.tower);
  const stubBack = s.get(scene.stubBack);
  const stubRow = s.get(scene.stubRow);
  const pileP = { 48: s.get(scene.piles[48]), 18: s.get(scene.piles[18]), 14.5: s.get(scene.piles[14.5]), 3.5: s.get(scene.piles[3.5]) } as Record<number, number>;
  const k = cam.k * (1 + 0.015 * Math.sin(life * Math.PI));
  const toScreen = (x: number, y: number): [number, number] => [(x - cam.x) * k + 640, (y - cam.y) * k + 360];

  // --- rows ---------------------------------------------------------------------------------------------------
  const rowEls: ReactElement[] = [];
  const slivers: ReactElement[] = [];
  const flashes: ReactElement[] = [];
  const pieceEls: { layer: number; el: ReactElement }[] = [];
  const pulseP = s.get(scene.pulses);
  for (let b = 0; b < 7; b++) {
    const enter = clamp(arrive - b);
    if (enter <= 0) continue;
    const slide = (1 - smooth(enter)) * 900;
    const y = rowY(b);
    const segs = BOARDS[b];
    const progs = segs.map((_, i) => (i < segs.length - 1 ? cutProg(s, b, i) : 0));
    let shift = 0;
    // parts not yet cut free are still one piece of board with the leftover end
    const rest = progs.findIndex((pr, i) => i === segs.length - 1 || pr <= 0);
    segs.forEach((seg, i) => {
      if (i > 0) shift += GAP * progs[i - 1];
      const x = XS + seg.from * PPI + shift + slide;
      const w = seg.len * PPI;
      const pr = progs[i];
      if (i >= rest) {
        if (i > rest) return;
        const lastP = i > 0 ? progs[i - 1] : 0;
        const isStub = seg.kind === 'stub';
        const op = enter * rows;
        const g7 = b === 6 ? s.get(scene.glow7) : 0;
        if (op > 0.001)
          rowEls.push(<Board key={`s${b}`} id={ID} x={x} y={y} w={XE - (XS + seg.from * PPI)} h={ROW_H} ppi={PPI} from={seg.from} seed={b + 1} grey={isStub ? lastP : 0} endL={lastP > 0.5} tint={tint} tintO={tintO} opacity={op} glow={g7} outline={g7 > 0.01 ? INK : undefined} outlineW={2.5} />);
        return;
      }
      // a cut part: in its row, then flying to its pile, then into the tower
      const part = PARTS.find((p) => p.b === b && p.i === i);
      if (!part) return;
      const kind = part.kind;
      const n = COUNTS[kind];
      const fly = smooth(stag(pileP[kind], part.slot, n, 2.2));
      let cx = x + w / 2;
      let cy = y + ROW_H / 2;
      let len = w;
      let th = ROW_H;
      let rot = 0;
      let op = enter;
      let layer = -1;
      if (fly > 0) {
        const px = pileX[kind] + w / 2;
        const py = PILE_BOTTOM - part.slot * PILE_PITCH - PILE_TH / 2;
        cx = lerp(cx, px, fly);
        cy = lerp(cy, py, fly) - Math.sin(fly * Math.PI) * 50;
        th = lerp(ROW_H, PILE_TH, fly);
      }
      if (tower > 0) {
        const place = towerPlace(part);
        const order = place ? (3 - place.layer) * 3 + (kind === 48 ? 0 : 1) : 12 + part.slot * 0.2;
        const u = smooth(clamp(tower * 2.2 - order / 14));
        if (place) {
          cx = lerp(cx, place.cx, u);
          cy = lerp(cy, place.cy, u) - Math.sin(u * Math.PI) * 40;
          len = lerp(len, place.len, u);
          th = lerp(th, place.th, u);
          rot = lerp(0, place.rot, u);
          layer = place.layer;
        } else {
          cx = lerp(cx, TOWER_CENTER[0], u);
          cy = lerp(cy, TOWER_CENTER[1], u);
          len *= 1 - u * 0.9;
          th *= 1 - u * 0.9;
          op *= 1 - u;
          layer = 4;
        }
      }
      const color = LEN_COLOR[kind];
      const labelO = b === 0 ? s.get(scene.lab1) : b === 5 ? s.get(scene.lab6) : 0;
      const pulse = b <= 4 && i === 3 ? Math.max(0, 1 - Math.abs(pulseP - b - 0.5) * 2.2) : 0;
      const el = (
        <g key={`p${b}-${i}`} transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined}>
          <Board id={ID} x={cx - len / 2} y={cy - th / 2} w={len} h={th} ppi={PPI} from={seg.from} seed={b + 1} outline={pr > 0 ? color : undefined} outlineW={th > 24 ? 4 : 3} tint={tint} tintO={tintO} endL={pr > 0.5 || fly > 0} endR={pr > 0.5 || fly > 0} glow={pulse} opacity={op} />
          {pr > 0 && pr < 1 && fly === 0 && <rect x={cx - len / 2} y={cy - th / 2} width={len} height={th} fill={color} opacity={0.35 * Math.sin(pr * Math.PI)} />}
          {labelO > 0 && fly === 0 && (
            <Label x={cx} y={cy + 10} size={28} weight={800} opacity={labelO * pr}>
              {LEN_NAME[kind]}
            </Label>
          )}
        </g>
      );
      if (layer >= 0) pieceEls.push({ layer, el });
      else rowEls.push(el);
      // the saw line where this part was cut free
      if (pr > 0 && pr < 1) {
        const fx = x + w + GAP * pr * 0.5;
        flashes.push(<rect key={`f${b}-${i}`} x={fx - 2} y={y - 8} width={4} height={ROW_H + 16} rx={2} fill="#fff4dc" opacity={Math.sin(pr * Math.PI)} />);
      }
    });
    // the raw, crooked end and the sliver that comes off it
    const tr = b === 0 ? trim0 : clamp(trimRest * 7 - (b - 1) * 1.0);
    const [a, c] = SLANT[b];
    const sx0 = XS + slide;
    const drop = smooth(clamp((tr - 0.35) / 0.65));
    const sliverO = enter * s.get(scene.sliverO);
    if (sliverO > 0.001) {
      const ox = b === 0 ? -drop * 34 : -drop * 8;
      const oy = b === 0 ? drop * 14 : drop * 30;
      const red = smooth(clamp(tr * 3));
      slivers.push(
        <g key={`sl${b}`} transform={`translate(${ox} ${oy}) rotate(${-drop * 14} ${sx0 - TRIM / 2} ${y + ROW_H})`} opacity={sliverO * (b === 0 ? 1 : 1 - drop)}>
          <path d={`M${sx0 - TRIM + a},${y}L${sx0},${y}L${sx0},${y + ROW_H}L${sx0 - TRIM + c},${y + ROW_H}Z`} fill={CUT} />
          <path d={`M${sx0 - TRIM + a},${y}L${sx0},${y}L${sx0},${y + ROW_H}L${sx0 - TRIM + c},${y + ROW_H}Z`} fill={BAD} opacity={red * 0.85} />
        </g>,
      );
      if (tr > 0 && tr < 0.6) slivers.push(<rect key={`saw${b}`} x={sx0 - 1.5} y={y - 6 + (1 - smooth(tr / 0.6)) * 0} width={3} height={(ROW_H + 12) * smooth(tr / 0.4)} fill="#fff4dc" opacity={Math.sin(clamp(tr / 0.6) * Math.PI)} />);
    }
  }

  // --- the ruler ------------------------------------------------------------------------------------------------
  const ruler = s.get(scene.ruler);
  const tape = s.get(scene.tape);
  const rulerEl =
    ruler > 0.001 ? (
      <g opacity={Math.min(1, ruler * 1.5)}>
        <line x1={XS} y1={124} x2={lerp(XS, XE, smooth(ruler))} y2={124} stroke={DIMINK} strokeWidth={2} />
        {Array.from({ length: 17 }, (_, i) => {
          const inch = i * 6;
          const x = XS + inch * PPI;
          if (x > lerp(XS, XE, smooth(ruler)) + 3) return null;
          const big = inch % 24 === 0;
          return (
            <g key={i}>
              <line x1={x} y1={124} x2={x} y2={big ? 110 : 116} stroke={i === 0 && tape > 0 ? GOOD : DIMINK} strokeWidth={big ? 2.5 : 1.5} />
              {big && cam.k < 1.2 && (
                <Label x={x} y={102} size={22} color={DIMINK} weight={600}>
                  {inch === 96 ? '96 in' : String(inch)}
                </Label>
              )}
            </g>
          );
        })}
      </g>
    ) : null;

  // --- piles ----------------------------------------------------------------------------------------------------
  const pileLab = s.get(scene.pileLab);
  const pileLabels: ReactElement[] = [];
  if (pileLab > 0.001 && tower < 0.5) {
    for (const kd of KINDS) {
      const n = COUNTS[kd];
      const landed = Math.round(clamp(pileP[kd] * (n + 1.2) - 1.2, 0, n));
      if (pileP[kd] <= 0) continue;
      const top = PILE_BOTTOM - Math.max(1, landed) * PILE_PITCH;
      pileLabels.push(
        <text key={kd} x={pileX[kd] + (kd * PPI) / 2} y={top - 16} textAnchor="middle" fontFamily="inherit" fontSize={64} opacity={pileLab * clamp(pileP[kd] * 4)}>
          <tspan fontSize={64} fontWeight={800} fill={LEN_COLOR[kd]} stroke="rgba(12,8,4,0.7)" strokeWidth={6} paintOrder="stroke">
            {landed}
          </tspan>
          <tspan fontSize={30} fontWeight={700} fill={INK} dx={6} stroke="rgba(12,8,4,0.7)" strokeWidth={4} paintOrder="stroke">
            × {LEN_NAME[kd]}
          </tspan>
        </text>,
      );
    }
  }
  const bracket = s.get(scene.bracket);
  const bx0 = pileX[48];
  const bx1 = pileX[3.5] + 3.5 * PPI;
  const bw = (bx1 - bx0) * smooth(bracket);

  // --- leftovers gathered into one row ---------------------------------------------------------------------------
  const stubEls: ReactElement[] = [];
  if (stubBack > 0.001) {
    for (const b of STUB_ORDER) {
      const seg = BOARDS[b][BOARDS[b].length - 1];
      const shift = GAP * (BOARDS[b].length - 1);
      const x0 = XS + seg.from * PPI + shift;
      const u = smooth(stag(stubRow, STUB_ORDER.indexOf(b), 7, 3));
      const x = lerp(x0, stubRowX[b], u);
      const y = lerp(rowY(b), STUB_ROW_Y, u);
      const h = lerp(ROW_H, STUB_ROW_H, u);
      const lit = b === 6 ? s.get(scene.long78) : 0;
      stubEls.push(<Board key={`r${b}`} id={ID} x={x} y={y} w={seg.len * PPI} h={h} ppi={PPI} from={seg.from} seed={b + 1} grey={1 - lit * 0.6} endL endR opacity={stubBack} outline={lit > 0.01 ? INK : undefined} outlineW={3} glow={lit} />);
    }
  }
  const long78 = s.get(scene.long78);
  const stamp = s.get(scene.stamp);

  // --- the tower and its clamps -----------------------------------------------------------------------------------
  pieceEls.sort((a, b2) => b2.layer - a.layer);
  const clamps = s.get(scene.clamps);
  const clampEls =
    clamps > 0.001 ? (
      <g>
        {[0, 1].map((side) => {
          const x = side ? TX + RAIL_W - T35 / 2 : TX + T35 / 2;
          const slideIn = (1 - clamps) * 60 * (side ? 1 : -1);
          return <Clamp key={side} id={ID} x={x + slideIn} yTop={TY - 2} yBot={TY + T35 + 18 * PPI + 2} side={side ? 1 : -1} open={(1 - clamps) * 30} reach={34} scale={0.72} opacity={clamp(clamps * 2)} />;
        })}
      </g>
    ) : null;

  // --- screen-space words ----------------------------------------------------------------------------------------
  const col7 = s.get(scene.col7);
  const tag = s.get(scene.tag);
  const spN = s.get(scene.sp);
  const spO = s.get(scene.spO);
  const rot = s.get(scene.rot);
  const species = [
    { name: 'cedar', color: CUT },
    { name: 'pressure-treated', color: '#8fb36a' },
    { name: 'spruce', color: '#efdcae' },
  ];
  const active = Math.round(spN) - 1;
  const trimLab = s.get(scene.trimLab);
  const square = s.get(scene.square);
  const [sqx, sqy] = toScreen(XS, rowY(0));
  const totO = s.get(scene.totO);
  const of96 = s.get(scene.of96);
  const stop = s.get(scene.stop);
  const once = s.get(scene.once);
  const five = s.get(scene.five);
  const lab7 = s.get(scene.lab7);
  const sum28 = s.get(scene.sum28);
  const left100 = s.get(scene.left100);
  const towerLab = s.get(scene.towerLab);
  const clampLab = s.get(scene.clampLab);
  const stopX = XS + 95 * PPI + GAP * 3;
  const bladeX = XS + 80.5 * PPI + GAP * 2;

  return (
    <g fontFamily="inherit">
      <WoodDefs id={ID} />
      <Spotlight id={ID} cx={660 + Math.sin(life * 6) * 30} cy={330} />
      <Camera x={cam.x} y={cam.y} k={k}>
        {rulerEl}
        {rowEls}
        {slivers}
        {flashes}
        {/* the old crooked end, and the new square one */}
        {square > 0.001 && (
          <g opacity={square}>
            <path d={`M${XS - TRIM + SLANT[0][0]},${rowY(0)}L${XS - TRIM + SLANT[0][1]},${rowY(0) + ROW_H}`} stroke={BAD} strokeWidth={1.6} strokeDasharray="3 2" />
            <path d={`M${XS + 9},${rowY(0) - 3}V${rowY(0) + 6}H${XS}`} fill="none" stroke={GOOD} strokeWidth={1.8} transform={`translate(0 0)`} />
            <line x1={XS} y1={rowY(0) - 4} x2={XS} y2={rowY(0) + ROW_H + 4} stroke={GOOD} strokeWidth={1.6} />
          </g>
        )}
        {tape > 0.001 && (
          <g opacity={Math.min(1, tape * 3)}>
            <circle cx={XS} cy={124} r={4 + 6 * (1 - smooth(tape))} fill={GOOD} />
            <line x1={XS} y1={124} x2={XS + 150 * smooth(tape)} y2={124} stroke={GOOD} strokeWidth={2.5} />
          </g>
        )}
        {/* the stop block on the fence, and the blade 14½ in away from it */}
        {stop > 0.001 && (
          <g opacity={clamp(stop)}>
            <rect x={bladeX - 1.5} y={rowY(0) - 14} width={3} height={rowY(4) + ROW_H + 14 - rowY(0) + 14} fill="#fff4dc" opacity={0.75} />
            <g transform={`translate(0 ${(1 - stop) * -40})`}>
              <rect x={stopX + 2} y={rowY(0) - 14} width={16} height={rowY(4) + ROW_H + 14 - rowY(0) + 14} rx={3} fill="#d9c7a0" stroke="#7f6a44" strokeWidth={2} />
              <rect x={stopX + 2} y={rowY(0) - 14} width={5} height={rowY(4) + ROW_H + 28 - rowY(0)} rx={2} fill="#fff" opacity={0.25} />
            </g>
            {once > 0.001 && <rect x={stopX} y={rowY(0) - 16} width={20} height={rowY(4) + ROW_H + 32 - rowY(0)} rx={4} fill="none" stroke={GOOD} strokeWidth={3} opacity={once} />}
          </g>
        )}
        {pieceEls.map((p) => p.el)}
        {clampEls}
        {/* piles */}
        {pileLabels}
        {bracket > 0.001 && (
          <g opacity={Math.min(1, bracket * 2)}>
            <path d={`M${bx0},${PILE_BOTTOM + 14}v12h${bw}v-12`} fill="none" stroke={INK} strokeWidth={3} />
            <Label x={640} y={PILE_BOTTOM + 64} size={32} weight={750} opacity={clamp(bracket * 2 - 1)}>
              4 lengths
            </Label>
          </g>
        )}
        {stubEls}
      </Camera>

      {/* the left column: 7 boards, species */}
      {col7 > 0.001 && (
        <g opacity={col7}>
          <Label x={64} y={262} size={130} weight={800} anchor="start">
            7
          </Label>
          <Label x={150} y={262} size={34} weight={700} anchor="start" color={DIMINK}>
            boards
          </Label>
          <Label x={66} y={318} size={30} weight={700} anchor="start" opacity={tag}>
            2×4 · 8 ft
          </Label>
        </g>
      )}
      {spO > 0.001 &&
        species.map((sp, i) =>
          spN > i ? (
            <g key={sp.name} opacity={spO * clamp(spN - i)}>
              <rect x={66} y={372 + i * 42} width={26} height={26} rx={5} fill={i === 2 && rot > 0 ? mixHex('#efdcae', '#7d7a74', rot) : sp.color} stroke={i === active ? INK : 'none'} strokeWidth={3} />
              {i === 2 && rot > 0.01 && (
                <path d="M72,461l6,7l-3,6l7,8M84,458l2,9l6,4M70,476l8,2" fill="none" stroke="#2a2420" strokeWidth={2} strokeLinecap="round" opacity={rot} />
              )}
              <Label x={106} y={393 + i * 42} size={26} weight={i === active ? 750 : 600} anchor="start" color={i === active ? INK : DIMINK}>
                {i === 2 && rot > 0.5 ? 'spruce:' : sp.name}
              </Label>
            </g>
          ) : null,
        )}
      {spO > 0.001 && rot > 0.001 && (
        <g opacity={spO * rot}>
          <Label x={66} y={512} size={26} weight={700} anchor="start">
            recommended indoors
          </Label>
        </g>
      )}
      {/* the trim, close up */}
      {trimLab > 0.001 && (
        <g opacity={trimLab}>
          <Label x={sqx - 98} y={sqy + 46} size={34} weight={800} color={BAD} anchor="end">
            ⅛ in
          </Label>
          <Label x={sqx - 98} y={sqy + 84} size={26} weight={650} color={BAD} opacity={square} anchor="end">
            not square
          </Label>
          <Label x={sqx + 16} y={sqy + 37} size={26} weight={750} color={GOOD} opacity={square} anchor="start">
            square
          </Label>
          <Label x={sqx - 16} y={toScreen(0, 124)[1] + 9} size={26} weight={700} color={GOOD} opacity={clamp(tape * 2)} anchor="end">
            measure from here
          </Label>
        </g>
      )}
      {/* 95 of 96 */}
      {totO > 0.001 && (
        <g opacity={totO}>
          <Label x={64} y={262} size={120} weight={800} anchor="start">
            {fmt(s.get(scene.tot))}
          </Label>
          <Label x={66} y={306} size={30} weight={700} anchor="start" color={DIMINK}>
            in of parts
          </Label>
          <Label x={66} y={352} size={32} weight={700} anchor="start" opacity={of96}>
            of a 96 in board
          </Label>
        </g>
      )}
      {stop > 0.001 && (
        <g opacity={clamp(stop)}>
          <Label x={stopX + 20} y={126} size={28} weight={750} anchor="end">
            stop block
          </Label>
          <Label x={stopX - 128} y={126} size={28} weight={700} anchor="end" color={GOOD} opacity={once}>
            set once ·
          </Label>
        </g>
      )}
      {five > 0.001 && (
        <g opacity={five}>
          <Label x={64} y={448} size={72} weight={800} anchor="start" color={LEN_COLOR[14.5]}>
            ×5
          </Label>
          <Label x={176} y={448} size={28} weight={650} anchor="start" color={DIMINK}>
            one setting
          </Label>
        </g>
      )}
      {lab7 > 0.001 && (
        <g opacity={lab7}>
          <Label x={392} y={rowY(6) + 30} size={28} weight={750} anchor="end" color={LEN_COLOR[3.5]}>
            five 3½ in blocks
          </Label>
          <Label x={392} y={rowY(5) + 30} size={28} weight={650} anchor="end" color={DIMINK} opacity={s.get(scene.lab6)}>
            board 6
          </Label>
        </g>
      )}
      {sum28 > 0.001 && (
        <g opacity={sum28}>
          <Label x={pileX[48]} y={186} size={104} weight={800} anchor="start">
            28
          </Label>
          <Label x={pileX[48] + 134} y={176} size={34} weight={750} anchor="start">
            parts
          </Label>
        </g>
      )}
      {left100 > 0.001 && (
        <Label x={stubRowX[6]} y={STUB_ROW_Y - 14} size={28} weight={750} anchor="start" opacity={left100}>
          about 100 in left of 672
        </Label>
      )}
      {long78 > 0.001 && (
        <Label x={stubRowX[6] + (78.375 * PPI) / 2} y={STUB_ROW_Y + 26} size={26} weight={750} opacity={long78}>
          78 in: one piece
        </Label>
      )}
      {stamp > 0.001 && (
        <g opacity={clamp(stamp)} transform={`translate(1010 ${STUB_ROW_Y + 8}) rotate(-7) scale(${lerp(1.5, 1, clamp(stamp))})`}>
          <rect x={-128} y={-30} width={256} height={58} rx={8} fill="rgba(20,12,6,0.78)" stroke={INK} strokeWidth={4} />
          <Label x={0} y={10} size={30} weight={800} color={INK} halo={false}>
            design decision
          </Label>
        </g>
      )}
      {towerLab > 0.001 && (
        <Label x={640} y={104} size={38} weight={800} opacity={clamp(towerLab)}>
          {towerLab > 1.5 ? '4 lengths → 1 stack' : '4 lengths'}
        </Label>
      )}
      {clampLab > 0.001 && (
        <g opacity={clampLab}>
          <Label x={1236} y={300} size={28} weight={750} anchor="end">
            a dry run,
          </Label>
          <Label x={1236} y={336} size={28} weight={750} anchor="end" color={STEEL}>
            clamps only
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
