// Nine to Six, chapter 4: the clock runs from noon to six beside 56 day tiles. One dark day opens into its checks and
// then into the causes of failure; the routine work is measured alone and beside the project; one scripted desk; one run
// each; the tiles fill to 39 and the causes stand beside them; at six, the morning's email and the signed order, one day's
// checks, one coral, the day dark; the checks stream into a bar, the day into a sliver; the source plate.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  Clock,
  DESK_LAMP,
  DESK_TITLES,
  Desk,
  FONT,
  GOOD,
  Handbook,
  INK,
  LAMP,
  Lamp,
  LedgerPage,
  MISS,
  MONO,
  ModelCard,
  PAPER,
  Slip,
  T,
  arcPath,
  bump,
  clamp,
  dayDeg,
  hourDeg,
  lerp,
  mix,
  polar,
  smooth,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const ID = 'nine-to-six-4';

// the five causes after Missed Work, each its own grey
const GREYS = ['#aaa395', '#7f796d', '#c0b9a9', '#938d80', '#6f6a60'];

// ── layout ───────────────────────────────────────────────────────────────────
const CK = { x: 320, y: 292, r: 215 };
const COLS = 14;
const ROWS = 4;
const TILE = 46;
const STEP = 49;
const GX = 556;
const GY = 80;
const GW = COLS * STEP - (STEP - TILE);
const GH = ROWS * STEP - (STEP - TILE);
const GCX = GX + GW / 2;
const tileXY = (i: number) => ({ x: GX + (i % COLS) * STEP, y: GY + Math.floor(i / COLS) * STEP });
const LIT = 39; // Claude Fable 5.2: 69.6% of 56
const SECOND = 31; // Gemini 4 Carbon: 55.4% of 56
const GY2 = GY + GH + 46; // Gemini 4 Carbon's own 56 tiles, directly beneath
// line 0: eighteen model cards, three rows of six, under the grid beside the clock
const CARD_W = 86;
const CARD_DX = 104;
const CARD_DY = 54;
const CARDS_X0 = GCX - (5 * CARD_DX) / 2; // centre of the first card
const CARDS_Y0 = 360;
const CARDS_L = CARDS_X0 - CARD_W / 2;
const CARDS_R = CARDS_X0 + 5 * CARD_DX + CARD_W / 2;
// line 7: the same 56 days, packed into seven columns so the causes can stand beside them
const G7 = { cols: 7, tile: 22, step: 25, x: 572, y: 150 };
const tile7XY = (i: number) => ({ x: G7.x + (i % G7.cols) * G7.step, y: G7.y + Math.floor(i / G7.cols) * G7.step });
const G7W = G7.cols * G7.step - (G7.step - G7.tile);
const G7H = 8 * G7.step - (G7.step - G7.tile);
// line 8: one day; the two chapter-1 medians as bars beside it; the plate under them
const TILE8 = { x: 590, y: 70, s: 250 };
const MB = { x: 880, w: 350, yA: 168, hA: 32, yB: 262, hB: 14 };
const PLATE = { x: 590, y: 340, w: 620, h: 220 };
const OPEN = 45; // the dark day that opens up
// a field of check lamps inside a day: not a countable grid
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const FIELD = (() => {
  const out: { u: number; v: number }[] = [];
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 9; c++) {
      const i = r * 9 + c;
      if (hash(i * 3 + 1) < 0.16) continue;
      out.push({ u: 0.1 + ((c + 0.5 + (hash(i * 3 + 2) - 0.5) * 0.75) / 9) * 0.8, v: 0.1 + ((r + 0.5 + (hash(i * 3 + 3) - 0.5) * 0.75) / 9) * 0.8 });
    }
  return out;
})();
const MISSED2 = [23, 50]; // the two missed checks of line 2
const MISSED1 = 37; // the one missed check of the last line
const BIG2 = { x: GCX - 180, y: GY, s: 360 };
const LEG2_Y = 484; // line 2's key, under the opened day
// the causes of failure, to scale by stack height (735, 469, 444, 333, 319, 172 → slips), with the paper's examples
const CAUSES = [
  { name: ['Missed', 'Work'], n: 28, color: MISS, ex: ['a new row', 'nobody', 'noticed'] },
  { name: ['Wrong', 'Time'], n: 18, color: GREYS[0], ex: ['a follow-up', 'too late'] },
  { name: ['Wrong', 'Method'], n: 17, color: GREYS[1], ex: ['the wrong', 'colleague'] },
  { name: ['Wrong', 'Content'], n: 13, color: GREYS[2], ex: ['a wrong', 'amount', 'or date'] },
  { name: ['Stopped', 'Halfway'], n: 12, color: GREYS[3], ex: ['first step', 'only'] },
  { name: ['Forbidden', 'Action'], n: 7, color: GREYS[4], ex: ['a record', 'on Hold'] },
];
type StackGeom = { x0: number; dx: number; base: number; step: number; w: number; h: number; row: number; stagger: number };
const S3: StackGeom = { x0: 636, dx: 116, base: 300, step: 7, w: 60, h: 14, row: 46, stagger: 0 }; // line 3
// line 7: every other name sits lower, so neighbours never touch; the right-most name ends well inside the stage
const S7: StackGeom = { x0: 790, dx: 72, base: 380, step: 6, w: 50, h: 12, row: 32, stagger: 50 };
// line 4: the routine work's ledger at the left of its two bars, alone vs with the project, to scale; the project's
// seven desks in a row above them
const BAR = { x: 720, w: 480, h: 34, yA: 272, yB: 356 };
const LEDGER4 = { x: 598, y: 262, w: 96, h: 140 };
const deskHome = (i: number) => ({ x: 752 + i * 64, y: 150 });
const DESK_S = 0.4;
// the scripted desk
const SD = { x: 900, y: 452, s: 1.7 };
const SCRIPT_DESK = 4; // Operations Manager
// line 8: the morning's email at nine on the rim; the signed order inside the dial near three
const EMAIL_H = 9 + 7 / 60;
const ORDER_H = 14 + 46 / 60;
const RIM8 = CK.r + 26;
const ORDER = { x: 350, y: 245, w: 214, h: 50 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);

  // the hand runs from noon to four, then on towards six over lines 7 and 8, and stands on six on "At six"
  const atSix = voice.on(8, 'At six');
  const hours = tl.channel('hours', 12);
  tl.tween(hours, 16, { at: 0, dur: voice.at(7), ease: ease.linear });
  tl.tween(hours, 17.85, { at: voice.at(7), dur: atSix - 0.45 - voice.at(7), ease: ease.linear });
  tl.tween(hours, 18, { at: atSix - 0.45, dur: 0.45, ease: ease.pop });
  const sheen = tl.channel('sheen', 200);
  tl.tween(sheen, 200 + 300, { at: 0, dur: D, ease: ease.linear });
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const clockIn = tl.channel('clockIn', 0);
  tl.tween(clockIn, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // ── line 0: eighteen model cards; the same days; the same prompt and tools
  const models = tl.channel('models', 0);
  tl.tween(models, 1, { at: voice.on(0, 'model'), dur: 1.0, ease: ease.linear });
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: voice.on(0, 'same days') - 0.1, dur: 1.4, ease: ease.linear });
  const cap0 = tl.channel('cap0', 0);
  tl.tween(cap0, 1, { at: voice.on(0, 'same days'), dur: 0.5, ease: ease.enter });
  const same = tl.channel('same', 0); // "same 6-line prompt, same 106 tools"
  tl.tween(same, 1, { at: voice.on(0, 'same tools'), dur: 0.5, ease: ease.enter });
  const tools = tl.channel('tools', 0); // each card's toolbox glows once
  tl.tween(tools, 1, { at: voice.on(0, 'same tools'), dur: 0.8, ease: ease.linear });

  // ── line 1: 39 amber tiles for Claude Fable 5.2; beneath, Gemini 4 Carbon's own 56, 31 lit teal
  tl.tween(same, 0, { at: voice.on(1, '69.6') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(models, 0, { at: voice.on(1, '69.6') - 0.1, dur: 0.6, ease: ease.enter });
  const lit = tl.channel('lit', 0);
  tl.tween(lit, 1, { at: voice.on(1, '69.6'), dur: 1.4, ease: ease.linear });
  const n696 = tl.channel('n696', 0);
  tl.tween(n696, 1, { at: voice.on(1, '69.6'), dur: 0.5, ease: ease.enter });
  const gem = tl.channel('gem', 0); // the second grid's 56 tiles
  tl.tween(gem, 1, { at: voice.on(1, 'Gemini') - 0.1, dur: 0.9, ease: ease.linear });
  const n554 = tl.channel('n554', 0);
  tl.tween(n554, 1, { at: voice.on(1, 'Gemini'), dur: 0.5, ease: ease.enter });
  const effort = tl.channel('effort', 0); // "(high), (medium): the effort setting"
  tl.tween(effort, 1, { at: voice.on(1, 'Gemini') + 0.5, dur: 0.5, ease: ease.enter });
  const pale = tl.channel('pale', 0); // 31 of them lit
  tl.tween(pale, 1, { at: voice.on(1, '55.4'), dur: 1.2, ease: ease.linear });

  // ── line 2: everything else leaves; one dark tile of 5.2's grid opens alone into a field of checks; two are coral
  const n2 = voice.at(2);
  for (const c of [cap0, n696, n554, pale, gem, effort]) tl.tween(c, 0, { at: n2 - 0.1, dur: 0.4, ease: ease.enter });
  const gridOut = tl.channel('gridOut', 0); // every tile but the one that opens
  tl.tween(gridOut, 1, { at: n2 - 0.1, dur: 0.6, ease: ease.enter });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(2, 'failed'), dur: 1.0, ease: ease.move });
  const checks = tl.channel('checks', 0);
  tl.tween(checks, 1, { at: voice.on(2, 'failed') + 0.4, dur: 1.0, ease: ease.linear });
  const cap2 = tl.channel('cap2', 0);
  tl.tween(cap2, 1, { at: voice.on(2, 'failed') + 0.4, dur: 0.5, ease: ease.enter });
  const two = tl.channel('two', 0);
  tl.tween(two, 1, { at: voice.on(2, 'two'), dur: 0.5, ease: ease.pop });

  // ── line 3: the day breaks into six stacks of causes, to scale; the new row on the floor; about 3 in 10
  const n3 = voice.on(3, 'traced');
  tl.tween(cap2, 0, { at: n3 - 0.1, dur: 0.4, ease: ease.enter });
  const causes = tl.channel('causes', 0);
  tl.tween(causes, 1, { at: n3, dur: 2.4, ease: ease.linear });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: n3 + 0.3, dur: 0.6, ease: ease.enter });
  const base3 = tl.channel('base3', 0); // what the stacks count
  tl.tween(base3, 1, { at: voice.on(3, 'every failure') + 0.5, dur: 0.6, ease: ease.enter });
  const earlier = tl.channel('earlier', 0);
  tl.tween(earlier, 1, { at: voice.on(3, 'every failure') + 1.0, dur: 0.6, ease: ease.enter }); // the earlier 40.8%, a different count
  const ex3 = tl.channel('ex3', 0); // the grey stacks' examples
  tl.tween(ex3, 1, { at: voice.on(3, 'most common') - 0.2, dur: 1.4, ease: ease.linear });
  const glow3 = tl.channel('glow3', 0);
  tl.tween(glow3, 1, { at: voice.on(3, 'most common'), dur: 0.6, ease: ease.enter });
  const row3 = tl.channel('row3', 0);
  tl.tween(row3, 1, { at: voice.on(3, 'new row nobody noticed'), dur: 0.7, ease: ease.move });
  const three = tl.channel('three', 0);
  tl.tween(three, 1, { at: voice.on(3, 'about three in ten of all failures'), dur: 0.7, ease: ease.move });

  // ── line 4: the routine work's ledger and the project's seven desks are there from the first word; the paper's
  //    reading; the desks light; the routine work alone, then with the project, the drop in red
  const n4 = voice.at(4);
  const out3 = voice.end(3) + 0.15; // line 3 leaves in the pause after it
  for (const c of [causes, names, base3, earlier, ex3, glow3, row3, three, open, two]) tl.tween(c, 0, { at: out3, dur: 0.45, ease: ease.enter });
  tl.tween(grid, 0, { at: out3, dur: 0.45, ease: ease.enter });
  const set4 = tl.channel('set4', 0); // ledger, desks and the tag
  tl.tween(set4, 1, { at: n4 - 0.35, dur: 0.6, ease: ease.enter });
  const reading = tl.channel('reading', 0); // "the paper's reading: routine work slips"
  tl.tween(reading, 1, { at: voice.on(4, 'the paper suggests'), dur: 0.5, ease: ease.enter });
  const desksLit = tl.channel('desksLit', 0); // the seven desks light one by one
  tl.tween(desksLit, 1, { at: voice.on(4, 'keeps a project moving'), dur: 1.2, ease: ease.linear });
  const frames = tl.channel('frames', 0); // bar A's frame and name come with "Alone"
  tl.tween(frames, 1, { at: voice.on(4, 'Alone'), dur: 0.5, ease: ease.enter });
  const barA = tl.channel('barA', 0);
  tl.tween(barA, 1, { at: voice.on(4, '42.2'), dur: 0.9, ease: ease.move });
  const barB = tl.channel('barB', 0); // bar B appears at 42.2 …
  tl.tween(barB, 1, { at: voice.on(4, 'With the project') - 0.05, dur: 0.4, ease: ease.enter });
  const shrink = tl.channel('shrink', 0); // … and drops to 30.6 on its word, the red band left behind
  tl.tween(shrink, 1, { at: voice.on(4, '30.6') - 0.15, dur: 0.75, ease: ease.move });
  const lost = tl.channel('lost', 0);
  tl.tween(lost, 1, { at: voice.on(4, '30.6') + 0.2, dur: 0.5, ease: ease.enter });
  const n306 = tl.channel('n306', 0);
  tl.tween(n306, 1, { at: voice.on(4, '30.6'), dur: 0.5, ease: ease.enter });
  const desks = tl.channel('desks', 0);
  tl.tween(desks, 1, { at: n4 - 0.35, dur: 0.8, ease: ease.linear });

  // ── line 5: one desk, one script card (an example); a request beyond it gets nothing
  const n5 = voice.at(5);
  for (const c of [set4, frames, barA, barB, shrink, lost, reading, n306]) tl.tween(c, 0, { at: n5 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(desksLit, 0, { at: n5 - 0.1, dur: 0.5, ease: ease.enter });
  const focus = tl.channel('focus', 0); // the desks give way to one big desk
  tl.tween(focus, 1, { at: voice.on(5, 'Colleagues'), dur: 1.0, ease: ease.move });
  const scripted = tl.channel('scripted', 0);
  tl.tween(scripted, 1, { at: voice.on(5, 'Colleagues'), dur: 0.5, ease: ease.enter });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(5, 'fixed scripts'), dur: 0.6, ease: ease.move });
  const whole = tl.channel('whole', 0); // "the whole project runs on scripts like this"
  tl.tween(whole, 1, { at: voice.on(5, 'fixed scripts') + 0.3, dur: 0.5, ease: ease.enter });
  const ask1 = tl.channel('ask1', 0);
  tl.tween(ask1, 1, { at: voice.on(5, 'scripts') + 0.1, dur: 0.5, ease: ease.move });
  const answer = tl.channel('answer', 0);
  tl.tween(answer, 1, { at: voice.on(5, 'scripts') + 0.5, dur: 0.3, ease: ease.enter });
  tl.tween(answer, 0, { at: voice.on(5, 'beyond') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ask1, 2, { at: voice.on(5, 'beyond') - 0.1, dur: 0.4, ease: ease.enter });
  const ask2 = tl.channel('ask2', 0);
  tl.tween(ask2, 1, { at: voice.on(5, 'beyond'), dur: 0.5, ease: ease.move });
  const wait = tl.channel('wait', 0);
  tl.tween(wait, 1, { at: voice.on(5, 'beyond') + 0.5, dur: voice.end(5) - voice.on(5, 'beyond'), ease: ease.linear });

  // ── line 6: one run each (a die on a tile); English only
  const n6 = voice.at(6);
  const out5 = voice.on(6, 'In the main test'); // the desk, its card and the dark lamp stay until the next line begins
  for (const c of [scripted, card, ask2, whole]) tl.tween(c, 0, { at: out5, dur: 0.35, ease: ease.enter });
  const deskOut = tl.channel('deskOut', 0);
  tl.tween(deskOut, 1, { at: out5, dur: 0.35, ease: ease.enter });
  const tile = tl.channel('tile', 0);
  tl.tween(tile, 1, { at: voice.on(6, 'In the main test'), dur: 0.6, ease: ease.move }); // rising through the desk as it goes
  const once = tl.channel('once', 0);
  tl.tween(once, 1, { at: voice.on(6, 'In the main test') + 0.4, dur: 0.5, ease: ease.enter });
  const die = tl.channel('die', 0);
  tl.tween(die, 1, { at: voice.on(6, 'carries some chance'), dur: 0.6, ease: ease.pop });
  const wobble = tl.channel('wobble', 0);
  tl.tween(wobble, 1, { at: voice.on(6, 'carries'), dur: voice.end(6) - voice.on(6, 'carries') + 0.6, ease: ease.linear });
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: voice.on(6, 'in English') - 0.15, dur: 0.5, ease: ease.move });
  const bubble = tl.channel('bubble', 0);
  tl.tween(bubble, 1, { at: voice.on(6, 'in English'), dur: 0.45, ease: ease.pop });
  const en = tl.channel('en', 0);
  tl.tween(en, 1, { at: voice.on(6, 'in English') + 0.05, dur: 0.4, ease: ease.enter });

  // ── line 7: not yet; the tiles fill to 39; the causes, all models, stand beside them; the new row on the floor
  const n7 = voice.at(7);
  for (const c of [tile, once, die, book, bubble, en]) tl.tween(c, 0, { at: n7 - 0.1, dur: 0.5, ease: ease.enter });
  const notYet = tl.channel('notYet', 0);
  tl.tween(notYet, 1, { at: voice.on(7, 'not yet'), dur: 0.6, ease: ease.enter });
  const grid2 = tl.channel('grid2', 0);
  tl.tween(grid2, 1, { at: n7 + 0.1, dur: 0.9, ease: ease.linear });
  const lit2 = tl.channel('lit2', 0);
  tl.tween(lit2, 1, { at: voice.on(7, 'seven'), dur: 1.6, ease: ease.linear });
  const n696b = tl.channel('n696b', 0);
  tl.tween(n696b, 1, { at: voice.on(7, 'seven'), dur: 0.5, ease: ease.enter });
  const causes7 = tl.channel('causes7', 0);
  tl.tween(causes7, 1, { at: voice.on(7, 'across all models'), dur: 1.6, ease: ease.linear });
  const head7 = tl.channel('head7', 0);
  tl.tween(head7, 1, { at: voice.on(7, 'across all models'), dur: 0.5, ease: ease.enter });
  const names7 = tl.channel('names7', 0);
  tl.tween(names7, 1, { at: voice.on(7, 'across all models') + 0.4, dur: 0.6, ease: ease.enter });
  const glow7 = tl.channel('glow7', 0);
  tl.tween(glow7, 1, { at: voice.on(7, 'commonest'), dur: 0.5, ease: ease.enter });
  const row7 = tl.channel('row7', 0);
  tl.tween(row7, 1, { at: voice.on(7, 'due and never done'), dur: 0.7, ease: ease.move });

  // ── line 8: the morning comes back on the rim, spoken: the 09:07 email, the 14:46 signed order, only after the
  //    quote; at six one day's checks; one coral; the day dark; the plate; the two medians
  const n8 = voice.at(8);
  for (const c of [n696b, causes7, head7, names7, glow7, row7]) tl.tween(c, 0, { at: n8 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(notYet, 0, { at: n8 - 0.1, dur: 0.4, ease: ease.enter });
  const six = tl.channel('six', 0);
  tl.tween(six, 1, { at: atSix - 0.1, dur: 0.6, ease: ease.enter });
  const email = tl.channel('email', 0); // the 09:07 envelope glows at nine
  tl.tween(email, 1, { at: voice.on(8, 'That first customer'), dur: 0.5, ease: ease.pop });
  const thread = tl.channel('thread', 0); // a thin line round the rim, nine to 14:46
  tl.tween(thread, 1, { at: voice.on(8, 'signed that afternoon'), dur: 0.9, ease: ease.move });
  const order = tl.channel('order', 0); // the signed order
  tl.tween(order, 1, { at: voice.on(8, 'signed that afternoon') + 0.6, dur: 0.5, ease: ease.move });
  const quote = tl.channel('quote', 0); // "only after the agent sent the quote"
  tl.tween(quote, 1, { at: voice.on(8, 'only after the quote'), dur: 0.5, ease: ease.enter });
  const dim8 = tl.channel('dim8', 0); // then all of it dims away before the tile opens
  tl.tween(dim8, 1, { at: voice.after(8, 'the quote') + 0.25, dur: 0.6, ease: ease.enter });
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: atSix, dur: 0.8, ease: ease.move });
  const sweep = tl.channel('sweep', 0); // the checks light, nearly all green, until the coral one
  tl.tween(sweep, 1, { at: atSix + 0.1, dur: voice.on(8, 'one missed check') - atSix - 0.15, ease: ease.linear });
  const coral = tl.channel('coral', 0);
  tl.tween(coral, 1, { at: voice.on(8, 'one missed check'), dur: 0.5, ease: ease.pop });
  const words = tl.channel('words', 0);
  tl.tween(words, 1, { at: voice.on(8, 'one missed check'), dur: 0.5, ease: ease.enter });
  const dark = tl.channel('dark', 0);
  tl.tween(dark, 1, { at: voice.on(8, 'fails the day'), dur: 0.7, ease: ease.enter });
  // the red lamp pulses once as every green one goes out
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(8, 'fails the day'), dur: 0.8, ease: ease.linear });
  // from that moment the plate is on stage, through the quiet at the end
  const plate = tl.channel('plate', 0);
  tl.tween(plate, 1, { at: voice.on(8, 'fails the day'), dur: 0.6, ease: ease.enter });
  tl.tween(words, 0, { at: voice.on(8, 'pass most') - 0.1, dur: 0.5, ease: ease.enter });
  // the green lamps stream into the checks bar; the dark day slides in as the days sliver
  const median = tl.channel('median', 0);
  tl.tween(median, 1, { at: voice.on(8, 'pass most checks') - 0.2, dur: 0.5, ease: ease.enter });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 1, { at: voice.on(8, 'pass most checks'), dur: 1.2, ease: ease.linear });
  const mB = tl.channel('mB', 0);
  tl.tween(mB, 1, { at: voice.on(8, 'finish few days'), dur: 0.8, ease: ease.move });

  return {
    tl,
    ch: {
      hours, sheen, life, clockIn, grid, cap0, models, same, lit, n696, pale, n554, effort, gridOut, open, checks, cap2, two,
      causes, names, base3, earlier, ex3, glow3, row3, three, set4, desksLit, frames, barA, barB, shrink, lost, desks,
      reading, n306, focus, scripted, card, whole, ask1, answer, ask2, wait, deskOut, tile, once, die, wobble, book,
      bubble, en, notYet, grid2, lit2, n696b, causes7, head7, names7, glow7, row7, six, email, thread, order, quote, dim8, fold,
      sweep, coral, words, dark, tools, gem, pulse, plate, median, stream, mB,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type Vals = { [K in keyof Ch]: number };

function sample(s: SceneState): Vals {
  const out = {} as Vals;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) out[k] = s.get(scene.ch[k]) as number;
  return out;
}

/** a day tile, lit in its model's colour */
function Tile({ x, y, s, level, o, glow, color = AMBER, edge = '#ffd98a' }: { x: number; y: number; s: number; level: number; o: number; glow: number; color?: string; edge?: string }) {
  if (o <= 0.002) return null;
  const fill = mix('#221e17', color, level);
  return (
    <g opacity={clamp(o)}>
      {glow > 0.01 && <rect x={x - 3} y={y - 3} width={s + 6} height={s + 6} rx={10} fill={color} opacity={0.18 * glow} />}
      <rect x={x} y={y} width={s} height={s} rx={Math.min(8, s * 0.18)} fill={fill} stroke={mix('#5a5040', edge, level)} strokeWidth={1.4} />
      {level > 0.05 && <rect x={x + s * 0.11} y={y + s * 0.11} width={s * 0.78} height={s * 0.24} rx={Math.min(5, s * 0.1)} fill="#fff6dc" opacity={0.22 * level} />}
    </g>
  );
}

/** the new row from chapter 3: a small amber ledger row */
function NewRow({ x, y, w, o, rot = 0 }: { x: number; y: number; w: number; o: number; rot?: number }) {
  if (o <= 0.002) return null;
  const h = w * 0.27;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={clamp(o)}>
      <rect x={-w / 2 - 6} y={-h / 2 - 6} width={w + 12} height={h + 12} rx={6} fill={AMBER} opacity={0.18} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={2} fill={AMBER} />
      <rect x={-w / 2 + w * 0.1} y={-h * 0.1} width={w * 0.45} height={Math.max(1.5, h * 0.18)} rx={1} fill="#2a241b" opacity={0.45} />
      <rect x={w * 0.18} y={-h * 0.1} width={w * 0.22} height={Math.max(1.5, h * 0.18)} rx={1} fill="#2a241b" opacity={0.45} />
    </g>
  );
}

/** a short label set on two or three lines, centred */
function Lines({ x, y, lines, size, color, o, weight, italic = false }: { x: number; y: number; lines: string[]; size: number; color: string; o: number; weight: number; italic?: boolean }) {
  if (o <= 0.002) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={color} opacity={clamp(o)} textAnchor="middle" fontFamily={FONT} fontWeight={weight} fontStyle={italic ? 'italic' : undefined}>
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : size * 1.1}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

/** the six causes, each a stack of slips to scale, each named; Missed Work coral and tallest */
function Stacks({ g, p, namesO, glow, row, nameSize = 20, ex = 0 }: { g: StackGeom; p: number; namesO: number; glow: number; row: number; nameSize?: number; ex?: number }) {
  if (p <= 0.001) return null;
  return (
    <g>
      {CAUSES.map((c, k) => {
        const cx = g.x0 + k * g.dx;
        const lead = k === 0;
        return (
          <g key={k}>
            {Array.from({ length: c.n }, (_, j) => {
              const q = stag(p, j + k * 1.5, 28 + 8, 3);
              if (q <= 0.001) return null;
              return (
                <Slip
                  key={j}
                  x={cx + Math.sin(j * 2.3 + k) * 3}
                  y={g.base - g.h / 2 - j * g.step - (1 - smooth(q)) * 24}
                  w={g.w}
                  h={g.h}
                  rot={Math.sin(j * 1.7 + k * 3) * 2.5}
                  tone={c.color}
                  o={clamp(q * 2)}
                  lines={0}
                  glow={lead ? glow * 0.5 : 0}
                  glowColor={MISS}
                />
              );
            })}
            <Lines x={cx} y={g.base + 28 + (k % 2) * g.stagger} lines={c.name} size={nameSize} color={lead ? MISS : CREAM} o={namesO} weight={lead ? 750 : 600} />
            {ex > 0.001 && <Lines x={cx} y={g.base + 84} lines={c.ex} size={20} color={lead ? AMBER : '#b9b09c'} o={lead ? row : stag(ex, k - 1, 5, 2)} weight={lead ? 650 : 500} italic={!lead} />}
          </g>
        );
      })}
      {/* the new row nobody noticed, lying on the floor beside the coral stack */}
      <NewRow x={g.x0 + g.dx / 2} y={lerp(g.base - 60, g.base - g.row * 0.135 - 1, smooth(row))} w={g.row} o={clamp(row * 2.5)} rot={lerp(-24, -3, smooth(row))} />
    </g>
  );
}

/** a die, balanced on one corner */
function Die({ x, y, s, rot, o }: { x: number; y: number; s: number; rot: number; o: number }) {
  if (o <= 0.002 || s <= 0.5) return null;
  const pip = (px: number, py: number) => <circle cx={px * s} cy={py * s} r={s * 0.08} fill="#2a241b" />;
  return (
    <g transform={`translate(${x},${y}) rotate(${45 + rot}) translate(${-s / 2},${-s / 2})`} opacity={o}>
      <rect x={3} y={5} width={s} height={s} rx={s * 0.16} fill="#000" opacity={0.35} />
      <rect width={s} height={s} rx={s * 0.16} fill={PAPER} stroke="#fff" strokeOpacity={0.5} />
      {pip(0.25, 0.25)}
      {pip(0.75, 0.25)}
      {pip(0.5, 0.5)}
      {pip(0.25, 0.75)}
      {pip(0.75, 0.75)}
    </g>
  );
}

/** a speech bubble with a short line in it */
function Bubble({ x, y, text, o, k = 1, tone = PAPER, ink = '#2a241b', w = 190 }: { x: number; y: number; text: string; o: number; k?: number; tone?: string; ink?: string; w?: number }) {
  if (o <= 0.002 || k <= 0.01) return null;
  const hw = w / 2;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={clamp(o)}>
      <path d={`M${-hw + 14},-26 H${hw - 14} Q${hw},-26 ${hw},-12 V12 Q${hw},26 ${hw - 14},26 H${hw - 40} L${hw - 22},44 L${hw - 62},26 H${-hw + 14} Q${-hw},26 ${-hw},12 V-12 Q${-hw},-26 ${-hw + 14},-26 Z`} fill={tone} />
      <text x={0} y={8} fontSize={22} fill={ink} textAnchor="middle" fontWeight={700}>
        {text}
      </text>
    </g>
  );
}

/** a field of check lamps inside a square day tile */
function CheckField({ x, y, s, p, color }: { x: number; y: number; s: number; p: number; color: (i: number) => { c: string; big: number; level: number } }) {
  return (
    <>
      {FIELD.map((f, i) => {
        const q = stag(p, i, FIELD.length, 12);
        if (q <= 0.001) return null;
        const L = color(i);
        return <Lamp key={i} x={x + s * f.u} y={y + s * f.v} s={s * 0.026 + L.big} level={q * L.level} color={L.c} stem={false} o={clamp(q * 2)} />;
      })}
    </>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = sample(s);
  const openE = smooth(v.open);
  const foldE = smooth(v.fold);

  return (
    <g>
      <Clock id={ID} cx={CK.x} cy={CK.y} r={CK.r} hours={v.hours} o={v.clockIn} sheen={v.sheen} sixGlow={v.six}>
        {/* line 8: the 09:07 email at nine on the rim; a thin line round to the signed order at 14:46 */}
        {v.email > 0.001 &&
          (() => {
            const fade = 1 - smooth(v.dim8);
            const [ex, ey] = polar(CK.x, CK.y, RIM8, dayDeg(EMAIL_H));
            const a0 = dayDeg(EMAIL_H);
            const a1 = hourDeg(ORDER_H) + 360;
            const aT = lerp(a0, a1, smooth(v.thread));
            const [tx, ty] = polar(CK.x, CK.y, RIM8, aT);
            const k = clamp(v.email);
            return (
              <g opacity={fade}>
                {v.thread > 0.001 && <path d={arcPath(CK.x, CK.y, RIM8, a0, aT)} stroke={AMBER} strokeWidth={2.5} fill="none" strokeLinecap="round" opacity={0.9} />}
                {v.thread > 0.001 && v.thread < 0.999 && <circle cx={tx} cy={ty} r={5} fill="#fff1cf" />}
                {v.order > 0.001 && (
                  <line x1={tx} y1={ty} x2={lerp(tx, ORDER.x + ORDER.w / 2 - 4, smooth(v.order))} y2={lerp(ty, ORDER.y, smooth(v.order))} stroke={AMBER} strokeWidth={2} opacity={0.9} />
                )}
                <g transform={`translate(${ex},${ey}) scale(${lerp(0.6, 1, k)})`} opacity={clamp(v.email * 2)}>
                  <circle r={30} fill={AMBER} opacity={0.22 * (0.7 + 0.3 * Math.cos(v.life * 5))} />
                  <rect x={-21} y={-14} width={42} height={28} rx={3} fill={PAPER} stroke={AMBER} strokeWidth={2} />
                  <path d="M-21,-14 L0,3 L21,-14" fill="none" stroke="#8a7a5a" strokeWidth={2} />
                </g>
                <T x={160} y={252} size={22} anchor="start" color={AMBER} o={clamp(v.email * 2)} font={MONO} weight={600}>
                  09:07
                </T>
                {v.order > 0.001 && (
                  <g transform={`translate(${ORDER.x},${lerp(ORDER.y + 14, ORDER.y, smooth(v.order))})`} opacity={clamp(v.order * 2)}>
                    <rect x={-ORDER.w / 2 - 8} y={-ORDER.h / 2 - 8} width={ORDER.w + 16} height={ORDER.h + 16} rx={10} fill={AMBER} opacity={0.18} />
                    <rect x={-ORDER.w / 2 + 3} y={-ORDER.h / 2 + 5} width={ORDER.w} height={ORDER.h} rx={3} fill="#000" opacity={0.35} />
                    <rect x={-ORDER.w / 2} y={-ORDER.h / 2} width={ORDER.w} height={ORDER.h} rx={3} fill={PAPER} />
                    <text x={0} y={8} fontSize={22} fill="#2a241b" textAnchor="middle" fontWeight={700}>
                      14:46 signed order
                    </text>
                  </g>
                )}
                <T x={ORDER.x - 20} y={ORDER.y - ORDER.h / 2 - 44} size={22} color={AMBER} o={v.quote} weight={650}>
                  only after the agent
                </T>
                <T x={ORDER.x - 20} y={ORDER.y - ORDER.h / 2 - 17} size={22} color={AMBER} o={v.quote} weight={650}>
                  sent the quote
                </T>
              </g>
            );
          })()}
      </Clock>

      {/* ── line 0: eighteen model cards, each with the same page and toolbox */}
      {v.models > 0.001 &&
        Array.from({ length: 18 }, (_, i) => {
          const p = smooth(stag(v.models, i, 18, 4));
          const x = CARDS_X0 + (i % 6) * CARD_DX;
          const y = CARDS_Y0 + Math.floor(i / 6) * CARD_DY + (1 - p) * 12;
          return <ModelCard key={i} x={x} y={y} w={CARD_W} o={p} glow={bump(v.tools, 0, 1)} glowColor={AMBER} />;
        })}
      <T x={CARDS_L} y={CARDS_Y0 - 38} size={26} anchor="start" color={INK} o={v.models} weight={650}>
        18 models
      </T>
      <T x={CARDS_R} y={CARDS_Y0 - 38} size={22} anchor="end" color={CREAM} o={v.same} weight={600}>
        same 6-line prompt, same 106 tools
      </T>

      {/* ── the 56 days: from line 2 only the one that opens is left */}
      {v.grid > 0.001 &&
        Array.from({ length: COLS * ROWS }, (_, i) => {
          const { x, y } = tileXY(i);
          const p = stag(v.grid, i, 56, 10);
          const isLit = i < LIT;
          const litP = isLit ? stag(v.lit, i, LIT, 4) : 0;
          const o = i === OPEN ? 1 - clamp(v.open * 4) : 1 - v.gridOut;
          return <Tile key={i} x={x} y={y + (1 - smooth(p)) * 14} s={TILE} level={clamp(litP)} o={p * o} glow={isLit ? litP * 0.5 : 0} />;
        })}
      {/* Gemini 4 Carbon: its own 56 days, directly beneath, 31 lit teal */}
      {v.gem > 0.001 &&
        Array.from({ length: COLS * ROWS }, (_, i) => {
          const x = GX + (i % COLS) * STEP;
          const y = GY2 + Math.floor(i / COLS) * STEP;
          const p = stag(v.gem, i, 56, 10);
          const litP = i < SECOND ? stag(v.pale, i, SECOND, 4) : 0;
          return <Tile key={`g${i}`} x={x} y={y + (1 - smooth(p)) * 14} s={TILE} level={clamp(litP)} o={p} glow={litP * 0.5} color={LAMP} edge="#a6e6df" />;
        })}
      {/* what a tile is */}
      <T x={GX} y={GY - 22} size={22} anchor="start" color={CREAM} o={v.cap0} weight={600}>
        one tile = one day; 56 days, one project each
      </T>
      {/* each grid named under it, in its own colour, with its effort setting */}
      <T x={GX} y={GY + GH + 31} size={26} anchor="start" color={AMBER} o={v.n696} weight={700}>
        Claude Fable 5.2 (high): 69.6%
      </T>
      {v.n696 > 0.002 && (
        <g opacity={v.n696}>
          <rect x={GX + GW - 172} y={GY + GH + 13} width={22} height={22} rx={5} fill={AMBER} />
          <T x={GX + GW} y={GY + GH + 31} size={22} anchor="end" color={CREAM} weight={600}>
            lit = finished
          </T>
        </g>
      )}
      <T x={GX} y={GY2 + GH + 31} size={26} anchor="start" color={LAMP} o={v.n554} weight={700}>
        Gemini 4 Carbon (medium): 55.4%
      </T>
      <T x={GX} y={GY2 + GH + 59} size={20} anchor="start" color={CREAM} o={v.effort * 0.9} weight={500}>
        (high), (medium): the effort setting
      </T>

      {/* ── line 2: one dark day, opened into its checks */}
      {v.open > 0.001 &&
        (() => {
          const from = tileXY(OPEN);
          const x = lerp(from.x, BIG2.x, openE);
          const y = lerp(from.y, BIG2.y, openE);
          const sz = lerp(TILE, BIG2.s, openE);
          const out = smooth(clamp(v.causes * 2.5));
          return (
            <g opacity={clamp(v.open * 3) * (1 - out)}>
              <rect x={x} y={y} width={sz} height={sz} rx={lerp(8, 22, openE)} fill="#1d1a14" stroke={CREAM} strokeOpacity={0.45} strokeWidth={1.5} />
              <CheckField
                x={x}
                y={y}
                s={sz}
                p={v.checks}
                color={(i) => {
                  const m = MISSED2.includes(i);
                  return { c: m ? mix(GOOD, MISS, v.two) : GOOD, big: m ? v.two * 4 : 0, level: 1 };
                }}
              />
            </g>
          );
        })()}
      <T x={GCX} y={GY - 22} size={22} color={CREAM} o={v.cap2} weight={600}>
        one lamp = one check
      </T>
      {v.cap2 > 0.002 && (
        <g opacity={v.cap2}>
          <circle cx={BIG2.x + 34} cy={LEG2_Y} r={10} fill={GOOD} />
          <T x={BIG2.x + 54} y={LEG2_Y + 8} size={24} anchor="start" color={CREAM} weight={600}>
            passed
          </T>
          <circle cx={BIG2.x + 196} cy={LEG2_Y} r={10} fill={MISS} opacity={v.two} />
          <T x={BIG2.x + 216} y={LEG2_Y + 8} size={24} anchor="start" color={MISS} o={v.two} weight={700}>
            2 checks missed
          </T>
        </g>
      )}

      {/* ── line 3: the causes, stacked to scale, each named; the grey ones with an example; the base under them */}
      <Stacks g={S3} p={v.causes} namesO={v.names} glow={v.glow3} row={v.row3} ex={v.ex3} />
      <T x={S3.x0 - 30} y={lerp(S3.base - 28 * S3.step - 4, S3.base - 28 * S3.step - 24, smooth(v.three))} size={26} anchor="start" color={MISS} o={v.three} weight={700}>
        about 3 in 10 of all failures
      </T>
      <T x={S3.x0 + 2.5 * S3.dx} y={S3.base + 172} size={22} color={CREAM} o={v.base3} weight={600}>
        counts every traced failure, both tracks
      </T>
      <T x={S3.x0 + 2.5 * S3.dx} y={S3.base + 202} size={22} color={CREAM} o={v.earlier} weight={600}>
        the earlier 40.8% was failed routine checks
      </T>

      {/* ── line 4: the routine work's ledger beside its two bars; the setup tag; the paper's reading */}
      <T x={LEDGER4.x} y={84} size={22} anchor="start" color={CREAM} o={v.set4} weight={600}>
        10 test days · 6 models · 3 runs each
      </T>
      <LedgerPage
        id={`${ID}-ledger4`}
        x={LEDGER4.x}
        y={LEDGER4.y + (1 - smooth(v.set4)) * 12}
        w={LEDGER4.w}
        h={LEDGER4.h}
        rows={5}
        o={v.set4}
        look={(i) => ({ tone: GOOD, tint: i < 2 ? smooth(v.barA) : 0 })}
      />
      <T x={LEDGER4.x + LEDGER4.w / 2} y={LEDGER4.y + LEDGER4.h + 34} size={22} color={CREAM} o={v.set4} weight={650}>
        routine work
      </T>
      <T x={deskHome(3).x} y={deskHome(0).y + 64} size={22} color={LAMP} o={v.set4} weight={650}>
        the project
      </T>
      {/* bar A: alone */}
      {v.frames > 0.001 && (
        <g opacity={v.frames}>
          <T x={BAR.x} y={BAR.yA - 12} size={24} anchor="start" color={CREAM} weight={650}>
            alone
          </T>
          <rect x={BAR.x} y={BAR.yA} width={BAR.w} height={BAR.h} rx={6} fill="none" stroke={CREAM} strokeOpacity={0.25} />
          {v.barA > 0.001 && <rect x={BAR.x} y={BAR.yA} width={BAR.w * 0.422 * smooth(v.barA)} height={BAR.h} rx={6} fill={GOOD} opacity={0.9} />}
          <T x={BAR.x + BAR.w * 0.422 + 18} y={BAR.yA + 31} size={40} anchor="start" color={GOOD} o={clamp(v.barA * 2)} weight={700}>
            42.2%
          </T>
        </g>
      )}
      {/* bar B: with the project; the drop in red */}
      {v.barB > 0.001 && (
        <g opacity={clamp(v.barB * 2)}>
          <T x={BAR.x} y={BAR.yB - 12} size={24} anchor="start" color={CREAM} weight={650}>
            with the project
          </T>
          <rect x={BAR.x} y={BAR.yB} width={BAR.w} height={BAR.h} rx={6} fill="none" stroke={CREAM} strokeOpacity={0.25} />
          <rect x={BAR.x} y={BAR.yB} width={BAR.w * lerp(0.422, 0.306, smooth(v.shrink))} height={BAR.h} rx={6} fill={GOOD} opacity={0.9} />
          <rect x={BAR.x + BAR.w * 0.306} y={BAR.yB} width={BAR.w * 0.116} height={BAR.h} rx={4} fill={MISS} opacity={0.75 * v.lost} />
          <line x1={BAR.x + BAR.w * 0.422} y1={BAR.yA + BAR.h} x2={BAR.x + BAR.w * 0.422} y2={BAR.yB + BAR.h} stroke={CREAM} strokeOpacity={0.35 * v.lost} strokeDasharray="5 5" strokeWidth={1.5} />
          <T x={BAR.x + BAR.w * 0.364} y={BAR.yB + BAR.h + 26} size={22} color={MISS} o={v.lost} weight={700}>
            lost
          </T>
          <T x={BAR.x + BAR.w * 0.422 + 18} y={BAR.yB + 31} size={40} anchor="start" color={GOOD} o={v.n306} weight={700}>
            30.6%
          </T>
        </g>
      )}
      <T x={BAR.x} y={474} size={24} anchor="start" color={INK} o={v.reading} weight={600} italic>
        {"the paper's reading: routine work slips"}
      </T>

      {/* the project's desks; then one of them, with its script */}
      {v.desks > 0.001 &&
        DESK_TITLES.map((title, i) => {
          const p = smooth(stag(v.desks, i, 7, 3));
          const me = i === SCRIPT_DESK;
          const f = smooth(v.focus);
          if (!me && f >= 0.999) return null;
          const home = deskHome(i);
          const x = me ? lerp(home.x, SD.x, f) : home.x;
          const y = me ? lerp(home.y, SD.y, f) : home.y;
          const sc = me ? lerp(DESK_S, SD.s, f) : DESK_S;
          const o = p * (me ? 1 - v.deskOut : 1 - f);
          const lampLevel = me ? Math.max(v.answer, smooth(stag(v.desksLit, i, 7, 2))) : smooth(stag(v.desksLit, i, 7, 2));
          return (
            <Desk
              key={i}
              id={`${ID}-d${i}`}
              x={x}
              y={y + (1 - p) * 16}
              s={sc}
              o={o}
              title={title}
              titleO={me ? clamp((f - 0.6) * 2.5) : 0}
              level={lampLevel}
              tray={me ? 0.9 * (1 - f) : 0.9}
              glow={0.6 * smooth(stag(v.desksLit, i, 7, 2))}
            />
          );
        })}
      <T x={GCX} y={70} size={30} color={INK} o={v.scripted} weight={650}>
        Colleagues are scripted
      </T>
      {/* the script card, pinned above the desk */}
      {v.card > 0.002 && (
        <g opacity={v.card * (1 - v.deskOut)} transform={`translate(${SD.x + 20},${lerp(150, 176, smooth(v.card))}) rotate(-2)`}>
          <rect x={-170} y={-50} width={340} height={104} rx={4} fill="#000" opacity={0.35} transform="translate(4,6)" />
          <rect x={-170} y={-50} width={340} height={104} rx={4} fill={PAPER} />
          <circle cx={0} cy={-42} r={5} fill={MISS} />
          <text x={-148} y={-8} fontSize={22} fill="#2a241b" fontWeight={700}>
            answers: one request
          </text>
          <text x={-148} y={30} fontSize={22} fill="#2a241b" fontWeight={700}>
            promises: a time
          </text>
        </g>
      )}
      <T x={SD.x + 190} y={112} size={20} anchor="end" color={CREAM} o={v.card * (1 - v.deskOut)} weight={600} italic>
        an example
      </T>
      <T x={SD.x + 20} y={268} size={22} color={INK} o={v.whole} weight={600}>
        the whole project runs on scripts like this
      </T>
      {/* a request on the card, answered; a request beyond it, not */}
      {(() => {
        const lampX = SD.x + DESK_LAMP.x * SD.s;
        const lampY = SD.y + DESK_LAMP.y * SD.s;
        const a1 = Math.min(1, v.ask1);
        const a1o = v.ask1 > 1 ? 2 - v.ask1 : 1;
        return (
          <>
            <Bubble x={lerp(560, lampX - 150, smooth(a1))} y={lampY - 40} text="a request" o={clamp(a1 * 2) * a1o * (1 - v.deskOut)} />
            <Bubble x={lerp(560, lampX - 150, smooth(v.ask2))} y={lampY - 40 + Math.sin(v.wait * 10) * 2} text="?" w={90} o={clamp(v.ask2 * 2) * (1 - v.deskOut)} tone={mix(PAPER, '#a39c8e', v.wait)} />
          </>
        );
      })()}

      {/* ── line 6: one run each; English only */}
      {v.tile > 0.001 && (
        <g opacity={v.tile}>
          <Tile x={760} y={lerp(260, 230, smooth(v.tile))} s={150} level={0.85} o={1} glow={0.6} />
          <Die x={835} y={lerp(260, 230, smooth(v.tile)) - 30} s={54 * v.die} rot={Math.sin(v.wobble * 26) * 9 * (1 - v.wobble * 0.5)} o={clamp(v.die * 2)} />
        </g>
      )}
      <T x={835} y={440} size={30} color={CREAM} o={v.once} weight={650}>
        one run each
      </T>
      <Handbook id={`${ID}-hb`} x={1080} y={lerp(330, 310, smooth(v.book))} w={130} h={170} d={32} o={v.book} tab={v.book} />
      {v.bubble > 0.001 && (
        <g transform={`translate(${1150},${190}) scale(${v.bubble})`} opacity={clamp(v.bubble)}>
          <path d="M-56,-30 H56 Q70,-30 70,-16 V16 Q70,30 56,30 H-10 L-34,50 L-30,30 H-56 Q-70,30 -70,16 V-16 Q-70,-30 -56,-30 Z" fill={PAPER} />
          <text x={0} y={12} fontSize={34} fill="#2a241b" textAnchor="middle" fontWeight={800} opacity={v.en}>
            EN
          </text>
        </g>
      )}
      <T x={1090} y={440} size={30} color={CREAM} o={v.en} weight={650}>
        English only
      </T>

      {/* ── line 7: the best model's 56 days, packed small; its dark days stay empty */}
      {v.grid2 > 0.001 &&
        Array.from({ length: 56 }, (_, i) => {
          const { x, y } = tile7XY(i);
          const p = stag(v.grid2, i, 56, 12);
          const isLit = i < LIT;
          const litP = isLit ? stag(v.lit2, i, LIT, 1.5) : 0;
          // at six they all fold into the one large tile
          const fx = lerp(x, TILE8.x + TILE8.s / 2 - G7.tile / 2, foldE);
          const fy = lerp(y, TILE8.y + TILE8.s / 2 - G7.tile / 2, foldE);
          return <Tile key={`s${i}`} x={fx} y={fy + (1 - smooth(p)) * 10} s={G7.tile} level={clamp(litP)} o={p * (1 - foldE)} glow={isLit ? litP * 0.5 : 0} />;
        })}
      <T x={G7.x + G7W / 2} y={G7.y + G7H + 30} size={20} color={AMBER} o={v.n696b} weight={700}>
        Claude Fable 5.2:
      </T>
      <T x={G7.x + G7W / 2} y={G7.y + G7H + 62} size={28} color={AMBER} o={v.n696b} weight={700}>
        69.6%
      </T>
      {/* the causes across all 18 models, beside the grid */}
      <Stacks g={S7} p={v.causes7} namesO={v.names7} glow={v.glow7} row={v.row7} />
      <T x={S7.x0 + 2.5 * S7.dx} y={170} size={22} color={CREAM} o={v.head7} weight={650}>
        all 18 models, every traced failure
      </T>
      <T x={CK.x} y={CK.y - 66} size={60} color={INK} o={v.notYet} weight={750}>
        Not yet
      </T>

      {/* ── line 8: one day, its checks, one coral; the day goes dark; the checks stream into a bar, the day into a sliver */}
      {v.fold > 0.001 &&
        (() => {
          const k = foldE;
          const mor = smooth(v.mB);
          const sz0 = lerp(G7.tile, TILE8.s, k);
          const bx = TILE8.x + (TILE8.s - sz0) / 2;
          const by = TILE8.y + (TILE8.s - sz0) / 2;
          const x = lerp(bx, MB.x, mor);
          const y = lerp(by, MB.yB, mor);
          const w = lerp(sz0, MB.w * 0.098, mor);
          const h = lerp(sz0, MB.hB, mor);
          const d = smooth(v.dark);
          const sweepX = bx + lerp(-30, sz0 + 30, v.sweep);
          const N = FIELD.length;
          return (
            <g opacity={clamp(v.fold * 2)}>
              <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={lerp(28, 8, mor)} fill={AMBER} opacity={0.12 * (1 - d) + 0.1 * mor} />
              <rect x={x} y={y} width={w} height={h} rx={lerp(lerp(6, 24, k), 4, mor)} fill={mix(mix('#2a2418', '#0f0d0a', d), AMBER, mor)} stroke={mix(mix('#ffd98a', '#5a5040', d), AMBER, mor)} strokeOpacity={0.7} strokeWidth={2} />
              {FIELD.map((f, i) => {
                const q = stag(v.sweep, i, N, 12);
                if (q <= 0.001) return null;
                const m = i === MISSED1;
                const st = m ? 0 : smooth(stag(v.stream, i, N, 24));
                const x0 = bx + sz0 * f.u;
                const y0 = by + sz0 * f.v;
                const tx = MB.x + MB.w * 0.849 * ((i + 0.5) / N);
                const ty = MB.yA + MB.hA / 2;
                const lx = lerp(x0, tx, st);
                const ly = lerp(y0, ty, st) - Math.sin(st * Math.PI) * 30;
                const level = m ? 1 : Math.max(1 - d, Math.min(1, st * 3));
                const o = clamp(q * 2) * (m ? 1 - mor : 1 - clamp((st - 0.85) * 7));
                const big = m ? v.coral * 5 + bump(v.pulse, 0, 1) * 7 : 0;
                return <Lamp key={i} x={lx} y={ly} s={sz0 * 0.026 + big} level={q * level} color={m ? mix(GOOD, MISS, v.coral) : GOOD} stem={false} o={o} />;
              })}
              {v.sweep > 0.001 && v.sweep < 0.999 && (
                <g>
                  <rect x={sweepX - 30} y={by - 8} width={60} height={sz0 + 16} rx={24} fill={AMBER} opacity={0.12} />
                  <line x1={sweepX} y1={by - 8} x2={sweepX} y2={by + sz0 + 8} stroke="#fff1cf" strokeOpacity={0.6} strokeWidth={2} />
                </g>
              )}
            </g>
          );
        })()}
      {/* the line's point, inside the dial where "Not yet" was */}
      <T x={CK.x} y={196} size={32} color={INK} o={v.words} weight={700}>
        One missed check
      </T>
      <T x={CK.x} y={236} size={32} color={INK} o={v.words} weight={700}>
        fails the day
      </T>
      {/* chapter 1's two medians, as flat bars in the ring's green and amber */}
      <T x={MB.x} y={112} size={22} anchor="start" color={CREAM} o={v.median * 0.9} weight={600}>
        median of 18 models
      </T>
      {v.stream > 0.001 && (
        <g>
          <T x={MB.x} y={MB.yA - 14} size={28} anchor="start" color={GOOD} o={clamp(v.stream * 3)} weight={700}>
            84.9% of checks
          </T>
          <rect x={MB.x} y={MB.yA} width={MB.w} height={MB.hA} rx={6} fill="none" stroke={CREAM} strokeOpacity={0.22 * clamp(v.stream * 3)} />
          <rect x={MB.x} y={MB.yA} width={MB.w * 0.849 * clamp((v.stream - 0.15) / 0.85)} height={MB.hA} rx={6} fill={GOOD} opacity={0.9} />
        </g>
      )}
      {v.mB > 0.001 && (
        <g opacity={clamp(v.mB * 2)}>
          {/* the label beside the sliver; the 100% end marked, level with the checks bar's end */}
          <T x={MB.x + MB.w * 0.098 + 16} y={MB.yB + MB.hB / 2 + 10} size={28} anchor="start" color={AMBER} weight={700}>
            9.8% of days
          </T>
          <line x1={MB.x + MB.w} y1={MB.yB - 6} x2={MB.x + MB.w} y2={MB.yB + MB.hB + 6} stroke={CREAM} strokeOpacity={0.3} strokeWidth={1.5} />
          <line x1={MB.x} y1={MB.yB + MB.hB + 6} x2={MB.x + MB.w} y2={MB.yB + MB.hB + 6} stroke={CREAM} strokeOpacity={0.14} strokeWidth={1} />
        </g>
      )}
      {/* where the paper and the code are */}
      {v.plate > 0.002 && (
        <g opacity={v.plate}>
          <rect x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} rx={8} fill="#0d0b08" opacity={0.92} />
          {['ORGWorld: Benchmarking AI Agents as', 'Collaborative Coworkers in Realistic', 'Company Environments'].map((line, i) => (
            <T key={i} x={PLATE.x + 24} y={PLATE.y + 38 + i * 30} size={24} anchor="start" color={CREAM} weight={500}>
              {line}
            </T>
          ))}
          <T x={PLATE.x + 24} y={PLATE.y + 160} size={28} anchor="start" color={INK} weight={700}>
            ORGWorld · arXiv 2612.04464
          </T>
          <T x={PLATE.x + 24} y={PLATE.y + 198} size={28} anchor="start" color={CREAM} weight={600}>
            github.com/SecondAct-AI/ORGWorld
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
