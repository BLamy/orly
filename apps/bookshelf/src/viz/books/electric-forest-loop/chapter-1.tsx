// The Electric Forest Loop, chapter 1: the claim card "it works" floats, is weighed against a bug report, read by a
// reviewer who can only agree, then unrolls its evidence into a recording tape, is pinned to one moment of it, and is
// stamped verified by the critic alone.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BLUE_T,
  BuilderToken,
  CARD_H,
  CARD_W,
  ClaimCard,
  Cross,
  CriticToken,
  DiffPage,
  Eye,
  FolderShape,
  GREEN,
  GREEN_T,
  GREY,
  Glow,
  INK,
  JudgeToken,
  MAG_HI,
  MAG_T,
  Pin,
  PlainToken,
  RED,
  RED_T,
  SOFT,
  Stamp,
  TAPE_H,
  TEAL,
  TEAL_D,
  TEAL_T,
  Tape,
  Tick,
  Txt,
  VIOLET,
  VIOLET_T,
  bump,
  clamp01,
  lerp,
  rgba,
  seq,
  span,
  tickX,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'electric-forest-loop-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const W = {
  finishes: voice.on(0, 'finishes'),
  tests: voice.on(0, 'runs its tests'),
  reports: voice.on(0, 'reports back'),
  itWorks: voice.on(0, 'it works'),
  two: voice.on(0, 'Two'),
  words: voice.on(0, 'words'),
  lifting: voice.on(0, 'lot of lifting'),
  end0: voice.end(0),
  l1: voice.at(1),
  asym: voice.on(1, 'asymmetry'),
  bug: voice.on(1, 'bug report'),
  cheap: voice.on(1, 'cheap'),
  worst: voice.on(1, 'worst case'),
  look: voice.on(1, 'look'),
  fine: voice.on(1, 'fine'),
  expensive: voice.on(1, 'expensive'),
  end1: voice.end(1),
  l2: voice.at(2),
  review: voice.on(2, 'code review'),
  reviewer: voice.on(2, 'reviewer'),
  reads: voice.on(2, 'reads'),
  story: voice.on(2, 'diff tells'),
  agree: voice.on(2, 'only agree'),
  end2: voice.end(2),
  edge: voice.on(3, 'edge case'),
  race: voice.on(3, 'race'),
  path: voice.on(3, 'code path'),
  slips: voice.on(3, 'slips'),
  end3: voice.end(3),
  l4: voice.at(4),
  satisfied: voice.on(4, 'builder being satisfied'),
  claim: voice.on(4, 'claim'),
  recording: voice.on(4, 'deterministic recording'),
  run: voice.on(4, 'run'),
  evidence: voice.on(4, 'evidence'),
  end4: voice.end(4),
  l5: voice.at(5),
  whole: voice.on(5, 'whole session'),
  captured: voice.on(5, 'captured'),
  replay: voice.on(5, 'replay'),
  log: voice.on(5, 'event log'),
  itself: voice.on(5, 'writes about itself'),
  click: voice.on(5, 'click'),
  request: voice.on(5, 'request'),
  state: voice.on(5, 'state change'),
  end5: voice.end(5),
  l6: voice.at(6),
  tied: voice.on(6, 'tied'),
  point: voice.on(6, 'point'),
  jump: voice.on(6, 'jump'),
  here: voice.on(6, 'here is the exact moment'),
  end6: voice.end(6),
  l7: voice.at(7),
  builder: voice.on(7, 'builder'),
  implements: voice.on(7, 'implements'),
  records: voice.on(7, 'records'),
  critic: voice.on(7, 'critic'),
  fresh: voice.on(7, 'fresh session'),
  brk: voice.on(7, 'break'),
  third: voice.on(7, 'judge'),
  end7: voice.end(7),
  l8: voice.at(8),
  only: voice.on(8, 'Only the critic'),
  verified: voice.on(8, 'verified'),
  builder8: voice.on(8, 'builder'),
  manager: voice.on(8, 'manager'),
  second: voice.on(8, 'second opinion'),
  diff8: voice.on(8, 'diff'),
  oneWho: voice.on(8, 'The one who'),
  attacked: voice.on(8, 'attacked'),
  end8: voice.end(8),
  l9: voice.at(9),
  workshop: voice.on(9, 'workshop'),
  attack: voice.on(9, 'attack'),
  budget: voice.on(9, 'budget'),
};

// ── geometry worked out once ───────────────────────────────────────────────
const PIVOT = { x: 640, y: 175 };
const BEAM = 354;
const HANG = 30; // rod from beam end to card top
const SK = 0.72; // card size on the scale

const TAPE_Y = 400;
const ORIGIN = 60; // where tick 0 sits before scrolling
const TAPE_TOP = TAPE_Y - TAPE_H / 2;

// The tape scrolls steadily, then eases to a stop with tick PIN_TICK under the card at x = 640.
const PIN_TICK = 21;
const S_STOP = PIN_TICK * 52 + 26 + ORIGIN - 640;
const SCROLL_T0 = W.whole;
const SCROLL_T1 = W.tied - 0.9;
const SCROLL_EASE = 1.5; // cubic-out: starting slope is 3·Δ/dur, matched to the steady speed
const SPEED = S_STOP / (SCROLL_T1 - SCROLL_T0 + SCROLL_EASE / 3);
const S_LINEAR_END = SPEED * (SCROLL_T1 - SCROLL_T0);
const SHIFT9 = 200; // in the last line the card and its tick move 200 px to the left

function scrollAt(T: number): number {
  if (T <= SCROLL_T0) return 0;
  if (T <= SCROLL_T1) return SPEED * (T - SCROLL_T0);
  const u = clamp01((T - SCROLL_T1) / SCROLL_EASE);
  const base = S_LINEAR_END + (S_STOP - S_LINEAR_END) * ease.enter(u);
  return base + SHIFT9 * win(T, W.l9 + 0.1, 1.4, ease.move);
}

/** the tick nearest to x at time T */
const tickNear = (x: number, T: number) => Math.round((x - ORIGIN - 26 + scrollAt(T)) / 52);
const EVENTS = [
  { at: W.click, text: 'click', i: tickNear(640, W.click) },
  { at: W.request, text: 'request', i: tickNear(830, W.request) },
  { at: W.state, text: 'state change', i: tickNear(1040, W.state) },
];

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── small parts ────────────────────────────────────────────────────────────
function BugCard({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const w = CARD_W * SK;
  const h = CARD_H * SK;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill="#1d2330" stroke="#cbd5e1" strokeWidth={2.5} />
      <g transform={`translate(${x - w / 2 + 40} ${y})`} stroke="#cbd5e1" strokeWidth={3} strokeLinecap="round" fill="none">
        <ellipse cx={0} cy={2} rx={11} ry={15} fill="rgba(203,213,225,0.25)" />
        <line x1={-11} y1={-4} x2={-20} y2={-10} />
        <line x1={11} y1={-4} x2={20} y2={-10} />
        <line x1={-11} y1={8} x2={-20} y2={14} />
        <line x1={11} y1={8} x2={20} y2={14} />
        <line x1={-4} y1={-14} x2={-8} y2={-22} />
        <line x1={4} y1={-14} x2={8} y2={-22} />
      </g>
      <Txt x={x + 22} y={y + 2} size={36} weight={700} color={INK}>
        bug report
      </Txt>
    </g>
  );
}

function EvidenceCard({ x, y, opacity, scroll }: { x: number; y: number; opacity: number; scroll: number }) {
  if (opacity <= 0.01) return null;
  const w = CARD_W;
  const h = CARD_H;
  const holes: number[] = [];
  for (let k = 0; k < 13; k++) holes.push(x - w / 2 + 22 + ((k * 26 + scroll) % (w - 40)));
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${UID}-ev`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#11524c" />
          <stop offset="1" stopColor="#0a2f2c" />
        </linearGradient>
        <clipPath id={`${UID}-evclip`}>
          <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={26} />
        </clipPath>
      </defs>
      <ellipse cx={x} cy={y} rx={w * 0.7} ry={h * 0.85} fill={rgba(TEAL, 0.06)} />
      <rect x={x - w / 2} y={y - h / 2 + 12} width={w} height={h} rx={26} fill={TEAL_D} />
      <ellipse cx={x} cy={y + h / 2 + 34} rx={w * 0.45} ry={11} fill="rgba(0,0,0,0.45)" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={26} fill={`url(#${UID}-ev)`} stroke={TEAL} strokeWidth={6} />
      <g clipPath={`url(#${UID}-evclip)`}>
        <rect x={x - w / 2} y={y - 40} width={w} height={80} fill="#0b2624" stroke={rgba(TEAL, 0.7)} strokeWidth={2} />
        {holes.map((hx, k) => (
          <g key={k}>
            <rect x={hx - 6} y={y - 36} width={12} height={8} rx={2} fill={rgba(TEAL, 0.6)} />
            <rect x={hx - 6} y={y + 28} width={12} height={8} rx={2} fill={rgba(TEAL, 0.6)} />
          </g>
        ))}
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <rect key={k} x={x - w / 2 + 26 + k * 54} y={y - 20} width={40} height={40} rx={5} fill="#1b3a3a" stroke={rgba(TEAL, 0.6)} strokeWidth={1.5} />
        ))}
      </g>
      <path d={`M ${x - 16} ${y - 20} L ${x + 22} ${y} L ${x - 16} ${y + 20} Z`} fill={TEAL_T} />
    </g>
  );
}

/** the three things a diff never mentions */
function EdgeGlyph({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 26} y={y - 26} width={52} height={52} rx={6} fill="none" stroke={GREY} strokeWidth={3} />
      <circle cx={x + 26} cy={y - 26} r={9} fill={RED} />
      <circle cx={x + 26} cy={y - 26} r={16} fill={rgba(RED, 0.25)} />
    </g>
  );
}
function RaceGlyph({ x, y, T }: { x: number; y: number; T: number }) {
  const j = 4 * Math.sin(T * 9);
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <line x1={x - 52} y1={y} x2={x - 12 + j} y2={y} stroke={GREY} strokeWidth={5} />
      <path d={`M ${x - 22 + j} ${y - 10} L ${x - 10 + j} ${y} L ${x - 22 + j} ${y + 10}`} fill="none" stroke={GREY} strokeWidth={5} />
      <line x1={x + 52} y1={y} x2={x + 12 - j} y2={y} stroke={GREY} strokeWidth={5} />
      <path d={`M ${x + 22 - j} ${y - 10} L ${x + 10 - j} ${y} L ${x + 22 - j} ${y + 10}`} fill="none" stroke={GREY} strokeWidth={5} />
      <circle cx={x} cy={y} r={14} fill={rgba(RED, 0.3)} />
      <path d={`M ${x} ${y - 13} L ${x + 4} ${y - 4} L ${x + 13} ${y} L ${x + 4} ${y + 4} L ${x} ${y + 13} L ${x - 4} ${y + 4} L ${x - 13} ${y} L ${x - 4} ${y - 4} Z`} fill={RED} />
    </g>
  );
}
function PathGlyph({ x, y }: { x: number; y: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={`M ${x - 50} ${y + 14} L ${x - 14} ${y + 14}`} stroke={GREY} strokeWidth={5} />
      <path d={`M ${x - 14} ${y + 14} Q ${x + 6} ${y + 14} ${x + 14} ${y - 6} L ${x + 34} ${y - 18}`} stroke={GREY} strokeWidth={4} strokeDasharray="6 7" />
      <circle cx={x + 44} cy={y - 22} r={9} stroke={RED} strokeWidth={4} />
      <path d={`M ${x - 14} ${y + 14} L ${x + 50} ${y + 14}`} stroke={GREY} strokeWidth={5} />
    </g>
  );
}

function Signpost({ y, word, color, icon, u }: { y: number; word: string; color: string; icon: 'folder' | 'lens' | 'pips'; u: number }) {
  if (u <= 0.01) return null;
  const x0 = 905 + (1 - u) * 60;
  const x1 = x0 + 300;
  const h = 76;
  return (
    <g opacity={u}>
      <path d={`M ${x0} ${y - h / 2 + 10} Q ${x0} ${y - h / 2} ${x0 + 10} ${y - h / 2} L ${x1 - 30} ${y - h / 2} L ${x1} ${y} L ${x1 - 30} ${y + h / 2} L ${x0 + 10} ${y + h / 2} Q ${x0} ${y + h / 2} ${x0} ${y + h / 2 - 10} Z`} fill={rgba(color, 0.12)} stroke={color} strokeWidth={3} />
      {icon === 'folder' && <FolderShape x={x0 + 18} y={y - 18} w={48} h={36} stroke={color} fill={rgba(color, 0.2)} tab="" />}
      {icon === 'lens' && (
        <g stroke={color} strokeWidth={5} fill="none" strokeLinecap="round">
          <circle cx={x0 + 38} cy={y - 4} r={13} />
          <line x1={x0 + 48} y1={y + 6} x2={x0 + 60} y2={y + 18} />
        </g>
      )}
      {icon === 'pips' && [0, 1, 2].map((k) => <circle key={k} cx={x0 + 26 + k * 16} cy={y} r={6} fill={k < 2 ? color : 'none'} stroke={color} strokeWidth={2.5} />)}
      <Txt x={x0 + 84} y={y + 2} size={36} weight={700} anchor="start" color={INK}>
        {word}
      </Txt>
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // the card's free path, and the scale it hangs on in line 1
  const [fx, fy, fk, fsag] = seq(T, [740, 300, 1, 0], [
    [W.lifting, 1.0, [740, 322, 1, 14]],
    [W.l2, 1.2, [250, 230, 0.7, 0]],
    [W.l4, 1.2, [370, 262, 1, 0]],
    [W.l5, 1.2, [240, 132, 0.6, 0]],
    [W.l6, 1.3, [640, 140, 0.8, 0]],
    [W.l9 + 0.1, 1.4, [440, 150, 0.8, 0]],
  ]);
  const [theta] = seq(T, [0], [
    [W.asym + 0.3, 1.4, [14]],
    [W.bug + 0.4, 0.9, [9], ease.pop],
  ]);
  const th = (theta * Math.PI) / 180;
  const rEnd = { x: PIVOT.x + BEAM * Math.cos(th), y: PIVOT.y + BEAM * Math.sin(th) };
  const lEnd = { x: PIVOT.x - BEAM * Math.cos(th), y: PIVOT.y - BEAM * Math.sin(th) };
  const hangY = (e: { y: number }) => e.y + HANG + (CARD_H * SK) / 2;
  const onScale = Math.min(win(T, W.asym - 0.4, 1.2, ease.move), 1 - win(T, W.l2, 1.2, ease.move));
  const scaleOp = win(T, W.l1, 0.8) * (1 - win(T, W.end1 + 0.35, 0.6, ease.move));

  const wob = 1 - win(T, W.point, 1.4, ease.move);
  const cx = lerp(fx, rEnd.x, onScale);
  const cy = lerp(fy, hangY(rEnd), onScale) + wob * 5 * Math.sin(T * 1.4 + 0.5);
  const ck = lerp(fk, SK, onScale);
  const sag = lerp(fsag, 10, onScale) * (1 - win(T, W.l2, 1, ease.move));
  const breakFlash = bump(T, W.brk + 0.3, 0.6);
  const rot = wob * 2.2 * Math.sin(T * 2.1);
  const cardOp = 0.4 * win(T, 0.0, 0.4) + 0.6 * win(T, W.reports, 0.7);
  const split = win(T, W.two, 0.5, ease.move) * (1 - win(T, W.lifting, 0.8, ease.move));

  // line 0: the agent
  const agentOp = span(T, 0, W.end0 + 0.3, 0.4, 0.6);
  const swingOn = clamp01((T - W.finishes) / 0.2) * (1 - clamp01((T - W.tests + 0.1) / 0.2));
  const swing = -40 * Math.max(0, Math.sin((T - W.finishes) * 8)) * swingOn;
  const ripple = clamp01((T - W.tests) / 1.1);
  const report = clamp01((T - W.reports) / 0.8);

  // "1" "2" under the words, then "2 words" riding with the card through line 1
  const n1 = win(T, W.two, 0.4, ease.pop) * (1 - win(T, W.lifting, 0.5));
  const n2 = win(T, W.words, 0.4, ease.pop) * (1 - win(T, W.lifting, 0.5));
  const twoWords = win(T, W.lifting, 0.5) * (1 - win(T, W.end1 + 0.35, 0.5));
  const tw0 = { x: cx, y: cy + (CARD_H / 2) * ck + 58 };
  const tw1 = { x: cx - (CARD_W / 2) * ck - 90, y: cy };
  const twX = lerp(tw0.x, tw1.x, onScale);
  const twY = lerp(tw0.y, tw1.y, onScale);

  // line 1: the bug report on the light side
  const bugDrop = win(T, W.bug, 0.5, ease.enter);
  const bugOp = bugDrop * scaleOp;
  const bugX = lEnd.x;
  const bugY = hangY(lEnd) - (1 - bugDrop) * 50;
  const eyeL = span(T, W.worst, W.end1 + 0.35, 0.4, 0.5);

  // line 2–3: the diff and the reviewer
  const pageIn = win(T, W.review, 0.7);
  const pageOut = win(T, W.end3 + 0.25, 0.9, ease.move);
  const pageOp = pageIn * (1 - pageOut);
  const scan = T > W.reads && T < W.end3 ? ((T - W.reads) / 3.4) % 1 : -1;
  const eyeOp = win(T, W.reviewer, 0.5) * (1 - pageOut);
  const bubble = win(T, W.story, 0.5, ease.pop) * (1 - pageOut);
  const agree = win(T, W.agree, 0.6, ease.draw) * (1 - pageOut);
  const nod = bump(T, W.agree + 0.3, 0.25) + bump(T, W.agree + 0.9, 0.25);
  const slip = win(T, W.slips, 1.6, ease.move);
  const items = [
    { at: W.edge, x: 460, label: 'edge case' },
    { at: W.race, x: 735, label: 'race = two steps colliding' },
    { at: W.path, x: 1070, label: 'code that never ran' },
  ];
  const itemsOut = 1 - win(T, W.end3 + 0.05, 0.5);

  // line 4: claim beside evidence
  const claimLbl = span(T, W.satisfied, W.l5, 0.5, 0.5);
  const claimEq = span(T, W.claim, W.l5, 0.5, 0.5);
  const evIn = win(T, W.recording, 0.9, ease.move);
  const morph = win(T, W.whole - 0.3, 1.0, ease.move);
  const evOp = evIn * (1 - win(T, W.whole + 0.55, 0.35));
  const evLbl = span(T, W.recording + 0.3, W.whole - 0.3, 0.5, 0.4);
  const evEq = span(T, W.evidence, W.whole - 0.3, 0.5, 0.4);
  const evX = lerp(1360, 910, evIn);

  // line 5+: the tape
  const scroll = scrollAt(T);
  const tapeOp = win(T, W.whole + 0.5, 0.4);
  const tapeFill = win(T, W.whole + 0.5, W.captured + 0.6 - W.whole - 0.5, ease.linear);
  const x0 = lerp(290, ORIGIN, win(T, W.l7 + 0.1, 1.2, ease.move));
  const x1 = lerp(1220, 840, win(T, W.l9 + 0.1, 1.4, ease.move));
  const rowLblOut = 1 - win(T, W.l7, 0.5);
  const replayLbl = win(T, W.replay, 0.5) * rowLblOut;
  const logLbl = win(T, W.log, 0.5) * rowLblOut;
  const mR = { x: lerp(910 - CARD_W / 2, x0, morph), y: lerp(262 - CARD_H / 2, TAPE_TOP, morph), w: lerp(CARD_W, 1220 - 290, morph), h: lerp(CARD_H, TAPE_H, morph) };

  // line 6: the pin
  const pinX = tickX(PIN_TICK, ORIGIN, scroll);
  const pinIn = win(T, W.tied + 0.2, 0.45, ease.enter);
  const thread = win(T, W.tied, 0.55, ease.draw);
  const pinHeadY = lerp(cy + 60, TAPE_TOP - 62, pinIn);
  const pinTipY = pinHeadY + 110;
  const lit = win(T, W.here, 0.6);
  const pulse = T > W.point + 0.4 ? ((T - W.point - 0.4) / 1.8) % 1 : -1;
  const jumpLbl = span(T, W.jump, W.l7 + 2.2, 0.5, 0.6);
  const cardBottom = cy + (CARD_H / 2) * ck;

  // line 7–9: the agents
  const bIn = win(T, W.builder, 0.6, ease.pop);
  const bOut = 1 - win(T, W.end8 + 0.15, 0.7);
  const bLunge = bump(T, W.builder8 + 0.1, 0.45);
  const bDim = win(T, W.builder8 + 0.35, 0.4);
  const bSwing = -40 * Math.max(0, Math.sin((T - W.implements) * 8)) * (T > W.implements && T < W.implements + 0.8 ? 1 : 0);
  const recLine = span(T, W.records, W.end7 + 0.3, 0.5, 0.5);
  const cIn = win(T, W.critic - 0.15, 0.9, ease.move);
  const cLunge = bump(T, W.attacked + 0.1, 0.55);
  const [crX] = seq(T, [1070], [[W.l9 + 0.1, 1.4, [770]]]);
  const critX = lerp(1340, crX, cIn) - cLunge * 130;
  const critY = 150;
  const freshLbl = win(T, W.fresh, 0.5) * (1 - win(T, W.l9, 0.5));
  const beam = span(T, W.brk, W.end7 + 0.2, 0.3, 0.5);
  const third = span(T, W.third, W.l8 + 1.2, 0.5, 0.5);
  const onlyLbl = win(T, W.only, 0.5);
  const hanging = span(T, W.verified, W.attacked, 0.5, 0.2);
  const slam = win(T, W.attacked, 0.35, ease.enter);
  const mgr = win(T, W.manager - 0.3, 0.4, ease.pop) * bOut;
  const mgrX = win(T, W.manager + 0.25, 0.3);
  const sec = win(T, W.second - 0.1, 0.4, ease.pop) * bOut;
  const secX = win(T, W.diff8, 0.3);

  const tapeX0 = x0;
  return (
    <g>
      {/* ── line 1: the scale ── */}
      {scaleOp > 0.01 && (
        <g opacity={scaleOp}>
          <defs>
            <linearGradient id={`${UID}-post`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#5b6578" />
              <stop offset="0.5" stopColor="#aeb9cc" />
              <stop offset="1" stopColor="#4a5366" />
            </linearGradient>
          </defs>
          <path d={`M 560 492 L 720 492 L 690 470 L 590 470 Z`} fill="#3b4457" stroke="#7d899e" strokeWidth={2} />
          <rect x={PIVOT.x - 7} y={PIVOT.y} width={14} height={472 - PIVOT.y} fill={`url(#${UID}-post)`} />
          <line x1={lEnd.x} y1={lEnd.y} x2={rEnd.x} y2={rEnd.y} stroke="#c4cddb" strokeWidth={10} strokeLinecap="round" />
          <circle cx={PIVOT.x} cy={PIVOT.y} r={14} fill="#d9e0ea" stroke="#6b7588" strokeWidth={3} />
          <line x1={rEnd.x} y1={rEnd.y} x2={rEnd.x} y2={rEnd.y + HANG} stroke="#c4cddb" strokeWidth={4} opacity={onScale} />
          <circle cx={rEnd.x} cy={rEnd.y} r={7} fill="#c4cddb" />
          <line x1={lEnd.x} y1={lEnd.y} x2={lEnd.x} y2={lEnd.y + HANG * bugDrop} stroke="#c4cddb" strokeWidth={4} />
          <circle cx={lEnd.x} cy={lEnd.y} r={7} fill="#c4cddb" />
        </g>
      )}
      <BugCard x={bugX} y={bugY} opacity={bugOp} />
      <Txt x={bugX} y={hangY(lEnd) + 92} size={30} color={SOFT} opacity={win(T, W.cheap, 0.5) * scaleOp}>
        cheap to accept
      </Txt>
      <Eye x={bugX - 196} y={hangY(lEnd)} s={0.5} opacity={eyeL * scaleOp} look={win(T, W.look, 0.4)} />
      <Tick x={bugX + 112} y={hangY(lEnd) - 52} size={56} draw={win(T, W.fine, 0.5, ease.draw)} opacity={scaleOp} />
      <Txt x={rEnd.x} y={hangY(rEnd) + 96} size={34} weight={700} color={MAG_T} opacity={win(T, W.expensive, 0.5) * scaleOp}>
        expensive to accept
      </Txt>

      {/* ── line 0: the agent that makes the claim ── */}
      {agentOp > 0.01 && (
        <g opacity={agentOp}>
          {ripple > 0 && ripple < 1 && <circle cx={300} cy={300} r={50 + ripple * 60} fill="none" stroke={BLUE_T} strokeWidth={3} opacity={1 - ripple} />}
          <BuilderToken uid={`${UID}-a`} x={300} y={300} r={52} swing={swing} />
          <Txt x={300} y={392} size={32} color={BLUE_T}>
            agent
          </Txt>
          {report > 0 && report < 1 && <Glow x={lerp(360, 560, report)} y={300 - Math.sin(report * Math.PI) * 50} r={40} color={MAG_HI} />}
          {report > 0 && report < 1 && <circle cx={lerp(360, 560, report)} cy={300 - Math.sin(report * Math.PI) * 50} r={9} fill={MAG_HI} />}
        </g>
      )}

      {/* ── line 2–3: the diff ── */}
      <DiffPage uid={UID} x={620} y={240 + pageOut * 160} w={330} h={300} opacity={pageOp} reveal={win(T, W.review, 1.3, ease.draw)} scan={scan} />
      <Txt x={620} y={62} size={30} color={SOFT} opacity={pageOp}>
        diff = the changed lines
      </Txt>
      <Eye x={1060} y={210} s={1} opacity={eyeOp} look={-1} shut={nod * 0.8} />
      <Txt x={1060} y={292} size={30} color={SOFT} opacity={eyeOp}>
        reviewer
      </Txt>
      {bubble > 0.01 && (
        <g opacity={bubble} transform={`translate(905 112) scale(${0.6 + 0.4 * bubble}) translate(-905 -112)`}>
          <path d="M 820 82 Q 820 70 832 70 L 978 70 Q 990 70 990 82 L 990 142 Q 990 154 978 154 L 846 154 L 806 176 L 822 150 Q 820 150 820 142 Z" fill="#1c2434" stroke={SOFT} strokeWidth={2.5} />
          <Txt x={905} y={113} size={34} weight={700} color={INK}>
            a story
          </Txt>
        </g>
      )}
      <Tick x={880} y={272} size={96} draw={agree} width={13} />
      <Txt x={880} y={346} size={32} weight={700} color={GREEN_T} opacity={agree}>
        agree
      </Txt>
      {itemsOut > 0.01 &&
        items.map((it, k) => {
          const u = win(T, it.at - 0.05, 0.45, ease.pop);
          if (u <= 0.01) return null;
          const x = it.x - slip * 300;
          const y = 440;
          const op = Math.min(1, u) * itemsOut;
          return (
            <g key={k} opacity={op}>
              {k === 0 && <EdgeGlyph x={x} y={y} />}
              {k === 1 && <RaceGlyph x={x} y={y} T={T} />}
              {k === 2 && <PathGlyph x={x} y={y} />}
              <Txt x={x} y={y + 52} size={k === 0 ? 28 : 26} color={INK}>
                {it.label}
              </Txt>
            </g>
          );
        })}

      {/* ── line 4: claim and evidence ── */}
      <Txt x={370} y={392} size={30} color={SOFT} opacity={claimLbl}>
        builder satisfied
      </Txt>
      <Txt x={370} y={440} size={42} weight={800} color={MAG_T} opacity={claimEq}>
        = claim
      </Txt>
      <EvidenceCard x={evX} y={262} opacity={evOp * clamp01(1 - morph * 3)} scroll={T * 10} />
      {morph > 0.01 && evOp > 0.01 && (
        <rect x={mR.x} y={mR.y} width={mR.w} height={mR.h} rx={lerp(26, 10, morph)} fill="#0b2624" stroke={TEAL} strokeWidth={lerp(6, 2.5, morph)} opacity={evOp} />
      )}
      <Txt x={910} y={392} size={30} color={SOFT} opacity={evLbl}>
        recording of the run
      </Txt>
      <Txt x={910} y={440} size={42} weight={800} color={TEAL_T} opacity={evEq}>
        = evidence
      </Txt>

      {/* ── line 5+: the tape ── */}
      <Tape uid={UID} x0={tapeX0} x1={x1} y={TAPE_Y} origin={ORIGIN} scroll={scroll} opacity={tapeOp} fill={tapeFill} rowA={win(T, W.whole + 0.5, 0.5)} rowB={win(T, W.whole + 0.9, 0.5)} lit={PIN_TICK} litAmt={lit} />
      <Txt x={270} y={352} size={34} weight={800} anchor="end" color={TEAL_T} opacity={replayLbl}>
        Replay
      </Txt>
      <Txt x={270} y={382} size={24} weight={500} anchor="end" color={SOFT} opacity={replayLbl}>
        the browser run
      </Txt>
      <Txt x={270} y={420} size={34} weight={800} anchor="end" color={TEAL_T} opacity={logLbl}>
        event log
      </Txt>
      <Txt x={270} y={450} size={24} weight={500} anchor="end" color={SOFT} opacity={win(T, W.itself, 0.5) * rowLblOut}>
        the system's diary
      </Txt>
      {EVENTS.map((e, k) => {
        const u = span(T, e.at - 0.05, W.end5 + 1.6, 0.3, 0.5);
        if (u <= 0.01) return null;
        const ex = tickX(e.i, ORIGIN, scroll);
        const flash = bump(T, e.at + 0.15, 0.4);
        return (
          <g key={k} opacity={u}>
            <rect x={ex - 25} y={TAPE_TOP + 6} width={50} height={TAPE_H - 12} rx={6} fill={rgba('#e0fffa', 0.1 + 0.25 * flash)} stroke={TEAL_T} strokeWidth={2.5} />
            <line x1={ex} x2={ex} y1={TAPE_TOP - 12} y2={TAPE_TOP} stroke={TEAL_T} strokeWidth={2.5} />
            <Txt x={ex} y={TAPE_TOP - 30} size={30} weight={700} color={INK}>
              {e.text}
            </Txt>
          </g>
        );
      })}

      {/* ── line 6: the thread and the pin ── */}
      {thread > 0.01 && (
        <path
          d={`M ${cx} ${cardBottom - 4} Q ${cx + 18} ${(cardBottom + pinHeadY) / 2} ${pinX} ${pinHeadY}`}
          fill="none"
          stroke={MAG_HI}
          strokeWidth={4}
          strokeDasharray={200}
          strokeDashoffset={200 * (1 - thread)}
        />
      )}
      {pulse >= 0 && <circle cx={pinX} cy={pinTipY} r={10 + pulse * 46} fill="none" stroke={TEAL_T} strokeWidth={3} opacity={(1 - pulse) * 0.7} />}
      <Pin x={pinX} yTop={pinHeadY} yTip={pinTipY} opacity={pinIn} lit={lit} />
      <Txt x={pinX + 30} y={TAPE_TOP - 40} size={30} weight={700} anchor="start" color={TEAL_T} opacity={jumpLbl}>
        a point you can jump to
      </Txt>

      {/* ── line 7: builder line to the tape ── */}
      {recLine > 0.01 && (
        <path d={`M 200 200 Q 230 290 ${tickX(PIN_TICK - 5, ORIGIN, scroll)} ${TAPE_TOP}`} fill="none" stroke={TEAL_T} strokeWidth={3} strokeDasharray="8 8" opacity={recLine} />
      )}
      {/* the critic's lens on the claim */}
      {beam > 0.01 && <polygon points={`${critX - 40},${critY} ${cx + 150},${cy - 70} ${cx + 150},${cy + 70}`} fill={rgba(RED, 0.16)} stroke={rgba(RED_T, 0.5)} strokeWidth={2} opacity={beam} />}

      {/* ── the claim card, always ── */}
      <ClaimCard uid={UID} x={cx} y={cy} scale={ck} rot={rot} opacity={cardOp} sag={sag} split={split} textOpacity={win(T, W.itWorks, 0.5)} steady={1 - wob} glow={0.5 + 0.5 * breakFlash}>
        {breakFlash > 0.01 && <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={26} fill="none" stroke={RED} strokeWidth={6} opacity={breakFlash} />}
        <Stamp x={150} y={84} text="verified" color={GREEN} rot={-10} size={32} dashed opacity={hanging * 0.7} />
        <Stamp x={150} y={84} text="verified" color={GREEN} rot={-10} size={32} opacity={slam} scale={lerp(1.8, 1, slam)} />
      </ClaimCard>
      <Txt x={cx - 140} y={cy + 142} size={76} weight={800} color={MAG_T} opacity={n1}>
        1
      </Txt>
      <Txt x={cx + 70} y={cy + 142} size={76} weight={800} color={MAG_T} opacity={n2}>
        2
      </Txt>
      <Txt x={twX} y={twY} size={34} weight={700} color={MAG_T} opacity={twoWords}>
        2 words
      </Txt>

      {/* ── line 7–9: builder, critic, the third ── */}
      {bIn * bOut > 0.01 && (
        <g opacity={bIn * bOut}>
          <BuilderToken uid={`${UID}-b`} x={200 + bLunge * 70} y={150} r={44} swing={bSwing} dim={bDim * 0.7} />
          <Cross x={200} y={150} size={62} opacity={bDim} />
          <Txt x={200} y={224} size={30} color={BLUE_T} opacity={1 - bDim * 0.4}>
            builder
          </Txt>
        </g>
      )}
      {mgr > 0.01 && (
        <g opacity={mgr}>
          <PlainToken x={150} y={278} r={30} glyph="M" opacity={1 - mgrX * 0.45} />
          <Cross x={150} y={278} size={50} opacity={mgrX} />
          <Txt x={194} y={280} size={28} anchor="start" color={SOFT} opacity={1 - mgrX * 0.3}>
            manager
          </Txt>
        </g>
      )}
      {sec > 0.01 && (
        <g opacity={sec}>
          <PlainToken x={410} y={278} r={30} glyph="2" opacity={1 - secX * 0.45} />
          <Cross x={410} y={278} size={50} opacity={secX} />
          <Txt x={454} y={280} size={28} anchor="start" color={SOFT} opacity={1 - secX * 0.3}>
            same diff
          </Txt>
        </g>
      )}
      {cIn > 0.01 && (
        <g opacity={cIn}>
          <CriticToken uid={`${UID}-c`} x={critX} y={critY} r={48} tilt={-cLunge * 14} />
          <Txt x={critX} y={critY - 82} size={26} weight={500} color={SOFT} opacity={freshLbl}>
            fresh session
          </Txt>
          <Txt x={critX} y={critY + 76} size={30} weight={700} color={RED_T} opacity={1 - onlyLbl}>
            critic
          </Txt>
          <Txt x={critX + 28} y={critY + 80} size={30} weight={700} color={RED_T} opacity={onlyLbl}>
            only the critic
          </Txt>
        </g>
      )}
      {third > 0.01 && (
        <g opacity={third}>
          <JudgeToken x={1190} y={272} r={22} />
          <Txt x={1156} y={274} size={26} anchor="end" color={VIOLET_T}>
            judge, if tries keep failing
          </Txt>
        </g>
      )}

      {/* ── line 9: what comes next ── */}
      <Signpost y={160} word="workshop" color={TEAL} icon="folder" u={win(T, W.workshop - 0.1, 0.6)} />
      <Signpost y={280} word="attack" color={RED} icon="lens" u={win(T, W.attack - 0.1, 0.6)} />
      <Signpost y={400} word="budget" color={VIOLET} icon="pips" u={win(T, W.budget - 0.1, 0.6)} />
    </g>
  );
}
export const vizScene = () => scene;
