// The Electric Forest Loop, chapter 2: one task folder as a building with two rooms, dashed scratch and solid
// evidence. Code runs a gauntlet of five rising gates to its door, fails, is flung back, passes all five in one run;
// then the recorded run fills the evidence room, the claim is written, and the scratch room evaporates.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BLUE_T,
  BuilderToken,
  ClaimCard,
  Cross,
  CriticToken,
  FolderShape,
  GREEN,
  GREEN_T,
  GREY,
  Glow,
  INK,
  MAG_HI,
  MAG_T,
  Person,
  RED,
  RED_T,
  SOFT,
  Stamp,
  TEAL,
  TEAL_T,
  Txt,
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
const UID = 'electric-forest-loop-2';
const D = voice.duration;

const W = {
  folder: voice.on(0, 'owns a folder'),
  workshop: voice.on(0, 'whole workshop'),
  spec: voice.on(0, 'spec'),
  rooms: voice.on(0, 'two very different rooms'),
  end0: voice.end(0),
  scratch: voice.on(1, 'scratch'),
  builder: voice.on(1, 'builder'),
  scripts: voice.on(1, 'throwaway scripts'),
  runs: voice.on(1, 'ad hoc runs'),
  dead: voice.on(1, 'dead ends'),
  none: voice.on(1, 'None of it'),
  notEv: voice.on(1, 'evidence'),
  committed1: voice.on(1, 'ever committed'),
  end1: voice.end(1),
  l2: voice.at(2),
  second: voice.on(2, 'second room'),
  committed: voice.on(2, 'committed'),
  permanent: voice.on(2, 'permanent'),
  citable: voice.on(2, 'citable'),
  forBuilder: voice.on(2, 'Scratch is for'),
  everyone: voice.on(2, 'everyone'),
  end2: voice.end(2),
  l3: voice.at(3),
  code: voice.on(3, 'the code runs'),
  gates: voice.on(3, 'gates'),
  ascending: voice.on(3, 'ascending cost'),
  formatting: voice.on(3, 'formatting'),
  linting: voice.on(3, 'linting'),
  typeCheck: voice.on(3, 'type checking'),
  tests: voice.on(3, 'tests'),
  build: voice.on(3, 'build'),
  cheap: voice.on(3, 'Cheap checks first'),
  failuresCheap: voice.on(3, 'so failures'),
  end3: voice.end(3),
  failure: voice.on(4, 'failure'),
  sends: voice.on(4, 'sends'),
  top: voice.on(4, 'very top'),
  patch: voice.on(4, 'patch'),
  mid: voice.on(4, 'mid pipeline'),
  reearns: voice.on(4, 're-earns'),
  end4: voice.end(4),
  fixes: voice.on(5, 'fixes'),
  runsAgain: voice.on(5, 'runs the whole'),
  auditor: voice.on(5, 'fresh auditor'),
  everyGate: voice.on(5, 'every gate'),
  end5: voice.end(5),
  l6: voice.at(6),
  counts: voice.on(6, 'counts'),
  builder6: voice.on(6, 'builder'),
  journeys: voice.on(6, 'journeys'),
  recording: voice.on(6, 'under recording'),
  everyBehavior: voice.on(6, 'every behavior'),
  executes: voice.on(6, 'executes'),
  end6: voice.end(6),
  l7: voice.at(7),
  eventLog: voice.on(7, 'event log'),
  digests: voice.on(7, 'state digests'),
  integration: voice.on(7, 'browser traces'),
  crystallize: voice.on(7, 'crystallize'),
  committedCode: voice.on(7, 'committed'),
  end7: voice.end(7),
  l8: voice.at(8),
  claim: voice.on(8, 'claim'),
  commit: voice.on(8, 'commit'),
  commands: voice.on(8, 'commands'),
  where: voice.on(8, 'where the evidence'),
  paragraph: voice.on(8, 'one paragraph'),
  end8: voice.end(8),
  l9: voice.at(9),
  evaporates: voice.on(9, 'evaporates'),
  ignored: voice.on(9, 'ignored'),
  swept: voice.on(9, 'workbench'),
  specH: voice.on(9, 'spec'),
  evH: voice.on(9, 'evidence'),
  claimH: voice.on(9, 'claim'),
  critic: voice.on(9, 'critic'),
};

// ── geometry (folder drawn at home size; it shrinks to the right for the gauntlet) ──
const F = { x: 120, y: 60, w: 1040, h: 440 };
const S = { x: 150, y: 290, w: 440, h: 190 }; // scratch room
const E = { x: 620, y: 290, w: 510, h: 190 }; // evidence room
const SMALL = { k: 0.46, tx: 752 - 120 * 0.46, ty: 402 - 500 * 0.46 };

const GB = 400; // gate baseline
const GATES = [
  { x: 150, h: 100, name: 'format', said: W.formatting },
  { x: 275, h: 135, name: 'lint', said: W.linting },
  { x: 400, h: 170, name: 'types', said: W.typeCheck },
  { x: 525, h: 205, name: 'tests', said: W.tests },
  { x: 650, h: 240, name: 'build', said: W.build },
];
const START = 70;
const DOOR = 752;
// run A: fails at gate 3
const A0 = W.failuresCheap - 0.2;
const A_STOP = 400 - 48;
const A_V = (A_STOP - START) / (W.failure - 0.15 - A0);
const passA = GATES.map((g) => A0 + (g.x - START) / A_V);
// run B: the whole row, one pass
const B0 = W.runsAgain;
const B_V = (DOOR - START) / 3.7;
const passB = GATES.map((g) => B0 + (g.x - START) / B_V);
const BADGE = GATES.map((_, k) => ({ x: 668 + k * 24, base: 250 }));

// journeys in the evidence room
const JOURNEY = [
  [680, 350],
  [760, 440],
  [840, 350],
  [920, 440],
];
const DIFF_BARS = [90, 60, 100, 70, 85];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── small parts ────────────────────────────────────────────────────────────
function DocIcon({ x, y, w = 34, h = 42, color, fill, dashed = false, opacity = 1 }: { x: number; y: number; w?: number; h?: number; color: string; fill: string; dashed?: boolean; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const c = 10;
  return (
    <g opacity={opacity}>
      <path d={`M ${x - w / 2} ${y - h / 2} L ${x + w / 2 - c} ${y - h / 2} L ${x + w / 2} ${y - h / 2 + c} L ${x + w / 2} ${y + h / 2} L ${x - w / 2} ${y + h / 2} Z`} fill={fill} stroke={color} strokeWidth={2.5} strokeDasharray={dashed ? '5 4' : undefined} strokeLinejoin="round" />
      <line x1={x - w / 2 + 7} x2={x + w / 2 - 7} y1={y - 2} y2={y - 2} stroke={color} strokeWidth={2} opacity={0.7} />
      <line x1={x - w / 2 + 7} x2={x + w / 4} y1={y + 7} y2={y + 7} stroke={color} strokeWidth={2} opacity={0.7} />
    </g>
  );
}

function GitStrike({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <line x1={x - 22} x2={x + 22} y1={y} y2={y} stroke={GREY} strokeWidth={4} />
      <circle cx={x} cy={y} r={10} fill="#111827" stroke={GREY} strokeWidth={4} />
      <line x1={x - 20} y1={y + 16} x2={x + 20} y2={y - 16} stroke={RED} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

function Gate({ x, h, base, w = 70, color, glow = 0, opacity = 1 }: { x: number; h: number; base: number; w?: number; color: string; glow?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const pw = Math.max(3, w * 0.14);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - w / 2 - 10} y={base - h - 10} width={w + 20} height={h + 10} rx={10} fill={rgba(color, 0.18 * glow)} />}
      <rect x={x - w / 2} y={base - h} width={pw} height={h} rx={pw / 2} fill={color} />
      <rect x={x + w / 2 - pw} y={base - h} width={pw} height={h} rx={pw / 2} fill={color} />
      <rect x={x - w / 2 - pw * 0.4} y={base - h - pw * 0.6} width={w + pw * 0.8} height={pw * 1.4} rx={pw * 0.5} fill={color} />
    </g>
  );
}

function CodeToken({ x, y, red = 0, opacity = 1 }: { x: number; y: number; red?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const c = mix('#93c5fd', RED, red);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={36} fill={rgba(c, 0.12)} />
      <rect x={x - 24} y={y - 24} width={48} height={48} rx={10} fill={mix('#1e3a6b', '#5b1a1a', red)} stroke={c} strokeWidth={3} />
      <Txt x={x} y={y + 1} size={22} weight={800} font="ui-monospace, Menlo, monospace" color="#f1f5f9">
        {'</>'}
      </Txt>
    </g>
  );
}

function Broom({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <line x1={0} y1={-90} x2={0} y2={0} stroke="#d6b98c" strokeWidth={7} strokeLinecap="round" />
      <path d="M -26 0 L 26 0 L 34 40 L -34 40 Z" fill="#b8925a" stroke="#e5cf9f" strokeWidth={2.5} />
      {[-24, -12, 0, 12, 24].map((d) => (
        <line key={d} x1={d} y1={8} x2={d * 1.25} y2={38} stroke="#7d5f33" strokeWidth={2} />
      ))}
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // the folder's size: home, small on the right for the gauntlet, home again
  const shrink = win(T, W.l3, 1.3, ease.move) * (1 - win(T, W.l6 + 0.3, 1.3, ease.move));
  const fk = lerp(1, SMALL.k, shrink);
  const ftx = lerp(0, SMALL.tx, shrink);
  const fty = lerp(0, SMALL.ty, shrink);
  const inner = clamp01(1 - shrink * 2.5); // words inside the folder only at home size

  const folderIn = win(T, 0, 0.9, ease.move);
  const tabIn = win(T, W.folder, 0.5);
  const specIn = win(T, W.spec, 0.6, ease.pop);
  const roomsIn = win(T, W.rooms, 0.8, ease.move);

  // line 1: scratch
  const scratchLbl = win(T, W.scratch, 0.5);
  const evaporate = win(T, W.evaporates, 1.6, ease.move);
  const bIn = win(T, W.builder, 0.5, ease.pop);
  const clutter = [
    { at: W.scripts, x: 215, label: 'scripts' },
    { at: W.runs, x: 322, label: 'ad hoc|runs' },
    { at: W.dead, x: 428, label: 'dead ends' },
  ];
  const clutterLbl = 1 - win(T, W.none - 0.1, 0.4);
  const notEv = span(T, W.none, W.l2 + 0.9, 0.35, 0.5);
  const never = span(T, W.committed1, W.l2 + 0.9, 0.4, 0.5);
  const forBuilder = span(T, W.forBuilder, W.l3, 0.5, 0.4);

  // line 2: evidence room
  const evLbl = win(T, W.second, 0.5);
  const props = [
    { at: W.committed, text: 'committed', icon: 'commit' },
    { at: W.permanent, text: 'permanent', icon: 'lock' },
    { at: W.citable, text: 'citable', icon: 'pin' },
  ];
  const propsOut = 1 - win(T, W.l3, 0.5);
  const everyone = span(T, W.everyone, W.l3, 0.5, 0.4);
  const roomGlow = bump(T, W.second + 0.3, 0.8);

  // the gauntlet
  const gatesIn = win(T, W.gates, 0.9, ease.move);
  const toBadge = win(T, W.l6 + 0.3, 1.3, ease.move);
  const badgeOut = 1 - win(T, W.l7 + 0.2, 0.5);
  const gateLblOut = 1 - win(T, W.l6 + 0.2, 0.4);
  const tokenIn = win(T, W.code, 0.5, ease.pop);
  // token x and arc
  let tx = START;
  let ty = GB - 32;
  if (T >= A0 && T < W.sends) tx = Math.min(A_STOP, START + (T - A0) * A_V);
  if (T >= W.sends && T < B0) {
    const u = ease.move(clamp01((T - W.sends) / 1.2));
    tx = lerp(A_STOP, START, u);
    ty = GB - 32 - Math.sin(u * Math.PI) * 170;
  }
  if (T >= B0) tx = Math.min(DOOR, START + (T - B0) * B_V);
  const shake = bump(T, W.failure, 0.25) * 8 * Math.sin(T * 60);
  const red = win(T, W.failure - 0.05, 0.2) * (1 - win(T, W.fixes, 0.6));
  const tokenOut = 1 - win(T, B0 + 3.5, 0.4);
  const codeLbl = span(T, W.code, W.failuresCheap, 0.4, 0.4);
  const gateColor = (k: number) => {
    const failedHere = k === 2 && T >= W.failure - 0.05 && T < W.fixes + 0.6;
    if (failedHere) return RED;
    if (T >= passB[k]) return GREEN;
    if (k < 2 && T >= passA[k] && T < W.top) return GREEN;
    return '#7b879c';
  };
  const costArrow = span(T, W.ascending, W.end3 + 0.4, 0.8, 0.5);
  const cheap = span(T, W.cheap, W.end3 + 0.9, 0.5, 0.5);
  const backArc = win(T, W.sends, 1.0, ease.draw);
  const backOut = 1 - win(T, W.patch - 0.4, 0.4);
  const patchU = win(T, W.patch, 0.6, ease.enter);
  const patchX = win(T, W.mid, 0.3);
  const patchOut = 1 - win(T, W.end4 + 0.3, 0.5);
  const skipped = bump(T, W.reearns + 0.3, 0.6) + bump(T, W.reearns + 1.3, 0.6);
  const greenLine = win(T, W.everyGate, 1.0, ease.draw);
  const allGreenLbl = span(T, W.everyGate + 1.0, W.l6 + 0.3, 0.5, 0.4);
  const auditorLbl = span(T, W.auditor - 0.1, W.l6 + 0.3, 0.4, 0.4);

  // line 6: the recorded run
  const rec = span(T, W.counts, W.crystallize, 0.4, 0.6);
  const recPulse = 0.6 + 0.4 * Math.sin(T * 5);
  const journeyU = clamp01((T - W.journeys) / (W.everyBehavior + 0.6 - W.journeys));
  const journeyOp = span(T, W.journeys - 0.3, W.l7 + 0.2, 0.5, 0.5);
  const barsLit = DIFF_BARS.map((_, k) => win(T, W.everyBehavior + 0.3 + k * ((W.executes - W.everyBehavior) / 4.5), 0.4));
  const [bx, by] = (() => {
    // builder: scratch room → walks the journeys
    const home: [number, number] = [535, 340];
    if (T < W.builder6) return home;
    const go = ease.move(clamp01((T - W.builder6) / 0.7));
    if (T < W.journeys) return [lerp(home[0], JOURNEY[0][0], go), lerp(home[1], JOURNEY[0][1], go)] as [number, number];
    const seg = journeyU * (JOURNEY.length - 1);
    const i = Math.min(JOURNEY.length - 2, Math.floor(seg));
    const u = seg - i;
    return [lerp(JOURNEY[i][0], JOURNEY[i + 1][0], u), lerp(JOURNEY[i][1], JOURNEY[i + 1][1], u)] as [number, number];
  })();
  const builderOut = 1 - win(T, W.l7 + 0.1, 0.5);
  const walking = T > W.journeys && T < W.everyBehavior + 0.6;

  // line 7: artifacts
  const files = [
    { at: W.eventLog, text: 'event log', y: 350 },
    { at: W.digests, text: 'digest = fingerprint of state', y: 386 },
    { at: W.integration, text: 'browser traces', y: 422 },
  ];
  const solid = win(T, W.crystallize, 0.8);
  const commitBand = win(T, W.committedCode, 0.6, ease.move);

  // line 8: the claim page
  const pageIn = win(T, W.claim - 0.2, 0.7, ease.move);
  const fields = [
    { at: W.commit, text: 'commit', x: 612, y: 196 },
    { at: W.commands, text: 'commands', x: 928, y: 196 },
    { at: W.where, text: 'where the evidence is', x: 612, y: 246 },
    { at: W.paragraph, text: 'what it shows', x: 928, y: 246 },
  ];

  const fileLblOut = 1 - win(T, W.l8 + 0.8, 0.5);
  const fieldOut = 1 - win(T, W.l9, 0.5);

  // line 9: history
  const ignored = span(T, W.ignored, W.specH - 0.3, 0.5, 0.4);
  const sweep = clamp01((T - W.swept) / 1.4);
  const histLbl = win(T, W.specH - 0.2, 0.5);
  const litSpec = win(T, W.specH, 0.4);
  const litEv = win(T, W.evH, 0.4);
  const litClaim = win(T, W.claimH, 0.4);
  const critic = win(T, W.critic - 0.1, 0.6, ease.pop);

  const march = (T * 18) % 18;
  const glide = (T * 60) % 1400;

  return (
    <g>
      {/* ── the folder ── */}
      <g transform={`translate(${ftx} ${fty}) scale(${fk})`}>
        <defs>
          <linearGradient id={`${UID}-ev`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0f3a37" />
            <stop offset="1" stopColor="#0a2422" />
          </linearGradient>
        </defs>
        <Glow x={F.x + F.w / 2} y={F.y + F.h / 2} r={620} color="#6f86ad" opacity={folderIn * 0.5} />
        <FolderShape x={F.x} y={F.y} w={F.w} h={F.h} stroke="#9fb0c8" fill="#121a29" tab="" opacity={folderIn} />
        <Txt x={F.x + 24} y={F.y + 23} size={30} weight={700} anchor="start" color={INK} opacity={tabIn * (inner > 0.5 ? 1 : 0)}>
          a task folder
        </Txt>
        {/* readme.md, the spec */}
        <g opacity={specIn}>
          <Glow x={200} y={185} r={90} color="#cbd5e1" opacity={litSpec} />
          <DocIcon x={200} y={185 - (1 - specIn) * 40} w={58} h={74} color={litSpec > 0.5 ? INK : SOFT} fill="#1d2738" />
          <Txt x={250} y={172} size={30} weight={700} anchor="start" color={INK} opacity={inner}>
            readme.md
          </Txt>
          <Txt x={250} y={208} size={26} weight={500} anchor="start" color={SOFT} opacity={inner * (1 - win(T, W.l3, 0.4))}>
            = the spec
          </Txt>
        </g>
        {/* scratch room */}
        {roomsIn > 0.01 && evaporate < 1 && (
          <g opacity={roomsIn * (1 - evaporate)} transform={`translate(0 ${-evaporate * 30})`}>
            <rect x={S.x} y={S.y} width={S.w * roomsIn} height={S.h} rx={12} fill="rgba(141,162,190,0.05)" stroke={GREY} strokeWidth={3} strokeDasharray="12 9" strokeDashoffset={-march} />
            <Txt x={S.x + 22} y={S.y + 28} size={32} weight={700} anchor="start" color={GREY} opacity={scratchLbl * inner}>
              scratch
            </Txt>
            {clutter.map((c, k) => {
              const u = win(T, c.at, 0.5, ease.pop);
              if (u <= 0.01) return null;
              const jig = Math.sin(T * 1.7 + k * 2) * 2;
              return (
                <g key={k} opacity={u}>
                  {k === 0 && (
                    <g>
                      <DocIcon x={c.x - 12} y={392 + jig} color={GREY} fill="rgba(141,162,190,0.08)" dashed />
                      <DocIcon x={c.x + 14} y={384 - jig} color={GREY} fill="rgba(141,162,190,0.08)" dashed />
                    </g>
                  )}
                  {k === 1 && (
                    <path d={`M ${c.x - 40} ${400} q 14 -30 28 0 t 28 0 t 28 0`} fill="none" stroke={GREY} strokeWidth={4} strokeDasharray="7 6" strokeDashoffset={-march * 1.5} transform={`translate(0 ${-6 + jig})`} />
                  )}
                  {k === 2 && (
                    <g stroke={GREY} strokeWidth={4} strokeLinecap="round" fill="none">
                      <line x1={c.x - 40} y1={392} x2={c.x + 10 + jig} y2={392} />
                      <path d={`M ${c.x + jig} ${382} L ${c.x + 12 + jig} ${392} L ${c.x + jig} ${402}`} />
                      <line x1={c.x + 24} y1={370} x2={c.x + 24} y2={414} strokeWidth={6} stroke={RED} />
                    </g>
                  )}
                  {c.label.split('|').map((part, j) => (
                    <Txt key={j} x={c.x} y={438 + j * 26} size={24} weight={600} color={SOFT} opacity={clutterLbl * inner}>
                      {part}
                    </Txt>
                  ))}
                </g>
              );
            })}
            <g opacity={inner}>
              <Stamp x={318} y={378} text="not evidence" color="#b6c2d4" size={32} rot={-7} opacity={notEv} scale={lerp(1.5, 1, win(T, W.none, 0.3))} />
              <GitStrike x={250} y={448} opacity={never} />
              <Txt x={282} y={450} size={26} weight={600} anchor="start" color={SOFT} opacity={never}>
                never committed
              </Txt>
            </g>
          </g>
        )}
        {/* the sweep */}
        {sweep > 0 && sweep < 1 && (
          <g opacity={Math.min(1, sweep * 6, (1 - sweep) * 6)}>
            {[0, 1, 2, 3, 4, 5, 6].map((k) => (
              <circle key={k} cx={lerp(S.x + 20, S.x + S.w - 10, sweep) + 30 + k * 9} cy={S.y + S.h - 8 - (k % 3) * 7 - Math.sin(T * 7 + k) * 3} r={3 + (k % 2)} fill="#9aa7bd" opacity={0.7} />
            ))}
            <Broom x={lerp(S.x + 20, S.x + S.w - 10, sweep)} y={S.y + S.h - 46} rot={-18 + 30 * Math.sin(sweep * 18)} />
          </g>
        )}
        {/* evidence room */}
        {roomsIn > 0.01 && (
          <g opacity={roomsIn}>
            <Glow x={E.x + E.w / 2} y={E.y + E.h / 2} r={330} color={TEAL} opacity={0.4 + roomGlow + litEv * 0.6} />
            <rect x={E.x + E.w * (1 - roomsIn)} y={E.y} width={E.w * roomsIn} height={E.h} rx={12} fill={`url(#${UID}-ev)`} stroke={TEAL} strokeWidth={4} />
            <rect x={E.x} y={E.y} width={E.w} height={E.h} rx={12} fill="none" stroke={TEAL_T} strokeWidth={4} strokeDasharray="70 1330" strokeDashoffset={-glide} opacity={0.9} />
            <Txt x={E.x + 22} y={E.y + 28} size={32} weight={700} anchor="start" color={TEAL_T} opacity={evLbl * inner}>
              evidence/
            </Txt>
          </g>
        )}
        {/* the builder in the workshop */}
        {bIn * builderOut > 0.01 && (
          <g opacity={bIn * builderOut}>
            <BuilderToken uid={`${UID}-b`} x={bx} y={by + (walking ? -Math.abs(Math.sin(T * 9)) * 6 : 0)} r={32} swing={T > W.builder && T < W.end1 ? -30 * Math.max(0, Math.sin(T * 6)) : 0} />
            <Txt x={535} y={392} size={26} color={BLUE_T} opacity={inner * (1 - forBuilder) * (1 - win(T, W.builder6, 0.3))}>
              builder
            </Txt>
            <Txt x={505} y={392} size={26} color={BLUE_T} opacity={inner * forBuilder}>
              for the builder
            </Txt>
          </g>
        )}
        {/* line 2: what the evidence room means */}
        <g opacity={inner * propsOut}>
          {props.map((p, k) => {
            const u = win(T, p.at, 0.45, ease.pop);
            if (u <= 0.01) return null;
            const y = 350 + k * 44;
            return (
              <g key={k} opacity={u}>
                {p.icon === 'commit' && (
                  <g>
                    <line x1={652} x2={688} y1={y} y2={y} stroke={TEAL_T} strokeWidth={3} />
                    <circle cx={670} cy={y} r={8} fill={TEAL_T} />
                  </g>
                )}
                {p.icon === 'lock' && (
                  <g>
                    <path d={`M 662 ${y - 4} v -6 a 8 8 0 0 1 16 0 v 6`} fill="none" stroke={TEAL_T} strokeWidth={3} />
                    <rect x={657} y={y - 4} width={26} height={18} rx={3} fill={TEAL_T} />
                  </g>
                )}
                {p.icon === 'pin' && (
                  <g>
                    <line x1={670} x2={670} y1={y - 6} y2={y + 12} stroke="#e7ecf3" strokeWidth={3} />
                    <circle cx={670} cy={y - 7} r={8} fill={MAG_HI} />
                  </g>
                )}
                <Txt x={700} y={y + 2} size={30} weight={700} anchor="start" color={INK}>
                  {p.text}
                </Txt>
              </g>
            );
          })}
          <g opacity={everyone}>
            {[0, 1, 2, 3].map((k) => (
              <Person key={k} x={930 + k * 50 + (1 - everyone) * 40} y={398} s={0.62} color={k === 0 ? INK : SOFT} opacity={1 - k * 0.15} />
            ))}
            <Txt x={1005} y={450} size={26} color={SOFT}>
              for everyone after
            </Txt>
          </g>
        </g>
        {/* line 6: journeys under recording, the diff's lines lighting */}
        {journeyOp > 0.01 && (
          <g opacity={journeyOp}>
            <polyline points={JOURNEY.map((p) => p.join(',')).join(' ')} fill="none" stroke={rgba(TEAL_T, 0.35)} strokeWidth={4} strokeDasharray="4 10" strokeLinecap="round" />
            <polyline
              points={JOURNEY.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke={TEAL_T}
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray={400}
              strokeDashoffset={400 * (1 - journeyU)}
            />
            {JOURNEY.map((p, k) => (
              <circle key={k} cx={p[0]} cy={p[1]} r={8} fill={journeyU * 3 >= k - 0.01 ? TEAL_T : '#1d3b3a'} stroke={TEAL_T} strokeWidth={2} />
            ))}
            <Txt x={800} y={462} size={26} color={TEAL_T}>
              journeys
            </Txt>
            {DIFF_BARS.map((w, k) => (
              <rect key={k} x={990} y={346 + k * 21} width={w} height={11} rx={6} fill={mix('#46546b', GREEN, barsLit[k])} />
            ))}
            <Txt x={1040} y={462} size={26} color={barsLit[4] > 0.5 ? GREEN_T : SOFT}>
              changed lines
            </Txt>
          </g>
        )}
        {rec > 0.01 && (
          <g opacity={rec}>
            <circle cx={1104} cy={E.y + 28} r={20} fill={rgba(RED, 0.25 * recPulse)} />
            <circle cx={1104} cy={E.y + 28} r={11} fill={RED} opacity={0.6 + 0.4 * recPulse} />
            <Txt x={1082} y={E.y + 30} size={26} weight={700} anchor="end" color={RED_T}>
              recording
            </Txt>
          </g>
        )}
        {/* line 7: the artifacts */}
        {files.map((f, k) => {
          const u = win(T, f.at, 0.7, ease.move);
          if (u <= 0.01) return null;
          const fx = lerp(1104, 668, u);
          const fy = lerp(E.y + 28, f.y, u);
          return (
            <g key={k}>
              <Glow x={fx} y={fy} r={50} color={TEAL} opacity={bump(T, W.crystallize + 0.3, 0.6)} />
              <DocIcon x={fx} y={fy} w={30} h={36} color={TEAL_T} fill={solid > 0.5 ? rgba(TEAL, 0.55) : rgba(TEAL, 0.1)} dashed={solid < 0.5} />
              <Txt x={698} y={f.y + 2} size={k === 1 ? 26 : 28} weight={700} anchor="start" color={INK} opacity={win(T, f.at + 0.3, 0.4) * inner * fileLblOut}>
                {f.text}
              </Txt>
            </g>
          );
        })}
        {commitBand > 0.01 && (
          <g>
            <rect x={E.x + 12} y={443} width={(E.w - 24) * commitBand} height={28} rx={8} fill={rgba(GREEN, 0.85)} />
            <Txt x={E.x + E.w / 2} y={458} size={22} weight={800} color="#05261b" opacity={win(T, W.committedCode + 0.3, 0.4) * inner * fileLblOut}>
              committed with the code
            </Txt>
          </g>
        )}
        {/* line 8: the claim, written into the task log */}
        {pageIn > 0.01 && (
          <g opacity={pageIn}>
            <Glow x={865} y={192} r={300} color={MAG_HI} opacity={litClaim * 0.8} />
            <rect x={590} y={112 + (1 - pageIn) * 20} width={550} height={164} rx={12} fill="#1d1422" stroke={litClaim > 0.5 ? MAG_T : MAG_HI} strokeWidth={3} />
            {fields.map((f, k) => {
              const u = win(T, f.at, 0.4);
              return (
                <g key={k} opacity={0.35 + 0.65 * u}>
                  <rect x={f.x} y={f.y - 9} width={16} height={16} rx={3} fill={u > 0.5 ? MAG_HI : 'none'} stroke={MAG_HI} strokeWidth={2.5} />
                  <rect x={f.x + 28} y={f.y - 5} width={k % 2 ? 150 : 220} height={10} rx={5} fill={rgba(MAG_T, 0.45)} opacity={1 - fieldOut} />
                  <Txt x={f.x + 26} y={f.y + 1} size={24} weight={600} anchor="start" color={u > 0.5 ? INK : '#7d8aa0'} opacity={inner * fieldOut}>
                    {f.text}
                  </Txt>
                </g>
              );
            })}
            <ClaimCard uid={UID} x={720} y={124 + (1 - pageIn) * 20} scale={0.4} rot={-4 + Math.sin(T * 1.3) * 1.2} glow={0.4} />
          </g>
        )}
        {/* line 9: what is history */}
        <g opacity={inner}>
          <GitStrike x={250} y={360} opacity={ignored} />
          <Txt x={286} y={362} size={30} weight={700} anchor="start" color={SOFT} opacity={ignored}>
            ignored by git
          </Txt>
          <Txt x={S.x + 24} y={340} size={34} weight={800} anchor="start" color={INK} opacity={histLbl}>
            history:
          </Txt>
          <Txt x={S.x + 24} y={384} size={30} weight={700} anchor="start" color={SOFT} opacity={histLbl}>
            <tspan fill={litSpec > 0.5 ? INK : SOFT}>spec</tspan>
            <tspan> · </tspan>
            <tspan fill={litEv > 0.5 ? TEAL_T : SOFT}>evidence</tspan>
            <tspan> · </tspan>
            <tspan fill={litClaim > 0.5 ? MAG_T : SOFT}>claim</tspan>
          </Txt>
          <CriticToken uid={`${UID}-c`} x={210} y={442} r={30} opacity={critic} />
          <Txt x={256} y={444} size={28} weight={700} anchor="start" color={RED_T} opacity={critic}>
            the critic is next
          </Txt>
        </g>
      </g>

      {/* ── the gauntlet ── */}
      {gatesIn > 0.01 && badgeOut > 0.01 && (
        <g opacity={badgeOut}>
          {GATES.map((g, k) => {
            const u = clamp01(gatesIn * 2.2 - k * 0.3);
            const x = lerp(g.x, BADGE[k].x, toBadge);
            const base = lerp(GB, BADGE[k].base, toBadge);
            const h = lerp(g.h, g.h * 0.26, toBadge) * u;
            const w = lerp(70, 16, toBadge);
            const named = bump(T, g.said + 0.2, 0.6);
            const c = gateColor(k);
            return (
              <g key={k}>
                <Gate x={x} h={h} base={base} w={w} color={c} glow={named + (c === GREEN ? 0.6 : c === RED ? 1 : 0) * (1 - toBadge)} opacity={u} />
                <Txt x={g.x} y={GB + 32} size={26} weight={700} color={c === '#7b879c' ? SOFT : c} opacity={win(T, g.said - 0.05, 0.4) * gateLblOut}>
                  {g.name}
                </Txt>
              </g>
            );
          })}
          <Txt x={800} y={222} size={26} weight={600} anchor="start" color={GREEN_T} opacity={toBadge}>
            gates: passed, not rerun
          </Txt>
        </g>
      )}
      {costArrow > 0.01 && (
        <g opacity={costArrow}>
          <line x1={110} y1={268} x2={lerp(110, 690, win(T, W.ascending, 0.9, ease.draw))} y2={lerp(268, 128, win(T, W.ascending, 0.9, ease.draw))} stroke={SOFT} strokeWidth={3} strokeDasharray="8 8" />
          <path d="M 676 126 L 700 124 L 688 145 Z" fill={SOFT} opacity={win(T, W.ascending + 0.8, 0.3)} />
          <Txt x={712} y={108} size={28} weight={700} anchor="start" color={SOFT} opacity={win(T, W.ascending + 0.6, 0.4)}>
            cost
          </Txt>
        </g>
      )}
      <Txt x={110} y={476} size={30} weight={700} anchor="start" color={INK} opacity={cheap}>
        cheap checks first
      </Txt>
      {backArc > 0.01 && backOut > 0.01 && (
        <g opacity={backOut}>
          <path d={`M ${A_STOP - 10} ${GB - 64} Q 220 120 ${START + 6} ${GB - 66}`} fill="none" stroke={RED_T} strokeWidth={4} strokeDasharray={520} strokeDashoffset={520 * (1 - backArc)} />
          <path d={`M ${START - 6} ${GB - 80} L ${START + 8} ${GB - 58} L ${START + 22} ${GB - 82} Z`} fill={RED_T} opacity={win(T, W.sends + 0.8, 0.3)} />
          <Txt x={225} y={168} size={30} weight={700} color={RED_T} opacity={win(T, W.sends + 0.2, 0.4)}>
            fail → back to the top
          </Txt>
        </g>
      )}
      {patchU > 0.01 && patchOut > 0.01 && (
        <g opacity={patchOut}>
          <g transform={`translate(400 ${lerp(70, 196, patchU) - patchX * 16}) rotate(-14)`} opacity={1 - patchX * 0.35}>
            <rect x={-44} y={-16} width={88} height={32} rx={16} fill="rgba(251,191,36,0.15)" stroke="#e8c27a" strokeWidth={3} strokeDasharray="7 5" />
            <rect x={-14} y={-12} width={28} height={24} rx={4} fill="rgba(232,194,122,0.35)" />
          </g>
          <Cross x={400} y={196 - patchX * 16} size={54} opacity={patchX} />
          <Txt x={400} y={128} size={28} weight={700} color={SOFT} opacity={win(T, W.patch + 0.3, 0.4)}>
            a mid-line patch skips gates
          </Txt>
          {skipped > 0.01 &&
            [0, 1].map((k) => <rect key={k} x={GATES[k].x - 46} y={GB - GATES[k].h - 16} width={92} height={GATES[k].h + 22} rx={10} fill="none" stroke={RED_T} strokeWidth={3} strokeDasharray="8 6" opacity={Math.min(1, skipped)} />)}
        </g>
      )}
      {greenLine > 0.01 && toBadge < 0.99 && (
        <polyline
          points={GATES.map((g) => `${g.x},${GB - g.h - 22}`).join(' ')}
          fill="none"
          stroke={GREEN}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={600}
          strokeDashoffset={600 * (1 - greenLine)}
          opacity={1 - toBadge}
        />
      )}
      <Txt x={400} y={74} size={26} weight={700} color={SOFT} opacity={auditorLbl}>
        last pass: a fresh auditor
      </Txt>
      <Txt x={400} y={112} size={32} weight={800} color={GREEN_T} opacity={allGreenLbl}>
        all five green, one pass
      </Txt>
      <CodeToken x={tx + shake} y={ty} red={red} opacity={tokenIn * tokenOut} />
      <Txt x={START + 8} y={GB - 84} size={28} weight={700} color={BLUE_T} opacity={codeLbl}>
        code
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
