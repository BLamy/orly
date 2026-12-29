// Buzz, chapter 2: a keypair is the identity; Maya and Goose hold the same kind; each signs a card; the relay checks it.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { sha256Hex } from '../../primitives';
import {
  Avatar,
  AvatarDefs,
  BAD,
  CRIMSON_HI,
  CRIMSON_LIT,
  CardDefs,
  Check,
  Cross,
  DIM,
  ExampleTag,
  GOOD,
  GOOSE,
  GOOSE_DEEP,
  GOOSE_LIT,
  KeyGlyph,
  Label,
  MAYA,
  MAYA_DEEP,
  MAYA_LIT,
  Motes,
  Padlock,
  RelayDefs,
  RelayHub,
  SOFT,
  Seal,
  TONES,
  bump,
  clamp01,
  lerp,
  moteTable,
  smooth,
  stag,
  mono,
  ui,
} from './cast';
import type { Who } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const P = 'buzz-2';

// ── the two events: ids are the real SHA-256 of the NIP-01 serialisation ────
const MAYA_PK = '9c41e7b208aa3f5dd1c8be22f0e97ad3164c05e8b97a2f4de3908b16fa74c2d1';
const GOOSE_PK = '2f7a1c9e4b6d0a83f5c2e8b1d4a7c0e6b9f2a5c8e1b4d7a0c3e6f9b2d5a8c1e4';
const CH = '7b1e4c0a-2d5f-4e8b-9c3a-6f0d2e8b4a1c';
const mkId = (pk: string, kind: number, content: string, tags: string[][]) =>
  sha256Hex(JSON.stringify([0, pk, 1753142400, kind, tags, content]));
const MAYA_TEXT = 'shipping the auth fix — PTAL';
const GOOSE_TEXT = 'reviewed patch 4a2f: LGTM, one nit inline';
const MAYA_ID = mkId(MAYA_PK, 9, MAYA_TEXT, [['h', CH]]);
const GOOSE_ID = mkId(GOOSE_PK, 9, GOOSE_TEXT, [['h', CH]]);
const short = (pk: string) => `${pk.slice(0, 8)}…${pk.slice(-8)}`;
const HEX = '0123456789abcdef';
const LIST = [short(MAYA_PK), '51d08a3c…7e0b8e3a', 'e7b2f190…c4a604fc'];
const CHALLENGE = '7f3c91e0…a2b4';

const MOTES = moteTable(mulberry32(7), 30);

/** an id row that scrambles and then settles, character by character */
function scrambled(id: string, p: number) {
  if (p >= 1) return id;
  const tick = Math.floor(p * 40);
  let out = '';
  for (let i = 0; i < id.length; i++) {
    const th = 0.25 + 0.7 * (((i * 37) % 64) / 64);
    out += p >= th ? id[i] : HEX[(i * 7 + tick * 13 + ((i * i) % 11)) % 16];
  }
  return out;
}

// ── timing ─────────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const mIn = tl.channel('mIn', 0);
  const mx = tl.channel('mx', 300);
  const my = tl.channel('my', 250);
  const mr = tl.channel('mr', 110);
  const gIn = tl.channel('gIn', 0);
  const gx = tl.channel('gx', 1420);
  const gy = tl.channel('gy', 270);
  const gr = tl.channel('gr', 110);
  const tagOp = tl.channel('tagOp', 0);
  const phase = tl.channel('phase', 0);
  const keyIn = tl.channel('keyIn', 0);
  const keySec = tl.channel('keySec', 0);
  const keyPub = tl.channel('keyPub', 0);
  const keyHome = tl.channel('keyHome', 0);
  const relayA = tl.channel('relayA', 0);
  const listHit = tl.channel('listHit', 0);
  const mRole = tl.channel('mRole', 0);
  const gName = tl.channel('gName', 0);
  const gRole = tl.channel('gRole', 0);
  const pairs = tl.channel('pairs', 0);
  const over = tl.channel('over', 0);
  const same = tl.channel('same', 0);
  const card1 = tl.channel('card1', 0);
  const card2 = tl.channel('card2', 0);
  const nostr = tl.channel('nostr', 0);
  const pub = tl.channel('pub', 0);
  const seal1 = tl.channel('seal1', 0);
  const seal2 = tl.channel('seal2', 0);
  const idScr = tl.channel('idScr', 0);
  const real = tl.channel('real', 0);
  const relayB = tl.channel('relayB', 0);
  const toRelay = tl.channel('toRelay', 0);
  const verified = tl.channel('verified', 0);
  const stored = tl.channel('stored', 0);
  const verifyLbl = tl.channel('verifyLbl', 0);
  const forged = tl.channel('forged', 0);
  const chal = tl.channel('chal', 0);
  const reply = tl.channel('reply', 0);
  const noPass = tl.channel('noPass', 0);
  const itsGoose = tl.channel('itsGoose', 0);
  const chLbl = tl.channel('chLbl', 0);
  const kind = tl.channel('kind', 0);
  const badge = tl.channel('badge', 0);
  const bolt = tl.channel('bolt', 0);
  const boltX = tl.channel('boltX', 0);
  const dr = tl.channel('dr', 0);
  const dSeal = tl.channel('dSeal', 0);
  const arrows = tl.channel('arrows', 0);
  const fin = tl.channel('fin', 0);
  const bigKey = tl.channel('bigKey', 0);
  const keySeal = tl.channel('keySeal', 0);
  const fin1 = tl.channel('fin1', 0);
  const fin2 = tl.channel('fin2', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 360, k: 1.03 }, { at: 0, dur: 10, ease: ease.linear });

  // line 0: a keypair, and a relay that admits listed keys
  tl.tween(mIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(keyIn, 1, { at: voice.on(0, 'keypair') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(keySec, 1, { at: voice.on(0, 'secret key') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(keyPub, 1, { at: voice.on(0, 'public key') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(relayA, 1, { at: voice.on(0, 'relay') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(listHit, 1, { at: voice.on(0, 'only the keys') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(cam, { x: 660, y: 340, k: 1.0 }, { at: voice.on(0, 'relay') - 0.1, dur: 1.2, ease: ease.move });

  // line 1: Maya and Goose, the same
  const l1 = voice.at(1);
  tl.tween(relayA, 0, { at: l1, dur: 0.6, ease: ease.move });
  tl.tween(keyHome, 1, { at: l1, dur: 0.8, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: l1, dur: 1.0, ease: ease.move });
  tl.tween(mx, 400, { at: l1, dur: 1.0, ease: ease.move });
  tl.tween(my, 260, { at: l1, dur: 1.0, ease: ease.move });
  tl.tween(mr, 110, { at: l1, dur: 1.0, ease: ease.move });
  tl.tween(tagOp, 1, { at: voice.on(1, 'Maya') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(mRole, 1, { at: voice.on(1, 'person') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gIn, 1, { at: voice.on(1, 'Goose') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(gx, 880, { at: voice.on(1, 'Goose') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(gName, 1, { at: voice.on(1, 'Goose') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gRole, 1, { at: voice.on(1, 'agent') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pairs, 1, { at: voice.on(1, 'Look closely') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(over, 1, { at: voice.on(1, 'nothing') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(1, 'exactly') - 0.1, dur: 0.5, ease: ease.enter });

  // line 2: both sign; two cards; real ids
  const l2 = voice.at(2);
  tl.tween(over, 0, { at: l2 - 0.9, dur: 1.0, ease: ease.move });
  tl.tween(same, 0, { at: l2 - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(pairs, 0, { at: l2 - 0.9, dur: 0.6, ease: ease.move });
  tl.tween(tagOp, 0, { at: l2 - 0.4, dur: 0.3, ease: ease.move });
  tl.set(phase, 1, l2 - 0.1);
  tl.tween(mx, 104, { at: l2 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(my, 148, { at: l2 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(mr, 44, { at: l2 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(gx, 1176, { at: l2 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(gy, 148, { at: l2 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(gr, 44, { at: l2 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(tagOp, 1, { at: l2 + 0.8, dur: 0.4, ease: ease.enter });
  tl.tween(card1, 1, { at: voice.on(2, 'message') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(card2, 1, { at: voice.on(2, 'change') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(nostr, 1, { at: voice.on(2, 'nostr') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pub, 1, { at: voice.on(2, 'public key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nostr, 0, { at: voice.on(2, 'public key') + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(seal1, 1, { at: voice.on(2, 'signature') - 0.1, dur: 0.45, ease: ease.move });
  tl.tween(seal2, 1, { at: voice.on(2, 'signature') + 0.25, dur: 0.45, ease: ease.move });
  tl.tween(idScr, 1, { at: voice.on(2, 'real hashes') - 0.1, dur: 1.5, ease: ease.linear });
  tl.tween(real, 1, { at: voice.on(2, 'real hashes') - 0.1, dur: 0.5, ease: ease.enter });

  // line 3: the relay checks before it stores; a challenge answered without a password
  const l3 = voice.at(3);
  
  tl.tween(real, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.tween(relayB, 1, { at: l3, dur: 0.7, ease: ease.enter });
  tl.tween(toRelay, 1, { at: l3, dur: 1.0, ease: ease.move });
  tl.tween(verifyLbl, 1, { at: voice.on(3, 'checks') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(verified, 1, { at: voice.on(3, 'signature') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(stored, 1, { at: voice.on(3, 'stores') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(forged, 1, { at: voice.on(3, 'anything') - 0.2, dur: 2.0, ease: ease.linear });
  tl.tween(verifyLbl, 0, { at: voice.on(3, 'prove') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(stored, 2, { at: voice.on(3, 'prove') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(chal, 1, { at: voice.on(3, 'prove') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(reply, 1, { at: voice.on(3, 'without') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(noPass, 1, { at: voice.on(3, 'password') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(itsGoose, 1, { at: voice.on(3, 'password') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(chLbl, 1, { at: voice.on(3, 'challenge') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(kind, 1, { at: voice.on(3, 'kind') - 0.1, dur: 0.8, ease: ease.move });

  // line 4: an equal member, not a bot on someone's account
  const l4 = voice.at(4);
  tl.tween(relayB, 0, { at: l4, dur: 0.6, ease: ease.move });
  tl.tween(noPass, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(itsGoose, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(chLbl, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(kind, 2, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(tagOp, 0, { at: l4, dur: 0.3, ease: ease.move });
  tl.set(phase, 2, l4 + 0.3);
  tl.tween(badge, 1, { at: l4, dur: 1.2, ease: ease.move });
  tl.tween(mx, 160, { at: l4, dur: 1.2, ease: ease.move });
  tl.tween(my, 222, { at: l4, dur: 1.2, ease: ease.move });
  tl.tween(mr, 42, { at: l4, dur: 1.2, ease: ease.move });
  tl.tween(gx, 780, { at: l4, dur: 1.2, ease: ease.move });
  tl.tween(gy, 222, { at: l4, dur: 1.2, ease: ease.move });
  tl.tween(gr, 42, { at: l4, dur: 1.2, ease: ease.move });
  tl.tween(tagOp, 1, { at: l4 + 1.0, dur: 0.4, ease: ease.enter });
  tl.tween(bolt, 1, { at: voice.on(4, 'bot') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(boltX, 1, { at: voice.on(4, 'account') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(bolt, 0, { at: voice.on(4, 'its own keys') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(boltX, 0, { at: voice.on(4, 'its own keys') - 0.1, dur: 0.5, ease: ease.move });
  const drawers = [voice.on(4, 'its own keys'), voice.on(4, 'its own channels'), voice.on(4, 'its own audit')];
  tl.tween(dr, 1, { at: drawers[0] - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dr, 2, { at: drawers[1] - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dr, 3, { at: drawers[2] - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dSeal, 1, { at: voice.on(4, 'signed') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(arrows, 1, { at: voice.on(4, 'attributable') - 0.1, dur: 1.0, ease: ease.draw });

  // line 5: one identity system
  const l5 = voice.at(5);
  tl.tween(tagOp, 0, { at: l5, dur: 0.3, ease: ease.move });
  tl.tween(fin, 1, { at: l5, dur: 1.1, ease: ease.move });
  tl.set(phase, 3, l5 + 0.3);
  tl.tween(mx, 330, { at: l5, dur: 1.2, ease: ease.move });
  tl.tween(my, 330, { at: l5, dur: 1.2, ease: ease.move });
  tl.tween(mr, 96, { at: l5, dur: 1.2, ease: ease.move });
  tl.tween(gx, 950, { at: l5, dur: 1.2, ease: ease.move });
  tl.tween(gy, 330, { at: l5, dur: 1.2, ease: ease.move });
  tl.tween(gr, 96, { at: l5, dur: 1.2, ease: ease.move });
  tl.tween(tagOp, 1, { at: l5 + 1.0, dur: 0.4, ease: ease.enter });
  tl.tween(fin1, 1, { at: voice.on(5, 'One identity') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bigKey, 1, { at: voice.on(5, 'One identity') + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(fin2, 1, { at: voice.on(5, 'people and agents') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(keySeal, 1, { at: voice.on(5, 'trust') - 0.1, dur: 0.6, ease: ease.move });

  return {
    tl, cam, life, mIn, mx, my, mr, gIn, gx, gy, gr, tagOp, phase, keyIn, keySec, keyPub, keyHome, relayA, listHit,
    mRole, gName, gRole, pairs, over, same, card1, card2, nostr, pub, seal1, seal2, idScr, real, relayB, toRelay,
    verified, stored, verifyLbl, forged, chal, reply, noPass, itsGoose, chLbl, kind, badge, bolt, boltX, dr, dSeal,
    arrows, fin, bigKey, keySeal, fin1, fin2,
  };
}
const scene = buildScene();

// ── geometry ───────────────────────────────────────────────────────────────
const CARD_W = 540;
const CARD_H = 250;
const CARD_Y = 205;
const CARD_X: Record<'maya' | 'goose', number> = { maya: 60, goose: 680 };
const RELAY = { x: 640, y: 300, w: 380, h: 270 };
const COMPACT = { w: 190, h: 54 };
const BADGE = { w: 480, h: 330, y: 150 };
const badgeH = (dr: number) => 128 + 70 * Math.min(dr, 3);
const BADGE_X: Record<'maya' | 'goose', number> = { maya: 90, goose: 710 };
const DRAWERS = ['keys', 'channels', 'audit trail'];

type Box = { x: number; y: number; w: number; h: number };
const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life);
  const phase = s.get(S.phase);
  const tagOp = s.get(S.tagOp);
  const over = smooth(s.get(S.over));
  const fin = s.get(S.fin);

  let mX = s.get(S.mx);
  let gX = s.get(S.gx);
  const mY = s.get(S.my);
  const gY = s.get(S.gy);
  const mR = s.get(S.mr);
  const gR = s.get(S.gr);
  // overlay: both slide to the middle, Goose as an outline on top of Maya
  mX = lerp(mX, 640, over);
  gX = lerp(gX, 640, over);
  const bobM = Math.sin(t * 1.1) * 3;
  const bobG = Math.sin(t * 1.1 + 1.7) * 3;

  // line 0 keys
  const keyIn = s.get(S.keyIn);
  const keySec = smooth(s.get(S.keySec));
  const keyPub = smooth(s.get(S.keyPub));
  const keyHome = smooth(s.get(S.keyHome));
  const relayA = s.get(S.relayA);
  const listHit = s.get(S.listHit);

  // line 2–4 cards
  const card1 = s.get(S.card1);
  const card2 = s.get(S.card2);
  const pub = s.get(S.pub);
  const idScr = s.get(S.idScr);
  const toRelay = smooth(s.get(S.toRelay));
  const verified = s.get(S.verified);
  const stored = s.get(S.stored);
  const badge = smooth(s.get(S.badge));
  const relayB = s.get(S.relayB);

  const sealOf = { maya: s.get(S.seal1), goose: s.get(S.seal2) };
  const arrive = { maya: card1, goose: card2 };

  const cardBox = (who: 'maya' | 'goose'): Box => {
    const big: Box = { x: CARD_X[who], y: CARD_Y, w: CARD_W, h: CARD_H };
    const a = smooth(arrive[who]);
    const from: Box = { x: who === 'maya' ? 104 - 40 : 1176 - 40, y: 150, w: 80, h: 30 };
    let b = lerpBox(from, big, a);
    const side = who === 'maya' ? -1 : 1;
    const door: Box = { x: RELAY.x + side * (RELAY.w / 2 + 30) - (side < 0 ? COMPACT.w : 0), y: RELAY.y - COMPACT.h / 2 + 30, w: COMPACT.w, h: COMPACT.h };
    b = lerpBox(b, door, toRelay);
    const inside: Box = { x: RELAY.x - COMPACT.w / 2, y: RELAY.y + 10 + (who === 'maya' ? 0 : 16), w: COMPACT.w, h: COMPACT.h };
    b = lerpBox(b, inside, smooth(Math.min(1, stored)));
    const bx: Box = { x: BADGE_X[who], y: BADGE.y, w: BADGE.w, h: badgeH(s.get(S.dr)) };
    b = lerpBox(b, bx, badge);
    return b;
  };

  // challenge flight
  const chal = s.get(S.chal);
  const reply = s.get(S.reply);
  const kind = s.get(S.kind);
  const forged = s.get(S.forged);

  // line 4
  const dr = s.get(S.dr);
  const dSeal = s.get(S.dSeal);
  const arrows = s.get(S.arrows);
  const bolt = s.get(S.bolt);
  const boltX = s.get(S.boltX);

  const bigKey = s.get(S.bigKey);
  const keySeal = s.get(S.keySeal);

  const showCards = (card1 > 0.004 || card2 > 0.004) && fin < 0.999;
  const detail = (1 - smooth(toRelay * 3)) ; // card rows fade as the cards head to the relay

  return (
    <Camera {...s.get(S.cam)}>
      <defs>
        <AvatarDefs p={P} />
        <CardDefs p={P} />
        <RelayDefs p={P} />
        <linearGradient id={`${P}-twokey`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={MAYA_LIT} />
          <stop offset="1" stopColor={GOOSE_LIT} />
        </linearGradient>
        <radialGradient id={`${P}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Motes table={MOTES} t={t} />

      {/* ── line 0: the relay with its list ── */}
      {relayA > 0.004 && (
        <g opacity={relayA} transform={`translate(${(1 - relayA) * 60},0)`}>
          <RelayHub p={P} x={1010} y={270} w={330} h={300} wordSize={38}>
            <Label x={1010} y={232} text="allowed keys" size={24} color="#ffe4ea" weight={600} />
            {LIST.map((k, i) => {
              const hit = i === 0 ? listHit : 0;
              return (
                <g key={k}>
                  {hit > 0 && <rect x={870} y={254 + i * 44} width={280} height={36} rx={8} fill={MAYA} opacity={0.22 * hit} />}
                  <text x={880} y={279 + i * 44} fontFamily={mono} fontSize={21} fill={i === 0 ? mixHex('#ffd9de', MAYA_LIT, hit) : '#ffd9de'}>
                    {k}
                  </text>
                  {i === 0 && <Check x={1128} y={272} s={20} u={hit} color={GOOD} />}
                </g>
              );
            })}
          </RelayHub>
          <ExampleTag x={1010} y={452} text="example keys" />
        </g>
      )}

      {/* ── line 0: Maya's keypair ── */}
      {keyIn > 0.004 && keyHome < 0.999 && (
        <g opacity={(1 - keyHome) * clamp01(keyIn * 2)}>
          {/* secret key: to her chest, dark, with a padlock */}
          {(() => {
            const x = lerp(560, 236, keySec);
            const y = lerp(250, 410, keySec);
            const sz = lerp(150, 80, keySec) * lerp(0.6, 1, smooth(keyIn));
            const col = mixHex(MAYA_LIT, '#5b3a25', keySec);
            return (
              <g>
                <KeyGlyph x={lerp(x, mX - 20, keyHome)} y={lerp(y, mY + 55, keyHome)} s={sz} color={col} />
                <Padlock x={x + 120} y={y + 4} s={44} color="#c9a27e" opacity={keySec} />
                <Label x={300} y={474} text="secret key: only you" size={28} color={MAYA_LIT} opacity={keySec} />
              </g>
            );
          })()}
          {/* public key: out to the right, bright, with her name hanging from it */}
          {(
            <g>
              <KeyGlyph x={lerp(560, 520, keyPub)} y={lerp(250, 170, keyPub)} s={lerp(150, 140, keyPub) * lerp(0.6, 1, smooth(keyIn))} color={MAYA_LIT} />
              {keyPub > 0.004 && (
                <g opacity={keyPub}>
                  <line x1={650} y1={182} x2={650} y2={236} stroke={MAYA_LIT} strokeWidth={2} />
                  <rect x={540} y={236} width={250} height={78} rx={10} fill="#2a1a10" stroke={MAYA} strokeWidth={2} />
                  <text x={560} y={268} fontFamily={ui} fontSize={26} fontWeight={700} fill={MAYA}>
                    Maya
                  </text>
                  <text x={560} y={300} fontFamily={mono} fontSize={20} fill={MAYA_LIT}>
                    {short(MAYA_PK)}
                  </text>
                  <Label x={610} y={100} text="public key: your name" size={28} color={MAYA_LIT} />
                </g>
              )}
              {listHit > 0.01 && relayA > 0.01 && (
                <path d={`M790 275 C830 275 840 ${266 - 30 + 30} 870 ${272 - 30 + 30}`} stroke={MAYA} strokeWidth={2.5} strokeDasharray="4 6" fill="none" opacity={listHit * relayA} />
              )}
            </g>
          )}
        </g>
      )}

      {/* ── line 3: the relay that verifies ── */}
      {relayB > 0.004 && (
        <g opacity={relayB}>
          <RelayHub p={P} x={RELAY.x} y={RELAY.y} w={RELAY.w} h={RELAY.h} wordSize={40} pulse={bump(verified) * 0.6 + bump(clamp01((reply - 0.8) * 5)) * 0.6}>
            {stored > 0.6 && stored < 1.99 && (
              <Label x={RELAY.x} y={RELAY.y + 110} text="stored" size={26} color="#ffe4ea" opacity={clamp01((stored - 0.6) * 3) * clamp01((2 - stored) * 2)} />
            )}
          </RelayHub>
          <Label x={RELAY.x} y={RELAY.y - RELAY.h / 2 - 26} text="verify, then store" size={30} color={SOFT} opacity={s.get(S.verifyLbl)} />
        </g>
      )}

      {/* ── the two signed cards (they travel: drop, to the relay, out as badges) ── */}
      {showCards &&
        (['maya', 'goose'] as const).map((who) => {
          const a = arrive[who];
          if (a <= 0.004) return null;
          const b = cardBox(who);
          const T = TONES[who];
          const op = clamp01(a * 3) * (1 - fin) * (stored > 1 && badge < 0.01 ? clamp01((2 - stored) * 1.6) : 1);
          if (op <= 0.004) return null;
          const big = detail * (1 - badge);
          const compact = toRelay * (1 - badge) * (stored > 1 ? 0 : 1);
          const id = who === 'maya' ? MAYA_ID : GOOSE_ID;
          const idText = scrambled(id, idScr);
          return (
            <g key={who} opacity={op}>
              {/* body */}
              <rect x={b.x} y={b.y + 5} width={b.w} height={b.h} rx={14} fill="#000" opacity={0.35} />
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={14} fill={`url(#${P}-card)`} stroke={mixHex(T.c, '#1b2130', 0.5)} strokeWidth={1.5} />
              <rect x={b.x} y={b.y} width={10} height={b.h} rx={5} fill={T.c} />
              {badge > 0.01 && (
                <g opacity={badge}>
                  <rect x={b.x + b.w / 2 - 34} y={b.y - 16} width={68} height={26} rx={8} fill="#2a3245" stroke="#55607a" />
                  <rect x={b.x + b.w / 2 - 14} y={b.y - 8} width={28} height={8} rx={4} fill="#0b0f18" />
                </g>
              )}
              {/* big card rows */}
              {big > 0.01 && (
                <g opacity={big}>
                  <text x={b.x + 30} y={b.y + 52} fontFamily={ui} fontSize={22} fontWeight={600} fill={SOFT}>
                    {who === 'maya' ? MAYA_TEXT : GOOSE_TEXT}
                  </text>
                  {pub > 0.01 && (
                    <g opacity={pub}>
                      <text x={b.x + 30} y={b.y + 104} fontFamily={ui} fontSize={21} fill={DIM}>
                        public key
                      </text>
                      <text x={b.x + 150} y={b.y + 104} fontFamily={mono} fontSize={22} fill={T.lit}>
                        {short(who === 'maya' ? MAYA_PK : GOOSE_PK)}
                      </text>
                    </g>
                  )}
                  {idScr > 0.001 && (
                    <g>
                      <text x={b.x + 30} y={b.y + 170} fontFamily={ui} fontSize={21} fill={DIM}>
                        id
                      </text>
                      <text x={b.x + 76} y={b.y + 170} fontFamily={mono} fontSize={21} fill={idScr >= 1 ? GOOD : '#cbd5e1'}>
                        {idText.slice(0, 32)}
                      </text>
                      <text x={b.x + 76} y={b.y + 200} fontFamily={mono} fontSize={21} fill={idScr >= 1 ? GOOD : '#cbd5e1'}>
                        {idText.slice(32)}
                      </text>
                    </g>
                  )}
                  <Seal x={b.x + b.w - 56} y={b.y + 108} r={30} color={T.c} deep={T.deep} press={sealOf[who]} />
                </g>
              )}
              {/* compact card: a name for what it is */}
              {compact > 0.01 && (
                <g opacity={smooth(compact * 2 - 0.6)}>
                  <text x={b.x + 24} y={b.y + b.h / 2 + 8} fontFamily={ui} fontSize={22} fontWeight={700} fill={T.c}>
                    {who === 'maya' ? 'message' : 'change'}
                  </text>
                  <Seal x={b.x + b.w - 26} y={b.y + b.h / 2} r={16} color={T.c} deep={T.deep} press={1} />
                  {verified > 0.01 && stored < 0.5 && (
                    <g>
                      <circle cx={b.x + b.w / 2 + 50} cy={b.y - 22} r={18} fill="#0b1a14" stroke={GOOD} strokeWidth={2.5} opacity={clamp01(verified * 2)} />
                      <Check x={b.x + b.w / 2 + 50} y={b.y - 22} s={18} u={verified} />
                    </g>
                  )}
                </g>
              )}
              {/* badge: same three drawers for both */}
              {badge > 0.01 && (
                <g opacity={smooth(badge * 2 - 1)}>
                  {DRAWERS.map((d, i) => {
                    const on = clamp01(dr - i);
                    const y = b.y + 120 + i * 70;
                    if (on <= 0.004) return null;
                    const sl = who === 'goose' ? stag(dSeal, i, 3, 0.6) : 1;
                    return (
                      <g key={d} opacity={on} transform={`translate(${(1 - smooth(on)) * 30},0)`}>
                        <rect x={b.x + 28} y={y} width={b.w - 56} height={56} rx={10} fill="#0f1420" stroke={mixHex(T.c, '#0f1420', 0.55)} strokeWidth={1.5} />
                        <DrawerIcon i={i} x={b.x + 60} y={y + 28} color={T.c} />
                        <text x={b.x + 96} y={y + 37} fontFamily={ui} fontSize={26} fontWeight={600} fill={SOFT}>
                          {who === 'goose' ? `its own ${d}` : d}
                        </text>
                        <Seal x={b.x + b.w - 62} y={y + 28} r={17} color={T.c} deep={T.deep} press={who === 'goose' ? sl : 1} />
                      </g>
                    );
                  })}
                </g>
              )}
            </g>
          );
        })}

      {/* line 2 words */}
      <Label x={640} y={112} text="nostr: signed messages, open standard" size={28} color={SOFT} opacity={s.get(S.nostr) * (1 - toRelay)} />
      <ExampleTag x={640} y={150} text="keys and signatures: examples" opacity={pub * (1 - toRelay)} />
      <Label x={640} y={482} text="ids: real SHA-256" size={28} color={GOOD} opacity={s.get(S.real)} />

      {/* line 3: a forged card bounces off */}
      {forged > 0.004 && forged < 0.999 && (() => {
        const u = forged;
        const hitAt = 0.35;
        const x = u < hitAt ? lerp(250, RELAY.x - RELAY.w / 2 - 70, smooth(u / hitAt)) : lerp(RELAY.x - RELAY.w / 2 - 70, 200, (u - hitAt) / (1 - hitAt));
        const y = u < hitAt ? lerp(560, RELAY.y + 70, smooth(u / hitAt)) : RELAY.y + 70 + 340 * ((u - hitAt) / (1 - hitAt)) ** 2;
        const op = u < 0.1 ? u * 10 : u > 0.75 ? (1 - u) * 4 : 1;
        return (
          <g opacity={op} transform={`translate(${x},${y}) rotate(${u > hitAt ? (u - hitAt) * -80 : 0})`}>
            <rect x={-95} y={-27} width={190} height={54} rx={10} fill="#1d2230" stroke="#4b5563" strokeWidth={1.5} />
            <rect x={-95} y={-27} width={10} height={54} rx={5} fill="#6b7280" />
            <text x={-72} y={8} fontFamily={ui} fontSize={22} fontWeight={700} fill="#cbd5e1">
              bad seal
            </text>
            <circle cx={66} cy={0} r={17} fill="#2a1416" stroke={BAD} strokeWidth={2} opacity={u > hitAt * 0.8 ? 1 : 0} />
            <Cross x={66} y={0} s={14} u={clamp01((u - hitAt * 0.8) * 6)} />
            <ExampleTag x={0} y={58} text="an example" />
          </g>
        );
      })()}

      {/* line 3: the challenge and the signed reply */}
      {chal > 0.004 && (() => {
        const out = smooth(chal);
        const back = smooth(reply);
        const toX = gX - 70;
        const toY = gY + 92;
        const x = back > 0 ? lerp(toX, RELAY.x, back) : lerp(RELAY.x, toX, out);
        const y = back > 0 ? lerp(toY, RELAY.y + 28, back) - bump(back) * 60 : lerp(RELAY.y - 20, toY, out) - bump(out) * 60;
        const grow = smooth(Math.min(1, kind));
        const w = lerp(240, 300, grow);
        const h = lerp(56, 150, grow);
        const op = clamp01(chal * 4) * (1 - fin) * clamp01(2 - kind);
        const sealed = back > 0.02 || chal >= 1;
        return (
          <g opacity={op}>
            <rect x={x - w / 2} y={y - h / 2 + 4} width={w} height={h} rx={10} fill="#000" opacity={0.35} />
            <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill={sealed ? `url(#${P}-card)` : '#2a0f18'} stroke={sealed ? GOOSE : CRIMSON_LIT} strokeWidth={2} />
            {sealed && <rect x={x - w / 2} y={y - h / 2} width={10} height={h} rx={5} fill={GOOSE} />}
            {grow < 0.5 ? (
              <text x={x - w / 2 + 24} y={y + 8} fontFamily={mono} fontSize={21} fill={sealed ? GOOSE_LIT : '#ffd9de'} opacity={1 - grow * 2}>
                {CHALLENGE}
              </text>
            ) : (
              <g opacity={grow * 2 - 1}>
                <text x={x - w / 2 + 30} y={y - 22} fontFamily={ui} fontSize={28} fontWeight={600} fill={DIM}>
                  kind
                </text>
                <text x={x - w / 2 + 28} y={y + 52} fontFamily={ui} fontSize={76} fontWeight={800} fill={SOFT}>
                  22242
                </text>
              </g>
            )}
            {sealed && <Seal x={x + w / 2 - 34} y={y - h / 2 + 30} r={18} color={GOOSE} deep={GOOSE_DEEP} press={chal >= 1 && back === 0 ? 1 : clamp01(back * 3 + (chal >= 1 ? 1 : 0))} />}
          </g>
        );
      })()}
      <Label x={RELAY.x} y={RELAY.y - RELAY.h / 2 - 26} text="challenge → signed reply" size={30} color={SOFT} opacity={s.get(S.chLbl) * (1 - s.get(S.verifyLbl))} />
      <Label x={RELAY.x} y={RELAY.y + 100} text="it’s Goose" size={34} color={GOOSE_LIT} weight={700} opacity={s.get(S.itsGoose) * (1 - smooth(Math.min(1, kind) * 2))} />
      <Label x={RELAY.x} y={RELAY.y + RELAY.h / 2 + 44} text="no password" size={30} color={SOFT} opacity={s.get(S.noPass)} />

      {/* line 4: the bolted-on bot, crossed out */}
      {bolt > 0.004 && (
        <g opacity={clamp01(bolt * 3)}>
          <path d={quadTo([gX - gR - 8, gY], [640, gY - 90], [BADGE_X.maya + BADGE.w - 20, gY], bolt)} fill="none" stroke={GOOSE} strokeWidth={4} strokeDasharray="8 9" strokeLinecap="round" />
          <Cross x={640} y={gY - 46} s={46} u={boltX} w={9} />
          <Label x={640} y={BADGE.y - 30} text="not on a human’s account" size={28} color="#ffb4b4" opacity={boltX} />
        </g>
      )}
      {/* attributable: arrows from each entry back to Goose */}
      {arrows > 0.004 &&
        DRAWERS.map((d, i) => {
          const y = BADGE.y + 120 + i * 70 + 28;
          const x0 = BADGE_X.goose + 28;
          const len = 420;
          const u = stag(arrows, i, 3, 0.8);
          return (
            <path
              key={d}
              d={`M${x0 + 4} ${y} C${x0 - 70 - i * 10} ${y} ${x0 - 70 - i * 10} ${gY} ${gX - gR - 8} ${gY}`}
              fill="none"
              stroke={GOOSE}
              strokeWidth={3}
              strokeDasharray={len}
              strokeDashoffset={len * (1 - u)}
              opacity={(1 - fin) * 0.95}
              markerEnd={undefined}
            />
          );
        })}

      {arrows > 0.6 && fin < 0.999 && (
        <path d={`M${gX - gR - 8} ${gY} l-14 -8 l0 16 Z`} fill={GOOSE} opacity={clamp01((arrows - 0.6) * 3) * (1 - fin)} />
      )}
      {/* ── line 5: one shared key between them ── */}
      {bigKey > 0.004 && (
        <g opacity={clamp01(bigKey * 2)}>
          <ellipse cx={640} cy={330} rx={260 * smooth(bigKey)} ry={110 * smooth(bigKey)} fill={`url(#${P}-halo)`} />
          <KeyGlyph x={lerp(640, 512, smooth(bigKey))} y={330} s={lerp(80, 190, smooth(bigKey))} color={`url(#${P}-twokey)`} />
          <Seal x={512} y={330} r={30} color={CRIMSON_LIT} deep="#5a0f22" press={keySeal} />
          {keySeal > 0.01 && <circle cx={512} cy={330} r={40 + 22 * keySeal} fill="none" stroke={CRIMSON_HI} strokeWidth={2.5} opacity={0.6 * (1 - keySeal * 0.5)} />}
        </g>
      )}
      <Label x={640} y={150} text="one identity system" size={46} weight={800} color={SOFT} opacity={s.get(S.fin1)} />
      <Label x={640} y={200} text="people and agents alike" size={30} color={DIM} weight={500} opacity={s.get(S.fin2)} />

      {/* ── the avatars ── */}
      <Avatar p={P} who="maya" x={mX} y={mY + bobM} r={mR} opacity={s.get(S.mIn)} keyGlow={bump(sealOf.maya) + bump(clamp01(keySeal)) + s.get(S.pairs)} />
      {over > 0.5 ? (
        <Avatar p={P} who="goose" x={gX} y={gY + bobG * 0} r={gR} opacity={s.get(S.gIn)} outline />
      ) : (
        <Avatar p={P} who="goose" x={gX} y={gY + bobG} r={gR} opacity={s.get(S.gIn)} keyGlow={bump(sealOf.goose) + bump(reply) + bump(clamp01(keySeal)) + s.get(S.pairs)} />
      )}
      <Tags phase={phase} op={tagOp} mX={mX} mY={mY} mR={mR} gX={gX} gY={gY} gR={gR} mRole={s.get(S.mRole)} gName={s.get(S.gName)} gRole={s.get(S.gRole)} over={over} />
      <Label x={640} y={gY - gR - 34} text="same keys, same rules" size={32} color={SOFT} opacity={s.get(S.same)} />
    </Camera>
  );
}

function Tags({
  phase, op, mX, mY, mR, gX, gY, gR, mRole, gName, gRole, over,
}: {
  phase: number; op: number; mX: number; mY: number; mR: number; gX: number; gY: number; gR: number;
  mRole: number; gName: number; gRole: number; over: number;
}) {
  if (op <= 0.004) return null;
  const tag = (who: Who, x: number, y: number, anchor: 'start' | 'middle' | 'end', nameOp: number, roleOp: number, size = 30) => {
    const T = TONES[who];
    return (
      <text x={x} y={y} textAnchor={anchor} fontFamily={ui} fontSize={size} fontWeight={700} opacity={op} stroke="#05070c" strokeWidth={size * 0.15} strokeOpacity={0.8} paintOrder="stroke">
        <tspan fill={T.c} opacity={nameOp}>{T.name}</tspan>
        <tspan fill={SOFT} fontWeight={500} opacity={roleOp}>{` · ${who === 'maya' ? 'person' : 'agent'}`}</tspan>
      </text>
    );
  };
  if (phase === 0) {
    // under each avatar; when laid over each other, one under the other
    const my2 = lerp(mY + mR + 42, mY + mR + 42, over);
    return (
      <g>
        {tag('maya', mX, my2, 'middle', 1, mRole)}
        {gName > 0.004 && tag('goose', gX, lerp(gY + gR + 42, gY + gR + 82, over), 'middle', gName, gRole)}
      </g>
    );
  }
  if (phase === 1) {
    return (
      <g>
        {tag('maya', mX + mR + 14, mY + 10, 'start', 1, 1, 28)}
        {tag('goose', gX - gR - 14, gY + 10, 'end', 1, 1, 28)}
      </g>
    );
  }
  if (phase === 2) {
    return (
      <g>
        {tag('maya', mX + mR + 18, mY + 10, 'start', 1, 1, 30)}
        {tag('goose', gX + gR + 18, gY + 10, 'start', 1, 1, 30)}
      </g>
    );
  }
  return (
    <g>
      {tag('maya', mX, mY + mR + 46, 'middle', 1, 1, 30)}
      {tag('goose', gX, gY + gR + 46, 'middle', 1, 1, 30)}
    </g>
  );
}

function DrawerIcon({ i, x, y, color }: { i: number; x: number; y: number; color: string }) {
  if (i === 0) return <KeyGlyph x={x - 8} y={y} s={30} color={color} />;
  if (i === 1)
    return (
      <text x={x} y={y + 11} textAnchor="middle" fontFamily={ui} fontSize={32} fontWeight={800} fill={color}>
        #
      </text>
    );
  return (
    <g>
      <rect x={x - 11} y={y - 14} width={22} height={28} rx={3} fill="none" stroke={color} strokeWidth={2.5} />
      <line x1={x - 6} y1={y - 6} x2={x + 6} y2={y - 6} stroke={color} strokeWidth={2} />
      <line x1={x - 6} y1={y} x2={x + 6} y2={y} stroke={color} strokeWidth={2} />
      <line x1={x - 6} y1={y + 6} x2={x + 3} y2={y + 6} stroke={color} strokeWidth={2} />
    </g>
  );
}

/** a quadratic curve drawn from its start up to u */
function quadTo(a: [number, number], c: [number, number], b: [number, number], u: number) {
  const n = 24;
  const pts: string[] = [];
  const m = Math.max(1, Math.round(n * clamp01(u)));
  for (let i = 0; i <= m; i++) {
    const t = (i / n) * 1;
    const x = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0];
    const y = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1];
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M${pts.join('L')}`;
}

function mixHex(a: string, b: string, u: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (sh: number) => Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export const vizScene = () => scene;
