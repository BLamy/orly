// What the Zoom Adds, chapter 3: the photo stays fixed while a slider shrinks the model's view; the gap between them
// widens and Chain-of-Focus's gain climbs from 1.99 to 13.25, until the view is too small to find the sign. Then the
// test flipped: the source shrinks below the view and the same bar falls to 0.66. Then stretching, and the closest
// measured case to no gap: a copy half the view's size, whose crop is no sharper than the view.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BOX,
  CROP,
  CropFrame,
  EverydayDefs,
  FocusBox,
  GOOD,
  Group,
  Head,
  INK,
  LOST_BOX,
  Label,
  Lift,
  MUTED,
  PhotoFrame,
  PhotoWindow,
  SIGN_BOX,
  StreetDefs,
  TileView,
  clamp,
  lerp,
  lerpRect,
  smooth,
  span,
  subRect,
  softTiles,
  tiles,
  FULL,
} from './cast';
import type { Rect, Tiles } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const PRE = 'what-the-zoom-adds-3';

// layout
const P: Rect = { x: 40, y: 140, w: 560, h: 350 };
const P_SMALL: Rect = { x: 268, y: 290, w: 144, h: 90 };
const P8: Rect = { x: 40, y: 200, w: 400, h: 250 };
const P9: Rect = { x: 40, y: 150, w: 448, h: 280 };
const V: Rect = { x: 930, y: 150, w: 280, h: 175 };
const V_BIG: Rect = { x: 880, y: 150, w: 340, h: 212.5 };
const CR: Rect = { x: 950, y: 352, w: 224, h: 140 };
const CR9: Rect = { x: 520, y: 330, w: 208, h: 130 };
// line 9: the flip test's small copy (half the view's size) inside the view's dashed footprint, and its crop
const V9: Rect = { x: 820, y: 172, w: 288, h: 180 };
const C9: Rect = { x: 820, y: 172, w: 144, h: 90 };
const CE9: Rect = { x: 900, y: 384, w: 176, h: 110 };
/** the box on the small copy, never smaller than a readable mark */
const C9_BOX: Rect = (() => {
  const b = subRect(C9, SIGN_BOX);
  const w = Math.max(b.w, 34);
  const h = Math.max(b.h, 21);
  return { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h };
})();
/** the small copy without seams, for its enlarged crop */
const SMALL_FLAT = tiles(FULL, 4, 3, 0);
/** the whole small copy drawn so that its SIGN_BOX region fills `r`: the crop cut from it is just its own cells, enlarged */
const smallFor = (r: Rect): Rect => {
  const s = r.w / SIGN_BOX.w;
  return { x: r.x - SIGN_BOX.x * s, y: r.y - SIGN_BOX.y * s, w: FULL.w * s, h: FULL.h * s };
};
const SL_X = V.x + V.w + 16; // the slider, a vertical track beside the view
const G_X = 724; // the gain bar: one bar, one scale, from line 3 to line 7
const G_BASE = 490;
const G_SCALE = 24; // px per point
const G_TOP = G_BASE - 13.25 * G_SCALE;
const G9_X = 1200; // the small gauge beside the picture with no gap
// DeepEyes' two accuracy bars (line 8): one scale, 0 to 100 percent in 200 px
const AX_X = 580;
const AX_BASE = 470;
const AX_SCALE = 2; // px per percent
const BW = 96;
const BS_X = 610;
const BF_X = 770;
const AX_END = 880;

// the model's view at each input size: one cell per 64 px of input
const SIZES = [3840, 2560, 1920, 1280, 1024, 768, 512, 384, 256];
const VIEW_TILES: Tiles[] = SIZES.map((sz) => {
  const n = sz / 64;
  return tiles(FULL, n, Math.max(2, Math.round(n * 0.625)), n >= 40 ? 0.05 : 0.08);
});
const SOFT = softTiles(8, 4);
const SMALL_ORIG = tiles(FULL, 4, 3, 0.06);
/** slider position → input size: 0 is 3,840 px, 1 is 512 px, 1.3 is 256 px */
const sizeAt = (u: number) => (u <= 1 ? 3840 * Math.pow(512 / 3840, u) : 512 * Math.pow(0.5, (u - 1) / 0.3));
const tilesAt = (size: number) => {
  let best = 0;
  SIZES.forEach((s, i) => {
    if (Math.abs(Math.log(s / size)) < Math.abs(Math.log(SIZES[best] / size))) best = i;
  });
  return VIEW_TILES[best];
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: D, ease: ease.linear });

  const photoIn = tl.channel('photoIn', 0);
  tl.tween(photoIn, 1, { at: 0, dur: 1, ease: ease.enter });
  const fixed = tl.channel('fixed', 0);
  tl.tween(fixed, 1, { at: voice.on(0, 'fixed'), dur: 0.4, ease: ease.enter });
  tl.tween(fixed, 0, { at: voice.on(0, 'fixed') + 0.6, dur: 0.8, ease: ease.move });
  const viewIn = tl.channel('viewIn', 0);
  tl.tween(viewIn, 1, { at: voice.on(0, 'resolution') - 0.1, dur: 1.0, ease: ease.move });
  const slider = tl.channel('slider', 0);
  tl.tween(slider, 1, { at: voice.on(0, 'resolution') + 0.4, dur: 0.6, ease: ease.enter });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(0, 'input'), dur: 0.5, ease: ease.enter });
  tl.tween(same, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  const u = tl.channel('u', 0);

  // line 1: 151 questions; the original, 7,680 px on its long side; the crop from it, the same spot smeared in the view
  const q151 = tl.channel('q151', 0);
  tl.tween(q151, 1, { at: voice.on(1, '151') - 0.05, dur: 0.5, ease: ease.enter });
  const pBox = tl.channel('pBox', 0);
  const pBoxAt = tl.channel<Rect>('pBoxAt', SIGN_BOX);
  tl.tween(pBox, 1, { at: voice.on(1, 'crop'), dur: 0.8, ease: ease.draw });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(1, 'original') - 0.05, dur: 1.2, ease: ease.move });
  const px7680 = tl.channel('px7680', 0);
  tl.tween(px7680, 1, { at: voice.on(1, '7,680') - 0.05, dur: 0.8, ease: ease.draw });
  const vBox = tl.channel('vBox', 0);
  tl.tween(vBox, 1, { at: voice.on(1, 'view lost'), dur: 0.7, ease: ease.draw });
  tl.tween(q151, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(lift, 0, { at: voice.at(2), dur: 0.9, ease: ease.move });
  tl.tween(vBox, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });

  // line 2: the original's long side (7,680 px, which stays on its edge through line 3) glows as it is named; the
  // view is laid on the photo at its true size and its long side glows; on "resolution gap" the bracket between the
  // two long sides opens and takes its name
  const edgeGlow = tl.channel('edgeGlow', 0);
  tl.tween(edgeGlow, 1, { at: voice.on(2, 'long side of the original'), dur: 1.4, ease: ease.linear });
  const foot = tl.channel('foot', 0);
  tl.tween(foot, 1, { at: voice.on(2, 'divide it'), dur: 1.2, ease: ease.move });
  const footGlow = tl.channel('footGlow', 0);
  tl.tween(footGlow, 1, { at: voice.on(2, "long side of the model's view"), dur: 1.4, ease: ease.linear });
  const bracket = tl.channel('bracket', 0);
  tl.tween(bracket, 1, { at: voice.on(2, 'resolution gap') - 0.1, dur: 0.8, ease: ease.draw });
  const pxLineOut = tl.channel('pxLineOut', 0);
  tl.tween(pxLineOut, 1, { at: voice.on(2, 'resolution gap') - 0.1, dur: 0.3, ease: ease.enter });
  const gapLbl = tl.channel('gapLbl', 0);
  tl.tween(gapLbl, 1, { at: voice.on(2, 'resolution gap'), dur: 0.5, ease: ease.enter });

  // line 3: shrink the view from 3,840 px to 512 px; the gap widens from 2 times to 15 times; the zoom grows more useful
  // the slider moves between the two spoken sizes, so the bracket reads 2× at half width and widens toward 15×. The view
  // carries its size from the start of the line (3,840 px, half of the 7,680 px still on the original), then 512 px
  const tShrink = voice.on(3, '2 times') + 0.25;
  tl.tween(u, 1, { at: tShrink, dur: voice.on(3, '15 times') + 0.4 - tShrink, ease: ease.move });
  const sizeTag = tl.channel('sizeTag', 0);
  tl.tween(sizeTag, 1, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(sizeTag, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  const size512 = tl.channel('size512', 0);
  tl.set(size512, 1, voice.on(3, '15 times') - 0.05);
  tl.tween(px7680, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  // the bracket's end: 0 hidden, 1 "2×", 2 "15×"; it leaves with the line
  const gapEnd = tl.channel('gapEnd', 0);
  const gapEndOp = tl.channel('gapEndOp', 0);
  tl.set(gapEnd, 1, voice.on(3, '2 times') - 0.05);
  tl.tween(gapEndOp, 1, { at: voice.on(3, '2 times') - 0.05, dur: 0.3, ease: ease.enter });
  tl.set(gapEnd, 2, voice.on(3, '15 times') - 0.05);
  tl.tween(gapEndOp, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  const gauge = tl.channel('gauge', 0);
  tl.tween(gauge, 1, { at: voice.on(3, 'zoom grows') - 0.1, dur: 0.6, ease: ease.draw });
  const gainLbl = tl.channel('gainLbl', 0);
  tl.tween(gainLbl, 1, { at: voice.on(3, 'zoom grows') - 0.1, dur: 0.5, ease: ease.enter });
  const hint = tl.channel('hint', 0);
  tl.tween(hint, 1, { at: voice.on(3, 'zoom grows') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hint, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });

  // line 4: Chain-of-Focus: 1.99 at the widest view, 13.25 by the time the view is small
  const cofLbl = tl.channel('cofLbl', 0);
  tl.tween(cofLbl, 1, { at: voice.on(4, 'Chain-of-Focus') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(u, 0, { at: voice.at(4), dur: 1.2, ease: ease.move });
  const val = tl.channel('val', 0);
  tl.tween(val, 1.99, { at: voice.on(4, '1.99') - 0.05, dur: 0.5, ease: ease.move });
  const n199 = tl.channel('n199', 0);
  tl.tween(n199, 1, { at: voice.on(4, '1.99') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(u, 1, { at: voice.on(4, '13.25') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(val, 13.25, { at: voice.on(4, '13.25') - 0.05, dur: 1.4, ease: ease.move });
  const n1325 = tl.channel('n1325', 0);
  tl.tween(n1325, 1, { at: voice.on(4, '13.25') - 0.05, dur: 0.5, ease: ease.enter });
  const climb = tl.channel('climb', 0);
  tl.tween(climb, 1, { at: voice.on(4, '13.25') - 0.05, dur: 0.6, ease: ease.draw });
  const mark = tl.channel('mark', 0);
  tl.tween(mark, 1, { at: voice.on(4, '13.25') + 1.2, dur: 0.6, ease: ease.draw });

  // line 5: much smaller still: a few dark cells. On "falls back" the 13.25 marks clear first (only a "peak" tick
  // stays), then the bar drops to its 256 px level and takes its number
  tl.tween(u, 1.3, { at: voice.on(5, 'much further'), dur: 1.0, ease: ease.move });
  const tFall = voice.on(5, 'falls back');
  for (const c of [n1325, climb, n199]) tl.tween(c, 0, { at: tFall, dur: 0.3, ease: ease.enter });
  const peak = tl.channel('peak', 0);
  tl.tween(peak, 1, { at: tFall, dur: 0.3, ease: ease.enter });
  tl.tween(val, 7.28, { at: tFall + 0.3, dur: 1.0, ease: ease.move });
  const n728 = tl.channel('n728', 0);
  tl.tween(n728, 1, { at: tFall + 1.1, dur: 0.4, ease: ease.enter });
  // the view's own "256 px" goes when the view grows back in line 6; the bar keeps its 7.28 and "at 256 px"
  const v256 = tl.channel('v256', 0);
  tl.tween(v256, 1, { at: tFall + 1.1, dur: 0.4, ease: ease.enter });
  tl.tween(v256, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(pBoxAt, LOST_BOX, { at: voice.on(5, 'find the target') - 0.1, dur: 1.0, ease: ease.move });

  // line 6: two lamps; with both lit the box lands and the crop lifts out. The bar stays down at 7.28, labelled,
  // under its "peak" mark, and does not move until line 7 begins
  const t6 = voice.at(6);
  for (const c of [foot, bracket, gapLbl, pBox, gainLbl, cofLbl]) tl.tween(c, 0, { at: t6, dur: 0.5, ease: ease.enter });
  const gDim = tl.channel('gDim', 1);
  tl.tween(u, 1, { at: t6, dur: 1.0, ease: ease.move });
  tl.set(pBoxAt, SIGN_BOX, t6 + 0.6);
  const lamp1 = tl.channel('lamp1', 0);
  tl.tween(lamp1, 1, { at: voice.on(6, 'view clear enough'), dur: 0.5, ease: ease.pop });
  const lamp2 = tl.channel('lamp2', 0);
  tl.tween(lamp2, 1, { at: voice.on(6, 'original that holds'), dur: 0.5, ease: ease.pop });
  tl.tween(pBox, 1, { at: voice.on(6, 'detail') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(lift, 1, { at: voice.on(6, 'view lost') - 0.1, dur: 1.0, ease: ease.move });

  // line 7: the flip. On "Flip the test" the 7.28 and its peak mark clear and the bar goes back to the full-size
  // original's 13.25, named as it rises. The view is held at 512 px (the dashed box, tagged on "keep the view fixed");
  // the copy the crop is cut from shrinks to 256 px (tagged on "shrink the copy"), and on "falls" the bar drops to a
  // small stub. No "Chain-of-Focus" tag this time: the stage keeps to six labels.
  const t7 = voice.at(7);
  for (const c of [lamp1, lamp2]) tl.tween(c, 0, { at: t7, dur: 0.5, ease: ease.enter });
  for (const c of [n728, peak]) tl.tween(c, 0, { at: t7, dur: 0.4, ease: ease.enter });
  tl.tween(val, 13.25, { at: t7 + 0.2, dur: 0.9, ease: ease.move });
  tl.tween(lift, 0, { at: t7, dur: 0.8, ease: ease.move });
  tl.tween(pBox, 0, { at: t7, dur: 0.5, ease: ease.enter });
  tl.tween(gainLbl, 1, { at: voice.on(7, 'Chain-of-Focus') - 0.05, dur: 0.5, ease: ease.enter });
  const full = tl.channel('full', 0);
  tl.tween(full, 1, { at: t7 + 0.4, dur: 0.5, ease: ease.enter });
  const hold = tl.channel('hold', 0);
  tl.tween(hold, 1, { at: voice.on(7, 'view fixed'), dur: 0.4, ease: ease.enter });
  tl.tween(hold, 0, { at: voice.on(7, 'shrink'), dur: 0.8, ease: ease.move });
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: voice.on(7, 'shrink'), dur: 2.4, ease: ease.move });
  const fullDown = tl.channel('fullDown', 0);
  tl.tween(fullDown, 1, { at: voice.on(7, 'shrink') + 2.4, dur: 0.8, ease: ease.move });
  const foot7 = tl.channel('foot7', 0);
  tl.tween(foot7, 1, { at: voice.on(7, 'keep the view fixed') - 0.05, dur: 0.5, ease: ease.enter });
  const viewTag = tl.channel('viewTag', 0);
  tl.tween(viewTag, 1, { at: voice.on(7, 'keep the view fixed') - 0.05, dur: 0.5, ease: ease.enter });
  const copyTag = tl.channel('copyTag', 0);
  tl.tween(copyTag, 1, { at: voice.on(7, 'shrink the copy') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(val, 0.66, { at: voice.on(7, 'falls'), dur: voice.on(7, '0.66') - voice.on(7, 'falls') + 0.1, ease: ease.move });
  const n066 = tl.channel('n066', 0);
  tl.tween(n066, 1, { at: voice.on(7, '0.66 points') - 0.05, dur: 0.45, ease: ease.enter });

  // line 8: the gain bar clears; back to the small view, stretched up and still soft; two accuracy bars, DeepEyes
  const t8 = voice.at(8);
  for (const c of [gauge, full, n066, foot7, cofLbl, gainLbl, mark, viewTag, copyTag]) tl.tween(c, 0, { at: t8, dur: 0.6, ease: ease.enter });
  tl.tween(val, 0, { at: t8, dur: 0.6, ease: ease.move });
  const l8 = tl.channel('l8', 0);
  tl.tween(l8, 1, { at: t8, dur: 1.1, ease: ease.move });
  tl.tween(shrink, 0, { at: t8, dur: 1.1, ease: ease.move });
  // the stretched view and its grey bar rise on "stretch them back up"; the green full-size bar on "against";
  // each bar takes its number when it is said, and both stand before "full-size photo"
  const stretch = tl.channel('stretch', 0);
  tl.tween(stretch, 1, { at: voice.on(8, 'stretch them back up'), dur: 1.2, ease: ease.move });
  const axis = tl.channel('axis', 0);
  tl.tween(axis, 1, { at: voice.on(8, 'stretch them back up') - 0.1, dur: 0.5, ease: ease.enter });
  const barS = tl.channel('barS', 0);
  tl.tween(barS, 1, { at: voice.on(8, 'stretch them back up'), dur: 1.2, ease: ease.move });
  const deLbl = tl.channel('deLbl', 0);
  tl.tween(deLbl, 1, { at: voice.on(8, 'DeepEyes') - 0.05, dur: 0.5, ease: ease.enter });
  const n6928 = tl.channel('n6928', 0);
  tl.tween(n6928, 1, { at: voice.on(8, '69.28 percent') - 0.05, dur: 0.4, ease: ease.enter });
  const barF = tl.channel('barF', 0);
  tl.tween(barF, 1, { at: voice.on(8, 'against') - 0.05, dur: 0.9, ease: ease.move });
  const n8272 = tl.channel('n8272', 0);
  tl.tween(n8272, 1, { at: voice.on(8, '82.72') - 0.05, dur: 0.4, ease: ease.enter });

  // line 9: the street, its box and its sharp crop; a picture with no gap, whose crop adds nothing, and a stub
  const t9 = voice.at(9);
  const chartOut = tl.channel('chartOut', 0);
  tl.tween(chartOut, 1, { at: t9, dur: 0.6, ease: ease.enter });
  tl.tween(stretch, 0, { at: t9, dur: 0.6, ease: ease.move });
  tl.tween(viewIn, 0, { at: t9, dur: 0.7, ease: ease.enter });
  tl.tween(slider, 0, { at: t9, dur: 0.5, ease: ease.enter });
  const fin = tl.channel('fin', 0);
  tl.tween(fin, 1, { at: t9, dur: 1.2, ease: ease.move });
  tl.tween(pBox, 1, { at: t9 + 0.3, dur: 0.6, ease: ease.draw });
  tl.tween(lift, 1, { at: t9 + 0.5, dur: 1.1, ease: ease.move });
  const every = tl.channel('every', 0);
  tl.tween(every, 1, { at: t9 + 0.3, dur: 0.8, ease: ease.enter });
  // on "closing a gap": the closest case the paper measured (the flip test's copy, half the view's size) is named,
  // and a box hovers over it; its crop lifts out no sharper than the view
  const eBox = tl.channel('eBox', 0);
  tl.tween(eBox, 1, { at: voice.on(9, 'closing a gap'), dur: 0.7, ease: ease.draw });
  const eLift = tl.channel('eLift', 0);
  tl.tween(eLift, 1, { at: voice.on(9, 'add little') - 0.05, dur: 1.0, ease: ease.move });
  const noGap = tl.channel('noGap', 0);
  tl.tween(noGap, 1, { at: voice.on(9, 'closing a gap') - 0.05, dur: 0.5, ease: ease.enter });
  const g9 = tl.channel('g9', 0);
  tl.tween(g9, 1, { at: voice.on(9, 'little') - 0.05, dur: 0.7, ease: ease.draw });

  return {
    tl, drift, photoIn, fixed, viewIn, slider, same, u, q151, pBox, pBoxAt, lift, px7680, vBox, foot, bracket, gapLbl,
    gauge, gainLbl, hint, cofLbl, val, n199, n1325, climb, mark, gDim, lamp1, lamp2, full, hold, shrink, foot7, n066,
    l8, stretch, barS, deLbl, barF, fin, sizeTag, gapEnd, gapEndOp, peak, n728, axis, n6928, n8272, chartOut, every, eBox, eLift, noGap, g9,
    edgeGlow, footGlow, pxLineOut, size512, v256, viewTag, copyTag, fullDown,
  };
}
const scene = buildScene();

function Lamp({ x, y, on, label, anchor = 'start' }: { x: number; y: number; on: number; label: string; anchor?: 'start' | 'end' }) {
  if (on <= 0.001) return null;
  return (
    <g opacity={clamp(on)}>
      <circle cx={x} cy={y} r={26} fill={GOOD} opacity={0.12 * on} />
      <circle cx={x} cy={y} r={15} fill={GOOD} opacity={0.25 * on} />
      <circle cx={x} cy={y} r={9} fill={GOOD} />
      <Label x={anchor === 'start' ? x + 26 : x - 26} y={y + 10} text={label} size={26} anchor={anchor} />
    </g>
  );
}

/** a double-headed span between two x positions; the heads point at the ends, so they flip when the ends cross */
function Span({ x0, x1, y, color = BOX }: { x0: number; x1: number; y: number; color?: string }) {
  const dir = x1 >= x0 ? 1 : -1;
  return (
    <g>
      <line x1={x0 + dir * 6} y1={y} x2={x1 - dir * 6} y2={y} stroke={color} strokeWidth={2.5} />
      <Head x={x0 + dir * 2} y={y} ang={dir > 0 ? Math.PI : 0} size={12} color={color} />
      <Head x={x1 - dir * 2} y={y} ang={dir > 0 ? 0 : Math.PI} size={12} color={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: { key: string }) => s.get(c as never) as T;
  const drift = g<number>(scene.drift);
  const tw = drift * Math.PI * 2;
  const cam = { x: 640 + 2.5 * Math.sin(tw * 6), y: 360 + 2 * Math.cos(tw * 4), k: 1 + 0.003 * Math.sin(tw * 8) };
  const breathe = 0.6 + 0.25 * Math.sin(tw * 28);

  const fin = smooth(g<number>(scene.fin));
  const shrink = smooth(g<number>(scene.shrink));
  const l8 = smooth(g<number>(scene.l8));
  const photoR = lerpRect(lerpRect(lerpRect(P, P_SMALL, shrink), P8, l8), P9, fin);
  const u = g<number>(scene.u);
  const size = sizeAt(u);
  const gap = 7680 / size;
  const viewT = tilesAt(size);
  const viewIn = g<number>(scene.viewIn);
  const stretch = smooth(g<number>(scene.stretch));
  const viewR = lerpRect(lerpRect(photoR, V, smooth(viewIn)), V_BIG, stretch);
  const foot = smooth(g<number>(scene.foot));
  const footR = lerpRect(V, { x: P.x, y: P.y, w: P.w / gap, h: P.h / gap }, foot);

  const pBoxAt = g<Rect>(scene.pBoxAt);
  const pBoxR = subRect(photoR, pBoxAt);
  const lift = smooth(g<number>(scene.lift));
  const cropR = lerpRect(pBoxR, lerpRect(CR, CR9, fin), lift);

  const gauge = g<number>(scene.gauge);
  const gDim = g<number>(scene.gDim);
  const val = g<number>(scene.val);
  const mark = g<number>(scene.mark);
  const hint = g<number>(scene.hint);
  const climb = g<number>(scene.climb);

  // line 7: the copy the crop is cut from shrinks (7,680 px → 256 px) while the view stays 512 px; the view's
  // footprint on that copy grows past it, and the span between the two long sides flips
  const foot7 = g<number>(scene.foot7);
  const srcSize = 7680 * Math.pow(256 / 7680, shrink);
  const foot7W = photoR.w * (512 / srcSize);

  const knobY = V.y + 14 + (V.h - 28) * clamp(u / 1.3);
  const sliderOp = g<number>(scene.slider);

  const barS = g<number>(scene.barS);
  const barF = g<number>(scene.barF);
  const chart = 1 - g<number>(scene.chartOut);
  const axis = g<number>(scene.axis) * chart;
  const hS = 69.28 * AX_SCALE * barS;
  const hF = 82.72 * AX_SCALE * barF;
  const topS = AX_BASE - 69.28 * AX_SCALE;
  const topF = AX_BASE - 82.72 * AX_SCALE;
  const gapEnd = g<number>(scene.gapEnd);
  const gapText = gapEnd === 1 ? '2×' : gapEnd === 2 ? '15×' : '';
  const peak = g<number>(scene.peak);

  // line 9: the copy smaller than the view; its box hovers, its crop comes out no sharper than the view
  const eBoxR0 = C9_BOX;
  const eBoxR = { ...eBoxR0, x: eBoxR0.x + 4 * Math.sin(tw * 17), y: eBoxR0.y + 3 * Math.sin(tw * 23 + 1) };
  const eLift = smooth(g<number>(scene.eLift));
  const eCropR = lerpRect(eBoxR0, CE9, eLift);
  const g9 = g<number>(scene.g9);

  return (
    <>
      <StreetDefs pre={PRE} />
      <EverydayDefs pre={PRE} />
      <Camera {...cam}>
        {/* the photograph: full size, or shrunk below the view and blocky */}
        <Group opacity={g<number>(scene.photoIn)}>
          <PhotoWindow pre={PRE} id="photo" r={photoR} opacity={1 - span(shrink, 0.3, 0.9)} />
          <TileView t={SMALL_ORIG} r={photoR} opacity={span(shrink, 0.3, 0.9)} />
          <PhotoFrame r={photoR} />
          <rect x={photoR.x - 4} y={photoR.y - 4} width={photoR.w + 8} height={photoR.h + 8} fill="none" stroke={INK} strokeWidth={3} opacity={g<number>(scene.fixed) * 0.8} />
          <FocusBox r={pBoxR} draw={g<number>(scene.pBox)} glow={breathe} />
        </Group>

        {/* line 1: the original's long side, 7,680 px */}
        <Group opacity={clamp(g<number>(scene.px7680) * 3) * (1 - g<number>(scene.pxLineOut))}>
          {(() => {
            const p = g<number>(scene.px7680);
            const y = P.y - 16;
            const cx = P.x + P.w / 2;
            const hw = (P.w / 2) * p;
            return (
              <>
                <line x1={cx - hw} y1={y} x2={cx + hw} y2={y} stroke={INK} strokeWidth={2} />
                <line x1={cx - hw} y1={y - 8} x2={cx - hw} y2={y + 8} stroke={INK} strokeWidth={2} />
                <line x1={cx + hw} y1={y - 8} x2={cx + hw} y2={y + 8} stroke={INK} strokeWidth={2} />
              </>
            );
          })()}
        </Group>
        {/* line 2: the original's long side glows as it is named */}
        {(() => {
          const e = g<number>(scene.edgeGlow);
          if (e <= 0 || e >= 1) return null;
          return <line x1={P.x} y1={P.y} x2={P.x + P.w} y2={P.y} stroke={CROP} strokeWidth={5} strokeLinecap="round" opacity={0.9 * Math.sin(Math.PI * e)} />;
        })()}

        {/* the model's view in the corner */}
        <Group opacity={viewIn}>
          <TileView t={viewT} r={viewR} opacity={1 - stretch} />
          <TileView t={SOFT} r={viewR} opacity={stretch} />
          <rect x={viewR.x} y={viewR.y} width={viewR.w} height={viewR.h} fill="none" stroke="#7d8d9e" strokeWidth={1.5} />
          <rect x={viewR.x - 5} y={viewR.y - 5} width={viewR.w + 10} height={viewR.h + 10} fill="none" stroke={INK} strokeWidth={3} opacity={g<number>(scene.hold)} />
          <FocusBox r={subRect(viewR, SIGN_BOX)} draw={g<number>(scene.vBox)} glow={0.6} />
        </Group>

        {/* the slider: up is a bigger view, down a smaller one */}
        <Group opacity={sliderOp * (1 - stretch)}>
          <line x1={SL_X} y1={V.y + 8} x2={SL_X} y2={V.y + V.h - 8} stroke="#56677a" strokeWidth={3} strokeLinecap="round" />
          <rect x={SL_X - 9} y={V.y - 20} width={18} height={12} fill="none" stroke={MUTED} strokeWidth={1.5} />
          <rect x={SL_X - 3} y={V.y + V.h + 8} width={6} height={4} fill="none" stroke={MUTED} strokeWidth={1.5} />
          <circle cx={SL_X} cy={knobY} r={11} fill={CROP} />
          <circle cx={SL_X} cy={knobY} r={17} fill="none" stroke={CROP} strokeOpacity={0.3} strokeWidth={3} />
        </Group>

        {/* line 2: the view at its true size, laid on the photo; the span between the two long sides */}
        <Group opacity={g<number>(scene.foot) > 0.001 ? clamp(g<number>(scene.foot) * 3) : 0}>
          <TileView t={viewT} r={footR} />
          <rect x={footR.x} y={footR.y} width={footR.w} height={footR.h} fill="none" stroke={CROP} strokeWidth={2} />
          {/* its long side glows as it is named */}
          {(() => {
            const e = g<number>(scene.footGlow);
            if (e <= 0 || e >= 1) return null;
            return <line x1={footR.x} y1={footR.y} x2={footR.x + footR.w} y2={footR.y} stroke={CROP} strokeWidth={5} strokeLinecap="round" opacity={0.9 * Math.sin(Math.PI * e)} />;
          })()}
        </Group>
        <Group opacity={g<number>(scene.bracket)}>
          {(() => {
            const y = P.y - 18;
            const x0 = footR.x + footR.w;
            const x1 = P.x + P.w;
            const xe = lerp(x0, x1, g<number>(scene.bracket));
            return (
              <>
                <line x1={P.x} y1={y - 10} x2={P.x} y2={y + 10} stroke={CROP} strokeWidth={2} />
                <line x1={P.x} y1={y} x2={x0} y2={y} stroke={CROP} strokeWidth={2} />
                <line x1={x0} y1={y - 8} x2={x0} y2={y + 8} stroke={CROP} strokeWidth={2} />
                <Span x0={x0} x1={xe} y={y} />
                <line x1={x1} y1={y - 10} x2={x1} y2={y + 10} stroke={BOX} strokeWidth={2} />
              </>
            );
          })()}
        </Group>
        {/* line 7: the same span on the shrunken copy, now pointing inward */}
        <Group opacity={foot7}>
          <rect x={photoR.x} y={photoR.y} width={foot7W} height={foot7W * 0.625} fill="none" stroke={CROP} strokeWidth={1.5} strokeDasharray="7 6" opacity={0.8} />
          {(() => {
            const y = photoR.y - 18;
            const x0 = photoR.x + foot7W;
            const x1 = photoR.x + photoR.w;
            return (
              <>
                <line x1={photoR.x} y1={y - 10} x2={photoR.x} y2={y + 10} stroke={CROP} strokeWidth={2} />
                <line x1={x0} y1={y - 8} x2={x0} y2={y + 8} stroke={CROP} strokeWidth={2} />
                <line x1={x1} y1={y - 10} x2={x1} y2={y + 10} stroke={BOX} strokeWidth={2} />
                {Math.abs(x1 - x0) > 20 && <Span x0={x0} x1={x1} y={y} />}
              </>
            );
          })()}
        </Group>

        {/* the gain bar: one bar, one scale */}
        <Group opacity={gauge * gDim}>
          <line x1={G_X} y1={G_BASE} x2={G_X} y2={G_BASE - (G_BASE - G_TOP + 24) * gauge} stroke="#56677a" strokeWidth={1.5} />
          <line x1={G_X - 16} y1={G_BASE} x2={G_X + 16} y2={G_BASE} stroke={MUTED} strokeWidth={2} />
          <rect x={G_X - 9} y={G_BASE - Math.max(1, val * G_SCALE)} width={18} height={Math.max(1, val * G_SCALE)} rx={3} fill={GOOD} />
          <rect x={G_X - 16} y={G_BASE - val * G_SCALE - 4} width={32} height={val * G_SCALE + 4} rx={8} fill={GOOD} opacity={0.12} />
          <line x1={G_X - 24} y1={G_BASE - val * G_SCALE} x2={G_X + 24} y2={G_BASE - val * G_SCALE} stroke={GOOD} strokeWidth={2.5} />
          {hint > 0 &&
            [0, 1, 2].map((i) => {
              const ph = (drift * 40 + i / 3) % 1;
              const y = G_BASE - 60 - ph * 200;
              return <path key={i} d={`M${G_X - 14} ${y + 10}L${G_X} ${y - 4}L${G_X + 14} ${y + 10}`} fill="none" stroke={GOOD} strokeWidth={4} strokeLinecap="round" opacity={hint * Math.sin(Math.PI * ph)} />;
            })}
        </Group>
        {/* its 13.25 level, kept as a dashed line */}
        <Group opacity={mark * gauge * (1 - peak)}>
          <line x1={G_X - 40} y1={G_TOP} x2={G_X - 40 + 80 * mark} y2={G_TOP} stroke={INK} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="6 5" />
        </Group>
        {/* line 5: only a short "peak" tick is left where 13.25 was */}
        <Group opacity={peak * gauge}>
          <line x1={G_X + 14} y1={G_TOP} x2={G_X + 38} y2={G_TOP} stroke={INK} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="5 4" />
        </Group>
        {/* 1.99 → 13.25 */}
        <Group opacity={climb}>
          <line x1={G_X + 52} y1={G_BASE - 70} x2={G_X + 52} y2={lerp(G_BASE - 70, G_TOP + 46, climb)} stroke={INK} strokeWidth={2.5} />
          <Head x={G_X + 52} y={lerp(G_BASE - 70, G_TOP + 40, climb)} ang={-Math.PI / 2} size={12} opacity={span(climb, 0.5, 1)} />
        </Group>

        {/* the crop from the original */}
        <Group opacity={lift > 0.001 ? 1 : 0}>
          <Lift r={cropR} opacity={lift} />
          <PhotoWindow pre={PRE} id="crop" r={cropR} src={SIGN_BOX} />
          <CropFrame r={cropR} opacity={lift} />
          <line x1={pBoxR.x + pBoxR.w} y1={pBoxR.y + pBoxR.h / 2} x2={cropR.x} y2={cropR.y + cropR.h / 2} stroke={CROP} strokeOpacity={0.5 * lift} strokeWidth={1.2} />
        </Group>

        {/* DeepEyes: one scale, 0 to 100 percent; the stretched view and the full-size photo, both bars from the 0 line */}
        <Group opacity={axis}>
          {[50, 100].map((v) => (
            <line key={v} x1={AX_X} y1={AX_BASE - v * AX_SCALE} x2={AX_END} y2={AX_BASE - v * AX_SCALE} stroke="#3a4858" strokeWidth={1} strokeDasharray="4 6" />
          ))}
          <line x1={AX_X} y1={AX_BASE} x2={AX_X} y2={AX_BASE - 100 * AX_SCALE} stroke="#56677a" strokeWidth={1.5} />
          {[0, 50, 100].map((v) => (
            <line key={v} x1={AX_X - 8} y1={AX_BASE - v * AX_SCALE} x2={AX_X} y2={AX_BASE - v * AX_SCALE} stroke={MUTED} strokeWidth={1.5} />
          ))}
          <line x1={AX_X} y1={AX_BASE} x2={AX_END} y2={AX_BASE} stroke={MUTED} strokeWidth={2} />
        </Group>
        <Group opacity={chart * clamp(barS * 3)}>
          <rect x={BS_X} y={AX_BASE - hS} width={BW} height={hS} rx={3} fill="#8796a6" />
          <Group opacity={span(barS, 0.6, 1)}>
            <TileView t={SOFT} r={{ x: BS_X, y: topS - 100, w: BW, h: 60 }} />
            <rect x={BS_X} y={topS - 100} width={BW} height={60} fill="none" stroke="#7d8d9e" strokeWidth={1.2} />
          </Group>
        </Group>
        <Group opacity={chart * clamp(barF * 3)}>
          <rect x={BF_X} y={AX_BASE - hF} width={BW} height={hF} rx={3} fill={GOOD} />
          <Group opacity={span(barF, 0.6, 1)}>
            <PhotoWindow pre={PRE} id="thumbF" r={{ x: BF_X, y: topF - 100, w: BW, h: 60 }} />
            <rect x={BF_X} y={topF - 100} width={BW} height={60} fill="none" stroke={GOOD} strokeWidth={1.5} />
          </Group>
        </Group>

        {/* line 9: the flip test's copy, smaller than the view (its dashed footprint); its crop is no sharper */}
        <Group opacity={g<number>(scene.every)}>
          <TileView t={SMALL_ORIG} r={C9} />
          <PhotoFrame r={C9} />
          <rect x={V9.x} y={V9.y} width={V9.w} height={V9.h} fill="none" stroke={CROP} strokeWidth={1.5} strokeDasharray="7 6" opacity={0.8} />
        </Group>
        <FocusBox r={eBoxR} draw={g<number>(scene.eBox)} glow={breathe} opacity={g<number>(scene.every)} />
        <Group opacity={eLift > 0.001 ? 1 : 0}>
          <Lift r={eCropR} opacity={eLift} />
          <clipPath id={`${PRE}-ecrop`}>
            <rect x={eCropR.x} y={eCropR.y} width={eCropR.w} height={eCropR.h} />
          </clipPath>
          <TileView t={SMALL_FLAT} r={smallFor(eCropR)} clip={`${PRE}-ecrop`} />
          <CropFrame r={eCropR} opacity={eLift} />
          <line x1={eBoxR0.x + eBoxR0.w / 2} y1={eBoxR0.y + eBoxR0.h} x2={eCropR.x + eCropR.w / 2} y2={eCropR.y} stroke={CROP} strokeOpacity={0.5 * eLift} strokeWidth={1.2} />
        </Group>
        <Group opacity={g9}>
          <line x1={G9_X} y1={G_BASE} x2={G9_X} y2={G_TOP - 10} stroke="#56677a" strokeWidth={1.5} />
          <line x1={G9_X - 14} y1={G_BASE} x2={G9_X + 14} y2={G_BASE} stroke={MUTED} strokeWidth={2} />
          <line x1={G9_X - 16} y1={G_TOP} x2={G9_X + 16} y2={G_TOP} stroke={INK} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="5 4" />
          <rect x={G9_X - 8} y={G_BASE - 0.66 * G_SCALE * g9} width={16} height={0.66 * G_SCALE * g9} rx={2} fill={GOOD} />
          <line x1={G9_X - 18} y1={G_BASE - 0.66 * G_SCALE * g9} x2={G9_X + 18} y2={G_BASE - 0.66 * G_SCALE * g9} stroke={GOOD} strokeWidth={2.5} />
        </Group>
      </Camera>

      <Label x={V.x + V.w / 2} y={V.y + V.h + 44} text="same photo, smaller view" size={26} opacity={g<number>(scene.same)} />
      {/* line 1 */}
      <Label x={P.x} y={80} text="151 questions" size={30} anchor="start" opacity={g<number>(scene.q151)} />
      <Label x={P.x + P.w / 2} y={P.y - 40} text="7,680 px" size={26} opacity={clamp(g<number>(scene.px7680) * 2 - 0.6)} />
      <Label x={P.x + P.w / 2} y={P.y - 78} text="resolution gap = original ÷ view" size={30} opacity={g<number>(scene.gapLbl)} />
      {/* line 3: the gap's size at the bracket's end, and the view's size under it */}
      <Label x={P.x + P.w + 12} y={P.y - 10} text={gapText} size={28} anchor="start" weight={700} color={BOX} opacity={g<number>(scene.gapEndOp) * g<number>(scene.bracket)} />
      <Label x={V.x + V.w / 2} y={V.y + V.h + 36} text={g<number>(scene.size512) > 0.5 ? 'view: 512 px' : 'view: 3,840 px'} size={26} opacity={g<number>(scene.sizeTag)} />
      {/* line 5: the peak, and where the bar landed; they stay through line 6 */}
      <Label x={G_X + 44} y={G_TOP + 6} text="peak" size={20} anchor="start" color={MUTED} weight={500} opacity={peak * gauge} />
      <Group opacity={g<number>(scene.n728)}>
        <Label x={G_X + 30} y={G_BASE - 7.28 * G_SCALE + 18} text="7.28" size={64} anchor="start" weight={700} color={GOOD} />
        <Label x={G_X + 34} y={G_BASE - 7.28 * G_SCALE + 60} text="at 256 px" size={24} anchor="start" color={MUTED} />
      </Group>
      <Label x={V.x + V.w / 2} y={V.y + V.h + 32} text="256 px" size={24} color={MUTED} weight={500} opacity={g<number>(scene.v256)} />
      {/* the gain bar's names */}
      <Label x={G_X - 12} y={104} text="Chain-of-Focus" size={28} anchor="start" opacity={g<number>(scene.cofLbl)} />
      <Label x={G_X - 12} y={132} text="gain over no zoom, points" size={22} anchor="start" color={MUTED} weight={500} opacity={g<number>(scene.gainLbl) * gauge} />
      {/* the spoken numbers beside the bar */}
      <Label x={G_X + 30} y={G_BASE - 20} text="1.99" size={48} anchor="start" weight={700} color={INK} opacity={g<number>(scene.n199)} />
      <Label x={G_X + 30} y={G_TOP + 24} text="13.25" size={64} anchor="start" weight={700} color={GOOD} opacity={g<number>(scene.n1325)} />
      {/* line 7: both numbers, each with its name. The 13.25 name waits above the full-size photo, then settles
          beside its level once the copy has shrunk out of the way */}
      <Label
        x={G_X - 50}
        y={lerp(62, G_TOP + 9, smooth(g<number>(scene.fullDown)))}
        text="full-size original: 13.25"
        size={26}
        anchor="end"
        opacity={g<number>(scene.full)}
      />
      <Label x={G_X + 30} y={G_BASE - 8} text="shrunk copy: 0.66" size={26} anchor="start" color={GOOD} opacity={g<number>(scene.n066)} />
      {/* line 7: the flip diagram's names */}
      <Label x={photoR.x} y={photoR.y - 44} text="view: 512 px, fixed" size={26} anchor="start" opacity={g<number>(scene.viewTag)} />
      <Label x={photoR.x + 8} y={photoR.y + photoR.h + 32} text="copy: 256 px" size={24} anchor="start" opacity={g<number>(scene.copyTag)} />
      {/* lamps */}
      <Lamp x={V.x + 14} y={V.y - 30} on={g<number>(scene.lamp1)} label="clear enough to find" />
      <Lamp x={P.x + 22} y={P.y - 40} on={g<number>(scene.lamp2)} label="detail the view lost" />
      {/* DeepEyes' bars */}
      <Label x={(BS_X + BF_X + BW) / 2} y={140} text="DeepEyes" size={30} opacity={g<number>(scene.deLbl) * chart} />
      <Group opacity={axis}>
        <Label x={AX_END - 8} y={186} text="accuracy %; grey = avg of 256/512/1,024 px" size={20} anchor="end" color="#c7d3df" weight={500} />
        {[0, 50, 100].map((v) => (
          <Label key={v} x={AX_X - 14} y={AX_BASE - v * AX_SCALE + 7} text={String(v)} size={20} anchor="end" color={MUTED} weight={500} />
        ))}
      </Group>
      <Label x={BS_X + BW / 2} y={AX_BASE + 30} text="stretched view" size={20} opacity={clamp(barS * 2) * chart} />
      <Label x={BF_X + BW / 2} y={AX_BASE + 30} text="full-size photo" size={20} color={GOOD} opacity={clamp(barF * 2) * chart} />
      <Label x={BF_X + BW / 2} y={AX_BASE + 56} text="full resolution" size={20} color="#c7d3df" weight={500} opacity={clamp(barF * 2) * chart} />
      <Label x={BS_X + BW / 2} y={topS - 12} text="69.28" size={32} weight={700} opacity={g<number>(scene.n6928) * chart} />
      <Label x={BF_X + BW / 2} y={topF - 12} text="82.72" size={32} weight={700} color={GOOD} opacity={g<number>(scene.n8272) * chart} />
      {/* line 9 */}
      <Group opacity={g<number>(scene.noGap)}>
        <Label x={V9.x + V9.w / 2} y={100} text="closest measured:" size={24} color="#c7d3df" weight={500} />
        <Label x={V9.x + V9.w / 2} y={138} text="gap 0.5×, gain 0.66" size={30} weight={700} />
      </Group>
    </>
  );
}

export const vizScene = () => scene;
