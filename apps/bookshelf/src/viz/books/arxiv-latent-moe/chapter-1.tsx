// Experts in a Smaller Room, chapter 1: a floor of 16 expert slabs on a slate memory shelf starves (one slab, a
// trickle of tokens, a heavy pipe of weights), then floods and fills with wires; shipping towers nine to one over the
// math, and the width d is the common culprit. The floor ends a quarter as wide, same height, in gold.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  Bracket,
  CREAM,
  CastDefs,
  COST,
  DIM,
  GOLD_LIT,
  Glow,
  Label,
  SLATE,
  SLATE_LIT,
  SOFT,
  Slab,
  Strip,
  WIRE,
  WIRE_LIT,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  vis,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'arxiv-latent-moe-1';

// ── the floor: 4 rows × 4 columns, an oblique view from above ──
const ROWS = 4;
const COLS = 4;
const PITCH = 180;
const W = 120; // full width (d)
const H = 150; // inner width m: never changes
const DEPTH = 14;
const BASE0 = 470;
const ROW_DX = 50;
const ROW_DY = 50;
const OX = 565;
const colX = (c: number) => (c - (COLS - 1) / 2) * PITCH;
const slabCenter = (r: number, c: number) => OX + colX(c) + r * ROW_DX;
const slabBase = (r: number) => BASE0 - r * ROW_DY;
interface Cell { r: number; c: number; i: number }
const CELLS: Cell[] = [];
for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) CELLS.push({ r, c, i: r * COLS + c });
const CHOSEN = { r: 0, c: 1 };
const isChosen = (r: number, c: number) => r === CHOSEN.r && c === CHOSEN.c;
const LIT = new Set(['0-1', '2-2', '1-3']);
const CHX = slabCenter(0, 1); // 475
// platform corners (the memory shelf)
const P = (X: number, Z: number) => [OX + X + Z * 0.5, BASE0 - Z * 0.5] as const;
const PL = [P(-395, -42), P(395, -42), P(395, 345), P(-395, 345)];
const PLATFORM = `M${PL.map((p) => p.join(',')).join(' L')} Z`;
const PFRONT = `M${PL[0][0]},${PL[0][1]} L${PL[1][0]},${PL[1][1]} L${PL[1][0]},${PL[1][1] + 22} L${PL[0][0]},${PL[0][1] + 22} Z`;
const PSIDE = `M${PL[1][0]},${PL[1][1]} L${PL[2][0]},${PL[2][1]} L${PL[2][0]},${PL[2][1] + 22} L${PL[1][0]},${PL[1][1] + 22} Z`;

// ── wires: all-to-all arcs between slab tops ──
const rand = mulberry32(235);
const topPt = (i: number): [number, number] => {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  return [slabCenter(r, c) + DEPTH * 0.4, slabBase(r) - H - DEPTH * 0.3];
};
interface Arc { a: [number, number]; b: [number, number]; q: [number, number]; ph: number }
const ARCS: Arc[] = [];
for (let k = 0; k < 26; k++) {
  const s = k % 16;
  let t = Math.floor(rand() * 16);
  if (t === s) t = (t + 5) % 16;
  const a = topPt(s);
  const b = topPt(t);
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const qy = Math.max(-10, Math.min(a[1], b[1]) - 50 - dist * 0.22);
  ARCS.push({ a, b, q: [(a[0] + b[0]) / 2, qy], ph: rand() });
}
const qpt = (A: Arc, u: number): [number, number] => {
  const v = 1 - u;
  return [v * v * A.a[0] + 2 * v * u * A.q[0] + u * u * A.b[0], v * v * A.a[1] + 2 * v * u * A.q[1] + u * u * A.b[1]];
};

// ── cameras ──
const CAM_ONE: CameraState = { x: 575, y: 370, k: 1.7 };
const CAM_LEFT: CameraState = { x: 988, y: 374, k: 0.72 };
const CAM_D: CameraState = { x: CHX + 6, y: 377, k: 1.7 };

// ── the gauge (screen coordinates) ──
const G_X = 800;
const G_W = 56;
const G_TOP = 140;
const G_BOT = 470;
const G_MAX = 1800;
const gy = (v: number) => G_BOT - (v / G_MAX) * (G_BOT - G_TOP);

// ── towers (screen coordinates), drawn 9 to 1 ──
const T_BASE = 470;
const T_UNIT = 37;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const end = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, end, { at: 0, dur: end, ease: ease.linear });

  // line 0: the bargain
  const floorIn = tl.channel('floorIn', 0);
  tl.tween(floorIn, 1, { at: 0, dur: 2.2, ease: ease.linear });
  const wave = tl.channel('wave', 0);
  tl.tween(wave, 1, { at: voice.on(0, 'keep'), dur: 1.8, ease: ease.linear });
  const tokenDrop = vis(tl, 'tokenDrop', voice.on(0, 'wake') - 0.1, voice.at(1), 0.6, 0.5);
  const fireFew = vis(tl, 'fireFew', voice.on(0, 'only'), voice.at(1), 0.5, 0.6);
  const tag128 = vis(tl, 'tag128', voice.on(0, 'hundreds'), voice.end(0) + 0.2);
  const capTxt = vis(tl, 'capTxt', voice.on(0, 'Huge'), voice.end(0) + 0.2);
  const tag8 = vis(tl, 'tag8', voice.on(0, 'handful'), voice.end(0) + 0.2);
  const compTxt = vis(tl, 'compTxt', voice.on(0, 'small'), voice.end(0) + 0.2);
  const price = vis(tl, 'price', voice.on(0, 'priced'), voice.at(1) + 0.3, 0.4);
  const swing = tl.channel('swing', 0);
  tl.tween(swing, 1, { at: voice.on(0, 'priced'), dur: 2.6, ease: ease.linear });
  const standIn = tl.channel('standIn', 0);
  tl.tween(standIn, 1, { at: 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(standIn, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(standIn, 1, { at: voice.on(3, 'but'), dur: 0.6, ease: ease.enter });
  tl.tween(standIn, 0, { at: voice.on(5, 'width'), dur: 0.5, ease: ease.move });
  tl.tween(standIn, 1, { at: voice.at(6) + 0.6, dur: 0.6, ease: ease.enter });

  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: voice.on(1, 'one') - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(focus, 0, { at: voice.on(3, 'but'), dur: 1.2, ease: ease.move });
  tl.tween(focus, 1, { at: voice.on(5, 'width'), dur: 1.2, ease: ease.move });
  tl.tween(focus, 0, { at: voice.at(6), dur: 1.2, ease: ease.move });
  const tokLbl = vis(tl, 'tokLbl', voice.on(0, 'wake'), voice.on(0, 'priced') - 0.5, 0.5, 0.4);

  // line 1: regime one
  tl.tween(cam, CAM_ONE, { at: voice.on(1, 'one') - 0.2, dur: 1.6, ease: ease.move });
  const reg1 = vis(tl, 'reg1', voice.at(1), voice.at(3), 0.5, 0.4);
  const trickle = vis(tl, 'trickle', voice.on(1, 'small'), voice.on(3, 'huge'), 0.5, 0.4);
  const fewLbl = vis(tl, 'fewLbl', voice.on(1, 'small'), voice.at(3), 0.5, 0.4);
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 0.1, { at: voice.on(1, 'small') + 1.5, dur: 8, ease: ease.linear });
  const pipe = tl.channel('pipe', 0);
  tl.tween(pipe, 1, { at: voice.on(1, 'full'), dur: 0.8, ease: ease.enter });
  tl.tween(pipe, 0, { at: voice.on(3, 'two'), dur: 0.8, ease: ease.move });
  tl.tween(pipe, 1, { at: voice.on(5, 'bottlenecks'), dur: 0.6, ease: ease.enter });
  tl.tween(pipe, 0, { at: voice.on(5, 'width'), dur: 0.6, ease: ease.move });
  const heavyLbl = vis(tl, 'heavyLbl', voice.on(1, 'full'), voice.at(3), 0.5, 0.4);
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(1, 'hauled'), dur: 1.0, ease: ease.move });
  tl.tween(lift, 0, { at: voice.on(3, 'two'), dur: 0.9, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(5, 'bottlenecks'), dur: 0.7, ease: ease.move });
  tl.tween(lift, 0, { at: voice.on(5, 'width'), dur: 0.6, ease: ease.move });
  const haul = tl.channel('haul', 0);
  tl.tween(haul, 1, { at: voice.on(1, 'hauled'), dur: 0.6, ease: ease.enter });
  const starve = vis(tl, 'starve', voice.on(1, 'starve') - 0.4, voice.on(3, 'huge'), 0.8, 0.8);

  // line 2: the gauge
  const gauge = vis(tl, 'gauge', voice.on(2, 'fourteen'), voice.end(2) + 0.3, 0.8, 0.5);
  const thresh = tl.channel('thresh', 0);
  tl.tween(thresh, 1, { at: voice.on(2, 'fourteen'), dur: 1.0, ease: ease.draw });
  const marker = tl.channel('marker', 0);
  tl.tween(marker, 1, { at: voice.on(2, 'few'), dur: 0.9, ease: ease.move });
  const shade = vis(tl, 'shade', voice.on(2, 'Bandwidth'), undefined, 0.7);
  const pipeGlow = tl.channel('pipeGlow', 0);
  tl.tween(pipeGlow, 1, { at: voice.on(2, 'Bandwidth'), dur: 0.6, ease: ease.enter });
  tl.tween(pipeGlow, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });

  // line 3: regime two
  const reg2 = vis(tl, 'reg2', voice.at(3) + 0.2, voice.at(4), 0.5, 0.4);
  const pour = vis(tl, 'pour', voice.on(3, 'huge'), voice.on(3, 'but'), 0.4, 0.5);
  tl.tween(fill, 0.95, { at: voice.on(3, 'huge') + 0.3, dur: 2.2, ease: ease.move });
  const fed = tl.channel('fed', 0);
  tl.tween(fed, 1, { at: voice.on(3, 'fed'), dur: 0.5, ease: ease.enter });
  tl.tween(fed, 0, { at: voice.at(4), dur: 0.8, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(3, 'but'), dur: 1.4, ease: ease.move });
  const fillAll = tl.channel('fillAll', 0);
  tl.tween(fillAll, 1, { at: voice.on(3, 'but') + 0.3, dur: 1.4, ease: ease.linear });
  const arcs = tl.channel('arcs', 0);
  tl.tween(arcs, 1, { at: voice.on(3, 'shipped'), dur: 1.1, ease: ease.draw });
  tl.tween(arcs, 0, { at: voice.on(5, 'width'), dur: 0.6, ease: ease.move });
  const outDots = vis(tl, 'outDots', voice.on(3, 'shipped') + 0.2, voice.on(3, 'back') - 0.3, 0.4, 0.3);
  const backDots = vis(tl, 'backDots', voice.on(3, 'back') - 0.2, voice.on(5, 'width'), 0.4, 0.5);
  const cnt1 = vis(tl, 'cnt1', voice.on(3, 'shipped'), voice.on(3, 'back') - 0.1, 0.4, 0.3);
  const cnt2 = vis(tl, 'cnt2', voice.on(3, 'back') - 0.1, voice.at(5), 0.4, 0.5);
  const twice = vis(tl, 'twice', voice.on(3, 'twice'), voice.at(5), 0.5, 0.5);

  // line 4: nine to one
  tl.tween(cam, CAM_LEFT, { at: voice.at(4) + 0.1, dur: 1.5, ease: ease.move });
  const tShip = tl.channel('tShip', 0);
  tl.tween(tShip, 1, { at: voice.on(4, 'shipping'), dur: 1.3, ease: ease.move });
  const tMath = tl.channel('tMath', 0);
  tl.tween(tMath, 1, { at: voice.on(4, 'expert'), dur: 0.7, ease: ease.move });
  const towers = vis(tl, 'towers', voice.on(4, 'shipping'), voice.at(5), 0.3, 0.6);
  const nine = vis(tl, 'nine', voice.on(4, 'nine'), voice.at(5), 0.5, 0.6);
  const hot = tl.channel('hot', 0);
  tl.tween(hot, 1, { at: voice.on(4, 'network'), dur: 0.6, ease: ease.enter });
  tl.tween(hot, 0.4, { at: voice.at(5) + 0.3, dur: 0.6, ease: ease.move });
  const dimAll = tl.channel('dimAll', 0);
  tl.tween(dimAll, 1, { at: voice.on(4, 'not'), dur: 0.7, ease: ease.move });
  tl.tween(dimAll, 0, { at: voice.at(5), dur: 0.7, ease: ease.move });
  tl.tween(fillAll, 0, { at: voice.on(5, 'width'), dur: 0.8, ease: ease.move });
  tl.tween(fill, 0, { at: voice.on(5, 'width'), dur: 0.8, ease: ease.move });

  // line 5: the width
  tl.tween(cam, CAMERA_HOME, { at: voice.at(5), dur: 1.0, ease: ease.move });
  tl.tween(cam, CAM_D, { at: voice.on(5, 'width'), dur: 1.3, ease: ease.move });
  const dWidth = vis(tl, 'dWidth', voice.on(5, 'width') + 0.2, voice.at(6), 0.6, 0.6);
  const brDraw = tl.channel('brDraw', 0);
  tl.tween(brDraw, 1, { at: voice.on(5, 'width') + 0.4, dur: 1.0, ease: ease.draw });
  const slabLit = tl.channel('slabLit', 0);
  tl.tween(slabLit, 1, { at: voice.on(5, 'weights'), dur: 0.5, ease: ease.enter });
  tl.tween(slabLit, 0.25, { at: voice.on(5, 'bytes') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(slabLit, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });
  const wLbl = vis(tl, 'wLbl', voice.on(5, 'weights'), voice.at(6), 0.5, 0.5);
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(5, 'bytes'), dur: 1.2, ease: ease.linear });
  const bLbl = vis(tl, 'bLbl', voice.on(5, 'bytes'), voice.at(6), 0.5, 0.5);
  const keepQ = vis(tl, 'keepQ', voice.on(5, 'is that'), voice.at(6), 0.5, 0.6);
  const qMark = tl.channel('qMark', 0);
  tl.tween(qMark, 1, { at: voice.on(5, 'earning'), dur: 0.5, ease: ease.pop });
  tl.tween(qMark, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });

  // line 6: a quarter as wide, same height
  tl.tween(cam, CAMERA_HOME, { at: voice.at(6), dur: 1.4, ease: ease.move });
  const squeeze = tl.channel('squeeze', 0);
  tl.tween(squeeze, 1, { at: voice.on(6, 'shrinks'), dur: 1.5, ease: ease.move });
  const qLbl = vis(tl, 'qLbl', voice.on(6, 'shrinks') + 0.4, undefined, 0.6);
  const hLbl = vis(tl, 'hLbl', voice.on(6, 'without'), undefined, 0.6);
  const receipts = tl.channel('receipts', 0);
  tl.tween(receipts, 1, { at: voice.on(6, 'receipts'), dur: 1.2, ease: ease.move });

  return {
    tl, cam, life, focus, tokLbl, floorIn, wave, tokenDrop, fireFew, tag128, capTxt, tag8, compTxt, price, swing, standIn, reg1, trickle,
    fewLbl, fill, pipe, heavyLbl, lift, haul, starve, gauge, thresh, marker, shade, pipeGlow, reg2, pour, fed, fillAll,
    arcs, outDots, backDots, cnt1, cnt2, twice, tShip, tMath, towers, nine, hot, dimAll, dWidth, brDraw, slabLit, wLbl,
    sweep, bLbl, keepQ, qMark, squeeze, qLbl, hLbl, receipts,
  };
}
const scene = buildScene();

/** a dot travelling a quadratic path a→q→b */
const along = (a: [number, number], q: [number, number], b: [number, number], u: number): [number, number] => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * q[0] + u * u * b[0], v * v * a[1] + 2 * v * u * q[1] + u * u * b[1]];
};
const frac = (v: number) => v - Math.floor(v);

/** an upright prism bar for the towers */
function Tower({ x, w, h, color, top, side }: { x: number; w: number; h: number; color: string; top: string; side: string }) {
  if (h <= 0.5) return null;
  const y = T_BASE - h;
  return (
    <g>
      <path d={`M${x + w},${y} l14,-10 v${h} l-14,10 Z`} fill={side} />
      <path d={`M${x},${y} l14,-10 h${w} l-14,10 Z`} fill={top} />
      <rect x={x} y={y} width={w} height={h} fill={color} />
      <rect x={x} y={y} width={w} height={h} fill={`url(#${UID}-shade)`} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (ch: ChannelRef<number>) => s.get(ch);
  const camS = s.get(scene.cam);
  const life = v(scene.life);
  const toS = (x: number, y: number): [number, number] => [640 + camS.k * (x - camS.x), 360 + camS.k * (y - camS.y)];

  const floorIn = v(scene.floorIn);
  const wave = v(scene.wave);
  const fireFew = v(scene.fireFew);
  const fill = v(scene.fill);
  const fillAll = v(scene.fillAll);
  const pipe = v(scene.pipe);
  const lift = smooth(v(scene.lift)) * 60;
  const starve = v(scene.starve);
  const fed = v(scene.fed);
  const arcs = v(scene.arcs);
  const hot = v(scene.hot);
  const dimAll = v(scene.dimAll);
  const squeeze = v(scene.squeeze);
  const slabLit = v(scene.slabLit);
  const pipeGlow = v(scene.pipeGlow);
  const haul = v(scene.haul);
  const focus = v(scene.focus);

  // ── world ──
  const world: ReactNode[] = [];
  // memory shelf
  world.push(
    <g key="shelf" opacity={clamp01(floorIn * 4)}>
      <ellipse cx={640} cy={400} rx={560} ry={170} fill={`url(#${UID}-g-teal)`} opacity={0.35} />
      <path d={PFRONT} fill="#262e36" />
      <path d={PSIDE} fill="#1d242b" />
      <path d={PLATFORM} fill={`url(#${UID}-shelf)`} opacity={0.92} />
      <path d={PLATFORM} fill="none" stroke={SLATE_LIT} strokeOpacity={0.5} strokeWidth={1.5} />
    </g>,
  );
  // weight tiles on the shelf under every slab: they twinkle slowly
  const tiles: ReactNode[] = [];
  for (const { r, c } of CELLS) {
    const cx = slabCenter(r, c);
    const b = slabBase(r);
    for (let k = 0; k < 5; k++) {
      const tw = 0.25 + 0.2 * Math.sin(life * 0.9 + r * 1.7 + c * 2.3 + k * 1.3);
      tiles.push(<rect key={`${r}-${c}-${k}`} x={cx - 58 + k * 24} y={b + 6} width={18} height={6} rx={1.5} fill={SLATE_LIT} opacity={tw * clamp01(floorIn * 3)} />);
    }
  }
  world.push(<g key="tiles">{tiles}</g>);

  // pipe under the chosen slab
  if (pipe > 0.01) {
    const px = CHX + 4;
    const top = BASE0 - lift + 2;
    const bot = BASE0 + 16;
    const pw = 46;
    const grow = smooth(pipe);
    const ptop = lerp(bot, top, grow);
    const blocks: ReactNode[] = [];
    const speed = 0.55 + haul * 0.9;
    for (let k = 0; k < 6; k++) {
      const u = frac(life * speed * 0.5 + k / 6);
      const y = lerp(bot - 6, ptop + 4, u);
      if (y < ptop + 2) continue;
      blocks.push(<rect key={k} x={px - 15} y={y - 6} width={30} height={10} rx={2} fill={mix(SLATE_LIT, '#dce6f0', pipeGlow)} opacity={0.75 * Math.sin(Math.PI * u)} />);
    }
    world.push(
      <g key="pipe" opacity={clamp01(pipe * 1.5)}>
        <Glow uid={UID} x={px} y={(ptop + bot) / 2} r={70} kind="slate" opacity={0.35 + pipeGlow * 0.6} sy={1.3} />
        <rect x={px - pw / 2} y={ptop} width={pw} height={bot - ptop} fill={SLATE} />
        <rect x={px - pw / 2} y={ptop} width={pw} height={bot - ptop} fill={`url(#${UID}-slab-slate)`} />
        <ellipse cx={px} cy={bot} rx={pw / 2 + 6} ry={7} fill="#36414c" stroke={SLATE_LIT} strokeOpacity={0.6} />
        {blocks}
      </g>,
    );
  }

  // slabs, back to front
  for (const { r, c, i } of CELLS) {
    const appear = stag(floorIn, ROWS * COLS - 1 - i, ROWS * COLS, 4);
    if (appear <= 0) continue;
    const chosen = isChosen(r, c);
    const cx = slabCenter(r, c);
    const w = lerp(W, W / 4, smooth(squeeze));
    const base = slabBase(r) - (chosen ? lift : 0);
    const h = H * smooth(appear);
    const waveK = Math.max(0, 1 - Math.abs(wave * 1.6 - 0.3 - (c + r * 0.5) / 5) * 3);
    const lit = LIT.has(`${r}-${c}`) ? fireFew : 0;
    const fire = Math.max(lit, chosen ? fed * 0.75 : 0, chosen ? slabLit * 0.6 : 0, waveK * 0.25);
    const slabFill = chosen ? Math.max(fill, fillAll * 0.85) : fillAll * (0.7 + 0.2 * Math.sin(i * 1.9));
    const dim = Math.max(dimAll * 0.65, chosen ? starve * 0.15 : 0);
    const away = chosen ? 1 : 1 - smooth(focus);
    if (away <= 0.01) continue;
    // the old width, a thin gold outline
    if (squeeze > 0.02) {
      world.push(
        <rect key={`o-${i}`} x={cx - W / 2} y={base - H} width={W} height={H} fill="none" stroke={GOLD_LIT} strokeOpacity={0.55 * smooth(squeeze)} strokeWidth={1.4} strokeDasharray="5 5" />,
      );
    }
    const gold = smooth(clamp01((squeeze - 0.3) / 0.6));
    world.push(
      <g key={`s-${i}`} opacity={away}>
        <Slab uid={UID} x={cx - w / 2} base={base} w={w} h={h} depth={DEPTH} tone="teal" fire={fire} fill={slabFill} dim={dim} opacity={1 - gold} rows={6} />
        {gold > 0 && <Slab uid={UID} x={cx - w / 2} base={base} w={w} h={h} depth={DEPTH} tone="gold" opacity={gold} glow={false} />}
      </g>,
    );
    if (chosen && starve > 0.01) {
      world.push(<rect key="pale" x={cx - w / 2} y={base - h} width={w} height={h} fill="#cfe7f2" opacity={starve * 0.18} />);
    }
  }

  // the token over the floor (line 0) with threads to the slabs it wakes
  const drop = v(scene.tokenDrop);
  if (drop > 0.01) {
    const ty = lerp(30, 92, smooth(drop));
    const sx = 640 - W / 2;
    const threads: ReactNode[] = [];
    for (const key of LIT) {
      const [r, c] = key.split('-').map(Number);
      const t = topPt(r * COLS + c);
      threads.push(<line key={key} x1={640} y1={ty + 16} x2={t[0]} y2={t[1]} stroke={CREAM} strokeOpacity={0.55 * fireFew} strokeWidth={1.6} strokeDasharray="3 4" />);
    }
    world.push(
      <g key="token" opacity={drop}>
        {threads}
        <Glow uid={UID} x={640} y={ty + 8} r={90} kind="cream" opacity={0.6} sy={0.4} />
        <Strip x={sx} y={ty} w={W} h={16} cells={16} />
        <Label x={sx + W + 16} y={ty + 15} size={24} anchor="start" color={CREAM} opacity={v(scene.tokLbl)}>a token</Label>
      </g>,
    );
  }

  // the trickle (regime one) and the pour (regime two) into the chosen slab
  const trickle = v(scene.trickle);
  const pour = v(scene.pour);
  if (trickle > 0.01 || pour > 0.01) {
    const dst: [number, number] = [CHX + 6, BASE0 - lift - H - 6];
    const src: [number, number] = [CHX - 250, 200];
    const q: [number, number] = [CHX - 60, 170];
    const dots: ReactNode[] = [];
    const n1 = 3;
    for (let k = 0; k < n1 && trickle > 0.01; k++) {
      const u = frac(life * 0.22 + k / n1);
      const [x, y] = along(src, q, dst, u);
      dots.push(<circle key={`t${k}`} cx={x} cy={y} r={4.5} fill={CREAM} opacity={trickle * Math.min(1, (1 - u) * 6)} />);
    }
    const n2 = 34;
    for (let k = 0; k < n2 && pour > 0.01; k++) {
      const u = frac(life * 0.55 + k / n2);
      const off = Math.sin(k * 2.7) * 26;
      const [x, y] = along([src[0], src[1] + off], [q[0], q[1] + off * 0.5], dst, u);
      dots.push(<circle key={`p${k}`} cx={x} cy={y} r={4} fill={CREAM} opacity={pour * Math.min(1, (1 - u) * 6)} />);
    }
    world.push(
      <g key="dots">
        <path d={`M${src[0]},${src[1]} Q${q[0]},${q[1]} ${dst[0]},${dst[1]}`} fill="none" stroke={CREAM} strokeOpacity={0.25 * Math.max(trickle, pour)} strokeWidth={1.2} />
        {dots}
      </g>,
    );
  }

  // wires: all to all
  if (arcs > 0.01) {
    const outD = v(scene.outDots);
    const backD = v(scene.backDots);
    const wires: ReactNode[] = [];
    const dots: ReactNode[] = [];
    const sw = 1.6 + hot * 2.4;
    ARCS.forEach((A, k) => {
      const d = `M${A.a[0]},${A.a[1]} Q${A.q[0]},${A.q[1]} ${A.b[0]},${A.b[1]}`;
      wires.push(
        <path key={k} d={d} fill="none" stroke={mix(WIRE, WIRE_LIT, hot)} strokeWidth={sw} strokeOpacity={0.75} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp01(arcs * 1.4 - (k % 7) * 0.06)} strokeLinecap="round" />,
      );
      if (outD > 0.01) {
        const u = frac(life * 0.45 + A.ph);
        const [x, y] = qpt(A, u);
        dots.push(<circle key={`o${k}`} cx={x} cy={y} r={4} fill={CREAM} opacity={outD * Math.sin(Math.PI * u)} />);
      }
      if (backD > 0.01) {
        const u = 1 - frac(life * 0.45 + A.ph);
        const [x, y] = qpt(A, u);
        dots.push(<circle key={`b${k}`} cx={x} cy={y} r={4} fill={WIRE_LIT} opacity={backD * Math.sin(Math.PI * u)} />);
      }
    });
    world.push(
      <g key="wires" opacity={clamp01(arcs * 2)}>
        <Glow uid={UID} x={640} y={150} r={520} kind="wire" opacity={0.15 + hot * 0.35} sy={0.35} />
        {wires}
        {dots}
      </g>,
    );
  }

  // ── screen overlays ──
  const over: ReactNode[] = [];
  const tag128 = v(scene.tag128);
  const tag8 = v(scene.tag8);
  over.push(
    <g key="tags">
      <Label x={80} y={122} size={84} weight={700} color={CREAM} anchor="start" opacity={tag128}>128</Label>
      <Label x={250} y={96} size={28} anchor="start" opacity={tag128}>experts held</Label>
      <Label x={250} y={130} size={28} anchor="start" color="#7fd6cf" opacity={v(scene.capTxt)}>huge capacity</Label>
      <Label x={80} y={160} size={22} weight={500} anchor="start" color={SOFT} opacity={tag128}>Qwen3-235B</Label>
      <Label x={1200} y={122} size={84} weight={700} color={AMBER} anchor="end" opacity={tag8}>8</Label>
      <Label x={1140} y={96} size={28} anchor="end" opacity={tag8}>wake per token</Label>
      <Label x={1140} y={130} size={28} anchor="end" color={AMBER} opacity={v(scene.compTxt)}>small compute</Label>
    </g>,
  );
  const price = v(scene.price);
  if (price > 0.01) {
    const sw = v(scene.swing);
    const ang = 16 * Math.pow(1 - sw, 2) * Math.sin(sw * 16) - 10 * (1 - smooth(price));
    over.push(
      <g key="price" opacity={price} transform={`rotate(${ang} 640 42)`}>
        <line x1={640} y1={42} x2={640} y2={66} stroke={SOFT} strokeWidth={1.5} />
        <circle cx={640} cy={42} r={3} fill={SOFT} />
        <rect x={460} y={66} width={360} height={84} rx={14} fill="#1b1f27" stroke={COST} strokeWidth={2} />
        <circle cx={482} cy={86} r={5} fill="none" stroke={SOFT} strokeWidth={1.5} />
        <text x={548} y={119} fontSize={30} fill={DIM} textAnchor="middle" fontWeight={600}>FLOPs</text>
        <line x1={500} y1={109} x2={596} y2={109} stroke={COST} strokeWidth={4} strokeLinecap="round" />
        <text x={715} y={120} fontSize={32} fill={CREAM} textAnchor="middle" fontWeight={700}>bytes moved</text>
      </g>,
    );
  }
  over.push(
    <Label key="stand" x={70} y={546} size={22} weight={500} anchor="start" color={SOFT} opacity={v(scene.standIn)}>a stand-in: 16 slabs for 128</Label>,
  );
  // regime labels
  const reg1 = v(scene.reg1);
  const reg2 = v(scene.reg2);
  over.push(
    <g key="reg">
      <Label x={1210} y={84} size={34} weight={700} anchor="end" color={GOLD_LIT} opacity={reg1}>regime one</Label>
      <Label x={1210} y={120} size={26} weight={500} anchor="end" color={SOFT} opacity={reg1}>interactive serving</Label>
      <Label x={1210} y={84} size={34} weight={700} anchor="end" color={GOLD_LIT} opacity={reg2}>regime two</Label>
      <Label x={1210} y={120} size={26} weight={500} anchor="end" color={SOFT} opacity={reg2}>throughput serving</Label>
    </g>,
  );
  // labels at the slab in regime one
  const fewLbl = v(scene.fewLbl);
  if (fewLbl > 0.01 || v(scene.heavyLbl) > 0.01 || pour > 0.01 || fed > 0.01) {
    const [lx, ly] = toS(CHX - 170, 150);
    const [px, py] = toS(CHX + 34, BASE0 - 20);
    over.push(
      <g key="rl">
        <Label x={lx} y={ly + 70} size={30} anchor="middle" color={CREAM} opacity={fewLbl * (1 - pour)}>few tokens</Label>
        <Label x={lx} y={ly + 70} size={30} anchor="middle" color={CREAM} opacity={pour}>many tokens</Label>
        <Label x={px + 6} y={py} size={30} anchor="start" color={SLATE_LIT} opacity={v(scene.heavyLbl)}>heavy weights</Label>
        <Label x={toS(CHX + 70, 0)[0] + 20} y={toS(0, BASE0 - lift - H / 2)[1]} size={30} anchor="start" color={COST} opacity={starve * (1 - v(scene.gauge))}>starving</Label>
        <Label x={toS(CHX + 70, 0)[0] + 20} y={toS(0, BASE0 - H / 2)[1]} size={30} anchor="start" color={AMBER} opacity={fed * (1 - smooth(Math.abs(camS.k - 1.7) * 3))}>fed</Label>
      </g>,
    );
  }
  // the gauge
  const gauge = v(scene.gauge);
  if (gauge > 0.01) {
    const th = v(scene.thresh);
    const mk = smooth(v(scene.marker));
    const shade = v(scene.shade);
    const yT = gy(1418);
    const yM = lerp(G_BOT, gy(300), mk);
    over.push(
      <g key="gauge" opacity={gauge}>
        <rect x={G_X} y={G_TOP} width={G_W} height={G_BOT - G_TOP} rx={10} fill="#141a22" stroke={SOFT} strokeOpacity={0.5} strokeWidth={1.5} />
        <rect x={G_X - 4} y={G_TOP - 4} width={G_W + 8} height={G_BOT - G_TOP + 8} rx={14} fill="#05070c" opacity={0.6} />
        <rect x={G_X + 3} y={yT} width={G_W - 6} height={G_BOT - yT - 3} rx={6} fill={SLATE} opacity={shade * 0.7} />
        <rect x={G_X + 6} y={Math.min(yM, G_BOT - 6)} width={G_W - 12} height={Math.max(0, G_BOT - yM - 6)} rx={5} fill={CREAM} opacity={mk > 0.01 ? 0.92 : 0} />
        <line x1={G_X - 16} x2={lerp(G_X - 16, G_X + G_W + 16, th)} y1={yT} y2={yT} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
        <Label x={G_X + G_W + 28} y={yT + 24} size={76} weight={700} anchor="start" color={AMBER} opacity={clamp01(th * 2 - 0.4)}>1,418</Label>
        <Label x={G_X + G_W + 30} y={yT + 60} size={26} weight={500} anchor="start" opacity={clamp01(th * 2 - 0.6)}>compute catches up</Label>
        <Label x={G_X + G_W + 30} y={yT + 92} size={22} weight={500} anchor="start" color={SOFT} opacity={clamp01(th * 2 - 0.8)}>tokens per pass · GB200, FP4</Label>
        <Label x={G_X + G_W + 30} y={yM + 10} size={30} anchor="start" color={CREAM} opacity={mk}>a few hundred</Label>
        <Label x={G_X + G_W + 30} y={lerp(yT, yM, 0.5) + 26} size={26} weight={500} anchor="start" color={SLATE_LIT} opacity={shade}>waiting on memory</Label>
      </g>,
    );
  }
  // trip counter
  const c1 = v(scene.cnt1);
  const c2 = v(scene.cnt2);
  if (c1 > 0.01 || c2 > 0.01) {
    over.push(
      <g key="cnt">
        <Label x={74} y={128} size={84} weight={700} anchor="start" color={WIRE_LIT} opacity={c1}>1</Label>
        <Label x={136} y={112} size={28} anchor="start" opacity={c1}>trip out</Label>
        <Label x={74} y={128} size={84} weight={700} anchor="start" color={WIRE_LIT} opacity={c2}>2</Label>
        <Label x={136} y={112} size={28} anchor="start" opacity={c2 * (1 - v(scene.twice))}>trip back</Label>
        <Label x={136} y={98} size={28} anchor="start" opacity={v(scene.twice)}>all-to-all,</Label>
        <Label x={136} y={130} size={28} anchor="start" opacity={v(scene.twice)}>twice per layer</Label>
      </g>,
    );
  }
  // towers
  const towers = v(scene.towers);
  if (towers > 0.01) {
    const hs = smooth(v(scene.tShip)) * 9 * T_UNIT;
    const hm = smooth(v(scene.tMath)) * T_UNIT;
    const nine = v(scene.nine);
    over.push(
      <g key="towers" opacity={towers}>
        <line x1={800} x2={1140} y1={T_BASE} y2={T_BASE} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
        <Glow uid={UID} x={860} y={T_BASE - hs / 2} r={hs * 0.6} kind="wire" opacity={0.3 + hot * 0.3} sy={1.2} />
        <Tower x={820} w={84} h={hs} color={WIRE} top={WIRE_LIT} side="#2d5f9c" />
        <Tower x={1010} w={84} h={hm} color={AMBER} top="#ffd894" side="#b87818" />
        <Label x={866} y={T_BASE - hs - 24} size={28} opacity={clamp01(hs / 60)}>shipping tokens</Label>
        <Label x={1056} y={T_BASE - hm - 24} size={28} opacity={clamp01(hm / 20)}>expert math</Label>
        <Label x={1060} y={250} size={26} weight={500} color={SOFT} opacity={nine}>about</Label>
        <Label x={1060} y={340} size={110} weight={700} color={WIRE_LIT} opacity={nine}>9×</Label>
        <Label x={1170} y={T_BASE + 34} size={22} weight={500} color={SOFT} anchor="end" opacity={nine}>Qwen3-235B on GB200, per the paper</Label>
      </g>,
    );
  }
  // the width d
  const dW = v(scene.dWidth);
  if (dW > 0.01) {
    const [x1, ty] = toS(CHX - W / 2, BASE0 - H);
    const [x2] = toS(CHX + W / 2, 0);
    const sy = 196;
    const sw = v(scene.sweep);
    const qm = v(scene.qMark);
    over.push(
      <g key="d" opacity={dW}>
        <line x1={x1} x2={x1} y1={sy - 6} y2={ty - 18} stroke={CREAM} strokeOpacity={0.35} strokeDasharray="3 5" />
        <line x1={x2} x2={x2} y1={sy - 6} y2={ty - 18} stroke={CREAM} strokeOpacity={0.35} strokeDasharray="3 5" />
        <Glow uid={UID} x={(x1 + x2) / 2} y={sy + 14} r={180} kind="cream" opacity={0.4 + 0.4 * Math.sin(Math.PI * sw)} sy={0.3} />
        <Strip x={x1} y={sy} w={x2 - x1} h={30} cells={24} lit={sw} litW={0.25} />
        <Bracket x1={x1} x2={x2} y={sy - 22} draw={v(scene.brDraw)} color={GOLD_LIT} width={3} />
        <Label x={(x1 + x2) / 2} y={sy - 40} size={48} weight={700} color={GOLD_LIT} opacity={clamp01(v(scene.brDraw) * 2 - 0.5)}>d = 4096</Label>
        <Label x={x2 + 34} y={sy + 26} size={28} anchor="start" color={CREAM} opacity={v(scene.bLbl)}>bytes shipped per token</Label>
        <Label x={x2 + 34} y={ty + 120} size={28} anchor="start" color={AMBER} opacity={v(scene.wLbl)}>weights hauled per expert</Label>
        <Label x={640} y={86} size={32} weight={600} opacity={v(scene.keepQ)}>is that width earning its keep?</Label>
        {qm > 0.01 && (
          <Label x={(x1 + x2) / 2 + 150} y={sy - 30} size={72 * (0.6 + 0.4 * qm)} weight={800} color={GOLD_LIT} opacity={clamp01(qm)}>?</Label>
        )}
      </g>,
    );
  }
  // the ending
  const qL = v(scene.qLbl);
  const hL = v(scene.hLbl);
  const rc = v(scene.receipts);
  over.push(
    <g key="end">
      <Label x={640} y={96} size={40} weight={700} color={GOLD_LIT} opacity={qL}>a quarter as wide</Label>
      <Label x={640} y={140} size={32} weight={600} color={CREAM} opacity={hL}>same height</Label>
      {hL > 0.01 && (() => {
        const [hx, hy1] = toS(slabCenter(0, 3) + W / 2 + 10, slabBase(0) - H);
        const [, hy2] = toS(0, slabBase(0));
        return (
          <g opacity={hL} stroke={CREAM} strokeWidth={2.5} strokeLinecap="round">
            <line x1={hx} x2={hx} y1={hy1} y2={hy1 + (hy2 - hy1) * smooth(hL)} />
            <line x1={hx - 8} x2={hx + 8} y1={hy1} y2={hy1} />
            <line x1={hx - 8} x2={hx + 8} y1={hy2} y2={hy2} opacity={hL > 0.95 ? 1 : 0} />
          </g>
        );
      })()}
      <Label x={lerp(1110, 1200, smooth(rc))} y={446} size={28} weight={600} color={GOLD_LIT} anchor="end" opacity={clamp01(rc * 2)}>the receipts →</Label>
    </g>,
  );

  return (
    <>
      <CastDefs uid={UID} />
      <Camera {...camS}>{world}</Camera>
      {over}
    </>
  );
}
export const vizScene = () => scene;
