// Scaling to Millions, chapter 2: the box comes apart. Files fly to an object store, the box flattens and splits into
// a web room and a database room, a fence goes round them, a gate and identical servers take the load, edges near
// the users catch the static files, and the finished small city ends with 100 reads to 1 write pointed at the database.
import type { ReactNode } from 'react';
import { geoGraticule10, geoOrthographic, geoPath } from 'd3';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  Arrow,
  BAD,
  DB_HI,
  DIM,
  Defs,
  Drum,
  FILES,
  FileChip,
  GOOD,
  INK,
  Label,
  Meter,
  Padlock,
  READ,
  REQ,
  ReqDot,
  Room,
  WARN,
  WEB,
  WEB_HI,
  WebServer,
  XMark,
  along,
  clamp,
  hash,
  lerp,
  polyD,
  roomGeom,
  smooth,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'sds-scaling-aws-2';

// ---------------------------------------------------------------------------------------------------------------
// The city, in stage units at camera zoom 1.
// ---------------------------------------------------------------------------------------------------------------
const BOX = { cx: 470, by: 468, w: 600, h: 330 };
const LEFT = { cx: 455, by: 482, w: 330, h: 362 };
const RIGHT = { cx: 780, by: 482, w: 250, h: 362 };
const FENCE = { x0: 246, x1: 928, y0: 94, y1: 500 };
const ZONE1 = { y0: 128, y1: 296 };
const ZONE2 = { y0: 306, y1: 474 };
const GLOBE = { x: 96, y: 300, r: 46 };
const GATE = { x: 246, y0: 196, y1: 404 };
const MASTER = { x: 780, y: 282 };
const COPY = { x: 780, y: 466 };
const BUCKET_BIG = { x: 1020, y: 350, w: 310 };
const BUCKET_CITY = { x: 1138, y: 170, w: 150 };
const SERVERS4: Pt[] = [
  { x: 372, y: 282 },
  { x: 528, y: 282 },
  { x: 372, y: 466 },
  { x: 528, y: 466 },
];
const PROXY: Pt[] = [
  { x: 336, y: 282 },
  { x: 336, y: 466 },
];
const APP1: Pt[] = [
  { x: 506, y: 282 },
  { x: 506, y: 466 },
];
const APP2: Pt[] = [
  { x: 456, y: 282 },
  { x: 456, y: 466 },
];
const APP3: Pt[] = [
  { x: 566, y: 282 },
  { x: 566, y: 466 },
];
const EDGES: Pt[] = [
  { x: 176, y: 170 },
  { x: 168, y: 252 },
  { x: 168, y: 348 },
  { x: 176, y: 430 },
];
const CHIP_NAMES = ['files', 'scripts', 'styles', 'images', 'videos'];
const CHIP_ROW = CHIP_NAMES.map((_, i) => ({ x: 860 + i * 84, y: 196 }));
const RATIO = { x: 1062, y: 290, step: 13 };

const projection = geoOrthographic().scale(GLOBE.r).translate([GLOBE.x, GLOBE.y]).clipAngle(90);
const graticule = geoGraticule10();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 330, k: 1.04 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: voice.at(2), dur: 1.6, ease: ease.move });

  const show = (name: string, at: number, out?: number, din = 0.5, dout = 0.5, from = 0) => {
    const ch = tl.channel(name, from);
    if (from === 0) tl.tween(ch, 1, { at, dur: din, ease: ease.enter });
    if (out !== undefined) tl.tween(ch, 0, { at: out, dur: dout, ease: ease.move });
    return ch;
  };

  // line 0: three tenants, a profiler readout
  const boxIn = show('boxIn', 0, undefined, 0.5);
  const webLab = show('webLab', 0.1, voice.end(1) + 0.3);
  const dbLab = show('dbLab', voice.on(0, 'database') - 0.1, voice.end(1) + 0.3);
  const upLab = show('upLab', voice.on(0, 'user uploads') - 0.1, voice.on(1, 'fly') + 0.3);
  const prof = show('prof', voice.on(0, 'profiler') - 0.1, voice.end(0) + 0.35, 0.6, 0.6);
  const mem = tl.channel('mem', 0);
  tl.tween(mem, 0.92, { at: voice.on(0, 'memory'), dur: 0.9, ease: ease.move });
  const cpu = tl.channel('cpu', 0);
  tl.tween(cpu, 0.85, { at: voice.on(0, 'processor'), dur: 0.9, ease: ease.move });
  const disk = tl.channel('disk', 0);
  tl.tween(disk, 0.78, { at: voice.on(0, 'fill'), dur: 1.6, ease: ease.move });
  const tenants = show('tenants', voice.on(0, 'Three tenants') - 0.1, voice.end(0) + 0.35);
  const dbHot = tl.channel('dbHot', 0);
  tl.tween(dbHot, 1, { at: voice.on(0, 'database'), dur: 0.6, ease: ease.enter });
  tl.tween(dbHot, 0, { at: voice.end(0) + 0.3, dur: 0.6, ease: ease.move });

  // line 1: chips fly out, the object store opens under them
  const chips = tl.channel('chips', 0);
  ['User files', 'scripts', 'styles', 'images', 'videos'].forEach((w, i) => {
    tl.tween(chips, i + 1, { at: voice.on(1, w) - 0.05, dur: 0.7, ease: ease.move });
  });
  const bucket = show('bucket', voice.on(1, 'object store') - 0.15, undefined, 0.6);
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.on(1, 'store') + 0.2, dur: 0.9, ease: ease.move });
  const limit = show('limit', voice.on(1, 'scales'), voice.end(1) + 0.4);
  const enc = show('enc', voice.on(1, 'encrypts') - 0.05, voice.end(1) + 0.4);
  const toCity = tl.channel('toCity', 0);
  tl.tween(toCity, 1, { at: voice.end(1) + 0.4, dur: 1.2, ease: ease.move });

  // line 2: the database gets its own box, two zones, two tiers
  const flat = tl.channel('flat', 0);
  tl.tween(flat, 1, { at: voice.on(2, 'Second') , dur: 1.0, ease: ease.move });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(2, 'database'), dur: 1.4, ease: ease.move });
  const rdsLab = show('rdsLab', voice.on(2, 'managed') - 0.1, voice.on(2, 'web tier') - 0.5, 0.5, 0.4);
  const zonesDb = tl.channel('zonesDb', 0);
  tl.tween(zonesDb, 1, { at: voice.on(2, 'multiple'), dur: 1.0, ease: ease.move });
  const zoneLab2 = show('zoneLab2', voice.on(2, 'availability') - 0.1, voice.end(2) + 0.35);
  const tiers = show('tiers', voice.on(2, 'web tier') - 0.1, voice.end(2) + 0.35);
  const indep = tl.channel('indep', 0);
  tl.tween(indep, 1, { at: voice.on(2, 'scale'), dur: 0.4, ease: ease.enter });
  tl.tween(indep, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.move });

  // line 3: the fence, public and private
  const fence = tl.channel('fence', 0);
  tl.tween(fence, 1, { at: voice.on(3, 'fence') - 0.1, dur: 1.6, ease: ease.draw });
  const vpcLab = show('vpcLab', voice.on(3, 'virtual') - 0.1, voice.end(3) + 0.35);
  const globe = show('globe', voice.on(3, 'virtual') , undefined, 0.6);
  const pubLab = show('pubLab', voice.on(3, 'public') - 0.1, voice.end(3) + 0.35);
  const pubArrow = show('pubArrow', voice.on(3, 'public subnet'), voice.end(3) + 0.35, 0.8);
  const privLab = show('privLab', voice.on(3, 'private') - 0.1, voice.end(3) + 0.35);
  const block = tl.channel('block', 0);
  tl.tween(block, 1, { at: voice.on(3, 'internet'), dur: 1.0, ease: ease.draw });
  tl.tween(block, 0, { at: voice.end(3) + 0.35, dur: 0.5, ease: ease.move });

  // the steady traffic, and how heavy it is
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 0.35, { at: 0.3, dur: 1.5, ease: ease.enter });

  // line 4: the lone web server buckles
  const peak = show('peak', voice.on(4, 'load tests') - 0.1, voice.end(4) + 0.35);
  tl.tween(flow, 1, { at: voice.on(4, 'load tests'), dur: 1.4, ease: ease.move });
  const strain = tl.channel('strain', 0.3);
  tl.tween(strain, 0.95, { at: voice.on(4, 'load tests'), dur: 2.0, ease: ease.move });
  const slow = show('slow', voice.on(4, 'Slow') - 0.05, voice.end(4) + 0.35);
  const queue = tl.channel('queue', 0);
  tl.tween(queue, 1, { at: voice.on(4, 'Slow'), dur: 1.6, ease: ease.move });
  const down = show('down', voice.on(4, 'outright') - 0.1, voice.end(4) + 0.35, 0.3);
  const ladder = show('ladder', voice.on(4, 'Vertical') - 0.1, voice.end(4) + 0.35);
  const ladderX = tl.channel('ladderX', 0);
  tl.tween(ladderX, 1, { at: voice.on(4, 'already'), dur: 0.6, ease: ease.draw });
  tl.tween(ladderX, 0, { at: voice.end(4) + 0.35, dur: 0.5, ease: ease.move });

  // line 5: the gate, identical servers, two zones, one failure
  const fix = voice.at(5);
  tl.tween(queue, 0, { at: fix, dur: 1.0, ease: ease.move });
  tl.tween(strain, 0.45, { at: voice.on(5, 'identical'), dur: 1.2, ease: ease.move });
  tl.tween(flow, 0.75, { at: voice.on(5, 'identical'), dur: 1.0, ease: ease.move });
  const gate = show('gate', voice.on(5, 'load balancer') - 0.1, undefined, 0.6);
  const gateLab = show('gateLab', voice.on(5, 'load balancer') - 0.1, voice.end(5) + 0.35);
  const tls = show('tls', voice.on(5, 'terminating') - 0.1, voice.end(5) + 0.35);
  const copies = tl.channel('copies', 0);
  tl.tween(copies, 1, { at: voice.on(5, 'identical'), dur: 1.2, ease: ease.move });
  const zones = tl.channel('zones', 0);
  tl.tween(zones, 1, { at: voice.on(5, 'availability'), dur: 0.9, ease: ease.move });
  const zoneLab = show('zoneLab', voice.on(5, 'availability') - 0.1);
  const fail = tl.channel('fail', 0);
  tl.tween(fail, 1, { at: voice.on(5, 'no single'), dur: 0.4, ease: ease.enter });
  tl.tween(fail, 0, { at: voice.end(5) + 0.3, dur: 0.6, ease: ease.move });
  const example = show('example', voice.on(5, 'identical'), voice.end(5) + 0.35);

  // line 6: the database pair; proxies and application servers
  const pair = show('pair', voice.on(6, 'pairs') - 0.1, voice.end(6) + 0.35);
  const failover = show('failover', voice.on(6, 'failover') - 0.1, voice.end(6) + 0.35);
  const tierSplit = tl.channel('tierSplit', 0);
  tl.tween(tierSplit, 1, { at: voice.on(6, 'splits'), dur: 1.2, ease: ease.move });
  const proxLab = show('proxLab', voice.on(6, 'reverse') - 0.1, voice.end(6) + 0.35);
  const appLab = show('appLab', voice.on(6, 'application') - 0.1, voice.end(6) + 0.35);
  const appMore = tl.channel('appMore', 0);
  tl.tween(appMore, 1, { at: voice.on(6, 'each scaled'), dur: 1.0, ease: ease.move });
  const handles = show('handles', voice.on(6, 'each scaled') - 0.05, voice.end(6) + 0.35, 0.4);

  // line 7: edges near the user
  const stat = tl.channel('stat', 0);
  tl.tween(stat, 1, { at: voice.on(7, 'Cached') - 0.1, dur: 0.8, ease: ease.enter });
  const edges = tl.channel('edges', 0);
  tl.tween(edges, 1, { at: voice.on(7, 'content'), dur: 1.0, ease: ease.enter });
  const cdnLab = show('cdnLab', voice.on(7, 'content') - 0.1, voice.end(7) + 0.35);
  const edgeLab = show('edgeLab', voice.on(7, 'edges') - 0.1, voice.end(7) + 0.35);
  const load = show('load', voice.on(7, 'Cached') - 0.1, voice.end(7) + 0.35);
  const loadV = tl.channel('loadV', 0.78);
  tl.tween(loadV, 0.34, { at: voice.on(7, 'cutting'), dur: 1.0, ease: ease.move });
  const missLab = show('missLab', voice.on(7, 'latency') - 0.1, voice.end(7) + 0.35);

  // line 8: the small city, and 100 : 1
  const w1 = show('w1', voice.on(8, 'balanced') - 0.05);
  const w2 = show('w2', voice.on(8, 'fenced') - 0.05);
  const w3 = show('w3', voice.on(8, 'redundant') - 0.05);
  const ratio = tl.channel('ratio', 0);
  tl.tween(ratio, 1, { at: voice.on(8, 'hundred') - 0.1, dur: 1.2, ease: ease.move });
  const hot = tl.channel('hot', 0);
  tl.tween(hot, 1, { at: voice.on(8, 'more'), dur: 0.9, ease: ease.move });
  tl.tween(cam, { x: 640, y: 318, k: 0.97 }, { at: voice.on(8, 'small city') - 0.2, dur: 1.4, ease: ease.move });

  return {
    tl,
    life,
    cam,
    boxIn,
    webLab,
    dbLab,
    upLab,
    prof,
    mem,
    cpu,
    disk,
    tenants,
    dbHot,
    chips,
    bucket,
    drop,
    limit,
    enc,
    toCity,
    flat,
    split,
    rdsLab,
    zonesDb,
    zoneLab2,
    tiers,
    indep,
    fence,
    vpcLab,
    globe,
    pubLab,
    pubArrow,
    privLab,
    block,
    flow,
    peak,
    strain,
    slow,
    queue,
    down,
    ladder,
    ladderX,
    gate,
    gateLab,
    tls,
    copies,
    zones,
    zoneLab,
    fail,
    example,
    pair,
    failover,
    tierSplit,
    proxLab,
    appLab,
    appMore,
    handles,
    stat,
    edges,
    cdnLab,
    edgeLab,
    load,
    loadV,
    missLab,
    w1,
    w2,
    w3,
    ratio,
    hot,
  };
}
const scene = buildScene();
type Scene = typeof scene;

const lerpPt = (a: Pt, b: Pt, u: number): Pt => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });
const box = (b: { cx: number; by: number; w: number; h: number }, c: { cx: number; by: number; w: number; h: number }, u: number) => ({
  cx: lerp(b.cx, c.cx, u),
  by: lerp(b.by, c.by, u),
  w: lerp(b.w, c.w, u),
  h: lerp(b.h, c.h, u),
});

/** The object store: a wide open-topped bucket. */
function Bucket({ x, y, w, opacity, lock, open }: { x: number; y: number; w: number; opacity: number; lock: number; open: number }) {
  if (opacity <= 0.01) return null;
  const h = w * 0.5;
  const ry = w * 0.12;
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y + h / 2} rx={w * 0.75} ry={h * 0.9} fill={`url(#${ID}-glow-files)`} opacity={0.6} />
      <ellipse cx={x} cy={y - h / 2} rx={w / 2} ry={ry} fill="#0c2a2a" stroke={FILES} strokeWidth={3} />
      <path
        d={`M${x - w / 2},${y - h / 2} L${x - w * 0.4},${y + h / 2} A${w * 0.4},${ry * 0.8} 0 0 0 ${x + w * 0.4},${y + h / 2} L${x + w / 2},${y - h / 2} A${w / 2},${ry} 0 0 1 ${x - w / 2},${y - h / 2} Z`}
        fill="#15514d"
      />
      <path
        d={`M${x - w / 2},${y - h / 2} L${x - w * 0.4},${y + h / 2} A${w * 0.4},${ry * 0.8} 0 0 0 ${x + w * 0.4},${y + h / 2} L${x + w / 2},${y - h / 2}`}
        fill="none"
        stroke={FILES}
        strokeWidth={3}
      />
      {[0.3, 0.62].map((k) => (
        <path
          key={k}
          d={`M${lerp(x - w / 2, x - w * 0.4, k)},${y - h / 2 + h * k} A${lerp(w / 2, w * 0.4, k)},${ry * 0.9} 0 0 0 ${lerp(x + w / 2, x + w * 0.4, k)},${y - h / 2 + h * k}`}
          fill="none"
          stroke={FILES}
          strokeWidth={1.5}
          opacity={0.5}
        />
      ))}
      {open > 0.01 && (
        <g opacity={open}>
          {[0, 1, 2].map((k) => (
            <path
              key={k}
              d={`M${x + w / 2 + 12 + k * 18},${y - 12} l11,12 l-11,12`}
              fill="none"
              stroke={FILES}
              strokeWidth={5}
              strokeLinecap="round"
              opacity={1 - k * 0.28}
            />
          ))}
        </g>
      )}
      {lock > 0.01 && <Padlock x={x} y={y + h * 0.08} s={1.3 * (0.6 + 0.4 * lock) * (w / 340) * 1.6} color={INK} opacity={lock} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const n = (ch: { key: string }) => s.get(ch as never) as number;
  const S = scene as Scene;
  const life = n(S.life);
  const flat = n(S.flat);
  const split = n(S.split);
  const copies = n(S.copies);
  const tierSplit = n(S.tierSplit);
  const appMore = n(S.appMore);
  const zonesDb = n(S.zonesDb);
  const zones = n(S.zones);
  const fence = n(S.fence);
  const toCity = n(S.toCity);
  const strain = n(S.strain);
  const fail = n(S.fail);
  const down = n(S.down);
  const hot = n(S.hot);
  const ratio = n(S.ratio);
  const flow = n(S.flow);
  const queue = n(S.queue);
  const gate = n(S.gate);
  const stat = n(S.stat);
  const edgesU = n(S.edges);
  const globeU = n(S.globe);

  // --- the rooms -------------------------------------------------------------------------------------------------
  const depth = 1 - flat;
  const A = box(BOX, LEFT, smooth(split));
  const gA = roomGeom(A.cx, A.by, A.w, A.h, depth);
  const Bstart = { cx: BOX.cx + BOX.w / 4 + 4, by: BOX.by, w: BOX.w / 2, h: BOX.h };
  const B = box(Bstart, RIGHT, smooth(split));
  const gB = roomGeom(B.cx, B.by, B.w, B.h, depth);
  const inBox = roomGeom(BOX.cx, BOX.by, BOX.w, BOX.h, depth);

  // --- the web servers -------------------------------------------------------------------------------------------
  const webHome = { x: lerp(inBox.bx0, inBox.bx1, 0.17), y: inBox.floor };
  const webSolo = lerpPt(webHome, { x: 406, y: 452 }, smooth(split));
  const webW = lerp(112, 100, split);
  const webH = lerp(132, 120, split);
  type Srv = { x: number; y: number; w: number; h: number; o: number; kind: 'web' | 'proxy' | 'app'; red: number };
  const servers: Srv[] = [];
  if (copies < 0.999) servers.push({ ...webSolo, w: webW, h: webH, o: 1, kind: 'web', red: 0 });
  if (copies > 0.001) {
    SERVERS4.forEach((p, i) => {
      const c = smooth(copies);
      let pos = lerpPt(webSolo, p, c);
      let w = lerp(webW, 78, c);
      let h = lerp(webH, 90, c);
      let kind: Srv['kind'] = 'web';
      if (tierSplit > 0.001) {
        const t = smooth(tierSplit);
        const isProxy = i % 2 === 0;
        const z = i < 2 ? 0 : 1;
        const target = isProxy ? PROXY[z] : lerpPt(APP1[z], APP2[z], smooth(appMore));
        pos = lerpPt(pos, target, t);
        w = lerp(w, isProxy ? 66 : 74, t);
        h = lerp(h, isProxy ? 84 : 90, t);
        if (t > 0.5) kind = isProxy ? 'proxy' : 'app';
      }
      servers.push({ ...pos, w, h, o: copies < 0.999 ? clamp(copies * 3) : 1, kind, red: i === 1 ? fail : 0 });
    });
    if (appMore > 0.001) {
      APP3.forEach((p) => servers.push({ ...p, w: 74, h: 90, o: smooth(appMore), kind: 'app', red: 0 }));
    }
  }
  const liveServers = servers.filter((sv) => sv.kind !== 'proxy' && sv.red < 0.5 && sv.o > 0.5);
  const proxies = servers.filter((sv) => sv.kind === 'proxy');

  // --- the database ----------------------------------------------------------------------------------------------
  const dbHome = { x: lerp(inBox.bx0, inBox.bx1, 0.52), y: inBox.floor + 2 };
  const dbRoom = lerpPt(dbHome, { x: MASTER.x, y: 440 }, smooth(split));
  const dbPos = lerpPt(dbRoom, MASTER, smooth(zonesDb));
  const dbR = lerp(58, 48, split);
  const dbH = lerp(118, 92, split);
  const dbHot = n(S.dbHot);
  const health = hot > 0 ? lerp(0.92, 0.5, hot) : lerp(0.92, 0.3, dbHot);

  // --- traffic ---------------------------------------------------------------------------------------------------
  const src: Pt = globeU > 0.01 ? { x: GLOBE.x + GLOBE.r * 0.6, y: GLOBE.y } : { x: -20, y: 330 };
  const dots: ReactNode[] = [];
  const NW = 34;
  const downFlicker = down > 0.5 && copies < 0.5 ? (Math.sin(life * 23) > -0.2 ? 1 : 0.4) : 0;
  for (let i = 0; i < NW; i++) {
    if (hash(i * 5 + 2) > flow) continue;
    const ph = (life * 0.17 + i / NW + hash(i) * 0.03) % 1;
    const fade = smooth(Math.min(ph * 10, (1 - ph) * 8));
    let path: Pt[];
    const toDb = i % 3 === 0;
    if (liveServers.length && copies > 0.5) {
      const sv = liveServers[i % liveServers.length];
      const pr = proxies.length ? proxies[(i >> 1) % proxies.length] : null;
      const tgt = { x: sv.x, y: sv.y - sv.h * 0.5 };
      path = [src, { x: GATE.x, y: (GATE.y0 + GATE.y1) / 2 + ((i % 5) - 2) * 18 }];
      if (pr && tierSplit > 0.5) path.push({ x: pr.x, y: pr.y - pr.h * 0.5 });
      path.push(tgt);
      if (toDb) path.push({ x: dbPos.x - dbR, y: dbPos.y - dbH * 0.5 });
    } else {
      const tgt = { x: webSolo.x, y: webSolo.y - webH * 0.5 };
      path = [src, { x: lerp(src.x, tgt.x, 0.6), y: tgt.y }, tgt];
      if (toDb && down < 0.5) path.push({ x: dbPos.x - dbR, y: dbPos.y - dbH * 0.5 });
      if (down > 0.5 && copies < 0.5) {
        // bounced: travel in, then back out in red
        const k = ph < 0.5 ? ph * 2 : 2 - ph * 2;
        const p = lerpPt(src, { x: tgt.x - webW * 0.5 - 6, y: tgt.y }, k);
        dots.push(<ReqDot key={`w${i}`} id={ID} x={p.x} y={p.y + (ph >= 0.5 ? (1 - k) * 30 : 0)} r={5} color={ph >= 0.5 ? BAD : REQ} opacity={fade} />);
        continue;
      }
      if (queue > 0.3 && i % 2 === 0) continue;
    }
    const p = along(path, ph);
    const lockSeg = gate > 0.5 && copies > 0.5 && p.x < GATE.x;
    if (lockSeg && n(S.tls) > 0.3) {
      dots.push(<Padlock key={`w${i}`} x={p.x} y={p.y + 4} s={0.42} color={REQ} opacity={fade} />);
    } else {
      dots.push(<ReqDot key={`w${i}`} id={ID} x={p.x} y={p.y} r={5} opacity={fade} />);
    }
  }
  // the queue in front of the lone server
  const queueDots: ReactNode[] = [];
  if (queue > 0.01) {
    const nQ = Math.round(queue * 16);
    for (let k = 0; k < nQ; k++) {
      const x = webSolo.x - webW / 2 - 18 - k * 15 + Math.sin(life * 3 + k) * 1.2;
      queueDots.push(<ReqDot key={`q${k}`} id={ID} x={x} y={webSolo.y - webH * 0.5 + (k % 2) * 3} r={5.5} opacity={clamp(queue * 16 - k)} />);
    }
  }
  // sync dots master → copy
  const syncDots: ReactNode[] = [];
  if (zonesDb > 0.6) {
    for (let k = 0; k < 4; k++) {
      const ph = (life * 0.5 + k / 4) % 1;
      const y = lerp(MASTER.y + 14, COPY.y - 92 - 14, ph);
      syncDots.push(<circle key={`s${k}`} cx={MASTER.x} cy={y} r={4.5} fill={DB_HI} opacity={zonesDb * smooth(Math.min(ph * 6, (1 - ph) * 6))} />);
    }
  }
  // static files: to the edge and back, or the long way to the object store
  const statDots: ReactNode[] = [];
  if (stat > 0.01) {
    const NS = 16;
    for (let i = 0; i < NS; i++) {
      const ph = (life * 0.24 + i / NS) % 1;
      const miss = i % 5 === 0;
      const e = EDGES[i % EDGES.length];
      const fade = smooth(Math.min(ph * 10, (1 - ph) * 8)) * stat;
      if (edgesU > 0.5 && !miss) {
        const k = ph < 0.5 ? ph * 2 : 2 - ph * 2;
        const p = lerpPt(src, e, k);
        statDots.push(<circle key={`st${i}`} cx={p.x} cy={p.y} r={5} fill={FILES} opacity={fade * edgesU} />);
      } else {
        const path = [src, { x: 200, y: 62 }, { x: 900, y: 62 }, { x: BUCKET_CITY.x - 50, y: BUCKET_CITY.y - 50 }];
        const p = along(path, ph);
        statDots.push(<circle key={`st${i}`} cx={p.x} cy={p.y} r={5} fill={FILES} opacity={fade} />);
      }
    }
  }

  // --- the object store ------------------------------------------------------------------------------------------
  const bucketU = n(S.bucket);
  const bk = {
    x: lerp(BUCKET_BIG.x, BUCKET_CITY.x, smooth(toCity)),
    y: lerp(BUCKET_BIG.y, BUCKET_CITY.y, smooth(toCity)),
    w: lerp(BUCKET_BIG.w, BUCKET_CITY.w, smooth(toCity)),
  };
  // chips: in the pile, flying to the row, dropping into the bucket
  const chipsU = n(S.chips);
  const drop = n(S.drop);
  const pileBase = { x: lerp(inBox.bx0, inBox.bx1, 0.86), y: inBox.floor - 8 };
  const chipNodes: ReactNode[] = [];
  CHIP_NAMES.forEach((name, i) => {
    const fly = clamp(chipsU - i);
    const inPile = { x: pileBase.x + ((i % 2) - 0.5) * 22, y: pileBase.y - i * 15 };
    if (split > 0.05 && fly <= 0) return;
    let p = lerpPt(inPile, CHIP_ROW[i], smooth(fly));
    p = { x: p.x, y: p.y - Math.sin(Math.PI * fly) * 60 };
    const dk = clamp(drop * 1.6 - i * 0.15);
    const inBucket = { x: bk.x - 70 + i * 35, y: bk.y - bk.w * 0.12 + (i % 2) * 10 };
    p = lerpPt(p, inBucket, smooth(dk));
    const op = 1 - smooth(clamp((toCity - 0.3) * 2));
    if (op <= 0.01) return;
    chipNodes.push(
      <g key={`c${i}`} opacity={op}>
        <FileChip x={p.x} y={p.y} s={lerp(1, 0.9, dk)} />
        {fly > 0.4 && dk < 0.6 && (
          <Label x={p.x} y={p.y + 46} size={22} color={INK} weight={600} opacity={clamp((fly - 0.4) * 3) * (1 - clamp(dk * 2))}>
            {name}
          </Label>
        )}
      </g>,
    );
  });

  // --- the fence -------------------------------------------------------------------------------------------------
  let fenceNode: ReactNode = null;
  if (fence > 0.01) {
    const per = 2 * (FENCE.x1 - FENCE.x0 + FENCE.y1 - FENCE.y0);
    const posts: ReactNode[] = [];
    const along4 = (d: number): Pt => {
      const W = FENCE.x1 - FENCE.x0;
      const H = FENCE.y1 - FENCE.y0;
      if (d < W) return { x: FENCE.x0 + d, y: FENCE.y0 };
      if (d < W + H) return { x: FENCE.x1, y: FENCE.y0 + d - W };
      if (d < 2 * W + H) return { x: FENCE.x1 - (d - W - H), y: FENCE.y1 };
      return { x: FENCE.x0, y: FENCE.y1 - (d - 2 * W - H) };
    };
    for (let d = 0; d < per * fence; d += 46) {
      const p = along4(d);
      if (Math.abs(p.x - GATE.x) < 4 && p.y > GATE.y0 - 10 && p.y < GATE.y1 + 10 && gate > 0.3) continue;
      posts.push(<circle key={d} cx={p.x} cy={p.y} r={5} fill={INK} />);
    }
    fenceNode = (
      <g>
        <rect
          x={FENCE.x0}
          y={FENCE.y0}
          width={FENCE.x1 - FENCE.x0}
          height={FENCE.y1 - FENCE.y0}
          rx={18}
          fill="none"
          stroke={INK}
          strokeWidth={3.5}
          strokeDasharray={`${per * fence} ${per}`}
          opacity={0.85}
        />
        {posts}
      </g>
    );
  }

  // --- zone bands ------------------------------------------------------------------------------------------------
  const zoneBand = (z: { y0: number; y1: number }, c: string, x0: number, x1: number, o: number, key: string) =>
    o > 0.01 ? <rect key={key} x={x0} y={z.y0} width={x1 - x0} height={z.y1 - z.y0} rx={10} fill={c} opacity={0.16 * o} stroke={c} strokeOpacity={0.35 * o} strokeWidth={1.5} /> : null;
  const zx0 = lerp(gB.x0 + 6, gA.x0 + 6, smooth(zones));

  // --- the globe -------------------------------------------------------------------------------------------------
  let globeNode: ReactNode = null;
  if (globeU > 0.01) {
    projection.rotate([life * 14, -18, 0]);
    const path = geoPath(projection);
    globeNode = (
      <g opacity={globeU}>
        <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r * 1.8} fill={`url(#${ID}-glow-web)`} opacity={0.5} />
        <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r} fill="#0f2140" stroke={WEB_HI} strokeWidth={2.5} />
        <path d={path(graticule) ?? ''} fill="none" stroke={WEB} strokeWidth={1.3} opacity={0.8} />
        <Label x={GLOBE.x} y={GLOBE.y + GLOBE.r + 30} size={24} color={WEB_HI}>
          internet
        </Label>
      </g>
    );
  }

  // --- labels and marks ------------------------------------------------------------------------------------------
  const L = (ch: { key: string }) => n(ch);
  const labels: ReactNode[] = [];
  const add = (key: string, o: number, node: ReactNode) => {
    if (o > 0.01) labels.push(<g key={key} opacity={o}>{node}</g>);
  };

  // line 0
  add('webLab', L(S.webLab) * (1 - smooth(split)), <Label x={webHome.x} y={webHome.y - 150} size={26}>web server</Label>);
  add('dbLab', L(S.dbLab) * (1 - smooth(split)), <Label x={dbHome.x} y={dbHome.y - 168} size={26} color={DB_HI}>database</Label>);
  add('upLab', L(S.upLab), <Label x={pileBase.x} y={pileBase.y - 104} size={26} color={FILES}>uploads</Label>);
  add(
    'tenants',
    L(S.tenants),
    <Label x={BOX.cx} y={BOX.by - BOX.h - 34} size={34} weight={700}>
      3 tenants, 1 apartment
    </Label>,
  );
  const profU = L(S.prof);
  if (profU > 0.01) {
    const bars = [
      { name: 'memory', v: n(S.mem), c: DB_HI },
      { name: 'CPU', v: n(S.cpu), c: DB_HI },
      { name: 'disk', v: n(S.disk), c: FILES },
    ];
    const top = 170;
    const bot = 420;
    labels.push(
      <g key="prof" opacity={profU} transform={`translate(${(1 - profU) * 30},0)`}>
        <Label x={1060} y={130} size={28} weight={700}>
          profiler
        </Label>
        {bars.map((b, i) => {
          const x = 960 + i * 100;
          const hgt = (bot - top) * b.v;
          const redStart = (bot - top) * 0.8;
          return (
            <g key={b.name}>
              <rect x={x - 28} y={top} width={56} height={bot - top} rx={10} fill="#12182f" stroke="#3a4472" strokeWidth={2} />
              <rect x={x - 28} y={bot - Math.min(hgt, redStart)} width={56} height={Math.min(hgt, redStart)} rx={10} fill={b.c} />
              {hgt > redStart && <rect x={x - 28} y={bot - hgt} width={56} height={hgt - redStart} rx={6} fill={BAD} />}
              <Label x={x} y={bot + 34} size={24} color={b.c === FILES ? FILES : DB_HI}>
                {b.name}
              </Label>
            </g>
          );
        })}
        <Label x={1060} y={492} size={20} color={DIM} weight={500}>
          an example
        </Label>
      </g>,
    );
  }
  // line 1
  add(
    'bucketLab',
    bucketU,
    <Label x={bk.x} y={bk.y + bk.w * 0.25 + lerp(44, 32, toCity)} size={lerp(30, 24, toCity)} color={FILES} weight={700}>
      object store
    </Label>,
  );
  add(
    'limit',
    L(S.limit),
    <Label x={BUCKET_BIG.x} y={BUCKET_BIG.y - 150} size={26} color={INK}>
      no practical size limit
    </Label>,
  );
  add(
    'enc',
    L(S.enc),
    <Label x={BUCKET_BIG.x} y={BUCKET_BIG.y - 112} size={26} color={INK}>
      encrypted at rest
    </Label>,
  );
  // line 2
  add(
    'rds',
    L(S.rdsLab),
    <g>
      <Label x={RIGHT.cx} y={RIGHT.by - RIGHT.h - 22} size={28} color={DB_HI} weight={700}>
        managed database
      </Label>
    </g>,
  );
  add(
    'zoneLab2',
    L(S.zoneLab2) * (1 - L(S.zoneLab)),
    <g>
      <Label x={MASTER.x + 70} y={MASTER.y - 30} size={24} anchor="start" color={GOOD}>
        live
      </Label>
      <Label x={COPY.x + 66} y={COPY.y - 30} size={22} anchor="start" color={DIM}>
        standby
      </Label>
      <Label x={FENCE.x1 + 14} y={(ZONE1.y0 + ZONE1.y1) / 2 + 8} size={24} anchor="start" color="#9fb8ff">
        zone 1
      </Label>
      <Label x={FENCE.x1 + 14} y={(ZONE2.y0 + ZONE2.y1) / 2 + 8} size={24} anchor="start" color="#8fe3c0">
        zone 2
      </Label>
    </g>,
  );
  add(
    'tiers',
    L(S.tiers),
    <g>
      <Label x={LEFT.cx} y={FENCE.y0 + 2} size={28} color={WEB_HI} weight={700}>
        web tier
      </Label>
      <Label x={RIGHT.cx} y={FENCE.y0 + 2} size={28} color={DB_HI} weight={700}>
        data tier
      </Label>
    </g>,
  );
  // line 3
  add(
    'vpc',
    L(S.vpcLab),
    <Label x={FENCE.x0 + 10} y={FENCE.y0 - 18} size={28} anchor="start" weight={700}>
      virtual private cloud
    </Label>,
  );
  add('pub', L(S.pubLab), <Label x={LEFT.cx} y={LEFT.by - LEFT.h + 40} size={26} color={WEB_HI}>public subnet</Label>);
  add('priv', L(S.privLab), <Label x={RIGHT.cx} y={RIGHT.by - RIGHT.h + 40} size={26} color={DB_HI}>private subnet</Label>);
  const pubA = L(S.pubArrow);
  if (pubA > 0.01) {
    labels.push(
      <g key="pubA" opacity={pubA}>
        <Arrow x1={GLOBE.x + GLOBE.r + 8} y1={GLOBE.y - 28} x2={lerp(GLOBE.x + GLOBE.r + 8, 340, smooth(pubA))} y2={GLOBE.y - 28} color={GOOD} width={5} head={16} />
      </g>,
    );
  }
  const blockU = L(S.block);
  if (blockU > 0.01) {
    const y = 226;
    const x0 = GLOBE.x + GLOBE.r * 0.7;
    const x1 = RIGHT.cx - RIGHT.w / 2 - 6;
    const xe = lerp(x0, x1, clamp(blockU * 1.25));
    labels.push(
      <g key="block">
        <line x1={x0} y1={y} x2={xe} y2={y} stroke={BAD} strokeWidth={4} strokeDasharray="10 7" />
        {blockU > 0.8 && (
          <g opacity={clamp((blockU - 0.8) * 5)}>
            <line x1={x1 + 2} y1={y - 26} x2={x1 + 2} y2={y + 26} stroke={BAD} strokeWidth={9} strokeLinecap="round" />
            <Label x={x1 - 14} y={y - 16} size={24} color={BAD} anchor="end" weight={700}>
              no route in
            </Label>
          </g>
        )}
      </g>,
    );
  }
  // line 4
  add('peak', L(S.peak), <Label x={GLOBE.x + 4} y={GLOBE.y - GLOBE.r - 26} size={28} color={WARN} weight={700}>peak hours</Label>);
  const slowU = L(S.slow);
  if (slowU > 0.01) {
    const sw = { x: webSolo.x - webW / 2 - 70, y: webSolo.y - webH - 6 };
    const a = life * 6;
    labels.push(
      <g key="slow" opacity={slowU}>
        <circle cx={sw.x} cy={sw.y} r={22} fill="#0b1024" stroke={WARN} strokeWidth={4} />
        <rect x={sw.x - 5} y={sw.y - 33} width={10} height={8} rx={2} fill={WARN} />
        <line x1={sw.x} y1={sw.y} x2={sw.x + 15 * Math.sin(a)} y2={sw.y - 15 * Math.cos(a)} stroke={WARN} strokeWidth={4} strokeLinecap="round" />
        <Label x={sw.x} y={sw.y - 44} size={30} color={WARN} weight={700}>
          slow
        </Label>
      </g>,
    );
  }
  add('down', down * (1 - smooth(copies)), <Label x={webSolo.x} y={webSolo.y - webH * 0.42} size={34} color={BAD} weight={800}>down</Label>);
  const ladderU = L(S.ladder);
  if (ladderU > 0.01) {
    const rungs = ['8 vCPU', '4 vCPU', '2 vCPU'];
    const lx = 548;
    labels.push(
      <g key="ladder" opacity={ladderU}>
        {rungs.map((r, i) => (
          <g key={r} opacity={0.6}>
            <rect x={lx - 56} y={196 + i * 66} width={112} height={46} rx={10} fill="#141a35" stroke="#59648f" strokeWidth={2} />
            <Label x={lx} y={196 + i * 66 + 31} size={22} color={DIM}>
              {r}
            </Label>
          </g>
        ))}
        <XMark x={lx} y={292} size={70} draw={L(S.ladderX)} width={10} />
        <Label x={lx} y={162} size={22} color={INK} weight={600}>
          already used
        </Label>
      </g>,
    );
  }
  // line 5
  const gateU = gate;
  let gateNode: ReactNode = null;
  if (gateU > 0.01) {
    const gh = (GATE.y1 - GATE.y0) * smooth(gateU);
    const gy0 = (GATE.y0 + GATE.y1) / 2 - gh / 2;
    gateNode = (
      <g opacity={Math.min(1, gateU * 1.5)}>
        <ellipse cx={GATE.x} cy={(GATE.y0 + GATE.y1) / 2} rx={50} ry={gh * 0.65} fill={`url(#${ID}-glow-warn)`} opacity={0.45} />
        <rect x={GATE.x - 16} y={gy0} width={32} height={gh} rx={12} fill="#2a2410" stroke={WARN} strokeWidth={4} />
        {[0.25, 0.5, 0.75].map((k) => (
          <line key={k} x1={GATE.x - 10} y1={gy0 + gh * k} x2={GATE.x + 10} y2={gy0 + gh * k} stroke={WARN} strokeWidth={3} />
        ))}
      </g>
    );
  }
  add(
    'gateLab',
    L(S.gateLab),
    <Label x={GATE.x} y={GATE.y0 - 22} size={28} color={WARN} weight={700}>
      load balancer
    </Label>,
  );
  add(
    'tls',
    L(S.tls),
    <g>
      <Padlock x={GLOBE.x + 34} y={GLOBE.y + 104} s={0.8} color={REQ} />
      <Label x={GLOBE.x + 34} y={GLOBE.y + 148} size={22}>
        secure connections
      </Label>
      <Label x={GLOBE.x + 34} y={GLOBE.y + 174} size={22}>
        end at the gate
      </Label>
    </g>,
  );
  add(
    'zoneLab',
    L(S.zoneLab),
    <g>
      <Label x={FENCE.x1 + 14} y={(ZONE1.y0 + ZONE1.y1) / 2 + 8} size={26} anchor="start" color="#9fb8ff">
        zone 1
      </Label>
      <Label x={FENCE.x1 + 14} y={(ZONE2.y0 + ZONE2.y1) / 2 + 8} size={26} anchor="start" color="#8fe3c0">
        zone 2
      </Label>
    </g>,
  );
  add('example', L(S.example), <Label x={LEFT.cx + 6} y={ZONE2.y0 + 18} size={20} color={DIM} weight={500}>an example</Label>);
  // line 6
  add('pair', L(S.pair), <Label x={MASTER.x} y={MASTER.y - 128} size={24} color={DB_HI} weight={700}>write master</Label>);
  add('failover', L(S.failover), <Label x={COPY.x} y={COPY.y - 128} size={24} color={DIM} weight={700}>failover copy</Label>);
  add(
    'prox',
    L(S.proxLab),
    <g>
      <Label x={PROXY[0].x - 8} y={ZONE1.y0 + 28} size={24} color={WEB_HI}>
        reverse
      </Label>
      <Label x={PROXY[0].x - 8} y={ZONE1.y0 + 54} size={24} color={WEB_HI}>
        proxies
      </Label>
    </g>,
  );
  add(
    'app',
    L(S.appLab),
    <g>
      <Label x={512} y={ZONE1.y0 + 28} size={24} color={WEB_HI}>
        application
      </Label>
      <Label x={512} y={ZONE1.y0 + 54} size={24} color={WEB_HI}>
        servers
      </Label>
    </g>,
  );
  const handlesU = L(S.handles);
  if (handlesU > 0.01) {
    const bobA = Math.sin(life * 4) * 8;
    const bobB = Math.sin(life * 4 + 2.2) * 12;
    const handle = (x: number, y: number, k: string) => (
      <g key={k}>
        <Arrow x1={x} y1={y} x2={x} y2={y - 30} color={INK} width={4} head={10} />
        <Arrow x1={x} y1={y} x2={x} y2={y + 30} color={INK} width={4} head={10} />
      </g>
    );
    labels.push(
      <g key="handles" opacity={handlesU}>
        {handle(PROXY[0].x - 50, 376 + bobA, 'h1')}
        {handle(610, 376 + bobB, 'h2')}
      </g>,
    );
  }
  // line 7
  add(
    'cdn',
    L(S.cdnLab),
    <g>
      <Label x={140} y={112} size={22} color={FILES} weight={700}>
        content delivery
      </Label>
      <Label x={140} y={138} size={22} color={FILES} weight={700}>
        network
      </Label>
    </g>,
  );
  add('edge', L(S.edgeLab), <Label x={EDGES[3].x + 2} y={EDGES[3].y + 46} size={22} color={FILES}>edge</Label>);
  add(
    'miss',
    L(S.missLab),
    <Label x={600} y={52} size={22} color={FILES}>
      a miss goes to the origin
    </Label>,
  );
  const loadU = L(S.load);
  if (loadU > 0.01) {
    labels.push(
      <g key="load" opacity={loadU}>
        <Meter x={LEFT.cx + 100} y={ZONE2.y0 - 6} r={26} value={n(S.loadV)} label="load" size={22} />
      </g>,
    );
  }
  // line 8
  const words = [
    { t: 'balanced', o: L(S.w1) },
    { t: 'fenced', o: L(S.w2) },
    { t: 'redundant', o: L(S.w3) },
  ];
  words.forEach((w, i) => add(`w${i}`, w.o, <Label x={360 + i * 220} y={62} size={32} weight={700}>{w.t}</Label>));
  if (ratio > 0.01) {
    const grid: ReactNode[] = [];
    for (let k = 0; k < 100; k++) {
      const u = clamp(ratio * 1.5 - (k / 100) * 0.5);
      if (u <= 0) continue;
      const gx = RATIO.x + (k % 10) * RATIO.step;
      const gy = RATIO.y + Math.floor(k / 10) * RATIO.step;
      grid.push(<circle key={k} cx={gx} cy={gy} r={4.2} fill={READ} opacity={u} />);
    }
    labels.push(
      <g key="ratio">
        {grid}
        <circle cx={RATIO.x + 10 * RATIO.step + 26} cy={RATIO.y + 4.5 * RATIO.step} r={9} fill={REQ} opacity={clamp(ratio * 2)} />
        <circle cx={RATIO.x + 10 * RATIO.step + 26} cy={RATIO.y + 4.5 * RATIO.step} r={14} fill="none" stroke={REQ} strokeWidth={2.5} opacity={clamp(ratio * 2)} />
        <g opacity={clamp(ratio * 2 - 0.4)}>
          <Label x={RATIO.x + 80} y={RATIO.y + 10 * RATIO.step + 30} size={28} weight={800}>
            100 reads : 1 write
          </Label>
          <Label x={RATIO.x + 80} y={RATIO.y + 10 * RATIO.step + 58} size={20} color={DIM} weight={500}>
            the example system
          </Label>
          <Arrow x1={RATIO.x - 12} y1={RATIO.y + 30} x2={MASTER.x + 78} y2={MASTER.y - 40} color={WARN} width={4} head={14} />
        </g>
      </g>,
    );
  }

  // --- servers -----------------------------------------------------------------------------------------------------
  const serverNodes = servers.map((sv, i) => {
    const flick = sv.kind === 'web' && copies < 0.5 ? downFlicker : 0;
    return (
      <g key={`sv${i}`} opacity={sv.o}>
        <WebServer
          id={ID}
          x={sv.x}
          y={sv.y}
          w={sv.w}
          h={sv.h}
          grey={flick > 0 ? (flick > 0.5 ? 1 : 0.3) : 0}
          red={sv.red}
          rim={sv.kind === 'proxy' ? '#d6e9ff' : undefined}
          glow={sv.kind === 'web' && copies < 0.5 ? strain * 0.6 : 0}
        />
        {sv.kind === 'proxy' && (
          <path
            d={`M${sv.x - 12},${sv.y - 10} L${sv.x - 12},${sv.y - 26} A12,12 0 0 1 ${sv.x + 12},${sv.y - 26} L${sv.x + 12},${sv.y - 10} Z`}
            fill="#0d1a30"
            opacity={0.8}
          />
        )}
        {sv.red > 0.01 && <XMark x={sv.x} y={sv.y - sv.h / 2} size={sv.w * 0.45} draw={sv.red} width={9} />}
      </g>
    );
  });
  // the lone server's meter
  const meterU = copies < 1 ? L(S.peak) * (1 - smooth(copies)) : 0;

  const bucketNode = (
    <Bucket x={bk.x} y={bk.y} w={bk.w} opacity={Math.min(1, bucketU * 1.4)} lock={n(S.enc) > 0 ? n(S.enc) : toCity > 0.5 ? 0 : 0} open={n(S.limit)} />
  );
  const indep = n(S.indep);
  const webScale = 1 + indep * 0.12 * Math.max(0, Math.sin(life * 3));
  const dbScale = 1 + indep * 0.14 * Math.max(0, Math.sin(life * 3 + Math.PI));

  return (
    <g>
      <Defs id={ID} />
      <Camera {...s.get(S.cam)}>
        {fenceNode}
        <g opacity={n(S.boxIn)}>
          {split > 0.01 && <Room id={ID} g={gB} opacity={clamp(split * 4)} glow={0.6} />}
          <Room id={ID} g={gA} glow={0.6 * (1 - split * 0.4)} />
        </g>
        {zoneBand(ZONE1, '#7aa2ff', zx0, gB.x1 - 6, Math.max(zonesDb, zones), 'z1')}
        {zoneBand(ZONE2, '#5fe0b0', zx0, gB.x1 - 6, Math.max(zonesDb, zones), 'z2')}
        {bucketNode}
        {syncDots}
        <g transform={`translate(${dbPos.x},${dbPos.y}) scale(${dbScale}) translate(${-dbPos.x},${-dbPos.y})`}>
          {zonesDb > 0.01 && (
            <Drum id={ID} x={COPY.x} y={lerp(dbPos.y, COPY.y, smooth(zonesDb))} r={dbR} h={dbH} opacity={clamp(zonesDb * 2) * 0.95} health={0.92} tint="#5fe0b0" />
          )}
          <Drum
            id={ID}
            x={dbPos.x}
            y={dbPos.y}
            r={dbR}
            h={dbH}
            health={health}
            glow={Math.max(dbHot, hot) * 0.9}
            glowColor={hot > 0.2 ? 'warn' : 'db'}
          />
        </g>
        <g transform={`translate(${webSolo.x},${webSolo.y}) scale(${webScale}) translate(${-webSolo.x},${-webSolo.y})`}>{serverNodes}</g>
        {meterU > 0.01 && (
          <g opacity={meterU}>
            <Meter x={webSolo.x} y={webSolo.y - webH - 92} r={30} value={clamp(strain + (strain > 0.9 ? Math.sin(life * 18) * 0.02 : 0))} label="load" size={22} />
          </g>
        )}
        {queueDots}
        {chipNodes}
        {gateNode}
        {globeNode}
        {EDGES.map((e, i) => {
          const u = clamp(edgesU * 1.6 - i * 0.2);
          if (u <= 0.01) return null;
          return (
            <g key={`e${i}`} opacity={u}>
              <circle cx={e.x} cy={e.y} r={26} fill={`url(#${ID}-glow-files)`} />
              <circle cx={e.x} cy={e.y} r={11 * smooth(u)} fill="#0c2a2a" stroke={FILES} strokeWidth={3.5} />
            </g>
          );
        })}
        {statDots}
        {dots}
        {labels}
      </Camera>
    </g>
  );
}
export const vizScene = () => scene;
