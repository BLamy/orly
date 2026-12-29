// The Geometry of Coexistence, chapter 4: W_base is copied into four task jobs, their sparse updates are merged back
// inside a retention ring, each update is left out in turn, and a poorly matched task is shown colliding.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  CELLS,
  CastDefs,
  DIM,
  GAME,
  GOLD,
  Glow,
  INK,
  Label,
  MATH,
  RL,
  SFT,
  SOFT,
  TASKS,
  WHITE,
  WeightGrid,
  bump,
  cellCenter,
  clamp01,
  lerp,
  mix,
  mono,
  pickCells,
  smooth,
  textWidth,
} from './cast';
import type { CellPaint } from './cast';

const voice = voiceTrack(recording);
const UID = 'parallel-rl-coexistence-4';

// ── which weights each task's update touches (a sketch, not data) ───────────
// 18 cells of its own per task, plus 6 cells two tasks both push, in opposite directions.
const ownPool = (() => {
  const pool = pickCells(404, 78);
  const r = mulberry32(405);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
})();
const OWN = TASKS.map((_, t) => ownPool.slice(t * 18, t * 18 + 18));
const CONFLICT = ownPool.slice(72, 78);
const PAIRS: [number, number][] = [
  [0, 3],
  [0, 3],
  [1, 2],
  [1, 2],
  [0, 1],
  [2, 3],
];
const TASK_CELLS = TASKS.map((_, t) => [...OWN[t], ...CONFLICT.filter((_, k) => PAIRS[k].includes(t))]);
const OWNER = new Map<number, number>();
OWN.forEach((cells, t) => cells.forEach((c) => OWNER.set(c, t)));
const CONFLICT_SET = new Set(CONFLICT);
// the game task lands mostly on Math's cells
const GAME_SHARED = TASK_CELLS[0].slice(0, 13);
const GAME_CELLS = [...GAME_SHARED, ...pickCells(77, 8, TASK_CELLS[0])];
const GAME_SET = new Set(GAME_CELLS);
const MATH_SET = new Set(TASK_CELLS[0]);
// a low-rank look for the SVD tab: a rank-one pattern of strengths
const svdRand = mulberry32(9);
const ROWW = Array.from({ length: 10 }, () => 0.45 + 0.55 * svdRand());
const COLW = Array.from({ length: 10 }, () => 0.45 + 0.55 * svdRand());
// the last chapter's cloud, folding into the grid
const cg = gaussian(mulberry32(12));
const CLOUD = Array.from({ length: 36 }, () => ({ x: cg() * 120, y: cg() * 90 }));
// the overlap plot: two clouds sitting on each other (a sketch)
const PLOT = Array.from({ length: 40 }, (_, k) => ({ x: cg() * 22 + (k % 2 === 0 ? -8 : 8), y: cg() * 16 }));
// Table 4 (1.5B), retention % ; Table 5 (1.5B), drop of the left-out task and average move of the others
const DROPS = ['−3.6', '−10.5', '−9.0', '−5.3'];
const OTHERS = ['+0.9', '−0.1', '+0.9', '+0.6'];

// ── layout ──────────────────────────────────────────────────────────────
const BASE0 = { x: 640, y: 290, size: 330 };
const BASE_TOP = { x: 640, y: 96, size: 84 };
const SLOT_Y = 330;
const SLOT_SIZE = 200;
const SLOT_X = [250, 510, 770, 1030];
const PLATE = { x: 640, y: 330, size: 250 };
const RING_R = 196;
const COL_X = [250, 510, 770, 1030];
const COL_Y = 268;
const COL_SIZE = 170;
const TAB_Y = [210, 280, 350, 420];
const TAB_NAMES = ['sum', 'mean', 'TIES', 'SVD'];
const TAB_GLOSS = ['add them up', 'average them', 'trim, vote on sign', 'keep main directions'];
const FINAL = { x: 640, y: 270, size: 270 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const intro = c('intro');
  const copy = c('copy');
  const jobLbl = c('jobLbl');
  const indep = c('indep');
  const pulses = TASKS.map((_, i) => c(`pulse${i}`));
  const train = c('train');
  const sparseLbl = c('sparseLbl');
  const dw = c('dw');
  const fly = c('fly');
  const plateLbl = c('plateLbl');
  const baseDown = c('baseDown');
  const formula = c('formula');
  const tabs = TASKS.map((_, i) => c(`tab${i}`));
  const look = c('look');
  const gloss = c('gloss');
  const sumOn = c('sumOn');
  const tiesOn = c('tiesOn');
  const retIn = c('retIn');
  const ret = c('ret');
  const g1 = c('g1');
  const model = c('model');
  const marks = c('marks');
  const agree = c('agree');
  const drop = c('drop');
  const g2 = c('g2');
  const adaptIn = c('adaptIn');
  const adaptFill = c('adaptFill');
  const g3 = c('g3');
  const row = c('row');
  const out6 = c('out6');
  const split = c('split');
  const crosses = TASKS.map((_, i) => c(`cross${i}`));
  const fall = c('fall');
  const nums = TASKS.map((_, i) => c(`num${i}`));
  const others = c('others');
  const out7 = c('out7');
  const pairIn = c('pairIn');
  const slide = c('slide');
  const collide = c('collide');
  const mathNum = c('mathNum');
  const gameNum = c('gameNum');
  const vsLbl = c('vsLbl');
  const plot = c('plot');
  const out8 = c('out8');
  const steps = [0, 1, 2, 3, 4].map((i) => c(`step${i}`));
  const finalIn = c('finalIn');
  const lit = c('lit');
  const sweep = c('sweep');
  const coexist = c('coexist');

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — copy the same base into independent jobs
  tl.tween(intro, 1, { at: 0, dur: 2.2, ease: ease.linear });
  tl.tween(copy, 1, { at: voice.on(0, 'copying') - 0.05, dur: 1.5, ease: ease.move });
  tl.tween(jobLbl, 1, { at: voice.on(0, 'copying') + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(indep, 1, { at: voice.on(0, 'independent') - 0.05, dur: 0.5, ease: ease.enter });

  // 1 — all four train at once; each update is sparse
  ['Math', 'science', 'logic', 'code'].forEach((w, i) => {
    tl.tween(pulses[i], 1, { at: voice.on(1, w) - 0.05, dur: 0.7, ease: ease.linear });
  });
  tl.tween(train, 1, { at: voice.on(1, 'train') - 0.05, dur: voice.end(1) - voice.on(1, 'train'), ease: ease.linear });
  tl.tween(indep, 0, { at: voice.on(1, 'sparse') - 0.4, dur: 0.35, ease: ease.enter });
  tl.tween(sparseLbl, 1, { at: voice.on(1, 'sparse') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(dw, 1, { at: voice.on(1, 'update') - 0.05, dur: 0.5, ease: ease.enter });

  // 2 — merge the updates, back onto the base
  tl.tween(sparseLbl, 0, { at: voice.on(2, 'merge') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fly, 1, { at: voice.on(2, 'merge') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(plateLbl, 1, { at: voice.on(2, 'merge') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(baseDown, 1, { at: voice.on(2, 'onto') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(formula, 1, { at: voice.on(2, 'base weights') - 0.05, dur: 0.6, ease: ease.enter });

  // 3 — four merge choices
  tl.tween(plateLbl, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  ['sum', 'mean', 'sign-aware', 'low-rank'].forEach((w, i) => {
    const at = voice.on(3, w) - 0.05;
    tl.tween(tabs[i], 1, { at, dur: 0.45, ease: ease.pop });
    if (i > 0) tl.tween(look, i, { at, dur: 0.35, ease: ease.move });
  });
  tl.tween(gloss, 1, { at: voice.on(3, 'sum') - 0.05, dur: 0.01, ease: ease.linear });
  tl.tween(formula, 0, { at: voice.on(3, 'sign-aware'), dur: 0.5, ease: ease.enter });

  // 4 — a simple sum keeps 94.2%
  tl.tween(gloss, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(look, 0, { at: voice.on(4, 'sum') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(sumOn, 1, { at: voice.on(4, 'sum') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(retIn, 1, { at: voice.on(4, 'sum') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ret, 94.2, { at: voice.on(4, 'ninety-four') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(g1, 1, { at: voice.on(4, 'single-task') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(model, 1, { at: voice.on(4, 'smaller model') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 — sign-aware trimming: 97.4%
  tl.tween(sumOn, 0, { at: voice.on(5, 'Sign-aware') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(tiesOn, 1, { at: voice.on(5, 'Sign-aware') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(marks, 1, { at: voice.on(5, 'trimming') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(ret, 97.4, { at: voice.on(5, 'ninety-seven') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(g1, 0, { at: voice.on(5, 'keeping') - 0.35, dur: 0.3, ease: ease.enter });
  tl.tween(g2, 1, { at: voice.on(5, 'keeping') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(agree, 1, { at: voice.on(5, 'agreement') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(drop, 1, { at: voice.on(5, 'dropping') - 0.05, dur: 0.8, ease: ease.move });

  // 6 — a light adaptation on 5% of the samples: 103.2%
  tl.tween(adaptIn, 1, { at: voice.on(6, 'light') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(adaptFill, 1, { at: voice.on(6, 'five') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(ret, 103.2, { at: voice.on(6, 'one hundred') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(g2, 0, { at: voice.on(6, 'one hundred') - 0.4, dur: 0.3, ease: ease.enter });
  tl.tween(g3, 1, { at: voice.on(6, 'retention') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(model, 0, { at: voice.on(6, 'one hundred') - 0.4, dur: 0.3, ease: ease.enter });
  tl.tween(row, 1, { at: voice.on(6, 'result row') - 0.05, dur: 0.5, ease: ease.enter });

  // 7 — leave one task's update out
  tl.tween(out6, 1, { at: voice.on(7, 'Leave') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(7, 'Leave') - 0.05, dur: 1.1, ease: ease.move });
  crosses.forEach((ch, i) => tl.tween(ch, 1, { at: voice.on(7, 'task’s') + i * 0.55, dur: 0.4, ease: ease.pop }));
  tl.tween(fall, 1, { at: voice.on(7, 'drops') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(nums[0], 1, { at: voice.on(7, '3.6') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(nums[1], 1, { at: voice.on(7, '10.5') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(nums[2], 1, { at: voice.after(7, '10.5') + 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(nums[3], 1, { at: voice.after(7, '10.5') + 0.35, dur: 0.45, ease: ease.pop });
  tl.tween(others, 1, { at: voice.on(7, 'other') - 0.05, dur: 0.6, ease: ease.enter });

  // 8 — a pair that does not merge cleanly: a game task and math
  tl.tween(out7, 1, { at: voice.at(8) - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(pairIn, 1, { at: voice.at(8) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(slide, 1, { at: voice.on(8, 'merged') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(collide, 1, { at: voice.on(8, 'cut') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(mathNum, 1, { at: voice.on(8, '4.0%') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(gameNum, 1, { at: voice.on(8, '6.0%') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(vsLbl, 1, { at: voice.after(8, '6.0%') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(plot, 1, { at: voice.on(8, 'score clouds') - 0.05, dur: 0.8, ease: ease.move });

  // 9 — fork, train, measure, merge, evaluate
  tl.tween(out8, 1, { at: voice.at(9) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(finalIn, 1, { at: voice.on(9, 'Fork') - 0.05, dur: 0.8, ease: ease.move });
  ['Fork', 'train', 'measure', 'merge', 'evaluate'].forEach((w, i) => {
    tl.tween(steps[i], 1, { at: voice.on(9, w) - 0.05, dur: 0.45, ease: ease.enter });
  });
  tl.tween(lit, 1, { at: voice.on(9, 'train') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(sweep, 1, { at: voice.on(9, 'measure') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(coexist, 1, { at: voice.on(9, 'barely') - 0.05, dur: 1.2, ease: ease.move });

  return {
    tl, life, intro, copy, jobLbl, indep, pulses, train, sparseLbl, dw, fly, plateLbl, baseDown, formula, tabs, look, gloss,
    sumOn, tiesOn, retIn, ret, g1, model, marks, agree, drop, g2, adaptIn, adaptFill, g3, row, out6, split, crosses, fall,
    nums, others, out7, pairIn, slide, collide, mathNum, gameNum, vsLbl, plot, out8, steps, finalIn, lit, sweep, coexist,
  };
}
const scene = buildScene();

/** how lit a task's own update grid is, given training progress */
function taskPaint(t: number, progress: number) {
  const cells = TASK_CELLS[t];
  const rank = new Map(cells.map((cc, k) => [cc, k] as [number, number]));
  return (i: number): CellPaint | null => {
    const r = rank.get(i);
    if (r === undefined) return null;
    return { color: TASKS[t].color, u: clamp01(progress * (cells.length + 6) / 6 - r / 6) };
  };
}

function Cross({ x, y, size, u }: { x: number; y: number; size: number; u: number }) {
  if (u <= 0) return null;
  const h = (size / 2) * 1.05 * smooth(u);
  return (
    <g opacity={clamp01(u * 2)}>
      <line x1={x - h} y1={y - h} x2={x + h} y2={y + h} stroke={SFT} strokeWidth={9} strokeLinecap="round" />
      <line x1={x + h} y1={y - h} x2={x - h} y2={y + h} stroke={SFT} strokeWidth={9} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const life = g(scene.life);
  const intro = smooth(g(scene.intro));
  const copy = smooth(g(scene.copy));
  const train = g(scene.train);
  const fly = smooth(g(scene.fly));
  const baseDown = smooth(g(scene.baseDown));
  const look = g(scene.look);
  const drop = smooth(g(scene.drop));
  const ret = g(scene.ret);
  const out6 = g(scene.out6);
  const split = smooth(g(scene.split));
  const out7 = g(scene.out7);
  const out8 = g(scene.out8);
  const adapt = smooth(g(scene.adaptFill));

  // the base grid: centre → top → down into the plate
  const baseX = BASE0.x;
  const baseY = lerp(lerp(BASE0.y, BASE_TOP.y, copy), PLATE.y, baseDown);
  const baseSize = lerp(lerp(BASE0.size, BASE_TOP.size, copy), PLATE.size, baseDown);
  const baseOp = (baseDown >= 1 ? 0 : 1) * (1 - out6);

  // the merged plate: what each cell looks like under the current merge choice
  const plateOp = fly > 0 ? clamp01((fly - 0.6) / 0.4) * (1 - split) : 0;
  const lookW = (k: number) => clamp01(1 - Math.abs(look - k));
  const platePaint = (i: number): CellPaint | null => {
    const owner = OWNER.get(i);
    const isConflict = CONFLICT_SET.has(i);
    if (owner === undefined && !isConflict) return null;
    const r = Math.floor(i / 10);
    const cc = i % 10;
    const svd = ROWW[r] * COLW[cc];
    const strength = lookW(0) * 1 + lookW(1) * 0.55 + lookW(2) * 1 + lookW(3) * (0.35 + 0.65 * svd);
    const boost = 1 + 0.15 * adapt;
    if (isConflict) {
      // two updates pushing opposite ways
      const tiesCut = lookW(2) * 0.85 + drop;
      const [a, b] = PAIRS[CONFLICT.indexOf(i)];
      const col = mix(mix(TASKS[a].color, TASKS[b].color, 0.5), WHITE, 0.35);
      return { color: col, u: clamp01(strength * (1 - tiesCut)) * 0.85 };
    }
    const pulse = g(scene.agree) > 0 && g(scene.agree) < 1 ? 0.25 * bump(g(scene.agree)) : 0;
    return { color: TASKS[owner!].color, u: clamp01(strength * boost * 0.92 + pulse) };
  };

  return (
    <g>
      <CastDefs uid={UID} />
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${UID}-vignette)`} />

      {/* the last chapter's cloud folding into W_base */}
      {intro < 1 &&
        CLOUD.map((p, k) => {
          const [tx, ty] = cellCenter((k * 37) % CELLS, BASE0.x, BASE0.y, BASE0.size);
          const u = smooth(clamp01(intro * 1.8 - (k / CLOUD.length) * 0.8));
          if (u >= 1) return null;
          return <circle key={k} cx={lerp(BASE0.x + p.x * 1.6, tx, u)} cy={lerp(BASE0.y + p.y * 1.6, ty, u)} r={7} fill={MATH} opacity={1 - u * 0.6} />;
        })}

      {/* ── W_base ──────────────────────────────────────────────────── */}
      {baseOp > 0 && out6 < 1 && (
        <g opacity={baseOp}>
          {copy < 1 && <Glow x={baseX} y={baseY} r={baseSize * 0.9} color={WHITE} opacity={(1 - copy) * (0.35 + 0.1 * Math.sin(life * 1.6))} />}
          <WeightGrid
            x={baseX}
            y={baseY}
            size={baseSize}
            life={life}
            opacity={clamp01(intro * 4)}
            frameColor={mix('#3a4560', WHITE, 0.4)}
            paint={(i) => {
              // each cell warms where a dot of the old cloud lands, then cools to the base grey
              const k = CLOUD.findIndex((_, j) => (j * 37) % CELLS === i);
              if (k < 0 || intro >= 1) return null;
              const land = clamp01(intro * 1.8 - (k / CLOUD.length) * 0.8);
              return land >= 1 ? { color: MATH, u: clamp01(0.7 - (intro * 1.8 - (k / CLOUD.length) * 0.8 - 1) * 1.5) } : null;
            }}
          />
          <text
            x={copy > 0.5 ? baseX - baseSize / 2 - 22 : baseX}
            y={copy > 0.5 ? baseY + 11 : baseY - baseSize / 2 - 26}
            fontSize={32}
            fontWeight={700}
            fill={WHITE}
            textAnchor={copy > 0.5 ? 'end' : 'middle'}
            fontFamily="Georgia, serif"
            fontStyle="italic"
            opacity={(copy > 0.5 ? smooth((copy - 0.5) * 2) : 1 - smooth(copy * 2)) * (1 - baseDown)}
          >
            W<tspan fontSize={20} dy={7}>base</tspan>
          </text>
        </g>
      )}
      {g(scene.indep) > 0 && (
        <Label x={BASE_TOP.x + 66} y={BASE_TOP.y + 9} size={26} color={SOFT} weight={600} anchor="start" opacity={g(scene.indep)}>
          same start, independent
        </Label>
      )}
      {g(scene.sparseLbl) > 0 && (
        <Label x={BASE_TOP.x + 66} y={BASE_TOP.y + 9} size={26} color={SOFT} weight={600} anchor="start" opacity={g(scene.sparseLbl)}>
          sparse = few weights changed
        </Label>
      )}

      {/* ── the four jobs ───────────────────────────────────────────── */}
      {copy > 0 && fly < 1 && (
        <g>
          {TASKS.map((t, i) => {
            const k = copy;
            const x = lerp(lerp(BASE0.x, SLOT_X[i], k), PLATE.x, fly);
            const y = lerp(lerp(BASE0.y, SLOT_Y, k), PLATE.y, fly);
            const size = lerp(lerp(BASE0.size, SLOT_SIZE, k), PLATE.size, fly);
            const pu = g(scene.pulses[i]);
            const glowOp = pu > 0 && pu < 1 ? bump(pu) : 0;
            return (
              <g key={t.key} opacity={1 - clamp01((fly - 0.7) / 0.3)}>
                {glowOp > 0 && <Glow x={x} y={y} r={size * 0.85} color={t.color} opacity={glowOp} />}
                <WeightGrid x={x} y={y} size={size} life={life + i} paint={taskPaint(i, train)} frameColor={mix('#3a4560', t.color, 0.55 + 0.45 * glowOp)} />
                {fly <= 0 && g(scene.jobLbl) > 0 && (
                  <g>
                    <Label x={x} y={y - size / 2 - 22} size={28} color={t.color} weight={800} opacity={g(scene.jobLbl) * (1 - g(scene.dw))}>
                      {`${t.name.toLowerCase()} job`}
                    </Label>
                    <Label x={x} y={y - size / 2 - 22} size={28} color={t.color} weight={800} opacity={g(scene.dw)}>
                      {`${t.name} ΔW`}
                    </Label>
                  </g>
                )}
                {train > 0 && fly <= 0 && (
                  <g>
                    <rect x={x - size / 2} y={y + size / 2 + 18} width={size} height={10} rx={5} fill="#1e2638" />
                    <rect x={x - size / 2} y={y + size / 2 + 18} width={size * train} height={10} rx={5} fill={t.color} />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* ── the merge plate ─────────────────────────────────────────── */}
      {plateOp > 0 && (
        <g opacity={plateOp}>
          <WeightGrid
            x={PLATE.x}
            y={PLATE.y}
            size={PLATE.size}
            life={life}
            paint={platePaint}
            frameColor={mix('#3a4560', WHITE, 0.25 + 0.6 * (baseDown > 0 ? bump(baseDown) : 0))}
          />
          {baseDown > 0.6 && <Glow x={PLATE.x} y={PLATE.y} r={200} color={WHITE} opacity={bump((baseDown - 0.6) / 0.4) * 0.8} />}
          {/* TIES: the cells two updates push opposite ways */}
          {g(scene.marks) > 0 &&
            CONFLICT.map((cc, k) => {
              const [x, y] = cellCenter(cc, PLATE.x, PLATE.y, PLATE.size);
              const m = g(scene.marks) * (1 - out6);
              const pitch = PLATE.size / 10;
              return (
                <g key={k} opacity={m}>
                  <rect x={x - pitch / 2 + 1} y={y - pitch / 2 + 1} width={pitch - 2} height={pitch - 2} rx={5} fill="none" stroke={SFT} strokeWidth={3} />
                  {drop > 0 && (
                    <g opacity={drop}>
                      <line x1={x - 8} y1={y - 8} x2={x + 8} y2={y + 8} stroke={SFT} strokeWidth={3.5} strokeLinecap="round" />
                      <line x1={x + 8} y1={y - 8} x2={x - 8} y2={y + 8} stroke={SFT} strokeWidth={3.5} strokeLinecap="round" />
                    </g>
                  )}
                  {drop <= 0 && (
                    <text x={x} y={y + 7} fontSize={20} fontWeight={900} fill={SFT} textAnchor="middle" fontFamily="ui-sans-serif, system-ui">
                      ±
                    </text>
                  )}
                </g>
              );
            })}
        </g>
      )}
      {g(scene.plateLbl) > 0 && (
        <Label x={PLATE.x} y={PLATE.y - PLATE.size / 2 - 26} size={30} color={WHITE} weight={700} opacity={g(scene.plateLbl)}>
          merge
        </Label>
      )}
      {g(scene.formula) > 0 && (
        <text x={640} y={110} fontSize={36} fill={INK} textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" opacity={g(scene.formula)} stroke="#0a0e1a" strokeWidth={4} paintOrder="stroke">
          final = base + merge(ΔW<tspan fontSize={22} dy={8}>1</tspan>
          <tspan dy={-8}> … ΔW</tspan>
          <tspan fontSize={22} dy={8}>4</tspan>
          <tspan dy={-8}>)</tspan>
        </text>
      )}

      {/* ── merge choices ───────────────────────────────────────────── */}
      {out6 < 1 &&
        TASKS.map((_, i) => {
          const u = g(scene.tabs[i]);
          if (u <= 0) return null;
          const active = i === 0 ? g(scene.sumOn) : i === 2 ? g(scene.tiesOn) : 0;
          const named = lookW(i) * g(scene.gloss);
          const hot = Math.max(active, named);
          const y = TAB_Y[i];
          return (
            <g key={i} opacity={u * (1 - out6) * (0.55 + 0.45 * Math.max(hot, g(scene.gloss) > 0 ? 0.6 : 0, g(scene.retIn) > 0 ? 0 : 1))}>
              <rect x={70} y={y - 24} width={120} height={48} rx={24} fill={GOLD} opacity={0.08 + 0.3 * hot} />
              <rect x={70} y={y - 24} width={120} height={48} rx={24} fill="none" stroke={GOLD} strokeWidth={hot > 0.5 ? 3.5 : 1.8} />
              <Label x={130} y={y + 10} size={28} color={hot > 0.5 ? WHITE : GOLD} weight={800} halo={false}>
                {TAB_NAMES[i]}
              </Label>
              {g(scene.gloss) > 0 && (
                <Label x={208} y={y + 9} size={24} color={SOFT} weight={500} anchor="start" opacity={g(scene.gloss)}>
                  {TAB_GLOSS[i]}
                </Label>
              )}
            </g>
          );
        })}

      {/* ── retention ring and number ───────────────────────────────── */}
      {g(scene.retIn) > 0 && out6 < 1 && (
        (() => {
          const op = g(scene.retIn) * (1 - out6);
          const cx = PLATE.x;
          const cy = PLATE.y;
          const arc = (from: number, to: number) => {
            const a0 = -Math.PI / 2 + from * 2 * Math.PI;
            const a1 = -Math.PI / 2 + to * 2 * Math.PI;
            const large = to - from > 0.5 ? 1 : 0;
            return `M${cx + Math.cos(a0) * RING_R},${cy + Math.sin(a0) * RING_R} A${RING_R},${RING_R} 0 ${large} 1 ${cx + Math.cos(a1) * RING_R},${cy + Math.sin(a1) * RING_R}`;
          };
          const f = Math.min(ret, 99.99) / 100;
          const over = Math.max(0, ret - 100) / 100;
          const endA = -Math.PI / 2 + (ret / 100) * 2 * Math.PI;
          return (
            <g opacity={op}>
              <circle cx={cx} cy={cy} r={RING_R} fill="none" stroke="#1e2638" strokeWidth={16} />
              {f > 0.001 && <path d={arc(0, f)} fill="none" stroke={RL} strokeWidth={16} strokeLinecap="round" />}
              {over > 0 && <path d={arc(0, over)} fill="none" stroke={GOLD} strokeWidth={24} strokeLinecap="round" />}
              {ret > 0.5 && <Glow x={cx + Math.cos(endA) * RING_R} y={cy + Math.sin(endA) * RING_R} r={40} color={over > 0 ? GOLD : RL} />}
              <line x1={cx} y1={cy - RING_R - 18} x2={cx} y2={cy - RING_R + 18} stroke={WHITE} strokeWidth={3} />
              <Label x={cx - 14} y={cy - RING_R - 18} size={22} color={SOFT} weight={600} anchor="end">
                100%
              </Label>
              <Label x={1040} y={214} size={30} color={WHITE} weight={700}>
                retention
              </Label>
              <Label x={1040} y={312} size={96} color={over > 0 ? GOLD : RL} weight={800} family={mono}>
                {`${ret.toFixed(1)}%`}
              </Label>
              {g(scene.g1) > 0 && (
                <Label x={1040} y={360} size={24} color={SOFT} weight={500} opacity={g(scene.g1)}>
                  of the single-task score
                </Label>
              )}
              {g(scene.g2) > 0 && (
                <Label x={1040} y={360} size={24} color={SOFT} weight={500} opacity={g(scene.g2)}>
                  keep agreement, drop conflict
                </Label>
              )}
              {g(scene.g3) > 0 && (
                <g opacity={g(scene.g3)}>
                  <Label x={1040} y={352} size={24} color={GOLD} weight={600}>
                    5 of 6 tests above single-task
                  </Label>
                  <Label x={1040} y={384} size={24} color={SOFT} weight={600}>
                    MMLU 0.9 below
                  </Label>
                </g>
              )}
              {g(scene.model) > 0 && (
                <Label x={1040} y={396} size={22} color={DIM} weight={500} opacity={g(scene.model)}>
                  the smaller 1.5B model
                </Label>
              )}
              {g(scene.row) > 0 && (
                <Label x={1040} y={416} size={22} color={DIM} weight={500} opacity={g(scene.row)}>
                  one result row, 1.5B model
                </Label>
              )}
              {g(scene.adaptIn) > 0 && (
                <g opacity={g(scene.adaptIn)}>
                  <Label x={1040} y={466} size={22} color={SOFT} weight={600}>
                    extra training on 5% of samples
                  </Label>
                  <rect x={900} y={480} width={280} height={12} rx={6} fill="#1e2638" />
                  <rect x={900} y={480} width={Math.max(12 * adapt, 280 * 0.05 * adapt)} height={12} rx={6} fill={GOLD} />
                </g>
              )}
            </g>
          );
        })()
      )}

      {/* ── leave one out ───────────────────────────────────────────── */}
      {split > 0 && out7 < 1 && (
        <g opacity={1 - out7}>
          {TASKS.map((t, i) => {
            const x = lerp(PLATE.x, COL_X[i], split);
            const y = lerp(PLATE.y, COL_Y, split);
            const size = lerp(PLATE.size, COL_SIZE, split);
            const cr = g(scene.crosses[i]);
            const fallU = cr > 0 ? smooth(g(scene.fall)) : 0;
            const n = g(scene.nums[i]);
            return (
              <g key={t.key}>
                <WeightGrid
                  x={x}
                  y={y}
                  size={size}
                  life={life + i}
                  opacity={split}
                  paint={(cc) => {
                    if (!TASK_CELLS[i].includes(cc)) return null;
                    return { color: t.color, u: 1 - fallU * 0.85 };
                  }}
                />
                {fallU > 0 &&
                  TASK_CELLS[i].map((cc, k) => {
                    const [px, py] = cellCenter(cc, x, y, size);
                    const d = fallU * (60 + (k % 5) * 18);
                    return <rect key={k} x={px - 6} y={py - 6 + d} width={12} height={12} rx={3} fill={t.color} opacity={(1 - fallU) * 0.9} />;
                  })}
                <Cross x={x} y={y} size={size} u={cr} />
                <Label x={x} y={y - size / 2 - 22} size={28} color={t.color} weight={800} opacity={split}>
                  {`without ${t.name}`}
                </Label>
                {n > 0 && (
                  <g opacity={n}>
                    <Label x={x} y={COL_Y + COL_SIZE / 2 + 82} size={64 * lerp(1.25, 1, n)} color={SFT} weight={800} family={mono}>
                      {DROPS[i]}
                    </Label>
                  </g>
                )}
                {g(scene.others) > 0 && (
                  <Label x={x} y={COL_Y + COL_SIZE / 2 + 124} size={24} color={DIM} weight={600} opacity={g(scene.others)}>
                    {`others ${OTHERS[i]}`}
                  </Label>
                )}
              </g>
            );
          })}
          {g(scene.nums[0]) > 0 && (
            <Label x={640} y={112} size={26} color={SOFT} weight={600} opacity={g(scene.nums[0])}>
              {"points lost by the left-out task · one run, 1.5B model"}
            </Label>
          )}
        </g>
      )}

      {/* ── a poorly matched pair: Math and a game task ─────────────── */}
      {g(scene.pairIn) > 0 && out8 < 1 && (
        (() => {
          const sl = smooth(g(scene.slide));
          const col = g(scene.collide);
          const mx = lerp(300, PLATE.x, sl);
          const gx = lerp(980, PLATE.x, sl);
          const y = 320;
          const size = 230;
          const op = g(scene.pairIn) * (1 - out8);
          const pl = smooth(g(scene.plot));
          return (
            <g opacity={op}>
              <WeightGrid x={mx} y={y} size={size} life={life} opacity={1 - sl * 0.5} paint={(cc) => (MATH_SET.has(cc) ? { color: MATH, u: 1 } : null)} />
              <WeightGrid
                x={gx}
                y={y}
                size={size}
                life={life}
                frame={sl < 0.95}
                opacity={sl > 0.95 ? 1 : 1 - sl * 0.3}
                paint={(cc) => {
                  const inG = GAME_SET.has(cc);
                  const inM = MATH_SET.has(cc);
                  if (sl > 0.95) {
                    if (inG && inM) return { color: mix(MATH, SFT, col), u: 1 };
                    if (inM) return { color: MATH, u: 1 };
                    if (inG) return { color: GAME, u: 1 };
                    return null;
                  }
                  return inG ? { color: GAME, u: 1 } : null;
                }}
              />
              {col > 0 && <Glow x={PLATE.x} y={y} r={170} color={SFT} opacity={bump(col) * 0.9} />}
              <Label x={lerp(300, 250, sl)} y={y - size / 2 - 24} size={30} color={MATH} weight={800} opacity={1 - sl * 0.0}>
                Math
              </Label>
              <Label x={lerp(980, 1030, sl)} y={y - size / 2 - 24} size={30} color={GAME} weight={800}>
                game (SynLogic)
              </Label>
              {col > 0 && (
                <Label x={PLATE.x} y={y + size / 2 + 50} size={30} color={SFT} weight={800} opacity={col}>
                  a sketch: the two tasks overlap
                </Label>
              )}
              {g(scene.mathNum) > 0 && (
                <Label x={250} y={y + 30} size={80} color={SFT} weight={800} family={mono} opacity={g(scene.mathNum)}>
                  −4.0%
                </Label>
              )}
              {g(scene.gameNum) > 0 && (
                <Label x={1030} y={y + 30} size={80} color={SFT} weight={800} family={mono} opacity={g(scene.gameNum)}>
                  −6.0%
                </Label>
              )}
              {g(scene.vsLbl) > 0 && (
                <Label x={640} y={540} size={22} color={DIM} weight={500} opacity={g(scene.vsLbl)}>
                  merged, against each trained alone
                </Label>
              )}
              {pl > 0 && (
                <g opacity={pl}>
                  {PLOT.map((p, k) => (
                    <circle key={k} cx={lerp(420, 400 + p.x, pl)} cy={lerp(98, 98 + p.y, pl)} r={4.5} fill={k % 2 === 0 ? MATH : GAME} opacity={0.9} />
                  ))}
                  <Label x={480} y={107} size={26} color={SOFT} weight={600} anchor="start">
                    the paper’s check: do the score clouds overlap?
                  </Label>
                </g>
              )}
            </g>
          );
        })()
      )}

      {/* ── the merged grid: four tasks, each in its own cells ──────── */}
      {g(scene.finalIn) > 0 && (
        (() => {
          const fi = smooth(g(scene.finalIn));
          const li = smooth(g(scene.lit));
          const co = smooth(g(scene.coexist));
          const sw = g(scene.sweep);
          return (
            <g>
              <WeightGrid
                x={FINAL.x}
                y={FINAL.y}
                size={FINAL.size}
                scale={lerp(0.6, 1, fi)}
                opacity={fi}
                life={life}
                frameColor={mix('#3a4560', WHITE, 0.3 + 0.4 * (g(scene.steps[3]) > 0 ? 1 : 0))}
                paint={(i) => {
                  const owner = OWNER.get(i);
                  const diag = ((i % 10) + Math.floor(i / 10)) / 18;
                  const wave = sw > 0 && sw < 1 ? bump((sw * 1.3 - diag) * 4) * 0.5 : 0;
                  if (owner === undefined) return wave > 0.01 ? { color: WHITE, u: wave * 0.6 } : null;
                  const turn = co > 0 ? 0.25 * bump(clamp01(co * 4 - owner)) : 0;
                  return { color: TASKS[owner].color, u: clamp01(li * 0.95 + wave * 0.3 + turn) };
                }}
              />
              {g(scene.steps[4]) > 0 && <Glow x={FINAL.x} y={FINAL.y} r={230} color={RL} opacity={g(scene.steps[4]) * 0.7} />}
              {co > 0 &&
                TASKS.map((t, i) => {
                  const xs = [FINAL.x - FINAL.size / 2 - 30, FINAL.x + FINAL.size / 2 + 30];
                  const left = i % 2 === 0;
                  const y = FINAL.y - 60 + Math.floor(i / 2) * 120;
                  return (
                    <Label key={t.key} x={left ? xs[0] : xs[1]} y={y} size={32} color={t.color} weight={800} anchor={left ? 'end' : 'start'} opacity={clamp01(co * 4 - i)}>
                      {t.name}
                    </Label>
                  );
                })}
            </g>
          );
        })()
      )}
      {(() => {
        const words = ['fork', 'train', 'measure', 'merge', 'evaluate'];
        const ws = words.map((w) => textWidth(w, 32, 800));
        const gap = 64;
        const total = ws.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
        const xs: number[] = [];
        let run = 640 - total / 2;
        ws.forEach((w) => {
          xs.push(run + w / 2);
          run += w + gap;
        });
        const y = 476;
        return (
          <g>
            {words.map((w, i) => {
              const u = g(scene.steps[i]);
              if (u <= 0) return null;
              return (
                <g key={w} opacity={u}>
                  {i > 0 && (
                    <path d={`M${xs[i] - ws[i] / 2 - gap / 2 - 5},${y - 21} l11,10 l-11,10`} stroke={DIM} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                  <Label x={xs[i]} y={y - 1 + lerp(10, 0, u)} size={32} color={i === 4 ? RL : WHITE} weight={800}>
                    {w}
                  </Label>
                </g>
              );
            })}
            {g(scene.coexist) > 0 && (
              <Label x={640} y={526} size={24} color={SOFT} weight={500} opacity={g(scene.coexist)}>
                average cosine between RL updates ≈ 10⁻⁵
              </Label>
            )}
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
