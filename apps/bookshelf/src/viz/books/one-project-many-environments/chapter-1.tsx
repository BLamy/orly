// One Project, Many Environments, chapter 1: one blue project slab with one URL slot and one guidelines slot, and the worlds it cannot hold.
import { geoGraticule, geoOrthographic, geoPath } from 'd3';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BLUE_LIT,
  DIM,
  GREY,
  Halo,
  LOCAL,
  Label,
  OK,
  PREV,
  PROD,
  RED,
  RunToken,
  SOFT,
  STAGE,
  STAGE_LIT,
  Slab,
  Slot,
  TextLines,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  proj,
  stag,
  textWidth,
  ui,
} from './cast';
import type { View } from './cast';

const voice = voiceTrack(recording);
const UID = 'one-project-many-environments-1';

// ── geometry, worked out once ──────────────────────────────────────────────
const SW = 700; // slab width, plane units
const SD = 350; // slab depth
const TILT = 0.2;
const URL_SLOT = { x: -310, y: -54, w: 620, h: 76 };
const GUIDE_SLOT = { x: -310, y: 72, w: 620, h: 76 };
const OLD_URL = 'app.example.com';
const NEW_URL = 'staging.example.com';
const FLAG_URL = 'preview-421.example.com';

interface World {
  name: string;
  addr: string;
  color: string;
  x: number;
  y: number;
  from: [number, number];
}
const WORLDS: World[] = [
  { name: 'production', addr: 'app.example.com', color: PROD, x: 190, y: 168, from: [-160, 60] },
  { name: 'staging', addr: 'staging.example.com', color: STAGE, x: 1090, y: 168, from: [1440, 60] },
  { name: 'local', addr: 'localhost', color: LOCAL, x: 190, y: 392, from: [-160, 520] },
  { name: 'preview', addr: 'preview-421.example.com', color: PREV, x: 1090, y: 392, from: [1440, 520] },
];
const GLOBE_R = 34;
const graticule = geoGraticule().step([30, 30])();

// the run token's flight: from the launch pad, up the left of the slab, over the URL slot, down onto the preview world
const PAD: [number, number] = [640, 494];
const FLIGHT: [number, number][] = [PAD, [480, 490], [338, 410], [334, 220], [470, 132], [800, 128], [948, 196], [954, 296], [1030, 336], [1090, 350]];
function catmull(pts: [number, number][], u: number): [number, number] {
  const n = pts.length - 1;
  const t = clamp01(u) * n;
  const i = Math.min(n - 1, Math.floor(t));
  const f = t - i;
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(n, i + 2)];
  const c = (a: number, b: number, cc: number, d: number) =>
    0.5 * (2 * b + (-a + cc) * f + (2 * a - 5 * b + 4 * cc - d) * f * f + (-a + 3 * b - 3 * cc + d) * f * f * f);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
}
const FLIGHT_TRAIL = Array.from({ length: 60 }, (_, i) => catmull(FLIGHT, i / 59));

// the bare address, zoomed into a row of letter tiles
const TILE = 40;
const TILE_GAP = 3;
const TILES_W = FLAG_URL.length * (TILE + TILE_GAP) - TILE_GAP;
const TILES_X0 = 640 - TILES_W / 2;
const TILES_Y = 206;

// the history strip: about a dozen identical runs
const STRIP_N = 11;
const STRIP_X0 = 110;
const STRIP_DX = 78;
const JIGGLE = [1, -1, 0.6, -0.8, 1, -0.5, 0.9, -1, 0.7, -0.6, 0.8];

// the three question tags under the bare address
const QTAGS = [
  { text: 'which login?', x: 290 },
  { text: 'which steps?', x: 640 },
  { text: 'which environment?', x: 990 },
];
const Q_Y = 452;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // where the slab sits
  const slab = tl.channel('slab', { cx: 540, cy: 420, k: 1, o: 0 });
  tl.tween(slab, { cx: 540, cy: 300, k: 1, o: 1 }, { at: 0, dur: 1.0, ease: ease.enter });

  // line 0: the two slots, then three quieter chips
  const urlLit = tl.channel('urlLit', 0);
  const guideLit = tl.channel('guideLit', 0);
  const chips = tl.channel('chips', 0);
  tl.tween(urlLit, 1, { at: voice.on(0, 'default target URL') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(guideLit, 1, { at: voice.on(0, 'testing guidelines') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(chips, 1, { at: voice.on(0, 'logins') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(chips, 2, { at: voice.on(0, 'GitHub') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(chips, 3, { at: voice.on(0, 'environments') - 0.05, dur: 0.6, ease: ease.enter });

  // line 1: one of each; the chips fall back; four worlds slide in
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(1, 'One') - 0.05, dur: 2.2, ease: ease.linear });
  const chipsOut = tl.channel('chipsOut', 0);
  tl.tween(chipsOut, 1, { at: voice.after(1, 'each') + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(slab, { cx: 640, cy: 296, k: 0.8, o: 1 }, { at: voice.after(1, 'each') + 0.3, dur: 1.2, ease: ease.move });
  const worlds = tl.channel('worlds', 0);
  tl.tween(worlds, 1, { at: voice.on(1, 'do not live') - 0.1, dur: 1.5, ease: ease.linear });

  // line 2: they want a home; one slot; a new URL overwrites the last
  const wS = tl.channel('wS', 0);
  const wP = tl.channel('wP', 0);
  const wL = tl.channel('wL', 0);
  tl.tween(wS, 1, { at: voice.on(2, 'Staging') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(wP, 1, { at: voice.on(2, 'previews') - 0.25, dur: 0.7, ease: ease.enter });
  tl.tween(wL, 1, { at: voice.on(2, 'local') - 0.05, dur: 0.7, ease: ease.enter });
  const home = tl.channel('home', 0);
  tl.tween(home, 1, { at: voice.on(2, 'all want') - 0.05, dur: 1.2, ease: ease.linear });
  const oneSlot = tl.channel('oneSlot', 0);
  tl.tween(oneSlot, 1, { at: voice.on(2, 'one slot') - 0.1, dur: 0.6, ease: ease.enter });
  const others = tl.channel('others', 1); // the preview and local threads
  tl.tween(others, 0, { at: voice.on(2, 'one slot'), dur: 0.6, ease: ease.move });
  const typed = tl.channel('typed', 0);
  tl.tween(typed, NEW_URL.length, { at: voice.on(2, 'typing') - 0.05, dur: 1.3, ease: ease.linear });
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(2, 'overwrites') - 0.1, dur: 0.8, ease: ease.move });
  const strike = tl.channel('strike', 0);
  tl.tween(strike, 1, { at: voice.on(2, 'overwrites') + 0.1, dur: 0.5, ease: ease.draw });
  const ghostOut = tl.channel('ghostOut', 0);
  const clear2 = voice.end(2) + 0.6;
  tl.tween(ghostOut, 1, { at: clear2, dur: 0.8, ease: ease.move });
  tl.tween(oneSlot, 0, { at: clear2, dur: 0.6, ease: ease.move });
  tl.tween(wS, 0, { at: clear2, dur: 0.6, ease: ease.move });
  tl.tween(home, 0, { at: clear2, dur: 0.6, ease: ease.move });
  const addrOut = tl.channel('addrOut', 0);
  tl.tween(addrOut, 1, { at: clear2, dur: 0.6, ease: ease.move });

  // line 3: a run overrides the URL at launch and flies past the slot
  const token = tl.channel('token', 0);
  tl.tween(token, 1, { at: voice.on(3, 'A test run') - 0.05, dur: 0.6, ease: ease.enter });
  const flag = tl.channel('flag', 0);
  tl.tween(flag, 1, { at: voice.on(3, 'override') - 0.1, dur: 0.5, ease: ease.enter });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(3, 'override') + 0.3, dur: voice.after(3, 'launch') - voice.on(3, 'override') - 0.2, ease: ease.move });

  // line 4: zoom on the flag; it is only letters; three empty tags
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: voice.on(4, 'just') - 0.14, dur: 1.2, ease: ease.move });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(4, 'carries') - 0.05, dur: voice.after(4, 'world') - voice.on(4, 'carries'), ease: ease.linear });
  const q = tl.channel('q', 0);
  tl.tween(q, 1, { at: voice.on(4, 'login') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(q, 2, { at: voice.on(4, 'steps') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(q, 3, { at: voice.on(4, 'environment') - 0.1, dur: 0.6, ease: ease.enter });
  const focusOut = tl.channel('focusOut', 0);
  tl.tween(focusOut, 1, { at: voice.end(4) + 0.3, dur: 0.7, ease: ease.move });

  // line 5: the staging login fails on the preview build; the history strip cannot be filtered
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.at(5) - 0.1, dur: 0.9, ease: ease.enter });
  const crack = tl.channel('crack', 0);
  tl.tween(crack, 1, { at: voice.on(5, 'break') - 0.1, dur: 0.7, ease: ease.draw });
  const key = tl.channel('key', 0);
  tl.tween(key, 1, { at: voice.on(5, 'staging') - 0.1, dur: voice.on(5, 'fails') - voice.on(5, 'staging') + 0.1, ease: ease.move });
  const fail = tl.channel('fail', 0);
  tl.tween(fail, 1, { at: voice.on(5, 'fails') - 0.05, dur: 0.9, ease: ease.linear });
  const lockOut = tl.channel('lockOut', 0);
  tl.tween(lockOut, 1, { at: voice.on(5, 'and no one') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(slab, { cx: 640, cy: 205, k: 0.8, o: 1 }, { at: voice.on(5, 'and no one') - 0.05, dur: 1.0, ease: ease.move });
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: voice.on(5, 'no one') - 0.1, dur: 1.2, ease: ease.linear });
  const stripY = tl.channel('stripY', 420);
  const button = tl.channel('button', 0);
  tl.tween(button, 1, { at: voice.on(5, 'filter') - 0.1, dur: 0.5, ease: ease.enter });
  const press = tl.channel('press', 0);
  tl.tween(press, 1, { at: voice.on(5, 'production') - 0.05, dur: 1.0, ease: ease.linear });
  const press2 = tl.channel('press2', 0);
  tl.tween(press2, 1, { at: voice.on(5, 'staging noise') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(button, 0, { at: voice.end(5) + 0.2, dur: 0.6, ease: ease.move });

  // line 6: two blocks of steps fight for the one guidelines slot
  tl.tween(slab, { cx: 640, cy: 250, k: 1, o: 1 }, { at: voice.at(6) - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(stripY, 476, { at: voice.at(6) - 0.1, dur: 1.0, ease: ease.move });
  const bS = tl.channel('bS', 0);
  const bP = tl.channel('bP', 0);
  tl.tween(bS, 1, { at: voice.on(6, 'Staging') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(bP, 1, { at: voice.on(6, 'own steps') - 0.1, dur: 0.8, ease: ease.move });
  const tug = tl.channel('tug', 0);
  tl.tween(tug, 1, { at: voice.on(6, 'own steps') + 0.5, dur: voice.on(6, 'one set') - voice.on(6, 'own steps') - 0.5, ease: ease.linear });
  const push = tl.channel('push', 0);
  tl.tween(push, 1, { at: voice.on(6, 'one set') - 0.1, dur: 1.0, ease: ease.move });
  const oneSet = tl.channel('oneSet', 0);
  tl.tween(oneSet, 1, { at: voice.on(6, 'one set') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(oneSet, 0, { at: voice.end(6) + 0.5, dur: 0.5, ease: ease.move });

  // line 7: three marks, then the promise
  tl.tween(slab, { cx: 640, cy: 262, k: 0.94, o: 1 }, { at: voice.at(7) - 0.1, dur: 1.0, ease: ease.move });
  const m = tl.channel('m', 0);
  tl.tween(m, 1, { at: voice.on(7, 'One URL') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(m, 2, { at: voice.on(7, 'one guidelines') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(m, 3, { at: voice.on(7, 'cannot') - 0.1, dur: 0.6, ease: ease.enter });
  const fix = tl.channel('fix', 0);
  tl.tween(fix, 1, { at: voice.on(7, 'fixes') - 0.1, dur: 0.7, ease: ease.enter });

  return { tl, drift, slab, urlLit, guideLit, chips, pulse, chipsOut, worlds, wS, wP, wL, home, oneSlot, others, typed, ghost, strike, ghostOut, addrOut, token, flag, fly, focus, scan, q, focusOut, lock, crack, key, fail, lockOut, strip, stripY, button, press, press2, bS, bP, tug, push, oneSet, m, fix };
}
const scene = buildScene();

// ── drawing parts ──────────────────────────────────────────────────────────
function Globe({ x, y, r, color, turn, opacity = 1, id }: { x: number; y: number; r: number; color: string; turn: number; opacity?: number; id: string }) {
  if (opacity <= 0.004) return null;
  const p = geoOrthographic().scale(r).translate([x, y]).rotate([turn, -20]).clipAngle(90);
  const d = geoPath(p)(graticule) ?? '';
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={id} cx="36%" cy="32%" r="75%">
          <stop offset="0%" stopColor={mix(color, '#ffffff', 0.55)} />
          <stop offset="45%" stopColor={color} />
          <stop offset="100%" stopColor={mix(color, '#05080f', 0.7)} />
        </radialGradient>
      </defs>
      <Halo x={x} y={y} r={r * 2.1} color={color} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={1.2} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={mix(color, '#ffffff', 0.5)} strokeWidth={2} />
    </g>
  );
}

function Key({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  if (opacity <= 0.004) return null;
  // the tip of the key is at (x, y); the bow trails to the left
  return (
    <g opacity={opacity} transform={`translate(${x} ${y})`}>
      <circle cx={-170} cy={0} r={30} fill="none" stroke={STAGE} strokeWidth={14} />
      <circle cx={-170} cy={0} r={30} fill="none" stroke={STAGE_LIT} strokeWidth={3} strokeOpacity={0.7} />
      <rect x={-142} y={-7} width={142} height={14} rx={5} fill={STAGE} />
      <rect x={-142} y={-7} width={142} height={4} rx={2} fill={STAGE_LIT} fillOpacity={0.8} />
      <rect x={-46} y={6} width={12} height={22} rx={2} fill={STAGE} />
      <rect x={-24} y={6} width={12} height={15} rx={2} fill={STAGE} />
    </g>
  );
}

/** A small run token with a plain grey tag carrying a question mark, drawn as a mark rather than a word. */
function AnonRun({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.004) return null;
  const tx = x + 19;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={24} fill="#ffffff" fillOpacity={0.06} />
      <circle cx={x} cy={y} r={14} fill="#f8fafc" />
      <circle cx={x} cy={y} r={14} fill="none" stroke="#cbd5e1" strokeWidth={2} />
      <rect x={tx} y={y - 15} width={26} height={30} rx={8} fill={mix(GREY, '#0b1220', 0.55)} stroke={GREY} strokeWidth={2} />
      <path d={`M ${tx + 8} ${y - 5} Q ${tx + 8} ${y - 10} ${tx + 13} ${y - 10} Q ${tx + 18} ${y - 10} ${tx + 18} ${y - 5} Q ${tx + 18} ${y - 1} ${tx + 13} ${y + 1} L ${tx + 13} ${y + 4}`} fill="none" stroke="#dbe3ee" strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={tx + 13} cy={y + 9} r={1.8} fill="#dbe3ee" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const drift = s.get(S.drift);
  const t = drift * voice.duration; // seconds, only for slow continuous motion
  const sl = s.get(S.slab);
  const view: View = { cx: sl.cx, cy: sl.cy + Math.sin(t * 0.7) * 3, k: sl.k, tilt: TILT };
  const turn = t * 14;

  const urlLit = s.get(S.urlLit);
  const guideLit = s.get(S.guideLit);
  const chips = s.get(S.chips);
  const pulse = s.get(S.pulse);
  const chipsOut = s.get(S.chipsOut);
  const worlds = s.get(S.worlds);
  const wS = s.get(S.wS);
  const wP = s.get(S.wP);
  const wL = s.get(S.wL);
  const home = s.get(S.home);
  const oneSlot = s.get(S.oneSlot);
  const others = s.get(S.others);
  const typed = s.get(S.typed);
  const ghost = s.get(S.ghost);
  const strike = s.get(S.strike);
  const ghostOut = s.get(S.ghostOut);
  const addrOut = s.get(S.addrOut);
  const token = s.get(S.token);
  const flag = s.get(S.flag);
  const fly = s.get(S.fly);
  const focus = s.get(S.focus);
  const scan = s.get(S.scan);
  const q = s.get(S.q);
  const focusOut = s.get(S.focusOut);
  const lock = s.get(S.lock);
  const crack = s.get(S.crack);
  const key = s.get(S.key);
  const fail = s.get(S.fail);
  const lockOut = s.get(S.lockOut);
  const strip = s.get(S.strip);
  const stripY = s.get(S.stripY);
  const button = s.get(S.button);
  const press = s.get(S.press);
  const press2 = s.get(S.press2);
  const bS = s.get(S.bS);
  const bP = s.get(S.bP);
  const tug = s.get(S.tug);
  const push = s.get(S.push);
  const oneSet = s.get(S.oneSet);
  const m = s.get(S.m);
  const fix = s.get(S.fix);

  // the slab leaves while the flag is examined, and comes back for the history strip
  const gone = clamp01(focus * 2.2);
  const slabO = sl.o * (1 - gone * (1 - lockOut));
  const worldO = 1 - gone;

  const urlPulse = bump(pulse * 2.2);
  const guidePulse = bump(pulse * 2.2 - 0.7);
  const nTyped = Math.round(typed);

  // where the URL slot sits on screen, for threads
  const slotL = proj(view, URL_SLOT.x, URL_SLOT.y + URL_SLOT.h / 2);
  const slotR = proj(view, URL_SLOT.x + URL_SLOT.w, URL_SLOT.y + URL_SLOT.h / 2);
  const slabTopY = view.cy - SD * 0.5 * view.k * 0.908 - 22;
  const slabBottomY = view.cy + SD * 0.5 * view.k * 0.908 + 30 * view.k;

  // the run token
  const [fx, fy] = catmull(FLIGHT, fly);
  const tokX = lerp(fx, 640, focus);
  const tokY = lerp(fy, 344, focus);
  const tokR = lerp(17, 28, focus);
  const tokO = token * (1 - focusOut);
  const tagO = flag * (1 - clamp01(focus * 4));
  const tilesO = clamp01(focus * 3 - 0.3) * (1 - focusOut);
  // where the small flag's letters started, so the tiles can grow out of it
  const smallW = textWidth(FLAG_URL, 22, 700);
  const smallX0 = fx - smallW / 2;
  const smallY = fy - 17 - 10 - 16;

  // the guidelines blocks (plane units, inside the slab)
  const blockW = 260;
  const blockH = 60;
  const wob = tug * Math.sin(t * 9) * 14;
  const sBx = lerp(lerp(760, 95, bS) + wob, -blockW / 2, push);
  const pBx = lerp(lerp(-900, -380, bP) - wob, -760, push);
  const pBy = GUIDE_SLOT.y + 8 + push * push * 150;
  const pBo = bP * (1 - clamp01(push * 1.4));

  const marks = [clamp01(m), clamp01(m - 1), clamp01(m - 2)];
  const slotLabelO = (u: number) => clamp01(u * 2);

  return (
    <g>
      <defs>
        <radialGradient id={`${UID}-lockglow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={RED} stopOpacity={0.6} />
          <stop offset="100%" stopColor={RED} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${UID}-tile`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>

      {/* the project slab */}
      <Slab view={view} w={SW} d={SD} uid={UID} opacity={slabO} glow={Math.max(urlPulse, guidePulse) * 0.5}>
        <text x={-SW / 2 + 34} y={-SD / 2 + 46} fill="#e6f3ff" fontSize={30} fontWeight={750} fontFamily={ui}>
          project
        </text>
        <g opacity={slotLabelO(urlLit)}>
          <text x={URL_SLOT.x + 4} y={URL_SLOT.y - 14} fill="#b9dcfb" fontSize={26} fontWeight={600} fontFamily={ui}>
            default URL
          </text>
          <text x={URL_SLOT.x + URL_SLOT.w - 4} y={URL_SLOT.y - 14} fill="#b9dcfb" fillOpacity={1 - clamp01(typed)} fontSize={26} fontWeight={500} fontFamily={ui} textAnchor="end">
            an example
          </text>
          <Slot {...URL_SLOT} lit={Math.max(urlLit * (1 - urlLit) * 2, urlPulse, oneSlot, marks[0])} />
          {/* typed over: the new address replaces the old one letter by letter */}
          <text x={URL_SLOT.x + 26} y={URL_SLOT.y + 51} fontSize={36} fontWeight={500} fontFamily={mono}>
            <tspan fill={STAGE_LIT}>{NEW_URL.slice(0, nTyped)}</tspan>
            <tspan fill="#e6f3ff">{OLD_URL.slice(nTyped, Math.round(urlLit * OLD_URL.length * 1.3))}</tspan>
          </text>
          {((urlLit > 0.02 && urlLit < 0.75) || (typed > 0.02 && typed < NEW_URL.length - 0.02)) && (
            <rect x={URL_SLOT.x + 28 + textWidth(nTyped > 0 ? NEW_URL.slice(0, nTyped) : OLD_URL.slice(0, Math.round(urlLit * OLD_URL.length * 1.3)), 36, 500, mono)} y={URL_SLOT.y + 20} width={3} height={38} fill={nTyped > 0 ? STAGE_LIT : '#e6f3ff'} />
          )}
        </g>
        {/* the overwritten address lifts out as a ghost above the slab */}
        {ghost > 0.01 && ghostOut < 0.99 && (
          <g opacity={(1 - ghostOut) * (0.5 + 0.5 * ghost)} transform={`translate(${ghost * 40} ${-ghost * 182})`}>
            <text x={URL_SLOT.x + 26} y={URL_SLOT.y + 51} fill="#cbd5e1" fillOpacity={0.75} fontSize={36} fontWeight={500} fontFamily={mono}>
              {OLD_URL}
            </text>
            <line
              x1={URL_SLOT.x + 18}
              y1={URL_SLOT.y + 39}
              x2={URL_SLOT.x + 18 + (textWidth(OLD_URL, 36, 500, mono) + 16) * strike}
              y2={URL_SLOT.y + 39}
              stroke={RED}
              strokeWidth={5}
              strokeLinecap="round"
            />
            <text x={URL_SLOT.x + 52 + textWidth(OLD_URL, 36, 500, mono)} y={URL_SLOT.y + 49} fill={RED} fillOpacity={strike} fontSize={32} fontWeight={750} fontFamily={ui}>
              overwritten
            </text>
          </g>
        )}
        <g opacity={slotLabelO(guideLit)}>
          <text x={GUIDE_SLOT.x + 4} y={GUIDE_SLOT.y - 14} fill="#b9dcfb" fontSize={26} fontWeight={600} fontFamily={ui}>
            testing guidelines
          </text>
          <Slot {...GUIDE_SLOT} lit={Math.max(guideLit * (1 - guideLit) * 2, guidePulse, oneSet * 0.8, marks[1])} />
          <TextLines x={GUIDE_SLOT.x + 26} y={GUIDE_SLOT.y + 22} w={360 * guideLit} n={3} gap={16} opacity={1 - Math.max(bS, bP) * 0.92} />
        </g>
        {/* the blocks of steps */}
        {bS > 0.01 && (
          <g transform={`translate(${sBx} ${GUIDE_SLOT.y + 8})`}>
            <rect width={blockW} height={blockH} rx={12} fill={mix(STAGE, '#1a1206', 0.2)} stroke={STAGE_LIT} strokeWidth={2.5} />
            <text x={blockW / 2} y={40} fill="#1a1206" fontSize={28} fontWeight={750} fontFamily={ui} textAnchor="middle">
              staging steps
            </text>
          </g>
        )}
        {pBo > 0.01 && (
          <g transform={`translate(${pBx} ${pBy}) rotate(${-push * 24} ${blockW / 2} ${blockH / 2})`} opacity={Math.min(1, pBo * 1.5)}>
            <rect width={blockW + 40} height={blockH} rx={12} fill={mix(PROD, '#06140c', 0.1)} stroke="#7fe0a9" strokeWidth={2.5} />
            <text x={(blockW + 40) / 2} y={40} fill="#03140a" fontSize={28} fontWeight={750} fontFamily={ui} textAnchor="middle">
              production steps
            </text>
          </g>
        )}
        {/* marks: the problems */}
        {[URL_SLOT, GUIDE_SLOT].map((r, i) =>
          marks[i] > 0.01 ? (
            <rect key={i} x={r.x - 7} y={r.y - 7} width={r.w + 14} height={r.h + 14} rx={18} fill="none" stroke={RED} strokeOpacity={marks[i]} strokeWidth={4} />
          ) : null,
        )}
      </Slab>

      {/* slot badges, in screen space so they stay round */}
      {[URL_SLOT, GUIDE_SLOT].map((r, i) => {
        if (marks[i] <= 0.01 || slabO <= 0.01) return null;
        const [bx, by] = proj(view, r.x - 7, r.y + r.h / 2);
        return (
          <g key={i} opacity={marks[i]}>
            <circle cx={bx} cy={by} r={22 * (0.6 + 0.4 * marks[i])} fill={RED} />
            <text x={bx} y={by + 9} fill="#1a0509" fontSize={26} fontWeight={800} fontFamily={ui} textAnchor="middle">
              {i + 1}
            </text>
          </g>
        );
      })}

      {/* "one of each", then "one default URL slot", then "one set of guidelines" */}
      <Label x={view.cx} y={slabTopY} text="one of each" size={32} color={BLUE_LIT} opacity={clamp01(bump(pulse) * 2.5) * slabO} weight={700} />
      <Label x={view.cx} y={slabBottomY + 44} text="one default URL slot" size={30} color={BLUE_LIT} opacity={oneSlot * slabO} weight={700} />
      <Label x={view.cx} y={slabTopY} text="one set of guidelines" size={32} color={BLUE_LIT} opacity={oneSet * slabO} weight={700} />

      {/* three quieter chips beside it */}
      {['logins', 'GitHub settings', 'environments'].map((c, i) => {
        const u = clamp01(chips - i) * (1 - chipsOut);
        if (u <= 0.01) return null;
        const w = textWidth(c, 24, 600) + 36;
        const x = 1085 - w / 2 + (1 - u) * 40;
        const y = 232 + i * 72;
        return (
          <g key={c} opacity={u * 0.9}>
            <rect x={x} y={y - 23} width={w} height={46} rx={23} fill="#0f2540" stroke="#4d7fae" strokeWidth={2} />
            <text x={x + w / 2} y={y + 8} fill="#bcd6ee" fontSize={24} fontWeight={600} fontFamily={ui} textAnchor="middle">
              {c}
            </text>
          </g>
        );
      })}

      {/* threads from the worlds to the one URL slot */}
      {worldO > 0.01 &&
        WORLDS.map((wd, i) => {
          const u = stag(worlds, i, 4, 1.2);
          if (u <= 0.01) return null;
          const want = [0, wS, wL, wP][i];
          const end = wd.x < 640 ? slotL : slotR;
          const live = i === 0 ? 1 - strike : want * (i === 1 ? 1 : others);
          if (live <= 0.01) return null;
          const o = u * live * worldO;
          const midx = (wd.x + end[0]) / 2;
          const d = `M ${wd.x} ${wd.y} Q ${midx} ${Math.min(wd.y, end[1]) - 40} ${end[0]} ${end[1]}`;
          return (
            <path
              key={wd.name}
              d={d}
              fill="none"
              stroke={wd.color}
              strokeOpacity={o * (0.65 + 0.35 * bump(home * 2 - i * 0.3))}
              strokeWidth={i === 0 ? 3.5 : 3 + (i === 1 ? 2 * clamp01(typed) : 0)}
              strokeDasharray={i === 0 ? undefined : '3 10'}
              strokeDashoffset={-t * 30}
              strokeLinecap="round"
            />
          );
        })}

      {/* the worlds */}
      {WORLDS.map((wd, i) => {
        const u = stag(worlds, i, 4, 1.2);
        if (u <= 0.01 || worldO <= 0.01) return null;
        const e = 1 - (1 - u) * (1 - u) * (1 - u);
        const x = lerp(wd.from[0], wd.x, e);
        const y = lerp(wd.from[1], wd.y, e);
        const want = [0, wS, wL, wP][i];
        const lean = i === 0 ? 0 : bump(want) * 0.15 + bump(home * 2 - i * 0.3) * 0.1;
        return (
          <g key={wd.name} opacity={worldO}>
            <Globe x={x} y={y} r={GLOBE_R * (1 + lean)} color={wd.color} turn={turn + i * 70} id={`${UID}-globe-${i}`} />
            <Label x={x} y={y + 66} text={wd.name} size={28} color={mix(wd.color, '#ffffff', 0.45)} weight={700} />
            <Label x={x} y={y + 94} text={wd.addr} size={21} color="#cbd5e1" family={mono} weight={500} opacity={1 - addrOut} />
          </g>
        );
      })}
      <Label x={640} y={84} text="made-up addresses" size={22} color={DIM} opacity={clamp01(worlds * 2 - 0.3) * (1 - addrOut)} weight={500} />

      {/* the launch pad and the run token with its own address */}
      {token > 0.01 && focus < 0.99 && (
        <ellipse cx={PAD[0]} cy={PAD[1] + 20} rx={46} ry={10} fill="none" stroke="#cbd5e1" strokeOpacity={0.6 * token * (1 - gone)} strokeWidth={2.5} />
      )}
      {fly > 0.01 && focus < 0.99 && (
        <path
          d={`M ${FLIGHT_TRAIL.slice(0, Math.max(2, Math.round(fly * 59) + 1)).map((p) => p.join(' ')).join(' L ')}`}
          fill="none"
          stroke="#e2e8f0"
          strokeOpacity={0.3 * (1 - focus)}
          strokeWidth={2}
          strokeDasharray="2 9"
        />
      )}
      <Label x={PAD[0] + 70} y={PAD[1] + 8} text="override at launch" size={28} color={SOFT} anchor="start" opacity={flag * (1 - gone)} weight={650} />
      <RunToken x={tokX} y={tokY + Math.sin(t * 1.3) * 3 * focus} r={tokR} tag={FLAG_URL} color={GREY} opacity={tokO} tagSize={22} tagSide="up" tagOpacity={tagO} />

      {/* the zoomed flag: nothing but letters */}
      {tilesO > 0.01 && (
        <g>
          <line x1={640} y1={TILES_Y + TILE + 6} x2={tokX} y2={tokY - tokR} stroke="#cbd5e1" strokeOpacity={0.7 * tilesO} strokeWidth={3} />
          {(() => {
            const e = clamp01(focus * 1.1);
            const sz = lerp(12, TILE, e);
            const pos = FLAG_URL.split('').map((_, i) => {
              const sx = smallX0 + (i + 0.5) * (smallW / FLAG_URL.length);
              const ex = TILES_X0 + i * (TILE + TILE_GAP) + TILE / 2;
              return [lerp(sx, ex, e), lerp(smallY, TILES_Y + TILE / 2, e)];
            });
            return (
              <g opacity={tilesO}>
                {pos.map(([x, y], i) => {
                  const lit = bump((scan * 1.3 - i / FLAG_URL.length) * 4);
                  return <rect key={i} x={x - sz / 2} y={y - sz * 0.65} width={sz} height={sz * 1.3} rx={6 * (sz / TILE)} fill={`url(#${UID}-tile)`} stroke={mix('#64748b', '#e2e8f0', lit)} strokeWidth={1.5 + lit * 1.5} />;
                })}
                <text x={pos.map((p) => p[0].toFixed(1)).join(' ')} y={pos.map((p) => (p[1] + sz * 0.3).toFixed(1)).join(' ')} fill="#eef2f7" fontSize={sz * 0.82} fontWeight={600} fontFamily={mono} textAnchor="middle">
                  {FLAG_URL}
                </text>
              </g>
            );
          })()}
        </g>
      )}
      <Label x={640} y={150} text="just an address" size={32} color={DIM} opacity={clamp01(focus * 2 - 1) * (1 - focusOut)} weight={650} />

      {/* three empty tags: what the address does not say */}
      {QTAGS.map((g, i) => {
        const u = clamp01(q - i) * (1 - focusOut);
        if (u <= 0.01) return null;
        const w = textWidth(g.text, 28, 650) + 48;
        const y = Q_Y - (1 - u) * 20;
        return (
          <g key={g.text} opacity={u}>
            <path
              d={`M ${tokX} ${tokY + tokR} C ${tokX} ${tokY + 50} ${g.x} ${y - 80} ${g.x} ${y - 36}`}
              fill="none"
              stroke="#cbd5e1"
              strokeOpacity={0.45}
              strokeWidth={2}
              strokeDasharray="4 8"
              strokeDashoffset={-t * 20}
            />
            <rect x={g.x - w / 2} y={y - 34} width={w} height={68} rx={16} fill="#0f172a" fillOpacity={0.5} stroke="#cbd5e1" strokeOpacity={0.8} strokeWidth={2.5} strokeDasharray="10 8" />
            <text x={g.x} y={y + 10} fill={SOFT} fontSize={28} fontWeight={650} fontFamily={ui} textAnchor="middle">
              {g.text}
            </text>
          </g>
        );
      })}

      {/* the preview build and the staging login that does not fit */}
      {lock > 0.01 && lockOut < 0.99 && (
        <g opacity={lock * (1 - lockOut)}>
          <Globe x={820} y={290} r={lerp(60, 118, lock)} color={PREV} turn={turn * 0.6} id={`${UID}-lockglobe`} />
          {crack > 0.01 && (
            <path
              d="M 760 218 L 792 258 L 778 292 L 812 330 L 802 362"
              fill="none"
              stroke="#fde2e7"
              strokeOpacity={0.85}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="200"
              strokeDashoffset={200 * (1 - crack)}
            />
          )}
          {fail > 0.01 && fail < 0.999 && <circle cx={820} cy={290} r={150 + fail * 60} fill={`url(#${UID}-lockglow)`} opacity={bump(fail)} />}
          <circle cx={820} cy={282} r={15} fill="#140b24" />
          <path d="M 812 288 L 828 288 L 834 322 L 806 322 Z" fill="#140b24" />
          <circle cx={820} cy={290} r={46} fill="none" stroke={fail > 0.01 ? RED : '#e9ddff'} strokeOpacity={fail > 0.01 ? 0.4 + 0.6 * bump(fail) : 0.55} strokeWidth={4} />
          <Label x={820} y={456} text="preview build" size={30} color="#d7c8fb" weight={700} opacity={clamp01(key * 3)} />
        </g>
      )}
      {key > 0.01 && lockOut < 0.99 && (
        <g opacity={Math.min(1, key * 2) * (1 - lockOut)}>
          <Key x={lerp(380, 790, key) - fail * 70 + Math.sin(fail * 40) * 9 * (1 - fail)} y={300} />
          <Label x={lerp(380, 790, key) - 170 - fail * 70} y={246} text="staging login" size={28} color={STAGE_LIT} weight={700} />
        </g>
      )}
      <Label x={560} y={404} text="login fails" size={34} color={RED} opacity={clamp01(fail * 3) * (1 - lockOut)} weight={800} />

      {/* the history strip: identical runs, no world named */}
      {Array.from({ length: STRIP_N }, (_, i) => {
        const u = stag(strip, i, STRIP_N, 2);
        const j = JIGGLE[i] * (bump(press * 2) + bump(press2 * 2) * 0.8);
        return <AnonRun key={i} x={STRIP_X0 + i * STRIP_DX + j * 12} y={stripY - (1 - u) * 30 - Math.abs(j) * 10} opacity={u} />;
      })}
      {marks[2] > 0.01 && (
        <g opacity={marks[2]}>
          <rect x={STRIP_X0 - 36} y={stripY - 34} width={(STRIP_N - 1) * STRIP_DX + 122} height={68} rx={20} fill="none" stroke={RED} strokeWidth={4} />
          <circle cx={STRIP_X0 - 36} cy={stripY} r={22 * (0.6 + 0.4 * marks[2])} fill={RED} />
          <text x={STRIP_X0 - 36} y={stripY + 9} fill="#1a0509" fontSize={26} fontWeight={800} fontFamily={ui} textAnchor="middle">
            3
          </text>
          <Label x={STRIP_X0 + (STRIP_N - 1) * STRIP_DX + 104} y={stripY + 10} text="runs with no world" size={26} color={RED} anchor="start" weight={700} />
        </g>
      )}
      {/* the filter that has nothing to filter on */}
      {button > 0.01 && (
        <g opacity={button} transform={`translate(1090 ${stripY}) scale(${1 - 0.08 * bump(press * 3) - 0.06 * bump(press2 * 3)})`}>
          <rect x={-124} y={-30} width={248} height={60} rx={30} fill={mix('#1e293b', '#475569', bump(press * 1.5) + bump(press2 * 1.5))} stroke="#cbd5e1" strokeWidth={2.5} />
          <text x={0} y={9} fill={SOFT} fontSize={26} fontWeight={700} fontFamily={ui} textAnchor="middle">
            production only?
          </text>
        </g>
      )}

      {/* the promise */}
      <Label x={640} y={78} text="fixed by this proposal" size={34} color={OK} opacity={fix} weight={750} />
    </g>
  );
}

export const vizScene = () => scene;
