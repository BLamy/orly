// The Signer, chapter 5: one room holds the gold key. The extension wall stands on its left, the relay route arcs over
// to a tower on its right, and the password-locked capsule rests apart. Unsigned notes go in, signed ones come out;
// then the room reads a scope card and grants only part of it; at the end the capsule hands its key to anyone.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  APP,
  AppWindow,
  CastDefs,
  Cross,
  DIM,
  GOLD,
  GoldKey,
  Halo,
  INK,
  LOCK,
  Label,
  MONO,
  MiniNote,
  OK,
  Padlock,
  Person,
  RED,
  RELAY,
  Stamp,
  Tick,
  Tower,
  Wall,
  clamp,
  lerp,
  qpt,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-the-signer-5';

// ───────────── layout ─────────────
const APPW = { x: 40, y: 214, w: 236, h: 166 };
const WX = 384;
const WALL_TOP = 150;
const WALL_BOT = 420;
const MID_Y = 300;
const ROOM = { x: 512, y: 170, w: 260, h: 260 };
const TW = { x: 900, base: 420, h: 230 };
const CAPS = { x: 1110, y: 312, w: 210, h: 100 };
const KEY_S = 0.78;
const KEY_X = ROOM.x + ROOM.w / 2 - 91.5 * KEY_S;
const ARC = { x0: APPW.x + APPW.w - 20, y0: APPW.y, cx: 560, cy: 10, x1: TW.x, y1: TW.base - TW.h - 30 };
const HOME: CameraState = { x: 640, y: 360, k: 1 };
const CLOSE: CameraState = { x: 642, y: 300, k: 2.1 };
// the scope card
const CARD = { x: 826, y: 176, w: 404, rh: 80 };
const SCOPE = [
  { code: 'sign_event:1', words: 'a text note' },
  { code: 'nip44_encrypt', words: 'encrypt messages' },
  { code: 'sign_event:5', words: 'a deletion request' },
];

/** A point along the wall route (u 0..1, app → room centre). */
function wallRoute(u: number) {
  const x0 = APPW.x + APPW.w;
  const x1 = ROOM.x + ROOM.w / 2 - 30;
  return { x: lerp(x0, x1, u), y: MID_Y };
}
/** A point along the relay route (u 0..1): over the arc, down the tower, into the room's right door. */
function relayRoute(u: number) {
  const a = 0.55;
  const b = 0.75;
  if (u <= a) return qpt(ARC.x0, ARC.y0, ARC.cx, ARC.cy, ARC.x1, ARC.y1, u / a);
  if (u <= b) return { x: TW.x, y: lerp(ARC.y1, MID_Y, (u - a) / (b - a)) };
  return { x: lerp(TW.x, ROOM.x + ROOM.w / 2 + 30, (u - b) / (1 - b)), y: MID_Y };
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CLOSE, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: step back; two walls; the capsule apart
  tl.tween(cam, HOME, { at: 0.1, dur: 2.6, ease: ease.move });
  const app = tl.channel('app', 0);
  tl.tween(app, 1, { at: voice.on(0, 'line up') - 0.1, dur: 0.6, ease: ease.enter });
  const wall = tl.channel('wall', 0);
  tl.tween(wall, 1, { at: voice.on(0, 'extension') - 0.1, dur: 0.8, ease: ease.move });
  const extTag = tl.channel('extTag', 0);
  tl.tween(extTag, 1, { at: voice.on(0, 'extension'), dur: 0.5, ease: ease.enter });
  const relay = tl.channel('relay', 0);
  tl.tween(relay, 1, { at: voice.on(0, 'remote bunker') - 0.1, dur: 1.0, ease: ease.draw });
  const bunkerTag = tl.channel('bunkerTag', 0);
  tl.tween(bunkerTag, 1, { at: voice.on(0, 'bunker'), dur: 0.5, ease: ease.enter });
  const aWall = tl.channel('aWall', 0); // 0 hidden, 1 "a wall", 2 the line-1 names
  tl.tween(aWall, 1, { at: voice.on(0, 'walls'), dur: 0.5, ease: ease.enter });
  const caps = tl.channel('caps', 0);
  tl.tween(caps, 1, { at: voice.on(0, 'password-locked') - 0.1, dur: 0.7, ease: ease.pop });
  const capsTag = tl.channel('capsTag', 0);
  tl.tween(capsTag, 1, { at: voice.on(0, 'string'), dur: 0.5, ease: ease.enter });
  const restTag = tl.channel('restTag', 0);
  tl.tween(restTag, 1, { at: voice.on(0, 'key at rest'), dur: 0.5, ease: ease.enter });

  // line 1: the wall changes; unsigned in, signed out; a password only locks
  const procFlash = tl.channel('procFlash', 0);
  tl.tween(procFlash, 1, { at: voice.on(1, 'process boundary'), dur: 1.0, ease: ease.linear });
  const procTag = tl.channel('procTag', 0);
  tl.tween(procTag, 1, { at: voice.on(1, 'process boundary'), dur: 0.4, ease: ease.move });
  const netFlash = tl.channel('netFlash', 0);
  tl.tween(netFlash, 1, { at: voice.on(1, 'whole internet'), dur: 1.0, ease: ease.linear });
  const netTag = tl.channel('netTag', 0);
  tl.tween(netTag, 1, { at: voice.on(1, 'whole internet'), dur: 0.4, ease: ease.move });
  const goIn = tl.channel('goIn', 0);
  tl.tween(goIn, 1, { at: voice.on(1, 'unsigned') - 0.1, dur: 1.9, ease: ease.move });
  const comeOut = tl.channel('comeOut', 0);
  tl.tween(comeOut, 1, { at: voice.on(1, 'signed events') - 0.1, dur: 1.9, ease: ease.move });
  const keyGlow = tl.channel('keyGlow', 0);
  tl.tween(keyGlow, 1, { at: voice.on(1, 'signed events') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(keyGlow, 0, { at: voice.on(1, 'signed events') + 0.8, dur: 0.6, ease: ease.move });
  const flowTag = tl.channel('flowTag', 0);
  tl.tween(flowTag, 1, { at: voice.on(1, 'unsigned'), dur: 0.5, ease: ease.enter });
  const lockPulse = tl.channel('lockPulse', 0);
  tl.tween(lockPulse, 1, { at: voice.on(1, 'password') - 0.1, dur: 1.6, ease: ease.linear });
  const atRest = tl.channel('atRest', 0);
  tl.tween(atRest, 1, { at: voice.on(1, 'locks'), dur: 0.4, ease: ease.move });

  // line 2: will you sign THIS? a scope, granted in part
  const l2 = voice.at(2);
  const side = tl.channel('side', 0); // walls and capsule step aside for the scope card
  tl.tween(side, 1, { at: l2, dur: 0.7, ease: ease.move });
  tl.tween(flowTag, 0, { at: l2, dur: 0.4, ease: ease.move });
  const can = tl.channel('can', 0);
  tl.tween(can, 1, { at: voice.on(2, 'not can') + 0.1, dur: 0.5, ease: ease.enter });
  const canX = tl.channel('canX', 0);
  tl.tween(canX, 1, { at: voice.on(2, 'sign,'), dur: 0.5, ease: ease.draw });
  const will = tl.channel('will', 0);
  tl.tween(will, 1, { at: voice.on(2, 'will you'), dur: 0.5, ease: ease.pop });
  const glass = tl.channel('glass', 0);
  tl.tween(glass, 1, { at: voice.on(2, 'will you'), dur: 0.6, ease: ease.enter });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(2, 'asks for') - 0.1, dur: 0.9, ease: ease.move });
  const grant = tl.channel('grant', 0);
  tl.tween(grant, 1, { at: voice.on(2, 'grants'), dur: 0.8, ease: ease.move });

  // line 3: allowed, allowed, refused; not a blank check; reads each request
  const l3 = voice.at(3);
  tl.tween(can, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.tween(will, 0, { at: l3, dur: 0.4, ease: ease.move });
  const marks = [voice.on(3, 'post notes'), voice.on(3, 'encrypt'), voice.on(3, 'refused')].map((at, i) => {
    const c = tl.channel(`mark${i}`, 0);
    tl.tween(c, 1, { at: at - 0.05, dur: 0.5, ease: ease.draw });
    return c;
  });
  const refused = tl.channel('refused', 0);
  tl.tween(refused, 1, { at: voice.on(3, 'deletion'), dur: 0.4, ease: ease.enter });
  const blank = tl.channel('blank', 0);
  tl.tween(blank, 1, { at: voice.on(3, 'blank check') - 0.1, dur: 0.5, ease: ease.enter });
  const reads = tl.channel('reads', 0);
  tl.tween(reads, 1, { at: voice.on(3, 'gatekeeper'), dur: 0.5, ease: ease.enter });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(3, 'reads'), dur: 2.0, ease: ease.move });

  // line 4: back to the whole picture; the key never moves; the capsule hands it out
  const l4 = voice.at(4);
  for (const c of [card, grant, blank, reads, refused, ...marks]) tl.tween(c, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(glass, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(side, 0, { at: l4 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(aWall, 0, { at: l4, dur: 0.01, ease: ease.linear });
  const final = tl.channel('final', 0);
  tl.tween(final, 1, { at: voice.on(4, 'with an extension'), dur: 0.5, ease: ease.enter });
  const goIn2 = tl.channel('goIn2', 0);
  tl.tween(goIn2, 1, { at: voice.on(4, 'the key never') - 0.6, dur: 1.4, ease: ease.move });
  const comeOut2 = tl.channel('comeOut2', 0);
  tl.tween(comeOut2, 1, { at: voice.on(4, 'only asks') - 0.6, dur: 1.4, ease: ease.move });
  tl.tween(keyGlow, 1, { at: voice.on(4, 'never moves'), dur: 0.4, ease: ease.enter });
  const openCaps = tl.channel('openCaps', 0);
  tl.tween(openCaps, 1, { at: voice.on(4, 'gives'), dur: 0.6, ease: ease.move });
  const out = tl.channel('out', 0);
  tl.tween(out, 1, { at: voice.on(4, 'the key#2'), dur: 1.0, ease: ease.move });
  const anyone = tl.channel('anyone', 0);
  tl.tween(anyone, 1, { at: voice.on(4, 'anyone'), dur: 0.5, ease: ease.enter });
  const summary = tl.channel('summary', 0);
  tl.tween(summary, 1, { at: voice.on(4, 'password'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, app, wall, extTag, relay, bunkerTag, aWall, caps, capsTag, restTag, procFlash, procTag, netFlash,
    netTag, goIn, comeOut, keyGlow, flowTag, lockPulse, atRest, side, can, canX, will, glass, card, grant, marks,
    refused, blank, reads, scan, final, goIn2, comeOut2, openCaps, out, anyone, summary,
  };
}
const scene = buildScene();

function Magnifier({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <line x1={18} y1={18} x2={44} y2={44} stroke="#94a3b8" strokeWidth={10} strokeLinecap="round" />
      <circle r={28} fill="#dbeafe" fillOpacity={0.12} stroke={INK} strokeWidth={5} />
      <path d="M-16,-8 A18,18 0 0 1 -4,-18" fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: Parameters<SceneState['get']>[0]) => s.get(c) as number;
  const life = g(scene.life);
  const side = smooth(g(scene.side));
  const keyGlow = g(scene.keyGlow);
  const relay = g(scene.relay);
  const procFlash = g(scene.procFlash);
  const netFlash = g(scene.netFlash);
  const flashOf = (v: number) => (v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0);
  const aWall = g(scene.aWall);
  const procTag = g(scene.procTag);
  const netTag = g(scene.netTag);
  const final = g(scene.final);

  const wallO = g(scene.wall) * (1 - side);
  const relayO = (relay > 0 ? 1 : 0) * (1 - side);
  const capsO = g(scene.caps) * (1 - side);

  // the notes along each route
  const notes: { x: number; y: number; signed: number; o: number }[] = [];
  const addTrip = (goIn: number, comeOut: number) => {
    if (goIn > 0 && goIn < 1) {
      const a = wallRoute(goIn);
      const b = relayRoute(goIn);
      const o = Math.min(1, Math.sin(Math.PI * goIn) * 4);
      notes.push({ ...a, signed: 0, o }, { ...b, signed: 0, o });
    }
    if (comeOut > 0 && comeOut < 1) {
      const a = wallRoute(1 - comeOut);
      const b = relayRoute(1 - comeOut);
      const o = Math.min(1, Math.sin(Math.PI * comeOut) * 4);
      notes.push({ ...a, signed: 1, o }, { ...b, signed: 1, o });
    }
  };
  addTrip(g(scene.goIn), g(scene.comeOut));
  addTrip(g(scene.goIn2), g(scene.comeOut2));

  // scope card
  const card = g(scene.card);
  const cardX = lerp(APPW.x + 40, CARD.x, smooth(card));
  const cardY = lerp(APPW.y + 20, CARD.y, smooth(card));
  const cardS = lerp(0.3, 1, smooth(card));
  const grant = g(scene.grant);
  const marks = scene.marks.map((c) => g(c));
  const scan = g(scene.scan);
  const rowY = (i: number) => CARD.y + 14 + i * CARD.rh + CARD.rh / 2;
  const glassAt = (() => {
    const door = { x: ROOM.x + ROOM.w - 6, y: MID_Y };
    if (scan <= 0 || scan >= 1) return door;
    const u = scan;
    if (u < 0.2) return { x: lerp(door.x, CARD.x + 60, u / 0.2), y: lerp(door.y, rowY(0), u / 0.2) };
    if (u < 0.8) {
      const v = (u - 0.2) / 0.6;
      return { x: CARD.x + 60 + Math.sin(v * Math.PI * 3) * 40 + 40, y: lerp(rowY(0), rowY(2), v) };
    }
    return { x: lerp(CARD.x + 60, door.x, (u - 0.8) / 0.2), y: lerp(rowY(2), door.y, (u - 0.8) / 0.2) };
  })();

  // capsule opens and the key slides out to a person
  const openCaps = g(scene.openCaps);
  const out = g(scene.out);
  const keyOut = qpt(CAPS.x - 40, CAPS.y, CAPS.x - 10, CAPS.y + 120, CAPS.x - 60, 452, smooth(out));

  const arcLen = relay;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />

      {/* the room and its key */}
      <g>
        <Halo id={ID} name="gold" x={ROOM.x + ROOM.w / 2} y={MID_Y} r={260} o={0.35 + keyGlow * 0.4} />
        <rect x={ROOM.x + 8} y={ROOM.y + 12} width={ROOM.w} height={ROOM.h} rx={28} fill="#000" opacity={0.35} />
        <rect x={ROOM.x} y={ROOM.y} width={ROOM.w} height={ROOM.h} rx={28} fill={`url(#${ID}-wallh)`} />
        <rect x={ROOM.x + 18} y={ROOM.y + 18} width={ROOM.w - 36} height={ROOM.h - 36} rx={16} fill="#15120a" />
        <rect x={ROOM.x + 18} y={ROOM.y + 18} width={ROOM.w - 36} height={(ROOM.h - 36) * 0.45} rx={16} fill={GOLD} opacity={0.05} />
        {/* doors: left for the wall route, right for the relay route */}
        {[ROOM.x - 2, ROOM.x + ROOM.w - 22].map((x, i) => (
          <g key={i}>
            <rect x={x} y={MID_Y - 30} width={24} height={60} fill="#15120a" />
            <rect x={x - 2} y={MID_Y - 36} width={28} height={6} rx={3} fill="#cbd5e1" />
            <rect x={x - 2} y={MID_Y + 30} width={28} height={6} rx={3} fill="#cbd5e1" />
          </g>
        ))}
        <GoldKey id={ID} x={KEY_X} y={MID_Y + Math.sin(life * 1.1) * 3} s={KEY_S} glow={0.5 + keyGlow * 0.5} />
      </g>

      {/* the app */}
      <AppWindow id={ID} x={APPW.x} y={APPW.y} w={APPW.w} h={APPW.h} title="app" o={g(scene.app)} />

      {/* the extension wall */}
      <g opacity={wallO > 0.01 ? 1 : 0}>
        <Wall id={ID} x={WX} y0={WALL_TOP} y1={WALL_BOT} w={48} slotY={MID_Y} slotH={70} grow={smooth(g(scene.wall))} o={1 - side} glow={flashOf(procFlash)} />
      </g>
      <Label x={WX} y={WALL_BOT + 40} text="extension" fs={30} o={g(scene.extTag) * (1 - side)} />
      <Label x={WX} y={WALL_BOT + 70} text={procTag > 0.5 ? 'a process boundary' : 'wall 1'} fs={24} color={DIM} weight={500} o={Math.max(aWall > 0.5 ? clamp(aWall) : 0, final) * (1 - side) * (procTag > 0.4 && procTag < 0.6 ? 0.4 : 1)} />

      {/* the relay route: an arc over the top, down a tower */}
      {relayO > 0.01 && (
        <g opacity={relayO}>
          {Array.from({ length: 46 }, (_, k) => {
            const u = (k + ((life * 1.2) % 1)) / 46;
            if (u > arcLen) return null;
            const pt = qpt(ARC.x0, ARC.y0, ARC.cx, ARC.cy, ARC.x1, ARC.y1, u);
            return <circle key={k} cx={pt.x} cy={pt.y} r={3.5 + flashOf(netFlash) * 2} fill={RELAY} opacity={0.9} />;
          })}
          <line x1={TW.x - 36} y1={MID_Y} x2={ROOM.x + ROOM.w} y2={MID_Y} stroke={RELAY} strokeWidth={5} strokeDasharray="4 12" strokeDashoffset={life * 24} strokeLinecap="round" opacity={clamp(relay * 2 - 1)} />
        </g>
      )}
      <Tower id={ID} x={TW.x} base={TW.base} h={TW.h} grow={smooth(clamp(relay * 1.4))} o={1 - side} glow={0.4 + flashOf(netFlash) * 0.6} />
      <Label x={TW.x} y={WALL_BOT + 40} text="bunker" fs={30} o={g(scene.bunkerTag) * (1 - side)} />
      <Label x={TW.x} y={WALL_BOT + 70} text={netTag > 0.5 ? 'the whole internet' : 'wall 2'} fs={24} color={DIM} weight={500} o={Math.max(aWall > 0.5 ? clamp(aWall) : 0, final) * (1 - side) * (netTag > 0.4 && netTag < 0.6 ? 0.4 : 1)} />

      {/* the capsule: the key at rest */}
      {capsO > 0.01 && (
        <g opacity={capsO}>
          <Halo id={ID} name="green" x={CAPS.x} y={CAPS.y} r={150} o={0.4 + flashOf(g(scene.lockPulse)) * 0.6} />
          <rect x={CAPS.x - CAPS.w / 2} y={CAPS.y - CAPS.h / 2} width={CAPS.w} height={CAPS.h} rx={CAPS.h / 2} fill={`url(#${ID}-glass)`} stroke={LOCK} strokeWidth={3} />
          {out < 0.01 && <GoldKey id={ID} x={CAPS.x - 40} y={CAPS.y} s={0.42} name="" glow={0.3} />}
          <Padlock id={ID} x={CAPS.x} y={CAPS.y - CAPS.h / 2 - 34} s={0.85} open={openCaps} glow={flashOf(g(scene.lockPulse))} />
        </g>
      )}
      <Label x={CAPS.x} y={CAPS.y - CAPS.h / 2 - 112} text="ncryptsec" fs={30} o={g(scene.capsTag) * (1 - side)} />
      <Label x={CAPS.x} y={CAPS.y + CAPS.h / 2 + 40} text={g(scene.atRest) > 0.5 ? 'locks the key at rest' : 'the key at rest'} fs={24} color={DIM} weight={500} o={g(scene.restTag) * (1 - side) * (1 - g(scene.anyone))} />
      {out > 0.01 && <GoldKey id={ID} x={keyOut.x} y={keyOut.y} s={0.42} name="" glow={0.6} />}
      <Person x={CAPS.x + 80} y={470} s={0.62} color={DIM} o={g(scene.anyone)} />
      <Label x={CAPS.x} y={CAPS.y + CAPS.h / 2 + 40} text="password hands it out" fs={24} color={RED} o={g(scene.anyone)} />

      {/* notes in flight */}
      {notes.map((n, i) => (
        <MiniNote key={i} x={n.x} y={n.y} s={0.9} signed={n.signed} o={n.o} grey={n.signed > 0.5 ? 0 : 1} />
      ))}
      <Label x={640} y={ROOM.y - 12} text="unsigned in → signed out" fs={28} color={INK} o={g(scene.flowTag)} />

      {/* line 2–3: the question, the scope card, the gatekeeper */}
      <Label x={640} y={70} text="can you sign?" fs={34} color={DIM} o={g(scene.can)} strike={g(scene.canX)} />
      <Label x={640} y={124} text="will you sign THIS?" fs={40} color={GOLD} weight={800} o={g(scene.will)} />
      <Magnifier x={glassAt.x} y={glassAt.y} o={g(scene.glass)} s={scan > 0 && scan < 1 ? 1.1 : 1} />
      {card > 0.01 && (
        <g opacity={clamp(card * 2)} transform={`translate(${cardX},${cardY}) scale(${cardS}) translate(${-CARD.x},${-CARD.y})`}>
          <Label x={CARD.x} y={CARD.y - 16} text="an example scope" fs={24} color={DIM} anchor="start" weight={500} />
          <rect x={CARD.x + 6} y={CARD.y + 10} width={CARD.w} height={SCOPE.length * CARD.rh + 28} rx={18} fill="#000" opacity={0.35} />
          <rect x={CARD.x} y={CARD.y} width={CARD.w} height={SCOPE.length * CARD.rh + 28} rx={18} fill={`url(#${ID}-card)`} stroke={APP} strokeWidth={3} />
          {SCOPE.map((r, i) => {
            const y = CARD.y + 14 + i * CARD.rh;
            const granted = i < 2;
            const edge = granted ? OK : '#6b7280';
            return (
              <g key={i}>
                <rect x={CARD.x + 10} y={y + 5} width={CARD.w - 20} height={CARD.rh - 10} rx={10} fill={granted ? '#0f2a20' : '#1a1d24'} opacity={grant > 0.01 ? 1 : 0.6} />
                <rect x={CARD.x + 10} y={y + 5} width={CARD.w - 20} height={CARD.rh - 10} rx={10} fill="none" stroke={grant > 0.01 ? edge : '#475569'} strokeWidth={grant > 0.01 && granted ? 3 : 2} opacity={grant > 0.01 ? 0.4 + 0.6 * clamp(grant * (granted ? 1 : 0.5)) : 1} />
                <text x={CARD.x + 30} y={y + 38} fill={granted || grant < 0.5 ? INK : DIM} fontSize={28} fontFamily={MONO} fontWeight={600}>
                  {r.code}
                </text>
                <text x={CARD.x + 30} y={y + 64} fill={DIM} fontSize={22} fontWeight={500} opacity={marks[i]}>
                  {r.words}
                </text>
                {i < 2 ? <Tick x={CARD.x + CARD.w - 46} y={y + CARD.rh / 2} p={marks[i]} s={1.1} /> : <Cross x={CARD.x + CARD.w - 46} y={y + CARD.rh / 2} p={marks[i]} s={1} o={1 - g(scene.refused)} />}
              </g>
            );
          })}
          <Stamp x={CARD.x + CARD.w - 78} y={rowY(2) + 2} text="REFUSED" fs={22} p={g(scene.refused)} />
        </g>
      )}
      <Label x={640} y={70} text="not a blank check" fs={32} color={INK} o={g(scene.blank)} />
      <Label x={640} y={124} text="a gatekeeper: reads each request" fs={30} color={GOLD} o={g(scene.reads)} />

      {/* the last line */}
      <Label x={640} y={70} text="two walls, one locked string" fs={34} color={INK} weight={700} o={g(scene.summary)} />
    </Camera>
  );
}
export const vizScene = () => scene;
