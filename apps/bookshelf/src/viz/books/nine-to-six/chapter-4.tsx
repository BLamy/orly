// Nine to Six, chapter 4: the clock runs from noon to six beside 56 day tiles. One dark day opens into its checks and
// then into the causes of failure; the routine work is measured alone and beside the project; one scripted desk; one run
// each; the tiles fill to 39 with the dark days' slips in the cause key; at six, one day's checks, one coral, the day dark.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  Clock,
  DESK_LAMP,
  DESK_TITLES,
  Desk,
  GOOD,
  Handbook,
  INK,
  LAMP,
  Lamp,
  MISS,
  Nib,
  PAPER,
  Slip,
  T,
  bump,
  clamp,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const ID = 'nine-to-six-4';

const GREY = '#8f887b'; // every cause but Missed Work

// ── layout ───────────────────────────────────────────────────────────────────
const CK = { x: 320, y: 292, r: 215 };
const COLS = 14;
const ROWS = 4;
const TILE = 46;
const STEP = 49;
const GX = 556;
const GY = 84;
const GW = COLS * STEP - (STEP - TILE);
const GH = ROWS * STEP - (STEP - TILE);
const GCX = GX + GW / 2;
const tileXY = (i: number) => ({ x: GX + (i % COLS) * STEP, y: GY + Math.floor(i / COLS) * STEP });
const LIT = 39; // Claude Fable 5.2: 69.6% of 56
const SECOND = 31; // Gemini 4 Carbon: 55.4% of 56
const GY2 = GY + GH + 50; // Gemini 4 Carbon's own 56 tiles, directly beneath
// line 0: eighteen identical cards, three rows of six, under the grid beside the clock
const CARD = { w: 54, h: 54, gap: 7 };
const CARDS_X = GCX - (6 * CARD.w + 5 * CARD.gap) / 2;
const CARDS_Y = 316;
// line 8: the dark day slides left; the two chapter-1 medians as bars beside it; the plate under them
const SLID = { x: 560, y: 100, s: 280 };
const MB = { x: 880, w: 340, yA: 184, hA: 34, yB: 282, hB: 12 };
const PLATE = { x: 870, y: 350, w: 360, h: 120 };
const OPEN = 45; // the dark day that opens up
const DARK = Array.from({ length: 56 - LIT }, (_, k) => LIT + k);
// the 17 dark days' slips, in the cause key: about three in ten are Missed Work
const DARK_MISSED = [1, 4, 8, 11, 15];
const PILE = { x: 628, y: 492 };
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
const BIG8 = { x: GCX - 170, y: GY + 6, s: 340 };
const LEG2_Y = 530; // line 2's key, under the opened day
// the causes of failure, to scale by pile height (735, 469, 444, 333, 319, 172 → slips)
const CAUSES = [
  { name: ['Missed', 'Work'], n: 28, color: MISS },
  { name: ['Wrong', 'Time'], n: 18, color: GREY },
  { name: ['Wrong', 'Method'], n: 17, color: GREY },
  { name: ['Wrong', 'Content'], n: 13, color: GREY },
  { name: ['Stopped', 'Halfway'], n: 12, color: GREY },
  { name: ['Forbidden', 'Action'], n: 7, color: GREY },
];
const PILE_X = (k: number) => 672 + k * 100;
const PILE_BASE = 452;
const PILE_STEP = 10;
// routine work alone vs with the project, to scale
const BAR = { x: 600, w: 560, h: 40, yA: 192, yB: 340 };
const PROJ_DESKS = { y: 456, s: 0.5, step: 78, x0: 640 };
// the scripted desk
const SD = { x: 900, y: 452, s: 1.7 };
const SCRIPT_DESK = 4; // Operations Manager

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);

  // the hand runs from noon to four, then sweeps to six over line 7, and stands on six to the end
  const hours = tl.channel('hours', 12);
  tl.tween(hours, 16, { at: 0, dur: voice.at(7), ease: ease.linear });
  tl.tween(hours, 17.85, { at: voice.at(7), dur: voice.at(8) - voice.at(7), ease: ease.linear });
  tl.tween(hours, 18, { at: voice.on(8, 'six') - 0.1, dur: 0.5, ease: ease.pop });
  const sheen = tl.channel('sheen', 200);
  tl.tween(sheen, 200 + 300, { at: 0, dur: D, ease: ease.linear });
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const clockIn = tl.channel('clockIn', 0);
  tl.tween(clockIn, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // ── line 0: the same days; eighteen identical nibs, the same note and toolbox
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: voice.on(0, 'same days') - 0.1, dur: 1.4, ease: ease.linear });
  const cap0 = tl.channel('cap0', 0);
  tl.tween(cap0, 1, { at: voice.on(0, 'same days'), dur: 0.5, ease: ease.enter });
  const models = tl.channel('models', 0);
  tl.tween(models, 1, { at: voice.on(0, 'same short') - 0.1, dur: 1.0, ease: ease.linear });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(0, 'short prompt'), dur: 0.5, ease: ease.enter });
  const tools = tl.channel('tools', 0); // each card's toolbox flashes once
  tl.tween(tools, 1, { at: voice.on(0, 'same tools') + 0.1, dur: 0.7, ease: ease.linear });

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
  const pale = tl.channel('pale', 0); // 31 of them lit
  tl.tween(pale, 1, { at: voice.on(1, '55.4'), dur: 1.2, ease: ease.linear });

  // ── line 2: one dark tile of 5.2's grid opens into a field of checks; two are coral
  const n2 = voice.at(2);
  for (const c of [cap0, n696, n554, pale, gem]) tl.tween(c, 0, { at: n2 - 0.1, dur: 0.4, ease: ease.enter });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(2, 'failed'), dur: 1.0, ease: ease.move });
  const checks = tl.channel('checks', 0);
  tl.tween(checks, 1, { at: voice.on(2, 'failed') + 0.4, dur: 1.0, ease: ease.linear });
  const cap2 = tl.channel('cap2', 0);
  tl.tween(cap2, 1, { at: voice.on(2, 'failed') + 0.4, dur: 0.5, ease: ease.enter });
  const two = tl.channel('two', 0);
  tl.tween(two, 1, { at: voice.on(2, 'two'), dur: 0.5, ease: ease.pop });

  // ── line 3: the day breaks into the causes of failure, piled to scale
  const n3 = voice.on(3, 'Tracing');
  tl.tween(cap2, 0, { at: n3 - 0.1, dur: 0.4, ease: ease.enter });
  const causes = tl.channel('causes', 0);
  tl.tween(causes, 1, { at: n3, dur: 2.4, ease: ease.linear });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: n3 + 0.3, dur: 0.6, ease: ease.enter });
  const three = tl.channel('three', 0);
  tl.tween(three, 1, { at: voice.on(3, 'three in ten'), dur: 0.5, ease: ease.enter });
  const fall = tl.channel('fall', 0);
  tl.tween(fall, 1, { at: voice.on(3, 'work that was due'), dur: 0.9, ease: ease.move });

  // ── line 4: routine work alone vs with the project, to scale
  const n4 = voice.at(4);
  for (const c of [causes, names, three, fall, open, two]) tl.tween(c, 0, { at: n4 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(grid, 0, { at: n4 - 0.1, dur: 0.5, ease: ease.enter });
  const frames = tl.channel('frames', 0); // two empty bars, waiting for their numbers
  tl.tween(frames, 1, { at: n4 + 0.3, dur: 0.8, ease: ease.move });
  const days10 = tl.channel('days10', 0);
  tl.tween(days10, 1, { at: voice.on(4, 'ten test days'), dur: 0.7, ease: ease.linear });
  const six6 = tl.channel('six6', 0);
  tl.tween(six6, 1, { at: voice.on(4, 'six models'), dur: 0.6, ease: ease.linear });
  const barA = tl.channel('barA', 0);
  tl.tween(barA, 1, { at: voice.on(4, '42.2'), dur: 0.9, ease: ease.move });
  const barB = tl.channel('barB', 0);
  tl.tween(barB, 1, { at: voice.on(4, '30.6'), dur: 0.9, ease: ease.move });
  const lost = tl.channel('lost', 0);
  tl.tween(lost, 1, { at: voice.on(4, '30.6') + 0.5, dur: 0.6, ease: ease.enter });
  const desks = tl.channel('desks', 0);
  tl.tween(desks, 1, { at: voice.on(4, 'project'), dur: 0.9, ease: ease.linear });

  // ── line 5: one desk, one script card (an example); a request beyond it gets nothing
  const n5 = voice.at(5);
  for (const c of [frames, days10, six6, barA, barB, lost]) tl.tween(c, 0, { at: n5 - 0.1, dur: 0.5, ease: ease.enter });
  const focus = tl.channel('focus', 0); // the row gives way to one big desk
  tl.tween(focus, 1, { at: voice.on(5, 'Colleagues'), dur: 1.0, ease: ease.move });
  const scripted = tl.channel('scripted', 0);
  tl.tween(scripted, 1, { at: voice.on(5, 'Colleagues'), dur: 0.5, ease: ease.enter });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(5, 'fixed scripts'), dur: 0.6, ease: ease.move });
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
  for (const c of [scripted, card, ask2]) tl.tween(c, 0, { at: n6 - 0.1, dur: 0.5, ease: ease.enter });
  const deskOut = tl.channel('deskOut', 0);
  tl.tween(deskOut, 1, { at: n6 - 0.1, dur: 0.5, ease: ease.enter });
  const tile = tl.channel('tile', 0);
  tl.tween(tile, 1, { at: voice.on(6, 'only once'), dur: 0.7, ease: ease.move });
  const once = tl.channel('once', 0);
  tl.tween(once, 1, { at: voice.on(6, 'only once'), dur: 0.5, ease: ease.enter });
  const die = tl.channel('die', 0);
  tl.tween(die, 1, { at: voice.on(6, 'carries some chance') - 0.1, dur: 0.6, ease: ease.pop });
  const wobble = tl.channel('wobble', 0);
  tl.tween(wobble, 1, { at: voice.on(6, 'carries'), dur: voice.end(6) - voice.on(6, 'carries') + 0.6, ease: ease.linear });
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: voice.on(6, 'handbook'), dur: 0.6, ease: ease.move });
  const bubble = tl.channel('bubble', 0);
  tl.tween(bubble, 1, { at: voice.on(6, 'every message'), dur: 0.5, ease: ease.pop });
  const en = tl.channel('en', 0);
  tl.tween(en, 1, { at: voice.on(6, 'English'), dur: 0.4, ease: ease.enter });

  // ── line 7: not yet; the tiles fill one by one to 39; the dark days' slips; Missed Work piles on the floor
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
  const slips = tl.channel('slips', 0);
  tl.tween(slips, 1, { at: voice.on(7, 'across all'), dur: 1.2, ease: ease.linear });
  const key7 = tl.channel('key7', 0); // the cards' key: red Missed Work, grey other causes
  tl.tween(key7, 1, { at: voice.on(7, 'across all'), dur: 0.5, ease: ease.enter });
  const glowMiss = tl.channel('glowMiss', 0);
  tl.tween(glowMiss, 1, { at: voice.on(7, 'commonest'), dur: 0.5, ease: ease.enter });
  const pile = tl.channel('pile', 0);
  tl.tween(pile, 1, { at: voice.on(7, 'due and never done'), dur: 0.8, ease: ease.move });

  // ── line 8: at six; the grid folds into one day; its checks; one coral; the day goes dark
  const n8 = voice.at(8);
  for (const c of [n696b, slips, pile, glowMiss, key7]) tl.tween(c, 0, { at: n8 - 0.1, dur: 0.5, ease: ease.enter });
  const six = tl.channel('six', 0);
  tl.tween(six, 1, { at: voice.on(8, 'six') - 0.05, dur: 0.6, ease: ease.enter });
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.on(8, 'At six'), dur: 1.0, ease: ease.move });
  tl.tween(notYet, 0, { at: voice.on(8, 'reads'), dur: 0.5, ease: ease.enter });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(8, 'reads the records'), dur: 1.2, ease: ease.linear });
  const coral = tl.channel('coral', 0);
  tl.tween(coral, 1, { at: voice.on(8, 'one missed check'), dur: 0.5, ease: ease.pop });
  const dark = tl.channel('dark', 0);
  tl.tween(dark, 1, { at: voice.on(8, 'fails the day'), dur: 0.7, ease: ease.enter });
  const words = tl.channel('words', 0);
  tl.tween(words, 1, { at: voice.on(8, 'one missed check'), dur: 0.5, ease: ease.enter });
  // the red lamp pulses once as every green one goes out; the dark day slides left
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(8, 'fails the day'), dur: 0.8, ease: ease.linear });
  const slide = tl.channel('slide', 0);
  tl.tween(slide, 1, { at: voice.on(8, 'fails the day') + 0.5, dur: 1.0, ease: ease.move });
  // chapter 1's two medians come back as bars: checks, then days
  const mA = tl.channel('mA', 0);
  tl.tween(mA, 1, { at: voice.on(8, 'pass most'), dur: 0.9, ease: ease.move });
  tl.tween(words, 0, { at: voice.on(8, 'pass most') - 0.1, dur: 0.5, ease: ease.enter });
  const mB = tl.channel('mB', 0);
  tl.tween(mB, 1, { at: voice.on(8, 'finish few'), dur: 0.6, ease: ease.move });
  // the clock goes back to a faint backdrop; the plate says where the paper and the code are
  tl.tween(clockIn, 0.2, { at: voice.on(8, 'finish few'), dur: 0.8, ease: ease.enter });
  const plate = tl.channel('plate', 0);
  tl.tween(plate, 1, { at: voice.on(8, 'finish few') + 0.2, dur: 0.7, ease: ease.enter });

  return {
    tl,
    ch: {
      hours, sheen, life, clockIn, grid, cap0, models, same, lit, n696, pale, n554, open, checks, cap2, two, causes, names,
      three, fall, frames, days10, six6, barA, barB, lost, desks, focus, scripted, card, ask1, answer, ask2, wait, deskOut, tile,
      once, die, wobble, book, bubble, en, notYet, grid2, lit2, n696b, slips, glowMiss, pile, six, fold, sweep, coral,
      dark, words, tools, gem, key7, pulse, slide, mA, mB, plate,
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
      {level > 0.05 && <rect x={x + 5} y={y + 5} width={s - 10} height={s * 0.24} rx={5} fill="#fff6dc" opacity={0.22 * level} />}
    </g>
  );
}

/** one model's card: a nib, its six-line note, its toolbox */
function ModelCard({ id, x, y, o, flash }: { id: string; x: number; y: number; o: number; flash: number }) {
  if (o <= 0.002) return null;
  const { w, h } = CARD;
  return (
    <g opacity={clamp(o)}>
      <rect x={x} y={y} width={w} height={h} rx={7} fill="#1d1a14" stroke={CREAM} strokeOpacity={0.3} strokeWidth={1.2} />
      <Nib id={id} x={x + 14} y={y + 20} s={14} o={1} glow={0} />
      {/* the note: six lines */}
      <rect x={x + 26} y={y + 6} width={22} height={26} rx={1.5} fill={PAPER} />
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <rect key={r} x={x + 29} y={y + 9.5 + r * 3.6} width={r % 2 ? 12 : 16} height={1.5} fill="#2a241b" opacity={0.5} />
      ))}
      {/* the toolbox */}
      {flash > 0.01 && <rect x={x + 21} y={y + 32} width={32} height={22} rx={6} fill={AMBER} opacity={0.35 * flash} />}
      <path d={`M${x + 32},${y + 40} V${y + 37} H${x + 42} V${y + 40}`} fill="none" stroke={mix(CREAM, '#fff6dc', flash)} strokeOpacity={0.75} strokeWidth={1.5} />
      <rect x={x + 26} y={y + 40} width={22} height={10} rx={2} fill={mix(MISS, '#ffd98a', flash)} opacity={0.8 + 0.2 * flash} />
      <rect x={x + 26} y={y + 44} width={22} height={1.4} fill="#000" opacity={0.3} />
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
  const gridO = Math.max(v.grid, v.grid2);
  const openE = smooth(v.open);
  const foldE = smooth(v.fold);

  return (
    <g>
      <Clock id={ID} cx={CK.x} cy={CK.y} r={CK.r} hours={v.hours} o={v.clockIn} sheen={v.sheen} sixGlow={v.six} numerals={1 - v.mB} />

      {/* ── line 0: eighteen identical cards, each with the same nib, note and toolbox */}
      {v.models > 0.001 &&
        Array.from({ length: 18 }, (_, i) => {
          const p = smooth(stag(v.models, i, 18, 4));
          const x = CARDS_X + (i % 6) * (CARD.w + CARD.gap);
          const y = CARDS_Y + Math.floor(i / 6) * (CARD.h + CARD.gap) + (1 - p) * 12;
          return <ModelCard key={i} id={`${ID}-m${i}`} x={x} y={y} o={p} flash={bump(v.tools, 0, 1)} />;
        })}
      <T x={CARDS_X - 20} y={CARDS_Y + (3 * CARD.h + 2 * CARD.gap) / 2 + 9} size={26} anchor="end" color={INK} o={v.same} weight={650}>
        18 models
      </T>

      {/* ── the 56 days */}
      {gridO > 0.001 &&
        Array.from({ length: COLS * ROWS }, (_, i) => {
          const { x, y } = tileXY(i);
          const p = v.grid2 > 0 ? stag(v.grid2, i, 56, 12) : stag(v.grid, i, 56, 10);
          const isLit = i < LIT;
          const litP = isLit ? (v.grid2 > 0 ? stag(v.lit2, i, LIT, 1.5) : stag(v.lit, i, LIT, 4)) : 0;
          // the tile that opens in line 2 leaves the grid; the others step back while it's open
          const dimOpen = (i === OPEN ? 1 - clamp(v.open * 4) : 1 - 0.88 * openE) * (1 - clamp(v.causes * 3));
          // at six they all fold into the one large tile
          const fx = lerp(x, BIG8.x + BIG8.s / 2 - TILE / 2, foldE);
          const fy = lerp(y, BIG8.y + BIG8.s / 2 - TILE / 2, foldE);
          return (
            <Tile
              key={i}
              x={fx}
              y={fy + (1 - smooth(p)) * 14}
              s={TILE}
              level={clamp(litP)}
              o={p * dimOpen * (1 - foldE)}
              glow={isLit ? litP * 0.5 : 0}
            />
          );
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
      {v.cap0 > 0.002 && (
        <g opacity={v.cap0}>
          <T x={GX} y={GY - 22} size={22} anchor="start" color={CREAM} weight={600}>
            one tile = one day
          </T>
          <rect x={GX + GW - 168} y={GY - 40} width={22} height={22} rx={5} fill={AMBER} />
          <T x={GX + GW} y={GY - 22} size={22} anchor="end" color={CREAM} weight={600}>
            lit = finished
          </T>
        </g>
      )}
      {/* each grid named under it, in its own colour */}
      <T x={GX} y={GY + GH + 33} size={26} anchor="start" color={AMBER} o={v.n696} weight={700}>
        Claude Fable 5.2: 69.6%
      </T>
      <T x={GX} y={GY2 + GH + 33} size={26} anchor="start" color={LAMP} o={v.n554} weight={700}>
        Gemini 4 Carbon: 55.4%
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

      {/* ── line 3: the causes, piled to scale, each named in the key */}
      {v.causes > 0.001 &&
        CAUSES.map((c, k) => {
          const cx = PILE_X(k);
          const lead = k === 0;
          return (
            <g key={k}>
              {Array.from({ length: c.n }, (_, j) => {
                const p = stag(v.causes, j + k * 1.5, 28 + 8, 3);
                if (p <= 0.001) return null;
                // the top slip of Missed Work slides off onto the floor
                const isTop = lead && j === c.n - 1;
                const fe = isTop ? smooth(v.fall) : 0;
                const x = lerp(cx + Math.sin(j * 2.3 + k) * 4, 618, fe);
                const y = lerp(PILE_BASE - j * PILE_STEP - (1 - smooth(p)) * 24, PILE_BASE + 6, fe);
                return (
                  <Slip
                    key={j}
                    x={x}
                    y={y}
                    w={66}
                    h={16}
                    rot={lerp(Math.sin(j * 1.7 + k * 3) * 3, -14, fe)}
                    tone={c.color}
                    o={clamp(p * 2) * (lead ? 1 : 0.92)}
                    lines={0}
                    glow={lead ? v.three * 0.5 : 0}
                    glowColor={MISS}
                  />
                );
              })}
              {c.name.map((line, li) => (
                <T key={li} x={cx} y={PILE_BASE + 40 + li * 23} size={20} color={lead ? MISS : CREAM} o={v.names} weight={lead ? 750 : 600}>
                  {line}
                </T>
              ))}
            </g>
          );
        })}
      <T x={PILE_X(0)} y={PILE_BASE - 28 * PILE_STEP - 26} size={28} color={MISS} o={v.three} weight={700}>
        about 3 in 10
      </T>

      {/* ── line 4: the routine work, alone and beside the project */}
      {/* ten test days and six models, in the corner */}
      {v.days10 > 0.002 &&
        Array.from({ length: 10 }, (_, i) => {
          const p = stag(v.days10, i, 10, 3);
          return <Tile key={i} x={BAR.x + i * 19} y={74} s={15} level={0} o={p} glow={0} />;
        })}
      <T x={BAR.x + 200} y={88} size={20} anchor="start" color={CREAM} o={v.days10} weight={600}>
        10 test days
      </T>
      {v.six6 > 0.002 &&
        Array.from({ length: 6 }, (_, i) => {
          const p = stag(v.six6, i, 6, 3);
          return <Nib key={i} id={`${ID}-s${i}`} x={950 + i * 22} y={80} s={11} o={p} glow={0.2} />;
        })}
      <T x={1090} y={88} size={20} anchor="start" color={CREAM} o={v.six6} weight={600}>
        6 models
      </T>
      {v.frames > 0.001 && (
        <g opacity={v.frames}>
          <rect x={BAR.x} y={BAR.yA} width={BAR.w * smooth(v.frames)} height={BAR.h} rx={6} fill="none" stroke={CREAM} strokeOpacity={0.25} />
          <rect x={BAR.x} y={BAR.yB} width={BAR.w * smooth(v.frames)} height={BAR.h} rx={6} fill="none" stroke={CREAM} strokeOpacity={0.25} />
        </g>
      )}
      {(v.barA > 0.001 || v.barB > 0.001) && (
        <g>
          {/* bar A: alone */}
          <g opacity={clamp(v.barA * 2)}>
            <T x={BAR.x} y={BAR.yA - 16} size={24} anchor="start" color={CREAM} weight={650}>
              routine work alone
            </T>
            <rect x={BAR.x} y={BAR.yA} width={BAR.w * 0.422 * smooth(v.barA)} height={BAR.h} rx={6} fill={GOOD} opacity={0.9} />
            <T x={BAR.x + BAR.w * 0.422 + 18} y={BAR.yA + 34} size={44} anchor="start" color={GOOD} weight={700}>
              42.2%
            </T>
          </g>
          {/* bar B: with the project; the drop in red */}
          <g opacity={clamp(v.barB * 2)}>
            <T x={BAR.x} y={BAR.yB - 16} size={24} anchor="start" color={CREAM} weight={650}>
              routine work with the project
            </T>
            <rect x={BAR.x} y={BAR.yB} width={BAR.w * lerp(0.422, 0.306, smooth(v.barB))} height={BAR.h} rx={6} fill={GOOD} opacity={0.9} />
            <rect x={BAR.x + BAR.w * 0.306} y={BAR.yB} width={BAR.w * 0.116} height={BAR.h} rx={4} fill={MISS} opacity={0.75 * v.lost} />
            <line x1={BAR.x + BAR.w * 0.422} y1={BAR.yA + BAR.h} x2={BAR.x + BAR.w * 0.422} y2={BAR.yB + BAR.h} stroke={CREAM} strokeOpacity={0.35 * v.lost} strokeDasharray="5 5" strokeWidth={1.5} />
            <T x={BAR.x + BAR.w * 0.364} y={BAR.yB + BAR.h + 30} size={24} color={MISS} o={v.lost} weight={700}>
              lost
            </T>
            <T x={BAR.x + BAR.w * 0.422 + 18} y={BAR.yB + 34} size={44} anchor="start" color={GOOD} weight={700}>
              30.6%
            </T>
          </g>
        </g>
      )}

      {/* the project's desks; then one of them, with its script */}
      {v.desks > 0.001 &&
        DESK_TITLES.map((title, i) => {
          const p = smooth(stag(v.desks, i, 7, 3));
          const me = i === SCRIPT_DESK;
          const f = smooth(v.focus);
          if (!me && f >= 0.999) return null;
          const x0 = PROJ_DESKS.x0 + i * PROJ_DESKS.step;
          const x = me ? lerp(x0, SD.x, f) : x0;
          const y = me ? lerp(PROJ_DESKS.y, SD.y, f) : PROJ_DESKS.y;
          const sc = me ? lerp(PROJ_DESKS.s, SD.s, f) : PROJ_DESKS.s;
          const o = p * (me ? 1 - v.deskOut : 1 - f);
          const lampLevel = me ? v.answer : 0;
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
            />
          );
        })}
      <T x={PROJ_DESKS.x0 - 40} y={PROJ_DESKS.y + 40} size={24} anchor="end" color={LAMP} o={v.desks * (1 - v.focus)} weight={700}>
        the project
      </T>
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
            answers: guest count
          </text>
          <text x={-148} y={30} fontSize={22} fill="#2a241b" fontWeight={700}>
            promises: by 14:00
          </text>
        </g>
      )}
      <T x={SD.x + 186} y={260} size={20} anchor="end" color={CREAM} o={v.card * (1 - v.deskOut)} weight={600} italic>
        an example
      </T>
      {/* a request on the card, answered; a request beyond it, not */}
      {(() => {
        const lampX = SD.x + DESK_LAMP.x * SD.s;
        const lampY = SD.y + DESK_LAMP.y * SD.s;
        const a1 = Math.min(1, v.ask1);
        const a1o = v.ask1 > 1 ? 2 - v.ask1 : 1;
        return (
          <>
            <Bubble x={lerp(560, lampX - 150, smooth(a1))} y={lampY - 40} text="guest count?" o={clamp(a1 * 2) * a1o * (1 - v.deskOut)} />
            <Bubble x={lerp(560, lampX - 150, smooth(v.ask2))} y={lampY - 40 + Math.sin(v.wait * 10) * 2} text="parking spaces?" w={210} o={clamp(v.ask2 * 2) * (1 - v.deskOut)} tone={mix(PAPER, '#a39c8e', v.wait)} />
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

      {/* ── line 7: the dark days' slips, in the cause key; Missed Work piles on the floor */}
      {v.slips > 0.001 &&
        DARK.map((i, k) => {
          const { x, y } = tileXY(i);
          const p = stag(v.slips, k, DARK.length, 4);
          if (p <= 0.001) return null;
          const m = DARK_MISSED.indexOf(k);
          const isMiss = m >= 0;
          const pe = isMiss ? smooth(stag(v.pile, m, DARK_MISSED.length, 2)) : 0;
          const sx = lerp(x + TILE * 0.55, PILE.x + Math.sin(m * 2.1) * 6, pe);
          const sy = lerp(y + TILE * 0.62 + (1 - smooth(p)) * -14, PILE.y - m * 11, pe);
          return (
            <Slip
              key={k}
              x={sx}
              y={sy}
              w={lerp(30, 60, pe)}
              h={lerp(20, 16, pe)}
              rot={lerp(((k * 37) % 30) - 15, Math.sin(m * 1.3) * 5, pe)}
              tone={isMiss ? MISS : GREY}
              o={clamp(p * 2)}
              lines={pe > 0.5 ? 0 : 2}
              glow={isMiss ? v.glowMiss * (0.6 + 0.4 * Math.sin(v.life * 6)) : 0}
              glowColor={MISS}
            />
          );
        })}
      <T x={PILE.x} y={PILE.y + 40} size={22} color={MISS} o={v.pile} weight={750}>
        Missed Work
      </T>
      {/* the cards' key, one line under the grid */}
      {v.key7 > 0.002 && (
        <g opacity={v.key7}>
          <rect x={GX + 336} y={GY + GH + 17} width={24} height={17} rx={3} fill={MISS} />
          <T x={GX + 368} y={GY + GH + 32} size={20} anchor="start" color={CREAM} weight={600}>
            Missed Work
          </T>
          <rect x={GX + 506} y={GY + GH + 17} width={24} height={17} rx={3} fill={GREY} />
          <T x={GX + 538} y={GY + GH + 32} size={20} anchor="start" color={CREAM} weight={600}>
            other causes
          </T>
        </g>
      )}
      <T x={GX} y={GY + GH + 33} size={26} anchor="start" color={AMBER} o={v.n696b} weight={700}>
        Claude Fable 5.2: 69.6%
      </T>
      <T x={CK.x} y={CK.y - 66} size={60} color={INK} o={v.notYet} weight={750}>
        Not yet
      </T>

      {/* ── line 8: one day, its checks, one coral; the day goes dark */}
      {v.fold > 0.001 &&
        (() => {
          const k = foldE;
          const sl = smooth(v.slide);
          const sz = lerp(lerp(TILE, BIG8.s, k), SLID.s, sl);
          const x = lerp(BIG8.x + (BIG8.s - sz) / 2, SLID.x, sl);
          const y = lerp(BIG8.y + (BIG8.s - sz) / 2, SLID.y, sl);
          const sweepX = x + lerp(-40, sz + 40, v.sweep);
          const d = smooth(v.dark);
          return (
            <g opacity={clamp(v.fold * 2)}>
              <rect x={x - 10} y={y - 10} width={sz + 20} height={sz + 20} rx={28} fill={AMBER} opacity={0.12 * (1 - d)} />
              <rect x={x} y={y} width={sz} height={sz} rx={lerp(8, 24, k)} fill={mix('#2a2418', '#0f0d0a', d)} stroke={mix('#ffd98a', '#5a5040', d)} strokeOpacity={0.7} strokeWidth={2} />
              <CheckField
                x={x}
                y={y}
                s={sz}
                p={v.sweep}
                color={(i) => {
                  const m = i === MISSED1;
                  return { c: m ? mix(GOOD, MISS, v.coral) : GOOD, big: m ? v.coral * 5 + bump(v.pulse, 0, 1) * 7 : 0, level: m ? 1 : 1 - d };
                }}
              />
              {v.sweep > 0.001 && v.sweep < 0.999 && (
                <g>
                  <rect x={sweepX - 36} y={y - 8} width={72} height={sz + 16} rx={26} fill={AMBER} opacity={0.14} />
                  <line x1={sweepX} y1={y - 8} x2={sweepX} y2={y + sz + 8} stroke="#fff1cf" strokeOpacity={0.7} strokeWidth={2.5} />
                </g>
              )}
            </g>
          );
        })()}
      <T x={BIG8.x + BIG8.s / 2} y={BIG8.y + BIG8.s + 62} size={36} color={INK} o={v.words} weight={700}>
        One missed check fails the day
      </T>
      {/* chapter 1's two medians, as flat bars in the ring's green and amber */}
      {v.mA > 0.001 && (
        <g opacity={clamp(v.mA * 2)}>
          <T x={MB.x} y={MB.yA - 14} size={28} anchor="start" color={GOOD} weight={700}>
            84.9% of checks
          </T>
          <rect x={MB.x} y={MB.yA} width={MB.w} height={MB.hA} rx={6} fill="none" stroke={CREAM} strokeOpacity={0.22} />
          <rect x={MB.x} y={MB.yA} width={MB.w * 0.849 * smooth(v.mA)} height={MB.hA} rx={6} fill={GOOD} opacity={0.9} />
        </g>
      )}
      {v.mB > 0.001 && (
        <g opacity={clamp(v.mB * 2)}>
          <T x={MB.x} y={MB.yB - 14} size={28} anchor="start" color={AMBER} weight={700}>
            9.8% of days
          </T>
          <rect x={MB.x} y={MB.yB} width={MB.w} height={MB.hB} rx={4} fill="none" stroke={CREAM} strokeOpacity={0.22} />
          <rect x={MB.x} y={MB.yB} width={MB.w * 0.098 * smooth(v.mB)} height={MB.hB} rx={4} fill={AMBER} />
        </g>
      )}
      <T x={MB.x} y={MB.yB + 42} size={20} anchor="start" color={CREAM} o={v.mB * 0.85} weight={500}>
        median of 18 models
      </T>
      {/* where the paper and the code are */}
      {v.plate > 0.002 && (
        <g opacity={v.plate}>
          <rect x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} rx={8} fill="#0d0b08" opacity={0.92} />
          <T x={PLATE.x + 20} y={PLATE.y + 36} size={26} anchor="start" color={CREAM} weight={700}>
            ORGWorld
          </T>
          <T x={PLATE.x + 20} y={PLATE.y + 70} size={20} anchor="start" color={CREAM} weight={500}>
            arXiv 2612.04464
          </T>
          <T x={PLATE.x + 18} y={PLATE.y + 100} size={18} anchor="start" color={CREAM} weight={500}>
            github.com/SecondAct-AI/ORGWorld
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
