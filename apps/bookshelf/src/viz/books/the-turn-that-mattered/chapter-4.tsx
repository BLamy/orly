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
  COOL,
  DIM,
  Defs,
  Example,
  GAUGE,
  GOOD,
  Gauge,
  INK,
  Label,
  MONO,
  Note,
  SLATE,
  TURNS,
  Tomato,
  beadR,
  clamp,
  creditSize,
  lerp,
  pathD,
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
// overall scores won (Section 3.2): three rivals 8 of 8, the close rival 6 of 8
const DOT_X0 = 900;
const DOT_SP = 28;
const RIVALS: { name: string; y: number; n: number }[] = [
  { name: 'GRPO+OPSD', y: 206, n: 8 },
  { name: 'Skill-SD', y: 250, n: 8 },
  { name: 'RLSD', y: 294, n: 8 },
  { name: 'SDAR', y: 378, n: 6 },
];
// the slope chart: success lost per extra turn
const CX0 = 200;
const CY0 = 150;
const PX_TURN = 70;
const PX_PT = 10.5;
const TURNS_SHOWN = 10;
const SLOPE_GRPO = -2.91;
const SLOPE_OURS = -0.54;
const cx = (n: number) => CX0 + n * PX_TURN;
const cyv = (pts: number) => CY0 - pts * PX_PT;
// task types around each fit: a sketch, not data
const DOTS_AT = [1.5, 3, 4.5, 6, 7.5, 9];
const JIT_G = [2.2, -1.8, 1.4, -2.6, 2.0, -1.2];
const JIT_O = [-1.0, 1.3, -0.8, 1.1, -1.4, 0.9];
// short tasks (line 7): a four-turn row beside the long ribbon, and a 0-100 ruler for the 7B Search-QA average
const QA_X = 900;
const QA_TOP = 140;
const QA_BOT = 440;
const qy = (v: number) => QA_BOT - (v / 100) * (QA_BOT - QA_TOP);
const LR_X0 = 150;
const LR_SP = 40;
const LR_Y = 400;
// chapter one's two winners (line 8), then the one ribbon (line 9)
const W_SP = 72;
const wx = (i: number) => 220 + i * W_SP;
const WA_Y = 230;
const WB_Y = 370;
const RY = 400;
const RSP = 72;
const RB = beadR(RSP);
const rbx = (i: number) => 300 + i * RSP;
const GX = 150;
const GTOP = 170;
const GBOT = 470;
const gy = (u: number) => GBOT - (GBOT - GTOP) * u;
const B_BEFORE = BELIEF[COOL];
const B_AFTER = BELIEF[COOL + 1];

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

  // line 2 — rivals using the same teacher gap: 8 of 8 against three, 6 of 8 against the close one
  const rivals = tl.channel('rivals', 0);
  const won3 = tl.channel('won3', 0);
  const close = tl.channel('close', 0);
  const won1 = tl.channel('won1', 0);
  tl.tween(tubeX, TX, { at: voice.on(2, 'other') - 0.3, dur: 1.1, ease: ease.move });
  tl.tween(rivals, 1, { at: voice.on(2, 'other') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(won3, 1, { at: voice.on(2, 'every') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(close, 1, { at: voice.on(2, 'close') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(won1, 1, { at: voice.on(2, 'most') - 0.1, dur: 0.8, ease: ease.move });

  // line 3 — the tube tips into an axis; a fit across six task types: success lost per extra turn
  const tip = tl.channel('tip', 0);
  const fit = tl.channel('fit', 0);
  const lineG = tl.channel('lineG', 0);
  const numG = tl.channel('numG', 0);
  const lineO = tl.channel('lineO', 0);
  const numO = tl.channel('numO', 0);
  tl.tween(rivals, 0, { at: voice.at(3) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(same, 0, { at: voice.at(3) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(model, 0, { at: voice.at(3) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(tip, 1, { at: voice.on(3, 'Long') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(fit, 1, { at: voice.on(3, 'Across') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lineG, 1, { at: voice.on(3, 'GRPO') - 0.1, dur: 1.3, ease: ease.draw });
  tl.tween(numG, 1, { at: voice.on(3, 'two') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lineO, 1, { at: voice.on(3, 'new') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(numO, 1, { at: voice.on(3, 'zero') - 0.1, dur: 0.6, ease: ease.enter });

  // line 4 — six task types under each line: a trend, not a law
  const dots = tl.channel('dots', 0);
  const haze = tl.channel('haze', 0);
  const trend = tl.channel('trend', 0);
  tl.tween(dots, 1, { at: voice.on(4, 'handful') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(haze, 1, { at: voice.on(4, 'trend') - 0.3, dur: 0.9, ease: ease.move });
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
  tl.tween(notPct, 1, { at: voice.on(5, 'not') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(proxy, 1, { at: voice.on(5, 'proxy') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(rare, 1, { at: voice.on(5, 'needs') - 0.1, dur: 0.6, ease: ease.enter });

  // line 6 — the hint comes from a bank of skill notes, matched by keywords, training only
  const note = tl.channel('note', 0);
  const bank = tl.channel('bank', 0);
  const match = tl.channel('match', 0);
  const trainOnly = tl.channel('trainOnly', 0);
  tl.tween(gauge, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(rel, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(rare, 0, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(note, 1, { at: voice.on(6, 'hint') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(bank, 1, { at: voice.on(6, 'bank') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(match, 1, { at: voice.on(6, 'matched') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(trainOnly, 1, { at: voice.on(6, 'only') - 0.1, dur: 0.5, ease: ease.enter });

  // line 7 — the 7B model on short Search-QA tasks: four turns at most; a thin edge; built for long tasks
  const longRib = tl.channel('longRib', 0);
  const short = tl.channel('short', 0);
  const qa = tl.channel('qa', 0);
  const qaOurs = tl.channel('qaOurs', 0);
  const qaRiv = tl.channel('qaRiv', 0);
  const built = tl.channel('built', 0);
  tl.tween(note, 0, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(bank, 0, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(match, 0, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(trainOnly, 0, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(proxy, 0, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(longRib, 1, { at: voice.at(7) + 0.2, dur: 0.9, ease: ease.enter });
  tl.tween(short, 1, { at: voice.on(7, 'short') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(qa, 1, { at: voice.on(7, 'seven') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(qaOurs, 1, { at: voice.on(7, 'leads') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(qaRiv, 1, { at: voice.on(7, 'two') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(built, 1, { at: voice.on(7, 'built') - 0.1, dur: 0.8, ease: ease.move });

  // line 8 — chapter one's two winners: the score can't tell them apart; the hint's gap estimates, it doesn't check
  const qaOut = tl.channel('qaOut', 0);
  const wins = tl.channel('wins', 0);
  const sameScore = tl.channel('sameScore', 0);
  const spark = tl.channel('spark', 0);
  const fog = tl.channel('fog', 0);
  tl.tween(qaOut, 1, { at: voice.at(8) - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(wins, 1, { at: voice.at(8), dur: 1.0, ease: ease.move });
  tl.tween(sameScore, 1, { at: voice.on(8, "can't") - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(spark, 1, { at: voice.on(8, "hint's") - 0.1, dur: 0.9, ease: ease.move });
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
  tl.tween(merge, 1, { at: voice.at(9) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(gauge2, 1, { at: voice.at(9) + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(answer, 1, { at: voice.on(9, 'credit') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(marks, 1, { at: voice.on(9, 'how far') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(climb, 1, { at: voice.on(9, 'how far') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(sizes, 1, { at: voice.on(9, 'belief') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(labels, 1, { at: voice.on(9, 'like') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(swell, 1, { at: voice.on(9, 'cooled') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(frost, 1, { at: voice.on(9, 'tomato') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, tube, tubeX, alf, model, fillG, fillO, nameO, same, rivals, won3, close, won1, tip, fit, lineG, numG, lineO,
    numO, dots, haze, trend, chartOut, gauge, rel, notPct, proxy, rare, note, bank, match, trainOnly, longRib, short, qa,
    qaOurs, qaRiv, built, qaOut, wins, sameScore, spark, fog, merge, gauge2, answer, climb, marks, sizes, swell, frost,
    labels,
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
  const haze = s.get(scene.haze);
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
  if (wins > 0.01) {
    for (const row of [0, 1] as const) {
      // row 0: one turn did the work (it becomes the final ribbon); row 1: spread evenly (it merges into row 0)
      for (let i = 0; i < TURNS; i++) {
        const isC = i === COOL;
        const x0 = wx(i) + (1 - wins) * 60 * (row ? -1 : 1);
        const y0 = row ? WB_Y : WA_Y;
        const x = lerp(x0, rbx(i), merge);
        const y = lerp(y0, RY, merge) + bob(i, row * 2);
        const rStart = row ? RB * 0.72 : RB * (isC ? 1.55 : 0.5);
        const rEnd = RB * lerp(1, creditSize(i), sizes) * (isC ? 1 + 0.25 * swell : 1);
        const r = lerp(rStart, rEnd, merge);
        const sp = row ? spark * 0.45 : isC ? spark : spark * 0.08;
        const alpha = wins * (row ? 1 - merge : 1);
        if (alpha <= 0.01) continue;
        ribbonEls.push(
          <Bead
            key={`${row}-${i}`}
            id={ID}
            x={x}
            y={y}
            r={r}
            o={i === BATH && merge > 0.5 ? lerp(1, 0.45, merge) : 0.95}
            alpha={alpha}
            hot={Math.max(sp * (1 - merge), isC && row === 0 ? swell : 0)}
            num={i + 1}
            numO={merge * (i === COOL || i === BATH ? 1 : 0)}
          />,
        );
      }
    }
  }
  const fx = rbx(COOL);
  const rC = RB * lerp(1, creditSize(COOL), sizes) * (1 + 0.25 * swell);
  const needle = lerp(B_BEFORE, B_AFTER, climb);

  return (
    <g>
      <Defs id={ID} />
      <defs>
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

      {/* overall scores won against the rivals that use the same teacher gap */}
      {s.get(scene.rivals) > 0.01 && (
        <g opacity={s.get(scene.rivals)}>
          <Label x={DOT_X0 + 3.5 * DOT_SP - 40} y={150} size={24} color={DIM} weight={600}>
            overall scores won, 3B and 7B
          </Label>
          {RIVALS.map((rv, r) => {
            const isClose = r === 3;
            const rowO = isClose ? s.get(scene.close) : 1;
            const won = isClose ? s.get(scene.won1) : s.get(scene.won3);
            return (
              <g key={rv.name} opacity={rowO}>
                <Label x={DOT_X0 - 26} y={rv.y + 9} size={26} anchor="end">
                  {rv.name}
                </Label>
                {Array.from({ length: 8 }, (_, i) => {
                  const lit = i < rv.n ? clamp(won * (rv.n + 2) - i) : 0;
                  return (
                    <g key={i}>
                      <circle cx={DOT_X0 + i * DOT_SP} cy={rv.y} r={10} fill="none" stroke={SLATE} strokeWidth={1.5} />
                      {lit > 0.01 && <circle cx={DOT_X0 + i * DOT_SP} cy={rv.y} r={10 * lit} fill={`url(#${ID}-hot)`} />}
                    </g>
                  );
                })}
                <Label x={DOT_X0 + 7 * DOT_SP + 26} y={rv.y + 10} size={28} anchor="start" weight={700} color={ACCENT} o={won}>
                  {`${rv.n} of 8`}
                </Label>
              </g>
            );
          })}
          <Label x={DOT_X0 + 3.5 * DOT_SP} y={RIVALS[3].y - 30} size={22} color={DIM} weight={500} o={s.get(scene.close)}>
            the close rival
          </Label>
        </g>
      )}

      {/* the slope chart */}
      {chartO > 0.01 && (
        <g opacity={chartO}>
          <line x1={CX0} y1={CY0} x2={cx(TURNS_SHOWN) + 20} y2={CY0} stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="6 6" />
          <Label x={CX0 - 14} y={CY0 + 8} size={22} anchor="end" color={DIM} weight={500}>
            0
          </Label>
          <Label x={CX0 - 14} y={cyv(-30) + 8} size={22} anchor="end" color={DIM} weight={500}>
            −30
          </Label>
          <Label x={CX0} y={CY0 - 30} size={26} anchor="start" color={DIM}>
            success lost, points
          </Label>
          <Label x={cx(TURNS_SHOWN) + 20} y={CY0 - 16} size={24} anchor="end" color={DIM} weight={500}>
            turns a task needs →
          </Label>
          {/* the haze of a fit */}
          {haze > 0.01 && (
            <g opacity={haze}>
              <path d={pathD([[CX0, CY0 - 22], [cx(TURNS_SHOWN), cyv(SLOPE_GRPO * TURNS_SHOWN) - 34], [cx(TURNS_SHOWN), cyv(SLOPE_GRPO * TURNS_SHOWN) + 34], [CX0, CY0 + 22]], true)} fill={SLATE} opacity={0.16} />
              <path d={pathD([[CX0, CY0 - 22], [cx(TURNS_SHOWN), cyv(SLOPE_OURS * TURNS_SHOWN) - 30], [cx(TURNS_SHOWN), cyv(SLOPE_OURS * TURNS_SHOWN) + 30], [CX0, CY0 + 22]], true)} fill={ACCENT} opacity={0.12} />
            </g>
          )}
          {lineG > 0.01 && <line x1={CX0} y1={CY0} x2={gEnd[0]} y2={gEnd[1]} stroke={SLATE} strokeWidth={6} strokeLinecap="round" />}
          {lineO > 0.01 && <line x1={CX0} y1={CY0} x2={oEnd[0]} y2={oEnd[1]} stroke={ACCENT} strokeWidth={6} strokeLinecap="round" />}
          {dots > 0.01 &&
            DOTS_AT.map((n, i) => (
              <g key={i} opacity={clamp(dots * 8 - i)}>
                <circle cx={cx(n)} cy={cyv(SLOPE_GRPO * n + JIT_G[i])} r={8} fill={SLATE} stroke="#0b0d12" strokeWidth={1.5} />
                <circle cx={cx(n)} cy={cyv(SLOPE_OURS * n + JIT_O[i])} r={8} fill={ACCENT} stroke="#0b0d12" strokeWidth={1.5} />
              </g>
            ))}
          <g opacity={s.get(scene.numG)}>
            <Label x={cx(TURNS_SHOWN) + 18} y={cyv(SLOPE_GRPO * TURNS_SHOWN) - 22} size={26} anchor="start">
              GRPO
            </Label>
            <Label x={cx(TURNS_SHOWN) + 18} y={cyv(SLOPE_GRPO * TURNS_SHOWN) + 20} size={40} anchor="start" weight={700}>
              −2.91 / turn
            </Label>
          </g>
          <g opacity={s.get(scene.numO)}>
            <Label x={cx(TURNS_SHOWN) + 18} y={cyv(SLOPE_OURS * TURNS_SHOWN) - 24} size={26} anchor="start" color={ACCENT}>
              AgentOPSD
            </Label>
            <Label x={cx(TURNS_SHOWN) + 18} y={cyv(SLOPE_OURS * TURNS_SHOWN) + 20} size={40} anchor="start" weight={700} color={ACCENT}>
              −0.54 / turn
            </Label>
          </g>
          <Label x={CX0 + 30} y={410} size={28} anchor="start" o={s.get(scene.fit)}>
            a fit across 6 task types
          </Label>
          <Example x={CX0 + 30} y={440} anchor="start" text="the dots: a sketch, not data" o={dots} />
          <Label x={cx(6)} y={cyv(-9) + 10} size={44} weight={700} color={INK} o={s.get(scene.trend) * 0.9} italic>
            trend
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

      {/* the gap: a proxy for the real thing, exact only when success is rare */}
      {s.get(scene.proxy) > 0.01 && (
        <g opacity={s.get(scene.proxy)}>
          <rect x={900} y={250 - 6 * Math.sin(life * Math.PI * 2 * 8)} width={26} height={170} rx={13} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="7 6" />
          <rect x={846} y={262} width={26} height={158} rx={13} fill={ACCENT} />
          <circle cx={859} cy={262} r={30} fill={`url(#${ID}-glow)`} />
          <Label x={859} y={462} size={28} weight={700} color={ACCENT}>
            a proxy
          </Label>
          <Label x={945} y={322} size={24} anchor="start" color={INK} weight={600}>
            the real thing
          </Label>
          <Label x={945} y={352} size={22} anchor="start" color={DIM} weight={500} o={s.get(scene.rare)}>
            exact only when
          </Label>
          <Label x={945} y={378} size={22} anchor="start" color={DIM} weight={500} o={s.get(scene.rare)}>
            success is rare
          </Label>
        </g>
      )}

      {/* the skill bank */}
      {s.get(scene.note) > 0.01 && (
        <g opacity={s.get(scene.note)}>
          {[3, 2, 1].map((k) => (
            <Note key={k} x={400 + k * 14 * s.get(scene.bank)} y={230 - k * 14 * s.get(scene.bank)} w={330} h={84} o={s.get(scene.bank) * (0.5 + 0.12 * k)} />
          ))}
          <Note x={400} y={230} w={330} h={84}>
            <text x={400} y={226} textAnchor="middle" fontFamily={MONO} fontSize={24} fill="#3b2f19">
              <tspan fill={s.get(scene.match) > 0.5 ? '#b2401c' : '#3b2f19'}>cool</tspan> it in the fridge
            </text>
            <text x={400} y={258} textAnchor="middle" fontFamily={MONO} fontSize={20} fill="#8a4b2a" opacity={s.get(scene.trainOnly)}>
              training only
            </text>
          </Note>
          <Label x={400} y={142} size={28} weight={700} o={s.get(scene.bank)}>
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

      {/* short tasks: four turns at most, beside a long household attempt; a thin edge */}
      {longRib > 0.01 && qaO > 0.01 && (
        <g opacity={longRib * qaO}>
          {Array.from({ length: TURNS }, (_, i) => (
            <Bead key={i} id={ID} x={LR_X0 + i * LR_SP} y={LR_Y + bob(i)} r={16} o={lerp(0.55, 1, built)} warm={built * 0.85} halo={0.5} />
          ))}
          <Label x={LR_X0 - 14} y={LR_Y + 52} size={24} anchor="start" color={built > 0.5 ? INK : DIM} weight={600}>
            household: up to 50 turns
          </Label>
          <Label x={LR_X0 + 11.5 * LR_SP + 30} y={LR_Y + 8} size={26} anchor="start" weight={700} color={INK} o={built}>
            built for these
          </Label>
        </g>
      )}
      {short > 0.01 && qaO > 0.01 && (
        <g opacity={short * qaO}>
          {[0, 1, 2, 3].map((i) => (
            <Bead key={i} id={ID} x={LR_X0 + i * LR_SP} y={LR_Y - 120 + bob(i, 1)} r={16} o={0.9} />
          ))}
          <Label x={LR_X0 - 14} y={LR_Y - 68} size={24} anchor="start" color={INK} weight={600}>
            Search-QA: 4 turns at most
          </Label>
          <g opacity={s.get(scene.qa)}>
            <rect x={QA_X - 12} y={lerp(QA_BOT, QA_TOP, s.get(scene.qa))} width={24} height={Math.max(0, QA_BOT - lerp(QA_BOT, QA_TOP, s.get(scene.qa)))} rx={12} fill="#111827" stroke={INK} strokeOpacity={0.4} />
            <Label x={QA_X} y={QA_TOP - 46} size={26} color={INK} weight={700}>
              7B, Search-QA average
            </Label>
            <Label x={QA_X} y={QA_TOP - 16} size={22} color={DIM} weight={500}>
              100
            </Label>
            <Label x={QA_X} y={QA_BOT + 30} size={22} color={DIM} weight={500}>
              0
            </Label>
          </g>
          <g opacity={s.get(scene.qaOurs)}>
            <line x1={QA_X} y1={qy(49.2)} x2={QA_X + 50} y2={qy(49.2)} stroke={ACCENT} strokeWidth={5} strokeLinecap="round" />
            <Label x={QA_X + 64} y={qy(49.2) - 6} size={28} anchor="start" weight={700} color={ACCENT}>
              AgentOPSD
            </Label>
            <Label x={QA_X + 64} y={qy(49.2) + 32} size={36} anchor="start" weight={700} color={ACCENT}>
              49.2
            </Label>
          </g>
          <g opacity={s.get(scene.qaRiv)}>
            <line x1={QA_X - 50} y1={qy(49.0)} x2={QA_X} y2={qy(49.0)} stroke={SLATE} strokeWidth={5} strokeLinecap="round" />
            <Label x={QA_X - 64} y={qy(49.0) - 6} size={28} anchor="end">
              RLSD 49.0
            </Label>
            <Label x={QA_X - 64} y={qy(49.0) + 28} size={28} anchor="end">
              SDAR 49.0
            </Label>
          </g>
        </g>
      )}

      {/* the two winners, and then the one ribbon */}
      {ribbonEls}
      <g opacity={wins * (1 - merge)}>
        <Label x={wx(0) - 20} y={WA_Y - 46} size={26} anchor="start">
          one turn did the work
        </Label>
        <Label x={wx(0) - 20} y={WB_Y - 40} size={26} anchor="start">
          spread evenly
        </Label>
        <Label x={wx(TURNS - 1) + 44} y={WA_Y + 9} size={26} anchor="start" weight={700} color={GOOD}>
          win
        </Label>
        <Label x={wx(TURNS - 1) + 44} y={WB_Y + 9} size={26} anchor="start" weight={700} color={GOOD}>
          win
        </Label>
        <Example x={wx(TURNS - 1) + 20} y={WB_Y + 60} anchor="end" text="chapter one's example" />
      </g>
      <Label x={640} y={120} size={34} weight={700} o={s.get(scene.sameScore) * (1 - merge)}>
        same score, different turns
      </Label>
      <Label x={wx(COOL)} y={WA_Y + 76} size={24} weight={600} color={ACCENT} o={spark * (1 - fog) * (1 - merge)}>
        the hint's gap: an estimate
      </Label>
      {fog > 0.01 && (
        <g opacity={fog}>
          <ellipse cx={640} cy={(WA_Y + WB_Y) / 2} rx={600} ry={170} fill={`url(#${ID}-haze)`} />
          <ellipse cx={640} cy={(WA_Y + WB_Y) / 2} rx={440} ry={120} fill={`url(#${ID}-haze)`} />
          <Label x={640} y={(WA_Y + WB_Y) / 2 + 12} size={34} weight={700} color={INK} italic>
            an estimate, not a check
          </Label>
        </g>
      )}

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
          <Label x={GX + 74} y={(gy(B_BEFORE) + gy(B_AFTER)) / 2 + 10} size={30} anchor="start" weight={800} color={ACCENT} o={climb}>
            credit
          </Label>
          <Label x={GX + 60} y={gy(B_BEFORE) + 30} size={20} anchor="start" color={DIM} weight={500}>
            before
          </Label>
          <Label x={GX + 60} y={gy(B_AFTER) - 14} size={20} anchor="start" color={DIM} weight={500} o={climb}>
            after
          </Label>
        </g>
      )}
      {/* the tomato on the bead that cooled it, frosted */}
      {frost > 0.01 && (
        <g opacity={frost}>
          <circle cx={fx} cy={RY - rC - 26 + bob(COOL)} r={44} fill="#cfeeff" opacity={0.12 * frost} />
          <Tomato id={ID} x={fx} y={RY - rC - 26 + bob(COOL)} r={26 * (0.7 + 0.3 * frost)} />
          <ellipse cx={fx} cy={RY - rC - 26 + bob(COOL)} rx={29} ry={27} fill="#dff4ff" opacity={0.3 * frost} />
          <ellipse cx={fx} cy={RY - rC - 26 + bob(COOL)} rx={30} ry={28} fill="none" stroke="#e6f7ff" strokeWidth={2.5} opacity={0.85 * frost} />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const a = k * 1.05 + life * 6;
            const px = fx + Math.cos(a) * 40;
            const pyy = RY - rC - 26 + Math.sin(a) * 34;
            return <path key={k} d={`M${px - 4},${pyy} L${px + 4},${pyy} M${px},${pyy - 4} L${px},${pyy + 4}`} stroke="#f0fbff" strokeWidth={2} opacity={0.8 * frost} />;
          })}
        </g>
      )}
      <Label x={fx} y={RY + rC + 34} size={28} weight={700} o={s.get(scene.labels)}>
        {BEAD_NAMES[COOL]}
      </Label>
      <Label x={rbx(BATH)} y={RY + RB + 30} size={24} color={DIM} o={s.get(scene.labels)}>
        {BEAD_NAMES[BATH]}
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
