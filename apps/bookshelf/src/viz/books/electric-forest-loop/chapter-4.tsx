// The Electric Forest Loop, chapter 4: the whole loop as a ring, then the budget beside it: ten attempt pips in
// rounds of three with a progress judge's gate after each round. Pips burn, the judge weighs converging against a
// death spiral, a gate opens, a tenth failure splits the task, every stop lands on one status panel, the ring freezes.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AttemptPip,
  BLUE,
  BuilderToken,
  Cross,
  CriticToken,
  GREEN,
  GREEN_T,
  Glow,
  INK,
  JudgeToken,
  MAG_HI,
  Person,
  RED,
  RED_T,
  SOFT,
  TEAL,
  Txt,
  VIOLET,
  VIOLET_T,
  bump,
  clamp01,
  lerp,
  mix,
  rgba,
  seq,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'electric-forest-loop-4';
const D = voice.duration;

const W = {
  loop: voice.on(0, 'one loop'),
  top: voice.on(0, 'top task'),
  build: voice.on(0, 'build'),
  claim: voice.on(0, 'claim'),
  critic: voice.on(0, 'critic'),
  verdict: voice.on(0, 'verdict'),
  refuted: voice.on(0, 'refuted'),
  loopsBack: voice.on(0, 'loops back'),
  report: voice.on(0, 'report'),
  end0: voice.end(0),
  l1: voice.at(1),
  notTab: voice.on(1, 'not an open tab'),
  meters: voice.on(1, 'meters'),
  rounds: voice.on(1, 'rounds of three'),
  refutation: voice.on(1, 'refutation'),
  burns: voice.on(1, 'burns'),
  attempt: voice.on(1, 'attempt'),
  roundEnds: voice.on(1, 'round ends'),
  simply: voice.on(1, 'simply spend'),
  end1: voice.end(1),
  l2: voice.at(2),
  third: voice.on(2, 'third critic'),
  judge: voice.on(2, 'progress judge'),
  notBuilder: voice.on(2, 'Not the builder'),
  notCritic: voice.on(2, 'not the critic'),
  successive: voice.on(2, 'successive'),
  oldest: voice.on(2, 'oldest first'),
  question: voice.on(2, 'one question'),
  end2: voice.end(2),
  l3: voice.at(3),
  converging: voice.on(3, 'converging'),
  closed: voice.on(3, 'closed'),
  narrowed: voice.on(3, 'narrowed'),
  invariant: voice.on(3, 'invariant'),
  deeper: voice.on(3, 'deeper'),
  progress: voice.on(3, 'that is progress'),
  renamed: voice.on(3, 'Renamed'),
  repeated: voice.on(3, 'repeated'),
  spiral: voice.on(3, 'death spiral'),
  end3: voice.end(3),
  l4: voice.at(4),
  progressing: voice.on(4, 'progressing'),
  gateOpens: voice.on(4, 'gate opens'),
  four: voice.on(4, 'four'),
  five: voice.on(4, 'five'),
  six: voice.on(4, 'six'),
  sitsAgain: voice.on(4, 'judge sits'),
  check: voice.on(4, 'check fires'),
  three9: voice.on(4, 'three#2'),
  six9: voice.on(4, 'six#3'),
  nine: voice.on(4, 'nine'),
  end4: voice.end(4),
  l5: voice.at(5),
  other: voice.on(5, 'other ruling'),
  halt: voice.on(5, 'halt'),
  ten: voice.on(5, 'ten attempts'),
  ceiling: voice.on(5, 'ceiling'),
  tenth: voice.on(5, 'tenth failure'),
  splits: voice.on(5, 'splits'),
  end5: voice.end(5),
  l6: voice.at(6),
  splitFails: voice.on(6, 'split fails'),
  cannot: voice.on(6, 'cannot be proven'),
  stops: voice.on(6, 'loop stops'),
  uncertain: voice.on(6, 'Uncertain'),
  end6: voice.end(6),
  l7: voice.at(7),
  lands: voice.on(7, 'lands'),
  flips: voice.on(7, 'flips'),
  invalid: voice.on(7, 'invalid loop'),
  writes: voice.on(7, 'writes down'),
  commits: voice.on(7, 'commits'),
  freezes: voice.on(7, 'ring freezes'),
  end7: voice.end(7),
  l8: voice.at(8),
  loud: voice.on(8, 'loud stop'),
  human: voice.on(8, 'human'),
  resume: voice.on(8, 'resume'),
  route: voice.on(8, 'route around'),
  refute: voice.on(8, 'refute'),
  end8: voice.end(8),
  l9: voice.at(9),
  roundsOf: voice.on(9, 'Rounds of three'),
  judgeBetween: voice.on(9, 'judge between'),
  cap: voice.on(9, 'cap of ten'),
  stuck: voice.on(9, 'I am stuck'),
  writing: voice.on(9, 'in writing'),
  lowering: voice.on(9, 'lowering the bar'),
  bar: voice.on(9, 'bar'),
};

// ── geometry ───────────────────────────────────────────────────────────────
const RING_BIG = { x: 640, y: 290, r: 190 };
const RING_SMALL = { x: 210, y: 300, r: 118 };
const STOPS = [
  { a: -90, name: 'top task', said: W.top, color: SOFT },
  { a: -18, name: 'build', said: W.build, color: BLUE },
  { a: 54, name: 'claim + evidence', said: W.claim, color: MAG_HI },
  { a: 126, name: 'critic', said: W.critic, color: RED },
  { a: 198, name: 'verdict', said: W.verdict, color: GREEN },
];
const LY = 432; // ledger line
const PIPS = [470, 532, 594, 706, 768, 830, 942, 1004, 1066, 1178];
const GATES = [650, 886, 1122];
const JUDGE_Y = LY - 92;
const BURN = [W.refutation, W.burns, W.attempt, W.four, W.five, W.six, W.tenth - 0.45, W.tenth - 0.3, W.tenth - 0.15, W.tenth];
const PANEL = { x: 630, y: 96, w: 340, h: 184 };
const DOOR = { x: 800, y: 180 };
const KIDS = [1000, 1080, 1160];
const KID_Y = 200;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** the lap in chapter 0: angle (deg) of the travelling token at time T */
function lapAngle(T: number): number {
  const keys = STOPS.map((s, i) => [s.said, s.a + (i === 0 ? 0 : 0)] as [number, number]);
  if (T <= keys[0][0]) return -90;
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a0] = keys[i];
    const [t1, a1] = keys[i + 1];
    if (T <= t1) return lerp(a0, a1, ease.move(clamp01((T - t0) / (t1 - t0))));
  }
  return 198;
}

function Ring({ cx, cy, r, op, frozen, labels, T }: { cx: number; cy: number; r: number; op: number; frozen: number; labels: number; T: number }) {
  if (op <= 0.01) return null;
  const ice = '#a9c6e6';
  const turn = (Math.min(T, W.freezes + 0.4) * 22) % 360;
  const k = r / RING_BIG.r;
  return (
    <g opacity={op}>
      <Glow x={cx} y={cy} r={r * 1.6} color={frozen > 0.5 ? ice : TEAL} opacity={0.6} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={mix('#22303f', '#2b3a4f', frozen)} strokeWidth={26 * k + 6} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={mix(TEAL, ice, frozen)} strokeWidth={4} strokeDasharray={`${14 * k + 4} ${16 * k + 6}`} transform={`rotate(${turn} ${cx} ${cy})`} />
      {STOPS.map((s, i) => {
        const a = (s.a * Math.PI) / 180;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);
        const lit = win(T, s.said, 0.4);
        const c = mix(s.color, ice, frozen);
        const lx = cx + (r + 34 + 20 * Math.abs(Math.cos(a))) * Math.cos(a);
        const ly = cy + (r + 34 + 16 * Math.abs(Math.sin(a))) * Math.sin(a);
        const anchor = Math.cos(a) > 0.3 ? 'start' : Math.cos(a) < -0.3 ? 'end' : 'middle';
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={(20 + 6 * lit) * k + 4} fill={mix('#141b29', c, 0.35 + 0.4 * lit)} stroke={c} strokeWidth={3} />
            <Txt x={lx} y={ly} size={28} weight={700} anchor={anchor} color={c === SOFT ? INK : mix(c, '#ffffff', 0.35)} opacity={labels * lit}>
              {s.name}
            </Txt>
          </g>
        );
      })}
      {frozen > 0.01 &&
        [0, 1, 2, 3, 4, 5].map((j) => {
          const a = (j / 6) * Math.PI * 2 + 0.3;
          const x = cx + r * Math.cos(a);
          const y = cy + r * Math.sin(a);
          return (
            <g key={j} stroke={ice} strokeWidth={2.5} opacity={frozen} strokeLinecap="round">
              <line x1={x - 8} x2={x + 8} y1={y} y2={y} />
              <line x1={x} x2={x} y1={y - 8} y2={y + 8} />
              <line x1={x - 6} x2={x + 6} y1={y - 6} y2={y + 6} />
              <line x1={x - 6} x2={x + 6} y1={y + 6} y2={y - 6} />
            </g>
          );
        })}
    </g>
  );
}

function Gate({ x, open, shut, color, op, glow = 0 }: { x: number; open: number; shut: number; color: string; op: number; glow?: number }) {
  if (op <= 0.01) return null;
  const h = 120 * op;
  const top = LY - 60;
  return (
    <g>
      {glow > 0.01 && <rect x={x - 26} y={top - 12} width={52} height={144} rx={12} fill={rgba(VIOLET, 0.25 * glow)} />}
      <rect x={x - 18} y={LY + 60 - h} width={8} height={h} rx={4} fill={color} />
      <rect x={x + 10} y={LY + 60 - h} width={8} height={h} rx={4} fill={color} />
      {/* the bar: down = closed, swung up = open */}
      <g transform={`rotate(${-80 * open} ${x - 14} ${top + 30})`} opacity={op}>
        <rect x={x - 22} y={top + 26} width={44 + 0 * open} height={10} rx={5} fill={color} />
      </g>
      {shut > 0.01 && <rect x={x - 30} y={LY - 8} width={60} height={16} rx={5} fill={RED} opacity={shut} stroke="#fecaca" strokeWidth={2} strokeDasharray="8 5" />}
    </g>
  );
}

function ReportPage({ x, y, n, op, glow = 0 }: { x: number; y: number; n: number; op: number; glow?: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      {glow > 0.01 && <rect x={x - 46} y={y - 56} width={92} height={112} rx={10} fill={rgba(VIOLET, 0.3 * glow)} />}
      <rect x={x - 34} y={y - 44} width={68} height={88} rx={6} fill="#1d2433" stroke={glow > 0.5 ? VIOLET_T : SOFT} strokeWidth={2.5} />
      <rect x={x - 24} y={y - 10} width={48} height={6} rx={3} fill={rgba(RED_T, 0.7)} />
      <rect x={x - 24} y={y + 4} width={36} height={6} rx={3} fill={rgba('#cbd5e1', 0.5)} />
      <rect x={x - 24} y={y + 18} width={42} height={6} rx={3} fill={rgba('#cbd5e1', 0.5)} />
      <Txt x={x} y={y - 26} size={24} weight={800} color={glow > 0.5 ? VIOLET_T : INK}>
        {n}
      </Txt>
    </g>
  );
}

function Chip({ x, y, text, color, op }: { x: number; y: number; text: string; color: string; op: number }) {
  if (op <= 0.01) return null;
  const w = text.length * 14 + 28;
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - 17} width={w} height={34} rx={17} fill={mix("#121826", color, 0.3)} stroke={color} strokeWidth={2.5} />
      <Txt x={x} y={y + 1} size={24} weight={700} color={INK}>
        {text}
      </Txt>
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // the ring: big, then small on the left; freezes
  const toSmall = win(T, W.notTab, 1.3, ease.move);
  const rcx = lerp(RING_BIG.x, RING_SMALL.x, toSmall);
  const rcy = lerp(RING_BIG.y, RING_SMALL.y, toSmall);
  const rr = lerp(RING_BIG.r, RING_SMALL.r, toSmall);
  const frozen = win(T, W.freezes, 0.8);
  const ringLabels = 1 - win(T, W.notTab - 0.4, 0.4);

  // line 0: the token's lap and the loop back
  const lapOn = win(T, W.top - 0.4, 0.4);
  let ang = lapAngle(T);
  const back = clamp01((T - W.loopsBack) / 1.3);
  const red = win(T, W.refuted, 0.3) * (1 - win(T, W.l1, 0.5));
  let tokX: number;
  let tokY: number;
  const verdictPt = { x: RING_BIG.x + RING_BIG.r * Math.cos(Math.PI * 1.1), y: RING_BIG.y + RING_BIG.r * Math.sin(Math.PI * 1.1) };
  const buildA = (-18 * Math.PI) / 180;
  const buildPt = { x: RING_BIG.x + RING_BIG.r * Math.cos(buildA), y: RING_BIG.y + RING_BIG.r * Math.sin(buildA) };
  if (T < W.loopsBack) {
    const a = (ang * Math.PI) / 180;
    tokX = rcx + rr * Math.cos(a);
    tokY = rcy + rr * Math.sin(a);
  } else if (T < W.l1 + 0.6) {
    const u = ease.move(back);
    tokX = lerp(verdictPt.x, buildPt.x, u);
    tokY = lerp(verdictPt.y, buildPt.y, u) - Math.sin(u * Math.PI) * 30;
  } else {
    // after the opening, a small token keeps lapping the small ring until it freezes
    ang = -18 + ((Math.min(T, W.freezes) - W.l1) * 60) % 360;
    const a = (ang * Math.PI) / 180;
    tokX = rcx + rr * Math.cos(a);
    tokY = rcy + rr * Math.sin(a);
  }
  const tokOp = lapOn;
  const backArrow = span(T, W.loopsBack, W.notTab - 0.3, 0.9, 0.4);
  const reportOn = win(T, W.report, 0.4) * (1 - win(T, W.notTab - 0.3, 0.4));
  const refLbl = span(T, W.loopsBack, W.notTab - 0.1, 0.4, 0.4);

  // the ledger
  const pipIn = (k: number) => win(T, W.meters + (k < 3 ? 0 : k < 6 ? 0.35 : k < 9 ? 0.7 : 1.05), 0.45, ease.pop);
  const burn = (k: number) => win(T, BURN[k], 0.3);
  const roundsLbl = Math.max(span(T, W.rounds, W.l3 - 0.2, 0.4, 0.4), win(T, W.roundsOf, 0.4));
  const gateIn = [win(T, W.roundEnds, 0.6, ease.move), win(T, W.sitsAgain - 0.3, 0.6, ease.move), win(T, W.nine - 0.2, 0.6, ease.move)];
  const gateLbl = span(T, W.roundEnds + 0.2, W.third, 0.4, 0.4);
  const numbersOn = 1 - Math.min(win(T, W.l3, 0.3) * (1 - win(T, W.l4, 0.3)) + win(T, W.l9 - 0.4, 0.3), 1);
  const pip4Shake = bump(T, W.simply + 0.4, 0.5);
  const gateOpen = [win(T, W.gateOpens, 0.6, ease.move), win(T, W.ten - 0.6, 0.6, ease.move), win(T, W.tenth - 0.22, 0.25, ease.move)];
  const gateGreen = [win(T, W.progressing, 0.4), win(T, W.ten - 0.6, 0.4), win(T, W.tenth - 0.22, 0.2)];
  const haltBar = span(T, W.halt - 0.3, W.ten - 0.6, 0.2, 0.4);

  // the judge
  const judgeIn = win(T, W.third, 0.6, ease.pop);
  const [jx] = seq(T, [GATES[0]], [[W.sitsAgain - 0.4, 1.0, [GATES[1]]]]);
  const judgeLbl = span(T, W.judge, W.l3 + 0.4, 0.4, 0.4);
  const ghosts = span(T, W.notBuilder - 0.3, W.successive - 0.6, 0.4, 0.5);
  const xB = win(T, W.notBuilder + 0.4, 0.3);
  const xC = win(T, W.notCritic + 0.4, 0.3);
  const pagesOut = 1 - win(T, W.l3, 0.5);
  const readLbl = span(T, W.successive, W.l3, 0.4, 0.4);
  const qLbl = span(T, W.question, W.renamed, 0.4, 0.4);

  // line 3: the scale
  const scaleIn = win(T, W.l3, 0.7) * (1 - win(T, W.l4 + 0.2, 0.5));
  const [tilt] = seq(T, [0], [
    [W.progress - 0.4, 0.9, [-9]],
    [W.spiral - 0.2, 0.9, [9]],
    [W.l4, 0.6, [0]],
  ]);
  const ta = (tilt * Math.PI) / 180;
  const PIV = { x: 650, y: 150 };
  const BH = 210;
  const lEnd = { x: PIV.x - BH * Math.cos(ta), y: PIV.y - BH * Math.sin(ta) };
  const rEnd = { x: PIV.x + BH * Math.cos(ta), y: PIV.y + BH * Math.sin(ta) };
  const glossLbl = span(T, W.invariant, W.deeper + 0.6, 0.4, 0.4);
  const leftChips = [
    { at: W.closed, text: 'closed' },
    { at: W.narrowed, text: 'narrowed' },
    { at: W.deeper, text: 'deeper' },
  ];
  const rightChips = [
    { at: W.renamed, text: 'renamed' },
    { at: W.repeated, text: 'repeated' },
  ];

  // line 4
  const progTag = span(T, W.progressing, W.sitsAgain - 0.4, 0.4, 0.4);
  const flags = [W.three9, W.six9, W.nine].map((t) => win(T, t, 0.35, ease.pop));
  const sitsLbl = span(T, W.check, W.halt - 0.4, 0.4, 0.4);

  // line 5–6
  const haltLbl = span(T, W.halt, W.ten - 0.6, 0.3, 0.4);
  const ceilingBar = win(T, W.ten, 0.6, ease.move);
  const ceilLbl = span(T, W.ceiling, W.l6 - 0.9, 0.4, 0.4);
  const split = win(T, W.splits, 0.8, ease.move);
  const splitLbl = span(T, W.tenth + 0.3, W.splitFails - 0.3, 0.4, 0.3);
  const pip10Gone = win(T, W.splits, 0.4);
  const kidsOut = 1 - win(T, W.l7 + 0.3, 0.6);
  const path1 = win(T, W.splitFails, 0.7, ease.draw);
  const path2 = win(T, W.cannot, 0.7, ease.draw);
  const doorIn = win(T, W.l6, 0.5);
  const doorShut = win(T, W.stops, 0.35, ease.enter);
  const stopSign = win(T, W.uncertain, 0.4, ease.pop);
  const doorOut = 1 - win(T, W.lands + 0.2, 0.6, ease.move);
  const pathLbl1 = span(T, W.splitFails + 0.2, W.l7, 0.4, 0.4);
  const pathLbl2 = span(T, W.cannot + 0.2, W.l7, 0.4, 0.4);

  // line 7: the status panel
  const panelIn = win(T, W.lands, 0.6, ease.move);
  const flipped = win(T, W.invalid, 0.4);
  const reasonLbl = win(T, W.writes, 0.4);
  const commitLbl = win(T, W.commits, 0.4);

  // line 8
  const humanOn = span(T, W.loud - 0.2, W.l9, 0.5, 0.6);
  const lamp = 0.6 + 0.4 * Math.sin(T * 7);
  const resumeArrow = span(T, W.resume - 0.3, W.l9, 0.5, 0.6);
  const resumeX = win(T, W.resume + 0.5, 0.3);
  const bypass = span(T, W.route - 0.3, W.l9, 0.6, 0.6);
  const bypassX = win(T, W.route + 0.6, 0.3);

  // line 9
  const groupGlow = (g: number) => bump(T, W.roundsOf + 0.15 + g * 0.25, 0.4);
  const judgeGlow = Math.max(bump(T, W.judgeBetween + 0.3, 0.6), win(T, W.judgeBetween, 0.5) * 0.4);
  const capGlow = win(T, W.cap, 0.5);
  const judgeLbl9 = win(T, W.judgeBetween, 0.4);
  const capLbl = win(T, W.cap, 0.4);
  const stuck = win(T, W.stuck, 0.5);
  const lowerU = win(T, W.lowering - 0.3, 0.9, ease.move);
  const lowerOn = win(T, W.lowering - 0.5, 0.4);
  const lowerX = win(T, W.bar, 0.35);

  return (
    <g>
      {/* ── the ring ── */}
      <Ring cx={rcx} cy={rcy} r={rr} op={win(T, 0, 0.5)} frozen={frozen} labels={ringLabels} T={T} />
      {backArrow > 0.01 && (
        <g opacity={backArrow}>
          <path d={`M ${verdictPt.x + 20} ${verdictPt.y} Q ${RING_BIG.x} ${verdictPt.y - 50} ${buildPt.x - 24} ${buildPt.y}`} fill="none" stroke={RED_T} strokeWidth={4} strokeDasharray={420} strokeDashoffset={420 * (1 - win(T, W.loopsBack, 0.9, ease.draw))} />
          <path d={`M ${buildPt.x - 40} ${buildPt.y - 12} L ${buildPt.x - 20} ${buildPt.y} L ${buildPt.x - 40} ${buildPt.y + 12} Z`} fill={RED_T} opacity={win(T, W.loopsBack + 0.8, 0.3)} />
        </g>
      )}
      <Txt x={RING_BIG.x} y={RING_BIG.y + 32} size={30} weight={800} color={RED_T} opacity={refLbl}>
        refuted → back
      </Txt>
      <Txt x={RING_BIG.x} y={RING_BIG.y + 70} size={26} weight={600} color={SOFT} opacity={win(T, W.report, 0.4) * refLbl}>
        with the report
      </Txt>
      {tokOp > 0.01 && (
        <g opacity={tokOp}>
          <circle cx={tokX} cy={tokY} r={22 * (rr / RING_BIG.r) + 4} fill={rgba(red > 0.5 ? RED : MAG_HI, 0.25)} />
          <circle cx={tokX} cy={tokY} r={12 * (rr / RING_BIG.r) + 3} fill={mix(frozen > 0.5 ? '#a9c6e6' : INK, RED, red)} />
          {reportOn > 0.01 && (
            <g opacity={reportOn} transform={`translate(${tokX + 18} ${tokY - 44})`}>
              <rect x={-14} y={-18} width={28} height={36} rx={4} fill="#1d2433" stroke={SOFT} strokeWidth={2} />
              <rect x={-8} y={-6} width={16} height={4} rx={2} fill={RED_T} />
              <rect x={-8} y={2} width={12} height={4} rx={2} fill={SOFT} />
            </g>
          )}
        </g>
      )}

      {/* ── the ledger ── */}
      {PIPS.map((x, k) => {
        const u = pipIn(k);
        if (u <= 0.01) return null;
        const g = k < 3 ? 0 : k < 6 ? 1 : k < 9 ? 2 : 3;
        const shake = k === 3 ? Math.sin(T * 40) * 5 * pip4Shake : 0;
        if (k === 9 && pip10Gone > 0.99) return null;
        return (
          <g key={k} transform={`translate(${x + shake} ${LY}) scale(${u}) translate(${-x} ${-LY})`} opacity={k === 9 ? 1 - pip10Gone : 1}>
            {groupGlow(g) > 0.01 && <circle cx={x} cy={LY} r={42} fill={rgba(VIOLET_T, 0.25 * groupGlow(g))} />}
            <AttemptPip x={x} y={LY} r={27} burn={burn(k)} label={numbersOn > 0.5 ? String(k + 1) : undefined} />
          </g>
        );
      })}
      {pip10Gone > 0.01 && (
        <g opacity={pip10Gone}>
          <circle cx={PIPS[9]} cy={LY} r={27} fill="none" stroke="#7b8aa3" strokeWidth={3} strokeDasharray="6 6" />
        </g>
      )}
      <Txt x={520} y={372} size={30} weight={700} color={INK} opacity={roundsLbl}>
        rounds of 3
      </Txt>
      {GATES.map((x, k) => {
        const c = gateGreen[k] > 0.5 ? GREEN : '#8b96ab';
        return <Gate key={k} x={x} open={gateOpen[k]} shut={k === 1 ? haltBar : 0} color={c} op={gateIn[k]} glow={judgeGlow} />;
      })}
      <Txt x={GATES[0]} y={338} size={28} weight={700} color={SOFT} opacity={gateLbl}>
        gate
      </Txt>
      {flags.map((u, k) =>
        u > 0.01 ? (
          <g key={k} opacity={u} transform={`translate(${GATES[k] + 22} ${LY - 64})`}>
            <line x1={0} y1={0} x2={0} y2={-34} stroke={VIOLET_T} strokeWidth={3} />
            <path d="M 0 -34 L 22 -27 L 0 -19 Z" fill={VIOLET} />
          </g>
        ) : null,
      )}
      {/* the ceiling over attempt 10 */}
      {ceilingBar > 0.01 && (
        <g>
          <rect x={PIPS[9] - 30} y={LY - 52} width={62 * ceilingBar} height={10} rx={5} fill={mix('#c4b5fd', '#f5f3ff', capGlow)} />
          {capGlow > 0.01 && <rect x={PIPS[9] - 36} y={LY - 58} width={74} height={22} rx={10} fill={rgba(VIOLET, 0.3 * capGlow)} />}
        </g>
      )}
      <Txt x={1216} y={292} size={28} weight={700} anchor="end" color={VIOLET_T} opacity={ceilLbl}>
        10 = ceiling for one task shape
      </Txt>

      {/* ── the judge ── */}
      {judgeIn > 0.01 && (
        <g>
          <Glow x={jx} y={JUDGE_Y} r={90} color={VIOLET} opacity={judgeGlow} />
          <JudgeToken x={jx} y={JUDGE_Y - (1 - judgeIn) * 50} r={28} opacity={judgeIn} />
          <Txt x={jx + 44} y={JUDGE_Y + 2} size={28} weight={700} anchor="start" color={VIOLET_T} opacity={judgeLbl}>
            progress judge
          </Txt>
        </g>
      )}
      {ghosts > 0.01 && (
        <g opacity={ghosts}>
          <BuilderToken uid={`${UID}-gb`} x={480} y={230} r={34} dim={0.55} />
          <Cross x={480} y={230} size={56} opacity={xB} />
          <CriticToken uid={`${UID}-gc`} x={820} y={230} r={36} dim={0.55} />
          <Cross x={820} y={230} size={56} opacity={xC} />
        </g>
      )}
      {[0, 1, 2].map((k) => {
        const u = win(T, W.successive - 0.2 + k * 0.25, 0.7, ease.move);
        if (u <= 0.01) return null;
        const j = 2 - k; // draw 3 first so page 1 lands on top
        const uj = win(T, W.successive - 0.2 + j * 0.25, 0.7, ease.move);
        return (
          <ReportPage
            key={j}
            x={lerp(PIPS[j], 650 + j * 14, uj)}
            y={lerp(LY, 205 + j * 12, uj)}
            n={j + 1}
            op={Math.min(1, uj * 3) * pagesOut}
            glow={j === 0 ? win(T, W.oldest, 0.4) : 0}
          />
        );
      })}
      <Txt x={650} y={112} size={26} weight={600} color={SOFT} opacity={readLbl}>
        reads the verdicts, oldest first
      </Txt>
      <Txt x={700} y={70} size={32} weight={800} color={VIOLET_T} opacity={qLbl}>
        one question: converging?
      </Txt>

      {/* ── line 3: converging or a death spiral ── */}
      {scaleIn > 0.01 && (
        <g opacity={scaleIn}>
          <line x1={PIV.x} x2={PIV.x} y1={PIV.y} y2={JUDGE_Y - 30} stroke="#a8b3c5" strokeWidth={6} />
          <line x1={lEnd.x} y1={lEnd.y} x2={rEnd.x} y2={rEnd.y} stroke="#c4cddb" strokeWidth={8} strokeLinecap="round" />
          <circle cx={PIV.x} cy={PIV.y} r={10} fill="#d9e0ea" />
          {[
            { e: lEnd, c: GREEN, chips: leftChips, name: 'progress', at: W.progress, nameC: GREEN_T },
            { e: rEnd, c: RED, chips: rightChips, name: 'death spiral', at: W.spiral, nameC: RED_T },
          ].map((p, k) => (
            <g key={k}>
              <line x1={p.e.x} y1={p.e.y} x2={p.e.x} y2={p.e.y + 128} stroke="#c4cddb" strokeWidth={3} />
              <path d={`M ${p.e.x - 80} ${p.e.y + 126} Q ${p.e.x} ${p.e.y + 156} ${p.e.x + 80} ${p.e.y + 126} Z`} fill={rgba(p.c, 0.3)} stroke={p.c} strokeWidth={3} />
              {p.chips.map((c, j) => (
                <Chip key={j} x={p.e.x} y={p.e.y + 106 - j * 36} text={c.text} color={p.c} op={win(T, c.at, 0.4, ease.pop)} />
              ))}
              <Txt x={p.e.x} y={p.e.y + 176} size={30} weight={800} color={p.nameC} opacity={win(T, p.at, 0.4)}>
                {p.name}
              </Txt>
            </g>
          ))}
        </g>
      )}
      <Txt x={70} y={70} size={24} weight={600} anchor="start" color={SOFT} opacity={glossLbl}>
        invariant = a rule true in every case
      </Txt>

      {/* ── line 4: the ruling ── */}
      {progTag > 0.01 && (
        <g opacity={progTag}>
          <rect x={GATES[0] - 86} y={JUDGE_Y - 76} width={172} height={36} rx={18} fill={rgba(GREEN, 0.2)} stroke={GREEN} strokeWidth={2.5} />
          <Txt x={GATES[0]} y={JUDGE_Y - 57} size={26} weight={800} color={GREEN_T}>
            progressing
          </Txt>
        </g>
      )}
      <Txt x={GATES[1]} y={JUDGE_Y - 60} size={30} weight={700} color={VIOLET_T} opacity={sitsLbl}>
        judge sits after 3 · 6 · 9
      </Txt>
      <Txt x={GATES[1]} y={JUDGE_Y - 60} size={30} weight={800} color={RED_T} opacity={haltLbl}>
        other ruling = halt
      </Txt>

      {/* ── line 5–6: the split and the stop ── */}
      {split > 0.01 && kidsOut > 0.01 && (
        <g opacity={kidsOut}>
          {KIDS.map((kx, k) => {
            const x = lerp(PIPS[9], kx, split);
            const y = lerp(LY, KID_Y, split);
            return (
              <g key={k} transform={`rotate(${(1 - split) * (k - 1) * 30} ${x} ${y})`}>
                <rect x={x - 32} y={y - 22} width={64} height={44} rx={8} fill="#1d2433" stroke={SOFT} strokeWidth={2.5} />
                <rect x={x - 20} y={y - 6} width={40} height={6} rx={3} fill={rgba('#cbd5e1', 0.6)} />
              </g>
            );
          })}
        </g>
      )}
      <Txt x={1216} y={130} size={28} weight={700} anchor="end" color={INK} opacity={splitLbl}>
        10th failure: split the task
      </Txt>
      {doorIn * doorOut > 0.01 && (
        <g opacity={doorIn * doorOut} transform={`translate(${DOOR.x} ${DOOR.y}) scale(${1 + (1 - doorOut) * 0.8}) translate(${-DOOR.x} ${-DOOR.y})`}>
          {path1 > 0.01 && <path d={`M ${KIDS[0] - 34} ${KID_Y - 10} Q 920 110 ${DOOR.x + 44} ${DOOR.y - 30}`} fill="none" stroke={RED_T} strokeWidth={4} strokeDasharray={260} strokeDashoffset={260 * (1 - path1)} />}
          {path2 > 0.01 && <path d={`M ${KIDS[0] - 34} ${KID_Y + 10} Q 920 290 ${DOOR.x + 44} ${DOOR.y + 30}`} fill="none" stroke={RED_T} strokeWidth={4} strokeDasharray={260} strokeDashoffset={260 * (1 - path2)} />}
          <rect x={DOOR.x - 44} y={DOOR.y - 66} width={88} height={132} rx={6} fill="#1a1216" stroke={RED} strokeWidth={4} />
          <g transform={`translate(${DOOR.x - 40} 0) scale(${lerp(0.25, 1, doorShut)} 1) translate(${-(DOOR.x - 40)} 0)`}>
            <rect x={DOOR.x - 40} y={DOOR.y - 62} width={80} height={124} rx={4} fill={mix('#3b1c22', RED, 0.55)} />
            <circle cx={DOOR.x + 26} cy={DOOR.y + 4} r={5} fill="#fecaca" />
          </g>
          {stopSign > 0.01 && (
            <g opacity={stopSign} transform={`translate(${DOOR.x} ${DOOR.y - 104}) scale(${0.6 + 0.4 * stopSign})`}>
              <polygon points="-14,-34 14,-34 34,-14 34,14 14,34 -14,34 -34,14 -34,-14" fill={RED} stroke="#fff" strokeWidth={3} />
              <Txt x={0} y={1} size={20} weight={900} color="#fff">
                STOP
              </Txt>
            </g>
          )}
        </g>
      )}
      <Txt x={1000} y={98} size={26} weight={700} anchor="middle" color={RED_T} opacity={pathLbl1 * doorOut}>
        split fails → stop
      </Txt>
      <Txt x={1040} y={292} size={26} weight={700} anchor="middle" color={RED_T} opacity={pathLbl2 * doorOut}>
        unproven → stop
      </Txt>

      {/* ── line 7: the status panel ── */}
      {panelIn > 0.01 && (
        <g opacity={panelIn}>
          <Glow x={PANEL.x + PANEL.w / 2} y={PANEL.y + PANEL.h / 2} r={260} color={RED} opacity={flipped * (0.45 + 0.35 * Math.sin(T * 2.4))} />
          <rect x={PANEL.x} y={PANEL.y + (1 - panelIn) * 20} width={PANEL.w} height={PANEL.h} rx={14} fill="#151b28" stroke={flipped > 0.5 ? RED : '#7b879c'} strokeWidth={3.5} />
          <Txt x={PANEL.x + 22} y={PANEL.y + 28} size={24} weight={600} anchor="start" color={SOFT} opacity={1 - stuck * 0}>
            project
          </Txt>
          <Txt x={PANEL.x + PANEL.w / 2} y={PANEL.y + 76} size={44} weight={800} color={INK} opacity={1 - flipped}>
            building
          </Txt>
          <Txt x={PANEL.x + PANEL.w / 2} y={PANEL.y + 76} size={44} weight={800} color={RED_T} opacity={flipped}>
            invalid loop
          </Txt>
          <Txt x={PANEL.x + 22} y={PANEL.y + 122} size={26} weight={600} anchor="start" color={SOFT} opacity={reasonLbl * (1 - stuck)}>
            reason written
          </Txt>
          <Txt x={PANEL.x + 22} y={PANEL.y + 122} size={28} weight={700} anchor="start" italic color={INK} opacity={stuck}>
            “I am stuck”, in writing
          </Txt>
          {commitLbl > 0.01 && (
            <g opacity={commitLbl}>
              <circle cx={PANEL.x + 36} cy={PANEL.y + 158} r={13} fill={GREEN} />
              <path d={`M ${PANEL.x + 29} ${PANEL.y + 158} l 5 5 l 9 -10`} fill="none" stroke="#06281c" strokeWidth={3} />
              <Txt x={PANEL.x + 58} y={PANEL.y + 159} size={24} weight={700} anchor="start" color={GREEN_T}>
                committed
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── line 8: a loud stop for a human ── */}
      {humanOn > 0.01 && (
        <g opacity={humanOn}>
          <Glow x={1110} y={92} r={110} color={RED} opacity={lamp} />
          <circle cx={1110} cy={92} r={18} fill={RED} opacity={0.7 + 0.3 * lamp} stroke="#fecaca" strokeWidth={3} />
          <rect x={1096} y={108} width={28} height={10} rx={3} fill="#4b5466" />
          <Person x={1110} y={196} s={1} color={INK} />
          <Txt x={1110} y={258} size={28} weight={700} color={INK}>
            a loud stop
          </Txt>
          <Txt x={1110} y={292} size={28} weight={700} color={INK}>
            for a human
          </Txt>
        </g>
      )}
      {resumeArrow > 0.01 && (
        <g opacity={resumeArrow}>
          <path d={`M ${PANEL.x - 6} ${PANEL.y + 110} Q 470 270 ${RING_SMALL.x + RING_SMALL.r + 14} ${RING_SMALL.y - 30}`} fill="none" stroke={SOFT} strokeWidth={4} strokeDasharray="10 7" />
          <path d={`M ${RING_SMALL.x + RING_SMALL.r + 6} ${RING_SMALL.y - 44} L ${RING_SMALL.x + RING_SMALL.r + 10} ${RING_SMALL.y - 22} L ${RING_SMALL.x + RING_SMALL.r + 30} ${RING_SMALL.y - 34} Z`} fill={SOFT} />
          <Cross x={480} y={248} size={48} opacity={resumeX} />
          <Txt x={470} y={300} size={26} weight={700} color={RED_T} opacity={resumeX}>
            never resumes itself
          </Txt>
        </g>
      )}
      {bypass > 0.01 && (
        <g opacity={bypass}>
          <path d={`M ${PANEL.x + 10} ${PANEL.y + PANEL.h + 20} C ${PANEL.x - 70} 40 ${PANEL.x + PANEL.w + 70} 40 ${PANEL.x + PANEL.w - 10} ${PANEL.y + PANEL.h + 20}`} fill="none" stroke={SOFT} strokeWidth={4} strokeDasharray="10 7" />
          <Cross x={PANEL.x + PANEL.w / 2} y={62} size={44} opacity={bypassX} />
          <Txt x={PANEL.x + PANEL.w / 2} y={PANEL.y + PANEL.h + 22} size={26} weight={700} color={RED_T} opacity={bypassX}>
            never routes around it
          </Txt>
        </g>
      )}

      {/* ── line 9: the summary ── */}
      <Txt x={GATES[1]} y={JUDGE_Y - 46} size={28} weight={700} color={VIOLET_T} opacity={judgeLbl9}>
        a judge between rounds
      </Txt>
      <Txt x={1216} y={LY - 120} size={28} weight={700} anchor="end" color={VIOLET_T} opacity={capLbl}>
        a cap of 10
      </Txt>
      {lowerOn > 0.01 && (
        <g opacity={lowerOn}>
          <rect x={380} y={110} width={8} height={170} rx={4} fill="#8b96ab" />
          <rect x={560} y={110} width={8} height={170} rx={4} fill="#8b96ab" />
          <rect x={376} y={lerp(130, 250, lowerU)} width={196} height={10} rx={5} fill={INK} />
          <Txt x={474} y={92} size={26} weight={700} color={SOFT}>
            lowering the bar
          </Txt>
          <Cross x={474} y={196} size={120} width={12} opacity={lowerX} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
