// The Budget App, chapter 2: one glass funnel, its wall written with seller → category rows, over four coloured
// bins. Known sellers fall straight through into their bins; a stranger jams in the throat until a heap of crowd
// votes answers it; then the bins stretch into budget meters with template lines at a $600 example income.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BudgetLine,
  Bell,
  CATS,
  CAT_COLOR,
  CAT_HI,
  Defs,
  DIM,
  GOLD,
  GOLD_HI,
  Glow,
  INCOME,
  INK,
  Label,
  METER_BOT,
  METER_TOP,
  METER_W,
  METER_X,
  Meter,
  TEMPLATE,
  Tag,
  TagMark,
  clamp,
  fmt,
  hash,
  lerp,
  meterY,
  smooth,
  stag,
} from './cast';
import type { Cat } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'sds-mint-2';

// ---------------------------------------------------------------------------------------------------------------
// Geometry. The funnel is drawn in its own local frame and placed by the `mach` channel.
// ---------------------------------------------------------------------------------------------------------------
const RIM_HW = 320;
const RIM_RY = 36;
const THROAT_LY = 270;
const THROAT_HW = 38;
const SPOUT_LY = 322;
const SPOUT_HW = 26;
const hw = (ly: number) => RIM_HW - (RIM_HW - THROAT_HW) * (ly / THROAT_LY);
const MACH0 = { x: 640, y: 80, k: 1 };
const MACH1 = { x: 245, y: 78, k: 0.5 };
const MACH2 = { x: 262, y: 128, k: 0.6 };

const ROWS: { seller: string; cat: Cat; ly: number }[] = [
  { seller: 'Exxon', cat: 'gas', ly: 50 },
  { seller: 'Target', cat: 'shopping', ly: 94 },
  { seller: 'Acme Rent', cat: 'housing', ly: 138 },
  { seller: 'Grocer', cat: 'food', ly: 182 },
];
const JOE_LY = 224;
const DRAWER = { x0: 345, x1: 595, y0: 90, y1: 340 };

const BIN_X: Record<Cat, number> = { housing: 340, food: 540, gas: 740, shopping: 940 };
const BIN_TOP = 445;
const BIN_BOT = 555;
const BIN_W = 150;

// the four example tags of line 2, in the order they drop
const TAGS: { seller: string; amount: string; cat: Cat; w: number; rimX: number; slotY: number; word: string }[] = [
  { seller: 'Exxon', amount: '$50', cat: 'gas', w: 200, rimX: 324, slotY: 130, word: 'gas' },
  { seller: 'Target', amount: '$25', cat: 'shopping', w: 200, rimX: 514, slotY: 200, word: 'shopping' },
  { seller: 'Acme Rent', amount: '$1,000', cat: 'housing', w: 270, rimX: 735, slotY: 270, word: 'housing' },
  { seller: 'Grocer', amount: '$100', cat: 'food', w: 200, rimX: 960, slotY: 340, word: 'food' },
];
const SLOT_X = 150;
const RIM_Y = 60;
const TS = 0.87; // tag scale: 23px text * 0.87 = 20px

// line 0: the hero tag opens into its fields
const FIELDS = [
  { name: 'user', w: 120 },
  { name: 'time', w: 120 },
  { name: 'seller', w: 140 },
  { name: 'amount', w: 160 },
  { name: 'category ?', w: 210 },
];
const FIELD_Y = 318;
const FIELD_X = (() => {
  const gap = 22;
  const total = FIELDS.reduce((a, f) => a + f.w, 0) + gap * (FIELDS.length - 1);
  let x = 640 - total / 2;
  return FIELDS.map((f) => {
    const c = x + f.w / 2;
    x += f.w + gap;
    return c;
  });
})();

// The heap of users' picks for Joes Diner (made-up): an entry per category, each saying how many users picked it.
// Shopping is picked first, so it starts on top; once food has more picks the heap settles with food on top.
const PICKS: Cat[] = ['shopping', 'food', 'food', 'shopping', 'food', 'food', 'food', 'food'];
const TOP_SLOT = { x: 470, y: 150 };
const SECOND_SLOT = { x: 470, y: 198 };
const ENTRY_W: Record<'food' | 'shopping', number> = { food: 186, shopping: 214 };
/** the pile under the two entries, which grows on 'however tall it grows' */
const PILE: { x: number; y: number }[] = (() => {
  const out: { x: number; y: number }[] = [];
  [3, 4].forEach((n, r) => {
    for (let i = 0; i < n; i++) out.push({ x: 470 + (i - (n - 1) / 2) * 58, y: 244 + r * 44 });
  });
  return out;
})();
const TOP_CHIP = TOP_SLOT;

// Wall texture: tiles on the cone that turn slowly with the funnel.
const TILE_ROWS = Array.from({ length: 11 }, (_, r) => 28 + r * 21);
const TILE_COLS = 14;

// ---------------------------------------------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const mach = tl.channel('mach', MACH0);

  // line 0: the tag and its fields
  const hero = tl.channel('hero', 0); // 0 big in the middle, 1 at its slot on the left
  const heroIn = tl.channel('heroIn', 0.3);
  tl.tween(heroIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const fieldWords = ['who', 'when', 'which seller', 'how much', 'does not say'];
  const fields = fieldWords.map((w, i) => {
    const c = tl.channel(`field${i}`, 0);
    tl.tween(c, 1, { at: voice.on(0, w) - 0.05, dur: 0.6, ease: ease.move });
    tl.tween(c, 0, { at: voice.at(1) + 0.15, dur: 0.6, ease: ease.move });
    return c;
  });
  const exLab = tl.channel('exLab', 0);
  tl.tween(exLab, 1, { at: voice.on(0, 'Every') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(exLab, 0, { at: voice.at(1) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hero, 1, { at: voice.at(1) + 0.5, dur: 1.1, ease: ease.move });
  const bins = tl.channel('bins', 0);
  tl.tween(bins, 1, { at: voice.on(0, 'kind') - 0.1, dur: 0.7, ease: ease.enter });

  // line 1: the dictionary
  const funnel = tl.channel('funnel', 0);
  tl.tween(funnel, 1, { at: voice.on(1, 'category service') - 0.05, dur: 1.2, ease: ease.draw });
  const tiles = tl.channel('tiles', 0);
  tl.tween(tiles, 1, { at: voice.on(1, 'dictionary') - 0.05, dur: 1.2, ease: ease.enter });
  const rowW = ROWS.map((r, i) => {
    const c = tl.channel(`row${i}`, 0);
    if (i < 2) tl.tween(c, 1, { at: voice.on(1, r.seller) - 0.05, dur: 0.7, ease: ease.enter });
    else tl.tween(c, 1, { at: voice.on(2, 'reads') + (i - 2) * 0.3, dur: 0.6, ease: ease.enter });
    return c;
  });
  const binPing = CATS.map((c) => tl.channel(`ping-${c}`, 0));
  const ping = (cat: Cat, at: number) => {
    const c = binPing[CATS.indexOf(cat)];
    tl.tween(c, 1, { at, dur: 0.25, ease: ease.enter });
    tl.tween(c, 0, { at: at + 0.4, dur: 0.9, ease: ease.enter });
  };
  ping('gas', voice.on(1, 'gas'));
  ping('shopping', voice.on(1, 'shopping'));
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(1, 'fifty') - 0.05, dur: 1.2, ease: ease.enter });
  const mb = tl.channel('mb', 0);
  tl.tween(mb, 1, { at: voice.on(1, 'twelve') - 0.05, dur: 0.5, ease: ease.pop });
  const numsO = tl.channel('numsO', 1);
  tl.tween(numsO, 0, { at: voice.on(2, 'fall') - 0.4, dur: 0.5, ease: ease.enter });

  // line 2: four tags fall through
  const tagCh = TAGS.map((t, i) => {
    const c = tl.channel(`tag${i}`, i === 1 ? 0 : -1); // -1 off stage left, 0 at slot, 1 on the rim, 2 in its bin
    if (i !== 1) tl.tween(c, 0, { at: voice.at(2) - 0.5 + i * 0.12, dur: 0.7, ease: ease.move });
    const land = voice.on(2, t.word);
    tl.set(c, 1, land - 1.05);
    tl.tween(c, 2, { at: land - 1.0, dur: 1.0, ease: ease.linear });
    return c;
  });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 1, { at: voice.on(2, 'fall') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(stream, 0, { at: voice.on(2, 'deflects'), dur: 0.6, ease: ease.enter });
  const exSell = tl.channel('exSell', 0);
  tl.tween(exSell, 1, { at: voice.at(2) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(exSell, 0, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.enter });
  const reads = tl.channel('reads', 0);
  tl.tween(reads, 1, { at: voice.on(2, 'reads') - 0.05, dur: 1.6, ease: ease.linear });
  const lookup = tl.channel('lookup', 0);
  tl.tween(lookup, 1, { at: voice.on(2, 'One lookup') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lookup, 0, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.enter });
  const trails = tl.channel('trails', 0);
  tl.tween(trails, 1, { at: voice.on(2, 'One lookup') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(trails, 0, { at: voice.end(2) + 0.1, dur: 0.6, ease: ease.enter });

  // line 3: the stranger
  const joe = tl.channel('joe', 0); // 0 off left, 1 at the mouth, 2 jammed in the throat, 3 in the food bin
  tl.tween(joe, 1, { at: voice.on(3, 'stranger') - 0.1, dur: 1.0, ease: ease.move });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(3, 'nobody') - 0.05, dur: 0.9, ease: ease.linear });
  const blank = tl.channel('blank', 0);
  tl.tween(blank, 1, { at: voice.on(3, 'nobody') + 0.5, dur: 0.4, ease: ease.enter });
  const quiet = tl.channel('quiet', 0);
  tl.tween(quiet, 1, { at: voice.at(4), dur: 0.8, ease: ease.enter });
  const notSeeded = tl.channel('notSeeded', 0);
  tl.tween(notSeeded, 1, { at: voice.on(3, 'nobody') + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(notSeeded, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.enter });
  const shrug = tl.channel('shrug', 0);
  tl.tween(shrug, 1, { at: voice.on(3, 'shrugs') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(joe, 2, { at: voice.on(3, 'hangs') - 0.3, dur: 0.7, ease: ease.move });
  const uncat = tl.channel('uncat', 0);
  tl.tween(uncat, 1, { at: voice.on(3, 'uncategorized') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(uncat, 0, { at: voice.on(5, 'writes'), dur: 0.5, ease: ease.enter });
  const joeEx = tl.channel('joeEx', 0);
  tl.tween(joeEx, 1, { at: voice.on(3, 'stranger') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(joeEx, 0, { at: voice.end(5) + 0.1, dur: 0.5, ease: ease.enter });

  // line 4: the crowd's heap
  const drawer = tl.channel('drawer', 0);
  tl.tween(drawer, 1, { at: voice.on(4, 'users') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(drawer, 0, { at: voice.on(5, 'writes') - 0.2, dur: 0.8, ease: ease.move });
  const votes = tl.channel('votes', 0);
  tl.tween(votes, 1, { at: voice.on(4, 'Every') - 0.05, dur: voice.on(4, 'sits') - voice.on(4, 'Every') - 0.2, ease: ease.linear });
  const heapLab = tl.channel('heapLab', 0);
  tl.tween(heapLab, 1, { at: voice.on(4, 'heap') - 0.05, dur: 0.5, ease: ease.enter });
  const settle = tl.channel('settle', 0);
  tl.tween(settle, 1, { at: voice.on(4, 'sits') - 0.05, dur: 0.6, ease: ease.pop });
  const peek = tl.channel('peek', 0);
  tl.tween(peek, 1, { at: voice.on(4, 'top pick') - 0.05, dur: 0.5, ease: ease.pop });
  const o1 = tl.channel('o1', 0);
  tl.tween(o1, 1, { at: voice.on(4, 'one step') - 0.05, dur: 0.5, ease: ease.enter });
  const tap = tl.channel('tap', 0);
  tl.tween(tap, 1, { at: voice.on(4, 'one step') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(tap, 2, { at: voice.on(4, 'tall') - 0.05 + 0.5, dur: 0.4, ease: ease.move });
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.on(4, 'however') - 0.05, dur: 1.0, ease: ease.linear });
  const heapO = tl.channel('heapO', 1);
  tl.tween(heapO, 0, { at: voice.on(5, 'writes') - 0.3, dur: 0.6, ease: ease.enter });

  // line 5: the crowd says food
  const chip = tl.channel('chip', 0); // top chip flies to the throat
  tl.tween(chip, 1, { at: voice.on(5, 'crowd') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(chip, 2, { at: voice.on(5, 'writes') - 0.05, dur: 0.7, ease: ease.move });
  const joeRow = tl.channel('joeRow', 0);
  tl.tween(joeRow, 1, { at: voice.on(5, 'writes') - 0.05, dur: 0.9, ease: ease.enter });
  const pin = tl.channel('pin', 0);
  tl.tween(pin, 1, { at: voice.after(5, 'down') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(pin, 0, { at: voice.end(5) + 0.15, dur: 0.5, ease: ease.enter });
  const joe2 = tl.channel('joe2', 0);
  tl.tween(joe2, 1, { at: voice.on(5, 'next') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(joe, 3, { at: voice.on(5, 'finally') - 0.15, dur: 1.0, ease: ease.move });

  // line 6: bins become meters, the template
  const marksO = tl.channel('marksO', 1);
  tl.tween(marksO, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  const morph = tl.channel('morph', 0);
  tl.tween(morph, 1, { at: voice.at(6) + 0.3, dur: 1.6, ease: ease.move });
  tl.tween(mach, MACH1, { at: voice.at(6) + 0.2, dur: 1.6, ease: ease.move });
  const tower = tl.channel('tower', 0);
  tl.tween(tower, 1, { at: voice.on(6, 'hundred') - 0.05, dur: 1.0, ease: ease.enter });
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: voice.after(6, 'rows') - 0.1, dur: 0.6, ease: ease.draw });
  const income = tl.channel('income', 0);
  tl.tween(income, 1, { at: voice.on(6, 'template') - 0.05, dur: 0.5, ease: ease.enter });
  const lineWords: Record<Cat, string> = { housing: 'forty', food: 'twenty', gas: 'ten', shopping: 'twenty#2' };
  const pctO = tl.channel('pctO', 1);
  tl.tween(pctO, 0, { at: voice.end(7) + 0.1, dur: 0.6, ease: ease.enter });
  const fourOf = tl.channel('fourOf', 0);
  tl.tween(fourOf, 1, { at: voice.on(6, 'forty') - 0.05, dur: 0.5, ease: ease.enter });
  const lines = CATS.map((c) => {
    const ch = tl.channel(`line-${c}`, 0);
    tl.tween(ch, 1, { at: voice.on(6, lineWords[c]) - 0.05, dur: 0.7, ease: ease.move });
    return ch;
  });

  // line 7: only exceptions are saved
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: voice.on(7, 'Only') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(focus, 0, { at: voice.end(7) + 0.1, dur: 0.6, ease: ease.enter });
  const foodUp = tl.channel('foodUp', 0);
  tl.tween(foodUp, 1, { at: voice.on(7, 'change') - 0.05, dur: 1.0, ease: ease.move });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(7, 'stored') - 0.05, dur: 0.5, ease: ease.pop });
  const computed = tl.channel('computed', 0);
  tl.tween(computed, 1, { at: voice.on(7, 'computed') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(computed, 0, { at: voice.end(7) + 0.1, dur: 0.5, ease: ease.enter });
  const saved = tl.channel('saved', 0);
  tl.tween(saved, 1, { at: voice.on(7, 'saved') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(saved, 0, { at: voice.on(7, 'saved') + 0.3, dur: 0.6, ease: ease.enter });
  const mult = tl.channel('mult', 0);
  tl.tween(mult, 1, { at: voice.on(7, 'ten') - 0.05, dur: 0.6, ease: ease.enter });
  const towerO = tl.channel('towerO', 1);
  tl.tween(towerO, 0, { at: voice.end(7) + 0.1, dur: 0.6, ease: ease.enter });

  // line 8: the three ideas
  tl.tween(mach, MACH2, { at: voice.at(8) - 0.6, dur: 1.4, ease: ease.move });
  const gDict = tl.channel('gDict', 0);
  tl.tween(gDict, 1, { at: voice.on(8, 'dictionary') - 0.05, dur: 0.5, ease: ease.enter });
  const gCrowd = tl.channel('gCrowd', 0);
  tl.tween(gCrowd, 1, { at: voice.on(8, 'crowd') - 0.05, dur: 0.6, ease: ease.move });
  const gTpl = tl.channel('gTpl', 0);
  tl.tween(gTpl, 1, { at: voice.on(8, 'template') - 0.05, dur: 0.5, ease: ease.enter });
  const bell = tl.channel('bell', 0);
  tl.tween(bell, 1, { at: voice.on(8, 'Next') - 0.05, dur: 0.6, ease: ease.pop });

  return {
    tl, life, mach, hero, heroIn, fields, exLab, bins, funnel, tiles, rowW, binPing, count, mb, numsO, tagCh, exSell, reads,
    lookup, trails, joe, scan, blank, shrug, uncat, joeEx, drawer, votes, heapLab, settle, peek, o1, heapO, chip, joeRow, pin,
    joe2, marksO, morph, tower, cross, income, lines, focus, foodUp, stamp, computed, saved, mult, towerO, gDict, gCrowd,
    gTpl, bell, notSeeded, quiet, stream, tap, grow, fourOf, pctO,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const mach = s.get(scene.mach);
  const shrug = s.get(scene.shrug);
  const wob = shrug > 0 && shrug < 1 ? Math.sin(shrug * Math.PI * 4) * 3.2 * (1 - shrug) : 0;
  const M = (lx: number, ly: number): [number, number] => [mach.x + lx * mach.k, mach.y + ly * mach.k];
  const small = clamp((mach.k - 0.66) / 0.3); // 1 at full size, 0 when tucked into the corner

  const hero = s.get(scene.hero);
  const heroIn = s.get(scene.heroIn);
  const fields = scene.fields.map((c) => s.get(c));
  const exLab = s.get(scene.exLab);
  const bins = s.get(scene.bins);
  const funnel = s.get(scene.funnel);
  const tiles = s.get(scene.tiles);
  const rowW = scene.rowW.map((c) => s.get(c));
  const ping = scene.binPing.map((c) => s.get(c));
  const count = s.get(scene.count);
  const mb = s.get(scene.mb);
  const numsO = s.get(scene.numsO);
  const tagP = scene.tagCh.map((c) => s.get(c));
  const exSell = s.get(scene.exSell);
  const reads = s.get(scene.reads);
  const lookup = s.get(scene.lookup);
  const trails = s.get(scene.trails);
  const joe = s.get(scene.joe);
  const scan = s.get(scene.scan);
  const blank = s.get(scene.blank);
  const notSeeded = s.get(scene.notSeeded);
  const quiet = s.get(scene.quiet);
  const uncat = s.get(scene.uncat);
  const joeEx = s.get(scene.joeEx);
  const drawer = s.get(scene.drawer);
  const votes = s.get(scene.votes);
  const heapLab = s.get(scene.heapLab);
  const settle = s.get(scene.settle);
  const peek = s.get(scene.peek);
  const o1 = s.get(scene.o1);
  const heapO = s.get(scene.heapO);
  const chip = s.get(scene.chip);
  const joeRow = s.get(scene.joeRow);
  const pin = s.get(scene.pin);
  const joe2 = s.get(scene.joe2);
  const marksO = s.get(scene.marksO);
  const morph = s.get(scene.morph);
  const tower = s.get(scene.tower);
  const cross = s.get(scene.cross);
  const income = s.get(scene.income);
  const lines = scene.lines.map((c) => s.get(c));
  const focus = s.get(scene.focus);
  const foodUp = s.get(scene.foodUp);
  const stamp = s.get(scene.stamp);
  const computed = s.get(scene.computed);
  const saved = s.get(scene.saved);
  const mult = s.get(scene.mult);
  const towerO = s.get(scene.towerO);
  const gDict = s.get(scene.gDict);
  const gCrowd = s.get(scene.gCrowd);
  const gTpl = s.get(scene.gTpl);
  const bell = s.get(scene.bell);
  const stream = s.get(scene.stream);
  const tap = s.get(scene.tap);
  const grow = s.get(scene.grow);
  const fourOf = s.get(scene.fourOf);
  const pctO = s.get(scene.pctO);

  // ------------------------------------------------------------------------------------------------------------
  // the machine: drawer (behind), funnel, wall rows
  // ------------------------------------------------------------------------------------------------------------
  const machEls: ReactElement[] = [];
  const drawerOut = Math.max(drawer * heapO, gCrowd);
  if (drawerOut > 0.001) {
    const slide = (1 - smooth(drawerOut)) * -230;
    const chipsEls: ReactElement[] = [];
    const live = drawer * heapO > 0.001;
    // picks arrive one by one; an entry appears with its first pick and counts up
    const nArrived = { food: 0, shopping: 0 };
    PICKS.forEach((c, i) => {
      const p = live ? stag(votes, i, PICKS.length, 2.5) : 1;
      if (p >= 1) nArrived[c as 'food' | 'shopping'] += 1;
      if (!live || p <= 0.001 || p >= 1) return;
      const settled = c === 'food' ? SECOND_SLOT : TOP_SLOT;
      const from = { x: 720, y: 40 + hash(i) * 140 };
      const x = lerp(from.x, settled.x, smooth(p));
      const y = lerp(from.y, settled.y, smooth(p)) - Math.sin(Math.PI * p) * 50;
      chipsEls.push(<rect key={`p${i}`} x={x - 22} y={y - 12} width={44} height={24} rx={6} fill={CAT_COLOR[c]} stroke={CAT_HI[c]} strokeWidth={2} opacity={clamp(p * 4)} />);
    });
    const st = live ? smooth(settle) : 1;
    const slotOf = (c: 'food' | 'shopping') => {
      const a0 = c === 'food' ? SECOND_SLOT : TOP_SLOT;
      const a1 = c === 'food' ? TOP_SLOT : SECOND_SLOT;
      return { x: a0.x + (c === 'food' ? 1 : -1) * Math.sin(Math.PI * st) * 60, y: lerp(a0.y, a1.y, st) };
    };
    // the pile below grows, and reading the top stays one step
    const g = live ? grow : 1;
    PILE.forEach((q, i) => {
      const a = stag(g, i, PILE.length, 2);
      if (a <= 0.001) return;
      chipsEls.push(<rect key={`pile${i}`} x={q.x - 25} y={q.y - 14 + (1 - a) * -30} width={50} height={28} rx={6} fill="#3a404c" stroke="#8a93a3" strokeWidth={1.5} opacity={a} />);
    });
    (['shopping', 'food'] as const).forEach((c) => {
      const n = nArrived[c];
      if (n === 0) return;
      if (c === 'food' && chip > 0.001 && live) return; // it is flying to the throat
      const pos = slotOf(c);
      const w = ENTRY_W[c];
      const lit = c === 'food' ? peek : 0;
      chipsEls.push(
        <g key={`entry-${c}`}>
          {lit > 0.001 && <Glow id={ID} name="glow-food" x={pos.x} y={pos.y} r={120} opacity={lit} />}
          <rect x={pos.x - w / 2} y={pos.y - 19} width={w} height={38} rx={9} fill={CAT_COLOR[c]} stroke={c === 'food' ? '#d8ffe8' : CAT_HI[c]} strokeWidth={1.5 + lit * 2} />
          {small > 0.5 && (
            <text x={pos.x} y={pos.y + 1} textAnchor="middle" dominantBaseline="middle" fontSize={22} fontWeight={800} fill="#0b1a14">
              {`${c} · ${n} user${n === 1 ? '' : 's'}`}
            </text>
          )}
        </g>,
      );
    });
    machEls.push(
      <g key="drawer" transform={`translate(${slide} 0)`} opacity={drawer * heapO > 0.001 ? 1 : gCrowd}>
        <rect x={DRAWER.x0} y={DRAWER.y0} width={DRAWER.x1 - DRAWER.x0} height={DRAWER.y1 - DRAWER.y0} rx={16} fill="#141a24" stroke="#8b97aa" strokeWidth={3} />
        <rect x={DRAWER.x1 - 14} y={(DRAWER.y0 + DRAWER.y1) / 2 - 30} width={8} height={60} rx={4} fill="#8b97aa" />
        {gCrowd > 0.001 && !live && <Glow id={ID} name="glow-food" x={470} y={230} r={200} opacity={gCrowd * 0.8} />}
        {chipsEls}
      </g>,
    );
  }

  if (funnel > 0.001) {
    const draw = smooth(funnel);
    const yCut = THROAT_LY * 1.25 * draw; // the funnel grows down from its rim
    const tileEls: ReactElement[] = [];
    if (tiles > 0.001) {
      TILE_ROWS.forEach((ly, r) => {
        if (ly > yCut) return;
        const h = hw(ly);
        for (let j = 0; j < TILE_COLS; j++) {
          const a = (j / TILE_COLS) * Math.PI * 2 + life * 0.12 + r * 0.37;
          const c = Math.cos(a);
          if (c < 0.15) continue;
          const x = Math.sin(a) * h * 0.94;
          const w = 16 * c * (h / RIM_HW) + 4;
          const cat = CATS[Math.floor(hash(r * 31 + j) * 4)];
          const o = stag(tiles, r, TILE_ROWS.length, 3) * (0.25 + 0.45 * c);
          tileEls.push(
            <g key={`${r}-${j}`} opacity={o}>
              <rect x={x - w} y={ly - 3} width={w * 1.5} height={5} rx={2.5} fill="#cfd7e4" opacity={0.55} />
              <circle cx={x + w * 0.85} cy={ly - 0.5} r={2.8 * (0.6 + 0.4 * c)} fill={CAT_COLOR[cat]} />
            </g>,
          );
        }
      });
    }
    const cone = `M${-RIM_HW},0 L${-THROAT_HW},${THROAT_LY} L${-SPOUT_HW},${SPOUT_LY} L${SPOUT_HW},${SPOUT_LY} L${THROAT_HW},${THROAT_LY} L${RIM_HW},0 Z`;
    machEls.push(
      <g key="funnel" opacity={clamp(funnel * 3)}>
        <clipPath id={`${ID}-grow`}>
          <rect x={-RIM_HW - 20} y={-RIM_RY - 10} width={RIM_HW * 2 + 40} height={yCut + RIM_RY + 10} />
        </clipPath>
        <g clipPath={`url(#${ID}-grow)`}>
          <ellipse cx={0} cy={0} rx={RIM_HW} ry={RIM_RY} fill="#0c1016" />
          <path d={cone} fill={`url(#${ID}-cone)`} stroke="#93a2b8" strokeWidth={3} strokeLinejoin="round" />
          <path d={cone} fill={`url(#${ID}-coneSide)`} />
          <Glow id={ID} name="glowGold" x={0} y={130} r={360} opacity={gDict * 0.7} />
          {tileEls}
          <path d={`M${-RIM_HW + 40},18 L${-THROAT_HW - 4},${THROAT_LY - 10}`} stroke="#fff" strokeOpacity={0.14} strokeWidth={10} strokeLinecap="round" />
          <rect x={-THROAT_HW - 8} y={THROAT_LY - 12} width={(THROAT_HW + 8) * 2} height={20} rx={6} fill={`url(#${ID}-steelH)`} stroke="#c9d1dc" strokeWidth={1.5} />
        </g>
        <ellipse cx={0} cy={0} rx={RIM_HW} ry={RIM_RY} fill="none" stroke="#c4cfdf" strokeWidth={4} opacity={0.9} />
        <ellipse cx={0} cy={0} rx={RIM_HW - 10} ry={RIM_RY - 6} fill="none" stroke="#fff" strokeWidth={2} opacity={0.15} />
      </g>,
    );
    // the written rows
    const rowFlash = (i: number) => {
      const p = stag(reads, i, 4, 1.6);
      return Math.sin(Math.PI * p);
    };
    ROWS.forEach((r, i) => {
      const w = rowW[i];
      if (w <= 0.001) return;
      const f = rowFlash(i);
      const op = clamp(w * 2) * small * (1 - quiet);
      machEls.push(
        <g key={`row${i}`}>
          {Math.max(f, trails) > 0.01 && <rect x={-hw(r.ly) + 12} y={r.ly - 17} width={(hw(r.ly) - 12) * 2} height={34} rx={10} fill={CAT_COLOR[r.cat]} opacity={0.35 * Math.max(f, trails * small)} />}
          {op > 0.001 && (
            <text x={0} y={r.ly + 1} textAnchor="middle" dominantBaseline="middle" fontSize={25} fontWeight={700} fontFamily="inherit" opacity={op} stroke="#07080c" strokeWidth={5} strokeOpacity={0.8} paintOrder="stroke" strokeLinejoin="round">
              <tspan fill={INK}>{r.seller}</tspan>
              <tspan fill={CAT_HI[r.cat]}>{` → ${r.cat}`}</tspan>
            </text>
          )}
          {op < 0.999 && (
            <g opacity={clamp(w * 2) * (1 - op)}>
              <rect x={-70} y={r.ly - 4} width={84} height={8} rx={4} fill="#cfd7e4" opacity={0.6} />
              <rect x={22} y={r.ly - 4} width={48} height={8} rx={4} fill={CAT_COLOR[r.cat]} opacity={0.95} />
            </g>
          )}
        </g>,
      );
    });
    // the blank row for the stranger, then the crowd's answer written in it
    if (blank > 0.001 || joeRow > 0.001) {
      const h = hw(JOE_LY);
      const op = small;
      machEls.push(
        <g key="joeRow">
          {joeRow < 0.999 && <rect x={-h + 10} y={JOE_LY - 16} width={(h - 10) * 2} height={32} rx={9} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="7 6" opacity={blank * (1 - joeRow)} />}
          {joeRow > 0.001 && op > 0.001 && (
            <text x={0} y={JOE_LY + 1} textAnchor="middle" dominantBaseline="middle" fontSize={21} fontWeight={700} opacity={clamp(joeRow * 2) * op} stroke="#07080c" strokeWidth={5} strokeOpacity={0.8} paintOrder="stroke">
              <tspan fill={INK}>Joes Diner</tspan>
              <tspan fill={CAT_HI.food}> → food</tspan>
            </text>
          )}
          {joeRow > 0.001 && op <= 0.001 && <rect x={-40} y={JOE_LY - 4} width={80} height={8} rx={4} fill={CAT_COLOR.food} opacity={0.8} />}
          {joeRow > 0.001 && joeRow < 1 && <rect x={-h + 10} y={JOE_LY - 16} width={(h - 10) * 2} height={32} rx={9} fill={CAT_COLOR.food} opacity={0.4 * Math.sin(Math.PI * joeRow)} />}
        </g>,
      );
    }
    // the scan that finds nothing
    if (scan > 0.001 && scan < 1) {
      const ly = lerp(30, JOE_LY, scan);
      machEls.push(<rect key="scan" x={-hw(ly) + 6} y={ly - 2} width={(hw(ly) - 6) * 2} height={4} rx={2} fill="#e8eef8" opacity={0.7} />);
    }
  }

  // ------------------------------------------------------------------------------------------------------------
  // the bins, which become meters
  // ------------------------------------------------------------------------------------------------------------
  const binEls: ReactElement[] = [];
  const m = smooth(morph);
  const foodLine = 120 + 30 * smooth(foodUp);
  CATS.forEach((c, i) => {
    if (bins <= 0.001) return;
    const x = lerp(BIN_X[c], METER_X[c], m);
    const w = lerp(BIN_W, METER_W, m);
    const top = lerp(BIN_TOP, METER_TOP, m);
    const bot = lerp(BIN_BOT, METER_BOT, m);
    const dim = c === 'food' ? 0 : focus * 0.85;
    const pg = ping[i];
    binEls.push(
      <g key={`bin-${c}`} opacity={bins}>
        <Glow id={ID} name={`glow-${c}`} x={x} y={(top + bot) / 2} r={150} opacity={Math.max(pg, gTpl * 0.6, trails * 0.8)} />
        <Meter id={ID} cat={c} x={x} top={top} bottom={bot} w={w} level={bot} dim={dim} />
      </g>,
    );
    const nameY = lerp(BIN_TOP + 32, METER_TOP - 24, m);
    binEls.push(
      <Label key={`name-${c}`} x={x} y={nameY} size={28} color={CAT_HI[c]} opacity={bins * (1 - dim * 0.5)}>
        {c}
      </Label>,
    );
    // template line
    const lp = lines[i];
    if (lp > 0.001) {
      const dollars = c === 'food' ? foodLine : INCOME * TEMPLATE[c];
      const y = lerp(METER_BOT, meterY(dollars), smooth(lp));
      const shown = c === 'food' && foodUp > 0.001 ? `$${Math.round(dollars)}` : `$${INCOME * TEMPLATE[c]}`;
      binEls.push(
        <g key={`line-${c}`} opacity={1 - dim * 0.6}>
          <BudgetLine x={x} w={w} y={y} color={c === 'food' && stamp > 0.01 ? GOLD_HI : CAT_HI[c]} grow={clamp(lp * 2)} />
          <Label x={x} y={y + 24} size={26} color={INK} opacity={clamp(lp * 2) * (c === 'food' ? 1 : 1 - focus)}>
            {shown}
          </Label>
          <Label x={x} y={y + 54} size={24} color={c === 'food' && foodUp > 0.5 ? GOLD_HI : CAT_HI[c]} opacity={pctO * clamp(lp * 2) * (c === 'food' ? Math.abs(1 - 2 * smooth(foodUp)) : 1)}>
            {c === 'food' && foodUp > 0.5 ? 'your number' : `${Math.round(TEMPLATE[c] * 100)}%`}
          </Label>
        </g>,
      );
    }
  });
  // the food override: made-up change, gold stamp
  if (stamp > 0.001) {
    const x = METER_X.food;
    const y = meterY(foodLine);
    binEls.push(
      <g key="stamp">
        <g transform={`translate(${x + 40} ${y - 38}) rotate(-10) scale(${0.6 + 0.4 * stamp + saved * 0.15})`} opacity={clamp(stamp * 2)}>
          <rect x={-52} y={-22} width={104} height={44} rx={8} fill="#2b2209" stroke={GOLD_HI} strokeWidth={3} />
          <text x={0} y={2} textAnchor="middle" dominantBaseline="middle" fontSize={26} fontWeight={800} fill={GOLD_HI}>
            saved
          </text>
        </g>
        <Label x={x} y={y + 82} size={22} color={DIM} opacity={clamp(foodUp * 2) * stamp}>
          (made-up)
        </Label>
      </g>,
    );
  }
  if (computed > 0.001) {
    // one word names it; the gears mark the other two defaults
    (['housing', 'gas', 'shopping'] as Cat[]).forEach((c) => {
      const y = meterY(INCOME * TEMPLATE[c]);
      const x = METER_X[c];
      binEls.push(
        <g key={`gear-${c}`} transform={`translate(${x} ${y - 24}) rotate(${life * 30})`} opacity={computed * 0.9}>
          {Array.from({ length: 6 }, (_, k) => (
            <rect key={k} x={-3} y={-13} width={6} height={7} rx={1.5} fill={DIM} transform={`rotate(${k * 60})`} />
          ))}
          <circle r={9} fill={DIM} />
          <circle r={3.5} fill="#11151c" />
        </g>,
      );
    });
    binEls.push(
      <Label key="computedLab" x={METER_X.housing} y={METER_TOP - 62} size={26} color={DIM} opacity={computed}>
        computed
      </Label>,
    );
  }

  // ------------------------------------------------------------------------------------------------------------
  // tags
  // ------------------------------------------------------------------------------------------------------------
  const tagEls: ReactElement[] = [];
  const binMarks: Record<Cat, number> = { housing: 0, food: 0, gas: 0, shopping: 0 };
  const [throatX, throatY] = M(0, THROAT_LY - 8);
  const [spoutX, spoutY] = M(0, SPOUT_LY + 10);
  /** path from the rim, down the funnel and out of the spout into a bin */
  const fall = (u: number, fromX: number, fromY: number, cat: Cat): { x: number; y: number; r: number } => {
    const bx = BIN_X[cat];
    if (u < 0.5) {
      const v = smooth(u / 0.5);
      return { x: lerp(fromX, throatX, v), y: lerp(fromY, throatY, v * v), r: 0 };
    }
    if (u < 0.65) {
      const v = (u - 0.5) / 0.15;
      return { x: throatX, y: lerp(throatY, spoutY, v), r: 0 };
    }
    const v = smooth((u - 0.65) / 0.35);
    return { x: lerp(spoutX, bx, v), y: lerp(spoutY, BIN_BOT - 34, v) - Math.sin(Math.PI * v) * 24, r: (bx - spoutX) * 0.03 * Math.sin(Math.PI * v) };
  };

  // the hero tag of line 0, which becomes the Target tag of line 2
  TAGS.forEach((t, i) => {
    const p = tagP[i];
    if (i === 1 && p <= 0.0001 && hero < 1) {
      const x = lerp(640, SLOT_X, smooth(hero));
      const y = lerp(178, t.slotY, smooth(hero));
      const sc = lerp(1.9, TS, smooth(hero));
      tagEls.push(<Tag key="hero" id={ID} x={x} y={y} seller={t.seller} amount={t.amount} scale={sc * (0.85 + 0.15 * heroIn)} opacity={heroIn} w={t.w} glow={0.6 * (1 - hero)} />);
      return;
    }
    if (p <= -0.999) return;
    if (p < 0) {
      tagEls.push(<Tag key={`t${i}`} id={ID} x={lerp(-160, SLOT_X, smooth(p + 1))} y={t.slotY} seller={t.seller} amount={t.amount} scale={TS} w={t.w} opacity={clamp((p + 1) * 3)} />);
      return;
    }
    if (p <= 1) {
      // waiting in the column beside the funnel; the dictionary reads its seller from there
      tagEls.push(<Tag key={`t${i}`} id={ID} x={SLOT_X} y={t.slotY} seller={t.seller} amount={t.amount} scale={TS} w={t.w} />);
      const f = Math.sin(Math.PI * stag(reads, i, 4, 1.6));
      if (f > 0.01) {
        const [rx, ry] = M(-hw(ROWS[i].ly) + 24, ROWS[i].ly);
        tagEls.push(<line key={`read${i}`} x1={SLOT_X + (t.w * TS) / 2 + 6} y1={t.slotY} x2={rx} y2={ry} stroke={CAT_HI[t.cat]} strokeWidth={3} opacity={f} strokeLinecap="round" />);
      }
      return;
    }
    if (p < 2) {
      const q = p - 1;
      if (q < 0.4) {
        // a hop from the column up into the middle of the funnel's mouth
        const v = smooth(q / 0.4);
        tagEls.push(<Tag key={`t${i}`} id={ID} x={lerp(SLOT_X, 640, v)} y={lerp(t.slotY, RIM_Y + 20, v) - Math.sin(Math.PI * v) * 60} seller={t.seller} amount={t.amount} scale={TS} w={t.w} />);
        return;
      }
      const u = (q - 0.4) / 0.6;
      const f = fall(u, 640, RIM_Y + 20, t.cat);
      const into = clamp((u - 0.85) / 0.15);
      tagEls.push(<Tag key={`t${i}`} id={ID} x={f.x} y={f.y} rot={f.r} seller={t.seller} amount={t.amount} scale={TS} w={t.w} opacity={1 - into} tone={u > 0.5 ? CAT_COLOR[t.cat] : undefined} />);
      if (into > 0) tagEls.push(<TagMark key={`m${i}`} x={f.x} y={f.y} opacity={into} color={CAT_COLOR[t.cat]} />);
      return;
    }
    binMarks[t.cat] += 1;
  });
  // Joes Diner: the stranger. It waits on the left, then jams in the throat.
  let joePos: { x: number; y: number; o: number } | null = null;
  if (joe > 0.001) {
    let x: number;
    let y: number;
    let rot = 0;
    let tone: string | undefined = 'grey';
    let o = 1;
    if (joe <= 1) {
      x = lerp(-160, SLOT_X, smooth(joe));
      y = 200;
    } else if (joe <= 2) {
      const v = smooth(joe - 1);
      x = lerp(SLOT_X, throatX, v) + wob * 2;
      y = lerp(200, throatY + 4, v) - Math.sin(Math.PI * v) * 150;
      rot = 7 * v;
    } else {
      const u = 0.5 + (joe - 2) * 0.5;
      const f = fall(u, 640, RIM_Y, 'food');
      x = f.x;
      y = f.y;
      rot = 7 * (1 - (joe - 2)) + f.r;
      tone = CAT_COLOR.food;
      o = 1 - clamp((joe - 2 - 0.7) / 0.3);
      if (joe > 2.7 && joe < 3) tagEls.push(<TagMark key="joeMark" x={x} y={y} opacity={1 - o} color={CAT_COLOR.food} />);
    }
    if (joe >= 2 && joeRow > 0.5) tone = CAT_COLOR.food;
    joePos = { x, y, o: joe >= 2 ? 1 - clamp((joe - 2) * 3) : clamp(joe * 2 - 0.6) };
    if (joe >= 3) binMarks.food += 1;
    else tagEls.push(<Tag key="joe" id={ID} x={x} y={y} rot={rot} seller="Joes Diner" amount="$18" scale={TS} w={230} tone={tone} opacity={o} />);
  }
  if (joe2 > 0.001) {
    const u = joe2;
    if (u < 1) {
      const enter = clamp(u / 0.25);
      const f = u < 0.25 ? { x: lerp(640, 640, enter), y: lerp(-40, RIM_Y, enter), r: 0 } : fall((u - 0.25) / 0.75, 640, RIM_Y, 'food');
      const into = clamp((u - 0.9) / 0.1);
      tagEls.push(<Tag key="joe2" id={ID} x={f.x + 40 * clamp((u - 0.25) * 4) * (1 - clamp((u - 0.55) * 4))} y={f.y} rot={f.r} seller="Joes Diner" amount="$18" scale={TS} w={230} opacity={(1 - into) * clamp(u * 8)} />);
      if (into > 0) tagEls.push(<TagMark key="joe2m" x={f.x} y={f.y} opacity={into} color={CAT_COLOR.food} />);
    } else binMarks.food += 1;
  }

  // most transactions: a steady stream of anonymous tags falling straight through
  if (stream > 0.001) {
    for (let k = 0; k < 6; k++) {
      const u = (life * 0.55 + k / 6) % 1;
      const cat = CATS[Math.floor(hash(k * 7 + Math.floor(life * 0.55 + k / 6)) * 4)];
      const f = fall(u, 640 + (hash(k + 3) - 0.5) * 300, RIM_Y + 10, cat);
      tagEls.push(<TagMark key={`s${k}`} x={f.x} y={f.y} opacity={stream * smooth(u * 8) * (1 - smooth((u - 0.88) * 8))} color={u > 0.5 ? CAT_COLOR[cat] : GOLD} />);
    }
  }

  // marks resting in the bins
  if (marksO > 0.001 && morph < 0.5) {
    CATS.forEach((c) => {
      for (let k = 0; k < binMarks[c]; k++) {
        const bob = Math.sin(life * 1.4 + k + c.length) * 1.5;
        tagEls.push(<TagMark key={`bm-${c}-${k}`} x={BIN_X[c] + (k % 2 ? 22 : -18)} y={BIN_BOT - 22 - k * 20 + bob} opacity={marksO} color={CAT_COLOR[c]} />);
      }
    });
  }

  // the top pick: lit, read with one touch, then flown to the throat and dissolved into the new row
  const chipEls: ReactElement[] = [];
  if (drawer > 0.001) {
    const slide = (1 - smooth(drawer * (chip > 0 ? 1 : heapO))) * -230;
    const [cx0, cy0] = M(TOP_CHIP.x + slide, TOP_CHIP.y);
    if (chip > 0.001 && chip < 2) {
      const [jx, jy] = M(0, JOE_LY);
      let x = cx0;
      let y = cy0;
      let o = 1;
      if (chip <= 1) {
        const v = smooth(chip);
        x = lerp(cx0, throatX + 70, v);
        y = lerp(cy0, throatY - 34, v) - Math.sin(Math.PI * v) * 60;
      } else {
        const v = smooth(chip - 1);
        x = lerp(throatX + 70, jx, v);
        y = lerp(throatY - 34, jy, v);
        o = 1 - v;
      }
      const w = lerp(ENTRY_W.food, 92, smooth(chip * 1.5));
      chipEls.push(
        <g key="topchip" opacity={o}>
          <Glow id={ID} name="glow-food" x={x} y={y} r={90} opacity={peek} />
          <rect x={x - w / 2} y={y - 18} width={w} height={36} rx={8} fill={CAT_COLOR.food} stroke="#d8ffe8" strokeWidth={peek * 3 + 1} />
          <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="middle" fontSize={24} fontWeight={800} fill="#0b2015">
            {chip < 0.35 ? 'food · 6 users' : 'food'}
          </text>
        </g>,
      );
    }
    // a hand touches the top once, and again when the pile has grown
    if (tap > 0.001 && chip <= 0.001) {
      const touch = Math.sin(Math.PI * (tap - Math.floor(tap)));
      chipEls.push(
        <g key="hand" transform={`translate(${cx0 + ENTRY_W.food / 2 + 10 - touch * 12} ${cy0 - 34 + touch * 14})`} opacity={clamp(tap * 3) * heapO}>
          <path d="M0,0 l-16,10 a4,4 0 0 0 4,7 l12,-5 l2,10 a6,6 0 0 0 7,5 l12,-3 v-16 z" fill="#e9d5c0" stroke="#8b7764" strokeWidth={1.5} transform="rotate(20)" />
        </g>,
      );
    }
  }

  // ------------------------------------------------------------------------------------------------------------
  // labels and numbers on the stage
  // ------------------------------------------------------------------------------------------------------------
  const labs: ReactElement[] = [];
  // line 0: fields
  FIELDS.forEach((f, i) => {
    const p = fields[i];
    if (p <= 0.001) return;
    const v = smooth(p);
    const x = lerp(640, FIELD_X[i], v);
    const y = lerp(178, FIELD_Y, v);
    const empty = i === 4;
    labs.push(
      <g key={`field${i}`} opacity={clamp(p * 2)} transform={`translate(${x} ${y}) scale(${0.5 + 0.5 * v})`}>
        {empty && <rect x={-f.w / 2 - 8} y={-30} width={f.w + 16} height={60} rx={16} fill={`url(#${ID}-glowAmber)`} opacity={0.5 + 0.3 * Math.sin(life * 3)} />}
        <rect x={-f.w / 2} y={-24} width={f.w} height={48} rx={12} fill={empty ? 'none' : '#1f1a0c'} stroke={empty ? GOLD_HI : GOLD} strokeWidth={empty ? 3 : 2.5} strokeDasharray={empty ? '8 6' : undefined} />
        <text x={0} y={1} textAnchor="middle" dominantBaseline="middle" fontSize={26} fontWeight={700} fill={empty ? GOLD_HI : INK}>
          {f.name}
        </text>
      </g>,
    );
  });
  labs.push(
    <Label key="exLab" x={640} y={100} size={22} color={DIM} opacity={exLab}>
      (an example)
    </Label>,
  );
  // line 1: counters
  if (count > 0.001 && numsO > 0.001) {
    labs.push(
      <g key="nums" opacity={numsO}>
        <Label x={1110} y={150} size={72} color={GOLD_HI} weight={800}>
          {fmt(Math.round((50000 * count) / 100) * 100)}
        </Label>
        <Label x={1110} y={204} size={28}>
          sellers
        </Label>
        <Label x={1110} y={286} size={60} color={INK} weight={800} opacity={mb}>
          ≈ 12 MB
        </Label>
      </g>,
    );
  }
  labs.push(
    <Label key="exSell" x={SLOT_X} y={84} size={24} color={DIM} opacity={exSell}>
      example sellers
    </Label>,
  );
  labs.push(
    <Label key="lookup" x={1110} y={372} size={30} color={INK} opacity={lookup}>
      one lookup each
    </Label>,
  );
  // line 3
  if (joeEx > 0.001) {
    const [, jy] = M(0, JOE_LY);
    if (joePos) {
      labs.push(
        <Label key="joeEx" x={joePos.x} y={joePos.y + 54} size={22} color={DIM} opacity={joeEx * joePos.o}>
          an example
        </Label>,
      );
    }
    labs.push(
      <Label key="notSeeded" x={M(hw(JOE_LY), 0)[0] + 22} y={jy} size={26} color={DIM} anchor="start" opacity={notSeeded * small}>
        not seeded
      </Label>,
    );
  }
  labs.push(
    <Label key="uncat" x={throatX - 150} y={throatY + 2} size={28} color={INK} anchor="end" opacity={uncat}>
      uncategorized
    </Label>,
  );
  // line 4: the heap's labels
  if (drawer * heapO > 0.001) {
    const [dx, dy0] = M((DRAWER.x0 + DRAWER.x1) / 2, DRAWER.y0);
    const [, dy1] = M(0, DRAWER.y1);
    labs.push(
      <g key="heapLabs" opacity={heapO}>
        <Label x={dx} y={dy0 - 52} size={26} opacity={smooth(drawer)}>
          picks for Joes Diner
        </Label>
        <Label x={dx} y={dy0 - 22} size={22} color={DIM} opacity={smooth(drawer)}>
          (made-up)
        </Label>
        <Label x={dx} y={dy1 + 26} size={28} color={CAT_HI.food} opacity={heapLab}>
          heap
        </Label>
        <Label x={M(DRAWER.x0, 0)[0] - 10} y={M(0, TOP_CHIP.y)[1] - 8} size={26} anchor="end" color={INK} opacity={o1}>
          read the top:
        </Label>
        <Label x={M(DRAWER.x0, 0)[0] - 10} y={M(0, TOP_CHIP.y)[1] + 24} size={26} anchor="end" color={INK} opacity={o1}>
          1 step
        </Label>
      </g>,
    );
  }
  // line 5: the pin
  if (pin > 0.001) {
    const [, jy] = M(0, JOE_LY);
    const px = 1000;
    labs.push(
      <g key="pin" opacity={clamp(pin * 2)}>
        <line x1={M(hw(JOE_LY), 0)[0] + 10} y1={jy} x2={px - 10} y2={jy} stroke={DIM} strokeWidth={2} strokeDasharray="4 5" />
        <circle cx={px} cy={jy} r={9 * pin} fill={GOLD_HI} />
        <Label x={px + 20} y={jy - 16} size={24} anchor="start" color={INK}>
          stays until someone
        </Label>
        <Label x={px + 20} y={jy + 16} size={24} anchor="start" color={INK}>
          overrides it by hand
        </Label>
      </g>,
    );
  }
  // line 6: tower of rows that is not stored, the income card
  if (tower > 0.001 && towerO > 0.001) {
    const x0 = 110;
    const x1 = 390;
    const yb = 540;
    const n = 30;
    const rowsEl: ReactElement[] = [];
    for (let k = 0; k < n; k++) {
      const p = clamp(tower * (n + 6) / 6 - k * (n / (n * 1)) / 6 * 1);
      const a = clamp(tower * 1.4 - k / n);
      if (a <= 0) continue;
      void p;
      rowsEl.push(<rect key={k} x={x0 + (k % 2) * 4} y={yb - (k + 1) * 7.4} width={x1 - x0 - 8} height={5} rx={2} fill={lerp(0, 1, cross) > 0.5 ? '#4a5160' : '#9aa6b8'} opacity={a * 0.85} />);
    }
    labs.push(
      <g key="tower" opacity={towerO}>
        {rowsEl}
        {cross > 0.001 && (
          <g stroke={INK} strokeWidth={5} strokeLinecap="round" opacity={0.9}>
            <line x1={x0 - 6} y1={yb - 226} x2={lerp(x0 - 6, x1 + 6, cross)} y2={lerp(yb - 226, yb + 4, cross)} />
            <line x1={x1 + 6} y1={yb - 226} x2={lerp(x1 + 6, x0 - 6, cross)} y2={lerp(yb - 226, yb + 4, cross)} />
          </g>
        )}
        <Label x={(x0 + x1) / 2} y={yb - 250} size={30} color={INK} weight={800}>
          100,000,000 rows
        </Label>
        <Label x={(x0 + x1) / 2} y={yb - 110} size={30} color={INK} opacity={cross}>
          not stored
        </Label>
        <Label x={(x0 + x1) / 2} y={yb - 288} size={28} color={GOLD_HI} opacity={mult}>
          10 × 10,000,000
        </Label>
      </g>,
    );
  }
  if (fourOf > 0.001) {
    labs.push(
      <Label key="fourOf" x={925} y={574} size={24} color={DIM} opacity={fourOf}>
        4 of 10 categories shown
      </Label>,
    );
  }
  if (income > 0.001) {
    labs.push(
      <g key="income" opacity={income}>
        <Label x={925} y={92} size={34} color={INK} weight={800} anchor="end">
          income $600
        </Label>
        <Label x={940} y={94} size={22} color={DIM} anchor="start">
          (an example)
        </Label>
      </g>,
    );
  }
  // line 8
  labs.push(
    <Label key="gDict" x={M(0, 0)[0]} y={M(0, SPOUT_LY)[1] + 34} size={30} color={GOLD_HI} opacity={gDict}>
      dictionary
    </Label>,
  );
  labs.push(
    <Label key="gCrowd" x={M((DRAWER.x0 + DRAWER.x1) / 2, 0)[0]} y={M(0, DRAWER.y1)[1] + 34} size={30} color={CAT_HI.food} opacity={gCrowd}>
      crowd
    </Label>,
  );
  labs.push(
    <Label key="gTpl" x={925} y={142} size={30} color={INK} opacity={gTpl}>
      template
    </Label>,
  );
  const bellEl = <Bell id={ID} x={1196} y={96} size={52 * bell} opacity={clamp(bell * 2)} glow={0.5 * bell} ring={Math.sin(life * 3) * 6 * bell} />;

  return (
    <g>
      <Defs id={ID}>
        <linearGradient id={`${ID}-cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f2836" />
          <stop offset="1" stopColor="#11161e" />
        </linearGradient>
        <linearGradient id={`${ID}-coneSide`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.25" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={`${ID}-steelH`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8dde6" />
          <stop offset="1" stopColor="#5a616c" />
        </linearGradient>
        <radialGradient id={`${ID}-glowAmber`}>
          <stop offset="0" stopColor={GOLD} stopOpacity="0.5" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </Defs>
      {binEls}
      <g transform={`translate(${mach.x} ${mach.y}) scale(${mach.k}) rotate(${wob} 0 ${THROAT_LY})`}>{machEls}</g>
      {tagEls}
      {chipEls}
      {labs}
      {bellEl}
    </g>
  );
}

export const vizScene = () => scene;
