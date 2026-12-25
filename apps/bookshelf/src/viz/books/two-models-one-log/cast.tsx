// Two Models, One Log: the recurring cast — the strip of turn cards (cream edges, height = how heavy the job is),
// the cloud model (a tall tower of pale-blue glass plates, high right), the laptop model (a small amber glass cube,
// low left), the glass panes, and the cream thread that frays where a handoff loses something.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

export const CREAM = '#efe6cf';
export const BLUE = '#6fb8ff';
export const BLUE_HI = '#cfe7ff';
export const AMBER = '#f5b942';
export const AMBER_HI = '#ffe2a3';
export const PANE = '#9fd0ff';
export const ROSE = '#fb7185';
export const COPPER = '#e0965a';
export const INK = '#f3efe6';
export const DIM = '#8f98a8';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Item i of n, driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.35) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
export const pathD = (pts: Pt[]) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') : '';

/** Points on a quadratic curve from a to b that bows by `bow` (positive = up/left of travel). */
export function curvePts(a: Pt, b: Pt, bow: number, n = 40): Pt[] {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const c: Pt = [mx + (dy / len) * bow, my - (dx / len) * bow];
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}
/** Point at fraction f along a polyline (by index, good enough for evenly sampled curves). */
export function along(pts: Pt[], f: number): Pt {
  const x = clamp(f) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(x));
  const u = x - i;
  return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)];
}
export const cut = (pts: Pt[], f: number) => {
  const n = Math.max(1, Math.round(clamp(f) * (pts.length - 1)));
  return f <= 0 ? [] : [...pts.slice(0, n), along(pts, f)];
};

// ───────────────────────── text ─────────────────────────

export function Label({
  x,
  y,
  text,
  size = 30,
  color = INK,
  op = 1,
  anchor = 'middle',
  weight = 600,
  font = FONT,
  spacing = 0,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  op?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  font?: string;
  spacing?: number;
}) {
  if (op <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={op}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={font}
      letterSpacing={spacing}
      dominantBaseline="middle"
    >
      {text}
    </text>
  );
}

/** Never a negative size: SVG rejects it. */
export const pos = (v: number) => (v > 0 ? v : 0);

/** The small, honest tag on example data: "an example". */
export const Example = ({ x, y, op = 1, anchor = 'middle', size = 20 }: { x: number; y: number; op?: number; anchor?: 'start' | 'middle' | 'end'; size?: number }) => (
  <Label x={x} y={y} text="an example" size={size} color="#aab3c2" weight={500} op={op} anchor={anchor} spacing={0.5} />
);

/**
 * The colour key, the same in every chapter: a blue chip "cloud model" and an amber chip "laptop model", side by side
 * from (x, y) (the chips' left edge and vertical centre). `size` is the text size in the units it is drawn in.
 */
export function Chips({ x, y, op = 1, size = 20 }: { x: number; y: number; op?: number; size?: number }) {
  if (op <= 0.01) return null;
  const h = size * 1.6;
  const chip = (cx: number, text: string, color: string, hi: string) => {
    const w = text.length * size * 0.56 + size * 1.9;
    return {
      w,
      el: (
        <g key={text}>
          <rect x={cx} y={y - h / 2} width={w} height={h} rx={h / 2} fill={color} fillOpacity={0.16} stroke={color} strokeOpacity={0.85} strokeWidth={1.4} />
          <circle cx={cx + size * 0.8} cy={y} r={size * 0.28} fill={color} />
          <text x={cx + size * 1.35} y={y} fontSize={size} fill={hi} fontWeight={600} fontFamily={FONT} dominantBaseline="middle">
            {text}
          </text>
        </g>
      ),
    };
  };
  const a = chip(x, 'cloud model', BLUE, BLUE_HI);
  const b = chip(x + a.w + size * 0.6, 'laptop model', AMBER, AMBER_HI);
  return (
    <g opacity={op}>
      {a.el}
      {b.el}
    </g>
  );
}

// ───────────────────────── glow ─────────────────────────

/** A cheap soft glow: layered translucent circles. */
export function Glow({ x, y, r, color, op = 1 }: { x: number; y: number; r: number; color: string; op?: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      {[1, 0.72, 0.5, 0.32].map((f, i) => (
        <circle key={i} cx={x} cy={y} r={r * f} fill={color} opacity={0.07 + i * 0.03} />
      ))}
    </g>
  );
}

// ───────────────────────── the cloud model ─────────────────────────

/** Gradients the tower and cube need; put once in each chapter's <defs> with that chapter's id. */
export function CastDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-plate`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={BLUE} stopOpacity={0.18} />
        <stop offset="0.45" stopColor={BLUE_HI} stopOpacity={0.42} />
        <stop offset="1" stopColor={BLUE} stopOpacity={0.12} />
      </linearGradient>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.16} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0.02} />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.14} />
        <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.04} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0.08} />
      </linearGradient>
    </>
  );
}

/**
 * A tall slim tower of stacked glass plates. (x, top) is the top centre; `rise` 0..1 builds it from the bottom;
 * `busy` lights a plate climbing the stack (pass a slowly increasing number); `swap` 0..1 lifts the top plate off and
 * drops a new, brighter one in its place (a new model).
 */
export function Tower({
  id,
  x,
  top,
  h = 250,
  w = 92,
  rise = 1,
  op = 1,
  busy = 0,
  glow = 0.6,
  swap = 0,
}: {
  id: string;
  x: number;
  top: number;
  h?: number;
  w?: number;
  rise?: number;
  op?: number;
  busy?: number;
  glow?: number;
  swap?: number;
}) {
  if (op <= 0.01 || rise <= 0) return null;
  const x0 = x;
  const n = 11;
  const pitch = h / n;
  const d = w * 0.22; // depth of the top face
  const plates: ReactNode[] = [];
  const lit = ((busy % 1) + 1) % 1;
  const sw = clamp(swap);
  const versions = (i: number): { dx: number; dy: number; op: number; hot: number; key: string }[] =>
    i < n - 1 || sw <= 0
      ? [{ dx: 0, dy: 0, op: 1, hot: 0, key: `${i}` }]
      : [
          { dx: 70 * smooth(clamp(sw / 0.5)), dy: -30 * smooth(clamp(sw / 0.5)), op: 1 - clamp(sw / 0.45), hot: 0, key: `${i}old` },
          { dx: 0, dy: -56 * (1 - smooth(clamp((sw - 0.35) / 0.65))), op: clamp((sw - 0.35) / 0.35), hot: 1, key: `${i}new` },
        ];
  for (let i = 0; i < n; i++) {
    const shown0 = clamp(rise * (n + 2) - i, 0, 1);
    if (shown0 <= 0) continue;
    for (const ver of versions(i)) {
    const shown = shown0 * ver.op;
    if (shown <= 0.01) continue;
    const yb = top + h - i * pitch; // bottom of plate i (0 = lowest)
    const y = yb - pitch * 0.62 - (1 - shown0) * 18 + ver.dy;
    const x = x0 + ver.dx;
    const t = pitch * 0.62;
    const hot = Math.max(ver.hot, 1 - Math.abs(lit * n - i) / 1.4);
    plates.push(
      <g key={ver.key} opacity={shown}>
        <path
          d={`M${x - w / 2},${y} L${x},${y - d / 2} L${x + w / 2},${y} L${x},${y + d / 2} Z`}
          fill={BLUE_HI}
          opacity={0.16 + hot * 0.4}
        />
        <path
          d={`M${x - w / 2},${y} L${x},${y + d / 2} L${x + w / 2},${y} L${x + w / 2},${y + t} L${x},${y + t + d / 2} L${x - w / 2},${y + t} Z`}
          fill={`url(#${id}-plate)`}
          stroke={BLUE_HI}
          strokeOpacity={0.55 + hot * 0.4}
          strokeWidth={1.1}
        />
        <path d={`M${x - w / 2},${y} L${x},${y - d / 2} L${x + w / 2},${y}`} fill="none" stroke={BLUE_HI} strokeOpacity={0.5} strokeWidth={1} />
      </g>,
    );
    }
  }
  return (
    <g opacity={op}>
      <Glow x={x} y={top + h * 0.5} r={h * 0.62} color={BLUE} op={glow * rise} />
      {sw > 0.35 && sw < 1 && <Glow x={x} y={top + pitch * 0.4} r={w * 0.9} color={BLUE_HI} op={Math.sin(Math.PI * clamp((sw - 0.35) / 0.65))} />}
      {plates}
    </g>
  );
}

// ───────────────────────── the laptop model ─────────────────────────

/** A small amber glass cube, centred on (x, y). `wake` 0..1 lights it; `dark` 0..1 puts it out. */
export function Cube({
  x,
  y,
  s = 64,
  wake = 1,
  op = 1,
  dark = 0,
  pulse = 0,
}: {
  x: number;
  y: number;
  s?: number;
  wake?: number;
  op?: number;
  dark?: number;
  pulse?: number;
}) {
  if (op <= 0.01) return null;
  const h = s / 2;
  const q = s * 0.29;
  const lit = clamp(wake) * (1 - clamp(dark));
  const edge = mix('#6b5a3a', AMBER_HI, lit);
  const top = `M${x},${y - h - q} L${x + h},${y - h} L${x},${y - h + q} L${x - h},${y - h} Z`;
  const left = `M${x - h},${y - h} L${x},${y - h + q} L${x},${y + h + q * 0.4} L${x - h},${y + h - q * 0.6} Z`;
  const right = `M${x + h},${y - h} L${x},${y - h + q} L${x},${y + h + q * 0.4} L${x + h},${y + h - q * 0.6} Z`;
  return (
    <g opacity={op}>
      <Glow x={x} y={y} r={s * (1.5 + 0.25 * pulse)} color={AMBER} op={lit} />
      <path d={left} fill={AMBER} opacity={0.12 + 0.3 * lit} />
      <path d={right} fill={AMBER} opacity={0.06 + 0.18 * lit} />
      <path d={top} fill={AMBER_HI} opacity={0.12 + 0.42 * lit} />
      <path d={top} fill="none" stroke={edge} strokeWidth={1.4} />
      <path d={left} fill="none" stroke={edge} strokeWidth={1.4} strokeOpacity={0.9} />
      <path d={right} fill="none" stroke={edge} strokeWidth={1.4} strokeOpacity={0.9} />
      <circle cx={x} cy={y + q * 0.1} r={s * 0.12} fill={AMBER_HI} opacity={0.75 * lit} />
    </g>
  );
}

// ───────────────────────── a turn card ─────────────────────────

/**
 * One turn, standing on a baseline: a rounded card with a thin cream edge, its height = how heavy the job is.
 * The top `cap` px is the request-and-answer; the body below is the work. `tint` colours it (cream, blue, amber).
 */
export function Card({
  id,
  x,
  base,
  w,
  h,
  tint = CREAM,
  op = 1,
  cap = 14,
  capLit = 0,
  foot = 0,
  footLit = 0,
  bodyOp = 1,
  children,
}: {
  id: string;
  x: number;
  base: number;
  w: number;
  h: number;
  tint?: string;
  op?: number;
  cap?: number;
  capLit?: number;
  /** height of the closing cap (the answer) at the bottom; 0 for none */
  foot?: number;
  footLit?: number;
  bodyOp?: number;
  children?: ReactNode;
}) {
  if (op <= 0.01 || h <= 0.5) return null;
  const y = base - h;
  const c = Math.min(cap, h);
  const f = Math.min(foot, pos(h - c));
  return (
    <g opacity={op}>
      <g opacity={bodyOp}>
        <rect x={x + 7} y={y - 6} width={w} height={h} rx={8} fill={tint} opacity={0.1} stroke={CREAM} strokeOpacity={0.22} strokeWidth={1} />
        <rect x={x} y={y} width={w} height={h} rx={8} fill="#05070c" opacity={0.55} />
        <rect x={x} y={y} width={w} height={h} rx={8} fill={tint} opacity={0.2} />
        <rect x={x + 4} y={y + c + 5} width={3} height={Math.max(0, h - c - 12)} rx={1.5} fill="#ffffff" opacity={0.16} />
        <rect x={x} y={y} width={w} height={h} rx={8} fill={`url(#${id}-card)`} />
        <rect x={x + 0.5} y={y + 0.5} width={pos(w - 1)} height={pos(h - 1)} rx={8} fill="none" stroke={CREAM} strokeOpacity={0.75} strokeWidth={1.3} />
        <line x1={x + 6} y1={y + c} x2={x + w - 6} y2={y + c} stroke={CREAM} strokeOpacity={0.4} strokeWidth={1} />
        {f > 0 && <line x1={x + 6} y1={base - f} x2={x + w - 6} y2={base - f} stroke={CREAM} strokeOpacity={0.4} strokeWidth={1} />}
        {children}
      </g>
      <rect x={x + 3} y={y + 3} width={pos(w - 6)} height={pos(c - 5)} rx={4} fill={tint} opacity={0.45 + 0.5 * capLit} />
      {f > 0 && <rect x={x + 3} y={base - f + 2} width={pos(w - 6)} height={pos(f - 5)} rx={4} fill={tint} opacity={0.45 + 0.5 * footLit} />}
      {capLit > 0.01 && <rect x={x - 3} y={y - 3} width={w + 6} height={c + 4} rx={7} fill="none" stroke={INK} strokeWidth={2} opacity={capLit} />}
      {f > 0 && footLit > 0.01 && <rect x={x - 3} y={base - f - 1} width={w + 6} height={f + 4} rx={7} fill="none" stroke={INK} strokeWidth={2} opacity={footLit} />}
    </g>
  );
}

// ───────────────────────── the thread ─────────────────────────

/**
 * A thin cream line along `pts`. `fray` 0..1 unravels its last third into loose fibres with a gap; `wave` makes it
 * waver (pass a running phase); `thin` 0..1 thins it.
 */
export function Thread({
  pts,
  op = 1,
  fray = 0,
  wave = 0,
  waveAmp = 0,
  thin = 0,
  color = CREAM,
  width = 2.4,
  glow = 0,
}: {
  pts: Pt[];
  op?: number;
  fray?: number;
  wave?: number;
  waveAmp?: number;
  thin?: number;
  color?: string;
  width?: number;
  glow?: number;
}) {
  if (op <= 0.01 || pts.length < 2) return null;
  const n = pts.length;
  const normal = (i: number): Pt => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  };
  const shifted = (off: (f: number, i: number) => number) =>
    pts.map((p, i) => {
      const [nx, ny] = normal(i);
      const o = off(i / (n - 1), i);
      return [p[0] + nx * o, p[1] + ny * o] as Pt;
    });
  const wav = (f: number) => waveAmp * Math.sin(f * 18 + wave) * Math.sin(Math.PI * f);
  const fr = clamp(fray);
  const start = 1 - 0.38 * fr; // where the fibres begin
  const main = shifted((f) => wav(f)).filter((_, i) => i / (n - 1) <= (fr > 0 ? start : 1));
  const sw = width * (1 - 0.6 * clamp(thin));
  const fibres: ReactNode[] = [];
  if (fr > 0) {
    [-2, -1, 0, 1, 2].forEach((k, j) => {
      const fib = shifted((f) => {
        const s = clamp((f - start) / (1 - start));
        return wav(f) + k * 9 * fr * s * s + (j % 2 ? 3 : -3) * fr * Math.sin(s * 9 + j);
      }).filter((_, i) => {
        const f = i / (n - 1);
        // a broken stretch in the middle of the fray: something lost
        const s = (f - start) / (1 - start);
        return f >= start && !(s > 0.42 && s < 0.42 + 0.3 * fr && k !== 0);
      });
      fibres.push(<path key={k} d={pathD(fib)} fill="none" stroke={color} strokeWidth={1.1} strokeOpacity={0.85} strokeLinecap="round" />);
    });
  }
  return (
    <g opacity={op}>
      {glow > 0 && <path d={pathD(main)} fill="none" stroke={color} strokeWidth={sw + 9} strokeOpacity={0.16 * glow} strokeLinecap="round" />}
      <path d={pathD(main)} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      {fibres}
    </g>
  );
}

// ───────────────────────── the gate (router) ─────────────────────────

/** A turnstile: a post with three arms that turn with `spin` (radians). */
export function Gate({ x, y, s = 1, op = 1, spin = 0, color = CREAM }: { x: number; y: number; s?: number; op?: number; spin?: number; color?: string }) {
  if (op <= 0.01) return null;
  const arms = [0, 1, 2].map((i) => {
    const a = spin + (i * Math.PI * 2) / 3;
    return (
      <line
        key={i}
        x1={x}
        y1={y - 10 * s}
        x2={x + Math.cos(a) * 26 * s}
        y2={y - 10 * s + Math.sin(a) * 9 * s}
        stroke={color}
        strokeWidth={3 * s}
        strokeLinecap="round"
        opacity={0.55 + 0.45 * Math.max(0, Math.sin(a))}
      />
    );
  });
  return (
    <g opacity={op}>
      <rect x={x - 5 * s} y={y - 22 * s} width={10 * s} height={50 * s} rx={4 * s} fill={color} opacity={0.85} />
      <ellipse cx={x} cy={y - 10 * s} rx={7 * s} ry={4 * s} fill={color} />
      {arms}
    </g>
  );
}

// ───────────────────────── small icons ─────────────────────────

export function DocIcon({ x, y, s = 1, color = CREAM, op = 1 }: { x: number; y: number; s?: number; color?: string; op?: number }) {
  if (op <= 0.01) return null;
  const w = 18 * s;
  const h = 23 * s;
  const f = 6 * s;
  return (
    <g opacity={op}>
      <path
        d={`M${x - w / 2},${y - h / 2} h${w - f} l${f},${f} v${h - f} h${-w} Z`}
        fill={color}
        fillOpacity={0.2}
        stroke={color}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      {[0.45, 0.62, 0.79].map((k) => (
        <line key={k} x1={x - w / 2 + 4 * s} x2={x + w / 2 - 4 * s} y1={y - h / 2 + h * k} y2={y - h / 2 + h * k} stroke={color} strokeWidth={1.1 * s} opacity={0.8} />
      ))}
    </g>
  );
}

/** A small spreadsheet grid; `fill` 0..1 lays its cells in. */
export function Grid({ x, y, w, h, cols = 4, rows = 4, fill = 1, color = CREAM, op = 1 }: { x: number; y: number; w: number; h: number; cols?: number; rows?: number; fill?: number; color?: string; op?: number }) {
  if (op <= 0.01 || fill <= 0) return null;
  const cells: ReactNode[] = [];
  const cw = w / cols;
  const ch = h / rows;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const u = stag(fill, i, rows * cols, 0.3);
      if (u <= 0) continue;
      cells.push(
        <rect key={i} x={x + c * cw + 1.5} y={y + r * ch + 1.5} width={pos(cw - 3)} height={pos(ch - 3)} rx={1.5} fill={color} opacity={u * (r === 0 ? 0.75 : 0.32)} />,
      );
    }
  return <g opacity={op}>{cells}</g>;
}

/** A dial with its own pointer (angle in radians, 0 = straight up). `mark` is an angle drawn as a bright tick. */
export function Dial({ x, y, r, angle, color = CREAM, op = 1, mark, markOp = 0 }: { x: number; y: number; r: number; angle: number; color?: string; op?: number; mark?: number; markOp?: number }) {
  if (op <= 0.01) return null;
  const ticks: ReactNode[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
    ticks.push(
      <line key={i} x1={x + Math.sin(a) * r * 0.78} y1={y - Math.cos(a) * r * 0.78} x2={x + Math.sin(a) * r * 0.92} y2={y - Math.cos(a) * r * 0.92} stroke={color} strokeWidth={1.4} opacity={0.6} />,
    );
  }
  return (
    <g opacity={op}>
      <circle cx={x} cy={y} r={r} fill="#000" fillOpacity={0.35} stroke={color} strokeWidth={1.6} />
      {ticks}
      {mark !== undefined && markOp > 0.01 && (
        <line x1={x + Math.sin(mark) * r * 0.62} y1={y - Math.cos(mark) * r * 0.62} x2={x + Math.sin(mark) * r * 1.12} y2={y - Math.cos(mark) * r * 1.12} stroke={INK} strokeWidth={3.2} strokeLinecap="round" opacity={markOp} />
      )}
      <line x1={x} y1={y} x2={x + Math.sin(angle) * r * 0.74} y2={y - Math.cos(angle) * r * 0.74} stroke={AMBER_HI} strokeWidth={3} strokeLinecap="round" />
      <circle cx={x} cy={y} r={4} fill={AMBER_HI} />
    </g>
  );
}

/** A square bracket along a vertical span, ticks pointing left (side = -1) or right (side = 1). */
export function VBrace({ x, y0, y1, side = 1, color = COPPER, op = 1, grow = 1 }: { x: number; y0: number; y1: number; side?: number; color?: string; op?: number; grow?: number }) {
  if (op <= 0.01 || grow <= 0) return null;
  const m = (y0 + y1) / 2;
  const a = lerp(m, y0, grow);
  const b = lerp(m, y1, grow);
  return (
    <path
      d={`M${x - side * 12},${a} H${x} V${b} H${x - side * 12}`}
      fill="none"
      stroke={color}
      strokeWidth={2.4}
      strokeLinejoin="round"
      opacity={op}
    />
  );
}
