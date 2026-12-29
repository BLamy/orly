// Jacobian Conjecture, chapter 5: the three-sheeted cover over the target; at the wall two preimages escape to
// infinity, two sheets go missing, and an eighty-seven-year conjecture falls.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  C,
  Check,
  DetBadge,
  Dot,
  FONT,
  GlassBox,
  Label,
  Ring,
  Sheet,
  Strike,
  VISITOR,
  YearBar,
  c3,
  clamp01,
  lerp,
  pathOf,
  project,
  rootsAt,
  seg,
  smooth,
  trackS,
} from './cast';
import type { View } from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------------------------------------------
// The example walk to the wall: target (−1, 1, 1) → (−16/27, 0, 1). c₃ runs from 29 to 0; in s = 1/x the cubic is
// 2v₃s³ + (3v₂v₃ − 4)s² − c₃ = 0, and at c₃ = 0 two roots meet at s = 0 while the third sits at s = 2 (x = 1/2).
// ---------------------------------------------------------------------------------------------------------------
const walk = (t: number): [number, number, number] => [lerp(-1, -16 / 27, t), lerp(1, 0, t), 1];
const SROOTS = trackS(walk, 400);
// index of the root that survives (the real one, heading to s = 2)
const SURVIVOR = SROOTS[SROOTS.length - 1].reduce((m, r, i, a) => (Math.abs(r[0] - 2) < Math.abs(a[m][0] - 2) ? i : m), 0);

type Stack = { cx: number; cy: number; s: number; pitch: number; yaw: number };
const HOME: Stack = { cx: 640, cy: 322, s: 172, pitch: 0.55, yaw: 0.5 };
const LEFT: Stack = { cx: 350, cy: 330, s: 128, pitch: 0.55, yaw: 0.5 };
const FLAT: Stack = { cx: 640, cy: 300, s: 150, pitch: 1.5707, yaw: 0 };
const BEHIND: Stack = { cx: 640, cy: 300, s: 205, pitch: 0.55, yaw: 0.5 };
const SHEET_Z = [-0.08, 0.27, 0.62];
const PLANE_Z = -0.78;
const wallX = (y: number) => {
  const u = (y + 1) / 2;
  return 0.42 + 0.3 * u * u + 0.1 * u;
};
// the marker walks from A to the wall
const MARK_A: [number, number] = [-0.45, -0.25];
const MARK_W: [number, number] = [wallX(0.05), 0.05];

const SP = { x: 960, y: 300, unit: 64 }; // the s-plane

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const stackIn = tl.channel('stackIn', 0);
  const st = tl.channel<Stack>('st', HOME);
  const merge = tl.channel('merge', 0);
  const patch = tl.channel('patch', 0);
  const threeLbl = tl.channel('threeLbl', 0);
  const cover = tl.channel('cover', 0);
  const plaque = tl.channel('plaque', 0);
  const plaque2 = tl.channel('plaque2', 0);
  const loop = tl.channel('loop', 0);
  const strike3 = tl.channel('strike3', 0);
  const c3Lbl = tl.channel('c3Lbl', 0);
  const det = tl.channel('det', 0);
  const border = tl.channel('border', 0);
  const bet = tl.channel('bet', 0);
  const slide = tl.channel('slide', 0);
  const wall = tl.channel('wall', 0);
  const walkT = tl.channel('walkT', 0);
  const marker = tl.channel('marker', 0);
  const splane = tl.channel('splane', 0);
  const race = tl.channel('race', 0);
  const survivor = tl.channel('survivor', 0);
  const survNum = tl.channel('survNum', 0);
  const open = tl.channel('open', 0);
  const tgtLbl = tl.channel('tgtLbl', 0);
  const quartic = tl.channel('quartic', 0);
  const slit = tl.channel('slit', 0);
  const notProper = tl.channel('notProper', 0);
  const leak = tl.channel('leak', 0);
  const year = tl.channel('year', 0);
  const yearFill = tl.channel('yearFill', 0);
  const list = tl.channel('list', 0);
  const listHead = tl.channel('listHead', 0);
  const k1 = tl.channel('k1', 0);
  const kDims = tl.channel('kDims', 0);
  const pad = tl.channel('pad', 0);
  const s16 = tl.channel('s16', 0);
  const s16x = tl.channel('s16x', 0);
  const dix = tl.channel('dix', 0);
  const dixX = tl.channel('dixX', 0);
  const weyl = tl.channel('weyl', 0);
  const implies = tl.channel('implies', 0);
  const flat = tl.channel('flat', 0);
  const ask = tl.channel('ask', 0);
  const xy = tl.channel('xy', 0);
  const slot = tl.channel('slot', 0);
  const ghost = tl.channel('ghost', 0);
  const stamps = [0, 1, 2, 3].map((i) => tl.channel(`stamp${i}`, 0));
  const card = tl.channel('card', 0);
  const cardSmall = tl.channel('cardSmall', 0);
  const checks = tl.channel('checks', 0);
  const books = tl.channel('books', 0);

  // ---- line 0: a local isomorphism everywhere: three smooth sheets, a covering
  tl.tween(stackIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(det, 1, { at: voice.on(0, 'constant'), dur: 0.5, ease: ease.enter });
  tl.tween(patch, 1, { at: voice.on(0, 'local') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(threeLbl, 1, { at: voice.on(0, 'three smooth') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cover, 1, { at: voice.on(0, 'covering') - 0.1, dur: 0.6, ease: ease.enter });

  // ---- line 1: the iron rule; simply connected; a three-sheeted cover cannot exist; C³
  tl.tween(patch, 0, { at: voice.at(1), dur: 0.5 });
  tl.tween(cover, 0, { at: voice.at(1), dur: 0.5 });
  tl.tween(plaque, 1, { at: voice.on(1, 'iron') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(loop, 1, { at: voice.on(1, 'simply'), dur: 1.6, ease: ease.move });
  tl.tween(merge, 1, { at: voice.on(1, 'three sheeted'), dur: 1.0, ease: ease.move });
  tl.tween(strike3, 1, { at: voice.on(1, 'cannot'), dur: 0.5, ease: ease.enter });
  tl.tween(loop, 2, { at: voice.on(1, 'Complex'), dur: 1.6, ease: ease.move });
  tl.tween(c3Lbl, 1, { at: voice.on(1, 'Complex'), dur: 0.5, ease: ease.enter });

  // ---- line 2: Keller's real bet; the edge of the picture; the slip, live
  tl.tween(c3Lbl, 0, { at: voice.at(2), dur: 0.4 });
  tl.tween(strike3, 0, { at: voice.at(2), dur: 0.4 });
  tl.tween(merge, 0, { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(plaque, 0, { at: voice.on(2, 'betting'), dur: 0.6 });
  tl.tween(det, 0, { at: voice.on(2, 'calculus'), dur: 0.6 });
  tl.tween(border, 1, { at: voice.on(2, 'sheets') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(threeLbl, 0, { at: voice.on(2, 'sheets') - 0.1, dur: 0.4 });
  tl.tween(bet, 1, { at: voice.on(2, 'never slip') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(slide, 1, { at: voice.on(2, 'Here is'), dur: 2.0, ease: ease.move });

  // ---- line 3: walk toward the wall; two roots spiral into s = 0
  tl.tween(bet, 0, { at: voice.at(3), dur: 0.4 });
  tl.tween(border, 0, { at: voice.at(3), dur: 0.4 });
  tl.tween(slide, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(st, LEFT, { at: voice.at(3), dur: 1.0, ease: ease.move });
  tl.tween(marker, 1, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(wall, 1, { at: voice.on(3, 'toward'), dur: 1.2, ease: ease.draw });
  tl.tween(splane, 1, { at: voice.on(3, 'special'), dur: 0.8, ease: ease.enter });
  const walkEnd = voice.on(3, 'infinity');
  tl.tween(walkT, 1, { at: voice.on(3, 'target'), dur: walkEnd - voice.on(3, 'target'), ease: ease.linear });

  // ---- line 4: the two preimages race off the edge; one remains
  tl.tween(splane, 0, { at: voice.at(4), dur: 0.5 });
  tl.tween(st, HOME, { at: voice.at(4), dur: 1.0, ease: ease.move });
  tl.tween(race, 1, { at: voice.on(4, 'racing'), dur: 1.6, ease: ease.move });
  tl.tween(tgtLbl, 1, { at: voice.on(4, 'At the wall'), dur: 0.5, ease: ease.enter });
  tl.tween(survivor, 1, { at: voice.on(4, 'exactly') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(survNum, 1, { at: voice.on(4, 'one half') - 0.1, dur: 0.5, ease: ease.enter });

  // ---- line 5: a quartic surface; two sheets missing; not proper
  tl.tween(tgtLbl, 0, { at: voice.at(5), dur: 0.4 });
  tl.tween(survivor, 0, { at: voice.at(5) + 0.6, dur: 0.4 });
  tl.tween(survNum, 0, { at: voice.at(5) + 0.6, dur: 0.4 });
  tl.tween(quartic, 1, { at: voice.on(5, 'quartic') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(slit, 1, { at: voice.on(5, 'two sheets'), dur: 1.2, ease: ease.move });
  tl.tween(notProper, 1, { at: voice.on(5, 'not proper'), dur: 0.5, ease: ease.enter });
  tl.tween(leak, 1, { at: voice.on(5, 'Points'), dur: voice.duration - voice.on(5, 'Points'), ease: ease.linear });

  // ---- line 6: the loophole; sheets that stay; eighty-seven years leak out
  tl.tween(quartic, 0.4, { at: voice.at(6), dur: 0.4 });
  tl.tween(notProper, 0, { at: voice.at(6), dur: 0.4 });
  tl.tween(plaque2, 1, { at: voice.on(6, 'covering') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(plaque2, 2, { at: voice.on(6, 'sheets that') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(plaque2, 3, { at: voice.on(6, 'leak'), dur: 0.5, ease: ease.enter });
  tl.tween(year, 1, { at: voice.on(6, 'eighty-seven') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(yearFill, 1, { at: voice.on(6, 'eighty-seven'), dur: 0.8, ease: ease.move });

  // ---- line 7: the damage list: Keller false for n ≥ 3
  tl.tween(plaque2, 0, { at: voice.at(7), dur: 0.5 });
  tl.tween(st, LEFT, { at: voice.at(7), dur: 1.0, ease: ease.move });
  tl.tween(list, 1, { at: voice.on(7, 'damage'), dur: 0.5, ease: ease.enter });
  tl.tween(listHead, 1, { at: voice.on(7, 'damage'), dur: 0.5, ease: ease.enter });
  tl.tween(k1, 1, { at: voice.on(7, 'false'), dur: 0.6, ease: ease.move });
  tl.tween(kDims, 1, { at: voice.on(7, 'every higher'), dur: 0.9, ease: ease.linear });
  tl.tween(pad, 1, { at: voice.on(7, 'pad'), dur: 0.6, ease: ease.enter });

  // ---- line 8: Smale 16 settled; Dixmier falls with it
  tl.tween(year, 0, { at: voice.at(8), dur: 0.5 });
  tl.tween(s16, 1, { at: voice.on(8, 'sixteenth') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(s16x, 1, { at: voice.on(8, 'settled'), dur: 0.6, ease: ease.move });
  tl.tween(dix, 1, { at: voice.on(8, 'Dixmier') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pad, 0, { at: voice.on(8, 'Dixmier') - 0.1, dur: 0.5 });
  tl.tween(listHead, 0, { at: voice.on(8, 'Dixmier') - 0.1, dur: 0.5 });
  tl.tween(weyl, 1, { at: voice.on(8, 'Weyl') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dixX, 1, { at: voice.on(8, 'falls'), dur: 0.6, ease: ease.move });
  tl.tween(implies, 1, { at: voice.on(8, 'implied') - 0.3, dur: 0.8, ease: ease.draw });

  // ---- line 9: the plane survives; two variables; a third dimension to hide in
  for (const ch of [list, listHead, k1, kDims, pad, s16, s16x, dix, dixX, weyl, implies]) tl.tween(ch, 0, { at: voice.at(9), dur: 0.5 });
  tl.tween(wall, 0, { at: voice.at(9), dur: 0.6 });
  tl.tween(marker, 0, { at: voice.at(9), dur: 0.5 });
  tl.tween(leak, 0, { at: voice.at(9), dur: 0.5 });
  tl.tween(slit, 0, { at: voice.at(9), dur: 0.8 });
  tl.tween(st, FLAT, { at: voice.at(9), dur: 1.6, ease: ease.move });
  tl.tween(flat, 1, { at: voice.at(9), dur: 1.6, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(9, 'question') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(open, 1, { at: voice.on(9, 'the plane') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(xy, 1, { at: voice.on(9, 'the plane') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(slot, 1, { at: voice.on(9, 'nobody'), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(9, 'third'), dur: 1.0, ease: ease.draw });

  // ---- line 10: the whole disproof in four stamps
  for (const ch of [ask, open, xy, slot, ghost]) tl.tween(ch, 0, { at: voice.at(10), dur: 0.5 });
  tl.tween(stackIn, 0, { at: voice.at(10), dur: 0.5 });
  tl.tween(stamps[0], 1, { at: voice.on(10, 'minus') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(stamps[1], 1, { at: voice.on(10, 'Three') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(stamps[2], 1, { at: voice.on(10, 'Two surfaces') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(stamps[3], 1, { at: voice.on(10, 'escape') - 0.1, dur: 0.6, ease: ease.pop });

  // ---- line 11: a post short enough to fit in a caption
  for (const ch of stamps) tl.tween(ch, 0, { at: voice.at(11), dur: 0.5 });
  tl.tween(flat, 0, { at: voice.at(11), dur: 0.01 });
  tl.set(st, BEHIND, voice.at(11));
  tl.tween(stackIn, 1, { at: voice.at(11) + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(card, 1, { at: voice.on(11, 'announced'), dur: 0.8, ease: ease.move });
  tl.tween(cardSmall, 1, { at: voice.on(11, 'short'), dur: 0.9, ease: ease.move });
  tl.tween(cardSmall, 0, { at: voice.on(11, 'and every'), dur: 0.8, ease: ease.move });
  tl.tween(checks, 1, { at: voice.on(11, 'checks'), dur: 1.0, ease: ease.linear });
  tl.tween(books, 1, { at: voice.on(11, 'Some'), dur: 0.6, ease: ease.enter });
  tl.tween(books, 2, { at: voice.on(11, 'This one'), dur: 0.8, ease: ease.move });

  return {
    tl, cam, life, stackIn, st, merge, patch, threeLbl, cover, plaque, plaque2, loop, strike3, c3Lbl, det, border, bet,
    slide, wall, walkT, marker, splane, race, survivor, survNum, open, tgtLbl, quartic, slit, notProper, leak, year, yearFill, list, listHead, k1,
    kDims, pad, s16, s16x, dix, dixX, weyl, implies, flat, ask, xy, slot, ghost, stamps, card, cardSmall, checks, books,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------

/** A sheet split by a slit of half-width g along the wall: two polygons, with their grid lines. */
function slitSheet(P: (x: number, y: number) => [number, number], g: number, n = 8) {
  const N = 16;
  const leftPts: [number, number][] = [P(-1, -1)];
  const rightPts: [number, number][] = [];
  for (let k = 0; k <= N; k++) {
    const y = -1 + (2 * k) / N;
    leftPts.push(P(Math.min(1, wallX(y) - g), y));
  }
  leftPts.push(P(-1, 1));
  for (let k = N; k >= 0; k--) {
    const y = -1 + (2 * k) / N;
    rightPts.push(P(Math.min(1, wallX(y) + g), y));
  }
  rightPts.push(P(1, -1), P(1, 1));
  // right polygon in order: along the slit downwards, then the outer corners
  const right: [number, number][] = [...rightPts.slice(0, N + 1), P(1, -1), P(1, 1)];
  let grid = '';
  for (let i = 1; i < n; i++) {
    const y = -1 + (2 * i) / n;
    const a = P(-1, y);
    const b = P(wallX(y) - g, y);
    const c = P(Math.min(1, wallX(y) + g), y);
    const d = P(1, y);
    grid += `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}M${c[0].toFixed(1)},${c[1].toFixed(1)}L${d[0].toFixed(1)},${d[1].toFixed(1)}`;
    const x = -1 + (2 * i) / n;
    // vertical grid lines, broken where the slit crosses
    const seg2: [number, number][] = [];
    for (let k = 0; k <= N; k++) {
      const yy = -1 + (2 * k) / N;
      const inSlit = Math.abs(x - wallX(yy)) < g;
      if (!inSlit) seg2.push(P(x, yy));
      if ((inSlit || k === N) && seg2.length) {
        if (seg2.length > 1) grid += pathOf(seg2);
        seg2.length = 0;
      }
    }
  }
  return { left: leftPts, right, grid };
}

export function Render({ s }: { s: SceneState }) {
  const g = scene;
  const t = s.get(g.life);
  const ST = s.get(g.st);
  const flat = s.get(g.flat);
  const KV: View = { cx: ST.cx, cy: ST.cy, s: ST.s, yaw: ST.yaw + 0.1 * Math.sin(t * 0.18) * (1 - flat), pitch: ST.pitch };
  const P3 = (x: number, y: number, z: number): [number, number] => {
    const r = project(KV, x, y, z);
    return [r[0], r[1]];
  };
  const stackIn = s.get(g.stackIn);
  const merge = smooth(s.get(g.merge));
  const slide = s.get(g.slide);
  const slit = s.get(g.slit);
  const wall = s.get(g.wall) * (1 - flat);
  const walkT = s.get(g.walkT);
  const race = s.get(g.race);
  const leak = s.get(g.leak);
  const zOf = (i: number) => lerp(SHEET_Z[i], SHEET_Z[1], Math.max(merge, smooth(flat)));
  const planeZ = PLANE_Z;

  // marker on the target plane
  const mk: [number, number] = [lerp(MARK_A[0], MARK_W[0], walkT), lerp(MARK_A[1], MARK_W[1], walkT)];
  // the three preimages above it: two drift toward the edge as their roots near s = 0, then race off
  const roots = rootsAt(SROOTS, walkT);
  const escape = (i: number) => {
    if (i === SURVIVOR) return 0;
    const r = Math.hypot(roots[i][0], roots[i][1]);
    const near = Math.min(0.4, 0.08 / Math.max(r, 0.2));
    return near * walkT + 2.2 * smooth(race);
  };
  // sheet assignment: survivor on the top sheet
  const sheetOf = (i: number) => (i === SURVIVOR ? 2 : i === (SURVIVOR + 1) % 3 ? 0 : 1);

  const wallPts = (z: number, upto = 1): [number, number][] => {
    const out: [number, number][] = [];
    for (let k = 0; k <= 24 * upto; k++) {
      const y = -1 + (2 * k) / 24;
      out.push(P3(wallX(y), y, z));
    }
    return out;
  };
  const quartic = s.get(g.quartic);
  const curtainTop = lerp(0.2, 1.05, quartic);

  const c3now = c3(...walk(walkT));
  const splane = s.get(g.splane);
  const loopP = s.get(g.loop);

  // ---- list layout
  const LX = 700;

  return (
    <Camera {...s.get(g.cam)}>
      <defs>
        <radialGradient id="jacobian-conjecture-5-amber">
          <stop offset="0" stopColor={C.ring} stopOpacity={0.45} />
          <stop offset="1" stopColor={C.ring} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="jacobian-conjecture-5-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.wall} stopOpacity={0.03} />
          <stop offset="1" stopColor={C.wall} stopOpacity={0.34} />
        </linearGradient>
        <linearGradient id="jacobian-conjecture-5-card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#151d2c" />
          <stop offset="1" stopColor="#0d1320" />
        </linearGradient>
      </defs>

      {/* ---------------- the ghost of the glass box: the third dimension */}
      {s.get(g.ghost) > 0 && (
        <GlassBox v={{ cx: 640, cy: 300, s: 150, yaw: 0.5 + 0.1 * Math.sin(t * 0.2), pitch: 0.42 }} id="jacobian-conjecture-5-ghost" grow={s.get(g.ghost)} axisLabels={false} />
      )}

      {/* ---------------- the stack */}
      {stackIn > 0 && (
        <g opacity={stackIn}>
          <Sheet corners={[P3(-1, -1, planeZ), P3(1, -1, planeZ), P3(1, 1, planeZ), P3(-1, 1, planeZ)]} color={C.ring} fillOpacity={0.12} lines={8} opacity={1 - smooth(flat)} />
          {/* the patch: a perfect local copy on each sheet */}
          {s.get(g.patch) > 0 &&
            [planeZ, ...SHEET_Z].map((z, i) => {
              const lift = i === 0 ? 1 : smooth(clamp01(s.get(g.patch) * 1.6 - (i - 1) * 0.25));
              const zz = lerp(planeZ, z, lift);
              const ring: [number, number][] = [];
              for (let k = 0; k <= 28; k++) {
                const a = (k / 28) * 2 * Math.PI;
                ring.push(P3(-0.35 + 0.22 * Math.cos(a), 0.2 + 0.22 * Math.sin(a), zz));
              }
              return <path key={i} d={pathOf(ring, true)} fill={C.ring} fillOpacity={0.3} stroke={C.ring} strokeWidth={2.5} opacity={s.get(g.patch)} />;
            })}
          {/* the shrinking loop: simply connected */}
          {loopP > 0 && loopP < 2 && (
            (() => {
              const ph = loopP <= 1 ? loopP : loopP - 1;
              const r = 0.42 * (1 - smooth(clamp01((ph - 0.3) / 0.7)));
              const ptsL: [number, number][] = [];
              for (let k = 0; k <= 40 * clamp01(ph * 3.3); k++) {
                const a = (k / 40) * 2 * Math.PI;
                ptsL.push(P3(-0.45 + r * Math.cos(a), -0.35 + r * Math.sin(a), planeZ));
              }
              const c = P3(-0.45, -0.35, planeZ);
              return (
                <g>
                  <path d={pathOf(ptsL)} fill="none" stroke={C.white} strokeWidth={3.5} />
                  <circle cx={c[0]} cy={c[1]} r={5} fill={C.white} opacity={seg(ph, 0.8, 1)} />
                </g>
              );
            })()
          )}
          {/* the wall */}
          {wall > 0 && (
            <g>
              <path d={`${pathOf(wallPts(planeZ, wall))} L ${wallPts(curtainTop, wall).reverse().map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' L ')} Z`} fill="url(#jacobian-conjecture-5-wall)" />
              <path d={pathOf(wallPts(planeZ, wall))} fill="none" stroke={C.wall} strokeWidth={4} strokeLinecap="round" />
              {quartic > 0 && <path d={pathOf(wallPts(curtainTop, wall))} fill="none" stroke={C.wall} strokeOpacity={0.6 * quartic} strokeWidth={2} />}
            </g>
          )}
          {/* the marker */}
          {s.get(g.marker) > 0 && (
            <g opacity={s.get(g.marker)}>
              <circle cx={P3(mk[0], mk[1], planeZ)[0]} cy={P3(mk[0], mk[1], planeZ)[1]} r={9} fill={C.ring} />
              <circle cx={P3(mk[0], mk[1], planeZ)[0]} cy={P3(mk[0], mk[1], planeZ)[1]} r={17} fill="none" stroke={C.ring} strokeWidth={2.5} />
            </g>
          )}
          {/* the sheets */}
          {SHEET_Z.map((_, i) => {
            const z = zOf(i);
            const dx = i === 1 ? 0.18 * smooth(slide) : 0;
            const P = (x: number, y: number) => P3(x + dx, y, z);
            const g2 = i < 2 ? 0.1 * smooth(slit) : 0;
            if (g2 > 0.001) {
              const sp = slitSheet(P, g2);
              return (
                <g key={i}>
                  <path d={pathOf(sp.left, true)} fill={C.grid} fillOpacity={0.11} stroke={C.grid} strokeOpacity={0.8} strokeWidth={2} />
                  <path d={pathOf(sp.right, true)} fill={C.grid} fillOpacity={0.11} stroke={C.grid} strokeOpacity={0.8} strokeWidth={2} />
                  <path d={sp.grid} fill="none" stroke={C.grid} strokeOpacity={0.3} strokeWidth={1} />
                  {/* the slit's edges glow */}
                  <path d={pathOf(Array.from({ length: 17 }, (_, k) => P(wallX(-1 + k / 8) - g2, -1 + k / 8)))} fill="none" stroke={C.wall} strokeOpacity={0.8 * slit} strokeWidth={2.5} />
                  <path d={pathOf(Array.from({ length: 17 }, (_, k) => P(Math.min(1, wallX(-1 + k / 8) + g2), -1 + k / 8)))} fill="none" stroke={C.wall} strokeOpacity={0.8 * slit} strokeWidth={2.5} />
                </g>
              );
            }
            return <Sheet key={i} corners={[P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)]} color={C.grid} fillOpacity={0.1 + 0.03 * i} lines={8} edge={0.8 + 0.2 * s.get(g.cover)} />;
          })}
          {/* leaking drops at the slit */}
          {leak > 0 &&
            [0, 1].flatMap((i) =>
              [0.2, 0.45, 0.7, 0.92].map((u, k) => {
                const ph = (leak * 20 + k * 0.27 + i * 0.4) % 1;
                const y = -1 + 2 * u;
                const a = P3(wallX(y), y, zOf(i));
                const b = P3(wallX(y) + 0.9, y + 0.35, zOf(i) + 0.4);
                return <circle key={`${i}${k}`} cx={lerp(a[0], b[0], ph)} cy={lerp(a[1], b[1], ph)} r={5 * (1 - ph * 0.5)} fill={C.wall} opacity={(1 - ph) * Math.min(1, leak * 40)} />;
              }),
            )}
          {/* the three preimages above the marker */}
          {s.get(g.marker) > 0 &&
            [0, 1, 2].map((i) => {
              const sh = sheetOf(i);
              const e = escape(i);
              const x = mk[0] + e;
              const y = mk[1] + e * 0.3;
              const [px, py] = P3(x, y, zOf(sh));
              const off = clamp01((x - 1.05) / 0.5);
              const col = i === SURVIVOR ? C.right : C.wall;
              return <Dot key={i} x={px} y={py} color={walkT > 0.02 ? col : C.white} r={9} opacity={s.get(g.marker) * (1 - off)} />;
            })}
          {/* labels on the stack */}
          <Label x={P3(1, -1, SHEET_Z[2])[0] + 30} y={P3(1, -1, SHEET_Z[2])[1] + 10} size={28} color={C.white} anchor="start" opacity={s.get(g.threeLbl)}>
            3 sheets over most targets
          </Label>
          {s.get(g.patch) > 0 && (
            <Label x={P3(-1, 1, SHEET_Z[2])[0] - 20} y={P3(-1, 1, SHEET_Z[2])[1] - 40} size={26} color={C.ring} anchor="start" opacity={seg(s.get(g.patch), 0.5, 1)}>
              local isomorphism = a perfect local copy
            </Label>
          )}
          {s.get(g.cover) > 0 && (
            <g opacity={s.get(g.cover)}>
              {(() => {
                const a = P3(-1, -1, SHEET_Z[2]);
                const b = P3(-1, -1, SHEET_Z[0]);
                return (
                  <>
                    <path d={`M${a[0] - 16},${a[1]} l -12,0 L ${b[0] - 28},${b[1]} l 12,0`} fill="none" stroke={C.white} strokeWidth={3} />
                    <Label x={b[0] - 44} y={(a[1] + b[1]) / 2 + 10} size={30} weight={600} color={C.white} anchor="end">
                      a covering
                    </Label>
                  </>
                );
              })()}
            </g>
          )}
          {s.get(g.strike3) > 0 && (
            <g>
              <Label x={P3(1, -1, SHEET_Z[1])[0] + 70} y={P3(1, -1, SHEET_Z[1])[1] + 120} size={96} weight={700} family={FONT.mono} color={C.white}>
                3
              </Label>
              <Strike x1={P3(1, -1, SHEET_Z[1])[0] + 30} y1={P3(1, -1, SHEET_Z[1])[1] + 100} x2={P3(1, -1, SHEET_Z[1])[0] + 110} y2={P3(1, -1, SHEET_Z[1])[1] + 50} p={s.get(g.strike3)} />
            </g>
          )}
          {s.get(g.c3Lbl) > 0 && (
            <Label x={P3(-1, -1, planeZ)[0] + 10} y={P3(-1, -1, planeZ)[1] + 56} size={28} color={C.white} anchor="start" opacity={s.get(g.c3Lbl)}>
              C³: every loop shrinks to a point
            </Label>
          )}
          {s.get(g.tgtLbl) > 0 && (
            <Label x={P3(mk[0], mk[1], planeZ)[0] + 24} y={P3(mk[0], mk[1], planeZ)[1] + 46} size={28} family={FONT.mono} color={C.ring} anchor="start" opacity={s.get(g.tgtLbl)}>
              target (−16/27, 0, 1)
            </Label>
          )}
          {s.get(g.survivor) > 0 &&
            (() => {
              const [px, py] = P3(mk[0], mk[1], zOf(2));
              return (
                <g opacity={s.get(g.survivor)}>
                  <Label x={px + 22} y={py - 22} size={24} color={C.right} anchor="start">
                    one preimage:
                  </Label>
                  <Label x={px + 22} y={py + 12} size={32} weight={700} family={FONT.mono} color={C.right} anchor="start" opacity={s.get(g.survNum)}>
                    (1/2, −8/3, 16)
                  </Label>
                </g>
              );
            })()}
          {quartic > 0.5 && (
            <Label x={P3(wallX(1), 1, curtainTop)[0] + 20} y={P3(wallX(1), 1, curtainTop)[1] - 12} size={28} color={C.wall} anchor="start" opacity={clamp01((quartic - 0.4) * 2)}>
              c₃(v) = 0: a quartic surface
            </Label>
          )}
          {s.get(g.notProper) > 0 && (
            <g opacity={s.get(g.notProper)}>
              <Label x={70} y={170} size={32} weight={700} color={C.wall} anchor="start">
                not proper:
              </Label>
              <Label x={70} y={212} size={28} color={C.wall} anchor="start">
                points leak to ∞
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the det badge: what calculus guarantees */}
      <DetBadge x={150} y={90} opacity={s.get(g.det)} />

      {/* the iron rule */}
      {s.get(g.plaque) > 0 && (
        <g opacity={s.get(g.plaque)}>
          <rect x={60} y={150} width={290} height={110} rx={14} fill="#0b111c" fillOpacity={0.85} stroke={C.white} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={205} y={196} size={28} color={C.white}>
            a connected cover
          </Label>
          <Label x={205} y={234} size={28} weight={700} color={C.white}>
            has 1 sheet
          </Label>
        </g>
      )}
      {s.get(g.plaque2) > 0 && (
        <g opacity={clamp01(s.get(g.plaque2))}>
          <rect x={60} y={150} width={300} height={150} rx={14} fill="#0b111c" fillOpacity={0.85} stroke={C.white} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={210} y={194} size={26} color={C.white}>
            the rule needs
          </Label>
          <Label x={210} y={230} size={28} weight={700} color={C.ring} opacity={clamp01(s.get(g.plaque2) - 1)}>
            sheets that stay
          </Label>
          <Label x={210} y={276} size={24} color={C.wall} opacity={clamp01(s.get(g.plaque2) - 2)}>
            here they leak to infinity
          </Label>
        </g>
      )}

      {/* the edge of the picture */}
      {s.get(g.border) > 0 && (
        <g>
          <rect x={290} y={96} width={700} height={452} rx={22} fill="none" stroke={C.white} strokeOpacity={0.85} strokeWidth={4} pathLength={1} strokeDasharray={`${s.get(g.border)} 1`} />
          <Label x={640} y={80} size={28} color={C.white} opacity={s.get(g.bet)}>
            the real bet: sheets never slip out the side
          </Label>
        </g>
      )}

      {/* ---------------- the s-plane */}
      {splane > 0 && (
        <g opacity={splane}>
          {[1, 2, 3].map((r) => (
            <circle key={r} cx={SP.x} cy={SP.y} r={r * SP.unit} fill="none" stroke={C.grid} strokeOpacity={0.25} strokeWidth={1.3} />
          ))}
          <line x1={SP.x - 230} y1={SP.y} x2={SP.x + 230} y2={SP.y} stroke={C.grid} strokeOpacity={0.5} strokeWidth={1.5} />
          <line x1={SP.x} y1={SP.y - 200} x2={SP.x} y2={SP.y + 200} stroke={C.grid} strokeOpacity={0.5} strokeWidth={1.5} />
          <Label x={SP.x - 220} y={SP.y - 172} size={34} family={FONT.mono} weight={700} color={C.glass} anchor="start">
            s = 1/x
          </Label>
          {/* trails */}
          {[0, 1, 2].map((i) => {
            const tr: [number, number][] = [];
            for (let k = 0; k <= 40; k++) {
              const r = rootsAt(SROOTS, (walkT * k) / 40)[i];
              tr.push([SP.x + r[0] * SP.unit, SP.y - r[1] * SP.unit]);
            }
            return <path key={i} d={pathOf(tr)} fill="none" stroke={i === SURVIVOR ? C.right : C.wall} strokeOpacity={0.55} strokeWidth={3} />;
          })}
          {roots.map((r, i) => (
            <Dot key={i} x={SP.x + r[0] * SP.unit} y={SP.y - r[1] * SP.unit} color={i === SURVIVOR ? C.right : C.wall} r={10} />
          ))}
          <circle cx={SP.x} cy={SP.y} r={14 + 6 * walkT} fill="none" stroke={C.white} strokeWidth={2.5} strokeDasharray="4 4" />
          <Label x={SP.x - 20} y={SP.y + 52} size={26} color={C.white} anchor="end">
            s = 0 means x = ∞
          </Label>
          <Label x={SP.x + 230} y={SP.y + 176} size={44} family={FONT.mono} weight={700} color={C.wall} anchor="end">
            {`c₃ = ${(Math.round(Math.max(0, c3now) * 10) / 10).toFixed(1)}`}
          </Label>
          <Label x={SP.x + 230} y={SP.y + 210} size={22} color={C.muted} anchor="end">
            c₃: 29 → 0 · an example: from (−1, 1, 1)
          </Label>
        </g>
      )}

      {/* ---------------- the year bar */}
      <YearBar x={870} y={520} w={320} fill={s.get(g.yearFill)} opacity={s.get(g.year)} />

      {/* ---------------- the damage list */}
      {s.get(g.list) > 0 && (
        <g opacity={s.get(g.list)}>
          <Label x={LX} y={110} size={26} color={C.muted} anchor="start" opacity={s.get(g.listHead)}>
            the damage list
          </Label>
          <Label x={LX} y={160} size={36} weight={600} color={C.white} anchor="start">
            Keller's conjecture
          </Label>
          <Strike x1={LX - 6} y1={148} x2={LX + 330} y2={148} p={s.get(g.k1)} />
          <Label x={LX} y={202} size={28} color={C.wall} anchor="start" opacity={s.get(g.kDims)}>
            false for n = 3, 4, 5, …
          </Label>
          <Label x={LX} y={242} size={24} family={FONT.mono} color={C.muted} anchor="start" opacity={s.get(g.pad)}>
            pad: (F₁, F₂, F₃, x₄, x₅, …)
          </Label>
          <Label x={LX} y={312} size={36} weight={600} color={C.white} anchor="start" opacity={s.get(g.s16)}>
            Smale 16
          </Label>
          <Strike x1={LX - 6} y1={300} x2={LX + 160} y2={300} p={s.get(g.s16x)} />
          <Label x={LX + 175} y={312} size={28} color={C.wall} anchor="start" opacity={s.get(g.s16x)}>
            : no for n ≥ 3
          </Label>
          <Label x={LX} y={392} size={32} weight={600} color={C.white} anchor="start" opacity={s.get(g.dix)}>
            Dixmier, n = 3
          </Label>
          <Strike x1={LX - 6} y1={381} x2={LX + 236} y2={381} p={s.get(g.dixX)} />
          <Label x={LX} y={430} size={22} color={C.muted} anchor="start" opacity={s.get(g.weyl)}>
            Weyl algebra: x₁–x₃ and ∂₁–∂₃
          </Label>
          {s.get(g.implies) > 0 && (
            <g opacity={clamp01(s.get(g.implies) * 2)}>
              <path
                d={`M ${LX - 20},${380} C ${LX - 90},${330} ${LX - 90},${200} ${LX - 22},${150}`}
                fill="none"
                stroke={C.ring}
                strokeWidth={3.5}
                pathLength={1}
                strokeDasharray={`${s.get(g.implies)} 1`}
              />
              <path d={`M ${LX - 22},${150} l -14,2 M ${LX - 22},${150} l -6,13`} stroke={C.ring} strokeWidth={3.5} strokeLinecap="round" opacity={seg(s.get(g.implies), 0.8, 1)} />
              <Label x={LX + 256} y={392} size={30} weight={700} color={C.ring} anchor="start">
                ⇒ Keller
              </Label>
            </g>
          )}
        </g>
      )}

      {/* ---------------- the plane: still open */}
      {s.get(g.ask) > 0 && (
        <g opacity={s.get(g.ask)}>
          <Label x={640} y={340} size={140} weight={700} color={C.white}>
            ?
          </Label>
        </g>
      )}
      {s.get(g.open) > 0 && (
        <Label x={640} y={566} size={32} weight={600} color={C.white} opacity={s.get(g.open)}>
          n = 2: still open
        </Label>
      )}
      {s.get(g.xy) > 0 && (
        <g opacity={s.get(g.xy)}>
          <Label x={835} y={312} size={40} family={FONT.math} italic color={C.ring}>
            x
          </Label>
          <Label x={640} y={128} size={40} family={FONT.math} italic color={C.ring}>
            y
          </Label>
        </g>
      )}
      {s.get(g.slot) > 0 && (
        <g opacity={s.get(g.slot)}>
          <rect x={950} y={250} width={220} height={90} rx={12} fill="none" stroke={C.muted} strokeWidth={2.5} strokeDasharray="8 7" />
          <Label x={1060} y={374} size={24} color={C.muted}>
            no counterexample
          </Label>
        </g>
      )}
      {s.get(g.ghost) > 0 && (
        <Label x={250} y={300} size={30} weight={600} color={C.wall} opacity={s.get(g.ghost)}>
          n ≥ 3: false
        </Label>
      )}

      {/* ---------------- four stamps */}
      {[0, 1, 2, 3].map((i) => {
        const p = s.get(g.stamps[i]);
        if (p <= 0) return null;
        const cx = 220 + i * 280;
        const lbl = ['det = −2', '3 points → 1 image', '2 surfaces → 1 plane', 'escape to ∞'][i];
        const col = [C.white, C.ring, C.pPlus, C.wall][i];
        const rise = (1 - smooth(p)) * 30;
        return (
          <g key={i} opacity={clamp01(p * 1.5)} transform={`translate(0, ${rise})`}>
            {/* each stamp pulls up its piece of the picture */}
            {i === 0 && (
              <g>
                {[0, 1, 2].map((r) =>
                  [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={cx - 66 + c * 46} y={210 + r * 46} width={40} height={40} rx={6} fill={C.gridDeep} fillOpacity={0.6} stroke={C.grid} strokeWidth={1.5} />),
                )}
                <Label x={cx} y={190} size={44} weight={700} family={FONT.mono} color={C.white}>
                  −2
                </Label>
              </g>
            )}
            {i === 1 && (
              <g>
                {[0, 1, 2].map((k) => {
                  const a: [number, number] = [cx - 80, 200 + k * 60];
                  const b: [number, number] = [cx + 70, 260];
                  return (
                    <g key={k}>
                      <path d={`M${a[0]},${a[1]} Q ${cx},${a[1] - 30} ${b[0]},${b[1]}`} fill="none" stroke={VISITOR[k]} strokeWidth={3} />
                      <Dot x={a[0]} y={a[1]} color={VISITOR[k]} r={9} />
                    </g>
                  );
                })}
                <Ring x={cx + 70} y={260} r={16} />
              </g>
            )}
            {i === 2 && (
              <g>
                <polygon points={`${cx - 90},${330} ${cx + 50},${330} ${cx + 90},${290} ${cx - 50},${290}`} fill={C.ring} fillOpacity={0.15} stroke={C.ring} strokeWidth={2} />
                <polygon points={`${cx - 70},${250} ${cx - 10},${250} ${cx + 10},${220} ${cx - 50},${220}`} fill={C.p0} fillOpacity={0.3} stroke={C.p0} strokeWidth={2} />
                <path d={`M ${cx + 10},${255} q 30,-50 70,-30 q -20,20 -50,40 Z`} fill={C.pPlus} fillOpacity={0.3} stroke={C.pPlus} strokeWidth={2} />
                <path d={`M ${cx - 30},${262} L ${cx - 30},${296} M ${cx + 40},${258} L ${cx + 30},${296}`} stroke={C.muted} strokeWidth={2.5} strokeDasharray="4 5" />
              </g>
            )}
            {i === 3 && (
              <g>
                {[0, 1, 2].map((k) => {
                  const off = k < 2 ? ((t * 0.5 + k * 0.4) % 1) * 60 : 0;
                  return (
                    <polygon
                      key={k}
                      points={`${cx - 80 + off},${310 - k * 40} ${cx + 40 + off},${310 - k * 40} ${cx + 80 + off},${280 - k * 40} ${cx - 40 + off},${280 - k * 40}`}
                      fill={C.grid}
                      fillOpacity={0.15}
                      stroke={k < 2 ? C.wall : C.grid}
                      strokeWidth={2}
                      opacity={k < 2 ? 1 - off / 70 : 1}
                    />
                  );
                })}
              </g>
            )}
            <rect x={cx - 130} y={412} width={260} height={60} rx={14} fill="#0b111c" fillOpacity={0.9} stroke={col} strokeOpacity={0.85} strokeWidth={2} />
            <text x={cx} y={452} fill={col} fontFamily={FONT.ui} fontSize={23} fontWeight={700} textAnchor="middle">
              {lbl}
            </text>
          </g>
        );
      })}

      {/* ---------------- the post */}
      {s.get(g.books) > 0 && s.get(g.books) < 2 && (
        <g opacity={s.get(g.books) <= 1 ? s.get(g.books) : 2 - s.get(g.books)}>
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={140 + (k % 2) * 12} y={470 - k * 44} width={220} height={38} rx={5} fill={['#7c5c3b', '#5b6b85', '#6b4f7a', '#3f6b5c', '#7a5050'][k]} stroke="#000" strokeOpacity={0.3} />
          ))}
          <Label x={260} y={140} size={28} color={C.muted}>
            a treatise
          </Label>
        </g>
      )}
      {s.get(g.card) > 0 &&
        (() => {
          const c = smooth(s.get(g.card));
          const small = smooth(s.get(g.cardSmall));
          const w = lerp(720, 820, small);
          const h = lerp(300, 74, small);
          const cx = 640 + (1 - c) * 700;
          const cy = lerp(300, 520, small);
          const ck = s.get(g.checks);
          const lines = ['(1 + xy)³·z + y²(1 + xy)(4 + 3xy)', 'y + 3x(1 + xy)²·z + 3xy²(4 + 3xy)', '2x − 3x²y − x³z'];
          const bright = s.get(g.books) > 1 ? 1 : 0.92;
          return (
            <g opacity={c * bright}>
              <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={20} fill="url(#jacobian-conjecture-5-card)" stroke={C.white} strokeOpacity={0.35 + 0.4 * (s.get(g.books) > 1 ? 1 : 0)} strokeWidth={2} />
              {small < 0.5 ? (
                <g opacity={1 - small * 2}>
                  <circle cx={cx - w / 2 + 44} cy={cy - h / 2 + 46} r={18} fill={C.gridDeep} />
                  <Label x={cx - w / 2 + 76} y={cy - h / 2 + 56} size={28} weight={600} color={C.white} anchor="start">
                    hello there the jacobian conjecture is false
                  </Label>
                  {lines.map((ln, k) => (
                    <g key={k}>
                      <Label x={cx - w / 2 + 50} y={cy - h / 2 + 130 + k * 50} size={26} family={FONT.mono} color={C.white} anchor="start">
                        {ln}
                      </Label>
                      <Check x={cx + w / 2 - 50} y={cy - h / 2 + 122 + k * 50} size={26} p={clamp01(ck * 3 - k)} />
                    </g>
                  ))}
                </g>
              ) : (
                <Label x={cx} y={cy + 10} size={26} color={C.white} opacity={small * 2 - 1}>
                  hello there the jacobian conjecture is false
                </Label>
              )}
            </g>
          );
        })()}
    </Camera>
  );
}
export const vizScene = () => scene;
