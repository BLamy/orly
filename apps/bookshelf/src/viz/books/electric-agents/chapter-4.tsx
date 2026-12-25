// Electric Agents, chapter 4: the runner is a tape player riding the stream. It dies mid tool call,
// the tape is untouched, a new runner replays it from the start, and a phone reads the same tape.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  Block,
  Cross,
  DIM,
  EV,
  INK,
  Laptop,
  MONO,
  Marker,
  ModelBadge,
  Pill,
  READER,
  RED_LIT,
  RIGHT,
  ReaderIcon,
  Runner,
  Shards,
  Strike,
  TABLE,
  TROUBLE,
  TablePanel,
  Tape,
  TapeDefs,
  Txt,
  WakeEntry,
  clamp,
  lerp,
  makeShards,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'electric-agents-4';

// ---------------------------------------------------------------------------
// The tape
// ---------------------------------------------------------------------------
const TY = 280;
const TH = 104;
const TX0 = 40;
const TX1 = 1100;
const BW = 84;
const bx = (i: number): number => 60 + i * 92;
const bc = (i: number): number => bx(i) + BW / 2;
type Kind = 'inbox' | 'run' | 'step' | 'text' | 'tool';
const BLOCKS: { kind: Kind; label?: string }[] = [
  { kind: 'run', label: 'run' },
  { kind: 'inbox', label: 'inbox' },
  { kind: 'step', label: 'step' },
  { kind: 'text' },
  { kind: 'text' },
  { kind: 'tool', label: 'tc_01' },
  { kind: 'text' },
  { kind: 'text' },
  { kind: 'tool', label: 'tc_01' },
  { kind: 'text' },
];
const PRE = 6; // on the tape from the start
const EXEC = 8; // the tool call that is executing when the runner dies
const RUN_Y = TY; // the runner's read head sits on the tape line
const TIP = bc(10);

// tables
const TB_Y = 394;
const TB_H = 110;
const TB = {
  runs: { x: 100, w: 280, title: 'runs' },
  messages: { x: 410, w: 280, title: 'messages' },
  tools: { x: 720, w: 400, title: 'tool calls' },
};
const ROW_Y = TB_Y + 76;

const SHARDS_OLD = makeShards(170, 150, 22, 4);
const SHARDS_CLASSIC = makeShards(240, 210, 26, 9);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.45) => tl.tween(c, 0, { at, dur, ease: ease.move });

  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // the tape as a whole (it steps aside for the classic harness)
  const tape = ch('tape', 1);
  const glow = ch('glow');

  // line 0: ten minutes in; streaming; a web search in flight; about to die
  const b = BLOCKS.map((_, i) => ch(`b${i}`, i < PRE ? 1 : 0));
  const appendAt = [voice.on(0, 'streaming') - 0.3, voice.on(0, 'streaming') + 0.3, voice.on(0, 'web')];
  appendAt.forEach((at, k) => tl.tween(b[PRE + k], 1, { at, dur: 0.5, ease: ease.pop }));
  const r1x = ch('r1x', bc(PRE));
  appendAt.forEach((at, k) => tl.tween(r1x, bc(PRE + k + 1), { at: at + 0.1, dur: 0.4, ease: ease.move }));
  const r1y = ch('r1y', RUN_Y);
  const r1s = ch('r1s', 1);
  const r1op = ch('r1op', 1);
  const hot = ch('hot');
  const timer = ch('timer');
  up(timer, voice.on(0, 'ten') - 0.1, 0.5);
  down(timer, voice.end(1) + 0.3);
  const stream = ch('stream');
  up(stream, voice.on(0, 'model') - 0.1);
  down(stream, voice.end(0) + 0.3);
  const flight = ch('flight');
  up(flight, voice.on(0, 'web') - 0.1, 0.6);
  down(flight, voice.end(0) + 0.3);
  tl.tween(hot, 1, { at: voice.on(0, 'about') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(hot, 0, { at: voice.end(0) + 0.4, dur: 0.5, ease: ease.move });

  // line 1: a classic harness
  down(tape, voice.at(1) - 0.2, 0.6);
  down(r1op, voice.at(1) - 0.2, 0.6);
  const classic = ch('classic');
  up(classic, voice.at(1), 0.7, ease.move);
  const ctx = ch('ctx');
  up(ctx, voice.on(1, 'context') - 0.1);
  const lap = ch('lap');
  up(lap, voice.on(1, 'transcript') - 0.2, 0.6);
  const kill = ch('kill'); // seconds since the break, from the kill on
  tl.set(kill, 0, voice.on(1, 'Kill'));
  tl.tween(kill, 3, { at: voice.on(1, 'Kill'), dur: 3, ease: ease.linear });
  const stops = ch('stops');
  up(stops, voice.on(1, 'run stops') - 0.1);
  const resum = ch('resum');
  up(resum, voice.on(1, 'resumed') - 0.1);
  [classic, ctx, lap, stops, resum].forEach((c) => down(c, voice.end(1) + 0.25, 0.5));

  // line 2: the runner is a tape player
  up(tape, voice.at(2) - 0.1, 0.8, ease.move);
  tl.set(r1x, 640, voice.at(2) - 0.2);
  tl.set(r1y, RUN_Y + 150, voice.at(2) - 0.2);
  tl.set(r1s, 1.6, voice.at(2) - 0.2);
  up(r1op, voice.at(2) - 0.2, 0.4);
  tl.tween(r1x, bc(9), { at: voice.on(2, 'process') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(r1y, RUN_Y, { at: voice.on(2, 'process') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(r1s, 1, { at: voice.on(2, 'process') - 0.1, dur: 1.2, ease: ease.move });
  const playerLbl = ch('playerLbl');
  up(playerLbl, voice.on(2, 'runner'));
  const verbs = [ch('v0'), ch('v1'), ch('v2')];
  ['reads', 'thinking', 'appends'].forEach((w, i) => up(verbs[i], voice.on(2, w) - 0.1, 0.4));
  const readPulse = ch('readPulse');
  tl.tween(readPulse, 1, { at: voice.on(2, 'reads') - 0.05, dur: 0.8, ease: ease.move });
  const think = ch('think');
  tl.tween(think, 1, { at: voice.on(2, 'thinking') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(think, 0, { at: voice.on(2, 'appends'), dur: 0.6, ease: ease.move });
  tl.tween(b[9], 1, { at: voice.on(2, 'appends'), dur: 0.5, ease: ease.pop });
  tl.tween(r1x, bc(10), { at: voice.on(2, 'appends') + 0.15, dur: 0.5, ease: ease.move });
  [playerLbl, ...verbs].forEach((c) => down(c, voice.end(2) + 0.3));

  // line 3: offsets; positions; a server that keeps nothing
  const ticks = ch('ticks');
  tl.tween(ticks, 1, { at: voice.on(3, 'Every') - 0.1, dur: 1.0, ease: ease.move });
  const offLbl = ch('offLbl');
  up(offLbl, voice.on(3, 'offset'));
  const mono = ch('mono');
  tl.tween(mono, 1, { at: voice.on(3, 'monotonic') - 0.1, dur: 1.0, ease: ease.draw });
  const phone1 = ch('phone1');
  up(phone1, voice.on(3, 'each reader') - 0.1, 0.6);
  const posLbl = ch('posLbl');
  up(posLbl, voice.on(3, 'tracks'));
  const server = ch('server');
  up(server, voice.on(3, 'server') - 0.1, 0.6);
  [ticks, offLbl, mono, phone1, posLbl, server].forEach((c) => down(c, voice.end(3) + 0.3, 0.5));

  // line 4: the crash
  const execPill = ch('execPill');
  up(execPill, voice.at(4) - 0.1, 0.5, ease.pop);
  const die = ch('die');
  tl.set(die, 0, voice.on(4, 'dies'));
  tl.tween(die, 3, { at: voice.on(4, 'dies'), dur: 3, ease: ease.linear });
  tl.tween(hot, 1, { at: voice.on(4, 'runner') - 0.1, dur: 0.3, ease: ease.enter });
  const diesLbl = ch('diesLbl');
  up(diesLbl, voice.on(4, 'dies'));
  const nos = [ch('no0'), ch('no1'), ch('no2')];
  const noX = [ch('nx0'), ch('nx1'), ch('nx2')];
  [['No goodbye', 'goodbye'], ['no cleanup', 'cleanup'], ['no flush', 'flush']].forEach(([w, x], i) => {
    up(nos[i], voice.on(4, w) - 0.1, 0.4);
    tl.tween(noX[i], 1, { at: voice.after(4, x) - 0.05, dur: 0.35, ease: ease.move });
  });
  [diesLbl, ...nos].forEach((c) => down(c, voice.end(4) + 0.3));

  // line 5: what survived
  tl.tween(glow, 1, { at: voice.on(5, 'survived') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(glow, 0.2, { at: voice.end(5) + 0.2, dur: 0.8, ease: ease.move });
  const intact = ch('intact');
  up(intact, voice.on(5, 'survived'));
  const gone = ch('gone');
  up(gone, voice.on(5, 'survived') + 0.3);
  [intact, gone].forEach((c) => down(c, voice.end(5) + 0.3));

  // line 6: a new runner, somewhere else, asks one question
  const r2x = ch('r2x', bc(0));
  const r2op = ch('r2op');
  up(r2op, voice.on(6, 'new') - 0.1, 0.8, ease.move);
  const newLbl = ch('newLbl');
  up(newLbl, voice.on(6, 'new runner'));
  const elseLbl = ch('elseLbl');
  up(elseLbl, voice.on(6, 'Different'));
  const bubble = ch('bubble');
  up(bubble, voice.on(6, 'give') - 0.1, 0.5, ease.pop);
  const flagX = ch('flagX');
  up(flagX, voice.on(6, 'offset') - 0.1, 0.5, ease.pop);
  [newLbl, elseLbl, bubble].forEach((c) => down(c, voice.end(6) + 0.3));
  down(execPill, voice.at(6) - 0.4, 0.5);
  down(flagX, voice.at(7) + 1.5, 0.5);

  // line 7: replay, rebuild
  const tables = ch('tables');
  up(tables, voice.at(7) - 0.1, 0.6, ease.move);
  const replayAt = voice.on(7, 'events') - 0.05;
  const arriveExec = voice.on(7, 'executing');
  tl.tween(r2x, bc(EXEC + 1), { at: replayAt, dur: arriveExec + 0.4 - replayAt, ease: ease.linear });
  const replayLbl = ch('replayLbl');
  up(replayLbl, voice.on(7, 'replay'));
  down(replayLbl, voice.end(7) + 0.3);

  // line 8: recovery is re-reading; a pending wake; safe to repeat
  const sweep = ch('sweep');
  tl.tween(sweep, 1, { at: voice.on(8, 'Replaying') - 0.05, dur: 1.6, ease: ease.linear });
  const rereadLbl = ch('rereadLbl');
  up(rereadLbl, voice.on(8, 'Replaying'));
  down(rereadLbl, voice.on(8, 'pending') - 0.3, 0.3);
  const wake = ch('wake');
  tl.tween(wake, 1, { at: voice.on(8, 'pending') - 0.15, dur: 0.6, ease: ease.pop });
  const wakeLbl = ch('wakeLbl');
  up(wakeLbl, voice.on(8, 'pending'));
  down(wakeLbl, voice.end(8) + 0.3);
  const writes = [ch('wr0'), ch('wr1')];
  tl.tween(writes[0], 1, { at: voice.on(8, 'writes') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(writes[1], 1, { at: voice.on(8, 'safe') - 0.1, dur: 0.7, ease: ease.move });
  const oneRow = ch('oneRow');
  up(oneRow, voice.on(8, 'safe'));
  down(oneRow, voice.end(8) + 0.3);

  // line 9: the tip; the wake delivered
  tl.tween(r2x, TIP, { at: voice.on(9, 'reaches') - 0.1, dur: 0.9, ease: ease.move });
  const tipLbl = ch('tipLbl');
  up(tipLbl, voice.on(9, 'tip'));
  const deliver = ch('deliver');
  tl.tween(deliver, 1, { at: voice.on(9, 'wake') - 0.1, dur: 0.9, ease: ease.move });
  const delivLbl = ch('delivLbl');
  up(delivLbl, voice.on(9, 'delivered'));
  [tipLbl, delivLbl].forEach((c) => down(c, voice.end(9) + 0.3));
  down(tables, voice.end(9) + 0.25, 0.5);

  // line 10: your phone too; the session follows you
  const phone2 = ch('phone2');
  up(phone2, voice.on(10, 'phone') - 0.15, 0.6);
  const catchUp = ch('catchUp');
  tl.tween(catchUp, 1, { at: voice.on(10, 'can do') - 0.1, dur: 0.9, ease: ease.draw });
  const newReader = ch('newReader');
  up(newReader, voice.on(10, 'phone'));
  const lap2 = ch('lap2');
  up(lap2, voice.on(10, 'session') - 0.1, 0.6);
  const follows = ch('follows');
  up(follows, voice.on(10, 'follows') - 0.1, 0.6);
  [phone2, catchUp, newReader, lap2, follows].forEach((c) => down(c, voice.end(10) + 0.35, 0.5));

  // line 11: keep the log outside the harness
  const harness = ch('harness');
  up(harness, voice.on(11, 'harness') - 0.1);
  const title1 = ch('title1');
  up(title1, voice.on(11, 'keep') - 0.1, 0.7);
  const swap = ch('swap');
  tl.tween(swap, 1, { at: voice.on(11, 'nothing') - 0.1, dur: 1.3, ease: ease.move });
  const title2 = ch('title2');
  up(title2, voice.on(11, 'nothing') - 0.1, 0.7);
  tl.tween(glow, 0.7, { at: voice.on(11, 'keep'), dur: 0.8, ease: ease.enter });

  return {
    tl, cam, clock, tape, glow, b, r1x, r1y, r1s, r1op, hot, timer, stream, flight, classic, ctx, lap, kill, stops, resum,
    playerLbl, verbs, readPulse, think, ticks, offLbl, mono, phone1, posLbl, server, execPill, die, diesLbl, nos, noX,
    intact, gone, r2x, r2op, newLbl, elseLbl, bubble, flagX, tables, replayLbl, sweep, rereadLbl, wake, wakeLbl, writes,
    oneRow, tipLbl, deliver, delivLbl, phone2, catchUp, newReader, lap2, follows, harness, title1, swap, title2,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const t = g(scene.clock);
  const tapeOp = g(scene.tape);
  const die = g(scene.die);
  const dead = die > 0;
  const r2x = g(scene.r2x);
  const r2op = g(scene.r2op);
  const swap = g(scene.swap);

  // the active runner and where it is
  const r1x = g(scene.r1x);
  const hot = g(scene.hot) * (0.55 + 0.45 * Math.sin(t * 24));
  const r1Visible = !dead && g(scene.r1op) > 0.01;
  const active = r2op > 0.01 ? { x: r2x, live: true } : { x: r1x, live: r1Visible };
  // the replay head lights the block it is reading
  const reading = (i: number) => r2op > 0.5 && Math.abs(r2x - bc(i)) < 46;

  // rows rebuilt as the new runner passes their events
  const passed = (i: number) => r2op > 0.5 && r2x >= bc(i) - 2;
  const toolStatus = passed(EXEC) ? 'executing' : passed(5) ? 'started' : '';
  const sweepX = lerp(TX0, TX1, g(scene.sweep));
  const sweeping = g(scene.sweep) > 0.001 && g(scene.sweep) < 0.999;
  const rowPulse = (x: number) => (sweeping ? clamp(1 - Math.abs(sweepX - x) / 120) : 0);

  const wakeP = g(scene.wake);
  const deliver = g(scene.deliver);

  // final swap: the old harness lifts off, a new one docks
  const harnessOld = { x: TIP - swap * 240, y: RUN_Y - swap * 90, op: 1 - smooth(clamp(swap * 1.4)) };
  const harnessNew = { x: lerp(1330, TIP, smooth(clamp(swap * 1.5 - 0.5))), op: clamp(swap * 3 - 0.6) };

  return (
    <Camera {...g(scene.cam)}>
      <TapeDefs id={ID} />

      {/* ---- the tape ---- */}
      {tapeOp > 0.01 && (
        <g opacity={tapeOp}>
          <Tape id={ID} x0={TX0} x1={TX1 + 120} y={TY} h={TH} glow={g(scene.glow)} shimmer={t * 0.08} tip={0.7 + 0.3 * Math.sin(t * 2)} />
          {scene.b.map((c, i) => {
            const p = g(c);
            if (p <= 0.01) return null;
            const bl = BLOCKS[i];
            return (
              <Block
                key={i}
                id={ID}
                x={bx(i)}
                y={TY - 2}
                w={BW}
                h={66}
                color={EV[bl.kind]}
                label={bl.label}
                dy={-50 * (1 - clamp(p * 1.3))}
                opacity={clamp(p * 3)}
                glow={Math.max(1 - p, reading(i) ? 1 : 0, sweeping ? clamp(1 - Math.abs(sweepX - bc(i)) / 60) : 0)}
              />
            );
          })}
          {/* offsets: a notch at every position, rising */}
          {g(scene.ticks) > 0.01 && (
            <g opacity={g(scene.ticks)}>
              {Array.from({ length: 11 }, (_, i) => {
                const p = clamp(g(scene.ticks) * 13 - i);
                const x = bx(i) - 4;
                const h = (8 + i * 3.4) * p;
                return <rect key={i} x={x - 2.5} y={TY + TH / 2 + 50 - h} width={5} height={h} rx={2} fill="#ffe1e3" />;
              })}
            </g>
          )}
          {g(scene.mono) > 0.01 && (
            <g opacity={g(scene.ticks)}>
              <path
                d={`M${bx(0) - 4} ${TY + TH / 2 + 38}L${bx(10) - 4} ${TY + TH / 2 + 4}`}
                stroke="#ffe1e3"
                strokeWidth={3}
                pathLength={1}
                strokeDasharray={`${g(scene.mono)} 1`}
              />
            </g>
          )}
          <Txt x={bc(9)} y={TY + TH / 2 + 84} size={26} mono opacity={g(scene.offLbl)}>
            offset: 002f_0cf0
          </Txt>
        </g>
      )}
      {/* the executing tool call */}
      {g(scene.execPill) > 0.01 && tapeOp > 0.5 && (
        <Pill x={bc(EXEC)} y={TY + TH / 2 + 26} text="executing" color={EV.tool} size={22} anchor="middle" opacity={g(scene.execPill)} />
      )}
      {/* the pending wake, pinned over the tape */}
      {wakeP > 0.01 && (
        <WakeEntry
          id={ID}
          x={bc(6) - 34}
          y={TY - TH / 2 - 20 - (1 - clamp(wakeP)) * 50}
          w={68}
          h={34}
          opacity={clamp(wakeP * 2)}
          glow={deliver > 0 && deliver < 1 ? 1 : 0.5 + 0.5 * Math.sin(t * 5)}
          pin={1}
          pinColor={deliver > 0.95 ? RIGHT : '#e2e8f0'}
        />
      )}
      {deliver > 0.001 && deliver < 0.999 && (() => {
        const u = smooth(deliver);
        const x = lerp(bc(6) - 34, r2x - 34, u);
        const y = lerp(TY - TH / 2 - 20, RUN_Y - 80, u) - Math.sin(deliver * Math.PI) * 50;
        return <WakeEntry id={ID} x={x} y={y} w={68} h={34} glow={1} opacity={1 - clamp((deliver - 0.8) / 0.2)} />;
      })()}

      {/* line 3: the flag X, the server */}
      {g(scene.flagX) > 0.01 && (
        <g opacity={g(scene.flagX)}>
          <line x1={TX0 + 8} y1={TY + TH / 2} x2={TX0 + 8} y2={TY + TH / 2 + 76} stroke="#e2e8f0" strokeWidth={4} />
          <path d={`M${TX0 + 8} ${TY + TH / 2 + 36}h60l-12 18l12 18h-60z`} fill={READER} />
          <text x={TX0 + 22} y={TY + TH / 2 + 64} fontSize={28} fontFamily={MONO} fontWeight={800} fill="#0b1020">
            X
          </text>
        </g>
      )}
      {g(scene.server) > 0.01 && (
        <g opacity={g(scene.server)}>
          <rect x={80} y={56} width={90} height={110} rx={10} fill="#1e293b" stroke={INK} strokeWidth={3} />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={92} y={70 + k * 32} width={66} height={22} rx={4} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="4 4" />
          ))}
          <Txt x={190} y={122} size={28} anchor="start">
            server: no per-client state
          </Txt>
        </g>
      )}

      {/* ---- the old runner ---- */}
      {r1Visible && (
        <g>
          <Runner
            id={ID}
            x={r1x}
            y={g(scene.r1y)}
            s={g(scene.r1s)}
            reel={t * 3}
            opacity={g(scene.r1op)}
            hot={hot}
          />
          <ModelBadge
            id={ID}
            x={r1x}
            y={g(scene.r1y) - 160 * g(scene.r1s)}
            r={34 * g(scene.r1s)}
            label="model"
            size={20 * g(scene.r1s)}
            opacity={g(scene.r1op) * (g(scene.r1s) > 1.2 ? 0 : 1)}
            glow={g(scene.think)}
          />
          {g(scene.think) > 0.01 && (
            <circle
              cx={r1x}
              cy={g(scene.r1y) - 160}
              r={48}
              fill="none"
              stroke="#c4b5fd"
              strokeWidth={4}
              strokeDasharray="40 30"
              transform={`rotate(${t * 300} ${r1x} ${g(scene.r1y) - 160})`}
              opacity={g(scene.think)}
            />
          )}
        </g>
      )}
      {dead && die < 2.5 && <Shards shards={SHARDS_OLD} x={bc(10)} y={RUN_Y - 50} t={die} color="#475569" opacity={1 - clamp((die - 1.6) / 0.9)} />}

      {/* line 0 */}
      <Txt x={70} y={100} size={56} anchor="start" weight={800} opacity={g(scene.timer)}>
        10 min in
      </Txt>
      {g(scene.stream) > 0.01 && (
        <Txt x={r1x - 50} y={RUN_Y - 152} size={26} anchor="end" color="#c4b5fd" opacity={g(scene.stream) * g(scene.r1op)}>
          model: streaming
        </Txt>
      )}
      {g(scene.flight) > 0.01 && (() => {
        const op = g(scene.flight) * g(scene.r1op);
        const gx = 1170;
        const gy = 110;
        const u = (Math.sin(t * 2.2) + 1) / 2;
        const sx0 = r1x + 70;
        const sy0 = RUN_Y - 110;
        const px = lerp(sx0, gx - 30, u);
        const py = lerp(sy0, gy, u) - Math.sin(u * Math.PI) * 30;
        return (
          <g opacity={op}>
            <path d={`M${sx0} ${sy0}Q${(sx0 + gx) / 2} ${gy - 40} ${gx - 30} ${gy}`} fill="none" stroke={EV.tool} strokeWidth={2.5} strokeDasharray="5 7" />
            <circle cx={gx} cy={gy} r={28} fill="none" stroke={INK} strokeWidth={3} />
            <ellipse cx={gx} cy={gy} rx={12} ry={28} fill="none" stroke={INK} strokeWidth={2} />
            <line x1={gx - 28} y1={gy} x2={gx + 28} y2={gy} stroke={INK} strokeWidth={2} />
            <rect x={px - 14} y={py - 10} width={28} height={20} rx={5} fill={EV.tool} />
            <Txt x={gx} y={gy + 62} size={26} color={EV.tool}>
              web search
            </Txt>
            <Txt x={gx} y={gy + 92} size={26} color={EV.tool}>
              in flight
            </Txt>
          </g>
        );
      })()}

      {/* ---- line 1: a classic harness ---- */}
      {g(scene.classic) > 0.01 && (() => {
        const op = g(scene.classic);
        const k = g(scene.kill);
        const killed = k > 0;
        const cx = 420;
        const cy = 430;
        return (
          <g opacity={op}>
            {!killed && (
              <g>
                <Runner id={ID} x={cx} y={cy} s={1.5} reel={t * 3} open={1} />
                {g(scene.ctx) > 0.01 && (
                  <g opacity={g(scene.ctx)}>
                    <rect x={cx - 92} y={cy - 150 - 30} width={184} height={60} rx={12} fill="#7c3aed" stroke="#c4b5fd" strokeWidth={3} />
                    <Txt x={cx} y={cy - 150 + 10} size={30} halo={false} color="#fff">
                      context
                    </Txt>
                    <Txt x={cx} y={cy - 236} size={28} color="#c4b5fd">
                      in process memory
                    </Txt>
                  </g>
                )}
              </g>
            )}
            {killed && k < 2.6 && <Shards shards={SHARDS_CLASSIC} x={cx} y={cy - 80} t={k} color="#475569" opacity={1 - clamp((k - 1.6) / 1.0)} />}
            {killed && k < 0.5 && (
              <rect x={cx - 92 - k * 60} y={cy - 180} width={184 + k * 120} height={60} rx={12} fill="#7c3aed" opacity={1 - k * 2} />
            )}
            <Txt x={cx} y={cy - 60} size={40} color={TROUBLE} opacity={g(scene.stops)}>
              run stops
            </Txt>
            <Laptop id={ID} x={930} y={410} s={0.62} opacity={g(scene.lap)}>
              <g transform="translate(150 50)">
                <path d="M0 0h90l40 40v110h-130z" fill="#e2e8f0" />
                <path d="M90 0v40h40" fill="#94a3b8" />
                {[0, 1, 2, 3].map((r) => (
                  <rect key={r} x={16} y={60 + r * 20} width={98 - r * 12} height={8} rx={4} fill="#64748b" />
                ))}
              </g>
            </Laptop>
            {g(scene.lap) > 0.01 && (
              <g opacity={g(scene.lap)}>
                <Txt x={930} y={470} size={28}>
                  transcript: a file on the laptop
                </Txt>
              </g>
            )}
            {g(scene.resum) > 0.01 && (
              <g opacity={g(scene.resum)}>
                <Txt x={930} y={196} size={30} color={RIGHT}>
                  file can be resumed
                </Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* line 2 */}
      <Txt x={bc(10)} y={TY + TH / 2 + 50} size={30} opacity={g(scene.playerLbl)}>
        runner = tape player
      </Txt>
      {['reads', 'thinks', 'appends'].map((w, i) => (
        <Txt key={w} x={bc(10) - 150 + i * 150} y={TY + TH / 2 + 96} size={28} color={i === 1 ? '#c4b5fd' : INK} opacity={g(scene.verbs[i])}>
          {w}
        </Txt>
      ))}
      {g(scene.readPulse) > 0.001 && g(scene.readPulse) < 0.999 && (() => {
        const p = g(scene.readPulse);
        const x = lerp(bc(6), bc(9) - 10, smooth(p));
        return <circle cx={x} cy={TY - 2} r={12} fill="#fff" opacity={0.9 * (1 - p * 0.4)} />;
      })()}

      {/* line 3: the phone */}
      {g(scene.phone1) > 0.01 && (
        <g opacity={g(scene.phone1)}>
          <ReaderIcon kind="phone" x={bc(3)} y={452} s={0.85} />
          <line x1={bc(3)} y1={416} x2={bc(3)} y2={TY + TH / 2 + 22} stroke={READER} strokeWidth={2} />
          <Marker x={bc(3)} y={TY + TH / 2 + 2} />
          <Marker x={bc(10)} y={TY + TH / 2 + 2} color="#cbd5e1" />
          <Txt x={bc(3) + 52} y={462} size={28} anchor="start" opacity={g(scene.posLbl)}>
            each reader keeps its own position
          </Txt>
        </g>
      )}

      {/* line 4 */}
      <Txt x={bc(10)} y={110} size={32} color={TROUBLE} opacity={g(scene.diesLbl)}>
        runner dies
      </Txt>
      {['no goodbye', 'no cleanup', 'no flush'].map((w, i) => {
        const op = g(scene.nos[i]);
        if (op <= 0.01) return null;
        const x = 80 + i * 250;
        return (
          <g key={w} opacity={op}>
            <Txt x={x} y={120} size={34} anchor="start">
              {w}
            </Txt>
            <Strike x0={x - 6} x1={x + w.length * 17 + 6} y={108} p={g(scene.noX[i])} />
          </g>
        );
      })}

      {/* line 5 */}
      <Txt x={540} y={TY + TH / 2 + 60} size={36} color="#ffd0d3" opacity={g(scene.intact)}>
        the stream: intact
      </Txt>
      <Txt x={bc(10)} y={110} size={30} color={DIM} opacity={g(scene.gone)}>
        runner: gone
      </Txt>
      {g(scene.gone) > 0.01 && (
        <rect
          x={bc(10) - 85}
          y={RUN_Y - 124}
          width={170}
          height={150}
          rx={16}
          fill="none"
          stroke={DIM}
          strokeWidth={2.5}
          strokeDasharray="8 8"
          opacity={g(scene.gone)}
        />
      )}

      {/* ---- the new runner ---- */}
      {r2op > 0.01 && swap < 0.01 && (
        <g>
          <Runner id={ID} x={r2x} y={RUN_Y} s={0.7 + 0.3 * r2op} reel={t * 3} opacity={r2op} />
          <ModelBadge id={ID} x={r2x} y={RUN_Y - 160} r={34} label="model" size={20} opacity={clamp(r2op * 2 - 1)} />
          {g(scene.tables) > 0.01 && <Marker x={r2x} y={TY + TH / 2 + 2} color="#cbd5e1" opacity={g(scene.tables)} />}
        </g>
      )}
      <Txt x={TX0 + 90} y={TY + TH / 2 + 50} size={30} anchor="start" opacity={g(scene.newLbl)}>
        new runner
      </Txt>
      <Txt x={TX0 + 90} y={TY + TH / 2 + 90} size={28} anchor="start" color={DIM} opacity={g(scene.elseLbl)}>
        another machine, another region
      </Txt>
      {g(scene.bubble) > 0.01 && (
        <g opacity={g(scene.bubble)} transform={`translate(${bc(0) + 100} 70) scale(${0.85 + 0.15 * g(scene.bubble)}) translate(${-bc(0) - 100} -70)`}>
          <rect x={bc(0) + 110} y={36} width={420} height={64} rx={20} fill="#e2e8f0" />
          <path d={`M${bc(0) + 140} 98l-30 30l50 -28z`} fill="#e2e8f0" />
          <text x={bc(0) + 320} y={78} fontSize={28} fontWeight={700} fill="#0b1020" textAnchor="middle" fontFamily="inherit">
            everything after offset X
          </text>
        </g>
      )}
      <Txt x={TX0 + 10} y={110} size={34} anchor="start" opacity={g(scene.replayLbl)}>
        replay →
      </Txt>

      {/* ---- tables rebuilt by the replay ---- */}
      {g(scene.tables) > 0.01 && (
        <g opacity={g(scene.tables)} transform={`translate(0 ${(1 - g(scene.tables)) * 30})`}>
          <TablePanel x={TB.runs.x} y={TB_Y} w={TB.runs.w} h={TB_H} title={TB.runs.title} glow={rowPulse(TB.runs.x + 140)}>
            {passed(0) && <Pill x={TB.runs.x + 18} y={ROW_Y} text="run: started" color={EV.run} size={22} />}
          </TablePanel>
          <TablePanel x={TB.messages.x} y={TB_Y} w={TB.messages.w} h={TB_H} title={TB.messages.title} glow={rowPulse(TB.messages.x + 140)}>
            {passed(1) && (
              <g>
                <text x={TB.messages.x + TB.messages.w - 18} y={TB_Y + 34} fontSize={22} fill={DIM} textAnchor="end" fontFamily="inherit">
                  1 row
                </text>
                <rect x={TB.messages.x + 18} y={ROW_Y - 18} width={64} height={34} rx={7} fill={EV.inbox} />
                <rect x={TB.messages.x + 96} y={ROW_Y - 7} width={150} height={14} rx={7} fill={TABLE} opacity={0.35} />
              </g>
            )}
          </TablePanel>
          <TablePanel x={TB.tools.x} y={TB_Y} w={TB.tools.w} h={TB_H} title={TB.tools.title} glow={rowPulse(TB.tools.x + 200)}>
            {toolStatus && (
              <g>
                <text x={TB.tools.x + 22} y={ROW_Y + 8} fontSize={26} fontFamily={MONO} fontWeight={700} fill={INK}>
                  tc_01
                </text>
                <Pill x={TB.tools.x + 130} y={ROW_Y} text={toolStatus} color={EV.tool} size={22} />
                {[0, 1].map((k) => {
                  const p = g(scene.writes[k]);
                  return p > 0.85 && p < 1 ? (
                    <rect key={k} x={TB.tools.x + 12} y={ROW_Y - 26} width={TB.tools.w - 24} height={52} rx={10} fill={EV.tool} opacity={0.25} />
                  ) : null;
                })}
              </g>
            )}
          </TablePanel>
          {/* the two writes with the same key */}
          {[0, 1].map((k) => {
            const p = g(scene.writes[k]);
            if (p <= 0.001 || p >= 0.999) return null;
            const x = lerp(r2x, TB.tools.x + 60, smooth(p));
            const y = lerp(RUN_Y - 40, ROW_Y, smooth(p)) - Math.sin(p * Math.PI) * 40;
            return (
              <g key={k}>
                <rect x={x - 40} y={y - 14} width={80} height={28} rx={6} fill={EV.tool} />
                <text x={x} y={y + 7} fontSize={20} fontFamily={MONO} fontWeight={800} fill="#0b1020" textAnchor="middle">
                  tc_01
                </text>
              </g>
            );
          })}
        </g>
      )}
      {sweeping && (
        <g>
          <rect x={sweepX - 3} y={TY - TH / 2 - 14} width={6} height={TH + 28} rx={3} fill="#fff" />
          <circle cx={sweepX} cy={TY} r={70} fill="#fff" opacity={0.12} />
        </g>
      )}
      <Txt x={TX0 + 10} y={110} size={32} anchor="start" opacity={g(scene.rereadLbl)}>
        re-read the log
      </Txt>
      <Txt x={bc(6) - 50} y={TY - TH / 2 - 26} size={28} anchor="end" color={EV.wake} opacity={g(scene.wakeLbl)}>
        pending wake: delivered again
      </Txt>
      <Txt x={TB.tools.x + TB.tools.w / 2} y={TB_Y - 14} size={28} color={EV.tool} opacity={g(scene.oneRow)}>
        same key → one row
      </Txt>
      <Txt x={TIP} y={64} size={30} opacity={g(scene.tipLbl)}>
        caught up to the tip
      </Txt>
      <Txt x={bc(6) - 50} y={TY - TH / 2 - 26} size={28} anchor="end" color={EV.wake} opacity={g(scene.delivLbl)}>
        pending wake: delivered
      </Txt>

      {/* ---- line 10: the phone reads the same tape ---- */}
      {g(scene.phone2) > 0.01 && (() => {
        const op = g(scene.phone2);
        const cu = g(scene.catchUp);
        const px = bc(4);
        return (
          <g opacity={op}>
            <ReaderIcon kind="phone" x={px} y={436 + (1 - op) * 30} s={0.9} />
            <line x1={px} y1={398} x2={px} y2={TY + TH / 2 + 22} stroke={READER} strokeWidth={2} />
            <Marker x={lerp(px, TIP, smooth(cu))} y={TY + TH / 2 + 2} />
            {cu > 0.01 && (
              <line x1={px} y1={TY + TH / 2 + 30} x2={lerp(px, TIP, cu)} y2={TY + TH / 2 + 30} stroke={READER} strokeWidth={3} strokeDasharray="6 6" />
            )}
          </g>
        );
      })()}
      <Txt x={bc(4) + 60} y={430} size={30} anchor="start" opacity={g(scene.newReader)}>
        same stream, new reader
      </Txt>
      {g(scene.lap2) > 0.01 && (
        <g opacity={g(scene.lap2)}>
          <Laptop id={`${ID}-b`} x={170} y={470} s={0.34} lid={1}>
            <rect x={60} y={90} width={320} height={40} rx={8} fill={RED_LIT} />
          </Laptop>
        </g>
      )}
      <Txt x={bc(4) + 60} y={478} size={36} weight={800} anchor="start" color={READER} opacity={g(scene.follows)}>
        the session follows you
      </Txt>

      {/* ---- line 11: the harness, outside the log ---- */}
      {swap > 0.01 && (
        <g>
          <g opacity={harnessOld.op}>
            <Runner id={ID} x={harnessOld.x} y={harnessOld.y} s={1} reel={t * 3} />
            <Cross x={harnessOld.x} y={harnessOld.y - 50} r={44} p={clamp(swap * 4)} />
          </g>
          <Runner id={ID} x={harnessNew.x} y={RUN_Y} s={1} reel={t * 3} opacity={harnessNew.op} />
          <ModelBadge id={ID} x={harnessNew.x} y={RUN_Y - 160} r={34} label="model" size={20} opacity={harnessNew.op} />
        </g>
      )}
      <Txt x={TIP} y={TY + TH / 2 + 50} size={32} opacity={g(scene.harness)}>
        harness
      </Txt>
      <Txt x={560} y={110} size={52} weight={800} opacity={g(scene.title1)}>
        Log outside the harness
      </Txt>
      <Txt x={560} y={TY + TH / 2 + 110} size={40} weight={700} color="#ffd0d3" opacity={g(scene.title2)}>
        Nothing in it must survive a crash
      </Txt>
    </Camera>
  );
}

export const vizScene = () => scene;
