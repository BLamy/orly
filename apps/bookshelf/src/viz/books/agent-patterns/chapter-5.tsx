// Agent Patterns, chapter 5: the four machines of the book land on one map cut by two questions; then everything is
// killed mid-flight, each machine's tape survives, a wake replays every tape, and the guards stop the twins.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER_INK,
  AMBER_LIT,
  AMBER_TEXT,
  CastDefs,
  Cross,
  DARK_RING,
  DIM,
  GOLD,
  INK,
  NAVY,
  PAPER_INK,
  RED,
  RED_TEXT,
  SOFT,
  Spot,
  TEAL_LIT,
  Tape,
  Txt,
  WakePulse,
  blip,
  clamp01,
  lerp,
  mix,
  span,
  win,
} from './cast';
import type { P, TapeRow } from './cast';

const voice = voiceTrack(recording);
const UID = 'agent-patterns-5';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tFour = voice.on(0, 'four machines');
const tPlatform = voice.on(0, 'one platform');
const tMap = voice.on(0, 'single map');
const tTwoQ = voice.on(0, 'two questions');
const tQ1 = voice.on(1, 'question one');
const tAllAtOnce = voice.on(1, 'all at once');
const tOneAfter = voice.on(1, 'one after another');
const tFanShatter = voice.on(1, 'the fan');
const tShatter = voice.on(1, 'the shatter');
const tRail = voice.on(1, 'the rail');
const tSwitch = voice.on(1, 'the switch');
const tAsComes = voice.on(1, 'as it comes');
const tQ2 = voice.on(2, 'question two');
const tFixed = voice.on(2, 'fixed in the code');
const tDecided = voice.on(2, 'decided');
const tRoles = voice.on(2, 'named roles');
const tStages = voice.on(2, 'numbered stages');
const tChunks = voice.on(2, 'chunks');
const tRequests = voice.on(2, 'requests');
const tPhrases = [voice.on(3, 'multiple perspectives'), voice.on(3, 'process the chunks'), voice.on(3, 'step by step'), voice.on(3, 'classify and route')];
const tKill = voice.on(4, 'kill everything');
const tCuts = [voice.on(4, 'mid fan-out'), voice.on(4, 'mid stage two'), voice.on(4, 'mid dispatch')];
const tDies = voice.on(4, 'every process');
const tNow = voice.on(4, 'right now');
const tSurvived = voice.on(5, 'what survived');
const tEvery = [voice.on(5, 'every spawn'), voice.on(5, 'every status'), voice.on(5, 'every result')];
const tAppended = voice.on(5, 'appended');
const tReplays = voice.on(6, 'wake loads');
const tTop = voice.on(6, 'again from the top');
const tSpawnsNone = voice.on(6, 'manager spawns none');
const tStaysTwo = voice.on(6, 'status stays');
const tReadsEight = voice.on(6, 'counter reads');
const tRunAgain = voice.on(7, 'run the handler again');
const tSafe = voice.on(7, 'safe to repeat');
const tPipeline = voice.on(7, 'pipeline');
const tManagerWorker = voice.on(7, 'manager-worker');
const tTable = voice.on(7, 'children table');
const tEachSpawn = voice.on(7, 'each spawn');
const tStreams = voice.on(8, 'streams');
const tSyncs = voice.on(8, 'state that syncs');
const tShapes = voice.on(8, 'four shapes');
const tTwoQ8 = voice.on(8, 'two questions');
const tRepeat = voice.on(8, 'wakes can repeat');
const tGuards = voice.on(8, 'guards matter');

// ── the map ────────────────────────────────────────────────────────────────
const MX0 = 320;
const MX1 = 1240;
const MXM = 780;
const MY0 = 84;
const MY1 = 560;
const MYM = 322;
const CELL = [
  { x: MX0, y: MY0 }, // fan: all at once, fixed
  { x: MXM, y: MY0 }, // shatter: all at once, decided by input
  { x: MX0, y: MYM }, // rail: one after another, fixed
  { x: MXM, y: MYM }, // switch: as each request comes, decided by input
];
const ICON = CELL.map((c) => [c.x + 130, c.y + 66] as P);
// the guard's badge: right of each machine, clear of its neighbour
const SIDE = CELL.map((c) => [c.x + 262, c.y + 66] as P);
const TAPE_AT = CELL.map((c) => ({ x: c.x + 22, y: c.y + 126, w: 416, h: 106 }));
// one message at a time, in the strip above the map, while the column names are away
const STRIP_Y = 50;
// where the machines lie before the map sorts them
const PILE: P[] = [
  [600, 230],
  [900, 250],
  [700, 420],
  [980, 430],
];
const MOVE_AT = [tFanShatter, tShatter, tRail, tSwitch];
const NAMES = ['the fan', 'the shatter', 'the rail', 'the switch'];
const CAPTIONS = ['named roles', 'chunks', 'numbered stages', 'requests'];
const CAPTION_AT = [tRoles, tChunks, tStages, tRequests];
const PHRASES = ['“multiple perspectives”', '“process in parallel”', '“step by step”', '“classify and route”'];
const CUT_LABEL = ['mid fan-out', '', 'mid stage two', 'mid dispatch'];
const CUT_AT = [tCuts[0], tCuts[0] + 0.25, tCuts[1], tCuts[2]];

// the tapes that survive, oldest row first; each row is a spawn (0), a status (1) or a result (2)
type Kind = 0 | 1 | 2;
const TAPES: { cells: string[]; kind: Kind }[][] = [
  [
    { cells: ['child', 'optimist'], kind: 0 },
    { cells: ['child', 'pessimist'], kind: 0 },
    { cells: ['child', 'pragmatist'], kind: 0 },
  ],
  [
    { cells: ['child', 'chunk 0 … chunk 7'], kind: 0 },
    { cells: ['counter', '8'], kind: 2 },
    { cells: ['status', 'mapping'], kind: 1 },
  ],
  [
    { cells: ['spawn', 'preprocessor'], kind: 0 },
    { cells: ['output', 'stage 1'], kind: 2 },
    { cells: ['status', 'stage_2'], kind: 1 },
  ],
  [
    { cells: ['child', 'research'], kind: 0 },
    { cells: ['child', 'coding'], kind: 0 },
    { cells: ['status', 'dispatching'], kind: 1 },
  ],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── the four little machines ───────────────────────────────────────────────
const GREY = DARK_RING;
function MiniRing({ x, y, r, dead }: { x: number; y: number; r: number; dead: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={NAVY} stroke={GREY} strokeWidth={3} />
      {dead < 0.99 && <circle cx={x} cy={y} r={r} fill={`url(#${UID}-ring)`} stroke="#ffe7a3" strokeWidth={3} opacity={1 - dead} />}
    </g>
  );
}
function MiniWorker({ x, y, w, h, dead, pulse = 0 }: { x: number; y: number; w: number; h: number; dead: number; pulse?: number }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={5} fill="none" stroke={GREY} strokeWidth={2.5} />
      {dead < 0.99 && <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={5} fill={`url(#${UID}-worker)`} stroke={TEAL_LIT} strokeWidth={1.5} opacity={1 - dead} />}
      {pulse > 0.01 && dead < 0.5 && <rect x={x - w / 2 - 4 * pulse} y={y - h / 2 - 4 * pulse} width={w + 8 * pulse} height={h + 8 * pulse} rx={7} fill="none" stroke={TEAL_LIT} strokeWidth={2} opacity={(1 - pulse) * 0.7} />}
    </g>
  );
}
function Machine({ kind, x, y, dead, glow, T, cut }: { kind: number; x: number; y: number; dead: number; glow: number; T: number; cut: number }) {
  const ph = (k: number) => ((T / 1.3 + k * 0.27) % 1 + 1) % 1;
  return (
    <g transform={`translate(${x} ${y})`}>
      {glow > 0.01 && <ellipse cx={0} cy={0} rx={130} ry={72} fill={`url(#${UID}-halo)`} opacity={glow} />}
      {kind === 0 && (
        <g>
          {[-1, 0, 1].map((k) => (
            <line key={k} x1={0} y1={22} x2={k * 62} y2={-22 + Math.abs(k) * 12} stroke={dead > 0.5 ? GREY : TEAL_LIT} strokeOpacity={0.6} strokeWidth={3} />
          ))}
          {[-1, 0, 1].map((k) => (
            <MiniWorker key={k} x={k * 62} y={-28 + Math.abs(k) * 12} w={46} h={30} dead={dead} pulse={ph(k)} />
          ))}
          <MiniRing x={0} y={30} r={22} dead={dead} />
        </g>
      )}
      {kind === 1 && (
        <g>
          <MiniRing x={-86} y={0} r={20} dead={dead} />
          {Array.from({ length: 8 }, (_, i) => {
            const cx = -52 + i * 20;
            return (
              <g key={i}>
                <rect x={cx - 8} y={-34} width={16} height={22} rx={3} fill={dead > 0.5 ? 'none' : '#ffffff'} stroke={dead > 0.5 ? GREY : 'none'} strokeWidth={2} opacity={1 - 0.0 * dead} />
                <MiniWorker x={cx} y={14} w={16} h={16} dead={dead} pulse={ph(i)} />
              </g>
            );
          })}
        </g>
      )}
      {kind === 2 && (
        <g>
          <MiniRing x={-80} y={-28} r={18} dead={dead} />
          <rect x={-96} y={14} width={196} height={6} rx={3} fill={dead > 0.5 ? GREY : '#9aa7bb'} />
          {[-84, -42, 0, 42, 84].map((sx, i) => (
            <circle key={i} cx={sx} cy={17} r={8} fill={i < 2 && dead < 0.5 ? '#5a4100' : NAVY} stroke={dead > 0.5 ? GREY : i <= 2 ? AMBER_TEXT : '#8a96ab'} strokeWidth={3} />
          ))}
          <circle cx={0} cy={17} r={7} fill={dead > 0.5 ? GREY : AMBER_LIT} />
          <rect x={-28} y={-30} width={56} height={34} rx={4} fill={dead > 0.5 ? 'none' : '#ffffff'} stroke={dead > 0.5 ? GREY : 'none'} strokeWidth={2} />
          {dead < 0.5 && [0, 1, 2].map((k) => <rect key={k} x={-22} y={-24 + k * 9} width={30 + (k % 2) * 10} height={4} rx={2} fill="#8793a6" />)}
        </g>
      )}
      {kind === 3 && (
        <g>
          {[-34, 0, 34].map((ey, k) => (
            <path key={k} d={`M -56 0 C -10 0 10 ${ey} 70 ${ey}`} fill="none" stroke={dead > 0.5 ? GREY : '#9aa7bb'} strokeWidth={5} />
          ))}
          <MiniRing x={-70} y={0} r={22} dead={dead} />
          <MiniWorker x={92} y={-34} w={40} h={26} dead={dead} pulse={ph(0)} />
          <MiniWorker x={92} y={0} w={40} h={26} dead={dead} pulse={ph(1)} />
        </g>
      )}
      {cut > 0.01 && (
        <g>
          <line x1={-110 + 0} y1={-60} x2={-110 + 220 * cut} y2={-60 + 120 * cut} stroke={RED} strokeWidth={7} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function Shield({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${ease.pop(clamp01(u))})`}>
      <path d="M 0 -18 L 15 -12 L 13 6 Q 8 16 0 20 Q -8 16 -13 6 L -15 -12 Z" fill={GOLD} stroke="#fff1b8" strokeWidth={2} />
      <path d="M -6 0 L -1 6 L 7 -6" fill="none" stroke={NAVY} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

function Observer({ x, y, kind }: { x: number; y: number; kind: number }) {
  return kind === 0 ? (
    <g transform={`translate(${x} ${y})`}>
      <circle cy={-10} r={11} fill={SOFT} />
      <path d="M -19 18 Q -19 2 0 2 Q 19 2 19 18 Z" fill={SOFT} />
    </g>
  ) : (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-17} y={-15} width={34} height={30} rx={7} fill={`url(#${UID}-worker)`} stroke={TEAL_LIT} strokeWidth={1.5} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── where each machine is ──
  const pos = (k: number): P => {
    const u = win(T, MOVE_AT[k], 1.0, ease.move);
    return [lerp(PILE[k][0], ICON[k][0], u), lerp(PILE[k][1], ICON[k][1], u)];
  };
  const dropIn = (k: number) => win(T, tFour + k * 0.18, 0.6, ease.pop);
  const dead = win(T, tDies, 0.9, ease.move) - win(T, tReplays + 1.0, 0.6);
  const glow = (k: number) => blip(T, tPhrases[k] + 0.1, 1.6) * 0.9 + win(T, tShapes, 0.8) * 0.45 * (1 - dead);
  const cut = (k: number) => win(T, CUT_AT[k], 0.4, ease.draw) * (1 - win(T, tSurvived - 0.6, 0.4));

  // ── the frame and its axes ──
  const frame = win(T, tPlatform, 1.0, ease.draw);
  const axesOut = win(T, tKill, 0.5) - win(T, tShapes, 0.8);
  const axesOp = 1 - axesOut;
  const vAxis = win(T, voice.on(1, 'do the'), 0.9, ease.draw);
  const hLine = win(T, tAllAtOnce, 0.8, ease.draw);
  const vLine = win(T, tFixed - 0.3, 0.8, ease.draw);
  const topBand = win(T, tAllAtOnce, 0.6) * axesOp;
  const botBand = win(T, tOneAfter, 0.6) * axesOp;
  const reqBand = win(T, tAsComes - 0.2, 0.6) * axesOp;
  const fixedLbl = win(T, tFixed, 0.5) * axesOp;
  const decidedLbl = win(T, tDecided, 0.5) * axesOp;
  const q1 = win(T, tQ1, 0.4) * axesOp;
  const q2 = win(T, tQ2, 0.4) * axesOp;
  const qGold = blip(T, tTwoQ8, 1.4);

  // ── line 0 labels ──
  const fourLbl = span(T, tFour + 0.4, tQ1 - 0.3, 0.4, 0.5);
  const twoQ = span(T, tTwoQ, tQ1 - 0.3, 0.4, 0.5);

  // ── captions and phrases ──
  const capOp = (k: number) => span(T, CAPTION_AT[k], voice.at(3) + 0.8, 0.4, 0.5);
  const phraseOp = (k: number) => span(T, tPhrases[k], voice.at(4) + 0.5, 0.4, 0.5);

  // ── the crash ──
  const flash = blip(T, tKill, 0.7);
  const sweep = clamp01((T - tKill) / 0.6);
  const killLbl = span(T, tKill, tDies - 0.2, 0.3, 0.4);
  const cutLbl = (k: number) => span(T, CUT_AT[k], tSurvived - 0.6, 0.3, 0.4);
  const stamp = span(T, tNow - 0.4, tSurvived - 0.6, 0.3, 0.5);

  // ── the survivors ──
  const tapeIn = (k: number) => win(T, tSurvived + k * 0.15, 0.8, ease.move) * (1 - win(T, tShapes, 0.8, ease.move));
  const tapeGlow = blip(T, tReplays + 0.1, 1.4);
  const loopArrow = (k: number) => clamp01((T - (tTop + k * 0.1)) / 1.0);
  const guard = [
    span(T, tSpawnsNone, voice.at(7) - 0.3, 0.4, 0.4),
    span(T, tReadsEight, voice.at(8) - 0.2, 0.4, 0.4),
    span(T, tStaysTwo, tPipeline - 0.1, 0.4, 0.3),
  ];
  // a row lights when its kind is named, when a guard reads it, and when the children table is checked
  const rowGlow = (k: number, j: number) => {
    const kind = TAPES[k][j].kind;
    let g = blip(T, tEvery[kind], 2.2);
    if (k === 0 && kind === 0) g = Math.max(g, guard[0], blip(T, tManagerWorker, 1.4), blip(T, tTable, 1.6));
    if (k === 1 && kind === 2) g = Math.max(g, guard[1]);
    if (k === 2 && kind === 1) g = Math.max(g, guard[2]);
    if (k === 2 && kind === 0) g = Math.max(g, blip(T, tPipeline, 1.4), blip(T, tTable, 1.6));
    return g * 0.8;
  };

  // ── line 7: the switch's cell steps aside to make room for the handler running twice ──
  const brOut = win(T, voice.at(7) - 0.4, 0.6) - win(T, voice.at(8) - 0.1, 0.6);
  const run1 = span(T, voice.at(7), voice.at(8) - 0.3, 0.4, 0.4);
  const run2 = span(T, tSafe - 0.3, voice.at(8) - 0.3, 0.4, 0.4);
  const oncePer = span(T, tPipeline, voice.at(8) - 0.3, 0.4, 0.4);
  const newWorker = win(T, voice.at(7) + 0.6, 0.5, ease.pop);
  const spawnPulse = blip(T, tEachSpawn, 0.9);
  const twin = win(T, tSafe, 0.4);
  const twinCross = win(T, tSafe + 0.35, 0.4);

  // ── the closing ──
  const shields = win(T, tGuards, 0.6);
  const observers = span(T, tSyncs, tShapes - 0.2, 0.6, 0.5);
  const sight = win(T, tSyncs + 0.3, 0.8, ease.draw);
  const repeatLbl = win(T, tRepeat, 0.4);
  const guardsLbl = win(T, tGuards, 0.4);

  // ── the strip above the map: one message at a time ──
  const STRIP: { text: string; color: string; op: number }[] = [
    { text: 'what survived: the streams', color: AMBER_TEXT, op: span(T, tSurvived, tAppended - 0.2, 0.4, 0.3) },
    { text: 'appended before anything went dark', color: INK, op: span(T, tAppended, tReplays - 0.2, 0.3, 0.4) },
    { text: 'the handler runs again from the top', color: GOLD, op: span(T, tTop, voice.on(6, 'guards') - 0.2, 0.4, 0.3) },
    { text: 'guards stop twins', color: GOLD, op: span(T, voice.on(6, 'guards'), voice.at(7) - 0.2, 0.3, 0.4) },
    { text: 'a wake may arrive twice', color: INK, op: span(T, tRunAgain - 0.4, tManagerWorker - 0.2, 0.4, 0.3) },
    { text: 'check the children table before each spawn', color: INK, op: span(T, tManagerWorker, voice.at(8) - 0.3, 0.3, 0.4) },
  ];
  const streamsLbl = span(T, tStreams, tShapes - 0.3, 0.4, 0.3);
  const syncLbl = span(T, tSyncs, tShapes - 0.3, 0.4, 0.3);

  const plate = (x: number, y: number, w: number, op: number) =>
    op > 0.01 ? <rect x={x - w / 2} y={y - 24} width={w} height={48} rx={12} fill="#0c1424" stroke="rgba(255,255,255,0.08)" opacity={op} /> : null;

  return (
    <Camera x={640} y={360} k={1}>
      <CastDefs uid={UID} />
      <Spot uid={UID} x={780} y={322} rx={600} ry={300} />

      {/* ── the frame: one platform ── */}
      {frame > 0.01 && (
        <rect x={MX0} y={MY0} width={MX1 - MX0} height={MY1 - MY0} rx={22} fill="rgba(120,140,180,0.04)" stroke="#55617a" strokeWidth={3} strokeDasharray={`${2900 * frame} 3000`} />
      )}
      {/* row bands */}
      {topBand > 0.01 && <rect x={MX0 + 3} y={MY0 + 3} width={MX1 - MX0 - 6} height={MYM - MY0 - 3} rx={20} fill="rgba(45,212,191,0.05)" opacity={topBand} />}
      {botBand > 0.01 && <rect x={MX0 + 3} y={MYM} width={MXM - MX0 - 3} height={MY1 - MYM - 3} rx={20} fill="rgba(167,139,250,0.06)" opacity={botBand} />}
      {reqBand > 0.01 && (
        <g opacity={reqBand}>
          <rect x={MXM} y={MYM} width={MX1 - MXM - 3} height={MY1 - MYM - 3} rx={20} fill="rgba(251,191,36,0.05)" />
          <Txt x={1134} y={ICON[3][1] - 14} size={22} color={AMBER_TEXT} weight={700}>
            as each
          </Txt>
          <Txt x={1134} y={ICON[3][1] + 14} size={22} color={AMBER_TEXT} weight={700}>
            request comes
          </Txt>
          <Txt x={1134} y={ICON[3][1] + 42} size={22} color={AMBER_TEXT} weight={500}>
            (can overlap)
          </Txt>
        </g>
      )}
      {/* dividers */}
      {hLine > 0.01 && <line x1={MX0} y1={MYM} x2={MX0 + (MX1 - MX0) * hLine} y2={MYM} stroke="#55617a" strokeWidth={2.5} />}
      {vLine > 0.01 && <line x1={MXM} y1={MY0} x2={MXM} y2={MY0 + (MY1 - MY0) * vLine} stroke="#55617a" strokeWidth={2.5} />}

      {/* question 1: the vertical axis */}
      {vAxis > 0.01 && (
        <g opacity={axesOp}>
          <line x1={296} y1={MY0 + 6} x2={296} y2={MY0 + 6 + (MY1 - MY0 - 12) * vAxis} stroke={SOFT} strokeWidth={3} />
          <Txt x={165} y={MY0 + 36} size={22 + 4 * qGold} color={mix(DIM, GOLD, qGold)} weight={700} opacity={q1}>
            question 1 ↓
          </Txt>
          <Txt x={165} y={(MY0 + MYM) / 2 + 14} size={28} color={TEAL_LIT} weight={800} opacity={win(T, tAllAtOnce, 0.4)}>
            all at once
          </Txt>
          <Txt x={165} y={(MYM + MY1) / 2 - 16} size={26} color="#b9a6f5" weight={800} opacity={win(T, tOneAfter, 0.4)}>
            not at
          </Txt>
          <Txt x={165} y={(MYM + MY1) / 2 + 16} size={26} color="#b9a6f5" weight={800} opacity={win(T, tOneAfter, 0.4)}>
            once
          </Txt>
          <Txt x={672} y={ICON[2][1] - 14} size={22} color="#b9a6f5" weight={700} opacity={win(T, tOneAfter, 0.4)}>
            one after
          </Txt>
          <Txt x={672} y={ICON[2][1] + 14} size={22} color="#b9a6f5" weight={700} opacity={win(T, tOneAfter, 0.4)}>
            another
          </Txt>
        </g>
      )}
      {/* question 2: the columns */}
      <Txt x={(MX0 + MXM) / 2} y={MY0 - 26} size={26} color={INK} weight={800} opacity={fixedLbl}>
        fixed in the code
      </Txt>
      <Txt x={(MXM + MX1) / 2} y={MY0 - 26} size={26} color={INK} weight={800} opacity={decidedLbl}>
        decided by what arrives
      </Txt>
      <Txt x={165} y={MY0 - 26} size={22 + 4 * qGold} color={mix(DIM, GOLD, qGold)} weight={700} opacity={q2}>
        question 2 →
      </Txt>

      {/* line 0 */}
      <Txt x={165} y={250} size={36} color={INK} weight={800} opacity={fourLbl}>
        4 machines
      </Txt>
      <Txt x={165} y={312} size={36} color={GOLD} weight={800} opacity={twoQ}>
        2 questions
      </Txt>
      {[0, 1].map((k) => {
        const u = win(T, tTwoQ + k * 0.2, 0.7, ease.pop) * (1 - win(T, tQ1 - 0.3, 0.5));
        if (u <= 0.01) return null;
        return (
          <Txt key={k} x={110 + k * 110} y={400 - 30 * u} size={64} color={GOLD} weight={800} opacity={u}>
            ?
          </Txt>
        );
      })}

      {/* ── the tapes ── */}
      {TAPES.map((tape, k) => {
        const u = tapeIn(k);
        const op = k === 3 ? 1 - brOut : 1;
        if (u <= 0.01 || op <= 0.01) return null;
        const t = TAPE_AT[k];
        const rows: TapeRow[] = tape.map((r, j) => ({ at: 0.1 + 0.1 * j, cells: r.cells, inks: [AMBER_INK], glow: rowGlow(k, j) }));
        return (
          <g key={k} opacity={op}>
            <Tape uid={UID} part={`-${k}`} T={T} x={t.x} y={t.y} w={t.w} h={t.h} rows={rows} cols={[48, 160]} rowH={30} size={21} reveal={u} glow={tapeGlow} />
          </g>
        );
      })}
      {/* wakes into the tapes, rows rising into the machines */}
      {TAPES.map((_, k) => {
        const t = TAPE_AT[k];
        const u = (T - (tReplays + k * 0.08)) / 0.7;
        const rise = clamp01((T - (tReplays + 0.6 + k * 0.08)) / 0.7);
        return (
          <g key={k}>
            <WakePulse uid={UID} u={u} r={10} at={(v) => [lerp(t.x - 30, t.x + 60, v), t.y + 30 - Math.sin(v * Math.PI) * 30]} />
            {rise > 0 &&
              rise < 1 &&
              [0, 1, 2].map((j) => {
                const e = ease.move(clamp01(rise * 1.3 - j * 0.15));
                return <rect key={j} x={t.x + 80 + j * 90} y={lerp(t.y + 20, ICON[k][1], e)} width={60} height={12} rx={4} fill="#f4ecd8" opacity={1 - e} />;
              })}
          </g>
        );
      })}

      {/* ── the machines ── */}
      {[0, 1, 2, 3].map((k) => {
        const op = dropIn(k) * (k === 3 ? 1 - brOut : 1);
        if (op <= 0.01) return null;
        const p = pos(k);
        return (
          <g key={k} opacity={op}>
            <Machine kind={k} x={p[0]} y={p[1]} dead={dead} glow={glow(k)} T={T} cut={cut(k)} />
          </g>
        );
      })}
      {/* names of the machines, on their words, as each one goes to its cell */}
      {[0, 1, 2, 3].map((k) => {
        const u = span(T, MOVE_AT[k] - 0.1, voice.at(2) - 0.2, 0.4, 0.5);
        if (u <= 0.01) return null;
        const p = pos(k);
        return (
          <Txt key={k} x={p[0]} y={p[1] + 74} size={24} color={SOFT} weight={700} opacity={u}>
            {NAMES[k]}
          </Txt>
        );
      })}

      {/* the loop arrow: the handler runs from the top */}
      {[0, 1, 2, 3].map((k) => {
        const u = loopArrow(k);
        if (u <= 0 || u >= 1) return null;
        const [x, y] = ICON[k];
        const a = u * Math.PI * 2;
        return (
          <g key={k} transform={`translate(${x + 112} ${y - 40}) rotate(${(a * 180) / Math.PI})`} opacity={Math.sin(u * Math.PI)}>
            <path d="M 0 -16 A 16 16 0 1 1 -14 -8" fill="none" stroke={GOLD} strokeWidth={4} strokeLinecap="round" />
            <path d="M -18 -16 L -14 -6 L -4 -10" fill="none" stroke={GOLD} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })}

      {/* captions (question 2), then the phrases people say */}
      {[0, 1, 2, 3].map((k) => (
        <Txt key={`c${k}`} x={TAPE_AT[k].x + TAPE_AT[k].w / 2} y={TAPE_AT[k].y + 34} size={26} color={k === 0 || k === 2 ? INK : AMBER_TEXT} weight={800} opacity={capOp(k)}>
          {CAPTIONS[k]}
        </Txt>
      ))}
      {[0, 1, 2, 3].map((k) => {
        const o = phraseOp(k);
        if (o <= 0.01) return null;
        const x = TAPE_AT[k].x + TAPE_AT[k].w / 2;
        const y = TAPE_AT[k].y + 66;
        const w = PHRASES[k].length * 12.5 + 30;
        return (
          <g key={`p${k}`} opacity={o} transform={`translate(0 ${8 * (1 - win(T, tPhrases[k], 0.4, ease.pop))})`}>
            <rect x={x - w / 2} y={y - 22} width={w} height={44} rx={22} fill="#ffffff" />
            <path d={`M ${x - 10} ${y - 22} L ${x} ${y - 36} L ${x + 10} ${y - 22} Z`} fill="#ffffff" />
            <Txt x={x} y={y + 1} size={23} color={PAPER_INK} weight={700}>
              {PHRASES[k]}
            </Txt>
          </g>
        );
      })}

      {/* the cuts' names, under each machine */}
      {[0, 2, 3].map((k) => (
        <Txt key={k} x={ICON[k][0]} y={CELL[k].y + 166} size={28} color={RED_TEXT} weight={800} opacity={cutLbl(k)}>
          {CUT_LABEL[k]}
        </Txt>
      ))}

      {/* guards on replay: each reads its tape */}
      {(
        [
          [0, 'no twins', guard[0]],
          [1, 'counter 8', guard[1]],
          [2, 'stage_2', guard[2]],
          [2, 'once per stage', oncePer],
        ] as [number, string, number][]
      ).map(([k, text, o], j) => {
        if (o <= 0.01) return null;
        return (
          <g key={j} opacity={o}>
            <Shield x={SIDE[k][0]} y={SIDE[k][1]} u={1} />
            <Txt x={SIDE[k][0] + 24} y={SIDE[k][1] + 1} size={j === 3 ? 22 : 24} color={GOLD} weight={800} anchor="start">
              {text}
            </Txt>
          </g>
        );
      })}

      {/* line 7: the handler twice, in the switch's cell */}
      {run1 > 0.01 && (
        <g opacity={run1}>
          <Txt x={MXM + 32} y={MYM + 58} size={24} color={INK} weight={700} anchor="start">
            run 1: no child → spawn
          </Txt>
          <g transform={`translate(1180 ${MYM + 58}) scale(${newWorker * (1 + 0.18 * spawnPulse)})`}>
            <rect x={-20} y={-14} width={40} height={28} rx={5} fill={`url(#${UID}-worker)`} stroke={TEAL_LIT} strokeWidth={1.5} />
          </g>
        </g>
      )}
      {run2 > 0.01 && (
        <g opacity={run2}>
          <Txt x={MXM + 32} y={MYM + 116} size={24} color={INK} weight={700} anchor="start">
            run 2: child found → skip
          </Txt>
          <rect x={1160} y={MYM + 102} width={40} height={28} rx={5} fill="none" stroke={TEAL_LIT} strokeWidth={2} strokeDasharray="5 4" opacity={twin} />
          <Cross x={1180} y={MYM + 116} r={18} u={twinCross} width={4} />
        </g>
      )}

      {/* shields that stay: guards matter */}
      <Shield x={SIDE[0][0]} y={SIDE[0][1]} u={shields} />
      <Shield x={SIDE[2][0]} y={SIDE[2][1]} u={shields} />

      {/* observers: state syncs to whoever watches */}
      {observers > 0.01 && (
        <g opacity={observers}>
          {[0, 1, 2].map((k) => {
            const ox = 90 + k * 75;
            const oy = 500 - (k % 2) * 30;
            return (
              <g key={k}>
                <line x1={ox} y1={oy - 24} x2={lerp(ox, TAPE_AT[2].x + 10, sight)} y2={lerp(oy - 24, TAPE_AT[2].y + 40, sight)} stroke={GOLD} strokeWidth={2} strokeDasharray="5 6" strokeDashoffset={-T * 20} />
                <Observer x={ox} y={oy} kind={k === 1 ? 1 : 0} />
              </g>
            );
          })}
        </g>
      )}

      {/* ── the red flash and the stamp ── */}
      {flash > 0.01 && <rect x={-200} y={-200} width={1680} height={1120} fill={RED} opacity={0.28 * flash} />}
      {sweep > 0 && sweep < 1 && <line x1={-100 + sweep * 1500} y1={0} x2={-300 + sweep * 1500} y2={720} stroke={RED} strokeWidth={10} opacity={1 - sweep} />}

      {/* ── the centre plate ── */}
      {plate(MXM, MYM, 360, killLbl)}
      <Txt x={MXM} y={MYM + 1} size={30} color={RED_TEXT} weight={800} opacity={killLbl}>
        kill everything
      </Txt>
      {stamp > 0.01 && (
        <g opacity={stamp} transform={`translate(${MXM} ${MYM}) rotate(-7) scale(${1.25 - 0.25 * win(T, tNow - 0.4, 0.3)})`}>
          <rect x={-170} y={-50} width={340} height={100} rx={12} fill="rgba(12,20,36,0.92)" stroke={RED} strokeWidth={6} />
          <Txt x={0} y={4} size={70} color={RED_TEXT} weight={900} spacing={8}>
            KILLED
          </Txt>
        </g>
      )}

      {/* ── the strip above the map ── */}
      {STRIP.map((m, k) =>
        m.op > 0.01 ? (
          <g key={k} opacity={m.op}>
            {plate(MXM, STRIP_Y, m.text.length * 14.5 + 56, 1)}
            <Txt x={MXM} y={STRIP_Y + 1} size={27} color={m.color} weight={800}>
              {m.text}
            </Txt>
          </g>
        ) : null,
      )}
      {plate(MXM, STRIP_Y, 300, streamsLbl)}
      <Txt x={MXM - 52} y={STRIP_Y + 1} size={28} color={AMBER_TEXT} weight={800} opacity={streamsLbl}>
        streams
      </Txt>
      <Txt x={MXM + 74} y={STRIP_Y + 1} size={28} color={TEAL_LIT} weight={800} opacity={syncLbl}>
        · sync
      </Txt>

      {/* ── the closing words ── */}
      {plate(MXM, MYM - 22, 500, repeatLbl)}
      <Txt x={MXM - 110} y={MYM - 21} size={28} color={INK} weight={800} opacity={repeatLbl}>
        wakes can repeat
      </Txt>
      <Txt x={MXM + 128} y={MYM - 21} size={28} color={GOLD} weight={800} opacity={guardsLbl}>
        · guards matter
      </Txt>
    </Camera>
  );
}
export const vizScene = () => scene;
