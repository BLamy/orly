// The Signer, chapter 1: one big note card waits for its signature; only the gold key can fill the slot, so whoever
// holds the key is you, and the goal becomes keeping the key in its own room while the app only asks.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  APP,
  AppWindow,
  CastDefs,
  Cross,
  DIM,
  GOLD,
  GoldKey,
  INK,
  Label,
  MONO,
  MiniNote,
  NOTE,
  NoteCard,
  RED,
  Stamp,
  WALL,
  clamp,
  hexOf,
  lerp,
  qpt,
  rowY,
  smooth,
  span,
  stag,
} from './cast';
import type { Row } from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-the-signer-1';

// ───────────── the card ─────────────
const W = 600;
const RH = 70;
const CENTER_X = 250;
const BIG = { x: 76, y: 112, s: 1, fs: 30 };
const SMALL = { x: 76, y: 214, s: 0.6, fs: 34 };
const PUB = '8e0d3d…0ed7';
const IDHEX = 'a3f19c…77d2';
const SIG = '9b41e0…c35a';
const KEY_TIP = 235; // bow centre to tip, at scale 1

// ───────────── places ─────────────
const KEY_HOME = { x: 1136, y: 190, s: 1 };
const KEY_SIGN = { x: BIG.x + W + KEY_TIP - 22, y: rowY(BIG.y, 4, RH), s: 1 };
const WIN = { x: 50, y: 120, w: 500, h: 380 };
const KEY_APP = { x: 490, y: 460, s: 0.62 };
const KEY_COPY = { x: 1130, y: 452, s: 0.62 };
const ROOM = { x: 880, y: 190, w: 310, h: 270 };
const KEY_ROOM = { x: 1108, y: 330, s: 0.8 };

// hash particles: hex characters that leave the first three rows and pour into the id row
const PARTICLES = Array.from({ length: 27 }, (_, i) => ({
  row: i % 3,
  x0: 270 + ((i * 53) % 290),
  ch: hexOf(7, 27)[i],
  delay: (i % 9) / 9,
}));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the note, ready but unsigned
  const cardIn = tl.channel('cardIn', 0);
  tl.tween(cardIn, 1, { at: 0, dur: 0.7, ease: ease.enter });
  const fillP = tl.channel('fillP', 0);
  tl.tween(fillP, 1, { at: voice.on(0, 'Everything'), dur: 1.5, ease: ease.linear });
  const emptyTag = tl.channel('emptyTag', 0);
  tl.tween(emptyTag, 1, { at: voice.on(0, 'one field') - 0.1, dur: 0.5, ease: ease.enter });
  const grey = tl.channel('grey', 0);
  tl.tween(grey, 1, { at: voice.on(0, 'worth nothing'), dur: 0.6, ease: ease.move });
  const worthTag = tl.channel('worthTag', 0);
  tl.tween(worthTag, 1, { at: voice.on(0, 'worth nothing'), dur: 0.5, ease: ease.enter });

  // line 1: the key, the hash, the signature
  const slide = tl.channel('slide', 0);
  tl.tween(slide, 1, { at: voice.at(1), dur: 1.3, ease: ease.move });
  tl.tween(grey, 0, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(worthTag, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  const kx = tl.channel('kx', 1420);
  const ky = tl.channel('ky', KEY_HOME.y);
  const ks = tl.channel('ks', 1);
  const keyIn = tl.channel('keyIn', 0);
  tl.tween(keyIn, 1, { at: voice.on(1, 'your secret key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(kx, KEY_HOME.x, { at: voice.on(1, 'your secret key') - 0.1, dur: 0.9, ease: ease.enter });
  const keyLabel = tl.channel('keyLabel', 0);
  tl.tween(keyLabel, 1, { at: voice.on(1, 'your secret key') + 0.3, dur: 0.5, ease: ease.enter });
  const hashP = tl.channel('hashP', 0);
  tl.tween(hashP, 1, { at: voice.on(1, 'hash'), dur: 1.6, ease: ease.linear });
  const shaTag = tl.channel('shaTag', 0);
  tl.tween(shaTag, 1, { at: voice.on(1, 'hash'), dur: 0.5, ease: ease.enter });
  // gone before the key arrives, so nobody reads the hash as the key's work
  tl.tween(shaTag, 0, { at: voice.on(1, 'sign') - 0.5, dur: 0.4, ease: ease.move });
  const signAt = voice.on(1, 'sign');
  tl.tween(kx, KEY_SIGN.x, { at: signAt, dur: 0.6, ease: ease.move });
  tl.tween(ky, KEY_SIGN.y, { at: signAt, dur: 0.6, ease: ease.move });
  const sigFill = tl.channel('sigFill', 0);
  tl.tween(sigFill, 1, { at: signAt + 0.55, dur: 0.6, ease: ease.move });
  tl.tween(emptyTag, 0, { at: signAt + 0.4, dur: 0.3, ease: ease.move });
  const sigTag = tl.channel('sigTag', 0);
  tl.tween(sigTag, 1, { at: signAt + 0.8, dur: 0.5, ease: ease.enter });
  const stampFlash = tl.channel('stampFlash', 0);
  tl.tween(stampFlash, 1, { at: signAt + 0.55, dur: 0.9, ease: ease.linear });
  tl.tween(kx, KEY_HOME.x, { at: voice.on(1, 'No secret') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(ky, KEY_HOME.y, { at: voice.on(1, 'No secret') - 0.2, dur: 0.6, ease: ease.move });
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(1, 'No secret'), dur: 0.5, ease: ease.move });
  tl.tween(sigFill, 0, { at: voice.on(1, 'no signature'), dur: 0.5, ease: ease.move });
  tl.tween(sigTag, 0, { at: voice.on(1, 'no signature'), dur: 0.4, ease: ease.move });
  tl.tween(grey, 1, { at: voice.on(1, 'no note'), dur: 0.4, ease: ease.move });

  // line 2: the key is the identity
  const back = voice.at(2);
  tl.tween(ghost, 0, { at: back, dur: 0.6, ease: ease.move });
  tl.tween(sigFill, 1, { at: back, dur: 0.6, ease: ease.move });
  tl.tween(grey, 0, { at: back, dur: 0.6, ease: ease.move });
  tl.tween(shaTag, 0, { at: back, dur: 0.4, ease: ease.move });
  const pw = tl.channel('pw', 0);
  tl.tween(pw, 1, { at: voice.on(2, 'password') - 0.5, dur: 0.5, ease: ease.enter });
  const pwCross = tl.channel('pwCross', 0);
  tl.tween(pwCross, 1, { at: voice.on(2, 'reset'), dur: 0.5, ease: ease.draw });
  tl.tween(pw, 0, { at: voice.on(2, 'the identity') - 0.1, dur: 0.4, ease: ease.move });
  const isYou = tl.channel('isYou', 0);
  tl.tween(isYou, 1, { at: voice.on(2, 'identity'), dur: 0.6, ease: ease.pop });
  const link = tl.channel('link', 0);
  tl.tween(link, 1, { at: voice.on(2, 'identity'), dur: 0.9, ease: ease.draw });
  const signPulse = tl.channel('signPulse', 0);
  tl.tween(signPulse, 1, { at: voice.on(2, 'sign as you'), dur: 1.0, ease: ease.linear });
  const button = tl.channel('button', 0);
  tl.tween(button, 1, { at: voice.on(2, 'forever'), dur: 0.5, ease: ease.enter });
  const buttonStrike = tl.channel('buttonStrike', 0);
  tl.tween(buttonStrike, 1, { at: voice.on(2, 'no way'), dur: 0.6, ease: ease.draw });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(2, 'appeal'), dur: 0.35, ease: ease.enter });

  // line 3: the key in the app
  const l3 = voice.at(3);
  for (const c of [keyLabel, isYou, link, button, stamp]) tl.tween(c, 0, { at: l3, dur: 0.45, ease: ease.move });
  const layout = tl.channel('layout', 0);
  tl.tween(layout, 1, { at: voice.on(3, 'obvious design'), dur: 1.3, ease: ease.move });
  const appTitle = tl.channel('appTitle', 0);
  tl.tween(appTitle, 1, { at: voice.on(3, 'app') - 0.1, dur: 0.5, ease: ease.enter });
  const keyAppAt = voice.on(3, 'Paste');
  tl.tween(kx, KEY_APP.x, { at: keyAppAt, dur: 1.1, ease: ease.move });
  tl.tween(ky, KEY_APP.y, { at: keyAppAt, dur: 1.1, ease: ease.move });
  tl.tween(ks, KEY_APP.s, { at: keyAppAt, dur: 1.1, ease: ease.move });
  const inAppTag = tl.channel('inAppTag', 0);
  tl.tween(inAppTag, 1, { at: voice.on(3, 'app') - 0.1, dur: 0.5, ease: ease.enter });
  const printP = tl.channel('printP', 0);
  tl.tween(printP, 1, { at: voice.on(3, 'sign'), dur: 2.1, ease: ease.linear });
  const anyTag = tl.channel('anyTag', 0);
  tl.tween(anyTag, 1, { at: voice.on(3, 'sign') - 0.1, dur: 0.5, ease: ease.enter });
  const clock = tl.channel('clock', 0);
  tl.tween(clock, 1, { at: voice.on(3, 'at any time') - 0.1, dur: 0.4, ease: ease.enter });
  const eye = tl.channel('eye', 0);
  tl.tween(eye, 1, { at: voice.on(3, 'while'), dur: 0.4, ease: ease.enter });
  const eyeShut = tl.channel('eyeShut', 0);
  tl.tween(eyeShut, 1, { at: voice.on(3, 'not looking'), dur: 0.5, ease: ease.move });
  tl.tween(printP, 2, { at: voice.on(3, 'and#2') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(anyTag, 0, { at: voice.on(3, 'and#2') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(eye, 0, { at: voice.on(3, 'leak') + 0.2, dur: 0.5, ease: ease.move });
  const leakP = tl.channel('leakP', 0);
  tl.tween(leakP, 1, { at: voice.on(3, 'single leak'), dur: 1.1, ease: ease.move });
  const copyCard = tl.channel('copyCard', 0);
  tl.tween(copyCard, 1, { at: voice.on(3, 'whole'), dur: 0.7, ease: ease.enter });
  const copyTag = tl.channel('copyTag', 0);
  tl.tween(copyTag, 1, { at: voice.on(3, 'identity'), dur: 0.5, ease: ease.enter });

  // line 4: the goal — the key in its own room, the app only asks
  const l4 = voice.at(4);
  for (const c of [leakP, copyCard, copyTag]) tl.tween(c, c === leakP ? 2 : 0, { at: l4, dur: 0.35, ease: ease.move });
  tl.tween(clock, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(inAppTag, 0, { at: voice.on(4, 'let') - 0.1, dur: 0.4, ease: ease.move });
  const nips = tl.channel('nips', 0);
  tl.tween(nips, 1, { at: voice.on(4, 'specifications'), dur: 0.6, ease: ease.enter });
  const room = tl.channel('room', 0);
  tl.tween(room, 1, { at: voice.on(4, 'signer'), dur: 0.7, ease: ease.enter });
  const keyRoomAt = voice.on(4, 'let');
  tl.tween(kx, KEY_ROOM.x, { at: keyRoomAt, dur: 1.2, ease: ease.move });
  tl.tween(ky, KEY_ROOM.y, { at: keyRoomAt, dur: 1.2, ease: ease.move });
  tl.tween(ks, KEY_ROOM.s, { at: keyRoomAt, dur: 1.2, ease: ease.move });
  tl.tween(sigFill, 0, { at: keyRoomAt + 0.3, dur: 0.6, ease: ease.move });
  const arrowP = tl.channel('arrowP', 0);
  tl.tween(arrowP, 1, { at: voice.on(4, 'signatures'), dur: 1.0, ease: ease.draw });
  const goal = tl.channel('goal', 0);
  tl.tween(goal, 1, { at: voice.on(4, 'without'), dur: 0.6, ease: ease.enter });
  const tok = tl.channel('tok', 0);
  const signs = voice.on(4, 'secret signs');
  tl.tween(tok, 1, { at: signs - 1.3, dur: 1.3, ease: ease.move });
  tl.tween(tok, 2, { at: signs, dur: 0.45, ease: ease.linear });
  const backAt = tl.tween(tok, 3, { at: signs + 0.45, dur: 1.3, ease: ease.move });
  tl.tween(sigFill, 1, { at: backAt - 0.1, dur: 0.5, ease: ease.move });
  const keyGlow = tl.channel('keyGlow', 0);
  tl.tween(keyGlow, 1, { at: signs, dur: 0.4, ease: ease.enter });
  const asks = tl.channel('asks', 0);
  tl.tween(asks, 1, { at: voice.on(4, 'Everything') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, slide, appTitle, cardIn, fillP, emptyTag, grey, worthTag, kx, ky, ks, keyIn, keyLabel, hashP, shaTag, sigFill, sigTag,
    stampFlash, ghost, pw, pwCross, isYou, link, signPulse, button, buttonStrike, stamp, layout, inAppTag, printP,
    anyTag, clock, eye, eyeShut, leakP, copyCard, copyTag, nips, room, arrowP, goal, tok, keyGlow, asks,
  };
}
const scene = buildScene();

function cardRows(fillP: number, sigFill: number, hashP: number, pubGlow: number, signFlash: number, valueO = 1): Row[] {
  const f = (i: number) => stag(fillP, i, 4, 0.5);
  const idReveal = hashP > 0 && hashP < 1 ? span(hashP, 0.55, 1) : 1;
  return [
    { label: 'kind', value: '1', fill: f(0), valueO },
    { label: 'content', value: '“hello”', fill: f(1), valueO },
    { label: 'pubkey', value: PUB, fill: f(2), mono: true, glow: pubGlow },
    { label: 'id', value: IDHEX, fill: f(3), mono: true, reveal: f(3) * idReveal, valueO, glow: hashP > 0 && hashP < 1 ? Math.sin(Math.PI * hashP) * 0.8 : 0 },
    { label: 'sig', value: SIG, fill: sigFill, mono: true, glow: signFlash },
  ];
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: Parameters<SceneState['get']>[0]) => s.get(c) as number;
  const life = g(scene.life);
  const layout = smooth(g(scene.layout));
  const cardIn = g(scene.cardIn);
  const fillP = g(scene.fillP);
  const sigFill = g(scene.sigFill);
  const hashP = g(scene.hashP);
  const link = g(scene.link);
  const grey = g(scene.grey);
  const signPulse = g(scene.signPulse);
  const stampFlash = g(scene.stampFlash);
  const copyCard = g(scene.copyCard);

  // card placement
  const bob = Math.sin(life * 0.9) * 3;
  const slide = smooth(g(scene.slide));
  const bigX = lerp(CENTER_X, BIG.x, slide);
  const cx = lerp(bigX, SMALL.x, layout);
  const cy = lerp(BIG.y, SMALL.y, layout) + bob + (1 - cardIn) * 40;
  const cs = lerp(BIG.s, SMALL.s, layout);
  const cfs = lerp(BIG.fs, SMALL.fs, layout);
  const flash = Math.max(stampFlash > 0 && stampFlash < 1 ? Math.sin(Math.PI * stampFlash) : 0, signPulse > 0 && signPulse < 1 ? Math.sin(Math.PI * signPulse) : 0);
  const rows = cardRows(fillP, sigFill, hashP, Math.max(link * (1 - layout), copyCard * 0.8), flash, 1 - layout);
  const empties = 0.5 + 0.5 * Math.sin(life * 4.2);
  const rowAt = (i: number) => rowY(cy, i, RH, cs);

  // key
  const kx = g(scene.kx);
  const ky = g(scene.ky) + Math.sin(life * 1.3 + 1) * 3;
  const ks = g(scene.ks);
  const keyIn = g(scene.keyIn);
  const ghost = g(scene.ghost);
  const keyGlow = g(scene.keyGlow);
  const keyTip = { x: kx - KEY_TIP * ks, y: ky };

  // line 3 bits
  const printP = g(scene.printP);
  const leakP = g(scene.leakP);
  const room = g(scene.room);
  const arrowP = g(scene.arrowP);
  const tok = g(scene.tok);
  const asks = g(scene.asks);

  const winO = layout;
  const notes = [0, 1, 2].map((i) => {
    const p = stag(Math.min(printP, 1), i, 3, 0.45);
    const out = clamp(printP - 1);
    const to = { x: 760 + i * 120, y: 210 + i * 92 };
    const pt = qpt(WIN.x + WIN.w - 10, 330, 700, 200, to.x, to.y, smooth(p));
    return { ...pt, o: clamp(p * 4) * (1 - out), rot: (i - 1) * 8, p };
  });

  // copy key path
  const leakU = smooth(Math.min(leakP, 1));
  const leakGone = clamp(leakP - 1);
  const copyPt = qpt(KEY_APP.x, KEY_APP.y, 760, 560, KEY_COPY.x, KEY_COPY.y, leakU);

  // token along the arrow: out on the top lane, stamped, back on the bottom lane
  const laneX0 = WIN.x + WIN.w + 18;
  const laneX1 = ROOM.x - 18;
  const topY = 300;
  const botY = 366;
  let tokPt = { x: laneX0, y: topY, signed: 0, o: 0 };
  if (tok > 0 && tok <= 1) tokPt = { x: lerp(laneX0, ROOM.x + 70, tok), y: topY, signed: 0, o: clamp(tok * 6) };
  else if (tok > 1 && tok <= 2) tokPt = { x: ROOM.x + 70, y: lerp(topY, botY, tok - 1), signed: tok - 1, o: 1 };
  else if (tok > 2 && tok < 3) tokPt = { x: lerp(ROOM.x + 70, laneX0, tok - 2), y: botY, signed: 1, o: clamp((3 - tok) * 6) };

  const labelX = bigX + W + 26;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />

      {/* the app window grows around the card */}
      <AppWindow id={ID} x={WIN.x} y={WIN.y} w={WIN.w} h={WIN.h} title="" o={winO}>
        <Label x={WIN.x + WIN.w / 2} y={WIN.y + 37} text="app" fs={28} o={g(scene.appTitle)} />
        {g(scene.clock) > 0.01 && (
          <g opacity={g(scene.clock)} transform={`translate(${WIN.x + WIN.w - 36},${WIN.y + 26})`}>
            <circle r={17} fill="none" stroke={INK} strokeWidth={3} />
            <line x1={0} y1={0} x2={0} y2={-12} stroke={INK} strokeWidth={3} strokeLinecap="round" transform={`rotate(${life * 220})`} />
            <line x1={0} y1={0} x2={8} y2={0} stroke={INK} strokeWidth={3} strokeLinecap="round" transform={`rotate(${life * 18})`} />
          </g>
        )}
      </AppWindow>

      {/* the signer's room */}
      {room > 0.01 && (
        <g opacity={room} transform={`translate(${ROOM.x + ROOM.w / 2},${ROOM.y + ROOM.h / 2}) scale(${lerp(0.85, 1, smooth(room))}) translate(${-ROOM.x - ROOM.w / 2},${-ROOM.y - ROOM.h / 2})`}>
          <rect x={ROOM.x + 8} y={ROOM.y + 12} width={ROOM.w} height={ROOM.h} rx={22} fill="#000" opacity={0.35} />
          <rect x={ROOM.x} y={ROOM.y} width={ROOM.w} height={ROOM.h} rx={26} fill={`url(#${ID}-wallh)`} />
          <rect x={ROOM.x + 18} y={ROOM.y + 18} width={ROOM.w - 36} height={ROOM.h - 36} rx={14} fill="#15120a" />
          <rect x={ROOM.x + 18} y={ROOM.y + 18} width={ROOM.w - 36} height={(ROOM.h - 36) * 0.45} rx={14} fill={GOLD} opacity={0.04} />
          <rect x={ROOM.x - 2} y={topY - 28} width={24} height={botY - topY + 56} fill="#15120a" />
          <rect x={ROOM.x - 4} y={topY - 34} width={26} height={6} rx={3} fill="#cbd5e1" />
          <rect x={ROOM.x - 4} y={botY + 28} width={26} height={6} rx={3} fill="#cbd5e1" />
          <Label x={ROOM.x + ROOM.w / 2} y={ROOM.y - 22} text="the signer" fs={32} color={INK} />
        </g>
      )}

      {/* the two-way dotted arrow */}
      {arrowP > 0.01 && (
        <g>
          {[topY, botY].map((y, i) => {
            const len = laneX1 - laneX0;
            const shown = len * arrowP;
            const x0 = i === 0 ? laneX0 : laneX1;
            const x1 = i === 0 ? laneX0 + shown : laneX1 - shown;
            const pulse = asks > 0 && i === 0 ? 0.5 + 0.5 * Math.sin(life * 6) : 0;
            return (
              <g key={i}>
                <line x1={x0} y1={y} x2={x1} y2={y} stroke={i === 0 ? APP : NOTE} strokeWidth={5 + pulse * 3} strokeDasharray="4 14" strokeDashoffset={i === 0 ? -life * 30 : life * 30} strokeLinecap="round" />
                {arrowP > 0.95 && (
                  <path d={i === 0 ? `M${laneX1 - 14},${y - 12} L${laneX1 + 2},${y} L${laneX1 - 14},${y + 12}` : `M${laneX0 + 14},${y - 12} L${laneX0 - 2},${y} L${laneX0 + 14},${y + 12}`} fill="none" stroke={i === 0 ? APP : NOTE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
                )}
              </g>
            );
          })}
          <Label x={(laneX0 + laneX1) / 2} y={topY - 24} text="asks" fs={30} color={INK} o={asks} />
          <Label x={(laneX0 + laneX1) / 2} y={botY + 48} text="signed" fs={28} color={NOTE} o={asks} />
        </g>
      )}
      <Label x={(laneX0 + laneX1) / 2} y={200} text="NIP-07 · NIP-46" fs={30} color={INK} o={g(scene.nips)} weight={700} />
      <Label x={(laneX0 + laneX1) / 2} y={234} text="NIP = numbered Nostr spec" fs={22} color={DIM} o={g(scene.nips)} weight={500} />

      {/* the card */}
      <Label x={cx} y={cy - lerp(22, 12, layout)} text="an example note" fs={lerp(28, 22, layout)} color={DIM} anchor="start" o={cardIn} weight={500} />
      <NoteCard id={ID} x={cx} y={cy} w={W} rows={rows} rowH={RH} fs={cfs} labelW={150} s={cs} o={cardIn} grey={grey} pulse={empties} dash={life * 22} glow={(1 - grey) * clamp(sigFill) * 0.6} />

      {/* hash: hex characters pour from the fields into the id row */}
      {hashP > 0 && hashP < 1 &&
        PARTICLES.map((p, i) => {
          const u = clamp((hashP - p.delay * 0.45) / 0.55);
          if (u <= 0 || u >= 1) return null;
          const y0 = rowAt(p.row);
          const y1 = rowAt(3);
          const pt = qpt(cx + p.x0 * cs, y0, cx + (p.x0 + 60) * cs, (y0 + y1) / 2, cx + 330 * cs, y1, smooth(u));
          return (
            <text key={i} x={pt.x} y={pt.y + 8} fill={NOTE} fontSize={24} fontFamily={MONO} fontWeight={700} opacity={Math.sin(Math.PI * u)}>
              {p.ch}
            </text>
          );
        })}

      {/* tags beside the card */}
      <Label x={labelX} y={rowAt(4) + 10} text="sig: empty" fs={30} color={RED} anchor="start" o={g(scene.emptyTag) * (1 - layout)} />
      <Label x={labelX} y={rowAt(1) + 10} text="no sig = worthless" fs={32} color={RED} anchor="start" o={g(scene.worthTag)} />
      <Label x={labelX} y={rowAt(3) + 10} text="sha256 of the note: anyone can" fs={28} color={NOTE} anchor="start" o={g(scene.shaTag)} />
      <Label x={cx + (W - 44) * cs} y={rowAt(4) + 10} text="64 bytes" fs={28} color="#bfdbfe" anchor="end" o={g(scene.sigTag)} weight={700} />

      {/* line 2: not a password; the key IS you */}
      {g(scene.pw) > 0.01 && (
        <g opacity={g(scene.pw)}>
          <rect x={890} y={330} width={250} height={64} rx={14} fill="#161b25" stroke={DIM} strokeWidth={2.5} />
          <text x={1015} y={372} textAnchor="middle" fill={INK} fontSize={30} fontWeight={600} fontFamily={MONO}>
            password?
          </text>
          <Cross x={1015} y={362} s={2.6} p={g(scene.pwCross)} />
        </g>
      )}
      <Label x={1010} y={382} text="the key IS you" fs={40} color={GOLD} o={g(scene.isYou)} weight={800} />
      {link > 0.01 && (
        <path
          d={`M${keyTip.x + 4},${keyTip.y + 6} C${keyTip.x - 60},${keyTip.y + 40} ${BIG.x + W + 70},${rowAt(2)} ${BIG.x + W - 6},${rowAt(2)}`}
          fill="none"
          stroke={GOLD}
          strokeWidth={4}
          strokeDasharray="8 8"
          strokeDashoffset={-life * 20}
          opacity={link}
          pathLength={1}
        />
      )}
      {g(scene.button) > 0.01 && (
        <g opacity={g(scene.button)}>
          <rect x={720} y={432} width={268} height={56} rx={28} fill="#161b25" stroke={DIM} strokeWidth={2} />
          <Label x={854} y={469} text="forgot password?" fs={26} color={DIM} weight={500} strike={g(scene.buttonStrike)} />
        </g>
      )}
      <Stamp x={1120} y={460} text="NO RESET" p={g(scene.stamp)} fs={32} />

      {/* line 3: notes printed by the app on its own */}
      {notes.map((n, i) => (
        <MiniNote key={i} x={n.x} y={n.y} s={1.5} signed={1} o={n.o} />
      ))}
      <Label x={880} y={150} text="it can sign anything" fs={30} color={RED} o={g(scene.anyTag)} />
      <Label x={WIN.x + WIN.w + 20} y={WIN.y + WIN.h - 34} text="key in the app" fs={28} color={RED} anchor="start" o={g(scene.inAppTag)} />

      {/* the user's eye */}
      {g(scene.eye) > 0.01 && (
        <g opacity={g(scene.eye)} transform="translate(1120,186)">
          <path d="M-56,0 Q0,-44 56,0 Q0,44 -56,0 Z" fill="#141922" stroke={INK} strokeWidth={4} transform={`scale(1,${lerp(1, 0.08, smooth(g(scene.eyeShut)))})`} />
          <circle r={16} fill={INK} opacity={1 - smooth(g(scene.eyeShut))} />
          <Label x={0} y={70} text="you" fs={28} color={INK} />
        </g>
      )}

      {/* the copy of the key and of you */}
      {copyCard > 0.01 && (
        <NoteCard id={ID} x={840} y={196} w={W} rows={cardRows(1, 1, 1, 0, 0).map((r) => ({ ...r, label: '', valueO: r.label === 'sig' ? 1 : 0, glow: r.label === 'sig' ? 0.8 : 0 }))} rowH={RH} fs={SMALL.fs} labelW={150} s={SMALL.s} o={copyCard * (1 - leakGone)} />
      )}
      <Label x={1010} y={150} text="one leak = they sign as you" fs={32} color={RED} o={g(scene.copyTag)} weight={700} />
      {leakP > 0.01 && (
        <GoldKey id={ID} x={copyPt.x} y={copyPt.y} s={KEY_COPY.s} rot={180} o={clamp(leakP * 5) * (1 - leakGone)} glow={0.3} />
      )}

      {/* the key */}
      <GoldKey id={ID} x={kx} y={ky} s={ks} rot={180} o={keyIn} ghost={ghost} glow={0.35 + keyGlow * 0.6 + (signPulse > 0 && signPulse < 1 ? Math.sin(Math.PI * signPulse) * 0.6 : 0)} />
      <Label x={KEY_HOME.x - 120} y={KEY_HOME.y + 100} text="nsec = your secret key" fs={30} color={GOLD} o={g(scene.keyLabel)} />

      {/* the token in flight */}
      <MiniNote x={tokPt.x} y={tokPt.y} s={1.2} signed={tokPt.signed} o={tokPt.o} />

      <Label x={640} y={76} text="the app never touches the key" fs={34} color={INK} o={g(scene.goal)} weight={700} />
    </Camera>
  );
}
export const vizScene = () => scene;
