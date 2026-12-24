// arXiv:2607.13491 — "DeepLoop: Depth Scaling for Looped Transformers"
// (Li, Zhang, Guo, Gu, Wang, July 2026). Chapter 1: what a looped transformer
// is. A compact stack of M physical blocks is applied for R rounds, so the
// unrolled depth is N = M * R — depth without new parameters. The hidden-state
// trajectory on the right is genuinely computed: a weight-tied residual block
// h <- h + 0.5 * tanh(W h) applied eight times at d = 6, seeded.
import { interpolateRainbow } from 'd3';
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
import overrides from './overrides.json';

// ---------------------------------------------------------------------------
// Real math, module scope: a tiny weight-tied residual block, visited 8 times.
// ---------------------------------------------------------------------------

const D = 6;
const VISITS = 8;
const rand = mulberry32(11);

const W: number[][] = Array.from({ length: D }, () =>
  Array.from({ length: D }, () => (rand() * 2 - 1) * 0.9),
);
const H0: number[] = Array.from({ length: D }, () => rand() * 2 - 1);

/** Hidden-state snapshots h_0..h_8 under h <- h + 0.5 tanh(W h). */
const TRAJ: number[][] = (() => {
  const out: number[][] = [[...H0]];
  let h = [...H0];
  for (let r = 0; r < VISITS; r++) {
    const f = W.map((row) => Math.tanh(row.reduce((a, w, j) => a + w * h[j], 0)));
    h = h.map((x, i) => x + 0.5 * f[i]);
    out.push([...h]);
  }
  return out;
})();
// 2-D projection of the trajectory (coords 0 and 1) for the on-screen path.
// With this seed the state moves every visit — the loop is doing real work.

// ---------------------------------------------------------------------------
// Stage layout.
// ---------------------------------------------------------------------------

// Left: the standard 12-layer tower. Every layer its own hue — no repeats.
const TOWER_X = 100;
const TOWER_W = 150;
const N_LAYERS = 12;
const ROW_H = 22;
const ROW_STEP = 28;
const rowY = (i: number): number => 510 - ROW_STEP * (i + 1); // row 0 at the bottom
const ROW_TOP = rowY(N_LAYERS - 1); // 174
const ROW_BOT = rowY(0) + ROW_H; // 504
const LAYER_COLORS: string[] = Array.from({ length: N_LAYERS }, (_, i) =>
  interpolateRainbow(i / N_LAYERS),
);
const BRACKET_X = 270;

// Middle: the compact looped stack (M = 3 physical blocks).
const LOOP_X = 480;
const LOOP_W = 230;
const M_BLOCKS = 3;
const BLOCK_H = 56;
const blockY = (m: number): number => 402 - 90 * m; // m = 0 at the bottom
const BLOCK_COLORS = [colors.ACCENT, colors.SECONDARY, colors.POSITIVE];
const LANE_X = 680; // the packet's lane, right of the block labels
const LOOP_BOTTOM = 430; // block 1 centre
const LOOP_TOP_EXIT = 220; // just above block 3

// Bottom-middle: the unrolled tape of visited blocks.
const TAPE_X = 450;
const TAPE_Y = 520;
const TAPE_CELL = 24;
const TAPE_STEP = 30;

// Right: the computed trajectory panel.
const TRAJ_PANEL = { x: 850, y: 190, w: 350, h: 350 };
const TRAJ_PLOT = { x0: 880, x1: 1170, y0: 260, y1: 460 };
/** Display-only: coords 0/1 of TRAJ under one isotropic scale, centred in the plot box. */
const TRAJ_PTS: [number, number][] = (() => {
  const xs = TRAJ.map((h) => h[0]);
  const ys = TRAJ.map((h) => h[1]);
  const mnx = Math.min(...xs);
  const mxx = Math.max(...xs);
  const mny = Math.min(...ys);
  const mxy = Math.max(...ys);
  const dx = mxx - mnx || 1;
  const dy = mxy - mny || 1;
  const a = Math.min((TRAJ_PLOT.x1 - TRAJ_PLOT.x0) / dx, (TRAJ_PLOT.y1 - TRAJ_PLOT.y0) / dy);
  const cx = (TRAJ_PLOT.x0 + TRAJ_PLOT.x1) / 2;
  const cy = (TRAJ_PLOT.y0 + TRAJ_PLOT.y1) / 2;
  return TRAJ.map((h) => [cx + a * (h[0] - (mnx + mxx) / 2), cy - a * (h[1] - (mny + mxy) / 2)]);
})();

// Camera: open tight on the tower, pull back to the whole stage for the loop.
const CAM_OPEN: CameraState = { x: 262, y: 340, k: 1.22 };
const CAM_TOWER: CameraState = { x: 262, y: 340, k: 1.3 };

const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;

/** Packet position for unrolled visit index q in [0, 12]: up the lane through
 *  the three blocks, then back down the dashed return route. Pure. */
function loopPacket(q: number): [number, number] {
  const u = q >= 12 ? 3 : q - 3 * Math.floor(q / 3);
  if (u <= 1) return [LANE_X, lerp(LOOP_BOTTOM, 340, u)];
  if (u <= 2) return [LANE_X, lerp(340, 250, u - 1)];
  if (u <= 2.25) return [LANE_X, lerp(250, LOOP_TOP_EXIT, (u - 2) / 0.25)];
  const v = (u - 2.25) / 0.75;
  const w = 1 - v;
  // cubic Bézier (680,220) → (850,220) → (850,430) → (680,430)
  const x = w * w * w * 680 + 3 * w * w * v * 850 + 3 * w * v * v * 850 + v * v * v * 680;
  const y = w * w * w * 220 + 3 * w * w * v * 220 + 3 * w * v * v * 430 + v * v * v * 430;
  return [x, y];
}

// ---------------------------------------------------------------------------
// Timeline — captions are the narration script.
// ---------------------------------------------------------------------------

interface Scene {
  tl: Timeline;
  cam: ChannelRef<CameraState>;
  titleU: ChannelRef<number>;
  towerU: ChannelRef<number>;
  towerTok: ChannelRef<number>;
  paramU: ChannelRef<number>;
  loopU: ChannelRef<number>;
  loopTok: ChannelRef<number>;
  tapeU: ChannelRef<number>;
  archU: ChannelRef<number>;
  trajU: ChannelRef<number>;
  trajTok: ChannelRef<number>;
  nEqU: ChannelRef<number>;
  dimU: ChannelRef<number>;
  closeU: ChannelRef<number>;
}

export function buildScene(): Scene {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAM_OPEN, cameraInterp);
  const titleU = tl.channel('titleU', 1); // composed from frame 0
  const towerU = tl.channel('towerU', 1); // composed from frame 0
  const towerTok = tl.channel('towerTok', 0);
  const paramU = tl.channel('paramU', 0);
  const loopU = tl.channel('loopU', 0);
  const loopTok = tl.channel('loopTok', 0); // unrolled visit index 0..12
  const tapeU = tl.channel('tapeU', 0);
  const archU = tl.channel('archU', 1); // tower + loop + tape emphasis
  const trajU = tl.channel('trajU', 0);
  const trajTok = tl.channel('trajTok', 0);
  const nEqU = tl.channel('nEqU', 0);
  const dimU = tl.channel('dimU', 0);
  const closeU = tl.channel('closeU', 0);

  // Beat 1 — depth, paid for in parameters
  tl.caption({
    at: 0.5,
    dur: 6.0,
    text: 'A transformer gets its power from depth. Token representations flow up a residual stream, and every layer adds its own small refinement.',
  });
  tl.tween(cam, CAM_TOWER, { at: 1.0, dur: 1.4, ease: ease.move });
  tl.tween(towerTok, 1, { at: 2.0, dur: 3.6, ease: ease.linear });
  tl.caption({
    at: 7.0,
    dur: 5.2,
    text: 'But every one of those layers is its own set of weights. Twelve layers means twelve blocks of parameters. Depth is paid for in memory.',
  });
  tl.tween(paramU, 1, { at: 7.6, dur: 0.9, ease: ease.enter });
  tl.hold(12.2, 0.7);

  // Beat 2 — the looped alternative
  tl.caption({
    at: 12.9,
    dur: 5.6,
    text: 'A looped transformer makes a thrifty bet. Keep only a compact stack of blocks, and run the signal through that same stack again and again.',
  });
  tl.tween(cam, CAMERA_HOME, { at: 13.2, dur: 1.4, ease: ease.move });
  tl.tween(loopU, 1, { at: 13.8, dur: 1.0, ease: ease.draw });
  tl.caption({
    at: 18.7,
    dur: 6.2,
    text: 'Three physical blocks, visited four times. The computation is twelve layers deep, but it owns only a quarter of the parameters.',
  });
  tl.tween(tapeU, 1, { at: 19.0, dur: 0.7, ease: ease.enter });
  tl.tween(loopTok, 12, { at: 19.4, dur: 6.6, ease: ease.linear });
  tl.caption({
    at: 25.1,
    dur: 5.6,
    text: 'Unroll it in time and it looks like an ordinary deep network, except the same colors keep coming back. The same weights, visited again and again.',
  });
  tl.tween(nEqU, 1, { at: 26.4, dur: 0.8, ease: ease.enter });
  tl.hold(30.9, 0.6);

  // Beat 3 — the loop does real work (computed)
  tl.caption({
    at: 31.5,
    dur: 5.8,
    text: 'And the loop genuinely computes. Here is a tiny weight-tied block applied eight times: the hidden state keeps moving, each visit refining the last one.',
  });
  tl.tween(archU, 0.25, { at: 32.6, dur: 1.0, ease: ease.move });
  tl.tween(trajU, 1, { at: 32.6, dur: 1.0, ease: ease.draw });
  tl.tween(trajTok, VISITS, { at: 33.6, dur: 4.4, ease: ease.linear });
  tl.caption({
    at: 37.7,
    dur: 5.4,
    text: 'The depth the signal experiences is the unrolled depth. This paper calls it N: physical blocks times the number of loops.',
  });
  tl.tween(archU, 1, { at: 37.9, dur: 1.0, ease: ease.move });
  tl.hold(43.3, 0.7);

  // Beat 4 — the question of the book
  tl.caption({
    at: 44.0,
    dur: 5.8,
    text: 'That one change, revisiting parameters, quietly breaks the rules deep networks are trained by. Gradients stop behaving like they do in a standard stack.',
  });
  tl.tween(dimU, 1, { at: 44.4, dur: 1.2, ease: ease.move });
  tl.tween(closeU, 1, { at: 45.4, dur: 0.9, ease: ease.enter });
  tl.caption({
    at: 50.4,
    dur: 5.2,
    text: 'This book is about exactly what breaks when depth loops back on itself, and the one line fix that repairs it.',
  });
  tl.hold(55.8, 1.2);

  return {
    tl,
    cam,
    titleU,
    towerU,
    towerTok,
    paramU,
    loopU,
    loopTok,
    tapeU,
    archU,
    trajU,
    trajTok,
    nEqU,
    dimU,
    closeU,
  };
}

const scene = buildScene();
scene.tl.applyOverrides(overrides as TimelineOverrides);
const MOTION = {
  file: 'src/viz/explainers/looped-transformer/overrides.json',
  slug: 'looped-transformer',
};

// ---------------------------------------------------------------------------
// Pure render.
// ---------------------------------------------------------------------------

function Frame({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const titleU = s.get(scene.titleU);
  const towerU = s.get(scene.towerU);
  const towerTok = s.get(scene.towerTok);
  const paramU = s.get(scene.paramU);
  const loopU = s.get(scene.loopU);
  const loopTok = s.get(scene.loopTok);
  const tapeU = s.get(scene.tapeU);
  const archU = s.get(scene.archU);
  const trajU = s.get(scene.trajU);
  const trajTok = s.get(scene.trajTok);
  const nEqU = s.get(scene.nEqU);
  const dimU = s.get(scene.dimU);
  const closeU = s.get(scene.closeU);

  // Dims for the last line, then clears away for the closing panel.
  const mainOp = (1 - 0.85 * dimU) * (1 - closeU);

  // the looped stack: which block is being visited now, and how many rounds are done
  const q = Math.max(0, Math.min(12, loopTok));
  const activeBlock = q < 12 ? Math.floor(q) % M_BLOCKS : -1;
  const roundsDone = Math.min(4, Math.floor(q / 3));
  const [pkX, pkY] = loopPacket(q);

  const trajN = Math.max(0, Math.min(VISITS, trajTok));
  const trajK = Math.floor(trajN);

  return (
    <>
      <rect width={STAGE_W} height={STAGE_H} fill={colors.BG} />

      <g opacity={mainOp}>
        <Camera {...cam}>
          <g opacity={archU}>
            {/* left: the standard tower — twelve layers, twelve different hues */}
            <g opacity={towerU}>
              <text x={TOWER_X} y={145} fill={colors.TEXT} fontSize={20}>
                standard transformer
              </text>
              {LAYER_COLORS.map((c, i) => (
                <rect
                  key={i}
                  x={TOWER_X}
                  y={rowY(i)}
                  width={TOWER_W}
                  height={ROW_H}
                  rx={5}
                  fill={c}
                  fillOpacity={0.3}
                  stroke={c}
                  strokeOpacity={0.75}
                  strokeWidth={1.5}
                />
              ))}
              {/* the rising token — rests at the base from frame 0 */}
              <circle
                cx={TOWER_X + TOWER_W / 2}
                cy={lerp(rowY(0) + ROW_H / 2, rowY(N_LAYERS - 1) + ROW_H / 2, towerTok)}
                r={7}
                fill={colors.WARM}
              />
              {/* the parameter bracket: one block of weights per layer */}
              <g opacity={paramU}>
                <path
                  d={`M ${BRACKET_X + 6} ${ROW_TOP} H ${BRACKET_X} V ${ROW_BOT} H ${BRACKET_X + 6}`}
                  fill="none"
                  stroke={colors.WARM}
                  strokeWidth={2}
                />
                <text x={BRACKET_X + 16} y={345} fill={colors.WARM} fontSize={18}>
                  12 blocks of weights
                </text>
              </g>
            </g>

            {/* middle: the looped compact stack */}
            <g opacity={loopU}>
              <text x={LOOP_X} y={170} fill={colors.TEXT} fontSize={20}>
                looped transformer
              </text>
              <text x={LOOP_X} y={198} fill={colors.MUTED} fontSize={18}>
                M = 3 blocks
              </text>
              {/* upward spine behind the blocks */}
              <line
                x1={LANE_X}
                y1={LOOP_BOTTOM}
                x2={LANE_X}
                y2={LOOP_TOP_EXIT}
                stroke={colors.WARM}
                strokeWidth={2}
                opacity={0.45 * clamp01(loopU * 4 - 3)}
              />
              {Array.from({ length: M_BLOCKS }, (_, m) => (
                <g key={m} opacity={clamp01(loopU * 4 - m)}>
                  <rect
                    x={LOOP_X}
                    y={blockY(m)}
                    width={LOOP_W}
                    height={BLOCK_H}
                    rx={8}
                    fill={BLOCK_COLORS[m]}
                    fillOpacity={activeBlock === m ? 0.5 : 0.2}
                    stroke={BLOCK_COLORS[m]}
                    strokeOpacity={0.85}
                    strokeWidth={2}
                  />
                  <text x={LOOP_X + 16} y={blockY(m) + 34} fill={colors.TEXT} fontSize={18}>
                    block {m + 1} · φ{['₁', '₂', '₃'][m]}
                  </text>
                </g>
              ))}
              {/* dashed return route, arrowhead back into block 1 */}
              <g opacity={clamp01(loopU * 4 - 3)}>
                <path
                  d={`M ${LANE_X} ${LOOP_TOP_EXIT} C 850 220, 850 430, ${LANE_X} ${LOOP_BOTTOM}`}
                  fill="none"
                  stroke={colors.WARM}
                  strokeWidth={2.2}
                  strokeDasharray="7 5"
                />
                <polygon
                  points={`${LANE_X},${LOOP_BOTTOM} ${LANE_X + 13},${LOOP_BOTTOM - 6} ${LANE_X + 13},${LOOP_BOTTOM + 6}`}
                  fill={colors.WARM}
                />
                <text x={704} y={204} fill={colors.WARM} fontSize={18}>
                  R = 4 loops
                </text>
              </g>
              {/* visiting packet — pure in q; rests at the bottom before and after */}
              <circle cx={pkX} cy={pkY} r={7} fill={colors.WARM} opacity={clamp01(loopU * 4 - 3)} />
              {/* round counter */}
              <text x={LOOP_X} y={490} fill={colors.MUTED} fontSize={18}>
                rounds finished: {roundsDone} of 4
              </text>
            </g>

            {/* unrolled tape: the same three colours keep coming back */}
            <g opacity={tapeU}>
              {Array.from({ length: 12 }, (_, i) => (
                <rect
                  key={i}
                  x={TAPE_X + i * TAPE_STEP}
                  y={TAPE_Y}
                  width={TAPE_CELL}
                  height={TAPE_CELL}
                  rx={5}
                  fill={BLOCK_COLORS[i % M_BLOCKS]}
                  fillOpacity={0.12 + 0.73 * clamp01(q - i)}
                  stroke={BLOCK_COLORS[i % M_BLOCKS]}
                  strokeOpacity={0.35 + 0.5 * clamp01(q - i)}
                  strokeWidth={1.5}
                />
              ))}
              <text x={TAPE_X} y={574} fill={colors.MUTED} fontSize={18}>
                12 visits, 3 blocks of weights: ¼ of the parameters
              </text>
            </g>
          </g>
        </Camera>
      </g>

      {/* screen-fixed: title + arXiv id */}
      <g opacity={titleU * mainOp}>
        <text x={40} y={54} fill={colors.TEXT} fontSize={24} fontWeight={600}>
          Around the block
        </text>
        <text x={40} y={80} fill={colors.MUTED} fontSize={15} fontFamily="monospace">
          arXiv:2607.13491
        </text>
      </g>

      <MathLabel
        tex="N = M \cdot R = 3 \times 4 = 12"
        x={980}
        y={145}
        fontSize={24}
        color={colors.WARM}
        opacity={nEqU * mainOp}
      />

      {/* right: computed trajectory of the tied block */}
      <g opacity={trajU * mainOp}>
        <rect
          x={TRAJ_PANEL.x}
          y={TRAJ_PANEL.y}
          width={TRAJ_PANEL.w}
          height={TRAJ_PANEL.h}
          rx={12}
          fill={colors.PANEL}
          opacity={0.5}
          stroke={colors.GRID}
        />
        <text x={870} y={220} fill={colors.TEXT} fontSize={18}>
          One tied block, eight visits
        </text>
        {TRAJ_PTS.map((p, i) => {
          if (i === 0) return null;
          const u = clamp01(trajN - i + 1);
          if (u <= 0) return null;
          const [x0, y0] = TRAJ_PTS[i - 1];
          return (
            <line
              key={`s${i}`}
              x1={x0}
              y1={y0}
              x2={lerp(x0, p[0], u)}
              y2={lerp(y0, p[1], u)}
              stroke={colors.ACCENT}
              strokeWidth={2}
              opacity={0.7}
            />
          );
        })}
        {TRAJ_PTS.map((p, i) => {
          const u = i === 0 ? 1 : clamp01(trajN - i + 1);
          if (u <= 0) return null;
          const current = i === trajK && i > 0;
          return (
            <g key={`p${i}`} opacity={u}>
              {current && <circle cx={p[0]} cy={p[1]} r={10} fill="none" stroke={colors.WARM} strokeWidth={1.5} />}
              <circle cx={p[0]} cy={p[1]} r={i === 0 ? 6 : 4.5} fill={i === 0 ? colors.WARM : colors.ACCENT} />
            </g>
          );
        })}
        <text x={870} y={490} fill={colors.TEXT} fontSize={18}>
          {trajK === 0 ? 'start: h₀' : `h₀ → visit ${trajK} of ${VISITS}`}
        </text>
        <text x={870} y={518} fill={colors.MUTED} fontSize={15}>
          computed · h ← h + ½·tanh(W h) · d = 6 · 2-D
        </text>
      </g>

      {/* closing panel on an opaque backing */}
      {closeU > 0 && (
        <>
          <rect x={240} y={230} width={800} height={190} rx={14} fill={colors.BG} opacity={clamp01(3 * closeU)} />
          <g opacity={closeU}>
            <rect x={240} y={230} width={800} height={190} rx={14} fill={colors.PANEL} stroke={colors.GRID} />
            <text x={640} y={296} textAnchor="middle" fill={colors.TEXT} fontSize={26} fontWeight={600}>
              Depth without new parameters.
            </text>
            <text x={640} y={336} textAnchor="middle" fill={colors.MUTED} fontSize={17}>
              But when the same weights are visited again and again,
            </text>
            <text x={640} y={360} textAnchor="middle" fill={colors.MUTED} fontSize={17}>
              training stops following the standard rules.
            </text>
            <text x={640} y={398} textAnchor="middle" fill={colors.SECONDARY} fontSize={14} fontFamily="monospace">
              DeepLoop · arXiv:2607.13491
            </text>
          </g>
        </>
      )}
    </>
  );
}

export function LoopedTransformer() {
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
