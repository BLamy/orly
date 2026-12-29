// The Procedural Anchor: the recurring cast. One agent run is a ribbon of short rounded segments (blue action, pale
// observation, amber retry loop) ending in a round verifier stamp; a skill is a tall procedure card with a red header
// and four rows; the candidate pool is a cloud of shaded skill dots with one gold-ringed right skill; the agent is a
// small white pointer that lights what it opens.
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const INK = '#eef2f7';
export const DIM = '#b4bfcf';
export const CARD = '#d6202b'; // the procedure card
export const CARD_HI = '#ff5a61'; // the card's red, for thin strokes and text on the dark
export const GREEN = '#34d399'; // passes, fits
export const FAIL = '#ff7a59'; // failure, warning (amber-red)
export const AMBER = '#fbbf24'; // retry
export const ACTION = '#5b9dff';
export const OBS = '#aab4c4';
export const GOLD = '#e0a526';
export const AGENT = '#f2f4f8';
export const WM = '#9fb3cf'; // Workflow Memory, the plain strip
export const RAW = '#7d8798'; // raw runs
export const BGC = colors.BG;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => {
  const c = clamp(u);
  return c * c * (3 - 2 * c);
};
/** Item i of n driven by one channel p in 0..1. */
export const stag = (p: number, i: number, n: number, w = 0.35) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
/** Rough width of UI text. */
export const tw = (text: string, size: number) => text.length * size * 0.54;

// ───────────────────────── gradients ─────────────────────────
/** Shared gradients; `id` must be unique to the book and chapter. */
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-cardbody`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#222b3f" />
        <stop offset="1" stopColor="#121826" />
      </linearGradient>
      <linearGradient id={`${id}-cardhead`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ec3a43" />
        <stop offset="1" stopColor="#b0141d" />
      </linearGradient>
      <radialGradient id={`${id}-dot`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#c3cde0" />
        <stop offset="0.45" stopColor="#6f7d9b" />
        <stop offset="1" stopColor="#2c3449" />
      </radialGradient>
      <radialGradient id={`${id}-dotlit`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.5" stopColor="#d9e2f2" />
        <stop offset="1" stopColor="#7d8bab" />
      </radialGradient>
      <radialGradient id={`${id}-gold`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ffe9a8" />
        <stop offset="0.5" stopColor="#c8901c" />
        <stop offset="1" stopColor="#6b4a0c" />
      </radialGradient>
      <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

// ───────────────────────── basics ─────────────────────────
/** A soft glow from layered translucent circles. */
export function Glow({ x, y, r, color, o = 1 }: { x: number; y: number; r: number; color: string; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.07} />
      <circle cx={x} cy={y} r={r * 0.72} fill={color} opacity={0.09} />
      <circle cx={x} cy={y} r={r * 0.48} fill={color} opacity={0.12} />
    </g>
  );
}

/** Text with a dark halo so it holds on any backdrop. */
export function Label({
  x,
  y,
  text,
  size = 28,
  color = INK,
  anchor = 'start',
  o = 1,
  weight = 600,
  family = UI,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  o?: number;
  weight?: number;
  family?: string;
}) {
  if (o <= 0.01 || !text) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fontSize={size}
      fontFamily={family}
      fontWeight={weight}
      textAnchor={anchor}
      opacity={o}
      style={{ stroke: BGC, strokeWidth: Math.max(3, size * 0.16), paintOrder: 'stroke', strokeLinejoin: 'round' }}
    >
      {text}
    </text>
  );
}

/** A round verifier stamp: a green check, a red cross, or a grey question mark. */
export function Stamp({
  x,
  y,
  r,
  kind,
  o = 1,
  s = 1,
  lit = 0,
}: {
  x: number;
  y: number;
  r: number;
  kind: 'pass' | 'fail' | 'unknown';
  o?: number;
  s?: number;
  lit?: number;
}) {
  if (o <= 0.01 || s <= 0.01) return null;
  const c = kind === 'pass' ? GREEN : kind === 'fail' ? FAIL : '#8b95a7';
  const R = r * s;
  return (
    <g opacity={o}>
      <Glow x={x} y={y} r={R * (2.2 + lit)} color={c} o={0.8} />
      <circle cx={x} cy={y} r={R} fill="#0f1522" stroke={c} strokeWidth={R * 0.13} />
      <circle cx={x} cy={y} r={R * 0.78} fill={c} opacity={0.16} />
      {kind === 'pass' && (
        <path
          d={`M${x - R * 0.42},${y + R * 0.02} L${x - R * 0.1},${y + R * 0.34} L${x + R * 0.46},${y - R * 0.32}`}
          fill="none"
          stroke={c}
          strokeWidth={R * 0.17}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {kind === 'fail' && (
        <path
          d={`M${x - R * 0.34},${y - R * 0.34} L${x + R * 0.34},${y + R * 0.34} M${x + R * 0.34},${y - R * 0.34} L${x - R * 0.34},${y + R * 0.34}`}
          stroke={c}
          strokeWidth={R * 0.17}
          strokeLinecap="round"
        />
      )}
      {kind === 'unknown' && (
        <text x={x} y={y + R * 0.36} textAnchor="middle" fontSize={R * 1.05} fontWeight={700} fontFamily={UI} fill={c}>
          ?
        </text>
      )}
    </g>
  );
}

/** One shaded ribbon segment: a thick rounded stroke with a darker rim and a highlight. */
export function Capsule({
  x1,
  y1,
  x2,
  y2,
  w,
  color,
  o = 1,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
  color: string;
  o?: number;
}) {
  if (o <= 0.01) return null;
  const d = `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`;
  const hi = `M${x1.toFixed(1)},${(y1 - w * 0.18).toFixed(1)} L${x2.toFixed(1)},${(y2 - w * 0.18).toFixed(1)}`;
  return (
    <g opacity={o}>
      <path d={d} stroke={mix(color, '#05070d', 0.55)} strokeWidth={w + 3} strokeLinecap="round" />
      <path d={d} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={hi} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={w * 0.22} strokeLinecap="round" />
    </g>
  );
}

/** A ribbon segment or step block: a shaded rounded bar centred at (cx, cy), `len` long plus round ends of `th`. */
export function Seg({
  cx,
  cy,
  len,
  th,
  ang = 0,
  color,
  o = 1,
  rx,
  glow = 0,
}: {
  cx: number;
  cy: number;
  len: number;
  th: number;
  ang?: number;
  color: string;
  o?: number;
  rx?: number;
  glow?: number;
}) {
  if (o <= 0.01) return null;
  const w = Math.max(0, len) + th;
  const r = Math.min(rx ?? th / 2, th / 2, w / 2);
  const hiH = Math.max(1.5, Math.min(th * 0.16, 7));
  return (
    <g transform={`translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${ang.toFixed(2)})`} opacity={o}>
      {glow > 0.01 && <rect x={-w / 2 - 7} y={-th / 2 - 7} width={w + 14} height={th + 14} rx={r + 7} fill={color} opacity={0.2 * glow} />}
      <rect x={-w / 2 - 1.5} y={-th / 2 - 1.5} width={w + 3} height={th + 3} rx={r + 1.5} fill={mix(color, '#05070d', 0.6)} />
      <rect x={-w / 2} y={-th / 2} width={w} height={th} rx={r} fill={color} />
      <rect x={-w / 2 + r * 0.7} y={-th / 2 + Math.max(1.5, th * 0.12)} width={Math.max(0, w - r * 1.4)} height={hiH} rx={hiH / 2} fill="#ffffff" opacity={0.32} />
    </g>
  );
}

/** A small padlock; `closed` 0 → 1 drops the shackle. */
export function Padlock({ x, y, s = 1, closed, color, o = 1 }: { x: number; y: number; s?: number; closed: number; color: string; o?: number }) {
  if (o <= 0.01) return null;
  const lift = (1 - clamp(closed)) * 7;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <path d={`M-6,${-2 - lift} L-6,${-9 - lift} A6,6 0 0 1 6,${-9 - lift} L6,${-2 - lift * 0.2}`} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
      <rect x={-10} y={-3} width={20} height={16} rx={3.5} fill={color} />
      <circle cx={0} cy={4.5} r={2.4} fill="#10141f" />
    </g>
  );
}

/** A white rounded pointer: the agent. Tip at (x, y). */
export function Agent({ x, y, s = 1, o = 1, glow = 0 }: { x: number; y: number; s?: number; o?: number; glow?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <Glow x={10} y={16} r={40} color={AGENT} o={0.35 + glow * 0.6} />
      <path
        d="M0,0 L0,38 L10,29 L17,44 L24,41 L17,26 L30,26 Z"
        fill={AGENT}
        stroke="#1a2030"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** A shaded skill dot. `gold` rings it as the right skill; `lit` 0 → 1 lights it as opened. */
export function SkillDot({
  id,
  x,
  y,
  r,
  gold = false,
  lit = 0,
  o = 1,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  gold?: boolean;
  lit?: number;
  o?: number;
}) {
  if (o <= 0.01 || r <= 0.2) return null;
  return (
    <g opacity={o}>
      {gold && <Glow x={x} y={y} r={r * 3} color={GOLD} />}
      {lit > 0.01 && <circle cx={x} cy={y} r={r * (1.6 + lit * 0.4)} fill={AGENT} opacity={0.18 * lit} />}
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-${lit > 0.5 ? 'dotlit' : 'dot'})`} />
      {gold && <circle cx={x} cy={y} r={r + Math.max(2, r * 0.16)} fill="none" stroke={GOLD} strokeWidth={Math.max(2.5, r * 0.22)} />}
      {lit > 0.01 && !gold && <circle cx={x} cy={y} r={r + 2} fill="none" stroke={AGENT} strokeWidth={2} opacity={lit} />}
    </g>
  );
}

// ───────────────────────── brackets ─────────────────────────
/** A horizontal brace from x1 to x2 at y, its tip `d` below (negative for above). */
export function hBrace(x1: number, x2: number, y: number, d: number) {
  const m = (x1 + x2) / 2;
  return `M${x1},${y} Q${x1},${y + d * 0.5} ${x1 + 14},${y + d * 0.5} L${m - 12},${y + d * 0.5} Q${m},${y + d * 0.5} ${m},${y + d} Q${m},${y + d * 0.5} ${m + 12},${y + d * 0.5} L${x2 - 14},${y + d * 0.5} Q${x2},${y + d * 0.5} ${x2},${y}`;
}

// ───────────────────────── the procedure card ─────────────────────────
export const CARD_W = 350;
export const CARD_H = 380;
const HEAD = 64;

export interface CardRow {
  label: string;
  /** 0 → 1 slides the row in */
  u: number;
  icon: 'steps' | 'pre' | 'fail' | 'verify' | 'order' | 'warn';
  color?: string;
  /** 0 → 1 lights the row */
  hot?: number;
}

export const SKILL_ROWS = (u: number[]): CardRow[] => [
  { label: 'Steps', u: u[0] ?? 0, icon: 'steps' },
  { label: 'Preconditions', u: u[1] ?? 0, icon: 'pre' },
  { label: 'If a failure happens', u: u[2] ?? 0, icon: 'fail' },
  { label: 'Verify', u: u[3] ?? 0, icon: 'verify' },
];

function RowIcon({ kind, color }: { kind: CardRow['icon']; color: string }) {
  const sw = { stroke: color, strokeWidth: 3, strokeLinecap: 'round' as const, fill: 'none' };
  switch (kind) {
    case 'steps':
    case 'order':
      return (
        <g>
          <circle cx={-6} cy={-8} r={3} fill={color} />
          <circle cx={-6} cy={0} r={3} fill={color} />
          <circle cx={-6} cy={8} r={3} fill={color} />
          <path d="M2,-8 L10,-8 M2,0 L10,0 M2,8 L10,8" {...sw} />
        </g>
      );
    case 'pre':
      return (
        <g>
          <rect x={-9} y={-9} width={18} height={18} rx={4} {...sw} />
          <path d="M-4,0 L-1,4 L5,-4" {...sw} />
        </g>
      );
    case 'fail':
      return <path d="M7,-7 A9,9 0 1 0 9,3 M9,-9 L8,-2 L1,-4" {...sw} />;
    case 'verify':
      return (
        <g>
          <circle cx={0} cy={0} r={10} {...sw} />
          <path d="M-5,0 L-1,4 L5,-4" {...sw} />
        </g>
      );
    case 'warn':
      return (
        <g>
          <path d="M0,-10 L10,8 L-10,8 Z" {...sw} strokeLinejoin="round" />
          <path d="M0,-3 L0,2" {...sw} />
          <circle cx={0} cy={5.5} r={1.4} fill={color} />
        </g>
      );
  }
}

/** The tall procedure card, drawn at (x, y) top-left and scaled by s. */
export function ProcedureCard({
  id,
  x,
  y,
  s = 1,
  w = CARD_W,
  h = CARD_H,
  o = 1,
  title,
  rows = [],
  tags = 0,
  hidden = 0,
  crack = 0,
  glow = 0,
  rowSize = 25,
  titleSize = 30,
  rowTextO = 1,
  slots = 4,
}: {
  id: string;
  x: number;
  y: number;
  s?: number;
  w?: number;
  h?: number;
  o?: number;
  title: string;
  rows?: CardRow[];
  tags?: number;
  hidden?: number;
  crack?: number;
  glow?: number;
  rowSize?: number;
  titleSize?: number;
  /** fades the row names, for a card drawn too small to read them */
  rowTextO?: number;
  /** how many rows the body is divided into */
  slots?: number;
}) {
  if (o <= 0.01 || s <= 0.01) return null;
  const rowH = (h - HEAD - 16) / Math.max(slots, rows.length);
  const crackPts = [
    [w * 0.62, 0],
    [w * 0.5, h * 0.2],
    [w * 0.64, h * 0.36],
    [w * 0.44, h * 0.55],
    [w * 0.58, h * 0.72],
    [w * 0.4, h],
  ];
  const crackLen = crackPts.length - 1;
  const ck = clamp(crack) * crackLen;
  let crackD = '';
  for (let i = 0; i < crackPts.length; i++) {
    const [px, py] = crackPts[i];
    if (i === 0) crackD = `M${px},${py}`;
    else if (i <= ck) crackD += ` L${px},${py}`;
    else {
      const f = ck - (i - 1);
      if (f > 0) {
        const [qx, qy] = crackPts[i - 1];
        crackD += ` L${lerp(qx, px, f)},${lerp(qy, py, f)}`;
      }
      break;
    }
  }
  const tagC1 = mix(GREEN, '#7b8597', hidden);
  const tagC2 = mix(FAIL, '#7b8597', hidden);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      {glow > 0.01 && <rect x={-14} y={-14} width={w + 28} height={h + 28} rx={30} fill={CARD} opacity={0.12 * glow} />}
      <rect x={6} y={10} width={w} height={h} rx={20} fill="#000" opacity={0.35} />
      <rect x={0} y={0} width={w} height={h} rx={20} fill={`url(#${id}-cardbody)`} stroke="#ffffff" strokeOpacity={0.16} strokeWidth={2} />
      <path d={`M0,${HEAD} L0,20 A20,20 0 0 1 20,0 L${w - 20},0 A20,20 0 0 1 ${w},20 L${w},${HEAD} Z`} fill={`url(#${id}-cardhead)`} />
      <path d={`M14,2.5 L${w - 14},2.5`} stroke="#ffffff" strokeOpacity={0.4} strokeWidth={2} strokeLinecap="round" />
      <text x={22} y={HEAD / 2 + titleSize * 0.36} fill="#ffffff" fontSize={titleSize} fontWeight={700} fontFamily={UI}>
        {title}
      </text>
      {tags > 0.01 && (
        <g opacity={tags}>
          {[0, 1].map((k) => {
            const cx = w - 70 + k * 40;
            const c = k === 0 ? tagC1 : tagC2;
            return (
              <g key={k}>
                <circle cx={cx} cy={HEAD / 2} r={15} fill="#10151f" stroke={c} strokeWidth={3} />
                {hidden < 0.5 ? (
                  k === 0 ? (
                    <path d={`M${cx - 6},${HEAD / 2} L${cx - 1.5},${HEAD / 2 + 5} L${cx + 7},${HEAD / 2 - 5}`} stroke={c} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={1 - hidden * 2} />
                  ) : (
                    <path d={`M${cx - 5},${HEAD / 2 - 5} L${cx + 5},${HEAD / 2 + 5} M${cx + 5},${HEAD / 2 - 5} L${cx - 5},${HEAD / 2 + 5}`} stroke={c} strokeWidth={3.2} strokeLinecap="round" opacity={1 - hidden * 2} />
                  )
                ) : (
                  <text x={cx} y={HEAD / 2 + 8.5} textAnchor="middle" fontSize={25} fontWeight={800} fontFamily={UI} fill={c} opacity={(hidden - 0.5) * 2}>
                    ?
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}
      {rows.map((r, i) => {
        if (r.u <= 0.01) return null;
        const y0 = HEAD + 8 + i * rowH;
        const c = r.color ?? INK;
        const hot = r.hot ?? 0;
        return (
          <g key={i} transform={`translate(${(1 - smooth(r.u)) * -26},0)`} opacity={smooth(r.u)}>
            {hot > 0.01 && <rect x={10} y={y0 + 4} width={w - 20} height={rowH - 8} rx={12} fill={c} opacity={0.14 * hot} />}
            <g transform={`translate(34,${y0 + rowSize * 0.95})`}>
              <RowIcon kind={r.icon} color={c} />
            </g>
            {rowTextO > 0.01 && r.label && (
              <text x={58} y={y0 + rowSize * 1.3} fill={c} fontSize={rowSize} fontWeight={650} fontFamily={UI} opacity={rowTextO}>
                {r.label}
              </text>
            )}
            <rect x={58} y={y0 + rowSize * 1.3 + 14} width={(w - 90) * 0.92} height={5} rx={2.5} fill={c} opacity={0.22} />
            <rect x={58} y={y0 + rowSize * 1.3 + 26} width={(w - 90) * (0.5 + 0.13 * (i % 3))} height={5} rx={2.5} fill={c} opacity={0.22} />
          </g>
        );
      })}
      {crack > 0.01 && (
        <g>
          <path d={crackD} fill="none" stroke="#05070d" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
          <path d={crackD} fill="none" stroke={FAIL} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the candidate pool ─────────────────────────
/** Deterministic positions for up to n dots in a disc of radius R (dot 0 is the gold one, near the middle). */
export function poolDisc(n: number, R: number, seed = 7): { x: number; y: number }[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const k = i + 0.5;
    const r = R * Math.sqrt(k / n);
    const th = k * golden;
    pts.push({ x: r * Math.cos(th) + (rnd() - 0.5) * R * 0.05, y: r * Math.sin(th) + (rnd() - 0.5) * R * 0.05 });
  }
  return pts;
}
