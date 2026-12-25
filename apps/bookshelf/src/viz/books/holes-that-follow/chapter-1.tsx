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
const SMALL: Frame = { cx: 640, cy: 310, s: 9.5, el: PLAN };
const SPREAD = 400;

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
  const rock = tl.channel('rock', 0);
  const stack = tl.channel('stack', 0);
  const copy = tl.channel('copy', 0);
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
  const setsOp = tl.channel('setsOp', 0);
  const setNames = tl.channel('setNames', 0);
  const endRuler = tl.channel('endRuler', 0);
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
  //     one side with a gap on the other; a copy at rest slides in and looks the same as the mesh did
  tl.tween(boltOp, 1, { at: voice.on(3, 'bolt') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bolt, 1, { at: voice.on(3, 'bolt') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(lBolt, 1, { at: voice.on(3, 'bolt') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(rock, 1, { at: voice.on(3, 'rock') - 0.1, dur: 1.6, ease: ease.linear });
  const tSame = voice.on(3, 'virtually');
  tl.tween(boltOp, 0, { at: tSame - 0.25, dur: 0.4, ease: ease.enter });
  tl.tween(lBolt, 0, { at: tSame - 0.25, dur: 0.4, ease: ease.enter });
  tl.tween(lLen, 0, { at: tSame - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(ruler, 0, { at: tSame - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(lMesh, 0, { at: tSame - 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(stack, 1, { at: tSame - 0.15, dur: 1.1, ease: ease.move });
  tl.tween(copy, 1, { at: tSame, dur: 1.2, ease: ease.move });
  tl.tween(lPair, 1, { at: tSame + 0.7, dur: 0.6, ease: ease.enter });

  // 4 · back to one mesh at rest; one end swings up like a door, and the skin rips open at the hinge
  const t4 = voice.at(4);
  tl.tween(lPair, 0, { at: t4 - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(copy, 2, { at: t4 - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(stack, 0, { at: t4, dur: 1.2, ease: ease.move });
  tl.tween(xs, 1, { at: t4, dur: 1.2, ease: ease.move });
  tl.tween(rimBad, 0, { at: t4, dur: 0.8, ease: ease.enter });
  tl.tween(door, 0.75, { at: voice.on(4, 'Swing') - 0.05, dur: 1.4, ease: ease.move });
  const tTear = voice.on(4, 'tears');
  tl.tween(gap, GAP, { at: tTear - 0.25, dur: 0.55, ease: ease.pop });
  tl.tween(tear, 1, { at: tTear - 0.25, dur: 1.3, ease: ease.linear });
  tl.tween(lTear, 1, { at: tTear, dur: 0.4, ease: ease.enter });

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
  tl.tween(code, 3, { at: voice.on(6, 'code') - 0.1, dur: 2.1, ease: ease.linear });
  tl.tween(caret, 0, { at: voice.on(6, 'code') + 2.2, dur: 0.3, ease: ease.enter });

  // 7 · the question: on "understood" the lines glow; on "copy" they flicker out to a bare silhouette
  const t7 = voice.at(7);
  tl.tween(card, 0, { at: t7, dur: 0.6, ease: ease.enter });
  tl.tween(frame, CENTER, { at: t7 + 0.1, dur: 1.3, ease: ease.move });
  tl.tween(steady, 1, { at: voice.on(7, 'understood') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(qA, 1, { at: voice.on(7, 'understood'), dur: 0.5, ease: ease.enter });
  tl.tween(flick, 1, { at: voice.on(7, 'copy') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(sil, 1, { at: voice.on(7, 'copy') + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(qB, 1, { at: voice.on(7, 'copy'), dur: 0.5, ease: ease.enter });

  // 8 · the silhouette alone; one recipe slides out to the left, an unlike one to the right; both fit it
  tl.tween(frame, SMALL, { at: voice.on(8, 'harder') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(setsOp, 1, { at: voice.on(8, 'sounds') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(setNames, 1, { at: voice.on(8, 'sounds') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(tealOut, 1, { at: voice.on(8, 'sounds') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(amberOut, 1, { at: voice.on(8, 'same') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(setNames, 0, { at: voice.on(8, 'different') - 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(tealOut, 0, { at: voice.on(8, 'different') - 0.1, dur: 0.75, ease: ease.move });
  tl.tween(amberOut, 0, { at: voice.on(8, 'different') - 0.1, dur: 0.75, ease: ease.move });
  // then a ruler, and its end starts to move
  tl.tween(endRuler, 1, { at: voice.on(8, 'programs') - 0.1, dur: 0.5, ease: ease.draw });
  tl.tween(endStretch, 1, { at: voice.on(8, 'programs') + 0.45, dur: 0.55, ease: ease.enter });

  return {
    tl, D, life, frame, paper, fIn, skin, wave, waveAmt, glow, rimW, reach, reachOp, ruler, xs, rimBad, bolt, boltOp, rock, stack,
    copy, door, gap, tear, lift, solid, dOutline, dLeft, dRight, card, code, caret, steady, flick, sil, qA, qB, tealOut,
    amberOut, setsOp, setNames, endRuler, endStretch, lFlange, lMesh, lLen, lBolt, lPair, lTear,
  };
}
const scene = buildScene();

/** The recipe's three steps, and the line of code each becomes. */
const STEPS = ['plate', 'hole', 'hole'];
const CODE = ['plate(L)', 'hole(-L/4)', 'hole(L/4)'];
const CARD = { x: 70, y: 196, w: 330, row: 66 };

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
  const stack = s.get(S.stack);
  const copyP = s.get(S.copy);
  const xs = s.get(S.xs);
  const doorA = s.get(S.door);
  const gapMm = s.get(S.gap);
  const tear = s.get(S.tear);
  const hinge = doorA > 0.001 || gapMm > 0.001 ? { x0: HINGE, a: doorA, gap: gapMm } : null;

  // the main part: at home, or (while two are compared) small at the top
  const main: View = {
    cx: fr.cx,
    cy: lerp(fr.cy, 190, stack),
    s: lerp(fr.s, 9.4, stack),
    yaw,
    elev: fr.el,
  };
  const cam = camera(main);
  const fIn = s.get(S.fIn);
  const solid = s.get(S.solid);
  const lift = s.get(S.lift);
  const skinOp = s.get(S.skin) + 0.35 * s.get(S.glow);

  // the copy at rest, sliding in from the left and later away to the right
  const copyX = copyP <= 1 ? lerp(-520, 0, copyP) : lerp(0, 620, copyP - 1);
  const copyOp = copyP <= 1 ? clamp(copyP * 1.6) : clamp(2 - copyP) ** 1.5;
  const copyView: View = { cx: 640 + copyX, cy: 424, s: 9.4, yaw, elev: ELEV };

  // dotted lines that reach from each hole toward the plate's ends and find nothing to hold
  const reach = s.get(S.reach);
  const reachOp = s.get(S.reachOp);
  const reachPaths = HOLES.map((hx) => {
    const dir = Math.sign(hx);
    const a = cam.P([(hx + dir * 4) * xs, 0, T]);
    const b = cam.P([(hx + dir * (4 + 5.2 * reach)) * xs, 0, T]);
    return { a, b };
  });

  // the bolt lowered into the middle of the right oval; rocking, it leans about 8° each way, and its foot slides across
  // the oval's slack so the shank touches the rim on the side it leans to and leaves a gap on the other
  const bolt = s.get(S.bolt);
  const rockP = s.get(S.rock);
  const holeMid = cam.P([HOLES[1] * xs, 0, T]);
  const boltTilt = rockP > 0 && rockP < 1 ? -8 * Math.sin(rockP * Math.PI * 4) : 0;
  const slack = Math.max(0, (R * xs - 3.1) * main.s);
  const hole: [number, number] = [holeMid[0] + (boltTilt / 8) * slack, holeMid[1]];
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
  const setsOp = s.get(S.setsOp);
  const tOut = s.get(S.tealOut);
  const aOut = s.get(S.amberOut);
  const tealV: View = { ...main, cx: main.cx - SPREAD * tOut };
  const amberV: View = { ...main, cx: main.cx + SPREAD * aOut };
  const setNames = s.get(S.setNames);
  const tealBase = camera(tealV).P([0, W / 2, 0]);
  const amberBase = camera(amberV).P([0, W / 2, 0]);
  const endR = s.get(S.endRuler);
  const endX = s.get(S.endStretch);

  // labels follow the part
  const leftEdge = cam.P([(-L0 / 2) * xs, 0, T]);
  const rightEdge = cam.P([(L0 / 2) * xs, 0, T]);
  const copyLeft = camera(copyView).P([-L0 / 2, 0, T]);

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

      {/* the copy, at rest */}
      {copyOp > 0.001 && (
        <Flange id={ID} view={copyView} L={L0} holes={HOLES} ribs={RIBS} opacity={copyOp * 0.92} />
      )}

      {/* the part itself */}
      <Flange id={ID} view={main} L={L0} holes={HOLES} ribs={RIBS} xs={xs} hinge={hinge}
        opacity={fIn * solid} rim={s.get(S.rimBad)} rimColor={BAD} />
      <Skin view={main} xs={xs} hinge={hinge} tearX={tear > 0 ? HINGE : undefined} opacity={skinOp * fIn} wave={s.get(S.wave)} waveAmt={s.get(S.waveAmt)}
        rim={s.get(S.rimW)} rimColor={INK} lift={lift} tear={tear} />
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
      <Txt x={holeMid[0] + 96} y={holeMid[1] + 60} size={30} anchor="start" opacity={s.get(S.lBolt)}>bolt</Txt>
      <Txt x={holeMid[0] + 96} y={holeMid[1] + 92} size={22} anchor="start" color={DIM} weight={500} italic opacity={s.get(S.lBolt)}>a sketch</Txt>

      {/* the silhouette and the recipes over it */}
      {silOp > 0.001 && <path d={silPts(main)} fillRule="evenodd" fill="#6f8294" opacity={silOp} />}
      {silOp > 0.001 && <path d={silPts(main)} fillRule="evenodd" fill="none" stroke="#c4d2de" strokeOpacity={0.5 * silOp} strokeWidth={1.2} />}
      <Draft view={main} L={L0} holes={HOLES} color={RULE} outline={lit[0] * redraw(0)} circleEach={[lit[1] * redraw(1), lit[2] * redraw(2)]}
        marks={lit[0]} opacity={draftOp} glow={Math.max(steady, typing ? 0.6 : 0)} width={2.4} />
      {setsOp > 0.001 && (
        <g opacity={setsOp}>
          {aOut <= 0.001 && tOut <= 0.001 && silOp > 0.5 && endR > 0 && (
            <g>
              <Draft view={main} L={L0} holes={HOLES} color={FIXED} width={2.4} />
              <Draft view={main} L={L0} holes={HOLES} color={RULE} width={2.4} pattern="11 11" />
              {HOLES.map((hx, i) => (
                <g key={'m' + i}>
                  <Dim view={main} xa={0} xb={hx} y={-W / 2 - 3.5} color={RULE} width={2.6} />
                  <Dim view={main} xa={Math.sign(hx) * (L0 / 2)} xb={hx} y={W / 2 + 3.5} color={FIXED} width={2.6} />
                </g>
              ))}
            </g>
          )}
          {aOut > 0.001 && (
            <g>
              <Draft view={amberV} L={L0} holes={HOLES} color={FIXED} width={2.2} opacity={clamp(aOut * 4)} />
              {HOLES.map((hx, i) => (
                <Dim key={'a' + i} view={amberV} xa={Math.sign(hx) * (L0 / 2)} xb={hx} y={W / 2 + 3.5} color={FIXED} width={2.6} opacity={clamp(aOut * 4)} />
              ))}
            </g>
          )}
          {tOut > 0.001 && (
            <g>
              <Draft view={tealV} L={L0} holes={HOLES} color={RULE} width={2.2} opacity={clamp(tOut * 4)} />
              {HOLES.map((hx, i) => (
                <Dim key={'t' + i} view={tealV} xa={0} xb={hx} y={-W / 2 - 3.5} color={RULE} width={2.6} opacity={clamp(tOut * 4)} />
              ))}
            </g>
          )}
          <Txt x={tealBase[0]} y={tealBase[1] + 72} size={30} color={RULE} weight={650} opacity={setNames * clamp(tOut * 3)}>one program</Txt>
          <Txt x={amberBase[0]} y={amberBase[1] + 72} size={30} color={FIXED} weight={650} opacity={setNames * clamp(aOut * 3)}>another program</Txt>
        </g>
      )}
      {/* the ruler arrives last, and its end starts to move */}
      <Ruler view={main} L={L0 + 7 * endX} u={endR} opacity={Math.min(1, endR * 3)} />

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
        </g>
      )}

      {/* names */}
      <Txt x={leftEdge[0] - 28} y={leftEdge[1] + 10} size={32} anchor="end" opacity={s.get(S.lFlange)}>flange</Txt>
      <Txt x={rightEdge[0] + 26} y={rightEdge[1] + 10} size={32} anchor="start" color="#d8e8f6" opacity={s.get(S.lMesh) * fIn}>a mesh</Txt>
      <Txt x={leftEdge[0] - 26} y={leftEdge[1] + 6} size={30} anchor="end" opacity={s.get(S.lPair) * stack}>edited</Txt>
      <Txt x={copyLeft[0] - 26} y={copyLeft[1] + 6} size={30} anchor="end" color={DIM} opacity={s.get(S.lPair) * Math.min(1, copyOp)}>at rest</Txt>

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
