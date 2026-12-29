// The Query Cache, chapter 2: the LRU machine. A hash table of buckets on the left points straight into a doubly
// linked list of four entry cards; hits hop to the head, a miss is computed and stored, and the tail is evicted.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CastDefs,
  EntryCard,
  GREEN,
  GREEN_LIT,
  Glow,
  HEAT,
  Label,
  Machinery,
  MUTED,
  QueryCard,
  RED,
  RED_LIT,
  SLATE_LIT,
  STEEL_RIM,
  Stamp,
  TEXT,
  bump,
  clamp01,
  lerp,
  smooth,
  stag,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'sds-query-cache-2';

// ── the list ──
const CARD_W = 170;
const CARD_H = 150;
const SLOT_X0 = 505;
const SLOT_PITCH = 210;
const LIST_Y = 325;
const slotX = (slot: number) => SLOT_X0 + slot * SLOT_PITCH;
const HEATS = [1, 0.6, 0.32, 0.1];
const heatAt = (slot: number) => {
  const i = Math.max(0, Math.min(3, slot));
  const a = Math.floor(i);
  const b = Math.min(3, a + 1);
  return lerp(HEATS[a], HEATS[b], i - a);
};

// ── the hash table: five buckets ──
const TABLE_X = 50;
const TABLE_W = 300;
const ROW_H = 52;
const ROW_Y0 = 226;
const ROW_PITCH = 60;
const rowY = (b: number) => ROW_Y0 + b * ROW_PITCH;

// ── the entries (made-up queries) ──
const Q = {
  weather: 'weather in new york',
  cup: 'world cup final',
  js: 'javascript closures',
  flights: 'flights sfo jfk',
  coffee: 'best coffee in San Francisco',
};
type Key = keyof typeof Q;
/** what the hash table holds for each: the key, short */
const SHORT: Record<keyof typeof Q, string> = { weather: 'weather…', cup: 'world cup…', js: 'javascript…', flights: 'flights…', coffee: 'best coffee…' };
const KEYS: Key[] = ['weather', 'cup', 'js', 'flights', 'coffee'];
const BUCKET: Record<Key, number> = { js: 0, weather: 1, coffee: 2, flights: 3, cup: 4 };
const START_SLOT: Record<Key, number> = { weather: 0, cup: 1, js: 2, flights: 3, coffee: 0 };

// ── the incoming query, in the band at the top ──
const ASK = { x: 700, y: 96 };
const MACH = { x: 1050, y: 40, w: 180, h: 130 };
const HOVER = { x: 830, y: 118 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // per-card state
  const slot = {} as Record<Key, ReturnType<typeof ch>>;
  const hop = {} as Record<Key, ReturnType<typeof ch>>;
  const vis = {} as Record<Key, ReturnType<typeof ch>>;
  const row = {} as Record<Key, ReturnType<typeof ch>>;
  for (const k of KEYS) {
    slot[k] = ch(`slot-${k}`, START_SLOT[k]);
    hop[k] = ch(`hop-${k}`);
    vis[k] = ch(`vis-${k}`);
    row[k] = ch(`row-${k}`);
  }
  const fall = ch('fall'); // the flights card falling off the tail
  const enterE = ch('enterE'); // best coffee from the hover spot into the head
  const forget = ch('forget'); // javascript sliding off the end, last line

  // line 0: the machine builds itself
  const build = ch('build');
  const tableLbl = ch('tableLbl');
  const listLbl = ch('listLbl');
  const arrows = ch('arrows');
  const point0 = ch('point0');
  tl.tween(build, 1, { at: 0, dur: 2.6, ease: ease.linear });
  for (const k of ['weather', 'cup', 'js', 'flights'] as Key[]) {
    tl.tween(vis[k], 1, { at: 0.05 + START_SLOT[k] * 0.25, dur: 0.6, ease: ease.enter });
    tl.tween(row[k], 1, { at: 0.3 + BUCKET[k] * 0.15, dur: 0.5, ease: ease.enter });
  }
  tl.tween(tableLbl, 1, { at: voice.on(0, 'hash table') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tableLbl, 0, { at: voice.on(9, 'hash table makes'), dur: 0.5, ease: ease.move });
  tl.tween(point0, 1, { at: voice.on(0, 'finding any entry'), dur: 0.8, ease: ease.draw });
  tl.tween(point0, 2, { at: voice.end(0) - 0.5, dur: 0.6, ease: ease.move });
  tl.tween(listLbl, 1, { at: voice.on(0, 'doubly linked list') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(arrows, 1, { at: voice.on(0, 'doubly linked list'), dur: 1.0, ease: ease.draw });

  // line 1: geography
  const heatOn = ch('heatOn');
  const headLbl = ch('headLbl');
  const drift = ch('drift');
  const tailLbl = ch('tailLbl');
  tl.tween(heatOn, 1, { at: voice.on(0, 'remembering'), dur: 1.4, ease: ease.linear });
  tl.tween(headLbl, 1, { at: voice.on(1, 'head, on the left') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(drift, 1, { at: voice.on(1, 'The longer'), dur: 3.6, ease: ease.draw });
  tl.tween(tailLbl, 1, { at: voice.on(1, 'tail') - 0.15, dur: 0.5, ease: ease.enter });

  // line 2: a hit on world cup
  const ask1 = ch('ask1');
  const look1 = ch('look1');
  const jump1 = ch('jump1');
  const noWalk = ch('noWalk');
  const hit1 = ch('hit1');
  tl.tween(ask1, 1, { at: voice.on(2, 'world cup') - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(look1, 1, { at: voice.on(2, 'hash table jumps'), dur: 0.6, ease: ease.draw });
  tl.tween(jump1, 1, { at: voice.on(2, 'jumps'), dur: 0.9, ease: ease.draw });
  tl.tween(noWalk, 1, { at: voice.on(2, 'no walking'), dur: 0.5, ease: ease.enter });
  tl.tween(hit1, 1, { at: voice.on(2, 'results come back'), dur: 0.6, ease: ease.enter });
  const ask1Out = voice.on(3, 'rides') - 0.2;
  tl.tween(ask1, 2, { at: ask1Out, dur: 0.6, ease: ease.move });
  tl.tween(look1, 2, { at: ask1Out, dur: 0.5, ease: ease.move });
  tl.tween(jump1, 2, { at: ask1Out, dur: 0.5, ease: ease.move });
  tl.tween(noWalk, 0, { at: ask1Out, dur: 0.5, ease: ease.move });
  tl.tween(hit1, 2, { at: ask1Out, dur: 0.5, ease: ease.move });

  // line 3: world cup rides to the front
  const touched = ch('touched');
  const frontLbl = ch('frontLbl');
  const spark = ch('spark');
  tl.tween(touched, 1, { at: voice.on(3, 'get does'), dur: 0.5, ease: ease.enter });
  const ride1 = voice.on(3, 'rides');
  tl.tween(slot.cup, 0, { at: ride1, dur: 1.1, ease: ease.move });
  tl.tween(hop.cup, 1, { at: ride1, dur: 1.1, ease: ease.linear });
  tl.tween(slot.weather, 1, { at: ride1 + 0.15, dur: 0.9, ease: ease.move });
  tl.tween(frontLbl, 1, { at: ride1, dur: 0.5, ease: ease.enter });
  tl.tween(spark, 1, { at: voice.on(3, 'Being used'), dur: 1.4, ease: ease.linear });
  tl.tween(touched, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(frontLbl, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.move });

  // line 4: best coffee misses
  const ask2 = ch('ask2');
  const look2 = ch('look2');
  const noEntry = ch('noEntry');
  const miss = ch('miss');
  tl.tween(ask2, 1, { at: voice.on(4, 'best coffee') - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(look2, 1, { at: voice.on(4, 'hash table'), dur: 1.0, ease: ease.draw });
  tl.tween(noEntry, 1, { at: voice.on(4, 'has no entry'), dur: 0.5, ease: ease.pop });
  tl.tween(miss, 1, { at: voice.on(4, 'returns nothing'), dur: 0.6, ease: ease.enter });

  // line 5: the backend computes it; the cache is full
  const mach = ch('mach');
  const toMach = ch('toMach');
  const born = ch('born');
  const full = ch('full');
  const doomed = ch('doomed');
  tl.tween(mach, 1, { at: voice.at(5) - 0.2, dur: 0.6, ease: ease.pop });
  tl.tween(toMach, 1, { at: voice.on(5, 'backend computes'), dur: 1.0, ease: ease.move });
  tl.tween(look2, 2, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(noEntry, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(miss, 2, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(born, 1, { at: voice.on(5, 'cache stores it') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(vis.coffee, 1, { at: voice.on(5, 'cache stores it') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(full, 1, { at: voice.on(5, 'maximum size'), dur: 0.6, ease: ease.enter });
  tl.tween(doomed, 1, { at: voice.on(5, 'something must go'), dur: 0.5, ease: ease.enter });

  // line 6: the tail is evicted from both structures
  const victim = ch('victim');
  const removed = ch('removed');
  const popped = ch('popped');
  const sync = ch('sync');
  tl.tween(full, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(victim, 1, { at: voice.on(6, 'least recently used') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(removed, 1, { at: voice.on(6, 'removed from the list'), dur: 0.5, ease: ease.enter });
  tl.tween(fall, 1, { at: voice.on(6, 'removed from the list'), dur: 1.3, ease: ease.move });
  tl.tween(popped, 1, { at: voice.on(6, 'popped'), dur: 0.7, ease: ease.move });
  tl.tween(row.flights, 0, { at: voice.on(6, 'popped'), dur: 0.7, ease: ease.move });
  tl.tween(sync, 1, { at: voice.on(6, 'Both structures'), dur: 2.4, ease: ease.linear });
  tl.tween(victim, 0, { at: voice.end(6) + 0.1, dur: 0.5, ease: ease.move });

  // line 7: best coffee is appended at the head, the table learns its key
  const app = voice.on(7, 'appended');
  tl.tween(enterE, 1, { at: app, dur: 1.0, ease: ease.move });
  tl.tween(slot.cup, 1, { at: app, dur: 0.9, ease: ease.move });
  tl.tween(slot.weather, 2, { at: app + 0.05, dur: 0.9, ease: ease.move });
  tl.tween(slot.js, 3, { at: app + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(row.coffee, 1, { at: voice.on(7, 'hash table learns'), dur: 0.6, ease: ease.pop });
  const costTag = ch('costTag');
  tl.tween(costTag, 1, { at: voice.on(7, 'freshest'), dur: 0.6, ease: ease.enter });
  tl.tween(costTag, 0, { at: voice.end(7) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(mach, 0, { at: voice.end(7) + 0.2, dur: 0.6, ease: ease.move });

  // line 8: weather hits and rides to the front; hot and cold
  const ask3 = ch('ask3');
  const look3 = ch('look3');
  const hit3 = ch('hit3');
  const hotLbl = ch('hotLbl');
  const coldLbl = ch('coldLbl');
  tl.tween(ask3, 1, { at: voice.on(8, 'Weather in New York') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(look3, 1, { at: voice.on(8, 'Weather in New York') + 0.4, dur: 0.8, ease: ease.draw });
  tl.tween(hit3, 1, { at: voice.on(8, 'asked again'), dur: 0.6, ease: ease.enter });
  const ride2 = voice.on(8, 'rides');
  tl.set(hop.weather, 0, ride2 - 0.01);
  tl.tween(slot.weather, 0, { at: ride2, dur: 1.1, ease: ease.move });
  tl.tween(hop.weather, 1, { at: ride2, dur: 1.1, ease: ease.linear });
  tl.tween(slot.coffee, 1, { at: ride2 + 0.15, dur: 0.9, ease: ease.move });
  tl.tween(slot.cup, 2, { at: ride2 + 0.15, dur: 0.9, ease: ease.move });
  tl.tween(look3, 2, { at: ride2, dur: 0.5, ease: ease.move });
  tl.tween(ask3, 2, { at: voice.on(8, 'Hot queries'), dur: 0.6, ease: ease.move });
  tl.tween(hit3, 2, { at: voice.on(8, 'Hot queries'), dur: 0.6, ease: ease.move });
  tl.tween(hotLbl, 1, { at: voice.on(8, 'Hot queries'), dur: 0.6, ease: ease.enter });
  tl.tween(coldLbl, 1, { at: voice.on(8, 'Cold ones'), dur: 0.6, ease: ease.enter });
  tl.tween(hotLbl, 0, { at: voice.end(8) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(coldLbl, 0, { at: voice.end(8) + 0.2, dur: 0.5, ease: ease.move });

  // line 9: why it takes both
  const spotT = ch('spotT');
  const spotLbl = ch('spotLbl');
  tl.tween(spotLbl, 1, { at: voice.on(9, 'hash table makes'), dur: 0.7, ease: ease.enter });
  tl.tween(spotLbl, 0, { at: voice.at(10) - 0.3, dur: 0.6, ease: ease.move });
  const spotL = ch('spotL');
  const apart = ch('apart'); // both structures light together: neither alone
  tl.tween(spotT, 1, { at: voice.on(9, 'hash table makes'), dur: 0.7, ease: ease.enter });
  tl.tween(spotL, 1, { at: voice.on(9, 'linked list makes'), dur: 0.7, ease: ease.enter });
  tl.tween(apart, 1, { at: voice.on(9, 'Neither'), dur: 0.7, ease: ease.move });
  tl.tween(apart, 0, { at: voice.end(9) + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(spotT, 0, { at: voice.end(9) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(spotL, 0, { at: voice.end(9) + 0.3, dur: 0.6, ease: ease.move });
  const promo = ch('promo');
  tl.tween(promo, 1, { at: voice.on(9, 'promotion'), dur: 2.0, ease: ease.linear });

  // line 10: LRU
  const lru = ch('lru');
  const touchRun = ch('touchRun');
  const notPop = ch('notPop');
  const forgetLbl = ch('forgetLbl');
  tl.tween(lru, 1, { at: voice.on(10, 'least recently used') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(touchRun, 1, { at: voice.on(10, 'keeps whatever'), dur: 1.2, ease: ease.move });
  tl.tween(notPop, 1, { at: voice.on(10, 'not whatever'), dur: 0.5, ease: ease.enter });
  tl.tween(notPop, 2, { at: voice.on(10, 'quietly') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(forget, 1, { at: voice.on(10, 'quietly forgets'), dur: 1.4, ease: ease.move });
  tl.tween(forgetLbl, 1, { at: voice.on(10, 'quietly forgets'), dur: 0.6, ease: ease.enter });

  return {
    tl,
    slot, hop, vis, row, fall, enterE, forget, life,
    build, tableLbl, listLbl, arrows, point0,
    heatOn, headLbl, drift, tailLbl,
    ask1, look1, jump1, noWalk, hit1, touched, frontLbl, spark,
    ask2, look2, noEntry, miss, mach, toMach, born, full, doomed,
    victim, removed, popped, sync, costTag,
    ask3, look3, hit3, hotLbl, coldLbl, spotT, spotLbl, spotL, apart, promo,
    lru, touchRun, notPop, forgetLbl,
  };
}
const scene = buildScene();

// ── pieces ──

/** A pointer drawn from a bucket to a card's top, over the cards in between. `p` 0..1 draws it, 1..2 fades it. */
function Pointer({ bucket, toX, p, color = SLATE_LIT, dx = 0 }: { bucket: number; toX: number; p: number; color?: string; dx?: number }) {
  if (p <= 0.003 || p >= 1.997) return null;
  const draw = clamp01(p);
  const o = p > 1 ? 1 - (p - 1) : 1;
  const y0 = rowY(bucket);
  const x0 = TABLE_X + TABLE_W + dx;
  const top = LIST_Y - CARD_H / 2;
  const lane = 196;
  const d = `M${x0},${y0} C${x0 + 36},${y0} ${x0 + 36},${lane} ${x0 + 70},${lane} L${toX - 40},${lane} Q${toX},${lane} ${toX},${top - 4}`;
  return (
    <g opacity={o}>
      <path d={d} fill="none" stroke={color} strokeWidth={10} strokeOpacity={0.18} strokeLinecap="round" pathLength={1} strokeDasharray={`${draw} 1`} />
      <path d={d} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${draw} 1`} />
      {draw > 0.97 && <path d={`M${toX - 9},${top - 18} L${toX},${top - 2} L${toX + 9},${top - 18} Z`} fill={color} />}
      <circle cx={x0} cy={y0} r={6} fill={color} />
    </g>
  );
}

function Table({ s }: { s: SceneState }) {
  const sc = scene;
  const spot = s.get(sc.spotT);
  const ap = 0;
  const dx = 0;
  const both = smooth(s.get(sc.apart));
  const popped = s.get(sc.popped);
  const sync = s.get(sc.sync);
  const flash = bump(sync);
  const t = s.get(sc.life);
  const look2 = s.get(sc.look2);
  const noEntry = s.get(sc.noEntry);
  return (
    <g transform={`translate(${dx},0)`}>
      {Math.max(spot, both) > 0 && <Glow x={TABLE_X + TABLE_W / 2} y={rowY(2)} r={260} color={SLATE_LIT} opacity={Math.max(spot, both) * 0.8} />}
      <Label x={TABLE_X} y={166} size={32} anchor="start" opacity={s.get(sc.tableLbl) * (1 - s.get(sc.spotLbl))}>
        hash table
      </Label>
      {[0, 1, 2, 3, 4].map((b) => {
        const shown = clamp01(s.get(sc.build) * 5 - b * 0.6);
        if (shown <= 0) return null;
        const y = rowY(b);
        return (
          <g key={b} opacity={shown}>
            <rect x={TABLE_X} y={y - ROW_H / 2} width={TABLE_W} height={ROW_H} rx={12} fill="#111b28" stroke={STEEL_RIM} strokeOpacity={0.55} strokeWidth={2} />
          </g>
        );
      })}
      {KEYS.map((k) => {
        const u = s.get(sc.row[k]);
        const b = BUCKET[k];
        const y = rowY(b);
        const isFlights = k === 'flights';
        const red = isFlights ? clamp01(popped * 3) : 0;
        const gone = 0; // nothing leaves a cache that has room for it
        const o = (isFlights ? (popped > 0 ? 1 - smooth(popped) : u) : u) * (1 - gone);
        if (o <= 0.003) return null;
        const lines = [SHORT[k]];
        const size = 24;
        const sc2 = isFlights && popped > 0 ? 1 + 0.15 * popped : k === 'coffee' ? 0.6 + 0.4 * clamp01(u) : 1;
        return (
          <g key={k} opacity={o} transform={`translate(${TABLE_X + TABLE_W / 2},${y}) scale(${sc2}) translate(${-TABLE_X - TABLE_W / 2},${-y})`}>
            <rect x={TABLE_X + 4} y={y - ROW_H / 2 + 4} width={TABLE_W - 8} height={ROW_H - 8} rx={9} fill={red > 0 ? RED : '#2a425c'} opacity={red > 0 ? 0.5 + 0.5 * red : 1} />
            <circle cx={TABLE_X + 24} cy={y} r={7} fill={HEAT} />
            {lines.map((l, i) => (
              <text key={i} x={TABLE_X + 42} y={y + (i - (lines.length - 1) / 2) * 21} fontSize={size} fontFamily={ui} fontWeight={600} fill="#ffffff" dominantBaseline="central">
                {l}
              </text>
            ))}
          </g>
        );
      })}
      {/* the empty bucket, searched on a miss */}
      {look2 > 0 && look2 < 2 && (
        <g opacity={look2 > 1 ? 2 - look2 : 1}>
          <rect x={TABLE_X - 3} y={rowY(2) - ROW_H / 2 - 3} width={TABLE_W + 6} height={ROW_H + 6} rx={14} fill="none" stroke={RED_LIT} strokeWidth={4} opacity={noEntry} />
          <Label x={TABLE_X + TABLE_W / 2} y={rowY(2)} size={24} color={RED_LIT} opacity={noEntry}>
            no entry
          </Label>
        </g>
      )}
      {/* both structures flash together after the eviction */}
      {flash > 0.01 && <rect x={TABLE_X - 3} y={rowY(3) - ROW_H / 2 - 3} width={TABLE_W + 6} height={ROW_H + 6} rx={14} fill="none" stroke={RED_LIT} strokeWidth={4} opacity={flash} />}
      {s.get(sc.spotLbl) > 0 && (
        <Label x={TABLE_X} y={166} size={28} anchor="start" color={SLATE_LIT} opacity={s.get(sc.spotLbl)}>
          hash table: one step (on average)
        </Label>
      )}
      {/* a soft pulse down the buckets keeps the table alive */}
      <rect x={TABLE_X + 2} y={rowY(0) - ROW_H / 2 + ((t * 60) % (ROW_PITCH * 5))} width={4} height={30} rx={2} fill={SLATE_LIT} opacity={0.25 * s.get(sc.build)} />
    </g>
  );
}

interface CardPose {
  k: Key;
  x: number;
  y: number;
  slot: number;
  o: number;
  rot: number;
  scale: number;
}

function cardPoses(s: SceneState): CardPose[] {
  const sc = scene;
  const ap = 0;
  const poses: CardPose[] = [];
  for (const k of KEYS) {
    const v = s.get(sc.vis[k]);
    if (v <= 0.003) continue;
    const sl = s.get(sc.slot[k]);
    let x = slotX(sl) + 40 * ap;
    let y = LIST_Y - 150 * bump(s.get(sc.hop[k]));
    let o = v;
    let rot = 0;
    let scale = 1;
    if (k === 'flights') {
      const f = s.get(sc.fall);
      x += f * 130;
      y += f * f * 330;
      rot = f * 28;
      o *= 1 - smooth(win(f, 0.4, 1));
    }
    if (k === 'coffee') {
      const b = smooth(s.get(sc.born));
      const e = smooth(s.get(sc.enterE));
      const bx = lerp(MACH.x + MACH.w / 2, HOVER.x, b);
      const by = lerp(MACH.y + MACH.h / 2, HOVER.y, b);
      x = lerp(bx, slotX(sl), e);
      y = lerp(by, LIST_Y, e);
      scale = lerp(lerp(0.6, 0.85, b), 1, e);
      o *= clamp01(b * 3);
    }
    if (k === 'js') {
      const f = s.get(sc.forget);
      x += f * 14; // next to go, but only when a new card needs its place
    }
    if (o <= 0.003) continue;
    poses.push({ k, x, y, slot: sl, o, rot, scale });
  }
  return poses;
}

function List({ s }: { s: SceneState }) {
  const sc = scene;
  const t = s.get(sc.life);
  const poses = cardPoses(s);
  const heatOn = s.get(sc.heatOn);
  const arrows = s.get(sc.arrows);
  const ap = 0;
  const spot = Math.max(s.get(sc.spotL), smooth(s.get(sc.apart)));
  const doomed = s.get(sc.doomed);
  const victim = s.get(sc.victim);
  const touched = s.get(sc.touched);
  const spark = s.get(sc.spark);
  const hit1 = s.get(sc.hit1);
  const hit3 = s.get(sc.hit3);
  const full = s.get(sc.full);
  const sync = s.get(sc.sync);
  const promo = s.get(sc.promo);
  // the links between neighbouring slots: one each way
  const links = [];
  const filled = [0, 1, 2, 3].map((i) =>
    poses.some((p) => p.o > 0.5 && Math.abs(p.slot - i) < 0.6 && Math.abs(p.y - LIST_Y) < 200 && (p.k !== 'coffee' || s.get(sc.enterE) > 0.6) && (p.k !== 'flights' || s.get(sc.fall) < 0.3) && (p.k !== 'js' || s.get(sc.forget) < 0.3)),
  );
  for (let i = 0; i < 3; i++) {
    const u = clamp01(arrows * 3 - i);
    if (u <= 0) continue;
    if (arrows >= 1 && !(filled[i] && filled[i + 1])) continue;
    const xa = slotX(i) + CARD_W / 2 + 40 * ap + 6;
    const xb = slotX(i + 1) - CARD_W / 2 + 40 * ap - 6;
    const pulse = promo > 0 && promo < 1 ? bump(clamp01(promo * 2 - (i === 0 ? 0 : 1))) : 0;
    const col = pulse > 0.05 ? HEAT : SLATE_LIT;
    links.push(
      <g key={i} opacity={u}>
        <line x1={xa} y1={LIST_Y - 14} x2={lerp(xa, xb, u) - 4} y2={LIST_Y - 14} stroke={col} strokeWidth={4} />
        <path d={`M${xb - 12},${LIST_Y - 22} L${xb},${LIST_Y - 14} L${xb - 12},${LIST_Y - 6} Z`} fill={col} opacity={u > 0.9 ? 1 : 0} />
        <line x1={xb} y1={LIST_Y + 14} x2={lerp(xb, xa, u) + 4} y2={LIST_Y + 14} stroke={col} strokeWidth={4} />
        <path d={`M${xa + 12},${LIST_Y + 6} L${xa},${LIST_Y + 14} L${xa + 12},${LIST_Y + 22} Z`} fill={col} opacity={u > 0.9 ? 1 : 0} />
      </g>,
    );
  }
  return (
    <g>
      {spot > 0 && <Glow x={slotX(1.5) + 40 * ap} y={LIST_Y} r={460} color={HEAT} opacity={spot * 0.5} />}
      {links}
      {poses.map((p) => {
        const heat = stag(heatOn, Math.round(p.slot), 4, 1.5) * heatAt(p.slot) * (p.k === 'coffee' ? smooth(s.get(sc.enterE)) : 1);
        const breath = 0.85 + 0.15 * Math.sin(t * 2 + p.slot);
        let glow = HEAT;
        let glowO = heat * breath;
        if (p.k === 'flights' && (doomed > 0 || victim > 0)) {
          glow = RED;
          glowO = Math.max(doomed, victim) * (0.7 + 0.3 * Math.sin(t * 9));
        }
        if (p.k === 'cup' && (touched > 0 || hit1 > 0)) {
          glow = hit1 > 0 && hit1 < 2 ? GREEN : HEAT;
          glowO = Math.max(glowO, Math.min(1, touched + (hit1 < 2 ? hit1 : 0)));
        }
        if (p.k === 'weather' && hit3 > 0 && hit3 < 2) {
          glow = GREEN;
          glowO = Math.max(glowO, hit3 > 1 ? 2 - hit3 : hit3);
        }
        const grey = p.k === 'js' ? s.get(sc.forget) * 0.8 : 0;
        return (
          <g key={p.k}>
            <EntryCard uid={UID} x={p.x} y={p.y} w={CARD_W} h={CARD_H} text={Q[p.k]} size={22} opacity={p.o} rotate={p.rot} scale={p.scale} glow={glow} glowOpacity={glowO} grey={grey} />
            {p.k === 'cup' && spark > 0 && spark < 1 && <Glow x={p.x} y={p.y - 30} r={90 + 80 * spark} color={HEAT} opacity={bump(spark)} />}
          </g>
        );
      })}
      {/* the full list: every slot rimmed */}
      {full > 0 &&
        [0, 1, 2, 3].map((i) => (
          <rect key={i} x={slotX(i) - CARD_W / 2 - 8} y={LIST_Y - CARD_H / 2 - 8} width={CARD_W + 16} height={CARD_H + 16} rx={20} fill="none" stroke={RED_LIT} strokeWidth={3} opacity={full} />
        ))}
      {/* the empty tail slot flashes with the empty bucket */}
      {bump(sync) > 0.01 && (
        <rect x={slotX(3) - CARD_W / 2 - 8} y={LIST_Y - CARD_H / 2 - 8} width={CARD_W + 16} height={CARD_H + 16} rx={20} fill="none" stroke={RED_LIT} strokeWidth={4} opacity={bump(sync)} />
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const sc = scene;
  const t = s.get(sc.life);
  const poses = cardPoses(s);
  const pos = (k: Key) => poses.find((p) => p.k === k);
  const ap = 0;

  // the asking cards
  const askCard = (p: number, text: string, key: string) => {
    if (p <= 0.003 || p >= 1.997) return null;
    const inn = smooth(clamp01(p));
    const out = p > 1 ? smooth(p - 1) : 0;
    let x = ASK.x;
    let y = lerp(-60, ASK.y, inn);
    let o = 1;
    if (key === 'coffee') {
      const tm = smooth(s.get(sc.toMach));
      x = lerp(x, MACH.x + MACH.w / 2, tm);
      y = lerp(y, MACH.y + MACH.h / 2, tm);
      o = 1 - smooth(win(tm, 0.6, 1));
    }
    o *= 1 - out;
    const size = text.length > 22 ? 24 : 28;
    return <QueryCard key={key} uid={UID} x={x} y={y - out * 40} w={Math.max(300, text.length * size * 0.56 + 60)} h={66} text={text} size={size} opacity={o} scale={key === 'coffee' ? lerp(1, 0.5, smooth(s.get(sc.toMach))) : 1} />;
  };
  const ask2 = s.get(sc.ask2);
  const ask2v = ask2 > 0 ? (s.get(sc.toMach) >= 1 ? 2 : ask2) : 0;

  const quiet = 1 - Math.max(s.get(sc.spotT), s.get(sc.spotL));
  const head = s.get(sc.headLbl) * quiet;
  const tail = s.get(sc.tailLbl) * quiet;
  const drift = s.get(sc.drift);
  const hot = s.get(sc.hotLbl);
  const cold = s.get(sc.coldLbl);
  const lru = s.get(sc.lru);
  const notPop = s.get(sc.notPop);
  const touchRun = s.get(sc.touchRun);
  const costTag = s.get(sc.costTag);
  const coffee = pos('coffee');
  const cup = pos('cup');
  const weather = pos('weather');
  const js = pos('js');

  const lowY = LIST_Y + CARD_H / 2 + 42;
  const machOn = s.get(sc.mach);
  const gear = t * (40 + 140 * clamp01(s.get(sc.toMach) * (1 - s.get(sc.born) * 0.7)));

  return (
    <g>
      <CastDefs uid={UID} />
      <Label x={50} y={62} size={22} color={MUTED} weight={500} anchor="start" opacity={clamp01(s.get(sc.build) * 2)}>
        an example of 4 · made-up queries
      </Label>
      <Table s={s} />
      <Label x={slotX(1.5) + 40 * ap} y={208} size={32} opacity={s.get(sc.listLbl) * (1 - clamp01(s.get(sc.ask1) * 2))}>
        doubly linked list
      </Label>
      <List s={s} />

      {/* line 0: one pointer, bucket to card */}
      <Pointer bucket={BUCKET.weather} toX={slotX(0)} p={s.get(sc.point0)} />
      {/* line 2: world cup — straight to its node, over the first card */}
      <Pointer bucket={BUCKET.cup} toX={cup ? cup.x : slotX(1)} p={s.get(sc.jump1)} color={GREEN_LIT} dx={-40 * ap} />
      {/* line 8: weather */}
      <Pointer bucket={BUCKET.weather} toX={weather ? weather.x : slotX(2)} p={s.get(sc.look3)} color={GREEN_LIT} dx={-40 * ap} />
      <Label x={cup ? cup.x - SLOT_PITCH / 2 : 610} y={166} size={26} color={GREEN_LIT} opacity={s.get(sc.noWalk)}>
        no walking the list
      </Label>

      {/* the query that is asking, and what comes back */}
      {askCard(s.get(sc.ask1), Q.cup, 'cup')}
      {askCard(ask2v, Q.coffee, 'coffee')}
      {askCard(s.get(sc.ask3), Q.weather, 'weather')}
      {/* the ask line from the query down into the table */}
      {[
        { p: s.get(sc.look1), b: BUCKET.cup, c: GREEN_LIT },
        { p: s.get(sc.look2), b: BUCKET.coffee, c: RED_LIT },
        { p: s.get(sc.look3), b: BUCKET.weather, c: GREEN_LIT },
      ].map((a, i) =>
        a.p > 0.003 && a.p < 1.997 ? (
          <path
            key={i}
            d={`M${ASK.x - 150},${ASK.y + 20} C${300},${ASK.y + 20} ${380},${rowY(a.b)} ${TABLE_X + TABLE_W - 40 * ap},${rowY(a.b)}`}
            fill="none"
            stroke={a.c}
            strokeWidth={4}
            strokeDasharray={`${clamp01(a.p)} 1`}
            pathLength={1}
            opacity={a.p > 1 ? 2 - a.p : 0.9}
          />
        ) : null,
      )}
      <Stamp x={ASK.x + 280} y={ASK.y} word="HIT" color={GREEN_LIT} size={54} u={clamp01(s.get(sc.hit1))} opacity={s.get(sc.hit1) > 1 ? 2 - s.get(sc.hit1) : 1} />
      <Stamp x={ASK.x + 330} y={ASK.y} word="MISS" color={RED_LIT} size={54} u={clamp01(s.get(sc.miss))} opacity={s.get(sc.miss) > 1 ? 2 - s.get(sc.miss) : 1} />
      <Stamp x={ASK.x + 280} y={ASK.y} word="HIT" color={GREEN_LIT} size={54} u={clamp01(s.get(sc.hit3))} opacity={s.get(sc.hit3) > 1 ? 2 - s.get(sc.hit3) : 1} />

      {/* the backend */}
      <Machinery uid={UID} x={MACH.x} y={MACH.y} w={MACH.w} h={MACH.h} turn={gear} opacity={machOn} heat={s.get(sc.toMach) * (1 - s.get(sc.born))} />
      <Label x={MACH.x + MACH.w / 2} y={MACH.y + MACH.h + 26} size={24} color={TEXT} opacity={machOn * (1 - s.get(sc.costTag))}>
        backend computes it
      </Label>

      {/* labels below the list */}
      <Label x={slotX(0) - CARD_W / 2 + 40 * ap} y={lowY} size={28} anchor="start" color={HEAT} opacity={head * (1 - hot)}>
        ← head: newest
      </Label>
      <Label x={slotX(0) - CARD_W / 2 + 40 * ap} y={lowY} size={28} anchor="start" color={HEAT} opacity={hot}>
        ← hot near the head
      </Label>
      <Label x={slotX(3) + CARD_W / 2 + 40 * ap} y={lowY} size={28} anchor="end" color={SLATE_LIT} opacity={tail * (1 - cold) * (1 - s.get(sc.victim))}>
        tail: unused longest →
      </Label>
      <Label x={slotX(3) + CARD_W / 2 + 40 * ap} y={lowY} size={28} anchor="end" color={SLATE_LIT} opacity={cold}>
        cold near the tail →
      </Label>
      <Label x={slotX(3) + CARD_W / 2} y={lowY} size={28} anchor="end" color={RED_LIT} opacity={s.get(sc.victim)}>
        evicted: least recently used
      </Label>
      <Label x={slotX(1.5)} y={lowY + 40} size={28} color={RED_LIT} opacity={s.get(sc.full)}>
        full: 4 of 4
      </Label>
      <Label x={slotX(1.5)} y={lowY + 40} size={28} color={RED_LIT} opacity={s.get(sc.sync) > 0 && s.get(sc.sync) < 1 ? clamp01(Math.min(s.get(sc.sync) * 8, (1 - s.get(sc.sync)) * 8)) : 0}>
        removed from both
      </Label>
      {/* line 1: the drift toward the tail */}
      {drift > 0 && (
        <g opacity={1 - smooth(win(s.get(sc.ask1), 0, 1))}>
          <line x1={slotX(0)} y1={lowY + 40} x2={lerp(slotX(0), slotX(3), drift)} y2={lowY + 40} stroke={SLATE_LIT} strokeWidth={4} strokeDasharray="10 8" />
          {drift > 0.95 && <path d={`M${slotX(3) - 2},${lowY + 30} L${slotX(3) + 16},${lowY + 40} L${slotX(3) - 2},${lowY + 50} Z`} fill={SLATE_LIT} />}
        </g>
      )}
      {/* line 3 */}
      <Label x={slotX(0) + 40} y={166} size={28} color={HEAT} opacity={s.get(sc.frontLbl)}>
        get moves it to the front
      </Label>
      {/* line 7: the newest entry cost a backend trip */}
      {coffee && (
        <Label x={coffee.x + 10} y={166} size={26} color={TEXT} opacity={costTag}>
          just cost a backend trip
        </Label>
      )}
      {/* line 8: a faint arrow shows the coldest card falls next */}
      {cold > 0 && js && (
        <path d={`M${js.x + CARD_W / 2 + 6},${LIST_Y} Q${js.x + CARD_W / 2 + 40},${LIST_Y} ${js.x + CARD_W / 2 + 48},${LIST_Y + 60}`} fill="none" stroke={SLATE_LIT} strokeWidth={4} strokeDasharray="6 7" opacity={cold * 0.8} />
      )}

      {/* line 9 */}
      <Label x={slotX(3) + CARD_W / 2} y={166} size={28} anchor="end" color={HEAT} opacity={s.get(sc.spotL)}>
        linked list: move or drop in one step
      </Label>
      <Label x={640} y={lowY + 40} size={30} weight={700} opacity={smooth(s.get(sc.apart))}>
        both are needed
      </Label>

      {/* line 10: LRU */}
      {lru > 0 && (
        <g opacity={clamp01(lru * 1.5)}>
          <Label x={slotX(1.5)} y={96} size={84} weight={800} color={HEAT} spacing={6}>
            LRU
          </Label>
          <Label x={slotX(1.5)} y={160} size={26} color={TEXT}>
            least recently used
          </Label>
        </g>
      )}
      {touchRun > 0 && touchRun < 1 && (
        <Glow x={lerp(slotX(3), slotX(0), touchRun)} y={LIST_Y - CARD_H / 2 - 20} r={70} color={HEAT} opacity={bump(touchRun)} />
      )}
      <Label x={slotX(0) - CARD_W / 2} y={lowY + 42} size={26} anchor="start" color={TEXT} opacity={clamp01(touchRun * 2)}>
        keeps what you touched last
      </Label>
      {notPop > 0 && notPop < 2 && (
        <g opacity={notPop > 1 ? 2 - notPop : notPop}>
          <Label x={slotX(3) + CARD_W / 2} y={lowY + 42} size={26} anchor="end" color={MUTED}>
            not the most popular
          </Label>
          <line x1={slotX(3) + CARD_W / 2 - 250} y1={lowY + 44} x2={slotX(3) + CARD_W / 2 + 4} y2={lowY + 40} stroke={RED_LIT} strokeWidth={3} />
        </g>
      )}
      <Label x={slotX(3) + CARD_W / 2} y={lowY + 42} size={26} anchor="end" color={SLATE_LIT} opacity={s.get(sc.forgetLbl)}>
        first out when room is needed
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
