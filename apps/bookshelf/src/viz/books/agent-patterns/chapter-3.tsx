// Agent Patterns, chapter 3: a rail with five stops and an amber status token that only moves forward. One payload
// rides it — raw, then clean, then an analysis, then a report — each form left on the rail where it came out, one
// stage per wake, while the parent prints every move on its tape.
import { Camera, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  AMBER_INK,
  AMBER_LIT,
  AMBER_TEXT,
  CastDefs,
  Check,
  Cross,
  DARK_RING,
  GOLD,
  GREEN,
  INK,
  NAVY,
  PAPER_INK,
  ParentRing,
  RED,
  RED_TEXT,
  SOFT,
  Spot,
  TEAL_LIT,
  Tape,
  Txt,
  WakePulse,
  Worker,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  qbez,
  rgba,
  span,
  win,
} from './cast';
import type { P, TapeRow } from './cast';

const voice = voiceTrack(recording);
const UID = 'agent-patterns-3';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tFansOut = voice.on(0, 'fans out');
const tSometimes = voice.on(0, 'sometimes');
const tStageTwo = voice.on(0, 'stage two');
const tCannot = voice.on(0, 'cannot');
const tFinished = voice.on(0, 'finished');
const tOutputInput = voice.on(0, 'output is');
const tStateMachine = voice.on(1, 'state machine');
const tForward = voice.on(1, 'forward');
const tStops = [voice.on(1, 'idle'), voice.on(1, 'stage one'), voice.on(1, 'stage two'), voice.on(1, 'stage three'), voice.on(1, 'done')];
const tStage1 = voice.on(2, 'stage one');
const tSpawn1 = voice.on(2, 'spawns');
const tPre = voice.on(2, 'preprocessor');
const tHands = voice.on(2, 'hands');
const tDark = voice.on(2, 'goes dark');
const tPerWake = voice.on(2, 'one stage per wake');
const tWakeCarries = voice.on(3, 'completion wake');
const tPayload = voice.on(3, 'payload');
const tNoise = voice.on(3, 'noise');
const tMoves = voice.on(3, 'moves exactly');
const tBecomes = voice.on(4, 'becomes');
const tAnalyzer = voice.on(4, 'analyzer');
const tReceives = voice.on(4, 'receives');
const tNever = voice.on(4, 'never sees');
const tOneMore = voice.on(5, 'one more wake');
const tTransform = voice.on(5, 'transformation');
const tAnalysis = voice.on(5, 'analysis');
const tReport = voice.on(5, 'report');
const tReachesDone = voice.on(5, 'reaches done');
const tAtOnce = voice.on(6, 'spawn every');
const tOnceWord = voice.on(6, 'once');
const tCostume = voice.on(6, 'different pattern');
const tRewake = voice.on(6, 're-wake');
const tRestart = voice.on(6, 'restart');
const tAlready = voice.on(6, 'status already');
const tFixed = voice.on(7, 'fixed stages');
const tStrict = voice.on(7, 'strict order');
const tEachOutput = voice.on(7, 'each output');
const tRelay = voice.on(7, 'relay');
const tRace = voice.on(7, 'not a race');

// ── layout ─────────────────────────────────────────────────────────────────
const RAIL_Y = 292;
const STOP_X = [160, 400, 640, 880, 1120];
const STOP_NAMES = ['idle', 'stage_1', 'stage_2', 'stage_3', 'done'];
const WK_Y = 126;
const WK = { w: 196, h: 84 };
const CARD_Y = 224;
const CARD = { w: 176, h: 108 };
// where each form of the payload rests on the rail
const REST_X = [160, 520, 760, 1120];
const RING: P = [130, 476];
const RR = 62;
const LANE = 392;
const TAPE = { x: 232, y: 446, w: 1000, h: 144 };

// timing of the three stages
const ST = [
  { spawn: tSpawn1, name: tSpawn1 + 0.2, feed: tHands, wake: tWakeCarries, out: tNoise - 0.35, gone: tMoves + 0.6 },
  { spawn: tBecomes, name: tBecomes, feed: tBecomes + 0.35, wake: tOneMore - 0.75, out: tTransform - 0.1, gone: tTransform + 1.6 },
  { spawn: tAnalysis - 0.2, name: tAnalysis - 0.2, feed: tAnalysis + 0.15, wake: tReport + 0.15, out: tReport - 0.25, gone: tReachesDone + 1.0 },
];
const WORKER_NAMES = ['preprocessor', 'analyzer', 'synthesizer'];
// token: the stop it sits on, over time
const TOKEN_MOVES: [number, number][] = [
  [tStops[0], 0],
  [tStage1, 1],
  [tMoves, 2],
  [tOneMore + 0.4, 3],
  [tReachesDone, 4],
];

const ROWS: TapeRow[] = [
  { at: tStops[0], cells: ['status', 'idle'], inks: [AMBER_INK] },
  { at: tStage1 + 0.1, cells: ['status', 'stage_1'], inks: [AMBER_INK] },
  { at: ST[0].spawn + 0.2, cells: ['spawn', 'preprocessor', 'input: raw'], inks: [AMBER_INK] },
  { at: tPayload, cells: ['output', 'stage 1', 'cleaned text'], inks: [AMBER_INK] },
  { at: tMoves + 0.1, cells: ['status', 'stage_2'], inks: [AMBER_INK] },
  { at: ST[1].spawn + 0.3, cells: ['spawn', 'analyzer', 'input: cleaned'], inks: [AMBER_INK] },
  { at: tOneMore + 0.5, cells: ['status', 'stage_3'], inks: [AMBER_INK] },
  { at: ST[2].spawn + 0.3, cells: ['spawn', 'synthesizer', 'input: analysis'], inks: [AMBER_INK] },
  { at: tReachesDone + 0.1, cells: ['status', 'done'], inks: [AMBER_INK] },
];

// scribbles for the raw card, seeded
const rand = mulberry32(77);
const SCRIBBLES: string[] = Array.from({ length: 6 }, () => {
  const pts: string[] = [];
  let x = -60 + rand() * 30;
  let y = -14 + rand() * 46;
  pts.push(`M ${x.toFixed(1)} ${y.toFixed(1)}`);
  for (let k = 0; k < 6; k++) {
    x += 10 + rand() * 18;
    y += (rand() - 0.5) * 26;
    pts.push(`Q ${(x - 6).toFixed(1)} ${(y + (rand() - 0.5) * 30).toFixed(1)} ${x.toFixed(1)} ${Math.max(-18, Math.min(40, y)).toFixed(1)}`);
  }
  return pts.join(' ');
});
const MARK_W = Array.from({ length: 12 }, () => 0.35 + rand() * 0.55);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── the payload ────────────────────────────────────────────────────────────
const FORM_NAMES = ['raw input', 'cleaned', 'analysis', 'report'];
function Payload({ x, y, form, scale = 1, op = 1, mess = 0, glow = 0 }: { x: number; y: number; form: number; scale?: number; op?: number; mess?: number; glow?: number }) {
  const named = scale > 0.92;
  if (op <= 0.01 || scale <= 0.01) return null;
  const w = CARD.w;
  const h = CARD.h;
  const bodyTop = -h / 2 + 34;
  return (
    <g opacity={op} transform={`translate(${x} ${y}) scale(${scale})`}>
      {glow > 0.01 && <rect x={-w / 2 - 8} y={-h / 2 - 8} width={w + 16} height={h + 16} rx={14} fill="none" stroke={GOLD} strokeWidth={4} opacity={glow} />}
      <rect x={-w / 2 + 3} y={-h / 2 + 6} width={w} height={h} rx={9} fill="rgba(0,0,0,0.4)" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={9} fill={`url(#${UID}-card)`} transform={form === 0 ? 'rotate(-3)' : undefined} />
      <text opacity={named ? 1 : 0} x={-w / 2 + 12} y={-h / 2 + 19} fontSize={22} fontWeight={800} fill={form === 3 ? AMBER_INK : PAPER_INK} dominantBaseline="middle" fontFamily={mono}>
        {FORM_NAMES[form]}
      </text>
      {form === 0 && (
        <g transform="rotate(-3)">
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={-w / 2 + 12 + (k % 2) * 8} y={bodyTop + k * 15} width={(w - 30) * MARK_W[k]} height={6} rx={3} fill="#9aa6b8" transform={`rotate(${(k % 2 ? 4 : -5) * (0.5 + mess)} ${-w / 2 + 12} ${bodyTop + k * 15})`} />
          ))}
          {mess > 0.01 && SCRIBBLES.map((d, k) => <path key={k} d={d} fill="none" stroke={k % 2 ? '#d1495b' : '#5b6578'} strokeWidth={3} strokeLinecap="round" opacity={mess * 0.85} />)}
        </g>
      )}
      {form === 1 &&
        [0, 1, 2, 3].map((k) => <rect key={k} x={-w / 2 + 12} y={bodyTop + k * 15} width={(w - 24) * MARK_W[k + 4]} height={6} rx={3} fill="#8793a6" />)}
      {form === 2 &&
        [0, 1, 2].map((k) => (
          <g key={k}>
            <circle cx={-w / 2 + 18} cy={bodyTop + 3 + k * 19} r={5} fill={TEAL_LIT} />
            <rect x={-w / 2 + 30} y={bodyTop + k * 19} width={(w - 46) * MARK_W[k + 8]} height={7} rx={3} fill="#7b879a" />
          </g>
        ))}
      {form === 3 && (
        <g>
          <rect x={-w / 2 + 12} y={bodyTop} width={w - 24} height={9} rx={3} fill={AMBER} />
          {[0, 1, 2].map((k) => <rect key={k} x={-w / 2 + 12} y={bodyTop + 18 + k * 13} width={(w - 60) * MARK_W[k + 1]} height={5} rx={2.5} fill="#8793a6" />)}
          <circle cx={w / 2 - 24} cy={bodyTop + 36} r={14} fill="none" stroke={GREEN} strokeWidth={3} />
          <path d={`M ${w / 2 - 31} ${bodyTop + 36} L ${w / 2 - 26} ${bodyTop + 41} L ${w / 2 - 17} ${bodyTop + 30}`} fill="none" stroke={GREEN} strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function Padlock({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y - 10 * (1 - u)})`} opacity={u}>
      <path d="M -10 -4 L -10 -12 Q -10 -22 0 -22 Q 10 -22 10 -12 L 10 -4" fill="none" stroke={SOFT} strokeWidth={4} />
      <rect x={-15} y={-5} width={30} height={24} rx={4} fill={SOFT} />
      <circle cx={0} cy={6} r={3.5} fill={NAVY} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0 ──
  const rowOff = win(T, 0.15, 1.1, ease.move);
  const box1 = span(T, tStageTwo - 0.1, voice.at(1) - 0.2, 0.5, 0.5);
  const box2 = span(T, tStageTwo + 0.1, voice.at(1) - 0.2, 0.5, 0.5);
  const lock = win(T, tCannot, 0.4, ease.pop) * (1 - win(T, voice.at(1) - 0.6, 0.3));
  const box1Done = win(T, tFinished, 0.4);
  const arrowL0 = win(T, tOutputInput, 0.6, ease.draw);
  const waitsLbl = span(T, voice.on(0, 'until'), voice.at(1) - 0.2, 0.4, 0.4);
  const outInLbl = span(T, tOutputInput, voice.at(1) - 0.2, 0.4, 0.4);

  // ── the rail ──
  const railDraw = win(T, tStateMachine - 0.2, 1.3, ease.draw);
  const chevrons = win(T, voice.on(1, 'only moves'), 0.6);
  const backArrow = span(T, tForward, tStops[1] + 0.4, 0.4, 0.5);
  const backCross = win(T, tForward + 0.35, 0.5);
  const fwdLbl = span(T, voice.on(1, 'status that'), tStops[0] - 0.1, 0.4, 0.4);
  const stopU = (i: number) => win(T, tStops[i] - 0.05, 0.4, ease.pop);

  // token position along the stops (it slides)
  let tokenX = STOP_X[0];
  let reached = 0;
  for (let k = 0; k < TOKEN_MOVES.length; k++) {
    const [t, stop] = TOKEN_MOVES[k];
    if (T >= t) {
      const prev = k === 0 ? 0 : TOKEN_MOVES[k - 1][1];
      tokenX = lerp(STOP_X[prev], STOP_X[stop], win(T, t, 0.8, ease.move));
      reached = stop;
    }
  }
  const tokenOn = win(T, tStops[0], 0.4, ease.pop);
  const doneCheck = win(T, tReachesDone + 0.6, 0.5);

  // ── the parent ──
  const ringIn = win(T, voice.at(1), 0.6, ease.pop);
  const lit = clamp01(
    win(T, voice.at(1) + 0.2, 0.5) -
      win(T, tDark, 0.9, ease.move) +
      win(T, ST[0].wake + 0.8, 0.4) -
      win(T, ST[1].spawn + 1.4, 0.8, ease.move) +
      win(T, ST[1].wake + 0.8, 0.4) -
      win(T, ST[2].spawn + 0.7, 0.6, ease.move) +
      win(T, ST[2].wake + 0.7, 0.3) -
      win(T, voice.end(5) + 0.4, 0.8, ease.move) +
      win(T, tRestart, 0.4) -
      win(T, voice.end(6) + 0.2, 0.8, ease.move),
  );
  const tapeReveal = win(T, tStops[0] - 0.3, 0.6, ease.move);

  // ── lane labels ──
  const perWake = span(T, tPerWake, tWakeCarries - 0.1, 0.4, 0.4);
  const wakeLbl = span(T, tWakeCarries + 0.4, tPayload - 0.1, 0.4, 0.3);
  const payloadLbl = span(T, tPayload, tMoves - 0.1, 0.4, 0.3);
  const moveLbl = span(T, tMoves, tReceives - 0.2, 0.4, 0.4);
  const cleanOnly = span(T, tReceives, tOneMore - 0.1, 0.4, 0.4);
  const allOnce = span(T, tOnceWord - 0.2, tCostume - 0.1, 0.4, 0.3);
  const diffLbl = span(T, tCostume, tRewake - 0.1, 0.4, 0.4);
  const rewakeLbl = span(T, tAlready, voice.at(7) - 0.1, 0.4, 0.4);
  const fixedLbl = win(T, tFixed, 0.4) * (1 - win(T, tRelay - 0.3, 0.3));
  const strictLbl = win(T, tStrict, 0.4) * (1 - win(T, tRelay - 0.3, 0.3));
  const relayLbl = win(T, tRelay, 0.4);
  const raceLbl = win(T, tRace, 0.4);

  // ── refusal 1: ghosts ──
  const ghosts = span(T, tAtOnce, tCostume + 2.0, 0.4, 0.5);
  // ── refusal 2: a stray wake bounces off the token on done ──
  const strayU = (T - tRewake) / 0.9;
  const bounce = clamp01((T - (tRewake + 0.9)) / 0.8);

  // ── the payload forms: where each one is ──
  const rawIn = win(T, tSometimes, 0.6, ease.pop);
  const wall = span(T, tNever, tOneMore + 1.2, 0.4, 0.5);
  const formOut = (k: number) => clamp01((T - ST[k].out) / 0.9);
  const trailPulse = (k: number) => (k === 0 ? 0 : blip(T, [tFixed, tStrict, tEachOutput, voice.on(7, 'feeding')][k], 0.8));

  // the relay baton hops stop to stop
  const relay = clamp01((T - tRelay) / 1.6);

  const railLen = STOP_X[4] - STOP_X[0] + 80;
  const railX0 = STOP_X[0] - 40;

  return (
    <Camera x={640} y={360} k={1}>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d7dee9" />
          <stop offset="0.5" stopColor="#8e9bb0" />
          <stop offset="1" stopColor="#56627a" />
        </linearGradient>
        <radialGradient id={`${UID}-token`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="0.5" stopColor={AMBER_LIT} />
          <stop offset="1" stopColor={AMBER} />
        </radialGradient>
      </defs>
      <Spot uid={UID} x={640} y={260} rx={660} ry={250} />

      {/* ── line 0: the map-reduce row leaving, and two stages that must wait ── */}
      {rowOff < 1 &&
        Array.from({ length: 8 }, (_, i) => (
          <Worker key={i} uid={UID} x={300 + i * 96 - rowOff * 1100} y={WK_Y} w={80} h={62} work={1} phase={T / 1.2 + i * 0.13} opacity={1 - rowOff} />
        ))}
      {box1 > 0.01 && (
        <g opacity={box1}>
          <rect x={420 - 110} y={WK_Y - 50} width={220} height={100} rx={18} fill={rgba(AMBER, 0.14)} stroke={AMBER_TEXT} strokeWidth={4} />
          <Txt x={420} y={WK_Y + 2} size={32} color={AMBER_TEXT} weight={800}>
            stage 1
          </Txt>
          <Check x={420 + 104} y={WK_Y - 46} r={18} u={box1Done} />
        </g>
      )}
      {box2 > 0.01 && (
        <g opacity={box2}>
          <rect x={820 - 110} y={WK_Y - 50} width={220} height={100} rx={18} fill="rgba(140,150,170,0.08)" stroke={DARK_RING} strokeWidth={4} strokeDasharray="12 8" />
          <Txt x={820} y={WK_Y + 2} size={32} color="#aab3c4" weight={800}>
            stage 2
          </Txt>
          <Padlock x={820 + 92} y={WK_Y - 40} u={lock} />
          {arrowL0 > 0.01 && (
            <g>
              <line x1={534} y1={WK_Y} x2={534 + (700 - 534) * arrowL0} y2={WK_Y} stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
              {arrowL0 > 0.9 && <path d={`M 688 ${WK_Y - 12} L 702 ${WK_Y} L 688 ${WK_Y + 12}`} fill="none" stroke={GOLD} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          )}
          <Txt x={618} y={WK_Y + 86} size={28} color={GOLD} weight={800} opacity={outInLbl}>
            output = input
          </Txt>
        </g>
      )}
      <Txt x={640} y={LANE - 60} size={30} color={INK} weight={700} opacity={waitsLbl}>
        stage 2 waits for stage 1
      </Txt>

      {/* ── the rail ── */}
      {railDraw > 0.01 && (
        <g>
          <defs>
            <clipPath id={`${UID}-raildraw`}>
              <rect x={railX0 - 10} y={RAIL_Y - 40} width={(railLen + 20) * railDraw} height={80} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${UID}-raildraw)`}>
            {Array.from({ length: Math.floor(railLen / 26) + 1 }, (_, k) => (
              <rect key={k} x={railX0 + k * 26} y={RAIL_Y - 13} width={9} height={26} rx={2} fill="#4a3a26" opacity={0.9} />
            ))}
            <rect x={railX0} y={RAIL_Y - 9} width={railLen} height={5} rx={2} fill={`url(#${UID}-steel)`} />
            <rect x={railX0} y={RAIL_Y + 4} width={railLen} height={5} rx={2} fill={`url(#${UID}-steel)`} />
            {/* the slow glint running along the rail */}
            <rect x={railX0 + (((T * 70) % (railLen + 200)) - 100)} y={RAIL_Y - 10} width={70} height={20} fill="rgba(255,240,200,0.18)" />
          </g>
          {/* forward chevrons */}
          {chevrons > 0.01 &&
            [0, 1, 2, 3].map((k) => {
              const cx = (STOP_X[k] + STOP_X[k + 1]) / 2 - 40;
              return (
                <path key={k} d={`M ${cx - 8} ${RAIL_Y - 24} L ${cx + 4} ${RAIL_Y - 16} L ${cx - 8} ${RAIL_Y - 8}`} fill="none" stroke={AMBER_TEXT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={chevrons * (1 - win(T, voice.at(2), 0.5))} />
              );
            })}
        </g>
      )}
      {/* the backward move that is not allowed */}
      {backArrow > 0.01 && (
        <g opacity={backArrow}>
          <path d={`M ${STOP_X[2] + 60} ${RAIL_Y + 64} L ${STOP_X[1] - 40} ${RAIL_Y + 64}`} stroke={RED_TEXT} strokeWidth={5} strokeLinecap="round" />
          <path d={`M ${STOP_X[1] - 26} ${RAIL_Y + 52} L ${STOP_X[1] - 42} ${RAIL_Y + 64} L ${STOP_X[1] - 26} ${RAIL_Y + 76}`} fill="none" stroke={RED_TEXT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <Cross x={(STOP_X[1] + STOP_X[2]) / 2 + 10} y={RAIL_Y + 64} r={20} u={backCross} />
        </g>
      )}
      {/* stops */}
      {STOP_X.map((x, i) => {
        const u = stopU(i);
        if (u <= 0.01) return null;
        const passed = reached >= i && T >= tStops[0] && tokenOn > 0.5;
        const isDone = i === 4 && doneCheck > 0.01;
        return (
          <g key={i}>
            <circle cx={x} cy={RAIL_Y} r={20 * u} fill={isDone ? mix('#1c3b30', GREEN, doneCheck) : passed ? '#5a4100' : NAVY} stroke={isDone ? GREEN : passed ? AMBER_TEXT : '#8a96ab'} strokeWidth={4} />
            <Txt x={x} y={RAIL_Y + 42} size={26} color={isDone ? GREEN : reached === i ? AMBER_TEXT : SOFT} weight={700} font={mono} opacity={u}>
              {STOP_NAMES[i]}
            </Txt>
          </g>
        );
      })}
      {/* the token */}
      {tokenOn > 0.01 && (
        <g transform={`translate(${tokenX} ${RAIL_Y})`}>
          <circle r={34 + 4 * Math.sin(T * 2.4)} fill={`url(#${UID}-halo)`} opacity={0.9} />
          <circle r={15 * tokenOn} fill={`url(#${UID}-token)`} stroke="#fff1b8" strokeWidth={2} />
        </g>
      )}
      {/* stray re-wake bouncing off the token */}
      <WakePulse uid={UID} u={strayU} r={12} at={(v) => [lerp(STOP_X[2], STOP_X[4] - 22, v), RAIL_Y - 2 - Math.sin(v * Math.PI) * 30]} />
      {bounce > 0 && bounce < 1 && (
        <WakePulse uid={UID} u={0.5 + bounce * 0.49} r={11} at={(v) => {
          const b = (v - 0.5) * 2;
          return [STOP_X[4] - 22 - b * 120, RAIL_Y - 2 - Math.sin(b * Math.PI) * 70];
        }} />
      )}
      {/* the relay baton */}
      {relay > 0 && relay < 1 && (
        <g transform={`translate(${lerp(STOP_X[0], STOP_X[4], relay)} ${RAIL_Y - 30 - Math.abs(Math.sin(relay * Math.PI * 4)) * 34})`}>
          <rect x={-22} y={-7} width={44} height={14} rx={7} fill={GOLD} stroke="#fff1b8" strokeWidth={2} />
        </g>
      )}

      {/* ── the stage workers ── */}
      {ST.map((st, k) => {
        const x = STOP_X[k + 1];
        const op = span(T, st.spawn, st.gone, 0.5, 0.6);
        if (op <= 0.01) return null;
        const pop = win(T, st.spawn, 0.55, ease.pop);
        const done = win(T, st.wake - 0.1, 0.4);
        return (
          <Worker key={k} uid={UID} x={x} y={WK_Y} w={WK.w} h={WK.h} label={WORKER_NAMES[k]} size={26} opacity={op} scale={0.6 + 0.4 * pop} work={win(T, st.feed + 0.6, 0.3) * (1 - done)} phase={T / 1.1} done={done} />
        );
      })}
      {/* ghosts: every stage at once */}
      {ghosts > 0.01 && (
        <g opacity={ghosts}>
          {[1, 2, 3].map((i) => (
            <Worker key={i} uid={UID} x={STOP_X[i]} y={WK_Y} w={WK.w} h={WK.h} ghost={1} phase={T} label={WORKER_NAMES[i - 1]} size={24} />
          ))}
          {[1, 2, 3].map((i) => (
            <Cross key={i} x={STOP_X[i]} y={WK_Y} r={40} u={win(T, tOnceWord + (i - 1) * 0.12, 0.45)} width={9} />
          ))}
        </g>
      )}

      {/* ── wakes to the parent ── */}
      {ST.map((st, k) => {
        const u = (T - st.wake) / 0.85;
        const a: P = [STOP_X[k + 1] - 40, WK_Y + WK.h / 2];
        const b: P = [RING[0] + RR * 0.6, RING[1] - RR * 0.8];
        return <WakePulse key={k} uid={UID} u={u} at={(v) => qbez(a, [a[0] - 60, 420], b, v)} />;
      })}

      {/* ── the payload forms ── */}
      {/* raw stays where it came in */}
      <Payload x={REST_X[0]} y={CARD_Y + 2 * Math.sin(T * 1.1)} form={0} mess={1} op={rawIn} scale={0.6 + 0.4 * rawIn} glow={trailPulse(0)} />
      {/* the copies handed to each worker */}
      {[0, 1, 2].map((k) => {
        const u = clamp01((T - ST[k].feed) / 0.8);
        if (u <= 0 || u >= 1) return null;
        const from: P = [REST_X[k], CARD_Y];
        const to: P = [STOP_X[k + 1], WK_Y];
        const e = ease.move(u);
        const p = qbez(from, [lerp(from[0], to[0], 0.5), WK_Y - 40], to, e);
        return <Payload key={k} x={p[0]} y={p[1]} form={k} mess={k === 0 ? 1 : 0} scale={lerp(0.8, 0.35, e)} op={1 - clamp01((u - 0.75) / 0.25)} />;
      })}
      {/* each new form comes out of its worker and rests on the rail */}
      {[0, 1, 2].map((k) => {
        const u = formOut(k);
        if (u <= 0) return null;
        const e = ease.move(u);
        const from: P = [STOP_X[k + 1], WK_Y];
        const to: P = [REST_X[k + 1], CARD_Y];
        const p: P = [lerp(from[0], to[0], e), lerp(from[1], to[1], e) + 2 * Math.sin(T * 1.1 + k)];
        return <Payload key={k} x={p[0]} y={p[1]} form={k + 1} scale={lerp(0.4, 1, e)} op={clamp01(u * 3)} glow={trailPulse(k + 1)} />;
      })}
      {/* the wall in front of the raw input */}
      {wall > 0.01 && (
        <g opacity={wall}>
          {Array.from({ length: 7 }, (_, r) =>
            [0, 1].map((c) => (
              <rect key={`${r}-${c}`} x={REST_X[0] + CARD.w / 2 + 12 + (r % 2 ? c * 16 - 8 : c * 16)} y={CARD_Y - 78 + r * 20 + 20 * (1 - wall)} width={15} height={18} rx={2} fill={r % 2 ? '#b23b4c' : RED} stroke="#5e1722" strokeWidth={1.5} />
            )),
          )}
        </g>
      )}
      {/* arrows of the trail */}
      {[0, 1, 2].map((k) => {
        const u = win(T, [tStrict, tEachOutput, voice.on(7, 'feeding')][k] + 0.1, 0.5, ease.draw);
        if (u <= 0.01) return null;
        const x1 = REST_X[k] + CARD.w / 2 + 8;
        const x2 = REST_X[k + 1] - CARD.w / 2 - 8;
        const xe = lerp(x1, x2, u);
        return (
          <g key={k}>
            <line x1={x1} y1={CARD_Y} x2={xe} y2={CARD_Y} stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
            {u > 0.85 && <path d={`M ${xe - 12} ${CARD_Y - 11} L ${xe} ${CARD_Y} L ${xe - 12} ${CARD_Y + 11}`} fill="none" stroke={GOLD} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        );
      })}

      {/* ── the parent and its tape ── */}
      <ParentRing uid={UID} x={RING[0]} y={RING[1]} r={RR * ringIn} lit={lit} opacity={ringIn} breathe={T / 4} />
      <Tape uid={UID} T={T} x={TAPE.x} y={TAPE.y} w={TAPE.w} h={TAPE.h} rows={ROWS} cols={[56, 210, 470]} rowH={44} size={24} reveal={tapeReveal} />

      {/* ── the label lane ── */}
      <Txt x={640} y={LANE} size={28} color={INK} weight={700} opacity={fwdLbl}>
        status only moves forward
      </Txt>
      <Txt x={640} y={LANE} size={30} color={AMBER_TEXT} weight={800} opacity={perWake}>
        one stage per wake
      </Txt>
      <Txt x={640} y={LANE} size={28} color={GOLD} weight={700} opacity={wakeLbl}>
        wake: stage 1 output
      </Txt>
      <Txt x={640} y={LANE} size={28} color={INK} weight={700} opacity={payloadLbl}>
        payload = the answer the wake carries
      </Txt>
      <Txt x={640} y={LANE} size={30} color={AMBER_TEXT} weight={800} font={mono} opacity={moveLbl}>
        stage_1 → stage_2
      </Txt>
      <Txt x={760} y={LANE} size={28} color={INK} weight={700} opacity={cleanOnly}>
        the analyzer sees only the clean text
      </Txt>
      <Txt x={640} y={LANE} size={28} color={RED_TEXT} weight={800} opacity={allOnce}>
        all stages at once? no
      </Txt>
      <Txt x={640} y={LANE} size={28} color={RED_TEXT} weight={800} opacity={diffLbl}>
        that's a different pattern
      </Txt>
      <Txt x={760} y={LANE} size={28} color={INK} weight={700} opacity={rewakeLbl}>
        re-wake: the status says what ran
      </Txt>
      <Txt x={530} y={LANE} size={30} color={INK} weight={800} opacity={fixedLbl}>
        fixed stages
      </Txt>
      <Txt x={790} y={LANE} size={30} color={INK} weight={800} opacity={strictLbl}>
        · strict order
      </Txt>
      <Txt x={560} y={LANE} size={30} color={GOLD} weight={800} opacity={relayLbl}>
        a relay,
      </Txt>
      <Txt x={730} y={LANE} size={30} color={DARK_RING} weight={800} opacity={raceLbl}>
        not a race
      </Txt>
    </Camera>
  );
}
export const vizScene = () => scene;
