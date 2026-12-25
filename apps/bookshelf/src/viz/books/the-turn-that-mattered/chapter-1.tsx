// The Turn That Mattered, chapter 1: a ribbon of turn-beads earns one score at the end, and GRPO's lamp pays every
// bead the same, whether it opened the fridge or strolled to the bathroom.
import { CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  BATH,
  BEAD_NAMES,
  Bead,
  COOL,
  COUNTER,
  Counter,
  DIM,
  TAKE,
  Defs,
  Example,
  GOOD,
  INK,
  LAMP,
  Label,
  Lamp,
  SLATE,
  Thread,
  Tomato,
  beadR,
  beadX,
  clamp,
  lerp,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-turn-that-mattered-1';

const N = 50;
const Y0 = 340;
// the first, close view: the twelve beads of the book's one attempt, from x = 210
const SP0 = 78;
const FOC0 = (640 - 210) / SP0;
// the three moves the narrator names, lit in order: take it, cool it, set it down
const NAMED = [TAKE, COOL, COUNTER];
// fifty turns, end to end
const SP50 = (1080 - 110) / 49;
const FOC50 = (640 - 110) / SP50;
// the stack of eight attempts
const RX0 = 360;
const RX1 = 1070;
const SPR = (RX1 - RX0) / 49;
const FOCR = (640 - RX0) / SPR;
// the close view of one attempt: twelve beads
const SP12 = 100;
const FOC12 = 5.5;
const SP12b = 88;
// long: fifty beads again
const SPL = 20;
const FOCL = 24.5;

// eight attempts, an example: their one-or-zero scores; attempt 0 is the main ribbon
const REWARD = [1, 0, 1, 1, 0, 0, 1, 0];
const RANK: number[] = (() => {
  let w = 0;
  let l = 0;
  return REWARD.map((r) => (r ? w++ : l++));
})();
const rowY0 = (k: number) => 150 + k * 44;
const rowY1 = (k: number) => (REWARD[k] ? 150 + RANK[k] * 40 : 345 + RANK[k] * 40);
const AVG_Y = 310;
const WASTED = [14, 31];
const GOOD_IDEA = 21;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel('cam', CAMERA_HOME);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — the task, the house, the first moves
  const tom = tl.channel('tom', 0);
  const task = tl.channel('task', 0);
  const thread = tl.channel('thread', 0);
  const slots = tl.channel('slots', 0);
  const filled = tl.channel('filled', 0);
  const cursor = tl.channel('cursor', 0);
  const cursorO = tl.channel('cursorO', 0);
  const alf = tl.channel('alf', 0);
  const lit = NAMED.map((_, j) => tl.channel(`lit${j}`, 0)); // the three named moves, lit in order
  const movesO = tl.channel('movesO', 1);
  const aSp = tl.channel('aSp', SP0);
  const aFoc = tl.channel('aFoc', FOC0);
  const aY = tl.channel('aY', Y0);

  tl.tween(alf, 1, { at: voice.on(0, 'ALFWorld') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(alf, 0, { at: voice.end(0) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(tom, 1, { at: voice.on(0, 'house') - 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(thread, 1, { at: voice.on(0, 'text-only'), dur: 1.3, ease: ease.draw });
  tl.tween(slots, 12, { at: voice.on(0, 'house'), dur: 1.4, ease: ease.move });
  tl.tween(task, 1, { at: voice.on(0, 'cool') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lit[0], 1, { at: voice.on(0, 'take') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(lit[1], 1, { at: voice.on(0, 'cool it') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(lit[2], 1, { at: voice.on(0, 'set') - 0.1, dur: 0.5, ease: ease.pop });

  // line 1 — each move is a turn: an action out, an answer back; up to fifty
  const nums = tl.channel('nums', 0);
  const act = tl.channel('act', 0);
  const ans = tl.channel('ans', 0);
  const fifty = tl.channel('fifty', 0);
  tl.tween(nums, 1, { at: voice.on(1, 'turn') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(filled, 12, { at: voice.on(1, 'turn') - 0.1, dur: 1.8, ease: ease.linear });
  tl.set(cursor, 5, 0);
  tl.tween(cursorO, 1, { at: voice.on(1, 'writes') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(cursorO, 0, { at: voice.on(1, 'single') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(act, 1, { at: voice.on(1, 'writes'), dur: 0.6, ease: ease.enter });
  tl.tween(ans, 1, { at: voice.on(1, 'answers'), dur: 0.6, ease: ease.enter });
  tl.tween(act, 0, { at: voice.on(1, 'single') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(ans, 0, { at: voice.on(1, 'single') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(task, 0, { at: voice.on(1, 'writes') - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(movesO, 0, { at: voice.on(1, 'fifty') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(nums, 0, { at: voice.on(1, 'fifty'), dur: 0.4, ease: ease.move });
  tl.tween(slots, N, { at: voice.on(1, 'fifty') + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(filled, N, { at: voice.on(1, 'fifty') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(aSp, SP50, { at: voice.on(1, 'fifty') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(aFoc, FOC50, { at: voice.on(1, 'fifty') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(cursorO, 0, { at: voice.on(1, 'fifty') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(fifty, 1, { at: voice.on(1, 'fifty') - 0.05, dur: 0.6, ease: ease.pop });

  // line 2 — silence along the way; one or zero at the very end
  const walk = tl.channel('walk', 0);
  const ver = tl.channel('ver', 0);
  const one = tl.channel('one', 0);
  const zero = tl.channel('zero', 0);
  tl.tween(cursorO, 1, { at: voice.on(2, 'nobody') - 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(cursorO, 0, { at: voice.on(2, 'verifier'), dur: 0.5, ease: ease.move });
  tl.tween(walk, 1, { at: voice.on(2, 'nobody'), dur: voice.on(2, 'very') + 0.3 - voice.on(2, 'nobody'), ease: ease.linear });
  tl.tween(ver, 1, { at: voice.on(2, 'verifier') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(one, 1, { at: voice.on(2, 'one') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(zero, 1, { at: voice.on(2, 'zero') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(fifty, 0, { at: voice.end(2), dur: 0.5, ease: ease.move });

  // line 3 — GRPO: eight attempts, each against the group's average
  const grpo = tl.channel('grpo', 0);
  const rows = tl.channel('rows', 0);
  const sort = tl.channel('sort', 0);
  const avg = tl.channel('avg', 0);
  tl.tween(ver, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(one, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(zero, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(tom, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(thread, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(grpo, 1, { at: voice.on(3, 'GRPO') - 0.1, dur: 0.6, ease: ease.enter });
  const grpoFull = tl.channel('grpoFull', 0);
  tl.tween(grpoFull, 1, { at: voice.on(3, 'group') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(aSp, SPR, { at: voice.on(3, 'attempts') - 0.6, dur: 1.2, ease: ease.move });
  tl.tween(aFoc, FOCR, { at: voice.on(3, 'attempts') - 0.6, dur: 1.2, ease: ease.move });
  tl.tween(aY, rowY0(0), { at: voice.on(3, 'attempts') - 0.6, dur: 1.2, ease: ease.move });
  tl.tween(rows, 1, { at: voice.on(3, 'eight') - 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(avg, 1, { at: voice.on(3, 'compared'), dur: 0.9, ease: ease.draw });
  tl.tween(sort, 1, { at: voice.on(3, "group's"), dur: 1.0, ease: ease.move });
  tl.tween(aY, rowY1(0), { at: voice.on(3, "group's"), dur: 1.0, ease: ease.move });

  // line 4 — pushed up, pushed down
  const up = tl.channel('up', 0);
  const down = tl.channel('down', 0);
  tl.tween(up, 1, { at: voice.on(4, 'pushed') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(down, 1, { at: voice.on(4, 'pushed#2') - 0.1, dur: 0.9, ease: ease.move });

  // line 5 — the catch: one lamp, the same push on every turn
  const rowsOut = tl.channel('rowsOut', 0);
  const lampY = tl.channel('lampY', -90);
  const light = tl.channel('light', 0);
  const warmA = tl.channel('warmA', 0);
  const samePush = tl.channel('samePush', 0);
  const fridge = tl.channel('coolLbl', 0);
  const bath = tl.channel('bath', 0);
  const ex = tl.channel('ex', 0);
  const at5 = voice.on(5, 'catch');
  tl.tween(rowsOut, 1, { at: at5 - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(grpo, 0, { at: at5 - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(aY, Y0 + 20, { at: at5, dur: 1.3, ease: ease.move });
  tl.tween(aSp, SP12, { at: at5, dur: 1.3, ease: ease.move });
  tl.tween(aFoc, FOC12, { at: at5, dur: 1.3, ease: ease.move });
  tl.tween(nums, 1, { at: at5 + 1.0, dur: 0.6, ease: ease.enter });
  tl.tween(lampY, 92, { at: voice.on(5, 'every') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(light, 1, { at: voice.on(5, 'same') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(warmA, 1, { at: voice.on(5, 'same') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(samePush, 1, { at: voice.on(5, 'same'), dur: 0.6, ease: ease.enter });
  tl.tween(fridge, 1, { at: voice.on(5, 'cooled') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ex, 1, { at: voice.on(5, 'cooled') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bath, 1, { at: voice.on(5, 'stroll'), dur: 0.5, ease: ease.enter });

  // line 6 — two winning attempts, different insides, the same score
  const bO = tl.channel('bO', 0);
  const bSlide = tl.channel('bSlide', 1);
  const bY = tl.channel('bY', 450);
  const win = tl.channel('win', 0);
  const single = tl.channel('single', 0);
  const even = tl.channel('even', 0);
  const warmB = tl.channel('warmB', 0);
  const sameScore = tl.channel('sameScore', 0);
  const lampPulse = tl.channel('lampPulse', 0);
  const at6 = voice.on(6, 'two');
  tl.tween(samePush, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(nums, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(bath, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(aY, 275, { at: at6, dur: 1.1, ease: ease.move });
  tl.tween(aSp, SP12b, { at: at6, dur: 1.1, ease: ease.move });
  tl.tween(bO, 1, { at: at6 + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bSlide, 0, { at: at6 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(warmB, 1, { at: at6 + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(win, 1, { at: voice.on(6, 'win') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(single, 1, { at: voice.on(6, 'single') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(even, 1, { at: voice.on(6, 'spread') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lampPulse, 1, { at: voice.on(6, 'same') - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(lampPulse, 0, { at: voice.on(6, 'same') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(sameScore, 1, { at: voice.on(6, 'same') - 0.05, dur: 0.6, ease: ease.enter });

  // line 7 — long tasks: more beads share one number; the light thins
  const tagsOut = tl.channel('tagsOut', 0);
  tl.tween(tagsOut, 1, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.move });
  const thin = tl.channel('thin', 0);
  const blur = tl.channel('blur', 0);
  const lost = tl.channel('lost', 0);
  tl.tween(sameScore, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(aSp, SPL, { at: voice.on(7, 'long'), dur: 1.6, ease: ease.move });
  tl.tween(aFoc, FOCL, { at: voice.on(7, 'long'), dur: 1.6, ease: ease.move });
  tl.tween(thin, 1, { at: voice.on(7, 'decisions') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(blur, 1, { at: voice.on(7, 'decisions'), dur: 0.6, ease: ease.enter });
  tl.tween(lost, 1, { at: voice.on(7, 'lost') - 0.1, dur: 0.8, ease: ease.move });

  // line 8 — a win with wasted moves; a loss with a good idea, punished anyway
  const murk = tl.channel('murk', 0);
  const loss = tl.channel('loss', 0);
  const idea = tl.channel('idea', 0);
  const punish = tl.channel('punish', 0);
  tl.tween(blur, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(murk, 1, { at: voice.on(8, 'wasted') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(loss, 1, { at: voice.on(8, 'loss') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(idea, 1, { at: voice.on(8, 'good') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(punish, 1, { at: voice.on(8, 'punished') - 0.1, dur: 0.9, ease: ease.move });

  // line 9 — the two ribbons become one; which turns earned it?
  const merge = tl.channel('merge', 0);
  const ask = tl.channel('ask', 0);
  const rings = tl.channel('rings', 0);
  const earned = tl.channel('earned', 0);
  const at9 = voice.on(9, 'question') - 0.2;
  tl.tween(merge, 1, { at: at9, dur: 1.3, ease: ease.move });
  tl.tween(bO, 0, { at: at9 + 0.6, dur: 0.7, ease: ease.move });
  tl.tween(aY, 360, { at: at9, dur: 1.3, ease: ease.move });
  tl.tween(aSp, SP12, { at: at9 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(aFoc, FOC12, { at: at9 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(nums, 1, { at: at9 + 1.3, dur: 0.6, ease: ease.enter });
  tl.tween(win, 0, { at: at9, dur: 0.5, ease: ease.move });
  tl.tween(fridge, 0, { at: at9, dur: 0.4, ease: ease.move });
  tl.tween(ex, 0, { at: at9, dur: 0.4, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(9, 'how') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(rings, 1, { at: voice.on(9, 'which') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(earned, 1, { at: voice.on(9, 'earned') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(earned, 0, { at: voice.on(9, 'earned') + 0.25, dur: 0.45, ease: ease.move });

  return {
    tl, cam, life, tom, task, thread, slots, filled, cursor, cursorO, movesO, aSp, aFoc, aY, nums, act, ans, fifty,
    walk, ver, one, zero, grpo, rows, sort, avg, up, down, rowsOut, lampY, light, warmA, samePush, fridge, bath, ex,
    bO, bSlide, bY, win, single, even, warmB, sameScore, lampPulse, thin, blur, lost, murk, loss, idea, punish,
    merge, ask, rings, earned, alf, lit, grpoFull, tagsOut,
  };
}
const scene = buildScene();


export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const sp = s.get(scene.aSp);
  const foc = s.get(scene.aFoc);
  const aYv = s.get(scene.aY);
  const slots = s.get(scene.slots);
  const filled = s.get(scene.filled);
  const rows = s.get(scene.rows);
  const sort = s.get(scene.sort);
  const up = s.get(scene.up);
  const down = s.get(scene.down);
  const rowsOut = s.get(scene.rowsOut);
  const warmA = s.get(scene.warmA);
  const warmB = s.get(scene.warmB);
  const thin = s.get(scene.thin);
  const lampPulse = s.get(scene.lampPulse);
  const single = s.get(scene.single);
  const even = s.get(scene.even);
  const murk = s.get(scene.murk);
  const loss = s.get(scene.loss);
  const idea = s.get(scene.idea);
  const punish = s.get(scene.punish);
  const merge = s.get(scene.merge);
  const lost = s.get(scene.lost);
  const nums = s.get(scene.nums);
  const walk = s.get(scene.walk);
  const rings = s.get(scene.rings);
  const fridgeO = s.get(scene.fridge);
  const alfO = s.get(scene.alf);
  const bathO = s.get(scene.bath);
  const bO = s.get(scene.bO);
  const bSlide = s.get(scene.bSlide);
  const win = s.get(scene.win);

  const rBase = beadR(sp);
  // 0 in the twelve-bead view of line 6, 1 once line 7 has zoomed out to fifty
  const merge0 = s.get(scene.merge);
  const zoomOut = merge0 > 0.001 ? 1 : clamp((SP12b - sp) / (SP12b - SPL));
  const lampLight = s.get(scene.light) * (1 - 0.55 * thin) * (1 + 0.35 * lampPulse);
  const halo = (1 - 0.7 * thin) * (1 + 0.6 * lampPulse);
  const bob = (i: number, k = 0) => Math.sin(life * Math.PI * 2 * 9 + i * 0.55 + k) * 2.2;
  // the visible window narrows when the second ribbon wants room for its "win" tag
  const winX = 1240 - 70 * Math.max(win, 0);
  const edge = (x: number) => clamp(Math.min(x - 40, winX - x) / 50);
  const cursorAt = walk > 0 ? walk * (N - 1) : s.get(scene.cursor);
  const cursorO = s.get(scene.cursorO);

  // ── the main ribbon (attempt A) ──
  const beadsA = [];
  for (let i = 0; i < N; i++) {
    const ghost = clamp(slots - i);
    if (ghost <= 0) continue;
    const x = beadX(i, foc, sp);
    const fade = edge(x);
    if (fade <= 0) continue;
    const named = NAMED.indexOf(i);
    const litv = named >= 0 ? s.get(scene.lit[named]) : 0;
    const fill = Math.max(clamp(filled - i), litv);
    const ringLit = litv * clamp(1 - filled / 12) * 0.75;
    const big = i === COOL;
    // line 6: the one-turn row has the same total bead area as the spread row (44 px + 11 × 8 px vs 12 × 15 px);
    // as the ribbon zooms out for line 7 it blends back to the long-view sizes
    const rOld = Math.max(rBase * lerp(1, big ? 1.55 : 0.42, single), single > 0 ? 3.2 : 0);
    const rSix = lerp(rBase, big ? 22 : 4, single);
    let r = lerp(lerp(rSix, rOld, zoomOut), rBase, merge);
    // in the stack, attempt A is a winner and is pushed up
    r *= 1 + 0.25 * up * (1 - rowsOut);
    const isWasted = WASTED.includes(i);
    const mk = isWasted ? murk * (1 - merge) : 0;
    const warm = Math.max(warmA * (1 - 0.6 * thin * (1 - merge)), up * (1 - rowsOut) * 0.85) * (1 - mk * 0.8);
    const isCursor = Math.abs(i - cursorAt) < 0.5;
    const ringFridge = big ? Math.max(fridgeO * (1 - lost), rings) : 0;
    const ringBath = i === BATH ? Math.max(bathO, rings) : 0;
    const y = aYv + bob(i) - 14 * up * (1 - rowsOut);
    beadsA.push(
      <Bead
        key={`a${i}`}
        id={ID}
        x={x}
        y={y}
        r={r}
        o={fill}
        alpha={ghost * fade * (fill > 0 ? 1 : 0.6)}
        warm={warm}
        halo={halo}
        murk={mk}
        num={i + 1}
        numO={nums * fill}
        ring={Math.max(isCursor ? cursorO : 0, ringFridge, ringBath, mk, ringLit)}
        ringColor={mk > 0.05 ? BAD : ringFridge > 0.01 || ringBath > 0.01 ? LAMP : INK}
      />,
    );
  }

  // ── the other seven attempts ──
  const others = [];
  if (rows > 0.01 && rowsOut < 0.99) {
    for (let k = 1; k < 8; k++) {
      const appear = clamp(rows * 8 - (k - 1));
      if (appear <= 0) continue;
      const won = REWARD[k] === 1;
      const y = lerp(rowY0(k), rowY1(k), sort) + (won ? -14 * up : 14 * down);
      const r = 5 * (won ? 1 + 0.25 * up : 1 - 0.3 * down);
      const col = won ? (up > 0.01 ? LAMP : SLATE) : down > 0.01 ? BAD : SLATE;
      const op = (won ? 0.75 + 0.25 * up : 0.8 - 0.2 * down) * appear * (1 - rowsOut);
      const dots = [];
      for (let i = 0; i < N; i++) {
        const x = RX0 + i * SPR + (1 - appear) * 40;
        dots.push(<circle key={i} cx={x} cy={y + bob(i, k)} r={r} fill={won && up > 0.01 ? `url(#${ID}-warm)` : col} opacity={1} />);
      }
      others.push(
        <g key={`row${k}`} opacity={op}>
          {won && up > 0.01 && <rect x={RX0 - 10} y={y - 12} width={RX1 - RX0 + 20} height={24} rx={12} fill={LAMP} opacity={0.12 * up} />}
          {dots}
        </g>,
      );
    }
  }
  const scoreO = rows * (1 - rowsOut);

  // ── the second ribbon (attempt B) ──
  const beadsB = [];
  if (bO > 0.01) {
    const yB = lerp(s.get(scene.bY), aYv, merge);
    for (let i = 0; i < N; i++) {
      const x = beadX(i, foc, sp) + bSlide * 900;
      const fade = edge(x);
      if (fade <= 0) continue;
      const isIdea = i === GOOD_IDEA;
      const rB = lerp(lerp(rBase, 7.5, even), rBase * lerp(1, 0.72, even), zoomOut);
      const r = lerp(rB, rBase, merge) * (isIdea ? 1 + 0.5 * idea * (1 - merge) : 1);
      const dark = loss * (1 - merge);
      const warm = warmB * (1 - 0.6 * thin) * (1 - dark);
      beadsB.push(
        <Bead
          key={`b${i}`}
          id={ID}
          x={x}
          y={yB + bob(i, 2)}
          r={r}
          o={1}
          alpha={fade}
          warm={warm}
          halo={halo}
          hot={isIdea ? idea * (1 - 0.6 * punish) * (1 - merge) : 0}
          murk={isIdea ? dark * 0.3 + punish * 0.45 * (1 - merge) : dark * 0.8}
          num={i + 1}
          numO={nums * (1 - merge) * (rBase >= 14 ? 1 : 0)}
          ring={isIdea ? idea * (1 - merge) : 0}
          ringColor={INK}
        />,
      );
    }
  }

  // positions for labels in the close view
  const xF = beadX(COOL, foc, sp);
  const xB = beadX(BATH, foc, sp);
  const labelY = aYv + Math.max(rBase, 14) + 46;
  const lampYv = s.get(scene.lampY);
  const thread = s.get(scene.thread);
  const tomO = s.get(scene.tom);
  const act = s.get(scene.act);
  const ans = s.get(scene.ans);
  const xCur = beadX(5, foc, sp);
  const yB = s.get(scene.bY);
  const movesO = s.get(scene.movesO);
  const earned = s.get(scene.earned);
  const ask = s.get(scene.ask);

  return (
    <g>
      <Defs id={ID} />
      <Lamp id={ID} x={640} y={lampYv} o={clamp((lampYv + 90) / 120) * clamp(1)} light={lampLight} spread={560 + 140 * thin} floor={bO > 0.01 ? 520 : 440} />

      {/* the task, and the house it happens in */}
      <Label x={640} y={102} size={26} color={DIM} weight={600} o={alfO}>
        ALFWorld
      </Label>
      <Label x={640} y={150} size={40} o={s.get(scene.task)}>
        Cool the tomato
      </Label>
      <Example x={640} y={186} o={s.get(scene.task)} />

      {/* the thread, the counter and the tomato */}
      <Thread x0={140} x1={lerp(140, 1100, thread)} y={Y0} o={thread} />
      <Counter x={1160} y={Y0 + 24} w={100} o={tomO} />
      <Tomato id={ID} x={1160} y={Y0} r={22} o={tomO} />

      {others}
      {beadsB}
      {beadsA}

      {/* move words under the first beads */}
      {NAMED.map((b, j) => (
        <Label key={b} x={beadX(b, foc, sp)} y={Y0 + 72} size={26} color={INK} o={s.get(scene.lit[j]) * movesO}>
          {BEAD_NAMES[b]}
        </Label>
      ))}

      {/* one turn: an action out, an answer back */}
      {act > 0.01 && (
        <g opacity={act}>
          <line x1={xCur} y1={Y0 - 44} x2={xCur} y2={Y0 - 92} stroke={INK} strokeWidth={2.5} />
          <path d={`M${xCur - 8},${Y0 - 84} L${xCur},${Y0 - 96} L${xCur + 8},${Y0 - 84}`} fill="none" stroke={INK} strokeWidth={2.5} />
          <Label x={xCur} y={Y0 - 110} size={28}>
            action
          </Label>
        </g>
      )}
      {ans > 0.01 && (
        <g opacity={ans}>
          <line x1={xCur} y1={Y0 + 92} x2={xCur} y2={Y0 + 44} stroke={INK} strokeWidth={2.5} />
          <path d={`M${xCur - 8},${Y0 + 52} L${xCur},${Y0 + 40} L${xCur + 8},${Y0 + 52}`} fill="none" stroke={INK} strokeWidth={2.5} />
          <Label x={xCur} y={Y0 + 124} size={28} color={INK}>
            answer
          </Label>
          <Label x={xCur - 50} y={Y0 - 62} size={28} anchor="end" color={INK} weight={700} o={ans}>
            1 turn
          </Label>
        </g>
      )}

      {/* up to fifty turns */}
      <g opacity={s.get(scene.fifty)}>
        <Label x={520} y={250} size={120} weight={700} anchor="end">
          50
        </Label>
        <Label x={540} y={214} size={30} anchor="start" color={DIM}>
          turns,
        </Label>
        <Label x={540} y={250} size={30} anchor="start" color={DIM}>
          at most
        </Label>
      </g>

      {/* the verifier's one or zero */}
      <g opacity={s.get(scene.ver)}>
        <Label x={1030} y={98} size={30}>
          verifier
        </Label>
        <line x1={beadX(N - 1, foc, sp)} y1={Y0 - 16} x2={beadX(N - 1, foc, sp)} y2={Y0 - 60} stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
      </g>
      <g opacity={s.get(scene.one)}>
        <Label x={960} y={196} size={84} weight={700} color={GOOD}>
          1
        </Label>
        <Label x={960} y={236} size={24} color={GOOD}>
          success
        </Label>
      </g>
      <g opacity={s.get(scene.zero)}>
        <Label x={1100} y={196} size={84} weight={700} color={BAD}>
          0
        </Label>
        <Label x={1100} y={236} size={24} color={BAD}>
          failure
        </Label>
      </g>

      {/* GRPO: the group and its average */}
      <g opacity={s.get(scene.grpo)}>
        <Label x={70} y={124} size={40} weight={700} anchor="start">
          GRPO
        </Label>
        <Label x={190} y={122} size={22} anchor="start" color={DIM} weight={500} o={s.get(scene.grpoFull)}>
          group relative policy optimization
        </Label>
        <Label x={70} y={168} size={28} anchor="start" color={INK} o={rows}>
          8 attempts
        </Label>
        <Label x={70} y={202} size={26} anchor="start" color={DIM} o={sort}>
          4 won, 4 lost
        </Label>
        <Example x={70} y={232} anchor="start" o={rows} />
        <line x1={RX0 - 20} y1={AVG_Y} x2={lerp(RX0 - 20, RX1 + 70, s.get(scene.avg))} y2={AVG_Y} stroke={INK} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="8 7" />
        <Label x={RX0 - 34} y={AVG_Y + 9} size={24} anchor="end" color={INK} o={s.get(scene.avg)}>
          group average
        </Label>
        <Label x={70} y={284 - 14 * up} size={26} anchor="start" color={LAMP} o={up}>
          above average: up
        </Label>
        <Label x={70} y={420 + 14 * down} size={26} anchor="start" color={BAD} o={down}>
          below average: down
        </Label>
      </g>
      {scoreO > 0.01 &&
        REWARD.map((rw, k) => {
          const appear = k === 0 ? 1 : clamp(rows * 8 - (k - 1));
          const won = rw === 1;
          const y = k === 0 ? aYv - 14 * up : lerp(rowY0(k), rowY1(k), sort) + (won ? -14 * up : 14 * down);
          return (
            <g key={k}>
              <Label x={RX1 + 44} y={y + 8} size={24} weight={700} color={won ? GOOD : BAD} o={appear * scoreO * (won ? 1 : 1 - 0.3 * down)}>
                {rw}
              </Label>
              {RANK[k] === 0 && (
                <Label x={RX1 + 66} y={y + 8} size={24} anchor="start" weight={600} color={won ? GOOD : BAD} o={sort * scoreO}>
                  {won ? 'won' : 'lost'}
                </Label>
              )}
            </g>
          );
        })}

      {/* the lamp's same push */}
      <Label x={640} y={235} size={30} color={LAMP} o={s.get(scene.samePush)}>
        same push, every turn
      </Label>
      <Label x={xF} y={labelY} size={26} o={Math.max(fridgeO * (1 - lost), rings)}>
        {BEAD_NAMES[COOL]}
      </Label>
      <Label x={xB} y={labelY} size={26} o={Math.max(bathO, rings)}>
        bathroom
      </Label>
      <Example x={640} y={labelY + 40} o={s.get(scene.ex) * (1 - bO)} />
      <Example x={1190} y={yB + 70} o={s.get(scene.ex) * bO * (1 - merge)} anchor="end" />

      {/* both win, the same score */}
      <g opacity={win * (1 - merge)}>
        <Label x={1200} y={aYv + 9} size={26} weight={700} color={GOOD}>
          win
        </Label>
        <Label x={1200} y={yB + 9} size={26} weight={700} color={GOOD} o={1 - loss}>
          win
        </Label>
        <Label x={1200} y={yB + 9} size={26} weight={700} color={BAD} o={loss}>
          loss
        </Label>
      </g>
      {/* the two winners, named */}
      <Label x={160} y={aYv - 40} size={26} anchor="start" color={INK} o={single * (1 - s.get(scene.tagsOut))}>
        one turn did the work
      </Label>
      <Label x={160} y={yB - 36} size={26} anchor="start" color={INK} o={even * bO * (1 - s.get(scene.tagsOut))}>
        spread evenly
      </Label>
      <Label x={640} y={190} size={30} color={LAMP} o={s.get(scene.sameScore)}>
        same outcome, same score
      </Label>
      <Label x={640} y={190} size={30} color={INK} o={s.get(scene.blur)}>
        more turns, more blur
      </Label>
      <Label x={640} y={aYv - 44} size={26} color={DIM} o={murk * (1 - merge)}>
        a win with wasted moves
      </Label>
      <Label x={640} y={yB - 36} size={26} color={DIM} o={loss * (1 - merge)}>
        a loss with a good idea
      </Label>

      {/* the question */}
      {ask > 0.01 && (
        <g opacity={ask} transform={`translate(640 222) scale(${1 + 0.05 * earned}) translate(-640 -222)`}>
          <Label x={640} y={238} size={52} weight={700}>
            Which turns <tspan fill={LAMP}>earned it?</tspan>
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
