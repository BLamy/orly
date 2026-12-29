// The Web Crawler, chapter 3: the crawled-links table grows into a tall wall of barcode rows. A cycle of three pages
// writes the same rows again every lap; a signature check scans the wall, finds the match and sinks the link to the
// bottom of the frontier; a map-reduce pass cleans addresses; two overlapping pages show what "similar" means; and
// two copies at different addresses match once the address is stripped from their barcodes.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  Barcode,
  CHIP,
  Card,
  CastDefs,
  Chip,
  Cross,
  GREEN,
  GREEN_LIT,
  HOST,
  Head,
  MUTED,
  Note,
  RED,
  Ring,
  TEXT,
  Tick,
  Txt,
  barsFor,
  bump,
  clamp01,
  lerp,
  life,
  mono,
  quadPath,
  smooth,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'sds-web-crawler-3';
const D = voice.duration;

const T = {
  thisPage: voice.on(0, 'this page'),
  links1: voice.on(0, 'links'),
  onward: voice.on(0, 'links onward'),
  back: voice.on(0, 'right back'),
  orbits: voice.on(1, 'orbits'),
  burning: voice.on(1, 'burning'),
  never: voice.on(1, 'never terminates'),
  easy: voice.on(2, 'easy'),
  harder: voice.on(2, 'harder'),
  repeatedContent: voice.on(2, 'repeated content'),
  many: voice.on(2, 'many different'),
  signature: voice.on(3, 'signature'),
  fingerprint: voice.on(3, 'fingerprint'),
  computed: voice.on(3, 'computed'),
  contents: voice.on(3, 'contents'),
  before: voice.on(4, 'before crawling'),
  asks: voice.on(4, 'asks'),
  have: voice.on(4, 'have we'),
  yes: voice.on(5, 'yes'),
  notFetched: voice.on(5, 'not fetched'),
  pushed: voice.on(5, 'pushed down'),
  demoted: voice.on(5, 'demoted'),
  crowding: voice.on(6, 'crowding'),
  starves: voice.on(6, 'starves'),
  bulk: voice.on(7, 'addresses in bulk'),
  billion: voice.on(7, 'billion'),
  map: voice.on(7, 'map step'),
  tags: voice.on(7, 'tags'),
  reduce: voice.on(7, 'reduce'),
  keeps: voice.on(7, 'keeps only'),
  spectrum: voice.on(8, 'spectrum'),
  compared: voice.on(8, 'compared'),
  jaccard: voice.on(8, 'jaccard'),
  cosine: voice.on(8, 'cosine'),
  match: voice.on(9, 'match'),
  compareOnly: voice.on(9, 'compare only'),
  ignored: voice.on(9, 'ignored formatting'),
  kept: voice.on(9, 'kept addresses'),
  separate: voice.on(9, 'separate table'),
};

// ───────────────────────── the wall of crawled links ─────────────────────────
const WALL = { x0: 836, w: 384, y0: 112, gap: 40, h: 32, n: 10, head: 82 };
const wallRowY = (k: number) => WALL.y0 + k * WALL.gap;
// chapter 1 left eight rows; the wall grows upward from them
const BASE_ROWS = Array.from({ length: 10 }, (_, k) => ({ key: `base${k}`, bars: barsFor(`ch1row${k}`), label: '', tone: 'plain' as const }));
const PAGES = ['A', 'B', 'C'];
const PAGE_BARS: Record<string, number[]> = { A: barsFor('page-A-body'), B: barsFor('page-B-body'), C: barsFor('page-C-body') };
// the cycle: each lap fetches A, B, C again and writes three rows that are already there
const ORBIT_START = T.orbits;
const ORBIT_P = 1.35; // one lap
const ORBIT_END = voice.end(1) + 0.3;
const FETCHES: { at: number; page: string }[] = [];
// the first trip in line 0, one hop per arrow
FETCHES.push({ at: T.links1 + 0.7, page: 'B' });
FETCHES.push({ at: T.onward + 0.7, page: 'C' });
FETCHES.push({ at: T.back + 0.7, page: 'A' });
for (let k = 0; ; k++) {
  const at = ORBIT_START + (k + 1) * (ORBIT_P / 3);
  if (at > ORBIT_END) break;
  FETCHES.push({ at, page: PAGES[(k + 1) % 3] });
}
function wallRows(t: number): { rows: { key: string; bars: number[]; label: string; tone: string }[]; shift: number } {
  const done = FETCHES.filter((f) => f.at + 0.35 <= t);
  const moving = FETCHES.find((f) => f.at <= t && t < f.at + 0.35);
  const top = done.map((f, i) => ({ key: `f${i}`, bars: PAGE_BARS[f.page], label: f.page, tone: i >= 3 ? 'repeat' : 'plain' })).reverse();
  const rows = [...top, ...BASE_ROWS];
  return { rows, shift: moving ? ease.move((t - moving.at) / 0.35) : 0 };
}

// triangle of three pages
const TRI: Record<string, [number, number]> = { A: [420, 222], B: [576, 424], C: [264, 424] };
const NEXT: Record<string, string> = { A: 'B', B: 'C', C: 'A' };
const fetchCount = (t: number) => FETCHES.filter((f) => f.at <= t).length;

// ───────────────────────── map-reduce, made-up addresses ─────────────────────────
const INPUT = ['foo.com/a', 'foo.com/b', 'foo.com/b', 'foo.com/b'];

// the duplicate that arrives in line 4: a copy of page A at another address
const DUP_BARS = PAGE_BARS.A;

// the last example: one body at two addresses, its barcode made of an address part and a content part
const ADDR_BARS: Record<string, number[]> = { a: barsFor('foo.com/a', 6), b: barsFor('bar.com/b', 6) };
const BODY_BARS = barsFor('the-same-body', 10);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function WallRow({ y, bars, label, tone, a, glow }: { y: number; bars: number[]; label: string; tone: string; a: number; glow: string | null }) {
  if (a <= 0.003) return null;
  const x0 = WALL.x0;
  const repeat = tone === 'repeat';
  return (
    <g opacity={a}>
      {glow && <rect x={x0 - 6} y={y - WALL.h / 2 - 5} width={WALL.w + 12} height={WALL.h + 10} rx={10} fill={glow} opacity={0.3} />}
      <rect x={x0} y={y - WALL.h / 2} width={WALL.w} height={WALL.h} rx={8} fill={repeat ? '#2a1418' : '#132018'} stroke={repeat ? '#6b2a33' : '#2c4a30'} strokeWidth={1.2} />
      {label ? (
        <text x={x0 + 16} y={y + 7} fontSize={21} fontFamily={mono} fill={repeat ? '#ffb3b8' : CHIP}>
          {label}
        </text>
      ) : (
        <rect x={x0 + 16} y={y - 3} width={120} height={6} rx={3} fill={CHIP} opacity={0.25} />
      )}
      <rect x={x0 + WALL.w - 150} y={y - 12} width={138} height={24} rx={4} fill="#e9eef4" />
      <Barcode x={x0 + WALL.w - 144} y={y - 9} w={126} h={18} bars={bars} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const spin = t * 0.22;
  const nodes: ReactNode[] = [];

  // ── the wall: grows from chapter 1's table, slides away for map-reduce and similarity, comes back
  const grow = ease.move(clamp01((t - 0.1) / 1.6));
  const away = win(t, T.bulk - 0.3, 1.0) * (1 - win(t, T.match - 0.2, 1.1));
  const wallDx = away * 520;
  const { rows, shift } = wallRows(t);
  const scanK = t >= T.asks ? clamp01((t - T.asks) / 2.6) : -1;
  // the newest row written for page A: the duplicate's content signature matches it
  const matchIdx = rows.findIndex((r) => r.bars === PAGE_BARS.A);
  const matchGlow = life(t, T.yes, T.bulk - 0.4, 0.3, 0.5);
  const finalMatch = 0;
  const wallNodes: ReactNode[] = [];
  rows.slice(0, WALL.n + 1).forEach((r, i) => {
    const idx = shift > 0 ? (i === 0 ? 0 : i - 1 + shift) : i;
    // chapter 1's rows sat lower and further apart; they slide up into the wall as it grows
    const y0 = 198 + idx * 46;
    const y = lerp(y0, wallRowY(idx), grow);
    const growA = (r.key.startsWith('base') ? (idx < 8 ? 1 : grow) : 1) * (shift > 0 && i === 0 ? shift : 1);
    const a = clamp01(WALL.n - idx + 0.2) * growA;
    let glow: string | null = null;
    if (i === matchIdx && matchGlow > 0) glow = AMBER;
    if (i === matchIdx && finalMatch > 0) glow = GREEN_LIT;
    const lit = (r.label && idx < 6.5 && t < voice.at(2) ? 1 : 0) || (i === matchIdx && (matchGlow > 0 || finalMatch > 0));
    wallNodes.push(<WallRow key={r.key} y={y} bars={r.bars} label={lit ? (i === matchIdx && t > T.yes ? 'page A' : r.label) : ''} tone={t < voice.at(2) + 0.6 ? r.tone : 'plain'} a={a} glow={glow} />);
  });
  const repeatsTag = life(t, T.burning, voice.end(1) + 0.8, 0.4, 0.5);
  nodes.push(
    <g key="wall" transform={`translate(${wallDx},0)`} opacity={1 - away * 0.999}>
      <Txt x={WALL.x0 + WALL.w / 2} y={lerp(148, WALL.head, grow)} size={28} weight={700}>crawled links</Txt>
      {wallNodes}
      {/* the scan of line 4 */}
      {scanK >= 0 && t < T.bulk && matchIdx >= 0 && (
        <g opacity={life(t, T.asks, T.pushed, 0.2, 0.6)}>
          {(() => {
            const target = Math.max(0, matchIdx);
            // the beam sweeps the wall, down and up, until the answer comes; then it settles on the match
            const ph = (t - T.asks) / 2.2;
            const tri = 1 - Math.abs((ph % 2) - 1);
            const sweepY = lerp(wallRowY(0) - 22, wallRowY(WALL.n - 1) + 18, ease.move(tri));
            const lock = ease.move(clamp01((t - T.yes) / 0.5));
            const y = lerp(sweepY, wallRowY(target), lock);
            return (
              <g>
                <rect x={WALL.x0 - 12} y={y - 22} width={WALL.w + 24} height={44} rx={8} fill={AMBER} opacity={0.1} />
                <line x1={WALL.x0 - 14} y1={y} x2={WALL.x0 + WALL.w + 14} y2={y} stroke={AMBER} strokeWidth={3} />
              </g>
            );
          })()}
        </g>
      )}
    </g>,
  );
  nodes.push(
    <Txt key="rep" x={WALL.x0 + WALL.w / 2} y={wallRowY(WALL.n) + 6} size={26} color="#ffb3b8" weight={650} opacity={repeatsTag}>
      fetched again, and again
    </Txt>,
  );

  // ── the cycle A → B → C → A
  const triA = life(t, T.thisPage - 0.3, voice.at(2) - 0.1, 0.5, 0.4);
  const triDx = -win(t, voice.at(2) - 0.2, 1.0) * 420;
  if (triA > 0) {
    const arrows: [string, number][] = [
      ['A', T.links1],
      ['B', T.onward],
      ['C', T.back],
    ];
    // where the dot is: the first trip hop by hop, then lap after lap
    let dot: { x: number; y: number } | null = null;
    const hop = (from: string, at: number, dur: number) => {
      const u = clamp01((t - at) / dur);
      const p = TRI[from];
      const q = TRI[NEXT[from]];
      return { x: lerp(p[0], q[0], ease.move(u)), y: lerp(p[1], q[1], ease.move(u)) };
    };
    if (t >= T.links1 && t < T.back + 0.8) {
      const cur = [...arrows].reverse().find(([, at]) => t >= at);
      if (cur) dot = hop(cur[0], cur[1], 0.7);
    } else if (t >= ORBIT_START && t < ORBIT_END) {
      const lapU = ((t - ORBIT_START) / (ORBIT_P / 3)) % 3;
      const from = PAGES[Math.floor(lapU)];
      dot = hop(from, 0, 1);
      const u = lapU - Math.floor(lapU);
      const p = TRI[from];
      const q = TRI[NEXT[from]];
      dot = { x: lerp(p[0], q[0], u), y: lerp(p[1], q[1], u) };
    } else if (t >= T.back + 0.8) {
      dot = { x: TRI.A[0], y: TRI.A[1] };
    }
    const cnt = fetchCount(t);
    nodes.push(
      <g key="tri" opacity={triA} transform={`translate(${triDx},0)`}>
        {arrows.map(([from, at]) => {
          const u = win(t, at, 0.7);
          if (u <= 0) return null;
          const p = TRI[from];
          const q = TRI[NEXT[from]];
          const dx = q[0] - p[0];
          const dy = q[1] - p[1];
          const L = Math.hypot(dx, dy);
          const sx = p[0] + (dx / L) * 72;
          const sy = p[1] + (dy / L) * 72;
          const ex = q[0] - (dx / L) * 76;
          const ey = q[1] - (dy / L) * 76;
          const hot = t > ORBIT_START ? 0.6 + 0.4 * Math.sin(t * 6) : 1;
          return (
            <g key={from}>
              <line x1={sx} y1={sy} x2={lerp(sx, ex, u)} y2={lerp(sy, ey, u)} stroke={GREEN_LIT} strokeWidth={4} opacity={hot} />
              {u > 0.95 && <Head x={ex} y={ey} a={Math.atan2(dy, dx)} s={16} />}
            </g>
          );
        })}
        {PAGES.map((p, i) => {
          const a = win(t, T.thisPage + i * 0.5 - 0.3, 0.5);
          const flash = Math.max(0, ...FETCHES.filter((f) => f.page === p).map((f) => bump(t, f.at, 0.35)));
          return (
            <g key={p} opacity={a}>
              {flash > 0.01 && <rect x={TRI[p][0] - 56} y={TRI[p][1] - 70} width={112} height={140} rx={14} fill={t > ORBIT_START ? RED : GREEN_LIT} opacity={0.25 * flash} />}
              <Card uid={UID} x={TRI[p][0]} y={TRI[p][1]} w={92} h={122} bars={PAGE_BARS[p]} lines={1} />
              <Txt x={TRI[p][0]} y={TRI[p][1] + 4} size={52} weight={800} color="#1a2230" halo={false}>{p}</Txt>
            </g>
          );
        })}
        {dot && <Ring uid={UID} x={dot.x} y={dot.y} r={20} spin={spin} glow={0.4} />}
        <Txt x={420} y={96} size={32} weight={750} color={TEXT} opacity={life(t, T.back + 0.2, T.never - 0.5, 0.4, 0.4)}>A → B → C → A</Txt>
        <Note x={420} y={132} text="a cycle (an example)" anchor="middle" opacity={life(t, T.back + 0.5, voice.at(2), 0.4, 0.5)} />
        {t >= T.orbits && (
          <g opacity={win(t, T.orbits, 0.4)}>
            <Txt x={420} y={372} size={60} weight={800} color={t > T.never ? RED : TEXT}>{cnt}</Txt>
            <Txt x={420} y={404} size={24} weight={600} color={MUTED}>fetches</Txt>
          </g>
        )}
        <Txt x={420} y={96} size={36} weight={800} color={RED} opacity={life(t, T.never, voice.at(2) + 0.2, 0.3, 0.6)}>never ends</Txt>
      </g>,
    );
  }

  // ── easy half and harder half
  const halves = life(t, T.easy - 0.3, voice.end(2) + 0.7, 0.4, 0.5);
  if (halves > 0) {
    const e = win(t, T.easy - 0.2, 0.6);
    const h = win(t, T.harder, 0.6);
    const fan = win(t, T.many, 1.0);
    nodes.push(
      <g key="halves" opacity={halves}>
        <g opacity={e}>
          <Chip uid={UID} x={200} y={250} w={200} h={42} label="foo.com/a" size={24} />
          <Chip uid={UID} x={200} y={310} w={200} h={42} label="foo.com/a" size={24} />
          <Txt x={200} y={290} size={0.1} halo={false}>{''}</Txt>
          <Tick x={330} y={282} s={20} u={win(t, T.easy, 0.5)} />
          <Txt x={200} y={180} size={26} weight={650}>same address twice</Txt>
          <Txt x={200} y={392} size={34} weight={800} color={GREEN_LIT}>easy</Txt>
        </g>
        <g opacity={h}>
          {[0, 1, 2, 3, 4].map((k) => {
            const y = 160 + k * 58;
            const labels = ['foo.com/a', 'foo.com/a?ref=1', 'www.foo.com/a', 'm.foo.com/a', 'mirror.net/a'];
            const u = clamp01(fan * 1.6 - k * 0.15);
            return (
              <g key={k} opacity={smooth(u * 2)}>
                <Chip uid={UID} x={520} y={y} w={210} h={38} label={labels[k]} size={20} />
                <path d={quadPath([628, y], [660, 280], [690, 278], u)} fill="none" stroke={CHIP} strokeWidth={2} opacity={0.6} />
              </g>
            );
          })}
          <Card uid={UID} x={740} y={278} w={92} h={124} lines={1} />
          <Txt x={740} y={300} size={60} weight={800} color={AMBER} opacity={win(t, T.repeatedContent, 0.5)}>?</Txt>
          <Txt x={600} y={470} size={26} weight={650}>same page, many addresses</Txt>
          <Txt x={600} y={108} size={34} weight={800} color={AMBER}>harder</Txt>
        </g>
        <Note x={360} y={540} text="made-up addresses" anchor="middle" />
      </g>,
    );
  }

  // ── the signature: address + contents twisted into a barcode
  const sigA = life(t, T.signature - 0.5, T.bulk - 0.3, 0.5, 0.6);
  const cardX = 520;
  const cardY = 300;
  if (sigA > 0) {
    const stamp = win(t, T.signature, 0.7);
    const twist = win(t, T.computed, 1.2);
    // line 4 onward: the card moves up beside the wall and asks
    const asking = ease.move(clamp01((t - T.before) / 1.0));
    const cx = lerp(cardX, 620, asking);
    const cy = lerp(cardY, 250, asking);
    const crossU = clamp01((t - T.notFetched) / 0.5);
    const sink = ease.move(clamp01((t - T.pushed) / 1.6));
    nodes.push(
      <g key="sig" opacity={sigA}>
        {/* address chip on top of the card */}
        <Chip uid={UID} x={lerp(cx, 200, sink)} y={lerp(cy - 160, 470, sink)} w={lerp(200, 170, sink)} h={lerp(42, 34, sink)} label="mirror.net/a" size={lerp(24, 20, sink)} opacity={1 - smooth((sink - 0.85) / 0.15)} red={life(t, T.notFetched, T.starves, 0.3, 0.5)} />
        <Card uid={UID} x={cx} y={cy} w={190} h={240} bars={DUP_BARS} barReveal={stamp} barColor={t > T.yes ? '#7a4d00' : '#1a2230'} lines={1} opacity={1 - win(t, T.pushed + 0.6, 0.8)} />
        {twist > 0 && twist < 1.4 && t < T.before && (
          <g opacity={1 - win(t, T.contents + 0.8, 0.6)}>
            <path d={quadPath([cx, cy - 138], [cx - 150, cy], [cx - 50, cy + 70], twist)} fill="none" stroke={HOST} strokeWidth={5} strokeLinecap="round" />
            <path d={quadPath([cx - 40, cy - 60], [cx + 150, cy - 10], [cx + 40, cy + 70], twist)} fill="none" stroke={GREEN_LIT} strokeWidth={5} strokeLinecap="round" />
          </g>
        )}
        <Cross x={cx} y={cy} s={70} u={crossU} w={10} opacity={1 - win(t, T.pushed + 0.6, 0.8)} />
      </g>,
    );
    nodes.push(
      <g key="siglabels">
        <Txt x={cardX} y={cardY + 172} size={30} weight={700} color={AMBER} opacity={life(t, T.signature, T.before - 0.2, 0.4, 0.5)}>signature = a fingerprint</Txt>
        <Txt x={cardX - 200} y={cardY - 60} size={26} weight={650} color={HOST} opacity={life(t, T.computed + 0.3, T.before - 0.2, 0.4, 0.5)} anchor="end">address +</Txt>
        <Txt x={cardX + 140} y={cardY - 30} size={26} weight={650} color={GREEN_LIT} opacity={life(t, T.contents, T.before - 0.2, 0.4, 0.5)} anchor="start">contents</Txt>
        <Txt x={620} y={420} size={30} weight={700} color={AMBER} opacity={life(t, T.have, T.yes - 0.1, 0.3, 0.3)}>seen anything like this?</Txt>
        <Txt x={620} y={420} size={32} weight={800} color={RED} opacity={life(t, T.yes, T.pushed + 0.8, 0.3, 0.4)}>yes: don't fetch</Txt>
      </g>,
    );
  }

  // ── the frontier at the side: the duplicate sinks to the bottom and starves
  const ladA = life(t, T.pushed - 0.4, T.bulk - 0.4, 0.5, 0.6);
  if (ladA > 0) {
    const LX = 200;
    const slot = (i: number) => 150 + i * 48;
    const churn = t > T.crowding ? (t - T.crowding) / 0.9 : 0;
    const chips: ReactNode[] = [];
    for (let k = -1; k < 8; k++) {
      // fresher chips rise to the top and are taken, one by one; new ones keep arriving above the demoted one
      const pos = k - (churn % 1) - 0 ;
      const idx = pos;
      if (idx < -0.9 || idx > 5) continue;
      const leaving = idx < 0 ? 1 + idx : 1;
      const x = LX;
      chips.push(<Chip key={`c${k}-${Math.floor(churn)}`} uid={UID} x={x} y={slot(0) + Math.min(0, idx) * 60 + Math.max(0, idx) * 48} w={190 - Math.max(0, idx) * 6} h={38} opacity={leaving * clamp01(5.2 - idx)} />);
    }
    const sink = ease.move(clamp01((t - T.pushed) / 1.6));
    nodes.push(
      <g key="lad" opacity={ladA}>
        {chips}
        <Txt x={LX} y={108} size={30} weight={750} spacing={3}>FRONTIER</Txt>
        <Chip uid={UID} x={LX} y={lerp(slot(0), slot(6.4), sink)} w={170} h={34} label="mirror.net/a" size={20} tone="grey" opacity={sink >= 1 ? 1 : 0} />
        <Txt x={LX + 104} y={slot(6.4) + 8} size={26} weight={650} color={MUTED} anchor="start" opacity={life(t, T.demoted, T.bulk - 0.4, 0.4, 0.5)}>demoted to the bottom</Txt>
        <Txt x={LX + 104} y={slot(6.4) - 28} size={26} weight={650} color={TEXT} anchor="start" opacity={life(t, T.starves, T.bulk - 0.4, 0.4, 0.5)}>still in the list, just last</Txt>
      </g>,
    );
    nodes.push(<Note key="mu" x={LX} y={548} text="made-up address" anchor="middle" opacity={ladA} />);
  }

  // ── map-reduce: a billion addresses cleaned offline
  const mrA = life(t, T.bulk + 0.3, voice.end(7) + 0.7, 0.5, 0.5);
  if (mrA > 0) {
    const pour = win(t, T.billion, 0.8);
    const mapU = clamp01((t - T.tags) / 1.4);
    const bucketU = ease.move(clamp01((t - (T.tags + 1.2)) / 0.9));
    const redU = clamp01((t - T.reduce) / 0.8);
    const keepU = ease.move(clamp01((t - T.keeps) / 1.0));
    const MAPX = 470;
    const REDX = 930;
    const items = INPUT.map((addr, i) => {
      const y0 = 190 + i * 64;
      const passed = clamp01(mapU * 1.6 - i * 0.2);
      const bucket = addr.endsWith('a') ? 0 : 1;
      const by = bucket === 0 ? 210 : 360 + (i - 2) * 44;
      const x = lerp(lerp(200, MAPX + 120, ease.move(passed)), 700, bucketU);
      const y = lerp(y0, by, bucketU);
      return (
        <g key={i} opacity={smooth((pour - i * 0.15) * 3)}>
          <rect x={x - 100} y={y - 20} width={200} height={40} rx={8} fill="#1b2330" stroke={MUTED} strokeWidth={1.2} />
          <text x={x - 86} y={y + 7} fontSize={21} fontFamily={mono} fill={TEXT}>{addr}</text>
          {passed > 0.5 && (
            <g opacity={smooth((passed - 0.5) * 3)}>
              <rect x={x + 104} y={y - 18} width={40} height={36} rx={8} fill={GREEN_LIT} />
              <text x={x + 124} y={y + 9} fontSize={24} fontWeight={800} fontFamily={mono} fill="#08200a" textAnchor="middle">1</text>
            </g>
          )}
        </g>
      );
    });
    nodes.push(
      <g key="mr" opacity={mrA}>
        <Txt x={200} y={128} size={28} weight={700}>1,000,000,000 links</Txt>
        <rect x={MAPX - 8} y={150} width={16} height={290} rx={8} fill={GREEN} opacity={win(t, T.map, 0.5)} />
        <Txt x={MAPX} y={474} size={28} weight={750} color={GREEN_LIT} opacity={win(t, T.map, 0.5)}>map</Txt>
        <rect x={REDX - 8} y={150} width={16} height={290} rx={8} fill={GREEN} opacity={win(t, T.reduce, 0.5)} />
        <Txt x={REDX} y={474} size={28} weight={750} color={GREEN_LIT} opacity={win(t, T.reduce, 0.5)}>reduce</Txt>
        {items}
        {/* bucket totals */}
        <g opacity={redU}>
          <Txt x={REDX + 60} y={220} size={30} weight={800} color={GREEN_LIT} anchor="start" opacity={1 - keepU * 0}>total 1</Txt>
          <Txt x={REDX + 60} y={372} size={30} weight={800} color={RED} anchor="start">total 3</Txt>
        </g>
        <g opacity={keepU}>
          <Tick x={REDX + 230} y={210} s={18} u={keepU} />
          <Cross x={REDX + 230} y={362} s={16} u={keepU} w={6} />
          <Txt x={REDX + 140} y={262} size={26} weight={700} color={GREEN_LIT}>kept</Txt>
          <Txt x={REDX + 140} y={414} size={26} weight={700} color={RED}>dropped</Txt>
        </g>
        <Txt x={640} y={84} size={28} weight={650} opacity={life(t, T.tags, T.reduce - 0.2, 0.4, 0.4)}>map: tag each address with 1</Txt>
        <Txt x={640} y={84} size={28} weight={650} opacity={life(t, T.reduce, voice.end(7) + 0.7, 0.4, 0.5)}>reduce: keep a total of exactly 1</Txt>
        <Note x={640} y={540} text="made-up addresses" anchor="middle" />
      </g>,
    );
  }

  // ── similarity: two pages overlap, a gauge from 0 to 1
  const simA = life(t, T.spectrum - 0.6, voice.end(8) + 0.8, 0.5, 0.6);
  if (simA > 0) {
    const meet = ease.move(clamp01((t - (T.spectrum - 0.6)) / 1.2));
    const fill = win(t, T.jaccard, 0.8);
    const L = [lerp(380, 520, meet), 270];
    const R = [lerp(900, 700, meet), 270];
    const r = 140;
    const g0 = 360;
    const g1 = 860;
    const gy = 478;
    const ptr = lerp(0, 0.6, win(t, T.jaccard + 0.4, 1.0));
    nodes.push(
      <g key="sim" opacity={simA}>
        <defs>
          <clipPath id={`${UID}-clipL`}>
            <circle cx={L[0]} cy={L[1]} r={r} />
          </clipPath>
        </defs>
        <circle cx={L[0]} cy={L[1]} r={r} fill={CHIP} opacity={0.1} stroke={CHIP} strokeWidth={3} />
        <circle cx={R[0]} cy={R[1]} r={r} fill={HOST} opacity={0.12} stroke={HOST} strokeWidth={3} />
        <circle cx={R[0]} cy={R[1]} r={r} fill={GREEN_LIT} opacity={0.35 * fill} clipPath={`url(#${UID}-clipL)`} />
        <Txt x={L[0] - 80} y={L[1] + 12} size={40} weight={700} font={mono}>a</Txt>
        {['b', 'c', 'd'].map((c, i) => (
          <Txt key={c} x={(L[0] + R[0]) / 2} y={L[1] - 40 + i * 50} size={40} weight={700} font={mono}>{c}</Txt>
        ))}
        <Txt x={R[0] + 80} y={R[1] + 12} size={40} weight={700} font={mono}>e</Txt>
        <Txt x={L[0] - 60} y={L[1] - r - 16} size={28} weight={700} color={CHIP}>page A</Txt>
        <Txt x={R[0] + 60} y={R[1] - r - 16} size={28} weight={700} color="#a9bbee">page B</Txt>
        {/* the gauge */}
        <g opacity={win(t, T.spectrum, 0.5)}>
          <line x1={g0} y1={gy} x2={g1} y2={gy} stroke={MUTED} strokeWidth={4} strokeLinecap="round" />
          <Txt x={g0} y={gy + 36} size={26} weight={700}>0</Txt>
          <Txt x={g1} y={gy + 36} size={26} weight={700}>1</Txt>
          <Txt x={g0 - 20} y={gy + 8} size={22} weight={500} color={MUTED} anchor="end">different</Txt>
          <Txt x={g1 + 20} y={gy + 8} size={22} weight={500} color={MUTED} anchor="start">identical</Txt>
          {t > T.jaccard && (
            <g>
              <circle cx={lerp(g0, g1, ptr)} cy={gy} r={11} fill={GREEN_LIT} />
              <Txt x={lerp(g0, g1, ptr)} y={gy - 22} size={30} weight={800} color={GREEN_LIT} opacity={win(t, T.jaccard + 1.2, 0.4)}>0.6</Txt>
            </g>
          )}
        </g>
        <g opacity={win(t, T.jaccard, 0.5)}>
          <Txt x={1090} y={200} size={30} weight={750} color={GREEN_LIT}>Jaccard:</Txt>
          <Txt x={1090} y={236} size={28} weight={600}>shared ÷ all</Txt>
          <Txt x={1090} y={290} size={34} weight={800} font={mono}>3 ÷ 5 = 0.6</Txt>
        </g>
        <Txt x={1090} y={360} size={28} weight={650} color={TEXT} opacity={win(t, T.cosine, 0.5)}>or cosine similarity</Txt>
        <Note x={1090} y={404} text="made-up example" anchor="middle" opacity={win(t, T.spectrum, 0.5)} />
      </g>,
    );
  }

  // ── one body at two addresses: strip the address, ignore formatting, match
  const twoA = life(t, T.match - 0.2, D + 1, 0.6, 0.5);
  if (twoA > 0) {
    const strip = ease.move(clamp01((t - T.compareOnly) / 1.2));
    const wipe = win(t, T.ignored, 0.8);
    const join = win(t, T.compareOnly + 1.4, 0.8);
    const table = ease.move(clamp01((t - T.kept) / 0.9));
    const cards: [string, string, number][] = [
      ['foo.com/a', 'a', 300],
      ['bar.com/b', 'b', 580],
    ];
    const cy = 300;
    nodes.push(
      <g key="two" opacity={twoA}>
        {cards.map(([addr, key, cx]) => {
          const bx = cx - 95;
          const by = cy + 64;
          return (
            <g key={key}>
              <Card uid={UID} x={cx} y={cy} w={210} h={240} lines={0} />
              <text x={cx - 82} y={cy - 54} fontSize={28} fontFamily={mono} fontWeight={wipe < 0.5 ? 800 : 400} fill="#1a2230">{wipe < 0.5 ? (key === 'a' ? 'Hello' : 'HELLO') : 'hello'}</text>
              <text x={cx - 82} y={cy - 16} fontSize={28} fontFamily={mono} fontWeight={wipe < 0.5 && key === 'b' ? 800 : 400} fill="#1a2230">world!</text>
              {/* the address part of the barcode, then the content part */}
              <g opacity={1 - strip} transform={`translate(0, ${-strip * 40})`}>
                <rect x={bx - 2} y={by - 2} width={64} height={44} rx={3} fill={HOST} opacity={0.25} />
                <Barcode x={bx + 2} y={by + 2} w={56} h={36} bars={ADDR_BARS[key]} color={HOST} />
              </g>
              <Barcode x={lerp(bx + 68, bx + 34, strip)} y={by + 2} w={122} h={36} bars={BODY_BARS} color={join > 0.5 ? '#1d5e1d' : '#1a2230'} />
              <Chip uid={UID} x={lerp(cx, 260, table)} y={lerp(cy - 156, key === 'a' ? 82 : 126, table)} w={lerp(200, 170, table)} h={lerp(40, 34, table)} label={addr} size={lerp(23, 20, table)} />
            </g>
          );
        })}
        {join > 0 && <path d={`M${300 + 40},${cy + 112} Q${440},${cy + 168} ${580 - 40},${cy + 112}`} fill="none" stroke={GREEN_LIT} strokeWidth={5} opacity={join} />}
        <Txt x={440} y={cy + 196} size={30} weight={750} color={GREEN_LIT} opacity={life(t, T.compareOnly + 1.4, D + 1, 0.4, 0.5)}>content alone: a match</Txt>
        <Txt x={440} y={92} size={28} weight={650} color={TEXT} opacity={life(t, T.ignored, T.kept - 0.4, 0.4, 0.4)}>formatting ignored</Txt>
        <g opacity={table}>
          <text x={360} y={89} fontSize={22} fontFamily={mono} fill={MUTED}>→ page 7</text>
          <text x={360} y={133} fontSize={22} fontFamily={mono} fill={MUTED}>→ page 7</text>
          <Txt x={520} y={100} size={24} weight={650} color={TEXT} anchor="start">addresses in a</Txt>
          <Txt x={520} y={130} size={24} weight={650} color={TEXT} anchor="start">separate table</Txt>
        </g>
        <Note x={440} y={548} text="made-up addresses" anchor="middle" opacity={twoA} />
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
