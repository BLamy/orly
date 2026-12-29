// Skills From Their Own Runs, chapter 3: the paper's Table 2 as one scoreboard on a 0–100 scale. Baselines grow,
// the two skill modes split out of them, one row gains 3.53, one collapses to 0.99, the whole board squashes under
// 20 on the second runtime, and it ends as the Post skill column alone: 0.99 to 96.17.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ReactElement } from 'react';
import type { SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  DIM,
  GREY_M,
  INK,
  MODE,
  ModeBar,
  PURPLE_LIT,
  RED,
  SkillCard,
  TEAL_M,
  Tag,
  Txt,
  bump,
  clamp,
  lerp,
  smooth,
  stag,
} from './cast';
import type { ModeKey } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-evoclaw-3';

// ---------------------------------------------------------------------------
// Table 2 (reported by the paper): Baseline, Pre skill, Post skill
// ---------------------------------------------------------------------------
const MODELS = ['GPT-5.4', 'MiniMax-M2.7', 'GPT-5.4 mini', 'DeepSeek-V4-Pro', 'Qwen3.6-Plus'];
const NANO: number[][] = [
  [96.13, 96.73, 96.17],
  [90.97, 92.9, 94.5],
  [88.71, 87.41, 89.77],
  [77.77, 4.8, 0.99],
  [56.45, 59.9, 54.33],
];
const OPEN: number[][] = [
  [18.63, 18.07, 1.14],
  [18.88, 17.0, 19.1],
  [19.11, 19.42, 19.36],
  [19.99, 15.06, 0.0],
  [19.16, 17.38, 19.12],
];
const KEYS: ModeKey[] = ['base', 'pre', 'post'];
const fmt = (v: number) => v.toFixed(2);

// the board
const X0 = 380;
const PX = 7.4; // px per point: 100 → 740
const sx = (v: number) => X0 + v * PX;
const ROW_Y = [176, 254, 332, 410, 488];
const OFF = [-24, 0, 24];
const BAR_H = 20;
const RM = 1; // MiniMax
const RD = 3; // DeepSeek

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0 — baselines
  const boardIn = tl.channel('boardIn', 0);
  const grow0 = tl.channel('grow0', 0);
  const vTop = tl.channel('vTop', 0);
  const vLow = tl.channel('vLow', 0);
  const spread = tl.channel('spread', 0);
  tl.tween(boardIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(grow0, 1, { at: voice.on(0, 'baselines') - 0.1, dur: 2.2, ease: ease.move });
  tl.tween(vTop, 1, { at: voice.on(0, 'ninety six'), dur: 0.5, ease: ease.enter });
  tl.tween(vLow, 1, { at: voice.on(0, 'fifty six'), dur: 0.5, ease: ease.enter });
  tl.tween(spread, 1, { at: voice.on(0, 'healthy spread') - 0.1, dur: 0.8, ease: ease.draw });

  // line 1 — the skill modes split out
  const thin = tl.channel('thin', 0);
  const growPre = tl.channel('growPre', 0);
  const growPost = tl.channel('growPost', 0);
  const calm = tl.channel('calm', 0);
  const delta = tl.channel('delta', 0);
  tl.tween(spread, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(vTop, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(vLow, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(thin, 1, { at: voice.on(1, 'skill modes'), dur: 0.9, ease: ease.move });
  tl.tween(growPre, 1, { at: voice.on(1, 'authoring'), dur: 1.4, ease: ease.move });
  tl.tween(growPost, 1, { at: voice.on(1, 'learning'), dur: 1.4, ease: ease.move });
  tl.tween(calm, 1, { at: voice.on(1, 'two models'), dur: 0.6, ease: ease.enter });
  tl.tween(delta, 1, { at: voice.on(1, 'point up'), dur: 0.5, ease: ease.enter });
  tl.tween(delta, 2, { at: voice.on(1, 'point down'), dur: 0.5, ease: ease.enter });

  // line 2 — MiniMax up close: +3.53; then the four-task check
  const focusM = tl.channel('focusM', 0);
  const plus = tl.channel('plus', 0);
  const once = tl.channel('once', 0);
  const chk = tl.channel('chk', 0);
  const empty = tl.channel('empty', 0);
  const real = tl.channel('real', 0);
  tl.tween(calm, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(delta, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(focusM, 1, { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(plus, 1, { at: voice.on(2, 'three and a half'), dur: 0.6, ease: ease.pop });
  tl.tween(once, 1, { at: voice.on(2, 'ran once'), dur: 0.5, ease: ease.enter });
  tl.tween(chk, 1, { at: voice.on(2, 'empty skill') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(empty, 1, { at: voice.on(2, 'empty skill'), dur: voice.on(2, '19.84') - voice.on(2, 'empty skill') + 0.2, ease: ease.move });
  tl.tween(real, 1, { at: voice.on(2, 'four task') - 0.2, dur: 0.8, ease: ease.move });

  // line 3 — DeepSeek detonates
  const focusD = tl.channel('focusD', 0);
  const crashPre = tl.channel('crashPre', 0);
  const crashPost = tl.channel('crashPost', 0);
  const pile = tl.channel('pile', 0);
  const zero = tl.channel('zero', 0);
  tl.tween(focusM, 0, { at: voice.at(3) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(chk, 0, { at: voice.at(3) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(once, 0, { at: voice.at(3) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(plus, 0, { at: voice.at(3) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(focusD, 1, { at: voice.on(3, 'detonates') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(crashPre, 1, { at: voice.on(3, 'under five') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(pile, 1, { at: voice.on(3, 'skills it wrote'), dur: 1.0, ease: ease.move });
  tl.tween(crashPost, 1, { at: voice.on(3, 'under one') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(zero, 1, { at: voice.on(3, 'wrote no'), dur: 0.5, ease: ease.enter });

  // line 4 — the second runtime
  const rt = tl.channel('rt', 0);
  const ghost = tl.channel('ghost', 0);
  const line20 = tl.channel('line20', 0);
  const gap1 = tl.channel('gap1', 0);
  const gap2 = tl.channel('gap2', 0);
  tl.tween(focusD, 0, { at: voice.at(4) - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(pile, 0, { at: voice.at(4) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(zero, 0, { at: voice.at(4) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(rt, 1, { at: voice.on(4, 'uglier') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(ghost, 1, { at: voice.on(4, 'ninety six'), dur: 0.6, ease: ease.enter });
  tl.tween(line20, 1, { at: voice.on(4, 'below twenty'), dur: 0.6, ease: ease.draw });
  tl.tween(gap1, 1, { at: voice.on(4, 'switching'), dur: 0.9, ease: ease.draw });
  tl.tween(gap2, 1, { at: voice.on(4, "deepseek's"), dur: 0.9, ease: ease.draw });

  // line 5 — the verdict, in the paper's words
  const boardOut = tl.channel('boardOut', 0);
  const quote = tl.channel('quote', 0);
  const sel = tl.channel('sel', 0);
  const stamp = tl.channel('stamp', 0);
  const who = tl.channel('who', 0);
  const what = tl.channel('what', 0);
  tl.tween(boardOut, 1, { at: voice.on(5, 'verdict') - 0.2, dur: 0.8, ease: ease.move });
  [ghost, line20, gap1, gap2].forEach((ch) => tl.set(ch, 0, voice.on(5, 'verdict') + 0.8));
  const marks = tl.channel('marks', 0);
  tl.tween(marks, 1, { at: voice.on(5, 'learning') - 0.3, dur: 0.7, ease: ease.enter });
  const vlab = tl.channel('vlab', 0);
  tl.tween(vlab, 1, { at: voice.on(5, "paper's"), dur: 0.5, ease: ease.enter });
  tl.tween(quote, 1, { at: voice.on(5, 'learning'), dur: 0.8, ease: ease.enter });
  tl.tween(sel, 1, { at: voice.on(5, 'selective'), dur: 0.6, ease: ease.enter });
  tl.tween(sel, 2, { at: voice.on(5, 'cost'), dur: 0.6, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(5, 'rather'), dur: 0.5, ease: ease.pop });
  tl.tween(who, 1, { at: voice.on(5, 'with the model'), dur: 0.5, ease: ease.enter });
  tl.tween(what, 1, { at: voice.on(5, 'with the runtime'), dur: 0.5, ease: ease.enter });

  // line 6 — the Post skill column alone
  const col = tl.channel('col', 0);
  const same = tl.channel('same', 0);
  const span6 = tl.channel('span6', 0);
  tl.tween(quote, 0, { at: voice.at(6) - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(col, 1, { at: voice.at(6) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(same, 1, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(same, 2, { at: voice.on(6, 'same skill'), dur: 0.4, ease: ease.enter });
  tl.tween(same, 3, { at: voice.on(6, 'same freeze'), dur: 0.4, ease: ease.enter });
  tl.tween(span6, 1, { at: voice.on(6, 'spread') - 0.1, dur: 1.2, ease: ease.draw });

  return {
    tl, drift, boardIn, grow0, vTop, vLow, spread,
    thin, growPre, growPost, calm, delta,
    focusM, plus, once, chk, empty, real,
    focusD, crashPre, crashPost, pile, zero,
    rt, ghost, line20, gap1, gap2,
    boardOut, marks, vlab, quote, sel, stamp, who, what,
    col, same, span6,
  };
}
const scene = buildScene();
const T_L5 = voice.at(5);
const T_L6 = voice.at(6);

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene;
  const t = s.t;
  const D = voice.duration;
  const drift = s.get(c.drift);
  const g = (ch: (typeof c)['drift']) => s.get(ch);

  const boardIn = g(c.boardIn);
  const grow0 = g(c.grow0);
  const thin = smooth(g(c.thin));
  const growPre = g(c.growPre);
  const growPost = g(c.growPost);
  const fM = smooth(g(c.focusM));
  const fD = smooth(g(c.focusD));
  const rt = smooth(g(c.rt));
  const boardOut = g(c.boardOut);
  const col = smooth(g(c.col));
  const crashPre = g(c.crashPre);
  const crashPost = g(c.crashPost);

  const inL6 = t >= T_L6 - 0.3;
  const boardOp = inL6 ? col : boardIn * (1 - boardOut);
  // the value each bar shows now
  const val = (r: number, m: number) => lerp(NANO[r][m], OPEN[r][m], rt);
  const growOf = (r: number, m: number) => {
    if (m === 0) return stag(grow0, r, 5, 1.2);
    return m === 1 ? stag(growPre, r, 5, 1.5) : stag(growPost, r, 5, 1.5);
  };

  // focus layouts: MiniMax (two bars) and DeepSeek (three bars)
  const focusY = (r: number, m: number): { y: number; h: number } | null => {
    if (r === RM) return m === 0 ? { y: 178, h: 34 } : m === 2 ? { y: 226, h: 34 } : null;
    if (r === RD) return { y: 222 + m * 80, h: 52 };
    return null;
  };
  const fOf = (r: number) => (r === RM ? fM : r === RD ? fD : 0);
  const anyF = Math.max(fM, fD);

  const bars: ReactElement[] = [];
  const labels: ReactElement[] = [];
  MODELS.forEach((name, r) => {
    const f = fOf(r);
    const rowOp = 1 - anyF + f; // the focused row stays, the others leave
    const rowY = ROW_Y[r];
    if (inL6) {
      // line 6: one column, Post skill only
      const len = NANO[r][2] * PX * stag(col, r, 5, 1);
      bars.push(<ModeBar key={`c${r}`} id={ID} mode="post" x={X0} y={rowY} len={len} h={34} glint={drift * D * 0.16 - r * 0.12} />);
      labels.push(
        <Txt key={`cn${r}`} x={X0 - 18} y={rowY + 9} size={26} weight={650} anchor="end" color={INK} opacity={col}>
          {name}
        </Txt>,
      );
      return;
    }
    if (rowOp <= 0.01) return;
    KEYS.forEach((k, m) => {
      const gu = growOf(r, m);
      if (gu <= 0.001) return;
      const fy = focusY(r, m);
      if (f > 0 && !fy) {
        // a bar the close-up doesn't use
        if (1 - f <= 0.01) return;
      }
      const yBoard = rowY + (m === 0 ? OFF[0] * thin : OFF[m]);
      const hBoard = m === 0 ? lerp(40, BAR_H, thin) : BAR_H;
      const y = fy ? lerp(yBoard, fy.y, f) : yBoard;
      const h = fy ? lerp(hBoard, fy.h, f) : hBoard;
      let v = val(r, m) * gu;
      // DeepSeek's crash, seen from its baseline level down
      if (r === RD && f > 0.01 && m > 0) {
        const u = m === 1 ? crashPre : crashPost;
        if (u <= 0.001) v = lerp(val(r, m), 0, f) * (1 - f) + 0 * f; // hidden until it falls
        else v = lerp(NANO[r][0], NANO[r][m], smooth(u));
      }
      const op = fy ? rowOp : rowOp * (1 - f);
      if (v * PX <= 0.3 && !(r === RD && m === 2)) return;
      bars.push(<ModeBar key={`b${r}${m}`} id={ID} mode={k} x={X0} y={y} len={Math.max(v * PX, r === RD && m === 2 && f > 0.5 && crashPost > 0.9 ? 7.3 : 0)} h={h} opacity={op} glint={drift * D * 0.16 - r * 0.12 - m * 0.05} />);
      // the crater flash
      if (r === RD && f > 0.01 && m > 0) {
        const u = m === 1 ? crashPre : crashPost;
        if (u > 0.3 && u < 1) bars.push(<circle key={`x${m}`} cx={sx(NANO[r][m]) + 10} cy={y} r={30 + 40 * u} fill={RED} opacity={0.4 * bump((u - 0.3) / 0.7)} />);
      }
    });
    labels.push(
      <Txt key={`n${r}`} x={X0 - 18} y={rowY + 9} size={26} weight={650} anchor="end" color={INK} opacity={boardIn * (1 - anyF)}>
        {name}
      </Txt>,
    );
  });

  // value labels on the board
  const vText = (r: number, m: number, op: number, size = 22, dy = 7) => {
    if (op <= 0.01) return null;
    const fy = focusY(r, m);
    const f = fOf(r);
    const yBoard = ROW_Y[r] + (m === 0 ? OFF[0] * thin : OFF[m]);
    const y = fy ? lerp(yBoard, fy.y, f) : yBoard;
    const v = val(r, m);
    return (
      <Txt key={`v${r}${m}`} x={rt > 0.5 ? Math.max(sx(v), sx(20)) + 10 : sx(v) + 10} y={y + dy} size={size} weight={750} anchor="start" color={MODE[KEYS[m]].color} opacity={op}>
        {fmt(v)}
      </Txt>
    );
  };
  const vTop = g(c.vTop);
  const vLow = g(c.vLow);
  const calm = g(c.calm);
  const delta = g(c.delta);
  const ghost = g(c.ghost);
  const line20 = g(c.line20);
  const gap1 = g(c.gap1);
  const gap2 = g(c.gap2);
  const rtLabel = rt < 0.5 ? 'nanobot runtime' : 'OpenClaw runtime';
  const modeChip = (m: number, u: number, x: number) =>
    u > 0.01 ? (
      <g key={`chip${m}`} opacity={u}>
        <rect x={x} y={92} width={22} height={22} rx={5} fill={MODE[KEYS[m]].color} />
        <Txt x={x + 32} y={111} size={24} weight={700} anchor="start" color={MODE[KEYS[m]].color}>
          {MODE[KEYS[m]].name}
        </Txt>
      </g>
    ) : null;

  return (
    <g>
      <CastDefs id={ID} />

      {/* ================= the board ================= */}
      {boardOp > 0.01 && (
        <g opacity={boardOp}>
          {/* zero line and the 100 mark */}
          <line x1={X0} x2={X0} y1={140} y2={520} stroke={INK} strokeWidth={2} opacity={0.5} />
          <line x1={sx(100)} x2={sx(100)} y1={140} y2={520} stroke={INK} strokeWidth={1.5} strokeDasharray="4 6" opacity={0.3} />
          <Txt x={sx(100)} y={132} size={22} weight={600} color={DIM} opacity={1 - anyF}>
            100%
          </Txt>
          {!inL6 && (
            <g opacity={1 - Math.max(fM, g(c.chk))}>
              <Txt x={52} y={62} size={32} weight={800} anchor="start" color={INK}>
                {rtLabel}
              </Txt>
              <Tag x={1228} y={52} anchor="end">
                replotted, not a ranking
              </Tag>
            </g>
          )}
          {!inL6 && (
            <g opacity={1 - anyF}>
              {modeChip(0, clamp(grow0 * 3), 420)}
              {modeChip(1, clamp(growPre * 3), 610)}
              {modeChip(2, clamp(growPost * 3), 800)}
            </g>
          )}
          {inL6 && (
            <g>
              {modeChip(2, col, 52)}
              <Txt x={52} y={62} size={30} weight={800} anchor="start" color={INK}>
                nanobot
              </Txt>
            </g>
          )}
          {/* line 1: the two rows that barely move */}
          {calm > 0.01 &&
            [0, 2].map((r) => <rect key={r} x={X0 - 330} y={ROW_Y[r] - 38} width={sx(100) + 120 - X0 + 330} height={76} rx={14} fill="#ffffff" opacity={0.06 * calm} />)}
          {bars}
          {labels}
          {/* line 0 values */}
          {vText(0, 0, vTop * (1 - thin), 30, 10)}
          {vText(4, 0, vLow * (1 - thin), 30, 10)}
          {g(c.spread) > 0.01 && (
            <g opacity={g(c.spread)}>
              <line x1={sx(56.45)} x2={sx(96.13)} y1={ROW_Y[4] + 36 - 70 * 0} y2={ROW_Y[4] + 36} stroke="none" />
              <path d={`M${sx(56.45)} ${ROW_Y[4] - 30} V${ROW_Y[0] + 28} M${sx(96.13)} ${ROW_Y[0] + 28} V${ROW_Y[0] + 50}`} stroke={AMBER} strokeWidth={2.5} strokeDasharray="5 5" fill="none" opacity={0.8} />
              <path d={`M${sx(56.45)} ${ROW_Y[2] + 2} H${sx(56.45) + (sx(96.13) - sx(56.45)) * g(c.spread)}`} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
              <Txt x={(sx(56.45) + sx(96.13)) / 2} y={ROW_Y[2] - 12} size={26} weight={750} color={AMBER}>
                spread
              </Txt>
            </g>
          )}
          {/* line 1 values for the two calm rows */}
          {[0, 2].map((r) => [1, 2].map((m) => vText(r, m, calm, 22, 7)))}
          {[0, 2].map((r) => vText(r, 0, calm * thin, 22, 7))}
          {/* line 2: MiniMax close-up */}
          {fM > 0.01 && (
            <g opacity={fM}>
              <Txt x={X0} y={128} size={36} weight={800} anchor="start" color={INK}>
                MiniMax-M2.7
              </Txt>
              <Txt x={X0 - 18} y={186} size={24} weight={700} anchor="end" color={GREY_M}>
                Baseline
              </Txt>
              <Txt x={X0 - 18} y={234} size={24} weight={700} anchor="end" color={PURPLE_LIT}>
                Post skill
              </Txt>
              {vText(RM, 0, fM, 26, 9)}
              {vText(RM, 2, fM, 26, 9)}
              <line x1={sx(90.97)} x2={sx(90.97)} y1={150} y2={252} stroke={INK} strokeWidth={2} strokeDasharray="4 4" opacity={0.7} />
              {g(c.plus) > 0.01 && (
                <g opacity={clamp(g(c.plus))}>
                  <path d={`M${sx(90.97)} 146 v-10 H${sx(94.5)} v10`} fill="none" stroke={PURPLE_LIT} strokeWidth={3} />
                  <path d={`M${sx(90.97) - 30} 120 L${sx(92.7)} 134`} stroke={PURPLE_LIT} strokeWidth={2} />
                  <Txt x={sx(90.97) - 40} y={132} size={60} weight={800} anchor="end" color={PURPLE_LIT}>
                    +3.53
                  </Txt>
                </g>
              )}
            </g>
          )}
          {/* line 2: the four-task check */}
          {g(c.chk) > 0.01 && (
            <g opacity={g(c.chk)}>
              <line x1={X0 - 150} x2={X0 + 100 * PX} y1={278} y2={278} stroke={INK} strokeWidth={2} opacity={0.35} />
              <Txt x={X0 + 14} y={314} size={26} weight={750} anchor="start" color={INK}>
                a separate check · 4 tasks · model not named
              </Txt>
              {[
                { name: 'Baseline', v: 54.24, u: 1, mode: 'base' as ModeKey, hollow: false },
                { name: 'empty skill', v: 74.08, u: g(c.empty), mode: 'pre' as ModeKey, hollow: true },
                { name: 'real skills', v: 58.28, u: g(c.real), mode: 'pre' as ModeKey, hollow: false },
              ].map((b, i) => {
                const y = 350 + i * 52;
                const len = b.v * PX * b.u;
                return b.u > 0.01 ? (
                  <g key={b.name} opacity={clamp(b.u * 3)}>
                    <Txt x={X0 - 18} y={y + 8} size={24} weight={700} anchor="end" color={MODE[b.mode].color}>
                      {b.name}
                    </Txt>
                    {b.hollow ? (
                      <rect x={X0} y={y - 15} width={len} height={30} rx={6} fill={TEAL_M} fillOpacity={0.12} stroke={TEAL_M} strokeWidth={2.5} strokeDasharray="8 5" />
                    ) : (
                      <ModeBar id={ID} mode={b.mode} x={X0} y={y} len={len} h={30} />
                    )}
                    <Txt x={X0 + len + 10} y={y + 9} size={26} weight={750} anchor="start" color={MODE[b.mode].color}>
                      {fmt(b.v)}
                    </Txt>
                  </g>
                ) : null;
              })}
              {g(c.empty) > 0.7 && (
                <Txt x={sx(74.08) + 100} y={416} size={56} weight={800} anchor="start" color={AMBER} opacity={span01(g(c.empty), 0.7, 1)}>
                  +19.84
                </Txt>
              )}
              {g(c.real) > 0.5 && (
                <Txt x={sx(58.28) + 100} y={467} size={30} weight={750} anchor="start" color={TEAL_M} opacity={span01(g(c.real), 0.5, 1)}>
                  +4.05
                </Txt>
              )}
            </g>
          )}
          {g(c.once) > 0.01 && (
            <Tag x={1228} y={52} anchor="end" color={AMBER} opacity={g(c.once)}>
              each task ran once
            </Tag>
          )}

          {/* line 3: DeepSeek close-up */}
          {fD > 0.01 && (
            <g opacity={fD}>
              <Txt x={X0} y={160} size={40} weight={800} anchor="start" color={INK}>
                DeepSeek-V4-Pro
              </Txt>
              {KEYS.map((k, m) => (
                <Txt key={k} x={X0 - 18} y={222 + m * 80 + 9} size={28} weight={700} anchor="end" color={MODE[k].color}>
                  {MODE[k].name}
                </Txt>
              ))}
              <Txt x={sx(77.77) + 12} y={236} size={44} weight={800} anchor="start" color={GREY_M}>
                77.77
              </Txt>
              {crashPre > 0.6 && (
                <Txt x={sx(4.8) + 14} y={318} size={48} weight={800} anchor="start" color={TEAL_M} opacity={span01(crashPre, 0.6, 1)}>
                  4.80
                </Txt>
              )}
              {crashPost > 0.6 && (
                <Txt x={sx(0.99) + 22} y={398} size={48} weight={800} anchor="start" color={PURPLE_LIT} opacity={span01(crashPost, 0.6, 1)}>
                  0.99
                </Txt>
              )}
              {/* 27 skills it wrote first; none from its own run */}
              {g(c.pile) > 0.01 &&
                Array.from({ length: 27 }, (_, i) => {
                  const u = stag(g(c.pile), i, 27, 6);
                  if (u <= 0.01) return null;
                  return <SkillCard key={i} id={ID} x={580 + i * 16} y={302 + ((i * 7) % 3) * 5 - 30 * (1 - u)} k={0.11} rot={((i * 37) % 9) - 4} opacity={u} />;
                })}
              {g(c.pile) > 0.5 && (
                <Txt x={1040} y={316} size={30} weight={750} anchor="start" color={TEAL_M} opacity={span01(g(c.pile), 0.5, 1)}>
                  27 skills
                </Txt>
              )}
              {g(c.zero) > 0.01 && (
                <g opacity={g(c.zero)}>
                  <rect x={565} y={363} width={34} height={44} rx={4} fill="none" stroke={PURPLE_LIT} strokeWidth={2} strokeDasharray="5 4" />
                  <Txt x={614} y={396} size={30} weight={750} anchor="start" color={PURPLE_LIT}>
                    0 skills
                  </Txt>
                </g>
              )}
            </g>
          )}

          {/* line 4: the second runtime */}
          {ghost > 0.01 && (
            <g opacity={ghost * (1 - boardOut)}>
              <rect x={X0} y={ROW_Y[0] - 34} width={96.13 * PX} height={20} rx={6} fill="none" stroke={GREY_M} strokeWidth={2} strokeDasharray="7 5" />
              <Txt x={sx(96.13) - 8} y={ROW_Y[0] - 42} size={22} weight={650} anchor="end" color={GREY_M}>
                nanobot 96.13
              </Txt>
              {vText(0, 0, ghost, 22, 7)}
              {vText(0, 1, ghost, 22, 7)}
              {vText(0, 2, ghost, 22, 7)}
            </g>
          )}
          {line20 > 0.01 && (
            <g opacity={line20}>
              <line x1={sx(20)} x2={sx(20)} y1={ROW_Y[4] + 40} y2={ROW_Y[4] + 40 - (ROW_Y[4] - ROW_Y[0] + 90) * line20} stroke={RED} strokeWidth={3} strokeDasharray="8 6" />
              <Txt x={sx(20)} y={ROW_Y[4] + 66} size={24} weight={750} color={RED}>
                20%
              </Txt>
            </g>
          )}
          {gap1 > 0.01 && (
            <g>
              <path d={`M${sx(18.63)} ${ROW_Y[0] + 34} v10 H${sx(18.63) + (sx(96.13) - sx(18.63)) * gap1} v-10`} fill="none" stroke={AMBER} strokeWidth={3} />
              <Txt x={sx(57)} y={ROW_Y[0] + 74} size={30} weight={800} color={AMBER} opacity={clamp(gap1 * 2 - 1)}>
                96.13 − 18.63 = 77.5
              </Txt>
            </g>
          )}
          {gap2 > 0.01 && (
            <g>
              <rect x={X0} y={ROW_Y[RD] - 34} width={77.77 * PX} height={20} rx={6} fill="none" stroke={GREY_M} strokeWidth={2} strokeDasharray="7 5" opacity={gap2} />
              <path d={`M${sx(0.99)} ${ROW_Y[RD] + 34} v10 H${sx(0.99) + (sx(77.77) - sx(0.99)) * gap2} v-10`} fill="none" stroke={AMBER} strokeWidth={3} />
              <Txt x={sx(40)} y={ROW_Y[RD] + 74} size={30} weight={800} color={AMBER} opacity={clamp(gap2 * 2 - 1)}>
                77.77 − 0.99 = 76.8
              </Txt>
            </g>
          )}

          {/* line 6: the spread of one column */}
          {inL6 && (
            <g>
              <Txt x={sx(96.17) + 12} y={ROW_Y[0] + 12} size={36} weight={800} anchor="start" color={PURPLE_LIT} opacity={stag(col, 0, 5, 1)}>
                96.17
              </Txt>
              <Txt x={sx(0.99) + 16} y={ROW_Y[RD] + 13} size={40} weight={800} anchor="start" color={PURPLE_LIT} opacity={stag(col, 3, 5, 1)}>
                0.99
              </Txt>
              {g(c.span6) > 0.01 && (
                <g>
                  <path d={`M${sx(0.99)} 142 v12 M${sx(0.99)} 148 H${sx(0.99) + (sx(96.17) - sx(0.99)) * g(c.span6)} M${sx(96.17)} 142 v12`} fill="none" stroke={AMBER} strokeWidth={3} opacity={g(c.span6) > 0.95 ? 1 : 1} />
                  <Txt x={(sx(0.99) + sx(96.17)) / 2} y={134} size={28} weight={800} color={AMBER} opacity={clamp(g(c.span6) * 2 - 1)}>
                    the spread is the finding
                  </Txt>
                </g>
              )}
            </g>
          )}
        </g>
      )}

      {/* ================= line 5: the verdict ================= */}
      {t >= T_L5 && !inL6 && (
        <g>
          {g(c.marks) > 0.01 && (
            <g opacity={g(c.marks) * (1 - clamp(g(c.col)))}>
              <text x={190} y={360} fontSize={260} fontFamily="Georgia, 'Times New Roman', serif" fontWeight={700} fill={PURPLE_LIT} textAnchor="middle">
                “
              </text>
              <text x={1090} y={360} fontSize={260} fontFamily="Georgia, 'Times New Roman', serif" fontWeight={700} fill={PURPLE_LIT} textAnchor="middle">
                ”
              </text>
            </g>
          )}
          {g(c.vlab) > 0.01 && (
            <Txt x={640} y={98} size={30} weight={700} color={INK} opacity={g(c.vlab) * (1 - clamp(g(c.col)))}>
              the paper's verdict
            </Txt>
          )}
          {g(c.quote) > 0.01 && (
            <g opacity={g(c.quote)} transform={`translate(640 0) scale(${1 + 0.02 * drift}) translate(-640 0)`}>
              <Txt x={640} y={150} size={30} weight={650} color={DIM}>
                learning reusable skills from an agent's own runs is
              </Txt>
              <Txt x={640} y={250} size={72} weight={850} color={PURPLE_LIT} opacity={clamp(g(c.sel))}>
                selective
              </Txt>
              <Txt x={640} y={340} size={72} weight={850} color={PURPLE_LIT} opacity={clamp(g(c.sel) - 1)}>
                and cost-sensitive
              </Txt>
              {g(c.stamp) > 0.01 && (
                <g transform={`translate(640 410) rotate(-5) scale(${lerp(1.4, 1, clamp(g(c.stamp)))})`} opacity={clamp(g(c.stamp) * 2)}>
                  <rect x={-310} y={-34} width={620} height={64} rx={8} fill="none" stroke={RED} strokeWidth={4} />
                  <Txt x={0} y={12} size={36} weight={850} color={RED}>
                    rather than an automatic benefit
                  </Txt>
                </g>
              )}
              {g(c.who) > 0.01 && (
                <Tag x={450} y={508} size={24} color={INK} opacity={g(c.who)}>
                  changes with the model
                </Tag>
              )}
              {g(c.what) > 0.01 && (
                <Tag x={830} y={508} size={24} color={INK} opacity={g(c.what)}>
                  changes with the runtime
                </Tag>
              )}
            </g>
          )}
        </g>
      )}
      {inL6 && g(c.same) > 0.01 && (
        <g>
          {['same tasks', 'same skill format', 'same freeze rules'].map((w, i) => (
            <Txt key={w} x={[560, 820, 1100][i]} y={62} size={26} weight={700} color={INK} opacity={clamp(g(c.same) - i)}>
              {w}
            </Txt>
          ))}
        </g>
      )}
    </g>
  );
}

function span01(v: number, a: number, b: number): number {
  return clamp((v - a) / (b - a));
}

export const vizScene = () => scene;
