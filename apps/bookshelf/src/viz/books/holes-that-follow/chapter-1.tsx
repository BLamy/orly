// Holes That Follow, chapter 1: a flange that looks right is a skin of triangles; stretched, its round holes shear
// into ovals; swung, the skin tears open; peeled away, the recipe underneath is left as construction lines, and the
// same outline turns out to fit two unlike recipes.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  DIM,
  Dim,
  Draft,
  ELEV,
  FIXED,
  FONT,
  Flange,
  FlangeDefs,
  INK,
  MONO,
  PLAN,
  PaperTag,
  Pool,
  R,
  RULE,
  Ruler,
  Skin,
  T,
  Txt,
  W,
  BAD,
  camera,
  clamp,
  lerp,
  pathD,
  ribsFor,
  ring,
  ruleHoles,
} from './cast';
import type { View } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'holes-that-follow-1';
const L0 = 40;
const HOLES = ruleHoles(L0);
const RIBS = ribsFor(L0);
const STRETCH = 1.6;
const HINGE = 5.5;
const GAP = 2.4;
type Frame = { cx: number; cy: number; s: number; el: number };
const HOME: Frame = { cx: 640, cy: 282, s: 14, el: ELEV };
const SIDE: Frame = { cx: 812, cy: 300, s: 11.5, el: PLAN };
const CENTER: Frame = { cx: 640, cy: 318, s: 12.5, el: PLAN };
/** line 8: smaller while the two programs stand beside it, then large for the last frame (~55% of the stage) */
const SLIDE: Frame = { cx: 640, cy: 296, s: 8.5, el: PLAN };
const END: Frame = { cx: 640, cy: 332, s: 17.5, el: PLAN };
/** where the programs slide out to: their centers, in mm of plate, from the middle (clear of the plate from the start) */
const OUT0 = L0 + 1.5;
const OUT1 = L0 + 6;
/** model A (the part itself) and model B, side by side in line 3 */
const PAIR = { ax: 366, bx: 914, cy: 296, s: 7.4 };
/** ruler depth under the plate, mm */
const RULER_Y = W / 2 + 2.5;

/** The recipe's three steps, and the line of code each becomes. */
const STEPS = ['plate', 'hole', 'hole'];
const CODE = ['plate(L)', 'hole(-L/4)', 'hole(L/4)'];
const CARD = { x: 70, y: 196, w: 330, row: 66 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  const frame = tl.channel<Frame>('frame', HOME);
  const paper = tl.channel('paper', 0);
  const fIn = tl.channel('fIn', 0);
  const skin = tl.channel('skin', 0);
  const wave = tl.channel('wave', 0);
  const waveAmt = tl.channel('waveAmt', 0);
  const glow = tl.channel('glow', 0);
  const rimW = tl.channel('rimW', 0);
  const reach = tl.channel('reach', 0);
  const reachOp = tl.channel('reachOp', 0);
  const ruler = tl.channel('ruler', 0);
  const xs = tl.channel('xs', 1);
  const rimBad = tl.channel('rimBad', 0);
  const bolt = tl.channel('bolt', 0);
  const boltOp = tl.channel('boltOp', 0);
  const lean = tl.channel('lean', 0);
  const lRock = tl.channel('lRock', 0);
  const pair = tl.channel('pair', 0);
  const twin = tl.channel('twin', 0);
  const pairStretch = tl.channel('pairStretch', 0);
  const afterTag = tl.channel('afterTag', 0);
  const drift = tl.channel('drift', 0);
  const door = tl.channel('door', 0);
  const gap = tl.channel('gap', 0);
  const tear = tl.channel('tear', 0);
  const lift = tl.channel('lift', 0);
  const solid = tl.channel('solid', 1);
  const dOutline = tl.channel('dOutline', 0);
  const dLeft = tl.channel('dLeft', 0);
  const dRight = tl.channel('dRight', 0);
  const card = tl.channel('card', 0);
  const code = tl.channel('code', 0);
  const caret = tl.channel('caret', 0);
  const steady = tl.channel('steady', 0);
  const flick = tl.channel('flick', 0);
  const sil = tl.channel('sil', 0);
  const qA = tl.channel('qA', 0);
  const qB = tl.channel('qB', 0);
  const tealOut = tl.channel('tealOut', 0);
  const amberOut = tl.channel('amberOut', 0);
  const tealTag = tl.channel('tealTag', 0);
  const amberTag = tl.channel('amberTag', 0);
  const lRuler = tl.channel('lRuler', 0);
  const lDef = tl.channel('lDef', 0);
  const endStretch = tl.channel('endStretch', 0);
  const lFlange = tl.channel('lFlange', 0);
  const lMesh = tl.channel('lMesh', 0);
  const lLen = tl.channel('lLen', 0);
  const lBolt = tl.channel('lBolt', 0);
  const lPair = tl.channel('lPair', 0);
  const lTear = tl.channel('lTear', 0);

  // 0 · the paper, named once; a flange; a mesh of triangles ripples over it
  tl.tween(paper, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(paper, 0, { at: 4.2, dur: 0.6, ease: ease.enter });
  tl.tween(fIn, 1, { at: voice.on(0, 'flange') - 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(lFlange, 1, { at: voice.on(0, 'flange'), dur: 0.5, ease: ease.enter });
  const tMesh = voice.on(0, 'mesh');
  tl.tween(skin, 0.55, { at: tMesh - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(wave, 1, { at: tMesh - 0.1, dur: 2.0, ease: ease.linear });
  tl.tween(waveAmt, 1, { at: tMesh - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(waveAmt, 0, { at: tMesh + 1.6, dur: 0.5, ease: ease.enter });
  tl.tween(lMesh, 1, { at: tMesh, dur: 0.5, ease: ease.enter });

  // 1 · it records the surface, not that the holes are round or what depends on what
  tl.tween(glow, 1, { at: voice.on(1, 'records'), dur: 0.7, ease: ease.enter });
  tl.tween(rimW, 1, { at: voice.on(1, 'round'), dur: 0.5, ease: ease.enter });
  tl.tween(rimW, 0, { at: voice.end(1) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(reachOp, 1, { at: voice.on(1, 'depends') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(reach, 1, { at: voice.on(1, 'depends') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(reachOp, 0, { at: voice.end(1) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(glow, 0, { at: voice.at(2), dur: 0.8, ease: ease.enter });
  tl.tween(lFlange, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });

  // 2 · a ruler; the mesh is stretched and the round holes become ovals
  tl.tween(ruler, 1, { at: voice.on(2, 'longer'), dur: 0.8, ease: ease.draw });
  tl.tween(lLen, 1, { at: voice.on(2, 'longer') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(xs, STRETCH, { at: voice.on(2, 'stretch') - 0.05, dur: 1.8, ease: ease.move });
  tl.tween(rimBad, 1, { at: voice.on(2, 'ovals') - 0.1, dur: 0.5, ease: ease.enter });

  // 3 · our sketch of a round bolt lowered into the oval; on "rock" it rocks left and right twice, touching the rim on
  //     one side with a gap on the other. Then the bolt clears; the part settles back to rest and becomes model A,
  //     and a twin, model B, stands beside it: alike at rest. On "edits one" both are stretched by the same amount:
  //     A, a mesh, shears its holes into ovals; B, a recipe, keeps them round and moves them out with the plate.
  tl.tween(boltOp, 1, { at: voice.on(3, 'bolt') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bolt, 1, { at: voice.on(3, 'bolt') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(lBolt, 1, { at: voice.on(3, 'bolt') + 0.4, dur: 0.5, ease: ease.enter });
  // on "rock" the bolt swings over and leans on the left wall, a plain gap on its right, and holds there; then it
  // swings across to lean on the right wall. How far it can lean is the oval's slack, so it stands upright while the
  // holes are round again, and leans on that same wall again once model A's hole shears open on "edits one".
  const tRock = voice.on(3, 'rock') - 0.1;
  tl.tween(lean, 1, { at: tRock, dur: 0.45, ease: ease.move });
  tl.tween(lean, -1, { at: tRock + 0.45 + 1.4, dur: 0.5, ease: ease.move });
  tl.tween(lRock, 1, { at: tRock + 0.1, dur: 0.4, ease: ease.enter });
  const tSame = voice.on(3, 'same') - 0.15;
  // the bolt stays in model A's hole (snug while the holes are round again); model B gets the same bolt, sitting still
  tl.tween(lBolt, 0, { at: tSame - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(lLen, 0, { at: tSame - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(ruler, 0, { at: tSame - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(lMesh, 0, { at: tSame - 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(skin, 0, { at: tSame - 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(xs, 1, { at: tSame - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(rimBad, 0, { at: tSame - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pair, 1, { at: tSame - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(twin, 1, { at: tSame, dur: 0.9, ease: ease.move });
  tl.tween(lPair, 1, { at: tSame + 0.5, dur: 0.5, ease: ease.enter });
  const tEdit = voice.on(3, 'edits');
  tl.tween(xs, STRETCH, { at: tEdit - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(pairStretch, 1, { at: tEdit - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(rimBad, 1, { at: tEdit + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(afterTag, 1, { at: tEdit - 0.05, dur: 0.5, ease: ease.enter });
  // A's hole shears into an oval round its bolt, and the bolt leans on its wall, held past the end of the line; it
  // leaves with the pair
  const tBack = voice.after(4, 'holes') - 0.1;
  tl.tween(boltOp, 0, { at: tBack - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lRock, 0, { at: tBack - 0.3, dur: 0.4, ease: ease.enter });

  // 4 · back to one mesh at rest; one end swings up like a door, and the skin rips open at the hinge; the loose
  //     triangles at the rip drift apart along the seam and are gone before the next line
  tl.tween(lPair, 0, { at: tBack - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(twin, 2, { at: tBack - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(pair, 0, { at: tBack, dur: 1.0, ease: ease.move });
  tl.tween(xs, 1, { at: tBack, dur: 1.0, ease: ease.move });
  tl.tween(rimBad, 0, { at: tBack, dur: 0.6, ease: ease.enter });
  tl.tween(skin, 0.55, { at: tBack + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(door, 0.75, { at: voice.on(4, 'Swing') - 0.05, dur: 1.4, ease: ease.move });
  const tTear = voice.on(4, 'tears');
  tl.tween(gap, GAP, { at: tTear - 0.25, dur: 0.55, ease: ease.pop });
  tl.tween(tear, 1, { at: tTear - 0.25, dur: 1.3, ease: ease.linear });
  tl.tween(lTear, 1, { at: tTear, dur: 0.4, ease: ease.enter });
  tl.tween(drift, 1, { at: tTear + 0.3, dur: Math.min(1.1, voice.at(5) - 0.15 - (tTear + 0.3)), ease: ease.linear });

  // 5 · the torn door folds back; on "recipe" the skin peels away, the view turns to look straight down, and the
  //     recipe runs as three steps: the plate, one hole, the other
  const t5 = voice.at(5);
  tl.tween(lTear, 0, { at: t5 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(door, 0, { at: t5 + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(gap, 0, { at: t5 + 0.5, dur: 0.9, ease: ease.move });
  const tRec = voice.on(5, 'recipe');
  tl.tween(lift, 1, { at: tRec - 0.05, dur: 2.0, ease: ease.linear });
  tl.tween(frame, SIDE, { at: tRec, dur: 1.4, ease: ease.move });
  tl.tween(solid, 0, { at: tRec + 0.5, dur: 1.8, ease: ease.move });
  tl.tween(card, 1, { at: tRec + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(dOutline, 1, { at: voice.on(5, 'picture') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(dLeft, 1, { at: voice.on(5, 'list') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(dRight, 1, { at: voice.on(5, 'steps') + 0.25, dur: 0.6, ease: ease.draw });

  // 6 · a cursor waits in the card; on "code" the three steps are typed out as code, and each lands on the plate
  tl.tween(caret, 1, { at: voice.on(6, 'write') - 0.1, dur: 0.3, ease: ease.enter });
  const tCode = voice.on(6, 'code') - 0.1;
  tl.tween(code, 3, { at: tCode, dur: 2.1, ease: ease.linear });
  tl.tween(caret, 0, { at: voice.on(6, 'code') + 2.2, dur: 0.3, ease: ease.enter });
  // the L in plate(L) is typed at about a quarter of the first row: a ruler marked L draws under the plate, and the
  // card's caption says what L is
  const tL = tCode + (2.1 / 3) * (6 / CODE[0].length);
  tl.tween(lRuler, 1, { at: tL - 0.05, dur: 0.6, ease: ease.draw });
  // what L and L/4 mean, one line under the card, on "code"
  tl.tween(lDef, 1, { at: voice.on(6, 'code'), dur: 0.5, ease: ease.enter });

  // 7 · the question: on "understood" the lines glow; on "copy" they flicker out to a bare silhouette
  const t7 = voice.at(7);
  tl.tween(card, 0, { at: t7, dur: 0.6, ease: ease.enter });
  tl.tween(frame, CENTER, { at: t7 + 0.1, dur: 1.3, ease: ease.move });
  // then a slow push in while the question is asked, so the stage never stands still
  tl.tween(frame, { ...CENTER, s: 13.4, cy: 322 }, { at: t7 + 1.4, dur: voice.on(7, 'understood') - (t7 + 1.4), ease: ease.linear });
  tl.tween(steady, 1, { at: voice.on(7, 'understood') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(qA, 1, { at: voice.on(7, 'understood'), dur: 0.5, ease: ease.enter });
  tl.tween(flick, 1, { at: voice.on(7, 'copy') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(sil, 1, { at: voice.on(7, 'copy') + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(qB, 1, { at: voice.on(7, 'copy'), dur: 0.5, ease: ease.enter });

  // 8 · the silhouette alone, centered and smaller to make room; on "harder" the teal program slides out to the left,
  //     already clear of the plate, with its name and its line of code; on "very different" the amber one does the
  //     same to the right. Then both slide back onto the plate as it grows, and the ruler's end starts to move.
  tl.tween(frame, SLIDE, { at: voice.at(8), dur: 0.55, ease: ease.move });
  tl.tween(tealOut, 1, { at: voice.on(8, 'harder') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(tealTag, 1, { at: voice.on(8, 'harder') + 0.3, dur: 0.45, ease: ease.enter });
  //     The amber one is out and readable at full strength as "very different" is said, and both cards stand side by
  //     side for over two seconds before the outlines slide back; their names stay beside the plate to the end.
  const tVery = voice.on(8, 'very');
  tl.tween(amberOut, 1, { at: tVery - 0.55, dur: 0.55, ease: ease.move });
  tl.tween(amberTag, 1, { at: tVery - 0.4, dur: 0.4, ease: ease.enter });
  const tHome = tVery + 2.15;
  tl.tween(tealOut, 2, { at: tHome, dur: 0.6, ease: ease.move });
  tl.tween(amberOut, 2, { at: tHome, dur: 0.6, ease: ease.move });
  tl.tween(frame, END, { at: tHome, dur: 0.7, ease: ease.move });
  tl.tween(endStretch, 1, { at: tHome + 0.3, dur: 0.5, ease: ease.enter });

  return {
    tl, D, life, frame, paper, fIn, skin, wave, waveAmt, glow, rimW, reach, reachOp, ruler, xs, rimBad, bolt, boltOp, lean, lRock,
    pair, twin, pairStretch, afterTag, drift, door, gap, tear, lift, solid, dOutline, dLeft, dRight, card, code, caret, steady,
    flick, sil, qA, qB, tealOut, amberOut, tealTag, amberTag, lRuler, lDef, endStretch, lFlange, lMesh, lLen, lBolt, lPair, lTear,
  };
}
const scene = buildScene();

/** The bolt, standing on the plate with its tip at the origin, tilted by `tilt` degrees. */
function Bolt({ x, y, s, tilt, opacity }: { x: number; y: number; s: number; tilt: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const se = Math.sin(ELEV);
  const ce = Math.cos(ELEV);
  const rs = 3.1 * s;
  const hs = 13 * s * ce;
  const rh = 5.2 * s;
  const hh = 4.2 * s * ce;
  const ry = (r: number) => r * se;
  const threads: string[] = [];
  for (let i = 1; i < 7; i++) {
    const yy = -i * (hs / 7.5);
    threads.push(`M${-rs},${yy}A${rs},${ry(rs)} 0 0 0 ${rs},${yy}`);
  }
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt})`} opacity={opacity}>
      <defs>
        <linearGradient id={`${ID}-steel`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3b4856" />
          <stop offset="0.35" stopColor="#e9f0f6" />
          <stop offset="0.6" stopColor="#9aa9b8" />
          <stop offset="1" stopColor="#2c3743" />
        </linearGradient>
      </defs>
      <path d={`M${-rs},${-hs}L${-rs},0A${rs},${ry(rs)} 0 0 0 ${rs},0L${rs},${-hs}Z`} fill={`url(#${ID}-steel)`} />
      <path d={threads.join('')} fill="none" stroke="#1d2731" strokeOpacity={0.45} strokeWidth={1.4} />
      <path d={`M${-rh},${-hs - hh}L${-rh},${-hs}A${rh},${ry(rh)} 0 0 0 ${rh},${-hs}L${rh},${-hs - hh}Z`} fill={`url(#${ID}-steel)`} />
      <ellipse cx={0} cy={-hs - hh} rx={rh} ry={ry(rh)} fill="#c9d5e0" stroke="#f4f8fb" strokeWidth={1.2} />
      <path d={`M${-rh * 0.5},${-hs - hh + ry(rh) * 0.86}L${-rh * 0.5},${-hs + ry(rh) * 0.86}M${rh * 0.5},${-hs - hh + ry(rh) * 0.86}L${rh * 0.5},${-hs + ry(rh) * 0.86}`}
        stroke="#1d2731" strokeOpacity={0.35} strokeWidth={1.4} />
    </g>
  );
}

/** A line of code with the length L and its quarters in the recipe's color. */
function CodeLine({ text, x, y, u }: { text: string; x: number; y: number; u: number }) {
  const shown = text.slice(0, Math.round(u * text.length));
  const parts = shown.split(/(-?L\/4|L)/);
  return (
    <text x={x} y={y} fontFamily={MONO} fontSize={27} fill={INK} dominantBaseline="middle">
      {parts.map((p, j) => (
        <tspan key={j} fill={/L/.test(p) ? RULE : INK} fontWeight={/L/.test(p) ? 700 : 500}>{p}</tspan>
      ))}
    </text>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life) * S.D;
  const fr = s.get(S.frame);
  // a slow drift while tilted; none from overhead, so construction lines stay square
  const yaw = (0.035 * Math.sin(t * 0.19) - 0.01) * clamp((PLAN - fr.el) / (PLAN - ELEV));
  const pairK = s.get(S.pair);
  const twinP = s.get(S.twin);
  const pairStretch = s.get(S.pairStretch);
  const xs = s.get(S.xs);
  const doorA = s.get(S.door);
  const gapMm = s.get(S.gap);
  const tear = s.get(S.tear);
  const hinge = doorA > 0.001 || gapMm > 0.001 ? { x0: HINGE, a: doorA, gap: gapMm } : null;

  // the main part: at home, or (in line 3) model A on the left of a pair
  const main: View = {
    cx: lerp(fr.cx, PAIR.ax, pairK),
    cy: lerp(fr.cy, PAIR.cy, pairK),
    s: lerp(fr.s, PAIR.s, pairK),
    yaw,
    elev: fr.el,
  };
  const cam = camera(main);
  const fIn = s.get(S.fIn);
  const solid = s.get(S.solid);
  const lift = s.get(S.lift);
  const skinOp = s.get(S.skin) + 0.35 * s.get(S.glow);

  // model B: arrives from the right beside A, later slides away to the right; a recipe, so stretching it moves its
  // round holes out with the plate
  const twinX = twinP <= 1 ? lerp(PAIR.bx + 140, PAIR.bx, twinP) : lerp(PAIR.bx, PAIR.bx + 380, twinP - 1);
  const twinOp = twinP <= 1 ? clamp(twinP * 1.4) : clamp(1 - (twinP - 1) * 1.8);
  const twinView: View = { cx: twinX, cy: PAIR.cy, s: PAIR.s, yaw, elev: ELEV };
  const twinL = lerp(L0, L0 * STRETCH, pairStretch);
  const lPair = s.get(S.lPair);
  const afterTag = s.get(S.afterTag);
  const aTop = cam.P([0, -W / 2, T]);
  const bTop = camera(twinView).P([0, -W / 2, T]);
  const pairBot = cam.P([0, W / 2, 0])[1] + 64;
  const pairL = cam.P([(-L0 / 2) * xs, W / 2, 0])[0];
  const pairR = camera(twinView).P([twinL / 2, W / 2, 0])[0];

  // dotted lines that reach from each hole toward the plate's ends and find nothing to hold
  const reach = s.get(S.reach);
  const reachOp = s.get(S.reachOp);
  const reachPaths = HOLES.map((hx) => {
    const dir = Math.sign(hx);
    const a = cam.P([(hx + dir * 4) * xs, 0, T]);
    const b = cam.P([(hx + dir * (4 + 5.2 * reach)) * xs, 0, T]);
    return { a, b };
  });

  // the bolt lowered into the middle of the right oval; it leans as far as the oval lets it, and its foot slides across
  // the oval's slack so the shank touches the rim on the side it leans to and leaves a gap on the other
  const bolt = s.get(S.bolt);
  const leanK = s.get(S.lean);
  const holeMid = cam.P([HOLES[1] * xs, 0, T]);
  const shear = clamp((xs - 1) / (STRETCH - 1));
  const LEAN = 15;
  const boltTilt = -LEAN * leanK * shear;
  const twinHole = camera(twinView).P([ruleHoles(twinL)[1], 0, T]);
  const slack = Math.max(0, (R * xs - 3.1) * main.s);
  const hole: [number, number] = [holeMid[0] + (boltTilt / LEAN) * slack, holeMid[1]];
  // the gap the lean leaves, on the side away from the lean, and its tag beside it (only while there is a gap)
  const gapSide = boltTilt > 0 ? -1 : 1;
  const gapX = holeMid[0] + gapSide * 3.1 * main.s * 0.95;
  const rockOp = s.get(S.lRock) * clamp((Math.abs(boltTilt) / LEAN - 0.3) / 0.3) * s.get(S.boltOp);
  const boltY = hole[1] - lerp(230, 0, bolt);

  // the rip: where it is on screen
  const ripTop = cam.P([HINGE + gapMm / 2, -W / 2, T]);

  // construction lines: drawn after the peel; redrawn as each line of code lands; flickering out on "copy"
  const code = s.get(S.code);
  const redraw = (i: number) => {
    const r = clamp(code - i);
    return r <= 0 || r >= 1 ? 1 : clamp((r - 0.55) / 0.45);
  };
  const flick = s.get(S.flick);
  const flickOp = flick <= 0 ? 1 : flick >= 1 ? 0 : clamp((1 - flick) * (0.55 + 0.45 * Math.sign(Math.sin(flick * 38))));
  const draftOp = Math.min(fIn, flickOp);
  const steady = s.get(S.steady) * (1 - flick);
  const typing = code > 0 && code < 3;

  // the bare silhouette, and the two unlike recipes that slide out from behind it
  const silOp = s.get(S.sil);
  const silPts = (v: View) => {
    const c = camera(v);
    const L = L0;
    const outer = [c.P([-L / 2, -W / 2, T]), c.P([L / 2, -W / 2, T]), c.P([L / 2, W / 2, T]), c.P([L / 2, W / 2, 0]), c.P([-L / 2, W / 2, 0]), c.P([-L / 2, W / 2, T])];
    return pathD(outer) + HOLES.map((hx) => pathD(ring(hx, T).map((q) => c.P(q)))).join('');
  };
  // the two programs: out beside the plate (u 0→1, already clear of it), then back onto it (u 1→2), where they sit a
  // few px apart so both show
  const setAt = (u: number, sgn: number) => {
    const off = u <= 1 ? lerp(OUT0, OUT1, u) : lerp(OUT1, 0, u - 1);
    const back = clamp(u - 1);
    return {
      view: { ...main, cx: main.cx + sgn * off * main.s } as View,
      op: u <= 1 ? clamp(u * 1.6) : 1,
      dx: 3 * sgn * back,
    };
  };
  const tOut = s.get(S.tealOut);
  const aOut = s.get(S.amberOut);
  const teal = setAt(tOut, -1);
  const amber = setAt(aOut, 1);
  const tealTag = s.get(S.tealTag);
  const amberTag = s.get(S.amberTag);
  const tealBase = camera(teal.view).P([0, W / 2, 0]);
  const amberBase = camera(amber.view).P([0, W / 2, 0]);
  const silLine = 0.5 * (1 - clamp(Math.max(tOut, aOut) - 1));
  const endX = s.get(S.endStretch);
  const lRuler = s.get(S.lRuler);

  // labels follow the part
  const leftEdge = cam.P([(-L0 / 2) * xs, 0, T]);
  const rightEdge = cam.P([(L0 / 2) * xs, 0, T]);

  const cardOp = s.get(S.card);
  const lit = [s.get(S.dOutline), s.get(S.dLeft), s.get(S.dRight)];
  const caretOn = s.get(S.caret) * (Math.sin(t * 7) > -0.2 ? 1 : 0);
  const qA = s.get(S.qA);
  const qB = s.get(S.qB);

  return (
    <g>
      <defs>
        <FlangeDefs id={ID} />
      </defs>
      <Pool id={ID} x={main.cx} y={main.cy + 40} rx={560 * (main.s / 14) * Math.max(1, xs * 0.85)} ry={250 * (main.s / 14)} opacity={fIn} />

      {/* model B: a recipe, alike at rest; stretched, its holes stay round and move out with the plate */}
      {twinOp > 0.001 && (
        <g>
          <Pool id={ID} x={twinView.cx} y={twinView.cy + 40} rx={560 * (PAIR.s / 14) * (twinL / L0) * 0.85} ry={250 * (PAIR.s / 14)} opacity={twinOp} />
          <Flange id={ID} view={twinView} L={twinL} holes={ruleHoles(twinL)} ribs={ribsFor(twinL)} opacity={twinOp} />
        </g>
      )}

      {/* the part itself */}
      <Flange id={ID} view={main} L={L0} holes={HOLES} ribs={RIBS} xs={xs} hinge={hinge}
        opacity={fIn * solid} rim={s.get(S.rimBad)} rimColor={BAD} />
      <Skin view={main} xs={xs} hinge={hinge} tearX={tear > 0 ? HINGE : undefined} opacity={skinOp * fIn} wave={s.get(S.wave)} waveAmt={s.get(S.waveAmt)}
        rim={s.get(S.rimW)} rimColor={INK} lift={lift} tear={tear} drift={s.get(S.drift)} />
      {s.get(S.lTear) > 0.001 && (
        <g opacity={s.get(S.lTear)}>
          <path d={`M${ripTop[0]},${ripTop[1] - 14}L${ripTop[0]},${ripTop[1] - 48}`} stroke={INK} strokeWidth={2} />
          <Txt x={ripTop[0]} y={ripTop[1] - 70} size={30}>torn</Txt>
        </g>
      )}

      {/* the reach toward the edges */}
      {reachOp > 0.001 &&
        reachPaths.map((r, i) => (
          <g key={i} opacity={reachOp}>
            <path d={`M${r.a[0]},${r.a[1]}L${r.b[0]},${r.b[1]}`} stroke={INK} strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" />
            <circle cx={r.b[0]} cy={r.b[1]} r={5} fill="none" stroke={INK} strokeWidth={2} />
          </g>
        ))}

      {/* the ruler under the plate */}
      <Ruler view={{ ...main }} L={L0} xs={xs} u={s.get(S.ruler)} opacity={Math.min(1, s.get(S.ruler) * 3)} label={s.get(S.lLen) > 0.01 ? 'length' : undefined} labelSize={28} />

      {/* the bolt: our own sketch, not a measurement */}
      <Bolt x={hole[0]} y={boltY} s={main.s} tilt={boltTilt} opacity={s.get(S.boltOp)} />
      {/* model B's bolt: its hole stays round, so the bolt sits still and moves out with it */}
      <Bolt x={twinHole[0]} y={twinHole[1]} s={PAIR.s} tilt={0} opacity={Math.min(twinOp, s.get(S.boltOp))} />
      <Txt x={holeMid[0] + 96} y={holeMid[1] + 60} size={30} anchor="start" opacity={s.get(S.lBolt)}>bolt</Txt>
      <Txt x={holeMid[0] + 96} y={holeMid[1] + 92} size={22} anchor="start" color={DIM} weight={500} italic opacity={s.get(S.lBolt)}>a sketch</Txt>
      {rockOp > 0.001 && (() => {
        // alone on the big plate: above the hole, on the gap's side; in the pair: under model A's plate, clear of it
        const inPair = pairK > 0.5;
        const front = cam.P([HOLES[1] * xs, W / 2, 0])[1];
        const tx = inPair ? gapX : gapX + gapSide * (4.2 * main.s + 14);
        const ty = inPair ? front + 22 : holeMid[1] - 5.2 * main.s - 8;
        const lx = inPair ? gapX : tx - gapSide * 6;
        const ly = inPair ? ty - 16 : ty + 14;
        return (
          <g opacity={rockOp}>
            <path d={`M${lx},${ly}L${gapX},${holeMid[1] + (inPair ? 4 : -3)}`} stroke={INK} strokeWidth={2} strokeLinecap="round" />
            <circle cx={gapX} cy={holeMid[1]} r={3.5} fill={INK} />
            <Txt x={tx} y={ty} size={28} anchor={inPair ? 'middle' : gapSide > 0 ? 'start' : 'end'}>room to rock</Txt>
          </g>
        );
      })()}

      {/* the silhouette and the recipes over it */}
      {silOp > 0.001 && <path d={silPts(main)} fillRule="evenodd" fill="#6f8294" opacity={silOp} />}
      {silOp > 0.001 && <path d={silPts(main)} fillRule="evenodd" fill="none" stroke="#c4d2de" strokeOpacity={silLine * silOp} strokeWidth={1.2} />}
      <Draft view={main} L={L0} holes={HOLES} color={RULE} outline={lit[0] * redraw(0)} circleEach={[lit[1] * redraw(1), lit[2] * redraw(2)]}
        marks={lit[0]} opacity={draftOp} glow={Math.max(steady, typing ? 0.6 : 0)} width={2.4} />
      {/* the two programs, beside the plate and then back on it */}
      {[{ set: amber, u: aOut, tag: amberTag, color: FIXED, base: amberBase, name: 'another recipe', short: 'another recipe', code: ['hole(', 'a fixed number', ')'] },
        { set: teal, u: tOut, tag: tealTag, color: RULE, base: tealBase, name: 'one recipe: a quarter of L', short: 'one recipe', code: ['hole(', 'L/4', ')'] }].map((p, k) => {
        if (p.u <= 0.001) return null;
        const v = p.set.view;
        const text = p.code.join('');
        const cw = text.length * 14.5 + 36;
        // sliding back, the card and brackets go and the name moves to its own side of the plate, where it stays
        const back = clamp(p.u - 1);
        const cardOp = p.tag * clamp(1 - back * 2.5);
        const side = k === 0 ? rightEdge : leftEdge;
        const half = p.short.length * 7.9;
        const nx = lerp(p.base[0], side[0] + (k === 0 ? 1 : -1) * (26 + half), back);
        const ny = lerp(p.base[1] + 38, side[1] + 44, back);
        return (
          <g key={k} opacity={p.set.op}>
            <Draft view={v} L={L0} holes={HOLES} color={p.color} width={2.4} dx={p.set.dx} dy={p.set.dx} />
            {HOLES.map((hx, i) => (
              <Dim key={i} view={v} xa={k === 0 ? Math.sign(hx) * (L0 / 2) : 0} xb={hx} y={-W / 2 - 3.5} color={p.color} width={2.6} ext={false} opacity={cardOp} />
            ))}
            {p.name === p.short ? (
              <Txt x={nx} y={ny} size={30} color={p.color} weight={650} opacity={p.tag}>{p.name}</Txt>
            ) : (
              <>
                {/* the long name stands beside its card; sliding back, the short one takes its place beside the plate */}
                <Txt x={p.base[0]} y={p.base[1] + 38} size={28} color={p.color} weight={650} opacity={p.tag * clamp(1 - back * 3)}>{p.name}</Txt>
                <Txt x={nx} y={ny} size={30} color={p.color} weight={650} opacity={p.tag * clamp(back * 3 - 1.2)}>{p.short}</Txt>
              </>
            )}
            {cardOp > 0.001 && (
              <g opacity={cardOp}>
                <rect x={p.base[0] - cw / 2} y={p.base[1] + 62} width={cw} height={44} rx={10} fill="#0b1118" fillOpacity={0.8} stroke={p.color} strokeOpacity={0.5} />
                <text x={p.base[0]} y={p.base[1] + 85} textAnchor="middle" dominantBaseline="middle" fontFamily={MONO} fontSize={24} fill={INK}>
                  <tspan>{p.code[0]}</tspan>
                  <tspan fill={p.color} fontWeight={700}>{p.code[1]}</tspan>
                  <tspan>{p.code[2]}</tspan>
                </text>
              </g>
            )}
          </g>
        );
      })}
      {/* the ruler marked L, from the moment plate(L) is typed; at the end its far end starts to move */}
      <Ruler view={main} L={L0 + 7 * endX} u={lRuler} y={RULER_Y} opacity={Math.min(1, lRuler * 3) * fIn} label="L" labelSize={30} />

      {/* the recipe card: three steps, then the same three as code */}
      {cardOp > 0.001 && (
        <g opacity={cardOp}>
          <Txt x={CARD.x + 6} y={CARD.y - 34} size={32} anchor="start" color={RULE} weight={700} opacity={1 - clamp(code * 3)}>recipe</Txt>
          <Txt x={CARD.x + 6} y={CARD.y - 34} size={32} anchor="start" color={INK} weight={700} opacity={clamp(code * 3)}>code</Txt>
          <rect x={CARD.x - 14} y={CARD.y - 8} width={CARD.w} height={CARD.row * 3 + 4} rx={16} fill="#0b1118" fillOpacity={0.7} stroke={DIM} strokeOpacity={0.4} />
          {STEPS.map((w, i) => {
            const y = CARD.y + 26 + i * CARD.row;
            const on = clamp(lit[i] * 3);
            const typed = clamp(code - i);
            const wordOp = 1 - clamp(typed * 4);
            return (
              <g key={i}>
                <rect x={CARD.x} y={y - 23} width={CARD.w - 28} height={46} rx={10} fill={RULE} fillOpacity={0.12 * on * wordOp}
                  stroke={on > 0.01 ? RULE : DIM} strokeOpacity={lerp(0.35, 0.9, on) * wordOp + 0.25 * (1 - wordOp)} strokeWidth={1.6} />
                <Txt x={CARD.x + 22} y={y + 1} size={28} anchor="start" color={on > 0.5 ? INK : DIM} weight={650} opacity={wordOp}>{w}</Txt>
                {typed > 0 && <CodeLine text={CODE[i]} x={CARD.x + 22} y={y + 1} u={typed} />}
              </g>
            );
          })}
          {caretOn > 0.01 && (() => {
            const row = Math.min(2, Math.floor(code));
            const u = clamp(code - row);
            const y = CARD.y + 26 + row * CARD.row;
            const x = code <= 0 ? CARD.x + 100 : CARD.x + 22 + Math.round(u * CODE[row].length) * 16.3 + 2;
            return <rect x={x} y={y - 15} width={3} height={30} fill={INK} opacity={caretOn} />;
          })()}
          <Txt x={CARD.x + CARD.w - 22} y={CARD.y + CARD.row * 3 + 26} size={22} anchor="end" color={DIM} weight={500} italic opacity={clamp(code * 3)}>an example</Txt>
          <Txt x={CARD.x - 14} y={CARD.y + CARD.row * 3 + 64} size={22} anchor="start" weight={600} opacity={s.get(S.lDef)}>
            <tspan fill={RULE} fontWeight={700}>L</tspan> = length of the plate; <tspan fill={RULE} fontWeight={700}>L/4</tspan> = a quarter of <tspan fill={RULE} fontWeight={700}>L</tspan>
          </Txt>
        </g>
      )}

      {/* names */}
      <Txt x={leftEdge[0] - 28} y={leftEdge[1] + 10} size={32} anchor="end" opacity={s.get(S.lFlange)}>flange</Txt>
      <Txt x={rightEdge[0] + 26} y={rightEdge[1] + 10} size={32} anchor="start" color="#d8e8f6" opacity={s.get(S.lMesh) * fIn}>a mesh</Txt>
      {lPair > 0.001 && (
        <g>
          <Txt x={aTop[0] - 40} y={aTop[1] - 40} size={32} opacity={lPair}>model A</Txt>
          <Txt x={bTop[0] - 40} y={bTop[1] - 40} size={32} opacity={lPair * Math.min(1, twinOp)}>model B</Txt>
          <path d={`M${pairL},${pairBot - 12}L${pairL},${pairBot}L${pairR},${pairBot}L${pairR},${pairBot - 12}`} fill="none" stroke={DIM}
            strokeWidth={1.6} strokeOpacity={0.7 * lPair} />
          <Txt x={(pairL + pairR) / 2} y={pairBot + 32} size={28} color={INK} opacity={lPair * (1 - afterTag)}>at rest</Txt>
          <Txt x={(pairL + pairR) / 2} y={pairBot + 32} size={28} color={INK} opacity={lPair * afterTag}>after the edit</Txt>
          <Txt x={pairR} y={pairBot + 32} size={22} anchor="end" color={DIM} weight={500} italic opacity={lPair}>a sketch</Txt>
        </g>
      )}

      {/* the question */}
      {(qA > 0.001 || qB > 0.001) && (
        <text x={640} y={74} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} fontSize={42} fontWeight={650} fill={INK}
          stroke="rgba(6,9,14,0.8)" strokeWidth={6} paintOrder="stroke">
          <tspan opacity={qA}>Understood it,</tspan>
          <tspan opacity={qB} dx={12}>or copied it?</tspan>
        </text>
      )}

      <PaperTag opacity={s.get(S.paper)} />
    </g>
  );
}

export const vizScene = () => scene;
