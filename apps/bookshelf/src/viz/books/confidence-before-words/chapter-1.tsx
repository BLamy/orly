// Confidence Before Words, chapter 1: a question runs through the model's layer stack, three clues read its insides,
// a mixer joins them, and the score lands on a dial in front of an answer gate that stays closed.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AlignMini, Backdrop, CastDefs, ConvMini, DIAL, DIM, EmptySlot, GOLD, Gate, INK, Label, LayerStack, MINT, Marker,
  NetMini, PINK, QuestionPill, RED, SILVER, SKY, SLATE, STACK, Strike, THRESHOLDS, Tick, Track, VIOLET, clamp01,
  flicker, lerp, life, pr, slabY, stag, trackPt,
} from './cast';
import type { StackGeom, TrackGeom } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'confidence-before-words-1';
const on = voice.on;

// ── key moments, from the recording ──────────────────────────────────────
const T = {
  wrong: on(0, 'wrong'),
  choose: on(0, 'choose'),
  safer: on(0, 'safer'),
  processes: on(1, 'processes'),
  activations: on(1, 'activations'),
  supply: on(1, 'supply'),
  before: on(1, 'before'),
  l2: voice.at(2),
  firstClue: on(2, 'first'),
  compares: on(2, 'compares'),
  projected: on(2, 'projected'),
  state: on(2, 'state'),
  an: on(2, 'an'),
  from: on(2, 'from'),
  separate: on(2, 'separate'),
  reference: on(2, 'reference'),
  lineUp: on(3, 'line'),
  semantic: on(3, 'semantic'),
  similarity: on(3, 'Similarity'),
  doesNot: on(3, 'does'),
  l4: voice.at(4),
  second: on(4, 'second'),
  variation: on(4, 'variation'),
  earlier: on(4, 'earlier'),
  later: on(4, 'later'),
  reduced: on(4, 'reduced'),
  convergence: on(4, 'convergence'),
  third: on(5, 'third'),
  learnedWord: on(5, 'learned'),
  small: on(5, 'small'),
  network: on(5, 'network'),
  predicts: on(5, 'predicts'),
  confidence: on(5, 'confidence'),
  finalState: on(5, 'final'),
  weighted: on(6, 'weighted'),
  combination: on(6, 'combination'),
  joins: on(6, 'joins'),
  clues: on(6, 'clues'),
  learned: on(6, 'learned'),
  labeled: on(6, 'labeled'),
  missing: on(7, 'missing'),
  raw: on(7, 'raw'),
  ratios: on(7, 'variance'),
  share: on(7, 'share'),
  zeroOne: on(7, 'zero-to-one'),
  leaves: on(7, 'leaves'),
  normalization: on(7, 'normalization'),
  read: on(8, 'Read'),
  score: on(8, 'score'),
  routing: on(8, 'routing'),
  not: on(8, 'not'),
  probability: on(8, 'probability'),
};
// where each clue's work ends (after its line has been said)
const END1 = voice.end(3) + 0.9;
const END2 = voice.end(4) + 0.3;
const END3 = voice.end(5) + 0.4;
const END6 = voice.end(6) + 1.0;
const END7 = voice.end(7) + 0.8;

// ── geometry ─────────────────────────────────────────────────────────────
const LEFT_X = 210;
const stackX = (t: number) => {
  const a = lerp(640, LEFT_X, pr(t, T.firstClue, 1.2));
  const b = lerp(a, -300, pr(t, END6 + 0.1, 1.1));
  return lerp(b, LEFT_X, pr(t, END7 + 0.2, 1.3));
};
const geom = (t: number): StackGeom => ({
  ...STACK,
  top: 145,
  cx: stackX(t),
  split: 64 * pr(t, T.second, 1.0) * (1 - pr(t, END2, 0.8)),
});
const bottomY = (g: StackGeom) => slabY(g, g.n - 1);
const pillX = (t: number) => {
  const a = lerp(640, 255, pr(t, T.firstClue, 1.2));
  const b = lerp(a, -300, pr(t, END6 + 0.1, 1.1));
  return lerp(b, 640, pr(t, END7 + 0.2, 1.3));
};

// meaning space (clue 1)
const MS = { x: 790, y: 318, r: 165 };
const REF = { x: 1130, y: 470, w: 200, h: 58 };
// parking spots for the finished clues, and where they gather for the mixer
const PARK = [0, 1, 2].map((k) => ({ x: 1150, y: 190 + 128 * k }));
const GATHER = [0, 1, 2].map((k) => ({ x: 500, y: 196 + 124 * k }));
const MIX = { x: 790, y: 320, w: 170, h: 210 };
// dot clouds (clue 2): a fixed spread pattern per dot
const DOTS = 9;
const BASE: number[][] = Array.from({ length: STACK.n }, (_, i) =>
  Array.from({ length: DOTS }, (_, j) => {
    const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
    const r = v - Math.floor(v);
    return lerp(-1, 1, (j + r * 0.8) / (DOTS - 0.2));
  }),
);
const CLOUD_X = 650;
// network (clue 3)
const NET_COLS = [8, 6, 4, 1];
const NET_X = [500, 625, 750, 875];
const NET_Y = 305;
const netPt = (c: number, k: number): [number, number] => [NET_X[c], NET_Y + (k - (NET_COLS[c] - 1) / 2) * 38];

// ── the scene ────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function arrowHead(x: number, y: number, ang: number, size: number, color: string, key?: string) {
  const a = (ang * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = -Math.sin(a);
  const px = -uy;
  const py = ux;
  const pts = `${x + ux * size},${y + uy * size} ${x - px * size * 0.6},${y - py * size * 0.6} ${x + px * size * 0.6},${y + py * size * 0.6}`;
  return <polygon key={key} points={pts} fill={color} />;
}

/** an arrow from the meaning-space centre */
function SpaceArrow({ cx, cy, ang, len, color, grow }: { cx: number; cy: number; ang: number; len: number; color: string; grow: number }) {
  if (grow <= 0.01) return null;
  const a = (ang * Math.PI) / 180;
  const L = len * grow;
  const x = cx + Math.cos(a) * L;
  const y = cy - Math.sin(a) * L;
  return (
    <g>
      <line x1={cx} y1={cy} x2={x} y2={y} stroke={color} strokeWidth={14} strokeLinecap="round" opacity={0.18} />
      <line x1={cx} y1={cy} x2={x - Math.cos(a) * 10} y2={y + Math.sin(a) * 10} stroke={color} strokeWidth={6} strokeLinecap="round" />
      {arrowHead(x - Math.cos(a) * 6, y + Math.sin(a) * 6, ang, 16, color)}
    </g>
  );
}

function TwoLine({ x, y, a, b, color, size = 26, anchor = 'start', opacity = 1 }: { x: number; y: number; a: string; b: string; color: string; size?: number; anchor?: 'start' | 'middle' | 'end'; opacity?: number }) {
  return (
    <g>
      <Label x={x} y={y - size * 0.58} size={size} color={color} anchor={anchor} opacity={opacity} weight={700}>{a}</Label>
      <Label x={x} y={y + size * 0.58} size={size} color={color} anchor={anchor} opacity={opacity} weight={700}>{b}</Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const g = geom(t);
  const bY = bottomY(g);
  const out: ReactNode[] = [];

  // ── line 0: a fluent answer card, stamped wrong, slides away ──────────
  const cardOut = pr(t, T.choose, 1.0);
  const cardO = life(t, 0, Infinity, 0.35) * (1 - cardOut);
  if (cardO > 0.01) {
    const cx = 640 + cardOut * 420;
    const rows = [560, 520, 580, 470, 330];
    const typed = clamp01((t - 0.15) / 1.5);
    out.push(
      <g key="card" opacity={cardO}>
        <rect x={cx - 330} y={155} width={660} height={290} rx={24} fill="#0f172a" stroke={SLATE} strokeOpacity={0.6} strokeWidth={2} />
        <rect x={cx - 330} y={155} width={660} height={290} rx={24} fill={SKY} opacity={0.04} />
        {rows.map((w, i) => {
          const u = stag(typed, i, rows.length, 0.6);
          return u > 0 ? <rect key={i} x={cx - 290} y={200 + i * 46} width={w * u} height={18} rx={9} fill="#64748b" /> : null;
        })}
        {t > T.wrong && (() => {
          const k = pr(t, T.wrong, 0.35, ease.pop);
          const sc = lerp(1.6, 1, k);
          return (
            <g transform={`translate(${cx + 40} 300) rotate(-8) scale(${sc})`} opacity={clamp01((t - T.wrong) / 0.12)}>
              <rect x={-205} y={-42} width={410} height={84} rx={14} fill="#0f172a" fillOpacity={0.85} stroke={RED} strokeWidth={5} />
              <Label x={0} y={2} size={44} color={RED} weight={800}>fluent, but wrong</Label>
            </g>
          );
        })()}
      </g>,
    );
  }

  // ── the stack, the question's path into it ────────────────────────────
  const rise = pr(t, T.choose + 0.2, 1.6, ease.linear);
  const pulseY = lerp(62, bY + 30, pr(t, T.processes, 2.4, ease.linear));
  const pulseOn = t > T.processes && t < T.processes + 2.6;
  const lit = (i: number) => {
    if (t < T.processes) return 0;
    const y = slabY(g, i);
    const d = pulseY - y;
    const flash = Math.exp(-(d * d) / 900);
    const passed = d > 0 ? 0.6 : 0;
    return Math.max(passed, flash);
  };
  const act = pr(t, T.activations, 0.6, ease.enter);
  const finalGlow = pr(t, T.activations + 0.3, 0.6, ease.enter);
  const stackO = 1;
  const px = pillX(t);
  // the thread from the question into the top of the stack
  const threadO = pr(t, T.choose + 1.0, 0.6, ease.enter);
  if (threadO > 0.01 && g.cx > -200 && t < END7) {
    const topY = slabY(g, 0) - g.dy;
    out.push(
      <line key="thread" x1={px} y1={86} x2={g.cx + g.dx / 2} y2={topY - 6} stroke={SKY} strokeWidth={3} opacity={0.75 * threadO} strokeDasharray="2 8" strokeLinecap="round"
        strokeDashoffset={-t * 18} />,
    );
  }
  out.push(<LayerStack key="stack" id={ID} g={g} t={t} lit={lit} act={act} finalGlow={finalGlow} opacity={stackO} rise={rise} />);
  if (pulseOn) {
    const o = Math.min(clamp01((t - T.processes) / 0.2), clamp01((T.processes + 2.6 - t) / 0.3));
    out.push(
      <g key="pulse" opacity={o}>
        <circle cx={g.cx + g.dx / 2} cy={pulseY} r={42} fill={`url(#${ID}-skyglow)`} />
        <circle cx={g.cx + g.dx / 2} cy={pulseY} r={10} fill={SKY} />
      </g>,
    );
  }
  out.push(<QuestionPill key="pill" x={px} y={62} size={26} opacity={life(t, 0, Infinity, 0.4)} glow={pulseOn ? 1 : 0} />);

  // line 0 note, line 1 notes
  out.push(<Label key="route1st" x={830} y={300} size={32} anchor="start" opacity={life(t, T.safer, T.processes - 0.3)}>choose the route first</Label>);
  const actO = life(t, T.activations, T.l2 + 0.2);
  out.push(
    <g key="actlab">
      <Label x={830} y={230} size={32} color={SKY} anchor="start" opacity={actO} weight={700}>activations</Label>
      <Label x={830} y={268} size={24} color={DIM} anchor="start" opacity={actO}>numbers inside the model</Label>
    </g>,
  );
  {
    // "final hidden state", beside the bottom slab while the stack is centred, under it once it is on the left
    const o = life(t, T.supply, END6 + 0.1, 0.5, 0.4) * (1 - life(t, T.second - 0.3, END2 + 0.4, 0.4, 0.5));
    const m = pr(t, T.firstClue, 1.2);
    const lx = lerp(g.cx + g.w / 2 + g.dx + 20, g.cx + g.dx / 2, m);
    const ly = lerp(bY - 4, bY + 38, m);
    out.push(<Label key="fhs" x={lx} y={ly} size={m > 0.5 ? 24 : 28} color={GOLD} anchor={m > 0.5 ? 'middle' : 'start'} opacity={o} weight={700}>final hidden state</Label>);
  }

  // ── clue 1: alignment ─────────────────────────────────────────────────
  const c1In = pr(t, T.projected - 0.3, 0.8, ease.enter);
  const c1Out = pr(t, END1, 0.9);
  if (t > T.firstClue && t < END1 + 0.95) {
    const titleO = life(t, T.firstClue + 0.3, END1, 0.5, 0.4);
    out.push(<Label key="t1" x={790} y={64} size={34} color={SKY} opacity={titleO} weight={800}>Clue 1: alignment</Label>);
    const cx = lerp(MS.x, PARK[0].x, c1Out);
    const cy = lerp(MS.y, PARK[0].y, c1Out);
    const r = lerp(MS.r * lerp(0.6, 1, c1In), 40, c1Out);
    const swing = pr(t, T.lineUp, 1.4);
    const a1 = lerp(5, 42, swing);
    const a2 = lerp(95, 52, swing);
    const fade = 1 - c1Out;
    // meaning space
    const grid: ReactNode[] = [];
    for (let gx = -4; gx <= 4; gx++)
      for (let gy = -4; gy <= 4; gy++) {
        const dx = gx * 36;
        const dy = gy * 36;
        if (dx * dx + dy * dy < (MS.r - 14) ** 2) grid.push(<circle key={`${gx},${gy}`} cx={cx + (dx * r) / MS.r} cy={cy + (dy * r) / MS.r} r={1.8} fill={SKY} opacity={0.35} />);
      }
    out.push(
      <g key="ms" opacity={c1In}>
        <circle cx={cx} cy={cy} r={r + 16} fill={SKY} opacity={0.05} />
        <circle cx={cx} cy={cy} r={r} fill="#0b1628" stroke={SKY} strokeOpacity={0.7} strokeWidth={2.5} />
        {grid}
        <Label x={cx} y={cy + r - 30} size={22} color={DIM} opacity={fade * life(t, T.projected, T.doesNot - 0.2, 0.5, 0.3)}>meaning space</Label>
      </g>,
    );
    // P: the projection from the final hidden state
    const pDraw = pr(t, T.projected, 0.8, ease.draw);
    if (pDraw > 0 && fade > 0.01) {
      const x0 = g.cx + g.w / 2 + g.dx * 0.5;
      const y0 = bY - 4;
      const d = `M${x0},${y0} C${x0 + 150},${y0 + 10} ${MS.x - 220},${MS.y + 120} ${MS.x},${MS.y}`;
      const mxp = 0.125 * x0 + 0.375 * (x0 + 150) + 0.375 * (MS.x - 220) + 0.125 * MS.x;
      const myp = 0.125 * y0 + 0.375 * (y0 + 10) + 0.375 * (MS.y + 120) + 0.125 * MS.y;
      out.push(
        <g key="proj" opacity={fade * (1 - pr(t, T.lineUp - 0.4, 0.6) * 0.0)}>
          <path d={d} fill="none" stroke={VIOLET} strokeWidth={4} strokeDasharray="1000" strokeDashoffset={1000 * (1 - pDraw)} opacity={0.9} />
          {pDraw > 0.5 && (
            <g opacity={clamp01((pDraw - 0.5) * 3)}>
              <circle cx={mxp} cy={myp} r={20} fill="#1e1b3a" stroke={VIOLET} strokeWidth={2.5} />
              <Label x={mxp} y={myp + 1} size={24} color={VIOLET} weight={800} font="Georgia, serif">P</Label>
            </g>
          )}
        </g>,
      );
    }
    const skyGrow = pr(t, T.projected + 0.6, 0.6, ease.enter);
    out.push(<SpaceArrow key="a1" cx={cx} cy={cy} ang={a1} len={r * 0.88} color={SKY} grow={skyGrow} />);
    // reference model box and its arrow
    const refIn = pr(t, T.an, 0.5, ease.enter);
    const beam = pr(t, T.from, 0.7, ease.linear);
    const refGrow = pr(t, T.separate, 0.6, ease.enter);
    if (refIn > 0.01 && fade > 0.01) {
      const bx = REF.x;
      const by = REF.y;
      out.push(
        <g key="ref" opacity={refIn * fade}>
          <rect x={bx - REF.w / 2} y={by - REF.h / 2} width={REF.w} height={REF.h} rx={14} fill="#141a26" stroke={SILVER} strokeWidth={2.5} />
          <Label x={bx} y={by + 1} size={24} color={SILVER} weight={700}>reference model</Label>
          <Label x={bx} y={by - 76} size={20} color={DIM} opacity={life(t, T.reference, T.similarity, 0.5, 0.3)}>all-MiniLM-L6-v2</Label>
          <Label x={bx} y={by - 50} size={20} color={DIM} opacity={life(t, T.reference, T.similarity, 0.5, 0.3)}>384 numbers</Label>
          <Label x={bx} y={by - 76} size={22} color={INK} opacity={life(t, T.similarity + 0.3, Infinity)}>results depend</Label>
          <Label x={bx} y={by - 50} size={22} color={INK} opacity={life(t, T.similarity + 0.3, Infinity)}>heavily on it</Label>
          {beam > 0 && beam < 1 && (
            <circle cx={lerp(bx - REF.w / 2, cx, beam)} cy={lerp(by, cy, beam)} r={7} fill={SILVER} />
          )}
          {beam > 0 && (
            <line x1={bx - REF.w / 2} y1={by} x2={lerp(bx - REF.w / 2, cx + 40, Math.min(beam, 1))} y2={lerp(by, cy + 12, Math.min(beam, 1))} stroke={SILVER} strokeWidth={2} strokeDasharray="4 8" opacity={0.6} />
          )}
        </g>,
      );
    }
    out.push(<SpaceArrow key="a2" cx={cx} cy={cy} ang={a2} len={r * 0.88} color={SILVER} grow={refGrow * (fade > 0.01 ? 1 : 0)} />);
    // labels at the arrow tips
    const tipLab = (ang: number, off: number) => {
      const a = ((ang + off) * Math.PI) / 180;
      return [cx + Math.cos(a) * (r + 30), cy - Math.sin(a) * (r + 30)] as const;
    };
    const [l1x, l1y] = tipLab(a1, -14);
    const [l2x, l2y] = tipLab(a2, 14);
    out.push(<TwoLine key="l1" x={l1x} y={l1y} a="projected" b="model state" color={SKY} opacity={skyGrow * fade} />);
    out.push(<TwoLine key="l2" x={l2x} y={l2y} a="reference" b="embedding" color={SILVER} anchor={a2 + 14 > 100 ? 'end' : 'start'} opacity={refGrow * fade} />);
    // the alignment meter
    const mO = life(t, T.lineUp, END1, 0.5, 0.5);
    if (mO > 0.01) {
      const delta = ((a2 - a1) * Math.PI) / 180;
      const fill = clamp01(Math.cos(delta));
      const mx = 470;
      const top = 200;
      const h = 220;
      out.push(
        <g key="meter" opacity={mO}>
          <Label x={mx} y={top - 30} size={24} color={SKY} weight={700}>alignment</Label>
          <rect x={mx - 15} y={top} width={30} height={h} rx={15} fill="#0f172a" stroke={SKY} strokeOpacity={0.6} strokeWidth={2} />
          <rect x={mx - 11} y={top + 4 + (h - 8) * (1 - fill)} width={22} height={(h - 8) * fill} rx={11} fill={SKY} />
          {fill > 0.05 && <circle cx={mx} cy={top + 4 + (h - 8) * (1 - fill) + 11} r={16} fill={SKY} opacity={0.25} />}
        </g>,
      );
    }
    // similar is not true
    const st = pr(t, T.doesNot, 0.35, ease.pop);
    const stO = clamp01((t - T.doesNot) / 0.12) * (1 - c1Out);
    if (stO > 0.01) {
      out.push(
        <g key="neq" transform={`translate(${MS.x} ${MS.y + 105}) rotate(-6) scale(${lerp(1.5, 1, st)})`} opacity={stO}>
          <rect x={-150} y={-36} width={300} height={72} rx={14} fill="#0f172a" fillOpacity={0.9} stroke={RED} strokeWidth={4} />
          <Label x={0} y={2} size={40} color={RED} weight={800}>similar ≠ true</Label>
        </g>,
      );
    }
  }

  // ── clue 2: convergence ──────────────────────────────────────────────
  if (t > T.second && t < END2 + 0.9) {
    const out2 = pr(t, END2, 0.8);
    const titleO = life(t, T.second, END2, 0.5, 0.4);
    out.push(<Label key="t2" x={790} y={64} size={34} color={PINK} opacity={titleO} weight={800}>Clue 2: convergence</Label>);
    const dotsIn = pr(t, T.variation, 0.9, ease.enter);
    const squeeze = pr(t, T.reduced, 1.3);
    const dots: ReactNode[] = [];
    for (let i = 0; i < g.n; i++) {
      const y = slabY(g, i) - g.dy * 0.5;
      const late = i >= g.n / 2;
      const target = late ? lerp(150, 34, (i - 5) / 4) : 225;
      const spread = late ? lerp(225, target, squeeze) : 225;
      const rowIn = stag(dotsIn, i, g.n, 4);
      for (let j = 0; j < DOTS; j++) {
        const wob = Math.sin(t * 0.9 + i * 1.7 + j * 2.3) * 7;
        const x0 = lerp(CLOUD_X, CLOUD_X + BASE[i][j] * spread + wob, rowIn);
        const x = lerp(x0, PARK[1].x, out2);
        const yy = lerp(y, PARK[1].y, out2);
        dots.push(<circle key={`${i}-${j}`} cx={x} cy={yy} r={6} fill={PINK} opacity={rowIn * (0.55 + 0.45 * flicker(i, j, t)) * (1 - out2 * 0.9)} />);
      }
    }
    out.push(<g key="dots">{dots}</g>);
    const fade = 1 - out2;
    const early0 = slabY(g, 0) - 20;
    const early1 = slabY(g, 4) + 6;
    const late0 = slabY(g, 5) - 20;
    const late1 = slabY(g, 9) + 6;
    const bx = 892;
    const brace = (y0: number, y1: number, o: number, key: string) =>
      o > 0.01 ? <path key={key} d={`M${bx - 10},${y0} H${bx} V${y1} H${bx - 10}`} fill="none" stroke={PINK} strokeWidth={3} opacity={o} /> : null;
    const eO = life(t, T.earlier, END2, 0.5, 0.4) * fade;
    const lO = life(t, T.later, END2, 0.5, 0.4) * fade;
    out.push(brace(early0, early1, eO, 'be'), brace(late0, late1, lO, 'bl'));
    out.push(<TwoLine key="el" x={bx + 18} y={(early0 + early1) / 2} a="early layers" b="wide" color={PINK} opacity={eO} size={28} />);
    out.push(<Label key="ll" x={bx + 18} y={(late0 + late1) / 2 - 16} size={28} color={PINK} anchor="start" weight={700} opacity={lO}>late layers</Label>);
    out.push(<Label key="ln" x={bx + 18} y={(late0 + late1) / 2 + 16} size={28} color={PINK} anchor="start" weight={700} opacity={life(t, T.reduced + 0.6, END2, 0.5, 0.4) * fade}>narrow</Label>);
    out.push(<Label key="sk" x={bx + 18} y={early1 + 34} size={20} color={DIM} anchor="start" opacity={life(t, T.variation, END2, 0.5, 0.4) * fade}>a sketch, not data</Label>);
    // the ratio bar between the halves
    const rbO = life(t, T.reduced, END2, 0.5, 0.4) * fade;
    if (rbO > 0.01) {
      const midY = (slabY(g, 4) + slabY(g, 5)) / 2 - 4;
      const w = 50 + 280 * squeeze;
      const glow = pr(t, T.convergence, 0.5, ease.enter);
      out.push(
        <g key="ratio" opacity={rbO}>
          <Label x={CLOUD_X} y={midY - 14} size={22} color={PINK} weight={700}>early spread ÷ late spread</Label>
          {glow > 0 && <rect x={CLOUD_X - w / 2 - 8} y={midY + 4} width={w + 16} height={22} rx={11} fill={PINK} opacity={0.25 * glow} />}
          <rect x={CLOUD_X - w / 2} y={midY + 8} width={w} height={14} rx={7} fill={PINK} />
        </g>,
      );
    }
  }

  // ── clue 3: learned ──────────────────────────────────────────────────
  if (t > T.third && t < END3 + 0.9) {
    const out3 = pr(t, END3, 0.8);
    const fade = 1 - out3;
    const titleO = life(t, T.third, END3, 0.5, 0.4);
    out.push(<Label key="t3" x={790} y={64} size={34} color={MINT} opacity={titleO} weight={800}>Clue 3: learned</Label>);
    out.push(<Label key="t3b" x={790} y={106} size={24} color={DIM} opacity={life(t, T.small, END3, 0.5, 0.4)}>small network, 4 layers</Label>);
    const feed = pr(t, T.learnedWord, 1.0, ease.draw);
    const grow = pr(t, T.learnedWord + 0.8, T.small + 0.6 - T.learnedWord - 0.8, ease.linear);
    const fill = pr(t, T.predicts, 0.9, ease.enter);
    const sq = (p: [number, number]): [number, number] => [lerp(p[0], PARK[2].x, out3), lerp(p[1], PARK[2].y, out3)];
    const els: ReactNode[] = [];
    // feed from the final hidden state
    const fx = g.cx + g.w / 2 + g.dx * 0.5;
    const fy = bY - 4;
    for (let k = 0; k < NET_COLS[0]; k++) {
      const [x, y] = sq(netPt(0, k));
      const u = stag(feed, k, NET_COLS[0], 3);
      if (u > 0) els.push(<line key={`f${k}`} x1={fx} y1={fy} x2={lerp(fx, x, u)} y2={lerp(fy, y, u)} stroke={GOLD} strokeWidth={1.5} opacity={0.45 * fade} />);
    }
    for (let c = 0; c < 3; c++) {
      const u = clamp01(grow * 4 - c - 0.6);
      if (u <= 0) continue;
      for (let a = 0; a < NET_COLS[c]; a++)
        for (let b = 0; b < NET_COLS[c + 1]; b++) {
          const [x0, y0] = sq(netPt(c, a));
          const [x1, y1] = sq(netPt(c + 1, b));
          els.push(<line key={`e${c}-${a}-${b}`} x1={x0} y1={y0} x2={lerp(x0, x1, u)} y2={lerp(y0, y1, u)} stroke={MINT} strokeWidth={1.4} opacity={0.35} />);
        }
    }
    // signal pulses running through the network
    if (grow >= 1) {
      for (let p = 0; p < 10; p++) {
        const ph = (t * 0.7 + p * 0.37) % 1;
        const c = Math.min(2, Math.floor(ph * 3));
        const u = ph * 3 - c;
        const a = (p * 3) % NET_COLS[c];
        const b = (p * 5) % NET_COLS[c + 1];
        const [x0, y0] = sq(netPt(c, a));
        const [x1, y1] = sq(netPt(c + 1, b));
        els.push(<circle key={`p${p}`} cx={lerp(x0, x1, u)} cy={lerp(y0, y1, u)} r={4} fill={MINT} opacity={0.9 * fade} />);
      }
    }
    for (let c = 0; c < 4; c++) {
      const u = clamp01(grow * 4 - c);
      if (u <= 0) continue;
      for (let k = 0; k < NET_COLS[c]; k++) {
        const [x, y] = sq(netPt(c, k));
        if (c === 3) {
          const R = lerp(26, 8, out3);
          els.push(
            <g key={`n${c}-${k}`} opacity={u}>
              {fill > 0.01 && <circle cx={x} cy={y} r={R * 2.2} fill={MINT} opacity={0.18 * fill} />}
              <circle cx={x} cy={y} r={R} fill="#0f172a" stroke={MINT} strokeWidth={3} strokeDasharray={fill > 0.99 ? undefined : '5 4'} />
              <circle cx={x} cy={y} r={R * fill} fill={MINT} />
            </g>,
          );
        } else {
          els.push(<circle key={`n${c}-${k}`} cx={x} cy={y} r={lerp(10, 3, out3) * u} fill="#0f2b24" stroke={MINT} strokeWidth={2.5} />);
        }
      }
    }
    out.push(<g key="net">{els}</g>);
    out.push(<Label key="confl" x={NET_X[3] + 40} y={NET_Y} size={30} color={MINT} anchor="start" weight={700} opacity={life(t, T.confidence, END3, 0.5, 0.4)}>confidence</Label>);
  }

  // ── the three instruments, parked, gathered, joined ───────────────────
  const minis = [
    { born: END1 + 0.85, name: 'alignment', color: SKY },
    { born: END2 + 0.75, name: 'convergence', color: PINK },
    { born: END3 + 0.75, name: 'learned', color: MINT },
  ];
  const gather = pr(t, T.weighted, 1.0);
  const minisOut = pr(t, END6, 0.6);
  minis.forEach((m, k) => {
    const o = clamp01((t - m.born) / 0.1) * (1 - minisOut);
    if (o <= 0.01) return;
    const x = lerp(PARK[k].x, GATHER[k].x, gather);
    const y = lerp(PARK[k].y, GATHER[k].y, gather);
    const r = lerp(40, 46, gather);
    const pulse = 0.5 + 0.5 * Math.sin(t * 2 + k);
    out.push(
      <g key={`mini${k}`} opacity={o}>
        {k === 0 && <AlignMini x={x} y={y} r={r} a1={42} a2={52} />}
        {k === 1 && <ConvMini x={x} y={y} r={r} />}
        {k === 2 && <NetMini x={x} y={y} r={r} fill={1} />}
        <circle cx={x} cy={y} r={r + 4 + pulse * 3} fill="none" stroke={m.color} strokeWidth={1.5} opacity={0.3} />
        <Label x={x} y={y + r + 20} size={22} color={m.color} weight={700}>{m.name}</Label>
      </g>,
    );
  });

  // ── line 6: the mixer, its beams, the labeled examples ───────────────
  const mixIn = pr(t, T.combination, 0.6, ease.enter);
  const mixO = mixIn * (1 - pr(t, END6, 0.6));
  if (mixO > 0.01) {
    const beams = pr(t, T.joins, 0.7, ease.draw);
    const knobs = pr(t, T.labeled, 1.4);
    const cardsIn = pr(t, T.learned - 0.2, 0.8, ease.enter);
    const els: ReactNode[] = [];
    const colorsK = [SKY, PINK, MINT];
    for (let k = 0; k < 3; k++) {
      const x0 = GATHER[k].x + 50;
      const y0 = GATHER[k].y;
      const x1 = MIX.x - MIX.w / 2;
      const y1 = MIX.y - 62 + k * 62;
      const xe = lerp(x0, x1, beams);
      const ye = lerp(y0, y1, beams);
      if (beams > 0) {
        els.push(<line key={`bm${k}`} x1={x0} y1={y0} x2={xe} y2={ye} stroke={colorsK[k]} strokeWidth={7} strokeLinecap="round" opacity={0.85} />);
        els.push(<line key={`bf${k}`} x1={x0} y1={y0} x2={xe} y2={ye} stroke="#ffffff" strokeWidth={2.5} strokeDasharray="3 14" strokeDashoffset={-t * 40} opacity={0.6} />);
      }
    }
    els.push(<rect key="mixbox" x={MIX.x - MIX.w / 2} y={MIX.y - MIX.h / 2} width={MIX.w} height={MIX.h} rx={22} fill="#141a26" stroke={GOLD} strokeWidth={2.5} />);
    for (let k = 0; k < 3; k++) {
      const ky = MIX.y - 62 + k * 62;
      const ang = -120 + 70 * k + knobs * (k === 0 ? 150 : k === 1 ? 60 : 110) + Math.sin(t * 1.3 + k) * 3;
      const a = (ang * Math.PI) / 180;
      els.push(
        <g key={`knob${k}`}>
          <Label x={MIX.x - 40} y={ky} size={24} color={INK} weight={700} font="Georgia, serif">{`w${['₁', '₂', '₃'][k]}`}</Label>
          <circle cx={MIX.x + 30} cy={ky} r={20} fill="#0f172a" stroke={colorsK[k]} strokeWidth={3} />
          <line x1={MIX.x + 30} y1={ky} x2={MIX.x + 30 + Math.sin(a) * 15} y2={ky - Math.cos(a) * 15} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        </g>,
      );
    }
    els.push(<Label key="formula" x={MIX.x} y={MIX.y + MIX.h / 2 + 34} size={24} color={INK} weight={600} opacity={life(t, T.combination, Infinity)}>w₁·align + w₂·conv + w₃·learned</Label>);
    // labeled examples: a small stack of cards sliding in above the mixer, then the knobs turn
    if (cardsIn > 0.01) {
      const cx = lerp(1060, 790, cardsIn);
      const cy = 112;
      const shift = pr(t, T.labeled, 1.2);
      for (let c = 2; c >= 0; c--) {
        const dy = c * 7 - shift * c * 3;
        els.push(<rect key={`card${c}`} x={cx - 110 + c * 7} y={cy - 26 - dy} width={220} height={52} rx={10} fill="#1c2333" stroke={INK} strokeOpacity={0.7} strokeWidth={1.8} />);
      }
      els.push(<Label key="cardlab" x={cx} y={cy + 1} size={24} color={INK} weight={700}>labeled examples</Label>);
      els.push(<Label key="wl" x={cx} y={cy + 46} size={20} color={DIM} opacity={life(t, T.labeled, Infinity)}>set the weights</Label>);
    }
    out.push(<g key="mixer" opacity={mixO}>{els}</g>);
  }

  // ── the dial ─────────────────────────────────────────────────────────
  const dialIn = pr(t, T.clues - 0.2, 0.7, ease.enter);
  const toZoom = pr(t, END6 + 0.1, 1.1);
  const toFinal = pr(t, END7 + 0.2, 1.3);
  const dg: TrackGeom = {
    m: 0,
    dcx: lerp(lerp(1065, 1060, toZoom), DIAL.dcx, toFinal),
    dcy: lerp(lerp(405, 430, toZoom), DIAL.dcy, toFinal),
    r: lerp(lerp(118, 140, toZoom), DIAL.r, toFinal),
    x0: 0, x1: 0, ry: 0,
  };
  if (dialIn > 0.01) {
    // the beam from the mixer into the dial
    const beamO = mixO;
    if (beamO > 0.01) {
      const bx0 = MIX.x + MIX.w / 2;
      const bx1 = dg.dcx - 20;
      const by1 = dg.dcy - 60;
      const u = pr(t, T.clues - 0.2, 0.6, ease.draw);
      out.push(
        <g key="mixbeam" opacity={beamO}>
          <line x1={bx0} y1={MIX.y} x2={lerp(bx0, bx1, u)} y2={lerp(MIX.y, by1, u)} stroke={GOLD} strokeWidth={8} strokeLinecap="round" opacity={0.85} />
          <line x1={bx0} y1={MIX.y} x2={lerp(bx0, bx1, u)} y2={lerp(MIX.y, by1, u)} stroke="#ffffff" strokeWidth={2.5} strokeDasharray="3 14" strokeDashoffset={-t * 40} opacity={0.7} />
        </g>,
      );
    }
    const glow = 0.5 + 0.5 * Math.sin(t * 2.2);
    const dialO = dialIn * (1 - pr(t, END6 + 0.05, 0.5)) + pr(t, T.zeroOne - 0.2, 0.6, ease.enter);
    out.push(<Track key="dial" g={dg} width={lerp(18, 24, toFinal)} opacity={Math.min(1, dialO)} glow={t > END7 ? 0.4 + 0.3 * glow : 0.5 * glow * mixO} />);
    // line 7: its own scale
    const scaleO = life(t, T.zeroOne, END7, 0.5, 0.6);
    out.push(<Tick key="d0" g={dg} u={0} opacity={scaleO} />);
    out.push(<Tick key="d1" g={dg} u={1} opacity={scaleO} />);
    out.push(<Label key="fs" x={dg.dcx} y={dg.dcy - dg.r - 54} size={30} color={GOLD} weight={700} opacity={scaleO}>final score: 0 to 1</Label>);
    // line 8: the thresholds, faint, and the marker settling at 0.579
    const tickO = life(t, T.score, Infinity) * 0.55;
    THRESHOLDS.forEach((u, i) => out.push(<Tick key={`th${i}`} g={dg} u={u} label={u.toFixed(2)} opacity={tickO} labelSide={1} size={22} color={DIM} len={24} />));
    const settle = pr(t, T.read, 1.6, ease.pop);
    const mO = pr(t, T.read, 0.3, ease.enter);
    if (mO > 0.01) {
      const u = lerp(0, 0.579, settle);
      const [mx, my] = trackPt(dg, u);
      // the filled part of the dial up to the marker
      const fillU = u;
      const arc: string[] = [];
      for (let k = 0; k <= 30; k++) {
        const [x, y] = trackPt(dg, (fillU * k) / 30);
        arc.push(`${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`);
      }
      out.push(<path key="dfill" d={arc.join('')} fill="none" stroke={GOLD} strokeWidth={10} strokeLinecap="round" opacity={0.75 * mO} />);
      out.push(<Marker key="mk" id={ID} x={mx} y={my} r={17} opacity={mO} pulse={0.5 + 0.5 * Math.sin(t * 3)} />);
      const numO = pr(t, T.score, 0.5, ease.enter);
      out.push(<Label key="num" x={dg.dcx} y={dg.dcy - 70} size={100} color={GOLD} weight={800} opacity={numO}>0.579</Label>);
      out.push(<Label key="pr" x={dg.dcx} y={dg.dcy - 6} size={22} color={DIM} opacity={numO}>paper-reported</Label>);
    }
    // a routing signal, not a probability of being right
    const rsO = life(t, T.routing, Infinity);
    out.push(<Label key="rs" x={1035} y={250} size={36} color={GOLD} weight={800} opacity={rsO}>a routing signal</Label>);
    const npO = life(t, T.not, Infinity);
    out.push(<Label key="np1" x={1035} y={340} size={30} color={DIM} weight={600} opacity={npO}>probability</Label>);
    out.push(<Label key="np2" x={1035} y={378} size={30} color={DIM} weight={600} opacity={npO}>of being right</Label>);
    out.push(<Strike key="strike" x0={925} y0={398} x1={1145} y1={318} p={pr(t, T.probability, 0.5, ease.draw)} />);
  }

  // ── line 7: the scales that don't match ──────────────────────────────
  const l7 = life(t, T.raw, END7, 0.5, 0.6);
  if (l7 > 0.01) {
    const nl = (y: number, color: string, lo: number, hi: number, ticks: number[], title: string, dotFrom: number, dotTo: number, dotAt: number, note: string, noteAt: number, arrow: boolean, key: string) => {
      const x0 = 130;
      const x1 = 500;
      const X = (v: number) => lerp(x0, x1, (v - lo) / (hi - lo));
      const appear = pr(t, dotAt - 0.7, 0.8, ease.draw);
      const mv = pr(t, dotAt, 1.4);
      const v = lerp(dotFrom, dotTo, mv);
      const dx = Math.min(X(v), x1 + 40);
      const offEnd = X(v) > x1 + 30;
      return (
        <g key={key} opacity={appear > 0 ? 1 : 0}>
          <Label x={x0} y={y - 46} size={28} color={color} anchor="start" weight={700} opacity={appear}>{title}</Label>
          <line x1={x0} y1={y} x2={lerp(x0, x1 + (arrow ? 30 : 0), appear)} y2={y} stroke={color} strokeWidth={4} strokeLinecap="round" />
          {arrow && appear > 0.95 && arrowHead(x1 + 40, y, 0, 14, color)}
          {ticks.map((tv) => (
            <g key={tv} opacity={appear}>
              <line x1={X(tv)} y1={y - 10} x2={X(tv)} y2={y + 10} stroke={color} strokeWidth={3} />
              <Label x={X(tv)} y={y + 30} size={24} color={INK} weight={600}>{tv < 0 ? `−${-tv}` : String(tv)}</Label>
            </g>
          ))}
          {appear > 0.5 && (
            <g>
              <circle cx={dx} cy={y} r={offEnd ? 18 + Math.sin(t * 8) * 3 : 13} fill={color} opacity={0.3} />
              <circle cx={dx} cy={y} r={10} fill={color} stroke="#fff" strokeWidth={2} />
            </g>
          )}
          <Label x={x0 + 20} y={y + 72} size={26} color={INK} anchor="start" weight={700} opacity={life(t, noteAt, Infinity)}>{note}</Label>
        </g>
      );
    };
    out.push(
      <g key="l7" opacity={l7}>
        {nl(215, SKY, -1, 1, [-1, 0, 1], 'alignment', 0.6, -0.55, T.raw + 0.7, 'can be negative', T.raw + 1.6, false, 'nlA')}
        {nl(405, PINK, 0, 3, [0, 1, 2, 3], 'convergence ratio', 0.5, 3.6, T.ratios + 0.5, 'can be above 1', T.ratios + 1.4, true, 'nlC')}
      </g>,
    );
    // the dashed box where a normalization would have to go
    const boxO = life(t, T.share, END7, 0.5, 0.6);
    if (boxO > 0.01) {
      const bxc = 740;
      const byc = 310;
      const flick = t > T.leaves ? 0.55 + 0.45 * Math.abs(Math.sin(t * 5.3)) : 0.5;
      const beams = pr(t, T.share, 0.8, ease.draw);
      out.push(
        <g key="qbox" opacity={boxO}>
          {[[215, SKY], [405, PINK]].map(([y, c]) => (
            <line key={String(y)} x1={560} y1={Number(y)} x2={lerp(560, bxc - 84, beams)} y2={lerp(Number(y), byc + (Number(y) - byc) * 0.35, beams)} stroke={String(c)} strokeWidth={6} strokeLinecap="round" opacity={0.85} />
          ))}
          <EmptySlot x={bxc} y={byc} w={160} h={220} color={INK} q={false} />
          <Label x={bxc} y={byc + 4} size={110} color={INK} weight={800} opacity={flick}>?</Label>
        </g>,
      );
      const nO = life(t, T.normalization, END7, 0.5, 0.6);
      out.push(<Label key="nip1" x={740} y={466} size={24} color={INK} weight={700} opacity={nO}>how they are squeezed to fit:</Label>);
      out.push(<Label key="nip2" x={740} y={498} size={24} color={RED} weight={700} opacity={nO}>not in the paper</Label>);
    }
  }

  // ── the gate ─────────────────────────────────────────────────────────
  const gateIn = pr(t, T.choose + 0.1, 0.8, ease.enter);
  out.push(
    <g key="gate" transform={`translate(0 ${(1 - gateIn) * 60})`}>
      <Gate id={ID} opacity={gateIn} shake={pr(t, T.before, 0.8, ease.linear) * (t < T.before + 0.8 ? 1 : 0)} note={life(t, T.before, T.l2 + 1.5, 0.5, 0.5)} />
    </g>,
  );

  return (
    <g>
      <CastDefs id={ID} />
      <Backdrop id={ID} />
      {out}
    </g>
  );
}
export const vizScene = () => scene;
