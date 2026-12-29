// The Signer, chapter 2: a tall pale wall splits the stage — the web app on the left, the extension with the gold key
// on the right. A draft note squeezes through the slot, is hashed and signed on the far side, and comes back; the key
// never crosses. Encryption uses the same door, and a per-site yes/no decides what gets handed back.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AppWindow,
  CastDefs,
  DIM,
  GOLD,
  GoldKey,
  INK,
  Label,
  MONO,
  MiniNote,
  NOTE,
  NoteCard,
  OK,
  PuzzlePanel,
  RED,
  RELAY,
  Tick,
  Wall,
  clamp,
  hexOf,
  lerp,
  qpt,
  rowY,
  scramble,
  smooth,
  span,
  stag,
} from './cast';
import type { Row } from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-the-signer-2';

// ───────────── layout ─────────────
const WX = 640;
const WALL_TOP = 92;
const WALL_BOT = 540;
const SLOT_Y = 300;
const SLOT_H = 96;
const WIN = { x: 50, y: 100, w: 530, h: 400 };
const PANEL = { x: 700, y: 100, w: 530, h: 400 };
const CW = 420;
const RH = 44;
const CFS = 24;
const LEFT = { x: 105, y: 188 };
const RIGHT = { x: 726, y: 200 };
const CARD_H = 6 * RH + 28;
const KEY_TIP = 235;
const KEY_BIG = { x: 1010, y: 410, s: 1 };
const KEY_HOME = { x: 1124, y: 152, s: 0.7 };
const PUB = '8e0d3d…0ed7';
const IDHEX = 'a3f19c…77d2';
const SIG = '9b41e0…c35a';

// hash particles: hex characters that pour from the first three rows into the id row
const PARTICLES = Array.from({ length: 21 }, (_, i) => ({ row: i % 3, x0: 150 + ((i * 47) % 220), ch: hexOf(11, 21)[i], delay: (i % 7) / 7 }));
// shreds of the refused note
const SHREDS = Array.from({ length: 6 }, (_, i) => ({ dx: (i - 2.5) * 20, rot: ((i * 37) % 50) - 25, fall: 26 + ((i * 29) % 30) }));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: wall, extension, web app, the key bumps the wall
  const wallUp = tl.channel('wallUp', 0);
  tl.tween(wallUp, 1, { at: 0, dur: 1.1, ease: ease.move });
  const ext = tl.channel('ext', 0);
  tl.tween(ext, 1, { at: voice.on(0, 'browser extension') - 0.1, dur: 0.7, ease: ease.enter });
  const extSub = tl.channel('extSub', 0);
  tl.tween(extSub, 1, { at: voice.on(0, 'Right'), dur: 0.5, ease: ease.enter });
  const app = tl.channel('app', 0);
  tl.tween(app, 1, { at: voice.on(0, 'Left') - 0.1, dur: 0.6, ease: ease.enter });
  const kx = tl.channel('kx', KEY_BIG.x + 260);
  const ky = tl.channel('ky', KEY_BIG.y);
  const ks = tl.channel('ks', KEY_BIG.s);
  const kr = tl.channel('kr', 180);
  tl.tween(kx, KEY_BIG.x, { at: voice.on(0, 'browser extension') - 0.1, dur: 0.9, ease: ease.enter });
  const bumpAt = voice.on(0, 'never');
  const touch = WX + 28 + KEY_TIP + 4;
  tl.tween(kx, touch, { at: voice.on(0, 'a wall'), dur: bumpAt - voice.on(0, 'a wall'), ease: ease.enter });
  tl.tween(kx, KEY_BIG.x, { at: bumpAt, dur: 0.8, ease: ease.pop });
  const bump = tl.channel('bump', 0);
  tl.tween(bump, 1, { at: bumpAt, dur: 0.9, ease: ease.linear });
  const never = tl.channel('never', 0);
  tl.tween(never, 1, { at: bumpAt, dur: 0.5, ease: ease.enter });

  // line 1: window.nostr, two questions, the pubkey comes back
  tl.tween(extSub, 0, { at: voice.at(1) + 1.5, dur: 0.5, ease: ease.move });
  const rod = tl.channel('rod', 0);
  tl.tween(rod, 1, { at: voice.on(1, 'extension injects'), dur: 0.8, ease: ease.draw });
  const rodTag = tl.channel('rodTag', 0);
  tl.tween(rodTag, 1, { at: voice.on(1, 'window'), dur: 0.5, ease: ease.enter });
  const tick = tl.channel('tick', 0);
  tl.tween(tick, 1, { at: voice.on(1, 'If it is there'), dur: 0.5, ease: ease.draw });
  const ask1 = tl.channel('ask1', 0);
  tl.tween(ask1, 1, { at: voice.on(1, 'who are you') - 0.1, dur: 0.45, ease: ease.pop });
  const ask2 = tl.channel('ask2', 0);
  tl.tween(ask2, 1, { at: voice.on(1, 'please sign') - 0.1, dur: 0.45, ease: ease.pop });
  const q = tl.channel('q', 0);
  const qAt = voice.on(1, 'asks for');
  tl.tween(q, 2, { at: qAt, dur: 1.0, ease: ease.move });
  tl.tween(q, 4, { at: qAt + 1.1, dur: 1.0, ease: ease.move });
  const pubTag = tl.channel('pubTag', 0);
  tl.tween(pubTag, 1, { at: qAt + 1.9, dur: 0.5, ease: ease.enter });
  tl.tween(ask2, 0, { at: qAt + 0.3, dur: 0.5, ease: ease.move });

  // line 2: the draft is built; identity fields left blank
  for (const c of [rod, rodTag, tick]) tl.tween(c, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(kx, KEY_HOME.x, { at: voice.at(2), dur: 1.2, ease: ease.move });
  tl.tween(ky, KEY_HOME.y, { at: voice.at(2), dur: 1.2, ease: ease.move });
  tl.tween(ks, KEY_HOME.s, { at: voice.at(2), dur: 1.2, ease: ease.move });
  tl.tween(pubTag, 0, { at: voice.on(2, 'The app') - 0.1, dur: 0.4, ease: ease.move });
  const qOut = tl.channel('qOut', 0);
  tl.tween(qOut, 1, { at: voice.on(2, 'The app') - 0.1, dur: 0.4, ease: ease.move });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(2, 'draft'), dur: 0.6, ease: ease.enter });
  const f0 = tl.channel('f0', 0);
  tl.tween(f0, 1, { at: voice.on(2, 'kind'), dur: 0.5, ease: ease.move });
  const f1 = tl.channel('f1', 0);
  tl.tween(f1, 1, { at: voice.on(2, 'timestamp'), dur: 0.5, ease: ease.move });
  const f2 = tl.channel('f2', 0);
  tl.tween(f2, 1, { at: voice.on(2, 'content'), dur: 0.5, ease: ease.move });
  const blanks = tl.channel('blanks', 0);
  tl.tween(blanks, 1, { at: voice.on(2, 'leaves'), dur: 0.7, ease: ease.enter });
  const needsKey = tl.channel('needsKey', 0);
  tl.tween(needsKey, 1, { at: voice.on(2, 'no key'), dur: 0.5, ease: ease.enter });

  // line 3: signEvent — across, hash, pubkey, sign, back
  const header = tl.channel('header', 0); // 0 example draft, 1 signEvent(draft), 2 signed
  tl.tween(header, 1, { at: voice.on(3, 'calls'), dur: 0.5, ease: ease.move });
  const cross = tl.channel('cross', 0); // 0 left, 1 right, 2 left again
  tl.tween(cross, 1, { at: voice.on(3, 'the draft') - 0.1, dur: 1.2, ease: ease.move });
  const far = tl.channel('far', 0);
  tl.tween(far, 1, { at: voice.on(3, 'far side'), dur: 0.6, ease: ease.enter });
  const hashP = tl.channel('hashP', 0);
  tl.tween(hashP, 1, { at: voice.on(3, 'hashes'), dur: 1.1, ease: ease.linear });
  const fId = tl.channel('fId', 0);
  tl.tween(fId, 1, { at: voice.on(3, 'hashes') + 0.6, dur: 0.5, ease: ease.move });
  const fPub = tl.channel('fPub', 0);
  tl.tween(fPub, 1, { at: voice.on(3, 'adds'), dur: 0.6, ease: ease.move });
  const pubLink = tl.channel('pubLink', 0);
  tl.tween(pubLink, 1, { at: voice.on(3, 'adds'), dur: 0.35, ease: ease.enter });
  tl.tween(pubLink, 0, { at: voice.on(3, 'adds') + 1.1, dur: 0.4, ease: ease.move });
  const signAt = voice.on(3, 'signs');
  const stampTip = { x: RIGHT.x + CW - 100, y: rowY(RIGHT.y, 5, RH) };
  const ang = (150 * Math.PI) / 180;
  const stampBow = { x: stampTip.x - Math.cos(ang) * KEY_TIP * KEY_HOME.s, y: stampTip.y - Math.sin(ang) * KEY_TIP * KEY_HOME.s };
  tl.tween(kx, stampBow.x, { at: signAt - 0.2, dur: 0.55, ease: ease.move });
  tl.tween(ky, stampBow.y, { at: signAt - 0.2, dur: 0.55, ease: ease.move });
  tl.tween(kr, 150, { at: signAt - 0.2, dur: 0.55, ease: ease.move });
  const fSig = tl.channel('fSig', 0);
  tl.tween(fSig, 1, { at: signAt + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(kx, KEY_HOME.x, { at: signAt + 0.9, dur: 0.6, ease: ease.move });
  tl.tween(ky, KEY_HOME.y, { at: signAt + 0.9, dur: 0.6, ease: ease.move });
  tl.tween(kr, 180, { at: signAt + 0.9, dur: 0.6, ease: ease.move });
  tl.tween(header, 2, { at: voice.on(3, 'hands back'), dur: 0.5, ease: ease.move });
  tl.tween(cross, 2, { at: voice.on(3, 'hands back'), dur: 1.2, ease: ease.move });
  tl.tween(far, 0, { at: voice.on(3, 'hands back') + 0.6, dur: 0.6, ease: ease.move });
  const home = tl.channel('home', 0);
  tl.tween(home, 1, { at: voice.on(3, 'The key'), dur: 0.5, ease: ease.enter });

  // line 4: the same door does encryption
  const l4 = voice.at(4);
  tl.tween(card, 0, { at: l4, dur: 0.6, ease: ease.move });
  const doors = tl.channel('doors', 0);
  tl.tween(doors, 1, { at: voice.on(4, 'doorway'), dur: 0.6, ease: ease.enter });
  const optional = tl.channel('optional', 0);
  tl.tween(optional, 1, { at: voice.on(4, 'optionally'), dur: 0.5, ease: ease.enter });
  const msg = tl.channel('msg', 0); // 0 hidden, 1 in app, 2 at key, 3 scrambled at key, 4 back in app
  tl.tween(msg, 1, { at: voice.on(4, 'encrypt') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(msg, 2, { at: voice.on(4, 'private'), dur: 0.9, ease: ease.move });
  tl.tween(msg, 3, { at: voice.on(4, 'behind'), dur: 0.6, ease: ease.linear });
  tl.tween(msg, 4, { at: voice.on(4, 'so the app') - 0.2, dur: 0.9, ease: ease.move });
  const cipherTag = tl.channel('cipherTag', 0);
  tl.tween(cipherTag, 1, { at: voice.on(4, 'ciphertext') - 0.1, dur: 0.5, ease: ease.enter });
  const keyGlow = tl.channel('keyGlow', 0);
  tl.tween(keyGlow, 1, { at: voice.on(4, 'behind'), dur: 0.3, ease: ease.enter });
  tl.tween(keyGlow, 0, { at: voice.on(4, 'behind') + 0.8, dur: 0.5, ease: ease.move });
  tl.tween(keyGlow, 1, { at: voice.on(4, 'never'), dur: 0.4, ease: ease.enter });
  tl.tween(home, 0, { at: l4 + 0.4, dur: 0.4, ease: ease.move });

  // line 5: per-site yes/no, ask, sign first, throw away
  const l5 = voice.at(5);
  const msgOut = tl.channel('msgOut', 0);
  tl.tween(msgOut, 1, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(cipherTag, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(doors, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(optional, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(keyGlow, 0.4, { at: l5, dur: 0.5, ease: ease.move });
  const clean = tl.channel('clean', 0);
  tl.tween(clean, 1, { at: voice.on(5, 'No secret'), dur: 0.5, ease: ease.enter });
  const siteA = tl.channel('siteA', 0);
  tl.tween(siteA, 1, { at: voice.on(5, 'yes'), dur: 0.4, ease: ease.enter });
  const siteB = tl.channel('siteB', 0);
  tl.tween(siteB, 1, { at: voice.on(5, 'no#2'), dur: 0.4, ease: ease.enter });
  const retitle = tl.channel('retitle', 0);
  tl.tween(retitle, 1, { at: voice.on(5, 'each site'), dur: 0.5, ease: ease.move });
  const siteC = tl.channel('siteC', 0);
  tl.tween(siteC, 1, { at: voice.on(5, 'asks you'), dur: 0.4, ease: ease.enter });
  const nos2x = tl.channel('nos2x', 0);
  tl.tween(nos2x, 1, { at: voice.on(5, 'nos'), dur: 0.5, ease: ease.move });
  const tok = tl.channel('tok', 0); // 0 hidden, 1 in app, 2 across
  tl.tween(tok, 1, { at: voice.on(5, 'In the one') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tok, 2, { at: voice.on(5, 'we read'), dur: 1.1, ease: ease.move });
  const popup = tl.channel('popup', 0);
  tl.tween(popup, 1, { at: voice.on(5, 'nos2x'), dur: 0.5, ease: ease.pop });
  const s5 = voice.on(5, 'signs first');
  const tokAt = { x: 880, y: 410 };
  const tip5 = { x: tokAt.x + 30, y: tokAt.y };
  const bow5 = { x: tip5.x - Math.cos(ang) * KEY_TIP * KEY_HOME.s, y: tip5.y - Math.sin(ang) * KEY_TIP * KEY_HOME.s };
  tl.tween(kx, bow5.x, { at: s5 - 0.35, dur: 0.5, ease: ease.move });
  tl.tween(ky, bow5.y, { at: s5 - 0.35, dur: 0.5, ease: ease.move });
  tl.tween(kr, 150, { at: s5 - 0.35, dur: 0.5, ease: ease.move });
  const tokSig = tl.channel('tokSig', 0);
  tl.tween(tokSig, 1, { at: s5 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(kx, KEY_HOME.x, { at: s5 + 0.65, dur: 0.6, ease: ease.move });
  tl.tween(ky, KEY_HOME.y, { at: s5 + 0.65, dur: 0.6, ease: ease.move });
  tl.tween(kr, 180, { at: s5 + 0.65, dur: 0.6, ease: ease.move });
  const refuse = tl.channel('refuse', 0);
  tl.tween(refuse, 1, { at: voice.on(5, 'refusal'), dur: 0.35, ease: ease.enter });
  const shred = tl.channel('shred', 0);
  tl.tween(shred, 1, { at: voice.on(5, 'throws'), dur: 1.2, ease: ease.move });
  tl.tween(popup, 0, { at: voice.on(5, 'throws') + 0.2, dur: 0.4, ease: ease.move });
  const thrown = tl.channel('thrown', 0);
  tl.tween(thrown, 1, { at: voice.on(5, 'throws') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(keyGlow, 1, { at: voice.on(5, 'away'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, wallUp, ext, extSub, app, kx, ky, ks, kr, bump, never, rod, rodTag, tick, ask1, ask2, q, pubTag, qOut,
    card, f0, f1, f2, blanks, needsKey, header, cross, far, hashP, fId, fPub, pubLink, fSig, home, doors, optional, msg,
    cipherTag, keyGlow, msgOut, clean, siteA, siteB, retitle, siteC, nos2x, tok, popup, tokSig, refuse, shred, thrown,
  };
}
const scene = buildScene();

function Bubble({ x, y, text, o = 1, s = 1, mono = false, color = INK, edge = '#64748b' }: { x: number; y: number; text: string; o?: number; s?: number; mono?: boolean; color?: string; edge?: string }) {
  if (o <= 0.01) return null;
  const fs = 28;
  const w = text.length * fs * (mono ? 0.6 : 0.55) + 44;
  const h = 58;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <rect x={-w / 2 + 4} y={-h / 2 + 6} width={w} height={h} rx={h / 2} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill="#1a2030" stroke={edge} strokeWidth={2.5} />
      <text x={0} y={fs * 0.35} textAnchor="middle" fill={color} fontSize={fs} fontWeight={600} fontFamily={mono ? MONO : undefined}>
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: Parameters<SceneState['get']>[0]) => s.get(c) as number;
  const life = g(scene.life);
  const bumpV = g(scene.bump);
  const shake = bumpV > 0 && bumpV < 1 ? Math.sin(bumpV * Math.PI * 6) * (1 - bumpV) * 5 : 0;

  // key
  const kx = g(scene.kx);
  const ky = g(scene.ky) + Math.sin(life * 1.2) * 3;
  const ks = g(scene.ks);
  const kr = g(scene.kr);
  const keyGlow = g(scene.keyGlow);
  const home = g(scene.home);

  // card position: left → slot → right → slot → left
  const cross = g(scene.cross);
  const leg = cross <= 1 ? cross : 2 - cross; // 0 left, 1 right
  const goingRight = cross <= 1;
  const cxL = LEFT.x;
  const cxR = RIGHT.x;
  const cardX = lerp(cxL, cxR, leg);
  const cardY = lerp(LEFT.y, RIGHT.y, leg) + Math.sin(life * 0.9) * 2;
  const mid = leg > 0 && leg < 1 ? Math.sin(Math.PI * leg) : 0;
  const squeeze = mid * 0.76;
  void goingRight;
  const cardO = g(scene.card);
  const hashP = g(scene.hashP);
  const header = g(scene.header);
  const needsKey = g(scene.needsKey);
  const blanks = g(scene.blanks);
  const fSig = g(scene.fSig);
  const rows: Row[] = [
    { label: 'kind', value: '1', fill: g(scene.f0) },
    { label: 'created_at', value: '1735689600', fill: g(scene.f1), mono: true },
    { label: 'content', value: '“hello”', fill: g(scene.f2) },
    { label: 'id', value: g(scene.fId) > 0.5 ? IDHEX : 'blank', fill: g(scene.fId), mono: g(scene.fId) > 0.5, color: g(scene.fId) > 0.5 ? INK : DIM, reveal: 1, valueO: Math.max(blanks, g(scene.fId)), glow: hashP > 0 && hashP < 1 ? Math.sin(Math.PI * hashP) * 0.8 : 0 },
    { label: 'pubkey', value: g(scene.fPub) > 0.5 ? PUB : 'blank', fill: g(scene.fPub), mono: g(scene.fPub) > 0.5, color: g(scene.fPub) > 0.5 ? INK : DIM, reveal: 1, valueO: Math.max(blanks, g(scene.fPub)), glow: g(scene.pubLink) * 0.9 },
    {
      label: 'sig',
      value: fSig > 0.5 ? SIG : needsKey > 0.5 ? 'needs the key' : 'blank',
      fill: fSig,
      mono: fSig > 0.5,
      color: fSig > 0.5 ? INK : needsKey > 0.5 ? GOLD : DIM,
      reveal: 1,
      valueO: Math.max(blanks, needsKey, fSig),
      glow: fSig > 0 && fSig < 1 ? Math.sin(Math.PI * fSig) : needsKey * (1 - fSig) * 0.7,
    },
  ];
  const rowAt = (i: number) => rowY(cardY, i, RH);

  // "who are you?" there and back
  const q = g(scene.q);
  const slot = { x: WX, y: SLOT_Y };
  const askHome = { x: 300, y: 214 };
  const atKey = { x: 820, y: 360 };
  let askPt = askHome;
  let askS = 1;
  if (q > 0 && q <= 1) {
    askPt = { x: lerp(askHome.x, slot.x, q), y: lerp(askHome.y, slot.y, q) };
    askS = lerp(1, 0.7, q);
  } else if (q > 1 && q <= 2) {
    askPt = { x: lerp(slot.x, atKey.x, q - 1), y: lerp(slot.y, atKey.y, q - 1) };
    askS = 0.7;
  } else if (q > 2 && q <= 3) {
    askPt = { x: lerp(atKey.x, slot.x, q - 2), y: lerp(atKey.y, slot.y, q - 2) };
    askS = 0.7;
  } else if (q > 3) {
    askPt = { x: lerp(slot.x, askHome.x, q - 3), y: lerp(slot.y, askHome.y, q - 3) };
    askS = lerp(0.7, 1, q - 3);
  }
  const qOut = g(scene.qOut);

  // encryption message
  const msg = g(scene.msg);
  const msgHome = { x: 300, y: SLOT_Y };
  const msgFar = { x: 1000, y: SLOT_Y };
  let msgPt = msgHome;
  if (msg > 1 && msg <= 2) msgPt = { x: lerp(msgHome.x, msgFar.x, msg - 1), y: msgHome.y };
  else if (msg > 2 && msg <= 3) msgPt = msgFar;
  else if (msg > 3) msgPt = { x: lerp(msgFar.x, msgHome.x, msg - 3), y: msgHome.y };
  const scrambled = msg >= 2.5;
  const msgO = clamp(msg) * (1 - g(scene.msgOut));
  const msgSqueeze = (() => {
    const xRel = Math.abs(msgPt.x - WX);
    return xRel < 120 ? 1 - xRel / 120 : 0;
  })();

  // token in line 5
  const tok = g(scene.tok);
  const tokHome = { x: 300, y: 400 };
  const tokAt = { x: 880, y: 410 };
  const tokPt = tok <= 1 ? tokHome : qpt(tokHome.x, tokHome.y, WX, SLOT_Y, tokAt.x, tokAt.y, smooth(tok - 1));
  const shred = g(scene.shred);
  const popup = g(scene.popup);
  const refuse = g(scene.refuse);

  const retitle = g(scene.retitle);
  const nos2x = g(scene.nos2x);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />

      {/* the extension's side */}
      <g transform={`translate(${(1 - smooth(g(scene.ext))) * 60},0)`}>
        <PuzzlePanel x={PANEL.x} y={PANEL.y} w={PANEL.w} h={PANEL.h} o={g(scene.ext)} />
        {g(scene.far) > 0.01 && <rect x={PANEL.x + 4} y={PANEL.y + 4} width={PANEL.w - 8} height={PANEL.h - 8} rx={18} fill={GOLD} opacity={0.07 * g(scene.far)} />}
        <Label x={PANEL.x + 36} y={PANEL.y + 46} text="extension" fs={30} anchor="start" o={g(scene.ext)} />
        <Label x={PANEL.x + 36} y={PANEL.y + 80} text="we read: nos2x" fs={24} color={DIM} anchor="start" weight={500} o={nos2x} />
        <Label x={PANEL.x + 36} y={PANEL.y + 80} text="an add-on you install" fs={24} color={DIM} anchor="start" weight={500} o={g(scene.extSub)} />
      </g>

      {/* the web app's side */}
      <AppWindow id={ID} x={WIN.x} y={WIN.y} w={WIN.w} h={WIN.h} title="" o={g(scene.app)}>
        <Label x={WIN.x + WIN.w / 2} y={WIN.y + 37} text="web app" fs={28} o={1 - retitle} />
        <Label x={WIN.x + WIN.w / 2} y={WIN.y + 37} text="site C" fs={28} o={retitle} />
      </AppWindow>

      {/* line 1: window.nostr sticks out of the slot */}
      {g(scene.rod) > 0.01 && (
        <g>
          <line x1={WX - 30} y1={SLOT_Y} x2={WX - 30 - 200 * g(scene.rod)} y2={SLOT_Y} stroke={NOTE} strokeWidth={10} strokeLinecap="round" opacity={0.35} />
          <line x1={WX - 30} y1={SLOT_Y} x2={WX - 30 - 200 * g(scene.rod)} y2={SLOT_Y} stroke="#bfdbfe" strokeWidth={4} strokeLinecap="round" />
          <circle cx={WX - 30 - 200 * g(scene.rod)} cy={SLOT_Y} r={9} fill="#bfdbfe" />
        </g>
      )}
      <Label x={WX - 130} y={SLOT_Y - 26} text="window.nostr" fs={28} mono color="#bfdbfe" o={g(scene.rodTag) * (1 - clamp((q - 2.6) * 2.5))} />
      <Tick x={WX - 262} y={SLOT_Y} s={1.1} p={g(scene.tick)} />
      <Bubble x={askPt.x} y={askPt.y} s={askS} text={q < 2 ? 'who are you?' : PUB} mono={q >= 2} o={g(scene.ask1) * (1 - qOut)} color={q >= 2 ? '#bfdbfe' : INK} edge={q >= 2 ? NOTE : '#64748b'} />
      <Label x={askHome.x} y={askHome.y + 64} text="pubkey: public, safe to share" fs={22} color={NOTE} weight={600} o={g(scene.pubTag)} />
      <Bubble x={300} y={400} text="please sign this" o={g(scene.ask2)} />

      {/* the card */}
      <Label
        x={cardX}
        y={cardY - 12}
        text={header < 0.5 ? 'an example draft (kind = its type)' : header < 1.5 ? 'signEvent(draft)' : 'complete event, signed'}
        fs={24}
        mono={header >= 0.5 && header < 1.5}
        color={header >= 0.5 && header < 1.5 ? '#bfdbfe' : DIM}
        anchor="start"
        weight={500}
        o={cardO * (1 - mid) * (header < 0.5 ? 1 : Math.abs(header - Math.round(header)) < 0.25 ? 1 : 0.4)}
      />
      <NoteCard id={ID} x={cardX} y={cardY} w={CW} rows={rows} rowH={RH} fs={CFS} labelW={168} o={cardO} squeeze={squeeze} dash={life * 20} pulse={0.6 + 0.4 * Math.sin(life * 4)} glow={fSig * 0.5} />
      {hashP > 0 && hashP < 1 &&
        PARTICLES.map((p, i) => {
          const u = clamp((hashP - p.delay * 0.4) / 0.6);
          if (u <= 0 || u >= 1) return null;
          const y0 = rowAt(p.row);
          const y1 = rowAt(3);
          const pt = qpt(cardX + p.x0, y0, cardX + p.x0 + 60, (y0 + y1) / 2, cardX + 260, y1, smooth(u));
          return (
            <text key={i} x={pt.x} y={pt.y + 8} fill={NOTE} fontSize={22} fontFamily={MONO} fontWeight={700} opacity={Math.sin(Math.PI * u)}>
              {p.ch}
            </text>
          );
        })}
      {g(scene.pubLink) > 0.01 && (
        <line x1={kx - 60} y1={ky + 20} x2={cardX + CW - 20} y2={rowAt(4)} stroke={GOLD} strokeWidth={3} strokeDasharray="6 6" opacity={g(scene.pubLink)} />
      )}

      {/* line 4: the encryption doors and the message */}
      <Label x={WX + 92} y={SLOT_Y + 92} text="encrypt · decrypt" fs={28} anchor="start" color={INK} o={g(scene.doors)} />
      <Label x={WX + 92} y={SLOT_Y + 124} text="optional · nip44" fs={22} anchor="start" color={DIM} weight={500} o={g(scene.optional)} />
      {msgO > 0.01 && (
        <g transform={`translate(${msgPt.x},${msgPt.y}) scale(1,${lerp(1, 0.4, msgSqueeze)})`} opacity={msgO}>
          <rect x={-100} y={-34} width={200} height={68} rx={12} fill={scrambled ? '#2a1f52' : '#1c2a44'} stroke={scrambled ? RELAY : NOTE} strokeWidth={3} />
          <text x={0} y={10} textAnchor="middle" fill={scrambled ? '#ddd6fe' : INK} fontSize={28} fontWeight={600} fontFamily={scrambled ? MONO : undefined}>
            {scrambled ? scramble(5, 8, life) : 'hi, Bob'}
          </text>
        </g>
      )}
      <Label x={msgHome.x} y={msgHome.y + 72} text={msg < 2.5 ? 'an example message' : 'ciphertext = scrambled text'} fs={24} color={msg < 2.5 ? DIM : RELAY} weight={600} o={msg < 2.5 ? clamp(msg) * (msg > 1.05 ? 0 : 1) : g(scene.cipherTag) * (1 - g(scene.msgOut))} />

      {/* line 5: per-site decisions */}
      <Label x={WIN.x + WIN.w / 2} y={WIN.y + 130} text="no secret in the page" fs={30} color={OK} o={g(scene.clean)} />
      <Label x={PANEL.x + 36} y={PANEL.y + 140} text="site A: yes" fs={28} color={OK} anchor="start" o={g(scene.siteA)} />
      <Label x={PANEL.x + 36} y={PANEL.y + 182} text="site B: no" fs={28} color={RED} anchor="start" o={g(scene.siteB)} />
      <Label x={PANEL.x + 36} y={PANEL.y + 224} text="site C: ask you" fs={28} color={AMBER} anchor="start" o={g(scene.siteC)} />
      {popup > 0.01 && (
        <g opacity={popup} transform={`translate(1112,${PANEL.y + 340}) scale(${lerp(0.8, 1, smooth(popup))})`}>
          <rect x={-104} y={-64} width={208} height={128} rx={16} fill="#1e2433" stroke={AMBER} strokeWidth={3} />
          <text x={0} y={-22} textAnchor="middle" fill={INK} fontSize={28} fontWeight={700}>
            allow?
          </text>
          <rect x={-88} y={4} width={78} height={42} rx={10} fill="#163a2b" stroke={OK} strokeWidth={2} />
          <text x={-49} y={33} textAnchor="middle" fill={OK} fontSize={24} fontWeight={700}>
            yes
          </text>
          <rect x={10} y={4} width={78} height={42} rx={10} fill={refuse > 0.5 ? '#4c1d26' : '#2a1a20'} stroke={RED} strokeWidth={refuse > 0.5 ? 4 : 2} />
          <text x={49} y={33} textAnchor="middle" fill={RED} fontSize={24} fontWeight={700}>
            no
          </text>
        </g>
      )}
      {tok > 0.01 && shred < 0.01 && <MiniNote x={tokPt.x} y={tokPt.y} s={1.8} signed={g(scene.tokSig)} o={clamp(tok * 2)} />}
      {shred > 0.01 &&
        SHREDS.map((p, i) => (
          <g key={i} transform={`translate(${tokAt.x + p.dx * (1 + shred * 0.6)},${tokAt.y + p.fall * smooth(shred)}) rotate(${p.rot * smooth(shred)})`}>
            <rect x={-9} y={-42} width={18} height={84} rx={3} fill="#1e3a5f" stroke={NOTE} strokeWidth={2} />
          </g>
        ))}
      <Label x={tokAt.x + 110} y={tokAt.y - 6} text="signed first," fs={26} color={RED} anchor="start" o={g(scene.thrown)} />
      <Label x={tokAt.x + 110} y={tokAt.y + 26} text="then thrown away" fs={26} color={RED} anchor="start" o={g(scene.thrown)} />

      {/* the wall, drawn over what passes through its slot */}
      <g transform={`translate(${shake},0)`}>
        <Wall id={ID} x={WX} y0={WALL_TOP} y1={WALL_BOT} slotY={SLOT_Y} slotH={SLOT_H} grow={smooth(g(scene.wallUp))} glow={bumpV > 0 && bumpV < 1 ? 1 - bumpV : 0} />
      </g>
      <Label x={WX} y={WALL_TOP - 22} text="the key never crosses" fs={28} color={INK} o={g(scene.never)} />

      {/* the key */}
      <GoldKey id={ID} x={kx} y={ky} s={ks} rot={kr} o={g(scene.ext)} glow={0.35 + keyGlow * 0.6 + home * 0.4} />
      <Label x={KEY_HOME.x - 90} y={KEY_HOME.y + 92} text="the key stays home" fs={28} color={GOLD} o={home} />
    </Camera>
  );
}
export const vizScene = () => scene;
