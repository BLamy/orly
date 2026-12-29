// Recordings Become Practice — the recurring cast: the tape and its ticks, the green cut, the page card,
// the example card's slots, the grey question mark, the red leak and its ×, plus small shared drawing helpers.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ───────────── palette (the plan's look.cast) ─────────────
export const AMBER = '#fbbf24'; // the tape, the recording
export const AMBER_HI = '#fde68a';
export const AMBER_LO = '#b45309';
export const GREEN = '#4ade80'; // the cut, the label, "right"
export const RED = '#f87171'; // the leak, trouble
export const BLUE = '#60a5fa'; // the example card, the model
export const BLUE_HI = '#bfdbfe';
export const GREY = '#94a3b8'; // the question mark, unknown
export const PAPER = '#e2e8f0'; // the page card
export const INK = '#f1f5f9'; // text
export const TEAL = '#2dd4bf'; // Replay's input tape
export const VIOLET = '#c4b5fd'; // the teacher (chapter 3)
export const NIGHT = '#0b1220';

export const UI = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────── maths ─────────────
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const t = clamp(u);
  return t * t * (3 - 2 * t);
};
/** 0 → 1 as v goes from a to b */
export const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
/** progress of item i of n from one channel p in 0..1 */
export const stagger = (p: number, i: number, n: number, spread = 1.5) => clamp(p * (n + spread) - i, 0, 1);
/** approximate width of a line of UI text */
export const textW = (s: string, size: number) => s.length * size * 0.56;

// ───────────── text ─────────────
export function T({
  x, y, size = 28, color = INK, weight = 500, anchor = 'start', o = 1, family = UI, children, italic,
}: {
  x: number; y: number; size?: number; color?: string; weight?: number; anchor?: 'start' | 'middle' | 'end';
  o?: number; family?: string; children: ReactNode; italic?: boolean;
}) {
  if (o < 0.01) return null;
  return (
    <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight} textAnchor={anchor} opacity={o}
      fontFamily={family} fontStyle={italic ? 'italic' : undefined}>
      {children}
    </text>
  );
}

// ───────────── shared gradients ─────────────
export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-tick`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={AMBER_HI} />
        <stop offset="0.45" stopColor={AMBER} />
        <stop offset="1" stopColor={AMBER_LO} />
      </linearGradient>
      <linearGradient id={`${id}-tape`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a1f0a" />
        <stop offset="0.5" stopColor="#17120a" />
        <stop offset="1" stopColor="#0d0a05" />
      </linearGradient>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#1e293b" />
        <stop offset="1" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id={`${id}-blue`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#13233f" />
        <stop offset="1" stopColor="#0a1426" />
      </linearGradient>
      <linearGradient id={`${id}-green-tag`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#14532d" />
        <stop offset="1" stopColor="#0b2e1a" />
      </linearGradient>
      <radialGradient id={`${id}-glow-amber`}>
        <stop offset="0" stopColor={AMBER} stopOpacity="0.35" />
        <stop offset="1" stopColor={AMBER} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glow-green`}>
        <stop offset="0" stopColor={GREEN} stopOpacity="0.45" />
        <stop offset="1" stopColor={GREEN} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glow-blue`}>
        <stop offset="0" stopColor={BLUE} stopOpacity="0.3" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-glow-red`}>
        <stop offset="0" stopColor={RED} stopOpacity="0.45" />
        <stop offset="1" stopColor={RED} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-cut`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={GREEN} stopOpacity="0" />
        <stop offset="0.12" stopColor={GREEN} stopOpacity="1" />
        <stop offset="0.88" stopColor={GREEN} stopOpacity="1" />
        <stop offset="1" stopColor={GREEN} stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

export function Glow({ id, x, y, r, color, o = 1 }: { id: string; x: number; y: number; r: number; color: 'amber' | 'green' | 'blue' | 'red'; o?: number }) {
  if (o < 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-glow-${color})`} opacity={o} />;
}

// ───────────── the tape ─────────────
/** A strip of film: dark band, amber rims, sprocket holes. `draw` reveals it left to right; `sheen` (0..1)
 *  slides a soft light along it. */
export function TapeBand({
  id, x0, x1, y, h = 60, draw = 1, o = 1, sheen = 0, color = AMBER,
}: { id: string; x0: number; x1: number; y: number; h?: number; draw?: number; o?: number; sheen?: number; color?: string }) {
  if (o < 0.01 || draw < 0.005) return null;
  const xe = lerp(x0, x1, draw);
  const holes: ReactNode[] = [];
  for (let x = x0 + 14; x < xe - 8; x += 26) {
    holes.push(<rect key={`t${x}`} x={x} y={y - h / 2 + 5} width={10} height={6} rx={1.5} fill={color} opacity={0.32} />);
    holes.push(<rect key={`b${x}`} x={x} y={y + h / 2 - 11} width={10} height={6} rx={1.5} fill={color} opacity={0.32} />);
  }
  const sx = lerp(x0 - 120, x1 + 120, sheen % 1);
  return (
    <g opacity={o}>
      <rect x={x0} y={y - h / 2} width={xe - x0} height={h} rx={8} fill={`url(#${id}-tape)`} />
      <line x1={x0 + 4} x2={xe - 4} y1={y - h / 2} y2={y - h / 2} stroke={color} strokeWidth={2.5} strokeOpacity={0.85} />
      <line x1={x0 + 4} x2={xe - 4} y1={y + h / 2} y2={y + h / 2} stroke={color} strokeWidth={2.5} strokeOpacity={0.55} />
      {holes}
      {sx > x0 && sx < xe && (
        <rect x={sx - 60} y={y - h / 2 + 2} width={120} height={h - 4} fill={color} opacity={0.07} rx={6} />
      )}
    </g>
  );
}

/** One event on the tape. `solid` 1 = filled amber (it has happened), 0 = hollow and dashed (not yet). */
export function Tick({
  id, x, y, w = 30, h = 70, solid = 1, color = AMBER, o = 1, s = 1, lift = 0,
}: { id: string; x: number; y: number; w?: number; h?: number; solid?: number; color?: string; o?: number; s?: number; lift?: number }) {
  if (o < 0.01 || s < 0.01) return null;
  const ww = w * s;
  const hh = h * s;
  const fillUrl = color === AMBER ? `url(#${id}-tick)` : color;
  return (
    <g opacity={o} transform={`translate(0 ${-lift})`}>
      {solid > 0.01 && (
        <rect x={x - ww / 2} y={y - hh / 2} width={ww} height={hh} rx={6 * s} fill={fillUrl} opacity={solid} />
      )}
      {solid > 0.01 && (
        <rect x={x - ww / 2 + 4 * s} y={y - hh / 2 + 4 * s} width={ww * 0.28} height={hh - 8 * s} rx={3 * s} fill="#fff" opacity={0.22 * solid} />
      )}
      <rect x={x - ww / 2} y={y - hh / 2} width={ww} height={hh} rx={6 * s} fill="none" stroke={color}
        strokeWidth={3} strokeDasharray={solid > 0.6 ? undefined : '7 5'} opacity={1 - solid * 0.4} />
    </g>
  );
}

/** The playhead: a thin bright needle with a cap. */
export function Playhead({ x, y, h = 120, o = 1, color = INK }: { x: number; y: number; h?: number; o?: number; color?: string }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o}>
      <line x1={x} x2={x} y1={y - h / 2} y2={y + h / 2} stroke={color} strokeWidth={3} />
      <path d={`M${x - 11},${y - h / 2 - 14} L${x + 11},${y - h / 2 - 14} L${x},${y - h / 2} Z`} fill={color} />
    </g>
  );
}

/** The green cut: a tall bright line with a glow. */
export function Cut({ id, x, y0, y1, grow = 1, o = 1 }: { id: string; x: number; y0: number; y1: number; grow?: number; o?: number }) {
  if (o < 0.01 || grow < 0.01) return null;
  const top = lerp(y1, y0, grow);
  return (
    <g opacity={o}>
      <rect x={x - 14} y={top} width={28} height={y1 - top} fill={GREEN} opacity={0.08} rx={14} />
      <rect x={x - 2.5} y={top} width={5} height={y1 - top} fill={`url(#${id}-cut)`} />
    </g>
  );
}

// ───────────── marks ─────────────
export function Cross({ x, y, r = 18, o = 1, color = RED, w = 6 }: { x: number; y: number; r?: number; o?: number; color?: string; w?: number }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o} stroke={color} strokeWidth={w} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x + r} y2={y + r} />
      <line x1={x - r} y1={y + r} x2={x + r} y2={y - r} />
    </g>
  );
}

export function Check({ x, y, r = 18, o = 1, color = GREEN, w = 6, draw = 1 }: { x: number; y: number; r?: number; o?: number; color?: string; w?: number; draw?: number }) {
  if (o < 0.01) return null;
  const len = r * 3.2;
  return (
    <path d={`M${x - r},${y} L${x - r * 0.3},${y + r * 0.7} L${x + r},${y - r * 0.8}`} fill="none" stroke={color}
      strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o}
      strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
  );
}

/** A pill with a word in it. */
export function Tag({
  x, y, text, size = 26, color = INK, fill = NIGHT, stroke, o = 1, anchor = 'middle', dashed, weight = 600, padX = 18, h,
}: {
  x: number; y: number; text: string; size?: number; color?: string; fill?: string; stroke?: string; o?: number;
  anchor?: 'start' | 'middle' | 'end'; dashed?: boolean; weight?: number; padX?: number; h?: number;
}) {
  if (o < 0.01) return null;
  const w = textW(text, size) + padX * 2;
  const hh = h ?? size * 1.7;
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <g opacity={o}>
      <rect x={left} y={y - hh / 2} width={w} height={hh} rx={hh / 2} fill={fill} stroke={stroke ?? color}
        strokeWidth={2.5} strokeDasharray={dashed ? '8 6' : undefined} />
      <text x={left + w / 2} y={y + size * 0.36} fontSize={size} fill={color} fontWeight={weight} textAnchor="middle" fontFamily={UI}>
        {text}
      </text>
    </g>
  );
}

/** A dashed or solid slot of the example card with its name in the corner. */
export function Slot({
  x, y, w, h, label, color = BLUE, dashed, o = 1, labelSize = 22, children, fill = 'rgba(96,165,250,0.06)',
}: {
  x: number; y: number; w: number; h: number; label?: string; color?: string; dashed?: boolean; o?: number;
  labelSize?: number; children?: ReactNode; fill?: string;
}) {
  if (o < 0.01) return null;
  return (
    <g opacity={o}>
      <rect x={x} y={y} width={w} height={h} rx={12} fill={fill} stroke={color} strokeWidth={2.2}
        strokeDasharray={dashed ? '9 7' : undefined} strokeOpacity={0.85} />
      {label && <T x={x + 14} y={y + labelSize + 6} size={labelSize} color={color} weight={600}>{label}</T>}
      {children}
    </g>
  );
}

/** A dashed arrow along a quadratic curve, drawn up to `draw`. */
export function CurveArrow({
  x1, y1, cx, cy, x2, y2, draw = 1, color = RED, o = 1, dashed = true, w = 4, head = true,
}: {
  x1: number; y1: number; cx: number; cy: number; x2: number; y2: number; draw?: number; color?: string; o?: number;
  dashed?: boolean; w?: number; head?: boolean;
}) {
  if (o < 0.01 || draw < 0.01) return null;
  // sample the curve up to `draw`
  const pts: string[] = [];
  const n = 28;
  let ex = x1, ey = y1, px = x1, py = y1;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * draw;
    const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    px = ex; py = ey;
    ex = a * x1 + b * cx + c * x2;
    ey = a * y1 + b * cy + c * y2;
    pts.push(`${i === 0 ? 'M' : 'L'}${ex.toFixed(1)},${ey.toFixed(1)}`);
  }
  const ang = Math.atan2(ey - py, ex - px);
  const hs = 14;
  return (
    <g opacity={o}>
      <path d={pts.join(' ')} fill="none" stroke={color} strokeWidth={w} strokeDasharray={dashed ? '10 8' : undefined} strokeLinecap="round" />
      {head && draw > 0.2 && (
        <path d={`M${ex - hs * Math.cos(ang - 0.5)},${ey - hs * Math.sin(ang - 0.5)} L${ex},${ey} L${ex - hs * Math.cos(ang + 0.5)},${ey - hs * Math.sin(ang + 0.5)}`}
          fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </g>
  );
}

// ───────────── the page card ─────────────
/** The made-up profile page, 400 × 280 at s = 1, drawn as it was after `step` events:
 *  1 snapshot · 2 page change (Sign out link appears) · 3 "Sam" typed · 4 Save clicked · 5 field styled · 6 "Saved" toast.
 *  `detail` 1 shows its words; 0 turns it into a word-less thumbnail. */
export const PAGE_W = 400;
export const PAGE_H = 280;
export function PageCard({
  id, x, y, s = 1, step, o = 1, detail = 1, spin, spinColor = AMBER, toastWarn = 0, title = 'made-up example page', glow = 0, few = false,
}: {
  id: string; x: number; y: number; s?: number; step: number; o?: number; detail?: number; spin?: number; spinColor?: string;
  toastWarn?: number; title?: string; glow?: number; few?: boolean;
}) {
  if (o < 0.01) return null;
  const k = (n: number) => smooth(clamp(step - n + 1)); // 0 → 1 as event n happens
  const snap = k(1), change = k(2), typed = k(3), click = k(4), styled = k(5), toast = k(6);
  const d = clamp(detail);
  const f = few ? 0 : d; // the field names, title and link: hidden on the word-light copies
  const bar = (bx: number, by: number, bw: number, bh = 10) => (
    <rect x={bx} y={by} width={bw} height={bh} rx={bh / 2} fill={PAPER} opacity={0.5 * (1 - d)} />
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      {glow > 0.01 && <rect x={-14} y={-14} width={PAGE_W + 28} height={PAGE_H + 28} rx={26} fill="none" stroke={PAPER} strokeWidth={10} opacity={0.08 * glow} />}
      <rect x={0} y={0} width={PAGE_W} height={PAGE_H} rx={16} fill={`url(#${id}-card)`} stroke={PAPER} strokeOpacity={0.55} strokeWidth={2} />
      <rect x={1} y={1} width={PAGE_W - 2} height={36} rx={15} fill="#334155" opacity={0.55} />
      {[0, 1, 2].map((i) => <circle key={i} cx={20 + i * 18} cy={19} r={5.5} fill={[RED, AMBER, GREEN][i]} opacity={0.8} />)}
      <T x={78} y={27} size={24} color="#cbd5e1" weight={500} o={f}>{title}</T>
      {bar(80, 14, 150, 9)}
      <g opacity={snap}>
        {/* Display name */}
        <T x={22} y={68} size={24} color="#cbd5e1" o={f}>Display name</T>
        {few ? <rect x={22} y={58} width={120} height={10} rx={5} fill={PAPER} opacity={0.4} /> : bar(22, 58, 120)}
        <rect x={22} y={78} width={356} height={44} rx={9} fill="#0b1220"
          stroke={styled > 0.01 ? GREEN : '#64748b'} strokeWidth={2 + styled * 1.5} strokeOpacity={0.6 + 0.4 * styled} />
        {styled > 0.01 && <rect x={18} y={74} width={364} height={52} rx={12} fill="none" stroke={GREEN} strokeWidth={6} opacity={0.18 * styled} />}
        <T x={36} y={110} size={28} color={INK} weight={600} o={typed * d}>Sam</T>
        {typed > 0.01 && d < 0.99 && <rect x={36} y={94} width={50} height={12} rx={6} fill={INK} opacity={typed * (1 - d) * 0.8} />}
        {/* Email */}
        <T x={22} y={148} size={24} color="#cbd5e1" o={f}>Email</T>
        {few ? <rect x={22} y={138} width={70} height={10} rx={5} fill={PAPER} opacity={0.4} /> : bar(22, 138, 70)}
        <rect x={22} y={158} width={356} height={44} rx={9} fill="#0b1220" stroke="#64748b" strokeWidth={2} />
        {/* Save */}
        <rect x={22} y={218} width={112} height={44} rx={10}
          fill={click > 0.5 ? '#1d4ed8' : typed > 0.5 ? BLUE : '#334155'} stroke={click > 0.5 ? BLUE_HI : 'none'} strokeWidth={2}
          transform={click > 0.01 && click < 0.99 ? `translate(78 240) scale(${1 - 0.08 * Math.sin(click * Math.PI)}) translate(-78 -240)` : undefined} />
        <T x={78} y={249} size={24} color={typed > 0.5 ? '#0b1220' : '#94a3b8'} weight={700} anchor="middle" o={d}>
          Save
        </T>
        {bar(52, 235, 52)}
        {/* Sign out link: appears with the page change */}
        <g opacity={change}>
          <T x={378} y={249} size={24} color={BLUE_HI} anchor="end" o={f}>Sign out</T>
          <line x1={284} x2={378} y1={255} y2={255} stroke={BLUE_HI} strokeWidth={few ? 3 : 1.5} opacity={few ? 0.8 : d} />
          {bar(300, 236, 76)}
        </g>
        {/* spinner, for the timing story */}
        {spin !== undefined && (
          <g transform={`translate(166 240) rotate(${spin})`}>
            <circle r={18} fill="none" stroke="#475569" strokeWidth={5} />
            <path d="M0,-18 A18,18 0 0 1 18,0" fill="none" stroke={spinColor} strokeWidth={6} strokeLinecap="round" />
          </g>
        )}
        {/* toast */}
        {toast > 0.01 && (
          <g opacity={toast} transform={`translate(0 ${(1 - toast) * 14})`}>
            <rect x={150} y={218} width={118} height={44} rx={22} fill="#14532d" stroke={toastWarn > 0.01 ? RED : GREEN} strokeWidth={2 + toastWarn * 2} />
            <T x={209} y={249} size={24} color={GREEN} weight={700} anchor="middle" o={d}>Saved</T>
            {bar(180, 235, 58)}
          </g>
        )}
      </g>
    </g>
  );
}

/** The big grey question mark: nobody has said what the person wanted. */
export function QMark({ x, y, size = 96, o = 1, color = GREY }: { x: number; y: number; size?: number; o?: number; color?: string }) {
  if (o < 0.01) return null;
  return (
    <text x={x} y={y + size * 0.35} fontSize={size} fill={color} fontWeight={800} textAnchor="middle" fontFamily={UI} opacity={o}>
      ?
    </text>
  );
}

// ───────────── chapter 2 and 3 parts ─────────────

/** A short recording: a piece of the tape with a few event ticks. `squeeze` 1 packs it into a slim chunk. */
export function SessionTape({
  id, cx, cy, w = 150, h = 84, squeeze = 0, o = 1, color = AMBER, glow = 0,
}: { id: string; cx: number; cy: number; w?: number; h?: number; squeeze?: number; o?: number; color?: string; glow?: number }) {
  if (o < 0.01) return null;
  const ww = lerp(w, w * 0.42, squeeze);
  const x = cx - ww / 2;
  const n = 4;
  return (
    <g opacity={o}>
      {glow > 0.01 && <rect x={x - 8} y={cy - h / 2 - 8} width={ww + 16} height={h + 16} rx={14} fill="none" stroke={color} strokeWidth={6} opacity={0.3 * glow} />}
      <rect x={x} y={cy - h / 2} width={ww} height={h} rx={9} fill={`url(#${id}-tape)`} stroke={color} strokeWidth={2.5} />
      {Array.from({ length: Math.max(2, Math.floor(ww / 18)) }, (_, k) => (
        <g key={k}>
          <rect x={x + 7 + k * 18} y={cy - h / 2 + 5} width={8} height={5} rx={1.5} fill={color} opacity={0.35} />
          <rect x={x + 7 + k * 18} y={cy + h / 2 - 10} width={8} height={5} rx={1.5} fill={color} opacity={0.35} />
        </g>
      ))}
      {Array.from({ length: n }, (_, k) => {
        const tx = x + ww * lerp((k + 0.7) / (n + 0.4), 0.2 + k * 0.2, squeeze);
        return <rect key={k} x={tx - lerp(6, 4, squeeze)} y={cy - h * 0.26} width={lerp(12, 8, squeeze)} height={h * 0.52} rx={3} fill={`url(#${id}-tick)`} />;
      })}
    </g>
  );
}

/** A small example card: the chapter 1 card in miniature, with its name. */
export function ExampleTile({
  cx, cy, w = 130, h = 64, name, o = 1, color = BLUE, size = 22, check = 0, glow = 0,
}: { cx: number; cy: number; w?: number; h?: number; name: string; o?: number; color?: string; size?: number; check?: number; glow?: number }) {
  if (o < 0.01) return null;
  const x = cx - w / 2, y = cy - h / 2;
  return (
    <g opacity={o}>
      {glow > 0.01 && <rect x={x - 7} y={y - 7} width={w + 14} height={h + 14} rx={16} fill="none" stroke={color} strokeWidth={6} opacity={0.3 * glow} />}
      <rect x={x} y={y} width={w} height={h} rx={11} fill="#0f1d36" stroke={color} strokeWidth={2.5} />
      <rect x={x + 8} y={y + 8} width={w * 0.22} height={h - 16} rx={4} fill={color} opacity={0.28} />
      <T x={x + w * 0.22 + 16} y={cy + size * 0.36} size={size} color={INK} weight={700}>{name}</T>
      {check > 0.01 && <Check x={x + w - 18} y={cy} r={9} w={4} draw={check} />}
    </g>
  );
}

/** A database drum. */
export function Drum({ cx, cy, w = 54, h = 60, color = INK, o = 1 }: { cx: number; cy: number; w?: number; h?: number; color?: string; o?: number }) {
  if (o < 0.01) return null;
  const rx = w / 2, ry = 9;
  return (
    <g opacity={o} transform={`translate(0 ${(1 - o) * 12})`}>
      <path d={`M${cx - rx},${cy - h / 2} V${cy + h / 2} A${rx},${ry} 0 0 0 ${cx + rx},${cy + h / 2} V${cy - h / 2}`} fill="#1e293b" stroke={color} strokeWidth={2.5} />
      <ellipse cx={cx} cy={cy - h / 2} rx={rx} ry={ry} fill="#334155" stroke={color} strokeWidth={2.5} />
      <path d={`M${cx - rx},${cy - h / 6} A${rx},${ry} 0 0 0 ${cx + rx},${cy - h / 6} M${cx - rx},${cy + h / 6} A${rx},${ry} 0 0 0 ${cx + rx},${cy + h / 6}`} fill="none" stroke={color} strokeWidth={1.5} opacity={0.6} />
    </g>
  );
}

/** A little file with a version on it. */
export function FileIcon({ cx, cy, text = 'v1', o = 1, color = INK }: { cx: number; cy: number; text?: string; o?: number; color?: string }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o}>
      <path d={`M${cx - 24},${cy - 30} H${cx + 10} L${cx + 24},${cy - 16} V${cy + 30} H${cx - 24} Z`} fill="#1e293b" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M${cx + 10},${cy - 30} V${cy - 16} H${cx + 24}`} fill="none" stroke={color} strokeWidth={2} />
      <T x={cx} y={cy + 12} size={22} anchor="middle" color={color} weight={800}>{text}</T>
    </g>
  );
}

export function Lock({ cx, cy, s = 1, color = GREEN, o = 1 }: { cx: number; cy: number; s?: number; color?: string; o?: number }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${cx} ${cy}) scale(${s})`}>
      <path d="M-9,-2 V-10 A9,9 0 0 1 9,-10 V-2" fill="none" stroke={color} strokeWidth={4} />
      <rect x={-14} y={-3} width={28} height={22} rx={4} fill={color} />
    </g>
  );
}

/** a horizontal square bracket over [x1, x2], open downward */
export function Bracket({ x1, x2, y, color = INK, o = 1, h = 14, w = 3.5 }: { x1: number; x2: number; y: number; color?: string; o?: number; h?: number; w?: number }) {
  if (o < 0.01) return null;
  const xm = (x1 + x2) / 2;
  const xe1 = lerp(xm, x1, o), xe2 = lerp(xm, x2, o);
  return <path d={`M${xe1},${y + h} V${y} H${xe2} V${y + h}`} fill="none" stroke={color} strokeWidth={w} strokeLinejoin="round" opacity={clamp(o * 2)} />;
}

/** A weight dial: a gauge from −2.5 to +2.5, its needle at `w`. */
export function Dial({
  cx, cy, r = 40, w, color = BLUE, o = 1, locked = 0,
}: { cx: number; cy: number; r?: number; w: number; color?: string; o?: number; locked?: number }) {
  if (o < 0.01) return null;
  const MAXW = 2.5, SPAN = 135;
  const ang = (Math.max(-MAXW, Math.min(MAXW, w)) / MAXW) * SPAN;
  const pt = (a: number, rr: number) => [cx + rr * Math.sin((a * Math.PI) / 180), cy - rr * Math.cos((a * Math.PI) / 180)];
  const arc = (a0: number, a1: number, rr: number) => {
    const [x0, y0] = pt(a0, rr), [x1, y1] = pt(a1, rr);
    const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
    return `M${x0},${y0} A${rr},${rr} 0 ${large} ${a1 > a0 ? 1 : 0} ${x1},${y1}`;
  };
  const [nx, ny] = pt(ang, r * 0.78);
  return (
    <g opacity={o}>
      <circle cx={cx} cy={cy} r={r + 8} fill={color} opacity={0.07} />
      <circle cx={cx} cy={cy} r={r} fill="#0f1a2e" stroke="#475569" strokeWidth={2} />
      <path d={arc(-SPAN, SPAN, r - 6)} fill="none" stroke="#334155" strokeWidth={6} strokeLinecap="round" />
      {Math.abs(ang) > 0.5 && <path d={arc(0, ang, r - 6)} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" />}
      {[-SPAN, 0, SPAN].map((a) => {
        const [x0, y0] = pt(a, r - 14), [x1, y1] = pt(a, r - 1);
        return <line key={a} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#64748b" strokeWidth={2} />;
      })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill={INK} />
      {locked > 0.01 && <Lock cx={cx + r * 0.72} cy={cy + r * 0.62} s={0.8} color={GREY} o={locked} />}
    </g>
  );
}
