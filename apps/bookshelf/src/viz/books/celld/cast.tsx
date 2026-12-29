// Celld, the recurring cast: the magenta cell with its own drum, the amber request, the node slab, the teal bucket,
// the white owner card, and the output gate. Every chapter renders <CastDefs id="celld-N" /> once and passes the id on.
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

export const C = {
  cell: '#b0277a',
  cellHi: '#e0559f',
  cellLo: '#6e1149',
  cellRim: '#ff9ad0',
  drum: '#f6d7ea',
  drumLo: '#c99ab6',
  req: '#f0a030',
  reqHi: '#ffd27a',
  node: '#6b7f99',
  nodeHi: '#8ea3bf',
  nodeLo: '#26303d',
  bucket: '#1f9d9a',
  bucketHi: '#4fd1cc',
  bucketLo: '#0c4a49',
  card: '#ffffff',
  ink: '#1d2430',
  stop: '#e5484d',
  stopHi: '#ff7b7f',
  ok: '#34d399',
  okHi: '#86efc0',
  muted: '#9aa8bd',
  dim: '#5a6577',
  white: '#ffffff',
} as const;

export const FONT = colors.font;
export const TEXT = colors.TEXT;

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** Progress of u through [a, b], clamped. */
export const seg = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
export const mix = (a: string, b: string, u: number): string => interpolateRgb(a, b)(clamp01(u));
export const ptLerp = (a: { x: number; y: number }, b: { x: number; y: number }, u: number) => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
});

// ---------------------------------------------------------------------------------------------------------------
// Gradients
// ---------------------------------------------------------------------------------------------------------------

export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-cell`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor={C.cellHi} />
        <stop offset="0.55" stopColor={C.cell} />
        <stop offset="1" stopColor={C.cellLo} />
      </linearGradient>
      <linearGradient id={`${id}-celldim`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#6d6a78" />
        <stop offset="1" stopColor="#34323d" />
      </linearGradient>
      <radialGradient id={`${id}-cellglow`}>
        <stop offset="0" stopColor={C.cellHi} stopOpacity={0.45} />
        <stop offset="0.5" stopColor={C.cell} stopOpacity={0.16} />
        <stop offset="1" stopColor={C.cell} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-drum`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={C.drumLo} />
        <stop offset="0.35" stopColor={C.drum} />
        <stop offset="1" stopColor={C.drumLo} />
      </linearGradient>
      <linearGradient id={`${id}-bigdrum`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3a4250" />
        <stop offset="0.35" stopColor="#8c96a8" />
        <stop offset="1" stopColor="#2c333e" />
      </linearGradient>
      <linearGradient id={`${id}-slab`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b4656" />
        <stop offset="1" stopColor="#1c232d" />
      </linearGradient>
      <linearGradient id={`${id}-slablit`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5c6f88" />
        <stop offset="1" stopColor="#2b3646" />
      </linearGradient>
      <linearGradient id={`${id}-bucket`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.bucket} stopOpacity={0.55} />
        <stop offset="1" stopColor={C.bucketLo} stopOpacity={0.85} />
      </linearGradient>
      <linearGradient id={`${id}-bucketin`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#062d2c" />
        <stop offset="1" stopColor="#0d4746" />
      </linearGradient>
      <radialGradient id={`${id}-bucketglow`}>
        <stop offset="0" stopColor={C.bucketHi} stopOpacity={0.35} />
        <stop offset="1" stopColor={C.bucket} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-amber`}>
        <stop offset="0" stopColor={C.req} stopOpacity={0.6} />
        <stop offset="1" stopColor={C.req} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-green`}>
        <stop offset="0" stopColor={C.ok} stopOpacity={0.55} />
        <stop offset="1" stopColor={C.ok} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-red`}>
        <stop offset="0" stopColor={C.stop} stopOpacity={0.55} />
        <stop offset="1" stopColor={C.stop} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-white`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.5} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#e3e8f0" />
      </linearGradient>
    </defs>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------------------------------------------

export function Label({
  x,
  y,
  text,
  size = 30,
  color = TEXT,
  anchor = 'middle',
  o = 1,
  weight = 600,
  mono = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  o?: number;
  weight?: number;
  mono?: boolean;
}) {
  if (o <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={clamp01(o)}
      textAnchor={anchor}
      fontFamily={mono ? FONT.mono : FONT.ui}
      fontWeight={weight}
    >
      {text}
    </text>
  );
}

/** A small rounded tag that says the values beside it are made up. */
export function ExampleTag({
  x,
  y,
  text = 'an example',
  o = 1,
  anchor = 'start',
}: {
  x: number;
  y: number;
  text?: string;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  if (o <= 0.01) return null;
  const w = text.length * 11.2 + 24;
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  return (
    <g opacity={clamp01(o)}>
      <rect x={x0} y={y - 21} width={w} height={30} rx={15} fill="none" stroke={C.muted} strokeWidth={1.5} strokeDasharray="4 4" />
      <text x={x0 + w / 2} y={y} fontSize={21} fill={C.muted} textAnchor="middle" fontFamily={FONT.ui} fontWeight={500}>
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The drum (a SQLite database)
// ---------------------------------------------------------------------------------------------------------------

export function Drum({
  id,
  cx,
  cy,
  rx,
  h,
  o = 1,
  fill,
  top,
  band = true,
}: {
  id: string;
  /** centre of the top ellipse */
  cx: number;
  cy: number;
  rx: number;
  h: number;
  o?: number;
  fill?: string;
  top?: string;
  band?: boolean;
}) {
  if (o <= 0.01 || rx < 0.5) return null;
  const ry = rx * 0.28;
  const body = fill ?? `url(#${id}-drum)`;
  return (
    <g opacity={clamp01(o)}>
      <path
        d={`M${cx - rx},${cy} L${cx - rx},${cy + h} A${rx},${ry} 0 0 0 ${cx + rx},${cy + h} L${cx + rx},${cy} Z`}
        fill={body}
      />
      {band && (
        <path
          d={`M${cx - rx},${cy + h * 0.5} A${rx},${ry} 0 0 0 ${cx + rx},${cy + h * 0.5}`}
          fill="none"
          stroke="#000"
          strokeOpacity={0.22}
          strokeWidth={Math.max(1, rx * 0.05)}
        />
      )}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={top ?? '#ffffff'} fillOpacity={top ? 1 : 0.92} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The cell: a magenta rounded square with its name on top and its own drum, bottom right.
// ---------------------------------------------------------------------------------------------------------------

/** Where CellBox puts its drum: centre of the top ellipse, its radius and height. */
export function drumOf(cx: number, cy: number, s: number, h?: number) {
  const hh = h ?? s;
  const dr = Math.min(s, hh) * 0.15;
  return { cx: cx - s / 2 + s - dr * 1.8, cy: cy - hh / 2 + hh - dr * 2.2, rx: dr, h: dr * 1.05 };
}

export function CellBox({
  id,
  cx,
  cy,
  s,
  h,
  name,
  nameSize,
  o = 1,
  glow = 0,
  dim = 0,
  drum = true,
  drumO = 1,
  ring = 0,
}: {
  id: string;
  cx: number;
  cy: number;
  /** width */
  s: number;
  /** height (defaults to s) */
  h?: number;
  name?: string;
  nameSize?: number;
  o?: number;
  glow?: number;
  /** 0 = magenta, 1 = asleep grey */
  dim?: number;
  drum?: boolean;
  drumO?: number;
  /** a bright outline for the one we are talking about */
  ring?: number;
}) {
  if (o <= 0.01 || s < 1) return null;
  const hh = h ?? s;
  const x = cx - s / 2;
  const y = cy - hh / 2;
  const r = Math.min(s, hh) * 0.17;
  const ns = nameSize ?? Math.max(20, Math.min(36, s * 0.2));
  const dr = Math.min(s, hh) * 0.15;
  return (
    <g opacity={clamp01(o)}>
      {glow > 0.01 && (
        <circle cx={cx} cy={cy} r={Math.max(s, hh) * 0.95} fill={`url(#${id}-cellglow)`} opacity={clamp01(glow)} />
      )}
      <rect x={x} y={y} width={s} height={hh} rx={r} fill={`url(#${id}-cell)`} />
      {dim > 0.01 && <rect x={x} y={y} width={s} height={hh} rx={r} fill={`url(#${id}-celldim)`} opacity={clamp01(dim)} />}
      {s > 50 && <ellipse cx={cx} cy={y + hh * 0.16} rx={s * 0.4} ry={hh * 0.1} fill="#ffffff" opacity={0.07} />}
      <rect
        x={x + 1.5}
        y={y + 1.5}
        width={s - 3}
        height={hh - 3}
        rx={r - 1}
        fill="none"
        stroke={mix(C.cellRim, '#9aa0ad', dim)}
        strokeOpacity={0.55}
        strokeWidth={Math.max(1, s * 0.012)}
      />
      {ring > 0.01 && (
        <rect
          x={x - 7}
          y={y - 7}
          width={s + 14}
          height={hh + 14}
          rx={r + 6}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.9 * clamp01(ring)}
          strokeWidth={3}
        />
      )}
      {name && s >= 60 && (
        <text
          x={cx}
          y={y + ns * 1.15 + s * 0.03}
          fontSize={ns}
          fill="#ffffff"
          textAnchor="middle"
          fontFamily={FONT.ui}
          fontWeight={700}
        >
          {name}
        </text>
      )}
      {drum && (
        <Drum
          id={id}
          cx={x + s - dr * 1.8}
          cy={y + hh - dr * 2.2}
          rx={dr}
          h={dr * 1.05}
          o={drumO}
          band={s > 40}
          fill={dim > 0.5 ? '#9a98a6' : undefined}
        />
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The request: an amber dot with a short tail.
// ---------------------------------------------------------------------------------------------------------------

export function ReqDot({
  id,
  x,
  y,
  r = 16,
  label,
  angle = 0,
  tail = 0,
  o = 1,
  color = C.req,
}: {
  id: string;
  x: number;
  y: number;
  r?: number;
  label?: string;
  /** direction of travel, radians; the tail points the other way */
  angle?: number;
  /** tail length in px */
  tail?: number;
  o?: number;
  color?: string;
}) {
  if (o <= 0.01) return null;
  const tx = x - Math.cos(angle) * tail;
  const ty = y - Math.sin(angle) * tail;
  const nx = -Math.sin(angle) * r * 0.75;
  const ny = Math.cos(angle) * r * 0.75;
  return (
    <g opacity={clamp01(o)}>
      <circle cx={x} cy={y} r={r * 2.6} fill={`url(#${id}-amber)`} />
      {tail > 1 && (
        <path d={`M${x + nx},${y + ny} L${tx},${ty} L${x - nx},${y - ny} Z`} fill={color} opacity={0.45} />
      )}
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.35} fill="#fff" opacity={0.35} />
      {label && (
        <text
          x={x}
          y={y + r * 0.38}
          fontSize={Math.max(20, r * 1.15)}
          fill="#2a1a00"
          textAnchor="middle"
          fontFamily={FONT.ui}
          fontWeight={800}
        >
          {label}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A node: a wide dark slab like a server in a rack.
// ---------------------------------------------------------------------------------------------------------------

export function NodeSlab({
  id,
  x,
  y,
  w,
  h,
  name,
  nameSize = 30,
  lit = 0,
  dead = 0,
  o = 1,
  leds = 0,
  sub,
  subO = 1,
  vents = true,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vents?: boolean;
  name?: string;
  nameSize?: number;
  /** 0..1: slab lights up */
  lit?: number;
  /** 0..1: slab goes dark with a cross */
  dead?: number;
  o?: number;
  /** a phase that makes the little lights blink */
  leds?: number;
  sub?: string;
  subO?: number;
}) {
  if (o <= 0.01) return null;
  const alive = 1 - dead;
  const nLed = 3;
  return (
    <g opacity={clamp01(o)}>
      {lit > 0.01 && (
        <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={14} fill="none" stroke={C.nodeHi} strokeOpacity={0.35 * lit * alive} strokeWidth={8} />
      )}
      <rect x={x} y={y} width={w} height={h} rx={10} fill={`url(#${id}-slab)`} />
      {lit > 0.01 && <rect x={x} y={y} width={w} height={h} rx={10} fill={`url(#${id}-slablit)`} opacity={lit * alive} />}
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke={mix(C.nodeHi, '#3a404a', dead)} strokeWidth={2} />
      <line x1={x + 14} y1={y + 4} x2={x + w - 14} y2={y + 4} stroke="#fff" strokeOpacity={0.14} strokeWidth={2} />
      {/* vents */}
      {vents && Array.from({ length: 6 }, (_, i) => (
        <line
          key={i}
          x1={x + w - 120 + i * 11}
          y1={y + h * 0.3}
          x2={x + w - 120 + i * 11}
          y2={y + h * 0.7}
          stroke="#000"
          strokeOpacity={0.35}
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
      {Array.from({ length: nLed }, (_, i) => {
        const on = alive * (0.45 + 0.55 * Math.max(0, Math.sin(leds * 6.283 + i * 2.1)));
        return <circle key={i} cx={x + w - 46 + i * 13} cy={y + h / 2} r={4} fill={C.ok} opacity={0.25 + 0.75 * on * (dead > 0.5 ? 0 : 1)} />;
      })}
      {name && (
        <text
          x={x + 22}
          y={y + h / 2 + nameSize * 0.36 - (sub ? nameSize * 0.42 : 0)}
          fontSize={nameSize}
          fill={mix('#ffffff', '#6b7280', dead)}
          fontFamily={FONT.ui}
          fontWeight={700}
        >
          {name}
        </text>
      )}
      {sub && subO > 0.01 && (
        <text
          x={x + 22}
          y={y + h / 2 + nameSize * 0.36 + nameSize * 0.55}
          fontSize={22}
          fill={C.muted}
          opacity={clamp01(subO)}
          fontFamily={FONT.ui}
          fontWeight={500}
        >
          {sub}
        </text>
      )}
      {dead > 0.01 && (
        <g opacity={clamp01(dead)}>
          <rect x={x} y={y} width={w} height={h} rx={10} fill="#000" opacity={0.45} />
          <Cross x={x + w / 2} y={y + h / 2} r={Math.min(h * 0.42, 34)} p={clamp01(dead * 1.3)} width={7} />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The bucket: a big teal open tub.
// ---------------------------------------------------------------------------------------------------------------

export function Bucket({
  id,
  x,
  y,
  w,
  h,
  o = 1,
  glow = 0,
  label,
  labelSize = 26,
  labelX,
  labelO = 1,
  inset = 0.06,
}: {
  labelX?: number;
  labelO?: number;
  id: string;
  /** top-left of the rim */
  x: number;
  y: number;
  w: number;
  h: number;
  o?: number;
  glow?: number;
  label?: string;
  labelSize?: number;
  /** how much narrower the bottom is, as a share of the width */
  inset?: number;
}) {
  if (o <= 0.01) return null;
  const d = w * inset;
  const rimH = 30;
  const body = `M${x},${y} L${x + w},${y} L${x + w - d},${y + h - 18} Q${x + w - d},${y + h} ${x + w - d - 18},${y + h} L${x + d + 18},${y + h} Q${x + d},${y + h} ${x + d},${y + h - 18} Z`;
  return (
    <g opacity={clamp01(o)}>
      {glow > 0.01 && (
        <ellipse cx={x + w / 2} cy={y + h * 0.5} rx={w * 0.62} ry={h * 0.9} fill={`url(#${id}-bucketglow)`} opacity={clamp01(glow)} />
      )}
      <path d={body} fill={`url(#${id}-bucketin)`} />
      <path d={body} fill={`url(#${id}-bucket)`} opacity={0.55} />
      <path d={body} fill="none" stroke={C.bucketHi} strokeOpacity={0.75} strokeWidth={3} />
      {/* the rim band */}
      <rect x={x - 10} y={y - rimH / 2} width={w + 20} height={rimH} rx={rimH / 2} fill={C.bucket} />
      <rect x={x - 10} y={y - rimH / 2} width={w + 20} height={rimH * 0.45} rx={rimH * 0.22} fill="#fff" opacity={0.18} />
      {label && labelO > 0.01 && (
        <text
          x={labelX ?? x + w / 2}
          opacity={clamp01(labelO)}
          y={y + labelSize * 0.36}
          fontSize={labelSize}
          fill="#04201f"
          textAnchor="middle"
          fontFamily={FONT.ui}
          fontWeight={800}
        >
          {label}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The owner card: a white index card with two big lines.
// ---------------------------------------------------------------------------------------------------------------

export function OwnerCard({
  id,
  cx,
  cy,
  w,
  h,
  o = 1,
  flip = 1,
  title,
  line1,
  line2,
  line1Color = C.ink,
  line2Color = C.ink,
  line1O = 1,
  line2O = 1,
  size,
  tilt = 0,
}: {
  id: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  o?: number;
  /** horizontal squash for a flip, -1..1 */
  flip?: number;
  title?: string;
  line1?: string;
  line2?: string;
  line1Color?: string;
  line2Color?: string;
  line1O?: number;
  line2O?: number;
  size?: number;
  tilt?: number;
}) {
  if (o <= 0.01) return null;
  const fs = size ?? h * 0.2;
  const sx = Math.max(0.02, Math.abs(flip));
  return (
    <g opacity={clamp01(o)} transform={`translate(${cx},${cy}) rotate(${tilt}) scale(${sx},1)`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 10} width={w} height={h} rx={10} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={`url(#${id}-card)`} />
      <line x1={-w / 2} y1={-h / 2 + h * 0.27} x2={w / 2} y2={-h / 2 + h * 0.27} stroke="#e5484d" strokeOpacity={0.55} strokeWidth={2} />
      {title && (
        <text x={-w / 2 + w * 0.07} y={-h / 2 + h * 0.19} fontSize={Math.max(20, fs * 0.62)} fill="#5b6575" fontFamily={FONT.ui} fontWeight={700}>
          {title}
        </text>
      )}
      {line1 && line1O > 0.01 && (
        <text x={-w / 2 + w * 0.07} y={-h / 2 + h * 0.55} fontSize={fs} fill={line1Color} opacity={clamp01(line1O)} fontFamily={FONT.ui} fontWeight={700}>
          {line1}
        </text>
      )}
      {line2 && line2O > 0.01 && (
        <text x={-w / 2 + w * 0.07} y={-h / 2 + h * 0.85} fontSize={fs} fill={line2Color} opacity={clamp01(line2O)} fontFamily={FONT.ui} fontWeight={700}>
          {line2}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The gate: a doorway seen from the side, with a thick bar that drops across the lane and lifts to let a response
// through. Red when shut, green when open.
// ---------------------------------------------------------------------------------------------------------------

export function Gate({
  x,
  y,
  h,
  open,
  o = 1,
  thick = 30,
  green,
}: {
  /** centre of the doorway */
  x: number;
  /** top of the housing */
  y: number;
  /** housing top to floor */
  h: number;
  /** 0 = shut, 1 = lifted */
  open: number;
  o?: number;
  thick?: number;
  /** override the colour blend */
  green?: number;
}) {
  if (o <= 0.01) return null;
  const hw = thick * 1.7;
  const houseH = Math.max(18, h * 0.16);
  const floorY = y + h;
  const travel = (h - houseH) * 0.92;
  const lift = travel * clamp01(open);
  const col = mix(C.stop, C.ok, green ?? smooth(open));
  const barTop = y + houseH * 0.4 - lift;
  const barBot = floorY - lift;
  const n = Math.max(2, Math.round((barBot - barTop) / (thick * 1.3)));
  return (
    <g opacity={clamp01(o)}>
      {/* guide rails */}
      <rect x={x - hw * 0.72} y={y} width={5} height={h} rx={2} fill="#4a5262" />
      <rect x={x + hw * 0.72 - 5} y={y} width={5} height={h} rx={2} fill="#4a5262" />
      {/* floor */}
      <rect x={x - hw * 1.4} y={floorY} width={hw * 2.8} height={Math.max(8, thick * 0.4)} rx={4} fill="#3a4150" />
      {/* the bar */}
      <clipPath id={`celld-gate-${Math.round(x)}-${Math.round(y)}`}>
        <rect x={x - thick} y={y + houseH * 0.5} width={thick * 2} height={h - houseH * 0.5} />
      </clipPath>
      <g clipPath={`url(#celld-gate-${Math.round(x)}-${Math.round(y)})`}>
        <rect x={x - thick / 2} y={barTop} width={thick} height={barBot - barTop} rx={thick * 0.25} fill={col} />
        {Array.from({ length: n }, (_, i) => (
          <rect key={i} x={x - thick / 2} y={barTop + (i + 0.5) * ((barBot - barTop) / n)} width={thick} height={thick * 0.35} fill="#fff" opacity={0.22} />
        ))}
        <rect x={x - thick / 2} y={barTop} width={thick * 0.28} height={barBot - barTop} fill="#fff" opacity={0.18} />
      </g>
      {/* housing */}
      <rect x={x - hw} y={y} width={hw * 2} height={houseH} rx={8} fill="#3d4554" stroke="#5e6779" strokeWidth={2} />
      <circle cx={x + hw * 0.6} cy={y + houseH / 2} r={Math.max(4, houseH * 0.16)} fill={col} />
    </g>
  );
}

/** A numbered amber ticket. */
export function Ticket({ x, y, n, o = 1, w = 96, h = 50, color = C.req }: { x: number; y: number; n: string; o?: number; w?: number; h?: number; color?: string }) {
  if (o <= 0.01) return null;
  const nr = h * 0.18;
  return (
    <g opacity={clamp01(o)}>
      <path
        d={`M${x - w / 2},${y - h / 2} H${x + w / 2} V${y - nr} A${nr},${nr} 0 0 0 ${x + w / 2},${y + nr} V${y + h / 2} H${x - w / 2} V${y + nr} A${nr},${nr} 0 0 0 ${x - w / 2},${y - nr} Z`}
        fill={color}
      />
      <text x={x} y={y + h * 0.2} fontSize={Math.max(22, h * 0.56)} fill="#2a1a00" textAnchor="middle" fontFamily={FONT.ui} fontWeight={800}>
        {n}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Marks
// ---------------------------------------------------------------------------------------------------------------

/** A red cross drawn on, p = 0..1. */
export function Cross({ x, y, r, p, color = C.stop, width = 8 }: { x: number; y: number; r: number; p: number; color?: string; width?: number }) {
  if (p <= 0.01) return null;
  const a = clamp01(p * 2);
  const b = clamp01(p * 2 - 1);
  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round">
      <line x1={x - r} y1={y - r} x2={x - r + 2 * r * a} y2={y - r + 2 * r * a} />
      {b > 0 && <line x1={x + r} y1={y - r} x2={x + r - 2 * r * b} y2={y - r + 2 * r * b} />}
    </g>
  );
}

/** A green check drawn on, p = 0..1. */
export function Check({ x, y, r, p, color = C.ok, width = 9 }: { x: number; y: number; r: number; p: number; color?: string; width?: number }) {
  if (p <= 0.01) return null;
  const a = { x: x - r, y: y };
  const b = { x: x - r * 0.3, y: y + r * 0.7 };
  const c = { x: x + r, y: y - r * 0.75 };
  const u1 = clamp01(p * 2.2);
  const u2 = clamp01(p * 2.2 - 1.2) / 1;
  const m = ptLerp(a, b, u1);
  const n = ptLerp(b, c, clamp01(u2));
  return (
    <g fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <polyline points={`${a.x},${a.y} ${m.x},${m.y}${u2 > 0 ? ` ${n.x},${n.y}` : ''}`} />
    </g>
  );
}

/** A straight strike-through line drawn on. */
export function Strike({ x1, y1, x2, y2, p, color = C.stop, width = 6 }: { x1: number; y1: number; x2: number; y2: number; p: number; color?: string; width?: number }) {
  if (p <= 0.01) return null;
  return <line x1={x1} y1={y1} x2={lerp(x1, x2, clamp01(p))} y2={lerp(y1, y2, clamp01(p))} stroke={color} strokeWidth={width} strokeLinecap="round" />;
}

/** An arrow from a to b, drawn on to fraction p. */
export function Arrow({
  x1,
  y1,
  x2,
  y2,
  p = 1,
  color = TEXT,
  width = 6,
  head = 18,
  o = 1,
  dash,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  p?: number;
  color?: string;
  width?: number;
  head?: number;
  o?: number;
  dash?: string;
}) {
  if (p <= 0.01 || o <= 0.01) return null;
  const ex = lerp(x1, x2, clamp01(p));
  const ey = lerp(y1, y2, clamp01(p));
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = ex - Math.cos(ang) * head * 0.6;
  const hy = ey - Math.sin(ang) * head * 0.6;
  const l = { x: ex - Math.cos(ang - 0.45) * head, y: ey - Math.sin(ang - 0.45) * head };
  const r = { x: ex - Math.cos(ang + 0.45) * head, y: ey - Math.sin(ang + 0.45) * head };
  return (
    <g opacity={clamp01(o)}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <path d={`M${ex},${ey} L${l.x},${l.y} L${r.x},${r.y} Z`} fill={color} />
    </g>
  );
}
