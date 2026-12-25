// The Seats Stay Taken: the recurring cast. The seat map (rows A to H, slate seats, amber when booked), the cabinet
// (a sealed black machine whose glass front is the seat map and whose bay holds a comb of workflow levers), the copy
// (the same cabinet as a dashed teal twin with painted levers), the agent's white cursor and trail, the clock ring
// of sixteen hours, and the power glyph that means a restart.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────

export const AMBER = '#e8b04a';
export const AMBER_HI = '#ffd78a';
export const SLATE = '#3a4459';
export const SLATE_EDGE = '#5a6782';
export const CAB = '#262c3a';
export const AGENT = '#cfe3ff';
export const COPY = '#5fd0c4';
export const FAIL = '#ff6b5e';
export const RIGHT = '#34d399';
export const TEST = '#b9a7ff';
export const INK = colors.TEXT;
export const DIM = '#9aa8bf';
export const FONT = colors.font.ui;

// ───────────────────────── small math ─────────────────────────

export type Pt = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
/** Item i of n driven by one channel p in 0..1, each taking `w` of the run. */
export const stag = (p: number, i: number, n: number, w = 0.3) => clamp((p * (n - 1 + 1 / w) - i) * w);
export const pathD = (pts: Pt[], close = false) =>
  pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L') + (close ? 'Z' : '') : '';
/** A spike that rises and falls over [a, b]. */
export const bump = (v: number, a: number, b: number) => {
  const u = span(v, a, b);
  return Math.sin(u * Math.PI);
};

/** Cut a polyline to the first fraction u of its length; returns the points and the tip. */
export function cutPolyline(pts: Pt[], u: number): { pts: Pt[]; tip: Pt } {
  if (pts.length < 2) return { pts, tip: pts[0] ?? [0, 0] };
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    total += d;
  }
  let want = clamp(u) * total;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (want <= seg[i - 1]) {
      const f = seg[i - 1] ? want / seg[i - 1] : 0;
      const tip: Pt = [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)];
      out.push(tip);
      return { pts: out, tip };
    }
    want -= seg[i - 1];
    out.push(pts[i]);
  }
  return { pts: out, tip: pts[pts.length - 1] };
}

/** Smooth a list of waypoints into a dense Catmull-Rom polyline. */
export function smoothPath(way: Pt[], per = 10): Pt[] {
  if (way.length < 3) return way;
  const out: Pt[] = [];
  for (let i = 0; i < way.length - 1; i++) {
    const p0 = way[Math.max(0, i - 1)];
    const p1 = way[i];
    const p2 = way[i + 1];
    const p3 = way[Math.min(way.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(way[way.length - 1]);
  return out;
}

const toAmber = interpolateRgb(SLATE, AMBER);
const toFail = interpolateRgb(AMBER, FAIL);
const slateToFail = interpolateRgb(SLATE, FAIL);
const toGlow = interpolateRgb(SLATE, '#8fa6c9');

// ───────────────────────── labels ─────────────────────────

export function Label({
  x,
  y,
  children,
  size = 28,
  color = INK,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  spacing,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  spacing?: number;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={FONT}
      opacity={opacity}
      letterSpacing={spacing}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

// ───────────────────────── the seat map ─────────────────────────

export const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
export const ROW_E = 4;
/** E2, E3, E4: columns 1, 2, 3 counted from 0. */
export const E_SEATS = [1, 2, 3];

export interface SeatLook {
  /** 0 slate … 1 solid amber (booked) */
  amber?: number;
  /** pale amber outline (picked, not yet confirmed) */
  outline?: number;
  /** red flash of a failure */
  red?: number;
  /** soft white light from a touch or a trail */
  glow?: number;
}

export interface MapGeom {
  x: number;
  y: number;
  pitch: number;
}

export const seatX = (g: MapGeom, col: number) =>
  g.x + (col - 3.5) * g.pitch + (col >= 4 ? 0.25 : -0.25) * g.pitch;
export const seatY = (g: MapGeom, row: number) => g.y + (row - 3.5) * g.pitch;
export const mapBox = (g: MapGeom) => ({
  x0: g.x - 4.25 * g.pitch - 1.15 * g.pitch,
  x1: g.x + 4.25 * g.pitch + 0.6 * g.pitch,
  y0: g.y - 4 * g.pitch - 1.55 * g.pitch,
  y1: g.y + 4 * g.pitch + 0.55 * g.pitch,
});

const NO_LOOK: SeatLook = {};

/**
 * Rows A to H, eight seats a row with an aisle in the middle, a glowing screen above.
 * `reveal` sweeps the seats in from the top row; `power` dims everything (a restart);
 * `frame` draws the surround: amber for the real site, dashed teal for the copy.
 */
export function SeatMap({
  x,
  y,
  pitch,
  seat,
  reveal = 1,
  power = 1,
  frame = 'none',
  frameDraw = 1,
  letters = true,
  opacity = 1,
  rowPower,
  ghost = 0,
  onlyRow,
  id,
  letterSize = 20,
}: MapGeom & {
  /** smallest size of the row letters, in the map's own units */
  letterSize?: number;
  /** dashed teal seat outlines sketched in, row by row, ahead of `reveal` */
  ghost?: number;
  /** show only this row's letter */
  onlyRow?: number;
  seat?: (row: number, col: number) => SeatLook;
  rowPower?: (row: number) => number;
  reveal?: number;
  power?: number;
  frame?: 'real' | 'copy' | 'none';
  frameDraw?: number;
  letters?: boolean;
  opacity?: number;
  id: string;
}) {
  if (opacity <= 0.001) return null;
  const g = { x, y, pitch };
  const w = pitch * 0.74;
  const h = pitch * 0.6;
  const backs: string[] = [];
  const seats: ReactNode[] = [];
  const pw = 0.18 + 0.82 * power;
  for (let r = 0; r < 8; r++) {
    const rv = clamp(reveal * 9 - r) * (rowPower ? 0.15 + 0.85 * clamp(rowPower(r)) : 1);
    if (rv <= 0) {
      const gv = clamp(ghost * 8.6 - r);
      if (gv > 0) {
        for (let c = 0; c < 8; c++) {
          const sx = seatX(g, c);
          const sy = seatY(g, r);
          const cv = clamp(gv * 8.6 - c);
          if (cv <= 0) continue;
          seats.push(
            <rect key={`h${r}-${c}`} x={sx - w / 2} y={sy - h / 2 + pitch * 0.04} width={w} height={h} rx={pitch * 0.14} fill="none" stroke={COPY} strokeWidth={1.2} strokeDasharray="3 3" opacity={0.55 * cv} />,
          );
        }
      }
      continue;
    }
    for (let c = 0; c < 8; c++) {
      const sx = seatX(g, c);
      const sy = seatY(g, r);
      const look = seat ? seat(r, c) : NO_LOOK;
      const a = clamp(look.amber ?? 0);
      const red = clamp(look.red ?? 0);
      const glow = clamp(look.glow ?? 0);
      const out = clamp(look.outline ?? 0);
      let fill = a > 0 ? toAmber(a) : glow > 0 ? toGlow(glow * 0.7) : SLATE;
      if (red > 0) fill = a > 0.5 ? toFail(red) : slateToFail(red);
      const stroke = out > 0 ? AMBER_HI : a > 0.5 ? AMBER_HI : glow > 0.2 ? '#c4d4ee' : SLATE_EDGE;
      const sw = out > 0 ? 1 + 2 * out : 1;
      backs.push(`M${(sx - w / 2 + pitch * 0.06).toFixed(1)},${(sy - h / 2 - pitch * 0.1).toFixed(1)}h${(w - pitch * 0.12).toFixed(1)}`);
      seats.push(
        <rect
          key={`${r}-${c}`}
          x={sx - w / 2}
          y={sy - h / 2 + pitch * 0.04}
          width={w}
          height={h}
          rx={pitch * 0.14}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          opacity={rv * pw}
        />,
      );
      if (a > 0.2 || glow > 0.2 || red > 0.2) {
        const hue = red > 0.2 ? FAIL : a > 0.2 ? AMBER : AGENT;
        const k = Math.max(red, a, glow * 0.6);
        seats.push(
          <circle key={`g${r}-${c}`} cx={sx} cy={sy} r={pitch * 0.62} fill={hue} opacity={0.16 * k * pw} />,
        );
      }
    }
  }
  const box = mapBox(g);
  const sw = (box.x1 - box.x0) * 0.78;
  const scrY = g.y - 4 * pitch - 0.72 * pitch;
  const scr = `M${g.x - sw / 2 + pitch * 0.25},${scrY + pitch * 0.25} Q${g.x + pitch * 0.25},${scrY - pitch * 0.35} ${g.x + sw / 2 + pitch * 0.25},${scrY + pitch * 0.25}`;
  const perim = 2 * (box.x1 - box.x0 + box.y1 - box.y0);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-scr`} x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#f3efe6" stopOpacity={0.95} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
      </defs>
      {frame !== 'none' && frameDraw > 0 && (
        <rect
          x={box.x0}
          y={box.y0}
          width={box.x1 - box.x0}
          height={box.y1 - box.y0}
          rx={pitch * 0.45}
          fill={frame === 'copy' ? 'rgba(95,208,196,0.05)' : 'rgba(232,176,74,0.035)'}
          stroke={frame === 'copy' ? COPY : 'rgba(232,176,74,0.55)'}
          strokeWidth={frame === 'copy' ? 2.5 : 1.5}
          strokeDasharray={frame === 'copy' ? (frameDraw < 1 ? `${perim * frameDraw} ${perim}` : '10 7') : undefined}
          opacity={frame === 'copy' ? 1 : frameDraw}
        />
      )}
      <g opacity={clamp(reveal * 3) * pw}>
        <path d={scr} stroke={`url(#${id}-scr)`} strokeWidth={pitch * 0.16} fill="none" strokeLinecap="round" />
        <path d={scr} stroke="#f3efe6" strokeWidth={pitch * 0.6} fill="none" opacity={0.05} />
      </g>
      <path d={backs.join('')} stroke={SLATE_EDGE} strokeWidth={pitch * 0.1} strokeLinecap="round" opacity={0.9 * pw * clamp(reveal * 1.2)} />
      {seats}
      {letters &&
        ROWS.map((L, r) => onlyRow !== undefined && r !== onlyRow ? null : (
          <text
            key={L}
            x={g.x - 4.25 * pitch - 0.55 * pitch}
            y={seatY(g, r) + pitch * 0.04}
            fontSize={Math.max(letterSize, pitch * 0.46)}
            fill={DIM}
            textAnchor="middle"
            dominantBaseline="middle"
            fontFamily={FONT}
            fontWeight={600}
            opacity={Math.max(clamp(reveal * 9 - r), onlyRow !== undefined ? clamp(ghost * 40) : 0) * pw * (r === ROW_E ? 1 : 0.75)}
          >
            {L}
          </text>
        ))}
    </g>
  );
}

// ───────────────────────── the agent ─────────────────────────

const ARROW = 'M0,0 L0,23 L6.2,17.2 L10.4,26.4 L14.2,24.8 L10.1,15.8 L18,15.6 Z';

/** The agent's white pointer. Its tip is at (x, y). */
export function Cursor({
  x,
  y,
  size = 1,
  color = AGENT,
  opacity = 1,
  press = 0,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  opacity?: number;
  press?: number;
}) {
  if (opacity <= 0.001) return null;
  const k = size * (1 - 0.12 * press);
  return (
    <g opacity={opacity}>
      {press > 0.01 && (
        <circle cx={x} cy={y} r={10 + 16 * press} fill="none" stroke={color} strokeWidth={2} opacity={0.7 * (1 - press)} />
      )}
      <circle cx={x + 6 * size} cy={y + 10 * size} r={18 * size} fill={color} opacity={0.1} />
      <path
        d={ARROW}
        transform={`translate(${x},${y}) scale(${k})`}
        fill={color}
        stroke="#0b0f18"
        strokeWidth={1.6 / k}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** The soft lit trail the agent leaves behind it. */
export function Trail({
  pts,
  color = AGENT,
  opacity = 1,
  width = 3,
}: {
  pts: Pt[];
  color?: string;
  opacity?: number;
  width?: number;
}) {
  if (opacity <= 0.001 || pts.length < 2) return null;
  const d = pathD(pts);
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={color} strokeWidth={width * 5} opacity={0.08} />
      <path d={d} stroke={color} strokeWidth={width * 2} opacity={0.14} />
      <path d={d} stroke={color} strokeWidth={width} opacity={0.75} />
    </g>
  );
}

// ───────────────────────── the cabinet ─────────────────────────

export const CABW = 340;
export const CABH = 440;
export const GLASS = { x: 20, y: 58, w: 300, h: 240 };
export const BAY = { x: 20, y: 312, w: 300, h: 108 };
/** Where the seat map sits on the glass, in cabinet units. */
export const CAB_MAP: MapGeom = { x: 180, y: 186, pitch: 23 };
export const LEVERS = 122;
const LEVER_ROWS = [41, 41, 40];
const LEVER_PITCH = 7;
const LEVER_LEN = 22;

/** Top of the slot, bottom of the slot, x: lever i in cabinet units. */
export function leverAt(i: number): { x: number; y0: number; y1: number } {
  let row = 0;
  let k = i;
  while (row < LEVER_ROWS.length - 1 && k >= LEVER_ROWS[row]) {
    k -= LEVER_ROWS[row];
    row++;
  }
  const n = LEVER_ROWS[row];
  const x = BAY.x + BAY.w / 2 + (k - (n - 1) / 2) * LEVER_PITCH;
  const y0 = BAY.y + 14 + row * 31;
  return { x, y0, y1: y0 + LEVER_LEN };
}

export interface CabPose {
  x: number;
  y: number;
  scale: number;
}
/** A point given in cabinet units, on the stage. */
export const onCab = (c: CabPose, lx: number, ly: number): Pt => [
  c.x + (lx - CABW / 2) * c.scale,
  c.y + ly * c.scale,
];

export interface LeverLook {
  /** knob travels down the slot */
  pull?: number;
  /** amber lamp under it: an outcome reached */
  lit?: number;
  /** white tip: touched, tried */
  touched?: number;
  /** red flash, then dark */
  red?: number;
  /** the copy's painted lever turning into a working one */
  solid?: number;
  /** an empty socket: not there at all */
  socket?: number;
  /** a ring of light around one lever */
  hi?: number;
}

/**
 * The tall sealed machine. `glass` is drawn on its front in cabinet units (0..340 by 0..440);
 * the bay below the glass holds 122 levers behind a smoked cover that `bayOpen` lifts.
 */
export function Cabinet({
  x,
  y,
  scale,
  variant = 'real',
  power = 1,
  bayOpen = 0,
  lever,
  glass,
  opacity = 1,
  id,
  bulbs = 0,
  sign,
  signOpacity = 1,
}: CabPose & {
  variant?: 'real' | 'copy';
  power?: number;
  bayOpen?: number;
  lever?: (i: number) => LeverLook | null;
  glass?: ReactNode;
  opacity?: number;
  id: string;
  /** slow running phase for the marquee bulbs */
  bulbs?: number;
  /** a name lit on the marquee */
  sign?: string;
  signOpacity?: number;
}) {
  if (opacity <= 0.001) return null;
  const copy = variant === 'copy';
  const pw = 0.2 + 0.8 * power;
  const slotsD: string[] = [];
  const knobsD: string[] = [];
  const special: ReactNode[] = [];
  const open = copy ? 1 : bayOpen;
  if (open > 0.01) {
    for (let i = 0; i < LEVERS; i++) {
      const L = leverAt(i);
      const look = lever ? lever(i) : null;
      const plain =
        !look ||
        (!look.pull && !look.lit && !look.touched && !look.red && !look.solid && !look.socket && !look.hi);
      if (plain) {
        slotsD.push(`M${L.x},${L.y0}V${L.y1}`);
        knobsD.push(`M${L.x},${L.y0 + 2}h0.01`);
        continue;
      }
      const pull = clamp(look.pull ?? 0);
      const lit = clamp(look.lit ?? 0);
      const touched = clamp(look.touched ?? 0);
      const red = clamp(look.red ?? 0);
      const solid = clamp(look.solid ?? 0);
      const socket = clamp(look.socket ?? 0);
      const hi = clamp(look.hi ?? 0);
      const ky = lerp(L.y0 + 2, L.y1 - 2, pull);
      let knob = copy ? interpolateRgb(COPY, '#d9fffa')(solid) : '#7d8aa3';
      if (touched > 0 && !copy) knob = interpolateRgb('#7d8aa3', '#ffffff')(touched);
      if (red > 0) knob = interpolateRgb(knob, FAIL)(red);
      special.push(
        <g key={i} opacity={1 - socket * 0.85}>
          {hi > 0.01 && <circle cx={L.x} cy={(L.y0 + L.y1) / 2} r={9} fill="none" stroke={AGENT} strokeWidth={1.4} opacity={hi} />}
          <line
            x1={L.x}
            y1={L.y0}
            x2={L.x}
            y2={L.y1}
            stroke={red > 0.05 ? FAIL : copy ? COPY : '#0a0d14'}
            strokeOpacity={red > 0.05 ? 0.4 + 0.5 * red : copy ? 0.35 + 0.6 * solid : 1}
            strokeWidth={copy ? 1.4 + 1.2 * solid : 2.2}
            strokeDasharray={copy && solid < 0.5 ? '2 2' : undefined}
          />
          {lit > 0.01 && (
            <>
              <circle cx={L.x} cy={L.y1 + 4} r={7} fill={AMBER} opacity={0.25 * lit} />
              <circle cx={L.x} cy={L.y1 + 4} r={2.4} fill={AMBER_HI} opacity={lit} />
            </>
          )}
          {socket < 0.99 && (
            <circle
              cx={L.x}
              cy={ky}
              r={copy && solid < 0.5 && red < 0.05 ? 1.8 : 2.8}
              fill={knob}
              opacity={copy ? 0.55 + 0.45 * Math.max(solid, red) : 1}
            />
          )}
          {socket > 0.01 && (
            <rect x={L.x - 2.4} y={L.y0} width={4.8} height={LEVER_LEN} rx={2} fill="none" stroke={DIM} strokeWidth={0.8} opacity={socket * 0.7} />
          )}
          {touched > 0.01 && !copy && <circle cx={L.x} cy={ky} r={5.5} fill={AGENT} opacity={0.22 * touched} />}
          {red > 0.4 && <circle cx={L.x} cy={(L.y0 + L.y1) / 2} r={6} fill={FAIL} opacity={0.25 * red} />}
        </g>,
      );
    }
  }
  const bulbsN = 13;
  return (
    <g opacity={opacity} transform={`translate(${x - (CABW / 2) * scale},${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#323a4c" />
          <stop offset="0.55" stopColor={CAB} />
          <stop offset="1" stopColor="#12151d" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f1420" />
          <stop offset="1" stopColor="#090c13" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.32} />
          <stop offset="0.2" stopColor="#ffffff" stopOpacity={0.04} />
          <stop offset="0.85" stopColor="#ffffff" stopOpacity={0.02} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0.16} />
        </linearGradient>
        <linearGradient id={`${id}-cover`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b202c" />
          <stop offset="1" stopColor="#0e1118" />
        </linearGradient>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor={copy ? COPY : AMBER} stopOpacity={0.12} />
          <stop offset="1" stopColor={copy ? COPY : AMBER} stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* glow on the floor and around the machine */}
      <ellipse cx={CABW / 2} cy={CABH + 6} rx={CABW * 0.62} ry={16} fill="#000" opacity={copy ? 0.15 : 0.45} />
      <rect x={-90} y={-60} width={CABW + 180} height={CABH + 120} fill={`url(#${id}-halo)`} opacity={pw} />
      {/* body */}
      <rect
        x={0}
        y={0}
        width={CABW}
        height={CABH}
        rx={20}
        fill={copy ? 'rgba(95,208,196,0.05)' : `url(#${id}-body)`}
        stroke={copy ? COPY : '#3b4458'}
        strokeWidth={copy ? 2.5 : 1.5}
        strokeDasharray={copy ? '10 7' : undefined}
      />
      {!copy && <rect x={1} y={1} width={CABW - 2} height={CABH - 2} rx={19} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={3} />}
      {/* marquee */}
      <rect x={20} y={14} width={300} height={32} rx={8} fill={copy ? 'none' : '#151922'} stroke={copy ? COPY : '#3b4458'} strokeOpacity={copy ? 0.6 : 1} strokeDasharray={copy ? '6 5' : undefined} />
      {Array.from({ length: bulbsN }, (_, i) => {
        const bx = 34 + (i * 272) / (bulbsN - 1);
        if (sign && signOpacity > 0.5 && i >= 3 && i <= bulbsN - 4) return null;
        const wave = 0.55 + 0.45 * Math.sin(bulbs * 2 * Math.PI - i * 0.9);
        const hue = copy ? COPY : AMBER_HI;
        return (
          <g key={i} opacity={pw}>
            {!copy && <circle cx={bx} cy={30} r={7} fill={AMBER} opacity={0.14 * wave} />}
            <circle cx={bx} cy={30} r={copy ? 3 : 3.2} fill={copy ? 'none' : hue} stroke={copy ? hue : 'none'} strokeWidth={1.2} opacity={copy ? 0.7 : 0.45 + 0.5 * wave} />
          </g>
        );
      })}
      {sign && signOpacity > 0.01 && (
        <text x={CABW / 2} y={31} fontSize={24} fontWeight={700} fill={copy ? COPY : AMBER_HI} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} opacity={signOpacity * pw} letterSpacing={1}>
          {sign}
        </text>
      )}
      {/* glass front */}
      <rect x={GLASS.x} y={GLASS.y} width={GLASS.w} height={GLASS.h} rx={10} fill={copy ? 'rgba(10,14,22,0.55)' : `url(#${id}-glass)`} stroke={copy ? COPY : '#4a5570'} strokeOpacity={copy ? 0.7 : 1} strokeWidth={1.5} />
      <g opacity={pw}>{glass}</g>
      {!copy && (
        <path
          d={`M${GLASS.x + 30},${GLASS.y} L${GLASS.x + 90},${GLASS.y} L${GLASS.x + 20},${GLASS.y + GLASS.h} L${GLASS.x},${GLASS.y + GLASS.h} L${GLASS.x},${GLASS.y + 120} Z`}
          fill="#ffffff"
          opacity={0.035}
        />
      )}
      {/* lever bay */}
      <rect x={BAY.x} y={BAY.y} width={BAY.w} height={BAY.h} rx={8} fill={copy ? 'rgba(10,14,22,0.4)' : '#0b0e15'} stroke={copy ? COPY : '#394257'} strokeOpacity={copy ? 0.6 : 1} strokeDasharray={copy ? '6 5' : undefined} />
      {open > 0.01 && (
        <g opacity={copy ? 1 : open}>
          <path d={slotsD.join('')} stroke={copy ? COPY : '#05070b'} strokeOpacity={copy ? 0.35 : 1} strokeWidth={copy ? 1.4 : 2.2} strokeDasharray={copy ? '2 2' : undefined} />
          <path d={knobsD.join('')} stroke={copy ? COPY : '#6e7a92'} strokeOpacity={copy ? 0.55 : 1} strokeWidth={copy ? 3.6 : 5.6} strokeLinecap="round" />
          {special}
        </g>
      )}
      {!copy && open < 0.99 && (
        <g opacity={1 - open}>
          <rect x={BAY.x} y={BAY.y} width={BAY.w} height={BAY.h} rx={8} fill={`url(#${id}-cover)`} stroke="#394257" />
          <path d={`M${BAY.x + 12},${BAY.y + 10} L${BAY.x + 60},${BAY.y + 10}`} stroke="#ffffff" strokeOpacity={0.06} strokeWidth={2} />
          {[0, 1, 2, 3, 4].map((k) => (
            <line key={k} x1={BAY.x + 70} x2={BAY.x + BAY.w - 70} y1={BAY.y + 34 + k * 11} y2={BAY.y + 34 + k * 11} stroke="#000" strokeOpacity={0.5} strokeWidth={4} strokeLinecap="round" />
          ))}
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the clock ring ─────────────────────────

const arcD = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  // angles in turns, 0 at twelve o'clock, clockwise
  if (a1 - a0 >= 0.9999) {
    return `M${cx},${cy - r} A${r},${r} 0 1 1 ${cx - 0.01},${cy - r}`;
  }
  const p = (a: number): Pt => [cx + r * Math.sin(a * 2 * Math.PI), cy - r * Math.cos(a * 2 * Math.PI)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${a1 - a0 > 0.5 ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)}`;
};
export { arcD };

/** Sixteen hours around a ring. `draw` is how much of the ring exists, `sweep` how many hours are used. */
export function ClockRing({
  cx,
  cy,
  r,
  draw = 1,
  sweep = 0,
  color = AGENT,
  opacity = 1,
  width = 6,
  inward = false,
}: {
  cx: number;
  cy: number;
  r: number;
  draw?: number;
  sweep?: number;
  color?: string;
  opacity?: number;
  width?: number;
  inward?: boolean;
}) {
  if (opacity <= 0.001 || draw <= 0.001) return null;
  const ticks: ReactNode[] = [];
  for (let h = 0; h < 16; h++) {
    const u = h / 16;
    if (u > draw + 1e-6) break;
    const a = u * 2 * Math.PI;
    const major = h % 4 === 0;
    const dir = inward ? -1 : 1;
    const r0 = r + dir * width * 0.9;
    const r1 = r + dir * (width * 0.9 + (major ? 14 : 8));
    ticks.push(
      <line
        key={h}
        x1={cx + r0 * Math.sin(a)}
        y1={cy - r0 * Math.cos(a)}
        x2={cx + r1 * Math.sin(a)}
        y2={cy - r1 * Math.cos(a)}
        stroke={DIM}
        strokeWidth={major ? 2.5 : 1.5}
        strokeLinecap="round"
      />,
    );
  }
  const sw = clamp(sweep / 16, 0, draw);
  return (
    <g opacity={opacity} fill="none">
      <path d={arcD(cx, cy, r, 0, draw)} stroke="#4a5570" strokeWidth={width} strokeLinecap="round" opacity={0.7} />
      {sw > 0.001 && (
        <>
          <path d={arcD(cx, cy, r, 0, sw)} stroke={color} strokeWidth={width * 3} opacity={0.12} strokeLinecap="round" />
          <path d={arcD(cx, cy, r, 0, sw)} stroke={color} strokeWidth={width} strokeLinecap="round" />
        </>
      )}
      {ticks}
    </g>
  );
}

// ───────────────────────── restart ─────────────────────────

/** ⏻ — the power glyph. `on` 0 is off (dark), 1 is on (bright). */
export function PowerGlyph({
  x,
  y,
  size = 30,
  on = 1,
  opacity = 1,
  color = AGENT,
}: {
  x: number;
  y: number;
  size?: number;
  on?: number;
  opacity?: number;
  color?: string;
}) {
  if (opacity <= 0.001) return null;
  const r = size * 0.42;
  const c = interpolateRgb('#4a5570', color)(clamp(on));
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round">
      <circle cx={x} cy={y} r={size * 0.85} fill={color} stroke="none" opacity={0.08 + 0.1 * on} />
      <path d={arcD(x, y, r, 0.1, 0.9)} stroke={c} strokeWidth={size * 0.11} />
      <line x1={x} y1={y - r * 1.25} x2={x} y2={y - r * 0.15} stroke={c} strokeWidth={size * 0.11} />
    </g>
  );
}

/**
 * The saved data: a small disk (a stack of platters). The real site's holds amber dots, one per booked seat it
 * wrote down; the copy's is a dashed teal outline. A restart never dims it.
 */
export function Disk({
  x,
  y,
  variant = 'real',
  dots = 0,
  pulse = 0,
  opacity = 1,
  w = 70,
  h = 46,
}: {
  x: number;
  y: number;
  variant?: 'real' | 'copy';
  /** 0..3: how many amber dots it holds (fractions fade in) */
  dots?: number;
  pulse?: number;
  opacity?: number;
  w?: number;
  h?: number;
}) {
  if (opacity <= 0.001) return null;
  const copy = variant === 'copy';
  const ry = h * 0.2;
  const x0 = x - w / 2;
  const top = y - h / 2;
  const stroke = copy ? COPY : '#9aa8c4';
  const body = `M${x0},${top} V${top + h} A${w / 2},${ry} 0 0 0 ${x0 + w},${top + h} V${top}`;
  return (
    <g opacity={opacity}>
      {pulse > 0.01 && <ellipse cx={x} cy={y + 4} rx={w * 0.85} ry={h * 0.85} fill={copy ? COPY : AMBER} opacity={0.14 * pulse} />}
      <path d={body} fill={copy ? 'rgba(95,208,196,0.06)' : '#1c2333'} stroke={stroke} strokeWidth={2} strokeDasharray={copy ? '5 4' : undefined} />
      <path d={`M${x0},${top + h * 0.45} A${w / 2},${ry} 0 0 0 ${x0 + w},${top + h * 0.45}`} fill="none" stroke={stroke} strokeWidth={1.4} opacity={0.6} strokeDasharray={copy ? '5 4' : undefined} />
      <ellipse cx={x} cy={top} rx={w / 2} ry={ry} fill={copy ? 'rgba(95,208,196,0.1)' : '#2a3347'} stroke={stroke} strokeWidth={2} strokeDasharray={copy ? '5 4' : undefined} />
      {[0, 1, 2].map((k) => {
        const u = clamp(dots - k);
        if (u <= 0.01) return null;
        const cx = x + (k - 1) * 17;
        const cy = top + h * 0.72;
        return (
          <g key={k} opacity={u}>
            <circle cx={cx} cy={cy} r={9} fill={AMBER} opacity={0.25} />
            <circle cx={cx} cy={cy} r={5.5} fill={AMBER_HI} />
          </g>
        );
      })}
    </g>
  );
}

/** A padlock, closed by `shut` (the shackle drops). */
export function Padlock({ x, y, size = 18, shut = 1, color = DIM }: { x: number; y: number; size?: number; shut?: number; color?: string }) {
  const s = size;
  const lift = (1 - clamp(shut)) * s * 0.35;
  return (
    <g>
      <path
        d={`M${x - s * 0.28},${y - s * 0.05 - lift} V${y - s * 0.32 - lift} A${s * 0.28},${s * 0.28} 0 0 1 ${x + s * 0.28},${y - s * 0.32 - lift} V${y - s * 0.05 - (lift > 0 ? 0 : 0)}`}
        fill="none"
        stroke={color}
        strokeWidth={s * 0.11}
        strokeLinecap="round"
      />
      <rect x={x - s * 0.42} y={y - s * 0.08} width={s * 0.84} height={s * 0.62} rx={s * 0.1} fill={color} />
    </g>
  );
}

/** A thin pointer line from a label to the thing it names. */
export function Leader({ a, b, color = DIM, opacity = 1 }: { a: Pt; b: Pt; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={1.5} opacity={0.7} />
      <circle cx={b[0]} cy={b[1]} r={3} fill={color} />
    </g>
  );
}

/** A label on a small dark plate, for text that sits over busy marks. */
export function Tag({
  x,
  y,
  children,
  size = 26,
  color = INK,
  anchor = 'start',
  opacity = 1,
  chars,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  /** length of the text, for the plate */
  chars: number;
}) {
  if (opacity <= 0.001) return null;
  const w = chars * size * 0.56 + size * 0.8;
  const x0 = anchor === 'start' ? x - size * 0.4 : anchor === 'middle' ? x - w / 2 : x - w + size * 0.4;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - size * 0.75} width={w} height={size * 1.5} rx={size * 0.4} fill="#0b0e15" opacity={0.82} />
      <Label x={x} y={y} size={size} color={color} anchor={anchor}>
        {children}
      </Label>
    </g>
  );
}

/** Points around a rounded rectangle, clockwise from the middle of the top edge. */
export function roundRectPath(x0: number, y0: number, x1: number, y1: number, r: number, n = 240): Pt[] {
  const cx = (x0 + x1) / 2;
  const segs: Pt[] = [];
  const corner = (ccx: number, ccy: number, a0: number) => {
    for (let k = 0; k <= 6; k++) {
      const a = a0 + (k / 6) * (Math.PI / 2);
      segs.push([ccx + r * Math.cos(a), ccy + r * Math.sin(a)]);
    }
  };
  segs.push([cx, y0]);
  corner(x1 - r, y0 + r, -Math.PI / 2);
  corner(x1 - r, y1 - r, 0);
  corner(x0 + r, y1 - r, Math.PI / 2);
  corner(x0 + r, y0 + r, Math.PI);
  segs.push([cx, y0]);
  void n;
  return segs;
}

/** Sixteen hours, traced around a frame: ticks for every hour, a bright sweep for the hours used. */
export function TimerFrame({
  x0,
  y0,
  x1,
  y1,
  r = 18,
  draw = 1,
  sweep = 0,
  color = AGENT,
  opacity = 1,
  mark,
}: {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  r?: number;
  draw?: number;
  sweep?: number;
  color?: string;
  opacity?: number;
  /** hours at which to draw a bright notch */
  mark?: number;
}) {
  if (opacity <= 0.001 || draw <= 0.001) return null;
  const pts = roundRectPath(x0, y0, x1, y1, r);
  const base = cutPolyline(pts, draw).pts;
  const used = cutPolyline(pts, clamp(sweep / 16, 0, draw)).pts;
  const ticks: ReactNode[] = [];
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  for (let h = 0; h < 16; h++) {
    if (h / 16 > draw + 1e-6) break;
    const p = cutPolyline(pts, h / 16).tip;
    const dx = p[0] - cx;
    const dy = p[1] - cy;
    // outward normal, roughly: push away from the centre along the dominant axis
    const ax = Math.abs(dx) / (x1 - x0) > Math.abs(dy) / (y1 - y0);
    const nx = ax ? Math.sign(dx) : 0;
    const ny = ax ? 0 : Math.sign(dy);
    const len = h % 4 === 0 ? 14 : 8;
    ticks.push(
      <line key={h} x1={p[0] + nx * 5} y1={p[1] + ny * 5} x2={p[0] + nx * (5 + len)} y2={p[1] + ny * (5 + len)} stroke={DIM} strokeWidth={h % 4 === 0 ? 2.5 : 1.5} strokeLinecap="round" />,
    );
  }
  const markPt = mark !== undefined ? cutPolyline(pts, mark / 16).tip : null;
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={pathD(base)} stroke="#4a5570" strokeWidth={4} />
      {used.length > 1 && (
        <>
          <path d={pathD(used)} stroke={color} strokeWidth={14} opacity={0.12} />
          <path d={pathD(used)} stroke={color} strokeWidth={4} />
        </>
      )}
      {ticks}
      {markPt && <circle cx={markPt[0]} cy={markPt[1]} r={7} fill={color} stroke="#0b0e15" strokeWidth={2} />}
    </g>
  );
}
