// Vercel Emulate, chapter 4: one identity, octocat, as a big card that changes clothes — picker button, code
// ticket, token key, profile, session cookie, dashboard greeting — while the emulator's two memory tables (pending
// codes, token map) fill and empty under it.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  APP_LT,
  AppBox,
  Arc,
  Avatar,
  BAD,
  Browser,
  CODE,
  CODE_LT,
  COOKIE_LT,
  CastDefs,
  Check,
  Clock,
  Cookie,
  Cross,
  Cues,
  DIM,
  EMU_LT,
  GOOD,
  Glow,
  INK,
  MONO,
  Motes,
  OCTO_LT,
  Page,
  Road,
  T,
  TOKEN_LT,
  Tag,
  Ticket,
  TokenKey,
  Tower,
  clamp,
  lerp,
  makeMotes,
  mix,
  qbez,
  towerGeo,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'vercel-emulate-4';
const MOTES = makeMotes(mulberry32(44));

const ROAD_Y = 330;
const APP = { x: 50, y: 110, w: 210, h: 170 };
const TW = towerGeo(1105, ROAD_Y, 210, 270);
const CARD = { x: 600, y: 180 };
const PEND = { x: 370, y: 372, w: 330, h: 122 };
const TMAP = { x: 720, y: 372, w: 330, h: 122 };
const TMAP_BIG = { x: 560, y: 150, s: 1.25 };
const DOOR = { x: 960, y: 292 };
const CAR_S = 1;
const CAR_AT = { tower: 900, app: 400 };
const roofY = ROAD_Y - (104 + 16) * CAR_S - 34;
const SECRET = 'emu_github_client_secret';

// crumbs for the destroyed code, made once
const rand = mulberry32(404);
const CRUMBS = Array.from({ length: 26 }, () => ({ dx: (rand() - 0.5) * 260, dy: 40 + rand() * 120, r: 2 + rand() * 4, rot: rand() * 360 }));

type Wear = 'seed' | 'button' | 'ticket' | 'key' | 'profile' | 'cookie' | 'greet';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const at = (l: number) => voice.at(l);
  const end = (l: number) => voice.end(l);
  const D = voice.duration;

  c.to('life', D, 0, D, ease.linear);
  c.set('cardX', CARD.x, 0);
  c.set('cardY', CARD.y, 0);
  c.set('cardS', 1.12, 0);
  c.set('carX', CAR_AT.tower, 0);
  c.set('mapPose', 0, 0);

  // ── line 0: the click leaves the picker; a one-time code is minted
  c.in('world', 0, 0.5);
  c.in('cardO', 0, 0.5);
  c.in('release', on(0, 'leaves') - 0.1, 0.5);
  c.in('mintLbl', on(0, 'mints') - 0.05, 0.5);
  c.in('exNote2', on(0, 'mints') + 0.3, 0.5);
  c.out('exNote2', at(10), 0.5);

  // ── line 1: pending map, ten minutes
  c.in('pend', on(1, 'remembered') - 0.1, 0.6);
  c.in('pendRow', on(1, 'pending') - 0.1, 0.9, ease.move);
  c.in('clock', on(1, 'expires') - 0.15, 0.5, ease.pop);
  c.in('sum', on(1, 'ten') - 0.1, 0.5);
  c.out('mintLbl', at(1) + 1.5, 0.4);
  c.out('sum', at(2), 0.5);
  c.in('clockSmall', at(2), 0.9, ease.move);

  // ── line 2: back to your app with code and state
  c.in('road', at(2), 0.6);
  c.in('car', on(2, 'browser') - 0.2, 0.4);
  c.in('toCar', on(2, 'browser') - 0.2, 0.6, ease.move);
  c.move('carX', CAR_AT.app, on(2, 'goes back') - 0.1, 1.7);
  c.in('chipCode', on(2, 'code') - 0.1, 0.4, ease.pop);
  c.in('chipState', on(2, 'state') - 0.1, 0.4, ease.pop);
  c.in('gate', on(2, 'state#2') - 0.3, 0.5);
  c.in('stateOk', on(2, 'state#2'), 0.5);
  c.in('forged', on(2, 'isn') - 0.1, 0.6, ease.move);
  c.in('stop', on(2, 'Stop') - 0.1, 0.5, ease.pop);
  c.in('exNote', on(2, 'example') - 0.1, 0.5);

  // ── line 3: server to server
  c.out('gate', at(3), 0.5);
  c.out('car', on(3, 'quiet') - 0.1, 0.6);
  c.in('s2s', on(3, 'server') - 0.1, 1.0, ease.draw);
  c.in('fly', on(3, 'trades') - 0.1, 1.6, ease.move);
  c.in('s2sLbl', on(3, 'server#2') - 0.1, 0.5);
  c.in('curtain', on(3, 'browser') - 0.1, 0.7);
  c.out('exNote', at(3) + 1.0, 0.5);

  // ── line 4: client secret, constant time
  c.out('curtain', at(4) + 0.4, 0.5);
  c.out('s2sLbl', at(4), 0.4);
  c.in('secret', on(4, 'client secret') - 0.1, 0.5);
  c.in('scan', on(4, 'compared') - 0.1, 2.6, ease.linear);
  c.in('ctLbl', on(4, 'constant') - 0.1, 0.5);
  c.in('match', on(4, 'compared') + 2.5, 0.5, ease.pop);

  // ── line 5: looked up, destroyed; replay refused
  c.out('secret', at(5) + 0.4, 0.5);
  c.out('s2s', at(5), 0.5);
  c.in('lookup', on(5, 'looked') - 0.1, 0.7, ease.move);
  c.in('destroy', on(5, 'destroyed') - 0.1, 1.2, ease.enter);
  c.in('oneUse', on(5, 'One code') - 0.1, 0.5);
  c.in('replay', on(5, 'Replay') - 0.1, 1.2, ease.linear);
  c.in('errText', on(5, 'error') - 0.15, 0.5);
  c.out('pend', on(5, 'Replay') - 0.1, 0.5);
  c.set('pendO', 1, 0);

  // ── line 6: a fresh token, written into the map
  c.out('oneUse', at(6), 0.4);
  c.out('errText', at(6) + 0.3, 0.4);
  c.in('cardO2', on(6, 'fresh') - 0.1, 0.6, ease.pop);
  c.in('exKey', on(6, 'struck') - 0.1, 0.4);
  c.in('tmap', on(6, 'written') - 0.15, 0.5);
  c.in('tRow', on(6, 'written') - 0.05, 0.9, ease.move);
  c.in('tPoint', on(6, 'pointing') - 0.1, 0.5);
  c.in('tScope', on(6, 'scopes') - 0.15, 0.5);

  // ── line 7: the injection point
  c.out('exKey', at(7), 0.3);
  c.move('mapPose', 1, at(7), 1.0);
  c.move('cardX', 400, at(7), 1.0);
  c.move('cardY', 200, at(7), 1.0);
  c.move('cardS', 0.8, at(7), 1.0);
  c.in('inj', on(7, 'injection') - 0.1, 0.6);
  c.in('outside', on(7, 'nothing') - 0.1, 0.5);
  c.in('melt', on(7, 'inside') - 0.1, 1.4, ease.move);
  c.in('isOcto', on(7, 'simply') - 0.1, 0.6, ease.pop);
  c.in('mem', on(7, 'is octocat') + 0.3, 0.5);

  // ── line 8: spent once on the user endpoint
  c.out('inj', at(8), 0.4);
  c.out('outside', at(8), 0.4);
  c.out('isOcto', at(8) + 0.3, 0.4);
  c.out('mem', at(8) + 0.3, 0.4);
  c.move('mapPose', 0, at(8), 0.9);
  c.set('cardX', CARD.x, at(8));
  c.set('cardY', CARD.y, at(8));
  c.set('cardS', 1.12, at(8));
  c.in('getUser', on(8, 'spends') - 0.1, 1.0, ease.draw);
  c.in('bearer', on(8, 'token') - 0.1, 0.5);
  c.in('lens', on(8, 'middleware') - 0.1, 0.9, ease.move);
  c.out('lens', on(8, 'seeded') + 0.6, 0.4);
  c.out('getLbl', on(8, 'seeded') - 0.1, 0.4);
  c.set('getLbl', 1, 0);
  c.in('profile', on(8, 'seeded') - 0.1, 1.0, ease.move);

  // ── line 9: folded into the session cookie
  c.out('getUser', at(9), 0.5);
  c.out('bearer', at(9), 0.4);
  c.in('encoded', on(9, 'encoded') - 0.1, 0.5);
  c.in('car2', on(9, 'handed') - 0.6, 0.5);
  c.in('toCar2', on(9, 'handed') - 0.1, 0.9, ease.move);
  c.in('trust', on(9, 'trusts') - 0.1, 0.8);
  c.out('encoded', on(9, 'trusts') - 0.4, 0.4);
  c.in('encCode', on(9, 'encoded') - 0.1, 0.5);
  c.out('encCode', on(9, 'handed') - 0.7, 0.4);

  // ── line 10: the whole chain; the dashboard greets octocat
  for (const k of ['tmap', 'encoded', 'car2', 'road', 'clockSmall']) c.out(k, at(10), 0.6);
  c.out('world', on(10, 'seed') - 0.4, 0.6);
  c.out('toCar2', at(10) + 0.2, 0.9, ease.move);
  c.in('chain', on(10, 'seed') - 0.1, 0.4);

  return { tl, c };
}
const scene = buildScene();

// what the card wears, and when (computed once; the picture reads it from the clock)
const WEAR: [number, Wear][] = [
  [0, 'button'],
  [voice.on(0, 'mints') - 0.05, 'ticket'],
  [voice.on(6, 'fresh') - 0.1, 'key'],
  [voice.on(8, 'seeded') + 0.6, 'profile'],
  [voice.on(9, 'folds') - 0.05, 'cookie'],
  [voice.on(10, 'seed') - 0.05, 'seed'],
  [voice.on(10, 'picker') - 0.05, 'button'],
  [voice.on(10, 'code') - 0.05, 'ticket'],
  [voice.on(10, 'token') - 0.05, 'key'],
  [voice.on(10, 'session') - 0.05, 'cookie'],
  [voice.on(10, 'dashboard') - 0.1, 'greet'],
];
const CHAIN: { w: Wear; label: string; at: number }[] = [
  { w: 'seed', label: 'seed', at: WEAR[5][0] },
  { w: 'button', label: 'button', at: WEAR[6][0] },
  { w: 'ticket', label: 'code', at: WEAR[7][0] },
  { w: 'key', label: 'token', at: WEAR[8][0] },
  { w: 'cookie', label: 'session', at: WEAR[9][0] },
];

/** The identity in one of its wrappers, centred on (0, 0). */
function Wrapper({ w, grey = 0, glow = 0 }: { w: Wear; grey?: number; glow?: number }): ReactNode {
  switch (w) {
    case 'seed':
      return (
        <g>
          <Page x={-150} y={-80} w={300} h={160} />
          <text x={-120} y={-28} fontFamily={MONO} fontSize={26} fontWeight={700} fill={EMU_LT}>
            users:
          </text>
          <text x={-104} y={20} fontFamily={MONO} fontSize={28} fontWeight={700} fill={INK}>
            - login: octocat
          </text>
        </g>
      );
    case 'button':
      return (
        <g>
          <rect x={-170} y={-50} width={340} height={100} rx={22} fill={mix('#3a1a12', '#5a2418', glow)} stroke={OCTO_LT} strokeWidth={4} />
          <Avatar id={ID} x={-110} y={0} r={34} who="octo" />
          <T x={-60} y={14} size={40} anchor="start" weight={800} color={OCTO_LT}>
            octocat
          </T>
        </g>
      );
    case 'ticket':
      return (
        <g>
          <Ticket x={0} y={0} s={1.8} />
          <Avatar id={ID} x={-100} y={0} r={24} who="octo" />
        </g>
      );
    case 'key':
      return (
        <g>
          <TokenKey id={ID} x={30} y={0} s={1.9} grey={grey > 0.5 ? 1 : 0} />
          <g opacity={1 - grey}>
            <Avatar id={ID} x={-164} y={0} r={22} who="octo" />
          </g>
        </g>
      );
    case 'profile':
      return (
        <g>
          <rect x={-200} y={-80} width={400} height={160} rx={18} fill="#141b2b" stroke={OCTO_LT} strokeWidth={3} />
          {[
            ['login', 'octocat'],
            ['name', 'The Octocat'],
            ['email', 'octocat@github.com'],
          ].map(([k, val], i) => (
            <g key={k}>
              <text x={-176} y={-28 + i * 44} fontFamily={MONO} fontSize={22} fontWeight={600} fill={DIM}>
                {k}
              </text>
              <text x={-90} y={-28 + i * 44} fontFamily={MONO} fontSize={24} fontWeight={700} fill={INK}>
                {val}
              </text>
            </g>
          ))}
        </g>
      );
    case 'cookie':
      return (
        <g>
          <Cookie id={ID} x={0} y={0} r={82} label="" />
          <Avatar id={ID} x={-6} y={8} r={28} who="octo" />
        </g>
      );
    case 'greet':
      return (
        <g>
          <Glow id={ID} k="app" x={0} y={0} r={300} ry={160} o={0.8} />
          <rect x={-230} y={-90} width={460} height={180} rx={24} fill="#0f2e21" stroke={APP_LT} strokeWidth={4} />
          <Avatar id={ID} x={-150} y={0} r={46} who="octo" />
          <T x={-84} y={-4} size={46} anchor="start" weight={800} color="#eafff5">
            The Octocat
          </T>
          <T x={-84} y={44} size={32} anchor="start" weight={700} color={APP_LT}>
            @octocat
          </T>
        </g>
      );
  }
}

/** A small, wordless picture of each wrapper, for the chain. */
function Mini({ w }: { w: Wear }) {
  switch (w) {
    case 'seed':
      return (
        <g>
          <Page x={-30} y={-36} w={60} h={72} />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={-20} y={-6 + k * 12} width={[34, 26, 30][k]} height={5} rx={2.5} fill={EMU_LT} opacity={0.75} />
          ))}
        </g>
      );
    case 'button':
      return (
        <g>
          <rect x={-46} y={-22} width={92} height={44} rx={12} fill="#3a1a12" stroke={OCTO_LT} strokeWidth={3} />
          <Avatar id={ID} x={-22} y={0} r={13} who="octo" />
          <rect x={-2} y={-4} width={36} height={8} rx={4} fill={OCTO_LT} />
        </g>
      );
    case 'ticket':
      return (
        <g transform="scale(0.62)">
          <path d="M-75,-32 H75 V-9 A9,9 0 0 0 75,9 V32 H-75 V9 A9,9 0 0 0 -75,-9 Z" fill="#efeaff" stroke={CODE} strokeWidth={4} />
          <rect x={-30} y={-6} width={84} height={12} rx={6} fill={CODE} opacity={0.7} />
        </g>
      );
    case 'key':
      return (
        <g>
          <circle cx={-34} cy={0} r={16} fill="#d946ef" stroke={TOKEN_LT} strokeWidth={3} />
          <circle cx={-37} cy={0} r={5} fill="#0b1020" />
          <rect x={-20} y={-12} width={64} height={24} rx={6} fill="#c026d3" stroke={TOKEN_LT} strokeWidth={3} />
          <path d="M26,12 v8 h6 v-4 h5 v4 h5 v-8" fill="#a21caf" stroke={TOKEN_LT} strokeWidth={2} />
        </g>
      );
    case 'cookie':
      return <Cookie id={ID} x={0} y={0} r={30} label="" />;
    default:
      return null;
  }
}

function wearAt(t: number): { cur: Wear; prev: Wear; mix: number } {
  let i = 0;
  for (let k = 0; k < WEAR.length; k++) if (t >= WEAR[k][0]) i = k;
  const mixU = i === 0 ? 1 : clamp((t - WEAR[i][0]) / 0.45);
  return { cur: WEAR[i][1], prev: WEAR[Math.max(0, i - 1)][1], mix: mixU };
}

function Table({ x, y, w, h, title, o, children, glow = 0 }: { x: number; y: number; w: number; h: number; title: string; o: number; children?: ReactNode; glow?: number }) {
  if (o <= 0.001) return null;
  return (
    <g opacity={o}>
      {glow > 0 && <Glow id={ID} k="emu" x={x + w / 2} y={y + h / 2} r={w * 0.8} ry={h} o={glow} />}
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#1a1405" stroke={EMU_LT} strokeWidth={2.5} />
      <T x={x + 18} y={y + 32} size={24} anchor="start" weight={750} color={EMU_LT}>
        {title}
      </T>
      <line x1={x + 14} y1={y + 46} x2={x + w - 14} y2={y + 46} stroke={EMU_LT} strokeOpacity={0.25} strokeWidth={2} />
      {children}
    </g>
  );
}

const fmt = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');
  const worldO = v('world');
  const carX = v('carX');
  const roof: [number, number] = [carX, roofY];

  // the card's pose
  const wear = wearAt(t);
  const toCar = v('toCar') * (t < voice.at(6) ? 1 : 0);
  const toCar2 = v('toCar2');
  let cx = v('cardX');
  let cy = v('cardY');
  let cs = v('cardS');
  if (toCar > 0) {
    const [qx, qy] = qbez([CARD.x, CARD.y], [800, 120], roof, toCar);
    cx = qx;
    cy = qy;
    cs = lerp(1.12, 0.39, toCar);
  }
  if (toCar2 > 0) {
    cx = lerp(CARD.x, carX, toCar2);
    cy = lerp(CARD.y, roofY - 6, toCar2);
    cs = lerp(1, 0.4, toCar2);
  }
  const melt = v('melt');
  if (melt > 0 && t < voice.at(8)) {
    const tx = TMAP_BIG.x + 30 + 80 * TMAP_BIG.s;
    const ty = TMAP_BIG.y + 76 * TMAP_BIG.s;
    cx = lerp(400, tx, melt);
    cy = lerp(200, ty, melt);
    cs = lerp(0.8, 0.35, melt);
  }
  // visible: until it rides the car (line 2), and again from the fresh token on
  const phaseA = t < voice.at(3) ? v('cardO') : 0;
  const phaseB = t >= voice.on(6, 'fresh') - 0.1 ? v('cardO2') * (melt > 0 && t < voice.at(8) ? 1 - clamp((melt - 0.6) / 0.4) : 1) : 0;
  const prof = v('profile');
  const phaseProfile = t >= voice.at(8) && t < voice.on(8, 'seeded') + 0.6 ? 0 : 1;
  const cardO = Math.max(phaseA, phaseB) * phaseProfile;
  const greyKey = t >= voice.on(7, 'nothing') - 0.1 && t < voice.at(8) ? 1 : 0;
  const release = v('release');
  const press = t < voice.on(0, 'leaves') ? 1 : 1 - release;

  // the ticket in flight to the token route (line 3–5)
  const fly = v('fly');
  const lookup = v('lookup');
  const destroy = v('destroy');
  const flyO = t >= voice.at(3) && t < voice.at(6) ? clamp(fly * 4) * (1 - clamp(destroy * 3)) : 0;
  const [fx0, fy0] = qbez([APP.x + APP.w + 40, ROAD_Y - 28], [620, ROAD_Y - 40], [DOOR.x, DOOR.y - 10], fly);
  const rowP: [number, number] = [PEND.x + 70, PEND.y + 76];
  const fx = lerp(fx0, rowP[0], lookup);
  const fy = lerp(fy0, rowP[1], lookup);

  // map pose
  const mp = v('mapPose');
  const mx = lerp(TMAP.x, TMAP_BIG.x, mp);
  const my = lerp(TMAP.y, TMAP_BIG.y, mp);
  const ms = lerp(1, TMAP_BIG.s, mp);

  const clockSmall = v('clockSmall');
  const clockO = v('clock') * (1 - clamp(destroy * 2)) * (t < voice.at(6) ? 1 : 0) * (t >= voice.at(10) ? 1 - v('clockSmall') : 1);
  const left = 600 - Math.max(0, t - voice.on(1, 'expires') + 0.15);
  const ckX = lerp(880, PEND.x + PEND.w - 28, clockSmall);
  const ckY = lerp(160, PEND.y + 72, clockSmall);
  const ckR = lerp(42, 17, clockSmall);

  // secret compare
  const scan = v('scan');
  const nChar = SECRET.length;
  const step = Math.min(nChar - 1, Math.floor(scan * nChar));

  const trust = v('trust');

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />
      <Motes pts={MOTES} t={t} />

      {/* ───── the world ───── */}
      <g opacity={worldO}>
        <Road id={ID} x1={60} x2={TW.x + 10} y={ROAD_Y} flow={carX} o={v('road')} h={22} />
        <AppBox id={ID} x={APP.x} y={APP.y} w={APP.w} h={APP.h} host="" screen={0.5 * trust} screenLabel={0} />
        {trust > 0 && <Glow id={ID} k="app" x={APP.x + APP.w / 2} y={APP.y + APP.h / 2} r={220} o={trust * 0.7} />}
        <Tower id={ID} g={TW} kind="emu" sign="localhost:4001" t={t} lit={0.2}>
          <rect x={TW.face.x} y={TW.face.y} width={TW.face.w} height={TW.face.h} rx={12} fill="#2a1d02" stroke={EMU_LT} strokeOpacity={0.4} strokeWidth={2} />
          <rect x={TW.face.x + 40} y={TW.face.y + 40} width={TW.face.w - 80} height={TW.face.h - 40} rx={10} fill={EMU_LT} opacity={0.14} />
        </Tower>
        {/* the provider goes dark: the app trusts the cookie now */}
        {trust > 0 && <rect x={TW.x - 4} y={TW.y + 6} width={TW.w + 24} height={TW.h} rx={20} fill="#05070c" opacity={0.72 * trust} />}
        <line x1={TW.x + TW.w / 2} y1={ROAD_Y + 4} x2={TW.x + TW.w / 2} y2={TMAP.y + 60} stroke={EMU_LT} strokeOpacity={0.35 * Math.max(v('pend') * v('pendO'), v('tmap'))} strokeWidth={3} strokeDasharray="5 7" />
        <line x1={TW.x + TW.w / 2} y1={TMAP.y + 60} x2={TMAP.x + TMAP.w} y2={TMAP.y + 60} stroke={EMU_LT} strokeOpacity={0.35 * v('tmap') * (1 - mp)} strokeWidth={3} strokeDasharray="5 7" />
      </g>

      {/* pending codes */}
      <Table x={PEND.x} y={PEND.y} w={PEND.w} h={PEND.h} title="pending codes" o={v('pend') * v('pendO') * worldO} glow={lookup * (1 - destroy) * 0.8}>
        {v('pendRow') > 0 && (
          <g opacity={clamp(v('pendRow') * 2) * (1 - clamp(destroy * 2.5))} transform={`translate(${(1 - v('pendRow')) * 60},${destroy * 10})`}>
            <rect x={PEND.x + 10} y={PEND.y + 54} width={PEND.w - 64} height={40} rx={8} fill={EMU_LT} opacity={0.08 + 0.3 * lookup} />
            <text x={PEND.x + 22} y={PEND.y + 82} fontFamily={MONO} fontSize={22} fontWeight={700} fill={CODE_LT}>
              3f9a1c…
            </text>
            <text x={PEND.x + 122} y={PEND.y + 82} fontFamily={MONO} fontSize={22} fill={DIM}>
              →
            </text>
            <Avatar id={ID} x={PEND.x + 162} y={PEND.y + 74} r={14} who="octo" />
            <T x={PEND.x + 182} y={PEND.y + 82} size={22} anchor="start" weight={700} color={OCTO_LT}>
              octocat
            </T>
          </g>
        )}
        {destroy > 0 && destroy < 1 &&
          CRUMBS.map((cr, i) => (
            <rect
              key={i}
              x={PEND.x + 130 + cr.dx * destroy * 0.5}
              y={PEND.y + 74 + cr.dy * destroy}
              width={cr.r * 2}
              height={cr.r * 1.4}
              fill={i % 2 ? CODE_LT : EMU_LT}
              opacity={1 - destroy}
              transform={`rotate(${cr.rot * destroy},${PEND.x + 130},${PEND.y + 74})`}
            />
          ))}
      </Table>

      {/* the token map */}
      <g transform={`translate(${mx},${my}) scale(${ms})`}>
        <Table x={0} y={0} w={TMAP.w} h={TMAP.h} title="token map" o={v('tmap')} glow={0.9 * v('inj')}>
          {v('tRow') > 0 && (
            <g opacity={clamp(v('tRow') * 2)} transform={`translate(${(1 - v('tRow')) * 60},0)`}>
              <text x={18} y={82} fontFamily={MONO} fontSize={22} fontWeight={700} fill={TOKEN_LT}>
                gho_Zk4…
              </text>
              <g opacity={v('tPoint')}>
                <text x={132} y={82} fontFamily={MONO} fontSize={22} fill={DIM}>
                  →
                </text>
                <Avatar id={ID} x={172} y={74} r={14 + 8 * v('isOcto')} who="octo" glow={0.7 * v('isOcto')} />
                <T x={196 + 6 * v('isOcto')} y={82} size={22} anchor="start" weight={700} color={OCTO_LT}>
                  octocat
                </T>
              </g>
              <g opacity={v('tScope')}>
                <rect x={14} y={92} width={136} height={26} rx={13} fill="none" stroke={TOKEN_LT} strokeWidth={2} />
                <text x={82} y={111} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={TOKEN_LT}>
                  user, repo
                </text>
                <T x={160} y={111} size={20} anchor="start" weight={600} color={DIM}>
                  scopes asked for
                </T>
              </g>
            </g>
          )}
          {v('lens') > 0 && (
            <g opacity={v('lens')} transform={`translate(${lerp(260, 120, v('lens'))},${lerp(20, 70, v('lens'))})`}>
              <circle r={26} fill={EMU_LT} fillOpacity={0.12} stroke="#fff" strokeWidth={4} />
              <line x1={18} y1={18} x2={36} y2={36} stroke="#fff" strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
        </Table>
      </g>

      {/* ───── line 1: ten minutes ───── */}
      {clockO > 0 && (
        <g opacity={clockO}>
          <Clock x={ckX} y={ckY} r={ckR} turn={(600 - left) / 60} color={EMU_LT} fill={(600 - left) / 600} />
          {clockSmall < 0.5 && (
            <g opacity={1 - clockSmall * 2}>
              <text x={ckX} y={ckY + ckR + 38} textAnchor="middle" fontFamily={MONO} fontSize={32} fontWeight={800} fill={EMU_LT}>
                {fmt(left)}
              </text>
              <T x={CARD.x} y={286} size={28} weight={750} color={INK}>
                expires in 10 minutes
              </T>
            </g>
          )}
        </g>
      )}
      <text x={CARD.x} y={328} textAnchor="middle" fontFamily={MONO} fontSize={26} fontWeight={700} fill={INK} opacity={v('sum')}>
        10 × 60 × 1000 ms = 600,000 ms
      </text>
      <T x={CARD.x} y={CARD.y + 106} size={26} weight={700} color={CODE_LT} o={v('mintLbl')}>
        a one-time code
      </T>
      <T x={APP.x} y={70} size={22} anchor="start" weight={600} color={DIM} o={v('exNote2')}>
        code and token values: examples
      </T>

      {/* ───── line 2: back to the app, and the state compared ───── */}
      {v('gate') > 0 && (
        <g opacity={v('gate')}>
          <T x={560} y={112} size={28} anchor="start" weight={800} color={APP_LT}>
            compare the state
          </T>
          {['sent', 'back'].map((lbl, r) => (
            <g key={lbl}>
              <T x={560} y={160 + r * 44} size={24} anchor="start" weight={600} color={DIM}>
                {lbl}
              </T>
              <rect x={636} y={134 + r * 44} width={196} height={36} rx={8} fill="#0e1626" stroke={r === 1 ? mix(mix('#5d6a80', GOOD, v('stateOk')), BAD, v('forged')) : '#5d6a80'} strokeWidth={2.5} />
              <text x={650} y={159 + r * 44} fontFamily={MONO} fontSize={22} fontWeight={700} fill={r === 1 ? mix(INK, BAD, v('forged')) : INK} opacity={r === 1 ? 1 - v('forged') : 1}>
                state=7c1e…
              </text>
              {r === 1 && (
                <T x={650} y={161 + r * 44} size={22} anchor="start" weight={700} color={BAD} o={v('forged')}>
                  a different one
                </T>
              )}
            </g>
          ))}
          <Check x={860} y={196} r={15} p={v('stateOk') * (1 - v('forged'))} w={6} />
          <Cross x={860} y={196} r={13} p={v('stop')} w={6} />
          <T x={560} y={262} size={28} anchor="start" weight={800} color={BAD} o={v('stop')}>
            no match: stop
          </T>
        </g>
      )}
      <T x={560} y={300} size={26} anchor="start" weight={750} color={INK} o={v('exNote')}>
        example app: no check
      </T>

      {/* the browser */}
      {v('car') > 0 && t < voice.at(4) && (
        <Browser
          id={ID}
          x={carX}
          y={ROAD_Y - 2}
          s={CAR_S}
          o={v('car')}
          spin={carX / 69}
          roof={
            <g>
              <Ticket x={-34} y={-40} s={0.82} o={v('toCar') >= 1 ? 1 : 0} />
              <Tag x={84} y={-38} text="state" size={22} color={EMU_LT} o={v('chipState')} />
            </g>
          }
        />
      )}
      {v('car2') > 0 && <Browser id={ID} x={CAR_AT.app} y={ROAD_Y - 2} s={CAR_S} o={v('car2')} spin={0} />}

      {/* ───── line 3: server to server ───── */}
      {v('s2s') > 0 && (
        <g>
          <Arc a={[APP.x + APP.w + 20, ROAD_Y - 24]} c={[640, ROAD_Y - 60]} b={[DOOR.x, DOOR.y - 10]} p={v('s2s')} color={APP_LT} w={4} />
          <text x={620} y={ROAD_Y - 66} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={700} fill={INK} opacity={clamp(v('s2s') * 2 - 1)}>
            POST /login/oauth/access_token
          </text>
          <T x={620} y={ROAD_Y - 104} size={26} weight={750} color={APP_LT} o={v('s2sLbl')}>
            server to server
          </T>
        </g>
      )}
      {flyO > 0 && <Ticket x={fx} y={fy} s={0.7} o={flyO} rot={Math.sin(t * 2) * 4} />}
      {v('curtain') > 0 && (
        <g opacity={v('curtain')}>
          {[0, 1].map((k) => (
            <path
              key={k}
              d={k === 0 ? `M330,${ROAD_Y - 120} h50 q-10,60 0,120 h-50 Z` : `M430,${ROAD_Y - 120} h-50 q10,60 0,120 h50 Z`}
              fill="#3b2f5c"
              stroke={CODE}
              strokeWidth={2}
            />
          ))}
          <rect x={322} y={ROAD_Y - 128} width={116} height={10} rx={5} fill={CODE} />
          <T x={300} y={ROAD_Y - 150} size={24} anchor="start" weight={700} color={CODE_LT}>
            browser never sees this
          </T>
        </g>
      )}

      {/* ───── line 4: the client secret, compared in constant time ───── */}
      {v('secret') > 0 && (
        <g opacity={v('secret')}>
          <T x={470} y={118} size={28} anchor="start" weight={800} color={INK}>
            client secret
          </T>
          <T x={688} y={118} size={24} anchor="start" weight={700} color={EMU_LT} o={v('ctLbl')}>
            constant-time compare
          </T>
          {['sent', 'stored'].map((lbl, r) => (
            <g key={lbl}>
              <T x={470} y={172 + r * 46} size={22} anchor="start" weight={600} color={DIM}>
                {lbl}
              </T>
              <text x={560} y={172 + r * 46} fontFamily={MONO} fontSize={22} fontWeight={700} fill={INK}>
                {SECRET}
              </text>
            </g>
          ))}
          {scan > 0 && scan < 1 && <rect x={556 + step * 13.2} y={148} width={15} height={78} rx={4} fill={EMU_LT} opacity={0.4} />}
          {/* every character is visited, match or not: one tick per step */}
          {Array.from({ length: nChar }, (_, i) => (
            <rect key={i} x={560 + i * 13.2 + 2} y={234} width={9} height={6} rx={2} fill={i <= step && scan > 0 ? GOOD : '#3e4658'} />
          ))}
          <Check x={898} y={176} r={15} p={v('match')} w={6} />
          <T x={898} y={222} size={24} weight={800} color={GOOD} o={v('match')}>
            match
          </T>
        </g>
      )}

      {/* ───── line 5: one code, one use ───── */}
      <T x={600} y={180} size={42} weight={800} color={INK} o={v('oneUse')}>
        one code, one use
      </T>
      {v('replay') > 0 && t < voice.at(6) + 0.8 && (
        <g opacity={1 - (t > voice.at(6) ? clamp((t - voice.at(6)) / 0.8) : 0)}>
          {(() => {
            const p = v('replay');
            const x = p < 0.5 ? lerp(700, DOOR.x - 60, p * 2) : lerp(DOOR.x - 60, 760, (p - 0.5) * 2);
            return (
              <g>
                <Ticket x={x} y={DOOR.y} s={0.7} rot={p * 30} o={0.9} />
                <Cross x={DOOR.x - 10} y={DOOR.y} r={16} p={clamp(p * 2 - 0.9)} w={6} />
              </g>
            );
          })()}
          <T x={600} y={240} size={26} weight={700} color={BAD} o={v('errText')}>
            “The code passed is incorrect or expired.”
          </T>
        </g>
      )}

      {/* ───── line 7: the injection point ───── */}
      <T x={TMAP_BIG.x + (TMAP.w * TMAP_BIG.s) / 2} y={120} size={36} weight={800} color={EMU_LT} o={v('inj')}>
        the injection point
      </T>
      <T x={400} y={290} size={26} weight={700} color={DIM} o={v('outside') * (1 - clamp(melt * 3))}>
        outside: just a string
      </T>
      <T x={TMAP_BIG.x + (TMAP.w * TMAP_BIG.s) / 2} y={352} size={30} weight={800} color={OCTO_LT} o={v('isOcto') * mp}>
        inside: it is octocat
      </T>
      <T x={TMAP_BIG.x + (TMAP.w * TMAP_BIG.s) / 2} y={396} size={24} weight={600} color={DIM} o={v('mem') * mp}>
        in memory, no database
      </T>

      {/* ───── line 8: GET /user ───── */}
      {v('getUser') > 0 && (
        <g>
          <Arc a={[APP.x + APP.w + 20, ROAD_Y - 24]} c={[640, ROAD_Y - 60]} b={[DOOR.x, DOOR.y - 10]} p={v('getUser')} color={APP_LT} w={4} />
          <g opacity={v('getLbl')}>
          <text x={560} y={ROAD_Y - 64} textAnchor="middle" fontFamily={MONO} fontSize={24} fontWeight={800} fill={INK} opacity={clamp(v('getUser') * 2 - 1)}>
            GET /user
          </text>
          <Tag x={800} y={ROAD_Y - 74} text="Bearer gho_Zk4…" mono size={22} color={TOKEN_LT} o={v('bearer')} />
          </g>
        </g>
      )}
      {prof > 0 && t < voice.on(8, 'seeded') + 0.6 && (
        <g transform={`translate(${lerp(DOOR.x, CARD.x, prof)},${lerp(DOOR.y - 40, CARD.y, prof)}) scale(${lerp(0.3, 1, prof)})`} opacity={clamp(prof * 3)}>
          {Wrapper({ w: 'profile' })}
        </g>
      )}

      {/* ───── line 9 ───── */}
      {v('encoded') > 0 && (
        <g opacity={v('encoded')}>
          <T x={CARD.x + 110} y={CARD.y + 8} size={28} anchor="start" weight={800} color={COOKIE_LT}>
            encoded, not signed
          </T>
          <text x={CARD.x + 40} y={CARD.y + 124} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={600} fill={DIM} opacity={v('encCode')}>
            base64url(JSON.stringify(session))
          </text>
        </g>
      )}
      <T x={APP.x} y={ROAD_Y + 64} size={28} anchor="start" weight={800} color={APP_LT} o={trust * (t < voice.at(10) ? 1 : 0)}>
        app trusts the cookie
      </T>

      {/* ───── the identity card ───── */}
      {cardO > 0 && (
        <g transform={`translate(${cx},${cy}) scale(${cs})`} opacity={cardO}>
          <Glow id={ID} k="octo" x={0} y={0} r={260} ry={150} o={0.35} />
          {wear.mix < 1 && <g opacity={1 - wear.mix} transform={`scale(${1 - 0.12 * wear.mix})`}>{Wrapper({ w: wear.prev, grey: greyKey })}</g>}
          <g opacity={wear.mix} transform={`scale(${0.88 + 0.12 * wear.mix}) translate(0,${press * 4})`}>
            {Wrapper({ w: wear.cur, grey: greyKey, glow: press })}
          </g>
        </g>
      )}
      <T x={CARD.x} y={CARD.y + 98} size={22} weight={600} color={DIM} o={v('exKey')}>
        a new token (an example)
      </T>
      {false && toCar >= 1 && t < voice.at(3) && v('chipCode') > 0 && (
        <T x={carX - 34} y={roofY - 50} size={24} weight={700} color={CODE_LT} o={v('chipCode')}>
          code
        </T>
      )}

      {/* ───── line 10: the chain ───── */}
      {v('chain') > 0 && (
        <g opacity={v('chain')}>
          {CHAIN.map((ch, i) => {
            const x = 240 + i * 200;
            const lit = clamp((t - ch.at) / 0.4);
            return (
              <g key={ch.label} opacity={0.35 + 0.65 * lit}>
                {i > 0 && <line x1={x - 140} y1={410} x2={x - 64} y2={410} stroke={mix('#3e4658', EMU_LT, lit)} strokeWidth={4} />}
                {i > 0 && <path d={`M${x - 64},${402} l12,8 l-12,8 Z`} fill={mix('#3e4658', EMU_LT, lit)} />}
                <g transform={`translate(${x},410)`}>
                  <Mini w={ch.w} />
                </g>
                <T x={x} y={474} size={26} weight={750} color={mix('#8da2be', '#ffffff', lit)}>
                  {ch.label}
                </T>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
