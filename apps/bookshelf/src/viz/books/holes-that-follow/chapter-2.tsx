// Holes That Follow, chapter 2: the flange as a recipe. Construction lines, seen from straight above, with a ruler L
// and holes at L/4; run, it becomes the solid part; change 40 to 64 and the holes land 16 mm from the middle; then two
// programs, side by side, build one and the same part at 40 mm.
import { interpolateRgb } from 'd3';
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
  Sweep,
  T,
  Txt,
  W,
  camera,
  clamp,
  dimension,
  lerp,
  pathD,
  ribsFor,
  ring,
  ruleHoles,
} from './cast';
import type { Pt, View } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'holes-that-follow-2';
type Frame = { cx: number; cy: number; s: number; el: number };
const HOME: Frame = { cx: 640, cy: 300, s: 12, el: PLAN };
const SOLID: Frame = { cx: 640, cy: 286, s: 14, el: ELEV };
const CODE_SIDE: Frame = { cx: 860, cy: 300, s: 8.6, el: PLAN };
const TITLE: Frame = { cx: 600, cy: 390, s: 11.5, el: ELEV };
const PAIR: Frame = { cx: 640, cy: 300, s: 9, el: PLAN };
const MERGED: Frame = { cx: 640, cy: 330, s: 11.5, el: PLAN };
const PAIR_DX = 310;
/** the recipe card at the left in line 2, as in chapter 1, and how far apart its rows light */
const CARD = { x: 64, y: 214, w: 230, row: 66 };
const STEPS = ['plate', 'hole', 'hole'];
const ROW_GAP = 0.38;
const NUMS: Pt = [1010, 112];
const BACK = -W / 2 - 3.5;
const FRONT = W / 2 + 3.5;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  const frame = tl.channel<Frame>('frame', HOME);
  const L = tl.channel('L', 40);
  const outline = tl.channel('outline', 0);
  const circles = tl.channel('circles', 0);
  const marks = tl.channel('marks', 0);
  const lines = tl.channel('lines', 1);
  const ruler = tl.channel('ruler', 0);
  const mm = tl.channel('mm', 0);
  const ghost = tl.channel('ghost', 0);
  const oldRings = tl.channel('oldRings', 0);
  const brk = tl.channel('brk', 0);
  const l16 = tl.channel('l16', 0);
  const sweep1 = tl.channel('sweep1', 0);
  const sweep2 = tl.channel('sweep2', 0);
  const sweep3 = tl.channel('sweep3', 0);
  const solid = tl.channel('solid', 0);
  const lCad = tl.channel('lCad', 0);
  const white = tl.channel('white', 0);
  const numPulse = tl.channel('numPulse', 0);
  const card = tl.channel('card', 0);
  const rows = tl.channel('rows', 0);
  const lNums = tl.channel('lNums', 0);
  const rulerGlow = tl.channel('rulerGlow', 0);
  const growPulse = tl.channel('growPulse', 0);
  const slidePulse = tl.channel('slidePulse', 0);
  const ruleGlow = tl.channel('ruleGlow', 0);
  const recipePulse = tl.channel('recipePulse', 0);
  const code = tl.channel('code', 0);
  const codeOp = tl.channel('codeOp', 0);
  const paper = tl.channel('paper', 0);
  const big = tl.channel('big', 0);
  const surveyTag = tl.channel('surveyTag', 0);
  const grade = tl.channel('grade', 0);
  const split = tl.channel('split', 0);
  const teal = tl.channel('teal', 0);
  const amber = tl.channel('amber', 0);
  const lRule = tl.channel('lRule', 0);
  const pairRulers = tl.channel('pairRulers', 0);
  const merge = tl.channel('merge', 0);
  const lSame = tl.channel('lSame', 0);
  const tag = tl.channel('tag', 0);
  const relabel = tl.channel('relabel', 0);

  // 0 · the plate outline and its ruler L; two round holes, each L/4 from the middle
  tl.tween(outline, 1, { at: voice.on(0, 'plate') - 0.1, dur: 1.1, ease: ease.draw });
  tl.tween(ruler, 1, { at: voice.on(0, 'plate') + 0.2, dur: 1.0, ease: ease.draw });
  tl.tween(circles, 1, { at: voice.on(0, 'round holes') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(marks, 1, { at: voice.on(0, 'round holes') + 0.3, dur: 0.8, ease: ease.draw });
  tl.tween(brk, 1, { at: voice.on(0, 'quarter') - 0.1, dur: 0.9, ease: ease.draw });

  // 1 · run it in CAD software: a sweep passes; out comes the solid plate, and the view tilts to show it
  // "that recipe": the drawing it makes brightens once
  tl.tween(recipePulse, 1, { at: voice.on(1, 'recipe') - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(recipePulse, 0, { at: voice.on(1, 'program') + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(sweep1, 1, { at: voice.on(1, 'Run') - 0.05, dur: 1.5, ease: ease.linear });
  tl.tween(lCad, 1, { at: voice.on(1, 'CAD'), dur: 0.5, ease: ease.enter });
  tl.tween(sweep2, 1, { at: voice.on(1, 'engineers') - 0.2, dur: 1.5, ease: ease.linear });
  const tOut = voice.on(1, 'out comes');
  tl.tween(solid, 1, { at: tOut - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(lines, 0, { at: tOut - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(frame, SOLID, { at: tOut + 0.25, dur: 1.3, ease: ease.move });
  tl.tween(lCad, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });

  // 2 · back to the drawing: steps and numbers
  const t2 = voice.at(2);
  tl.tween(frame, HOME, { at: t2 - 0.4, dur: 1.1, ease: ease.move });
  tl.tween(solid, 0, { at: t2 - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(lines, 1, { at: t2 + 0.6, dur: 0.4, ease: ease.enter });
  // on "steps" the recipe card from chapter 1 returns at the left; its rows light one by one, each with a leader to
  // what it makes (the outline, then each hole), which pulses white as its row lights
  const tSteps = voice.on(2, 'steps') - 0.1;
  tl.tween(card, 1, { at: tSteps - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(rows, 3, { at: tSteps, dur: 3 * ROW_GAP, ease: ease.linear });
  // on "numbers" the word sits at the right, with leaders to the ruler L and the two L/4 brackets, which pulse teal
  tl.tween(numPulse, 1, { at: voice.on(2, 'numbers') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lNums, 1, { at: voice.on(2, 'numbers'), dur: 0.45, ease: ease.enter });
  tl.tween(numPulse, 0, { at: voice.on(2, 'Change'), dur: 0.8, ease: ease.enter });

  // 3 · the length is a parameter: 40 mm becomes 64 mm, the plate grows and the holes slide out with it
  tl.tween(card, 0, { at: voice.at(3) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lNums, 0, { at: voice.at(3) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(rulerGlow, 1, { at: voice.on(3, 'length'), dur: 0.5, ease: ease.enter });
  // "the rest of the recipe depends on" it: the two L/4 brackets answer the ruler
  tl.tween(ruleGlow, 1, { at: voice.on(3, 'depends') - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(ruleGlow, 0, { at: voice.on(3, 'depends') + 0.7, dur: 0.6, ease: ease.enter });
  tl.set(mm, 1, voice.on(3, 'forty') - 0.05);
  const t64 = voice.on(3, 'sixty-four');
  tl.tween(L, 64, { at: t64 - 0.05, dur: 1.7, ease: ease.move });
  tl.tween(ghost, 1, { at: t64 + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(growPulse, 1, { at: voice.on(3, 'grows') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(growPulse, 0, { at: voice.on(3, 'grows') + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(slidePulse, 1, { at: voice.on(3, 'slide') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(oldRings, 1, { at: voice.on(3, 'slide') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(slidePulse, 0, { at: voice.on(3, 'slide') + 0.7, dur: 0.6, ease: ease.enter });
  tl.tween(rulerGlow, 0, { at: voice.end(3), dur: 0.6, ease: ease.enter });

  // 4 · the holes land where the rule puts them: 16 mm from the middle; the rule runs again at the new size
  tl.tween(l16, 1, { at: voice.on(4, 'sixteen') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ruleGlow, 1, { at: voice.on(4, 'rule#2') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(sweep3, 1, { at: voice.on(4, 'runs') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(solid, 1, { at: voice.on(4, 'runs') + 0.2, dur: 1.0, ease: ease.enter });
  tl.tween(ruleGlow, 0, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 0, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(oldRings, 0, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.enter });

  // 5 · a few lines of Python, and the plate beside them redraws as each lands
  const t5 = voice.at(5);
  tl.tween(frame, CODE_SIDE, { at: t5, dur: 1.3, ease: ease.move });
  tl.tween(codeOp, 1, { at: voice.on(5, 'Python') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(code, 4, { at: voice.on(5, 'Python') - 0.1, dur: 2.6, ease: ease.linear });

  // 6 · the survey names it "3D coding"; a grade with nothing on it yet rises at the side
  const t6 = voice.at(6);
  // the code card and its labels leave as line 5 ends; the flange then settles below the title before "survey" is
  // said, so the tag lands clear of it
  const tOff = Math.min(t6 - 0.2, voice.end(5) + 0.05);
  tl.tween(codeOp, 0, { at: tOff, dur: 0.4, ease: ease.enter });
  tl.tween(ruler, 0, { at: tOff, dur: 0.4, ease: ease.enter });
  tl.tween(brk, 0, { at: tOff, dur: 0.4, ease: ease.enter });
  tl.tween(l16, 0, { at: tOff, dur: 0.4, ease: ease.enter });
  tl.tween(lines, 0, { at: tOff, dur: 0.4, ease: ease.enter });
  tl.tween(frame, TITLE, { at: tOff + 0.25, dur: 1.0, ease: ease.move });
  tl.tween(L, 40, { at: t6, dur: 1.4, ease: ease.move });
  tl.tween(paper, 1, { at: voice.on(6, '3D') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(surveyTag, 1, { at: voice.on(6, 'survey') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(big, 1, { at: voice.on(6, '3D') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(grade, 1, { at: voice.on(6, 'grade') - 0.1, dur: 0.8, ease: ease.move });

  // 7 · two programs, side by side: the rule (teal, L/4) and a fixed distance (amber, 10 mm, locked)
  const t7 = voice.at(7);
  tl.tween(big, 0, { at: t7 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(surveyTag, 0, { at: t7 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(grade, 0, { at: t7 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(paper, 0, { at: t7 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(frame, PAIR, { at: t7, dur: 1.1, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(7, 'two') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(teal, 1, { at: voice.on(7, 'One') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(lRule, 1, { at: voice.on(7, 'rule') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(amber, 1, { at: voice.on(7, 'fixed') - 0.1, dur: 1.0, ease: ease.draw });

  // 8 · at 40 mm both build the same part: the two plates slide together and become one
  tl.tween(pairRulers, 1, { at: voice.on(8, 'forty') - 0.1, dur: 0.6, ease: ease.draw });
  // what a quarter of 40 comes to, beside the fixed program's 10 mm
  tl.tween(relabel, 1, { at: voice.on(8, 'forty') - 0.05, dur: 0.5, ease: ease.enter });
  const tSame = voice.on(8, 'same part');
  tl.tween(merge, 1, { at: tSame - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(frame, MERGED, { at: tSame - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(lSame, 1, { at: tSame + 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(tag, 1, { at: voice.on(8, 'which') - 0.1, dur: 0.8, ease: ease.pop });

  return {
    tl, D, life, frame, L, outline, circles, marks, lines, ruler, mm, ghost, oldRings, brk, l16, sweep1, sweep2, sweep3,
    solid, lCad, white, numPulse, card, rows, tSteps, lNums, rulerGlow, growPulse, slidePulse, ruleGlow, recipePulse, code, codeOp, paper, big, surveyTag,
    grade, split, teal, amber, lRule, pairRulers, merge, lSame, tag, relabel,
  };
}
const scene = buildScene();

const CODE = ['L = 64', 'plate(L)', 'hole(at = -L/4)', 'hole(at = +L/4)'];
const toWhite = interpolateRgb(RULE, '#f4f8fb');

function Lock({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <path d="M-6,-3 L-6,-8 A6,6 0 0 1 6,-8 L6,-3" fill="none" stroke={color} strokeWidth={2.6} />
      <rect x={-9} y={-4} width={18} height={14} rx={3} fill={color} />
    </g>
  );
}

/** A grade waiting to be given: a scale of five empty steps that rise one after another. */
function Grade({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.001) return null;
  const bw = 28;
  const gap = 10;
  const x0 = x - (5 * bw + 4 * gap) / 2;
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => {
        const k = clamp(u * 6 - i);
        const h = (36 + i * 34) * k;
        if (h < 1) return null;
        return (
          <rect key={i} x={x0 + i * (bw + gap)} y={y - h} width={bw} height={h} rx={5} fill="#ffffff" fillOpacity={0.05}
            stroke={INK} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="6 5" />
        );
      })}
      <path d={`M${x0 - 8},${y + 2}L${x0 + 5 * bw + 4 * gap + 8},${y + 2}`} stroke={INK} strokeOpacity={0.5 * clamp(u * 3)} strokeWidth={2} />
      <Txt x={x} y={y + 34} size={30} weight={650} opacity={clamp(u * 2 - 0.6)}>grade</Txt>
      <Txt x={x0 - 4} y={y - 150} size={48} weight={750} opacity={clamp(u * 2 - 1)}>?</Txt>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life) * S.D;
  const fr = s.get(S.frame);
  // a slow drift while tilted; none from overhead, so construction lines stay square
  const yaw = (0.035 * Math.sin(t * 0.19 + 0.8) - 0.01) * clamp((PLAN - fr.el) / (PLAN - ELEV));
  const L = s.get(S.L);
  const holes = ruleHoles(L);
  const ribs = ribsFor(L);
  const solid = s.get(S.solid);
  const lines = s.get(S.lines);

  // one part, or (from line 7) two side by side that come back together
  const split = s.get(S.split);
  const merge = s.get(S.merge);
  const apart = split * (1 - merge);
  const view: View = { cx: fr.cx, cy: fr.cy, s: fr.s, yaw, elev: fr.el };
  const vL: View = { ...view, cx: fr.cx - PAIR_DX * apart };
  const vR: View = { ...view, cx: fr.cx + PAIR_DX * apart };
  const cam = camera(view);
  const paired = split > 0.001;

  const white = s.get(S.white);
  const draftColor = toWhite(white);
  const glowDraft = Math.max(white, 0.7 * s.get(S.growPulse), 0.6 * s.get(S.slidePulse), 0.6 * s.get(S.recipePulse));
  const code = s.get(S.code);
  const codePulse = (i: number) => {
    const r = code - (i + 0.6);
    return r > 0 && r < 1 ? Math.sin(r * Math.PI) : 0;
  };

  // the L/4 brackets behind the plate, and (from line 4) what L/4 comes to: 16 mm
  const numPulse = s.get(S.numPulse);
  const ruleGlow = s.get(S.ruleGlow);
  const brk = s.get(S.brk) * lines;
  const brkLabels = holes.map((hx) => {
    const d = dimension(view, 0, hx, BACK);
    return [d.mid[0], d.mid[1] - 26] as Pt;
  });
  const l16 = s.get(S.l16);

  // the ruler's label: L, then the length in mm
  const mm = s.get(S.mm);
  const rulerLabel = mm > 0.5 ? `${Math.round(L)} mm` : 'L';
  const rulerGlow = Math.max(s.get(S.rulerGlow), numPulse);

  // the holes' old places, as faint rings
  const oldRings = s.get(S.oldRings);
  const oldRing = (hx: number) => pathD(ring(hx, T, R, 48).map((p) => cam.P(p)));
  const oldLabel = cam.P([10, R + 3.2, T]);

  const leftEdge = cam.P([-L / 2, 0, 3]);

  // the recipe card (line 2): row i lights at tSteps + i·ROW_GAP, and what it makes pulses white for a moment
  const cardOp = s.get(S.card);
  const rowsK = s.get(S.rows);
  const pulseOf = (i: number) => {
    const u = (t - (S.tSteps + i * ROW_GAP)) / 0.9;
    return u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI);
  };
  const rowY = (i: number) => CARD.y + 26 + i * CARD.row;
  const rowEnd = CARD.x + CARD.w - 22;
  // leaders: to the outline's left edge, then to each hole's lower rim, curving below what lies between
  const targets: Pt[] = [
    cam.P([-L / 2, -W / 2 + 6, T]),
    cam.P([holes[0] - R * 0.75, R * 0.66, T]),
    cam.P([holes[1] - R * 0.7, R * 0.72, T]),
  ];
  const leader = (i: number) => {
    const a: Pt = [rowEnd + 6, rowY(i)];
    const b = targets[i];
    if (i === 0) return `M${a[0]},${a[1]}L${b[0]},${b[1]}`;
    const dip = i === 2 ? 70 : 24;
    return `M${a[0]},${a[1]}C${lerp(a[0], b[0], 0.45)},${Math.max(a[1], b[1]) + dip} ${lerp(a[0], b[0], 0.8)},${b[1] + dip * 0.6} ${b[0]},${b[1]}`;
  };
  // "numbers": leaders to the right L/4 bracket, over the top to the left one, and down to the ruler's L
  const lNums = s.get(S.lNums);
  const bR = dimension(view, 0, holes[1], BACK);
  const bL = dimension(view, 0, holes[0], BACK);
  const rulerEnd = cam.P([L / 2 - 1, W / 2 + 5, 0]);
  const numLeaders = [
    `M${NUMS[0] - 76},${NUMS[1] + 2}L${bR.b[0] + 10},${bR.b[1]}`,
    `M${NUMS[0] - 76},${NUMS[1] - 8}C${NUMS[0] - 200},${NUMS[1] - 62} ${bL.b[0] - 24},${NUMS[1] - 62} ${bL.b[0]},${bL.b[1] - 14}`,
    `M${NUMS[0] - 10},${NUMS[1] + 24}L${rulerEnd[0] + 10},${rulerEnd[1] - 14}`,
  ];
  const codeOp = s.get(S.codeOp);
  const tagK = s.get(S.tag);
  const big = s.get(S.big);

  // the two programs
  const teal = s.get(S.teal);
  const amber = s.get(S.amber);
  const relabel = s.get(S.relabel);
  const tagsOp = 1 - clamp(merge * 2.5);
  const lPos = camera(vL).P([-L / 2, -W / 2, T]);
  const rPos = camera(vR).P([-L / 2, -W / 2, T]);
  const pairRulers = s.get(S.pairRulers);
  const mergedTop = cam.P([L / 2, -W / 2, T]);

  return (
    <g>
      <defs>
        <FlangeDefs id={ID} />
      </defs>
      <Pool id={ID} x={fr.cx} y={fr.cy + 40} rx={(L * fr.s) * (1 + 0.9 * apart)} ry={250 * (fr.s / 14)} />

      {!paired && <Flange id={ID} view={view} L={L} holes={holes} ribs={ribs} opacity={solid} />}
      {paired && (
        <>
          <Flange id={ID} view={vL} L={40} holes={ruleHoles(40)} ribs={ribsFor(40)} />
          {apart > 0.002 && <Flange id={ID} view={vR} L={40} holes={ruleHoles(40)} ribs={ribsFor(40)} />}
        </>
      )}
      <Sweep id={ID} view={view} L={L} u={s.get(S.sweep1)} />
      <Sweep id={ID} view={view} L={L} u={s.get(S.sweep2)} />
      <Sweep id={ID} view={view} L={L} u={s.get(S.sweep3)} />

      {/* the recipe as construction lines */}
      {!paired && (
        <Draft view={view} L={L} holes={holes} color={draftColor} outline={s.get(S.outline)} circles={s.get(S.circles)} marks={s.get(S.marks)}
          opacity={lines * (1 - 0.3 * solid)} glow={Math.max(glowDraft, codePulse(1), codePulse(2), codePulse(3))} width={2.2} />
      )}
      {oldRings * (1 - solid) > 0.001 && (
        <g opacity={oldRings * (1 - solid)}>
          {[-10, 10].map((hx) => <path key={hx} d={oldRing(hx)} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="5 6" />)}
          <Txt x={oldLabel[0]} y={oldLabel[1]} size={22} color={INK} weight={600}>at 40 mm</Txt>
        </g>
      )}
      {!paired && holes.map((hx, i) => (
        <Dim key={i} view={view} xa={0} xb={hx} y={BACK} color={RULE} u={brk} width={2.2 + 1.5 * ruleGlow} />
      ))}
      {!paired && brk > 0.5 &&
        brkLabels.map((q, i) => (
          <g key={i}>
            <Txt x={q[0]} y={q[1]} size={32 + 6 * Math.max(numPulse, ruleGlow)} color={RULE} weight={700} opacity={clamp((brk - 0.5) * 2)}>
              L/4
            </Txt>
            <Txt x={q[0]} y={q[1] - 38} size={30} color={INK} weight={700} opacity={l16 * clamp((brk - 0.5) * 2)}>16 mm</Txt>
          </g>
        ))}

      {/* the ruler */}
      {!paired && (
        <Ruler view={view} L={L} u={s.get(S.ruler)} opacity={Math.min(1, s.get(S.ruler) * 3) * lines} label={rulerLabel}
          labelSize={mm > 0.5 ? 32 : 36} color={rulerGlow > 0.3 ? RULE : undefined} ghostL={40} ghostLabel="40 mm" ghostOpacity={s.get(S.ghost)} />
      )}

      {/* names */}
      <Txt x={leftEdge[0] - 30} y={leftEdge[1] - 60} size={30} anchor="end" color={DIM} opacity={s.get(S.lCad)}>CAD software</Txt>

      {/* what each step of the recipe makes, pulsing white as its row lights */}
      {!paired && cardOp > 0.001 && (
        <g>
          <Draft view={view} L={L} holes={holes} color="#f4f8fb" outline={1} circles={0} marks={0} opacity={pulseOf(0) * lines} glow={1} width={2.6} />
          <Draft view={view} L={L} holes={holes} color="#f4f8fb" outline={0} circleEach={[1, 0]} marks={0} opacity={pulseOf(1) * lines} glow={1} width={2.6} />
          <Draft view={view} L={L} holes={holes} color="#f4f8fb" outline={0} circleEach={[0, 1]} marks={0} opacity={pulseOf(2) * lines} glow={1} width={2.6} />
        </g>
      )}

      {/* the recipe card: steps */}
      {cardOp > 0.001 && (
        <g opacity={cardOp}>
          <Txt x={CARD.x + 6} y={CARD.y - 34} size={32} anchor="start" color={RULE} weight={700}>recipe</Txt>
          <rect x={CARD.x - 14} y={CARD.y - 8} width={CARD.w} height={CARD.row * 3 + 4} rx={16} fill="#0b1118" fillOpacity={0.7} stroke={DIM} strokeOpacity={0.4} />
          {STEPS.map((w, i) => {
            const on = clamp((rowsK - i) * 3);
            const y = rowY(i);
            return (
              <g key={i}>
                <rect x={CARD.x} y={y - 23} width={CARD.w - 28} height={46} rx={10} fill={RULE} fillOpacity={0.12 * on}
                  stroke={on > 0.01 ? RULE : DIM} strokeOpacity={lerp(0.35, 0.9, on)} strokeWidth={1.6} />
                <Txt x={CARD.x + 22} y={y + 1} size={28} anchor="start" color={on > 0.5 ? INK : DIM} weight={650}>{w}</Txt>
                {on > 0.01 && (
                  <g opacity={on}>
                    <path d={leader(i)} fill="none" stroke="#f4f8fb" strokeOpacity={0.75} strokeWidth={1.6} />
                    <circle cx={targets[i][0]} cy={targets[i][1]} r={3.5} fill="#f4f8fb" />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* the numbers inside the steps */}
      {lNums > 0.001 && (
        <g opacity={lNums}>
          <Txt x={NUMS[0]} y={NUMS[1]} size={32} color={RULE} weight={700}>numbers</Txt>
          {numLeaders.map((d, i) => <path key={i} d={d} fill="none" stroke={RULE} strokeOpacity={0.8} strokeWidth={1.6} />)}
        </g>
      )}

      {/* the Python, in the corner */}
      {codeOp > 0.001 && (
        <g opacity={codeOp}>
          <Txt x={70} y={160} size={30} anchor="start">Python</Txt>
          <rect x={56} y={188} width={390} height={196} rx={14} fill="#0b1118" fillOpacity={0.65} stroke={DIM} strokeOpacity={0.45} />
          {CODE.map((line, i) => {
            const u = clamp(code - i);
            if (u <= 0) return null;
            const shown = line.slice(0, Math.round(u * line.length));
            const parts = shown.split(/(L\/4|L)/);
            return (
              <text key={i} x={80} y={226 + i * 42} fontFamily={MONO} fontSize={25} fill={INK} dominantBaseline="middle">
                {parts.map((p, j) => (
                  <tspan key={j} fill={p === 'L' || p === 'L/4' ? RULE : INK} fontWeight={p === 'L' || p === 'L/4' ? 700 : 400}>{p}</tspan>
                ))}
                {u < 1 && <tspan fill={INK}>▍</tspan>}
              </text>
            );
          })}
          <Txt x={70} y={412} size={22} anchor="start" color={DIM} weight={500} italic>a sketch in CadQuery's style</Txt>
        </g>
      )}

      {/* 3D coding: the survey's name for it */}
      <Txt x={600} y={124} size={84} weight={750} opacity={big}>3D coding</Txt>
      <Txt x={600} y={186} size={26} color={DIM} weight={600} opacity={s.get(S.surveyTag)}>a survey</Txt>
      <Grade x={1110} y={470} u={s.get(S.grade)} />

      {/* the two programs, each on its own plate; once merged, the teal is dashed over the amber so both show */}
      {paired && amber > 0.001 && (
        <g>
          <Draft view={vR} L={40} holes={ruleHoles(40)} color={FIXED} width={2.4} outline={amber} circles={amber} marks={amber} />
          {ruleHoles(40).map((hx, i) => (
            <Dim key={i} view={vR} xa={0} xb={hx} y={BACK} color={FIXED} width={2.4} u={amber} opacity={tagsOp} />
          ))}
          {ruleHoles(40).map((hx, i) => {
            const d = dimension(vR, 0, hx, BACK);
            const k = clamp(amber * 2 - 1) * tagsOp;
            return (
              <g key={i} opacity={k}>
                <Txt x={d.mid[0]} y={d.mid[1] - 26} size={26} color={FIXED} weight={700}>10 mm</Txt>
                <Lock x={d.mid[0]} y={d.mid[1] - 64} color={FIXED} />
              </g>
            );
          })}
        </g>
      )}
      {paired && teal > 0.001 && (
        <g>
          <Draft view={vL} L={40} holes={ruleHoles(40)} color={RULE} width={2.4} outline={teal} circles={teal} marks={teal}
            pattern={merge > 0.98 ? '12 12' : undefined} />
          {ruleHoles(40).map((hx, i) => (
            <Dim key={i} view={vL} xa={0} xb={hx} y={BACK} color={RULE} width={2.4} u={teal} opacity={tagsOp} />
          ))}
          {ruleHoles(40).map((hx, i) => {
            const d = dimension(vL, 0, hx, BACK);
            const k = clamp(teal * 2 - 1) * tagsOp;
            // at 40 mm the right bracket reads what a quarter of 40 is; the left one's bare L/4 steps aside for it
            return (
              <g key={i}>
                <Txt x={d.mid[0]} y={d.mid[1] - 26} size={30} color={RULE} weight={700} opacity={k * (1 - relabel)}>L/4</Txt>
                {i === 1 && <Txt x={d.mid[0]} y={d.mid[1] - 26} size={26} color={RULE} weight={700} opacity={k * relabel}>L/4 = 10 mm</Txt>}
              </g>
            );
          })}
        </g>
      )}
      {paired && (
        <>
          <Txt x={lPos[0] - 16} y={lPos[1] + 20} size={32} anchor="end" color={RULE} weight={700} opacity={s.get(S.lRule)}>rule</Txt>
          <Txt x={(apart > 0.05 ? rPos[0] : lPos[0]) - 16} y={(apart > 0.05 ? rPos[1] + 20 : lPos[1] + 62)} size={32} anchor="end" color={FIXED} weight={700}
            opacity={clamp(amber * 2) * (merge < 0.001 ? 1 : apart > 0.05 ? tagsOp : clamp((merge - 0.95) * 20))}>fixed</Txt>
          {pairRulers > 0.001 && (
            <>
              <Ruler view={vL} L={40} u={pairRulers} label="40 mm" labelSize={30} opacity={Math.min(1, pairRulers * 3)} />
              {apart > 0.01 && <Ruler view={vR} L={40} u={pairRulers} label="40 mm" labelSize={30} opacity={Math.min(1, pairRulers * 3) * tagsOp} />}
            </>
          )}
        </>
      )}

      {/* the same part, and a question with no answer */}
      <Txt x={640} y={96} size={46} weight={750} opacity={s.get(S.lSame)}>Same part at 40 mm</Txt>
      {tagK > 0.001 && (
        <g opacity={clamp(tagK * 2)} transform={`translate(${mergedTop[0] + 96},${mergedTop[1] + 30}) rotate(${(1 - tagK) * 25 + 6})`}>
          <path d="M-50,-40 L-28,-14" stroke={DIM} strokeWidth={1.6} />
          <path d="M-36,-14 L76,-14 L92,8 L92,70 L-36,70 Z" fill="#1a2530" stroke={INK} strokeWidth={2} />
          <circle cx={-22} cy={2} r={4} fill={INK} />
          <text x={30} y={16} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} fontSize={26} fontWeight={700} fill={INK}>which</text>
          <text x={30} y={48} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} fontSize={26} fontWeight={700} fill={INK}>one?</text>
        </g>
      )}

      <PaperTag opacity={s.get(S.paper)} />
    </g>
  );
}

export const vizScene = () => scene;
