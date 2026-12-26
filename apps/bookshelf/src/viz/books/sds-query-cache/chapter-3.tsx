// The Query Cache, chapter 3: the memory cache panel. A miss goes out to the machinery and comes back cache-aside,
// a stored answer goes stale, entries get clocks, and the panel splits into three machines that share one hash.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AnswerCard,
  CachePanel,
  CardGlow,
  CastDefs,
  Check,
  ClockRing,
  EntryCard,
  GREEN,
  GREEN_LIT,
  Glow,
  HEAT,
  KeyIcon,
  Label,
  Machinery,
  MUTED,
  PAPER_GREY,
  PAPER_INK,
  QueryCard,
  RED,
  RED_LIT,
  SLATE,
  SLATE_LIT,
  STEEL_RIM,
  Slot,
  Stamp,
  TEXT,
  bump,
  clamp01,
  lerp,
  mono,
  smooth,
  stag,
  textWidth,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'sds-query-cache-3';

// ── the one panel ──
const P = { x: 260, y: 150, w: 560, h: 280 };
const SLOT_W = 118;
const SLOT_H = 196;
const SLOT_Y = P.y + P.h / 2 + 6;
const slotCX = (i: number) => 345 + i * 130;
const CARD_W = 110;
const CARD_H = 176;

// ── the right side: machinery and its work area ──
const MACH = { x: 990, y: 300, w: 220, h: 150 };
const WORK_Y = 180;
const ANS_Y = 215; // where the answer stack sits

// ── entries (made-up queries) ──
const Q = {
  weather: 'weather in new york',
  cup: 'world cup final',
  js: 'javascript closures',
  coffee: 'best coffee in San Francisco',
};
type Key = keyof typeof Q;
const KEYS: Key[] = ['coffee', 'weather', 'cup', 'js'];
const START: Record<Key, number> = { coffee: -1, weather: 0, cup: 1, js: 2 };

// ── the three machines ──
const M_Y = 170;
const M_H = 260;
const M_WIDE = [70, 470, 870].map((x) => ({ x, w: 340 }));
const M_TIGHT = [60, 365, 670].map((x) => ({ x, w: 270 }));
/** Which lettered entries each machine holds, for the three ways of scaling out. */
const OWN = [['A', 'B'], ['C', 'D'], ['E', 'B']];
const COPY = [['A', 'B', 'C'], ['A', 'B', 'C'], ['A', 'B', 'C']];
const SHARD = [['A', 'D'], ['B', 'E'], ['C', 'F']];

// ── the tower ──
const TOWER_X = 1050;
const TOWER_W = 150;
const TOWER_BASE = 450;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: ask me first — a miss
  const panelIn = ch('panelIn');
  const cacheLbl = ch('cacheLbl');
  const askIn = ch('askIn');
  const scan = ch('scan');
  const miss = ch('miss');
  tl.tween(panelIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(cacheLbl, 1, { at: 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(askIn, 1, { at: voice.on(0, 'ask me first') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(scan, 1, { at: voice.on(0, 'watch what happens'), dur: 1.4, ease: ease.linear });
  tl.tween(miss, 1, { at: voice.on(0, 'not there'), dur: 0.6, ease: ease.enter });
  tl.tween(miss, 2, { at: voice.on(1, 'falls back'), dur: 0.5, ease: ease.move });

  // line 1: falls back to the reverse index, which ranks
  const mach = ch('mach');
  const through = ch('through');
  const riLbl = ch('riLbl');
  const pages = ch('pages');
  const rank = ch('rank');
  const best = ch('best');
  tl.tween(mach, 1, { at: voice.at(1), dur: 0.6, ease: ease.pop });
  tl.tween(through, 1, { at: voice.on(1, 'falls back'), dur: 1.6, ease: ease.move });
  tl.tween(riLbl, 1, { at: voice.on(1, 'reverse index'), dur: 0.5, ease: ease.enter });
  tl.tween(pages, 1, { at: voice.on(1, 'finds every'), dur: 1.0, ease: ease.enter });
  tl.tween(rank, 1, { at: voice.on(1, 'ranks them'), dur: 1.0, ease: ease.move });
  tl.tween(best, 1, { at: voice.on(1, 'best first'), dur: 0.5, ease: ease.enter });

  // line 2: the document service writes titles and snippets
  const docLbl = ch('docLbl');
  const answer = ch('answer');
  const titleLbl = ch('titleLbl');
  const snipLbl = ch('snipLbl');
  tl.tween(riLbl, 0, { at: voice.on(2, 'document service') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(docLbl, 1, { at: voice.on(2, 'document service'), dur: 0.5, ease: ease.enter });
  tl.tween(answer, 1, { at: voice.on(2, 'turns those'), dur: 1.2, ease: ease.move });
  tl.tween(titleLbl, 1, { at: voice.on(2, 'a title'), dur: 0.5, ease: ease.enter });
  tl.tween(snipLbl, 1, { at: voice.on(2, 'a snippet'), dur: 0.5, ease: ease.enter });

  // line 3: written into the cache at the front — cache-aside
  const back = ch('back');
  const shift = ch('shift');
  const asideLbl = ch('asideLbl');
  const onlyLbl = ch('onlyLbl');
  tl.tween(titleLbl, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(snipLbl, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(docLbl, 0, { at: voice.at(3) + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(back, 1, { at: voice.on(3, 'written into'), dur: 1.6, ease: ease.move });
  tl.tween(shift, 1, { at: voice.on(3, 'written into') + 0.5, dur: 1.0, ease: ease.move });
  tl.tween(asideLbl, 1, { at: voice.on(3, 'cache aside') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(onlyLbl, 1, { at: voice.on(3, 'only ever holds'), dur: 0.6, ease: ease.enter });
  const rightOut = voice.end(3) + 0.2;
  tl.tween(mach, 0, { at: rightOut, dur: 0.6, ease: ease.move });
  tl.tween(asideLbl, 0, { at: rightOut, dur: 0.5, ease: ease.move });
  tl.tween(onlyLbl, 0, { at: rightOut, dur: 0.5, ease: ease.move });

  // line 4: a stored answer is a photograph
  const photo = ch('photo');
  const live = ch('live');
  const change = ch('change');
  const vanish = ch('vanish');
  const reshuffle = ch('reshuffle');
  const stale = ch('stale');
  tl.tween(photo, 1, { at: voice.on(4, 'photograph') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(live, 1, { at: voice.on(4, 'web keeps moving'), dur: 0.7, ease: ease.enter });
  tl.tween(change, 1, { at: voice.on(4, 'Pages change'), dur: 0.7, ease: ease.move });
  tl.tween(vanish, 1, { at: voice.on(4, 'pages vanish'), dur: 0.8, ease: ease.move });
  tl.tween(reshuffle, 1, { at: voice.on(4, 'rankings shift'), dur: 0.9, ease: ease.move });
  tl.tween(stale, 1, { at: voice.on(4, 'A cached answer'), dur: 0.6, ease: ease.enter });
  const photoOut = voice.end(4) + 0.2;
  tl.tween(photo, 2, { at: photoOut, dur: 0.9, ease: ease.move });
  tl.tween(live, 2, { at: photoOut, dur: 0.6, ease: ease.move });
  tl.tween(stale, 2, { at: photoOut, dur: 0.5, ease: ease.move });

  // line 5: a time to live
  const ttlLbl = ch('ttlLbl');
  const rings = ch('rings');
  const expired = ch('expired');
  const ask2 = ch('ask2');
  const fresh = ch('fresh');
  tl.tween(ttlLbl, 1, { at: voice.on(5, 'time to live'), dur: 0.6, ease: ease.enter });
  tl.tween(rings, 1, { at: voice.on(5, 'Every entry'), dur: 0.6, ease: ease.pop });
  tl.tween(expired, 1, { at: voice.on(5, 'expires') - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(ask2, 1, { at: voice.on(5, 'next request'), dur: 0.8, ease: ease.move });
  tl.tween(fresh, 1, { at: voice.on(5, 'recomputes'), dur: 0.8, ease: ease.move });
  const ttlOut = voice.end(5) + 0.2;
  tl.tween(ttlLbl, 0, { at: ttlOut, dur: 0.5, ease: ease.move });
  tl.tween(rings, 2, { at: ttlOut, dur: 0.5, ease: ease.move });
  tl.tween(ask2, 2, { at: ttlOut, dur: 0.5, ease: ease.move });

  // line 6: terabytes will not fit; scale out
  const tower = ch('tower');
  const oneLbl = ch('oneLbl');
  const split = ch('split');
  tl.tween(tower, 1, { at: voice.on(6, 'terabytes') - 0.1, dur: 2.0, ease: ease.move });
  tl.tween(oneLbl, 1, { at: voice.on(6, 'one machine'), dur: 0.5, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(6, 'scale out'), dur: 1.0, ease: ease.move });
  tl.tween(oneLbl, 0, { at: voice.on(6, 'scale out'), dur: 0.4, ease: ease.move });

  // line 7: three ways to scale out
  const widen = ch('widen');
  const optOwn = ch('optOwn');
  const repeat = ch('repeat');
  const optCopy = ch('optCopy');
  const optShard = ch('optShard');
  tl.tween(tower, 2, { at: voice.at(7) - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(widen, 1, { at: voice.at(7), dur: 0.9, ease: ease.move });
  tl.tween(optOwn, 1, { at: voice.on(7, 'its own private'), dur: 0.7, ease: ease.move });
  tl.tween(repeat, 1, { at: voice.on(7, 'a repeat query'), dur: 1.4, ease: ease.move });
  tl.tween(optCopy, 1, { at: voice.on(7, 'a full copy'), dur: 0.8, ease: ease.move });
  tl.tween(optShard, 1, { at: voice.on(7, 'Sharding'), dur: 0.8, ease: ease.move });

  // line 8: hash the query
  const hashBox = ch('hashBox');
  const route = ch('route');
  const oneBig = ch('oneBig');
  const once = ch('once');
  tl.tween(hashBox, 1, { at: voice.on(8, 'Hash the query') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(route, 3, { at: voice.on(8, 'hash picks'), dur: voice.on(8, 'whole cluster') - voice.on(8, 'hash picks'), ease: ease.linear });
  tl.tween(oneBig, 1, { at: voice.on(8, 'whole cluster'), dur: 0.8, ease: ease.move });
  tl.tween(once, 1, { at: voice.on(8, 'no byte'), dur: 1.2, ease: ease.linear });

  // line 9: the whole design
  const tagParse = ch('tagParse');
  const tagServe = ch('tagServe');
  const tagAside = ch('tagAside');
  const tagExpire = ch('tagExpire');
  const evictFx = ch('evictFx');
  const shardFx = ch('shardFx');
  tl.tween(tagParse, 1, { at: voice.on(9, 'Parse the query'), dur: 0.7, ease: ease.enter });
  tl.tween(tagServe, 1, { at: voice.on(9, 'Serve repeats'), dur: 0.7, ease: ease.enter });
  tl.tween(tagAside, 1, { at: voice.on(9, 'On a miss'), dur: 1.6, ease: ease.move });
  tl.tween(tagExpire, 1, { at: voice.on(9, 'Expire'), dur: 1.4, ease: ease.move });
  tl.tween(evictFx, 1, { at: voice.on(9, 'evict'), dur: 1.4, ease: ease.move });
  tl.tween(shardFx, 1, { at: voice.on(9, 'shard by hash'), dur: 1.2, ease: ease.linear });

  return {
    tl,
    times: { rings: voice.on(5, 'Every entry'), route: voice.on(8, 'hash picks') },
    life, panelIn, cacheLbl, askIn, scan, miss, mach, through, riLbl, pages, rank, best,
    docLbl, answer, titleLbl, snipLbl, back, shift, asideLbl, onlyLbl,
    photo, live, change, vanish, reshuffle, stale, ttlLbl, rings, expired, ask2, fresh,
    tower, oneLbl, split, widen, optOwn, repeat, optCopy, optShard,
    hashBox, route, oneBig, once, tagParse, tagServe, tagAside, tagExpire, evictFx, shardFx,
  };
}
const scene = buildScene();

// ── pieces ──

/** Where each entry card sits in the one panel, by slot, while there is one panel. */
function entrySlot(s: SceneState, k: Key): number {
  const sh = smooth(s.get(scene.shift));
  if (k === 'coffee') return 0;
  return START[k] + sh;
}

/** The TTL ring each card carries in line 5: how much of its time is left. */
const RING_START: Record<Key, number> = { coffee: 1, weather: 0.8, cup: 0.6, js: 0.12 };
const RING_RATE = 0.05; // the share of a lifetime used per second, the same for every entry

/** A result list: three rows, a rank and a title bar each, in a card — for the photograph and the live page. */
function ResultRows({
  x,
  y,
  w,
  rows,
}: {
  x: number;
  y: number;
  w: number;
  rows: { rank: string; title: number; y: number; o: number; strike?: number; color?: string; flash?: number }[];
}) {
  return (
    <g>
      {rows.map((r, i) =>
        r.o > 0.003 ? (
          <g key={i} opacity={r.o}>
            {r.flash && r.flash > 0.01 ? <rect x={x - 10} y={y + r.y - 24} width={w + 20} height={48} rx={10} fill={HEAT} opacity={0.35 * r.flash} /> : null}
            <text x={x + 14} y={y + r.y} fontSize={24} fontFamily={ui} fontWeight={800} fill={r.color ?? PAPER_INK} textAnchor="middle" dominantBaseline="central">
              {r.rank}
            </text>
            <rect x={x + 36} y={y + r.y - 11} width={(w - 50) * r.title} height={10} rx={4} fill={r.color ?? PAPER_INK} />
            <rect x={x + 36} y={y + r.y + 5} width={(w - 50) * 0.85} height={6} rx={3} fill={PAPER_GREY} />
            {r.strike && r.strike > 0.01 ? <line x1={x - 6} y1={y + r.y} x2={x - 6 + (w + 12) * r.strike} y2={y + r.y} stroke={RED_LIT} strokeWidth={5} strokeLinecap="round" /> : null}
          </g>
        ) : null,
      )}
    </g>
  );
}

/** A lettered entry (made-up), for the three machines. */
function Lettered({ x, y, letter, o, glow, glowO = 0, w = 84, h = 120 }: { x: number; y: number; letter: string; o: number; glow?: string; glowO?: number; w?: number; h?: number }) {
  if (o <= 0.003) return null;
  return (
    <AnswerCard uid={UID} x={x} y={y} w={w} h={h} opacity={o} title={0} snippet={0} glow={glow} glowOpacity={glowO}>
      <text x={0} y={-h * 0.08} fontSize={44} fontFamily={ui} fontWeight={800} fill={SLATE} textAnchor="middle" dominantBaseline="central">
        {letter}
      </text>
      <rect x={-w * 0.3} y={h * 0.2} width={w * 0.6} height={6} rx={3} fill={PAPER_GREY} />
    </AnswerCard>
  );
}

function machineRects(s: SceneState) {
  const sp = smooth(s.get(scene.split));
  const wd = smooth(s.get(scene.widen));
  return [0, 1, 2].map((k) => {
    const from = { x: P.x + (k * P.w) / 3, w: P.w / 3 };
    const tight = M_TIGHT[k];
    const wide = M_WIDE[k];
    const x = lerp(lerp(from.x, tight.x, sp), wide.x, wd);
    const w = lerp(lerp(from.w, tight.w, sp), wide.w, wd);
    const y = lerp(P.y, M_Y, sp);
    const h = lerp(P.h, M_H, sp);
    return { x, y, w, h };
  });
}

/** The letters in machine m right now, crossfading from one option to the next. */
function lettersAt(s: SceneState, m: number): { letter: string; o: number; slot: number }[] {
  const own = s.get(scene.optOwn);
  const copy = s.get(scene.optCopy);
  const shard = s.get(scene.optShard);
  const out: { letter: string; o: number; slot: number }[] = [];
  const add = (set: string[][], o: number) => {
    if (o <= 0.003) return;
    set[m].forEach((l, i) => out.push({ letter: l, o, slot: i }));
  };
  add(OWN, smooth(own) * (1 - smooth(copy)));
  add(COPY, smooth(copy) * (1 - smooth(shard)));
  add(SHARD, smooth(shard));
  return out;
}

export function Render({ s }: { s: SceneState }) {
  const sc = scene;
  const t = s.get(sc.life);
  const split = s.get(sc.split);
  const sp = smooth(split);
  const panelO = s.get(sc.panelIn);

  // ── the query that misses, lines 0 and 1 ──
  const ai = smooth(s.get(sc.askIn));
  const th = smooth(s.get(sc.through));
  let qx = lerp(-160, 150, ai);
  let qy = SLOT_Y;
  // through the panel and out its right side, into the machinery
  if (th > 0) {
    qx = th < 0.6 ? lerp(150, 900, th / 0.6) : lerp(900, MACH.x + MACH.w / 2, (th - 0.6) / 0.4);
    qy = th < 0.6 ? SLOT_Y - 150 * bump(th / 0.6) * 0.5 : lerp(SLOT_Y, MACH.y + MACH.h / 2, (th - 0.6) / 0.4);
  }
  const qO = ai * (1 - smooth(win(th, 0.85, 1)));
  const qScale = lerp(1, 0.6, smooth(win(th, 0.6, 1)));

  // ── the scan of the slots ──
  const scan = s.get(sc.scan);

  // ── the right side ──
  const machO = s.get(sc.mach);
  const pagesP = s.get(sc.pages);
  const rank = smooth(s.get(sc.rank));
  const ans = smooth(s.get(sc.answer));
  const back = smooth(s.get(sc.back));
  const best = s.get(sc.best);

  // ── the photograph ──
  const photo = s.get(sc.photo);
  const phIn = smooth(clamp01(photo));
  const phOut = photo > 1 ? smooth(photo - 1) : 0;
  const liveP = s.get(sc.live);
  const liveO = liveP > 1 ? 1 - smooth(liveP - 1) : smooth(liveP);
  const chg = smooth(s.get(sc.change));
  const van = smooth(s.get(sc.vanish));
  const shf = smooth(s.get(sc.reshuffle));
  const stale = s.get(sc.stale);

  // ── TTL ──
  const rings = s.get(sc.rings);
  const ringO = rings > 1 ? 1 - smooth(rings - 1) : smooth(rings);
  const exp = smooth(s.get(sc.expired));
  const fresh = smooth(s.get(sc.fresh));
  const age = Math.max(0, t - sc.times.rings);

  // ── the machines ──
  const mr = machineRects(s);
  const oneBig = s.get(sc.oneBig);
  const once = s.get(sc.once);
  const route = s.get(sc.route);
  const hashO = s.get(sc.hashBox);

  // the entry cards of the one panel
  const entries: JSX.Element[] = [];
  for (const k of KEYS) {
    let x: number;
    let y = SLOT_Y;
    let o = panelO;
    let scale = 1;
    let glow: string | undefined;
    let glowO = 0;
    let grey = 0;
    if (k === 'coffee') {
      if (back <= 0) continue;
      // from the answer card on the right back into the head slot
      x = lerp(1100, slotCX(0), back);
      y = lerp(ANS_Y, SLOT_Y, back) - 90 * bump(back);
      scale = lerp(0.9, 1, back);
      glow = GREEN;
      glowO = bump(back);
    } else {
      x = slotCX(entrySlot(s, k));
    }
    // the weather card is lifted out as the photograph
    if (k === 'weather' && photo > 0 && photo < 2) {
      o *= 1 - phIn * (1 - phOut);
    }
    // the js card expires and is recomputed
    if (k === 'js') {
      grey = exp * (1 - fresh);
      if (fresh > 0) {
        glow = GREEN;
        glowO = bump(fresh) * 1.2;
      }
    }
    // splitting: the four cards shrink into the machines
    if (sp > 0) {
      const target = [
        { m: 0, i: 0 },
        { m: 1, i: 0 },
        { m: 2, i: 0 },
        { m: 0, i: 1 },
      ][slotIndex(s, k)];
      const r = mr[target.m];
      const tx = r.x + 54 + target.i * 84;
      x = lerp(x, tx, sp);
      y = lerp(y, M_Y + M_H / 2 + 10, sp);
      scale = lerp(1, 0.62, sp);
      o *= 1 - smooth(win(s.get(sc.optOwn), 0, 1));
    }
    if (o <= 0.003) continue;
    const flip = k === 'js' && fresh > 0 && fresh < 1 ? Math.abs(Math.cos(fresh * Math.PI)) : 1;
    const named = 1 - smooth(win(sp, 0, 0.35));
    const ringLeft = k === 'js' && fresh > 0.5 ? 1 - age * RING_RATE * 0.2 : Math.max(0, RING_START[k] - age * RING_RATE);
    entries.push(
      <g key={k}>
        <g transform={`translate(${x},${y}) scale(${flip},1) translate(${-x},${-y})`}>
          <EntryCard uid={UID} x={x} y={y} w={CARD_W} h={CARD_H} text={Q[k]} size={20} opacity={o * named} scale={scale} glow={glow} glowOpacity={glowO} grey={grey} />
          {named < 1 && <AnswerCard uid={UID} x={x} y={y} w={CARD_W} h={CARD_H} opacity={o * (1 - named)} scale={scale} />}
        </g>
        {ringO > 0.003 && sp <= 0 && (k !== 'coffee' || back >= 1) && (
          <ClockRing x={x} y={P.y + 24} r={17} left={ringLeft} color={ringLeft <= 0.001 ? RED_LIT : HEAT} opacity={ringO * o} width={6} />
        )}
      </g>,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── the memory cache, one panel or three machines ── */}
      {sp <= 0.001 ? (
        <g opacity={panelO}>
          <CachePanel uid={UID} x={P.x} y={P.y} w={P.w} h={P.h} glow={0.5} />
          {/* the door on the left */}
          <rect x={P.x - 6} y={SLOT_Y - 50} width={12} height={100} rx={6} fill={SLATE_LIT} opacity={0.5 + 0.4 * bump(ai)} />
          {[0, 1, 2, 3].map((i) => (
            <Slot key={i} uid={UID} x={slotCX(i)} y={SLOT_Y} w={SLOT_W} h={SLOT_H} />
          ))}
          {/* the scan light that looks for the answer */}
          {scan > 0 && scan < 1 && <rect x={lerp(P.x + 16, P.x + P.w - 30, scan)} y={P.y + 14} width={14} height={P.h - 28} rx={7} fill={SLATE_LIT} opacity={0.55 * bump(scan)} />}
        </g>
      ) : (
        <g>
          {oneBig > 0 && (
            <g opacity={oneBig}>
              <CardGlow x={640} y={M_Y + M_H / 2} w={1140} h={M_H} color={SLATE_LIT} opacity={0.7} />
              <rect x={54} y={M_Y - 14} width={1172} height={M_H + 28} rx={30} fill="none" stroke={SLATE_LIT} strokeWidth={4} strokeDasharray="14 10" />
            </g>
          )}
          {mr.map((r, m) => {
            const lit = shardPulse(s, m);
            return (
              <g key={m}>
                <CachePanel uid={UID} x={r.x} y={r.y} w={r.w} h={r.h} glow={0.4 + 0.6 * lit} glowColor={lit > 0 ? GREEN_LIT : STEEL_RIM} />
                {[0, 1, 2].map((i) => (
                  <Slot key={i} uid={UID} x={r.x + 54 + i * 84 + (r.w - 270) / 2 * 0} y={r.y + r.h / 2 + 10} w={76} h={130} opacity={clamp01(sp * 2)} />
                ))}
              </g>
            );
          })}
        </g>
      )}
      <Label x={P.x} y={112} size={30} anchor="start" opacity={s.get(sc.cacheLbl) * (1 - smooth(win(split, 0, 0.3))) * (1 - s.get(sc.ttlLbl))}>
        memory cache
      </Label>
      <Label x={P.x} y={112} size={30} anchor="start" opacity={s.get(sc.ttlLbl)}>
        time to live (TTL): a maximum age
      </Label>
      <Label x={P.x + P.w / 2} y={P.y + P.h + 34} size={30} color={RED_LIT} opacity={s.get(sc.oneLbl)}>
        one machine: limited memory
      </Label>

      {entries}

      {/* ── machine contents, lines 7 to 9 ── */}
      {sp > 0 &&
        mr.map((r, m) =>
          lettersAt(s, m).map((l, i) => {
            const x = r.x + 54 + l.slot * 84 + (r.w - 270) / 2;
            const y = r.y + r.h / 2 + 10;
            const dup = s.get(sc.optCopy) > 0 && s.get(sc.optShard) < 1 ? smooth(s.get(sc.optCopy)) * (1 - smooth(s.get(sc.optShard))) : 0;
            const glowOnce = once > 0 && once < 1 ? bump(stag(once, m, 3, 1.5)) : 0;
            const evicted = m === 2 && l.slot === 1 ? s.get(sc.evictFx) : 0;
            return (
              <g key={`${m}-${i}-${l.letter}`} transform={`translate(0,${evicted * 260}) rotate(${evicted * 20},${x},${y})`} opacity={1 - smooth(win(evicted, 0.5, 1))}>
                <Lettered x={x} y={y} letter={l.letter} o={l.o * clamp01(sp * 2)} glow={dup > 0 ? HEAT : GREEN_LIT} glowO={dup * 0.8 + glowOnce} />
              </g>
            );
          }),
        )}

      {/* ── the asking card of lines 0 and 1 ── */}
      {qO > 0.003 && (
        <QueryCard uid={UID} x={qx} y={qy} w={220} h={92} lines={['best coffee in', 'San Francisco']} size={24} opacity={qO} scale={qScale} />
      )}
      <Label x={150} y={SLOT_Y - 80} size={26} color={TEXT} opacity={ai * (1 - smooth(s.get(sc.through)))}>
        ask the cache first
      </Label>
      <Stamp x={150} y={SLOT_Y + 120} word="MISS" color={RED_LIT} size={60} u={clamp01(s.get(sc.miss))} opacity={s.get(sc.miss) > 1 ? 2 - s.get(sc.miss) : 1} />

      {/* ── the machinery and its pages ── */}
      <Machinery uid={UID} x={MACH.x} y={MACH.y} w={MACH.w} h={MACH.h} turn={t * (40 + 140 * clamp01(s.get(sc.through)) * (1 - ans))} opacity={machO} heat={clamp01(s.get(sc.through)) * (1 - ans)} />
      <Label x={MACH.x + MACH.w / 2} y={MACH.y + MACH.h + 30} size={26} opacity={s.get(sc.riLbl) * machO}>
        reverse index service
      </Label>
      <Label x={MACH.x + MACH.w / 2} y={MACH.y + MACH.h + 30} size={26} opacity={s.get(sc.docLbl) * machO}>
        document service
      </Label>
      <Pages s={s} pagesP={pagesP} rank={rank} ans={ans} back={back} best={best} machO={machO} />

      {/* ── cache-aside ── */}
      <Label x={P.x + P.w / 2} y={P.y + P.h + 36} size={32} weight={700} color={GREEN_LIT} opacity={s.get(sc.asideLbl)}>
        cache-aside (lazy loading)
      </Label>
      <Label x={1115} y={56} size={22} color={MUTED} opacity={s.get(sc.onlyLbl) * machO}>
        not asked for: not cached
      </Label>

      {/* ── the photograph and the live web, line 4 ── */}
      {photo > 0 && photo < 2 && (
        <Photograph s={s} phIn={phIn} phOut={phOut} stale={stale} />
      )}
      {liveO > 0.003 && (
        <g opacity={liveO}>
          <rect x={960} y={170} width={260} height={250} rx={16} fill="#121c2a" stroke={SLATE_LIT} strokeWidth={3} />
          <rect x={960} y={170} width={260} height={34} rx={16} fill="#1e2d42" />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={982 + i * 18} cy={187} r={5} fill={SLATE_LIT} opacity={0.6} />
          ))}
          <ResultRows
            x={984}
            y={170}
            w={216}
            rows={[
              // our page: its title is rewritten, then it drops from 1 to 3
              { rank: shf > 0.5 ? '3' : '1', title: lerp(0.8, 0.5, chg), y: lerp(80, 190, shf), o: 1, color: '#dfe7f2', flash: bump(chg) + bump(shf) },
              { rank: '2', title: 0.65, y: 135, o: 1 - smooth(win(van, 0.5, 1)), strike: van, color: '#dfe7f2' },
              { rank: shf > 0.5 ? '1' : '3', title: 0.72, y: lerp(190, 80, shf), o: 1, color: '#dfe7f2', flash: 0 },
              { rank: '2', title: 0.58, y: 135, o: smooth(win(shf, 0.4, 1)), color: '#dfe7f2', flash: 0 },
            ]}
          />
          <Label x={1090} y={145} size={22} color={MUTED}>
            the live web
          </Label>
          <Label x={1090} y={450} size={26} color={HEAT} opacity={chg * (1 - clamp01(van * 3))}>
            page changes
          </Label>
          <Label x={1090} y={450} size={26} color={RED_LIT} opacity={clamp01(van * 3 - 1) * (1 - clamp01(shf * 3))}>
            page vanishes
          </Label>
          <Label x={1090} y={450} size={26} color={HEAT} opacity={clamp01(shf * 3 - 1)}>
            ranking shifts
          </Label>
        </g>
      )}

      {/* ── TTL ── */}
      <Label x={slotCX(3)} y={SLOT_Y + 20} size={26} weight={800} color={RED_LIT} opacity={exp * (1 - fresh) * ringO}>
        expired
      </Label>
      <QueryCard uid={UID} x={lerp(-140, 150, smooth(clamp01(s.get(sc.ask2))))} y={SLOT_Y} w={220} h={92} lines={['javascript', 'closures']} size={24} opacity={s.get(sc.ask2) > 1 ? 2 - s.get(sc.ask2) : clamp01(s.get(sc.ask2) * 2)} />
      <Label x={slotCX(3)} y={P.y + P.h + 34} size={28} color={GREEN_LIT} opacity={fresh * ringO}>
        recomputed fresh
      </Label>

      {/* ── the tower, line 6 ── */}
      <Tower s={s} />
      <Label x={640} y={112} size={30} opacity={sp * (1 - smooth(s.get(sc.optOwn)))}>
        scale out
      </Label>

      {/* ── line 7: the three options ── */}
      <Options s={s} />

      {/* ── line 8: hash the query ── */}
      {hashO > 0 && (
        <g opacity={clamp01(hashO * 1.5)}>
          <rect x={460} y={58} width={360} height={64} rx={16} fill="#1b2a3c" stroke={SLATE_LIT} strokeWidth={3} />
          <text x={640} y={91} fontSize={28} fontFamily={mono} fontWeight={700} fill={TEXT} textAnchor="middle" dominantBaseline="central">
            machine = hash(query)
          </text>
          {s.get(sc.tagParse) > 0 && s.get(sc.tagParse) < 1 && <g transform={`translate(${430},${90})`}><KeyIcon x={0} y={0} s={0.9} /></g>}
        </g>
      )}
      <Routing s={s} route={route} mr={mr} />
      <Label x={640} y={M_Y + M_H + 40} size={28} color={TEXT} opacity={smooth(win(route, 1.2, 1.6)) * (1 - smooth(s.get(sc.tagParse)))}>
        one home per query
      </Label>

      {/* ── line 9: the summary ── */}
      <Summary s={s} mr={mr} />
    </g>
  );
}

function slotIndex(s: SceneState, k: Key): number {
  const sh = s.get(scene.shift) >= 0.5;
  if (k === 'coffee') return 0;
  return START[k] + (sh ? 1 : 0);
}

function shardPulse(s: SceneState, m: number): number {
  const fx = s.get(scene.shardFx);
  const shard = s.get(scene.optShard);
  let v = 0;
  if (fx > 0 && fx < 1) v = Math.max(v, bump(stag(fx, m, 3, 1.5)));
  if (shard > 0 && s.get(scene.hashBox) <= 0) v = Math.max(v, 0.35 * smooth(shard));
  return v;
}

function Pages({ s, pagesP, rank, ans, back, best, machO }: { s: SceneState; pagesP: number; rank: number; ans: number; back: number; best: number; machO: number }) {
  if (pagesP <= 0 || machO <= 0.003) return null;
  const t = s.get(scene.life);
  const items: JSX.Element[] = [];
  const N = 5;
  for (let i = 0; i < N; i++) {
    const show = stag(pagesP, i, N, 3);
    if (show <= 0) continue;
    // a scatter above the machinery, then a ranked row, best first
    const sx = 1000 + ((i * 73) % 210);
    const sy = 110 + ((i * 47) % 120);
    const rx = 1012 + i * 44;
    const x = lerp(sx, rx, rank);
    const y = lerp(lerp(MACH.y + 40, sy, show), WORK_Y, rank);
    const rot = lerp(((i * 37) % 30) - 15, 0, rank);
    const top3 = i < 3;
    // the top three become answer cards in a stack; the others stay grey outside and never enter
    if (top3 && ans > 0) {
      const ax = lerp(x, 1100 - (2 - i) * 10, ans);
      const ay = lerp(y, ANS_Y - (2 - i) * 10, ans);
      const w = lerp(34, 190, ans);
      const h = lerp(46, 130, ans);
      const o = i === 0 ? 1 - smooth(win(back, 0, 0.05)) : 1 - smooth(win(back, 0, 0.5));
      if (o <= 0.003) continue;
      items.push(<AnswerCard key={i} uid={UID} x={ax} y={ay} w={w} h={h} opacity={o * machO} />);
      continue;
    }
    const bob = Math.sin(t * 2 + i) * 3 * (1 - rank);
    const grey = !top3 && ans > 0 ? ans : 0;
    const gx = lerp(x, 1090 + (i - 3) * 50, grey);
    const gy = lerp(y + bob, 100, grey);
    items.push(
      <g key={i} transform={`translate(${gx},${gy}) rotate(${rot})`} opacity={show * machO * (1 - 0.45 * grey)}>
        <rect x={-19} y={-26} width={38} height={52} rx={4} fill={grey > 0 ? '#8d8a84' : '#e8e3d6'} stroke="#2b2b31" strokeWidth={1.5} />
        {rank > 0.05 && (
          <text x={0} y={2} fontSize={22} fontFamily={ui} fontWeight={800} fill={i === 0 && best > 0 ? GREEN : '#444'} textAnchor="middle" dominantBaseline="central" opacity={rank}>
            {i + 1}
          </text>
        )}
      </g>,
    );
  }
  const tl = s.get(scene.titleLbl);
  const sl = s.get(scene.snipLbl);
  return (
    <g>
      {items}
      <Label x={1100} y={WORK_Y - 62} size={26} color={GREEN_LIT} opacity={best * (1 - ans)}>
        ranked, best first
      </Label>
      <Label x={990} y={ANS_Y - 26} size={26} anchor="end" opacity={tl * machO}>
        title →
      </Label>
      <Label x={990} y={ANS_Y + 10} size={26} anchor="end" color={MUTED} opacity={sl * machO}>
        snippet →
      </Label>
    </g>
  );
}

function Photograph({ s, phIn, phOut, stale }: { s: SceneState; phIn: number; phOut: number; stale: number }) {
  // lifted out of slot 1, it grows into a photograph on the left
  const x0 = slotCX(entrySlot(s, 'weather'));
  const x = lerp(lerp(x0, 150, phIn), x0, phOut);
  const y = lerp(SLOT_Y, SLOT_Y + 5, phIn);
  const sc = lerp(lerp(0.5, 0.88, phIn), 0.5, phOut);
  const o = (1 - smooth(win(phOut, 0, 0.5))) * smooth(win(phIn, 0, 0.5));
  const W = 210;
  const H = 260;
  const st = stale > 1 ? 2 - stale : stale;
  return (
    <g transform={`translate(${x},${y}) scale(${sc}) rotate(${-4 * phIn * (1 - phOut)})`} opacity={o}>
      {st > 0 && <CardGlow x={0} y={0} w={W} h={H} color={RED} opacity={st} />}
      <rect x={-W / 2 + 4} y={-H / 2 + 8} width={W} height={H} rx={8} fill="#000" opacity={0.4} />
      <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={8} fill="#f7f4ec" />
      <rect x={-W / 2 + 12} y={-H / 2 + 12} width={W - 24} height={H - 50} rx={4} fill={`url(#${UID}-cream)`} stroke="#c9bea5" strokeWidth={1.5} />
      <rect x={-W / 2 + 12} y={-H / 2 + 12} width={W - 24} height={58} rx={4} fill={`url(#${UID}-slate)`} />
      <text x={0} y={-H / 2 + 28} fontSize={23} fontFamily={ui} fontWeight={600} fill="#fff" textAnchor="middle" dominantBaseline="central">
        <tspan x={0} dy={0}>
          weather in
        </tspan>
        <tspan x={0} dy={24}>
          new york
        </tspan>
      </text>
      <ResultRows
        x={-W / 2 + 18}
        y={-H / 2}
        w={W - 40}
        rows={[
          { rank: '1', title: 0.8, y: 100, o: 1 },
          { rank: '2', title: 0.65, y: 142, o: 1 },
          { rank: '3', title: 0.72, y: 184, o: 1 },
        ]}
      />
      {/* the folded corner mark: when it was taken */}
      <path d={`M${W / 2 - 34},${-H / 2} L${W / 2},${-H / 2} L${W / 2},${-H / 2 + 34} Z`} fill={HEAT} opacity={0.9} />
      <text x={0} y={H / 2 - 20} fontSize={22} fontFamily={ui} fontWeight={700} fill={PAPER_INK} textAnchor="middle" dominantBaseline="central">
        cached copy
      </text>
      <Stamp x={0} y={-H / 2 - 62} word="STALE" color={RED_LIT} size={50} u={clamp01(stale)} rotate={-6} />
    </g>
  );
}

function Tower({ s }: { s: SceneState }) {
  const tw = s.get(scene.tower);
  if (tw <= 0) return null;
  const grow = smooth(clamp01(tw));
  const o = tw > 1 ? 1 - smooth(tw - 1) : 1;
  const t = s.get(scene.life);
  const n = Math.floor(grow * 30);
  const scroll = (t * 20) % 18;
  const bars: JSX.Element[] = [];
  for (let i = 0; i < n; i++) {
    const y = TOWER_BASE - 14 - i * 18 - (grow >= 1 ? scroll : 0);
    if (y < -20) break;
    bars.push(
      <g key={i}>
        <rect x={TOWER_X - TOWER_W / 2} y={y} width={TOWER_W} height={14} rx={4} fill="#e9dfc8" />
        <rect x={TOWER_X - TOWER_W / 2} y={y} width={TOWER_W * (50 / 270)} height={14} rx={4} fill={SLATE} />
      </g>,
    );
  }
  return (
    <g opacity={o}>
      {bars}
      {grow > 0.5 && (
        <g opacity={smooth(win(grow, 0.5, 1))}>
          <rect x={TOWER_X - 110} y={240} width={220} height={110} rx={14} fill="#0d1420" opacity={0.92} stroke={HEAT} strokeWidth={2} />
          <Label x={TOWER_X} y={280} size={48} weight={800} color={HEAT}>
            2.7 TB
          </Label>
          <Label x={TOWER_X} y={325} size={22} color={TEXT}>
            a month, all unique
          </Label>
        </g>
      )}
    </g>
  );
}

function Options({ s }: { s: SceneState }) {
  const own = s.get(scene.optOwn);
  const copy = s.get(scene.optCopy);
  const shard = s.get(scene.optShard);
  const rep = s.get(scene.repeat);
  const hashO = s.get(scene.hashBox);
  if (own <= 0) return null;
  const y = M_Y + M_H + 40;
  const ownO = smooth(own) * (1 - smooth(copy));
  const copyO = smooth(copy) * (1 - smooth(shard));
  const shardO = smooth(shard) * (1 - smooth(hashO));
  // the repeat query for B: it reaches machine 2, but B is cached on machines 1 and 3
  const rx = lerp(640, M_WIDE[1].x + 170, smooth(win(rep, 0, 0.5)));
  const ry = lerp(-40, 90, smooth(win(rep, 0, 0.5)));
  return (
    <g>
      {rep > 0 && ownO > 0.003 && (
        <g opacity={ownO}>
          <QueryCard uid={UID} x={rx} y={ry} w={150} h={60} text="B again" size={26} />
          {rep > 0.5 && <line x1={M_WIDE[1].x + 170} y1={122} x2={M_WIDE[1].x + 170} y2={M_Y - 6} stroke={RED_LIT} strokeWidth={4} strokeDasharray="8 6" opacity={smooth(win(rep, 0.5, 0.8))} />}
          <Stamp x={M_WIDE[1].x + 350} y={90} word="MISS" color={RED_LIT} size={48} u={clamp01((rep - 0.75) * 4)} />
        </g>
      )}
      <Label x={640} y={y} size={30} color={RED_LIT} opacity={ownO}>
        own cache: low hit rate is likely
      </Label>
      <Label x={640} y={y} size={30} color={HEAT} opacity={copyO}>
        full copy: memory paid many times
      </Label>
      <g opacity={shardO}>
        <Label x={640} y={y} size={30} color={GREEN_LIT}>
          sharded: likely the best option
        </Label>
        <Check x={390} y={y} s={1.1} />
      </g>
      <Label x={1210} y={112} size={22} color={MUTED} anchor="end" opacity={smooth(own)}>
        made-up entries
      </Label>
    </g>
  );
}

function Routing({ s, route, mr }: { s: SceneState; route: number; mr: { x: number; y: number; w: number; h: number }[] }) {
  if (route <= 0 || s.get(scene.hashBox) <= 0) return null;
  // three made-up queries, one after another; each is sent to exactly one machine
  const plan = [
    { q: 'query D', m: 0 },
    { q: 'query B', m: 1 },
    { q: 'query F', m: 2 },
  ];
  const out: JSX.Element[] = [];
  plan.forEach((p, i) => {
    const u = clamp01(route - i);
    if (u <= 0) return;
    const fade = i < 2 ? 1 - smooth(clamp01(route - i - 1) * 3) : 1 - smooth(win(s.get(scene.tagParse), 0, 1));
    const inn = smooth(win(u, 0, 0.35));
    const beam = smooth(win(u, 0.35, 0.7));
    const r = mr[p.m];
    const tx = r.x + r.w / 2;
    if (fade <= 0.003) return;
    out.push(
      <g key={i} opacity={fade}>
        <QueryCard uid={UID} x={lerp(120, 330, inn)} y={90} w={170} h={58} text={p.q} size={26} opacity={inn} />
        {beam > 0 && (
          <path d={`M640,122 C640,190 ${tx},150 ${tx},${M_Y + 44}`} fill="none" stroke={SLATE_LIT} strokeWidth={6} pathLength={1} strokeDasharray={`${beam} 1`} opacity={0.9} />
        )}
        {beam > 0.95 && <Glow x={tx} y={M_Y + M_H / 2} r={200} color={SLATE_LIT} opacity={bump(win(u, 0.7, 1))} />}
      </g>,
    );
  });
  return (
    <g>
      {out}
      <Label x={330} y={137} size={22} color={MUTED} opacity={clamp01(route * 2) * (1 - smooth(win(s.get(scene.tagParse), 0, 1)))}>
        made-up routing
      </Label>
    </g>
  );
}

const PILLS = (() => {
  const texts = ['parse to a key', 'serve from memory', 'cache aside', 'expire, evict, shard'];
  const ws = texts.map((t) => textWidth(t, 24) + 40);
  const gap = 22;
  const total = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1);
  let at = 640 - total / 2;
  return ws.map((w) => {
    const x = at + w / 2;
    at += w + gap;
    return { x, w };
  });
})();

function Summary({ s, mr }: { s: SceneState; mr: { x: number; y: number; w: number; h: number }[] }) {
  const tags = [
    { u: s.get(scene.tagParse), text: 'parse to a key', color: HEAT, x: PILLS[0].x, w: PILLS[0].w },
    { u: s.get(scene.tagServe), text: 'serve from memory', color: GREEN_LIT, x: PILLS[1].x, w: PILLS[1].w },
    { u: s.get(scene.tagAside), text: 'cache aside', color: SLATE_LIT, x: PILLS[2].x, w: PILLS[2].w },
    { u: s.get(scene.tagExpire), text: 'expire, evict, shard', color: RED_LIT, x: PILLS[3].x, w: PILLS[3].w },
  ];
  const t = s.get(scene.life);
  const serve = s.get(scene.tagServe);
  const aside = s.get(scene.tagAside);
  const expire = s.get(scene.tagExpire);
  const y = M_Y + M_H + 48;
  const r0 = mr[0];
  const r1 = mr[1];
  const r2 = mr[2];
  return (
    <g>
      {tags.map((g, i) =>
        g.u > 0 ? (
          <g key={i} opacity={clamp01(g.u * 2)}>
            <rect x={g.x - g.w / 2} y={y - 22} width={g.w} height={44} rx={22} fill="#0f1826" stroke={g.color} strokeWidth={2.5} />
            <Label x={g.x} y={y + 1} size={24} color={g.color}>
              {g.text}
            </Label>
          </g>
        ) : null,
      )}
      {/* serve from memory: a green hit on machine 1 */}
      {serve > 0 && serve < 1 && <Glow x={r0.x + r0.w / 2} y={r0.y + r0.h / 2} r={200} color={GREEN} opacity={bump(serve)} />}
      {serve > 0 && <Stamp x={r0.x + r0.w / 2} y={r0.y - 2} word="HIT" color={GREEN_LIT} size={36} u={clamp01(serve * 1.5)} opacity={1 - smooth(win(aside, 0, 0.3))} />}
      {/* cache aside: a new card loops in from the right into machine 2's empty slot */}
      {aside > 0 && (
        <AnswerCard uid={UID} x={lerp(1280, r1.x + 54 + 2 * 84 + (r1.w - 270) / 2, smooth(aside))} y={lerp(80, r1.y + r1.h / 2 + 10, smooth(aside)) - 80 * bump(aside)} w={84} h={120} title={1} snippet={1} glow={GREEN} glowOpacity={bump(aside)} />
      )}
      {/* expire: a clock drains on machine 3's first card */}
      {expire > 0 && (
        <ClockRing x={r2.x + 54 + (r2.w - 270) / 2} y={r2.y + 30} r={16} left={Math.max(0, 1 - expire * 1.1 - 0 * t)} color={expire >= 0.9 ? RED_LIT : HEAT} opacity={clamp01(expire * 3)} width={5} />
      )}
    </g>
  );
}

export const vizScene = () => scene;
