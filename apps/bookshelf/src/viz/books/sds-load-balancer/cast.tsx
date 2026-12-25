// The Load Balancer: the recurring cast. A red envelope (the request), the heavy slate door with a dial (the load
// balancer), tall slate servers with a fill bar, the teal edge tower with its shelf, and the amber clock ring that
// drains around anything with a time to live. Plus a dotted globe drawn as a real orthographic projection.
import type { ReactNode } from 'react';
import { geoInterpolate, interpolateRgb } from 'd3';
import { colors } from '../../core';

// ───────────────────────── palette ─────────────────────────
export const REQ = '#e8434a'; // the request
export const REQ_DARK = '#9e1f27';
export const DOOR = '#2c3a48'; // the balancer
export const DOOR_HI = '#4b6075';
export const RIM = '#b9cadb';
export const SERVER = '#4f6173';
export const SERVER_HI = '#6d8296';
export const EDGE = '#17a2ac'; // the edge tower
export const CLOCK = '#e9ac2a'; // time to live
export const TROUBLE = '#ff6f8a'; // something going wrong
export const RIGHT = '#3ddc97'; // healthy / right
export const GREY = '#7d8894';
export const TXT = '#eef2f6';
export const MUTE = '#a3b1c0';
export const FONT = colors.font.ui;
export const MONO = colors.font.mono;

// ───────────────────────── small math ─────────────────────────
export type P = [number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 before a, 1 after b, linear between */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));
const mixers = new Map<string, (u: number) => string>();
export const mix = (a: string, b: string, u: number) => {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const k = a + '|' + b;
  let f = mixers.get(k);
  if (!f) {
    f = interpolateRgb(a, b);
    mixers.set(k, f);
  }
  return f(u);
};
/** point on a quadratic bezier */
export const quad = (a: P, c: P, b: P, u: number): P => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
};

// ───────────────────────── text ─────────────────────────
export function Label({
  x,
  y,
  children,
  size = 28,
  color = TXT,
  opacity = 1,
  anchor = 'middle',
  weight = 600,
  mono = false,
  halo = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  mono?: boolean;
  halo?: boolean;
}) {
  if (opacity <= 0.001) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      opacity={opacity}
      textAnchor={anchor}
      fontFamily={mono ? MONO : FONT}
      fontWeight={weight}
      dominantBaseline="middle"
      stroke={halo ? '#0a1016' : undefined}
      strokeWidth={halo ? size * 0.28 : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

// ───────────────────────── the request ─────────────────────────
export interface EnvelopeProps {
  x: number;
  y: number;
  w?: number;
  rot?: number;
  /** 0 sealed, 1 flap fully open */
  flap?: number;
  /** thick border and a padlock: encrypted */
  locked?: number;
  tag?: string;
  crossed?: number;
  opacity?: number;
  color?: string;
  /** a heavy, emphasised flap seam */
  bold?: number;
  glow?: number;
}
export function Envelope({
  x,
  y,
  w = 60,
  rot = 0,
  flap = 0,
  locked = 0,
  tag,
  crossed = 0,
  opacity = 1,
  color = REQ,
  bold = 0,
  glow = 0,
}: EnvelopeProps) {
  if (opacity <= 0.01) return null;
  const h = w * 0.66;
  const tipY = lerp(h * 0.56, -h * 0.62, flap) - h / 2;
  const flapPath = `M${-w / 2} ${-h / 2} L0 ${tipY} L${w / 2} ${-h / 2} Z`;
  const flapEl = (
    <path
      d={flapPath}
      fill={flap > 0.5 ? REQ_DARK : mix(color, '#ffffff', 0.08)}
      stroke={mix(REQ_DARK, '#ffffff', 0.15 + bold * 0.6)}
      strokeWidth={w * (0.035 + bold * 0.05)}
      strokeLinejoin="round"
    />
  );
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
      {glow > 0 && <circle r={w * 0.9} fill={REQ} opacity={0.18 * glow} />}
      {tipY < -h / 2 && flapEl}
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={w * 0.08}
        fill={color}
        stroke={locked > 0 ? mix(color, '#ffffff', locked) : mix(color, '#000000', 0.25)}
        strokeWidth={lerp(w * 0.03, w * 0.09, locked)}
      />
      <path
        d={`M${-w / 2} ${h / 2} L${-w * 0.12} ${0} M${w / 2} ${h / 2} L${w * 0.12} ${0}`}
        stroke={mix(color, '#000000', 0.3)}
        strokeWidth={w * 0.025}
        opacity={0.7}
      />
      {tipY >= -h / 2 && flapEl}
      {locked > 0 && (
        <g transform={`translate(${w * 0.36},${-h * 0.44}) scale(${w / 50})`} opacity={locked}>
          <path d="M-5 -3 V-7 A5 5 0 0 1 5 -7 V-3" fill="none" stroke="#fff" strokeWidth={2.4} />
          <rect x={-7.5} y={-3.5} width={15} height={12} rx={2} fill="#fff" />
        </g>
      )}
      {tag && (
        <text
          y={h * 0.12}
          fontSize={w * 0.42}
          fill="#fff"
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily={FONT}
          fontWeight={800}
        >
          {tag}
        </text>
      )}
      {crossed > 0 && (
        <g opacity={crossed} stroke={TROUBLE} strokeWidth={w * 0.11} strokeLinecap="round">
          <path d={`M${-w * 0.42} ${-h * 0.62} L${w * 0.42} ${h * 0.62} M${w * 0.42} ${-h * 0.62} L${-w * 0.42} ${h * 0.62}`} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the balancer ─────────────────────────
export const doorPath = (x: number, y: number, w: number, h: number) => {
  const r = w / 2;
  return `M${x} ${y + h} L${x} ${y + r} A${r} ${r} 0 0 1 ${x + w} ${y + r} L${x + w} ${y + h} Z`;
};

export interface DoorProps {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0..1 reveal from the floor up */
  rise?: number;
  name?: number;
  nameText?: [string, string];
  /** dial needle angle, degrees, 0 = up */
  dial?: number;
  dialOn?: number;
  mode?: string;
  modeOpacity?: number;
  /** 0..1 turns the body trouble-red */
  alarm?: number;
  crack?: number;
  /** 0 solid, 1 dashed outline only */
  passive?: number;
  opacity?: number;
  /** the light sweep, any number; it is used mod 1 */
  sheen?: number;
  /** a window cut through the door: x, y, w, h */
  hole?: [number, number, number, number];
  nameSize?: number;
  children?: ReactNode;
}
export function Door({
  id,
  x,
  y,
  w,
  h,
  rise = 1,
  name = 1,
  nameText = ['Load', 'balancer'],
  dial = 0,
  dialOn = 1,
  mode,
  modeOpacity = 1,
  alarm = 0,
  crack = 0,
  passive = 0,
  opacity = 1,
  sheen = 0,
  hole,
  nameSize: nameSizeIn,
  children,
}: DoorProps) {
  if (opacity <= 0.01 || rise <= 0.001) return null;
  const holeD = hole && hole[2] > 1 && hole[3] > 1 ? `M${hole[0]} ${hole[1]} v${hole[3]} h${hole[2]} v${-hole[3]} Z` : '';
  const d = doorPath(x, y, w, h) + holeD;
  const clipY = y + h * (1 - rise);
  const top = mix(DOOR_HI, '#7a2a36', alarm);
  const bot = mix(DOOR, '#3b1820', alarm);
  const cx = x + w / 2;
  const dialR = w * 0.21;
  const dialY = y + w * 0.5;
  const nameSize = nameSizeIn ?? Math.min(34, w * 0.13);
  const sw = ((sheen % 1) + 1) % 1;
  const fillOp = 1 - passive;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bot} />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset={Math.max(0, sw - 0.15)} stopColor="#fff" stopOpacity={0} />
          <stop offset={sw} stopColor="#fff" stopOpacity={0.09} />
          <stop offset={Math.min(1, sw + 0.15)} stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={x - 40} y={clipY} width={w + 80} height={h * rise + 40} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        {/* soft glow on the floor */}
        <ellipse cx={cx} cy={y + h + 6} rx={w * 0.62} ry={14} fill="#000" opacity={0.35 * fillOp} />
        {/* thickness: a darker side slab */}
        <path d={doorPath(x + 12, y + 8, w, h - 8) + holeD} fill="#141c25" opacity={fillOp} fillRule="evenodd" />
        <path d={d} fill={`url(#${id}-body)`} opacity={fillOp} fillRule="evenodd" />
        <path d={d} fill={`url(#${id}-sheen)`} opacity={fillOp} fillRule="evenodd" />
        <path
          d={d}
          fill="none"
          stroke={mix(RIM, TROUBLE, alarm)}
          strokeWidth={passive > 0 ? 3 : 2}
          strokeOpacity={lerp(0.55, 0.95, passive)}
          strokeDasharray={passive > 0.02 ? '14 10' : undefined}
        />
        {/* inner panel */}
        <path
          d={doorPath(x + w * 0.09, y + w * 0.09, w * 0.82, h - w * 0.09 - 18)}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.08 * fillOp}
          strokeWidth={2}
        />
        {/* the dial */}
        {dialOn > 0 && (
          <g opacity={dialOn * lerp(1, 0.5, passive)} transform={`translate(${cx},${dialY})`}>
            <circle r={dialR + 8} fill="#0f161e" stroke={RIM} strokeOpacity={0.4} strokeWidth={2} />
            <circle r={dialR} fill="#1a2430" />
            {[-90, -30, 30, 90].map((a) => (
              <line
                key={a}
                x1={Math.sin((a * Math.PI) / 180) * (dialR - 4)}
                y1={-Math.cos((a * Math.PI) / 180) * (dialR - 4)}
                x2={Math.sin((a * Math.PI) / 180) * (dialR - 14)}
                y2={-Math.cos((a * Math.PI) / 180) * (dialR - 14)}
                stroke={TXT}
                strokeWidth={3}
                strokeLinecap="round"
                opacity={0.7}
              />
            ))}
            <g transform={`rotate(${dial})`}>
              <path d={`M-5 6 L0 ${-dialR + 10} L5 6 Z`} fill={CLOCK} />
            </g>
            <circle r={7} fill={CLOCK} />
          </g>
        )}
        {mode && modeOpacity > 0 && (
          <g opacity={modeOpacity * dialOn}>
            <rect
              x={cx - w * 0.4}
              y={dialY + dialR + 18}
              width={w * 0.8}
              height={40}
              rx={8}
              fill="#0f161e"
              stroke={CLOCK}
              strokeOpacity={0.6}
            />
            <Label x={cx} y={dialY + dialR + 39} size={Math.min(26, w * 0.095)} color={CLOCK}>
              {mode}
            </Label>
          </g>
        )}
        {name > 0 && (
          <g opacity={name}>
            <Label x={cx} y={y + h - 112} size={nameSize} weight={800}>
              {nameText[0]}
            </Label>
            <Label x={cx} y={y + h - 112 + nameSize * 1.15} size={nameSize} weight={800}>
              {nameText[1]}
            </Label>
          </g>
        )}
        {children}
        {crack > 0 && (
          <path
            d={`M${cx + w * 0.05} ${y} L${cx - w * 0.08} ${y + h * 0.22} L${cx + w * 0.1} ${y + h * 0.4} L${cx - w * 0.06} ${
              y + h * 0.6
            } L${cx + w * 0.08} ${y + h * 0.8} L${cx - w * 0.02} ${y + h}`}
            fill="none"
            stroke={TROUBLE}
            strokeWidth={5}
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - crack}
          />
        )}
      </g>
    </g>
  );
}

/** a padlock, centred at x,y, s = height */
export function Padlock({ x, y, s, color = CLOCK, opacity = 1, open = 0 }: { x: number; y: number; s: number; color?: string; opacity?: number; open?: number }) {
  if (opacity <= 0.01) return null;
  const k = s / 40;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
      <path
        d={`M-10 -2 V-12 A10 10 0 0 1 10 -12 V${lerp(-2, -12, open)}`}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <rect x={-15} y={-4} width={30} height={24} rx={4} fill={color} />
      <circle cx={0} cy={6} r={3.5} fill="#1a1205" />
      <rect x={-1.5} y={6} width={3} height={8} fill="#1a1205" />
    </g>
  );
}

// ───────────────────────── a server ─────────────────────────
export interface ServerProps {
  id: string;
  x: number; // centre
  y: number; // top
  w: number;
  h: number;
  fill?: number;
  /** 0 healthy, 1 down: grey with a red cross */
  down?: number;
  /** status dot: 1 green, 0 grey */
  dot?: number;
  label?: string;
  opacity?: number;
  /** the fill bar's colour mix toward trouble */
  hot?: number;
  children?: ReactNode;
}
export function Server({ id, x, y, w, h, fill = 0, down = 0, dot = 1, label, opacity = 1, hot = 0, children }: ServerProps) {
  if (opacity <= 0.01) return null;
  const left = x - w / 2;
  const bw = w * 0.34;
  const bx = x - bw / 2;
  const by = y + 46;
  const bh = h - 70;
  const f = clamp(fill);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={mix(SERVER_HI, '#6b6f74', down)} />
          <stop offset="0.55" stopColor={mix(SERVER, '#50545a', down)} />
          <stop offset="1" stopColor={mix('#36444f', '#3a3d42', down)} />
        </linearGradient>
      </defs>
      <rect x={left + 8} y={y + 8} width={w} height={h} rx={10} fill="#0d1218" opacity={0.6} />
      <rect x={left} y={y} width={w} height={h} rx={10} fill={`url(#${id}-g)`} stroke={RIM} strokeOpacity={0.35} strokeWidth={1.5} />
      {/* status dot */}
      <circle cx={x} cy={y + 22} r={9} fill={mix(GREY, RIGHT, dot * (1 - down))} />
      {dot * (1 - down) > 0.5 && <circle cx={x} cy={y + 22} r={15} fill={RIGHT} opacity={0.18} />}
      {/* fill bar */}
      <rect x={bx} y={by} width={bw} height={bh} rx={5} fill="#141b23" />
      {f > 0 && (
        <rect
          x={bx + 3}
          y={by + 3 + (bh - 6) * (1 - f)}
          width={bw - 6}
          height={(bh - 6) * f}
          rx={3}
          fill={mix(mix('#9fb4c9', TROUBLE, hot), GREY, down)}
        />
      )}
      {label && (
        <Label x={x} y={y + h + 30} size={26} color={mix(TXT, GREY, down)} weight={700}>
          {label}
        </Label>
      )}
      {down > 0 && (
        <g opacity={down} stroke={TROUBLE} strokeWidth={9} strokeLinecap="round">
          <path d={`M${left + 8} ${y + h * 0.3} L${left + w - 8} ${y + h * 0.3 + w - 16} M${left + w - 8} ${y + h * 0.3} L${left + 8} ${y + h * 0.3 + w - 16}`} />
        </g>
      )}
      {children}
    </g>
  );
}

// ───────────────────────── the clock ─────────────────────────
/** amber ring that drains clockwise; left = share still to live */
export function ClockRing({ cx, cy, r, left, opacity = 1, width = 7 }: { cx: number; cy: number; r: number; left: number; opacity?: number; width?: number }) {
  if (opacity <= 0.01) return null;
  const l = clamp(left);
  const a = l * Math.PI * 2;
  const large = l > 0.5 ? 1 : 0;
  const ex = cx + r * Math.sin(a);
  const ey = cy - r * Math.cos(a);
  return (
    <g opacity={opacity}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={CLOCK} strokeOpacity={0.2} strokeWidth={width} />
      {l >= 0.999 ? (
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={CLOCK} strokeWidth={width} />
      ) : l > 0.002 ? (
        <path d={`M${cx} ${cy - r} A${r} ${r} 0 ${large} 1 ${ex} ${ey}`} fill="none" stroke={CLOCK} strokeWidth={width} strokeLinecap="round" />
      ) : null}
    </g>
  );
}

/** a document: a page with a folded corner */
export function FileIcon({ x, y, s, label, color = '#e8edf2', opacity = 1, textColor = '#1b2430' }: { x: number; y: number; s: number; label?: string; color?: string; opacity?: number; textColor?: string }) {
  if (opacity <= 0.01) return null;
  const w = s * 0.78;
  const h = s;
  return (
    <g transform={`translate(${x - w / 2},${y - h / 2})`} opacity={opacity}>
      <path d={`M0 0 H${w * 0.7} L${w} ${h * 0.24} V${h} H0 Z`} fill={color} />
      <path d={`M${w * 0.7} 0 V${h * 0.24} H${w}`} fill={mix(color, '#000000', 0.2)} />
      {label && (
        <text x={w / 2} y={h * 0.62} fontSize={s * 0.36} textAnchor="middle" dominantBaseline="middle" fill={textColor} fontFamily={FONT} fontWeight={800}>
          {label}
        </text>
      )}
    </g>
  );
}

// ───────────────────────── the edge tower ─────────────────────────
/** teal tower standing on (x, base); shelf near the top where a copy sits */
export function Tower({ id, x, base, h, w = 58, opacity = 1, children, rise = 1 }: { id: string; x: number; base: number; h: number; w?: number; opacity?: number; children?: ReactNode; rise?: number }) {
  if (opacity <= 0.01 || rise <= 0.001) return null;
  const hh = h * rise;
  const top = base - hh;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-t`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3cc7cf" />
          <stop offset="0.6" stopColor={EDGE} />
          <stop offset="1" stopColor="#0b5d63" />
        </linearGradient>
      </defs>
      <ellipse cx={x} cy={base} rx={w * 0.8} ry={7} fill="#000" opacity={0.35} />
      <path d={`M${x - w / 2} ${base} L${x - w * 0.42} ${top + 14} Q${x} ${top - 8} ${x + w * 0.42} ${top + 14} L${x + w / 2} ${base} Z`} fill={`url(#${id}-t)`} stroke="#bff3f5" strokeOpacity={0.5} strokeWidth={1.5} />
      {rise > 0.6 && (
        <g opacity={span(rise, 0.6, 1)}>
          <rect x={x - w * 0.34} y={top + 22} width={w * 0.68} height={w * 0.62} rx={4} fill="#06373b" />
          <line x1={x - w * 0.34} x2={x + w * 0.34} y1={top + 22 + w * 0.62} y2={top + 22 + w * 0.62} stroke="#bff3f5" strokeWidth={2} />
        </g>
      )}
      {children}
    </g>
  );
}

// ───────────────────────── the globe ─────────────────────────
export interface View {
  cx: number;
  cy: number;
  r: number;
  /** degrees of longitude at the centre */
  lon: number;
  /** degrees of latitude at the centre */
  lat: number;
}
const RAD = Math.PI / 180;
export interface Spot {
  x: number;
  y: number;
  z: number;
}
/** unit vector for lon/lat */
export const vec = (lon: number, lat: number): [number, number, number] => {
  const l = lat * RAD;
  const p = lon * RAD;
  return [Math.cos(l) * Math.cos(p), Math.cos(l) * Math.sin(p), Math.sin(l)];
};
/** orthographic projection of a point at height lift (1 = surface) */
export function project(v: View, lon: number, lat: number, lift = 1): Spot {
  const p = (lon - v.lon) * RAD;
  const l = lat * RAD;
  const t = v.lat * RAD;
  const X = Math.cos(l) * Math.sin(p);
  const Y = Math.sin(l);
  const Z = Math.cos(l) * Math.cos(p);
  const Y2 = Y * Math.cos(t) - Z * Math.sin(t);
  const Z2 = Y * Math.sin(t) + Z * Math.cos(t);
  return { x: v.cx + v.r * lift * X, y: v.cy - v.r * lift * Y2, z: Z2 };
}

// Coarse coastlines (lon, lat), traced by hand: enough to read as the Atlantic and its shores.
const LAND: P[][] = [
  // North America
  [[-168, 66], [-162, 70], [-140, 70], [-128, 70], [-115, 68], [-95, 72], [-82, 73], [-80, 63], [-94, 60], [-92, 57], [-82, 55], [-78, 52], [-79, 58], [-77, 62], [-70, 60], [-64, 60], [-61, 56], [-56, 52], [-60, 47], [-65, 45], [-67, 44], [-70, 42], [-74, 40.5], [-76, 38], [-76, 35], [-81, 31], [-80, 26], [-81, 25], [-83, 29], [-85, 30], [-90, 29], [-94, 29.5], [-97, 27], [-97, 22], [-95, 18.5], [-91, 18.5], [-88, 21], [-87, 16], [-83, 15], [-83, 10], [-79, 9], [-77, 8], [-80, 7.5], [-83, 8.5], [-86, 11], [-88, 13], [-92, 14.5], [-96, 15.7], [-102, 18], [-106, 23], [-110, 24], [-112, 29], [-115, 31], [-117, 32.5], [-121, 35], [-124, 40], [-124, 46], [-123, 49], [-128, 51], [-134, 57], [-140, 60], [-147, 61], [-152, 59], [-158, 57], [-162, 55], [-158, 58], [-165, 60], [-166, 64]],
  // Greenland
  [[-73, 78], [-60, 82], [-30, 83], [-20, 80], [-20, 72], [-24, 69], [-35, 66], [-42, 60], [-48, 61], [-53, 66], [-56, 72], [-66, 76]],
  // South America
  [[-80, 9], [-75, 11], [-71, 12], [-62, 10.5], [-55, 6], [-50, 2], [-50, -1], [-44, -2.5], [-35, -5], [-35, -9], [-39, -14], [-40, -21], [-48, -26], [-53, -34], [-58, -38], [-62, -39], [-65, -42], [-67, -46], [-69, -51], [-68, -55], [-72, -53], [-75, -48], [-73, -40], [-71.5, -30], [-70, -18], [-76, -14], [-81, -6], [-80, -1], [-77, 4], [-77.5, 7]],
  // Eurasia
  [[-9.5, 37], [-9, 43], [-2, 43.5], [-1.5, 46], [-4.5, 48], [-1.5, 49.5], [2, 51], [4.5, 53], [8, 54], [8.5, 57], [10.5, 57.7], [12.5, 56], [14, 54.5], [19, 54.5], [21, 57], [24, 59.5], [29, 60], [23, 60.5], [21.5, 63], [25, 65.5], [21, 65], [17.5, 62.5], [18.5, 60], [16, 56.3], [12.8, 56], [11, 59], [5.5, 59], [5, 62], [11, 64.5], [15, 68], [20, 70], [28, 71], [33, 69.5], [41, 67], [44, 68.5], [54, 69], [60, 69.5], [68, 72], [80, 73], [100, 77], [115, 74], [130, 72], [140, 72], [160, 70], [180, 68], [180, 62], [163, 60], [157, 51], [156, 57], [142, 59], [135, 54], [141, 48], [130, 42], [127, 39.5], [121, 40], [122, 37], [119, 35], [122, 31], [120, 27], [115, 22.5], [108, 21.5], [106, 19], [109, 12], [105, 8.5], [103, 10], [100, 13.5], [99, 10], [103, 1.5], [98, 8], [98, 16], [94, 16], [92, 22], [88, 22], [80, 15.5], [77, 8], [73, 17], [72.5, 21], [67, 24.5], [61, 25], [57, 26.5], [56.5, 24], [59.5, 22.5], [55, 17], [52, 16], [45, 13], [43, 13], [39, 21], [35, 28], [34.5, 29.5], [32.5, 30], [35, 33], [36, 36.5], [30, 36.3], [27, 37], [26, 40], [29, 41], [23, 40.5], [22.5, 36.5], [21, 38.5], [19.5, 41.5], [13.5, 45.5], [12.5, 44], [16, 41.5], [18.5, 40], [15.5, 38], [15.7, 40], [12, 42], [10.5, 43], [7, 43.6], [3, 43.3], [3.2, 42], [0, 39.5], [-0.5, 38], [-2, 36.8], [-5.5, 36], [-7, 37]],
  // Africa
  [[-17, 21], [-16, 14], [-17, 14.7], [-14, 10.5], [-11, 7], [-7.5, 4.5], [-2, 5], [2, 6.3], [5.5, 4.3], [8.5, 4.5], [9.7, 2.5], [9, -1], [12, -5], [13.5, -12], [11.8, -17], [14.5, -22.5], [15.2, -27], [18.4, -34.2], [20, -34.8], [25.5, -34], [30.5, -31], [32.6, -26], [35.5, -24], [35.3, -21], [40.5, -15], [40.5, -10.5], [39.3, -6.5], [41, -1.5], [43, 1.5], [48, 5], [51, 11.7], [44, 10.5], [43, 12.5], [39, 15.5], [38.5, 18], [37, 21], [35.5, 24], [33, 28.5], [32.5, 30], [29, 30.8], [25, 31.5], [20, 32], [19, 30.3], [15.5, 31.5], [11, 33], [10, 37], [3, 36.8], [-2, 35], [-6, 35.8], [-9.5, 32], [-10, 29], [-13, 27.5], [-15, 24.5]],
  // Great Britain
  [[-5.7, 50], [1.5, 51], [1.7, 52.7], [0, 53.5], [-1.6, 55.5], [-2, 57.6], [-3.3, 58.6], [-5, 58.6], [-6.2, 57.5], [-5.6, 55.4], [-4.9, 54.8], [-3, 53.9], [-4.6, 53.2], [-5.3, 51.8], [-3.2, 51.4], [-4.6, 51.2]],
  // Ireland
  [[-6, 52], [-6, 54], [-7.5, 55.2], [-10, 54.2], [-10.3, 51.6], [-8, 51.6]],
  // Iceland
  [[-22, 64], [-14, 64.5], [-13.6, 65.5], [-16.5, 66.5], [-22.5, 66.4], [-24, 65.5]],
  // Cuba
  [[-85, 22], [-74, 20], [-77.5, 20.5], [-82, 23]],
];
const inside = (poly: P[], lon: number, lat: number) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
/** land dots, equal-area-ish, computed once */
export const LAND_DOTS: P[] = (() => {
  const out: P[] = [];
  const step = 1.9;
  for (let lat = -80; lat <= 84; lat += step) {
    const dl = step / Math.max(0.2, Math.cos(lat * RAD));
    for (let lon = -180; lon < 180; lon += dl) {
      const jlon = lon + ((Math.abs(lat * 7.3) % 1) - 0.5) * dl * 0.5;
      if (LAND.some((p) => inside(p, jlon, lat))) out.push([jlon, lat]);
    }
  }
  return out;
})();

/** All visible land dots as a few <path> elements, brighter toward the middle. */
export function LandDots({ v, color = '#9fc1d8', dot = 2.1, opacity = 1 }: { v: View; color?: string; dot?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const buckets = ['', '', '', ''];
  const r = Math.min(3.6, dot * (v.r / 260));
  for (const [lon, lat] of LAND_DOTS) {
    const s = project(v, lon, lat);
    if (s.z <= 0.02 || s.x < -10 || s.x > 1290 || s.y < -10 || s.y > 730) continue;
    const b = s.z > 0.6 ? 3 : s.z > 0.35 ? 2 : s.z > 0.15 ? 1 : 0;
    buckets[b] += `M${(s.x - r).toFixed(1)} ${s.y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }
  const ops = [0.25, 0.45, 0.7, 0.95];
  return (
    <g opacity={opacity}>
      {buckets.map((d, i) => (d ? <path key={i} d={d} fill={color} opacity={ops[i]} /> : null))}
    </g>
  );
}

/** the sphere itself: shaded ocean, rim light */
export function Sphere({ id, v, opacity = 1 }: { id: string; v: View; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${id}-sea`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#1f3a52" />
          <stop offset="0.7" stopColor="#11222f" />
          <stop offset="1" stopColor="#0a141c" />
        </radialGradient>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.84" stopColor="#5fb4e0" stopOpacity={0} />
          <stop offset="0.92" stopColor="#5fb4e0" stopOpacity={0.16} />
          <stop offset="1" stopColor="#5fb4e0" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={v.cx} cy={v.cy} r={v.r * 1.12} fill={`url(#${id}-halo)`} />
      <circle cx={v.cx} cy={v.cy} r={v.r} fill={`url(#${id}-sea)`} />
      <circle cx={v.cx} cy={v.cy} r={v.r} fill="none" stroke="#8fd0f0" strokeOpacity={0.35} strokeWidth={1.5} />
    </g>
  );
}

/** a great-circle arc lifted above the surface; returns screen points for u in [0, u1] */
export function arcPoints(v: View, a: P, b: P, height: number, u0 = 0, u1 = 1, n = 48): Spot[] {
  const interp = geoInterpolate(a, b);
  const pts: Spot[] = [];
  for (let i = 0; i <= n; i++) {
    const u = lerp(u0, u1, i / n);
    const [lon, lat] = interp(u);
    pts.push(project(v, lon, lat, 1 + height * Math.sin(Math.PI * u)));
  }
  return pts;
}
export const ptsPath = (pts: { x: number; y: number }[]) =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');

/** a map pin: a dot with a soft halo and a stem */
export function Pin({ x, y, color, opacity = 1, s = 1 }: { x: number; y: number; color: string; opacity?: number; s?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={20} fill={color} opacity={0.18} />
      <circle r={9} fill={color} stroke="#fff" strokeWidth={2.5} />
    </g>
  );
}
