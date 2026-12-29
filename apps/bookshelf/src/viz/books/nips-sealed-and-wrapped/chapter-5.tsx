// Sealed and Wrapped, chapter 5: one event card that grows layers in place. The unsigned rumor is encrypted and
// shrinks into the content row of a signed seal; the seal is encrypted with a one-time key and shrinks into a gift
// wrap. The outermost layer is all an eavesdropper reads; clocks scatter, copies fly to each person's DM relays,
// Bob peels it back, and the last frame tallies what is hidden, what is blurred and what relays still see.
import type { ReactNode } from 'react';
import { Player, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  ALICE,
  BLUR,
  BOB,
  CastDefs,
  Cross,
  DIM,
  EventCard,
  GREEN,
  GREY,
  Halo,
  INK,
  KeyBlock,
  Label,
  Lens,
  MONO,
  Person,
  RED,
  Tick,
  UI,
  VIOLET,
  glyphs,
  lerp,
  mix,
  smooth,
  span,
  stag,
} from './cast';
import type { CardRow } from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-sealed-and-wrapped-5';

// ───────────── card geometry ─────────────
const GY = 96; // every layer's top edge
const HEAD = 64;
const ROW_H = 56;
const FS = 28;
const LABEL_W = 190;
const H5 = HEAD + 5 * ROW_H + 16; // a full five-row card: 360 tall
const rowY = (i: number) => GY + HEAD + i * ROW_H + ROW_H / 2;

// ───────────── example data (made-up keys; the times are one real Tuesday) ─────────────
const MESSAGE = 'see you at 7?';
const ALICE_KEY = '82f1…b7d9';
const BOB_TAG = '[["p","6b0d…8e2f"]]';
const TRUE_TS = 1700003340; // Tue 14 Nov 2023, 23:09 UTC
const SEAL_H = 31; // example offsets, hours into the past
const WRAP_H = 9;
const SEAL_TS = TRUE_TS - SEAL_H * 3600;
const WRAP_TS = TRUE_TS - WRAP_H * 3600;
if (new Date(TRUE_TS * 1000).toISOString() !== '2023-11-14T23:09:00.000Z' || new Date(TRUE_TS * 1000).getUTCDay() !== 2) {
  throw new Error('the example rumor time is not Tue 23:09 UTC');
}
if (SEAL_H > 48 || WRAP_H > 48) throw new Error('example offsets must sit inside the two-day window');

// ───────────── clock strip ─────────────
const ST = { x0: 140, x1: 1100, y: 400 };
const PX_H = (ST.x1 - ST.x0) / 48; // pixels per hour, 48 h window

type Rect = { x: number; y: number; w: number; h: number };
const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

// ───────────── relay cards ─────────────
const BOB_RC = { x: 870, y: 244, w: 330, h: 256 };
const ALICE_RC = { x: 80, y: 244, w: 330, h: 256 };
const tokenLand = (rc: typeof BOB_RC): Rect => ({ x: rc.x + 25, y: rc.y + 152, w: rc.w - 50, h: 92 });

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  const geo = tl.channel('geo', { x: 330, w: 700 });
  const cardIn = tl.channel('cardIn', 0);
  const typed = tl.channel('typed', 0);
  const nameR = tl.channel('nameR', 0);
  const titleR = tl.channel('titleR', 0);
  const slotPulse = tl.channel('slotPulse', 0);
  const noSig = tl.channel('noSig', 0);
  const flash = tl.channel('flash', 0);
  const aliceO = tl.channel('aliceO', 0);
  const tie = tl.channel('tie', 0);
  const brk = tl.channel('brk', 0);
  const tieO = tl.channel('tieO', 1);

  const convO = tl.channel('convO', 0);
  const convPos = tl.channel('convPos', { x: 190, y: 230 });
  const enc1 = tl.channel('enc1', 0);
  const fold1 = tl.channel('fold1', 0);
  const titleS = tl.channel('titleS', 0);
  const sigA = tl.channel('sigA', 0);
  const signLine = tl.channel('signLine', 0);
  const prove = tl.channel('prove', 0);
  const hush = tl.channel('hush', 0);

  const otkO = tl.channel('otkO', 0);
  const otkPos = tl.channel('otkPos', { x: 190, y: 230 });
  const enc2 = tl.channel('enc2', 0);
  const bobO = tl.channel('bobO', 0);
  const bobLine = tl.channel('bobLine', 0);
  const fold2 = tl.channel('fold2', 0);
  const stamp = tl.channel('stamp', 0);
  const otkSig = tl.channel('otkSig', 0);
  const titleW = tl.channel('titleW', 0);
  const gone = tl.channel('gone', 0);
  const goneLabel = tl.channel('goneLabel', 0);

  const lensO = tl.channel('lensO', 0);
  const lensPos = tl.channel('lensPos', { x: 1080, y: 330 });
  const lensGlow = tl.channel('lensGlow', 0);
  const nAuthor = tl.channel('nAuthor', 0);
  const nOpaque = tl.channel('nOpaque', 0);
  const nRecip = tl.channel('nRecip', 0);
  const recipHot = tl.channel('recipHot', 0);
  const nSender = tl.channel('nSender', 0);
  const notesO = tl.channel('notesO', 1);

  const cond = tl.channel('cond', 0);
  const crow = tl.channel('crow', 0);
  const timeGlow = tl.channel('timeGlow', 0);
  const strip = tl.channel('strip', 0);
  const pinR = tl.channel('pinR', 0);
  const pinRLabel = tl.channel('pinRLabel', 0);
  const pinS = tl.channel('pinS', 0);
  const pinW = tl.channel('pinW', 0);
  const scatter = tl.channel('scatter', 0);
  const windowU = tl.channel('windowU', 0);
  const exampleO = tl.channel('exampleO', 0);
  const linkO = tl.channel('linkO', 0);
  const clockO = tl.channel('clockO', 1);

  const bobCard = tl.channel('bobCard', 0);
  const k10050 = tl.channel('k10050', 0);
  const dmRelays = tl.channel('dmRelays', 0);
  const tok1 = tl.channel('tok1', 0);
  const tok1O = tl.channel('tok1O', 0);
  const aliceCard = tl.channel('aliceCard', 0);
  const tok2 = tl.channel('tok2', 0);
  const tok2O = tl.channel('tok2O', 0);
  const relaysO = tl.channel('relaysO', 1);
  const cardO = tl.channel('cardO', 1);
  const grow = tl.channel('grow', 0);

  const bobKeyO = tl.channel('bobKeyO', 0);
  const bobKeyPos = tl.channel('bobKeyPos', { x: 190, y: 230 });
  const readGlow = tl.channel('readGlow', 0);
  const ledger = tl.channel('ledger', 0);
  const noFs = tl.channel('noFs', 0);
  const copies = tl.channel('copies', 0);
  const groups = tl.channel('groups', 0);
  const ledgerO = tl.channel('ledgerO', 1);

  const vWords = tl.channel('vWords', 0);
  const vSize = tl.channel('vSize', 0);
  const vSender = tl.channel('vSender', 0);
  const vTime = tl.channel('vTime', 0);
  const vRelays = tl.channel('vRelays', 0);
  const vIp = tl.channel('vIp', 0);

  // line 0: the rumor, never signed
  tl.tween(cardIn, 1, { at: 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(typed, MESSAGE.length, { at: 0.5, dur: 1.0, ease: ease.linear });
  tl.tween(nameR, 1, { at: voice.on(0, 'rumor') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(titleR, 1, { at: voice.on(0, 'kind fourteen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(slotPulse, 1, { at: voice.on(0, 'deliberate defect') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(noSig, 1, { at: voice.on(0, 'never signed') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(flash, 1, { at: voice.on(0, 'never signed') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(flash, 0.35, { at: voice.on(0, 'never signed') + 0.6, dur: 0.8, ease: ease.move });
  tl.tween(aliceO, 1, { at: voice.on(0, 'If a rumor') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(tie, 1, { at: voice.on(0, 'nothing cryptographically') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(brk, 1, { at: voice.on(0, 'ties it') - 0.1, dur: 0.6, ease: ease.move });

  // line 1: encrypted with the conversation key, slid into a signed seal
  const l1 = voice.at(1);
  tl.tween(tieO, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(flash, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(convO, 1, { at: voice.on(1, 'encrypted') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(convPos, { x: 680, y: 276 }, { at: voice.on(1, 'conversation key') - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(enc1, 1, { at: voice.on(1, 'conversation key') + 0.2, dur: 1.2, ease: ease.linear });
  tl.tween(convO, 0, { at: voice.after(1, 'chapter two') + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(fold1, 1, { at: voice.on(1, 'slid inside') - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(titleS, 1, { at: voice.on(1, 'kind thirteen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(signLine, 1, { at: voice.on(1, 'really is signed') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(sigA, 1, { at: voice.on(1, 'really is signed') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(prove, 1, { at: voice.on(1, 'proves who') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hush, 1, { at: voice.on(1, 'reveals nothing else') - 0.1, dur: 0.6, ease: ease.move });

  // line 2: a one-time key encrypts the seal to Bob, signs the gift wrap, and is thrown away
  const l2 = voice.at(2);
  tl.tween(prove, 0, { at: l2, dur: 0.5, ease: ease.move });
  tl.tween(hush, 0, { at: l2, dur: 0.5, ease: ease.move });
  tl.tween(signLine, 0, { at: l2 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(aliceO, 0, { at: l2 + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(otkO, 1, { at: voice.on(2, 'brand-new keypair') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(otkPos, { x: 680, y: 276 }, { at: voice.on(2, 'encrypts the seal') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(enc2, 1, { at: voice.on(2, 'encrypts the seal') + 0.2, dur: 1.1, ease: ease.linear });
  tl.tween(bobO, 1, { at: voice.on(2, 'recipient') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(bobLine, 1, { at: voice.on(2, 'recipient') + 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(fold2, 1, { at: voice.on(2, 'signs') - 0.3, dur: 1.2, ease: ease.linear });
  tl.tween(otkPos, { x: 190, y: rowY(4) }, { at: voice.on(2, 'signs') - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(stamp, 1, { at: voice.on(2, 'gift wrap') - 0.1, dur: 0.5, ease: ease.draw });
  tl.tween(otkSig, 1, { at: voice.on(2, 'gift wrap') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(titleW, 1, { at: voice.on(2, 'kind one zero five nine') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gone, 1, { at: voice.on(2, 'thrown away') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(goneLabel, 1, { at: voice.on(2, 'thrown away') - 0.1, dur: 0.5, ease: ease.enter });

  // line 3: read the outside like an eavesdropper
  const l3 = voice.at(3);
  tl.tween(goneLabel, 0, { at: l3 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(bobO, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(bobLine, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(geo, { x: 90, w: 640 }, { at: l3 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lensO, 1, { at: voice.on(3, 'read the outside') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lensPos, { x: 430, y: rowY(0) }, { at: voice.on(3, 'Author') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(lensGlow, 0.35, { at: voice.on(3, 'Author') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(nAuthor, 1, { at: voice.on(3, 'one-time key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lensPos, { x: 430, y: rowY(3) }, { at: voice.on(3, 'Content') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(lensGlow, 0, { at: voice.on(3, 'Content') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(nOpaque, 1, { at: voice.on(3, 'opaque') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lensPos, { x: 430, y: rowY(1) }, { at: voice.on(3, 'Recipient') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(lensGlow, 1, { at: voice.on(3, 'Recipient') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(recipHot, 1, { at: voice.on(3, 'Recipient') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(nRecip, 1, { at: voice.on(3, 'the one tag') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nSender, 1, { at: voice.on(3, 'sender is not named') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: the clocks lie
  const l4 = voice.at(4);
  tl.tween(notesO, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(lensO, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(recipHot, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(cond, 1, { at: l4 + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(geo, { x: 340, w: 600 }, { at: l4 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(timeGlow, 1, { at: voice.on(4, 'clocks lie') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(strip, 1, { at: voice.on(4, 'clocks') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(pinR, 1, { at: voice.on(4, 'clocks') + 0.5, dur: 0.5, ease: ease.pop });
  tl.tween(pinRLabel, 1, { at: voice.on(4, 'true time') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pinS, 1, { at: voice.on(4, 'seal') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(pinW, 1, { at: voice.on(4, 'wrap') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(scatter, 1, { at: voice.on(4, 'scatter') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(windowU, 1, { at: voice.on(4, 'two days') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(linkO, 1, { at: voice.on(4, 'two days') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(exampleO, 1, { at: voice.on(4, 'defeat') - 0.1, dur: 0.5, ease: ease.enter });

  // line 5: delivery to each person's chosen DM relays
  const l5 = voice.at(5);
  tl.tween(clockO, 0, { at: l5, dur: 0.6, ease: ease.move });
  tl.tween(timeGlow, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(crow, 1, { at: l5 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(bobCard, 1, { at: voice.on(5, 'follows') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(k10050, 1, { at: voice.on(5, 'kind ten thousand fifty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dmRelays, 1, { at: voice.on(5, 'chosen') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tok1O, 1, { at: voice.on(5, 'one wrapped copy') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(tok1, 1, { at: voice.on(5, 'one wrapped copy') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(aliceCard, 1, { at: voice.on(5, 'including a copy') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tok2O, 1, { at: voice.on(5, 'including a copy') + 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(tok2, 1, { at: voice.on(5, 'including a copy') + 0.1, dur: 1.3, ease: ease.move });

  // line 6: Bob peels it back; the honest ledger
  const l6 = voice.at(6);
  tl.tween(relaysO, 0, { at: l6, dur: 0.6, ease: ease.move });
  tl.tween(tok2O, 0, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(cardO, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.set(cond, 0, l6 + 0.45);
  tl.set(crow, 0, l6 + 0.45);
  tl.set(geo, { x: 330, w: 700 }, l6 + 0.45);
  tl.tween(grow, 1, { at: l6 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(cardO, 1, { at: l6 + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(tok1O, 0, { at: l6 + 1.0, dur: 0.4, ease: ease.move });
  tl.tween(bobKeyO, 1, { at: voice.on(6, 'unwrap') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(bobKeyPos, { x: 175, y: 276 }, { at: voice.on(6, 'unwrap') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(fold2, 0, { at: voice.on(6, 'unwrap') + 0.5, dur: 1.0, ease: ease.linear });
  tl.tween(enc2, 0, { at: voice.on(6, 'unseal') - 0.5, dur: 0.5, ease: ease.linear });
  tl.tween(fold1, 0, { at: voice.on(6, 'unseal') + 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(enc1, 0, { at: voice.on(6, 'read the rumor') - 0.6, dur: 0.6, ease: ease.linear });
  tl.tween(bobKeyO, 0, { at: voice.on(6, 'read the rumor') + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(readGlow, 1, { at: voice.on(6, 'read the rumor') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(geo, { x: 40, w: 640 }, { at: voice.on(6, 'honest ledger') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(readGlow, 0.3, { at: voice.on(6, 'honest ledger'), dur: 0.6, ease: ease.move });
  tl.tween(ledger, 1, { at: voice.on(6, 'honest ledger') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(noFs, 1, { at: voice.on(6, 'no forward secrecy') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(copies, 1, { at: voice.on(6, 'separate copy') - 0.1, dur: 1.8, ease: ease.linear });
  tl.tween(groups, 1, { at: voice.on(6, 'groups beyond') - 0.1, dur: 0.5, ease: ease.enter });

  // line 7: sealed and wrapped; the verdict
  const l7 = voice.at(7);
  tl.tween(ledgerO, 0, { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(readGlow, 0, { at: l7, dur: 0.4, ease: ease.move });
  tl.tween(geo, { x: 90, w: 640 }, { at: l7, dur: 0.9, ease: ease.move });
  tl.tween(enc1, 1, { at: l7, dur: 0.4, ease: ease.linear });
  tl.tween(fold1, 1, { at: l7 + 0.2, dur: 0.8, ease: ease.linear });
  tl.tween(enc2, 1, { at: voice.on(7, 'wrapped') + 0.1, dur: 0.3, ease: ease.linear });
  tl.tween(fold2, 1, { at: voice.on(7, 'wrapped') + 0.3, dur: 0.8, ease: ease.linear });
  tl.tween(vWords, 1, { at: voice.on(7, 'cipher hides') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vSize, 1, { at: voice.on(7, 'buckets blur') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vSender, 1, { at: voice.on(7, 'wrap hides') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vTime, 1, { at: voice.on(7, 'fuzzed clocks') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vRelays, 1, { at: voice.on(7, 'Relays still see') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vIp, 1, { at: voice.on(7, 'IP address') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, life, geo, cardIn, typed, nameR, titleR, slotPulse, noSig, flash, aliceO, tie, brk, tieO,
    convO, convPos, enc1, fold1, titleS, sigA, signLine, prove, hush,
    otkO, otkPos, enc2, bobO, bobLine, fold2, stamp, otkSig, titleW, gone, goneLabel,
    lensO, lensPos, lensGlow, nAuthor, nOpaque, nRecip, recipHot, nSender, notesO,
    cond, crow, timeGlow, strip, pinR, pinRLabel, pinS, pinW, scatter, windowU, exampleO, linkO, clockO,
    bobCard, k10050, dmRelays, tok1, tok1O, aliceCard, tok2, tok2O, relaysO, cardO, grow,
    bobKeyO, bobKeyPos, readGlow, ledger, noFs, copies, groups, ledgerO,
    vWords, vSize, vSender, vTime, vRelays, vIp,
  };
}
const scene = buildScene();

// ───────────── drawing helpers ─────────────
/** A bare card body, used while a layer shrinks into (or grows out of) the row of the next one. */
function Shell({ r, o, tint }: { r: Rect; o: number; tint: number }) {
  if (o <= 0.01) return null;
  const rx = Math.min(22, r.h / 2);
  return (
    <g opacity={o}>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rx} fill={`url(#${ID}-card)`} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rx} fill={GREEN} opacity={0.16 * tint} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rx} fill="none" stroke={mix('#5b6577', GREEN, tint)} strokeWidth={2} />
    </g>
  );
}

/** A coloured outline around one row of a card. */
function RowGlow({ x, w, cy, color, o, fill = 0.12 }: { x: number; w: number; cy: number; color: string; o: number; fill?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      <rect x={x + 14} y={cy - ROW_H / 2 + 5} width={w - 28} height={ROW_H - 10} rx={12} fill={color} opacity={fill} />
      <rect x={x + 14} y={cy - ROW_H / 2 + 5} width={w - 28} height={ROW_H - 10} rx={12} fill="none" stroke={color} strokeWidth={2.5} />
    </g>
  );
}

/** Scrambled characters drawn over a custom row as it is encrypted. */
function Scramble({ x, cy, n, seed, t, o }: { x: number; cy: number; n: number; seed: number; t: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <text x={x} y={cy + FS * 0.35} fill={GREEN} fontSize={FS} fontFamily={MONO} opacity={o}>
      {glyphs(seed, n, t)}
    </text>
  );
}

const rowsOf = (u: number) => 1 - span(u, 0, 0.3); // an inner card's rows fade first
const shrinkOf = (u: number) => smooth(span(u, 0.25, 1)); // then its body shrinks into the next card's content row
const outerOf = (u: number) => smooth(span(u, 0.1, 0.45)); // the next card fades in around it
const contentOf = (u: number) => span(u, 0.85, 1); // and its content row takes over the scrambled body
const stripOf = (f: { x: number; w: number }): Rect => ({ x: f.x + LABEL_W - 8, y: rowY(3) - 21, w: f.w - LABEL_W - 60, h: 42 });

function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life) * voice.duration;
  const geo = s.get(scene.geo);
  const cardIn = s.get(scene.cardIn);
  const typed = s.get(scene.typed);
  const nameR = s.get(scene.nameR);
  const titleR = s.get(scene.titleR);
  const slotPulse = s.get(scene.slotPulse);
  const noSig = s.get(scene.noSig);
  const flash = s.get(scene.flash);
  const aliceO = s.get(scene.aliceO);
  const tie = s.get(scene.tie);
  const brk = s.get(scene.brk);
  const tieO = s.get(scene.tieO);
  const convO = s.get(scene.convO);
  const convPos = s.get(scene.convPos);
  const enc1 = s.get(scene.enc1);
  const fold1 = s.get(scene.fold1);
  const titleS = s.get(scene.titleS);
  const sigA = s.get(scene.sigA);
  const signLine = s.get(scene.signLine);
  const prove = s.get(scene.prove);
  const hush = s.get(scene.hush);
  const otkO = s.get(scene.otkO);
  const otkPos = s.get(scene.otkPos);
  const enc2 = s.get(scene.enc2);
  const bobO = s.get(scene.bobO);
  const bobLine = s.get(scene.bobLine);
  const fold2 = s.get(scene.fold2);
  const stamp = s.get(scene.stamp);
  const otkSig = s.get(scene.otkSig);
  const titleW = s.get(scene.titleW);
  const gone = s.get(scene.gone);
  const goneLabel = s.get(scene.goneLabel);
  const lensO = s.get(scene.lensO);
  const lensPos = s.get(scene.lensPos);
  const lensGlow = s.get(scene.lensGlow);
  const notesO = s.get(scene.notesO);
  const nAuthor = s.get(scene.nAuthor) * notesO;
  const nOpaque = s.get(scene.nOpaque) * notesO;
  const nRecip = s.get(scene.nRecip) * notesO;
  const recipHot = s.get(scene.recipHot);
  const nSender = s.get(scene.nSender) * notesO;
  const cond = smooth(s.get(scene.cond));
  const crow = smooth(s.get(scene.crow));
  const timeGlow = s.get(scene.timeGlow);
  const clockO = s.get(scene.clockO);
  const strip = s.get(scene.strip) * clockO;
  const pinR = s.get(scene.pinR) * clockO;
  const pinS = s.get(scene.pinS) * clockO;
  const pinRLabel = s.get(scene.pinRLabel);
  const pinW = s.get(scene.pinW) * clockO;
  const scatter = s.get(scene.scatter);
  const windowU = s.get(scene.windowU);
  const exampleO = s.get(scene.exampleO) * clockO;
  const linkO = s.get(scene.linkO) * clockO;
  const relaysO = s.get(scene.relaysO);
  const bobCard = s.get(scene.bobCard) * relaysO;
  const k10050 = s.get(scene.k10050);
  const dmRelays = s.get(scene.dmRelays);
  const tok1 = s.get(scene.tok1);
  const tok1O = s.get(scene.tok1O);
  const aliceCard = s.get(scene.aliceCard) * relaysO;
  const tok2 = s.get(scene.tok2);
  const tok2O = s.get(scene.tok2O);
  const cardO = s.get(scene.cardO);
  const grow = s.get(scene.grow);
  const bobKeyO = s.get(scene.bobKeyO);
  const bobKeyPos = s.get(scene.bobKeyPos);
  const readGlow = s.get(scene.readGlow);
  const ledgerO = s.get(scene.ledgerO);
  const ledger = s.get(scene.ledger) * ledgerO;
  const noFs = s.get(scene.noFs);
  const copies = s.get(scene.copies);
  const groups = s.get(scene.groups);
  const vWords = s.get(scene.vWords);
  const vSize = s.get(scene.vSize);
  const vSender = s.get(scene.vSender);
  const vTime = s.get(scene.vTime);
  const vRelays = s.get(scene.vRelays);
  const vIp = s.get(scene.vIp);

  // the three nested frames: the wrap is widest, the seal sits inside it, the rumor inside that
  const FW = { x: geo.x, w: geo.w };
  const FSL = { x: geo.x + 24, w: geo.w - 48 };
  const FR = { x: geo.x + 50, w: geo.w - 100 };
  const sheen = (t * 0.16) % 1.6 - 0.3;

  // ── rumor rows ──
  const e1 = (i: number) => stag(enc1, i, 5);
  const shown = MESSAGE.slice(0, Math.floor(typed));
  const rumorRows: CardRow[] = [
    { label: 'pubkey', value: ALICE_KEY, locked: e1(0), seed: 101 },
    { label: 'tags', value: BOB_TAG, locked: e1(1), seed: 102 },
    { label: 'created_at', value: String(TRUE_TS), locked: e1(2), seed: 103 },
    { label: 'content', value: shown || ' ', locked: e1(3), n: MESSAGE.length, seed: 104 },
    {
      label: 'sig',
      value: '',
      empty: (0.55 + 0.45 * slotPulse * (0.6 + 0.4 * Math.sin(t * 3.2))) * (1 - e1(4)),
      hot: flash,
      custom: (vx, cy) => (
        <g>
          <text x={vx + 10} y={cy + 8} fill={GREY} fontSize={24} fontFamily={UI} opacity={noSig * (1 - e1(4))}>
            no signature
          </text>
          <Scramble x={vx} cy={cy} n={12} seed={105} t={t} o={e1(4)} />
        </g>
      ),
    },
  ];

  // ── seal rows ──
  const e2 = (i: number) => stag(enc2, i, 5);
  const sealContent = contentOf(fold1);
  const sealRows: CardRow[] = [
    { label: 'pubkey', value: ALICE_KEY, color: ALICE, locked: e2(0), seed: 201, dim: hush * (1 - prove) },
    {
      label: 'tags',
      value: '',
      empty: 1 - e2(1),
      dim: hush,
      custom: (vx, cy) => (
        <g>
          <text x={vx + 10} y={cy + 8} fill={DIM} fontSize={24} fontFamily={UI} opacity={1 - e2(1)}>
            empty
          </text>
          <Scramble x={vx} cy={cy} n={12} seed={202} t={t} o={e2(1)} />
        </g>
      ),
    },
    { label: 'created_at', value: String(SEAL_TS), locked: e2(2), seed: 203, dim: hush },
    {
      label: 'content',
      value: '',
      lock: sealContent,
      custom: (vx, cy) => <Scramble x={vx} cy={cy} n={15} seed={204} t={t} o={sealContent} />,
    },
    {
      label: 'sig',
      value: '',
      empty: (1 - sigA) * (1 - e2(4)),
      custom: (vx, cy) => (
        <g>
          <g opacity={sigA * (1 - e2(4))}>
            <Tick x={vx + 14} y={cy} s={0.8} color={ALICE} u={sigA} />
            <text x={vx + 40} y={cy + 9} fill={ALICE} fontSize={26} fontWeight={650} fontFamily={UI}>
              signed by Alice
            </text>
          </g>
          <Scramble x={vx} cy={cy} n={12} seed={205} t={t} o={e2(4)} />
        </g>
      ),
    },
  ];

  // ── wrap rows (they fold down to a single row while the clocks are shown) ──
  const wrapContent = contentOf(fold2);
  const keep = 1 - cond;
  const wrapRows: CardRow[] = [
    { label: 'pubkey', value: '5c3e…a1f0', color: VIOLET, o: keep, pos: 0 },
    { label: 'tags', value: BOB_TAG, color: BOB, hot: Math.min(1, recipHot + vRelays), o: 1 - cond * (1 - crow), pos: keep },
    { label: 'created_at', value: String(WRAP_TS), o: 1 - cond * crow, pos: 2 * keep },
    {
      label: 'content',
      value: '',
      lock: wrapContent * keep,
      o: keep,
      pos: 3 * keep,
      custom: (vx, cy) => <Scramble x={vx} cy={cy} n={15} seed={304} t={t} o={wrapContent} />,
    },
    {
      label: 'sig',
      value: '',
      empty: 1 - otkSig,
      o: keep,
      pos: 4 * keep,
      custom: (vx, cy) => (
        <text x={vx + 4} y={cy + 9} fill={VIOLET} fontSize={26} fontWeight={650} fontFamily={UI} opacity={otkSig}>
          signed by the one-time key
        </text>
      ),
    },
  ];
  const wrapSlots = lerp(5, 1, cond);
  const wrapH = HEAD + wrapSlots * ROW_H + 16;

  // ── layer visibility ──
  const rumorO = cardIn * rowsOf(fold1);
  const sealO = outerOf(fold1) * rowsOf(fold2);
  const wrapO = outerOf(fold2) * cardO;
  const nameRumor = nameR * cardIn * (1 - span(fold1, 0.2, 0.5));
  const nameSeal = span(fold1, 0.4, 0.8) * (1 - span(fold2, 0.2, 0.5));
  const nameWrap = span(fold2, 0.4, 0.8) * cardO;

  const head = (f: { x: number; w: number }, title: string, titleO: number): ReactNode => (
    <Label x={f.x + 28} y={GY + 41} text={title} color={DIM} fs={24} o={titleO} weight={650} />
  );

  // ── tokens: copies of the wrap flying to each person's relays ──
  const condRect: Rect = { x: geo.x, y: GY, w: geo.w, h: wrapH };
  const t1Rect = lerpRect(lerpRect(condRect, tokenLand(BOB_RC), smooth(tok1)), { x: 330, y: GY, w: 700, h: H5 }, smooth(grow));
  const t2Rect = lerpRect(condRect, tokenLand(ALICE_RC), smooth(tok2));

  const token = (r: Rect, o: number, who: string, color: string, key: string, textO: number) => {
    if (o <= 0.01) return null;
    return (
      <g opacity={o}>
        <rect x={r.x + 5} y={r.y + 8} width={r.w} height={r.h} rx={18} fill="#000000" opacity={0.3} />
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={18} fill={`url(#${ID}-card)`} />
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={18} fill="none" stroke={VIOLET} strokeWidth={2.5} strokeOpacity={0.8} />
        <g opacity={textO}>
          <text x={r.x + 22} y={r.y + 40} fontSize={26} fontWeight={650} fontFamily={UI}>
            <tspan fill={INK}>gift wrap → </tspan>
            <tspan fill={color}>{who}</tspan>
          </text>
          <text x={r.x + 22} y={r.y + 76} fill={VIOLET} fontSize={22} fontFamily={UI}>
            {key}
          </text>
        </g>
      </g>
    );
  };

  const relayCard = (rc: typeof BOB_RC, o: number, color: string, header: string, headerO: number, sub: string, subO: number, glint: number) => {
    if (o <= 0.01) return null;
    const cyl = (cx: number) => (
      <g key={cx}>
        <rect x={cx - 40} y={rc.y + 110} width={80} height={24} fill="#1b2230" stroke={GREY} strokeWidth={2} />
        <ellipse cx={cx} cy={rc.y + 134} rx={40} ry={9} fill="#1b2230" stroke={GREY} strokeWidth={2} />
        <ellipse cx={cx} cy={rc.y + 110} rx={40} ry={9} fill="#273044" stroke={GREY} strokeWidth={2} />
        <circle cx={cx + 24} cy={rc.y + 124} r={4} fill={GREEN} opacity={0.4 + 0.6 * glint} />
      </g>
    );
    return (
      <g opacity={o}>
        <rect x={rc.x} y={rc.y} width={rc.w} height={rc.h} rx={22} fill="#121722" stroke="#3a4456" strokeWidth={2} />
        <circle cx={rc.x + 32} cy={rc.y + 40} r={12} fill={color} />
        <Label x={rc.x + 56} y={rc.y + 50} text={header} color={INK} fs={28} o={headerO} weight={700} />
        <Label x={rc.x + 24} y={rc.y + 88} text={sub} color={DIM} fs={22} o={subO} weight={500} />
        <g opacity={subO}>
          {cyl(rc.x + 95)}
          {cyl(rc.x + rc.w - 95)}
        </g>
      </g>
    );
  };

  // ── clock pins ──
  const sealX = ST.x1 - SEAL_H * PX_H * smooth(scatter);
  const wrapX = ST.x1 - WRAP_H * PX_H * smooth(scatter);
  const settled = span(scatter, 0.85, 1);
  const bob = (k: number) => Math.sin(t * 1.4 + k) * 3;

  // the verdict, row by row
  const VX = 770;
  const verdict = (y: number, o: number, color: string, a: string, b: string) => {
    if (o <= 0.01) return null;
    return (
      <g opacity={o}>
        <circle cx={VX} cy={y - 9} r={8} fill={color} />
        <text x={VX + 22} y={y} fontSize={30} fontWeight={650} fontFamily={UI}>
          <tspan fill={INK}>{a}</tspan>
          <tspan fill={color}>{b}</tspan>
        </text>
      </g>
    );
  };

  const keyX = 190;
  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-sheen`} x1={sheen} y1="0" x2={sheen + 0.3} y2="0.3">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* ───── the clock strip (line 4) ───── */}
      {strip > 0.01 && (
        <g>
          {windowU > 0.01 && (
            <g opacity={clockO}>
              <rect
                x={ST.x1 - (ST.x1 - ST.x0) * smooth(windowU)}
                y={ST.y - 22}
                width={(ST.x1 - ST.x0) * smooth(windowU)}
                height={44}
                rx={10}
                fill={BLUR}
                opacity={0.13 + 0.04 * Math.sin(t * 2)}
              />
              <rect x={ST.x1 - (ST.x1 - ST.x0) * smooth(windowU)} y={ST.y - 22} width={(ST.x1 - ST.x0) * smooth(windowU)} height={44} rx={10} fill="none" stroke={BLUR} strokeWidth={2} strokeDasharray="7 6" opacity={0.7} />
              <Label x={ST.x0 + 6} y={ST.y - 38} text="up to 2 days earlier" color={BLUR} fs={28} o={span(windowU, 0.5, 1)} />
            </g>
          )}
          <rect x={ST.x1 - (ST.x1 - ST.x0) * smooth(strip)} y={ST.y - 22} width={(ST.x1 - ST.x0) * smooth(strip)} height={44} rx={10} fill="#ffffff" opacity={0.05} stroke="#3a4456" strokeWidth={2} />
          <line x1={ST.x1} y1={ST.y} x2={ST.x1 - (ST.x1 - ST.x0 + 40) * smooth(strip)} y2={ST.y} stroke={DIM} strokeWidth={3} strokeLinecap="round" opacity={clockO} />
          {Array.from({ length: 9 }, (_, i) => {
            const x = ST.x1 - i * 6 * PX_H;
            if (ST.x1 - x > (ST.x1 - ST.x0) * smooth(strip) + 1) return null;
            return <line key={i} x1={x} y1={ST.y - (i % 4 === 0 ? 12 : 6)} x2={x} y2={ST.y + (i % 4 === 0 ? 12 : 6)} stroke={DIM} strokeWidth={2} opacity={clockO} />;
          })}
          {/* rumor pin: the true time */}
          {pinR > 0.01 && (
            <g opacity={pinR}>
              <line x1={ST.x1} y1={ST.y} x2={ST.x1} y2={ST.y - 70 * pinR} stroke={INK} strokeWidth={3} />
              <circle cx={ST.x1} cy={ST.y - 70 * pinR} r={9} fill={INK} />
              <Halo id={ID} name="white" x={ST.x1} y={ST.y - 70} r={40} o={0.6 + 0.3 * Math.sin(t * 2.4)} />
              <Label x={ST.x1 + 20} y={ST.y - 118} text="rumor: the true time" color={INK} fs={28} anchor="end" o={pinRLabel} />
              <Label x={ST.x1 + 20} y={ST.y - 84} text="Tue 23:09" color={INK} fs={26} anchor="end" weight={500} o={pinRLabel} />
            </g>
          )}
          {/* seal and wrap pins slide into the past */}
          {pinS > 0.01 && (
            <g opacity={pinS} transform={`translate(0,${bob(0) * settled})`}>
              <line x1={sealX} y1={ST.y} x2={sealX} y2={ST.y + 52 * pinS} stroke={ALICE} strokeWidth={3} />
              <circle cx={sealX} cy={ST.y + 52 * pinS} r={9} fill={ALICE} />
              <Label x={sealX} y={ST.y + 94} text={`seal: −${SEAL_H} h`} color={ALICE} fs={28} anchor="middle" o={settled} />
            </g>
          )}
          {pinW > 0.01 && (
            <g opacity={pinW} transform={`translate(0,${bob(2) * settled})`}>
              <line x1={wrapX} y1={ST.y} x2={wrapX} y2={ST.y + 52 * pinW} stroke={VIOLET} strokeWidth={3} />
              <circle cx={wrapX} cy={ST.y + 52 * pinW} r={9} fill={VIOLET} />
              <Label x={wrapX} y={ST.y + 94} text={`wrap: −${WRAP_H} h`} color={VIOLET} fs={28} anchor="middle" o={settled} />
            </g>
          )}
          <Label x={700} y={ST.y + 94} text="an example" color={DIM} fs={24} anchor="middle" o={exampleO} weight={500} />
          {linkO > 0.01 && (
            <line x1={geo.x + LABEL_W + 80} y1={GY + wrapH - 4} x2={wrapX} y2={ST.y - 4} stroke={VIOLET} strokeWidth={2} strokeDasharray="4 6" opacity={0.7 * linkO} />
          )}
        </g>
      )}

      {/* ───── relay cards and copies (line 5) ───── */}
      {relayCard(BOB_RC, bobCard, BOB, 'kind 10050', k10050, 'DM relays: 1–3 is best', dmRelays, span(tok1, 0.9, 1) * (0.5 + 0.5 * Math.sin(t * 5)))}
      {relayCard(ALICE_RC, aliceCard, ALICE, 'kind 10050', 1, "Alice's own DM relays", 1, span(tok2, 0.9, 1) * (0.5 + 0.5 * Math.sin(t * 5)))}

      {/* ───── Alice, and the tie that cannot be made ───── */}
      <Person id={ID} x={150} y={rowY(4)} name="Alice" color={ALICE} o={aliceO} label="above" r={18} />
      {tie > 0.01 && tieO > 0.01 && (
        <g opacity={tieO}>
          {(() => {
            const x0 = 172;
            const x1 = FR.x - 4;
            const mid = (x0 + x1) / 2;
            const gap = 26 * smooth(brk);
            const xEnd = lerp(x0, x1, tie);
            return (
              <g>
                <line x1={x0} y1={rowY(4)} x2={Math.min(xEnd, mid - gap)} y2={rowY(4) + 6 * brk} stroke={ALICE} strokeWidth={3} strokeDasharray="8 7" />
                {xEnd > mid + gap && <line x1={mid + gap} y1={rowY(4) - 6 * brk} x2={xEnd} y2={rowY(4)} stroke={ALICE} strokeWidth={3} strokeDasharray="8 7" />}
                <Cross x={mid} y={rowY(4)} s={0.8} u={brk} />
                <Label x={mid} y={rowY(4) + 60} text="cannot be verified" color={RED} fs={24} anchor="middle" o={brk} />
              </g>
            );
          })()}
        </g>
      )}
      {signLine > 0.01 && (
        <line x1={170} y1={rowY(4)} x2={lerp(170, FSL.x + 14, signLine)} y2={rowY(4)} stroke={ALICE} strokeWidth={4} strokeLinecap="round" opacity={aliceO} />
      )}

      {/* ───── the layered card ───── */}
      {/* outermost: the gift wrap */}
      {fold2 > 0.01 && wrapO > 0.01 && (
        <g>
          <EventCard id={ID} x={FW.x} y={GY} w={FW.w} rows={wrapRows} t={t} rowH={ROW_H} head={HEAD} fs={FS} labelW={LABEL_W} o={wrapO} slots={wrapSlots} rim={VIOLET} rimGlow={0.3} />
          <rect x={FW.x} y={GY} width={FW.w} height={wrapH} rx={22} fill="none" stroke={`url(#${ID}-sheen)`} strokeWidth={2.5} opacity={0.6 * wrapO} />
          <g opacity={wrapO}>
            {head(FW, 'kind 1059 · signed by a one-time key', titleW)}
            <RowGlow x={FW.x} w={FW.w} cy={rowY(2 * keep)} color={BLUR} o={timeGlow * (0.75 + 0.25 * Math.sin(t * 3))} />
            <RowGlow x={FW.x} w={FW.w} cy={rowY(4 * keep)} color={VIOLET} o={stamp * (1 - gone) * 0.85} fill={0.08} />
            <RowGlow x={FW.x} w={FW.w} cy={rowY(0)} color={VIOLET} o={stamp * (1 - gone) * 0.5} fill={0.06} />
            {/* the verdict glows */}
            <RowGlow x={FW.x} w={FW.w} cy={rowY(3)} color={GREEN} o={vWords} fill={0.07} />
            {vSize > 0.01 && (
              <g opacity={vSize}>
                <rect x={FW.x + FW.w - 150} y={rowY(3) - 14} width={86 * smooth(vSize)} height={28} rx={6} fill={BLUR} opacity={0.32 + 0.12 * Math.sin(t * 2.5)} />
              </g>
            )}
            <RowGlow x={FW.x} w={FW.w} cy={rowY(0)} color={GREEN} o={vSender} fill={0.07} />
            <RowGlow x={FW.x} w={FW.w} cy={rowY(2)} color={BLUR} o={vTime} fill={0.07} />
          </g>
        </g>
      )}
      {/* the wrap's big name sits above whichever card is outermost */}
      <Label x={FW.x + 6} y={GY - 22} text="gift wrap" color={VIOLET} fs={34} o={nameWrap} weight={700} />

      {/* middle: the seal */}
      {fold1 > 0.01 && fold2 < 0.99 && (
        <g>
          {fold2 > 0.01 && (
            <Shell r={lerpRect({ x: FSL.x, y: GY, w: FSL.w, h: H5 }, stripOf(FW), shrinkOf(fold2))} o={outerOf(fold1) * (1 - span(fold2, 0.9, 1))} tint={enc2} />
          )}
          {sealO > 0.01 && (
            <g>
              <EventCard id={ID} x={FSL.x} y={GY} w={FSL.w} rows={sealRows} t={t} rowH={ROW_H} head={HEAD} fs={FS} labelW={LABEL_W} o={sealO} rim={ALICE} rimGlow={0.2} />
              <rect x={FSL.x} y={GY} width={FSL.w} height={H5} rx={22} fill="none" stroke={`url(#${ID}-sheen)`} strokeWidth={2.5} opacity={0.6 * sealO} />
              <g opacity={sealO}>
                {head(FSL, 'kind 13 · signed by the author', titleS)}
                <RowGlow x={FSL.x} w={FSL.w} cy={rowY(0)} color={ALICE} o={prove * (1 - e2(0))} fill={0.08} />
                <RowGlow x={FSL.x} w={FSL.w} cy={rowY(4)} color={ALICE} o={Math.max(prove, 0.5 * sigA) * (1 - e2(4))} fill={0.08} />
                <RowGlow x={FSL.x} w={FSL.w} cy={rowY(3)} color={GREEN} o={hush * (0.7 + 0.3 * Math.sin(t * 3))} fill={0.06} />
              </g>
            </g>
          )}
        </g>
      )}
      <Label x={FSL.x + 6} y={GY - 22} text="seal" color={ALICE} fs={34} o={nameSeal} weight={700} />

      {/* innermost: the rumor */}
      {fold1 < 0.99 && cardIn > 0.01 && (
        <g>
          {fold1 > 0.01 && <Shell r={lerpRect({ x: FR.x, y: GY, w: FR.w, h: H5 }, stripOf(FSL), shrinkOf(fold1))} o={1 - span(fold1, 0.9, 1)} tint={enc1} />}
          {rumorO > 0.01 && (
            <g>
              <EventCard id={ID} x={FR.x} y={GY} w={FR.w} rows={rumorRows} t={t} rowH={ROW_H} head={HEAD} fs={FS} labelW={LABEL_W} o={rumorO} />
              <rect x={FR.x} y={GY} width={FR.w} height={H5} rx={22} fill="none" stroke={`url(#${ID}-sheen)`} strokeWidth={2.5} opacity={0.6 * rumorO} />
              <g opacity={rumorO}>
                {head(FR, 'kind 14 · chat message', titleR)}
                <RowGlow x={FR.x} w={FR.w} cy={rowY(3)} color={INK} o={readGlow * (1 - e1(3))} fill={0.08} />
                {readGlow > 0.01 && <Halo id={ID} name="white" x={FR.x + LABEL_W + 100} y={rowY(3)} r={150} o={readGlow * 0.6} />}
              </g>
            </g>
          )}
        </g>
      )}
      <Label x={FR.x + 6} y={GY - 22} text="rumor" color={INK} fs={34} o={nameRumor} weight={700} />
      <Label x={FR.x + FR.w - 6} y={GY - 22} text="an example" color={DIM} fs={22} anchor="end" o={Math.max(nameRumor, cardIn * (1 - span(fold1, 0, 0.4)))} weight={500} />
      <Label x={FSL.x + FSL.w - 6} y={GY - 22} text="an example" color={DIM} fs={22} anchor="end" o={span(fold1, 0.4, 1) * (1 - span(fold2, 0, 0.4))} weight={500} />
      <Label x={FW.x + FW.w - 6} y={GY - 22} text="an example" color={DIM} fs={22} anchor="end" o={span(fold2, 0.4, 1) * cardO * (1 - cond)} weight={500} />

      {/* ───── keys ───── */}
      <KeyBlock id={ID} x={convPos.x} y={convPos.y} w={292} h={56} fs={25} name="conversation key" bytes="from chapter 2" o={convO} glow={0.6} />
      {otkO > 0.01 && (
        <g opacity={1 - gone}>
          {stamp > 0.01 && (
            <line x1={keyX + 146} y1={rowY(4)} x2={lerp(keyX + 146, FW.x + 14, stamp)} y2={rowY(4)} stroke={VIOLET} strokeWidth={4} strokeLinecap="round" />
          )}
          <g transform={`translate(${otkPos.x},${otkPos.y}) rotate(${gone * -14}) translate(${-otkPos.x},${-otkPos.y})`}>
            <KeyBlock id={ID} x={otkPos.x} y={otkPos.y} w={260} h={56} fs={25} name="one-time key" bytes="brand new" o={otkO} glow={0.5 + 0.4 * Math.sin(t * 4) * (1 - span(t, 34, 35))} crack={gone * 2} />
          </g>
          {gone > 0.01 &&
            Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * Math.PI * 2 + 0.3;
              const d = 40 + 90 * gone;
              return <rect key={i} x={otkPos.x + Math.cos(a) * d - 5} y={otkPos.y + Math.sin(a) * d * 0.45 - 5} width={10} height={10} rx={2} fill={VIOLET} opacity={1 - gone} transform={`rotate(${i * 37 + gone * 200} ${otkPos.x + Math.cos(a) * d} ${otkPos.y + Math.sin(a) * d * 0.45})`} />;
            })}
        </g>
      )}
      <Label x={keyX} y={rowY(4) + 60} text="signs once, then gone" color={VIOLET} fs={26} anchor="middle" o={goneLabel} />
      {bobKeyO > 0.01 && (
        <line x1={bobKeyPos.x + 115} y1={bobKeyPos.y} x2={geo.x + 50} y2={bobKeyPos.y} stroke={BOB} strokeWidth={4} strokeLinecap="round" opacity={bobKeyO * (0.6 + 0.4 * Math.sin(t * 6))} />
      )}
      <KeyBlock id={ID} x={bobKeyPos.x} y={bobKeyPos.y} w={230} h={56} fs={26} name="Bob's key" o={bobKeyO} color={BOB} glow={0.5} />

      {/* Bob, the recipient of the wrap */}
      {bobLine > 0.01 && (
        <line x1={FW.x + FW.w + 6} y1={300} x2={lerp(FW.x + FW.w + 6, 1128, bobLine)} y2={300} stroke={BOB} strokeWidth={3} strokeDasharray="6 6" opacity={bobO} />
      )}
      <Person id={ID} x={1150} y={300} name="Bob" color={BOB} o={bobO} r={20} />

      {/* ───── tokens ───── */}
      {token(t2Rect, tok2O * relaysO, 'Alice', ALICE, 'one-time key 9a71…', span(tok2, 0.35, 0.6))}
      {token(t1Rect, tok1O, 'Bob', BOB, 'one-time key 5c3e…', Math.min(span(tok1, 0.35, 0.6), 1 - span(grow, 0, 0.4)))}

      {/* ───── the eavesdropper reads the outside (line 3) ───── */}
      <Lens id={ID} x={lensPos.x} y={lensPos.y} r={50} glow={lensGlow} o={lensO} />
      <Label x={770} y={rowY(0) + 9} text="belongs to no one you know" color={VIOLET} fs={26} o={nAuthor} />
      <Label x={770} y={rowY(3) + 9} text="opaque" color={GREEN} fs={28} o={nOpaque} />
      {nRecip > 0.01 && (
        <g opacity={nRecip}>
          <circle cx={784} cy={rowY(1)} r={12} fill={BOB} />
          <Label x={808} y={rowY(1) + 9} text="the one tag routing needs" color={RED} fs={26} />
        </g>
      )}
      {nSender > 0.01 && (
        <g opacity={nSender}>
          <circle cx={786} cy={rowY(4) + 58} r={14} fill={ALICE} opacity={0.35} />
          <Cross x={786} y={rowY(4) + 58} s={0.75} u={nSender} />
          <Label x={814} y={rowY(4) + 67} text="sender: not named" color={INK} fs={26} />
        </g>
      )}

      {/* ───── the honest ledger (line 6) ───── */}
      {ledger > 0.01 && (
        <g opacity={ledger} transform={`translate(${(1 - smooth(ledger)) * 60},0)`}>
          <rect x={720} y={140} width={500} height={250} rx={22} fill="#121722" stroke="#3a4456" strokeWidth={2} />
          <Label x={748} y={184} text="the honest ledger" color={DIM} fs={24} weight={650} />
          <g opacity={noFs}>
            <Cross x={766} y={236} s={0.8} u={noFs} />
            <Label x={796} y={246} text="no forward secrecy" color={RED} fs={30} />
          </g>
          <g opacity={groups}>
            <Cross x={766} y={302} s={0.8} u={groups} />
            <Label x={796} y={312} text="more than 10 people:" color={RED} fs={28} />
            <Label x={796} y={350} text="another scheme" color={RED} fs={28} />
          </g>
          {/* one copy per member: the eleventh and twelfth copies are past the limit */}
          {Array.from({ length: 12 }, (_, i) => {
            const u = stag(copies, i, 12, 0.5);
            if (u <= 0.01) return null;
            const over = i >= 10;
            return (
              <rect
                key={i}
                x={732 + i * 40}
                y={420 - (1 - smooth(u)) * 16}
                width={30}
                height={22}
                rx={4}
                fill={over ? mix(VIOLET, RED, groups) : VIOLET}
                opacity={0.75 * u}
              />
            );
          })}
        </g>
      )}

      {/* ───── the verdict (line 7) ───── */}
      {verdict(rowY(0) + 10, vWords, GREEN, 'words: ', 'hidden')}
      {verdict(rowY(1) + 10, vSize, BLUR, 'size: ', 'blurred')}
      {verdict(rowY(2) + 10, vSender, GREEN, 'sender: ', 'hidden')}
      {verdict(rowY(3) + 10, vTime, BLUR, 'time: ', 'blurred')}
      {vRelays > 0.01 && (
        <g opacity={vRelays}>
          <line x1={VX - 8} y1={rowY(4) - 18} x2={1180} y2={rowY(4) - 18} stroke="#3a4456" strokeWidth={2} />
          <text x={VX - 8} y={rowY(4) + 26} fontSize={28} fontWeight={650} fontFamily={UI}>
            <tspan fill={RED}>relays still see: </tspan>
          </text>
          <text x={VX - 8} y={rowY(4) + 64} fontSize={28} fontWeight={650} fontFamily={UI}>
            <tspan fill={RED}>recipient</tspan>
            <tspan fill={RED} opacity={vIp}>, IP address</tspan>
          </text>
        </g>
      )}
    </g>
  );
}

export { Render };
export const vizScene = () => scene;

export function Chapter5() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(st) => <Render s={st} />}
      </Player>
    </div>
  );
}
