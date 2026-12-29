// Scaling the Horizon: the recurring cast. The orange small agent (35B, a 3B inner ring), the slate-blue giant (>1T)
// at its true size beside it, the orange horizon ribbon marked in tokens, the two-axis plane they live on, the
// rounded-square tree nodes (green ran, rose threw, grey invalidated), the paired score bars, and small marks.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const TEXT = colors.TEXT;
export const MUTED = '#a9b6c9';
export const ORANGE = '#e07b1a'; // the small agent, the horizon
export const ORANGE_LIT = '#ffb866';
export const ORANGE_DEEP = '#7a3a06';
export const SLATE = '#5a7cb4'; // the giants (#3f5f8f lifted so it reads on near-black)
export const SLATE_LIT = '#a9c3ee';
export const SLATE_DEEP = '#22324f';
export const WIN = '#3ccf86'; // right, a win, a node that ran fine
export const WIN_DEEP = '#1d6b45';
export const LOSS = '#fb7185'; // trouble, a loss, an exception
export const LOSS_DEEP = '#7c2434';
export const GREY = '#7a8496';
export const GOLD = '#fbd38d';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

/** the paper's domains, one colour each, the same in every chapter */
export const DOMAIN = {
  search: '#2dd4bf',
  ml: '#a3e635',
  science: '#a78bfa',
  instruct: '#fbbf24',
  tools: '#38bdf8',
  general: '#f0abfc',
} as const;

// ───────────────────────── small maths ─────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};
/** progress of a window [a, a + d] at time t, smoothed */
export const win = (t: number, a: number, d: number) => smooth((t - a) / d);
/** an overshooting arrival for small things */
export const popIn = (t: number, a: number, d = 0.5) => {
  const u = clamp01((t - a) / d);
  if (u <= 0) return 0;
  const c = 1.9;
  const v = u - 1;
  return 1 + (c + 1) * v * v * v + c * v * v;
};
/** fade in from a over fi; fade out from b over fo */
export const life = (t: number, a: number, b: number, fi = 0.45, fo = 0.45) => {
  if (t < a || t > b + fo) return 0;
  const i = clamp01((t - a) / fi);
  const o = t > b ? clamp01(1 - (t - b) / fo) : 1;
  return smooth(i) * smooth(o);
};
export const bump = (t: number, c: number, w: number) => Math.max(0, 1 - Math.abs(t - c) / w);
export function mix(a: string, b: string, u: number): string {
  return interpolateRgb(a, b)(clamp01(u));
}

// ───────────────────────── text ─────────────────────────
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = TEXT,
  weight = 600,
  anchor = 'middle',
  opacity = 1,
  font = ui,
  italic = false,
  halo = true,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  font?: string;
  italic?: boolean;
  halo?: boolean;
  spacing?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={font}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      fill={color}
      opacity={opacity}
      letterSpacing={spacing}
      stroke={halo ? 'rgba(6,8,12,0.9)' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.14) : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** the small, readable tag that says something is our own example, sketch or sum */
export function Tag({ x, y, text, opacity = 1, anchor = 'start', size = 22 }: { x: number; y: number; text: string; opacity?: number; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return (
    <Txt x={x} y={y} size={size} weight={500} italic color={MUTED} opacity={opacity} anchor={anchor}>
      {text}
    </Txt>
  );
}

// ───────────────────────── gradients, once per chapter ─────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="0.4" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-agent`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ffd09a" />
        <stop offset="0.35" stopColor={ORANGE_LIT} />
        <stop offset="0.75" stopColor={ORANGE} />
        <stop offset="1" stopColor={ORANGE_DEEP} />
      </radialGradient>
      <radialGradient id={`${uid}-giant`} cx="0.36" cy="0.3" r="0.78">
        <stop offset="0" stopColor="#c9dbf7" />
        <stop offset="0.3" stopColor={SLATE_LIT} />
        <stop offset="0.7" stopColor={SLATE} />
        <stop offset="1" stopColor={SLATE_DEEP} />
      </radialGradient>
      <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd3a1" />
        <stop offset="0.45" stopColor={ORANGE} />
        <stop offset="1" stopColor={ORANGE_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-barA`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={ORANGE_LIT} />
        <stop offset="1" stopColor={ORANGE} />
      </linearGradient>
      <linearGradient id={`${uid}-barG`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SLATE_LIT} />
        <stop offset="1" stopColor={SLATE} />
      </linearGradient>
      <linearGradient id={`${uid}-ok`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#7ff0b6" />
        <stop offset="0.5" stopColor={WIN} />
        <stop offset="1" stopColor={WIN_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-fail`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#ffb3bf" />
        <stop offset="0.5" stopColor={LOSS} />
        <stop offset="1" stopColor={LOSS_DEEP} />
      </linearGradient>
      <linearGradient id={`${uid}-void`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#a7afbd" />
        <stop offset="1" stopColor="#4a5262" />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.4" />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
      </linearGradient>
    </defs>
  );
}

/** soft glow from a radial gradient, no filter */
export function Glow({ uid, x, y, r, color, opacity = 1 }: { uid: string; x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.14} />
      <circle cx={x} cy={y} r={r * 0.7} fill={color} opacity={0.12} />
      <circle cx={x} cy={y} r={r * 0.8} fill={`url(#${uid}-glow)`} />
    </g>
  );
}

// ───────────────────────── a disc's texture: weights as dots ─────────────────────────
const PHI = Math.PI * (3 - Math.sqrt(5));
/** points spread evenly over a unit disc (a sunflower) */
export const SUNFLOWER: [number, number][] = Array.from({ length: 140 }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / 140);
  const a = i * PHI;
  return [r * Math.cos(a), r * Math.sin(a)];
});

/** The small agent: an orange disc with a white rim; the inner ring is the 3B of 35B that works per token. */
export function AgentDisc({
  uid,
  x,
  y,
  r,
  turn = 0,
  active = 0,
  opacity = 1,
  glow = 0,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  turn?: number;
  active?: number;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.003 || r <= 0.5) return null;
  const n = Math.max(10, Math.min(90, Math.round(r * 0.9)));
  const dot = Math.max(0.9, r * 0.035);
  const inner = r * Math.sqrt(3 / 35);
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return (
    <g opacity={opacity}>
      {glow > 0 && <Glow uid={uid} x={x} y={y} r={r * 2.1} color={ORANGE} opacity={glow} />}
      <circle cx={x + r * 0.06} cy={y + r * 0.1} r={r * 1.02} fill="#000" opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-agent)`} />
      {SUNFLOWER.slice(0, n).map(([px, py], i) => (
        <circle key={i} cx={x + (px * c - py * s) * r * 0.86} cy={y + (px * s + py * c) * r * 0.86} r={dot} fill="#fff3e2" opacity={0.32} />
      ))}
      <circle cx={x} cy={y} r={r} fill="none" stroke="#fff7ee" strokeWidth={Math.max(1.5, r * 0.07)} opacity={0.92} />
      <circle cx={x} cy={y} r={inner} fill={active > 0 ? mix(ORANGE, '#fff6e8', active) : 'none'} fillOpacity={0.9 * active} stroke="#fff7ee" strokeWidth={Math.max(1.2, r * 0.035)} opacity={0.55 + 0.45 * active} />
    </g>
  );
}

/** The giant: a slate-blue disc, drawn at its true size beside the agent (area ∝ parameters). */
export function GiantDisc({
  uid,
  x,
  y,
  r,
  turn = 0,
  opacity = 1,
  label = '>1T',
  labelOpacity = 1,
  inner = 0,
  innerLabel,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  turn?: number;
  opacity?: number;
  label?: string;
  labelOpacity?: number;
  /** radius of an inner ring, as a fraction (the active part) */
  inner?: number;
  innerLabel?: string;
}) {
  if (opacity <= 0.003 || r <= 0.5) return null;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const dot = Math.max(1, r * 0.018);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.25} fill={SLATE} opacity={0.06} />
      <circle cx={x + r * 0.05} cy={y + r * 0.08} r={r * 1.01} fill="#000" opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-giant)`} />
      {SUNFLOWER.map(([px, py], i) => (
        <circle key={i} cx={x + (px * c - py * s) * r * 0.9} cy={y + (px * s + py * c) * r * 0.9} r={dot} fill="#e8f0ff" opacity={0.28} />
      ))}
      <circle cx={x} cy={y} r={r} fill="none" stroke={SLATE_LIT} strokeWidth={Math.max(1.5, r * 0.025)} opacity={0.85} />
      {inner > 0 && <circle cx={x} cy={y} r={r * inner} fill="#dfe9fb" fillOpacity={0.85} stroke="#f4f8ff" strokeWidth={2} />}
      {innerLabel && inner > 0 && (
        <Txt x={x} y={y + r * inner * 0.32} size={Math.max(20, r * inner * 0.8)} color={SLATE_DEEP} halo={false} weight={800}>
          {innerLabel}
        </Txt>
      )}
      {label && labelOpacity > 0.01 && (
        <Txt x={x} y={y + r * 0.13} size={Math.max(22, Math.min(64, r * 0.36))} weight={800} color="#f3f7ff" opacity={labelOpacity}>
          {label}
        </Txt>
      )}
    </g>
  );
}

// ───────────────────────── the two-axis plane ─────────────────────────
/** One plane for chapters 1 and 5: parameters up, horizon (tokens) along. */
export const PLANE = {
  ox: 170,
  oy: 470,
  top: 78,
  right: 1190,
  /** px per thousand tokens */
  perK: 1000 / 60,
};
export const tokenX = (k: number) => PLANE.ox + k * PLANE.perK;
export const GIANT = { x: 400, y: 214, r: 140 };
/** the agent's disc at its true size beside the giant: area 35B against 1,000B */
export const AGENT_R = GIANT.r / Math.sqrt(1000 / 35);
export const AGENT_LOW = 424;

/** The horizon ribbon: an orange band with token notches. `flow` slides its sheen along. */
export function Ribbon({
  uid,
  x0,
  x1,
  y,
  h = 14,
  flow = 0,
  opacity = 1,
  notch = 10 * PLANE.perK,
  lit = 1,
}: {
  uid: string;
  x0: number;
  x1: number;
  y: number;
  h?: number;
  flow?: number;
  opacity?: number;
  notch?: number;
  lit?: number;
}) {
  if (opacity <= 0.003 || x1 - x0 < 1) return null;
  const notches: number[] = [];
  for (let x = x0 + notch; x < x1 - 2; x += notch) notches.push(x);
  const sheenW = 160;
  const span = x1 - x0 + sheenW;
  const sx = x0 - sheenW + (((flow % 1) + 1) % 1) * span;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2 - 6} width={x1 - x0} height={h + 12} rx={(h + 12) / 2} fill={ORANGE} opacity={0.1 * lit} />
      <rect x={x0} y={y - h / 2} width={x1 - x0} height={h} rx={h / 2} fill={`url(#${uid}-ribbon)`} opacity={0.35 + 0.65 * lit} />
      <rect x={Math.max(x0, sx)} y={y - h / 2 + 2} width={Math.max(0, Math.min(sheenW, x1 - Math.max(x0, sx)))} height={h * 0.35} rx={2} fill="#fff" opacity={0.35 * lit} />
      {notches.map((x) => (
        <line key={x} x1={x} x2={x} y1={y - h / 2} y2={y + h / 2} stroke={ORANGE_DEEP} strokeWidth={2} opacity={0.8} />
      ))}
    </g>
  );
}

// ───────────────────────── marks ─────────────────────────
export function Check({ x, y, s = 20, color = WIN, opacity = 1, w = 4 }: { x: number; y: number; s?: number; color?: string; opacity?: number; w?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <path d={`M${x - s * 0.5},${y} L${x - s * 0.12},${y + s * 0.4} L${x + s * 0.55},${y - s * 0.45}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={opacity} />
  );
}
export function Cross({ x, y, s = 18, color = LOSS, opacity = 1, w = 4 }: { x: number; y: number; s?: number; color?: string; opacity?: number; w?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g stroke={color} strokeWidth={w} strokeLinecap="round" opacity={opacity}>
      <line x1={x - s / 2} y1={y - s / 2} x2={x + s / 2} y2={y + s / 2} />
      <line x1={x + s / 2} y1={y - s / 2} x2={x - s / 2} y2={y + s / 2} />
    </g>
  );
}

/** an arrow from a to b, drawn up to `u` of the way */
export function Arrow({ x1, y1, x2, y2, u = 1, color = TEXT, w = 3, opacity = 1, dash, head = 12 }: { x1: number; y1: number; x2: number; y2: number; u?: number; color?: string; w?: number; opacity?: number; dash?: string; head?: number }) {
  if (opacity <= 0.003 || u <= 0.001) return null;
  const ex = lerp(x1, x2, u);
  const ey = lerp(y1, y2, u);
  const a = Math.atan2(y2 - y1, x2 - x1);
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={ex - Math.cos(a) * head * 0.6} y2={ey - Math.sin(a) * head * 0.6} stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} />
      <path d={`M${ex},${ey} L${ex - Math.cos(a - 0.45) * head},${ey - Math.sin(a - 0.45) * head} L${ex - Math.cos(a + 0.45) * head},${ey - Math.sin(a + 0.45) * head} Z`} fill={color} />
    </g>
  );
}

// ───────────────────────── a node of the solution tree ─────────────────────────
export type NodeKind = 'empty' | 'ok' | 'fail' | 'void';

/** A rounded square: hollow with faint code lines before it runs; green with its score, rose with a cross, grey struck through. */
export function TreeNode({
  uid,
  x,
  y,
  s = 64,
  kind,
  score,
  opacity = 1,
  glow = 0,
  scoreSize,
}: {
  uid: string;
  x: number;
  y: number;
  s?: number;
  kind: NodeKind;
  score?: string;
  opacity?: number;
  glow?: number;
  scoreSize?: number;
}) {
  if (opacity <= 0.003 || s <= 1) return null;
  const h = s / 2;
  const rx = s * 0.2;
  const fill = kind === 'ok' ? `url(#${uid}-ok)` : kind === 'fail' ? `url(#${uid}-fail)` : kind === 'void' ? `url(#${uid}-void)` : '#151b28';
  const fs = scoreSize ?? Math.max(20, s * 0.36);
  return (
    <g opacity={opacity}>
      {glow > 0 && <Glow uid={uid} x={x} y={y} r={s * 1.3} color={kind === 'fail' ? LOSS : kind === 'void' ? GREY : WIN} opacity={glow} />}
      <rect x={x - h + 2} y={y - h + 4} width={s} height={s} rx={rx} fill="#000" opacity={0.35} />
      <rect x={x - h} y={y - h} width={s} height={s} rx={rx} fill={fill} stroke={kind === 'empty' ? '#7d8799' : 'rgba(255,255,255,0.55)'} strokeWidth={kind === 'empty' ? 2 : 1.5} strokeDasharray={kind === 'empty' ? '5 4' : undefined} />
      {kind !== 'empty' && <rect x={x - h} y={y - h} width={s} height={s} rx={rx} fill={`url(#${uid}-sheen)`} />}
      {kind === 'empty' &&
        [0.3, 0.48, 0.66].map((f, i) => (
          <line key={i} x1={x - h + s * 0.2} x2={x - h + s * (i === 1 ? 0.7 : 0.55)} y1={y - h + s * f} y2={y - h + s * f} stroke="#7d8799" strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
        ))}
      {kind === 'fail' && <Cross x={x} y={y} s={s * 0.42} color="#fff" w={Math.max(3, s * 0.08)} />}
      {(kind === 'ok' || kind === 'void') && score && (
        <Txt x={x} y={y + fs * 0.36} size={fs} weight={800} color={kind === 'ok' ? '#062615' : '#20252f'} halo={false} font={ui}>
          {score}
        </Txt>
      )}
      {kind === 'void' && <line x1={x - h - 6} y1={y + h * 0.15} x2={x + h + 6} y2={y - h * 0.15} stroke="#e9edf3" strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
}

/** a little tree, for doors and stamps */
export function TreeIcon({ uid, x, y, k = 1, opacity = 1 }: { uid: string; x: number; y: number; k?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  const pts: [number, number, NodeKind][] = [
    [-34, 0, 'ok'],
    [0, -26, 'fail'],
    [0, 22, 'ok'],
    [34, 4, 'ok'],
    [34, 40, 'empty'],
  ];
  const edges: [number, number][] = [
    [0, 1],
    [0, 2],
    [2, 3],
    [2, 4],
  ];
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${k})`}>
      {edges.map(([a, b], i) => (
        <path key={i} d={`M${pts[a][0]},${pts[a][1]} C${(pts[a][0] + pts[b][0]) / 2},${pts[a][1]} ${(pts[a][0] + pts[b][0]) / 2},${pts[b][1]} ${pts[b][0]},${pts[b][1]}`} fill="none" stroke={ORANGE} strokeWidth={3} opacity={0.8} />
      ))}
      {pts.map(([px, py, kind], i) => (
        <TreeNode key={i} uid={uid} x={px} y={py} s={22} kind={kind} />
      ))}
    </g>
  );
}

// ───────────────────────── the scoreboard: Table 9 ─────────────────────────
export interface Row {
  name: string;
  /** Agents-A1 */
  a: number;
  /** strongest trillion-class baseline */
  g: number;
}
/** the eight chapter one shows, in the order the voice names them: four wins, then four losses */
export const EIGHT: Row[] = [
  { name: 'Seal-0', a: 56.4, g: 55.0 },
  { name: 'IFbench', a: 80.6, g: 75.9 },
  { name: 'HiPhO', a: 46.4, g: 43.3 },
  { name: 'FS-O', a: 79.0, g: 78.0 },
  { name: 'MolBench-Bind', a: 56.8, g: 62.2 },
  { name: 'SciCode', a: 44.3, g: 56.1 },
  { name: 'HLE w/ tools', a: 47.6, g: 54.0 },
  { name: 'BrowseComp', a: 75.5, g: 84.4 },
];
/** all sixteen rows of the paper's Table 9, in its order */
export const SIXTEEN: Row[] = [
  { name: 'BrowseComp', a: 75.5, g: 84.4 },
  { name: 'XBench-DS-2510', a: 86.0, g: 90.0 },
  { name: 'Seal-0', a: 56.4, g: 55.0 },
  { name: 'GAIA', a: 96.0, g: 98.1 },
  { name: 'SciCode', a: 44.3, g: 56.1 },
  { name: 'MLE-Bench-Lite', a: 43.9, g: 72.7 },
  { name: 'HLE w/ tools', a: 47.6, g: 54.0 },
  { name: 'HiPhO', a: 46.4, g: 43.3 },
  { name: 'FS-O', a: 79.0, g: 78.0 },
  { name: 'FS-R', a: 40.0, g: 26.7 },
  { name: 'IFbench', a: 80.6, g: 75.9 },
  { name: 'Longbench V2', a: 60.2, g: 64.3 },
  { name: 'τ²-Bench', a: 79.8, g: 82.2 },
  { name: 'VitaBench', a: 38.8, g: 49.0 },
  { name: 'MatTools', a: 47.1, g: 68.8 },
  { name: 'MolBench-Bind', a: 56.8, g: 62.2 },
];
export const fmt1 = (v: number) => v.toFixed(1);

/** One pair of bars on a 0–100 scale: orange Agents-A1 above, slate-blue giant below. `grow` draws them out from zero. */
export function BarPair({
  uid,
  x0,
  y,
  perUnit,
  row,
  h = 17,
  gap = 3,
  grow = 1,
  opacity = 1,
}: {
  uid: string;
  x0: number;
  y: number;
  perUnit: number;
  row: Row;
  h?: number;
  gap?: number;
  grow?: number;
  opacity?: number;
}) {
  if (opacity <= 0.003 || grow <= 0.001) return null;
  const wa = row.a * perUnit * grow;
  const wg = row.g * perUnit * grow;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h - gap / 2} width={wa} height={h} rx={Math.min(5, h / 2)} fill={`url(#${uid}-barA)`} />
      <rect x={x0} y={y + gap / 2} width={wg} height={h} rx={Math.min(5, h / 2)} fill={`url(#${uid}-barG)`} />
    </g>
  );
}

/** the agent's orange swatch and the giant's slate swatch with their names, in one line */
export function BarKey({ x, y, opacity = 1, giant = 'strongest >1T baseline', size = 22 }: { x: number; y: number; opacity?: number; giant?: string; size?: number }) {
  if (opacity <= 0.003) return null;
  const aw = size * 8.7;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - size * 0.72} width={size * 0.8} height={size * 0.8} rx={4} fill={ORANGE} />
      <rect x={x + size * 1.3 + aw} y={y - size * 0.72} width={size * 0.8} height={size * 0.8} rx={4} fill={SLATE} />
      <text x={x + size * 1.15} y={y} fontSize={size} fontFamily={ui} fontWeight={600} fill={TEXT} stroke="rgba(6,8,12,0.9)" strokeWidth={3} paintOrder="stroke">
        Agents-A1 (35B)
        <tspan x={x + size * 2.45 + aw}>{giant}</tspan>
      </text>
    </g>
  );
}
