// The Room Around the Model, chapter 4: a column of 100 dots keeps the score, then shows where harnesses stop helping.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  BAD,
  BIG,
  BLUE,
  Card,
  Cube,
  DIM,
  FONT,
  GEM,
  GEMINI,
  GOOD,
  INKD,
  KeysFace,
  Lattice,
  MUTED,
  MiniCard,
  T,
  TESTS,
  TEST_NAMES,
  bump,
  clamp,
  f2,
  lerp,
  mix,
  project,
  smooth,
} from './cast';
import type { View } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const ID = 'the-room-around-the-model-4';
const CREAM = '#f2efe6';
const HUMAN = '#f8fafc';

// ── the column: 100 dots, five across, filled from the bottom ───────────────
const COL = { x: 400, top: 82, gap: 21, r: 7.5 };
const COL_BOTTOM = COL.top + 20 * COL.gap;
/** stage y of a score out of 100 */
const levelY = (v: number) => COL_BOTTOM - (v / 100) * 20 * COL.gap;
const dotXY = (i: number) => ({
  x: COL.x + ((i % 5) - 2) * COL.gap,
  y: COL_BOTTOM - Math.floor(i / 5) * COL.gap - COL.gap / 2,
});

// the cube's home beside the column, and where it goes at the end
const HOME = { x: 600, y: 430, s: 56 };
const FINAL = { x: 850, y: 318, s: 116 };

// the 57 builds: a sketch whose only facts are the paper's (all above 48.8, best 91.2, mean 76.3)
const BUILDS = (() => {
  const r = mulberry32(57);
  const v = Array.from({ length: 57 }, () => {
    const g = (r() + r() + r() - 1.5) * 2; // roughly bell-shaped, −3..3
    return clamp(76 + g * 7, 53, 90);
  });
  v[0] = 91.2;
  const rest = v.slice(1);
  const want = (76.3 * 57 - 91.2) / 56;
  const have = rest.reduce((a, b) => a + b, 0) / 56;
  return [91.2, ...rest.map((x) => clamp(x + (want - have), 52, 90.5))];
})();

// four tests: best machine-built harness vs the one designed by people (Section 5.1)
// each with the small model's own score from the baseline row (0.503, 0.569, 0.412, 0.469)
const PAIRS = [
  { test: 0, ai: 1.0, human: 0.95, alone: 0.503 },
  { test: 1, ai: 0.8, human: 0.87, alone: 0.569 },
  { test: 2, ai: 0.84, human: 0.98, alone: 0.412 },
  { test: 3, ai: 0.88, human: 0.96, alone: 0.469 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // the column's two counts: blue (the model alone) and the amber top (what a harness added)
  const base = tl.channel('base', 0);
  const top = tl.channel('top', 0);
  const cubeIn = tl.channel('cubeIn', 0);
  tl.tween(cubeIn, 1, { at: 0.3, dur: 0.8, ease: ease.enter });
  const colIn = tl.channel('colIn', 0);
  tl.tween(colIn, 1, { at: 0.2, dur: 0.8, ease: ease.enter });

  // the column's key: on while the column keeps the small model's score
  const keyO = tl.channel('keyO', 0);
  tl.tween(keyO, 1, { at: voice.on(0, '49') + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(keyO, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.enter });
  // the cube's name steps aside for the charts of lines 3–4
  const nameOff = tl.channel('nameOff', 0);
  tl.tween(nameOff, 1, { at: voice.on(3, 'best') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(nameOff, 0, { at: voice.at(5) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(keyO, 1, { at: voice.on(9, 'strong') + 0.6, dur: 0.6, ease: ease.enter });

  // while the column keeps a score, its unlit dots are wrong answers (red), as in chapter 1
  const scored = tl.channel('scored', 0);
  tl.tween(scored, 1, { at: voice.on(0, '49') - 0.5, dur: 0.7, ease: ease.move });
  tl.tween(scored, 0, { at: voice.at(5), dur: 0.7, ease: ease.enter });
  tl.tween(scored, 1, { at: voice.on(6, '100') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(scored, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(scored, 1, { at: voice.on(9, 'strong'), dur: 1.0, ease: ease.move });

  // line 0: 49 alone; every harness did better
  tl.tween(base, 49, { at: voice.on(0, '49') - 0.5, dur: 0.7, ease: ease.move });
  tl.tween(top, 49, { at: voice.on(0, '49') - 0.5, dur: 0.7, ease: ease.move });
  const m49 = tl.channel('m49', 0);
  tl.tween(m49, 1, { at: voice.on(0, '49'), dur: 0.5, ease: ease.enter });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(0, 'Every'), dur: 1.6, ease: ease.move });
  const room = tl.channel('room', 0);
  tl.tween(room, 1, { at: voice.on(0, 'harnesses'), dur: 1.3, ease: ease.draw });

  // line 1: the best, 91; the average, 76
  tl.tween(top, 91, { at: voice.on(1, '91') - 0.4, dur: 0.6, ease: ease.move });
  const m91 = tl.channel('m91', 0);
  tl.tween(m91, 1, { at: voice.on(1, '91'), dur: 0.5, ease: ease.enter });
  const m76 = tl.channel('m76', 0);
  tl.tween(m76, 1, { at: voice.on(1, 'most'), dur: 0.6, ease: ease.enter });
  const byGpt = tl.channel('byGpt', 0); // who built the best run, until the average arrives under it
  tl.tween(byGpt, 1, { at: voice.on(1, '91'), dur: 0.5, ease: ease.enter });
  tl.tween(byGpt, 0, { at: voice.on(1, 'most') - 0.2, dur: 0.4, ease: ease.enter });

  // line 2: many beat the bigger model
  const m62 = tl.channel('m62', 0);
  tl.tween(m62, 1, { at: voice.on(2, 'bigger') - 0.1, dur: 0.6, ease: ease.enter });
  const beat = tl.channel('beat', 0);
  tl.tween(beat, 1, { at: voice.on(2, 'model') + 0.1, dur: 0.7, ease: ease.enter });

  // line 3: the human-made harness, 94; one ahead, three behind
  tl.tween(ticks, 0, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  // line 3 compares 94 with 91: the markers of lines 1–2 that it doesn't need step out
  tl.tween(m62, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(m76, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.enter });
  // the per-test 'alone' ticks carry the small model's score in line 3; its 49 returns for line 4
  tl.tween(m49, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(m49, 1, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.enter });
  const m94 = tl.channel('m94', 0);
  tl.tween(m94, 1, { at: voice.on(3, 'scored') - 0.1, dur: 0.6, ease: ease.enter });
  const pairs = tl.channel('pairs', 0);
  tl.tween(pairs, 1, { at: voice.on(3, 'best'), dur: 0.6, ease: ease.enter });
  const ahead = tl.channel('ahead', 0);
  tl.tween(ahead, 1, { at: voice.on(3, 'edged'), dur: 0.7, ease: ease.move });
  const behind = tl.channel('behind', 0);
  tl.tween(behind, 1, { at: voice.on(3, 'trailed'), dur: 0.9, ease: ease.move });

  // line 4: who builds matters
  tl.tween(pairs, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  const gains = tl.channel('gains', 0);
  tl.tween(gains, 1, { at: voice.on(4, 'Codex'), dur: 0.5, ease: ease.enter });
  const self = tl.channel('self', 0);
  tl.tween(self, 1, { at: voice.on(4, 'small') - 0.1, dur: 0.9, ease: ease.move });
  const strong = tl.channel('strong', 0);
  tl.tween(strong, 1, { at: voice.on(4, 'stronger') - 0.1, dur: 0.8, ease: ease.move });
  const half = tl.channel('half', 0);
  tl.tween(half, 1, { at: voice.on(4, 'half'), dur: 0.5, ease: ease.enter });

  // line 5: the limits; builds don't repeat exactly
  tl.tween(gains, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  const marks = tl.channel('marks', 1);
  tl.tween(marks, 0, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(base, 0, { at: voice.at(5), dur: 0.9, ease: ease.move });
  tl.tween(top, 0, { at: voice.at(5), dur: 0.9, ease: ease.move });
  const tries = tl.channel('tries', 0);
  tl.tween(tries, 1, { at: voice.on(5, 'three'), dur: 0.9, ease: ease.move });
  const spread = tl.channel('spread', 0);
  tl.tween(spread, 1, { at: voice.on(5, '20 points apart') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tries, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(spread, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });

  // line 6: nested beliefs; 100 with none, 70 at four levels
  const nest = tl.channel('nest', 0); // 0..3 bubbles
  tl.tween(nest, 2, { at: voice.on(6, 'Ann thinks'), dur: 1.4, ease: ease.move });
  tl.tween(nest, 3, { at: voice.on(6, 'adds'), dur: 0.6, ease: ease.pop });
  tl.tween(top, 100, { at: voice.on(6, '100') - 0.3, dur: 0.6, ease: ease.move });
  const n100 = tl.channel('n100', 0);
  tl.tween(n100, 1, { at: voice.on(6, '100'), dur: 0.5, ease: ease.enter });
  tl.tween(top, 70, { at: voice.on(6, '70') - 0.1, dur: 0.7, ease: ease.move });
  const n70 = tl.channel('n70', 0);
  tl.tween(n70, 1, { at: voice.on(6, '70'), dur: 0.5, ease: ease.enter });
  const hiTom = tl.channel('hiTom', 0);
  tl.tween(hiTom, 1, { at: voice.on(6, 'Hi-ToM') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hiTom, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  const deep = tl.channel('deep', 0);
  tl.tween(deep, 1, { at: voice.on(6, 'four levels') - 0.2, dur: 0.6, ease: ease.move });

  // line 7: one kind of task
  tl.tween(nest, 0, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  const four = tl.channel('four', 0);
  tl.tween(four, 1, { at: voice.on(7, 'four'), dur: 0.8, ease: ease.move });
  const others = tl.channel('others', 0);
  tl.tween(others, 1, { at: voice.on(7, 'other'), dur: 1.2, ease: ease.move });

  // line 8: backfire near the ceiling
  tl.tween(four, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(others, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  const n6out = tl.channel('n6out', 0);
  tl.tween(n6out, 1, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(top, 0, { at: voice.at(8), dur: 0.8, ease: ease.move });
  const colOut = tl.channel('colOut', 0);
  tl.tween(colOut, 1, { at: voice.on(8, 'A harness') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(colOut, 0, { at: voice.at(9), dur: 0.6, ease: ease.enter });
  const nowWrong = tl.channel('nowWrong', 0);
  tl.tween(nowWrong, 1, { at: voice.on(8, 'break') + 0.4, dur: 0.5, ease: ease.enter });
  const gem = tl.channel('gem', 0);
  tl.tween(gem, 1, { at: voice.on(8, 'MuMA') - 0.2, dur: 0.7, ease: ease.enter });
  const gemName = tl.channel('gemName', 0);
  tl.tween(gemName, 1, { at: voice.on(8, 'Gemini') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gemName, 0, { at: voice.at(9), dur: 0.7, ease: ease.move });
  const gTop = tl.channel('gTop', 90);
  tl.tween(gTop, 98, { at: voice.on(8, 'nearly') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(gTop, 96, { at: voice.on(8, 'lowered'), dur: 0.7, ease: ease.move });
  const g96 = tl.channel('g96', 0);
  tl.tween(g96, 1, { at: voice.on(8, 'lowered'), dur: 0.5, ease: ease.enter });
  const little = tl.channel('little', 0);
  tl.tween(little, 1, { at: voice.on(8, 'little left'), dur: 0.6, ease: ease.enter });
  const bump1 = tl.channel('bump1', 0);
  tl.tween(bump1, 1, { at: voice.on(8, 'break'), dur: 0.8, ease: ease.move });

  // line 9: yes, with limits
  tl.tween(gem, 0, { at: voice.at(9), dur: 0.7, ease: ease.move });
  const yes = tl.channel('yes', 0);
  tl.tween(yes, 1, { at: voice.on(9, 'yes'), dur: 0.6, ease: ease.enter });
  tl.tween(base, 49, { at: voice.on(9, 'strong'), dur: 1.0, ease: ease.move });
  tl.tween(top, 91, { at: voice.on(9, 'strong'), dur: 1.4, ease: ease.move });
  const relit = tl.channel('relit', 0);
  tl.tween(relit, 1, { at: voice.on(9, 'lift'), dur: 0.6, ease: ease.enter });
  const fin = tl.channel('fin', 0);
  tl.tween(fin, 1, { at: voice.on(9, 'without'), dur: 1.4, ease: ease.move });
  const pen = tl.channel('pen', 0);
  tl.tween(pen, 1, { at: voice.on(9, 'writing'), dur: 1.4, ease: ease.move });

  // line 10: back at Sam's drawer
  tl.tween(yes, 0, { at: voice.at(10), dur: 0.5, ease: ease.enter });
  const keys = tl.channel('keys', 0);
  tl.tween(keys, 2, { at: voice.on(10, 'Back') - 0.1, dur: voice.on(10, 'drawer') - voice.on(10, 'Back') + 0.1, ease: ease.move });
  tl.tween(keys, 3, { at: voice.on(10, 'drawer') + 0.05, dur: 0.9, ease: ease.move });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(10, 'drawer') - 0.05, dur: 0.35, ease: ease.pop });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(10, 'same'), dur: 1.4, ease: ease.linear });
  const motto = tl.channel('motto', 0);
  tl.tween(motto, 1, { at: voice.on(10, 'reasoning once'), dur: 0.7, ease: ease.enter });

  return {
    tl, life, base, top, cubeIn, colIn, m49, ticks, room, m91, m76, m62, beat, m94, pairs, ahead, behind, gains, self,
    strong, half, marks, tries, spread, nest, n100, n70, deep, four, others, n6out, gem, gTop, g96, little, bump1, yes,
    relit, fin, pen, keys, same, motto, keyO, hiTom, colOut, nowWrong, gemName, nameOff, scored, stamp, byGpt,
  };
}
const scene = buildScene();

/** a level marker across the column with its name */
function Marker({
  v,
  o,
  color,
  label,
  num,
  side = 'right',
  dash = false,
  size = 24,
  labelFirst = false,
  sub,
}: {
  v: number;
  o: number;
  color: string;
  label: string;
  num: string;
  side?: 'right' | 'left';
  dash?: boolean;
  size?: number;
  /** read "label: num" instead of "num label" */
  labelFirst?: boolean;
  /** a second, smaller line under the first */
  sub?: string;
}) {
  if (o <= 0.01) return null;
  const y = levelY(v);
  const x0 = COL.x - 2.5 * COL.gap - 8;
  const x1 = COL.x + 2.5 * COL.gap + 8;
  const right = side === 'right';
  return (
    <g opacity={clamp(o)}>
      <line
        x1={f2(right ? x0 : x0 - 24)}
        y1={f2(y)}
        x2={f2(lerp(x0, right ? x1 + 24 : x1, o))}
        y2={f2(y)}
        stroke={color}
        strokeWidth={3}
        strokeDasharray={dash ? '7 5' : undefined}
        strokeLinecap="round"
      />
      <text x={f2(right ? x1 + 34 : x0 - 26)} y={f2(y + 13)} textAnchor={right ? 'start' : 'end'} fontFamily={FONT} fill={color} fontSize={26}>
        {labelFirst ? (
          <>
            <tspan fontSize={size} fontWeight={600}>
              {label}:
            </tspan>
            <tspan fontSize={40} fontWeight={800} dx={8}>
              {num}
            </tspan>
          </>
        ) : (
          <>
            <tspan fontSize={40} fontWeight={800}>
              {num}
            </tspan>
            <tspan fontSize={size} fontWeight={600} dx={8}>
              {label}
            </tspan>
          </>
        )}
      </text>
      {sub && (
        <text x={f2(right ? x1 + 34 : x0 - 26)} y={f2(y + 42)} textAnchor={right ? 'start' : 'end'} fontFamily={FONT} fill={color} fontSize={20} fontWeight={600}>
          {sub}
        </text>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const base = s.get(scene.base);
  const top = s.get(scene.top);
  const cubeIn = s.get(scene.cubeIn);
  const colIn = s.get(scene.colIn);
  const m49 = s.get(scene.m49);
  const ticks = s.get(scene.ticks);
  const room = s.get(scene.room);
  const m91 = s.get(scene.m91);
  const m76 = s.get(scene.m76);
  const m62 = s.get(scene.m62);
  const beat = s.get(scene.beat);
  const m94 = s.get(scene.m94);
  const pairs = s.get(scene.pairs);
  const ahead = s.get(scene.ahead);
  const behind = s.get(scene.behind);
  const gains = s.get(scene.gains);
  const self = s.get(scene.self);
  const strong = s.get(scene.strong);
  const half = s.get(scene.half);
  const marks = s.get(scene.marks);
  const tries = s.get(scene.tries);
  const spread = s.get(scene.spread);
  const nest = s.get(scene.nest);
  const n100 = s.get(scene.n100);
  const n70 = s.get(scene.n70);
  const deep = s.get(scene.deep);
  const four = s.get(scene.four);
  const others = s.get(scene.others);
  const n6out = s.get(scene.n6out);
  const gem = s.get(scene.gem);
  const gTop = s.get(scene.gTop);
  const g96 = s.get(scene.g96);
  const little = s.get(scene.little);
  const bump1 = s.get(scene.bump1);
  const yes = s.get(scene.yes);
  const relit = s.get(scene.relit);
  const fin = s.get(scene.fin);
  const pen = s.get(scene.pen);
  const keys = s.get(scene.keys);
  const same = s.get(scene.same);
  const motto = s.get(scene.motto);
  const keyO = s.get(scene.keyO);
  const hiTom = s.get(scene.hiTom);
  const colOut = s.get(scene.colOut);
  const nowWrong = s.get(scene.nowWrong);
  const gemName = s.get(scene.gemName);
  const nameOff = s.get(scene.nameOff);
  const scored = s.get(scene.scored);
  const stamp = s.get(scene.stamp);
  const byGpt = s.get(scene.byGpt);

  const t = life * D;
  const f = smooth(fin);
  const yaw = 0.62 + 0.16 * Math.sin(life * Math.PI * 2 * 1.6);
  const cx = lerp(HOME.x, FINAL.x, f);
  const cy = lerp(HOME.y, FINAL.y, f);
  const view: View = { cx, cy, s: lerp(HOME.s, FINAL.s, f), yaw, pitch: 0.36 };
  const lat = { view, build: room, gates: f, rings: f, glow: 0.3 + 0.4 * bump(pen, 0, 1) + 0.3 * bump(same, 0, 1), o: 1 - colOut };

  // ── the column ──
  const dots: ReactNode[] = [];
  for (let i = 0; i < 100; i++) {
    const { x, y } = dotXY(i);
    // green = right on its own; green with an amber ring = right only with a harness; red = wrong
    const own = clamp(base - i);
    const lit = clamp(top - i);
    const unlit = mix(DIM, BAD, scored);
    let fill = lit > 0 ? mix(unlit, GOOD, lit) : unlit;
    // the dots that fall away when nesting goes deep flash red as they go out
    if (deep > 0 && deep < 1 && i >= 70 && i < 100) fill = mix(fill, BAD, bump(deep, 0, 1));
    const ring = lit * (1 - own);
    dots.push(
      <circle key={i} cx={f2(x)} cy={f2(y)} r={COL.r - 1.2 * ring} fill={fill} opacity={lit > 0 || scored > 0.5 ? 1 : 0.9} stroke={ring > 0.01 ? AMBER : undefined} strokeWidth={ring > 0.01 ? f2(2.6 * ring) : undefined} />,
    );
  }

  // ── the 57 builds, as ticks beside the column (a sketch) ──
  const tickEls: ReactNode[] = [];
  if (ticks > 0.01) {
    BUILDS.forEach((v, i) => {
      const p = clamp(ticks * 1.6 - (i / 57) * 0.6);
      if (p <= 0) return;
      const y = lerp(levelY(49), levelY(v), smooth(p));
      const above = v > 61.9;
      const col = mix(AMBER, '#ffd79a', above ? beat : 0);
      tickEls.push(<line key={i} x1={COL.x - 70 - (i % 3) * 7} x2={COL.x - 46 - (i % 3) * 7} y1={f2(y)} y2={f2(y)} stroke={col} strokeWidth={above ? 2.6 + beat : 2.6} opacity={(0.5 + 0.5 * p) * (above || beat < 0.01 ? 1 : 1 - 0.55 * beat)} strokeLinecap="round" />);
    });
  }

  // ── thought bubbles (line 6): Ann's holds Bob's; a third nests in on 'adds a level' ──
  const BUB = { x: 860, y: 250 };
  const cloud = (k: number, cx: number, cy: number, rx: number, ry: number, p: number, fill: string) => {
    const n = Math.max(9, Math.round((Math.PI * (rx + ry)) / 34));
    const pr = Math.min(rx, ry) * 0.34 + 6;
    const sc = 0.7 + 0.3 * p;
    return (
      <g key={k} opacity={p} transform={`translate(${f2(cx)},${f2(cy)}) scale(${f2(sc)})`}>
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2;
          return <circle key={i} cx={f2(rx * Math.cos(a))} cy={f2(ry * Math.sin(a))} r={f2(pr)} fill={fill} stroke={CREAM} strokeWidth={2.5} />;
        })}
        <ellipse cx={0} cy={0} rx={rx} ry={ry} fill={fill} />
      </g>
    );
  };
  const bubbles: ReactNode[] = [];
  const BUBS = [
    { x: BUB.x, y: BUB.y, rx: 156, ry: 94, fill: '#101624', name: 'Ann thinks', ny: BUB.y - 54, size: 26 },
    { x: BUB.x + 8, y: BUB.y + 30, rx: 96, ry: 40, fill: '#18213a', name: 'Bob thinks', ny: BUB.y + 4, size: 24 },
    { x: BUB.x + 14, y: BUB.y + 54, rx: 48, ry: 13, fill: '#24304f', name: '+1 level', ny: BUB.y + 61, size: 20 },
  ];
  BUBS.forEach((b, k) => {
    const p = clamp(nest - k);
    if (p <= 0.01) return;
    bubbles.push(cloud(k, b.x, b.y, b.rx, b.ry, p, b.fill));
    if (k === 0) {
      // the trail of little bubbles back to whoever is thinking
      [0, 1, 2].forEach((j) =>
        bubbles.push(<circle key={`tr${j}`} cx={BUB.x + 120 + j * 22} cy={BUB.y + 112 + j * 24} r={12 - j * 3} fill="#101624" stroke={CREAM} strokeWidth={2.5} opacity={p} />),
      );
    }
    bubbles.push(
      <T key={`n${k}`} x={b.x} y={b.ny} size={b.size} color={CREAM} weight={700} o={p}>
        {b.name}
      </T>,
    );
  });

  // ── Gemini on MuMA-ToM (line 8): one bar on a scale zoomed to 90–100 ──
  const GZ = { axis: 860, x: 920, w: 80, top: 150, bottom: 440 };
  const gy = (v: number) => GZ.bottom - ((v - 90) / 10) * (GZ.bottom - GZ.top);

  // ── the pen writing on the lattice (line 9) ──
  const penEl = (() => {
    if (pen <= 0.01 || pen >= 0.999) return null;
    const a = project([-1, 1, 1], view);
    const b = project([1, 1, 1], view);
    const p = { x: lerp(a.x, b.x, pen), y: lerp(a.y, b.y, pen) };
    return (
      <g>
        <line x1={f2(a.x)} y1={f2(a.y)} x2={f2(p.x)} y2={f2(p.y)} stroke="#fff1d6" strokeWidth={4} strokeLinecap="round" />
        <g transform={`translate(${f2(p.x)},${f2(p.y)}) rotate(-35)`}>
          <rect x={-4} y={-44} width={8} height={38} rx={3} fill={AMBER} />
          <path d="M-4,-6 L0,4 L4,-6 Z" fill="#fff1d6" />
        </g>
        <circle cx={f2(p.x)} cy={f2(p.y)} r={10} fill={AMBER} opacity={0.4} />
      </g>
    );
  })();

  // the keys card (line 10)
  const kPts = [
    { x: cx - view.s * 2.3, y: cy - 70 },
    { x: cx - view.s * 1.2, y: cy - 70 },
    { x: cx, y: cy - 108 },
    { x: cx + view.s * 2.4, y: cy - 120 },
  ];
  const ki = Math.min(2, Math.floor(keys));
  const kf = smooth(keys - ki);
  const kp = keys >= 3 ? kPts[3] : { x: lerp(kPts[ki].x, kPts[ki + 1].x, kf), y: lerp(kPts[ki].y, kPts[ki + 1].y, kf) };

  const cubeLabelX = lerp(HOME.x + 90, FINAL.x + 180, f);
  const cubeLabelY = lerp(HOME.y + 10, FINAL.y + 12, f);

  return (
    <g>
      {/* the scoreboard */}
      <g opacity={colIn * (1 - colOut)}>{dots}</g>
      {/* what the dots mean */}
      {keyO > 0.01 && (
        <g opacity={keyO}>
          {[
            { c: GOOD, t: 'green right', ring: false },
            { c: BAD, t: 'red wrong', ring: false },
            { c: GOOD, t: 'ring = harness', ring: true },
          ].map((k, i) => (
            <g key={i}>
              <circle cx={64} cy={372 + i * 32} r={k.ring ? COL.r - 1.2 : COL.r} fill={k.c} stroke={k.ring ? AMBER : undefined} strokeWidth={k.ring ? 2.6 : undefined} />
              <T x={82} y={380 + i * 32} size={22} anchor="start" color={k.ring ? AMBER : k.c} weight={600}>
                {k.t}
              </T>
            </g>
          ))}
        </g>
      )}
      {tickEls}
      <T x={COL.x - 98} y={198} size={28} anchor="end" color={AMBER} o={ticks}>
        57 builds
      </T>
      <T x={COL.x - 98} y={226} size={22} anchor="end" color={MUTED} weight={500} o={ticks}>
        a sketch
      </T>

      <Marker v={48.8} o={m49 * marks} color={BLUE} num="49" label="alone" />
      <Marker v={61.9} o={m62 * marks} color={BIG} num="62" label="bigger model · GPT-5.4" dash />
      <Marker v={76.3} o={m76 * marks} color={AMBER} num="76" label="average of 57 builds" dash labelFirst />
      <Marker v={91.2} o={m91 * marks} color={AMBER} num="91" label="best single run" labelFirst />
      {/* who built the best run, until the average arrives under it */}
      <T x={COL.x + 2.5 * COL.gap + 42} y={levelY(91.2) + 42} size={20} color={AMBER} anchor="start" o={byGpt}>
        by GPT-5.5
      </T>
      <Marker v={93.9} o={m94 * marks} color={HUMAN} num="94" label="" side="left" sub="UserHarness, by people" />

      {/* line 3: four tests, best machine-built (amber) beside designed by people (white) */}
      {pairs > 0.01 && (
        <g opacity={pairs}>
          <T x={1018} y={112} size={22} color={AMBER} weight={700}>
            amber: the paper's best scaffold, Figure 3b
          </T>
          <T x={1018} y={142} size={22} color={HUMAN} weight={700}>
            white: UserHarness, built by people
          </T>
          {PAIRS.map((p, k) => {
            const c = 210 + k * 72;
            const show = k === 0 ? ahead : behind;
            const L = 210;
            const x0 = 952;
            const bars = [
              { v: p.ai, y: c - 20, fill: AMBER },
              { v: p.human, y: c + 2, fill: HUMAN },
            ];
            const ax = x0 + L * p.alone;
            return (
              <g key={k} opacity={0.3 + 0.7 * show}>
                <T x={x0 - 12} y={c + 8} size={22} anchor="end" color={TESTS[p.test]} weight={700}>
                  {TEST_NAMES[p.test]}
                </T>
                {bars.map((b, j) => (
                  <g key={j}>
                    <rect x={x0} y={b.y} width={f2(L * b.v * smooth(show))} height={18} rx={4} fill={b.fill} opacity={j === 1 ? 0.92 : 1} />
                    <T x={x0 + L * b.v * smooth(show) + 8} y={b.y + 16} size={20} anchor="start" color={b.fill} weight={700} o={clamp(show * 2 - 1)}>
                      {Math.round(b.v * 100)}
                    </T>
                  </g>
                ))}
                {/* the small model on its own, on every test */}
                <g opacity={clamp(show * 2 - 1)}>
                  <line x1={f2(ax)} x2={f2(ax)} y1={c - 24} y2={c + 24} stroke={BLUE} strokeWidth={3.5} strokeLinecap="round" />
                  <T x={ax} y={c - 28} size={20} color={BLUE} weight={700}>
                    {k === 0 ? `alone ${Math.round(p.alone * 100)}` : `${Math.round(p.alone * 100)}`}
                  </T>
                </g>
              </g>
            );
          })}
          <line x1={952} y1={168} x2={952} y2={446} stroke="#5b6375" strokeWidth={2} />
          <T x={1030} y={480} size={28} color={CREAM} o={behind}>
            1 ahead, 3 behind
          </T>
        </g>
      )}

      {/* line 4: the gain a harness gives, by who built it */}
      {gains > 0.01 && (
        <g opacity={gains}>
          <T x={1045} y={104} size={28} color={CREAM} weight={700}>
            gain over 49
          </T>
          <T x={1045} y={132} size={22} color={MUTED} weight={500}>
            in points out of 100
          </T>
          <T x={1045} y={162} size={20} color={MUTED} weight={500}>
            GPT Codex: one builder platform
          </T>
          {[
            { x: 960, v: 17, p: self, name: ['small model', 'builds its own'] },
            { x: 1130, v: 31, p: strong, name: ['stronger', 'builders'] },
          ].map((b, k) => (
            <g key={k} opacity={clamp(b.p * 3)}>
              <rect x={b.x - 46} y={f2(420 - b.v * 6 * b.p)} width={92} height={f2(b.v * 6 * b.p)} rx={8} fill={AMBER} opacity={k === 0 ? 0.6 : 0.95} />
              <T x={b.x} y={420 - b.v * 6 * b.p - 12} size={40} weight={800} color={CREAM} o={clamp(b.p * 2 - 1)}>
                {b.v}
              </T>
              <T x={b.x} y={450} size={22} color={k === 0 ? BLUE : CREAM} weight={600}>
                {b.name[0]}
              </T>
              <T x={b.x} y={474} size={22} color={k === 0 ? BLUE : CREAM} weight={600}>
                {b.name[1]}
              </T>
            </g>
          ))}
          <line x1={890} y1={420} x2={1210} y2={420} stroke="#5b6375" strokeWidth={2} />
          <T x={960} y={262} size={24} color={AMBER} o={half}>
            about half
          </T>
        </g>
      )}

      {/* line 5: three tries of one setup, a fifth of the scale apart */}
      {tries > 0.01 && (
        <g opacity={tries}>
          {[62, 72, 82].map((v, k) => {
            const y = lerp(levelY(48), levelY(v), smooth(clamp(tries * 1.4 - k * 0.2)));
            return <line key={k} x1={COL.x - 60} x2={COL.x + 60} y1={f2(y)} y2={f2(y)} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />;
          })}
          {spread > 0.01 && (
            <g opacity={spread}>
              <path d={`M${COL.x + 76},${f2(levelY(82))} h12 V${f2(levelY(62))} h-12`} fill="none" stroke={CREAM} strokeWidth={3} />
              <text x={COL.x + 104} y={f2(levelY(72) + 14)} fontFamily={FONT} fill={CREAM} fontSize={26}>
                <tspan fontSize={26} fontWeight={600}>
                  widest spread:
                </tspan>
                <tspan fontSize={44} fontWeight={800} dx={8}>
                  20
                </tspan>
                <tspan fontSize={26} fontWeight={600} dx={8}>
                  points
                </tspan>
              </text>
              <T x={COL.x + 104} y={levelY(72) + 46} size={22} color={MUTED} weight={500} anchor="start">
                where on the scale: a sketch
              </T>
            </g>
          )}
          <T x={COL.x + 76} y={levelY(88)} size={26} color={AMBER} anchor="start">
            3 builds, one setup
          </T>
        </g>
      )}

      {/* line 6: nesting */}
      <T x={COL.x - 98} y={198} size={28} anchor="end" color={TESTS[1]} weight={800} o={hiTom}>
        Hi-ToM
      </T>
      <T x={COL.x - 98} y={226} size={22} anchor="end" color={MUTED} weight={500} o={hiTom}>
        8 strongest harnesses
      </T>
      {bubbles}
      <T x={BUB.x - 40} y={BUB.y + 164} size={22} color={MUTED} weight={500} o={clamp(nest)}>
        an example
      </T>
      <Marker v={99.9} o={n100 * (1 - n6out)} color={AMBER} num="~100" label="no nesting" labelFirst />
      <Marker v={70} o={n70 * (1 - n6out)} color={AMBER} num="70" label="4 levels" labelFirst />

      {/* line 7: four tests, one kind of task */}
      {four > 0.01 && (
        <g opacity={four}>
          {[0, 1, 2, 3].map((k) => {
            const o = clamp(four * 4 - k);
            if (o <= 0.01) return null;
            const y = 150 + k * 70;
            return (
              <g key={k} opacity={o}>
                <rect x={770} y={y - 27} width={180} height={54} rx={8} fill="#141b2b" stroke={TESTS[k]} strokeWidth={2} />
                <rect x={770} y={y - 27} width={180} height={8} rx={4} fill={TESTS[k]} />
                <T x={860} y={y + 14} size={28} weight={800} color={TESTS[k]}>
                  {TEST_NAMES[k]}
                </T>
              </g>
            );
          })}
          <T x={860} y={448} size={26} color={CREAM} o={clamp(four * 4 - 3)}>
            4 tests
          </T>
          {others > 0.01 &&
            Array.from({ length: 12 }, (_, i) => {
              const c = i % 3;
              const r = Math.floor(i / 3);
              const p = clamp(others * 2.2 - i * 0.1);
              return (
                <rect
                  key={i}
                  x={1000 + c * 78}
                  y={126 + r * 70}
                  width={64}
                  height={48}
                  rx={7}
                  fill="none"
                  stroke="#8792a8"
                  strokeWidth={2}
                  strokeDasharray="6 5"
                  opacity={p}
                />
              );
            })}
          <T x={1110} y={440} size={24} color={'#c3cad8'} o={others}>
            other kinds of tasks:
          </T>
          <T x={1110} y={470} size={24} color={'#c3cad8'} o={others}>
            not tested
          </T>
          <T x={1075} y={96} size={30} color={CREAM} o={others}>
            4 tests, 1 kind of task
          </T>
        </g>
      )}

      {/* line 8: Gemini-3.5-flash on MuMA-ToM, near the ceiling; the scale is zoomed to 90–100 */}
      {gem > 0.01 && (
        <g opacity={gem}>
          <Cube id={`${ID}-gem`} x={420} y={326} size={40} yaw={0.6 + life * 8} color={GEM} o={gemName} />
          <T x={420} y={170} size={28} color={GEM} weight={700} o={gemName}>
            {GEMINI}
          </T>
          {/* its test, as the card from line 7 */}
          <rect x={330} y={190} width={180} height={50} rx={8} fill="#141b2b" stroke={TESTS[3]} strokeWidth={2} />
          <rect x={330} y={190} width={180} height={8} rx={4} fill={TESTS[3]} />
          <T x={420} y={227} size={26} weight={800} color={TESTS[3]}>
            MuMA-ToM
          </T>

          {/* the zoomed scale */}
          <line x1={GZ.axis} y1={GZ.top - 6} x2={GZ.axis} y2={GZ.bottom} stroke="#5b6375" strokeWidth={2} />
          <line x1={GZ.axis} y1={GZ.bottom} x2={GZ.x + 70} y2={GZ.bottom} stroke="#5b6375" strokeWidth={2} />
          {[90, 95, 100].map((v) => (
            <g key={v}>
              <line x1={GZ.axis - 8} x2={GZ.axis} y1={gy(v)} y2={gy(v)} stroke="#5b6375" strokeWidth={2} />
              <T x={GZ.axis - 14} y={gy(v) + 7} size={20} anchor="end" color={MUTED} weight={600}>
                {v}
              </T>
            </g>
          ))}
          <T x={GZ.axis - 10} y={GZ.bottom + 36} size={20} color={MUTED} weight={500} anchor="start">
            score, zoomed in: 90 to 100
          </T>
          {gTop > 90.05 && (
            <rect x={GZ.x - GZ.w / 2} y={f2(gy(gTop))} width={GZ.w} height={f2(GZ.bottom - gy(gTop))} rx={6} fill={GEM} opacity={0.9} />
          )}
          {/* the two points it lost */}
          {g96 > 0.01 && (
            <g>
              <rect x={GZ.x - GZ.w / 2} y={f2(gy(98))} width={GZ.w} height={f2(gy(96) - gy(98))} rx={4} fill={BAD} opacity={0.75 * bump(g96, 0, 1) + 0.0} />
              <rect x={GZ.x - GZ.w / 2} y={f2(gy(98))} width={GZ.w} height={f2(gy(96) - gy(98))} rx={4} fill="none" stroke={BAD} strokeWidth={2.5} strokeDasharray="6 5" opacity={g96} />
            </g>
          )}
          <text x={GZ.x} y={GZ.top - 30} textAnchor="middle" fontFamily={FONT} fill={CREAM} fontSize={48} fontWeight={800} opacity={clamp((gTop - 90) / 8)}>
            <tspan>98</tspan>
            <tspan opacity={g96}>{' → 96'}</tspan>
          </text>

          {/* a card that was right, knocked wrong by a rail */}
          {little > 0.01 && (
            <g opacity={little}>
              <MiniCard x={1140} y={300} w={86} h={58} fill={mix('#bdf2d8', '#fecdd3', smooth((bump1 - 0.35) / 0.3))} rot={bump(bump1, 0.3, 0.7) * 10} />
              <line
                x1={f2(lerp(1030, 1090, smooth(bump1 * 2)))}
                y1={300}
                x2={f2(lerp(1060, 1110, smooth(bump1 * 2)))}
                y2={300}
                stroke={AMBER}
                strokeWidth={6}
                strokeLinecap="round"
                opacity={bump1 > 0.01 ? 1 - clamp((bump1 - 0.7) / 0.3) : 0}
              />
              <T x={1140} y={226} size={24} color={'#86efac'} weight={700}>
                was right
              </T>
              <T x={1140} y={372} size={24} color={'#fda4af'} weight={700} o={nowWrong}>
                now wrong
              </T>
            </g>
          )}
        </g>
      )}

      {/* the small model in its room */}
      <Lattice {...lat} layer="back" />
      <Cube id={ID} x={cx} y={cy} size={40} yaw={0.6 + life * 10} o={cubeIn * (1 - colOut)} glow={0.3 * bump(same, 0, 1) + 0.4 * bump(t, voice.on(9, 'without'), voice.on(9, 'without') + 1.6)} />
      <Lattice {...lat} layer="front" />
      {penEl}
      <T x={cubeLabelX} y={cubeLabelY} size={30} color={BLUE} anchor="start" o={cubeIn * (1 - Math.max(clamp(nest) * (1 - f), nameOff, clamp(four * 3), colOut))}>
        small model
      </T>

      {/* line 10: Sam's keys go through */}
      {keys > 0.01 && (
        <g>
          <Card x={kp.x} y={kp.y} w={170} h={110} s={0.95} o={clamp(keys * 3)} right={stamp}>
            <g opacity={1 - clamp(stamp * 2)}>
              <KeysFace answer={0} color={INKD} />
            </g>
            <text x={0} y={12} fontSize={34} fontWeight={800} fill={INKD} textAnchor="middle" fontFamily={FONT} opacity={clamp(stamp * 2)}>
              drawer ✓
            </text>
          </Card>
          <T x={kp.x} y={kp.y - 68} size={22} color={MUTED} weight={500} o={clamp(keys * 3)}>
            an example
          </T>
        </g>
      )}

      {/* the answer */}
      <T x={FINAL.x} y={84} size={44} weight={800} color={CREAM} o={yes}>
        Yes, <tspan fill={AMBER}>with limits</tspan>
      </T>
      <T x={FINAL.x} y={78} size={38} color={CREAM} o={motto}>
        <tspan fill={BLUE}>the model stays.</tspan>
        <tspan fill={AMBER}> the room changes.</tspan>
      </T>
      <Marker v={48.8} o={relit} color={BLUE} num="49" label="alone" />
      <Marker v={91.2} o={relit} color={AMBER} num="91" label="best" />
    </g>
  );
}
export const vizScene = () => scene;
