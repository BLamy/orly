// The Web Crawler, chapter 1: a globe of a billion linked pages collapses into one ranked ladder, the frontier, and
// the green crawler ring runs the loop on it: pop the top chip, fetch it into a page card, drop its children back in
// by rank, stamp a barcode row into crawled links. Once slowly, once fast, then a churn across a map of the web.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  Barcode,
  CHIP,
  CHIP_DEEP,
  Card,
  CastDefs,
  Chip,
  Cross,
  GREEN,
  GREEN_LIT,
  Glow,
  Head,
  LADDER,
  MUTED,
  Note,
  Ring,
  TEXT,
  Txt,
  barsFor,
  bump,
  clamp01,
  lerp,
  life,
  mono,
  quad,
  quadPath,
  slotA,
  slotH,
  slotTone,
  slotW,
  slotY,
  smooth,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'sds-web-crawler-1';
const D = voice.duration;
const G = LADDER;

// ───────────────────────── the words that move things ─────────────────────────
const T = {
  billion: voice.on(0, 'billion'),
  pages: voice.on(0, 'pages'),
  oneList: voice.on(1, 'one list'),
  linksToCrawl: voice.on(1, 'links to crawl'),
  ranked: voice.on(1, 'ranked'),
  overall: voice.on(1, 'overall'),
  frontier: voice.on(1, 'frontier'),
  everything: voice.on(1, 'everything'),
  portals: voice.on(2, 'big portals'),
  sorted: voice.on(2, 'sorted set'),
  most: voice.on(2, 'most promising'),
  crawler: voice.on(3, 'crawler'),
  take: voice.on(3, 'take the top'),
  fetches: voice.on(4, 'fetches'),
  content: voice.on(4, 'content'),
  child: voice.on(4, 'child'),
  added: voice.on(5, 'added back'),
  slotted: voice.on(5, 'slotted'),
  webFeeds: voice.on(5, 'the web feeds'),
  comesOff: voice.on(6, 'comes off'),
  stamped: voice.on(6, 'stamped'),
  crawled: voice.on(6, 'crawled links'),
  signature: voice.on(6, 'signature'),
  sig2: voice.on(7, 'signature'),
  hold: voice.on(7, 'hold'),
  repeats: voice.on(8, 'repeats'),
  pop: voice.on(8, 'pop'),
  fetchIt: voice.on(8, 'fetch it'),
  harvest: voice.on(8, 'harvest'),
  stamp: voice.on(8, 'stamp'),
  machine: voice.on(9, 'takes over'),
  graph: voice.on(9, 'graph lights'),
  plans: voice.on(10, 'plans'),
  web10: voice.on(10, 'the web'),
  rankingIs: voice.on(10, 'ranking'),
  fleet: voice.on(11, 'fleet'),
  sixteen: voice.on(11, 'sixteen hundred'),
  four: voice.on(11, 'four billion'),
  rankedList: voice.on(12, 'ranked list'),
  oneLoop: voice.on(12, 'one loop'),
  twoTables: voice.on(12, 'two tables'),
};

// ───────────────────────── places ─────────────────────────
const RH: [number, number] = [614, 156]; // where the ring waits beside the top of the ladder
const W: [number, number] = [700, 318]; // where a page is fetched and opened
const TABLE = { x: 1062, w: 330, y0: 198, gap: 46, head: 148 };
const rowY = (k: number) => TABLE.y0 + k * TABLE.gap;
const CONTENT: [number, number] = [1000, 200];
const KIDS: [number, number][] = [
  [1000, 318],
  [1000, 374],
  [1000, 430],
];

// ───────────────────────── the frontier as data ─────────────────────────
interface Link {
  id: string;
  label: string;
  score: number;
}
const LINKS = new Map<string, Link>();
const link = (label: string, score: number): Link => {
  const l = { id: label, label, score };
  LINKS.set(label, l);
  return l;
};
const START = [
  link('yahoo.com', 100),
  link('dmoz.org', 96),
  link('wiki.org', 80),
  link('news.net', 72),
  link('maps.io', 64),
  link('blog.dev', 55),
  link('shop.biz', 47),
  link('docs.org', 40),
  link('recipes.com', 38),
  link('games.io', 35),
  link('poems.net', 31),
  link('cars.biz', 28),
  link('farm.org', 25),
  link('tide.net', 22),
];
const DROPPED = link('music.fm', 68); // the chip dropped in to show the sorted set
const LAP0_KIDS = [link('sports.com', 90), link('films.net', 70), link('travel.org', 66)];
const LAP1_KIDS = [link('arts.org', 85), link('science.edu', 75)];
const SHUFFLED = ['news.net', 'yahoo.com', 'blog.dev', 'dmoz.org', 'docs.org', 'wiki.org', 'shop.biz', 'maps.io'];

const byScore = (ids: string[]) => [...ids].sort((a, b) => (LINKS.get(b)?.score ?? 0) - (LINKS.get(a)?.score ?? 0));
const GHOST = 'ghost';

/** A change of the ladder: who is on which rung before and after, and where newcomers fly in from. */
interface Ev {
  at: number;
  dur: number;
  before: string[];
  after: string[];
  from?: Record<string, [number, number]>;
  delay?: Record<string, number>;
}
const EVENTS: Ev[] = [];

// The web map for the churn: one node per page the churn visits, plus a few never reached.
const MAP = { x0: 572, x1: 872, y0: 258, y1: 478 };
const mapRand = mulberry32(7);
const MAP_NODES: [number, number][] = [];
while (MAP_NODES.length < 26) {
  const x = MAP.x0 + mapRand() * (MAP.x1 - MAP.x0);
  const y = MAP.y0 + mapRand() * (MAP.y1 - MAP.y0);
  if (MAP_NODES.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 > 48 ** 2)) MAP_NODES.push([x, y]);
}
{
  // put them in the order the churn reaches them: a wander from near to near, never a plan
  const left = MAP_NODES.splice(0);
  left.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  let cur = left.shift() as [number, number];
  MAP_NODES.push(cur);
  while (left.length) {
    left.sort((a, b) => (a[0] - cur[0]) ** 2 + (a[1] - cur[1]) ** 2 - ((b[0] - cur[0]) ** 2 + (b[1] - cur[1]) ** 2));
    const pick = left.length > 1 && mapRand() < 0.35 ? 1 : 0;
    cur = left.splice(pick, 1)[0];
    MAP_NODES.push(cur);
  }
}
const MAP_EDGES: [number, number][] = [];
MAP_NODES.forEach((p, i) => {
  const near = MAP_NODES.map((q, j) => ({ j, d: (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 }))
    .filter((o) => o.j !== i)
    .sort((a, b) => a.d - b.d)
    .slice(0, 2);
  near.forEach(({ j }) => {
    if (!MAP_EDGES.some(([a, b]) => (a === i && b === j) || (a === j && b === i))) MAP_EDGES.push([i, j]);
  });
});

interface Lap {
  top: string;
  kids: Link[];
  big: boolean;
  node: number; // -1 for the two laps opened at W
  pop: [number, number];
  fetch: [number, number];
  harvest: [number, number];
  insert: [number, number];
  remove: [number, number];
  stamp: [number, number];
}
const LAPS: Lap[] = [];

const CHURN_NAMES = [
  'jobs.net', 'pets.org', 'art.fm', 'tech.io', 'food.com', 'math.edu', 'film.org', 'bank.biz', 'home.net', 'golf.com',
  'tea.org', 'auto.io', 'city.gov', 'moon.edu', 'ski.net', 'zoo.org', 'band.fm', 'sea.io', 'rail.net', 'bike.org',
  'opera.fm', 'chess.io', 'yoga.net', 'kite.org', 'wine.biz', 'snow.io', 'lamp.net', 'star.edu', 'boat.org', 'mint.io',
  'jazz.fm', 'cafe.net', 'hill.org', 'leaf.io', 'rock.fm', 'surf.net',
];
const CHURN_START = T.machine;
const CHURN_P = 0.74;
const CHURN_N = 17;

{
  // before the loop: the chips arrive unordered, sort, and one more is dropped in
  EVENTS.push({
    at: T.linksToCrawl,
    dur: 0.9,
    before: [],
    after: SHUFFLED,
    from: Object.fromEntries(SHUFFLED.map((id, i) => [id, [G.x + ((i * 37) % 50) - 25, 140 + ((i * 131) % 330)] as [number, number]])),
    delay: Object.fromEntries(SHUFFLED.map((id, i) => [id, i * 0.05])),
  });
  const all0 = START.map((l) => l.id);
  EVENTS.push({ at: T.ranked, dur: 1.3, before: SHUFFLED, after: all0 });
  const withDrop = byScore([...all0, DROPPED.id]);
  EVENTS.push({ at: T.sorted + 0.1, dur: 1.2, before: all0, after: withDrop, from: { [DROPPED.id]: [760, 300] } });

  let list = withDrop;
  const lap = (l: Omit<Lap, 'top'>) => {
    const top = list[0];
    const rest = list.slice(1);
    EVENTS.push({ at: l.pop[0], dur: l.pop[1], before: list, after: [GHOST, ...rest] });
    const withKids = byScore([...rest, ...l.kids.map((k) => k.id)]);
    const from: Record<string, [number, number]> = {};
    const delay: Record<string, number> = {};
    l.kids.forEach((k, i) => {
      from[k.id] = l.big ? KIDS[i] : l.node >= 0 ? MAP_NODES[l.node] : [W[0] + 160, W[1] - 36 + i * 72];
      delay[k.id] = i * (l.insert[1] * 0.18);
    });
    EVENTS.push({ at: l.insert[0], dur: l.insert[1], before: [GHOST, ...rest], after: [GHOST, ...withKids], from, delay });
    EVENTS.push({ at: l.remove[0], dur: l.remove[1], before: [GHOST, ...withKids], after: withKids });
    LAPS.push({ top, ...l });
    list = withKids;
  };

  lap({
    kids: LAP0_KIDS,
    big: true,
    node: -1,
    pop: [T.take, 0.9],
    fetch: [T.fetches, 1.2],
    harvest: [T.content, 3.0],
    insert: [T.added, 1.8],
    remove: [T.comesOff, 0.8],
    stamp: [T.stamped, 1.0],
  });
  lap({
    kids: LAP1_KIDS,
    big: false,
    node: -1,
    pop: [T.pop, 0.55],
    fetch: [T.fetchIt, 0.5],
    harvest: [T.harvest, 0.45],
    insert: [T.harvest + 0.5, 0.55],
    remove: [T.stamp, 0.5],
    stamp: [T.stamp, 0.6],
  });
  const rand = mulberry32(42);
  let name = 0;
  for (let j = 0; j < CHURN_N; j++) {
    const a = CHURN_START + j * CHURN_P;
    const P = CHURN_P;
    const parent = LINKS.get(list[0])?.score ?? 50;
    const kids = [0, 1].map(() => link(CHURN_NAMES[name++ % CHURN_NAMES.length], Math.max(12, parent - 6 - rand() * 34)));
    lap({
      kids,
      big: false,
      node: j,
      pop: [a, P * 0.16],
      fetch: [a + P * 0.17, P * 0.22],
      harvest: [a + P * 0.4, P * 0.1],
      insert: [a + P * 0.5, P * 0.24],
      remove: [a + P * 0.76, P * 0.18],
      stamp: [a + P * 0.76, P * 0.22],
    });
  }
}
const CHURN_END = LAPS[LAPS.length - 1].stamp[0] + LAPS[LAPS.length - 1].stamp[1];

/** the rows stamped into crawled links, oldest first */
const STAMPS = LAPS.map((l) => ({ at: l.stamp[0], dur: l.stamp[1], label: l.top, bars: barsFor(l.top) }));

// ───────────────────────── the globe of line 0 ─────────────────────────
const N_DOTS = 640;
const GLOBE = { x: 420, y: 330, r: 226 };
const gRand = mulberry32(2024);
const DOTS = Array.from({ length: N_DOTS }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / N_DOTS;
  const rr = Math.sqrt(1 - y * y);
  const th = i * 2.399963;
  return {
    p: [rr * Math.cos(th), y, rr * Math.sin(th)] as [number, number, number],
    order: gRand(),
    col: [G.x + (gRand() - 0.5) * 70, 132 + gRand() * 350] as [number, number],
    delay: gRand() * 0.6,
  };
});
const DOT_EDGES: [number, number][] = [];
DOTS.forEach((d, i) => {
  const near = DOTS.map((e, j) => ({ j, dd: (d.p[0] - e.p[0]) ** 2 + (d.p[1] - e.p[1]) ** 2 + (d.p[2] - e.p[2]) ** 2 }))
    .filter((o) => o.j > i)
    .sort((a, b) => a.dd - b.dd)
    .slice(0, 2);
  near.forEach(({ j }) => DOT_EDGES.push([i, j]));
});
// how many hops each dot is from the page the spreading starts at
const DEPTH = (() => {
  const adj: number[][] = DOTS.map(() => []);
  DOT_EDGES.forEach(([a, b]) => {
    adj[a].push(b);
    adj[b].push(a);
  });
  const depth = DOTS.map(() => Infinity);
  const start = Math.floor(N_DOTS * 0.42);
  depth[start] = 0;
  const q = [start];
  while (q.length) {
    const v = q.shift() as number;
    for (const w of adj[v]) if (depth[w] === Infinity) {
      depth[w] = depth[v] + 1;
      q.push(w);
    }
  }
  return depth;
})();
const MAX_DEPTH = Math.max(...DEPTH.filter((d) => Number.isFinite(d)));

// ───────────────────────── the timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  // "Hold that thought": lean in on the signature, then back
  return { tl, clock, cam };
}
const scene = buildScene();

// ───────────────────────── where everything is at time t ─────────────────────────
interface Placed {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  a: number;
  idx: number;
  flash: number;
}
const ranked = (t: number) => win(t, T.ranked, 1.3);
const uniformW = 200;
const uniformH = 36;
function sizeAt(t: number, idx: number) {
  const r = ranked(t);
  return { w: lerp(uniformW, slotW(G, idx), r), h: lerp(uniformH, slotH(G, idx), r) };
}

function ladderAt(t: number): Placed[] {
  let ev = EVENTS[0];
  for (const e of EVENTS) if (e.at <= t) ev = e;
  if (t < EVENTS[0].at) return [];
  const u = clamp01((t - ev.at) / ev.dur);
  const eu = ease.move(u);
  const out: Placed[] = [];
  const maxDelay = Math.max(0, ...Object.values(ev.delay ?? {}));
  ev.after.forEach((id, ia) => {
    const ib = ev.before.indexOf(id);
    if (ib >= 0) {
      const idx = lerp(ib, ia, eu);
      const s = sizeAt(t, idx);
      out.push({ id, x: G.x, y: slotY(G, idx), ...s, a: slotA(G, idx), idx, flash: 0 });
    } else {
      const from = ev.from?.[id];
      const d = ev.delay?.[id] ?? 0;
      const lu = clamp01((t - ev.at - d) / Math.max(0.2, ev.dur - maxDelay));
      const s = sizeAt(t, ia);
      if (id === GHOST) {
        out.push({ id, x: G.x, y: slotY(G, ia), ...s, a: 1, idx: ia, flash: 0 });
        return;
      }
      if (!from) return;
      const e2 = ease.move(lu);
      const c: [number, number] = [(from[0] + G.x) / 2, Math.min(from[1], slotY(G, ia)) - 90];
      const q = quad(from, c, [G.x, slotY(G, ia)], e2);
      const land = ev.at + d + Math.max(0.2, ev.dur - maxDelay);
      out.push({
        id,
        x: q.x,
        y: q.y,
        w: lerp(110, s.w, e2),
        h: lerp(30, s.h, e2),
        a: (ev === EVENTS[0] ? smooth(lu * 2) : 1) * lerp(1, slotA(G, ia), e2),
        idx: ia,
        flash: 0,
      });
      void land;
    }
  });
  // a green flash on each child for a moment after it lands
  for (const e of EVENTS) {
    if (!e.delay || e === EVENTS[0]) continue;
    const maxD = Math.max(0, ...Object.values(e.delay));
    for (const [id, d] of Object.entries(e.delay)) {
      const land = e.at + d + Math.max(0.2, e.dur - maxD);
      const f = t >= land ? clamp01(1 - (t - land) / 1.1) : 0;
      if (f > 0) {
        const p = out.find((o) => o.id === id);
        if (p) p.flash = f;
      }
    }
  }
  return out;
}

function lapAt(t: number): Lap | undefined {
  let cur: Lap | undefined;
  for (const l of LAPS) if (l.pop[0] <= t) cur = l;
  if (!cur) return undefined;
  const end = cur.stamp[0] + cur.stamp[1];
  return t <= end + 0.05 ? cur : undefined;
}
const ph = (t: number, w: [number, number]) => clamp01((t - w[0]) / w[1]);

// ───────────────────────── drawing ─────────────────────────
function Globe({ t }: { t: number }) {
  if (t > T.linksToCrawl + 1.4) return null;
  const rot = 0.6 + t * 0.11;
  const tilt = 0.38;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const shown = lerp(0.12, 1, win(t, T.billion, 1.6));
  const spread = win(t, T.pages, 3.2) * (MAX_DEPTH + 2);
  const collapse = t >= T.oneList;
  const pos: [number, number, number][] = DOTS.map((d, i) => {
    const [x, y, z] = d.p;
    const x1 = x * cr + z * sr;
    const z1 = -x * sr + z * cr;
    const y2 = y * ct - z1 * st;
    const z2 = y * st + z1 * ct;
    let px = GLOBE.x + GLOBE.r * x1;
    let py = GLOBE.y - GLOBE.r * y2;
    if (collapse) {
      const u = ease.move(clamp01((t - T.oneList - d.delay) / 0.9));
      px = lerp(px, DOTS[i].col[0], u);
      py = lerp(py, DOTS[i].col[1], u);
    }
    return [px, py, z2];
  });
  const fadeAll = collapse ? 1 - win(t, T.linksToCrawl - 0.1, 1.2) : 1;
  const edgeA = (collapse ? 1 - win(t, T.oneList, 0.5) : 1) * fadeAll;
  // edges, in four paths: front or back, settled or just reached
  const e = ['', '', '', ''];
  if (spread > 0 && edgeA > 0) {
    for (const [a, b] of DOT_EDGES) {
      const dd = Math.max(DEPTH[a], DEPTH[b]);
      if (!(dd <= spread)) continue;
      const k = (pos[a][2] + pos[b][2] > 0 ? 0 : 2) + (spread - dd < 1 ? 1 : 0);
      e[k] += `M${pos[a][0].toFixed(1)},${pos[a][1].toFixed(1)}L${pos[b][0].toFixed(1)},${pos[b][1].toFixed(1)}`;
    }
  }
  // dots: back, front, reached
  const d = ['', '', ''];
  for (let i = 0; i < N_DOTS; i++) {
    if (DOTS[i].order > shown) continue;
    const lit = Number.isFinite(DEPTH[i]) && DEPTH[i] <= spread;
    const k = lit ? 2 : collapse || pos[i][2] > 0 ? 1 : 0;
    const r = lit ? 2.7 : 2.1;
    d[k] += `M${(pos[i][0] - r).toFixed(1)},${pos[i][1].toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`;
  }
  return (
    <g opacity={fadeAll}>
      {!collapse && <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r + 10} fill={`url(#${UID}-glow)`} opacity={0.07} />}
      <g opacity={edgeA / Math.max(0.001, fadeAll)}>
        <path d={e[2]} stroke={GREEN_LIT} strokeWidth={1} opacity={0.16} fill="none" />
        <path d={e[3]} stroke={GREEN_LIT} strokeWidth={1} opacity={0.08} fill="none" />
        <path d={e[0]} stroke={GREEN_LIT} strokeWidth={1.3} opacity={0.6} fill="none" />
        <path d={e[1]} stroke={GREEN_LIT} strokeWidth={1.3} opacity={0.3} fill="none" />
      </g>
      <path d={d[0]} fill={CHIP} opacity={0.22} />
      <path d={d[1]} fill={CHIP} opacity={0.85} />
      <path d={d[2]} fill="#b6f5a8" />
    </g>
  );
}

function TableRow({ k, label, bars, a, sigGlow, showLabel }: { k: number; label: string; bars: number[]; a: number; sigGlow: number; showLabel: boolean }) {
  if (a <= 0.003) return null;
  const y = rowY(k);
  const x0 = TABLE.x - TABLE.w / 2;
  return (
    <g opacity={a}>
      <rect x={x0} y={y - 19} width={TABLE.w} height={38} rx={9} fill="#132018" stroke="#2c4a30" strokeWidth={1.2} />
      {showLabel ? (
        <text x={x0 + 16} y={y + 8} fontSize={22} fontFamily={mono} fill={CHIP} opacity={0.95}>
          {label}
        </text>
      ) : (
        <rect x={x0 + 16} y={y - 3} width={120} height={6} rx={3} fill={CHIP} opacity={0.3} />
      )}
      {sigGlow > 0.01 && <rect x={x0 + TABLE.w - 130} y={y - 19} width={122} height={38} rx={6} fill={AMBER} opacity={0.35 * sigGlow} />}
      <rect x={x0 + TABLE.w - 124} y={y - 14} width={110} height={28} rx={4} fill={sigGlow > 0.5 ? '#fff1d0' : '#e9eef4'} />
      <Barcode x={x0 + TABLE.w - 118} y={y - 10} w={98} h={20} bars={bars} color={sigGlow > 0.5 ? '#7a4d00' : '#1a2230'} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cam = s.get(scene.cam);
  const spin = t * 0.22;
  const kids: ReactNode[] = [];
  const lap = lapAt(t);

  // ── globe and counter (line 0 → 1)
  const counterA = life(t, T.billion, voice.end(1) + 0.3, 0.35, 0.6);
  const counterPop = 0.85 + 0.15 * ease.pop(clamp01((t - T.billion) / 0.6));

  // ── the ladder
  const ladder = ladderAt(t);
  const seedGlow = life(t, T.portals, voice.end(2), 0.5, 0.6);
  const topGlow = Math.max(life(t, T.most, voice.end(2), 0.4, 0.5) * (0.65 + 0.35 * Math.sin((t - T.most) * 5)), life(t, T.rankingIs, voice.end(10), 0.4, 0.6) * 0.9);
  const tailNoteA = life(t, T.linksToCrawl + 0.6, D + 1, 0.6, 0.6);

  // ── table of crawled links
  const tableA = t < T.fleet ? 1 : 1 - win(t, voice.at(11), 0.6);
  const tableBack = win(t, T.twoTables, 0.8);
  const tableShow = Math.max(t < T.twoTables ? tableA : 0, tableBack);
  const tableSlide = t >= T.twoTables ? (1 - tableBack) * 160 : (1 - tableA) * 160;
  const firstStamp = STAMPS[0].at;
  const rows: ReactNode[] = [];
  if (t >= firstStamp) {
    let done = 0;
    let moving: (typeof STAMPS)[number] | undefined;
    let mu = 0;
    for (const st of STAMPS) {
      if (st.at + st.dur <= t) done++;
      else if (st.at <= t) {
        moving = st;
        mu = ease.move(clamp01((t - st.at) / st.dur));
      }
    }
    const sigGlow = life(t, T.signature, voice.end(7) + 0.2, 0.4, 0.6);
    for (let k = 0; k < done; k++) {
      const st = STAMPS[done - 1 - k];
      const idx = k + (moving ? mu : 0);
      const a = clamp01(8.2 - idx);
      rows.push(<TableRow key={st.label + k} k={idx} label={st.label} bars={st.bars} a={a} sigGlow={done === 1 && k === 0 ? sigGlow : 0} showLabel={idx < 1.5} />);
    }
    if (moving && moving !== STAMPS[0] && moving !== STAMPS[1]) {
      // a churn row: arrives from the map node it was read at
      const lp = LAPS[STAMPS.indexOf(moving)];
      const from = lp.node >= 0 ? MAP_NODES[lp.node] : W;
      const q = quad(from, [(from[0] + TABLE.x) / 2, rowY(0) - 70], [TABLE.x, rowY(0)], mu);
      rows.push(
        <g key="incoming" opacity={smooth(mu * 3)}>
          {mu > 0.92 ? (
            <TableRow k={0} label={moving.label} bars={moving.bars} a={(mu - 0.92) / 0.08} sigGlow={0} showLabel />
          ) : (
            <g>
              <rect x={q.x - 55} y={q.y - 14} width={110} height={28} rx={4} fill="#e9eef4" />
              <Barcode x={q.x - 49} y={q.y - 10} w={98} h={20} bars={moving.bars} />
            </g>
          )}
        </g>,
      );
    } else if (moving && mu > 0.85) {
      rows.push(<TableRow key="incoming" k={0} label={moving.label} bars={moving.bars} a={(mu - 0.85) / 0.15} sigGlow={0} showLabel />);
    }
  }

  // ── the crawler ring and what it carries
  const ringIn = win(t, T.crawler, 0.6);
  let ringX = RH[0];
  let ringY = RH[1];
  let ringR = 64;
  let carried: ReactNode = null;
  let cardNode: ReactNode = null;
  let content: ReactNode = null;
  const kidsOut: ReactNode[] = [];
  const churnR = 46;
  if (lap) {
    const pu = ease.move(ph(t, lap.pop));
    const fu = ease.move(ph(t, lap.fetch));
    const hu = ph(t, lap.harvest);
    const iu = ph(t, lap.insert);
    const su = ease.move(ph(t, lap.stamp));
    const top = LINKS.get(lap.top);
    const baseR = lap.node >= 0 ? churnR : 64;
    const target: [number, number] = lap.node >= 0 ? MAP_NODES[lap.node] : W;
    const openR = lap.big ? 162 : lap.node >= 0 ? churnR : 96;
    // ring path: home → target → home
    const q = quad(RH, [(RH[0] + target[0]) / 2 + 40, Math.min(RH[1], target[1]) - 20], target, fu);
    ringX = q.x;
    ringY = q.y;
    ringR = lerp(baseR, openR, fu);
    if (lap.big) {
      // the big card shrinks once its children are out
      const shrink = ease.move(clamp01((t - (voice.end(4) + 0.3)) / 0.7));
      ringR = lerp(ringR, 96, shrink);
    }
    if (su > 0) {
      ringX = lerp(target[0], RH[0], su);
      ringY = lerp(target[1], RH[1], su);
      ringR = lerp(ringR, baseR, su);
    }
    // the chip lifting off the ladder into the ring
    if (fu <= 0) {
      const x = lerp(G.x, RH[0], pu);
      const y = lerp(slotY(G, 0), RH[1], pu);
      const w = lerp(slotW(G, 0), lap.node >= 0 ? 116 : 190, pu);
      const h = lerp(slotH(G, 0), lap.node >= 0 ? 32 : 44, pu);
      carried = <Chip uid={UID} x={x} y={y} w={w} h={h} label={lap.node >= 0 && pu > 0.5 ? undefined : top?.label} size={lerp(26, 22, pu)} glow={lap.node >= 0 ? 0 : 0.5 * pu} />;
    } else if (lap.node < 0) {
      // fetched: the chip unfolds into a page card
      const shrink = lap.big ? ease.move(clamp01((t - (voice.end(4) + 0.3)) / 0.7)) : 1;
      const cw = lerp(lerp(190, 190, fu), 112, shrink);
      const ch = lerp(lerp(44, 240, fu), 142, shrink);
      const cardA = 1 - smooth(su * 1.6);
      const lines = lap.big ? 1 - 0.7 * smooth(hu * 3) : 1;
      const cx = lerp(ringX, TABLE.x, su);
      const cy = lerp(ringY, rowY(0), su);
      if (fu < 0.5) {
        carried = <Chip uid={UID} x={ringX} y={ringY} w={cw} h={ch} label={top?.label} size={22} opacity={1 - fu * 2} />;
      }
      cardNode = (
        <g>
          <Card uid={UID} x={cx} y={cy} w={lerp(cw, 110, su)} h={lerp(ch, 34, su)} bars={top ? barsFor(top.label) : undefined} opacity={smooth(fu * 2 - 0.4) * cardA} lines={lines} title={lap.big && su < 0.2 && t < voice.end(4) + 0.4 ? top?.label : undefined} barReveal={lap.big ? win(t, T.signature - 4.5, 1) : 1} />
        </g>
      );
      // content and children peel off
      if (lap.big) {
        const cu = ease.move(clamp01((t - T.content) / 0.8));
        const ca = life(t, T.content, voice.end(5), 0.3, 0.6);
        if (cu > 0) {
          const bx = lerp(W[0], CONTENT[0], cu);
          const by = lerp(W[1] - 40, CONTENT[1], cu);
          content = (
            <g opacity={ca}>
              <rect x={bx - 85} y={by - 44} width={170} height={88} rx={12} fill="#1d2633" stroke={MUTED} strokeWidth={1.5} />
              {[0, 1, 2].map((i) => (
                <rect key={i} x={bx - 64} y={by - 24 + i * 20} width={[118, 92, 106][i]} height={8} rx={4} fill="#c8d2df" />
              ))}
              <Txt x={CONTENT[0] + 100} y={CONTENT[1] + 10} size={30} anchor="start" opacity={cu}>
                content
              </Txt>
            </g>
          );
        }
        const ku = clamp01((t - T.child) / 0.9);
        if (ku > 0 && iu <= 0) {
          lap.kids.forEach((k, i) => {
            const u = ease.move(clamp01(ku * 1.6 - i * 0.3));
            if (u <= 0) return;
            kidsOut.push(<Chip key={k.id} uid={UID} x={lerp(W[0] + 40, KIDS[i][0], u)} y={lerp(W[1] + 40, KIDS[i][1], u)} w={lerp(60, 180, u)} h={lerp(20, 42, u)} label={u > 0.6 ? k.label : undefined} size={22} />);
          });
          kidsOut.push(
            <g key="kl" opacity={ku}>
              <Txt x={KIDS[0][0] + 100} y={KIDS[1][1] - 6} size={30} anchor="start">its child</Txt>
              <Txt x={KIDS[0][0] + 100} y={KIDS[1][1] + 30} size={30} anchor="start">links</Txt>
            </g>,
          );
        }
      } else if (hu > 0 && iu <= 0) {
        lap.kids.forEach((k, i) => {
          const u = ease.move(clamp01(hu * 1.4 - i * 0.3));
          kidsOut.push(<Chip key={k.id} uid={UID} x={lerp(W[0], W[0] + 160, u)} y={lerp(W[1], W[1] - 36 + i * 72, u)} w={lerp(40, 130, u)} h={lerp(16, 34, u)} />);
        });
      }
    } else {
      // churn: the chip is carried to its page on the map, which lights
      if (fu < 1) carried = <Chip uid={UID} x={ringX} y={ringY} w={116} h={32} opacity={1 - smooth((fu - 0.6) / 0.4)} />;
      if (hu > 0 && iu <= 0) {
        const n = MAP_NODES[lap.node];
        lap.kids.forEach((k, i) => {
          const u = ease.move(clamp01(hu * 1.3 - i * 0.3));
          kidsOut.push(<Chip key={k.id} uid={UID} x={n[0] + (i ? 40 : -40) * u} y={n[1] - 26 * u} w={lerp(30, 116, u)} h={lerp(12, 32, u)} opacity={u} />);
        });
      }
    }
  }
  const ringVisible = ringIn * (1 - win(t, T.fleet, 0.9));

  // ── the web map of the churn
  const mapA = life(t, voice.at(9), voice.end(10) + 0.2, 0.8, 0.7);
  const visited = (j: number) => {
    const l = LAPS[2 + j];
    return l ? clamp01((t - (l.fetch[0] + l.fetch[1] * 0.8)) / 0.3) : 0;
  };
  const graphLit = win(t, T.graph, 0.8);
  const nVisited = LAPS.slice(2).filter((l) => t >= l.fetch[0] + l.fetch[1]).length;
  const trailA = life(t, T.rankingIs - 0.05, voice.end(10) + 0.2, 0.5, 0.6);
  const routeDraw = win(t, T.plans, 0.8);
  const routeA = life(t, T.plans, T.rankingIs - 0.3, 0.3, 0.4);
  const crossU = clamp01((t - T.web10) / 0.5);

  // ── step labels at the top
  const steps: [string, number, number][] = [
    ['1. take the top link', T.take, T.fetches],
    ['2. fetch the page', T.fetches, T.added],
    ['3. children go back in, by rank', T.added, T.comesOff],
    ['4. off the to-do list', T.comesOff, T.stamped],
    ['4. stamped into crawled links', T.stamped, voice.at(7) + 0.4],
  ];
  const loopWords: [string, number, number][] = [
    ['pop', T.pop, 520],
    ['fetch', T.fetchIt, 660],
    ['harvest', T.harvest, 818],
    ['stamp', T.stamp, 982],
  ];
  const loopRowA = life(t, T.repeats, T.graph - 0.6, 0.4, 0.6);

  // ── fleet and numbers (line 11)
  const fleetU = ease.move(clamp01((t - T.fleet) / 1.0));
  const fleetA = (t >= T.fleet ? 1 : 0) * (1 - win(t, T.oneLoop, 0.9));
  const numA = life(t, T.sixteen, voice.at(12) + 0.1, 0.4, 0.6);
  const num2A = life(t, T.four, voice.at(12) + 0.1, 0.4, 0.6);
  const sumA = life(t, T.four + 0.9, voice.at(12) + 0.1, 0.4, 0.6);
  const mergeU = ease.move(clamp01((t - T.oneLoop) / 1.0));
  const finalRingA = t >= T.oneLoop ? 1 : 0;

  // ── ladder render
  const ladderNodes = ladder.map((p) => {
    if (p.id === GHOST) {
      // the empty rung the popped link leaves until it is crossed off
      const removing = EVENTS.find((e) => e.before[0] === GHOST && e.after[0] !== GHOST && e.at <= t && t < e.at + e.dur);
      const ga = removing ? 1 - clamp01((t - removing.at) / removing.dur) : 1;
      return <Chip key={p.id} uid={UID} x={p.x} y={p.y} w={p.w} h={p.h} ghost opacity={ga} />;
    }
    const l = LINKS.get(p.id);
    const isSeed = p.id === 'yahoo.com' || p.id === 'dmoz.org';
    const glow = (isSeed ? seedGlow * 0.8 : 0) + (p.idx < 0.5 ? topGlow : 0);
    const r = ranked(t);
    const tone = r < 0.5 ? 'chip' : slotTone(p.idx);
    return (
      <Chip
        key={p.id}
        uid={UID}
        x={p.x}
        y={p.y}
        w={p.w}
        h={p.h}
        label={p.idx < 7.6 ? l?.label : undefined}
        opacity={p.a}
        glow={glow}
        flash={p.flash}
        tone={tone}
      />
    );
  });

  kids.push(<Globe key="globe" t={t} />);

  return (
    <Camera {...cam}>
      <CastDefs uid={UID} />
      {kids}

      {/* the billion */}
      {counterA > 0 && (
        <g opacity={counterA} transform={`translate(950,262) scale(${counterPop}) translate(-950,-262)`}>
          <Txt x={950} y={262} size={70} weight={750} color={TEXT}>
            1,000,000,000
          </Txt>
          <Txt x={950} y={308} size={34} weight={600} color={CHIP}>
            links
          </Txt>
          <Note x={950} y={348} text="assumed in this design exercise" anchor="middle" />
        </g>
      )}

      {/* the web map */}
      {mapA > 0 && (
        <g opacity={mapA}>
          {MAP_EDGES.map(([a, b], i) => {
            const lit = Math.min(visited(a), visited(b)) * graphLit;
            return <line key={i} x1={MAP_NODES[a][0]} y1={MAP_NODES[a][1]} x2={MAP_NODES[b][0]} y2={MAP_NODES[b][1]} stroke={lit > 0.05 ? GREEN_LIT : '#3a4658'} strokeWidth={lit > 0.05 ? 2 : 1.2} opacity={0.35 + 0.5 * lit} />;
          })}
          {trailA > 0 && nVisited > 1 && (
            <polyline
              points={MAP_NODES.slice(0, nVisited).map((p) => `${p[0]},${p[1]}`).join(' ')}
              fill="none"
              stroke={GREEN_LIT}
              strokeWidth={4}
              strokeLinejoin="round"
              opacity={trailA}
            />
          )}
          {MAP_NODES.map((p, i) => {
            const v = visited(i);
            const fresh = LAPS[2 + i] ? bump(t, LAPS[2 + i].fetch[0] + LAPS[2 + i].fetch[1], 0.5) : 0;
            return (
              <g key={i}>
                {fresh > 0.01 && <circle cx={p[0]} cy={p[1]} r={18} fill={GREEN_LIT} opacity={0.3 * fresh} />}
                <circle cx={p[0]} cy={p[1]} r={lerp(5, 8, v)} fill={v > 0.5 ? GREEN_LIT : '#4b5869'} />
              </g>
            );
          })}
          <Txt x={750} y={MAP.y0 - 14} size={26} color={MUTED} weight={600} opacity={life(t, voice.at(9), T.plans - 0.2, 0.8, 0.4)}>
            the web
          </Txt>
          {routeA > 0 && (
            <g opacity={routeA}>
              <path
                d={quadPath([MAP.x0 - 10, MAP.y1 - 10], [760, MAP.y0 - 80], [MAP.x1 + 10, MAP.y1 - 20], routeDraw)}
                fill="none"
                stroke={TEXT}
                strokeWidth={3}
                strokeDasharray="4 9"
                strokeLinecap="round"
              />
              <Txt x={750} y={MAP.y0 - 14} size={24} color={TEXT} weight={600} opacity={routeDraw}>
                planned route
              </Txt>
              <Cross x={752} y={MAP.y0 + 52} s={34} u={crossU} w={8} />
            </g>
          )}
        </g>
      )}

      {/* the frontier ladder */}
      <g>{ladderNodes}</g>
      <Txt x={G.x} y={84} size={34} weight={750} spacing={3} color={TEXT} opacity={win(t, T.frontier, 0.5) * (1 - win(t, T.fleet, 0.1) * 0)}>
        FRONTIER
      </Txt>
      <Txt x={G.x} y={116} size={24} weight={500} color={MUTED} opacity={life(t, T.everything, T.portals - 0.3, 0.5, 0.5)}>
        = every link still owed a visit
      </Txt>
      <Txt x={G.x} y={118} size={26} weight={650} color={GREEN_LIT} opacity={win(t, T.rankedList, 0.5)}>
        one ranked list
      </Txt>
      <Note x={G.x} y={G.y0 + G.gap * 7 + 46} text="example addresses" anchor="middle" opacity={tailNoteA} />
      {/* ranked by popularity */}
      <g opacity={life(t, T.ranked + 0.1, T.sorted - 0.6, 0.5, 0.4)}>
        <Txt x={526} y={400} size={28} anchor="start" color={TEXT}>ranked by</Txt>
        <Txt x={526} y={436} size={28} anchor="start" color={TEXT}>site popularity</Txt>
        <line x1={506} y1={480} x2={506} y2={150} stroke={CHIP_DEEP} strokeWidth={3} opacity={0.8} />
        <Head x={506} y={140} a={-Math.PI / 2} color={CHIP_DEEP} s={14} />
      </g>
      {/* seeds */}
      <g opacity={life(t, T.portals + 0.3, voice.end(2), 0.5, 0.5)}>
        <Txt x={526} y={191} size={28} anchor="start" color={GREEN_LIT}>seeds: yahoo, dmoz</Txt>
      </g>
      {/* sorted set */}
      <g opacity={life(t, T.sorted, voice.end(2), 0.4, 0.5)}>
        <Txt x={526} y={400} size={28} anchor="start" color={TEXT}>sorted set =</Txt>
        <Txt x={526} y={436} size={28} anchor="start" color={MUTED} weight={500}>a list kept in rank order</Txt>
      </g>

      {/* table of crawled links */}
      {tableShow > 0 && t >= firstStamp && (
        <g opacity={tableShow} transform={`translate(${tableSlide},0)`}>
          <Txt x={TABLE.x} y={TABLE.head} size={28} weight={700} color={TEXT}>crawled links</Txt>
          {rows}
        </g>
      )}
      {/* signature tag and the question it leaves */}
      <g opacity={life(t, T.signature, T.sig2 - 0.05, 0.4, 0.3)}>
        <Txt x={TABLE.x + TABLE.w / 2} y={rowY(0) + 52} size={24} anchor="end" color={AMBER}>signature =</Txt>
        <Txt x={TABLE.x + TABLE.w / 2} y={rowY(0) + 82} size={24} anchor="end" color={TEXT} weight={500}>a fingerprint of the page</Txt>
      </g>
      {t > T.sig2 - 0.1 && t < T.pop + 0.2 && (() => {
        // the signature lifts out of its row and hangs large in the middle: hold that thought
        const up = ease.move(clamp01((t - T.sig2) / 1.0));
        const down = ease.move(clamp01((t - (voice.end(7) + 0.6)) / 0.9));
        const k = up * (1 - down);
        const x0 = TABLE.x + TABLE.w / 2 - 69;
        const y0 = rowY(0);
        const cx = lerp(x0, 760, k);
        const cy = lerp(y0, 300, k);
        const w = lerp(110, 340, k);
        const h = lerp(28, 120, k);
        const bars = STAMPS[0].bars;
        return (
          <g opacity={smooth(up * 4) * (1 - smooth((down - 0.85) / 0.15))}>
            <Glow uid={UID} x={cx} y={cy} r={w * 0.75 * (1 + 0.04 * Math.sin(t * 4))} color={AMBER} opacity={0.7 * k} />
            <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={lerp(4, 12, k)} fill="#fff4da" stroke={AMBER} strokeWidth={lerp(1, 4, k)} />
            <Barcode x={cx - w / 2 + w * 0.06} y={cy - h * 0.36} w={w * 0.88} h={h * 0.72} bars={bars} color="#5a3a00" />
            <Txt x={cx + w / 2 + 50} y={cy + 32} size={96} weight={800} color={AMBER} opacity={smooth((k - 0.6) / 0.4)}>?</Txt>
            <Txt x={cx} y={cy + h / 2 + 46} size={28} weight={600} color={AMBER} opacity={smooth((k - 0.6) / 0.4)}>signature</Txt>
          </g>
        );
      })()}
      {/* content and children of the fetched page */}
      {content}
      {kidsOut}

      <Txt x={720} y={118} size={28} weight={650} italic color={GREEN_LIT} opacity={life(t, T.webFeeds, voice.end(5), 0.4, 0.6)}>
        the web feeds the crawler
      </Txt>

      {/* the ring */}
      {cardNode}
      {ringVisible > 0 && (
        <g>
          <Ring uid={UID} x={ringX} y={ringY} r={ringR * lerp(0.6, 1, ringIn)} spin={spin} opacity={ringVisible} />
          <Txt x={RH[0]} y={RH[1] + 96} size={28} color={GREEN_LIT} opacity={life(t, T.crawler + 0.2, T.fetches, 0.5, 0.4)}>
            crawler
          </Txt>
        </g>
      )}
      {carried}

      {/* fleet */}
      {fleetA > 0 && (
        <g opacity={fleetA}>
          {[0, 1, 2, 3, 4].map((k) => {
            const fx = lerp(RH[0], 610, fleetU);
            const fy = lerp(RH[1], 180 + k * 70, fleetU);
            return (
              <g key={k}>
                {[0, 1, 2].map((m) => {
                  const u = (t * 0.9 + k * 0.37 + m / 3) % 1;
                  const q = quad([G.x + 150, slotY(G, 0)], [530, Math.min(slotY(G, 0), fy) - 20], [fx, fy], u);
                  return <rect key={m} x={q.x - 9} y={q.y - 4} width={18} height={8} rx={4} fill={CHIP} opacity={fleetU * (1 - Math.abs(u - 0.5) * 1.2)} />;
                })}
                <Ring uid={UID} x={fx} y={fy} r={lerp(64, 28, fleetU)} spin={spin + k * 0.2} glow={0.3} />
              </g>
            );
          })}
          <Txt x={610} y={118} size={28} color={GREEN_LIT} opacity={fleetU * (1 - win(t, voice.at(12), 0.5))}>a fleet</Txt>
        </g>
      )}
      {numA > 0 && (
        <g>
          <g opacity={numA}>
            <Txt x={950} y={232} size={118} weight={800} color={TEXT}>1,600</Txt>
            <Txt x={950} y={276} size={26} weight={600} color={CHIP}>pages written / second (assumed)</Txt>
          </g>
          <g opacity={num2A}>
            <Txt x={950} y={378} size={64} weight={750} color={TEXT}>4,000,000,000</Txt>
            <Txt x={950} y={414} size={26} weight={600} color={CHIP}>fetches / month (assumed)</Txt>
          </g>
          <g opacity={sumA}>
            <Txt x={950} y={470} size={26} weight={500} color={MUTED} font={mono}>4,000,000,000 ÷ 2,500,000 s = 1,600</Txt>
          </g>
        </g>
      )}

      {/* the last picture: one list, one loop, two tables */}
      {finalRingA > 0 && (
        <g>
          {(() => {
            const F: [number, number] = [690, 272];
            const rx = lerp(600, F[0], mergeU);
            const ry = lerp(320, F[1], mergeU);
            const arcs = win(t, T.oneLoop + 0.3, 1.0);
            const back = win(t, T.twoTables + 0.2, 0.9);
            const tx = TABLE.x - TABLE.w / 2 - 12;
            return (
              <g>
                <path d={quadPath([G.x + 156, slotY(G, 0)], [560, 150], [F[0] - 88, F[1] - 52], arcs)} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={0.75} />
                <path d={quadPath([F[0] - 92, F[1] + 44], [560, 420], [G.x + 128, slotY(G, 5)], arcs)} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={0.75} />
                {arcs > 0.95 && <Head x={G.x + 128} y={slotY(G, 5)} a={Math.PI * 0.94} />}
                {arcs > 0.95 && <Head x={F[0] - 88} y={F[1] - 52} a={0.75} />}
                <path d={quadPath([F[0] + 104, F[1] - 10], [840, 230], [tx, rowY(1)], back)} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={0.75} />
                {back > 0.95 && <Head x={tx} y={rowY(1)} a={0.1} />}
                <Ring uid={UID} x={rx} y={ry} r={lerp(30, 96, mergeU)} spin={spin} />
                <Txt x={F[0]} y={F[1] + 140} size={32} weight={700} color={GREEN_LIT} opacity={mergeU}>
                  one loop
                </Txt>
                <g opacity={win(t, T.twoTables, 0.5)}>
                  <Txt x={F[0]} y={F[1] + 184} size={28} weight={650} color={TEXT}>two tables:</Txt>
                  <Txt x={F[0]} y={F[1] + 218} size={28} weight={500} color={MUTED}>to do + crawled links</Txt>
                </g>
              </g>
            );
          })()}
        </g>
      )}

      {/* step labels */}
      {steps.map(([text, a, b]) => (
        <Txt key={text} x={720} y={70} size={30} weight={700} color={TEXT} opacity={life(t, a, b - 0.25, 0.3, 0.25)}>
          {text}
        </Txt>
      ))}
      {loopRowA > 0 && (
        <g opacity={loopRowA}>
          {loopWords.map(([w, at, x], i) => {
            const lit = t >= at ? 1 : 0.35;
            return (
              <g key={w}>
                <Txt x={x} y={70} size={32} weight={750} color={t >= at ? GREEN_LIT : MUTED} opacity={lit}>
                  {w}
                </Txt>
                {i < 3 && <Head x={x + (loopWords[i + 1][2] - x) / 2 + 8} y={59} a={0} s={13} color={MUTED} opacity={0.7} />}
              </g>
            );
          })}
        </g>
      )}
      <Txt x={760} y={70} size={30} weight={700} color={TEXT} opacity={life(t, T.web10, T.rankingIs - 0.3, 0.3, 0.3)}>
        no route is planned
      </Txt>
      <Txt x={760} y={70} size={30} weight={700} color={GREEN_LIT} opacity={life(t, T.rankingIs, voice.end(10) + 0.6, 0.3, 0.5)}>
        the ranking is the route
      </Txt>
      {void CHURN_END}
      {void GREEN}
    </Camera>
  );
}

export const vizScene = () => scene;
