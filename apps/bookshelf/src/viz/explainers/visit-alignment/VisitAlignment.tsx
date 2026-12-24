// arXiv:2607.13491 — DeepLoop, chapter 2: why reuse changes the gradients.
// The gradient of a looped block is the SUM of per-visit contributions to the
// same shared weights. On the toy loop below those contributions are computed
// exactly (central finite differences on a d = 8 weight-tied residual net,
// 8 visits): they are ALIGNED (avg pairwise cosine ≈ 0.53), so the summed
// update grows near-linearly with visits — far above the decorrelated
// (random-sign) control. The paper compresses this into the visit-alignment
// coefficient κ_R with 0 ≤ κ_R ≤ R, and the first-order perturbation bound
// ‖ΔF‖ ≤ C·M·κ_R·(β/α)².
import { scaleLinear } from 'd3';
import {
  CAMERA_HOME,
  Camera,
  MathLabel,
  Player,
  STAGE_H,
  STAGE_W,
  Timeline,
  cameraInterp,
  colors,
  ease,
  mulberry32,
} from '../../core';
import type {
  CameraState,
  ChannelRef,
  SceneState,
  TimelineOverrides,
} from '../../core';
import { Axes } from '../../primitives';
import overrides from './overrides.json';

// ---------------------------------------------------------------------------
// Real math, module scope. Per-visit gradients of a tied loop, d = 8, R = 8.
// ---------------------------------------------------------------------------

const D = 8;
const R = 8;
const BETA = 0.4;
const rand = mulberry32(7);

const W: number[][] = Array.from({ length: D }, () =>
  Array.from({ length: D }, () => (rand() * 2 - 1) * 0.7),
);
const X0: number[] = Array.from({ length: D }, () => rand() * 2 - 1);

/** Forward pass with per-visit weight copies; loss = ½‖h_R‖². */
function forward(Ws: number[][][]): number {
  let h = [...X0];
  for (let r = 0; r < R; r++) {
    const f = Ws[r].map((row) => Math.tanh(row.reduce((a, w, j) => a + w * h[j], 0)));
    h = h.map((x, i) => x + BETA * f[i]);
  }
  return 0.5 * h.reduce((a, x) => a + x * x, 0);
}

/** Per-visit gradient contributions g_r = ∂L/∂W(visit r), central differences. */
const GRADS: number[][] = (() => {
  const base: number[][][] = Array.from({ length: R }, () => W);
  const eps = 1e-4;
  const out: number[][] = [];
  for (let r = 0; r < R; r++) {
    const g: number[] = [];
    for (let i = 0; i < D; i++) {
      for (let j = 0; j < D; j++) {
        const Wp = W.map((row) => [...row]);
        Wp[i][j] += eps;
        const Wm = W.map((row) => [...row]);
        Wm[i][j] -= eps;
        g.push(
          (forward(base.map((m, k) => (k === r ? Wp : m))) -
            forward(base.map((m, k) => (k === r ? Wm : m)))) /
            (2 * eps),
        );
      }
    }
    out.push(g);
  }
  return out;
})();

const vnorm = (v: number[]): number => Math.hypot(...v);
const dot = (a: number[], b: number[]): number => a.reduce((s, x, i) => s + x * b[i], 0);

/** Decorrelated control: same magnitudes, seeded random signs per entry. */
const CONTROL: number[][] = (() => {
  const r2 = mulberry32(99);
  return GRADS.map((g) => g.map((x) => (r2() < 0.5 ? -x : x)));
})();

/** ‖Σ_{r≤k} g_r‖ for k = 1..R, real vs control. */
const cumNorms = (gs: number[][]): number[] => {
  const acc = new Array(gs[0].length).fill(0);
  const out: number[] = [];
  for (const g of gs) {
    g.forEach((x, i) => (acc[i] += x));
    out.push(vnorm(acc));
  }
  return out;
};
const SUM_REAL = cumNorms(GRADS); // near-linear growth
const SUM_CTRL = cumNorms(CONTROL); // ~√R growth

/** Average pairwise cosine between per-visit gradients (≈ 0.53 with this seed). */
const AVG_COS: number = (() => {
  let c = 0;
  let n = 0;
  for (let a = 0; a < R; a++)
    for (let b = a + 1; b < R; b++) {
      c += GRADS[a].reduce((s, x, k) => s + x * GRADS[b][k], 0) / (vnorm(GRADS[a]) * vnorm(GRADS[b]));
      n++;
    }
  return c / n;
})();

// ---------------------------------------------------------------------------
// Display-only projections. Each set is drawn in ITS OWN sum plane: e₀ is the
// direction of that set's total, e₁ the first orthogonal residual. So each
// chain ends exactly at (‖Σg‖, 0) — the honest length of the summed update —
// while individual vectors may look shorter than their full d² length.
// ---------------------------------------------------------------------------

function projectSet(G: number[][]): [number, number][] {
  const sum = G[0].map((_, i) => G.reduce((a, g) => a + g[i], 0));
  const n0 = vnorm(sum) || 1;
  const e0 = sum.map((x) => x / n0);
  let e1: number[] = e0.map(() => 0);
  for (const g of G) {
    const d = dot(g, e0);
    const res = g.map((x, i) => x - d * e0[i]);
    const nr = vnorm(res);
    if (nr > 1e-9) {
      e1 = res.map((x) => x / nr);
      break;
    }
  }
  return G.map((g) => [dot(g, e0), dot(g, e1)]);
}
const DISP_REAL = projectSet(GRADS);
const DISP_CTRL = projectSet(CONTROL);

/** Prefix sums (chain joints) of a projected set, from the origin. */
const joints = (vs: [number, number][]): [number, number][] => {
  const out: [number, number][] = [[0, 0]];
  for (const v of vs) {
    const [x, y] = out[out.length - 1];
    out.push([x + v[0], y + v[1]]);
  }
  return out;
};
const JOINTS_REAL = joints(DISP_REAL);
const JOINTS_CTRL = joints(DISP_CTRL);

/** One shared pixel scale for both lanes, from fan vectors and chain joints.
 *  Each lane has LANE_UP px above its origin and LANE_DOWN below (both sets
 *  bow upward in their sum planes), and 430 px of width. */
const LANE_UP = 64;
const LANE_DOWN = 26;
const PX: number = (() => {
  const all = [...DISP_REAL, ...DISP_CTRL, ...JOINTS_REAL, ...JOINTS_CTRL];
  const X = Math.max(...all.map((p) => Math.abs(p[0])));
  const up = Math.max(...all.map((p) => p[1]));
  const down = Math.max(...all.map((p) => -p[1]));
  let s = 24;
  if (X > 0) s = Math.min(s, 430 / X);
  if (up > 0) s = Math.min(s, LANE_UP / up);
  if (down > 0) s = Math.min(s, LANE_DOWN / down);
  return s;
})();

// ---------------------------------------------------------------------------
// Layout.
// ---------------------------------------------------------------------------

// Top-left: the unrolled chain depositing into one shared box.
const CHAIN_X = 100;
const CHAIN_Y = 170;
const CHAIN_STEP = 60;
const CELL_W = 46;
const CELL_H = 40;
const BOX = { x: 265, y: 290, w: 170, h: 70 };

// Right panel: two lanes of per-visit gradient vectors.
const PANEL = { x: 690, y: 190, w: 510, h: 400 };
const LANE_REAL = { x: 740, y: 326 };
const LANE_CTRL = { x: 740, y: 486 };
const RULER_DY = LANE_DOWN + 8;

// Bottom-left plot: ‖Σ g_r‖ vs visits.
const PLOT_X = scaleLinear().domain([0, R]).range([100, 490]);
const PLOT_Y = scaleLinear().domain([0, 22]).range([545, 408]);

// Camera: open tight on the chain (it fills the frame), pull back for the geometry.
const CAM_OPEN: CameraState = { x: 333, y: 250, k: 1.38 };
const CAM_CHAIN: CameraState = { x: 333, y: 250, k: 1.45 };

const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);

interface Scene {
  tl: Timeline;
  cam: ChannelRef<CameraState>;
  titleU: ChannelRef<number>;
  chainU: ChannelRef<number>;
  flowTok: ChannelRef<number>;
  boxU: ChannelRef<number>;
  arrU: ChannelRef<number>;
  arrTok: ChannelRef<number>;
  ctrlU: ChannelRef<number>;
  plotU: ChannelRef<number>;
  curveTok: ChannelRef<number>;
  kappaU: ChannelRef<number>;
  boundU: ChannelRef<number>;
  dimU: ChannelRef<number>;
  closeU: ChannelRef<number>;
}

export function buildScene(): Scene {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAM_OPEN, cameraInterp);
  const titleU = tl.channel('titleU', 0);
  const chainU = tl.channel('chainU', 0);
  const flowTok = tl.channel('flowTok', 0); // backprop deposit 0..R
  const boxU = tl.channel('boxU', 0);
  const arrU = tl.channel('arrU', 0);
  const arrTok = tl.channel('arrTok', 0); // real vectors laid head-to-tail 0..R
  const ctrlU = tl.channel('ctrlU', 0); // control vectors laid head-to-tail 0..1
  const plotU = tl.channel('plotU', 0);
  const curveTok = tl.channel('curveTok', 0);
  const kappaU = tl.channel('kappaU', 0);
  const boundU = tl.channel('boundU', 0);
  const dimU = tl.channel('dimU', 0);
  const closeU = tl.channel('closeU', 0);

  // Beat 1 — one box, many deposits
  tl.caption({
    at: 0.5,
    dur: 6.2,
    text: 'Train a standard network and each layer owns its gradient. Train a loop and something new happens: every visit sends a gradient back to the same shared weights.',
  });
  tl.tween(titleU, 1, { at: 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(cam, CAM_CHAIN, { at: 0.8, dur: 1.4, ease: ease.move });
  tl.tween(chainU, 1, { at: 1.0, dur: 1.2, ease: ease.draw });
  tl.tween(boxU, 1, { at: 2.2, dur: 0.8, ease: ease.enter });
  tl.caption({
    at: 7.1,
    dur: 5.4,
    text: 'The update to the block is the sum of all its visits. Eight visits, eight contributions, one parameter box.',
  });
  tl.tween(flowTok, R, { at: 7.4, dur: 5.0, ease: ease.linear });
  tl.hold(12.7, 0.7);

  // Beat 2 — the geometric question
  tl.caption({
    at: 13.4,
    dur: 5.2,
    text: 'So the key question is geometric. Do those eight contributions point in the same direction, or in random ones?',
  });
  tl.tween(cam, CAMERA_HOME, { at: 13.6, dur: 1.3, ease: ease.move });
  tl.tween(arrU, 1, { at: 14.6, dur: 0.8, ease: ease.enter });
  tl.caption({
    at: 18.8,
    dur: 5.6,
    text: 'If visits were uncorrelated, the contributions would partly cancel, and the summed update would only grow like the square root of the visit count.',
  });
  tl.tween(ctrlU, 1, { at: 19.4, dur: 2.6, ease: ease.move });
  tl.hold(24.6, 0.6);

  // Beat 3 — computed: they align
  tl.caption({
    at: 25.2,
    dur: 6.4,
    text: 'But they are not uncorrelated. On our toy loop, computed exactly, the visits keep an average pairwise cosine around one half. They lean the same way.',
  });
  tl.tween(arrTok, R, { at: 25.6, dur: 4.6, ease: ease.linear });
  tl.caption({
    at: 31.8,
    dur: 6.2,
    text: 'Lay them head to tail and there is barely any cancellation. The shared update ends up nearly double the size of the random-direction baseline.',
  });
  tl.tween(plotU, 1, { at: 32.2, dur: 1.0, ease: ease.draw });
  tl.tween(curveTok, R, { at: 33.2, dur: 4.0, ease: ease.linear });
  tl.hold(38.2, 0.7);

  // Beat 4 — κ_R and the bound
  tl.caption({
    at: 38.9,
    dur: 6.4,
    text: 'The paper compresses this into one number, the visit-alignment coefficient. Zero means perfect cancellation. A value near the loop count means the visits compound.',
  });
  tl.tween(kappaU, 1, { at: 39.6, dur: 0.9, ease: ease.enter });
  tl.caption({
    at: 45.5,
    dur: 6.6,
    text: 'And it controls stability directly. To first order, the shift in the whole network output is bounded by depth, times alignment, times the squared update-to-residual ratio.',
  });
  tl.tween(boundU, 1, { at: 46.4, dur: 0.9, ease: ease.enter });
  tl.caption({
    at: 52.5,
    dur: 6.0,
    text: 'Keep that product order one and training is calm. Let it grow with the loop count and every visit amplifies the last. The fix has to live inside that ratio.',
  });
  tl.tween(dimU, 1, { at: 53.0, dur: 1.2, ease: ease.move });
  tl.tween(closeU, 1, { at: 54.0, dur: 0.9, ease: ease.enter });
  tl.hold(58.7, 1.2);

  return {
    tl,
    cam,
    titleU,
    chainU,
    flowTok,
    boxU,
    arrU,
    arrTok,
    ctrlU,
    plotU,
    curveTok,
    kappaU,
    boundU,
    dimU,
    closeU,
  };
}

const scene = buildScene();
scene.tl.applyOverrides(overrides as TimelineOverrides);
const MOTION = {
  file: 'src/viz/explainers/visit-alignment/overrides.json',
  slug: 'visit-alignment',
};

// ---------------------------------------------------------------------------
// Pure render.
// ---------------------------------------------------------------------------

/** One lane: eight vectors that slide from a common-origin fan (a = 0) into a
 *  head-to-tail chain (a = 1); a ruler from the origin to the final sum. */
function Lane({
  origin,
  vecs,
  joints: js,
  tok,
  color,
  dashed,
}: {
  origin: { x: number; y: number };
  vecs: [number, number][];
  joints: [number, number][];
  tok: number;
  color: string;
  dashed?: boolean;
}) {
  const sx = (x: number) => origin.x + PX * x;
  const sy = (y: number) => origin.y - PX * y;
  const total = js[js.length - 1][0];
  const rulerU = clamp01(tok - (R - 1));
  return (
    <g>
      <circle cx={origin.x} cy={origin.y} r={3} fill={colors.WARM} />
      {vecs.map((v, i) => {
        const a = clamp01(tok - i);
        const x0 = sx(a * js[i][0]);
        const y0 = sy(a * js[i][1]);
        const x1 = sx(a * js[i][0] + v[0]);
        const y1 = sy(a * js[i][1] + v[1]);
        const len = Math.hypot(x1 - x0, y1 - y0) || 1;
        const ux = (x1 - x0) / len;
        const uy = (y1 - y0) / len;
        const hx = x1 - ux * 7;
        const hy = y1 - uy * 7;
        return (
          <g key={i}>
            <line
              x1={x0}
              y1={y0}
              x2={hx}
              y2={hy}
              stroke={color}
              strokeWidth={2.2}
              strokeDasharray={dashed ? '5 4' : undefined}
              opacity={0.9}
            />
            <polygon
              points={`${x1},${y1} ${hx - uy * 4},${hy + ux * 4} ${hx + uy * 4},${hy - ux * 4}`}
              fill={color}
            />
          </g>
        );
      })}
      {/* origin → final sum ruler */}
      <g opacity={rulerU}>
        <line x1={origin.x} y1={origin.y + RULER_DY} x2={sx(total)} y2={origin.y + RULER_DY} stroke={colors.WARM} strokeWidth={1.5} />
        <line x1={origin.x} y1={origin.y + RULER_DY - 6} x2={origin.x} y2={origin.y + RULER_DY + 6} stroke={colors.WARM} strokeWidth={1.5} />
        <line x1={sx(total)} y1={origin.y + RULER_DY - 6} x2={sx(total)} y2={origin.y + RULER_DY + 6} stroke={colors.WARM} strokeWidth={1.5} />
      </g>
    </g>
  );
}

function Frame({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const titleU = s.get(scene.titleU);
  const chainU = s.get(scene.chainU);
  const flowTok = s.get(scene.flowTok);
  const boxU = s.get(scene.boxU);
  const arrU = s.get(scene.arrU);
  const arrTok = s.get(scene.arrTok);
  const ctrlU = s.get(scene.ctrlU);
  const plotU = s.get(scene.plotU);
  const curveTok = s.get(scene.curveTok);
  const kappaU = s.get(scene.kappaU);
  const boundU = s.get(scene.boundU);
  const dimU = s.get(scene.dimU);
  const closeU = s.get(scene.closeU);

  // Dims for the last line, then clears away for the closing panel.
  const mainOp = (1 - 0.85 * dimU) * (1 - closeU);
  const deposits = Math.min(R, flowTok);
  const nDep = Math.floor(deposits);

  // curve points visible up to curveTok
  const kShown = Math.min(R, Math.ceil(curveTok));
  const curve = (vals: number[]) =>
    vals
      .slice(0, kShown)
      .map((v, i) => `${i === 0 ? 'M' : 'L'} ${PLOT_X(i + 1)} ${PLOT_Y(v)}`)
      .join(' ');

  return (
    <>
      <rect width={STAGE_W} height={STAGE_H} fill={colors.BG} />

      <g opacity={mainOp}>
        <Camera {...cam}>
          {/* unrolled chain of visits */}
          <g opacity={chainU}>
            <text x={CHAIN_X} y={145} fill={colors.TEXT} fontSize={20}>
              one block, unrolled: eight visits
            </text>
            {Array.from({ length: R }, (_, r) => {
              const cx = CHAIN_X + r * CHAIN_STEP + CELL_W / 2;
              const lit = clamp01(deposits - r);
              return (
                <g key={r} opacity={clamp01(chainU * R - r)}>
                  {/* deposit line into the shared box */}
                  {deposits > r && (
                    <line
                      x1={cx}
                      y1={CHAIN_Y + CELL_H}
                      x2={BOX.x + BOX.w / 2}
                      y2={BOX.y}
                      stroke={colors.WARM}
                      strokeWidth={1.6}
                      opacity={0.3 + 0.55 * lit}
                    />
                  )}
                  <rect
                    x={CHAIN_X + r * CHAIN_STEP}
                    y={CHAIN_Y}
                    width={CELL_W}
                    height={CELL_H}
                    rx={7}
                    fill={colors.ACCENT}
                    fillOpacity={0.16 + 0.3 * lit}
                    stroke={colors.ACCENT}
                    strokeOpacity={0.6}
                  />
                  <text x={cx} y={CHAIN_Y + 26} textAnchor="middle" fill={colors.TEXT} fontSize={16} fontFamily="monospace">
                    r{r + 1}
                  </text>
                </g>
              );
            })}
          </g>
          {/* the shared parameter box */}
          <g opacity={boxU}>
            <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx={9} fill={colors.PANEL} stroke={colors.WARM} strokeWidth={2.4} />
            <text x={BOX.x + BOX.w / 2} y={BOX.y + 28} textAnchor="middle" fill={colors.TEXT} fontSize={18} fontFamily="monospace">
              shared W
            </text>
            <text x={BOX.x + BOX.w / 2} y={BOX.y + 54} textAnchor="middle" fill={colors.WARM} fontSize={18}>
              {nDep >= 1 ? `Σ of ${nDep} visit${nDep === 1 ? '' : 's'}` : 'one copy'}
            </text>
          </g>
        </Camera>
      </g>

      {/* screen-fixed title */}
      <g opacity={titleU * mainOp}>
        <text x={40} y={54} fill={colors.TEXT} fontSize={24} fontWeight={600}>
          Gradients that compound
        </text>
        <text x={40} y={80} fill={colors.MUTED} fontSize={15} fontFamily="monospace">
          g = Σᵣ gᵣ · computed at d=8, R=8
        </text>
      </g>

      {/* right: per-visit gradients, fan → head-to-tail, real vs control */}
      <g opacity={arrU * mainOp}>
        <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={12} fill={colors.PANEL} opacity={0.5} stroke={colors.GRID} />
        <text x={710} y={220} fill={colors.TEXT} fontSize={18}>
          Per-visit gradients (computed)
        </text>
        <text x={710} y={250} fill={colors.POSITIVE} fontSize={18}>
          the real visits
        </text>
        <Lane origin={LANE_REAL} vecs={DISP_REAL} joints={JOINTS_REAL} tok={arrTok} color={colors.POSITIVE} />
        <text x={710} y={384} fill={colors.POSITIVE} fontSize={18} opacity={clamp01(arrTok - (R - 1))}>
          ‖Σ g‖ = {SUM_REAL[R - 1].toFixed(1)} · avg pairwise cosine {AVG_COS.toFixed(2)}
        </text>
        <text x={710} y={414} fill={colors.MUTED} fontSize={18}>
          control: same sizes, random signs
        </text>
        <Lane origin={LANE_CTRL} vecs={DISP_CTRL} joints={JOINTS_CTRL} tok={ctrlU * R} color={colors.MUTED} dashed />
        <text x={710} y={544} fill={colors.MUTED} fontSize={18} opacity={clamp01(ctrlU * R - (R - 1))}>
          ‖Σ g‖ = {SUM_CTRL[R - 1].toFixed(1)} · mostly cancels
        </text>
        <text x={710} y={576} fill={colors.MUTED} fontSize={15}>
          each lane drawn in its own sum plane · same scale
        </text>
      </g>

      {/* bottom-left plot: growth of the summed update */}
      <g opacity={plotU * mainOp}>
        <text x={100} y={392} fill={colors.TEXT} fontSize={18}>
          Summed update (computed)
        </text>
        <Axes x={PLOT_X} y={PLOT_Y} reveal={plotU} xTicks={4} yTicks={2} fontSize={14} />
        <text x={295} y={592} textAnchor="middle" fill={colors.MUTED} fontSize={16}>
          visits summed
        </text>
        <path d={curve(SUM_CTRL)} fill="none" stroke={colors.MUTED} strokeWidth={2} strokeDasharray="5 4" />
        <path d={curve(SUM_REAL)} fill="none" stroke={colors.POSITIVE} strokeWidth={2.6} />
        <g opacity={clamp01(curveTok - (R - 1))}>
          <text x={510} y={PLOT_Y(SUM_REAL[R - 1]) + 5} fill={colors.POSITIVE} fontSize={18}>
            aligned: {SUM_REAL[R - 1].toFixed(1)}
          </text>
          <text x={510} y={PLOT_Y(SUM_CTRL[R - 1]) + 5} fill={colors.MUTED} fontSize={18}>
            decorrelated: {SUM_CTRL[R - 1].toFixed(1)}
          </text>
        </g>
      </g>

      {/* κ_R and the bound, each beside what its symbols mean */}
      <g opacity={kappaU * mainOp}>
        <MathLabel tex="0 \le \kappa_R \le R" x={706} y={98} fontSize={22} color={colors.WARM} anchor="start" boxWidth={260} />
        <text x={992} y={93} fill={colors.TEXT} fontSize={15}>
          κ: how well the visits align
        </text>
        <text x={992} y={114} fill={colors.MUTED} fontSize={15}>
          0 = they cancel, R = they compound
        </text>
      </g>
      <g opacity={boundU * mainOp}>
        <MathLabel
          tex="\|\Delta F\| \le C\, M\, \kappa_R \left(\tfrac{\beta}{\alpha}\right)^{2}"
          x={706}
          y={154}
          fontSize={22}
          color={colors.SECONDARY}
          anchor="start"
          boxWidth={300}
        />
        <text x={992} y={149} fill={colors.TEXT} fontSize={15}>
          ΔF: how far the output can move
        </text>
        <text x={992} y={170} fill={colors.MUTED} fontSize={15}>
          M: depth · β/α: update to residual
        </text>
      </g>

      {/* closing panel on an opaque backing */}
      {closeU > 0 && (
        <>
          <rect x={240} y={230} width={800} height={190} rx={14} fill={colors.BG} opacity={clamp01(3 * closeU)} />
          <g opacity={closeU}>
            <rect x={240} y={230} width={800} height={190} rx={14} fill={colors.PANEL} stroke={colors.GRID} />
            <text x={640} y={292} textAnchor="middle" fill={colors.TEXT} fontSize={25} fontWeight={600}>
              Aligned visits compound.
            </text>
            <MathLabel
              tex="M\,\kappa_R\,(\beta/\alpha)^2 = O(1)"
              x={640}
              y={340}
              fontSize={24}
              color={colors.SECONDARY}
              opacity={1}
              anchor="middle"
            />
            <text x={640} y={392} textAnchor="middle" fill={colors.MUTED} fontSize={16}>
              Stability means keeping this product order one — the fix lives in β/α.
            </text>
          </g>
        </>
      )}
    </>
  );
}

export function VisitAlignment() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop motion={MOTION}>
        {(s) => <Frame s={s} />}
      </Player>
    </div>
  );
}

export { Frame as Render };
export const vizScene = () => scene;
