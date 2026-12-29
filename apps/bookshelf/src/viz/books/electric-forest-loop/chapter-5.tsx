// The Electric Forest Loop, chapter 5: two columns, a reviewer holding only a diff and the critic holding the
// recorded session. The critic's side fills with what it can reach (the run, its tools, six attacks, a skeptic);
// then the whole loop is retraced in one line and the book ends on the pinned, stamped claim beside a bug report.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER_T,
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
  MAG_HI,
  MAG_T,
  Pin,
  RED,
  RED_T,
  SOFT,
  SkepticToken,
  Stamp,
  TAPE_H,
  TEAL,
  TEAL_D,
  TEAL_T,
  Tape,
  Txt,
  VIOLET_T,
  bump,
  clamp01,
  lerp,
  mix,
  rgba,
  seq,
  span,
  tickX,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'electric-forest-loop-5';
const D = voice.duration;

const W = {
  cheaper: voice.on(0, 'cheaper design'),
  second: voice.on(0, 'second model'),
  sideBySide: voice.on(0, 'side by side'),
  end0: voice.end(0),
  l1: voice.at(1),
  reads: voice.on(1, 'reads the diff'),
  story: voice.on(1, 'story'),
  agree: voice.on(1, 'agree'),
  disagree: voice.on(1, 'disagree'),
  end1: voice.end(1),
  l2: voice.at(2),
  cannotSee: voice.on(2, 'cannot see the run'),
  hunk: voice.on(2, 'hunk'),
  test: voice.on(2, 'test feeding'),
  server: voice.on(2, 'stream server'),
  none: voice.on(2, 'None of that'),
  text: voice.on(2, 'text'),
  end2: voice.end(2),
  l3: voice.at(3),
  holds: voice.on(3, 'holds the session'),
  cites: voice.on(3, 'cites'),
  qa: voice.on(3, 'Replay QA'),
  down: voice.on(3, 'If Replay is down'),
  na: voice.on(3, 'Replay N A'),
  local: voice.on(3, 'no local recording'),
  swapped: voice.on(3, 'swapped'),
  end3: voice.end(3),
  l4: voice.at(4),
  tools: voice.on(4, 'Replay tools'),
  exceptions: voice.on(4, 'exceptions'),
  network: voice.on(4, 'network'),
  console: voice.on(4, 'console'),
  anyMoment: voice.on(4, 'any moment'),
  logs: voice.on(4, 'event logs'),
  end4: voice.end(4),
  l5: voice.at(5),
  inTurn: voice.on(5, 'attacks in turn'),
  falsify: voice.on(5, 'falsify'),
  audit: voice.on(5, 'audit'),
  mocks: voice.on(5, 'hunt mocks'),
  sabotage: voice.on(5, 'sabotage'),
  own: voice.on(5, 'own attacks'),
  fuzz: voice.on(5, 'fuzz'),
  end5: voice.end(5),
  l6: voice.at(6),
  refutation: voice.on(6, 'refutation'),
  crossEx: voice.on(6, 'cross-examined'),
  skeptic: voice.on(6, 'skeptic'),
  nothing: voice.on(6, 'Nothing in this loop'),
  faith: voice.on(6, 'faith'),
  end6: voice.end(6),
  l7: voice.at(7),
  grades: voice.on(7, 'passive reviewer'),
  adversarial: voice.on(7, 'adversarial critic'),
  break: voice.on(7, 'breaks a copy'),
  catches: voice.on(7, 'catches'),
  defect: voice.on(7, 'defect'),
  end7: voice.end(7),
  l8: voice.at(8),
  tethered: voice.on(8, 'tethered'),
  workshop: voice.on(8, 'workshop'),
  gitignored: voice.on(8, 'records'),
  committed: voice.after(8, 'records'),
  six: voice.on(8, 'six attacks'),
  budget: voice.on(8, 'budget'),
  onlyCritic: voice.on(8, 'only the critic'),
  verified: voice.on(8, 'verified'),
  end8: voice.end(8),
  l9: voice.at(9),
  bug: voice.on(9, 'bug report'),
  free: voice.on(9, 'free'),
  make: voice.on(9, 'Make it works'),
  pay: voice.on(9, 'pay its way'),
  open: voice.on(9, 'open'),
  watch: voice.on(9, 'watch'),
  interrogate: voice.on(9, 'interrogate'),
  adversary: voice.on(9, 'adversary'),
};

// ── geometry ───────────────────────────────────────────────────────────────
const EYE = { x: 150, y: 210 };
const PAGE = { x: 340, y: 272, w: 200, h: 230 };
const CRIT0: [number, number] = [1180, 200];
const CRIT_TAPE: [number, number] = [690, 300];
// the critic's session (right column)
const RT = { x0: 750, x1: 1220, y: 300 };
const R_ORIGIN = 750;
const R_PIN = 2;
const R_SCROLL = R_PIN * 52 + 26 + R_ORIGIN - 860;
const R_PIN_X = tickX(R_PIN, R_ORIGIN, R_SCROLL);
const RT_TOP = RT.y - TAPE_H / 2;
// the final picture
const FT = { x0: 100, x1: 1180, y: 410 };
const F_ORIGIN = 100;
const F_PIN = 15;
const F_SCROLL = F_PIN * 52 + 26 + F_ORIGIN - 900;
const FT_TOP = FT.y - TAPE_H / 2;
// the loop in one line
const ROW_Y = 240;
const ICON_X = [150, 400, 640, 890, 1140];
const ARROW_X = [270, 540, 740, 1050];
const LBL_Y = 392;
const ROW_CARD_Y = 176;
const ROW_CARD_K = 0.55;
const ROW_TAPE_Y = 316;
const STOPS = [
  { n: 1, text: 'falsify', at: W.falsify },
  { n: 2, text: 'audit hunks', at: W.audit },
  { n: 3, text: 'hunt mocks', at: W.mocks },
  { n: 4, text: 'sabotage', at: W.sabotage },
  { n: 5, text: 'own attacks', at: W.own },
  { n: 6, text: 'fuzz', at: W.fuzz },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── small parts ────────────────────────────────────────────────────────────
function Pill({ x, y, text, color, op, w }: { x: number; y: number; text: string; color: string; op: number; w?: number }) {
  if (op <= 0.01) return null;
  const ww = w ?? text.length * 14 + 34;
  return (
    <g opacity={op}>
      <rect x={x - ww / 2} y={y - 20} width={ww} height={40} rx={20} fill={mix('#111827', color, 0.22)} stroke={color} strokeWidth={2.5} />
      <Txt x={x} y={y + 1} size={26} weight={700} color={INK}>
        {text}
      </Txt>
    </g>
  );
}

function BlindBox({ x, y, kind, T }: { x: number; y: number; kind: number; T: number }) {
  return (
    <g>
      <rect x={x - 28} y={y - 28} width={56} height={56} rx={10} fill="#0d121c" stroke="#4b5670" strokeWidth={2.5} />
      {kind === 0 && (
        <g>
          <rect x={x - 16} y={y - 12} width={26} height={6} rx={3} fill={rgba(GREEN, 0.4)} />
          <rect x={x - 16} y={y - 1} width={20} height={6} rx={3} fill={rgba(RED, 0.4)} />
          <rect x={x - 16} y={y + 10} width={30} height={6} rx={3} fill={rgba(GREEN, 0.4)} />
        </g>
      )}
      {kind === 1 && (
        <g fill="none" stroke={AMBER_T} strokeWidth={3.5} strokeLinecap="round">
          <path d={`M ${x + 13} ${y - 4} A 14 14 0 1 0 ${x + 4} ${y + 13}`} />
          <path d={`M ${x + 6} ${y - 10} L ${x + 14} ${y - 3} L ${x + 18} ${y - 13}`} />
        </g>
      )}
      {kind === 2 && (
        <g>
          <rect x={x - 15} y={y - 6} width={30} height={22} rx={3} fill="#1f2937" stroke={SOFT} strokeWidth={2} />
          <circle cx={x + 9} cy={y + 5} r={2.5} fill={GREEN} />
          {[-8, 0, 8].map((d, k) => (
            <path key={k} d={`M ${x + d} ${y - 10} q 4 -5 0 -10 q -4 -5 0 -10`} fill="none" stroke={RED_T} strokeWidth={2.5} opacity={0.5 + 0.5 * Math.sin(T * 4 + k)} transform={`translate(0 ${Math.sin(T * 3 + k) * 1.5})`} />
          ))}
        </g>
      )}
    </g>
  );
}

function MiniTape({ x0, x1, y, op, pinX }: { x0: number; x1: number; y: number; op: number; pinX?: number }) {
  if (op <= 0.01) return null;
  const n = Math.floor((x1 - x0 - 12) / 22);
  return (
    <g opacity={op}>
      <rect x={x0} y={y - 22} width={x1 - x0} height={44} rx={7} fill="#0b2624" stroke={TEAL} strokeWidth={2.5} />
      {Array.from({ length: n }, (_, k) => (
        <rect key={k} x={x0 + 9 + k * 22} y={y - 13} width={15} height={26} rx={3} fill="#1b3a3a" stroke={rgba(TEAL, 0.6)} strokeWidth={1.2} />
      ))}
      {pinX !== undefined && <Pin x={pinX} yTop={y - 46} yTip={y + 4} />}
    </g>
  );
}

function BugCard({ x, y, op, rot }: { x: number; y: number; op: number; rot: number }) {
  if (op <= 0.01) return null;
  const w = 300;
  const h = 140;
  return (
    <g opacity={op} transform={`translate(${x} ${y}) rotate(${rot})`}>
      <ellipse cx={0} cy={h / 2 + 26} rx={w * 0.36} ry={7} fill="rgba(0,0,0,0.25)" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={20} fill="rgba(226,232,240,0.08)" stroke="#cbd5e1" strokeWidth={2.5} />
      <g transform={`translate(${-w / 2 + 44} 0)`} stroke="#cbd5e1" strokeWidth={3} strokeLinecap="round" fill="none">
        <ellipse cx={0} cy={2} rx={12} ry={16} fill="rgba(203,213,225,0.25)" />
        <line x1={-12} y1={-4} x2={-22} y2={-10} />
        <line x1={12} y1={-4} x2={22} y2={-10} />
        <line x1={-12} y1={8} x2={-22} y2={14} />
        <line x1={12} y1={8} x2={22} y2={14} />
      </g>
      <Txt x={24} y={2} size={40} weight={700} color={INK}>
        bug report
      </Txt>
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  const colsOut = 1 - win(T, W.l8, 0.8, ease.move);
  const rowOut = 1 - win(T, W.l9 - 0.2, 0.7, ease.move);

  // line 0
  const topLbl = span(T, W.cheaper, W.reads, 0.5, 0.5);
  const eyeIn = win(T, 0, 0.5);
  const divider = win(T, W.sideBySide, 0.9, ease.draw);
  const wall = win(T, W.text - 0.3, 0.5) * (1 - win(T, W.l3 + 0.5, 0.6));
  const critIn = win(T, W.sideBySide - 0.3, 0.7, ease.move);
  const [cx0, cy0] = seq(T, CRIT0, [[W.holds - 0.6, 1.0, CRIT_TAPE]]);
  const bob = Math.sin(T * 2.1) * 4;

  // line 1: the reviewer's diff
  const pageIn = win(T, W.reads, 0.7, ease.move);
  const scan = T > W.reads + 0.4 ? ((T - W.reads) / 3.6) % 1 : -1;
  const bubble = span(T, W.story, W.l2 + 0.8, 0.5, 0.5);
  const agree = span(T, W.agree, W.l2 + 0.8, 0.4, 0.5);
  const disagree = span(T, W.disagree, W.l2 + 0.8, 0.4, 0.5);

  // line 2: what the text doesn't show
  const boxes = [
    { at: W.hunk, text: 'a hunk that never ran' },
    { at: W.test, text: 'a test that checks itself' },
    { at: W.server, text: 'a server left warm' },
  ];
  const boxesOut = 1 - win(T, W.l3 + 0.5, 0.5);
  const noneLbl = span(T, W.none, W.l3 + 1.0, 0.5, 0.5);

  // line 3: the session itself
  const sessIn = win(T, W.holds, 0.9, ease.move);
  const sessLbl = span(T, W.holds + 0.3, W.cites, 0.4, 0.4);
  const qaTag = win(T, W.qa - 0.1, 0.4) * (1 - win(T, W.tools - 0.4, 0.4));
  const qaGloss = span(T, W.qa + 0.2, W.down + 1.0, 0.4, 0.4);
  const grey = win(T, W.down, 0.7) * (1 - win(T, W.l4, 0.7));
  const naNote = span(T, W.na, W.l4 + 0.4, 0.4, 0.5);
  const localIn = span(T, W.local - 0.3, W.l4 + 0.4, 0.4, 0.5);
  const localX = win(T, W.swapped, 0.3);

  // line 4: the tools
  const tools = [
    { at: W.exceptions, text: 'exceptions', x: 1010, y: 96 },
    { at: W.network, text: 'network', x: 1166, y: 96 },
    { at: W.console, text: 'console', x: 1090, y: 160 },
  ];
  const toolsOut = 1 - win(T, W.l5, 0.5);
  const anyLbl = span(T, W.anyMoment, W.l5, 0.4, 0.4);
  const [scrubX] = seq(T, [R_PIN_X], [
    [W.anyMoment, 0.4, [1100]],
    [W.anyMoment + 0.6, 0.4, [960]],
    [W.anyMoment + 1.2, 0.4, [1180]],
    [W.logs - 0.3, 0.5, [R_PIN_X]],
  ]);
  const scrubOn = span(T, W.anyMoment - 0.1, W.logs, 0.3, 0.4);
  const logsLbl = span(T, W.logs, W.l5, 0.4, 0.4);
  const logsGlow = span(T, W.logs, W.l5, 0.4, 0.4);

  // line 5: six attacks
  const stopsOut = 1 - win(T, W.refutation - 0.2, 0.5);

  // line 6: the skeptic
  const skepIn = win(T, W.refutation - 0.4, 0.5, ease.pop) * (1 - win(T, W.l7 + 0.3, 0.5));
  const finding = win(T, W.refutation, 1.0, ease.move);
  const examined = win(T, W.crossEx, 0.5);
  const refLbl = span(T, W.refutation, W.nothing - 0.3, 0.4, 0.4);
  const faithLbl = span(T, W.nothing, W.l7 + 1.2, 0.4, 0.4);

  // line 7: the argument
  const gradesLbl = win(T, W.grades, 0.4);
  const copyIn = win(T, W.break - 0.2, 0.6, ease.pop);
  const critLbl7 = win(T, W.adversarial, 0.4);
  const defect = win(T, W.defect, 0.5, ease.pop);

  // line 8: the loop in one line
  const icon = [W.l8 + 0.5, W.workshop - 0.2, W.six - 0.2, W.budget - 0.2, W.onlyCritic - 0.2].map((t) => win(T, t, 0.6, ease.pop));
  const tether = win(T, W.tethered - 0.15, 0.5, ease.draw);
  const retrace = span(T, W.l8 + 0.2, W.workshop + 1.5, 0.5, 0.6);
  const scratchGone = win(T, W.gitignored, 0.6);
  const evGlow = win(T, W.committed, 0.5);
  const stamp5 = win(T, W.verified, 0.35, ease.enter);

  // the claim card: right column → icon 1 → the final picture
  const cardIn = win(T, W.holds + 0.2, 0.7, ease.move);
  const toRow = win(T, W.l8 - 0.1, 1.0, ease.move);
  const toFinal = win(T, W.l9 - 0.2, 1.3, ease.move);
  const cxA = lerp(lerp(860, ICON_X[0], toRow), 900, toFinal);
  const cyA = lerp(lerp(155, ROW_CARD_Y, toRow), 200, toFinal);
  const ckA = lerp(lerp(0.42, ROW_CARD_K, toRow), 0.85, toFinal);

  // line 9: the last picture
  const bugIn = win(T, W.bug - 0.3, 0.8, ease.move);
  const bugLbl = win(T, W.bug, 0.5);
  const payLbl = win(T, W.make, 0.5);
  const finalTape = win(T, W.l9 + 0.4, 0.8);
  const heavy = win(T, W.pay, 0.8, ease.move);
  const ow = [W.open, W.watch, W.interrogate].map((t) => win(T, t, 0.35));
  const playX = T > W.open ? FT.x0 + 20 + (((T - W.open) * 70) % (FT.x1 - FT.x0 - 40)) : -1;

  const rtPulse = (T / 1.8) % 1;

  return (
    <g>
      {/* ── the two columns ── */}
      {colsOut > 0.01 && (
        <g opacity={colsOut}>
          <Txt x={640} y={64} size={30} weight={700} color={SOFT} opacity={topLbl}>
            cheaper: a second model reads the code
          </Txt>
          {divider > 0.01 && <line x1={640} x2={640} y1={100} y2={lerp(100, 470, divider)} stroke={mix('#46536a', '#94a3b8', wall)} strokeWidth={3 + wall * 9} strokeLinecap="round" />}
          <Txt x={640} y={86} size={28} weight={800} color={SOFT} opacity={wall}>
            text
          </Txt>

          {/* reviewer */}
          <Eye x={EYE.x} y={EYE.y} s={0.85} opacity={eyeIn} look={pageIn} shut={T > W.l7 ? 0.25 : 0} />
          <Txt x={EYE.x} y={EYE.y + 78} size={30} weight={700} color={SOFT} opacity={win(T, W.second, 0.5)}>
            reviewer
          </Txt>
          <DiffPage uid={`${UID}-p`} x={PAGE.x} y={PAGE.y + (1 - pageIn) * 30} w={PAGE.w} h={PAGE.h} opacity={pageIn} reveal={win(T, W.reads, 1.2, ease.draw)} scan={scan} />
          {bubble > 0.01 && (
            <g opacity={bubble}>
              <path d={`M ${PAGE.x - 140} 108 Q ${PAGE.x - 140} 96 ${PAGE.x - 128} 96 L ${PAGE.x + 128} 96 Q ${PAGE.x + 140} 96 ${PAGE.x + 140} 108 L ${PAGE.x + 140} 132 Q ${PAGE.x + 140} 144 ${PAGE.x + 128} 144 L ${PAGE.x + 10} 144 L ${PAGE.x - 6} 160 L ${PAGE.x - 12} 144 L ${PAGE.x - 128} 144 Q ${PAGE.x - 140} 144 ${PAGE.x - 140} 132 Z`} fill="#1c2434" stroke={SOFT} strokeWidth={2.5} />
              <Txt x={PAGE.x} y={121} size={26} weight={700} color={INK}>
                a diff = the author's story
              </Txt>
            </g>
          )}
          <Pill x={540} y={250} text="agree" color={GREEN} op={agree} w={150} />
          <Pill x={540} y={312} text="disagree" color={RED} op={disagree} w={150} />
          <Txt x={320} y={452} size={30} weight={700} color={INK} opacity={noneLbl}>
            none of it is in the text
          </Txt>
          <Txt x={320} y={452} size={30} weight={700} color={SOFT} opacity={gradesLbl}>
            reviewer: grades the story
          </Txt>

          {/* what the text never shows, beyond the wall */}
          {boxesOut > 0.01 &&
            boxes.map((b, k) => {
              const u = win(T, b.at, 0.45, ease.pop);
              if (u <= 0.01) return null;
              const y = 150 + k * 92;
              return (
                <g key={k} opacity={u * boxesOut}>
                  <BlindBox x={706} y={y} kind={k} T={T} />
                  <Txt x={748} y={y + 1} size={28} weight={700} anchor="start" color={INK}>
                    {b.text}
                  </Txt>
                </g>
              );
            })}

          {/* the critic's session */}
          {sessIn > 0.01 && (
            <g opacity={sessIn}>
              <Glow x={RT.x0 + (RT.x1 - RT.x0) * 0.5} y={RT.y} r={300} color={TEAL} opacity={0.35 + logsGlow * 0.4} />
              <Tape uid={`${UID}-r`} x0={RT.x0} x1={lerp(RT.x0 + 4, RT.x1, sessIn)} y={RT.y} origin={R_ORIGIN} scroll={R_SCROLL} grey={grey} lit={R_PIN} litAmt={0.7} rowB={1} />
              {logsGlow > 0.01 && <rect x={RT.x0 + 4} y={RT.y + 4} width={RT.x1 - RT.x0 - 8} height={TAPE_H / 2 - 10} rx={6} fill={rgba(TEAL_T, 0.12 * logsGlow)} stroke={TEAL_T} strokeWidth={2.5} opacity={logsGlow} />}
              <line x1={R_PIN_X} y1={155 + (CARD_H / 2) * 0.42 - 2} x2={R_PIN_X} y2={RT_TOP - 30} stroke={MAG_HI} strokeWidth={3} opacity={cardIn * (1 - toRow)} />
              <circle cx={R_PIN_X} cy={RT_TOP + 30} r={8 + rtPulse * 30} fill="none" stroke={TEAL_T} strokeWidth={2.5} opacity={(1 - rtPulse) * 0.6 * (1 - grey)} />
              <Pin x={R_PIN_X} yTop={RT_TOP - 30} yTip={RT_TOP + 30} />
              {scrubOn > 0.01 && (
                <g opacity={scrubOn}>
                  <line x1={scrubX} x2={scrubX} y1={RT_TOP - 6} y2={RT_TOP + TAPE_H + 6} stroke={RED_T} strokeWidth={3} />
                  <path d={`M ${scrubX - 9} ${RT_TOP - 18} L ${scrubX + 9} ${RT_TOP - 18} L ${scrubX} ${RT_TOP - 4} Z`} fill={RED_T} />
                </g>
              )}
            </g>
          )}
          <Txt x={985} y={410} size={28} weight={700} color={TEAL_T} opacity={sessLbl}>
            the session itself
          </Txt>
          <g opacity={qaTag}>
            <rect x={1094} y={RT_TOP - 52} width={120} height={36} rx={18} fill={rgba(mix(TEAL, GREY, grey), 0.2)} stroke={mix(TEAL_T, GREY, grey)} strokeWidth={2.5} />
            <Txt x={1154} y={RT_TOP - 33} size={24} weight={800} color={mix(TEAL_T, '#cbd5e1', grey)}>
              Replay QA
            </Txt>
          </g>
          <Txt x={985} y={410} size={24} weight={600} color={SOFT} opacity={qaGloss}>
            Replay QA = an app-testing service
          </Txt>
          {naNote > 0.01 && (
            <g opacity={naNote} transform={`rotate(-3 1043 124)`}>
              <rect x={950} y={100} width={186} height={48} rx={6} fill="#2a2f3a" stroke={GREY} strokeWidth={2.5} />
              <Txt x={1043} y={125} size={26} weight={800} color={INK}>
                Replay: N/A
              </Txt>
            </g>
          )}
          {localIn > 0.01 && (
            <g opacity={localIn}>
              <g transform={`translate(780 420)`}>
                <rect x={-30} y={-20} width={60} height={40} rx={6} fill="#1f2937" stroke={SOFT} strokeWidth={2.5} />
                <circle cx={-12} cy={0} r={8} fill="none" stroke={SOFT} strokeWidth={2.5} />
                <circle cx={12} cy={0} r={8} fill="none" stroke={SOFT} strokeWidth={2.5} />
              </g>
              <Cross x={780} y={420} size={48} opacity={localX} />
              <Txt x={826} y={422} size={26} weight={700} anchor="start" color={RED_T} opacity={win(T, W.local, 0.4)}>
                no local recording swapped in
              </Txt>
            </g>
          )}
          {/* the tools */}
          {tools.map((t, k) => {
            const u = win(T, t.at - 0.05, 0.45, ease.pop) * toolsOut;
            if (u <= 0.01) return null;
            return (
              <g key={k} opacity={u}>
                <line x1={t.x} y1={t.y + 20} x2={R_PIN_X + 10} y2={RT_TOP + 22} stroke={rgba(TEAL_T, 0.6)} strokeWidth={2.5} strokeDasharray="6 6" />
                <Pill x={t.x} y={t.y} text={t.text} color={TEAL} op={1} />
              </g>
            );
          })}
          <Txt x={985} y={410} size={28} weight={700} color={RED_T} opacity={anyLbl}>
            any moment, afterwards
          </Txt>
          <Txt x={985} y={446} size={28} weight={700} color={TEAL_T} opacity={logsLbl}>
            event logs + digests
          </Txt>
          {/* six attacks, in turn */}
          {STOPS.map((st, k) => {
            const u = win(T, st.at - 0.05, 0.4, ease.pop) * stopsOut;
            if (u <= 0.01) return null;
            const x = [670, 845, 1050][k % 3];
            const y = 418 + Math.floor(k / 3) * 46;
            const now = bump(T, st.at + 0.25, 0.5);
            return (
              <g key={k} opacity={u}>
                {now > 0.01 && <circle cx={x} cy={y} r={30} fill={rgba(RED, 0.3 * now)} />}
                <circle cx={x} cy={y} r={17} fill={RED} stroke={RED_T} strokeWidth={2} />
                <Txt x={x} y={y + 1} size={20} weight={800} color="#fff">
                  {st.n}
                </Txt>
                <Txt x={x + 26} y={y + 1} size={24} weight={700} anchor="start" color={INK}>
                  {st.text}
                </Txt>
              </g>
            );
          })}
          {/* the skeptic */}
          {skepIn > 0.01 && (
            <g opacity={skepIn}>
              <Glow x={1150} y={150} r={90} color="#fbbf24" opacity={examined * (0.6 + 0.3 * Math.sin(T * 5))} />
              <SkepticToken x={1150} y={150} r={30 + bump(T, W.crossEx + 0.5, 0.6) * 6} />
              <Txt x={1150} y={204} size={26} weight={700} color={AMBER_T}>
                skeptic
              </Txt>
              <ClaimCard uid={`${UID}-f`} x={lerp(760, 1030, finding)} y={lerp(420, 150, finding)} scale={0.34} text="refuted" glow={0.4} rot={Math.sin(T * 2) * 2} />
            </g>
          )}
          <Txt x={960} y={70} size={30} weight={800} color={MAG_T} opacity={refLbl}>
            a refutation is a claim too
          </Txt>
          {faithLbl > 0.01 && (
            <g opacity={faithLbl}>
              <Glow x={960} y={70} r={220} color="#fbbf24" opacity={0.5 + 0.3 * Math.sin(T * 3)} />
              <Txt x={960} y={70} size={34} weight={800} color={AMBER_T}>
                nothing taken on faith
              </Txt>
            </g>
          )}
          {/* line 7: a broken scratch copy, and the defect only the run shows */}
          {copyIn > 0.01 && (
            <g opacity={copyIn}>
              <path d="M 1010 96 L 1080 96 L 1094 108 L 1210 108 L 1210 172 L 1010 172 Z" fill="rgba(141,162,190,0.06)" stroke={GREY} strokeWidth={2.5} strokeDasharray="8 6" />
              <path d={`M 1100 108 L 1090 130 L 1110 146 L 1096 172`} fill="none" stroke={RED} strokeWidth={4} strokeLinejoin="round" />
              <Txt x={1110} y={74} size={24} weight={700} color={SOFT}>
                broken copy
              </Txt>
            </g>
          )}
          {defect > 0.01 && (
            <g opacity={defect}>
              <Glow x={1040} y={RT.y - 30} r={80} color={RED} opacity={0.8 + 0.2 * Math.sin(T * 6)} />
              <circle cx={1040} cy={RT.y - 30} r={20} fill="none" stroke={RED} strokeWidth={4} />
              <circle cx={1040} cy={RT.y - 30} r={7} fill={RED} />
              <Txt x={1040} y={RT_TOP - 22} size={26} weight={800} color={RED_T}>
                defect
              </Txt>
            </g>
          )}
          <Txt x={985} y={452} size={26} weight={700} color={RED_T} opacity={critLbl7}>
            critic: interrogates the run, breaks a copy
          </Txt>
        </g>
      )}

      {/* ── line 8: the loop in one line ── */}
      {rowOut > 0.01 && (
        <g opacity={rowOut}>
          <Txt x={640} y={70} size={32} weight={800} color={SOFT} opacity={retrace}>
            the loop
          </Txt>
          {ARROW_X.map((x, k) => {
            const u = icon[k + 1];
            if (u <= 0.01) return null;
            return <path key={k} d={`M ${x - 12} ${ROW_Y - 18} L ${x + 8} ${ROW_Y} L ${x - 12} ${ROW_Y + 18}`} fill="none" stroke={SOFT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={u} />;
          })}
          {icon[0] > 0.01 && (
            <g opacity={icon[0] * (1 - toFinal)}>
              <line x1={ICON_X[0]} y1={ROW_CARD_Y + (CARD_H / 2) * ROW_CARD_K - 4} x2={ICON_X[0]} y2={lerp(ROW_CARD_Y + (CARD_H / 2) * ROW_CARD_K, ROW_TAPE_Y - 46, tether)} stroke={MAG_HI} strokeWidth={3} opacity={tether} />
              <Glow x={ICON_X[0]} y={ROW_TAPE_Y} r={90} color={TEAL} opacity={bump(T, W.tethered + 0.4, 0.8)} />
              <MiniTape x0={ICON_X[0] - 100} x1={ICON_X[0] + 100} y={ROW_TAPE_Y} op={1} />
              <g opacity={tether}>
                <Pin x={ICON_X[0]} yTop={ROW_TAPE_Y - 46} yTip={ROW_TAPE_Y + 4} />
              </g>
            </g>
          )}
          <Txt x={ICON_X[0]} y={LBL_Y} size={30} weight={700} color={INK} opacity={icon[0]}>
            claim
          </Txt>
          <Txt x={ICON_X[0]} y={LBL_Y + 36} size={30} weight={700} color={TEAL_T} opacity={icon[0] * tether}>
            + evidence
          </Txt>
          {icon[1] > 0.01 && (
            <g opacity={icon[1]}>
              <FolderShape x={ICON_X[1] - 110} y={ROW_Y - 90} w={220} h={180} stroke="#9fb0c8" fill="#121a29" tab="" />
              <rect x={ICON_X[1] - 94} y={ROW_Y - 22} width={88} height={96} rx={7} fill="none" stroke={GREY} strokeWidth={2.5} strokeDasharray="7 5" opacity={1 - scratchGone} transform={`translate(0 ${-scratchGone * 18})`} />
              <Glow x={ICON_X[1] + 50} y={ROW_Y + 26} r={80} color={TEAL} opacity={evGlow * (0.7 + 0.3 * Math.sin(T * 3))} />
              <rect x={ICON_X[1] + 6} y={ROW_Y - 22} width={88} height={96} rx={7} fill={TEAL_D} stroke={TEAL} strokeWidth={3} />
              <Txt x={ICON_X[1]} y={LBL_Y} size={30} weight={700} color={INK}>
                workshop
              </Txt>
            </g>
          )}
          {icon[2] > 0.01 && (
            <g opacity={icon[2]}>
              {[0, 1, 2, 3, 4, 5].map((k) => {
                const u = clamp01(icon[2] * 2 - k * 0.15);
                const x = ICON_X[2] - 58 + (k % 3) * 58;
                const y = ROW_Y - 30 + Math.floor(k / 3) * 62;
                return (
                  <g key={k} opacity={u}>
                    <circle cx={x} cy={y} r={24} fill={RED} stroke={RED_T} strokeWidth={2.5} />
                    <Txt x={x} y={y + 1} size={24} weight={800} color="#fff">
                      {k + 1}
                    </Txt>
                  </g>
                );
              })}
              <Txt x={ICON_X[2]} y={LBL_Y} size={30} weight={700} color={INK}>
                attacks
              </Txt>
            </g>
          )}
          {icon[3] > 0.01 && (
            <g opacity={icon[3]}>
              {Array.from({ length: 10 }, (_, k) => {
                const g = k < 3 ? 0 : k < 6 ? 1 : k < 9 ? 2 : 3;
                const x = ICON_X[3] - 116 + k * 23 + g * 12;
                const lit = k < 3 ? 1 : 0;
                return <circle key={k} cx={x} cy={ROW_Y} r={10} fill={lit ? RED : 'none'} stroke={lit ? RED : '#9aa7bd'} strokeWidth={3} />;
              })}
              {[0, 1, 2].map((g) => (
                <rect key={g} x={ICON_X[3] - 116 + (g * 3 + 2) * 23 + g * 12 + 15} y={ROW_Y - 26} width={5} height={52} rx={2.5} fill={VIOLET_T} />
              ))}
              <Txt x={ICON_X[3]} y={LBL_Y} size={30} weight={700} color={INK}>
                budget
              </Txt>
            </g>
          )}
          {icon[4] > 0.01 && (
            <g opacity={icon[4] * (1 - toFinal)}>
              <Glow x={ICON_X[4]} y={ROW_Y - 40} r={90} color={RED} opacity={0.5 + 0.3 * Math.sin(T * 2.4)} />
              <CriticToken uid={`${UID}-c5`} x={ICON_X[4]} y={ROW_Y - 40 + Math.sin(T * 2.1) * 4} r={40} />
              <Stamp x={ICON_X[4]} y={ROW_Y + 50} text="verified" color={GREEN} size={30} rot={-6} opacity={stamp5} scale={lerp(1.7, 1, stamp5)} />
              <Txt x={1236} y={LBL_Y} size={28} weight={700} anchor="end" color={GREEN_T}>
                verified:
              </Txt>
              <Txt x={1236} y={LBL_Y + 36} size={28} weight={700} anchor="end" color={GREEN_T}>
                only the critic
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── line 9: the last picture ── */}
      <Tape uid={`${UID}-ft`} x0={FT.x0} x1={FT.x1} y={FT.y} origin={F_ORIGIN} scroll={F_SCROLL} opacity={finalTape} lit={F_PIN} litAmt={0.7} />
      {playX > 0 && (
        <g opacity={finalTape}>
          <line x1={playX} x2={playX} y1={FT_TOP + 4} y2={FT_TOP + TAPE_H - 4} stroke={TEAL_T} strokeWidth={3} />
          <path d={`M ${playX - 10} ${FT_TOP - 22} L ${playX + 12} ${FT_TOP - 11} L ${playX - 10} ${FT_TOP} Z`} fill={TEAL_T} />
        </g>
      )}
      {finalTape > 0.01 && (
        <g opacity={finalTape}>
          <line x1={900} y1={cyA + (CARD_H / 2) * ckA - 4} x2={900} y2={FT_TOP - 40} stroke={MAG_HI} strokeWidth={4} />
          <Pin x={900} yTop={FT_TOP - 40} yTip={FT_TOP + 26} />
        </g>
      )}
      <BugCard x={lerp(-200, 330, bugIn)} y={200 + Math.sin(T * 1.6) * 7} op={bugIn} rot={Math.sin(T * 2.1) * 3} />
      <Txt x={330} y={78} size={32} weight={800} color={INK} opacity={bugLbl}>
        believe a bug report for free
      </Txt>
      <Txt x={900} y={78} size={32} weight={800} color={MAG_T} opacity={payLbl}>
        make “it works” pay its way
      </Txt>
      <Txt x={480} y={306} size={30} weight={700} color={TEAL_T} opacity={ow[0]}>
        <tspan>open</tspan>
        <tspan opacity={ow[1]}> · watch</tspan>
        <tspan opacity={ow[2]}> · interrogate</tspan>
      </Txt>

      {/* ── the claim card, across the chapter ── */}
      {cardIn > 0.01 && (
        <g opacity={Math.max(colsOut, toRow, toFinal) * cardIn}>
          {heavy > 0.01 && <ellipse cx={cxA} cy={cyA + (CARD_H / 2) * ckA + 34} rx={(CARD_W / 2) * ckA * 0.9} ry={12} fill="rgba(0,0,0,0.5)" opacity={heavy} />}
          <ClaimCard uid={UID} x={cxA} y={cyA + heavy * 6} scale={ckA} steady={1} glow={0.5 + heavy * 0.4}>
            <Stamp x={150} y={84} text="verified" color={GREEN} rot={-10} size={32} opacity={toFinal} />
          </ClaimCard>
        </g>
      )}

      {/* ── the critic, across the columns ── */}
      {critIn * colsOut > 0.01 && (
        <g opacity={critIn * colsOut}>
          <CriticToken uid={`${UID}-c`} x={cx0 + (1 - critIn) * 120} y={cy0 + bob} r={40} />
          <Txt x={cx0} y={cy0 + (cy0 > 250 ? 64 : 66)} size={30} weight={700} color={RED_T} opacity={win(T, W.sideBySide, 0.5)}>
            critic
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
