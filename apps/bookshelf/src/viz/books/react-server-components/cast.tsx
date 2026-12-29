// React Server Components, the recurring cast: the server tower (left), the browser window (right), component nodes
// with thickness (server solid blue, client double-outlined orange), the printed Flight tape with amber marker pills,
// the Counter button, the padlock, the database, the scanner arch, and the shared colours.
import type { ReactNode } from 'react';
import { colors } from '../../core';

export const C = {
  server: '#41607f',
  serverHi: '#8fb8e2',
  serverDeep: '#22364c',
  browser: '#d98e3f',
  browserHi: '#f3b26a',
  browserDeep: '#6e4318',
  tape: '#2f8f6b',
  tapeHi: '#64d8a8',
  tapeDeep: '#123d2e',
  marker: '#d9a13f',
  markerHi: '#f7c96a',
  error: '#c0483f',
  errorHi: '#f07468',
  neutral: '#b9c6d8',
  neutralDeep: '#2c3442',
  paper: '#e9eef5',
  muted: '#9aa9be',
  white: '#ffffff',
} as const;

export const TEXT = colors.TEXT;
export const FONT = colors.font;
/** advance of one monospace character, in em */
export const MONO_EM = 0.602;

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** progress of u through [a, b], clamped */
export const seg = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
export const smooth = (u: number): number => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
export const monoW = (chars: number, size: number): number => chars * size * MONO_EM;
/** progress of item i of n inside one 0..1 channel, each taking 1/(n*k) of it */
export const stag = (p: number, i: number, n: number, spread = 1.5): number => clamp01(p * (n + spread) - i);

// ---------------------------------------------------------------------------------------------------------------
// Gradients. A chapter renders <CastDefs id="react-server-components-N" /> once and passes the id to the parts.
// ---------------------------------------------------------------------------------------------------------------

function Glow({ id, color, a = 0.42 }: { id: string; color: string; a?: number }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" stopColor={color} stopOpacity={a} />
      <stop offset="0.45" stopColor={color} stopOpacity={a * 0.35} />
      <stop offset="1" stopColor={color} stopOpacity={0} />
    </radialGradient>
  );
}

export function CastDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-srv`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#5d85ad" />
        <stop offset="1" stopColor="#2b4560" />
      </linearGradient>
      <linearGradient id={`${id}-cli`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#4a3420" />
        <stop offset="1" stopColor="#2a1d12" />
      </linearGradient>
      <linearGradient id={`${id}-neu`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#4c5768" />
        <stop offset="1" stopColor="#262d39" />
      </linearGradient>
      <linearGradient id={`${id}-out`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#f4f7fb" stopOpacity={0.16} />
        <stop offset="1" stopColor="#f4f7fb" stopOpacity={0.05} />
      </linearGradient>
      <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0f3527" stopOpacity={0.95} />
        <stop offset="0.5" stopColor="#174a37" stopOpacity={0.95} />
        <stop offset="1" stopColor="#0f3527" stopOpacity={0.95} />
      </linearGradient>
      <linearGradient id={`${id}-srvPanel`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={C.server} stopOpacity={0.34} />
        <stop offset="1" stopColor={C.server} stopOpacity={0.1} />
      </linearGradient>
      <linearGradient id={`${id}-brwPanel`} x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.browser} stopOpacity={0.2} />
        <stop offset="1" stopColor={C.browser} stopOpacity={0.05} />
      </linearGradient>
      <linearGradient id={`${id}-wire`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={C.serverHi} />
        <stop offset="0.5" stopColor={C.tapeHi} />
        <stop offset="1" stopColor={C.browserHi} />
      </linearGradient>
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3b4656" />
        <stop offset="0.45" stopColor="#8794a8" />
        <stop offset="1" stopColor="#2f3846" />
      </linearGradient>
      <linearGradient id={`${id}-cyl`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#2b4560" />
        <stop offset="0.4" stopColor="#6f97c0" />
        <stop offset="1" stopColor="#22364c" />
      </linearGradient>
      <Glow id={`${id}-gS`} color={C.serverHi} />
      <Glow id={`${id}-gB`} color={C.browserHi} />
      <Glow id={`${id}-gT`} color={C.tapeHi} />
      <Glow id={`${id}-gR`} color={C.errorHi} a={0.5} />
      <Glow id={`${id}-gA`} color={C.markerHi} />
      <Glow id={`${id}-gW`} color="#ffffff" a={0.3} />
    </defs>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------------------------------------------

export function Txt({
  x,
  y,
  text,
  size = 30,
  color = TEXT,
  anchor = 'middle',
  o = 1,
  weight = 600,
  mono = false,
  spacing,
  children,
}: {
  x: number;
  y: number;
  text?: string;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  o?: number;
  weight?: number;
  mono?: boolean;
  spacing?: number;
  children?: ReactNode;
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
      fontWeight={weight}
      fontFamily={mono ? FONT.mono : FONT.ui}
      letterSpacing={spacing}
      style={mono ? { whiteSpace: 'pre', fontFamily: FONT.mono } : { whiteSpace: 'pre' }}
    >
      {children ?? text}
    </text>
  );
}

/** Amber pill: always how a $ marker looks. (x, y) is the text's left baseline unless anchor says otherwise. */
export function Pill({
  x,
  y,
  text,
  size = 28,
  o = 1,
  anchor = 'start',
  glow = 0,
  color = C.marker,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  o?: number;
  anchor?: 'start' | 'middle' | 'end';
  glow?: number;
  color?: string;
}) {
  if (o <= 0.01) return null;
  const w = monoW(text.length, size);
  const x0 = anchor === 'start' ? x : anchor === 'middle' ? x - w / 2 : x - w;
  const padX = size * 0.28;
  const h = size * 1.18;
  return (
    <g opacity={clamp01(o)}>
      {glow > 0 && (
        <rect x={x0 - padX - 6} y={y - size * 0.92 - 6} width={w + padX * 2 + 12} height={h + 12} rx={h / 2 + 6} fill={color} opacity={0.25 * glow} />
      )}
      <rect x={x0 - padX} y={y - size * 0.92} width={w + padX * 2} height={h} rx={h / 2} fill={color} fillOpacity={0.24} stroke={color} strokeWidth={2} />
      <text x={x0} y={y} fontSize={size}  fontWeight={700} fill={C.markerHi} style={{ whiteSpace: 'pre', fontFamily: FONT.mono }}>
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Flight text: a row in monospace where every $ marker is an amber pill and the row id is bold.
// ---------------------------------------------------------------------------------------------------------------

const MARKER = /\$(?:ACTION_ID_[^"\s]*|D[0-9T:.\-Z]+|[L@QWh][0-9a-f]+|[0-9a-f]+)/g;

export interface Tok {
  text: string;
  kind: 'id' | 'marker' | 'plain';
  start: number;
}

/** Split a row into its id ("0:" or "2:I" — the hex digits and the colon), markers and plain text. */
export function tokenize(row: string, withId = true): Tok[] {
  const out: Tok[] = [];
  let rest = 0;
  if (withId) {
    const m = /^([0-9a-f]+:)/.exec(row);
    if (m) {
      out.push({ text: m[1], kind: 'id', start: 0 });
      rest = m[1].length;
    }
  }
  const body = row.slice(rest);
  let last = 0;
  for (const m of body.matchAll(MARKER)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: body.slice(last, at), kind: 'plain', start: rest + last });
    out.push({ text: m[0], kind: 'marker', start: rest + at });
    last = at + m[0].length;
  }
  if (last < body.length) out.push({ text: body.slice(last), kind: 'plain', start: rest + last });
  return out;
}

/** Where a substring starts in a row, in stage units, for a row drawn at x with this size. */
export const charX = (x: number, index: number, size: number): number => x + monoW(index, size);

export function FlightText({
  x,
  y,
  text,
  size = 28,
  o = 1,
  chars,
  withId = true,
  idColor = C.tapeHi,
  color = '#dfe9e4',
  pills = 1,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  o?: number;
  /** how many characters are printed so far */
  chars?: number;
  withId?: boolean;
  idColor?: string;
  color?: string;
  /** strength of the marker pills, 0..1 */
  pills?: number;
}) {
  if (o <= 0.01) return null;
  const shown = chars === undefined ? text.length : Math.max(0, Math.min(text.length, Math.floor(chars)));
  if (shown === 0) return null;
  const toks = tokenize(text, withId);
  const h = size * 1.18;
  const padX = size * 0.16;
  return (
    <g opacity={clamp01(o)}>
      {pills > 0.01 &&
        toks
          .filter((t) => t.kind === 'marker' && t.start < shown)
          .map((t) => {
            const n = Math.min(t.text.length, shown - t.start);
            return (
              <rect
                key={t.start}
                x={charX(x, t.start, size) - padX}
                y={y - size * 0.9}
                width={monoW(n, size) + padX * 2}
                height={h}
                rx={h / 2}
                fill={C.marker}
                fillOpacity={0.24 * pills}
                stroke={C.marker}
                strokeOpacity={pills}
                strokeWidth={2}
              />
            );
          })}
      <text x={x} y={y} fontSize={size}  style={{ whiteSpace: 'pre', fontFamily: FONT.mono }}>
        {toks
          .filter((t) => t.start < shown)
          .map((t) => {
            const s = t.text.slice(0, Math.max(0, shown - t.start));
            const fill = t.kind === 'id' ? idColor : t.kind === 'marker' && pills > 0.5 ? C.markerHi : color;
            return (
              <tspan key={t.start} fill={fill} fontWeight={t.kind === 'id' ? 800 : t.kind === 'marker' ? 700 : 500}>
                {s}
              </tspan>
            );
          })}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Objects
// ---------------------------------------------------------------------------------------------------------------

export type Kind = 'server' | 'client' | 'neutral' | 'output';

/** A card with thickness: a darker underside, a shaded face, a rim of light along the top. Centered on (x, y). */
export function Slab({
  id,
  x,
  y,
  w,
  h,
  kind = 'neutral',
  o = 1,
  depth = 8,
  rx = 16,
  dashed = false,
  glow = 0,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: Kind;
  o?: number;
  depth?: number;
  rx?: number;
  dashed?: boolean;
  glow?: number;
  children?: ReactNode;
}) {
  if (o <= 0.01) return null;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const face =
    kind === 'server' ? `url(#${id}-srv)` : kind === 'client' ? `url(#${id}-cli)` : kind === 'output' ? `url(#${id}-out)` : `url(#${id}-neu)`;
  const rim = kind === 'server' ? C.serverHi : kind === 'client' ? C.browserHi : kind === 'output' ? '#e9eef5' : C.neutral;
  const under = kind === 'server' ? C.serverDeep : kind === 'client' ? C.browserDeep : kind === 'output' ? '#000000' : C.neutralDeep;
  const glowId = kind === 'client' ? `${id}-gB` : kind === 'server' ? `${id}-gS` : `${id}-gW`;
  return (
    <g opacity={clamp01(o)}>
      {glow > 0.01 && <ellipse cx={x} cy={y} rx={w * 0.85} ry={h * 1.3} fill={`url(#${glowId})`} opacity={glow} />}
      {!dashed && kind !== 'output' && <rect x={x0} y={y0 + depth} width={w} height={h} rx={rx} fill={under} />}
      <rect
        x={x0}
        y={y0}
        width={w}
        height={h}
        rx={rx}
        fill={dashed ? 'none' : face}
        stroke={rim}
        strokeWidth={kind === 'output' ? 2 : 2.5}
        strokeOpacity={dashed ? 0.85 : 0.9}
        strokeDasharray={dashed ? '10 8' : undefined}
      />
      {kind === 'client' && !dashed && (
        <rect x={x0 + 6} y={y0 + 6} width={w - 12} height={h - 12} rx={Math.max(4, rx - 6)} fill="none" stroke={rim} strokeWidth={1.6} strokeOpacity={0.75} />
      )}
      {!dashed && kind !== 'output' && (
        <path d={`M${x0 + rx} ${y0 + 1.5} H${x0 + w - rx}`} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round" />
      )}
      {children}
    </g>
  );
}

export function Padlock({ x, y, s = 1, closed = 1, color = C.markerHi, o = 1 }: { x: number; y: number; s?: number; closed?: number; color?: string; o?: number }) {
  if (o <= 0.01) return null;
  const lift = (1 - clamp01(closed)) * 12;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      <path d={`M-11 ${-4 - lift} V${-14 - lift} a11 11 0 0 1 22 0 V${-4 - lift * 0.2}`} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      <rect x={-17} y={-6} width={34} height={27} rx={6} fill={color} />
      <circle cx={0} cy={5} r={4} fill="#1b1305" />
      <rect x={-1.6} y={6} width={3.2} height={8} rx={1.5} fill="#1b1305" />
    </g>
  );
}

export function Database({ id, x, y, s = 1, o = 1, glow = 0 }: { id: string; x: number; y: number; s?: number; o?: number; glow?: number }) {
  if (o <= 0.01) return null;
  const w = 76;
  const h = 70;
  const ry = 13;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      {glow > 0.01 && <ellipse cx={0} cy={0} rx={90} ry={80} fill={`url(#${id}-gS)`} opacity={glow} />}
      <path d={`M${-w / 2} ${-h / 2} V${h / 2} A${w / 2} ${ry} 0 0 0 ${w / 2} ${h / 2} V${-h / 2}`} fill={`url(#${id}-cyl)`} stroke={C.serverHi} strokeWidth={2} />
      {[0.33, 0.66].map((f) => (
        <path key={f} d={`M${-w / 2} ${-h / 2 + h * f} A${w / 2} ${ry} 0 0 0 ${w / 2} ${-h / 2 + h * f}`} fill="none" stroke={C.serverHi} strokeOpacity={0.55} strokeWidth={1.6} />
      ))}
      <ellipse cx={0} cy={-h / 2} rx={w / 2} ry={ry} fill="#7ea6cf" stroke={C.serverHi} strokeWidth={2} />
    </g>
  );
}

/** The server: a tall panel with rack slots down its side. (x, y) is the top-left corner. */
export function ServerPanel({ id, x, y, w, h, o = 1, lit = 0, label = 'SERVER', t = 0 }: { id: string; x: number; y: number; w: number; h: number; o?: number; lit?: number; label?: string; t?: number }) {
  if (o <= 0.01) return null;
  const slots = 7;
  const step = (h - 90) / slots;
  return (
    <g opacity={clamp01(o)}>
      <rect x={x} y={y} width={w} height={h} rx={22} fill={`url(#${id}-srvPanel)`} stroke={C.serverHi} strokeOpacity={0.5 + 0.4 * lit} strokeWidth={2} />
      {Array.from({ length: slots }, (_, i) => {
        const on = 0.5 + 0.5 * Math.sin(t * (1.3 + i * 0.37) + i * 2.1);
        return (
          <g key={i}>
            <rect x={x + 14} y={y + 60 + i * step} width={8} height={step - 14} rx={3} fill={C.serverHi} opacity={0.16 + 0.25 * lit} />
            <circle cx={x + 18} cy={y + 60 + i * step + step - 6} r={2.6} fill={i % 3 === 0 ? C.tapeHi : C.serverHi} opacity={0.25 + 0.6 * on} />
          </g>
        );
      })}
      <Txt x={x + w / 2} y={y + 42} text={label} size={28} weight={800} color={C.serverHi} spacing={4} />
    </g>
  );
}

/** The browser: a window with a title bar and three dots. (x, y) is the top-left corner. */
export function BrowserPanel({ id, x, y, w, h, o = 1, lit = 0, label = 'BROWSER' }: { id: string; x: number; y: number; w: number; h: number; o?: number; lit?: number; label?: string }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={clamp01(o)}>
      <rect x={x} y={y} width={w} height={h} rx={22} fill={`url(#${id}-brwPanel)`} stroke={C.browserHi} strokeOpacity={0.5 + 0.4 * lit} strokeWidth={2} />
      <path d={`M${x + 1} ${y + 62} H${x + w - 1}`} stroke={C.browserHi} strokeOpacity={0.4} strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 26 + i * 22} cy={y + 31} r={7} fill={C.browserHi} opacity={0.55} />
      ))}
      <Txt x={x + w / 2 + 34} y={y + 42} text={label} size={28} weight={800} color={C.browserHi} spacing={4} />
    </g>
  );
}

/** The Counter button. alive: solid orange; sealed: dashed with a padlock; dead: grey. Centered on (x, y). */
export function CounterButton({
  id,
  x,
  y,
  count,
  s = 1,
  o = 1,
  sealed = 0,
  dead = 0,
  press = 0,
  label = 'Count: ',
}: {
  id: string;
  x: number;
  y: number;
  count: string | number;
  s?: number;
  o?: number;
  sealed?: number;
  dead?: number;
  press?: number;
  label?: string;
}) {
  if (o <= 0.01) return null;
  const w = 220;
  const h = 84;
  const dz = 8 * (1 - press);
  const col = dead > 0.5 ? '#8a94a3' : C.browserHi;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      {sealed < 0.5 && <rect x={-w / 2} y={-h / 2 + 8} width={w} height={h} rx={18} fill={dead > 0.5 ? '#2d323a' : C.browserDeep} />}
      <rect
        x={-w / 2}
        y={-h / 2 + (8 - dz)}
        width={w}
        height={h}
        rx={18}
        fill={sealed > 0.5 ? 'none' : dead > 0.5 ? '#3a404a' : `url(#${id}-cli)`}
        stroke={col}
        strokeWidth={3}
        strokeDasharray={sealed > 0.5 ? '10 8' : undefined}
      />
      {sealed < 0.5 && <rect x={-w / 2 + 7} y={-h / 2 + 7 + (8 - dz)} width={w - 14} height={h - 14} rx={12} fill="none" stroke={col} strokeOpacity={0.6} strokeWidth={1.6} />}
      <text x={0} y={11 + (8 - dz)} textAnchor="middle" fontSize={32} fontWeight={700} fontFamily={FONT.ui} fill={dead > 0.5 ? '#aab3c0' : '#fff3e3'} opacity={sealed > 0.5 ? 0 : 1}>
        {label}
        {count}
      </text>
    </g>
  );
}

export function Cursor({ x, y, o = 1, s = 1 }: { x: number; y: number; o?: number; s?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      <path d="M0 0 L0 38 L10 29 L17 45 L24 42 L17 26 L30 26 Z" fill="#ffffff" stroke="#111" strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  );
}

export function Ripple({ x, y, u, color = '#ffffff', r = 60 }: { x: number; y: number; u: number; color?: string; r?: number }) {
  if (u <= 0 || u >= 1) return null;
  return <circle cx={x} cy={y} r={8 + r * u} fill="none" stroke={color} strokeWidth={4 * (1 - u) + 1} opacity={1 - u} />;
}

/** A red cross over a thing, drawn on with u. */
export function Cross({ x, y, r = 34, u = 1, color = C.errorHi }: { x: number; y: number; r?: number; u?: number; color?: string }) {
  if (u <= 0.01) return null;
  const a = clamp01(u * 2);
  const b = clamp01(u * 2 - 1);
  return (
    <g stroke={color} strokeWidth={7} strokeLinecap="round">
      <path d={`M${x - r} ${y - r} L${x - r + 2 * r * a} ${y - r + 2 * r * a}`} />
      {b > 0 && <path d={`M${x + r} ${y - r} L${x + r - 2 * r * b} ${y - r + 2 * r * b}`} />}
    </g>
  );
}

/** A file card: a page with a folded corner. Centered on (x, y). */
export function FileCard({ x, y, w, h, o = 1, color = C.neutral, children }: { x: number; y: number; w: number; h: number; o?: number; color?: string; children?: ReactNode }) {
  if (o <= 0.01) return null;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const f = 26;
  return (
    <g opacity={clamp01(o)}>
      <path d={`M${x0} ${y0 + 8} q0 -8 8 -8 H${x0 + w - f} L${x0 + w} ${y0 + f} V${y0 + h - 8} q0 8 -8 8 H${x0 + 8} q-8 0 -8 -8 Z`} fill="#141b26" fillOpacity={0.92} stroke={color} strokeWidth={2.2} />
      <path d={`M${x0 + w - f} ${y0} V${y0 + f} H${x0 + w}`} fill="none" stroke={color} strokeWidth={2.2} />
      {children}
    </g>
  );
}

/** A clock face whose hand sits at angle (turns). */
export function Clock({ x, y, r = 30, turn, color = C.serverHi, o = 1 }: { x: number; y: number; r?: number; turn: number; color?: string; o?: number }) {
  if (o <= 0.01) return null;
  const a = turn * Math.PI * 2 - Math.PI / 2;
  const b = turn * Math.PI * 2 / 12 - Math.PI / 2;
  return (
    <g opacity={clamp01(o)}>
      <circle cx={x} cy={y} r={r} fill="#101722" stroke={color} strokeWidth={3} />
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i / 12) * Math.PI * 2;
        return <circle key={i} cx={x + Math.cos(t) * r * 0.78} cy={y + Math.sin(t) * r * 0.78} r={1.8} fill={color} opacity={0.7} />;
      })}
      <path d={`M${x} ${y} L${x + Math.cos(b) * r * 0.45} ${y + Math.sin(b) * r * 0.45}`} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <path d={`M${x} ${y} L${x + Math.cos(a) * r * 0.7} ${y + Math.sin(a) * r * 0.7}`} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** Curly-brace code icon. */
export function CodeIcon({ x, y, s = 1, color = C.neutral, o = 1 }: { x: number; y: number; s?: number; color?: string; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      <rect x={-46} y={-38} width={92} height={76} rx={14} fill="#141b26" stroke={color} strokeWidth={2.5} />
      <text x={0} y={14} textAnchor="middle" fontSize={40} fontWeight={700} style={{ fontFamily: FONT.mono }} fill={color}>
        {'{ }'}
      </text>
    </g>
  );
}

/** The scanner arch of chapters 3 and 5, centered on x with its foot at y. */
export function Arch({ id, x, y, w = 250, h = 330, o = 1, state = 0, color }: { id: string; x: number; y: number; w?: number; h?: number; o?: number; state?: number; color?: string }) {
  if (o <= 0.01) return null;
  // state: 0 calm, +1 pass (green), -1 refuse (red)
  const col = color ?? (state < -0.05 ? C.errorHi : state > 0.05 ? C.tapeHi : C.serverHi);
  const lit = Math.abs(state);
  const post = 34;
  const x0 = x - w / 2;
  const top = y - h;
  return (
    <g opacity={clamp01(o)}>
      <ellipse cx={x} cy={y - h * 0.45} rx={w * 0.95} ry={h * 0.7} fill={`url(#${state < -0.05 ? `${id}-gR` : state > 0.05 ? `${id}-gT` : `${id}-gS`})`} opacity={0.5 + 0.5 * lit} />
      <path
        d={`M${x0} ${y} V${top + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x0 + w} ${top + w / 2} V${y} H${x0 + w - post} V${top + w / 2} A${w / 2 - post} ${w / 2 - post} 0 0 0 ${x0 + post} ${top + w / 2} V${y} Z`}
        fill={`url(#${id}-steel)`}
        stroke={col}
        strokeWidth={3}
      />
      {[0.25, 0.42, 0.59, 0.76].map((f) => (
        <g key={f}>
          <rect x={x0 + 9} y={top + w / 2 + (h - w / 2) * f - 20} width={post - 18} height={14} rx={4} fill={col} opacity={0.35 + 0.6 * lit} />
          <rect x={x0 + w - post + 9} y={top + w / 2 + (h - w / 2) * f - 20} width={post - 18} height={14} rx={4} fill={col} opacity={0.35 + 0.6 * lit} />
        </g>
      ))}
    </g>
  );
}

/** A soft round glow. */
export function Halo({ id, x, y, r, color = 'S', o = 1 }: { id: string; x: number; y: number; r: number; color?: 'S' | 'B' | 'T' | 'R' | 'A' | 'W'; o?: number }) {
  if (o <= 0.01) return null;
  return <circle cx={x} cy={y} r={r} fill={`url(#${id}-g${color})`} opacity={clamp01(o)} />;
}

/** Path for a smooth link from a to b leaving and arriving horizontally. */
export const hLink = (ax: number, ay: number, bx: number, by: number): string => {
  const mx = (ax + bx) / 2;
  return `M${ax} ${ay} C${mx} ${ay} ${mx} ${by} ${bx} ${by}`;
};
/** Path for a smooth link from a to b leaving and arriving vertically. */
export const vLink = (ax: number, ay: number, bx: number, by: number): string => {
  const my = (ay + by) / 2;
  return `M${ax} ${ay} C${ax} ${my} ${bx} ${my} ${bx} ${by}`;
};
