// The Routing Harness, chapter 4: the student writes its own response, a frozen teacher scores every position, the
// student moves toward the teacher, and the evaluated checkpoint reshapes the next training mix. The paper's results,
// then one closed loop.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  Capsule,
  CastDefs,
  Cell,
  DECK,
  BY_SCORE,
  DIM,
  DARK_INK,
  Glow,
  Head,
  INK,
  KIND_COLOR,
  RIGHT,
  SOFT,
  TEACHER,
  TIERS,
  TrainCard,
  Txt,
  WRONG,
  bump,
  clamp01,
  lerp,
  mix,
  run,
  smooth,
  stag,
  vis,
} from './cast';
import type { Kind } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'neohorse-routing-harness-4';
const on = voice.on;

// ── strips ──
const REC_N = 14;
const STU0_N = 10;
const CTX = { x: 80, w: 150 };
const R_X0 = 244;
const R_W = 58;
const R_P = 66;
const RESP: Kind[] = ['reasoning', 'reasoning', 'reasoning', 'reasoning', 'tool', 'tool', 'reasoning', 'answer', 'answer', 'answer'];
// strip layout: full (lines 1–3) and compact at the top (lines 4–6)
interface StripLay {
  y: number;
  h: number;
  ctxW: number;
  x0: number;
  w: number;
  p: number;
}
const FULL: StripLay = { y: 360, h: 64, ctxW: CTX.w, x0: R_X0, w: R_W, p: R_P };
const TOP: StripLay = { y: 100, h: 48, ctxW: 120, x0: 212, w: 46, p: 52 };
const LOW: StripLay = { y: 250, h: 48, ctxW: 120, x0: 212, w: 46, p: 52 };
const layBlend = (a: StripLay, b: StripLay, u: number): StripLay => ({
  y: lerp(a.y, b.y, u),
  h: lerp(a.h, b.h, u),
  ctxW: lerp(a.ctxW, b.ctxW, u),
  x0: lerp(a.x0, b.x0, u),
  w: lerp(a.w, b.w, u),
  p: lerp(a.p, b.p, u),
});
const PAD_N = 2;
const ZOOM_I = 5; // the position looked at closely

// teacher's mini distributions, one per position (made-up shapes)
const rnd = mulberry32(8123);
const MINI_DIST = Array.from({ length: 12 }, () => {
  const v = [0.34, 0.25, 0.17, 0.12, 0.07].map((x) => x * (0.6 + rnd() * 0.8));
  return v.sort((a, b) => b - a);
});

// the zoomed position
const STU = [0.34, 0.25, 0.17, 0.12, 0.07, 0.05];
const TEA = [0.28, 0.31, 0.16, 0.11, 0.08, 0.06];
const UPD = STU.map((p, i) => p + (TEA[i] - p) * 0.72);
const BIN_X0 = 380;
const BIN_P = 136;
const BAR_W = 46;
const BASE_Y = 482;
const PX = 640; // px per unit of probability

// lanes (line 1)
const LANE_X0 = [150, 500, 850];
const LANE_W = 280;
const LANE_BASE = 228;
const laneOf = (r: number) => Math.floor(r / 8);

// deficiency grid (lines 7–8)
const GROUPS = [
  { name: 'attributes', n: 3 },
  { name: 'quality dimensions', n: 6 },
  { name: 'outcomes', n: 3 },
  { name: 'routing tiers', n: 4 },
];
const G_ROWS = 4;
const G_CELL = 48;
const G_GAP = 6;
const G_GROUP_GAP = 26;
const gridCols: { x: number; g: number; k: number }[] = [];
{
  let x = 0;
  GROUPS.forEach((g, gi) => {
    for (let k = 0; k < g.n; k++) {
      gridCols.push({ x, g: gi, k });
      x += G_CELL + G_GAP;
    }
    x += G_GROUP_GAP - G_GAP;
  });
}
const GRID_W = gridCols[gridCols.length - 1].x + G_CELL;
const grnd = mulberry32(5150);
const GRID_V = Array.from({ length: G_ROWS }, () => gridCols.map(() => 0.45 + grnd() * 0.5));
const WEAK: [number, number][] = [
  [0, 4],
  [1, 1],
  [2, 13],
  [3, 7],
  [1, 10],
];
WEAK.forEach(([r, c], i) => (GRID_V[r][c] = 0.16 + i * 0.04));
const G_Y0 = 225;
// mixes
const LAST_MIX = [0.2, 0.12, 0.2, 0.12, 0.18, 0.18];
const NEXT_MIX = [0.16, 0.24, 0.14, 0.22, 0.12, 0.12];
const MIX_WEAK = [false, true, false, true, false, false];
const MIX_TONE = ['#3d5a80', WRONG, '#4f6d94', WRONG, '#5e7fa8', '#6f8fb8'];
const MIX_TOP = 160;
const MIX_H = 300;

// results (line 9)
const RES = [
  { v: 58.94, y: 170, after: false },
  { v: 64.87, y: 236, after: true },
  { v: 65.6, y: 340, after: false },
  { v: 69.04, y: 406, after: true },
];
const RX0 = 250;
const RPX = 10;
const RBAR_H = 52;

// loop (line 10)
const RING = { cx: 640, cy: 292, r: 145, R: 200 };
const STOPS = [
  { name: 'harness', a: 225 },
  { name: 'evaluate', a: 315 },
  { name: 'select', a: 45 },
  { name: 'update', a: 135 },
];
const polar = (a: number, r: number) => [RING.cx + r * Math.cos((a * Math.PI) / 180), RING.cy + r * Math.sin((a * Math.PI) / 180)];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0
  const rec = run(tl, 'rec', 0, 1.3, ease.enter);
  const recLbl = vis(tl, 'recLbl', on(0, 'recorded'), voice.at(1), 0.5, 0.6);
  const stuLbl = vis(tl, 'stuLbl', on(0, 'student'), voice.at(1), 0.5, 0.6);
  const stu0 = run(tl, 'stu0', on(0, 'walk'), voice.end(0) - on(0, 'walk'), ease.linear);
  const readsLbl = vis(tl, 'readsLbl', on(0, 'generated'), voice.at(1) + 0.3, 0.5, 0.6);
  const clear0 = run(tl, 'clear0', voice.at(1), 0.8, ease.move);

  // line 1: lanes and the lifted context
  const lanes = vis(tl, 'lanes', on(1, 'recorded'), voice.at(3), 0.9, 0.7);
  const stageLbl = vis(tl, 'stageLbl', on(1, 'same'), voice.at(3), 0.5, 0.7);
  const lift = run(tl, 'lift', on(1, 'contexts'), 1.2, ease.move);
  const ctxLbl = vis(tl, 'ctxLbl', on(1, 'contexts') + 1.0, voice.at(2) + 0.3, 0.5, 0.6);

  // line 2: one response
  const cellAt = [19.0, 19.5, 20.0, 20.5].map((t) => t - 17.4 + voice.at(2));
  const gen = tl.channel('gen', RESP.map(() => 0));
  const allAt = [...cellAt, on(2, 'tool'), on(2, 'calls'), on(2, 'or'), on(2, 'visible'), on(2, 'visible') + 0.35, on(2, 'text')];
  allAt.forEach((at, i) => tl.tween(gen, RESP.map((_, j) => (j <= i ? 1 : 0)), { at, dur: 0.35, ease: ease.enter }));
  const oneLbl = vis(tl, 'oneLbl', on(2, 'one'), voice.at(3), 0.5, 0.6);
  const kinds = tl.channel('kinds', [0, 0, 0] as number[]);
  tl.tween(kinds, [1, 0, 0], { at: on(2, 'reasoning'), dur: 0.5, ease: ease.enter });
  tl.tween(kinds, [1, 1, 0], { at: on(2, 'tool'), dur: 0.5, ease: ease.enter });
  tl.tween(kinds, [1, 1, 1], { at: on(2, 'visible'), dur: 0.5, ease: ease.enter });
  tl.tween(kinds, [0, 0, 0], { at: voice.at(3), dur: 0.6, ease: ease.move });

  // line 3: the teacher at every position
  const teach = vis(tl, 'teach', on(3, 'fixed'), undefined, 0.6);
  const minis = run(tl, 'minis', on(3, 'distribution'), voice.end(3) - on(3, 'distribution'), ease.linear);
  const stepLbl = vis(tl, 'stepLbl', on(3, 'next'), voice.at(4), 0.5, 0.6);
  const minisOut = vis(tl, 'minisOut', 0, voice.at(4), 0.01, 0.6);

  // line 4: zoom into one position
  const toTop = run(tl, 'toTop', voice.at(4), 1.1, ease.move);
  const chart = run(tl, 'chart', voice.at(4) + 0.4, 1.2, ease.move);
  const sameLbl = vis(tl, 'sameLbl', on(4, 'share'), voice.at(5), 0.5, 0.5);
  const top5 = vis(tl, 'top5', on(4, 'top'), voice.at(5), 0.5, 0.5);
  const otherLbl = vis(tl, 'otherLbl', on(4, 'other'), voice.at(6) + 1.6, 0.5, 0.6);
  const kLbl = vis(tl, 'kLbl', on(4, 'candidates'), voice.at(6) + 1.6, 0.5, 0.6);

  // line 5: the gap
  const kl = vis(tl, 'kl', on(5, 'response'), voice.at(6), 0.5, 0.5);
  const avg = vis(tl, 'avg', on(5, 'reverse'), voice.at(6), 0.5, 0.5);
  const gaps = run(tl, 'gaps', on(5, 'gap'), 0.8, ease.move);
  const noLoss = run(tl, 'noLoss', on(5, 'prompt'), 0.6, ease.move);
  const pads = vis(tl, 'pads', on(5, 'padding'), undefined, 0.4);
  const noLossLbl = vis(tl, 'noLossLbl', on(5, 'prompt'), voice.at(6) + 1.6, 0.5, 0.6);

  // line 6: only the student moves; a newer student
  const freeze = vis(tl, 'freeze', on(6, 'only'), voice.at(7), 0.4, 0.6);
  const upd = run(tl, 'upd', on(6, 'student'), 1.2, ease.move);
  const onlyLbl = vis(tl, 'onlyLbl', on(6, 'only'), on(6, 'refreshed') + 0.1, 0.5, 0.5);
  const chartOut = run(tl, 'chartOut', on(6, 'refreshed'), 0.8, ease.move);
  const toLow = run(tl, 'toLow', on(6, 'refreshed'), 1.0, ease.move);
  const badge = vis(tl, 'badge', on(6, 'checkpoints'), undefined, 0.4);
  const newer = run(tl, 'newer', on(6, 'generate'), 2.4, ease.linear);
  const newerLbl = vis(tl, 'newerLbl', on(6, 'generate'), undefined, 0.5);
  const newest = vis(tl, 'newest', on(6, 'supervision'), undefined, 0.5);
  const newMinis = run(tl, 'newMinis', on(6, 'follows'), 1.2, ease.linear);

  // line 7: checkpoint and the profile
  const collapse = run(tl, 'collapse', voice.at(7), 1.0, ease.move);
  const grid = vis(tl, 'grid', on(7, 'deficiency'), voice.at(9), 0.6, 0.8);
  const groups = tl.channel('groups', [0, 0, 0, 0] as number[]);
  [on(7, 'attributes'), on(7, 'quality'), on(7, 'outcomes'), on(7, 'routing')].forEach((at, i) =>
    tl.tween(groups, [0, 0, 0, 0].map((_, j) => (j <= i ? 1 : 0)), { at, dur: 0.6, ease: ease.move }),
  );
  const weak = vis(tl, 'weak', on(7, 'tiers'), undefined, 0.5);

  // line 8: the next mix
  const slide = run(tl, 'slide', voice.at(8), 0.9, ease.move);
  const mixes = vis(tl, 'mixes', voice.at(8) + 0.3, voice.at(9), 0.6, 0.8);
  const flow = run(tl, 'flow', on(8, 'shifts'), 2.0, ease.linear);
  const reshape = run(tl, 'reshape', on(8, 'underperforming'), 1.5, ease.move);
  const weakLbl = vis(tl, 'weakLbl', on(8, 'regions'), voice.at(9), 0.5, 0.6);
  const broad = run(tl, 'broad', on(8, 'preserving'), 1.4, ease.linear);
  const pour = run(tl, 'pour', on(8, 'adding'), voice.at(9) - on(8, 'adding'), ease.linear);
  const newLbl = vis(tl, 'newLbl', on(8, 'adding'), voice.at(9), 0.5, 0.6);

  // line 9: results
  const header = vis(tl, 'header', on(9, 'macro'), voice.at(10), 0.5, 0.7);
  const resAt = [on(9, '5894'), on(9, '6487'), on(9, '6560'), on(9, '6904')];
  const bars = tl.channel('bars', [0, 0, 0, 0] as number[]);
  resAt.forEach((at, i) => tl.tween(bars, [0, 0, 0, 0].map((_, j) => (j <= i ? 1 : 0)), { at, dur: 1.2, ease: ease.move }));
  const gain4 = vis(tl, 'gain4', resAt[1] + 1.0, voice.at(10), 0.5, 0.7);
  const gain9 = vis(tl, 'gain9', resAt[3] + 1.0, voice.at(10), 0.5, 0.7);
  const b4 = vis(tl, 'b4', on(9, 'four'), voice.at(10), 0.5, 0.7);
  const b9 = vis(tl, 'b9', on(9, 'nine'), voice.at(10), 0.5, 0.7);
  const apart = vis(tl, 'apart', on(9, 'nine') + 0.2, voice.at(10), 0.5, 0.7);
  const resOut = run(tl, 'resOut', voice.at(10), 0.8, ease.move);

  // line 10: one lap
  const ring = vis(tl, 'ring', voice.at(10) + 0.2, undefined, 0.6);
  const lap = tl.channel('lap', 0);
  const lapKeys = [on(10, 'closes'), on(10, 'evaluation'), on(10, 'selection'), on(10, 'update'), on(10, 'loop') + 0.35];
  for (let i = 1; i < lapKeys.length; i++) tl.tween(lap, i * 90, { at: lapKeys[i - 1], dur: lapKeys[i] - lapKeys[i - 1], ease: ease.linear });
  const center = vis(tl, 'center', on(10, 'loop') + 0.3, undefined, 0.6);
  const outer = vis(tl, 'outer', on(10, 'sustaining'), undefined, 0.8);
  const moreLbl = vis(tl, 'moreLbl', on(10, 'successive'), undefined, 0.6);

  return {
    tl, life, rec, recLbl, stuLbl, stu0, readsLbl, clear0, lanes, stageLbl, lift, ctxLbl, gen, oneLbl, kinds, teach, minis,
    stepLbl, minisOut, toTop, chart, sameLbl, top5, otherLbl, kLbl, kl, avg, gaps, noLoss, pads, noLossLbl, freeze, upd,
    onlyLbl, chartOut, toLow, badge, newer, newerLbl, newest, newMinis, collapse, grid, groups, weak, slide, mixes, flow,
    reshape, weakLbl, broad, pour, newLbl, header, bars, gain4, gain9, b4, b9, apart, resOut, ring, lap, center, outer,
    moreLbl, lapKeys,
  };
}
const scene = buildScene();

function Snowflake({ x, y, r = 11, color = TEACHER }: { x: number; y: number; r?: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={2.5} strokeLinecap="round">
      {[0, 60, 120].map((a) => {
        const c = Math.cos((a * Math.PI) / 180) * r;
        const s = Math.sin((a * Math.PI) / 180) * r;
        return <line key={a} x1={x - c} y1={y - s} x2={x + c} y2={y + s} />;
      })}
    </g>
  );
}
function Padlock({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M-9,-4 v-8 a9,9 0 0 1 18,0 v8" fill="none" stroke={color} strokeWidth={4} />
      <rect x={-14} y={-5} width={28} height={22} rx={4} fill={color} />
      <circle cx={0} cy={5} r={3.5} fill="#12151c" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.life) * voice.duration;
  const toTop = s.get(scene.toTop);
  const toLow = s.get(scene.toLow);
  const collapse = s.get(scene.collapse);
  const lay = layBlend(layBlend(FULL, TOP, toTop), LOW, toLow);
  const gen = s.get(scene.gen);
  const lift = s.get(scene.lift);
  const clear0 = s.get(scene.clear0);
  const chart = s.get(scene.chart);
  const chartOut = s.get(scene.chartOut);
  const upd = s.get(scene.upd);
  const noLoss = s.get(scene.noLoss);
  const grid = s.get(scene.grid);
  const groups = s.get(scene.groups);
  const slide = s.get(scene.slide);
  const mixes = s.get(scene.mixes);
  const reshape = s.get(scene.reshape);
  const resOut = s.get(scene.resOut);
  const bars = s.get(scene.bars);
  const ring = s.get(scene.ring);
  const lap = s.get(scene.lap);

  const stripO = 1 - collapse;
  const ctxOn = lift > 0.98;
  const cellX = (i: number) => lay.x0 + i * lay.p;
  const headI = gen.findIndex((g) => g < 1);
  const writing = headI > 0 && headI < RESP.length && gen[0] > 0;
  // collapse into the checkpoint block
  const CK = { x: 150, y: 300 };
  const squash = (x: number, y: number): [number, number] => [lerp(x, CK.x, smooth(collapse)), lerp(y, CK.y, smooth(collapse))];

  // the lifted card (line 1)
  const liftId = BY_SCORE[13];
  const liftRank = 13;
  const lg = laneOf(liftRank);
  const lj = liftRank % 8;
  const liftFrom = { x: LANE_X0[lg] + 24 + lj * 33, y: LANE_BASE };

  // grid placement
  const gx0 = lerp(300, 70, slide);
  const gridX = (c: number) => gx0 + gridCols[c].x;

  // ring lap head
  const lapA = 225 + lap;

  return (
    <g>
      <CastDefs uid={UID} />
      <Glow uid={UID} x={640} y={330} r={420} tone="blue" opacity={0.18} />

      {/* ── line 0: the recorded answer ── */}
      {clear0 < 0.99 &&
        Array.from({ length: REC_N }, (_, i) => {
          const u = stag(s.get(scene.rec), i, REC_N, 4);
          return <Cell key={i} uid={UID} x={220 + i * 66} y={180 - clear0 * 60} w={58} h={58} kind="end" opacity={u * (1 - clear0)} />;
        })}
      <Txt x={220} y={140} size={28} anchor="start" weight={700} color={SOFT} opacity={s.get(scene.recLbl)}>recorded answer</Txt>
      {clear0 < 0.99 &&
        Array.from({ length: STU0_N }, (_, i) => {
          const u = clamp01(s.get(scene.stu0) * STU0_N - i);
          if (u <= 0) return null;
          const x = 220 + i * 66;
          const hop = i > 0 && u < 1 ? bump(u) : 0;
          return (
            <g key={i} opacity={(1 - clear0) * Math.min(1, u * 2)}>
              <rect x={x} y={330} width={58} height={58} rx={10} fill={`url(#${UID}-k-answer)`} stroke="#a9d3ff" strokeWidth={2} />
              {i > 0 && <path d={`M${x + 29},${398} Q${x - 4},${430 + 10 * hop} ${x - 37},${398}`} fill="none" stroke="#a9d3ff" strokeWidth={2.5} opacity={0.35 + 0.65 * hop} />}
            </g>
          );
        })}
      <Txt x={220} y={300} size={28} anchor="start" weight={700} color="#a9d3ff" opacity={s.get(scene.stuLbl)}>its own words</Txt>
      <Txt x={220} y={460} size={28} anchor="start" color={SOFT} opacity={s.get(scene.readsLbl)}>it reads what it wrote</Txt>

      {/* ── line 1: the same three stages ── */}
      {s.get(scene.lanes) > 0.01 && (
        <g opacity={s.get(scene.lanes)}>
          {[0, 1, 2].map((g) => (
            <g key={g}>
              <rect x={LANE_X0[g]} y={LANE_BASE - 118} width={LANE_W} height={130} rx={14} fill="#121926" stroke="#3d4a60" strokeWidth={2} />
              <Txt x={LANE_X0[g] + LANE_W / 2} y={LANE_BASE - 142} size={26} weight={700} opacity={s.get(scene.stageLbl)}>{`stage ${g + 1}`}</Txt>
            </g>
          ))}
          {BY_SCORE.map((id, r) => {
            if (id === liftId && lift > 0) return null;
            const g = laneOf(r);
            const j = r % 8;
            const u = clamp01(s.get(scene.lanes) * 1.6 - (r / 24) * 0.6);
            return <TrainCard key={id} x={LANE_X0[g] + 24 + j * 33} y={LANE_BASE - (1 - u) * 30} w={26} h={(36 + 44 * DECK[id].score) * 0.55} score={DECK[id].score} opacity={u} />;
          })}
        </g>
      )}
      {lift > 0.01 && !ctxOn && (
        <TrainCard
          x={lerp(liftFrom.x, CTX.x + CTX.w / 2, smooth(lift))}
          y={lerp(liftFrom.y, FULL.y + FULL.h / 2, smooth(lift)) - bump(lift) * 60}
          w={lerp(26, CTX.w, smooth(lift))}
          h={lerp((36 + 44 * DECK[liftId].score) * 0.55, FULL.h, smooth(lift))}
          score={DECK[liftId].score}
          lit={1}
        />
      )}

      {/* ── the student's strip ── */}
      {ctxOn && stripO > 0.01 && (
        <g opacity={stripO}>
          {/* context */}
          {(() => {
            const [x, y] = squash(CTX.x, lay.y);
            const w = lay.ctxW * (1 - collapse * 0.8);
            const grey = noLoss;
            return (
              <g>
                <rect x={x} y={y - lay.h / 2} width={w} height={lay.h} rx={10} fill={mix('#6f8fb8', '#3a4252', grey)} stroke={mix('#a9c3e6', '#5b6678', grey)} strokeWidth={2} />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={x + 12} y={y - lay.h / 2 + 10 + k * (lay.h - 20) / 3} width={w * [0.7, 0.5, 0.62][k]} height={4} rx={2} fill={DARK_INK} opacity={0.35} />
                ))}
                <rect x={x + w - 3} y={y - lay.h / 2 - 10} width={6} height={lay.h + 20} rx={3} fill="#fff" opacity={0.95 * (1 - grey * 0.6)} />
              </g>
            );
          })()}
          {RESP.map((k, i) => {
            const u = gen[i];
            if (u <= 0.01) return null;
            const [x, y] = squash(cellX(i), lay.y);
            const zoomLit = i === ZOOM_I && toTop > 0.5 && toLow < 0.5 ? 1 - toLow * 2 : 0;
            return <Cell key={i} uid={UID} x={x} y={y - lay.h / 2 + (1 - u) * 14} w={lay.w} h={lay.h} kind={k} opacity={u} lit={zoomLit} marks={lay.h > 55} />;
          })}
          {writing && headI < RESP.length && (
            <rect x={cellX(headI) + 4} y={lay.y - lay.h / 2 + 6} width={5} height={lay.h - 12} rx={2} fill="#fff" opacity={0.5 + 0.5 * Math.sin(T * 9)} />
          )}
          {Array.from({ length: PAD_N }, (_, i) => {
            const [x, y] = squash(cellX(RESP.length + i), lay.y);
            return <Cell key={`p${i}`} uid={UID} x={x} y={y - lay.h / 2} w={lay.w} h={lay.h} kind="blank" opacity={s.get(scene.pads)} marks={false} dashed />;
          })}
        </g>
      )}
      <Txt x={CTX.x} y={FULL.y + 76} size={26} anchor="start" color={SOFT} opacity={s.get(scene.ctxLbl)}>context just before the answer</Txt>
      {/* kind labels (line 2) */}
      <Txt x={(cellX(0) + cellX(3) + R_W) / 2} y={FULL.y - 58} size={26} weight={700} color={KIND_COLOR.reasoning} opacity={s.get(scene.kinds)[0]}>reasoning</Txt>
      <Txt x={(cellX(4) + cellX(5) + R_W) / 2} y={FULL.y - 58} size={26} weight={700} color={KIND_COLOR.tool} opacity={s.get(scene.kinds)[1]}>tool call</Txt>
      <Txt x={(cellX(7) + cellX(9) + R_W) / 2} y={FULL.y - 58} size={26} weight={700} color={KIND_COLOR.answer} opacity={s.get(scene.kinds)[2]}>text</Txt>
      {s.get(scene.oneLbl) > 0.01 && (
        <g opacity={s.get(scene.oneLbl)}>
          <path d={`M${cellX(0)},${FULL.y + 44} v10 H${cellX(9) + R_W} v-10`} fill="none" stroke={SOFT} strokeWidth={2.5} />
          <Txt x={(cellX(0) + cellX(9) + R_W) / 2} y={FULL.y + 84} size={28} color={SOFT}>one response per context</Txt>
        </g>
      )}

      {/* ── line 3: the teacher under every position ── */}
      {s.get(scene.teach) > 0.01 && toTop < 0.99 && (
        <g opacity={s.get(scene.teach) * (1 - toTop)}>
          <Snowflake x={CTX.x + 16} y={FULL.y + 80} />
          <Txt x={CTX.x + 36} y={FULL.y + 80} size={26} weight={700} anchor="start" color={TEACHER}>teacher</Txt>
          <Txt x={CTX.x + 36} y={FULL.y + 112} size={22} anchor="start" color={DIM} weight={500}>fixed</Txt>
          {RESP.map((_, i) => {
            const u = clamp01(s.get(scene.minis) * (RESP.length + 1) - i);
            if (u <= 0) return null;
            const x = cellX(i);
            return (
              <g key={i} opacity={s.get(scene.minisOut)}>
                {MINI_DIST[i].map((v, k) => {
                  const h = (v / 0.42) * 82 * smooth(u);
                  return <rect key={k} x={x + 2 + k * 11} y={FULL.y + 128 - h} width={9} height={h} rx={2} fill={TEACHER} opacity={0.9} />;
                })}
              </g>
            );
          })}
        </g>
      )}
      <Txt x={640} y={262} size={28} color={TEACHER} opacity={s.get(scene.stepLbl)}>at each step: how likely is each next word?</Txt>

      {/* ── lines 4–6: the zoomed position ── */}
      {chart > 0.01 && chartOut < 0.99 && (
        <g opacity={1 - chartOut}>
          {/* funnel from the position */}
          <path d={`M${TOP.x0 + ZOOM_I * TOP.p},${TOP.y + TOP.h / 2 + 4} L${BIN_X0 - 60},${232} M${TOP.x0 + ZOOM_I * TOP.p + TOP.w},${TOP.y + TOP.h / 2 + 4} L${BIN_X0 + 5 * BIN_P + 100},${232}`} stroke="#a9d3ff" strokeWidth={1.5} opacity={0.35 * chart} />
          <line x1={BIN_X0 - 70} y1={BASE_Y} x2={BIN_X0 + 5 * BIN_P + 110} y2={BASE_Y} stroke="#8592a6" strokeWidth={2} opacity={chart} />
          {STU.map((sv, b) => {
            const other = b === 5;
            const cx = BIN_X0 + b * BIN_P;
            const sNow = lerp(sv, UPD[b], upd);
            const hs = sNow * PX * smooth(chart);
            const ht = TEA[b] * PX * smooth(chart);
            const g = s.get(scene.gaps);
            const big = b === 1;
            return (
              <g key={b}>
                <rect x={cx - BAR_W - 3} y={BASE_Y - hs} width={BAR_W} height={hs} rx={5} fill={other ? '#5d7590' : `url(#${UID}-k-answer)`} stroke={other ? '#8fa7c2' : '#a9d3ff'} strokeWidth={2} />
                <rect x={cx + 3} y={BASE_Y - ht} width={BAR_W} height={ht} rx={5} fill={other ? '#6e6590' : `url(#${UID}-k-reasoning)`} stroke={other ? '#a59bc9' : '#c9b8ff'} strokeWidth={2} />
                {g > 0.01 && (
                  <g opacity={g}>
                    <rect x={cx - BAR_W - 6} y={BASE_Y - Math.max(hs, ht)} width={2 * BAR_W + 12} height={Math.abs(hs - ht)} fill="#fff" opacity={big ? 0.35 + 0.15 * Math.sin(T * 4) : 0.22} />
                  </g>
                )}
                {big && g > 0.01 && upd < 0.05 && (
                  <g opacity={g}>
                    <Txt x={cx - BAR_W / 2 - 3} y={BASE_Y - hs + 20} size={22} weight={800} color={DARK_INK} halo={false}>{STU[b].toFixed(2)}</Txt>
                    <Txt x={cx + BAR_W / 2 + 3} y={BASE_Y - ht - 22} size={26} weight={750} color="#c9b8ff">{TEA[b].toFixed(2)}</Txt>
                  </g>
                )}
              </g>
            );
          })}
          <Txt x={BIN_X0 - 80} y={BASE_Y - 150} size={28} weight={750} anchor="end" color="#a9d3ff" opacity={chart}>student</Txt>
          <Txt x={BIN_X0 - 80} y={BASE_Y - 104} size={28} weight={750} anchor="end" color="#c9b8ff" opacity={chart}>teacher</Txt>
          {s.get(scene.freeze) > 0.01 && (
            <g opacity={s.get(scene.freeze)}>
              <Padlock x={BIN_X0 - 80 - 132} y={BASE_Y - 106} s={1.1} color="#c9b8ff" />
            </g>
          )}
          <Txt x={BIN_X0 + 5 * BIN_P} y={BASE_Y - 0.06 * PX - 30} size={26} weight={700} color={SOFT} opacity={s.get(scene.otherLbl)}>other</Txt>
          {s.get(scene.top5) > 0.01 && (
            <g opacity={s.get(scene.top5)}>
              <path d={`M${BIN_X0 - BAR_W - 6},${238} v-10 H${BIN_X0 + 4 * BIN_P + BAR_W + 6} v10`} fill="none" stroke="#a9d3ff" strokeWidth={2.5} strokeDasharray="7 5" />
              <Txt x={BIN_X0 + 2 * BIN_P} y={204} size={28} weight={700} color="#a9d3ff">student’s top 5</Txt>
            </g>
          )}
        </g>
      )}
      <Txt x={BIN_X0 - 70} y={166} size={28} anchor="start" color={SOFT} opacity={s.get(scene.sameLbl)}>same words for both</Txt>
      <Txt x={1210} y={166} size={21} anchor="end" color={DIM} weight={500} opacity={s.get(scene.kLbl) * (1 - chartOut)}>K = 5 is an example</Txt>
      <Txt x={640} y={166} size={32} weight={750} opacity={s.get(scene.kl)}>gap = KL(student ‖ teacher)</Txt>
      <Txt x={640} y={206} size={26} color={SOFT} opacity={s.get(scene.avg)}>averaged over the response</Txt>
      <Txt x={640} y={166} size={30} weight={750} color="#a9d3ff" opacity={s.get(scene.onlyLbl)}>only the student changes</Txt>
      <Txt x={TOP.x0 + (RESP.length + PAD_N) * TOP.p + 10} y={TOP.y + 2} size={24} anchor="start" color={DIM} opacity={s.get(scene.noLossLbl) * (1 - toLow)}>prompt, padding: no loss</Txt>

      {/* ── line 6: new checkpoint, newer student ── */}
      {s.get(scene.badge) > 0.01 && collapse < 0.99 && (
        <g opacity={s.get(scene.badge) * (1 - collapse)} transform={`translate(${CTX.x} ${LOW.y - 62}) scale(${0.8 + 0.2 * s.get(scene.badge)})`}>
          <rect x={0} y={-20} width={210} height={40} rx={20} fill={RIGHT} stroke="#b7f0cf" strokeWidth={2} />
          <Txt x={105} y={1} size={24} weight={800} color={DARK_INK} halo={false}>new checkpoint</Txt>
        </g>
      )}
      {s.get(scene.newer) > 0.01 && collapse < 0.99 && (
        <g opacity={1 - collapse}>
          <Txt x={LOW.x0} y={348} size={26} anchor="start" weight={700} color="#a9d3ff" opacity={s.get(scene.newerLbl)}>newer student</Txt>
          <Txt x={1200} y={348} size={26} anchor="end" color="#c9b8ff" opacity={s.get(scene.newest)}>scores the newest behavior</Txt>
          {Array.from({ length: 16 }, (_, i) => {
            const u = clamp01(s.get(scene.newer) * 16 - i);
            if (u <= 0) return null;
            const [x, y] = squash(LOW.x0 + i * LOW.p, 400);
            const k: Kind = (['reasoning', 'reasoning', 'tool', 'result', 'reasoning', 'tool', 'answer', 'answer'] as Kind[])[i % 8];
            const mu = clamp01(s.get(scene.newMinis) * 17 - i);
            return (
              <g key={i}>
                <Cell uid={UID} x={x} y={y - 24} w={LOW.w} h={48} kind={k === 'result' ? 'reasoning' : k} opacity={Math.min(1, u * 2)} marks={false} />
                {mu > 0 &&
                  MINI_DIST[i % 12].slice(0, 4).map((v, b) => {
                    const h = (v / 0.42) * 44 * smooth(mu);
                    return <rect key={b} x={x + 3 + b * 11} y={y + 76 - h} width={8} height={h} rx={2} fill={TEACHER} opacity={0.85} />;
                  })}
              </g>
            );
          })}
        </g>
      )}

      {/* ── line 7: checkpoint and profile ── */}
      {collapse > 0.01 && grid + (1 - slide) > 0.01 && (
        <g opacity={smooth(collapse) * (1 - slide)}>
          <rect x={CK.x - 80} y={CK.y - 44} width={160} height={88} rx={20} fill={`url(#${UID}-k-answer)`} stroke="#a9d3ff" strokeWidth={3} />
          <Txt x={CK.x} y={CK.y + 1} size={24} weight={800} color={DARK_INK} halo={false}>checkpoint</Txt>
          {grid > 0.01 && (
            <g opacity={grid}>
              <line x1={CK.x + 84} y1={CK.y} x2={286} y2={CK.y} stroke={SOFT} strokeWidth={2.5} strokeDasharray="6 6" strokeDashoffset={-T * 20} />
              <Head x={292} y={CK.y} a={0} s={13} color={SOFT} />
            </g>
          )}
        </g>
      )}
      {grid > 0.01 && (
        <g opacity={grid}>
          {GROUPS.map((g, gi) => {
            const cols = gridCols.filter((c) => c.g === gi);
            const x0 = gx0 + cols[0].x;
            const x1 = gx0 + cols[cols.length - 1].x + G_CELL;
            return (
              <Txt key={gi} x={(x0 + x1) / 2} y={G_Y0 - 30} size={25} weight={700} opacity={groups[gi]}>{g.name}</Txt>
            );
          })}
          {gridCols.map((col, c) => {
            const u = groups[col.g];
            if (u <= 0.01) return null;
            return Array.from({ length: G_ROWS }, (_, r) => {
              const v = GRID_V[r][c];
              const isWeak = v < 0.4;
              const fillU = clamp01(u * 1.4 - r * 0.1);
              const red = isWeak ? s.get(scene.weak) : 0;
              const x = gridX(c);
              const y = G_Y0 + r * (G_CELL + G_GAP);
              const flowLit = isWeak && s.get(scene.flow) > 0 && s.get(scene.flow) < 1 ? 0.6 + 0.4 * Math.sin(T * 8) : 0;
              return (
                <g key={`${c}-${r}`} opacity={fillU}>
                  <rect x={x} y={y} width={G_CELL} height={G_CELL} rx={8} fill={mix('#1a2232', '#3a1e24', red)} stroke={mix('#3d4a60', WRONG, Math.max(red, flowLit))} strokeWidth={2 + red} />
                  <rect x={x + 6} y={y + G_CELL - 6 - (G_CELL - 12) * v * fillU} width={G_CELL - 12} height={(G_CELL - 12) * v * fillU} rx={4} fill={mix(col.g === 3 ? TIERS[col.k] : '#7f93b5', WRONG, red)} />
                </g>
              );
            });
          })}
          <Txt x={gx0} y={G_Y0 + G_ROWS * (G_CELL + G_GAP) + 22} size={21} anchor="start" color={DIM} weight={500}>made-up values</Txt>
        </g>
      )}

      {/* ── line 8: the next mix ── */}
      {mixes > 0.01 && (
        <g opacity={mixes}>
          {[0, 1].map((m) => {
            const x = m === 0 ? 1040 : 1120;
            const w = m === 0 ? 40 : 96;
            let y = MIX_TOP;
            return (
              <g key={m}>
                <Txt x={x + w / 2} y={MIX_TOP + MIX_H + 26} size={23} weight={700} color={m === 0 ? DIM : INK}>{m === 0 ? 'last' : 'next mix'}</Txt>
                {LAST_MIX.map((lv, i) => {
                  const v = m === 0 ? lv : lerp(lv, NEXT_MIX[i], reshape);
                  const h = v * MIX_H;
                  const y0 = y;
                  y += h;
                  const lit = m === 1 && !MIX_WEAK[i] ? bump(clamp01(s.get(scene.broad) * 1.2 - i * 0.05)) : 0;
                  return (
                    <rect key={i} x={x} y={y0 + 1} width={w} height={Math.max(0, h - 2)} rx={4} fill={MIX_TONE[i]} opacity={m === 0 ? 0.55 : 0.95} stroke={lit > 0.01 ? '#fff' : 'none'} strokeWidth={2 * lit} />
                  );
                })}
              </g>
            );
          })}
          {/* flow from weak cells into the next mix */}
          {s.get(scene.flow) > 0.01 &&
            s.get(scene.flow) < 0.999 &&
            WEAK.map(([r, c], i) =>
              [0, 1, 2].map((j) => {
                const u = (s.get(scene.flow) * 3 + j / 3 + i * 0.13) % 1;
                const sx = gridX(c) + G_CELL / 2;
                const sy = G_Y0 + r * (G_CELL + G_GAP) + G_CELL / 2;
                const tx = 1168;
                const ty = MIX_TOP + (i % 2 === 0 ? 0.28 : 0.68) * MIX_H;
                const x = lerp(sx, tx, u);
                const y = lerp(sy, ty, u) - Math.sin(Math.PI * u) * 90;
                return <circle key={`${i}-${j}`} cx={x} cy={y} r={5} fill={WRONG} opacity={0.9 * bump(u)} />;
              }),
            )}
          {/* new trajectories pour in */}
          {s.get(scene.pour) > 0.01 &&
            [0, 1, 2, 3].map((j) => {
              const u = (s.get(scene.pour) * 2.2 + j / 4) % 1;
              const pu = s.get(scene.pour);
              if (pu * 2.2 < j / 4) return null;
              return <Capsule key={j} uid={UID} x={1168} y={lerp(40, MIX_TOP + 10, u)} w={64} h={26} glow={0.3} opacity={bump(u)} />;
            })}
        </g>
      )}
      <Txt x={860} y={478} size={25} anchor="middle" color={WRONG} weight={700} opacity={s.get(scene.weakLbl)}>weak spots get more</Txt>
      <Txt x={1100} y={74} size={23} anchor="end" color={AMBER_LIT} opacity={s.get(scene.newLbl)}>new trajectories</Txt>

      {/* ── line 9: results ── */}
      {s.get(scene.header) > 0.01 && (
        <g opacity={1 - resOut}>
          <Txt x={RX0} y={100} size={28} anchor="start" color={SOFT} opacity={s.get(scene.header)}>average over ten benchmarks</Txt>
          <line x1={RX0} y1={136} x2={RX0} y2={446} stroke="#8592a6" strokeWidth={2.5} opacity={s.get(scene.header)} />
          {RES.map((rr, i) => {
            const u = bars[i] * (1 - resOut);
            if (u <= 0.01) return null;
            const w = rr.v * RPX * smooth(u);
            const prev = i === 1 ? RES[0].v : i === 3 ? RES[2].v : 0;
            const gainOn = rr.after ? (i === 1 ? s.get(scene.gain4) : s.get(scene.gain9)) : 0;
            const y = rr.y - RBAR_H / 2;
            return (
              <g key={i}>
                <rect x={RX0} y={y} width={w} height={RBAR_H} rx={8} fill={rr.after ? `url(#${UID}-k-answer)` : '#4b5d74'} stroke={rr.after ? '#a9d3ff' : '#7d90a8'} strokeWidth={2} />
                {rr.after && gainOn > 0.01 && w > prev * RPX && (
                  <rect x={RX0 + prev * RPX} y={y} width={w - prev * RPX} height={RBAR_H} rx={6} fill={RIGHT} opacity={gainOn * 0.9} />
                )}
                <Txt x={RX0 + 14} y={rr.y + 1} size={22} anchor="start" weight={750} color={rr.after ? DARK_INK : '#d5dde8'} halo={false} opacity={clamp01(u * 3 - 2)}>{i < 2 ? (rr.after ? 'trained' : 'base') : ''}</Txt>
                <Txt x={RX0 + w + 14} y={rr.y + 1} size={40} anchor="start" weight={800} opacity={clamp01(u * 2)}>{rr.v.toFixed(2)}</Txt>
                {rr.after && (
                  <Txt x={RX0 + rr.v * RPX + 150} y={rr.y + 1} size={34} anchor="start" weight={800} color={RIGHT} opacity={gainOn}>{i === 1 ? '+5.93' : '+3.44'}</Txt>
                )}
              </g>
            );
          })}
          <Txt x={RX0 - 26} y={(RES[0].y + RES[1].y) / 2} size={44} anchor="end" weight={800} opacity={s.get(scene.b4) * (1 - resOut)}>4B</Txt>
          <Txt x={RX0 - 26} y={(RES[2].y + RES[3].y) / 2} size={44} anchor="end" weight={800} opacity={s.get(scene.b9) * (1 - resOut)}>9B</Txt>
          {s.get(scene.apart) > 0.01 && (
            <g opacity={s.get(scene.apart) * (1 - resOut)}>
              <line x1={RX0 + RES[1].v * RPX} y1={RES[1].y + RBAR_H / 2 + 4} x2={RX0 + RES[1].v * RPX} y2={RES[2].y - RBAR_H / 2 - 4} stroke={SOFT} strokeWidth={2.5} strokeDasharray="5 5" />
              <line x1={RX0 + RES[2].v * RPX} y1={RES[1].y + RBAR_H / 2 + 4} x2={RX0 + RES[2].v * RPX} y2={RES[2].y - RBAR_H / 2 - 4} stroke={SOFT} strokeWidth={2.5} strokeDasharray="5 5" />
              <Txt x={RX0 + RES[1].v * RPX - 14} y={(RES[1].y + RES[2].y) / 2} size={26} anchor="end" color={SOFT}>0.73 apart</Txt>
            </g>
          )}
        </g>
      )}

      {/* ── line 10: one lap ── */}
      {ring > 0.01 && (
        <g opacity={ring}>
          {s.get(scene.outer) > 0.01 && (
            <g opacity={s.get(scene.outer)}>
              <circle cx={RING.cx} cy={RING.cy} r={RING.R} fill="none" stroke="#6b7688" strokeWidth={3} strokeDasharray="10 12" strokeDashoffset={-T * 12} />
            </g>
          )}
          <circle cx={RING.cx} cy={RING.cy} r={RING.r} fill="none" stroke="#2c3648" strokeWidth={10} />
          {lap > 0.5 && (
            <path
              d={(() => {
                const [x0, y0] = polar(225, RING.r);
                const [x1, y1] = polar(lapA, RING.r);
                const largeArc = lap > 180 ? 1 : 0;
                return lap >= 359.5
                  ? `M${polar(225, RING.r).join(',')} A${RING.r},${RING.r} 0 1 1 ${polar(44.9, RING.r).join(',')} A${RING.r},${RING.r} 0 0 1 ${polar(225, RING.r).join(',')}`
                  : `M${x0},${y0} A${RING.r},${RING.r} 0 ${largeArc} 1 ${x1},${y1}`;
              })()}
              fill="none"
              stroke={AMBER_LIT}
              strokeWidth={10}
              strokeLinecap="round"
            />
          )}
          {lap > 0.5 && lap < 359.5 && <Glow uid={UID} x={polar(lapA, RING.r)[0]} y={polar(lapA, RING.r)[1]} r={50} tone="amber" />}
          {STOPS.map((st, i) => {
            const reached = clamp01((lap - i * 90) / 10 + 1) * (i === 0 ? 1 : clamp01((lap - i * 90 + 2) / 4));
            const [x, y] = polar(st.a, RING.r);
            const [lx] = polar(st.a, RING.R + 40);
            const right = x > RING.cx;
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={18} fill={reached > 0.5 ? AMBER : '#1b2332'} stroke={reached > 0.5 ? '#ffd29a' : '#6b7688'} strokeWidth={3} />
                <Txt x={right ? Math.max(lx, RING.cx + RING.R + 24) : Math.min(lx, RING.cx - RING.R - 24)} y={y} size={30} weight={750} anchor={right ? 'start' : 'end'} opacity={reached}>{st.name}</Txt>
              </g>
            );
          })}
          <Txt x={RING.cx} y={RING.cy - 20} size={32} weight={800} opacity={s.get(scene.center)}>one lap,</Txt>
          <Txt x={RING.cx} y={RING.cy + 22} size={32} weight={800} opacity={s.get(scene.center)}>measured</Txt>
          <Txt x={RING.cx} y={66} size={28} color={SOFT} opacity={s.get(scene.moreLbl)}>more laps: not tested yet</Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
