// Looping the Slack Clone with Replay, chapter 5: the whole loop as one ring of six stops; the world goes, the evidence stays
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  Backdrop,
  CastDefs,
  ChatApp,
  Check,
  CommandChip,
  FilmFrame,
  GOOD,
  Glow,
  MUTED,
  RED_L,
  REC,
  RecordingCard,
  TEXT,
  TROUBLE,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'slack-clone-replay-loop-5';
const on = voice.on;

const t = {
  machine: on(0, 'one machine'),
  six: on(0, 'six stops'),
  lap: on(0, 'one lap'),
  command: on(0, 'one command'),
  realApp: on(0, 'real app'),
  l1: voice.at(1),
  starts: on(1, 'lap starts'),
  building: on(1, 'building'),
  refusing: on(1, 'refusing'),
  answers: on(1, 'answers'),
  browsers: on(1, 'two recording'),
  stream: on(1, 'durable stream'),
  l2: voice.at(2),
  count: on(2, 'count only'),
  demand: on(2, 'demand two'),
  upload: on(2, 'upload them'),
  weld: on(2, 'weld'),
  l2end: voice.end(2),
  l3: voice.at(3),
  passes: on(3, 'that passes'),
  four: on(3, 'four artifacts'),
  recs: on(3, 'two recordings'),
  film: on(3, 'one film'),
  receipt: on(3, 'one receipt'),
  l4: voice.at(4),
  destroyed: on(4, 'destroyed'),
  finally: on(4, 'finally'),
  app: on(4, 'app and'),
  emulators: on(4, 'emulators'),
  passThrow: on(4, 'pass or throw'),
  throwW: on(4, 'throw'),
  sigkill: on(4, 'a runner'),
  never: on(4, 'never reaches'),
  l5: voice.at(5),
  disposable: on(5, 'the world is'),
  evidence: on(5, 'the evidence'),
  checkmark: on(5, 'a green'),
  hands: on(5, 'this loop hands'),
  recsFilm: on(5, 'two recordings'),
  l6: voice.at(6),
  rWorld: on(6, 'build a world'),
  rWitnesses: on(6, 'two witnesses'),
  rDiff: on(6, 'a diff'),
  rWelder: on(6, 'a welder'),
  again: on(6, 'run the command'),
  closes: on(6, 'closes again'),
  end: voice.duration,
};

// ── the ring ───────────────────────────────────────────────────────────────
const C = { x: 430, y: 300 };
const R = 200;
const STOP_R = 36;
const angleOf = (i: number) => -60 + 60 * i; // stop i = 0..5, clockwise from upper right
const stopXY = (i: number) => {
  const a = (angleOf(i) * Math.PI) / 180;
  return [C.x + R * Math.cos(a), C.y + R * Math.sin(a)];
};
const NAMES = ['world up', 'health check', 'two witnesses record', 'only new counts', 'upload', 'weld the film'];
const RECAP: (string | null)[] = ['world', null, 'two witnesses', 'only new counts', null, 'a film to watch'];
const labelPos = (i: number): [number, number, 'start' | 'end'] => {
  const [x, y] = stopXY(i);
  return i <= 2 ? [x + STOP_R + 14, y, 'start'] : [x - STOP_R - 14, y, 'end'];
};
const LIT_AT = [t.building, t.answers, t.browsers, t.count, t.upload, t.weld];
const DARK_AT: (number | null)[] = [t.app, t.emulators, null, null, null, null];
const RELIT_AT = [t.rWorld, t.rWorld + 0.6, t.rWitnesses, t.rDiff, t.rDiff + 0.7, t.rWelder];
const CHIP_Y = 62;

// the dot's journey: [time, angle in degrees]
const DOT: [number, number][] = [
  [0, -90],
  [t.starts, -90],
  [t.building, -60],
  [t.refusing, -60],
  [t.refusing + 0.9, 0],
  [t.browsers - 0.5, 0],
  [t.browsers, 60],
  [t.count - 0.7, 60],
  [t.count, 120],
  [t.upload - 0.7, 120],
  [t.upload, 180],
  [t.weld - 0.6, 180],
  [t.weld, 240],
  [t.l2end - 0.4, 240],
  [t.l2end + 0.4, 270],
  [t.again + 0.5, 270],
  [t.closes + 0.2, 630],
];
function dotAngle(T: number): number {
  for (let k = 0; k < DOT.length - 1; k++) {
    const [a0, v0] = DOT[k];
    const [a1, v1] = DOT[k + 1];
    if (T <= a1) return a1 === a0 ? v1 : lerp(v0, v1, ease.move(clamp01((T - a0) / (a1 - a0))));
  }
  return DOT[DOT.length - 1][1];
}

// the tray of artifacts
const TRAY = { x: 1045, y: 300, w: 330, h: 330 };
const ART = {
  rec1: { x: 965, y: 196 },
  rec2: { x: 1125, y: 196 },
  film: { x: 965, y: 352 },
  receipt: { x: 1125, y: 352 },
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Receipt({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-62 + 4} y={-52 + 10} width={124} height={104} rx={10} fill="#04060a" opacity={0.6} />
      <rect x={-62} y={-52} width={124} height={104} rx={10} fill="#eef1f6" />
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} x={-46} y={-34 + k * 18} width={[70, 54, 80, 46][k]} height={7} rx={3.5} fill="#7c8aa6" />
      ))}
      <g transform="translate(24, 30) rotate(-12)">
        <rect x={-30} y={-11} width={60} height={22} rx={4} fill="none" stroke={GOOD} strokeWidth={3} />
        <path d="M-12,0 l7,6 l14,-12" fill="none" stroke={GOOD} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0 ──
  const ringDraw = win(T, 0, 1.6, ease.draw);
  const machineGlow = bump(T, t.machine, 1.4);
  const stopsIn = clamp01((T - t.six) / 1.0);
  const chip = win(T, t.command, 0.6, ease.pop);
  const words = [t.six, t.lap, t.command].map((at) => span(T, at, t.l1, 0.5, 0.6));
  const appIn = win(T, t.realApp, 0.7, ease.pop);

  // ── lines 1, 2 ──
  const namesOn = 1 - win(T, t.l3, 0.6, ease.move);
  const ok200 = span(T, t.answers, t.l3, 0.5, 0.6);
  const streamIcon = span(T, t.stream, t.l3, 0.5, 0.6);
  const demand2 = span(T, t.demand, t.l3, 0.5, 0.6);

  // ── line 3: the artifacts ──
  const tray = win(T, t.four, 0.6, ease.move);
  const trayLabel = span(T, t.passes, t.l4, 0.5, 0.5);
  const arts = {
    rec1: win(T, t.recs, 0.9, ease.move),
    rec2: win(T, t.recs + 0.35, 0.9, ease.move),
    film: win(T, t.film, 0.9, ease.move),
    receipt: win(T, t.receipt, 0.9, ease.move),
  };
  const artLabels = {
    recs: win(T, t.recs + 0.6, 0.5),
    film: win(T, t.film + 0.5, 0.5),
    receipt: win(T, t.receipt + 0.5, 0.5),
  };

  // ── line 4: teardown ──
  const appGone = win(T, t.app, 0.8, ease.move);
  const appBack = win(T, t.rWorld, 0.8, ease.pop);
  const finallyCard = span(T, t.finally, t.l5 + 0.3, 0.6, 0.6);
  const stopApp = win(T, t.app, 0.5, ease.pop);
  const stopEmu = win(T, t.emulators, 0.5, ease.pop);
  const paths = win(T, t.passThrow, 0.7, ease.draw);
  const sig = span(T, t.sigkill, t.l5 + 0.4, 0.5, 0.6);
  const sigBolt = bump(T, t.sigkill + 0.2, 0.9);

  // ── line 5: disposable, not ──
  const worldLabel = span(T, t.disposable, t.l6, 0.5, 0.6);
  const evidLabel = span(T, t.evidence, t.l6 + 0.2, 0.5, 0.6);
  const trust = span(T, t.checkmark, t.l6, 0.5, 0.6);
  const trustCross = win(T, t.hands, 0.6, ease.draw);
  const handsGlow = bump(T, t.recsFilm, 1.6);

  // ── line 6: recap and one more lap ──
  const chipAgain = bump(T, t.again, 1.4) + (T > t.again + 0.7 ? 0.5 : 0);
  const lapGlow = T > t.again + 0.5 && T < t.closes + 0.6 ? 1 : 0;

  const dotA = dotAngle(T);
  const dotRad = (dotA * Math.PI) / 180;
  const dotX = C.x + R * Math.cos(dotRad);
  const dotY = C.y + R * Math.sin(dotRad);
  const dotOn = win(T, t.six + 0.8, 0.5);
  const shimmer = (T * 0.07) % 1;
  const cw = 24;

  const stopState = (i: number) => {
    const lit = win(T, LIT_AT[i], 0.5, ease.pop);
    const darkAt = DARK_AT[i];
    const dark = darkAt === null ? 0 : win(T, darkAt, 0.7, ease.move) * (1 - win(T, RELIT_AT[i], 0.6, ease.move));
    const [sx, sy] = stopXY(i);
    const near = Math.hypot(dotX - sx, dotY - sy) < 26 ? 1 : 0;
    const relit = win(T, RELIT_AT[i], 0.6, ease.pop);
    return { lit: Math.max(lit * (1 - dark), relit), dark, near, relit };
  };

  return (
    <g>
      <CastDefs id={ID} />
      <Backdrop id={ID} />
      <defs>
        <linearGradient id={`${ID}-track`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a4566" />
          <stop offset="1" stopColor="#1f2638" />
        </linearGradient>
      </defs>

      {/* ── the ring ── */}
      <Glow x={C.x} y={C.y} r={R + 70} color="#3b4a72" opacity={0.6 + machineGlow * 0.8} />
      <circle cx={C.x} cy={C.y} r={R} fill="none" stroke="#0b0e16" strokeWidth={36} opacity={0.6 * ringDraw} />
      <circle
        cx={C.x}
        cy={C.y}
        r={R}
        fill="none"
        stroke={`url(#${ID}-track)`}
        strokeWidth={26}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - ringDraw}
        transform={`rotate(-90 ${C.x} ${C.y})`}
      />
      <circle cx={C.x} cy={C.y} r={R + 13} fill="none" stroke="#c9d3e6" strokeWidth={1.5} opacity={0.35 * ringDraw} />
      <circle cx={C.x} cy={C.y} r={R - 13} fill="none" stroke="#c9d3e6" strokeWidth={1.5} opacity={0.25 * ringDraw} />
      {/* a slow light running round the track */}
      <circle
        cx={C.x}
        cy={C.y}
        r={R}
        fill="none"
        stroke="#ffffff"
        strokeWidth={6}
        strokeLinecap="round"
        pathLength={1000}
        strokeDasharray="50 950"
        strokeDashoffset={-shimmer * 1000}
        transform={`rotate(-90 ${C.x} ${C.y})`}
        opacity={0.25 * ringDraw}
      />
      {/* the lit part of the lap: from the top to the dot */}
      {dotOn > 0.01 && dotA > -90 && (
        <circle
          cx={C.x}
          cy={C.y}
          r={R}
          fill="none"
          stroke={lapGlow ? '#ffffff' : RED_L}
          strokeWidth={8}
          strokeLinecap="round"
          pathLength={360}
          strokeDasharray={`${Math.min(360, dotA + 90)} 360`}
          transform={`rotate(-90 ${C.x} ${C.y})`}
          opacity={T < t.l2end + 0.6 ? 0.85 : lapGlow ? 0.9 * (1 - win(T, t.closes + 0.2, 0.6, ease.move)) : 0}
        />
      )}

      {/* the example app in the middle */}
      {appIn > 0.01 && (
        <g>
          {(() => {
            const k = appIn * (1 - appGone) + appBack;
            const dim = appGone * (1 - appBack);
            return (
              <g opacity={clamp01(k + dim * 0.0)}>
                <ChatApp id={ID} b={{ x: C.x, y: C.y - 28, w: 170 * Math.max(0.4, clamp01(k)), h: 120 * Math.max(0.4, clamp01(k)) }} />
              </g>
            );
          })()}
          <Txt x={C.x} y={C.y + 62} size={24} color={MUTED} opacity={appIn * (1 - win(T, t.l1, 0.6, ease.move))}>
            the example app
          </Txt>
        </g>
      )}

      {/* the stops */}
      {Array.from({ length: 6 }, (_, i) => {
        const p = clamp01(stopsIn * 7 - i);
        if (p <= 0.01) return null;
        const [x, y] = stopXY(i);
        const st = stopState(i);
        const fill = st.dark > 0.5 ? '#0e1119' : mix('#20263a', '#2f3a58', st.lit);
        const rim = st.dark > 0.5 ? '#3a4256' : mix('#5b6b88', '#e6edf6', st.lit);
        const [lx, ly, anchor] = labelPos(i);
        const name = st.lit * namesOn;
        const recap = RECAP[i] ? win(T, RELIT_AT[i], 0.5) : 0;
        return (
          <g key={i}>
            {st.near * st.lit > 0.01 && <Glow x={x} y={y} r={70} color={RED_L} opacity={0.9} />}
            <g transform={`translate(${x},${y}) scale(${0.5 + 0.5 * ease.pop(p)})`}>
              <circle r={STOP_R + 4} fill="#05070c" opacity={0.6} cy={4} />
              <circle r={STOP_R} fill={fill} stroke={rim} strokeWidth={3} strokeDasharray={st.dark > 0.5 ? '6 6' : undefined} />
              <text y={2} fontSize={30} fontFamily={mono} fontWeight={800} fill={st.dark > 0.5 ? '#4a5266' : mix('#8a93a6', '#ffffff', st.lit)} textAnchor="middle" dominantBaseline="middle">
                {i + 1}
              </text>
            </g>
            <Txt x={lx} y={ly} size={28} anchor={anchor} weight={700} color={TEXT} opacity={name}>
              {NAMES[i]}
            </Txt>
            {RECAP[i] && (
              <Txt x={lx} y={ly} size={30} anchor={anchor} weight={800} color="#ffffff" opacity={recap}>
                {RECAP[i]}
              </Txt>
            )}
          </g>
        );
      })}

      {/* small marks beside some stops */}
      {ok200 > 0.01 && (() => {
        const [lx, ly] = labelPos(1);
        return (
          <g opacity={ok200}>
            <rect x={lx} y={ly + 22} width={74} height={34} rx={17} fill="#0f3b2c" stroke={GOOD} strokeWidth={2} />
            <Txt x={lx + 37} y={ly + 40} size={22} font={mono} weight={800} color={GOOD} halo={false}>
              200
            </Txt>
          </g>
        );
      })()}
      {streamIcon > 0.01 && (() => {
        const [lx, ly] = labelPos(2);
        return (
          <g opacity={streamIcon}>
            <rect x={lx} y={ly + 24} width={150} height={24} rx={6} fill="#0d2440" stroke="#82bcf2" strokeWidth={1.5} />
            {[0, 1, 2, 3].map((k) => (
              <rect key={k} x={lx + 6 + k * 36} y={ly + 29} width={30} height={14} rx={3} fill={k % 2 ? '#8b6fd0' : '#e0a030'} />
            ))}
          </g>
        );
      })()}
      {demand2 > 0.01 && (() => {
        const [x, y] = stopXY(3);
        return (
          <g opacity={demand2}>
            <rect x={x + 18} y={y - 96} width={150} height={40} rx={20} fill="#0f3b2c" stroke={GOOD} strokeWidth={2.5} />
            <Txt x={x + 93} y={y - 75} size={24} weight={800} color={GOOD} halo={false}>
              demand 2
            </Txt>
          </g>
        );
      })()}

      {/* the dot that runs the lap */}
      {dotOn > 0.01 && (
        <g opacity={dotOn}>
          <Glow x={dotX} y={dotY} r={34} color="#ffffff" />
          <circle cx={dotX} cy={dotY} r={11} fill="#ffffff" />
        </g>
      )}

      {/* the command on top */}
      <CommandChip x={C.x} y={CHIP_Y - 30 * (1 - chip)} opacity={chip} glow={clamp01(chipAgain)} size={cw} />
      {/* the three words of line 0 */}
      {['six stops', 'one lap', 'one command'].map((w, k) => (
        <Txt key={w} x={1010} y={210 + k * 70} size={40} weight={800} color={k === 2 ? GOOD : TEXT} opacity={words[k]}>
          {w}
        </Txt>
      ))}

      {/* line 3: the tray of artifacts */}
      {tray > 0.01 && (
        <g opacity={tray}>
          <rect x={TRAY.x - TRAY.w / 2} y={TRAY.y - TRAY.h / 2 + 10} width={TRAY.w} height={TRAY.h} rx={24} fill="#04060a" opacity={0.5} />
          <rect x={TRAY.x - TRAY.w / 2} y={TRAY.y - TRAY.h / 2} width={TRAY.w} height={TRAY.h} rx={24} fill="#141926" stroke={mix('#5b6b88', '#ffffff', handsGlow * 0.6)} strokeWidth={2} />
        </g>
      )}
      {(
        [
          ['rec1', ART.rec1],
          ['rec2', ART.rec2],
          ['film', ART.film],
          ['receipt', ART.receipt],
        ] as const
      ).map(([key, pos]) => {
        const p = arts[key];
        if (p <= 0.003) return null;
        const x = lerp(C.x, pos.x, p);
        const y = lerp(C.y, pos.y, p) - Math.sin(Math.PI * p) * 80;
        const sc = 0.4 + 0.6 * p;
        const glow = key !== 'receipt' ? handsGlow : 0;
        return (
          <g key={key} opacity={clamp01(p * 2)} transform={`translate(${x},${y}) scale(${sc}) translate(${-x},${-y})`}>
            {glow > 0.01 && <Glow x={x} y={y} r={90} color="#ffffff" opacity={glow * 0.8} />}
            {key === 'rec1' && <RecordingCard x={x} y={y} w={140} h={96} who="ada" spin={T * 0.1} />}
            {key === 'rec2' && <RecordingCard x={x} y={y} w={140} h={96} who="linus" spin={T * 0.1 + 0.3} />}
            {key === 'film' && (
              <g>
                <FilmFrame id={ID} b={{ x: x - 34, y, w: 68, h: 92 }} roll={T * 0.5} />
                <FilmFrame id={ID} b={{ x: x + 34, y, w: 68, h: 92 }} roll={T * 0.5} />
                <line x1={x - 10} y1={y - 38} x2={x - 10} y2={y + 38} stroke={REC} strokeWidth={3} />
              </g>
            )}
            {key === 'receipt' && <Receipt x={x} y={y} />}
          </g>
        );
      })}
      <Txt x={(ART.rec1.x + ART.rec2.x) / 2} y={ART.rec1.y + 72} size={28} weight={700} color={TEXT} opacity={artLabels.recs}>
        2 recordings
      </Txt>
      <Txt x={ART.film.x} y={ART.film.y + 76} size={28} weight={700} color={TEXT} opacity={artLabels.film}>
        1 film
      </Txt>
      <Txt x={ART.receipt.x} y={ART.receipt.y + 76} size={28} weight={700} color={TEXT} opacity={artLabels.receipt}>
        1 receipt
      </Txt>
      <Txt x={TRAY.x} y={TRAY.y - TRAY.h / 2 - 28} size={28} weight={700} color={GOOD} opacity={trayLabel}>
        a lap that passes
      </Txt>
      <Txt x={TRAY.x} y={TRAY.y - TRAY.h / 2 - 62} size={28} weight={800} color={GOOD} opacity={evidLabel}>
        the evidence:
      </Txt>
      <Txt x={TRAY.x} y={TRAY.y - TRAY.h / 2 - 28} size={26} weight={700} color={GOOD} opacity={evidLabel}>
        not part of the teardown
      </Txt>

      {/* line 4: the finally block, in the middle of the ring */}
      {finallyCard > 0.01 && (
        <g opacity={finallyCard}>
          <rect x={C.x - 130} y={C.y - 50} width={260} height={124} rx={16} fill="#121722" stroke="#a3b1c6" strokeWidth={2.5} />
          <Txt x={C.x - 110} y={C.y - 22} size={28} anchor="start" font={mono} weight={800} color="#f7c65e">
            {'finally {'}
          </Txt>
          <Txt x={C.x - 84} y={C.y + 14} size={24} anchor="start" font={mono} color={TEXT}>
            stop app
          </Txt>
          <Txt x={C.x - 84} y={C.y + 48} size={24} anchor="start" font={mono} color={TEXT}>
            stop emulators
          </Txt>
          <Check x={C.x + 104} y={C.y + 14} r={12} p={stopApp} />
          <Check x={C.x + 104} y={C.y + 48} r={12} p={stopEmu} />
          {/* pass or throw: both roads lead into it */}
          {paths > 0.01 && (
            <g>
              <path d={`M${C.x - 70},${C.y - 104} Q${C.x - 70},${C.y - 70} ${C.x - 40},${C.y - 54}`} fill="none" stroke={GOOD} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - paths} />
              <path d={`M${C.x + 70},${C.y - 104} Q${C.x + 70},${C.y - 70} ${C.x + 40},${C.y - 54}`} fill="none" stroke={TROUBLE} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - paths} />
              <Txt x={C.x - 70} y={C.y - 122} size={26} weight={800} color={GOOD} opacity={paths}>
                pass
              </Txt>
              <Txt x={C.x + 70} y={C.y - 122} size={26} weight={800} color={TROUBLE} opacity={win(T, t.throwW, 0.4)}>
                throw
              </Txt>
            </g>
          )}
        </g>
      )}
      {/* SIGKILL: a runner killed that way never reaches the finally block */}
      {sig > 0.01 && (
        <g opacity={sig}>
          <g transform="translate(0, 190)">
            <path d="M770,120 L742,176 L766,176 L740,236 L800,160 L774,160 L796,120 Z" fill={TROUBLE} />
          </g>
          {sigBolt > 0.01 && <Glow x={768} y={368} r={70} color={TROUBLE} opacity={sigBolt} />}
          <Txt x={768} y={462} size={28} font={mono} weight={800} color={TROUBLE}>
            SIGKILL
          </Txt>
          <Txt x={768} y={496} size={24} weight={700} color={TEXT} opacity={win(T, t.never, 0.5)}>
            never reaches it
          </Txt>
        </g>
      )}

      {/* line 5: the world is disposable; a check mark only asks for trust */}
      <Txt x={C.x} y={C.y - 60} size={30} weight={800} color={MUTED} opacity={worldLabel}>
        the world: disposable
      </Txt>
      {trust > 0.01 && (
        <g opacity={trust}>
          <Check x={C.x - 56} y={C.y + 20} r={28} color="#8a93a6" />
          <Txt x={C.x - 18} y={C.y + 21} size={28} anchor="start" weight={700} color="#b8c0ce">
            trust me
          </Txt>
          {trustCross > 0 && (
            <line x1={C.x - 96} y1={C.y + 21} x2={C.x - 96 + 230 * trustCross} y2={C.y + 21} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />
          )}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
