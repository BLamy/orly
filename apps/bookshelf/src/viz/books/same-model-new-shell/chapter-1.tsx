// Same Model, New Shell, chapter 1: a crab clicks a tag onto a patient card and calls it done from a screenshot; the
// tag vanishes on reload. The crab grows a shell of cards (its harness), freezes, and a grid of tasks shows that a fix
// to one can quietly break another; a verifier judges each run, and the same agent's runs differ from try to try.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  CHIP,
  CHIP_AT,
  DIM,
  Defs,
  Example,
  FONT,
  GOLD,
  GOOD,
  ICE,
  INK,
  Label,
  Mark,
  Patient,
  ReloadArrow,
  SHELL,
  SHELL_HI,
  ShellCards,
  Crab,
  CrabOutline,
  Stamp,
  Tile,
  bump,
  clamp,
  lerp,
  slotGeom,
  smooth,
  span,
} from './cast';
import type { CardKind, CardState, Pt } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'same-model-new-shell-1';

// ── the grid of tasks: 40 tiles, an example ──
const COLS = 8;
const ROWS = 5;
const TS = 50;
const PITCH = 62;
const GX = 735;
const GY = 196;
const tileXY = (i: number): Pt => [GX + (i % COLS) * PITCH, GY + Math.floor(i / COLS) * PITCH];
const T_FIX = 6; // the task the new rule fixes: top right
const T_BRK = 33; // the task it quietly breaks: far across, bottom left
const T_NOISE = 19; // the task whose runs differ: the tile that flickers
const CLUSTER = new Set([5, 6, 7, 13, 14, 15]);
// the order the verifier's beam reaches each column
const colOf = (i: number) => i % COLS;

// ── poses for the crab: before the shell, with the shell at centre, and beside the grid ──
const POSE0 = { x: 960, y: 430, s: 1.55 };
const POSE1 = { x: 540, y: 425, s: 1.7 };
const POSE2 = { x: 300, y: 440, s: 1.3 };

// ── the patient card ──
const CARD0 = { x: 420, y: 300, s: 1 };
const CARD_CORNER = { x: 1178, y: 138, s: 0.32 };

// the first prompt card, big and readable, before it becomes the shell's first card
const PROMPT = { x: 930, y: 172, w: 290, h: 168 };
const PROMPT_LINES = ['make the change', 'screenshot', 'stop'];

const N_SLOTS = 10;
const SLOT_EDIT = 4;
const SLOT_RULE = 9;
const SLOT_EDIT2 = 7;
const SLOT_EDIT3 = 1;
const SLOT_FLOW = 2;
// this chapter's shell: the four parts line 3 names (prompts, tools, notes, control flow), each card carrying its kind;
// control flow sits on the big front card clear of the crab's head, where its two words and its three steps fit
const KINDS1: CardKind[] = ['prompt', 'note', 'flow', 'prompt', 'tool', 'note', 'tool', 'note', 'tool', 'note'];
// what each edit in line 4 swaps in: only the kinds already named
const EDITS: { slot: number; kind: CardKind }[] = [
  { slot: SLOT_EDIT, kind: 'note' },
  { slot: SLOT_EDIT2, kind: 'tool' },
  { slot: SLOT_EDIT3, kind: 'prompt' },
];

// drifting motes: life in the dark
const MOTES = Array.from({ length: 26 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12543.123;
  const fa = a - Math.floor(a);
  const fb = b - Math.floor(b);
  return { x: 60 + fa * 1160, y: 60 + fb * 520, r: 1 + (i % 3) * 0.7, sp: 6 + (i % 5) * 3 };
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — the card, the goal, the click
  const card = tl.channel('card', 0);
  const cardPose = tl.channel('cardPose', CARD0);
  const crabIn = tl.channel('crabIn', 0);
  const goal = tl.channel('goal', 0);
  const cursor = tl.channel('cursor', 0);
  const cursorO = tl.channel('cursorO', 0);
  const chip = tl.channel('chip', 0);
  const chipO = tl.channel('chipO', 1);
  const click = tl.channel('click', 0);
  const recLabel = tl.channel('recLabel', 0);

  tl.tween(card, 1, { at: 0.2, dur: 0.9, ease: ease.enter });
  tl.tween(crabIn, 1, { at: 0.5, dur: 0.9, ease: ease.enter });
  tl.tween(recLabel, 1, { at: voice.on(0, 'record'), dur: 0.5, ease: ease.enter });
  tl.tween(goal, 1, { at: voice.on(0, 'add the tag'), dur: 0.5, ease: ease.enter });
  tl.tween(cursorO, 1, { at: voice.on(0, 'Flu-Season'), dur: 0.4, ease: ease.enter });
  tl.tween(cursor, 1, { at: voice.on(0, 'Flu-Season') + 0.2, dur: voice.on(0, 'clicks') - voice.on(0, 'Flu-Season') - 0.2, ease: ease.move });
  tl.tween(click, 1, { at: voice.on(0, 'clicks'), dur: 0.6, ease: ease.linear });
  tl.tween(chip, 1, { at: voice.on(0, 'clicks') + 0.05, dur: 0.55, ease: ease.pop });
  tl.tween(goal, 0, { at: voice.on(0, 'clicks') + 0.2, dur: 0.3, ease: ease.linear });
  tl.tween(cursorO, 0, { at: voice.on(0, 'screen'), dur: 0.5, ease: ease.linear });

  // line 1 — the prompt; what an agent following it could do (a sketch); a dashed DONE
  const prompt = tl.channel('prompt', 0);
  const pl = tl.channel('pl', 0); // how many of the three lines have been read
  const flash = tl.channel('flash', 0);
  const finder = tl.channel('finder', 0);
  const chipGlow = tl.channel('chipGlow', 0);
  const done = tl.channel('done', 0);
  const sketch = tl.channel('sketch', 0);
  tl.tween(sketch, 1, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  tl.tween(prompt, 1, { at: voice.on(1, 'prompt') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(pl, 1, { at: voice.on(1, 'make'), dur: 0.35, ease: ease.enter });
  tl.tween(pl, 2, { at: voice.on(1, 'screenshot'), dur: 0.35, ease: ease.enter });
  tl.tween(pl, 3, { at: voice.on(1, 'stop'), dur: 0.35, ease: ease.enter });
  // the agent's screenshot: "could take the screenshot"
  tl.tween(flash, 1, { at: voice.on(1, 'take the screenshot'), dur: 0.7, ease: ease.linear });
  tl.tween(finder, 1, { at: voice.on(1, 'take the screenshot'), dur: 0.4, ease: ease.enter });
  tl.tween(chipGlow, 1, { at: voice.on(1, 'see'), dur: 0.4, ease: ease.enter });
  tl.tween(finder, 0, { at: voice.on(1, 'say done') - 0.2, dur: 0.4, ease: ease.linear });
  tl.tween(done, 1, { at: voice.on(1, 'say done'), dur: 0.45, ease: ease.enter });

  // line 2 — drawn is not saved; reload; the chip vanishes, DONE stays
  const drawn = tl.channel('drawn', 0);
  const notSaved = tl.channel('notSaved', 0);
  const sweep = tl.channel('sweep', 0);
  const doneBeat = tl.channel('doneBeat', 0);
  tl.tween(drawn, 1, { at: voice.on(2, 'drew'), dur: 0.5, ease: ease.enter });
  tl.tween(notSaved, 1, { at: voice.on(2, 'not'), dur: 0.5, ease: ease.enter });
  tl.tween(chipGlow, 0, { at: voice.on(2, 'vanish') - 0.1, dur: 0.3, ease: ease.linear });
  tl.tween(sweep, 1, { at: voice.on(2, 'vanish') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(chipO, 0, { at: voice.on(2, 'vanish') + 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(drawn, 0, { at: voice.on(2, 'vanish') + 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(doneBeat, 1, { at: voice.on(2, 'said'), dur: 0.8, ease: ease.linear });

  // line 3 — the prompt becomes the first card of a shell; the card goes to the corner
  const pose = tl.channel('pose', POSE0);
  const toShell = tl.channel('toShell', 0);
  const cardsIn = tl.channel('cardsIn', 0);
  const shellGlow = tl.channel('shellGlow', 0);
  const names = tl.channel('names', 0);
  // each kind's glow, and each kind's words: prompts, tools, notes, control flow, lit as the line names them
  const kinds = tl.channel('kinds', [0, 0, 0, 0]);
  const kindWords = tl.channel('kindWords', [0, 0, 0, 0]);
  const flowIn = tl.channel('flowIn', 0);
  const kindLabels = tl.channel('kindLabels', 0);
  const l3 = voice.at(3);
  tl.tween(notSaved, 0, { at: l3 - 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(done, 0, { at: l3 - 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(recLabel, 0, { at: l3 - 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(cardPose, CARD_CORNER, { at: l3, dur: 1.3, ease: ease.move });
  tl.tween(pose, POSE1, { at: l3, dur: 1.4, ease: ease.move });
  tl.tween(toShell, 1, { at: l3 + 0.3, dur: 1.4, ease: ease.move });
  tl.tween(cardsIn, 1, { at: voice.on(3, 'harness') - 0.5, dur: 1.2, ease: ease.linear });
  tl.tween(shellGlow, 1, { at: voice.on(3, 'harness'), dur: 0.5, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(3, 'harness'), dur: 0.5, ease: ease.enter });
  tl.tween(shellGlow, 0, { at: voice.on(3, 'prompts') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(kindLabels, 1, { at: voice.on(3, 'harness') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(kinds, [1, 0, 0, 0], { at: voice.on(3, 'prompts'), dur: 0.4, ease: ease.enter });
  tl.tween(kindWords, [1, 0, 0, 0], { at: voice.on(3, 'prompts'), dur: 0.35, ease: ease.enter });
  tl.tween(kinds, [0.25, 1, 0, 0], { at: voice.on(3, 'tools'), dur: 0.4, ease: ease.enter });
  tl.tween(kindWords, [1, 1, 0, 0], { at: voice.on(3, 'tools'), dur: 0.35, ease: ease.enter });
  tl.tween(kinds, [0.25, 0.25, 1, 0], { at: voice.on(3, 'notes'), dur: 0.4, ease: ease.enter });
  tl.tween(kindWords, [1, 1, 1, 0], { at: voice.on(3, 'notes'), dur: 0.35, ease: ease.enter });
  // the control flow card clicks into its empty place in the shell as it is named
  tl.tween(flowIn, 1, { at: voice.on(3, 'control') - 0.1, dur: 0.55, ease: ease.pop });
  tl.tween(kinds, [0.25, 0.25, 0.25, 1], { at: voice.on(3, 'control'), dur: 0.4, ease: ease.enter });
  tl.tween(kindWords, [1, 1, 1, 1], { at: voice.on(3, 'control'), dur: 0.35, ease: ease.enter });
  tl.tween(kinds, [0, 0, 0, 0], { at: voice.end(3) + 0.2, dur: 0.6, ease: ease.linear });
  // the words stay through the edits, and leave as the crab steps aside for the grid
  tl.tween(kindLabels, 0, { at: voice.at(5) - 0.6, dur: 0.4, ease: ease.linear });

  // line 4 — frozen; one card slides out, a new one slides in
  const frost = tl.channel('frost', 0);
  const frozenL = tl.channel('frozenL', 0);
  const never = tl.channel('never', 0);
  // edit k: its card slides out over 0.5 s, the new one slides in from +0.45 s
  const editN = tl.channel('editN', 0);
  const outline = tl.channel('outline', 0);
  const shake = tl.channel('shake', 0);
  // the frost creeps over the crab for the whole first half of the line
  tl.tween(frost, 1, { at: voice.on(4, 'frozen'), dur: voice.on(4, 'Only') - voice.on(4, 'frozen'), ease: ease.linear });
  // a faint outline of where the crab stands: it never leaves it while the shell changes
  tl.tween(outline, 1, { at: voice.on(4, 'never'), dur: 0.6, ease: ease.enter });
  tl.tween(outline, 0, { at: voice.at(5) - 0.9, dur: 0.45, ease: ease.linear });
  const EDIT_AT = voice.on(4, 'edited') - 0.1;
  const BEAT = (voice.end(4) - 0.55 - EDIT_AT) / 2;
  const editCh = EDITS.map((_, k) => {
    const o = tl.channel(`editOut${k}`, 0);
    const n = tl.channel(`editIn${k}`, 0);
    const t = EDIT_AT + k * BEAT;
    tl.tween(o, 1, { at: t, dur: 0.5, ease: ease.move });
    tl.tween(n, 1, { at: t + 0.45, dur: 0.5, ease: ease.pop });
    tl.set(editN, k + 1, t);
    return [o, n] as const;
  });
  tl.tween(shake, 1, { at: EDIT_AT, dur: 2 * BEAT + 1.0, ease: ease.linear });
  tl.tween(frozenL, 1, { at: voice.on(4, 'frozen'), dur: 0.5, ease: ease.enter });
  tl.tween(never, 1, { at: voice.on(4, 'never'), dur: 0.5, ease: ease.enter });
  const editL = tl.channel('editL', 0);
  tl.tween(editL, 1, { at: EDIT_AT, dur: 0.35, ease: ease.enter });
  tl.tween(editL, 0, { at: voice.at(5) - 0.6, dur: 0.4, ease: ease.linear });
  tl.tween(shellGlow, 1, { at: voice.on(4, 'gain'), dur: 0.5, ease: ease.enter });
  tl.tween(shellGlow, 0, { at: voice.end(4) + 0.2, dur: 0.8, ease: ease.linear });
  tl.tween(never, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.linear });

  // line 5 — the grid; the card becomes the dark tile; a rule; it passes
  const grid = tl.channel('grid', 0);
  const cardToTile = tl.channel('cardToTile', 0);
  const rule = tl.channel('rule', 0);
  const fixLit = tl.channel('fixLit', 0);
  const fixGlow = tl.channel('fixGlow', 0);
  const tasksL = tl.channel('tasksL', 0);
  const exampleL = tl.channel('exampleL', 0);
  const legend = tl.channel('legend', 0);
  const l5 = voice.at(5);
  tl.tween(legend, 1, { at: voice.on(5, 'fails'), dur: 0.5, ease: ease.enter });
  tl.tween(legend, 0, { at: voice.on(6, 'can') - 0.2, dur: 0.4, ease: ease.linear });
  tl.tween(pose, POSE2, { at: l5 - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(grid, 1, { at: l5, dur: 1.2, ease: ease.linear });
  tl.tween(tasksL, 1, { at: l5 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(exampleL, 1, { at: l5 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(cardToTile, 1, { at: voice.on(5, 'fails') - 0.9, dur: 0.9, ease: ease.move });
  // the rule drops into the shell and the shell glows on "adds a rule"; the tile lights, ringed green, on "passes"
  const fixRing = tl.channel('fixRing', 0);
  tl.tween(rule, 1, { at: voice.on(5, 'adds') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(shellGlow, 0.9, { at: voice.on(5, 'adds'), dur: 0.4, ease: ease.enter });
  tl.tween(fixLit, 1, { at: voice.on(5, 'passes') - 0.12, dur: 0.22, ease: ease.enter });
  tl.tween(fixRing, 1, { at: voice.on(5, 'passes') - 0.12, dur: 0.22, ease: ease.enter });
  tl.tween(fixGlow, 1, { at: voice.on(5, 'passes') - 0.12, dur: 0.22, ease: ease.enter });
  tl.tween(fixGlow, 0, { at: voice.on(5, 'passes') + 0.9, dur: 0.8, ease: ease.linear });
  tl.tween(shellGlow, 0, { at: voice.end(5) + 0.3, dur: 0.8, ease: ease.linear });

  // line 6 — fixed one; another quietly goes dark
  const fixedL = tl.channel('fixedL', 0);
  const brk = tl.channel('brk', 0);
  const brokeL = tl.channel('brokeL', 0);
  tl.tween(fixedL, 1, { at: voice.on(6, 'fixes'), dur: 0.5, ease: ease.enter });
  tl.tween(brk, 1, { at: voice.on(6, 'silently'), dur: 1.4, ease: ease.linear });
  tl.tween(brokeL, 1, { at: voice.on(6, 'break'), dur: 0.5, ease: ease.enter });

  // line 7 — the small set wins; the full suite shows the loss
  const small = tl.channel('small', 0);
  const full = tl.channel('full', 0);
  const fullPulse = tl.channel('fullPulse', 0);
  const brkRing = tl.channel('brkRing', 0);
  tl.tween(fixedL, 0, { at: voice.on(7, 'small') - 0.3, dur: 0.4, ease: ease.linear });
  tl.tween(brokeL, 0, { at: voice.on(7, 'small') - 0.3, dur: 0.4, ease: ease.linear });
  tl.tween(fixRing, 0, { at: voice.on(7, 'small') - 0.3, dur: 0.4, ease: ease.linear });
  tl.tween(small, 1, { at: voice.on(7, 'small'), dur: 0.6, ease: ease.move });
  tl.tween(small, 0, { at: voice.on(7, 'full'), dur: 0.6, ease: ease.move });
  tl.tween(full, 1, { at: voice.on(7, 'full'), dur: 0.6, ease: ease.enter });
  tl.tween(brkRing, 1, { at: voice.on(7, 'full') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(fullPulse, 1, { at: voice.on(7, 'whole'), dur: 1.0, ease: ease.linear });
  tl.tween(brkRing, 0, { at: voice.end(7), dur: 0.6, ease: ease.linear });

  // line 8 — the verifier: a gate whose beam stamps every tile
  const gate = tl.channel('gate', 0);
  const verL = tl.channel('verL', 0);
  const beam = tl.channel('beam', 0);
  const bigPass = tl.channel('bigPass', 0);
  const bigFail = tl.channel('bigFail', 0);
  tl.tween(full, 0, { at: voice.at(8), dur: 0.6, ease: ease.linear });
  tl.tween(gate, 1, { at: voice.on(8, 'judge'), dur: 0.6, ease: ease.enter });
  tl.tween(verL, 1, { at: voice.on(8, 'verifier'), dur: 0.5, ease: ease.enter });
  tl.tween(beam, 1, { at: voice.on(8, 'runs'), dur: 1.3, ease: ease.linear });
  tl.tween(bigPass, 1, { at: voice.on(8, 'pass'), dur: 0.45, ease: ease.enter });
  tl.tween(bigFail, 1, { at: voice.on(8, 'fail'), dur: 0.45, ease: ease.enter });

  // line 9 — noisy runs: the verifier stays steady, the same agent's tile flips; a lucky pass drops a coin into the shell
  const marksOut = tl.channel('marksOut', 0);
  const noisyL = tl.channel('noisyL', 0);
  const focus = tl.channel('focus', 0);
  const flips = tl.channel('flips', 0);
  const coin = tl.channel('coin', 0);
  tl.tween(bigPass, 0, { at: voice.at(9) - 0.2, dur: 0.4, ease: ease.linear });
  tl.tween(bigFail, 0, { at: voice.at(9) - 0.2, dur: 0.4, ease: ease.linear });
  tl.tween(marksOut, 1, { at: voice.at(9), dur: 0.6, ease: ease.linear });
  tl.tween(noisyL, 1, { at: voice.on(9, 'noisy'), dur: 0.5, ease: ease.enter });
  tl.tween(noisyL, 0, { at: voice.end(9) + 0.1, dur: 0.4, ease: ease.linear });
  // a quick flicker each time the tile changes
  const flick = tl.channel('flick', 0);
  tl.tween(flick, 1, { at: voice.on(9, 'pass once'), dur: 0.35, ease: ease.linear });
  tl.set(flick, 0, voice.on(9, 'fail the next') - 0.01);
  tl.tween(flick, 1, { at: voice.on(9, 'fail the next'), dur: 0.35, ease: ease.linear });
  tl.set(flick, 0, voice.on(9, 'lucky') - 0.01);
  tl.tween(flick, 1, { at: voice.on(9, 'lucky'), dur: 0.35, ease: ease.linear });
  tl.tween(focus, 1, { at: voice.on(9, 'same'), dur: 0.8, ease: ease.move });
  // flips: 1 = PASS, 2 = FAIL, 3 = PASS (the lucky one)
  tl.set(flips, 1, voice.on(9, 'pass once'));
  tl.set(flips, 2, voice.on(9, 'fail the next'));
  tl.set(flips, 3, voice.on(9, 'lucky'));
  tl.tween(coin, 1, { at: voice.on(9, 'lucky') + 0.1, dur: 1.4, ease: ease.move });

  // line 10 — the question
  const clear = tl.channel('clear', 0);
  const question = tl.channel('question', 0);
  const topGlow = tl.channel('topGlow', 0);
  const costPulse = tl.channel('costPulse', 0);
  tl.tween(clear, 1, { at: voice.at(10) - 0.3, dur: 0.8, ease: ease.linear });
  tl.tween(focus, 0, { at: voice.at(10) - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(question, 1, { at: voice.at(10), dur: 0.8, ease: ease.enter });
  tl.tween(topGlow, 1, { at: voice.on(10, 'keep'), dur: 0.5, ease: ease.enter });
  tl.tween(topGlow, 0.35, { at: voice.on(10, 'keep') + 1.4, dur: 1.0, ease: ease.linear });
  tl.tween(costPulse, 1, { at: voice.on(10, 'costing'), dur: 1.3, ease: ease.linear });

  return {
    tl, life, chipO, card, cardPose, crabIn, goal, cursor, cursorO, chip, click, recLabel,
    prompt, pl, flash, finder, chipGlow, done, drawn, notSaved, sweep, doneBeat, sketch,
    pose, toShell, cardsIn, shellGlow, names, kinds, kindWords, flowIn, kindLabels,
    frost, frozenL, never, editCh, editN, editL, outline, shake,
    grid, cardToTile, rule, fixLit, fixGlow, fixRing, tasksL, exampleL, legend,
    fixedL, brk, brokeL, small, full, fullPulse, brkRing,
    gate, verL, beam, bigPass, bigFail,
    marksOut, noisyL, focus, flips, flick, coin,
    clear, question, topGlow, costPulse,
  };
}
const scene = buildScene();

function Cursor({ x, y, o, press }: { x: number; y: number; o: number; press: number }) {
  if (o <= 0.01) return null;
  const k = 1 - 0.15 * bump(press);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={o}>
      <path d="M 0 0 L 0 34 L 9 26 L 16 41 L 22 38 L 15 24 L 27 23 Z" fill="#ffffff" stroke="#1a1714" strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

function Coin({ x, y, s, o }: { x: number; y: number; s: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <circle r={54} fill={`url(#${ID}-gglow)`} />
      <circle r={30} fill="#c08a2c" />
      <circle r={27} fill={GOLD} />
      <circle r={20} fill="none" stroke="#c08a2c" strokeWidth={2} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const L = life * voice.duration; // seconds, for slow continuous motion
  const pose = s.get(scene.pose);
  const crabIn = s.get(scene.crabIn);
  const cardP = s.get(scene.cardPose);
  const cardO = s.get(scene.card);
  const cardToTile = s.get(scene.cardToTile);
  const clear = s.get(scene.clear);

  // ── the shell's cards ──
  const toShell = s.get(scene.toShell);
  const cardsIn = s.get(scene.cardsIn);
  const kinds = s.get(scene.kinds);
  const kindWords = s.get(scene.kindWords);
  const flowIn = s.get(scene.flowIn);
  const editP = scene.editCh.map(([o, n]) => [s.get(o), s.get(n)] as const);
  const rule = s.get(scene.rule);
  const topGlow = s.get(scene.topGlow);
  const coin = s.get(scene.coin);
  const cards: CardState[] = [];
  for (let i = 0; i < N_SLOTS; i++) {
    const kind = KINDS1[i];
    const ki = kind === 'prompt' ? 0 : kind === 'tool' ? 1 : kind === 'note' ? 2 : 3;
    const kg = kinds[ki];
    let p = 0;
    if (i === 0) p = toShell >= 0.98 ? 1 : 0;
    else if (i === SLOT_RULE) p = rule;
    else if (i === SLOT_FLOW) p = flowIn;
    else p = clamp(cardsIn * 9 - (i - 1));
    // a lit kind turns pale and bright, and its words come up, so "prompts", "tools", "notes", "control flow" read in turn
    const c: CardState = { kind, p, glow: kg, fresh: kg > 0.6 ? 1 : 0, word: kindWords[ki] };
    EDITS.forEach((e, k) => {
      if (i !== e.slot) return;
      const [eo, ei] = editP[k];
      if (ei > 0.01) {
        c.kind = e.kind;
        c.word = 1;
        c.p = ei;
        c.fresh = 1;
        c.glow = bump(clamp(ei * 0.6));
      } else c.out = eo;
    });
    if (i === SLOT_RULE) {
      c.kind = 'note';
      c.word = 1;
      c.fresh = 1;
      c.glow = bump(clamp(rule * 0.7));
    }
    if (i === SLOT_RULE - 1 && topGlow > 0.01) c.glow = topGlow;
    if (i === SLOT_RULE && topGlow > 0.01) c.glow = topGlow;
    cards.push(c);
  }

  // ── the first prompt card in flight to slot 0 ──
  const prompt = s.get(scene.prompt);
  const pl = s.get(scene.pl);
  const slot0 = slotGeom(0);
  const fly = smooth(toShell);
  const pcx = lerp(PROMPT.x, pose.x + slot0.cx * pose.s, fly);
  const pcy = lerp(PROMPT.y, pose.y + slot0.cy * pose.s, fly);
  const pw = lerp(PROMPT.w, slot0.w * pose.s, fly);
  const ph = lerp(PROMPT.h, slot0.h * pose.s, fly);
  const prot = lerp(0, slot0.rot, fly);
  const showPrompt = prompt > 0.01 && toShell < 0.98;

  // ── the patient card: big, then the corner, then a tile ──
  const tFix = tileXY(T_FIX);
  const ct = smooth(cardToTile);
  const pcxCard = lerp(cardP.x, tFix[0], ct);
  const pcyCard = lerp(cardP.y, tFix[1], ct);
  const pcs = lerp(cardP.s, TS / 300, ct);
  const cardAlpha = cardO * (1 - span(cardToTile, 0.75, 1));

  // ── grid ──
  const gridP = s.get(scene.grid);
  const fixLit = s.get(scene.fixLit);
  const fixGlow = s.get(scene.fixGlow);
  const brk = s.get(scene.brk);
  const small = s.get(scene.small);
  const full = s.get(scene.full);
  const fullPulse = s.get(scene.fullPulse);
  const brkRing = s.get(scene.brkRing);
  const beam = s.get(scene.beam);
  const marksOut = s.get(scene.marksOut);
  const focus = s.get(scene.focus);
  const flips = s.get(scene.flips);
  const costPulse = s.get(scene.costPulse);
  const gate = s.get(scene.gate);
  const GATE_X = GX + (COLS - 0.5) * PITCH + 26;
  const beamX = GATE_X - beam * (GATE_X - (GX - PITCH * 0.75));
  const noiseLit = flips === 0 ? 1 : flips % 2 === 1 ? 1 : 0;

  const tiles = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    const [x, y] = tileXY(i);
    const appear = clamp(gridP * 2.2 - ((i % COLS) + Math.floor(i / COLS)) / 11);
    if (appear <= 0.01) continue;
    let lit = 1;
    if (i === T_FIX) lit = cardToTile > 0.75 ? fixLit : 0;
    if (i === T_BRK) lit = 1 - brk;
    if (i === T_NOISE && flips > 0) lit = noiseLit;
    const tileO = i === T_FIX ? (cardToTile > 0.75 ? 1 : 0) : appear;
    const dim = CLUSTER.has(i) ? 0 : small;
    const isFocus = i === T_NOISE;
    const fdim = isFocus ? 0 : focus * 0.55;
    let ring = 0;
    let ringColor = INK;
    if (i === T_BRK) {
      ring = Math.max(brkRing, costPulse > 0.01 ? 0.7 + 0.3 * bump(costPulse) : 0);
      ringColor = BAD;
    }
    if (i === T_FIX && Math.max(s.get(scene.fixedL), s.get(scene.fixRing)) > 0.01) {
      ring = Math.max(s.get(scene.fixedL), s.get(scene.fixRing));
      ringColor = GOOD;
    }
    if (isFocus && focus > 0.01) {
      ring = focus * (1 - clear);
      ringColor = INK;
    }
    const flick = isFocus ? bump(s.get(scene.flick)) : 0;
    const size = isFocus ? TS * (1 + 0.35 * focus) : TS;
    tiles.push(
      <Tile
        key={i}
        id={ID}
        x={x}
        y={y}
        size={size}
        lit={lit}
        o={tileO}
        dim={Math.max(dim, fdim)}
        glow={i === T_FIX ? Math.max(fixGlow, topGlow * 1.4) : flick}
        ring={ring}
        ringColor={ringColor}
      />,
    );
  }
  // the verifier's marks
  const marks = [];
  if (beam > 0.01 && marksOut < 0.99) {
    for (let i = 0; i < COLS * ROWS; i++) {
      if (i === T_NOISE && focus > 0.01) continue;
      const [x, y] = tileXY(i);
      const reached = clamp(((x + PITCH * 0.3) - beamX) / 30);
      if (reached <= 0) continue;
      const ok = i !== T_BRK;
      marks.push(<Mark key={i} x={x + TS * 0.32} y={y - TS * 0.32} ok={ok} p={reached * (1 - marksOut)} size={11} />);
    }
  }

  const gridL = GX - PITCH / 2;
  const gridT = GY - PITCH / 2;
  const gridW = COLS * PITCH;
  const gridH = ROWS * PITCH;
  const tasksL = s.get(scene.tasksL);
  const exampleL = s.get(scene.exampleL);
  const legend = s.get(scene.legend);
  const [nx, ny] = tileXY(T_NOISE);
  const [bx, by] = tileXY(T_BRK);

  // the coin: from the focused tile onto the rule just added, at the shell's tip
  const shellTop: Pt = [pose.x + slotGeom(SLOT_RULE).cx * pose.s, pose.y + slotGeom(SLOT_RULE).cy * pose.s];
  const cu = smooth(coin);
  const coinX = lerp(nx, shellTop[0], cu);
  const coinY = lerp(ny - 60, shellTop[1], cu) - Math.sin(Math.PI * cu) * 16; // low, so it passes under "harness"

  // labels near the crab and its shell
  const names = s.get(scene.names);
  const kindLabels = s.get(scene.kindLabels);
  const frozenL = s.get(scene.frozenL);
  const never = s.get(scene.never);
  const crabLabel: Pt = [pose.x - 20 * pose.s, pose.y + 84 * pose.s];
  const harnessLabel: Pt = [pose.x + 196 * pose.s, pose.y - 186 * pose.s];

  const sweep = s.get(scene.sweep);
  const flash = s.get(scene.flash);
  const finder = s.get(scene.finder);
  const done = s.get(scene.done);
  const doneBeat = s.get(scene.doneBeat);
  const question = s.get(scene.question);

  const cur = s.get(scene.cursor);
  const cursorFrom: Pt = [POSE0.x - 190, POSE0.y - 10];
  const cursorTo: Pt = [CARD0.x + CHIP_AT[0] + 20, CARD0.y + CHIP_AT[1] + 6];
  const cu2 = smooth(cur);
  const cursorX = lerp(cursorFrom[0], cursorTo[0], cu2);
  const cursorY = lerp(cursorFrom[1], cursorTo[1], cu2) - Math.sin(Math.PI * cu2) * 90;
  const click = s.get(scene.click);

  return (
    <g>
      <Defs id={ID} />
      {/* motes drifting up through the dark */}
      {MOTES.map((m, i) => {
        const y = ((m.y - L * m.sp) % 560 + 560) % 560 + 50;
        return <circle key={i} cx={m.x + Math.sin(L * 0.3 + i) * 8} cy={y} r={m.r} fill={SHELL_HI} opacity={0.1 + 0.06 * (i % 3)} />;
      })}

      {/* the grid of tasks */}
      {gridP > 0.01 && (
        <g>
          {tiles}
          {marks}
          {small > 0.01 && (
            <rect x={tileXY(5)[0] - PITCH / 2 + 2} y={tileXY(5)[1] - PITCH / 2 + 2} width={PITCH * 3 - 4} height={PITCH * 2 - 4} rx={12} fill="none" stroke={INK} strokeWidth={2.5} opacity={small} />
          )}
          {full > 0.01 && (
            <rect x={gridL - 8} y={gridT - 8} width={gridW + 16} height={gridH + 16} rx={16} fill="none" stroke={INK} strokeWidth={2.5 + 3 * bump(fullPulse)} opacity={full} />
          )}
          <Label x={gridL + gridW / 2} y={gridT - 34} text={full > 0.5 ? 'full suite' : 'tasks'} size={30} o={tasksL * (1 - clear) * (small > 0.3 ? 0 : 1)} />
          <Label x={tileXY(6)[0]} y={gridT - 34} text="small set" size={28} o={small} />
          <Example x={gridL + gridW / 2} y={gridT + gridH + 66} o={exampleL * (1 - Math.max(clear, s.get(scene.gate)))} text="an illustration: made-up tasks, not data" />
          {legend > 0.01 && (
            <g opacity={legend}>
              <Tile id={ID} x={gridL + 92} y={gridT + gridH + 30} size={26} lit={1} />
              <Label x={gridL + 114} y={gridT + gridH + 31} text="solved" size={22} anchor="start" weight={500} />
              <Tile id={ID} x={gridL + 262} y={gridT + gridH + 30} size={26} lit={0} />
              <Label x={gridL + 284} y={gridT + gridH + 31} text="not solved" size={22} anchor="start" weight={500} />
            </g>
          )}
          <Label x={tFix[0]} y={gridT - 34} text="fixed one" size={28} color={GOOD} o={s.get(scene.fixedL)} />
          <Label x={bx} y={by + 52} text="broke another" size={26} color={BAD} o={s.get(scene.brokeL)} anchor="middle" />
        </g>
      )}

      {/* the verifier: a gate at the right whose beam sweeps the grid */}
      {gate > 0.01 && clear < 0.99 && (
        <g opacity={gate * (1 - clear)}>
          <rect x={GATE_X - 9} y={gridT - 18} width={18} height={gridH + 36} rx={9} fill="#2a2620" stroke={INK} strokeWidth={2.5} />
          <circle cx={GATE_X} cy={gridT + gridH / 2} r={6} fill={beam > 0.01 && beam < 0.99 ? GOOD : INK} />
          {beam > 0.01 && beam < 0.99 && (
            <g>
              <rect x={beamX} y={gridT - 10} width={40} height={gridH + 20} fill={INK} opacity={0.1} />
              <line x1={beamX} y1={gridT - 10} x2={beamX} y2={gridT + gridH + 10} stroke={INK} strokeWidth={3} opacity={0.9} />
            </g>
          )}
        </g>
      )}
      <Label x={GATE_X + 9} y={gridT - 40} text="verifier" size={30} anchor="end" o={s.get(scene.verL) * (1 - clear)} />
      <Label x={gridL + gridW / 2} y={gridT - 88} text="noisy runs: same agent, same task" size={28} o={s.get(scene.noisyL) * (1 - clear)} />
      <Stamp x={tFix[0] - 8} y={tFix[1] + 2} kind="PASS" p={s.get(scene.bigPass)} size={26} rot={-8} />
      <Stamp x={bx + 10} y={by - 4} kind="FAIL" p={s.get(scene.bigFail)} size={26} rot={-8} />
      {flips > 0 && clear < 0.99 && (
        <g opacity={1 - clear}>
          <Stamp key={flips} x={nx} y={ny - 62} kind={flips % 2 === 1 ? 'PASS' : 'FAIL'} p={1} size={28} rot={flips % 2 === 1 ? -8 : 6} />
        </g>
      )}

      {/* the patient card */}
      <Patient id={ID} x={pcxCard} y={pcyCard} s={pcs} o={cardAlpha} chip={s.get(scene.chip)} chipO={s.get(scene.chipO)} goal={s.get(scene.goal)} chipGlow={s.get(scene.chipGlow)} />
      {cardToTile > 0.6 && cardToTile < 1 && (
        <Tile id={ID} x={tFix[0]} y={tFix[1]} size={TS} lit={0} o={span(cardToTile, 0.6, 1)} />
      )}
      {/* the camera's flash and viewfinder */}
      {flash > 0.01 && flash < 0.99 && (
        <rect x={CARD0.x - 150} y={CARD0.y - 190} width={300} height={380} rx={22} fill="#ffffff" opacity={0.85 * Math.pow(1 - flash, 2)} />
      )}
      {finder > 0.01 &&
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([sx, sy], i) => {
          const x0 = CARD0.x + sx * (172 - 10 * finder);
          const y0 = CARD0.y + sy * (212 - 10 * finder);
          return (
            <path key={i} d={`M ${x0} ${y0 - sy * 36} L ${x0} ${y0} L ${x0 - sx * 36} ${y0}`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" opacity={finder} />
          );
        })}
      {/* reload: a light band sweeps the card and an arrow turns */}
      {sweep > 0.01 && sweep < 0.99 && (
        <g>
          <rect x={CARD0.x - 150} y={CARD0.y - 190 + sweep * 360} width={300} height={22} fill="#ffffff" opacity={0.5 * bump(sweep)} />
          <ReloadArrow x={CARD0.x + 4} y={CARD0.y - 40} r={58} w={8} color={INK} rot={sweep * 360} o={bump(sweep)} />
        </g>
      )}
      <Label x={CARD0.x} y={CARD0.y - 222} text="patient record" size={28} o={s.get(scene.recLabel)} />
      <Example x={CARD0.x} y={CARD0.y + 214} o={s.get(scene.recLabel) * (1 - s.get(scene.sketch))} text="a made-up record" />
      <Label x={CARD0.x} y={CARD0.y + 214} text="a sketch, not a recorded run" size={22} color={INK} weight={600} italic o={s.get(scene.recLabel) * s.get(scene.sketch)} />
      <Stamp x={CARD0.x + 108} y={CARD0.y + 150} kind="DONE" p={done} size={40} rot={-10} dashed />
      {doneBeat > 0.01 && doneBeat < 0.99 && (
        <rect x={CARD0.x + 108 - 80} y={CARD0.y + 150 - 38} width={160} height={76} rx={14} fill="none" stroke={GOOD} strokeWidth={3} strokeDasharray="12 9" opacity={bump(doneBeat)} transform={`rotate(-10 ${CARD0.x + 108} ${CARD0.y + 150})`} />
      )}
      <Label x={CARD0.x - 172} y={CARD0.y + CHIP_AT[1] - 18} text="drawn" size={28} color={CHIP} anchor="end" o={s.get(scene.drawn)} />
      <Label x={CARD0.x - 172} y={CARD0.y + CHIP_AT[1] + 22} text="not saved" size={28} color={BAD} anchor="end" o={s.get(scene.notSaved)} />

      {/* the crab and its shell */}
      <g opacity={crabIn}>
        <g transform={`translate(${pose.x} ${pose.y}) scale(${pose.s})`}>
          <ShellCards id={ID} cards={cards} glow={s.get(scene.shellGlow)} ripple={L * 7} rippleAmp={bump(s.get(scene.shake))} words={kindLabels} wordSize={21 / pose.s} wide />
        </g>
        <Crab id={ID} x={pose.x} y={pose.y} s={pose.s} frost={s.get(scene.frost)} life={L * 0.9} />
        <CrabOutline x={pose.x} y={pose.y} s={pose.s} o={s.get(scene.outline) * 0.75} />
      </g>
      <Label x={pose.x - 250} y={pose.y - 40} text="stays put" size={26} color={ICE} anchor="end" o={s.get(scene.outline)} />
      {/* the coin of "progress" */}
      <Coin x={coinX} y={coinY} s={lerp(1, 0.7, cu)} o={coin > 0.01 ? 1 - clear : 0} />
      <Label x={shellTop[0] + 44} y={shellTop[1] + 6} text="progress" size={26} color={GOLD} anchor="start" halo o={clamp(cu * 6 - 5) * (1 - clear)} />

      {/* the prompt card, readable */}
      {showPrompt && (
        <g transform={`translate(${pcx} ${pcy}) rotate(${prot})`} opacity={clamp(prompt * 2)}>
          <g transform={`scale(${prompt < 1 ? 0.7 + 0.3 * prompt : 1})`}>
            <rect x={-pw / 2} y={-ph / 2 + 5} width={pw} height={ph} rx={Math.min(22, ph * 0.28)} fill="#000" opacity={0.35} />
            <rect x={-pw / 2} y={-ph / 2} width={pw} height={ph} rx={Math.min(22, ph * 0.28)} fill={`url(#${ID}-card)`} stroke={SHELL_HI} strokeWidth={2} />
            {PROMPT_LINES.map((t, i) => (
              <text
                key={i}
                x={-pw / 2 + 28}
                y={-ph / 2 + 40 + i * 44}
                fontSize={26}
                fontWeight={700}
                fontFamily={FONT}
                fill="#3a0a1c"
                dominantBaseline="middle"
                opacity={(0.35 + 0.65 * clamp(pl - i)) * (1 - clamp(fly * 3))}
              >
                {i + 1}. {t}
              </text>
            ))}
          </g>
        </g>
      )}
      <Label x={PROMPT.x} y={PROMPT.y - 112} text="its prompt" size={26} color={SHELL} o={prompt * (1 - clamp(toShell * 3))} />

      {/* the cursor */}
      <Cursor x={cursorX} y={cursorY} o={s.get(scene.cursorO)} press={click} />
      {click > 0.01 && click < 0.99 && (
        <circle cx={cursorTo[0]} cy={cursorTo[1]} r={10 + 40 * click} fill="none" stroke={INK} strokeWidth={3} opacity={1 - click} />
      )}

      {/* names beside the crab and the shell */}
      <Label x={crabLabel[0]} y={crabLabel[1]} text="model" size={30} o={names} />
      <Label x={crabLabel[0]} y={crabLabel[1] + 34} text={never > 0.01 ? 'frozen = never changes' : 'frozen'} size={26} color={ICE} o={frozenL} />
      <Label x={harnessLabel[0]} y={harnessLabel[1]} text="harness" size={32} color={SHELL} o={names} anchor="start" />
      <Label x={harnessLabel[0]} y={harnessLabel[1] + 44} text={`edit ${Math.max(1, s.get(scene.editN))}`} size={28} color={SHELL_HI} o={s.get(scene.editL)} anchor="start" />

      {/* the question */}
      <Label x={640} y={78} text="Better, with the model frozen?" size={40} weight={700} o={question} />
    </g>
  );
}
export const vizScene = () => scene;
