// Notes Between Tokens, chapter 4: three glass columns on one arithmetic budget fill for each test (math, tracked
// boxes); the chapter 1 ruler returns with Recurloop on it; then the stopwatches, the memory cost, and the answer.
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  CLEAN,
  CastDefs,
  DIM,
  DesignGlyph,
  GlassCase,
  IVORY,
  LABEL,
  Label,
  LossRuler,
  Motes,
  NOTE_COPY,
  Note,
  RIGHT,
  StageLight,
  TEAL,
  TokenCard,
  bump,
  clamp01,
  lerp,
  rulerX,
  stag,
} from './cast';
import type { RulerMarker } from './cast';

const voice = voiceTrack(recording);
const UID = 'notes-between-tokens-4';
const ui = colors.font.ui;

const PLAIN = '#9aa3ad';
const MULT_GREY = '#bdb8ae';
const FLOOR = 455;
const TOP = 200;
const PX = (FLOOR - TOP) / 100; // pixels per point, 0 to 100
const COLS = [
  { x: 400, name: 'plain model', color: PLAIN },
  { x: 640, name: 'looped', color: TEAL },
  { x: 880, name: 'Recurloop', color: AMBER },
];
const CW = 150;
// GSM8K at 1.3B, FLOP-matched (Table 1): plain 46.63, looped 59.67, Recurloop 73.24, shown rounded as spoken
const GSM = [46.63, 59.67, 73.24];
const GSM_TXT = ['47', '60', '73'];
// tracked boxes, changed boxes only (Section 5.4): 4.9, 4.9, 24.1
const BOX = [4.9, 4.9, 24.1];
const BOX_TXT = ['4.9', '4.9', '24.1'];
// passes over the 130B-token dataset (Table 1): plain 561B tokens, looped 275B, Recurloop 130B once
const PAGES = [4, 2, 1];
const PAGE_TXT = ['561B tokens', '275B tokens', '130B tokens, once'];
// loss at 1.3B, FLOP-matched (Table 1): plain 1.35, looped 1.30, Recurloop 1.30
const LX0 = 380;
const LX1 = 900;
const LV0 = 1.25;
const LV1 = 1.4;
const LTICKS = [1.25, 1.3, 1.35, 1.4];
const LMINOR = Array.from({ length: 16 }, (_, i) => 1.25 + i * 0.01);
const LY = 92;
const lx = (v: number) => LX0 + ((v - LV0) / (LV1 - LV0)) * (LX1 - LX0);

// seven boxes and the items that move between them (a sketch of the test)
const BOXES = Array.from({ length: 7 }, (_, i) => 400 + i * 80);
const ITEM_COLORS = ['#e8e8e8', TEAL, '#c9a0ff', '#e8e8e8', '#8fb4d9', TEAL, '#c9a0ff'];
const ORANGE = '#fb8c3c';
const BOX_Y = 62;
const HOPS: [number, number][] = [
  [1, 4],
  [5, 2],
];

// the stopwatches (Section 5.5: on a fixed 84B-token dataset at 400M, 0.418× the FLOPs at 39.7% against 51.2% MFU
// gives 0.54 of the time; worked out, not timed)
const WT = { x: 420, y: 262 };
const WR = { x: 800, y: 262 };
// memory (Section 5.2: two-pass decoding keeps 2× the KV cache)
const MEM_L = 250;
const MEM_R = [560, 640];
const MEM_ONE = 980;
const MEM_W = 70;
// the two small reads beneath the sheets (chapter 2's tapes, in miniature)
const TAPE_X = [520, 580, 640, 700, 760];
const TAPE_Y = [526, 576];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const V = voice;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);

  const life = ch('life', 0);
  const cols = ch('cols', 0);
  const floorLit = ch('floorLit', 0);
  const lbl = ch('lbl', 0);
  const pair = ch('pair', 0);
  const pages = ch('pages', 0);
  const pagesOut = ch('pagesOut', 0);
  const loss = ch('loss', 0);
  const plainMk = ch('plainMk', 0);
  const tie = ch('tie', 0);
  const dropL = ch('dropL', 0);
  const dropR = ch('dropR', 0);
  const fillP = ch('fillP', 0);
  const fillL = ch('fillL', 0);
  const fillR = ch('fillR', 0);
  const nP = ch('nP', 0);
  const nL = ch('nL', 0);
  const nR = ch('nR', 0);
  const mathCap = ch('mathCap', 0);
  const gapLine = ch('gapLine', 0);
  const boxes = ch('boxes', 0);
  const hop = ch('hop', 0);
  const changed = ch('changed', 0);
  const boxCap = ch('boxCap', 0);
  const bP = ch('bP', 0);
  const bR = ch('bR', 0);
  const mode = ch('mode', 0); // 0 math, 1 boxes
  const colsOut = ch('colsOut', 0);
  const ruler = ch('ruler', 0);
  const recLand = ch('recLand', 0);
  const recNum = ch('recNum', 0);
  const pulseL = ch('pulseL', 0);
  const pulseE = ch('pulseE', 0);
  const halfTag = ch('halfTag', 0);
  const watches = ch('watches', 0);
  const run = ch('run', 0);
  const tag400 = ch('tag400', 0);
  const n054 = ch('n054', 0);
  const watchesOut = ch('watchesOut', 0);
  const mem = ch('mem', 0);
  const memL = ch('memL', 0);
  const memR = ch('memR', 0);
  const largest = ch('largest', 0);
  const memOut = ch('memOut', 0);
  const sheetsIn = ch('sheetsIn', 0);
  const question = ch('question', 0);
  const yes = ch('yes', 0);
  const caseLit = ch('caseLit', 0);
  const filt = ch('filt', 0);
  const calip = ch('calip', 0);
  const tape = ch('tape', 0);
  const tapeOut = ch('tapeOut', 0);
  const tapeRun = ch('tapeRun', 0);
  const tap = ch('tap', 0);
  const source = ch('source', 0);
  const qOut = ch('qOut', 0);
  const pen = ch('pen', 0);
  const penLift = ch('penLift', 0);
  const motto = ch('motto', 0);
  const sizeTag = ch('sizeTag', 0);
  const tieTag = ch('tieTag', 0);
  const objLbl = ch('objLbl', 0);
  const chgLbl = ch('chgLbl', 0);
  const loopLand = ch('loopLand', 0);
  const tagData = ch('tagData', 0);
  const inA = ch('inA', 0);
  const inB = ch('inB', 0);
  const dotted = ch('dotted', 0);
  const memOne = ch('memOne', 0);
  const sheetX = ch('sheetX', 640);
  const title = ch('title', 0);
  const subtitle = ch('subtitle', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0: three columns rise from one floor; [same arithmetic budget] lights the floor; each is named as it is said.
  tl.tween(cols, 1, { at: V.on(0, 'three models'), dur: 1.2, ease: ease.move });
  tl.tween(floorLit, 1, { at: V.on(0, 'same arithmetic budget'), dur: 0.9, ease: ease.draw });
  tl.tween(lbl, 1, { at: V.on(0, 'plain one'), dur: 0.5, ease: ease.enter });
  tl.tween(lbl, 2, { at: V.on(0, 'looped one'), dur: 0.5, ease: ease.enter });
  tl.tween(lbl, 3, { at: V.on(0, 'Recurloop'), dur: 0.5, ease: ease.enter });
  tl.tween(pair, 1, { at: V.on(0, 'two-copy design'), dur: 0.7, ease: ease.enter });
  tl.tween(sizeTag, 1, { at: V.on(0, 'biggest size'), dur: 0.5, ease: ease.enter });

  // 1: pages of the same text, with what each model read: four on [again and again], two on [fewer times], one on
  //    [once].
  tl.tween(pages, 1, { at: V.on(1, 'again and again'), dur: 0.9, ease: ease.enter });
  tl.tween(pages, 2, { at: V.on(1, 'fewer times'), dur: 0.7, ease: ease.enter });
  tl.tween(pages, 3, { at: V.on(1, 'once'), dur: 0.6, ease: ease.enter });

  // 2: a ticked loss strip, 1.28 to 1.38: plain at 1.35 on [loss]; the looped model and Recurloop drop in as they
  //    are named; on [tie] both land on the same tick, 1.30, under one label, and hold until the math chart comes.
  //    Then math: plain 47 (silent), Recurloop [73 out of 100], looped [60], held side by side with a bracket.
  tl.tween(pair, 0, { at: V.at(2), dur: 0.5, ease: ease.move });
  tl.tween(loss, 1, { at: V.on(2, 'loss'), dur: 0.6, ease: ease.enter });
  tl.tween(plainMk, 1, { at: V.on(2, 'loss') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(dropL, 1, { at: V.on(2, 'looped model') + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(dropR, 1, { at: V.on(2, 'and Recurloop'), dur: 0.6, ease: ease.move });
  tl.tween(tie, 1, { at: V.on(2, 'tie') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(tieTag, 1, { at: V.on(2, 'tie'), dur: 0.5, ease: ease.enter });
  tl.tween(pagesOut, 1, { at: V.on(2, 'tie'), dur: 0.6, ease: ease.move });
  const mathIn = V.on(2, 'math word problems');
  tl.tween(loss, 0, { at: V.on(2, 'grade-school'), dur: 0.45, ease: ease.move });
  tl.tween(mathCap, 1, { at: V.on(2, 'math') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fillP, GSM[0], { at: V.on(2, 'math word problems'), dur: 1.0, ease: ease.move });
  tl.tween(nP, 1, { at: V.on(2, 'math word problems') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(fillR, GSM[2], { at: V.on(2, '73') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(nR, 1, { at: V.on(2, '73') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(fillL, GSM[1], { at: V.on(2, '60') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(nL, 1, { at: V.on(2, '60') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gapLine, 1, { at: V.on(2, '60') + 0.6, dur: 0.6, ease: ease.draw });

  // 3: [hides objects in seven boxes]: the math chart empties and goes (bars, numbers, bracket, caption) and seven
  //    boxes come up, one dot named. [moves some around]: items hop, and the boxes that changed get orange outlines,
  //    one named. [boxes that were changed]: the columns refill on changed boxes: 4.9 for plain and looped, 24.1.
  const hide = V.on(3, 'hides objects');
  for (const c of [nP, nL, nR, gapLine, mathCap]) tl.tween(c, 0, { at: hide - 0.1, dur: 0.4, ease: ease.move });
  for (const c of [fillP, fillL, fillR]) tl.tween(c, 0, { at: hide - 0.1, dur: 0.6, ease: ease.move });
  tl.set(mode, 1, hide + 0.6);
  tl.tween(boxes, 1, { at: hide, dur: 0.8, ease: ease.enter });
  tl.tween(objLbl, 1, { at: V.on(3, 'objects'), dur: 0.5, ease: ease.enter });
  const mv = V.on(3, 'moves some');
  tl.tween(hop, 1, { at: mv, dur: 1.4, ease: ease.move });
  tl.tween(changed, 1, { at: mv + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(chgLbl, 1, { at: mv + 0.8, dur: 0.5, ease: ease.enter });
  const chg = V.on(3, 'changed boxes');
  tl.tween(boxCap, 1, { at: chg, dur: 0.6, ease: ease.enter });
  tl.tween(fillP, BOX[0], { at: V.on(3, '4.9'), dur: 0.7, ease: ease.move });
  tl.tween(fillL, BOX[1], { at: V.on(3, '4.9'), dur: 0.7, ease: ease.move });
  tl.tween(bP, 1, { at: V.on(3, '4.9') + 0.2, dur: 0.5, ease: ease.enter });
  // the amber column rises from the floor on [Recurloop gets] and stops at 24.1 on [24.1]
  const rg = V.on(3, 'Recurloop gets');
  tl.tween(fillR, BOX[2], { at: rg, dur: V.on(3, '24.1') - rg + 0.15, ease: ease.move });
  tl.tween(bR, 1, { at: V.on(3, '24.1'), dur: 0.5, ease: ease.enter });

  // 4: the columns hold through [Back on the small test], then the chapter 1 ruler slides back with its three
  //    designs. [did win]: the two copies land at 2.080, left of all three; [2.098] the looped model pulses;
  //    [half the training tokens]: a tag under the 2.080, held until the ruler leaves.
  //    The ruler comes with its ticks, its size and the two earlier designs; the looped model lands only on [2.098].
  const back = V.on(4, 'Back on the small test');
  tl.tween(colsOut, 1, { at: back - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(sizeTag, 0, { at: back - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(ruler, 1, { at: back, dur: 0.8, ease: ease.move });
  tl.tween(recLand, 1, { at: V.on(4, 'Recurloop'), dur: 0.9, ease: ease.move });
  tl.tween(recNum, 1, { at: V.on(4, '2.080'), dur: 0.5, ease: ease.enter });
  tl.tween(loopLand, 1, { at: V.on(4, '2.098') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(halfTag, 1, { at: V.on(4, 'half the training tokens'), dur: 0.6, ease: ease.enter });

  // 5: two labelled stopwatches. [fixed dataset] and [400 million] name the setting; both run; Recurloop's stops on
  //    [0.54 of the time]. The inputs come under the clocks on [arithmetic] and [speed]; [not timed] dots its rim.
  const a5 = V.at(5);
  tl.tween(ruler, 0, { at: a5, dur: 0.7, ease: ease.move });
  tl.tween(watches, 1, { at: a5 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(tagData, 1, { at: V.on(5, 'fixed dataset'), dur: 0.5, ease: ease.enter });
  const s0 = V.on(5, '400 million');
  tl.tween(tag400, 1, { at: s0, dur: 0.5, ease: ease.enter });
  const stop = V.on(5, '0.54');
  const full = (stop - s0) / 0.54;
  tl.tween(run, 1, { at: s0, dur: full, ease: ease.linear });
  tl.tween(n054, 1, { at: stop + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(inA, 1, { at: V.on(5, 'arithmetic') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(inB, 1, { at: V.on(5, 'and speed') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dotted, 1, { at: V.on(5, 'not timed'), dur: 0.6, ease: ease.draw });

  // 6: the cost. On [cost] a single teal stack of memory builds tile by tile for the looped model; on [keeps twice
  //    the stored memory] a double amber stack for Recurloop generating in two passes, whole by [stored memory];
  //    then Recurloop's one-pass mode, a single stack, builds beside it. [1.3 billion]: the largest size tested.
  const a6 = V.at(6);
  tl.tween(watchesOut, 1, { at: a6, dur: 0.7, ease: ease.move });
  tl.tween(mem, 1, { at: a6 + 0.3, dur: 0.7, ease: ease.enter });
  const cost = V.on(6, 'cost');
  const twice = V.on(6, 'keeps twice');
  tl.tween(memL, 1, { at: cost, dur: twice - cost - 0.3, ease: ease.linear });
  tl.tween(memR, 1, { at: twice, dur: V.after(6, 'stored memory') - twice, ease: ease.linear });
  tl.tween(memOne, 1, { at: V.on(6, 'earlier tokens'), dur: 1.1, ease: ease.linear });
  tl.tween(largest, 1, { at: V.on(6, '1.3 billion'), dur: 0.6, ease: ease.enter });

  // 7: the two copies return. [So the answer is yes]: the question from chapter 1, and its answer. [stays clean]:
  //    the case lights. [filtered and rescaled]: shutters and caliper. [second read]: two small tapes, read 1 over
  //    read 2, slide in beneath the sheets, and three notes run down one card to the right.
  const a7 = V.at(7);
  tl.tween(memOut, 1, { at: a7, dur: 0.7, ease: ease.move });
  tl.tween(sheetsIn, 1, { at: a7 + 0.2, dur: 1.1, ease: ease.move });
  tl.tween(question, 1, { at: V.on(7, 'so the answer') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(yes, 1, { at: V.on(7, 'yes'), dur: 0.6, ease: ease.enter });
  tl.tween(caseLit, 1, { at: V.on(7, 'stays clean'), dur: 0.6, ease: ease.enter });
  tl.tween(filt, 1, { at: V.on(7, 'filtered'), dur: 1.4, ease: ease.linear });
  tl.tween(calip, 1, { at: V.on(7, 'rescaled'), dur: 1.3, ease: ease.linear });
  const read2 = V.on(7, 'second read');
  tl.tween(tape, 1, { at: read2, dur: 0.8, ease: ease.move });
  tl.tween(tapeRun, 1, { at: read2 + 0.5, dur: 1.2, ease: ease.move });

  // 8: the tapes hold into [notes helped], then clear and the two copies step left. [The paper]: its name comes up on
  //    the right, the links complete on the last word. [keeping the token's own copy clean]: a pen hovers over the
  //    clean copy and lifts away on [clean]; the last line comes up at the top and stays through the quiet.
  const a8 = V.at(8);
  tl.tween(tapeOut, 1, { at: V.on(8, 'helped'), dur: 0.6, ease: ease.move });
  tl.tween(sheetX, 400, { at: V.on(8, 'helped') + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(qOut, 1, { at: a8, dur: 0.7, ease: ease.move });
  tl.tween(caseLit, 0.5, { at: a8, dur: 0.8, ease: ease.move });
  tl.tween(title, 1, { at: V.on(8, 'The paper') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(subtitle, 1, { at: V.on(8, 'ties') - 0.05, dur: 0.6, ease: ease.enter });
  const keep = V.on(8, 'keeping');
  tl.tween(pen, 1, { at: keep - 0.15, dur: 0.55, ease: ease.enter });
  tl.tween(penLift, 1, { at: V.on(8, 'clean'), dur: 0.8, ease: ease.move });
  tl.tween(motto, 1, { at: keep - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(source, 1, { at: V.on(8, 'copy'), dur: 0.5, ease: ease.enter });

  return {
    tl,
    e: { sizeTag, tieTag, objLbl, chgLbl, loopLand, tagData, inA, inB, dotted, memOne, sheetX, title, subtitle },
    a: { life, cols, floorLit, lbl, pair, pages, pagesOut, loss, plainMk, tie, dropL, dropR, fillP, fillL, fillR, nP, nL, nR, mathCap, gapLine },
    b: { boxes, hop, changed, boxCap, bP, bR, mode, colsOut, ruler, recLand, recNum, pulseL, pulseE, halfTag },
    c: { watches, run, tag400, n054, watchesOut, mem, memL, memR, largest, memOut },
    d: { sheetsIn, question, yes, caseLit, filt, calip, tape, tapeOut, tapeRun, tap, source, qOut, pen, penLift, motto },
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const { a, b, c, d, e } = scene;
  const t = s.get(a.life);
  const bob = Math.sin(t * 0.9) * 2.5;
  const colO = 1 - s.get(b.colsOut);
  const colRise = s.get(a.cols);
  const lbl = s.get(a.lbl);
  const fills = [s.get(a.fillP), s.get(a.fillL), s.get(a.fillR)];
  const boxMode = s.get(b.mode) > 0.5;
  const pages = s.get(a.pages);
  const pagesOut = s.get(a.pagesOut);

  const markers: RulerMarker[] = [
    { kind: 'looped', v: 2.098, name: 'looped model, no note', value: '2.098', color: TEAL, land: s.get(e.loopLand), from: null, show: s.get(e.loopLand) > 0.001 ? 1 : 0, num: clamp01(s.get(e.loopLand) * 2 - 1), label: { x: rulerX(2.098) - 18, y: 212, anchor: 'end' } },
    { kind: 'adds', v: 2.102, name: 'adds the note', value: '2.102', color: AMBER, land: 1, from: null, show: 1, num: 1, pulse: s.get(b.pulseE), label: { x: rulerX(2.102) - 20, y: 212, anchor: 'start' } },
    { kind: 'mult', v: 2.118, name: 'multiplies the note in', value: '2.118', color: MULT_GREY, land: 1, from: null, show: 1, num: 1, pulse: s.get(b.pulseE), label: { x: rulerX(2.118), y: 288, anchor: 'middle' } },
    { kind: 'recurloop', v: 2.08, name: 'Recurloop', value: '2.080', color: AMBER, land: s.get(b.recLand), from: null, show: s.get(b.recLand) > 0.001 ? 1 : 0, num: s.get(b.recNum), label: { x: rulerX(2.08), y: 268, anchor: 'middle' }, nameSize: 30 },
  ];

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={640} y={340} rx={620} ry={320} />
      <Motes t={t} />

      {/* the three columns on one floor: one arithmetic budget */}
      {colO > 0.002 && (
        <g opacity={colO}>
          <line x1={300} x2={980} y1={FLOOR} y2={FLOOR} stroke={LABEL} strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />
          {(() => {
            const fl = s.get(a.floorLit);
            if (fl <= 0.002) return null;
            const x0 = 640 - 340 * fl;
            const x1 = 640 + 340 * fl;
            return (
              <g>
                <line x1={x0} x2={x1} y1={FLOOR} y2={FLOOR} stroke={IVORY} strokeOpacity={0.22} strokeWidth={14} strokeLinecap="round" />
                <line x1={x0} x2={x1} y1={FLOOR} y2={FLOOR} stroke="#fff6e2" strokeWidth={4} strokeLinecap="round" />
              </g>
            );
          })()}
          {COLS.map((col, i) => {
            const rise = stag(colRise, i, 3, 0.6);
            const h = (FLOOR - TOP) * rise;
            const fh = fills[i] * PX;
            return (
              <g key={col.name}>
                {h > 1 && (
                  <>
                    <rect x={col.x - CW / 2} y={FLOOR - h} width={CW} height={h} rx={16} fill="#ffffff" fillOpacity={0.035} stroke={IVORY} strokeOpacity={0.3} strokeWidth={2} />
                    <rect x={col.x - CW / 2 + 10} y={FLOOR - h + 12} width={10} height={Math.max(0, h - 30)} rx={5} fill="#ffffff" opacity={0.07} />
                  </>
                )}
                {fh > 0.5 && (
                  <g>
                    <rect x={col.x - CW / 2 + 6} y={FLOOR - fh} width={CW - 12} height={fh} rx={Math.min(10, fh / 2)} fill={col.color} opacity={0.9} />
                    <rect x={col.x - CW / 2 + 6} y={FLOOR - fh} width={CW - 12} height={Math.min(fh, 6)} rx={3} fill="#ffffff" opacity={0.35} />
                  </g>
                )}
                <Label x={col.x} y={FLOOR + 42} text={col.name} size={30} color={col.color === PLAIN ? LABEL : col.color} opacity={clamp01(lbl - i)} />
              </g>
            );
          })}
          {/* the two-copy design, by the amber column */}
          <DesignGlyph uid={UID} kind="recurloop" x={1040} y={FLOOR - 60 + bob} s={0.3} opacity={s.get(a.pair)} />
          {/* the same text, read again and again: pages inside each column, with how much each model read */}
          {pages > 0.002 &&
            COLS.map((col, i) => {
              const u = clamp01(pages - i) * (1 - pagesOut);
              if (u <= 0.002) return null;
              const n = PAGES[i];
              return (
                <g key={`p${i}`} opacity={u}>
                  {Array.from({ length: n }, (_, k) => {
                    const ku = clamp01(u * n * 1.2 - k);
                    const x = col.x - 44 + k * 7 - (n - 1) * 3.5;
                    const y = FLOOR - 128 - k * 26 + (1 - ku) * 20;
                    return (
                      <g key={k} opacity={ku}>
                        <rect x={x} y={y} width={88} height={112} rx={6} fill={IVORY} stroke="#2b2519" strokeOpacity={0.3} />
                        {[0, 1, 2, 3, 4].map((l) => (
                          <line key={l} x1={x + 12} x2={x + 12 + [62, 52, 60, 44, 56][l]} y1={y + 20 + l * 17} y2={y + 20 + l * 17} stroke="#2b2519" strokeOpacity={0.4} strokeWidth={3} strokeLinecap="round" />
                        ))}
                      </g>
                    );
                  })}
                  <Label x={col.x} y={FLOOR - 128 - (n - 1) * 26 - 18} text={PAGE_TXT[i]} size={24} color={col.color === PLAIN ? LABEL : col.color} />
                </g>
              );
            })}
          {/* math, or changed boxes: what the columns measure, and the numbers on them */}
          <Label x={640} y={TOP - 22} text="math word problems solved, out of 100" size={26} color={DIM} opacity={s.get(a.mathCap)} />
          <Label x={640} y={TOP - 22} text="changed boxes, percent right" size={26} color={DIM} opacity={s.get(b.boxCap)} />
          {COLS.map((col, i) => {
            const o = boxMode ? (i < 2 ? s.get(b.bP) : s.get(b.bR)) : [s.get(a.nP), s.get(a.nL), s.get(a.nR)][i];
            const v = boxMode ? BOX[i] : GSM[i];
            const txt = boxMode ? BOX_TXT[i] : GSM_TXT[i];
            const size = boxMode ? (i === 2 ? 64 : 48) : i === 0 ? 56 : 72;
            return <Label key={col.name} x={col.x} y={FLOOR - v * PX - 16} text={txt} size={size} weight={700} color={col.color === PLAIN ? LABEL : col.color} opacity={o} />;
          })}
          {(() => {
            const g = s.get(a.gapLine);
            if (g <= 0.002) return null;
            const y60 = FLOOR - GSM[1] * PX;
            const y73 = FLOOR - GSM[2] * PX;
            const x = COLS[2].x - CW / 2 - 14;
            return (
              <g opacity={g} stroke={RIGHT} strokeWidth={3} strokeLinecap="round" fill="none">
                <line x1={COLS[1].x + CW / 2} x2={COLS[2].x - CW / 2} y1={y60} y2={y60} strokeDasharray="6 7" strokeOpacity={0.8} />
                <path d={`M${x + 8} ${y73} L${x} ${y73} L${x} ${lerp(y73, y60, g)} L${x + 8} ${lerp(y73, y60, g)}`} />
              </g>
            );
          })()}
          {/* the loss strip at 1.3B: looped above, Recurloop below, both on 1.30 */}
          {(() => {
            const r = s.get(a.loss);
            if (r <= 0.002) return null;
            const tie = s.get(a.tie);
            const pm = s.get(a.plainMk);
            const dl = s.get(a.dropL);
            const dr = s.get(a.dropR);
            const x30 = lx(1.3);
            const x35 = lx(1.35);
            // teal waits a little above the 1.30 tick and closes onto it on [tie]; amber rises in from below
            const oT = -(1 - tie) * 16 - (1 - dl) * 24;
            const oR = (1 - dr) * 30;
            return (
              <g opacity={r} fontFamily={ui}>
                <line x1={LX0} x2={LX1} y1={LY} y2={LY} stroke={LABEL} strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
                {LMINOR.map((v) => (
                  <line key={v} x1={lx(v)} x2={lx(v)} y1={LY - 4} y2={LY + 4} stroke={LABEL} strokeOpacity={0.35} strokeWidth={1.5} />
                ))}
                {LTICKS.map((v) => {
                  const x = lx(v);
                  return (
                    <g key={v}>
                      <line x1={x} x2={x} y1={LY - 8} y2={LY + 8} stroke={LABEL} strokeOpacity={0.55} strokeWidth={2} />
                      <Label x={x} y={LY + 54} text={v.toFixed(2)} size={20} weight={500} color={LABEL} opacity={0.75} />
                    </g>
                  );
                })}
                <Label x={LX0 - 34} y={LY + 10} text="loss" anchor="end" size={28} />
                <Label x={LX0 - 34} y={LY + 42} text="← better" anchor="end" size={22} color={RIGHT} />
                <g opacity={pm}>
                  <path d={`M${x35 - 10} ${LY - 21} L${x35 + 10} ${LY - 21} L${x35} ${LY - 5} Z`} fill={PLAIN} />
                  <Label x={x35} y={LY - 30} text="plain model 1.35" size={22} weight={500} color={PLAIN} />
                </g>
                <g opacity={clamp01(dl * 1.5)}>
                  <path d={`M${x30 - 10} ${LY - 21 + oT} L${x30 + 10} ${LY - 21 + oT} L${x30} ${LY - 5 + oT} Z`} fill={TEAL} />
                  <Label x={x30 - 16} y={LY - 30} text="looped" anchor="end" size={26} color={TEAL} />
                </g>
                <g opacity={clamp01(dr * 1.5)}>
                  <path d={`M${x30 - 9} ${LY + 19 + oR} L${x30 + 9} ${LY + 19 + oR} L${x30} ${LY + 5 + oR} Z`} fill={AMBER} />
                  <Label x={x30 + 22} y={LY + 26} text="Recurloop" anchor="start" size={26} color={AMBER} />
                </g>
                <Label x={(LX0 + LX1) / 2} y={LY + 90} text="1.30 and 1.30: no gain over looped" size={24} weight={600} color={LABEL} opacity={s.get(e.tieTag)} />
              </g>
            );
          })()}
          {/* seven boxes */}
          {(() => {
            const bx = s.get(b.boxes);
            if (bx <= 0.002) return null;
            const hop = s.get(b.hop);
            const chg = s.get(b.changed);
            return (
              <g opacity={bx}>
                {BOXES.map((x, i) => {
                  const isChanged = HOPS.some(([from, to]) => to === i || from === i);
                  const c = isChanged ? chg : 0;
                  return (
                    <g key={i}>
                      <rect x={x - 30} y={BOX_Y} width={60} height={50} rx={8} fill="#ffffff" fillOpacity={0.04} stroke={IVORY} strokeOpacity={0.4 * (1 - c)} strokeWidth={2} />
                      {c > 0.01 && <rect x={x - 30} y={BOX_Y} width={60} height={50} rx={8} fill="none" stroke={ORANGE} strokeOpacity={c} strokeWidth={3.5} />}
                    </g>
                  );
                })}
                <Label x={BOXES[0]} y={BOX_Y + 84} text="object" size={22} weight={600} color={LABEL} opacity={s.get(e.objLbl)} />
                <Label x={BOXES[HOPS[0][1]]} y={BOX_Y + 84} text="changed box" size={22} weight={600} color={ORANGE} opacity={s.get(e.chgLbl)} />
                {BOXES.map((x, i) => {
                  const k = HOPS.findIndex(([from]) => from === i);
                  let cx = x;
                  let cyy = BOX_Y + 25;
                  if (k >= 0) {
                    const u = clamp01(hop * 1.6 - k * 0.3);
                    cx = lerp(x, BOXES[HOPS[k][1]], u);
                    cyy = BOX_Y + 25 - Math.sin(Math.PI * u) * 34;
                  } else if (HOPS.some(([, to]) => to === i)) {
                    return null; // an emptied target box holds nothing until the hop lands
                  }
                  return <circle key={`i${i}`} cx={cx} cy={cyy} r={12} fill={ITEM_COLORS[i]} />;
                })}
              </g>
            );
          })()}
        </g>
      )}

      {/* which models: 1.3B through lines 0 to 3 */}
      {s.get(e.sizeTag) > 0.002 && (
        <g opacity={s.get(e.sizeTag)}>
          <rect x={48} y={44} width={150} height={36} rx={18} fill="#11141b" stroke={LABEL} strokeOpacity={0.4} strokeWidth={1.5} />
          <Label x={123} y={69} text="1.3B models" size={22} weight={600} color={LABEL} />
        </g>
      )}

      {/* the loss ruler from chapter 1, sliding back in with its size; Recurloop lands on it */}
      <g transform={`translate(0 ${(1 - s.get(b.ruler)) * 40})`}>
        <LossRuler uid={UID} opacity={s.get(b.ruler)} better={1} markers={markers} zoomNote="zoomed in · 113M model" />
      </g>
      {/* Recurloop's 2.080 came from half the training tokens */}
      {(() => {
        const o = s.get(b.halfTag) * s.get(b.ruler);
        if (o <= 0.002) return null;
        const x = rulerX(2.08);
        return (
          <g opacity={o} transform={`translate(0 ${(1 - s.get(b.halfTag)) * 10})`}>
            <path d={`M${x - 7} 478 L${x + 7} 478 L${x} 468 Z`} fill={AMBER} />
            <Label x={x - 14} y={506} text="half the training tokens" anchor="start" size={24} weight={600} color={AMBER} />
          </g>
        );
      })()}

      {/* two stopwatches */}
      {(() => {
        const o = s.get(c.watches) * (1 - s.get(c.watchesOut));
        if (o <= 0.002) return null;
        const r = s.get(c.run);
        return (
          <g opacity={o}>
            <Stopwatch x={WT.x} y={WT.y} color={TEAL} u={r} />
            <Stopwatch x={WR.x} y={WR.y} color={AMBER} u={Math.min(r, 0.54)} />
            <Label x={WT.x} y={WT.y + 160} text="looped" size={30} color={TEAL} />
            <Label x={WR.x} y={WR.y + 160} text="Recurloop" size={30} color={AMBER} />
            {/* the setting: a fixed dataset, at 400M */}
            <g opacity={s.get(e.tagData)}>
              <rect x={190} y={56} width={364} height={40} rx={20} fill="#11141b" stroke={LABEL} strokeOpacity={0.4} strokeWidth={1.5} />
              <Label x={372} y={84} text="fixed dataset of 84B tokens" size={24} weight={600} color={LABEL} />
            </g>
            <g opacity={s.get(c.tag400)}>
              <rect x={578} y={56} width={512} height={40} rx={20} fill="#11141b" stroke={LABEL} strokeOpacity={0.4} strokeWidth={1.5} />
              <Label x={834} y={84} text="400M parameters = adjustable numbers" size={24} weight={600} color={LABEL} />
            </g>
            {/* Recurloop's clock was worked out, not timed: a dotted rim */}
            {s.get(e.dotted) > 0.002 && (
              <g opacity={s.get(e.dotted)}>
                <circle cx={WR.x} cy={WR.y} r={126} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray="3 9" strokeLinecap="round" />
                <Label x={WR.x + 154} y={WR.y + 100} text="worked out, not timed" anchor="start" size={22} weight={500} color={DIM} />
              </g>
            )}
            {/* the inputs: Recurloop's FLOPs against the looped model's, and the share of peak speed each used */}
            <text x={(WT.x + WR.x) / 2 + 40} y={WT.y + 212} textAnchor="middle" fontFamily={ui} fontSize={26} fontWeight={600} fill={LABEL}>
              <tspan opacity={s.get(e.inA)}>0.418× FLOPs, </tspan>
              <tspan opacity={s.get(e.inB)}>at 39.7% vs 51.2% of peak speed</tspan>
            </text>
            <g opacity={s.get(c.n054)} fontFamily={ui} fill={AMBER} fontWeight={700}>
              <text x={WR.x + 150} y={WR.y + 10} fontSize={80}>
                0.54×
              </text>
              <text x={WR.x + 154} y={WR.y + 58} fontSize={30} fontWeight={600}>
                the time
              </text>
            </g>
          </g>
        );
      })()}

      {/* memory: one stack for the looped model, two for Recurloop run in two passes */}
      {(() => {
        const o = s.get(c.mem) * (1 - s.get(c.memOut));
        if (o <= 0.002) return null;
        const stack = (x: number, u: number, color: string, key: string) =>
          Array.from({ length: 6 }, (_, j) => {
            const ju = clamp01(u * 7 - j);
            if (ju <= 0.002) return null;
            const y = FLOOR - 10 - (j + 1) * 36 - (1 - ju) * 16;
            return <rect key={`${key}${j}`} x={x - MEM_W / 2} y={y} width={MEM_W} height={30} rx={5} fill={color} opacity={0.88 * ju} />;
          });
        const memR = s.get(c.memR);
        const one = s.get(e.memOne);
        const midR = (MEM_R[0] + MEM_R[1]) / 2;
        const topY = FLOOR - 10 - 6 * 36;
        return (
          <g opacity={o}>
            <line x1={MEM_L - 90} x2={MEM_ONE + 90} y1={FLOOR} y2={FLOOR} stroke={LABEL} strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />
            {stack(MEM_L, s.get(c.memL), TEAL, 'l')}
            {stack(MEM_R[0], memR, AMBER, 'r0')}
            {stack(MEM_R[1], memR, AMBER, 'r1')}
            {stack(MEM_ONE, one, AMBER, 'o')}
            <Label x={MEM_L} y={FLOOR + 42} text="looped" size={30} color={TEAL} opacity={clamp01(s.get(c.memL) * 2)} />
            {/* generating in two passes: twice the stored memory */}
            <g opacity={clamp01(memR * 2.5)}>
              <Label x={midR} y={FLOOR + 40} text="generating: two passes per token, not reads" size={24} weight={600} color={AMBER} />
              <Label x={midR} y={topY - 46} text="twice the memory of" size={24} weight={600} color={AMBER} />
              <Label x={midR} y={topY - 18} text="earlier tokens (KV cache)" size={24} weight={600} color={AMBER} />
            </g>
            {/* or one pass per token */}
            <g opacity={clamp01(one * 2.5)}>
              <Label x={MEM_ONE} y={topY - 46} text="one pass per token:" size={24} weight={600} color={AMBER} />
              <Label x={MEM_ONE} y={topY - 18} text="1× memory, fastest" size={24} weight={600} color={AMBER} />
            </g>
            <g opacity={s.get(c.largest)}>
              <Label x={60} y={120} text="1.3 billion," anchor="start" size={30} color={LABEL} />
              <Label x={60} y={158} text="the largest tested" anchor="start" size={30} color={LABEL} />
            </g>
          </g>
        );
      })()}

      {/* the two copies: the answer */}
      {(() => {
        const si = s.get(d.sheetsIn);
        if (si <= 0.002) return null;
        const sc = lerp(0.7, 0.8, si);
        const gap = 240;
        const cx = s.get(e.sheetX);
        const lxx = cx - gap / 2;
        const rxx = cx + gap / 2;
        const tp = s.get(d.tape) * (1 - s.get(d.tapeOut));
        const y = 318 - 12 * tp + bob; // the sheets lift a little to make room for the two reads beneath
        const filt = s.get(d.filt);
        const calip = bump(s.get(d.calip));
        const gate = [1, 0.15, 0.9, 1, 0.1, 0.2, 0.85, 0.1];
        const hh = 170 * sc;
        const pen = s.get(d.pen);
        const lift = s.get(d.penLift);
        const tap = bump(s.get(d.tap));
        return (
          <g opacity={si}>
            <ellipse cx={lxx} cy={y} rx={180 * sc} ry={240 * sc} fill={`url(#${UID}-glow)`} opacity={0.5 + 0.5 * s.get(d.caseLit)} />
            <TokenCard uid={UID} x={lxx} y={y} scale={sc} word="France" paper={CLEAN} lit={0.4} />
            <GlassCase uid={UID} x={lxx} y={y} w={280 * sc} h={380 * sc} lit={s.get(d.caseLit)} />
            <TokenCard uid={UID} x={rxx} y={y} scale={sc} word="France" paper={NOTE_COPY} lit={0.4} />
            <Note uid={UID} x={rxx} y={y + 95 * sc} w={120 * sc * 0.95} h={84 * sc * 0.95} opacity={0.95} slats={filt > 0 && filt < 1 ? gate.map((g) => lerp(1, g, bump(filt))) : undefined} />
            {calip > 0.01 && (
              <g stroke={LABEL} strokeWidth={2} strokeDasharray="8 8" opacity={calip}>
                <line x1={rxx - 150 * sc} x2={rxx + 150 * sc} y1={y - hh} y2={y - hh} />
                <line x1={rxx - 150 * sc} x2={rxx + 150 * sc} y1={y + hh} y2={y + hh} />
              </g>
            )}
            <Label x={lxx} y={y + 190 * sc + 36} text="clean copy" size={30} color={CLEAN} />
            <Label x={rxx} y={y + 190 * sc + 36} text="note copy" size={30} color={AMBER} />
            {/* training's second read: read 1 over read 2, as in chapter 2, each note running one card to the right */}
            {tp > 0.002 && (
              <g opacity={tp} transform={`translate(0 ${(1 - tp) * 30})`}>
                {[0, 1].map((row) =>
                  TAPE_X.map((x, k) => <TokenCard key={`${row}-${k}`} uid={UID} x={x} y={TAPE_Y[row]} scale={0.12} lit={row === 0 ? 0.3 : 0.15} />),
                )}
                <Label x={TAPE_X[0] - 34} y={TAPE_Y[0] + 9} text="read 1" anchor="end" size={24} color={LABEL} />
                <Label x={TAPE_X[0] - 34} y={TAPE_Y[1] + 9} text="read 2" anchor="end" size={24} color={LABEL} />
                {[0, 1, 2].map((k) => {
                  const u = clamp01(s.get(d.tapeRun) * 1.5 - k * 0.25);
                  if (u <= 0.002) return null;
                  const x0 = TAPE_X[k] + 10;
                  const y0 = TAPE_Y[0] + 20;
                  const x1 = TAPE_X[k + 1] - 10;
                  const y1 = TAPE_Y[1] - 20;
                  return (
                    <g key={`n${k}`}>
                      <line x1={x0} y1={y0} x2={lerp(x0, x1, u)} y2={lerp(y0, y1, u)} stroke={AMBER} strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
                      <Note uid={UID} x={lerp(x0, x1, u)} y={lerp(y0, y1, u)} w={22} h={15} opacity={0.95} />
                    </g>
                  );
                })}
              </g>
            )}
            {tap > 0.01 && <ellipse cx={lxx + 30} cy={y - 190 * sc} rx={14 + 30 * s.get(d.tap)} ry={5 + 8 * s.get(d.tap)} fill="none" stroke={CLEAN} strokeWidth={2.5} opacity={0.8 * tap} />}
            {/* the pen comes in over the clean copy, hovers above its case without writing, and lifts away */}
            {pen > 0.002 && (
              <Pen x={lerp(lxx + 200, lxx + 30, pen) + lift * 150} y={lerp(y - 190 * sc - 40, y - 190 * sc - 14, pen) + Math.sin(t * 3.2) * 3 * pen - lift * 12} opacity={pen * (1 - lift)} />
            )}
          </g>
        );
      })()}
      {/* the paper's name and where to find it, on the right, complete on the last word */}
      {(() => {
        const ti = s.get(e.title);
        if (ti <= 0.002) return null;
        const x = 950;
        const sub = s.get(e.subtitle);
        const src = s.get(d.source);
        return (
          <g fontFamily={ui} textAnchor="middle">
            <text x={x} y={262} fontSize={32} fontWeight={700} fill={AMBER} opacity={ti}>
              Recurloop Transformer:
            </text>
            <text x={x} y={304} fontSize={26} fontWeight={600} fill={LABEL} opacity={sub}>
              Superposition Across Depth and Tokens
            </text>
            <text x={x} y={356} fontSize={22} fontWeight={500} fill={LABEL} opacity={src}>
              arXiv 2612.03907 · github.com/zgcagi/Recurloop
            </text>
          </g>
        );
      })()}
      {/* the question from chapter 1, answered */}
      {(() => {
        const q = s.get(d.question) * (1 - s.get(d.qOut));
        if (q <= 0.002) return null;
        return (
          <g fontFamily={ui} textAnchor="middle">
            <text x={640} y={82} fontSize={38} fontWeight={600} fill={LABEL} opacity={q}>
              Can a note travel without spoiling the token?
            </text>
            <text x={640} y={128} fontSize={34} fontWeight={700} fill={RIGHT} opacity={s.get(d.yes) * (1 - s.get(d.qOut))}>
              yes, with conditions
            </text>
          </g>
        );
      })()}
      {(() => {
        const m = s.get(d.motto);
        if (m <= 0.002) return null;
        return (
          <text x={640} y={72} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={46} fill={LABEL} opacity={m}>
            Don't write on the token.
          </text>
        );
      })()}
    </g>
  );
}

function Stopwatch({ x, y, color, u }: { x: number; y: number; color: string; u: number }) {
  const r = 110;
  const a = u * Math.PI * 2 - Math.PI / 2;
  const sweep =
    u >= 0.999 ? (
      <circle cx={x} cy={y} r={r - 16} fill={color} opacity={0.28} />
    ) : u > 0.001 ? (
      <path d={`M${x} ${y} L${x} ${y - r + 16} A${r - 16} ${r - 16} 0 ${u > 0.5 ? 1 : 0} 1 ${x + (r - 16) * Math.cos(a)} ${y + (r - 16) * Math.sin(a)} Z`} fill={color} opacity={0.28} />
    ) : null;
  return (
    <g>
      <rect x={x - 16} y={y - r - 30} width={32} height={20} rx={5} fill={color} opacity={0.85} />
      <circle cx={x} cy={y} r={r} fill="#0d1018" stroke={color} strokeWidth={6} />
      {Array.from({ length: 12 }, (_, i) => {
        const b = (i / 12) * Math.PI * 2;
        return <line key={i} x1={x + (r - 10) * Math.cos(b)} y1={y + (r - 10) * Math.sin(b)} x2={x + (r - 22) * Math.cos(b)} y2={y + (r - 22) * Math.sin(b)} stroke="#ffffff" strokeOpacity={0.4} strokeWidth={3} />;
      })}
      {sweep}
      <line x1={x} y1={y} x2={x + (r - 24) * Math.cos(a)} y2={y + (r - 24) * Math.sin(a)} stroke={color} strokeWidth={5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={8} fill={color} />
    </g>
  );
}

/** A pen, nib down. */
function Pen({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(65) scale(1.15)`} opacity={opacity}>
      <path d="M0 0 L-9 -26 L9 -26 Z" fill="#f0e6cf" />
      <path d="M0 0 L-3 -9 L3 -9 Z" fill="#2b2519" />
      <rect x={-11} y={-120} width={22} height={96} rx={6} fill="#cfd3dc" stroke="#fff6e2" strokeOpacity={0.8} strokeWidth={1.5} />
      <rect x={-11} y={-120} width={22} height={18} rx={6} fill="#fff6e2" opacity={0.9} />
    </g>
  );
}

export const vizScene = () => scene;
