// The Load Balancer, chapter 3: the planet. A request crosses the Atlantic and back; a name climbs a ladder to become an
// address; a teal edge tower on the near shore keeps a copy under a draining amber clock; the bill comes due; and the
// whole route lies on one globe.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  CLOCK,
  ClockRing,
  Door,
  EDGE,
  Envelope,
  FileIcon,
  LandDots,
  Label,
  MONO,
  MUTE,
  Pin,
  REQ,
  RIGHT,
  RIM,
  Server,
  Sphere,
  TROUBLE,
  TXT,
  Tower,
  arcPoints,
  clamp,
  lerp,
  mix,
  project,
  ptsPath,
  span,
} from './cast';
import type { P, Spot, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'sds-load-balancer-3';

const T = {
  geo: voice.on(0, 'geography'),
  user: voice.on(0, 'your user'),
  servers: voice.on(0, 'your servers'),
  every: voice.on(0, 'every request'),
  twice: voice.on(0, 'twice'),
  l1: voice.at(1),
  name: voice.on(1, 'a name'),
  becomes: voice.on(1, 'becomes'),
  hier: voice.on(1, 'hierarchy'),
  root: voice.on(1, 'ask the root'),
  top: voice.on(1, 'top level'),
  auth: voice.on(1, 'authoritative'),
  answers: voice.on(1, 'answers'),
  record: voice.on(1, 'address record'),
  l2: voice.at(2),
  climbs: voice.on(2, 'climbs'),
  browser: voice.on(2, 'browser'),
  system: voice.on(2, 'system'),
  ttl: voice.on(2, 'time to live'),
  geoRoute: voice.on(2, 'route by geography'),
  steer: voice.on(2, 'steer'),
  l3: voice.at(3),
  cdn: voice.on(3, 'content'),
  pull: voice.on(3, 'pull'),
  first: voice.on(3, 'the first request'),
  origin: voice.on(3, 'origin'),
  keeps: voice.on(3, 'keeps'),
  pays: voice.on(3, 'the first visitor'),
  nearby: voice.on(3, 'nearby'),
  l4: voice.at(4),
  second: voice.on(4, 'second'),
  stops: voice.on(4, 'stops'),
  never: voice.on(4, 'your origin'),
  closer: voice.on(4, 'closer'),
  fewer: voice.on(4, 'fewer'),
  l5: voice.at(5),
  copy: voice.on(5, 'the copy'),
  until: voice.on(5, 'until'),
  serve: voice.on(5, 'serve'),
  changed: voice.on(5, 'original'),
  cheap: voice.on(5, 'cheap'),
  honest: voice.on(5, 'honest'),
  l6: voice.at(6),
  push: voice.on(6, 'push'),
  upload: voice.on(6, 'upload'),
  links: voice.on(6, 'point links'),
  suits: voice.on(6, 'suits'),
  pullB: voice.on(6, 'pull'),
  l7: voice.at(7),
  scaling: voice.on(7, 'scaling'),
  cloned: voice.on(7, 'cloned'),
  stateless: voice.on(7, 'stateless'),
  sessions: voice.on(7, 'sessions'),
  downstream: voice.on(7, 'every downstream'),
  simult: voice.on(7, 'simultaneous'),
  nothing: voice.on(7, 'nothing'),
  outage: voice.on(7, 'cheaper'),
  l8: voice.at(8),
  nameB: voice.on(8, 'a name'),
  edgeB: voice.on(8, 'an edge'),
  balB: voice.on(8, 'a balancer'),
  statelessB: voice.on(8, 'stateless'),
  never8: voice.on(8, 'the request'),
  end: voice.duration,
};

// ───────────────────────── places ─────────────────────────
const NY: P = [-74, 40.7];
const LDN: P = [-0.1, 51.5];
const EDGE_AT: P = [-63.5, 44.6];
const TORONTO: P = [-79.4, 43.7];
const PARIS: P = [2.35, 48.86];
const DALLAS: P = [-96.8, 32.8];

const V_WIDE: View = { cx: 610, cy: 340, r: 280, lon: -38, lat: 28 };
const V_NEAR: View = { cx: 640, cy: 470, r: 640, lon: -40, lat: 38 };
const V_LONDON: View = { cx: 640, cy: 330, r: 4200, lon: -0.1, lat: 51.5 };
const viewInterp = (a: View, b: View) => (u: number): View => {
  // zoom in log space so it feels even
  const r = Math.exp(lerp(Math.log(a.r), Math.log(b.r), u));
  return { cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), r, lon: lerp(a.lon, b.lon, u), lat: lerp(a.lat, b.lat, u) };
};

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clk = tl.channel('clk', 0);
  const view = tl.channel<View>('view', { ...V_WIDE, lon: -60, r: 250 }, viewInterp);
  const globeOp = tl.channel('globeOp', 1);
  const userPin = tl.channel('userPin', 0);
  const srvPin = tl.channel('srvPin', 0);
  const out = tl.channel('out', 0);
  const back = tl.channel('back', 0);
  const trip = tl.channel('trip', 0);
  const ladder = tl.channel('ladder', 0);
  const q = tl.channel('q', 0); // the question climbing: 0 at the user, 1 root, 2 .com, 3 authoritative, 4 answered home
  const nameCard = tl.channel('nameCard', 0);
  const resolved = tl.channel('resolved', 0);
  const shelf = tl.channel('shelf', 0);
  const q2 = tl.channel('q2', 0);
  const two = tl.channel('two', 0);
  const ttl = tl.channel('ttl', 0);
  const ttlLeft = tl.channel('ttlLeft', 1);
  const geoOn = tl.channel('geoOn', 0);
  const maint = tl.channel('maint', 0);
  const tower = tl.channel('tower', 0);
  const first = tl.channel('first', 0);
  const copy = tl.channel('copy', 0);
  const paysLbl = tl.channel('paysLbl', 0);
  const near = tl.channel('near', 0);
  const second = tl.channel('second', 0);
  const grey = tl.channel('grey', 0);
  const counters = tl.channel('counters', 0);
  const closer = tl.channel('closer', 0);
  const fewer = tl.channel('fewer', 0);
  const ring = tl.channel('ring', 0);
  const ringLeft = tl.channel('ringLeft', 1);
  const serveOld = tl.channel('serveOld', 0);
  const v2 = tl.channel('v2', 0);
  const stale = tl.channel('stale', 0);
  const refetch = tl.channel('refetch', 0);
  const cheapLbl = tl.channel('cheapLbl', 0);
  const honestLbl = tl.channel('honestLbl', 0);
  const push = tl.channel('push', 0);
  const pushLbl = tl.channel('pushLbl', 0);
  const link = tl.channel('link', 0);
  const largeLbl = tl.channel('largeLbl', 0);
  const pullLbl = tl.channel('pullLbl', 0);
  const bill = tl.channel('bill', 0);
  const clones = tl.channel('clones', 0);
  const statelessOn = tl.channel('statelessOn', 0);
  const store = tl.channel('store', 0);
  const db = tl.channel('db', 0);
  const conns = tl.channel('conns', 0);
  const receipt = tl.channel('receipt', 0);
  const outage = tl.channel('outage', 0);
  const route = tl.channel('route', 0);
  const rider = tl.channel('rider', 0);
  const stop1 = tl.channel('stop1', 0);
  const stop2 = tl.channel('stop2', 0);
  const stop3 = tl.channel('stop3', 0);
  const stop4 = tl.channel('stop4', 0);
  const spin = tl.channel('spin', 0);

  tl.tween(clk, T.end, { at: 0, dur: T.end, ease: ease.linear });
  tl.tween(spin, 1, { at: 0, dur: T.end, ease: ease.linear });

  // line 0: the planet turns to the Atlantic; user, servers, the trip out and back
  tl.tween(view, V_WIDE, { at: 0, dur: T.geo + 0.8, ease: ease.move });
  tl.tween(userPin, 1, { at: T.user, dur: 0.5, ease: ease.pop });
  tl.tween(srvPin, 1, { at: T.servers, dur: 0.5, ease: ease.pop });
  tl.tween(out, 1, { at: T.every, dur: 1.0, ease: ease.draw });
  tl.tween(back, 1, { at: T.twice - 0.3, dur: 0.9, ease: ease.draw });
  tl.tween(trip, 1, { at: T.every, dur: 2.2, ease: ease.linear });

  // line 1: a name climbs the ladder
  tl.tween(out, 0, { at: T.l1, dur: 0.5, ease: ease.enter });
  tl.tween(back, 0, { at: T.l1, dur: 0.5, ease: ease.enter });
  tl.tween(nameCard, 1, { at: T.name, dur: 0.5, ease: ease.enter });
  tl.tween(ladder, 1, { at: T.hier - 0.6, dur: 0.8, ease: ease.move });
  tl.tween(q, 1, { at: T.root, dur: 0.7, ease: ease.move });
  tl.tween(q, 2, { at: T.top, dur: 0.7, ease: ease.move });
  tl.tween(q, 3, { at: T.auth, dur: 0.7, ease: ease.move });
  tl.tween(q, 4, { at: T.answers, dur: 1.0, ease: ease.move });
  tl.tween(resolved, 1, { at: T.record, dur: 0.5, ease: ease.move });

  // line 2: cached under a time to live; geography; maintenance
  tl.tween(shelf, 1, { at: T.l2, dur: 0.8, ease: ease.move });
  tl.tween(q2, 1, { at: T.climbs - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(ladder, 0, { at: T.browser - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(two, 1, { at: T.system, dur: 0.7, ease: ease.move });
  tl.tween(ttl, 1, { at: T.ttl, dur: 0.4, ease: ease.enter });
  tl.tween(ttlLeft, 0.62, { at: T.ttl, dur: T.l3 - T.ttl, ease: ease.linear });
  tl.tween(geoOn, 1, { at: T.geoRoute, dur: 0.8, ease: ease.move });
  tl.tween(maint, 1, { at: T.steer, dur: 0.9, ease: ease.move });

  // line 3: the edge tower, the first visitor pays; zoom onto the Atlantic
  // the answer card is hidden under the shelf by now; drop it so it cannot reappear while the shelf fades
  tl.set(nameCard, 0, T.l2 + 0.85);
  tl.set(resolved, 0, T.l2 + 0.85);
  for (const c of [shelf, two, ttl, geoOn]) tl.tween(c, 0, { at: T.l3, dur: 0.5, ease: ease.enter });
  tl.tween(view, V_NEAR, { at: T.l3, dur: 1.6, ease: ease.move });
  tl.tween(tower, 1, { at: T.cdn, dur: 0.9, ease: ease.move });
  tl.tween(first, 1, { at: T.first, dur: 2.4, ease: ease.linear });
  tl.tween(copy, 1, { at: T.keeps, dur: 0.5, ease: ease.pop });
  tl.tween(paysLbl, 1, { at: T.pays, dur: 0.5, ease: ease.enter });
  tl.tween(near, 1, { at: T.nearby, dur: 0.5, ease: ease.pop });

  // line 4: the second request stops at the edge
  tl.tween(paysLbl, 0, { at: T.l4, dur: 0.4, ease: ease.enter });
  tl.tween(second, 1, { at: T.second, dur: 2.6, ease: ease.move });
  tl.tween(grey, 1, { at: T.never, dur: 0.6, ease: ease.move });
  tl.tween(counters, 1, { at: T.never, dur: 0.5, ease: ease.enter });
  tl.tween(closer, 1, { at: T.closer, dur: 0.5, ease: ease.enter });
  tl.tween(fewer, 1, { at: T.fewer, dur: 0.5, ease: ease.enter });

  // line 5: the copy lives under a time to live
  for (const c of [counters, closer, fewer]) tl.tween(c, 0, { at: T.l5, dur: 0.4, ease: ease.enter });
  tl.tween(ring, 1, { at: T.copy, dur: 0.5, ease: ease.enter });
  tl.tween(ringLeft, 0, { at: T.copy + 0.2, dur: T.cheap + 0.6 - T.copy, ease: ease.linear });
  tl.tween(serveOld, 1, { at: T.serve - 0.6, dur: 1.6, ease: ease.move });
  tl.tween(v2, 1, { at: T.changed, dur: 0.5, ease: ease.pop });
  tl.tween(stale, 1, { at: T.changed + 0.4, dur: 0.5, ease: ease.pop });
  tl.tween(cheapLbl, 1, { at: T.cheap, dur: 0.5, ease: ease.enter });
  tl.tween(honestLbl, 1, { at: T.honest, dur: 0.5, ease: ease.enter });
  tl.tween(refetch, 1, { at: T.honest + 0.4, dur: 1.2, ease: ease.move });

  // line 6: push inverts the deal
  for (const c of [ring, cheapLbl, honestLbl, stale, serveOld, grey]) tl.tween(c, 0, { at: T.l6, dur: 0.4, ease: ease.enter });
  tl.tween(pushLbl, 1, { at: T.push, dur: 0.5, ease: ease.enter });
  tl.tween(push, 1, { at: T.upload, dur: 1.4, ease: ease.move });
  tl.tween(link, 1, { at: T.links, dur: 0.7, ease: ease.draw });
  tl.tween(largeLbl, 1, { at: T.suits, dur: 0.5, ease: ease.enter });
  tl.tween(pullLbl, 1, { at: T.pullB, dur: 0.5, ease: ease.enter });

  // line 7: the bill; we dive into the origin
  for (const c of [pushLbl, largeLbl, pullLbl, link, near, push, v2]) tl.tween(c, 0, { at: T.l7, dur: 0.4, ease: ease.enter });
  tl.tween(view, V_LONDON, { at: T.l7, dur: 1.6, ease: ease.move });
  tl.tween(globeOp, 0, { at: T.l7 + 0.6, dur: 1.0, ease: ease.enter });
  tl.tween(bill, 1, { at: T.l7 + 0.7, dur: 0.8, ease: ease.move });
  tl.tween(clones, 0.2, { at: T.scaling, dur: 0.9, ease: ease.move });
  tl.tween(clones, 1, { at: T.cloned, dur: 1.2, ease: ease.move });
  tl.tween(statelessOn, 1, { at: T.stateless, dur: 0.5, ease: ease.enter });
  tl.tween(store, 1, { at: T.sessions, dur: 0.6, ease: ease.pop });
  tl.tween(db, 1, { at: T.downstream, dur: 0.6, ease: ease.pop });
  tl.tween(conns, 1, { at: T.downstream + 0.4, dur: T.simult + 0.6 - T.downstream - 0.4, ease: ease.linear });
  tl.tween(receipt, 1, { at: T.nothing, dur: 0.6, ease: ease.pop });
  tl.tween(outage, 1, { at: T.outage, dur: 0.5, ease: ease.enter });

  // line 8: back out to the whole route on one globe
  tl.tween(bill, 0, { at: T.l8, dur: 0.5, ease: ease.enter });
  tl.tween(view, V_WIDE, { at: T.l8, dur: 1.6, ease: ease.move });
  tl.tween(globeOp, 1, { at: T.l8, dur: 0.8, ease: ease.enter });
  tl.tween(route, 1, { at: T.l8 + 0.8, dur: 1.2, ease: ease.draw });
  tl.tween(stop1, 1, { at: T.nameB, dur: 0.5, ease: ease.pop });
  tl.tween(rider, 1, { at: T.nameB, dur: 0.6, ease: ease.move });
  tl.tween(stop2, 1, { at: T.edgeB, dur: 0.5, ease: ease.pop });
  tl.tween(rider, 2, { at: T.edgeB, dur: 0.8, ease: ease.move });
  tl.tween(stop3, 1, { at: T.balB, dur: 0.5, ease: ease.pop });
  tl.tween(rider, 3, { at: T.balB - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(stop4, 1, { at: T.statelessB, dur: 0.5, ease: ease.pop });
  tl.tween(rider, 4, { at: T.statelessB, dur: 0.8, ease: ease.move });

  return { tl, clk, view, globeOp, userPin, srvPin, out, back, trip, ladder, q, nameCard, resolved, shelf, q2, two, ttl, ttlLeft, geoOn, maint, tower, first, copy, paysLbl, near, second, grey, counters, closer, fewer, ring, ringLeft, serveOld, v2, stale, refetch, cheapLbl, honestLbl, push, pushLbl, link, largeLbl, pullLbl, bill, clones, statelessOn, store, db, conns, receipt, outage, route, rider, stop1, stop2, stop3, stop4, spin };
}
const scene = buildScene();

// ───────────────────────── helpers ─────────────────────────
const at = (pts: Spot[], u: number): Spot => {
  const i = clamp(u) * (pts.length - 1);
  const a = Math.floor(i);
  const b = Math.min(pts.length - 1, a + 1);
  const f = i - a;
  return { x: lerp(pts[a].x, pts[b].x, f), y: lerp(pts[a].y, pts[b].y, f), z: lerp(pts[a].z, pts[b].z, f) };
};

/** a name-server plate on the ladder */
function Plate({ x, y, w, label, lit, opacity }: { x: number; y: number; w: number; label: string; lit: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - 30} width={w} height={60} rx={10} fill={mix('#1c2733', '#2a3f52', lit)} stroke={mix(RIM, CLOCK, lit)} strokeOpacity={0.4 + 0.6 * lit} strokeWidth={2.5} />
      <Label x={x} y={y + 1} size={28} weight={700}>
        {label}
      </Label>
    </g>
  );
}

function Card({ x, y, text, opacity, color = '#f3ecdc', size = 24 }: { x: number; y: number; text: string; opacity: number; color?: string; size?: number }) {
  if (opacity <= 0.01) return null;
  const w = text.length * size * 0.62 + 28;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - size * 0.95} width={w} height={size * 1.9} rx={8} fill={color} stroke="#000" strokeOpacity={0.25} />
      <text x={x} y={y + 1} fontSize={size} fontFamily={MONO} fontWeight={700} fill="#1d232b" textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
    </g>
  );
}

function Cylinder({ x, y, w, h, color, opacity = 1, children }: { x: number; y: number; w: number; h: number; color: string; opacity?: number; children?: React.ReactNode }) {
  if (opacity <= 0.01) return null;
  const ry = w * 0.18;
  return (
    <g opacity={opacity}>
      <path d={`M${x - w / 2} ${y} V${y + h} A${w / 2} ${ry} 0 0 0 ${x + w / 2} ${y + h} V${y}`} fill={color} stroke={RIM} strokeOpacity={0.4} />
      <ellipse cx={x} cy={y} rx={w / 2} ry={ry} fill={mix(color, '#ffffff', 0.25)} stroke={RIM} strokeOpacity={0.5} />
      {[0.35, 0.7].map((f) => (
        <path key={f} d={`M${x - w / 2} ${y + h * f} A${w / 2} ${ry} 0 0 0 ${x + w / 2} ${y + h * f}`} fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={2} />
      ))}
      {children}
    </g>
  );
}

const LADDER = [
  { label: 'Root', y: 160 },
  { label: '.com', y: 280 },
  { label: 'Authoritative', y: 400 },
];
const LADDER_X = 150;

// line 7 layout
const N_CLONES = 20;
const CLONE_POS: P[] = Array.from({ length: N_CLONES }, (_, i) => [330 + (i % 10) * 46, i < 10 ? 190 : 330]);

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clk);
  const spin = s.get(scene.spin);
  const v0 = s.get(scene.view);
  const v: View = { ...v0, lon: v0.lon + 3 * Math.sin(spin * Math.PI * 2) * (v0.r < 400 ? 1 : 0.3) };
  const globeOp = s.get(scene.globeOp);
  const ny = project(v, NY[0], NY[1]);
  const ldn = project(v, LDN[0], LDN[1]);
  const edge = project(v, EDGE_AT[0], EDGE_AT[1]);
  const tor = project(v, TORONTO[0], TORONTO[1]);
  const paris = project(v, PARIS[0], PARIS[1]);
  const dallas = project(v, DALLAS[0], DALLAS[1]);
  const isNear = v.r > 450;
  const bill = s.get(scene.bill);

  const out = s.get(scene.out);
  const back = s.get(scene.back);
  const arcH = isNear ? 0.06 : 0.2;
  const outPts = out > 0.01 ? arcPoints(v, NY, LDN, arcH, 0, out) : [];
  const backPts = back > 0.01 ? arcPoints(v, LDN, NY, 0.0, 0, back) : [];

  const els: JSX.Element[] = [];

  // the trip out and back: one envelope rides it
  const trip = s.get(scene.trip);
  if (trip > 0 && trip < 1 && t < T.l1) {
    const pts = trip < 0.5 ? arcPoints(v, NY, LDN, arcH, 0, 1, 24) : arcPoints(v, LDN, NY, 0.0, 0, 1, 24);
    const p = at(pts, trip < 0.5 ? trip * 2 : trip * 2 - 1);
    els.push(<Envelope key="trip" x={p.x} y={p.y} w={46} />);
  }

  // line 3: first visitor's full trip, NY → London → back, a copy lands on the edge
  const first = s.get(scene.first);
  const tw = s.get(scene.tower);
  const towerH = isNear ? 150 : 70;
  const towerW = isNear ? 58 : 32;
  const shelfY = edge.y - towerH + 22 + towerW * 0.31 * 1;
  const copyAt: P = [edge.x, edge.y - towerH + 6];

  // second request: Toronto → edge, a short hop
  const second = s.get(scene.second);

  const firstPts = first > 0 && first < 1 ? (first < 0.5 ? arcPoints(v, NY, LDN, arcH, 0, 1, 24) : arcPoints(v, LDN, EDGE_AT, arcH * 0.5, 0, 1, 24)) : [];
  const firstP = firstPts.length ? at(firstPts, first < 0.5 ? first * 2 : first * 2 - 1) : null;

  const grey = s.get(scene.grey);
  const ringLeft = s.get(scene.ringLeft);
  const v2 = s.get(scene.v2);
  const stale = s.get(scene.stale);
  const refetch = s.get(scene.refetch);
  const push = s.get(scene.push);
  const copyLabel = refetch > 0.6 ? 'v2' : 'v1';

  // line 8: the route
  const route = s.get(scene.route);
  const rider = s.get(scene.rider);
  const legs: Spot[][] = [arcPoints(v, NY, EDGE_AT, 0.02, 0, 1, 12), arcPoints(v, EDGE_AT, LDN, 0.14, 0, 1, 40)];
  const balAt: P = [ldn.x + 30, ldn.y - 6];
  const srvAt: P = [ldn.x + 130, ldn.y - 6];

  return (
    <g>
      {/* ───── the globe ───── */}
      {globeOp > 0.01 && (
        <g opacity={globeOp}>
          <Sphere id={`${ID}-globe`} v={v} />
          <LandDots v={v} />

          {/* line 0 arcs */}
          {outPts.length > 1 && <path d={ptsPath(outPts)} fill="none" stroke={REQ} strokeWidth={5} strokeLinecap="round" opacity={1 - grey * 0.7} />}
          {backPts.length > 1 && <path d={ptsPath(backPts)} fill="none" stroke={REQ} strokeWidth={4} strokeLinecap="round" strokeDasharray="10 8" />}

          {/* line 2: geography and maintenance */}
          {s.get(scene.geoOn) > 0.01 && (() => {
            const g = s.get(scene.geoOn);
            const m = s.get(scene.maint);
            const nyTo = m < 0.5 ? arcPoints(v, NY, DALLAS, 0.02, 0, g) : arcPoints(v, NY, LDN, 0.1, 0, span(m, 0.5, 1));
            const paTo = arcPoints(v, PARIS, LDN, 0.01, 0, g);
            return (
              <g opacity={g}>
                <path d={ptsPath(nyTo)} fill="none" stroke={TXT} strokeWidth={3} strokeDasharray="6 6" />
                <path d={ptsPath(paTo)} fill="none" stroke={TXT} strokeWidth={3} strokeDasharray="6 6" />
                <Pin x={paris.x} y={paris.y} color={TXT} s={0.8} />
                <rect x={dallas.x - 12} y={dallas.y - 12} width={24} height={24} rx={4} fill={mix(RIGHT, '#6b7178', m)} stroke="#fff" strokeWidth={2} />
                {m > 0.01 && <path d={`M${dallas.x - 16} ${dallas.y - 16} L${dallas.x + 16} ${dallas.y + 16} M${dallas.x + 16} ${dallas.y - 16} L${dallas.x - 16} ${dallas.y + 16}`} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" opacity={m} />}
                <Label x={dallas.x + 14} y={dallas.y + 38} size={24} weight={700} color={m > 0.5 ? TROUBLE : TXT} halo anchor="end">
                  {m > 0.5 ? 'Maintenance' : 'Server 2'}
                </Label>
                <Label x={paris.x - 18} y={paris.y + 34} size={22} weight={600} halo anchor="end">
                  Europe user
                </Label>
              </g>
            );
          })()}

          {/* the edge tower and its copy */}
          {tw > 0.01 && edge.z > 0 && (
            <Tower id={`${ID}-tower`} x={edge.x} base={edge.y} h={towerH} w={towerW} rise={tw}>
              {s.get(scene.copy) > 0.01 && (
                <g>
                  <ClockRing cx={copyAt[0]} cy={copyAt[1]} r={isNear ? 46 : 20} left={ringLeft} opacity={s.get(scene.ring)} width={8} />
                  <FileIcon x={copyAt[0]} y={copyAt[1]} s={(isNear ? 56 : 24) * lerp(0.4, 1, s.get(scene.copy))} label={isNear ? copyLabel : undefined} opacity={s.get(scene.copy)} color={stale > 0.5 && refetch < 0.6 ? '#f3d9d9' : '#eef3f6'} />
                </g>
              )}
            </Tower>
          )}
          {void shelfY}

          {/* origin's file version */}
          {isNear && v2 > 0.01 && (
            <g>
              <FileIcon x={ldn.x} y={ldn.y - 64} s={56} label="v2" opacity={v2} color={mix('#ffffff', '#d5f5e6', v2)} />
              <circle cx={ldn.x} cy={ldn.y - 64} r={44 * (1 + (1 - v2) * 0.6)} fill="none" stroke={RIGHT} strokeWidth={3} opacity={(1 - v2) * 0.9} />
            </g>
          )}

          {/* pins */}
          <Pin x={ny.x} y={ny.y} color={REQ} opacity={s.get(scene.userPin) * (ny.z > 0 ? 1 : 0)} />
          <g opacity={s.get(scene.srvPin) * (ldn.z > 0 ? 1 : 0)}>
            <rect x={ldn.x - 13} y={ldn.y - 13} width={26} height={26} rx={5} fill={RIGHT} stroke="#fff" strokeWidth={2.5} />
          </g>
          {s.get(scene.near) > 0.01 && <Pin x={tor.x} y={tor.y} color={REQ} opacity={s.get(scene.near)} s={0.8} />}

          {/* the first visitor, the second request, the old copy served, the refetch, the push */}
          {firstP && <Envelope x={firstP.x} y={firstP.y} w={50} />}
          {first > 0.01 && first < 1 && (
            <path d={ptsPath(arcPoints(v, NY, LDN, arcH, 0, Math.min(1, first * 2)))} fill="none" stroke={REQ} strokeWidth={4} opacity={0.8} />
          )}
          {first > 0.5 && t < T.l4 + 0.4 && (
            <path d={ptsPath(arcPoints(v, LDN, EDGE_AT, arcH * 0.5, 0, Math.min(1, first * 2 - 1)))} fill="none" stroke={REQ} strokeWidth={4} strokeDasharray="10 8" opacity={0.8 * (1 - span(t, T.l4, T.l4 + 0.4))} />
          )}
          {first > 0.01 && t < T.l4 + 0.4 && (
            <g opacity={1 - span(t, T.l4, T.l4 + 0.4)}>
              {(() => {
                const m = at(arcPoints(v, NY, LDN, arcH, 0, 1, 24), 0.5);
                return (
                  <>
                    <Label x={m.x} y={m.y - 34} size={30} weight={800} halo>
                      56 ms
                    </Label>
                    <Label x={m.x} y={m.y + 50} size={26} weight={700} color={REQ} halo opacity={s.get(scene.paysLbl)}>
                      First visitor pays
                    </Label>
                  </>
                );
              })()}
            </g>
          )}
          {second > 0.01 && second < 1 && (() => {
            const pts = arcPoints(v, TORONTO, EDGE_AT, 0.03, 0, 1, 16);
            const p = second < 0.6 ? at(pts, second / 0.6) : at(pts, 1 - (second - 0.6) / 0.4);
            return <Envelope x={p.x} y={p.y} w={48} />;
          })()}
          {s.get(scene.serveOld) > 0.01 && s.get(scene.serveOld) < 1 && (() => {
            const u = s.get(scene.serveOld);
            const pts = arcPoints(v, TORONTO, EDGE_AT, 0.03, 0, 1, 16);
            const p = u < 0.5 ? at(pts, u / 0.5) : at(pts, 1 - (u - 0.5) / 0.5);
            return u < 0.5 ? <Envelope x={p.x} y={p.y} w={48} /> : <FileIcon x={p.x} y={p.y} s={58} label="v1" />;
          })()}
          {refetch > 0.01 && refetch < 1 && (() => {
            const pts = refetch < 0.5 ? arcPoints(v, EDGE_AT, LDN, 0.06, 0, 1, 24) : arcPoints(v, LDN, EDGE_AT, 0.06, 0, 1, 24);
            const p = at(pts, refetch < 0.5 ? refetch * 2 : refetch * 2 - 1);
            return refetch < 0.5 ? <Envelope x={p.x} y={p.y} w={46} /> : <FileIcon x={p.x} y={p.y} s={58} label="v2" />;
          })()}
          {push > 0.01 && push < 1 && (() => {
            const pts = arcPoints(v, LDN, EDGE_AT, 0.08, 0, 1, 24);
            const p = at(pts, push);
            return (
              <g>
                <path d={ptsPath(arcPoints(v, LDN, EDGE_AT, 0.08, 0, push))} fill="none" stroke={EDGE} strokeWidth={4} />
                <FileIcon x={p.x} y={p.y} s={70} label="big" />
              </g>
            );
          })()}
          {s.get(scene.link) > 0.01 && (
            <g opacity={s.get(scene.link) > 0 ? 1 : 0}>
              <path d={`M${tor.x} ${tor.y} Q${(tor.x + edge.x) / 2} ${tor.y - 120} ${edge.x} ${edge.y - towerH}`} fill="none" stroke={EDGE} strokeWidth={4} strokeDasharray="10 8" pathLength={1} strokeDashoffset={0} opacity={s.get(scene.link)} />
              <Label x={tor.x - 14} y={tor.y - 120} size={26} weight={700} color={EDGE} halo anchor="end" opacity={s.get(scene.link)}>
                link → edge
              </Label>
            </g>
          )}

          {/* line 8 route */}
          {route > 0.01 && (
            <g>
              <path d={ptsPath([...legs[0], ...legs[1]].slice(0, Math.max(2, Math.round(route * (legs[0].length + legs[1].length)))))} fill="none" stroke={REQ} strokeWidth={4} strokeLinecap="round" />
              <path d={`M${ldn.x} ${ldn.y} L${srvAt[0] - 20} ${srvAt[1]}`} stroke={REQ} strokeWidth={4} opacity={span(route, 0.9, 1)} />
              {/* balancer pair and servers, tiny, at the origin */}
              <g opacity={s.get(scene.stop3)}>
                <Door id={`${ID}-mini-a`} x={balAt[0] - 8} y={balAt[1] - 64} w={36} h={64} dialOn={0} name={0} />
                <Door id={`${ID}-mini-b`} x={balAt[0] + 34} y={balAt[1] - 64} w={36} h={64} dialOn={0} name={0} />
              </g>
              <g opacity={s.get(scene.stop4)}>
                {[0, 1, 2, 3].map((k) => (
                  <rect key={k} x={srvAt[0] + k * 24 - 18} y={srvAt[1] - 58} width={18} height={58} rx={3} fill="#6d8296" stroke={RIM} strokeOpacity={0.5} />
                ))}
              </g>
            </g>
          )}

          {/* labels on the globe */}
          <Label x={ny.x + (isNear ? -6 : 12)} y={ny.y + 38} size={28} weight={700} halo anchor={isNear ? 'middle' : 'start'} opacity={s.get(scene.userPin) * (1 - bill) * (t < T.l8 ? 1 : 0) * (isNear ? 1 - s.get(scene.near) * 0 : 1)}>
            Your user
          </Label>
          <Label x={ldn.x + 24} y={ldn.y + 2} size={28} weight={700} halo anchor="start" opacity={s.get(scene.srvPin) * (t < T.l8 ? 1 : 0) * (1 - v2 * (isNear ? 1 : 0))}>
            {t > T.origin - 0.2 && t < T.l7 ? 'Origin' : 'Your servers'}
          </Label>
          {isNear && v2 > 0.5 && (
            <Label x={ldn.x + 70} y={ldn.y - 64} size={28} weight={700} halo anchor="start">
              Origin
            </Label>
          )}
          <Label x={edge.x + 52} y={edge.y - towerH + 6} size={28} weight={700} color={EDGE} halo anchor="start" opacity={tw * (isNear ? 1 : 0) * (1 - s.get(scene.ring))}>
            Edge
          </Label>
          <Label x={tor.x - 20} y={tor.y - 2} size={24} weight={600} halo anchor="end" opacity={s.get(scene.near) * (t < T.l6 ? 1 : 0)}>
            Nearby user
          </Label>
          {stale > 0.01 && refetch < 0.6 && (
            <g transform={`translate(${copyAt[0] + 62},${copyAt[1] + 8}) rotate(-8)`} opacity={stale}>
              <rect x={0} y={-20} width={96} height={40} rx={6} fill="none" stroke={TROUBLE} strokeWidth={4} />
              <text x={48} y={2} fontSize={24} fontWeight={800} fill={TROUBLE} textAnchor="middle" dominantBaseline="middle">
                stale
              </text>
            </g>
          )}
          {isNear && s.get(scene.ring) > 0.01 && (
            <Label x={copyAt[0]} y={copyAt[1] - 74} size={26} weight={700} color={CLOCK} halo opacity={s.get(scene.ring)}>
              time to live
            </Label>
          )}
        </g>
      )}

      {/* ───── line 0 numbers ───── */}
      {(() => {
        const o = s.get(scene.out);
        const b = s.get(scene.back);
        if (o <= 0.01) return null;
        const mo = at(arcPoints(v, NY, LDN, arcH, 0, 1, 24), 0.5);
        const mb = at(arcPoints(v, LDN, NY, 0.0, 0, 1, 24), 0.5);
        return (
          <g>
            <Label x={mo.x - 20} y={mo.y - 30} size={28} weight={800} halo opacity={span(o, 0.5, 1)}>
              28 ms out
            </Label>
            <Label x={mb.x} y={mb.y + 36} size={28} weight={800} halo opacity={span(b, 0.5, 1)}>
              28 ms back
            </Label>
            <g opacity={span(b, 0.6, 1)}>
              <Label x={1080} y={250} size={96} weight={800} color={REQ}>
                56 ms
              </Label>
              <Label x={1080} y={320} size={30} weight={700}>
                round trip
              </Label>
              <Label x={1080} y={372} size={22} weight={500} color={MUTE}>
                5,585 km · light in fiber
              </Label>
            </g>
          </g>
        );
      })()}

      {/* ───── line 1: the ladder ───── */}
      {(() => {
        const lad = s.get(scene.ladder);
        const qv = s.get(scene.q);
        const nc = s.get(scene.nameCard);
        const res = s.get(scene.resolved);
        const els2: JSX.Element[] = [];
        if (lad > 0.01) {
          els2.push(<line key="rail" x1={LADDER_X} x2={LADDER_X} y1={LADDER[0].y} y2={LADDER[2].y} stroke={RIM} strokeWidth={4} opacity={0.4 * lad} />);
          LADDER.forEach((r, i) => {
            const lit = clamp(1 - Math.abs(qv - (i + 1)) * 1.4) * (qv < 4 ? 1 : 0);
            els2.push(<Plate key={r.label} x={LADDER_X} y={r.y} w={220} label={r.label} lit={lit} opacity={lad * clamp((lad * 3 - i) )} />);
          });
        }
        // the question card travels from the user up the ladder
        if (nc > 0.01 && qv <= 3) {
          const stops: P[] = [[ny.x - 90, ny.y - 64], [LADDER_X + 245, LADDER[0].y], [LADDER_X + 245, LADDER[1].y], [LADDER_X + 245, LADDER[2].y]];
          const i = Math.min(3, Math.floor(qv));
          const f = qv - i;
          const a = stops[i];
          const b = stops[Math.min(3, i + 1)];
          const p: P = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
          els2.push(<Card key="q" x={p[0]} y={p[1]} text="example.com ?" opacity={nc} />);
        }
        if (qv > 3.01) {
          const f = clamp(qv - 3);
          const p: P = [lerp(LADDER_X + 245, ny.x - 100, f), lerp(LADDER[2].y, ny.y - 64, f)];
          els2.push(<Card key="a" x={p[0]} y={p[1]} text="203.0.113.10" color={mix('#f3ecdc', '#c9f2df', res)} opacity={nc * (1 - s.get(scene.shelf))} />);
          els2.push(
            <Label key="ar" x={p[0]} y={p[1] - 46} size={24} weight={700} color={RIGHT} halo opacity={res * (1 - s.get(scene.shelf))}>
              A record (made-up)
            </Label>,
          );
        }
        return <g>{els2}</g>;
      })()}

      {/* ───── line 2: the shelf, browser and system ───── */}
      {s.get(scene.shelf) > 0.01 && (() => {
        const sh = s.get(scene.shelf);
        const two = s.get(scene.two);
        const q2 = s.get(scene.q2);
        const ttlOn = s.get(scene.ttl);
        const ttlLeft = s.get(scene.ttlLeft);
        const spots: { x: number; y: number; name: string; o: number }[] = [
          { x: 175, y: lerp(260, 200, two), name: 'Browser', o: 1 },
          { x: 175, y: 380, name: 'System', o: two },
        ];
        return (
          <g opacity={sh}>
            {spots.map((sp) =>
              sp.o > 0.01 ? (
                <g key={sp.name} opacity={sp.o}>
                  <line x1={sp.x - 120} x2={sp.x + 120} y1={sp.y + 26} y2={sp.y + 26} stroke={RIM} strokeWidth={5} strokeLinecap="round" opacity={0.6} />
                  <Card x={sp.x} y={sp.y} text="203.0.113.10" color="#c9f2df" opacity={1} />
                  <ClockRing cx={sp.x + 132} cy={sp.y} r={22} left={ttlLeft} opacity={ttlOn} width={6} />
                  <Label x={sp.x} y={sp.y + 58} size={24} weight={700} color={MUTE}>
                    {sp.name}
                  </Label>
                </g>
              ) : null,
            )}
            <Label x={175} y={110} size={28} weight={700} color={CLOCK} opacity={ttlOn}>
              TTL: time to live
            </Label>
            {q2 > 0.01 && q2 < 1 && (() => {
              const a: P = [ny.x - 60, ny.y];
              const b: P = [spots[0].x + 110, spots[0].y];
              const f = q2 < 0.5 ? q2 * 2 : 2 - q2 * 2;
              return <Card x={lerp(a[0], b[0], f)} y={lerp(a[1], b[1], f)} text="example.com ?" opacity={1} size={22} />;
            })()}
          </g>
        );
      })()}
      <Label x={1080} y={200} size={30} weight={700} opacity={s.get(scene.geoOn) * (1 - s.get(scene.maint))}>
        By geography
      </Label>
      <Label x={1080} y={200} size={30} weight={700} color={TROUBLE} opacity={s.get(scene.maint) * s.get(scene.geoOn)}>
        Around maintenance
      </Label>
      <Label x={1080} y={250} size={22} weight={500} color={MUTE} opacity={s.get(scene.geoOn)}>
        an example
      </Label>

      {/* ───── line 4 counters and words ───── */}
      {s.get(scene.counters) > 0.01 && (
        <g opacity={s.get(scene.counters)}>
          <Label x={ldn.x} y={ldn.y + 54} size={30} weight={800} halo>
            Origin heard: 1
          </Label>
          <Label x={edge.x + 40} y={edge.y + 60} size={30} weight={800} halo color={EDGE} anchor="start">
            Viewers served: 2
          </Label>
          <Label x={ldn.x} y={ldn.y + 94} size={22} weight={500} color={MUTE} halo>
            example counts
          </Label>
        </g>
      )}
      <Label x={edge.x - 20} y={edge.y - towerH - 50} size={32} weight={800} color={RIGHT} halo opacity={s.get(scene.closer)}>
        Closer for them
      </Label>
      <Label x={ldn.x} y={ldn.y - 80} size={32} weight={800} color={RIGHT} halo opacity={s.get(scene.fewer)}>
        Fewer for you
      </Label>

      {/* ───── line 5 words ───── */}
      <Label x={1040} y={470} size={34} weight={800} color={RIGHT} halo opacity={s.get(scene.cheapLbl)}>
        Cheap speed
      </Label>
      <Label x={1040} y={520} size={34} weight={800} color={TROUBLE} halo opacity={s.get(scene.honestLbl)}>
        Honest staleness
      </Label>

      {/* ───── line 6 words ───── */}
      <Label x={1020} y={430} size={34} weight={800} color={EDGE} halo opacity={s.get(scene.pushLbl)}>
        Push: you upload
      </Label>
      <Label x={1020} y={476} size={24} weight={600} halo opacity={s.get(scene.largeLbl)}>
        large files, over 100 MB, rarely change
      </Label>
      <Label x={1020} y={540} size={30} weight={700} color={MUTE} halo opacity={s.get(scene.pullLbl)}>
        Pull: fetched on demand
      </Label>

      {/* ───── line 7: the bill ───── */}
      {bill > 0.01 && (() => {
        const cl = s.get(scene.clones);
        const conns = s.get(scene.conns);
        const shown = Math.round(cl * (N_CLONES - 1)) + 1;
        const total = Math.round(conns * 200);
        const over = total > 100;
        const dbX = 1110;
        const dbY = 230;
        const k = lerp(0.6, 1, bill);
        return (
          <g opacity={bill} transform={`translate(0,40) translate(640,330) scale(${k}) translate(-640,-330)`}>
            <Door id={`${ID}-bal`} x={70} y={150} w={190} h={340} dialOn={1} dial={-90 + 10 * Math.sin(t)} nameSize={24} />
            {/* connections to the database */}
            {conns > 0.01 &&
              CLONE_POS.slice(0, shown).map(([x, y], i) => (
                <line key={`c${i}`} x1={x} y1={y + 40} x2={dbX - 85} y2={dbY + 120} stroke={over ? TROUBLE : RIM} strokeWidth={1.5} opacity={clamp(conns * 20 - i) * 0.45} />
              ))}
            {CLONE_POS.map(([x, y], i) =>
              i < shown ? (
                <g key={i}>
                  <Server id={`${ID}-c${i}`} x={x} y={y} w={36} h={96} fill={0} dot={1} />
                  <rect x={x - 11} y={y + 54} width={22} height={18} rx={3} fill="none" stroke={RIGHT} strokeWidth={2} opacity={s.get(scene.statelessOn)} />
                </g>
              ) : null,
            )}
            <Label x={470} y={470} size={28} weight={700} opacity={t > T.cloned ? 1 : 0}>
              Cloned
            </Label>
            <Label x={600} y={470} size={28} weight={700} color={RIGHT} opacity={s.get(scene.statelessOn)}>
              stateless
            </Label>
            <Cylinder x={860} y={140} w={120} h={100} color="#2d5a4a" opacity={s.get(scene.store)}>
              <Label x={860} y={110} size={26} weight={700} color={RIGHT}>
                Sessions
              </Label>
            </Cylinder>
            <Cylinder x={dbX} y={dbY} w={170} h={170} color="#3b4656" opacity={s.get(scene.db)}>
              <Label x={dbX} y={dbY + 214} size={28} weight={700}>
                Database
              </Label>
              <Label x={dbX} y={dbY + 250} size={22} weight={500} color={MUTE}>
                typically 100 connections
              </Label>
              <Label x={dbX} y={dbY + 96} size={44} weight={800} color={over ? TROUBLE : TXT}>
                {`${total}`}
              </Label>
              <Label x={dbX} y={dbY + 138} size={24} weight={700} color={over ? TROUBLE : MUTE}>
                of 100
              </Label>
            </Cylinder>
            <Label x={dbX} y={dbY - 64} size={22} weight={500} color={MUTE} opacity={s.get(scene.db)}>
              an example: 20 × 10 = 200
            </Label>
          </g>
        );
      })()}
      {s.get(scene.receipt) > 0.01 && (
        <g opacity={s.get(scene.receipt) * bill}>
          <Label x={640} y={68} size={44} weight={800}>
            Nothing was free
          </Label>
          <Label x={640} y={112} size={28} weight={600} color={MUTE} opacity={s.get(scene.outage)}>
            just cheaper than the outage
          </Label>
        </g>
      )}

      {/* ───── line 8 stops ───── */}
      {route > 0.01 && (() => {
        const all = [...legs[0], ...legs[1]];
        let p: Spot;
        if (rider <= 1) p = { x: ny.x, y: ny.y - 4 * rider, z: 1 };
        else if (rider <= 2) p = at(legs[0], rider - 1);
        else if (rider <= 3) p = at(legs[1], rider - 2);
        else p = { x: lerp(ldn.x, srvAt[0] - 20, rider - 3), y: lerp(ldn.y, srvAt[1] - 20, rider - 3), z: 1 };
        void all;
        return (
          <g>
            <Label x={ny.x - 30} y={ny.y + 40} size={28} weight={700} halo opacity={s.get(scene.stop1)} anchor="end">
              name → address
            </Label>
            <Label x={edge.x + 6} y={edge.y - towerH - 26} size={28} weight={700} color={EDGE} halo opacity={s.get(scene.stop2)}>
              edge
            </Label>
            <Label x={balAt[0] + 30} y={balAt[1] - 94} size={28} weight={700} halo opacity={s.get(scene.stop3)}>
              balancer
            </Label>
            <Label x={srvAt[0] + 36} y={srvAt[1] + 30} size={28} weight={700} halo opacity={s.get(scene.stop4)} anchor="middle">
              stateless servers
            </Label>
            <Envelope x={p.x} y={p.y - 18} w={44} opacity={route} />
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
