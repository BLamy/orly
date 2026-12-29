// Looping the Slack Clone with Replay, chapter 1: one command builds a sealed room of stand-ins, and its doors stand open
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AuthBox,
  BLUE_L,
  Backdrop,
  Browser,
  CastDefs,
  ChatApp,
  Cloud,
  CommandChip,
  DIM,
  GOOD,
  Glow,
  KeyIcon,
  Laptop,
  MUTED,
  Avatar,
  REC,
  RED_L,
  Room,
  StreamsBox,
  TEAL_L,
  TEXT,
  TROUBLE,
  Txt,
  bump,
  clamp01,
  commandWidth,
  lerp,
  mix,
  mono,
  span,
  win,
} from './cast';
import type { Box } from './cast';

const voice = voiceTrack(recording);
const ID = 'slack-clone-replay-loop-1';
const on = voice.on;

const t = {
  doctrine: on(0, 'doctrine'),
  claim: on(0, 'claim'),
  cheap: on(0, 'cheap'),
  recording: on(0, 'a#2'),
  loop: on(0, 'one full loop'),
  realApp: on(0, 'real app'),
  slack: on(0, 'a slack'),
  users: on(0, 'two users'),
  l1: voice.at(1),
  command: on(1, 'one command'),
  run: on(1, 'run it'),
  script: on(1, 'script'),
  building: on(1, 'building'),
  before: on(1, 'before'),
  l2: voice.at(2),
  raises: on(2, 'raises'),
  emulators: on(2, 'two emulators'),
  seed: on(2, 'seed file'),
  streams: on(2, 'a durable'),
  carry: on(2, 'carry'),
  auth: on(2, 'an auth'),
  sign: on(2, 'sign users'),
  ports: on(2, 'local ports'),
  l3: voice.at(3),
  app: on(3, 'chat app'),
  env: on(3, 'environment'),
  envDone: voice.after(3, 'variables'),
  never: on(3, 'never learns'),
  wire: on(3, 'every wire'),
  l3end: voice.end(3),
  l4: voice.at(4),
  refuses: on(4, 'refuses'),
  polls: on(4, 'polls'),
  trips: on(4, 'round trip'),
  until: on(4, 'until'),
  l5: voice.at(5),
  standins: on(5, 'stand-ins'),
  local: on(5, 'meant to stay local'),
  notReal: on(5, 'not the real'),
  l6: voice.at(6),
  reaches: on(6, 'reaches in'),
  every: on(6, 'every network'),
  another: on(6, 'another machine'),
  reach: on(6, 'reach them'),
  change: on(6, 'change'),
  l7: voice.at(7),
  green: on(7, 'goes green'),
  seeded: on(7, 'seeded'),
  notByte: on(7, 'not byte'),
  noKey: on(7, 'no signing key'),
  newKey: on(7, 'new signing key'),
  l8: voice.at(8),
  browsers: on(8, 'two browsers'),
  record: on(8, 'record everything'),
  only: on(8, 'a recording'),
  still: on(8, 'holds still'),
  end: voice.duration,
};

// ── geometry, worked out once ──────────────────────────────────────────────
const ROOM: Box = { x: 640, y: 292, w: 1080, h: 480 }; // x 100..1180, y 52..532
const RL = ROOM.x - ROOM.w / 2;
const RT = ROOM.y - ROOM.h / 2;
const CHIP_W = commandWidth(28);
const CHIP = { x: 150 + CHIP_W / 2, y: 108 };
const SCRIPT: Box = { x: CHIP.x, y: 190, w: CHIP_W, h: 80 };
const STREAMS: Box = { x: 300, y: 318, w: 300, h: 118 };
const AUTH: Box = { x: 300, y: 450, w: 300, h: 100 };
const SEED: Box = { x: 700, y: 392, w: 110, h: 140 };
const APP: Box = { x: 1010, y: 340, w: 250, h: 240 };
const PREVIEW: Box = { x: 640, y: 290, w: 400, h: 250 };
// wires from the app back to the emulators
const W1 = { x0: APP.x - APP.w / 2, y0: 300, x1: STREAMS.x + STREAMS.w / 2, y1: 322 };
const W2 = { x0: APP.x - APP.w / 2, y0: 420, x1: AUTH.x + AUTH.w / 2, y1: 450 };
const wirePath = (w: typeof W1) => `M${w.x0},${w.y0} C${w.x0 - 150},${w.y0} ${w.x1 + 150},${w.y1} ${w.x1},${w.y1}`;
const cubic = (w: typeof W1, u: number) => {
  const p0 = [w.x0, w.y0];
  const p1 = [w.x0 - 150, w.y0];
  const p2 = [w.x1 + 150, w.y1];
  const p3 = [w.x1, w.y1];
  const v = 1 - u;
  return [0, 1].map((k) => v * v * v * p0[k] + 3 * v * v * u * p1[k] + 3 * v * u * u * p2[k] + u * u * u * p3[k]);
};
// the health ping: script → app, and back
const HP = { x0: SCRIPT.x + SCRIPT.w / 2, y0: 190, cx: 780, cy: 108, x1: APP.x, y1: APP.y - APP.h / 2 };
const quad = (u: number) => {
  const v = 1 - u;
  return [v * v * HP.x0 + 2 * v * u * HP.cx + u * u * HP.x1, v * v * HP.y0 + 2 * v * u * HP.cy + u * u * HP.y1];
};
const TRIP = 1.15; // seconds for one round trip
const tripStarts = () => [t.polls, t.trips, t.until];

// camera framings
const ZOOM: CameraState = { x: 640, y: 340, k: 0.72 };
const FINAL: CameraState = { x: 640, y: 262, k: 0.7 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, ZOOM, { at: t.l5, dur: 1.3, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: t.l7, dur: 1.2, ease: ease.move });
  tl.tween(cam, FINAL, { at: t.l8 + 0.2, dur: 1.4, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

const toScreen = (c: CameraState, X: number, Y: number) => [640 + (X - c.x) * c.k, 360 + (Y - c.y) * c.k];

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const cam = s.get(scene.cam);

  // ── the room ──
  const roomIn = win(T, 0, 0.5);
  const stillAt = t.still;
  const life = T < stillAt ? T : stillAt + (1 - Math.exp(-(T - stillAt) * 1.5)) / 1.5; // slows to a stop on "holds still"
  const phase = life * 0.045 + win(T, t.loop, 1.6, ease.move);
  const dashed = win(T, t.standins, 0.9, ease.move);
  const doors = win(T, t.every, 0.8, ease.move);
  const doorGlow = doors * (1 - win(T, t.l7, 1.0, ease.move));
  const final = win(T, t.l8 + 0.2, 1.2, ease.move);
  const innerLabels = 1 - win(T, t.l8, 0.5, ease.move);
  const namesOut = 1 - win(T, t.l7, 0.6, ease.move); // names not talked about in line 7 leave

  // ── line 0: the doctrine, then the example app ──
  const claimIn = win(T, t.doctrine, 0.7, ease.move);
  const strike = win(T, t.cheap, 0.5, ease.draw);
  const evidIn = win(T, t.recording, 0.7, ease.move);
  const doctrineOut = win(T, t.realApp, 0.6, ease.move);
  const preview = win(T, t.slack, 0.7, ease.pop) * (1 - win(T, t.l1, 0.6, ease.move));
  const usersIn = win(T, t.users, 0.6, ease.pop) * (1 - win(T, t.l1, 0.6, ease.move));

  // ── line 1: the command and the script ──
  const chipIn = win(T, t.command, 0.6, ease.pop);
  const chipGlow = bump(T, t.run, 1.0) + win(T, t.green, 0.6) * 0.8;
  const oneCmd = span(T, t.command, t.l2, 0.5, 0.5);
  const scriptIn = win(T, t.script, 0.8, ease.move);
  const scriptLines = win(T, t.building, 1.2, ease.linear);
  const noTest = span(T, t.before, t.raises, 0.5, 0.5);

  // ── line 2: emulators from a seed file ──
  const emuIn = win(T, t.emulators, 0.7, ease.enter);
  const seedIn = span(T, t.seed, t.l3, 0.6, 0.6);
  const seeding = clamp01((T - t.seed - 0.4) / 0.9);
  const streamsName = win(T, t.streams, 0.5);
  const authName = win(T, t.auth, 0.5);
  const flow = T < t.carry ? 0 : (life - t.carry) * 1.6;
  const keyTurn = bump(T, t.sign, 1.2);
  const ports = span(T, t.ports, t.l3end + 0.5, 0.5, 0.6);

  // ── line 3: the app and its wires ──
  const appIn = win(T, t.app, 0.8, ease.move);
  const wires = win(T, t.env, 1.0, ease.draw) * (1 - win(T, t.l3end + 0.5, 0.8, ease.move));
  const envLabels = span(T, t.env, t.l3end + 0.5, 0.5, 0.6);
  const envNote = span(T, t.envDone, t.l3end + 0.5, 0.5, 0.6);
  const wirePulse = T > t.wire ? ((T - t.wire) * 0.7) % 1 : -1;

  // ── line 4: health check, three round trips ──
  const health = span(T, t.polls, t.l5 + 0.6, 0.5, 0.6);
  const trips = tripStarts();
  const answered = win(T, trips[2] + TRIP, 0.4);

  // ── line 5: stand-ins ──
  const standLabel = span(T, t.standins, t.every, 0.5, 0.5);
  const localLabel = span(T, t.local, t.l6, 0.5, 0.5);
  const ghosts = span(T, t.notReal, t.l6, 0.5, 0.6);
  const ghostCross = win(T, t.notReal + 0.3, 0.6, ease.draw);

  // ── line 6: open doors, another machine ──
  const cloud = span(T, t.reaches, t.another, 0.6, 0.6);
  const everyLabel = span(T, t.every, t.l7, 0.5, 0.6);
  const laptop = span(T, t.another, t.l7, 0.7, 0.7);
  const intrude = clamp01((T - t.reach) / 1.0);
  const notSeed = span(T, t.change, t.l7, 0.5, 0.6);

  // ── line 7: green, seeded alike, not byte for byte ──
  const badge = win(T, t.green, 0.6, ease.pop);
  const seededIn = span(T, t.seeded, t.l8, 0.6, 0.6);
  const notByte = span(T, t.notByte, t.l8, 0.6, 0.6);
  const keysIn = span(T, t.noKey, t.l8, 0.6, 0.6);
  const newKey = win(T, t.newKey, 0.7, ease.pop);

  // ── line 8: two browsers about to record ──
  const browsers = win(T, t.browsers, 0.8, ease.move);
  const recDots = win(T, t.record, 0.5);
  const twoLabel = span(T, t.browsers, t.only, 0.5, 0.5);
  const argument = win(T, t.only, 0.8, ease.move);

  const healthBadgeText = final > 0.5 ? '200' : 'health → 200';

  // screen-space helpers for the outside world
  const [rsL, rsT] = toScreen(cam, RL, RT);
  const [rsR, rsB] = toScreen(cam, RL + ROOM.w, RT + ROOM.h);
  const rsMidY = (rsT + rsB) / 2;

  return (
    <g>
      <CastDefs id={ID} />
      <Backdrop id={ID} />
      <Camera {...cam}>
        <Room id={ID} b={ROOM} opacity={roomIn} phase={phase} dashed={dashed} doors={doors} doorGlow={doorGlow}>
          <Txt x={RL + ROOM.w - 40} y={RT + 42} size={32} anchor="end" color={TEXT} weight={700} opacity={roomIn}>
            one machine
          </Txt>
        </Room>

        {/* line 0: the doctrine */}
        <g opacity={1 - doctrineOut} transform={`translate(0, ${-60 * doctrineOut})`}>
          <g opacity={claimIn} transform={`translate(${-80 * (1 - claimIn)}, 0)`}>
            <Txt x={640} y={235} size={50} weight={700} color={mix('#eef2f8', '#6b7488', strike)}>
              a claim is cheap
            </Txt>
            {strike > 0 && (
              <line x1={455} y1={237} x2={455 + 370 * strike} y2={237} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />
            )}
          </g>
          <g opacity={evidIn} transform={`translate(${80 * (1 - evidIn)}, 0)`}>
            <Glow x={358} y={337} r={30} color={REC} opacity={evidIn} />
            <circle cx={358} cy={337} r={12} fill={REC} />
            <Txt x={665} y={335} size={56} weight={800} color="#ffffff">
              a recording is evidence
            </Txt>
          </g>
        </g>

        {/* line 0: the example app, two users */}
        {preview > 0.01 && (
          <g transform={`translate(${PREVIEW.x},${PREVIEW.y}) scale(${preview}) translate(${-PREVIEW.x},${-PREVIEW.y})`}>
            <ChatApp id={ID} b={PREVIEW} glow={0.6} />
          </g>
        )}
        <Avatar id={ID} who="ada" x={330} y={290} r={56 * usersIn} opacity={usersIn} />
        <Avatar id={ID} who="linus" x={950} y={290} r={56 * usersIn} opacity={usersIn} />
        <Txt x={330} y={378} size={30} opacity={usersIn}>
          Ada
        </Txt>
        <Txt x={950} y={378} size={30} opacity={usersIn}>
          Linus
        </Txt>
        <Txt x={640} y={455} size={28} color={MUTED} opacity={preview}>
          an example app: chat for two
        </Txt>

        {/* line 1: no test yet */}
        {noTest > 0.01 && (
          <g opacity={noTest}>
            <circle cx={APP.x} cy={300} r={64} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="10 8" />
            <path d={`M${APP.x - 20},${270} L${APP.x + 32},${300} L${APP.x - 20},${330} Z`} fill={DIM} opacity={0.6} />
            <Txt x={APP.x} y={402} size={30} color={MUTED}>
              no test yet
            </Txt>
          </g>
        )}

        {/* the script */}
        {scriptIn > 0.01 && (
          <g>
            <clipPath id={`${ID}-script-clip`}>
              <rect x={SCRIPT.x - SCRIPT.w / 2 - 4} y={SCRIPT.y - SCRIPT.h / 2 - 4} width={SCRIPT.w + 8} height={(SCRIPT.h + 16) * scriptIn} />
            </clipPath>
            <g clipPath={`url(#${ID}-script-clip)`}>
              <rect x={SCRIPT.x - SCRIPT.w / 2} y={SCRIPT.y - SCRIPT.h / 2} width={SCRIPT.w} height={SCRIPT.h} rx={12} fill="#141a28" stroke="#5b6b88" strokeWidth={2} />
              <Txt x={SCRIPT.x - SCRIPT.w / 2 + 20} y={SCRIPT.y - 14} size={28} anchor="start" color={TEXT} opacity={namesOut}>
                the loop script
              </Txt>
              {[0, 1, 2, 3].map((i) => {
                const p = clamp01(scriptLines * 4 - i);
                const w = [70, 110, 52, 90][i];
                const x0 = SCRIPT.x - SCRIPT.w / 2 + 20 + [0, 84, 208, 274][i];
                return p > 0 ? <rect key={i} x={x0} y={SCRIPT.y + 16} width={w * p} height={9} rx={4.5} fill={[GOOD, BLUE_L, TEAL_L, RED_L][i]} opacity={0.75} /> : null;
              })}
            </g>
          </g>
        )}

        {/* line 2: the seed file and the emulators */}
        {seedIn > 0.01 && (
          <g opacity={seedIn} transform={`translate(0, ${40 * (1 - seedIn)})`}>
            <path
              d={`M${SEED.x - SEED.w / 2},${SEED.y - SEED.h / 2} H${SEED.x + SEED.w / 2 - 26} L${SEED.x + SEED.w / 2},${SEED.y - SEED.h / 2 + 26} V${SEED.y + SEED.h / 2} H${SEED.x - SEED.w / 2} Z`}
              fill="#e6ebf3"
              stroke="#ffffff"
              strokeWidth={2}
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={SEED.x - SEED.w / 2 + 16} y={SEED.y - 30 + i * 18} width={[60, 44, 70, 50, 62][i]} height={7} rx={3.5} fill="#4b5872" />
            ))}
            <Txt x={SEED.x} y={SEED.y + SEED.h / 2 + 30} size={30}>
              seed file
            </Txt>
          </g>
        )}
        {seeding > 0 && seeding < 1 &&
          [STREAMS, AUTH].map((b, i) => {
            const u = clamp01(seeding * 1.4 - i * 0.4);
            if (u <= 0 || u >= 1) return null;
            const x = lerp(SEED.x - SEED.w / 2, b.x + b.w / 2, u);
            const y = lerp(SEED.y, b.y, u) - Math.sin(Math.PI * u) * 40;
            return <rect key={i} x={x - 18} y={y - 5} width={36} height={10} rx={5} fill="#e6ebf3" opacity={Math.sin(Math.PI * u)} />;
          })}

        <g opacity={emuIn} transform={`translate(0, ${30 * (1 - emuIn)})`}>
          <StreamsBox id={ID} b={STREAMS} flow={flow} glow={bump(T, t.streams, 1.2)} />
          {/* a message that is not in the seed */}
          {notSeed > 0.01 && (
            <g opacity={notSeed}>
              <rect x={STREAMS.x + 70} y={STREAMS.y - STREAMS.h * 0.2 - 11} width={30} height={22} rx={4} fill={TROUBLE} />
              <Glow x={STREAMS.x + 85} y={STREAMS.y - STREAMS.h * 0.2} r={30} color={TROUBLE} />
            </g>
          )}
          <Txt x={STREAMS.x} y={STREAMS.y + 26} size={30} opacity={streamsName * namesOut}>
            durable streams
          </Txt>
          <AuthBox id={ID} b={AUTH} glow={bump(T, t.auth, 1.2)} keyDx={-62} keyAngle={-25 * keyTurn} />
          <Txt x={AUTH.x + 62} y={AUTH.y + 2} size={32} opacity={authName * innerLabels}>
            auth
          </Txt>
          {bump(T, t.sign, 1.2) > 0 && <Glow x={AUTH.x - 62} y={AUTH.y + 5} r={50} color={TEAL_L} opacity={bump(T, t.sign, 1.2)} />}
        </g>
        {/* port tags */}
        <g opacity={ports}>
          <Txt x={STREAMS.x + STREAMS.w / 2 + 18} y={STREAMS.y - 24} size={28} anchor="start" font={mono} color={BLUE_L}>
            :4100
          </Txt>
          <Txt x={AUTH.x + AUTH.w / 2 + 18} y={AUTH.y - 24} size={28} anchor="start" font={mono} color={TEAL_L}>
            :4101
          </Txt>
          <Txt x={STREAMS.x + STREAMS.w / 2 + 18} y={258} size={22} anchor="start" color={MUTED}>
            example ports
          </Txt>
        </g>

        {/* line 3: the chat app and its wires */}
        {wires > 0.01 && (
          <g>
            {[W1, W2].map((w, i) => (
              <g key={i}>
                <path d={wirePath(w)} fill="none" stroke={i === 0 ? BLUE_L : TEAL_L} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - wires} opacity={0.9} />
                {wirePulse >= 0 &&
                  [0, 0.5].map((o) => {
                    const u = (wirePulse + o) % 1;
                    const [px, py] = cubic(w, u);
                    return <circle key={o} cx={px} cy={py} r={6} fill={i === 0 ? BLUE_L : TEAL_L} opacity={wires} />;
                  })}
                <circle cx={w.x1} cy={w.y1} r={6} fill={i === 0 ? BLUE_L : TEAL_L} opacity={wires} />
              </g>
            ))}
          </g>
        )}
        <g opacity={envLabels}>
          <Txt x={735} y={283} size={21} font={mono} color={BLUE_L}>
            DURABLE_STREAMS_URL
          </Txt>
          <Txt x={735} y={472} size={21} font={mono} color={TEAL_L}>
            AUTH0_EMULATOR_URL
          </Txt>
        </g>
        <Txt x={765} y={378} size={24} color={MUTED} opacity={envNote}>
          env var = a setting
        </Txt>

        <g opacity={appIn} transform={`translate(0, ${50 * (1 - appIn)})`}>
          <ChatApp id={ID} b={APP} live={answered} glow={answered * (1 - final) * 0.8} />
          <Txt x={APP.x} y={APP.y + APP.h / 2 + 32} size={30} opacity={namesOut}>
            chat app
          </Txt>
        </g>

        {/* line 4: the health check, round trip after round trip */}
        {health > 0.01 && (
          <g opacity={health}>
            <path d={`M${HP.x0},${HP.y0} Q${HP.cx},${HP.cy} ${HP.x1},${HP.y1}`} fill="none" stroke="#5b6b88" strokeWidth={2.5} strokeDasharray="6 8" />
            {trips.map((at, i) => {
              const u = (T - at) / TRIP;
              if (u <= 0 || u >= 1) return null;
              const along = u < 0.5 ? u * 2 : 2 - u * 2;
              const [px, py] = quad(along);
              const back = u >= 0.5;
              const c = back ? (i === 2 ? GOOD : '#8a93a6') : '#e6ebf3';
              return (
                <g key={i}>
                  <Glow x={px} y={py} r={22} color={c} />
                  <circle cx={px} cy={py} r={9} fill={c} />
                </g>
              );
            })}
            {trips.map((at, i) => {
              const r = win(T, at + TRIP, 0.4, ease.pop);
              if (r <= 0) return null;
              const x = [522, 650, 778][i];
              const ok = i === 2;
              return (
                <g key={`r${i}`} opacity={r}>
                  <rect x={x - 58} y={232} width={116} height={40} rx={20} fill={ok ? '#0f3b2c' : '#232a38'} stroke={ok ? GOOD : '#6b7488'} strokeWidth={2} />
                  <Txt x={x} y={253} size={22} color={ok ? GOOD : '#c3cad6'} halo={false}>
                    {['not yet', 'still not', 'answers'][i]}
                  </Txt>
                </g>
              );
            })}
            <Txt x={705} y={318} size={22} color={MUTED}>
              health check =
            </Txt>
            <Txt x={705} y={348} size={22} color={MUTED}>
              a page that says the app is up
            </Txt>
          </g>
        )}

        {/* line 7: health badge and the two stamps */}
        {badge > 0.01 && (
          <g opacity={badge} transform={`translate(${APP.x},${APP.y - APP.h / 2 - 40}) scale(${0.6 + 0.4 * badge})`}>
            <rect x={final > 0.5 ? -80 : -112} y={-24} width={final > 0.5 ? 160 : 224} height={48} rx={24} fill="#0f3b2c" stroke={GOOD} strokeWidth={2.5} />
            <Txt x={0} y={1} size={final > 0.5 ? 40 : 26} font={mono} color={GOOD} halo={false} weight={700}>
              {healthBadgeText}
            </Txt>
          </g>
        )}
        {seededIn > 0.01 && (
          <g opacity={seededIn} transform={`translate(690, 262) scale(${0.85 + 0.15 * seededIn}) rotate(-3)`}>
            <rect x={-150} y={-46} width={300} height={92} rx={14} fill="#0d2a22" stroke={GOOD} strokeWidth={3} />
            <Txt x={0} y={-19} size={28} color="#e9fff6" halo={false}>
              seeded the same
            </Txt>
            <Txt x={0} y={19} size={28} color="#e9fff6" halo={false}>
              every start
            </Txt>
          </g>
        )}
        {notByte > 0.01 && (
          <g opacity={notByte}>
            <Txt x={690} y={345} size={34} weight={800} color={TROUBLE}>
              not byte for byte
            </Txt>
          </g>
        )}
        {keysIn > 0.01 && (
          <g opacity={keysIn}>
            {[0, 1].map((i) => {
              const x = 608 + i * 165;
              const teeth = i === 0 ? [1, 0.3, 0.75, 0.5] : [0.4, 1, 0.2, 0.9];
              const show = i === 0 ? 1 : newKey;
              return (
                <g key={i} opacity={show} transform={`translate(0, ${16 * (1 - show)})`}>
                  <rect x={x - 70} y={406} width={140} height={70} rx={12} fill="#1b2232" stroke={TROUBLE} strokeWidth={2} />
                  <KeyIcon x={x + 4} y={436} s={1.05} color={i === 0 ? TEAL_L : TROUBLE} teeth={teeth} />
                  <Txt x={x} y={500} size={26} color={TEXT}>
                    {i === 0 ? 'start 1' : 'start 2'}
                  </Txt>
                </g>
              );
            })}
            <Txt x={690} y={384} size={24} color={MUTED} opacity={newKey}>
              new key on first use
            </Txt>
          </g>
        )}
      </Camera>

      {/* ── outside the room, drawn in screen space ── */}
      {/* the command chip sits on top of everything */}
      <Camera {...cam}>
        <CommandChip x={CHIP.x} y={CHIP.y - 40 * (1 - chipIn)} opacity={chipIn} glow={chipGlow} />
        <Txt x={CHIP.x + CHIP_W / 2 + 22} y={CHIP.y} size={28} anchor="start" color={MUTED} opacity={oneCmd}>
          one command
        </Txt>
      </Camera>

      {/* line 5: the real services, crossed out */}
      {ghosts > 0.01 &&
        [
          { x: (40 + rsL) / 2, a: 'real auth', b: 'provider' },
          { x: (rsR + 1240) / 2, a: 'real streaming', b: 'service' },
        ].map((g, i) => (
          <g key={i} opacity={ghosts}>
            <rect x={g.x - 92} y={rsMidY - 62} width={184} height={124} rx={16} fill="none" stroke={MUTED} strokeWidth={2.5} strokeDasharray="9 7" />
            <Txt x={g.x} y={rsMidY - 16} size={24} color={MUTED}>
              {g.a}
            </Txt>
            <Txt x={g.x} y={rsMidY + 16} size={24} color={MUTED}>
              {g.b}
            </Txt>
            {[-16, 16].map((dy) => (
              <line key={dy} x1={g.x - 82} y1={rsMidY + dy} x2={g.x - 82 + 164 * ghostCross} y2={rsMidY + dy} stroke={TROUBLE} strokeWidth={4} strokeLinecap="round" opacity={ghostCross > 0 ? 1 : 0} />
            ))}
          </g>
        ))}
      <Txt x={640} y={rsT} size={30} weight={700} color={TEXT} opacity={standLabel}>
        stand-ins
      </Txt>
      <Txt x={640} y={rsT - 50} size={28} color={MUTED} opacity={localLabel}>
        meant to stay local
      </Txt>

      {/* line 6: the outside reaches in */}
      {cloud > 0.01 && (
        <g opacity={cloud}>
          <Cloud x={1140} y={rsT + 40} s={0.85} />
          <Txt x={1140} y={rsT + 100} size={22} color={MUTED}>
            the real internet
          </Txt>
          {(() => {
            const go = win(T, t.reaches, 1.0, ease.move);
            const enter = win(T, t.every, 0.7, ease.move);
            const x = lerp(1140, rsR + 14, go) - 70 * enter;
            const y = lerp(rsT + 40, rsT + (rsB - rsT) * 0.33, go);
            return (
              <g opacity={1 - enter * 0.9}>
                <Glow x={x} y={y} r={24} color={TROUBLE} />
                <circle cx={x} cy={y} r={9} fill={TROUBLE} />
              </g>
            );
          })()}
        </g>
      )}
      <Txt x={640} y={rsB} size={28} weight={700} color={TROUBLE} opacity={everyLabel}>
        every network interface
      </Txt>
      {laptop > 0.01 && (
        <g opacity={laptop} transform={`translate(${-80 * (1 - laptop)}, 0)`}>
          <Laptop x={(40 + rsL) / 2} y={rsT + (rsB - rsT) * 0.67 - 10} s={1} color={TROUBLE} />
          <Txt x={(40 + rsL) / 2} y={rsT + (rsB - rsT) * 0.67 + 62} size={22} color={TEXT}>
            another machine
          </Txt>
          <Txt x={(40 + rsL) / 2} y={rsT + (rsB - rsT) * 0.67 + 90} size={22} color={TEXT}>
            on the network
          </Txt>
          {intrude > 0 && intrude < 1 && (() => {
            const [sx, sy] = toScreen(cam, STREAMS.x + 85, STREAMS.y - STREAMS.h * 0.2);
            const x0 = (40 + rsL) / 2 + 40;
            const y0 = rsT + (rsB - rsT) * 0.67 - 20;
            const dx = rsL;
            const dy = rsT + (rsB - rsT) * 0.67;
            const u = ease.move(intrude);
            const x = u < 0.4 ? lerp(x0, dx, u / 0.4) : lerp(dx, sx, (u - 0.4) / 0.6);
            const y = u < 0.4 ? lerp(y0, dy, u / 0.4) : lerp(dy, sy, (u - 0.4) / 0.6);
            return (
              <g>
                <Glow x={x} y={y} r={24} color={TROUBLE} />
                <circle cx={x} cy={y} r={9} fill={TROUBLE} />
              </g>
            );
          })()}
        </g>
      )}
      {notSeed > 0.01 && (() => {
        const [sx, sy] = toScreen(cam, STREAMS.x + STREAMS.w / 2 + 14, STREAMS.y - STREAMS.h * 0.2);
        return (
          <Txt x={sx} y={sy} size={24} weight={700} color={TROUBLE} opacity={notSeed} anchor="start">
            not in the seed
          </Txt>
        );
      })()}

      {/* line 8: two browsers about to record */}
      {browsers > 0.01 &&
        (['ada', 'linus'] as const).map((who, i) => {
          const bx = i === 0 ? 150 : 1130;
          const b: Box = { x: bx, y: 142 - 30 * (1 - browsers), w: 210, h: 150 };
          return (
            <g key={who} opacity={browsers}>
              <path
                d={`M${b.x - 70},${b.y + b.h / 2} L${b.x + 70},${b.y + b.h / 2} L${i === 0 ? rsL + 200 * cam.k : rsR - 200 * cam.k},${rsT + 160 * cam.k} Z`}
                fill={i === 0 ? '#e0a030' : '#8b6fd0'}
                opacity={0.1 * recDots}
              />
              <Browser id={ID} b={b} who={who} rec={recDots} title={who === 'ada' ? 'Ada' : 'Linus'} titleSize={22} />
              <Avatar id={ID} who={who} x={b.x} y={b.y + 18} r={34} />
            </g>
          );
        })}
      <Txt x={640} y={110} size={32} weight={700} color={TEXT} opacity={twoLabel}>
        two browsers will record
      </Txt>
      {argument > 0.01 && (
        <g opacity={argument} transform={`translate(0, ${20 * (1 - argument)})`}>
          <Txt x={640} y={72} size={22} color={MUTED}>
            the book's argument
          </Txt>
          <Txt x={640} y={118} size={32} weight={700} color="#ffffff">
            evidence needs a world
          </Txt>
          <Txt x={640} y={160} size={32} weight={700} color="#ffffff">
            that holds still
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
