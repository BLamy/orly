// What the Zoom Adds, chapter 4: models zoom on nearly every picture, mostly for nothing; Thyme, retrained so that only
// the photos that need a zoom are shrunk, zooms 0.62 times a question instead of 0.88, at 70.9 accuracy against 71.5.
// Last image: the squeezed view laid over the street, and the box opening a window onto the sharp sign.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  BOX,
  CROP,
  Check,
  CropFrame,
  Everyday,
  EverydayDefs,
  FONT,
  FocusBox,
  GOOD,
  Group,
  Head,
  INK,
  Label,
  Lift,
  MUG_BOX,
  MUTED,
  PhotoFrame,
  PhotoWindow,
  SIGN_BOX,
  StreetDefs,
  TileView,
  VIEWS,
  WINDOW_BOX,
  clamp,
  lerp,
  lerpRect,
  mugRect,
  smooth,
  span,
  subRect,
  tiles,
  typed,
} from './cast';
import type { Rect } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const PRE = 'what-the-zoom-adds-4';

// ── the zooms counted in lines 0 and 1
type Pic = 'street' | 'every' | 'post';
const PIC_R: Record<Pic, Rect> = {
  street: { x: 350, y: 96, w: 560, h: 350 },
  every: { x: 410, y: 126, w: 440, h: 275 },
  post: { x: 550, y: 196, w: 160, h: 100 },
};
const EVENTS: { t: number; pic: Pic; dur: number }[] = [
  { t: voice.on(0, 'zoom'), pic: 'every', dur: 0.9 },
  { t: voice.on(0, 'zoom#2'), pic: 'street', dur: 0.9 },
  { t: voice.on(1, 'nearly'), pic: 'street', dur: 0.5 },
  { t: voice.on(1, 'every'), pic: 'every', dur: 0.5 },
  { t: voice.on(1, 'question'), pic: 'post', dur: 0.5 },
  { t: voice.on(1, 'size'), pic: 'every', dur: 0.5 },
  { t: voice.on(1, 'picture'), pic: 'post', dur: 0.5 },
];
const TALLY_X = 950;
const TALLY_Y = 170;
const markX = (i: number) => TALLY_X + i * 24 + Math.floor(i / 5) * 22;

const SIDE: Rect = { x: 40, y: 150, w: 272, h: 170 };
// ── line 2: four zoomed questions as cards
const CARD = (i: number): Rect => ({ x: 360 + i * 186, y: 150, w: 160, h: 100 });
const CARD_SRC: { pic: 'street' | 'every'; src: Rect }[] = [
  { pic: 'street', src: SIGN_BOX },
  { pic: 'every', src: MUG_BOX },
  { pic: 'street', src: WINDOW_BOX },
  { pic: 'every', src: MUG_BOX },
];
const RIGHT = [true, true, false, true];
const PILE: Rect = { x: 1020, y: 330, w: 160, h: 100 };
// ── lines 4–6: one training photo, twice: full size, and at a quarter of its width and height
const T1: Rect = { x: 100, y: 190, w: 400, h: 250 };
const T2: Rect = { x: 640, y: 284, w: 100, h: 62.5 };
const TCROP: Rect = { x: 860, y: 215, w: 320, h: 200 };
const T1s: Rect = { x: 60, y: 130, w: 240, h: 150 };
const T2s: Rect = { x: 150, y: 330, w: 60, h: 37.5 };
/** the box on a photo, never drawn smaller than a readable mark */
const boxOn = (r: Rect): Rect => {
  const b = subRect(r, SIGN_BOX);
  const w = Math.max(b.w, 24);
  const h = Math.max(b.h, 15);
  return { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h };
};
// Thyme's zooms per question: one blue column
const ZG_X = 430;
const ZG_BASE = 490;
const ZG_SCALE = 320; // px per zoom per question
// Thyme's accuracy: two bars from zero, and a magnified strip over their tops
const AB_BASE = 490;
const AB_SCALE = 3.3;
const AO_X = 790; // original
const AR_X = 950; // retrained
const AB_W = 120;
const MAG: Rect = { x: 780, y: 118, w: 300, h: 80 };
const MAG_LO = 70.6;
const MAG_HI = 71.8;
// ── line 8: three copies on one slab
const COPY = (i: number): Rect => ({ x: 270 + i * 262, y: 232, w: 216, h: 135 });
// ── lines 9–10
const P9: Rect = { x: 40, y: 100, w: 600, h: 375 };
const V9: Rect = { x: 880, y: 90, w: 300, h: 187.5 };
const C9: Rect = { x: 880, y: 345, w: 300, h: 187.5 };
const BIG: Rect = { x: 260, y: 112, w: 760, h: 475 };
const BIG_BOX = subRect(BIG, SIGN_BOX);
const WIN: Rect = {
  x: BIG_BOX.x + BIG_BOX.w / 2 - 150,
  y: BIG_BOX.y + BIG_BOX.h / 2 - 93.75,
  w: 300,
  h: 187.5,
};
const WIN_COARSE = tiles(SIGN_BOX, 4, 3, 0.05);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const side = tl.channel('side', 0);
  tl.tween(side, 1, { at: 0, dur: 0.9, ease: ease.enter });
  const qIn = tl.channel('qIn', 0);
  tl.tween(qIn, 1, { at: 0.2, dur: 0.8, ease: ease.enter });
  const tally = tl.channel('tally', 0);
  tl.tween(tally, 1, { at: 0.5, dur: 0.6, ease: ease.enter });
  const often = tl.channel('often', 0);
  tl.tween(often, 1, { at: voice.on(0, 'how often'), dur: 0.5, ease: ease.enter });
  tl.tween(often, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  const nearly = tl.channel('nearly', 0);
  tl.tween(nearly, 1, { at: voice.on(1, 'nearly every'), dur: 0.5, ease: ease.enter });
  // the tally prints its count, so the ticks read as nearly all
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(1, 'nearly every question') - 0.05, dur: 0.5, ease: ease.enter });

  // line 2: the zoomed questions as cards; three in four already right, the rest marked as wrong without a zoom
  const t2 = voice.at(2);
  tl.tween(nearly, 0, { at: t2, dur: 0.4, ease: ease.enter });
  tl.tween(count, 0, { at: t2, dur: 0.4, ease: ease.enter });
  tl.tween(qIn, 0, { at: t2, dur: 0.5, ease: ease.enter });
  tl.tween(tally, 0, { at: voice.on(2, 'questions'), dur: 0.5, ease: ease.enter });
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: voice.on(2, 'questions'), dur: 1.4, ease: ease.linear });
  const noZoom = tl.channel('noZoom', 0);
  tl.tween(noZoom, 1, { at: voice.on(2, 'without a zoom'), dur: 0.6, ease: ease.enter });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(2, 'already right') - 0.1, dur: 0.7, ease: ease.linear });
  const rightLbl = tl.channel('rightLbl', 0);
  tl.tween(rightLbl, 1, { at: voice.on(2, 'already right') - 0.05, dur: 0.45, ease: ease.enter });
  const threeIn4 = tl.channel('threeIn4', 0);
  tl.tween(threeIn4, 1, { at: voice.on(2, 'three in four') - 0.05, dur: 0.6, ease: ease.enter });
  const fill34 = tl.channel('fill34', 0);
  tl.tween(fill34, 1, { at: voice.on(2, 'already right') - 0.05, dur: 0.9, ease: ease.move });
  const rest = tl.channel('rest', 0);
  tl.tween(rest, 1, { at: voice.on(2, 'three in four') + 0.3, dur: 0.6, ease: ease.enter });

  // line 3: the unneeded ones pile up, each one more image
  tl.tween(noZoom, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  const pile = tl.channel('pile', 0);
  tl.tween(pile, 1, { at: voice.on(3, 'unneeded') - 0.1, dur: 1.0, ease: ease.move });
  for (const c of [threeIn4, rightLbl, rest]) tl.tween(c, 0, { at: voice.on(3, 'unneeded') - 0.1, dur: 0.5, ease: ease.enter });
  const more = tl.channel('more', 0);
  tl.tween(more, 3, { at: voice.on(3, 'another round'), dur: 1.8, ease: ease.linear });
  const eachLbl = tl.channel('eachLbl', 0);
  tl.tween(eachLbl, 1, { at: voice.on(3, 'another image'), dur: 0.5, ease: ease.enter });

  // line 4: Thyme, retrained: one training photo, twice; the copy slides out shrinking to a quarter, goes blocky on
  // "shrink", and only it gets the box
  const t4 = voice.at(4);
  for (const c of [cards, eachLbl, ticks]) tl.tween(c, 0, { at: t4, dur: 0.5, ease: ease.enter });
  tl.tween(pile, 2, { at: t4, dur: 0.6, ease: ease.enter });
  const train = tl.channel('train', 0);
  tl.tween(train, 1, { at: t4, dur: 1.0, ease: ease.move });
  const copyOut = tl.channel('copyOut', 0);
  tl.tween(copyOut, 1, { at: t4 + 0.5, dur: 1.4, ease: ease.move });
  const thymeLbl = tl.channel('thymeLbl', 0);
  tl.tween(thymeLbl, 1, { at: voice.on(4, 'retrained Thyme') - 0.05, dur: 0.5, ease: ease.enter });
  const blocky = tl.channel('blocky', 0);
  tl.tween(blocky, 1, { at: voice.on(4, 'shrank'), dur: 0.7, ease: ease.move });
  const tags = tl.channel('tags', 0);
  tl.tween(tags, 1, { at: voice.on(4, 'only for'), dur: 0.5, ease: ease.enter });
  const quarter = tl.channel('quarter', 0);
  tl.tween(quarter, 1, { at: voice.on(4, 'a quarter of its width') - 0.05, dur: 0.5, ease: ease.enter });
  const tBox = tl.channel('tBox', 0);
  tl.tween(tBox, 1, { at: voice.on(4, 'without a zoom'), dur: 0.8, ease: ease.draw });

  // line 5: the crop is the only way to the detail; the easy one gets a direct answer
  const tLift = tl.channel('tLift', 0);
  tl.tween(tLift, 1, { at: voice.on(5, 'only way') - 0.05, dur: 1.2, ease: ease.move });
  const easy = tl.channel('easy', 0);
  tl.tween(easy, 1, { at: voice.on(5, 'easy') - 0.05, dur: 0.4, ease: ease.enter });
  const direct = tl.channel('direct', 0);
  tl.tween(direct, 1, { at: voice.on(5, 'direct answer'), dur: 0.6, ease: ease.enter });

  // line 6: Thyme's zooms per question: 0.62 retrained, 0.88 with its original training
  const t6 = voice.at(6);
  for (const c of [tLift, direct, tags, easy, quarter, thymeLbl]) tl.tween(c, 0, { at: t6, dur: 0.5, ease: ease.enter });
  const small = tl.channel('small', 0);
  tl.tween(small, 1, { at: t6, dur: 1.2, ease: ease.move });
  const zg = tl.channel('zg', 0);
  tl.tween(zg, 1, { at: voice.on(6, 'Thyme') - 0.05, dur: 0.6, ease: ease.draw });
  const zv = tl.channel('zv', 0);
  tl.tween(zv, 0.62, { at: voice.on(6, '0.62') - 0.05, dur: 0.7, ease: ease.move });
  const n062 = tl.channel('n062', 0);
  tl.tween(n062, 1, { at: voice.on(6, '0.62') - 0.05, dur: 0.5, ease: ease.enter });
  const n088 = tl.channel('n088', 0);
  tl.tween(n088, 1, { at: voice.on(6, '0.88') - 0.05, dur: 0.5, ease: ease.enter });
  const slide = tl.channel('slide', 0);
  tl.tween(slide, 1, { at: voice.on(6, '0.88') + 0.5, dur: 0.9, ease: ease.move });

  // line 7: Thyme's accuracy, pooled: 70.9 retrained against 71.5 original; the step magnified; not separable from chance
  const tallyDim = tl.channel('tallyDim', 1);
  tl.tween(tallyDim, 0.35, { at: voice.on(7, 'accuracy') - 0.05, dur: 0.6, ease: ease.enter });
  const level = tl.channel('level', 0);
  tl.tween(level, 1, { at: voice.on(7, 'accuracy') - 0.05, dur: 1.0, ease: ease.move });
  const n709 = tl.channel('n709', 0);
  tl.tween(n709, 1, { at: voice.on(7, '70.9') - 0.05, dur: 0.45, ease: ease.enter });
  const n715 = tl.channel('n715', 0);
  tl.tween(n715, 1, { at: voice.on(7, '71.5') - 0.05, dur: 0.45, ease: ease.enter });
  const mag = tl.channel('mag', 0);
  tl.tween(mag, 1, { at: voice.on(7, 'for the original'), dur: 0.9, ease: ease.move });
  const chance = tl.channel('chance', 0);
  tl.tween(chance, 1, { at: voice.on(7, 'from chance') - 0.05, dur: 0.5, ease: ease.enter });

  // line 8: pull back; one copy per method on one slab, each named. On "not the last word" the book's own open
  // question rises beside the slab (not the paper's); it leaves with the slab, before the closing lines
  const t8 = voice.at(8);
  for (const c of [level, n709, n715, mag, chance, zg, n062, n088, train, tBox]) tl.tween(c, 0, { at: t8, dur: 0.6, ease: ease.enter });
  tl.tween(side, 0, { at: t8, dur: 0.6, ease: ease.enter });
  const copies = tl.channel('copies', 0);
  tl.tween(copies, 1, { at: voice.on(8, 'methods'), dur: 1.3, ease: ease.linear });
  const slab = tl.channel('slab', 0);
  tl.tween(slab, 1, { at: voice.on(8, 'methods'), dur: 0.8, ease: ease.enter });
  const sameLbl = tl.channel('sameLbl', 0);
  tl.tween(sameLbl, 1, { at: voice.on(8, 'same model'), dur: 0.5, ease: ease.enter });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(8, 'not the last word') - 0.05, dur: 0.8, ease: ease.move });

  // line 9: the answer: photo, box, view and crop; the pixels come back
  const t9 = voice.at(9);
  for (const c of [copies, slab, sameLbl, open]) tl.tween(c, 0, { at: t9, dur: 0.6, ease: ease.enter });
  const ans = tl.channel('ans', 0);
  tl.tween(ans, 1, { at: t9 + 0.2, dur: 1.0, ease: ease.move });
  const aLift = tl.channel('aLift', 0);
  tl.tween(aLift, 1, { at: voice.on(9, 'Zooming in'), dur: 1.2, ease: ease.move });
  const words = tl.channel('words', 0);
  tl.tween(words, 1, { at: voice.on(9, 'getting back'), dur: 0.6, ease: ease.enter });

  // line 10: the street photo, large; the squeezed view laid over it, the sign a smudge; the box opens a window,
  // and the sign turns sharp on "gets it back"
  const t10 = voice.at(10);
  tl.tween(words, 0, { at: t10, dur: 0.4, ease: ease.enter });
  const last = tl.channel('last', 0);
  tl.tween(last, 1, { at: t10, dur: 1.2, ease: ease.move });
  const over = tl.channel('over', 0);
  tl.tween(over, 1, { at: voice.on(10, 'squeeze') - 0.05, dur: 0.7, ease: ease.move });
  const took = tl.channel('took', 0);
  tl.tween(took, 1, { at: voice.on(10, 'took') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(took, 0, { at: voice.on(10, 'zoom') - 0.05, dur: 0.4, ease: ease.enter });
  const winBox = tl.channel('winBox', 0);
  tl.tween(winBox, 1, { at: voice.on(10, 'zoom') - 0.05, dur: 0.5, ease: ease.draw });
  const win = tl.channel('win', 0);
  tl.tween(win, 1, { at: voice.on(10, 'zoom') + 0.2, dur: 0.8, ease: ease.move });
  const sharp = tl.channel('sharp', 0);
  tl.tween(sharp, 1, { at: voice.on(10, 'gets it back') - 0.1, dur: 0.35, ease: ease.enter });
  const say1 = tl.channel('say1', 0);
  tl.tween(say1, 1, { at: voice.on(10, 'squeeze') - 0.05, dur: 0.5, ease: ease.enter });
  // the second half types in from "zoom" and is complete on "gets it back", as the sign turns sharp; it stays
  const say2 = tl.channel('say2', 0);
  tl.tween(say2, 1, { at: voice.on(10, 'zoom') - 0.05, dur: voice.on(10, 'gets it back') - voice.on(10, 'zoom') + 0.05, ease: ease.linear });

  return {
    tl, clock, side, qIn, tally, often, nearly, cards, noZoom, ticks, rightLbl, threeIn4, pile, more, eachLbl, train,
    copyOut, thymeLbl, blocky, tags, quarter, easy, tBox, tLift, direct, small, zg, zv, n062, n088, slide, tallyDim, level, n709, n715, mag,
    chance, copies, slab, sameLbl, ans, aLift, words, last, over, took, winBox, win, sharp, say1, say2, count, fill34, rest, open,
  };
}
const scene = buildScene();

/** a picture of either kind, whole or a region of it */
function Pic({ kind, id, r, src, opacity = 1 }: { kind: 'street' | 'every'; id: string; r: Rect; src?: Rect; opacity?: number }) {
  return kind === 'street' ? (
    <g opacity={opacity}>
      <PhotoWindow pre={PRE} id={id} r={r} src={src} />
      <PhotoFrame r={r} />
    </g>
  ) : (
    <Everyday pre={PRE} id={id} r={r} src={src} opacity={opacity} />
  );
}
/** dark words printed on a bar, without the halo that labels on the stage carry */
function OnBar({ x, y, text, size, opacity = 1, weight = 700 }: { x: number; y: number; text: string; size: number; opacity?: number; weight?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={weight} fontSize={size} fill="#0b1118" opacity={opacity}>
      {text}
    </text>
  );
}
const boxIn = (kind: Pic, r: Rect) => (kind === 'street' ? subRect(r, SIGN_BOX) : mugRect(r));
const srcOf = (kind: Pic) => (kind === 'street' ? SIGN_BOX : MUG_BOX);
const kindOf = (p: Pic): 'street' | 'every' => (p === 'street' ? 'street' : 'every');

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: { key: string }) => s.get(c as never) as T;
  const t = g<number>(scene.clock);
  const tw = (t / 83) * Math.PI * 2;
  const cam = { x: 640 + 2.5 * Math.sin(tw * 6), y: 360 + 2 * Math.cos(tw * 4), k: 1 + 0.003 * Math.sin(tw * 8) };
  const breathe = 0.6 + 0.25 * Math.sin(tw * 28);

  // lines 0–1: the current question picture, the flashing box, the crop that flies into the tally
  const qIn = g<number>(scene.qIn);
  let cur = 0;
  EVENTS.forEach((e, i) => {
    if (t >= e.t - 0.25) cur = i;
  });
  const ev = EVENTS[cur];
  const qKind: Pic = t < EVENTS[0].t - 0.25 ? 'every' : ev.pic;
  const qR = PIC_R[qKind];
  const local = (t - ev.t) / ev.dur;
  const boxDraw = t < ev.t ? 0 : span(local, 0, 0.35);
  const fly = span(local, 0.35, 1);
  const done = EVENTS.filter((e) => t >= e.t + e.dur).length;
  const tallyOp = g<number>(scene.tally);
  const markTo: Rect = { x: markX(cur) - 2, y: TALLY_Y, w: 5, h: 56 };
  const flyR = lerpRect(boxIn(qKind, qR), markTo, smooth(fly));

  // line 2–3: cards and the pile
  const cards = g<number>(scene.cards);
  const ticks = g<number>(scene.ticks);
  const pile = g<number>(scene.pile);
  const more = g<number>(scene.more);
  const noZoom = g<number>(scene.noZoom);
  const rightIdx = [0, 1, 3];

  // lines 4–6: the training photo, twice: sharp at full size; a copy slides out at a quarter size and goes blocky
  const train = smooth(g<number>(scene.train));
  const copyOut = smooth(g<number>(scene.copyOut));
  const small = smooth(g<number>(scene.small));
  const blocky = g<number>(scene.blocky);
  const t1 = lerpRect(lerpRect(SIDE, T1, train), T1s, small);
  const t2Home = lerpRect(T2, T2s, small);
  const t2 = lerpRect(t1, t2Home, copyOut);
  const t2Box = boxOn(t2);
  const tBox = g<number>(scene.tBox);
  const tLift = smooth(g<number>(scene.tLift));
  const tCropR = lerpRect(t2Box, TCROP, tLift);

  // line 6: Thyme's zooms per question
  const zg = g<number>(scene.zg);
  const zv = g<number>(scene.zv);
  const n088 = g<number>(scene.n088);
  const slide = g<number>(scene.slide);
  const tallyDim = g<number>(scene.tallyDim);

  // line 7: accuracy bars from zero, and the magnified strip over their tops
  const level = smooth(g<number>(scene.level));
  const mag = smooth(g<number>(scene.mag));
  const yo = AB_BASE - 71.5 * AB_SCALE * level;
  const yr = AB_BASE - 70.9 * AB_SCALE * level;
  const bandTop = AB_BASE - MAG_HI * AB_SCALE;
  const bandBot = AB_BASE - MAG_LO * AB_SCALE;
  const magR = lerpRect({ x: MAG.x, y: bandTop, w: MAG.w, h: bandBot - bandTop }, MAG, mag);
  const magYs = (v: number) => magR.y + magR.h - ((v - MAG_LO) / (MAG_HI - MAG_LO)) * magR.h;

  // lines 9–10
  const ans = smooth(g<number>(scene.ans));
  const last = smooth(g<number>(scene.last));
  const over = smooth(g<number>(scene.over));
  const photoR = lerpRect(P9, BIG, last);
  const viewR = lerpRect(V9, BIG, over);
  const aLift = smooth(g<number>(scene.aLift));
  const pBox = subRect(photoR, SIGN_BOX);
  const cropR = lerpRect(subRect(P9, SIGN_BOX), C9, aLift);
  const win = smooth(g<number>(scene.win));
  const winR = lerpRect(BIG_BOX, WIN, win);
  const sharp = g<number>(scene.sharp);
  const took = g<number>(scene.took);
  const winBox = g<number>(scene.winBox);

  const sideOp = g<number>(scene.side) * (1 - train) * 0.55;

  return (
    <>
      <StreetDefs pre={PRE} />
      <EverydayDefs pre={PRE} />
      <Camera {...cam}>
        {/* the street, waiting at one side */}
        <Group opacity={sideOp}>
          <PhotoWindow pre={PRE} id="side" r={SIDE} />
          <PhotoFrame r={SIDE} />
          <FocusBox r={subRect(SIDE, SIGN_BOX)} draw={1} glow={0.3} />
        </Group>

        {/* lines 0–1: the question picture, the box, the crop flying into the tally */}
        <Group opacity={qIn}>
          <Pic kind={kindOf(qKind)} id="q" r={qR} />
          <FocusBox r={boxIn(qKind, qR)} draw={boxDraw} opacity={1 - span(local, 0.85, 1)} glow={0.7} />
          {fly > 0 && fly < 1 && (
            <g>
              <Pic kind={kindOf(qKind)} id="fly" r={flyR} src={srcOf(qKind)} opacity={1 - span(fly, 0.7, 1)} />
              <rect x={flyR.x} y={flyR.y} width={flyR.w} height={flyR.h} fill="none" stroke={CROP} strokeWidth={2} opacity={1 - span(fly, 0.85, 1)} />
            </g>
          )}
        </Group>
        <Group opacity={tallyOp}>
          {Array.from({ length: done }, (_, i) =>
            (i + 1) % 5 === 0 ? (
              <line key={i} x1={markX(i - 4) - 8} y1={TALLY_Y + 50} x2={markX(i - 1) + 10} y2={TALLY_Y + 6} stroke={CROP} strokeWidth={5} strokeLinecap="round" />
            ) : (
              <line key={i} x1={markX(i)} y1={TALLY_Y} x2={markX(i)} y2={TALLY_Y + 56} stroke={CROP} strokeWidth={5} strokeLinecap="round" />
            ),
          )}
        </Group>

        {/* line 2: the zoomed questions, as cards */}
        {cards > 0 &&
          CARD_SRC.map((c, i) => {
            const u = clamp(cards * 2 - i * 0.33);
            if (u <= 0) return null;
            const toPile = RIGHT[i] ? smooth(clamp(pile * 1.6 - rightIdx.indexOf(i) * 0.3)) : 0;
            const home = CARD(i);
            const pileR = { ...PILE, x: PILE.x + rightIdx.indexOf(i) * 6, y: PILE.y - rightIdx.indexOf(i) * 14 };
            const r0 = lerpRect({ x: TALLY_X + 40, y: TALLY_Y, w: 16, h: 10 }, home, smooth(u));
            const r = lerpRect(r0, pileR, toPile);
            const op = pile > 1 ? 2 - pile : 1;
            const tick = clamp(ticks * 2.2 - rightIdx.indexOf(i) * 0.5);
            return (
              <g key={i} opacity={op}>
                <Lift r={r} opacity={smooth(u)} />
                <Pic kind={c.pic} id={`card${i}`} r={r} src={c.src} />
                <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke={toPile > 0.5 ? BAD : RIGHT[i] ? CROP : BOX} strokeWidth={2.5} />
                {!RIGHT[i] && <FocusBox r={{ x: r.x - 6, y: r.y - 6, w: r.w + 12, h: r.h + 12 }} draw={ticks} glow={0.8} />}
                {/* the one it got wrong without a zoom */}
                {!RIGHT[i] && (
                  <path d={`M${r.x + r.w / 2 - 12},${r.y - 46} l24,24 m0,-24 l-24,24`} stroke={BAD} strokeWidth={5} strokeLinecap="round" fill="none" opacity={clamp(ticks * 2 - 1) * (1 - toPile)} />
                )}
                {RIGHT[i] && <Check x={r.x + r.w / 2} y={r.y - 34} r={20} p={tick} color={INK} opacity={1 - toPile} />}
              </g>
            );
          })}
        {/* DeepEyes, right without a zoom: a thin bar to scale, 73.97 in 100; the rest, wrong without it, in rose */}
        <Group opacity={g<number>(scene.rightLbl)}>
          <rect x={360} y={420} width={718} height={10} rx={5} fill="#2a3442" />
          <rect x={360 + 718 * 0.7397} y={420} width={718 * (1 - 0.7397)} height={10} rx={5} fill={BAD} fillOpacity={0.55} opacity={g<number>(scene.rest)} />
          <rect x={360} y={420} width={718 * 0.7397 * g<number>(scene.fill34)} height={10} rx={5} fill={INK} />
        </Group>
        {/* the pile grows: one more image each time */}
        {more > 0 &&
          Array.from({ length: 3 }, (_, i) => {
            const u = clamp(more - i);
            if (u <= 0) return null;
            const r = { ...PILE, x: PILE.x + (3 + i) * 6, y: lerp(PILE.y - 200, PILE.y - (3 + i) * 14, smooth(u)) };
            return (
              <g key={i} opacity={pile > 1 ? 2 - pile : smooth(u)}>
                <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#18222d" stroke={BAD} strokeWidth={2.5} />
              </g>
            );
          })}

        {/* lines 4–6: one training photo: sharp at full size, and a copy at a quarter of its width and height */}
        <Group opacity={train}>
          <PhotoWindow pre={PRE} id="t1" r={t1} />
          <PhotoFrame r={t1} />
          {copyOut > 0.001 && (
            <g>
              <line
                x1={lerp(t1.x + t1.w, t1.x + t1.w / 2, small)}
                y1={lerp(t1.y + t1.h / 2, t1.y + t1.h, small)}
                x2={lerp(t2.x, t2.x + t2.w / 2, small)}
                y2={lerp(t2.y + t2.h / 2, t2.y, small)}
                stroke={MUTED} strokeOpacity={0.7 * span(copyOut, 0.3, 1)} strokeWidth={1.2} />
              <PhotoWindow pre={PRE} id="t2" r={t2} opacity={1 - blocky} />
              <TileView t={VIEWS[16]} r={t2} opacity={blocky} />
              <PhotoFrame r={t2} color="#6b7f93" />
            </g>
          )}
          <FocusBox r={t2Box} draw={tBox} glow={breathe} width={2} />
          <Check x={t1.x + t1.w / 2} y={t1.y + t1.h / 2} r={32} p={g<number>(scene.direct)} />
        </Group>
        <Group opacity={tLift > 0.001 ? 1 : 0}>
          <line x1={t2Box.x + t2Box.w} y1={t2Box.y + t2Box.h / 2} x2={tCropR.x} y2={tCropR.y + tCropR.h / 2} stroke={CROP} strokeOpacity={0.5 * tLift} strokeWidth={1.2} />
          <Lift r={tCropR} opacity={tLift} />
          <PhotoWindow pre={PRE} id="tcrop" r={tCropR} src={SIGN_BOX} />
          <CropFrame r={tCropR} opacity={tLift} />
        </Group>

        {/* line 6: Thyme's zooms per question, one blue column */}
        <Group opacity={zg * tallyDim}>
          <line x1={ZG_X} y1={ZG_BASE} x2={ZG_X} y2={ZG_BASE - 294 * zg} stroke="#56677a" strokeWidth={1.5} />
          <line x1={ZG_X - 14} y1={ZG_BASE} x2={ZG_X + 14} y2={ZG_BASE} stroke={MUTED} strokeWidth={2} />
          <rect x={ZG_X - 8} y={ZG_BASE - Math.max(0.8, zv * ZG_SCALE)} width={16} height={Math.max(0.8, zv * ZG_SCALE)} rx={3} fill={BOX} />
          <Group opacity={n088}>
            <line x1={ZG_X - 22} y1={ZG_BASE - 0.88 * ZG_SCALE} x2={ZG_X + 22} y2={ZG_BASE - 0.88 * ZG_SCALE} stroke={MUTED} strokeWidth={2.5} strokeDasharray="5 4" />
            <rect x={ZG_X - 8} y={ZG_BASE - 0.88 * ZG_SCALE} width={16} height={(0.88 - 0.62) * ZG_SCALE} fill="none" stroke={MUTED} strokeWidth={1.5} strokeDasharray="4 3" />
          </Group>
          {slide > 0 && (
            <g opacity={Math.sin(Math.PI * clamp(slide)) * 0.9}>
              <line x1={ZG_X - 40} y1={ZG_BASE - 0.88 * ZG_SCALE + 8} x2={ZG_X - 40} y2={lerp(ZG_BASE - 0.88 * ZG_SCALE + 8, ZG_BASE - 0.62 * ZG_SCALE - 10, slide)} stroke={INK} strokeWidth={3} />
              <Head x={ZG_X - 40} y={lerp(ZG_BASE - 0.88 * ZG_SCALE + 8, ZG_BASE - 0.62 * ZG_SCALE - 4, slide)} ang={Math.PI / 2} size={13} />
            </g>
          )}
        </Group>

        {/* line 7: Thyme's accuracy, bars from zero; the step at their tops, magnified */}
        <Group opacity={level > 0.001 ? 1 : 0}>
          <line x1={AO_X - 20} y1={AB_BASE} x2={AR_X + AB_W + 20} y2={AB_BASE} stroke={MUTED} strokeWidth={2} />
          <rect x={AO_X} y={yo} width={AB_W} height={AB_BASE - yo} rx={3} fill="#8796a6" />
          <rect x={AR_X} y={yr} width={AB_W} height={AB_BASE - yr} rx={3} fill={BOX} />
        </Group>
        {mag > 0.001 && (
          <g>
            {/* the band at true size, and the lines that carry it up into the strip */}
            <rect x={MAG.x} y={bandTop - 1} width={MAG.w} height={bandBot - bandTop + 2} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={1} strokeDasharray="4 3" />
            <line x1={MAG.x} y1={bandTop - 1} x2={magR.x} y2={magR.y + magR.h} stroke={INK} strokeOpacity={0.45} strokeWidth={1} strokeDasharray="4 3" />
            <line x1={MAG.x + MAG.w} y1={bandTop - 1} x2={magR.x + magR.w} y2={magR.y + magR.h} stroke={INK} strokeOpacity={0.45} strokeWidth={1} strokeDasharray="4 3" />
            <rect x={magR.x} y={magR.y} width={magR.w} height={magR.h} fill="#0b1219" stroke={INK} strokeOpacity={0.8} strokeWidth={1.5} />
            <rect x={AO_X} y={magYs(71.5)} width={AB_W} height={magR.y + magR.h - magYs(71.5)} fill="#8796a6" />
            <rect x={AR_X} y={magYs(70.9)} width={AB_W} height={magR.y + magR.h - magYs(70.9)} fill={BOX} />
            <line x1={AO_X + AB_W} y1={magYs(71.5)} x2={AR_X + AB_W} y2={magYs(71.5)} stroke="#8796a6" strokeWidth={1.2} strokeDasharray="3 3" opacity={mag} />
            <line x1={AR_X + AB_W / 2} y1={magYs(71.5) + 3} x2={AR_X + AB_W / 2} y2={magYs(70.9) - 3} stroke={INK} strokeWidth={2} opacity={mag} />
          </g>
        )}

        {/* line 8: one copy per method, all on one slab */}
        <Group opacity={g<number>(scene.slab)}>
          <path d="M210 400 L1070 400 L1110 446 L170 446 Z" fill="#1b2633" stroke="#5d7084" strokeWidth={1.5} />
          <path d="M170 446 L1110 446 L1110 462 L170 462 Z" fill="#111922" stroke="#5d7084" strokeWidth={1.2} />
        </Group>
        {[0, 1, 2].map((i) => {
          const u = clamp(g<number>(scene.copies) * 2 - i * 0.4);
          if (u <= 0) return null;
          const r = COPY(i);
          const rr = { ...r, y: r.y - 40 * (1 - smooth(u)) };
          return (
            <g key={i} opacity={smooth(u) * (g<number>(scene.slab) > 0 ? 1 : 0)}>
              <rect x={rr.x + 10} y={rr.y + rr.h + 6} width={rr.w - 20} height={10} rx={5} fill="#000" opacity={0.4} />
              <PhotoWindow pre={PRE} id={`copy${i}`} r={rr} />
              <PhotoFrame r={rr} />
              <FocusBox r={subRect(rr, SIGN_BOX)} draw={1} glow={0.6} />
            </g>
          );
        })}

        {/* line 8: the book's open question, a sky-blue mark rising beside the slab */}
        {(() => {
          const o = g<number>(scene.open);
          if (o <= 0.001) return null;
          const y = lerp(470, 424, smooth(clamp(o)));
          return (
            <g opacity={clamp(o * 2)}>
              <circle cx={1168} cy={y - 22} r={34} fill={BOX} opacity={0.12} />
              <text x={1168} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={64} fill={BOX}>
                ?
              </text>
            </g>
          );
        })()}

        {/* lines 9–10: the answer, then the street large, the squeezed view over it, and the box as a window */}
        <Group opacity={ans}>
          <PhotoWindow pre={PRE} id="ansphoto" r={photoR} lit={sharp} />
          <PhotoFrame r={photoR} />
          <TileView t={VIEWS[32]} r={viewR} />
          <rect x={viewR.x} y={viewR.y} width={viewR.w} height={viewR.h} fill="none" stroke="#7d8d9e" strokeWidth={1.5} />
          <FocusBox r={pBox} draw={1} glow={breathe} opacity={1 - last} />
          <FocusBox r={subRect(viewR, SIGN_BOX)} draw={1} glow={0.5} opacity={1 - last} />
          {/* the crop, which goes when the street grows */}
          <Group opacity={aLift > 0.001 ? 1 - last : 0}>
            <line x1={pBox.x + pBox.w} y1={pBox.y + pBox.h / 2} x2={cropR.x} y2={cropR.y + cropR.h / 2} stroke={CROP} strokeOpacity={0.5 * aLift} strokeWidth={1.2} />
            <Lift r={cropR} opacity={aLift} />
            <PhotoWindow pre={PRE} id="anscrop" r={cropR} src={SIGN_BOX} />
            <CropFrame r={cropR} opacity={aLift} />
          </Group>
          {/* what the squeeze took: the sign, a smudge in the view */}
          {took > 0.001 && (
            <circle cx={BIG_BOX.x + BIG_BOX.w / 2} cy={BIG_BOX.y + BIG_BOX.h / 2} r={lerp(70, 50, took)} fill="none" stroke={BAD} strokeWidth={3} opacity={took} />
          )}
          {/* the box opens like a window: the enlarged smudge first, then the original, sharp */}
          {win > 0.001 && (
            <g>
              <Lift r={winR} opacity={win} />
              <TileView t={WIN_COARSE} r={winR} opacity={1 - sharp} />
              <PhotoWindow pre={PRE} id="win" r={winR} src={SIGN_BOX} opacity={sharp} lit={sharp} />
            </g>
          )}
          <FocusBox r={winR} draw={winBox} glow={0.6 + 0.5 * sharp} width={2.4} />
        </Group>
      </Camera>

      {/* words */}
      <Label x={TALLY_X + 70} y={TALLY_Y - 28} text="how often?" size={34} opacity={g<number>(scene.often)} />
      <Label x={640} y={74} text="DeepEyes: nearly every question" size={32} opacity={g<number>(scene.nearly)} />
      <Group opacity={g<number>(scene.count) * tallyOp}>
        <Label x={TALLY_X - 6} y={TALLY_Y + 96} text="zoomed on:" size={24} anchor="start" color="#c7d3df" weight={500} />
        <Label x={TALLY_X - 6} y={TALLY_Y + 128} text="100.00% of questions" size={26} anchor="start" />
      </Group>
      <Label x={CARD(0).x} y={CARD(0).y + CARD(0).h + 44} text="same model, no zoom" size={26} anchor="start" color={MUTED} opacity={noZoom} />
      <Group opacity={g<number>(scene.rightLbl)}>
        <Label x={340} y={434} text="DeepEyes" size={26} anchor="end" />
        <Label x={1078} y={404} text="right without a zoom" size={28} anchor="end" color={MUTED} />
      </Group>
      <Label x={1078} y={464} text="wrong without it: about 1 in 4" size={24} anchor="end" color={BAD} opacity={g<number>(scene.rest)} />
      <Label x={360} y={398} text="three in four" size={72} anchor="start" weight={700} opacity={g<number>(scene.threeIn4)} />
      <Label x={PILE.x + PILE.w / 2} y={PILE.y + PILE.h + 44} text="one more image" size={28} color={BAD} opacity={g<number>(scene.eachLbl)} />
      <Label x={420} y={124} text="Thyme, retrained" size={32} opacity={g<number>(scene.thymeLbl)} />
      <Label x={T1.x + T1.w / 2} y={T1.y - 16} text="easy" size={28} opacity={g<number>(scene.easy)} />
      <Label x={T2.x + T2.w / 2} y={T2.y - 18} text="needs zoom" size={28} color={BOX} opacity={g<number>(scene.tags)} />
      <Label x={T2.x + T2.w / 2} y={T2.y + T2.h + 34} text="quarter size" size={24} color={MUTED} weight={500} opacity={g<number>(scene.quarter)} />
      <Label x={T1.x + T1.w / 2} y={T1.y + T1.h + 44} text="direct answer" size={28} color={GOOD} opacity={g<number>(scene.direct)} />
      <Group opacity={zg * tallyDim}>
        <Label x={ZG_X} y={150} text="Thyme" size={32} />
        <Label x={ZG_X} y={178} text="zooms per question" size={22} color={MUTED} />
      </Group>
      <Group opacity={g<number>(scene.n062) * tallyDim}>
        <Label x={ZG_X + 36} y={ZG_BASE - 0.62 * ZG_SCALE + 28} text="0.62" size={84} anchor="start" weight={700} color={BOX} />
        <Label x={ZG_X + 38} y={ZG_BASE - 0.62 * ZG_SCALE + 76} text="retrained" size={28} anchor="start" color={BOX} />
      </Group>
      {/* "original" means the original training here, never the full photo */}
      <Group opacity={n088 * tallyDim}>
        <Label x={ZG_X + 36} y={ZG_BASE - 0.88 * ZG_SCALE + 8} text="0.88:" size={34} anchor="start" weight={700} color={MUTED} />
        <Label x={ZG_X + 134} y={ZG_BASE - 0.88 * ZG_SCALE + 8} text="original training" size={24} anchor="start" color={MUTED} />
      </Group>
      <Group opacity={level > 0.001 ? 1 : 0}>
        <OnBar x={AO_X + AB_W / 2} y={AB_BASE - 44} text="original" size={22} weight={600} opacity={level} />
        <OnBar x={AO_X + AB_W / 2} y={AB_BASE - 18} text="training" size={22} weight={600} opacity={level} />
        <OnBar x={AR_X + AB_W / 2} y={AB_BASE - 18} text="retrained" size={22} weight={600} opacity={level} />
      </Group>
      <OnBar x={AO_X + AB_W / 2} y={AB_BASE - 71.5 * AB_SCALE + 52} text="71.5" size={44} opacity={g<number>(scene.n715)} />
      <OnBar x={AR_X + AB_W / 2} y={AB_BASE - 70.9 * AB_SCALE + 52} text="70.9" size={44} opacity={g<number>(scene.n709)} />
      <Label x={AR_X + AB_W + 24} y={AB_BASE - 120} text="accuracy" size={26} anchor="start" color={MUTED} opacity={level} />
      <Label x={MAG.x + MAG.w / 2} y={MAG.y - 14} text="tops, magnified: 0.6 points apart" size={24} opacity={mag} />
      <Label x={MAG.x + MAG.w / 2} y={MAG.y - 48} text="gap: not separable from chance" size={24} opacity={g<number>(scene.chance)} />
      <Label x={1200} y={506} text="open: would another base model agree?" size={24} anchor="end" color={BOX} opacity={g<number>(scene.open)} />
      <Group opacity={g<number>(scene.sameLbl)}>
        <Label x={640} y={436} text="same model" size={30} />
      </Group>
      {['Thyme', 'DeepEyes', 'Chain-of-Focus'].map((name, i) => (
        <Label key={name} x={COPY(i).x + COPY(i).w / 2} y={COPY(i).y - 18} text={name} size={26} opacity={clamp(g<number>(scene.copies) * 2 - i * 0.4) * (g<number>(scene.slab) > 0 ? 1 : 0)} />
      ))}
      <Label x={V9.x + V9.w / 2} y={(V9.y + V9.h + C9.y) / 2 + 12} text="a way to get pixels back" size={30} opacity={g<number>(scene.words)} />
      <Label x={636} y={84} text="the squeeze took it," size={30} anchor="end" opacity={g<number>(scene.say1)} />
      <Label x={644} y={84} text={typed('the zoom gets it back', g<number>(scene.say2))} size={30} anchor="start" />
    </>
  );
}

export const vizScene = () => scene;
