// What the Zoom Adds, chapter 2: the crop is swapped for the whole photo or a black square and one accuracy ruler
// barely moves; with the zoom off a general test gains a little, with it on a huge-photo test gains 6.45 points.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  BlackSquare,
  CROP,
  CropFrame,
  Cross,
  Everyday,
  EverydayDefs,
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
  ZoomSwitch,
  clamp,
  lerp,
  lerpRect,
  mugRect,
  smooth,
  span,
  subRect,
} from './cast';
import type { Rect } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const PRE = 'what-the-zoom-adds-2';

// layouts: where the street (s), the cup-and-window picture (e) and the slot sit
const S_MAIN: Rect = { x: 40, y: 70, w: 720, h: 450 };
const SLOT_MAIN: Rect = { x: 810, y: 170, w: 400, h: 250 };
const E_PAIR: Rect = { x: 40, y: 110, w: 352, h: 220 };
const S_PAIR: Rect = { x: 424, y: 96, w: 400, h: 250 };
const SLOT_PAIR: Rect = { x: 872, y: 110, w: 352, h: 220 };
const E_OFF: Rect = { x: -420, y: 110, w: 352, h: 220 };
const S_LOOK: Rect = { x: 400, y: 104, w: 480, h: 300 };
const E_FINAL: Rect = { x: 60, y: 190, w: 400, h: 250 };
const S_FINAL: Rect = { x: 520, y: 130, w: 700, h: 437.5 };
const S_GAP: Rect = { x: 40, y: 80, w: 560, h: 350 };
const V_GAP: Rect = { x: 880, y: 80, w: 320, h: 200 };

type Layout = { s: Rect; e: Rect; eOp: number; slot: Rect };
const L_MAIN: Layout = { s: S_MAIN, e: E_OFF, eOp: 0, slot: SLOT_MAIN };
const L_PAIR: Layout = { s: S_PAIR, e: E_PAIR, eOp: 1, slot: SLOT_PAIR };
const L_LOOK: Layout = { s: S_LOOK, e: E_OFF, eOp: 0, slot: SLOT_PAIR };
const L_FINAL: Layout = { s: S_FINAL, e: E_FINAL, eOp: 1, slot: SLOT_PAIR };
const L_GAP: Layout = { s: S_GAP, e: E_OFF, eOp: 0, slot: SLOT_PAIR };

// one ruler for every gauge in the chapter: 0 to 7 points
const RX0 = 260;
const PX = 90; // px per point
const RY = 468;
const NX = 915; // where the spoken number sits
const NY = RY + 16;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: D, ease: ease.linear });
  const lay = tl.channel<Layout>('lay', L_MAIN);
  const enter = tl.channel('enter', 0);
  tl.tween(enter, 1, { at: 0, dur: 0.5, ease: ease.enter });

  // which picture is lit: 0 the street, 1 the cup and window
  const focus = tl.channel('focus', 0);
  const sBox = tl.channel('sBox', 0);
  const sGlow = tl.channel('sGlow', 0);
  const eBox = tl.channel('eBox', 0);
  const eGlow = tl.channel('eGlow', 0);
  // the slot and what is in it
  const slotOp = tl.channel('slotOp', 1);
  const crop = tl.channel('crop', 1);
  const cropDrop = tl.channel('cropDrop', 0);
  const xCrop = tl.channel('xCrop', 0);
  const whole = tl.channel('whole', 0);
  const black = tl.channel('black', 0);
  const link = tl.channel('link', 0);
  const slotLbl = tl.channel('slotLbl', 0);
  const header = tl.channel('header', 0);
  // the ruler and what is on it
  const ruler = tl.channel('ruler', 0);
  const val = tl.channel('val', 0);
  const stubDE = tl.channel('stubDE', 0);
  const stubCF = tl.channel('stubCF', 0);
  const n004 = tl.channel('n004', 0);
  const nUnder = tl.channel('nUnder', 0);
  const n645 = tl.channel('n645', 0);
  const nQ = tl.channel('nQ', 0);
  const barLbl6 = tl.channel('barLbl6', 0);
  const barLbl7 = tl.channel('barLbl7', 0);
  // tags naming the two kinds of test
  const tagE = tl.channel('tagE', 0);
  const tagS = tl.channel('tagS', 0);
  const tagLook = tl.channel('tagLook', 0);

  // line 0: the loop from chapter 1, briefly: the box draws on the sign and the sharp crop lifts into the slot; then
  // pieces are taken away: the crop breaks into blocks that drift out, and the slot waits empty
  const cropLift = tl.channel('cropLift', 0);
  tl.tween(sBox, 1, { at: 0.05, dur: 0.45, ease: ease.draw });
  tl.tween(link, 1, { at: 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(cropLift, 1, { at: 0.2, dur: 0.75, ease: ease.move });
  const shatter = tl.channel('shatter', 0);
  const tBreak = voice.on(0, 'away');
  tl.tween(shatter, 1, { at: tBreak, dur: 1.5, ease: ease.linear });
  tl.set(crop, 0, tBreak + 1.5);
  tl.set(shatter, 0, tBreak + 1.52);
  tl.tween(link, 0.35, { at: tBreak, dur: 0.6, ease: ease.enter });

  // line 1: the box again; what comes back isn't the crop: the whole photo, then a black square
  tl.set(sBox, 0, voice.on(1, 'draws') - 0.02);
  tl.tween(sBox, 1, { at: voice.on(1, 'draws'), dur: 0.9, ease: ease.draw });
  tl.tween(header, 1, { at: voice.on(1, 'what comes back') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(link, 1, { at: voice.on(1, 'what comes back'), dur: 0.4, ease: ease.enter });
  tl.set(cropDrop, 0, voice.on(1, "isn't") - 0.02);
  tl.tween(crop, 1, { at: voice.on(1, "isn't"), dur: 0.3, ease: ease.enter });
  tl.tween(slotLbl, 1, { at: voice.on(1, "isn't"), dur: 0.3, ease: ease.enter });
  tl.tween(xCrop, 1, { at: voice.on(1, 'crop'), dur: 0.45, ease: ease.enter });
  tl.tween(whole, 1, { at: voice.on(1, 'whole photo') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(xCrop, 0, { at: voice.on(1, 'whole photo') - 0.05, dur: 0.3, ease: ease.enter });
  tl.set(crop, 0, voice.on(1, 'whole photo') + 0.45);
  tl.tween(black, 1, { at: voice.on(1, 'black square') - 0.05, dur: 0.45, ease: ease.enter });

  // line 2: two predictions on two pictures
  tl.tween(lay, L_PAIR, { at: voice.on(2, 'logic'), dur: 1.2, ease: ease.move });
  for (const c of [header, slotLbl, whole, black, link]) tl.tween(c, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  const pLbl1 = tl.channel('pLbl1', 0);
  tl.tween(pLbl1, 1, { at: voice.on(2, 'reasoning step'), dur: 0.5, ease: ease.enter });
  tl.tween(pLbl1, 0, { at: voice.on(2, 'supplies pixels'), dur: 0.4, ease: ease.enter });
  const pLbl2 = tl.channel('pLbl2', 0);
  tl.tween(pLbl2, 1, { at: voice.on(2, 'supplies pixels'), dur: 0.5, ease: ease.enter });
  const downE = tl.channel('downE', 0);
  const downS = tl.channel('downS', 0);
  tl.tween(downE, 1, { at: voice.on(2, 'hurt everywhere'), dur: 0.6, ease: ease.pop });
  tl.tween(downS, 1, { at: voice.on(2, 'hurt everywhere'), dur: 0.6, ease: ease.pop });
  tl.tween(downE, 0, { at: voice.on(2, 'hurt only'), dur: 0.6, ease: ease.enter });
  tl.tween(downS, 1.35, { at: voice.on(2, 'hurt only'), dur: 0.7, ease: ease.pop });
  for (const c of [pLbl2, downS]) tl.tween(c, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });

  // line 3: two kinds of test, named; on the nine general ones the slot swaps and the ruler moves a hairline
  tl.tween(tagE, 1, { at: voice.on(3, 'nine general') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tagS, 1, { at: voice.on(3, 'four with huge') - 0.05, dur: 0.5, ease: ease.enter });
  const examples = tl.channel('examples', 0);
  tl.tween(examples, 1, { at: voice.on(3, 'nine general') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(examples, 0, { at: voice.on(3, 'points') - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(focus, 1, { at: voice.on(3, 'On the nine'), dur: 0.7, ease: ease.move });
  tl.tween(eBox, 1, { at: voice.on(3, 'On the nine'), dur: 0.8, ease: ease.draw });
  tl.tween(link, 1, { at: voice.on(3, 'swapping'), dur: 0.4, ease: ease.enter });
  tl.tween(crop, 1, { at: voice.on(3, 'swapping'), dur: 0.4, ease: ease.enter });
  tl.tween(slotLbl, 1, { at: voice.on(3, 'swapping'), dur: 0.4, ease: ease.enter });
  // "crop" leaves before the slot changes, so only "whole photo" is written while the whole picture shows
  const cropOff = tl.channel('cropOff', 0);
  tl.tween(cropOff, 1, { at: voice.on(3, 'whole photo') - 0.4, dur: 0.3, ease: ease.enter });
  tl.tween(whole, 1, { at: voice.on(3, 'whole photo') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(black, 1, { at: voice.on(3, 'black square') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ruler, 1, { at: voice.on(3, 'accuracy') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(val, 0.04, { at: voice.on(3, '0.04') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(n004, 1, { at: voice.on(3, '0.04') - 0.05, dur: 0.5, ease: ease.enter });
  // the slot keeps cycling, whole photo then black square, while the needle stays on its hairline
  const cycle = [
    voice.end(3) - 1.2,
    voice.at(4) + 0.4,
    voice.at(4) + 2.2,
    voice.on(4, 'black square') - 0.05,
    voice.on(4, 'once'),
    voice.on(4, 'box it states') - 0.1,
  ];
  cycle.forEach((t, i) => tl.tween(black, i % 2 === 0 ? 0 : 1, { at: t, dur: 0.35, ease: ease.enter }));
  // the slot's name is written only while the narrator names what is in it
  tl.tween(slotLbl, 0, { at: cycle[0] - 0.35, dur: 0.35, ease: ease.enter });
  tl.tween(slotLbl, 1, { at: voice.on(4, 'black square') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(slotLbl, 0, { at: cycle[4] - 0.35, dur: 0.35, ease: ease.enter });

  // line 4: the same black square on the huge-photo tile for one beat, and its hairline under a point; then the
  // authors' hedged reading, and the stated box glows
  const sBlack = tl.channel('sBlack', 0);
  tl.tween(sBlack, 1, { at: voice.on(4, 'black square') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(sBlack, 0, { at: voice.on(4, 'black square') + 1.0, dur: 0.35, ease: ease.enter });
  const huge = tl.channel('huge', 0);
  tl.tween(huge, 1, { at: voice.on(4, 'black square') - 0.05, dur: 0.6, ease: ease.move });
  const enough = tl.channel('enough', 0);
  tl.tween(enough, 1, { at: voice.on(4, 'hypothesize') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(eGlow, 1, { at: voice.on(4, 'box it states'), dur: 0.6, ease: ease.pop });

  // line 5: the slot closes; more rounds of looking at the huge photo, no zoom; two stubs short of a point
  const t5 = voice.at(5);
  for (const c of [n004, enough, huge, eGlow, link, tagE, tagS, slotLbl]) tl.tween(c, 0, { at: t5, dur: 0.5, ease: ease.enter });
  tl.tween(val, 0, { at: t5, dur: 0.6, ease: ease.move });
  tl.tween(slotOp, 0, { at: voice.on(5, 'extra rounds'), dur: 0.7, ease: ease.move });
  tl.tween(lay, L_LOOK, { at: voice.on(5, 'extra rounds'), dur: 1.3, ease: ease.move });
  tl.tween(focus, 0, { at: voice.on(5, 'extra rounds'), dur: 0.8, ease: ease.move });
  tl.tween(sBox, 0, { at: voice.on(5, 'extra rounds'), dur: 0.5, ease: ease.enter });
  tl.tween(eBox, 0, { at: voice.on(5, 'extra rounds'), dur: 0.5, ease: ease.enter });
  const orbit = tl.channel('orbit', 0);
  tl.tween(orbit, 3, { at: voice.on(5, 'look again'), dur: voice.end(5) - voice.on(5, 'look again'), ease: ease.linear });
  const orbitOp = tl.channel('orbitOp', 0);
  tl.tween(orbitOp, 1, { at: voice.on(5, 'look again'), dur: 0.4, ease: ease.enter });
  tl.tween(tagLook, 1, { at: voice.on(5, 'four tests') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stubDE, 1, { at: voice.on(5, 'DeepEyes') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(stubCF, 1, { at: voice.on(5, 'Chain-of-Focus') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(nUnder, 1, { at: voice.on(5, 'under one point') - 0.05, dur: 0.5, ease: ease.enter });

  // line 6: the general test, zoom switched off: the bar steps just past a point
  const t6 = voice.at(6);
  for (const c of [orbitOp, stubDE, stubCF, nUnder, tagLook]) tl.tween(c, 0, { at: t6, dur: 0.5, ease: ease.enter });
  tl.tween(lay, L_PAIR, { at: t6, dur: 1.2, ease: ease.move });
  tl.tween(focus, 1, { at: t6, dur: 0.8, ease: ease.move });
  tl.tween(tagE, 1, { at: voice.on(6, 'nine general') - 0.05, dur: 0.5, ease: ease.enter });
  const eSw = tl.channel('eSw', 0);
  tl.tween(eSw, 1, { at: voice.on(6, 'nine general'), dur: 0.5, ease: ease.enter });
  const eOn = tl.channel('eOn', 1);
  tl.tween(eBox, 1, { at: voice.on(6, 'answering'), dur: 0.6, ease: ease.draw });
  tl.tween(eOn, 0, { at: voice.on(6, 'no zoom'), dur: 0.35, ease: ease.move });
  tl.tween(eBox, 0, { at: voice.on(6, 'no zoom'), dur: 0.4, ease: ease.enter });
  tl.tween(val, 1.38, { at: voice.on(6, 'beats') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(barLbl6, 1, { at: voice.on(6, 'beats') - 0.05, dur: 0.5, ease: ease.enter });

  // line 7: the huge photo, zoom switched on: the bar climbs to 6.45
  const t7 = voice.at(7);
  for (const c of [barLbl6, tagE]) tl.tween(c, 0, { at: t7, dur: 0.4, ease: ease.enter });
  tl.tween(val, 0, { at: t7, dur: 0.6, ease: ease.move });
  tl.tween(focus, 0, { at: voice.on(7, 'huge photos'), dur: 0.8, ease: ease.move });
  const sSw = tl.channel('sSw', 0);
  tl.tween(sSw, 1, { at: voice.on(7, 'huge photos'), dur: 0.5, ease: ease.enter });
  const sOn = tl.channel('sOn', 0);
  tl.tween(sOn, 1, { at: voice.on(7, 'full zoom loop'), dur: 0.35, ease: ease.move });
  tl.tween(sBox, 1, { at: voice.on(7, 'full zoom loop'), dur: 0.8, ease: ease.draw });
  tl.tween(barLbl7, 1, { at: voice.on(7, 'beats'), dur: 0.5, ease: ease.enter });
  tl.tween(val, 6.45, { at: voice.on(7, 'directly'), dur: 1.0, ease: ease.move });
  tl.tween(n645, 1, { at: voice.on(7, '6.45') - 0.05, dur: 0.5, ease: ease.enter });

  // line 8: the two side by side; the box lights only on the huge one
  const t8 = voice.at(8);
  for (const c of [n645, barLbl7, eSw, sSw]) tl.tween(c, 0, { at: t8, dur: 0.5, ease: ease.enter });
  tl.tween(val, 0, { at: t8, dur: 0.6, ease: ease.move });
  tl.tween(ruler, 0, { at: t8, dur: 0.6, ease: ease.enter });
  const both = tl.channel('both', 0);
  tl.tween(both, 1, { at: t8, dur: 1.0, ease: ease.move });
  tl.tween(both, 0, { at: voice.at(9), dur: 0.8, ease: ease.move });
  tl.tween(lay, L_FINAL, { at: t8, dur: 1.3, ease: ease.move });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: voice.on(8, 'general boost'), dur: 0.6, ease: ease.enter });
  tl.tween(sGlow, 1, { at: voice.on(8, 'pays off'), dur: 0.6, ease: ease.pop });

  // line 9: the huge photo and its blocky view; how big is the gap?
  const t9 = voice.at(9);
  tl.tween(lay, L_GAP, { at: t9, dur: 1.3, ease: ease.move });
  tl.tween(names, 0, { at: t9, dur: 0.5, ease: ease.enter });
  tl.tween(sGlow, 0.3, { at: t9, dur: 0.8, ease: ease.move });
  const view = tl.channel('view', 0);
  tl.tween(view, 1, { at: voice.on(9, "model's view"), dur: 0.9, ease: ease.move });
  const bracket = tl.channel('bracket', 0);
  tl.tween(bracket, 1, { at: voice.on(9, 'how much bigger'), dur: 0.9, ease: ease.move });
  tl.tween(ruler, 1, { at: voice.on(9, 'how much bigger'), dur: 0.8, ease: ease.draw });
  tl.tween(nQ, 1, { at: voice.on(9, 'decide'), dur: 0.5, ease: ease.enter });

  return {
    tl, drift, lay, enter, focus, sBox, sGlow, eBox, eGlow, slotOp, crop, cropDrop, xCrop, whole, black, link, slotLbl,
    header, ruler, val, stubDE, stubCF, n004, nUnder, n645, nQ, barLbl6, barLbl7, tagE, tagS, tagLook, pLbl1, pLbl2,
    downE, downS, enough, sBlack, huge, cropLift, shatter, examples, cropOff, orbit, orbitOp, eSw, eOn, sSw, sOn, names, view, bracket, both,
  };
}
const scene = buildScene();

/** a big rose arrow pointing down: accuracy falls */
function Down({ x, y, p }: { x: number; y: number; p: number }) {
  if (p <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${p})`} opacity={clamp(p)}>
      <circle r={46} fill={BAD} fillOpacity={0.14} stroke={BAD} strokeOpacity={0.5} strokeWidth={2} />
      <path d="M0 -26V22M-18 6L0 24L18 6" fill="none" stroke={BAD} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** a bar on the ruler, from zero to `v` points */
function Bar({ v, y, h, color = GOOD, needle = true }: { v: number; y: number; h: number; color?: string; needle?: boolean }) {
  if (v <= 0.0005) return null;
  const x1 = RX0 + v * PX;
  return (
    <g>
      <rect x={RX0} y={y - h / 2} width={Math.max(1.2, v * PX)} height={h} rx={Math.min(3, h / 3)} fill={color} />
      {needle && <line x1={x1} y1={y - h / 2 - 12} x2={x1} y2={y + h / 2 + 12} stroke={color} strokeWidth={2.5} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: { key: string }) => s.get(c as never) as T;
  const drift = g<number>(scene.drift);
  const tw = drift * Math.PI * 2;
  const cam = { x: 640 + 2.5 * Math.sin(tw * 6), y: 360 + 2 * Math.cos(tw * 4), k: 1 + 0.003 * Math.sin(tw * 8) };
  const lay = g<Layout>(scene.lay);
  const enter = g<number>(scene.enter);
  const focus = g<number>(scene.focus);
  const both = g<number>(scene.both);
  const sOp = lerp(lerp(1, 0.4, focus), 1, both) * enter;
  const eOp = lerp(lerp(0.4, 1, focus), 1, both) * lay.eOp;
  const S = lay.s;
  const E = lay.e;
  const sBoxR = subRect(S, SIGN_BOX);
  const eBoxR = mugRect(E);
  const breathe = 0.6 + 0.25 * Math.sin(tw * 30);

  // the slot and what is in it
  const slotOp = g<number>(scene.slotOp);
  const SL = lay.slot;
  const slotR = lerpRect({ x: SL.x + SL.w / 2, y: SL.y + SL.h / 2, w: 0, h: 0 }, SL, smooth(slotOp));
  const cropDrop = smooth(g<number>(scene.cropDrop));
  const cropLift = smooth(g<number>(scene.cropLift));
  const shatter = g<number>(scene.shatter);
  const cropR = lerpRect(sBoxR, { ...slotR, y: slotR.y + 90 * cropDrop }, cropLift);
  const crop = g<number>(scene.crop);
  const whole = g<number>(scene.whole);
  const black = g<number>(scene.black);
  const onE = focus > 0.5;
  const link = g<number>(scene.link) * slotOp;
  const from = onE ? eBoxR : sBoxR;
  // what shows, for the slot's name
  const slotLbl = g<number>(scene.slotLbl) * slotOp;
  const wB = black;
  const wW = whole * (1 - black);
  const wC = crop * (1 - whole) * (1 - black);

  // the ruler
  const ruler = g<number>(scene.ruler);
  const val = g<number>(scene.val);
  const stubDE = smooth(g<number>(scene.stubDE));
  const stubCF = smooth(g<number>(scene.stubCF));

  // the view and the bracket for line 9
  const view = g<number>(scene.view);
  const viewR = lerpRect(subRect(S, { x: 400, y: 250, w: 800, h: 500 }), V_GAP, smooth(view));
  const bracket = g<number>(scene.bracket);

  const orbit = g<number>(scene.orbit);
  const orbitOp = g<number>(scene.orbitOp);
  const [ocx, ocy] = [S.x + S.w / 2, S.y + S.h / 2];

  return (
    <>
      <StreetDefs pre={PRE} />
      <EverydayDefs pre={PRE} />
      <Camera {...cam}>
        {/* the cup-and-window picture */}
        <Group opacity={eOp}>
          <Everyday pre={PRE} id="every" r={E} />
          <FocusBox r={eBoxR} draw={g<number>(scene.eBox)} glow={breathe + 1.2 * g<number>(scene.eGlow)} width={2 + 1.5 * g<number>(scene.eGlow)} />
        </Group>
        {/* the street photograph */}
        <Group opacity={sOp}>
          <PhotoWindow pre={PRE} id="street" r={S} />
          <PhotoFrame r={S} />
          <FocusBox r={sBoxR} draw={g<number>(scene.sBox)} glow={breathe + 1.2 * g<number>(scene.sGlow)} width={2 + 1.2 * g<number>(scene.sGlow)} />
        </Group>

        {/* the predictions */}
        <Down x={E.x + E.w / 2} y={E.y + E.h / 2} p={g<number>(scene.downE)} />
        <Down x={S.x + S.w / 2} y={S.y + S.h / 2} p={g<number>(scene.downS)} />

        {/* more rounds of looking, no zoom */}
        <Group opacity={orbitOp}>
          {(() => {
            const rx = S.w * 0.36;
            const ry = S.h * 0.36;
            const a1 = -Math.PI / 2 + orbit * Math.PI * 2;
            const a0 = a1 - 1.9;
            const pts = Array.from({ length: 31 }, (_, i) => {
              const a = a0 + ((a1 - a0) * i) / 30;
              return `${i ? 'L' : 'M'}${ocx + rx * Math.cos(a)} ${ocy + ry * Math.sin(a)}`;
            }).join('');
            const tang = Math.atan2(ry * Math.cos(a1), -rx * Math.sin(a1));
            return (
              <>
                <path d={pts} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
                <Head x={ocx + rx * Math.cos(a1)} y={ocy + ry * Math.sin(a1)} ang={tang} size={18} />
              </>
            );
          })()}
        </Group>

        {/* the line from the box to the slot */}
        <Group opacity={link * (onE ? eOp : sOp > 0.5 ? 1 : 0)}>
          <line x1={from.x + from.w} y1={from.y + from.h / 2} x2={slotR.x} y2={slotR.y + slotR.h / 2} stroke={CROP} strokeOpacity={0.5} strokeWidth={1.2} />
        </Group>

        {/* the slot: an empty dashed outline, then the crop, the whole photo with its box, or a black square */}
        <Group opacity={enter * (slotOp > 0.01 ? 1 : 0)}>
          <rect x={slotR.x} y={slotR.y} width={slotR.w} height={slotR.h} fill="#05070a" stroke={MUTED} strokeWidth={1.5} strokeDasharray="8 7" />
          <Group opacity={crop * (shatter > 0 ? 0 : 1)}>
            <Lift r={cropR} />
            {onE ? <Everyday pre={PRE} id="slotcropE" r={cropR} src={MUG_BOX} /> : <PhotoWindow pre={PRE} id="slotcrop" r={cropR} src={SIGN_BOX} />}
            <CropFrame r={cropR} />
            <Cross x={cropR.x + cropR.w / 2} y={cropR.y + cropR.h / 2} size={44} p={g<number>(scene.xCrop)} />
          </Group>
          <Group opacity={whole * (1 - black)}>
            {onE ? <Everyday pre={PRE} id="slotwholeE" r={slotR} /> : <PhotoWindow pre={PRE} id="slotwhole" r={slotR} />}
            <FocusBox r={onE ? mugRect(slotR) : subRect(slotR, SIGN_BOX)} draw={1} glow={0.5} width={2} />
            <rect x={slotR.x} y={slotR.y} width={slotR.w} height={slotR.h} fill="none" stroke={CROP} strokeWidth={2.5} />
          </Group>
          <BlackSquare r={slotR} opacity={black} />
          {/* line 0: the crop breaks into blocks that drift out of the slot */}
          {shatter > 0 &&
            shatter < 1 &&
            [0, 1, 2, 3, 4, 5].map((i) => {
              const cx = i % 3;
              const cy = Math.floor(i / 3);
              const u = clamp(shatter * 1.25 - (((i * 7) % 6) / 6) * 0.2);
              const e = u * u;
              const src = { x: SIGN_BOX.x + (cx * SIGN_BOX.w) / 3, y: SIGN_BOX.y + (cy * SIGN_BOX.h) / 2, w: SIGN_BOX.w / 3, h: SIGN_BOX.h / 2 };
              const bw = slotR.w / 3 - 4;
              const bh = slotR.h / 2 - 4;
              const dx = (cx - 1) * 50 + ((i * 13) % 5) * 5;
              const dy = 150 + cy * 40 + ((i * 11) % 4) * 10;
              const r = { x: slotR.x + cx * (slotR.w / 3) + 2 + dx * e, y: slotR.y + cy * (slotR.h / 2) + 2 + dy * e, w: bw, h: bh };
              const rot = (cx - 1 + (cy ? 0.5 : -0.5)) * 18 * e;
              return (
                <g key={i} opacity={1 - span(u, 0.35, 1)} transform={`rotate(${rot} ${r.x + bw / 2} ${r.y + bh / 2})`}>
                  <PhotoWindow pre={PRE} id={`shard${i}`} r={r} src={src} />
                  <rect x={r.x} y={r.y} width={bw} height={bh} fill="none" stroke={CROP} strokeWidth={1.5} />
                </g>
              );
            })}
        </Group>
        {/* line 4: the same black square on the huge-photo tile, for one beat */}
        <BlackSquare r={S} opacity={g<number>(scene.sBlack)} />

        {/* line 9: the blocky view, and the gap between them */}
        <Group opacity={view}>
          <TileView t={VIEWS[16]} r={viewR} />
          <rect x={viewR.x} y={viewR.y} width={viewR.w} height={viewR.h} fill="none" stroke="#7d8d9e" strokeWidth={1.5} />
        </Group>
        <Group opacity={bracket}>
          {(() => {
            const y = V_GAP.y + V_GAP.h / 2;
            const x0 = S.x + S.w + 14;
            const x1 = lerp(x0 + 20, V_GAP.x - 14, smooth(bracket));
            return (
              <>
                <line x1={x0} y1={y} x2={x1} y2={y} stroke={INK} strokeWidth={2.5} />
                <Head x={x0 - 2} y={y} ang={Math.PI} size={14} />
                <Head x={x1 + 2} y={y} ang={0} size={14} />
              </>
            );
          })()}
        </Group>

        {/* the ruler: 0 to 7 points, only zero and one point named */}
        <Group opacity={clamp(ruler * 2)}>
          <line x1={RX0} y1={RY} x2={RX0 + 7 * PX * ruler} y2={RY} stroke="#5a6b7e" strokeWidth={1.5} />
          <line x1={RX0} y1={RY - 18} x2={RX0} y2={RY + 18} stroke={MUTED} strokeWidth={2.5} />
          {[1, 2, 3, 4, 5, 6, 7].map((p) =>
            p / 7 <= ruler + 0.001 ? (
              <line
                key={p}
                x1={RX0 + p * PX}
                y1={RY - (p === 1 ? 12 : 6)}
                x2={RX0 + p * PX}
                y2={RY + (p === 1 ? 12 : 6)}
                stroke={p === 1 ? INK : '#5a6b7e'}
                strokeWidth={p === 1 ? 2.5 : 1.5}
              />
            ) : null,
          )}
          <Bar v={val} y={RY} h={14} />
          {/* line 4: a second hairline, just short of a point, for the huge photos */}
          {g<number>(scene.huge) > 0.001 && (
            <line
              x1={RX0 + 0.92 * PX}
              y1={RY - 26 - 40 * (1 - smooth(g<number>(scene.huge)))}
              x2={RX0 + 0.92 * PX}
              y2={RY + 12 - 40 * (1 - smooth(g<number>(scene.huge)))}
              stroke={GOOD}
              strokeWidth={3}
              opacity={clamp(g<number>(scene.huge) * 2)}
            />
          )}
          {/* two stubs, just short of a point */}
          <Group opacity={clamp(stubDE * 3)}>
            <Bar v={0.9 * stubDE} y={RY - 36} h={10} needle={false} />
          </Group>
          <Group opacity={clamp(stubCF * 3)}>
            <Bar v={0.9 * stubCF} y={RY - 12} h={10} needle={false} />
          </Group>
        </Group>
      </Camera>

      {/* words */}
      <Label x={SLOT_MAIN.x + SLOT_MAIN.w / 2} y={SLOT_MAIN.y - 22} text="what comes back" size={30} opacity={g<number>(scene.header)} />
      <Label x={SL.x + SL.w / 2} y={SL.y + SL.h + 40} text="crop" size={28} opacity={wC * slotLbl * (1 - g<number>(scene.cropOff))} />
      <Label x={SL.x + SL.w / 2} y={SL.y + SL.h + 40} text="whole photo" size={28} opacity={wW * slotLbl} />
      <Label x={SL.x + SL.w / 2} y={SL.y + SL.h + 40} text="black square" size={28} opacity={wB * slotLbl} />
      <Label x={640} y={72} text="reasoning step?" size={34} opacity={g<number>(scene.pLbl1)} />
      <Label x={640} y={72} text="pixels?" size={34} opacity={g<number>(scene.pLbl2)} />
      <Label x={E.x + E.w / 2} y={E.y + E.h + 38} text="nine general tests" size={28} opacity={g<number>(scene.tagE) * lay.eOp} />
      <Label x={S.x + S.w / 2} y={S.y + S.h + 38} text="four tests with huge photos" size={28} opacity={g<number>(scene.tagS)} />
      <Label x={S_LOOK.x + S_LOOK.w / 2} y={S_LOOK.y - 22} text="four tests with huge photos" size={28} opacity={g<number>(scene.tagLook)} />
      <Label x={(E_PAIR.x + SLOT_PAIR.x + SLOT_PAIR.w) / 2} y={66} text="authors hypothesize: the box is largely enough" size={28} color="#8fd3ff" opacity={g<number>(scene.enough)} />
      <Label x={(E_PAIR.x + S_PAIR.x + S_PAIR.w) / 2} y={418} text="examples, not the test images" size={20} color={MUTED} weight={500} opacity={g<number>(scene.examples)} />
      <Label x={RX0 + 0.92 * PX} y={RY - 36} text="huge photos: under 1 point" size={22} color={GOOD} opacity={g<number>(scene.huge)} />
      <Label x={S_LOOK.x + S_LOOK.w / 2} y={S_LOOK.y + 52} text="more rounds, no zoom" size={30} opacity={orbitOp} />
      {/* the ruler's names */}
      <Group opacity={clamp(ruler * 2 - 1)}>
        <Label x={RX0 - 16} y={RY + 8} text="accuracy, points" size={22} anchor="end" color={MUTED} weight={500} />
        <Label x={RX0} y={RY + 40} text="0" size={22} color={MUTED} weight={500} />
        <Label x={RX0 + PX} y={RY + 40} text="1 point" size={22} color={INK} weight={500} />
      </Group>
      <Label x={RX0 + PX + 14} y={RY - 28} text="DeepEyes" size={22} anchor="start" opacity={clamp(stubDE * 2)} />
      <Label x={RX0 + PX + 14} y={RY - 4} text="Chain-of-Focus" size={22} anchor="start" opacity={clamp(stubCF * 2)} />
      <Label x={RX0} y={RY - 28} text="nine general tests: no zoom wins" size={24} anchor="start" color={GOOD} opacity={g<number>(scene.barLbl6)} />
      <Label x={RX0} y={RY - 28} text="four tests with huge photos: zoom wins" size={24} anchor="start" color={GOOD} opacity={g<number>(scene.barLbl7)} />
      {/* the spoken numbers, at the ruler's end */}
      <Group opacity={g<number>(scene.n004)}>
        <Label x={NX} y={NY} text="0.04" size={76} anchor="start" weight={700} />
        <Label x={NX + 192} y={NY} text="points" size={28} anchor="start" color={MUTED} />
      </Group>
      <Group opacity={g<number>(scene.nUnder)}>
        <Label x={NX} y={NY} text="under 1" size={60} anchor="start" weight={700} />
        <Label x={NX + 230} y={NY} text="point" size={28} anchor="start" color={MUTED} />
      </Group>
      <Group opacity={g<number>(scene.n645)}>
        <Label x={NX} y={NY} text="+6.45" size={76} anchor="start" weight={700} color={GOOD} />
        <Label x={NX + 238} y={NY} text="points" size={28} anchor="start" color={MUTED} />
      </Group>
      <Label x={NX} y={NY} text="?" size={96} anchor="start" weight={700} opacity={g<number>(scene.nQ)} />
      <Label x={(S_GAP.x + S_GAP.w + V_GAP.x) / 2} y={V_GAP.y + V_GAP.h / 2 - 26} text="how big a gap?" size={28} opacity={bracket} />
      {/* the switches */}
      <ZoomSwitch x={E.x + E.w / 2 - 20} y={E.y - 30} on={g<number>(scene.eOn)} opacity={g<number>(scene.eSw) * lay.eOp} />
      <ZoomSwitch x={S.x + S.w / 2 - 20} y={S.y - 30} on={g<number>(scene.sOn)} opacity={g<number>(scene.sSw)} />
      <Label x={E_FINAL.x + E_FINAL.w / 2} y={E_FINAL.y - 22} text="general test: zoom off" size={30} opacity={g<number>(scene.names)} />
      <Label x={S_FINAL.x + S_FINAL.w / 2} y={S_FINAL.y - 22} text="huge-photo test: zoom on" size={30} opacity={g<number>(scene.names)} />
    </>
  );
}

export const vizScene = () => scene;
