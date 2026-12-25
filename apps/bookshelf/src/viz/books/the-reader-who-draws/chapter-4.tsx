// The Reader Who Draws, chapter 4: a fill-in-the-blank game ties drawing to reading, trained in two stages. Chapter 1's
// six named cards return at 0.53 and pour into the average, which climbs to 0.62 past the reading-only mark;
// HallusionBench is back level with its old mark and MMBench sits a hair under, seen through a lens. Then the finished
// model against the original reader, one row per test; a far larger drawing model, nearly level; an editing rival over
// three times the size, size not tested as the reason; the answer, partly yes; and the end: no second artist, the
// reader learned to draw, and an open question.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  Beam,
  CARD,
  DIM,
  DRAW6,
  FONT,
  GOOD,
  HB6,
  HEAD,
  HEAD_H,
  Head,
  INK,
  Label,
  MMB6,
  NP,
  OCR7,
  OTHER,
  PAINTER_NOZZLE,
  PL,
  Painter,
  PixelCanvas,
  QUESTION,
  QUESTION_Y,
  READER,
  Reader,
  ReadingRows,
  ScoreCard,
  T7,
  TESTS6,
  Vial,
  cardX,
  clamp,
  lerp,
  mix,
  rowX,
  rowY,
  smooth,
  span,
  stackTop,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-reader-who-draws-4';

// layout
const SX = 300;
const SB = 505;
const CV = { x: 790, y: 150, size: 300 };
const CV8 = { x: 720, y: 124, size: 300 };
// the patches hidden in the game (index = row * 8 + column)
const MASKED = [2 * 8 + 5, 2 * 8 + 6, 3 * 8 + 5, 3 * 8 + 6, 1 * 8 + 1, 4 * 8 + 2, 5 * 8 + 3, 6 * 8 + 0, 6 * 8 + 7, 1 * 8 + 4, 2 * 8 + 2, 5 * 8 + 6];
const maskOrder = new Map(MASKED.map((p, i) => [p, i]));

// the two training stages, as a strip under the stack (line 1)
const STAGE = { y: 566, x1: 74, x2: 438, hx: 56 };
// line 1's tag, under the beams between the stack and the picture
const TAG1 = { x: 652, y: 474 };

// the average tank, the same as chapter 1's (Table 5, after 10,000 steps)
const TANK = { x: 716, base: 470, w: 260, h: 380, per: 520 };
const tankY = (v: number) => TANK.base - v * TANK.per;
const AVG_DRAW = 0.529;
const AVG_GAME = 0.615;
const AVG_READ = 0.604;
// chapter 2's tints for the reader's own eyes (lowest plates) and language model
const EYES = '#8cc4ff';
const LM = '#c4fff4';
const EYE_PLATES = 3;
// HallusionBench and MMBench after the game (Table 5): back to 0.393 against 0.390; 0.674 against 0.693
const HB = { x: 760, before: 0.213, after: 0.393, mark: 0.39 };
const MMB = { x: 1080, value: 0.674, mark: 0.693 };
// the lens on MMBench's gap: the gap's middle, enlarged ZOOM times
const MMB_GAP_Y = CARD.base - ((MMB.value + MMB.mark) / 2) * CARD.per;
const LENS = { x: 934, y: 146, r: 54, zoom: 6 };

// seven reading tests against the original (Table 2): one row each
const ROWS4 = { x: 652, y: 150, width: 400 };
const ROWS7 = { x: 540, y: 150, width: 300 };

// two-bar charts: drawing (Qwen-Image-Bench) and editing (ImgEdit-Bench), with a size panel beside
const BARS = { a: 520, b: 720, w: 84, base: 430 };
const QB_PER = 4; // px per point, 0..100
// the drawing test's heading, over the bars and the size panel
const QB_HEAD = { x: 760, y: 122 };
const ED_PER = 36; // px per point of ImgEdit's own scale
const SIZE = { a: 960, b: 1090, w: 70, base: 430, per: 7 }; // px per billion parameters

// line 7's drawing and editing pairs, beside the reading rows
const MINI = { base: 430, top: 262 };
const MD = { a: 892, b: 976, w: 40, per: 2.8 };
// the chip beside the rows in line 7
const CHIP7 = { x: 872, y: 112 };
const ME = { a: 1082, b: 1166, w: 40, per: 30 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const V = voice;
  const ch = (name: string, v = 0) => tl.channel(name, v);

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the game: hide patches, paint them back
  const intro = ch('intro');
  const pic = ch('pic');
  const mask = ch('mask');
  const fill = ch('fill');
  const paintBeam = ch('paintBeam');
  const maskL = ch('maskL');
  tl.tween(intro, 1, { at: 0, dur: 0.7, ease: ease.enter });
  tl.tween(pic, 1, { at: 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(mask, 1, { at: V.on(0, 'hide'), dur: 0.7, ease: ease.linear });
  tl.tween(paintBeam, 1, { at: V.on(0, 'paint'), dur: 0.5, ease: ease.draw });
  tl.tween(fill, 1, { at: V.on(0, 'paint') + 0.2, dur: 1.0, ease: ease.linear });
  tl.tween(paintBeam, 0, { at: V.on(0, 'paint') + 1.4, dur: 0.4, ease: ease.enter });
  const trickL = ch('trickL');
  tl.tween(trickL, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(maskL, 1, { at: V.on(0, 'masking') - 0.05, dur: 0.4, ease: ease.enter });

  // 1 — draw using what you read; under the stack, the two training stages
  const see = ch('see');
  const cap = ch('cap');
  const capBeam = ch('capBeam');
  const lean = ch('lean');
  const stage1 = ch('stage1');
  const stage2 = ch('stage2');
  tl.set(fill, 0, V.on(1, 'fill'));
  tl.set(mask, 1, V.on(1, 'fill'));
  tl.tween(stage1, 1, { at: V.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(stage2, 1, { at: V.at(1) + 1.3, dur: 0.5, ease: ease.enter });
  tl.tween(see, 1, { at: V.on(1, 'what'), dur: 0.7, ease: ease.draw });
  tl.tween(cap, 1, { at: V.on(1, 'caption'), dur: 0.8, ease: ease.linear });
  tl.tween(capBeam, 1, { at: V.on(1, 'caption') + 0.3, dur: 0.6, ease: ease.draw });
  tl.tween(see, 0, { at: V.on(1, 'drawing') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(capBeam, 0, { at: V.on(1, 'drawing') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lean, 1, { at: V.on(1, 'drawing'), dur: 0.5, ease: ease.draw });
  const sketchL = ch('sketchL');
  tl.tween(sketchL, 1, { at: V.on(1, 'drawing leans on reading'), dur: 0.5, ease: ease.enter });
  tl.tween(fill, 1, { at: V.on(1, 'drawing') + 0.15, dur: 0.9, ease: ease.linear });

  // 2 — chapter 1's six named cards return at 0.53, pour into the average, and only on [about 0.62] it climbs
  const picOut = ch('picOut');
  const cards = ch('cards');
  const merge = ch('merge');
  const runL = ch('runL');
  const climb = ch('climb');
  const dim = ch('dim');
  const n53 = ch('n53');
  const n62 = ch('n62');
  const cardsL = ch('cardsL');
  // the cards come back on [that same test from chapter one]; the strip stays until they are in
  const c0 = V.on(2, 'that same test') - 0.05;
  tl.tween(stage1, 0, { at: c0 + 1.0, dur: 0.4, ease: ease.enter });
  tl.tween(stage2, 0, { at: c0 + 1.0, dur: 0.4, ease: ease.enter });
  tl.tween(cap, 0, { at: V.on(1, 'drawing') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lean, 0, { at: V.end(1) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(sketchL, 0, { at: V.end(1) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(trickL, 0, { at: V.end(1) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(picOut, 1, { at: V.end(1) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(cards, 1, { at: c0, dur: 1.0, ease: ease.linear });
  tl.tween(cardsL, 1, { at: c0, dur: 0.5, ease: ease.enter });
  tl.tween(dim, 0.6, { at: V.on(2, 'adding'), dur: 0.8, ease: ease.move });
  tl.tween(merge, 1, { at: V.on(2, 'average'), dur: 1.1, ease: ease.move });
  tl.tween(runL, 1, { at: V.on(2, 'average') + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(n53, 1, { at: V.on(2, '0.53'), dur: 0.4, ease: ease.enter });
  tl.tween(climb, 1, { at: V.on(2, 'about'), dur: 1.0, ease: ease.move });
  tl.tween(n62, 1, { at: V.on(2, 'about'), dur: 0.7, ease: ease.move });
  tl.tween(dim, 0, { at: V.on(2, 'about'), dur: 1.2, ease: ease.move });

  // 3 — just over reading-only; HallusionBench back level with its old mark; MMBench a hair under, through a lens
  const mark = ch('mark');
  const tankOut = ch('tankOut');
  const hbIn = ch('hbIn');
  const hbUp = ch('hbUp');
  const n39 = ch('n39');
  const mmIn = ch('mmIn');
  const lens = ch('lens');
  const lowL = ch('lowL');
  tl.tween(mark, 1, { at: V.on(3, '0.60'), dur: 0.6, ease: ease.draw });
  tl.tween(tankOut, 1, { at: V.on(3, 'HallusionBench') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(hbIn, 1, { at: V.on(3, 'HallusionBench'), dur: 0.7, ease: ease.move });
  tl.tween(hbUp, 1, { at: V.on(3, 'back'), dur: 0.8, ease: ease.move });
  tl.tween(n39, 1, { at: V.on(3, '0.39'), dur: 0.4, ease: ease.enter });
  tl.tween(mmIn, 1, { at: V.on(3, 'MMBench'), dur: 0.7, ease: ease.move });
  tl.tween(lens, 1, { at: V.on(3, 'MMBench') + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(lowL, 1, { at: V.on(3, 'still scored lower'), dur: 0.5, ease: ease.enter });
  const testTag = ch('testTag');
  tl.tween(testTag, 1, { at: V.on(3, 'HallusionBench') + 0.2, dur: 0.5, ease: ease.enter });

  // 4 — against the original reader, one row per test; text in images fell most
  const scoresOut = ch('scoresOut');
  const ghost = ch('ghost');
  const rows = ch('rows');
  const ticks = ch('ticks');
  const focus = ch('focus');
  const n881 = ch('n881');
  const n827 = ch('n827');
  tl.tween(scoresOut, 1, { at: V.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 1, { at: V.on(4, 'original') - 0.5, dur: 0.6, ease: ease.move });
  tl.tween(rows, 1, { at: V.on(4, 'some'), dur: 1.2, ease: ease.linear });
  tl.tween(ticks, 1, { at: V.on(4, 'trails'), dur: 0.5, ease: ease.enter });
  tl.tween(focus, 1, { at: V.on(4, 'reading text inside images'), dur: 0.7, ease: ease.move });
  tl.tween(n881, 1, { at: V.on(4, '88.1'), dur: 0.4, ease: ease.enter });
  tl.tween(n827, 1, { at: V.on(4, '82.7'), dur: 0.45, ease: ease.enter });

  // 5 — an English drawing test: level with a far larger drawing-only model; in Chinese it edges ahead
  const rowsOut = ch('rowsOut');
  const engL = ch('engL');
  const bBar = ch('bBar');
  const bNum = ch('bNum');
  const qBar = ch('qBar');
  const size5 = ch('size5');
  const notReason = ch('notReason');
  const zh = ch('zh');
  tl.tween(rowsOut, 1, { at: V.at(5) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 0, { at: V.at(5) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(engL, 1, { at: V.at(5) - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bBar, 1, { at: V.on(5, 'scores'), dur: 0.7, ease: ease.move });
  tl.tween(bNum, 1, { at: V.on(5, '48.58'), dur: 0.4, ease: ease.enter });
  const qName = ch('qName');
  const qNum = ch('qNum');
  tl.tween(qName, 1, { at: V.on(5, 'Qwen-Image'), dur: 0.5, ease: ease.enter });
  tl.tween(qBar, 1, { at: V.on(5, '48.48') - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(qNum, 1, { at: V.on(5, '48.48'), dur: 0.4, ease: ease.enter });
  tl.tween(size5, 1, { at: V.on(5, 'much'), dur: 0.9, ease: ease.move });
  tl.tween(notReason, 1, { at: V.on(5, 'much') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(zh, 1, { at: V.on(5, 'In Chinese') - 0.05, dur: 0.8, ease: ease.move });

  // 6 — editing: 3.66, then UniSpace, an empty outline until [scores 4.28]; size not tested as the reason
  const qbOut = ch('qbOut');
  const edit = ch('edit');
  const e1 = ch('e1');
  const n366 = ch('n366');
  const e2 = ch('e2');
  const size6 = ch('size6');
  const sizeNot = ch('sizeNot');
  tl.tween(qbOut, 1, { at: V.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(edit, 1, { at: V.on(6, 'image-editing'), dur: 0.7, ease: ease.move });
  tl.tween(e1, 1, { at: V.on(6, 'Beers'), dur: 0.8, ease: ease.move });
  tl.tween(n366, 1, { at: V.on(6, '3.66'), dur: 0.4, ease: ease.enter });
  tl.tween(edit, 2, { at: V.on(6, 'UniSpace'), dur: 0.6, ease: ease.enter });
  const uName = ch('uName');
  const uNum = ch('uNum');
  const caveat = ch('caveat');
  tl.tween(uName, 1, { at: V.on(6, 'UniSpace'), dur: 0.5, ease: ease.enter });
  tl.tween(size6, 1, { at: V.on(6, 'over three times the size'), dur: 0.9, ease: ease.move });
  tl.tween(e2, 1, { at: V.on(6, 'scores 4.28'), dur: 0.7, ease: ease.move });
  tl.tween(uNum, 1, { at: V.on(6, 'scores 4.28') + 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(caveat, 1, { at: V.on(6, 'scores 4.28') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(sizeNot, 1, { at: V.on(6, 'over three times the size'), dur: 0.6, ease: ease.enter });
  const sizeLit = ch('sizeLit');
  tl.tween(sizeLit, 1, { at: V.on(6, "doesn't test whether size"), dur: 0.5, ease: ease.enter });

  // 7 — partly yes: the same rows, four red and three ticked; then drawing level and editing behind
  const edOut = ch('edOut');
  const yes = ch('yes');
  const rs7 = ch('rs7');
  const rows7 = ch('rows7');
  const good7 = ch('good7');
  const ticks7 = ch('ticks7');
  const chip7 = ch('chip7');
  const head7 = ch('head7', 1);
  const mdUp = ch('mdUp');
  const meUp = ch('meUp');
  tl.tween(edOut, 1, { at: V.at(7) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(yes, 1, { at: V.on(7, 'partly yes') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(rs7, 1, { at: V.at(7), dur: 0.9, ease: ease.move });
  tl.tween(rows7, 1, { at: V.at(7) + 0.2, dur: 1.1, ease: ease.linear });
  tl.tween(ticks7, 1, { at: V.on(7, 'fell on four tests') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(chip7, 1, { at: V.on(7, 'fell on four tests') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(good7, 1, { at: V.on(7, 'rose on three') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(head7, 0, { at: V.on(7, 'fell'), dur: 0.5, ease: ease.enter });
  // the chip stays until the drawing bars come in, with the Chinese note under them
  const zh7 = ch('zh7');
  tl.tween(chip7, 0, { at: V.on(7, 'roughly matched') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(mdUp, 1, { at: V.on(7, 'roughly matched'), dur: 0.8, ease: ease.move });
  tl.tween(zh7, 1, { at: V.on(7, 'roughly matched') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(meUp, 1, { at: V.on(7, 'trailed'), dur: 0.8, ease: ease.move });

  // 8 — no second artist bolted on; the head shares the reader's own eyes and language; the reader learned to draw
  const panelsOut = ch('panelsOut');
  const endPic = ch('endPic');
  const ghostP = ch('ghostP');
  const drawBeam = ch('drawBeam');
  const learnL = ch('learnL');
  const openL = ch('openL');
  tl.tween(panelsOut, 1, { at: V.at(8) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rs7, 0, { at: V.at(8), dur: 0.7, ease: ease.move });
  tl.tween(endPic, 1, { at: V.at(8) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ghostP, 1, { at: V.on(8, 'bolt'), dur: 0.4, ease: ease.enter });
  tl.tween(ghostP, 0, { at: V.on(8, 'artist') + 0.2, dur: V.on(8, 'shares') - V.on(8, 'artist') - 0.2, ease: ease.enter });
  const shareT = ch('shareT');
  const join = ch('join');
  tl.tween(shareT, 1, { at: V.on(8, "shares the reader's own eyes"), dur: 0.8, ease: ease.enter });
  tl.tween(join, 1, { at: V.on(8, "shares the reader's own eyes") + 0.3, dur: 0.9, ease: ease.draw });
  tl.tween(learnL, 1, { at: V.on(8, 'the reader learned to draw'), dur: 0.5, ease: ease.enter });
  tl.tween(drawBeam, 1, { at: V.on(8, 'learned'), dur: 0.5, ease: ease.draw });
  const openT = ch('openT');
  tl.tween(openL, 1, { at: V.on(8, 'Why its editing still trails') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(openT, 1, { at: V.on(8, 'Why its editing still trails'), dur: V.after(8, 'open') - V.on(8, 'Why its editing still trails'), ease: ease.linear });

  return {
    tl, life, intro, pic, mask, fill, paintBeam, maskL, see, cap, capBeam, lean, stage1, stage2, picOut, cards, merge, runL,
    climb, dim, n53, n62, cardsL, mark, tankOut, hbIn, hbUp, n39, mmIn, lens, lowL, scoresOut, ghost, rows, ticks, focus,
    n881, n827, rowsOut, engL, bBar, bNum, qBar, size5, notReason, zh, qName, qNum, qbOut, edit, e1, n366, e2, size6,
    sizeNot, uName, uNum, caveat, edOut, yes, rs7, rows7, good7, ticks7, chip7, head7, mdUp, meUp, panelsOut, endPic,
    ghostP, drawBeam, learnL, openL, shareT, join, trickL, sketchL, testTag, sizeLit, zh7, openT,
  };
}
const scene = buildScene();

function Bar({ x, base, w, h, color, o = 1, hot = 0 }: { x: number; base: number; w: number; h: number; color: string; o?: number; hot?: number }) {
  if (o <= 0.001 || h <= 0.2) return null;
  return (
    <g opacity={o}>
      <rect x={x} y={base - h} width={w} height={h} fill={color} fillOpacity={0.85} />
      <rect x={x} y={base - h} width={w} height={h} fill={`url(#${ID}-bar)`} />
      <rect x={x} y={base - h} width={w} height={3} fill="#ffffff" opacity={0.6} />
      {hot > 0.001 && <rect x={x - 5} y={base - h - 5} width={w + 10} height={h + 5} rx={4} fill="none" stroke={mix(color, '#ffffff', 0.4)} strokeWidth={3} opacity={hot} />}
    </g>
  );
}

/** a block whose height is the model's size in billions of parameters; Beers is the reader plus its small head */
function SizeBlock({ x, w, billions, head = 0, color, o }: { x: number; w: number; billions: number; head?: number; color: string; o: number }) {
  if (o <= 0.001) return null;
  const hb = billions * SIZE.per * o;
  const hh = head * SIZE.per * o;
  return (
    <g>
      <rect x={x} y={SIZE.base - hb} width={w} height={hb} fill={color} fillOpacity={0.75} stroke={mix(color, '#ffffff', 0.4)} strokeWidth={1.5} />
      {head > 0 && <rect x={x} y={SIZE.base - hb - hh} width={w} height={hh} fill={HEAD} />}
    </g>
  );
}

function SizePanel({ o, rival, rivalB, rivalL, color, sizes = true, top }: { o: number; rival: string; rivalB: number; rivalL: string; color: string; sizes?: boolean; top: number }) {
  if (o <= 0.001) return null;
  const k = smooth(o);
  return (
    <g opacity={clamp(o * 1.6)}>
      <line x1={SIZE.a - 24} x2={SIZE.b + SIZE.w + 24} y1={SIZE.base} y2={SIZE.base} stroke={DIM} strokeWidth={2} />
      <Label x={(SIZE.a + SIZE.b + SIZE.w) / 2} y={SIZE.base - top * SIZE.per - 36} size={26} weight={600} color={INK}>
        size
      </Label>
      <SizeBlock x={SIZE.a} w={SIZE.w} billions={4} head={0.5} color={READER} o={k} />
      <SizeBlock x={SIZE.b} w={SIZE.w} billions={rivalB} color={color} o={k} />
      <Label x={SIZE.a + SIZE.w / 2} y={SIZE.base + 32} size={22} weight={600} color={READER}>
        Beers
      </Label>
      <Label x={SIZE.a + SIZE.w / 2} y={SIZE.base + 58} size={22} weight={500} color={INK} opacity={sizes ? 1 : 0}>
        4B + 0.5B
      </Label>
      <Label x={SIZE.b + SIZE.w / 2} y={SIZE.base + 32} size={22} weight={600} color={color}>
        {rival}
      </Label>
      <Label x={SIZE.b + SIZE.w / 2} y={SIZE.base + 58} size={22} weight={500} color={INK} opacity={sizes ? 1 : 0}>
        {rivalL}
      </Label>
    </g>
  );
}

/** a tiny reader (four plates) with its head, for the training-stage strip */
function StageIcon({ x, y, o, lock = false, card = false }: { x: number; y: number; o: number; lock?: boolean; card?: boolean }) {
  if (o <= 0.001) return null;
  const plate = lock ? '#2c6b66' : READER;
  return (
    <g opacity={o}>
      <rect x={x - 18} y={y - 16} width={36} height={8} rx={1.5} fill={HEAD} />
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} x={x - 18} y={y - 4 + k * 6} width={36} height={4} rx={1} fill={plate} />
      ))}
      {lock && (
        <g transform={`translate(${x + 26},${y + 6})`}>
          <path d="M-4,-2 L-4,-6 A4,4 0 0 1 4,-6 L4,-2" fill="none" stroke={INK} strokeWidth={2} />
          <rect x={-6} y={-2} width={12} height={10} rx={2} fill={INK} />
        </g>
      )}
      {card && (
        <g>
          <line x1={x + 18} y1={y + 6} x2={x + 26} y2={y + 6} stroke={INK} strokeWidth={2} />
          <rect x={x + 26} y={y - 4} width={18} height={20} rx={3} fill="#f4f7fb" />
          <circle cx={x + 39} cy={y + 2} r={2.4} fill={HEAD} />
          <path d={`M ${x + 28} ${y + 14} L ${x + 33} ${y + 5} L ${x + 37} ${y + 10} L ${x + 39} ${y + 8} L ${x + 42} ${y + 14} Z`} fill={READER} />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const flow = life * 0.35;
  const shimmer = life * 9;
  const intro = g(scene.intro);

  // the reader steps back a little for the answer, then stands full again
  const rs = lerp(1, 0.8, smooth(g(scene.rs7)));
  const sx = lerp(SX, 230, smooth(g(scene.rs7)));
  const top = stackTop(SB, rs);
  const dim = g(scene.dim);
  const glow = (i: number) => 1 - dim * (0.7 + 0.3 * (((i * 7) % 5) / 4));

  // the picture: the game in lines 0–1; the closing canvas in line 8
  const picOut = smooth(g(scene.picOut));
  const picO = g(scene.pic) * (1 - picOut);
  const pr = { x: CV.x - 60 * picOut, y: CV.y, size: CV.size };
  const maskP = g(scene.mask);
  const fillP = g(scene.fill);
  const maskFn = (p: number) => {
    const i = maskOrder.get(p);
    if (i === undefined) return 0;
    return smooth(stag(maskP, i, MASKED.length, 4)) * (1 - smooth(stag(fillP, i, MASKED.length, 4)));
  };
  const endPic = g(scene.endPic);
  const shareT = g(scene.shareT);
  const join = g(scene.join);
  const stage1 = g(scene.stage1);
  const stage2 = g(scene.stage2);

  // line 2–3: cards, tank, HallusionBench and MMBench
  const cardsP = g(scene.cards);
  const merge = g(scene.merge);
  const climb = smooth(g(scene.climb));
  const avg = lerp(AVG_DRAW, AVG_GAME, climb);
  const tankOut = g(scene.tankOut);
  const n53 = g(scene.n53);
  const n62 = g(scene.n62);
  const mark = g(scene.mark);
  const scoresOut = g(scene.scoresOut);
  const hbIn = smooth(g(scene.hbIn));
  const hbV = lerp(HB.before, HB.after, smooth(g(scene.hbUp)));
  const mmIn = smooth(g(scene.mmIn));
  const lens = smooth(g(scene.lens));

  const cardEls: ReactNode[] = [];
  if (cardsP > 0 && merge < 0.999) {
    for (let k = 0; k < 6; k++) {
      const up = smooth(stag(cardsP, k, 6, 2));
      if (up <= 0.001) continue;
      if (merge <= 0.001) {
        // as chapter 1 left them: trained to read and draw, no game yet
        cardEls.push(
          <ScoreCard
            key={k}
            id={`${ID}-c${k}`}
            x={cardX(k)}
            base={CARD.base + (1 - up) * 40}
            value={DRAW6[k] * up}
            name={TESTS6[k]}
            row={k % 2}
            nameO={up}
            opacity={up}
            wave={life * 0.6 + k * 0.3}
          />,
        );
      } else {
        // pouring into the tank: each card slides into its sixth of it and takes the tank's scale, at 0.53
        const m = smooth(clamp(merge * 1.3 - k * 0.06));
        const w = lerp(CARD.w, TANK.w / 6 + 0.6, m);
        const x = lerp(cardX(k) - CARD.w / 2, TANK.x + (k * TANK.w) / 6, m);
        const base = lerp(CARD.base, TANK.base, m);
        const fillPx = lerp(DRAW6[k] * CARD.per, AVG_DRAW * TANK.per, m);
        cardEls.push(
          <g key={k}>
            <Vial id={`${ID}-m${k}`} x={x} base={base} w={w} h={lerp(CARD.h, TANK.h, m)} fill={fillPx} flat={m > 0.5} glass={1 - m} wave={life * 0.6 + k * 0.3} />
            <Label x={cardX(k)} y={CARD.base + 34 + (k % 2) * 27} size={21} weight={600} color={INK} opacity={1 - span(merge, 0, 0.45)}>
              {TESTS6[k]}
            </Label>
          </g>,
        );
      }
    }
  }
  const tankO = merge > 0 ? span(merge, 0.7, 1) * (1 - tankOut) : 0;
  const cardsLO = g(scene.cardsL) * (1 - span(merge, 0, 0.5));

  // line 4: rows
  const ghost = g(scene.ghost);
  const rowsP = g(scene.rows);
  const rowsO = 1 - g(scene.rowsOut);
  const focus = smooth(g(scene.focus));
  const ocr = T7[OCR7];
  const ocrY = rowY(ROWS4, OCR7);

  // line 5: drawing
  const qbO = 1 - g(scene.qbOut);
  const bBar = smooth(g(scene.bBar));
  const qBar = smooth(g(scene.qBar));
  const zh = smooth(g(scene.zh));
  const beersV = lerp(48.58, 48.97, zh);
  const qwenV = lerp(48.48, 49.23, zh);

  // line 6: editing
  const edit = g(scene.edit);
  const editO = edit <= 1 ? edit : 2 - edit;
  const e1 = smooth(g(scene.e1));
  const e2 = smooth(g(scene.e2));
  const edO = 1 - g(scene.edOut);
  const uName = g(scene.uName);
  const SLOT_H = 200;

  // line 7: the answer
  const yes = smooth(g(scene.yes));
  const qx = lerp(640, 520, yes);
  const panelsO = 1 - g(scene.panelsOut);
  const rows7 = g(scene.rows7);
  const mdUp = smooth(g(scene.mdUp));
  const meUp = smooth(g(scene.meUp));
  const head7 = g(scene.head7);

  const seeSpots: [number, number][] = [
    [0.2, 0.25],
    [0.15, 0.8],
    [0.55, 0.7],
  ];
  const headTip: [number, number] = [sx + 120 * rs, top - HEAD_H * rs - 4];

  // line 8: two links, one from each tinted group of plates to the head
  const sideX = sx + (PL.W / 2 + PL.DX) * rs + 4;
  const headY = top - 6 * rs - (HEAD_H / 2) * rs + (PL.DY / 2) * rs;
  const eyesY = SB - 1.5 * PL.P * rs + (PL.DY / 2) * rs;
  const lmY = SB - 7 * PL.P * rs + (PL.DY / 2) * rs;
  const link = (y0: number, bow: number) => `M${sideX},${y0} C${sideX + bow},${y0} ${sideX + bow},${headY} ${sideX + 2},${headY}`;

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-bar`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.25} />
          <stop offset="0.4" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </linearGradient>
        <clipPath id={`${ID}-lens`}>
          <circle cx={LENS.x} cy={LENS.y} r={LENS.r} />
        </clipPath>
      </defs>

      {/* the question, and its answer */}
      {yes > 0.001 && <rect x={qx - 250} y={QUESTION_Y - 38} width={500 + 230 * yes} height={54} rx={27} fill={GOOD} opacity={0.1 * yes} />}
      <Label x={qx} y={QUESTION_Y} size={34} color={INK} opacity={intro}>
        {QUESTION}
      </Label>
      <Label x={qx + 250 + 24} y={QUESTION_Y} size={36} weight={800} anchor="start" color={GOOD} opacity={yes}>
        Partly yes
      </Label>

      {/* the original reader, as a ghost behind */}
      <Reader id={`${ID}-ghost`} x={SX - 90 * ghost} base={SB} ghost opacity={ghost} />
      <Label x={48} y={128} size={24} anchor="start" weight={600} color={DIM} opacity={ghost}>
        original
      </Label>
      <Label x={48} y={156} size={24} anchor="start" weight={600} color={DIM} opacity={ghost}>
        reader
      </Label>
      {/* the reader and its head */}
      <Reader
        id={`${ID}-r`}
        x={sx}
        base={SB}
        scale={rs}
        glow={glow}
        flow={flow}
        opacity={intro}
        tint={shareT > 0.001 ? (i) => (i < EYE_PLATES ? [EYES, 0.6 * shareT] : [LM, 0.55 * shareT]) : undefined}
      />
      {/* the head shares the reader's own eyes and language: one link from each */}
      {join > 0.001 &&
        [
          { y0: eyesY, bow: 92, c: EYES },
          { y0: lmY, bow: 52, c: LM },
        ].map(({ y0, bow, c }, k) => (
          <g key={k}>
            <path d={link(y0, bow)} fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" pathLength={1} strokeDasharray={`${join} 2`} opacity={0.95} />
            <circle cx={sideX} cy={y0} r={5} fill={c} opacity={clamp(join * 4)} />
            <circle cx={sideX + 2} cy={headY} r={5} fill={c} opacity={span(join, 0.9, 1)} />
          </g>
        ))}
      <Head id={`${ID}-h`} x={sx} base={top - 6 * rs} scale={rs} flow={life * 0.5} opacity={intro} />

      {/* the book's way of picturing it, under the beams */}
      <Label x={TAG1.x} y={TAG1.y} size={22} weight={600} color={INK} opacity={g(scene.sketchL)}>
        a way to picture it,
      </Label>
      <Label x={TAG1.x} y={TAG1.y + 27} size={22} weight={600} color={INK} opacity={g(scene.sketchL)}>
        not a measured result
      </Label>

      {/* the two training stages: the reader frozen first, then everything trains with reading mixed in */}
      {(stage1 > 0.001 || stage2 > 0.001) && (
        <g>
          <Label x={STAGE.hx} y={STAGE.y - 32} size={22} anchor="start" weight={600} color={DIM} opacity={stage1}>
            how the finished model is trained
          </Label>
          <StageIcon x={STAGE.x1} y={STAGE.y} o={stage1} lock />
          <Label x={STAGE.x1 + 50} y={STAGE.y - 6} size={20} anchor="start" weight={600} color={INK} opacity={stage1}>
            Stage 1: reader frozen,
          </Label>
          <Label x={STAGE.x1 + 50} y={STAGE.y + 18} size={20} anchor="start" weight={500} color={INK} opacity={stage1}>
            new parts learn
          </Label>
          <path d={`M${STAGE.x2 - 58},${STAGE.y} L${STAGE.x2 - 34},${STAGE.y} M${STAGE.x2 - 42},${STAGE.y - 7} L${STAGE.x2 - 34},${STAGE.y} L${STAGE.x2 - 42},${STAGE.y + 7}`} fill="none" stroke={DIM} strokeWidth={2.5} strokeLinecap="round" opacity={stage2} />
          <StageIcon x={STAGE.x2} y={STAGE.y} o={stage2} card />
          <Label x={STAGE.x2 + 56} y={STAGE.y - 6} size={20} anchor="start" weight={600} color={INK} opacity={stage2}>
            Stage 2: all parts train,
          </Label>
          <Label x={STAGE.x2 + 56} y={STAGE.y + 18} size={20} anchor="start" weight={500} color={INK} opacity={stage2}>
            reading mixed in
          </Label>
        </g>
      )}

      {/* the game's picture */}
      {picO > 0.001 && <PixelCanvas s={s} id={`${ID}-pic`} x={pr.x} y={pr.y} size={pr.size} clear={1} mask={maskFn} shimmer={shimmer} opacity={picO} glow={0.5} />}
      {picO > 0.001 &&
        MASKED.map((p) => {
          const i = maskOrder.get(p) ?? 0;
          const f = stag(fillP, i, MASKED.length, 4);
          const hot = Math.sin(clamp(f) * Math.PI) * (maskP > 0 ? 1 : 0);
          if (hot <= 0.01) return null;
          const ts = pr.size / NP;
          return <rect key={p} x={pr.x + (p % NP) * ts} y={pr.y + Math.floor(p / NP) * ts} width={ts} height={ts} fill="none" stroke={HEAD} strokeWidth={3} opacity={hot * picO} />;
        })}
      <Beam from={[SX + 120, top - HEAD_H - 4]} to={[pr.x + pr.size * 0.6, pr.y + pr.size * 0.3]} bend={-60} draw={Math.max(g(scene.paintBeam), g(scene.lean))} flow={life} color={HEAD} width={3.5} marks={8} opacity={1 - picOut} />
      {/* the trick this chapter is about, named from the first word; "masking" lights on its word */}
      <Label x={56} y={104} size={28} anchor="start" weight={500} color={INK} opacity={g(scene.trickL)}>
        <tspan>the other trick: </tspan>
        <tspan fontWeight={g(scene.maskL) > 0.5 ? 800 : 600} fill={mix(INK, HEAD, g(scene.maskL))}>
          masking
        </tspan>
      </Label>
      {seeSpots.map(([u, v], k) => (
        <Beam key={k} from={[CV.x + u * CV.size, CV.y + v * CV.size]} to={[SX + 115, top + 70 + v * 200]} bend={10} draw={g(scene.see)} flow={-life * 0.8} color={READER} width={2.5} marks={6} />
      ))}
      <g opacity={Math.min(1, g(scene.cap) * 3)}>
        <Label x={CV.x + CV.size / 2} y={CV.y - 24} size={24} italic weight={500} color={INK} typed={g(scene.cap)}>
          “a street with a shop sign”
        </Label>
      </g>
      <Beam from={[CV.x + 20, CV.y - 34]} to={[SX + 100, top + 40]} bend={30} draw={g(scene.capBeam)} flow={life * 0.8} color={INK} width={2} marks={5} mark={2.5} />

      {/* chapter 1's six named cards, pouring into the average */}
      {cardEls}
      <Label x={(cardX(0) + cardX(5)) / 2} y={CARD.base - CARD.h - 28} size={24} weight={600} color={INK} opacity={cardsLO}>
        chapter 1's 10,000-step test · no stage named
      </Label>
      {tankO > 0.001 && (
        <g opacity={tankO}>
          <Vial id={`${ID}-tank`} x={TANK.x} base={TANK.base} w={TANK.w} h={TANK.h} fill={avg * TANK.per} wave={life * 0.6} />
          {climb > 0.001 && <rect x={TANK.x} y={tankY(avg)} width={TANK.w} height={Math.max(0, tankY(AVG_DRAW) - tankY(avg))} fill={GOOD} opacity={0.35 * climb} />}
          {n53 > 0.001 && <line x1={TANK.x - 8} x2={TANK.x + TANK.w + 8} y1={tankY(AVG_DRAW)} y2={tankY(AVG_DRAW)} stroke={INK} strokeWidth={2} strokeDasharray="6 6" opacity={0.7 * n53} />}
          <Label x={TANK.x + TANK.w + 30} y={tankY(AVG_DRAW) + lerp(88, 76, n62) - lerp(96, 44, n62) * 0.85 - 14} size={24} anchor="start" weight={600} color={BAD} opacity={n53}>
            without the game:
          </Label>
          <Label x={TANK.x + TANK.w + 30} y={tankY(AVG_DRAW) + lerp(88, 76, n62)} size={lerp(96, 44, n62)} anchor="start" weight={700} color={BAD} opacity={n53}>
            0.53
          </Label>
          <Label x={TANK.x + TANK.w + 30} y={tankY(avg) + 18 - 84} size={24} anchor="start" weight={600} color={GOOD} opacity={n62}>
            with the game:
          </Label>
          <Label x={TANK.x + TANK.w + 30} y={tankY(avg) + 18} size={80} anchor="start" weight={800} color={GOOD} opacity={n62}>
            0.62
          </Label>
          <Label x={TANK.x + TANK.w / 2} y={TANK.base + 36} size={24} weight={600} color={INK}>
            average of the six tests
          </Label>
          <Label x={TANK.x + TANK.w / 2} y={TANK.base + 66} size={22} weight={500} color={INK} opacity={g(scene.runL)}>
            a test run, not the finished model
          </Label>
          {mark > 0 && (
            <g>
              <line x1={TANK.x - 26} x2={lerp(TANK.x - 26, TANK.x + TANK.w + 10, mark)} y1={tankY(AVG_READ)} y2={tankY(AVG_READ)} stroke={INK} strokeWidth={3} strokeDasharray="8 6" />
              <Label x={TANK.x - 40} y={tankY(AVG_READ) + 8} size={24} anchor="end" weight={500} color={INK} opacity={mark}>
                reading only
              </Label>
              <Label x={TANK.x - 40} y={tankY(AVG_READ) + 72} size={56} anchor="end" weight={700} color={INK} opacity={mark}>
                0.60
              </Label>
            </g>
          )}
        </g>
      )}

      {/* HallusionBench, back level with its old mark; MMBench, a hair under, seen through a lens */}
      {hbIn > 0.001 && scoresOut < 1 && (
        <g opacity={1 - scoresOut}>
          <ScoreCard
            id={`${ID}-hb`}
            x={HB.x}
            base={CARD.base + (1 - hbIn) * 30}
            value={hbV * hbIn}
            mark={HB.mark}
            markO={hbIn}
            name={TESTS6[HB6]}
            nameSize={27}
            opacity={hbIn}
            widen={1.5}
            wave={life * 0.6}
          />
          <Label x={HB.x - 52} y={CARD.base - HB.mark * CARD.per + 8} size={22} anchor="end" weight={500} color={INK} opacity={hbIn}>
            reading only
          </Label>
          <Label x={HB.x + 56} y={CARD.base - HB.mark * CARD.per + 26} size={72} anchor="start" weight={800} color={GOOD} opacity={g(scene.n39)}>
            0.39
          </Label>
          <ScoreCard
            id={`${ID}-mm`}
            x={MMB.x}
            base={CARD.base + (1 - mmIn) * 30}
            value={MMB.value * mmIn}
            mark={MMB.mark}
            markO={mmIn}
            name={TESTS6[MMB6]}
            nameSize={27}
            opacity={mmIn}
            widen={1.5}
            wave={life * 0.6 + 1}
          />
          {lens > 0.001 && (
            <g opacity={clamp(lens * 1.5)}>
              {/* where the lens looks: the gap between MMBench's liquid and its reading-only mark */}
              <ellipse cx={MMB.x} cy={MMB_GAP_Y} rx={48} ry={12} fill="none" stroke="#dfe7f2" strokeWidth={2} />
              <line x1={MMB.x - 48} y1={MMB_GAP_Y} x2={LENS.x + LENS.r * 0.86} y2={LENS.y + LENS.r * 0.5} stroke="#dfe7f2" strokeWidth={1.5} opacity={0.5} />
              <g clipPath={`url(#${ID}-lens)`}>
                <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="#0d161e" />
                {(() => {
                  const z = LENS.zoom * lens;
                  const yOf = (v: number) => LENS.y + (CARD.base - v * CARD.per - MMB_GAP_Y) * z;
                  const yLiq = yOf(MMB.value);
                  const yMark = yOf(MMB.mark);
                  return (
                    <g>
                      <rect x={LENS.x - LENS.r} y={yLiq} width={LENS.r * 2} height={LENS.r * 2} fill={READER} fillOpacity={0.8} />
                      <rect x={LENS.x - LENS.r} y={yLiq} width={LENS.r * 2} height={4} fill="#d9fffb" />
                      <rect x={LENS.x - LENS.r} y={yMark} width={LENS.r * 2} height={Math.max(0, yLiq - yMark)} fill={BAD} opacity={0.4} />
                      <line x1={LENS.x - LENS.r} x2={LENS.x + LENS.r} y1={yMark} y2={yMark} stroke={INK} strokeWidth={3} strokeDasharray="9 7" />
                    </g>
                  );
                })()}
              </g>
              <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="none" stroke="#dfe7f2" strokeWidth={4} />
            </g>
          )}
          <Label x={LENS.x - LENS.r - 14} y={LENS.y - 4} size={30} anchor="end" weight={700} color={BAD} opacity={g(scene.lowL)}>
            still lower
          </Label>
          <Label x={LENS.x - LENS.r - 14} y={LENS.y + 24} size={22} anchor="end" weight={600} color={INK} opacity={g(scene.lowL)}>
            a hair
          </Label>
          <Label x={(HB.x + MMB.x) / 2} y={CARD.base + 82} size={24} weight={600} color={INK} opacity={g(scene.testTag)}>
            10,000-step test
          </Label>
        </g>
      )}

      {/* seven reading tests against the original, one row each */}
      <ReadingRows {...ROWS4} up={rowsP} head={span(rowsP, 0, 0.3)} ticks={g(scene.ticks)} mark={focus} ocrNote={focus} dimOthers={0.6 * focus} beersName="Beers (finished model)" opacity={rowsO} />
      {rowsO > 0.001 && (
        <g opacity={rowsO}>
          <Label x={rowX(ROWS4, ocr[0]) + 16} y={ocrY + 12} size={32} anchor="start" weight={700} color={INK} opacity={g(scene.n881)}>
            88.1
          </Label>
          <Label x={rowX(ROWS4, ocr[0]) + 92} y={ocrY + 10} size={28} anchor="start" weight={600} color={INK} opacity={g(scene.n827)}>
            →
          </Label>
          <Label x={rowX(ROWS4, ocr[0]) + 126} y={ocrY + 14} size={44} anchor="start" weight={800} color={BAD} opacity={g(scene.n827)}>
            82.7
          </Label>
        </g>
      )}

      {/* the English drawing test: level with a far larger drawing-only model */}
      {(bBar > 0 || g(scene.engL) > 0 || g(scene.qName) > 0) && qbO > 0.001 && (
        <g opacity={qbO}>
          <Label x={QB_HEAD.x} y={QB_HEAD.y} size={26} weight={600} color={INK} opacity={g(scene.engL) * (1 - zh)}>
            Qwen-Image-Bench English overall · higher wins
          </Label>
          <Label x={QB_HEAD.x} y={QB_HEAD.y} size={26} weight={600} color={INK} opacity={zh}>
            Chinese: Qwen-Image a little ahead
          </Label>
          <line x1={BARS.a - 24} x2={BARS.b + BARS.w + 24} y1={BARS.base} y2={BARS.base} stroke={DIM} strokeWidth={2} opacity={bBar} />
          <Bar x={BARS.a} base={BARS.base} w={BARS.w} h={beersV * QB_PER * bBar} color={READER} />
          {/* Qwen-Image's place waits empty, named, until its score is said */}
          <rect x={BARS.b} y={BARS.base - qwenV * QB_PER} width={BARS.w} height={qwenV * QB_PER} fill="none" stroke={OTHER} strokeWidth={2} strokeDasharray="6 5" opacity={0.55 * g(scene.qName) * (1 - qBar)} />
          <Bar x={BARS.b} base={BARS.base} w={BARS.w} h={qwenV * QB_PER * qBar} color={OTHER} hot={zh} />
          {/* both scores in one line over the bars, each number on its own word */}
          <Label x={708} y={BARS.base - 48.58 * QB_PER - 30} size={30} weight={800} color={INK} opacity={g(scene.bNum) > 0.001 ? 1 - zh : 0}>
            <tspan fill={READER} opacity={g(scene.bNum)}>Beers 48.58</tspan>
            <tspan fill={DIM} opacity={g(scene.qName)}>{' · '}</tspan>
            <tspan fill={OTHER} opacity={g(scene.qName)}>{'Qwen-Image '}</tspan>
            <tspan fill={OTHER} opacity={g(scene.qNum)}>48.48</tspan>
          </Label>
          <Label x={BARS.a + BARS.w / 2} y={BARS.base + 34} size={28} weight={700} color={READER} opacity={bBar}>
            Beers
          </Label>
          <Label x={BARS.b + BARS.w / 2} y={BARS.base + 34} size={28} weight={700} color={OTHER} opacity={g(scene.qName)}>
            Qwen-Image
          </Label>
          <SizePanel o={g(scene.size5)} rival="Qwen-Image" rivalB={20} rivalL="20B" color={OTHER} top={20} />
          <Label x={(SIZE.a + SIZE.b + SIZE.w) / 2} y={SIZE.base + 96} size={22} weight={600} color={INK} opacity={g(scene.notReason)}>
            size: not tested here
          </Label>
        </g>
      )}

      {/* editing: a before and after (an example), then two scores, sizes beside */}
      {editO > 0.001 && (
        <g opacity={editO}>
          <PixelCanvas s={s} id={`${ID}-before`} x={880} y={150} size={140} clear={1} glow={0} />
          <path d={`M1030,220 L1056,220 M1046,210 L1056,220 L1046,230`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <PixelCanvas s={s} id={`${ID}-after`} x={1066} y={150} size={140} clear={1} night={1} glow={0} />
          <Label x={1206} y={322} size={22} weight={500} anchor="end" color={DIM}>
            an example
          </Label>
        </g>
      )}
      {(e1 > 0 || uName > 0) && edO > 0.001 && (
        <g opacity={edO}>
          <Label x={(BARS.a + BARS.b + BARS.w) / 2} y={BARS.base - SLOT_H - 34} size={26} weight={600} color={INK} opacity={Math.max(e1, uName)}>
            ImgEdit's own scale
          </Label>
          <line x1={BARS.a - 24} x2={BARS.b + BARS.w + 24} y1={BARS.base} y2={BARS.base} stroke={DIM} strokeWidth={2} opacity={Math.max(e1, uName)} />
          <Bar x={BARS.a} base={BARS.base} w={BARS.w} h={3.66 * ED_PER * e1} color={READER} />
          {/* UniSpace: an empty outline, named, filled when its score is said; as tall as that score, so it claims no more */}
          <rect x={BARS.b} y={BARS.base - 4.28 * ED_PER} width={BARS.w} height={4.28 * ED_PER} rx={3} fill="none" stroke={OTHER} strokeWidth={2} strokeDasharray="6 5" opacity={0.6 * uName * (1 - e2)} />
          <Bar x={BARS.b} base={BARS.base} w={BARS.w} h={4.28 * ED_PER * e2} color={OTHER} />
          <Label x={BARS.a + BARS.w / 2} y={BARS.base - 3.66 * ED_PER - 18} size={60} weight={800} color={INK} opacity={g(scene.n366)}>
            3.66
          </Label>
          <Label x={BARS.b + BARS.w / 2} y={BARS.base - 4.28 * ED_PER - 18} size={60} weight={800} color={INK} opacity={g(scene.uNum)}>
            4.28
          </Label>
          <Label x={BARS.a + BARS.w / 2} y={BARS.base + 34} size={28} weight={700} color={READER} opacity={e1}>
            Beers
          </Label>
          <Label x={BARS.a + BARS.w / 2} y={BARS.base + 62} size={22} weight={500} color={INK} opacity={e1}>
            4B + 0.5B
          </Label>
          <Label x={BARS.b + BARS.w / 2} y={BARS.base + 34} size={28} weight={700} color={OTHER} opacity={uName}>
            UniSpace
          </Label>
          <Label x={BARS.b + BARS.w / 2} y={BARS.base + 62} size={22} weight={500} color={INK} opacity={g(scene.size6)}>
            8B + 8B
          </Label>
          <Label x={(BARS.a + BARS.b + BARS.w) / 2} y={BARS.base + 104} size={20} weight={600} color={INK} opacity={g(scene.caveat)}>
            Other papers' numbers:
          </Label>
          <Label x={(BARS.a + BARS.b + BARS.w) / 2} y={BARS.base + 130} size={20} weight={600} color={INK} opacity={g(scene.caveat)}>
            judges and settings may differ.
          </Label>
          <SizePanel o={g(scene.size6)} rival="UniSpace" rivalB={16} rivalL="8B + 8B" color={OTHER} sizes={false} top={16} />
          <Label x={(SIZE.a + SIZE.b + SIZE.w) / 2} y={SIZE.base + 96} size={lerp(22, 24, g(scene.sizeLit))} weight={lerp(500, 700, g(scene.sizeLit))} color={mix(DIM, '#ffffff', g(scene.sizeLit))} opacity={g(scene.sizeNot)}>
            size: not tested here
          </Label>
        </g>
      )}

      {/* the answer: the same rows, ticked; the drawing pair level, the editing pair behind */}
      {panelsO > 0.001 && rows7 > 0 && (
        <g opacity={panelsO}>
          <ReadingRows {...ROWS7} up={rows7} head={head7 * span(rows7, 0, 0.3)} good={g(scene.good7)} ticks={g(scene.ticks7)} beersName="Beers (finished model)" />
          {g(scene.chip7) > 0.001 && (
            <g opacity={g(scene.chip7)}>
              <rect x={CHIP7.x} y={CHIP7.y} width={344} height={112} rx={16} fill="#121b26" stroke={BAD} strokeOpacity={0.55} strokeWidth={1.5} />
              <Label x={CHIP7.x + 18} y={CHIP7.y + 36} size={24} anchor="start" weight={700} color={BAD}>
                average of the seven:
              </Label>
              <Label x={CHIP7.x + 18} y={CHIP7.y + 66} size={24} anchor="start" weight={700} color={BAD}>
                about 1.5 points lower
              </Label>
              <Label x={CHIP7.x + 18} y={CHIP7.y + 96} size={22} anchor="start" weight={500} color={INK}>
                our arithmetic from Table 2
              </Label>
            </g>
          )}
          <g opacity={span(mdUp, 0, 0.3)}>
            <Label x={(MD.a + MD.b + MD.w) / 2} y={MINI.top - 10} size={24} weight={600} color={INK}>
              drawing
            </Label>
            <line x1={MD.a - 12} x2={MD.b + MD.w + 12} y1={MINI.base} y2={MINI.base} stroke={DIM} strokeWidth={2} />
            <Bar x={MD.a} base={MINI.base} w={MD.w} h={48.58 * MD.per * mdUp} color={READER} />
            <Bar x={MD.b} base={MINI.base} w={MD.w} h={48.48 * MD.per * mdUp} color={OTHER} />
            <Label x={MD.a + MD.w / 2} y={MINI.base + 30} size={21} weight={600} color={READER}>
              Beers
            </Label>
            <Label x={MD.b + MD.w / 2} y={MINI.base + 56} size={21} weight={600} color={OTHER}>
              Qwen-Image
            </Label>
          </g>
          <Label x={(MD.a + MD.b + MD.w) / 2} y={MINI.base + 88} size={21} weight={600} color={INK} opacity={g(scene.zh7)}>
            Chinese: Qwen-Image a little ahead
          </Label>
          <g opacity={span(meUp, 0, 0.3)}>
            <Label x={(ME.a + ME.b + ME.w) / 2} y={MINI.top - 10} size={24} weight={600} color={INK}>
              editing
            </Label>
            <line x1={ME.a - 12} x2={ME.b + ME.w + 12} y1={MINI.base} y2={MINI.base} stroke={DIM} strokeWidth={2} />
            <Bar x={ME.a} base={MINI.base} w={ME.w} h={3.66 * ME.per * meUp} color={READER} />
            <Bar x={ME.b} base={MINI.base} w={ME.w} h={4.28 * ME.per * meUp} color={OTHER} />
            <Label x={ME.a + ME.w / 2} y={MINI.base + 30} size={21} weight={600} color={READER}>
              Beers
            </Label>
            <Label x={ME.b + ME.w / 2} y={MINI.base + 56} size={21} weight={600} color={OTHER}>
              UniSpace
            </Label>
          </g>
        </g>
      )}

      {/* the end: no bolted-on painter; the reader's own head draws */}
      <Painter id={`${ID}-ghostp`} x={500} y={270} o={0.32 * g(scene.ghostP)} />
      {endPic > 0.001 && <PixelCanvas s={s} id={`${ID}-end`} x={CV8.x} y={CV8.y} size={CV8.size} clear={1} shimmer={shimmer} opacity={endPic} glow={0.5 + 0.3 * g(scene.drawBeam)} />}
      <Beam from={headTip} to={[CV8.x - 6, CV8.y + 60]} bend={-50} draw={g(scene.drawBeam)} flow={life} color={HEAD} width={4} marks={9} />
      <Label x={CV8.x + CV8.size / 2} y={CV8.y + CV8.size + 48} size={34} weight={700} color={INK} opacity={g(scene.learnL)}>
        The reader learned to draw
      </Label>
      {g(scene.openL) > 0.001 && (
        <g opacity={g(scene.openL)}>
          <rect x={CV8.x + CV8.size / 2 - 274} y={CV8.y + CV8.size + 66} width={548} height={46} rx={23} fill="#121b26" stroke={INK} strokeOpacity={0.6} strokeWidth={1.5} />
          <Label x={CV8.x + CV8.size / 2 - 246} y={CV8.y + CV8.size + 98} size={26} anchor="start" weight={600} color={INK} typed={g(scene.openT)}>
            Open: why it trails UniSpace on ImgEdit
          </Label>
        </g>
      )}
      {/* the ghost painter's aim at the canvas */}
      {g(scene.ghostP) > 0.001 && (
        <line
          x1={500 + PAINTER_NOZZLE[0]}
          y1={270 + PAINTER_NOZZLE[1]}
          x2={CV8.x - 4}
          y2={CV8.y + CV8.size / 2}
          stroke={OTHER}
          strokeWidth={2}
          strokeDasharray="5 6"
          opacity={0.3 * g(scene.ghostP)}
        />
      )}
    </g>
  );
}

export const vizScene = () => scene;
