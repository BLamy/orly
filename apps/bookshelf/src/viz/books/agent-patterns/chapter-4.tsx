// Agent Patterns, chapter 4: a switchyard. The PARENT ring is the switch: messages leave the inbox, the model reads
// each one and names a type, the lever throws, and the card rolls down that track to a specialist spawned at its end.
// Answers ride wakes back; an unknown type heads for a gap in the rail and is stopped by a guard.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  AMBER_INK,
  AMBER_TEXT,
  Card,
  CastDefs,
  Chip,
  Cross,
  DIM,
  Example,
  GOLD,
  INK,
  NAVY,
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
  clamp01,
  lerp,
  mono,
  rgba,
  span,
  stepAt,
  win,
} from './cast';
import type { P, TapeRow } from './cast';

const voice = voiceTrack(recording);
const UID = 'agent-patterns-4';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tInbox = voice.on(0, 'one inbox');
const tMsg = [voice.on(0, 'research'), voice.on(0, 'coding'), voice.on(0, 'data')];
const tDifferent = voice.on(0, 'different specialist');
const tDecision = voice.on(1, "dispatcher's");
const tReads = voice.on(1, 'reads');
const tPicks = voice.on(1, 'picks a type');
const tNotAnswer = voice.on(1, 'not an answer');
const tWho = voice.on(1, 'who should');
const tThrows = voice.on(2, 'switch throws');
const tSpawned = voice.on(2, 'specialist');
const tOnDemand = voice.on(2, 'spawned on demand');
const tId = voice.on(2, 'its id');
const tCounter = voice.on(2, 'counter');
const tReturns = voice.on(3, 'returns immediately');
const tDark = voice.on(3, 'goes dark');
const tWaiting = voice.on(3, 'waiting status');
const tChildRows = voice.on(3, 'child rows');
const tSecond = voice.on(4, 'second message');
const tVerdict = voice.on(4, 'different verdict');
const tThrows2 = voice.on(4, 'switch throws');
const tTypeSpawns = voice.on(4, 'different type spawns');
const tTwoRun = voice.on(4, 'two specialists');
const tSleeps = voice.on(4, 'sleeps');
const tRides = voice.on(5, 'rides a wake');
const tLights = voice.on(5, 'lights up');
const tMarks = voice.on(5, 'marks');
const tForwards = voice.on(5, 'forwards');
const tNames = voice.on(6, 'names a type');
const tNobody = voice.on(6, 'nobody registered');
const tValidate = voice.on(6, 'validate first');
const tCatch = voice.on(6, 'catch the spawn error');
const tWreck = voice.on(6, 'wreck');
const tWords = [voice.on(7, 'classify'), voice.on(7, 'route'), voice.on(7, 'return'), voice.on(7, 'resume')];
const tWhoNot = voice.on(7, 'who');

// ── layout ─────────────────────────────────────────────────────────────────
const RING: P = [440, 222];
const RR = 70;
const J: P = [RING[0] + RR + 8, RING[1]];
const END_Y = [92, 206, 320];
const END_X = 1004;
const BAY_X = 1100;
const TYPES = ['research', 'coding', 'data'];
const BAD_END: P = [840, 372];
const READ: P = [440, 336];
const INBOX = { x: 40, y: 168, w: 240, h: 190 };
const SLOT_Y = [210, 268, 326];
const USER: P = [72, 80];
const LANE = 408;
const TAPE = { x: 232, y: 446, w: 1000, h: 144 };

type Cubic = [P, P, P, P];
const trackCurve = (end: P): Cubic => [J, [J[0] + 170, J[1]], [end[0] - 240, end[1]], end];
const TRACKS: Cubic[] = [...END_Y.map((y) => trackCurve([END_X, y])), trackCurve(BAD_END)];
function cub(c: Cubic, u: number): P {
  const v = 1 - u;
  const a = v * v * v;
  const b = 3 * v * v * u;
  const d = 3 * v * u * u;
  const e = u * u * u;
  return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]];
}
const cubPath = (c: Cubic) => `M ${c[0][0]} ${c[0][1]} C ${c[1][0]} ${c[1][1]} ${c[2][0]} ${c[2][1]} ${c[3][0]} ${c[3][1]}`;
// the lever's angle for each track: it points along the track's first stretch, a little toward its end
const LEVER_ANG = [-24, 0, 24, 40];

// the three messages: which track each goes down, and when
const MSGS = [
  { text: 'research request', type: 0, leave: tDecision + 0.3, read: tReads, tag: tPicks, roll: tThrows + 0.2, spawn: tOnDemand - 0.6 },
  { text: 'coding task', type: 1, leave: tSecond, read: tSecond + 0.7, tag: tVerdict, roll: tThrows2 + 0.25, spawn: tTypeSpawns },
  { text: 'translation', type: 3, leave: voice.at(6) + 0.2, read: voice.at(6) + 0.9, tag: tNames, roll: tNobody + 0.6, spawn: -1 },
];
const LEVER_STEPS: [number, number][] = [
  [tThrows, LEVER_ANG[0]],
  [tThrows2, LEVER_ANG[1]],
  [tNobody, LEVER_ANG[3]],
];

const ROWS: TapeRow[] = [
  { at: tChildRows, cells: ['child', 'research', 'running', 'response –'], inks: [AMBER_INK], later: { at: tMarks + 0.4, cells: ['child', 'research', 'completed', 'response saved'], inks: [AMBER_INK, undefined, '#1c7a46'] } },
  { at: tTypeSpawns + 0.3, cells: ['child', 'coding', 'running', 'response –'], inks: [AMBER_INK] },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Track({ c, draw, glow = 0, gap = false }: { c: Cubic; draw: number; glow?: number; gap?: boolean }) {
  if (draw <= 0.01) return null;
  const d = cubPath(c);
  const L = 760;
  const dash = `${L * draw} ${L * 2}`;
  return (
    <g>
      <path d={d} fill="none" stroke="#4a3a26" strokeWidth={24} strokeDasharray={draw < 1 ? dash : '7 15'} opacity={0.9} />
      {glow > 0.01 && <path d={d} fill="none" stroke={GOLD} strokeWidth={22} opacity={0.22 * glow} strokeDasharray={draw < 1 ? dash : undefined} />}
      <path d={d} fill="none" stroke="#9aa7bb" strokeWidth={14} strokeDasharray={dash} />
      <path d={d} fill="none" stroke={NAVY} strokeWidth={7} strokeDasharray={dash} />
      {!gap && draw >= 1 && (
        <rect x={c[3][0] - 4} y={c[3][1] - 18} width={10} height={36} rx={3} fill="#b9c3d3" />
      )}
    </g>
  );
}

function MsgCard({ x, y, text, op = 1, scale = 1, stroke }: { x: number; y: number; text: string; op?: number; scale?: number; stroke?: string }) {
  return (
    <Card uid={UID} x={x} y={y} w={220} h={50} size={23} opacity={op} scale={scale} stroke={stroke}>
      {text}
    </Card>
  );
}

function Avatar({ x, y, op = 1, glow = 0 }: { x: number; y: number; op?: number; glow?: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op} transform={`translate(${x} ${y})`}>
      {glow > 0.01 && <circle r={46} fill={`url(#${UID}-gold)`} opacity={glow} />}
      <circle cy={-10} r={15} fill="#c6d0de" />
      <path d="M -26 26 Q -26 4 0 4 Q 26 4 26 26 Z" fill="#c6d0de" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── the parent: the switch ──
  const ringIn = win(T, tDecision - 0.2, 0.6, ease.pop);
  const lit = clamp01(
    win(T, tDecision, 0.5) -
      win(T, tDark, 0.9, ease.move) +
      win(T, MSGS[1].read - 0.2, 0.4) -
      win(T, tTwoRun - 0.6, 0.8, ease.move) +
      win(T, tLights, 0.45) -
      win(T, voice.end(5) + 0.2, 0.8, ease.move) +
      win(T, MSGS[2].read - 0.2, 0.4) -
      win(T, voice.end(6) + 0.3, 0.8, ease.move),
  );
  const lever = (() => {
    let a = LEVER_ANG[1];
    let prev = a;
    let tPrev = -10;
    for (const [t, ang] of LEVER_STEPS) {
      if (T >= t) {
        prev = a;
        a = ang;
        tPrev = t;
      }
    }
    return lerp(lerp(prev, a, win(T, tPrev, 0.5, ease.pop)), LEVER_ANG[1], win(T, voice.at(7) - 0.3, 0.6, ease.move));
  })();
  const leverOn = win(T, tDecision + 0.3, 0.5);
  const activeTrack = T >= tNobody ? 3 : T >= tThrows2 ? 1 : T >= tThrows ? 0 : -1;

  // ── inbox, tracks, bays ──
  const inboxIn = win(T, 0, 0.5);
  const tracksDraw = (k: number) => (k < 3 ? win(T, tDifferent + k * 0.15, 1.0, ease.draw) : win(T, tNobody, 0.9, ease.draw));
  const leverBack = win(T, voice.at(7) - 0.3, 0.6, ease.move);
  const typeLbl = (k: number) => win(T, tDifferent + 0.6 + k * 0.15, 0.4);
  const kindsLbl = span(T, tInbox, voice.at(1) + 0.6, 0.4, 0.5);
  const madeUp = win(T, tMsg[0], 0.4);

  // counter
  const counterOn = win(T, tCounter, 0.4) * (1 - win(T, voice.at(7) + 0.2, 0.5));
  const count = stepAt(T, [[tCounter, 1], [MSGS[1].spawn, 2]], 1);

  // ── lane labels ──
  const notAns = span(T, tNotAnswer, tThrows - 0.1, 0.4, 0.4);
  const whoLbl = span(T, tWho, tThrows - 0.1, 0.4, 0.4);
  const onDemand = span(T, tOnDemand, voice.on(2, 'so rapid') - 0.2, 0.4, 0.3);
  const collide = span(T, voice.on(2, 'so rapid'), tReturns - 0.1, 0.4, 0.4);
  const started = span(T, tReturns, tSecond - 0.4, 0.4, 0.4);
  const waitingChip = span(T, tWaiting, tSecond - 0.2, 0.4, 0.4);
  const twoRun = span(T, tTwoRun, voice.at(5) + 1.4, 0.4, 0.4);
  const completedLbl = span(T, tMarks + 0.3, tForwards - 0.1, 0.4, 0.3);
  const answerLbl = span(T, tForwards + 1.3, voice.at(6) + 1.6, 0.4, 0.4);
  const validate = span(T, tValidate, voice.at(7) - 0.2, 0.4, 0.4);
  const catchLbl = span(T, tCatch, voice.at(7) - 0.2, 0.4, 0.4);
  const noSuch = span(T, tWreck - 0.3, voice.at(7) - 0.2, 0.4, 0.4);
  const whoNot = win(T, tWhoNot, 0.5);

  // the answer card riding home
  const ansU = clamp01((T - tForwards) / 1.4);
  const ansP = (() => {
    const e = ease.move(ansU);
    return [lerp(RING[0] - 40, USER[0], e), lerp(RING[1] - 30, USER[1], e) - Math.sin(e * Math.PI) * 50] as P;
  })();

  return (
    <Camera x={640} y={360} k={1}>
      <CastDefs uid={UID} />
      <Spot uid={UID} x={640} y={230} rx={660} ry={260} />

      {/* ── the tracks ── */}
      {TRACKS.map((c, k) => (
        <Track key={k} c={c} draw={k === 3 ? tracksDraw(k) * (1 - win(T, voice.at(7) - 0.3, 0.5)) : tracksDraw(k)} gap={k === 3} glow={activeTrack === k ? win(T, [tThrows, tThrows2, -1, tNobody][k], 0.4) * (k === 0 ? 1 - win(T, tThrows2, 0.4) : k === 1 ? 1 - win(T, tNobody, 0.4) : 1) : 0} />
      ))}
      {/* the gap at the end of the unknown track */}
      {tracksDraw(3) > 0.95 && leverBack < 1 && (
        <g>
          <Cross x={BAD_END[0] + 40} y={BAD_END[1]} r={20} u={noSuch} />
          <Txt x={BAD_END[0] + 80} y={BAD_END[1]} size={28} color={RED_TEXT} weight={800} anchor="start" opacity={noSuch}>
            no such type
          </Txt>
        </g>
      )}
      {/* type names at the ends of the tracks, before anyone is there */}
      {TYPES.map((t, k) => (
        <Txt key={t} x={BAY_X} y={END_Y[k]} size={28} color={DIM} weight={700} opacity={typeLbl(k) * (k === 0 ? 1 - win(T, MSGS[0].spawn, 0.3) : k === 1 ? 1 - win(T, MSGS[1].spawn, 0.3) : 1)}>
          {t}
        </Txt>
      ))}

      {/* ── specialists ── */}
      {[0, 1].map((k) => {
        const m = MSGS[k];
        const pop = win(T, m.spawn, 0.55, ease.pop);
        if (pop <= 0.01) return null;
        const done = k === 0 ? win(T, tRides - 0.6, 0.4) : 0;
        return (
          <g key={k}>
            <Worker uid={UID} x={BAY_X} y={END_Y[k]} w={170} h={70} label={TYPES[k]} size={27} scale={0.5 + 0.5 * pop} opacity={clamp01(pop * 2)} work={1 - done} phase={T / 1.1 + k * 0.4} done={done} />
            <IdChip x={BAY_X} y={END_Y[k] + 56} n={k + 1} op={win(T, k === 0 ? tId : m.spawn + 0.4, 0.4)} />
          </g>
        );
      })}

      {/* ── the inbox and the user ── */}
      <g opacity={inboxIn}>
        <rect x={INBOX.x} y={INBOX.y} width={INBOX.w} height={INBOX.h} rx={16} fill="rgba(140,160,190,0.08)" stroke="#6b7890" strokeWidth={3} />
        <path d={`M ${INBOX.x} ${INBOX.y + INBOX.h - 40} L ${INBOX.x + INBOX.w} ${INBOX.y + INBOX.h - 40}`} stroke="#6b7890" strokeWidth={2} strokeDasharray="4 6" />
        <Txt x={INBOX.x + INBOX.w / 2} y={INBOX.y - 24} size={26} color={SOFT} weight={700}>
          inbox
        </Txt>
      </g>
      <Avatar x={USER[0]} y={USER[1] - 2} op={inboxIn} glow={span(T, tForwards + 1.2, voice.at(6), 0.3, 0.6)} />
      <Example x={INBOX.x + INBOX.w / 2} y={INBOX.y + INBOX.h + 24} opacity={madeUp * (1 - win(T, voice.at(7) - 0.4, 0.4))}>
        made-up examples
      </Example>

      {/* ── the parent and its lever ── */}
      {leverOn > 0.01 && (
        <g opacity={leverOn} transform={`translate(${RING[0]} ${RING[1]}) rotate(${lever})`}>
          <rect x={RR - 6} y={-7} width={64} height={14} rx={7} fill={AMBER} stroke="#ffe7a3" strokeWidth={2} />
          <circle cx={RR + 60} cy={0} r={13} fill={GOLD} stroke="#fff1b8" strokeWidth={2} />
        </g>
      )}
      <ParentRing uid={UID} x={RING[0]} y={RING[1]} r={RR * ringIn} lit={lit} opacity={ringIn} breathe={T / 4} label="PARENT" />
      <Txt x={RING[0]} y={RING[1] - RR - 24} size={24} color={SOFT} weight={600} opacity={ringIn * (1 - counterOn)}>
        dispatcher
      </Txt>
      {counterOn > 0.01 && <Chip x={RING[0]} y={RING[1] - RR - 40} text={`dispatch counter: ${count}`} size={24} opacity={counterOn} />}
      <Chip x={READ[0]} y={READ[1]} text="status: waiting" size={24} opacity={waitingChip} />

      {/* ── the messages ── */}
      {MSGS.map((m, k) => {
        const arrive = k < 2 ? win(T, tMsg[k] - 0.1, 0.5, ease.pop) : win(T, m.leave - 0.6, 0.5, ease.pop);
        if (arrive <= 0.01) return null;
        const go = win(T, m.leave, 0.8, ease.move);
        const roll = clamp01((T - m.roll) / (k === 2 ? 1.4 : 1.3));
        const slot: P = [INBOX.x + INBOX.w / 2, SLOT_Y[k === 2 ? 0 : k]];
        let p: P = [lerp(slot[0], READ[0], go), lerp(slot[1], READ[1], go)];
        let sc = 1;
        let op = 1;
        if (roll > 0 && k < 2) {
          // up onto the junction, then down the chosen track
          const e = ease.move(roll);
          const track = TRACKS[m.type];
          const along = cub(track, e);
          const lift = clamp01(e * 4);
          p = [lerp(READ[0], along[0], lift), lerp(READ[1], along[1], lift)];
          sc = lerp(1, 0.84, lift);
          op = 1 - clamp01((e - 0.85) / 0.15);
        }
        if (k === 2) op = 1 - win(T, voice.at(7) - 0.3, 0.5, ease.move);
        return <MsgCard key={k} x={p[0]} y={p[1] + (roll > 0 && k < 2 ? -16 * sc : 0)} text={m.text} scale={arrive * sc} op={op} stroke={k === 2 && T > tValidate ? RED : undefined} />;
      })}
      {/* the data pull waits in the inbox */}
      <MsgCard x={INBOX.x + INBOX.w / 2} y={SLOT_Y[2]} text="data pull" scale={win(T, tMsg[2] - 0.1, 0.5, ease.pop)} />

      {/* the model's verdict: a type tag */}
      {MSGS.map((m, k) => {
        const u = k === 2 ? span(T, m.tag, voice.at(7) - 0.3, 0.45, 0.5) : span(T, m.tag, m.roll + 0.3, 0.45, 0.3);
        if (u <= 0.01) return null;
        const text = k === 2 ? 'unknown type: translation' : `type: ${TYPES[m.type]}`;
        return <Chip key={k} x={k === 2 ? READ[0] + 40 : READ[0] + 250} y={k === 2 ? READ[1] + 48 : READ[1]} text={text} size={24} color={k === 2 ? RED_TEXT : AMBER_TEXT} stroke={k === 2 ? RED : AMBER} fill={k === 2 ? rgba(RED, 0.15) : rgba(AMBER, 0.16)} opacity={u} />;
      })}
      <Example x={READ[0] + 40} y={READ[1] + 86} opacity={span(T, MSGS[2].tag, voice.at(7) - 0.3, 0.4, 0.5)}>
        a made-up type
      </Example>

      {/* ── the wake back from research ── */}
      <WakePulse uid={UID} u={(T - (tRides - 0.1)) / 1.7} at={(v) => cub(TRACKS[0], 1 - v)} />
      {/* the answer home to the user */}
      {ansU > 0 && ansU < 1 && (
        <Card uid={UID} x={ansP[0]} y={ansP[1]} w={150} h={46} size={22} opacity={1 - clamp01((ansU - 0.8) / 0.2)}>
          answer
        </Card>
      )}

      {/* the guard signs */}
      {[
        [validate, 'validate first', 692, 'stop'],
        [catchLbl, 'or catch the spawn error', 922, 'net'],
      ].map(([u, text, x], k) => {
        const o = u as number;
        if (o <= 0.01) return null;
        const y = LANE + 8;
        return (
          <g key={k} opacity={o}>
            <rect x={(x as number) - 10} y={y - 18} width={36} height={36} rx={6} fill={k === 0 ? RED : NAVY} stroke={k === 0 ? '#ffb3bc' : RED} strokeWidth={3} transform={`rotate(45 ${(x as number) + 8} ${y})`} />
            <Txt x={(x as number) + 40} y={y} size={k === 0 ? 24 : 22} color={INK} weight={700} anchor="start">
              {text as string}
            </Txt>
          </g>
        );
      })}

      {/* ── the tape ── */}
      <Tape uid={UID} T={T} x={TAPE.x} y={TAPE.y} w={TAPE.w} h={TAPE.h} rows={ROWS} cols={[56, 210, 400, 600]} rowH={44} size={24} reveal={win(T, tChildRows - 0.3, 0.6, ease.move)} />

      {/* ── the lane ── */}
      <Txt x={760} y={LANE} size={30} color={INK} weight={800} opacity={kindsLbl}>
        one inbox, many kinds
      </Txt>
      {notAns > 0.01 && (
        <g opacity={notAns}>
          <Card uid={UID} x={600} y={LANE} w={110} h={40} size={20} color={DIM}>
            answer
          </Card>
          <Cross x={600} y={LANE} r={22} u={win(T, tNotAnswer + 0.2, 0.4)} />
          <Txt x={670} y={LANE} size={28} color={RED_TEXT} weight={800} anchor="start">
            not an answer
          </Txt>
        </g>
      )}
      <Txt x={1000} y={LANE} size={28} color={GOLD} weight={800} opacity={whoLbl}>
        who should answer
      </Txt>
      <Txt x={760} y={LANE} size={28} color={TEAL_LIT} weight={800} opacity={onDemand}>
        spawned on demand
      </Txt>
      <Txt x={760} y={LANE} size={28} color={INK} weight={700} opacity={collide}>
        so rapid dispatches never collide
      </Txt>
      <Txt x={760} y={LANE} size={26} color={INK} weight={700} opacity={started}>
        “started — will continue when it finishes”
      </Txt>
      <Txt x={760} y={LANE} size={28} color={TEAL_LIT} weight={800} opacity={twoRun}>
        2 specialists running
      </Txt>
      <Txt x={760} y={LANE} size={28} color={INK} weight={700} font={mono} opacity={completedLbl}>
        research: running → completed
      </Txt>
      <Txt x={USER[0] + 44} y={USER[1] - 6} size={26} color={GOLD} weight={800} anchor="start" opacity={answerLbl}>
        answer → the user
      </Txt>
      <Txt x={760} y={LANE} size={34} color={GOLD} weight={800} opacity={whoNot}>
        who, not how
      </Txt>
      {/* the four verbs, each at its place */}
      {['classify', 'route', 'return', 'resume'].map((w, k) => {
        const pos: P[] = [
          [INBOX.x + INBOX.w / 2, INBOX.y + INBOX.h + 26],
          [J[0] + 120, RING[1] - 60],
          [BAY_X, END_Y[2] + 48],
          [READ[0], READ[1]],
        ];
        const u = win(T, tWords[k], 0.35, ease.pop);
        if (u <= 0.01) return null;
        return (
          <Txt key={w} x={pos[k][0]} y={pos[k][1]} size={30 + 4 * (1 - u)} color={AMBER_TEXT} weight={800} opacity={u}>
            {w}
          </Txt>
        );
      })}
    </Camera>
  );
}

function IdChip({ x, y, n, op }: { x: number; y: number; n: number; op: number }) {
  if (op <= 0.01) return null;
  const head = `dispatch-${n}-…`;
  const w = head.length * 13.4 + 24;
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - 18} width={w} height={36} rx={9} fill="#101a2c" stroke={GOLD} strokeWidth={2.5} />
      <text x={x} y={y + 1} fontSize={22} fontFamily={mono} fontWeight={700} textAnchor="middle" dominantBaseline="middle" fill={INK}>
        dispatch-
        <tspan fill={GOLD} fontWeight={800}>
          {n}
        </tspan>
        -…
      </text>
    </g>
  );
}

export const vizScene = () => scene;
