// The Harness Handbook, chapter 2: one Handbook page, opened level by level. An L1 block grows into an L2 stage card,
// one of its units grows into an L3 card with anchors to code lines; then a question finds its way down the page.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER, AMBER_LIT, DIM, Field, FieldDefs, GREEN, GREY, Label, Page, ROSE, SKY, SKY_LIT, SOFT, Tag, WHITE, clamp01,
  hash, lerp, mono, pageBands, projector, smooth, stag, tileAt, tileFill,
} from './cast';
import type { Pt, Rect, TileLook, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'dp-harness-handbook-2';
const D = voice.duration;

// ── layouts ────────────────────────────────────────────────────────────────
const PAGE0: Rect = { x: 340, y: 56, w: 600, h: 470 };
const PAGE6: Rect = { x: 170, y: 50, w: 500, h: 360 };
const BIG1: Rect = { x: 70, y: 112, w: 1140, h: 380 };
const BIG2: Rect = { x: 300, y: 150, w: 680, h: 330 };
const BIG3: Rect = { x: 80, y: 66, w: 480, h: 470 };
const DEP: Rect = { x: 1040, y: 56, w: 170, h: 84 };
const FLOOR0: View = { cx: 640, cy: 612, s: 1.0, elev: 20, yaw: 0 };
const FLOOR6: View = { cx: 420, cy: 566, s: 0.95, elev: 30, yaw: 0 };
/** floor tiles the L3 band is anchored to; the second one is where the question's path lands */
const ANCHOR_TILES: Pt[] = [
  [10, 2],
  [13, 4],
  [16, 1],
  [19, 3],
];
const PATH_TILE = 1;
const SNAPPED = 3;
const CODE = [
  { path: 'tools/file_ops.py · L32–78', y: 150 },
  { path: 'policy/permissions.py · L15–66', y: 282 },
  { path: 'runtime/sandbox.py · L40–112', y: 414 },
];
const CODE_X = 650;

const lr = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
const lv = (a: View, b: View, u: number): View => ({ cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), s: lerp(a.s, b.s, u), elev: lerp(a.elev, b.elev, u), yaw: lerp(a.yaw, b.yaw, u) });

// where things sit inside each level, in proportion to its rectangle
const blockRect = (R: Rect, i: number): Rect => {
  const bw = R.w * 0.128;
  const x0 = R.x + R.w * 0.11;
  const gap = (R.w * 0.85 - 5 * bw) / 4;
  return { x: x0 + i * (bw + gap), y: R.y + R.h * 0.4, w: bw, h: R.h * 0.3 };
};
const unitRect = (R: Rect, i: number): Rect => {
  const uw = R.w * 0.23;
  const x0 = R.x + R.w * 0.12;
  const gap = (R.w * 0.82 - 3 * uw) / 2;
  return { x: x0 + i * (uw + gap), y: R.y + R.h * 0.33, w: uw, h: R.h * 0.4 };
};
const stepRect = (R: Rect, i: number): Rect => ({ x: R.x + R.w * 0.09, y: R.y + R.h * (0.31 + i * 0.22), w: R.w * 0.42, h: R.h * 0.12 });
const branchRect = (R: Rect): Rect => ({ x: R.x + R.w * 0.58, y: R.y + R.h * 0.75, w: R.w * 0.37, h: R.h * 0.12 });
const chipRect = (R: Rect): Rect => ({ x: R.x + R.w * 0.58, y: R.y + R.h * 0.53, w: R.w * 0.37, h: R.h * 0.1 });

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

  // 0 — the page, tied to the code under it; three levels of zoom
  const pageIn = tl.channel('pageIn', 0);
  tl.tween(pageIn, 1, { at: 0, dur: 0.8, ease: ease.enter });
  const pageOp = tl.channel('pageOp', 1);
  const titleOp = tl.channel('titleOp', 0);
  tl.tween(titleOp, 1, { at: voice.on(0, 'Handbook') - 0.1, dur: 0.5, ease: ease.enter });
  const split = tl.channel('split', 0.4);
  tl.tween(split, 1, { at: voice.on(0, 'three') - 0.05, dur: 0.9, ease: ease.move });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: voice.on(0, 'three'), dur: 1.3, ease: ease.linear });
  tl.tween(names, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.move });
  const tie = tl.channel('tie', 0);
  tl.tween(tie, 1, { at: voice.on(0, 'structured') - 0.05, dur: 1.4, ease: ease.draw });
  const floorOp = tl.channel('floorOp', 0);
  tl.tween(floorOp, 1, { at: 0.1, dur: 0.8, ease: ease.enter });

  // 1 — progressive disclosure: a depth gauge, shallow to deep, then back up to where the question needs
  const L1END = voice.end(1) + 0.3;
  const gauge = vis('gauge', voice.on(1, 'progressive') - 0.05, L1END, 0.6, 0.5);
  const mk = tl.channel('mk', 0);
  tl.tween(mk, 1, { at: voice.on(1, 'shallow') - 0.05, dur: voice.after(1, 'deep') - voice.on(1, 'shallow') + 0.2, ease: ease.move });
  tl.tween(mk, 0.5, { at: voice.on(1, 'question') - 0.1, dur: 0.9, ease: ease.move });
  const gaugeLit = vis('gaugeLit', voice.on(1, 'shallow') - 0.3, L1END, 0.3, 0.5);
  const qcard = vis('qcard', voice.on(1, 'question'), L1END, 0.5, 0.5, ease.pop);

  // 2 — level one opens out of the page
  const t2 = voice.at(2) - 0.05;
  tl.tween(pageOp, 0, { at: t2, dur: 0.8, ease: ease.move });
  tl.tween(floorOp, 0, { at: t2, dur: 0.8, ease: ease.move });
  tl.tween(tie, 0, { at: t2, dur: 0.6, ease: ease.move });
  const open1 = tl.channel('open1', 0);
  tl.tween(open1, 1, { at: t2, dur: 1.3, ease: ease.move });
  const head1 = vis('head1', t2 + 0.7, voice.at(3) + 0.1, 0.5, 0.5);
  const L2END = voice.at(3);
  const arch = vis('arch', voice.on(2, 'architecture') - 0.1, L2END, 0.5, 0.5);
  const exec = vis('exec', voice.on(2, 'execution') - 0.05, L2END, 0.9, 0.5, ease.draw);
  const loop = vis('loop', voice.on(2, 'state') - 0.05, L2END, 1.1, 0.5, ease.draw);

  // 3 — drop to level two: the middle block grows into a stage card
  const l1Op = tl.channel('l1Op', 1);
  tl.tween(l1Op, 0, { at: voice.at(3), dur: 0.7, ease: ease.move });
  const open2 = tl.channel('open2', 0);
  tl.tween(open2, 1, { at: voice.at(3), dur: 1.3, ease: ease.move });
  const l2Op = tl.channel('l2Op', 0);
  tl.set(l2Op, 1, voice.at(3));
  const depMove = tl.channel('depMove', 0);
  tl.tween(depMove, 1, { at: voice.on(3, 'depends') - 0.15, dur: 0.7, ease: ease.move });
  const L3END = voice.at(4) + 0.1;
  const head2 = vis('head2', voice.at(3) + 1.0, L3END, 0.5, 0.5);
  const units = tl.channel('units', 0);
  tl.tween(units, 1, { at: voice.on(3, 'units') - 0.15, dur: 0.9, ease: ease.linear });
  const role = vis('role', voice.on(3, 'role') - 0.05, L3END, 0.5, 0.5);
  const inA = vis('inA', voice.on(3, 'inputs') - 0.05, L3END, 0.7, 0.5, ease.draw);
  const outA = vis('outA', voice.on(3, 'outputs') - 0.05, L3END, 0.7, 0.5, ease.draw);
  const dep = vis('dep', voice.on(3, 'depends') - 0.1, L3END, 0.7, 0.5, ease.draw);
  const keyState = vis('keyState', voice.after(3, 'on') + 0.1, L3END, 0.5, 0.5, ease.pop);
  const nav = vis('nav', voice.on(3, 'map') - 0.1, L3END, 0.6, 0.5);
  tl.tween(depMove, 2, { at: L3END, dur: 0.5, ease: ease.move });

  // 4 — level three: one unit opens; its logic, a state change, an exception path, anchors to code
  const open3 = tl.channel('open3', 0);
  tl.tween(open3, 1, { at: voice.on(4, 'level') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(l2Op, 0, { at: voice.on(4, 'level') - 0.05, dur: 0.6, ease: ease.move });
  const l3Op = tl.channel('l3Op', 0);
  tl.set(l3Op, 1, voice.on(4, 'level') - 0.05);
  const head3 = vis('head3', voice.on(4, 'level') + 0.9, voice.at(5) + 0.1, 0.5, 0.5);
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: voice.on(4, 'internal') - 0.1, dur: 1.0, ease: ease.linear });
  const chip = vis('chip', voice.on(4, 'state') - 0.1, voice.at(5) + 0.1, 0.4, 0.5, ease.pop);
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: voice.on(4, 'transitions'), dur: 0.5, ease: ease.move });
  const branch = vis('branch', voice.on(4, 'edge') - 0.05, voice.at(5) + 0.1, 0.8, 0.5, ease.draw);
  const code = tl.channel('code', 0);
  tl.tween(code, 1, { at: voice.on(4, 'anchors') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(code, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });

  // 5 — back to the whole page; a question goes L1 → L2 → L3 → code
  const ret = tl.channel('ret', 0);
  tl.tween(ret, 1, { at: voice.at(5), dur: 1.4, ease: ease.move });
  tl.set(open1, 0, voice.at(5) - 0.5);
  tl.tween(pageOp, 1, { at: voice.at(5) + 0.3, dur: 1.0, ease: ease.enter });
  tl.tween(l1Op, 1, { at: voice.at(5) + 0.3, dur: 1.0, ease: ease.enter });
  tl.tween(floorOp, 1, { at: voice.at(5) + 0.4, dur: 1.0, ease: ease.enter });
  tl.tween(tie, 1, { at: voice.at(5) + 0.6, dur: 1.0, ease: ease.draw });
  const L5END = voice.end(5) + 0.3;
  const levels = [
    vis('lvA', voice.on(5, 'L1') - 0.1, L5END, 0.4, 0.5),
    vis('lvB', voice.on(5, 'L2') - 0.1, L5END, 0.4, 0.5),
    vis('lvC', voice.on(5, 'L3') - 0.1, L5END, 0.4, 0.5),
  ];
  const quest = vis('quest', voice.on(5, 'navigation') - 0.1, L5END, 0.5, 0.5, ease.pop);
  const path = tl.channel('path', 0);
  tl.tween(path, 1, { at: voice.on(5, 'Read') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(path, 2, { at: voice.on(5, 'follow') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(path, 3, { at: voice.on(5, 'open') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(path, 4, { at: voice.on(5, 'open') + 0.75, dur: 0.7, ease: ease.move });
  tl.tween(path, 0, { at: L5END, dur: 0.5, ease: ease.move });
  const pathOp = vis('pathOp', voice.on(5, 'Read') - 0.1, L5END, 0.3, 0.5);
  const focus = vis('focus', voice.on(5, 'Read') - 0.05, L5END, 0.6, 0.6);
  const chips = [
    vis('chipA', voice.on(5, 'information') - 0.3, L5END, 0.5, 0.5, ease.pop),
    vis('chipB', voice.on(5, 'right level') - 0.05, L5END, 0.5, 0.5, ease.pop),
    vis('chipC', voice.on(5, 'right amount') - 0.05, L5END, 0.5, 0.5, ease.pop),
  ];
  const checkTag = vis('checkTag', voice.on(5, 'only there') + 0.2, L5END, 0.5, 0.5);

  // 6 — is it right? one anchor snaps; the questions that remain
  const move6 = tl.channel('move6', 0);
  tl.tween(move6, 1, { at: voice.at(6), dur: 1.2, ease: ease.move });
  const snap = tl.channel('snap', 0);
  tl.tween(snap, 1, { at: voice.on(6, 'wrong') - 0.1, dur: 0.8, ease: ease.move });
  const wrong = vis('wrong', voice.on(6, 'wrong'), undefined, 0.5, 0.5, ease.pop);
  const match = vis('match', voice.on(6, 'matches') - 0.05, undefined, 0.6, 0.5);
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(6, 'matches'), dur: D - voice.on(6, 'matches'), ease: ease.linear });
  const built = vis('built', voice.on(6, 'how') - 0.05, undefined, 0.5, 0.5, ease.pop);
  const worth = vis('worth', voice.on(6, 'pay') - 0.1, undefined, 0.5, 0.5, ease.pop);

  return {
    tl, life, pageIn, pageOp, titleOp, split, names, tie, floorOp, gauge, mk, gaugeLit, qcard, open1, head1, arch, exec,
    loop, l1Op, open2, l2Op, depMove, head2, units, role, inA, outA, dep, keyState, nav, open3, l3Op, head3, steps,
    chip, flip, branch, code, ret, levels, quest, path, pathOp, focus, chips, checkTag, move6, snap, wrong, match,
    pulse, built, worth,
  };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Band({ r, op = 1, lit = 1, glow = 0 }: { r: Rect; op?: number; lit?: number; glow?: number }) {
  if (op <= 0.003) return null;
  const a = 0.3 + 0.7 * lit;
  return (
    <g opacity={op}>
      {glow > 0.01 && <rect x={r.x - 8} y={r.y - 8} width={r.w + 16} height={r.h + 16} rx={14} fill={SKY} opacity={0.14 * glow} />}
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={Math.min(10, r.h * 0.12)} fill={`url(#${ID}-band)`} fillOpacity={a} stroke={glow > 0.01 ? SKY_LIT : SKY} strokeOpacity={a} strokeWidth={1.6 + glow * 1.6} />
    </g>
  );
}
/** a box with a couple of marks of text in it */
function Box({ r, lit = 1, op = 1, color = SKY, marks = 2, stroke }: { r: Rect; lit?: number; op?: number; color?: string; marks?: number; stroke?: string }) {
  if (op <= 0.003) return null;
  const a = 0.35 + 0.65 * lit;
  return (
    <g opacity={op}>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={Math.min(10, r.h * 0.16)} fill="#0c2d45" stroke={stroke ?? color} strokeOpacity={a} strokeWidth={stroke ? 3 : 1.8} />
      {Array.from({ length: marks }, (_, k) => (
        <rect key={k} x={r.x + r.w * 0.14} y={r.y + r.h * (0.3 + k * 0.24)} width={r.w * (k === 0 ? 0.62 : 0.44)} height={Math.max(2, r.h * 0.08)} rx={2} fill={color} opacity={0.5 * a} />
      ))}
    </g>
  );
}
function Arrow({ x1, y1, x2, y2, color = SKY, w = 2.5, p = 1, op = 1, dash }: { x1: number; y1: number; x2: number; y2: number; color?: string; w?: number; p?: number; op?: number; dash?: string }) {
  if (op <= 0.003 || p <= 0.001) return null;
  const ex = lerp(x1, x2, p);
  const ey = lerp(y1, y2, p);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hs = 7 + w * 2;
  return (
    <g opacity={op}>
      <line x1={x1} y1={y1} x2={ex - Math.cos(a) * hs * 0.6} y2={ey - Math.sin(a) * hs * 0.6} stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" />
      <polygon points={`${ex},${ey} ${ex - Math.cos(a - 0.45) * hs},${ey - Math.sin(a - 0.45) * hs} ${ex - Math.cos(a + 0.45) * hs},${ey - Math.sin(a + 0.45) * hs}`} fill={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const move6 = g(scene.move6);
  const PG = lr(PAGE0, PAGE6, move6);
  const pageIn = g(scene.pageIn);
  const pageOp = g(scene.pageOp) * pageIn;
  const split = g(scene.split);
  const bands = pageBands(PG.x, PG.y, PG.w, PG.h, split);
  const floorView: View = { ...lv(FLOOR0, FLOOR6, move6), yaw: -3 + (6 * life) / D };
  const FP = projector(floorView);
  const floorOp = g(scene.floorOp);

  // how lit each band is: by the depth gauge in line 1, by the question's path in line 5
  const mk = g(scene.mk);
  const gaugeLit = g(scene.gaugeLit);
  const focus = g(scene.focus);
  const pathP = g(scene.path);
  const lit = [0, 1, 2].map((i) => {
    const byGauge = clamp01((mk * 2 - i) * 3 + 1);
    return lerp(1, byGauge, gaugeLit);
  });

  const open1 = g(scene.open1);
  const open2 = g(scene.open2);
  const open3 = g(scene.open3);
  const ret = g(scene.ret);
  const l1Op = g(scene.l1Op);
  const l2Op = g(scene.l2Op);
  const l3Op = g(scene.l3Op);

  // level one: the L1 band, growing into the overview
  const R1 = lr(bands[0], BIG1, open1);
  const k1 = clamp01((R1.w / BIG1.w - 0.8) / 0.2);
  // level two, growing out of the middle block
  const R2 = lr(blockRect(BIG1, 2), BIG2, open2);
  const k2 = clamp01((R2.w / BIG2.w - 0.8) / 0.2);
  // level three, growing out of the middle unit, and later settling into the L3 band
  const R3 = ret > 0 ? lr(BIG3, bands[2], ret) : lr(unitRect(BIG2, 1), BIG3, open3);
  const k3 = clamp01((R3.w / BIG3.w - 0.8) / 0.2);

  const units = g(scene.units);
  const steps = g(scene.steps);
  const flip = g(scene.flip);
  const code = g(scene.code);

  // floor tiles and the page's anchors to them
  const tie = g(scene.tie);
  const snap = g(scene.snap);
  const pulse = g(scene.pulse);
  const tileGlow = (i: number) => (i === PATH_TILE ? clamp01(pathP - 3) * g(scene.pathOp) : 0);
  const tilePts = ANCHOR_TILES.map(([c, r]) => tileAt(FP, c, r, 0));
  const anchorTiles = new Map<number, number>(ANCHOR_TILES.map(([c, r], i) => [r * 100 + c, i]));
  const look = (c: number, r: number): TileLook | null => {
    const ai = anchorTiles.get(r * 100 + c);
    const tw = 0.18 * Math.pow(0.5 + 0.5 * Math.sin(life * 1.1 + hash(r * 30 + c + 5) * 60), 16);
    if (ai === undefined) return tw > 0.01 ? { fill: tileFill(r, tw) } : null;
    const amb = tileGlow(ai);
    const bad = ai === SNAPPED ? snap : 0;
    const base = '#3b5a78';
    return {
      fill: amb > 0 ? AMBER : bad > 0.5 ? ROSE : base,
      stroke: SKY,
      lift: 4 + 6 * amb,
      glow: Math.max(amb, bad * 0.8, tie * 0.5),
      glowColor: amb > 0 ? 'amber' : bad > 0.5 ? 'rose' : 'sky',
    };
  };


  // the question's path, in four pieces
  const QC: Pt = [196, 84];
  const b2 = blockRect(bands[0], 2);
  const u1 = unitRect(bands[1], 1);
  const P1: Pt = [b2.x + b2.w / 2, b2.y + b2.h / 2];
  const P2: Pt = [u1.x + u1.w / 2, u1.y + u1.h / 2];
  const P3: Pt = [bands[2].x + bands[2].w / 2, bands[2].y + bands[2].h * 0.55];
  const P4: Pt = tilePts[PATH_TILE];
  const route: Pt[] = [QC, P1, P2, P3, P4];
  const pathPts: Pt[] = [route[0]];
  for (let k = 0; k < 4; k++) {
    const u = clamp01(pathP - k);
    if (u <= 0) break;
    pathPts.push([lerp(route[k][0], route[k + 1][0], u), lerp(route[k][1], route[k + 1][1], u)]);
  }
  const head = pathPts[pathPts.length - 1];
  const pathOp = g(scene.pathOp);

  // dimming in line 5: everything but the path's own block, unit and L3
  const dimOther = 1 - 0.7 * focus;

  return (
    <g>
      <FieldDefs id={ID} />

      {/* the code underneath, as a floor of tiles */}
      <Field id={ID} view={floorView} look={look} op={0.75 * floorOp} floor={0.6} />
      {floorOp > 0.003 &&
        tilePts.map(([tx, ty], i) => {
          const ox = bands[2].x + bands[2].w * (0.2 + 0.2 * i);
          const oy = bands[2].y + bands[2].h;
          const isSnap = i === SNAPPED;
          const sp = isSnap ? snap : 0;
          const w = 2 + 1.5 * Math.max(0, Math.sin(pulse * 26 + i)) * (pulse > 0 ? 1 : 0);
          const op = tie * floorOp * (i === PATH_TILE ? 1 : dimOther);
          if (op <= 0.003) return null;
          if (sp > 0) {
            // snapped: two loose ends falling away from the break
            const mx = lerp(ox, tx, 0.5);
            const my = lerp(oy, ty, 0.5);
            const gap = 22 * sp;
            const col = sp > 0.3 ? ROSE : SKY;
            return (
              <g key={i} opacity={op}>
                <line x1={ox} y1={oy} x2={mx - gap * 0.7} y2={my - gap * 0.3 + 14 * sp} stroke={col} strokeWidth={3} strokeLinecap="round" />
                <line x1={tx} y1={ty} x2={mx + gap * 0.7} y2={my + gap * 0.5} stroke={col} strokeWidth={3} strokeLinecap="round" />
                <circle cx={mx} cy={my} r={6 + 30 * sp} fill="none" stroke={ROSE} strokeWidth={2.5} opacity={(1 - sp) * 0.9} />
                <circle cx={ox} cy={oy} r={5} fill={ROSE} opacity={sp} />
              </g>
            );
          }
          return (
            <g key={i} opacity={op}>
              <path d={`M${ox},${oy} L${tx},${ty}`} pathLength={1} strokeDasharray={`${tie} 1`} stroke={SKY} strokeWidth={w} />
              <circle cx={ox} cy={oy} r={4} fill={SKY_LIT} />
            </g>
          );
        })}

      {/* the page */}
      <Page id={ID} x={PG.x} y={PG.y} w={PG.w} h={PG.h} split={0} lines={false} levels={0} op={pageOp} title={g(scene.titleOp)} titleSize={32} glow={0} />
      <Band r={bands[1]} op={pageOp} lit={lit[1]} />
      <Band r={bands[2]} op={pageOp} lit={lit[2]} />
      {/* L2 band's contents: the stage's three units */}
      {pageOp > 0.003 &&
        [0, 1, 2].map((i) => (
          <Box key={i} r={unitRect(bands[1], i)} op={pageOp * (i === 1 ? 1 : dimOther)} lit={lit[1]} stroke={i === 1 && pathP >= 1.9 ? AMBER : undefined} />
        ))}
      {/* L3 band's contents before the zoom: a tiny flow */}
      {pageOp > 0.003 &&
        ret <= 0 &&
        [0, 1, 2].map((i) => <Box key={i} r={stepRect(bands[2], i)} op={pageOp} lit={lit[2]} marks={1} />)}

      {/* level one */}
      {l1Op > 0.003 && (
        <g opacity={l1Op}>
          <Band r={R1} lit={lit[0]} op={1} />
          {[0, 1, 2, 3, 4].map((i) => {
            const b = blockRect(R1, i);
            const nb = blockRect(R1, i + 1);
            const sel = i === 2 && pathP >= 0.95;
            return (
              <g key={i}>
                <Box r={b} lit={lit[0]} op={i === 2 ? 1 : dimOther} stroke={sel ? AMBER : g(scene.arch) > 0.01 ? mixStroke(g(scene.arch)) : undefined} marks={2} />
                {i < 4 && <Arrow x1={b.x + b.w + 3} y1={b.y + b.h / 2} x2={nb.x - 3} y2={b.y + b.h / 2} w={lerp(1.5, 2.5, k1)} color={SKY} op={0.75 * (i === 2 || i === 1 ? 1 : dimOther)} />}
              </g>
            );
          })}
          {/* execution model: one arrow along the row, with a pulse running along it */}
          {(() => {
            const b0 = blockRect(R1, 0);
            const b4 = blockRect(R1, 4);
            const ex = g(scene.exec);
            const y = b0.y - 34;
            const u = (life * 0.35) % 1;
            const px = lerp(b0.x, b4.x + b4.w, u);
            return (
              <g opacity={k1}>
                <Arrow x1={b0.x} y1={y} x2={b4.x + b4.w} y2={y} p={ex} w={3} color={SKY_LIT} />
                {ex >= 1 && <circle cx={px} cy={y} r={6} fill={WHITE} opacity={0.9} />}
                <Label x={(b0.x + b4.x + b4.w) / 2} y={y - 18} text="execution model" size={28} weight={700} color={SKY_LIT} opacity={clamp01(ex * 2 - 0.4)} />
                <Label x={(b0.x + b4.x + b4.w) / 2} y={b0.y + b0.h + 46} text="architecture" size={28} weight={700} color={WHITE} opacity={g(scene.arch)} />
              </g>
            );
          })()}
          {/* state flows round the whole loop */}
          {(() => {
            const b0 = blockRect(R1, 0);
            const b4 = blockRect(R1, 4);
            const lp = g(scene.loop);
            if (lp <= 0.003 || k1 <= 0) return null;
            const yb = b0.y + b0.h;
            const ly = yb + 84;
            const x0 = b4.x + b4.w / 2;
            const x1 = b0.x + b0.w / 2;
            const d = `M${x0},${yb + 4} C${x0},${ly} ${x0},${ly} ${x0 - 40},${ly} L${x1 + 40},${ly} C${x1},${ly} ${x1},${ly} ${x1},${yb + 8}`;
            const u = (life * 0.22) % 1;
            // the state dot along the same shape
            const along = (t: number): Pt => {
              const L1 = ly - yb;
              const L2 = x0 - x1;
              const tot = L1 * 2 + L2;
              const dd = t * tot;
              if (dd < L1) return [x0, yb + dd];
              if (dd < L1 + L2) return [x0 - (dd - L1), ly];
              return [x1, ly - (dd - L1 - L2)];
            };
            const [sx, sy] = along(u);
            return (
              <g opacity={k1}>
                <path d={d} pathLength={1} strokeDasharray={`${lp} 1`} fill="none" stroke={SKY} strokeWidth={2.5} strokeOpacity={0.8} />
                {lp >= 1 && <polygon points={`${x1},${yb + 4} ${x1 - 8},${yb + 18} ${x1 + 8},${yb + 18}`} fill={SKY} />}
                {lp >= 0.6 && <circle cx={sx} cy={sy} r={8} fill={AMBER_LIT} opacity={clamp01((lp - 0.6) * 3)} />}
                <Label x={(x0 + x1) / 2} y={ly + 40} text="state flow" size={28} weight={700} color={SKY_LIT} opacity={clamp01(lp * 2 - 0.5)} />
              </g>
            );
          })()}
          <Label x={R1.x + 26} y={R1.y + 46} text="level 1: overview" anchor="start" size={32} weight={800} color={SKY_LIT} opacity={g(scene.head1)} />
          <Label x={R1.x + R1.w - 26} y={R1.y + 44} text="a generic example" anchor="end" size={22} color={DIM} opacity={g(scene.head1)} />
        </g>
      )}

      {/* level two */}
      {l2Op > 0.003 && (
        <g opacity={l2Op}>
          {(() => {
            const dm = g(scene.depMove);
            const u = Math.min(1, dm);
            const R = { ...DEP, x: DEP.x + 50 * (1 - u) };
            const op = dm <= 1 ? u : 2 - dm;
            return <Box r={R} op={op} lit={0.7} marks={2} />;
          })()}
          <Band r={R2} op={1} glow={g(scene.nav)} />
          {[0, 1, 2].map((i) => {
            const u = stag(units, i, 3, 1);
            if (u <= 0) return null;
            const r = unitRect(R2, i);
            const sc = lerp(0.6, 1, smooth(u));
            const rr = { x: r.x + (r.w * (1 - sc)) / 2, y: r.y + (r.h * (1 - sc)) / 2, w: r.w * sc, h: r.h * sc };
            return (
              <g key={i}>
                <Box r={rr} op={u} marks={3} />
                <rect x={rr.x + rr.w * 0.14} y={rr.y + rr.h * 0.12} width={rr.w * 0.5} height={rr.h * 0.1} rx={3} fill={AMBER_LIT} opacity={g(scene.role) * u} />
              </g>
            );
          })}
          <Label x={unitRect(R2, 0).x + 6} y={unitRect(R2, 0).y - 14} text="role" anchor="start" size={26} weight={700} color={AMBER_LIT} opacity={g(scene.role) * k2} />
          <Label x={R2.x + 24} y={R2.y + 46} text="level 2: one stage" anchor="start" size={32} weight={800} color={SKY_LIT} opacity={g(scene.head2)} />
          {k2 > 0 && (
            <g opacity={k2}>
              <Arrow x1={120} y1={R2.y + R2.h * 0.53} x2={R2.x - 6} y2={R2.y + R2.h * 0.53} p={g(scene.inA)} w={3} color={WHITE} />
              <Label x={170} y={R2.y + R2.h * 0.53 - 18} text="in" size={30} weight={700} color={WHITE} opacity={g(scene.inA)} />
              <Arrow x1={R2.x + R2.w + 6} y1={R2.y + R2.h * 0.53} x2={1180} y2={R2.y + R2.h * 0.53} p={g(scene.outA)} w={3} color={WHITE} />
              <Label x={1110} y={R2.y + R2.h * 0.53 - 18} text="out" size={30} weight={700} color={WHITE} opacity={g(scene.outA)} />
              <Arrow x1={R2.x + R2.w - 60} y1={R2.y - 6} x2={DEP.x - 8} y2={DEP.y + DEP.h * 0.6} p={g(scene.dep)} w={2.5} color={SOFT} dash="7 6" />
              <Label x={DEP.x - 16} y={DEP.y + 22} text="depends on" anchor="end" size={26} weight={700} color={SOFT} opacity={g(scene.dep)} />
              <Tag x={R2.x + R2.w / 2} y={R2.y + R2.h * 0.87} text="key state" color={SKY_LIT} size={24} opacity={g(scene.keyState)} />
            </g>
          )}
        </g>
      )}

      {/* level three */}
      {l3Op > 0.003 && (
        <g opacity={l3Op}>
          <Band r={R3} op={1} lit={ret > 0 ? lit[2] : 1} />
          {[0, 1, 2].map((i) => {
            const u = ret > 0 ? 1 : stag(steps, i, 3, 1);
            const r = stepRect(R3, i);
            const nr = stepRect(R3, i + 1);
            return (
              <g key={i}>
                <Box r={r} op={lerp(0.35, 1, u)} marks={k3 > 0.5 ? 0 : 1} />
                {i < 2 && <Arrow x1={r.x + r.w / 2} y1={r.y + r.h + 3} x2={r.x + r.w / 2} y2={nr.y - 3} w={lerp(1.5, 2.5, k3)} p={u} color={SKY} />}
                <Label x={r.x + r.w / 2} y={r.y + r.h / 2 + 9} text={['request', 'confirm?', 'delete'][i]} size={26} weight={700} color={WHITE} opacity={u * k3} halo={false} />
              </g>
            );
          })}
          {(() => {
            const c = chipRect(R3);
            const s2 = stepRect(R3, 1);
            const op = g(scene.chip) * k3;
            if (op <= 0.003) return null;
            const col = flip > 0.5 ? GREEN : GREY;
            return (
              <g opacity={op}>
                <line x1={s2.x + s2.w + 4} y1={s2.y + s2.h / 2} x2={c.x - 4} y2={c.y + c.h / 2} stroke={SOFT} strokeWidth={2} strokeDasharray="4 5" />
                <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={c.h / 2} fill="#0b1220" stroke={col} strokeWidth={2.5} />
                <Label x={c.x + c.w / 2} y={c.y + c.h / 2 + 8} text={flip > 0.5 ? 'confirmed' : 'waiting'} size={24} weight={700} color={col} halo={false} opacity={Math.abs(flip - 0.5) * 2} />
              </g>
            );
          })()}
          {(() => {
            const b = branchRect(R3);
            const s2 = stepRect(R3, 1);
            const p = g(scene.branch);
            if (p <= 0.003 || k3 <= 0) return null;
            const x0 = s2.x + s2.w;
            const y0 = s2.y + s2.h * 0.8;
            const d = `M${x0},${y0} C${x0 + 40},${y0} ${b.x + b.w * 0.3},${b.y - 30} ${b.x + b.w * 0.3},${b.y}`;
            return (
              <g opacity={k3}>
                <path d={d} pathLength={1} strokeDasharray={`${p} 1`} fill="none" stroke={ROSE} strokeWidth={3} />
                <g opacity={clamp01(p * 2 - 1)}>
                  <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={10} fill="#2a0f18" stroke={ROSE} strokeWidth={2.5} />
                  <Label x={b.x + b.w / 2} y={b.y + b.h / 2 + 8} text="exception path" size={22} weight={700} color={ROSE} halo={false} />
                </g>
              </g>
            );
          })()}
          <Label x={R3.x + 24} y={R3.y + 46} text="level 3: one unit" anchor="start" size={32} weight={800} color={SKY_LIT} opacity={g(scene.head3)} />
          <Label x={R3.x + 24} y={R3.y + 82} text="example: delete a file" anchor="start" size={24} color={SOFT} opacity={g(scene.head3)} />
        </g>
      )}

      {/* anchors from the unit straight to lines of code */}
      {code > 0.003 &&
        CODE.map((cb, i) => {
          const u = stag(code, i, 3, 1.2);
          if (u <= 0) return null;
          const s = stepRect(BIG3, i === 2 ? 2 : i);
          const from: Pt = i === 2 ? [branchRect(BIG3).x + branchRect(BIG3).w, branchRect(BIG3).y + branchRect(BIG3).h / 2] : [BIG3.x + BIG3.w, s.y + s.h / 2];
          const to: Pt = [CODE_X - 8, cb.y + 40];
          return (
            <g key={i}>
              <path d={`M${from[0]},${from[1]} C${from[0] + 60},${from[1]} ${to[0] - 60},${to[1]} ${to[0]},${to[1]}`} pathLength={1} strokeDasharray={`${clamp01(u * 1.5)} 1`} fill="none" stroke={SKY} strokeWidth={2.5} />
              <circle cx={from[0]} cy={from[1]} r={5} fill={SKY_LIT} opacity={u} />
              <g opacity={clamp01(u * 2 - 0.5)}>
                <text x={CODE_X} y={cb.y + 8} fontFamily={mono} fontSize={24} fontWeight={600} fill={SKY_LIT}>
                  {cb.path}
                </text>
                <rect x={CODE_X - 10} y={cb.y + 20} width={560} height={78} rx={8} fill="#0b1220" stroke={SKY} strokeOpacity={0.5} strokeWidth={1.5} />
                {[0, 1, 2, 3].map((k) => (
                  <rect key={k} x={CODE_X + 8 + (k % 2) * 26} y={cb.y + 32 + k * 16} width={120 + 300 * hash(i * 7 + k)} height={7} rx={3} fill={k === 1 ? SKY_LIT : GREY} opacity={k === 1 ? 0.75 : 0.45} />
                ))}
              </g>
            </g>
          );
        })}

      {/* level names, at first */}
      {[0, 1, 2].map((i) => {
        const u = stag(g(scene.names), i, 3, 1);
        const b = bands[i];
        const name = ['L1 overview', 'L2 stages', 'L3 units'][i];
        const r = 10 + i * 6;
        const cy = b.y + b.h / 2;
        return (
          <g key={i} opacity={u}>
            <Label x={PG.x + PG.w + 26} y={cy + 10} text={name} anchor="start" size={30} weight={700} color={SKY_LIT} />
            <circle cx={1206 - r} cy={cy - 4} r={r} fill="none" stroke={WHITE} strokeWidth={3} />
            <line x1={1206 - r + r * 0.7} y1={cy - 4 + r * 0.7} x2={1206 + r * 0.5} y2={cy - 4 + r * 1.5} stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
          </g>
        );
      })}

      {/* the depth gauge */}
      {g(scene.gauge) > 0.003 && (
        <g opacity={g(scene.gauge)}>
          {(() => {
            const gx = 294;
            const y0 = bands[0].y + 8;
            const y1 = bands[2].y + bands[2].h - 8;
            const my = lerp(y0, y1, mk);
            return (
              <g>
                <line x1={gx} y1={y0} x2={gx} y2={y1} stroke={SOFT} strokeWidth={3} strokeLinecap="round" opacity={0.6} />
                {[0, 1, 2].map((i) => (
                  <line key={i} x1={gx - 8} x2={gx + 8} y1={bands[i].y + bands[i].h / 2} y2={bands[i].y + bands[i].h / 2} stroke={SOFT} strokeWidth={2} opacity={0.6} />
                ))}
                <Label x={gx - 16} y={y0 + 8} text="shallow" anchor="end" size={24} color={SOFT} />
                <Label x={gx - 16} y={y1 + 4} text="deep" anchor="end" size={24} color={SOFT} />
                <circle cx={gx} cy={my} r={14} fill={SKY} opacity={0.25} />
                <circle cx={gx} cy={my} r={8} fill={SKY_LIT} />
                <Label x={60} y={196} text="progressive" anchor="start" size={30} weight={800} color={WHITE} />
                <Label x={60} y={232} text="disclosure" anchor="start" size={30} weight={800} color={WHITE} />
                <Tag x={gx - 24} y={my} text="your question" anchor="end" color={AMBER} size={22} opacity={g(scene.qcard)} />
              </g>
            );
          })()}
        </g>
      )}

      {/* the question's path in line 5 */}
      <Tag x={QC[0]} y={QC[1]} text="question" color={AMBER} size={26} opacity={g(scene.quest)} />
      {pathOp > 0.003 && pathPts.length > 1 && (
        <g opacity={pathOp}>
          <polyline points={pathPts.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke={AMBER} strokeWidth={10} strokeOpacity={0.18} strokeLinejoin="round" strokeLinecap="round" />
          <polyline points={pathPts.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke={AMBER_LIT} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" />
          {route.slice(1).map(([x, y], k) => (pathP >= k + 0.98 ? <circle key={k} cx={x} cy={y} r={8} fill={AMBER} /> : null))}
          <circle cx={head[0]} cy={head[1]} r={6} fill={WHITE} />
        </g>
      )}
      {[0, 1, 2].map((i) => {
        const b = bands[i];
        return <Label key={i} x={PG.x - 16} y={b.y + b.h / 2 + 10} text={`L${i + 1}`} anchor="end" size={30} weight={800} color={SKY_LIT} opacity={g(scene.levels[i])} />;
      })}
      {['right information', 'right level', 'right amount'].map((t, i) => (
        <Tag key={t} x={PG.x + PG.w + 22} y={bands[i].y + bands[i].h / 2} text={t} anchor="start" color={AMBER_LIT} size={24} opacity={g(scene.chips[i])} />
      ))}
      <Label x={P4[0] + 36} y={P4[1] - 6} text="check it against the source" anchor="start" size={22} color={SOFT} opacity={g(scene.checkTag)} />

      {/* line 6: is the map right? */}
      {(() => {
        const t = tilePts[SNAPPED];
        return <Tag x={t[0] + 34} y={t[1] - 38} text="wrong?" anchor="start" color={ROSE} size={28} opacity={g(scene.wrong)} />;
      })()}
      <Label x={980} y={196} text="does it match" size={42} weight={800} color={WHITE} opacity={g(scene.match)} />
      <Label x={980} y={248} text="the code?" size={42} weight={800} color={WHITE} opacity={g(scene.match)} />
      <Tag x={980} y={340} text="built how?" color={SKY_LIT} size={30} opacity={g(scene.built)} />
      <Tag x={980} y={420} text="worth it?" color={SKY_LIT} size={30} opacity={g(scene.worth)} />
    </g>
  );
}
function mixStroke(u: number) {
  return u > 0.5 ? WHITE : SKY;
}
export const vizScene = () => scene;
