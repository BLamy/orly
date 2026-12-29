// Speaking in Coordinates, chapter 1: a crosshair on the red car becomes rulers, amber coordinate chips,
// a blue box and finally one short row of tokens under the street picture.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_LIT,
  ANSWER,
  BOX_LIT,
  Bracket,
  BoxOutline,
  CHIP_H,
  Chip,
  CornerTick,
  Crosshair,
  DIM,
  INK,
  LILAC,
  Label,
  NONE_ANSWER,
  POINT,
  RED_BOX,
  SOFT,
  StreetPicture,
  TEAL_LIT,
  TINY,
  bump,
  chipWidth,
  clamp01,
  coordTok,
  gridRect,
  gx,
  gy,
  lerp,
  mono,
  rowLayout,
  smooth,
} from './cast';
import type { Frame, Tok } from './cast';

const voice = voiceTrack(recording);
const UID = 'groundingpi-speaking-in-coordinates-1';

// ── layout ─────────────────────────────────────────────────────────────────
const F: Frame = { x: 340, y: 84, w: 600, h: 360 };
const RB = gridRect(F, RED_BOX);
const PT = { x: gx(F, POINT[0]), y: gy(F, POINT[1]) };
const TOP_RULER = { y0: 56, y1: 80 };
const LEFT_RULER = { x0: 304, x1: 328 };
const PARK = { x: 165, y: 205 };
const LENS = { x: 165, y: 318 };
const SLOT_Y = 520;
const SLOT_X = [0, 1, 2, 3].map((i) => 640 + (i - 1.5) * 114);
const ROW1_Y = 490;
const ROW2_Y = 548;
const FINAL_Y = 520;
const ROW1 = rowLayout(ANSWER.slice(0, 3), 640, 8);
const ROW2 = rowLayout(ANSWER.slice(3), 640, 8);
const FINAL = rowLayout(ANSWER, 640, 6, 1, 2, 18);
const Y_ROW1 = rowLayout(NONE_ANSWER.slice(0, 3), 640, 8);
const Y_ROW2 = rowLayout(NONE_ANSWER.slice(3), 640, 8);
const YELLOW = '#ffe066';

// the vocabulary shelf: words and coordinate tokens on one strip
const SHELF: Tok[] = [];
const WORDS = ['the', 'red', 'car', 'image', 'left', 'of', 'a', 'road', 'blue', 'on'];
// words first, then coordinates: a list of what the model can write, not a sentence
for (const text of WORDS) SHELF.push({ kind: 'phrase', text });
for (let i = 0; i < 20; i++) SHELF.push(coordTok(i < 10 ? i : 990 + i - 10));
const SHELF_W: number[] = SHELF.map((t) => chipWidth(t, 0.92));
const SHELF_LEN = SHELF_W.reduce((a, b) => a + b + 10, 0);
const SHELF_X0 = 250;
const SHELF_X1 = 1030;

// rulers: one path per ruler, every tenth step, longer at 50s and at the 250/500/750 landmarks
function rulerPath(axis: 'x' | 'y', upto: number): string {
  let d = '';
  for (let v = 0; v <= 999 && v <= upto; v += 10) {
    const len = v % 250 === 0 ? 16 : v % 50 === 0 ? 10 : 5;
    if (axis === 'x') {
      const x = gx(F, v);
      d += `M${x.toFixed(2)} ${TOP_RULER.y1} L${x.toFixed(2)} ${TOP_RULER.y1 - len}`;
    } else {
      const y = gy(F, v);
      d += `M${LEFT_RULER.x1} ${y.toFixed(2)} L${LEFT_RULER.x1 - len} ${y.toFixed(2)}`;
    }
  }
  if (upto >= 999) {
    d += axis === 'x' ? `M${gx(F, 999)} ${TOP_RULER.y1} L${gx(F, 999)} ${TOP_RULER.y1 - 16}` : `M${LEFT_RULER.x1} ${gy(F, 999)} L${LEFT_RULER.x1 - 16} ${gy(F, 999)}`;
  }
  return d;
}
const TOP_FULL = rulerPath('x', 999);
const LEFT_FULL = rulerPath('y', 999);
// single steps, only seen when the camera leans in
const FINE = (() => {
  let d = '';
  for (let v = 560; v <= 700; v++) {
    const x = gx(F, v);
    const len = v % 10 === 0 ? 5 : 3;
    d += `M${x.toFixed(3)} ${TOP_RULER.y1} L${x.toFixed(3)} ${TOP_RULER.y1 - len}`;
  }
  return d;
})();

// the lean-in on the tiny box
const ZOOM: CameraState = { x: 708, y: 104, k: 5 };
const toScreen = (x: number, y: number, c: CameraState) => ({ x: 640 + (x - c.x) * c.k, y: 360 + (y - c.y) * c.k });

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const reveal = tl.channel('reveal', 0);
  const exLabel = tl.channel('exLabel', 0);
  const phIn = tl.channel('phIn', 0);
  const phTouch = tl.channel('phTouch', 0);
  const phRow = tl.channel('phRow', 0);
  const crossIn = tl.channel('crossIn', 0);
  const crossGo = tl.channel('crossGo', 0);
  const shelf = tl.channel('shelf', 0);
  const shelfLab = tl.channel('shelfLab', 0);
  const tokLab = tl.channel('tokLab', 0);
  const ruler = tl.channel('ruler', 0);
  const ticks = tl.channel('ticks', 0);
  const big1000 = tl.channel('big1000', 0);
  const lens = tl.channel('lens', 0);
  const pulse0 = tl.channel('pulse0', 0);
  const pulse9 = tl.channel('pulse9', 0);
  const ptSlots = tl.channel('ptSlots', 0);
  const guideX = tl.channel('guideX', 0);
  const guideY = tl.channel('guideY', 0);
  const dropX = tl.channel('dropX', 0);
  const dropY = tl.channel('dropY', 0);
  const ptOut = tl.channel('ptOut', 0);
  const split = tl.channel('split', 0);
  const tlGo = tl.channel('tlGo', 0);
  const brGo = tl.channel('brGo', 0);
  const boxSlots = tl.channel('boxSlots', 0);
  const drop = tl.channel('drop', [0, 0, 0, 0]);
  const boxDraw = tl.channel('boxDraw', 0);
  const boxGuides = tl.channel('boxGuides', 0);
  const lift = tl.channel('lift', 0);
  const oneTok = tl.channel('oneTok', 0);
  const places = tl.channel('places', 0);
  const bars = tl.channel('bars', 0);
  const barsOut = tl.channel('barsOut', 0);
  const barA = tl.channel('barA', 0);
  const barB = tl.channel('barB', 0);
  const slowTag = tl.channel('slowTag', 0);
  const travel = tl.channel('travel', 0);
  const markers = tl.channel('markers', [0, 0, 0, 0]);
  const markLab = tl.channel('markLab', 0);
  const redOut = tl.channel('redOut', 0);
  const yPh = tl.channel('yPh', 0);
  const yPhRow = tl.channel('yPhRow', 0);
  const scan = tl.channel('scan', 0);
  const noYellow = tl.channel('noYellow', 0);
  const yMarks = tl.channel('yMarks', 0);
  const yNone = tl.channel('yNone', 0);
  const yOut = tl.channel('yOut', 0);
  const tiny = tl.channel('tiny', 0);
  const step = tl.channel('step', 0);
  const edge = tl.channel('edge', 0);
  const sum = tl.channel('sum', 0);
  const gapTag = tl.channel('gapTag', 0);
  const tinyOut = tl.channel('tinyOut', 0);
  const rulerOut = tl.channel('rulerOut', 0);
  const rulerLabOut = tl.channel('rulerLabOut', 0);
  const merge = tl.channel('merge', 0);
  const measure = tl.channel('measure', 0);
  const finalLab = tl.channel('finalLab', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the picture, the phrase, the crosshair on the car
  tl.tween(reveal, 1, { at: 0, dur: 1.2, ease: ease.move });
  tl.tween(exLabel, 1, { at: 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(phIn, 1, { at: voice.on(0, 'the') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(crossIn, 1, { at: 1.1, dur: 0.5, ease: ease.enter });
  tl.tween(phTouch, 1, { at: voice.on(0, 'choosing'), dur: 1.05, ease: ease.move });
  tl.tween(crossGo, 1, { at: voice.on(0, 'place'), dur: 0.8, ease: ease.move });
  tl.tween(phTouch, 0, { at: voice.after(0, 'image') + 0.3, dur: 0.8, ease: ease.move });

  // 1 — one shelf of words and coordinate tokens
  tl.tween(shelf, 1, { at: voice.on(1, 'describes'), dur: 0.8, ease: ease.enter });
  tl.tween(shelfLab, 1, { at: voice.on(1, 'shared'), dur: 0.6, ease: ease.enter });
  tl.tween(tokLab, 1, { at: voice.on(1, 'tokens'), dur: 0.5, ease: ease.enter });
  tl.tween(shelf, 0, { at: 13.25, dur: 0.6, ease: ease.move });
  tl.tween(shelfLab, 0, { at: 13.25, dur: 0.4, ease: ease.move });
  tl.tween(tokLab, 0, { at: 13.25, dur: 0.4, ease: ease.move });

  // 2 — two rulers of one thousand positions
  tl.tween(ruler, 1, { at: voice.at(2), dur: 0.9, ease: ease.draw });
  tl.tween(ticks, 1, { at: voice.on(2, 'one thousand'), dur: 1.1, ease: ease.draw });
  tl.tween(big1000, 1, { at: voice.on(2, 'one thousand'), dur: 0.6, ease: ease.enter });
  tl.tween(lens, 1, { at: voice.on(2, 'positions'), dur: 0.7, ease: ease.enter });
  tl.tween(pulse0, 1, { at: voice.on(2, 'zero'), dur: 0.8, ease: ease.linear });
  tl.tween(pulse9, 1, { at: voice.on(2, 'nine'), dur: 1.0, ease: ease.linear });
  tl.tween(lens, 0, { at: voice.end(2) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(big1000, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });

  // 3 — a point: across, then down
  tl.tween(ptSlots, 1, { at: voice.on(3, 'two'), dur: 0.5, ease: ease.enter });
  tl.tween(guideX, 1, { at: voice.on(3, 'across'), dur: 0.45, ease: ease.draw });
  tl.tween(dropX, 1, { at: voice.on(3, 'across') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(guideY, 1, { at: voice.on(3, 'down') - 0.1, dur: 0.45, ease: ease.draw });
  tl.tween(dropY, 1, { at: voice.on(3, 'down') + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ptOut, 1, { at: voice.on(4, 'four') - 0.45, dur: 0.4, ease: ease.move });

  // 4 — a box: the crosshair splits into two corners
  tl.tween(split, 1, { at: voice.on(4, 'bounding'), dur: 0.7, ease: ease.move });
  tl.tween(boxSlots, 1, { at: voice.on(4, 'four'), dur: 0.5, ease: ease.enter });
  tl.tween(tlGo, 1, { at: voice.on(4, 'top-left'), dur: 0.65, ease: ease.move });
  tl.tween(drop, [1, 1, 0, 0], { at: voice.on(4, 'top-left') + 0.1, dur: 0.75, ease: ease.move });
  tl.tween(brGo, 1, { at: voice.on(4, 'bottom-right'), dur: 0.65, ease: ease.move });
  tl.tween(drop, [1, 1, 1, 1], { at: voice.on(4, 'bottom-right') + 0.1, dur: 0.75, ease: ease.move });
  tl.tween(boxGuides, 1, { at: voice.on(4, 'top-left'), dur: 0.5, ease: ease.draw });
  tl.tween(boxDraw, 1, { at: voice.on(4, 'corners') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(boxGuides, 0, { at: voice.at(5) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(boxSlots, 0, { at: voice.on(5, 'atomic'), dur: 0.5, ease: ease.move });
  tl.tween(rulerLabOut, 1, { at: voice.on(5, 'atomic'), dur: 0.5, ease: ease.move });

  // 5 — one chip is one token, one place; the paper's comparison
  tl.tween(lift, 1, { at: voice.on(5, 'atomic'), dur: 0.8, ease: ease.move });
  tl.tween(oneTok, 1, { at: voice.on(5, 'atomic') + 0.45, dur: 0.5, ease: ease.enter });
  tl.tween(oneTok, 0, { at: voice.on(5, 'one') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(lift, 0, { at: voice.on(5, 'one'), dur: 0.7, ease: ease.move });
  tl.tween(places, 1, { at: voice.on(5, 'place'), dur: 0.7, ease: ease.enter });
  // each number comes up as the voice says it
  tl.tween(bars, 1, { at: voice.on(5, "paper's") - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(barA, 1, { at: voice.on(5, 'reach') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(barB, 1, { at: voice.on(5, 'typed') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(slowTag, 1, { at: voice.on(5, 'quarter') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(places, 0, { at: voice.end(5) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(barsOut, 1, { at: voice.on(6, 'wrapped') - 0.3, dur: 0.5, ease: ease.move });

  // 6 — phrase and coordinates travel together, wrapped in markers
  tl.tween(phRow, 1, { at: voice.on(6, 'coordinates') + 0.45, dur: 0.8, ease: ease.move });
  tl.tween(travel, 1, { at: voice.on(6, 'coordinates'), dur: 0.9, ease: ease.move });
  const w0 = voice.on(6, 'wrapped');
  tl.tween(markers, [1, 0, 0, 0], { at: w0, dur: 0.4, ease: ease.pop });
  tl.tween(markers, [1, 1, 0, 0], { at: w0 + 0.4, dur: 0.4, ease: ease.pop });
  tl.tween(markers, [1, 1, 1, 0], { at: w0 + 0.85, dur: 0.4, ease: ease.pop });
  tl.tween(markers, [1, 1, 1, 1], { at: w0 + 1.3, dur: 0.4, ease: ease.pop });
  tl.tween(markLab, 1, { at: voice.on(6, 'markers'), dur: 0.5, ease: ease.enter });

  // 7 — the yellow car is absent: the same format, with None
  tl.tween(redOut, 1, { at: voice.at(7) + 0.05, dur: 0.6, ease: ease.move });
  tl.tween(yPh, 1, { at: voice.on(7, 'requested'), dur: 0.5, ease: ease.pop });
  tl.tween(scan, 1, { at: voice.on(7, 'target'), dur: 1.5, ease: ease.linear });
  tl.tween(noYellow, 1, { at: voice.after(7, 'absent'), dur: 0.5, ease: ease.enter });
  tl.tween(yMarks, 1, { at: voice.on(7, 'same format'), dur: 0.8, ease: ease.enter });
  tl.tween(yPhRow, 1, { at: voice.on(7, 'same format'), dur: 0.9, ease: ease.move });
  tl.tween(yNone, 1, { at: voice.on(7, 'none'), dur: 0.5, ease: ease.pop });

  // 8 — one step is a thousandth; a few steps move a tiny box a lot
  tl.tween(yOut, 1, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(markLab, 0, { at: voice.at(8), dur: 0.4, ease: ease.move });
  tl.tween(redOut, 0, { at: voice.at(8) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(cam, ZOOM, { at: voice.at(8) + 0.4, dur: 1.3, ease: ease.move });
  tl.tween(tiny, 1, { at: voice.on(8, 'step'), dur: 0.6, ease: ease.enter });
  tl.tween(step, 1, { at: voice.on(8, 'thousandth'), dur: 0.6, ease: ease.enter });
  tl.tween(edge, 1, { at: voice.on(8, 'few steps'), dur: 1.1, ease: ease.move });
  tl.tween(sum, 1, { at: voice.on(8, 'small'), dur: 0.6, ease: ease.enter });
  tl.tween(gapTag, 1, { at: voice.on(8, 'paper'), dur: 0.6, ease: ease.enter });

  // 9 — back to the whole picture; the answer becomes one short row
  tl.tween(cam, CAMERA_HOME, { at: voice.at(9), dur: 1.4, ease: ease.move });
  tl.tween(tinyOut, 1, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(rulerOut, 1, { at: voice.on(9, 'short') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(merge, 1, { at: voice.on(9, 'short'), dur: 1.0, ease: ease.move });
  tl.tween(measure, 1, { at: voice.on(9, 'structured'), dur: 0.9, ease: ease.draw });
  tl.tween(finalLab, 1, { at: voice.on(9, 'sequence'), dur: 0.6, ease: ease.enter });

  return {
    tl,
    cam,
    life,
    reveal,
    exLabel,
    phIn,
    phTouch,
    phRow,
    crossIn,
    crossGo,
    shelf,
    shelfLab,
    tokLab,
    ruler,
    ticks,
    big1000,
    lens,
    pulse0,
    pulse9,
    ptSlots,
    guideX,
    guideY,
    dropX,
    dropY,
    ptOut,
    split,
    tlGo,
    brGo,
    boxSlots,
    drop,
    boxDraw,
    boxGuides,
    lift,
    oneTok,
    places,
    bars,
    barsOut,
    barA,
    barB,
    slowTag,
    travel,
    markers,
    markLab,
    redOut,
    yPh,
    yPhRow,
    scan,
    noYellow,
    yMarks,
    yNone,
    yOut,
    tiny,
    step,
    edge,
    sum,
    gapTag,
    tinyOut,
    rulerOut,
    rulerLabOut,
    merge,
    measure,
    finalLab,
  };
}
const scene = buildScene();

/** arc from a to b, lifting on the way */
function arc(a: { x: number; y: number }, b: { x: number; y: number }, u: number, height = 50) {
  const e = smooth(u);
  return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) - height * bump(u) };
}

function DashedSlot({ x, y, w, opacity }: { x: number; y: number; w: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return <rect x={x - w / 2} y={y - CHIP_H / 2} width={w} height={CHIP_H} rx={CHIP_H / 2} fill="none" stroke={AMBER} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="7 6" opacity={opacity} />;
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const S = scene;
  const cam = s.get(S.cam);
  const life = v(S.life);
  const T = life * voice.duration;

  const rulerOut = v(S.rulerOut);
  const rulerA = v(S.ruler) * (1 - rulerOut);
  const ticks = v(S.ticks);
  const redOut = v(S.redOut);
  const redA = 1 - redOut;
  const merge = v(S.merge);
  const travel = v(S.travel);
  const boxDraw = v(S.boxDraw);
  const drop = s.get(S.drop);
  const markers = s.get(S.markers);
  const lift = v(S.lift);
  const edge = v(S.edge);
  const zoomA = clamp01((cam.k - 1.4) / 2.5);

  // the crosshair: wanders over the sky, then settles on the car's middle
  const wander = { x: gx(F, 760 + 90 * Math.sin(T * 0.9)), y: gy(F, 260 + 70 * Math.sin(T * 1.3 + 1)) };
  const crossGo = v(S.crossGo);
  const cross = { x: lerp(wander.x, PT.x, smooth(crossGo)), y: lerp(wander.y, PT.y, smooth(crossGo)) };
  const split = v(S.split);
  const crossA = v(S.crossIn) * (1 - smooth(split * 1.6));

  // the phrase chip
  const phTok = ANSWER[1];
  const touchPos = { x: RB.x - chipWidth(phTok) / 2 + 18, y: RB.y + RB.h * 0.35 };
  const phTouch = v(S.phTouch);
  let ph = arc(PARK, touchPos, phTouch, 30);
  const phRow = v(S.phRow);
  if (phRow > 0) ph = arc(ph, { x: ROW1[1], y: ROW1_Y }, phRow, 60);
  if (merge > 0) ph = { x: lerp(ph.x, FINAL[1], smooth(merge)), y: lerp(ph.y, FINAL_Y, smooth(merge)) };
  const phGlow = bump(phTouch) > 0.5 || phTouch > 0.95 ? clamp01(phTouch * 1.2) * (phRow > 0 ? 0 : 1) : 0;

  // coordinate chips of the box: slot → payload row → final row
  const coordPos = (i: number) => {
    const fromRuler = i % 2 === 0 ? { x: gx(F, RED_BOX[i]), y: (TOP_RULER.y0 + TOP_RULER.y1) / 2 } : { x: (LEFT_RULER.x0 + LEFT_RULER.x1) / 2, y: gy(F, RED_BOX[i]) };
    const slot = { x: SLOT_X[i], y: SLOT_Y };
    let p = arc(fromRuler, slot, drop[i], 40);
    const row = { x: ROW2[1 + i], y: ROW2_Y };
    p = { x: lerp(p.x, row.x, smooth(travel)), y: lerp(p.y, row.y, smooth(travel)) };
    p = { x: lerp(p.x, FINAL[4 + i], smooth(merge)), y: lerp(p.y, FINAL_Y, smooth(merge)) };
    return { ...p, scale: lerp(0.7, 1, smooth(drop[i])) };
  };
  const BIG = { x: 1110, y: 232 };

  const markerPos = (m: number) => {
    // m: 0 phrase start, 1 phrase end, 2 box start, 3 box end
    const idx = [0, 2, 3, 8][m];
    const row = m < 2 ? { x: ROW1[m === 0 ? 0 : 2], y: ROW1_Y } : { x: ROW2[m === 2 ? 0 : 5], y: ROW2_Y };
    return { x: lerp(row.x, FINAL[idx], smooth(merge)), y: lerp(row.y, FINAL_Y, smooth(merge)) };
  };

  // the tiny box
  const tinyA = v(S.tiny) * (1 - v(S.tinyOut));
  const tinyX2 = lerp(TINY[2], 625, smooth(edge));
  const tinyRect = gridRect(F, [TINY[0], TINY[1], tinyX2, TINY[3]]);

  // the yellow search
  const scan = v(S.scan);
  const scanA = bump(scan) > 0 ? Math.min(1, bump(scan) * 3) : 0;
  const scanX = lerp(F.x + 20, F.x + F.w - 20, scan);
  const yOut = v(S.yOut);
  const yA = 1 - yOut;

  const point1 = arc({ x: PT.x, y: (TOP_RULER.y0 + TOP_RULER.y1) / 2 }, { x: SLOT_X[0], y: SLOT_Y }, v(S.dropX), 40);
  const point2 = arc({ x: (LEFT_RULER.x0 + LEFT_RULER.x1) / 2, y: PT.y }, { x: SLOT_X[1], y: SLOT_Y }, v(S.dropY), 40);
  const ptA = 1 - v(S.ptOut);

  // corners
  const tlGo = v(S.tlGo);
  const brGo = v(S.brGo);
  const sp = smooth(split) * 16;
  const cTL = { x: lerp(PT.x - sp, RB.x, smooth(tlGo)), y: lerp(PT.y - sp, RB.y, smooth(tlGo)) };
  const cBR = { x: lerp(PT.x + sp, RB.x + RB.w, smooth(brGo)), y: lerp(PT.y + sp, RB.y + RB.h, smooth(brGo)) };
  const cornerA = clamp01(split * 2) * (1 - clamp01(boxDraw * 1.5));
  const boxA = (1 - redOut) * (boxDraw > 0 ? 1 : 0) * (1 - zoomA);

  const lens = v(S.lens);
  const p0 = v(S.pulse0);
  const p9 = v(S.pulse9);
  const bigA = v(S.big1000);
  const bars = v(S.bars) * (1 - v(S.barsOut));
  const growA = smooth(v(S.barA));
  const growB = smooth(v(S.barB));
  const places = v(S.places);

  const shelf = v(S.shelf);
  const shelfOff = (T * 42) % SHELF_LEN;

  const scr = (x: number, y: number) => toScreen(x, y, cam);

  return (
    <g>
      <Camera {...cam}>
        <StreetPicture uid={UID} f={F} reveal={v(S.reveal)} light={life * 6} />

        {/* rulers */}
        {rulerA > 0.001 && (
          <g opacity={rulerA}>
            <rect x={F.x} y={TOP_RULER.y0} width={F.w * v(S.ruler)} height={TOP_RULER.y1 - TOP_RULER.y0} rx={4} fill="#1a2336" stroke="#4d5f80" strokeWidth={1} />
            <rect x={LEFT_RULER.x0} y={F.y} width={LEFT_RULER.x1 - LEFT_RULER.x0} height={F.h * v(S.ruler)} rx={4} fill="#1a2336" stroke="#4d5f80" strokeWidth={1} />
            <path d={ticks >= 1 ? TOP_FULL : rulerPath('x', ticks * 999)} stroke={SOFT} strokeWidth={1.3} opacity={0.85} />
            <path d={ticks >= 1 ? LEFT_FULL : rulerPath('y', ticks * 999)} stroke={SOFT} strokeWidth={1.3} opacity={0.85} />
            {zoomA > 0.01 && <path d={FINE} stroke="#ffffff" strokeWidth={0.17} opacity={zoomA} />}
            {v(S.step) > 0.01 && (
              <rect x={gx(F, 600)} y={TOP_RULER.y1 - 4} width={gx(F, 601) - gx(F, 600)} height={4} fill={AMBER} opacity={v(S.step) * (1 - v(S.tinyOut))} />
            )}
          </g>
        )}

        {/* the crosshair, and its two corners */}
        <Crosshair x={cross.x} y={cross.y} opacity={crossA} spin={T * 30} />
        {v(S.guideX) > 0 && ptA > 0 && (
          <line x1={PT.x} y1={PT.y - 20} x2={PT.x} y2={lerp(PT.y - 20, TOP_RULER.y1, v(S.guideX))} stroke={AMBER} strokeWidth={2.5} strokeDasharray="6 6" opacity={ptA} />
        )}
        {v(S.guideY) > 0 && ptA > 0 && (
          <line x1={PT.x - 20} y1={PT.y} x2={lerp(PT.x - 20, LEFT_RULER.x1, v(S.guideY))} y2={PT.y} stroke={AMBER} strokeWidth={2.5} strokeDasharray="6 6" opacity={ptA} />
        )}
        <CornerTick x={cTL.x} y={cTL.y} sx={1} sy={1} opacity={cornerA} />
        <CornerTick x={cBR.x} y={cBR.y} sx={-1} sy={-1} opacity={cornerA} />
        {v(S.boxGuides) > 0.001 && (
          <g opacity={v(S.boxGuides) > 0 ? Math.min(1, v(S.boxGuides) * 1.2) : 0} stroke={AMBER} strokeWidth={2} strokeDasharray="6 6">
            {tlGo > 0.9 && (
              <>
                <line x1={RB.x} y1={RB.y} x2={RB.x} y2={TOP_RULER.y1} />
                <line x1={RB.x} y1={RB.y} x2={LEFT_RULER.x1} y2={RB.y} />
              </>
            )}
            {brGo > 0.9 && (
              <>
                <line x1={RB.x + RB.w} y1={RB.y + RB.h} x2={RB.x + RB.w} y2={TOP_RULER.y1} />
                <line x1={RB.x + RB.w} y1={RB.y + RB.h} x2={LEFT_RULER.x1} y2={RB.y + RB.h} />
              </>
            )}
          </g>
        )}
        <BoxOutline x={RB.x} y={RB.y} w={RB.w} h={RB.h} draw={boxDraw} opacity={boxA} />

        {/* the yellow search */}
        {scanA > 0.001 && (
          <g opacity={scanA}>
            <rect x={scanX - 26} y={F.y + 2} width={52} height={F.h - 4} fill={YELLOW} opacity={0.1} />
            <line x1={scanX} y1={F.y + 2} x2={scanX} y2={F.y + F.h - 2} stroke={YELLOW} strokeWidth={2} opacity={0.8} />
            <Crosshair x={scanX} y={gy(F, 560 + 120 * Math.sin(scan * 9))} color={YELLOW} spin={T * 60} />
          </g>
        )}

        {/* the tiny box */}
        {tinyA > 0.001 && <BoxOutline x={tinyRect.x} y={tinyRect.y} w={tinyRect.w} h={tinyRect.h} width={0.7} opacity={tinyA} color={BOX_LIT} />}

        {/* the vocabulary shelf */}
        {shelf > 0.001 && (
          <g opacity={shelf}>
            <defs>
              <clipPath id={`${UID}-shelf`}>
                <rect x={SHELF_X0} y={SLOT_Y - 40} width={SHELF_X1 - SHELF_X0} height={80} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${UID}-shelf)`}>
              {[0, 1].map((rep) => {
                let x = SHELF_X0 - shelfOff + rep * SHELF_LEN + (1 - smooth(shelf)) * 400;
                return SHELF.map((t, i) => {
                  const w = SHELF_W[i];
                  const cx = x + w / 2;
                  x += w + 10;
                  if (cx < 0 || cx > 1300) return null;
                  const edgeFade = clamp01((cx - SHELF_X0) / 80) * clamp01((SHELF_X1 - cx) / 80);
                  return <Chip key={`${rep}-${i}`} t={t} x={cx} y={SLOT_Y} scale={0.92} opacity={edgeFade} />;
                });
              })}
            </g>
            <Bracket x1={SHELF_X0 + 20} x2={SHELF_X1 - 20} y={SLOT_Y - 30} dir={-1} draw={v(S.shelfLab)} opacity={v(S.shelfLab)} />
          </g>
        )}
        <Label x={640} y={SLOT_Y - 58} size={26} opacity={v(S.shelfLab) * shelf} halo>
          one vocabulary: <tspan fill={LILAC}>words</tspan> and <tspan fill={AMBER}>coordinates</tspan>
        </Label>
        <Label x={640} y={584} size={24} opacity={v(S.tokLab)} color={SOFT}>
          token = one piece the model writes
        </Label>

        {/* the point's two chips */}
        {ptA > 0.001 && (
          <g opacity={ptA}>
            {[0, 1].map((i) => (
              <DashedSlot key={i} x={SLOT_X[i]} y={SLOT_Y} w={100} opacity={v(S.ptSlots) * (1 - (i === 0 ? v(S.dropX) : v(S.dropY)))} />
            ))}
            <Bracket x1={SLOT_X[0] - 50} x2={SLOT_X[1] + 50} y={SLOT_Y + 32} draw={v(S.ptSlots)} opacity={v(S.ptSlots)} />
            <Label x={(SLOT_X[0] + SLOT_X[1]) / 2} y={SLOT_Y + 70} size={24} opacity={v(S.ptSlots)}>
              point = 2 numbers
            </Label>
            {v(S.dropX) > 0 && <Chip t={coordTok(POINT[0])} x={point1.x} y={point1.y} scale={lerp(0.7, 1, smooth(v(S.dropX)))} glow={bump(v(S.dropX))} />}
            {v(S.dropY) > 0 && <Chip t={coordTok(POINT[1])} x={point2.x} y={point2.y} scale={lerp(0.7, 1, smooth(v(S.dropY)))} glow={bump(v(S.dropY))} />}
            <Label x={SLOT_X[0]} y={SLOT_Y - 38} size={24} opacity={clamp01(v(S.dropX) * 2)}>
              across
            </Label>
            <Label x={SLOT_X[1]} y={SLOT_Y - 38} size={24} opacity={clamp01(v(S.dropY) * 2)}>
              down
            </Label>
          </g>
        )}

        {/* the box's four slots */}
        {v(S.boxSlots) > 0.001 && (
          <g opacity={v(S.boxSlots)}>
            {[0, 1, 2, 3].map((i) => (
              <DashedSlot key={i} x={SLOT_X[i]} y={SLOT_Y} w={100} opacity={1 - drop[i]} />
            ))}
            <Bracket x1={SLOT_X[0] - 50} x2={SLOT_X[3] + 50} y={SLOT_Y + 32} />
            <Label x={640} y={SLOT_Y + 70} size={24}>
              box = 4 numbers
            </Label>
            {['x1', 'y1', 'x2', 'y2'].map((n, i) => (
              <Label key={n} x={SLOT_X[i]} y={SLOT_Y - 38} size={24} family={mono} color={DIM} opacity={clamp01(drop[i] * 2)}>
                {n}
              </Label>
            ))}
          </g>
        )}

        {/* position numbers: one token, one place */}
        {places > 0.001 && (
          <g opacity={places}>
            {[0, 1, 2, 3].map((i) => (
              <Label key={i} x={SLOT_X[i]} y={SLOT_Y + 58} size={26} family={mono} color={SOFT} opacity={clamp01(places * 4 - i)}>
                {i + 1}
              </Label>
            ))}
            <Label x={SLOT_X[0] - 70} y={SLOT_Y + 58} size={24} anchor="end" color={DIM}>
              place
            </Label>
          </g>
        )}

        {/* the red-car answer: coordinates, phrase, markers */}
        {redA > 0.001 && (
          <g opacity={redA} transform={`translate(0, ${redOut * 18})`}>
            {[0, 1, 2, 3].map((i) => {
              if (drop[i] <= 0) return null;
              const p = coordPos(i);
              if (i === 2 && lift > 0) {
                const e = smooth(lift);
                return <Chip key={i} t={ANSWER[4 + i]} x={lerp(p.x, BIG.x, e)} y={lerp(p.y, BIG.y, e) - 30 * bump(lift)} scale={lerp(1, 2.1, e)} glow={e} />;
              }
              return <Chip key={i} t={ANSWER[4 + i]} x={p.x} y={p.y} scale={p.scale} glow={bump(drop[i])} />;
            })}
            {[0, 1, 2, 3].map((m) => {
              const u = markers[m];
              if (u <= 0) return null;
              const p = markerPos(m);
              return <Chip key={m} t={ANSWER[[0, 2, 3, 8][m]]} x={p.x} y={p.y - (1 - u) * 26} scale={lerp(1.25, 1, u)} opacity={clamp01(u * 1.5)} glow={1 - u} />;
            })}
          </g>
        )}
        {phRow < 1 || redA > 0 ? (
          <Chip t={phTok} x={ph.x} y={ph.y + (phRow >= 1 ? redOut * 18 : 0)} scale={v(S.phIn) > 0 ? lerp(0.6, 1, v(S.phIn)) : 0} opacity={clamp01(v(S.phIn) * 2) * (phRow >= 1 ? redA : 1)} glow={phGlow} />
        ) : null}
        <Label x={BIG.x} y={BIG.y + 96} size={30} opacity={v(S.oneTok)} color={INK}>
          1 chip = 1 token
        </Label>

        {/* the paper's comparison */}
        {bars > 0.001 && (
          <g opacity={bars}>
            <Label x={1000} y={160} size={20} anchor="start" color={DIM}>
              mean of 34 benchmarks
            </Label>
            <line x1={1000} y1={196} x2={1000} y2={352} stroke={DIM} strokeWidth={2} />
            <Label x={1006} y={216} size={22} anchor="start" color={AMBER_LIT}>
              as tokens
            </Label>
            <rect x={1000} y={226} width={73.68 * 2 * growA} height={32} rx={3} fill={AMBER} />
            <Label x={1000 + 73.68 * 2 * growA + 8} y={251} size={24} anchor="start" family={mono} color={AMBER_LIT} opacity={clamp01(growA * 3)}>
              73.68
            </Label>
            <Label x={1006} y={298} size={22} anchor="start" color={SOFT}>
              as typed digits
            </Label>
            <rect x={1000} y={308} width={71.21 * 2 * growB} height={32} rx={3} fill="#8a96ab" />
            <Label x={1000 + 71.21 * 2 * growB + 8} y={333} size={24} anchor="start" family={mono} color={SOFT} opacity={clamp01(growB * 3)}>
              71.21
            </Label>
            <Label x={1000} y={378} size={22} anchor="start" color="#fda4af" opacity={v(S.slowTag)}>
              ran at ¼ the speed
            </Label>
          </g>
        )}

        {/* the yellow-car answer */}
        {v(S.yPh) > 0.001 && yA > 0.001 && (
          <g opacity={yA}>
            {(() => {
              const t = NONE_ANSWER[1];
              const p = arc(PARK, { x: Y_ROW1[1], y: ROW1_Y }, v(S.yPhRow), 60);
              return <Chip t={t} x={p.x} y={p.y} scale={lerp(0.6, 1, v(S.yPh))} opacity={clamp01(v(S.yPh) * 2)} />;
            })()}
            {[0, 2].map((i) => (
              <Chip key={i} t={NONE_ANSWER[i]} x={Y_ROW1[i]} y={ROW1_Y} opacity={clamp01(v(S.yMarks) * 3 - (i === 0 ? 0 : 0.7))} />
            ))}
            {[0, 2].map((i) => (
              <Chip key={i} t={NONE_ANSWER[3 + i]} x={Y_ROW2[i]} y={ROW2_Y} opacity={clamp01(v(S.yMarks) * 3 - (i === 0 ? 1.2 : 1.9))} />
            ))}
            <Chip t={NONE_ANSWER[4]} x={Y_ROW2[1]} y={ROW2_Y} scale={lerp(1.3, 1, v(S.yNone))} opacity={clamp01(v(S.yNone) * 2)} glow={1 - v(S.yNone)} />
          </g>
        )}
        <Label x={1112} y={240} size={30} color={YELLOW} opacity={v(S.noYellow) * yA}>
          no yellow car
        </Label>
        <Label x={1112} y={278} size={30} color={SOFT} opacity={v(S.noYellow) * yA}>
          in the picture
        </Label>

        {/* the merged answer, measured */}
        {v(S.measure) > 0.001 && (
          <g>
            {(() => {
              const x0 = FINAL[0] - chipWidth(ANSWER[0]) / 2;
              const x1 = FINAL[8] + chipWidth(ANSWER[8]) / 2;
              const m = v(S.measure);
              const xe = lerp(x0, x1, m);
              return (
                <g stroke={SOFT} strokeWidth={2}>
                  <line x1={x0} y1={FINAL_Y + 36} x2={xe} y2={FINAL_Y + 36} />
                  <line x1={x0} y1={FINAL_Y + 28} x2={x0} y2={FINAL_Y + 44} />
                  {m > 0.98 && <line x1={x1} y1={FINAL_Y + 28} x2={x1} y2={FINAL_Y + 44} />}
                </g>
              );
            })()}
          </g>
        )}
        <Label x={640} y={FINAL_Y + 74} size={28} color={INK} opacity={v(S.finalLab)}>
          a place in a picture = a short row of tokens
        </Label>

        <Label x={52} y={108} size={22} anchor="start" color={DIM} opacity={v(S.exLabel) * (1 - zoomA)}>
          an example picture
        </Label>
        <Label x={52} y={490} size={24} anchor="start" color={TEAL_LIT} opacity={v(S.markLab)}>
          marker =
        </Label>
        <Label x={52} y={520} size={24} anchor="start" color={TEAL_LIT} opacity={v(S.markLab)}>
          a signpost token
        </Label>
      </Camera>

      {/* ruler end labels, outside the camera so they stay readable */}
      {rulerA > 0.001 && zoomA < 0.99 && (
        <g opacity={(1 - zoomA) * clamp01(ticks * 3 - 2) * (1 - v(S.rulerLabOut))}>
          <Label x={LEFT_RULER.x0 - 8} y={TOP_RULER.y1 - 2} size={24 + 10 * bump(p0)} anchor="end" family={mono} color={p0 > 0 && p0 < 1 ? AMBER_LIT : SOFT}>
            0
          </Label>
          <Label x={F.x + F.w + 10} y={TOP_RULER.y1 - 2} size={24 + 10 * bump(p9)} anchor="start" family={mono} color={p9 > 0 && p9 < 1 ? AMBER_LIT : SOFT}>
            999
          </Label>
          <Label x={LEFT_RULER.x0 - 8} y={F.y + F.h + 6} size={24 + 10 * bump(p9)} anchor="end" family={mono} color={p9 > 0 && p9 < 1 ? AMBER_LIT : SOFT}>
            999
          </Label>
        </g>
      )}

      {/* the magnifier on the left ruler */}
      {lens > 0.001 && (
        <g opacity={lens}>
          <defs>
            <clipPath id={`${UID}-lens`}>
              <circle cx={LENS.x} cy={LENS.y} r={70 * lens} />
            </clipPath>
          </defs>
          <line x1={LENS.x + 50} y1={LENS.y - 50} x2={LEFT_RULER.x0 - 6} y2={gy(F, 500) + 6} stroke={SOFT} strokeWidth={2} />
          <circle cx={(LEFT_RULER.x0 + LEFT_RULER.x1) / 2} cy={gy(F, 500)} r={12} fill="none" stroke={SOFT} strokeWidth={2} />
          <circle cx={LENS.x} cy={LENS.y} r={70 * lens} fill="#121a2b" />
          <g clipPath={`url(#${UID}-lens)`}>
            <rect x={LENS.x + 16} y={LENS.y - 80} width={40} height={160} fill="#1a2336" />
            {Array.from({ length: 16 }, (_, i) => {
              const y = LENS.y - 78 + ((i * 13 + T * 6) % (16 * 13));
              return <line key={i} x1={LENS.x + 56} x2={LENS.x + 30} y1={y} y2={y} stroke={INK} strokeWidth={2.5} />;
            })}
          </g>
          <circle cx={LENS.x} cy={LENS.y} r={70 * lens} fill="none" stroke={SOFT} strokeWidth={4} />
          <circle cx={LENS.x} cy={LENS.y} r={70 * lens + 5} fill="none" stroke={SOFT} strokeOpacity={0.25} strokeWidth={4} />
          <Label x={LENS.x} y={LENS.y + 102} size={24} color={SOFT} opacity={clamp01(lens * 2 - 1)}>
            single steps
          </Label>
        </g>
      )}

      {/* one thousand steps */}
      {bigA > 0.001 && (
        <g opacity={bigA}>
          <Label x={1112} y={258} size={96} family={mono} weight={700} color={INK}>
            1000
          </Label>
          <Label x={1112} y={300} size={30} color={SOFT}>
            steps
          </Label>
        </g>
      )}

      {/* the lean-in on the tiny box, written at screen size */}
      {zoomA > 0.01 && (() => {
        const st = scr(gx(F, 600.5), TOP_RULER.y0);
        const bx = scr(tinyRect.x + tinyRect.w, tinyRect.y + tinyRect.h / 2);
        const out = 1 - v(S.tinyOut);
        const edgeA = clamp01(edge * 4);
        return (
          <g opacity={zoomA * out}>
            {v(S.step) > 0.01 && (
              <g opacity={v(S.step)}>
                <line x1={st.x} y1={st.y - 4} x2={st.x} y2={st.y - 30} stroke={AMBER} strokeWidth={2.5} />
                <Label x={st.x + 10} y={st.y - 34} size={28} anchor="start" color={AMBER_LIT} halo>
                  1 step ≈ a thousandth of the width
                </Label>
              </g>
            )}
            <Label x={bx.x + 40} y={bx.y - 14} size={30} anchor="start" color={INK} opacity={v(S.tiny)} halo>
              made-up tiny box
            </Label>
            <Label x={bx.x + 40} y={bx.y + 24} size={28} anchor="start" color={SOFT} opacity={v(S.tiny) * clamp01(1 - edge * 10)} halo>
              20 steps wide
            </Label>
            <Label x={bx.x + 40} y={bx.y + 24} size={28} anchor="start" color={AMBER_LIT} opacity={clamp01(edge * 5 - 0.6)} halo>
              right edge moves 5 steps
            </Label>
            <Label x={bx.x + 40} y={bx.y + 92} size={48} anchor="start" weight={700} color={INK} opacity={v(S.sum)} halo>
              5 ÷ 20 = 25% wider
            </Label>
            <Label x={500} y={430} size={28} anchor="end" color="#fda4af" opacity={v(S.gapTag)} halo>
              paper: tiny boxes
            </Label>
            <Label x={500} y={466} size={28} anchor="end" color="#fda4af" opacity={v(S.gapTag)} halo>
              are still a gap
            </Label>
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
