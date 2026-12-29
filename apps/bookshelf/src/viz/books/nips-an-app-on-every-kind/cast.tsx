// An App on Every Kind: the recurring cast. The event card (a tall dark card of seven rows whose kind row
// is a big teal badge), the kind number line (0 to 65535, drawn to scale), the violet relay, the amber key
// stamp, and a few small icons. Every chapter draws them from here so they keep one look and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette (look.cast in the plan)
// ---------------------------------------------------------------------------
export const TEAL = '#2dd4bf'; // the event card, its kind badge
export const TEAL_LIT = '#7af0dc';
export const TEAL_DEEP = '#0f766e';
export const LINE = '#94a3b8'; // the number line
export const VIOLET = '#a78bfa'; // the relay
export const AMBER = '#fbbf24'; // the key stamp
export const RED = '#fb7185'; // trouble
export const GREEN = '#34d399'; // right
export const BLUE = '#60a5fa';
export const CARD_FILL = '#0f1a2b';
export const ROW_FILL = '#16243a';
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const BG = 'var(--bp-bg, #0a0e1a)';

// The four districts of the number line (NIP-01 ranges)
export const DISTRICTS = [
  { name: 'regular', what: 'kept', lo: 1000, hi: 10000, color: '#60a5fa' },
  { name: 'replaceable', what: 'newest only', lo: 10000, hi: 20000, color: '#4ade80' },
  { name: 'ephemeral', what: 'forgotten', lo: 20000, hi: 30000, color: '#cbd5e1' },
  { name: 'addressable', what: 'has an address', lo: 30000, hi: 40000, color: '#2dd4bf' },
] as const;

// Kinds listed in the public registry (nostr-protocol/nips README), as dots on the line. No count is shown.
export const REGISTERED: number[] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 20, 21, 22, 40, 41, 42, 43, 44, 62, 64, 818,
  1018, 1021, 1022, 1040, 1059, 1063, 1068, 1111, 1222, 1244, 1311, 1617, 1618, 1619, 1621, 1622, 1630, 1631,
  1632, 1633, 1971, 1984, 1985, 1986, 1987, 2003, 2004, 2022, 4550, 5000, 5999, 6000, 6999, 7000, 7374, 7375,
  7376, 9000, 9030, 9041, 9321, 9467, 9734, 9735, 9802, 10000, 10001, 10002, 10003, 10004, 10005, 10006,
  10007, 10009, 10012, 10013, 10015, 10019, 10020, 10030, 10050, 10063, 10096, 10166, 13194, 17375, 21000,
  22242, 23194, 23195, 24133, 24242, 27235, 30000, 30001, 30002, 30003, 30004, 30005, 30007, 30008, 30009,
  30015, 30017, 30018, 30019, 30020, 30023, 30024, 30030, 30040, 30041, 30063, 30078, 30166, 30267, 30311,
  30312, 30313, 30315, 30388, 30402, 30403, 30617, 30618, 30818, 30819, 31234, 31388, 31890, 31922, 31923,
  31924, 31925, 31989, 31990, 32267, 34235, 34236, 34550, 38172, 38383, 39089, 39701,
];
export const KIND_MAX = 65535;
/** The example kind a reader mints (not a real kind; the stage says so). */
export const NEW_KIND = 47123;

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const bump = (u: number): number => Math.sin(clamp(u) * Math.PI);
export const hash01 = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// ---------------------------------------------------------------------------
// Text with a dark halo so it reads on any of the reader's backgrounds
// ---------------------------------------------------------------------------
export function Txt({
  x, y, children, size = 28, color = INK, anchor = 'middle', weight = 600, opacity = 1, mono = false,
  halo = true, spacing, rotate,
}: {
  x: number; y: number; children: ReactNode; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end';
  weight?: number; opacity?: number; mono?: boolean; halo?: boolean; spacing?: number; rotate?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontFamily={mono ? MONO : UI}
      fontWeight={weight}
      textAnchor={anchor}
      fill={color}
      opacity={opacity}
      letterSpacing={spacing}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      style={halo ? { paintOrder: 'stroke', stroke: BG, strokeWidth: size * 0.16, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** Shared gradients; same ids and content in every chapter. */
export function CastDefs() {
  return (
    <defs>
      <linearGradient id="nips-an-app-on-every-kind-card" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#17263d" />
        <stop offset="1" stopColor="#0a1220" />
      </linearGradient>
      <linearGradient id="nips-an-app-on-every-kind-badge" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1f6f68" />
        <stop offset="1" stopColor="#0d3b3a" />
      </linearGradient>
      <linearGradient id="nips-an-app-on-every-kind-relay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b2f6b" />
        <stop offset="1" stopColor="#1c1638" />
      </linearGradient>
      <radialGradient id="nips-an-app-on-every-kind-seal" cx="0.38" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#fde68a" />
        <stop offset="0.55" stopColor="#f59e0b" />
        <stop offset="1" stopColor="#b45309" />
      </radialGradient>
      <linearGradient id="nips-an-app-on-every-kind-slab" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1d3a4a" />
        <stop offset="1" stopColor="#0c1a24" />
      </linearGradient>
      <linearGradient id="nips-an-app-on-every-kind-screen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#122033" />
        <stop offset="1" stopColor="#0b1422" />
      </linearGradient>
      <radialGradient id="nips-an-app-on-every-kind-glow">
        <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A soft round glow from layered translucent circles. */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity} pointerEvents="none">
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.08} />
      <circle cx={x} cy={y} r={r * 0.66} fill={color} opacity={0.12} />
      <circle cx={x} cy={y} r={r * 0.38} fill={color} opacity={0.18} />
    </g>
  );
}

/** A row of redacted marks: stands for a value without inventing one. */
export function Marks({
  x, y, w, h = 10, seed = 1, color = LINE, opacity = 1, gap = 6,
}: { x: number; y: number; w: number; h?: number; seed?: number; color?: string; opacity?: number; gap?: number }) {
  if (opacity <= 0.003 || w <= 2) return null;
  const out: ReactNode[] = [];
  let cx = x;
  let i = 0;
  while (cx < x + w - 6 && i < 24) {
    const mw = Math.min(10 + hash01(seed, i) * 34, x + w - cx);
    out.push(<rect key={i} x={cx} y={y - h / 2} width={mw} height={h} rx={h / 2} fill={color} />);
    cx += mw + gap;
    i++;
  }
  return <g opacity={opacity}>{out}</g>;
}

// ---------------------------------------------------------------------------
// The event card. Local box 400 × 548, placed by its centre.
// ---------------------------------------------------------------------------
export const CARD_W = 400;
export const CARD_H = 548;
export const FIELDS = ['id', 'pubkey', 'created_at', 'kind', 'tags', 'content', 'sig'] as const;
export type Field = (typeof FIELDS)[number];
/** Row boxes in card-local coordinates (top-left of card is 0,0). */
export const ROWS: Record<Field, { y: number; h: number }> = {
  id: { y: 22, h: 48 },
  pubkey: { y: 76, h: 48 },
  created_at: { y: 130, h: 48 },
  kind: { y: 186, h: 104 },
  tags: { y: 298, h: 56 },
  content: { y: 362, h: 116 },
  sig: { y: 486, h: 44 },
};
export const ROW_X = 18;
export const ROW_W = CARD_W - ROW_X * 2;
export const BADGE = { x: 150, y: 196, w: 214, h: 84 };

export interface CardProps {
  x: number;
  y: number;
  s?: number;
  opacity?: number;
  /** per-field brightness 0..1 (field name → value); unlisted fields sit at `base` */
  lit?: Partial<Record<Field, number>>;
  base?: number;
  kind?: string;
  /** vertical squash of the kind number, for a split-flap flip (1 = flat) */
  flip?: number;
  kindGlow?: number;
  /** content drawn inside the content row, in row-local coordinates (0,0 = row top-left, ROW_W × 116) */
  content?: ReactNode;
  tags?: ReactNode;
  labels?: number;
  rim?: number;
  rimColor?: string;
  kindScale?: number;
  kindHollow?: boolean;
  /** drawn on top, in card-local coordinates */
  children?: ReactNode;
}

export function EventCard({
  x, y, s = 1, opacity = 1, lit = {}, base = 0.55, kind = '1', flip = 1, kindGlow = 0, content, tags,
  labels = 1, rim = 0, rimColor = TEAL, kindScale = 1, kindHollow = false, children,
}: CardProps) {
  if (opacity <= 0.003) return null;
  const ox = -CARD_W / 2;
  const oy = -CARD_H / 2;
  const row = (f: Field) => {
    const r = ROWS[f];
    const b = lit[f] ?? base;
    const isKind = f === 'kind';
    return (
      <g key={f} opacity={0.35 + 0.65 * b}>
        <rect
          x={ROW_X}
          y={r.y}
          width={ROW_W}
          height={r.h}
          rx={10}
          fill={ROW_FILL}
          stroke={isKind ? TEAL : LINE}
          strokeOpacity={isKind ? 0.5 + 0.5 * b : 0.18 + 0.5 * Math.max(0, b - 0.55)}
          strokeWidth={isKind ? 2 : 1.5}
        />
        <Txt x={ROW_X + 16} y={r.y + (isKind ? 60 : r.h / 2 + 8)} size={22} mono weight={500} anchor="start" color={isKind ? TEAL_LIT : DIM} opacity={labels} halo={false}>
          {f}
        </Txt>
        {f === 'id' && <Marks x={150} y={r.y + r.h / 2} w={214} seed={11} color={LINE} opacity={0.55} />}
        {f === 'pubkey' && <Marks x={150} y={r.y + r.h / 2} w={214} seed={23} color={LINE} opacity={0.55} />}
        {f === 'created_at' && <Marks x={190} y={r.y + r.h / 2} w={174} seed={37} color={LINE} opacity={0.55} />}
        {f === 'sig' && <Marks x={150} y={r.y + r.h / 2} w={214} seed={53} color={LINE} opacity={0.55} />}
        {f === 'tags' && (tags ?? <Marks x={150} y={r.y + r.h / 2} w={214} seed={71} color={LINE} opacity={0.55} />)}
        {f === 'content' && <g transform={`translate(${ROW_X}, ${r.y})`}>{content}</g>}
      </g>
    );
  };
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`} opacity={opacity}>
      {rim > 0.003 && (
        <rect x={ox - 10} y={oy - 10} width={CARD_W + 20} height={CARD_H + 20} rx={30} fill="none" stroke={rimColor} strokeWidth={6} opacity={0.35 * rim} />
      )}
      <rect x={ox} y={oy + 10} width={CARD_W} height={CARD_H} rx={24} fill="#000" opacity={0.35} />
      <rect x={ox} y={oy} width={CARD_W} height={CARD_H} rx={24} fill="url(#nips-an-app-on-every-kind-card)" stroke={TEAL} strokeOpacity={0.55} strokeWidth={2.5} />
      <rect x={ox + 3} y={oy + 3} width={CARD_W - 6} height={CARD_H / 2} rx={22} fill="#fff" opacity={0.025} />
      <g transform={`translate(${ox}, ${oy})`}>
        {FIELDS.map(row)}
        <g transform={`translate(${BADGE.x + BADGE.w / 2}, ${BADGE.y + BADGE.h / 2}) scale(${kindScale}) translate(${-(BADGE.x + BADGE.w / 2)}, ${-(BADGE.y + BADGE.h / 2)})`}>
          <KindBadge x={BADGE.x + BADGE.w / 2} y={BADGE.y + BADGE.h / 2} w={BADGE.w} h={BADGE.h} kind={kind} flip={flip} glow={kindGlow} bright={lit.kind ?? base} hollow={kindHollow} />
        </g>
        {children}
      </g>
    </g>
  );
}

/** The rounded kind badge: a big teal number. Placed by its centre. */
export function KindBadge({
  x, y, w, h, kind, flip = 1, glow = 0, bright = 1, size, color = TEAL, opacity = 1, hollow = false,
}: {
  x: number; y: number; w: number; h: number; kind: string; flip?: number; glow?: number; bright?: number;
  size?: number; color?: string; opacity?: number; hollow?: boolean;
}) {
  if (opacity <= 0.003) return null;
  const fs = size ?? Math.min(h * 0.72, (w * 1.55) / Math.max(1, kind.length));
  if (kind === '') {
    return (
      <g opacity={opacity}>
        {glow > 0.01 && <Glow x={x} y={y} r={w * 0.9} color={color} opacity={glow} />}
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2.6} fill={hollow ? 'none' : 'url(#nips-an-app-on-every-kind-badge)'} stroke={color} strokeWidth={hollow ? 3 : 2.5} strokeDasharray={hollow ? '10 8' : undefined} opacity={0.55 + 0.45 * bright} />
        {[-1, 0, 1].map((i) => (
          <circle key={i} cx={x + i * h * 0.3} cy={y} r={h * 0.07} fill="#e9fffb" opacity={0.5} />
        ))}
      </g>
    );
  }
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow x={x} y={y} r={w * 0.9} color={color} opacity={glow} />}
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={h / 2.6}
        fill={hollow ? 'none' : 'url(#nips-an-app-on-every-kind-badge)'}
        stroke={color}
        strokeWidth={hollow ? 3 : 2.5}
        strokeDasharray={hollow ? '10 8' : undefined}
        opacity={0.55 + 0.45 * bright}
      />
      <g transform={`translate(${x}, ${y}) scale(1, ${Math.max(0.02, flip)})`}>
        <text
          x={0}
          y={fs * 0.35}
          fontSize={fs}
          fontFamily={MONO}
          fontWeight={700}
          textAnchor="middle"
          fill={hollow ? color : '#e9fffb'}
          opacity={0.6 + 0.4 * bright}
        >
          {kind}
        </text>
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------
// A small event card: a kind badge and a few tag rows. Used where many events share the stage.
// Placed by its centre; w × h in stage units.
// ---------------------------------------------------------------------------
export function MiniCard({
  x, y, w, h, kind, color = TEAL, opacity = 1, rows = [], lit = 0, s = 1, badgeH,
}: {
  x: number; y: number; w: number; h: number; kind: string; color?: string; opacity?: number;
  rows?: { k: string; v: ReactNode; on?: number }[]; lit?: number; s?: number; badgeH?: number;
}) {
  if (opacity <= 0.003) return null;
  const bh = badgeH ?? Math.min(64, h * 0.3);
  const rowH = rows.length ? (h - bh - 40) / rows.length : 0;
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`} opacity={opacity}>
      {lit > 0.01 && <Glow x={0} y={0} r={Math.max(w, h) * 0.75} color={color} opacity={lit} />}
      <rect x={-w / 2} y={-h / 2 + 8} width={w} height={h} rx={18} fill="#000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={18} fill="url(#nips-an-app-on-every-kind-card)" stroke={color} strokeWidth={2.5} strokeOpacity={0.6 + 0.4 * lit} />
      <KindBadge x={0} y={-h / 2 + 14 + bh / 2} w={w - 28} h={bh} kind={kind} color={color} />
      {rows.map((r, i) => {
        const ry = -h / 2 + bh + 26 + i * rowH;
        const on = r.on ?? 1;
        if (on <= 0.003) return null;
        return (
          <g key={i} opacity={on}>
            <rect x={-w / 2 + 14} y={ry} width={w - 28} height={rowH - 8} rx={8} fill={ROW_FILL} />
            <Txt x={-w / 2 + 28} y={ry + (rowH - 8) / 2 + 8} size={22} mono anchor="start" color={DIM} weight={500} halo={false}>
              {r.k}
            </Txt>
            <g transform={`translate(${-w / 2 + 64}, ${ry + (rowH - 8) / 2})`}>{r.v}</g>
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The kind number line: 0 … 65535, drawn to scale between x0 and x1.
// ---------------------------------------------------------------------------
export const kindX = (k: number, x0: number, x1: number): number => x0 + (k / KIND_MAX) * (x1 - x0);

export function NumberLine({
  x0, x1, y, draw = 1, opacity = 1, ends = 1, ticks = 1, tickLabels = 0, glow = 0,
}: { x0: number; x1: number; y: number; draw?: number; opacity?: number; ends?: number; ticks?: number; tickLabels?: number; glow?: number }) {
  if (opacity <= 0.003 || draw <= 0.001) return null;
  const xe = lerp(x0, x1, draw);
  const marks = [1000, 10000, 20000, 30000, 40000];
  return (
    <g opacity={opacity}>
      <line x1={x0} y1={y} x2={xe} y2={y} stroke={LINE} strokeWidth={16} strokeLinecap="round" opacity={0.08 + 0.12 * glow} />
      <line x1={x0} y1={y} x2={xe} y2={y} stroke={LINE} strokeWidth={4} strokeLinecap="round" />
      {marks.map((m) => {
        const mx = kindX(m, x0, x1);
        if (mx > xe) return null;
        return (
          <g key={m} opacity={ticks}>
            <line x1={mx} y1={y - 9} x2={mx} y2={y + 9} stroke={LINE} strokeWidth={2} />
            {m >= 10000 && (
              <Txt x={mx} y={y + 40} size={20} mono color={DIM} weight={500} opacity={tickLabels}>
                {String(m)}
              </Txt>
            )}
          </g>
        );
      })}
      <line x1={x0} y1={y - 14} x2={x0} y2={y + 14} stroke={LINE} strokeWidth={3} />
      {draw > 0.98 && <line x1={x1} y1={y - 14} x2={x1} y2={y + 14} stroke={LINE} strokeWidth={3} />}
      <Txt x={x0} y={y + 48} size={30} mono color={INK} weight={600} opacity={ends}>0</Txt>
      <Txt x={x1} y={y + 48} size={30} mono color={INK} weight={600} opacity={ends * seg(draw, 0.9, 1)}>65535</Txt>
    </g>
  );
}

// ---------------------------------------------------------------------------
// The relay: a violet rounded box with a plug on its left edge and a slot.
// ---------------------------------------------------------------------------
export function Relay({
  x, y, w = 200, h = 96, opacity = 1, glow = 0, label, labelSize = 26, children,
}: { x: number; y: number; w?: number; h?: number; opacity?: number; glow?: number; label?: string; labelSize?: number; children?: ReactNode }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow x={x} y={y} r={w * 0.8} color={VIOLET} opacity={glow} />}
      {/* plug */}
      <g transform={`translate(${x - w / 2}, ${y})`}>
        <line x1={-34} y1={0} x2={-14} y2={0} stroke={VIOLET} strokeWidth={4} strokeLinecap="round" />
        <rect x={-16} y={-13} width={16} height={26} rx={4} fill={VIOLET} />
        <line x1={-24} y1={-7} x2={-16} y2={-7} stroke={VIOLET} strokeWidth={3} />
        <line x1={-24} y1={7} x2={-16} y2={7} stroke={VIOLET} strokeWidth={3} />
      </g>
      <rect x={x - w / 2} y={y - h / 2 + 6} width={w} height={h} rx={20} fill="#000" opacity={0.3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={20} fill="url(#nips-an-app-on-every-kind-relay)" stroke={VIOLET} strokeWidth={2.5} />
      {/* the slot */}
      <rect x={x - w * 0.36} y={y - 7} width={w * 0.72} height={14} rx={7} fill="#0b0820" stroke={VIOLET} strokeOpacity={0.5} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + w / 2 - 22 - i * 16} cy={y - h / 2 + 18} r={4} fill={VIOLET} opacity={0.4 + 0.2 * i} />
      ))}
      {children}
      {label && (
        <Txt x={x} y={y + h / 2 + labelSize + 10} size={labelSize} color={VIOLET}>
          {label}
        </Txt>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The key stamp: a round amber wax seal with a key in it.
// ---------------------------------------------------------------------------
export function KeyStamp({ x, y, r = 46, opacity = 1, rot = 0 }: { x: number; y: number; r?: number; opacity?: number; rot?: number }) {
  if (opacity <= 0.003) return null;
  const n = 14;
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r * 0.9;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  const k = r / 46;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rot})`} opacity={opacity}>
      <polygon points={pts.join(' ')} fill="url(#nips-an-app-on-every-kind-seal)" stroke="#92400e" strokeWidth={1.5} transform="translate(0, 4)" opacity={0.4} />
      <polygon points={pts.join(' ')} fill="url(#nips-an-app-on-every-kind-seal)" stroke="#b45309" strokeWidth={1.5} />
      <circle r={r * 0.68} fill="none" stroke="#92400e" strokeWidth={2} opacity={0.55} />
      <g transform={`scale(${k})`} stroke="#78350f" strokeWidth={5} strokeLinecap="round" fill="none">
        <circle cx={-10} cy={0} r={10} />
        <line x1={0} y1={0} x2={22} y2={0} />
        <line x1={16} y1={0} x2={16} y2={9} />
        <line x1={22} y1={0} x2={22} y2={7} />
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------
export function Phone({
  x, y, w = 150, h = 280, opacity = 1, children, glow = 0, color = INK,
}: { x: number; y: number; w?: number; h?: number; opacity?: number; children?: ReactNode; glow?: number; color?: string }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow x={x} y={y} r={h * 0.6} color={TEAL} opacity={glow} />}
      <rect x={x - w / 2} y={y - h / 2 + 8} width={w} height={h} rx={26} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={26} fill="#1b2433" stroke={color} strokeOpacity={0.7} strokeWidth={3} />
      <rect x={x - w / 2 + 10} y={y - h / 2 + 26} width={w - 20} height={h - 52} rx={10} fill="url(#nips-an-app-on-every-kind-screen)" />
      <rect x={x - 18} y={y - h / 2 + 10} width={36} height={6} rx={3} fill={color} opacity={0.4} />
      <g transform={`translate(${x}, ${y})`}>{children}</g>
    </g>
  );
}

export function Server({
  x, y, w = 150, h = 190, opacity = 1, color = LINE, glow = 0,
}: { x: number; y: number; w?: number; h?: number; opacity?: number; color?: string; glow?: number }) {
  if (opacity <= 0.003) return null;
  const n = 3;
  const uh = (h - 24) / n;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <Glow x={x} y={y} r={h * 0.7} color={color} opacity={glow} />}
      {Array.from({ length: n }, (_, i) => {
        const yy = y - h / 2 + i * (uh + 12);
        return (
          <g key={i}>
            <rect x={x - w / 2} y={yy} width={w} height={uh} rx={10} fill="#1a2232" stroke={color} strokeWidth={2.5} />
            <circle cx={x - w / 2 + 22} cy={yy + uh / 2} r={6} fill={color} opacity={0.8} />
            <line x1={x - w / 2 + 44} y1={yy + uh / 2} x2={x + w / 2 - 20} y2={yy + uh / 2} stroke={color} strokeWidth={3} opacity={0.35} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

export function Avatar({ x, y, r = 22, color = INK, opacity = 1 }: { x: number; y: number; r?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="#1b2433" stroke={color} strokeWidth={2.5} />
      <circle cx={x} cy={y - r * 0.22} r={r * 0.32} fill={color} />
      <path d={`M ${x - r * 0.58} ${y + r * 0.62} Q ${x} ${y - r * 0.08} ${x + r * 0.58} ${y + r * 0.62}`} fill={color} />
    </g>
  );
}

export function Heart({ x, y, s = 1, color = RED, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <path
      transform={`translate(${x}, ${y}) scale(${s})`}
      d="M 0 14 C -26 -4 -20 -24 -8 -24 C -2 -24 0 -18 0 -16 C 0 -18 2 -24 8 -24 C 20 -24 26 -4 0 14 Z"
      fill={color}
      stroke="#fff"
      strokeOpacity={0.3}
      strokeWidth={1.5}
      opacity={opacity}
    />
  );
}

export function Bolt({ x, y, s = 1, color = AMBER, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <path
      transform={`translate(${x}, ${y}) scale(${s})`}
      d="M 4 -26 L -14 4 L -2 4 L -6 26 L 14 -6 L 2 -6 Z"
      fill={color}
      stroke="#fff"
      strokeOpacity={0.3}
      strokeWidth={1.5}
      opacity={opacity}
    />
  );
}

/** A pin marking a lasting address. Its tip is at (x, y). */
export function Pin({ x, y, s = 1, color = TEAL, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`} opacity={opacity}>
      <path d="M 0 0 C -6 -12 -14 -18 -14 -28 A 14 14 0 1 1 14 -28 C 14 -18 6 -12 0 0 Z" fill={color} stroke="#fff" strokeOpacity={0.35} strokeWidth={1.5} />
      <circle cx={0} cy={-28} r={5} fill="#0a1220" />
    </g>
  );
}

export function Padlock({ x, y, s = 1, closed = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; closed?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  const lift = (1 - closed) * 12;
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`} opacity={opacity}>
      <path d={`M -10 ${-4 - lift} L -10 ${-14 - lift} A 10 10 0 0 1 10 ${-14 - lift} L 10 ${-4 - lift * (closed > 0.5 ? 1 : 0) - (1 - closed) * 0}`} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      <rect x={-15} y={-6} width={30} height={24} rx={5} fill={color} />
      <circle cx={0} cy={5} r={3.5} fill="#0a1220" />
    </g>
  );
}

/** A paper document with a few written lines; fills from the top as `fill` goes 0 → 1. */
export function DocCard({
  x, y, w = 110, h = 140, fill = 1, opacity = 1, color = INK, lines,
}: { x: number; y: number; w?: number; h?: number; fill?: number; opacity?: number; color?: string; lines?: string[] }) {
  if (opacity <= 0.003) return null;
  const n = lines?.length ?? 5;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2 + 6} width={w} height={h} rx={10} fill="#000" opacity={0.3} />
      <path
        d={`M ${x - w / 2} ${y - h / 2 + 10} q 0 -10 10 -10 L ${x + w / 2 - 24} ${y - h / 2} L ${x + w / 2} ${y - h / 2 + 24} L ${x + w / 2} ${y + h / 2 - 10} q 0 10 -10 10 L ${x - w / 2 + 10} ${y + h / 2} q -10 0 -10 -10 Z`}
        fill="#e8eef6"
        stroke={color}
        strokeWidth={2}
      />
      <path d={`M ${x + w / 2 - 24} ${y - h / 2} L ${x + w / 2 - 24} ${y - h / 2 + 24} L ${x + w / 2} ${y - h / 2 + 24}`} fill="#c3ccd8" />
      {Array.from({ length: n }, (_, i) => {
        const u = clamp(fill * (n + 1) - i);
        const ly = y - h / 2 + 34 + i * ((h - 50) / Math.max(1, n - 1 || 1));
        if (lines) {
          return (
            <text key={i} x={x - w / 2 + 14} y={ly + 7} fontSize={20} fontFamily={MONO} fontWeight={700} fill="#1e293b" opacity={u}>
              {lines[i]}
            </text>
          );
        }
        const lw = Math.max(0, (w - 30) * (i === n - 1 ? 0.55 : 0.75 + 0.25 * hash01(i, 3)) * u);
        if (lw < 1) return null;
        return <rect key={i} x={x - w / 2 + 14} y={ly} width={lw} height={8} rx={4} fill="#475569" />;
      })}
    </g>
  );
}

export function Cross({ x, y, r = 30, color = RED, opacity = 1, width = 7, draw = 1 }: { x: number; y: number; r?: number; color?: string; opacity?: number; width?: number; draw?: number }) {
  if (opacity <= 0.003) return null;
  const a = clamp(draw * 2);
  const b = clamp(draw * 2 - 1);
  return (
    <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

export function Check({ x, y, r = 18, color = GREEN, opacity = 1, draw = 1, width = 6 }: { x: number; y: number; r?: number; color?: string; opacity?: number; draw?: number; width?: number }) {
  if (opacity <= 0.003 || draw <= 0.001) return null;
  const pts: [number, number][] = [
    [x - r * 0.8, y],
    [x - r * 0.2, y + r * 0.6],
    [x + r * 0.9, y - r * 0.7],
  ];
  const len1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
  const len2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
  const L = len1 + len2;
  return (
    <polyline
      points={pts.map((p) => p.join(',')).join(' ')}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={`${L * draw} ${L}`}
      opacity={opacity}
    />
  );
}

/** A straight arrow from (x1,y1) to (x2,y2), drawn to `draw` of its length. */
export function Arrow({
  x1, y1, x2, y2, color = INK, width = 4, draw = 1, opacity = 1, head = 14, dash,
}: { x1: number; y1: number; x2: number; y2: number; color?: string; width?: number; draw?: number; opacity?: number; head?: number; dash?: string }) {
  if (opacity <= 0.003 || draw <= 0.001) return null;
  const ex = lerp(x1, x2, draw);
  const ey = lerp(y1, y2, draw);
  const a = Math.atan2(y2 - y1, x2 - x1);
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={ex - Math.cos(a) * head * 0.6} y2={ey - Math.sin(a) * head * 0.6} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <path
        d={`M ${ex} ${ey} L ${ex - Math.cos(a - 0.45) * head} ${ey - Math.sin(a - 0.45) * head} L ${ex - Math.cos(a + 0.45) * head} ${ey - Math.sin(a + 0.45) * head} Z`}
        fill={color}
      />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Registered kinds gathered into colonies on a number line from x0 to x1 at height ly:
// kinds closer than `gap` px share a colony, packed as a sunflower just above the line.
// ---------------------------------------------------------------------------
export interface Colony {
  cx: number;
  cy: number;
  r: number;
  dots: { x: number; y: number; k: number }[];
  first: number;
}
export function colonies(x0: number, x1: number, ly: number, gap = 44, pitch = 10.5): Colony[] {
  const kx = (k: number) => kindX(k, x0, x1);
  const sorted = [...REGISTERED].sort((a, b) => a - b);
  const groups: number[][] = [];
  sorted.forEach((k) => {
    const g = groups[groups.length - 1];
    if (g && kx(k) - kx(g[g.length - 1]) < gap) g.push(k);
    else groups.push([k]);
  });
  return groups.map((g) => {
    const mean = g.reduce((a, b) => a + b, 0) / g.length;
    const r = pitch * Math.sqrt(g.length) * 0.62 + 6;
    const cx = kx(mean);
    const cy = ly - 12 - r;
    const dots = g.map((k, i) => {
      const rr = pitch * 0.62 * Math.sqrt(i + 0.5);
      const a = i * 2.39996;
      return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, k };
    });
    return { cx, cy, r, dots, first: sorted.indexOf(g[0]) };
  });
}
