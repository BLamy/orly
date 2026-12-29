// The Sandbox, chapter 2: an origin is a world. One address splits into scheme, host and port over a turning globe;
// change one part and the world changes. Two worlds then stand side by side with the browser's wall between them, and
// the far side is left waiting for code.
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CastDefs,
  CookieIcon,
  Cross,
  DbIcon,
  DIM,
  Envelope,
  GOLD,
  INK,
  MONO,
  MSG_LIT,
  Motes,
  SAND,
  SAND_LIT,
  SNIP,
  SNIP_LIT,
  SandboxFrame,
  Snippet,
  StorageIcon,
  TAB_LIT,
  TAB_TEXT,
  Tab,
  Tag,
  Txt,
  Wall,
  WALL,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  snippetH,
  stag,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const FS = 54; // the address, in monospace
const CW = FS * 0.602;
const PAD = 22;
const GAP = 40;
const TILE_Y = 296;
const TILE_H = 84;
const SCHEME_C = '#a78bfa';
const HOST_C = '#2dd4bf';
const PORT_C = '#fbbf24';
const WORLD = { mine: TAB_LIT, scheme: SCHEME_C, host: HOST_C, port: PORT_C, far: SAND };

const LW = { x: 70, y: 140, w: 490, h: 340 };
const RW = { x: 720, y: 140, w: 490, h: 340 };
const WALL_X = 640;
const WALL_Y0 = 130;
const WALL_Y1 = 486;
const HATCH_Y = 300;

const ROWS = [
  { y: 240, name: 'storage' },
  { y: 315, name: 'database' },
  { y: 390, name: 'page' },
];
const COOKIE_Y = 448;

// a real sphere: the graticule and a scatter of points on it
const GRAT = geoGraticule10();
const rand = mulberry32(2026);
const CITIES: [number, number][] = Array.from({ length: 150 }, () => {
  const lon = rand() * 360 - 180;
  const lat = (Math.asin(rand() * 2 - 1) * 180) / Math.PI;
  return [lon, lat];
});

// the small walled pairs of line 6, in world units (the camera pulls back to half size)
const PAIRS = [
  { x: -300, y: -170, label: 'bank' },
  { x: 327, y: -170, label: 'webmail' },
  { x: 953, y: -170, label: '' },
  { x: 1580, y: -170, label: '' },
  { x: -300, y: 300, label: '', crack: true },
  { x: 1580, y: 300, label: '' },
  { x: -300, y: 600, label: '' },
  { x: 1580, y: 600, label: '' },
];

const SNIP_CODE = ['// untrusted', 'const t = document.cookie;', 'fetch(url, { body: t });', 'run(agentCode);'];
const SNIP_W = 150;
const SNIP_SIZE = 13;
const SNIP_H = snippetH(SNIP_CODE.length, SNIP_SIZE);

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const addr = tl.channel('addr', 0);
  tl.tween(addr, 1, { at: 0, dur: 1.3, ease: ease.linear });
  const globe = tl.channel('globe', 0);
  tl.tween(globe, 1, { at: 0, dur: 0.9, ease: ease.enter });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: 1.4, dur: 0.5, ease: ease.enter });
  tl.tween(example, 0, { at: voice.on(1, 'Same page') - 0.4, dur: 0.4, ease: ease.move });
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(0, 'over thirty years') - 0.05, dur: 0.9, ease: ease.move });
  const years = tl.channel('years', 0);
  tl.tween(years, 1, { at: voice.on(0, 'thirty years') + 0.1, dur: 0.5, ease: ease.pop });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(0, 'three things') - 0.05, dur: 0.9, ease: ease.move });
  const staple = tl.channel('staple', 0);
  tl.tween(staple, 1, { at: voice.on(0, 'stapled'), dur: 0.45, ease: ease.pop });

  // line 1
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: voice.on(1, 'Scheme') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(names, 2, { at: voice.on(1, 'host') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(names, 3, { at: voice.on(1, 'port') - 0.05, dur: 0.4, ease: ease.enter });
  const worldPulse = tl.channel('worldPulse', 0);
  tl.tween(worldPulse, 1, { at: voice.on(1, 'different origin'), dur: 1.4, ease: ease.linear });
  const strangers = tl.channel('strangers', 0);
  tl.tween(strangers, 1, { at: voice.on(1, 'Same page'), dur: 0.5, ease: ease.enter });
  const sch = tl.channel('sch', 0);
  tl.tween(sch, 1, { at: voice.on(1, 'plain http') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(sch, 0, { at: voice.on(1, 'A subdomain') - 0.05, dur: 0.5, ease: ease.move });
  const hst = tl.channel('hst', 0);
  tl.tween(hst, 1, { at: voice.on(1, 'A subdomain') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(hst, 0, { at: voice.on(1, 'A different port') - 0.05, dur: 0.5, ease: ease.move });
  const prt = tl.channel('prt', 0);
  tl.tween(prt, 1, { at: voice.on(1, 'A different port') - 0.05, dur: 0.5, ease: ease.move });
  const portHide = tl.channel('portHide', 0);
  tl.tween(portHide, 1, { at: voice.on(1, 'plain http') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(portHide, 0, { at: voice.on(1, 'A different port') - 0.05, dur: 0.5, ease: ease.move });
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: voice.on(1, 'plain http') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(flip, 2, { at: voice.on(1, 'A subdomain') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(flip, 3, { at: voice.on(1, 'A different port') - 0.05, dur: 0.8, ease: ease.move });

  // line 2: two windows and the wall
  const apart = tl.channel('apart', 0);
  tl.tween(apart, 1, { at: voice.on(2, 'side by side') - 0.1, dur: 1.4, ease: ease.move });
  const titles = tl.channel('titles', 0);
  tl.tween(titles, 1, { at: voice.on(2, 'a page and'), dur: 0.5, ease: ease.enter });
  const gloss = tl.channel('gloss', 0);
  tl.tween(gloss, 1, { at: voice.on(2, 'cross-origin iframe'), dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  const wall = tl.channel('wall', 0);
  tl.tween(wall, 1, { at: voice.on(2, 'draws a wall') - 0.1, dur: 1.1, ease: ease.draw });
  const sop = tl.channel('sop', 0);
  tl.tween(sop, 1, { at: voice.on(2, 'same-origin policy'), dur: 0.5, ease: ease.enter });
  const zoomHide = tl.channel('zoomHide', 0);
  tl.tween(zoomHide, 1, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(zoomHide, 0, { at: voice.at(7) + 1.4, dur: 0.5, ease: ease.enter });
  const engine = tl.channel('engine', 0);
  tl.tween(engine, 1, { at: voice.on(2, 'browser itself enforces'), dur: 0.5, ease: ease.enter });
  tl.tween(engine, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });

  // line 3: reads bounce, cookies slip under
  const globesOut = tl.channel('globesOut', 0);
  tl.tween(globesOut, 1, { at: voice.at(3), dur: 0.7, ease: ease.move });
  const items = tl.channel('items', 0);
  tl.tween(items, 1, { at: voice.at(3) + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(items, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  const shots = tl.channel('shots', 0);
  tl.tween(shots, 1, { at: voice.on(3, 'storage') - 0.35, dur: 1.0, ease: ease.linear });
  tl.tween(shots, 2, { at: voice.on(3, 'database') - 0.35, dur: 1.0, ease: ease.linear });
  tl.tween(shots, 3, { at: voice.on(3, 'page') - 0.35, dur: 1.0, ease: ease.linear });
  const cookieLabel = tl.channel('cookieLabel', 0);
  tl.tween(cookieLabel, 1, { at: voice.on(3, 'Cookies'), dur: 0.5, ease: ease.enter });
  tl.tween(cookieLabel, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  const cookieRun = tl.channel('cookieRun', 0);
  tl.tween(cookieRun, 1, { at: voice.on(3, "parent domain's"), dur: 0.4, ease: ease.enter });
  tl.tween(cookieRun, 2, { at: voice.on(3, 'reaches subdomains') - 0.1, dur: 1.3, ease: ease.move });

  // line 4: alive, a message, a leak
  const alive = tl.channel('alive', 0);
  tl.tween(alive, 1, { at: voice.on(4, 'still runs') - 0.05, dur: 0.6, ease: ease.enter });
  const quarantined = tl.channel('quarantined', 0);
  tl.tween(quarantined, 1, { at: voice.on(4, 'alive but quarantined'), dur: 0.5, ease: ease.enter });
  tl.tween(quarantined, 0, { at: voice.on(5, 'walled-off world') - 0.3, dur: 0.3, ease: ease.move });
  const hatch = tl.channel('hatch', 0);
  tl.tween(hatch, 1, { at: voice.on(4, 'Scripts reach it') , dur: 0.6, ease: ease.pop });
  const msg = tl.channel('msg', 0);
  tl.tween(msg, 1, { at: voice.on(4, 'messages') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(msg, 2, { at: voice.on(5, 'narrow') - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(msg, 3, { at: voice.on(7, 'that one pinhole') - 0.1, dur: 1.4, ease: ease.move });
  const pmLabel = tl.channel('pmLabel', 0);
  tl.tween(pmLabel, 1, { at: voice.on(4, 'messages'), dur: 0.5, ease: ease.enter });
  tl.tween(pmLabel, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const leak = tl.channel('leak', 0);
  tl.tween(leak, 1, { at: voice.on(4, 'Embedding leaks') - 0.05, dur: 1.0, ease: ease.enter });
  tl.tween(leak, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });

  // line 5: the whole model
  const liveWorld = tl.channel('liveWorld', 0);
  tl.tween(liveWorld, 1, { at: voice.on(5, 'walled-off world'), dur: 0.5, ease: ease.enter });
  tl.tween(liveWorld, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const snip = tl.channel('snip', 0);
  tl.tween(snip, 1, { at: voice.on(5, 'far side') - 0.1, dur: 0.6, ease: ease.pop });
  const snipLabel = tl.channel('snipLabel', 0);
  tl.tween(snipLabel, 1, { at: voice.on(5, 'far side'), dur: 0.5, ease: ease.enter });
  tl.tween(snipLabel, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(cam, { x: 640, y: 318, k: 0.94 }, { at: voice.at(5), dur: 1.6, ease: ease.move });

  // line 6: every login's wall
  tl.tween(cam, { x: 640, y: 310, k: 0.5 }, { at: voice.at(6) + 0.2, dur: 1.8, ease: ease.move });
  const pairs = tl.channel('pairs', 0);
  tl.tween(pairs, 1, { at: voice.on(6, 'tested') - 0.2, dur: 2.6, ease: ease.linear });
  tl.tween(pairs, 0, { at: voice.at(7), dur: 0.6, ease: ease.move });
  const bank = tl.channel('bank', 0);
  tl.tween(bank, 1, { at: voice.on(6, 'bank'), dur: 0.4, ease: ease.enter });
  const webmail = tl.channel('webmail', 0);
  tl.tween(webmail, 1, { at: voice.on(6, 'webmail'), dur: 0.4, ease: ease.enter });
  const everyLogin = tl.channel('everyLogin', 0);
  tl.tween(everyLogin, 1, { at: voice.on(6, 'every login'), dur: 0.5, ease: ease.enter });
  tl.tween(everyLogin, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  const crack = tl.channel('crack', 0);
  tl.tween(crack, 1, { at: voice.on(6, 'Any hole') - 0.05, dur: 0.5, ease: ease.enter });

  // line 7: the far side, waiting
  tl.tween(cam, { x: 640, y: 318, k: 1 }, { at: voice.at(7) + 0.3, dur: 1.6, ease: ease.move });
  const empty = tl.channel('empty', 0);
  tl.tween(empty, 1, { at: voice.at(7) + 0.3, dur: 1.0, ease: ease.move });
  const goesHere = tl.channel('goesHere', 0);
  tl.tween(goesHere, 1, { at: voice.on(7, 'get untrusted code'), dur: 0.5, ease: ease.enter });
  const diff = tl.channel('diff', 0);
  tl.tween(diff, 1, { at: voice.on(7, 'genuinely different origin') - 0.05, dur: 0.5, ease: ease.enter });
  const pinhole = tl.channel('pinhole', 0);
  tl.tween(pinhole, 1, { at: voice.on(7, 'that one pinhole') - 0.1, dur: 0.5, ease: ease.enter });
  const next = tl.channel('next', 0);
  tl.tween(next, 1, { at: voice.on(7, 'it is next') , dur: 0.5, ease: ease.enter });

  return {
    tl, cam, drift, addr, globe, example, count, years, split, staple, names, worldPulse, strangers, sch, hst, prt, portHide,
    flip, apart, titles, wall, sop, engine, globesOut, items, shots, cookieLabel, cookieRun, alive, quarantined, hatch, msg,
    pmLabel, leak, liveWorld, zoomHide, snip, snipLabel, pairs, bank, webmail, everyLogin, crack, empty, goesHere, diff, pinhole, next, gloss,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Globe({ id, cx, cy, r, color, spin, opacity = 1 }: { id: string; cx: number; cy: number; r: number; color: string; spin: number; opacity?: number }) {
  if (opacity <= 0.01 || r < 2) return null;
  const proj = geoOrthographic().scale(r).translate([cx, cy]).rotate([spin, -18]).clipAngle(90);
  const path = geoPath(proj);
  const center: [number, number] = [-spin, 18];
  const gid = `explained-sandboxing-2-globe-${id}`;
  const dots = CITIES.filter((c) => geoDistance(c, center) < Math.PI / 2 - 0.05);
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={gid} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor={mixHex(color, '#ffffff', 0.15)} stopOpacity={0.55} />
          <stop offset="0.55" stopColor={mixHex(color, '#0a0a12', 0.55)} stopOpacity={0.55} />
          <stop offset="1" stopColor="#05060a" stopOpacity={0.7} />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r * 1.35} fill={color} opacity={0.05} />
      <circle cx={cx} cy={cy} r={r * 1.15} fill={color} opacity={0.07} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${gid})`} />
      <path d={path(GRAT) ?? ''} fill="none" stroke={color} strokeOpacity={0.32} strokeWidth={1.2} />
      {dots.map((c, i) => {
        const p = proj(c);
        if (!p) return null;
        return <circle key={i} cx={p[0]} cy={p[1]} r={r / 95} fill={mixHex(color, '#ffffff', 0.45)} opacity={0.75} />;
      })}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={mixHex(color, '#ffffff', 0.25)} strokeWidth={2.5} opacity={0.8} />
    </g>
  );
}

interface TileText {
  text: string;
  color: string;
  red: number;
  show: number;
}

/** lay the three parts out centred, by their current widths */
function tileLayout(parts: TileText[]): { x: number; w: number }[] {
  const ws = parts.map((p) => (p.text.length * CW + PAD * 2) * p.show);
  const gaps = parts.map((p, i) => (i === 0 ? 0 : GAP * p.show));
  const total = ws.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
  let x = 640 - total / 2;
  return parts.map((_, i) => {
    x += gaps[i];
    const out = { x, w: ws[i] };
    x += ws[i];
    return out;
  });
}

function MiniPair({ x, y, u, label, crack, drift }: { x: number; y: number; u: number; label: string; crack: number; drift: number }) {
  if (u <= 0.01) return null;
  const k = 0.6 + 0.4 * u;
  return (
    <g opacity={u} transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x={-230} y={-90} width={200} height={180} rx={16} fill="#1b0d18" stroke={TAB_LIT} strokeWidth={5} />
      <line x1={-228} x2={-32} y1={-56} y2={-56} stroke={TAB_LIT} strokeWidth={2} opacity={0.5} />
      <rect x={30} y={-90} width={200} height={180} rx={16} fill="#0c1c24" stroke={SAND} strokeWidth={5} />
      <line x1={32} x2={228} y1={-56} y2={-56} stroke={SAND} strokeWidth={2} opacity={0.5} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={-205} y={-34 + i * 34} width={150 * (0.5 + 0.5 * Math.abs(Math.sin(drift * 0.8 + i + x)))} height={14} rx={7} fill={TAB_TEXT} opacity={0.35} />
      ))}
      <line x1={0} x2={0} y1={-115} y2={115} stroke={WALL} strokeWidth={7} strokeDasharray="22 12" strokeLinecap="round" />
      {crack > 0.01 && (
        <g>
          <circle cx={0} cy={10} r={70 + 20 * Math.sin(drift * 6)} fill={SNIP_LIT} opacity={0.2 * crack} />
          <circle cx={0} cy={10} r={40} fill={SNIP_LIT} opacity={0.25 * crack} />
          <path d="M -14 -60 L 12 -26 L -12 0 L 14 30 L -6 64" fill="none" stroke={SNIP_LIT} strokeWidth={11} strokeLinejoin="round" opacity={crack} />
        </g>
      )}
      {label && (
        <text x={-130} y={-118} fontSize={48} fontWeight={700} textAnchor="middle" fill={INK} style={{ paintOrder: 'stroke', stroke: '#0a0e1a', strokeWidth: 9 }}>
          {label}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>): number => s.get(c);
  const drift = n(scene.drift);
  const split = smooth(n(scene.split));
  const apart = smooth(n(scene.apart));
  const sch = n(scene.sch);
  const hst = n(scene.hst);
  const prt = n(scene.prt);
  const portHide = n(scene.portHide);
  const names = n(scene.names);
  const globesOut = smooth(n(scene.globesOut));
  const empty = smooth(n(scene.empty));
  const flip = n(scene.flip);
  const msg = n(scene.msg);
  const spin = drift * 9;

  // the address and its three tiles
  const parts: TileText[] = [
    { text: sch > 0.5 ? 'http' : 'https', color: SCHEME_C, red: sch, show: 1 },
    { text: hst > 0.5 ? 'api.example.com' : 'app.example.com', color: HOST_C, red: hst, show: 1 },
    { text: prt > 0.5 ? '3002' : '443', color: PORT_C, red: prt, show: 1 - portHide },
  ];
  const lay = tileLayout(parts);
  const fullW = 27 * CW;
  const fx = 640 - fullW / 2;
  const unsplitX = [fx, fx + 8 * CW, fx + 24 * CW];
  const typedN = Math.round(n(scene.addr) * 27);
  const full = 'https://app.example.com:443';
  const tileOpacity = 1 - clamp(apart * 2.2);

  // the world colour: mine, then one stranger after another
  let worldC = WORLD.mine;
  worldC = mixHex(worldC, WORLD.scheme, sch);
  worldC = mixHex(worldC, WORLD.host, hst);
  worldC = mixHex(worldC, WORLD.port, prt);
  const dip = 1 - 0.1 * Math.sin((flip - Math.floor(flip)) * Math.PI) + 0.04 * bump(n(scene.worldPulse));
  const g0 = n(scene.globe);

  // windows
  const winOn = apart;
  const morph = (from: { x: number; y: number; w: number; h: number }, to: typeof from, u: number) => ({
    x: lerp(from.x, to.x, u),
    y: lerp(from.y, to.y, u),
    w: lerp(from.w, to.w, u),
    h: lerp(from.h, to.h, u),
  });
  const tilesBox = { x: lay[0].x, y: TILE_Y, w: lay[2].x + lay[2].w - lay[0].x, h: TILE_H };
  const lBox = morph(tilesBox, LW, apart);
  const rBox = morph(tilesBox, RW, apart);

  const shots = n(scene.shots);
  const cookieRun = n(scene.cookieRun);
  const alive = n(scene.alive);
  const leak = n(scene.leak);
  const pairs = n(scene.pairs);
  const pinhole = n(scene.pinhole);
  const zoomHide = n(scene.zoomHide);

  // the envelope's trip through the hatch (each whole step of `msg` is one crossing, left to right)
  const trip = msg - Math.floor(msg);
  const tripOn = msg > 0.001 && trip > 0.001 && trip < 0.999;
  const envX = msg > 2 ? lerp(420, 548, smooth(trip)) : lerp(470, 830, smooth(trip));
  const envY = HATCH_Y;
  const parked = msg >= 0.999;

  return (
    <>
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      <Motes t={drift} n={34} seed={2} color={SAND_LIT} opacity={0.6} />

      {/* lines 0 and 1: one world behind one address */}
      <Globe id="one" cx={640} cy={TILE_Y + TILE_H / 2} r={215 * dip * lerp(0.7, 1, g0)} color={worldC} spin={spin} opacity={g0 * (1 - apart)} />
      {/* the counter */}
      <g opacity={n(scene.count) > 0 ? Math.min(1, n(scene.count) * 3) * (1 - apart) : 0}>
        <Txt x={640} y={92} size={30} color={DIM} weight={600}>
          {`1995 → ${Math.round(lerp(1995, 2026, n(scene.count)))}`}
        </Txt>
        <Txt x={640} y={162} size={64} weight={800} opacity={n(scene.years)}>
          = 31 years
        </Txt>
      </g>

      {/* the address, then its three tiles */}
      {tileOpacity > 0.01 && (
        <g opacity={tileOpacity}>
          {split < 0.02 ? (
            <text x={fx} y={TILE_Y + TILE_H / 2 + FS * 0.35} fontSize={FS} fontFamily={MONO} fill={INK} fontWeight={600} xmlSpace="preserve">
              {full.slice(0, typedN)}
            </text>
          ) : (
            <>
              {parts.map((p, i) => {
                const L = lay[i];
                const tx = lerp(unsplitX[i], L.x + PAD, split);
                const rim = mixHex(p.color, SNIP_LIT, p.red);
                const op = p.show;
                if (op <= 0.01) return null;
                return (
                  <g key={i} opacity={op}>
                    <rect
                      x={lerp(tx - 4, L.x, split)}
                      y={TILE_Y}
                      width={lerp(p.text.length * CW + 8, L.w, split)}
                      height={TILE_H}
                      rx={14}
                      fill={mixHex(mixHex(p.color, '#0b0b12', 0.82), '#3a0d12', p.red)}
                      stroke={rim}
                      strokeWidth={lerp(0, 3 + p.red * 2, split)}
                      opacity={0.96}
                    />
                    <text x={tx} y={TILE_Y + TILE_H / 2 + FS * 0.35} fontSize={FS} fontFamily={MONO} fill={p.red > 0.5 ? '#ffd0d0' : INK} fontWeight={600} xmlSpace="preserve">
                      {p.text}
                    </text>
                    <Txt x={L.x + L.w / 2} y={TILE_Y + TILE_H + 46} size={30} color={p.red > 0.5 ? SNIP_LIT : p.color} opacity={clamp(names - i)}>
                      {['scheme', 'host', 'port'][i]}
                    </Txt>
                  </g>
                );
              })}
              {/* the separators shrink away; the staples clamp the parts together */}
              <text x={fx + 5 * CW} y={TILE_Y + TILE_H / 2 + FS * 0.35} fontSize={FS} fontFamily={MONO} fill={DIM} opacity={1 - split} xmlSpace="preserve">
                {'://'}
              </text>
              <text x={fx + 23 * CW} y={TILE_Y + TILE_H / 2 + FS * 0.35} fontSize={FS} fontFamily={MONO} fill={DIM} opacity={(1 - split) * (1 - portHide)}>
                :
              </text>
              {[0, 1].map((i) => {
                const a = lay[i];
                const b = lay[i + 1];
                const gx = (a.x + a.w + b.x) / 2;
                const st = n(scene.staple) * (i === 1 ? 1 - portHide : 1);
                if (st <= 0.01) return null;
                const drop = (1 - Math.min(1, st)) * -40;
                return (
                  <g key={i} opacity={Math.min(1, st)} transform={`translate(0 ${drop})`}>
                    {[-1, 1].map((sgn) => (
                      <path
                        key={sgn}
                        d={`M ${gx - 26} ${TILE_Y + TILE_H / 2 + sgn * 22 - 8} L ${gx - 26} ${TILE_Y + TILE_H / 2 + sgn * 22} L ${gx + 26} ${TILE_Y + TILE_H / 2 + sgn * 22} L ${gx + 26} ${TILE_Y + TILE_H / 2 + sgn * 22 - 8}`}
                        transform={sgn > 0 ? `translate(0 ${16}) scale(1 1)` : undefined}
                        fill="none"
                        stroke="#cfd5df"
                        strokeWidth={5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>
                );
              })}
            </>
          )}
        </g>
      )}
      <Tag x={640} y={TILE_Y + TILE_H + 100} text="an example" opacity={n(scene.example) * tileOpacity} />
      <Tag x={640} y={TILE_Y + TILE_H + 100} text="made-up addresses: each is a stranger" size={22} opacity={n(scene.strangers) * tileOpacity} />

      {/* line 2 on: two windows */}
      {winOn > 0.001 && (
        <>
          {apart < 0.999 && (
            <>
              <rect x={lBox.x} y={lBox.y} width={lBox.w} height={lBox.h} rx={20} fill="none" stroke={TAB_LIT} strokeWidth={3.5} opacity={apart} />
              <rect x={rBox.x} y={rBox.y} width={rBox.w} height={rBox.h} rx={20} fill="none" stroke={SAND} strokeWidth={3} opacity={apart} />
            </>
          )}
          {apart >= 0.999 && (
            <>
              <Tab id="ch2-left" x={LW.x} y={LW.y} w={LW.w} h={LW.h} sheen={(drift % 10) / 10} />
              <Txt x={LW.x + 104} y={LW.y + 32} size={26} anchor="start" opacity={1 - zoomHide}>
                your page
              </Txt>
              <SandboxFrame
                x={RW.x}
                y={RW.y}
                w={RW.w}
                h={RW.h}
                fill={1 - empty}
                dashed={empty > 0.5}
                lit={alive * (0.5 + 0.5 * Math.sin(drift * 2.4)) * (1 - empty)}
                color={mixHex(SAND, MSG_LIT, alive * 0.0)}
              />
              <Txt x={RW.x + 104} y={RW.y + 32} size={26} anchor="start" color={SAND_LIT} opacity={n(scene.titles) * (1 - n(scene.diff)) * (1 - zoomHide)}>
                iframe from another origin
              </Txt>
              <Txt x={RW.x + 104} y={RW.y + 32} size={28} anchor="start" color={SAND_LIT} weight={700} opacity={n(scene.diff)}>
                different origin
              </Txt>
              <Txt x={RW.x + RW.w / 2} y={RW.y + RW.h + 40} size={24} color={INK} weight={500} opacity={n(scene.gloss)}>
                iframe = another site's page, inside yours
              </Txt>
            </>
          )}
        </>
      )}

      {/* line 2: the world splits in two, one in each window */}
      {apart > 0.001 && (
        <>
          <Globe id="l" cx={lerp(640, LW.x + LW.w / 2, apart)} cy={lerp(TILE_Y + TILE_H / 2, lerp(322, 300, globesOut), apart)} r={lerp(215, lerp(118, 96, globesOut), apart)} color={mixHex(worldC, WORLD.mine, apart)} spin={spin} opacity={apart} />
          <Globe id="r" cx={lerp(640, RW.x + RW.w / 2, apart)} cy={lerp(TILE_Y + TILE_H / 2, 322, apart)} r={lerp(215, 118, apart) * (1 - globesOut * 0.4)} color={mixHex(worldC, WORLD.far, apart)} spin={-spin * 0.8 + 60} opacity={apart * (1 - globesOut)} />
        </>
      )}

      {/* line 3: what the wall blocks */}
      {n(scene.items) > 0.01 && (
        <g opacity={n(scene.items)}>
          {ROWS.map((r, i) => (
            <g key={i}>
              {i === 0 && <StorageIcon cx={800} cy={r.y} s={44} color={SAND_LIT} />}
              {i === 1 && <DbIcon cx={800} cy={r.y} s={36} color={SAND_LIT} />}
              {i === 2 && (
                <g>
                  <rect x={778} y={r.y - 24} width={44} height={48} rx={5} fill="none" stroke={SAND_LIT} strokeWidth={3} />
                  {[0, 1, 2].map((k) => (
                    <line key={k} x1={786} x2={814 - k * 5} y1={r.y - 12 + k * 12} y2={r.y - 12 + k * 12} stroke={SAND_LIT} strokeWidth={3} />
                  ))}
                </g>
              )}
              <Txt x={840} y={r.y + 10} size={28} anchor="start" color={INK}>
                {r.name}
              </Txt>
            </g>
          ))}
          {ROWS.map((r, i) => {
            const u = clamp(shots - i);
            if (u <= 0.001) return null;
            // out to the wall in the first half, bounced back in the second
            const out = clamp(u / 0.45);
            const back = clamp((u - 0.45) / 0.55);
            const x = back > 0 ? lerp(WALL_X - 8, 470, smooth(back)) : lerp(450, WALL_X - 8, out * out);
            const tail = back > 0 ? x + 60 : x - 60;
            return (
              <g key={`s${i}`}>
                {u < 0.999 && (
                  <>
                    <line x1={tail} x2={x} y1={r.y} y2={r.y} stroke={TAB_TEXT} strokeWidth={5} strokeLinecap="round" opacity={0.85 * (1 - back * 0.7)} />
                    <circle cx={x} cy={r.y} r={7} fill={TAB_TEXT} opacity={1 - back * 0.7} />
                  </>
                )}
                {out >= 1 && <circle cx={WALL_X} cy={r.y} r={22 * (1 + back)} fill="none" stroke={SNIP_LIT} strokeWidth={3} opacity={0.6 * (1 - back)} />}
                <Cross cx={WALL_X} cy={r.y} r={13} u={out >= 1 ? 1 : 0} />
              </g>
            );
          })}
        </g>
      )}
      {/* cookies: their own rules */}
      <Txt x={LW.x + LW.w / 2 - 20} y={COOKIE_Y - 44} size={26} color={GOLD} opacity={n(scene.cookieLabel)}>
        cookies: own rules, by domain
      </Txt>
      {cookieRun > 0.01 && n(scene.cookieLabel) > 0.01 && (
        <g opacity={n(scene.cookieLabel)}>
          <Txt x={190} y={COOKIE_Y + 9} size={26} anchor="start" color={GOLD} opacity={Math.min(1, cookieRun)}>
            parent domain
          </Txt>
          <path
            d={`M 170 ${COOKIE_Y + 22} C 360 ${COOKIE_Y + 80}, 560 ${COOKIE_Y + 64}, ${WALL_X} ${COOKIE_Y + 60} S 900 ${COOKIE_Y + 70}, 790 ${COOKIE_Y + 24}`}
            fill="none"
            stroke={GOLD}
            strokeWidth={3}
            strokeDasharray="10 8"
            opacity={0.7 * clamp(cookieRun - 1)}
          />
          {(() => {
            const u = smooth(clamp(cookieRun - 1));
            const x = lerp(160, 800, u);
            const y = COOKIE_Y + 58 * Math.sin(u * Math.PI);
            return <CookieIcon cx={x} cy={y} s={36} />;
          })()}
          <Txt x={840} y={COOKIE_Y + 9} size={26} anchor="start" color={GOLD} opacity={clamp((cookieRun - 1.5) * 2)}>
            subdomains
          </Txt>
        </g>
      )}

      {/* the wall */}
      <Wall
        x={WALL_X}
        y0={WALL_Y0}
        y1={WALL_Y1}
        grow={n(scene.wall)}
        hatchY={HATCH_Y}
        hatch={n(scene.hatch)}
        hatchLit={Math.max(tripOn ? bump(trip) : 0, pinhole * (0.7 + 0.3 * Math.sin(drift * 3)))}
      />
      <Txt x={WALL_X} y={78} size={32} weight={700} opacity={n(scene.sop) * (1 - zoomHide)}>
        same-origin policy
      </Txt>
      <Txt x={WALL_X} y={112} size={24} weight={500} color={DIM} opacity={n(scene.engine)}>
        enforced by the browser engine
      </Txt>

      {/* line 4: the far side runs */}
      {alive > 0.01 && (
        <g opacity={alive * (1 - n(scene.snip)) * (1 - empty)}>
          {[0, 1, 2, 3, 4].map((i) => {
            const w = 120 + 170 * Math.abs(Math.sin(drift * (0.7 + i * 0.13) + i * 1.9));
            return <rect key={i} x={860} y={262 + i * 40} width={w} height={16} rx={8} fill="#9fb4c4" opacity={0.5} />;
          })}
        </g>
      )}
      <Txt x={RW.x + RW.w / 2} y={226} size={28} color={MSG_LIT} opacity={n(scene.quarantined) * (1 - empty)}>
        running, but quarantined
      </Txt>
      <Txt x={RW.x + RW.w / 2} y={226} size={30} color={INK} opacity={n(scene.liveWorld)}>
        a live world, walled off
      </Txt>
      {/* the envelope */}
      {(tripOn || parked) && (
        <Envelope cx={parked ? 548 : envX} cy={envY} w={96} glow={tripOn ? bump(trip) : pinhole} opacity={parked ? Math.max(0.0, pinhole) : clamp(trip * 8) * clamp((1 - trip) * 8)} />
      )}
      {n(scene.pmLabel) > 0.01 && (
        <g opacity={n(scene.pmLabel)}>
          <rect x={WALL_X - 208} y={344} width={416} height={36} rx={18} fill="#0b0e14" fillOpacity={0.94} stroke={MSG_LIT} strokeOpacity={0.5} strokeWidth={1.5} />
          <Txt x={WALL_X} y={370} size={24} color={MSG_LIT} weight={600}>
            postMessage to one named origin
          </Txt>
        </g>
      )}
      {/* embedding leaks a little */}
      {leak > 0.01 && (
        <g opacity={leak}>
          {[0, 1, 2].map((i) => {
            const y0 = 410 + i * 22;
            return [0, 1, 2, 3, 4].map((k) => {
              const f = (drift * 0.35 + k / 5 + i * 0.17) % 1;
              return <circle key={`${i}-${k}`} cx={WALL_X + 34 - f * 90} cy={y0 + f * 14} r={3.2} fill={SAND_LIT} opacity={0.75 * Math.sin(f * Math.PI)} />;
            });
          })}
          <Txt x={LW.x + LW.w / 2} y={455} size={26} color={SAND_LIT} weight={600}>
            embedding leaks a little
          </Txt>
        </g>
      )}

      {/* line 5: untrusted code on the far side */}
      {n(scene.snip) > 0.01 && (
        <g opacity={Math.min(1, n(scene.snip))} transform={`translate(${RW.x + RW.w / 2} 320) scale(${lerp(0.6, 1, Math.min(1, n(scene.snip)))}) translate(${-SNIP_W / 2} ${-SNIP_H / 2})`}>
          <Snippet x={0} y={0} w={SNIP_W} lines={SNIP_CODE} size={SNIP_SIZE} bars glow={0.6 + 0.4 * Math.sin(drift * 3)} border={SNIP} />
        </g>
      )}
      <g opacity={n(scene.snipLabel)}>
        <Txt x={RW.x + RW.w / 2} y={420} size={26} color={SNIP_LIT}>
          untrusted code runs
        </Txt>
        <Txt x={RW.x + RW.w / 2} y={452} size={26} color={SNIP_LIT}>
          on the far side
        </Txt>
      </g>

      {/* line 6: every login's wall */}
      {PAIRS.map((p, i) => (
        <MiniPair key={i} x={p.x} y={p.y} u={stag(pairs, i, PAIRS.length, 3)} label={p.label === 'bank' ? (n(scene.bank) > 0.5 ? 'bank' : '') : p.label === 'webmail' ? (n(scene.webmail) > 0.5 ? 'webmail' : '') : ''} crack={p.crack ? n(scene.crack) : 0} drift={drift} />
      ))}

      {/* line 7: the far side waits */}
      <Txt x={RW.x + RW.w / 2} y={412} size={26} color={SNIP_LIT} opacity={n(scene.goesHere) * empty}>
        untrusted code
      </Txt>
      <Txt x={RW.x + RW.w / 2} y={452} size={26} color={INK} weight={600} opacity={n(scene.next)}>
        next: the plumbing
      </Txt>
    </Camera>
    <Overlay s={s} />
    </>
  );
}

/** screen-space words for line 6 (outside the camera so they keep their size) */
function Overlay({ s }: { s: SceneState }) {
  return (
    <g>
      <Txt x={640} y={484} size={30} opacity={s.get(scene.everyLogin)}>
        every login relies on the same wall
      </Txt>
      <Tag x={640} y={524} text="a sketch, not a count" opacity={s.get(scene.everyLogin)} />
    </g>
  );
}

export const vizScene = () => scene;
