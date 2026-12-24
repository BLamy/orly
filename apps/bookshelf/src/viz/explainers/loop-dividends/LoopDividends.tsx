// arXiv:2607.13491 — DeepLoop, chapter 4: what it buys. Every number in this
// chapter is REPORTED from the paper (Tables 1–2; FineWeb-Edu, 50B tokens,
// GPT-2 Small and Medium, loop counts R = 1, 3, 5, 7) and labeled as such —
// nothing here was re-run. Neutrality at R = 1: +0.0004 nats (Small),
// +0.0011 (Medium). At R = 7: −0.0186 (Small), −0.0278 (Medium). Downstream
// 8-task averages at R = 7 (Medium): 0-shot 52.95 → 53.88, 1-shot
// 54.62 → 55.20, winning 7 of 8 tasks.
import { scaleLinear } from 'd3';
import type { ScaleLinear } from 'd3';
import {
  CAMERA_HOME,
  Camera,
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
import { Axes } from '../../primitives';
import overrides from './overrides.json';

// ---------------------------------------------------------------------------
// REPORTED data (arXiv:2607.13491, Table 1 & Table 2). Not re-run.
// ---------------------------------------------------------------------------

const RS = [1, 3, 5, 7];
const SMALL_BASE = [2.8627, 2.8077, 2.791, 2.77];
const SMALL_DL = [2.8631, 2.7917, 2.7679, 2.7514];
const MED_BASE = [2.6253, 2.5779, 2.564, 2.5558];
const MED_DL = [2.6264, 2.5627, 2.5444, 2.528];

// Downstream (Medium, R = 7, 8-task averages).
const DOWN = [
  { label: '0-shot avg', base: 52.95, dl: 53.88 },
  { label: '1-shot avg', base: 54.62, dl: 55.2 },
];

// ---------------------------------------------------------------------------
// Layout.
// ---------------------------------------------------------------------------

const SM_X = scaleLinear().domain([0.6, 7.4]).range([140, 540]);
const SM_Y = scaleLinear().domain([2.74, 2.88]).range([530, 280]);
const MD_X = scaleLinear().domain([0.6, 7.4]).range([720, 1120]);
const MD_Y = scaleLinear().domain([2.51, 2.64]).range([530, 280]);

// Downstream panel: bars on a truncated 50–56 scale.
const DOWN_PANEL = { x: 180, y: 150, w: 920, h: 420 };
const BAR_X0 = 400;
const BAR_SCALE = scaleLinear().domain([50, 56]).range([0, 300]);
const ROW_Y = [280, 400];

const CAM_Z: CameraState = { x: 640, y: 360, k: 1.04 };

const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);

interface Scene {
  tl: Timeline;
  cam: ChannelRef<CameraState>;
  titleU: ChannelRef<number>;
  axesU: ChannelRef<number>;
  baseTok: ChannelRef<number>;
  dlTok: ChannelRef<number>;
  r1U: ChannelRef<number>;
  gapU: ChannelRef<number>;
  lossDimU: ChannelRef<number>;
  downU: ChannelRef<number>;
  downTok: ChannelRef<number>;
  dimU: ChannelRef<number>;
  closeU: ChannelRef<number>;
}

export function buildScene(): Scene {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const titleU = tl.channel('titleU', 0);
  const axesU = tl.channel('axesU', 0);
  const baseTok = tl.channel('baseTok', 0); // baseline curves draw 0..4
  const dlTok = tl.channel('dlTok', 0); // deeploop curves draw 0..4
  const r1U = tl.channel('r1U', 0); // R=1 neutrality callouts
  const gapU = tl.channel('gapU', 0); // R=7 gap callouts
  const lossDimU = tl.channel('lossDimU', 0); // fade loss plots for downstream
  const downU = tl.channel('downU', 0);
  const downTok = tl.channel('downTok', 0); // bars 0..2
  const dimU = tl.channel('dimU', 0);
  const closeU = tl.channel('closeU', 0);

  // Beat 1 — the experiment
  tl.caption({
    at: 0.5,
    dur: 6.6,
    text: 'So does the square root pay off at real scale? The authors trained G P T two small and medium on fifty billion tokens, at loop counts one, three, five, and seven. These are their reported numbers, not ours.',
  });
  tl.tween(titleU, 1, { at: 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(axesU, 1, { at: 1.2, dur: 1.2, ease: ease.draw });
  tl.tween(baseTok, 4, { at: 2.6, dur: 3.2, ease: ease.linear });
  tl.tween(dlTok, 4, { at: 4.0, dur: 3.2, ease: ease.linear });
  tl.hold(7.4, 0.5);

  // Beat 2 — neutrality at R=1
  tl.caption({
    at: 7.9,
    dur: 6.8,
    text: 'At loop count one, where no block is revisited, the two curves are indistinguishable. Deep Loop costs about four ten-thousandths of a nat on small, one thousandth on medium. Neutral when there is nothing to fix.',
  });
  tl.tween(cam, CAM_Z, { at: 8.2, dur: 1.5, ease: ease.move });
  tl.tween(r1U, 1, { at: 9.4, dur: 0.8, ease: ease.enter });
  tl.hold(14.9, 0.7);

  // Beat 3 — the gap opens
  tl.caption({
    at: 15.6,
    dur: 6.4,
    text: 'Turn the loop on and the gap opens. At seven loops, Deep Loop is about point zero one nine nats better on small, and point zero two eight better on medium.',
  });
  tl.tween(cam, CAMERA_HOME, { at: 15.8, dur: 1.5, ease: ease.move });
  tl.tween(gapU, 1, { at: 17.2, dur: 0.9, ease: ease.enter });
  tl.caption({
    at: 22.4,
    dur: 5.8,
    text: 'And on medium the gap keeps widening with loop count — exactly what a visit-counting theory predicts. More revisits, more alignment for the old scaling to mishandle.',
  });
  tl.hold(28.4, 0.7);

  // Beat 4 — downstream
  tl.caption({
    at: 29.1,
    dur: 6.4,
    text: 'It shows up downstream too. On an eight-task suite at seven loops, Deep Loop lifts the zero-shot average by nearly a full point, winning on seven of the eight tasks.',
  });
  tl.tween(lossDimU, 1, { at: 29.4, dur: 1.2, ease: ease.move });
  tl.tween(downU, 1, { at: 30.2, dur: 0.9, ease: ease.enter });
  tl.tween(downTok, 1, { at: 31.0, dur: 1.6, ease: ease.move });
  tl.caption({
    at: 35.9,
    dur: 5.2,
    text: 'One-shot, the average climbs from fifty-four point six to fifty-five point two.',
  });
  tl.tween(downTok, 2, { at: 36.4, dur: 1.6, ease: ease.move });
  tl.hold(41.3, 0.7);

  // Beat 5 — close
  tl.caption({
    at: 42.0,
    dur: 6.0,
    text: 'None of this needed new parameters or extra compute. Only the residual scale and the initialization changed — constants chosen before training even begins.',
  });
  tl.tween(dimU, 1, { at: 42.4, dur: 1.2, ease: ease.move });
  tl.tween(closeU, 1, { at: 43.4, dur: 0.9, ease: ease.enter });
  tl.caption({
    at: 48.4,
    dur: 4.6,
    text: 'A one line change: neutral while the loop is off, compounding the moment it turns on.',
  });
  tl.hold(53.2, 1.2);

  return {
    tl,
    cam,
    titleU,
    axesU,
    baseTok,
    dlTok,
    r1U,
    gapU,
    lossDimU,
    downU,
    downTok,
    dimU,
    closeU,
  };
}

const scene = buildScene();
scene.tl.applyOverrides(overrides as TimelineOverrides);
const MOTION = {
  file: 'src/viz/explainers/loop-dividends/overrides.json',
  slug: 'loop-dividends',
};

// ---------------------------------------------------------------------------
// Pure render.
// ---------------------------------------------------------------------------

function seriesPath(
  xs: (v: number) => number,
  ys: (v: number) => number,
  vals: number[],
  upTo: number,
): string {
  const n = Math.min(vals.length, Math.ceil(upTo));
  return vals
    .slice(0, n)
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xs(RS[i])} ${ys(v)}`)
    .join(' ');
}

function LossPlot({
  xs,
  ys,
  base,
  dl,
  baseTok,
  dlTok,
  r1U,
  gapU,
  label,
  r1Text,
  gapText,
}: {
  xs: ScaleLinear<number, number>;
  ys: ScaleLinear<number, number>;
  base: number[];
  dl: number[];
  baseTok: number;
  dlTok: number;
  r1U: number;
  gapU: number;
  label: string;
  r1Text: string;
  gapText: string;
}) {
  const x0 = xs.range()[0];
  const xMid = (xs.range()[0] + xs.range()[1]) / 2;
  return (
    <g>
      <text x={x0} y={190} fill={colors.TEXT} fontSize={20}>
        {label}
      </text>
      {/* legend: one swatch per series */}
      <line x1={x0} y1={218} x2={x0 + 22} y2={218} stroke={colors.MUTED} strokeWidth={2.4} />
      <text x={x0 + 30} y={224} fill={colors.MUTED} fontSize={18}>
        baseline
      </text>
      <line x1={x0 + 180} y1={218} x2={x0 + 202} y2={218} stroke={colors.POSITIVE} strokeWidth={2.6} />
      <text x={x0 + 210} y={224} fill={colors.POSITIVE} fontSize={18}>
        DeepLoop
      </text>
      <Axes x={xs} y={ys} reveal={1} xTicks={4} yTicks={3} fontSize={14} />
      <text x={xMid} y={580} textAnchor="middle" fill={colors.MUTED} fontSize={16}>
        loop count R
      </text>
      <path d={seriesPath(xs, ys, base, baseTok)} fill="none" stroke={colors.MUTED} strokeWidth={2.4} />
      {base.map((v, i) => (
        <circle key={`b${i}`} cx={xs(RS[i])} cy={ys(v)} r={3.5} fill={colors.MUTED} opacity={clamp01(baseTok - i)} />
      ))}
      <path d={seriesPath(xs, ys, dl, dlTok)} fill="none" stroke={colors.POSITIVE} strokeWidth={2.6} />
      {dl.map((v, i) => (
        <circle key={`d${i}`} cx={xs(RS[i])} cy={ys(v)} r={3.5} fill={colors.POSITIVE} opacity={clamp01(dlTok - i)} />
      ))}
      {/* R=1: the two curves start together */}
      <g opacity={r1U * (1 - gapU)}>
        <circle cx={xs(1)} cy={(ys(base[0]) + ys(dl[0])) / 2} r={14} fill="none" stroke={colors.WARM} strokeWidth={2} />
        <text x={x0} y={258} fill={colors.WARM} fontSize={18}>
          {r1Text}
        </text>
      </g>
      {/* R=7: the gap */}
      <g opacity={gapU}>
        <line x1={xs(7)} y1={ys(base[3])} x2={xs(7)} y2={ys(dl[3])} stroke={colors.WARM} strokeWidth={2} />
        <text x={xs(7) + 12} y={(ys(base[3]) + ys(dl[3])) / 2 - 10} fill={colors.WARM} fontSize={18}>
          {gapText}
        </text>
      </g>
    </g>
  );
}

function Frame({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const titleU = s.get(scene.titleU);
  const axesU = s.get(scene.axesU);
  const baseTok = s.get(scene.baseTok);
  const dlTok = s.get(scene.dlTok);
  const r1U = s.get(scene.r1U);
  const gapU = s.get(scene.gapU);
  const lossDimU = s.get(scene.lossDimU);
  const downU = s.get(scene.downU);
  const downTok = s.get(scene.downTok);
  const dimU = s.get(scene.dimU);
  const closeU = s.get(scene.closeU);

  // Dims for the last line, then clears away for the closing panel.
  const mainOp = (1 - 0.85 * dimU) * (1 - closeU);

  return (
    <>
      <rect width={STAGE_W} height={STAGE_H} fill={colors.BG} />

      <g opacity={mainOp}>
        <Camera {...cam}>
          <g opacity={axesU * (1 - 0.85 * lossDimU)}>
            <LossPlot
              xs={SM_X}
              ys={SM_Y}
              base={SMALL_BASE}
              dl={SMALL_DL}
              baseTok={baseTok}
              dlTok={dlTok}
              r1U={r1U}
              gapU={gapU}
              label="GPT-2 Small · validation loss"
              r1Text="R=1: +0.0004 nats"
              gapText="−0.0186 nats"
            />
            <LossPlot
              xs={MD_X}
              ys={MD_Y}
              base={MED_BASE}
              dl={MED_DL}
              baseTok={baseTok}
              dlTok={dlTok}
              r1U={r1U}
              gapU={gapU}
              label="GPT-2 Medium · validation loss"
              r1Text="R=1: +0.0011 nats"
              gapText="−0.0278 nats"
            />
          </g>
        </Camera>
      </g>

      {/* screen-fixed title + provenance badge */}
      <g opacity={titleU * mainOp}>
        <text x={40} y={54} fill={colors.TEXT} fontSize={24} fontWeight={600}>
          What looping buys
        </text>
        <text x={40} y={80} fill={colors.MUTED} fontSize={15} fontFamily="monospace">
          FineWeb-Edu · 50B tokens · R ∈ {'{1,3,5,7}'}
        </text>
      </g>
      <g opacity={axesU * mainOp}>
        <rect x={1010} y={38} width={230} height={30} rx={8} fill={colors.PANEL} stroke={colors.WARM} strokeOpacity={0.7} />
        <text x={1125} y={58} textAnchor="middle" fill={colors.WARM} fontSize={13} fontFamily="monospace">
          reported, not re-run
        </text>
      </g>

      {/* downstream bars on an opaque panel */}
      {downU > 0 && (
        <>
          <rect x={DOWN_PANEL.x} y={DOWN_PANEL.y} width={DOWN_PANEL.w} height={DOWN_PANEL.h} rx={14} fill={colors.BG} opacity={clamp01(3 * downU) * mainOp} />
          <g opacity={downU * mainOp}>
            <rect x={DOWN_PANEL.x} y={DOWN_PANEL.y} width={DOWN_PANEL.w} height={DOWN_PANEL.h} rx={14} fill={colors.PANEL} stroke={colors.GRID} />
            <text x={210} y={190} fill={colors.TEXT} fontSize={20}>
              Downstream · GPT-2 Medium · R = 7 · 8-task average
            </text>
            <text x={210} y={220} fill={colors.WARM} fontSize={14} fontFamily="monospace">
              reported, not re-run · displayed scale 50–56 (truncated)
            </text>
            {/* the truncated scale */}
            {[50, 52, 54, 56].map((v) => (
              <g key={v}>
                <text x={BAR_X0 + BAR_SCALE(v)} y={252} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
                  {v}
                </text>
                <line x1={BAR_X0 + BAR_SCALE(v)} y1={258} x2={BAR_X0 + BAR_SCALE(v)} y2={264} stroke={colors.MUTED} strokeWidth={1.5} />
              </g>
            ))}
            <line x1={BAR_X0} y1={264} x2={BAR_X0 + BAR_SCALE(56)} y2={264} stroke={colors.MUTED} strokeWidth={1.5} />
            {DOWN.map((d, i) => {
              const u = clamp01(downTok - i);
              const y = ROW_Y[i];
              return (
                <g key={i} opacity={clamp01(4 * u)}>
                  <text x={210} y={y + 16} fill={colors.TEXT} fontSize={18}>
                    {d.label}
                  </text>
                  <rect x={BAR_X0} y={y} width={BAR_SCALE(d.base) * u} height={18} rx={4} fill={colors.MUTED} opacity={0.75} />
                  <text x={740} y={y + 15} fill={colors.MUTED} fontSize={18}>
                    {d.base.toFixed(2)} base
                  </text>
                  <rect x={BAR_X0} y={y + 32} width={BAR_SCALE(d.dl) * u} height={18} rx={4} fill={colors.POSITIVE} opacity={0.9} />
                  <text x={740} y={y + 47} fill={colors.POSITIVE} fontSize={18}>
                    {d.dl.toFixed(2)} DeepLoop (+{(d.dl - d.base).toFixed(2)})
                  </text>
                </g>
              );
            })}
            <text x={210} y={540} fill={colors.TEXT} fontSize={18} opacity={clamp01((downTok - 1.6) / 0.4)}>
              Wins 7 of 8 tasks in both settings
            </text>
          </g>
        </>
      )}

      {/* closing panel on an opaque backing */}
      {closeU > 0 && (
        <>
          <rect x={240} y={240} width={800} height={170} rx={14} fill={colors.BG} opacity={clamp01(3 * closeU)} />
          <g opacity={closeU}>
            <rect x={240} y={240} width={800} height={170} rx={14} fill={colors.PANEL} stroke={colors.GRID} />
            <text x={640} y={306} textAnchor="middle" fill={colors.TEXT} fontSize={25} fontWeight={600}>
              Free where it is idle, paid where it loops.
            </text>
            <text x={640} y={346} textAnchor="middle" fill={colors.MUTED} fontSize={16}>
              Same parameters, same compute — only the scaling constants moved.
            </text>
            <text x={640} y={382} textAnchor="middle" fill={colors.SECONDARY} fontSize={14} fontFamily="monospace">
              Tables 1–2 · arXiv:2607.13491 · reported results
            </text>
          </g>
        </>
      )}
    </>
  );
}

export function LoopDividends() {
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
