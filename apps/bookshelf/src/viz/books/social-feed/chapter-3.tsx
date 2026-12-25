// The Social Feed, chapter 3: the read path. A hundred thousand refreshes a second; building each feed on demand is
// the same work redone a hundred thousand times a second. Instead the cached list of ids is grabbed in one lookup, two
// batched lookups fill in text and names, and the skeleton becomes the feed on the phone.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  BAD,
  CacheSlab,
  CastDefs,
  Chip,
  Cylinder,
  DIM,
  FOLLOWER,
  FeedStrip,
  Follower,
  GOOD,
  INK,
  Label,
  Phone,
  SQL_HI,
  Service,
  Tag,
  Tile,
  TWEET,
  TWEET_HI,
  clamp,
  lerp,
  mix,
  span,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'social-feed-3';

// made-up feed: the newest first; 987 by 123 is chapter one's "hello world!"
const FEED = [
  { id: '987', uid: '123', name: '@ana', text: 'hello world!' },
  { id: '981', uid: '456', name: '@ben', text: 'ship it today' },
  { id: '976', uid: '789', name: '@chen', text: 'coffee first' },
  { id: '970', uid: '456', name: '@ben', text: 'tests are green' },
  { id: '964', uid: '321', name: '@dev', text: 'new blog post' },
];
const LIST = { x: 470, y: 128, w: 460, sh: 54, step: 66 };
const FS = 24;
const LIST_CX = LIST.x + LIST.w / 2;
const LIST_CY = LIST.y + (FEED.length * LIST.step - 6) / 2;
const ACCOUNTS = [
  { name: '@ana', x: 670, y: 165 },
  { name: '@ben', x: 930, y: 165 },
  { name: '@chen', x: 670, y: 420 },
  { name: '@dev', x: 930, y: 420 },
];
const HEAP = { x: 800, y: 292 };
const rand = mulberry32(3);
/** three recent tweets from each account, with a time; sorted, they interleave */
const PILE = ACCOUNTS.flatMap((a, ai) =>
  [0, 1, 2].map((k) => ({ ai, time: rand() * 10 + k * 0.01, dx: (rand() - 0.5) * 150, dy: (rand() - 0.5) * 110, rot: (rand() - 0.5) * 50 })),
);
const ORDER = PILE.map((p, i) => ({ i, t: p.time }))
  .sort((a, b) => b.t - a.t)
  .map((o, rank) => ({ ...o, rank }));
const rankOf = (i: number) => ORDER.find((o) => o.i === i)?.rank ?? 0;
const PHONES = Array.from({ length: 96 }, (_, i) => {
  const c = i % 16;
  const r = Math.floor(i / 16);
  return { x: 440 + c * 50 + (rand() - 0.5) * 14, y: 80 + r * 44 + (rand() - 0.5) * 10, ph: rand() * 6.28 };
});
const TOWER_X = 860;
const N_BLOCKS = 12;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, T, { at: 0, dur: T, ease: ease.linear });
  const ch = (name: string, at: number, dur = 0.6, e = ease.enter) => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur, ease: e });
    return c;
  };
  const out = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.enter });

  // L0: pull to refresh, with everyone else
  const phoneIn = ch('phoneIn', 0, 0.6);
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(0, 'pull') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(pull, 0, { at: voice.after(0, 'refresh') + 0.5, dur: 0.6, ease: ease.move });
  const pullName = ch('pullName', voice.on(0, 'pull') - 0.05, 0.5);
  out(pullName, voice.at(1), 0.5);
  const slide = ch('slide', voice.on(0, 'design assumes') - 0.1, 1.0, ease.move);
  const crowd = ch('crowd', voice.on(0, 'design assumes') - 0.05, 1.3, ease.linear);
  const assume = ch('assume', voice.on(0, 'design assumes') - 0.05, 0.5);
  out(crowd, voice.at(1), 0.6);
  const k100 = ch('k100', voice.on(0, 'hundred thousand') - 0.05, 0.5, ease.pop);
  const corner = ch('corner', voice.at(1), 1.0, ease.move);
  // L1: the naive build
  const shrink = ch('shrink', voice.at(1), 1.0, ease.move);
  const accounts = ch('accounts', voice.on(1, 'naive') - 0.05, 0.6);
  const query = ch('query', voice.on(1, 'query') - 0.05, 0.9, ease.draw);
  const collect = ch('collect', voice.on(1, 'collect') - 0.05, 1.1, ease.move);
  const sort = ch('sort', voice.on(1, 'merge') - 0.05, 1.0, ease.move);
  // L2: again and again
  const fold = ch('fold', voice.at(2) - 0.05, 0.8, ease.move);
  const blocks = ch('blocks', voice.on(2, 'every') - 0.05, voice.on(2, 'reads') - voice.on(2, 'every'), ease.linear);
  const mid = ch('mid', voice.on(2, 'hundred thousand') - 0.1, 0.9, ease.move);
  const sameWork = ch('sameWork', voice.on(2, 'same work') - 0.05, 0.5);
  const lean = ch('lean', voice.on(2, 'reads') - 0.2, 2.2, (u) => u * u);
  const redden = ch('redden', voice.on(2, 'times') - 0.05, 0.8);
  // the tower of repeated builds simply leaves when the skeleton is about to rise; nothing says it collapses
  const buckle = ch('buckle', voice.at(3) - 0.05, 0.7);
  const k100Out = ch('k100Out', voice.at(3), 0.5);
  // L3: the skeleton already exists
  const slab = ch('slab', voice.on(3, 'skeleton') - 0.3, 0.6);
  const rise = ch('rise', voice.on(3, 'skeleton') - 0.05, 1.4, ease.linear);
  const built = ch('built', voice.on(3, 'built') - 0.05, 1.2, ease.linear);
  const cacheName = ch('cacheName', voice.on(3, 'memory cache') - 0.1, 0.5);
  const idsName = ch('idsName', voice.on(3, 'list of tweet ids') - 0.05, 0.6);
  // L4: one lookup
  const readApi = ch('readApi', voice.on(4, 'read service') - 0.05, 0.5, ease.pop);
  const tlSvc = ch('tlSvc', voice.on(4, 'timeline service') - 0.05, 0.5, ease.pop);
  const hop1 = ch('hop1', voice.on(4, 'read service'), 0.6, ease.move);
  const hop2 = ch('hop2', voice.on(4, 'timeline service'), 0.6, ease.move);
  const grab = ch('grab', voice.on(4, 'grabs') - 0.05, 0.6, ease.move);
  const o1 = ch('o1', voice.on(4, 'one constant') - 0.05, 0.5, ease.pop);
  const ex = ch('ex', voice.on(4, 'no matter') - 0.05, 1.2, ease.linear);
  const rightOut = ch('rightOut', voice.at(5) - 0.05, 0.5);
  const rsOut = ch('rsOut', voice.on(4, 'no matter') - 0.05, 0.5);
  // L5: two batched lookups
  const empty = ch('empty', voice.on(5, 'not tweets') - 0.05, 0.8, ease.linear);
  const tweetInfo = ch('tweetInfo', voice.on(5, 'One batched') - 0.05, 0.5, ease.pop);
  const ask1 = ch('ask1', voice.on(5, 'One batched'), 1.4, ease.linear);
  const texts = ch('texts', voice.on(5, 'tweet ids for text') - 0.05, 0.7, ease.linear);
  const userInfo = ch('userInfo', voice.on(5, 'another') - 0.05, 0.5, ease.pop);
  const ask2 = ch('ask2', voice.on(5, 'another'), 1.0, ease.linear);
  const names = ch('names', voice.on(5, 'names') - 0.05, 0.6, ease.linear);
  const wrap = ch('wrap', voice.on(5, 'skeleton becomes') - 0.05, 1.2, ease.move);
  const madeUp = ch('madeUp', voice.on(5, 'tweet ids for text') - 0.05, 0.5);
  // L6: the trade, closed
  const aside = ch('aside', voice.at(6) - 0.05, 1.1, ease.move);
  const axes = ch('axes', voice.on(6, 'writes') - 0.05, 0.6);
  const wline = ch('wline', voice.on(6, 'linear') - 0.05, 1.1, ease.draw);
  const rline = ch('rline', voice.on(6, 'lookup') - 0.05, 1.0, ease.draw);
  const tiles = ch('tiles', voice.on(6, 'reads outnumber') - 0.05, 0.6);
  const count = tl.channel('count', 0);
  tl.tween(count, 17, { at: voice.on(6, 'seventeen') - 0.05, dur: 0.6, ease: ease.linear });
  const chartOut = ch('chartOut', voice.at(7) - 0.05, 0.6);
  // L7: lean
  const back = ch('back', voice.at(7) - 0.05, 1.1, ease.move);
  const cap = ch('cap', voice.on(7, 'few hundred') - 0.05, 1.2, ease.move);
  const quiet = ch('quiet', voice.on(7, 'active users') - 0.05, 0.6);
  const month = ch('month', voice.on(7, 'Go quiet') - 0.05, 1.5, ease.linear);
  const drop = ch('drop', voice.on(7, 'month') + 0.2, 0.7, ease.linear);
  const rebuild = ch('rebuild', voice.on(7, 'rebuilt') - 0.05, 1.3, ease.linear);

  return {
    tl, clock, phoneIn, pull, pullName, slide, crowd, k100, corner, shrink, accounts, query, collect, sort, fold, blocks, mid, sameWork,
    lean, buckle, redden, assume, k100Out, slab, rise, built, cacheName, idsName, readApi, tlSvc, hop1, hop2, grab, o1, ex, rightOut, rsOut,
    empty, tweetInfo, ask1, texts, userInfo, ask2, names, wrap, madeUp, aside, axes, wline, rline, tiles, count,
    chartOut, back, cap, quiet, month, drop, rebuild,
  };
}
const scene = buildScene();

function MiniCard({ x, y, rot = 0, w = 120, h = 24, opacity = 1, color = TWEET }: { x: number; y: number; rot?: number; w?: number; h?: number; opacity?: number; color?: string }) {
  if (opacity < 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={color} stroke={TWEET_HI} strokeWidth={1.5} />
      <circle cx={-w / 2 + 12} cy={0} r={5} fill="#cdb3f5" />
      <rect x={-w / 2 + 24} y={-2.5} width={w * 0.55} height={5} rx={2.5} fill="#cdb3f5" opacity={0.6} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const t = v(scene.clock);

  // the phone: big alone, then at the left; later it wraps the list, steps aside, and comes back
  const shrink = v(scene.shrink);
  const wrap = v(scene.wrap);
  const aside = v(scene.aside);
  const back = v(scene.back);
  const slide = v(scene.slide);
  const phone0 = { x: lerp(lerp(640, 250, slide), 140, shrink), y: 300, w: lerp(310, 200, shrink), h: lerp(520, 400, shrink) };
  const wrapped = { x: LIST_CX, y: LIST_CY + 8, w: LIST.w + 50, h: FEED.length * LIST.step + 120 };
  // the list group (list + phone around it) as one transform once it is a feed
  const groupK = lerp(lerp(1, 0.5, aside), 0.86, back);
  const groupX = lerp(lerp(LIST_CX, 230, aside), 480, back);
  const groupY = lerp(LIST_CY, 300, aside);
  const small = groupK < 0.84;
  const pull = v(scene.pull);

  const crowd = v(scene.crowd);
  const k100 = v(scene.k100);
  const corner = v(scene.corner);
  const mid = v(scene.mid);
  const k100Op = k100 * (1 - v(scene.k100Out));

  // the naive build
  const accounts = v(scene.accounts) * (1 - v(scene.fold));
  const query = v(scene.query);
  const collect = v(scene.collect);
  const sort = v(scene.sort);
  const fold = v(scene.fold);
  const blocks = v(scene.blocks);
  const lean = v(scene.lean);
  const buckle = v(scene.buckle);
  const nBlocks = fold > 0 ? Math.min(N_BLOCKS, 1 + blocks * (N_BLOCKS - 1)) : 0;

  // the list
  const slab = v(scene.slab) * (1 - wrap);
  const rise = v(scene.rise);
  const built = v(scene.built);
  const texts = v(scene.texts);
  const names = v(scene.names);
  const empty = v(scene.empty);
  const grab = v(scene.grab);
  const cap = v(scene.cap);

  const phoneScreen = (px: number, py: number, pw: number, ph: number) => {
    const rows = [0, 1, 2, 3, 4];
    return (
      <g>
        {pull > 0.01 && (
          <g opacity={pull}>
            <circle cx={px} cy={py - ph / 2 + 60} r={14} fill="none" stroke={DIM} strokeWidth={3} strokeOpacity={0.3} />
            <path d={`M${px},${py - ph / 2 + 46} a14,14 0 0 1 14,14`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" transform={`rotate(${t * 360},${px},${py - ph / 2 + 60})`} />
          </g>
        )}
        {rows.map((r) => (
          <g key={r} transform={`translate(0,${pull * 46})`}>
            <rect x={px - pw / 2 + 22} y={py - ph / 2 + 50 + r * (ph - 90) / 5} width={pw - 44} height={(ph - 90) / 5 - 12} rx={8} fill="#1d2030" stroke="#3a4058" />
            <circle cx={px - pw / 2 + 42} cy={py - ph / 2 + 50 + r * (ph - 90) / 5 + ((ph - 90) / 5 - 12) / 2} r={8} fill="#3a4058" />
          </g>
        ))}
      </g>
    );
  };

  const listStrips = (k: number, pressed: number) =>
    FEED.map((f, i) => {
      const y = LIST.y + i * LIST.step;
      const up = stag(rise, FEED.length - 1 - i, FEED.length, 0.45);
      const flash = built > 0 && built < 1 ? Math.max(0, 1 - Math.abs(built * (FEED.length + 2) - i - 1)) : 0;
      // the lean cap: entries past the bottom fall away
      const shiftDown = cap * 2 * LIST.step;
      const yy = y + shiftDown + (1 - up) * 120;
      const bottom = LIST.y + FEED.length * LIST.step;
      const fall = clamp((yy + LIST.sh - bottom - 2) / (LIST.sh * 0.6));
      return (
        <FeedStrip
          key={f.id}
          x={LIST.x}
          y={yy + fall * fall * 30}
          w={LIST.w}
          h={LIST.sh}
          {...f}
          nameFill={stag(names, i, FEED.length, 0.5)}
          textFill={stag(texts, i, FEED.length, 0.5)}
          fresh={Math.max(flash, 0.6 * pressed)}
          opacity={up * (1 - fall) * (1 - 0.35 * Math.sin(Math.PI * empty) * (1 - texts))}
          bars={k < 0.84}
          fs={FS}
        />
      );
    });
  // two newer entries that push in from the top when the list is capped
  const newer = [
    { id: '993', uid: '321', name: '@dev', text: 'good morning' },
    { id: '990', uid: '456', name: '@ben', text: 'on my way' },
  ];

  return (
    <g>
      <CastDefs id={ID} />

      {/* ── L0: everyone refreshing ── */}
      {crowd > 0.01 &&
        PHONES.map((p, i) => {
          const u = clamp(crowd * 1.6 - (p.x - 440) / 800);
          if (u <= 0) return null;
          const lit = 0.5 + 0.5 * Math.sin(t * 3 + p.ph);
          return (
            <g key={i} opacity={u * 0.85}>
              <rect x={p.x - 11} y={p.y - 19} width={22} height={38} rx={5} fill="#1d2130" stroke="#7a8296" strokeWidth={1.5} />
              <rect x={p.x - 7} y={p.y - 13} width={14} height={4} rx={2} fill={FOLLOWER} opacity={0.3 + 0.5 * lit} />
              <rect x={p.x - 7} y={p.y - 5} width={14} height={4} rx={2} fill={FOLLOWER} opacity={0.25 + 0.4 * lit} />
            </g>
          );
        })}
      {/* 100,000 a second: big under the crowd, then in the corner, then beside the tower */}
      {k100Op > 0.01 &&
        (() => {
          const x = lerp(lerp(830, 1236, corner), 515, mid);
          const y = lerp(lerp(440, 66, corner), 300, mid);
          const size = lerp(lerp(104, 44, corner), 76, mid);
          const anchor = corner > 0.5 && mid < 0.5 ? 'end' : 'middle';
          return (
            <g opacity={k100Op}>
              <Label x={x} y={y} size={size} weight={800} anchor={anchor}>
                {mid > 0.5 ? '× 100,000' : '100,000'}
              </Label>
              <Label
                x={x}
                y={y + lerp(lerp(44, 34, corner), 40, mid)}
                text={mid > 0.5 ? 'every second' : 'reads a second'}
                size={lerp(lerp(32, 24, corner), 30, mid)}
                color={FOLLOWER}
                anchor={anchor}
              />
              <Tag x={x} y={y + 92} text="the design's assumption" anchor={anchor} opacity={v(scene.assume) * (1 - corner)} />
            </g>
          );
        })()}
      <Label x={515} y={400} text="the same work, again" size={30} weight={700} color={INK} opacity={v(scene.sameWork) * (1 - buckle)} />

      {/* ── L1: build on demand ── */}
      {accounts > 0.01 &&
        ACCOUNTS.map((a, i) => {
          const q = clamp(query * 1.6 - i * 0.2);
          return (
            <g key={a.name} opacity={accounts}>
              {q > 0 && <line x1={phone0.x + phone0.w / 2 - 6} y1={300} x2={lerp(phone0.x + phone0.w / 2, a.x - 30, q)} y2={lerp(300, a.y, q)} stroke={FOLLOWER} strokeWidth={2.5} strokeOpacity={0.6 * (1 - collect * 0.6)} strokeDasharray="6 6" />}
              <Follower x={a.x} y={a.y} r={24} lit={0.6 + 0.4 * q} />
              <Label x={a.x} y={a.y + 58} text={a.name} size={26} weight={700} color={FOLLOWER} />
            </g>
          );
        })}
      <Tag x={800} y={78} text="a sketch · made-up names" opacity={accounts * (1 - corner * 0) * v(scene.accounts)} />
      {collect > 0.01 &&
        fold < 1 &&
        PILE.map((p, i) => {
          const a = ACCOUNTS[p.ai];
          const c = stag(collect, i, PILE.length, 0.35);
          const e = ease.move(c);
          const r = rankOf(i);
          const hx = HEAP.x + p.dx;
          const hy = HEAP.y + p.dy;
          const sx = HEAP.x;
          const sy = HEAP.y + (r - (PILE.length - 1) / 2) * 27;
          const x = lerp(lerp(a.x, hx, e), sx, sort);
          const y = lerp(lerp(a.y, hy, e), sy, sort);
          // folding into the first block of the tower
          const fx = lerp(x, TOWER_X - 100 + (r + 0.5) * (200 / PILE.length), fold);
          const fy = lerp(y, 482, fold);
          return <MiniCard key={i} x={fx} y={fy} rot={lerp(p.rot * e, 90, fold) * (1 - sort) + 90 * fold * sort} w={lerp(120, 30, fold)} h={lerp(24, 10, fold)} opacity={c} />;
        })}

      {/* ── L2: the tower of identical builds ── */}
      {nBlocks > 0 &&
        buckle < 1 &&
        Array.from({ length: Math.ceil(nBlocks) }, (_, j) => {
          const appear = clamp(nBlocks - j);
          const h = j / (N_BLOCKS - 1);
          const dx = lean * 70 * h * h + buckle * buckle * 0;
          const rot = lean * 9 * h;
          const red = v(scene.redden);
          const x = TOWER_X + dx;
          const y = 482 - j * 38;
          const col = mix(TWEET, BAD, clamp(red + lean * 0.4));
          return (
            <g key={j} transform={`translate(${x},${y}) rotate(${rot})`} opacity={appear * (1 - buckle)}>
              <rect x={-104} y={-16} width={208} height={32} rx={8} fill={col} fillOpacity={0.35} stroke={mix(TWEET_HI, BAD, clamp(red + lean * 0.6))} strokeWidth={2} />
              {Array.from({ length: 12 }, (_, k) => (
                <rect key={k} x={-96 + k * 16} y={-10} width={10} height={20} rx={3} fill={mix(TWEET_HI, BAD, red)} opacity={0.75} />
              ))}
            </g>
          );
        })}
      <Label x={TOWER_X} y={536} text="build on demand" size={26} weight={700} color={TWEET_HI} opacity={clamp(fold * 2) * (1 - buckle) * (nBlocks > 0 ? 1 : 0)} />

      {/* ── the home timeline list, in the memory cache ── */}
      <CacheSlab id={ID} x={LIST.x - 22} y={LIST.y - 30} w={LIST.w + 44} h={FEED.length * LIST.step + 50} opacity={slab * (1 - aside)} label={v(scene.cacheName) > 0.01 ? 'memory cache' : ''} />
      <Label x={LIST_CX} y={64} text="your list of tweet ids" size={30} weight={800} color={AMBER_HI} opacity={v(scene.idsName) * (1 - v(scene.readApi))} />
      {grab > 0.01 && (
        <rect x={LIST.x - 10} y={LIST.y - 10} width={LIST.w + 20} height={FEED.length * LIST.step + 14} rx={14} fill="none" stroke={GOOD} strokeWidth={4} opacity={grab * (1 - v(scene.rightOut))} />
      )}
      <g transform={`translate(${groupX},${groupY}) scale(${groupK}) translate(${-LIST_CX},${-LIST_CY})`}>
        {/* the phone that wraps the list once it is a feed */}
        {wrap > 0.01 && (
          <Phone id={ID} x={wrapped.x} y={wrapped.y} w={wrapped.w} h={wrapped.h} opacity={wrap * (1 - v(scene.chartOut) * 0)} />
        )}
        {listStrips(groupK, 0)}
        {cap > 0.01 &&
          newer.map((f, i) => {
            const y = LIST.y + (i - 2) * LIST.step + cap * 2 * LIST.step;
            const op = clamp(cap * 2 - (1 - i) * 0.5);
            return <FeedStrip key={f.id} x={LIST.x} y={y} w={LIST.w} h={LIST.sh} {...f} nameFill={1} textFill={1} fresh={0.6} opacity={op} bars={small} fs={FS} />;
          })}
      </g>
      {/* the phone on its own, before the list became a feed */}
      <Phone id={ID} x={phone0.x} y={phone0.y} w={phone0.w} h={phone0.h} opacity={v(scene.phoneIn) * (1 - wrap)}>
        {phoneScreen(phone0.x, phone0.y, phone0.w, phone0.h)}
      </Phone>
      <Label x={phone0.x} y={phone0.y + phone0.h / 2 + 40} text="pull to refresh" size={28} weight={700} opacity={v(scene.pullName)} />

      {/* labels for the skeleton */}
      {(() => {
        const o = v(scene.idsName) * (1 - v(scene.readApi));
        return (
          <g opacity={o}>
            <line x1={LIST.x + 70} y1={LIST.y - 4} x2={1000} y2={160} stroke={DIM} strokeWidth={1.5} opacity={0} />
            <Label x={960} y={170} text="tweet id · user id" size={26} weight={700} color={AMBER_HI} anchor="start" />
            <Label x={960} y={204} text="in the cache" size={22} color={DIM} anchor="start" />
            <Label x={960} y={300} text="text and names:" size={26} weight={700} anchor="start" />
            <Label x={960} y={334} text="empty" size={26} weight={700} color={DIM} anchor="start" />
          </g>
        );
      })()}

      {/* ── L4: read service → timeline service → the list, in one hop ── */}
      {(() => {
        const r = v(scene.readApi) * (1 - v(scene.rightOut));
        const tsv = v(scene.tlSvc) * (1 - wrap);
        const h1 = v(scene.hop1);
        const h2 = v(scene.hop2);
        const dot = (x: number, y: number) => <circle cx={x} cy={y} r={9} fill={GOOD} />;
        return (
          <g>
            <Service id={ID} x={340} y={185} w={170} h={64} name="Read API" nameSize={24} namePos="inside" opacity={r} />
            <Label x={340} y={136} text="the read service" size={22} color={DIM} opacity={r * (1 - v(scene.rsOut))} />
            <Service id={ID} x={345} y={395} w={200} h={64} name="Timeline Service" nameSize={22} namePos="inside" opacity={tsv} />
            {r > 0.01 && <line x1={240} y1={250} x2={300} y2={217} stroke={GOOD} strokeOpacity={0.5 * r} strokeWidth={2.5} />}
            {tsv > 0.01 && <line x1={340} y1={217} x2={340} y2={363} stroke={GOOD} strokeOpacity={0.5 * Math.min(tsv, r)} strokeWidth={2.5} />}
            {tsv > 0.01 && grab > 0 && <line x1={445} y1={395} x2={lerp(425, LIST.x - 10, grab)} y2={395} stroke={GOOD} strokeOpacity={0.9 * tsv} strokeWidth={4} />}
            {h1 > 0 && h1 < 1 && dot(lerp(240, 300, h1), lerp(250, 217, h1))}
            {h2 > 0 && h2 < 1 && dot(340, lerp(217, 363, h2))}
          </g>
        );
      })()}
      {(() => {
        const o = (1 - v(scene.rightOut));
        const o1 = v(scene.o1) * o;
        const e = v(scene.ex);
        return (
          <g>
            <Label x={1100} y={150} text="O(1)" size={76} weight={800} color={GOOD} opacity={o1} />
            <Label x={1100} y={190} text="constant time" size={24} weight={700} color={INK} opacity={o1} />
            <Label x={1100} y={272} size={26} weight={700} color={FOLLOWER} opacity={clamp(e * 3) * o}>
              follows 10
              <tspan x={1100} dy={34} fill={GOOD}>
                → 1 lookup
              </tspan>
            </Label>
            <Label x={1100} y={370} size={26} weight={700} color={FOLLOWER} opacity={clamp(e * 3 - 1) * o}>
              follows 2,000
              <tspan x={1100} dy={34} fill={GOOD}>
                → 1 lookup
              </tspan>
            </Label>
            <Label x={1100} y={466} size={24} weight={700} opacity={clamp(e * 3 - 2) * o}>
              the list lookup
              <tspan x={1100} dy={30}>
                doesn't grow
              </tspan>
            </Label>
          </g>
        );
      })()}

      {/* ── L5: two batched lookups ── */}
      {(() => {
        const ti = v(scene.tweetInfo) * (1 - wrap);
        const ui = v(scene.userInfo) * (1 - wrap);
        const a1 = v(scene.ask1);
        const a2 = v(scene.ask2);
        const bundle = (bx: number, by: number, a: number, op: number) =>
          FEED.map((_, i) => {
            const y = LIST.y + i * LIST.step + LIST.sh / 2;
            const x0 = LIST.x + LIST.w + 4;
            const ux = a < 0.5 ? a * 2 : 2 - a * 2;
            return (
              <g key={i} opacity={op}>
                <path d={`M${x0},${y} C${x0 + 60},${y} ${bx - 120},${by} ${bx - 130},${by}`} fill="none" stroke={TWEET_HI} strokeOpacity={0.35} strokeWidth={2} />
                {a > 0 && a < 1 && <circle cx={lerp(x0, bx - 130, ux)} cy={lerp(y, by, ux * ux)} r={5} fill={INK} />}
              </g>
            );
          });
        return (
          <g>
            {ti > 0.01 && bundle(1100, 175, a1, ti)}
            {ui > 0.01 && bundle(1100, 395, a2, ui)}
            <Service id={ID} x={1100} y={175} w={250} h={64} name="Tweet Info" nameSize={26} namePos="inside" opacity={ti} />
            <Label x={1100} y={236} text="tweet ids → text" size={24} color={DIM} opacity={ti} />
            <Service id={ID} x={1100} y={395} w={250} h={64} name="User Info" nameSize={26} namePos="inside" opacity={ui} />
            <Label x={1100} y={456} text="user ids → names" size={24} color={DIM} opacity={ui} />
            <Label x={1100} y={310} text="batched: many in one" size={22} color={INK} opacity={ti} />
          </g>
        );
      })()}
      <Tag x={LIST_CX} y={LIST.y + FEED.length * LIST.step + 50} text="made-up tweets" opacity={v(scene.madeUp) * (1 - wrap)} />

      {/* ── L6: the trade, as two curves and the 17 : 1 tiles ── */}
      {(() => {
        const o = v(scene.axes) * (1 - v(scene.chartOut));
        if (o < 0.01) return null;
        const O = { x: 500, y: 470 };
        const X1 = 890;
        const Y1 = 140;
        const wl = v(scene.wline);
        const rl = v(scene.rline);
        const px = (n: number) => O.x + (n / 2000) * (X1 - O.x);
        const py = (n: number) => O.y - (n / 2000) * (O.y - Y1);
        const tl = v(scene.tiles) * (1 - v(scene.chartOut));
        const count = v(scene.count);
        return (
          <g opacity={o}>
            <line x1={O.x} y1={O.y} x2={X1 + 10} y2={O.y} stroke="#8b93a8" strokeWidth={2.5} />
            <line x1={O.x} y1={O.y} x2={O.x} y2={Y1 - 20} stroke="#8b93a8" strokeWidth={2.5} />
            <Label x={(O.x + X1) / 2} y={O.y + 38} text="followers · people you follow" size={22} color={DIM} />
            <Label x={O.x - 12} y={Y1 - 4} text="work" size={22} color={DIM} anchor="end" />
            {wl > 0.01 && <line x1={O.x} y1={O.y} x2={lerp(O.x, px(2000), wl)} y2={lerp(O.y, py(2000), wl)} stroke={TWEET_HI} strokeWidth={5} strokeLinecap="round" />}
            {wl > 0.5 && (
              <g opacity={span(wl, 0.5, 1)}>
                <circle cx={px(1000)} cy={py(1000)} r={8} fill={TWEET_HI} />
                <Label x={px(1000) + 16} y={py(1000) + 30} text="1,000 → 1,000 inserts" size={22} color={INK} anchor="start" />
                <Label x={X1} y={Y1 - 22} text="write cost grows with followers" size={24} weight={700} color={TWEET_HI} anchor="end" />
              </g>
            )}
            {rl > 0.01 && <line x1={O.x} y1={O.y - 8} x2={lerp(O.x, X1, rl)} y2={O.y - 8} stroke={GOOD} strokeWidth={5} strokeLinecap="round" />}
            <Label x={X1} y={O.y - 22} text="read lookup doesn't grow" size={24} weight={700} color={GOOD} anchor="end" opacity={span(rl, 0.5, 1)} />
            {/* the tiles */}
            <g opacity={tl}>
              <Tile id={ID} x={1020} y={470 - 9} w={80} h={18} kind="write" />
              {Array.from({ length: 17 }, (_, i) => (
                <Tile key={i} id={ID} x={1150} y={470 - 9 - i * 21} w={80} h={18} kind="read" lit={count > i ? 1 : 0.45} />
              ))}
              <Label x={1020} y={430} weight={800} color={INK}>
                <tspan fontSize={48}>1</tspan>
                <tspan fontSize={24} dx={6} fill={TWEET_HI}>
                  write
                </tspan>
              </Label>
              <Label x={1150} y={100} weight={800} color={INK} opacity={clamp(count)}>
                <tspan fontSize={48}>{Math.min(17, Math.floor(count + 0.001))}</tspan>
                <tspan fontSize={24} dx={6} fill={FOLLOWER}>
                  reads
                </tspan>
              </Label>
            </g>
          </g>
        );
      })()}

      {/* ── L7: lean: a cap, active users only, rebuilt on return ── */}
      {cap > 0.01 &&
        (() => {
          const capY = 300 + 0.86 * (LIST.y + FEED.length * LIST.step - LIST_CY) + 2;
          return (
            <g opacity={cap}>
              <line x1={44} y1={capY} x2={735} y2={capY} stroke={AMBER_HI} strokeWidth={3} strokeDasharray="10 7" />
              <Label x={44} y={capY - 46} text="a few hundred" size={28} weight={800} color={AMBER_HI} anchor="start" />
              <Label x={44} y={capY - 14} text="per feed" size={24} color={INK} anchor="start" />
              <Tag x={44} y={capY - 96} text="only 5 drawn" anchor="start" />
            </g>
          );
        })()}
      {(() => {
        const q = v(scene.quiet);
        if (q < 0.01) return null;
        const m = v(scene.month);
        const d = v(scene.drop);
        const rb = v(scene.rebuild);
        const lx = 820;
        return (
          <g opacity={q}>
            <Follower x={lx + 25} y={110} r={16} lit={lerp(1, 0.15, m)} />
            <Label x={lx + 25} y={70} text={m > 0.5 ? 'quiet user' : 'active user'} size={24} weight={700} color={FOLLOWER} />
            {Array.from({ length: 30 }, (_, i) => {
              const c = i % 6;
              const r = Math.floor(i / 6);
              const gone = clamp(m * 30 - i);
              return <rect key={i} x={930 + c * 26} y={100 + r * 26} width={20} height={20} rx={4} fill={gone > 0 ? '#3a3f52' : 'none'} stroke="#8b93a8" strokeOpacity={0.6} strokeWidth={1.5} />;
            })}
            <Label x={1007} y={262} text="30 days quiet" size={24} weight={700} color={DIM} opacity={clamp(m * 2)} />
            {Array.from({ length: 7 }, (_, i) => {
              const y = 160 + i * 36;
              const gone = clamp(d * 9 - (6 - i));
              const back = clamp(rb * 9 - (6 - i));
              const op = back > 0 ? back : 1 - gone;
              return <rect key={i} x={lx} y={y} width={50} height={28} rx={6} fill={back > 0 ? TWEET : '#4a3a1c'} fillOpacity={back > 0 ? 0.7 : 1} stroke={back > 0 ? TWEET_HI : AMBER} strokeWidth={1.5} opacity={op * lerp(1, 0.55, m * (1 - rb))} />;
            })}
            <Label x={lx + 25} y={438} text="list dropped" size={26} weight={800} color="#fda4af" opacity={clamp(d * 2) * (1 - clamp(rb * 3))} />
            <Cylinder id={ID} x={1130} y={410} w={130} h={140} rows={3} opacity={clamp(rb * 4)} />
            <Label x={1130} y={322} text="SQL database" size={26} weight={700} color={SQL_HI} opacity={clamp(rb * 4)} />
            {rb > 0.01 && (
              <g opacity={clamp(rb * 3)}>
                <path d={`M1062,410 C990,410 960,300 ${lx + 70},291`} fill="none" stroke={SQL_HI} strokeWidth={3.5} strokeDasharray="8 6" />
                <path d={`M${lx + 58},290 l18,-10 l-2,20 Z`} fill={SQL_HI} />
              </g>
            )}
            <Label x={lx + 25} y={438} text="back after 30 days:" size={22} weight={700} color={INK} opacity={clamp(rb * 3 - 1)} />
            <Label x={lx + 25} y={466} text="could rebuild" size={26} weight={800} color={SQL_HI} opacity={clamp(rb * 3 - 1)} />
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
