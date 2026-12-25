// The Social Feed, chapter 2: the write path. The tweet leaves the phone, is stored once as a row in SQL, then the
// fan-out hub asks who follows the author and pushes the tweet's id onto the top of every active follower's home
// timeline in the memory cache. A zoom shows one entry is 17 bytes; the price is one insert per follower.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  BAD,
  CacheSlab,
  CastDefs,
  Chip,
  Cylinder,
  DIM,
  Eye,
  FOLLOWER,
  FONT,
  Follower,
  GOOD,
  Hub,
  INK,
  IdStrip,
  Label,
  MONO,
  Phone,
  SQL_HI,
  Service,
  Tag,
  TWEET,
  TWEET_HI,
  TweetCard,
  clamp,
  fmt,
  lerp,
  mix,
  span,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'social-feed-2';

// ── the wall: eight followers' home timelines in the memory cache; the last two are inactive ──
const N = 8;
const ACTIVE = 6;
const Y0 = 130;
const Y1 = 512;
const DOT_Y = 172;
const STRIP_TOP = 202;
const STEP = 33;
const SH = 28;
const ROWS = 9;
const GAPC = 14;
const rand = mulberry32(5);
const oldIds = Array.from({ length: N }, () => Array.from({ length: ROWS }, () => rand()));
const geom = (x0: number) => {
  const x1 = 1236;
  const colW = (x1 - x0 - 56 - (N - 1) * GAPC) / N;
  return { x0, x1, colW, colX: (i: number) => x0 + 28 + i * (colW + GAPC) };
};
const G4 = geom(700);
/** the strip the camera zooms into: the new id on top of the first list */
const FOCUS = { x: G4.colX(0), y: STRIP_TOP, w: G4.colW, h: SH };
const BIG = { x: 140, y: 170, w: 1000, h: 124 };
const CELL = [8, 8, 1].map((b) => (b / 17) * BIG.w);

const bez = (a: [number, number], c: [number, number], b: [number, number], u: number): [number, number] => [
  (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0],
  (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, T, { at: 0, dur: T, ease: ease.linear });
  const ch = (name: string, at: number, dur = 0.6, e = ease.enter, to = 1) => {
    const c = tl.channel(name, 0);
    tl.tween(c, to, { at, dur, ease: e });
    return c;
  };

  // L0: phone → web server → write API
  const phoneIn = ch('phoneIn', 0, 0.5);
  const lift = ch('lift', voice.on(0, 'hit') - 0.05, 0.6, ease.pop);
  const trip = tl.channel('trip', 0);
  tl.tween(trip, 1, { at: voice.on(0, 'web') - 0.1, dur: 0.75, ease: ease.move });
  tl.tween(trip, 2, { at: voice.on(0, 'write') - 0.1, dur: 0.75, ease: ease.move });
  const boxes = ch('boxes', voice.on(0, 'web') - 0.15, 0.5);
  const api = ch('api', voice.on(0, 'write') - 0.15, 0.5);
  // L1: stored once
  const p1 = ch('p1', voice.at(1), 1.2, ease.move);
  const cylIn = ch('cylIn', voice.on(1, 'the tweet') - 0.1, 0.7);
  const drop = ch('drop', voice.on(1, 'stored') - 0.05, 0.9, ease.move);
  const rowLit = ch('rowLit', voice.on(1, 'row') - 0.05, 0.5);
  const sqlName = ch('sqlName', voice.on(1, 'relational') - 0.05, 0.5);
  const ownTl = ch('ownTl', voice.on(1, 'your own') - 0.05, 0.6);
  tl.tween(ownTl, 0, { at: voice.at(2), dur: 0.5 });
  // L2: the hub
  const p2 = ch('p2', voice.at(2), 1.2, ease.move);
  const copy = ch('copy', voice.on(2, 'calls') - 0.05, 0.9, ease.move);
  const hubIn = ch('hubIn', voice.on(2, 'fan-out') - 0.15, 0.8, ease.pop);
  const col0 = ch('col0', voice.on(2, 'delivery') - 0.1, 0.8, ease.move);
  const sprout = ch('sprout', voice.on(2, 'every') - 0.05, 1.0, ease.draw);
  // L3: who follows?
  const ugs = ch('ugs', voice.on(3, 'user graph') - 0.1, 0.6);
  const ask = ch('ask', voice.on(3, 'user graph'), 0.7, ease.move);
  const question = ch('question', voice.on(3, 'who follows') - 0.05, 0.5);
  const slabIn = ch('slabIn', voice.on(3, 'follower list') - 0.1, 0.7);
  const flist = ch('flist', voice.on(3, 'follower list') + 0.3, 2.0, ease.linear);
  const cacheName = ch('cacheName', voice.on(3, 'memory cache') - 0.12, 0.5);
  // L4: the fan-out
  const leave = ch('leave', voice.at(4) - 0.05, 0.7);
  const cols = ch('cols', voice.on(4, 'fan-out itself') - 0.05, 1.1, ease.move);
  const push = ch('push', voice.on(4, 'push') - 0.05, 2.3, ease.linear);
  const perList = ch('perList', voice.on(4, 'each one') - 0.05, 0.5);
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(4, 'same memory') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(4, 'same memory') + 0.4, dur: 0.9, ease: ease.enter });
  // L5: zoom into one entry
  const zoom = tl.channel('zoom', 0);
  tl.tween(zoom, 1, { at: voice.at(5) - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(zoom, 0, { at: voice.end(5) + 0.2, dur: 1.1, ease: ease.move });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const fc = { x: FOCUS.x + FOCUS.w / 2, y: FOCUS.y + FOCUS.h / 2 };
  tl.tween(cam, { x: fc.x, y: fc.y, k: 6 }, { at: voice.at(5) - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.end(5) + 0.2, dur: 1.1, ease: ease.move });
  const aOut = ch('aOut', voice.end(5) - 0.05, 0.3);
  const layout = ch('layout', voice.on(5, 'possible') - 0.05, 0.5);
  const bytes = ch('bytes', voice.on(5, 'seventeen') - 0.05, 0.8, ease.linear);
  const c1 = ch('c1', voice.on(5, 'tweet id') - 0.05, 0.5);
  const c2 = ch('c2', voice.on(5, 'author id') - 0.05, 0.5);
  const c3 = ch('c3', voice.on(5, 'one byte') - 0.05, 0.5);
  const textOff = ch('textOff', voice.on(5, 'text itself') - 0.05, 0.6);
  const stored = ch('stored', voice.on(5, 'elsewhere') - 0.05, 0.7, ease.move);
  // L6: one insert per follower
  const f1000 = ch('f1000', voice.on(6, 'thousand followers') - 0.05, 0.5);
  const ins = ch('ins', voice.on(6, 'thousand lookups') - 0.05, 1.6, ease.linear);
  const remember = ch('remember', voice.on(6, 'Remember') - 0.05, 0.6, ease.pop);
  tl.tween(remember, 0, { at: voice.at(7), dur: 0.5 });
  // L7: the other jobs
  const search = ch('search', voice.on(7, 'search') - 0.05, 0.6, ease.pop);
  const objs = ch('objs', voice.on(7, 'object') - 0.05, 0.6, ease.pop);
  const queue = ch('queue', voice.on(7, 'push') - 0.05, 0.6, ease.pop);
  // L8: the state we're left in
  const p8 = ch('p8', voice.at(8), 1.4, ease.move);
  const active = ch('active', voice.on(8, 'active') - 0.05, 0.6);
  const inactive = ch('inactive', voice.on(8, 'feed') - 0.05, 0.6);
  const nobody = ch('nobody', voice.on(8, 'nobody') - 0.05, 0.6);

  return {
    tl, clock, phoneIn, lift, trip, boxes, api, p1, cylIn, drop, rowLit, sqlName, ownTl, p2, copy, hubIn, col0, sprout,
    ugs, ask, question, slabIn, flist, cacheName, leave, cols, push, perList, pulse, zoom, cam, bytes, c1, c2, c3,
    textOff, stored, layout, aOut, f1000, ins, remember, search, objs, queue, p8, active, inactive, nobody,
  };
}
const scene = buildScene();

type Box = { x: number; y: number; w: number; h: number };
const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

function MagIcon({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round">
      <circle cx={x - 3} cy={y - 3} r={10} />
      <path d={`M${x + 5},${y + 5} l9,9`} />
    </g>
  );
}
function PicIcon({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 15} y={y - 12} width={30} height={24} rx={4} fill="none" stroke={INK} strokeWidth={2.5} />
      <path d={`M${x - 12},${y + 9} l8,-9 l6,6 l4,-4 l7,7 Z`} fill={INK} opacity={0.8} />
      <circle cx={x + 7} cy={y - 5} r={3} fill={INK} />
    </g>
  );
}
function BellIcon({ x, y }: { x: number; y: number }) {
  return (
    <g fill="none" stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
      <path d={`M${x - 11},${y + 7} q3,-3 3,-10 a8,8 0 0 1 16,0 q0,7 3,10 Z`} />
      <path d={`M${x - 3},${y + 11} a3,3 0 0 0 6,0`} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const v = (c: ChannelRef<number>) => s.get(c);
  const p1 = v(scene.p1);
  const p2 = v(scene.p2);
  const p8 = v(scene.p8);
  const leave = v(scene.leave);
  const zoom = v(scene.zoom);
  const worldOp = 1 - span(zoom, 0.45, 0.85);

  // the write path
  const webBox = lerpBox({ x: 520, y: 300, w: 200, h: 130 }, { x: 330, y: 300, w: 160, h: 110 }, p1);
  const apiBox = lerpBox(lerpBox({ x: 860, y: 300, w: 200, h: 130 }, { x: 250, y: 230, w: 200, h: 130 }, p1), { x: 170, y: 150, w: 170, h: 96 }, p2);
  const cyl = lerpBox({ x: 700, y: 330, w: 320, h: 380 }, { x: 170, y: 405, w: 150, h: 180 }, p2);
  const phone = { x: lerp(190, 20, p1), y: 300 };
  const trip = v(scene.trip);
  const park = (b: Box): [number, number] => [b.x, b.y - b.h / 2 - 58];
  const phonePt: [number, number] = [phone.x, phone.y - 10];
  const webPt = park(webBox);
  const apiPt = park(apiBox);
  const lift = v(scene.lift);
  const along: [number, number] =
    trip <= 1
      ? [lerp(phonePt[0], webPt[0], trip), lerp(phonePt[1], webPt[1], trip) - 40 * Math.sin(Math.PI * trip)]
      : [lerp(webPt[0], apiPt[0], trip - 1), lerp(webPt[1], apiPt[1], trip - 1) - 40 * Math.sin(Math.PI * (trip - 1))];
  const drop = v(scene.drop);
  const rowY = cyl.y + cyl.h * 0.05;
  const cardPt: [number, number] = drop > 0 ? bez(apiPt, [lerp(apiPt[0], cyl.x, 0.6), apiPt[1] - 90], [cyl.x, rowY], drop) : along;
  const cardK = drop > 0 ? lerp(0.45, 0.16, drop) : trip > 0 ? lerp(0.6, 0.45, clamp(trip)) : lerp(0.2, 0.6, lift);
  const cardOp = clamp(lift * 3) * (1 - span(drop, 0.8, 1));

  // the hub
  const hubIn = v(scene.hubIn);
  const hub = { x: lerp(470, 300, p8), y: lerp(310, 320, p8), r: lerp(130, 105, p8) * hubIn };
  const copy = v(scene.copy);
  const ins = v(scene.ins);
  const spin = t * 0.05 + ins * 2;

  // the wall
  const G = geom(lerp(700, 540, p8));
  const slabIn = v(scene.slabIn);
  const col0 = v(scene.col0);
  const cols = v(scene.cols);
  const push = v(scene.push);
  const landed = (i: number) => (i < ACTIVE ? stag(push, i, ACTIVE, 0.4) : 0);
  const colGrow = (i: number) => (i === 0 ? col0 : stag(cols, i - 1, N - 1, 0.5));
  const topOf = (i: number): [number, number] => [G.colX(i) + G.colW / 2, STRIP_TOP];
  const hubOut: [number, number] = [hub.x + hub.r * 0.95, hub.y];
  const sprout = v(scene.sprout);
  const ctrl = (i: number): [number, number] => [lerp(hubOut[0], topOf(i)[0], 0.45), lerp(hub.y, STRIP_TOP, 0.1) - 40];
  const insertAt = ins * 1000;

  const nobody = v(scene.nobody);
  const active = v(scene.active);
  const pulse = v(scene.pulse);

  // the anatomy of one entry, grown out of the strip
  const az = zoom;
  const cam = s.get(scene.cam);
  const onScreen: Box = { x: (FOCUS.x - cam.x) * cam.k + 640, y: (FOCUS.y - cam.y) * cam.k + 360, w: FOCUS.w * cam.k, h: FOCUS.h * cam.k };
  const ab = lerpBox(onScreen, BIG, span(az, 0.55, 1));
  const aOp = span(az, 0.3, 0.6);
  const sx = ab.w / BIG.w;
  const sy = ab.h / BIG.h;
  const c1 = v(scene.c1);
  const c2 = v(scene.c2);
  const c3 = v(scene.c3);

  return (
    <g>
      <CastDefs id={ID} />
      <Camera {...cam}>
        <g opacity={worldOp}>
          {/* ── the slab and the wall ── */}
          <CacheSlab
            id={ID}
            x={G.x0}
            y={Y0}
            w={G.x1 - G.x0}
            h={Y1 - Y0}
            opacity={slabIn}
            label={v(scene.cacheName) > 0.01 ? 'memory cache' : ''}
          />
          {pulse > 0.01 && <rect x={G.x0} y={Y0} width={G.x1 - G.x0} height={Y1 - Y0} rx={22} fill="none" stroke={AMBER_HI} strokeWidth={3 + 8 * pulse} opacity={0.6 * pulse} />}

          {/* fan lines: hub → every list */}
          {hubIn > 0.01 &&
            Array.from({ length: N }, (_, i) => {
              const reach = Math.max(sprout * 0.55, cols);
              if (reach <= 0.01) return null;
              const [ex, ey] = topOf(i);
              const pts: string[] = [];
              const steps = 18;
              for (let k = 0; k <= steps; k++) {
                const [px, py] = bez(hubOut, ctrl(i), [ex, ey - 8], (k / steps) * reach);
                pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
              }
              const live = i < ACTIVE;
              const flick = ins > 0 && ins < 1 ? 0.5 + 0.5 * Math.sin(insertAt * 0.9 + i * 1.7) : 0;
              return (
                <polyline
                  key={i}
                  points={pts.join(' ')}
                  fill="none"
                  stroke={live ? TWEET_HI : FOLLOWER}
                  strokeOpacity={(live ? 0.32 + 0.5 * flick : 0.12) * (cols > 0 ? 1 : 1 - sprout * 0.3)}
                  strokeWidth={live ? 2.5 : 1.5}
                  strokeDasharray={live ? undefined : '4 6'}
                />
              );
            })}

          {/* the lists */}
          {Array.from({ length: N }, (_, i) => {
            const grow = colGrow(i);
            if (grow <= 0.001) return null;
            const x = G.colX(i);
            const live = i < ACTIVE;
            const h = (ROWS * STEP + 6) * grow;
            const u = landed(i);
            return (
              <g key={i}>
                <rect
                  x={x - 5}
                  y={STRIP_TOP - 6}
                  width={G.colW + 10}
                  height={h}
                  rx={8}
                  fill={live ? `url(#${ID}-col)` : 'none'}
                  stroke={AMBER}
                  strokeOpacity={live ? 0.55 : 0.3}
                  strokeDasharray={live ? undefined : '5 6'}
                  strokeWidth={1.5}
                />
                {live &&
                  oldIds[i].map((id, j) => {
                    const y = STRIP_TOP + (j + u) * STEP;
                    const seen = clamp(grow * ROWS - j);
                    const op = seen * (j === ROWS - 1 ? 1 - u : 1);
                    return <IdStrip key={j} x={x} y={y} w={G.colW} h={SH} opacity={op * 0.85} />;
                  })}
                {live && u >= 1 && (
                  <g>
                    {active > 0.01 && <rect x={x - 5} y={STRIP_TOP - 5} width={G.colW + 10} height={SH + 10} rx={8} fill={TWEET_HI} opacity={0.25 * active} />}
                    <IdStrip x={x} y={STRIP_TOP} w={G.colW} h={SH} text="987" fresh={1} size={Math.min(23, G.colW * 0.42)} />
                  </g>
                )}
              </g>
            );
          })}

          {/* strips in flight */}
          {push > 0 &&
            Array.from({ length: ACTIVE }, (_, i) => {
              const u = landed(i);
              if (u <= 0 || u >= 1) return null;
              const e = ease.move(u);
              const [px, py] = bez([hub.x, hub.y], ctrl(i), topOf(i), e);
              const w = lerp(G.colW * 0.8, G.colW, e);
              // the id is written on the strip once it has left the hub, so it never sits on the hub's own "#987"
              return <IdStrip key={i} x={px - w / 2} y={py - SH / 2 + 14 * e} w={w} h={SH} text={e > 0.85 ? '987' : undefined} fresh={1} size={Math.min(23, G.colW * 0.42)} />;
            })}

          {/* follower dots: the owners of the lists */}
          {slabIn > 0.01 &&
            Array.from({ length: N }, (_, i) => {
              const [cx] = topOf(i);
              const live = i < ACTIVE;
              return (
                <g key={i}>
                  <Follower x={cx} y={DOT_Y} r={12} lit={live ? 1 : 0.15} opacity={slabIn} />
                  {nobody > 0.01 && <Eye x={cx} y={DOT_Y + 1} s={0.42} open={0} color="#20212b" opacity={nobody * (live ? 1 : 0.6)} />}
                </g>
              );
            })}
          <Tag x={G.x1 - 18} y={Y1 + 34} anchor="end" text="made-up followers" opacity={cols} color={DIM} />

          {/* follower list on its way: cache → user graph service → hub */}
          {(() => {
            const f = v(scene.flist);
            if (f <= 0 || f >= 1) return null;
            return Array.from({ length: N }, (_, i) => {
              const u = clamp((f * 1.4 - i * 0.05) / 1.05);
              if (u <= 0 || u >= 1) return null;
              const a: [number, number] = [topOf(i)[0], DOT_Y];
              const m: [number, number] = [470, 80];
              const b: [number, number] = [hub.x, hub.y];
              const p = u < 0.5 ? bez(a, [lerp(a[0], m[0], 0.5), 40], m, u * 2) : bez(m, [m[0] + 30, lerp(m[1], b[1], 0.5)], b, (u - 0.5) * 2);
              return <circle key={i} cx={p[0]} cy={p[1]} r={7} fill={FOLLOWER} opacity={i < ACTIVE ? 0.95 : 0.4} />;
            });
          })()}

          {/* labels for the wall */}
          {(() => {
            const solo = col0 * (1 - leave);
            const top = leave;
            const lineTwo = v(scene.perList) * (1 - v(scene.search));
            const mid = (G.x0 + G.x1) / 2;
            return (
              <g>
                <Label x={G.colX(1) + 8} y={262} text="home timeline" size={36} weight={800} color={AMBER_HI} anchor="start" opacity={solo} />
                <Label x={G.colX(1) + 8} y={302} text="the feed you scroll" size={28} color={INK} anchor="start" opacity={solo} />
                <Label x={mid} y={62} text="home timelines" size={32} weight={800} color={AMBER_HI} opacity={top} />
                <Label x={mid} y={98} text="a list per follower" size={26} color={INK} opacity={lineTwo} />
                <Label x={G.x0 + 28} y={98} text="active: tweet already there" size={25} weight={700} color={GOOD} anchor="start" opacity={active} />
                <Label x={G.x1} y={98} text="inactive: rebuilt later" size={25} weight={700} color={DIM} anchor="end" opacity={v(scene.inactive)} />
              </g>
            );
          })()}

          {/* ── the write path ── */}
          <Phone id={ID} x={phone.x} y={phone.y} w={200} h={380} opacity={v(scene.phoneIn) * (1 - p1)}>
            <rect x={phone.x - 60} y={phone.y - 30} width={120} height={50} rx={10} fill={TWEET} opacity={0.5 * (1 - lift)} />
            <circle cx={phone.x} cy={phone.y + 110} r={20} fill="none" stroke={TWEET_HI} strokeWidth={3} opacity={0.4 + 0.6 * Math.exp(-Math.max(0, t - voice.on(0, 'hit')) / 0.3) * (t > voice.on(0, 'hit') ? 1 : 0)} />
          </Phone>
          {v(scene.boxes) > 0.01 && trip < 2.2 && (
            <line x1={phone.x + 90} y1={300} x2={lerp(phone.x + 90, apiBox.x - apiBox.w / 2, clamp(trip / 2))} y2={300} stroke={TWEET_HI} strokeOpacity={0.35 * (1 - p1)} strokeWidth={3} strokeDasharray="6 8" />
          )}
          <Service id={ID} x={webBox.x} y={webBox.y} w={webBox.w} h={webBox.h} name="Web Server" opacity={v(scene.boxes) * (1 - p1)} glow={trip > 0.6 && trip < 1.6 ? 0.6 : 0} />
          <Service
            id={ID}
            x={apiBox.x}
            y={apiBox.y}
            w={apiBox.w}
            h={apiBox.h}
            name="Write API"
            nameSize={lerp(30, 24, p2)}
            sub={p2 < 0.5 ? '(the write service)' : undefined}
            opacity={v(scene.api) * (1 - leave)}
            glow={trip > 1.6 && drop < 0.5 ? 0.6 : 0}
          />
          <Cylinder id={ID} x={cyl.x} y={cyl.y} w={cyl.w} h={cyl.h} rows={6} opacity={v(scene.cylIn) * (1 - leave)}>
            {(() => {
              const lit = v(scene.rowLit);
              if (lit < 0.01) return null;
              const bw = cyl.w - 30;
              const bh = cyl.h * 0.11;
              const fs = cyl.w * 0.095;
              return (
                <g opacity={lit}>
                  <rect x={cyl.x - bw / 2} y={rowY - bh / 2} width={bw} height={bh} rx={8} fill={TWEET} stroke={TWEET_HI} strokeWidth={2.5} />
                  {fs >= 20 && (
                    <text x={cyl.x} y={rowY + fs * 0.36} textAnchor="middle" fontFamily={MONO} fontSize={fs} fontWeight={700} fill={INK}>
                      987 · 123
                    </text>
                  )}
                </g>
              );
            })()}
          </Cylinder>
          <Label x={cyl.x} y={cyl.y - cyl.h / 2 - 14} text="SQL database" size={lerp(34, 24, p2)} weight={700} color={SQL_HI} opacity={v(scene.sqlName) * (1 - leave)} />
          {(() => {
            const o = v(scene.ownTl);
            if (o < 0.01) return null;
            const bh = cyl.h * 0.11;
            const bx = cyl.x + cyl.w / 2 + 18;
            return (
              <g opacity={o}>
                <path d={`M${bx},${rowY - bh / 2} q12,0 12,12 v${bh / 2 - 18} l8,6 l-8,6 v${bh / 2 - 18} q0,12 -12,12`} fill="none" stroke={TWEET_HI} strokeWidth={3} />
                <Label x={bx + 36} y={rowY - 4} text="your own tweets" size={32} weight={700} anchor="start" />
                <Label x={bx + 36} y={rowY + 30} text="(your user timeline)" size={24} color={DIM} anchor="start" />
              </g>
            );
          })()}
          <TweetCard id={ID} x={cardPt[0]} y={cardPt[1]} k={cardK} opacity={cardOp} glow={0.4} />

          {/* the copy the write API hands the hub */}
          {copy > 0 && copy < 1 && (
            <TweetCard id={ID} x={lerp(apiBox.x + 60, hub.x, ease.move(copy))} y={lerp(apiBox.y, hub.y, ease.move(copy)) - 50 * Math.sin(Math.PI * copy)} k={lerp(0.34, 0.12, copy)} lines tag="" handle="" opacity={0.75} />
          )}

          {/* user graph service */}
          {(() => {
            const o = v(scene.ugs) * (1 - leave);
            const a = v(scene.ask);
            return (
              <g>
                <Service id={ID} x={470} y={80} w={300} h={62} name="User Graph Service" nameSize={26} namePos="inside" opacity={o} />
                {a > 0 && a < 1 && <circle cx={470} cy={lerp(hub.y - hub.r, 112, a)} r={8} fill={INK} opacity={o} />}
                <Label x={470} y={152} text="who follows this account?" size={28} weight={600} color={INK} opacity={v(scene.question) * (1 - leave)} />
              </g>
            );
          })()}

          {/* the hub itself */}
          <Hub
            id={ID}
            x={hub.x}
            y={hub.y}
            r={hub.r}
            spin={spin}
            core={copy >= 1 ? 1 : 0}
            name={hubIn > 0.5 ? 'Fan Out Service' : undefined}
            nameSize={30}
            opacity={clamp(hubIn * 2)}
            ring={v(scene.remember) > 0.01 ? mix('#c9b6f0', BAD, v(scene.remember)) : '#c9b6f0'}
          />
          {v(scene.remember) > 0.01 && (
            <g opacity={v(scene.remember)}>
              <circle cx={hub.x} cy={hub.y} r={hub.r + 18} fill="none" stroke={BAD} strokeWidth={3} strokeDasharray="10 8" transform={`rotate(${t * 20},${hub.x},${hub.y})`} />
              <Chip x={190} y={hub.y} text="remember this" color={BAD} size={28} />
            </g>
          )}

          {/* one insert per follower */}
          {(() => {
            const o = v(scene.f1000) * (1 - p8);
            return (
              <g>
                <Label x={hub.x} y={54} text="1,000 followers" size={30} weight={700} color={FOLLOWER} opacity={o * (1 - v(scene.search))} />
                <Label x={hub.x} y={124} text={fmt(insertAt)} size={72} weight={800} opacity={clamp(ins * 20) * (1 - p8)} />
                <Label x={hub.x} y={158} text="lookups and inserts" size={26} color={TWEET_HI} opacity={clamp(ins * 20) * (1 - p8)} />
              </g>
            );
          })()}

          {/* the other jobs of the same write */}
          {[
            { c: scene.search, y: 140, name: 'Search index', sub: '', Icon: MagIcon },
            { c: scene.objs, y: 290, name: 'Object store', sub: 'media', Icon: PicIcon },
            { c: scene.queue, y: 440, name: 'Queue', sub: 'push notifications', Icon: BellIcon },
          ].map(({ c, y, name, sub, Icon }, i) => {
            const o = v(c) * (1 - p8);
            if (o < 0.01) return null;
            const flow = (t * 0.6 + i * 0.3) % 1;
            const a: [number, number] = [hub.x - hub.r, hub.y];
            const b: [number, number] = [300, y];
            return (
              <g key={name} opacity={o}>
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={TWEET_HI} strokeOpacity={0.45} strokeWidth={2.5} />
                <circle cx={lerp(a[0], b[0], flow)} cy={lerp(a[1], b[1], flow)} r={5} fill={TWEET_HI} />
                <rect x={48} y={y - 35} width={252} height={70} rx={14} fill={`url(#${ID}-block)`} stroke="#9fb0cc" strokeWidth={2.5} />
                <Icon x={80} y={y} />
                <Label x={110} y={y + 9} text={name} size={27} weight={700} anchor="start" />
                {sub && <Label x={110} y={y + 62} text={sub} size={24} color={DIM} anchor="start" />}
              </g>
            );
          })}

          {/* nobody has read it */}
          {nobody > 0.01 && (
            <g opacity={nobody}>
              <Eye x={hub.x} y={118} s={2.4} open={0} color={FOLLOWER} />
              <Label x={hub.x} y={186} text="nobody has read it" size={32} weight={700} />
            </g>
          )}
        </g>
      </Camera>

      {/* ── one entry, zoomed: 8 + 8 + 1 = 17 bytes ── */}
      {aOp > 0.01 && (
        <g opacity={aOp}>
          <g transform={`translate(${ab.x},${ab.y}) scale(${sx},${sy})`}>
            <rect x={0} y={0} width={BIG.w} height={BIG.h} rx={16} fill={TWEET} stroke={TWEET_HI} strokeWidth={3} />
            {[c1, c2, c3].map((c, i) => {
              const x = CELL.slice(0, i).reduce((a, b) => a + b, 0);
              return c > 0.01 ? <rect key={i} x={x + 4} y={4} width={CELL[i] - 8} height={BIG.h - 8} rx={12} fill="#fff" opacity={0.1 * c} /> : null;
            })}
            <line x1={CELL[0]} x2={CELL[0]} y1={0} y2={BIG.h} stroke={TWEET_HI} strokeWidth={3} opacity={c1} />
            <line x1={CELL[0] + CELL[1]} x2={CELL[0] + CELL[1]} y1={0} y2={BIG.h} stroke={TWEET_HI} strokeWidth={3} opacity={c2} />
          </g>
          {/* the 17 bytes, counted along the bottom edge */}
          {(() => {
            const b = v(scene.bytes);
            if (b < 0.01 || az < 0.95 || v(scene.aOut) > 0.99) return null;
            return Array.from({ length: 16 }, (_, i) => {
              const x = BIG.x + ((i + 1) / 17) * BIG.w;
              const seen = clamp(b * 17 - i);
              const major = i === 7 || i === 15;
              return <line key={i} x1={x} x2={x} y1={BIG.y + BIG.h - 26} y2={BIG.y + BIG.h - 3} stroke={INK} strokeWidth={major ? 3 : 2} opacity={seen * 0.7} />;
            });
          })()}
          {az > 0.6 && (
            <g opacity={span(az, 0.6, 0.95) * (1 - v(scene.aOut))}>
              <text x={lerp(BIG.x + BIG.w / 2, BIG.x + CELL[0] / 2, c1)} y={BIG.y + 80} textAnchor="middle" fontFamily={MONO} fontSize={60} fontWeight={700} fill={INK}>
                987
              </text>
              <text x={BIG.x + CELL[0] + CELL[1] / 2} y={BIG.y + 80} textAnchor="middle" fontFamily={MONO} fontSize={60} fontWeight={700} fill={INK} opacity={c2}>
                123
              </text>
              <Label x={640} y={140} text="17 bytes" size={84} weight={800} opacity={v(scene.bytes)} />
              <Tag x={BIG.x + BIG.w} y={128} anchor="end" text="one possible layout" opacity={v(scene.layout)} />
              <Label x={BIG.x + CELL[0] / 2} y={BIG.y + BIG.h + 48} text="tweet id · 8 B" size={30} weight={700} color={TWEET_HI} opacity={c1} />
              <Label x={BIG.x + CELL[0] + CELL[1] / 2} y={BIG.y + BIG.h + 48} text="author id · 8 B" size={30} weight={700} color={TWEET_HI} opacity={c2} />
              <Label x={BIG.x + BIG.w} y={BIG.y + BIG.h + 48} text="meta · 1 B" size={30} weight={700} color={TWEET_HI} anchor="end" opacity={c3} />
              {(() => {
                const off = v(scene.textOff);
                const st = v(scene.stored);
                if (off < 0.01) return null;
                const tx = lerp(400, 860, st);
                const ty = lerp(440, 420, st);
                return (
                  <g>
                    <line x1={400} y1={BIG.y + BIG.h + 64} x2={400} y2={404} stroke={DIM} strokeWidth={2.5} strokeDasharray="5 6" opacity={off * (1 - st)} />
                    <path d="M386,368 l28,28 M414,368 l-28,28" stroke={BAD} strokeWidth={4} strokeLinecap="round" opacity={off * (1 - st)} />
                    <text x={tx} y={ty + 12} textAnchor="middle" fontFamily={FONT} fontSize={lerp(38, 22, st)} fontWeight={700} fill={INK} opacity={off * (1 - span(st, 0.75, 1))}>
                      hello world!
                    </text>
                    <Cylinder id={ID} x={860} y={428} w={120} h={120} rows={2} opacity={off}>
                      <rect x={815} y={434} width={90} height={14} rx={5} fill={TWEET} stroke={TWEET_HI} strokeWidth={1.5} opacity={st} />
                    </Cylinder>
                    <Label x={940} y={420} text="SQL database" size={26} weight={700} color={SQL_HI} anchor="start" opacity={off} />
                    <Label x={940} y={456} text="lives elsewhere" size={30} weight={800} anchor="start" opacity={st} />
                  </g>
                );
              })()}
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
