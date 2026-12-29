// An App on Every Kind, chapter 3: a reading app's settings fold into one kind-30078 event, are signed,
// handed to a relay and pulled by three devices that wake up configured; then a second event, kind 27235,
// names an upload URL and method, rides in an Authorization header to a web server that keeps no nostr data, and passes four
// checks. One key, two jobs.
import { interpolateRgb } from 'd3';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER, Arrow, CastDefs, Check, Cross, DIM, DocCard, EventCard, GREEN, Glow, INK, KeyStamp, KindBadge, LINE, MONO, Marks,
  MiniCard, Padlock, Phone, RED, ROWS, ROW_FILL, Relay, TEAL, TEAL_LIT, Txt, VIOLET, bump, clamp, lerp, seg,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const PHONE0 = { x: 640, y: 300, w: 270, h: 440 };
const CARD_C = { x: 640, y: 318, s: 0.95 };
const CARD_L = { x: 330, y: 318, s: 0.95 };
const RELAY = { x: 200, y: 330, w: 230, h: 110 };
const OTHER = { x: 250, y: 330 };
const SERVER = { x: 1040, y: 330, w: 340, h: 400 };
const SV_TOP = SERVER.y - SERVER.h / 2;
const CHECKS = ['kind is 27235', 'within about 60 s', 'u is the request URL', 'method matches'];
const checkY = (i: number) => SV_TOP + 110 + i * 74;
const DEVICES = [
  { kind: 'laptop', x: 1010, y: 220 },
  { kind: 'phone', x: 880, y: 430 },
  { kind: 'tablet', x: 1120, y: 440 },
] as const;
const screenColor = interpolateRgb('#dbe4ef', '#0b1422');
const card = (u: number) => ({ x: lerp(CARD_C.x, CARD_L.x, u), y: CARD_C.y, s: CARD_C.s });
/** a card-local point on the stage, for a card at (x, y, s) */
const local = (c: { x: number; y: number; s: number }, lx: number, ly: number) => ({
  x: c.x + (lx - 200) * c.s,
  y: c.y + (ly - 274) * c.s,
});

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const c = {
    life: ch('life'), phoneIn: ch('phoneIn'), theme: ch('theme'), font: ch('font'), db: ch('db'), noDb: ch('noDb'),
    where: ch('where'), fold: ch('fold'), kindA: ch('kindA'), appData: ch('appData'), slot: ch('slot'), dTag: ch('dTag'),
    other: ch('other'), clash: ch('clash'), merge: ch('merge'), otherOut: ch('otherOut'),
    sign1: ch('sign1'), relay: ch('relay'), toRelay: ch('toRelay'), devices: ch('devices'), copies: ch('copies'),
    wake: ch('wake'), asDb: ch('asDb'), view: ch('view'), l2Out: ch('l2Out'),
    turn: ch('turn'), server: ch('server'), noNostr: ch('noNostr'), pw: ch('pw'), acct: ch('acct'), credOut: ch('credOut'),
    card2: ch('card2'), kindB: ch('kindB'), uTag: ch('uTag'), method: ch('method'), sign2: ch('sign2'), header: ch('header'),
    chipsOut: ch('chipsOut'), send: ch('send'), checks: ch('checks'), t1: ch('t1'), t2: ch('t2'), t3: ch('t3'), t4: ch('t4'),
    pass: ch('pass'), file: ch('file'), prove: ch('prove'), real: ch('real'), fin: ch('fin'), oneKey: ch('oneKey'), secret: ch('secret'),
  };
  tl.tween(c.life, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — a reading app with settings; normally a company database; here, no backend
  tl.tween(c.phoneIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(c.theme, 1, { at: v.on(0, 'theme') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.font, 1, { at: v.on(0, 'font size') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.db, 1, { at: v.on(0, 'company') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(c.noDb, 1, { at: v.on(0, 'no backend') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.db, 0, { at: v.after(0, 'all') + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.where, 1, { at: v.on(0, 'where') - 0.1, dur: 0.6, ease: ease.pop });

  // line 1 — into an event: kind 30078, a blank slot, a d tag naming the app; same name overwrites
  tl.tween(c.where, 0, { at: v.at(1) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(c.fold, 1, { at: v.on(1, 'into') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(c.kindA, 1, { at: v.on(1, '30078') - 0.1, dur: 0.45, ease: ease.move });
  tl.tween(c.appData, 1, { at: v.on(1, '30078') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(c.slot, 1, { at: v.on(1, 'blank slot') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(c.dTag, 1, { at: v.on(1, 'identifier') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.other, 1, { at: v.on(1, 'each app') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(c.clash, 1, { at: v.on(1, 'two pick') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(c.merge, 1, { at: v.on(1, 'one name') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.otherOut, 1, { at: v.end(1) + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(c.appData, 0, { at: v.on(1, 'each app') - 0.1, dur: 0.4, ease: ease.move });

  // line 2 — sign it, hand it to a relay, every device reads it; the relay never knew what it meant
  tl.tween(c.sign1, 1, { at: v.on(2, 'sign') - 0.15, dur: 0.6, ease: ease.linear });
  tl.tween(c.relay, 1, { at: v.on(2, 'hand') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(c.toRelay, 1, { at: v.on(2, 'hand') , dur: 1.0, ease: ease.move });
  tl.tween(c.devices, 1, { at: v.on(2, 'every device') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(c.copies, 1, { at: v.on(2, 'reads') - 0.2, dur: 1.4, ease: ease.linear });
  tl.tween(c.wake, 1, { at: v.on(2, 'wakes') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.asDb, 1, { at: v.on(2, 'personal') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.view, 1, { at: v.on(2, 'never knew') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(c.l2Out, 1, { at: v.end(2) + 0.25, dur: 0.6, ease: ease.move });

  // line 3 — turn it around: an ordinary web server, no password, no account; sign a second event
  tl.tween(c.turn, 1, { at: v.on(3, 'turn') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(c.server, 1, { at: v.on(3, 'upload') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.noNostr, 1, { at: v.on(3, 'keeps nothing') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.pw, 1, { at: v.on(3, 'password') - 0.2, dur: 0.6, ease: ease.linear });
  tl.tween(c.acct, 1, { at: v.on(3, 'account') - 0.2, dur: 0.6, ease: ease.linear });
  tl.tween(c.credOut, 1, { at: v.after(3, 'account') + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(c.card2, 1, { at: v.on(3, 'sign a second') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.file, 1, { at: v.on(3, 'upload a file') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(c.prove, 1, { at: v.on(3, 'prove') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(c.file, 2, { at: v.on(3, 'sign a second') - 0.5, dur: 0.5, ease: ease.move });

  // line 4 — kind 27235 names the URL and method; signed; sent in the Authorization header
  tl.tween(c.kindB, 1, { at: v.on(4, 'this kind') - 0.1, dur: 0.45, ease: ease.move });
  tl.tween(c.uTag, 1, { at: v.on(4, 'exact web') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.method, 1, { at: v.on(4, 'method') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.sign2, 1, { at: v.on(4, 'you sign') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(c.chipsOut, 1, { at: v.on(4, 'send') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(c.header, 1, { at: v.on(4, 'send') , dur: v.on(4, 'header') - v.on(4, 'send') + 0.3, ease: ease.move });

  // line 5 — four checks, in order; all pass; the signature is real
  tl.tween(c.send, 1, { at: v.on(5, 'the server') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(c.checks, 1, { at: v.on(5, 'four checks') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.t1, 1, { at: v.on(5, 'right kind') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(c.t2, 1, { at: v.on(5, 'fresh') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(c.t3, 1, { at: v.on(5, 'match the request') - 0.1, dur: 0.5, ease: ease.draw });
  tl.tween(c.t4, 1, { at: v.on(5, 'method match') , dur: 0.5, ease: ease.draw });
  tl.tween(c.pass, 1, { at: v.on(5, 'all four') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.real, 1, { at: v.on(5, 'signature') - 0.1, dur: 0.6, ease: ease.pop });

  // line 6 — same key, two jobs; no secret stored
  tl.tween(c.fin, 1, { at: v.at(6) - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(c.oneKey, 1, { at: v.on(6, 'two jobs') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(c.secret, 1, { at: v.on(6, 'without') - 0.1, dur: 0.7, ease: ease.enter });

  return { tl, cam, c };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Settings({ x, y, theme, font, dark = 1 }: { x: number; y: number; theme: number; font: number; dark?: number }) {
  return (
    <g>
      <g opacity={theme}>
        <Txt x={x - 92} y={y - 52} size={24} anchor="start" color={INK} weight={600} halo={false}>theme</Txt>
        <rect x={x + 28} y={y - 72} width={62} height={30} rx={15} fill={lerp(0, 1, dark) > 0.5 ? '#0d3b3a' : '#334155'} stroke={TEAL} strokeWidth={2} />
        <circle cx={x + 28 + lerp(15, 47, dark)} cy={y - 57} r={11} fill={TEAL_LIT} />
        <Txt x={x + 90} y={y - 18} size={24} anchor="end" color={TEAL_LIT} weight={700} halo={false}>dark</Txt>
      </g>
      <g opacity={font}>
        <Txt x={x - 92} y={y + 34} size={24} anchor="start" color={INK} weight={600} halo={false}>font size</Txt>
        <line x1={x - 92} y1={y + 66} x2={x + 50} y2={y + 66} stroke={LINE} strokeWidth={5} strokeLinecap="round" />
        <line x1={x - 92} y1={y + 66} x2={x - 92 + 142 * 0.45 * font} y2={y + 66} stroke={TEAL} strokeWidth={5} strokeLinecap="round" />
        <circle cx={x - 92 + 142 * 0.45 * font} cy={y + 66} r={10} fill={TEAL_LIT} />
        <Txt x={x + 92} y={y + 74} size={26} anchor="end" color={TEAL_LIT} weight={700} mono halo={false}>18</Txt>
      </g>
    </g>
  );
}

function Database({ x, y, opacity, cross }: { x: number; y: number; opacity: number; cross: number }) {
  if (opacity <= 0.003) return null;
  const w = 150;
  const h = 150;
  return (
    <g opacity={opacity}>
      <path d={`M ${x - w / 2} ${y - h / 2} L ${x - w / 2} ${y + h / 2} A ${w / 2} 22 0 0 0 ${x + w / 2} ${y + h / 2} L ${x + w / 2} ${y - h / 2}`} fill="#1a2232" stroke={LINE} strokeWidth={3} />
      <ellipse cx={x} cy={y - h / 2} rx={w / 2} ry={22} fill="#243047" stroke={LINE} strokeWidth={3} />
      {[0, 1].map((i) => (
        <path key={i} d={`M ${x - w / 2} ${y - h / 2 + 50 + i * 46} A ${w / 2} 22 0 0 0 ${x + w / 2} ${y - h / 2 + 50 + i * 46}`} fill="none" stroke={LINE} strokeWidth={2} opacity={0.5} />
      ))}
      <Txt x={x} y={y + h / 2 + 62} size={28} color={INK} weight={600}>company database</Txt>
      <Cross x={x} y={y} r={70} width={9} draw={cross} opacity={cross > 0 ? 1 : 0} />
    </g>
  );
}

function Device({ kind, x, y, dark, opacity }: { kind: 'laptop' | 'phone' | 'tablet'; x: number; y: number; dark: number; opacity: number }) {
  if (opacity <= 0.003) return null;
  const scr = screenColor(dark);
  const sw = kind === 'laptop' ? 190 : kind === 'tablet' ? 170 : 86;
  const sh = kind === 'laptop' ? 118 : kind === 'tablet' ? 124 : 150;
  const lines = (
    <g>
      <rect x={x - sw / 2 + 14} y={y - sh / 2 + 14} width={sw * 0.5} height={10} rx={5} fill={dark > 0.5 ? TEAL_LIT : '#64748b'} />
      <rect x={x - sw / 2 + 14} y={y - sh / 2 + 34} width={sw - 28} height={7} rx={3.5} fill={dark > 0.5 ? INK : '#94a3b8'} opacity={0.7} />
      <rect x={x - sw / 2 + 14} y={y - sh / 2 + 50} width={(sw - 28) * 0.8} height={7} rx={3.5} fill={dark > 0.5 ? INK : '#94a3b8'} opacity={0.7} />
    </g>
  );
  return (
    <g opacity={opacity}>
      {dark > 0.01 && <Glow x={x} y={y} r={sw} color={TEAL} opacity={bump(dark) * 0.8} />}
      {kind === 'laptop' && (
        <path d={`M ${x - sw / 2 - 26} ${y + sh / 2 + 22} L ${x + sw / 2 + 26} ${y + sh / 2 + 22} L ${x + sw / 2 + 8} ${y + sh / 2 + 6} L ${x - sw / 2 - 8} ${y + sh / 2 + 6} Z`} fill="#334155" stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
      )}
      <rect x={x - sw / 2 - 9} y={y - sh / 2 - 9} width={sw + 18} height={sh + 18} rx={kind === 'laptop' ? 8 : 16} fill="#1b2433" stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
      <rect x={x - sw / 2} y={y - sh / 2} width={sw} height={sh} rx={kind === 'laptop' ? 4 : 8} fill={scr} />
      {lines}
    </g>
  );
}

function ServerPanel({ x, y, w, h, opacity, glow }: { x: number; y: number; w: number; h: number; opacity: number; glow: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow x={x} y={y} r={w} color={GREEN} opacity={glow} />}
      <rect x={x - w / 2} y={y - h / 2 + 8} width={w} height={h} rx={20} fill="#000" opacity={0.3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={20} fill="#151d2b" stroke={LINE} strokeWidth={3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={58} rx={20} fill="#1f2a3d" />
      <rect x={x - w / 2} y={y - h / 2 + 38} width={w} height={20} fill="#1f2a3d" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x - w / 2 + 26 + i * 22} cy={y - h / 2 + 29} r={6} fill={i === 0 ? GREEN : LINE} opacity={0.8} />
      ))}
      <line x1={x - w / 2} y1={y - h / 2 + 58} x2={x + w / 2} y2={y - h / 2 + 58} stroke={LINE} strokeWidth={2} opacity={0.5} />
    </g>
  );
}

function Clock({ x, y, r, life }: { x: number; y: number; r: number; life: number }) {
  const a = life * 2.2;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={INK} strokeWidth={3} />
      <line x1={x} y1={y} x2={x + Math.sin(a) * r * 0.75} y2={y - Math.cos(a) * r * 0.75} stroke={TEAL_LIT} strokeWidth={3} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x} y2={y - r * 0.5} stroke={INK} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (ref: (typeof c)[keyof typeof c]) => s.get(ref);
  const life = g(c.life);

  const phoneIn = g(c.phoneIn);
  const theme = g(c.theme);
  const font = g(c.font);
  const db = g(c.db);
  const noDb = g(c.noDb);
  const where = g(c.where);
  const fold = g(c.fold);
  const kindA = g(c.kindA);
  const slot = g(c.slot);
  const dTag = g(c.dTag);
  const other = g(c.other);
  const clash = g(c.clash);
  const merge = g(c.merge);
  const otherOut = g(c.otherOut);
  const sign1 = g(c.sign1);
  const relay = g(c.relay);
  const toRelay = g(c.toRelay);
  const devices = g(c.devices);
  const copies = g(c.copies);
  const wake = g(c.wake);
  const asDb = g(c.asDb);
  const view = g(c.view);
  const l2Out = g(c.l2Out);
  const turn = g(c.turn);
  const server = g(c.server);
  const noNostr = g(c.noNostr);
  const pw = g(c.pw);
  const acct = g(c.acct);
  const credOut = g(c.credOut);
  const card2 = g(c.card2);
  const kindB = g(c.kindB);
  const uTag = g(c.uTag);
  const method = g(c.method);
  const sign2 = g(c.sign2);
  const header = g(c.header);
  const chipsOut = g(c.chipsOut);
  const send = g(c.send);
  const checks = g(c.checks);
  const ticks = [g(c.t1), g(c.t2), g(c.t3), g(c.t4)];
  const pass = g(c.pass);
  const real = g(c.real);
  const fin = g(c.fin);
  const oneKey = g(c.oneKey);
  const secret = g(c.secret);
  const bob = Math.sin(life * 0.9) * 4;

  // ---- the first card (kind 30078)
  const overwritten = merge * (1 - otherOut);
  const cardA = { x: CARD_C.x, y: CARD_C.y + bob, s: lerp(0.4, CARD_C.s, fold) };
  const intoRelay = toRelay;
  const relayPos = { x: lerp(RELAY.x, -260, turn), y: RELAY.y };
  const aPos = {
    x: lerp(cardA.x, relayPos.x, intoRelay),
    y: lerp(cardA.y, relayPos.y, intoRelay) - Math.sin(intoRelay * Math.PI) * 60,
    s: lerp(cardA.s, 0.08, intoRelay),
  };
  const aOp = Math.min(1, fold * 2) * (1 - seg(intoRelay, 0.8, 1));
  const kindAStr = kindA >= 0.5 ? '30078' : '';
  const kindAFlip = Math.abs(Math.cos(Math.PI * kindA));
  const stamp1 = sign1; // 0 → 1: stamp comes down (0..0.5), lifts away (0.5..1)
  const sigLit1 = seg(sign1, 0.45, 0.6);
  const contentA = (
    <g opacity={seg(aPos.s, 0.86, 0.94)}>
      <g opacity={1 - overwritten}>
        <text x={130} y={44} fontSize={22} fontFamily={MONO} fontWeight={600} fill={INK}>theme: dark</text>
        <text x={130} y={80} fontSize={22} fontFamily={MONO} fontWeight={600} fill={INK}>font: 18</text>
      </g>
      {overwritten > 0.003 && (
        <g opacity={overwritten}>
          <Marks x={130} y={38} w={210} h={11} seed={61} color={RED} />
          <Marks x={130} y={74} w={150} h={11} seed={67} color={RED} />
        </g>
      )}
      {slot > 0.003 && slot < 0.999 && <rect x={2} y={2} width={360} height={112} rx={10} fill="none" stroke={TEAL_LIT} strokeWidth={3} opacity={bump(slot)} />}
    </g>
  );
  const tagsA = (
    <g>
      {dTag > 0.003 ? (
        <g opacity={dTag}>
          <text x={150} y={ROWS.tags.y + 36} fontSize={24} fontFamily={MONO} fontWeight={700} fill={DIM}>d</text>
          <text x={180} y={ROWS.tags.y + 36} fontSize={24} fontFamily={MONO} fontWeight={700} fill={TEAL_LIT}>reading-app</text>
        </g>
      ) : (
        <Marks x={150} y={ROWS.tags.y + 28} w={214} seed={71} color={LINE} opacity={0.55} />
      )}
    </g>
  );

  // ---- the second card (kind 27235)
  const bPos = { x: CARD_L.x, y: CARD_L.y + bob, s: lerp(0.6, CARD_L.s, card2) };
  const kindBStr = kindB >= 0.5 ? '27235' : '';
  const kindBFlip = Math.abs(Math.cos(Math.PI * kindB));
  const sigLit2 = seg(sign2, 0.45, 0.6);
  const tagsB = (
    <g>
      {uTag > 0.003 || method > 0.003 ? (
        <g>
          <rect x={150} y={ROWS.tags.y + 18} width={96} height={20} rx={10} fill={TEAL} opacity={0.3 + 0.7 * uTag} />
          <rect x={258} y={ROWS.tags.y + 18} width={96} height={20} rx={10} fill={TEAL} opacity={0.3 + 0.7 * method} />
        </g>
      ) : (
        <Marks x={150} y={ROWS.tags.y + 28} w={214} seed={83} color={LINE} opacity={0.55} />
      )}
    </g>
  );
  const contentB = <Txt x={132} y={66} size={22} color={DIM} weight={500} anchor="start" halo={false}>empty</Txt>;

  // ---- final arrangement
  const finA = { x: 470, y: 400 };
  const finB = { x: 810, y: 400 };
  const relayFinal = { x: 160, y: 400 };

  // relay position in line 6
  const relayX = fin > 0 ? lerp(-200, relayFinal.x, fin) : relayPos.x;
  const relayY = fin > 0 ? relayFinal.y : relayPos.y;
  const relayOp = fin > 0 ? fin : relay * (1 - turn);

  // server placement: big panel in lines 3–5, smaller in line 6
  const svW = lerp(SERVER.w, 220, fin);
  const svH = lerp(SERVER.h, 220, fin);
  const svX = lerp(lerp(1400, SERVER.x, server), 1110, fin);
  const svY = lerp(SERVER.y, 400, fin);

  // the request header strip
  const reqX = lerp(lerp(CARD_L.x + 120, 700, header), SERVER.x, send);
  const reqY = lerp(CARD_L.y + 120, 470, header);
  const reqOp = Math.min(1, header * 4) * (1 - seg(send, 0.75, 1));

  const stampAt = (cx: number, cy: number, sgn: number) => {
    const down = seg(sgn, 0, 0.45);
    const up = seg(sgn, 0.6, 1);
    return { x: cx + 60, y: cy - 150 + 150 * down - 120 * up, op: Math.min(1, sgn * 6) * (1 - up), rot: -20 + 20 * down };
  };

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ---------------- line 0: the reading app and its settings ---------------- */}
      {fold < 0.999 && (
        <g opacity={phoneIn * (1 - seg(fold, 0.2, 0.8))} transform={`translate(${PHONE0.x}, ${PHONE0.y}) scale(${lerp(1, 0.5, fold)}) translate(${-PHONE0.x}, ${-PHONE0.y})`}>
          <Phone x={PHONE0.x} y={PHONE0.y} w={PHONE0.w} h={PHONE0.h}>
            <Txt x={-110} y={-152} size={26} anchor="start" color={TEAL_LIT} weight={700} halo={false}>settings</Txt>
            {/* empty setting rows until each one is named */}
            <rect x={-110} y={-128} width={220} height={44} rx={10} fill="none" stroke={LINE} strokeWidth={2} opacity={0.5 * (1 - theme)} />
            <rect x={-110} y={-42} width={220} height={44} rx={10} fill="none" stroke={LINE} strokeWidth={2} opacity={0.5 * (1 - font)} />
            <Settings x={0} y={-50} theme={theme} font={font} />
            <g opacity={1 - where}>
              <rect x={-110} y={86} width={220} height={12} rx={6} fill={INK} opacity={0.8} />
              <Marks x={-110} y={120} w={220} h={8} seed={2} color={INK} opacity={0.5} />
              <Marks x={-110} y={142} w={220} h={8} seed={4} color={INK} opacity={0.5} />
              <Marks x={-110} y={164} w={160} h={8} seed={6} color={INK} opacity={0.5} />
            </g>
            <Txt x={0} y={150} size={64} color={TEAL_LIT} weight={800} opacity={where}>?</Txt>
          </Phone>
        </g>
      )}
      <Txt x={PHONE0.x} y={PHONE0.y + PHONE0.h / 2 + 40} size={28} color={INK} weight={700} opacity={phoneIn * (1 - fold)}>reading app</Txt>
      {db > 0.003 && (
        <g>
          <Arrow x1={PHONE0.x + PHONE0.w / 2 + 20} y1={PHONE0.y - 40} x2={1000 - 90} y2={PHONE0.y - 40} color={LINE} width={4} dash="10 8" draw={Math.min(1, db * 1.4)} opacity={db} />
          <Database x={1040} y={PHONE0.y - 40} opacity={db} cross={noDb} />
        </g>
      )}
      <Txt x={300} y={330} size={24} color={DIM} weight={500} opacity={phoneIn * (1 - seg(fold, 0, 0.3))}>an example:</Txt>
      <Txt x={300} y={362} size={24} color={DIM} weight={500} opacity={phoneIn * (1 - seg(fold, 0, 0.3))}>made-up settings</Txt>

      {/* ---------------- line 1: the other app's card ---------------- */}
      {other > 0.003 && (
        <g opacity={Math.min(1, other * 2) * (1 - otherOut)}>
          <MiniCard
            x={lerp(OTHER.x - 60, OTHER.x, other) + merge * 210}
            y={OTHER.y + 10}
            w={240}
            h={190}
            kind="30078"
            color={clash > 0.5 ? RED : TEAL}
            rows={[{ k: 'd', v: <text x={0} y={8} fontSize={22} fontFamily={MONO} fontWeight={700} fill={clash > 0.5 ? RED : INK}>{clash > 0.5 ? 'reading-app' : 'notes-app'}</text> }]}
          />
          <Txt x={OTHER.x} y={OTHER.y - 112} size={26} color={INK} weight={600} opacity={1 - merge}>another app</Txt>
        </g>
      )}
      <Txt x={250} y={490} size={30} color={RED} weight={700} opacity={clash * (1 - otherOut)}>same name =</Txt>
      <Txt x={250} y={526} size={30} color={RED} weight={700} opacity={clash * (1 - otherOut)}>overwritten</Txt>

      {/* ---------------- the relay ---------------- */}
      <Relay x={relayX} y={relayY} w={RELAY.w} h={RELAY.h} opacity={relayOp} glow={bump(seg(toRelay, 0.7, 1)) * 0.8 + bump(seg(copies, 0, 0.3)) * 0.4} label={fin > 0.003 ? undefined : 'relay'} labelSize={28}>
        {(toRelay > 0.9 || fin > 0.3) && <KindBadge x={relayX} y={relayY} w={110} h={40} kind={fin > 0.3 ? '30078' : '30078'} />}
      </Relay>
      <Txt x={RELAY.x} y={RELAY.y - 108} size={30} color={VIOLET} weight={700} opacity={asDb * (1 - l2Out)}>your database</Txt>

      {/* ---------------- line 2: devices pull the same event ---------------- */}
      {devices > 0.003 && l2Out < 0.999 && (
        <g opacity={(1 - l2Out) * Math.min(1, devices * 2)} transform={`translate(${turn * 400}, 0)`}>
          {DEVICES.map((d, i) => {
            const u = clamp(copies * 3.4 - i * 1.1);
            const dk = clamp(wake * 3 - i);
            const fly = u > 0 && u < 1;
            const fx = lerp(RELAY.x + RELAY.w / 2, d.x, u);
            const fy = lerp(RELAY.y, d.y, u) - Math.sin(u * Math.PI) * 80;
            return (
              <g key={d.kind}>
                <Device kind={d.kind} x={d.x} y={d.y} dark={dk} opacity={1} />
                {fly && <KindBadge x={fx} y={fy} w={96} h={36} kind="30078" />}
                {u >= 1 && <KindBadge x={d.x} y={d.y + (d.kind === 'phone' ? 40 : 30)} w={96} h={36} kind="30078" opacity={1 - dk * 0.0} />}
              </g>
            );
          })}
          <Txt x={1000} y={100} size={28} color={INK} weight={600}>every device you own</Txt>
        </g>
      )}
      {/* the relay's view: boxes it stores without knowing what they mean */}
      {view > 0.003 && (
        <g opacity={Math.min(1, view * 2) * (1 - l2Out)}>
          <path d={`M ${RELAY.x + 80} ${RELAY.y - 40} L ${400} ${300} L ${400} ${370} Z`} fill={VIOLET} opacity={0.15} />
          <rect x={400} y={190} width={300} height={250} rx={20} fill="#1c1638" stroke={VIOLET} strokeWidth={2.5} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={428} y={220 + i * 46} width={[200, 240, 150][i]} height={28} rx={8} fill={LINE} opacity={0.35} />
          ))}
          <Txt x={640} y={402} size={72} color={VIOLET} weight={800} halo={false}>?</Txt>
          <Txt x={550} y={480} size={28} color={VIOLET} weight={700}>the relay just stores it</Txt>
        </g>
      )}

      {/* ---------------- the first event card ---------------- */}
      <EventCard
        x={aPos.x}
        y={aPos.y}
        s={aPos.s}
        opacity={aOp * (1 - seg(view, 0, 0.5) * 0) }
        kind={kindAStr}
        flip={kindAFlip}
        lit={{ kind: 0.6 + 0.4 * kindA, tags: 0.5 + 0.5 * dTag, content: 0.6 + 0.4 * Math.max(slot > 0 ? 1 : 0, 0), sig: 0.5 + 0.5 * sigLit1 }}
        content={contentA}
        tags={tagsA}
        labels={aPos.s > 0.9 ? 1 : 0}
        rim={overwritten}
        rimColor={RED}
      />
      <Txt x={1000} y={300} size={44} color={TEAL_LIT} weight={700} opacity={g(c.appData) * (1 - intoRelay)}>app data</Txt>
      <Txt x={1000} y={346} size={26} color={DIM} weight={500} opacity={g(c.appData) * (1 - intoRelay)}>any app, any format</Txt>
      {(() => {
        const st = stampAt(CARD_C.x + 120, local(cardA, 300, 508).y - 20, stamp1);
        return <KeyStamp x={st.x} y={st.y} r={44} rot={st.rot} opacity={st.op} />;
      })()}
      <Txt x={CARD_C.x + 212} y={local(cardA, 0, 428).y + 8} size={24} color={DIM} weight={500} anchor="start" opacity={fold * (1 - seg(intoRelay, 0, 0.3))}>an example</Txt>

      {/* ---------------- line 3: the web server ---------------- */}
      <ServerPanel x={svX} y={svY} w={svW} h={svH} opacity={Math.min(1, server * 2)} glow={pass * (1 - fin) * (0.7 + 0.3 * Math.sin(life * 2))} />
      <Txt x={svX} y={svY - svH / 2 - 22} size={30} color={INK} weight={700} opacity={server * (1 - fin)}>web server</Txt>
      {server > 0.003 && fin < 0.999 && (
        <g opacity={(1 - seg(send, 0.3, 0.8)) * (1 - checks) * Math.min(1, server * 2)}>
          {/* upload button */}
          <rect x={svX - 90} y={svY - 60} width={180} height={64} rx={14} fill="#0d3b3a" stroke={TEAL} strokeWidth={2.5} />
          <path d={`M ${svX - 52} ${svY - 16} l 0 -16 m -10 8 l 10 -12 l 10 12`} stroke={TEAL_LIT} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" transform={`translate(0, -6)`} />
          <Txt x={svX + 16} y={svY - 18} size={26} color={TEAL_LIT} weight={700} halo={false}>upload</Txt>
          <Txt x={svX} y={svY + 80} size={24} color={DIM} weight={500} opacity={noNostr} halo={false}>stores no</Txt>
          <Txt x={svX} y={svY + 112} size={24} color={DIM} weight={500} opacity={noNostr} halo={false}>nostr data</Txt>
        </g>
      )}
      {/* the file waiting to be uploaded */}
      {g(c.file) > 0.003 && g(c.file) < 1.999 && (() => {
        const f = g(c.file);
        const on = f <= 1 ? f : 2 - f;
        const fx = lerp(330, 400, Math.min(1, f)) + Math.max(0, f - 1) * 420;
        const fy = 330 + Math.sin(life * 1.5) * 6;
        return (
          <g opacity={on}>
            <DocCard x={fx} y={fy} w={130} h={164} fill={1} />
            <Txt x={fx} y={fy + 124} size={28} color={INK} weight={600}>a file</Txt>
            <Txt x={fx} y={fy - 104 - 6 * Math.sin(life * 3)} size={64} color={TEAL_LIT} weight={800} opacity={g(c.prove)}>?</Txt>
          </g>
        );
      })()}
      {/* no password, no account */}
      {(pw > 0.003 || acct > 0.003) && credOut < 0.999 && (
        <g opacity={1 - credOut}>
          <g opacity={Math.min(1, pw * 3)}>
            <rect x={560} y={200} width={240} height={70} rx={14} fill="#1a2232" stroke={LINE} strokeWidth={2.5} />
            <Txt x={588} y={246} size={26} color={DIM} weight={600} anchor="start" halo={false}>password</Txt>
            <Txt x={780} y={250} size={28} color={INK} weight={800} anchor="end" halo={false} mono>••••</Txt>
            <Cross x={680} y={235} r={34} width={8} draw={seg(pw, 0.4, 1)} opacity={pw > 0.4 ? 1 : 0} />
          </g>
          <g opacity={Math.min(1, acct * 3)}>
            <rect x={560} y={300} width={240} height={70} rx={14} fill="#1a2232" stroke={LINE} strokeWidth={2.5} />
            <Txt x={588} y={346} size={26} color={DIM} weight={600} anchor="start" halo={false}>account</Txt>
            <circle cx={760} cy={335} r={16} fill="none" stroke={INK} strokeWidth={3} />
            <Cross x={680} y={335} r={34} width={8} draw={seg(acct, 0.4, 1)} opacity={acct > 0.4 ? 1 : 0} />
          </g>
        </g>
      )}

      {/* ---------------- the second event card ---------------- */}
      {card2 > 0.003 && fin < 0.999 && (
        <g opacity={1 - seg(fin, 0, 0.6)}>
          <EventCard
            x={bPos.x}
            y={bPos.y}
            s={bPos.s}
            opacity={Math.min(1, card2 * 2)}
            kind={kindBStr}
            flip={kindBFlip}
            lit={{ kind: 0.6 + 0.4 * kindB, tags: 0.5 + 0.5 * Math.max(uTag, method), sig: 0.5 + 0.5 * sigLit2 + 0.5 * real, created_at: 0.5 + 0.5 * ticks[1] }}
            content={contentB}
            tags={tagsB}
            labels={bPos.s > 0.9 ? 1 : 0}
            rim={real}
            rimColor={GREEN}
          />
          {(() => {
            const st = stampAt(CARD_L.x + 110, local(bPos, 300, 508).y - 20, sign2);
            return <KeyStamp x={st.x} y={st.y} r={44} rot={st.rot} opacity={st.op} />;
          })()}
          {real > 0.003 && (
            <g transform={`translate(${CARD_L.x + 236}, ${CARD_L.y + 120}) scale(${lerp(1.6, 1, Math.min(1, real))}) rotate(-12)`} opacity={Math.min(1, real * 2)}>
              <circle r={44} fill={GREEN} opacity={0.18} stroke={GREEN} strokeWidth={4} />
              <Check x={0} y={2} r={24} draw={1} width={8} />
            </g>
          )}
          {/* the signature, checked as part of every NIP-01 event */}
          <Txt x={CARD_L.x + 292} y={CARD_L.y + 130} size={28} color={GREEN} weight={700} anchor="start" opacity={Math.min(1, real * 2)}>signature valid</Txt>
        </g>
      )}
      {/* the tags, spelled out beside the card */}
      {(uTag > 0.003 || method > 0.003) && chipsOut < 0.999 && (
        <g opacity={1 - chipsOut}>
          <g opacity={uTag} transform={`translate(${(1 - uTag) * -40}, 0)`}>
            <rect x={530} y={250} width={330} height={56} rx={12} fill={ROW_FILL} stroke={TEAL} strokeWidth={2.5} />
            <Txt x={546} y={287} size={24} mono color={TEAL_LIT} weight={700} anchor="start" halo={false}>u</Txt>
            <Txt x={570} y={286} size={20} mono color={INK} weight={600} anchor="start" halo={false}>https://files.example/up</Txt>
          </g>
          <g opacity={method} transform={`translate(${(1 - method) * -40}, 0)`}>
            <rect x={530} y={322} width={330} height={56} rx={12} fill={ROW_FILL} stroke={TEAL} strokeWidth={2.5} />
            <Txt x={546} y={359} size={24} mono color={TEAL_LIT} weight={700} anchor="start" halo={false}>method</Txt>
            <Txt x={842} y={359} size={26} mono color={INK} weight={800} anchor="end" halo={false}>POST</Txt>
          </g>
          <Txt x={695} y={414} size={22} color={DIM} weight={500} opacity={uTag}>an example URL</Txt>
        </g>
      )}
      {/* the HTTP request with the Authorization header */}
      {reqOp > 0.003 && (
        <g opacity={reqOp} transform={`translate(${reqX}, ${reqY}) scale(${lerp(0.8, 1, Math.min(1, header * 1.5)) * lerp(1, 0.8, send)})`}>
          <rect x={-170} y={-60} width={340} height={120} rx={14} fill="#121a28" stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
          <Txt x={-148} y={-20} size={24} mono color={INK} weight={700} anchor="start" halo={false}>POST /up</Txt>
          <rect x={-156} y={6} width={312} height={40} rx={8} fill="#0d3b3a" stroke={TEAL} strokeWidth={2} />
          <Txt x={-144} y={34} size={21} mono color={TEAL_LIT} weight={700} anchor="start" halo={false}>Authorization: Nostr…</Txt>
        </g>
      )}
      {/* the four checks */}
      {checks > 0.003 && fin < 0.999 && (
        <g opacity={Math.min(1, checks * 2) * (1 - seg(fin, 0, 0.5))}>
          {CHECKS.map((label, i) => {
            const t = ticks[i];
            const y = checkY(i);
            return (
              <g key={label}>
                <rect x={SERVER.x - 150} y={y - 22} width={40} height={40} rx={8} fill="none" stroke={t > 0.5 ? GREEN : LINE} strokeWidth={3} />
                <Check x={SERVER.x - 130} y={y - 2} r={16} draw={t} />
                <Txt x={SERVER.x - 94} y={y + 8} size={24} color={t > 0.5 ? INK : DIM} weight={600} anchor="start" halo={false} opacity={Math.min(1, t * 3)}>{label}</Txt>
              </g>
            );
          })}
          {ticks[1] > 0.003 && <g opacity={ticks[1]}><Clock x={SERVER.x + 140} y={checkY(1) - 2} r={18} life={life} /></g>}
        </g>
      )}

      {/* ---------------- line 6: one key, two jobs ---------------- */}
      {fin > 0.003 && (
        <g opacity={fin}>
          <MiniCard x={finA.x} y={finA.y} w={250} h={190} kind="30078" rows={[{ k: 'd', v: <Marks x={0} y={0} w={120} seed={71} color={TEAL_LIT} opacity={0.8} /> }]} />
          <MiniCard x={finB.x} y={finB.y} w={250} h={190} kind="27235" rows={[{ k: 'u', v: <Marks x={0} y={0} w={120} seed={83} color={TEAL_LIT} opacity={0.8} /> }]} />
          <Arrow x1={finA.x - 135} y1={finA.y} x2={relayFinal.x + RELAY.w / 2 + 12} y2={finA.y} color={VIOLET} width={5} draw={fin} />
          <Arrow x1={finB.x + 135} y1={finB.y} x2={1110 - 122} y2={finB.y} color={INK} width={5} draw={fin} />
          <Txt x={relayFinal.x} y={relayFinal.y - 80} size={32} color={VIOLET} weight={700}>database</Txt>
          <Txt x={1110} y={400 - 132} size={32} color={INK} weight={700}>sign-in</Txt>
          {/* key above both */}
          <line x1={640} y1={250} x2={finA.x} y2={finA.y - 100} stroke={AMBER} strokeWidth={3} strokeDasharray="6 7" opacity={oneKey} />
          <line x1={640} y1={250} x2={finB.x} y2={finB.y - 100} stroke={AMBER} strokeWidth={3} strokeDasharray="6 7" opacity={oneKey} />
          <KeyStamp x={640} y={220 + Math.sin(life * 1.4) * 3} r={56} rot={Math.sin(life * 0.7) * 6} opacity={Math.min(1, fin * 1.5)} />
          <Txt x={640} y={128} size={46} color={AMBER} weight={800} opacity={oneKey}>one key, two jobs</Txt>
          {/* the server's four checks, small; and no secret kept */}
          {[0, 1, 2, 3].map((i) => (
            <Check key={i} x={1110 - 54 + i * 36} y={362} r={12} draw={1} width={5} />
          ))}
          <g opacity={secret}>
            <Padlock x={1110} y={430} s={1.5} closed={1} color={INK} />
            <Txt x={1110} y={482} size={22} color={DIM} weight={500} halo={false}>no secret stored</Txt>
          </g>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
