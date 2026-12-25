// The Social Feed, chapter 1: one tweet is written once and read over and over; the writes bar is dwarfed by the reads
// bar, the bars split into 1 write tile against 17 read tiles on a beam that tips toward reads, and the write tile
// swells (the expensive part, done once: fan-out) while the read tiles thin to cheap slivers.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CastDefs,
  Chip,
  DIM,
  Eye,
  FONT,
  FOLLOWER,
  Follower,
  GOOD,
  Glow,
  INK,
  Label,
  Tag,
  Tile,
  TWEET_HI,
  TweetCard,
  clamp,
  fmt,
  lerp,
  span,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'social-feed-1';

// ── the opening: the card in the middle, followers on a ring around it, every read a glance at the card ──
const A = { x: 640, y: 270, k: 1 };
const B = { x: 250, y: 180, k: 0.64 };
const N_F = 24;
const rand = mulberry32(7);
const followers = Array.from({ length: N_F }, (_, i) => {
  const a = -Math.PI / 2 + (i / N_F) * Math.PI * 2 + (rand() - 0.5) * 0.14;
  const rr = 1 + (rand() - 0.5) * 0.12;
  return { x: A.x + Math.cos(a) * 330 * rr, y: A.y + Math.sin(a) * 208 * rr };
});
/** where a glance from follower i meets the card's edge */
const edgeOf = (fx: number, fy: number) => {
  const dx = fx - A.x;
  const dy = fy - A.y;
  const t = Math.min(230 / Math.abs(dx || 1e-6), 110 / Math.abs(dy || 1e-6));
  return [A.x + dx * t, A.y + dy * t];
};
const shuffled = (n: number) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const order = shuffled(N_F);
const events: { i: number; t: number }[] = [];
events.push({ i: order[0], t: voice.on(1, 'read') });
{
  const t0 = voice.on(1, 'Every');
  const t1 = voice.after(1, 'reads it') - 0.1;
  for (let k = 1; k < N_F; k++) events.push({ i: order[k], t: lerp(t0, t1, (k - 1) / (N_F - 2)) });
  for (const w of [voice.on(1, 'today'), voice.on(1, 'tomorrow'), voice.on(1, 'every refresh')]) {
    const p = shuffled(N_F);
    p.forEach((i, j) => events.push({ i, t: w + 0.45 * (j / (N_F - 1)) }));
  }
  const c0 = voice.on(1, 'every refresh') + 0.6;
  for (let m = 0; m < 60; m++) events.push({ i: Math.floor(rand() * N_F), t: c0 + m / 26 });
}
events.sort((a, b) => a.t - b.t);
const firstSeen = Array.from({ length: N_F }, (_, i) => events.find((e) => e.i === i)?.t ?? 99);
const byDot = Array.from({ length: N_F }, (_, i) => events.filter((e) => e.i === i).map((e) => e.t));
const readsAt = (t: number) => {
  let n = 0;
  while (n < events.length && events[n].t <= t) n++;
  return n;
};
const lastRead = (i: number, t: number) => {
  let last = -99;
  for (const e of byDot[i]) if (e <= t) last = e;
  return last;
};

// ── the bars and tiles: one zero baseline at y = 518 ──
const BASE = 500;
const COL_W = 120;
const PIVOT: [number, number] = [640, 504];
const TALL = 370; // the reads bar: 100,000 a second
const GAP = 4;
const TH = (TALL - 16 * GAP) / 17;
const WRITES = 6000;
const READS = 100000;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, T, { at: 0, dur: T, ease: ease.linear });

  // opening
  const cardIn = tl.channel('cardIn', 0);
  tl.tween(cardIn, 1, { at: 0.05, dur: 0.7, ease: ease.enter });
  const typed = tl.channel('typed', 0);
  tl.tween(typed, 1, { at: voice.on(0, 'hello') - 0.1, dur: 0.6, ease: ease.linear });
  const wrote = tl.channel('wrote', 0);
  tl.tween(wrote, 1, { at: voice.on(0, 'written') - 0.05, dur: 0.55, ease: ease.pop });
  const readsIn = tl.channel('readsIn', 0);
  tl.tween(readsIn, 1, { at: voice.on(1, 'read') - 0.05, dur: 0.5, ease: ease.enter });
  const openOut = tl.channel('openOut', 0);
  tl.tween(openOut, 1, { at: voice.at(2) + 0.1, dur: 1.0, ease: ease.move });
  const shift = tl.channel('shift', 0);
  tl.tween(shift, 1, { at: voice.at(2) + 0.1, dur: 1.3, ease: ease.move });

  // the numbers
  const m500 = tl.channel('m500', 0);
  tl.tween(m500, 1, { at: voice.on(2, 'five') - 0.05, dur: 0.5, ease: ease.enter });
  const y2013 = tl.channel('y2013', 0);
  tl.tween(y2013, 1, { at: voice.on(2, '2013') - 0.05, dur: 0.5, ease: ease.enter });
  const wGrow = tl.channel('wGrow', 0);
  tl.tween(wGrow, 1, { at: voice.on(2, 'six') - 0.05, dur: 1.0, ease: ease.move });
  const rVal = tl.channel('rVal', 0);
  tl.tween(rVal, 1, { at: voice.on(3, 'Reads') - 0.05, dur: 1.8, ease: ease.move });
  const rName = tl.channel('rName', 0);
  tl.tween(rName, 1, { at: voice.on(3, 'Reads') - 0.05, dur: 0.5, ease: ease.enter });
  const b250 = tl.channel('b250', 0);
  tl.tween(b250, 1, { at: voice.on(3, 'two hundred') - 0.05, dur: 0.5, ease: ease.enter });
  const k100 = tl.channel('k100', 0);
  tl.tween(k100, 1, { at: voice.on(3, 'hundred thousand') - 0.05, dur: 0.5, ease: ease.enter });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 1, { at: voice.on(3, 'Reads'), dur: 0.8, ease: ease.enter });
  tl.tween(stream, 0, { at: voice.at(4) - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stream, 1, { at: voice.at(6) + 1.2, dur: 0.8, ease: ease.enter });
  const deck = tl.channel('deck', 0);
  tl.tween(deck, 1, { at: voice.on(2, 'five') - 0.05, dur: voice.after(2, 'day') - voice.on(2, 'five'), ease: ease.linear });

  // tiles
  const tiles = tl.channel('tiles', 0);
  tl.tween(tiles, 1, { at: voice.at(4) - 0.05, dur: 1.0, ease: ease.move });
  const cardOut = tl.channel('cardOut', 0);
  tl.tween(cardOut, 1, { at: voice.at(4) - 0.05, dur: 0.9, ease: ease.move });
  const oneWrite = tl.channel('oneWrite', 0);
  tl.tween(oneWrite, 1, { at: voice.at(4) + 0.4, dur: 0.6, ease: ease.enter });
  const count = tl.channel('count', 0);
  tl.tween(count, 17, { at: voice.on(4, 'seventeen') - 0.05, dur: 1.5, ease: ease.linear });
  const rightOut = tl.channel('rightOut', 0);
  // the per-second figures leave as the per-write count begins, so one stage never mixes the two rates
  tl.tween(rightOut, 1, { at: voice.on(4, 'seventeen') - 0.1, dur: 0.5, ease: ease.enter });

  // the big account
  const cols = tl.channel('cols', { w: 580, r: 780 });
  tl.tween(cols, { w: 200, r: 360 }, { at: voice.at(5), dur: 1.3, ease: ease.move });
  tl.tween(cols, { w: 470, r: 810 }, { at: voice.at(6) + 0.05, dur: 1.2, ease: ease.move });
  const celeb = tl.channel('celeb', 0);
  tl.tween(celeb, 1, { at: voice.on(5, 'One') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(celeb, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(5, 'big') - 0.05, dur: 0.5, ease: ease.pop });
  const swarm = tl.channel('swarm', 0);
  tl.tween(swarm, 1, { at: voice.on(5, 'read') - 0.05, dur: voice.after(5, 'times') - voice.on(5, 'read') + 0.4, ease: ease.linear });
  const celebReads = tl.channel('celebReads', 0);
  const thousands = voice.on(5, 'thousands');
  tl.tween(celebReads, 4200, { at: voice.on(5, 'read') - 0.05, dur: thousands + 0.5 - voice.on(5, 'read'), ease: ease.enter });
  tl.tween(celebReads, 1200000, { at: voice.on(5, 'millions') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(celebReads, 2600000, { at: voice.on(5, 'millions') + 0.5, dur: 2.2, ease: ease.enter });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(5, 'still') - 0.05, dur: 0.5, ease: ease.pop });

  // the scale
  const beam = tl.channel('beam', 0);
  tl.tween(beam, 1, { at: voice.at(6) + 0.1, dur: 0.7, ease: ease.enter });
  const tilt = tl.channel('tilt', 0);
  tl.tween(tilt, 1, { at: voice.on(6, 'read') - 0.05, dur: 1.3, ease: ease.pop });
  // the trade closed: the fat write and the thin reads balance, and the beam comes level
  tl.tween(tilt, 0, { at: voice.on(7, 'cheap') - 0.05, dur: 1.3, ease: ease.move });
  const heavy = tl.channel('heavy', 0);
  tl.tween(heavy, 1, { at: voice.on(6, 'read') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(heavy, 0, { at: voice.end(6) + 0.2, dur: 0.5, ease: ease.enter });
  const fast = tl.channel('fast', 0);
  tl.tween(fast, 1, { at: voice.on(6, 'fast') - 0.05, dur: 0.5, ease: ease.pop });
  const extra = tl.channel('extra', 0);
  tl.tween(extra, 1, { at: voice.on(6, 'extra') - 0.05, dur: 0.5, ease: ease.pop });

  // the trade
  const fat = tl.channel('fat', 0);
  tl.tween(fat, 1, { at: voice.on(7, 'expensive') - 0.05, dur: 1.1, ease: ease.move });
  const once = tl.channel('once', 0);
  tl.tween(once, 1, { at: voice.on(7, 'once') - 0.05, dur: 0.6, ease: ease.move });
  const thin = tl.channel('thin', 0);
  tl.tween(thin, 1, { at: voice.on(7, 'every') - 0.05, dur: 1.0, ease: ease.move });
  const fanout = tl.channel('fanout', 0);
  tl.tween(fanout, 1, { at: voice.on(7, 'fan-out') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, clock, y2013, cardIn, typed, wrote, readsIn, openOut, shift, m500, wGrow, rVal, rName, b250, k100, stream, tiles,
    cardOut, deck, oneWrite, count, rightOut, cols, celeb, ring, swarm, celebReads, stamp, beam, tilt, heavy, fast, extra,
    fat, once, thin, fanout,
  };
}
const scene = buildScene();

// the big account's crowd: dots in the room around its card, nearest first
const CC = { x: 860, y: 250, k: 0.85 };
const crowd = (() => {
  const r = mulberry32(21);
  const pts: { x: number; y: number; d: number; ph: number; r: number }[] = [];
  const rx = 230 * CC.k + 26;
  const ry = 110 * CC.k + 26;
  // rings of followers around the card, like a stadium filling from the front
  for (let m = 0; m < 26; m++) {
    const f = 1 + m * 0.085;
    const perim = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))) * f;
    const n = Math.floor(perim / 12.5);
    const off = r() * 6.28;
    for (let j = 0; j < n; j++) {
      const a = off + (j / n) * Math.PI * 2;
      const x = CC.x + Math.cos(a) * rx * f;
      const y = CC.y + Math.sin(a) * (ry + 12 * m) * 1.0;
      if (x < 548 || x > 1236 || y < 46 || y > 368) continue;
      pts.push({ x, y, d: m + r() * 0.9, ph: r() * 6.28, r: 3.4 - m * 0.06 });
    }
  }
  return pts.sort((p, q) => p.d - q.d);
})();

const deg = (a: number) => (a * Math.PI) / 180;
/** a point on the scale, turned with the beam */
const turn = (x: number, y: number, a: number): [number, number] => {
  const c = Math.cos(deg(a));
  const s = Math.sin(deg(a));
  const dx = x - PIVOT[0];
  const dy = y - PIVOT[1];
  return [PIVOT[0] + dx * c - dy * s, PIVOT[1] + dx * s + dy * c];
};

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cardIn = s.get(scene.cardIn);
  const openOut = s.get(scene.openOut);
  const shift = s.get(scene.shift);
  const cardOut = s.get(scene.cardOut);
  const reads = readsAt(t);

  // the card
  const recent = events.filter((e) => e.t <= t && t - e.t < 0.35).length;
  const writePulse = t > voice.on(0, 'written') ? Math.exp(-(t - voice.on(0, 'written')) / 0.5) : 0;
  const bob = 4 * Math.sin(t * 0.9) * (1 - shift);
  const tilt = 7 * s.get(scene.tilt);
  const cols = s.get(scene.cols);
  const tiles = s.get(scene.tiles);
  const fat = s.get(scene.fat);
  const thin = s.get(scene.thin);

  // the bars, on one scale that shrinks to fit the reads
  const wGrow = s.get(scene.wGrow);
  const rVal = s.get(scene.rVal) * READS;
  const H = 300 + (TALL - 300) * clamp(rVal / READS);
  const k = H / Math.max(WRITES, rVal);
  const barW = WRITES * k * wGrow;
  const barR = rVal * k;
  const wh = lerp(lerp(barW, TH, tiles), 150, fat);
  const ww = lerp(COL_W, 210, fat);
  const th = lerp(TH, 5, thin);
  const gap = GAP * tiles;
  const count = s.get(scene.count);

  const cardX = lerp(lerp(A.x, B.x, shift), cols.w, cardOut);
  const cardY = lerp(lerp(A.y, B.y, shift), BASE - TH / 2, cardOut) + bob;
  const cardK = lerp(lerp(A.k, B.k, shift), 0.15, cardOut) * lerp(0.85, 1, cardIn);
  const cardOp = cardIn * (1 - cardOut);

  // positions on the scale
  const wTop = turn(cols.w, BASE - wh, tilt);
  const wMid = turn(cols.w, BASE - wh / 2, tilt);
  const towerH = tiles > 0 ? 17 * th + 16 * gap : barR;
  const rTop = turn(cols.r, BASE - towerH, tilt);
  const rMid = turn(cols.r, BASE - towerH / 2, tilt);
  const side = s.get(scene.beam);
  const oneWrite = s.get(scene.oneWrite);
  const stream = s.get(scene.stream);

  // labels beside the columns: above them first, beside them once the beam is up
  const beamY = (x: number) => PIVOT[1] + (x - PIVOT[0]) * Math.tan(deg(tilt)) - 4;
  const leftEdge = cols.w - 120;
  const oneAt: [number, number] = [lerp(cols.w, leftEdge - 70, side), lerp(BASE - wh - 26, Math.min(wMid[1] + 24, beamY(leftEdge) - 34), side)];
  const rightEdge = cols.r + COL_W / 2 + 26;
  const sevenY = Math.min(rMid[1] + 24, 430);
  const seventeenAt: [number, number] = [lerp(cols.r, rightEdge + 92, side), lerp(108, sevenY, side)];

  const celeb = s.get(scene.celeb);
  const swarm = s.get(scene.swarm);
  const nCrowd = Math.floor(swarm * crowd.length);
  const rightOut = 1 - s.get(scene.rightOut);
  const fanout = s.get(scene.fanout);
  const once = s.get(scene.once);

  return (
    <g>
      <CastDefs id={ID} />

      {/* ── the opening: followers on a ring, glances landing on the card ── */}
      {openOut < 1 &&
        followers.map((f, i) => {
          if (t < firstSeen[i]) return null;
          const seen = clamp((t - firstSeen[i]) / 0.3);
          const last = lastRead(i, t);
          const flash = last > 0 ? Math.exp(-(t - last) / 0.28) : 0;
          const [ex, ey] = edgeOf(f.x, f.y);
          const fx = lerp(f.x, B.x, openOut);
          const fy = lerp(f.y, B.y, openOut);
          const op = seen * (1 - openOut);
          return (
            <g key={i}>
              {flash > 0.05 && op > 0.5 && (
                <line x1={f.x} y1={f.y} x2={ex} y2={ey} stroke={FOLLOWER} strokeWidth={2.5} strokeOpacity={0.75 * flash} strokeDasharray="2 7" strokeLinecap="round" />
              )}
              <Follower x={fx} y={fy} r={lerp(7, 11, seen) + 3 * flash} lit={0.45 + 0.55 * flash} opacity={op} />
            </g>
          );
        })}

      {/* five hundred million more: a deck of other tweets fanning out behind this one */}
      {[4, 3, 2, 1, 0].map((j) => {
        const u = clamp(s.get(scene.deck) * 5.5 - j);
        if (u <= 0) return null;
        const drift = 3 * Math.sin(t * 0.8 + j);
        return (
          <TweetCard
            key={j}
            id={ID}
            x={cardX + (j + 1) * 9 * u}
            y={cardY - (j + 1) * 14 * u + drift}
            k={cardK * (1 - 0.03 * (j + 1))}
            lines
            tag=""
            handle=""
            opacity={(0.55 - j * 0.08) * u * (1 - cardOut)}
          />
        );
      })}
      <TweetCard
        id={ID}
        x={cardX}
        y={cardY}
        k={cardK}
        typed={s.get(scene.typed)}
        glow={(0.5 + 0.9 * writePulse + 0.12 * Math.min(recent, 5)) * (1 - shift * 0.5)}
        opacity={cardOp}
      />

      {/* counters */}
      {(() => {
        const wrote = s.get(scene.wrote);
        const rIn = s.get(scene.readsIn);
        const op = 1 - openOut;
        return (
          <g>
            <g opacity={op}>
              <Label x={190} y={205} text="written" size={32} color={TWEET_HI} opacity={clamp(wrote)} />
              <g transform={`translate(190,330) scale(${0.6 + 0.4 * wrote})`}>
                <Label x={0} y={0} text="1" size={120} weight={800} color={INK} opacity={clamp(wrote)} />
              </g>
              <Eye x={1090} y={150} s={1.4} open={1} color={FOLLOWER} opacity={rIn} />
              <Label x={1090} y={205} text="read" size={32} color={FOLLOWER} opacity={rIn} />
              <Label x={1090} y={330} text={fmt(reads)} size={120} weight={800} color={INK} opacity={rIn} />
            </g>
          </g>
        );
      })()}

      {/* 500 million a day, under the card */}
      <Label x={B.x} y={308} text="500 million" size={54} weight={800} opacity={s.get(scene.m500) * (1 - cardOut)} />
      <Label x={B.x} y={346} text="tweets a day" size={28} color={DIM} opacity={s.get(scene.m500) * (1 - cardOut)} />
      <Tag x={B.x} y={392} text="Twitter, 2013" opacity={s.get(scene.y2013) * (1 - cardOut)} />

      {/* ── the scale: baseline or beam, then the columns turned with it ── */}
      {wGrow > 0.001 && (
        <g transform={`rotate(${tilt},${PIVOT[0]},${PIVOT[1]})`}>
          {side > 0.01 && (
            <g opacity={side}>
              <path d={`M${PIVOT[0]},${PIVOT[1] + 2} l-26,46 h52 Z`} fill="#3a3f52" stroke="#8b93a8" strokeWidth={2} transform={`rotate(${-tilt},${PIVOT[0]},${PIVOT[1]})`} />
              <rect x={cols.w - 110} y={BASE + 1} width={cols.r - cols.w + 220} height={9} rx={4.5} fill="#5a6178" stroke="#a3abc0" strokeWidth={1.5} />
            </g>
          )}
          <line
            x1={cols.w - 100}
            x2={rVal > 0 ? lerp(cols.w + 100, cols.r + 100, clamp(rVal / 6000)) : cols.w + 100}
            y1={BASE + 2}
            y2={BASE + 2}
            stroke="#8b93a8"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={(1 - side) * clamp(wGrow * 3)}
          />
          {/* the write */}
          <Glow x={cols.w} y={BASE - wh / 2} r={lerp(90, 230, fat)} id={ID} kind="P" opacity={0.35 + 0.65 * fat} />
          <Tile id={ID} x={cols.w} y={BASE - wh / 2} w={ww} h={wh} kind="write" />
          {/* the reads */}
          {tiles <= 0.001 ? (
            <Tile id={ID} x={cols.r} y={BASE - barR / 2} w={COL_W} h={barR} kind="read" />
          ) : (
            Array.from({ length: 17 }, (_, i) => {
              const y = BASE - i * (th + gap) - th / 2;
              const counted = clamp(count - i);
              const fresh = count > i && count < i + 1.6 ? 1 - (count - i) / 1.6 : 0;
              return (
                <g key={i}>
                  {fresh > 0.02 && <rect x={cols.r - COL_W / 2 - 5} y={y - th / 2 - 4} width={COL_W + 10} height={th + 8} rx={7} fill="#fff" opacity={0.35 * fresh} />}
                  <Tile id={ID} x={cols.r} y={y} w={COL_W} h={th} kind="read" lit={lerp(1, lerp(0.45, 1, counted), tiles)} />
                </g>
              );
            })
          )}
        </g>
      )}

      {/* traffic: seventeen reads fall in for every write */}
      {stream > 0.01 &&
        (() => {
          const marks = [];
          const fall = 0.7;
          const t0 = voice.on(3, 'Reads');
          for (let m = Math.max(0, Math.floor((t - t0 - fall) / 0.1)); t0 + m * 0.1 <= t; m++) {
            const u = (t - (t0 + m * 0.1)) / fall;
            if (u < 0 || u > 1) continue;
            const jx = ((m * 37) % 11) * 8 - 40;
            marks.push(<circle key={`r${m}`} cx={rTop[0] + jx} cy={rTop[1] - 90 * (1 - u) - 6} r={4} fill={FOLLOWER} opacity={stream * Math.sin(Math.PI * u) * 0.9} />);
          }
          for (let m = Math.max(0, Math.floor((t - t0 - fall) / 1.7)); t0 + 0.3 + m * 1.7 <= t; m++) {
            const u = (t - (t0 + 0.3 + m * 1.7)) / fall;
            if (u < 0 || u > 1) continue;
            marks.push(<circle key={`w${m}`} cx={wTop[0]} cy={wTop[1] - 90 * (1 - u) - 7} r={6} fill={TWEET_HI} opacity={stream * (1 - fat) * Math.sin(Math.PI * u)} />);
          }
          return <g>{marks}</g>;
        })()}

      {/* writes: 6,000 a second, riding on the bar's top */}
      {(() => {
        const op = clamp(wGrow * 2) * (1 - tiles);
        const top = BASE - barW;
        return (
          <g opacity={op}>
            <Label x={cols.w} y={top - 52} text="6,000" size={72} weight={800} color={INK} />
            <Label x={cols.w} y={top - 16} text="writes a second" size={26} color={TWEET_HI} />
          </g>
        );
      })()}

      {/* reads: the right-hand column of words */}
      <g opacity={rightOut}>
        <Label x={862} y={246} text="100,000" size={84} weight={800} anchor="start" opacity={s.get(scene.k100)} />
        <Label x={882} y={294} text="reads" size={32} color={FOLLOWER} anchor="start" opacity={s.get(scene.rName) * (1 - s.get(scene.k100))} />
        <Label x={882} y={294} text="reads every second" size={32} color={FOLLOWER} anchor="start" opacity={s.get(scene.k100)} />
        <Label x={882} y={352} text="250 billion a month" size={32} anchor="start" opacity={s.get(scene.b250)} />
        <Tag x={882} y={400} text="the design's assumption" anchor="start" opacity={s.get(scene.b250)} />
      </g>

      {/* 1 write and 17 reads */}
      <Label x={oneAt[0]} y={oneAt[1]} opacity={oneWrite} weight={800} color={INK}>
        <tspan fontSize={72}>1</tspan>
        <tspan fontSize={32} dx={10} fill={TWEET_HI}>
          write
        </tspan>
      </Label>
      <Label x={seventeenAt[0]} y={seventeenAt[1]} opacity={clamp(count * 3)} weight={800} color={INK}>
        <tspan fontSize={72}>{Math.min(17, Math.floor(count + 0.001))}</tspan>
        <tspan fontSize={32} dx={10} fill={FOLLOWER}>
          reads
        </tspan>
      </Label>

      {/* the big account */}
      {celeb > 0.01 && (
        <g>
          <CanvasLayer
            state={s}
            draw={(ctx) => {
              ctx.fillStyle = FOLLOWER;
              for (let i = 0; i < nCrowd; i++) {
                const p = crowd[i];
                const fresh = clamp((nCrowd - i) / 90);
                ctx.globalAlpha = celeb * (0.4 + 0.5 * fresh);
                ctx.beginPath();
                ctx.arc(p.x + 2.5 * Math.sin(t * 1.3 + p.ph), p.y + 2.5 * Math.cos(t * 1.1 + p.ph), p.r + 1.4 * fresh, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.globalAlpha = 1;
            }}
          />
          <g opacity={celeb}>
          <TweetCard id={ID} x={CC.x} y={CC.y} k={CC.k * lerp(0.8, 1, celeb)} lines tag="" handle="" ring={s.get(scene.ring)} glow={0.6} />
          <Label x={CC.x} y={398} text="reads" size={32} color={FOLLOWER} opacity={clamp(swarm * 4)} />
          <Label x={CC.x} y={474} text={fmt(s.get(scene.celebReads))} size={84} weight={800} opacity={clamp(swarm * 4)} />
          <Tag x={1236} y={470} text="an example" anchor="end" opacity={clamp(swarm * 4)} />
          {(() => {
            const st = s.get(scene.stamp);
            if (st < 0.01) return null;
            return (
              <g transform={`translate(${CC.x + 130},${CC.y - 96}) rotate(-8) scale(${lerp(1.6, 1, clamp(st))})`} opacity={clamp(st)}>
                <rect x={-96} y={-28} width={192} height={52} rx={10} fill="#1a1029" stroke={TWEET_HI} strokeWidth={3} />
                <text x={0} y={10} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={800} fill={TWEET_HI}>
                  1 write
                </text>
              </g>
            );
          })()}
          </g>
        </g>
      )}

      {/* read heavy, and what each side is allowed */}
      <Label x={640} y={112} text="read heavy" size={48} weight={800} color={FOLLOWER} opacity={s.get(scene.heavy)} />
      <Chip x={rightEdge} y={sevenY + 52} text="fast" size={24} anchor="start" color={GOOD} opacity={s.get(scene.fast) * clamp(1 - thin * 3)} />
      <Chip x={rightEdge} y={sevenY + 52} text="every read: cheap" size={24} anchor="start" color={GOOD} opacity={clamp(thin * 3 - 1.5)} />
      <Chip x={leftEdge} y={oneAt[1] + 44} text="may do extra work" size={24} anchor="end" color={TWEET_HI} opacity={s.get(scene.extra) * clamp(1 - once * 3)} />
      <Chip x={leftEdge} y={oneAt[1] + 44} text="once, at write time" size={24} anchor="end" color={TWEET_HI} opacity={clamp(once * 3 - 1.5)} />

      {/* fan-out, over the fat tile */}
      <Label x={wTop[0]} y={wTop[1] - 68} text="fan-out" size={64} weight={800} color={TWEET_HI} opacity={fanout} />
      <Label x={wTop[0]} y={wTop[1] - 26} text="copy to every follower's feed" size={26} color={INK} opacity={fanout} />
    </g>
  );
}
export const vizScene = () => scene;
