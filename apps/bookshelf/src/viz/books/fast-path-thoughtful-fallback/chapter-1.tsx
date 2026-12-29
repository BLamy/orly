// A Fast Path with a Thoughtful Fallback, chapter 1: SMALL's confidence dial decides which cards it keeps and which go up to BIG
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BigModel,
  C,
  CheckMark,
  CrossMark,
  ExampleTag,
  FONT,
  Glow,
  Label,
  SmallModel,
  TaskCard,
  clamp,
  lerp,
  mix,
  quad,
  route,
  span,
} from './cast';
import type { Leg, Pt } from './cast';

const voice = voiceTrack(recording);
const ID = 'fast-path-thoughtful-fallback-1';

// ---------------------------------------------------------------- geometry
const HUB: Pt = { x: 720, y: 380 };
const R_IN = 190;
const R_OUT = 238;
const TH = 0.55; // threshold position on the dial (schematic, never numbered)
const ang = (v: number) => Math.PI * (1 - v);
const at = (r: number, v: number): Pt => ({ x: r * Math.cos(ang(v)), y: -r * Math.sin(ang(v)) });
const P = (p: Pt) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
function sector(r0: number, r1: number, v0: number, v1: number) {
  return `M${P(at(r1, v0))} A${r1},${r1} 0 0 1 ${P(at(r1, v1))} L${P(at(r0, v1))} A${r0},${r0} 0 0 0 ${P(at(r0, v0))}Z`;
}
function arcPath(r: number, v0: number, v1: number) {
  return `M${P(at(r, v0))} A${r},${r} 0 0 1 ${P(at(r, v1))}`;
}
const N_TILES = 40;
const TILES = Array.from({ length: N_TILES }, (_, i) => {
  const v0 = i / N_TILES + 0.0035;
  const v1 = (i + 1) / N_TILES - 0.0035;
  return { v: (v0 + v1) / 2, d: sector(R_IN, R_OUT, v0, v1), sure: (v0 + v1) / 2 > TH };
});

const SMALL_HOME = { x: 720, y: 437, s: 1 };
const BIG_HOME = { x: 150, base: 470, s: 1 };
const SLOT: Pt = { x: 720, y: 316 };

// the ramp from the dial to BIG; the switch sits where it leaves the laptop
const R0: Pt = { x: 520, y: 214 };
const RC: Pt = { x: 384, y: 148 };
const R1: Pt = { x: 236, y: 236 };
const SW_T = 0.7;
const SW = quad(R0, RC, R1, SW_T);
const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const RAMP_IN = { a: R0, c: lerpPt(R0, RC, SW_T), b: SW };
const RAMP_OUT = { a: SW, c: lerpPt(RC, R1, SW_T), b: R1 };
const qd = (q: { a: Pt; c: Pt; b: Pt }, dx = 0, dy = 0) => `M${q.a.x + dx},${q.a.y + dy} Q${q.c.x + dx},${q.c.y + dy} ${q.b.x + dx},${q.b.y + dy}`;

const LAPTOP = { x0: 400, y0: 100, x1: 1225, y1: 500 };

// stepping stones for the subgoal (line 2)
const STONES: Pt[] = [
  { x: 690, y: 455 },
  { x: 840, y: 405 },
  { x: 990, y: 355 },
  { x: 1140, y: 305 },
];
const HOP_S = 0.8;
const onStone = (k: number) => ({ x: STONES[k].x, y: STONES[k].y - 55 * HOP_S });
const SMALL_START = { x: 530, y: 452 };

// cost tab (line 4)
const TAB = { x: 1150, w: 58, base: 470, seg: 52, gap: 6 };
const COSTS = [
  { name: 'first try: always paid', color: C.small },
  { name: 'input', color: '#a5b4fc' },
  { name: 'network', color: '#818cf8' },
  { name: 'compute', color: C.big },
  { name: 'look again', color: '#4f46e5' },
];

// menu buttons (line 1): an example menu
const MENU = ['click', 'type', 'scroll', 'go back'];

// calibration (line 7): an example
const DOTS = Array.from({ length: 10 }, (_, i) => ({ x: 1020 + (i % 5) * 38, y: 340 + Math.floor(i / 5) * 38, right: i < 7 }));

// ---------------------------------------------------------------- timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const n = (name: string, init = 0) => tl.channel<number>(name, init);
  const go = (c: ChannelRef<number>, v: number, t: number, dur = 0.6, e = ease.enter) => tl.tween(c, v, { at: t, dur, ease: e });
  const on = voice.on;
  const after = voice.after;

  const life = n('life');
  go(life, voice.duration, 0, voice.duration, ease.linear);

  const intro = n('intro');
  go(intro, 1, 0, 0.5);

  // dial
  const needle = n('needle', 0.04);
  const dialS = n('dialS', 1);
  const zoneNot = n('zoneNot');
  const zoneSure = n('zoneSure');
  const smallPos = tl.channel('smallPos', SMALL_HOME);
  const smallGlow = n('smallGlow');
  const bigPos = tl.channel('bigPos', BIG_HOME);
  const bigGlow = n('bigGlow');
  const bigDim = n('bigDim');
  const bigHeat = n('bigHeat');
  const laptop = n('laptop');
  const laptopLabelOut = n('laptopLabelOut');
  go(laptopLabelOut, 1, voice.at(4), 0.5);
  const localZoom = n('localZoom');

  // line 0 ------------------------------------------------------------
  go(bigGlow, 0.8, on(0, 'large'), 0.4);
  go(bigGlow, 0, on(0, 'and'), 0.5);
  go(smallGlow, 0.8, on(0, 'small'), 0.4);
  go(smallGlow, 0, on(0, 'different'), 0.6);

  // card A: read by BIG
  const cardA = n('cardA');
  const cardAo = n('cardAo', 1);
  go(cardA, 1, on(0, 'help') - 0.15, 1.0, ease.move);
  go(cardAo, 0, on(0, 'task') + 0.1, 0.35);
  go(bigGlow, 0.9, on(0, 'interpret'), 0.4);
  const jobInterpret = n('jobInterpret');
  go(jobInterpret, 1, on(0, 'interpret'), 0.5);
  // three examples slide from BIG down to SMALL
  const teach = n('teach');
  go(teach, 1, on(0, 'teach'), 1.8, ease.linear);
  const jobTeach = n('jobTeach');
  go(jobTeach, 1, on(0, 'teach'), 0.5);
  go(bigGlow, 0.3, on(0, 'teach'), 0.5);
  go(smallGlow, 0.5, on(0, 'examples'), 0.4);
  go(smallGlow, 0, on(0, 'or'), 0.5);
  // card B: a hard case goes up
  const cardB = n('cardB');
  const cardBu = n('cardBu');
  const cardBo = n('cardBo', 1);
  go(cardB, 1, on(0, 'handle') - 0.5, 0.55, ease.move);
  go(needle, 0.17, on(0, 'difficult') - 0.1, 0.7, ease.move);
  go(zoneNot, 1, on(0, 'difficult'), 0.5);
  go(cardBu, 1, on(0, 'difficult') + 0.2, 0.4);
  go(cardB, 3, on(0, 'situations') - 0.2, 1.0, ease.move);
  go(cardBo, 0, on(0, 'situations') + 0.65, 0.25);
  go(bigGlow, 0.9, on(0, 'situations') + 0.4, 0.4);
  const jobHard = n('jobHard');
  go(jobHard, 1, on(0, 'handle'), 0.5);
  const jobsOut = voice.at(1) - 0.5;
  go(jobInterpret, 0, jobsOut, 0.5);
  go(jobTeach, 0, jobsOut, 0.5);
  go(jobHard, 0, jobsOut, 0.5);
  go(bigGlow, 0, jobsOut, 0.6);
  go(needle, 0.04, voice.at(1) - 0.3, 0.8, ease.move);

  // line 1 ------------------------------------------------------------
  go(bigDim, 1, voice.at(1), 0.7);
  go(smallGlow, 0.7, on(1, 'small'), 0.5);
  go(laptop, 1, on(1, 'local'), 0.8, ease.move);
  // card C: familiar, recognized, kept
  const cardC = n('cardC');
  const cardCok = n('cardCok');
  go(cardC, 1, on(1, 'recognize') - 0.5, 0.6, ease.move);
  go(needle, 0.86, on(1, 'familiar') - 0.1, 0.8, ease.move);
  go(zoneSure, 1, on(1, 'familiar'), 0.5);
  go(cardCok, 1, on(1, 'decisions'), 0.35);
  go(cardC, 2, on(1, 'cheaply'), 0.6, ease.move);
  const cheap = n('cheap');
  go(cheap, 1, on(1, 'cheaply'), 0.5, ease.pop);
  go(cheap, 0, voice.at(2) + 0.2, 0.4);
  // card D: the current context
  const cardD = n('cardD');
  go(cardD, 1, on(1, 'current') - 0.3, 0.7, ease.move);
  const ctxLabel = n('ctxLabel');
  go(ctxLabel, 1, on(1, 'context'), 0.4);
  go(zoneNot, 0, on(1, 'current') - 0.2, 0.4);
  go(zoneSure, 0, on(1, 'current') - 0.2, 0.4);
  go(zoneNot, 1, on(3, 'lacks'), 0.5);
  go(zoneSure, 1, on(3, 'lacks'), 0.5);
  go(zoneNot, 0, voice.at(6), 0.5);
  go(zoneSure, 0, voice.at(6), 0.5);
  // the menu pops out of SMALL
  const menu = n('menu');
  go(menu, 1, on(1, 'supported') - 0.1, 0.9, ease.linear);
  const menuOut = n('menuOut');
  go(menuOut, 1, on(2, 'longer'), 0.5);
  go(ctxLabel, 0, on(2, 'longer'), 0.4);
  go(cardD, 2, on(2, 'longer'), 0.8, ease.move);
  go(smallGlow, 0, voice.at(2), 0.5);

  // line 2 ------------------------------------------------------------
  go(dialS, 0, on(2, 'longer'), 0.9, ease.move);
  tl.tween(smallPos, { x: SMALL_START.x, y: SMALL_START.y, s: HOP_S }, { at: on(2, 'task') + 0.2, dur: 0.9, ease: ease.move });
  const stones = n('stones');
  go(stones, 1, on(2, 'task') + 0.4, 0.8);
  go(bigDim, 0, on(2, 'larger'), 0.5);
  go(bigGlow, 0.9, on(2, 'propose') - 0.2, 0.4);
  const flag = n('flag');
  go(flag, 1, on(2, 'propose'), 0.9, ease.move);
  go(bigGlow, 0, on(2, 'subgoal') + 0.6, 0.6);
  const flagLabel = n('flagLabel');
  go(flagLabel, 1, on(2, 'subgoal') - 0.1, 0.5);
  const smallLabel = n('smallLabel');
  go(smallLabel, 1, on(2, 'smaller'), 0.5);
  const hop = n('hop');
  const hopAt = [on(2, 'choose'), on(2, 'checked'), on(2, 'toward'), on(2, 'subgoal#2')];
  hopAt.forEach((t, k) => go(hop, k + 1, t, 0.5, ease.move));
  const stonesOut = voice.at(3) + 0.2;
  go(stones, 0, stonesOut, 0.6);
  go(flagLabel, 0, stonesOut, 0.4);
  go(smallLabel, 0, stonesOut, 0.4);
  go(flag, 0, stonesOut, 0.6);
  tl.tween(smallPos, SMALL_HOME, { at: voice.at(3) + 0.05, dur: 0.9, ease: ease.move });
  go(dialS, 1, voice.at(3) + 0.15, 0.9, ease.move);
  go(needle, 0.62, voice.at(3), 0.4);

  // line 3 ------------------------------------------------------------
  const cardE = n('cardE');
  const cardEu = n('cardEu');
  const cardEo = n('cardEo', 1);
  go(cardE, 1, on(3, 'fast') - 0.2, 0.7, ease.move);
  go(needle, 0.16, on(3, 'lacks'), 0.8, ease.move);
  go(cardEu, 1, on(3, 'support'), 0.4);
  const abstain = n('abstain');
  go(abstain, 1, on(3, 'abstains'), 0.5);
  const sw = n('sw'); // switch visible
  const swOn = n('swOn');
  go(sw, 1, on(3, 'explicitly') - 0.1, 0.5, ease.pop);
  go(swOn, 1, on(3, 'enabled'), 0.4, ease.move);
  const ramp = n('ramp');
  go(ramp, 1, on(3, 'hybrid'), 0.8, ease.draw);
  go(cardE, 3, on(3, 'ask') - 0.1, 1.3, ease.move);
  go(cardEo, 0, on(3, 'help') + 0.1, 0.3);
  go(bigGlow, 0.9, on(3, 'model'), 0.4);
  go(bigGlow, 0, voice.end(3) + 0.3, 0.5);
  go(abstain, 0, voice.end(3) + 0.4, 0.5);

  // line 4 ------------------------------------------------------------
  const cardG = n('cardG');
  const cardGo = n('cardGo');
  go(cardGo, 1, voice.at(4), 0.4, ease.pop);
  const cost = n('cost'); // how many segments shown (0..5)
  go(cost, 1, on(4, 'cost'), 0.5, ease.pop);
  go(cardG, 1, on(4, 'input'), 0.6, ease.move);
  go(cost, 2, on(4, 'input'), 0.5, ease.pop);
  go(cardG, 2, on(4, 'network'), 1.0, ease.move);
  go(cost, 3, on(4, 'network'), 0.5, ease.pop);
  go(cost, 4, on(4, 'computation') - 0.6, 0.5, ease.pop);
  go(bigHeat, 1, on(4, 'model'), 0.5);
  go(bigGlow, 1, on(4, 'model'), 0.5);
  go(cardG, 3, on(4, 'model'), 0.5, ease.move);
  go(bigHeat, 0, on(4, 'another'), 0.6);
  go(bigGlow, 0, on(4, 'another'), 0.6);
  go(cardG, 5, on(4, 'another'), 1.3, ease.move);
  go(cost, 5, on(4, 'another'), 0.5, ease.pop);
  const merge = n('merge');
  go(merge, 1, on(4, 'include'), 0.8, ease.move);
  const tabOut = n('tabOut');
  go(tabOut, 1, voice.at(5) + 0.4, 0.5);

  // line 5 ------------------------------------------------------------
  go(swOn, 0, on(5, 'local'), 0.5, ease.move);
  const cut = n('cut');
  go(cut, 1, on(5, 'local'), 0.8, ease.move);
  const person = n('person');
  go(person, 1, on(5, 'stopping') - 0.1, 0.5);
  const bubble = n('bubble');
  go(bubble, 1, on(5, 'asking'), 0.5, ease.pop);
  const tryArrow = n('tryArrow');
  go(tryArrow, 1, on(5, 'quietly'), 0.9, ease.draw);
  const block = n('block');
  go(block, 1, on(5, 'remote'), 0.4, ease.pop);
  go(tryArrow, 0.82, on(5, 'remote') + 0.1, 0.4, ease.move);
  const l5out = voice.at(6) + 0.3;
  go(person, 0, l5out, 0.5);
  go(bubble, 0, l5out, 0.4);
  go(block, 0, l5out + 0.3, 0.4);
  go(tryArrow, 0, l5out, 0.4);
  go(ramp, 0, l5out, 0.6);
  go(sw, 0, l5out, 0.5);
  go(cardGo, 0, l5out, 0.5);

  // line 6 ------------------------------------------------------------
  go(localZoom, 1, voice.at(6) + 0.1, 1.1, ease.move);
  tl.tween(bigPos, { x: 330, base: 486, s: 1.25 }, { at: voice.at(6) + 0.2, dur: 1.2, ease: ease.move });
  const plate = n('plate');
  go(plate, 1, on(6, 'G'), 0.8, ease.move);
  const params = n('params');
  go(params, 1, on(6, 'flash') - 0.05, 1.2, ease.move);
  const gloss = n('gloss');
  go(gloss, 1, on(6, 'flash') + 0.6, 0.5);
  const pinHead = n('pinHead');
  go(pinHead, 1, on(6, 'pin'), 0.5);
  const pins = ['provider', 'served', 'settings', 'interfaces'].map((w, i) => {
    const c = n(`pin${i}`);
    go(c, 1, on(6, w), 0.45, ease.pop);
    return c;
  });
  const l6out = voice.at(7) + 0.15;
  [plate, params, gloss, pinHead, ...pins].forEach((c) => go(c, 0, l6out, 0.5));
  go(localZoom, 0, l6out + 0.1, 1.0, ease.move);
  tl.tween(bigPos, BIG_HOME, { at: l6out, dur: 1.1, ease: ease.move });

  // line 7 ------------------------------------------------------------
  const cardF = n('cardF');
  go(cardF, 1, on(7, 'small') - 0.2, 0.7, ease.move);
  go(needle, 0.9, on(7, 'abstains'), 0.8, ease.move);
  const says = n('says');
  go(says, 1, on(7, 'its'), 0.5);
  const tag7 = n('tag7');
  go(tag7, 1, on(7, 'its'), 0.4);
  const dots = n('dots');
  go(dots, 1, on(7, 'help'), 0.9, ease.linear);
  const gap = n('gap');
  go(gap, 1, on(7, 'calibrated'), 0.6);
  const seventy = n('seventy');
  go(seventy, 1, on(7, '70') - 0.05, 0.5);
  const often = n('often');
  go(often, 1, on(7, 'modern'), 0.5);
  const drawer = n('drawer');
  go(drawer, 1, on(7, 'fix'), 0.8, ease.move);
  go(needle, 0.7, on(7, 'tuned'), 1.3, ease.move);
  go(often, 0, on(7, 'tuned'), 0.4);
  const fixed = n('fixed');
  go(fixed, 1, on(7, 'data') + 0.1, 0.5);

  return {
    tl,
    life,
    intro,
    needle,
    dialS,
    zoneNot,
    zoneSure,
    smallPos,
    smallGlow,
    bigPos,
    bigGlow,
    bigDim,
    bigHeat,
    laptop,
    laptopLabelOut,
    localZoom,
    cardA,
    cardAo,
    jobInterpret,
    teach,
    jobTeach,
    cardB,
    cardBu,
    cardBo,
    jobHard,
    cardC,
    cardCok,
    cheap,
    cardD,
    ctxLabel,
    menu,
    menuOut,
    stones,
    flag,
    flagLabel,
    smallLabel,
    hop,
    cardE,
    cardEu,
    cardEo,
    abstain,
    sw,
    swOn,
    ramp,
    cardG,
    cardGo,
    cost,
    merge,
    tabOut,
    cut,
    person,
    bubble,
    tryArrow,
    block,
    plate,
    params,
    gloss,
    pinHead,
    pins,
    cardF,
    says,
    tag7,
    dots,
    gap,
    seventy,
    often,
    drawer,
    fixed,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------- routes
const OFF_R: Leg = { x: 1330, y: SLOT.y, s: 1 };
const A_ROUTE: Leg[] = [
  { x: 1330, y: 200, s: 1 },
  { x: 236, y: 230, s: 0.45, cx: 760, cy: 20 },
];
const B_ROUTE: Leg[] = [OFF_R, { ...SLOT, s: 1 }, { x: R0.x, y: R0.y, s: 0.85 }, { x: R1.x, y: R1.y, s: 0.4, cx: RC.x, cy: RC.y }];
const C_ROUTE: Leg[] = [OFF_R, { ...SLOT, s: 1 }, { x: SMALL_HOME.x, y: SMALL_HOME.y, s: 0.25 }];
const D_ROUTE: Leg[] = [OFF_R, { ...SLOT, s: 1 }, { x: SMALL_HOME.x, y: SMALL_HOME.y, s: 0.2 }];
const E_ROUTE = B_ROUTE;
const G_ROUTE: Leg[] = [
  { ...SLOT, s: 1 },
  { x: R0.x, y: R0.y, s: 0.85 },
  { x: R1.x, y: R1.y, s: 0.5, cx: RC.x, cy: RC.y },
  { x: 150, y: 260, s: 0.5 },
  { x: R1.x, y: R1.y, s: 0.5 },
  { ...SLOT, s: 1, cx: 420, cy: 200 },
];
const TEACH_FROM: Pt = { x: 236, y: 410 };
const TEACH_C: Pt = { x: 430, y: 500 };
const TEACH_TO: Pt = { x: 640, y: 440 };

// ---------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const life = g(scene.life);
  const intro = g(scene.intro);
  const needle = g(scene.needle);
  const dialS = g(scene.dialS);
  const sp = g(scene.smallPos);
  const bp = g(scene.bigPos);
  const zoom = g(scene.localZoom);
  const laptop = g(scene.laptop);

  // the local group (laptop, dial, SMALL) shrinks to the corner in line 6
  const k = lerp(1, 0.38, zoom);
  const ax = 1225;
  const ay = 500;
  const localT = `translate(${ax},${ay}) scale(${k}) translate(${-ax},${-ay})`;

  const glint = (life * 0.09) % 1.6 - 0.3;

  // needle wobble: a hair of life, never enough to change a reading
  const nv = needle + 0.003 * Math.sin(life * 2.1);
  const tip = at(R_IN - 14, nv);

  const zoneNot = g(scene.zoneNot);
  const zoneSure = g(scene.zoneSure);

  // calibration overlay values
  const says = g(scene.says);
  const gap = g(scene.gap);
  const seventy = g(scene.seventy);
  const fixed = g(scene.fixed);
  const readNum = Math.round(needle * 100);

  // cost tab
  const cost = g(scene.cost);
  const merge = g(scene.merge);
  const tabO = 1 - g(scene.tabOut);

  // switch & ramp
  const swO = g(scene.sw);
  const swOn = g(scene.swOn);
  const ramp = g(scene.ramp);
  const cut = g(scene.cut);

  const hop = g(scene.hop);
  const stones = g(scene.stones);

  // SMALL position while hopping
  let small = { x: sp.x, y: sp.y, s: sp.s };
  if (hop > 0) {
    const kk = Math.min(3, Math.floor(hop));
    const u = hop - kk;
    const from = kk === 0 ? SMALL_START : onStone(kk - 1);
    const to = onStone(Math.min(3, kk));
    const t = hop >= 4 ? 1 : u;
    const a = hop >= 4 ? onStone(3) : from;
    const b = hop >= 4 ? onStone(3) : to;
    small = { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - 48 * Math.sin(Math.PI * t), s: HOP_S };
    // returning home after line 2
    const back = span(s.t, voice.at(3) + 0.05, voice.at(3) + 0.95);
    if (back > 0) {
      const e = ease.move(back);
      small = { x: lerp(onStone(3).x, SMALL_HOME.x, e), y: lerp(onStone(3).y, SMALL_HOME.y, e), s: lerp(HOP_S, 1, e) };
    }
  }

  // dial placement: full size at the hub, or folded into SMALL's face dial
  const mini = { x: small.x - 46 * small.s, y: small.y + 14 * small.s };
  const dk = lerp((28 / R_OUT) * small.s, 1, dialS);
  const dx = lerp(mini.x, HUB.x, dialS);
  const dy = lerp(mini.y, HUB.y, dialS);
  const dialO = clamp(dialS * 3);

  const cardAt = (legs: Leg[], p: number) => route(legs, p);
  const bob = 2.5 * Math.sin(life * 2.4);

  return (
    <g>
      {/* ---------------- BIG */}
      <BigModel
        id={ID}
        x={bp.x}
        base={bp.base}
        s={bp.s}
        o={intro}
        glow={g(scene.bigGlow)}
        dim={g(scene.bigDim)}
        heat={g(scene.bigHeat)}
        lit={g(scene.params)}
        life={life}
      />

      {/* line 0: BIG's three jobs */}
      <Label x={255} y={300} anchor="start" color={C.bigHi} o={g(scene.jobInterpret)}>
        interpret
      </Label>
      <Label x={255} y={342} anchor="start" color={C.bigHi} o={g(scene.jobTeach)}>
        teach
      </Label>
      <Label x={255} y={384} anchor="start" color={C.unsure} o={g(scene.jobHard)}>
        hard cases
      </Label>

      {/* line 6: the name, the parameter count, what is still to pin */}
      <Line6 s={s} bp={bp} />

      {/* ---------------- ramp and switch (between the laptop and BIG) */}
      <Ramp ramp={ramp} cut={cut} life={life} tryArrow={g(scene.tryArrow)} block={g(scene.block)} />
      <Switch o={swO} on={swOn} byChoiceOut={g(scene.laptopLabelOut)} />

      {/* ---------------- the local group */}
      <g transform={localT}>
        {/* laptop: your own machine */}
        {laptop > 0.004 && (
          <g opacity={laptop}>
            <rect x={LAPTOP.x0} y={LAPTOP.y0} width={LAPTOP.x1 - LAPTOP.x0} height={LAPTOP.y1 - LAPTOP.y0} rx={28} fill="#0f172a" fillOpacity={0.45} stroke="#94a3b8" strokeOpacity={0.55} strokeWidth={7} />
            <path d={`M${LAPTOP.x0 - 30},${LAPTOP.y1 + 6} H${LAPTOP.x1 + 30} L${LAPTOP.x1 - 10},${LAPTOP.y1 + 24} H${LAPTOP.x0 + 10} Z`} fill="#64748b" opacity={0.6} />
            <Label x={LAPTOP.x1 - 14} y={84} anchor="end" color={C.smallHi} o={(1 - zoom) * (1 - g(scene.laptopLabelOut))}>
              local: on your own machine
            </Label>
          </g>
        )}

        {/* the dial */}
        {dialO > 0.004 && (
          <g transform={`translate(${dx},${dy}) scale(${dk})`} opacity={dialO * intro}>
            <defs>
              <path id={`${ID}-zone-not`} d={arcPath(158, 0.03, TH - 0.02)} />
              <path id={`${ID}-zone-sure`} d={arcPath(158, TH + 0.02, 0.97)} />
              <radialGradient id={`${ID}-dialbg`} cx="0.5" cy="1" r="1">
                <stop offset="0" stopColor="#1e293b" stopOpacity={0.9} />
                <stop offset="1" stopColor="#0f172a" stopOpacity={0.2} />
              </radialGradient>
            </defs>
            <path d={`M${-R_OUT - 16},0 A${R_OUT + 16},${R_OUT + 16} 0 0 1 ${R_OUT + 16},0 Z`} fill={`url(#${ID}-dialbg)`} />
            {TILES.map((t, i) => {
              const lit = clamp((nv - t.v) / 0.02 + 0.5);
              const base = t.sure ? C.ok : C.unsure;
              const shine = Math.max(0, 1 - Math.abs(t.v - glint) / 0.08) * 0.25;
              return <path key={i} d={t.d} fill={lit > 0.02 ? mix('#1e293b', base, 0.25 + 0.75 * lit) : '#1e293b'} opacity={0.85 + shine} stroke={base} strokeOpacity={0.25 + shine} strokeWidth={1.2} />;
            })}
            {/* red gap (line 7): from what is right to what it says */}
            {gap > 0.01 && needle > 0.705 && (
              <path d={sector(R_OUT + 8, R_OUT + 22, 0.7, Math.max(0.7, needle))} fill={C.bad} opacity={gap * (0.75 + 0.25 * Math.sin(life * 5))} />
            )}
            {/* threshold */}
            <path d={`M${P(at(R_IN - 16, TH))} L${P(at(R_OUT + 12, TH))}`} stroke="#f8fafc" strokeWidth={8} strokeLinecap="round" />
            {/* zone names along the inside of the band */}
            <text fontFamily={FONT} fontWeight={800} fontSize={26} letterSpacing={4} fill={C.unsure} opacity={zoneNot}>
              <textPath href={`#${ID}-zone-not`} startOffset="50%" textAnchor="middle">
                NOT SURE
              </textPath>
            </text>
            <text fontFamily={FONT} fontWeight={800} fontSize={26} letterSpacing={4} fill={C.ok} opacity={zoneSure}>
              <textPath href={`#${ID}-zone-sure`} startOffset="50%" textAnchor="middle">
                SURE
              </textPath>
            </text>
            {/* the "70" mark (line 7) */}
            {seventy > 0.01 && (
              <g opacity={seventy}>
                <path d={`M0,0 L${P(at(R_IN - 18, 0.7))}`} stroke={C.ok} strokeWidth={6} strokeDasharray="10 8" opacity={0.8 * (1 - fixed)} />
                <text x={at(R_OUT + 40, 0.7).x} y={at(R_OUT + 40, 0.7).y + 12} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={38} fill={C.ok}>
                  70
                </text>
              </g>
            )}
            {/* needle */}
            <path d={`M${P(at(14, nv - 0.5))} L${P(tip)} L${P(at(14, nv + 0.5))} Z`} fill="#f8fafc" />
            <circle r={24} fill="#0f172a" stroke={C.small} strokeWidth={6} />
          </g>
        )}

        {/* cards */}
        <TaskCard {...cardAt(C_ROUTE, g(scene.cardC))} y={cardAt(C_ROUTE, g(scene.cardC)).y + (g(scene.cardC) < 1.01 ? bob : 0)} o={g(scene.cardC) > 0 ? 1 - span(g(scene.cardC), 1.6, 2) : 0} ok={g(scene.cardCok)} />
        <TaskCard {...cardAt(D_ROUTE, g(scene.cardD))} o={g(scene.cardD) > 0 ? 1 - span(g(scene.cardD), 1.6, 2) : 0} page={1} />
        <Label x={SLOT.x} y={SLOT.y - 62} color={C.card} o={g(scene.ctxLabel)}>
          context
        </Label>
        {(() => {
          const p = g(scene.cardF);
          if (p <= 0) return null;
          const c = cardAt(C_ROUTE, p);
          return <TaskCard x={c.x} y={c.y + bob} s={c.s} />;
        })()}

        {/* menu: four buttons out of SMALL */}
        <Menu p={g(scene.menu)} out={g(scene.menuOut)} />
        <Label x={sp.x - 100} y={sp.y + 8} anchor="end" color={C.smallHi} o={g(scene.cheap)}>
          cheap
        </Label>

        {/* stepping stones and the flag */}
        <Stones stones={stones} hop={hop} flag={g(scene.flag)} flagLabel={g(scene.flagLabel)} smallLabel={g(scene.smallLabel)} />

        {/* line 3: abstain */}
        <g opacity={g(scene.abstain)}>
          <Label x={1095} y={214} size={34} weight={800} color={C.unsure} o={g(scene.abstain)}>
            abstain =
          </Label>
          <Label x={1095} y={258} o={g(scene.abstain)}>
            say “not sure”,
          </Label>
          <Label x={1095} y={298} o={g(scene.abstain)}>
            don't guess
          </Label>
        </g>

        {/* line 4: the cost tab */}
        <CostTab cost={cost} merge={merge} o={tabO} />

        {/* line 5: the person */}
        <Person o={g(scene.person)} bubble={g(scene.bubble)} />

        {/* line 7: what it says vs how often it is right */}
        {says > 0.01 && (
          <g opacity={says}>
            <Label x={985} y={226} anchor="start" size={28} color={C.ok} o={fixed}>
              after the fix
            </Label>
            <Label x={985} y={292} anchor="start" size={30} color={C.card}>
              says
            </Label>
            <Label x={1062} y={294} anchor="start" size={84} weight={800} color={needle > 0.72 ? C.bad : C.ok}>
              {readNum}
            </Label>
          </g>
        )}
        <ExampleTag x={985} y={178} o={g(scene.tag7)} />
        {(() => {
          const d = g(scene.dots);
          if (d <= 0.01) return null;
          return (
            <g>
              {DOTS.map((p, i) => {
                const u = clamp(d * 12 - i);
                if (u <= 0) return null;
                return p.right ? (
                  <circle key={i} cx={p.x} cy={p.y} r={14 * u} fill={C.ok} />
                ) : (
                  <circle key={i} cx={p.x} cy={p.y} r={12 * u} fill="none" stroke={C.bad} strokeWidth={4} />
                );
              })}
              <Label x={1096} y={436} color={C.text} size={30} o={clamp(d * 2 - 1)}>
                right 7 of 10
              </Label>
            </g>
          );
        })()}
        <Label x={812} y={82} size={32} color={C.bad} o={g(scene.often)}>
          neural networks often aren't
        </Label>
        <Label x={812} y={82} size={32} weight={800} color={C.ok} o={fixed}>
          scores must be calibrated
        </Label>

        {/* drawer of held-out data */}
        {g(scene.drawer) > 0.01 && (
          <g opacity={clamp(g(scene.drawer) * 3)}>
            <rect x={small.x - 85 - 230 * g(scene.drawer)} y={small.y - 4} width={230 * g(scene.drawer) + 20} height={48} rx={8} fill="#e2e8f0" />
            <rect x={small.x - 85 - 230 * g(scene.drawer) + 10} y={small.y + 16} width={22} height={8} rx={4} fill="#64748b" />
            <text x={small.x - 85 - 230 * g(scene.drawer) + 125} y={small.y + 29} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={25} fill="#0f172a" opacity={span(g(scene.drawer), 0.6, 1)}>
              held-out data
            </text>
          </g>
        )}

        {/* SMALL */}
        <SmallModel id={ID} x={small.x} y={small.y} s={small.s} o={intro} glow={g(scene.smallGlow)} dial={needle} dialO={1 - dialO} name={1 - zoom} />

        {/* line 0: examples sliding down */}
        {(() => {
          const t = g(scene.teach);
          if (t <= 0 || t >= 1) return null;
          return [0, 1, 2].map((i) => {
            const u = clamp(t * 1.8 - i * 0.4);
            if (u <= 0 || u >= 1) return null;
            const q = quad(TEACH_FROM, TEACH_C, TEACH_TO, ease.move(u));
            return <TaskCard key={i} x={q.x} y={q.y} s={0.55} o={Math.min(1, u * 6, (1 - u) * 6)} ok={1} />;
          });
        })()}

        {/* line 3: the unsure card */}
        {(() => {
          const p = g(scene.cardE);
          if (p <= 0) return null;
          const c = cardAt(E_ROUTE, p);
          return <TaskCard x={c.x} y={c.y + (p < 1.01 ? bob : 0)} s={c.s} o={g(scene.cardEo)} unsure={g(scene.cardEu)} />;
        })()}
      </g>

      {/* cards that leave the local group */}
      {(() => {
        const p = g(scene.cardA);
        if (p <= 0) return null;
        const c = cardAt(A_ROUTE, p);
        return <TaskCard x={c.x} y={c.y} s={c.s} o={g(scene.cardAo)} />;
      })()}
      {(() => {
        const p = g(scene.cardB);
        if (p <= 0) return null;
        const c = cardAt(B_ROUTE, p);
        return <TaskCard x={c.x} y={c.y + (p < 1.01 ? bob : 0)} s={c.s} o={g(scene.cardBo)} unsure={g(scene.cardBu)} />;
      })()}
      {(() => {
        const o = g(scene.cardGo);
        if (o <= 0.004) return null;
        const p = g(scene.cardG);
        const c = cardAt(G_ROUTE, p);
        const inBig = span(p, 2.6, 3) * (1 - span(p, 3, 3.5));
        return <TaskCard x={c.x} y={c.y + (p < 0.01 || p > 4.99 ? bob : 0)} s={c.s * (0.3 + 0.7 * o)} o={o * (1 - 0.7 * inBig)} unsure={1} />;
      })()}
    </g>
  );
}

function Ramp({ ramp, cut, life, tryArrow, block }: { ramp: number; cut: number; life: number; tryArrow: number; block: number }) {
  if (ramp <= 0.004) return null;
  const drop = 22 * cut;
  const flow = (life * 60) % 40;
  return (
    <g>
      <path d={qd(RAMP_IN)} fill="none" stroke={C.unsure} strokeOpacity={0.22} strokeWidth={26} strokeLinecap="round" pathLength={1} strokeDasharray={`${ramp} 1`} />
      <path d={qd(RAMP_IN)} fill="none" stroke="#e2e8f0" strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray={`${ramp} 1`} />
      <g opacity={1 - 0.55 * cut} transform={`translate(${-14 * cut},${drop}) rotate(${-8 * cut},${R1.x},${R1.y})`}>
        <path d={qd(RAMP_OUT)} fill="none" stroke={C.big} strokeOpacity={0.3} strokeWidth={26} strokeLinecap="round" pathLength={1} strokeDasharray={`${clamp(ramp * 2.5 - 1.5)} 1`} />
        <path d={qd(RAMP_OUT)} fill="none" stroke="#e2e8f0" strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray={`${clamp(ramp * 2.5 - 1.5)} 1`} />
        {cut < 0.5 && ramp > 0.99 && (
          <path d={qd(RAMP_OUT)} fill="none" stroke={C.bigHi} strokeWidth={4} strokeDasharray="6 34" strokeDashoffset={flow} strokeLinecap="round" opacity={0.8 * (1 - cut * 2)} />
        )}
      </g>
      {cut > 0.01 && <path d={`M${SW.x - 10},${SW.y - 24} L${SW.x + 4},${SW.y + 30}`} stroke={C.bad} strokeWidth={5} opacity={cut} strokeDasharray="8 6" />}
      {tryArrow > 0.01 &&
        (() => {
          // the part of the curve drawn so far (de Casteljau), dashed
          const a0: Pt = { x: SLOT.x - 40, y: SLOT.y - 40 };
          const c0: Pt = { x: 560, y: 70 };
          const b0: Pt = { x: SW.x + 26, y: SW.y - 46 };
          const t = clamp(tryArrow);
          const c1 = lerpPt(a0, c0, t);
          const e1 = quad(a0, c0, b0, t);
          return <path d={`M${a0.x},${a0.y} Q${c1.x},${c1.y} ${e1.x},${e1.y}`} fill="none" stroke={C.unsure} strokeWidth={7} strokeLinecap="round" strokeDasharray="14 12" opacity={0.95} />;
        })()}
      <CrossMark x={SW.x} y={SW.y - 50} s={0.6 + 0.4 * block} o={block} />
      <Label x={SW.x} y={110} color={C.bad} o={block}>
        no remote request
      </Label>
    </g>
  );
}

function Switch({ o, on, byChoiceOut }: { o: number; on: number; byChoiceOut: number }) {
  if (o <= 0.004) return null;
  const w = 104;
  const h = 50;
  const x = SW.x;
  const y = SW.y + 2;
  return (
    <g opacity={Math.min(1, o)}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={mix('#334155', C.ok, on)} stroke="#e2e8f0" strokeWidth={4} />
      <circle cx={x - w / 2 + h / 2 + (w - h) * on} cy={y} r={h / 2 - 6} fill="#f8fafc" />
      <text x={x + lerp(18, -18, on)} y={y + 8} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill={on > 0.5 ? '#052e1c' : '#e2e8f0'}>
        {on > 0.5 ? 'ON' : 'OFF'}
      </text>
      <Label x={x} y={y + 60} color={C.ok} o={on}>
        hybrid
      </Label>
      <Label x={x} y={y + 90} color={C.ok} o={on}>
        mode
      </Label>
      <Label x={x} y={y + 122} size={24} color={C.ok} o={on * (1 - byChoiceOut)} weight={500}>
        by choice
      </Label>
      <Label x={x} y={y + 60} size={26} color={C.smallHi} o={1 - on} weight={700}>
        local-only
      </Label>
      <Label x={x} y={y + 90} size={26} color={C.smallHi} o={1 - on} weight={700}>
        mode
      </Label>
    </g>
  );
}

function Menu({ p, out }: { p: number; out: number }) {
  if (p <= 0.004 || out >= 0.996) return null;
  return (
    <g opacity={1 - out}>
      {MENU.map((m, i) => {
        const u = ease.pop(clamp(p * 1.6 - i * 0.2));
        if (u <= 0) return null;
        const tx = 1090;
        const ty = 178 + i * 70;
        const x = lerp(SMALL_HOME.x, tx, u);
        const y = lerp(SMALL_HOME.y, ty, u);
        return (
          <g key={m} transform={`translate(${x},${y}) scale(${0.4 + 0.6 * clamp(u)})`}>
            <rect x={-100} y={-27} width={200} height={54} rx={27} fill="#3f0a17" stroke={C.small} strokeWidth={4} />
            <text y={10} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={28} fill={C.smallHi}>
              {m}
            </text>
          </g>
        );
      })}
      <ExampleTag x={1090} y={124} anchor="middle" text="an example menu" o={clamp(p * 3)} />
    </g>
  );
}

function Stones({ stones, hop, flag, flagLabel, smallLabel }: { stones: number; hop: number; flag: number; flagLabel: number; smallLabel: number }) {
  if (stones <= 0.004 && flag <= 0.004) return null;
  const s4 = STONES[3];
  // flag flies from BIG to the far stone
  const fq = quad({ x: 150, y: 120 }, { x: 640, y: -40 }, { x: s4.x, y: s4.y }, ease.move(clamp(flag)));
  const planted = flag > 0.98;
  return (
    <g>
      {STONES.map((st, i) => {
        const u = clamp(stones * 1.6 - i * 0.2);
        if (u <= 0) return null;
        const landed = clamp(hop - i - 0.85, 0, 0.15) / 0.15;
        return (
          <g key={i} opacity={u} transform={`translate(0,${(1 - u) * 20})`}>
            <ellipse cx={st.x} cy={st.y + 12} rx={64} ry={18} fill="#0b1220" />
            <rect x={st.x - 64} y={st.y} width={128} height={12} fill={mix('#475569', '#047857', landed)} />
            <ellipse cx={st.x} cy={st.y} rx={64} ry={18} fill={mix('#94a3b8', C.ok, landed)} />
            <CheckMark x={st.x + 64} y={st.y - 22} s={0.85 * landed} o={landed} />
          </g>
        );
      })}
      {flag > 0.004 && (
        <g opacity={Math.min(1, flag * 4)} transform={`translate(${fq.x},${fq.y})`}>
          <line x1={0} y1={0} x2={0} y2={-130} stroke="#e2e8f0" strokeWidth={5} strokeLinecap="round" />
          <path d="M0,-130 L-78,-108 L0,-84 Z" fill={C.big} />
          <path d="M0,-130 L-78,-108 L0,-84 Z" fill="none" stroke={C.bigHi} strokeWidth={2} />
          {planted && <circle cx={0} cy={0} r={8} fill={C.bigHi} />}
        </g>
      )}
      <Label x={s4.x - 100} y={s4.y - 140} anchor="end" size={34} weight={800} color={C.bigHi} o={flagLabel}>
        subgoal
      </Label>
      <Label x={s4.x - 100} y={s4.y - 104} anchor="end" o={flagLabel}>
        open the settings page
      </Label>
      <ExampleTag x={s4.x - 268} y={s4.y - 152} anchor="end" o={flagLabel} />
      <Label x={150} y={112} color={C.bigHi} o={flagLabel}>
        sets the flag
      </Label>
      <Label x={440} y={286} anchor="start" color={C.smallHi} o={smallLabel}>
        SMALL takes each step
      </Label>
    </g>
  );
}

function CostTab({ cost, merge, o }: { cost: number; merge: number; o: number }) {
  if (cost <= 0.004 || o <= 0.004) return null;
  const segs = COSTS.map((c, i) => {
    const u = clamp(cost - i);
    const gap = TAB.gap * (1 - merge);
    const y1 = TAB.base - i * (TAB.seg + gap);
    return { ...c, u, y0: y1 - TAB.seg * u, y1 };
  });
  const top = segs[4].u > 0 ? segs[4].y0 : TAB.base;
  return (
    <g opacity={o}>
      {segs.map((sg, i) =>
        sg.u > 0 ? (
          <g key={i}>
            <rect x={TAB.x} y={sg.y0} width={TAB.w} height={sg.y1 - sg.y0 + (merge > 0 ? 7 * merge : 0)} rx={6 * (1 - merge)} fill={mix(sg.color, '#e2e8f0', merge)} />
            <Label x={TAB.x - 16} y={(sg.y0 + sg.y1) / 2 + 10} anchor="end" size={i === 0 ? 26 : 28} color={i === 0 ? C.smallHi : C.bigHi} o={sg.u * (1 - merge)}>
              {sg.name}
            </Label>
          </g>
        ) : null,
      )}
      <Label x={TAB.x + TAB.w} y={top - 18} anchor="end" size={32} weight={800} color={C.card} o={merge}>
        all counted
      </Label>
      <ExampleTag x={TAB.x + TAB.w} y={128} anchor="end" text="a sketch, not measured" o={clamp(cost)} />
    </g>
  );
}

function Person({ o, bubble }: { o: number; bubble: number }) {
  if (o <= 0.004) return null;
  const px = 1140;
  const py = 300;
  return (
    <g>
      <g opacity={o}>
        <circle cx={px} cy={py - 52} r={30} fill="#e2e8f0" />
        <path d={`M${px - 58},${py + 70} Q${px - 58},${py - 10} ${px},${py - 12} Q${px + 58},${py - 10} ${px + 58},${py + 70} Z`} fill="#e2e8f0" />
        <Label x={px} y={py + 108} size={26} color={C.text}>
          the person
        </Label>
      </g>
      {bubble > 0.01 && (
        <g opacity={clamp(bubble)} transform={`translate(${960},${170}) scale(${0.6 + 0.4 * bubble})`}>
          <rect x={-130} y={-36} width={260} height={72} rx={20} fill="#f8fafc" />
          <path d="M-90,34 L-120,70 L-60,34 Z" fill="#f8fafc" />
          <text y={-4} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={26} fill="#0f172a">
            not sure:
          </text>
          <text y={26} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={26} fill="#0f172a">
            continue?
          </text>
        </g>
      )}
    </g>
  );
}

function Line6({ s, bp }: { s: SceneState; bp: { x: number; base: number; s: number } }) {
  const plate = s.get(scene.plate);
  const params = s.get(scene.params);
  const gloss = s.get(scene.gloss);
  const pinHead = s.get(scene.pinHead);
  const pins = scene.pins.map((c) => s.get(c));
  const names = ['provider', 'served model', 'settings', 'interfaces'];
  const top = bp.base - 330 * bp.s;
  const total = Math.round(320 * clamp(params));
  const active = Math.round(18 * clamp(params));
  return (
    <g>
      {plate > 0.004 && (
        <g opacity={clamp(plate * 2)}>
          <rect x={bp.x - 170 * plate} y={top + 112} width={340 * plate} height={66} rx={12} fill="#f8fafc" />
          <text x={bp.x} y={top + 157} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill={C.bigLo} opacity={span(plate, 0.6, 1)}>
            GLM-5.3-Flash
          </text>
        </g>
      )}
      {params > 0.004 && (
        <g opacity={clamp(params * 3)}>
          <Label x={540} y={262} anchor="start" size={84} weight={800} color={C.bigHi}>
            {`${total}B`}
          </Label>
          <Label x={546} y={302} anchor="start" size={28} color={C.bigHi}>
            in total
          </Label>
          <Label x={540} y={400} anchor="start" size={84} weight={800} color="#ffffff">
            {`${active}B`}
          </Label>
          <Label x={546} y={440} anchor="start" size={28} color="#ffffff">
            activated
          </Label>
        </g>
      )}
      <Label x={540} y={150} anchor="start" size={24} color={C.muted} weight={500} o={gloss}>
        parameter = one learned number
      </Label>
      <Label x={926} y={118} anchor="start" size={30} weight={800} color={C.unsure} o={pinHead}>
        still to pin
      </Label>
      {names.map((nm, i) => {
        const u = pins[i];
        if (u <= 0.004) return null;
        const y = 168 + i * 52;
        return (
          <g key={nm} opacity={clamp(u)}>
            <rect x={930} y={y - 19} width={36} height={36} rx={6} fill="none" stroke={C.unsure} strokeWidth={4} strokeDasharray="7 5" transform={`translate(${948},${y}) scale(${u}) translate(${-948},${-y})`} />
            <Label x={982} y={y + 10} anchor="start" size={30}>
              {nm}
            </Label>
          </g>
        );
      })}
    </g>
  );
}

export const vizScene = () => scene;
