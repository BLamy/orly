// Looping the Slack Clone with Replay, chapter 2: two recording browsers hold one conversation across a durable stream
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AuthBox,
  Avatar,
  Backdrop,
  Browser,
  Bubble,
  CastDefs,
  Check,
  GOOD,
  Glow,
  MUTED,
  ROOM_EDGE,
  TEAL_L,
  TEXT,
  TROUBLE,
  Tape,
  Txt,
  browserBar,
  bump,
  clamp01,
  lerp,
  lerpBox,
  mix,
  mono,
  span,
  whoColor,
  whoLight,
  win,
} from './cast';
import type { Box, Who } from './cast';

const voice = voiceTrack(recording);
const ID = 'slack-clone-replay-loop-2';
const on = voice.on;

const t = {
  witnesses: on(0, 'two witnesses'),
  ada: on(0, 'ada'),
  linus: on(0, 'linus'),
  workers: on(0, 'two parallel'),
  workerDone: voice.after(0, 'workers'),
  chromium: on(0, 'replay chromium'),
  l1: voice.at(1),
  route: on(1, 'chat route'),
  bounced: on(1, 'bounced'),
  signs: on(1, 'signs in'),
  emulator: on(1, 'local auth'),
  seeded: on(1, 'seeded accounts'),
  nothing: on(1, 'nothing real'),
  l1end: voice.end(1),
  l2: voice.at(2),
  sameRoom: on(2, 'same room'),
  stream: on(2, 'durable stream'),
  append: on(2, 'an append'),
  reader: on(2, 'every reader'),
  offset: on(2, 'offset'),
  l3: voice.at(3),
  tape: on(3, 'a tape'),
  whatever: on(3, 'whatever'),
  aRecording: on(3, 'a recording'),
  perWitness: on(3, 'one per witness'),
  l4: voice.at(4),
  staggered: on(4, 'staggered'),
  adaSpeaks: on(4, 'ada speaks'),
  crosses: on(4, 'crosses'),
  l5: voice.at(5),
  answers: on(5, 'answers'),
  twoWriters: on(5, 'two writers'),
  oneLog: on(5, 'one log'),
  orders: on(5, 'orders'),
  producer: on(5, 'producer'),
  retried: on(5, 'retried'),
  l6: voice.at(6),
  moreLines: on(6, 'lines'),
  landing: on(6, 'landing'),
  sender: on(6, 'sender'),
  through: on(6, 'through the stream'),
  falls: on(6, 'every landing'),
  l7: voice.at(7),
  asserts: on(7, 'asserts'),
  adaProves: on(7, 'ada proves'),
  linusHis: on(7, 'linus from'),
  l8: voice.at(8),
  exit: on(8, 'workers exit'),
  green: on(8, 'green checkmarks'),
  evaporate: on(8, 'evaporate'),
  doNot: on(8, 'the two recordings'),
  independent: on(8, 'two independent'),
  end: voice.duration,
};

// ── geometry ───────────────────────────────────────────────────────────────
const WIN: Record<Who, Box> = {
  ada: { x: 250, y: 252, w: 380, h: 300 },
  linus: { x: 1030, y: 252, w: 380, h: 300 },
};
const COL_X = 640;
const COL_W = 232;
const slotY = (i: number) => 150 + i * 64;
const SLOT_H = 52;
const TAPE_Y = 448;
const TAPE_W = 380;
const TAPE_END: Record<Who, { x: number; y: number; w: number; h: number }> = {
  ada: { x: 60, y: 262, w: 410, h: 42 },
  linus: { x: 810, y: 262, w: 410, h: 42 },
};
const TEST_FILE = { x: 640, y: 250 };
const LINUS_FILL = '#3a2f5c';

type Msg = { from: Who; text: string; w: number; shown: number; leave: number; slot: number; arrive: number };
// the example conversation: when each message appears in its sender's window, leaves for the log, and lands
// in the other window
const MSGS: Msg[] = [
  { from: 'ada', text: 'Good morning Linus', w: 250, shown: t.adaSpeaks, leave: t.crosses, slot: t.crosses + 0.6, arrive: t.crosses + 1.3 },
  { from: 'linus', text: 'I can see it', w: 170, shown: t.answers, leave: t.answers + 0.5, slot: t.answers + 1.1, arrive: t.answers + 1.8 },
  { from: 'ada', text: 'One more note', w: 196, shown: t.moreLines, leave: t.moreLines + 0.2, slot: t.moreLines + 0.8, arrive: t.moreLines + 1.4 },
  { from: 'linus', text: 'Received', w: 140, shown: t.landing, leave: t.landing + 0.2, slot: t.landing + 0.8, arrive: t.landing + 1.4 },
];
const other = (w: Who): Who => (w === 'ada' ? 'linus' : 'ada');
const rowY = (b: Box, i: number) => b.y - b.h / 2 + browserBar(b) + 34 + i * 54;
const bubbleX = (b: Box, from: Who) => (from === 'ada' ? b.x - b.w / 2 + 16 : b.x + b.w / 2 - 16);
/** when message i first shows in window `who` */
const landsAt = (m: Msg, who: Who) => (who === m.from ? m.shown : m.arrive);

const TAPE_START = t.tape;
const TAPE_STOP = t.exit;
const tapeAt = (time: number) => clamp01((time - TAPE_START) / (TAPE_STOP - TAPE_START));
// screen activity ticks while the tapes roll, and a tall tick each time a message lands in that window
const activity: number[] = [];
for (let x = t.whatever; x < TAPE_STOP; x += 0.9) activity.push(x);
const ticksFor = (who: Who) => [
  ...activity.map((x) => ({ at: tapeAt(x), k: 0.35 })),
  ...MSGS.map((m) => ({ at: tapeAt(landsAt(m, who)), k: 1 })),
];
const TICKS: Record<Who, { at: number; k: number }[]> = { ada: ticksFor('ada'), linus: ticksFor('linus') };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function packetPos(m: Msg, T: number): [number, number] | null {
  if (T < m.leave || T > m.arrive) return null;
  const from = WIN[m.from];
  const to = WIN[other(m.from)];
  const i = MSGS.indexOf(m);
  const sx = m.from === 'ada' ? from.x + from.w / 2 : from.x - from.w / 2;
  const sy = rowY(from, i);
  const cx = COL_X;
  const cy = slotY(i);
  const ex = m.from === 'ada' ? to.x - to.w / 2 : to.x + to.w / 2;
  const ey = rowY(to, i);
  if (T < m.slot) {
    const u = ease.move((T - m.leave) / (m.slot - m.leave));
    return [lerp(sx, cx, u), lerp(sy, cy, u) - Math.sin(Math.PI * u) * 30];
  }
  const u = ease.move((T - m.slot) / (m.arrive - m.slot));
  return [lerp(cx, ex, u), lerp(cy, ey, u) - Math.sin(Math.PI * u) * 30];
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0 ──
  const testFile = span(T, 0, t.witnesses + 0.9, 0.4, 0.6);
  const rise = win(T, t.witnesses, 1.0, ease.move);
  const name: Record<Who, number> = { ada: win(T, t.ada, 0.5, ease.pop), linus: win(T, t.linus, 0.5, ease.pop) };
  const workers = win(T, t.workers, 0.6, ease.pop) * (1 - win(T, t.l2, 0.6, ease.move));
  const workerNote = span(T, t.workerDone, t.route, 0.5, 0.5);
  const chromium = win(T, t.chromium, 0.6);

  // ── line 1: login ──
  const routeIn = win(T, t.route, 0.5);
  const toLogin = win(T, t.bounced, 0.6, ease.move);
  const typed = clamp01((T - t.signs) / 1.4);
  const toChat = win(T, t.l1end + 0.3, 0.6, ease.move);
  const authBox = span(T, t.signs, t.l2, 0.6, 0.6);
  const authName = span(T, t.emulator, t.l2, 0.5, 0.6);
  const seededLabel = span(T, t.seeded, t.l2 + 0.3, 0.5, 0.6);
  const nothingLabel = span(T, t.nothing, t.l2 + 0.3, 0.5, 0.6);
  const bigAvatar = 1 - win(T, t.route, 0.6, ease.move);

  // ── line 2: the durable stream ──
  const colIn = win(T, t.sameRoom, 0.9, ease.move);
  const colName = win(T, t.stream, 0.5);
  const appendArrow = span(T, t.append, t.l3 + 0.6, 0.5, 0.6);
  const readers = span(T, t.reader, t.l3 + 0.6, 0.9, 0.6);
  const offsetNote = span(T, t.offset, t.l3 + 0.9, 0.5, 0.6);

  // ── line 3: the tapes ──
  const tapeIn = win(T, t.tape, 0.6, ease.move);
  const tapeP = tapeAt(T);
  const recOn = tapeIn * (1 - win(T, t.exit, 0.4));
  const tapeNames = win(T, t.aRecording, 0.5);

  // ── lines 4 to 6: messages ──
  const example = win(T, t.adaSpeaks, 0.5) * (1 - win(T, t.exit, 0.6, ease.move));
  const filled = MSGS.filter((m) => T >= m.slot).length;
  const nextSlot = filled < 4 ? filled : -1;
  const writers = bump(T, t.twoWriters, 1.0);
  const oneLog = bump(T, t.oneLog, 1.0);
  const tags = span(T, t.producer, t.l6 + 0.5, 0.5, 0.6);
  const retryLabel = span(T, t.retried, t.l6 + 1.4, 0.5, 0.6);
  const retryU = clamp01((T - (t.producer + 0.3)) / 2.0);

  // ── line 7: the assertion ──
  const checks = span(T, t.asserts, t.evaporate, 0.6, 0.8);
  const pass: Record<Who, number> = { ada: win(T, t.adaProves, 0.7, ease.enter), linus: win(T, t.linusHis, 0.7, ease.enter) };

  // ── line 8: the windows go, the tapes stay ──
  const screensOut = win(T, t.exit, 0.7, ease.move);
  const winsOut = win(T, t.evaporate, 0.9, ease.move);
  const tapesUp = win(T, t.doNot, 1.2, ease.move);
  const closing = win(T, t.independent, 0.8, ease.move);

  const winScale = 0.55 + 0.45 * rise;
  const colH = (n: number) => slotY(n) + SLOT_H / 2 + 14 - 112;
  const colVisibleSlots = nextSlot >= 0 ? nextSlot + 1 : 4;
  const colTop = 112;
  const colHeight = colH(colVisibleSlots - 1) * colIn;
  const scan = (T * 0.35) % 1;

  return (
    <g>
      <CastDefs id={ID} />
      <Backdrop id={ID} />

      {/* line 0: the test file the witnesses come out of */}
      {testFile > 0.01 && (
        <g opacity={testFile}>
          <path
            d={`M${TEST_FILE.x - 60},${TEST_FILE.y - 78} H${TEST_FILE.x + 32} L${TEST_FILE.x + 60},${TEST_FILE.y - 50} V${TEST_FILE.y + 78} H${TEST_FILE.x - 60} Z`}
            fill="#e6ebf3"
          />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={TEST_FILE.x - 42} y={TEST_FILE.y - 36 + i * 20} width={[70, 50, 84, 40, 64][i]} height={8} rx={4} fill={i % 2 ? '#8b6fd0' : '#e0a030'} opacity={0.8} />
          ))}
          <Txt x={TEST_FILE.x} y={TEST_FILE.y + 116} size={30}>
            the test file
          </Txt>
        </g>
      )}

      {/* the durable stream, between the windows */}
      {colIn > 0.01 && (
        <g opacity={clamp01(colIn * 1.5)}>
          <Glow x={COL_X} y={colTop + colHeight / 2} r={Math.max(60, colHeight * 0.6)} color="#3b82c4" opacity={0.5 + oneLog * 0.8} />
          <rect x={COL_X - COL_W / 2} y={colTop} width={COL_W} height={colHeight} rx={18} fill="#16243a" stroke={mix('#82bcf2', '#ffffff', oneLog)} strokeWidth={2.5 + oneLog * 2} />
          {/* a slow light running down the log */}
          <rect x={COL_X - COL_W / 2 + 4} y={colTop + 4 + scan * Math.max(0, colHeight - 30)} width={COL_W - 8} height={22} rx={10} fill="#82bcf2" opacity={0.07} />
          {Array.from({ length: colVisibleSlots }, (_, i) => {
            const y = slotY(i);
            if (y + SLOT_H / 2 > colTop + colHeight + 2) return null;
            const m = MSGS[i];
            const fill = clamp01((T - m.slot) / 0.35);
            const hi = Math.max(bump(T, t.orders + i * 0.45, 0.8), i >= 2 ? bump(T, t.through, 1.0) : 0);
            const isNext = i === nextSlot;
            return (
              <g key={i}>
                <rect
                  x={COL_X - COL_W / 2 + 14}
                  y={y - SLOT_H / 2}
                  width={COL_W - 28}
                  height={SLOT_H}
                  rx={12}
                  fill={fill > 0 ? mix('#1c2c46', whoColor(m.from), 0.35 * fill) : 'none'}
                  stroke={fill > 0 ? whoColor(m.from) : '#82bcf2'}
                  strokeWidth={2 + hi * 2}
                  strokeDasharray={isNext ? '8 6' : undefined}
                  opacity={isNext ? 0.75 : 1}
                />
                {hi > 0.01 && <Glow x={COL_X} y={y} r={70} color={whoColor(m.from)} opacity={hi} />}
                <Txt x={COL_X - COL_W / 2 + 36} y={y + 1} size={28} font={mono} color={fill > 0 ? TEXT : '#82bcf2'} weight={700}>
                  {i}
                </Txt>
                {fill > 0 && (
                  <g opacity={fill}>
                    <circle cx={COL_X - 16} cy={y} r={13} fill={whoColor(m.from)} stroke={whoLight(m.from)} strokeWidth={2} />
                    <rect x={COL_X + 6} y={y - 5} width={[72, 50, 60, 40][i]} height={10} rx={5} fill={whoLight(m.from)} opacity={0.8 * (i < 2 ? 1 - tags : 1)} />
                    {i < 2 && tags > 0.01 && (
                      <text x={COL_X + 4} y={y + 1} fontSize={22} fontFamily={mono} fontWeight={700} fill={whoLight(m.from)} dominantBaseline="middle" opacity={tags}>
                        {i === 0 ? 'Ada·1' : 'Linus·1'}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}
          <Txt x={COL_X} y={78} size={30} weight={700} color="#cfe5ff" opacity={colName}>
            durable stream
          </Txt>
        </g>
      )}

      {/* line 2: an append comes down, readers catch up sideways */}
      {appendArrow > 0.01 && (
        <g opacity={appendArrow}>
          <path d={`M${COL_X - 175},${slotY(0) - 70} Q${COL_X - 150},${slotY(0)} ${COL_X - COL_W / 2 - 14},${slotY(0)}`} fill="none" stroke={ROOM_EDGE} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${COL_X - COL_W / 2 - 26},${slotY(0) - 11} L${COL_X - COL_W / 2 - 12},${slotY(0)} L${COL_X - COL_W / 2 - 26},${slotY(0) + 11}`} fill="none" stroke={ROOM_EDGE} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <Txt x={COL_X - 175} y={slotY(0) - 92} size={24} color={TEXT}>
            append
          </Txt>
        </g>
      )}
      {readers > 0.01 &&
        [-1, 1].map((d) => {
          const x0 = COL_X + d * 50;
          const y0 = slotY(0) + SLOT_H / 2 + 6;
          const x1 = COL_X + d * (COL_W / 2 + 40);
          const y1 = 214;
          return (
            <g key={d} opacity={readers}>
              <path d={`M${x0},${y0} Q${x0},${y1} ${x1},${y1}`} fill="none" stroke="#82bcf2" strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - readers} />
              {readers > 0.9 && (
                <path d={`M${x1 - d * 12},${y1 - 11} L${x1 + d * 2},${y1} L${x1 - d * 12},${y1 + 11}`} fill="none" stroke="#82bcf2" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          );
        })}
      <Txt x={COL_X} y={262} size={24} color={MUTED} opacity={offsetNote}>
        offset = place in the log
      </Txt>

      {/* the two witnesses */}
      {(['ada', 'linus'] as const).map((who) => {
        const home = WIN[who];
        const b0: Box = { x: TEST_FILE.x, y: TEST_FILE.y, w: 120, h: 150 };
        const b = lerpBox(b0, home, rise);
        const op = clamp01(rise * 2) * (1 - winsOut);
        if (op <= 0.003) return null;
        const L = b.x - b.w / 2;
        const Tp = b.y - b.h / 2;
        const bar = browserBar(b);
        const glowW = Math.max(writers, bump(T, landsAt(MSGS[0], who) - 0.05, 0.6) * 0.5);
        const screen = 1 - screensOut;
        const lift = -40 * winsOut;
        return (
          <g key={who} opacity={op} transform={`translate(0, ${lift})`}>
            {glowW > 0.01 && <rect x={L - 10} y={Tp - 10} width={b.w + 20} height={b.h + 20} rx={24} fill={whoColor(who)} opacity={0.14 * glowW} />}
            <Browser id={ID} b={b} who={who} rec={recOn} title={chromium > 0.5 && T < t.adaSpeaks ? 'Replay Chromium' : undefined} titleSize={22}>
              {/* worker tag */}
              {workers > 0.01 && (
                <g opacity={workers}>
                  <rect x={L + b.w - 118} y={Tp + bar / 2 - 15} width={104} height={30} rx={15} fill="#0c1018" stroke={whoLight(who)} strokeWidth={1.5} />
                  <text x={L + b.w - 66} y={Tp + bar / 2 + 1} fontSize={20} fontFamily={mono} fill={whoLight(who)} textAnchor="middle" dominantBaseline="middle">
                    {who === 'ada' ? 'worker 1' : 'worker 2'}
                  </text>
                </g>
              )}
              <g opacity={screen}>
                {/* line 0: who sits here */}
                <Avatar id={ID} who={who} x={b.x} y={Tp + bar + (b.h - bar) / 2} r={58 * name[who] * bigAvatar * rise} opacity={name[who] * bigAvatar} />
                {/* line 1: the chat route, then the login form */}
                {routeIn > 0.01 && toChat < 0.99 && (
                  <g opacity={routeIn * (1 - toChat)}>
                    <rect x={L + 20} y={Tp + bar + 14} width={b.w - 40} height={36} rx={18} fill="#0c1018" stroke="#3a4560" strokeWidth={1.5} />
                    <text x={L + 40} y={Tp + bar + 33} fontSize={22} fontFamily={mono} fill={toLogin > 0.5 ? '#ffd28a' : '#c7d2e2'} dominantBaseline="middle">
                      {toLogin > 0.5 ? 'localhost/login' : 'localhost/chat'}
                    </text>
                    <g opacity={toLogin} transform={`translate(0, ${20 * (1 - toLogin)})`}>
                      {[0, 1].map((f) => {
                        const fy = Tp + bar + 80 + f * 58;
                        const dots = Math.floor(clamp01(typed * 2 - f) * 8);
                        return (
                          <g key={f}>
                            <rect x={L + 40} y={fy} width={b.w - 80} height={44} rx={10} fill="#111622" stroke="#58657f" strokeWidth={1.5} />
                            {Array.from({ length: dots }, (_, k) => (
                              <circle key={k} cx={L + 62 + k * 20} cy={fy + 22} r={5} fill="#c7d2e2" />
                            ))}
                          </g>
                        );
                      })}
                      <rect x={L + 40} y={Tp + bar + 200} width={b.w - 80} height={42} rx={10} fill={mix('#2a3346', '#2aa198', typed)} />
                      <Txt x={b.x} y={Tp + bar + 221} size={22} halo={false} color="#eef2f8">
                        sign in
                      </Txt>
                    </g>
                  </g>
                )}
                {/* the chat: bubbles */}
                {MSGS.map((m, i) => {
                  const at = landsAt(m, who);
                  const p = win(T, at, 0.45, ease.pop);
                  if (p <= 0.003) return null;
                  const y = rowY(b, i);
                  const x = bubbleX(b, m.from);
                  const own = who === m.from;
                  const pulse = Math.max(own ? bump(T, t.sender, 1.0) : bump(T, t.through, 1.0), 0) * (i >= 2 ? 1 : 0);
                  const fall = clamp01((T - (t.falls + 0.25 * i)) / 1.1);
                  const tick = TICKS[who].find((k) => k.k === 1 && Math.abs(k.at - tapeAt(at)) < 1e-9);
                  const tx = who === 'ada' ? WIN.ada.x - TAPE_W / 2 + (tick ? tick.at * TAPE_W : 0) : WIN.linus.x - TAPE_W / 2 + (tick ? tick.at * TAPE_W : 0);
                  return (
                    <g key={i}>
                      {pulse > 0.01 && (
                        <rect
                          x={(m.from === 'ada' ? x : x - m.w) - 6}
                          y={y - 28}
                          width={m.w + 12}
                          height={56}
                          rx={28}
                          fill="none"
                          stroke={own ? '#ffffff' : '#82bcf2'}
                          strokeWidth={3}
                          opacity={pulse}
                        />
                      )}
                      <Bubble x={x} y={y} w={m.w} who={m.from} text={m.text} size={22} scale={p} opacity={clamp01(p * 1.5)} textOpacity={1 - win(T, i < 2 ? t.moreLines - 0.4 : t.l7, 0.6, ease.move)} />
                      {fall > 0 && fall < 1 && (
                        <circle
                          cx={lerp(m.from === 'ada' ? x + m.w / 2 : x - m.w / 2, tx, fall)}
                          cy={lerp(y + 18, TAPE_Y, ease.move(fall))}
                          r={6}
                          fill={whoLight(who)}
                          opacity={Math.sin(Math.PI * fall)}
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            </Browser>
            {/* the name above the window */}
            <Txt x={home.x} y={home.y - home.h / 2 - 32} size={34} weight={800} color={whoLight(who)} opacity={name[who] * rise}>
              {who === 'ada' ? 'Ada' : 'Linus'}
            </Txt>
            {/* line 7: does this screen show all four? */}
            {checks > 0.01 && (
              <g opacity={checks} transform={`translate(0, ${-30 * winsOut})`}>
                <rect
                  x={home.x - 128}
                  y={home.y + home.h / 2 - 22}
                  width={256}
                  height={44}
                  rx={22}
                  fill={mix('#1b2232', '#0f3b2c', pass[who])}
                  stroke={mix('#6b7488', GOOD, pass[who])}
                  strokeWidth={2.5}
                />
                <Check x={home.x - 98} y={home.y + home.h / 2} r={14} p={pass[who]} />
                <Txt x={home.x + 14} y={home.y + home.h / 2 + 1} size={24} halo={false} color={mix('#c3cad6', GOOD, pass[who])} weight={700}>
                  {pass[who] > 0.5 ? '4 of 4 visible' : 'all 4 visible?'}
                </Txt>
              </g>
            )}
          </g>
        );
      })}

      {/* the worker note */}
      <Txt x={640} y={232} size={26} color={MUTED} opacity={workerNote}>
        worker = one test process
      </Txt>
      <Txt x={640} y={268} size={22} color={MUTED} opacity={workerNote}>
        running at the same time
      </Txt>

      {/* line 1: the local auth emulator */}
      {authBox > 0.01 && (
        <g opacity={authBox}>
          {(['ada', 'linus'] as const).map((who) => {
            const b = WIN[who];
            const x0 = who === 'ada' ? b.x + b.w / 2 - 30 : b.x - b.w / 2 + 30;
            const y0 = b.y - b.h / 2 + browserBar(b) + 100;
            const x1 = who === 'ada' ? 560 : 720;
            const flowU = ((T - t.signs) * 0.8) % 1;
            return (
              <g key={who}>
                <path d={`M${x0},${y0} Q${(x0 + x1) / 2},${150} ${x1},${175}`} fill="none" stroke={TEAL_L} strokeWidth={3} strokeDasharray="8 7" />
                <circle cx={lerp(x0, x1, flowU)} cy={lerp(y0, 175, flowU) - Math.sin(Math.PI * flowU) * 30} r={6} fill={TEAL_L} />
              </g>
            );
          })}
          <AuthBox id={ID} b={{ x: 640, y: 178, w: 170, h: 86 }} keyDx={0} glow={0.6} />
        </g>
      )}
      <Txt x={640} y={248} size={26} color={TEAL_L} weight={700} opacity={authName}>
        local auth emulator
      </Txt>
      <Txt x={640} y={312} size={26} color={TEXT} opacity={seededLabel}>
        seeded accounts
      </Txt>
      <Txt x={640} y={348} size={26} color={TEXT} opacity={nothingLabel}>
        nothing real
      </Txt>

      {/* packets crossing the stream */}
      {MSGS.map((m, i) => {
        const p = packetPos(m, T);
        if (!p) return null;
        return (
          <g key={i}>
            <Glow x={p[0]} y={p[1]} r={26} color={whoColor(m.from)} />
            <rect x={p[0] - 20} y={p[1] - 10} width={40} height={20} rx={10} fill={whoColor(m.from)} />
          </g>
        );
      })}

      {/* line 5: producer ids, and a retried write refused */}
      {retryU > 0 && retryU < 1 && (() => {
        const b = WIN.linus;
        const sx = b.x - b.w / 2;
        const ex = COL_X + COL_W / 2 + 4;
        const y0 = rowY(b, 1);
        const yHit = slotY(2);
        const u = retryU;
        const x = u < 0.55 ? lerp(sx, ex, ease.move(u / 0.55)) : lerp(ex, ex + 70, ease.enter((u - 0.55) / 0.45));
        const y = u < 0.55 ? lerp(y0, yHit, ease.move(u / 0.55)) : yHit + 24 * ((u - 0.55) / 0.45);
        const op = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
        const hit = bump(T, t.producer + 0.3 + 1.1, 0.7);
        return (
          <g>
            <g opacity={op}>
              <rect x={x - 4} y={y - 15} width={96} height={30} rx={15} fill={LINUS_FILL} stroke={TROUBLE} strokeWidth={2} strokeDasharray="5 4" />
              <text x={x + 44} y={y + 1} fontSize={20} fontFamily={mono} fill="#eee" textAnchor="middle" dominantBaseline="middle">
                Linus·1
              </text>
            </g>
            {hit > 0.01 && (
              <g opacity={hit}>
                <Glow x={ex} y={yHit} r={40} color={TROUBLE} />
                <line x1={ex - 12} y1={yHit - 12} x2={ex + 12} y2={yHit + 12} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />
                <line x1={ex + 12} y1={yHit - 12} x2={ex - 12} y2={yHit + 12} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />
              </g>
            )}
          </g>
        );
      })()}
      <Txt x={COL_X} y={slotY(3) + 10} size={24} color={TROUBLE} weight={700} opacity={retryLabel}>
        producer id
      </Txt>
      <Txt x={COL_X} y={slotY(3) + 42} size={24} color={TROUBLE} weight={700} opacity={retryLabel}>
        catches a retry
      </Txt>

      {/* the tapes */}
      {(['ada', 'linus'] as const).map((who, i) => {
        if (tapeIn <= 0.003) return null;
        const home = WIN[who];
        const x0 = home.x - TAPE_W / 2;
        const end = TAPE_END[who];
        const x = lerp(x0, end.x, tapesUp);
        const y = lerp(TAPE_Y, end.y, tapesUp) + 20 * (1 - tapeIn);
        const w = lerp(TAPE_W, end.w, tapesUp);
        const h = lerp(22, end.h, tapesUp);
        return (
          <g key={who}>
            <Tape x={x} y={y} w={w} p={tapeP} who={who} ticks={TICKS[who]} opacity={tapeIn} h={h} rec={recOn} />
            <Avatar id={ID} who={who} x={x + 28} y={y - 62} r={26 * tapesUp} opacity={tapesUp} />
            <Txt
              x={lerp(x0, x + 66, tapesUp)}
              y={lerp(TAPE_Y + 34, y - 62, tapesUp)}
              size={lerp(24, 32, tapesUp)}
              anchor="start"
              color={whoLight(who)}
              weight={700}
              opacity={tapeNames}
            >
              {`recording ${i + 1}`}
            </Txt>
          </g>
        );
      })}

      <Txt x={640} y={472} size={22} color={MUTED} opacity={example}>
        an example conversation
      </Txt>
      {closing > 0.01 && (
        <g opacity={closing}>
          <Txt x={640} y={432} size={32} weight={700} color={TEXT}>
            two witnesses, one conversation
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
