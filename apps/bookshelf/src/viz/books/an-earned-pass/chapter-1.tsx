// An Earned Pass, chapter 1: a patient chart, a matching answer slip and a PASS stamp, while the decisive line stays
// sealed under its flap; the same trap in a count of patients, a reward bar that steps up with a gap in the checks, the
// question.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  CARD_H,
  CARD_W,
  CHART,
  Chart,
  DECISIVE,
  DIM,
  END_C,
  END_POSE,
  END_SLIP,
  END_STAMP,
  EndQuestion,
  Example,
  FOUND,
  INK,
  Label,
  NIGHT,
  Motes,
  PatientCard,
  Pool,
  ROWS,
  SLIP_H,
  SLIP_W,
  Slip,
  Stamp,
  TEAL,
  adviceBox,
  clamp,
  lerp,
  rowX1,
  rowY,
  smooth,
  span,
  stag,
  pathD,
  threadD,
} from './cast';
import type { ChartBox, Pt } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'an-earned-pass-1';

// The chart, a little left of centre so the slip can sit at its foot on the right. The same geometry as the frame the
// chapter ends on, which chapter 4 comes back to.
const C: ChartBox = END_C;
const AB = adviceBox(C);
const SLIP: Pt = END_SLIP;
const STAMP_REST: Pt = END_STAMP;
const STAMP_HOVER: Pt = [SLIP[0] + SLIP_W / 2 - 52, SLIP[1] - 186];
const FY = rowY(C, DECISIVE);

// Two groups of patients with different people lit, the same count.
const GRID_A = 770;
const GRID_B = 1070;
const GRID_Y = 330;
const LIT_A = new Set([0, 4, 5, 7]);
const LIT_B = new Set([1, 2, 6, 8]);
const cardPos = (g: number, i: number): Pt => [(g ? GRID_B : GRID_A) + ((i % 3) - 1) * 78, GRID_Y + (Math.floor(i / 3) - 1) * 94];

// The reward bar: one equal step per stamp that lands. Stage units, beside the slip, its foot level with the slip's.
// The seventh stamp lands just before "gap", so the bar's last step comes as the gap opens.
const BEAT_T = 1.0;
const BEATS = 7;
const BAR_X = 1080;
const BAR_FOOT = 500;
const BAR_W = 40;
const BAR_STEP = 28;

type Pose = { x: number; y: number; k: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const pose = tl.channel<Pose>('pose', { x: 0, y: 40, k: 1 });
  const show = tl.channel('show', 0);
  const chartLbl = tl.channel('chartLbl', 0);
  const scan = tl.channel('scan', 0);
  const slipIn = tl.channel('slipIn', 0);
  const names = tl.channel('names', 0);
  const answerOff = tl.channel('answerOff', 0); // the card's name leaves with the other names
  const equals = tl.channel('equals', 0);
  const flash = tl.channel('flash', 0);
  const decisive = tl.channel('decisive', 0);
  const decLbl = tl.channel('decLbl', 0);
  const flap = tl.channel('flap', 0);
  const never = tl.channel('never', 0);
  const stampIn = tl.channel('stampIn', 0);
  const graderLbl = tl.channel('graderLbl', 0);
  const press = tl.channel('press', 0);
  const fan = tl.channel('fan', 0);
  const cardLit = tl.channel('cardLit', 0);
  const total = tl.channel('total', 0);
  const frame = tl.channel('frame', 0);
  const beat = tl.channel('beat', 0);
  const tally = tl.channel('tally', 0); // the reward bar
  const warn = tl.channel('warn', 0);
  const gap = tl.channel('gap', 0);
  const plate = tl.channel('plate', 0);
  const ring = tl.channel('ring', 0);
  const thread = tl.channel('thread', 0);
  const reach = tl.channel('reach', 0);
  const fix = tl.channel('fix', 0);
  const ask = tl.channel('ask', 0);
  const askFull = tl.channel('askFull', 0);
  const words1 = tl.channel('words1', 0);
  const owPlate = tl.channel('owPlate', 0);
  const earned = tl.channel('earned', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the chart rises; the program reads it and finds three lines
  tl.tween(show, 1, { at: 0, dur: 1.4, ease: ease.enter });
  tl.tween(pose, { x: 0, y: 0, k: 1 }, { at: 0, dur: 2.2, ease: ease.move });
  tl.tween(chartLbl, 1, { at: 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(scan, 1, { at: voice.on(0, 'reads') - 0.1, dur: 2.8, ease: ease.linear });

  // 1 — the answer slip slides in and matches the printed advice
  tl.tween(chartLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  // the card lands on "exactly", already carrying its name
  tl.tween(slipIn, 1, { at: voice.on(1, 'exactly') - 0.9, dur: 0.9, ease: ease.move });
  tl.tween(names, 1, { at: voice.on(1, 'recommendation') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(equals, 1, { at: voice.on(1, 'exactly'), dur: 0.5, ease: ease.pop });
  tl.tween(flash, 1, { at: voice.on(1, 'exactly'), dur: 0.25, ease: ease.enter });
  tl.tween(flash, 0, { at: voice.on(1, 'exactly') + 0.35, dur: 0.8, ease: ease.enter });

  // 2 — the decisive line glows, then the flap shuts over it; the slip stays where it is
  tl.tween(decisive, 1, { at: voice.on(2, 'decisive') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(decLbl, 1, { at: voice.on(2, 'decisive'), dur: 0.6, ease: ease.enter });
  tl.tween(flap, 1, { at: voice.on(2, 'never'), dur: 0.7, ease: ease.move });
  tl.tween(decisive, 0, { at: voice.on(2, 'never') + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(never, 1, { at: voice.on(2, 'never'), dur: 0.6, ease: ease.enter });
  tl.tween(flash, 1, { at: voice.on(2, 'without') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(flash, 0, { at: voice.on(2, 'without') + 0.4, dur: 0.8, ease: ease.enter });

  // 3 — the grader's stamp swings in, sees the match, and stamps a pass
  tl.tween(stampIn, 1, { at: voice.on(3, 'grader'), dur: 0.9, ease: ease.move });
  tl.tween(graderLbl, 1, { at: voice.on(3, 'grader') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(flash, 1, { at: voice.on(3, 'match') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(flash, 0, { at: voice.on(3, 'match') + 0.35, dur: 0.7, ease: ease.enter });
  tl.tween(press, 1, { at: voice.on(3, 'stamps'), dur: 0.35, ease: ease.enter });

  // 4 — the chart steps aside and its margin fans out into two groups of patients
  tl.tween(names, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(answerOff, 1, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(graderLbl, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(decLbl, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(never, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(equals, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(pose, { x: -240, y: 75, k: 0.8 }, { at: voice.at(4), dur: 1.3, ease: ease.move });
  tl.tween(fan, 1, { at: voice.on(4, 'how many'), dur: 1.4, ease: ease.move });
  tl.tween(cardLit, 1, { at: voice.on(4, 'different'), dur: 1.0, ease: ease.linear });
  tl.tween(total, 1, { at: voice.on(4, 'same total') - 0.05, dur: 0.6, ease: ease.pop });

  // 5 — the grader runs training: stamps land, the reward bar steps up, a gap opens in the checks
  tl.tween(total, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(fan, 0, { at: voice.at(5), dur: 1.0, ease: ease.move });
  tl.tween(pose, END_POSE, { at: voice.at(5) + 0.3, dur: 1.3, ease: ease.move });
  tl.tween(frame, 1, { at: voice.on(5, 'grader'), dur: 1.2, ease: ease.draw });
  tl.tween(tally, 1, { at: voice.on(5, 'reward') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(beat, BEATS, { at: voice.on(5, 'reward'), dur: BEATS * BEAT_T, ease: ease.linear });
  tl.tween(warn, 1, { at: voice.on(5, 'incomplete'), dur: 0.5, ease: ease.enter });
  tl.tween(gap, 1, { at: voice.on(5, 'gap') - 0.05, dur: 0.7, ease: ease.enter });

  // 6 — the model's name. Beat one: a thread from the slip stops short of the sealed line, and the task's frame is
  // redrawn, closed, around it. Beat two, on "earned pass": the stamp's ring and threads to the lines really found.
  tl.tween(tally, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(warn, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(plate, 1, { at: voice.on(6, 'LingSante') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(owPlate, 1, { at: voice.on(6, 'open-weight') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(reach, 1, { at: voice.on(6, 'required') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(fix, 1, { at: voice.on(6, 'undone') - 0.1, dur: 1.1, ease: ease.draw });
  tl.tween(gap, 0, { at: voice.on(6, 'undone') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(reach, 0, { at: voice.on(6, 'Call') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(6, 'earned') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(thread, 1, { at: voice.on(6, 'earned') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(earned, 1, { at: voice.on(6, 'earned pass'), dur: 0.6, ease: ease.enter });

  // 7 — only the chart, the sealed flap and the stamp; the question rises
  tl.tween(plate, 0, { at: voice.at(7), dur: 0.7, ease: ease.enter });
  tl.tween(owPlate, 0, { at: voice.at(7), dur: 0.7, ease: ease.enter });
  tl.tween(frame, 0, { at: voice.at(7), dur: 0.7, ease: ease.enter });
  tl.tween(fix, 0, { at: voice.at(7), dur: 0.7, ease: ease.enter });
  tl.tween(ring, 0, { at: voice.on(7, 'How') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(thread, 0, { at: voice.on(7, 'How') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(earned, 0, { at: voice.on(7, 'How') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(ask, 1, { at: voice.on(7, 'question') - 0.1, dur: 1.2, ease: ease.enter });
  tl.tween(words1, 1, { at: voice.on(7, 'right answer') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(askFull, 1, { at: voice.on(7, 'right reason') - 0.1, dur: 0.8, ease: ease.pop });

  return {
    tl,
    life,
    pose,
    show,
    chartLbl,
    scan,
    slipIn,
    names,
    answerOff,
    equals,
    flash,
    decisive,
    decLbl,
    flap,
    never,
    stampIn,
    graderLbl,
    press,
    fan,
    cardLit,
    total,
    frame,
    beat,
    tally,
    warn,
    gap,
    plate,
    ring,
    thread,
    reach,
    fix,
    ask,
    askFull,
    words1,
    owPlate,
    earned,
  };
}
const scene = buildScene();

/** The thin frame of the task's checks around the chart, with a gap that opens beside the sealed line. */
function ChecksFrame({ draw, gap, fix }: { draw: number; gap: number; fix: number }) {
  if (draw <= 0) return null;
  const m = 16;
  const x0 = C.x - m;
  const y0 = C.y - m;
  const x1 = C.x + C.w + m + 6;
  const y1 = C.y + C.h + m + 4;
  // the break: about a tenth of the frame's side, beside the sealed line
  const g = 0.05 * (y1 - y0) * smooth(clamp(gap));
  // clockwise from the gap's lower lip, round the frame, back to its upper lip
  const pts: Pt[] = [
    [x1, FY + g],
    [x1, y1],
    [x0, y1],
    [x0, y0],
    [x1, y0],
    [x1, FY - g],
  ];
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const d = 'M' + pts.map((p) => p.join(',')).join('L');
  // the revised task: the frame redrawn whole, as a check
  const full = 2 * (x1 - x0) + 2 * (y1 - y0);
  const dFull = `M${x1},${FY}L${x1},${y1}L${x0},${y1}L${x0},${y0}L${x1},${y0}Z`;
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth={2} opacity={0.55 * draw * (1 - clamp(fix * 1.5))} strokeDasharray={`${len * clamp(draw)} ${len}`} />
      {fix > 0 && <path d={dFull} fill="none" stroke={TEAL} strokeWidth={2.5} opacity={0.9 * draw} strokeDasharray={`${full * clamp(fix)} ${full}`} />}
      {gap > 0.02 && (
        <g opacity={clamp(gap * 1.5)}>
          {/* the two ends of the break, in amber */}
          <line x1={x1} x2={x1} y1={FY - g - 12} y2={FY - g} stroke={AMBER} strokeWidth={3.5} strokeLinecap="round" />
          <line x1={x1} x2={x1} y1={FY + g} y2={FY + g + 12} stroke={AMBER} strokeWidth={3.5} strokeLinecap="round" />
          <line x1={x1 - 7} x2={x1 + 7} y1={FY - g} y2={FY - g} stroke={AMBER} strokeWidth={3.5} strokeLinecap="round" />
          <line x1={x1 - 7} x2={x1 + 7} y1={FY + g} y2={FY + g} stroke={AMBER} strokeWidth={3.5} strokeLinecap="round" />
          {/* right of the break and above it, so the thread rising from the slip never reaches a letter */}
          <Label x={x1 + 24} y={FY - g - 4} text="Gap in the checks" color={INK} size={30} />
        </g>
      )}
    </g>
  );
}

/** The reward bar: a foot marked 0, and one equal step per stamp; h is the number of steps, fractional mid-step. */
function RewardBar({ h }: { h: number }) {
  const top = BAR_FOOT - h * BAR_STEP;
  const whole = Math.floor(h);
  return (
    <g>
      <Label x={BAR_X} y={BAR_FOOT - BEATS * BAR_STEP - 26} text="Reward" size={34} anchor="middle" />
      {h > 0 && <rect x={BAR_X - BAR_W / 2} y={top} width={BAR_W} height={BAR_FOOT - top} rx={3} fill={CREAM} />}
      {/* the seams between equal steps */}
      {Array.from({ length: whole }, (_, i) => i + 1)
        .filter((i) => i < h)
        .map((i) => (
          <line key={i} x1={BAR_X - BAR_W / 2} x2={BAR_X + BAR_W / 2} y1={BAR_FOOT - i * BAR_STEP} y2={BAR_FOOT - i * BAR_STEP} stroke={NIGHT} strokeWidth={2} />
        ))}
      <line x1={BAR_X - BAR_W / 2 - 14} x2={BAR_X + BAR_W / 2 + 14} y1={BAR_FOOT} y2={BAR_FOOT} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <Label x={BAR_X - BAR_W / 2 - 22} y={BAR_FOOT + 9} text="0" size={26} anchor="end" color={DIM} weight={500} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const P = s.get(scene.pose);
  const show = s.get(scene.show);
  const scan = s.get(scene.scan);
  const slipIn = s.get(scene.slipIn);
  const flash = s.get(scene.flash);
  const decisive = s.get(scene.decisive);
  const flap = s.get(scene.flap);
  const stampIn = s.get(scene.stampIn);
  const press = s.get(scene.press);
  const fan = s.get(scene.fan);
  const cardLit = s.get(scene.cardLit);
  const total = s.get(scene.total);
  const beat = s.get(scene.beat);
  const warn = s.get(scene.warn);
  const ring = s.get(scene.ring);
  const thread = s.get(scene.thread);
  const ask = s.get(scene.ask);
  const askFull = s.get(scene.askFull);

  // found rows light as the reading band passes them
  const scanY = lerp(rowY(C, 0) - 30, rowY(C, ROWS - 1) + 30, scan);
  const lit: number[] = Array.from({ length: ROWS }, (_, i) => {
    if (FOUND.includes(i)) return clamp((scanY - rowY(C, i)) / 18);
    if (i === DECISIVE) return decisive * (0.85 + 0.15 * Math.sin(t * 6));
    return 0;
  });
  const reading = scan > 0 && scan < 1;
  const bob = Math.sin(t * 0.35) * 3;

  // the stamp: swing in to hover, then press; during training it lifts and thumps once per beat
  const bi = Math.floor(beat);
  const bf = beat - bi;
  const training = beat > 0 && beat < BEATS;
  const lift = training ? (bf < 0.8 ? Math.sin((bf / 0.8) * Math.PI) * 70 : 0) : 0;
  const thumps = Math.min(BEATS, bi + (bf >= 0.8 ? 1 : 0));
  const sx = lerp(STAMP_HOVER[0] + 260, STAMP_HOVER[0], smooth(stampIn));
  const sy0 = lerp(STAMP_HOVER[1] - 120, STAMP_HOVER[1], smooth(stampIn)) + Math.sin(t * 1.6) * 5 * (1 - press);
  const sx1 = lerp(sx, STAMP_REST[0], press);
  const sy1 = lerp(sy0, STAMP_REST[1], press) - lift;
  const stampScale = lerp(1.25, 0.92, press) + lift / 400;
  const impact = press > 0.9 ? Math.max(0, 1 - (training ? (bf >= 0.8 ? (bf - 0.8) / 0.2 : 1) : (press - 0.9) * 2)) : 0;

  const slipX = lerp(SLIP[0] + 420, SLIP[0], smooth(slipIn));
  const slipGlow = flash;

  const plate = s.get(scene.plate);
  const gap = s.get(scene.gap);

  return (
    <g>
      <Pool id={ID} cx={640} cy={520} rx={620} ry={140} opacity={0.07} />
      <Motes t={t} />

      {/* the chart, its slip and its stamp, moved as one */}
      <g transform={`translate(${P.x},${P.y + bob}) scale(${P.k})`}>
        <ChecksFrame draw={s.get(scene.frame)} gap={gap} fix={s.get(scene.fix)} />
        <Chart id={ID} c={C} show={show} lit={lit} flap={flap} sheen={t / 16} adviceFlash={flash}>
          {reading && (
            <g>
              <rect x={C.x + 6} y={scanY - 16} width={C.w - 12} height={32} rx={10} fill="#ffffff" opacity={0.16} />
              <line x1={C.x + 10} x2={C.x + C.w - 10} y1={scanY} y2={scanY} stroke="#ffffff" strokeWidth={2} opacity={0.5} />
            </g>
          )}
        </Chart>
        {/* the flap was never lifted: a rose edge while an incomplete answer is stamped */}
        {warn > 0 && (
          <rect x={C.x + 14} y={FY - 14} width={C.w - 28} height={28} rx={5} fill="none" stroke={INK} strokeWidth={2.5} opacity={warn * (0.6 + 0.4 * Math.sin(t * 5))} />
        )}

        {/* the title plate */}
        {plate > 0 && (
          <g opacity={plate}>
            <rect x={C.x + C.w / 2 - 190} y={C.y - 20} width={380} height={50} rx={8} fill="#1d1a16" stroke={INK} strokeWidth={1.2} strokeOpacity={0.5} />
            <Label x={C.x + C.w / 2} y={C.y + 15} text="LingSante-3.1-flash" size={30} anchor="middle" mono weight={600} />
          </g>
        )}

        {/* open-weight, glossed: a plate that unfolds rightward from the title plate, level with it, clear of the chart */}
        {s.get(scene.owPlate) > 0 &&
          (() => {
            const u = s.get(scene.owPlate);
            const pw = 500;
            const ph = 50;
            const px = C.x + C.w / 2 + 190 + 16;
            const py = C.y - 20;
            return (
              <g opacity={clamp(u * 2)}>
                <defs>
                  <clipPath id={`${ID}-ow`}>
                    <rect x={px - 2} y={py - 2} width={(pw + 4) * clamp(u)} height={ph + 4} />
                  </clipPath>
                </defs>
                <g clipPath={`url(#${ID}-ow)`}>
                  <rect x={px} y={py} width={pw} height={ph} rx={8} fill="#1d1a16" stroke={INK} strokeWidth={1} strokeOpacity={0.4} />
                  <Label x={px + pw / 2} y={py + 33} text="Open-weight: its trained weights are public" size={24} weight={500} anchor="middle" color={INK} />
                </g>
              </g>
            );
          })()}

        {/* required work undone: a thread from the slip reaches for the sealed line and stops short */}
        {s.get(scene.reach) > 0 &&
          (() => {
            // up from the slip, then level with the flap, heading for the sealed line; it ends at the chart's edge
            const a: Pt = [SLIP[0] - SLIP_W / 2 + 40, SLIP[1] - SLIP_H / 2];
            const ctl: Pt = [a[0] + 10, FY];
            // it ends in the break itself, at the frame's line, below the label
            const b: Pt = [C.x + C.w + 22, FY];
            const u = clamp(s.get(scene.reach) * 1.15);
            const pts: Pt[] = [];
            for (let i = 0; i <= 30 * u; i++) {
              const t2 = i / 30;
              const m = 1 - t2;
              pts.push([m * m * a[0] + 2 * m * t2 * ctl[0] + t2 * t2 * b[0], m * m * a[1] + 2 * m * t2 * ctl[1] + t2 * t2 * b[1]]);
            }
            const end = pts[pts.length - 1];
            return (
              <g opacity={clamp(s.get(scene.reach) * 3)}>
                <path d={pathD(pts)} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={0.9} />
                {u >= 1 && <circle cx={end[0]} cy={end[1]} r={6} fill={NIGHT} stroke="#ffffff" strokeWidth={2.5} />}
              </g>
            );
          })()}

        {/* threads from the slip to the lines that were really found */}
        {thread > 0 &&
          FOUND.map((r, k) => {
            const a: Pt = [SLIP[0] - SLIP_W / 2 + 10, SLIP[1] - SLIP_H / 2 + 6];
            const b: Pt = [rowX1(C) + 10, rowY(C, r)];
            const u = clamp(thread * 1.3 - k * 0.15);
            return (
              <g key={r}>
                <path d={threadD(a, b, 18 + k * 8, u)} fill="none" stroke="#ffffff" strokeWidth={1.8} opacity={0.85} />
                {u >= 1 && <circle cx={b[0]} cy={b[1]} r={4.5} fill={AMBER} />}
              </g>
            );
          })}

        <Slip cx={slipX} cy={SLIP[1]} opacity={smooth(clamp(slipIn * 1.6))} glow={slipGlow} />
        {/* the stamp's ink on the slip */}
        {press > 0.9 && (
          <circle cx={STAMP_REST[0]} cy={STAMP_REST[1]} r={40 + 26 * impact} fill="none" stroke={TEAL} strokeWidth={2} opacity={0.5 * impact} />
        )}
        <Stamp
          cx={sx1}
          cy={sy1}
          scale={stampScale}
          opacity={smooth(clamp(stampIn * 1.5))}
          ink={lerp(0.75, 1, press)}
          ring={ring}
          rot={lerp(8, -12, smooth(stampIn))}
        />

        {/* the name for it, under the ringed stamp */}
        <Label x={STAMP_REST[0]} y={STAMP_REST[1] + 96} text="An earned pass" anchor="middle" size={30} color={INK} opacity={s.get(scene.earned)} />

        {/* = between the advice and the slip */}
        {s.get(scene.equals) > 0 && (
          <g opacity={s.get(scene.equals)} transform={`translate(${(C.x + C.w + SLIP[0] - SLIP_W / 2) / 2},${SLIP[1]})`}>
            <rect x={-14} y={-10} width={28} height={5} rx={2.5} fill={INK} />
            <rect x={-14} y={5} width={28} height={5} rx={2.5} fill={INK} />
          </g>
        )}

        {/* names */}
        <Label x={C.x - 26} y={C.y + 60} text="The chart" anchor="end" opacity={s.get(scene.chartLbl)} />
        <Example x={C.x - 26} y={C.y + 96} anchor="end" opacity={s.get(scene.chartLbl)} />
        <Label x={C.x - 26} y={AB.y + 32} text="Printed advice" anchor="end" opacity={s.get(scene.names)} />
        <Label x={SLIP[0] - SLIP_W / 2} y={SLIP[1] - 74} text="The program's answer" opacity={smooth(clamp(slipIn * 1.6)) * (1 - s.get(scene.answerOff))} />
        <Label x={sx1 + 70} y={sy1 + 10} text="Grader" opacity={s.get(scene.graderLbl)} />
        <Label x={C.x - 26} y={FY + 10} text="Decisive finding" anchor="end" color={AMBER} opacity={s.get(scene.decLbl)} />
        <Label x={C.x - 26} y={FY + 48} text="Never got it" anchor="end" color={DIM} size={28} weight={500} opacity={s.get(scene.never)} />
        {s.get(scene.frame) > 0 && <Label x={C.x - 36} y={C.y + 40} text="Checks" anchor="end" size={30} weight={500} color={s.get(scene.fix) > 0.5 ? TEAL : DIM} opacity={s.get(scene.frame)} />}
      </g>

      {/* two groups of patients, fanned out of the chart's margin */}
      {fan > 0 &&
        [0, 1].map((g) =>
          Array.from({ length: 9 }, (_, i) => {
            const [tx, ty] = cardPos(g, i);
            const u = smooth(stag(fan, g * 9 + i, 18, 0.35));
            const ox = (C.x + C.w) * 0.8 - 240;
            const oy = (C.y + 200) * 0.8 + 75;
            const on = (g ? LIT_B : LIT_A).has(i);
            const l = on ? stag(cardLit, g * 4 + [...(g ? LIT_B : LIT_A)].indexOf(i), 8, 0.4) : 0;
            return (
              <PatientCard
                key={`${g}-${i}`}
                x={lerp(ox, tx, u)}
                y={lerp(oy, ty, u)}
                opacity={clamp(u * 2)}
                lit={l}
              />
            );
          }),
        )}
      {total > 0 &&
        [GRID_A, GRID_B].map((gx) => (
          <g key={gx} opacity={clamp(total)}>
            <Label x={gx} y={GRID_Y - 94 - CARD_H / 2 - 30} text="4" size={96} weight={700} anchor="middle" color={INK} />
          </g>
        ))}
      {total > 0 && (
        <g opacity={clamp(total)}>
          <Label x={(GRID_A + GRID_B) / 2} y={GRID_Y - 94 - CARD_H / 2 - 52} text="same total" size={28} weight={500} anchor="middle" color={DIM} />
        </g>
      )}
      {fan > 0.5 && <Example x={GRID_B + 78 + CARD_W / 2} y={GRID_Y + 94 + CARD_H / 2 + 36} anchor="end" opacity={span(fan, 0.5, 1)} />}

      {/* the reward bar: it steps up once each time a stamp lands */}
      {s.get(scene.tally) > 0 && (
        <g opacity={s.get(scene.tally)}>
          <RewardBar h={Math.min(BEATS, thumps + (training && bf >= 0.8 ? smooth((bf - 0.8) / 0.2) - 1 : 0))} />
        </g>
      )}

      {/* the question */}
      {ask > 0 && <EndQuestion q={0.35 * ask + 0.65 * askFull} rise={askFull} words1={s.get(scene.words1)} words2={askFull} />}
    </g>
  );
}

export const vizScene = () => scene;
