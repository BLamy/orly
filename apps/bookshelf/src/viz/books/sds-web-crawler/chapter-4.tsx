// The Web Crawler, chapter 4: chapter 3's barcode rows break into a wall of 48 stored page copies. Each tile is
// bright when fresh and dims with age; a one-week dial sweeps and every tile is due again, then each row gets its own
// clock, popular rows sooner. Two tiles from Cho and Garcia-Molina's study, a robots file, and at the end the clocks
// feed chips back into the frontier ladder.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  Barcode,
  CHIP,
  CastDefs,
  Chip,
  Cross,
  Dial,
  GREEN_LIT,
  Head,
  MUTED,
  Note,
  RED,
  TEXT,
  Txt,
  barsFor,
  bump,
  clamp01,
  lerp,
  life,
  mix,
  mono,
  smooth,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'sds-web-crawler-4';
const D = voice.duration;

const T = {
  stale: voice.on(0, 'stale'),
  editing: voice.on(0, 'keeps editing'),
  yourCopy: voice.on(0, 'your copy'),
  timestamp: voice.on(1, 'timestamp'),
  lastTime: voice.on(1, 'the last time'),
  age: voice.on(1, 'age'),
  after: voice.on(2, 'after a default'),
  week: voice.on(2, 'week'),
  every: voice.on(2, 'every page'),
  link: voice.on(2, 'its link'),
  scale: voice.on(3, 'at this scale'),
  billion: voice.on(3, 'a billion'),
  four: voice.on(3, 'four billion'),
  most: voice.on(3, 'most of them'),
  notAge: voice.on(4, 'do not age'),
  popular: voice.on(4, 'popular'),
  stale4: voice.on(4, 'stale copy'),
  rankAware: voice.on(5, 'rank aware'),
  popularSites: voice.on(5, 'popular sites'),
  quiet: voice.on(5, 'quiet'),
  mining: voice.on(6, 'data mining'),
  mean: voice.on(6, 'mean time'),
  rhythm: voice.on(6, 're crawl'),
  careful: voice.on(7, 'careful'),
  even: voice.on(7, 'even schedule'),
  keepsMore: voice.on(7, 'keeps more'),
  matches: voice.on(7, 'matches'),
  simpl: voice.on(8, 'simplification'),
  changed: voice.on(8, 'changed page'),
  newPage: voice.on(8, 'new page'),
  owner: voice.on(9, 'site owner'),
  robots: voice.on(9, 'robots file'),
  named: voice.on(9, 'named paths'),
  pause: voice.on(9, 'requested pause'),
  google: voice.on(9, 'google ignores'),
  frontier: voice.on(10, 'frontier again'),
  clocks: voice.on(10, 'fed by clocks'),
  never: voice.on(10, 'never runs dry'),
  hungry: voice.on(10, 'changes what'),
};

// ───────────────────────── the wall of stored copies ─────────────────────────
const COLS = 8;
const ROWS = 6;
const TW = 66;
const TH = 50;
const GX = 80;
const GY = 64;
const X0 = 150;
const Y0 = 148;
const rand = mulberry32(404);
const TILES = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  const k = i % 10;
  const j = Math.floor(i / 10);
  return {
    i,
    c,
    r,
    x: X0 + c * GX,
    y: Y0 + r * GY,
    // where it starts: one of chapter 3's barcode rows, cut in pieces
    sx: 836 + 40 + j * 72,
    sy: 112 + k * 40,
    tau: 5 + rand() * 30, // how fast its page drifts from the copy once pages age at their own speed
    off: rand(),
  };
});
const AT_REFRESH_ALL = T.every;
const RANK_START = T.popularSites;
const rowPeriod = (r: number) => 1.1 + r * 0.85; // popular rows come due sooner
const SELECTED = TILES[2 * COLS + 5];
const CHANGED = TILES[3 * COLS + 2];
const PRIVATE_COL = 7;

function lastRefresh(tile: (typeof TILES)[number], t: number): number {
  let last = -tile.off * 2;
  if (t >= AT_REFRESH_ALL) last = AT_REFRESH_ALL + tile.c * 0.06;
  if (t >= RANK_START && !(t >= T.named && tile.c === PRIVATE_COL)) {
    const P = rowPeriod(tile.r);
    const o = tile.off * P;
    const n = Math.floor((t - RANK_START - o) / P);
    if (n >= 0) last = RANK_START + o + n * P;
  }
  return Math.min(last, t);
}
function freshAt(tile: (typeof TILES)[number], t: number): number {
  const last = lastRefresh(tile, t);
  const tau = t < T.notAge ? 24 : lerp(24, tile.tau, win(t, T.notAge, 1.5));
  return Math.exp(-(t - last) / tau);
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Tile({ x, y, w, h, fresh, flash = 0, red = 0, a = 1, struck = 0 }: { x: number; y: number; w: number; h: number; fresh: number; flash?: number; red?: number; a?: number; struck?: number }) {
  if (a <= 0.003) return null;
  const fill = mix('#2a3342', '#f3f5f8', clamp01(fresh));
  const ink = mix('#3c4656', '#9aa4b2', clamp01(fresh));
  return (
    <g opacity={a}>
      {flash > 0.02 && <rect x={x - w / 2 - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={9} fill={GREEN_LIT} opacity={0.45 * flash} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill={fill} />
      <rect x={x - w * 0.36} y={y - h * 0.26} width={w * 0.6} height={Math.max(3, h * 0.08)} rx={2} fill={ink} />
      <rect x={x - w * 0.36} y={y - h * 0.06} width={w * 0.46} height={Math.max(3, h * 0.08)} rx={2} fill={ink} />
      <rect x={x - w * 0.36} y={y + h * 0.14} width={w * 0.54} height={Math.max(3, h * 0.08)} rx={2} fill={ink} />
      {red > 0.02 && <rect x={x - w / 2 - 3} y={y - h / 2 - 3} width={w + 6} height={h + 6} rx={8} fill="none" stroke={RED} strokeWidth={4} opacity={red} />}
      {struck > 0.02 && <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill="#0a0d12" opacity={0.65 * struck} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const nodes: ReactNode[] = [];

  // ── the wall
  const form = (i: number) => ease.move(clamp01((t - 0.15 - (i % 10) * 0.05 - Math.floor(i / 10) * 0.08) / 1.3));
  const condense = ease.move(clamp01((t - T.careful) / 1.1)) * (1 - ease.move(clamp01((t - (voice.end(7) + 0.5)) / 1.0)));
  const wallA = 1 - condense;
  const allFlash = bump(t, AT_REFRESH_ALL + 0.25, 0.5);
  const strikeU = win(t, T.named, 0.8);
  const swapU = ease.move(clamp01((t - T.changed) / 1.0));
  const popRow = life(t, T.popular, voice.end(4) + 0.8, 0.4, 0.5);
  const staleRed = life(t, T.stale4, voice.end(4) + 0.8, 0.3, 0.5);
  const tiles: ReactNode[] = [];
  for (const tile of TILES) {
    const f = form(tile.i);
    const x = lerp(tile.sx, tile.x, f);
    const y = lerp(tile.sy, tile.y, f);
    const w = lerp(26, TW, f);
    const h = lerp(26, TH, f);
    const fresh = freshAt(tile, t);
    const last = lastRefresh(tile, t);
    const flash = t >= RANK_START ? clamp01(1 - (t - last) / 0.45) : allFlash;
    const isStale = tile.r === 0 && tile.c === 3;
    if (tile === CHANGED && swapU > 0) {
      // a changed page is swapped for a new tile, the same size and weight
      tiles.push(<Tile key="old" x={x - swapU * 0} y={y - swapU * 60} w={w} h={h} fresh={fresh} a={(1 - swapU) * wallA} />);
      tiles.push(<Tile key="new" x={x} y={y + (1 - swapU) * 60} w={w} h={h} fresh={1} flash={bump(t, T.changed + 1.0, 0.6)} a={swapU * wallA} />);
      continue;
    }
    tiles.push(
      <Tile
        key={tile.i}
        x={x}
        y={y}
        w={w}
        h={h}
        fresh={t < 0.15 ? 1 : fresh}
        flash={flash}
        red={isStale ? staleRed : 0}
        a={wallA}
        struck={tile.c === PRIVATE_COL ? strikeU : 0}
      />,
    );
  }
  nodes.push(<g key="tiles">{tiles}</g>);
  // chapter 3's barcodes, still printed on the pieces as they fly apart
  if (t < 1.6) {
    nodes.push(
      <g key="bars" opacity={1 - smooth((t - 0.1) / 0.8)}>

        {Array.from({ length: 10 }, (_, k) => (
          <g key={k}>
            <rect x={836} y={112 + k * 40 - 16} width={384} height={32} rx={8} fill="#132018" stroke="#2c4a30" />
            <rect x={1070} y={112 + k * 40 - 12} width={138} height={24} rx={4} fill="#e9eef4" />
            <Barcode x={1076} y={112 + k * 40 - 9} w={126} h={18} bars={barsFor(`ch1row${k}`)} />
          </g>
        ))}
      </g>,
    );
  }
  nodes.push(<Txt key="wl" x={X0 + (COLS - 1) * GX * 0.5} y={98} size={28} weight={700} opacity={win(t, 1.0, 0.6) * wallA * (1 - popRow) * (1 - life(t, T.mining, voice.end(6) + 0.6, 0.5, 0.5)) * (1 - win(t, T.clocks - 0.4, 0.4))}>stored copies</Txt>);
  nodes.push(<Note key="wn" x={X0 + (COLS - 1) * GX * 0.5} y={Y0 + ROWS * GY + 8} text="bright = fresh, dim = old" anchor="middle" opacity={life(t, T.stale, voice.end(1) + 1, 0.5, 0.5) * wallA} />);

  // ── line 0: your copy against the live page
  const pairA = life(t, T.yourCopy - 0.5, voice.at(1) + 1.2, 0.5, 0.5);
  if (pairA > 0) {
    const liveChange = Math.floor(Math.max(0, t - T.editing) / 0.6);
    nodes.push(
      <g key="pair" opacity={pairA}>
        <Tile x={940} y={270} w={150} h={116} fresh={0.42} />
        <Tile x={1130} y={270} w={150} h={116} fresh={1} flash={bump(t % 0.6, 0.05, 0.12) * 0} />
        <rect x={1130 - 54} y={270 - 30 + (liveChange % 3) * 18} width={108} height={9} rx={4} fill={GREEN_LIT} />
        <Txt x={940} y={364} size={28} weight={700} color={MUTED}>your copy</Txt>
        <Txt x={1130} y={364} size={28} weight={700} color={GREEN_LIT}>the live page</Txt>
        <Txt x={1035} y={280} size={34} weight={800} color={RED}>≠</Txt>
      </g>,
    );
  }

  // ── line 1: the timestamp, and age
  const tsA = life(t, T.timestamp - 0.6, voice.end(1) + 1.0, 0.5, 0.5);
  if (tsA > 0) {
    const ageU = clamp01((t - T.age) / 2.6);
    nodes.push(
      <g key="ts" opacity={tsA}>
        <path d={`M${SELECTED.x + TW / 2 + 6},${SELECTED.y} L${860},${236}`} stroke={MUTED} strokeWidth={2} strokeDasharray="4 5" />
        <rect x={860} y={196} width={360} height={84} rx={12} fill="#132018" stroke="#2c4a30" />
        <rect x={878} y={214} width={120} height={48} rx={4} fill="#e9eef4" />
        <Barcode x={884} y={220} w={108} h={36} bars={barsFor('selected')} />
        <circle cx={1040} cy={238} r={20} fill="none" stroke={AMBER} strokeWidth={3} />
        <line x1={1040} y1={238} x2={1040} y2={224} stroke={AMBER} strokeWidth={3} />
        <line x1={1040} y1={238} x2={1050} y2={244} stroke={AMBER} strokeWidth={3} />
        <Txt x={1130} y={247} size={26} weight={700} color={AMBER}>last seen</Txt>
        <Txt x={1040} y={326} size={26} weight={650} opacity={win(t, T.timestamp + 0.3, 0.5)}>timestamp = the last time</Txt>
        <Txt x={1040} y={358} size={26} weight={650} opacity={win(t, T.timestamp + 0.3, 0.5)}>we saw this page</Txt>
        <g opacity={win(t, T.age, 0.4)}>
          <rect x={860} y={398} width={360 * ageU} height={26} rx={6} fill={AMBER} opacity={0.85} />
          <Txt x={1040} y={460} size={26} weight={700}>age = now − timestamp</Txt>
        </g>
      </g>,
    );
  }
  const selGlow = life(t, T.timestamp - 0.6, voice.end(1) + 1.0, 0.5, 0.5);
  if (selGlow > 0) nodes.push(<rect key="sel" x={SELECTED.x - TW / 2 - 6} y={SELECTED.y - TH / 2 - 6} width={TW + 12} height={TH + 12} rx={9} fill="none" stroke={AMBER} strokeWidth={3} opacity={selGlow} />);

  // ── line 2: one week, every page due again, links back onto the frontier
  const dialA = life(t, T.after - 0.4, voice.end(2) + 0.8, 0.5, 0.5);
  const sweep = clamp01((t - T.after) / (T.week - T.after + 0.4));
  if (dialA > 0) {
    nodes.push(
      <g key="week" opacity={dialA}>
        <circle cx={930} cy={270} r={96} fill="#0f151f" />
        <Dial x={930} y={270} r={86} u={sweep} width={12} color={GREEN_LIT} />
        <Txt x={930} y={268} size={34} weight={800}>1</Txt>
        <Txt x={930} y={300} size={24} weight={650} color={MUTED}>week</Txt>
        <Txt x={930} y={410} size={26} weight={650}>one week</Txt>
        <Note x={930} y={440} text="(the primer's example)" anchor="middle" />
        <Txt x={920} y={146} size={30} weight={750} color={GREEN_LIT} opacity={win(t, T.every, 0.4)}>every page due again</Txt>
      </g>,
    );
  }
  // the ladder at the right edge: refreshed links fly into it
  const ladA = life(t, T.link - 0.3, voice.end(2) + 0.8, 0.4, 0.5) + 0;
  const ladFinal = win(t, T.frontier, 0.8);
  const LX = 1162;
  const ladderOn = Math.max(ladA, ladFinal);
  if (ladderOn > 0) {
    const chips: ReactNode[] = [];
    for (let k = 0; k < 8; k++) chips.push(<Chip key={k} uid={UID} x={LX} y={150 + k * 46} w={128 - k * 3} h={34} tone={k < 5 ? 'chip' : 'dim'} />);
    nodes.push(
      <g key="lad" opacity={ladderOn}>
        {chips}
        <Txt x={LX} y={110} size={26} weight={750} spacing={1}>FRONTIER</Txt>
      </g>,
    );
  }
  if (ladA > 0) {
    const fly: ReactNode[] = [];
    for (let k = 0; k < 12; k++) {
      const tile = TILES[(k * 7) % TILES.length];
      const u = ease.move(clamp01((t - T.link - k * 0.07) / 0.9));
      if (u <= 0 || u >= 1) continue;
      const tx = LX;
      const ty = 150 + (k % 8) * 46;
      fly.push(<Chip key={k} uid={UID} x={lerp(tile.x, tx, u)} y={lerp(tile.y, ty, u) - Math.sin(u * Math.PI) * 60} w={lerp(40, 140, u)} h={lerp(16, 32, u)} />);
    }
    nodes.push(<g key="fly">{fly}</g>);
  }

  // ── line 3: the arithmetic of routine
  const sumA = life(t, T.billion - 0.1, voice.end(3) + 1.6, 0.4, 0.5);
  if (sumA > 0) {
    const b2 = win(t, T.four, 0.4);
    const bar = win(t, T.most, 0.8);
    nodes.push(
      <g key="sum" opacity={sumA}>
        <Txt x={1030} y={170} size={46} weight={800}>1,000,000,000</Txt>
        <Txt x={1030} y={204} size={26} weight={600} color={CHIP}>links</Txt>
        <Txt x={1030} y={250} size={30} weight={650} color={MUTED}>× about 4 weeks</Txt>
        <g opacity={b2}>
          <Txt x={1030} y={318} size={46} weight={800}>= 4,000,000,000</Txt>
          <Txt x={1030} y={352} size={26} weight={600} color={CHIP}>fetches / month</Txt>
        </g>
        <Note x={1030} y={386} text="assumed in the design" anchor="middle" />
        <g opacity={bar}>
          <rect x={850} y={414} width={366} height={30} rx={6} fill={GREEN_LIT} opacity={0.85} />
          <rect x={1206} y={414} width={10} height={30} rx={3} fill={AMBER} />
          <Txt x={1020} y={476} size={24} weight={650} color={GREEN_LIT}>nearly all revisits</Txt>
        </g>
      </g>,
    );
  }

  // ── line 4: pages age at different speeds; popular and stale hurts most
  if (popRow > 0) {
    nodes.push(
      <g key="pop" opacity={popRow * wallA}>
        <Txt x={X0 + (COLS - 1) * GX * 0.5} y={104} size={26} weight={700} color={AMBER}>popular: searched often</Txt>
        <rect x={X0 - TW / 2 - 8} y={Y0 - TH / 2 - 8} width={(COLS - 1) * GX + TW + 16} height={TH + 16} rx={10} fill="none" stroke={AMBER} strokeWidth={2.5} opacity={0.8} />
      </g>,
    );
  }
  nodes.push(<Txt key="sp1" x={1030} y={240} size={28} weight={650} opacity={life(t, T.notAge, voice.end(4) + 0.6, 0.4, 0.5)}>some pages change fast,</Txt>);
  nodes.push(<Txt key="sp2" x={1030} y={274} size={28} weight={650} opacity={life(t, T.notAge, voice.end(4) + 0.6, 0.4, 0.5)}>some rarely</Txt>);
  nodes.push(<Txt key="sp3" x={1030} y={350} size={28} weight={750} color={RED} opacity={life(t, T.stale4, voice.end(4) + 0.6, 0.4, 0.5)}>popular + stale</Txt>);
  nodes.push(<Txt key="sp4" x={1030} y={384} size={28} weight={750} color={RED} opacity={life(t, T.stale4, voice.end(4) + 0.6, 0.4, 0.5)}>= hurts the most</Txt>);

  // ── line 5 on: one clock per row, popular rows sooner
  const rowDialA = win(t, T.rankAware, 0.8) * wallA;
  if (rowDialA > 0) {
    const dials: ReactNode[] = [];
    for (let r = 0; r < ROWS; r++) {
      const P = rowPeriod(r);
      const u = t >= RANK_START ? ((t - RANK_START) / P) % 1 : 0;
      dials.push(<Dial key={r} x={X0 - TW / 2 - 34} y={Y0 + r * GY} r={18} u={u} width={4} color={GREEN_LIT} />);
    }
    nodes.push(<g key="dials" opacity={rowDialA}>{dials}</g>);
  }
  nodes.push(<Txt key="r1" x={X0 + (COLS - 1) * GX + TW / 2 + 24} y={Y0 + 9} size={28} weight={750} color={GREEN_LIT} anchor="start" opacity={life(t, T.popularSites, voice.end(5) + 1.2, 0.4, 0.5)}>popular: sooner</Txt>);
  nodes.push(<Txt key="r2" x={X0 + (COLS - 1) * GX + TW / 2 + 24} y={Y0 + 5 * GY + 9} size={28} weight={750} color={MUTED} anchor="start" opacity={life(t, T.quiet, voice.end(5) + 1.2, 0.4, 0.5)}>quiet: the full week</Txt>);

  // ── line 6: mean time between changes
  const minA = life(t, T.mining, voice.end(6) + 0.6, 0.5, 0.5);
  if (minA > 0) {
    const AX0 = 860;
    const PX = 44;
    const dayX = (d: number) => AX0 + d * PX;
    const ticks = [1, 3, 5, 7];
    const tickU = win(t, T.mean - 0.6, 1.2);
    const gapU = win(t, T.mean + 0.6, 1.0);
    const ringU = win(t, T.rhythm, 0.6);
    nodes.push(
      <g key="mine" opacity={minA}>
        <path d={`M${SELECTED.x + TW / 2 + 6},${SELECTED.y} L${AX0 - 10},${270}`} stroke={MUTED} strokeWidth={2} strokeDasharray="4 5" />
        <line x1={AX0} y1={270} x2={dayX(8)} y2={270} stroke={MUTED} strokeWidth={3} />
        {[0, 8].map((d) => (
          <Txt key={d} x={dayX(d)} y={302} size={20} weight={500} color={MUTED}>{d}</Txt>
        ))}
        {ticks.map((d, i) => (
          <Txt key={`l${d}`} x={dayX(d)} y={302} size={22} weight={700} color={AMBER} opacity={clamp01(tickU * 4 - i)}>{d}</Txt>
        ))}
        <Txt x={dayX(4)} y={334} size={22} weight={500} color={MUTED}>day</Txt>
        {ticks.map((d, i) => (
          <line key={d} x1={dayX(d)} y1={248} x2={dayX(d)} y2={270} stroke={AMBER} strokeWidth={5} strokeLinecap="round" opacity={clamp01(tickU * 4 - i)} />
        ))}
        {[0, 1, 2].map((i) => (
          <g key={i} opacity={clamp01(gapU * 3 - i)}>
            <path d={`M${dayX(ticks[i]) + 4},${232} Q${dayX(ticks[i] + 1)},${206} ${dayX(ticks[i + 1]) - 4},${232}`} fill="none" stroke={GREEN_LIT} strokeWidth={2.5} />
            <Txt x={dayX(ticks[i] + 1)} y={204} size={22} weight={700} color={GREEN_LIT}>2</Txt>
          </g>
        ))}
        <Txt x={1040} y={150} size={28} weight={700}>mean gap between changes</Txt>
        <Txt x={1040} y={410} size={28} weight={750} color={GREEN_LIT} opacity={gapU}>mean gap: 2 days</Txt>
        <Note x={1040} y={458} text="made-up example" anchor="middle" />
        <g opacity={ringU}>
          <Dial x={SELECTED.x} y={SELECTED.y} r={44} u={((t - T.rhythm) / 1.6) % 1} width={5} color={GREEN_LIT} />
        </g>
      </g>,
    );
  }

  // ── line 7: two pages from the study, even against proportional
  if (condense > 0.001) {
    const A: [number, number] = [300, 270];
    const B: [number, number] = [580, 270];
    const bars = win(t, T.keepsMore, 0.9);
    const H = 250;
    const BASE = 470;
    nodes.push(
      <g key="study" opacity={condense}>
        <Tile x={A[0]} y={A[1]} w={200} h={150} fresh={0.7 + 0.3 * Math.abs(Math.sin(t * 9))} />
        <Tile x={B[0]} y={B[1]} w={200} h={150} fresh={0.85 + 0.15 * Math.abs(Math.sin(t * 1))} />
        <Txt x={A[0]} y={A[1] - 100} size={28} weight={750}>page A</Txt>
        <Txt x={A[0]} y={A[1] + 112} size={26} weight={600} color={AMBER}>changes 9× a day</Txt>
        <Txt x={B[0]} y={B[1] - 100} size={28} weight={750}>page B</Txt>
        <Txt x={B[0]} y={B[1] + 112} size={26} weight={600} color={MUTED}>changes 1× a day</Txt>
        {/* freshness, normalised so the even schedule is 1.00 */}
        <line x1={860} y1={BASE - H} x2={1220} y2={BASE - H} stroke={MUTED} strokeWidth={2} strokeDasharray="6 6" opacity={bars} />
        <line x1={860} y1={BASE} x2={1220} y2={BASE} stroke={MUTED} strokeWidth={2} />
        <rect x={890} y={BASE - H * bars} width={110} height={H * bars} rx={6} fill={GREEN_LIT} opacity={0.9} />
        <Txt x={945} y={BASE - H * bars - 14} size={30} weight={800} color={GREEN_LIT} opacity={bars}>1.00</Txt>
        <Txt x={945} y={BASE + 34} size={24} weight={650} opacity={win(t, T.even, 0.4)}>even</Txt>
        <Txt x={945} y={BASE + 62} size={20} weight={500} color={MUTED} opacity={win(t, T.even, 0.4)}>(baseline)</Txt>
        {/* the proportional schedule: below the baseline, no exact value given, so drawn without a top */}
        <g opacity={win(t, T.matches, 0.6)}>
          <defs>
            <linearGradient id={`${UID}-fuzzy`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor={AMBER} stopOpacity="0.85" />
              <stop offset="0.6" stopColor={AMBER} stopOpacity="0.45" />
              <stop offset="1" stopColor={AMBER} stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x={1070} y={BASE - H * 0.85} width={110} height={H * 0.85} rx={6} fill={`url(#${UID}-fuzzy)`} />
          <Txt x={1125} y={BASE + 34} size={24} weight={650}>matching the pace</Txt>
          <Txt x={1125} y={BASE - H * 0.5} size={28} weight={800} color={AMBER}>lower</Txt>
        </g>
        <Txt x={1040} y={150} size={26} weight={650} color={MUTED} opacity={bars}>copies kept fresh</Txt>
      </g>,
    );
  }

  // ── line 8: a changed page is counted as a new page
  nodes.push(
    <g key="newp" opacity={life(t, T.changed, voice.end(8) + 1.0, 0.4, 0.5)}>
      <Txt x={1030} y={250} size={30} weight={750}>changed page</Txt>
      <Txt x={1030} y={290} size={30} weight={750} color={GREEN_LIT}>= counted as a new page</Txt>
      <g opacity={win(t, T.newPage, 0.4)}>
        <path d={`M${CHANGED.x + TW / 2 + 8},${CHANGED.y} L${900},${352}`} stroke={GREEN_LIT} strokeWidth={2} strokeDasharray="4 5" />
        <Txt x={1030} y={362} size={34} weight={800} color={GREEN_LIT}>+1 page</Txt>
      </g>
    </g>,
  );

  // ── line 9: robots file, and a crawl-delay that is ignored
  const robA = life(t, T.robots - 0.2, voice.end(9) + 0.8, 0.4, 0.5);
  if (robA > 0) {
    const cx = PRIVATE_COL;
    const colX = X0 + cx * GX;
    const ignore = win(t, T.google, 0.6);
    nodes.push(
      <g key="rob" opacity={robA}>
        <rect x={900} y={150} width={290} height={110} rx={12} fill="#f3f5f8" />
        <text x={920} y={190} fontSize={26} fontFamily={mono} fontWeight={700} fill="#1a2230">robots file</text>
        <text x={920} y={232} fontSize={24} fontFamily={mono} fill="#1a2230" opacity={strikeU}>keep out: /private/</text>
        <path d={`M${900},${205} L${colX + TW / 2 + 8},${Y0}`} stroke={MUTED} strokeWidth={2} strokeDasharray="4 5" opacity={strikeU} />
        <Txt x={colX} y={Y0 + ROWS * GY - 4} size={22} weight={650} color={MUTED} opacity={strikeU}>/private/</Txt>
        <g opacity={win(t, T.pause, 0.5)}>
          <rect x={930} y={310} width={250} height={84} rx={8} fill={lerp(1, 0, ignore) > 0.5 ? '#ffe9a8' : '#59606b'} transform="rotate(-3 1055 352)" />
          <text x={950} y={360} fontSize={24} fontFamily={mono} fontWeight={700} fill="#2a2a2a" transform="rotate(-3 1055 352)">crawl-delay: 10</text>
          <Cross x={1055} y={352} s={44} u={ignore} w={7} />
          <Note x={1055} y={424} text="an example" anchor="middle" />
        </g>
        <Txt x={1045} y={470} size={28} weight={750} color={RED} opacity={ignore}>Google ignores it</Txt>
      </g>,
    );
  }
  nodes.push(
    <g key="robl" opacity={life(t, T.named, voice.end(9) + 0.8, 0.4, 0.5)}>
      <Txt x={1045} y={92} size={26} weight={650}>keeps the crawler</Txt>
      <Txt x={1045} y={124} size={26} weight={650}>out of named paths</Txt>
    </g>,
  );

  // ── line 10: clocks feed the frontier too
  if (t > T.frontier - 0.2) {
    const fly: ReactNode[] = [];
    for (let k = 0; k < 14; k++) {
      // from the wall, pushed by the row clocks; and from above, links found in pages
      const fromWall = k % 2 === 0;
      const P = 1.3;
      const ph = ((t - T.clocks - k * 0.37) / P) % 1;
      if (t < (fromWall ? T.clocks : T.frontier) + k * 0.2 || ph < 0) continue;
      const tile = TILES[(k * 11) % TILES.length];
      const sx = fromWall ? tile.x : 900 + (k % 4) * 40;
      const sy = fromWall ? tile.y : 80;
      const ty = 150 + (k % 8) * 46;
      const u = ease.move(ph);
      fly.push(<Chip key={k} uid={UID} x={lerp(sx, LX, u)} y={lerp(sy, ty, u) - (fromWall ? Math.sin(u * Math.PI) * 50 : 0)} w={lerp(44, 130, u)} h={lerp(16, 30, u)} opacity={smooth(ph * 5) * (1 - smooth((ph - 0.85) / 0.15))} />);
    }
    nodes.push(<g key="feed">{fly}</g>);
    nodes.push(
      <g key="feedl">
        <Txt x={910} y={500} size={26} weight={700} color={CHIP} opacity={win(t, T.frontier, 0.5)} anchor="middle">links feed the frontier</Txt>
        <Txt x={X0 + (COLS - 1) * GX * 0.5} y={104} size={28} weight={750} color={GREEN_LIT} opacity={win(t, T.clocks, 0.5)}>clocks feed it too</Txt>
        <path d={`M${X0 + (COLS - 1) * GX + TW / 2 + 16},${300} L${LX - 90},${300}`} stroke={GREEN_LIT} strokeWidth={4} opacity={win(t, T.clocks, 0.6)} />
        {t > T.clocks + 0.5 && <Head x={LX - 86} y={300} a={0} s={16} />}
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
