// Scaling the Horizon, chapter 1: one two-axis plane. The giant and the small agent at their true sizes on the
// parameter axis; a horizon ribbon grows along the bottom; the agent opens to show its 3 working experts of 35 and is
// pushed to 45K tokens; the plane folds flat into eight paired bars that end four green, four rose; it folds back.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AGENT_LOW,
  AGENT_R,
  AgentDisc,
  BarPair,
  CastDefs,
  Check,
  Cross,
  DOMAIN,
  EIGHT,
  GIANT,
  GiantDisc,
  Glow,
  LOSS,
  MUTED,
  ORANGE,
  ORANGE_LIT,
  PLANE,
  Ribbon,
  SLATE,
  SLATE_LIT,
  TEXT,
  TreeIcon,
  Txt,
  WIN,
  bump,
  clamp01,
  fmt1,
  lerp,
  life,
  popIn,
  smooth,
  tokenX,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-small-giants-1';
const D = voice.duration;

// ───────────────────────── the words that move things ─────────────────────────
const T = {
  oneAxis: voice.on(0, 'one axis'),
  parameters: voice.on(0, 'parameters'),
  bigger: voice.on(0, 'buy a bigger'),
  trillion: voice.on(0, 'trillion'),
  tfb: voice.on(0, 'thirty five billion'),
  second: voice.on(1, 'second'),
  horizon: voice.on(1, 'horizon'),
  howLong: voice.on(1, 'how long'),
  gathering: voice.on(1, 'gathering'),
  actions: voice.on(1, 'taking actions'),
  reading: voice.on(1, 'reading'),
  checking: voice.on(1, 'checking'),
  commits: voice.on(1, 'commits'),
  bet35: voice.on(2, 'thirty five billion'),
  moe: voice.on(2, 'mixture'),
  pushed: voice.on(2, 'pushed'),
  average: voice.on(2, 'average'),
  fortyFive: voice.on(2, 'forty five thousand'),
  scoreboard: voice.on(3, 'scoreboard'),
  trillionClass: voice.on(3, 'trillion class'),
  benchmark: voice.on(3, 'benchmark'),
  papers: voice.on(3, "paper's numbers"),
  notRerun: voice.on(3, 'not rerun'),
  fourOf: voice.on(4, 'four of the eight'),
  named: [
    voice.on(4, 'search'),
    voice.on(4, 'instruction'),
    voice.on(4, 'physics'),
    voice.on(4, 'frontier'),
    voice.on(4, 'molecular'),
    voice.on(4, 'scientific'),
    voice.on(4, 'broad'),
    voice.on(4, 'web'),
  ],
  onMol: voice.on(4, 'on molecular'),
  giantsLead: voice.on(4, 'giants'),
  size: voice.on(5, 'size stopped'),
  narrower: voice.on(5, 'narrower'),
  horizonBuy: voice.on(5, 'horizon'),
  opens: voice.on(6, 'opens'),
  harness: voice.on(6, 'harness'),
  specialist: voice.on(6, 'specialist'),
  distilled: voice.on(6, 'distilled'),
  student: voice.on(6, 'student'),
  exactly: voice.on(6, 'exactly'),
  runsOut: voice.on(6, 'runs out'),
};

// ───────────────────────── geometry, worked out once ─────────────────────────
const AX0 = 250; // the agent's place beside the parameter axis
const AX45 = tokenX(45);
const FLAG_X = 1150;
const ICON_Y = 392;
const ICONS = [
  { x: 560, at: T.gathering, label: 'knowledge' },
  { x: 720, at: T.actions, label: 'actions' },
  { x: 880, at: T.reading, label: 'observations' },
  { x: 1040, at: T.checking, label: 'checks' },
];
/** the spark that runs along the ribbon reaches each icon on its word */
const SPARK: [number, number][] = [
  [T.howLong, PLANE.ox],
  ...ICONS.map((i): [number, number] => [i.at, i.x]),
  [T.commits, FLAG_X],
];
function along(t: number, pts: [number, number][]): number {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const u = (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
      return lerp(pts[i - 1][1], pts[i][1], u);
    }
  }
  return pts[pts.length - 1][1];
}

// the 35 experts of the mixture, one tile per billion parameters; three are lit
const TILE_ROWS = [5, 6, 7, 6, 6, 5];
const TILES: { x: number; y: number; lit: boolean }[] = [];
{
  const pitch = 35;
  let i = 0;
  TILE_ROWS.forEach((n, r) => {
    for (let c = 0; c < n; c++) {
      TILES.push({ x: (c - (n - 1) / 2) * pitch, y: (r - (TILE_ROWS.length - 1) / 2) * pitch, lit: [8, 19, 27].includes(i) });
      i++;
    }
  });
}
const MOE = { x: 710, y: 268, r: 150 };

// the plane's field of points
const GRID: [number, number][] = [];
for (let x = PLANE.ox + 60; x < PLANE.right - 10; x += 60) for (let y = PLANE.oy - 56; y > PLANE.top + 10; y -= 56) GRID.push([x, y]);

// the scoreboard
const SB = { nameX: 80, aX: 300, gX: 362, x0: 430, perUnit: 5.7, markX: 1032, tallyX: 1072 };
const ROW_Y = [118, 164, 210, 256, 302, 348, 394, 440];
const LOSS_DROP = 34;
const KEY_Y = 60;

// the three doors of the rest of the book
const DOORS = [
  { x: 620, at: T.harness, label: '1  the tree', sub: '' },
  { x: 850, at: T.specialist, label: '2  six domains', sub: 'into one student' },
  { x: 1098, at: T.exactly, label: '3  where it runs out', sub: '' },
];
const DOOR = { top: 150, bottom: 318, w: 128 };
const CHIPS = [DOMAIN.search, DOMAIN.ml, DOMAIN.science, DOMAIN.instruct, DOMAIN.tools, DOMAIN.general];

// ───────────────────────── timeline: one clock, everything read from it ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────
function Icon({ i, x, y, lit, t }: { i: number; x: number; y: number; lit: number; t: number }) {
  const c = lit > 0.5 ? ORANGE_LIT : '#c7a07a';
  const g = (() => {
    if (i === 0)
      return (
        <g fill="none" stroke={c} strokeWidth={3} strokeLinejoin="round">
          <path d={`M${x},${y - 9} C${x - 6},${y - 13} ${x - 13},${y - 13} ${x - 17},${y - 11} L${x - 17},${y + 12} C${x - 12},${y + 9} ${x - 6},${y + 9} ${x},${y + 13} Z`} />
          <path d={`M${x},${y - 9} C${x + 6},${y - 13} ${x + 13},${y - 13} ${x + 17},${y - 11} L${x + 17},${y + 12} C${x + 12},${y + 9} ${x + 6},${y + 9} ${x},${y + 13} Z`} />
        </g>
      );
    if (i === 1) return <path d={`M${x + 4},${y - 17} L${x - 10},${y + 3} L${x - 1},${y + 3} L${x - 5},${y + 17} L${x + 10},${y - 4} L${x + 1},${y - 4} Z`} fill={c} />;
    if (i === 2)
      return (
        <g>
          <path d={`M${x - 18},${y} Q${x},${y - 16} ${x + 18},${y} Q${x},${y + 16} ${x - 18},${y} Z`} fill="none" stroke={c} strokeWidth={3} />
          <circle cx={x + Math.sin(t * 1.3) * 3} cy={y} r={5.5} fill={c} />
        </g>
      );
    return <Check x={x} y={y} s={26} color={c} w={4} />;
  })();
  return (
    <g>
      {lit > 0 && <Glow uid={UID} x={x} y={y} r={52} color={ORANGE} opacity={lit * 0.8} />}
      <circle cx={x} cy={y} r={30} fill="#1a1510" stroke={ORANGE} strokeWidth={2.5} opacity={0.95} />
      {g}
    </g>
  );
}

function Door({ x, open, children, glow }: { x: number; open: number; children?: ReactNode; glow: number }) {
  if (open <= 0.003) return null;
  const { top, bottom, w } = DOOR;
  const h = (bottom - top) * open;
  const y0 = bottom - h;
  const r = w / 2;
  const d = `M${x - r},${bottom} L${x - r},${y0 + Math.min(r, h)} A${r},${Math.min(r, h)} 0 0 1 ${x + r},${y0 + Math.min(r, h)} L${x + r},${bottom} Z`;
  return (
    <g>
      {glow > 0 && <Glow uid={UID} x={x} y={(top + bottom) / 2} r={120} color={ORANGE} opacity={glow * 0.6} />}
      <path d={d} fill="#17120d" stroke={ORANGE} strokeWidth={3} opacity={0.95} />
      <path d={d} fill={`url(#${UID}-sheen)`} opacity={0.5} />
      <g opacity={smooth((open - 0.6) / 0.4)}>{children}</g>
    </g>
  );
}

// ───────────────────────── the picture ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const turn = t * 0.06;
  const flow = t * 0.12;

  // fold: the plane folds flat into the scoreboard, then back
  const foldOut = win(t, T.scoreboard + 0.15, 0.75);
  const foldBack = win(t, T.opens + 0.45, 0.8);
  const planeK = 1 - foldOut + foldBack; // 1 = plane fully open
  const planeLabels = (1 - win(t, T.scoreboard - 0.05, 0.25)) + win(t, T.opens + 1.1, 0.4);
  const boardOut = win(t, T.opens, 0.55);
  const boardK = 1 - boardOut;

  // ── the giant ──
  const giantIn = popIn(t, 0.9, 0.7);
  const toKey = win(t, T.scoreboard + 0.1, 0.9) * (1 - win(t, T.opens + 0.3, 0.9));
  const gx = lerp(GIANT.x, SB.x0 + 96, toKey);
  const gy = lerp(GIANT.y, KEY_Y - 7, toKey);
  const gr = lerp(GIANT.r * giantIn, 12, toKey);
  const giantPulse = bump(t, T.size + 0.4, 0.8);

  // ── the agent ──
  const agentIn = popIn(t, 0.15, 0.6);
  // buy a bigger model: pulled up and swells toward the giant, then falls back
  const swell = win(t, T.bigger, 0.8) * (1 - win(t, T.bigger + 1.35, 0.75));
  // mixture of experts: it opens up large
  const open = win(t, T.moe, 0.85) * (1 - win(t, T.pushed, 0.7));
  // pushed along the horizon
  const push = win(t, T.pushed + 0.7, 3.0);
  let ax = lerp(AX0, AX45, push);
  let ay = lerp(AGENT_LOW, 268, swell);
  let ar = lerp(AGENT_R, 92, swell) * agentIn;
  ax = lerp(ax, MOE.x, open);
  ay = lerp(ay, MOE.y, open);
  ar = lerp(ar, MOE.r, open);
  // into the key, and back to its place on the plane
  ax = lerp(ax, SB.x0 - 316, toKey);
  ay = lerp(ay, KEY_Y - 7, toKey);
  ar = lerp(ar, 12, toKey);
  const label35 = smooth((t - T.tfb) / 0.4) * (1 - open) * (1 - toKey) * (1 - swell);
  const pulse35 = bump(t, T.bet35 + 0.5, 0.9);

  // ── axes ──
  const vAxis = win(t, 0.1, 1.3);
  const axisPulse = bump(t, T.oneAxis + 0.5, 1.0);
  const grid = win(t, 0, 0.6) * (1 - foldOut) + foldBack * 1;
  const hAxis = win(t, T.second, 1.6);
  const spark = along(t, SPARK);
  const sparkOn = life(t, T.howLong, T.commits + 0.6, 0.3, 0.5);
  const runLit = win(t, T.pushed + 0.7, 0.3);
  const fortyFive = popIn(t, T.fortyFive, 0.6);
  const fortyFiveSmall = win(t, T.opens + 0.6, 0.9);

  // ── L1's icons, cleared once the line is done ──
  const iconsGone = 1 - win(t, voice.end(1) + 0.4, 0.5);

  // ── scoreboard ──
  const rowIn = (i: number) => win(t, T.trillionClass + i * 0.48, 0.7);
  const tinted = (i: number) => win(t, T.named[i] - 0.05, 0.4);
  const dropLoss = win(t, T.onMol - 0.1, 0.8);
  const winsCount = T.named.slice(0, 4).filter((a) => t >= a - 0.05).length;
  const lossCount = T.named.slice(4).filter((a) => t >= a - 0.05).length;
  const narrow = win(t, T.narrower, 0.7);
  const horizonOn = win(t, T.horizonBuy - 0.05, 0.6);
  const giantsLead = bump(t, T.giantsLead + 0.4, 0.8);

  const yMid = 300;
  const planeT = `translate(0,${yMid}) scale(1,${Math.max(0.001, planeK)}) translate(0,${-yMid})`;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ───── the plane ───── */}
      {planeK > 0.01 && (
        <g transform={planeT}>
          {/* the plane itself: a faint field of points */}
          {grid > 0.01 &&
            GRID.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.8} fill="#8fa3c4" opacity={0.3 * clamp01(grid)} />)}
          {axisPulse > 0 && <line x1={PLANE.ox} y1={PLANE.oy} x2={PLANE.ox} y2={PLANE.top} stroke={SLATE_LIT} strokeWidth={14} strokeLinecap="round" opacity={axisPulse * 0.25} />}
          {/* parameter axis */}
          <line x1={PLANE.ox} y1={PLANE.oy} x2={PLANE.ox} y2={lerp(PLANE.oy, PLANE.top, vAxis)} stroke={SLATE_LIT} strokeWidth={4} strokeLinecap="round" opacity={0.85} />
          {vAxis > 0.95 && <path d={`M${PLANE.ox - 9},${PLANE.top + 14} L${PLANE.ox},${PLANE.top - 2} L${PLANE.ox + 9},${PLANE.top + 14}`} fill="none" stroke={SLATE_LIT} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />}
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1={PLANE.ox - 8} x2={PLANE.ox + 8} y1={lerp(PLANE.oy, PLANE.top, f)} y2={lerp(PLANE.oy, PLANE.top, f)} stroke={SLATE_LIT} strokeWidth={3} opacity={vAxis > f ? 0.7 : 0} />
          ))}
          {/* horizon ribbon */}
          <Ribbon uid={UID} x0={PLANE.ox} x1={lerp(PLANE.ox, PLANE.right, hAxis)} y={PLANE.oy} flow={flow} lit={0.55} />
          {runLit > 0 && <Ribbon uid={UID} x0={PLANE.ox} x1={ax} y={PLANE.oy} h={16} flow={flow * 2} lit={1} opacity={runLit * (1 - toKey)} />}
          {/* the spark that runs the horizon in line 1 */}
          {sparkOn > 0 && (
            <g opacity={sparkOn}>
              <Ribbon uid={UID} x0={PLANE.ox} x1={spark} y={PLANE.oy} h={16} lit={1} flow={flow * 3} />
              <Glow uid={UID} x={spark} y={PLANE.oy} r={40} color={ORANGE_LIT} />
              <circle cx={spark} cy={PLANE.oy} r={9} fill="#fff4e6" />
            </g>
          )}
          {/* line 1: what the agent does along its horizon */}
          {iconsGone > 0 &&
            ICONS.map((ic, i) => {
              const u = popIn(t, ic.at - 0.05, 0.5);
              if (u <= 0) return null;
              const lit = bump(t, ic.at + 0.35, 1.1);
              return (
                <g key={i} opacity={iconsGone}>
                  <line x1={ic.x} x2={ic.x} y1={ICON_Y + 32} y2={PLANE.oy - 9} stroke={ORANGE} strokeWidth={2} opacity={0.6 * clamp01(u)} />
                  <g transform={`translate(${ic.x},${ICON_Y}) scale(${u}) translate(${-ic.x},${-ICON_Y})`}>
                    <Icon i={i} x={ic.x} y={ICON_Y} lit={lit} t={t} />
                  </g>
                  <Txt x={ic.x} y={ICON_Y - 46} size={24} weight={600} color={TEXT} opacity={clamp01(u) * planeLabels}>
                    {ic.label}
                  </Txt>
                </g>
              );
            })}
          {iconsGone > 0 && (() => {
            const u = popIn(t, T.commits - 0.05, 0.55);
            if (u <= 0) return null;
            return (
              <g opacity={iconsGone}>
                <line x1={FLAG_X} x2={FLAG_X} y1={PLANE.oy - 8} y2={PLANE.oy - 8 - 92 * u} stroke="#f3f5f8" strokeWidth={3} />
                <path d={`M${FLAG_X},${PLANE.oy - 100 * u} l${42 * u},12 l${-42 * u},12 Z`} fill={ORANGE_LIT} />
                <Txt x={FLAG_X} y={PLANE.oy - 116} size={26} opacity={clamp01(u) * planeLabels}>
                  answer
                </Txt>
              </g>
            );
          })()}
          {/* axis names */}
          <Txt x={PLANE.ox - 4} y={PLANE.top - 22} size={30} anchor="start" color={SLATE_LIT} opacity={smooth((t - T.parameters) / 0.4) * planeLabels}>
            Parameters
          </Txt>
          <Txt x={PLANE.right} y={PLANE.oy + 44} size={28} anchor="end" color={ORANGE_LIT} opacity={smooth((t - T.horizon) / 0.4) * planeLabels}>
            Horizon: how long it works
          </Txt>
          {/* the average run */}
          {fortyFive > 0 && (
            <g opacity={planeLabels}>
              <line x1={AX45} x2={AX45} y1={PLANE.oy + 10} y2={PLANE.oy - 12} stroke="#fff4e6" strokeWidth={3} />
              <text
                fontSize={26}
                x={AX45}
                y={lerp(342, 386, fortyFiveSmall)}
                textAnchor="middle"
                fontFamily={ui}
                fontWeight={800}
                fill={ORANGE_LIT}
                stroke="rgba(6,8,12,0.9)"
                strokeWidth={5}
                paintOrder="stroke"
                opacity={clamp01(fortyFive)}
              >
                <tspan fontSize={lerp(100, 40, fortyFiveSmall) * Math.min(1.1, fortyFive)}>45K</tspan>
                <tspan fontSize={lerp(34, 26, fortyFiveSmall)} fill={TEXT} fontWeight={600} dx={8}>
                  tokens
                </tspan>
              </text>
              <Txt x={AX45} y={222} size={28} color={TEXT} weight={500} opacity={clamp01(fortyFive) * (1 - fortyFiveSmall)}>
                average run
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ───── the giant ───── */}
      <GiantDisc uid={UID} x={gx} y={gy} r={gr * (1 + giantPulse * 0.04)} turn={-turn} label=">1T" labelOpacity={smooth((t - T.trillion) / 0.4) * (1 - toKey)} />

      {/* ───── the small agent ───── */}
      <AgentDisc uid={UID} x={ax} y={ay} r={ar} turn={turn} active={win(t, T.moe, 0.6) * (1 - open)} glow={pulse35 * 0.8 + open * 0.3 + swell * 0.4} opacity={1 - open * 0.0} />
      {open > 0.01 && (
        <g opacity={smooth((open - 0.5) / 0.5)}>
          {TILES.map((tile, i) => {
            const k = MOE.r / 150;
            const lit = tile.lit;
            return (
              <rect
                key={i}
                x={ax + tile.x * k - 13}
                y={ay + tile.y * k - 13}
                width={26}
                height={26}
                rx={6}
                fill={lit ? '#fff6e2' : '#8a4a12'}
                stroke={lit ? '#ffffff' : '#c46a1e'}
                strokeWidth={lit ? 3 : 1.5}
                opacity={lit ? 1 : 0.85}
              />
            );
          })}
          <Txt x={MOE.x + MOE.r + 38} y={MOE.y - 52} size={26} anchor="start" color={MUTED} weight={500}>
            mixture of experts
          </Txt>
          <Txt x={MOE.x + MOE.r + 38} y={MOE.y} size={34} anchor="start">
            35B in total
          </Txt>
          <Txt x={MOE.x + MOE.r + 38} y={MOE.y + 48} size={34} anchor="start" color={ORANGE_LIT}>
            3B active per token
          </Txt>
        </g>
      )}
      <Txt x={ax + ar + 12} y={ay + 11} size={30} anchor="start" color={ORANGE_LIT} weight={800} opacity={label35 * planeLabels}>
        35B
      </Txt>
      {pulse35 > 0 && <circle cx={ax} cy={ay} r={ar + 10 + pulse35 * 8} fill="none" stroke={ORANGE_LIT} strokeWidth={3} opacity={pulse35} />}

      {/* ───── the doors of the rest of the book ───── */}
      {DOORS.map((dr, i) => {
        const o = win(t, dr.at - 0.05, 0.7);
        if (o <= 0) return null;
        const glow = bump(t, dr.at + 0.6, 1.2);
        return (
          <g key={i}>
            <Door x={dr.x} open={o} glow={glow}>
              {i === 0 && <TreeIcon uid={UID} x={dr.x} y={248} k={1.2} />}
              {i === 1 &&
                CHIPS.map((c, j) => {
                  const a = (j / 6) * Math.PI * 2 + t * 0.4;
                  return <circle key={j} cx={dr.x + Math.cos(a) * 34} cy={250 + Math.sin(a) * 34} r={11} fill={c} stroke="#0b0d12" strokeWidth={2} />;
                })}
              {i === 2 && <Cross x={dr.x} y={250} s={58} w={10} opacity={popIn(t, T.runsOut, 0.5) > 0 ? 1 : 0} />}
            </Door>
            <Txt x={dr.x} y={dr.sub ? DOOR.top - 50 : DOOR.top - 20} size={24} opacity={smooth((o - 0.5) / 0.5)}>
              {dr.label}
            </Txt>
            {dr.sub && (
              <Txt x={dr.x} y={DOOR.top - 20} size={24} opacity={smooth((o - 0.5) / 0.5)}>
                {dr.sub}
              </Txt>
            )}
          </g>
        );
      })}
      {/* the six domains flowing into the one student */}
      {t > T.distilled - 0.1 &&
        CHIPS.map((c, j) => {
          const from = { x: DOORS[1].x, y: 300 };
          const to = { x: ax, y: ay };
          return [0, 1].map((k) => {
            const u = (((t - T.distilled) * 0.45 + j / 6 + k * 0.5) % 1 + 1) % 1;
            const first = clamp01((t - T.distilled) * 0.45 + j / 6 + k * 0.5);
            if (first < 1 && t - T.distilled < 0) return null;
            const x = lerp(from.x, to.x, u);
            const y = lerp(from.y, to.y, u) - Math.sin(u * Math.PI) * 30;
            return <circle key={`${j}-${k}`} cx={x} cy={y} r={7 * (1 - u * 0.5)} fill={c} opacity={Math.sin(u * Math.PI) * 0.95} />;
          });
        })}

      {/* ───── the scoreboard ───── */}
      {t > T.scoreboard && boardK > 0.01 && (
        <g transform={`translate(0,${yMid}) scale(1,${Math.max(0.001, boardK)}) translate(0,${-yMid})`}>
          {/* the key, named by the two discs themselves */}
          <g opacity={win(t, T.scoreboard + 0.7, 0.4) * (1 - win(t, T.opens - 0.1, 0.25))}>
            <Txt x={SB.x0 - 296} y={KEY_Y} size={24} anchor="start">
              Agents-A1 · 35B · 45K tokens
            </Txt>
            <Txt x={SB.x0 + 116} y={KEY_Y} size={24} anchor="start">
              strongest &gt;1T baseline
            </Txt>
          </g>
          {/* the 100 line */}
          <line x1={SB.x0 + 100 * SB.perUnit} x2={SB.x0 + 100 * SB.perUnit} y1={ROW_Y[0] - 26} y2={ROW_Y[7] + LOSS_DROP * dropLoss + 24} stroke="#5d6679" strokeWidth={1.5} strokeDasharray="4 6" opacity={rowIn(0) * 0.8} />
          <line x1={SB.x0} x2={SB.x0} y1={ROW_Y[0] - 26} y2={ROW_Y[7] + LOSS_DROP * dropLoss + 24} stroke="#8f9bb0" strokeWidth={2} opacity={rowIn(0)} />
          {EIGHT.map((row, i) => {
            const g = rowIn(i);
            if (g <= 0.001) return null;
            const isWin = row.a > row.g;
            const y = ROW_Y[i] + (i >= 4 ? LOSS_DROP * dropLoss : 0);
            const tint = tinted(i);
            const dim = isWin ? 1 : 1 - narrow * 0.45;
            const glowRow = isWin ? narrow : 0;
            const col = isWin ? WIN : LOSS;
            return (
              <g key={row.name} opacity={dim}>
                <rect x={60} y={y - 23} width={SB.markX + 26 - 60} height={46} rx={10} fill={col} opacity={tint * (0.12 + glowRow * 0.1)} />
                {tint > 0 && <rect x={60} y={y - 23} width={4} height={46} rx={2} fill={col} opacity={tint} />}
                <BarPair uid={UID} x0={SB.x0} y={y} perUnit={SB.perUnit} row={row} grow={g} h={16} gap={3} />
                {/* horizon's sheen on the four the small agent won */}
                {isWin && horizonOn > 0 && (
                  <Ribbon uid={UID} x0={SB.x0} x1={SB.x0 + row.a * SB.perUnit} y={y - 9.5} h={16} flow={flow * 2.5 + i * 0.2} lit={1} opacity={horizonOn} notch={1e4} />
                )}
                {!isWin && giantsLead > 0 && <rect x={SB.x0} y={y + 1.5} width={row.g * SB.perUnit} height={16} rx={5} fill={SLATE_LIT} opacity={giantsLead * 0.6 * tint} />}
                <text x={SB.nameX} y={y + 8} fontSize={24} fontFamily={ui} fontWeight={600} fill={TEXT} stroke="rgba(6,8,12,0.9)" strokeWidth={3} paintOrder="stroke" opacity={smooth(g * 1.6)}>
                  {row.name}
                  {tint > 0.02 && (
                    <>
                      <tspan x={SB.aX} fill={ORANGE_LIT} fontWeight={800} opacity={tint}>
                        {fmt1(row.a)}
                      </tspan>
                      <tspan x={SB.gX} fill={SLATE_LIT} fontWeight={800} opacity={tint}>
                        {fmt1(row.g)}
                      </tspan>
                    </>
                  )}
                </text>
                {isWin ? <Check x={SB.markX} y={y} s={22} opacity={popIn(t, T.named[i], 0.4) > 0 ? clamp01(tint * 1.5) : 0} /> : <Cross x={SB.markX} y={y} s={18} opacity={clamp01(tint * 1.5)} />}
              </g>
            );
          })}
          {/* the tally, beside each group */}
          {winsCount > 0 && (
            <text fontSize={28} x={SB.tallyX} y={(ROW_Y[0] + ROW_Y[3]) / 2 + 24} fontFamily={ui} fontWeight={800} fill={WIN} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke" opacity={1}>
              <tspan fontSize={80 + narrow * 12}>{winsCount}</tspan>
              <tspan fontSize={28} dx={6} fill={TEXT} fontWeight={600}>
                wins
              </tspan>
            </text>
          )}
          {lossCount > 0 && (
            <text fontSize={28} x={SB.tallyX} y={(ROW_Y[4] + ROW_Y[7]) / 2 + LOSS_DROP * dropLoss + 24} fontFamily={ui} fontWeight={800} fill={LOSS} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke">
              <tspan fontSize={80}>{lossCount}</tspan>
              <tspan fontSize={28} dx={6} fill={TEXT} fontWeight={600}>
                losses
              </tspan>
            </text>
          )}
          {/* stamps: which rows, and whose numbers */}
          <Txt x={1220} y={KEY_Y} size={22} anchor="end" italic weight={500} color={MUTED} opacity={win(t, T.benchmark, 0.5) * (1 - win(t, voice.end(4) - 2, 0.6))}>
            8 of the paper&apos;s 16 benchmarks
          </Txt>
          <Txt x={1220} y={KEY_Y + 28} size={22} anchor="end" italic weight={500} color={MUTED} opacity={win(t, T.papers, 0.5) * (1 - win(t, voice.end(4) - 2, 0.6))}>
            {t >= T.notRerun - 0.05 ? "the paper's numbers, not rerun" : "the paper's numbers"}
          </Txt>
          {/* horizon bought it here */}
          <Txt x={SB.x0 + 250} y={(ROW_Y[3] + ROW_Y[4] + LOSS_DROP) / 2 + 9} size={26} color={ORANGE_LIT} opacity={horizonOn}>
            ↑ horizon matched the giants on these four
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
