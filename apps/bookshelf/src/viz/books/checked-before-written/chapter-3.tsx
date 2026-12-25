// Checked Before Written, chapter 3: one document page stands in the dark; it turns to show the code behind its 15
// headings, and the checker's lens reads that code, because a heading can look right and carry the wrong style.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CHECK,
  CYAN,
  Chalkboard,
  DIM,
  Eye,
  FONT,
  Glow,
  Hands,
  INK,
  Label,
  Lamp,
  Ledger,
  Lens,
  MONO,
  ORANGE,
  ROSE,
  TXT,
  YELLOW,
  clamp,
  lerp,
  mix,
  scribble,
  span,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'checked-before-written-3';

// ── the page ──
const PCX = 600;
const PW = 360;
const PX0 = PCX - PW / 2;
const PY0 = 64;
const PY1 = 486;
const N = 15;
const rowY = (i: number) => 98 + i * 26;
const rand = mulberry32(33);
const HEAD_LEN = Array.from({ length: N }, () => 90 + rand() * 120);
const BODY_LEN = Array.from({ length: N }, () => 60 + rand() * 150);
const CODE = Array.from({ length: N }, () => ({ a: 22 + rand() * 14, b: 36 + rand() * 30, tail: 30 + rand() * 80 }));
const MAG = 1.75;
// ── the rest of the desk ──
const SLIP = { x: 1040, y: 176 };
const GHOST = { x: 1040, y: 338 };
const BOARD = { x: 150, y: 282 };
const WALL_X = 293;
/** the token meter, beside the page once it has moved aside; it runs from 0 to 50% */
const METER_X = 700;
const M_TOP = 190;
const pctY = (p: number) => PY1 - (PY1 - M_TOP) * (p / 0.5);
const TICKS = [
  { p: 0.194, name: 'WeaveBench', v: '19.4%', note: '' },
  { p: 0.248, name: 'OSWorld', v: '24.8%', note: ' (output tokens only)' },
  { p: 0.381, name: 'Terminal-Bench', v: '38.1%', note: '' },
];
const DOTS = Array.from({ length: 26 }, (_, i) => ({ off: i / 26, x: 860 + rand() * 300, wob: rand() * 6 }));
/** where the lens parks beside the test slip, clear of its words */
const PARK = { x: 852, y: 136 };
// ── two made-up heading cards that look alike ──
const PAIR = [
  { x: 580, tag: 'Heading 1', chip: '#3d7fa6' },
  { x: 880, tag: 'Normal', chip: ROSE },
];
const PAIR_Y = 238;
// ── the hidden pass rule: three made-up cards ──
const OUT = { x: 410, y: 300 };
const TEST2 = { x: 740, y: 236 };
const SEAL = { x: 1070, y: 320 };
const OUT_INK = [0, 1, 2, 3].map((k) => scribble(-90, -20 + k * 24, [170, 140, 160, 110][k], 950 + k, 2.4));
const TEST2_INK = [0, 1].map((k) => scribble(-110, 12 + k * 30, [190, 150][k], 960 + k, 2.4));
type XY = { x: number; y: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const ledgerOut = tl.channel('ledgerOut', 0);
  const stand = tl.channel('stand', 0);
  const marks = tl.channel('marks', 0);
  const headLbl = tl.channel('headLbl', 0);
  const lo = tl.channel('lo', 0);
  const turn = tl.channel('turn', 0);
  const hands = tl.channel('hands', 0);
  const handsAt = tl.channel<XY>('handsAt', { x: 640, y: 600 });
  const edited = tl.channel('edited', 0);
  const styled = tl.channel('styled', 0);
  const xmlLbl = tl.channel('xmlLbl', 0);
  const slip = tl.channel('slip', 0);
  const slipAt = tl.channel<XY>('slipAt', { x: 1000, y: 250 });
  const slipS = tl.channel('slipS', 1);
  const zero = tl.channel('zero', 0);
  const zeroAt = tl.channel<XY & { k: number }>('zeroAt', { x: 210, y: 320, k: 1 });
  const menu = tl.channel('menu', 0);
  const sameLbl = tl.channel('sameLbl', 0);
  const lensA = tl.channel('lensA', 0);
  const lens = tl.channel<XY>('lens', { x: 1180, y: 300 });
  const ticks = tl.channel('ticks', 0);
  const countA = tl.channel('countA', 0);
  const eyes = tl.channel('eyes', 0);
  const seenLbl = tl.channel('seenLbl', 0);
  const nine = tl.channel('nine', 0);
  const xray = tl.channel('xray', 0);
  // line 5: the page moves aside for two heading cards that look the same
  const pageX = tl.channel('pageX', 0);
  const pageA = tl.channel('pageA', 1);
  const pairIn = tl.channel('pairIn', 0);
  const tags = tl.channel('tags', 0);
  const same = tl.channel('same', 0);
  const flip = tl.channel('flip', 0);
  const board = tl.channel('board', 0);
  const wall = tl.channel('wall', 0);
  const report = tl.channel('report', 0);
  const historyLbl = tl.channel('historyLbl', 0);
  const testLbl = tl.channel('testLbl', 0);
  const ghost = tl.channel('ghost', 0);
  const meter = tl.channel('meter', 0);
  const fill = tl.channel('fill', 0);
  const tokens = tl.channel('tokens', 0);
  const costLbl = tl.channel('costLbl', 0);
  const tint = tl.channel('tint', 0);
  // line 9: a made-up case where the pass rule is hidden
  const cards9 = tl.channel('cards9', 0);
  const seal = tl.channel('seal', 0);
  const qmark = tl.channel('qmark', 0);
  const bigTick = tl.channel('bigTick', 0);
  const sealRose = tl.channel('sealRose', 0);
  const rightLbl = tl.channel('rightLbl', 0);
  const lensGlow = tl.channel('lensGlow', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the ledger slides away; one page stands up; its headings; LibreOffice
  tl.tween(ledgerOut, 1, { at: 0, dur: 1.2, ease: ease.move });
  tl.tween(stand, 1, { at: 0.6, dur: 1.4, ease: ease.move });
  tl.tween(marks, 1, { at: voice.on(0, 'headings') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(headLbl, 1, { at: voice.on(0, 'headings'), dur: 0.5, ease: ease.enter });
  tl.tween(lo, 1, { at: voice.on(0, 'LibreOffice') - 0.1, dur: 0.6, ease: ease.enter });

  // 1 — alone, the agent turns the page over and edits the code; turns it back: big and bold; stops
  tl.tween(headLbl, 0, { at: voice.at(1) - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(marks, 0, { at: voice.at(1) - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(turn, Math.PI, { at: voice.on(1, 'edits') - 0.15, dur: 0.9, ease: ease.move });
  tl.tween(hands, 1, { at: voice.on(1, 'edits'), dur: 0.5, ease: ease.enter });
  tl.tween(handsAt, { x: 660, y: 420 }, { at: voice.on(1, 'edits'), dur: 0.8, ease: ease.move });
  tl.tween(edited, 1, { at: voice.on(1, 'code') - 0.2, dur: 1.4, ease: ease.linear });
  tl.tween(xmlLbl, 1, { at: voice.on(1, 'directly'), dur: 0.5, ease: ease.enter });
  tl.tween(turn, 0, { at: voice.on(1, 'look') - 0.15, dur: 0.9, ease: ease.move });
  tl.tween(styled, 1, { at: voice.on(1, 'look') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(handsAt, { x: 660, y: 640 }, { at: voice.on(1, 'stops') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(hands, 0, { at: voice.on(1, 'stops') + 0.2, dur: 0.6, ease: ease.enter });

  // 2 — the test said: apply styles in LibreOffice; alone, the run scores zero
  tl.tween(xmlLbl, 0, { at: voice.at(2) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(slip, 1, { at: voice.on(2, 'through') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(lo, 0, { at: voice.on(2, 'through') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(zero, 1, { at: voice.on(2, 'scores') - 0.05, dur: 0.6, ease: ease.pop });

  // 3 — inside the loop: plain again; the same model applies the style through the menu; the lens arrives
  tl.tween(styled, 0, { at: voice.at(3) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(zeroAt, { x: 210, y: 220, k: 0.66 }, { at: voice.at(3) - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(slipAt, SLIP, { at: voice.at(3) - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(slipS, 0.8, { at: voice.at(3) - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(sameLbl, 1, { at: voice.on(3, 'same'), dur: 0.5, ease: ease.enter });
  tl.tween(hands, 1, { at: voice.on(3, 'same') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(handsAt, { x: 875, y: 400 }, { at: voice.on(3, 'same') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(menu, 1, { at: voice.on(3, 'way') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(styled, 1, { at: voice.on(3, 'way') + 0.2, dur: 1.1, ease: ease.linear });
  tl.tween(menu, 0, { at: voice.on(3, 'Then') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hands, 0, { at: voice.on(3, 'Then') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(handsAt, { x: 875, y: 620 }, { at: voice.on(3, 'Then') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(sameLbl, 0, { at: voice.end(3) + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(lensA, 1, { at: voice.on(3, 'checker') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lens, { x: 880, y: 290 }, { at: voice.on(3, 'checker') - 0.1, dur: 1.0, ease: ease.move });

  // 4 — it reads the code underneath: down the column, a tick for each style; 15 of 15; face-on with eyes: seen
  tl.tween(turn, Math.PI, { at: voice.on(4, 'code') - 0.15, dur: 0.9, ease: ease.move });
  tl.tween(lens, { x: 690, y: rowY(0) }, { at: voice.on(4, 'code') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(xray, 1, { at: voice.on(4, 'code') + 0.5, dur: 0.4, ease: ease.enter });
  const tk0 = voice.on(4, 'finds');
  const tk1 = voice.on(4, '15') + 0.1;
  tl.tween(lens, { x: 690, y: rowY(N - 1) }, { at: tk0, dur: tk1 - tk0, ease: ease.linear });
  tl.tween(ticks, N, { at: tk0 + 0.05, dur: tk1 - tk0, ease: ease.linear });
  tl.tween(countA, 1, { at: tk0, dur: 0.4, ease: ease.enter });
  tl.tween(xray, 0, { at: tk1 + 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(lens, { x: 880, y: 440 }, { at: tk1 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(turn, 0, { at: tk1 + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(eyes, 1, { at: tk1 + 1.0, dur: 0.8, ease: ease.enter });
  tl.tween(seenLbl, 1, { at: tk1 + 1.3, dur: 0.5, ease: ease.enter });

  // 5 — in the loop, 0.89; then the page moves aside: two heading cards, an example, look exactly alike; the lens sees no
  //     difference on their faces; on "wrong style" both turn over and only the style tags differ
  tl.tween(countA, 0, { at: voice.at(5) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(nine, 1, { at: voice.on(5, '0.89') - 0.05, dur: 0.6, ease: ease.pop });
  const big = voice.on(5, 'Big');
  tl.tween(seenLbl, 0, { at: big - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(pageX, 520, { at: big - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(pageA, 0, { at: big - 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(slip, 0, { at: big - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(lens, { x: 1110, y: PAIR_Y }, { at: big - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(pairIn, 1, { at: big - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(tags, 1, { at: voice.on(5, 'bold'), dur: 0.5, ease: ease.pop });
  tl.tween(lens, { x: PAIR[0].x, y: PAIR_Y }, { at: voice.on(5, 'proves') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(lens, { x: PAIR[1].x, y: PAIR_Y }, { at: voice.on(5, 'nothing'), dur: 1.4, ease: ease.move });
  tl.tween(lens, { x: 1110, y: PAIR_Y }, { at: voice.on(5, 'checker') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(5, 'look') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(same, 0, { at: voice.on(5, 'wrong') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(flip, 1, { at: voice.on(5, 'wrong') - 0.1, dur: 0.8, ease: ease.move });

  // 6 — the cards go; the page comes back; a wall of glass between the worker's wiped slate and the lens
  const l6 = voice.at(6) - 0.4;
  tl.tween(pairIn, 0, { at: l6, dur: 0.6, ease: ease.enter });
  tl.tween(tags, 0, { at: l6, dur: 0.4, ease: ease.enter });
  tl.tween(pageX, 0, { at: l6 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(pageA, 1, { at: l6 + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(zero, 0, { at: l6, dur: 0.5, ease: ease.enter });
  tl.tween(nine, 0, { at: l6, dur: 0.5, ease: ease.enter });
  tl.tween(board, 1, { at: l6 + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(lens, { x: 380, y: 252 }, { at: l6 + 0.2, dur: 0.9, ease: ease.move });
  tl.tween(wall, 1, { at: voice.on(6, 'never') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(historyLbl, 1, { at: voice.on(6, 'never') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(report, 1, { at: voice.on(6, 'short') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(lens, { x: 560, y: rowY(4) }, { at: voice.on(6, 'find') - 0.1, dur: 0.9, ease: ease.move });

  // 7 — it questions the manager: the lens parks beside the test, clear of its words; a second copy is worked out
  const l7 = voice.at(7) - 0.3;
  tl.tween(historyLbl, 0, { at: l7, dur: 0.4, ease: ease.enter });
  tl.tween(report, 2, { at: l7, dur: 0.5, ease: ease.enter });
  tl.tween(wall, 2, { at: l7, dur: 0.6, ease: ease.enter });
  tl.tween(board, 0, { at: l7, dur: 0.6, ease: ease.enter });
  tl.tween(slip, 1, { at: l7, dur: 0.6, ease: ease.enter });
  tl.tween(lens, PARK, { at: voice.on(7, 'questions') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(testLbl, 1, { at: voice.on(7, 'questions') + 0.4, dur: 0.5, ease: ease.enter });
  // the copy from the request slides in whole, its words already written, during "work out the requirements", then
  // stays still to the end of the line
  tl.tween(ghost, 1, { at: voice.on(7, 'work') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(lens, { x: PARK.x, y: GHOST.y - 4 }, { at: voice.on(7, 'requirements'), dur: 0.7, ease: ease.move });
  tl.tween(lens, PARK, { at: voice.on(7, 'original') - 0.2, dur: 0.7, ease: ease.move });

  // 8 — the cost: the page moves left; a meter fills past three ticks, from a fifth to nearly two fifths; tokens flow in
  const l8 = voice.at(8) - 0.3;
  tl.tween(testLbl, 0, { at: l8, dur: 0.4, ease: ease.enter });
  tl.tween(ghost, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(slip, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(eyes, 0, { at: l8, dur: 0.5, ease: ease.enter });
  tl.tween(pageX, -200, { at: l8, dur: 1.1, ease: ease.move });
  tl.tween(meter, 1, { at: voice.on(8, 'main') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lens, { x: METER_X, y: 108 }, { at: voice.on(8, 'main') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fill, 0.194, { at: voice.on(8, 'fifth') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(costLbl, 1, { at: voice.on(8, 'fifth'), dur: 0.5, ease: ease.enter });
  tl.tween(fill, 0.381, { at: voice.on(8, 'nearly') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(tint, 1, { at: voice.on(8, 'nearly'), dur: 0.8, ease: ease.enter });
  tl.tween(lensGlow, 1, { at: voice.on(8, 'nearly'), dur: 0.6, ease: ease.enter });
  tl.tween(tokens, 1, { at: voice.on(8, 'tokens') - 0.1, dur: 0.5, ease: ease.enter });

  // 9 — it can still be wrong: a made-up case; the pass rule is sealed; the test is misread; a confident tick anyway
  const l9 = voice.at(9) - 0.3;
  tl.tween(tokens, 0, { at: l9, dur: 0.5, ease: ease.enter });
  tl.tween(meter, 0, { at: l9, dur: 0.6, ease: ease.enter });
  tl.tween(costLbl, 0, { at: l9, dur: 0.4, ease: ease.enter });
  tl.tween(tint, 0, { at: l9, dur: 0.4, ease: ease.enter });
  tl.tween(lensGlow, 0, { at: l9, dur: 0.5, ease: ease.enter });
  tl.tween(pageX, -900, { at: l9, dur: 1.1, ease: ease.move });
  tl.tween(pageA, 0, { at: l9, dur: 0.8, ease: ease.enter });
  tl.tween(lens, { x: 1160, y: 510 }, { at: l9, dur: 1.0, ease: ease.move });
  tl.tween(cards9, 1, { at: voice.on(9, 'wrong') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(seal, 1, { at: voice.on(9, 'pass') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(qmark, 1, { at: voice.on(9, 'read') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(lens, { x: OUT.x + 120, y: OUT.y - 150 }, { at: voice.on(9, 'can#2') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(lensGlow, 1, { at: voice.on(9, 'confidently') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bigTick, 1, { at: voice.on(9, 'confidently'), dur: 0.9, ease: ease.draw });
  tl.tween(sealRose, 1, { at: voice.on(9, 'verified') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(rightLbl, 1, { at: voice.on(9, 'wrong#3') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, life, ledgerOut, stand, marks, headLbl, lo, turn, hands, handsAt, edited, styled, xmlLbl, slip, slipAt, slipS,
    zero, zeroAt, menu, sameLbl, lensA, lens, ticks, countA, eyes, seenLbl, nine, xray, pageX, pageA, pairIn, tags, same,
    flip, board, wall, report, historyLbl, testLbl, ghost, meter, fill, tokens, costLbl, tint, cards9, seal, qmark,
    bigTick, sealRose, rightLbl, lensGlow,
  };
}
const scene = buildScene();

/** one heading on the face of the page */
function FaceRow({ i, styled, mark, eye }: { i: number; styled: number; mark: number; eye: number }) {
  const y = rowY(i);
  const len = HEAD_LEN[i] * lerp(0.85, 1.12, styled);
  const h = lerp(4, 11, styled);
  return (
    <g>
      <rect x={PX0 + 46} y={y - h / 2} width={len} height={h} rx={h / 2} fill={mix('#9a8d76', INK, styled)} />
      <path d={`M${PX0 + 46 + len + 14},${y} h${BODY_LEN[i] * 0.6}`} stroke="#b8a986" strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
      {mark > 0.01 && (
        <path d={`M${PX0 + 44},${y + 9} q${len / 2},4 ${len},-1`} fill="none" stroke={ORANGE} strokeWidth={2} strokeDasharray={300} strokeDashoffset={300 * (1 - mark)} opacity={0.85} />
      )}
      <Eye x={PX0 + 26} y={y} s={0.75} a={eye} color="#1a9fb8" />
    </g>
  );
}

/** one line of code on the back of the page: a tag, an attribute and the style it names */
function CodeRow({ i, edited, tick, text = false }: { i: number; edited: number; tick: number; text?: boolean }) {
  const y = rowY(i);
  const c = CODE[i];
  const x0 = PX0 + 26;
  const chipX = x0 + c.a + c.b + 12;
  const chipC = mix('#a59a86', '#3d7fa6', edited);
  return (
    <g>
      <rect x={x0} y={y - 5} width={c.a} height={10} rx={3} fill="#8a7f6c" />
      <rect x={x0 + c.a + 6} y={y - 5} width={c.b} height={10} rx={3} fill="#5f9c8f" opacity={0.8} />
      <rect x={chipX} y={y - 8} width={78} height={16} rx={5} fill={chipC} />
      {text && (
        <text x={chipX + 39} y={y + 4} textAnchor="middle" fontFamily={MONO} fontSize={12} fontWeight={700} fill="#fdfaf2">
          Heading 1
        </text>
      )}
      <rect x={chipX + 86} y={y - 3} width={c.tail} height={6} rx={3} fill="#b8ad97" />
      {tick > 0.01 && (
        <g transform={`translate(${PX0 + PW - 24},${y}) scale(1.2)`}>
          <path d={CHECK} fill="none" stroke="#138aa1" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={20} strokeDashoffset={20 * (1 - tick)} />
        </g>
      )}
    </g>
  );
}

/** a made-up heading card: one big bold heading on its face; its code, with the style it names, on its back */
function HeadingCard({ x, y, tag, chip, flip, a, glow }: { x: number; y: number; tag: string; chip: string; flip: number; a: number; glow: number }) {
  if (a <= 0.001) return null;
  const c = Math.cos(Math.PI * flip);
  const back = c < 0;
  const sx = Math.max(Math.abs(c), 0.02);
  return (
    <g opacity={a} transform={`translate(${x},${y + (1 - a) * 30})`}>
      <ellipse cx={0} cy={112} rx={130 * lerp(0.5, sx, 0.6)} ry={10} fill="#000" opacity={0.4} />
      {glow > 0.01 && <rect x={-140} y={-108} width={280} height={216} rx={14} fill="#ffe9a8" opacity={0.18 * glow} />}
      <g transform={`scale(${sx},1)`}>
        <rect x={-124} y={-92} width={248} height={190} rx={8} fill={back ? '#e8dcc0' : '#fbf5e6'} stroke="#cdbb92" strokeWidth={1.5} />
        {!back ? (
          <g>
            <rect x={-96} y={-46} width={176} height={22} rx={8} fill={INK} />
            {[0, 1, 2].map((k) => (
              <path key={k} d={`M-96,${6 + k * 26} h${[180, 150, 166][k]}`} stroke="#b8a986" strokeWidth={3} strokeLinecap="round" />
            ))}
          </g>
        ) : (
          <g>
            <rect x={-100} y={-62} width={44} height={14} rx={4} fill="#8a7f6c" />
            <rect x={-50} y={-62} width={60} height={14} rx={4} fill="#5f9c8f" opacity={0.8} />
            <rect x={-100} y={-38} width={176} height={38} rx={8} fill={chip} />
            <text x={-12} y={-11} textAnchor="middle" fontFamily={MONO} fontSize={24} fontWeight={800} fill="#fdfaf2">
              {tag}
            </text>
            {[0, 1].map((k) => (
              <rect key={k} x={-100} y={20 + k * 24} width={[160, 120][k]} height={10} rx={4} fill="#b8ad97" />
            ))}
          </g>
        )}
        {sx < 0.999 && <rect x={-124} y={-92} width={248} height={190} rx={8} fill="#2a1f10" opacity={(1 - sx) * 0.45} />}
      </g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const stand = s.get(scene.stand);
  const turn = s.get(scene.turn);
  const styled = s.get(scene.styled);
  const edited = s.get(scene.edited);
  const ticks = s.get(scene.ticks);
  const eyes = s.get(scene.eyes);
  const marks = s.get(scene.marks);
  const lens = s.get(scene.lens);
  const xray = s.get(scene.xray);
  const pageX = s.get(scene.pageX);
  const pageA = s.get(scene.pageA);
  const sway = 0.07 * Math.sin(life * Math.PI * 2 * 9) * stand;
  const c = Math.cos(turn + sway);
  const back = c < 0;
  const sx = Math.max(Math.abs(c), 0.015);
  const skew = -Math.sin(turn + sway) * 7;
  const pageT = `translate(${PCX},${PY1}) scale(${sx},${lerp(0.02, 1, stand)}) skewY(${skew}) translate(${-PCX},${-PY1})`;
  const shade = (1 - Math.abs(c)) * 0.45;
  const backStyled = Math.max(edited, styled > 0.99 ? 1 : 0, s.t > voice.at(3) ? 1 : 0);

  // the rows inside the lens, magnified (only those near its centre)
  const lensRows: number[] = [];
  if (xray > 0.01) for (let i = 0; i < N; i++) if (Math.abs(rowY(i) - lens.y) < 13) lensRows.push(i);
  const xrayView =
    xray > 0.01 ? (
      <g opacity={xray}>
        <rect x={lens.x - 70} y={lens.y - 70} width={140} height={140} fill="#ece2c8" />
        <g transform={`translate(${lens.x},${lens.y}) scale(${MAG}) translate(${-lens.x},${-lens.y})`}>
          {lensRows.map((i) => (
            <CodeRow key={i} i={i} edited={1} tick={0} text />
          ))}
        </g>
      </g>
    ) : undefined;

  const handsAt = s.get(scene.handsAt);
  const slip = s.get(scene.slip);
  const slipAt = s.get(scene.slipAt);
  const slipS = s.get(scene.slipS);
  const zero = s.get(scene.zero);
  const zeroAt = s.get(scene.zeroAt);
  const nine = s.get(scene.nine);
  const board = s.get(scene.board);
  const wall = s.get(scene.wall);
  const report = s.get(scene.report);
  const ghost = s.get(scene.ghost);
  const meter = s.get(scene.meter);
  const fill = s.get(scene.fill);
  const tokens = s.get(scene.tokens);
  const qmark = s.get(scene.qmark);
  const bigTick = s.get(scene.bigTick);
  const ledgerOut = s.get(scene.ledgerOut);
  const pairIn = s.get(scene.pairIn);
  const tags = s.get(scene.tags);
  const flip = s.get(scene.flip);
  const same = s.get(scene.same);
  const cards9 = s.get(scene.cards9);
  const seal = s.get(scene.seal);
  const sealRose = s.get(scene.sealRose);
  const count = Math.min(N, Math.floor(ticks + 0.02));

  return (
    <g>
      <Lamp id={ID} x={PCX} y={280} r={620} />
      {/* the ledger leaves */}
      {ledgerOut < 1 && (
        <Ledger id={`${ID}-led`} x={640 - 760 * ledgerOut} y={118 + 40 * ledgerOut} s={1 - 0.3 * ledgerOut} rows={Array.from({ length: 8 }, (_, i) => ({ done: i === 0 || i === 2 || i === 5 ? 1 : 0, eye: i === 0 || i === 2 || i === 5 ? 1 : 0, rose: i === 4 ? 1 : 0, lock: i === 6 ? 1 : 0 }))} opacity={1 - ledgerOut} />
      )}

      {pageA > 0.001 && (
        <g transform={`translate(${pageX},0)`} opacity={pageA}>
          {/* shadow under the page */}
          <ellipse cx={PCX} cy={PY1 + 8} rx={(PW / 2 + 30) * lerp(0.5, sx, 0.6)} ry={12} fill="#000" opacity={0.45 * stand} />

          {/* the page */}
          <g transform={pageT} opacity={span(stand, 0, 0.15)}>
            <rect x={PX0 + 5} y={PY0 + 4} width={PW} height={PY1 - PY0} fill="#bba67a" />
            <rect x={PX0} y={PY0} width={PW} height={PY1 - PY0} fill={back ? '#e8dcc0' : '#fbf5e6'} stroke="#cdbb92" strokeWidth={1.5} />
            {!back &&
              Array.from({ length: N }, (_, i) => (
                <FaceRow key={i} i={i} styled={styled} mark={span(marks, i / N / 2, i / N / 2 + 0.5)} eye={span(eyes, (i / N) * 0.6, (i / N) * 0.6 + 0.4)} />
              ))}
            {back &&
              Array.from({ length: N }, (_, i) => (
                <CodeRow key={i} i={i} edited={backStyled} tick={clamp(ticks - i)} />
              ))}
            {shade > 0.01 && <rect x={PX0} y={PY0} width={PW} height={PY1 - PY0} fill="#2a1f10" opacity={shade} />}
            {s.get(scene.tint) > 0.01 && <rect x={PX0} y={PY0} width={PW} height={PY1 - PY0} fill={CYAN} opacity={0.12 * s.get(scene.tint)} />}
          </g>
          <Label x={PX0 - 24} y={rowY(2) + 10} size={30} anchor="end" a={s.get(scene.headLbl)}>
            headings
          </Label>
          <Label x={PX0 - 20} y={rowY(0) + 9} size={28} anchor="end" color={CYAN} a={s.get(scene.seenLbl)}>
            seen
          </Label>

          {/* LibreOffice, in the corner */}
          {s.get(scene.lo) > 0.01 && (
            <g opacity={s.get(scene.lo)}>
              <path d={`M${PX0 + PW + 28},${PY0 + 2} h22 l10,10 v28 h-32 Z`} fill="#3d7fa6" />
              <path d={`M${PX0 + PW + 34},${PY0 + 22} h18 M${PX0 + PW + 34},${PY0 + 30} h14`} stroke="#e8f2f8" strokeWidth={2.4} />
              <Label x={PX0 + PW + 72} y={PY0 + 32} size={28} anchor="start" color={TXT}>
                LibreOffice
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the hands at work */}
      <Hands x={handsAt.x} y={handsAt.y} s={0.95} busy={life * 70} opacity={s.get(scene.hands)} />
      <Label x={PX0 + PW + 40} y={330} size={28} anchor="start" color={ORANGE} a={s.get(scene.xmlLbl)}>
        XML edited directly
      </Label>
      {s.get(scene.menu) > 0.01 && (
        <g opacity={s.get(scene.menu)} transform={`translate(${875},${290})`}>
          <rect x={-70} y={-48} width={140} height={96} rx={8} fill="#1d2a33" stroke="#6f8fa0" strokeWidth={2} />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={-56} y={-34 + k * 28} width={112} height={20} rx={4} fill={k === 0 ? '#3d7fa6' : '#33454f'} />
          ))}
          <path d="M-46,-24 h60" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <Label x={PX0 - 28} y={330} size={28} anchor="end" color={ORANGE} a={s.get(scene.sameLbl)}>
        same model:
      </Label>
      <Label x={PX0 - 28} y={366} size={30} anchor="end" color={ORANGE} weight={800} a={s.get(scene.sameLbl)}>
        Qwen 3.7-Plus
      </Label>

      {/* the test slip, and its ghost copy worked out from the request */}
      {slip > 0.01 && (
        <g transform={`translate(${slipAt.x},${slipAt.y}) scale(${slipS * (s.t < voice.at(3) ? lerp(0.6, 1, slip) : 1)}) rotate(${(s.t < voice.at(3) ? 1 - slip : 0) * -8})`} opacity={slip}>
          <rect x={-150} y={-62} width={300} height={124} rx={8} fill="#fbf3de" stroke="#b9a57c" strokeWidth={1.6} />
          <text x={-130} y={-26} fontFamily={FONT} fontSize={26} fontWeight={800} fill="#9a6a08">
            test
          </text>
          <text x={-130} y={10} fontFamily={FONT} fontSize={30} fontWeight={600} fill={INK}>
            apply styles in
          </text>
          <text x={-130} y={46} fontFamily={FONT} fontSize={30} fontWeight={600} fill={INK}>
            LibreOffice
          </text>
        </g>
      )}
      {ghost > 0.01 && (
        <g transform={`translate(${GHOST.x + (1 - ghost) * 70},${GHOST.y}) scale(0.8)`} opacity={span(ghost, 0, 0.6)}>
          <rect x={-150} y={-62} width={300} height={124} rx={8} fill={CYAN} fillOpacity={0.06} stroke={CYAN} strokeWidth={2} strokeDasharray="9 7" />
          {['from the request:', 'headings in the', 'required style'].map((t, k) => (
            <text key={t} x={-130} y={-24 + k * 34} fontFamily={FONT} fontSize={k === 0 ? 24 : 28} fontWeight={k === 0 ? 800 : 600} fill={CYAN}>
              {t}
            </text>
          ))}
        </g>
      )}
      <Label x={SLIP.x} y={92} size={30} color={CYAN} a={s.get(scene.testLbl)}>
        is the test right?
      </Label>

      {/* scores: alone, then in the loop */}
      {zero > 0.01 && (
        <g transform={`translate(${zeroAt.x},${zeroAt.y}) scale(${zeroAt.k * lerp(1.3, 1, zero)})`} opacity={clamp(zero * 1.5)}>
          <text y={-112} textAnchor="middle" fontFamily={FONT} fontSize={38} fontWeight={700} fill={DIM}>
            alone
          </text>
          <text textAnchor="middle" fontFamily={FONT} fontSize={110} fontWeight={800} fill={ROSE}>
            0.00
          </text>
        </g>
      )}
      {nine > 0.01 && (
        <g transform={`translate(210,390) scale(${lerp(1.3, 1, nine)})`} opacity={clamp(nine * 1.5)}>
          <text y={-118} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={700} fill={DIM}>
            in the loop
          </text>
          <text textAnchor="middle" fontFamily={FONT} fontSize={110} fontWeight={800} fill={YELLOW}>
            0.89
          </text>
        </g>
      )}

      {/* the count of styles read */}
      <g opacity={s.get(scene.countA)}>
        <text x={1040} y={330} textAnchor="middle" fontFamily={FONT} fontSize={104} fontWeight={800} fill={TXT}>
          <tspan fill={CYAN}>{count}</tspan> / 15
        </text>
      </g>

      {/* two made-up heading cards that look exactly alike */}
      {PAIR.map((p) => (
        <HeadingCard key={p.tag} x={p.x} y={PAIR_Y} tag={p.tag} chip={p.chip} flip={flip} a={pairIn} glow={same} />
      ))}
      {tags > 0.01 &&
        PAIR.map((p, k) => (
          <g key={p.tag} opacity={clamp(tags) * pairIn * (1 - span(flip, 0.3, 0.5))} transform={`translate(${p.x - 70},${PAIR_Y - 116}) rotate(-5) scale(${lerp(0.7, 1, clamp(tags))})`}>
            <rect x={-64} y={-20} width={128} height={38} rx={5} fill="#fbf3de" stroke={k === 0 ? '#3d7fa6' : '#9a6a6a'} strokeWidth={2} />
            <circle cx={-50} cy={-1} r={4} fill="#b0573f" />
            <text x={6} y={8} textAnchor="middle" fontFamily={FONT} fontSize={23} fontWeight={800} fill={INK}>
              {p.tag}
            </text>
          </g>
        ))}
      <Label x={(PAIR[0].x + PAIR[1].x) / 2} y={PAIR_Y + 152} size={24} color={DIM} a={pairIn * clamp(tags)}>
        an example, not this page
      </Label>

      {/* the worker's wiped slate, behind a wall of glass; only the report slides under */}
      <Chalkboard id={`${ID}-board`} x={BOARD.x} y={BOARD.y} s={0.8} opacity={board} />
      {wall > 0.01 && wall < 2 && (
        <g transform={`translate(0,${(1 - clamp(wall)) * -260})`} opacity={clamp(wall * 2) * (1 - clamp(wall - 1))}>
          <rect x={WALL_X - 8} y={110} width={16} height={312} rx={3} fill="#cfeff7" fillOpacity={0.16} stroke="#d9f4fa" strokeWidth={1.5} strokeOpacity={0.8} />
          <path d={`M${WALL_X - 3},130 v120`} stroke="#ffffff" strokeWidth={2} opacity={0.6} />
        </g>
      )}
      {report > 0.01 && report < 2 && (
        <g transform={`translate(${lerp(BOARD.x, 380, clamp(report))},${448})`} opacity={span(report, 0, 0.15) * (1 - clamp(report - 1))}>
          <rect x={-40} y={-24} width={80} height={48} rx={4} fill="#fbf3de" stroke={ORANGE} strokeWidth={2} />
          <path d="M-28,-8 h50 M-28,4 h40 M-28,14 h46" stroke={INK} strokeWidth={2} opacity={0.5} />
        </g>
      )}
      <Label x={BOARD.x} y={150} size={28} a={s.get(scene.historyLbl)}>
        no shared history
      </Label>

      {/* the cost meter, 0 to 50%, with a tick for each of the three sets of tasks */}
      {meter > 0.01 && (
        <g opacity={meter}>
          <rect x={METER_X - 13} y={M_TOP} width={26} height={PY1 - M_TOP} rx={13} fill="#1e1a14" stroke="#5a5040" strokeWidth={1.5} />
          <rect x={METER_X - 10} y={pctY(fill)} width={20} height={Math.max(0, pctY(0) - pctY(fill))} rx={10} fill={CYAN} />
          <Label x={METER_X - 26} y={PY1 + 6} size={22} anchor="end" color={DIM}>
            0
          </Label>
          <Label x={METER_X - 26} y={M_TOP + 8} size={22} anchor="end" color={DIM}>
            50%
          </Label>
          {TICKS.map((t) => {
            const reached = span(fill, t.p - 0.03, t.p);
            return (
              <g key={t.name} opacity={0.35 + 0.65 * reached}>
                <line x1={METER_X + 16} x2={METER_X + 34} y1={pctY(t.p)} y2={pctY(t.p)} stroke={TXT} strokeWidth={2.5} />
                <text x={METER_X + 78} y={pctY(t.p) + 8} fontFamily={FONT} fontSize={22} fontWeight={700} fill={TXT}>
                  {t.name} <tspan fill={CYAN}>{t.v}</tspan>
                  {t.note && <tspan fill={DIM} fontWeight={500}>{t.note}</tspan>}
                </text>
              </g>
            );
          })}
          <Label x={METER_X + 78} y={444} size={66} anchor="start" color={TXT} a={s.get(scene.costLbl)} weight={800}>
            {fill > 0.3 ? '19–38%' : '19%'}
          </Label>
          <Label x={METER_X + 80} y={484} size={30} anchor="start" color={DIM} a={s.get(scene.costLbl)}>
            of tokens
          </Label>
        </g>
      )}
      {tokens > 0.01 &&
        DOTS.map((d, i) => {
          const u = (life * 60 + d.off) % 1;
          const x = lerp(d.x, lens.x, u);
          const y = lerp(PY0 - 10, lens.y, u) + Math.sin(u * 9 + d.wob) * 5;
          return <circle key={i} cx={x} cy={y} r={3.2} fill={CYAN} opacity={tokens * 0.8 * Math.sin(u * Math.PI)} />;
        })}

      {/* a made-up case: an output, the manager's test, and the sealed pass rule it was meant to stand for */}
      {cards9 > 0.01 && (
        <g opacity={cards9}>
          <g transform={`translate(${OUT.x},${OUT.y + (1 - cards9) * 30})`}>
            <rect x={-120} y={-86} width={240} height={172} rx={8} fill="#fbf5e6" stroke="#cdbb92" strokeWidth={1.5} />
            <text x={-100} y={-48} fontFamily={FONT} fontSize={24} fontWeight={800} fill={INK}>
              output
            </text>
            {OUT_INK.map((d, k) => (
              <path key={k} d={d} transform="translate(0,4)" fill="none" stroke={INK} strokeWidth={2} opacity={0.6} />
            ))}
          </g>
          <g transform={`translate(${TEST2.x},${TEST2.y + (1 - cards9) * 30})`}>
            <rect x={-130} y={-56} width={260} height={112} rx={8} fill="#fbf3de" stroke={mix('#b9a57c', ROSE, qmark)} strokeWidth={lerp(1.6, 4, qmark)} />
            <text x={-110} y={-18} fontFamily={FONT} fontSize={24} fontWeight={800} fill="#9a6a08">
              the manager&rsquo;s test
            </text>
            {TEST2_INK.map((d, k) => (
              <path key={k} d={d} fill="none" stroke={INK} strokeWidth={2} opacity={0.6} />
            ))}
          </g>
        </g>
      )}
      {qmark > 0.01 && (
        <g transform={`translate(${TEST2.x + 162},${TEST2.y - 8}) scale(${lerp(0.5, 1, qmark)})`} opacity={qmark}>
          <circle r={30} fill="#2a0c14" stroke={ROSE} strokeWidth={4} />
          <text y={15} textAnchor="middle" fontFamily={FONT} fontSize={42} fontWeight={900} fill={ROSE}>
            ?
          </text>
        </g>
      )}
      {seal > 0.01 && (
        <g opacity={seal} transform={`translate(${SEAL.x},${SEAL.y + (1 - seal) * 30})`}>
          {sealRose > 0.01 && <rect x={-118} y={-98} width={236} height={196} rx={14} fill={ROSE} opacity={0.18 * sealRose} />}
          <rect x={-104} y={-84} width={208} height={168} rx={8} fill={mix('#3a332a', '#3a1820', sealRose)} stroke={mix('#7a6d58', ROSE, sealRose)} strokeWidth={lerp(1.6, 4, sealRose)} />
          <path d="M-104,-84 L0,-10 L104,-84" fill="none" stroke={mix('#7a6d58', ROSE, sealRose)} strokeWidth={1.6} />
          <circle cx={0} cy={-10} r={18} fill="#8f2d2d" stroke="#5a1414" strokeWidth={2} />
          <text y={44} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={800} fill={mix(DIM, ROSE, sealRose)}>
            pass rule:
          </text>
          <text y={72} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={800} fill={mix(DIM, ROSE, sealRose)}>
            hidden
          </text>
        </g>
      )}
      {sealRose > 0.01 && (
        <Label x={(TEST2.x + SEAL.x) / 2 + 28} y={SEAL.y + 10} size={56} color={ROSE} weight={800} a={sealRose}>
          ≠
        </Label>
      )}
      <Label x={740} y={474} size={24} color={DIM} a={cards9}>
        an example
      </Label>

      {/* the confident tick, on the made-up output */}
      {bigTick > 0.01 && (
        <g transform={`translate(${OUT.x + 10},${OUT.y + 4}) scale(8)`}>
          <path d={CHECK} fill="none" stroke={CYAN} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={20} strokeDashoffset={20 * (1 - bigTick)} />
        </g>
      )}
      <Label x={TEST2.x} y={100} size={36} weight={800} a={s.get(scene.rightLbl)}>
        verified ≠ right
      </Label>

      {/* the checker */}
      <Lens id={`${ID}-lens`} x={lens.x} y={lens.y} r={64} handle={lerp(40, 90, 1 - span(Math.abs(lens.x - PARK.x), 6, 50))} opacity={s.get(scene.lensA)} glow={s.get(scene.lensGlow)}>
        {xrayView}
      </Lens>
    </g>
  );
}
export const vizScene = () => scene;
