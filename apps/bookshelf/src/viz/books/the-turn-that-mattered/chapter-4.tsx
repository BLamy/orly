// The Turn That Mattered, chapter 4: a success tube fills to 81.2 for GRPO and 89.1 for AgentOPSD, tips over into a
// chart of success lost per extra turn, fogs over with the paper's limits, brings back chapter one's two winning
// ribbons that the score can't tell apart, and ends on the one ribbon: the belief's before and after around the turn
// that cooled the tomato, and that bead holding the credit.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  ACCENT,
  BATH,
  BEAD_NAMES,
  BELIEF,
  Bead,
  Bracket,
  COLD,
  COOL,
  CREDIT_PTS,
  DIM,
  Defs,
  Example,
  GAUGE,
  GOOD,
  Gauge,
  INK,
  LAMP,
  Label,
  MONO,
  Note,
  SLATE,
  TURNS,
  Tomato,
  beadDiam,
  clamp,
  lerp,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-turn-that-mattered-4';

// the success tube, 0 to 100 percent
const TX = 360;
const TTOP = 100;
const TBOT = 470;
const TW = 110;
const ty = (v: number) => TBOT - (v / 100) * (TBOT - TTOP);
const GRPO = 81.2;
const OURS = 89.1;
// overall scores (Section 3.2), at both model sizes: three rivals 8 of 8, SDAR 6 of 8; in the order they are spoken, each
// with how it uses the same gap (Appendix D). Skill-SD and GRPO+OPSD share one tag.
const DOT_X0 = 960;
const DOT_SP = 26;
const RIVALS: { name: string; word: string; what: string; y: number; n: number }[] = [
  { name: 'RLSD', word: 'RLSD', what: "bounded scale on each token's update", y: 248, n: 8 },
  { name: 'Skill-SD', word: 'Skill-SD', what: '', y: 320, n: 8 },
  { name: 'GRPO+OPSD', word: 'GRPO+OPSD', what: 'GRPO+OPSD, Skill-SD: add a distillation loss', y: 362, n: 8 },
  { name: 'SDAR', word: 'SDAR', what: 'adds a gated distillation loss', y: 458, n: 6 },
];
// the slope chart: change in household success per extra turn, straight lines drawn from the paper's two slopes
const CX0 = 200;
const CY0 = 130;
const PX_TURN = 62;
const PX_PT = 8;
const TURNS_SHOWN = 10;
const SLOPE_GRPO = -2.91;
const SLOPE_OURS = -0.54;
const cx = (n: number) => CX0 + n * PX_TURN;
const cyv = (pts: number) => CY0 - pts * PX_PT;
const X_AX = cyv(-30);
// the six household task types the lines are fitted to
const TASKS = ['Pick', 'Look', 'Clean', 'Heat', 'Cool', 'Pick two'];
const taskW = (t: string) => t.length * 12 + 28;
const TASK_Y = 482;
const taskX: number[] = (() => {
  const gap = 14;
  const total = TASKS.reduce((a, t) => a + taskW(t), 0) + gap * (TASKS.length - 1);
  let run = cx(5) - total / 2;
  return TASKS.map((t) => {
    const c = run + taskW(t) / 2;
    run += taskW(t) + gap;
    return c;
  });
})();
// line 5: the proxy beside the true evidence; rare vs. common (an illustration, no numbers)
const PROXY_X = 700;
const TRUE_X = 742;
const PR_TOP = 230;
const PR_BOT = 400;
// short tasks (line 7): rows of turns to scale, then a zoomed strip of the 7B Search-QA average (axis cut at 47)
const TR_X0 = 70;
const TR_SP = 22;
const TR_R = 8;
const QA_ROW_Y = 112;
const HH_ROW_Y = 184;
const ST_X0 = 200;
const ST_X1 = 1000;
const ST_Y = 360;
const sx = (v: number) => ST_X0 + ((v - 47) / 3) * (ST_X1 - ST_X0);
// chapter one's two winners (line 8), then the one ribbon (line 9), centred on the stage
const W_SP = 72;
const wx = (i: number) => 220 + i * W_SP;
const WA_Y = 230;
const WB_Y = 370;
const RY = 340;
const RSP = 72;
const rbx = (i: number) => 340 + i * RSP;
const PALE = '#dfe5f2';
const GX = 150;
const GTOP = 170;
const GBOT = 470;
const gy = (u: number) => GBOT - (GBOT - GTOP) * u;
const B_BEFORE = BELIEF[COOL];
const B_AFTER = BELIEF[COOL + 1];
// the shelf of skill notes behind the hint (line 6)
const SHELF_N = 6;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — the success tube stands up: ALFWorld, a 7B open model
  const tube = tl.channel('tube', 0);
  const tubeX = tl.channel('tubeX', 640);
  const alf = tl.channel('alf', 0);
  const model = tl.channel('model', 0);
  tl.tween(tube, 1, { at: 0.1, dur: 1.4, ease: ease.move });
  tl.tween(alf, 1, { at: voice.on(0, 'ALFWorld') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(model, 1, { at: voice.on(0, 'seven') - 0.1, dur: 0.6, ease: ease.enter });

  // line 1 — GRPO 81.2, AgentOPSD 89.1, same data and budget
  const fillG = tl.channel('fillG', 0);
  const fillO = tl.channel('fillO', 0);
  const nameO = tl.channel('nameO', 0);
  const same = tl.channel('same', 0);
  tl.tween(fillG, 1, { at: voice.on(1, 'GRPO') - 0.1, dur: 2.0, ease: ease.move });
  tl.tween(nameO, 1, { at: voice.on(1, 'new') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fillO, 1, { at: voice.on(1, 'new') - 0.1, dur: 1.9, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(1, 'same') - 0.1, dur: 0.6, ease: ease.enter });

  // line 2 — four rivals that use the same gap, each with how; overall scores: 8 of 8 against three, SDAR 6 of 8
  const rivals = tl.channel('rivals', 0);
  const dotsIn = tl.channel('dotsIn', 0);
  const won3 = tl.channel('won3', 0);
  const won1 = tl.channel('won1', 0);
  const rivalIn = RIVALS.map((rv, r) => {
    const c = tl.channel(`rival${r}`, 0);
    tl.tween(c, 1, { at: voice.on(2, rv.word) - 0.1, dur: 0.5, ease: ease.enter });
    return c;
  });
  tl.tween(tubeX, TX, { at: voice.at(2) - 0.2, dur: 1.1, ease: ease.move });
  tl.set(rivals, 1, voice.on(2, 'RLSD') - 0.1);
  tl.tween(dotsIn, 1, { at: voice.on(2, 'RLSD') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(won3, 1, { at: voice.on(2, 'every') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(won1, 1, { at: voice.on(2, 'in most') - 0.1, dur: 0.6, ease: ease.move });

  // line 3 — the tube tips into an axis; a trend across six task types; points lost per extra turn, for each method
  const tip = tl.channel('tip', 0);
  const fit = tl.channel('fit', 0);
  const lineG = tl.channel('lineG', 0);
  const numG = tl.channel('numG', 0);
  const lineO = tl.channel('lineO', 0);
  const numO = tl.channel('numO', 0);
  tl.tween(rivals, 0, { at: voice.at(3) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(same, 0, { at: voice.at(3) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(model, 0, { at: voice.at(3) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(tip, 1, { at: voice.on(3, 'Long') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(fit, 1, { at: voice.on(3, 'Across') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lineG, 1, { at: voice.on(3, 'two') - 0.1, dur: 1.3, ease: ease.draw });
  tl.tween(numG, 1, { at: voice.on(3, 'two') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lineO, 1, { at: voice.on(3, 'zero') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(numO, 1, { at: voice.on(3, 'zero') - 0.1, dur: 0.6, ease: ease.enter });

  // line 4 — the six task types light: each line is fitted to them; a trend, not a law
  const dots = tl.channel('dots', 0);
  const trend = tl.channel('trend', 0);
  tl.tween(dots, 1, { at: voice.on(4, 'handful') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(trend, 1, { at: voice.on(4, 'trend') - 0.1, dur: 0.6, ease: ease.enter });

  // line 5 — the belief is relative support, not a true chance; the gap is a proxy, exact only when success is rare
  const chartOut = tl.channel('chartOut', 0);
  const gauge = tl.channel('gauge', 0);
  const rel = tl.channel('rel', 0);
  const notPct = tl.channel('notPct', 0);
  const proxy = tl.channel('proxy', 0);
  const rare = tl.channel('rare', 0);
  tl.tween(chartOut, 1, { at: voice.at(5) - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(gauge, 1, { at: voice.on(5, 'belief') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(rel, 1, { at: voice.on(5, 'relative') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(notPct, 1, { at: voice.on(5, 'support') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(proxy, 1, { at: voice.on(5, 'proxy') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(rare, 1, { at: voice.on(5, 'closest') - 0.1, dur: 0.6, ease: ease.enter });
  const sparkHold = tl.channel('sparkHold', 0);
  tl.tween(sparkHold, 1, { at: voice.on(5, 'proxy') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(sparkHold, 0, { at: voice.on(6, 'Here') - 0.2, dur: 0.6, ease: ease.move });
  const pairs = tl.channel('pairs', 0);
  const pairs2 = tl.channel('pairs2', 0);
  tl.tween(pairs, 1, { at: voice.on(5, 'exact') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pairs2, 1, { at: voice.on(5, 'if not') - 0.1, dur: 0.8, ease: ease.move });

  // line 6 — the hint comes from a bank of skill notes, matched by keywords, training only
  const note = tl.channel('note', 0);
  const bank = tl.channel('bank', 0);
  const match = tl.channel('match', 0);
  const trainOnly = tl.channel('trainOnly', 0);
  tl.tween(gauge, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(rel, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(rare, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(pairs, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(pairs2, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  const shelf = tl.channel('shelf', 0);
  tl.tween(note, 1, { at: voice.on(6, 'Its') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(bank, 1, { at: voice.on(6, 'bank') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(shelf, 1, { at: voice.on(6, 'skill') - 0.1, dur: SHELF_N * 0.5, ease: ease.linear });
  tl.tween(match, 1, { at: voice.on(6, 'matched') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(trainOnly, 1, { at: voice.on(6, 'only') - 0.1, dur: 0.5, ease: ease.enter });

  // line 7 — four turns vs fifty, to scale; a zoomed strip of the 7B Search-QA average: 49.2 vs 49.0 and 49.0; built
  // for long tasks
  const longRib = tl.channel('longRib', 0);
  const short = tl.channel('short', 0);
  const qa = tl.channel('qa', 0);
  const qaOurs = tl.channel('qaOurs', 0);
  const qaRiv = tl.channel('qaRiv', 0);
  const gapBr = tl.channel('gapBr', 0);
  const built = tl.channel('built', 0);
  tl.tween(note, 0, { at: voice.on(7, 'short') - 0.7, dur: 0.6, ease: ease.move });
  tl.tween(bank, 0, { at: voice.on(7, 'short') - 0.7, dur: 0.6, ease: ease.move });
  tl.tween(shelf, 0, { at: voice.on(7, 'short') - 0.7, dur: 0.6, ease: ease.move });
  tl.tween(match, 0, { at: voice.on(7, 'short') - 0.7, dur: 0.6, ease: ease.move });
  tl.tween(trainOnly, 0, { at: voice.on(7, 'short') - 0.7, dur: 0.6, ease: ease.move });
  tl.tween(proxy, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(notPct, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(longRib, 1, { at: voice.on(7, 'short') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(short, 1, { at: voice.on(7, 'short') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(qa, 1, { at: voice.on(7, 'edge') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(qaOurs, 1, { at: voice.on(7, 'leads') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(qaRiv, 1, { at: voice.on(7, 'two') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(gapBr, 1, { at: voice.on(7, 'fraction') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(built, 1, { at: voice.on(7, 'built') - 0.1, dur: 0.8, ease: ease.move });

  // line 8 — chapter one's two winners: the score can't tell them apart; the hint's gap estimates, it doesn't check
  const qaOut = tl.channel('qaOut', 0);
  const wins = tl.channel('wins', 0);
  const sameScore = tl.channel('sameScore', 0);
  const spark = tl.channel('spark', 0);
  const estimate = tl.channel('estimate', 0);
  const head = tl.channel('head', 0);
  const helps = tl.channel('helps', 0);
  const fog = tl.channel('fog', 0);
  tl.tween(qaOut, 1, { at: voice.at(8) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(wins, 1, { at: voice.at(8), dur: 1.0, ease: ease.move });
  tl.tween(sameScore, 1, { at: voice.on(8, "can't") - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(spark, 1, { at: voice.on(8, "hint's") - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(estimate, 1, { at: voice.on(8, 'estimate') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(head, 1, { at: voice.on(8, 'headline') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(helps, 1, { at: voice.on(8, 'method helps') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fog, 1, { at: voice.on(8, 'not') - 0.1, dur: 0.9, ease: ease.move });

  // line 9 — the two become the one ribbon; the belief before and after the cool-tomato turn; credit
  const merge = tl.channel('merge', 0);
  const gauge2 = tl.channel('gauge2', 0);
  const answer = tl.channel('answer', 0);
  const climb = tl.channel('climb', 0);
  const marks = tl.channel('marks', 0);
  const sizes = tl.channel('sizes', 0);
  const swell = tl.channel('swell', 0);
  const frost = tl.channel('frost', 0);
  const labels = tl.channel('labels', 0);
  tl.tween(fog, 0, { at: voice.at(9) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(sameScore, 0, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(estimate, 0, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(head, 0, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(helps, 0, { at: voice.at(9) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(spark, 0, { at: voice.at(9) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(merge, 1, { at: voice.at(9) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(gauge2, 1, { at: voice.at(9) + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(answer, 1, { at: voice.on(9, 'credit') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(marks, 1, { at: voice.on(9, 'how far') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(climb, 1, { at: voice.on(9, 'how far') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(sizes, 1, { at: voice.on(9, 'belief') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(labels, 1, { at: voice.on(9, 'like') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(swell, 1, { at: voice.on(9, 'cooled') - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(swell, 0, { at: voice.on(9, 'cooled') + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(frost, 1, { at: voice.on(9, 'cooled') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, tube, tubeX, alf, model, fillG, fillO, nameO, same, rivals, dotsIn, won3, won1, rivalIn, pairs2, shelf, tip, fit,
    lineG, numG, sparkHold,
    lineO, numO, dots, trend, chartOut, gauge, rel, notPct, proxy, rare, pairs, note, bank, match, trainOnly, longRib,
    short, qa, qaOurs, qaRiv, gapBr, built, qaOut, wins, sameScore, spark, estimate, head, helps, fog, merge, gauge2,
    answer, climb, marks, sizes, swell, frost, labels,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const tube = s.get(scene.tube);
  const TXv = s.get(scene.tubeX);
  const tip = s.get(scene.tip);
  const chartOut = s.get(scene.chartOut);
  const fillG = s.get(scene.fillG);
  const fillO = s.get(scene.fillO);
  const nameO = s.get(scene.nameO);

  // ── the tube, tipping into the chart's axis ──
  const tx = lerp(TXv, CX0, tip);
  const tTop = lerp(lerp(TBOT, TTOP, tube), CY0, tip);
  const tBot = lerp(TBOT, CY0 + 30 * PX_PT, tip);
  const tw = lerp(TW, 4, tip);
  const tubeO = clamp(tube * 3) * (1 - chartOut);
  const fillsO = 1 - clamp(tip * 1.6);
  const yG = lerp(TBOT, ty(GRPO), fillG);
  const yO = lerp(TBOT, ty(OURS), fillO);
  const glint = (life * 11) % 1;

  // ── the slope chart ──
  const lineG = s.get(scene.lineG);
  const lineO = s.get(scene.lineO);
  const gEnd: Pt = [cx(TURNS_SHOWN * lineG), cyv(SLOPE_GRPO * TURNS_SHOWN * lineG)];
  const oEnd: Pt = [cx(TURNS_SHOWN * lineO), cyv(SLOPE_OURS * TURNS_SHOWN * lineO)];
  const chartO = (1 - chartOut) * clamp(tip * 2 - 0.6);
  const dots = s.get(scene.dots);
  const bob = (i: number, k = 0) => Math.sin(life * Math.PI * 2 * 9 + i * 0.6 + k) * 2;

  // ── line 7: the long ribbon and the short row ──
  const longRib = s.get(scene.longRib);
  const qaOut = s.get(scene.qaOut);
  const short = s.get(scene.short);
  const built = s.get(scene.built);
  const qaO = 1 - qaOut;

  // ── lines 8 and 9: two winners, then the one ribbon ──
  const wins = s.get(scene.wins);
  const merge = s.get(scene.merge);
  const spark = s.get(scene.spark);
  const fog = s.get(scene.fog);
  const sizes = s.get(scene.sizes);
  const swell = s.get(scene.swell);
  const frost = s.get(scene.frost);
  const climb = s.get(scene.climb);
  const marks = s.get(scene.marks);
  const gauge2 = s.get(scene.gauge2);
  const ribbonEls = [];
  const sparkEls = [];
  if (wins > 0.01) {
    for (const row of [0, 1] as const) {
      // row 0: one turn did the work (it becomes the final ribbon); row 1: spread evenly (it merges into row 0). The two
      // rows have the same total bead area, as in chapter one.
      for (let i = 0; i < TURNS; i++) {
        const isC = i === COOL;
        const x0 = wx(i) + (1 - wins) * 60 * (row ? -1 : 1);
        const y0 = row ? WB_Y : WA_Y;
        const x = lerp(x0, rbx(i), merge);
        const y = lerp(y0, RY, merge) + bob(i, row * 2);
        const rStart = row ? 7.5 : isC ? 22 : 4;
        const rEnd = (beadDiam(i) / 2) * (isC ? 1 + 0.2 * swell : 1);
        const r = lerp(rStart, rEnd, row ? merge : sizes);
        const alpha = wins * (row ? 1 - merge : 1);
        if (alpha <= 0.01) continue;
        const up = CREDIT_PTS[i] >= 0;
        const col = row === 0 ? sizes : 0;
        ribbonEls.push(
          <Bead
            key={`${row}-${i}`}
            id={ID}
            x={x}
            y={y}
            r={r}
            o={0.95}
            alpha={alpha}
            hot={up ? col : 0}
            cold={up ? 0 : col}
            num={i + 1}
            numO={merge * (i === COOL ? 1 : 0)}
          />,
        );
        // the hint's gap lights the beads in pale slate-white: the one big turn in row 0, every turn in row 1
        const sp = spark * (row ? 0.55 : isC ? 1 : 0.12) * (1 - merge);
        if (sp > 0.01) {
          sparkEls.push(
            <g key={`s${row}-${i}`} opacity={sp}>
              <circle cx={x} cy={y} r={Math.max(r, 6) * 2.2} fill={`url(#${ID}-pale)`} />
              <circle cx={x} cy={y} r={r} fill={PALE} opacity={0.75} />
            </g>,
          );
        }
      }
    }
  }
  const fx = rbx(COOL);
  const rC = (beadDiam(COOL) / 2) * (1 + 0.2 * swell);
  const needle = lerp(B_BEFORE, B_AFTER, climb);

  return (
    <g>
      <Defs id={ID} />
      <defs>
        <radialGradient id={`${ID}-pale`}>
          <stop offset="0" stopColor={PALE} stopOpacity="0.55" />
          <stop offset="0.5" stopColor={PALE} stopOpacity="0.16" />
          <stop offset="1" stopColor={PALE} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${ID}-haze`}>
          <stop offset="0" stopColor="#c9d3e6" stopOpacity="0.2" />
          <stop offset="0.6" stopColor="#c9d3e6" stopOpacity="0.07" />
          <stop offset="1" stopColor="#c9d3e6" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ALFWorld, the model, the same budget */}
      <Label x={TXv} y={72} size={34} weight={700} o={s.get(scene.alf) * (1 - clamp(tip * 2))}>
        ALFWorld
      </Label>
      <Label x={TXv - TW / 2 - 18} y={TBOT - 6} size={22} anchor="end" color={DIM} weight={500} o={s.get(scene.model)}>
        Qwen2.5-7B-Instruct
      </Label>
      <Label x={TXv - TW / 2 - 18} y={TBOT - 34} size={22} anchor="end" color={DIM} weight={500} o={s.get(scene.same)}>
        same data and budget
      </Label>

      {/* the tube */}
      <circle cx={TXv} cy={300} r={260} fill={`url(#${ID}-haze)`} opacity={tubeO * fillsO * 0.8} />
      {tubeO > 0.01 && (
        <g opacity={tubeO}>
          <rect x={tx - tw / 2} y={tTop} width={tw} height={Math.max(0, tBot - tTop)} rx={Math.min(18, tw / 2)} fill="#121a2a" stroke={INK} strokeOpacity={0.55} strokeWidth={2} />
          {fillsO > 0.01 && (
            <g opacity={fillsO}>
              <rect x={tx - tw / 2 + 5} y={yG} width={tw / 2 - 7} height={Math.max(0, TBOT - yG - 5)} rx={6} fill={SLATE} opacity={fillG > 0 ? 0.85 : 0} />
              <rect x={tx + 2} y={yO} width={tw / 2 - 7} height={Math.max(0, TBOT - yO - 5)} rx={6} fill={`url(#${ID}-hot)`} opacity={fillO > 0 ? 1 : 0} />
              {fillO > 0.01 && <circle cx={tx + tw / 4} cy={yO} r={30} fill={`url(#${ID}-glow)`} />}
              <rect x={tx - tw / 2 + 3} y={lerp(TBOT, TTOP, glint)} width={tw - 6} height={3} fill="#ffffff" opacity={0.25 * Math.sin(glint * Math.PI)} />
              {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((v) => (
                <line key={v} x1={tx + tw / 2} y1={ty(v)} x2={tx + tw / 2 + (v % 50 ? 6 : 12)} y2={ty(v)} stroke={INK} strokeOpacity={v % 50 ? 0.3 : 0.6} strokeWidth={1.5} />
              ))}
              <rect x={tx - tw / 2 + 8} y={tTop + 10} width={8} height={Math.max(0, tBot - tTop - 20)} rx={4} fill="#ffffff" opacity={0.07} />
            </g>
          )}
        </g>
      )}
      <g opacity={tubeO * fillsO}>
        <Label x={TXv + TW / 2 + 20} y={ty(100) + 8} size={22} anchor="start" color={DIM} weight={500} o={tube * (1 - nameO)}>
          100%
        </Label>
        <Label x={TXv + TW / 2 + 20} y={ty(50) + 8} size={22} anchor="start" color={DIM} weight={500} o={tube * (1 - nameO)}>
          50%
        </Label>
        <Label x={TXv - TW / 2 - 18} y={ty(GRPO) - 2} size={28} anchor="end" color={INK} o={clamp(fillG * 3)}>
          GRPO
        </Label>
        <Label x={TXv - TW / 2 - 18} y={ty(GRPO) + 40} size={40} anchor="end" weight={700} color={INK} o={clamp(fillG * 2 - 1)}>
          81.2%
        </Label>
        <Label x={TXv + TW / 2 + 70} y={ty(OURS) - 8} size={30} anchor="start" weight={700} color={ACCENT} o={nameO}>
          AgentOPSD
        </Label>
        <Label x={TXv + TW / 2 + 70} y={ty(OURS) + 58} size={64} anchor="start" weight={800} color={ACCENT} o={clamp(fillO * 2 - 1)}>
          89.1%
        </Label>
      </g>

      {/* the rivals that use the same gap, how each uses it, and the overall scores at both model sizes */}
      {s.get(scene.rivals) > 0.01 && (
        <g opacity={s.get(scene.rivals)}>
          <Label x={DOT_X0 + 3.5 * DOT_SP} y={204} size={24} color={DIM} weight={600} o={s.get(scene.dotsIn)}>
            overall scores, 3B and 7B
          </Label>
          {RIVALS.map((rv, r) => {
            const isClose = r === 3;
            const nameO = s.get(scene.rivalIn[r]);
            const won = isClose ? s.get(scene.won1) : s.get(scene.won3);
            return (
              <g key={rv.name} opacity={nameO}>
                <Label x={DOT_X0 - 26} y={rv.y + 9} size={26} anchor="end">
                  {rv.name}
                </Label>
                {rv.what && (
                  <Label x={DOT_X0 - 26} y={rv.y + 36} size={22} anchor="end" color={DIM} weight={500}>
                    {rv.what}
                  </Label>
                )}
                <g opacity={s.get(scene.dotsIn)}>
                  {Array.from({ length: 8 }, (_, i) => {
                    const lit = i < rv.n ? clamp(won * (rv.n + 2) - i) : 0;
                    const notWon = i >= rv.n ? won : 0;
                    return (
                      <g key={i}>
                        <circle cx={DOT_X0 + i * DOT_SP} cy={rv.y} r={10} fill="none" stroke={SLATE} strokeWidth={1.5} />
                        {lit > 0.01 && <circle cx={DOT_X0 + i * DOT_SP} cy={rv.y} r={10 * lit} fill={`url(#${ID}-hot)`} />}
                        {notWon > 0.01 && <circle cx={DOT_X0 + i * DOT_SP} cy={rv.y} r={7} fill={SLATE} opacity={notWon} />}
                      </g>
                    );
                  })}
                </g>
                <Label x={DOT_X0 + 7 * DOT_SP + 26} y={rv.y + 10} size={28} anchor="start" weight={700} color={ACCENT} o={won}>
                  {isClose ? '6 of 8' : '8 of 8'}
                </Label>
              </g>
            );
          })}
        </g>
      )}

      {/* the slope chart: change in household success per extra turn */}
      {chartO > 0.01 && (
        <g opacity={chartO}>
          <line x1={CX0} y1={CY0} x2={cx(TURNS_SHOWN) + 10} y2={CY0} stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="6 6" />
          <line x1={CX0} y1={X_AX} x2={cx(TURNS_SHOWN) + 10} y2={X_AX} stroke={SLATE} strokeOpacity={0.7} strokeWidth={1.5} />
          {[0, -10, -20, -30].map((v) => (
            <g key={v}>
              <line x1={CX0 - 6} y1={cyv(v)} x2={CX0} y2={cyv(v)} stroke={SLATE} strokeWidth={1.5} />
              <Label x={CX0 - 14} y={cyv(v) + 7} size={20} anchor="end" color={DIM} weight={500}>
                {v === 0 ? '0' : `−${-v}`}
              </Label>
            </g>
          ))}
          {Array.from({ length: TURNS_SHOWN + 1 }, (_, n) => (
            <g key={n}>
              <line x1={cx(n)} y1={X_AX} x2={cx(n)} y2={X_AX + 6} stroke={SLATE} strokeWidth={1.5} />
              <Label x={cx(n)} y={X_AX + 26} size={20} color={DIM} weight={500}>
                {n}
              </Label>
            </g>
          ))}
          <Label x={CX0 - 40} y={CY0 - 30} size={22} anchor="start" color={DIM} weight={600}>
            change in success, points
          </Label>
          <Label x={cx(5)} y={X_AX + 54} size={22} color={DIM} weight={600}>
            extra turns
          </Label>
          <Label x={cx(5)} y={X_AX + 80} size={20} color={DIM} weight={500} o={s.get(scene.numG)}>
            straight lines drawn from the two slopes
          </Label>
          {lineG > 0.01 && <line x1={CX0} y1={CY0} x2={gEnd[0]} y2={gEnd[1]} stroke={SLATE} strokeWidth={6} strokeLinecap="round" />}
          {lineO > 0.01 && <line x1={CX0} y1={CY0} x2={oEnd[0]} y2={oEnd[1]} stroke={ACCENT} strokeWidth={6} strokeLinecap="round" />}
          <g opacity={s.get(scene.numG)}>
            <Label x={cx(TURNS_SHOWN) + 18} y={cyv(SLOPE_GRPO * TURNS_SHOWN) - 22} size={26} anchor="start">
              GRPO
            </Label>
            <Label x={cx(TURNS_SHOWN) + 18} y={cyv(SLOPE_GRPO * TURNS_SHOWN) + 12} size={28} anchor="start" weight={700}>
              −2.91 points / extra turn
            </Label>
          </g>
          <g opacity={s.get(scene.numO)}>
            <Label x={cx(TURNS_SHOWN) + 18} y={cyv(SLOPE_OURS * TURNS_SHOWN) - 22} size={26} anchor="start" color={ACCENT}>
              AgentOPSD
            </Label>
            <Label x={cx(TURNS_SHOWN) + 18} y={cyv(SLOPE_OURS * TURNS_SHOWN) + 12} size={28} anchor="start" weight={700} color={ACCENT}>
              −0.54 points / extra turn
            </Label>
          </g>
          {/* in the bare space right of the lines' ends; in line 4 it gives way to the plainer 'a trend, not a law' */}
          <g opacity={s.get(scene.fit) * (1 - clamp(s.get(scene.trend) * 2.4))}>
            <Label x={cx(TURNS_SHOWN) + 18} y={252} size={26} anchor="start" weight={700}>
              a trend across
            </Label>
            <Label x={cx(TURNS_SHOWN) + 18} y={284} size={26} anchor="start" weight={700}>
              6 task types, not a law
            </Label>
          </g>
          {/* the six task types */}
          <g opacity={s.get(scene.fit)}>
            {TASKS.map((t, i) => (
              <g key={t}>
                <rect x={taskX[i] - taskW(t) / 2} y={TASK_Y - 16} width={taskW(t)} height={32} rx={16} fill={dots > 0.01 ? GAUGE : '#1a1f2b'} fillOpacity={0.15 + 0.35 * dots} stroke={dots > 0.01 ? GAUGE : SLATE} strokeOpacity={0.6 + 0.4 * dots} strokeWidth={1.5} />
                <Label x={taskX[i]} y={TASK_Y + 7} size={20} weight={600} color={INK}>
                  {t}
                </Label>
              </g>
            ))}
          </g>
          <Label x={cx(5)} y={TASK_Y + 46} size={22} color={INK} weight={500} o={dots}>
            each line is fitted to these six task types
          </Label>
          <Label x={cx(TURNS_SHOWN) + 18} y={270} size={28} anchor="start" weight={700} color={INK} o={clamp(s.get(scene.trend) * 2.4 - 1.4)}>
            a trend, not a law
          </Label>
        </g>
      )}

      {/* relative support: the gauge without its percents */}
      {s.get(scene.gauge) > 0.01 && (
        <g opacity={s.get(scene.gauge)}>
          <circle cx={360} cy={300} r={190} fill={`url(#${ID}-haze)`} />
          <Gauge id={ID} x={360} top={140} bot={460} value={0.62 + 0.02 * Math.sin(life * Math.PI * 2 * 10)} grow={s.get(scene.gauge)} />
          <Label x={360} y={116} size={28} color={GAUGE}>
            belief
          </Label>
          {[
            [0, '0%'],
            [0.5, '50%'],
            [1, '100%'],
          ].map(([u, t]) => (
            <g key={String(t)} opacity={1 - s.get(scene.notPct)}>
              <Label x={330} y={460 - 320 * Number(u) + 8} size={22} anchor="end" color={DIM} weight={500}>
                {String(t)}
              </Label>
            </g>
          ))}
          <Label x={410} y={300} size={32} weight={700} anchor="start" o={s.get(scene.rel)}>
            relative support
          </Label>
          <Label x={410} y={336} size={24} anchor="start" color={DIM} o={s.get(scene.notPct)}>
            not a true chance
          </Label>
        </g>
      )}

      {/* the gap: a proxy beside the true evidence it stands in for; exact only when success is rare */}
      <g opacity={s.get(scene.sparkHold)}>
        <rect x={PROXY_X - 13} y={PR_TOP} width={26} height={PR_BOT - PR_TOP} rx={6} fill={PALE} />
        <Label x={PROXY_X} y={PR_BOT + 34} size={28} weight={700} color={PALE}>
          a proxy
        </Label>
      </g>
      {s.get(scene.proxy) > 0.01 && (
        <g opacity={s.get(scene.proxy)}>
          <rect x={TRUE_X - 13} y={PR_TOP - 12 - 5 * Math.sin(life * Math.PI * 2 * 8)} width={26} height={PR_BOT - PR_TOP + 12} rx={6} fill="none" stroke={INK} strokeOpacity={0.8} strokeWidth={2} strokeDasharray="7 6" />
          <Label x={TRUE_X + 30} y={PR_TOP + 60} size={24} anchor="start" color={INK} weight={600}>
            the true evidence
          </Label>
          <Label x={TRUE_X + 30} y={PR_TOP + 88} size={22} anchor="start" color={DIM} weight={500}>
            (can't be measured)
          </Label>
          <Label x={960} y={150} size={28} weight={700} color={INK} o={s.get(scene.rare)}>
            closest to exact when success is rare
          </Label>
          {s.get(scene.pairs) > 0.01 && (
            <g opacity={s.get(scene.pairs)}>
              {/* rare: the proxy and the true evidence match, turn by turn */}
              {[34, 52, 22].map((h, i) => {
                const x = 1066 + i * 34;
                return (
                  <g key={`r${i}`}>
                    <rect x={x - 11} y={292 - h} width={10} height={h} rx={2} fill={PALE} />
                    <rect x={x + 1} y={292 - h} width={10} height={h} rx={2} fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="3 3" />
                  </g>
                );
              })}
              <Label x={1100} y={320} size={22} color={INK} weight={600}>
                rare: bars match
              </Label>
            </g>
          )}
          {s.get(scene.pairs2) > 0.01 && (
            <g opacity={s.get(scene.pairs2)}>
              {/* common: a little off, but the same sign and the same order */}
              {[
                [34, 28],
                [52, 44],
                [22, 18],
              ].map(([h, hp], i) => {
                const x = 1066 + i * 34;
                return (
                  <g key={`c${i}`}>
                    <rect x={x - 11} y={412 - hp} width={10} height={hp} rx={2} fill={PALE} />
                    <rect x={x + 1} y={412 - h} width={10} height={h} rx={2} fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="3 3" />
                  </g>
                );
              })}
              <Label x={1100} y={440} size={22} color={INK} weight={600}>
                common: same sign, ranking
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the skill bank */}
      {s.get(scene.note) > 0.01 && (
        <g opacity={clamp(s.get(scene.note) * 1.5)} transform={`translate(${(1 - s.get(scene.note)) * -260} 0)`}>
          {Array.from({ length: SHELF_N }, (_, j) => SHELF_N - j).map((k) => {
            // note k lands when the shelf reaches it, dropping in from above
            const a = clamp(s.get(scene.shelf) * SHELF_N - (k - 1));
            if (a <= 0.01) return null;
            return <Note key={k} x={400 + k * 50} y={230 - k * 10 - (1 - a) * 40} w={330} h={84} o={a * (0.92 - 0.06 * k)} />;
          })}
          <Note x={400} y={230} w={330} h={84}>
            <text x={400} y={226} textAnchor="middle" fontFamily={MONO} fontSize={24} fill="#3b2f19">
              <tspan fill={s.get(scene.match) > 0.5 ? '#b2401c' : '#3b2f19'}>cool</tspan> it in the fridge
            </text>
            <text x={400} y={258} textAnchor="middle" fontFamily={MONO} fontSize={20} fill="#8a4b2a" opacity={s.get(scene.trainOnly)}>
              training only
            </text>
          </Note>
          <Label x={400} y={100} size={28} weight={700} o={s.get(scene.bank)}>
            hints come from a skill bank
          </Label>
          <g opacity={s.get(scene.match)}>
            <rect x={232} y={372} width={336} height={48} rx={10} fill="#1a1f2b" stroke={SLATE} />
            <text x={400} y={404} textAnchor="middle" fontFamily={MONO} fontSize={24} fill={INK}>
              task: <tspan fill={ACCENT}>cool</tspan> the tomato
            </text>
            <line x1={364} y1={372} x2={lerp(364, 278, s.get(scene.match))} y2={lerp(372, 240, s.get(scene.match))} stroke={ACCENT} strokeWidth={3} strokeDasharray="5 5" />
            <Label x={592} y={330} size={24} anchor="start" color={DIM} weight={500}>
              matched by keyword
            </Label>
          </g>
        </g>
      )}

      {/* short tasks: four turns vs fifty, to scale; the 7B Search-QA average, zoomed in (the axis starts at 47) */}
      {qaO > 0.01 && short > 0.01 && (
        <g opacity={qaO}>
          <g opacity={short}>
            {[0, 1, 2, 3].map((i) => (
              <Bead key={i} id={ID} x={TR_X0 + i * TR_SP} y={QA_ROW_Y} r={TR_R} o={lerp(0.9, 0.5, built)} alpha={lerp(1, 0.55, built)} />
            ))}
            <Label x={TR_X0 + 3 * TR_SP + 24} y={QA_ROW_Y + 8} size={24} anchor="start" color={INK} weight={600}>
              Search-QA: 4 turns
            </Label>
          </g>
          {Array.from({ length: 50 }, (_, i) => {
            const a = clamp(longRib * 50 * 0.5 - i * 0.5 + 1);
            if (a <= 0.01) return null;
            return <Bead key={i} id={ID} x={TR_X0 + i * TR_SP} y={HH_ROW_Y} r={TR_R} o={lerp(0.6, 1, built)} alpha={a} warm={built * 0.9} halo={0.4} />;
          })}
          <Label x={TR_X0 - 8} y={HH_ROW_Y - 22} size={24} anchor="start" color={built > 0.5 ? INK : DIM} weight={600} o={longRib}>
            household: 50
          </Label>
          <Label x={TR_X0 + 49 * TR_SP + 10} y={HH_ROW_Y - 22} size={24} anchor="end" weight={700} color={LAMP} o={built}>
            built for long tasks
          </Label>
          {/* the zoomed strip */}
          {s.get(scene.qa) > 0.01 && (
            <g opacity={s.get(scene.qa)} transform={`translate(0 ${(1 - s.get(scene.qa)) * 40})`}>
              <Label x={600} y={276} size={26} color={INK} weight={700}>
                7B, Search-QA average, all questions (%)
              </Label>
              <line x1={ST_X0 - 30} y1={ST_Y} x2={ST_X1 + 30} y2={ST_Y} stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
              <path d={`M${ST_X0 - 40},${ST_Y + 8} l6,-16 M${ST_X0 - 32},${ST_Y + 8} l6,-16`} stroke={INK} strokeOpacity={0.7} strokeWidth={2} />
              {[47, 48, 49, 50].map((v) => (
                <g key={v}>
                  <line x1={sx(v)} y1={ST_Y} x2={sx(v)} y2={ST_Y + 8} stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
                  <Label x={sx(v)} y={ST_Y + 30} size={20} color={DIM} weight={600}>
                    {v}
                  </Label>
                </g>
              ))}
              <Label x={ST_X0 - 44} y={ST_Y + 60} size={20} anchor="start" color={DIM} weight={500}>
                axis starts at 47
              </Label>
              {/* the next rival, further back */}
              <circle cx={sx(48.2)} cy={ST_Y} r={8} fill={SLATE} />
              <Label x={sx(48.2)} y={ST_Y - 22} size={24} color={DIM} weight={600}>
                next: StepOPSD 48.2
              </Label>
            </g>
          )}
          {s.get(scene.qaOurs) > 0.01 && (
            <g opacity={s.get(scene.qaOurs)}>
              <circle cx={sx(49.2)} cy={ST_Y} r={10} fill={ACCENT} />
              <Label x={sx(49.2) + 16} y={ST_Y - 22} size={28} anchor="start" weight={700} color={ACCENT}>
                49.2 AgentOPSD
              </Label>
            </g>
          )}
          {s.get(scene.qaRiv) > 0.01 && (
            <g opacity={s.get(scene.qaRiv)}>
              <circle cx={sx(49.0)} cy={ST_Y} r={9} fill={INK} />
              <Label x={sx(49.0) - 12} y={ST_Y + 58} size={24} anchor="end" weight={600} color={INK}>
                49.0 RLSD
              </Label>
              <Label x={sx(49.0) - 12} y={ST_Y + 86} size={24} anchor="end" weight={600} color={INK}>
                49.0 SDAR
              </Label>
            </g>
          )}
          {s.get(scene.gapBr) > 0.01 && (
            <g opacity={s.get(scene.gapBr)}>
              <path d={`M${sx(49.0)},${ST_Y - 18} L${sx(49.0)},${ST_Y - 26} L${sx(49.2)},${ST_Y - 26} L${sx(49.2)},${ST_Y - 18}`} fill="none" stroke={INK} strokeWidth={2} />
              <Label x={(sx(49.0) + sx(49.2)) / 2 - 6} y={ST_Y - 36} size={24} weight={800} color={INK}>
                0.2
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the two winners, under one 'win', and then the one ribbon */}
      {ribbonEls}
      {sparkEls}
      <g opacity={wins * (1 - merge)}>
        <Label x={wx(0) - 20} y={WA_Y - 46} size={26} anchor="start">
          one turn did the work
        </Label>
        <Label x={wx(0) - 20} y={WB_Y - 36} size={26} anchor="start">
          spread evenly
        </Label>
        <path d={`M${wx(TURNS - 1) + 36},${WA_Y} L${wx(TURNS - 1) + 48},${WA_Y} L${wx(TURNS - 1) + 48},${WB_Y} L${wx(TURNS - 1) + 36},${WB_Y}`} fill="none" stroke={GOOD} strokeWidth={2.5} />
        <Label x={wx(TURNS - 1) + 60} y={(WA_Y + WB_Y) / 2 + 9} size={28} anchor="start" weight={700} color={GOOD}>
          win
        </Label>
        <Example x={wx(TURNS - 1) + 20} y={WB_Y + 50} anchor="end" text="chapter one's example" />
      </g>
      <Label x={640} y={112} size={34} weight={700} o={s.get(scene.sameScore) * (1 - merge)}>
        same score, different turns
      </Label>
      <g opacity={s.get(scene.head) * (1 - merge)}>
        <Label x={760} y={182} size={36} anchor="start" weight={800} color={ACCENT}>
          89.1%
        </Label>
        <Label x={884} y={182} size={26} anchor="start" weight={600} color={INK} o={s.get(scene.helps)}>
          the method helps
        </Label>
      </g>
      {fog > 0.01 && (
        <g opacity={fog * (1 - merge)}>
          <ellipse cx={wx(5.5)} cy={(WA_Y + WB_Y) / 2} rx={480} ry={110} fill={`url(#${ID}-haze)`} />
        </g>
      )}
      <Label x={wx(5.5)} y={(WA_Y + WB_Y) / 2 - 8} size={26} weight={700} color={PALE} o={s.get(scene.estimate) * (1 - merge)}>
        an estimate
      </Label>
      <Label x={wx(5.5)} y={(WA_Y + WB_Y) / 2 + 26} size={26} weight={600} color={INK} o={fog * (1 - merge)}>
        not a check of each credit
      </Label>

      {/* the belief, before and after the cool-tomato turn */}
      <Gauge id={ID} x={GX} top={GTOP} bot={GBOT} value={needle} grow={gauge2} o={gauge2} />
      <Label x={GX} y={GTOP - 24} size={28} color={GAUGE} o={gauge2}>
        belief
      </Label>
      {marks > 0.01 && (
        <g opacity={marks}>
          <circle cx={GX + 44} cy={gy(B_BEFORE)} r={7} fill="#0b0d12" stroke={ACCENT} strokeWidth={3} />
          <circle cx={GX + 44} cy={gy(needle)} r={7} fill={ACCENT} />
          <Bracket x={GX + 60} y0={gy(B_BEFORE)} y1={gy(needle)} side={1} color={ACCENT} />
          <Label x={GX + 74} y={(gy(B_BEFORE) + gy(B_AFTER)) / 2 + 10} size={28} anchor="start" weight={800} color={ACCENT} o={climb}>
            credit +53.4 points
          </Label>
          <Label x={GX + 36} y={gy(B_BEFORE) + 32} size={22} anchor="start" color={INK} weight={600}>
            29.3%
          </Label>
          <Label x={GX + 36} y={gy(B_AFTER) - 16} size={22} anchor="start" color={INK} weight={600} o={climb}>
            82.7%
          </Label>
        </g>
      )}
      {/* the tomato, 40 px above the bead that cooled it */}
      {frost > 0.01 && (
        <g opacity={frost}>
          <circle cx={fx} cy={RY - rC - 62 + bob(COOL)} r={40} fill="#cfeeff" opacity={0.1 * frost} />
          <Tomato id={ID} x={fx} y={RY - rC - 62 + bob(COOL)} r={22 * (0.7 + 0.3 * frost)} />
          <ellipse cx={fx} cy={RY - rC - 62 + bob(COOL)} rx={25} ry={23} fill="none" stroke="#e6f7ff" strokeWidth={2} opacity={0.7 * frost} />
        </g>
      )}
      <Label x={fx} y={RY + 58} size={28} weight={700} o={s.get(scene.labels)}>
        {BEAD_NAMES[COOL]}
      </Label>
      <Label x={rbx(BATH)} y={RY + 46} size={24} color={DIM} o={s.get(scene.labels)}>
        {BEAD_NAMES[BATH]}
      </Label>
      <Label x={rbx(BATH)} y={RY - 18} size={22} weight={700} color={COLD} o={s.get(scene.labels)}>
        −0.9
      </Label>
      <Label x={720} y={104} size={40} weight={700} o={s.get(scene.answer)}>
        credit = how far the belief moved
      </Label>
      <Label x={720} y={146} size={24} color={DIM} weight={500} o={sizes}>
        bigger bead = moved it more
      </Label>
      <Example x={720} y={176} o={sizes} text="an example" />
    </g>
  );
}
export const vizScene = () => scene;
