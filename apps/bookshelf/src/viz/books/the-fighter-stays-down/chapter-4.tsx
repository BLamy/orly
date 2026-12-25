// The Fighter Stays Down, chapter 4: what the split buys, what is still broken, and the courtyard one last time.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  BAD,
  BLUE,
  BOOK,
  EngineIcon,
  FH,
  FRAME_HOME,
  FW,
  Fighter,
  GOOD,
  GrayBox,
  INK,
  Label,
  MUTED,
  ModelOrb,
  RED,
  Scrubber,
  Shot,
  Tag,
  World,
  boxTop,
  clamp,
  flicker,
  tagWidth,
  lerp,
  mix,
  orbitYaw,
  project,
  toStage,
  view,
} from './cast';
import type { Frame, Pose, View } from './cast';

const voice = voiceTrack(recording);
// Lines 0 and 4 were reworded and are waiting to be recorded again. Cue on the new words, and on the
// old take's words until the new take is in.
const cue = (i: number, ...phrases: string[]) => {
  for (const phrase of phrases.slice(0, -1)) {
    try {
      return voice.on(i, phrase);
    } catch {
      // not in this take
    }
  }
  return voice.on(i, phrases[phrases.length - 1]);
};
const ID = `${BOOK}-4`;
const RX = -0.9;
const BX = 1.1;

const frameInterp = (a: Frame, b: Frame) => (u: number) => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  k: lerp(a.k, b.k, u),
});
const SIDE: Frame = { x: 40, y: 118, k: 0.6 };
const LANE: Frame = { x: 40, y: 108, k: 0.7 };
const TILES: Frame = { x: 40, y: 118, k: 0.62 };
const FINAL: Frame = { x: 300, y: 40, k: 0.7 };

// bars on a 0 to 100 scale
const AX = 760;
const AY0 = 440;
const AH = 250;
const BW = 130;
const barY = (val: number) => AY0 - (val / 100) * AH;
const ENGINE = { cx: 860, value: 98, shown: '98%', name: ['Programmable', 'World Model'], role: 'follows the engine', color: GOOD };
const PROMPT = { cx: 1110, value: 8, shown: '8%', name: ['LingBot-World', '2.0'], role: 'prompt only', color: BAD };
// line 2: the same model, then the same model with the stand-in, side by side on one axis
const SAME_L = { cx: 885, w: 130 };
const SAME_R = { cx: 1075, w: 130 };

// line 4: the courtyard steps left and smaller; seven takes sit in one row in the panel beside it.
// The first is the only one that kept everything.
const LIMITS: Frame = { x: 36, y: 150, k: 0.38 };
const ROW_X = 432;
const ROW_Y = 190;
const TAKE_K = 0.11;
const TAKE_GAP = 10;
const TAKE_W = FW * TAKE_K;
const TAKE_H = FH * TAKE_K;
const TAKES: Frame[] = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: ROW_X + i * (TAKE_W + TAKE_GAP), y: ROW_Y, k: TAKE_K }));
const ROW_MID = ROW_X + (7 * TAKE_W + 6 * TAKE_GAP) / 2;
// close on the fighters, so each take's one error reads at this size
const takeView = view({ zoom: 1.65, fx: -0.45, fy: 0.55, cx: FW / 2, cy: FH / 2 + 10 });
interface TakeState {
  red: Pose;
  blue: Pose | null;
  swap: boolean;
  extra: boolean;
}
const DOWN: Pose = { fall: 1, fling: 0.8, stiff: 0 };
const UP: Pose = { fall: 0, fling: 0, stiff: 0 };
const TAKE_STATES: TakeState[] = [
  { red: DOWN, blue: UP, swap: false, extra: false },
  { red: DOWN, blue: UP, swap: true, extra: false },
  { red: UP, blue: UP, swap: false, extra: false },
  { red: DOWN, blue: null, swap: false, extra: false },
  { red: DOWN, blue: UP, swap: false, extra: true }, // a third fighter who isn't there
  { red: { fall: 0.45, fling: 0.2, stiff: 0 }, blue: UP, swap: false, extra: false },
  { red: DOWN, blue: DOWN, swap: false, extra: false },
];

// memory tiles: A (red), B (blue) and C, a made-up crate
const MEM_X = 890;
const MEM_K = 0.23;
const MEM_Y = [112, 222, 332];
const CRATE = { x: 3.2, z: -1.8, s: 0.7 };

// the three conditions under which the split would end
const TILE_X = 668;
const TILE_W = 568;
const TILE_H = 80;
const TILE_Y = [196, 296, 396];
const TILE_TEXT = ['models stay consistent alone', 'words and pictures become enough', 'boxes cost more than a stronger model'];
// line 6: three chips in a row under the full-size courtyard
const CHIP_Y = 548;
const CHIP_GAP = 26;
const CHIP_W = ['nothing to persist', 'no selective edits', 'nothing to verify'].map((t) => tagWidth(t, 24));
const CHIP_X = CHIP_W.map((w, i) => {
  const total = CHIP_W.reduce((a, b) => a + b, 0) + CHIP_GAP * 2;
  const left = 640 - total / 2 + CHIP_W.slice(0, i).reduce((a, b) => a + b, 0) + CHIP_GAP * i;
  return left + w / 2;
});


function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const fade = tl.channel('fade', 0);
  const frame = tl.channel<Frame>('frame', SIDE, frameInterp);
  const clock = tl.channel('clock', 5.5);
  const dim = tl.channel('dim', 0);
  const redFall = tl.channel('redFall', 1);
  const fling = tl.channel('fling', 0.8);
  const tip = tl.channel('tip', 1);
  const down = tl.channel('down', 1);
  const layer = tl.channel('layer', 1);
  const axis = tl.channel('axis', 0);
  const nameE = tl.channel('nameE', 0);
  const nameP = tl.channel('nameP', 0);
  const barE = tl.channel('barE', 0);
  const barP = tl.channel('barP', 0);
  const combat = tl.channel('combat', 0);
  const engRole = tl.channel('engRole', 0);
  const dozen = tl.channel('dozen', 0);
  const bracket = tl.channel('bracket', 0);
  const favors = tl.channel('favors', 0);
  const perShot = tl.channel('perShot', 0);
  const novices = tl.channel('novices', 0);
  const same = tl.channel('same', 0);
  const plusBox = tl.channel('plusBox', 0);
  const bench = tl.channel('bench', 0);
  const sameFill = tl.channel('sameFill', 0);
  const sameRise = tl.channel('sameRise', 0);
  const stack = tl.channel('stack', 0);
  const stackN = tl.channel('stackN', 18.6);
  const n18 = tl.channel('n18', 0);
  const n5 = tl.channel('n5', 0);
  const twelve = tl.channel('twelve', 0);
  const leading = tl.channel('leading', 0);
  const takesOp = tl.channel('takesOp', 0);
  const seven = tl.channel('seven', 0);
  const crate = tl.channel('crate', 0);
  const mem = tl.channel('mem', 0);
  const memTags = tl.channel('memTags', 0);
  const memLit = tl.channel('memLit', 0);
  const smash = tl.channel('smash', 0);
  const goneLbl = tl.channel('goneLbl', 0);
  const plate = tl.channel('plate', 0);
  const mood = tl.channel('mood', 0);
  const tiles = tl.channel('tiles', 0);
  const tileTitle = tl.channel('tileTitle', 0);
  const notYet = tl.channel('notYet', 0);
  const open = tl.channel('open', 0);
  const light = tl.channel('light', 0.7);
  const engLbl = tl.channel('engLbl', 0);
  const modLbl = tl.channel('modLbl', 0);
  const study = tl.channel('study', 0);
  const entity = tl.channel('entity', 0);
  const chips = tl.channel('chips', 0);
  const chipsOut = tl.channel('chipsOut', 0);
  const moodLbl = tl.channel('moodLbl', 0);
  const splitLbl = tl.channel('splitLbl', 0);
  const paper = tl.channel('paper', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(fade, 1, { at: 0, dur: 1.0, ease: ease.enter });
  const cut = (at: number, reset: (t: number) => void) => {
    tl.tween(dim, 1, { at, dur: 0.2, ease: ease.linear });
    reset(at + 0.22);
    tl.tween(dim, 0, { at: at + 0.24, dur: 0.36, ease: ease.enter });
  };

  // 0 — On CombatStateBench, the engine-driven Programmable World Model: 98 percent. LingBot-World 2.0, prompt only: 8 percent.
  tl.tween(clock, 7.2, { at: 0, dur: 18, ease: ease.linear });
  tl.tween(axis, 1, { at: voice.at(0) + 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(combat, 1, { at: cue(0, 'combatstatebench', 'fighting test') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(engRole, 1, { at: cue(0, 'engine-driven', 'follows') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(nameE, 1, { at: voice.on(0, 'programmable') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(barE, 1, { at: voice.on(0, '98') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(nameP, 1, { at: voice.on(0, 'lingbot') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(barP, 1, { at: voice.on(0, 'only') - 0.1, dur: voice.on(0, '8') - voice.on(0, 'only') + 0.5, ease: ease.move });

  // 1 — read with care: 50 clips, and a test built around what the engine holds as true
  tl.tween(dozen, 1, { at: voice.on(1, '50 clips') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(bracket, 1, { at: voice.on(1, 'built') - 0.05, dur: 0.7, ease: ease.draw });
  tl.tween(favors, 1, { at: voice.on(1, 'favors') - 0.05, dur: 0.4, ease: ease.pop });

  // 2 — a fairer test: the same model, only the stand-in added. On ProxyGenBench, action to action: 89 percent, then perfect.
  const t2 = voice.at(2);
  [axis, combat, engRole, nameE, nameP, barE, barP, dozen, bracket, favors].forEach((c) => tl.tween(c, 0, { at: t2 - 0.3, dur: 0.6, ease: ease.move }));
  tl.tween(layer, 0, { at: t2 - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(2, 'keeps') - 0.05, dur: 0.6, ease: ease.enter });
  // the stand-in: its tag under the right bar, and the gray box layer sliding under the courtyard
  tl.tween(plusBox, 1, { at: voice.on(2, 'adds') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(layer, 1, { at: voice.on(2, 'adds') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(bench, 1, { at: voice.on(2, 'proxygenbench') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sameFill, 1, { at: voice.on(2, '89') - 0.7, dur: 0.65, ease: ease.move });
  tl.tween(sameRise, 1, { at: voice.on(2, 'perfect') - 0.7, dur: 0.65, ease: ease.move });

  // 3 — attempts per shot, novices: 18.6 down to 5.1, with plain untextured drafts under the frame
  const t3 = voice.at(3);
  tl.tween(same, 0, { at: t3 - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(stack, 1, { at: voice.on(3, 'drafts') - 0.4, dur: 2.4, ease: ease.move });
  tl.tween(study, 1, { at: voice.on(3, 'user') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(novices, 1, { at: voice.on(3, 'novices') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(perShot, 1, { at: voice.on(3, 'attempts') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n18, 1, { at: voice.on(3, '18.6') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stackN, 5.1, { at: voice.on(3, '5.1') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(n5, 1, { at: voice.on(3, '5.1') - 0.05, dur: 0.5, ease: ease.enter });

  // 4 — the limits: twelve checks, all at once, by the leading models, in about one case in seven
  const t4 = voice.at(4);
  [stack, n18, n5, perShot, novices, study].forEach((c) => tl.tween(c, 0, { at: voice.on(4, 'real') - 0.2, dur: 0.6, ease: ease.move }));
  tl.tween(frame, LIMITS, { at: t4 - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(layer, 0, { at: t4 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(twelve, 1, { at: cue(4, 'twelve checks', 'twelve') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(leading, 1, { at: voice.on(4, 'leading models') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(takesOp, 1, { at: voice.on(4, 'one case in seven') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(seven, 1, { at: voice.on(4, 'one case in seven') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 — memory: each look is tied to an engine's object; none describes dropping it once the object is destroyed
  const t5 = voice.at(5);
  [takesOp, seven, twelve, leading].forEach((c) => tl.tween(c, 0, { at: t5 - 0.3, dur: 0.6, ease: ease.move }));
  tl.tween(frame, LANE, { at: t5 - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(crate, 1, { at: t5, dur: 0.7, ease: ease.enter });
  tl.tween(layer, 1, { at: t5, dur: 0.7, ease: ease.move });
  tl.tween(mem, 1, { at: voice.on(5, 'systems') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(memTags, 1, { at: voice.on(5, 'object') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(entity, 1, { at: voice.on(5, 'object or surface') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(memLit, 1, { at: voice.on(5, 'none') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(plate, 1, { at: voice.on(5, 'destroyed') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(smash, 1, { at: voice.on(5, 'destroyed') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(goneLbl, 1, { at: voice.on(5, 'destroyed') + 0.35, dur: 0.5, ease: ease.enter });

  // 6 — with nothing to persist, edit or verify, a plain video model is the better choice
  const t6 = voice.at(6);
  tl.tween(layer, 0, { at: voice.on(6, 'plain') - 0.05, dur: 1.0, ease: ease.move });
  [mem, memTags, memLit, goneLbl, plate, crate, entity].forEach((c) => tl.tween(c, 0, { at: voice.on(6, 'choice') - 0.3, dur: 0.6, ease: ease.move }));
  tl.tween(frame, FRAME_HOME, { at: voice.on(6, 'choice'), dur: 1.1, ease: ease.move });
  // three chips, each on its own words, each staying
  tl.tween(chips, 1, { at: voice.on(6, 'persist') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(chips, 2, { at: voice.on(6, 'edited selectively') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(chips, 3, { at: voice.on(6, 'verified') - 0.05, dur: 0.4, ease: ease.enter });
  // "mood shot": the courtyard goes loose and warm, and the paper's reason lands with the word
  tl.tween(mood, 1, { at: voice.on(6, 'mood') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(moodLbl, 1, { at: voice.on(6, 'mood shot') - 0.05, dur: 0.5, ease: ease.enter });

  // 7 — the split would end if... three open questions; so far the first two favor the split, and cost is open
  const t7 = voice.at(7);
  // line 6 lets go in the pause after its last word, and the frame is in its new place before "The split"
  tl.tween(chipsOut, 1, { at: t7 - 0.6, dur: 0.4, ease: ease.move });
  tl.tween(moodLbl, 0, { at: t7 - 0.6, dur: 0.4, ease: ease.move });
  tl.tween(mood, 0, { at: t7 - 0.6, dur: 0.9, ease: ease.move });
  tl.set(smash, 0, t7 - 0.2);
  // "The split": the box layer slides back in under the paint, and the split is named with the word
  tl.tween(layer, 1, { at: voice.on(7, 'split') - 0.15, dur: 0.9, ease: ease.move });
  tl.tween(splitLbl, 1, { at: voice.on(7, 'split') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(frame, TILES, { at: t7 - 0.55, dur: 1.0, ease: ease.move });
  tl.tween(tileTitle, 1, { at: voice.on(7, 'would end') - 0.05, dur: 0.5, ease: ease.enter });
  // each condition on its own words, not before
  tl.tween(tiles, 1, { at: voice.on(7, 'plain models') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tiles, 2, { at: voice.on(7, 'words and pictures') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tiles, 3, { at: voice.on(7, 'boxes cost') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(notYet, 1, { at: voice.on(7, 'first') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(open, 1, { at: voice.on(7, 'cost#2') - 0.05, dur: 0.4, ease: ease.enter });

  // 8 — the engine decides red falls at 0:04 and stays down; the model decides what the fall looks like
  const t8 = voice.at(8);
  [tiles, tileTitle, notYet, splitLbl].forEach((c) => tl.tween(c, 0, { at: t8 - 0.4, dur: 0.6, ease: ease.move }));
  // the paper itself, named under the timeline from the first word, and kept to the end
  tl.tween(paper, 1, { at: voice.on(8, 'So the engine') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(open, 0, { at: t8 - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(frame, FINAL, { at: t8 - 0.3, dur: 1.1, ease: ease.move });
  cut(t8 + 0.05, (t) => {
    tl.set(redFall, 0, t);
    tl.set(fling, 0, t);
    tl.set(tip, 0, t);
    tl.set(down, 0, t);
    tl.set(clock, 2.4, t);
    tl.set(light, 0.35, t);
  });
  tl.tween(clock, 4, { at: t8 + 0.5, dur: voice.on(8, 'four') - t8 - 0.5, ease: ease.linear });
  tl.tween(redFall, 1, { at: voice.on(8, 'four'), dur: 0.6, ease: ease.move });
  tl.tween(tip, 1, { at: voice.on(8, 'four'), dur: 0.6, ease: ease.move });
  tl.tween(down, 1, { at: voice.on(8, 'four') + 0.35, dur: 0.25, ease: ease.move });
  tl.tween(clock, 8, { at: voice.on(8, 'stays'), dur: 2.4, ease: ease.linear });
  // complete on the last word, "like", and held through the quiet
  const settle = voice.on(8, 'what') - 0.1;
  tl.tween(fling, 1, { at: settle, dur: voice.on(8, 'like') - 0.05 - settle, ease: ease.pop });
  tl.tween(light, 1, { at: settle, dur: voice.on(8, 'like') - 0.05 - settle, ease: ease.move });
  // the two marks: the engine's lights on "the engine decides"; the video model's is whole by "The video model".
  // This is the book's last picture, and nothing leaves it.
  tl.tween(engLbl, 1, { at: voice.on(8, 'engine') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(modLbl, 1, { at: voice.on(8, 'video') - 0.8, dur: 0.5, ease: ease.enter });

  return {
    tl, life, fade, frame, clock, dim, redFall, fling, tip, down, layer, axis, combat, engRole, nameE, nameP, barE, barP, dozen,
    bracket, favors, perShot, novices, same, plusBox, bench, sameFill, sameRise, stack, stackN, n18, n5, twelve, leading, takesOp, seven,
    crate, mem, memTags, memLit, smash, goneLbl, plate, mood, tiles, tileTitle, notYet, open, light, engLbl, modLbl, study,
    entity, chips, chipsOut, moodLbl, splitLbl, paper,
  };
}
const scene = buildScene();

function Take({ f, st, i, v, opacity, good }: { f: Frame; st: TakeState; i: number; v: View; opacity: number; good: boolean }) {
  if (opacity <= 0.001) return null;
  const w = FW * f.k;
  return (
    <g opacity={opacity}>
      <Shot frame={f} id={`${ID}-take${i}`} borderColor={good ? GOOD : BAD} border={1}>
        <World v={v} paint={1} id={`${ID}-tw${i}`} />
        {st.extra && <Fighter v={v} x={1.9} z={-1.3} facing={-1} pose={UP} jacket="#9a8a52" id={`${ID}-tx${i}`} />}
        {st.blue && <Fighter v={v} x={BX} facing={-1} pose={st.blue} jacket={st.swap ? RED : BLUE} size={1.08} id={`${ID}-tb${i}`} />}
        <Fighter v={v} x={RX} facing={1} pose={st.red} jacket={st.swap ? BLUE : RED} id={`${ID}-tr${i}`} />
      </Shot>
      <rect x={f.x - 1.5} y={f.y - 1.5} width={w + 3} height={FH * f.k + 3} rx={5} fill="none" stroke={good ? GOOD : BAD} strokeWidth={3} />
      {good && (
        <g>
          <circle cx={f.x + 13} cy={f.y + 13} r={10} fill="#0d0a09" stroke={GOOD} strokeWidth={2} />
          <path d={`M${f.x + 8},${f.y + 13} l4,4.5 l7,-9`} fill="none" stroke={GOOD} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

// a cube's corners and faces, wound the same way as the engine's boxes
const CUBE_FACES = [
  [4, 5, 7, 6],
  [0, 2, 3, 1],
  [1, 3, 7, 5],
  [0, 4, 6, 2],
  [2, 6, 7, 3],
  [0, 1, 5, 4],
];
function cubeFaces(v: View, x: number, z: number, s: number) {
  const c = Array.from({ length: 8 }, (_, i) =>
    project(v, x + (i & 1 ? s / 2 : -s / 2), i & 2 ? s : 0, z + (i & 4 ? s / 2 : -s / 2)),
  );
  return CUBE_FACES.map((f, fi) => ({ fi, q: f.map((i) => c[i]) })).filter(({ q }) => {
    let a = 0;
    for (let i = 0; i < 4; i++) a += q[i].x * q[(i + 1) % 4].y - q[(i + 1) % 4].x * q[i].y;
    return a < 0;
  });
}
const pts = (q: { x: number; y: number }[]) => q.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

// where the broken crate's planks come to rest, around its footprint
const PLANKS = [
  { dx: -0.55, dz: 0.25, rot: -18 },
  { dx: -0.2, dz: 0.55, rot: 24 },
  { dx: 0.25, dz: 0.5, rot: -8 },
  { dx: 0.6, dz: 0.15, rot: 34 },
  { dx: 0.35, dz: -0.35, rot: -40 },
  { dx: -0.4, dz: -0.3, rot: 12 },
];
/** A painted wooden crate, made up for the example. `smash` breaks it into planks that land as wreckage. */
function Crate({ v, smash = 0, opacity = 1 }: { v: View; smash?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const faces = cubeFaces(v, CRATE.x, CRATE.z, CRATE.s);
  const tone = (fi: number) => (fi === 4 ? '#c08a52' : fi === 0 ? '#9a6b3e' : '#74502e');
  const c = project(v, CRATE.x, CRATE.s / 2, CRATE.z);
  const whole = 1 - clamp(smash * 3);
  return (
    <g opacity={opacity}>
      {whole > 0.01 && (
        <g opacity={whole}>
          {faces.map(({ fi, q }) => (
            <g key={fi}>
              <polygon points={pts(q)} fill={tone(fi)} stroke="#3e2816" strokeWidth={2} strokeLinejoin="round" />
              <line x1={q[0].x} y1={q[0].y} x2={q[2].x} y2={q[2].y} stroke="#3e2816" strokeWidth={3} opacity={0.7} />
            </g>
          ))}
        </g>
      )}
      {smash > 0.01 &&
        PLANKS.map((pk, i) => {
          // each plank flies up and out of the crate, then lies where it lands
          const rest = project(v, CRATE.x + pk.dx, 0.03, CRATE.z + pk.dz);
          const x = lerp(c.x, rest.x, smash);
          const y = lerp(c.y, rest.y, smash) - Math.sin(Math.PI * smash) * 70;
          const len = 30 + (i % 3) * 8;
          return (
            <rect
              key={i}
              x={x - len / 2}
              y={y - 6}
              width={len}
              height={12}
              rx={2}
              fill={i % 2 ? '#9a6b3e' : '#c08a52'}
              stroke="#3e2816"
              strokeWidth={1.5}
              transform={`rotate(${lerp(0, pk.rot, smash)}, ${x}, ${y})`}
            />
          );
        })}
    </g>
  );
}
/** The engine's hold on the crate: a dashed gray outline of its cube. */
function CrateBox({ v, opacity, struck = 0 }: { v: View; opacity: number; struck?: number }) {
  if (opacity <= 0.001) return null;
  const faces = cubeFaces(v, CRATE.x, CRATE.z, CRATE.s * 1.04);
  const all = faces.flatMap(({ q }) => q);
  const x0 = Math.min(...all.map((p) => p.x));
  const x1 = Math.max(...all.map((p) => p.x));
  const y0 = Math.min(...all.map((p) => p.y));
  const y1 = Math.max(...all.map((p) => p.y));
  const k = clamp(struck);
  return (
    <g opacity={opacity}>
      <g opacity={1 - 0.4 * k}>
        {faces.map(({ fi, q }) => (
          <polygon key={fi} points={pts(q)} fill="none" stroke="#c9ccd2" strokeWidth={2.2} strokeDasharray="7 6" />
        ))}
      </g>
      {k > 0.01 && <line x1={x0 - 6} y1={y1 + 6} x2={lerp(x0 - 6, x1 + 6, k)} y2={lerp(y1 + 6, y0 - 6, k)} stroke={BAD} strokeWidth={5} strokeLinecap="round" />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const yaw = orbitYaw(life * 0.1, 0.12);
  const v = view({ yaw, zoom: 1.1 });
  const phase = life * 2.4;
  const frame = s.get(scene.frame);
  const red: Pose = { fall: s.get(scene.redFall), fling: s.get(scene.fling), stiff: 0 };
  const tip = s.get(scene.tip);
  const down = s.get(scene.down);
  const layer = s.get(scene.layer);
  const mood = s.get(scene.mood);
  const slide = (1 - layer) * 70;
  const crateOp = s.get(scene.crate);
  const smash = s.get(scene.smash);

  const tagA = toStage(frame, (() => { const t = boxTop(v, RX, 1, tip); return { x: t.x, y: t.y - 52 + slide }; })());
  const tagB = toStage(frame, (() => { const t = boxTop(v, BX, -1, 0); return { x: t.x, y: t.y - 52 + slide }; })());
  const tagScale = frame.k >= 0.6 ? 1 : 0;

  const axis = s.get(scene.axis);
  const bracket = s.get(scene.bracket);
  const sameP = s.get(scene.same);
  const sameFill = s.get(scene.sameFill);
  const sameRise = s.get(scene.sameRise);
  const leftVal = 89.4 * sameFill;
  const rightVal = 100 * sameRise;

  const stackP = s.get(scene.stack);
  const stackN = s.get(scene.stackN);
  const takesOp = s.get(scene.takesOp);
  const memP = s.get(scene.mem);
  const memTags = s.get(scene.memTags);
  const memLit = s.get(scene.memLit);
  const goneLbl = s.get(scene.goneLbl);
  const plateP = s.get(scene.plate);
  const struck = clamp(smash * 2 - 0.4);
  const tiles = s.get(scene.tiles);
  const notYet = s.get(scene.notYet);
  const open = s.get(scene.open);

  const memViews = [
    view({ zoom: 1.75, fx: RX, fy: 0.86, cx: FW / 2, cy: FH / 2 + 18 }),
    view({ zoom: 1.6, fx: BX, fy: 0.95, cx: FW / 2, cy: FH / 2 + 18 }),
    view({ zoom: 2.6, fx: CRATE.x, fy: 0.4, fz: CRATE.z, cx: FW / 2, cy: FH / 2 + 30 }),
  ];
  const memNames = ['A', 'B', 'C: crate'];
  const wreck = toStage(frame, project(v, CRATE.x, 0, CRATE.z + 0.15));
  const crateFoot = toStage(frame, project(v, CRATE.x, 0, CRATE.z + CRATE.s / 2));
  const crateTag = toStage(frame, { x: project(v, CRATE.x, CRATE.s, CRATE.z).x, y: project(v, CRATE.x, CRATE.s, CRATE.z).y - 34 + slide });

  return (
    <g opacity={s.get(scene.fade)}>
      {/* the courtyard */}
      <Shot frame={frame} id={`${ID}-f`} opacity={1}>
        {/* on "mood shot" the courtyard loosens into one soft painted scene */}
        {mood > 0.01 && (
          <defs>
            <filter id={`${ID}-loose`} x="-5%" y="-5%" width="110%" height="110%">
              <feGaussianBlur stdDeviation={3.2 * mood} />
            </filter>
          </defs>
        )}
        <g filter={mood > 0.01 ? `url(#${ID}-loose)` : undefined}>
          <World v={v} paint={1} light={s.get(scene.light) * (1 + mood * 0.5)} id={`${ID}-w`} dim={mood * 0.4} />
          <Crate v={v} smash={smash} opacity={crateOp} />
          <Fighter v={v} x={BX} facing={-1} pose={UP} jacket={BLUE} size={1.08} phase={phase + 2} solid={1 - mood * 0.25} id={`${ID}-blue`} />
          <Fighter v={v} x={RX} facing={1} pose={red} jacket={RED} phase={phase} solid={1 - mood * 0.25} id={`${ID}-red`} />
        </g>
        <g transform={`translate(0, ${slide})`} opacity={layer}>
          <GrayBox v={v} x={BX} facing={-1} tip={0} trace={1} opacity={0.6} />
          <GrayBox v={v} x={RX} facing={1} tip={tip} trace={1} opacity={0.6} />
          <CrateBox v={v} opacity={crateOp} struck={struck} />
        </g>
        <rect x={-10} y={-10} width={FW + 20} height={FH + 20} fill="#000" opacity={s.get(scene.dim) * 0.92} />
      </Shot>
      <Scrubber frame={frame} t={s.get(scene.clock)} />
      {tagScale > 0 && (
        <g opacity={layer}>
          <Tag x={tagA.x} y={tagA.y} text="A: standing" size={24} opacity={1 - down} />
          <Tag x={tagA.x} y={tagA.y} text="A: down" size={24} opacity={down} />
          <Tag x={tagB.x} y={tagB.y} text="B: standing" size={24} />
        </g>
      )}

      {/* 5: the made-up crate, and its engine tag */}
      {crateOp > 0.01 && (
        <g>
          <Tag x={crateTag.x} y={crateTag.y} text="C: crate" size={24} opacity={crateOp * layer} />
          {struck > 0.01 && (
            <line
              x1={crateTag.x - tagWidth('C: crate', 24) / 2 - 4}
              y1={crateTag.y}
              x2={crateTag.x - tagWidth('C: crate', 24) / 2 - 4 + (tagWidth('C: crate', 24) + 8) * struck}
              y2={crateTag.y}
              stroke={BAD}
              strokeWidth={4}
              opacity={crateOp * layer}
            />
          )}
          <Label x={crateFoot.x} y={crateFoot.y + 32} text="an example:" size={22} color={INK} opacity={crateOp * (1 - goneLbl)} />
          <Label x={crateFoot.x} y={crateFoot.y + 58} text="a crate" size={22} color={INK} opacity={crateOp * (1 - goneLbl)} />
        </g>
      )}

      {/* 0, 1: who is alive, who is down, right in % of cases, to scale */}
      {axis > 0.01 && (
        <g opacity={axis}>
          <line x1={AX} y1={AY0} x2={AX} y2={AY0 - AH * axis} stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
          <line x1={AX} y1={AY0} x2={1200} y2={AY0} stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
          <line x1={AX} y1={AY0 - AH} x2={1200} y2={AY0 - AH} stroke={INK} strokeOpacity={0.18} strokeWidth={2} strokeDasharray="6 8" />
          <Label x={AX - 12} y={AY0 + 8} text="0" size={22} anchor="end" color={MUTED} mono />
          <Label x={AX - 40} y={84} text="who is alive, who is down: % right" size={22} color={MUTED} anchor="start" />
          <Label x={1236} y={46} text="CombatStateBench" size={30} anchor="end" color={INK} opacity={s.get(scene.combat)} />
        </g>
      )}
      {[
        { b: ENGINE, p: s.get(scene.barE), n: s.get(scene.nameE) },
        { b: PROMPT, p: s.get(scene.barP), n: s.get(scene.nameP) },
      ].map(({ b, p, n }) => {
        if (axis <= 0.01) return null;
        const top = barY(b.value * p);
        // the engine-driven model's role lights on its own word, which comes before its name
        const role = b === ENGINE ? s.get(scene.engRole) : n;
        return (
          <g key={b.shown} opacity={axis}>
            {p > 0.001 && <rect x={b.cx - BW / 2} y={top} width={BW} height={Math.max(2, AY0 - top)} rx={4} fill={b.color} />}
            <Label x={b.cx} y={top - 16} text={b.shown} size={72} color={b.color} weight={800} opacity={clamp(p * 2 - 1)} />
            <g opacity={n}>
              <Label x={b.cx} y={AY0 + 30} text={b.name[0]} size={24} color={INK} />
              <Label x={b.cx} y={AY0 + 58} text={b.name[1]} size={24} color={INK} />
            </g>
            {role > 0.01 && b === ENGINE && (
              <rect x={b.cx - 96} y={AY0 + 68} width={192} height={28} rx={8} fill={GOOD} opacity={0.18 * role} />
            )}
            <Label x={b.cx} y={AY0 + 88} text={b.role} size={22} color={b.color} opacity={role} weight={b === ENGINE ? 700 : 400} />
          </g>
        );
      })}
      {/* what the test is: 50 clips; the paper also prints 94% without saying for which system */}
      <g opacity={s.get(scene.dozen) * axis}>
        <Label x={PROMPT.cx} y={244} text="50 clips;" size={26} color={INK} weight={700} />
        <Label x={PROMPT.cx} y={276} text="the paper also prints 94%" size={22} color={MUTED} />
      </g>
      {bracket > 0.01 && (
        <g opacity={axis}>
          <path
            d={`M${ENGINE.cx - BW / 2 - 4},${barY(98) - 80} L${ENGINE.cx - BW / 2 - 4},${barY(98) - 92} L${ENGINE.cx + BW / 2 + 4},${barY(98) - 92} L${ENGINE.cx + BW / 2 + 4},${barY(98) - 80}`}
            fill="none"
            stroke={AMBER}
            strokeWidth={3 + 2 * s.get(scene.favors)}
            strokeDasharray={400}
            strokeDashoffset={400 * (1 - bracket)}
          />
          <Label x={ENGINE.cx + BW / 2 + 16} y={barY(98) - 67} text="built around engine state" size={22} color={AMBER} anchor="start" opacity={clamp(bracket * 2 - 1)} />
        </g>
      )}

      {/* 2: the same model, only the stand-in added */}
      {sameP > 0.01 && (
        <g opacity={sameP}>
          <line x1={AX} y1={AY0} x2={AX} y2={AY0 - AH} stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
          <line x1={AX} y1={AY0} x2={1180} y2={AY0} stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
          <line x1={AX} y1={AY0 - AH} x2={1180} y2={AY0 - AH} stroke={INK} strokeOpacity={0.18} strokeWidth={2} strokeDasharray="6 8" />
          <Label x={AX - 12} y={AY0 + 8} text="0" size={22} anchor="end" color={MUTED} mono />
          <g opacity={s.get(scene.bench)}>
            <Label x={AX} y={AY0 - AH - 64} text="ProxyGenBench" size={30} anchor="start" color={INK} />
            <g transform={`rotate(-90, ${AX - 20}, ${AY0 - AH / 2})`}>
              <Label x={AX - 20} y={AY0 - AH / 2} text="next action right, %" size={22} color={MUTED} />
            </g>
          </g>
          {[SAME_L, SAME_R].map((bar) => (
            <rect key={bar.cx} x={bar.cx - bar.w / 2} y={AY0 - AH} width={bar.w} height={AH} rx={4} fill="none" stroke="#ffffff" strokeOpacity={0.14} strokeWidth={2} strokeDasharray="5 6" />
          ))}
          {/* left: the same model alone, to 89% */}
          {leftVal > 0.1 && <rect x={SAME_L.cx - SAME_L.w / 2} y={barY(leftVal)} width={SAME_L.w} height={AY0 - barY(leftVal)} rx={4} fill="#9aa3b2" />}
          <Label x={SAME_L.cx} y={barY(leftVal) - 14} text="89%" size={56} color="#c7cdd8" weight={800} opacity={clamp(sameFill * 2 - 1)} />
          {/* right: the same model with the stand-in, to the top */}
          {rightVal > 0.1 && <rect x={SAME_R.cx - SAME_R.w / 2} y={barY(rightVal)} width={SAME_R.w} height={AY0 - barY(rightVal)} rx={4} fill={GOOD} />}
          <Label x={SAME_R.cx} y={barY(rightVal) - 14} text="perfect" size={40} color={GOOD} weight={800} opacity={clamp(sameRise * 2 - 1)} />
          {sameRise > 0.98 && (
            <line x1={SAME_L.cx + SAME_L.w / 2} y1={barY(leftVal)} x2={SAME_R.cx - SAME_R.w / 2} y2={barY(100)} stroke={INK} strokeWidth={2} strokeDasharray="5 6" opacity={0.8} />
          )}
          <Label x={SAME_L.cx} y={AY0 + 32} text="same model" size={24} color={INK} />
          <Label x={SAME_R.cx} y={AY0 + 32} text="same model" size={24} color={INK} />
          <Tag x={SAME_R.cx} y={AY0 + 68} text="+ stand-in" size={22} opacity={s.get(scene.plusBox)} tone={sameRise > 0.5 ? 'good' : 'gray'} />
        </g>
      )}

      {/* 3: attempts per shot, novices */}
      {stackP > 0.01 && (
        <g opacity={stackP}>
          {Array.from({ length: 19 }, (_, i) => {
            const have = clamp(stackN - i);
            const shown = clamp(stackP * 21 - i) * have;
            if (shown <= 0.01) return null;
            const y = 400 - i * 12;
            return (
              <g key={i} opacity={shown}>
                <g transform={`translate(${((i * 53) % 23) - 11}, 0) rotate(${((i * 37) % 13) - 6}, 845, ${y - 35})`}>
                  <rect x={760} y={y - 70} width={170} height={70} rx={5} fill="#3a2a1e" stroke="#f3dcb8" strokeOpacity={0.5} strokeWidth={1.5} />
                  <rect x={760} y={y - 34} width={170} height={34} rx={4} fill="#5b432e" />
                </g>
              </g>
            );
          })}
          <Label x={846} y={452} text="each card = one attempt" size={22} color={MUTED} />
          <Label x={1110} y={210} text="18.6" size={84} color={INK} weight={800} opacity={s.get(scene.n18)} />
          <Label x={1110} y={268} text="↓" size={44} color={MUTED} opacity={s.get(scene.n5)} />
          <Label x={1110} y={356} text="5.1" size={84} color={GOOD} weight={800} opacity={s.get(scene.n5)} />
          <Label x={1110} y={400} text="attempts per shot" size={26} color={INK} opacity={s.get(scene.perShot)} />
          <Label x={1110} y={432} text="novices" size={26} color={MUTED} opacity={s.get(scene.novices)} />
        </g>
      )}

      <Label x={760} y={490} text="World Narrative Model study, Seedance 2.0" size={22} color={MUTED} anchor="start" opacity={s.get(scene.study)} />

      {/* 4: twelve checks, all kept at once, in about one case in seven */}
      {s.get(scene.twelve) > 0.01 && (
        <g opacity={s.get(scene.twelve)}>
          <rect x={LIMITS.x} y={LIMITS.y - 92} width={480} height={76} rx={10} fill="#0d0a09" stroke="#ffffff" strokeOpacity={0.3} strokeWidth={2} />
          <Label x={LIMITS.x + 240} y={LIMITS.y - 62} text="12 critical checks, all at once" size={24} color={INK} weight={700} />
          <Label x={LIMITS.x + 240} y={LIMITS.y - 30} text="the paper's 'critical Preserve' checks" size={20} color={MUTED} />
        </g>
      )}
      <Tag x={ROW_X} y={ROW_Y - 28} text="Seedance 2.5 · Kling 4.0" size={22} anchor="start" opacity={s.get(scene.leading)} />
      {takesOp > 0.01 &&
        TAKE_STATES.map((st, i) => (
          <Take key={i} f={TAKES[i]} st={st} i={i} v={takeView} opacity={clamp(takesOp * 7 - i * 0.85)} good={i === 0} />
        ))}
      <Label x={ROW_MID} y={ROW_Y + TAKE_H + 76} text="about 1 in 7" size={60} color={INK} weight={800} opacity={s.get(scene.seven)} />
      {takesOp > 0.01 && (
        <g opacity={takesOp}>
          <rect x={ROW_MID - 214} y={ROW_Y + TAKE_H + 104} width={34} height={22} rx={4} fill="none" stroke={GOOD} strokeWidth={3} />
          <Label x={ROW_MID - 168} y={ROW_Y + TAKE_H + 124} text="all kept" size={24} color={INK} anchor="start" />
          <rect x={ROW_MID - 30} y={ROW_Y + TAKE_H + 104} width={34} height={22} rx={4} fill="none" stroke={BAD} strokeWidth={3} />
          <Label x={ROW_MID + 16} y={ROW_Y + TAKE_H + 124} text="not all kept" size={24} color={INK} anchor="start" />
          <Label x={ROW_MID} y={ROW_Y + TAKE_H + 156} text="the seven clips are an illustration" size={20} color={MUTED} />
        </g>
      )}

      {/* 5: memory tied to the engine's objects, kept after one is destroyed */}
      {memP > 0.01 &&
        MEM_Y.map((y, i) => {
          const f = { x: MEM_X - 8 * i, y, k: MEM_K };
          const op = clamp(memP * 3 - i);
          const lit = i === 2 ? memLit : 0;
          return (
            <g key={i}>
              {lit > 0.01 && <rect x={f.x - 10} y={f.y - 10} width={FW * MEM_K + 20} height={FH * MEM_K + 20} rx={10} fill={AMBER} opacity={(0.3 + 0.1 * Math.sin(life * 3)) * lit * op} />}
              <Shot frame={f} id={`${ID}-mem${i}`} opacity={op} borderColor={AMBER} border={0.8 + 0.2 * lit}>
                <World v={memViews[i]} paint={1} id={`${ID}-mw${i}`} />
                {i === 0 && <Fighter v={memViews[i]} x={RX} facing={1} pose={UP} jacket={RED} id={`${ID}-mr`} />}
                {i === 1 && <Fighter v={memViews[i]} x={BX} facing={-1} pose={UP} jacket={BLUE} size={1.08} id={`${ID}-mb`} />}
                {i === 2 && <Crate v={memViews[i]} />}
              </Shot>
              <Tag x={f.x - 14} y={f.y + 22} text={memNames[i]} size={24} anchor="end" opacity={memTags * op} tone={i === 2 && lit > 0.5 ? 'amber' : 'gray'} />
            </g>
          );
        })}
      <Label x={MEM_X + (FW * MEM_K) / 2 - 8} y={MEM_Y[2] + FH * MEM_K + 40} text="visual memory" size={30} color={AMBER} opacity={memP} />
      {/* the paper's word for what each look is tied to */}
      <Label x={MEM_X + (FW * MEM_K) / 2 - 8} y={MEM_Y[0] - 26} text="kept by entity or surface" size={26} color={INK} opacity={s.get(scene.entity) * memP} />
      {goneLbl > 0.01 && (
        <line
          x1={wreck.x + 30}
          y1={wreck.y}
          x2={MEM_X - 16 - 14 - tagWidth('C: crate', 24) - 8}
          y2={MEM_Y[2] + 22}
          stroke={AMBER}
          strokeWidth={3}
          strokeDasharray="5 8"
          opacity={goneLbl * memP}
        />
      )}
      {plateP > 0.01 && (
        <g opacity={plateP * memP}>
          <rect x={LANE.x + (FW * LANE.k) / 2 - 222} y={44} width={444} height={50} rx={10} fill="#0d0a09" stroke={AMBER} strokeWidth={2} />
          <Label x={LANE.x + (FW * LANE.k) / 2} y={80} text="destroyed, but remembered" size={32} color={INK} weight={700} />
        </g>
      )}

      {/* 6: when a plain video model is better: three chips, then the mood shot */}
      {['nothing to persist', 'no selective edits', 'nothing to verify'].map((t, i) => {
        const p = clamp(s.get(scene.chips) - i) * (1 - s.get(scene.chipsOut));
        if (p <= 0.01) return null;
        return <Tag key={t} x={CHIP_X[i]} y={CHIP_Y} text={t} size={24} opacity={p} />;
      })}
      <Label x={640} y={86} text="mood shot: novelty over exact arrangement" size={34} color={INK} opacity={s.get(scene.moodLbl)} />

      {/* 7: the split, named under the courtyard that shows it; will it last? three open questions */}
      <Label x={TILES.x + (FW * TILES.k) / 2} y={TILES.y + FH * TILES.k + 44} text="the split: engine decides, model paints" size={28} color={INK} opacity={s.get(scene.splitLbl)} />
      <Label x={TILE_X} y={130} text="will it last?" size={40} color={INK} weight={800} anchor="start" opacity={s.get(scene.tileTitle)} />
      {TILE_TEXT.map((t, i) => {
        const p = clamp(tiles - i);
        if (p <= 0.01) return null;
        const y = TILE_Y[i];
        const settled = i < 2 ? notYet : 0;
        const live = i === 2 ? open : 0;
        const fl = live * flicker(life * 0.8, 3);
        return (
          <g key={t} opacity={p * (1 - 0.45 * settled)}>
            <rect x={TILE_X} y={y - TILE_H / 2} width={TILE_W} height={TILE_H} rx={14} fill="#16120f" stroke={mix('#5a524a', AMBER, live)} strokeWidth={2} />
            <circle cx={TILE_X + 38} cy={y} r={22} fill={mix('#2a2d33', AMBER, 0.25 + 0.6 * fl)} stroke={mix('#8b8f98', AMBER, live)} strokeWidth={2} />
            <Label x={TILE_X + 38} y={y + 11} text="?" size={30} color={INK} weight={800} opacity={1 - settled} />
            <Label x={TILE_X + 74} y={y - (settled > 0.01 || live > 0.01 ? 6 : -8)} text={t} size={24} color={INK} anchor="start" />
            <Label x={TILE_X + 74} y={y + 26} text="not so far" size={22} color={MUTED} anchor="start" opacity={settled} />
            <Label x={TILE_X + 74} y={y + 26} text="open" size={22} color={AMBER} anchor="start" opacity={live} weight={700} />
          </g>
        );
      })}

      {/* 8: the engine decides what happens, the video model how it looks */}
      <EngineIcon x={160} y={168} size={58} opacity={s.get(scene.engLbl)} lit={s.get(scene.engLbl)} />
      <Label x={160} y={268} text="engine" size={34} color="#d6d8dd" opacity={s.get(scene.engLbl)} />
      <Label x={150} y={306} text="decides what happens" size={22} color="#d6d8dd" opacity={s.get(scene.engLbl)} />
      {s.get(scene.modLbl) > 0.01 && (
        <ModelOrb x={1110} y={170} r={44} phase={life * 0.8} id={`${ID}-orb`} opacity={s.get(scene.modLbl)} />
      )}
      <Label x={1110} y={268} text="video model" size={32} color={AMBER} opacity={s.get(scene.modLbl)} />
      <Label x={1120} y={304} text="decides how it looks" size={22} color={AMBER} opacity={s.get(scene.modLbl)} />
      {/* the paper itself, under the timeline */}
      <Label x={FINAL.x + (FW * FINAL.k) / 2} y={FINAL.y + FH * FINAL.k + 46} text="Video Models as Generative Renderers" size={24} color={INK} opacity={s.get(scene.paper)} />
      <Label x={FINAL.x + (FW * FINAL.k) / 2} y={FINAL.y + FH * FINAL.k + 76} text="arXiv 2612.02428" size={22} color={MUTED} mono opacity={s.get(scene.paper)} />
    </g>
  );
}

export const vizScene = () => scene;
