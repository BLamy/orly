// The Web Crawler, chapter 2: one small website, a big slate server box with a load meter, takes the crawl loop as a
// flood; a politeness gate with a timer lets one fetch through at a time; then the box shrinks into one tile of a
// wide field of hosts, each dripped slowly, while one thick green stream runs through them all.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  Barcode,
  CHIP,
  CastDefs,
  Chip,
  Cross,
  Dial,
  GREEN,
  GREEN_LIT,
  GREY,
  HOST,
  HOST_DEEP,
  Host,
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
  loadColor,
  mono,
  smooth,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'sds-web-crawler-2';
const D = voice.duration;

const T = {
  whiteboard: voice.on(0, 'whiteboard'),
  crawlLoop: voice.on(0, 'your crawl loop'),
  pointed: voice.on(0, 'pointed'),
  small: voice.on(0, 'small website'),
  indist: voice.on(0, 'indistinguishable'),
  fills: voice.on(1, 'fills'),
  fires: voice.on(1, 'fires'),
  backToBack: voice.on(1, 'back to back'),
  server: voice.on(1, 'server'),
  flood: voice.on(1, 'flood'),
  overloaded: voice.on(2, 'overloaded'),
  webmaster: voice.on(2, 'webmaster'),
  owners: voice.on(2, "crawler's owners"),
  answer: voice.on(2, 'answer'),
  politeness: voice.on(3, 'politeness'),
  never: voice.on(3, 'never hammer'),
  noMatter: voice.on(3, 'no matter'),
  robots: voice.on(4, 'robots file'),
  offLimits: voice.on(4, 'off limits'),
  howOften: voice.on(4, 'how often'),
  notIn: voice.on(4, 'not in the standard'),
  same: voice.on(5, 'same six'),
  spread: voice.on(5, 'spread out'),
  timer: voice.on(5, 'timer'),
  barely: voice.on(5, 'barely'),
  perHost: voice.on(6, 'per host'),
  staysFast: voice.on(6, 'stays fast'),
  thousands: voice.on(6, 'thousands'),
  dripped: voice.on(6, 'politely dripped'),
  bottleneck: voice.on(7, 'bottleneck'),
  resolving: voice.on(7, 'resolving'),
  lookup: voice.on(7, 'own lookup table'),
  refreshed: voice.on(7, 'refreshed'),
  instead: voice.on(7, 'instead of asking'),
  holds: voice.on(8, 'holds connections'),
  reuses: voice.on(8, 'reuses'),
  handshake: voice.on(8, 'handshake'),
  slows: voice.on(9, 'politeness slows'),
  fastOnly: voice.on(9, 'fast only'),
  others: voice.on(9, 'other hosts'),
  firehose: voice.on(9, 'firehose'),
};

// ───────────────────────── places ─────────────────────────
const RING0: [number, number] = [454, 290];
const RING1: [number, number] = [170, 342];
const HOSTP = { x: 862, y: 290, w: 232, h: 262 };
const GATE_X = 672;
const PATH_Y = 290;
const FIELD = { x0: 520, dx: 78, y0: 182, dy: 72, cols: 10, rows: 5, w: 44, h: 50 };
const TILES = Array.from({ length: FIELD.cols * FIELD.rows }, (_, i) => {
  const c = i % FIELD.cols;
  const r = Math.floor(i / FIELD.cols);
  const x = FIELD.x0 + c * FIELD.dx;
  const y = FIELD.y0 + r * FIELD.dy;
  return { i, c, r, x, y, period: 3.2 + ((i * 7) % 11) * 0.22, off: ((i * 0.6180339) % 1) * 4, d: Math.hypot(x - 834, y - 326) };
});
// the tile the big box shrinks into
const HOME_TILE = TILES.reduce((a, b) => (b.d < a.d ? b : a));
const laneY = (r: number) => FIELD.y0 + r * FIELD.dy + 36;

// the ladder as chapter 1 left it, shrinking to the left edge
const OLD_LADDER = ['math.edu', 'tea.org', 'ski.net', 'blog.dev', 'moon.edu', 'snow.io', 'art.fm', 'golf.com'];
const SAME_HOST = ['small.site/1', 'small.site/2', 'small.site/3', 'small.site/4', 'small.site/5', 'small.site/6'];

// ───────────────────────── requests ─────────────────────────
interface Shot {
  at: number; // leaves the ring
  dur: number;
  kind: 'stream' | 'burst' | 'pass' | 'spaced';
  k: number;
}
const SHOTS: Shot[] = [];
for (let k = 0; k < 15; k++) SHOTS.push({ at: T.pointed + k * 0.36, dur: 0.7, kind: 'stream', k });
for (let k = 0; k < 6; k++) SHOTS.push({ at: T.fires + k * 0.27, dur: 0.42, kind: 'burst', k });
SHOTS.push({ at: T.never, dur: 0.6, kind: 'pass', k: 0 });
const SPACED = Array.from({ length: 6 }, (_, k) => T.spread + k * 1.25);
SPACED.forEach((at, k) => SHOTS.push({ at, dur: 0.55, kind: 'spaced', k }));
const BURST_HITS = SHOTS.filter((s) => s.kind === 'burst').map((s) => s.at + s.dur);
const STREAM_HITS = SHOTS.filter((s) => s.kind === 'stream').map((s) => s.at + s.dur);
const SPACED_HITS = SPACED.map((a) => a + 0.55);

function loadAt(t: number): number {
  let l = 0;
  for (const h of STREAM_HITS) if (t > h) l += 0.022;
  for (const h of BURST_HITS) l += 0.12 * smooth((t - h) / 0.25);
  l = Math.min(1, l);
  // politeness: the load drains once the gate is shut
  l *= 1 - 0.88 * win(t, T.never + 0.4, 2.6);
  for (const h of SPACED_HITS) l += 0.12 * bump(t, h + 0.15, 0.45);
  // in the field the box is just one quiet tile
  return l * (1 - win(t, T.perHost, 1));
}

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────
function Packet({ x, y, a = 1, red = 0, color = GREEN_LIT }: { x: number; y: number; a?: number; red?: number; color?: string }) {
  if (a <= 0.003) return null;
  return (
    <g opacity={a}>
      <rect x={x - 18} y={y - 8} width={36} height={16} rx={8} fill={color} opacity={0.25} />
      <rect x={x - 13} y={y - 5} width={26} height={10} rx={5} fill={color} />
      {red > 0.01 && <rect x={x - 17} y={y - 9} width={34} height={18} rx={9} fill="none" stroke={RED} strokeWidth={2.5} strokeDasharray="5 3" opacity={red} />}
    </g>
  );
}

function Envelope({ x, y, s = 1, a = 1 }: { x: number; y: number; s?: number; a?: number }) {
  if (a <= 0.003) return null;
  const w = 54 * s;
  const h = 36 * s;
  return (
    <g opacity={a}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={4} fill="#f3f5f8" stroke="#9aa4b2" strokeWidth={1.2} />
      <path d={`M${x - w / 2},${y - h / 2} L${x},${y + h * 0.1} L${x + w / 2},${y - h / 2}`} fill="none" stroke="#7a8495" strokeWidth={1.6} />
    </g>
  );
}

function MiniHost({ x, y, w, h, u, flash, a = 1, slowDial = false, sweep = 0 }: { x: number; y: number; w: number; h: number; u: number; flash: number; a?: number; slowDial?: boolean; sweep?: number }) {
  if (a <= 0.003) return null;
  return (
    <g opacity={a}>
      {(flash > 0.02 || sweep > 0.02) && <rect x={x - w / 2 - 5} y={y - h / 2 - 5} width={w + 10} height={h + 10} rx={8} fill={GREEN_LIT} opacity={0.28 * Math.max(flash, sweep)} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={5} fill={`url(#${UID}-host)`} />
      <rect x={x - w * 0.34} y={y - h * 0.26} width={w * 0.68} height={h * 0.16} rx={2} fill={HOST_DEEP} opacity={0.8} />
      <rect x={x - w * 0.34} y={y + h * 0.04} width={w * 0.68} height={h * 0.16} rx={2} fill={HOST_DEEP} opacity={0.8} />
      <circle cx={x - w * 0.22} cy={y - h * 0.18} r={2.2} fill={GREEN_LIT} />
      <Dial x={x + w / 2 + 3} y={y - h / 2 - 3} r={slowDial ? 12 : 9} u={u} width={slowDial ? 3.5 : 3} />
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const spin = t * 0.22;
  const out: ReactNode[] = [];

  // ── opening: chapter 1's last frame folds away
  const fold = ease.move(clamp01((t - 0.2) / 1.8));
  const ladderGone = win(t, T.perHost, 0.8);
  const lx = lerp(330, 132, fold);
  const ly0 = lerp(156, 152, fold);
  const lgap = lerp(49, 36, fold);
  const lw0 = lerp(300, 184, fold);
  const lh0 = lerp(52, 34, fold);
  const ldw = lerp(12, 6, fold);

  // which chips are on the ladder: the old ones, then six from one site push in on top, then they fire one by one
  const insertU = ease.move(clamp01((t - T.fills) / 1.2));
  const fired = SHOTS.filter((sh) => sh.kind === 'burst' && t >= sh.at).length;
  const firing = SHOTS.find((sh) => sh.kind === 'burst' && t >= sh.at && t < sh.at + 0.25);
  const firedU = fired + (firing ? ease.move((t - firing.at) / 0.25) - 1 : 0);
  const ladderChips: ReactNode[] = [];
  const sameA = 1;
  const all = [...SAME_HOST.map((l) => ({ l, same: true })), ...OLD_LADDER.map((l) => ({ l, same: false }))];
  all.forEach((c, i) => {
    let idx: number;
    if (c.same) {
      const j = i;
      if (t < T.fills) return;
      idx = j - firedU;
      if (idx < -0.5) return;
      // drop in from above
      const y0 = ly0 - 120 + j * 10;
      const y = lerp(y0, ly0 + idx * lgap, insertU);
      const w = lw0 - Math.max(0, idx) * ldw;
      const a = insertU * clamp01(1 + idx * 2) * (1 - ladderGone);
      ladderChips.push(
        <Chip key={c.l} uid={UID} x={lx} y={y} w={w} h={lh0} label={c.l} opacity={a * sameA} red={life(t, T.backToBack, T.overloaded, 0.3, 0.5) * 0} />,
      );
      return;
    }
    const j = i - SAME_HOST.length;
    idx = j + 6 * insertU - firedU;
    const w = lw0 - Math.max(0, idx) * ldw;
    const h = lh0 - Math.max(0, idx) * lerp(2, 1, fold);
    const a = clamp01(8 - idx + 0.3) * (1 - ladderGone);
    if (a <= 0.01) return;
    ladderChips.push(<Chip key={c.l} uid={UID} x={lx} y={ly0 + idx * lgap} w={w} h={h} label={idx < 7.6 ? c.l : undefined} opacity={a} tone={idx < 4.5 ? 'chip' : 'dim'} />);
  });
  out.push(<g key="ladder">{ladderChips}</g>);
  out.push(
    <Txt key="fl" x={lx} y={lerp(84, 98, fold)} size={lerp(34, 28, fold)} weight={750} spacing={3} opacity={1 - ladderGone}>
      FRONTIER
    </Txt>,
  );
  out.push(<Note key="ex" x={lx} y={ly0 + 8 * lgap + 6} text="example addresses" anchor="middle" opacity={(1 - ladderGone) * fold} />);
  // six links, one host
  const sixA = life(t, T.fills + 0.6, voice.end(1) + 1.6, 0.5, 0.5);
  out.push(
    <g key="six" opacity={sixA}>
      <path d={`M${lx + 112},${ly0 - 16} h12 v${5 * lgap + 32} h-12`} fill="none" stroke={HOST} strokeWidth={3} />
      <Txt x={lx + 134} y={ly0 + 2.5 * lgap - 4} size={26} anchor="start" color={TEXT}>6 links,</Txt>
      <Txt x={lx + 134} y={ly0 + 2.5 * lgap + 28} size={26} anchor="start" color={TEXT}>1 host</Txt>
      <Note x={lx + 134} y={ly0 + 2.5 * lgap + 60} text="an example" />
    </g>,
  );

  // chapter 1's table slides away
  const tableA = 1 - smooth((t - 0.1) / 1.2);
  if (tableA > 0) {
    out.push(
      <g key="table" opacity={tableA} transform={`translate(${fold * 220},0)`}>
        <Txt x={1062} y={148} size={28} weight={700}>crawled links</Txt>
        {Array.from({ length: 7 }, (_, k) => (
          <g key={k}>
            <rect x={897} y={198 + k * 46 - 19} width={330} height={38} rx={9} fill="#132018" stroke="#2c4a30" />
            <rect x={1103} y={198 + k * 46 - 14} width={110} height={28} rx={4} fill="#e9eef4" />
            <Barcode x={1109} y={198 + k * 46 - 10} w={98} h={20} bars={barsFor(`r${k}`)} />
          </g>
        ))}
      </g>,
    );
  }

  // ── the ring
  const toField = ease.move(clamp01((t - T.perHost) / 1.6));
  const ringX = lerp(lerp(690, RING0[0], fold), RING1[0], toField);
  const ringY = lerp(lerp(272, RING0[1], fold), RING1[1], toField);
  const ringR = lerp(lerp(96, 48, fold), 46, toField);

  // ── the host: big, then one tile in the field
  const hostIn = ease.enter(clamp01((t - T.pointed) / 0.7));
  const load = loadAt(t);
  const overload = life(t, T.overloaded, T.politeness, 0.3, 1.2);
  const flicker = overload * (0.5 + 0.5 * Math.sin(t * 23) * Math.sin(t * 7.3));
  const shake = (life(t, T.flood - 0.2, T.politeness, 0.2, 0.8) * Math.sin(t * 60) * 4);
  const hx = lerp(HOSTP.x, HOME_TILE.x, toField);
  const hy = lerp(HOSTP.y, HOME_TILE.y, toField);
  const hw = lerp(HOSTP.w, FIELD.w, toField);
  const hh = lerp(HOSTP.h, FIELD.h, toField);
  const ripple = Math.max(0, ...SPACED_HITS.map((h) => bump(t, h + 0.2, 0.5)));

  // ── field
  const fieldIn = (i: number) => {
    const tile = TILES[i];
    if (tile === HOME_TILE) return toField >= 1 ? 1 : 0;
    return smooth((t - T.perHost - 1.2 - tile.d / 260) / 0.6);
  };
  const fieldOn = t >= T.perHost;
  const trunk = win(t, T.thousands, 1.2);
  const sweepAt = (c: number) => (t > T.others ? bump(t, T.others + 0.1 + (c / (FIELD.cols - 1)) * 3.4, 0.4) : 0);
  const inset = life(t, T.slows, T.others + 1.4, 0.5, 0.7);

  // ── labels
  const L = (text: string, x: number, y: number, a: number, size = 30, color: string = TEXT, anchor: 'start' | 'middle' | 'end' = 'middle', weight = 700) => (
    <Txt key={text} x={x} y={y} size={size} weight={weight} color={color} opacity={a} anchor={anchor}>
      {text}
    </Txt>
  );

  // packets
  const packets: ReactNode[] = [];
  const attack = win(t, T.indist, 0.8) * (1 - win(t, voice.end(0) + 1.0, 0.6));
  for (const sh of SHOTS) {
    const u = (t - sh.at) / sh.dur;
    const x0 = RING0[0] + 60;
    const x1 = HOSTP.x - HOSTP.w / 2 - 14;
    if (sh.kind === 'stream' || sh.kind === 'burst') {
      if (u < 0) continue;
      const y = PATH_Y + (sh.kind === 'burst' ? (sh.k - 2.5) * 6 : 0);
      if (u <= 1) {
        packets.push(<Packet key={`${sh.kind}${sh.k}`} x={lerp(x0, x1, u)} y={y} red={sh.kind === 'stream' ? attack : 0} />);
      } else if (sh.kind === 'burst') {
        // the burst piles up against the box
        const a = 1 - win(t, T.overloaded + 0.6, 0.8);
        packets.push(<Packet key={`pile${sh.k}`} x={x1 - 4 - (sh.k % 2) * 30} y={PATH_Y - 75 + sh.k * 30} a={a} color={mix2(sh.k)} />);
      }
    }
    if (sh.kind === 'pass' && u >= -0.01 && u <= 1) {
      packets.push(<Packet key="pass" x={lerp(GATE_X - 30, x1, Math.max(0, u))} y={PATH_Y} />);
    }
    if (sh.kind === 'spaced' && u >= 0 && u <= 1) {
      packets.push(<Packet key={`sp${sh.k}`} x={lerp(GATE_X + 20, x1, u)} y={PATH_Y} />);
    }
  }
  // the queue held at the gate
  const gateA = win(t, T.politeness, 0.6) * (1 - win(t, T.perHost, 0.8));
  let queueN = 0;
  if (t >= T.politeness) {
    queueN = 4;
    if (t >= T.never) queueN = 3;
    queueN += Math.round(2 * win(t, T.noMatter, 1.6));
    if (t >= voice.end(3) + 0.6) queueN = Math.max(0, 5 - SPACED.filter((a) => t >= a).length);
    if (t < T.spread && t >= voice.end(3) + 0.6) queueN = 5;
  }
  const queue: ReactNode[] = [];
  for (let k = 0; k < queueN; k++) {
    queue.push(<Packet key={`q${k}`} x={GATE_X - 32 - k * 31} y={PATH_Y} a={gateA} />);
  }
  // the timer on the gate: between spaced fetches it sweeps once
  let dialU = 0;
  if (t >= T.spread - 0.2 && t < T.perHost) {
    const prev = [...SPACED].reverse().find((a) => t >= a) ?? T.spread - 1.25;
    dialU = clamp01((t - prev) / 1.25);
  } else if (t >= T.never && t < T.spread - 0.2) {
    dialU = clamp01((t - T.never) / 4) ;
  }

  return (
    <g>
      <CastDefs uid={UID} />
      {out}

      {/* the path the requests travel */}
      {t < T.perHost + 0.8 && (
        <line x1={RING0[0] + 56} y1={PATH_Y} x2={HOSTP.x - HOSTP.w / 2 - 14} y2={PATH_Y} stroke={GREEN} strokeWidth={2} strokeDasharray="2 8" opacity={hostIn * 0.6 * (1 - toField)} />
      )}

      {/* the field of hosts */}
      {fieldOn && (
        <g>
          {/* the thick stream: a trunk from the ring, one lane per row */}
          <g opacity={win(t, T.perHost + 1.0, 1.0)}>
            {Array.from({ length: FIELD.rows }, (_, r) => {
              const y = laneY(r);
              const d = `M${RING1[0] + 50},${RING1[1]} C${360},${RING1[1]} ${380},${y} ${470},${y} L${1290},${y}`;
              return (
                <g key={r}>
                  <path d={d} fill="none" stroke={GREEN} strokeWidth={lerp(3, 9, trunk)} opacity={0.55} />
                  <path d={d} fill="none" stroke={GREEN_LIT} strokeWidth={lerp(1.5, 3, trunk)} strokeDasharray="10 14" strokeDashoffset={-t * 90} opacity={0.9} />
                </g>
              );
            })}
            <path d={`M${RING1[0] + 46},${RING1[1]} L${330},${RING1[1]}`} stroke={GREEN} strokeWidth={lerp(8, 40, trunk)} strokeLinecap="round" opacity={0.6} />
            <path d={`M${RING1[0] + 46},${RING1[1]} L${330},${RING1[1]}`} stroke={GREEN_LIT} strokeWidth={lerp(2, 6, trunk)} strokeDasharray="12 10" strokeDashoffset={-t * 90} opacity={0.9} />
          </g>
          {TILES.map((tile) => {
            const a = fieldIn(tile.i);
            if (a <= 0.01) return null;
            const u = ((t + tile.off) / tile.period) % 1;
            const flash = clamp01(1 - u / 0.18) * (u < 0.18 ? 1 : 0);
            const drip = u > 0.82 ? (u - 0.82) / 0.18 : -1;
            return (
              <g key={tile.i}>
                {drip >= 0 && <rect x={tile.x - 5} y={lerp(laneY(tile.r), tile.y + FIELD.h / 2, drip) - 4} width={10} height={8} rx={4} fill={GREEN_LIT} opacity={a} />}
                <MiniHost x={tile.x} y={tile.y} w={FIELD.w} h={FIELD.h} u={u} flash={flash} a={a} sweep={sweepAt(tile.c)} />
              </g>
            );
          })}
        </g>
      )}

      {/* the firehose swings across the field, column by column */}
      {(() => {
        const a = life(t, T.others, T.firehose + 0.9, 0.3, 0.8);
        if (a <= 0) return null;
        const pos = clamp01((t - T.others - 0.1) / 3.4) * (FIELD.cols - 1);
        const cx = FIELD.x0 + pos * FIELD.dx;
        const top = FIELD.y0 - FIELD.h / 2 - 6;
        const bot = FIELD.y0 + (FIELD.rows - 1) * FIELD.dy + FIELD.h / 2 + 6;
        const x0 = RING1[0] + 40;
        return (
          <g opacity={a}>
            <polygon points={`${x0},${RING1[1] - 18} ${cx - 26},${top} ${cx + 26},${top} ${cx + 26},${bot} ${cx - 26},${bot} ${x0},${RING1[1] + 18}`} fill={GREEN_LIT} opacity={0.13} />
            <rect x={cx - 30} y={top} width={60} height={bot - top} rx={10} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={0.7} />
          </g>
        );
      })()}

      {/* the host */}
      {hostIn > 0 && toField < 1 && (
        <g transform={`translate(${hx},${hy}) scale(${lerp(0.7, 1, hostIn)}) translate(${-hx},${-hy})`} opacity={hostIn}>
          {ripple > 0.01 && <rect x={hx - hw / 2 - 12} y={hy - hh / 2 - 12} width={hw + 24} height={hh + 24} rx={16} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={ripple * 0.7} />}
          {load > 0.75 && <rect x={hx - hw / 2 - 16} y={hy - hh / 2 - 16} width={hw + 32} height={hh + 32} rx={18} fill={RED} opacity={0.12 * (load - 0.75) * 4} />}
          <Host uid={UID} x={hx} y={hy} w={hw} h={hh} load={load} dim={flicker} shake={shake} bays={4} />
        </g>
      )}
      {L('one small site', HOSTP.x - 10, HOSTP.y - HOSTP.h / 2 - 20, life(t, T.small, T.perHost, 0.5, 0.5) * hostIn, 30, TEXT)}
      {/* load meter name */}
      {L('load', HOSTP.x + HOSTP.w / 2 + 4, HOSTP.y - HOSTP.h / 2 - 14, life(t, T.backToBack, T.perHost, 0.4, 0.5), 24, loadColor(load), 'start', 650)}

      {/* attack */}
      {L('a crawl can look like an attack', 640, 92, life(t, T.indist, voice.end(0) + 1.4, 0.4, 0.5), 32, RED)}
      {L('a flood', HOSTP.x - 10, HOSTP.y + HOSTP.h / 2 + 48, life(t, T.flood, T.overloaded + 0.2, 0.3, 0.4), 34, RED, 'middle', 800)}
      {L('overloaded', HOSTP.x - 10, HOSTP.y + HOSTP.h / 2 + 48, life(t, T.overloaded, T.politeness - 0.4, 0.3, 0.4), 34, RED, 'middle', 800)}

      {packets}
      {queue}

      {/* webmaster mail */}
      {t > T.webmaster && t < T.politeness + 0.8 && (
        <g>
          {[0, 1, 2, 3, 4].map((k) => {
            const born = T.webmaster + k * 0.32;
            const u = ease.move(clamp01((t - born) / 0.5));
            const go = ease.move(clamp01((t - (T.owners + k * 0.12)) / 0.9));
            if (u <= 0) return null;
            const sx = lerp(HOSTP.x + 40, 1080 + (k % 2) * 8, u);
            const sy = lerp(HOSTP.y - 40, 300 - k * 30, u);
            const ex = RING0[0] + ((k % 2) * 2 - 1) * 6;
            const ey = RING0[1] + 20 - k * 12;
            const x = lerp(sx, ex, go);
            const y = lerp(sy, ey, go) - Math.sin(go * Math.PI) * 120;
            return <Envelope key={k} x={x} y={y} s={1.1} a={1 - win(t, T.politeness, 0.7)} />;
          })}
        </g>
      )}
      {L('webmaster mail', 1080, 352, life(t, T.webmaster + 0.4, T.owners + 0.5, 0.4, 0.4), 28, TEXT)}
      {L("the crawler's owners", RING0[0], RING0[1] - 104, life(t, T.owners, T.politeness, 0.4, 0.6), 28, GREEN_LIT)}
      {L('have to answer it', RING0[0], RING0[1] - 72, life(t, T.answer, T.politeness, 0.4, 0.6), 26, TEXT, 'middle', 500)}

      {/* the politeness gate */}
      {gateA > 0 && (
        <g opacity={gateA}>
          <rect x={GATE_X - 7} y={PATH_Y - 70} width={14} height={140} rx={6} fill={GREEN} />
          <rect x={GATE_X - 3} y={PATH_Y - 66} width={4} height={132} rx={2} fill={GREEN_LIT} opacity={0.6} />
          <Dial x={GATE_X} y={PATH_Y - 104} r={24} u={dialU} width={6} />
          {L('politeness', GATE_X - 30, PATH_Y + 118, life(t, T.politeness, T.robots, 0.4, 0.5), 34, GREEN_LIT, 'middle', 800)}
          {L('one at a time per host', GATE_X - 30, PATH_Y + 154, life(t, T.never, T.robots, 0.4, 0.5), 26, TEXT, 'middle', 600)}
          {L('timer', GATE_X, PATH_Y - 144, life(t, T.timer, T.perHost, 0.4, 0.5), 26, GREEN_LIT, 'middle', 650)}
        </g>
      )}

      {/* robots file */}
      {(() => {
        const a = life(t, T.robots, voice.end(4) + 0.6, 0.5, 0.5);
        if (a <= 0) return null;
        const pin = ease.pop(clamp01((t - T.robots) / 0.6));
        const cx = 1106;
        const cy = 240;
        return (
          <g opacity={a} transform={`translate(${cx},${cy}) scale(${0.7 + 0.3 * pin}) translate(${-cx},${-cy})`}>
            <path d={`M${HOSTP.x + HOSTP.w / 2 + 16},${HOSTP.y - 80} L${cx - 110},${cy}`} stroke={MUTED} strokeWidth={2} strokeDasharray="4 5" />
            <rect x={cx - 118} y={cy - 72} width={236} height={150} rx={12} fill="#f3f5f8" />
            <text x={cx - 98} y={cy - 36} fontSize={26} fontFamily={mono} fontWeight={700} fill="#1a2230">robots file</text>
            <text x={cx - 98} y={cy + 8} fontSize={24} fontFamily={mono} fill="#1a2230">/private/</text>
            <Cross x={cx + 70} y={cy} s={13} u={clamp01((t - T.offLimits) / 0.4)} w={5} />
            <text x={cx - 98} y={cy + 50} fontSize={22} fontFamily={mono} fill="#556070" opacity={clamp01((t - T.offLimits) / 0.4)}>off limits</text>
          </g>
        );
      })()}
      <Note x={1106} y={344} text="an example" anchor="middle" opacity={life(t, T.offLimits, voice.end(4) + 0.6, 0.4, 0.5)} />
      {(() => {
        const a = life(t, T.howOften, voice.end(4) + 0.6, 0.4, 0.5);
        if (a <= 0) return null;
        const strike = clamp01((t - T.notIn) / 0.5);
        return (
          <g opacity={a}>
            <rect x={988} y={368} width={236} height={60} rx={10} fill="none" stroke={GREY} strokeWidth={2.5} strokeDasharray="7 6" />
            <Txt x={1106} y={408} size={28} color={MUTED} weight={650}>how often?</Txt>
            <line x1={996} y1={398} x2={996 + 220 * strike} y2={398} stroke={RED} strokeWidth={4} />
            <Txt x={1106} y={464} size={26} color={TEXT} weight={600} opacity={strike}>not in the standard</Txt>
          </g>
        );
      })()}

      {/* same six fetches, spread out on the clock */}
      {(() => {
        const a = life(t, T.spread, T.perHost - 0.1, 0.5, 0.6);
        if (a <= 0) return null;
        const X0 = 460;
        const pxs = 110;
        const head = Math.min(t, SPACED[5] + 1.3);
        return (
          <g opacity={a}>
            <line x1={X0} y1={520} x2={X0 + (head - T.spread) * pxs} y2={520} stroke={MUTED} strokeWidth={2.5} />
            {SPACED.map((at, k) => {
              if (t < at) return null;
              const x = X0 + (at - T.spread) * pxs;
              const next = SPACED[k + 1];
              return (
                <g key={k}>
                  <line x1={x} y1={506} x2={x} y2={534} stroke={GREEN_LIT} strokeWidth={4} strokeLinecap="round" />
                  {next !== undefined && t > at && <Dial x={x + (pxs * 1.25) / 2} y={520} r={11} u={clamp01((t - at) / 1.25)} width={3} />}
                </g>
              );
            })}
          </g>
        );
      })()}
      {L('the same 6 fetches, spaced out', 760, 92, life(t, T.same, T.perHost - 0.3, 0.4, 0.5), 30, TEXT)}
      {L('wait = 10 × last download', GATE_X - 80, PATH_Y + 118, life(t, T.timer, T.perHost - 0.3, 0.4, 0.5), 26, TEXT, 'middle', 600)}
      <Note x={GATE_X - 80} y={PATH_Y + 150} text="an example" anchor="middle" opacity={life(t, T.timer, T.perHost - 0.3, 0.4, 0.5)} />
      {L('barely notices', HOSTP.x - 10, HOSTP.y + HOSTP.h / 2 + 48, life(t, T.barely, T.perHost - 0.2, 0.4, 0.4), 30, GREEN_LIT, 'middle', 700)}

      {/* field labels */}
      {L('each one dripped slowly', 880, 124, life(t, T.dripped, voice.end(6) + 1.6, 0.4, 0.5), 28, TEXT, 'middle', 600)}
      {L('many hosts, in parallel', 880, 88, life(t, T.thousands, voice.end(6) + 1.6, 0.4, 0.5), 32, GREEN_LIT)}

      {/* DNS: the crawler's own phone book */}
      {(() => {
        const a = life(t, T.lookup, voice.end(7) + 0.6, 0.5, 0.5);
        const chipA = life(t, T.resolving, voice.end(7), 0.3, 0.5);
        const nodes: ReactNode[] = [];
        if (chipA > 0) {
          // one fetch stops to turn a name into an address
          const cyc = clamp01((t - T.resolving) / 1.4);
          const flip = smooth((cyc - 0.4) / 0.3);
          nodes.push(
            <g key="dnschip" opacity={chipA}>
              <Chip uid={UID} x={250} y={lerp(RING1[1] - 60, 120, smooth(cyc * 2))} w={170} h={38} label={flip < 0.5 ? 'small.site' : 'its address'} size={22} />
              <Txt x={250} y={84} size={28} color={TEXT} opacity={smooth(cyc * 3)}>name → address</Txt>
            </g>,
          );
        }
        if (a > 0) {
          const k = clamp01((t - T.lookup) / 0.6);
          nodes.push(
            <g key="book" opacity={a}>
              <rect x={100} y={146} width={300} height={104} rx={12} fill="#1b2330" stroke={MUTED} strokeWidth={1.5} transform={`translate(0, ${(1 - k) * 20})`} />
              {[0, 1, 2].map((r) => (
                <g key={r}>
                  <rect x={122} y={164 + r * 28} width={92} height={10} rx={5} fill={CHIP} opacity={0.8} />
                  <text x={226} y={175 + r * 28} fontSize={20} fill={MUTED} fontFamily={mono}>→</text>
                  <rect x={256} y={164 + r * 28} width={110} height={10} rx={5} fill="#c8d2df" opacity={0.7} />
                </g>
              ))}
              <Dial x={398} y={150} r={18} u={t > T.refreshed ? ((t - T.refreshed) / 2.2) % 1 : 0} width={4} color={AMBER} />
              <Txt x={250} y={276} size={24} color={TEXT} weight={600}>DNS = the web's phone book</Txt>
            </g>,
          );
        }
        return nodes;
      })()}
      {(() => {
        // Mercator's measurement, to scale
        const a = life(t, T.bottleneck + 0.4, voice.end(7) + 0.6, 0.5, 0.5);
        if (a <= 0) return null;
        const b1 = win(t, T.bottleneck + 0.4, 0.8);
        const b2 = win(t, T.lookup + 0.6, 0.8);
        const W = 230;
        return (
          <g opacity={a}>
            <Txt x={56} y={428} size={22} anchor="start" color={MUTED} weight={600}>time on lookups (Mercator)</Txt>
            <rect x={56} y={442} width={W * 0.87 * b1} height={22} rx={5} fill={RED} opacity={0.85} />
            <Txt x={56 + W * 0.87 * b1 + 8} y={461} size={22} anchor="start" color={TEXT} weight={700}>87%</Txt>
            <rect x={56} y={474} width={W * 0.25 * b2} height={22} rx={5} fill={GREEN_LIT} opacity={0.9} />
            <Txt x={56 + W * 0.25 * b2 + 8} y={493} size={22} anchor="start" color={TEXT} weight={700} opacity={b2}>25% after</Txt>
          </g>
        );
      })()}

      {/* connection pool */}
      {(() => {
        const a = life(t, T.holds, T.slows - 0.2, 0.5, 0.6);
        if (a <= 0) return null;
        const n = 11;
        return (
          <g opacity={a}>
            {Array.from({ length: n }, (_, i) => {
              const dy = (i - (n - 1) / 2) * 7;
              const d = `M${RING1[0] + 48},${RING1[1] + dy * 0.4} C${300},${RING1[1] + dy} ${360},${RING1[1] + dy * 2.6} ${440},${RING1[1] + dy * 3.2}`;
              return <path key={i} d={d} fill="none" stroke={GREEN_LIT} strokeWidth={2} opacity={0.75} />;
            })}
            {(() => {
              // a request goes down one pipe and comes back; the pipe stays lit
              const u = clamp01((t - T.reuses) / 1.4);
              if (u <= 0 || u >= 1) return null;
              const v = u < 0.5 ? u * 2 : 2 - u * 2;
              return <Packet x={lerp(RING1[0] + 60, 430, v)} y={RING1[1] + lerp(0, 10, v)} />;
            })()}
            <Txt x={RING1[0]} y={RING1[1] + 100} size={28} color={GREEN_LIT} weight={700}>connection pool</Txt>
            <Note x={RING1[0]} y={RING1[1] + 132} text="about 300 open at once" anchor="middle" />
            <Note x={RING1[0]} y={RING1[1] + 160} text="(Google, 1998)" anchor="middle" />
          </g>
        );
      })()}
      {(() => {
        // the alternative: a new pipe built before every request
        const a = life(t, T.handshake - 0.2, T.slows - 0.3, 0.4, 0.5);
        if (a <= 0) return null;
        const cyc = ((t - T.handshake) / 1.1) % 1;
        const build = clamp01(cyc / 0.45);
        const go = clamp01((cyc - 0.45) / 0.35);
        return (
          <g opacity={a}>
            <Ring uid={UID} x={80} y={150} r={18} spin={spin} glow={0} />
            <rect x={380} y={128} width={36} height={42} rx={5} fill={`url(#${UID}-host)`} />
            <line x1={102} y1={150} x2={102 + 270 * build} y2={150} stroke={AMBER} strokeWidth={3} strokeDasharray="6 5" />
            <rect x={196} y={104} width={84} height={30} rx={6} fill={AMBER} opacity={build > 0.2 && go < 0.01 ? 0.9 : 0.3} />
            <text x={238} y={125} fontSize={20} textAnchor="middle" fontFamily={mono} fill="#2a1a00" fontWeight={700}>hello</text>
            {go > 0 && go < 1 && <Packet x={lerp(102, 370, go)} y={150} />}
            <Txt x={240} y={206} size={24} color={TEXT} weight={600}>handshake = the hello</Txt>
            <Txt x={240} y={236} size={24} color={TEXT} weight={600}>before each fetch</Txt>
          </g>
        );
      })()}

      {/* one host only: the crawler waits */}
      {inset > 0 && (
        <g opacity={inset}>
          <rect x={50} y={70} width={360} height={190} rx={16} fill="#0c1119" stroke="#334155" strokeWidth={2} />
          <Ring uid={UID} x={130} y={166} r={30} spin={0} idle={1} glow={0} />
          <MiniHost x={300} y={170} w={56} h={64} u={((t - T.slows) / 4) % 1} flash={0} slowDial />
          <Txt x={230} y={106} size={24} color={MUTED} weight={650}>one host only:</Txt>
          <Txt x={230} y={240} size={24} color={TEXT} weight={650}>the crawler waits</Txt>
        </g>
      )}
      {L('fast across many hosts', 880, 100, life(t, T.fastOnly, D + 1, 0.4, 0.5), 32, GREEN_LIT)}

      {/* the ring, last so it sits on top of its own stream */}
      <Ring uid={UID} x={ringX} y={ringY} r={ringR} spin={spin} />
      {L('crawler', RING0[0], RING0[1] + 92, life(t, 1.0, T.fills, 0.5, 0.5), 28, GREEN_LIT, 'middle', 700)}
    </g>
  );
}

function mix2(k: number): string {
  return k % 2 ? '#ff9aa0' : RED;
}

export const vizScene = () => scene;
