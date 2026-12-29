// Sovereign Agent Mesh, chapter 3: a turning globe of peers and the node's provider table; one interest key finds the tool, the slow path asks everyone.
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BAD,
  Backdrop,
  CastDefs,
  Cross,
  FlowPath,
  GOLD,
  GOLD_LIT,
  GREY,
  GREY_DEEP,
  Glow,
  INK,
  KeyIcon,
  Label,
  Lens,
  NODE_LIT,
  NodeBox,
  OK,
  PROV,
  PROV_LIT,
  Padlock,
  ROUTER_LIT,
  SOFT,
  Strike,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  textWidth,
  ui,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const UID = 'sam-sovereign-agent-mesh-3';

// ── the globe of peers ────────────────────────────────────────────────────
const GLOBE_A = { x: 470, y: 290, r: 205 };
const GLOBE_C = { x: 310, y: 280, r: 150 }; // line 7, the fast path half
const TILT = -14;
const rotAt = (t: number) => -30 + t * 1.0;
const N_PEERS = 96;
const PEERS: [number, number][] = Array.from({ length: N_PEERS }, (_, i) => {
  const lat = (Math.asin(1 - (2 * (i + 0.5)) / N_PEERS) * 180) / Math.PI;
  const lon = ((((i * 137.508) % 360) + 360) % 360) - 180;
  return [lon, lat];
});
const PROVIDER: [number, number] = [4, 20];
const visibleAt = (p: [number, number], t: number) => geoDistance(p, [-rotAt(t), -TILT]) < Math.PI / 2 - 0.25;
// the front peers that pour their tool lists out on line 0, and the candidates of line 5
const POURERS = PEERS.map((p, i) => ({ p, i })).filter(({ p }) => visibleAt(p, 1.5) && Math.abs(p[1]) < 55).filter((_, k) => k % 2 === 0).slice(0, 14);
const CANDIDATES = PEERS.map((p, i) => ({ p, i })).filter(({ p }) => visibleAt(p, 37) && Math.abs(p[1]) < 50 && geoDistance(p, PROVIDER) > 0.3).filter((_, k) => k % 3 === 0).slice(0, 11);
const graticule = geoGraticule10();

// ── the provider table ────────────────────────────────────────────────────
const TABLE = { x: 715, y: 70, w: 510, h: 410 };
const CARD = { x: 735, y: 138, w: 470, h: 206 };
const FIELDS = [
  { key: 'service', value: 'code-reviewer' },
  { key: 'tool key', value: 'review_pr' },
  { key: 'labels', value: 'team = docs' },
  { key: 'load', value: 'unknown' },
];
const fieldY = (i: number) => CARD.y + 34 + i * 46;
const NODE_P = { x: 110, y: 290, size: 104 };
const NODE_C = { x: 92, y: 280, size: 84 };
const SEARCH = { x: 160, y: 430 };

// ── the example peer, opened ──────────────────────────────────────────────
const PEER = { x: 150, y: 80, w: 980, h: 392 };
const SERVICES = [
  { name: 'code-reviewer', mcp: true, y: 196, tools: ['review_pr'] },
  { name: 'docs-search', mcp: true, y: 300, tools: ['search_docs', 'fetch_page'] },
  { name: 'metrics', mcp: false, y: 404, tools: [] as string[] },
];

// ── the slow path ─────────────────────────────────────────────────────────
const QUEUE_N = 18;
const SLOT_N = 8;
const SLOT_W = 58;
const SLOT_GAP = 10;
const SLOT_X0 = 930 - (SLOT_N * SLOT_W + (SLOT_N - 1) * SLOT_GAP) / 2 + SLOT_W / 2;
const SLOT_Y = 270;
const QUEUE_Y = 150;
const queueX = (i: number) => 660 + i * 31;
const ANNOUNCE_EVERY = 10;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const enter = tl.channel('enter', 0);
  tl.tween(enter, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const meshLbl = tl.channel('meshLbl', 0);
  tl.tween(meshLbl, 1, { at: voice.on(0, 'mesh') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(meshLbl, 0, { at: voice.on(1, 'provider') - 0.3, dur: 0.4, ease: ease.move });

  // line 0: every peer pouring its tool list at the node: struck out; the table waits empty
  const pour = tl.channel('pour', 0);
  tl.tween(pour, 1, { at: voice.on(0, 'dump') - 0.1, dur: 1.2, ease: ease.linear });
  const pourX = tl.channel('pourX', 0);
  tl.tween(pourX, 1, { at: voice.on(0, 'every node') - 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(pour, 2, { at: voice.on(0, 'it waits') - 0.1, dur: 0.6, ease: ease.move });
  const table = tl.channel('table', 0);
  tl.tween(table, 1, { at: voice.on(0, 'into') - 0.1, dur: 0.6, ease: ease.enter });
  const empty = tl.channel('empty', 0);
  tl.tween(empty, 1, { at: voice.on(0, 'waits') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(empty, 0, { at: voice.on(1, 'announces') - 0.05, dur: 0.3, ease: ease.move });

  // line 1: a provider announces; four fields fill in; it repeats every 10 seconds
  const prov = tl.channel('prov', 0);
  tl.tween(prov, 1, { at: voice.on(1, 'provider') - 0.1, dur: 0.5, ease: ease.pop });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(1, 'announces') - 0.05, dur: 0.9, ease: ease.move });
  const f = [voice.on(1, 'service'), voice.on(1, 'tool keys'), voice.on(1, 'labels'), voice.on(1, 'hint')].map((at, i) => {
    const ch = tl.channel(`f${i}`, 0);
    tl.tween(ch, 1, { at: at - 0.05, dur: 0.45, ease: ease.enter });
    return ch;
  });
  const every = tl.channel('every', 0);
  tl.tween(every, 1, { at: voice.end(1) - 0.2, dur: 0.5, ease: ease.enter });
  const announceStart = voice.on(1, 'announces');

  // line 2: a search for one tool lights a single interest key
  const search = tl.channel('search', 0);
  tl.tween(search, 1, { at: voice.on(2, 'local search') - 0.1, dur: 0.5, ease: ease.enter });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(2, 'review') - 0.05, dur: 1.0, ease: ease.move });
  const interest = tl.channel('interest', 0);
  tl.tween(interest, 1, { at: voice.on(2, 'single') - 0.1, dur: 0.6, ease: ease.enter });
  const interestLbl = tl.channel('interestLbl', 0);
  tl.tween(interestLbl, 1, { at: voice.on(2, 'interest') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(interestLbl, 0, { at: voice.at(3) + 0.5, dur: 0.4, ease: ease.move });
  tl.tween(search, 0, { at: voice.on(2, 'review') + 0.95, dur: 0.3, ease: ease.move });

  // line 3: one thread to one key; the cost follows interest, not mesh size
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(3, 'subscribes') - 0.1, dur: 1.0, ease: ease.draw });
  const hush = tl.channel('hush', 0);
  tl.tween(hush, 1, { at: voice.on(3, 'only') - 0.1, dur: 0.8, ease: ease.move });
  const costLbl = tl.channel('costLbl', 0);
  tl.tween(costLbl, 1, { at: voice.on(3, 'cost') - 0.1, dur: 0.5, ease: ease.enter });
  const sizeLbl = tl.channel('sizeLbl', 0);
  tl.tween(sizeLbl, 1, { at: voice.on(3, 'mesh') - 0.15, dur: 0.4, ease: ease.enter });
  const sizeX = tl.channel('sizeX', 0);
  tl.tween(sizeX, 1, { at: voice.on(3, 'size') - 0.05, dur: 0.5, ease: ease.draw });
  const l3out = tl.channel('l3out', 0);
  tl.tween(l3out, 1, { at: voice.at(4) + 0.05, dur: 0.5, ease: ease.move });

  // line 4: fresh means under 30 seconds; it is a hint where to go, not permission
  const fresh = tl.channel('fresh', 0);
  tl.tween(fresh, 1, { at: voice.on(4, 'fresh') - 0.1, dur: 0.5, ease: ease.enter });
  const hint = tl.channel('hint', 0);
  tl.tween(hint, 1, { at: voice.on(4, 'routing') - 0.1, dur: 0.9, ease: ease.draw });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(4, 'never') - 0.1, dur: 0.5, ease: ease.pop });

  // line 5: the fast path is empty; discovery fans out to the candidates and asks for catalogs
  const vanish = tl.channel('vanish', 0);
  tl.tween(vanish, 1, { at: voice.on(5, 'fast') - 0.1, dur: 0.7, ease: ease.move });
  const nothing = tl.channel('nothing', 0);
  tl.tween(nothing, 1, { at: voice.on(5, 'empty') - 0.1, dur: 0.5, ease: ease.enter });
  const fan = tl.channel('fan', 0);
  tl.tween(fan, 1, { at: voice.on(5, 'fans') - 0.15, dur: 1.0, ease: ease.linear });
  const clip = tl.channel('clip', 0);
  tl.tween(clip, 1, { at: voice.on(5, 'asks') - 0.1, dur: 1.2, ease: ease.linear });
  const askLbl = tl.channel('askLbl', 0);
  tl.tween(askLbl, 1, { at: voice.on(5, 'asks') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(askLbl, 0, { at: voice.at(6) + 0.6, dur: 0.4, ease: ease.move });

  // line 6: one peer opens up: its services, every tool service opened, then the filter
  const peer = tl.channel('peer', 0);
  tl.tween(peer, 1, { at: voice.at(6) - 0.05, dur: 1.1, ease: ease.move });
  const svc = tl.channel('svc', 0);
  tl.tween(svc, 1, { at: voice.on(6, 'lists') - 0.1, dur: 0.9, ease: ease.linear });
  const lensP = tl.channel('lensP', { x: 560, y: SERVICES[0].y, o: 0 });
  tl.tween(lensP, { x: 560, y: SERVICES[0].y, o: 1 }, { at: voice.on(6, 'then') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lensP, { x: 560, y: SERVICES[1].y, o: 1 }, { at: voice.on(6, 'every') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(lensP, { x: 560, y: SERVICES[1].y, o: 0 }, { at: voice.on(6, 'service#2') + 0.2, dur: 0.4, ease: ease.move });
  const open0 = tl.channel('open0', 0);
  tl.tween(open0, 1, { at: voice.on(6, 'tools') - 0.1, dur: 0.6, ease: ease.enter });
  const open1 = tl.channel('open1', 0);
  tl.tween(open1, 1, { at: voice.on(6, 'every') + 0.2, dur: 0.6, ease: ease.enter });
  const openLbl = tl.channel('openLbl', 0);
  tl.tween(openLbl, 1, { at: voice.on(6, 'every') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(openLbl, 0, { at: voice.on(6, 'finds') - 0.1, dur: 0.3, ease: ease.move });
  const mcpLbl = tl.channel('mcpLbl', 0);
  tl.tween(mcpLbl, 1, { at: voice.on(6, 'Model') - 0.1, dur: 0.5, ease: ease.enter });
  const filter = tl.channel('filter', 0);
  tl.tween(filter, 1, { at: voice.on(6, 'finds') - 0.05, dur: 1.2, ease: ease.move });
  const filterLbl = tl.channel('filterLbl', 0);
  tl.tween(filterLbl, 1, { at: voice.on(6, 'finds') - 0.05, dur: 0.4, ease: ease.enter });

  // line 7: fast path against slow path
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.at(7) - 0.1, dur: 1.2, ease: ease.move });
  const queue = tl.channel('queue', 0);
  tl.tween(queue, 1, { at: voice.on(7, 'asks') - 0.1, dur: 1.5, ease: ease.linear });
  const slots = tl.channel('slots', 0);
  tl.tween(slots, 1, { at: voice.on(7, 'eight') - 0.1, dur: 0.8, ease: ease.move });
  const timers = tl.channel('timers', 0);
  tl.tween(timers, 1, { at: voice.on(7, 'five') - 0.1, dur: 0.5, ease: ease.enter });
  const timerStart = voice.on(7, 'five') - 0.1;

  return {
    tl, life, enter, meshLbl, pour, pourX, table, empty, prov, card, f, every, announceStart, search, fly, interest,
    interestLbl, thread, hush, costLbl, sizeLbl, sizeX, l3out, fresh, hint, lock, vanish, nothing, fan, clip, askLbl,
    peer, svc, lensP, open0, open1, openLbl, mcpLbl, filter, filterLbl, split, queue, slots, timers, timerStart,
  };
}
const scene = buildScene();

/** last announcement time at or before t, from the provider's start; -1 before the first */
function lastAnnounce(t: number): number {
  if (t < scene.announceStart) return -1;
  return scene.announceStart + Math.floor((t - scene.announceStart) / ANNOUNCE_EVERY) * ANNOUNCE_EVERY;
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const breathe = 0.5 + 0.5 * Math.sin(t * 1.7);
  const enter = s.get(scene.enter);
  const split = smooth(s.get(scene.split));
  const peer = s.get(scene.peer);
  const peerU = smooth(Math.min(1, peer));
  const peerOut = split; // the opened peer folds away into the result row on line 7
  const globeO = enter * (1 - clamp01(peerU * 1.5) * (1 - split));
  const G = { x: lerp(GLOBE_A.x, GLOBE_C.x, split), y: lerp(GLOBE_A.y, GLOBE_C.y, split), r: lerp(GLOBE_A.r, GLOBE_C.r, split) };
  const nodeP = { x: lerp(NODE_P.x, NODE_C.x, split), y: lerp(NODE_P.y, NODE_C.y, split), size: lerp(NODE_P.size, NODE_C.size, split) };
  const proj = geoOrthographic().scale(G.r).translate([G.x, G.y]).rotate([rotAt(t), TILT]);
  const centre: [number, number] = [-rotAt(t), -TILT];
  const path = geoPath(proj);
  const at = (p: [number, number]): { x: number; y: number; z: number } => {
    const xy = proj(p) ?? [G.x, G.y];
    return { x: xy[0], y: xy[1], z: Math.cos(geoDistance(p, centre)) };
  };
  const hush = s.get(scene.hush) * (1 - s.get(scene.vanish));
  const fan = s.get(scene.fan);
  const clip = s.get(scene.clip);
  const fanOut = clamp01(peerU * 2);

  // the provider dot
  const prov = s.get(scene.prov) * (1 - s.get(scene.vanish));
  const pv = at(PROVIDER);
  // announcement pulses, every 10 seconds, until the fast path empties
  const la = lastAnnounce(t);
  const vanish = s.get(scene.vanish);
  const pulseAge = la < 0 ? 99 : t - la;
  const pulse = la >= 0 && vanish < 0.5 ? clamp01(1 - pulseAge / 1.6) : 0;
  const age = la < 0 ? 0 : pulseAge; // seconds since the last announcement

  const table = s.get(scene.table) * (1 - fanOut);
  const card = s.get(scene.card) * (1 - vanish);
  const interest = s.get(scene.interest) * (1 - vanish);
  const fresh = s.get(scene.fresh) * (1 - vanish);
  const l3out = s.get(scene.l3out);

  // the search word flying into the table
  const fly = s.get(scene.fly);
  const flyFrom: Pt = [SEARCH.x + 36, SEARCH.y];
  const flyTo: Pt = [CARD.x + 170 + 60, fieldY(1)];
  const flyP: Pt = [lerp(flyFrom[0], flyTo[0], smooth(fly)), lerp(flyFrom[1], flyTo[1], smooth(fly)) - 160 * Math.sin(Math.PI * fly)];

  // the opened peer card grows from a candidate dot
  const cand0 = at(CANDIDATES[3]?.p ?? PROVIDER);
  const pk = lerp(0.04, 1, peerU) * (1 - peerOut * 0.0);
  const peerBox = {
    x: lerp(cand0.x, PEER.x, peerU),
    y: lerp(cand0.y, PEER.y, peerU),
    w: PEER.w * pk,
    h: PEER.h * pk,
  };
  const peerO = clamp01(peer * 3) * (1 - clamp01(split * 1.6));
  const svc = s.get(scene.svc);
  const filter = s.get(scene.filter);
  const filterX = lerp(PEER.x, PEER.x + PEER.w, smooth(filter));
  const keep = (i: number) => (i === 0 ? 1 : 1 - clamp01((filterX - 200 - (i === 2 ? 0 : 0)) / 200) * clamp01(filter * 3));

  // slow path
  const queue = s.get(scene.queue);
  const slots = s.get(scene.slots);
  const timers = s.get(scene.timers);
  const hand = ((t - scene.timerStart) / 5) * Math.PI * 2; // one turn every 5 seconds

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <radialGradient id={`${UID}-globe`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#2b3e56" />
          <stop offset="0.6" stopColor="#152234" />
          <stop offset="1" stopColor="#0a121d" />
        </radialGradient>
      </defs>
      <Backdrop uid={UID} x={600} y={300} />

      {/* ── the globe of peers */}
      {globeO > 0.001 ? (
        <g opacity={globeO}>
          <Glow uid={UID} x={G.x} y={G.y} r={G.r * 1.45} tone="router" o={0.35} />
          <circle cx={G.x} cy={G.y} r={G.r} fill={`url(#${UID}-globe)`} />
          <path d={path(graticule) ?? ''} fill="none" stroke={ROUTER_LIT} strokeOpacity={0.12} strokeWidth={1.2} />
          <circle cx={G.x} cy={G.y} r={G.r} fill="none" stroke={ROUTER_LIT} strokeOpacity={0.5} strokeWidth={2.5} />
          {PEERS.map((p, i) => {
            const q = at(p);
            if (q.z <= 0.02) return null;
            const isCand = CANDIDATES.some((c) => c.i === i);
            const candU = isCand ? clamp01(fan * 1.4 - CANDIDATES.findIndex((c) => c.i === i) * 0.04) : 0;
            const sz = lerp(3, 7.5, q.z) * (G.r / GLOBE_A.r);
            const o = lerp(0.25, 0.95, q.z) * (1 - 0.7 * hush);
            if (candU > 0.01) {
              const b = sz * 1.9;
              return (
                <g key={i} opacity={lerp(0.5, 1, q.z)}>
                  <rect x={q.x - b} y={q.y - b} width={b * 2} height={b * 2} rx={b * 0.35} fill={mix('#3a4454', '#6a3009', candU)} stroke={mix('#8d9bb0', PROV_LIT, candU)} strokeWidth={2} />
                </g>
              );
            }
            return <circle key={i} cx={q.x} cy={q.y} r={sz} fill={GREY} opacity={o} />;
          })}
          {/* the provider */}
          {prov > 0.001 && pv.z > 0 ? (
            <g>
              <circle cx={pv.x} cy={pv.y} r={14 + 70 * (1 - pulse)} fill="none" stroke={PROV_LIT} strokeWidth={3} opacity={pulse * 0.9} />
              <Glow uid={UID} x={pv.x} y={pv.y} r={50} tone="prov" o={prov * (0.6 + 0.3 * breathe)} />
              <rect x={pv.x - 13 * prov} y={pv.y - 13 * prov} width={26 * prov} height={26 * prov} rx={6} fill={PROV} stroke={PROV_LIT} strokeWidth={2.5} />
            </g>
          ) : null}
        </g>
      ) : null}
      <Label x={GLOBE_A.x} y={GLOBE_A.y} text="the mesh" size={32} color={SOFT} o={s.get(scene.meshLbl) * globeO} />
      {prov > 0.001 ? (
        <g opacity={prov * globeO * (1 - split)}>
          <Label x={pv.x} y={pv.y + 40} text="provider" size={28} color={PROV_LIT} />
          <Label x={pv.x} y={pv.y + 74} text="every 10 s" size={24} color={PROV_LIT} weight={500} o={s.get(scene.every)} />
        </g>
      ) : null}

      {/* line 0: every peer pouring its tools at the node — not how it works */}
      {s.get(scene.pour) > 0.001 && s.get(scene.pour) < 2 ? (
        <g opacity={1 - clamp01(s.get(scene.pour) - 1)}>
          {POURERS.map(({ p }, i) => {
            const q = at(p);
            const to: Pt = [TABLE.x - 6, TABLE.y + 60 + (i / (POURERS.length - 1)) * (TABLE.h - 120)];
            const u = clamp01(s.get(scene.pour) * 1.6 - i * 0.04);
            const red = s.get(scene.pourX);
            return (
              <line key={i} x1={q.x} y1={q.y} x2={lerp(q.x, to[0], u)} y2={lerp(q.y, to[1], u)} stroke={mix('#8d9bb0', BAD, red)} strokeWidth={2.5} strokeDasharray="6 8" strokeDashoffset={-t * 60} opacity={0.75} />
            );
          })}
          <Cross x={695} y={GLOBE_A.y} r={30} u={s.get(scene.pourX)} />
        </g>
      ) : null}

      {/* ── the node */}
      <NodeBox uid={UID} x={nodeP.x} y={nodeP.y} size={nodeP.size} o={enter * (1 - clamp01(peerU * 1.5) * (1 - split))} glow={0.4 + 0.2 * breathe}>
        <KeyIcon x={nodeP.x} y={nodeP.y} s={nodeP.size / 160} />
      </NodeBox>
      <Label x={nodeP.x} y={nodeP.y - nodeP.size / 2 - 26} text="node" size={28} color={NODE_LIT} o={enter * (1 - clamp01(peerU * 1.5) * (1 - split))} />

      {/* the search */}
      {s.get(scene.search) > 0.001 ? (
        <g opacity={s.get(scene.search)}>
          <rect x={SEARCH.x - 108} y={SEARCH.y - 24} width={216} height={48} rx={24} fill="#1b2433" stroke={GOLD_LIT} strokeWidth={2.5} />
          <circle cx={SEARCH.x - 84} cy={SEARCH.y - 3} r={8} fill="none" stroke={GOLD_LIT} strokeWidth={3} />
          <line x1={SEARCH.x - 78} y1={SEARCH.y + 3} x2={SEARCH.x - 71} y2={SEARCH.y + 10} stroke={GOLD_LIT} strokeWidth={3} strokeLinecap="round" />
          <Label x={SEARCH.x - 58} y={SEARCH.y + 1} text="review_pr" size={24} family={mono} anchor="start" color={INK} halo={false} o={fly > 0.02 ? 0 : 1} />
          <Label x={SEARCH.x} y={SEARCH.y - 46} text="find" size={26} color={GOLD_LIT} />
        </g>
      ) : null}
      {fly > 0.02 && fly < 0.98 ? <Label x={flyP[0]} y={flyP[1]} text="review_pr" size={26} family={mono} color={GOLD_LIT} /> : null}

      {/* the one thread: node → the provider's key */}
      <FlowPath d={`M ${nodeP.x + nodeP.size / 2 + 4} ${nodeP.y} Q ${(nodeP.x + pv.x) / 2} ${pv.y - 90} ${pv.x - 12} ${pv.y}`} u={s.get(scene.thread) * (1 - vanish)} flow={t * 40} color={GOLD} w={4} o={globeO} len={600} />
      {s.get(scene.thread) > 0.5 && vanish < 1 ? (
        <g opacity={clamp01(s.get(scene.thread) * 2 - 1) * (1 - l3out) * globeO}>
          <rect x={(nodeP.x + pv.x) / 2 - 42} y={pv.y - 98} width={84} height={40} rx={20} fill="#2a2010" stroke={GOLD} strokeWidth={2.5} />
          <Label x={(nodeP.x + pv.x) / 2} y={pv.y - 77} text="1 key" size={24} color={GOLD_LIT} halo={false} />
        </g>
      ) : null}
      <Label x={GLOBE_A.x} y={58} text="cost = keys I ask for" size={32} color={GOLD_LIT} o={s.get(scene.costLbl) * (1 - l3out)} />
      {s.get(scene.sizeLbl) > 0.001 ? (
        <g opacity={s.get(scene.sizeLbl) * (1 - l3out)}>
          <Label x={GLOBE_A.x + 40} y={GLOBE_A.y + 110} text="mesh size" size={30} color={SOFT} />
          <Strike x1={GLOBE_A.x + 40 - 78} y1={GLOBE_A.y + 110} x2={GLOBE_A.x + 40 + 78} y2={GLOBE_A.y + 110} u={s.get(scene.sizeX)} w={5} />
        </g>
      ) : null}

      {/* ── the provider table */}
      {table > 0.001 ? (
        <g opacity={table}>
          <rect x={TABLE.x} y={TABLE.y} width={TABLE.w} height={TABLE.h} rx={20} fill="#0f1826" stroke={NODE_LIT} strokeOpacity={0.55} strokeWidth={3} />
          <rect x={TABLE.x} y={TABLE.y} width={TABLE.w} height={50} rx={20} fill={NODE_LIT} opacity={0.12} />
          <Label x={TABLE.x + TABLE.w / 2} y={TABLE.y + 28} text="node's provider table" size={28} color={NODE_LIT} />
          <Label x={TABLE.x + TABLE.w / 2} y={TABLE.y + 200} text="empty until" size={32} color={SOFT} o={s.get(scene.empty)} />
          <Label x={TABLE.x + TABLE.w / 2} y={TABLE.y + 240} text="someone asks" size={32} color={SOFT} o={s.get(scene.empty)} />
          <Label x={TABLE.x + TABLE.w / 2} y={TABLE.y + 210} text="fast path: nothing" size={32} color={BAD} o={s.get(scene.nothing)} />
          {/* the one provider entry */}
          {card > 0.001 ? (
            <g opacity={clamp01(card * 2)} transform={`translate(${(1 - smooth(card)) * -80} 0)`}>
              <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={14} fill="#1c1408" stroke={PROV_LIT} strokeOpacity={0.4 + 0.6 * pulse} strokeWidth={2.5 + 2 * pulse} />
              {FIELDS.map((fd, i) => {
                const u = s.get(scene.f[i]);
                const isKey = i === 1;
                const dim = 1 - 0.55 * interest * (isKey ? 0 : 1);
                return (
                  <g key={fd.key} opacity={u * dim}>
                    {isKey && interest > 0.01 ? (
                      <rect x={CARD.x + 10} y={fieldY(i) - 21} width={CARD.w - 20} height={42} rx={10} fill={GOLD} opacity={0.22 * interest} stroke={GOLD_LIT} strokeOpacity={interest} strokeWidth={2.5} />
                    ) : null}
                    <Label x={CARD.x + 22} y={fieldY(i)} text={fd.key} size={22} anchor="start" color={isKey && interest > 0.5 ? GOLD_LIT : SOFT} halo={false} />
                    <Label x={CARD.x + 170} y={fieldY(i) + 1} text={fd.value} size={27} anchor="start" family={i === 3 ? ui : mono} color={i === 3 ? SOFT : INK} halo={false} />
                  </g>
                );
              })}
              {/* age since the last announcement, on a 30-second dial */}
              {fresh > 0.001 ? (
                <g opacity={fresh}>
                  <circle cx={CARD.x + CARD.w - 40} cy={fieldY(0)} r={20} fill="none" stroke={OK} strokeOpacity={0.3} strokeWidth={6} />
                  <path
                    d={(() => {
                      const a = Math.min(age / 30, 0.999) * Math.PI * 2;
                      const cx = CARD.x + CARD.w - 40;
                      const cy = fieldY(0);
                      return `M ${cx} ${cy - 20} A 20 20 0 ${a > Math.PI ? 1 : 0} 1 ${cx + 20 * Math.sin(a)} ${cy - 20 * Math.cos(a)}`;
                    })()}
                    fill="none"
                    stroke={OK}
                    strokeWidth={6}
                    strokeLinecap="round"
                  />
                </g>
              ) : null}
            </g>
          ) : null}
          <Label x={CARD.x + CARD.w - 8} y={CARD.y + CARD.h + 22} text="an example" size={22} anchor="end" color={SOFT} weight={500} o={clamp01(card * 2)} />
          <Label x={TABLE.x + TABLE.w / 2} y={CARD.y + CARD.h + 62} text="one interest key" size={30} color={GOLD_LIT} o={s.get(scene.interestLbl)} />
          <Label x={TABLE.x + 30} y={CARD.y + CARD.h + 62} text="fresh = under 30 s" size={28} anchor="start" color={OK} o={fresh} />
          <Label x={TABLE.x + 30} y={CARD.y + CARD.h + 102} text="a hint where to go" size={26} anchor="start" color={GOLD_LIT} o={s.get(scene.hint) * (1 - vanish)} />
          <Padlock x={TABLE.x + 288} y={CARD.y + CARD.h + 100} s={0.6} o={s.get(scene.lock) * (1 - vanish)} color={BAD} />
          <Label x={TABLE.x + 312} y={CARD.y + CARD.h + 104} text="not permission" size={26} anchor="start" color={BAD} o={s.get(scene.lock) * (1 - vanish)} />
        </g>
      ) : null}
      {/* the routing hint: the entry points back at its provider */}
      <FlowPath d={`M ${CARD.x - 6} ${fieldY(0)} Q ${(CARD.x + pv.x) / 2} ${pv.y - 120} ${pv.x + 18} ${pv.y - 6}`} u={s.get(scene.hint) * (1 - vanish)} color={GOLD_LIT} w={3} o={table} len={500} />

      {/* line 5: the fan-out to every candidate */}
      {fan > 0.001 && fanOut < 1 ? (
        <g opacity={1 - fanOut}>
          {CANDIDATES.map(({ p }, i) => {
            const q = at(p);
            if (q.z <= 0.02) return null;
            const u = clamp01(fan * 1.6 - i * 0.05);
            const cu = clamp01(clip * 1.6 - i * 0.05);
            const x0 = nodeP.x + nodeP.size / 2;
            return (
              <g key={i}>
                <line x1={x0} y1={nodeP.y} x2={lerp(x0, q.x, u)} y2={lerp(nodeP.y, q.y, u)} stroke={PROV_LIT} strokeWidth={2} opacity={0.7} />
                {cu > 0.01 ? (
                  <g transform={`translate(${q.x + 12} ${q.y - 26}) scale(${cu})`}>
                    <rect x={-9} y={-11} width={18} height={23} rx={3} fill="#f3e6cf" stroke="#8a4512" strokeWidth={1.5} />
                    <rect x={-5} y={-14} width={10} height={6} rx={2} fill="#8a4512" />
                    <line x1={-5} x2={5} y1={-2} y2={-2} stroke="#8a4512" strokeWidth={1.6} />
                    <line x1={-5} x2={5} y1={4} y2={4} stroke="#8a4512" strokeWidth={1.6} />
                  </g>
                ) : null}
              </g>
            );
          })}
        </g>
      ) : null}
      <Label x={440} y={58} text="ask each candidate for its catalog" size={30} color={PROV_LIT} o={s.get(scene.askLbl)} />

      {/* line 6: one peer, opened */}
      {peerO > 0.001 ? (
        <g opacity={peerO}>
          <rect x={peerBox.x} y={peerBox.y} width={peerBox.w} height={peerBox.h} rx={22 * pk} fill="#1a1006" stroke={PROV_LIT} strokeWidth={3} />
          {peerU > 0.95 ? (
            <g opacity={clamp01((peerU - 0.95) * 20)}>
              <Label x={PEER.x + 34} y={PEER.y + 40} text="an example peer" size={28} anchor="start" color={PROV_LIT} />
              <Label x={PEER.x + 360} y={PEER.y + 40} text="its services" size={26} anchor="start" color={SOFT} weight={500} o={svc} />
              {SERVICES.map((sv, i) => {
                const u = clamp01(svc * 3 - i);
                const k = keep(i);
                const opened = i === 0 ? s.get(scene.open0) : i === 1 ? s.get(scene.open1) : 0;
                return (
                  <g key={sv.name} opacity={u * k}>
                    <rect x={PEER.x + 30} y={sv.y - 36} width={420} height={72} rx={14} fill={sv.mcp ? '#2a1a0a' : '#1d2430'} stroke={sv.mcp ? PROV_LIT : GREY} strokeOpacity={0.7} strokeWidth={2} />
                    <Label x={PEER.x + 54} y={sv.y + 1} text={sv.name} size={32} anchor="start" family={mono} color={INK} halo={false} />
                    <rect x={PEER.x + 350} y={sv.y - 18} width={84} height={36} rx={18} fill={sv.mcp ? PROV : GREY_DEEP} />
                    <Label x={PEER.x + 392} y={sv.y + 1} text={sv.mcp ? 'MCP' : 'other'} size={22} color={sv.mcp ? '#1a0d02' : SOFT} halo={false} weight={700} />
                    {sv.tools.map((tool, j) => {
                      const ty = sv.y + (j - (sv.tools.length - 1) / 2) * 52;
                      const tw = textWidth(tool, 30, mono) + 40;
                      return (
                        <g key={tool} opacity={opened}>
                          <path d={`M ${PEER.x + 450} ${sv.y} C ${PEER.x + 510} ${sv.y}, ${PEER.x + 510} ${ty}, ${PEER.x + 570} ${ty}`} fill="none" stroke={PROV_LIT} strokeOpacity={0.6} strokeWidth={2} />
                          <rect x={PEER.x + 570} y={ty - 23} width={tw} height={46} rx={12} fill="#241606" stroke={i === 0 ? GOLD_LIT : PROV_LIT} strokeOpacity={0.8} strokeWidth={2} />
                          <Label x={PEER.x + 590} y={ty + 1} text={tool} size={30} anchor="start" family={mono} color={i === 0 ? GOLD_LIT : INK} halo={false} />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
              <Label x={PEER.x + 740} y={PEER.y + 352} text="every tool service is opened" size={28} color={PROV_LIT} o={s.get(scene.openLbl)} />
              <Label x={PEER.x + 740} y={PEER.y + 352} text="the filter comes last" size={28} color={GOLD_LIT} o={s.get(scene.filterLbl)} />
            </g>
          ) : null}
          {filter > 0.001 && filter < 0.999 ? <line x1={filterX} y1={PEER.y + 10} x2={filterX} y2={PEER.y + PEER.h - 10} stroke={GOLD_LIT} strokeWidth={5} opacity={0.9} /> : null}
        </g>
      ) : null}
      <Lens x={s.get(scene.lensP).x} y={s.get(scene.lensP).y} r={30} o={s.get(scene.lensP).o * peerO} color={GOLD_LIT} />
      <Label x={640} y={52} text="MCP: how servers offer tools to models" size={30} o={s.get(scene.mcpLbl) * (1 - split)} />

      {/* line 7: the fast path and the slow path side by side */}
      {split > 0.001 ? (
        <g opacity={split}>
          <line x1={600} y1={100} x2={600} y2={400} stroke={SOFT} strokeOpacity={0.2} strokeWidth={2} />
          <Label x={GLOBE_C.x} y={72} text="fast path: 1 key" size={32} color={GOLD_LIT} />
          <Label x={930} y={72} text="slow path: every candidate" size={32} color={PROV_LIT} />
          <FlowPath d={`M ${nodeP.x + nodeP.size / 2 + 4} ${nodeP.y} Q ${(nodeP.x + pv.x) / 2} ${pv.y - 80} ${pv.x - 10} ${pv.y}`} u={1} flow={t * 40} color={GOLD} w={4} o={1} len={500} />
          {pv.z > 0 ? <rect x={pv.x - 11} y={pv.y - 11} width={22} height={22} rx={5} fill={PROV} stroke={GOLD_LIT} strokeWidth={2.5} /> : null}
          {/* the queue of candidates and the eight slots */}
          {Array.from({ length: QUEUE_N }, (_, i) => {
            const u = smooth(clamp01(queue * 1.5 - i * 0.03));
            if (u <= 0.001) return null;
            const inSlot = i < SLOT_N ? smooth(clamp01(slots * 1.4 - i * 0.05)) : 0;
            const qi = i < SLOT_N ? i : i - SLOT_N * slots;
            const from = at(CANDIDATES[i % CANDIDATES.length].p);
            const qx = queueX(qi);
            const x = lerp(lerp(from.x, qx, u), SLOT_X0 + i * (SLOT_W + SLOT_GAP), inSlot);
            const y = lerp(lerp(from.y, QUEUE_Y, u), SLOT_Y, inSlot);
            const b = lerp(9, 14, u);
            return <rect key={i} x={x - b} y={y - b} width={b * 2} height={b * 2} rx={4} fill={mix('#3a4454', '#6a3009', u)} stroke={PROV_LIT} strokeWidth={2} opacity={u} />;
          })}
          {Array.from({ length: SLOT_N }, (_, i) => {
            const x = SLOT_X0 + i * (SLOT_W + SLOT_GAP);
            const lit = clamp01(slots * 1.4 - i * 0.05);
            return (
              <g key={i} opacity={clamp01(slots * 3)}>
                <rect x={x - SLOT_W / 2} y={SLOT_Y - SLOT_W / 2} width={SLOT_W} height={SLOT_W} rx={12} fill="none" stroke={PROV_LIT} strokeOpacity={0.3 + 0.7 * lit} strokeWidth={2.5} />
                {timers > 0.001 ? (
                  <g opacity={timers}>
                    <circle cx={x} cy={SLOT_Y + 62} r={18} fill="none" stroke={PROV_LIT} strokeWidth={3} opacity={0.8} />
                    <line x1={x} y1={SLOT_Y + 62} x2={x + 14 * Math.sin(hand)} y2={SLOT_Y + 62 - 14 * Math.cos(hand)} stroke={INK} strokeWidth={3} strokeLinecap="round" />
                  </g>
                ) : null}
              </g>
            );
          })}
          <Label x={930} y={SLOT_Y - 60} text="8 at a time" size={30} color={INK} o={clamp01(slots * 2)} />
          <Label x={930} y={SLOT_Y + 110} text="5 s each" size={30} color={INK} o={timers} />
          {/* the row the search was looking for */}
          <Label x={600} y={452} text="mcp://code-reviewer/review_pr" size={30} family={mono} color={GOLD_LIT} />
          <Label x={872} y={454} text="an example" size={22} anchor="start" color={SOFT} weight={500} />
        </g>
      ) : null}
    </g>
  );
}
export const vizScene = () => scene;
