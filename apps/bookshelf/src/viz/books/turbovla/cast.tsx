// Skip the Giant Model: the recurring cast — picture tokens (blue), word tokens (amber),
// state tokens (purple diamonds), action moves (green), the giant model slab (slate), and
// the bench the robot works at (camera images and the arm).
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

export const FONT = colors.font.ui;
export const MONO = colors.font.mono;
export const TEXT = colors.TEXT;

// ── palette: the plan's cast colours, lifted so they hold on a near-black stage ──
export const BLUE = '#5aa6ef'; // picture tokens: what the robot sees
export const BLUE_HI = '#a9d4ff';
export const BLUE_LO = '#16355a';
export const AMBER = '#f2a93b'; // word tokens: what it is told
export const AMBER_HI = '#ffd58f';
export const PURPLE = '#a78bfa'; // state tokens: where the arm is now
export const GREEN = '#3fd39a'; // action moves: what it does; also TurboVLA itself
export const GREEN_HI = '#b5f5d8';
export const SLATE = '#5a6374'; // the giant model, and π0.5
export const SLATE_HI = '#aab4c6';
export const RED = '#fb7185'; // trouble
export const SOFT = '#c9d3e2'; // quiet near-white for secondary labels
export const DIM = '#8da2be';

// ── small maths ──
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
/** progress of t through [a, b], 0..1 */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** item i of n, staggered across one 0..1 progress value */
export const stag = (p: number, i: number, n: number, spread = 3) => clamp(p * (n + spread - 1) / spread - i / spread);
const mixCache = new Map<string, (t: number) => string>();
export const mix = (a: string, b: string, t: number) => {
  const k = a + b;
  let f = mixCache.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixCache.set(k, f);
  }
  return f(clamp(t));
};
/** rough width of a ui-font string */
export const textW = (s: string, size: number) => s.length * size * 0.56;

// ── the bench: one scene, seen by the main and the wrist camera ──
export type View = 'main' | 'wrist';
const inEll = (u: number, v: number, cx: number, cy: number, rx: number, ry: number) =>
  ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
/** brightness 0..1 of the bench as one camera sees it, at (u, v) in 0..1 */
export function benchLight(view: View, u: number, v: number): number {
  if (view === 'main') {
    let b = v < 0.42 ? 0.2 + v * 0.25 : 0.42 + (v - 0.42) * 0.25;
    const plate = inEll(u, v, 0.67, 0.72, 0.19, 0.1);
    if (plate < 1) b = plate > 0.55 ? 0.95 : 0.78;
    const bowl = inEll(u, v, 0.34, 0.6, 0.14, 0.09);
    if (bowl < 1) b = bowl > 0.6 ? 0.62 : 0.08;
    if (u > 0.3 && u < 0.38 && v < 0.5) b = 0.55; // the gripper coming down
    return b;
  }
  let b = 0.45 + v * 0.12;
  const plate = inEll(u, v, 0.92, 0.98, 0.32, 0.2);
  if (plate < 1) b = 0.9;
  const bowl = inEll(u, v, 0.46, 0.5, 0.31, 0.27);
  if (bowl < 1) b = bowl > 0.7 ? 0.66 : bowl > 0.35 ? 0.1 : 0.2;
  if (v < 0.12 && Math.abs(u - 0.46) < 0.22) b = 0.6; // gripper fingers at the top
  return b;
}
/** tile brightness grid, averaged over a few samples per tile */
export function benchTiles(view: View, cols: number, rows: number): number[] {
  const out: number[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      let s = 0;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += benchLight(view, (c + (a + 0.5) / 3) / cols, (r + (b + 0.5) / 3) / rows);
      out.push(s / 9);
    }
  return out;
}
export const pictureInk = (b: number) => mix(BLUE_LO, BLUE_HI, b);

/** A camera frame made of real tiles: the image is its own patch grid. */
export function CamTiles({
  x, y, w, h, view, cols, rows, tiles, gap = 1, radius = 1.5, opacity = 1, frame = true, id,
}: {
  x: number; y: number; w: number; h: number; view: View; cols: number; rows: number; tiles: number[];
  gap?: number; radius?: number; opacity?: number; frame?: boolean; id: string;
}) {
  if (opacity <= 0.001) return null;
  const tw = w / cols;
  const th = h / rows;
  return (
    <g opacity={opacity}>
      {frame && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={8} fill="#0b1626" stroke={BLUE} strokeOpacity={0.7} strokeWidth={2} />}
      {tiles.map((b, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        return (
          <rect key={i} x={x + c * tw + gap / 2} y={y + r * th + gap / 2} width={tw - gap} height={th - gap} rx={radius} fill={pictureInk(b)} />
        );
      })}
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-sheen)`} pointerEvents="none" />
      <defs>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0.14} />
          <stop offset="0.5" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <title>{view} view</title>
    </g>
  );
}

// ── word tokens ──
export const pillW = (s: string, size: number) => textW(s, size) + size * 0.9;
export function WordPill({
  x, y, text, size = 24, opacity = 1, tint = 0, glow = 0, scale = 1,
}: { x: number; y: number; text: string; size?: number; opacity?: number; tint?: number; glow?: number; scale?: number }) {
  if (opacity <= 0.001) return null;
  const w = pillW(text, size);
  const h = size * 1.55;
  const fill = mix('#5a3a0c', '#1d4a7a', tint * 0.75);
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${scale})`}>
      {glow > 0 && <rect x={-w / 2 - 6} y={-h / 2 - 6} width={w + 12} height={h + 12} rx={h / 2 + 6} fill={AMBER} opacity={0.22 * glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={mix(AMBER, BLUE_HI, tint * 0.6)} strokeWidth={2.2} />
      <rect x={-w / 2 + 4} y={-h / 2 + 3} width={w - 8} height={h * 0.38} rx={h * 0.19} fill="#fff" opacity={0.08} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily={FONT} fontSize={size} fontWeight={600} fill={AMBER_HI}>
        {text}
      </text>
    </g>
  );
}

// ── state tokens ──
export function StateDiamond({ x, y, r = 14, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <path d={`M${x},${y - r * 1.5} L${x + r * 1.5},${y} L${x},${y + r * 1.5} L${x - r * 1.5},${y} Z`} fill={PURPLE} opacity={0.18} />
      <path d={`M${x},${y - r} L${x + r},${y} L${x},${y + r} L${x - r},${y} Z`} fill="#4b357e" stroke={PURPLE} strokeWidth={2.4} />
      <path d={`M${x},${y - r * 0.55} L${x + r * 0.55},${y} L${x},${y + r * 0.1} L${x - r * 0.55},${y} Z`} fill="#fff" opacity={0.18} />
    </g>
  );
}

// ── a picture token: one blue rounded square ──
export function PicToken({ x, y, s, b = 0.6, opacity = 1, tint = 0 }: { x: number; y: number; s: number; b?: number; opacity?: number; tint?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.22} fill={mix(pictureInk(b), AMBER, tint * 0.55)} stroke={mix(BLUE, AMBER, tint)} strokeWidth={1.6} />
    </g>
  );
}

// ── action moves: a sketch of a 7-number action over 15 future steps ──
// Smooth made-up trajectories (six arm numbers in −1..1, and a gripper that opens then closes).
// Not from the paper: every place that draws heights says so.
export const ACTIONS: number[][] = Array.from({ length: 15 }, (_, t) => {
  const s = t / 14;
  const arm = [
    0.75 * Math.sin(1.2 + s * 3.1),
    0.55 * Math.cos(0.4 + s * 2.4),
    -0.6 + 1.1 * s * s,
    0.45 * Math.sin(2.6 + s * 4.2),
    0.3 + 0.4 * Math.sin(s * 5.1),
    -0.35 * Math.cos(1.0 + s * 3.6),
  ];
  return [...arm, t < 7 ? -0.9 : 0.9];
});
/** the raw (unbounded) values before the tanh head squashes them */
export const RAW = ACTIONS.map((a) => a.map((v) => Math.atanh(clamp(v, -0.97, 0.97)) * 1.0));

/** One action slot: a rounded green frame holding 7 tiny signed bars. */
export function MiniSlot({ x, y, w, h, vals, fill = 1, opacity = 1, color = GREEN }: {
  x: number; y: number; w: number; h: number; vals: number[]; fill?: number; opacity?: number; color?: string;
}) {
  if (opacity <= 0.001) return null;
  const bw = (w - 4) / 7;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(4, w / 3)} fill="#0c2a20" stroke={color} strokeWidth={1.6} />
      {vals.map((v, i) => {
        const hh = (v * fill * (h - 6)) / 2;
        return <rect key={i} x={x + 2 + i * bw + bw * 0.15} y={y + h / 2 - Math.max(hh, 0)} width={bw * 0.7} height={Math.max(Math.abs(hh), 0.8)} fill={i === 6 ? GREEN_HI : color} />;
      })}
    </g>
  );
}

// ── the giant model: one huge dark slab with thickness ──
export function Slab({
  x, y, w, h, depth = 26, glow = 0, crack = 0, opacity = 1, id, work = 0,
}: { x: number; y: number; w: number; h: number; depth?: number; glow?: number; crack?: number; opacity?: number; id: string; work?: number }) {
  if (opacity <= 0.001) return null;
  const dx = depth;
  const dy = -depth * 0.75;
  // a jagged crack down the middle
  const cx = x + w * 0.5;
  const jag = [
    [cx + 10, y + dy - 2], [cx - 14, y + h * 0.18], [cx + 18, y + h * 0.36], [cx - 8, y + h * 0.55], [cx + 14, y + h * 0.74], [cx - 6, y + h + 2],
  ];
  const jagD = jag.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
  const body = (
    <g>
      {glow > 0 && <rect x={x - 30} y={y - 30} width={w + 60} height={h + 60} rx={40} fill={`url(#${id}-halo)`} opacity={glow} />}
      <path d={`M${x},${y} L${x + dx},${y + dy} L${x + w + dx},${y + dy} L${x + w},${y} Z`} fill="#7a8496" />
      <path d={`M${x + w},${y} L${x + w + dx},${y + dy} L${x + w + dx},${y + h + dy} L${x + w},${y + h} Z`} fill="#2e343f" />
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-face)`} />
      {/* weights: rows of faint marks that flicker while it works */}
      {Array.from({ length: 11 }, (_, r) =>
        Array.from({ length: 9 }, (_, c) => {
          const ph = Math.sin(work * 6 + r * 1.7 + c * 2.3) * 0.5 + 0.5;
          return (
            <rect key={`${r}-${c}`} x={x + 22 + c * ((w - 44) / 9)} y={y + 24 + r * ((h - 48) / 11)} width={(w - 44) / 9 - 8} height={4} rx={2}
              fill={SLATE_HI} opacity={0.08 + 0.22 * ph * glow} />
          );
        }),
      )}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={SLATE_HI} strokeOpacity={0.55} strokeWidth={2} />
      <line x1={x} y1={y} x2={x + w} y2={y} stroke="#dfe6f2" strokeOpacity={0.6} strokeWidth={2} />
    </g>
  );
  const defs = (
    <defs>
      <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#5d6677" />
        <stop offset="1" stopColor="#323844" />
      </linearGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0.55" stopColor={SLATE_HI} stopOpacity={0.25} />
        <stop offset="1" stopColor={SLATE_HI} stopOpacity={0} />
      </radialGradient>
      <clipPath id={`${id}-L`}>
        <path d={`M${x - 40},${y - 80} L${jag[0][0]},${y - 80} ${jagD.replace('M', 'L')} L${x - 40},${y + h + 40} Z`} />
      </clipPath>
      <clipPath id={`${id}-R`}>
        <path d={`M${x + w + 80},${y - 80} L${jag[0][0]},${y - 80} ${jagD.replace('M', 'L')} L${x + w + 80},${y + h + 40} Z`} />
      </clipPath>
    </defs>
  );
  if (crack <= 0) return <g opacity={opacity}>{defs}{body}</g>;
  const fall = crack * crack;
  return (
    <g opacity={opacity}>
      {defs}
      <g transform={`translate(${-40 * crack},${fall * 420}) rotate(${-14 * fall},${cx},${y + h})`}>
        <g clipPath={`url(#${id}-L)`}>{body}</g>
      </g>
      <g transform={`translate(${40 * crack},${fall * 460}) rotate(${12 * fall},${cx},${y + h})`}>
        <g clipPath={`url(#${id}-R)`}>{body}</g>
      </g>
      <path d={jagD} stroke="#fff" strokeOpacity={0.8 * (1 - crack * 3)} strokeWidth={3} fill="none" />
    </g>
  );
}

// ── the compact action decoder: a small green block with thickness ──
export function Decoder({ x, y, w, h, lit = 0, opacity = 1 }: { x: number; y: number; w: number; h: number; lit?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const d = 12;
  return (
    <g opacity={opacity}>
      {lit > 0 && <circle cx={x + w / 2} cy={y + h / 2} r={w * 1.1} fill={GREEN} opacity={0.14 * lit} />}
      <path d={`M${x},${y} L${x + d},${y - d * 0.75} L${x + w + d},${y - d * 0.75} L${x + w},${y} Z`} fill={mix('#2a4a3e', '#5fe0ae', lit)} />
      <path d={`M${x + w},${y} L${x + w + d},${y - d * 0.75} L${x + w + d},${y + h - d * 0.75} L${x + w},${y + h} Z`} fill={mix('#0f211b', '#1d7a56', lit)} />
      <rect x={x} y={y} width={w} height={h} rx={3} fill={mix('#16302a', '#239a6c', lit)} stroke={GREEN} strokeWidth={2.2} strokeOpacity={0.5 + 0.5 * lit} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={x + 10} y={y + 12 + i * ((h - 24) / 3)} width={w - 20} height={(h - 24) / 3 - 6} rx={3} fill={GREEN_HI} opacity={0.08 + 0.3 * lit} />
      ))}
    </g>
  );
}

// ── the robot arm at the bench ──
/** two-link arm: shoulder fixed, gripper tip at (gx, gy) */
export function armJoints(sx: number, sy: number, gx: number, gy: number, l1: number, l2: number) {
  const dx = gx - sx;
  const dy = gy - sy;
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1);
  const a = Math.atan2(dy, dx);
  const cosB = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const b = Math.acos(clamp(cosB, -1, 1));
  const ex = sx + l1 * Math.cos(a + b);
  const ey = sy + l1 * Math.sin(a + b);
  return { ex, ey };
}
export function RobotArm({
  base, gx, gy, grip = 1, opacity = 1, id, bowl = true, plate,
}: {
  base: [number, number]; gx: number; gy: number; grip?: number; opacity?: number; id: string; bowl?: boolean; plate: [number, number];
}) {
  if (opacity <= 0.001) return null;
  const [bx, by] = base;
  const sx = bx;
  const sy = by - 46;
  const wx = gx;
  const wy = gy - 34; // wrist sits above the fingers
  const { ex, ey } = armJoints(sx, sy, wx, wy, 150, 132);
  const link = (x1: number, y1: number, x2: number, y2: number, wdt: number) => (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2a3140" strokeWidth={wdt + 6} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={`url(#${id}-metal)`} strokeWidth={wdt} strokeLinecap="round" />
      <line x1={x1} y1={y1 - wdt * 0.22} x2={x2} y2={y2 - wdt * 0.22} stroke="#fff" strokeOpacity={0.25} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
  const joint = (x: number, y: number, r: number) => (
    <g>
      <circle cx={x} cy={y} r={r} fill="#1e2430" stroke="#c8d2e0" strokeWidth={2.5} />
      <circle cx={x} cy={y} r={r * 0.4} fill="#c8d2e0" />
    </g>
  );
  const open = 14 + 10 * (1 - grip);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e4eaf3" />
          <stop offset="1" stopColor="#8c97a8" />
        </linearGradient>
      </defs>
      {/* the table and the plate */}
      <ellipse cx={plate[0]} cy={plate[1]} rx={62} ry={16} fill="#d7dde6" />
      <ellipse cx={plate[0]} cy={plate[1] - 2} rx={44} ry={10} fill="#eef2f7" />
      {/* base */}
      <path d={`M${bx - 44},${by} L${bx + 44},${by} L${bx + 30},${by - 30} L${bx - 30},${by - 30} Z`} fill="#3a4354" stroke="#8c97a8" strokeWidth={2} />
      {link(sx, sy, ex, ey, 22)}
      {link(ex, ey, wx, wy, 18)}
      {joint(sx, sy, 15)}
      {joint(ex, ey, 13)}
      {joint(wx, wy, 10)}
      {/* fingers */}
      <path d={`M${wx - open},${wy + 6} L${wx - open},${gy} M${wx + open},${wy + 6} L${wx + open},${gy}`} stroke="#c8d2e0" strokeWidth={6} strokeLinecap="round" />
      <line x1={wx - open} y1={wy + 6} x2={wx + open} y2={wy + 6} stroke="#c8d2e0" strokeWidth={6} strokeLinecap="round" />
      {bowl && (
        <g>
          <path d={`M${gx - 30},${gy - 4} Q${gx - 28},${gy + 26} ${gx},${gy + 28} Q${gx + 28},${gy + 26} ${gx + 30},${gy - 4} Z`} fill="#1a1d24" stroke="#77808f" strokeWidth={2} />
          <ellipse cx={gx} cy={gy - 4} rx={30} ry={7} fill="#2c313b" stroke="#9aa4b4" strokeWidth={2} />
        </g>
      )}
    </g>
  );
}

/** A label: one or two words beside a thing. */
export function Label({
  x, y, text, size = 26, color = SOFT, anchor = 'middle', opacity = 1, weight = 600, italic = false, family = FONT,
}: {
  x: number; y: number; text: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; opacity?: number; weight?: number; italic?: boolean; family?: string;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily={family} fontSize={size} fontWeight={weight} fontStyle={italic ? 'italic' : 'normal'} fill={color} opacity={opacity}>
      {text}
    </text>
  );
}

/** The bench as a smooth photo (blue monochrome), the same geometry as benchLight. */
export function BenchPhoto({ x, y, w, h, view, opacity = 1, id }: { x: number; y: number; w: number; h: number; view: View; opacity?: number; id: string }) {
  if (opacity <= 0.001) return null;
  const P = (u: number) => x + u * w;
  const Q = (v: number) => y + v * h;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pictureInk(view === 'main' ? 0.2 : 0.45)} />
          <stop offset={view === 'main' ? 0.42 : 1} stopColor={pictureInk(view === 'main' ? 0.3 : 0.57)} />
          {view === 'main' && <stop offset="0.42" stopColor={pictureInk(0.42)} />}
          {view === 'main' && <stop offset="1" stopColor={pictureInk(0.56)} />}
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-bg)`} />
        {view === 'main' ? (
          <g>
            <ellipse cx={P(0.67)} cy={Q(0.72)} rx={0.19 * w} ry={0.1 * h} fill={pictureInk(0.78)} />
            <ellipse cx={P(0.67)} cy={Q(0.72)} rx={0.19 * w * 0.67} ry={0.1 * h * 0.67} fill={pictureInk(0.95)} />
            <ellipse cx={P(0.34)} cy={Q(0.6)} rx={0.14 * w} ry={0.09 * h} fill={pictureInk(0.62)} />
            <ellipse cx={P(0.34)} cy={Q(0.6)} rx={0.14 * w * 0.77} ry={0.09 * h * 0.77} fill={pictureInk(0.08)} />
            <rect x={P(0.3)} y={y} width={0.08 * w} height={0.5 * h} fill={pictureInk(0.55)} />
          </g>
        ) : (
          <g>
            <ellipse cx={P(0.92)} cy={Q(0.98)} rx={0.32 * w} ry={0.2 * h} fill={pictureInk(0.9)} />
            <ellipse cx={P(0.46)} cy={Q(0.5)} rx={0.31 * w} ry={0.27 * h} fill={pictureInk(0.66)} />
            <ellipse cx={P(0.46)} cy={Q(0.5)} rx={0.31 * w * 0.84} ry={0.27 * h * 0.84} fill={pictureInk(0.1)} />
            <ellipse cx={P(0.46)} cy={Q(0.5)} rx={0.31 * w * 0.59} ry={0.27 * h * 0.59} fill={pictureInk(0.2)} />
            <rect x={P(0.24)} y={y} width={0.44 * w} height={0.12 * h} fill={pictureInk(0.6)} />
          </g>
        )}
      </g>
    </g>
  );
}
