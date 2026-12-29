// The Signer, chapter 3: the wall from chapter 2 stretches into a long road — the laptop (the app) on the left, a
// violet relay tower in the middle, the phone with the gold key on the right. Sealed envelopes travel the road; the
// request id goes out and comes back, and the key never leaves the phone.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  APP,
  CastDefs,
  Cross,
  DIM,
  Envelope,
  GOLD,
  GoldKey,
  INK,
  Label,
  Laptop,
  MONO,
  MiniNote,
  NOTE,
  NoteCard,
  OK,
  Phone,
  RED,
  RELAY,
  TEALC,
  Tick,
  Tower,
  Wall,
  clamp,
  hexOf,
  lerp,
  qpt,
  rowY,
  scramble,
  smooth,
} from './cast';
import type { Row } from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-the-signer-3';

// ───────────── layout ─────────────
const LAP = { x: 214, y: 220, w: 280, h: 180 };
const PH = { x: 1080, y: 232, w: 190, h: 300 };
const TW = { x: 640, base: 384, h: 250 };
const ROAD_Y = 232;
const SCREEN = { x: LAP.x, y: LAP.y };
const TOWER_PT = { x: TW.x, y: 196 };
const PHONE_PT = { x: PH.x, y: 214 };
const OPEN = { x: 690, y: 112, w: 290 };
const OPEN_PT = { x: OPEN.x + OPEN.w / 2, y: 196 };
const LAND = { x: LAP.x + 62, y: LAP.y - 30 };
const ZOOM_LAP: CameraState = { x: 460, y: 262, k: 1.4 };
const ZOOM_PH: CameraState = { x: 820, y: 262, k: 1.4 };
const CLIENT_KEY = { x: 150, y: 404, s: 0.5 };
const SIGNER_KEY = { x: 958, y: 330, s: 0.5 };
const USER_KEY = { x: 1030, y: 186, s: 0.55 };
const QR = Array.from({ length: 49 }, (_, i) => (parseInt(hexOf(3, 49)[i], 16) & 1) === 1);
const REQ = '4c1f';
const REQ2 = '9b2e';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the wall stretches into a road between laptop and phone; a bunker URI
  const devices = tl.channel('devices', 0);
  tl.tween(devices, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const phoneTag = tl.channel('phoneTag', 0);
  tl.tween(phoneTag, 1, { at: voice.on(0, 'phone') - 0.1, dur: 0.5, ease: ease.enter });
  const lapTag = tl.channel('lapTag', 0);
  tl.tween(lapTag, 1, { at: voice.on(0, 'laptop') - 0.1, dur: 0.5, ease: ease.enter });
  const stretch = tl.channel('stretch', 0);
  tl.tween(stretch, 1, { at: voice.on(0, 'stretches'), dur: 1.6, ease: ease.move });
  const qr = tl.channel('qr', 0);
  tl.tween(qr, 1, { at: voice.on(0, 'one string') - 0.1, dur: 0.6, ease: ease.enter });
  const uri = tl.channel('uri', 0);
  tl.tween(uri, 1, { at: voice.on(0, 'bunker'), dur: 0.9, ease: ease.move });

  // line 1: the URI names a signer key and a relay; the relay rises; no direct line
  const hiKey = tl.channel('hiKey', 0);
  tl.tween(hiKey, 1, { at: voice.on(1, 'signer public key'), dur: 0.5, ease: ease.enter });
  const badge = tl.channel('badge', 0);
  tl.tween(badge, 1, { at: voice.on(1, 'public key'), dur: 0.9, ease: ease.move });
  const hiRelay = tl.channel('hiRelay', 0);
  tl.tween(hiRelay, 1, { at: voice.on(1, 'relay'), dur: 0.5, ease: ease.enter });
  const tower = tl.channel('tower', 0);
  tl.tween(tower, 1, { at: voice.on(1, 'relay'), dur: 1.1, ease: ease.move });
  const relaySub = tl.channel('relaySub', 0);
  tl.tween(relaySub, 1, { at: voice.on(1, 'relay') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(uri, 2, { at: voice.on(1, 'Now') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(qr, 0, { at: voice.on(1, 'Now') + 0.4, dur: 0.6, ease: ease.move });
  const noLine = tl.channel('noLine', 0);
  tl.tween(noLine, 1, { at: voice.on(1, 'never'), dur: 0.9, ease: ease.draw });
  tl.tween(noLine, 0, { at: voice.on(1, 'and a relay#2') - 0.2, dur: 0.5, ease: ease.move });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(1, 'passing') - 0.3, dur: 1.7, ease: ease.move });

  // line 2: three keypairs
  tl.tween(relaySub, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  const clientKey = tl.channel('clientKey', 0);
  tl.tween(clientKey, 1, { at: voice.on(2, 'throwaway') - 0.1, dur: 0.5, ease: ease.pop });
  const clientTag = tl.channel('clientTag', 0);
  tl.tween(clientTag, 1, { at: voice.on(2, 'client key') - 0.1, dur: 0.5, ease: ease.enter });
  const signerKey = tl.channel('signerKey', 0);
  tl.tween(signerKey, 1, { at: voice.on(2, 'The signer has') - 0.1, dur: 0.5, ease: ease.pop });
  const signerTag = tl.channel('signerTag', 0);
  tl.tween(signerTag, 1, { at: voice.on(2, 'encrypts the channel'), dur: 0.5, ease: ease.enter });
  const userTag = tl.channel('userTag', 0);
  tl.tween(userTag, 1, { at: voice.on(2, 'user key') - 0.1, dur: 0.5, ease: ease.enter });
  const userGlow = tl.channel('userGlow', 0);
  tl.tween(userGlow, 1, { at: voice.on(2, 'real user key'), dur: 0.5, ease: ease.enter });
  tl.tween(userGlow, 0, { at: voice.end(2) + 0.4, dur: 0.6, ease: ease.move });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(2, 'may be the same'), dur: 0.5, ease: ease.enter });

  // line 3: the request is built on the laptop, sealed as kind 24133, published
  const l3 = voice.at(3);
  for (const c of [clientTag, signerTag, same]) tl.tween(c, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(userTag, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(cam, ZOOM_LAP, { at: voice.on(3, 'request') - 0.4, dur: 1.4, ease: ease.move });
  const req = tl.channel('req', 0);
  tl.tween(req, 1, { at: voice.on(3, 'request') - 0.1, dur: 0.5, ease: ease.enter });
  const r0 = tl.channel('r0', 0);
  tl.tween(r0, 1, { at: voice.on(3, 'sign method'), dur: 0.5, ease: ease.move });
  const r1 = tl.channel('r1', 0);
  tl.tween(r1, 1, { at: voice.on(3, 'an event'), dur: 0.5, ease: ease.move });
  const r2 = tl.channel('r2', 0);
  tl.tween(r2, 1, { at: voice.on(3, 'random'), dur: 0.5, ease: ease.move });
  const wrap = tl.channel('wrap', 0);
  tl.tween(wrap, 1, { at: voice.on(3, 'wraps'), dur: 0.8, ease: ease.move });
  const kindTag = tl.channel('kindTag', 0);
  tl.tween(kindTag, 1, { at: voice.on(3, 'kind'), dur: 0.5, ease: ease.enter });
  const enc = tl.channel('enc', 0);
  tl.tween(enc, 1, { at: voice.on(3, 'encrypts'), dur: 0.7, ease: ease.linear });
  const pubAt = voice.on(3, 'publishes');
  tl.tween(cam, CAMERA_HOME, { at: pubAt, dur: 1.3, ease: ease.move });
  const e1 = tl.channel('e1', 0);
  tl.tween(e1, 1, { at: pubAt, dur: 1.2, ease: ease.move });
  const pend1 = tl.channel('pend1', 0);
  tl.tween(pend1, 1, { at: pubAt + 0.6, dur: 0.5, ease: ease.enter });
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: voice.on(3, 'signer to pick'), dur: 1.2, ease: ease.linear });

  // line 4: decrypt, allow, sign, send back with the same id, match
  const l4 = voice.at(4);
  tl.tween(e1, 2, { at: l4 - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(kindTag, 0, { at: l4 + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(cam, ZOOM_PH, { at: voice.on(4, 'decrypts'), dur: 1.3, ease: ease.move });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(4, 'decrypts'), dur: 0.8, ease: ease.move });
  const signerGlow = tl.channel('signerGlow', 0);
  tl.tween(signerGlow, 1, { at: voice.on(4, 'decrypts'), dur: 0.4, ease: ease.enter });
  tl.tween(signerGlow, 0, { at: voice.on(4, 'decrypts') + 1.2, dur: 0.6, ease: ease.move });
  const allow = tl.channel('allow', 0);
  tl.tween(allow, 1, { at: voice.on(4, 'decides') - 0.1, dur: 0.5, ease: ease.enter });
  const allowOn = tl.channel('allowOn', 0);
  tl.tween(allowOn, 1, { at: voice.on(4, 'allow'), dur: 0.4, ease: ease.move });
  const signAt = voice.on(4, 'signs');
  tl.tween(userGlow, 1, { at: signAt - 0.1, dur: 0.4, ease: ease.enter });
  const signed = tl.channel('signed', 0);
  tl.tween(signed, 1, { at: signAt + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(userGlow, 0.3, { at: signAt + 1.0, dur: 0.5, ease: ease.move });
  const backAt = voice.on(4, 'sends back');
  tl.tween(allow, 0, { at: backAt - 0.2, dur: 0.4, ease: ease.move });
  const rewrap = tl.channel('rewrap', 0);
  tl.tween(rewrap, 1, { at: backAt - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: backAt, dur: 1.3, ease: ease.move });
  const e2 = tl.channel('e2', 0);
  tl.tween(e2, 2, { at: backAt + 0.4, dur: 2.2, ease: ease.move });
  const sameId = tl.channel('sameId', 0);
  tl.tween(sameId, 1, { at: voice.on(4, 'same id') - 0.1, dur: 0.5, ease: ease.enter });
  const arrive = tl.channel('arrive', 0);
  tl.tween(arrive, 1, { at: voice.on(4, 'finished') - 0.1, dur: 0.6, ease: ease.move });
  const match1 = tl.channel('match1', 0);
  tl.tween(match1, 1, { at: voice.on(4, 'matches'), dur: 0.7, ease: ease.move });
  const tick1 = tl.channel('tick1', 0);
  tl.tween(tick1, 1, { at: voice.on(4, 'pending') - 0.1, dur: 0.5, ease: ease.draw });
  const never = tl.channel('never', 0);
  tl.tween(never, 1, { at: voice.on(4, 'never moved') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(userGlow, 1, { at: voice.on(4, 'never moved') - 0.2, dur: 0.5, ease: ease.enter });

  // line 5: auth_url — the human approves on the phone, same request id
  const l5 = voice.at(5);
  tl.tween(sameId, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(userGlow, 0.3, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(never, 0, { at: l5 + 0.3, dur: 0.4, ease: ease.move });
  const second = tl.channel('second', 0); // swaps the laptop screen to the second request
  tl.tween(second, 1, { at: l5, dur: 0.6, ease: ease.move });
  const e3 = tl.channel('e3', 0);
  tl.tween(e3, 2, { at: voice.on(5, 'wants'), dur: 1.8, ease: ease.move });
  const e4 = tl.channel('e4', 2);
  const e4o = tl.channel('e4o', 0);
  tl.tween(e4o, 1, { at: voice.on(5, 'answer') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(e4, 0, { at: voice.on(5, 'answer') - 0.1, dur: 1.8, ease: ease.move });
  const tab = tl.channel('tab', 0);
  tl.tween(tab, 1, { at: voice.on(5, 'opens'), dur: 0.6, ease: ease.pop });
  const e4gone = tl.channel('e4gone', 0);
  tl.tween(e4gone, 1, { at: voice.on(5, 'opens'), dur: 0.35, ease: ease.move });
  const sheet = tl.channel('sheet', 0);
  tl.tween(sheet, 1, { at: voice.on(5, 'you tap') - 0.1, dur: 0.6, ease: ease.move });
  const tap = tl.channel('tap', 0);
  tl.tween(tap, 1, { at: voice.on(5, 'approve#2'), dur: 0.7, ease: ease.linear });
  const e5 = tl.channel('e5', 2);
  const e5o = tl.channel('e5o', 0);
  tl.tween(e5o, 1, { at: voice.on(5, 'real answer') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(e5, 0, { at: voice.on(5, 'real answer') - 0.1, dur: 1.8, ease: ease.move });
  const tick2 = tl.channel('tick2', 0);
  tl.tween(tick2, 1, { at: voice.on(5, 'request id'), dur: 0.5, ease: ease.draw });

  // line 6: the whole road; it only sent a message and waited; same wall, over a relay
  const l6 = voice.at(6);
  tl.tween(tab, 0, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(sheet, 0, { at: l6, dur: 0.5, ease: ease.move });
  const clientGlow = tl.channel('clientGlow', 0);
  tl.tween(clientGlow, 1, { at: voice.on(6, 'never held'), dur: 0.5, ease: ease.enter });
  tl.tween(noLine, 1, { at: voice.on(6, 'directly'), dur: 0.9, ease: ease.draw });
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(6, 'sent'), dur: 2.4, ease: ease.linear });
  const sees = tl.channel('sees', 0);
  tl.tween(sees, 1, { at: voice.on(6, 'waited'), dur: 0.6, ease: ease.enter });
  tl.tween(noLine, 0, { at: voice.on(6, 'Remote') - 0.2, dur: 0.5, ease: ease.move });
  const wall2 = tl.channel('wall2', 0);
  tl.tween(wall2, 1, { at: voice.on(6, 'chapter two'), dur: 1.2, ease: ease.move });
  const sameWall = tl.channel('sameWall', 0);
  tl.tween(sameWall, 1, { at: voice.on(6, 'played'), dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, devices, phoneTag, lapTag, stretch, qr, uri, hiKey, badge, hiRelay, tower, relaySub, noLine, pass,
    clientKey, clientTag, signerKey, signerTag, userTag, userGlow, same, req, r0, r1, r2, wrap, kindTag, enc, e1, pend1,
    pick, open, signerGlow, allow, allowOn, signed, rewrap, e2, sameId, arrive, match1, tick1, never, second, e3, e4,
    e4o, e4gone, tab, sheet, tap, e5, e5o, tick2, clientGlow, pulse, sees, wall2, sameWall,
  };
}
const scene = buildScene();

/** A point along laptop → tower → phone, u from 0 to 2. */
function road(u: number, from = SCREEN, to = PHONE_PT) {
  if (u <= 1) {
    const v = smooth(u);
    return { x: lerp(from.x, TOWER_PT.x, v), y: lerp(from.y, TOWER_PT.y, v) - Math.sin(Math.PI * v) * 40 };
  }
  const v = smooth(u - 1);
  return { x: lerp(TOWER_PT.x, to.x, v), y: lerp(TOWER_PT.y, to.y, v) - Math.sin(Math.PI * v) * 40 };
}

function IdTag({ x, y, id, o = 1, ok = 0 }: { x: number; y: number; id: string; o?: number; ok?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y})`}>
      <rect x={-50} y={-17} width={100} height={34} rx={17} fill="#0f2f2c" stroke={ok > 0.5 ? OK : TEALC} strokeWidth={2.5} />
      <text x={0} y={8} textAnchor="middle" fill={ok > 0.5 ? OK : TEALC} fontSize={22} fontWeight={700} fontFamily={MONO}>
        {`id ${id}`}
      </text>
    </g>
  );
}

function Letter({ x, y, s = 1, o = 1, face, faceO = 1, enc = 1, t, idTag, tone = RELAY }: { x: number; y: number; s?: number; o?: number; face: string; faceO?: number; enc?: number; t: number; idTag?: string; tone?: string }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <Envelope id={ID} x={0} y={0} w={170} h={108}>
        <text opacity={faceO} x={0} y={2} textAnchor="middle" fill={tone === RELAY ? '#ede9fe' : AMBER} fontSize={24} fontWeight={800}>
          {face}
        </text>
        {enc > 0.01 && (
          <text x={0} y={36} textAnchor="middle" fill="#c4b5fd" fontSize={20} fontFamily={MONO} opacity={enc}>
            {scramble(9, Math.round(10 * enc), t)}
          </text>
        )}
      </Envelope>
      {idTag && <IdTag x={70} y={-58} id={idTag} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: Parameters<SceneState['get']>[0]) => s.get(c) as number;
  const life = g(scene.life);
  const devices = g(scene.devices);
  const stretch = smooth(g(scene.stretch));

  // devices slide apart as the wall stretches
  const lapX = lerp(440, LAP.x, stretch);
  const phX = lerp(860, PH.x, stretch);
  const dLap = lapX - LAP.x;
  const dPh = phX - PH.x;

  // the wall: tall bar → long road
  const wallW = lerp(56, PH.x - LAP.x - 260, stretch);
  const wallH = lerp(420, 14, stretch);
  const wallY = lerp(320, ROAD_Y, stretch);

  const uri = g(scene.uri);
  const uriO = clamp(uri) * (1 - clamp(uri - 1));
  const uriY = lerp(300, 84, smooth(Math.min(uri, 1)));
  const uriX = lerp(phX, 640, smooth(Math.min(uri, 1)));
  const uriS = lerp(0.4, 1, smooth(Math.min(uri, 1)));

  const towerG = smooth(g(scene.tower));
  const userGlow = g(scene.userGlow);

  // the request on the laptop screen
  const req = g(scene.req);
  const wrap = g(scene.wrap);
  const reqRows: Row[] = [
    { label: 'method', value: 'sign_event', fill: g(scene.r0), mono: true },
    { label: 'event', value: 'draft', fill: g(scene.r1) },
    { label: 'id', value: `${REQ} (random)`, fill: g(scene.r2), mono: true, color: TEALC },
  ];
  const e1 = g(scene.e1);
  const e1pt = road(e1);
  const open = g(scene.open);
  const signed = g(scene.signed);
  const openRows: Row[] = [
    { label: 'method', value: 'sign_event', fill: 1, mono: true },
    { label: 'event', value: signed > 0.5 ? 'signed' : 'draft', fill: 1, color: signed > 0.5 ? '#bfdbfe' : INK, glow: signed > 0 && signed < 1 ? Math.sin(Math.PI * signed) : 0 },
    { label: 'id', value: REQ, fill: 1, mono: true, color: TEALC },
  ];
  const rewrap = g(scene.rewrap);
  const e2 = g(scene.e2);
  const e2pt = road(2 - e2, LAND, OPEN_PT);
  const arrive = g(scene.arrive);
  const second = g(scene.second);

  const e3 = g(scene.e3);
  const e3pt = road(e3, LAND);
  const e4 = g(scene.e4);
  const e4pt = road(e4, LAND);
  const e5 = g(scene.e5);
  const e5pt = road(e5, LAND);

  const pick = g(scene.pick);
  const pass = g(scene.pass);
  const passPt = road(pass * 2);
  const pulse = g(scene.pulse);

  // where the pending slot sits on the laptop screen
  const slot = { x: LAP.x - 66, y: LAP.y + 52 };
  const match1 = g(scene.match1);
  const idFly = qpt(LAND.x + 50, LAND.y - 40, LAND.x - 40, LAND.y - 70, slot.x, slot.y, smooth(match1));

  const sheet = g(scene.sheet);
  const tap = g(scene.tap);
  const tab = g(scene.tab);

  const noLine = g(scene.noLine);
  const arcFrom = { x: LAP.x + LAP.w / 2 + 14, y: LAP.y - 60 };
  const arcTo = { x: PH.x - PH.w / 2 - 14, y: PH.y - 90 };
  const arcMid = { x: 640, y: -10 };

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />

      {/* chapter 2's wall, slid back in behind the tower at the very end */}
      <Wall id={ID} x={TW.x} y0={150} y1={TW.base} w={150} slotY={ROAD_Y} slotH={44} grow={smooth(g(scene.wall2))} />
      <Label x={TW.x} y={52} text="same wall, over a relay" fs={28} color={INK} o={g(scene.sameWall)} />

      {/* the stretched wall: a long pale road */}
      <g opacity={devices}>
        <rect x={640 - wallW / 2} y={wallY - wallH / 2 + 8} width={wallW} height={wallH} rx={Math.min(8, wallH / 2)} fill="#000" opacity={0.3} />
        <rect x={640 - wallW / 2} y={wallY - wallH / 2} width={wallW} height={wallH} rx={Math.min(8, wallH / 2)} fill={`url(#${ID}-${stretch > 0.5 ? 'wallh' : 'wall'})`} />
        {stretch > 0.6 &&
          Array.from({ length: 14 }, (_, k) => {
            const x = 640 - wallW / 2 + ((k * 56 + life * 40) % wallW);
            return <rect key={k} x={x} y={ROAD_Y - 2} width={18} height={4} rx={2} fill="#475569" opacity={(stretch - 0.6) * 2.5} />;
          })}
      </g>

      {/* no direct line between laptop and phone */}
      {noLine > 0.01 && (
        <g opacity={Math.min(1, noLine * 1.5)}>
          <path d={`M${arcFrom.x},${arcFrom.y} Q${arcMid.x},${arcMid.y} ${arcTo.x},${arcTo.y}`} fill="none" stroke={RED} strokeWidth={4} strokeDasharray="12 10" pathLength={1} strokeDashoffset={0} opacity={0.9} />
          <Cross x={640} y={46} s={1.4} p={clamp(noLine * 1.3 - 0.3)} />
          <Label x={680} y={58} text="no direct line" fs={28} color={RED} anchor="start" o={clamp(noLine * 2 - 1)} />
        </g>
      )}

      {/* the relay */}
      <Tower id={ID} x={TW.x} base={TW.base} h={TW.h} grow={towerG} glow={0.5 + pick * 0.4} pulse={pick > 0 && pick < 1 ? pick * 2 : pulse > 0 && pulse < 1 ? pulse * 3 : 0} />
      <Label x={TW.x} y={TW.base + 38} text="relay" fs={32} color={RELAY} o={towerG} weight={700} />
      <Label x={TW.x} y={TW.base + 70} text="a server that passes notes" fs={24} color={DIM} weight={500} o={g(scene.relaySub)} />
      <Label x={TW.x} y={TW.base + 72} text="relay sees who talks to whom," fs={26} color={RELAY} o={g(scene.sees)} />
      <Label x={TW.x} y={TW.base + 104} text="not what they say" fs={26} color={DIM} o={g(scene.sees)} />

      {/* the laptop */}
      <g transform={`translate(${dLap},0)`} opacity={devices}>
        <Laptop id={ID} x={LAP.x} y={LAP.y} w={LAP.w} h={LAP.h} glow={g(scene.clientGlow) * 0.5} />
        <Label x={LAP.x} y={LAP.y - LAP.h / 2 - 30} text="laptop = the app" fs={28} o={g(scene.lapTag)} />
        {/* the request card, on the screen */}
        {req > 0.01 && wrap < 1 && (
          <NoteCard id={ID} x={LAP.x - 135 + wrap * 90} y={LAP.y - 82 + wrap * 40} w={270} rows={reqRows} rowH={48} fs={20} labelW={98} o={req * (1 - wrap)} s={lerp(1, 0.4, wrap)} />
        )}
        {/* pending slots */}
        {g(scene.pend1) > 0.01 && (
          <g opacity={g(scene.pend1)}>
            <text x={slot.x} y={slot.y - 30} textAnchor="middle" fill={DIM} fontSize={22} fontWeight={600}>
              {(second > 0.5 ? g(scene.tick2) : g(scene.tick1)) > 0.5 ? 'matched' : 'pending'}
            </text>
            <rect x={slot.x - 54} y={slot.y - 20} width={108} height={40} rx={20} fill="none" stroke={TEALC} strokeWidth={2} strokeDasharray="6 5" strokeDashoffset={-life * 12} />
          </g>
        )}
        {second < 0.99 && <IdTag x={match1 > 0.99 ? slot.x : idFly.x} y={match1 > 0.99 ? slot.y : idFly.y} id={REQ} o={arrive * (1 - second)} ok={g(scene.tick1)} />}
        {second > 0.01 && <IdTag x={slot.x} y={slot.y} id={REQ2} o={second} ok={g(scene.tick2)} />}
        <Tick x={slot.x + 78} y={slot.y} p={second > 0.5 ? g(scene.tick2) : g(scene.tick1)} s={0.9} o={second > 0.5 ? 1 : 1 - second * 2} />
        <MiniNote x={LAND.x} y={LAND.y} s={1.3} signed={1} o={clamp(arrive * 2 - 1) * (1 - second)} />
        {tab > 0.01 && (
          <g opacity={tab} transform={`translate(${LAND.x},${LAND.y}) scale(${lerp(0.6, 1, smooth(tab))})`}>
            <rect x={-74} y={-48} width={148} height={96} rx={10} fill="#e2e8f0" />
            <rect x={-74} y={-48} width={148} height={22} rx={10} fill="#cbd5e1" />
            <text x={0} y={10} textAnchor="middle" fill="#92400e" fontSize={22} fontWeight={800} fontFamily={MONO}>
              auth_url
            </text>
            <text x={0} y={36} textAnchor="middle" fill="#334155" fontSize={20} fontWeight={700}>
              ask the human
            </text>
          </g>
        )}
        {/* the throwaway client key */}
        {g(scene.clientKey) > 0.01 && (
          <g>
            {[0, 1, 2, 3, 4, 5].map((k) => {
              const u = g(scene.clientKey);
              const a = (k / 6) * Math.PI * 2;
              return <circle key={k} cx={CLIENT_KEY.x + 50 + Math.cos(a) * 60 * u} cy={CLIENT_KEY.y + Math.sin(a) * 40 * u} r={Math.max(0, 9 * (1 - u))} fill={APP} opacity={clamp(1 - u)} />;
            })}
            <GoldKey id={ID} x={CLIENT_KEY.x} y={CLIENT_KEY.y} s={CLIENT_KEY.s} color={APP} name="" o={g(scene.clientKey)} glow={g(scene.clientGlow) * 0.3} />
          </g>
        )}
        <Label x={LAP.x} y={CLIENT_KEY.y + 58} text="client key" fs={28} color={APP} o={g(scene.clientTag)} />
        <Label x={LAP.x} y={CLIENT_KEY.y + 88} text="throwaway" fs={24} color={DIM} weight={500} o={g(scene.clientTag)} />
      </g>

      {/* the phone */}
      <g transform={`translate(${dPh},0)`} opacity={devices}>
        <Phone id={ID} x={PH.x} y={PH.y} w={PH.w} h={PH.h} glow={pick > 0 && pick < 1 ? Math.sin(Math.PI * pick) * 0.6 : 0} />
        <Label x={PH.x} y={PH.y - PH.h / 2 - 22} text="phone = the key" fs={28} color={GOLD} o={g(scene.phoneTag)} />
        <GoldKey id={ID} x={USER_KEY.x} y={USER_KEY.y} s={USER_KEY.s} glow={0.3 + userGlow * 0.7} />
        {/* the QR code you scan */}
        {g(scene.qr) > 0.01 && (
          <g opacity={g(scene.qr)} transform={`translate(${PH.x - 56},${PH.y + 22})`}>
            <rect x={-6} y={-6} width={124} height={124} rx={6} fill="#f8fafc" />
            {QR.map((on, i) => (on ? <rect key={i} x={(i % 7) * 16} y={Math.floor(i / 7) * 16} width={16} height={16} fill="#0f172a" /> : null))}
          </g>
        )}
        {/* the signer's own public key, from the URI */}
        {g(scene.badge) > 0.01 && (
          <g opacity={clamp(g(scene.badge) * 2 - 0.6)}>
            <rect x={PH.x - 80} y={PH.y + 70} width={160} height={36} rx={18} fill="#2e1065" stroke={RELAY} strokeWidth={2} />
            <text x={PH.x} y={PH.y + 95} textAnchor="middle" fill="#ddd6fe" fontSize={20} fontWeight={700}>
              signer pubkey
            </text>
          </g>
        )}
        {/* approve sheet */}
        {sheet > 0.01 && (
          <g opacity={sheet}>
            <rect x={PH.x - 85} y={PH.y + 128 - 140 * smooth(sheet)} width={170} height={140} rx={14} fill="#1f2937" stroke={AMBER} strokeWidth={2.5} />
            <text x={PH.x} y={PH.y + 166 - 140 * smooth(sheet)} textAnchor="middle" fill={INK} fontSize={26} fontWeight={800}>
              approve?
            </text>
            <rect x={PH.x - 60} y={PH.y + 186 - 140 * smooth(sheet)} width={120} height={46} rx={23} fill={tap > 0.3 ? '#16a34a' : '#14532d'} stroke={OK} strokeWidth={2} />
            <text x={PH.x} y={PH.y + 217 - 140 * smooth(sheet)} textAnchor="middle" fill="#dcfce7" fontSize={24} fontWeight={800}>
              yes
            </text>
            {tap > 0.01 && tap < 1 && <circle cx={PH.x} cy={PH.y + 69} r={14 + tap * 50} fill="none" stroke={INK} strokeWidth={3} opacity={1 - tap} />}
            {tap > 0.01 && tap < 1 && <circle cx={PH.x + 4} cy={PH.y + 72 + (1 - Math.min(1, tap * 3)) * 30} r={22} fill="#e5c3a6" opacity={(1 - tap) * 0.9} />}
          </g>
        )}
        <Label x={PH.x} y={PH.y + PH.h / 2 + 40} text="user key" fs={28} color={GOLD} o={g(scene.userTag)} />
        <Label x={PH.x} y={PH.y + PH.h / 2 + 70} text="signs your notes" fs={24} color={DIM} weight={500} o={g(scene.userTag)} />
        <Label x={PH.x} y={PH.y + PH.h / 2 + 40} text="never moved" fs={28} color={GOLD} o={g(scene.never)} />
      </g>

      {/* the signer's channel key */}
      <GoldKey id={ID} x={SIGNER_KEY.x} y={SIGNER_KEY.y} s={SIGNER_KEY.s} rot={180} color={RELAY} name="" o={g(scene.signerKey) * devices} glow={g(scene.signerGlow) * 0.4} />
      <Label x={SIGNER_KEY.x - 100} y={SIGNER_KEY.y + 64} text="signer key" fs={28} color={RELAY} o={g(scene.signerTag)} />
      <Label x={SIGNER_KEY.x - 100} y={SIGNER_KEY.y + 94} text="locks the channel" fs={24} color={DIM} weight={500} o={g(scene.signerTag)} />
      <Label x={SIGNER_KEY.x - 98} y={SIGNER_KEY.y - 44} text="may be the same key" fs={22} color={DIM} weight={500} o={g(scene.same)} />
      {g(scene.same) > 0.01 && (
        <path d={`M${SIGNER_KEY.x + 26},${SIGNER_KEY.y - 20} Q${SIGNER_KEY.x + 50},${USER_KEY.y + 60} ${USER_KEY.x - 10},${USER_KEY.y + 34}`} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="6 6" opacity={g(scene.same)} />
      )}

      {/* the bunker URI */}
      {uriO > 0.01 && (
        <g opacity={uriO} transform={`translate(${uriX},${uriY}) scale(${uriS})`}>
          <text x={0} y={0} textAnchor="middle" fontSize={32} fontFamily={MONO} fontWeight={600} fill={INK}>
            <tspan>bunker://</tspan>
            <tspan fill={g(scene.hiKey) > 0.5 ? RELAY : INK}>signer-key</tspan>
            <tspan>?relay=</tspan>
            <tspan fill={g(scene.hiRelay) > 0.5 ? RELAY : INK}>wss://…</tspan>
          </text>
          <text x={0} y={40} textAnchor="middle" fontSize={24} fill={DIM} fontWeight={500} opacity={clamp(uri * 2 - 1)}>
            the address you scan
          </text>
        </g>
      )}

      {/* a tiny note passing through */}
      <MiniNote x={passPt.x} y={passPt.y} s={0.9} signed={0} o={pass > 0 && pass < 1 ? Math.min(1, Math.sin(Math.PI * pass) * 3) : 0} grey={1} />

      {/* the request envelope: built on the laptop, carried to the tower, to the phone */}
      <Letter x={e1 < 0.01 ? lerp(SCREEN.x + 20, SCREEN.x, wrap) : e1pt.x} y={e1 < 0.01 ? SCREEN.y : e1pt.y} s={lerp(0.5, e1 > 0 ? 0.85 : 1, smooth(wrap))} o={clamp(wrap * 2 - 0.4) * (1 - open)} face="kind 24133" faceO={Math.max(g(scene.kindTag), clamp(e1))} enc={g(scene.enc)} t={life} />
      <Label x={SCREEN.x} y={SCREEN.y + 80} text="content: scrambled" fs={22} color={RELAY} o={g(scene.enc) * (1 - clamp(e1 * 3))} />

      {/* the opened request beside the phone */}
      {open > 0.01 && rewrap < 1 && (
        <NoteCard id={ID} x={OPEN.x + rewrap * 100} y={OPEN.y + rewrap * 50} w={OPEN.w} rows={openRows} rowH={48} fs={22} labelW={104} o={open * (1 - rewrap)} s={lerp(1, 0.4, rewrap)} glow={signed * 0.5} />
      )}
      {signed > 0.01 && signed < 1 && (
        <line x1={USER_KEY.x - 20} y1={USER_KEY.y} x2={OPEN.x + OPEN.w - 10} y2={rowY(OPEN.y, 1, 48)} stroke={GOLD} strokeWidth={4} opacity={Math.sin(Math.PI * signed)} />
      )}
      {g(scene.allow) > 0.01 && (
        <g opacity={g(scene.allow)} transform={`translate(${OPEN.x + 70},${OPEN.y + 210})`}>
          <rect x={-66} y={-24} width={132} height={48} rx={24} fill={g(scene.allowOn) > 0.5 ? '#14532d' : '#1f2937'} stroke={g(scene.allowOn) > 0.5 ? OK : DIM} strokeWidth={2.5} />
          <circle cx={lerp(-42, 42, smooth(g(scene.allowOn)))} cy={0} r={17} fill={g(scene.allowOn) > 0.5 ? OK : DIM} />
          <text x={lerp(16, -12, smooth(g(scene.allowOn)))} y={8} textAnchor="middle" fill={INK} fontSize={22} fontWeight={700}>
            {g(scene.allowOn) > 0.5 ? 'allow' : 'deny'}
          </text>
        </g>
      )}

      {/* the response: same id, finished event */}
      <Letter x={e2 < 0.01 ? OPEN_PT.x : e2pt.x} y={e2 < 0.01 ? OPEN_PT.y : e2pt.y} s={0.85} o={clamp(rewrap * 2 - 0.5) * (1 - arrive)} face="signed" enc={0} t={life} idTag={REQ} />
      <Label x={640} y={TW.base + 72} text="same id both ways" fs={28} color={TEALC} o={g(scene.sameId) * (1 - g(scene.sees))} />

      {/* line 5: second request, auth_url, the real answer */}
      <Letter x={e3pt.x} y={e3pt.y} s={0.85} o={e3 > 0.01 && e3 < 1.98 ? 1 : 0} face="kind 24133" enc={1} t={life} idTag={REQ2} />
      <Letter x={e4pt.x} y={e4pt.y} s={0.85} o={g(scene.e4o) * (1 - g(scene.e4gone))} face="auth_url" enc={0} t={life} idTag={REQ2} tone={AMBER} />
      <Letter x={e5pt.x} y={e5pt.y} s={0.85} o={g(scene.e5o) * (e5 > 0.03 ? 1 : 1 - g(scene.tick2))} face="signed" enc={0} t={life} idTag={REQ2} />

      {/* line 6: one message out, one reply back */}
      {pulse > 0 && pulse < 1 &&
        [0, 1, 2].map((k) => {
          const u = clamp(pulse * 1.2 - k * 0.08);
          const pt = u < 0.5 ? road(u * 4 > 2 ? 2 : u * 4) : road(Math.max(0, 4 - u * 4));
          return <circle key={k} cx={pt.x} cy={pt.y + 30} r={10 - k * 3} fill={u < 0.5 ? INK : NOTE} opacity={0.9 - k * 0.25} />;
        })}
    </Camera>
  );
}
export const vizScene = () => scene;
