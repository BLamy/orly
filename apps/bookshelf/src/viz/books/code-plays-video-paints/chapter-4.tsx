// Code Plays, Video Paints, chapter 4: raters compare the painted window with rivals (37 to 25, then 77–91%), the
// tests stop at how clips look, and the last frame is the painted stranger beside an outlined, untested code column.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AgentDots,
  Brush,
  CAM0,
  CODE,
  COAT,
  CameraGlyph,
  CodeColumn,
  CourtDefs,
  DIMTXT,
  FONT,
  Glow,
  INK,
  KeyCap,
  Label,
  Lamp,
  PAINT,
  Padlock,
  RIVAL,
  STATE,
  STEP,
  TIE,
  TickBox,
  UNTESTED,
  WW,
  Window,
  clamp,
  lerp,
  loopWalker,
  placeAt,
  project,
  winH,
} from './cast';
import type { Actor, Cam, Place } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'code-plays-video-paints-4';

const ONE = placeAt(640, 282, 820);
const L0 = placeAt(345, 236, 530);
const R0 = placeAt(935, 236, 530);
const L1 = placeAt(345, 178, 450);
const R1 = placeAt(935, 178, 450);
const L3 = placeAt(480, 178, 430);
const FOCUS = placeAt(370, 246, 600);
const SHORT = placeAt(370, 196, 560);
const ASK = placeAt(640, 318, 540);
const END = placeAt(560, 278, 700);

const walker = loopWalker(0.24);
const LEFT = -Math.PI / 2;
const LOCKC = '#f0d9a0'; // the door's padlock, as in chapter 1

// the first test, drawn to scale and in the windows' order: 25 preferred SolarRenderer, 27 ties, 37 preferred Vidu, of 89
const BAR = { x: 140, y: 384, w: 1000, h: 86 };
const U = BAR.w / 89;
// the second test: one 0–100% scale; Vidu's win rate ran from 77% to 91%, depending on the rival
const SCALE = { x: 120, y: 470, w: 780 };
const pctX = (v: number) => SCALE.x + (SCALE.w * v) / 100;
const RIVALS = ['Happy Oyster', 'Genie 4', 'Hy-Nomas', 'LingBot World 2.0'];
// the code panel the tests never reached
const PANEL = { x: 732, y: 92, w: 488, h: 412 };
const COLX = 772;
const COLY = 128;
// the two short clips, to scale: 40 px a second
const SEC = 40;
// the patch first shows inside the dashed box, to the right of the code lines, then glides down to its row
const PATCH_FROM = { x: COLX + 200, y: COLY + 18 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const lp = tl.channel<Place>('lp', ONE);
  const rp = tl.channel<Place>('rp', ONE);
  const arc = tl.channel('arc', 0);
  const rivalO = tl.channel('rivalO', 0);
  const leftPaint = tl.channel('leftPaint', 8);
  const sx = tl.channel('sx', 3.1);
  const sz = tl.channel('sz', 6.8);
  const sh = tl.channel('sh', -Math.PI * 0.8);
  const sphase = tl.channel('sphase', 0);
  const sstride = tl.channel('sstride', 0);

  // ── 0: two clips, one from Vidu and one from a rival, in shuffled order; pick one, or call it a tie
  const sideAt = voice.on(0, 'compare');
  tl.tween(lp, L0, { at: sideAt, dur: 0.9, ease: ease.move });
  tl.tween(rp, L0, { at: sideAt, dur: 0.01, ease: ease.linear });
  tl.tween(rp, R0, { at: sideAt, dur: 0.9, ease: ease.move });
  tl.tween(rivalO, 1, { at: sideAt, dur: 0.5, ease: ease.enter });
  // the two swap places: which side a clip sat on told the raters nothing
  const swapAt = sideAt + 1.0;
  tl.tween(lp, R0, { at: swapAt, dur: 1.1, ease: ease.move });
  tl.tween(rp, L0, { at: swapAt, dur: 1.1, ease: ease.move });
  tl.tween(arc, 1, { at: swapAt, dur: 1.1, ease: ease.move });
  const shuffled = tl.channel('shuffled', 0);
  tl.tween(shuffled, 1, { at: swapAt, dur: 0.4, ease: ease.enter });
  tl.tween(shuffled, 0, { at: voice.on(0, 'Vidu') - 0.2, dur: 0.4, ease: ease.enter });
  const chips = tl.channel('chips', 0);
  tl.tween(chips, 1, { at: voice.on(0, 'Vidu'), dur: 0.5, ease: ease.enter });
  const chipR = tl.channel('chipR', 0);
  tl.tween(chipR, 1, { at: voice.on(0, 'rival'), dur: 0.5, ease: ease.enter });
  const chipT = tl.channel('chipT', 0);
  tl.tween(chipT, 1, { at: voice.on(0, 'or called'), dur: 0.5, ease: ease.enter });
  const pickV = tl.channel('pickV', 0);
  tl.tween(pickV, 1, { at: voice.on(0, 'liked more'), dur: 0.25, ease: ease.enter });
  tl.tween(pickV, 0, { at: voice.on(0, 'liked more') + 0.6, dur: 0.4, ease: ease.enter });
  const pickT = tl.channel('pickT', 0);
  tl.tween(pickT, 1, { at: voice.on(0, 'tie'), dur: 0.25, ease: ease.enter });
  tl.tween(pickT, 0, { at: voice.on(0, 'tie') + 0.7, dur: 0.4, ease: ease.enter });

  // ── 1: the first test judged only the painter: 89 clips, Vidu 37, SolarRenderer 25, 27 ties
  const brush = tl.channel('brush', 0);
  const brushGlow = tl.channel('brushGlow', 0);
  const painter1 = voice.on(1, 'painter');
  tl.tween(brush, 1, { at: voice.on(1, 'judged only'), dur: 0.5, ease: ease.enter });
  tl.tween(brushGlow, 1, { at: painter1, dur: 0.3, ease: ease.enter });
  tl.tween(brushGlow, 0, { at: painter1 + 1.1, dur: 0.6, ease: ease.enter });
  const overAt = voice.on(1, 'Over');
  for (const c of [chips, chipR, chipT]) tl.tween(c, 0, { at: overAt - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lp, R1, { at: overAt, dur: 1.0, ease: ease.move });
  tl.tween(rp, L1, { at: overAt, dur: 1.0, ease: ease.move });
  const titles = tl.channel('titles', 0);
  tl.tween(titles, 1, { at: overAt + 0.6, dur: 0.5, ease: ease.enter });
  const solar = tl.channel('solar', 0);
  tl.tween(solar, 1, { at: voice.on(1, 'closest'), dur: 0.5, ease: ease.enter });
  const bar = tl.channel('bar', 0);
  tl.tween(bar, 1, { at: voice.on(1, 'eighty-nine'), dur: 0.5, ease: ease.enter });
  const v37 = tl.channel('v37', 0);
  tl.tween(v37, 1, { at: voice.on(1, 'thirty-seven'), dur: 0.8, ease: ease.move });
  const r25 = tl.channel('r25', 0);
  tl.tween(r25, 1, { at: voice.on(1, 'twenty-five'), dur: 0.8, ease: ease.move });
  const ties = tl.channel('ties', 0);
  tl.tween(ties, 1, { at: voice.on(1, 'The rest'), dur: 0.6, ease: ease.enter });
  const fiveS = tl.channel('fiveS', 0);
  tl.tween(fiveS, 1, { at: overAt + 0.8, dur: 0.5, ease: ease.enter });

  // ── 2: ten-second clips against world models
  for (const c of [bar, fiveS, titles, brush]) tl.tween(c, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(rivalO, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(lp, L1, { at: voice.at(2) + 0.3, dur: 1.1, ease: ease.move });
  const tenS = tl.channel('tenS', 0);
  tl.tween(tenS, 1, { at: voice.on(2, 'ten-second'), dur: 0.5, ease: ease.enter });
  const wm = tl.channel('wm', 0);
  tl.tween(wm, 1, { at: voice.on(2, 'world models'), dur: 0.6, ease: ease.enter });
  const halo = tl.channel('halo', 0);
  tl.tween(halo, 1, { at: voice.on(2, 'imagine'), dur: 1.6, ease: ease.move });
  const keys = tl.channel('keys', 0);
  tl.tween(keys, 1, { at: voice.on(2, 'key presses'), dur: 0.4, ease: ease.pop });
  const campath = tl.channel('campath', 0);
  tl.tween(campath, 1, { at: voice.on(2, 'camera paths'), dur: 0.6, ease: ease.draw });

  // ── 3: Vidu's side: code, blocks, paint. One scale: 77 to 91 percent, depending on the rival
  for (const c of [wm, keys, campath, halo]) tl.tween(c, 0, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(lp, L3, { at: voice.at(3), dur: 0.9, ease: ease.move });
  const code = tl.channel('code', 0);
  tl.tween(code, 1, { at: voice.on(3, 'wrote'), dur: 0.9, ease: ease.linear });
  tl.tween(leftPaint, 0, { at: voice.on(3, 'low-poly'), dur: 0.5, ease: ease.enter });
  const drawnAt = voice.on(3, 'drawn');
  for (let i = 0; i < 8; i++) tl.tween(leftPaint, i + 1, { at: drawnAt + i * 0.16, dur: 0.17, ease: ease.linear });
  const painter3 = voice.on(3, 'painter');
  tl.tween(brush, 1, { at: drawnAt - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(brushGlow, 1, { at: painter3, dur: 0.3, ease: ease.enter });
  tl.tween(brushGlow, 0, { at: painter3 + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(brush, 0, { at: drawnAt + 1.7, dur: 0.5, ease: ease.enter });
  const tenPulse = tl.channel('tenPulse', 0);
  tl.tween(tenPulse, 1, { at: voice.on(3, 'thirty-five'), dur: 0.25, ease: ease.enter });
  tl.tween(tenPulse, 0, { at: voice.on(3, 'thirty-five') + 0.8, dur: 0.5, ease: ease.enter });
  const scale = tl.channel('scale', 0);
  tl.tween(scale, 1, { at: voice.on(3, 'raters'), dur: 0.6, ease: ease.enter });
  const lo = tl.channel('lo', 0);
  tl.tween(lo, 1, { at: voice.on(3, 'seventy-seven'), dur: 0.6, ease: ease.pop });
  const hi = tl.channel('hi', 0);
  tl.tween(hi, 1, { at: voice.on(3, 'ninety-one'), dur: 0.8, ease: ease.move });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: voice.on(3, 'depending'), dur: 1.2, ease: ease.linear });

  // ── 4: the widest gap was motion: two walk clips, the rival's figure glides stiff-legged, its head jittering
  for (const c of [names, tenS]) tl.tween(c, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  const nums = tl.channel('nums', 1); // the overall bracket keeps its ends, 77 and 91, through the motion line
  tl.tween(code, 2, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(lp, L1, { at: voice.at(4), dur: 0.9, ease: ease.move });
  tl.tween(rp, R1, { at: voice.at(4), dur: 0.01, ease: ease.linear });
  tl.tween(rivalO, 1, { at: voice.at(4) + 0.4, dur: 0.5, ease: ease.enter });
  const near = tl.channel('near', 0);
  tl.tween(near, 1, { at: voice.at(4) + 0.2, dur: 1.2, ease: ease.move });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: voice.at(4) + 0.8, dur: 0.5, ease: ease.enter });
  const motion = tl.channel('motion', 0);
  tl.tween(motion, 1, { at: voice.on(4, 'motion') - 0.1, dur: 0.6, ease: ease.enter });

  // ── 5: the limit: the tests judged only how clips look. The code panel holds what they never checked
  for (const c of [motion, rivalO, example, scale]) tl.tween(c, 0, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(near, 0, { at: voice.at(5), dur: 1.2, ease: ease.move });
  tl.tween(lp, FOCUS, { at: voice.at(5) + 0.2, dur: 1.3, ease: ease.move });
  const looks = tl.channel('looks', 0);
  tl.tween(looks, 1, { at: voice.on(5, 'how clips look'), dur: 0.5, ease: ease.pop });
  const col = tl.channel('col', 0);
  tl.tween(col, 1, { at: voice.on(5, 'These tests'), dur: 0.6, ease: ease.enter });
  const panel = tl.channel('panel', 0);
  tl.tween(panel, 1, { at: voice.on(5, 'code changes') - 0.3, dur: 0.9, ease: ease.draw });
  const row1 = tl.channel('row1', 0);
  tl.tween(row1, 1, { at: voice.on(5, 'code changes'), dur: 0.5, ease: ease.pop });
  const row2 = tl.channel('row2', 0);
  tl.tween(row2, 1, { at: voice.on(5, 'rules are right'), dur: 0.5, ease: ease.pop });
  const row3 = tl.channel('row3', 0);
  tl.tween(row3, 1, { at: voice.on(5, 'memory survives'), dur: 0.5, ease: ease.pop });

  // ── 6: and short: a 5 s strip and a 10 s strip; a patch slides into the code, and that was never tested
  for (const c of [row1, row2, row3, looks]) tl.tween(c, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(lp, SHORT, { at: voice.at(6), dur: 1.0, ease: ease.move });
  const strip5 = tl.channel('strip5', 0);
  tl.tween(strip5, 1, { at: voice.on(6, 'five'), dur: 0.5, ease: ease.move });
  const strip10 = tl.channel('strip10', 0);
  tl.tween(strip10, 1, { at: voice.on(6, 'ten'), dur: 0.8, ease: ease.move });
  const patch = tl.channel('patch', 0);
  tl.tween(patch, 1, { at: voice.on(6, 'Changing'), dur: 1.0, ease: ease.move });
  const changeBox = tl.channel('changeBox', 0);
  tl.tween(changeBox, 1, { at: voice.on(6, 'Changing') + 0.9, dur: 0.5, ease: ease.pop });

  // ── 7: back to the question. The design keeps rules and memory outside the video model; both tests ticked, but
  // they only judged how clips look, and the split itself is left open
  for (const c of [strip5, strip10, changeBox, panel, col, patch]) tl.tween(c, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(lp, ASK, { at: voice.at(7) + 0.2, dur: 1.2, ease: ease.move });
  const tags = tl.channel('tags', 0); // the right tag, "outside it"
  tl.tween(tags, 1, { at: voice.on(7, 'question'), dur: 0.5, ease: ease.pop });
  const keepsAt = voice.on(7, 'keeps rules and memory outside') - 0.1;
  const side = tl.channel('side', 0);
  tl.tween(side, 1, { at: keepsAt, dur: 0.5, ease: ease.enter });
  const outLit = tl.channel('outLit', 0);
  tl.tween(outLit, 1, { at: keepsAt, dur: 0.4, ease: ease.enter });
  tl.tween(outLit, 0, { at: voice.on(7, 'led overall'), dur: 0.5, ease: ease.enter });
  // the video model's tag, and its brush, only when it is named
  const tagV = tl.channel('tagV', 0);
  tl.tween(tagV, 1, { at: voice.on(7, 'the video model') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(brush, 1, { at: voice.on(7, 'the video model') - 0.1, dur: 0.5, ease: ease.enter });
  // one tick for each test, under the window
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(7, 'led overall') - 0.1, dur: 0.6, ease: ease.linear });
  // what they scored: a bracket around the painted window; code and agents stay dim outside it
  const looksBr = tl.channel('looksBr', 0);
  tl.tween(looksBr, 1, { at: voice.on(7, 'only how clips look') - 0.1, dur: 0.8, ease: ease.draw });
  const dimOut = tl.channel('dimOut', 0);
  tl.tween(dimOut, 1, { at: voice.on(7, 'only how clips look') - 0.1, dur: 0.6, ease: ease.enter });
  // still open: the code column drops to a dotted outline, beside an empty box
  const neither = tl.channel('neither', 0);
  tl.tween(neither, 1, { at: voice.on(7, 'still open') - 0.1, dur: 0.6, ease: ease.draw });
  // the stranger walks into the middle while it is answered; the player steps aside
  tl.tween(sh, LEFT, { at: voice.at(7) + 1.0, dur: 0.5, ease: ease.move });
  tl.tween(sx, 0.45, { at: voice.at(7) + 1.4, dur: 3.2, ease: ease.move });
  tl.tween(sz, 4.9, { at: voice.at(7) + 1.4, dur: 3.2, ease: ease.move });
  tl.tween(sphase, 3.0 * STEP, { at: voice.at(7) + 1.4, dur: 3.2, ease: ease.move });
  tl.tween(sstride, 1, { at: voice.at(7) + 1.4, dur: 0.3, ease: ease.enter });
  tl.tween(sstride, 0, { at: voice.at(7) + 4.3, dur: 0.3, ease: ease.enter });
  tl.tween(sh, -Math.PI, { at: voice.at(7) + 4.4, dur: 0.8, ease: ease.move });
  const aside = tl.channel('aside', 0);
  tl.tween(aside, 1, { at: voice.at(7) + 0.6, dur: 2.4, ease: ease.move });

  // ── 8: the last frame: the painted stranger, the dotted code beside it, and a three-part card
  for (const c of [tags, tagV, ticks, looksBr, brush]) tl.tween(c, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(lp, END, { at: voice.at(8), dur: 1.2, ease: ease.move });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.at(8) + 0.1, dur: 0.6, ease: ease.enter });
  const codeAt8 = voice.on(8, 'Code defines') - 0.1;
  const agentsAt8 = voice.on(8, 'agents play') - 0.1;
  const videoAt8 = voice.on(8, 'video paints it') - 0.1;
  const rulesLit = tl.channel('rulesLit', 0); // the code column glows
  tl.tween(rulesLit, 1, { at: codeAt8, dur: 0.5, ease: ease.enter });
  const coatGlow = tl.channel('coatGlow', 0); // the stranger glows softly
  tl.tween(coatGlow, 0.7, { at: agentsAt8, dur: 0.6, ease: ease.enter });
  const paintGlow = tl.channel('paintGlow', 0); // the painted window glows
  tl.tween(paintGlow, 1, { at: videoAt8, dur: 0.6, ease: ease.enter });
  const part1 = tl.channel('part1', 0);
  tl.tween(part1, 1, { at: codeAt8, dur: 0.5, ease: ease.enter });
  const part2 = tl.channel('part2', 0);
  tl.tween(part2, 1, { at: agentsAt8, dur: 0.5, ease: ease.enter });
  const part3 = tl.channel('part3', 0);
  tl.tween(part3, 1, { at: videoAt8, dur: 0.5, ease: ease.enter });

  return {
    tl,
    clock,
    lp,
    rp,
    arc,
    rivalO,
    leftPaint,
    sx,
    sz,
    sh,
    sphase,
    sstride,
    shuffled,
    chips,
    chipR,
    chipT,
    pickV,
    pickT,
    brush,
    brushGlow,
    titles,
    solar,
    bar,
    v37,
    r25,
    ties,
    fiveS,
    tenS,
    tenPulse,
    wm,
    halo,
    keys,
    campath,
    code,
    scale,
    lo,
    hi,
    names,
    nums,
    near,
    example,
    motion,
    looks,
    col,
    panel,
    row1,
    row2,
    row3,
    strip5,
    strip10,
    patch,
    changeBox,
    tags,
    tagV,
    side,
    outLit,
    ticks,
    looksBr,
    dimOut,
    neither,
    aside,
    card,
    rulesLit,
    coatGlow,
    paintGlow,
    part1,
    part2,
    part3,
  };
}
const scene = buildScene();

// the closing card: three parts, centred under the last frame
const AGENT_GREEN = '#8fd49a';
const CARD_W = 900;
const CARD_PARTS: [string, string, number][] = [
  ['Code: how it works', CODE, -286],
  ['Agents: characters', AGENT_GREEN, 22],
  ['Video: the paint', PAINT, 307],
];
const CARD_DIVIDERS = [-133, 176];

function Chip({ x, y, text, color, o, lit }: { x: number; y: number; text: string; color: string; o: number; lit: number }) {
  if (o <= 0) return null;
  const w = text.length * 16 + 44;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${1 + lit * 0.12})`}>
      {lit > 0 ? <rect x={-w / 2 - 10} y={-32} width={w + 20} height={64} rx={32} fill={color} opacity={0.2 * lit} /> : null}
      <rect x={-w / 2} y={-24} width={w} height={48} rx={24} fill={lit > 0.5 ? color : '#141821'} stroke={color} strokeWidth={2.5} />
      <Label x={0} y={10} size={28} color={lit > 0.5 ? '#14161c' : color}>
        {text}
      </Label>
    </g>
  );
}

/** A small pill label, readable over any picture. */
function Pill({ x, y, text, color, o, size = 24, glow = 0 }: { x: number; y: number; text: string; color: string; o: number; size?: number; glow?: number }) {
  if (o <= 0) return null;
  const w = text.length * size * 0.56 + 30;
  return (
    <g opacity={o}>
      {glow > 0 ? <rect x={x - w / 2 - 8} y={y - size * 0.95 - 8} width={w + 16} height={size * 1.45 + 16} rx={size * 0.72 + 8} fill={color} opacity={0.25 * glow} /> : null}
      <rect x={x - w / 2} y={y - size * 0.95} width={w} height={size * 1.45} rx={size * 0.72} fill="#11141b" fillOpacity={0.9} stroke={color} strokeWidth={2} />
      <Label x={x} y={y} size={size} color={color}>
        {text}
      </Label>
    </g>
  );
}

/** A big tag, as in chapter 1's question. */
function Tag({ x, y, text, color, fill, o, lit = 0 }: { x: number; y: number; text: string; color: string; fill: string; o: number; lit?: number }) {
  if (o <= 0) return null;
  const w = text.length * 16 + 52;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${1 + lit * 0.1})`}>
      {lit > 0 ? <rect x={-w / 2 - 14} y={-42} width={w + 28} height={84} rx={42} fill={color} opacity={0.16 * lit} /> : null}
      <rect x={-w / 2} y={-30} width={w} height={60} rx={30} fill={fill} stroke={color} strokeWidth={2.5 + lit * 1.5} />
      <Label x={0} y={10} size={28} color={color}>
        {text}
      </Label>
    </g>
  );
}

/** A strip of film frames, `secs` long at SEC px a second. */
function Strip({ x, y, secs, p, label }: { x: number; y: number; secs: number; p: number; label: string }) {
  if (p <= 0) return null;
  const w = secs * SEC * p;
  return (
    <g opacity={clamp(p * 3)}>
      <rect x={x} y={y} width={w} height={40} rx={5} fill="#3a2219" stroke={PAINT} strokeWidth={2} />
      {Array.from({ length: Math.floor(secs * p) }, (_, i) => (
        <rect key={i} x={x + i * SEC + 5} y={y + 8} width={SEC - 10} height={24} rx={3} fill={PAINT} opacity={0.55} />
      ))}
      <Label x={x + w + 14} y={y + 30} size={28} anchor="start" color={INK} o={clamp(p * 2 - 1)}>
        {label}
      </Label>
    </g>
  );
}

/** Chapter 1's locked door, small: memory that has to survive a change of scene. */
function DoorIcon({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      <rect x={x - 15} y={y - 22} width={30} height={44} rx={3} fill={LOCKC} fillOpacity={0.12} stroke={LOCKC} strokeWidth={2.2} />
      <Padlock x={x + 4} y={y + 2} s={0.42} color={LOCKC} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const near = s.get(scene.near);
  // in the motion test the camera comes down and in, so the walking legs are big enough to judge
  const cam: Cam = {
    ...CAM0,
    x: CAM0.x + Math.sin(t * 0.3) * 0.25 * (1 - near),
    y: lerp(CAM0.y, 1.6, near),
    z: lerp(CAM0.z, -1.4, near),
    pitch: lerp(CAM0.pitch, 0.08, near),
    yaw: Math.sin(t * 0.2) * 0.014,
  };
  const walking = walker(t);
  const au = s.get(scene.aside);
  const player: Actor = {
    ...walking,
    x: walking.x + (-2.4 - walking.x) * au,
    z: walking.z + (3.5 - walking.z) * au,
    heading: walking.heading + (0.35 - walking.heading) * au,
    stride: walking.stride * (1 - au),
  };
  const stranger: Actor = { x: s.get(scene.sx), z: s.get(scene.sz), heading: s.get(scene.sh), phase: s.get(scene.sphase), stride: s.get(scene.sstride) };
  const view = { cam, player, stranger };

  // the rival's clip, in the motion test: the same path, but the legs barely move and the head jitters
  const rPlayer: Actor = {
    ...player,
    stride: player.stride * lerp(1, 0.06, near),
    headJitter: near * (Math.sin(t * 19) * 0.07 + Math.sin(t * 31.7) * 0.05),
  };
  const rView = { cam, player: rPlayer, stranger };

  const lp0 = s.get(scene.lp);
  const rp0 = s.get(scene.rp);
  // while the two swap places, one passes above and the other below
  const lift = Math.sin(Math.PI * s.get(scene.arc)) * 70;
  const lp = { ...lp0, y: lp0.y - lift };
  const rp = { ...rp0, y: rp0.y + lift };
  const lh = winH(lp.w);
  const rh = winH(rp.w);
  const rivalO = s.get(scene.rivalO);

  // the first bar
  const bar = s.get(scene.bar);
  const v37 = s.get(scene.v37);
  const r25 = s.get(scene.r25);
  const ties = s.get(scene.ties);

  // world model halo
  const wm = s.get(scene.wm);
  const halo = s.get(scene.halo);
  const wmC = { x: R1.x + R1.w / 2, y: R1.y + winH(R1.w) / 2 };

  const code = s.get(scene.code);
  const codeO = code <= 1 ? clamp(code * 3) : clamp(2 - code);

  // the brush rides the wash front while the window is painted; otherwise it rests in the window's top right corner
  const paintNow = s.get(scene.leftPaint);
  const edgeX = paintNow < 8 ? lp.x + (paintNow / 8) * lp.w : lp.x + lp.w - 56;
  const brushO = s.get(scene.brush);
  const brushGlow = s.get(scene.brushGlow);
  const tags = s.get(scene.tags);
  // in the last lines the brush sits under the "video model" tag instead
  const askBrush = tags > 0 || t > voice.at(7);

  // the percent scale
  const scale = s.get(scene.scale);
  const lo = s.get(scene.lo);
  const hi = s.get(scene.hi);
  const nums = s.get(scene.nums);
  const motion = s.get(scene.motion);

  // the code panel
  const col = s.get(scene.col);
  const panel = s.get(scene.panel);
  const patch = s.get(scene.patch);

  // the last question's right side
  const side = s.get(scene.side);
  const neither = s.get(scene.neither);
  const RX = 1092;
  const tagV = s.get(scene.tagV);
  const ticks = s.get(scene.ticks);
  const looksBr = s.get(scene.looksBr);
  // outside the bracket the code and the agents dim; once open, the column keeps only faint bars in a dotted outline
  const outO = 1 - 0.55 * s.get(scene.dimOut);
  const rulesLit = s.get(scene.rulesLit);
  const card = s.get(scene.card);
  const barsO = Math.max(side * outO * (1 - 0.45 * neither), card * 0.45);
  const endU = clamp((t - voice.at(8)) / 1.2);
  // the code column: beside the question's right tag, then beside the last frame
  const qcx = lerp(RX - 60, END.x + END.w + 40, endU);
  const qcy = lerp(ASK.y + 6, END.y + 70, endU);

  // the stranger's coat, in window units, for the last glow
  const coatAt = project(cam, [stranger.x, 1.1, stranger.z]);
  const coatGlow = s.get(scene.coatGlow);

  return (
    <g>
      <CourtDefs id={ID} />
      <Lamp id={ID} x={lp.x + lp.w / 2} y={lp.y + lh / 2} w={lp.w} />
      {/* the rival */}
      <Window id={`${ID}-r`} defs={ID} x={rp.x} y={rp.y} w={rp.w} view={rView} base="rival" opacity={rivalO} wob={t} />
      {/* Vidu's painted window */}
      <Window
        id={`${ID}-l`}
        defs={ID}
        x={lp.x}
        y={lp.y}
        w={lp.w}
        view={view}
        paint={paintNow}
        edge={paintNow < 8 ? 1 : 0}
        glow={s.get(scene.paintGlow)}
        glowColor={PAINT}
        wob={t * 1.7}
      >
        {coatGlow > 0 ? <Glow x={coatAt.x} y={coatAt.y} r={150 / Math.max(1, coatAt.z / 4)} color={COAT} o={coatGlow * 1.6} /> : null}
      </Window>

      {/* the clips' order was shuffled */}
      <Label x={640} y={L0.y + winH(L0.w) + 60} size={26} color={DIMTXT} o={s.get(scene.shuffled)}>
        sides shuffled
      </Label>
      {/* the three choices */}
      <Chip x={lp.x + lp.w / 2} y={lp.y + lh + 52} text="Vidu" color={PAINT} o={s.get(scene.chips)} lit={s.get(scene.pickV)} />
      <Chip x={640} y={L0.y + winH(L0.w) + 52} text="tie" color="#9aa1ae" o={s.get(scene.chipT)} lit={s.get(scene.pickT)} />
      <Chip x={rp.x + rp.w / 2} y={rp.y + rh + 52} text="rival" color={RIVAL} o={s.get(scene.chipR)} lit={0} />

      {/* window titles in the first test */}
      <Label x={lp.x + lp.w / 2} y={lp.y - 14} size={26} color={PAINT} o={s.get(scene.titles)}>
        Vidu
      </Label>
      <Label x={rp.x + rp.w / 2} y={rp.y - 14} size={26} color={RIVAL} o={s.get(scene.titles) * (1 - s.get(scene.solar))}>
        rival
      </Label>
      <Label x={rp.x + rp.w / 2} y={rp.y - 14} size={26} color={RIVAL} o={s.get(scene.titles) * s.get(scene.solar)}>
        SolarRenderer
      </Label>
      <Label x={640} y={R1.y + winH(R1.w) / 2 + 8} size={24} color={DIMTXT} o={s.get(scene.fiveS)}>
        5 s clips
      </Label>

      {/* the first test, to scale, in the windows' order: SolarRenderer 25, tie 27, Vidu 37 */}
      {bar > 0 ? (
        <g opacity={bar}>
          <rect x={BAR.x} y={BAR.y} width={BAR.w} height={BAR.h} rx={12} fill="#1a1e28" stroke="#3a4150" strokeWidth={2} />
          <rect x={BAR.x} y={BAR.y} width={25 * U * r25} height={BAR.h} rx={12} fill={RIVAL} />
          <rect x={BAR.x + 25 * U} y={BAR.y} width={27 * U * ties} height={BAR.h} fill={TIE} opacity={ties} />
          <rect x={BAR.x + BAR.w - 37 * U * v37} y={BAR.y} width={37 * U * v37} height={BAR.h} rx={12} fill={PAINT} />
          <Label x={BAR.x + 25 * U * 0.5} y={BAR.y + BAR.h / 2 + 25} size={70} color="#0e121b" weight={750} o={clamp(r25 * 2 - 0.6)}>
            25
          </Label>
          <Label x={BAR.x + 25 * U + 27 * U * 0.5} y={BAR.y + BAR.h / 2 + 25} size={70} color={INK} weight={750} o={clamp(ties * 2 - 0.6)}>
            27
          </Label>
          <Label x={BAR.x + BAR.w - 37 * U * 0.5} y={BAR.y + BAR.h / 2 + 25} size={70} color="#2a120a" weight={750} o={clamp(v37 * 2 - 0.6)}>
            37
          </Label>
          <Label x={BAR.x + 25 * U * 0.5} y={BAR.y - 16} size={26} color={RIVAL} o={clamp(r25 * 2 - 0.6)}>
            SolarRenderer
          </Label>
          <Label x={BAR.x + 25 * U + 27 * U * 0.5} y={BAR.y - 16} size={26} color="#9aa1ae" o={clamp(ties * 2 - 0.6)}>
            tie
          </Label>
          <Label x={BAR.x + BAR.w - 37 * U * 0.5} y={BAR.y - 16} size={26} color={PAINT} o={clamp(v37 * 2 - 0.6)}>
            Vidu
          </Label>
          <Label x={640} y={BAR.y + BAR.h + 44} size={28} color={INK}>
            {ties > 0.5 ? '89 clips · 27 ties' : '89 clips'}
          </Label>
        </g>
      ) : null}

      {/* a world model: one starting picture, imagined frames spreading out from it */}
      {wm > 0 ? (
        <g opacity={wm}>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2 + t * 0.15;
            const d = halo * (100 + (i % 2) * 22);
            const w = 104;
            return (
              <rect
                key={i}
                x={wmC.x + Math.cos(a) * d * 1.3 - w / 2}
                y={wmC.y + Math.sin(a) * d * 0.62 - (w * 9) / 32}
                width={w}
                height={(w * 9) / 16}
                rx={6}
                fill="none"
                stroke={RIVAL}
                strokeWidth={2}
                strokeDasharray="6 6"
                opacity={halo * 0.9}
              />
            );
          })}
          <Window id={`${ID}-wm`} defs={ID} x={wmC.x - 90} y={wmC.y - 50.6} w={180} view={view} base="rival" />
        </g>
      ) : null}
      <Label x={wmC.x} y={R1.y + winH(R1.w) + 54} size={30} color={RIVAL} o={wm}>
        world model
      </Label>
      <KeyCap x={wmC.x - 210} y={wmC.y + 110} s={0.55} o={s.get(scene.keys) * wm} lit={clamp(Math.sin(t * 5) * 0.5 + 0.5) * s.get(scene.keys)} />
      <KeyCap x={wmC.x - 160} y={wmC.y + 110} s={0.55} o={s.get(scene.keys) * wm} />
      {s.get(scene.campath) > 0 ? (
        <g opacity={wm}>
          <path
            d={`M${wmC.x + 120},${wmC.y + 130}C${wmC.x + 170},${wmC.y + 90} ${wmC.x + 200},${wmC.y + 150} ${wmC.x + 250},${wmC.y + 110}`}
            fill="none"
            stroke={INK}
            strokeWidth={2.5}
            strokeDasharray="4 6"
            pathLength={1}
            style={{ strokeDasharray: `${s.get(scene.campath)} 1` }}
          />
          <CameraGlyph x={wmC.x + 100} y={wmC.y + 132} s={0.8} o={s.get(scene.campath)} />
        </g>
      ) : null}
      {/* the second test's clips, on screen from the start of the line */}
      <Label x={lp.x + lp.w / 2} y={lp.y + lh + 42} size={28 + s.get(scene.tenPulse) * 4} color={s.get(scene.tenPulse) > 0.5 ? INK : DIMTXT} o={s.get(scene.tenS)}>
        35 clips · 10 s each
      </Label>

      {/* Vidu's side: code → blocks → paint */}
      <CodeColumn x={60} y={lp.y + 14} w={110} lines={11} gap={20} typed={clamp(code)} o={codeO} />
      {codeO > 0 ? (
        <g opacity={codeO} stroke={CODE} strokeWidth={2.5} fill="none">
          <path d={`M182,${lp.y + lh / 2}H${lp.x - 14}`} />
          <path d={`M${lp.x - 24},${lp.y + lh / 2 - 8}l10,8l-10,8`} />
        </g>
      ) : null}

      {/* the brush: the video model, the painter */}
      {brushO > 0 && !askBrush ? (
        <g opacity={brushO}>
          <Glow x={edgeX + 4} y={lp.y + lh * 0.3} r={70} color={PAINT} o={brushGlow * 2} />
          <Brush x={edgeX + 14} y={lp.y + lh * 0.3 + 20} s={0.62 * (1 + brushGlow * 0.12)} rot={-30} />
          <Pill x={Math.min(edgeX, lp.x + lp.w - 90)} y={lp.y + lh - 22} text="video model" color={PAINT} o={1} size={22} glow={brushGlow} />
        </g>
      ) : null}

      {/* one scale, 0 to 100%: raters preferred Vidu 77–91% of the time, depending on the rival */}
      {scale > 0 ? (
        <g opacity={scale}>
          <Label x={SCALE.x} y={SCALE.y - 70} size={26} anchor="start" color={DIMTXT}>
            raters preferred Vidu
          </Label>
          <line x1={SCALE.x} x2={SCALE.x + SCALE.w} y1={SCALE.y} y2={SCALE.y} stroke="#5b6273" strokeWidth={3} strokeLinecap="round" />
          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line x1={pctX(v)} x2={pctX(v)} y1={SCALE.y - 8} y2={SCALE.y + 8} stroke="#5b6273" strokeWidth={2} />
              <Label x={pctX(v)} y={SCALE.y + 38} size={22} color={DIMTXT} o={v === 100 ? 1 - motion : 1}>
                {`${v}%`}
              </Label>
            </g>
          ))}
          {lo > 0 ? (
            <g>
              <rect x={pctX(77)} y={SCALE.y - 9} width={Math.max(4, (pctX(91) - pctX(77)) * hi)} height={18} rx={4} fill={PAINT} opacity={clamp(lo)} />
              <path
                d={`M${pctX(77)},${SCALE.y - 18}v-12H${pctX(77) + Math.max(0, (pctX(91) - pctX(77)) * hi)}v12`}
                fill="none"
                stroke={PAINT}
                strokeWidth={2.5}
                opacity={clamp(hi * 3)}
              />
              <Label x={pctX(77)} y={SCALE.y - 40} size={24} color={PAINT} o={clamp(lo) * nums}>
                77
              </Label>
              <Label x={pctX(91)} y={SCALE.y - 40} size={24} color={PAINT} o={clamp(hi * 2 - 1) * nums}>
                91
              </Label>
              <Label x={pctX(77) - 24} y={SCALE.y - 40} size={24} anchor="end" color={PAINT} o={clamp(hi * 2 - 1)}>
                overall
              </Label>
            </g>
          ) : null}
          {/* the motion bracket, further right: the widest gap, 91 to 97, below the line */}
          {motion > 0 ? (
            <g opacity={motion}>
              <rect x={pctX(91) + 2} y={SCALE.y - 9} width={(pctX(97) - pctX(91) - 2) * motion} height={18} rx={4} fill={INK} opacity={0.9} />
              <path d={`M${pctX(91) + 2},${SCALE.y + 18}v12H${pctX(97)}v-12`} fill="none" stroke={INK} strokeWidth={2.5} />
              <Label x={pctX(91)} y={SCALE.y + 56} size={24} color={INK}>
                91
              </Label>
              <Label x={pctX(97)} y={SCALE.y + 56} size={24} color={INK}>
                97
              </Label>
              <Label x={pctX(97) + 24} y={SCALE.y + 56} size={24} anchor="start" color={INK}>
                motion
              </Label>
            </g>
          ) : null}
        </g>
      ) : null}
      {/* the rivals of the second test, in a column, not pinned to any point */}
      {s.get(scene.names) > 0 ? (
        <g>
          <Label x={990} y={SCALE.y - 70} size={22} anchor="start" color={DIMTXT} o={clamp(s.get(scene.names) * 3)}>
            rivals
          </Label>
          {RIVALS.map((n, i) => (
            <Label key={n} x={990} y={SCALE.y - 36 + i * 34} size={24} anchor="start" color={RIVAL} o={clamp(s.get(scene.names) * 5 - i)}>
              {n}
            </Label>
          ))}
        </g>
      ) : null}

      {/* the motion test's two clips are an example, made up to show the difference */}
      <Label x={lp.x + lp.w / 2} y={lp.y - 14} size={26} color={PAINT} o={s.get(scene.example)}>
        Vidu
      </Label>
      <Label x={rp.x + rp.w / 2} y={rp.y - 14} size={26} color={RIVAL} o={s.get(scene.example)}>
        rival
      </Label>
      <Label x={640} y={R1.y + winH(R1.w) + 34} size={22} color={DIMTXT} weight={500} o={s.get(scene.example)}>
        an example
      </Label>

      {/* how it looks: the one thing the tests judged */}
      {s.get(scene.looks) > 0 ? (
        <g opacity={clamp(s.get(scene.looks))}>
          <rect x={lp.x + 4} y={lp.y + lh + 26} width={30} height={30} rx={5} fill={PAINT} />
          <path d={`M${lp.x + 11},${lp.y + lh + 41}l7,7l12,-14`} fill="none" stroke="#2a120a" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={lp.x + 48} y={lp.y + lh + 51} size={28} anchor="start" color={INK}>
            how clips look: tested
          </Label>
        </g>
      ) : null}

      {/* the code panel: the code, in a dotted outline, and the boxes nobody ticked */}
      <CodeColumn x={COLX} y={COLY} w={150} lines={6} gap={18} o={col} color={CODE} />
      {patch > 0 ? (
        <g opacity={clamp(patch * 3)} transform={`translate(${lerp(PATCH_FROM.x, COLX, patch)},${lerp(PATCH_FROM.y, COLY + 6 * 18, patch)})`}>
          <rect x={-6} y={-2} width={162} height={46} rx={6} fill={CODE} opacity={0.18} />
          <CodeColumn x={0} y={6} w={150} lines={2} gap={18} color="#d6e6ff" />
          <Label x={170} y={30} size={22} anchor="start" color={CODE}>
            patch
          </Label>
        </g>
      ) : null}
      {panel > 0 ? (
        <g>
          <rect
            x={PANEL.x}
            y={PANEL.y}
            width={PANEL.w}
            height={PANEL.h}
            rx={16}
            fill="none"
            stroke={UNTESTED}
            strokeWidth={2.5}
            strokeDasharray="3 8"
            strokeLinecap="round"
            opacity={clamp(panel * 2)}
          />
          <Label x={PANEL.x + PANEL.w / 2} y={PANEL.y - 16} size={28} color={UNTESTED} o={clamp(panel * 2 - 0.5)}>
            not tested
          </Label>
        </g>
      ) : null}
      <TickBox x={COLX + 14} y={300} s={30} o={s.get(scene.row1)} />
      <Label x={COLX + 44} y={310} size={26} anchor="start" o={s.get(scene.row1)}>
        code changed mid-game
      </Label>
      <TickBox x={COLX + 14} y={364} s={30} o={s.get(scene.row2)} />
      <Label x={COLX + 44} y={374} size={26} anchor="start" o={s.get(scene.row2)}>
        rules right
      </Label>
      <TickBox x={COLX + 14} y={432} s={30} o={s.get(scene.row3)} />
      <DoorIcon x={COLX + 62} y={432} o={s.get(scene.row3)} />
      <Label x={COLX + 92} y={442} size={26} anchor="start" o={s.get(scene.row3)}>
        memory across scenes
      </Label>
      <TickBox x={COLX + 14} y={330} s={30} o={s.get(scene.changeBox)} />
      <Label x={COLX + 44} y={340} size={26} anchor="start" o={s.get(scene.changeBox)}>
        code change: not tested
      </Label>

      {/* five and ten seconds, to scale */}
      <Strip x={SHORT.x} y={SHORT.y + winH(SHORT.w) + 40} secs={5} p={s.get(scene.strip5)} label="5 s" />
      <Strip x={SHORT.x} y={SHORT.y + winH(SHORT.w) + 98} secs={10} p={s.get(scene.strip10)} label="10 s" />

      {/* the question's two tags: the video model (only once it is named), and outside it */}
      <Tag x={188} y={ASK.y + 30} text="video model" color={PAINT} fill="#2a1a15" o={tagV} />
      <Tag x={RX} y={ASK.y - 46} text="outside it" color={INK} fill="#1b1d24" o={tags} lit={s.get(scene.outLit)} />
      {brushO > 0 && askBrush ? (
        <g opacity={brushO * tagV}>
          <Glow x={188} y={ASK.y + 150} r={80} color={PAINT} o={brushGlow * 2} />
          <Brush x={200} y={ASK.y + 170} s={0.85 * (1 + brushGlow * 0.15)} rot={-30} />
        </g>
      ) : null}
      {/* outside it: code keeps the rules, the agents keep the memory */}
      <CodeColumn x={qcx} y={qcy} w={120} lines={7} gap={15} o={clamp(barsO + 0.55 * rulesLit)} glow={rulesLit * 2} />
      {neither > 0 || card > 0 ? (
        <rect
          x={qcx - 16}
          y={qcy - 14}
          width={152}
          height={7 * 15 + 18}
          rx={12}
          fill="none"
          stroke={UNTESTED}
          strokeWidth={2.5}
          strokeDasharray="3 7"
          strokeLinecap="round"
          opacity={Math.max(neither, card)}
        />
      ) : null}
      <Label x={RX} y={ASK.y + 140} size={24} color={CODE} o={side * tags * outO}>
        code: rules
      </Label>
      <AgentDots x={RX} y={ASK.y + 196} r={28} turn={t * 1.4} o={side * tags * outO} />
      <Label x={RX} y={ASK.y + 250} size={24} color={STATE} o={side * tags * outO}>
        agents: memory
      </Label>
      {/* still open: the box nobody could tick */}
      <TickBox x={RX - 128} y={ASK.y + 294} s={28} o={neither * tags} />
      <Label x={RX + 8} y={ASK.y + 302} size={24} color={UNTESTED} o={neither * tags}>
        does the split help?
      </Label>
      <Label x={RX + 8} y={ASK.y + 334} size={28} color={UNTESTED} o={neither * tags}>
        open
      </Label>
      <Label x={qcx + 60} y={qcy + 7 * 15 + 30} size={24} color={UNTESTED} o={card}>
        not tested
      </Label>
      {/* both tests: one tick each, under the window */}
      {ticks > 0
        ? [0, 1].map((i) => {
            const u = clamp(ticks * 2.2 - i * 1.2);
            const x = ASK.x + ASK.w / 2 - 92 + i * 120;
            const y = ASK.y + winH(ASK.w) + 38;
            return u > 0 ? (
              <g key={i} opacity={u}>
                <rect x={x - 15} y={y - 15} width={30} height={30} rx={5} fill={PAINT} />
                <path d={`M${x - 8},${y}l6,6l11,-13`} fill="none" stroke="#2a120a" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                <Label x={x + 24} y={y + 8} size={22} anchor="start" color={DIMTXT} weight={500}>
                  {`test ${i + 1}`}
                </Label>
              </g>
            ) : null;
          })
        : null}
      {/* what the tests scored: how clips look */}
      {looksBr > 0 ? (
        <g>
          <rect
            x={ASK.x - 14}
            y={ASK.y - 14}
            width={ASK.w + 28}
            height={winH(ASK.w) + 28}
            rx={24}
            fill="none"
            stroke={PAINT}
            strokeWidth={3}
            pathLength={1}
            style={{ strokeDasharray: `${looksBr} 1` }}
          />
          <Label x={ASK.x + ASK.w / 2} y={ASK.y - 30} size={28} color={PAINT} o={clamp(looksBr * 2 - 0.4)}>
            how clips look: tested
          </Label>
        </g>
      ) : null}

      {/* the last card: code, agents, video, each lit on its words */}
      {card > 0 ? (
        <g opacity={card}>
          <rect x={END.x + END.w / 2 - CARD_W / 2} y={END.y + winH(END.w) + 22} width={CARD_W} height={66} rx={14} fill="#11141b" stroke="#3a4150" strokeWidth={2} />
          {CARD_PARTS.map(([text, color, dx], i) => (
            <Label key={text} x={END.x + END.w / 2 + dx} y={END.y + winH(END.w) + 65} size={28} color={color} weight={650} o={s.get([scene.part1, scene.part2, scene.part3][i])}>
              {text}
            </Label>
          ))}
          {CARD_DIVIDERS.map((dx) => (
            <line
              key={dx}
              x1={END.x + END.w / 2 + dx}
              x2={END.x + END.w / 2 + dx}
              y1={END.y + winH(END.w) + 38}
              y2={END.y + winH(END.w) + 72}
              stroke="#3a4150"
              strokeWidth={2}
            />
          ))}
        </g>
      ) : null}
    </g>
  );
}
export const vizScene = () => scene;
