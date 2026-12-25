// The Missing Layer: the recurring cast. The agent block (Model | Harness), the amber K plate, the teal skill card, the
// run dot, the red dead end, the green check, the padlock. Same shape, same color, same name in every chapter.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { colors } from '../../core';

export const FONT = colors.font.ui;
export const MONO = colors.font.mono;
export const SERIF = colors.font.math;

/** The palette. Amber is operating context and nothing else; red is trouble; green is verified. */
export const C = {
  text: '#eef3f8',
  muted: '#9fb0c4',
  faint: '#5d6b7d',
  slate: '#41607f',
  slateHi: '#6f95bd',
  slateRim: '#a9c8e8',
  amber: '#e0a030',
  amberHi: '#f6c45e',
  teal: '#2f9c95',
  tealHi: '#5fd0c6',
  run: '#e8eef5',
  red: '#e0664c',
  redHi: '#f08a70',
  green: '#3a9a5c',
  greenHi: '#5fd08a',
  /** the two conditions of every comparison */
  noSkill: '#8a94a3',
  withSkill: '#7aa8dc',
} as const;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 → 1 as v goes from a to b */
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const mix = (a: string, b: string, u: number) => interpolateRgb(a, b)(clamp(u));
/** item i of n, staggered over one 0..1 progress */
export const stag = (p: number, i: number, n: number, spread = 1.5) => clamp((p * (n - 1 + spread) - i) / spread);

export function Label({
  x,
  y,
  children,
  size = 28,
  color = C.text,
  anchor = 'middle',
  weight = 600,
  opacity = 1,
  font = FONT,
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
  font?: string;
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
      fontFamily={font}
      opacity={opacity}
      letterSpacing={spacing}
      dominantBaseline="middle"
    >
      {children}
    </text>
  );
}

/** a soft glow: a radial gradient that fades to nothing */
export function Glow({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const gid = `repo-to-skill-glow-${color.replace(/[^0-9a-z]/gi, '')}`;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={gid}>
          <stop offset="0" stopColor={color} stopOpacity="0.38" />
          <stop offset="0.4" stopColor={color} stopOpacity="0.16" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r} fill={`url(#${gid})`} />
    </g>
  );
}

// ───────────────────────────── the agent block ─────────────────────────────

function PlanIcon({ c }: { c: string }) {
  return (
    <g stroke={c} strokeWidth={3.2} strokeLinecap="round" fill="none">
      {[-12, 0, 12].map((y) => (
        <g key={y}>
          <circle cx={-12} cy={y} r={2.6} fill={c} stroke="none" />
          <line x1={-4} y1={y} x2={14} y2={y} />
        </g>
      ))}
    </g>
  );
}
function ToolIcon({ c }: { c: string }) {
  return (
    <g fill="none" stroke={c} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M -12 12 L 4 -4" />
      <path d="M 2 -12 a 9 9 0 1 0 10 10 l -6 -1 l -3 -3 z" fill={c} opacity={0.9} />
    </g>
  );
}
function MemoryIcon({ c }: { c: string }) {
  return (
    <g fill="none" stroke={c} strokeWidth={3}>
      <ellipse cx={0} cy={-11} rx={13} ry={5} />
      <path d="M -13 -11 v 22 a 13 5 0 0 0 26 0 v -22" />
      <path d="M -13 0 a 13 5 0 0 0 26 0" />
    </g>
  );
}
function CheckIcon({ c }: { c: string }) {
  return (
    <g fill="none" stroke={c} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M 0 -15 L 13 -9 V 1 C 13 9 7 13 0 16 C -7 13 -13 9 -13 1 V -9 Z" />
      <path d="M -6 0 L -1 5 L 7 -5" />
    </g>
  );
}
const ICONS = [PlanIcon, ToolIcon, MemoryIcon, CheckIcon];
const ICON_NAMES = ['plan', 'tools', 'memory', 'checks'];

/**
 * The agent: one wide rounded block, Model on the left, Harness on the right. (x, y) is its top-left corner.
 * `model` and `harness` light each half (0..1); `icons` is how many of plan, tools, memory, checks have appeared
 * (continuous, 0..4); `detail` fades the icons' names (they are too small on a small block).
 */
export function AgentBlock({
  id,
  x,
  y,
  w,
  h,
  model = 1,
  harness = 1,
  icons = 4,
  detail = 1,
  life = 0,
  opacity = 1,
  lockModel = 0,
  lockHarness = 0,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  model?: number;
  harness?: number;
  icons?: number;
  detail?: number;
  life?: number;
  opacity?: number;
  lockModel?: number;
  lockHarness?: number;
}) {
  if (opacity <= 0.001) return null;
  const r = Math.min(30, h * 0.14);
  const depth = h * 0.07;
  const half = w / 2;
  const nameSize = clamp(h * 0.13, 26, 40);
  const pad = h * 0.13;
  // the model half: a lattice of thinking dots that brighten as it lights
  const cols = 7;
  const rows = 3;
  const dots: ReactNode[] = [];
  const gx0 = x + half * 0.14;
  const gx1 = x + half * 0.86;
  const gy0 = y + h * 0.5;
  const gy1 = y + h * 0.84;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const px = lerp(gx0, gx1, i / (cols - 1));
      const py = lerp(gy0, gy1, j / (rows - 1));
      const wave = 0.5 + 0.5 * Math.sin(life * 1.6 - i * 0.7 + j * 1.3);
      const a = 0.18 + model * (0.35 + 0.45 * wave);
      dots.push(<circle key={`${i}-${j}`} cx={px} cy={py} r={clamp(h * 0.018, 2.2, 5.5)} fill={C.slateRim} opacity={a} />);
      if (i < cols - 1 && (i + j) % 2 === 0)
        dots.push(
          <line
            key={`l${i}-${j}`}
            x1={px}
            y1={py}
            x2={lerp(gx0, gx1, (i + 1) / (cols - 1))}
            y2={lerp(gy0, gy1, ((j + 1) % rows) / (rows - 1))}
            stroke={C.slateRim}
            strokeWidth={1.2}
            opacity={a * 0.45}
          />,
        );
    }
  const sheen = ((life * 0.08) % 1.6) - 0.3; // a slow band of light crossing the block
  const iconBox = Math.min(half / 4.6, h * 0.3);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-agent`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#56799f" />
          <stop offset="1" stopColor="#23364b" />
        </linearGradient>
        <radialGradient id={`${id}-lit`} cx="0.5" cy="0.45" r="0.7">
          <stop offset="0" stopColor="#8db4dd" stopOpacity="0.55" />
          <stop offset="1" stopColor="#8db4dd" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset={clamp(sheen - 0.12)} stopColor="#fff" stopOpacity="0" />
          <stop offset={clamp(sheen)} stopColor="#fff" stopOpacity="0.07" />
          <stop offset={clamp(sheen + 0.12)} stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={x} y={y} width={w} height={h} rx={r} />
        </clipPath>
      </defs>
      <rect x={x + 6} y={y + depth + 10} width={w - 12} height={h} rx={r} fill="#000" opacity={0.35} />
      <rect x={x} y={y + depth} width={w} height={h} rx={r} fill="#16222f" />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}-agent)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={x} y={y} width={half} height={h} fill={`url(#${id}-lit)`} opacity={model} />
        <rect x={x + half} y={y} width={half} height={h} fill={`url(#${id}-lit)`} opacity={harness} />
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-sheen)`} />
      </g>
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={r} fill="none" stroke={C.slateRim} strokeOpacity={0.5} strokeWidth={2} />
      <line x1={x + r} y1={y + 1.5} x2={x + w - r} y2={y + 1.5} stroke="#fff" strokeOpacity={0.25} strokeWidth={2} />
      <line x1={x + half} y1={y + h * 0.1} x2={x + half} y2={y + h * 0.9} stroke="#0f1a26" strokeWidth={4} />
      <line x1={x + half + 2} y1={y + h * 0.1} x2={x + half + 2} y2={y + h * 0.9} stroke={C.slateRim} strokeOpacity={0.25} strokeWidth={1.5} />
      {dots}
      <Label x={x + half / 2} y={y + pad + nameSize * 0.55} size={nameSize} weight={700} opacity={0.55 + 0.45 * model}>
        Model
      </Label>
      <Label x={x + half * 1.5} y={y + pad + nameSize * 0.55} size={nameSize} weight={700} opacity={0.55 + 0.45 * harness}>
        Harness
      </Label>
      {ICONS.map((Icon, i) => {
        const a = clamp(icons - i);
        if (a <= 0) return null;
        const cx = x + half + half * (0.14 + 0.24 * i) + half * 0.0;
        const cy = y + h * 0.62;
        const s = iconBox / 44;
        return (
          <g key={i} opacity={a}>
            <g transform={`translate(${cx},${cy - (1 - a) * 12}) scale(${s})`}>
              <circle r={26} fill="#0f1a26" opacity={0.45} />
              <Icon c={C.text} />
            </g>
            <Label x={cx} y={cy + iconBox * 0.95} size={22} weight={500} color={C.text} opacity={detail * a}>
              {ICON_NAMES[i]}
            </Label>
          </g>
        );
      })}
      {lockModel > 0 && <Padlock x={x + half / 2} y={y - 6} s={clamp(h / 300, 0.7, 1.1)} closed={lockModel} />}
      {lockHarness > 0 && <Padlock x={x + half * 1.5} y={y - 6} s={clamp(h / 300, 0.7, 1.1)} closed={lockHarness} />}
    </g>
  );
}

/** The amber K plate: operating context. `on` 0 is an empty socket, 1 is lit. (x, y) is its top-left corner. */
export function KPlate({
  id,
  x,
  y,
  w,
  h,
  on = 1,
  opacity = 1,
  glow = 0,
  caption = 1,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  on?: number;
  opacity?: number;
  glow?: number;
  caption?: number;
}) {
  if (opacity <= 0.001) return null;
  const r = Math.min(26, h * 0.13);
  const depth = h * 0.07;
  const sub = clamp(h * 0.1, 20, 26);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-k`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#f7c763" />
          <stop offset="1" stopColor="#b8781a" />
        </linearGradient>
      </defs>
      <Glow x={x + w / 2} y={y + h / 2} r={Math.max(w, h) * 0.75} color={C.amber} opacity={on * (0.5 + glow * 0.5)} />
      <rect x={x} y={y + depth} width={w} height={h} rx={r} fill="#5a3d0d" opacity={on} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="#1a1712" stroke={C.amber} strokeOpacity={0.55} strokeWidth={2.5} strokeDasharray="8 7" />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}-k)`} opacity={on} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={r} fill="none" stroke="#ffe3a3" strokeOpacity={0.6 * on} strokeWidth={2} />
      <Label x={x + w / 2} y={y + h * (caption > 0 ? 0.42 : 0.52)} size={h * 0.48} font={SERIF} weight={700} color={mix('#6b5a3a', '#2a1a04', on)}>
        K
      </Label>
      <Label x={x + w / 2} y={y + h * 0.8} size={sub} weight={700} color={mix('#8a7650', '#2a1a04', on)} opacity={caption}>
        operating context
      </Label>
    </g>
  );
}

// ───────────────────────────── the skill card ─────────────────────────────

const LAYER_NAMES = ['SKILL.md', 'references', 'scripts'];

/**
 * A skill: a folder card of three stacked layers. SKILL.md on top and wider, references in the middle, scripts at
 * the bottom with a play triangle. `lit` lights each layer (closed layers are dim). (cx, cy) is its center.
 */
export function SkillCard({
  id,
  cx,
  cy,
  w,
  h,
  lit = [1, 0, 0],
  names = 1,
  opacity = 1,
  tint = C.teal,
  nameSize,
}: {
  id: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  lit?: number[];
  names?: number;
  opacity?: number;
  tint?: string;
  nameSize?: number;
}) {
  if (opacity <= 0.001) return null;
  const gap = h * 0.05;
  const hs = [h * 0.38, h * 0.26, h * 0.26];
  const ws = [w, w * 0.9, w * 0.9];
  const depth = Math.max(4, h * 0.035);
  const size = nameSize ?? clamp(h * 0.085, 20, 30);
  let yy = cy - h / 2;
  const layers = hs.map((lh, i) => {
    const top = yy;
    yy += lh + gap;
    return { top, lh, lw: ws[i], x: cx - ws[i] / 2 };
  });
  const hi = mix(tint, '#ffffff', 0.35);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}-layer`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hi} />
          <stop offset="1" stopColor={tint} />
        </linearGradient>
      </defs>
      {/* the folder tab */}
      <path
        d={`M ${cx - w / 2} ${cy - h / 2 + 4} v -${h * 0.05} q 0 -8 8 -8 h ${w * 0.22} l ${h * 0.05} ${h * 0.05 + 4} z`}
        fill={mix('#173533', hi, (lit[0] ?? 0) * 0.8)}
      />
      {layers.map(({ top, lh, lw, x }, i) => {
        const l = lit[i] ?? 0;
        const r = Math.min(16, lh * 0.22);
        const ink = mix('#5f8f8b', '#06201e', l);
        const mark = mix('#2b5754', '#0b3532', l);
        return (
          <g key={i}>
            {l > 0.02 && <rect x={x - 6} y={top - 6} width={lw + 12} height={lh + 12} rx={r + 6} fill={tint} opacity={0.18 * l} />}
            <rect x={x} y={top + depth} width={lw} height={lh} rx={r} fill="#0b1f1e" />
            <rect x={x} y={top} width={lw} height={lh} rx={r} fill="#14302f" stroke={tint} strokeOpacity={0.5} strokeWidth={2} />
            <rect x={x} y={top} width={lw} height={lh} rx={r} fill={`url(#${id}-layer)`} opacity={l} />
            <line x1={x + r} y1={top + 1.5} x2={x + lw - r} y2={top + 1.5} stroke="#fff" strokeOpacity={0.15 + 0.3 * l} strokeWidth={1.5} />
            {/* real marks on each layer: lines of instructions, pages, a play button and code */}
            {i === 0 &&
              [0, 1, 2].map((k) => (
                <rect key={k} x={x + lw * 0.52} y={top + lh * (0.28 + k * 0.2)} width={lw * (0.38 - k * 0.07)} height={Math.max(3, lh * 0.07)} rx={2} fill={mark} />
              ))}
            {i === 1 &&
              [0, 1, 2, 3].map((k) => (
                <g key={k} transform={`translate(${x + lw * (0.58 + k * 0.095)},${top + lh * 0.22})`}>
                  <rect width={lw * 0.07} height={lh * 0.56} rx={3} fill={mark} />
                  <rect x={lw * 0.012} y={lh * 0.12} width={lw * 0.046} height={2.5} fill={ink} opacity={0.5} />
                </g>
              ))}
            {i === 2 && (
              <g>
                <path
                  d={`M ${x + lw * 0.6} ${top + lh * 0.25} l ${lh * 0.42} ${lh * 0.25} l -${lh * 0.42} ${lh * 0.25} z`}
                  fill={mix('#3d6b67', '#08302c', l)}
                />
                {[0, 1].map((k) => (
                  <rect key={k} x={x + lw * 0.72} y={top + lh * (0.33 + k * 0.24)} width={lw * (0.18 - k * 0.05)} height={Math.max(3, lh * 0.09)} rx={2} fill={mark} />
                ))}
              </g>
            )}
            <Label x={x + lw * 0.06} y={top + lh / 2 + 1} size={size} anchor="start" weight={700} font={i === 0 ? MONO : FONT} color={mix('#8fb9b5', '#04201d', l)} opacity={names}>
              {LAYER_NAMES[i]}
            </Label>
          </g>
        );
      })}
    </g>
  );
}

/** where each layer of a SkillCard sits: its center y and its width, for things drawn beside it */
export function skillLayers(cy: number, w: number, h: number) {
  const gap = h * 0.05;
  const hs = [h * 0.38, h * 0.26, h * 0.26];
  const ws = [w, w * 0.9, w * 0.9];
  let yy = cy - h / 2;
  return hs.map((lh, i) => {
    const top = yy;
    yy += lh + gap;
    return { cy: top + lh / 2, top, h: lh, w: ws[i] };
  });
}

// ───────────────────────────── small marks ─────────────────────────────

/** the green verified badge; `p` draws the ring and then the tick */
export function Check({ x, y, r, p = 1, opacity = 1 }: { x: number; y: number; r: number; p?: number; opacity?: number }) {
  if (p <= 0.001 || opacity <= 0.001) return null;
  const ring = clamp(p * 1.6);
  const tick = clamp(p * 1.6 - 0.6);
  const circ = 2 * Math.PI * r;
  const tickLen = r * 1.9;
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={r * 2.4} color={C.greenHi} opacity={ring} />
      <circle cx={x} cy={y} r={r} fill={C.green} opacity={0.35 + 0.65 * tick} />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={C.greenHi}
        strokeWidth={Math.max(3, r * 0.12)}
        strokeDasharray={`${circ * ring} ${circ}`}
        transform={`rotate(-90 ${x} ${y})`}
      />
      <path
        d={`M ${x - r * 0.45} ${y + r * 0.02} L ${x - r * 0.1} ${y + r * 0.36} L ${x + r * 0.5} ${y - r * 0.34}`}
        fill="none"
        stroke="#f2fff6"
        strokeWidth={Math.max(3.5, r * 0.17)}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={`${tickLen * tick} ${tickLen}`}
      />
    </g>
  );
}

/** the red dead end: an X that is drawn stroke by stroke */
export function DeadEnd({ x, y, s = 16, p = 1, opacity = 1 }: { x: number; y: number; s?: number; p?: number; opacity?: number }) {
  if (p <= 0.001 || opacity <= 0.001) return null;
  const a = clamp(p * 2);
  const b = clamp(p * 2 - 1);
  const L = s * 2 * Math.SQRT2;
  return (
    <g opacity={opacity} stroke={C.red} strokeWidth={Math.max(4, s * 0.32)} strokeLinecap="round">
      <Glow x={x} y={y} r={s * 2.2} color={C.red} opacity={a * 0.8} />
      <line x1={x - s} y1={y - s} x2={x + s} y2={y + s} strokeDasharray={`${L * a} ${L}`} />
      <line x1={x + s} y1={y - s} x2={x - s} y2={y + s} strokeDasharray={`${L * b} ${L}`} />
    </g>
  );
}

/** a padlock; `closed` 0 is open (shackle raised), 1 is shut. (x, y) is the bottom center of the shackle */
export function Padlock({ x, y, s = 1, closed = 1, color = C.text, opacity = 1 }: { x: number; y: number; s?: number; closed?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const lift = (1 - clamp(closed)) * 12;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity * clamp(closed * 3)}>
      <path d={`M -11 ${-2 - lift} v -10 a 11 11 0 0 1 22 0 v ${10 + (lift > 0 ? 0 : 0)}`} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
      <rect x={-17} y={-4} width={34} height={28} rx={6} fill={color} />
      <circle cx={0} cy={8} r={4} fill="#1b2633" />
      <rect x={-1.6} y={8} width={3.2} height={8} fill="#1b2633" />
    </g>
  );
}

/** the run: a bright dot with a short fading trail (pts run from oldest to newest) */
export function RunDot({ pts, opacity = 1, r = 9 }: { pts: [number, number][]; opacity?: number; r?: number }) {
  if (opacity <= 0.001 || pts.length === 0) return null;
  const [hx, hy] = pts[pts.length - 1];
  return (
    <g opacity={opacity}>
      {pts.slice(0, -1).map(([px, py], i) => {
        const [qx, qy] = pts[i + 1];
        const u = (i + 1) / pts.length;
        return <line key={i} x1={px} y1={py} x2={qx} y2={qy} stroke={C.run} strokeWidth={r * 1.2 * u} strokeLinecap="round" opacity={0.5 * u} />;
      })}
      <Glow x={hx} y={hy} r={r * 3.4} color={C.run} />
      <circle cx={hx} cy={hy} r={r} fill={C.run} />
    </g>
  );
}

/** a map pin */
export function Pin({ x, y, s = 1, color = C.run, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={2} rx={12} ry={4} fill="#000" opacity={0.35} />
      <path d="M 0 0 C -6 -14 -20 -24 -20 -40 a 20 20 0 0 1 40 0 C 20 -24 6 -14 0 0 z" fill={color} />
      <circle cx={0} cy={-40} r={7.5} fill="#1b2633" />
    </g>
  );
}

/** a point and the trail behind it along a polyline, at arc length u */
export function makePath(pts: [number, number][]) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  const at = (u: number): [number, number] => {
    const d = clamp(u, 0, total);
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const f = (d - cum[i - 1]) / seg;
    return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)];
  };
  const trail = (u: number, len: number, n = 10): [number, number][] => {
    const out: [number, number][] = [];
    for (let k = 0; k <= n; k++) out.push(at(u - len + (len * k) / n));
    return out;
  };
  /** the polyline up to arc length u, as an SVG path */
  const upTo = (u: number) => {
    const d = clamp(u, 0, total);
    let s = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      if (cum[i] <= d) s += ` L ${pts[i][0]} ${pts[i][1]}`;
      else {
        const [qx, qy] = at(d);
        s += ` L ${qx} ${qy}`;
        break;
      }
    }
    return s;
  };
  return { pts, total, at, trail, upTo };
}

/** sample a smooth curve through control points (Catmull-Rom) into a polyline */
export function smoothPts(ctrl: [number, number][], per = 14): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

/** a rounded pill with a word in it */
export function Pill({
  x,
  y,
  text,
  size = 26,
  color = C.text,
  fill = '#17202b',
  stroke = C.muted,
  opacity = 1,
  anchor = 'middle',
  padX,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  fill?: string;
  stroke?: string;
  opacity?: number;
  anchor?: 'start' | 'middle' | 'end';
  padX?: number;
}) {
  if (opacity <= 0.001) return null;
  const w = text.length * size * 0.56 + (padX ?? size * 1.1);
  const h = size * 1.75;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'start' ? x : x - w;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={2} />
      <Label x={x0 + w / 2} y={y + 1} size={size} color={color}>
        {text}
      </Label>
    </g>
  );
}
/** the width a Pill will take */
export const pillWidth = (text: string, size = 26, padX?: number) => text.length * size * 0.56 + (padX ?? size * 1.1);
