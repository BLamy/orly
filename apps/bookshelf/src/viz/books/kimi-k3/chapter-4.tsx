// A Million Tokens Deep, chapter 4: the agent's trajectory as one long tape growing toward a million tokens, with its
// caches on two shelves under it (GPU above, CPU memory pool below) and its sandbox hanging beneath. Unfinished
// tapes pause; idle prefixes go down to the pool and come back with their state S; a scheduler narrows the lanes;
// the sandbox checkpoints only dirtied pages, pauses, forks and snapshots; a zoom into 6,144 tokens shows where a
// resume can start; and the whole tape ends alive, nothing replayed.
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER_LIT,
  AMBER_TEXT,
  CPU,
  CastDefs,
  Check,
  DIM,
  Example,
  GPU,
  GPU_LIT,
  GREEN,
  INK,
  ORANGE,
  RED,
  RED_TEXT,
  SANDBOX,
  SANDBOX_LIT,
  SOFT,
  StateDisc,
  Strike,
  TOKEN,
  Txt,
  blip,
  clamp01,
  lerp,
  mix,
  rgba,
  span,
  stag,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'kimi-k3-4';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tAgentic = voice.on(0, 'agentic');
const tGrow = voice.on(0, 'grow');
const tMillion = voice.on(0, 'one million');
const tTool = voice.on(0, 'tool results');
const tEnv = voice.on(0, 'environment state');

const t1 = voice.at(1);
const tStop = voice.on(1, 'stop');
const tUnfinished = voice.on(1, 'unfinished');
const tBetween = voice.on(1, 'between iterations');
const tReplay = voice.on(1, 'replaying');
const tExpensive = voice.on(1, 'painfully expensive');

const t2 = voice.at(2);
const tIdle = voice.on(2, 'reusable idle');
const tWriteBack = voice.on(2, 'write back');

const t3 = voice.at(3);
const tDelta = voice.on(3, 'recurrent delta state');
const tMoves = voice.on(3, 'moves with');
const tMatching = voice.on(3, 'matching');
const tKeeping = voice.on(3, 'keeping both halves');

const t4 = voice.at(4);
const tContexts = voice.on(4, 'contexts grow');
const tWatches = voice.on(4, 'watches');
const tPressure = voice.on(4, 'cache pressure');
const tLowers = voice.on(4, 'lowers concurrency');

const t5 = voice.at(5);
const tPersist = voice.on(5, 'environment must persist');
const tAgentEnv = voice.on(5, 'AgentENV');
const tMicro = voice.on(5, 'isolated micro');
const tCheckpoints = voice.on(5, 'checkpoints only');
const tDirtied = voice.on(5, 'dirtied pages');

const t6 = voice.at(6);
const t133 = voice.on(6, 'one hundred');
const tResume = voice.on(6, 'resume');
const t49 = voice.on(6, 'forty-nine');

const t7 = voice.at(7);
const tFrees = voice.on(7, 'frees resources');
const tRuns = voice.after(7, 'inference runs');
const tFork = voice.on(7, 'fork');
const tJudging = voice.on(7, 'judging branch');
const tSnapshot = voice.on(7, 'snapshot');
const tRecovery = voice.on(7, 'recovery');

const t8 = voice.at(8);
const tBoth = voice.on(8, 'needs both caches');
const tSparse = voice.on(8, 'checkpoints are sparse');
const tFalls = voice.on(8, 'falls back');
const tLongest = voice.on(8, 'longest boundary');
const tLater = voice.on(8, 'later tokens');
const tPrefilled = voice.on(8, 'prefilled again');

const t9 = voice.at(9);
const t2560 = voice.on(9, 'token two thousand');
const tRestore = voice.on(9, 'both caches restore');
const tResumes = voice.on(9, 'prefill resumes');
const tNoRe = voice.on(9, 'no recompute');

const t10 = voice.at(10);
const tTags = [voice.on(10, 'tokens'), voice.on(10, 'layers'), voice.on(10, 'agent time')];
const tAlive = voice.on(10, 'keeps the right state alive');
const tRebuild = voice.on(10, 'rebuilding');

// ── the tape ───────────────────────────────────────────────────────────────
const TAPE = { x: 100, y: 150, h: 40, w: 1080 };
const TAPE0 = { y: 250, h: 70 };
const rand = mulberry32(44);
const SEGS: { x: number; w: number; tool: boolean }[] = [];
{
  let x = 0;
  let tool = false;
  while (x < TAPE.w) {
    const w = Math.min(TAPE.w - x, tool ? 22 + rand() * 22 : 60 + rand() * 70);
    SEGS.push({ x, w, tool });
    x += w;
    tool = !tool;
  }
}
const TOOL_LABEL = SEGS.findIndex((sg) => sg.tool && sg.x > 420);

// ── shelves and cache blocks ───────────────────────────────────────────────
const GPU_Y = 300; // plank top
const CPU_Y = 430;
const BLK_H = 30;
const blkX = (k: number) => 100 + 70 * k;
const BLK_W = 62;
const S_GPU_X = 966;
const S_CPU_X = 686;

// ── the sandbox ────────────────────────────────────────────────────────────
type Rect = { x: number; y: number; w: number; h: number };
const PCOLS = 14;
const PROWS = 6;
const DIRTY: number[] = [];
while (DIRTY.length < 14) {
  const i = Math.floor(rand() * PCOLS * PROWS);
  if (!DIRTY.includes(i)) DIRTY.push(i);
}
const DIRTY_AT = new Map<number, number>(DIRTY.map((p, k) => [p, k]));
const SB_SMALL: Rect = { x: 980, y: 366, w: 190, h: 112 };
const SB_BIG: Rect = { x: 140, y: 120, w: 620, h: 290 };
const SB_L6: Rect = { x: 70, y: 150, w: 320, h: 150 };
const SB_L7: Rect = { x: 80, y: 120, w: 340, h: 160 };
const SB_END: Rect = { x: 1020, y: 290, w: 170, h: 104 };
const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

// ── the zoom: the first 6,144 tokens ───────────────────────────────────────
const ZB = { x: 100, y: 240, w: 1080, h: 60 };
const bx = (tok: number) => ZB.x + (tok / 6144) * ZB.w;
const DOTS_EX = [2, 5]; // boundaries with a checkpoint in the example (2,560 = boundary 5)

// ── the other rollouts (line 1) ────────────────────────────────────────────
const ROLL = [
  { y: 230, len: 520 },
  { y: 290, len: 1000 },
  { y: 350, len: 640 },
];
const ITER_X = 860;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Sandbox({ r, opacity, grey = 0, dirty, label }: {
  r: Rect;
  opacity: number;
  grey?: number;
  dirty: (i: number) => number;
  label?: string;
}) {
  if (opacity <= 0.01) return null;
  const pad = r.w * 0.03;
  const top = r.h * 0.12;
  const cw = (r.w - pad * 2) / PCOLS;
  const ch = (r.h - pad - top) / PROWS;
  const pages: ReactElement[] = [];
  for (let i = 0; i < PCOLS * PROWS; i++) {
    const c = i % PCOLS;
    const rr = Math.floor(i / PCOLS);
    const d = dirty(i);
    const base = mix('#2c6b4b', '#4a5162', grey);
    pages.push(
      <rect key={i} x={r.x + pad + c * cw + cw * 0.1} y={r.y + top + rr * ch + ch * 0.1} width={cw * 0.8} height={ch * 0.8} rx={Math.min(4, cw * 0.15)} fill={mix(base, AMBER_LIT, d)} />,
    );
  }
  return (
    <g opacity={opacity}>
      <rect x={r.x - 14} y={r.y - 14} width={r.w + 28} height={r.h + 28} rx={24} fill={`url(#${UID}-ghalo)`} opacity={1 - grey} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={Math.min(16, r.w * 0.06)} fill={mix('#0f2a1f', '#1c2029', grey)} stroke={mix(SANDBOX, '#5b6272', grey)} strokeWidth={3} />
      <rect x={r.x} y={r.y} width={r.w} height={top * 0.8} rx={Math.min(16, r.w * 0.06)} fill={mix(SANDBOX, '#5b6272', grey)} opacity={0.5} />
      {label && r.w > 300 && (
        <text x={r.x + 16} y={r.y + top * 0.42} fontSize={22} fontWeight={700} fill="#d9fbe9" dominantBaseline="middle">
          {label}
        </text>
      )}
      {pages}
    </g>
  );
}

function Block({ x, y, color, glow = 0, opacity = 1 }: { x: number; y: number; color: string; glow?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - 5} y={y - 5} width={BLK_W + 10} height={BLK_H + 10} rx={9} fill={rgba(GPU_LIT, 0.3 * glow)} />}
      <rect x={x} y={y} width={BLK_W} height={BLK_H} rx={6} fill={color} />
      <rect x={x + 4} y={y + 4} width={BLK_W - 8} height={6} rx={3} fill="#ffffff" opacity={0.18} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const out: ReactElement[] = [];

  // ═══ the tape (lines 0–4, back in 10) ═════════════════════════════════════
  const grow = win(T, 0.2, tMillion + 0.6, ease.move);
  const lanesU = win(T, t4, 0.8, ease.move) * (1 - win(T, t5, 0.6, ease.move));
  const tapeOut = win(T, t5 + 0.4, 0.7, ease.move);
  const tapeBack = win(T, t10, 1.0, ease.move);
  const tapeO = Math.max(1 - tapeOut, tapeBack);
  const dashed = win(T, tUnfinished, 0.6) * (1 - win(T, t2, 0.6));
  const rise = win(T, t1, 0.9, ease.move);
  const ty = T < t5 ? lerp(TAPE0.y, TAPE.y, rise) : TAPE.y;
  const th = T < t5 ? lerp(TAPE0.h, TAPE.h, rise) : TAPE.h;
  if (tapeO > 0.01) {
    const vis = TAPE.w * grow;
    const segs: ReactElement[] = [];
    SEGS.forEach((sg, i) => {
      if (sg.x >= vis) return;
      const w = Math.min(sg.w, vis - sg.x) - 1.5;
      const beyond = TAPE.x + sg.x >= ITER_X;
      const glowEnd = tapeBack * (0.85 + 0.15 * Math.sin(T * 2 + i * 0.4));
      const col = sg.tool ? mix('#2f8a62', SANDBOX_LIT, 0.25 + 0.3 * glowEnd) : mix('#d9cfb6', TOKEN, glowEnd);
      segs.push(
        <rect
          key={i}
          x={TAPE.x + sg.x}
          y={ty}
          width={Math.max(0, w)}
          height={th}
          rx={4}
          fill={beyond && dashed > 0 ? 'none' : col}
          stroke={beyond && dashed > 0 ? SOFT : 'none'}
          strokeDasharray="6 5"
          strokeWidth={2}
          opacity={beyond && dashed > 0 ? 0.8 : 1}
        />,
      );
    });
    out.push(
      <g key="tape" opacity={tapeO * (1 - lanesU)}>
        {tapeBack > 0 && <rect x={TAPE.x - 12} y={TAPE.y - 12} width={TAPE.w + 24} height={TAPE.h + 24} rx={16} fill={rgba(AMBER_LIT, 0.12 * tapeBack)} />}
        {segs}
        <rect x={TAPE.x} y={ty} width={vis} height={th} fill={`url(#${UID}-ticks)`} opacity={0.5} />
        {grow > 0 && grow < 1 && <circle cx={TAPE.x + vis} cy={ty + th / 2} r={12} fill="#fff6d8" />}
      </g>,
    );
  }
  // L0 labels and the counter
  {
    const cnt = Math.round(1000 * win(T, 0.2, tMillion + 0.6, ease.move));
    const cntTxt = cnt >= 1000 ? '1M' : `${cnt}K`;
    const o = 1 - win(T, voice.end(1) + 0.4, 0.5, ease.move);
    out.push(
      <g key="l0" opacity={o}>
        <Txt x={lerp(640, TAPE.x + TAPE.w, rise)} y={lerp(170, 104, rise)} size={lerp(72, 36, rise)} anchor={rise > 0.5 ? 'end' : 'middle'} weight={800} color={TOKEN} opacity={win(T, tGrow - 0.4, 0.5)}>
          {`up to ${cntTxt} tokens`}
        </Txt>
        <Txt x={640} y={92} size={26} color={SOFT} opacity={win(T, tAgentic, 0.5) * (1 - win(T, t1, 0.5, ease.move))}>
          agentic RL = practising tasks with tools
        </Txt>
      </g>,
    );
    const toolO = win(T, tTool, 0.4) * (1 - win(T, t1, 0.5, ease.move));
    if (toolO > 0 && TOOL_LABEL >= 0) {
      const sg = SEGS[TOOL_LABEL];
      const cx = TAPE.x + sg.x + sg.w / 2;
      out.push(
        <g key="toolL" opacity={toolO}>
          <line x1={cx} y1={TAPE0.y + TAPE0.h + 4} x2={cx} y2={TAPE0.y + TAPE0.h + 22} stroke={SANDBOX_LIT} strokeWidth={2} />
          <Txt x={cx} y={TAPE0.y + TAPE0.h + 40} size={26} color={SANDBOX_LIT} weight={700}>
            tool result
          </Txt>
        </g>,
      );
    }
  }

  // ═══ L1 other rollouts, the iteration line, the replay ════════════════════
  if (T >= t1 - 0.2 && T < t2 + 1) {
    const o = win(T, t1, 0.6) * (1 - win(T, t2, 0.6, ease.move));
    const line = win(T, tStop, 0.6, ease.draw);
    const items: ReactElement[] = [];
    ROLL.forEach((r, i) => {
      const len = r.len * win(T, t1 + i * 0.15, 0.9, ease.move);
      const over = r.len > ITER_X - TAPE.x;
      const inside = Math.min(len, ITER_X - TAPE.x);
      items.push(<rect key={`r${i}`} x={TAPE.x} y={r.y} width={inside} height={26} rx={4} fill="#d9cfb6" opacity={0.85} />);
      if (over && len > ITER_X - TAPE.x)
        items.push(
          <rect key={`ro${i}`} x={ITER_X} y={r.y} width={len - (ITER_X - TAPE.x)} height={26} rx={4} fill={dashed > 0 ? 'none' : '#d9cfb6'} stroke={SOFT} strokeWidth={dashed > 0 ? 2 : 0} strokeDasharray="6 5" opacity={0.85} />,
        );
      if (!over) items.push(<Check key={`c${i}`} x={TAPE.x + r.len + 26} y={r.y + 13} s={0.9} u={win(T, tUnfinished, 0.5, ease.draw)} />);
    });
    if (line > 0)
      items.push(
        <g key="it">
          <line x1={ITER_X} y1={TAPE.y - 24} x2={ITER_X} y2={lerp(TAPE.y - 24, 400, line)} stroke={INK} strokeWidth={3} strokeDasharray="10 6" />
          <Txt x={ITER_X} y={420} size={22} color={SOFT} weight={500} opacity={line}>
            end of an iteration
          </Txt>
        </g>,
      );
    items.push(
      <Txt key="pr" x={TAPE.x} y={452} size={26} anchor="start" color={INK} opacity={win(T, tBetween, 0.5)}>
        partial rollout = pause, resume next round
      </Txt>,
    );
    // the replay of a lost prefix: a red ghost crawling from token 0, with a clock
    const rp = win(T, tReplay, voice.end(1) - tReplay + 0.6, ease.linear);
    if (rp > 0) {
      const gx = TAPE.x + (ITER_X - TAPE.x) * rp;
      items.push(
        <g key="ghost">
          <rect x={TAPE.x} y={TAPE.y - 6} width={gx - TAPE.x} height={TAPE.h + 12} rx={6} fill={rgba(RED, 0.28)} stroke={RED} strokeWidth={2.5} />
          <circle cx={gx} cy={TAPE.y - 46} r={28} fill="#1a0b0d" stroke={RED} strokeWidth={4} />
          <line x1={gx} y1={TAPE.y - 46} x2={gx + 20 * Math.sin(T * 6)} y2={TAPE.y - 46 - 20 * Math.cos(T * 6)} stroke={RED_TEXT} strokeWidth={4} strokeLinecap="round" />
          <Txt x={TAPE.x} y={TAPE.y - 46} size={28} anchor="start" color={RED_TEXT} weight={800} opacity={win(T, tExpensive, 0.4)}>
            replay from token 0: very expensive
          </Txt>
        </g>,
      );
    }
    out.push(
      <g key="l1" opacity={o}>
        {items}
      </g>,
    );
  }

  // ═══ L0 / L5–L7 / L10 the sandbox ═════════════════════════════════════════
  {
    const a0 = win(T, tEnv, 0.6, ease.pop) * (1 - win(T, t1, 0.6, ease.move));
    const grow5 = win(T, tPersist - 0.3, 1.3, ease.move);
    const to6 = win(T, t6, 0.9, ease.move);
    const to7 = win(T, t7, 0.9, ease.move);
    const out8 = win(T, t8, 0.6, ease.move);
    const back10 = win(T, t10 + 0.6, 0.8, ease.move);
    let r = SB_SMALL;
    let o = a0;
    if (T >= t5) {
      r = lerpRect(lerpRect(lerpRect(SB_SMALL, SB_BIG, grow5), SB_L6, to6), SB_L7, to7);
      o = win(T, t5 + 0.2, 0.5) * (1 - out8);
    }
    if (T >= t10) {
      r = SB_END;
      o = back10;
    }
    // pages dirty as the agent works, and go clean when checkpointed
    const copy = win(T, tCheckpoints, 1.2, ease.linear);
    const dirty = (i: number) => {
      const k = DIRTY_AT.get(i);
      if (k === undefined || T < tAgentEnv || T > t6) return 0;
      const when = tAgentEnv + 0.3 + k * ((tCheckpoints - tAgentEnv - 0.6) / 14);
      const d = win(T, when, 0.3);
      const clean = win(T, tCheckpoints + (k / 14) * 1.0 + 0.6, 0.4);
      return d * (1 - clean) + blip(T, when, 0.5) * 0.3;
    };
    const grey = T >= t7 ? win(T, tFrees, 0.6) * (1 - win(T, tRuns + 0.2, 0.6)) : 0;
    const thread = T < t1 + 0.6 ? a0 : 0;
    if (thread > 0)
      out.push(
        <line key="thr" x1={TAPE.x + TAPE.w - 10} y1={TAPE0.y + TAPE0.h} x2={r.x + r.w / 2 + 10} y2={r.y} stroke={SANDBOX_LIT} strokeWidth={2.5} strokeDasharray="5 5" opacity={thread} />,
      );
    out.push(<Sandbox key="sb" r={r} opacity={o} grey={grey} dirty={dirty} label="sandbox" />);
    // L0 label
    out.push(
      <Txt key="sbl" x={SB_SMALL.x - 16} y={SB_SMALL.y + SB_SMALL.h / 2} size={26} anchor="end" color={SANDBOX_LIT} weight={700} opacity={a0}>
        sandbox: the agent&apos;s computer
      </Txt>,
    );
    // L5 labels and the checkpoint copies
    if (T >= t5 && T < t6 + 1) {
      const lo = 1 - win(T, t6, 0.5, ease.move);
      const copies: ReactElement[] = [];
      DIRTY.forEach((p, k) => {
        const u = clamp01(copy * 1.6 - (k / 14) * 0.6);
        if (u <= 0) return;
        const c = p % PCOLS;
        const rr = Math.floor(p / PCOLS);
        const cw = (SB_BIG.w - SB_BIG.w * 0.06) / PCOLS;
        const chh = (SB_BIG.h - SB_BIG.w * 0.03 - SB_BIG.h * 0.12) / PROWS;
        const sx0 = SB_BIG.x + SB_BIG.w * 0.03 + c * cw + cw / 2;
        const sy0 = SB_BIG.y + SB_BIG.h * 0.12 + rr * chh + chh / 2;
        const tx = 900 + (k % 7) * 40;
        const ty = 240 + Math.floor(k / 7) * 40;
        const e = ease.move(u);
        copies.push(<rect key={k} x={lerp(sx0, tx, e) - 15} y={lerp(sy0, ty, e) - 15} width={30} height={30} rx={4} fill={AMBER_LIT} />);
      });
      out.push(
        <g key="l5" opacity={lo}>
          {copy > 0 && <rect x={880} y={220} width={300} height={100} rx={12} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} strokeDasharray="8 6" />}
          {copies}
          <Txt x={450} y={74} size={30} weight={700} color={INK} opacity={win(T, tAgentEnv, 0.5)}>
            AgentENV: one task = one microVM
          </Txt>
          <Txt x={450} y={448} size={26} color={SOFT} opacity={win(T, tMicro, 0.5)}>
            microVM = a tiny virtual computer
          </Txt>
          <Txt x={1030} y={150} size={24} color={AMBER_TEXT} weight={700} opacity={win(T, tCheckpoints, 0.5)}>
            dirtied page =
          </Txt>
          <Txt x={1030} y={180} size={24} color={SOFT} opacity={win(T, tCheckpoints, 0.5)}>
            changed since checkpoint
          </Txt>
          <Txt x={1030} y={360} size={26} color={AMBER_TEXT} weight={700} opacity={win(T, tDirtied, 0.5)}>
            saved: only the changed pages
          </Txt>
        </g>,
      );
    }
  }

  // ═══ L2–L4 shelves, blocks, S ═════════════════════════════════════════════
  if (T >= t2 && T < t5 + 1) {
    const o = win(T, t2, 0.6) * (1 - win(T, t5 + 0.3, 0.6, ease.move));
    const drop = win(T, t2 + 0.2, 1.0, ease.move);
    const down = win(T, tIdle + 0.3, 1.3, ease.linear);
    const sIn = win(T, tDelta, 0.5, ease.pop);
    const evict = win(T, tMoves, 0.9, ease.move);
    const fetch = win(T, tMoves + 1.0, 0.9, ease.move);
    const clasp = blip(T, tKeeping, 1.0) + blip(T, tKeeping + 1.0, 1.0);
    const cache = win(T, tContexts, 3.0, ease.linear) * (1 - 0.35 * win(T, tLowers + 0.5, 1.2, ease.move));
    const hot = clamp01((cache - 0.75) / 0.2) * (T < t5 ? 1 : 0);
    const items: ReactElement[] = [];
    // planks
    items.push(
      <g key="planks">
        <rect x={90} y={GPU_Y} width={900} height={8} rx={3} fill={GPU} opacity={0.8} />
        <rect x={90} y={CPU_Y} width={900} height={8} rx={3} fill={CPU} opacity={0.7} />
      </g>,
    );
    const shelfY = (onGpu: number) => lerp(CPU_Y - BLK_H - 2, GPU_Y - BLK_H - 2, onGpu);
    for (let k = 0; k < 12; k++) {
      // where block k sits: on the GPU (1) or the pool (0)
      let onGpu = 1;
      if (k < 8) onGpu = 1 - stag(down, k, 8, 2);
      if (k < 8) onGpu = lerp(onGpu, 1, fetch);
      if (k >= 8) onGpu = 1 - evict;
      const yy = lerp(TAPE.y + 5, shelfY(onGpu), drop);
      const xx = lerp(TAPE.x + k * 90 + 14, blkX(k), drop);
      const col = mix(CPU, GPU, onGpu);
      items.push(<Block key={`b${k}`} x={xx} y={yy} color={col} glow={onGpu > 0.9 ? 0.4 + 0.3 * Math.sin(T * 2 + k) : 0} opacity={drop} />);
      if (hot > 0.01 && onGpu > 0.9) items.push(<rect key={`hb${k}`} x={xx - 2} y={yy - 2} width={BLK_W + 4} height={BLK_H + 4} rx={7} fill="none" stroke={RED} strokeWidth={3} opacity={hot} />);
    }
    // the two states S, clasped to the last block of their stretch
    if (sIn > 0) {
      const sCpuY = shelfY(fetch) + BLK_H / 2;
      const sGpuY = shelfY(1 - evict) + BLK_H / 2;
      const claspCol = mix(AMBER_LIT, '#ffffff', clasp);
      items.push(
        <g key="S" opacity={sIn}>
          <line x1={blkX(7) + BLK_W} y1={sCpuY} x2={S_CPU_X - 20} y2={sCpuY} stroke={claspCol} strokeWidth={4 + 3 * clasp} />
          <StateDisc uid={UID} x={S_CPU_X} y={sCpuY} r={20 * sIn} glow={0.6 + clasp} />
          <line x1={blkX(11) + BLK_W} y1={sGpuY} x2={S_GPU_X - 20} y2={sGpuY} stroke={claspCol} strokeWidth={4 + 3 * clasp} />
          <StateDisc uid={UID} x={S_GPU_X} y={sGpuY} r={20 * sIn} glow={0.6 + clasp} />
        </g>,
      );
    }
    // labels
    const l2 = 1 - win(T, tMoves, 0.4, ease.move);
    const l3 = win(T, tMoves, 0.4) * (1 - win(T, t4, 0.5, ease.move));
    items.push(
      <g key="lab">
        <Txt x={100} y={250} size={26} anchor="start" color={GPU_LIT} weight={700} opacity={drop}>
          GPU: active blocks
        </Txt>
        <Txt x={100} y={380} size={26} anchor="start" color={'#b8c6dc'} weight={700} opacity={win(T, tIdle, 0.5)}>
          CPU memory pool: idle prefixes
        </Txt>
        <Txt x={990} y={345} size={24} anchor="end" color={SOFT} opacity={win(T, tWriteBack, 0.5) * l2}>
          written back only when pushed off the GPU
        </Txt>
        <Txt x={990} y={345} size={26} anchor="end" color={AMBER_TEXT} weight={700} opacity={l3}>
          S + its cache blocks travel together
        </Txt>
        <Txt x={1180} y={250} size={24} anchor="end" color={AMBER_TEXT} opacity={win(T, tDelta, 0.5) * (1 - win(T, t4, 0.5, ease.move))}>
          S: fixed size, one copy per request
        </Txt>
        <Txt x={100} y={470} size={24} anchor="start" color={SOFT} opacity={win(T, tMatching, 0.5) * (1 - win(T, t4, 0.5, ease.move))}>
          cache blocks: grow with the tokens
        </Txt>
      </g>,
    );
    out.push(
      <g key="shelves" opacity={o}>
        {items}
      </g>,
    );

    // L4: lanes and the three dials
    if (lanesU > 0) {
      const lens = [0.55, 0.7, 0.62, 0.8, 0.5, 0.66];
      const longer = win(T, tContexts, 3.0, ease.linear);
      const drops = [6, 5, 4].map((_, i) => win(T, tLowers + i * 0.45, 0.4));
      const lanes: ReactElement[] = [];
      lens.forEach((l, i) => {
        const gone = i >= 3 ? drops[5 - i] : 0;
        const w = TAPE.w * Math.min(1, l * (1 + 0.45 * longer));
        lanes.push(
          <rect key={i} x={TAPE.x} y={TAPE.y + i * 7} width={w} height={5} rx={2} fill={gone > 0.5 ? 'none' : i % 2 ? '#d9cfb6' : TOKEN} stroke={gone > 0.5 ? DIM : 'none'} strokeDasharray="5 4" strokeWidth={1.5} opacity={1 - gone * 0.4} />,
        );
      });
      const active = 1 - (drops[0] + drops[1] + drops[2]) / 6;
      const queued = 0.2 + 0.55 * win(T, tWatches, 2.5, ease.linear);
      const meters: [string, number, string][] = [
        ['active requests', active, TOKEN],
        ['queued requests', queued, SOFT],
        ['cache use', cache, mix(GPU_LIT, RED, hot)],
      ];
      out.push(
        <g key="lanes" opacity={lanesU * o}>
          {lanes}
          <Txt x={TAPE.x} y={TAPE.y + TAPE.h + 22} size={24} anchor="start" color={INK} opacity={win(T, tLowers, 0.4)}>
            concurrency = requests at once
          </Txt>
          <Example x={TAPE.x + TAPE.w} y={TAPE.y + TAPE.h + 22} anchor="end">
            a sketch
          </Example>
          {meters.map(([name, v, col], i) => (
            <g key={name} opacity={win(T, i === 2 ? tPressure : tWatches + i * 0.3, 0.4)}>
              <Txt x={100 + i * 370} y={64} size={22} anchor="start" color={SOFT} weight={600}>
                {name}
              </Txt>
              <rect x={100 + i * 370} y={82} width={300} height={16} rx={5} fill="rgba(255,255,255,0.06)" stroke={DIM} strokeWidth={1.5} />
              {i === 2 && <rect x={100 + i * 370 + 255} y={82} width={45} height={16} rx={4} fill={rgba(RED, 0.25)} />}
              <rect x={102 + i * 370} y={84} width={296 * clamp01(v)} height={12} rx={4} fill={col} />
            </g>
          ))}
        </g>,
      );
    }
  }

  // ═══ L6 checkpoint and resume, on one time scale ══════════════════════════
  if (T >= t6 && T < t8 + 1) {
    const PX = 2.6; // px per millisecond
    const o6 = 1 - win(T, t7, 0.6, ease.move);
    const fillC = clamp01((T - t133) / 1.33) * 133;
    const fillR = clamp01((T - t49) / 0.49) * 49;
    const row = (y: number, name: string, ms: number, fill: number, nameAt: number, numAt: number) => (
      <g key={name} opacity={win(T, nameAt, 0.4)}>
        <Txt x={520} y={y - 44} size={28} anchor="start" color={INK} weight={700}>
          {name}
        </Txt>
        <circle cx={470} cy={y} r={30} fill="#10151f" stroke={INK} strokeWidth={4} />
        <rect x={464} y={y - 42} width={12} height={8} rx={2} fill={INK} />
        <line x1={470} y1={y} x2={470 + 22 * Math.sin((fill / 133) * Math.PI * 2)} y2={y - 22 * Math.cos((fill / 133) * Math.PI * 2)} stroke={AMBER_LIT} strokeWidth={4} strokeLinecap="round" />
        <rect x={520} y={y - 14} width={ms * PX} height={28} rx={6} fill="none" stroke={DIM} strokeWidth={1.5} strokeDasharray="4 4" opacity={0.6} />
        <rect x={520} y={y - 14} width={fill * PX} height={28} rx={6} fill={AMBER_LIT} />
        <Txt x={520 + ms * PX + 18} y={y + 2} size={56} anchor="start" weight={800} color={AMBER_TEXT} opacity={win(T, numAt, 0.3)}>
          {`${ms} ms`}
        </Txt>
      </g>
    );
    out.push(
      <g key="l6" opacity={o6}>
        {row(240, 'checkpoint', 133, fillC, t6, t133)}
        {row(380, 'resume', 49, fillR, tResume, t49)}
        <Example x={520} y={452} anchor="start" opacity={win(T, t133, 0.5)}>
          best case: as low as
        </Example>
      </g>,
    );
    // L7: the two numbers stay, small
    out.push(
      <Txt key="l6s" x={1190} y={70} size={24} anchor="end" color={AMBER_TEXT} weight={700} opacity={win(T, t7 + 0.4, 0.5) * (1 - win(T, t8, 0.5, ease.move))}>
        checkpoint 133 ms · resume 49 ms
      </Txt>,
    );
  }

  // ═══ L7 pause, fork, snapshot ═════════════════════════════════════════════
  if (T >= t7 && T < t8 + 1) {
    const o = win(T, t7 + 0.3, 0.5) * (1 - win(T, t8, 0.6, ease.move));
    const TL = { x: 80, y: 430, w: 1120 };
    const fork = win(T, tFork, 1.0, ease.move);
    const judge = win(T, tJudging, 0.5, ease.pop);
    const snaps = win(T, tSnapshot, 0.9, ease.linear);
    const err = win(T, tRecovery, 0.4, ease.pop);
    const rewind = win(T, tRecovery + 0.3, 0.6, ease.draw);
    const SNAP_X = [0.16, 0.34, 0.52, 0.7, 0.85].map((f) => TL.x + f * TL.w);
    const ERR_X = TL.x + 0.94 * TL.w;
    const items: ReactElement[] = [];
    // the sandbox's life: 98 % waiting, 2 % working
    items.push(<rect key="life" x={TL.x} y={TL.y} width={TL.w} height={18} rx={6} fill="#4a5162" />);
    [0.1, 0.4, 0.62, 0.88].forEach((f, i) => items.push(<rect key={`w${i}`} x={TL.x + f * TL.w} y={TL.y} width={TL.w * 0.005} height={18} fill={SANDBOX_LIT} />));
    items.push(
      <Txt key="wl" x={TL.x} y={TL.y + 44} size={24} anchor="start" color={SOFT} opacity={win(T, t7, 0.5)}>
        waiting on the model: up to 98% of its life
      </Txt>,
    );
    // paused
    items.push(
      <Txt key="pl" x={SB_L7.x + SB_L7.w / 2} y={SB_L7.y + SB_L7.h + 32} size={26} color={INK} weight={700} opacity={span(T, tFrees, tRuns + 0.2, 0.4, 0.5)}>
        paused: no memory, no CPU
      </Txt>,
    );
    // fork: a copy to judge, the original keeps running
    if (fork > 0) {
      const cr = lerpRect(SB_L7, { x: 560, y: 120, w: 340, h: 160 }, fork);
      items.push(<Sandbox key="copy" r={cr} opacity={Math.min(1, fork * 3)} dirty={(i) => (DIRTY_AT.has(i) ? 0.35 : 0)} />);
      items.push(
        <g key="judge" opacity={judge}>
          <line x1={1040} y1={150} x2={1040} y2={250} stroke={INK} strokeWidth={4} />
          <line x1={990} y1={170} x2={1090} y2={170} stroke={INK} strokeWidth={4} />
          <path d="M 990 170 L 975 205 L 1005 205 Z" fill="none" stroke={INK} strokeWidth={3} />
          <path d="M 1090 170 L 1075 205 L 1105 205 Z" fill="none" stroke={INK} strokeWidth={3} />
          <rect x={1015} y={250} width={50} height={8} rx={3} fill={INK} />
          <Txt x={1040} y={286} size={24} color={INK} weight={600}>
            judge
          </Txt>
        </g>,
      );
      items.push(
        <Txt key="fl" x={730} y={SB_L7.y + SB_L7.h + 32} size={26} color={INK} weight={700} opacity={win(T, tJudging, 0.4)}>
          fork: a copy to judge, original kept
        </Txt>,
      );
    }
    // snapshots drop onto the life line; an error rewinds to the last one
    SNAP_X.forEach((x, i) => {
      const u = stag(snaps, i, 5, 1.5);
      if (u <= 0) return;
      const y = lerp(TL.y - 60, TL.y - 4, ease.enter(u));
      const used = i === 4 ? blip(T, tRecovery + 0.8, 0.8) : 0;
      items.push(<rect key={`sn${i}`} x={x - 11} y={y - 22} width={22} height={22} rx={4} fill={mix(SANDBOX_LIT, '#ffffff', used)} stroke="#d9fbe9" strokeWidth={2} opacity={u} />);
    });
    if (err > 0) {
      items.push(
        <g key="err" opacity={err}>
          <line x1={ERR_X - 12} y1={TL.y - 30} x2={ERR_X + 12} y2={TL.y - 6} stroke={RED} strokeWidth={5} strokeLinecap="round" />
          <line x1={ERR_X + 12} y1={TL.y - 30} x2={ERR_X - 12} y2={TL.y - 6} stroke={RED} strokeWidth={5} strokeLinecap="round" />
        </g>,
      );
      const x0 = ERR_X;
      const x1 = SNAP_X[4];
      const len = 120;
      items.push(
        <path key="rw" d={`M ${x0} ${TL.y - 34} Q ${(x0 + x1) / 2} ${TL.y - 70} ${x1} ${TL.y - 34}`} fill="none" stroke={SANDBOX_LIT} strokeWidth={4} strokeDasharray={len} strokeDashoffset={len * (1 - rewind)} />,
      );
      if (rewind >= 1) items.push(<path key="rwh" d={`M ${x1 + 4} ${TL.y - 52} L ${x1} ${TL.y - 34} L ${x1 + 18} ${TL.y - 30}`} fill="none" stroke={SANDBOX_LIT} strokeWidth={4} />);
    }
    items.push(
      <Txt key="snl" x={TL.x + TL.w} y={TL.y - 74} size={24} anchor="end" color={SANDBOX_LIT} weight={700} opacity={win(T, tSnapshot, 0.4)}>
        snapshot: a recovery point
      </Txt>,
    );
    out.push(
      <g key="l7" opacity={o}>
        {items}
      </g>,
    );
  }

  // ═══ L8–L9 the first 6,144 tokens ═════════════════════════════════════════
  if (T >= t8 && T < t10 + 1.2) {
    const zin = win(T, t8, 0.9, ease.move);
    const zout = win(T, t10, 1.0, ease.move);
    const o = zin * (1 - zout);
    const w = ZB.w * lerp(0.02, 1, zin) * lerp(1, 0.02, zout);
    const sc = w / ZB.w;
    const X = (tok: number) => ZB.x + (tok / 6144) * w;
    const both = win(T, tBoth + 0.6, 0.5);
    const sparse = blip(T, tSparse, 0.9);
    const inL9 = win(T, t9, 0.6, ease.move);
    const hit = win(T, t2560, 0.5, ease.pop);
    const restore = blip(T, tRestore, 1.0);
    const items: ReactElement[] = [];
    // the block, its twelve hash blocks, the prefill sweep
    const sweep = win(T, tResumes, 2.6, ease.linear);
    for (let k = 0; k < 12; k++) {
      const x0 = X(k * 512);
      const cw = (512 / 6144) * w;
      const skipped = k < 5 ? win(T, tNoRe, 0.6) : 0;
      items.push(<rect key={`h${k}`} x={x0 + 1.5} y={ZB.y} width={Math.max(0, cw - 3)} height={ZB.h} rx={5} fill={mix('#3a3f4c', '#262a33', skipped)} stroke={SOFT} strokeWidth={1} />);
    }
    // the stretch prefilled again in the example: 2,560 → 3,300
    const redoU = win(T, tPrefilled, 0.5) * (1 - inL9);
    if (redoU > 0) items.push(<rect key="redo" x={X(2560)} y={ZB.y} width={X(3300) - X(2560)} height={ZB.h} rx={4} fill={rgba(RED, 0.45)} stroke={RED} strokeWidth={2.5} opacity={redoU} />);
    // L9: prefill resumes from 2,560 and runs right
    if (sweep > 0) items.push(<rect key="pf" x={X(2560)} y={ZB.y + 8} width={(X(5200) - X(2560)) * sweep} height={ZB.h - 16} rx={4} fill={TOKEN} opacity={0.9} />);
    // not recomputed: the stretch before 2,560, struck through
    const noRe = win(T, tNoRe, 0.6);
    if (noRe > 0) items.push(<Strike key="nr" x1={X(0) + 6} y1={ZB.y + ZB.h / 2} x2={X(2560) - 6} y2={ZB.y + ZB.h / 2} u={noRe} color={DIM} width={5} />);
    // MLA blocks below, KDA checkpoints above, at the boundaries
    for (let k = 0; k < 6; k++) {
      const gone = k === 5 ? inL9 : 0;
      const glow = k < 5 ? restore : 0;
      items.push(
        <g key={`m${k}`} opacity={win(T, t8 + 0.6 + k * 0.06, 0.4) * (1 - gone)}>
          {glow > 0.01 && <rect x={X(k * 512) - 2} y={ZB.y + ZB.h + 12} width={(512 / 6144) * w + 4} height={34} rx={7} fill={rgba(GPU_LIT, 0.45 * glow)} />}
          <rect x={X(k * 512) + 3} y={ZB.y + ZB.h + 16} width={Math.max(0, (512 / 6144) * w - 6)} height={26} rx={5} fill={GPU} />
        </g>,
      );
    }
    for (let k = 1; k <= 12; k++) {
      const x = X(k * 512);
      const has = DOTS_EX.includes(k);
      const exDot = k === 2 ? 1 - inL9 : 1;
      const lit = has && k <= 6 ? both : 0;
      const isHit = k === 5;
      const col = isHit && hit > 0 ? mix('#9aa3b5', ORANGE, hit) : '#9aa3b5';
      items.push(
        <g key={`d${k}`} opacity={win(T, t8 + 0.7, 0.4)}>
          {lit > 0 && <line x1={x} y1={ZB.y - 18} x2={x} y2={ZB.y + ZB.h + 42} stroke={GREEN} strokeWidth={3} opacity={lit * (k === 2 ? exDot : 1)} />}
          {has ? (
            <>
              <circle cx={x} cy={ZB.y - 26} r={(11 + 5 * (isHit ? hit : 0)) * (1 + 0.2 * sparse)} fill={col} opacity={exDot} />
              {exDot < 1 && <circle cx={x} cy={ZB.y - 26} r={10 * (1 + 0.25 * sparse)} fill="none" stroke="#9aa3b5" strokeWidth={2.5} opacity={1 - exDot} />}
            </>
          ) : (
            <circle cx={x} cy={ZB.y - 26} r={10 * (1 + 0.25 * sparse)} fill="none" stroke="#9aa3b5" strokeWidth={2.5} />
          )}
        </g>,
      );
    }
    // the checkpoint S at 2,560 copies into the new request's own state
    const sCopy = win(T, tRestore, 0.9, ease.move);
    if (sCopy > 0) {
      items.push(<StateDisc key="sc" uid={UID} x={X(2560)} y={lerp(ZB.y - 26, ZB.y + ZB.h + 104, sCopy)} r={22} glow={0.8} />);
    }
    // the request's pointer: an example at 3,300, falling back to 2,560; then the paper's 2,800
    const hop1 = win(T, tFalls, 0.5, ease.move);
    const hop2 = win(T, tLongest, 0.5, ease.move);
    let px = lerp(lerp(X(3300), X(3072), hop1), X(2560), hop2);
    px = lerp(px, X(2800), inL9);
    const bounce = 12 * (blip(T, tFalls, 0.5) + blip(T, tLongest, 0.5));
    if (zin > 0.6 && zout < 0.5) {
      const py = ZB.y + ZB.h + 64 - bounce;
      items.push(<polygon key="ptr" points={`${px},${py - 14} ${px - 12},${py + 6} ${px + 12},${py + 6}`} fill={inL9 > 0.5 ? TOKEN : AMBER_LIT} />);
    }
    // labels
    const lab8 = 1 - inL9;
    out.push(
      <g key="zoom" opacity={o}>
        {items}
        <g opacity={sc > 0.9 ? 1 : 0}>
          <Txt x={640} y={130} size={34} weight={800} color={INK} opacity={win(T, t8 + 0.8, 0.5) * lab8}>
            12 × 512 = 6,144
          </Txt>
          <Txt x={ZB.x} y={ZB.y - 64} size={22} anchor="start" color={SOFT} opacity={win(T, tSparse, 0.4) * lab8}>
            ● checkpoint   ○ no checkpoint
          </Txt>
          <Example x={X(3300)} y={ZB.y + ZB.h + 100} opacity={win(T, t8 + 0.9, 0.5) * (1 - win(T, tLater, 0.4, ease.move)) * lab8}>
            an example: 3,300 tokens match
          </Example>
          <Txt x={640} y={ZB.y + ZB.h + 150} size={26} color={RED_TEXT} weight={700} opacity={win(T, tLater, 0.4) * lab8}>
            falls back to 2,560: 740 tokens redone
          </Txt>
          <Example x={ZB.x + ZB.w} y={ZB.y - 64} anchor="end" opacity={win(T, t8 + 0.9, 0.5) * lab8}>
            an example
          </Example>
          {/* line 9 */}
          <Txt x={640} y={92} size={26} color={INK} weight={600} opacity={inL9}>
            from the paper: the first 2,800 tokens match
          </Txt>
          <Txt x={X(2560)} y={150} size={34} weight={800} color={ORANGE} opacity={hit}>
            2,560 = 5 × 512
          </Txt>
          <Txt x={(X(0) + X(2560)) / 2} y={ZB.y + ZB.h + 100} size={24} color={SOFT} weight={600} opacity={win(T, tNoRe, 0.4)}>
            before 2,560: not recomputed
          </Txt>
          <Txt x={X(2560) + 34} y={ZB.y + ZB.h + 104} size={26} anchor="start" color={AMBER_TEXT} weight={700} opacity={win(T, tResumes, 0.4)}>
            prefill resumes at 2,560
          </Txt>
        </g>
      </g>,
    );
  }

  // ═══ L10 the whole thing, kept alive ══════════════════════════════════════
  if (T >= t10 + 0.3) {
    const a = win(T, t10 + 0.5, 0.8, ease.move);
    const items: ReactElement[] = [];
    items.push(
      <g key="pl" opacity={a}>
        <rect x={90} y={GPU_Y} width={900} height={8} rx={3} fill={GPU} opacity={0.8} />
        <rect x={90} y={CPU_Y} width={900} height={8} rx={3} fill={CPU} opacity={0.7} />
      </g>,
    );
    for (let k = 0; k < 12; k++) {
      const onGpu = k < 8;
      items.push(<Block key={`eb${k}`} x={blkX(k)} y={(onGpu ? GPU_Y : CPU_Y) - BLK_H - 2} color={onGpu ? GPU : CPU} glow={onGpu ? 0.35 + 0.25 * Math.sin(T * 1.6 + k * 0.5) : 0} opacity={stag(a, k, 12, 3)} />);
    }
    items.push(<StateDisc key="es1" uid={UID} x={S_CPU_X} y={GPU_Y - BLK_H / 2 - 2} r={20} opacity={a} glow={0.7} />);
    items.push(<StateDisc key="es2" uid={UID} x={S_GPU_X} y={CPU_Y - BLK_H / 2 - 2} r={20} opacity={a} glow={0.7} />);
    // the hit point keeps its number
    items.push(
      <g key="hp" opacity={a}>
        <circle cx={TAPE.x + 3} cy={TAPE.y - 20} r={7} fill={ORANGE} />
        <Txt x={TAPE.x + 16} y={TAPE.y - 22} size={22} anchor="start" color={ORANGE} weight={700}>
          resumed at 2,560
        </Txt>
      </g>,
    );
    // three tags, one per scale
    const TAGS: [string, string][] = [
      ['tokens: one state S', AMBER_TEXT],
      ['layers: block summaries', '#5fd9c9'],
      ['agent time: checkpoints', SANDBOX_LIT],
    ];
    TAGS.forEach(([t, col], i) => {
      const u = win(T, tTags[i], 0.4, ease.pop);
      const cx = 240 + i * 330;
      items.push(
        <g key={t} opacity={u}>
          <rect x={cx - 140} y={CPU_Y + 44} width={280} height={44} rx={22} fill="rgba(255,255,255,0.05)" stroke={col} strokeWidth={2} />
          <Txt x={cx} y={CPU_Y + 67} size={22} color={col} weight={700}>
            {t}
          </Txt>
        </g>,
      );
    });
    // the replay-from-zero ghost comes back only to be struck out
    const gIn = win(T, tAlive, 0.5);
    const gOut = win(T, tRebuild + 0.7, 0.6, ease.move);
    if (gIn > 0 && gOut < 1) {
      items.push(
        <g key="g10" opacity={gIn * (1 - gOut)}>
          <rect x={TAPE.x} y={84} width={TAPE.w * 0.62} height={22} rx={5} fill={rgba(RED, 0.2)} stroke={RED} strokeWidth={2} strokeDasharray="7 5" />
          <Txt x={TAPE.x + TAPE.w * 0.62 + 16} y={96} size={24} anchor="start" color={RED_TEXT} weight={700}>
            replay from token 0
          </Txt>
          <Strike x1={TAPE.x - 8} y1={95} x2={TAPE.x + TAPE.w * 0.62 + 260} y2={95} u={win(T, tRebuild, 0.6, ease.draw)} width={5} />
        </g>,
      );
    }
    out.push(<g key="l10">{items}</g>);
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <pattern id={`${UID}-ticks`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={0.0056} height={1}>
          <rect x={0} y={0.18} width={0.0011} height={0.64} fill="#7a6f58" />
        </pattern>
      </defs>
      {out}
    </g>
  );
}

export const vizScene = () => scene;
