// Agentic World Models, chapter 5: a violet twin of the real environment — seven clusters of dots — is trained in three
// stages, graded by its own exam, and then stands in for reality while the policy learns from the dream.
import type { ReactElement } from 'react';
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_LIT,
  ActionCard,
  BAD,
  CastDefs,
  DIM,
  GLOW,
  GOOD,
  INK,
  Label,
  MASK,
  MaskStrip,
  Mark,
  ObsCard,
  Pulse,
  REWARD,
  SOFT,
  TEAL_LIT,
  TWIN,
  TWIN_LIT,
  Token,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  vis,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const UID = 'agentic-world-models-5';

// ---- the rings: seven clusters of dots ---------------------------------------------------------------------------------
const K = 7;
const PER = 20;
const NAMES = ['Terminal', 'Search', 'MCP tools', 'Software Eng', 'Android', 'Web', 'OS'];
const rnd = mulberry32(51);
const DOTS = Array.from({ length: K * PER }, (_, j) => {
  const k = Math.floor(j / PER);
  const m = j % PER;
  const r = Math.sqrt((m + 0.5) / PER);
  const th = m * 2.39996;
  return {
    k,
    ux: Math.cos((j / (K * PER)) * Math.PI * 2 - Math.PI / 2),
    uy: Math.sin((j / (K * PER)) * Math.PI * 2 - Math.PI / 2),
    lx: r * Math.cos(th),
    ly: r * Math.sin(th),
    sx: (rnd() - 0.5) * 2.4,
    sy: (rnd() - 0.5) * 2.0,
    ph: rnd() * Math.PI * 2,
    jr: 0.92 + rnd() * 0.16,
  };
});
type RingPos = { x: number; y: number; R: number };
const clusterAngle = (k: number, spin: number) => -Math.PI / 2 + (k / K) * Math.PI * 2 + spin;

// ---- stage B: the stream of transitions through four gates --------------------------------------------------------
const GATES = [230, 330, 430, 530];
const FLOW_Y = 350;
const NCARD = 11;
const FATE = Array.from({ length: NCARD }, (_, k) => (k % 5 === 1 ? 0 : k % 7 === 5 ? 1 : k % 5 === 3 ? 2 : k % 11 === 9 ? 3 : -1));
// the pile for rejection sampling
const PILE = Array.from({ length: 220 }, (_, i) => {
  const a = rnd() * Math.PI;
  const r = Math.sqrt(rnd());
  return { x: 215 + Math.cos(a) * 125 * r, y: 470 - Math.sin(a) * 105 * r, keep: i % 9 === 0 };
});

// ---- AgentWorldBench: 2,170 samples, one dot each -----------------------------------------------------------------
const BENCH = 2170;
const COLS = 70;
const BX = 128;
const BY = 272;
const BP = 7;
function drawBench(ctx: CanvasRenderingContext2D, s: SceneState) {
  const pour = s.get(scene.ch.pour) as number;
  const o = (s.get(scene.ch.exam) as number) * (1 - (s.get(scene.ch.examOut) as number));
  if (o <= 0.01 || pour <= 0) return;
  const n = Math.floor(BENCH * pour);
  ctx.globalAlpha = o;
  ctx.fillStyle = '#7c5fd6';
  for (let i = 0; i < n; i++) {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    ctx.beginPath();
    ctx.arc(BX + c * BP, BY + r * BP, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- Sim RL results ---------------------------------------------------------------------------------------------------
const BOARD = [
  { name: 'starting policy', a: '65.4', b: '47.9', col: SOFT },
  { name: 'Sim RL, ordinary simulator', a: '66.7', b: '47.8', col: '#a3acba' },
  { name: 'Sim RL, Qwen-AgentWorld twin', a: '69.7', b: '55.0', col: TWIN_LIT },
];

const TAPE = ['A', 'O', 'A', 'O', 'A', 'O', 'A', 'O', 'A'] as const;
const DUST = Array.from({ length: 30 }, () => ({ x: rnd() * 1280, y: rnd() * 720, r: 0.8 + rnd() * 1.5, v: 3 + rnd() * 7 }));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0 — one model that acts and imagines; a second pulls away
  const block = tl.channel('block', 0);
  tl.tween(block, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(block, 2, { at: voice.at(1), dur: 1.0, ease: ease.move }); // shrinks into the agent
  const blockLabel = vis(tl, 'blockLabel', voice.on(0, 'one model'), voice.at(1), 0.5, 0.5);
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(0, 'tries'), dur: 1.4, ease: ease.move });

  // L1 — the real environment and its twin
  const title = vis(tl, 'title', voice.on(1, 'Qwen'), voice.at(3), 0.6, 0.5);
  const real = tl.channel<RingPos>('real', { x: 400, y: 345, R: 120 });
  const realO = tl.channel('realO', 0);
  tl.tween(realO, 1, { at: voice.on(1, 'Agent'), dur: 0.8, ease: ease.enter });
  tl.tween(realO, 0, { at: voice.at(3), dur: 0.8, ease: ease.move });
  tl.tween(realO, 1, { at: voice.at(9) + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(realO, 0, { at: voice.at(10), dur: 0.8, ease: ease.move });
  tl.set(real, { x: 330, y: 350, R: 110 }, voice.at(9));
  const realGrey = tl.channel('realGrey', 0);
  tl.tween(realGrey, 1, { at: voice.on(9, 'stand in'), dur: 1.0, ease: ease.move });
  const realName = vis(tl, 'realName', voice.on(1, 'real environment') - 0.6, voice.at(2), 0.5, 0.5);
  const realName2 = vis(tl, 'realName2', voice.on(9, 'real environment'), voice.at(10), 0.5, 0.5);
  const twin = tl.channel<RingPos>('twin', { x: 880, y: 345, R: 120 });
  const twinO = tl.channel('twinO', 0);
  tl.tween(twinO, 1, { at: voice.on(1, 'twin'), dur: 1.0, ease: ease.enter });
  const twinName = vis(tl, 'twinName', voice.on(1, 'whose'), voice.at(2) + 0.2, 0.5, 0.5);
  const act = tl.channel('act', 0);
  tl.tween(act, 1, { at: voice.on(1, 'predicting'), dur: 1.8, ease: ease.linear });
  const agentO = tl.channel('agentO', 0);
  tl.tween(agentO, 1, { at: voice.at(1), dur: 0.8, ease: ease.move });
  tl.tween(agentO, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(agentO, 1, { at: voice.at(9) + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(agentO, 0, { at: voice.at(12), dur: 0.8, ease: ease.move });
  tl.tween(agentO, 1, { at: voice.at(14) + 0.4, dur: 0.8, ease: ease.move });

  // L2 — seven domains; the twin scatters and settles into the same clusters
  const ringU = tl.channel('ringU', 0);
  tl.tween(ringU, 1, { at: voice.on(2, 'seven'), dur: 1.2, ease: ease.move });
  const scat = tl.channel('scat', 0);
  tl.tween(scat, 1, { at: voice.on(2, 'It trains'), dur: 0.8, ease: ease.move });
  tl.tween(scat, 0, { at: voice.on(2, 'domains'), dur: 1.8, ease: ease.move });
  const names = tl.channel('names', 0);
  tl.tween(names, 3, { at: voice.on(2, 'terminals'), dur: 2.6, ease: ease.linear });
  tl.tween(names, 7, { at: voice.on(2, 'and more'), dur: 0.6, ease: ease.linear });
  const namesO = tl.channel('namesO', 1);
  tl.tween(namesO, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });

  // Stage B — training the twin, beside it
  tl.tween(twin, { x: 920, y: 350, R: 138 }, { at: voice.at(3), dur: 1.0, ease: ease.move });
  const track = vis(tl, 'track', voice.on(3, 'Stage one'), voice.at(8), 0.5, 0.5);
  const stage = tl.channel('stage', 0);
  tl.tween(stage, 1, { at: voice.on(3, 'Stage one'), dur: 0.5, ease: ease.move });
  tl.tween(stage, 2, { at: voice.on(4, 'Stage two'), dur: 0.5, ease: ease.move });
  tl.tween(stage, 3, { at: voice.on(5, 'Stage three'), dur: 0.5, ease: ease.move });
  const s1 = vis(tl, 's1', voice.on(3, 'just predict'), voice.at(4), 0.5, 0.4);
  const s2 = vis(tl, 's2', voice.on(4, 'adds'), voice.at(5), 0.5, 0.4);
  const s3 = vis(tl, 's3', voice.on(5, 'reinforcement'), voice.at(7), 0.5, 0.4);
  const flow = vis(tl, 'flow', voice.on(3, 'just predict'), voice.at(4), 0.5, 0.5);
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: voice.on(3, 'informative'), dur: 0.4, ease: ease.enter });
  tl.tween(gate, 2, { at: voice.on(3, 'novel'), dur: 0.4, ease: ease.enter });
  tl.tween(gate, 3, { at: voice.on(3, 'predictable'), dur: 0.4, ease: ease.enter });
  tl.tween(gate, 4, { at: voice.on(3, 'tied'), dur: 0.4, ease: ease.enter });
  const gateTop = vis(tl, 'gateTop', voice.on(3, 'informative'), voice.at(4), 0.5, 0.4);
  const gateBot = vis(tl, 'gateBot', voice.on(3, 'tied'), voice.at(4), 0.5, 0.4);

  // L4 — think, then predict; 7,094 kept
  const bubble = vis(tl, 'bubble', voice.on(4, 'adds reasoning'), voice.at(5), 0.6, 0.5);
  const pileO = vis(tl, 'pileO', voice.on(4, 'thinks'), voice.at(5), 0.5, 0.5);
  const sift = tl.channel('sift', 0);
  tl.tween(sift, 1, { at: voice.on(4, 'rejection'), dur: 1.8, ease: ease.move });
  const kept = vis(tl, 'kept', voice.on(4, 'seven thousand'), voice.at(5), 0.5, 0.5);
  const rejDef = vis(tl, 'rejDef', voice.on(4, 'rejection'), voice.at(5), 0.5, 0.5);

  // L5 — five scores
  const lamps = tl.channel('lamps', 0);
  const lampsDim = vis(tl, 'lampsDim', voice.on(5, 'scored'), voice.at(6) + 1, 0.6, 0.5);
  tl.tween(lamps, 1, { at: voice.on(5, 'format'), dur: 0.5, ease: ease.enter });
  tl.tween(lamps, 2, { at: voice.on(5, 'factuality'), dur: 0.5, ease: ease.enter });
  tl.tween(lamps, 3, { at: voice.on(5, 'consistency'), dur: 0.5, ease: ease.enter });
  tl.tween(lamps, 4, { at: voice.on(5, 'realism'), dur: 0.5, ease: ease.enter });
  tl.tween(lamps, 5, { at: voice.on(5, 'quality'), dur: 0.5, ease: ease.enter });
  const merge = tl.channel('merge', 0);
  tl.tween(merge, 1, { at: voice.on(6, 'blend'), dur: 0.9, ease: ease.move });

  // L6 — 9 : 1
  const blend = tl.channel('blend', 0);
  tl.tween(blend, 1, { at: voice.on(6, 'nine parts'), dur: 1.2, ease: ease.move });
  const ruleLabel = vis(tl, 'ruleLabel', voice.on(6, 'one part'), voice.at(7), 0.5, 0.4);
  const crack = tl.channel('crack', 0);
  tl.tween(crack, 1, { at: voice.on(6, 'gamed'), dur: 0.5, ease: ease.draw });
  const hard = vis(tl, 'hard', voice.on(6, 'hard check'), voice.at(7), 0.5, 0.4);
  const blendO = tl.channel('blendO', 1);
  tl.tween(blendO, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });

  // L7 — exact match, format match, and harsher conditions
  const rows = vis(tl, 'rows', voice.at(7), voice.at(8), 0.5, 0.5);
  const row1 = tl.channel('row1', 0);
  tl.tween(row1, 1, { at: voice.on(7, 'terminal output'), dur: 0.6, ease: ease.enter });
  const ok1 = vis(tl, 'ok1', voice.on(7, 'exactly'), voice.at(8), 0.4, 0.5);
  const row2 = tl.channel('row2', 0);
  tl.tween(row2, 1, { at: voice.on(7, 'timestamp'), dur: 0.6, ease: ease.enter });
  const ok2 = vis(tl, 'ok2', voice.on(7, 'format'), voice.at(8), 0.4, 0.5);
  const knob = vis(tl, 'knob', voice.on(7, 'told'), voice.at(8), 0.5, 0.5);
  const inj1 = vis(tl, 'inj1', voice.on(7, 'errors'), voice.at(8), 0.4, 0.5);
  const inj2 = vis(tl, 'inj2', voice.on(7, 'pagination'), voice.at(8), 0.4, 0.5);
  const harsh = vis(tl, 'harsh', voice.on(7, 'harsher'), voice.at(8), 0.5, 0.5);

  // L8 — AgentWorldBench
  const exam = vis(tl, 'exam', voice.on(8, 'exam'), undefined, 0.7);
  const examOut = tl.channel('examOut', 0);
  tl.tween(examOut, 1, { at: voice.at(9), dur: 0.6, ease: ease.move });
  const bench = vis(tl, 'bench', voice.on(8, 'agent world'), voice.at(9), 0.5, 0.5);
  const pour = tl.channel('pour', 0);
  tl.tween(pour, 1, { at: voice.on(8, 'two thousand'), dur: 2.6, ease: ease.linear });
  const benchN = vis(tl, 'benchN', voice.on(8, 'two thousand'), voice.at(9), 0.5, 0.5);
  const benchD = vis(tl, 'benchD', voice.on(8, 'seven domains'), voice.at(9), 0.5, 0.5);

  // L9 — Sim RL: the twin stands in for the real environment
  tl.tween(twin, { x: 950, y: 350, R: 118 }, { at: voice.at(9), dur: 1.0, ease: ease.move });
  const simTitle = vis(tl, 'simTitle', voice.on(9, 'Sim R L'), voice.at(12), 0.5, 0.5);
  const loopTo = tl.channel('loopTo', 0); // 0 = real, 1 = twin
  tl.tween(loopTo, 1, { at: voice.on(9, 'stand in'), dur: 1.0, ease: ease.move });
  const loopO = tl.channel('loopO', 0);
  tl.tween(loopO, 1, { at: voice.at(9) + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(loopO, 0, { at: voice.at(12), dur: 0.6, ease: ease.move });
  tl.tween(loopO, 1, { at: voice.at(14) + 0.8, dur: 0.8, ease: ease.enter });
  const toolNote = vis(tl, 'toolNote', voice.on(9, 'tool servers'), voice.at(10) + 0.3, 0.5, 0.5);
  const ctrl = vis(tl, 'ctrl', voice.on(9, 'control'), voice.at(10) + 0.3, 0.5, 0.5);
  const start = vis(tl, 'start', voice.on(9, 'detailed'), voice.at(10) + 0.3, 0.5, 0.5);

  // L10 — search: Sim RL 50.3% vs Real RL 45.6%
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(10, 'search'), dur: 0.9, ease: ease.move });
  const beats = vis(tl, 'beats', voice.on(10, 'matches'), undefined, 0.6);
  const barsO = tl.channel('barsO', 1);
  tl.tween(barsO, 0, { at: voice.at(11), dur: 0.5, ease: ease.move });

  // L11 — an ordinary model as the simulator
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(11, 'Swap'), dur: 1.0, ease: ease.move });
  tl.tween(swap, 0, { at: voice.at(12), dur: 0.8, ease: ease.move });
  const ordName = vis(tl, 'ordName', voice.on(11, 'ordinary'), voice.at(12), 0.5, 0.5);
  const board = tl.channel('board', 0);
  tl.tween(board, 1, { at: voice.on(11, 'never'), dur: 1.6, ease: ease.linear });
  const barely = vis(tl, 'barely', voice.on(11, 'barely'), voice.at(12), 0.5, 0.5);
  const knowNot = vis(tl, 'knowNot', voice.on(11, 'does not'), voice.at(12), 0.5, 0.5);
  const boardO = tl.channel('boardO', 1);
  tl.tween(boardO, 0, { at: voice.at(12), dur: 0.6, ease: ease.move });

  // L12 — zoom all the way out: the tape, one pulse, then the mask
  const corner = tl.channel('corner', 0);
  tl.tween(corner, 1, { at: voice.on(12, 'Zoom'), dur: 1.2, ease: ease.move });
  tl.tween(corner, 0, { at: voice.at(14), dur: 1.4, ease: ease.move });
  const tape = tl.channel('tape', 0);
  tl.tween(tape, 1, { at: voice.on(12, 'all the way'), dur: 1.0, ease: ease.linear });
  tl.tween(tape, 0, { at: voice.at(14), dur: 0.6, ease: ease.move });
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(12, 'Sparse'), dur: 1.3, ease: ease.linear });
  const sparse = vis(tl, 'sparse', voice.on(12, 'Sparse'), voice.at(13), 0.5, 0.5);
  const mask = tl.channel('mask', 0);
  tl.tween(mask, 1, { at: voice.on(12, 'a mask'), dur: 1.0, ease: ease.move });
  tl.tween(mask, 0, { at: voice.at(14), dur: 0.6, ease: ease.move });
  const lit = tl.channel('lit', 0);
  tl.tween(lit, 1, { at: voice.on(12, 'foresight'), dur: 1.4, ease: ease.linear });
  const maskLabel = vis(tl, 'maskLabel', voice.on(12, 'a mask'), voice.at(13), 0.5, 0.5);

  // L13 — Echo and PaW
  const echo = vis(tl, 'echo', voice.on(13, 'Echo'), voice.at(14), 0.5, 0.5);
  const warn = vis(tl, 'warn', voice.on(13, 'overfitting'), voice.at(14), 0.5, 0.5);
  const paw = vis(tl, 'paw', voice.on(13, 'paw'), voice.at(14), 0.5, 0.5);
  const d1 = vis(tl, 'd1', voice.on(13, 'entropy'), voice.at(14), 0.5, 0.5);
  const d2 = vis(tl, 'd2', voice.on(13, 'clipped'), voice.at(14), 0.5, 0.5);
  const d3 = vis(tl, 'd3', voice.on(13, 'moving'), voice.at(14), 0.5, 0.5);

  // L14 — the dream
  tl.set(twin, { x: 820, y: 340, R: 150 }, voice.at(14));
  const brain = tl.channel('brain', 0);
  tl.tween(brain, 1, { at: voice.on(14, 'second brain'), dur: 1.0, ease: ease.move });
  const dream = tl.channel('dream', 0);
  tl.tween(dream, 1, { at: voice.on(14, 'dream'), dur: 1.2, ease: ease.move });
  const dreamLabel = vis(tl, 'dreamLabel', voice.on(14, 'learn'), undefined, 0.6);

  return {
    tl,
    real,
    twin,
    ch: {
      life, block, blockLabel, pull, title, realO, realGrey, realName, realName2, twinO, twinName, act, agentO, ringU, scat, names,
      namesO, track, stage, s1, s2, s3, flow, gate, gateTop, gateBot, bubble, pileO, sift, kept, rejDef, lamps, lampsDim, merge,
      blend, ruleLabel, crack, hard, blendO, rows, row1, ok1, row2, ok2, knob, inj1, inj2, harsh, exam, examOut, bench,
      pour, benchN, benchD, simTitle, loopTo, loopO, toolNote, ctrl, start, bars, beats, barsO, swap, ordName, board,
      barely, knowNot, boardO, corner, tape, pulse, sparse, mask, lit, maskLabel, echo, warn, paw, d1, d2, d3, brain,
      dream, dreamLabel,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [KK in keyof Ch]: number };

/** A ring of seven clusters of dots. */
function Ring({ p, o, u, scat, color, lit, spin, t, glow = 0, twinkle = 0 }: { p: RingPos; o: number; u: number; scat: number; color: string; lit: string; spin: number; t: number; glow?: number; twinkle?: number }) {
  if (o <= 0.01) return null;
  const cr = p.R * 0.3;
  return (
    <g opacity={o}>
      {glow > 0.01 && <circle cx={p.x} cy={p.y} r={p.R * 2.1} fill={`url(#${UID}-g-violet)`} opacity={glow} />}
      {Array.from({ length: K }, (_, k) => {
        const a = clusterAngle(k, spin);
        return <circle key={k} cx={p.x + p.R * Math.cos(a)} cy={p.y + p.R * Math.sin(a)} r={cr * 2} fill={color === TWIN ? `url(#${UID}-g-violet)` : `url(#${UID}-g-teal)`} opacity={0.55 * u} />;
      })}
      {DOTS.map((d, j) => {
        const a = clusterAngle(d.k, spin);
        const cx = p.x + p.R * Math.cos(a) + d.lx * cr;
        const cy = p.y + p.R * Math.sin(a) + d.ly * cr;
        const ux = p.x + p.R * d.jr * Math.cos(Math.atan2(d.uy, d.ux) + spin);
        const uy = p.y + p.R * d.jr * Math.sin(Math.atan2(d.uy, d.ux) + spin);
        let x = lerp(ux, cx, u);
        let y = lerp(uy, cy, u);
        x += d.sx * p.R * 1.1 * scat;
        y += d.sy * p.R * 1.1 * scat;
        const tw = twinkle > 0 ? 0.6 + 0.4 * Math.sin(t * 3 + d.ph) : 1;
        return <circle key={j} cx={x} cy={y} r={p.R * 0.03 + 1.6} fill={j % 3 === 0 ? lit : color} opacity={lerp(1, tw, twinkle)} />;
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]) as number;
  const t = v.life;
  const spin = t * 0.035;
  const REAL = s.get(scene.real);
  let TW = s.get(scene.twin);

  // L11: the twin steps aside for an ordinary model; L12: it waits in the corner
  const sw = ease.move(v.swap);
  const cn = ease.move(v.corner);
  const slot = { ...TW };
  TW = { x: lerp(TW.x, 1150, Math.max(sw, cn)), y: lerp(TW.y, 125, Math.max(sw, cn)), R: lerp(TW.R, 42, Math.max(sw, cn)) };

  // the agent block
  const blockS = v.block <= 1 ? 1 : 1 - ease.move(v.block - 1);
  const agX = t > voice.at(14) ? 360 : 640;
  const agY = 345;

  // loop target
  const target = v.swap > 0.5 ? slot : v.loopTo > 0.5 ? TW : REAL;
  const loopDots = (tx: number, ty: number, o: number) => {
    if (o <= 0.01) return null;
    const dx = tx - agX;
    const out: ReactElement[] = [];
    const sgn = dx > 0 ? 1 : -1;
    const x0 = agX + sgn * 70;
    const x1 = tx - sgn * (target.R * 1.3 + 10);
    for (let k = 0; k < 4; k++) {
      const p = (((t * 0.55 + k / 4) % 1) + 1) % 1;
      out.push(<rect key={`a${k}`} x={lerp(x0, x1, p) - 8} y={ty - 34 - 8} width={16} height={16} rx={4} fill={AMBER_LIT} opacity={o * bump(p)} />);
      out.push(<rect key={`o${k}`} x={lerp(x1, x0, p) - 8} y={ty + 34 - 8} width={16} height={16} rx={4} fill={v.loopTo > 0.5 || t > 159 ? TWIN_LIT : TEAL_LIT} opacity={o * bump(p)} />);
    }
    return (
      <g>
        <path d={`M${x0} ${ty - 34} L${x1} ${ty - 34}`} stroke={AMBER_LIT} strokeWidth={2.5} opacity={0.45 * o} />
        <path d={`M${x1} ${ty + 34} L${x0} ${ty + 34}`} stroke={v.loopTo > 0.5 || t > 159 ? TWIN_LIT : TEAL_LIT} strokeWidth={2.5} opacity={0.45 * o} />
        {out}
      </g>
    );
  };

  // stage B: cards through gates
  const gatesOn = v.gate;
  const cards = v.flow > 0.01
    ? Array.from({ length: NCARD }, (_, k) => {
        const span = 680;
        let x = 70 + ((((t - 36) * 95 + (k * span) / NCARD) % span) + span) % span;
        let y = FLOW_Y;
        let o = clamp01((x - 70) / 30) * (1 - smooth((x - 700) / 50));
        const g = FATE[k];
        if (g >= 0 && gatesOn > g + 0.5 && x > GATES[g]) {
          const d = x - GATES[g];
          x = GATES[g] + d * 0.25;
          y += d * 1.1;
          o *= clamp01(1 - d / 90);
        }
        if (o <= 0.01) return null;
        return (
          <g key={k} opacity={o * v.flow}>
            <rect x={x - 22} y={y - 34} width={44} height={28} rx={6} fill={AMBER_LIT} />
            <rect x={x - 22} y={y - 2} width={44} height={38} rx={6} fill="#155049" stroke={TEAL_LIT} strokeWidth={2} />
          </g>
        );
      })
    : null;

  // the 9-card tape for the recap
  const tapeX = (i: number) => 195 + i * 100;
  const tapeY = 230;
  const CW = 86;
  const CHH = 124;

  return (
    <g>
      <CastDefs uid={UID} />
      {DUST.map((d, k) => (
        <circle key={k} cx={d.x} cy={(((d.y - t * d.v) % 720) + 720) % 720} r={d.r} fill={SOFT} opacity={0.12} />
      ))}

      {/* L0: one model, acting and imagining in one token stream */}
      {v.block > 0.01 && blockS > 0.02 && (
        <g opacity={clamp01(v.block * 2) * blockS} transform={`translate(640 345) scale(${lerp(0.45, 1, blockS)}) translate(-640 -345)`}>
          {Array.from({ length: 18 }, (_, k) => {
            const x = 140 + ((((t * 70 + k * 56) % 1008) + 1008) % 1008);
            const inside = x > 510 && x < 770;
            return <Token key={k} uid={UID} x={x} y={345} s={30} kind={k % 3 === 2 ? 'O' : 'A'} opacity={(inside ? 0.25 : 0.95) * clamp01((x - 140) / 40) * clamp01((1148 - x) / 40)} />;
          })}
          {v.pull > 0.01 && (
            <rect x={510 + 330 * ease.move(v.pull)} y={255} width={260} height={180} rx={28} fill="#1d1638" stroke={TWIN_LIT} strokeWidth={3} strokeDasharray="10 8" opacity={v.pull} />
          )}
          <rect x={510} y={255} width={260} height={180} rx={28} fill="#1a2030" stroke="#5b6b7a" strokeWidth={2.5} />
          <rect x={530} y={300} width={220} height={20} rx={8} fill={AMBER_LIT} opacity={0.85} />
          <rect x={530} y={340} width={220} height={20} rx={8} fill={TEAL_LIT} opacity={0.85} />
          <rect x={530} y={380} width={150} height={14} rx={7} fill={SOFT} opacity={0.3} />
          <Label x={640} y={220} size={30} color={INK} opacity={v.blockLabel}>
            so far: one model does both
          </Label>
        </g>
      )}

      {/* the rings */}
      <Ring p={REAL} o={v.realO} u={v.ringU} scat={0} color={mix(TEAL_LIT, '#5b6472', v.realGrey)} lit={mix('#c9fff7', '#8b93a1', v.realGrey)} spin={spin} t={t} />
      <Label x={REAL.x} y={REAL.y - REAL.R - 60} size={28} color={TEAL_LIT} opacity={Math.min(Math.max(v.realName, v.realName2), v.realO)}>
        real environment
      </Label>
      {/* an ordinary model in the twin's slot */}
      <Ring p={slot} o={sw} u={1} scat={0} color="#8b93a1" lit="#c3c9d3" spin={spin} t={t} />
      <Label x={slot.x} y={slot.y - slot.R - 56} size={28} color={SOFT} opacity={v.ordName * sw}>
        an ordinary model
      </Label>
      <Label x={slot.x} y={slot.y + slot.R + 76} size={24} color={BAD} opacity={v.knowNot * sw}>
        doesn't know the environment
      </Label>
      <Ring
        p={TW}
        o={v.twinO}
        u={v.ringU}
        scat={v.scat}
        color={TWIN}
        lit={TWIN_LIT}
        spin={spin}
        t={t}
        glow={0.35 + 0.4 * v.brain * (0.75 + 0.25 * Math.sin(t * 2.4))}
        twinkle={v.dream}
      />
      <Label x={TW.x} y={TW.y - TW.R - 60} size={28} color={TWIN_LIT} opacity={v.twinName}>
        twin: predicts what happens next
      </Label>
      {/* domain names around the twin */}
      {v.names > 0.01 &&
        NAMES.map((n, k) => {
          const u = clamp01(v.names - k) * v.namesO;
          if (u <= 0.01) return null;
          const a = clusterAngle(k, spin);
          const rr = TW.R + TW.R * 0.3 + 26;
          const x = TW.x + rr * Math.cos(a);
          const y = TW.y + rr * Math.sin(a);
          const c = Math.cos(a);
          return (
            <Label key={k} x={x} y={y + 9} anchor={c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle'} size={26} color={TWIN_LIT} opacity={u}>
              {n}
            </Label>
          );
        })}

      {/* the agent */}
      {v.agentO > 0.01 && (
        <g opacity={v.agentO}>
          <ActionCard uid={UID} x={agX - 60} y={agY - 45} w={120} h={90} lines={['agent']} size={26} />
        </g>
      )}
      {/* L1: an action goes in, a predicted observation comes out */}
      {v.act > 0 && v.act < 1 && (() => {
        const p1 = clamp01(v.act * 2);
        const p2 = clamp01(v.act * 2 - 1);
        const x0 = agX + 60;
        const x1 = TW.x - TW.R * 1.3;
        return (
          <g>
            {p1 < 1 && <rect x={lerp(x0, x1, ease.move(p1)) - 11} y={TW.y - 40} width={22} height={22} rx={5} fill={AMBER_LIT} />}
            {p2 > 0 && <rect x={lerp(x1, x0, ease.move(p2)) - 11} y={TW.y + 20} width={22} height={22} rx={5} fill={TWIN_LIT} opacity={1 - smooth((p2 - 0.85) / 0.15)} />}
          </g>
        );
      })()}
      {loopDots(target.x, agY, v.loopO * (v.corner > 0.5 ? 0 : 1))}

      <Label x={640} y={86} size={38} color={TWIN_LIT} weight={800} opacity={v.title}>
        Qwen-AgentWorld
      </Label>

      {/* ---------------- Stage B: the three-stage track ---------------- */}
      {v.track > 0.01 && (
        <g opacity={v.track}>
          <line x1={110} y1={86} x2={510} y2={86} stroke="#3a4456" strokeWidth={4} />
          {[0, 1, 2].map((k) => {
            const on = clamp01(v.stage - k);
            const x = 110 + k * 200;
            return (
              <g key={k}>
                <circle cx={x} cy={86} r={34} fill={`url(#${UID}-g-violet)`} opacity={on} />
                <circle cx={x} cy={86} r={22} fill={mix('#1b2230', TWIN, on)} stroke={mix('#4a5568', TWIN_LIT, on)} strokeWidth={3} />
                <text x={x} y={95} textAnchor="middle" fontSize={24} fontWeight={800} fill={INK}>
                  {k + 1}
                </text>
              </g>
            );
          })}
        </g>
      )}
      <Label x={80} y={170} anchor="start" size={30} color={INK} opacity={v.s1 * v.track}>
        Stage 1: predict the next observation
      </Label>
      <Label x={80} y={170} anchor="start" size={30} color={INK} opacity={v.s2 * v.track}>
        Stage 2: think, then predict
      </Label>
      <Label x={80} y={170} anchor="start" size={30} color={INK} opacity={v.s3 * v.track}>
        Stage 3: RL with GSPO
      </Label>

      {/* L3: four gates */}
      {GATES.map((gx, g) => {
        const u = clamp01(v.gate - g) * v.flow;
        if (u <= 0.01) return null;
        return (
          <g key={g} opacity={u}>
            <rect x={gx - 5} y={FLOW_Y - 70} width={10} height={130} rx={5} fill={TWIN_LIT} />
            <circle cx={gx} cy={FLOW_Y - 70} r={9} fill={TWIN_LIT} />
          </g>
        );
      })}
      {cards}
      <Label x={380} y={256} size={28} color={TWIN_LIT} opacity={v.gateTop}>
        informative, novel, predictable
      </Label>
      <Label x={380} y={500} size={28} color={TWIN_LIT} opacity={v.gateBot}>
        caused by the action
      </Label>

      {/* L4: a thought bubble; the pile sifted down */}
      {v.bubble > 0.01 && (
        <g opacity={v.bubble}>
          <ellipse cx={780} cy={170} rx={80} ry={44} fill="#1d1638" stroke={TWIN_LIT} strokeWidth={3} />
          <circle cx={820} cy={226} r={10} fill="#1d1638" stroke={TWIN_LIT} strokeWidth={2.5} />
          <circle cx={845} cy={246} r={6} fill="#1d1638" stroke={TWIN_LIT} strokeWidth={2} />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={750 + k * 30} cy={170} r={8} fill={TWIN_LIT} opacity={0.3 + 0.7 * bump((((t * 1.2 - k * 0.25) % 1) + 1) % 1)} />
          ))}
        </g>
      )}
      {v.pileO > 0.01 && (
        <g opacity={v.pileO}>
          {PILE.map((p, i) => {
            const sf = ease.move(v.sift);
            if (!p.keep) {
              const o = 1 - smooth(sf * 1.3 - (i % 7) * 0.04);
              if (o <= 0.01) return null;
              return <circle key={i} cx={p.x} cy={p.y + sf * 20} r={4} fill="#6d6785" opacity={o} />;
            }
            const k = PILE.slice(0, i).filter((q) => q.keep).length;
            const tx = 520 + (k % 5) * 12;
            const ty = 470 - Math.floor(k / 5) * 12;
            return <circle key={i} cx={lerp(p.x, tx, sf)} cy={lerp(p.y, ty, sf)} r={4.5} fill={TWIN_LIT} />;
          })}
        </g>
      )}
      <Label x={80} y={300} anchor="start" size={96} color={TWIN_LIT} weight={800} opacity={v.kept}>
        7,094
      </Label>
      <Label x={360} y={292} anchor="start" size={28} color={INK} opacity={v.kept}>
        trajectories kept
      </Label>
      <Label x={80} y={530} anchor="start" size={24} color={SOFT} weight={500} opacity={v.rejDef}>
        rejection sampling = try many, keep the good
      </Label>

      {/* L5: five scores light one by one */}
      {['format', 'factuality', 'consistency', 'realism', 'quality'].map((n, k) => {
        const u = clamp01(v.lamps - k);
        if (u + v.lampsDim <= 0.01) return null;
        const m = ease.move(v.merge);
        const x0 = 120 + k * 120;
        const x = lerp(x0, 370, m);
        const y = lerp(340, 330, m);
        const o = Math.max(u, v.lampsDim) * (1 - smooth((v.merge - 0.6) / 0.4));
        if (o <= 0.01) return null;
        return (
          <g key={k} opacity={o}>
            <circle cx={x} cy={y} r={48} fill={`url(#${UID}-g-violet)`} opacity={0.8 * u} />
            <circle cx={x} cy={y} r={30} fill={mix('#1b2230', TWIN, u)} stroke={mix('#4a5568', TWIN_LIT, u)} strokeWidth={3} />
            <circle cx={x - 8} cy={y - 9} r={8} fill="#ffffff" opacity={0.5 * u} />
            <Label x={x0} y={k % 2 === 0 ? 410 : 284} size={24} color={TWIN_LIT} opacity={(1 - m) * u}>
              {n}
            </Label>
            {/* the score flows into the twin */}
            {[0, 1].map((q) => {
              const p = (((t * 0.7 + q / 2 + k * 0.13) % 1) + 1) % 1;
              return <circle key={q} cx={lerp(x0 + 30, TW.x - TW.R * 1.3, p)} cy={lerp(340, TW.y, p)} r={4} fill={TWIN_LIT} opacity={bump(p) * 0.8 * (1 - m) * u} />;
            })}
          </g>
        );
      })}

      {/* L6: the blend, 9 : 1 */}
      {v.blend > 0.01 && v.blendO > 0.01 && (
        <g opacity={v.blendO}>
          <Label x={370} y={300} size={96} color={INK} weight={800} opacity={v.blend}>
            9 : 1
          </Label>
          <rect x={90} y={340} width={560 * 0.9 * v.blend} height={56} rx={10} fill={TWIN} />
          <rect x={90 + 560 * 0.9 * v.blend + 4} y={340} width={Math.max(0, 560 * 0.1 * v.blend - 4)} height={56} rx={10} fill={GOOD} />
          <Label x={90 + 252} y={434} size={26} color={TWIN_LIT} opacity={v.blend}>
            judge by rubric
          </Label>
          <Label x={660} y={434} anchor="end" size={26} color={GOOD} opacity={v.ruleLabel}>
            check by rule
          </Label>
          {v.crack > 0.01 && (
            <polyline
              points="250,336 268,356 252,370 274,382 258,400"
              fill="none"
              stroke={BAD}
              strokeWidth={5}
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={`${v.crack} 1`}
            />
          )}
          <Mark x={622} y={298} r={30} ok opacity={v.hard} />
        </g>
      )}

      {/* L7: real vs twin */}
      {v.rows > 0.01 && (
        <g opacity={v.rows}>
          <Label x={680} y={200} anchor="end" size={20} color={DIM} weight={500}>
            made-up example
          </Label>
          <Label x={110} y={210} anchor="start" size={28} color={TEAL_LIT}>
            real
          </Label>
          <Label x={380} y={210} anchor="start" size={28} color={TWIN_LIT}>
            twin
          </Label>
          <g opacity={v.row1}>
            <text x={110} y={266} fontSize={28} fontFamily={mono} fontWeight={700} fill={TEAL_LIT}>
              hello world
            </text>
            <text x={380} y={266} fontSize={28} fontFamily={mono} fontWeight={700} fill={TWIN_LIT}>
              hello world
            </text>
            <Mark x={640} y={256} r={24} ok opacity={v.ok1} />
            <Label x={110} y={298} anchor="start" size={22} color={SOFT} weight={500} opacity={v.ok1}>
              exact text: must match
            </Label>
          </g>
          <g opacity={v.row2}>
            <text x={110} y={356} fontSize={28} fontFamily={mono} fontWeight={700} fill={TEAL_LIT}>
              12:04:51
            </text>
            <text x={380} y={356} fontSize={28} fontFamily={mono} fontWeight={700} fill={TWIN_LIT}>
              12:07:13
            </text>
            <Mark x={640} y={346} r={24} ok opacity={v.ok2} />
            <Label x={110} y={388} anchor="start" size={22} color={SOFT} weight={500} opacity={v.ok2}>
              timestamp: same format and range is enough
            </Label>
          </g>
          {v.knob > 0.01 && (
            <g opacity={v.knob}>
              <circle cx={330} cy={452} r={20} fill="#1b2230" stroke={REWARD} strokeWidth={3} />
              <line x1={330} y1={452} x2={330 + 14 * Math.cos(-1 + t * 0.8)} y2={452 + 14 * Math.sin(-1 + t * 0.8)} stroke={REWARD} strokeWidth={3} />
            </g>
          )}
          <text x={380} y={446} fontSize={26} fontFamily={mono} fontWeight={700} fill={BAD} opacity={v.inj1}>
            error: timeout
          </text>
          <text x={380} y={486} fontSize={26} fontFamily={mono} fontWeight={700} fill={TWIN_LIT} opacity={v.inj2}>
            page 1 of 40
          </text>
          <Label x={110} y={530} anchor="start" size={26} color={REWARD} opacity={v.harsh}>
            harsher than real runs
          </Label>
        </g>
      )}

      {/* L8: AgentWorldBench */}
      {v.exam * (1 - v.examOut) > 0.01 && (
        <g opacity={v.exam * (1 - v.examOut)}>
          <rect x={96} y={214} width={556} height={290} rx={14} fill="#efeadb" />
          <rect x={96} y={214} width={556} height={44} rx={14} fill="#d9d1bb" />
          <text x={374} y={246} textAnchor="middle" fontSize={28} fontWeight={800} fill="#2a2418" opacity={v.bench}>
            AgentWorldBench
          </text>
        </g>
      )}
      <CanvasLayer state={s} draw={drawBench} />
      <Label x={96} y={190} anchor="start" size={84} color={TWIN_LIT} weight={800} opacity={v.benchN}>
        2,170
      </Label>
      <Label x={346} y={182} anchor="start" size={30} color={INK} opacity={v.benchN}>
        samples
      </Label>
      <Label x={480} y={182} anchor="start" size={30} color={INK} opacity={v.benchD}>
        · 7 domains
      </Label>

      {/* L9–L11: Sim RL */}
      <Label x={640} y={86} size={32} color={TWIN_LIT} opacity={v.simTitle * (1 - v.corner)}>
        Sim RL: train against the twin
      </Label>
      {[
        { o: v.ctrl, s: 'control instructions', y: 150 },
        { o: v.start, s: 'detailed starting state', y: 188 },
      ].map((c) => (
        <Label key={c.s} x={slot.x} y={c.y} size={24} color={REWARD} opacity={c.o * (1 - sw)}>
          {c.s}
        </Label>
      ))}
      {Math.max(v.ctrl, v.start) > 0.01 && (
        <path d={`M${slot.x - 12} 200 L${slot.x} ${212 + 4 * Math.sin(t * 3)} L${slot.x + 12} 200`} fill="none" stroke={REWARD} strokeWidth={3} opacity={Math.max(v.ctrl, v.start) * (1 - sw)} />
      )}
      <Label x={slot.x} y={slot.y + slot.R + 76} size={24} color={SOFT} opacity={v.toolNote}>
        tool servers need controls + a detailed start
      </Label>
      {v.bars > 0.01 && v.barsO > 0.01 && (
        <g opacity={v.barsO}>
          <Label x={230} y={170} size={30} color={INK} opacity={v.bars}>
            search
          </Label>
          <line x1={100} y1={480} x2={380} y2={480} stroke={DIM} strokeWidth={2} />
          {[
            { x: 120, val: 50.3, s: '50.3%', name: 'Sim RL', col: TWIN_LIT },
            { x: 260, val: 45.6, s: '45.6%', name: 'Real RL', col: TEAL_LIT },
          ].map((b, k) => {
            const h = b.val * 5 * v.bars;
            return (
              <g key={b.name}>
                {k === 0 && v.beats > 0.01 && <rect x={b.x - 10} y={480 - h - 10} width={120} height={h + 10} rx={12} fill={`url(#${UID}-g-violet)`} opacity={v.beats} />}
                <rect x={b.x} y={480 - h} width={100} height={h} rx={6} fill={b.col} />
                <Label x={b.x + 50} y={480 - h - 14} size={34} color={b.col} weight={800} opacity={v.bars}>
                  {b.s}
                </Label>
                <Label x={b.x + 50} y={512} size={24} color={b.col} opacity={v.bars}>
                  {b.name}
                </Label>
              </g>
            );
          })}
        </g>
      )}
      {v.board > 0.01 && v.boardO > 0.01 && (
        <g opacity={v.boardO}>
          <Label x={310} y={170} size={22} color={SOFT} weight={600}>
            Claw-Eval
          </Label>
          <Label x={500} y={170} size={22} color={SOFT} weight={600}>
            QwenClawBench
          </Label>
          {BOARD.map((r, k) => {
            const u = stag(v.board, k, 3, 1);
            if (u <= 0.01) return null;
            const y = 230 + k * 96;
            const hi = k === 1 ? v.barely : 0;
            return (
              <g key={k} opacity={u}>
                {hi > 0.01 && <rect x={60} y={y - 30} width={480} height={84} rx={12} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="8 6" opacity={hi} />}
                <Label x={76} y={y} anchor="start" size={24} color={r.col} weight={600}>
                  {r.name}
                </Label>
                <Label x={310} y={y + 40} size={34} color={r.col} weight={800}>
                  {r.a}
                </Label>
                <Label x={500} y={y + 40} size={34} color={r.col} weight={800}>
                  {r.b}
                </Label>
              </g>
            );
          })}
        </g>
      )}

      {/* L12–L13: the recap */}
      {v.tape > 0.01 && (
        <g opacity={v.tape}>
          {TAPE.map((k, i) => {
            const u = stag(v.tape, i, 9, 2);
            const L = i === 8 ? 1 : lerp(0.2, 1, stag(v.lit, i, 9, 2));
            const x = tapeX(i);
            return k === 'A' ? (
              <ActionCard key={i} uid={UID} x={x} y={tapeY} w={CW} h={CHH} lines={[]} light={L} opacity={u} />
            ) : (
              <ObsCard key={i} uid={UID} x={x} y={tapeY} w={CW} h={CHH} light={L} opacity={u} marks={3} seed={i} />
            );
          })}
          <Pulse x={tapeX(8) + CW / 2} y={tapeY + CHH / 2} u={v.pulse} r0={40} r1={120} />
          {v.lit > 0.01 &&
            [1, 3, 5, 7].map((i, j) => {
              const o = stag(v.lit, i, 9, 2);
              return <rect key={i} x={tapeX(i) - 4} y={tapeY - 4} width={CW + 8} height={CHH + 8} rx={14} fill="none" stroke={GLOW} strokeWidth={3} opacity={o * (0.8 + 0.2 * Math.sin(t * 2 + j))} />;
            })}
        </g>
      )}
      <Label x={tapeX(8) + CW / 2 - 30} y={tapeY - 26} size={28} color={REWARD} opacity={v.sparse}>
        sparse reward
      </Label>
      {v.mask > 0.01 && (
        <g transform={`translate(${(1 - ease.move(clamp01(v.mask))) * -300} 0)`}>
          <MaskStrip
            xs={TAPE.map((_, i) => tapeX(i) + CW / 2)}
            y={tapeY + CHH + 30}
            slot={64}
            h={26}
            open={TAPE.map(() => v.mask)}
            tint={TAPE.map((k) => (k === 'A' ? AMBER_LIT : TEAL_LIT))}
            opacity={v.mask}
          />
        </g>
      )}
      <Label x={640} y={tapeY + CHH + 106} size={30} color={MASK} opacity={v.maskLabel}>
        a mask folds foresight into the loss
      </Label>
      {v.echo > 0.01 && (
        <g opacity={v.echo} transform={`rotate(-3 400 180)`}>
          <rect x={195} y={150} width={420} height={50} rx={12} fill="#1b2230" stroke={TEAL_LIT} strokeWidth={2.5} />
          <text x={215} y={184} fontSize={26} fontWeight={800} fill={TEAL_LIT}>
            Echo: 2.70% to 5.17% (8B)
          </text>
        </g>
      )}
      {v.warn > 0.01 && (
        <g opacity={v.warn} transform="translate(660 172)">
          <path d="M0 -24 L24 18 L-24 18 Z" fill={REWARD} stroke="#a07a10" strokeWidth={2} />
          <text y={12} textAnchor="middle" fontSize={26} fontWeight={900} fill="#2b1d00">
            !
          </text>
        </g>
      )}
      <Label x={392} y={tapeY + CHH + 116} anchor="end" size={30} color={INK} opacity={v.paw}>
        PaW:
      </Label>
      {[
        { o: v.d1, x: 450, n: 'entropy', l: 0.75 },
        { o: v.d2, x: 640, n: 'clip', l: 0.3 },
        { o: v.d3, x: 830, n: 'balance', l: 0.5 + 0.25 * Math.sin(t * 1.3) },
      ].map((d) => {
        if (d.o <= 0.01) return null;
        const a = (150 * Math.PI) / 180 + ((240 * Math.PI) / 180) * d.l;
        const y = tapeY + CHH + 106;
        return (
          <g key={d.n} opacity={d.o}>
            <circle cx={d.x} cy={y} r={30} fill="#131925" stroke={REWARD} strokeWidth={3} />
            <line x1={d.x} y1={y} x2={d.x + 22 * Math.cos(a)} y2={y + 22 * Math.sin(a)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
            <Label x={d.x + 40} y={y + 9} anchor="start" size={26} color={REWARD}>
              {d.n}
            </Label>
          </g>
        );
      })}

      {/* L14 */}
      <Label x={(360 + 820) / 2 - 40} y={110} size={34} color={TWIN_LIT} opacity={v.dreamLabel}>
        learn from the dream
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
