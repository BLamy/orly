// The Web Crawler, chapter 5: chapter 4's wall of stored copies pours into a search box. Every fetched page then
// splits into two jobs, one for the reverse index queue and one for the document queue. The reverse index table (one
// row per word, the pages along it) is the hero: it flips to show it is the ordinary index inside out, a shelf of
// titles and snippets sits beside it, and a search for hello world runs through both. A memory cache answers
// repeats. At the end everything closes into a ring of five stations around the search box.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  Barcode,
  CARD_LINE,
  CHIP,
  CastDefs,
  Chip,
  Cross,
  Dial,
  GREEN,
  GREEN_LIT,
  HOST_DEEP,
  Head,
  Host,
  INK,
  MUTED,
  Note,
  RED,
  Ring,
  TEXT,
  Txt,
  barsFor,
  bump,
  clamp01,
  lerp,
  life,
  mix,
  mono,
  quad,
  quadPath,
  smooth,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'sds-web-crawler-5';
const D = voice.duration;

const T = {
  product: voice.on(0, 'product'),
  every0: voice.on(0, 'every page'),
  fuel: voice.on(0, 'fuel'),
  touch: voice.on(0, 'touch'),
  crawlStep: voice.on(1, 'crawl step'),
  two: voice.on(1, 'two hand'),
  fetched: voice.on(1, 'every fetched'),
  oneJob: voice.on(1, 'one job'),
  riq: voice.on(1, 'reverse index queue'),
  dq: voice.on(1, 'document queue'),
  riService: voice.on(2, 'reverse index service'),
  heart: voice.on(2, 'heart'),
  everyWord: voice.on(2, 'every word'),
  list: voice.on(2, 'the list'),
  contain: voice.on(2, 'contain'),
  ordinary: voice.on(3, 'ordinary'),
  inside: voice.on(3, 'inside out'),
  pagesList: voice.on(3, 'pages list'),
  thisLists: voice.on(3, 'this lists'),
  docService: voice.on(4, 'document service'),
  title: voice.on(4, 'title'),
  snippet: voice.on(4, 'snippet'),
  once: voice.on(4, 'generated once'),
  notOnce: voice.on(4, 'not once'),
  user: voice.on(5, 'user searches'),
  hello: voice.on(5, 'hello world'),
  request: voice.on(5, 'request rides'),
  web: voice.on(5, 'web server'),
  query: voice.on(5, 'query service'),
  tidies: voice.on(6, 'tidies'),
  markup: voice.on(6, 'strip the markup'),
  split: voice.on(6, 'split'),
  typos: voice.on(6, 'fix the typos'),
  kase: voice.on(6, 'normalize'),
  reverse7: voice.on(7, 'reverse index'),
  finds: voice.on(7, 'finds'),
  both: voice.on(7, 'matching both'),
  ranks: voice.on(7, 'ranks them'),
  winners: voice.on(7, 'returns the winners'),
  attaches: voice.on(8, 'attaches'),
  results: voice.on(8, 'results page'),
  assembles: voice.on(8, 'assembles'),
  popular: voice.on(9, 'popular queries'),
  never: voice.on(9, 'never travel'),
  cache: voice.on(9, 'memory cache'),
  repeats: voice.on(9, 'serves repeats'),
  straight: voice.on(9, 'straight from memory'),
  forty: voice.on(9, 'forty thousand'),
  stepBack: voice.on(10, 'step back'),
  whole: voice.on(10, 'whole machine'),
  oneMore: voice.on(10, 'one more time'),
  frontier: voice.on(11, 'ranked frontier'),
  polite: voice.on(11, 'polite'),
  signature: voice.on(11, 'signature check'),
  clock: voice.on(11, 'the clock'),
  feeds: voice.on(11, 'feeds the index'),
  answers: voice.on(11, 'answers'),
  solved: voice.on(12, 'solved'),
  oneLoop: voice.on(12, 'one loop'),
  honest: voice.on(12, 'kept honest'),
};

// ───────────────────────── chapter 4's wall, where the chapter starts ─────────────────────────
const COLS = 8;
const ROWS = 6;
const TW = 66;
const TH = 50;
const GX = 80;
const GY = 64;
const X0 = 150;
const Y0 = 148;
const WALL_C: [number, number] = [X0 + ((COLS - 1) * GX) / 2, Y0 + ((ROWS - 1) * GY) / 2];
const rand = mulberry32(505);
const TILES = Array.from({ length: COLS * ROWS }, (_, i) => ({
  i,
  c: i % COLS,
  r: Math.floor(i / COLS),
  x: X0 + (i % COLS) * GX,
  y: Y0 + Math.floor(i / COLS) * GY,
  fresh: 0.35 + rand() * 0.65,
}));
const SMALL_C: [number, number] = [250, 300];
const SMALL_S = 0.5;
const LX = 1162;

// ───────────────────────── the stage, from line 1 on ─────────────────────────
const CR: [number, number] = [150, 300]; // the crawl step
const SP: [number, number] = [252, 300]; // where a fetched page splits in two
const RIQ = { x: 420, y: 200, w: 200, h: 70 };
const DQ = { x: 420, y: 430, w: 200, h: 70 };
const SB = { x: 850, y: 262, w: 520, h: 104 }; // line 0's search box

// the reverse index table
const TB = { x0: 568, x1: 1036, y0: 182, y1: 432, cy: 307, cx: 802 };
const ROW_Y = [214, 276, 338, 400];
const WORD_X = 640;
const COL_X = [736, 802, 868, 934, 1000];
const PAGES = [2, 7, 9, 12, 15];
const HELLO = [2, 7, 9, 12];
const WORLD = [7, 9, 15];
const colOf = (p: number) => COL_X[PAGES.indexOf(p)];
// the shelf of titles and snippets
const SHELF_X = 1150;
const SHELF_PAGES = [2, 7, 9, 12];
const SHELF_W = 150;
const SHELF_H = 52;

// the search path
const CL = { x: 160, y: 118, w: 196, h: 50 };
const WS = { x: 340, y: 118 };
const QS = { x: 500, y: 118, w: 124, h: 58 };
const MC = { x: 430, y: 240, w: 120, h: 56 };

// the ring at the end
const RC: [number, number] = [640, 290];
const RR = 160;
const ANG = [-90, -18, 54, 126, 198].map((d) => (d * Math.PI) / 180);
const ST = ANG.map((a) => [RC[0] + RR * Math.cos(a), RC[1] + RR * Math.sin(a)] as [number, number]);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ───────────────────────── small drawings ─────────────────────────
function Tile({ x, y, w, h, fresh, a = 1 }: { x: number; y: number; w: number; h: number; fresh: number; a?: number }) {
  if (a <= 0.003) return null;
  const fill = mix('#2a3342', '#f3f5f8', clamp01(fresh));
  const ink = mix('#3c4656', '#9aa4b2', clamp01(fresh));
  return (
    <g opacity={a}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(6, w * 0.1)} fill={fill} />
      <rect x={x - w * 0.36} y={y - h * 0.26} width={w * 0.6} height={Math.max(2, h * 0.08)} rx={1} fill={ink} />
      <rect x={x - w * 0.36} y={y - h * 0.06} width={w * 0.46} height={Math.max(2, h * 0.08)} rx={1} fill={ink} />
      <rect x={x - w * 0.36} y={y + h * 0.14} width={w * 0.54} height={Math.max(2, h * 0.08)} rx={1} fill={ink} />
    </g>
  );
}

/** a page, as a small white tile with its number */
function PageTile({ x, y, n, a = 1, dim = 0, glow = 0, w = 52, h = 42 }: { x: number; y: number; n?: number; a?: number; dim?: number; glow?: number; w?: number; h?: number }) {
  if (a <= 0.003) return null;
  return (
    <g opacity={a}>
      {glow > 0.01 && <rect x={x - w / 2 - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={10} fill={GREEN_LIT} opacity={0.35 * glow} />}
      <rect x={x - w / 2 + 2} y={y - h / 2 + 4} width={w} height={h} rx={7} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={7} fill={`url(#${UID}-card)`} />
      {n !== undefined ? (
        <text x={x} y={y + 8} fontSize={23} fontWeight={800} textAnchor="middle" fill={INK} fontFamily="inherit">
          {n}
        </text>
      ) : (
        <rect x={x - w * 0.28} y={y - 2.5} width={w * 0.56} height={5} rx={2.5} fill={CARD_LINE} />
      )}
      {dim > 0.01 && <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={7} fill="#0a0d12" opacity={0.7 * dim} />}
    </g>
  );
}

/** a word in the table, or a term of the query */
function Term({ x, y, text, a = 1, w = 104, h = 40, color = AMBER, fill = '#1d1708', size = 24, red = 0 }: { x: number; y: number; text: string; a?: number; w?: number; h?: number; color?: string; fill?: string; size?: number; red?: number }) {
  if (a <= 0.003) return null;
  return (
    <g opacity={a}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={red > 0.02 ? mix(color, RED, red) : color} strokeWidth={2.5} />
      <text x={x} y={y + size * 0.34} fontSize={size} fontWeight={700} textAnchor="middle" fill={TEXT} fontFamily={mono}>
        {text}
      </text>
    </g>
  );
}

function SearchBox({ x, y, w, h, a = 1, glow = 0, t, text = '', textA = 1 }: { x: number; y: number; w: number; h: number; a?: number; glow?: number; t: number; text?: string; textA?: number }) {
  if (a <= 0.003) return null;
  const r = h / 2;
  const mg = h * 0.2;
  const caret = (t * 1.6) % 1 < 0.55;
  const tx = x - w / 2 + h * 0.95;
  return (
    <g opacity={a}>
      {glow > 0.01 && (
        <g opacity={glow}>
          <rect x={x - w / 2 - 24} y={y - h / 2 - 20} width={w + 48} height={h + 40} rx={r + 20} fill={GREEN_LIT} opacity={0.1} />
          <rect x={x - w / 2 - 10} y={y - h / 2 - 9} width={w + 20} height={h + 18} rx={r + 9} fill={GREEN_LIT} opacity={0.18} />
        </g>
      )}
      <rect x={x - w / 2 + 3} y={y - h / 2 + 6} width={w} height={h} rx={r} fill="#000" opacity={0.4} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill="#f7f9fc" stroke={GREEN_LIT} strokeWidth={Math.max(2, h * 0.04)} />
      <circle cx={x - w / 2 + h * 0.5} cy={y - mg * 0.3} r={mg} fill="none" stroke="#56627a" strokeWidth={Math.max(2.5, h * 0.06)} />
      <line x1={x - w / 2 + h * 0.5 + mg * 0.7} y1={y + mg * 0.4} x2={x - w / 2 + h * 0.5 + mg * 1.4} y2={y + mg * 1.1} stroke="#56627a" strokeWidth={Math.max(2.5, h * 0.07)} strokeLinecap="round" />
      {text && (
        <text x={tx} y={y + h * 0.17} fontSize={Math.max(20, h * 0.44)} fontWeight={600} fill={INK} opacity={textA} fontFamily="inherit">
          {text}
        </text>
      )}
      {caret && <rect x={tx + text.length * h * 0.235 + 3} y={y - h * 0.24} width={2.5} height={h * 0.48} fill={INK} opacity={0.7} />}
    </g>
  );
}

function QueueBox({ x, y, w, h, jobs, a = 1, flash = 0 }: { x: number; y: number; w: number; h: number; jobs: number; a?: number; flash?: number }) {
  if (a <= 0.003) return null;
  const blocks: ReactNode[] = [];
  const n = Math.min(5, Math.max(0, jobs));
  for (let i = 0; i < 5; i++) {
    const on = clamp01(n - i);
    blocks.push(<rect key={i} x={x + w / 2 - 34 - i * 32} y={y - h * 0.3} width={24} height={h * 0.6} rx={4} fill={i === 0 ? AMBER : '#d9a640'} opacity={on * 0.95} />);
  }
  return (
    <g opacity={a}>
      {flash > 0.01 && <rect x={x - w / 2 - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={14} fill="none" stroke={AMBER} strokeWidth={4} opacity={flash} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill="#141b29" stroke="#3a4a66" strokeWidth={2} />
      <path d={`M${x - w / 2 + 12},${y + h / 2 - 10} L${x + w / 2 - 12},${y + h / 2 - 10}`} stroke="#2c3850" strokeWidth={3} />
      {blocks}
    </g>
  );
}

/** a short sweep of a page card along a curve */
function MiniCard({ x, y, a = 1, s = 1 }: { x: number; y: number; a?: number; s?: number }) {
  if (a <= 0.003) return null;
  const w = 46 * s;
  const h = 36 * s;
  return (
    <g opacity={a}>
      <rect x={x - w / 2 + 2} y={y - h / 2 + 3} width={w} height={h} rx={5} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={5} fill={`url(#${UID}-card)`} />
      <rect x={x - w * 0.32} y={y - h * 0.22} width={w * 0.62} height={3} rx={1.5} fill={CARD_LINE} />
      <rect x={x - w * 0.32} y={y - h * 0.02} width={w * 0.46} height={3} rx={1.5} fill={CARD_LINE} />
      <rect x={x - w * 0.32} y={y + h * 0.18} width={w * 0.54} height={3} rx={1.5} fill={CARD_LINE} />
    </g>
  );
}

const fortyHide = (t: number) => win(t, T.straight, 0.6);
const along = (p0: [number, number], p1: [number, number], u: number): [number, number] => [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u)];

// stream of fetched pages, each split in two jobs
const EMITS: number[] = [T.fetched];
for (let e = T.fetched + 6.3; e < voice.at(5) - 1.2; e += 1.7) EMITS.push(e);
const arrA = (k: number) => (k === 0 ? T.riq : EMITS[k] + 1.4);
const arrB = (k: number) => (k === 0 ? T.dq : EMITS[k] + 1.4);
const RIQ_DRAIN = T.riService + 0.3;
const DQ_DRAIN = T.docService;
function queueCount(t: number, arrive: (k: number) => number, drain: number, period: number): { n: number; departed: number[] } {
  let arrived = 0;
  for (let k = 0; k < EMITS.length; k++) if (t >= arrive(k)) arrived++;
  const departed: number[] = [];
  if (t >= drain) {
    for (let j = 0; ; j++) {
      const d = drain + j * period;
      if (d > t) break;
      // a job can only leave once it has arrived
      let have = 0;
      for (let k = 0; k < EMITS.length; k++) if (d >= arrive(k)) have++;
      if (have > departed.length) departed.push(d);
    }
  }
  return { n: arrived - departed.length, departed };
}

/** line 1 shows the crawl step and its two queues larger; they settle to size as the table arrives */
function zoomAt(t: number): number {
  return lerp(1.35, 1, ease.move(clamp01((t - (voice.at(2) - 1.4)) / 1.1)));
}
function xf(p: [number, number], k: number): [number, number] {
  const dx = (80 * (k - 1)) / 0.35;
  return [300 + (p[0] - 300) * k + dx, 300 + (p[1] - 300) * k];
}
function ringPos(t: number): { x: number; y: number; r: number } {
  const L1 = voice.at(1) - 0.6;
  const k = zoomAt(t);
  const c = xf(CR, k);
  const big = ease.move(clamp01((t - L1) / (T.crawlStep - L1)));
  const settle = ease.move(clamp01((t - T.two) / 0.9));
  const x0 = lerp(SMALL_C[0], 640, big);
  const y0 = lerp(158, 300, big);
  const r0 = lerp(22, 130, big);
  return { x: lerp(x0, c[0], settle), y: lerp(y0, c[1], settle), r: lerp(r0, 50 * k, settle) };
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const nodes: ReactNode[] = [];
  const L1 = voice.at(1) - 0.6;
  const L5 = voice.at(5) - 0.5;
  const L10 = T.stepBack;

  // ───────── line 0: the wall pours into a search box ─────────
  const shrink = ease.move(clamp01((t - 0.5) / 1.3));
  const wallScale = lerp(1, SMALL_S, shrink);
  const wallC: [number, number] = [lerp(WALL_C[0], SMALL_C[0], shrink), lerp(WALL_C[1], SMALL_C[1], shrink)];
  if (t < L1 + 2) {
    const tiles: ReactNode[] = [];
    for (const tile of TILES) {
      const g = ease.move(clamp01((t - L1 - tile.i * 0.035) / 0.9));
      if (g >= 1) continue;
      const wx = wallC[0] + (tile.x - WALL_C[0]) * wallScale;
      const wy = wallC[1] + (tile.y - WALL_C[1]) * wallScale;
      const glint = t > T.every0 ? 0.25 * bump(((t - T.every0) * 0.7 + tile.c * 0.11 + tile.r * 0.07) % 1, 0.5, 0.08) : 0;
      const rp = ringPos(t);
      tiles.push(
        <Tile key={tile.i} x={lerp(wx, rp.x, g)} y={lerp(wy, rp.y, g)} w={TW * wallScale * (1 - g * 0.6)} h={TH * wallScale * (1 - g * 0.6)} fresh={Math.min(1, tile.fresh + glint)} a={1 - smooth(g * 1.4)} />,
      );
    }
    nodes.push(<g key="wall">{tiles}</g>);
    // chapter 4's row clocks and frontier ladder leave
    const oldA = 1 - smooth(t / 0.9);
    if (oldA > 0) {
      nodes.push(
        <g key="old" opacity={oldA}>
          {Array.from({ length: ROWS }, (_, r) => (
            <Dial key={r} x={X0 - TW / 2 - 34} y={Y0 + r * GY} r={18} u={((t + r * 0.3) / (1.1 + r * 0.85)) % 1} width={4} />
          ))}
        </g>,
      );
    }
    const ladA = 1 - smooth(t / 1.1);
    if (ladA > 0) {
      nodes.push(
        <g key="lad" opacity={ladA} transform={`translate(${t * 60},0)`}>
          {Array.from({ length: 8 }, (_, k) => (
            <Chip key={k} uid={UID} x={LX} y={150 + k * 46} w={128 - k * 3} h={34} tone={k < 5 ? 'chip' : 'dim'} />
          ))}
          <Txt x={LX} y={110} size={26} weight={750} spacing={1}>FRONTIER</Txt>
        </g>,
      );
    }
  }

  // the search box takes the frame
  const sbA = life(t, T.product - 0.6, L1, 0.5, 0.6);
  if (sbA > 0) {
    const sc = lerp(0.6, 1, ease.enter(clamp01((t - (T.product - 0.6)) / 0.6)));
    const out = clamp01((t - L1) / 0.6);
    const feed = t > T.every0 ? bump(((t - T.every0 - 1.05) / 0.7) % 1, 0.05, 0.12) * 0.5 : 0;
    nodes.push(
      <g key="sb" transform={`translate(${SB.x},${SB.y - out * 40}) scale(${sc}) translate(${-SB.x},${-SB.y})`}>
        <SearchBox x={SB.x} y={SB.y} w={SB.w} h={SB.h} a={sbA} glow={0.7 + feed} t={t} />
      </g>,
    );
  }
  // pages ride a conveyor into it
  const convA = life(t, T.every0 - 0.4, L1, 0.4, 0.5);
  if (convA > 0) {
    const p0: [number, number] = [SMALL_C[0] + 175, SMALL_C[1]];
    const c: [number, number] = [520, 340];
    const p1: [number, number] = [SB.x - SB.w / 2 - 6, SB.y + 10];
    const items: ReactNode[] = [];
    for (let k = 0; k < 4; k++) {
      const ph = (t - T.every0) / 1.4 - k * 0.25;
      if (ph < 0) continue;
      const u = ph % 1;
      const q = quad(p0, c, p1, u);
      items.push(<MiniCard key={k} x={q.x} y={q.y} s={0.8} a={smooth(u * 6) * (1 - smooth((u - 0.88) / 0.12))} />);
    }
    nodes.push(
      <g key="conv" opacity={convA}>
        <path d={quadPath(p0, c, p1)} fill="none" stroke="#2c3850" strokeWidth={14} strokeLinecap="round" />
        <path d={quadPath(p0, c, p1)} fill="none" stroke={GREEN} strokeWidth={3} strokeDasharray="10 12" strokeDashoffset={-t * 40} />
        {items}
      </g>,
    );
  }
  nodes.push(
    <g key="l0" opacity={life(t, 0, L1, 0.1, 0.5)}>
      <Txt x={SMALL_C[0]} y={448} size={30} weight={700} color={GREEN_LIT} opacity={win(t, T.fuel - 0.1, 0.4)}>the crawler: fuel</Txt>
      <Txt x={SB.x} y={384} size={34} weight={750} opacity={win(t, T.touch - 0.1, 0.4)}>search: what users touch</Txt>
    </g>,
  );

  // the crawler ring: small on the left, then the crawl step
  const ringA = life(t, 0.4, L5, 0.5, 0.6);
  if (ringA > 0) {
    const rp = ringPos(t);
    const leave = clamp01((t - L5) / 0.6);
    nodes.push(<Ring key="ring" uid={UID} x={rp.x} y={rp.y - leave * 30} r={rp.r} spin={t * 0.45} opacity={ringA} />);
    // pages being fetched, inside the crawl step while it is large
    const orbitA = life(t, L1 + 0.6, T.two + 0.4, 0.4, 0.4);
    if (orbitA > 0) {
      const orbit: ReactNode[] = [];
      for (let k = 0; k < 3; k++) {
        const a = t * 1.3 + (k * Math.PI * 2) / 3;
        orbit.push(<MiniCard key={k} x={rp.x + Math.cos(a) * rp.r * 0.5} y={rp.y + Math.sin(a) * rp.r * 0.5} s={rp.r / 90} a={orbitA} />);
      }
      nodes.push(<g key="orbit">{orbit}</g>);
    }
    nodes.push(<Txt key="crawlL" x={rp.x} y={rp.y + rp.r + 38} size={rp.r > 90 ? 34 : 28} weight={700} color={GREEN_LIT} opacity={life(t, T.crawlStep - 0.1, voice.end(3), 0.4, 0.5)}>crawl step</Txt>);
  }

  // ───────── line 1: two hand-offs ─────────
  const stageA = life(t, voice.at(1) - 0.2, L5, 0.5, 0.6);
  if (stageA > 0) {
    const chute = win(t, T.two, 0.8);
    const qA = life(t, T.two, L5, 0.5, 0.6);
    const ri = queueCount(t, arrA, RIQ_DRAIN, 1.7);
    const dq = queueCount(t, arrB, DQ_DRAIN, 0.9);
    const chuteA: [number, number] = [RIQ.x - RIQ.w / 2 + 4, RIQ.y];
    const chuteB: [number, number] = [DQ.x - DQ.w / 2 + 4, DQ.y];
    const k = zoomAt(t);
    const zx = (80 * (k - 1)) / 0.35;
    const zoom = `translate(${300 + zx},300) scale(${k}) translate(-300,-300)`;
    nodes.push(
      <g key="chutes" opacity={stageA} transform={zoom}>
        <path d={`M${SP[0]},${SP[1]} L${lerp(SP[0], chuteA[0], chute)},${lerp(SP[1], chuteA[1], chute)}`} stroke="#2c3850" strokeWidth={12} strokeLinecap="round" />
        <path d={`M${SP[0]},${SP[1]} L${lerp(SP[0], chuteB[0], chute)},${lerp(SP[1], chuteB[1], chute)}`} stroke="#2c3850" strokeWidth={12} strokeLinecap="round" />
        <QueueBox x={RIQ.x} y={RIQ.y} w={RIQ.w} h={RIQ.h} jobs={ri.n} a={qA} flash={bump(t, T.riq + 0.1, 0.5)} />
        <QueueBox x={DQ.x} y={DQ.y} w={DQ.w} h={DQ.h} jobs={dq.n} a={qA} flash={bump(t, T.dq + 0.1, 0.5)} />
        <Txt x={RIQ.x - 8} y={RIQ.y + 66} size={24} weight={700} color={AMBER} opacity={win(t, T.riq - 0.1, 0.4)}>reverse index queue</Txt>
        <Txt x={DQ.x} y={DQ.y - 50} size={26} weight={700} color={AMBER} opacity={win(t, T.dq - 0.1, 0.4)}>document queue</Txt>
        <Txt x={RIQ.x + RIQ.w / 2} y={RIQ.y - 48} size={24} weight={750} color={AMBER} anchor="end" opacity={life(t, T.riq, T.riq + 2.4, 0.3, 0.4)}>+1 job</Txt>
        <Txt x={DQ.x + DQ.w / 2 + 14} y={DQ.y + 56} size={24} weight={750} color={AMBER} anchor="end" opacity={life(t, T.dq, T.dq + 2.4, 0.3, 0.4)}>+1 job</Txt>
      </g>,
    );
    // pages leaving the crawl step
    const cards: ReactNode[] = [];
    EMITS.forEach((e, k) => {
      const first = k === 0;
      const go = ease.move(clamp01((t - e) / (first ? 0.8 : 0.6)));
      if (t < e) return;
      const splitAt = first ? T.oneJob : e + 0.6;
      const aStart = first ? T.oneJob : e + 0.6;
      const bStart = first ? T.dq - 1.0 : e + 0.6;
      const ua = ease.move(clamp01((t - aStart) / (arrA(k) - aStart)));
      const ub = ease.move(clamp01((t - bStart) / (arrB(k) - bStart)));
      if (t < splitAt) {
        const p = along(CR, SP, go);
        cards.push(<MiniCard key={`c${k}`} x={p[0]} y={p[1]} s={first ? 1.2 : 0.9} a={smooth(go * 3)} />);
        return;
      }
      if (ua < 1) {
        const p = along(SP, chuteA, ua);
        cards.push(<MiniCard key={`a${k}`} x={p[0]} y={p[1]} s={first ? 1.2 : 0.9} a={1 - smooth((ua - 0.8) / 0.2)} />);
      }
      if (ub < 1) {
        const p = along(SP, chuteB, ub);
        cards.push(<MiniCard key={`b${k}`} x={p[0]} y={p[1]} s={first ? 1.2 : 0.9} a={1 - smooth((ub - 0.8) / 0.2)} />);
      }
    });
    nodes.push(<g key="cards" opacity={stageA} transform={zoom}>{cards}</g>);
    // jobs leaving the queues for the services
    const jobs: ReactNode[] = [];
    ri.departed.forEach((d, j) => {
      const u = (t - d) / 1.0;
      if (u < 0 || u > 1) return;
      const p = quad([RIQ.x + RIQ.w / 2 - 34, RIQ.y], [548, RIQ.y], [TB.x0 + 4, ROW_Y[1] + 30], ease.move(u));
      jobs.push(<rect key={`r${j}`} x={p.x - 12} y={p.y - 18} width={24} height={36} rx={4} fill={AMBER} opacity={1 - smooth((u - 0.8) / 0.2)} />);
    });
    dq.departed.forEach((d, j) => {
      const u = (t - d) / 1.3;
      if (u < 0 || u > 1) return;
      const e = ease.move(u);
      const x = lerp(DQ.x + DQ.w / 2 - 34, SHELF_X, e);
      const y = e < 0.85 ? lerp(DQ.y, 454, smooth(e / 0.15)) : lerp(454, ROW_Y[3] + 24, (e - 0.85) / 0.15);
      jobs.push(<rect key={`d${j}`} x={x - 12} y={y - 18} width={24} height={36} rx={4} fill={AMBER} opacity={1 - smooth((u - 0.85) / 0.15)} />);
    });
    nodes.push(<g key="jobs" opacity={stageA}>{jobs}</g>);
    // the pipes to the services
    nodes.push(
      <g key="pipes" opacity={stageA}>
        <path d={quadPath([RIQ.x + RIQ.w / 2, RIQ.y], [548, RIQ.y], [TB.x0 - 2, ROW_Y[1] + 30], win(t, T.riService - 0.2, 0.6))} fill="none" stroke="#3a4a66" strokeWidth={3} strokeDasharray="6 6" />
        <path d={`M${DQ.x + DQ.w / 2},${DQ.y} Q${560},${454} ${600},${454} L${SHELF_X - 40},${454} Q${SHELF_X},${454} ${SHELF_X},${ROW_Y[3] + SHELF_H / 2 + 2}`} fill="none" stroke="#3a4a66" strokeWidth={3} strokeDasharray="6 6" opacity={win(t, T.docService - 0.2, 0.6)} />
      </g>,
    );
  }

  // ───────── the reverse index table (lines 2 to 9) ─────────
  const collapse = ease.move(clamp01((t - L10) / 1.3));
  const tableA = win(t, T.riService - 0.3, 0.7) * (1 - collapse);
  const dimBeyond = life(t, T.never, L10 - 0.2, 0.6, 0.6) * 0.65;
  if (tableA > 0) {
    // the flip: index → forward index → index
    const f1 = clamp01((t - (T.pagesList - 0.9)) / 0.9);
    const f2 = clamp01((t - (T.thisLists - 0.7)) / 0.7);
    const p = f1 - f2;
    const sy = Math.max(0.02, Math.abs(Math.cos(Math.PI * p)));
    const forward = p > 0.5;
    const frame = win(t, T.riService - 0.3, 0.9);
    const rowGlow = life(t, T.finds, voice.end(8), 0.4, 0.6);
    const bothU = life(t, T.both, voice.end(8), 0.4, 0.6);
    const lift = (n: number) => (t > T.ranks && (n === 7 || n === 9) ? 0.5 : 0);
    const content: ReactNode[] = [];
    content.push(<rect key="frame" x={TB.x0} y={TB.y0} width={(TB.x1 - TB.x0) * frame} height={TB.y1 - TB.y0} rx={14} fill="#101722" stroke="#33415a" strokeWidth={2} />);
    content.push(<line key="div" x1={WORD_X + 50} y1={TB.y0 + 10} x2={WORD_X + 50} y2={TB.y1 - 10} stroke="#33415a" strokeWidth={2} opacity={frame} />);
    if (rowGlow > 0) {
      content.push(<rect key="rg1" x={TB.x0 + 6} y={ROW_Y[1] - 27} width={TB.x1 - TB.x0 - 12} height={54} rx={10} fill={AMBER} opacity={0.12 * rowGlow} />);
      content.push(<rect key="rg2" x={TB.x0 + 6} y={ROW_Y[2] - 27} width={TB.x1 - TB.x0 - 12} height={54} rx={10} fill={AMBER} opacity={0.12 * rowGlow} />);
    }
    if (!forward) {
      // faint rows: other words, other pages
      const wordA = (i: number) => win(t, T.everyWord - 0.1 + i * 0.15, 0.4);
      [0, 3].forEach((r) => {
        content.push(<rect key={`fw${r}`} x={WORD_X - 40} y={ROW_Y[r] - 6} width={80} height={12} rx={6} fill="#3a4658" opacity={wordA(r)} />);
        const cols = r === 0 ? [0, 2, 3] : [1, 4];
        cols.forEach((ci, j) => content.push(<PageTile key={`ft${r}-${ci}`} x={COL_X[ci]} y={ROW_Y[r]} a={0.3 * win(t, T.list + 0.3 + j * 0.2, 0.4)} />));
      });
      const onWay = t > T.reverse7 && t < T.finds + 0.2 ? 0 : 1;
      const wc = mix(MUTED, AMBER, rowGlow);
      content.push(<Term key="wh" x={WORD_X} y={ROW_Y[1]} text="hello" a={wordA(1) * onWay} color={wc} fill="#1a2230" />);
      content.push(<Term key="ww" x={WORD_X} y={ROW_Y[2]} text="world" a={wordA(2) * onWay} color={wc} fill="#1a2230" />);
      // the page lists
      const seq: [number, number][] = [...HELLO.map((n) => [1, n] as [number, number]), ...WORLD.map((n) => [2, n] as [number, number])];
      seq.forEach(([r, n], j) => {
        const u = win(t, T.list + j * 0.2, 0.35);
        const match = n === 7 || n === 9;
        content.push(<PageTile key={`p${r}-${n}`} x={colOf(n)} y={ROW_Y[r] - (1 - u) * 14} n={n} a={u * (1 - lift(n) * 0)} dim={match ? 0 : bothU * 0.6} glow={match ? bothU * 0.7 : 0} />);
      });
      // arrows word → pages
      [1, 2].forEach((r) => content.push(<Head key={`ar${r}`} x={WORD_X + 70} y={ROW_Y[r]} a={0} s={12} color={MUTED} opacity={wordA(r)} />));
      if (bothU > 0) {
        content.push(<rect key="both" x={colOf(7) - 36} y={ROW_Y[1] - 30} width={colOf(9) - colOf(7) + 72} height={ROW_Y[2] - ROW_Y[1] + 60} rx={12} fill="none" stroke={GREEN_LIT} strokeWidth={4} opacity={bothU} />);
      }
    } else {
      // the forward index: each page lists its words
      const fwd: [number, string[]][] = [
        [2, ['hello']],
        [7, ['hello', 'world']],
        [9, ['hello', 'world']],
        [15, ['world']],
      ];
      fwd.forEach(([n, words], r) => {
        content.push(<PageTile key={`fp${n}`} x={WORD_X} y={ROW_Y[r]} n={n} />);
        content.push(<Head key={`fa${n}`} x={WORD_X + 70} y={ROW_Y[r]} a={0} s={12} color={MUTED} />);
        words.forEach((w, j) => content.push(<Term key={`fw${n}${w}`} x={COL_X[0] + 24 + j * 120} y={ROW_Y[r]} text={w} w={104} h={38} size={22} color={MUTED} fill="#1a2230" />));
      });
    }
    nodes.push(
      <g key="table" opacity={tableA * (1 - dimBeyond) * (1 - fortyHide(t))}>
        <g transform={`translate(0,${TB.cy}) scale(1,${sy}) translate(0,${-TB.cy})`}>{content}</g>
      </g>,
    );
    // header
    const fh = p > 0.5 ? smooth((p - 0.5) / 0.15) : 0;
    const headA = tableA * (1 - fh) * (1 - dimBeyond) * (1 - fortyHide(t));
    nodes.push(
      <g key="head">
        <Txt x={TB.cx} y={150} size={30} weight={750} opacity={headA * win(t, T.riService - 0.1, 0.4)}>
          reverse index <tspan fill={MUTED} fontSize={28} fontWeight={650} fillOpacity={win(t, T.everyWord - 0.1, 0.4)} strokeOpacity={win(t, T.everyWord - 0.1, 0.4)}>= word → its pages</tspan>
        </Txt>
        <Txt x={TB.cx} y={150} size={30} weight={750} opacity={tableA * fh}>
          ordinary index <tspan fill={MUTED} fontSize={28} fontWeight={650}>= page → its words</tspan>
        </Txt>
      </g>,
    );
    nodes.push(<Note key="mu" x={TB.x0} y={492} text="made-up example" opacity={tableA * life(t, T.list, T.popular, 0.4, 0.5)} />);

    // the shelf of titles and snippets
    const shelf: ReactNode[] = [];
    SHELF_PAGES.forEach((n, i) => {
      const u = win(t, DQ_DRAIN + 1.2 + i * 0.5, 0.4);
      const y = ROW_Y[i];
      const lit = n === 7 || n === 9 ? life(t, T.attaches, L10, 0.3, 0.5) : 0;
      const tHi = life(t, T.title - 0.1, T.title + 2.4, 0.3, 0.5);
      const sHi = life(t, T.snippet - 0.1, T.snippet + 2.4, 0.3, 0.5);
      if (u <= 0) return;
      shelf.push(
        <g key={n} opacity={u} transform={`translate(0,${(1 - u) * 16})`}>
          {lit > 0.01 && <rect x={SHELF_X - SHELF_W / 2 - 7} y={y - SHELF_H / 2 - 7} width={SHELF_W + 14} height={SHELF_H + 14} rx={11} fill={GREEN_LIT} opacity={0.35 * lit} />}
          <rect x={SHELF_X - SHELF_W / 2 + 3} y={y - SHELF_H / 2 + 5} width={SHELF_W} height={SHELF_H} rx={8} fill="#000" opacity={0.35} />
          <rect x={SHELF_X - SHELF_W / 2} y={y - SHELF_H / 2} width={SHELF_W} height={SHELF_H} rx={8} fill={`url(#${UID}-card)`} />
          <rect x={SHELF_X - SHELF_W / 2 + 12} y={y - 16} width={SHELF_W * 0.6} height={9} rx={3} fill={INK} />
          <rect x={SHELF_X - SHELF_W / 2 + 12} y={y + 2} width={SHELF_W * 0.78} height={5} rx={2.5} fill={CARD_LINE} />
          <rect x={SHELF_X - SHELF_W / 2 + 12} y={y + 13} width={SHELF_W * 0.64} height={5} rx={2.5} fill={CARD_LINE} />
          {tHi > 0.01 && <rect x={SHELF_X - SHELF_W / 2 + 7} y={y - 21} width={SHELF_W * 0.6 + 10} height={19} rx={5} fill="none" stroke={AMBER} strokeWidth={3} opacity={tHi} />}
          {sHi > 0.01 && <rect x={SHELF_X - SHELF_W / 2 + 7} y={y - 2} width={SHELF_W * 0.78 + 10} height={24} rx={5} fill="none" stroke={AMBER} strokeWidth={3} opacity={sHi} />}
        </g>,
      );
    });
    nodes.push(<g key="shelf" opacity={(1 - collapse) * (1 - dimBeyond) * (1 - fortyHide(t))}>{shelf}</g>);
    const shelfL = life(t, T.title - 0.1, L5, 0.4, 0.5);
    nodes.push(
      <g key="shelfL" opacity={shelfL}>
        <Txt x={1236} y={490} size={26} weight={750} anchor="end">title + snippet</Txt>
        <Txt x={1236} y={522} size={26} weight={650} color={GREEN_LIT} anchor="end" opacity={win(t, T.once - 0.1, 0.4)}>made once, at crawl time</Txt>
      </g>,
    );
    const qx = 852;
    const qy = 512;
    nodes.push(
      <g key="noq" opacity={life(t, T.notOnce - 0.3, L5, 0.4, 0.5)}>
        <rect x={qx - 54} y={qy - 20} width={108} height={40} rx={20} fill="#1d1708" stroke={AMBER} strokeWidth={2} />
        <text x={qx} y={qy + 8} fontSize={22} fontWeight={700} fill={TEXT} textAnchor="middle" fontFamily={mono}>query</text>
        <Cross x={qx} y={qy} s={26} u={win(t, T.notOnce + 0.1, 0.6)} w={6} />
      </g>,
    );
  }

  // ───────── line 5: the search path ─────────
  const pathA = life(t, L5, L10, 0.6, 0.8) * (1 - collapse);
  if (pathA > 0) {
    const typed = 'hello world'.slice(0, Math.round(11 * clamp01((t - (T.hello - 0.6)) / 0.7)));
    const labA = 1 - win(t, T.tidies, 0.5);
    nodes.push(
      <g key="path" opacity={pathA}>
        <path d={`M${CL.x + CL.w / 2},${CL.y} L${WS.x - 34},${WS.y}`} stroke="#3a4a66" strokeWidth={4} />
        <path d={`M${WS.x + 34},${WS.y} L${QS.x - QS.w / 2},${QS.y}`} stroke="#3a4a66" strokeWidth={4} opacity={1 - dimBeyond} />
        <SearchBox x={CL.x} y={CL.y} w={CL.w} h={CL.h} t={t} text={typed} glow={0.3} />
        <Host uid={UID} x={WS.x} y={WS.y} w={60} h={58} meter={false} bays={3} opacity={win(t, L5 + 0.3, 0.5)} />
        <g opacity={win(t, L5 + 0.5, 0.5) * (1 - dimBeyond)}>
          <rect x={QS.x - QS.w / 2} y={QS.y - QS.h / 2} width={QS.w} height={QS.h} rx={10} fill={HOST_DEEP} stroke="#7088c8" strokeWidth={2} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={QS.x - 40 + i * 6} y={QS.y - 15 + i * 12} width={80 - i * 12} height={6} rx={3} fill="#cdd8f5" opacity={0.6} />
          ))}
        </g>
        <Txt x={CL.x} y={182} size={24} weight={650} color={MUTED} opacity={labA * win(t, T.user - 0.1, 0.4)}>client</Txt>
        <Txt x={WS.x} y={182} size={24} weight={650} color={MUTED} opacity={labA * win(t, T.web - 0.1, 0.4)}>web server</Txt>
        <Txt x={QS.x} y={182} size={24} weight={650} color={MUTED} opacity={labA * win(t, T.query - 0.1, 0.4)}>query service</Txt>
      </g>,
    );
    // the request rides through
    const r1 = ease.move(clamp01((t - T.request) / (T.web - T.request)));
    const r2 = ease.move(clamp01((t - (T.web + 0.2)) / (T.query - T.web - 0.2)));
    if (t > T.request && t < T.query + 0.6) {
      const x = r2 > 0 ? lerp(WS.x + 30, QS.x - QS.w / 2 + 10, r2) : lerp(CL.x + CL.w / 2, WS.x - 30, r1);
      nodes.push(
        <g key="req" opacity={1 - smooth((t - T.query) / 0.5)}>
          <circle cx={x} cy={CL.y} r={16} fill={AMBER} opacity={0.25} />
          <circle cx={x} cy={CL.y} r={9} fill={AMBER} />
        </g>,
      );
    }
    // the query service lights as the request lands, then hands its terms on
    const qsHit = bump(t, T.query + 0.1, 0.5);
    if (qsHit > 0) nodes.push(<rect key="qsHit" x={QS.x - QS.w / 2 - 6} y={QS.y - QS.h / 2 - 6} width={QS.w + 12} height={QS.h + 12} rx={14} fill="none" stroke={AMBER} strokeWidth={4} opacity={qsHit} />);
  }

  // ───────── line 6: tidying the query ─────────
  const tidyA = life(t, T.tidies - 0.3, T.reverse7, 0.4, 0.4);
  const termsA = life(t, T.tidies - 0.3, T.both + 0.6, 0.4, 0.5);
  if (termsA > 0) {
    const cw = 18;
    const us = win(t, T.markup, 0.6);
    const up = win(t, T.split, 0.6);
    const ut = win(t, T.typos, 0.5);
    const uc = win(t, T.kase, 0.5);
    const fly = ease.move(clamp01((t - T.reverse7) / (T.finds - T.reverse7)));
    const x0 = 300 - 9 * cw;
    const helloX = lerp(lerp(x0 + 3 * cw, 300 - 5.5 * cw, us), 210 - 2.5 * cw, up);
    const wroldX = lerp(lerp(x0 + 13 * cw, 300 + 0.5 * cw, us), 390 - 2.5 * cw, up);
    const y = 322;
    const tagA = 1 - us;
    const tagRed = clamp01((t - (T.markup - 0.3)) / 0.3);
    const tagColor = mix(MUTED, RED, tagRed);
    const pill = up;
    const hx = lerp(210, WORD_X, fly);
    const hy = lerp(y, ROW_Y[1], fly);
    const wx = lerp(390, WORD_X, fly);
    const wy = lerp(y, ROW_Y[2], fly);
    const typoRed = clamp01((t - (T.typos - 0.4)) / 0.3) * (1 - ut);
    nodes.push(
      <g key="tidy">
        <Note x={300} y={258} text="an example query" anchor="middle" opacity={tidyA} />
        {pill < 0.02 && (
          <g opacity={tidyA}>
            <Txt x={x0} y={y + 10} size={30} weight={700} font={mono} anchor="start" color={tagColor} opacity={tagA}>{'<b>'}</Txt>
            <Txt x={helloX} y={y + 10} size={30} weight={700} font={mono} anchor="start">Hello</Txt>
            <Txt x={lerp(x0 + 8 * cw, helloX + 5 * cw, us)} y={y + 10} size={30} weight={700} font={mono} anchor="start" color={tagColor} opacity={tagA}>{'</b>'}</Txt>
            <Txt x={wroldX} y={y + 10} size={30} weight={700} font={mono} anchor="start">Wrold</Txt>
          </g>
        )}
        {pill >= 0.02 && (
          <g opacity={termsA}>
            <Term x={hx} y={hy} text={uc > 0.5 ? 'hello' : 'Hello'} w={lerp(lerp(80, 120, pill), 104, fly)} h={lerp(lerp(36, 46, pill), 40, fly)} size={lerp(26, 24, fly)} a={1 - smooth((t - T.finds) / 0.25)} />
            <Term x={wx} y={wy} text={ut > 0.5 ? 'world' : 'Wrold'} w={lerp(lerp(80, 120, pill), 104, fly)} h={lerp(lerp(36, 46, pill), 40, fly)} size={lerp(26, 24, fly)} a={1 - smooth((t - T.finds) / 0.25)} red={typoRed} />
            {ut > 0 && ut < 1 && <rect x={wx - 66} y={wy - 29} width={132} height={58} rx={29} fill="none" stroke={GREEN_LIT} strokeWidth={4} opacity={1 - ut} />}
            {uc > 0 && uc < 1 && <rect x={hx - 66} y={hy - 29} width={132} height={58} rx={29} fill="none" stroke={GREEN_LIT} strokeWidth={4} opacity={1 - uc} />}
          </g>
        )}
        <g opacity={tidyA}>
          <Txt x={300} y={420} size={26} weight={750} color="#5d6a80">
            {(
              [
                ['markup', T.markup],
                ['terms', T.split],
                ['typos', T.typos],
                ['case', T.kase],
              ] as [string, number][]
            ).map(([w, at], i) => (
              <tspan key={w} fill={t >= at - 0.1 ? GREEN_LIT : '#5d6a80'}>
                {i > 0 ? ' › ' : ''}
                {w}
              </tspan>
            ))}
          </Txt>
        </g>
      </g>,
    );
  }

  // ───────── line 7: both terms, ranked ─────────
  const rankA = life(t, T.both - 0.1, T.attaches - 0.4, 0.4, 0.5);
  if (rankA > 0 || (t > T.ranks && t < T.attaches + 0.2)) {
    const liftU = ease.move(clamp01((t - T.ranks) / 0.7));
    const bar = (n: number) => win(t, T.ranks + 0.3 + (n === 9 ? 0.2 : 0), 0.7);
    const slot = (n: number): [number, number] => [110, n === 7 ? 330 : 394];
    const toShelf = ease.move(clamp01((t - (T.attaches - 0.7)) / 0.7));
    const tiles: ReactNode[] = [];
    [7, 9].forEach((n) => {
      const sx = colOf(n);
      const sy = (ROW_Y[1] + ROW_Y[2]) / 2;
      const [lx, ly] = slot(n);
      let x = lerp(sx, lx, liftU);
      let y = lerp(sy, ly, liftU) - Math.sin(liftU * Math.PI) * 60;
      if (toShelf > 0) {
        const q = quad([lx, ly], [700, 110], [SHELF_X - SHELF_W / 2 - 10, ROW_Y[SHELF_PAGES.indexOf(n)]], toShelf);
        x = q.x;
        y = q.y;
      }
      if (t > T.ranks && toShelf < 1) tiles.push(<PageTile key={n} x={x} y={y} n={n} glow={bump(t, T.winners + 0.15, 0.5)} a={1 - smooth((toShelf - 0.85) / 0.15)} />);
    });
    nodes.push(
      <g key="rank">
        <g opacity={rankA}>
          <Txt x={300} y={262} size={28} weight={750}>
            hello AND world → pages 7, 9
          </Txt>
          <rect x={150} y={316} width={320 * bar(7)} height={28} rx={6} fill={GREEN_LIT} />
          <rect x={150} y={380} width={210 * bar(9)} height={28} rx={6} fill={GREEN} />
          <Txt x={300} y={458} size={26} weight={700} color={GREEN_LIT} opacity={win(t, T.ranks - 0.1, 0.4)}>ranked: 7, then 9</Txt>
        </g>
        {tiles}
      </g>,
    );
  }

  // ───────── line 8: titles and snippets attach; the results page ─────────
  const resA = life(t, T.results - 0.5, T.popular, 0.4, 0.5);
  if (resA > 0) {
    const rows: ReactNode[] = [];
    [7, 9].forEach((n, i) => {
      const u = ease.move(clamp01((t - (T.results - 0.5 + i * 0.35)) / 0.8));
      const ty = 318 + i * 96;
      const fromY = ROW_Y[SHELF_PAGES.indexOf(n)];
      const x = lerp(SHELF_X - 220, 80, u);
      const y = lerp(fromY, ty, u);
      rows.push(
        <g key={n} opacity={smooth(u * 2.5)}>
          <Txt x={x} y={y} size={26} weight={800} anchor="start">{`page ${n}: title`}</Txt>
          <rect x={x} y={y + 14} width={360} height={7} rx={3.5} fill="#7d8aa0" />
          <rect x={x} y={y + 28} width={290} height={7} rx={3.5} fill="#7d8aa0" />
          {i === 0 && <Txt x={x + 372} y={y + 34} size={20} weight={500} italic color={MUTED} anchor="start">snippet</Txt>}
          <rect x={x} y={y + 44} width={150} height={6} rx={3} fill={GREEN_LIT} opacity={0.8} />
        </g>,
      );
    });
    nodes.push(
      <g key="res" opacity={resA}>
        <rect x={56} y={226} width={490} height={250} rx={14} fill="#0f151f" stroke="#2c3850" strokeWidth={2} opacity={win(t, T.results - 0.3, 0.4)} />
        <Txt x={80} y={266} size={28} weight={750} anchor="start" color={GREEN_LIT} opacity={win(t, T.results - 0.1, 0.4)}>results page</Txt>
        {rows}
      </g>,
    );
  }

  // ───────── line 9: the memory cache ─────────
  const cacheA = life(t, T.cache - 0.5, L10 + 0.2, 0.5, 0.6) * (1 - collapse);
  if (cacheA > 0) {
    const slide = ease.move(clamp01((t - (T.cache - 0.5)) / 0.8));
    const mx = lerp(MC.x - 120, MC.x, slide);
    nodes.push(
      <g key="cache" opacity={cacheA}>
        <path d={`M${WS.x},${WS.y + 30} Q${WS.x},${MC.y} ${mx - MC.w / 2},${MC.y}`} fill="none" stroke="#3a4a66" strokeWidth={4} />
        <rect x={mx - MC.w / 2} y={MC.y - MC.h / 2} width={MC.w} height={MC.h} rx={10} fill="#1a2a1a" stroke={GREEN_LIT} strokeWidth={2.5} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={mx - MC.w / 2 + 16 + i * 19} y={MC.y - 16} width={12} height={10} rx={2} fill={GREEN_LIT} opacity={0.7} />
        ))}
        <Txt x={mx} y={MC.y + 20} size={22} weight={700} color={TEXT} halo={false}>cache</Txt>
      </g>,
    );
    // a repeat request: client → web server → cache, and the answer straight back
    const trips: ReactNode[] = [];
    for (let k = 0; k < 4; k++) {
      const s0 = T.repeats - 0.9 + k * 2.6;
      const u = (t - s0) / 2.0;
      if (u < 0 || u > 1 || s0 > L10 - 0.6) continue;
      const pts: [number, number][] = [
        [CL.x + CL.w / 2, CL.y],
        [WS.x, WS.y],
        [WS.x, MC.y - 10],
        [MC.x - MC.w / 2, MC.y],
      ];
      const go = u < 0.45;
      const v = go ? u / 0.45 : (u - 0.55) / 0.45;
      if (!go && u < 0.55) continue;
      const seg = clamp01(v) * 3;
      const i = Math.min(2, Math.floor(seg));
      const a = go ? pts[i] : pts[3 - i];
      const b = go ? pts[i + 1] : pts[2 - i];
      const p = along(a, b, seg - i);
      trips.push(<circle key={k} cx={p[0]} cy={p[1]} r={9} fill={go ? AMBER : GREEN_LIT} />);
    }
    nodes.push(<g key="trips" opacity={cacheA}>{trips}</g>);
    nodes.push(<Txt key="rep" x={300} y={318} size={26} weight={700} color={GREEN_LIT} opacity={life(t, T.straight - 0.1, L10, 0.4, 0.5)}>a repeat: answered from memory</Txt>);
    // reading 1 MB, to scale
    const cmpA = life(t, T.straight, L10, 0.5, 0.5);
    const unit = 330 / 80;
    const rowsCmp: [string, number, string][] = [
      ['memory', 1, '250 µs'],
      ['SSD', 4, '4×'],
      ['disk', 80, '80× longer'],
    ];
    nodes.push(
      <g key="cmp" opacity={cmpA}>
        <Txt x={80} y={372} size={24} weight={700} anchor="start">1 MB from</Txt>
        {rowsCmp.map(([name, k, val], i) => {
          const u = win(t, T.straight + 0.2 + i * 0.4, 0.6);
          const y = 408 + i * 34;
          const w = Math.max(4, k * unit * u);
          return (
            <g key={name} opacity={smooth(u * 3)}>
              <rect x={80} y={y - 10} width={w} height={20} rx={4} fill={i === 0 ? GREEN_LIT : i === 1 ? AMBER : RED} />
              <Txt x={80 + w + 12} y={y + 8} size={22} weight={700} anchor="start">{`${name} ${val}`}</Txt>
            </g>
          );
        })}
      </g>,
    );
  }

  // 40,000 searches a second: lands on its words, then becomes the last frame's right-hand number
  const fortyA = win(t, T.forty - 0.15, 0.3);
  if (fortyA > 0) {
    const mv = ease.move(clamp01((t - L10) / 1.2));
    const plateA = (1 - mv) * fortyA;
    const x = lerp(810, 1125, mv);
    const y = lerp(300, 300, mv);
    const size = lerp(96, 60, mv);
    const outA = win(t, T.solved - 0.1, 0.4);
    nodes.push(
      <g key="forty">
        <rect x={600} y={196} width={420} height={232} rx={16} fill="#0b1018" stroke="#2c3850" strokeWidth={2} opacity={plateA * 0.96} />
        <Txt x={x} y={y} size={size} weight={800} opacity={fortyA}>40,000</Txt>
        <Txt x={x} y={y + lerp(44, 38, mv)} size={lerp(28, 24, mv)} weight={650} color={GREEN_LIT} opacity={fortyA}>searches / second</Txt>
        <Note x={x} y={y + lerp(76, 68, mv)} text="(assumed)" anchor="middle" opacity={fortyA * (1 - outA)} />
        <Note x={x} y={y + 68} text="out (assumed)" anchor="middle" opacity={outA} />
        <Txt x={810} y={404} size={22} weight={600} color={MUTED} opacity={fortyA * (1 - win(t, L10 - 0.1, 0.3))}>100 billion ÷ 2.5 million s</Txt>
      </g>,
    );
  }

  // ───────── lines 10 to 12: the ring ─────────
  if (t > L10 - 0.2) {
    const draw = win(t, L10 + 0.1, 1.4);
    const circ = 2 * Math.PI * RR;
    const ringNodes: ReactNode[] = [];
    ringNodes.push(<circle key="track" cx={RC[0]} cy={RC[1]} r={RR} fill="none" stroke="#1f3324" strokeWidth={12} strokeDasharray={`${circ * draw} ${circ}`} transform={`rotate(-90 ${RC[0]} ${RC[1]})`} />);
    ringNodes.push(<circle key="flow" cx={RC[0]} cy={RC[1]} r={RR} fill="none" stroke={GREEN} strokeWidth={3} strokeDasharray="8 14" strokeDashoffset={-t * 30} opacity={draw * 0.8} />);
    // the dot's angle along the ring
    const hops: [number, number, number][] = [
      [T.polite - 1.2, T.polite, 1],
      [T.signature - 1.1, T.signature, 2],
      [T.clock - 1.2, T.clock, 3],
      [T.feeds - 1.3, T.feeds, 4],
      [T.feeds + 1.4, voice.at(12) - 0.1, 5],
    ];
    let idx = 0;
    for (const [a, b, k] of hops) {
      if (t >= b) idx = k;
      else if (t > a) {
        idx = k - 1 + ease.move((t - a) / (b - a));
        break;
      } else break;
    }
    const lastLap = ease.move(clamp01((t - (T.solved - 0.4)) / (T.honest + 1.3 - (T.solved - 0.4))));
    const angle = -Math.PI / 2 + (idx / 5) * Math.PI * 2 + lastLap * Math.PI * 2;
    const dotA = win(t, T.oneMore - 0.1, 0.4);
    const litAt = [T.frontier, T.polite, T.signature, T.clock, T.feeds];
    const names = ['ranked frontier', 'polite fetch', 'no duplicates', 'fresh by clock', 'index'];
    const comeIn = (i: number) => ease.move(clamp01((t - (L10 + 0.3 + i * 0.18)) / 1.1));
    const from: [number, number][] = [
      [640, -80],
      [1360, 200],
      [900, 820],
      [300, 820],
      [TB.cx, TB.cy],
    ];
    const stations: ReactNode[] = [];
    ST.forEach(([sx, sy], i) => {
      const u = comeIn(i);
      if (u <= 0) return;
      const x = lerp(from[i][0], sx, u);
      const y = lerp(from[i][1], sy, u);
      const lit = t >= litAt[i] - 0.1 ? 0.45 + 0.55 * bump(t, litAt[i] + 0.2, 0.9) : 0;
      const icon: ReactNode[] = [];
      if (i === 0) [0, 1, 2].forEach((k) => icon.push(<Chip key={k} uid={UID} x={x} y={y - 20 + k * 20} w={72 - k * 12} h={16} tone={k < 2 ? 'chip' : 'dim'} />));
      if (i === 1) {
        icon.push(<Host key="h" uid={UID} x={x - 6} y={y + 2} w={44} h={46} meter={false} bays={2} />);
        icon.push(<Dial key="d" x={x + 22} y={y - 20} r={12} u={((t - L10) / 1.6) % 1} width={3.5} />);
      }
      if (i === 2) {
        icon.push(<rect key="r" x={x - 38} y={y - 16} width={64} height={32} rx={6} fill="#e9eef4" />);
        icon.push(<Barcode key="b" x={x - 32} y={y - 10} w={52} h={20} bars={barsFor('ch5ring')} />);
        icon.push(<Cross key="c" x={x + 28} y={y} s={11} w={4.5} />);
      }
      if (i === 3) icon.push(<Dial key="d" x={x} y={y} r={24} u={((t - L10) / 3.2) % 1} width={6} />);
      if (i === 4) {
        [0, 1].forEach((r) =>
          [0, 1, 2].forEach((c) => icon.push(<rect key={`${r}${c}`} x={x - 34 + c * 24} y={y - 18 + r * 20} width={20} height={16} rx={3} fill={c === 0 ? AMBER : '#e9eef4'} opacity={c === 0 ? 0.85 : 1} />)),
        );
      }
      stations.push(
        <g key={i} opacity={smooth(u * 2)}>
          {lit > 0.01 && <circle cx={x} cy={y} r={50} fill={GREEN_LIT} opacity={0.18 * lit} />}
          <circle cx={x} cy={y} r={42} fill="#0f151f" stroke={lit > 0.01 ? GREEN_LIT : '#2c3850'} strokeWidth={lit > 0.01 ? 3 : 2} />
          {icon}
        </g>,
      );
    });
    const labelPos: [number, number, 'start' | 'middle' | 'end'][] = [
      [ST[0][0], ST[0][1] - 56, 'middle'],
      [ST[1][0] + 54, ST[1][1] + 8, 'start'],
      [ST[2][0] + 26, ST[2][1] + 72, 'middle'],
      [ST[3][0] - 26, ST[3][1] + 72, 'middle'],
      [ST[4][0] - 54, ST[4][1] + 8, 'end'],
    ];
    const labels = names.map((n, i) => (
      <Txt key={n} x={labelPos[i][0]} y={labelPos[i][1]} size={26} weight={750} anchor={labelPos[i][2]} color={GREEN_LIT} opacity={win(t, litAt[i] - 0.1, 0.4)}>
        {n}
      </Txt>
    ));
    const dot = (() => {
      const x = RC[0] + RR * Math.cos(angle);
      const y = RC[1] + RR * Math.sin(angle);
      return (
        <g opacity={dotA}>
          <circle cx={x} cy={y} r={20} fill={GREEN_LIT} opacity={0.25} />
          <circle cx={x} cy={y} r={11} fill={GREEN_LIT} />
        </g>
      );
    })();
    // the index answers the next search
    const feedArrow = win(t, T.answers - 0.2, 0.7);
    const boxA = win(t, L10 + 0.4, 0.8);
    nodes.push(
      <g key="ringStage">
        {ringNodes}
        {feedArrow > 0 && (
          <g opacity={feedArrow}>
            <path d={`M${ST[4][0] + 44},${ST[4][1] + 12} Q${560},${292} ${RC[0] - 100},${RC[1]}`} fill="none" stroke={GREEN_LIT} strokeWidth={4} />
            <Head x={RC[0] - 98} y={RC[1]} a={0.12} s={14} />
          </g>
        )}
        <SearchBox x={RC[0]} y={RC[1]} w={180} h={50} t={t} a={boxA} glow={0.4 + 0.5 * bump(t, T.answers + 0.4, 0.8)} />
        {stations}
        {labels}
        {dot}
        <Txt x={RC[0]} y={RC[1] - 46} size={28} weight={750} opacity={win(t, T.oneLoop - 0.1, 0.4)}>one loop,</Txt>
        <Txt x={RC[0]} y={RC[1] + 64} size={28} weight={750} color={GREEN_LIT} opacity={win(t, T.honest - 0.1, 0.4)}>kept honest</Txt>
      </g>,
    );
    // pages in, searches out
    const inA = win(t, T.solved - 0.1, 0.5);
    const outArrow = win(t, T.solved + 0.2, 0.6);
    const pk = (x0: number, x1: number, y: number, k: number, color: string) => {
      const u = ((t - T.solved) / 1.2 + k / 3) % 1;
      return <circle key={`${x0}-${k}`} cx={lerp(x0, x1, u)} cy={y} r={6} fill={color} opacity={smooth(u * 5) * (1 - smooth((u - 0.85) / 0.15))} />;
    };
    nodes.push(
      <g key="io">
        <g opacity={inA}>
          <Txt x={165} y={300} size={60} weight={800}>1,600</Txt>
          <Txt x={165} y={338} size={24} weight={650} color={GREEN_LIT}>pages / second</Txt>
          <Note x={165} y={368} text="in (assumed)" anchor="middle" />
          <path d={`M${262},${RC[1]} L${RC[0] - RR - 14},${RC[1]}`} stroke={GREEN_LIT} strokeWidth={4} />
          <Head x={RC[0] - RR - 10} y={RC[1]} a={0} s={14} />
          {[0, 1, 2].map((k) => pk(262, RC[0] - RR - 20, RC[1], k, CHIP))}
        </g>
        <g opacity={outArrow}>
          <path d={`M${RC[0] + 94},${RC[1]} L${1006},${RC[1]}`} stroke={GREEN_LIT} strokeWidth={4} />
          <Head x={1010} y={RC[1]} a={0} s={14} />
          {[0, 1, 2].map((k) => pk(RC[0] + 100, 1000, RC[1], k, AMBER))}
        </g>
      </g>,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />
      {nodes}
    </g>
  );
}

export const vizScene = () => scene;
