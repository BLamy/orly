// The World Compiler: the recurring cast. The platform room (navy wall, pale slate slab, canopy,
// pillar, wire pole), the red phone booth, the amber cabinet, the green planter, the amber engine
// scan, the purple developer stamp, and the small icons of the last chapter. Every chapter draws
// them from here so each keeps one shape, one name and one colour.
import type { ReactNode } from 'react';
import { colors } from '../../core';

// ---------------------------------------------------------------------------
// Palette: red = failed, green = passed, amber = the engine looking, purple = a person deciding.
// ---------------------------------------------------------------------------
export const INK = colors.TEXT;
export const DIM = colors.MUTED;
export const UI = colors.font.ui;
export const MONO = colors.font.mono;
export const FAIL = '#fb7185';
export const FAIL_DEEP = '#be123c';
export const PASS = '#34d399';
export const PASS_DEEP = '#047857';
export const AMBER = '#fbbf24';
export const AMBER_LIT = '#fde68a';
export const PURPLE = '#a57be6'; // the developer, lifted from #6a3f9e so it reads on near-black
export const PURPLE_DEEP = '#6a3f9e';
export const BLUEPRINT = '#7dd3fc';
export const TEAL_SOFT = '#5eead4';
export const BOOTH = '#e0384f';
export const BOOTH_DEEP = '#8f1629';
export const CABINET = '#f0a92e';
export const CABINET_DEEP = '#9a5a0c';
export const PLANTER = '#3fae6a';
export const PLANTER_DEEP = '#1d5c38';
export const WALL_TOP = '#1b2b5a';
export const WALL_BOTTOM = '#0f1834';
export const SLAB = '#b4c0d3';
export const SLAB_FACE = '#64728c';
export const SHEET = '#131a2b';
export const EDGE = '#3a4761';

// ---------------------------------------------------------------------------
// Small math
// ---------------------------------------------------------------------------
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
export const stag = (p: number, i: number, n: number, spread = 2): number => clamp(p * (n + spread) - i, 0, 1);
export const hash = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export function mix(a: string, b: string, u: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p: number, s: number) => (p >> s) & 255;
  const c = (s: number) => Math.round(lerp(ch(pa, s), ch(pb, s), clamp(u)));
  return `#${((1 << 24) | (c(16) << 8 * 2) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
}

// ---------------------------------------------------------------------------
// Text with a dark halo so it reads on any of the reader's backgrounds.
// ---------------------------------------------------------------------------
export function Txt({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  mono = false,
  halo = true,
  rotate = 0,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  mono?: boolean;
  halo?: boolean;
  rotate?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={mono ? MONO : UI}
      opacity={opacity}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      style={
        halo
          ? { paintOrder: 'stroke', stroke: colors.BG, strokeWidth: Math.max(4, size * 0.16), strokeLinejoin: 'round' }
          : undefined
      }
    >
      {children}
    </text>
  );
}

/** A rounded pill with a word in it. */
export function Chip({
  x,
  y,
  text,
  color,
  size = 26,
  opacity = 1,
  filled = false,
  scale = 1,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  size?: number;
  opacity?: number;
  filled?: boolean;
  scale?: number;
}) {
  if (opacity <= 0.01 || scale <= 0.01) return null;
  const w = text.length * size * 0.56 + size * 1.2;
  const h = size * 1.6;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={filled ? color : '#0d1220'} fillOpacity={0.94} stroke={color} strokeWidth={2.5} />
      <text x={0} y={size * 0.36} fontSize={size} fontFamily={UI} fontWeight={700} textAnchor="middle" fill={filled ? '#0b1020' : color}>
        {text}
      </text>
    </g>
  );
}

/** A rubber stamp: double border, bold capitals, pressed with a little overshoot. */
export function Stamp({
  x,
  y,
  text,
  color,
  press,
  size = 48,
  rotate = -8,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  press: number;
  size?: number;
  rotate?: number;
}) {
  if (press <= 0.01) return null;
  const s = press < 1 ? lerp(1.8, 1, smooth(press)) : 1;
  const w = text.length * size * 0.62 + size * 1.2;
  const h = size * 1.75;
  return (
    <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${s})`} opacity={clamp(press * 1.6)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill="#0b1020" fillOpacity={0.72} stroke={color} strokeWidth={5} />
      <rect x={-w / 2 + 8} y={-h / 2 + 8} width={w - 16} height={h - 16} rx={6} fill="none" stroke={color} strokeWidth={2} />
      <text x={0} y={size * 0.36} fontSize={size} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={color} letterSpacing={1}>
        {text}
      </text>
    </g>
  );
}

/** A round check light: grey while waiting, then green or red. */
export function CheckDot({ x, y, state, r = 11 }: { x: number; y: number; state: number; r?: number }) {
  // state: 0 grey, +1 green, -1 red (fractions blend)
  const c = state >= 0 ? mix('#5b6782', PASS, state) : mix('#5b6782', FAIL, -state);
  const glow = Math.abs(state);
  return (
    <g>
      {glow > 0.05 && <circle cx={x} cy={y} r={r * 2.1} fill={c} opacity={0.18 * glow} />}
      <circle cx={x} cy={y} r={r} fill={c} stroke="#0b1020" strokeWidth={2} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.32} fill="#ffffff" opacity={0.35} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The platform room, in stage units. Floor slab x 176..1104, top at y 470.
// ---------------------------------------------------------------------------
export const FLOOR_L = 176;
export const FLOOR_R = 1104;
export const FLOOR_Y = 470;
export const WALL_Y = 120;
export const BOOTH_W = 76;
export const BOOTH_H = 164;
export const CAB_X = 523;
export const CAB_W = 86;
export const CAB_H = 98;
export const PLANTER_W = 116;
export const PLANTER_H = 42;
export const CANOPY = { x: 200, y: 150, w: 880, h: 28 };
export const PILLAR = { x: 330, w: 26 };
export const POLE = { x: 828, w: 14 };

export function Booth({ x, y = FLOOR_Y, id, glow = 0, opacity = 1 }: { x: number; y?: number; id: string; glow?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const top = y - BOOTH_H;
  return (
    <g opacity={opacity}>
      {glow > 0.02 && <rect x={x - 10} y={top - 10} width={BOOTH_W + 20} height={BOOTH_H + 14} rx={14} fill={FAIL} opacity={0.28 * glow} />}
      <rect x={x} y={top + 10} width={BOOTH_W} height={BOOTH_H - 10} rx={3} fill={`url(#${id}-booth)`} />
      <rect x={x - 4} y={top} width={BOOTH_W + 8} height={14} rx={4} fill={BOOTH_DEEP} />
      <rect x={x + 8} y={top + 24} width={BOOTH_W - 16} height={86} rx={2} fill="#f8d7a8" opacity={0.85} />
      <line x1={x + BOOTH_W / 2} y1={top + 24} x2={x + BOOTH_W / 2} y2={top + 110} stroke={BOOTH_DEEP} strokeWidth={3} />
      <line x1={x + 8} y1={top + 53} x2={x + BOOTH_W - 8} y2={top + 53} stroke={BOOTH_DEEP} strokeWidth={3} />
      <line x1={x + 8} y1={top + 81} x2={x + BOOTH_W - 8} y2={top + 81} stroke={BOOTH_DEEP} strokeWidth={3} />
      <rect x={x + 22} y={top + 60} width={12} height={18} rx={3} fill="#1f2937" />
      <rect x={x + 1} y={top + 12} width={4} height={BOOTH_H - 14} fill="#ffffff" opacity={0.25} />
      {glow > 0.02 && <rect x={x} y={top} width={BOOTH_W} height={BOOTH_H} rx={3} fill="none" stroke={FAIL} strokeWidth={4} opacity={glow} />}
    </g>
  );
}

export function Cabinet({ x = CAB_X, y = FLOOR_Y, id, glow = 0, opacity = 1 }: { x?: number; y?: number; id: string; glow?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const top = y - CAB_H;
  return (
    <g opacity={opacity}>
      <rect x={x} y={top} width={CAB_W} height={CAB_H} rx={4} fill={`url(#${id}-cab)`} />
      <rect x={x - 3} y={top - 6} width={CAB_W + 6} height={9} rx={3} fill={CABINET_DEEP} />
      <line x1={x + CAB_W / 2} y1={top + 8} x2={x + CAB_W / 2} y2={y - 6} stroke={CABINET_DEEP} strokeWidth={2.5} />
      {[0, 1, 2].map((k) => (
        <line key={k} x1={x + 10} y1={top + 18 + k * 9} x2={x + CAB_W / 2 - 8} y2={top + 18 + k * 9} stroke={CABINET_DEEP} strokeWidth={2.5} />
      ))}
      <circle cx={x + CAB_W / 2 + 10} cy={top + 52} r={3.5} fill={CABINET_DEEP} />
      <rect x={x + 1} y={top + 2} width={4} height={CAB_H - 4} fill="#ffffff" opacity={0.25} />
      {glow > 0.02 && <rect x={x} y={top} width={CAB_W} height={CAB_H} rx={4} fill="none" stroke={FAIL} strokeWidth={4} opacity={glow} />}
    </g>
  );
}

const FLOWERS = [
  { dx: 18, h: 38, c: '#f9a8d4' },
  { dx: 38, h: 52, c: '#fde68a' },
  { dx: 58, h: 44, c: '#f9a8d4' },
  { dx: 78, h: 56, c: '#fca5a5' },
  { dx: 98, h: 40, c: '#fde68a' },
];

export function Planter({ x, y = FLOOR_Y, id, glow = 0, opacity = 1, tilt = 0 }: { x: number; y?: number; id: string; glow?: number; opacity?: number; tilt?: number }) {
  if (opacity <= 0.01) return null;
  const top = y - PLANTER_H;
  return (
    <g opacity={opacity} transform={tilt ? `rotate(${tilt} ${x + PLANTER_W / 2} ${y})` : undefined}>
      {glow > 0.02 && <rect x={x - 10} y={top - 66} width={PLANTER_W + 20} height={PLANTER_H + 72} rx={14} fill={FAIL} opacity={0.26 * glow} />}
      {FLOWERS.map((f, i) => (
        <g key={i}>
          <line x1={x + f.dx} y1={top} x2={x + f.dx + (i % 2 ? 3 : -3)} y2={top - f.h} stroke={PLANTER} strokeWidth={4} />
          <circle cx={x + f.dx + (i % 2 ? 3 : -3)} cy={top - f.h} r={9} fill={f.c} />
          <circle cx={x + f.dx + (i % 2 ? 3 : -3)} cy={top - f.h} r={3.5} fill="#78350f" />
        </g>
      ))}
      <ellipse cx={x + 34} cy={top - 8} rx={22} ry={12} fill={PLANTER} />
      <ellipse cx={x + 82} cy={top - 8} rx={24} ry={12} fill={PLANTER} />
      <path d={`M${x},${top} L${x + PLANTER_W},${top} L${x + PLANTER_W - 8},${y} L${x + 8},${y} Z`} fill={`url(#${id}-plant)`} />
      <rect x={x - 3} y={top - 3} width={PLANTER_W + 6} height={8} rx={3} fill={PLANTER_DEEP} />
      {glow > 0.02 && <rect x={x - 4} y={top - 66} width={PLANTER_W + 8} height={PLANTER_H + 66} rx={8} fill="none" stroke={FAIL} strokeWidth={4} opacity={glow} />}
    </g>
  );
}

/** Gradients for the room. Put once inside the SVG before any Room/Booth/Cabinet/Planter. */
export function RoomDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={WALL_TOP} />
        <stop offset="1" stopColor={WALL_BOTTOM} />
      </linearGradient>
      <linearGradient id={`${id}-booth`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f4566b" />
        <stop offset="0.7" stopColor={BOOTH} />
        <stop offset="1" stopColor={BOOTH_DEEP} />
      </linearGradient>
      <linearGradient id={`${id}-cab`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fcc35a" />
        <stop offset="0.7" stopColor={CABINET} />
        <stop offset="1" stopColor={CABINET_DEEP} />
      </linearGradient>
      <linearGradient id={`${id}-plant`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4f7a63" />
        <stop offset="1" stopColor="#24443a" />
      </linearGradient>
      <linearGradient id={`${id}-slab`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SLAB_FACE} />
        <stop offset="1" stopColor="#36405a" />
      </linearGradient>
      <radialGradient id={`${id}-cone`} cx="0.5" cy="0" r="1">
        <stop offset="0" stopColor="#fff3c4" stopOpacity="0.5" />
        <stop offset="0.6" stopColor="#fff3c4" stopOpacity="0.08" />
        <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

export interface RoomProps {
  id: string;
  /** 0..1 the wall and slab are lit and filled (0 = only a dark outline) */
  lit?: number;
  /** each structure's arrival, 0..1 (canopy, pillar, pole) */
  canopy?: number;
  pillar?: number;
  pole?: number;
  /** how far each structure falls from (stage units) at arrival 0 */
  fall?: number;
  /** continuous time for the drifting dust in the light */
  life?: number;
  /** 0..1 everything but the faulty pieces dims */
  dim?: number;
  children?: ReactNode;
}

const DUST = Array.from({ length: 26 }, (_, i) => ({ x: 200 + hash(i, 1) * 880, y: 190 + hash(i, 2) * 260, s: 0.5 + hash(i, 3), r: 1.2 + hash(i, 4) * 1.8 }));

/** A drop curve: fall under gravity, then a small settle. u 0..1 → offset multiplier 1..0 */
export function dropOffset(u: number): number {
  if (u <= 0) return 1;
  if (u < 0.75) {
    const v = u / 0.75;
    return 1 - v * v;
  }
  const v = (u - 0.75) / 0.25;
  return -0.025 * Math.sin(v * Math.PI);
}

/** The room shell: wall, slab, canopy, pillar, wire pole. The movable things are children. */
export function Room({ id, lit = 1, canopy = 1, pillar = 1, pole = 1, fall = 520, life = 0, dim = 0, children }: RoomProps) {
  const wallOp = lit;
  const struct = (u: number) => ({ dy: -dropOffset(u) * fall, op: clamp(u * 4) });
  const c = struct(canopy);
  const p = struct(pillar);
  const w = struct(pole);
  const dimOp = 1 - 0.55 * dim;
  return (
    <g>
      {/* wall */}
      <rect x={FLOOR_L} y={WALL_Y} width={FLOOR_R - FLOOR_L} height={FLOOR_Y - WALL_Y} rx={8} fill={`url(#${id}-wall)`} opacity={wallOp * dimOp} />
      {wallOp > 0.01 &&
        [0, 1, 2, 3, 4, 5].map((k) => (
          <line key={k} x1={FLOOR_L + 10} x2={FLOOR_R - 10} y1={WALL_Y + 52 + k * 50} y2={WALL_Y + 52 + k * 50} stroke="#2b3d70" strokeWidth={1.5} opacity={0.6 * wallOp * dimOp} />
        ))}
      <rect x={FLOOR_L} y={WALL_Y} width={FLOOR_R - FLOOR_L} height={FLOOR_Y - WALL_Y} rx={8} fill="none" stroke="#3b5288" strokeWidth={2} opacity={0.35 + 0.4 * wallOp} />
      {/* light cones under the canopy lamps */}
      {lit > 0.01 &&
        [360, 640, 920].map((lx) => (
          <path key={lx} d={`M${lx - 26},${CANOPY.y + CANOPY.h} L${lx + 26},${CANOPY.y + CANOPY.h} L${lx + 150},${FLOOR_Y} L${lx - 150},${FLOOR_Y} Z`} fill={`url(#${id}-cone)`} opacity={lit * canopy * dimOp} />
        ))}
      {lit > 0.01 &&
        DUST.map((d, i) => {
          const yy = 190 + ((d.y - 190 + life * 9 * d.s) % 260);
          const xx = d.x + Math.sin(life * 0.4 * d.s + i) * 10;
          return <circle key={i} cx={xx} cy={yy} r={d.r} fill="#fff3c4" opacity={0.35 * lit * canopy * dimOp * Math.sin((Math.PI * (yy - 190)) / 260)} />;
        })}
      {/* pillar with its chevron brace */}
      {p.op > 0.01 && (
        <g transform={`translate(0,${p.dy})`} opacity={p.op * dimOp}>
          <rect x={PILLAR.x} y={CANOPY.y + CANOPY.h} width={PILLAR.w} height={FLOOR_Y - CANOPY.y - CANOPY.h} fill="#8a97b0" />
          <rect x={PILLAR.x} y={CANOPY.y + CANOPY.h} width={7} height={FLOOR_Y - CANOPY.y - CANOPY.h} fill="#c6d0e0" />
          <path d={`M${PILLAR.x - 50},${CANOPY.y + CANOPY.h} L${PILLAR.x + PILLAR.w / 2},${CANOPY.y + CANOPY.h + 60} L${PILLAR.x + PILLAR.w + 50},${CANOPY.y + CANOPY.h}`} fill="none" stroke="#8a97b0" strokeWidth={7} />
        </g>
      )}
      {/* wire pole */}
      {w.op > 0.01 && (
        <g transform={`translate(0,${w.dy})`} opacity={w.op * dimOp}>
          <rect x={POLE.x} y={CANOPY.y + CANOPY.h} width={POLE.w} height={FLOOR_Y - CANOPY.y - CANOPY.h} fill="#6f7c96" />
          <rect x={POLE.x - 26} y={CANOPY.y + CANOPY.h + 24} width={POLE.w + 52} height={6} rx={2} fill="#6f7c96" />
          <circle cx={POLE.x - 22} cy={CANOPY.y + CANOPY.h + 22} r={4} fill="#c6d0e0" />
          <circle cx={POLE.x + POLE.w + 22} cy={CANOPY.y + CANOPY.h + 22} r={4} fill="#c6d0e0" />
        </g>
      )}
      {/* canopy */}
      {c.op > 0.01 && (
        <g transform={`translate(0,${c.dy})`} opacity={c.op * dimOp}>
          <rect x={CANOPY.x} y={CANOPY.y} width={CANOPY.w} height={CANOPY.h} rx={4} fill="#9aa7bf" />
          <rect x={CANOPY.x} y={CANOPY.y} width={CANOPY.w} height={7} rx={3} fill="#d5dceb" />
          <rect x={CANOPY.x - 14} y={CANOPY.y - 8} width={CANOPY.w + 28} height={10} rx={4} fill="#6f7c96" />
          {[360, 640, 920].map((lx) => (
            <g key={lx}>
              <rect x={lx - 26} y={CANOPY.y + CANOPY.h - 2} width={52} height={7} rx={3} fill={mix('#5b6782', '#fff6d5', lit)} />
              {lit > 0.05 && <ellipse cx={lx} cy={CANOPY.y + CANOPY.h + 4} rx={40} ry={9} fill="#fff6d5" opacity={0.35 * lit} />}
            </g>
          ))}
        </g>
      )}
      {children}
      {/* the slab */}
      <rect x={FLOOR_L} y={FLOOR_Y} width={FLOOR_R - FLOOR_L} height={34} rx={3} fill={`url(#${id}-slab)`} opacity={0.3 + 0.7 * lit} />
      <rect x={FLOOR_L} y={FLOOR_Y - 2} width={FLOOR_R - FLOOR_L} height={9} rx={2} fill={SLAB} opacity={0.35 + 0.65 * lit} />
      <rect x={FLOOR_L} y={FLOOR_Y + 12} width={FLOOR_R - FLOOR_L} height={5} fill={AMBER} opacity={0.55 * lit} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// A tiny walking figure (feet at x, y).
// ---------------------------------------------------------------------------
export function Walker({ x, y, phase, color = INK, opacity = 1, scale = 1 }: { x: number; y: number; phase: number; color?: string; opacity?: number; scale?: number }) {
  if (opacity <= 0.01) return null;
  const sw = Math.sin(phase) * 9;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity} stroke={color} strokeWidth={5} strokeLinecap="round" fill="none">
      <circle cx={0} cy={-62} r={9} fill={color} stroke="none" />
      <line x1={0} y1={-52} x2={0} y2={-24} />
      <line x1={0} y1={-24} x2={sw} y2={0} />
      <line x1={0} y1={-24} x2={-sw} y2={0} />
      <line x1={0} y1={-46} x2={-sw * 0.8} y2={-30} />
      <line x1={0} y1={-46} x2={sw * 0.8} y2={-30} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// The small icons that stand for the four chapters (drawn in a ~120 box centred on x,y).
// ---------------------------------------------------------------------------
export function RoomIcon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-56} y={-44} width={112} height={78} rx={5} fill={WALL_TOP} stroke="#3b5288" strokeWidth={2} />
      <rect x={-50} y={-38} width={100} height={8} rx={2} fill="#9aa7bf" />
      <rect x={-30} y={-14} width={18} height={48} rx={2} fill={BOOTH} />
      <rect x={-8} y={10} width={22} height={24} rx={2} fill={CABINET} />
      <rect x={24} y={22} width={26} height={12} rx={2} fill={PLANTER} />
      <rect x={-60} y={34} width={120} height={9} rx={2} fill={SLAB} />
    </g>
  );
}

export function GateIcon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-46} y={-46} width={92} height={14} rx={3} fill="#8a97b0" />
      <rect x={-46} y={-32} width={16} height={76} fill="#8a97b0" />
      <rect x={30} y={-32} width={16} height={76} fill="#8a97b0" />
      {[0, 1, 2, 3].map((k) => (
        <circle key={k} cx={-38} cy={-20 + k * 17} r={4} fill={AMBER} />
      ))}
      <circle cx={0} cy={6} r={20} fill={PURPLE_DEEP} stroke={PURPLE} strokeWidth={3} />
      <path d="M-8,6 L-2,12 L9,-1" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" />
    </g>
  );
}

export function FilmIcon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-60} y={-34} width={120} height={68} rx={4} fill="#1c2436" stroke="#55627e" strokeWidth={2} />
      {[-1, 0, 1].map((k) => (
        <rect key={k} x={k * 38 - 16} y={-20} width={32} height={40} rx={2} fill={k === 0 ? FAIL : k === 1 ? PASS : WALL_TOP} opacity={0.85} />
      ))}
      {Array.from({ length: 7 }, (_, k) => (
        <g key={k}>
          <rect x={-54 + k * 16} y={-31} width={8} height={6} rx={1} fill="#55627e" />
          <rect x={-54 + k * 16} y={25} width={8} height={6} rx={1} fill="#55627e" />
        </g>
      ))}
      <path d="M0,-36 C 0,-56 38,-56 38,-36" stroke={BOOTH} strokeWidth={3} fill="none" strokeDasharray="5 4" />
    </g>
  );
}

export function LedgerIcon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-48} y={-46} width={96} height={92} rx={6} fill={SHEET} stroke="#55627e" strokeWidth={2} />
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <line x1={-36} x2={18} y1={-26 + k * 20} y2={-26 + k * 20} stroke="#8a97b0" strokeWidth={4} strokeLinecap="round" />
          <path d={`M26,${-28 + k * 20} l5,5 l9,-10`} stroke={PASS} strokeWidth={3.5} fill="none" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}
