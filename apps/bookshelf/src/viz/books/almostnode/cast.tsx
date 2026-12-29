// almostnode: the recurring cast. The green request envelope, the big browser tab, the amber doorman gate with its
// port socket, the green bridge map, the blue memory tree (round hubs for directories, square tiles for files), the
// watcher bell, the preview iframe, the message pipe and the four-layer stack, plus the small timing helpers.
import type { ReactNode } from 'react';
import { colors, ease } from '../../core';

// ── palette (look.cast) ─────────────────────────────────────────────────────
export const TEXT = colors.TEXT;
export const INK = '#eef2f7';
export const SOFT = '#c6d0de';
export const DIM = '#9aaac0';
export const NAVY = '#0c1118';
/** the request (and the one accent): green */
export const REQ = '#3a8b3a';
export const REQ_LIT = '#62d062';
export const REQ_DEEP = '#1f5220';
/** the tab */
export const TAB = '#2b2f36';
export const TAB_RIM = '#59616f';
/** the doorman */
export const GATE = '#e0a526';
export const GATE_LIT = '#f7c95a';
/** the memory tree */
export const TREE = '#4a90d9';
export const TREE_LIT = '#8cc0f5';
/** trouble */
export const BAD = '#fb7185';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small maths ────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** eased 0→1 over [at, at+dur] of the chapter clock T */
export const win = (T: number, at: number, dur: number, e: (u: number) => number = ease.enter) =>
  e(clamp01((T - at) / dur));
/** in at `a` (over din), out at `b` (over dout) */
export const span = (T: number, a: number, b: number, din = 0.5, dout = 0.5) =>
  Math.min(win(T, a, din), 1 - win(T, b, dout, ease.move));
/** progress of item i of n while p runs 0→1 */
export const stag = (p: number, i: number, n: number, spread = 1.5) =>
  clamp01((p * (n + spread - 1) - i) / spread);
/** a single soft pulse 0→1→0 starting at `at` */
export const blip = (T: number, at: number, dur = 0.9) => {
  const u = (T - at) / dur;
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u);
};
/** a point along a polyline, u in 0..1 by length */
export function along(pts: [number, number][], u: number): [number, number] {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    total += d;
  }
  let left = clamp01(u) * total;
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const k = seg[i] === 0 ? 0 : clamp01(left / seg[i]);
      return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
    }
    left -= seg[i];
  }
  return pts[pts.length - 1];
}

function hex(c: string): [number, number, number] {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function mix(a: string, b: string, u: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = clamp01(u);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}
export function rgba(c: string, a: number): string {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}
/** rough width of text, for boxes that hug it */
export const monoW = (s: string, size: number) => s.length * size * 0.6;
export const uiW = (s: string, size: number, weight = 600) => s.length * size * (weight >= 700 ? 0.58 : 0.54);

// ── text ───────────────────────────────────────────────────────────────────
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
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      fontWeight={weight}
      textAnchor={anchor}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      opacity={opacity}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

/** "an example": one small, readable note beside made-up values. */
export function Example({ x, y, opacity = 1, children = 'an example', anchor = 'middle' }: {
  x: number;
  y: number;
  opacity?: number;
  children?: ReactNode;
  anchor?: 'start' | 'middle' | 'end';
}) {
  return (
    <Txt x={x} y={y} size={22} color={DIM} weight={500} italic opacity={opacity} anchor={anchor}>
      {children}
    </Txt>
  );
}

/** a red line drawn through something, left to right */
export function Strike({ x1, x2, y, u, color = BAD, width = 5 }: { x1: number; x2: number; y: number; u: number; color?: string; width?: number }) {
  if (u <= 0.01) return null;
  return <line x1={x1} y1={y} x2={lerp(x1, x2, u)} y2={y} stroke={color} strokeWidth={width} strokeLinecap="round" />;
}

export function Check({ x, y, s = 1, u = 1, color = REQ_LIT, opacity = 1 }: { x: number; y: number; s?: number; u?: number; color?: string; opacity?: number }) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const len = 60;
  return (
    <path
      d={`M ${x - 14 * s} ${y} L ${x - 4 * s} ${y + 11 * s} L ${x + 16 * s} ${y - 12 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={6 * Math.sqrt(s)}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len * s}
      strokeDashoffset={len * s * (1 - u)}
      opacity={opacity}
    />
  );
}
export function Cross({ x, y, s = 1, u = 1, color = BAD, opacity = 1 }: { x: number; y: number; s?: number; u?: number; color?: string; opacity?: number }) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  const r = 13 * s;
  return (
    <g stroke={color} strokeWidth={6 * Math.sqrt(s)} strokeLinecap="round" opacity={opacity}>
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** a soft round glow, from layered translucent circles */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={rgba(color, 0.06)} />
      <circle cx={x} cy={y} r={r * 0.7} fill={rgba(color, 0.08)} />
      <circle cx={x} cy={y} r={r * 0.45} fill={rgba(color, 0.12)} />
    </g>
  );
}

/** a rounded label chip: mono code or ui words on a dark pill */
export function Chip({ x, y, text, size = 24, color = INK, rim = TAB_RIM, fill = '#151a22', font = mono, opacity = 1, anchor = 'middle', weight = 600 }: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  rim?: string;
  fill?: string;
  font?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}) {
  if (opacity <= 0.01) return null;
  const w = (font === mono ? monoW(text, size) : uiW(text, size, weight)) + size * 1.3;
  const h = size * 1.75;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2.6} fill={fill} stroke={rim} strokeWidth={2} />
      <Txt x={x0 + w / 2} y={y + 1} size={size} color={color} font={font} weight={weight}>
        {text}
      </Txt>
    </g>
  );
}

// ── shared gradients (ids are per chapter) ─────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-env`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#58b858" />
        <stop offset="0.5" stopColor={REQ} />
        <stop offset="1" stopColor="#276a27" />
      </linearGradient>
      <linearGradient id={`${uid}-tab`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#30353d" />
        <stop offset="1" stopColor="#1c1f25" />
      </linearGradient>
      <linearGradient id={`${uid}-bar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b414b" />
        <stop offset="1" stopColor="#2e333b" />
      </linearGradient>
      <linearGradient id={`${uid}-pillar`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8a5f0c" />
        <stop offset="0.35" stopColor={GATE_LIT} />
        <stop offset="0.7" stopColor={GATE} />
        <stop offset="1" stopColor="#7a540a" />
      </linearGradient>
      <linearGradient id={`${uid}-pillar-dead`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#2c2f35" />
        <stop offset="0.35" stopColor="#5d626b" />
        <stop offset="0.7" stopColor="#474b53" />
        <stop offset="1" stopColor="#26292e" />
      </linearGradient>
      <radialGradient id={`${uid}-hub`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor={TREE_LIT} />
        <stop offset="0.55" stopColor={TREE} />
        <stop offset="1" stopColor="#24548a" />
      </radialGradient>
      <linearGradient id={`${uid}-tile`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5d9fe3" />
        <stop offset="1" stopColor="#2c5e96" />
      </linearGradient>
      <linearGradient id={`${uid}-pipe`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7ee07e" />
        <stop offset="0.45" stopColor={REQ} />
        <stop offset="1" stopColor="#173f17" />
      </linearGradient>
      <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1b222c" />
        <stop offset="1" stopColor="#11161d" />
      </linearGradient>
      <radialGradient id={`${uid}-bell`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#fff1c2" />
        <stop offset="0.5" stopColor={GATE_LIT} />
        <stop offset="1" stopColor="#8a5f0c" />
      </radialGradient>
    </defs>
  );
}

// ── the request ────────────────────────────────────────────────────────────
export const ENV_H = 58;
export const envW = (label: string, size = 22) => Math.max(110, monoW(label, size) + 64);
/** The request: a rounded green envelope with its path written on it. Centered at x, y. */
export function Envelope({ x, y, label, uid, opacity = 1, scale = 1, glow = 0, w, size = 22, tint, rot = 0 }: {
  x: number;
  y: number;
  label: string;
  uid: string;
  opacity?: number;
  scale?: number;
  glow?: number;
  w?: number;
  size?: number;
  /** recolour the body (a stalled or refused request) */
  tint?: string;
  rot?: number;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const W = w ?? envW(label, size);
  const H = ENV_H;
  const fill = tint ?? `url(#${uid}-env)`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
      <Glow x={0} y={0} r={W * 0.62 + glow * 30} color={tint ?? REQ_LIT} opacity={0.5 + glow * 0.8} />
      <rect x={-W / 2} y={-H / 2 + 5} width={W} height={H} rx={14} fill="rgba(0,0,0,0.35)" />
      <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={14} fill={fill} stroke={mix(REQ_LIT, '#ffffff', 0.3)} strokeOpacity={0.55 + glow * 0.45} strokeWidth={2} />
      <path d={`M ${-W / 2 + 10} ${-H / 2 + 4} L 0 ${-H / 2 + 20} L ${W / 2 - 10} ${-H / 2 + 4}`} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={2} />
      <Txt x={0} y={5} size={size} color="#ffffff" font={mono} weight={700}>
        {label}
      </Txt>
    </g>
  );
}

// ── the tab ────────────────────────────────────────────────────────────────
export const BAR_H = 50;
/** One big browser window. `draw` 0..1 traces its outline; `url` sits in the address bar. */
export function Tab({ x, y, w, h, uid, url = '', urlOpacity = 1, draw = 1, opacity = 1, chrome = 1, children }: {
  x: number;
  y: number;
  w: number;
  h: number;
  uid: string;
  url?: ReactNode;
  urlOpacity?: number;
  draw?: number;
  opacity?: number;
  /** 0..1, the address bar and its dots */
  chrome?: number;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const per = 2 * (w + h);
  const body = clamp01((draw - 0.5) / 0.5);
  return (
    <g opacity={opacity}>
      <rect x={x} y={y + 10} width={w} height={h} rx={22} fill="rgba(0,0,0,0.4)" opacity={body} />
      <rect x={x} y={y} width={w} height={h} rx={22} fill={`url(#${uid}-tab)`} opacity={body} />
      <g opacity={body * chrome}>
        <path d={`M ${x} ${y + BAR_H} L ${x} ${y + 22} Q ${x} ${y} ${x + 22} ${y} L ${x + w - 22} ${y} Q ${x + w} ${y} ${x + w} ${y + 22} L ${x + w} ${y + BAR_H} Z`} fill={`url(#${uid}-bar)`} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={x + 28 + i * 24} cy={y + BAR_H / 2} r={7} fill={['#ef6b5e', '#f4bf4f', '#61c554'][i]} opacity={0.85} />
        ))}
        <rect x={x + 112} y={y + 10} width={w - 150} height={BAR_H - 20} rx={15} fill="#1a1d22" stroke="#4a515c" strokeWidth={1.5} />
        <g opacity={urlOpacity}>
          <text x={x + 132} y={y + BAR_H / 2 + 1} fontSize={22} fontFamily={mono} fill={SOFT} dominantBaseline="middle">
            {url}
          </text>
        </g>
      </g>
      {children}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={22}
        fill="none"
        stroke={TAB_RIM}
        strokeWidth={2.5}
        strokeDasharray={per}
        strokeDashoffset={per * (1 - clamp01(draw / 0.6))}
      />
      <path d={`M ${x + 24} ${y + 1.5} L ${x + w - 24} ${y + 1.5}`} stroke="rgba(255,255,255,0.18)" strokeWidth={1.5} opacity={body} />
    </g>
  );
}

// ── the preview iframe ─────────────────────────────────────────────────────
/** A small window: the preview. `paint` 0..1 fills it with a rendered page. */
export function Iframe({ x, y, w, h, paint = 0, opacity = 1, label = 'preview iframe', labelOpacity = 1, accent = REQ_LIT, children }: {
  x: number;
  y: number;
  w: number;
  h: number;
  paint?: number;
  opacity?: number;
  label?: string;
  labelOpacity?: number;
  accent?: string;
  children?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const blocks: { x: number; y: number; w: number; h: number; c: string }[] = [
    { x: 0.08, y: 0.2, w: 0.84, h: 0.14, c: accent },
    { x: 0.08, y: 0.42, w: 0.55, h: 0.07, c: '#d7dee8' },
    { x: 0.08, y: 0.54, w: 0.7, h: 0.07, c: '#8b97a8' },
    { x: 0.08, y: 0.66, w: 0.62, h: 0.07, c: '#8b97a8' },
    { x: 0.08, y: 0.8, w: 0.3, h: 0.1, c: GATE_LIT },
  ];
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#12161c" stroke="#6b7484" strokeWidth={2} />
      <path d={`M ${x} ${y + 30} L ${x} ${y + 14} Q ${x} ${y} ${x + 14} ${y} L ${x + w - 14} ${y} Q ${x + w} ${y} ${x + w} ${y + 14} L ${x + w} ${y + 30} Z`} fill="#2a3039" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 18 + i * 15} cy={y + 15} r={4.5} fill="#77808e" />
      ))}
      {blocks.map((b, i) => {
        const u = clamp01(paint * 6 - i);
        if (u <= 0) return null;
        return <rect key={i} x={x + b.x * w} y={y + 30 + b.y * (h - 30)} width={b.w * w * u} height={b.h * (h - 30)} rx={5} fill={b.c} opacity={0.9} />;
      })}
      {children}
      <Txt x={x + w / 2} y={y + h + 30} size={28} color={INK} opacity={labelOpacity}>
        {label}
      </Txt>
    </g>
  );
}

// ── the doorman ────────────────────────────────────────────────────────────
/** The service worker as a gate: two amber pillars under an arch, a port socket on its right. x is its middle. */
export function Gate({ x, y, h, uid, w = 150, lit = 0, dead = 0, opacity = 1, socket = 1, label, labelOpacity = 1, labelSize = 28 }: {
  x: number;
  y: number;
  h: number;
  uid: string;
  w?: number;
  lit?: number;
  dead?: number;
  opacity?: number;
  socket?: number;
  label?: string;
  labelOpacity?: number;
  labelSize?: number;
}) {
  if (opacity <= 0.01) return null;
  const pw = Math.max(22, w * 0.2);
  const archH = w * 0.42;
  const left = x - w / 2;
  const right = x + w / 2;
  const fill = dead > 0.5 ? `url(#${uid}-pillar-dead)` : `url(#${uid}-pillar)`;
  const rim = mix(GATE_LIT, '#6b7078', dead);
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y + h * 0.45} r={w * 1.1 + lit * 40} color={GATE} opacity={(0.45 + lit * 0.9) * (1 - dead)} />
      <ellipse cx={x} cy={y + h + 6} rx={w * 0.75} ry={10} fill="rgba(0,0,0,0.45)" />
      {/* arch */}
      <path
        d={`M ${left} ${y + archH} A ${w / 2} ${archH} 0 0 1 ${right} ${y + archH} L ${right - pw} ${y + archH} A ${w / 2 - pw} ${archH - pw * 0.8} 0 0 0 ${left + pw} ${y + archH} Z`}
        fill={fill}
        stroke={rim}
        strokeWidth={1.5}
      />
      <rect x={left} y={y + archH} width={pw} height={h - archH} fill={fill} stroke={rim} strokeWidth={1.5} />
      <rect x={right - pw} y={y + archH} width={pw} height={h - archH} fill={fill} stroke={rim} strokeWidth={1.5} />
      <rect x={left - 6} y={y + h - 10} width={pw + 12} height={12} rx={3} fill={mix(GATE, '#3b3f46', dead)} />
      <rect x={right - pw - 6} y={y + h - 10} width={pw + 12} height={12} rx={3} fill={mix(GATE, '#3b3f46', dead)} />
      {/* the light in the doorway */}
      <rect x={left + pw} y={y + archH} width={w - 2 * pw} height={h - archH} fill={rgba(GATE_LIT, (0.05 + lit * 0.22) * (1 - dead))} />
      {/* port socket */}
      {socket > 0.01 && (
        <g opacity={socket}>
          <rect x={right - 4} y={y + h * 0.5 - 22} width={30} height={44} rx={8} fill={mix('#3a2a08', '#24272c', dead)} stroke={rim} strokeWidth={2} />
          <circle cx={right + 11} cy={y + h * 0.5} r={7} fill={mix(REQ_LIT, '#555b63', dead)} opacity={0.9} />
        </g>
      )}
      {label && (
        <Txt x={x} y={y - 26} size={labelSize} color={mix(GATE_LIT, '#8d939c', dead)} weight={700} opacity={labelOpacity}>
          {label}
        </Txt>
      )}
    </g>
  );
}

// ── the bridge map ─────────────────────────────────────────────────────────
export interface MapRow {
  port: string;
  server: string;
  /** 0..1 how far it has arrived */
  op?: number;
  lit?: number;
  bad?: boolean;
}
export const ROW_H = 52;
/** A two-column table, port | server, with a green rim. x, y is its top-left corner. */
export function BridgeMap({ x, y, w, rows, title = 'servers: Map', opacity = 1, lit = 0, titleOpacity = 1 }: {
  x: number;
  y: number;
  w: number;
  rows: MapRow[];
  title?: string;
  opacity?: number;
  lit?: number;
  titleOpacity?: number;
}) {
  if (opacity <= 0.01) return null;
  const headH = 46;
  const h = headH + Math.max(1, rows.length) * ROW_H + 8;
  const split = x + w * 0.36;
  return (
    <g opacity={opacity}>
      <Glow x={x + w / 2} y={y + h / 2} r={w * 0.7} color={REQ} opacity={0.35 + lit * 0.7} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#121a14" stroke={mix(REQ, REQ_LIT, lit)} strokeWidth={2.5} />
      <path d={`M ${x} ${y + headH} L ${x} ${y + 14} Q ${x} ${y} ${x + 14} ${y} L ${x + w - 14} ${y} Q ${x + w} ${y} ${x + w} ${y + 14} L ${x + w} ${y + headH} Z`} fill={rgba(REQ, 0.35)} />
      <Txt x={x + w / 2} y={y + headH / 2 + 1} size={24} color={INK} font={mono} weight={700} opacity={titleOpacity}>
        {title}
      </Txt>
      <line x1={split} y1={y + headH + 6} x2={split} y2={y + h - 8} stroke={rgba(REQ_LIT, 0.35)} strokeWidth={1.5} />
      {rows.map((r, i) => {
        const op = r.op ?? 1;
        if (op <= 0.01) return null;
        const ry = y + headH + 4 + i * ROW_H;
        const lt = r.lit ?? 0;
        const col = r.bad ? BAD : REQ_LIT;
        return (
          <g key={i} opacity={op}>
            {lt > 0.01 && <rect x={x + 6} y={ry + 3} width={w - 12} height={ROW_H - 6} rx={9} fill={rgba(col, 0.28 * lt)} stroke={rgba(col, lt)} strokeWidth={2} />}
            <Txt x={(x + split) / 2} y={ry + ROW_H / 2 + 1} size={28} color={INK} font={mono} weight={700}>
              {r.port}
            </Txt>
            <Txt x={split + 18} y={ry + ROW_H / 2 + 1} size={26} color={r.bad ? BAD : SOFT} anchor="start">
              {r.server}
            </Txt>
          </g>
        );
      })}
    </g>
  );
}

// ── the memory tree ────────────────────────────────────────────────────────
/** A directory: a round blue hub. */
export function Hub({ x, y, r = 34, uid, label, lit = 0, opacity = 1, dashed = false, labelSize = 26, labelDy, labelOpacity = 1 }: {
  x: number;
  y: number;
  r?: number;
  uid: string;
  label?: string;
  lit?: number;
  opacity?: number;
  dashed?: boolean;
  labelSize?: number;
  labelDy?: number;
  labelOpacity?: number;
}) {
  if (opacity <= 0.01 || r <= 0.5) return null;
  return (
    <g opacity={opacity}>
      {!dashed && <Glow x={x} y={y} r={r * 2 + lit * 20} color={TREE} opacity={0.5 + lit} />}
      {dashed ? (
        <circle cx={x} cy={y} r={r} fill="rgba(74,144,217,0.08)" stroke={TREE_LIT} strokeWidth={3} strokeDasharray="8 7" />
      ) : (
        <>
          <circle cx={x} cy={y} r={r} fill={`url(#${uid}-hub)`} stroke={mix(TREE_LIT, '#ffffff', lit * 0.7)} strokeWidth={2 + lit * 2} />
          <ellipse cx={x - r * 0.25} cy={y - r * 0.4} rx={r * 0.42} ry={r * 0.2} fill="rgba(255,255,255,0.28)" />
        </>
      )}
      {label && (
        <Txt x={x} y={y + (labelDy ?? 0)} size={labelSize} color={labelDy ? INK : '#ffffff'} font={mono} weight={700} opacity={labelOpacity}>
          {label}
        </Txt>
      )}
    </g>
  );
}
/** A file: a square blue tile, its name under it. x, y is its middle. */
export function Tile({ x, y, s = 64, uid, label, sub, lit = 0, opacity = 1, labelSize = 24, labelOpacity = 1, subColor = DIM, flash = 0 }: {
  x: number;
  y: number;
  s?: number;
  uid: string;
  label?: string;
  sub?: string;
  lit?: number;
  opacity?: number;
  labelSize?: number;
  labelOpacity?: number;
  subColor?: string;
  flash?: number;
}) {
  if (opacity <= 0.01 || s <= 0.5) return null;
  return (
    <g opacity={opacity}>
      {(lit > 0.01 || flash > 0.01) && <Glow x={x} y={y} r={s * 1.3} color={flash > lit ? REQ_LIT : TREE_LIT} opacity={Math.max(lit, flash)} />}
      <rect x={x - s / 2} y={y - s / 2 + 4} width={s} height={s} rx={s * 0.16} fill="rgba(0,0,0,0.4)" />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.16} fill={`url(#${uid}-tile)`} stroke={mix(TREE_LIT, flash > 0 ? REQ_LIT : '#ffffff', Math.max(lit * 0.6, flash))} strokeWidth={2 + Math.max(lit, flash) * 2} />
      {/* folded corner and text marks */}
      <path d={`M ${x + s / 2 - s * 0.28} ${y - s / 2} L ${x + s / 2} ${y - s / 2 + s * 0.28} L ${x + s / 2 - s * 0.28} ${y - s / 2 + s * 0.28} Z`} fill="rgba(255,255,255,0.35)" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={x - s * 0.3} y={y - s * 0.08 + i * s * 0.16} width={s * (i === 2 ? 0.35 : 0.55)} height={s * 0.06} rx={1} fill="rgba(255,255,255,0.45)" />
      ))}
      {label && (
        <Txt x={x} y={y + s / 2 + labelSize * 0.9} size={labelSize} color={INK} font={mono} weight={600} opacity={labelOpacity}>
          {label}
        </Txt>
      )}
      {sub && (
        <Txt x={x} y={y + s / 2 + labelSize * 2.05} size={22} color={subColor} font={mono} weight={600} opacity={labelOpacity}>
          {sub}
        </Txt>
      )}
    </g>
  );
}
/** a thin branch between two tree nodes, drawn from a to b as u runs 0..1 */
export function Branch({ a, b, u = 1, lit = 0, opacity = 1, dashed = false }: { a: [number, number]; b: [number, number]; u?: number; lit?: number; opacity?: number; dashed?: boolean }) {
  if (u <= 0.01 || opacity <= 0.01) return null;
  return (
    <line
      x1={a[0]}
      y1={a[1]}
      x2={lerp(a[0], b[0], u)}
      y2={lerp(a[1], b[1], u)}
      stroke={lit > 0.01 ? mix(TREE, REQ_LIT, lit) : rgba(TREE_LIT, 0.6)}
      strokeWidth={3 + lit * 3}
      strokeDasharray={dashed ? '9 8' : undefined}
      opacity={opacity}
    />
  );
}

/** the watcher bell; `ring` swings it (degrees) */
export function Bell({ x, y, s = 1, uid, ring = 0, opacity = 1, glow = 0 }: { x: number; y: number; s?: number; uid: string; ring?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y + 30 * s} r={70 * s + glow * 30} color={GATE} opacity={0.35 + glow} />
      <g transform={`translate(${x} ${y}) rotate(${ring}) scale(${s})`}>
        <rect x={-5} y={-6} width={10} height={12} rx={3} fill={GATE} />
        <path d="M 0 2 C -24 4 -30 26 -32 48 C -34 58 -42 62 -44 68 L 44 68 C 42 62 34 58 32 48 C 30 26 24 4 0 2 Z" fill={`url(#${uid}-bell)`} stroke="#ffe3a0" strokeWidth={1.5} />
        <ellipse cx={-10} cy={26} rx={6} ry={14} fill="rgba(255,255,255,0.35)" />
        <circle cx={0} cy={76} r={9} fill={GATE} stroke="#ffe3a0" strokeWidth={1.5} />
      </g>
      {glow > 0.05 &&
        [0, 1].map((i) => (
          <path
            key={i}
            d={`M ${x - (58 + i * 16) * s} ${y + (20 - i * 6) * s} Q ${x - (70 + i * 18) * s} ${y + 40 * s} ${x - (58 + i * 16) * s} ${y + (60 + i * 6) * s} M ${x + (58 + i * 16) * s} ${y + (20 - i * 6) * s} Q ${x + (70 + i * 18) * s} ${y + 40 * s} ${x + (58 + i * 16) * s} ${y + (60 + i * 6) * s}`}
            fill="none"
            stroke={GATE_LIT}
            strokeWidth={4}
            strokeLinecap="round"
            opacity={glow * (1 - i * 0.35)}
          />
        ))}
    </g>
  );
}

// ── the message pipe ───────────────────────────────────────────────────────
/** A thick green tube from (x1,y) to (x2,y), grown to `grow`; `gap` opens a break in the middle. */
export function Pipe({ x1, x2, y, uid, grow = 1, gap = 0, opacity = 1, thick = 26, dead = 0, flow = 0 }: {
  x1: number;
  x2: number;
  y: number;
  uid: string;
  grow?: number;
  gap?: number;
  opacity?: number;
  thick?: number;
  dead?: number;
  /** moves the light marks along it */
  flow?: number;
}) {
  if (opacity <= 0.01 || grow <= 0.01) return null;
  const xe = lerp(x1, x2, grow);
  const mid = (x1 + x2) / 2;
  const half = gap * 28;
  const segs: [number, number][] = gap > 0.01 && xe > mid ? [[x1, mid - half], [mid + half, xe]] : [[x1, xe]];
  const fill = dead > 0.5 ? '#3a3f47' : `url(#${uid}-pipe)`;
  const L = Math.abs(x2 - x1);
  const dir = x2 > x1 ? 1 : -1;
  return (
    <g opacity={opacity}>
      {segs.map(([a, b], i) => {
        const lo = Math.min(a, b);
        const w = Math.abs(b - a);
        if (w < 1) return null;
        return (
          <g key={i}>
            <rect x={lo} y={y - thick / 2 + 5} width={w} height={thick} rx={thick / 2} fill="rgba(0,0,0,0.4)" />
            <rect x={lo} y={y - thick / 2} width={w} height={thick} rx={thick / 2} fill={fill} stroke={dead > 0.5 ? '#5a606a' : rgba(REQ_LIT, 0.7)} strokeWidth={1.5} />
            <rect x={lo + 6} y={y - thick / 2 + 4} width={Math.max(0, w - 12)} height={thick * 0.18} rx={2} fill="rgba(255,255,255,0.25)" />
          </g>
        );
      })}
      {dead < 0.5 &&
        gap < 0.01 &&
        [0, 1, 2, 3].map((i) => {
          const u = (flow + i / 4) % 1;
          const px = x1 + dir * u * L;
          if ((dir > 0 && px > xe - 8) || (dir < 0 && px < xe + 8)) return null;
          return <circle key={i} cx={px} cy={y} r={4} fill="#d9ffd9" opacity={0.55 * Math.sin(Math.PI * u)} />;
        })}
    </g>
  );
}

// ── the four layers ────────────────────────────────────────────────────────
export const LAYERS = ['filesystem', 'runtime', 'dev server', 'doorman'] as const;
export const LAYER_COLOR = [TREE, '#a78bfa', REQ_LIT, GATE];
/** Four stacked bands, 1 filesystem at the bottom, 4 doorman on top. `lit[i]` lights band i, `op[i]` shows it. */
export function LayerStack({ cx, cy, w, bandH = 74, gap = 16, lit, op, rise, pieces, nameSize = 32 }: {
  cx: number;
  cy: number;
  w: number;
  bandH?: number;
  gap?: number;
  lit: number[];
  op: number[];
  /** 0..1 per band: 0 tucked behind the band below it, 1 in its own place */
  rise?: number[];
  pieces?: (string | undefined)[];
  nameSize?: number;
}) {
  const total = 4 * bandH + 3 * gap;
  return (
    <g>
      {[...LAYERS].reverse().map((name, k) => {
        const i = 3 - k;
        const o = op[i] ?? 1;
        if (o <= 0.01) return null;
        const l = lit[i] ?? 0;
        const own = cy + total / 2 - (i + 1) * bandH - i * gap;
        const y = lerp(own + (i > 0 ? bandH + gap : 0), own, rise?.[i] ?? 1);
        const x = cx - w / 2;
        const c = LAYER_COLOR[i];
        return (
          <g key={name} opacity={o}>
            <Glow x={cx} y={y + bandH / 2} r={w * 0.45} color={c} opacity={l * 0.6} />
            <rect x={x} y={y + 6} width={w} height={bandH} rx={16} fill="rgba(0,0,0,0.4)" />
            <rect x={x} y={y} width={w} height={bandH} rx={16} fill={mix('#1e232b', c, 0.1 + l * 0.18)} stroke={mix('#4a515c', c, 0.35 + l * 0.65)} strokeWidth={2 + l * 1.5} />
            <rect x={x + 12} y={y + 12} width={10} height={bandH - 24} rx={5} fill={c} opacity={0.5 + l * 0.5} />
            <Txt x={x + 56} y={y + bandH / 2 + 1} size={30} color={mix('#8d97a6', c, 0.3 + l * 0.7)} weight={800} font={mono}>
              {String(i + 1)}
            </Txt>
            <Txt x={x + 92} y={y + bandH / 2 + 1} size={nameSize} color={mix('#aab4c3', '#ffffff', l)} weight={700} anchor="start">
              {name}
            </Txt>
            {pieces?.[i] && (
              <Txt x={x + w - 28} y={y + bandH / 2 + 1} size={28} color={c} weight={600} anchor="end" font={mono}>
                {pieces[i]}
              </Txt>
            )}
          </g>
        );
      })}
    </g>
  );
}
/** the y of band i's middle, for tokens that sit inside the stack */
export const bandMidY = (cy: number, i: number, bandH = 74, gap = 16) => {
  const total = 4 * bandH + 3 * gap;
  return cy + total / 2 - (i + 1) * bandH - i * gap + bandH / 2;
};

// ── small icons ────────────────────────────────────────────────────────────
/** a disk: a flat cylinder */
export function Disk({ x, y, s = 1, opacity = 1, color = DIM, hollow = true }: { x: number; y: number; s?: number; opacity?: number; color?: string; hollow?: boolean }) {
  if (opacity <= 0.01) return null;
  const rx = 70 * s;
  const ry = 22 * s;
  const h = 46 * s;
  return (
    <g opacity={opacity} fill={hollow ? 'rgba(141,162,190,0.08)' : color} stroke={color} strokeWidth={3}>
      <path d={`M ${x - rx} ${y} L ${x - rx} ${y + h} A ${rx} ${ry} 0 0 0 ${x + rx} ${y + h} L ${x + rx} ${y}`} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} />
      <ellipse cx={x} cy={y} rx={rx * 0.25} ry={ry * 0.25} />
    </g>
  );
}
/** a network socket: a plug face with two prongs */
export function Socket({ x, y, s = 1, opacity = 1, color = DIM }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} stroke={color} strokeWidth={3} fill="rgba(141,162,190,0.08)">
      <rect x={x - 36 * s} y={y - 30 * s} width={72 * s} height={60 * s} rx={12 * s} />
      <rect x={x - 18 * s} y={y - 12 * s} width={8 * s} height={22 * s} rx={2} fill={color} />
      <rect x={x + 10 * s} y={y - 12 * s} width={8 * s} height={22 * s} rx={2} fill={color} />
    </g>
  );
}
/** a cloud outline: the real network */
export function Cloud({ x, y, s = 1, opacity = 1, color = DIM, fill = 'rgba(141,162,190,0.10)' }: { x: number; y: number; s?: number; opacity?: number; color?: string; fill?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M -70 30 C -100 30 -100 -8 -72 -10 C -74 -40 -30 -50 -14 -28 C -2 -56 52 -52 54 -16 C 88 -18 94 30 62 30 Z"
      fill={fill}
      stroke={color}
      strokeWidth={3 / s}
      opacity={opacity}
    />
  );
}
