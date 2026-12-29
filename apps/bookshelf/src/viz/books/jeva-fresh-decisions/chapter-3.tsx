// Jeva: Fresh Decisions, chapter 3: one option bank of memory rows (vector · key · value) is filled through the
// encoder, found again by the set cache and the option cache, cleared, bounded, stretched, and reused —
// while every request is still encoded and decided fresh.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  CastDefs,
  DIM,
  EncoderGate,
  INK,
  Label,
  MemoryRow,
  OPT,
  OptionDisc,
  REQ,
  ReqArrow,
  SOFT,
  THRESH,
  TextSlip,
  bump,
  cellX,
  clamp01,
  lerp,
  smooth,
  stag,
  textWidth,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'jeva-fresh-decisions-3';
const GREEN = '#3ce08f';

// ── layout ──
const GATE_X = 330;
const GATE_Y = 84;
const GATE_H = 360;
const BX = 420; // memory rows start
const FRAME = { x: 400, y: 144, w: 404, h: 346 };
const ROW0 = 170;
const PITCH = 76;
const CW = 96;
const CH = 58;
const rowY = (slot: number, pitch = PITCH) => ROW0 + slot * pitch;
const discX = BX + CH * 0.42;
const SLIP_X = 54;
const STRIP_Y = 100;
const stripX = (i: number) => 960 + i * 70;
const SHELF_X = 900;
const chipY = (i: number) => 240 + i * 56;
const LETTERS = ['A', 'B', 'C', 'D'] as const;
type Letter = (typeof LETTERS)[number];

// dust for the cleared bank
const dustRand = mulberry32(3131);
const DUST = LETTERS.map(() =>
  Array.from({ length: 22 }, () => ({ x: dustRand() * 360, y: dustRand() * CH, vx: (dustRand() - 0.3) * 120, vy: 40 + dustRand() * 160, r: 1.2 + dustRand() * 2.2 })),
);
// extra option rows for "more options"
const EXTRA = 5;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const L = voice.on.bind(voice);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: 0, dur: 0.9, ease: ease.draw });
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: 0.2, dur: 0.6, ease: ease.enter });

  // per-letter state
  const vis = {} as Record<Letter, ChannelRef<number>>;
  const slot = {} as Record<Letter, ChannelRef<number>>;
  const green = {} as Record<Letter, ChannelRef<number>>;
  LETTERS.forEach((Lt, i) => {
    vis[Lt] = tl.channel(`vis${Lt}`, 0);
    slot[Lt] = tl.channel(`slot${Lt}`, i);
    green[Lt] = tl.channel(`green${Lt}`, 0);
  });
  const ghostSlots = tl.channel('ghostSlots', 0); // empty slots A, B, C
  const pre = tl.channel('pre', 1); // the full bank of line 0
  (['A', 'B', 'C'] as Letter[]).forEach((Lt, i) => {
    tl.tween(vis[Lt], 1, { at: 0.3 + i * 0.12, dur: 0.6, ease: ease.enter });
    tl.tween(vis[Lt], 0, { at: L(1, 'empty') + i * 0.1, dur: 0.5, ease: ease.move });
  });
  tl.set(pre, 0, L(1, 'empty') + 0.7);
  tl.tween(ghostSlots, 1, { at: L(1, 'empty'), dur: 0.5, ease: ease.enter });

  // line 0 — different questions, same options
  const cards0 = tl.channel('cards0', 0);
  tl.tween(cards0, 1, { at: L(0, 'different') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cards0, 0, { at: voice.at(1) + 0.05, dur: 0.4, ease: ease.move });
  const sameLab = tl.channel('sameLab', 0);
  tl.tween(sameLab, 1, { at: L(0, 'same options'), dur: 0.5, ease: ease.enter });
  tl.tween(sameLab, 0, { at: voice.at(1) + 1.0, dur: 0.5, ease: ease.move });
  const freshLab = tl.channel('freshLab', 0);
  tl.tween(freshLab, 1, { at: L(0, 'fresh'), dur: 0.5, ease: ease.enter });
  tl.tween(freshLab, 0, { at: voice.at(1) + 1.2, dur: 0.5, ease: ease.move });
  const freshPulse = tl.channel('freshPulse', 0);
  tl.tween(freshPulse, 1, { at: L(0, 'fresh'), dur: 1.2, ease: ease.linear });

  // line 1 — an empty bank, three options through the encoder
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: L(1, 'empty'), dur: 0.5, ease: ease.enter });
  const emptyLab = tl.channel('emptyLab', 0);
  tl.tween(emptyLab, 1, { at: L(1, 'empty'), dur: 0.4, ease: ease.enter });
  tl.tween(emptyLab, 0, { at: L(1, 'All') + 0.6, dur: 0.4, ease: ease.move });
  const slips = tl.channel('slips', 0);
  tl.tween(slips, 1, { at: L(1, 'three') - 0.1, dur: 0.7, ease: ease.enter });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: L(1, 'All'), dur: 2.2, ease: ease.linear });
  const vecIn = tl.channel('vecIn', 0);
  tl.tween(vecIn, 1, { at: L(1, 'vectors') - 0.1, dur: 0.6, ease: ease.enter });
  const kvIn = tl.channel('kvIn', 0);
  tl.tween(kvIn, 1, { at: L(1, 'layer'), dur: 0.7, ease: ease.enter });
  const lockIn = tl.channel('lockIn', 0);
  tl.tween(lockIn, 1, { at: L(1, 'stored'), dur: 0.4, ease: ease.pop });
  const headers = tl.channel('headers', 0);
  tl.tween(headers, 1, { at: L(1, 'vectors') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(headers, 0, { at: voice.at(3) + 0.4, dur: 0.4, ease: ease.move });
  const count = tl.channel('count', 0); // the counter's value
  const countVis = tl.channel('countVis', 0);
  tl.tween(countVis, 1, { at: L(1, 'All'), dur: 0.4, ease: ease.enter });
  [0, 1, 2].forEach((i) => tl.set(count, i + 1, L(1, 'All') + 0.45 + i * 0.7));
  const ghostOff = L(1, 'All') + 0.6;
  tl.tween(ghostSlots, 0, { at: ghostOff + 1.4, dur: 0.6, ease: ease.move });
  ['A', 'B', 'C'].forEach((Lt, i) => tl.tween(vis[Lt as Letter], 1, { at: L(1, 'All') + 0.55 + i * 0.7, dur: 0.6, ease: ease.enter }));

  // line 2 — two caches
  const shelf = tl.channel('shelf', 0);
  tl.tween(shelf, 1, { at: L(2, 'One cache'), dur: 0.6, ease: ease.enter });
  const chip0 = tl.channel('chip0', 0);
  tl.tween(chip0, 1, { at: L(2, 'assembled'), dur: 0.5, ease: ease.pop });
  const chipOrder = tl.channel('chipOrder', 0);
  tl.tween(chipOrder, 1, { at: L(2, 'options in order'), dur: 1.0, ease: ease.linear });
  const listLab = tl.channel('listLab', 0);
  tl.tween(listLab, 1, { at: L(2, 'in order'), dur: 0.4, ease: ease.enter });
  tl.tween(listLab, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  const cacheName = tl.channel('cacheName', 0);
  tl.tween(cacheName, 1, { at: L(2, 'other'), dur: 0.5, ease: ease.move });
  const fV = tl.channel('fV', 0);
  tl.tween(fV, 1, { at: L(2, 'vector'), dur: 0.9, ease: ease.linear });
  const fK = tl.channel('fK', 0);
  tl.tween(fK, 1, { at: L(2, 'keys'), dur: 0.9, ease: ease.linear });
  const fVal = tl.channel('fVal', 0);
  tl.tween(fVal, 1, { at: L(2, 'values'), dur: 0.9, ease: ease.linear });
  const hybrid = tl.channel('hybrid', 0);
  tl.tween(hybrid, 1, { at: L(2, 'Together'), dur: 0.8, ease: ease.draw });
  tl.tween(hybrid, 0, { at: voice.at(3) + 1.2, dur: 0.5, ease: ease.move });

  // line 3 — the same list hits the set cache; the request is still encoded and decided
  const card2 = tl.channel('card2', 0);
  tl.tween(card2, 1, { at: L(3, 'A new') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(card2, 0, { at: L(4, 'replace') - 0.2, dur: 0.4, ease: ease.move });
  const hit = tl.channel('hit', 0);
  tl.tween(hit, 1, { at: L(3, 'hits'), dur: 0.4, ease: ease.pop });
  tl.tween(hit, 0, { at: L(4, 'replace'), dur: 0.4, ease: ease.move });
  tl.set(count, 0, L(3, 'hits') + 0.2);
  const strip2 = tl.channel('strip2', 0);
  tl.tween(strip2, 1, { at: L(3, 'hits') + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(strip2, 0, { at: L(4, 'replace'), dur: 0.4, ease: ease.move });
  const reqIn = tl.channel('reqIn', 0); // the request card dips into the encoder
  tl.tween(reqIn, 1, { at: L(3, 'request#2'), dur: 0.7, ease: ease.move });
  tl.set(reqIn, 0, L(4, 'replace'));
  const arrow = tl.channel('arrow', 0);
  tl.tween(arrow, 1, { at: L(3, 'request#2') + 0.4, dur: 0.9, ease: ease.draw });
  tl.tween(arrow, 0, { at: L(4, 'replace'), dur: 0.4, ease: ease.move });
  const encLab = tl.channel('encLab', 0);
  tl.tween(encLab, 1, { at: L(3, 'encoded'), dur: 0.4, ease: ease.enter });
  tl.tween(encLab, 0, { at: L(4, 'replace'), dur: 0.4, ease: ease.move });
  const decide = tl.channel('decide', 0);
  tl.tween(decide, 1, { at: L(3, 'decision'), dur: 1.0, ease: ease.linear });
  const badge = tl.channel('badge', 0);
  tl.tween(badge, 1, { at: L(3, 'decision') + 0.5, dur: 0.5, ease: ease.pop });
  tl.tween(badge, 0, { at: L(4, 'replace'), dur: 0.4, ease: ease.move });

  // line 4 — replace one option: miss, find two, encode one
  const card3 = tl.channel('card3', 0);
  tl.tween(card3, 1, { at: L(4, 'replace'), dur: 0.5, ease: ease.enter });
  tl.tween(card3, 0, { at: L(5, 'third') - 0.1, dur: 0.4, ease: ease.move });
  const miss3 = tl.channel('miss3', 0);
  tl.tween(miss3, 1, { at: L(4, 'misses') - 0.1, dur: 0.4, ease: ease.pop });
  const chip1 = tl.channel('chip1', 0);
  tl.tween(chip1, 1, { at: L(4, 'misses') - 0.1, dur: 0.4, ease: ease.enter });
  for (const Lt of ['B', 'C'] as Letter[]) {
    tl.tween(green[Lt], 1, { at: L(4, 'finds'), dur: 0.4, ease: ease.enter });
    tl.tween(green[Lt], 0, { at: L(5, 'third'), dur: 0.4, ease: ease.move });
  }
  const dSlot = tl.channel('dSlot', 0);
  tl.tween(dSlot, 1, { at: L(4, 'finds'), dur: 0.4, ease: ease.enter });
  tl.set(dSlot, 0, L(4, 'encodes') + 1.2);
  const slipD = tl.channel('slipD', 0);
  tl.tween(slipD, 1, { at: L(4, 'encodes') - 0.6, dur: 0.4, ease: ease.enter });
  const passD = tl.channel('passD', 0);
  tl.tween(passD, 1, { at: L(4, 'encodes'), dur: 1.0, ease: ease.move });
  tl.tween(vis.D, 1, { at: L(4, 'encodes') + 0.7, dur: 0.4, ease: ease.enter });
  tl.set(count, 1, L(4, 'encodes') + 0.4);
  const found3 = tl.channel('found3', 0);
  tl.tween(found3, 1, { at: L(4, 'newcomer'), dur: 0.4, ease: ease.enter });
  tl.tween(found3, 0, { at: L(5, 'third') + 0.8, dur: 0.4, ease: ease.move });
  const strip3 = tl.channel('strip3', 0);
  tl.tween(strip3, 1, { at: L(4, 'newcomer') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(strip3, 0, { at: L(5, 'third'), dur: 0.4, ease: ease.move });
  tl.tween(miss3, 0, { at: L(4, 'newcomer') + 0.4, dur: 0.4, ease: ease.move });

  // line 5 — a new list made only of stored options
  const card4 = tl.channel('card4', 0);
  tl.tween(card4, 1, { at: L(5, 'third'), dur: 0.5, ease: ease.enter });
  tl.tween(card4, 0, { at: voice.at(6) - 0.1, dur: 0.4, ease: ease.move });
  for (const Lt of ['A', 'B', 'D'] as Letter[]) {
    tl.tween(green[Lt], 1, { at: L(5, 'three') - 0.05, dur: 0.4, ease: ease.enter });
    tl.tween(green[Lt], 0, { at: voice.at(6) - 0.1, dur: 0.4, ease: ease.move });
  }
  tl.set(count, 0, L(5, 'three'));
  const miss4 = tl.channel('miss4', 0);
  tl.tween(miss4, 1, { at: L(5, 'new') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(miss4, 0, { at: L(5, 'assembled'), dur: 0.4, ease: ease.move });
  const three = tl.channel('three', 0);
  tl.tween(three, 1, { at: L(5, 'all three'), dur: 0.4, ease: ease.enter });
  tl.tween(three, 0, { at: voice.at(6) - 0.1, dur: 0.4, ease: ease.move });
  const strip4 = tl.channel('strip4', 0);
  tl.tween(strip4, 1, { at: L(5, 'assembled'), dur: 1.0, ease: ease.move });
  tl.tween(strip4, 0, { at: voice.at(6) - 0.1, dur: 0.4, ease: ease.move });
  const chip2 = tl.channel('chip2', 0);
  tl.tween(chip2, 1, { at: L(5, 'again') - 0.2, dur: 0.4, ease: ease.enter });

  // line 6 — identity is the typed tokens; new weights clear everything
  const tok = tl.channel('tok', 0);
  tl.tween(tok, 1, { at: L(6, 'identity') - 0.2, dur: 0.5, ease: ease.enter });
  const tokSplit = tl.channel('tokSplit', 0);
  tl.tween(tokSplit, 1, { at: L(6, 'tokenized'), dur: 0.7, ease: ease.move });
  const tokType = tl.channel('tokType', 0);
  tl.tween(tokType, 1, { at: L(6, 'typed'), dur: 0.4, ease: ease.enter });
  const tokKey = tl.channel('tokKey', 0);
  tl.tween(tokKey, 1, { at: L(6, 'text'), dur: 0.9, ease: ease.move });
  tl.tween(tok, 0, { at: L(6, 'Changing') + 0.6, dur: 0.4, ease: ease.move });
  const keyLab = tl.channel('keyLab', 0);
  tl.tween(keyLab, 1, { at: L(6, 'text') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(keyLab, 0, { at: L(6, 'Changing') + 0.6, dur: 0.4, ease: ease.move });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: L(6, 'Changing'), dur: 2.4, ease: ease.linear });
  const dust = tl.channel('dust', 0);
  tl.tween(dust, 1, { at: L(6, 'invalidates') - 0.3, dur: 1.6, ease: ease.linear });
  const clearLab = tl.channel('clearLab', 0);
  tl.tween(clearLab, 1, { at: L(6, 'old'), dur: 0.5, ease: ease.enter });
  tl.tween(clearLab, 0, { at: voice.at(7) + 1.4, dur: 0.4, ease: ease.move });
  const chipsGone = tl.channel('chipsGone', 0);
  tl.tween(chipsGone, 1, { at: L(6, 'invalidates') - 0.3, dur: 0.8, ease: ease.move });
  for (const Lt of LETTERS) tl.set(vis[Lt], 0, L(6, 'invalidates') + 0.6);
  tl.set(dust, 0, L(6, 'invalidates') + 1.4);

  // line 7 — a bounded bank, least recently used out first (an example of three slots)
  const lru = tl.channel('lru', 0);
  tl.tween(lru, 1, { at: L(7, 'bank') - 0.1, dur: 0.6, ease: ease.enter });
  const t7 = L(7, 'bank') + 0.1;
  ['A', 'B', 'C'].forEach((Lt, i) => {
    tl.set(slot[Lt as Letter], i, t7 - 0.2);
    tl.tween(vis[Lt as Letter], 1, { at: t7 + i * 0.15, dur: 0.5, ease: ease.enter });
  });
  tl.set(slot.D, 3, t7 - 0.2);
  const limit = tl.channel('limit', 0);
  tl.tween(limit, 1, { at: L(7, 'bounded'), dur: 0.6, ease: ease.draw });
  const touch = tl.channel('touch', 0);
  tl.tween(touch, 1, { at: L(7, 'Use an') - 0.1, dur: 0.8, ease: ease.linear });
  const useLab = tl.channel('useLab', 0);
  tl.tween(useLab, 1, { at: L(7, 'Use an') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(useLab, 0, { at: L(7, 'space') - 0.4, dur: 0.4, ease: ease.move });
  const arcA = tl.channel('arcA', 0);
  tl.tween(arcA, 1, { at: L(7, 'moves') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(slot.A, 2, { at: L(7, 'moves') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(slot.B, 0, { at: L(7, 'moves') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(slot.C, 1, { at: L(7, 'moves') - 0.1, dur: 1.0, ease: ease.move });
  const tEvict = L(7, 'evicted') - 0.3;
  tl.tween(vis.D, 1, { at: L(7, 'space') - 0.1, dur: 0.5, ease: ease.enter });
  for (const [Lt, to] of [['B', -1], ['C', 0], ['A', 1], ['D', 2]] as [Letter, number][]) tl.tween(slot[Lt], to, { at: tEvict, dur: 0.9, ease: ease.move });
  tl.tween(vis.B, 0, { at: tEvict + 0.3, dur: 0.6, ease: ease.move });
  const oldLab = tl.channel('oldLab', 0);
  tl.tween(oldLab, 1, { at: L(7, 'least') - 0.1, dur: 0.4, ease: ease.enter });
  const tMiss = L(7, 'miss');
  const slipB = tl.channel('slipB', 0);
  tl.tween(slipB, 1, { at: tMiss - 0.4, dur: 0.4, ease: ease.enter });
  const passB = tl.channel('passB', 0);
  tl.tween(passB, 1, { at: tMiss + 0.2, dur: 1.0, ease: ease.move });
  const missLab = tl.channel('missLab', 0);
  tl.tween(missLab, 1, { at: tMiss, dur: 0.4, ease: ease.enter });
  tl.set(count, 1, L(7, 'encoding') );
  tl.set(slot.B, 3, tMiss + 0.9);
  tl.tween(vis.B, 1, { at: tMiss + 0.95, dur: 0.4, ease: ease.enter });
  for (const [Lt, to] of [['C', -1], ['A', 0], ['D', 1], ['B', 2]] as [Letter, number][]) tl.tween(slot[Lt], to, { at: tMiss + 1.0, dur: 0.9, ease: ease.move });
  tl.tween(vis.C, 0, { at: tMiss + 1.2, dur: 0.6, ease: ease.move });
  const end7 = voice.at(8) + 0.4;
  for (const ch of [lru, limit, oldLab, missLab]) tl.tween(ch, 0, { at: end7, dur: 0.5, ease: ease.move });

  // line 8 — more options, more work; batches keep everyone; text limits remain
  const more = tl.channel('more', 0);
  tl.tween(more, 1, { at: L(8, 'More'), dur: 1.4, ease: ease.move });
  const workLab = tl.channel('workLab', 0);
  tl.tween(workLab, 1, { at: L(8, 'gathering'), dur: 0.4, ease: ease.enter });
  tl.tween(workLab, 0, { at: L(8, 'Bounded') + 1.2, dur: 0.4, ease: ease.move });
  const pulses = tl.channel('pulses', 0);
  tl.tween(pulses, 1, { at: L(8, 'gathering'), dur: 0.4, ease: ease.enter });
  tl.tween(pulses, 0, { at: L(8, 'Bounded') + 1.2, dur: 0.4, ease: ease.move });
  const batch = tl.channel('batch', 0);
  tl.tween(batch, 1, { at: L(8, 'Bounded'), dur: 3.0, ease: ease.linear });
  const batchLab = tl.channel('batchLab', 0);
  tl.tween(batchLab, 1, { at: L(8, 'keep'), dur: 0.4, ease: ease.enter });
  const tall = tl.channel('tall', 0);
  tl.tween(tall, 1, { at: L(8, 'remove') - 0.2, dur: 0.8, ease: ease.move });
  const textLab = tl.channel('textLab', 0);
  tl.tween(textLab, 1, { at: L(8, 'individual'), dur: 0.4, ease: ease.enter });
  const end8 = voice.at(9) + 0.6;
  for (const ch of [batch, batchLab, tall, textLab]) tl.tween(ch, 0, { at: end8, dur: 0.5, ease: ease.move });
  tl.tween(more, 0, { at: voice.at(9), dur: 1.0, ease: ease.move });

  // line 9 — encode, keep, assemble, refine; memory reused, answer fresh
  const t9 = voice.at(9);
  for (const [Lt, to] of [['A', 0], ['B', 1], ['C', 2], ['D', 3]] as [Letter, number][]) tl.tween(slot[Lt], to, { at: t9, dur: 1.0, ease: ease.move });
  tl.tween(vis.C, 1, { at: t9, dur: 0.6, ease: ease.enter });
  tl.set(count, 0, t9);
  const st1 = tl.channel('st1', 0);
  tl.tween(st1, 1, { at: L(9, 'encode'), dur: 0.4, ease: ease.enter });
  const st1p = tl.channel('st1p', 0);
  tl.tween(st1p, 1, { at: L(9, 'encode'), dur: 1.0, ease: ease.linear });
  const st2 = tl.channel('st2', 0);
  tl.tween(st2, 1, { at: L(9, 'retain'), dur: 0.4, ease: ease.enter });
  const st2p = tl.channel('st2p', 0);
  tl.tween(st2p, 1, { at: L(9, 'retain'), dur: 1.2, ease: ease.linear });
  const st3 = tl.channel('st3', 0);
  tl.tween(st3, 1, { at: L(9, 'assemble'), dur: 0.9, ease: ease.move });
  const st4 = tl.channel('st4', 0);
  tl.tween(st4, 1, { at: L(9, 'refine'), dur: 0.9, ease: ease.draw });
  const st4p = tl.channel('st4p', 0);
  tl.tween(st4p, 1, { at: L(9, 'fresh') + 0.2, dur: 1.0, ease: ease.linear });
  const reused = tl.channel('reused', 0);
  tl.tween(reused, 1, { at: L(9, 'Shared'), dur: 0.5, ease: ease.pop });
  const fresh = tl.channel('fresh', 0);
  tl.tween(fresh, 1, { at: L(9, 'never'), dur: 0.5, ease: ease.pop });
  const crossed = tl.channel('crossed', 0);
  tl.tween(crossed, 1, { at: L(9, 'cached'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, frame, gate, vis, slot, green, ghostSlots, pre, cards0, sameLab, freshLab, freshPulse,
    title, emptyLab, slips, pass, vecIn, kvIn, lockIn, headers, count, countVis,
    shelf, chip0, chipOrder, listLab, cacheName, fV, fK, fVal, hybrid,
    card2, hit, strip2, reqIn, arrow, encLab, decide, badge,
    card3, miss3, chip1, dSlot, slipD, passD, found3, strip3,
    card4, miss4, three, strip4, chip2,
    tok, tokSplit, tokType, tokKey, keyLab, sweep, dust, clearLab, chipsGone,
    lru, limit, touch, arcA, oldLab, useLab, slipB, passB, missLab,
    more, workLab, pulses, batch, batchLab, tall, textLab,
    st1, st1p, st2, st2p, st3, st4, st4p, reused, fresh, crossed,
  };
}
const scene = buildScene();

function Chip({ x, y, letters, opacity = 1, lit = [1, 1, 1], ring, ringOp = 0 }: { x: number; y: number; letters: string[]; opacity?: number; lit?: number[]; ring?: string; ringOp?: number }) {
  if (opacity <= 0.01) return null;
  const w = 200;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={44} rx={22} fill="#111a2c" stroke="#7d8ba6" strokeWidth={2} />
      {ring && ringOp > 0.01 ? <rect x={x - 4} y={y - 4} width={w + 8} height={52} rx={26} fill={ring} fillOpacity={0.15 * ringOp} stroke={ring} strokeWidth={3} strokeOpacity={ringOp} /> : null}
      <text x={x + w / 2} y={y + 31} fontSize={28} fontWeight={800} fontFamily={ui} fill={SOFT} textAnchor="middle" letterSpacing={3}>
        (
        {letters.map((Lt, i) => (
          <tspan key={i} fill={OPT[Lt]} fillOpacity={0.35 + 0.65 * (lit[i] ?? 1)}>
            {Lt}
            <tspan fill={SOFT} fillOpacity={1}>{i < letters.length - 1 ? ', ' : ''}</tspan>
          </tspan>
        ))}
        )
      </text>
    </g>
  );
}

function Badge({ x, y, text, color, opacity }: { x: number; y: number; text: string; color: string; opacity: number }) {
  if (opacity <= 0.01) return null;
  const w = textWidth(text, 24, 800) + 26;
  return (
    <g opacity={clamp01(opacity * 1.5)} transform={`translate(${x},${y}) scale(${0.7 + 0.3 * smooth(opacity)})`}>
      <rect x={0} y={-18} width={w} height={36} rx={18} fill={color} />
      <text x={w / 2} y={8} textAnchor="middle" fontSize={24} fontWeight={800} fontFamily={ui} fill="#06101f">
        {text}
      </text>
    </g>
  );
}

const qbez = (a: [number, number], c: [number, number], b: [number, number], u: number): [number, number] => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
};

/** a slip that slides into the gate; then its encoded copy flies to a row */
function Pass({ text, color, y, u, to, appear }: { text: string; color: string; y: number; u: number; to: [number, number]; appear: number }) {
  if (appear <= 0.01) return null;
  const sw = textWidth(text, 24, 600) + 28;
  const slide = smooth(clamp01(u / 0.5));
  const sx = lerp(SLIP_X, GATE_X - 22 - sw * 0.15, slide);
  const into = clamp01((u - 0.35) / 0.2);
  const fly = clamp01((u - 0.5) / 0.5);
  const fp = qbez([GATE_X + 24, y], [(GATE_X + to[0]) / 2, Math.min(y, to[1]) - 40], to, smooth(fly));
  return (
    <g>
      {into < 0.99 ? <TextSlip x={sx} y={y} text={text} color={color} opacity={appear * (1 - into)} size={24} /> : null}
      {fly > 0.01 && fly < 0.99 ? (
        <g>
          <circle cx={fp[0]} cy={fp[1]} r={16} fill={color} fillOpacity={0.25} />
          <circle cx={fp[0]} cy={fp[1]} r={7} fill={color} />
        </g>
      ) : null}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const k = scene;
  const t = s.get(k.life);
  const more = s.get(k.more);
  const pitch = lerp(PITCH, 40, more);
  const ch = lerp(CH, 32, more);
  const dr = Math.max(ch * 0.42, lerp(CH * 0.42, 19, more));
  const cw = lerp(CW, 70, more);
  const rowYs = (sl: number) => ROW0 + sl * pitch;
  const discAt = (Lt: Letter): [number, number] => [BX + dr, rowYs(s.get(k.slot[Lt])) + ch / 2];

  const pass = s.get(k.pass);
  const gateGlow = Math.max(
    ...[0, 1, 2].map((i) => bump(clamp01((stag(pass, i, 3, 0.4) - 0.3) / 0.4))),
    bump(clamp01((s.get(k.passD) - 0.3) / 0.4)),
    bump(clamp01((s.get(k.passB) - 0.3) / 0.4)),
    bump(s.get(k.reqIn)),
    bump(s.get(k.st1p)),
    s.get(k.batch) > 0.01 && s.get(k.batch) < 0.99 ? 0.7 : 0,
  );

  const sweep = s.get(k.sweep);
  const sweepX = lerp(FRAME.x - 40, 1240, sweep);
  const dust = s.get(k.dust);
  const lru = s.get(k.lru);

  const countN = Math.round(s.get(k.count));
  const strips: { letters: Letter[]; u: number }[] = [
    { letters: ['A', 'B', 'C'], u: s.get(k.strip2) },
    { letters: ['B', 'C', 'D'], u: s.get(k.strip3) },
    { letters: ['D', 'A', 'B'], u: s.get(k.strip4) },
    { letters: ['D', 'A', 'B'], u: s.get(k.st3) },
  ];

  const cards = [
    { u: s.get(k.card2), text: 'Request 2: (A,B,C)' },
    { u: s.get(k.card3), text: 'Request 3: (B,C,D)' },
    { u: s.get(k.card4), text: 'Request 4: (D,A,B)' },
  ];
  const reqIn = s.get(k.reqIn);
  const shelfOp = s.get(k.shelf) * (1 - s.get(k.chipsGone));

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── the bank's frame ── */}
      {(() => {
        const u = smooth(s.get(k.frame));
        const per = 2 * (FRAME.w + FRAME.h);
        const fh = FRAME.h + (more > 0.01 ? 0 : 0);
        return (
          <g>
            <rect x={FRAME.x - 10} y={FRAME.y - 10} width={FRAME.w + 20} height={fh + 20} rx={26} fill="#4aa3ff" fillOpacity={0.03 * u} />
            <rect x={FRAME.x} y={FRAME.y} width={FRAME.w} height={fh} rx={18} fill="#0d1526" fillOpacity={0.85 * u} stroke="#8fb3e6" strokeOpacity={0.55} strokeWidth={2} strokeDasharray={`${per * u} ${per}`} />
            {[0, 1, 2, 3].map((i) => (
              <line key={i} x1={FRAME.x + 12} x2={FRAME.x + FRAME.w - 12} y1={rowYs(i) + ch + 9} y2={rowYs(i) + ch + 9} stroke="#8fb3e6" strokeOpacity={0.12 * u * (1 - more)} />
            ))}
          </g>
        );
      })()}
      <Label x={FRAME.x + 8} y={FRAME.y - 12} text="option bank" size={28} color={INK} anchor="start" weight={700} opacity={s.get(k.title) * (1 - s.get(k.cacheName)) * (1 - lru)} />
      <Label x={FRAME.x + 8} y={FRAME.y - 12} text="option cache" size={28} color={INK} anchor="start" weight={700} opacity={s.get(k.cacheName) * (1 - lru) * (1 - s.get(k.st2))} />
      <Label x={FRAME.x + 8} y={FRAME.y - 12} text="refilled · limit: entries + bytes (example: 3)" size={26} color={INK} anchor="start" weight={700} opacity={lru} />
      <Label x={FRAME.x + 8} y={FRAME.y - 12} text="2 · keep: option cache" size={28} color={INK} anchor="start" weight={700} opacity={s.get(k.st2)} />
      <Label x={(FRAME.x + FRAME.w / 2)} y={330} text="empty" size={30} color={DIM} opacity={s.get(k.emptyLab)} />

      {/* cell names */}
      {s.get(k.headers) > 0.01
        ? ['vector', 'key', 'value'].map((n, i) => <Label key={n} x={cellX(BX, i, CW, CH, 8)} y={ROW0 - 8} text={n} size={22} color={DIM} opacity={s.get(k.headers)} />)
        : null}

      {/* empty slots, before anything is stored */}
      {s.get(k.ghostSlots) > 0.01
        ? ['A', 'B', 'C'].map((Lt, i) => (
            <g key={Lt} opacity={s.get(k.ghostSlots) * (1 - s.get(k.vis[Lt as Letter]))}>
              <circle cx={discX} cy={rowY(i) + CH / 2} r={CH * 0.42} fill="none" stroke={OPT[Lt]} strokeWidth={2} strokeDasharray="5 4" />
              <text x={discX} y={rowY(i) + CH / 2 + 9} textAnchor="middle" fontSize={26} fontWeight={800} fontFamily={ui} fill={OPT[Lt]} fillOpacity={0.7}>
                {Lt}
              </text>
              <rect x={BX + CH * 0.84 + 10} y={rowY(i)} width={3 * CW + 16} height={CH} rx={8} fill="none" stroke="#8fb3e6" strokeOpacity={0.3} strokeDasharray="6 6" />
            </g>
          ))
        : null}
      {/* D's empty slot, before D is encoded */}
      {s.get(k.dSlot) > 0.01 && s.get(k.vis.D) < 0.99 ? (
        <g opacity={s.get(k.dSlot) * (1 - s.get(k.vis.D))}>
          <circle cx={discX} cy={rowY(3) + CH / 2} r={CH * 0.42} fill="none" stroke={THRESH} strokeWidth={2.5} strokeDasharray="5 4" />
          <text x={discX} y={rowY(3) + CH / 2 + 9} textAnchor="middle" fontSize={26} fontWeight={800} fontFamily={ui} fill={OPT.D}>
            D
          </text>
          <rect x={BX + CH * 0.84 + 10} y={rowY(3)} width={3 * CW + 16} height={CH} rx={8} fill="none" stroke={THRESH} strokeOpacity={0.6} strokeDasharray="6 6" />
          <Label x={BX + CH * 0.84 + 10 + (3 * CW + 16) / 2} y={rowY(3) + CH / 2 + 10} text="not stored" size={24} color={THRESH} />
        </g>
      ) : null}

      {/* ── the memory rows ── */}
      {LETTERS.map((Lt, li) => {
        const v = s.get(k.vis[Lt]);
        const dying = dust > 0.01 && dust < 0.999;
        if (v <= 0.01 && !dying) return null;
        const sl = s.get(k.slot[Lt]);
        const y = rowYs(sl);
        const isFirst3 = Lt !== 'D';
        const firstFill = isFirst3 && s.get(k.lockIn) < 0.99 && s.get(k.pre) < 0.5;
        const cells = firstFill ? [Math.max(s.get(k.vecIn), 0.0), s.get(k.kvIn), s.get(k.kvIn)] : [1, 1, 1];
        const showDisc = v;
        const g = s.get(k.green[Lt]);
        const fl = [bump(s.get(k.fV)), bump(s.get(k.fK)), bump(s.get(k.fVal))];
        const touchA = Lt === 'A' ? bump(s.get(k.touch)) : 0;
        const arc = Lt === 'A' ? bump(s.get(k.arcA)) * 30 : 0;
        const swept = sweepX > FRAME.x + 30 && dying;
        const pulseOn = s.get(k.pulses);
        if (dying || (sweep > 0.01 && sweep < 0.99 && swept)) {
          // crumbling into dust
          const du = smooth(dust);
          return (
            <g key={Lt} opacity={1 - du}>
              {DUST[li].map((d, j) => (
                <circle key={j} cx={BX + d.x + d.vx * du} cy={y + d.y + d.vy * du} r={d.r} fill={OPT[Lt]} fillOpacity={0.8} />
              ))}
              <MemoryRow uid={UID} x={BX} y={y} letter={Lt} cellW={cw} cellH={ch} gap={8} discR={dr} opacity={clamp01(1 - du * 3) * v} lock={1} />
            </g>
          );
        }
        const lockOp = firstFill ? s.get(k.lockIn) : 1;
        const stGlow = bump(s.get(k.st2p));
        return (
          <g key={Lt} opacity={sl < 0 ? clamp01(1 + sl) * v : v}>
            {firstFill && cells[0] < 0.01 ? (
              <OptionDisc uid={UID} x={BX + dr} y={y + ch / 2} r={dr} letter={Lt} opacity={showDisc} />
            ) : (
              <MemoryRow
                uid={UID}
                x={BX + arc}
                y={y}
                letter={Lt}
                cellW={cw}
                cellH={ch}
                gap={8}
                discR={dr}
                cells={cells}
                lock={lockOp}
                glow={g + touchA + stGlow}
                flash={[Math.max(fl[0], g * 0.6, touchA), Math.max(fl[1], g * 0.6, touchA), Math.max(fl[2], g * 0.6, touchA)]}
                flashColor={g > 0.01 ? GREEN : '#ffffff'}
              />
            )}
            {g > 0.01 ? (
              <path d={`M${BX + 3 * cw + dr * 2 + 40},${y + ch / 2} l8,9 l16,-18`} fill="none" stroke={GREEN} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" opacity={g} />
            ) : null}
            {pulseOn > 0.01
              ? [0, 1, 2].map((j) => {
                  const px = BX + dr * 2 + 10 + ((t * 0.7 + j / 3 + li * 0.13) % 1) * (3 * cw + 16);
                  return <circle key={j} cx={px} cy={y + ch / 2} r={4} fill={REQ} fillOpacity={0.9 * pulseOn} />;
                })
              : null}
          </g>
        );
      })}
      {/* more options: extra rows below */}
      {more > 0.01
        ? Array.from({ length: EXTRA }, (_, i) => {
            const u = stag(more, i, EXTRA, 2);
            if (u <= 0.01) return null;
            const y = rowYs(3 + i);
            const pulseOn = s.get(k.pulses);
            const batchU = s.get(k.batch);
            const lit = batchU > 0.01 ? bump(clamp01((batchU * 4 - Math.floor((i + 3) / 3)) )) : 0;
            return (
              <g key={i} opacity={smooth(u)}>
                <circle cx={BX + dr} cy={y + ch / 2} r={dr} fill="#56637a" />
                {[0, 1, 2].map((c) => (
                  <rect key={c} x={BX + dr * 2 + 10 + c * (cw + 8)} y={y} width={cw} height={ch} rx={6} fill="#26324a" stroke="#7a89a6" strokeWidth={1.4} />
                ))}
                {lit > 0.01 ? <rect x={BX + dr * 2 + 10} y={y} width={3 * cw + 16} height={ch} rx={6} fill="#ffffff" fillOpacity={0.3 * lit} /> : null}
                {pulseOn > 0.01
                  ? [0, 1, 2].map((j) => {
                      const px = BX + dr * 2 + 10 + ((t * 0.7 + j / 3 + (i + 4) * 0.13) % 1) * (3 * cw + 16);
                      return <circle key={j} cx={px} cy={y + ch / 2} r={3.5} fill={REQ} fillOpacity={0.9 * pulseOn} />;
                    })
                  : null}
              </g>
            );
          })
        : null}
      {/* the first three rows also light with their batch */}
      {s.get(k.batch) > 0.01 && s.get(k.batch) < 0.999
        ? (['A', 'D', 'B'] as Letter[]).map((Lt) => {
            const sl = s.get(k.slot[Lt]);
            const lit = bump(clamp01(s.get(k.batch) * 4));
            return lit > 0.01 ? <rect key={Lt} x={BX + dr * 2 + 10} y={rowYs(sl)} width={3 * cw + 16} height={ch} rx={6} fill="#ffffff" fillOpacity={0.3 * lit} /> : null;
          })
        : null}

      {/* the sweep that clears everything */}
      {sweep > 0.01 && sweep < 0.99 ? (
        <g>
          <rect x={sweepX - 60} y={FRAME.y - 30} width={60} height={FRAME.h + 60} fill={THRESH} fillOpacity={0.12} />
          <line x1={sweepX} y1={FRAME.y - 30} x2={sweepX} y2={FRAME.y + FRAME.h + 30} stroke={THRESH} strokeWidth={4} />
        </g>
      ) : null}
      {s.get(k.clearLab) > 0.01 ? (
        <g opacity={s.get(k.clearLab) * (1 - lru)}>
          <Label x={FRAME.x + FRAME.w / 2} y={300} text="new weights or settings" size={30} color={INK} weight={700} />
          <Label x={FRAME.x + FRAME.w / 2} y={342} text="→ clear the bank" size={30} color={THRESH} weight={700} />
        </g>
      ) : null}

      {/* the limit line under three rows; oldest and newest */}
      {s.get(k.limit) > 0.01 ? (
        <g opacity={s.get(k.limit)}>
          <line x1={FRAME.x} y1={rowY(3) - 9} x2={lerp(FRAME.x, FRAME.x + FRAME.w, smooth(s.get(k.limit)))} y2={rowY(3) - 9} stroke={THRESH} strokeWidth={3} strokeDasharray="9 6" />
          <Label x={FRAME.x + FRAME.w + 16} y={rowY(3) - 1} text="limit" size={26} color={THRESH} anchor="start" weight={700} />
          <Label x={FRAME.x + FRAME.w + 16} y={rowY(0) + CH / 2 + 9} text="used longest ago" size={26} color={DIM} anchor="start" opacity={1 - s.get(k.oldLab)} />
          <Label x={FRAME.x + FRAME.w + 16} y={rowY(2) + CH / 2 + 9} text="used last" size={26} color={DIM} anchor="start" />
        </g>
      ) : null}
      <Label x={FRAME.x + FRAME.w + 16} y={rowY(0) + CH / 2 + 9} text="least recently used: out first" size={26} color={INK} anchor="start" weight={700} opacity={s.get(k.oldLab)} />
      <Label x={FRAME.x + FRAME.w + 16} y={rowY(1) + CH / 2 + 9} text="A is used, moves down" size={26} color={OPT.A} anchor="start" weight={700} opacity={s.get(k.useLab)} />

      {/* more options → more work */}
      <Label x={FRAME.x + FRAME.w + 20} y={250} text="more options → more work" size={28} color={INK} anchor="start" weight={700} opacity={s.get(k.workLab)} />
      <Label x={FRAME.x + FRAME.w + 20} y={286} text="grows in step with K" size={26} color={SOFT} anchor="start" opacity={s.get(k.workLab)} />
      <Label x={FRAME.x + FRAME.w + 20} y={250} text="batches keep every candidate" size={28} color={INK} anchor="start" weight={700} opacity={s.get(k.batchLab)} />

      {/* ── the encoder ── */}
      <EncoderGate uid={UID} x={GATE_X} y={GATE_Y} h={GATE_H} w={44} glow={gateGlow} opacity={s.get(k.gate)} />
      <Label x={GATE_X} y={GATE_Y - 18} text={s.get(k.st1) > 0.5 ? '1 · encode' : 'encoder'} size={28} color={INK} weight={700} opacity={s.get(k.gate)} />
      <Label x={GATE_X - 58 * lru} y={GATE_Y + GATE_H + 40} text={`option encodes: ${countN}`} size={26} color={countN > 0 ? INK : DIM} weight={700} opacity={s.get(k.countVis) * (1 - s.get(k.chipsGone) * (1 - lru)) * (1 - lru * (1 - s.get(k.missLab))) * (1 - more)} />

      {/* slips */}
      {['A', 'B', 'C'].map((Lt, i) => (
        <Pass key={Lt} text={`Option for choice: ${Lt}`} color={OPT[Lt]} y={230 + i * 70} u={stag(pass, i, 3, 0.4)} to={[discX, rowY(i) + CH / 2]} appear={s.get(k.slips)} />
      ))}
      <Pass text="Option for choice: D" color={OPT.D} y={370} u={s.get(k.passD)} to={[discX, rowY(3) + CH / 2]} appear={s.get(k.slipD)} />
      <Pass text="Option for choice: B" color={OPT.B} y={370} u={s.get(k.passB)} to={[discX, rowY(3) + CH / 2]} appear={s.get(k.slipB)} />
      <Label x={170} y={300} text="a miss =" size={28} color={INK} weight={700} opacity={s.get(k.missLab)} />
      <Label x={170} y={334} text="encode again" size={28} color={INK} weight={700} opacity={s.get(k.missLab)} />

      {/* batches: every candidate goes through, a few at a time */}
      {s.get(k.batch) > 0.01
        ? Array.from({ length: 10 }, (_, i) => {
            const b = Math.floor(i / 3);
            const u = clamp01(s.get(k.batch) * 4 - b);
            const y = 200 + (i % 3) * 34 + (b === 3 ? 0 : 0);
            const x = lerp(70 + (b === 3 ? 0 : 0), GATE_X - 30, smooth(u));
            const op = (1 - clamp01((u - 0.8) / 0.2)) * clamp01(s.get(k.batch) * 20);
            if (op <= 0.01) return null;
            return <rect key={i} x={x - 90 + b * 0} y={y + b * 0} width={150} height={26} rx={6} fill="#111a2c" stroke="#9fb0cc" strokeWidth={1.6} opacity={op} />;
          })
        : null}
      {/* one text too long for the encoder */}
      {s.get(k.tall) > 0.01
        ? (() => {
            const u = smooth(s.get(k.tall));
            const x = lerp(60, GATE_X - 140, u);
            return (
              <g opacity={clamp01(s.get(k.tall) * 3)}>
                <line x1={GATE_X - 40} y1={GATE_Y + 6} x2={GATE_X - 40} y2={GATE_Y + GATE_H - 6} stroke={THRESH} strokeWidth={5} />
                <rect x={x} y={GATE_Y - 4} width={96} height={GATE_H + 8} rx={8} fill="#111a2c" stroke={SOFT} strokeWidth={2} />
                {Array.from({ length: 16 }, (_, j) => (
                  <line key={j} x1={x + 12} x2={x + 84 - (j % 3) * 14} y1={GATE_Y + 14 + j * 22} y2={GATE_Y + 14 + j * 22} stroke={SOFT} strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
                ))}
              </g>
            );
          })()
        : null}
      <Label x={200} y={GATE_Y + GATE_H + 40} text="each text: a length limit" size={26} color={THRESH} weight={700} opacity={s.get(k.textLab)} />

      {/* ── line 0: two made-up questions over the same options ── */}
      {s.get(k.cards0) > 0.01
        ? [
            { x: 520, text: 'Which plan?' },
            { x: 720, text: 'Which tool?' },
          ].map((c, i) => {
            const u = s.get(k.cards0);
            const fp = bump(s.get(k.freshPulse));
            return (
              <g key={i} opacity={u}>
                <TextSlip x={c.x} y={70} text={c.text} color={REQ} size={26} anchor="middle" />
                <ReqArrow x1={c.x} y1={96} x2={lerp(c.x, 600, 0.5)} y2={FRAME.y + 6} width={4} head={14} glow={fp} opacity={smooth(u)} />
              </g>
            );
          })
        : null}
      <Label x={860} y={76} text="made-up questions" size={24} color={DIM} anchor="start" opacity={s.get(k.cards0)} />
      <Label x={830} y={290} text="same options" size={30} color={INK} anchor="start" weight={700} opacity={s.get(k.sameLab)} />
      <Label x={830} y={340} text="fresh decision" size={30} color={REQ} anchor="start" weight={700} opacity={s.get(k.freshLab)} />

      {/* ── the set cache ── */}
      {shelfOp > 0.01 ? (
        <g opacity={shelfOp}>
          <Label x={SHELF_X} y={214} text="set cache" size={28} color={INK} anchor="start" weight={700} />
          <rect x={SHELF_X - 12} y={226} width={240} height={190} rx={16} fill="none" stroke="#8fb3e6" strokeOpacity={0.3} strokeWidth={1.5} />
        </g>
      ) : null}
      {(() => {
        const co = s.get(k.chipOrder);
        const lit = [0, 1, 2].map((i) => (co > 0.01 && co < 0.999 ? (stag(co, i, 3, 0.2) > 0 ? 1 : 0) : 1));
        const gone = 1 - s.get(k.chipsGone);
        return (
          <g>
            <Chip x={SHELF_X} y={chipY(0)} letters={['A', 'B', 'C']} opacity={s.get(k.chip0) * gone} lit={lit} ring={GREEN} ringOp={s.get(k.hit)} />
            <Chip x={SHELF_X} y={chipY(1)} letters={['B', 'C', 'D']} opacity={s.get(k.chip1) * gone} ring={THRESH} ringOp={s.get(k.miss3)} />
            <Chip x={SHELF_X} y={chipY(2)} letters={['D', 'A', 'B']} opacity={Math.max(s.get(k.chip2), s.get(k.miss4)) * gone} ring={THRESH} ringOp={s.get(k.miss4)} />
          </g>
        );
      })()}
      <Label x={SHELF_X + 100} y={chipY(0) + 76} text="the list, in order" size={24} color={SOFT} opacity={s.get(k.listLab)} />
      <Badge x={SHELF_X + 210} y={chipY(0) + 22} text="HIT" color={GREEN} opacity={s.get(k.hit)} />
      <Badge x={SHELF_X + 210} y={chipY(1) + 22} text="MISS" color={THRESH} opacity={s.get(k.miss3)} />
      <Badge x={SHELF_X + 210} y={chipY(2) + 22} text="MISS" color={THRESH} opacity={s.get(k.miss4)} />
      <Label x={1060} y={458} text="2 found · 1 new" size={28} color={INK} weight={700} opacity={s.get(k.found3)} />
      <Label x={1060} y={458} text="3 of 3 found" size={28} color={INK} weight={700} opacity={s.get(k.three)} />

      {/* the hybrid bracket */}
      {s.get(k.hybrid) > 0.01
        ? (() => {
            const u = smooth(s.get(k.hybrid));
            const x0 = FRAME.x;
            const x1 = SHELF_X + 230;
            const xm = lerp(x0, x1, 0.5);
            return (
              <g opacity={Math.min(1, s.get(k.hybrid) * 2)}>
                <path d={`M${x0},${110} v-14 H${lerp(x0, x1, u)}${u > 0.99 ? ` v14` : ''}`} fill="none" stroke={INK} strokeWidth={2.5} />
                <Label x={xm} y={80} text="together: the hybrid cache" size={30} color={INK} weight={700} />
              </g>
            );
          })()
        : null}

      {/* ── requests ── */}
      {cards.map((c, i) => {
        if (c.u <= 0.01) return null;
        const dip = i === 0 ? smooth(reqIn) : 0;
        return (
          <g key={i} opacity={c.u * (1 - dip)}>
            <TextSlip x={lerp(60, GATE_X - 280, dip) + (1 - smooth(c.u)) * -30} y={lerp(100, 110, dip)} text={c.text} color={REQ} size={24} />
          </g>
        );
      })}
      {/* the fresh request state, from the encoder to the assembled set */}
      {(() => {
        const a = Math.max(s.get(k.arrow), s.get(k.st4));
        if (a <= 0.01) return null;
        const x1 = lerp(GATE_X + 28, stripX(0) - 40, smooth(a));
        const pu = Math.max(s.get(k.decide), s.get(k.st4p));
        return (
          <g>
            <ReqArrow x1={GATE_X + 28} y1={STRIP_Y} x2={x1} y2={STRIP_Y} width={5} head={18} glow={0.6} />
            {pu > 0.01 && pu < 0.99 ? <circle cx={lerp(GATE_X + 40, stripX(2) + 30, pu)} cy={STRIP_Y} r={10} fill={REQ} fillOpacity={0.9} /> : null}
          </g>
        );
      })()}
      <Label x={640} y={78} text="request encoded again" size={26} color={INK} weight={700} opacity={s.get(k.encLab)} />
      <Label x={640} y={78} text="4 · refine a fresh request" size={26} color={INK} weight={700} opacity={s.get(k.st4)} />

      {/* the assembled set */}
      {strips.map((st, si) => {
        if (st.u <= 0.01) return null;
        const pu = Math.max(s.get(k.decide), s.get(k.st4p));
        return (
          <g key={si}>
            {st.letters.map((Lt, i) => {
              const u = stag(st.u, i, 3, 0.8);
              const from: [number, number] = si === 0 ? [SHELF_X + 46 + i * 52, chipY(0) + 22] : discAt(Lt);
              const p = qbez(from, [(from[0] + stripX(i)) / 2, Math.min(from[1], STRIP_Y) - 50], [stripX(i), STRIP_Y], smooth(u));
              const lit = pu > 0.01 ? bump(clamp01((pu - i * 0.22) / 0.4)) : 0;
              return u > 0.01 ? <OptionDisc key={i} uid={UID} x={p[0]} y={p[1]} r={22} letter={Lt} lock={1} glow={lit} /> : null;
            })}
          </g>
        );
      })}
      <Label x={stripX(1)} y={STRIP_Y - 38} text="assembled" size={24} color={DIM} opacity={Math.max(s.get(k.strip2), s.get(k.strip3), s.get(k.strip4)) * (1 - s.get(k.st3))} />
      <Label x={stripX(1)} y={STRIP_Y - 38} text="3 · assemble a set" size={26} color={INK} weight={700} opacity={s.get(k.st3)} />
      <Badge x={stripX(0) - 40} y={STRIP_Y + 56} text="decision runs again" color={REQ} opacity={s.get(k.badge)} />

      {/* ── identity: the typed tokens ── */}
      {s.get(k.tok) > 0.01
        ? (() => {
            const toks = ['Option', 'for', 'choice', ':', 'A'];
            const split = smooth(s.get(k.tokSplit));
            const fly = smooth(s.get(k.tokKey));
            const widths = toks.map((w) => textWidth(w, 28, 700) + 18);
            const gapW = 6 + 14 * split;
            const total = widths.reduce((a, b) => a + b, 0) + gapW * (toks.length - 1);
            let x = 640 - total / 2;
            const [dx, dy] = discAt('A');
            return (
              <g opacity={s.get(k.tok)}>
                {toks.map((w, i) => {
                  const bx = x;
                  x += widths[i] + gapW;
                  const cx = lerp(bx + widths[i] / 2, dx, fly);
                  const cy = lerp(70, dy, fly);
                  const sc = lerp(1, 0.2, fly);
                  const isType = i === 2;
                  const isOpt = i === 4;
                  const col = isType ? '#ffd27a' : isOpt ? OPT.A : SOFT;
                  return (
                    <g key={i} transform={`translate(${cx},${cy}) scale(${sc})`} opacity={1 - clamp01((fly - 0.8) / 0.2)}>
                      <rect x={-widths[i] / 2} y={-22} width={widths[i]} height={44} rx={8} fill="#111a2c" stroke={col} strokeWidth={2} strokeOpacity={split} />
                      <text x={0} y={10} textAnchor="middle" fontSize={28} fontWeight={700} fontFamily={ui} fill={col}>
                        {w}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })()
        : null}
      {s.get(k.tokType) > 0.01 && s.get(k.tokKey) < 0.3 ? (
        <g opacity={s.get(k.tokType) * (1 - s.get(k.tokKey) * 3)}>
          <Label x={640 - 4} y={124} text="type" size={22} color="#ffd27a" />
          <Label x={640 + 112} y={124} text="option" size={22} color={OPT.A} />
        </g>
      ) : null}
      <Label x={866} y={78} text="key = the option's tokens" size={26} color={INK} anchor="start" weight={700} opacity={s.get(k.keyLab)} />

      {/* ── closing: memory reused, answer fresh ── */}
      <Badge x={FRAME.x + FRAME.w - 190} y={FRAME.y + FRAME.h + 2} text="memory: reused" color={OPT.A} opacity={s.get(k.reused)} />
      {s.get(k.fresh) > 0.01 ? (
        <g>
          <Badge x={stripX(0) - 40} y={STRIP_Y + 56} text="answer: computed fresh" color={REQ} opacity={s.get(k.fresh)} />
          <g opacity={s.get(k.crossed)}>
            <Label x={stripX(1)} y={STRIP_Y + 122} text="cached answer" size={28} color={DIM} weight={700} />
            <line x1={stripX(1) - 100} y1={STRIP_Y + 112} x2={lerp(stripX(1) - 100, stripX(1) + 100, smooth(s.get(k.crossed)))} y2={STRIP_Y + 112} stroke={THRESH} strokeWidth={4} />
          </g>
        </g>
      ) : null}
    </g>
  );
}

export const vizScene = () => scene;
