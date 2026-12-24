// arXiv:2607.13491 — DeepLoop, chapter 5: depth as compute, revisited.
// Looping is a run-time dial: parameters stay fixed while unrolled depth
// grows. The refinement curve is genuinely computed: a single tied update
// x <- x - 0.3 (x² - 2) hunting the square root of two, error per visit on a
// log axis, from 0.586 down to ~2.7e-8 after eight visits. Bridges (without
// re-teaching) to test-time compute and to fixed-state recurrent models.
import { scaleLinear, scaleLog } from 'd3';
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
} from '../../core';
import type {
  CameraState,
  ChannelRef,
  SceneState,
  TimelineOverrides,
} from '../../core';
import overrides from './overrides.json';

// ---------------------------------------------------------------------------
// Real math, module scope: a tied block as a fixed-point solver.
// ---------------------------------------------------------------------------

const VISITS = 8;
/** |x_r − √2| for x <- x − 0.3(x² − 2), x_0 = 2. Computed. */
const ERRS: number[] = (() => {
  let x = 2.0;
  const out = [Math.abs(x - Math.SQRT2)];
  for (let r = 0; r < VISITS; r++) {
    x = x - 0.3 * (x * x - 2);
    out.push(Math.abs(x - Math.SQRT2));
  }
  return out;
})();
// ERRS[0] ≈ 0.586, ERRS[8] ≈ 2.7e-8.

const XPOS: number[] = (() => {
  let x = 2.0;
  const out = [x];
  for (let r = 0; r < VISITS; r++) {
    x = x - 0.3 * (x * x - 2);
    out.push(x);
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Layout.
// ---------------------------------------------------------------------------

// Left: the dial — stored blocks stay one unit; block applications grow R units.
const DIAL_X = 110;
const TRACK = { x0: 260, x1: 550, y: 198 };
const UNIT = 30; // one stack of M blocks, stored or applied
const BAR_X = 300;

// Right: the solver. Number line above, log-error plot below.
const NL_X = scaleLinear().domain([1.2, 2.1]).range([720, 1170]);
const NL_Y = 245;
const ERR_X = scaleLinear().domain([0, VISITS]).range([720, 1170]);
const ERR_Y = scaleLog().domain([1e-8, 1]).range([535, 335]);
const ERR_YTICKS: { v: number; label: string }[] = [
  { v: 1, label: '10⁰' },
  { v: 1e-2, label: '10⁻²' },
  { v: 1e-4, label: '10⁻⁴' },
  { v: 1e-6, label: '10⁻⁶' },
  { v: 1e-8, label: '10⁻⁸' },
];
const RESULT_BOX = { x: 940, y: 340, w: 240, h: 48 };

// Camera: open tight on the dial, pull back when the solver arrives.
const CAM_OPEN: CameraState = { x: 335, y: 262, k: 1.42 };
const CAM_DIAL: CameraState = { x: 335, y: 262, k: 1.5 };

const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);

interface Scene {
  tl: Timeline;
  cam: ChannelRef<CameraState>;
  titleU: ChannelRef<number>;
  dialU: ChannelRef<number>;
  rDial: ChannelRef<number>;
  solveU: ChannelRef<number>;
  solveTok: ChannelRef<number>;
  bridgeT: ChannelRef<number>;
  bridgeS: ChannelRef<number>;
  midU: ChannelRef<number>;
  dimU: ChannelRef<number>;
  closeU: ChannelRef<number>;
}

export function buildScene(): Scene {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAM_OPEN, cameraInterp);
  const titleU = tl.channel('titleU', 0);
  const dialU = tl.channel('dialU', 0);
  const rDial = tl.channel('rDial', 1); // loop-count dial 1..8
  const solveU = tl.channel('solveU', 0);
  const solveTok = tl.channel('solveTok', 0); // solver visits 0..8
  const bridgeT = tl.channel('bridgeT', 0); // test-time bridge chip
  const bridgeS = tl.channel('bridgeS', 0); // fixed-state bridge chip
  const midU = tl.channel('midU', 0); // "sits between" line
  const dimU = tl.channel('dimU', 0);
  const closeU = tl.channel('closeU', 0);

  // Beat 1 — the dial
  tl.caption({
    at: 0.5,
    dur: 5.6,
    text: 'Step back, and the loop is really a dial. The parameters stay fixed. You choose at run time how deep the computation goes.',
  });
  tl.tween(titleU, 1, { at: 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(cam, CAM_DIAL, { at: 0.8, dur: 1.4, ease: ease.move });
  tl.tween(dialU, 1, { at: 1.0, dur: 1.0, ease: ease.draw });
  tl.tween(rDial, 8, { at: 2.4, dur: 3.4, ease: ease.move });
  tl.hold(6.1, 0.6);

  // Beat 2 — iteration buys precision (computed)
  tl.caption({
    at: 6.7,
    dur: 6.4,
    text: 'And iteration genuinely buys precision. Here a single tied update hunts the square root of two. Watch the error on a logarithmic axis as the visits tick by.',
  });
  tl.tween(cam, CAMERA_HOME, { at: 6.9, dur: 1.4, ease: ease.move });
  tl.tween(solveU, 1, { at: 7.9, dur: 1.1, ease: ease.draw });
  tl.tween(solveTok, VISITS, { at: 9.4, dur: 5.6, ease: ease.linear });
  tl.caption({
    at: 13.5,
    dur: 5.8,
    text: 'Every visit runs the same rule, and the error collapses from around point six to a few parts in a hundred million after eight visits. Depth did that — not new weights.',
  });
  tl.hold(19.5, 0.7);

  // Beat 3 — the two bridges
  tl.caption({
    at: 20.2,
    dur: 5.8,
    text: 'That is the same trade the reasoning models make: spend more compute at test time to earn more accuracy, without touching a single weight.',
  });
  tl.tween(bridgeT, 1, { at: 20.8, dur: 0.8, ease: ease.enter });
  tl.caption({
    at: 26.4,
    dur: 5.6,
    text: 'Recurrent state machines make the mirror-image trade: a fixed-size state, updated in place by the same rule, carrying the whole history.',
  });
  tl.tween(bridgeS, 1, { at: 27.0, dur: 0.8, ease: ease.enter });
  tl.caption({
    at: 32.4,
    dur: 6.0,
    text: 'Looped transformers sit between the two: attention keeps its exact memory, recurrence lends its parameter thrift — but only if training survives the revisits.',
  });
  tl.tween(midU, 1, { at: 33.2, dur: 0.9, ease: ease.enter });
  tl.hold(38.6, 0.7);

  // Beat 4 — close
  tl.caption({
    at: 39.3,
    dur: 6.0,
    text: 'That is what Deep Loop supplies. Count depth as visits, anchor the residual by the square root of the unrolled depth, and the dial turns safely.',
  });
  tl.tween(dimU, 1, { at: 39.7, dur: 1.2, ease: ease.move });
  tl.tween(closeU, 1, { at: 40.7, dur: 0.9, ease: ease.enter });
  tl.caption({
    at: 45.7,
    dur: 5.4,
    text: 'Depth is not how many weights you own. It is how many times the signal gets transformed.',
  });
  tl.hold(51.3, 1.2);

  return { tl, cam, titleU, dialU, rDial, solveU, solveTok, bridgeT, bridgeS, midU, dimU, closeU };
}

const scene = buildScene();
scene.tl.applyOverrides(overrides as TimelineOverrides);
const MOTION = {
  file: 'src/viz/explainers/loop-as-compute/overrides.json',
  slug: 'loop-as-compute',
};

// ---------------------------------------------------------------------------
// Pure render.
// ---------------------------------------------------------------------------

function Frame({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const titleU = s.get(scene.titleU);
  const dialU = s.get(scene.dialU);
  const rDial = s.get(scene.rDial);
  const solveU = s.get(scene.solveU);
  const solveTok = s.get(scene.solveTok);
  const bridgeT = s.get(scene.bridgeT);
  const bridgeS = s.get(scene.bridgeS);
  const midU = s.get(scene.midU);
  const dimU = s.get(scene.dimU);
  const closeU = s.get(scene.closeU);

  // Dims for the last line, then clears away for the closing panel.
  const mainOp = (1 - 0.85 * dimU) * (1 - closeU);
  const R = Math.round(rDial);
  const kShown = Math.max(0, Math.min(VISITS, solveTok));
  const knobX = TRACK.x0 + ((TRACK.x1 - TRACK.x0) * (rDial - 1)) / 7;
  const errPath = ERRS.slice(0, Math.max(1, Math.ceil(kShown) + 1))
    .map((e, i) => `${i === 0 ? 'M' : 'L'} ${ERR_X(i)} ${ERR_Y(Math.max(1e-8, e))}`)
    .join(' ');
  const resultU = clamp01(solveTok - (VISITS - 1));

  return (
    <>
      <rect width={STAGE_W} height={STAGE_H} fill={colors.BG} />

      <g opacity={mainOp}>
        <Camera {...cam}>
          {/* the dial: stored blocks fixed, block applications grow */}
          <g opacity={dialU}>
            <text x={DIAL_X} y={160} fill={colors.TEXT} fontSize={20}>
              The run-time dial
            </text>
            <text x={DIAL_X} y={205} fill={colors.MUTED} fontSize={18}>
              loops R = {R}
            </text>
            <rect x={TRACK.x0} y={TRACK.y - 5} width={TRACK.x1 - TRACK.x0} height={10} rx={5} fill={colors.GRID} />
            <circle cx={knobX} cy={TRACK.y} r={10} fill={colors.WARM} />
            {/* stored blocks: one stack, always */}
            <text x={DIAL_X} y={255} fill={colors.MUTED} fontSize={18}>
              stored blocks
            </text>
            <rect x={BAR_X} y={240} width={UNIT} height={20} rx={4} fill={colors.ACCENT} opacity={0.8} />
            <text x={BAR_X + UNIT + 20} y={255} fill={colors.ACCENT} fontSize={18}>
              M · fixed
            </text>
            {/* block applications: R stacks */}
            <text x={DIAL_X} y={305} fill={colors.MUTED} fontSize={18}>
              block applications
            </text>
            <rect x={BAR_X} y={290} width={UNIT * R} height={20} rx={4} fill={colors.POSITIVE} opacity={0.85} />
            {Array.from({ length: R - 1 }, (_, i) => (
              <line
                key={i}
                x1={BAR_X + UNIT * (i + 1)}
                y1={290}
                x2={BAR_X + UNIT * (i + 1)}
                y2={310}
                stroke={colors.BG}
                strokeWidth={1.5}
              />
            ))}
            <text x={BAR_X} y={345} fill={colors.POSITIVE} fontSize={18}>
              N = M × {R}
            </text>
            <text x={DIAL_X} y={378} fill={colors.MUTED} fontSize={15}>
              same unit: one stack of M blocks, stored or applied
            </text>
          </g>
        </Camera>
      </g>

      {/* screen-fixed title */}
      <g opacity={titleU * mainOp}>
        <text x={40} y={54} fill={colors.TEXT} fontSize={24} fontWeight={600}>
          Depth you can dial
        </text>
        <text x={40} y={80} fill={colors.MUTED} fontSize={15} fontFamily="monospace">
          depth as compute, revisited
        </text>
      </g>

      {/* right: the solver, computed */}
      <g opacity={solveU * mainOp}>
        <text x={690} y={140} fill={colors.TEXT} fontSize={18}>
          Eight tied updates (computed)
        </text>
        <MathLabel
          tex="x \leftarrow x - 0.3\,(x^2 - 2)"
          x={930}
          y={190}
          fontSize={22}
          color={colors.SECONDARY}
          anchor="middle"
        />
        {/* number line of iterates */}
        <line x1={NL_X(1.2)} y1={NL_Y} x2={NL_X(2.1)} y2={NL_Y} stroke={colors.MUTED} strokeWidth={1.5} opacity={0.6} />
        <line x1={NL_X(Math.SQRT2)} y1={NL_Y - 12} x2={NL_X(Math.SQRT2)} y2={NL_Y + 12} stroke={colors.POSITIVE} strokeWidth={2} />
        <text x={NL_X(Math.SQRT2)} y={274} textAnchor="middle" fill={colors.POSITIVE} fontSize={18}>
          √2
        </text>
        {XPOS.map((x, i) => {
          const u = i === 0 ? 1 : clamp01(solveTok - i + 1);
          if (u <= 0) return null;
          return <circle key={i} cx={NL_X(x)} cy={NL_Y} r={i === 0 ? 6 : 4.5} fill={i === 0 ? colors.WARM : colors.ACCENT} opacity={u} />;
        })}

        {/* log-error plot with a local axis */}
        <text x={720} y={310} fill={colors.TEXT} fontSize={18}>
          Absolute error · log scale
        </text>
        <g opacity={clamp01(solveU * 1.5)}>
          {ERR_YTICKS.map((t) => (
            <g key={t.label}>
              <line x1={ERR_X(0)} y1={ERR_Y(t.v)} x2={ERR_X(VISITS)} y2={ERR_Y(t.v)} stroke={colors.GRID} strokeWidth={1} />
              <line x1={ERR_X(0) - 6} y1={ERR_Y(t.v)} x2={ERR_X(0)} y2={ERR_Y(t.v)} stroke={colors.MUTED} strokeWidth={1.5} />
              <text x={ERR_X(0) - 11} y={ERR_Y(t.v) + 5} textAnchor="end" fill={colors.MUTED} fontSize={14}>
                {t.label}
              </text>
            </g>
          ))}
          {[0, 2, 4, 6, 8].map((v) => (
            <g key={v}>
              {v > 0 && <line x1={ERR_X(v)} y1={ERR_Y(1)} x2={ERR_X(v)} y2={ERR_Y(1e-8)} stroke={colors.GRID} strokeWidth={1} />}
              <line x1={ERR_X(v)} y1={ERR_Y(1e-8)} x2={ERR_X(v)} y2={ERR_Y(1e-8) + 6} stroke={colors.MUTED} strokeWidth={1.5} />
              <text x={ERR_X(v)} y={557} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
                {v}
              </text>
            </g>
          ))}
          <line x1={ERR_X(0)} y1={ERR_Y(1)} x2={ERR_X(0)} y2={ERR_Y(1e-8)} stroke={colors.MUTED} strokeWidth={2} />
          <line x1={ERR_X(0)} y1={ERR_Y(1e-8)} x2={ERR_X(VISITS)} y2={ERR_Y(1e-8)} stroke={colors.MUTED} strokeWidth={2} />
          <text x={945} y={590} textAnchor="middle" fill={colors.MUTED} fontSize={16}>
            visits
          </text>
        </g>
        <path d={errPath} fill="none" stroke={colors.ACCENT} strokeWidth={2.6} />
        {ERRS.map((e, i) => {
          const u = clamp01(solveTok - i + 1);
          if (u <= 0) return null;
          return <circle key={i} cx={ERR_X(i)} cy={ERR_Y(Math.max(1e-8, e))} r={3.5} fill={colors.ACCENT} opacity={u} />;
        })}
        {resultU > 0 && (
          <g opacity={resultU}>
            <circle cx={ERR_X(VISITS)} cy={ERR_Y(Math.max(1e-8, ERRS[VISITS]))} r={9} fill="none" stroke={colors.WARM} strokeWidth={1.5} />
            <rect x={RESULT_BOX.x} y={RESULT_BOX.y} width={RESULT_BOX.w} height={RESULT_BOX.h} rx={9} fill={colors.BG} />
            <rect x={RESULT_BOX.x} y={RESULT_BOX.y} width={RESULT_BOX.w} height={RESULT_BOX.h} rx={9} fill={colors.PANEL} stroke={colors.WARM} strokeOpacity={0.7} />
            <text x={RESULT_BOX.x + 16} y={RESULT_BOX.y + 30} fill={colors.WARM} fontSize={18}>
              8 visits: error {ERRS[VISITS].toExponential(1)}
            </text>
          </g>
        )}
      </g>

      {/* bridges */}
      <g opacity={mainOp}>
        <g opacity={bridgeT}>
          <rect x={110} y={410} width={470} height={60} rx={10} fill={colors.PANEL} stroke={colors.SECONDARY} strokeOpacity={0.6} />
          <text x={130} y={434} fill={colors.SECONDARY} fontSize={18} fontWeight={600}>
            test-time compute
          </text>
          <text x={130} y={456} fill={colors.MUTED} fontSize={15}>
            more thinking per answer, same weights
          </text>
        </g>
        <g opacity={bridgeS}>
          <rect x={110} y={485} width={470} height={60} rx={10} fill={colors.PANEL} stroke={colors.SECONDARY} strokeOpacity={0.6} />
          <text x={130} y={509} fill={colors.SECONDARY} fontSize={18} fontWeight={600}>
            fixed-state recurrence
          </text>
          <text x={130} y={531} fill={colors.MUTED} fontSize={15}>
            one state, one rule, updated in place
          </text>
        </g>
        <g opacity={midU}>
          <text x={110} y={580} fill={colors.WARM} fontSize={18}>
            Sits between the two — if training survives the revisits
          </text>
        </g>
      </g>

      {/* closing panel on an opaque backing */}
      {closeU > 0 && (
        <>
          <rect x={240} y={230} width={800} height={190} rx={14} fill={colors.BG} opacity={clamp01(3 * closeU)} />
          <g opacity={closeU}>
            <rect x={240} y={230} width={800} height={190} rx={14} fill={colors.PANEL} stroke={colors.GRID} />
            <text x={640} y={300} textAnchor="middle" fill={colors.TEXT} fontSize={25} fontWeight={600}>
              Depth is how many times the signal is transformed —
            </text>
            <text x={640} y={336} textAnchor="middle" fill={colors.TEXT} fontSize={25} fontWeight={600}>
              not how many weights you own.
            </text>
            <text x={640} y={392} textAnchor="middle" fill={colors.SECONDARY} fontSize={14} fontFamily="monospace">
              The Loop That Went Deep · arXiv:2607.13491
            </text>
          </g>
        </>
      )}
    </>
  );
}

export function LoopAsCompute() {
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
