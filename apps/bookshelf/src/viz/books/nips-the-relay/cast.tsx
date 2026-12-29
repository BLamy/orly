// The Relay: the recurring cast.
// Rose (#fb7185) is the relay and whatever the relay says. Sky (#38bdf8) is the client. Amber (#fbbf24) is only for
// keys and signatures. Events are paper cards (#f4f4f5) with dark ink. Green means "passes", vermilion means "refused".
// The relay is always the same tall doorway with a hanging sign; the client is always a small sky dot with a tag.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const ROSE = '#fb7185';
export const ROSE_LIT = '#fecdd3';
export const ROSE_MID = '#e11d48';
export const ROSE_DEEP = '#3b1220';
export const ROSE_INK = '#24090f';
export const SKY = '#38bdf8';
export const SKY_LIT = '#bae6fd';
export const AMBER = '#fbbf24';
export const AMBER_LIT = '#fde68a';
export const PAPER = '#f4f4f5';
export const PAPER_SHADE = '#d4d6dd';
export const INKD = '#1c2130';
export const GREEN = '#34d399';
export const NO = '#ff5e3a';
export const INK = colors.TEXT;
export const SOFT = '#e2e8f0';
export const DIM = '#94a3b8';
export const ui = colors.font.ui;
export const mono = colors.font.mono;

// ── small arithmetic ───────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
/** progress of item i of n, all from one channel p in 0..1 */
export const stag = (p: number, i: number, n: number, spread = 1) => clamp01(p * (n + spread) - i);
export const bump = (u: number) => Math.sin(Math.PI * clamp01(u));
export const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp01(u)));
  return `#${[m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** Rough width of a run of text. */
export function textWidth(text: string, size: number, weight = 600, family: 'ui' | 'mono' = 'ui'): number {
  if (family === 'mono') return text.length * size * 0.6;
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += 0.28;
    else if ('ijlt.,!|·:;\'"’'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.68;
    else if (ch >= '0' && ch <= '9') w += 0.58;
    else w += 0.54;
  }
  return w * size * (weight >= 700 ? 1.04 : 1);
}

// ── words ──────────────────────────────────────────────────────────────────
export function Label({
  x,
  y,
  text,
  size = 28,
  color = SOFT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  family = ui,
  halo = true,
  italic = false,
  letter,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  family?: string;
  halo?: boolean;
  italic?: boolean;
  letter?: number;
}) {
  if (opacity <= 0.004) return null;
  return (
    <text
      x={x}
      y={y}
      fill={color}
      opacity={opacity}
      fontSize={size}
      fontWeight={weight}
      fontFamily={family}
      fontStyle={italic ? 'italic' : undefined}
      textAnchor={anchor}
      letterSpacing={letter}
      stroke={halo ? '#070a10' : undefined}
      strokeWidth={halo ? Math.max(3, size * 0.16) : undefined}
      strokeOpacity={halo ? 0.85 : undefined}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {text}
    </text>
  );
}

/** "an example" — the small honest tag beside made-up values */
export function ExampleTag({
  x,
  y,
  text = 'an example',
  opacity = 1,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  text?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (opacity <= 0.004) return null;
  return <Label x={x} y={y} text={text} size={22} color={DIM} weight={500} italic opacity={opacity} anchor={anchor} />;
}

/** a rounded chip with a word in it */
export function Chip({
  x,
  y,
  text,
  color = ROSE,
  size = 26,
  opacity = 1,
  filled = false,
  family = mono,
  textColor,
  padX,
  h,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  opacity?: number;
  filled?: boolean;
  family?: string;
  textColor?: string;
  padX?: number;
  h?: number;
}) {
  if (opacity <= 0.004) return null;
  const px = padX ?? size * 0.6;
  const w = textWidth(text, size, 600, family === mono ? 'mono' : 'ui') + px * 2;
  const hh = h ?? size * 1.6;
  return (
    <g opacity={opacity}>
      <rect
        x={x - w / 2}
        y={y - hh / 2}
        width={w}
        height={hh}
        rx={hh / 2}
        fill={filled ? color : mix(color, '#0a0c12', 0.82)}
        stroke={color}
        strokeWidth={2}
      />
      <text
        x={x}
        y={y + size * 0.35}
        textAnchor="middle"
        fontSize={size}
        fontFamily={family}
        fontWeight={600}
        fill={textColor ?? (filled ? '#0b0d14' : mix(color, '#ffffff', 0.45))}
      >
        {text}
      </text>
    </g>
  );
}
export const chipWidth = (text: string, size = 26, family: 'ui' | 'mono' = 'mono') =>
  textWidth(text, size, 600, family) + size * 1.2;

// ── shared gradients ───────────────────────────────────────────────────────
export function CastDefs({ uid }: { uid: string }) {
  const glow = (name: string, c: string, a = 0.45) => (
    <radialGradient id={`${uid}-${name}`} cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor={c} stopOpacity={a} />
      <stop offset="45%" stopColor={c} stopOpacity={a * 0.32} />
      <stop offset="100%" stopColor={c} stopOpacity={0} />
    </radialGradient>
  );
  return (
    <defs>
      {glow('glow-rose', ROSE)}
      {glow('glow-sky', SKY, 0.55)}
      {glow('glow-amber', AMBER, 0.5)}
      {glow('glow-green', GREEN, 0.45)}
      {glow('glow-white', '#ffffff', 0.25)}
      <linearGradient id={`${uid}-frame`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fda4af" />
        <stop offset="45%" stopColor={ROSE} />
        <stop offset="100%" stopColor="#9f1239" />
      </linearGradient>
      <linearGradient id={`${uid}-leaf`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#5b1a2c" />
        <stop offset="60%" stopColor="#47142a" />
        <stop offset="100%" stopColor="#2c0c19" />
      </linearGradient>
      <linearGradient id={`${uid}-recess`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#14060b" />
        <stop offset="100%" stopColor="#22080f" />
      </linearGradient>
      <radialGradient id={`${uid}-inlight`} cx="50%" cy="65%" r="70%">
        <stop offset="0%" stopColor="#fff1f3" stopOpacity={1} />
        <stop offset="35%" stopColor="#fecdd3" stopOpacity={0.95} />
        <stop offset="100%" stopColor={ROSE} stopOpacity={0.55} />
      </radialGradient>
      <linearGradient id={`${uid}-spill`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.5} />
        <stop offset="100%" stopColor={ROSE} stopOpacity={0} />
      </linearGradient>
      <radialGradient id={`${uid}-client`} cx="35%" cy="32%" r="75%">
        <stop offset="0%" stopColor="#f0f9ff" />
        <stop offset="35%" stopColor={SKY} />
        <stop offset="100%" stopColor="#075985" />
      </radialGradient>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor={PAPER_SHADE} />
      </linearGradient>
      <linearGradient id={`${uid}-sheet`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0%" stopColor="#2a0f19" />
        <stop offset="100%" stopColor="#14070c" />
      </linearGradient>
      <linearGradient id={`${uid}-amber`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fef3c7" />
        <stop offset="45%" stopColor={AMBER} />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
  );
}

/** a soft round halo */
export function Glow({
  uid,
  x,
  y,
  r,
  tone = 'rose',
  opacity = 1,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  tone?: 'rose' | 'sky' | 'amber' | 'green' | 'white';
  opacity?: number;
}) {
  if (opacity <= 0.004 || r <= 0) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${uid}-glow-${tone})`} opacity={opacity} />;
}

// ── the relay: a tall plain doorway with a small hanging sign ──────────────
export interface DoorProps {
  uid: string;
  /** centre of the doorway, and where it stands */
  x: number;
  bottom: number;
  /** height of the opening */
  h: number;
  /** 0 shut … 1 wide open (main leaf) */
  open?: number;
  /** a narrow second leaf on the right, 0 = no narrow leaf; value is its share of the width */
  narrow?: number;
  /** how far the narrow leaf is open */
  narrowOpen?: number;
  opacity?: number;
  /** text on the hanging sign, if any */
  sign?: string;
  signOpacity?: number;
  /** sway of the sign, radians */
  swing?: number;
  /** extra glow around the frame */
  glow?: number;
  /** recolor the frame toward grey (a far, faint door) */
  dim?: number;
  children?: ReactNode;
}

export const doorWidth = (h: number) => h * 0.5;

export function Door({
  uid,
  x,
  bottom,
  h,
  open = 0,
  narrow = 0,
  narrowOpen = 0,
  opacity = 1,
  sign,
  signOpacity = 1,
  swing = 0,
  glow = 0.6,
  dim = 0,
}: DoorProps) {
  if (opacity <= 0.004) return null;
  const w = doorWidth(h);
  const t = Math.max(4, h * 0.05);
  const top = bottom - h;
  const xl = x - w / 2;
  const mainW = w * (1 - narrow);
  const narW = w * narrow;
  const lit = clamp01(Math.max(open, narrowOpen * 0.8));
  const frameFill = dim > 0 ? mix(ROSE, '#64748b', dim) : `url(#${uid}-frame)`;

  // leaf hinged at the left, swung toward the viewer
  const leaf = (x0: number, lw: number, u: number, hingeLeft: boolean) => {
    const a = (u * 78 * Math.PI) / 180;
    const fw = lw * Math.cos(a);
    const sk = lw * Math.sin(a) * 0.1;
    const hx = hingeLeft ? x0 : x0 + lw;
    const fx = hingeLeft ? x0 + fw : x0 + lw - fw;
    const pts = `${hx},${top} ${fx},${top - sk} ${fx},${bottom + sk} ${hx},${bottom}`;
    const inset = (k: number) => {
      // a panel inset at fraction k along the leaf
      const ix0 = lerp(hx, fx, 0.18);
      const ix1 = lerp(hx, fx, 0.82);
      const y0 = top + h * (k === 0 ? 0.08 : 0.52);
      const y1 = top + h * (k === 0 ? 0.46 : 0.92);
      const d0 = sk * (Math.abs(ix0 - hx) / Math.max(1, Math.abs(fx - hx)));
      const d1 = sk * (Math.abs(ix1 - hx) / Math.max(1, Math.abs(fx - hx)));
      return `${ix0},${y0 - d0 * 0.6} ${ix1},${y0 - d1 * 0.6} ${ix1},${y1 + d1 * 0.6} ${ix0},${y1 + d0 * 0.6}`;
    };
    const knobX = lerp(hx, fx, 0.86);
    return (
      <g>
        <polygon points={pts} fill={`url(#${uid}-leaf)`} stroke={mix(ROSE, '#000000', 0.35 + dim * 0.3)} strokeWidth={1.5} />
        {Math.abs(fx - hx) > 18 && (
          <>
            <polygon points={inset(0)} fill="none" stroke={mix(ROSE, '#1a0710', 0.55)} strokeWidth={Math.max(1, h * 0.006)} />
            <polygon points={inset(1)} fill="none" stroke={mix(ROSE, '#1a0710', 0.55)} strokeWidth={Math.max(1, h * 0.006)} />
            <circle cx={knobX} cy={top + h * 0.53} r={Math.max(2, h * 0.012)} fill={dim > 0.5 ? '#94a3b8' : '#fecdd3'} />
          </>
        )}
      </g>
    );
  };

  const signFs = Math.max(20, w * 0.3 * 0.48);
  const signH = Math.max(w * 0.3, signFs * 1.45);
  const signW = Math.max(w * 0.62, sign ? textWidth(sign, signFs, 700) + signFs * 0.9 : 0);
  return (
    <g opacity={opacity}>
      {glow > 0 && dim < 1 && (
        <ellipse cx={x} cy={top + h * 0.5} rx={w * 1.25} ry={h * 0.75} fill={`url(#${uid}-glow-rose)`} opacity={glow * (1 - dim)} />
      )}
      {/* floor shadow and spill of light */}
      <ellipse cx={x} cy={bottom + t * 0.4} rx={w * 0.85} ry={t * 0.9} fill="#000000" opacity={0.35} />
      {lit > 0.01 && (
        <polygon
          points={`${xl},${bottom} ${xl + w},${bottom} ${xl + w + w * 0.6},${bottom + h * 0.16} ${xl - w * 0.6},${bottom + h * 0.16}`}
          fill={`url(#${uid}-spill)`}
          opacity={lit * 0.75}
        />
      )}
      {/* frame */}
      <rect x={xl - t} y={top - t} width={w + 2 * t} height={h + t} rx={t * 0.5} fill={frameFill} />
      <rect x={xl - t} y={top - t} width={w + 2 * t} height={t * 0.35} rx={t * 0.17} fill="#ffffff" opacity={0.25 * (1 - dim)} />
      {/* opening: dark recess, with light inside when a leaf is open */}
      <rect x={xl} y={top} width={w} height={h} fill={`url(#${uid}-recess)`} />
      {lit > 0.01 && <rect x={xl} y={top} width={w} height={h} fill={`url(#${uid}-inlight)`} opacity={lit} />}
      {narrow > 0 && narrowOpen > 0.01 && (
        <rect x={xl + mainW} y={top} width={narW} height={h} fill={`url(#${uid}-inlight)`} opacity={clamp01(narrowOpen * 1.2)} />
      )}
      {leaf(xl, mainW, open, true)}
      {narrow > 0 && leaf(xl + mainW, narW, narrowOpen, false)}
      {/* hanging sign */}
      {sign !== undefined && signOpacity > 0.004 && (
        <g opacity={signOpacity} transform={`rotate(${(swing * 180) / Math.PI}, ${x}, ${top + t * 0.2})`}>
          <line x1={x - signW * 0.36} y1={top} x2={x - signW * 0.3} y2={top + h * 0.06} stroke="#fecdd3" strokeWidth={1.5} opacity={0.8} />
          <line x1={x + signW * 0.36} y1={top} x2={x + signW * 0.3} y2={top + h * 0.06} stroke="#fecdd3" strokeWidth={1.5} opacity={0.8} />
          <rect x={x - signW / 2} y={top + h * 0.06} width={signW} height={signH} rx={4} fill="#fff1f2" stroke={ROSE} strokeWidth={2} />
          <text
            x={x}
            y={top + h * 0.06 + signH / 2 + signFs * 0.36}
            textAnchor="middle"
            fontFamily={ui}
            fontWeight={700}
            fontSize={signFs}
            fill={ROSE_INK}
          >
            {sign}
          </text>
        </g>
      )}
    </g>
  );
}

// ── the client: a small sky dot with a name tag ────────────────────────────
export function Client({
  uid,
  x,
  y,
  r = 16,
  name = 'client',
  opacity = 1,
  nameOpacity = 1,
  pulse = 0,
  tagBelow = true,
}: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  name?: string;
  opacity?: number;
  nameOpacity?: number;
  pulse?: number;
  tagBelow?: boolean;
}) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * (3.2 + pulse * 1.5)} fill={`url(#${uid}-glow-sky)`} opacity={0.75 + pulse * 0.25} />
      {pulse > 0.01 && <circle cx={x} cy={y} r={r * (1.3 + pulse * 1.6)} fill="none" stroke={SKY} strokeWidth={2} opacity={(1 - pulse) * 0.9} />}
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-client)`} />
      {name && (
        <Label x={x} y={tagBelow ? y + r + 32 : y - r - 16} text={name} size={26} color={SKY_LIT} opacity={nameOpacity} />
      )}
    </g>
  );
}

// ── an event: a paper card with a rounded top edge ─────────────────────────
export function cardPath(x: number, y: number, w: number, h: number, r = 18) {
  const b = 5;
  return `M${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h - b} Q${x + w},${y + h} ${x + w - b},${y + h} L${x + b},${y + h} Q${x},${y + h} ${x},${y + h - b} Z`;
}
export function Card({
  uid,
  x,
  y,
  w,
  h,
  opacity = 1,
  tone = 'paper',
  children,
  shadow = true,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity?: number;
  tone?: 'paper' | 'rose';
  children?: ReactNode;
  shadow?: boolean;
}) {
  if (opacity <= 0.004 || w <= 1 || h <= 1) return null;
  const r = Math.min(18, w * 0.12, h * 0.2);
  return (
    <g opacity={opacity}>
      {shadow && <path d={cardPath(x + 6, y + 10, w, h, r)} fill="#000000" opacity={0.4} />}
      <path
        d={cardPath(x, y, w, h, r)}
        fill={tone === 'paper' ? `url(#${uid}-paper)` : `url(#${uid}-sheet)`}
        stroke={tone === 'paper' ? '#ffffff' : ROSE}
        strokeWidth={tone === 'paper' ? 1 : 2.5}
      />
      {children}
    </g>
  );
}

// ── the keypair: a small amber key ─────────────────────────────────────────
export function KeyIcon({
  uid,
  x,
  y,
  s = 1,
  rot = 0,
  opacity = 1,
  glow = 0,
}: {
  uid: string;
  x: number;
  y: number;
  s?: number;
  rot?: number;
  opacity?: number;
  glow?: number;
}) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
      {glow > 0 && <circle cx={0} cy={0} r={40} fill={`url(#${uid}-glow-amber)`} opacity={glow} />}
      <circle cx={-12} cy={0} r={11} fill={`url(#${uid}-amber)`} />
      <circle cx={-12} cy={0} r={4} fill="#1a1206" />
      <rect x={-2} y={-3.5} width={26} height={7} rx={2} fill={`url(#${uid}-amber)`} />
      <rect x={14} y={2} width={4} height={7} rx={1} fill={AMBER} />
      <rect x={20} y={2} width={4} height={9} rx={1} fill={AMBER} />
    </g>
  );
}

// ── marks ──────────────────────────────────────────────────────────────────
export function Cross({ x, y, s = 20, p = 1, color = NO, width = 5 }: { x: number; y: number; s?: number; p?: number; color?: string; width?: number }) {
  if (p <= 0.004) return null;
  const a = clamp01(p * 2);
  const b = clamp01(p * 2 - 1);
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - s} y1={y - s} x2={x - s + 2 * s * a} y2={y - s + 2 * s * a} />
      {b > 0 && <line x1={x + s} y1={y - s} x2={x + s - 2 * s * b} y2={y - s + 2 * s * b} />}
    </g>
  );
}
export function Check({ x, y, s = 18, p = 1, color = GREEN, width = 5 }: { x: number; y: number; s?: number; p?: number; color?: string; width?: number }) {
  if (p <= 0.004) return null;
  const a = clamp01(p * 2);
  const b = clamp01(p * 2 - 1);
  const p0 = [x - s, y];
  const p1 = [x - s * 0.3, y + s * 0.7];
  const p2 = [x + s, y - s * 0.8];
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round" fill="none">
      <line x1={p0[0]} y1={p0[1]} x2={lerp(p0[0], p1[0], a)} y2={lerp(p0[1], p1[1], a)} />
      {b > 0 && <line x1={p1[0]} y1={p1[1]} x2={lerp(p1[0], p2[0], b)} y2={lerp(p1[1], p2[1], b)} />}
    </g>
  );
}
export function Strike({ x1, x2, y, p = 1, color = NO, width = 5 }: { x1: number; x2: number; y: number; p?: number; color?: string; width?: number }) {
  if (p <= 0.004) return null;
  return <line x1={x1} y1={y} x2={lerp(x1, x2, clamp01(p))} y2={y} stroke={color} strokeWidth={width} strokeLinecap="round" />;
}

/** a rubber stamp that lands: big and faint, then pressed down */
export function Stamp({
  x,
  y,
  text,
  p,
  rot = -8,
  color = ROSE,
  size = 40,
  opacity = 1,
}: {
  x: number;
  y: number;
  text: string;
  p: number;
  rot?: number;
  color?: string;
  size?: number;
  opacity?: number;
}) {
  if (p <= 0.004 || opacity <= 0.004) return null;
  const k = lerp(1.7, 1, smooth(p));
  const w = textWidth(text, size, 800) + size * 0.9;
  const h = size * 1.5;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${k})`} opacity={clamp01(p * 1.6) * opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="#0b0d14" fillOpacity={0.55} stroke={color} strokeWidth={4} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={size} fill={color} letterSpacing={1}>
        {text}
      </text>
    </g>
  );
}

/** dots running along a straight wire, from one channel `flow` that grows steadily */
export function WireFlow({
  x1,
  y1,
  x2,
  y2,
  flow,
  color = SKY,
  n = 6,
  r = 4,
  opacity = 1,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  flow: number;
  color?: string;
  n?: number;
  r?: number;
  opacity?: number;
}) {
  if (opacity <= 0.004) return null;
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const u = (((flow + i / n) % 1) + 1) % 1;
    const a = bump(u);
    out.push(<circle key={i} cx={lerp(x1, x2, u)} cy={lerp(y1, y2, u)} r={r} fill={color} opacity={a * opacity} />);
  }
  return <g>{out}</g>;
}
