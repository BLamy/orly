// The Anchor Test, chapter 4: one generated clip and its real twin travel six stops, T0 to T5. At each stop the same
// damage hits both: codec blocks, half size, 8 frames a second, a news badge, then all of it. Then six identical
// condition layers, the pair damaged together, and the controlled ring with what it does not test outside it.
import { CanvasLayer, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BLUE,
  BLUE_LIT,
  CRIMSON_LIT,
  DIM,
  INK,
  Label,
  Pin,
  RED,
  SOFT,
  Spark,
  Storm,
  StormDefs,
  Thread,
  WHITE,
  blip,
  clamp01,
  lerp,
  mix,
  rgba,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'ra-bench-anchor-test-4';

// ── when ───────────────────────────────────────────────────────────────────
const tRarely = voice.on(0, 'rarely sees');
const tExactly = voice.on(0, 'exactly');
const tLastMile = voice.on(0, 'last mile');
const tChanges = voice.on(0, 'changes the evidence');
const tZero = voice.on(1, 'zero');
const tOriginal = voice.on(1, 'standardized original');
const tL2 = voice.at(2);
const tOne = voice.on(2, 'one');
const tVP9 = voice.on(2, 'VP9');
const tH264 = voice.on(2, 'H.264');
const tL3 = voice.at(3);
const tTwo = voice.on(3, 'two');
const tHalves = voice.on(3, 'halves');
const tChain3 = voice.on(3, 'runs that codec');
const tL4 = voice.at(4);
const tThree = voice.on(4, 'three');
const tEight = voice.on(4, 'eight frames');
const tBefore = voice.on(4, 'before transcoding');
const tL5 = voice.at(5);
const tFour = voice.on(5, 'four');
const tBadge = voice.on(5, 'news badge');
const tSame = voice.on(5, 'same codec chain');
const tCondOne = voice.on(5, 'condition one');
const tL6 = voice.at(6);
const tFive = voice.on(6, 'five');
const tDown6 = voice.on(6, 'downsampling');
const tPlay6 = voice.on(6, 'eight frames');
const tBadge6 = voice.on(6, 'the badge');
const tTrans6 = voice.on(6, 'transcoding');
const tL7 = voice.at(7);
const tSix = voice.on(7, 'six conditions');
const t150 = voice.on(7, 'one hundred fifty');
const tNine = voice.on(7, 'all nine');
const tL8 = voice.at(8);
const tDamage = voice.on(8, 'damage hides');
const tCaught = voice.on(8, 'caught');
const tOnePoint = voice.on(8, '1.4');
const tSameWay = voice.on(8, 'anchor is damaged');
const tL9 = voice.at(9);
const tTok = [voice.on(9, 'One hundred fifty'), voice.on(9, 'nine sources'), voice.on(9, 'six conditions')];
const tControlled = voice.on(9, 'controlled');
const tEditing = voice.on(9, 'editing');
const tAudio = voice.on(9, 'audio');
const tCaptions = voice.on(9, 'captions');
const tNotTest = voice.on(9, 'does not test');

// ── where ──────────────────────────────────────────────────────────────────
type R = { x: number; y: number; w: number; h: number };
const lerpR = (a: R, b: R, u: number): R => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
const GEN: R = { x: 370, y: 140, w: 480, h: 270 };
const TWIN: R = { x: 70, y: 214, w: 220, h: 124 };
const TABS_X = (i: number) => 330 + i * 112;
const TAB_Y = 70;
const RX = 900; // right column
const PAIR_T: R = { x: 70, y: 150, w: 420, h: 236 };
const PAIR_G: R = { x: 790, y: 150, w: 420, h: 236 };
const END_T: R = { x: 360, y: 212, w: 240, h: 135 };
const END_G: R = { x: 680, y: 212, w: 240, h: 135 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── the damage, as a function of time ──────────────────────────────────────
interface Damage {
  /** 0..1, how far the codec blocks have wiped across the frame */
  m: number;
  /** block size, in pixels of the full-size frame */
  b: number;
  /** colour levels left */
  post: number;
  /** frame scale: 1 full, 0.5 half */
  s: number;
  /** playing at 8 frames a second */
  choppy: boolean;
  /** 0..1 the news badge sliding on */
  badge: number;
  /** 0..1 tick strip, and how far it has thinned to 8 */
  ticks: number;
  thin: number;
}
const wipe = (T: number, at: number, dur = 0.8) => win(T, at, dur, ease.linear);
function damage(T: number): Damage {
  const d: Damage = { m: 0, b: 11, post: 7, s: 1, choppy: false, badge: 0, ticks: 0, thin: 0 };
  if (T < tZero) {
    d.m = wipe(T, tChanges, 1.2);
  } else if (T < tL2) {
    d.m = 1 - wipe(T, tZero, 0.7);
  } else if (T < tL3) {
    d.b = T < tH264 ? 9 : 14;
    d.post = T < tH264 ? 9 : 6;
    d.m = wipe(T, tVP9 - 0.05, 0.8);
  } else if (T < tL4) {
    d.s = lerp(1, 0.5, win(T, tHalves, 0.8, ease.move));
    d.b = 14;
    d.post = 6;
    d.m = wipe(T, tChain3 - 0.05, 0.8);
    if (T < tL3 + 0.5) d.m = 1 - wipe(T, tL3, 0.5);
  } else if (T < tL5) {
    d.choppy = T >= tEight;
    d.ticks = win(T, tL4 + 0.3, 0.5);
    d.thin = win(T, tEight - 0.05, 0.9, ease.move);
    d.b = 14;
    d.post = 6;
    d.m = T < tL4 + 0.5 ? 1 - wipe(T, tL4, 0.5) : wipe(T, tBefore - 0.05, 0.8);
    if (T < tL4 + 0.5) d.s = lerp(0.5, 1, win(T, tL4, 0.5, ease.move));
    d.ticks = Math.min(d.ticks, 1 - win(T, tL5, 0.4));
  } else if (T < tL6) {
    d.badge = win(T, tBadge - 0.05, 0.7, ease.move);
    d.b = 14;
    d.post = 6;
    d.m = T < tL5 + 0.5 ? 1 - wipe(T, tL5, 0.5) : wipe(T, tSame - 0.05, 0.8);
  } else if (T < tL8) {
    d.s = T < tL6 + 0.5 ? 1 : lerp(1, 0.5, win(T, tDown6 - 0.05, 0.8, ease.move));
    d.choppy = T >= tPlay6;
    d.ticks = win(T, tPlay6 - 0.05, 0.4);
    d.thin = win(T, tPlay6, 0.6, ease.move);
    d.badge = T < tL6 + 0.5 ? 1 - win(T, tL6, 0.5) : win(T, tBadge6 - 0.05, 0.6, ease.move);
    d.b = 14;
    d.post = 6;
    d.m = T < tL6 + 0.5 ? 1 - wipe(T, tL6, 0.5) : wipe(T, tTrans6 - 0.05, 0.6);
  } else {
    // line 8 and 9: the pair, damaged together on "social dissemination"
    d.b = 12;
    d.post = 7;
    d.m = wipe(T, tDamage - 0.05, 1.0);
  }
  return d;
}

/** where the two frames are (full-size rects, before the damage's scale) */
function placement(T: number) {
  const out7 = win(T, tL7, 1.0, ease.move);
  const pairIn = win(T, tL8, 1.1, ease.move);
  const endIn = win(T, tL9, 1.2, ease.move);
  const deck: R = { x: 600, y: 270, w: 60, h: 34 };
  let g = lerpR(GEN, deck, out7);
  let t = lerpR(TWIN, deck, out7);
  if (pairIn > 0) {
    g = lerpR(deck, PAIR_G, pairIn);
    t = lerpR(deck, PAIR_T, pairIn);
  }
  if (endIn > 0) {
    g = lerpR(PAIR_G, END_G, endIn);
    t = lerpR(PAIR_T, END_T, endIn);
  }
  const vis = Math.max(1 - win(T, tL7 + 0.4, 0.6), pairIn);
  return { g, t, vis };
}
function scaled(r: R, s: number): R {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  return { x: cx - (r.w * s) / 2, y: cy - (r.h * s) / 2, w: r.w * s, h: r.h * s };
}

// ── the storm scene as colours, so the codec can sample it into blocks ─────
type RGB = [number, number, number];
const hx = (c: string): RGB => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const PAL = [
  { sky: ['#262c36', '#5a5f66', '#b59a7c'].map(hx), sea: ['#3b4a52', '#11181d'].map(hx), glow: hx('#ffe2b0'), cloud: hx('#1b1f26'), dark: hx('#15130f'), tree: hx('#0d0c0a'), win: hx('#ffd79a') },
  { sky: ['#14213a', '#2f4f7c', '#7fb2e8'].map(hx), sea: ['#24456e', '#0a1426'].map(hx), glow: hx('#d4ecff'), cloud: hx('#0d1830'), dark: hx('#0b1322'), tree: hx('#070d18'), win: hx('#bfe0ff') },
];
const mixc = (a: RGB, b: RGB, u: number): RGB => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
function stormColor(u: number, v: number, t: number, look: 0 | 1, aspect: number): RGB {
  const P = PAL[look];
  const hor = 0.62;
  let c: RGB;
  if (v < hor) {
    const s = v / hor;
    c = s < 0.55 ? mixc(P.sky[0], P.sky[1], s / 0.55) : mixc(P.sky[1], P.sky[2], (s - 0.55) / 0.45);
    const dg = Math.hypot((u - 0.74) / 0.3, (v - (hor - 0.03)) / 0.1);
    if (dg < 1) c = mixc(c, P.glow, 0.95 * (1 - dg));
    const clouds: [number, number, number, number, number][] = [
      [0.22, 0.12, 0.42, 0.2, 0.9],
      [0.66, 0.05, 0.4, 0.17, 0.85],
      [0.95, 0.22, 0.25, 0.12, 0.7],
    ];
    for (const [cx, cy, rx, ry, op] of clouds) if (((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 < 1) c = mixc(c, P.cloud, op);
    if (u > 0.78 && u < 0.87 && v > hor - 0.11 && v < hor - 0.03) c = u > 0.81 && u < 0.828 && v > hor - 0.085 && v < hor - 0.06 ? P.win : P.dark;
    if (v > hor - 0.17 && v <= hor - 0.11 && Math.abs(u - 0.825) < 0.055 * ((v - (hor - 0.17)) / 0.06)) c = P.dark;
  } else {
    c = mixc(P.sea[0], P.sea[1], (v - hor) / (1 - hor));
    const wv = Math.sin(u * 14 + t * 1.2) * 0.012;
    if (Math.abs(v - (hor + 0.07 + wv)) < 0.008) c = mixc(c, look ? hx('#8fc0f0') : hx('#c9c2b4'), 0.35);
    if (u > 0.55 && v < hor + 0.06 && v > hor + 0.01 - (u - 0.55) * 0.11) c = P.dark;
  }
  // hill and palm
  if (u < 0.34 && v > 0.84 + (1 - u / 0.34) ** 2 * 0.1) c = P.tree;
  const lean = 0.07 + Math.sin(t * 1.7) * 0.025;
  for (let k = 0; k <= 10; k++) {
    const q = k / 10;
    const px = (1 - q) * (1 - q) * 0.16 + 2 * (1 - q) * q * (0.17 + lean * 0.3) + q * q * (0.22 + lean);
    const py = (1 - q) * (1 - q) * 0.92 + 2 * (1 - q) * q * 0.65 + q * q * 0.42;
    if (Math.hypot((u - px) * aspect, v - py) < 0.025) {
      c = P.tree;
      break;
    }
  }
  return c;
}

function drawMosaic(ctx: CanvasRenderingContext2D, r: R, d: Damage, t: number, look: 0 | 1, blockScale: number, alpha: number) {
  if (d.m <= 0 || alpha <= 0) return;
  const b = Math.max(3, d.b * blockScale);
  const cols = Math.ceil(r.w / b);
  const rows = Math.ceil(r.h / b);
  const cut = r.x + r.w * d.m;
  const q = 256 / d.post;
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, Math.min(r.w, cut - r.x), r.h);
  ctx.clip();
  ctx.globalAlpha = alpha;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = r.x + i * b;
      if (x > cut) break;
      const u = Math.min(1, (i + 0.5) * b / r.w);
      const v = Math.min(1, (j + 0.5) * b / r.h);
      const c = stormColor(u, v, t, look, r.w / r.h);
      ctx.fillStyle = `rgb(${Math.round(Math.floor(c[0] / q) * q + q / 2)},${Math.round(Math.floor(c[1] / q) * q + q / 2)},${Math.round(Math.floor(c[2] / q) * q + q / 2)})`;
      ctx.fillRect(x, r.y + j * b, b + 0.6, b + 0.6);
    }
  }
  ctx.restore();
}

const playT = (T: number, d: Damage) => (d.choppy ? Math.floor(T * 8) / 8 : T);

function drawFrames(ctx: CanvasRenderingContext2D, s: SceneState) {
  const T = s.get(scene.clock);
  const d = damage(T);
  const p = placement(T);
  if (p.vis <= 0.01) return;
  const t = playT(T, d);
  const g = scaled(p.g, d.s);
  const tw = scaled(p.t, d.s);
  drawMosaic(ctx, g, d, t, 1, p.g.w / GEN.w, p.vis);
  drawMosaic(ctx, tw, d, t, 0, p.t.w / GEN.w, p.vis);
}

function Badge({ x, y, k, opacity }: { x: number; y: number; k: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${k})`}>
      <rect x={-118} y={0} width={118} height={34} rx={3} fill="#c81e2b" />
      <rect x={-118} y={34} width={118} height={6} fill="#ffffff" />
      {k >= 0.95 ? (
        <text x={-59} y={25} fontSize={22} fontWeight={900} fontFamily={ui} fill="#ffffff" textAnchor="middle" letterSpacing={2}>
          NEWS
        </text>
      ) : (
        <rect x={-92} y={12} width={66} height={10} rx={2} fill="#ffffff" opacity={0.9} />
      )}
    </g>
  );
}

function Frame({ r, look, t, opacity, label, labelA = 1 }: { r: R; look: 0 | 1; t: number; opacity: number; label?: string; labelA?: number }) {
  if (opacity <= 0.001) return null;
  const sw = Math.max(1.5, r.w * 0.006);
  return (
    <g opacity={opacity}>
      <Storm id={ID} clip={`${ID}-clip-${look}`} x={r.x} y={r.y} w={r.w} h={r.h} t={t} look={look} />
      {label && labelA > 0 && (
        <Label x={r.x + (look ? 0 : 26)} y={r.y - 14} size={24} color={look ? BLUE_LIT : WHITE} weight={800} opacity={labelA} spacing={1}>
          {label}
        </Label>
      )}
    </g>
  );
}
function Border({ r, look, opacity }: { r: R; look: 0 | 1; opacity: number }) {
  if (opacity <= 0.001) return null;
  const sw = Math.max(1.5, r.w * 0.006);
  return look ? (
    <g opacity={opacity}>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke={BLUE} strokeWidth={sw} strokeDasharray={`${sw * 4} ${sw * 2.5}`} />
      <Spark x={r.x + r.w} y={r.y} r={Math.max(7, Math.min(14, r.w * 0.035))} />
    </g>
  ) : (
    <g opacity={opacity}>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke={WHITE} strokeWidth={sw} />
      <Pin x={r.x} y={r.y} r={Math.max(10, Math.min(18, r.w * 0.045))} />
    </g>
  );
}

function Chip({ x, y, text, color = SOFT, dashed = false, opacity = 1, size = 24 }: { x: number; y: number; text: string; color?: string; dashed?: boolean; opacity?: number; size?: number }) {
  if (opacity <= 0.001) return null;
  const w = text.length * size * 0.56 + 30;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - size * 0.95} width={w} height={size * 1.5} rx={size * 0.75} fill={dashed ? 'none' : rgba(color, 0.12)} stroke={color} strokeWidth={2} strokeDasharray={dashed ? '6 5' : undefined} />
      <Label x={x} y={y + size * 0.05} size={size} anchor="middle" color={color} weight={700}>
        {text}
      </Label>
    </g>
  );
}

// six condition layers, each one 150 real anchors + 9 × 150 generated
const DECK = { x: 250, y: 236, w: 760, h: 210 };
function drawDeck(ctx: CanvasRenderingContext2D, s: SceneState) {
  const T = s.get(scene.clock);
  const a = Math.min(win(T, tSix, 0.6), 1 - win(T, tL8, 0.6));
  if (a <= 0) return;
  const realP = clamp01((T - t150 + 0.05) / 1.2);
  const genP = clamp01((T - tNine + 0.05) / 1.2);
  ctx.globalAlpha = a;
  ctx.fillStyle = '#f4efe6';
  const nReal = Math.round(150 * realP);
  for (let i = 0; i < nReal; i++) ctx.fillRect(DECK.x + 30 + (i % 15) * 17, DECK.y + 40 + Math.floor(i / 15) * 13, 13, 9);
  ctx.fillStyle = BLUE;
  const nGen = Math.round(150 * genP);
  for (let c = 0; c < 9; c++) {
    for (let i = 0; i < nGen; i++) ctx.fillRect(DECK.x + 340 + c * 44 + (i % 5) * 7, DECK.y + 40 + Math.floor(i / 5) * 4.3, 5.5, 3.2);
  }
  ctx.globalAlpha = 1;
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const d = damage(T);
  const p = placement(T);
  const t = playT(T, d);
  const g = scaled(p.g, d.s);
  const tw = scaled(p.t, d.s);
  const frameA = Math.min(win(T, 0, 0.5), 1) * p.vis;
  const twinA = Math.min(win(T, tRarely - 0.5, 0.8), 1) * p.vis;

  // line 0
  const pathA = Math.min(win(T, tRarely, 0.7), 1 - win(T, tZero, 0.5));
  const pathP = win(T, tRarely, 1.2, ease.draw);
  const mileA = Math.min(win(T, tChanges, 0.5), 1 - win(T, tZero + 1.0, 0.5));
  const tabsA = Math.min(win(T, tLastMile, 0.6), 1 - win(T, tSix, 0.5));
  const TAB_ON = [tZero, tOne, tTwo, tThree, tFour, tFive];
  const tabOn = (i: number) => win(T, TAB_ON[i] - 0.05, 0.4);
  const active = TAB_ON.reduce((a, at, i) => (T >= at - 0.05 ? i : a), -1);

  // right column, one block per condition
  const block = (i: number) => {
    const next = i < 5 ? TAB_ON[i + 1] - 0.05 : tL7 + 0.6;
    return Math.min(win(T, TAB_ON[i] - 0.05, 0.45), 1 - win(T, next, 0.35));
  };
  const vp9A = win(T, tVP9 - 0.05, 0.4);
  const h264A = win(T, tH264 - 0.05, 0.4);
  const crfA = win(T, tH264 + 0.5, 0.4);
  const line4A = win(T, tCondOne - 0.05, 0.8, ease.draw);
  const ghostA = (d.s < 0.999 ? 1 : 0) * clamp01((1 - d.s) * 4) * p.vis;

  // line 7
  const deckA = Math.min(win(T, tSix - 0.05, 0.7, ease.move), 1 - win(T, tL8, 0.6));
  const realLabelA = Math.min(win(T, t150, 0.5), deckA);
  const genLabelA = Math.min(win(T, tNine, 0.5), deckA);
  const perA = Math.min(win(T, tNine + 0.8, 0.5), deckA);

  // line 8
  const sameA = Math.min(win(T, tSameWay, 0.5), 1 - win(T, tL9, 0.5));
  const caughtA = Math.min(win(T, tCaught, 0.5), 1 - win(T, tL9, 0.5));
  const pairLabelA = win(T, tL8 + 0.8, 0.5);

  // line 9
  const tokA = (i: number) => win(T, tTok[i] - 0.05, 0.5, ease.pop);
  const ringP = win(T, tControlled - 0.05, 1.2, ease.draw);
  const chipA = [win(T, tEditing - 0.05, 0.5), win(T, tAudio - 0.05, 0.5), win(T, tCaptions - 0.05, 0.5)];
  const notA = win(T, tNotTest - 0.05, 0.5);


  return (
    <g>
      <StormDefs id={ID} />

      {/* ═════ six stops ═════ */}
      {tabsA > 0 && (
        <g opacity={tabsA}>
          <line x1={TABS_X(0)} x2={TABS_X(5)} y1={TAB_Y} y2={TAB_Y} stroke={SOFT} strokeOpacity={0.3} strokeWidth={2} strokeDasharray="3 6" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const on = tabOn(i);
            const isActive = active === i;
            return (
              <g key={i}>
                <rect x={TABS_X(i) - 40} y={TAB_Y - 22} width={80} height={44} rx={22} fill={isActive ? rgba(BLUE, 0.35) : on > 0 ? rgba(BLUE, 0.12) : '#0e1422'} stroke={isActive ? BLUE_LIT : SOFT} strokeOpacity={isActive ? 1 : 0.45} strokeWidth={isActive ? 2.5 : 1.5} />
                <Label x={TABS_X(i)} y={TAB_Y + 9} size={24} anchor="middle" color={isActive ? WHITE : on > 0 ? SOFT : DIM} weight={800}>
                  {`T${i}`}
                </Label>
              </g>
            );
          })}
        </g>
      )}

      {/* ═════ the two frames ═════ */}
      {ghostA > 0 && (
        <g opacity={ghostA}>
          <rect x={p.g.x} y={p.g.y} width={p.g.w} height={p.g.h} fill="none" stroke={SOFT} strokeOpacity={0.4} strokeDasharray="6 6" strokeWidth={1.5} />
          <rect x={p.t.x} y={p.t.y} width={p.t.w} height={p.t.h} fill="none" stroke={SOFT} strokeOpacity={0.4} strokeDasharray="5 5" strokeWidth={1.2} />
          <Label x={p.g.x + p.g.w - 8} y={p.g.y + p.g.h - 10} size={24} anchor="end" color={SOFT} weight={700}>
            ½ × ½
          </Label>
        </g>
      )}
      {/* the thread between them */}
      <Thread x1={tw.x + tw.w} y1={tw.y + tw.h / 2} x2={g.x} y2={g.y + g.h / 2} p={win(T, tRarely, 1.0, ease.draw)} sag={0.04} width={2.5} opacity={Math.min(twinA, frameA)} />
      <Frame r={g} look={1} t={t} opacity={frameA} label="generated" labelA={Math.max(1 - win(T, tL7, 0.4), pairLabelA)} />
      <Frame r={tw} look={0} t={t} opacity={twinA} label="REAL" labelA={Math.max(1 - win(T, tL7, 0.4), pairLabelA)} />
      <CanvasLayer state={s} draw={drawFrames} />
      <Border r={g} look={1} opacity={frameA} />
      <Border r={tw} look={0} opacity={twinA} />
      {/* the badge, a fixed size in pixels, on both */}
      <Badge x={g.x + g.w - 8} y={g.y + 8} k={1} opacity={d.badge * frameA} />
      <Badge x={tw.x + tw.w - 4} y={tw.y + 4} k={(tw.w / g.w) * 1} opacity={d.badge * twinA} />

      {/* the frame clock: many frames a second, thinned to 8 */}
      {d.ticks > 0 && p.vis > 0 && (
        <g opacity={d.ticks * p.vis}>
          <line x1={410} x2={810} y1={444} y2={444} stroke={SOFT} strokeOpacity={0.4} strokeWidth={1.5} />
          {Array.from({ length: 48 }, (_, k) => {
            const x = 410 + (k / 48) * 400;
            const keep = k % 6 === 0;
            const a = keep ? 1 : 1 - d.thin;
            if (a <= 0.01) return null;
            const playing = Math.floor((T % 1) * 8) === k / 6 && keep && d.thin > 0.9;
            return <rect key={k} x={x - (keep ? 2 : 1)} y={keep ? 428 : 434} width={keep ? 4 : 2} height={keep ? 32 : 20} rx={1} fill={playing ? BLUE_LIT : SOFT} opacity={a} />;
          })}
          <Label x={822} y={452} size={22} color={SOFT} weight={600}>
            1 s
          </Label>
        </g>
      )}

      {/* ═════ line 0: who sees it ═════ */}
      {pathA > 0 && (
        <g opacity={pathA}>
          <path d={`M${GEN.x + GEN.w + 12},${GEN.y + GEN.h / 2} L${1110},${GEN.y + GEN.h / 2}`} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="8 8" pathLength={1} />
          <rect x={GEN.x + GEN.w + 12 + (1110 - GEN.x - GEN.w - 12) * pathP} y={GEN.y + GEN.h / 2 - 2} width={(1 - pathP) * (1110 - GEN.x - GEN.w - 12)} height={4} fill="#0a0e1a" opacity={0} />
          <g transform={`translate(1160,${GEN.y + GEN.h / 2})`} opacity={pathP}>
            <rect x={-32} y={-58} width={64} height={116} rx={12} fill="#141b2a" stroke={SOFT} strokeWidth={3} />
            <path d="M-20,0 Q0,-16 20,0 Q0,16 -20,0 Z" fill="none" stroke={SOFT} strokeWidth={2.5} />
            <circle r={6} fill={SOFT} />
            <Label x={0} y={92} size={24} anchor="middle" color={SOFT} weight={700}>
              detector
            </Label>
          </g>
        </g>
      )}
      <Label x={610} y={490} size={28} anchor="middle" color={INK} weight={700} opacity={mileA}>
        the last mile = after the video is made
      </Label>

      {/* ═════ the right column: what each stop does ═════ */}
      {block(0) > 0 && (
        <g opacity={block(0)}>
          <Label x={RX} y={200} size={56} color={WHITE} weight={800}>T0</Label>
          <Label x={RX} y={248} size={30} color={INK} weight={700}>original</Label>
          <Label x={RX} y={286} size={24} color={SOFT} weight={500}>no extra encoding</Label>
        </g>
      )}
      {block(1) > 0 && (
        <g opacity={block(1)}>
          <Label x={RX} y={200} size={56} color={WHITE} weight={800}>T1</Label>
          <Chip x={RX + 100} y={256} text="VP9 (CRF 36)" opacity={vp9A} />
          <Label x={RX + 100} y={302} size={26} anchor="middle" color={SOFT} weight={700} opacity={h264A}>↓</Label>
          <Chip x={RX + 110} y={344} text="H.264 (CRF 28)" opacity={h264A} />
          <Label x={RX} y={404} size={22} color={DIM} weight={500} opacity={crfA}>CRF = a compression setting</Label>
        </g>
      )}
      {block(2) > 0 && (
        <g opacity={block(2)}>
          <Label x={RX} y={200} size={56} color={WHITE} weight={800}>T2</Label>
          <Label x={RX} y={256} size={30} color={INK} weight={700} opacity={win(T, tHalves, 0.4)}>½ size</Label>
          <Chip x={RX + 140} y={256} text="→ T1" opacity={win(T, tChain3 - 0.05, 0.4)} />
        </g>
      )}
      {block(3) > 0 && (
        <g opacity={block(3)}>
          <Label x={RX} y={200} size={56} color={WHITE} weight={800}>T3</Label>
          <Label x={RX} y={256} size={30} color={INK} weight={700} opacity={win(T, tEight - 0.05, 0.4)}>8 frames</Label>
          <Label x={RX} y={292} size={30} color={INK} weight={700} opacity={win(T, tEight - 0.05, 0.4)}>per second</Label>
          <Chip x={RX + 56} y={346} text="→ T1" opacity={win(T, tBefore - 0.05, 0.4)} />
        </g>
      )}
      {block(4) > 0 && (
        <g opacity={block(4)}>
          <Label x={RX} y={200} size={56} color={WHITE} weight={800}>T4</Label>
          <Label x={RX} y={256} size={30} color={INK} weight={700} opacity={win(T, tBadge - 0.05, 0.4)}>news badge</Label>
          <Chip x={RX + 56} y={312} text="→ T1" opacity={win(T, tSame - 0.05, 0.4)} />
          <Label x={RX} y={376} size={24} color={SOFT} weight={600} opacity={win(T, tCondOne - 0.05, 0.4)}>the same T1, run once</Label>
          {line4A > 0 && (
            <path d={`M${RX + 56},${290} C${RX + 56},${120} ${TABS_X(1)},${150} ${TABS_X(1)},${TAB_Y + 26}`} fill="none" stroke={BLUE_LIT} strokeWidth={2} strokeDasharray="5 5" pathLength={1} opacity={line4A} />
          )}
        </g>
      )}
      {block(5) > 0 && (
        <g opacity={block(5)}>
          <Label x={RX} y={200} size={56} color={WHITE} weight={800}>T5</Label>
          <Label x={RX} y={252} size={28} color={INK} weight={700} opacity={win(T, tDown6 - 0.05, 0.4)}>½ size</Label>
          <Label x={RX} y={288} size={28} color={INK} weight={700} opacity={win(T, tPlay6 - 0.05, 0.4)}>+ 8 fps</Label>
          <Label x={RX} y={324} size={28} color={INK} weight={700} opacity={win(T, tBadge6 - 0.05, 0.4)}>+ badge</Label>
          <Chip x={RX + 56} y={370} text="+ T1" opacity={win(T, tTrans6 - 0.05, 0.4)} />
          <Label x={RX} y={430} size={24} color={SOFT} weight={600} opacity={win(T, tTrans6 + 0.4, 0.4)}>all in one</Label>
        </g>
      )}

      {/* ═════ line 7: six identical condition layers ═════ */}
      {deckA > 0 && (
        <g opacity={deckA}>
          {[5, 4, 3, 2, 1, 0].map((k) => {
            const off = k * deckA;
            const x = DECK.x + off * 16;
            const y = DECK.y - off * 22;
            return (
              <g key={k}>
                <rect x={x} y={y} width={DECK.w} height={DECK.h} rx={14} fill={k === 0 ? '#121a2a' : mix('#121a2a', '#1c2740', k / 6)} stroke={k === 0 ? BLUE_LIT : SOFT} strokeOpacity={k === 0 ? 0.8 : 0.35} strokeWidth={1.5} />
                <rect x={x + DECK.w - 96} y={y - 0} width={80} height={22} rx={6} fill="none" />
                <Label x={x + DECK.w - 20} y={y + 20} size={20} anchor="end" color={k === 0 ? WHITE : SOFT} weight={800}>
                  {`T${k}`}
                </Label>
              </g>
            );
          })}
        </g>
      )}
      <CanvasLayer state={s} draw={drawDeck} />
      <Label x={DECK.x + 30} y={DECK.y + 192} size={24} color={WHITE} weight={700} opacity={realLabelA}>
        150 real anchors
      </Label>
      <Label x={DECK.x + 340} y={DECK.y + 192} size={24} color={BLUE_LIT} weight={700} opacity={genLabelA}>
        9 sources
      </Label>
      <Label x={236} y={170} size={30} anchor="end" color={INK} weight={800} opacity={deckA}>
        6 conditions
      </Label>
      <Label x={640} y={498} size={26} anchor="middle" color={INK} weight={700} opacity={perA}>
        per condition: 150 real + 1,350 generated
      </Label>

      {/* ═════ line 8: damaged together ═════ */}
      <Label x={640} y={252} size={24} anchor="middle" color={CRIMSON_LIT} weight={700} opacity={sameA}>
        damaged the same way
      </Label>
      {caughtA > 0 && (
        <g opacity={caughtA}>
          <Label x={640} y={446} size={24} anchor="middle" color={INK} weight={700}>
            fakes caught, mean of five fine-tuned setups
          </Label>
          <Label x={430} y={492} size={24} anchor="end" color={INK} weight={700}>
            original
          </Label>
          <rect x={446} y={470} width={46 * 7 * win(T, tCaught, 0.9)} height={28} rx={5} fill={BLUE_LIT} />
          <Label x={446 + 46 * 7 + 14} y={493} size={28} color={BLUE_LIT} weight={800} opacity={win(T, tCaught + 0.6, 0.4)}>
            46.0%
          </Label>
          <g opacity={win(T, tOnePoint - 0.3, 0.4)}>
            <Label x={430} y={538} size={24} anchor="end" color={INK} weight={700}>
              T5
            </Label>
            <rect x={446} y={516} width={322} height={28} rx={5} fill="none" stroke={SOFT} strokeOpacity={0.35} strokeDasharray="5 5" />
            <rect x={446} y={516} width={1.4 * 7} height={28} rx={3} fill={RED} />
            <Label x={446 + 1.4 * 7 + 14} y={539} size={28} color={RED} weight={800}>
              1.4%
            </Label>
          </g>
        </g>
      )}

      {/* ═════ line 9: what is held fixed, and what is not tested ═════ */}
      {[0, 1, 2].map((i) => {
        const a = tokA(i);
        if (a <= 0) return null;
        const words = [
          ['150', 'anchors'],
          ['9', 'sources'],
          ['6', 'conditions'],
        ][i];
        const x = 416 + i * 224;
        return (
          <text key={i} x={x} y={428} textAnchor="middle" fontFamily={ui} opacity={a} fontSize={24}>
            <tspan fontSize={48} fontWeight={800} fill={i === 0 ? WHITE : i === 1 ? BLUE_LIT : INK}>
              {words[0]}
            </tspan>
            <tspan dx={8} fill={SOFT} fontWeight={600}>
              {words[1]}
            </tspan>
          </text>
        );
      })}
      {ringP > 0 && (
        <g>
          <ellipse cx={640} cy={322} rx={470} ry={184} fill="none" stroke={INK} strokeWidth={3} pathLength={1} strokeDasharray={`${ringP} 2`} />
          <Label x={640} y={124} size={28} anchor="middle" color={INK} weight={800} opacity={ringP}>
            controlled, fixed steps
          </Label>
        </g>
      )}
      <Chip x={120} y={240} text="editing" color={DIM} dashed opacity={chipA[0]} size={24} />
      <Chip x={120} y={400} text="audio" color={DIM} dashed opacity={chipA[1]} size={24} />
      <Chip x={1160} y={240} text="captions" color={DIM} dashed opacity={chipA[2]} size={24} />
      <Label x={1160} y={400} size={24} anchor="middle" color={RED} weight={800} opacity={notA}>
        not tested
      </Label>
      <Label x={1160} y={430} size={24} anchor="middle" color={RED} weight={800} opacity={notA}>
        here
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
