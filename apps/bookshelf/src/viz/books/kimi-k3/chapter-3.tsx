// A Million Tokens Deep, chapter 3: a field of 896 expert dots, sixteen of them woken per token. The token's wide bar
// sends sixteen thick copies, then squeezes to half width before dispatch; two shared experts keep the full width;
// RMSNorm steadies the combined answer, tanh caps bound both branches; the field zooms into four experts where
// ordinary routing overheats one, bias lines balance them, the bias stays out of the weights, and the field ends warm.
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  AMBER_LIT,
  AMBER_TEXT,
  CastDefs,
  DIM,
  EXPERT,
  Example,
  Expert,
  GREEN,
  INK,
  RED,
  RED_TEXT,
  SOFT,
  Strike,
  TOKEN,
  Token,
  Txt,
  blip,
  clamp01,
  lerp,
  mix,
  rgba,
  span,
  stag,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'kimi-k3-3';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const t896 = voice.on(0, 'eight hundred');
const tEachToken = voice.on(0, 'each token');
const tSixteen = voice.on(0, 'sixteen');

const t1 = voice.at(1);
const tFullWidth = voice.on(1, 'full model-width');
const tTimes = voice.on(1, 'sixteen times');
const tMultiply = voice.on(1, 'multiply');
const tTraffic = voice.on(1, 'traffic');

const t2 = voice.at(2);
const tCompresses = voice.on(2, 'compresses');
const tRouted2 = voice.on(2, 'routed path');
const tWidth = voice.on(2, 'width');
const tDispatch = voice.on(2, 'before dispatch');

const t3 = voice.at(3);
const tShared = voice.on(3, 'two shared');
const tFullPath = voice.on(3, 'full-width path');
const tCompact = voice.on(3, 'compact path');

const t4 = voice.at(4);
const tCombine = voice.on(4, 'combine');
const tRMS = voice.on(4, 'root-mean-square');
const tNorm = voice.on(4, 'normalization');
const tSteadies = voice.on(4, 'steadies');
const tBackUp = voice.on(4, 'projection back up');

const t5 = voice.at(5);
const tTanh = voice.on(5, 'smooth tanh cap');
const tBounds = voice.on(5, 'bounds both');
const tBranches = voice.on(5, 'multiplicative branches');
const tPreventing = voice.on(5, 'preventing');

const t6 = voice.at(6);
const tOrdinary = voice.on(6, 'ordinary routing');
const tOverheat = voice.on(6, 'overheat');
const tIdle = voice.on(6, 'leave others idle');

const t7 = voice.at(7);
const tAdjusts = voice.on(7, 'adjusts');
const tNextBias = voice.on(7, 'next dispatch bias');
const tMargin = voice.on(7, 'score margin');
const tTarget = voice.on(7, 'target load');

const t8 = voice.at(8);
const tBias8 = voice.on(8, 'bias chooses');
const tWhere = voice.on(8, 'where tokens go');
const tNever = voice.on(8, 'never changes');
const tWeights8 = voice.on(8, 'mixture weights');
const tGrad = voice.on(8, 'learned gradients');

const t9 = voice.at(9);
const tNarrow = voice.on(9, 'narrow path');
const tCalm = voice.on(9, 'numerically calm');
const tField = voice.on(9, 'expert field');
const tShares = voice.on(9, 'shares the traffic');

// ── the field: 896 experts, 28 rows × 32 columns ───────────────────────────
const FX = 772;
const FY = 140;
const SP = 13;
const COLS = 32;
const NEXP = 896;
const dotX = (i: number) => FX + (i % COLS) * SP + SP / 2;
const dotY = (i: number) => FY + Math.floor(i / COLS) * SP + SP / 2;
const rand = mulberry32(31);
const PICKED: number[] = [];
while (PICKED.length < 16) {
  const i = Math.floor(rand() * NEXP);
  if (!PICKED.includes(i)) PICKED.push(i);
}
const PICKED_SET = new Set(PICKED);
// a shuffle for the closing line, so every expert takes its turn
const ORDER = Array.from({ length: NEXP }, (_, i) => i);
for (let i = NEXP - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [ORDER[i], ORDER[j]] = [ORDER[j], ORDER[i]];
}
const STEP_OF = new Array<number>(NEXP);
ORDER.forEach((e, k) => (STEP_OF[e] = Math.floor(k / 16)));
// deterministic jitter for the unsteady combined answer
const JIT = Array.from({ length: 64 }, () => rand());
const jitter = (T: number) => {
  const u = T * 3.2;
  const i = Math.floor(u);
  const f = u - i;
  return lerp(JIT[i % 64], JIT[(i + 1) % 64], f * f * (3 - 2 * f));
};
const PROFILE = [0.55, 0.9, 0.4, 0.75, 1.0, 0.35, 0.65, 0.85, 0.5, 0.7];

// ── the token's bar, the funnel, the meter ─────────────────────────────────
const BAR = { x: 110, w: 40, y: 150, h: 240 }; // 7,168 numbers
const LAT = { x: 340, w: 40, y: 210, h: 120 }; // 3,584 numbers
const FUN = { x0: 190, x1: 310 };
const SRC_Y = 270;
const METER = { x: 110, w: 480 }; // 114,688 numbers = 480 px
const SHARED = [
  { x: 560, y: 70 },
  { x: 640, y: 70 },
];

// ── the toy: 8 tokens, 4 experts (Figure 5) ────────────────────────────────
const TOKY = (i: number) => 128 + i * 48;
const TOKX = 200;
const EXX = (j: number) => 520 + j * 170;
const EXY = 156;
const COL_BASE = 452;
const COL_H = 180;
// made-up score margins (token i, expert j); plain top-1 gives loads 4, 3, 1, 0 as in the paper
const SC = [
  [0.92, 0.38, 0.3, 0.18],
  [0.86, 0.3, 0.2, 0.15],
  [0.74, 0.45, 0.55, 0.3],
  [0.4, 0.82, 0.25, 0.22],
  [0.35, 0.78, 0.4, 0.12],
  [0.3, 0.33, 0.7, 0.26],
  [0.7, 0.25, 0.28, 0.42],
  [0.28, 0.66, 0.36, 0.38],
];
const CUT = [0.8, 0.72, 0.5, 0.34]; // each line has exactly two bars above it
const PLAIN = SC.map((r) => r.indexOf(Math.max(...r)));
const BALANCED = SC.map((r) => r.findIndex((v, j) => v > CUT[j]));
const loadsOf = (pick: number[]) => [0, 1, 2, 3].map((j) => pick.filter((p) => p === j).length);
const PLAIN_LOADS = loadsOf(PLAIN); // 4, 3, 1, 0
const BAL_LOADS = loadsOf(BALANCED); // 2, 2, 2, 2

// ── the cap plots ──────────────────────────────────────────────────────────
type Frame = { x: number; y: number; w: number; h: number; xmax: number; ymax: number };
const BIG: Frame = { x: 100, y: 130, w: 500, h: 300, xmax: 10, ymax: 6.5 };
const GATE: Frame = { x: 90, y: 160, w: 200, h: 220, xmax: 10, ymax: 6.5 };
const UP: Frame = { x: 425, y: 160, w: 210, h: 220, xmax: 60, ymax: 40 };
const lerpFrame = (a: Frame, b: Frame, u: number): Frame => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
  xmax: lerp(a.xmax, b.xmax, u),
  ymax: lerp(a.ymax, b.ymax, u),
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** a ribbon from the token's source point to a dot */
const streamPath = (x0: number, y0: number, x1: number, y1: number) =>
  `M ${x0} ${y0} C ${x0 + 200} ${y0}, ${x1 - 200} ${y1}, ${x1} ${y1}`;
function cubicAt(x0: number, y0: number, x1: number, y1: number, u: number): [number, number] {
  const c1x = x0 + 200;
  const c2x = x1 - 200;
  const v = 1 - u;
  const x = v * v * v * x0 + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * x1;
  const y = v * v * v * y0 + 3 * v * v * u * y0 + 3 * v * u * u * y1 + u * u * u * y1;
  return [x, y];
}

function Plot({ f, cap, opacity, marker, title, titleColor, capLabel, axis = true }: {
  f: Frame;
  cap: number;
  opacity: number;
  marker: number;
  title: string;
  titleColor: string;
  capLabel: string;
  axis?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const px = (x: number) => f.x + (x / f.xmax) * f.w;
  const py = (y: number) => f.y + f.h - (y / f.ymax) * f.h;
  const n = 60;
  const line: string[] = [];
  const capped: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (f.xmax * i) / n;
    line.push(`${i ? 'L' : 'M'} ${px(x).toFixed(1)} ${py(Math.min(x, f.ymax * 1.15)).toFixed(1)}`);
    capped.push(`${i ? 'L' : 'M'} ${px(x).toFixed(1)} ${py(cap * Math.tanh(x / cap)).toFixed(1)}`);
  }
  const mx = marker * f.xmax;
  const capY = py(cap);
  const clip = `${UID}-clip-${Math.round(f.x)}`;
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={clip}>
          <rect x={f.x - 10} y={f.y - 30} width={f.w + 20} height={f.h + 40} />
        </clipPath>
      </defs>
      <line x1={f.x} y1={f.y + f.h} x2={f.x + f.w} y2={f.y + f.h} stroke={DIM} strokeWidth={2} />
      <line x1={f.x} y1={f.y - 10} x2={f.x} y2={f.y + f.h} stroke={DIM} strokeWidth={2} />
      <g clipPath={`url(#${clip})`}>
        <path d={line.join(' ')} fill="none" stroke={RED} strokeWidth={3} strokeDasharray="10 7" opacity={0.85} />
        <line x1={f.x} y1={capY} x2={f.x + f.w} y2={capY} stroke={AMBER_LIT} strokeWidth={2} strokeDasharray="6 6" opacity={0.6} />
        <path d={capped.join(' ')} fill="none" stroke={rgba(AMBER_LIT, 0.25)} strokeWidth={14} strokeLinecap="round" />
        <path d={capped.join(' ')} fill="none" stroke={AMBER_LIT} strokeWidth={5} strokeLinecap="round" />
        {marker > 0 && (
          <>
            <circle cx={px(mx)} cy={py(cap * Math.tanh(mx / cap))} r={9} fill="#fff3c4" />
            <circle cx={px(mx)} cy={Math.max(f.y - 24, py(mx))} r={8} fill={RED_TEXT} />
          </>
        )}
      </g>
      <Txt x={f.x + f.w + 8} y={capY} size={26} anchor="start" color={AMBER_TEXT} weight={800}>
        {capLabel}
      </Txt>
      {axis && (
        <Txt x={f.x + f.w / 2} y={f.y + f.h + 30} size={22} color={DIM} weight={500}>
          input x →
        </Txt>
      )}
      <Txt x={f.x} y={f.y - 34} size={26} anchor="start" color={titleColor} weight={700}>
        {title}
      </Txt>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const out: ReactElement[] = [];

  // ═══ the field ════════════════════════════════════════════════════════════
  const zoomIn = win(T, t6 + 0.9, 1.3, ease.move);
  const zoomOut = win(T, t9, 1.3, ease.move);
  const zoom = zoomIn * (1 - zoomOut);
  if (zoom < 0.999) {
    const pickLit = win(T, tSixteen, 0.5) * (1 - win(T, t6 + 0.4, 0.6, ease.move));
    const flash = blip(T, tSixteen, 0.9);
    const warmBase = win(T, tField - 0.5, 2.2, ease.move) * 0.55;
    const step = T >= t9 + 1.0 ? Math.floor((T - (t9 + 1.0)) / 0.32) : -1;
    const dots: ReactElement[] = [];
    for (let i = 0; i < NEXP; i++) {
      const x = dotX(i);
      const y = dotY(i);
      const appear = clamp01(T * 1.6 - Math.hypot(x - 980, y - 322) / 260);
      if (appear <= 0) continue;
      let lit = PICKED_SET.has(i) ? pickLit : 0;
      // L9: everyone takes a turn, so the whole field warms evenly
      if (step >= 0) {
        const d = step - STEP_OF[i];
        const turn = d >= 0 && d < 3 ? 1 - d / 3 : 0;
        lit = Math.max(warmBase, turn);
      }
      const twinkle = 0.06 * Math.sin(T * 1.3 + i * 0.7);
      dots.push(<Expert key={i} x={x} y={y} r={(4.4 + (PICKED_SET.has(i) ? flash * 2 : 0)) * appear} lit={clamp01(lit + (lit < 0.05 ? twinkle : 0))} />);
    }
    // zoom toward the four experts of the toy
    const k = 1 + 3.5 * zoom;
    const cx = 980;
    const cy = 322;
    out.push(
      <g key="field" opacity={1 - zoom} transform={`translate(${cx}, ${cy}) scale(${k}) translate(${-cx}, ${-cy})`}>
        {dots}
      </g>,
    );
  }

  // ═══ L0 the count ═════════════════════════════════════════════════════════
  if (T < t2 + 1) {
    const big = 1 - win(T, t1, 0.8, ease.move);
    out.push(
      <g key="l0" opacity={big}>
        <Txt x={380} y={190} size={120} weight={800} color={INK} opacity={win(T, t896, 0.5)}>
          896
        </Txt>
        <Txt x={380} y={268} size={32} color={SOFT} opacity={win(T, t896 + 0.5, 0.5)}>
          routed experts
        </Txt>
        <Txt x={380} y={364} size={60} weight={800} color={AMBER_TEXT} opacity={win(T, tSixteen, 0.4)}>
          16 awake
        </Txt>
        <Txt x={380} y={420} size={30} color={SOFT} opacity={win(T, tSixteen + 0.3, 0.4)}>
          1 in 56
        </Txt>
      </g>,
    );
    // the token arrives and wakes sixteen
    const arrive = win(T, tEachToken - 0.3, 0.8, ease.move);
    const toBar = win(T, t1, 0.9, ease.move);
    if (arrive > 0 && toBar < 1) {
      const tx = lerp(560, 620, arrive);
      const lines = win(T, tSixteen, 0.5, ease.draw) * (1 - win(T, t1, 0.4, ease.move));
      out.push(
        <g key="tok0">
          {lines > 0 &&
            PICKED.map((i) => (
              <line key={i} x1={tx + 26} y1={300} x2={lerp(tx + 26, dotX(i), lines)} y2={lerp(300, dotY(i), lines)} stroke={AMBER_LIT} strokeWidth={2} opacity={0.6} />
            ))}
          <Token uid={UID} x={lerp(tx, BAR.x + BAR.w / 2, toBar)} y={lerp(300, BAR.y + BAR.h / 2, toBar)} size={lerp(44, 40, toBar)} opacity={arrive * (1 - toBar)} />
        </g>,
      );
    }
  }
  // the header over the field: the numbers stay while they matter
  {
    const hIn = win(T, t1, 0.6);
    const swap = win(T, tCompact, 0.5);
    const hOut = win(T, t4 + 1.4, 0.5, ease.move);
    if (hIn > 0 && hOut < 1)
      out.push(
        <g key="hdr" opacity={1 - hOut}>
          <Txt x={980} y={112} size={28} color={AMBER_TEXT} opacity={hIn * (1 - swap)}>
            16 of 896 awake
          </Txt>
          <Txt x={980} y={112} size={26} color={SOFT} opacity={swap}>
            routed experts: half width, specialists
          </Txt>
        </g>,
      );
  }

  // ═══ L1–L3 the bar, the funnel, the streams, the meter ════════════════════
  if (T >= t1 && T < t4 + 1) {
    const o = 1 - win(T, t4, 0.6, ease.move);
    const barIn = win(T, t1 + 0.4, 0.6);
    const funnel = win(T, t2, 0.7);
    const squeeze = win(T, tCompresses, 1.0, ease.move);
    const thin = win(T, tWidth, 0.8, ease.move);
    const streamsIn = win(T, tTimes, 1.0, ease.draw);
    const full = 14;
    const thick = lerp(full, full / 2, thin);
    const sx = lerp(BAR.x + BAR.w, LAT.x + LAT.w, squeeze);
    const items: ReactElement[] = [];
    // the stripes inside a bar: real marks, one per few hundred numbers
    const stripes = (x: number, y: number, w: number, h: number, n: number) =>
      Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x + 6} y={y + 6 + (i * (h - 12)) / n} width={w - 12} height={Math.max(1.5, (h - 12) / n - 2.5)} rx={1} fill="#b9a983" opacity={0.55} />
      ));
    items.push(
      <g key="bar" opacity={barIn}>
        <rect x={BAR.x} y={BAR.y} width={BAR.w} height={BAR.h} rx={10} fill={TOKEN} />
        {stripes(BAR.x, BAR.y, BAR.w, BAR.h, 24)}
      </g>,
    );
    items.push(
      <Txt key="bw" x={BAR.x + BAR.w / 2 + 16} y={BAR.y - 22} size={26} anchor="start" color={INK} opacity={win(T, tFullWidth, 0.5)}>
        7,168 numbers wide
      </Txt>,
    );
    // funnel + latent bar
    if (funnel > 0) {
      items.push(
        <g key="fun" opacity={funnel}>
          <polygon
            points={`${FUN.x0},${BAR.y + 4} ${FUN.x1},${LAT.y + 4} ${FUN.x1},${LAT.y + LAT.h - 4} ${FUN.x0},${BAR.y + BAR.h - 4}`}
            fill={rgba(AMBER, 0.16)}
            stroke={AMBER_LIT}
            strokeWidth={2.5}
          />
          <Txt x={(FUN.x0 + FUN.x1) / 2} y={BAR.y + BAR.h + 26} size={22} color={AMBER_TEXT}>
            down-projection
          </Txt>
          {squeeze > 0 && (
            <g opacity={squeeze}>
              <rect x={LAT.x} y={LAT.y} width={LAT.w} height={LAT.h} rx={10} fill={TOKEN} />
              {stripes(LAT.x, LAT.y, LAT.w, LAT.h, 12)}
            </g>
          )}
          {/* the numbers flowing through the funnel */}
          {squeeze > 0 &&
            Array.from({ length: 6 }, (_, i) => {
              const ph = (T * 0.9 + i / 6) % 1;
              const x = lerp(FUN.x0 + 8, FUN.x1 - 8, ph);
              const spread = lerp(BAR.h / 2 - 16, LAT.h / 2 - 16, ph);
              return <circle key={i} cx={x} cy={SRC_Y + spread * Math.sin(i * 2.1)} r={4} fill={TOKEN} opacity={0.8 * Math.sin(Math.PI * ph)} />;
            })}
        </g>,
      );
      items.push(
        <g key="lat" opacity={win(T, tWidth + 0.3, 0.5)}>
          <Txt x={LAT.x + LAT.w + 14} y={LAT.y - 40} size={26} anchor="start" color={AMBER_TEXT} weight={700}>
            latent width 3,584
          </Txt>
          <Txt x={LAT.x + LAT.w + 14} y={LAT.y - 10} size={22} anchor="start" color={SOFT}>
            = half of 7,168
          </Txt>
        </g>,
      );
      items.push(
        <Txt key="sq" x={420} y={BAR.y + BAR.h + 26} size={22} anchor="start" color={SOFT} weight={500} opacity={win(T, tRouted2, 0.5) * (1 - win(T, t3, 0.5, ease.move))}>
          latent = squeezed copy
        </Txt>,
      );
    }
    // the sixteen streams
    if (streamsIn > 0) {
      PICKED.forEach((i, k) => {
        const x1 = dotX(i) - 6;
        const y1 = dotY(i);
        const d = streamPath(sx, SRC_Y, x1, y1);
        items.push(
          <path key={`s${k}`} d={d} fill="none" stroke={rgba(TOKEN, 0.34)} strokeWidth={thick} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - stag(streamsIn, k, 16, 4)} />,
        );
        if (streamsIn >= 1) {
          const ph = (T * 0.55 + k * 0.137) % 1;
          const [px, py] = cubicAt(sx, SRC_Y, x1, y1, ph);
          items.push(<rect key={`p${k}`} x={px - thick * 0.6} y={py - thick / 2} width={thick * 1.2} height={thick} rx={thick * 0.25} fill={TOKEN} opacity={0.9} />);
        }
      });
    }
    // the traffic meter, to scale: 480 px = 114,688 numbers
    const climb = win(T, tTimes, 1.6, ease.linear);
    const red = win(T, tTraffic, 0.5);
    const fall = win(T, tDispatch, 1.0, ease.move);
    const fullW = METER.w * climb;
    items.push(
      <g key="meter" opacity={win(T, tTimes, 0.4)}>
        <Txt x={METER.x} y={442} size={26} anchor="start" color={mix(INK, RED_TEXT, red)} weight={700}>
          16 copies: 7,168 × 16 = 114,688
        </Txt>
        <rect x={METER.x} y={458} width={fullW} height={14} rx={4} fill={fall > 0 ? 'none' : mix(AMBER_LIT, RED, red)} stroke={RED} strokeWidth={fall > 0 ? 2 : 0} />
        {fall > 0 && (
          <g opacity={fall}>
            <rect x={METER.x} y={480} width={METER.w / 2} height={14} rx={4} fill={AMBER_LIT} />
            <Txt x={METER.x + METER.w / 2 + 14} y={487} size={26} anchor="start" color={AMBER_TEXT} weight={700}>
              16 × 3,584 = 57,344
            </Txt>
          </g>
        )}
      </g>,
    );
    // L3: two shared experts on a full-width path
    const sh = win(T, tShared, 0.6, ease.pop);
    if (sh > 0) {
      const path = win(T, tFullPath, 0.8, ease.draw);
      SHARED.forEach((p, j) => {
        const d = j === 0 ? `M ${BAR.x + BAR.w / 2} ${BAR.y} L ${BAR.x + BAR.w / 2} ${p.y + 30} Q ${BAR.x + BAR.w / 2} ${p.y} ${BAR.x + 50} ${p.y} L ${p.x - 30} ${p.y}` : `M ${SHARED[0].x + 30} ${p.y} L ${p.x - 30} ${p.y}`;
        items.push(
          <path key={`fp${j}`} d={d} fill="none" stroke={rgba(TOKEN, 0.4)} strokeWidth={full} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - path} />,
        );
        if (path >= 1) {
          const ph = (T * 0.6 + j * 0.5) % 1;
          if (j === 0) items.push(<circle key={`fpp${j}`} cx={lerp(BAR.x + 60, p.x - 36, ph)} cy={p.y} r={6} fill={TOKEN} />);
        }
        items.push(
          <g key={`sh${j}`} opacity={sh}>
            <circle cx={p.x} cy={p.y} r={52} fill={`url(#${UID}-halo)`} />
            <circle cx={p.x} cy={p.y} r={30} fill={AMBER_LIT} stroke="#fff0b8" strokeWidth={2} />
          </g>,
        );
      });
      items.push(
        <g key="shl" opacity={sh}>
          <Txt x={SHARED[1].x + 46} y={58} size={26} anchor="start" color={AMBER_TEXT} weight={700}>
            2 shared experts:
          </Txt>
          <Txt x={SHARED[1].x + 46} y={86} size={22} anchor="start" color={SOFT}>
            full width, every token
          </Txt>
        </g>,
      );
    }
    out.push(
      <g key="in" opacity={o}>
        {items}
      </g>,
    );
  }

  // ═══ L4 combine → RMSNorm → back up ═══════════════════════════════════════
  if (T >= t4 && T < t5 + 1) {
    const o = 1 - win(T, t5, 0.6, ease.move);
    const back = win(T, tCombine, 0.9, ease.draw);
    const gate = win(T, tRMS, 0.6, ease.pop);
    const steady = win(T, tSteadies, 0.6);
    const up = win(T, tBackUp, 0.9, ease.move);
    const CX = 600;
    const GX = 480;
    const SXR = 380;
    const items: ReactElement[] = [];
    // answers return from the sixteen experts
    PICKED.forEach((i, k) => {
      const x1 = dotX(i) - 6;
      const y1 = dotY(i);
      const d = streamPath(CX + 30, 300, x1, y1);
      items.push(
        <path key={`r${k}`} d={d} fill="none" stroke={rgba(AMBER_LIT, 0.3)} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={back - 1} opacity={1 - win(T, tSteadies, 0.8, ease.move) * 0.6} />,
      );
      if (back >= 1) {
        const ph = 1 - ((T * 0.5 + k * 0.137) % 1);
        const [px, py] = cubicAt(CX + 30, 300, x1, y1, ph);
        items.push(<circle key={`rp${k}`} cx={px} cy={py} r={4} fill={AMBER_LIT} opacity={0.85} />);
      }
    });
    // one combined bar whose scale jumps around
    const bar = (x: number, scale: number, opacity: number, key: string) => (
      <g key={key} opacity={opacity}>
        {PROFILE.map((p, i) => {
          const w = 8 + 34 * p * scale;
          return <rect key={i} x={x - w / 2} y={240 + i * 12} width={w} height={9} rx={3} fill={AMBER_LIT} />;
        })}
      </g>
    );
    const jumpy = 0.35 + 1.35 * jitter(T);
    items.push(bar(CX, jumpy, win(T, tCombine + 0.5, 0.4), 'rag'));
    // the RMSNorm gate
    if (gate > 0) {
      items.push(
        <g key="gate" opacity={gate}>
          <rect x={GX - 16} y={222} width={32} height={156} rx={10} fill="rgba(52,211,153,0.12)" stroke={GREEN} strokeWidth={3} />
          <line x1={GX} y1={232} x2={GX} y2={368} stroke={GREEN} strokeWidth={2} strokeDasharray="5 5" />
          <Txt x={GX + 40} y={196} size={26} color={GREEN} weight={700} opacity={win(T, tNorm, 0.4)}>
            RMSNorm = rescale to a steady size
          </Txt>
          <path d={`M ${CX - 50} 300 L ${GX + 26} 300`} stroke={SOFT} strokeWidth={2.5} />
          <path d={`M ${GX + 34} 293 l -10 7 l 10 7`} fill="none" stroke={SOFT} strokeWidth={2.5} />
        </g>,
      );
      items.push(bar(SXR, 1, steady * (1 - up * 0.0), 'steady'));
    }
    // projection back up to 7,168 and the shared experts joining
    if (up > 0) {
      const ux0 = SXR - 40;
      const ux1 = 230;
      items.push(
        <g key="up" opacity={up}>
          <polygon points={`${ux0},${242} ${ux1},${180} ${ux1},${420} ${ux0},${358}`} fill={rgba(AMBER, 0.16)} stroke={AMBER_LIT} strokeWidth={2.5} />
          <rect x={150} y={180} width={40} height={240} rx={10} fill={TOKEN} />
          <Txt x={170} y={150} size={26} color={INK} weight={700}>
            back up to 7,168
          </Txt>
          <Txt x={(ux0 + ux1) / 2} y={446} size={22} color={AMBER_TEXT}>
            up-projection
          </Txt>
          <path d={`M ${SHARED[0].x - 30} ${SHARED[0].y} L 196 ${SHARED[0].y} Q 170 ${SHARED[0].y} 170 ${SHARED[0].y + 26} L 170 128`} fill="none" stroke={rgba(TOKEN, 0.5)} strokeWidth={10} strokeLinecap="round" />
        </g>,
      );
    }
    // shared experts stay lit and hand in their full-width output
    SHARED.forEach((p, j) => {
      items.push(<circle key={`sh${j}`} cx={p.x} cy={p.y} r={30} fill={AMBER_LIT} />);
    });
    out.push(
      <g key="l4" opacity={o}>
        {items}
      </g>,
    );
  }

  // ═══ L5 the tanh caps ═════════════════════════════════════════════════════
  if (T >= t5 && T < t6 + 1) {
    const o = 1 - win(T, t6, 0.6, ease.move);
    const inA = win(T, tTanh, 0.6);
    const split = win(T, tBounds, 0.9, ease.move);
    const marker = win(T, tPreventing, 1.8, ease.move);
    const fA = lerpFrame(BIG, GATE, split);
    out.push(
      <g key="l5" opacity={o}>
        <Plot f={fA} cap={4} opacity={inA} marker={marker} title={split > 0.5 ? 'gate branch' : 'smooth tanh cap'} titleColor={INK} capLabel={split > 0.5 ? 'cap 4' : 'cap'} />
        <Plot f={UP} cap={25} opacity={split} marker={marker} title="up branch" titleColor={INK} capLabel="cap 25" axis={false} />
        <Txt x={(GATE.x + GATE.w + UP.x) / 2 + 4} y={GATE.y + GATE.h * 0.75} size={44} weight={800} color={SOFT} opacity={win(T, tBranches, 0.4)}>
          ×
        </Txt>
        <Txt x={360} y={470} size={40} weight={800} color={AMBER_TEXT} opacity={win(T, tBranches + 0.3, 0.5)}>
          product ≤ 4 × 25 = 100
        </Txt>
        <Txt x={360} y={70} size={26} color={SOFT} opacity={win(T, tBounds, 0.5)}>
          SiTU-GLU = both branches capped
        </Txt>
        <Txt x={BIG.x + BIG.w - 20} y={BIG.y + 10} size={24} anchor="end" color={RED_TEXT} opacity={inA * (1 - win(T, tBounds - 0.3, 0.3, ease.move))}>
          uncapped: climbs forever
        </Txt>
      </g>,
    );
  }

  // ═══ L6–L7 the toy: 8 tokens, 4 experts ═══════════════════════════════════
  if (T >= t6 + 1.2 && T < t8 + 1) {
    const o = win(T, t6 + 1.4, 0.6) * (1 - win(T, t8, 0.6, ease.move));
    const plain = win(T, tOrdinary, 1.1, ease.draw);
    const bars = win(T, t7, 1.0, ease.move);
    const lines = win(T, tNextBias, 0.9, ease.move);
    const above = win(T, tMargin, 0.5);
    const bal = win(T, tTarget, 0.8, ease.move);
    const items: ReactElement[] = [];
    // tokens
    for (let i = 0; i < 8; i++) items.push(<Token key={`t${i}`} uid={UID} x={TOKX} y={TOKY(i)} size={34} opacity={stag(o, i, 8, 3)} />);
    // assignment lines: plain routing, then balanced
    for (let i = 0; i < 8; i++) {
      const a = PLAIN[i];
      const b = BALANCED[i];
      const toPlain = plain * (1 - bal);
      const toBal = bal;
      const draw = (j: number, u: number, col: string, key: string) => {
        if (u <= 0) return;
        const x1 = EXX(j) - 40;
        const y1 = EXY;
        const xa = TOKX + 22;
        const ya = TOKY(i);
        items.push(<line key={key} x1={xa} y1={ya} x2={lerp(xa, x1, Math.min(1, u * 1.2))} y2={lerp(ya, y1, Math.min(1, u * 1.2))} stroke={col} strokeWidth={3} opacity={0.75 * Math.min(1, u * 1.5)} />);
      };
      draw(a, toPlain * (1 - win(T, t7, 0.5, ease.move) * 0.65), a === 0 ? RED : AMBER_LIT, `pl${i}`);
      draw(b, toBal * 0.7, GREEN, `bl${i}`);
    }
    // experts
    const hot = win(T, tOverheat, 0.5) * (1 - bal);
    const idle = win(T, tIdle, 0.5) * (1 - bal);
    for (let j = 0; j < 4; j++) {
      const plainLoad = Math.round(PLAIN_LOADS[j] * Math.min(1, plain * 1.2));
      const load = bal > 0.5 ? BAL_LOADS[j] : plainLoad;
      const isHot = j === 0 ? hot : 0;
      const isIdle = j === 3 ? idle : 0;
      items.push(
        <g key={`e${j}`}>
          {isHot > 0 && <circle cx={EXX(j)} cy={EXY} r={80} fill={`url(#${UID}-rhalo)`} opacity={isHot * (0.75 + 0.25 * Math.sin(T * 6))} />}
          {bal > 0.5 && <circle cx={EXX(j)} cy={EXY} r={70} fill={`url(#${UID}-halo)`} opacity={(bal - 0.5) * 1.2} />}
          <Expert x={EXX(j)} y={EXY} r={36} lit={j === 3 ? 0.15 * (1 - isIdle) + bal * 0.8 : 0.75} hot={isHot} starved={isIdle > 0.5 && bal < 0.5 ? 1 : 0} />
          <Txt x={EXX(j)} y={EXY + 60} size={44} weight={800} color={isHot > 0.5 ? RED_TEXT : bal > 0.5 ? GREEN : INK} opacity={plain}>
            {String(load)}
          </Txt>
        </g>,
      );
    }
    items.push(
      <g key="toylab">
        <Txt x={640} y={54} size={26} color={SOFT} opacity={win(T, tOrdinary, 0.5)}>
          from the paper: 8 tokens, 4 experts
        </Txt>
        <Txt x={EXX(0)} y={EXY - 56} size={28} color={RED_TEXT} weight={800} opacity={hot}>
          hot
        </Txt>
        <Txt x={EXX(3)} y={EXY - 56} size={28} color={DIM} weight={800} opacity={idle}>
          idle
        </Txt>
        <Txt x={TOKX} y={TOKY(7) + 46} size={22} color={DIM} weight={500} opacity={o * (1 - win(T, t7, 0.5, ease.move))}>
          tokens
        </Txt>
        <Txt x={EXX(3) + 56} y={EXY + 60} size={24} anchor="start" color={DIM} weight={500} opacity={plain * (1 - win(T, t7, 0.5, ease.move))}>
          load
        </Txt>
      </g>,
    );
    // L7: score-margin bars under each expert, and the bias line
    if (bars > 0) {
      for (let j = 0; j < 4; j++) {
        const cut = COL_BASE - CUT[j] * COL_H;
        const lineY = lerp(COL_BASE - COL_H - 20, cut, lines);
        for (let i = 0; i < 8; i++) {
          const v = SC[i][j];
          const h = v * COL_H * stag(bars, i, 8, 3);
          const isAbove = v > CUT[j];
          const col = isAbove ? mix('#7b8496', AMBER_LIT, above) : '#5d6576';
          const x = EXX(j) - 62 + i * 16;
          items.push(<rect key={`b${j}-${i}`} x={x} y={COL_BASE - h} width={12} height={h} rx={2} fill={col} opacity={isAbove ? 1 : 1 - above * 0.35} />);
        }
        if (lines > 0)
          items.push(<line key={`cut${j}`} x1={EXX(j) - 72} y1={lineY} x2={EXX(j) + 72} y2={lineY} stroke={RED} strokeWidth={3.5} strokeDasharray="10 6" opacity={lines} />);
      }
      items.push(
        <g key="l7lab">
          <Example x={EXX(0) - 80} y={COL_BASE + 26} anchor="start" opacity={bars}>
            an example: score margins
          </Example>
          <Txt x={EXX(3) + 76} y={COL_BASE + 58} size={24} anchor="end" color={RED_TEXT} weight={700} opacity={win(T, tMargin, 0.4)}>
            bias line: exactly 2 bars above it
          </Txt>
        </g>,
      );
      // loads before → after, and when it applies
      items.push(
        <g key="l7b" opacity={win(T, tTarget, 0.4)}>
          <Txt x={640} y={94} size={26} color={GREEN} weight={700}>
            loads 4, 3, 1, 0 → 2, 2, 2, 2
          </Txt>
        </g>,
      );
      items.push(
        <g key="l7c" opacity={win(T, tNextBias, 0.4)}>
          <Txt x={EXX(3) + 76} y={COL_BASE + 88} size={22} anchor="end" color={SOFT} weight={500}>
            applies to the next step · at scale: a histogram
          </Txt>
        </g>,
      );
    }
    out.push(
      <g key="toy" opacity={o}>
        {items}
      </g>,
    );
  }

  // ═══ L8 two lanes: choose with the bias, weigh without it ═════════════════
  if (T >= t8 && T < t9 + 1) {
    const o = win(T, t8 + 0.4, 0.5) * (1 - win(T, t9, 0.6, ease.move));
    const upL = win(T, tBias8, 0.6);
    const pick = win(T, tWhere, 0.6, ease.pop);
    const lowL = win(T, tNever, 0.6);
    const lock = win(T, tNever + 0.45, 0.5, ease.pop);
    const weigh = win(T, tWeights8, 0.6);
    const grad = win(T, tGrad, 1.0, ease.move);
    const UY = 210;
    const LY = 380;
    const box = (x: number, y: number, w: number, label: string, fill: string, ink: string, key: string, op: number, dashed = false) => (
      <g key={key} opacity={op}>
        <rect x={x - w / 2} y={y - 26} width={w} height={52} rx={12} fill={fill} stroke={dashed ? RED : 'none'} strokeWidth={3} strokeDasharray={dashed ? '8 5' : undefined} />
        <Txt x={x} y={y + 1} size={26} weight={700} color={ink}>
          {label}
        </Txt>
      </g>
    );
    const arrow = (x0: number, x1: number, y: number, key: string, op: number) => (
      <g key={key} opacity={op}>
        <line x1={x0} y1={y} x2={x1 - 8} y2={y} stroke={SOFT} strokeWidth={3} />
        <path d={`M ${x1 - 14} ${y - 8} L ${x1} ${y} L ${x1 - 14} ${y + 8}`} fill="none" stroke={SOFT} strokeWidth={3} />
      </g>
    );
    const items: ReactElement[] = [];
    items.push(<Token key="tok" uid={UID} x={110} y={(UY + LY) / 2} size={44} />);
    items.push(
      <path key="fork" d={`M 136 ${(UY + LY) / 2} C 180 ${(UY + LY) / 2}, 180 ${UY}, 230 ${UY} M 136 ${(UY + LY) / 2} C 180 ${(UY + LY) / 2}, 180 ${LY}, 230 ${LY}`} fill="none" stroke={SOFT} strokeWidth={3} opacity={upL} />,
    );
    // upper lane
    items.push(box(300, UY, 120, 'score', '#2a3346', INK, 'us', upL));
    items.push(<Txt key="plus" x={384} y={UY} size={34} weight={800} color={SOFT} opacity={upL}>+</Txt>);
    items.push(box(460, UY, 110, 'bias', 'rgba(229,72,77,0.12)', RED_TEXT, 'ub', upL, true));
    items.push(arrow(520, 610, UY, 'ua', upL));
    items.push(box(680, UY, 130, 'choose', mix('#2a3346', AMBER, pick * 0.6), INK, 'uc', upL));
    for (let j = 0; j < 4; j++) {
      const chosen = j === 1;
      items.push(<Expert key={`ue${j}`} x={820 + j * 56} y={UY} r={18} lit={chosen ? pick : 0} opacity={upL} />);
    }
    items.push(<Txt key="ul" x={300 - 60} y={UY - 56} size={28} anchor="start" color={AMBER_TEXT} weight={700} opacity={upL}>choose with: score + bias</Txt>);
    // lower lane
    items.push(box(300, LY, 120, 'score', '#2a3346', INK, 'ls', lowL));
    items.push(arrow(362, 610, LY, 'la', lowL));
    if (lock > 0) {
      items.push(
        <g key="lock" opacity={lock}>
          <rect x={442} y={LY - 46} width={36} height={30} rx={6} fill={SOFT} />
          <path d={`M 450 ${LY - 46} v -10 a 10 10 0 0 1 20 0 v 10`} fill="none" stroke={SOFT} strokeWidth={4} />
          <line x1={460} y1={LY - 14} x2={460} y2={LY - 4} stroke={SOFT} strokeWidth={2} strokeDasharray="3 3" />
          <Txt x={460} y={LY - 76} size={22} color={RED_TEXT} weight={600}>
            no bias here
          </Txt>
        </g>,
      );
    }
    items.push(box(680, LY, 130, 'weigh', mix('#2a3346', '#1f6b52', weigh), INK, 'lw', lowL));
    items.push(
      <g key="lwb" opacity={weigh}>
        <rect x={790} y={LY - 12} width={260} height={24} rx={6} fill="none" stroke={SOFT} strokeWidth={2} />
        <rect x={793} y={LY - 9} width={254 * 0.62 * weigh} height={18} rx={4} fill={GREEN} />
      </g>,
    );
    items.push(<Txt key="ll" x={300 - 60} y={LY + 56} size={28} anchor="start" color={GREEN} weight={700} opacity={lowL}>weigh with: score only</Txt>);
    // the gradient passes straight through, right to left
    if (grad > 0) {
      const gx = lerp(1050, 250, grad);
      items.push(
        <g key="grad">
          <line x1={1050} y1={LY + 100} x2={gx} y2={LY + 100} stroke={INK} strokeWidth={3} strokeDasharray="12 8" />
          <path d={`M ${gx + 14} ${LY + 92} L ${gx} ${LY + 100} L ${gx + 14} ${LY + 108}`} fill="none" stroke={INK} strokeWidth={3} />
          <Txt x={1050} y={LY + 56} size={28} anchor="end" color={INK} weight={700}>
            gradients: untouched
          </Txt>
        </g>,
      );
    }
    out.push(
      <g key="l8" opacity={o}>
        {items}
      </g>,
    );
  }

  // ═══ L9 back to the whole field ═══════════════════════════════════════════
  if (T >= t9 + 0.6) {
    const barIn = win(T, t9 + 0.6, 0.7);
    const streams = win(T, tNarrow, 0.8, ease.draw);
    const step = Math.floor((T - (t9 + 1.0)) / 0.32);
    const items: ReactElement[] = [];
    items.push(
      <g key="lat9" opacity={barIn}>
        <rect x={LAT.x} y={LAT.y} width={LAT.w} height={LAT.h} rx={10} fill={TOKEN} />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={LAT.x + 6} y={LAT.y + 6 + (i * (LAT.h - 12)) / 12} width={LAT.w - 12} height={(LAT.h - 12) / 12 - 2.5} rx={1} fill="#b9a983" opacity={0.55} />
        ))}
      </g>,
    );
    if (streams > 0 && step >= 0) {
      const set = ORDER.slice((step % 56) * 16, (step % 56) * 16 + 16);
      set.forEach((i, k) => {
        items.push(<path key={`z${k}`} d={streamPath(LAT.x + LAT.w, SRC_Y, dotX(i) - 6, dotY(i))} fill="none" stroke={rgba(TOKEN, 0.3)} strokeWidth={7} opacity={streams} />);
      });
    }
    const tags: [string, number][] = [
      ['16 of 896', t9],
      ['half width', tNarrow],
      ['capped', tCalm],
      ['balanced', tShares],
    ];
    out.push(
      <g key="l9">
        {items}
        {tags.map(([tag, t], i) => (
          <g key={tag} opacity={win(T, t, 0.4)}>
            <rect x={116 + i * 150 - 66} y={52} width={132} height={44} rx={22} fill="rgba(255,255,255,0.05)" stroke={i === 3 ? GREEN : AMBER_LIT} strokeWidth={2} />
            <Txt x={116 + i * 150} y={75} size={24} color={i === 3 ? GREEN : AMBER_TEXT} weight={700}>
              {tag}
            </Txt>
          </g>
        ))}
        <Txt x={LAT.x + LAT.w / 2} y={LAT.y + LAT.h + 34} size={24} color={SOFT} opacity={win(T, tNarrow, 0.4)}>
          the narrow path
        </Txt>
      </g>,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />
      {out}
    </g>
  );
}

export const vizScene = () => scene;
