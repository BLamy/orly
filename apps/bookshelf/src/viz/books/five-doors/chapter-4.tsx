// Five Doors, chapter 4: the app lives only inside a CI runner. The runner starts the proxy, opens an allowlisted gate and
// a tunnel to the QA browsers, the run is a preview run tied to PR #128, stopping the command cuts the tunnel, and the
// results go back to the pull request while the app never leaves. The loop is now per CI job.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BugIcon,
  Cross,
  Dust,
  EnvTag,
  Glow,
  K,
  MONO,
  PageTile,
  Pill,
  QADot,
  T,
  Terminal,
  Tick,
  UI,
  WeekRing,
  arcPath,
  clamp01,
  lerp,
  popS,
  ringAngle,
  seg,
  smooth,
  stag,
  typed,
} from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;

// ------------------------------------------------------------------ geometry

const RUN = { x: 64, y: 118, w: 500, h: 370 };
const WALL_X = RUN.x + RUN.w;
const PIPE_Y = 300;
const APP = { x: 190, y: 218 };
const TERM = { x: RUN.x + 26, y: RUN.y + 214, w: RUN.w - 52, h: 132 };
const CLIENT = { x: RUN.x + 300, y: RUN.y + 56, w: 170, h: 96 };
const SERVER = { x: 846, y: PIPE_Y - 46, w: 150, h: 92 };
const BROWSERS = [236, 300, 364].map((y) => ({ x: 1150, y }));
const ALLOW = ['localhost:3000', 'api.internal.example', 'auth.internal.example'];
const ALLOW_X = WALL_X + 34;
const ALLOW_Y = (i: number) => 372 + i * 38;

// the pull request card: big at first, then small in the top-right corner
const PR_BIG = { x: 236, y: 120, w: 560, h: 220 };
const PR_MINI = { x: 884, y: 44, w: 346, h: 152 };

// the preview card and the run card of line 4
const PREV = { x: 590, y: 44, w: 270, h: 120 };
const RUNCARD = { x: 612, y: 384, w: 440, h: 108 };

// the rings, where chapter 3 left them, then a CI ring inside
const RC = { x: 380, y: 338 };
const R = 196;
const BAND = 48;
const RING_AT = { x: 690, y: 472, k: 0.34 };

// ------------------------------------------------------------------ timeline

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const prMini = ch('pr to corner');
  const none = ch('preview none crossed');
  const noAddr = ch('no public address');
  const runner = ch('runner');
  const wall = ch('wall');
  const bump = ch('bump');
  const reachL = ch('reach label');
  const brings = ch('brings arrow');
  const term = ch('terminal');
  const cmd = ch('command typed');
  const ciFlag = ch('ci flag');
  const key = ch('key');
  const client = ch('tunnel client');
  const gate = ch('gate');
  const gateL = ch('gate label');
  const allow = ch('allowlist');
  const reject = ch('reject');
  const allowOut = ch('allowlist out');
  const pipe = ch('pipe');
  const server = ch('server');
  const join = ch('browsers join');
  const packet = ch('packet');
  const prev = ch('preview');
  const trig = ch('trigger line');
  const runCard = ch('run card');
  const prov = ch('provenance');
  const live = ch('connected');
  const keepL = ch('keep running');
  const stop = ch('stopped');
  const lostL = ch('app lost');
  const heal = ch('heal');
  const finish = ch('run finishes');
  const post = ch('results post');
  const lock = ch('lock');
  const staysL = ch('stays label');
  const cardsOut = ch('cards out');
  const ring = ch('rings');
  const ciRing = ch('ci ring');
  const ciL = ch('ci label');
  const noDeploy = ch('no public deployment');

  // line 0
  tl.tween(none, 1, { at: voice.on(0, 'public preview') - 0.1, dur: 0.5, ease: ease.linear });
  tl.tween(noAddr, 1, { at: voice.on(0, 'public preview') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(prMini, 1, { at: voice.on(0, 'They boot') - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(runner, 1, { at: voice.on(0, 'They boot'), dur: 1.0, ease: ease.move });
  tl.tween(wall, 1, { at: voice.on(0, 'only that runner') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bump, 1, { at: voice.on(0, 'only that runner'), dur: 1.6, ease: ease.linear });
  tl.tween(reachL, 1, { at: voice.on(0, 'can reach'), dur: 0.4, ease: ease.enter });
  tl.tween(reachL, 0, { at: voice.end(0) + 1.0, dur: 0.4, ease: ease.move });

  // line 1
  tl.tween(brings, 1, { at: voice.on(1, 'brings'), dur: 1.0, ease: ease.draw });
  tl.tween(brings, 0, { at: voice.on(1, 'It runs') + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(term, 1, { at: voice.on(1, 'It runs') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cmd, 1, { at: voice.on(1, 'Replay QA'), dur: 1.4, ease: ease.linear });
  tl.tween(ciFlag, 1, { at: voice.on(1, 'connection purpose'), dur: 0.5, ease: ease.enter });

  // line 2
  tl.tween(key, 1, { at: voice.on(2, 'uses your login'), dur: 0.9, ease: ease.move });
  tl.tween(client, 1, { at: voice.on(2, 'installs'), dur: 0.8, ease: ease.pop });
  tl.tween(gate, 1, { at: voice.on(2, 'local forward proxy') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(gateL, 1, { at: voice.on(2, 'forward proxy'), dur: 0.4, ease: ease.enter });
  tl.tween(allow, 3, { at: voice.on(2, 'proxy') + 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(reject, 1, { at: voice.on(2, 'only allows'), dur: 1.4, ease: ease.linear });
  tl.tween(allowOut, 1, { at: voice.end(2) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(gateL, 0, { at: voice.end(2) + 0.4, dur: 0.5, ease: ease.move });

  // line 3
  tl.tween(pipe, 1, { at: voice.on(3, 'On the other') - 0.05, dur: 1.4, ease: ease.draw });
  tl.tween(server, 1, { at: voice.on(3, 'provisions') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(join, 1, { at: voice.on(3, 'test browsers') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(packet, 1, { at: voice.on(3, 'route'), dur: 1.6, ease: ease.linear });

  // line 4
  tl.tween(prev, 1, { at: voice.on(4, 'creates a preview') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(trig, 1, { at: voice.on(4, 'triggered'), dur: 0.5, ease: ease.enter });
  tl.tween(runCard, 1, { at: voice.on(4, 'keeps'), dur: 0.6, ease: ease.move });
  tl.tween(prov, 1, { at: voice.on(4, 'provenance') - 0.1, dur: 0.5, ease: ease.enter });

  // line 5
  tl.tween(live, 1, { at: voice.on(5, 'Leave'), dur: 0.4, ease: ease.enter });
  tl.tween(keepL, 1, { at: voice.on(5, 'running'), dur: 0.4, ease: ease.enter });
  tl.tween(stop, 1, { at: voice.on(5, 'Stopping'), dur: 0.7, ease: ease.move });
  tl.tween(lostL, 1, { at: voice.on(5, 'disconnects'), dur: 0.4, ease: ease.enter });

  // line 6
  tl.tween(heal, 1, { at: voice.at(6) - 0.2, dur: 0.8, ease: ease.move });
  for (const c of [lostL, keepL]) tl.tween(c, 0, { at: voice.at(6) - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(finish, 1, { at: voice.on(6, 'finishes'), dur: 0.5, ease: ease.linear });
  tl.tween(post, 1, { at: voice.on(6, 'results post'), dur: 1.1, ease: ease.move });
  tl.tween(lock, 1, { at: voice.on(6, 'never left') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(staysL, 1, { at: voice.on(6, 'the app never'), dur: 0.4, ease: ease.enter });

  // line 7
  tl.tween(cardsOut, 1, { at: voice.at(7) - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(staysL, 0, { at: voice.at(7) - 0.5, dur: 0.4, ease: ease.move });
  tl.tween(ring, 1, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ciRing, 1, { at: voice.on(7, 'per CI') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(ciL, 1, { at: voice.on(7, 'per CI'), dur: 0.4, ease: ease.enter });
  tl.tween(noDeploy, 1, { at: voice.on(7, 'no public'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, prMini, none, noAddr, runner, wall, bump, reachL, brings, term, cmd, ciFlag, key, client, gate, gateL,
    allow, reject, allowOut, pipe, server, join, packet, prev, trig, runCard, prov, live, keepL, stop, lostL, heal,
    finish, post, lock, staysL, cardsOut, ring, ciRing, ciL, noDeploy,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const v = scene;
  const life = s.get(v.life);
  const runnerU = s.get(v.runner);
  const wallU = s.get(v.wall);
  const stop = s.get(v.stop);
  const heal = s.get(v.heal);
  const cut = stop * (1 - heal);
  const pipeU = s.get(v.pipe);
  const joinU = s.get(v.join);
  const gateU = s.get(v.gate);
  const termU = s.get(v.term) * (1 - 0.999 * cut);
  const live = s.get(v.live);
  const cardsOut = s.get(v.cardsOut);

  // PR card frame
  const m = smooth(s.get(v.prMini));
  const pr = {
    x: lerp(PR_BIG.x, PR_MINI.x, m),
    y: lerp(PR_BIG.y, PR_MINI.y, m),
    w: lerp(PR_BIG.w, PR_MINI.w, m),
    h: lerp(PR_BIG.h, PR_MINI.h, m),
  };
  const post = s.get(v.post);

  // browsers: bump against the wall in line 0, then sit; joined to the server in line 3
  const bump = s.get(v.bump);
  const bumpX = (i: number) => {
    const u = clamp01(bump * 1.3 - i * 0.15);
    if (u <= 0 || u >= 1) return 0;
    // in toward the wall, a knock, and back
    return u < 0.45 ? -(WALL_X + 40 - BROWSERS[i].x) * smooth(u / 0.45) * -1 : -(WALL_X + 40 - BROWSERS[i].x) * (1 - smooth((u - 0.45) / 0.55)) * -1;
  };

  // the packet in line 3: browser → server → pipe → gate → app
  const pk = s.get(v.packet);
  const pkPts: [number, number][] = [
    [BROWSERS[1].x, BROWSERS[1].y],
    [SERVER.x + SERVER.w / 2, PIPE_Y],
    [WALL_X, PIPE_Y],
    [APP.x + 60, APP.y],
  ];
  const pkSeg = Math.min(2, Math.floor(pk * 3));
  const pkF = pk * 3 - pkSeg;
  const pkX = lerp(pkPts[pkSeg][0], pkPts[pkSeg + 1][0], smooth(pkF));
  const pkY = lerp(pkPts[pkSeg][1], pkPts[pkSeg + 1][1], smooth(pkF));

  // the reject packet in line 2
  const rej = s.get(v.reject);

  const allowN = s.get(v.allow);
  const allowO = 1 - s.get(v.allowOut);

  const flow = (life * 90) % 40;
  const pipeX0 = WALL_X + 18;
  const pipeX1 = SERVER.x;
  const pipeMid = (pipeX0 + pipeX1) / 2;
  const gap = 40 * cut;

  return (
    <g>
      <Dust life={life} />

      {/* the rings, top middle, in line 7 */}
      {s.get(v.ring) > 0.004 && (
        <g opacity={s.get(v.ring)} transform={`translate(${RING_AT.x},${RING_AT.y}) scale(${RING_AT.k}) translate(${-RC.x},${-RC.y})`}>
          <WeekRing cx={RC.x} cy={RC.y} r={R} band={BAND} labels={0} prodTick={0} stageTicks={[1, 1, 1, 1, 1]} life={life} />
          <path d={arcPath(RC.x, RC.y, R + 40, ringAngle(4, 21), ringAngle(7, 21))} fill="none" stroke={K.stageHi} strokeWidth={22} strokeLinecap="round" />
          <circle cx={RC.x} cy={RC.y} r={R - BAND - 40} fill="none" stroke={K.prevHi} strokeWidth={26} />
          {s.get(v.ciRing) > 0.004 && (
            <g>
              <circle cx={RC.x} cy={RC.y} r={R - BAND - 86} fill={K.ci} opacity={0.18 * s.get(v.ciRing)} />
              <path d={arcPath(RC.x, RC.y, R - BAND - 86, -90, -90 + 359.9 * s.get(v.ciRing))} fill="none" stroke={K.ciHi} strokeWidth={28} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}
      <T x={RING_AT.x + 118} y={RING_AT.y - 52} size={22} color={K.stageHi} o={s.get(v.ring)} weight={700}>
        staging
      </T>
      <T x={RING_AT.x + 118} y={RING_AT.y - 12} size={22} color={K.prevHi} o={s.get(v.ring)} weight={700}>
        per pull request
      </T>
      <T x={RING_AT.x + 118} y={RING_AT.y + 38} size={30} color={K.ciHi} o={s.get(v.ciL)} weight={800}>
        per CI job
      </T>
      {s.get(v.ring) > 0.004 && (
        <g opacity={s.get(v.ring)}>
          <line x1={RING_AT.x + 108} y1={RING_AT.y - 59} x2={RING_AT.x + 70} y2={RING_AT.y - 59} stroke={K.stageHi} strokeWidth={2} />
          <line x1={RING_AT.x + 108} y1={RING_AT.y - 19} x2={RING_AT.x + 40} y2={RING_AT.y - 19} stroke={K.prevHi} strokeWidth={2} />
          {s.get(v.ciL) > 0.004 && <line x1={RING_AT.x + 108} y1={RING_AT.y + 28} x2={RING_AT.x + 18} y2={RING_AT.y + 6} stroke={K.ciHi} strokeWidth={2} opacity={s.get(v.ciL)} />}
        </g>
      )}

      {/* the runner */}
      {runnerU > 0.004 && (
        <g opacity={clamp01(runnerU * 1.5)} transform={`translate(0,${(1 - smooth(runnerU)) * 160})`}>
          <rect x={RUN.x - 16} y={RUN.y - 16} width={RUN.w + 32} height={RUN.h + 32} rx={34} fill={K.ci} opacity={0.05 + 0.1 * wallU} />
          <rect x={RUN.x} y={RUN.y} width={RUN.w} height={RUN.h} rx={24} fill="#0d1628" stroke={K.ci} strokeWidth={3 + 5 * wallU} />
          {wallU > 0 && <rect x={RUN.x + 9} y={RUN.y + 9} width={RUN.w - 18} height={RUN.h - 18} rx={18} fill="none" stroke={K.ciHi} strokeOpacity={0.35 * wallU} strokeWidth={2} />}
          <EnvTag x={RUN.x + 24} y={RUN.y} env="ci" size={22} />
          {/* the app */}
          <PageTile x={APP.x} y={APP.y} s={1.5} lit={0.7} kind={0} tint="#d9fbfb" />
          <T x={APP.x} y={APP.y + 96} size={24} color={K.white} anchor="middle" mono weight={700}>
            localhost:3000
          </T>
          {s.get(v.lock) > 0.004 && (
            <g transform={`translate(${RUN.x + RUN.w - 40},${RUN.y + 36}) scale(${popS(s.get(v.lock)) * 1.4})`} opacity={clamp01(s.get(v.lock) * 2)}>
              <rect x={-13} y={-6} width={26} height={22} rx={4} fill={K.ciHi} />
              <path d="M-8,-6 v-6 a8,8 0 0 1 16,0 v6" fill="none" stroke={K.ciHi} strokeWidth={3.5} />
            </g>
          )}
        </g>
      )}
      {/* the tunnel client, unpacked in the runner */}
      {s.get(v.client) > 0.004 && (
        <g opacity={clamp01(s.get(v.client) * 2)} transform={`translate(${CLIENT.x + CLIENT.w / 2},${CLIENT.y + CLIENT.h / 2}) scale(${popS(s.get(v.client))}) translate(${-CLIENT.x - CLIENT.w / 2},${-CLIENT.y - CLIENT.h / 2})`}>
          <rect x={CLIENT.x} y={CLIENT.y} width={CLIENT.w} height={CLIENT.h} rx={14} fill="#122138" stroke={K.ciHi} strokeWidth={2} />
          <path d={`M${CLIENT.x + CLIENT.w / 2 - 18},${CLIENT.y + 28} l18,-12 l18,12 v22 l-18,12 l-18,-12 z`} fill="none" stroke={K.ciHi} strokeWidth={2.5} />
          <T x={CLIENT.x + CLIENT.w / 2} y={CLIENT.y + 82} size={22} color={K.white} anchor="middle" weight={700}>
            tunnel client
          </T>
        </g>
      )}
      {/* the terminal */}
      {termU > 0.004 && (
        <g opacity={termU} transform={`translate(${TERM.x + TERM.w / 2},${TERM.y + TERM.h / 2}) scale(${lerp(0.6, 1, smooth(s.get(v.term))) * (1 - 0.4 * cut)}) translate(${-TERM.x - TERM.w / 2},${-TERM.y - TERM.h / 2})`}>
          <Terminal x={TERM.x} y={TERM.y} w={TERM.w} h={TERM.h} live={live * (0.6 + 0.4 * Math.sin(life * 5))}>
            <text x={TERM.x + 18} y={TERM.y + 66} fontSize={24} fontFamily={MONO} fontWeight={700} fill={K.white}>
              <tspan fill={K.ok}>$ </tspan>
              {typed('replayqa proxy ', clamp01(s.get(v.cmd) * 1.25))}
              {s.get(v.cmd) > 0.8 && <tspan fill={s.get(v.ciFlag) > 0.5 ? K.ciHi : K.white}>{typed('--ci', seg(s.get(v.cmd), 0.8, 1))}</tspan>}
            </text>
            {s.get(v.ciFlag) > 0.004 && <rect x={TERM.x + 266} y={TERM.y + 40} width={70} height={36} rx={8} fill={K.ci} opacity={0.3 * s.get(v.ciFlag)} />}
            <T x={TERM.x + 18} y={TERM.y + 106} size={22} color={K.ciHi} o={s.get(v.ciFlag) * (1 - live)} weight={600}>
              --ci = a workflow-owned connection
            </T>
            {live > 0.004 && (
              <g opacity={live}>
                <circle cx={TERM.x + 28} cy={TERM.y + 99} r={7} fill={K.ok} opacity={0.6 + 0.4 * Math.sin(life * 6)} />
                <T x={TERM.x + 44} y={TERM.y + 106} size={22} color={K.ok} weight={700}>
                  connected
                </T>
                <T x={TERM.x + 200} y={TERM.y + 106} size={22} color={K.white} o={s.get(v.keepL)} weight={700}>
                  keep it running
                </T>
              </g>
            )}
          </Terminal>
        </g>
      )}
      {/* your login, flying in */}
      {s.get(v.key) > 0.004 && s.get(v.key) < 1 && (
        <g transform={`translate(${lerp(RUN.x + 120, TERM.x + 60, smooth(s.get(v.key)))},${lerp(60, TERM.y + 60, smooth(s.get(v.key)))})`} opacity={1 - seg(s.get(v.key), 0.8, 1)}>
          <circle cx={-10} cy={0} r={11} fill="none" stroke={K.stageHi} strokeWidth={4} />
          <path d="M1,0 h24 M17,0 v8 M23,0 v6" stroke={K.stageHi} strokeWidth={4} strokeLinecap="round" />
          <T x={40} y={8} size={22} color={K.stageHi} weight={700}>
            your login
          </T>
        </g>
      )}

      {/* the gate on the runner wall */}
      {gateU > 0.004 && (
        <g opacity={clamp01(gateU * 2)} transform={`translate(${WALL_X},${PIPE_Y}) scale(${popS(gateU)})`}>
          <rect x={-22} y={-42} width={44} height={84} rx={10} fill="#10203a" stroke={K.ciHi} strokeWidth={3} />
          {[-24, -8, 8, 24].map((y) => (
            <line key={y} x1={-12} y1={y} x2={12} y2={y} stroke={K.ciHi} strokeWidth={3} strokeLinecap="round" />
          ))}
        </g>
      )}
      {s.get(v.gateL) > 0.004 && (
        <g opacity={s.get(v.gateL)}>
          <T x={WALL_X + 34} y={PIPE_Y - 54} size={26} color={K.ciHi} weight={800}>
            forward proxy
          </T>
          <T x={WALL_X + 34} y={PIPE_Y - 24} size={22} color={K.white} weight={600}>
            a gate for outgoing requests
          </T>
        </g>
      )}
      {allowN > 0.004 && allowO > 0.004 && (
        <g opacity={allowO}>
          {ALLOW.map((h, i) => {
            const o = clamp01(allowN - i);
            if (o <= 0) return null;
            return (
              <g key={h} opacity={o}>
                <Tick x={ALLOW_X + 8} y={ALLOW_Y(i) - 7} s={0.8} />
                <T x={ALLOW_X + 28} y={ALLOW_Y(i)} size={22} color={K.white} mono weight={600}>
                  {(i > 0 ? '' : '') + h}
                </T>
                {i === 0 && (
                  <T x={ALLOW_X + 230} y={ALLOW_Y(i)} size={20} color={K.muted}>
                    the app itself
                  </T>
                )}
              </g>
            );
          })}
          <path d={`M${ALLOW_X + 322},${ALLOW_Y(1) - 18} h8 v${ALLOW_Y(2) - ALLOW_Y(1) + 26} h-8`} fill="none" stroke={K.muted} strokeWidth={2} opacity={clamp01(allowN - 1)} />
          <T x={ALLOW_X + 342} y={ALLOW_Y(1) + 26} size={22} color={K.ciHi} mono o={clamp01(allowN - 1)} weight={700}>
            --allow
          </T>
          {/* a host that is not listed bounces off */}
          {rej > 0.004 && rej < 1 && (
            (() => {
              const hit = 0.5;
              const x = rej < hit ? lerp(WALL_X + 240, WALL_X + 30, smooth(rej / hit)) : lerp(WALL_X + 30, WALL_X + 150, smooth((rej - hit) / (1 - hit)));
              const y = rej < hit ? PIPE_Y : PIPE_Y - 60 * Math.sin(((rej - hit) / (1 - hit)) * Math.PI);
              return (
                <g opacity={1 - seg(rej, 0.8, 1)}>
                  <rect x={x - 10} y={y - 10} width={20} height={20} rx={5} fill={K.bugHi} />
                  {rej >= hit && <Cross x={WALL_X + 28} y={PIPE_Y} s={1.2} />}
                  <T x={x + 18} y={y - 16} size={20} color={K.bugHi} weight={700}>
                    other host
                  </T>
                </g>
              );
            })()
          )}
        </g>
      )}

      {/* the tunnel */}
      {pipeU > 0.004 && (
        <g>
          {(() => {
            const x1 = lerp(pipeX0, pipeX1, smooth(pipeU));
            const left = Math.min(x1, pipeMid - gap);
            return (
              <g>
                <line x1={pipeX0} y1={PIPE_Y} x2={left} y2={PIPE_Y} stroke={K.ci} strokeOpacity={0.35} strokeWidth={26} strokeLinecap="round" />
                <line x1={pipeX0} y1={PIPE_Y} x2={left} y2={PIPE_Y} stroke={K.ciHi} strokeWidth={6} strokeLinecap="round" strokeDasharray="14 26" strokeDashoffset={-flow} />
                {x1 > pipeMid + gap && (
                  <g>
                    <line x1={pipeMid + gap} y1={PIPE_Y} x2={x1} y2={PIPE_Y} stroke={K.ci} strokeOpacity={0.35} strokeWidth={26} strokeLinecap="round" />
                    <line x1={pipeMid + gap} y1={PIPE_Y} x2={x1} y2={PIPE_Y} stroke={K.ciHi} strokeWidth={6} strokeLinecap="round" strokeDasharray="14 26" strokeDashoffset={-flow} />
                  </g>
                )}
                {cut > 0.05 && [0, 1, 2, 3].map((k) => <circle key={k} cx={pipeMid + (k - 1.5) * 18 * cut} cy={PIPE_Y + Math.sin(life * 9 + k) * 12} r={3} fill={K.stageHi} opacity={cut} />)}
              </g>
            );
          })()}
          <T x={(pipeX0 + pipeX1) / 2} y={PIPE_Y - 30} size={22} color={K.ciHi} anchor="middle" o={seg(pipeU, 0.5, 1) * (1 - cardsOut) * (1 - Math.max(s.get(v.lostL), cut))} weight={700}>
            authenticated tunnel
          </T>
        </g>
      )}
      {s.get(v.server) > 0.004 && (
        <g opacity={clamp01(s.get(v.server) * 2)} transform={`translate(${SERVER.x + SERVER.w / 2},${PIPE_Y}) scale(${popS(s.get(v.server))}) translate(${-SERVER.x - SERVER.w / 2},${-PIPE_Y})`}>
          <rect x={SERVER.x} y={SERVER.y} width={SERVER.w} height={SERVER.h} rx={14} fill="#0f1a2c" stroke="#c3cee0" strokeWidth={2.5} />
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <rect x={SERVER.x + 16} y={SERVER.y + 14 + k * 22} width={SERVER.w - 32} height={14} rx={4} fill="#ffffff" opacity={0.08} />
              <circle cx={SERVER.x + SERVER.w - 26} cy={SERVER.y + 21 + k * 22} r={3.5} fill={K.ok} opacity={0.5 + 0.5 * Math.sin(life * 4 + k)} />
            </g>
          ))}
          <T x={SERVER.x + SERVER.w / 2} y={SERVER.y + SERVER.h + 30} size={22} color={K.white} anchor="middle" weight={700}>
            tunnel server
          </T>
        </g>
      )}
      {/* QA browsers */}
      {runnerU > 0.3 &&
        BROWSERS.map((b, i) => {
          const x = b.x + bumpX(i);
          const lost = cut > 0.5;
          return (
            <g key={i}>
              {joinU > 0.004 && <line x1={SERVER.x + SERVER.w} y1={PIPE_Y} x2={x - 16} y2={b.y} stroke="#c3cee0" strokeOpacity={0.5 * joinU} strokeWidth={2.5} strokeDasharray={lost ? '4 8' : undefined} />}
              <QADot x={x} y={b.y} r={13} life={life + i} cursor={false} o={seg(runnerU, 0.3, 1)} />
              {cut > 0.004 && (
                <g opacity={cut} transform={`translate(${x + 30},${b.y - 22})`}>
                  <circle r={13} fill={K.bug} />
                  <path d="M-6,-1 l4,-4 M2,5 l4,-4 M-3,3 l6,-6" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" />
                </g>
              )}
            </g>
          );
        })}
      <T x={BROWSERS[0].x} y={BROWSERS[2].y + 52} size={22} color={K.qaHi} anchor="middle" o={seg(runnerU, 0.5, 1)} weight={700}>
        QA browsers
      </T>
      <T x={BROWSERS[0].x} y={BROWSERS[2].y + 84} size={24} color={K.bugHi} anchor="middle" o={s.get(v.lostL)} weight={800}>
        app lost
      </T>
      {s.get(v.lostL) > 0.004 && (
        <g>
          <T x={pipeMid} y={PIPE_Y - 68} size={24} color={K.bugHi} anchor="middle" o={s.get(v.lostL)} weight={800}>
            stopped: browsers
          </T>
          <T x={pipeMid} y={PIPE_Y - 38} size={24} color={K.bugHi} anchor="middle" o={s.get(v.lostL)} weight={800}>
            lose the app
          </T>
        </g>
      )}
      {/* only the runner can reach it */}
      <T x={WALL_X + 40} y={PIPE_Y + 112} size={24} color={K.white} o={s.get(v.reachL)} weight={700}>
        only the runner
      </T>
      <T x={WALL_X + 40} y={PIPE_Y + 142} size={24} color={K.white} o={s.get(v.reachL)} weight={700}>
        can reach it
      </T>
      {/* the runner brings the app to QA */}
      {s.get(v.brings) > 0.004 && (
        <g opacity={clamp01(s.get(v.brings) * 2)}>
          <path d={`M${WALL_X + 20},${PIPE_Y} L${lerp(WALL_X + 20, BROWSERS[1].x - 50, smooth(s.get(v.brings)))},${PIPE_Y}`} stroke={K.white} strokeWidth={4} strokeDasharray="10 8" />
          <path d={`M${lerp(WALL_X + 20, BROWSERS[1].x - 50, smooth(s.get(v.brings)))},${PIPE_Y} l-16,-10 v20 z`} fill={K.white} />
        </g>
      )}
      {/* the request packet */}
      {pk > 0.004 && pk < 1 && (
        <g>
          <Glow x={pkX} y={pkY} r={30} color={K.qaHi} />
          <rect x={pkX - 11} y={pkY - 11} width={22} height={22} rx={6} fill={K.qaHi} />
        </g>
      )}

      {/* the preview environment and the run */}
      {s.get(v.prev) > 0.004 && (
        <g opacity={clamp01(s.get(v.prev) * 2) * (1 - cardsOut)} transform={`translate(0,${(1 - smooth(s.get(v.prev))) * -30})`}>
          <rect x={PREV.x} y={PREV.y} width={PREV.w} height={PREV.h} rx={16} fill="#151030" stroke={K.prev} strokeWidth={2.5} />
          <EnvTag x={PREV.x + 18} y={PREV.y + 34} env="prev" size={22} />
          <T x={PREV.x + 18} y={PREV.y + 92} size={21} color={K.white} o={s.get(v.trig)} weight={700}>
            trigger: GitHub Actions
          </T>
        </g>
      )}
      {s.get(v.runCard) > 0.004 && (
        <g opacity={clamp01(s.get(v.runCard) * 2) * (1 - cardsOut)} transform={`translate(0,${(1 - smooth(s.get(v.runCard))) * 30})`}>
          <rect x={RUNCARD.x} y={RUNCARD.y} width={RUNCARD.w} height={RUNCARD.h} rx={16} fill={K.card} stroke="#4a5670" strokeWidth={2} />
          <T x={RUNCARD.x + 20} y={RUNCARD.y + 40} size={22} color={K.white} weight={700}>
            run source: GitHub Actions
          </T>
          {s.get(v.finish) > 0.004 && (
            <g opacity={s.get(v.finish)}>
              <Tick x={RUNCARD.x + RUNCARD.w - 30} y={RUNCARD.y + 33} s={1} />
            </g>
          )}
          <rect x={RUNCARD.x + 20} y={RUNCARD.y + 58} width={112} height={36} rx={9} fill={K.prev} />
          <T x={RUNCARD.x + 76} y={RUNCARD.y + 83} size={22} color={K.white} anchor="middle" weight={800}>
            PR #128
          </T>
          <T x={RUNCARD.x + 146} y={RUNCARD.y + 83} size={20} color={K.white} o={s.get(v.prov)} weight={600}>
            provenance: which PR it is for
          </T>
        </g>
      )}

      {/* the pull request card */}
      <g>
        <rect x={pr.x} y={pr.y} width={pr.w} height={pr.h} rx={18} fill="#111827" stroke="#3b475f" strokeWidth={2} />
        <T x={pr.x + 24} y={pr.y + lerp(62, 44, m)} size={lerp(40, 30, m)} color={K.white} weight={800}>
          PR #128
        </T>
        <T x={pr.x + pr.w - 18} y={pr.y + lerp(62, 40, m)} size={20} color={K.muted} anchor="end">
          an example
        </T>
        <text x={pr.x + 24} y={pr.y + lerp(130, 88, m)} fontSize={lerp(26, 22, m)} fontFamily={UI} fontWeight={600} fill={K.muted} opacity={1 - seg(post, 0, 0.4)}>
          preview:{' '}
          <tspan fill={K.white} fontFamily={MONO} fontWeight={700}>
            none
          </tspan>
        </text>
        {s.get(v.none) > 0.004 && (
          <line
            x1={pr.x + lerp(144, 114, m)}
            y1={pr.y + lerp(121, 81, m)}
            x2={pr.x + lerp(144, 114, m) + lerp(80, 66, m) * s.get(v.none)}
            y2={pr.y + lerp(121, 81, m)}
            stroke={K.bugHi}
            strokeWidth={4}
            opacity={1 - seg(post, 0, 0.4)}
          />
        )}
        <T x={pr.x + 24} y={pr.y + lerp(176, 124, m)} size={lerp(28, 22, m)} color={K.bugHi} o={s.get(v.noAddr) * (1 - seg(post, 0, 0.4))} weight={800}>
          no public address
        </T>
        {/* results, posted back */}
        {post > 0.004 && (
          <g opacity={seg(post, 0.5, 1)}>
            <circle cx={pr.x + 38} cy={pr.y + 86} r={13} fill={K.qa} />
            <path d={`M${pr.x + 33},${pr.y + 80} l11,6 l-11,6 z`} fill="#ffffff" />
            <T x={pr.x + 60} y={pr.y + 94} size={22} color={K.white} weight={700}>
              Replay QA: check
            </T>
            <rect x={pr.x + 24} y={pr.y + 110} width={pr.w - 48} height={30} rx={8} fill="#0d1422" stroke="#3b475f" />
            <T x={pr.x + 38} y={pr.y + 132} size={20} color={K.muted} weight={600}>
              comment: results
            </T>
          </g>
        )}
      </g>
      {/* the results flying back from the run card */}
      {post > 0.004 && post < 0.9 && (
        <g transform={`translate(${lerp(RUNCARD.x + 200, pr.x + 150, smooth(post / 0.9))},${lerp(RUNCARD.y, pr.y + 110, smooth(post / 0.9))})`}>
          <rect x={-40} y={-16} width={80} height={32} rx={8} fill="#0d1422" stroke={K.qaHi} strokeWidth={2} />
          <circle cx={-22} cy={0} r={8} fill={K.qa} />
          <rect x={-8} y={-4} width={36} height={8} rx={3} fill="#ffffff" opacity={0.5} />
        </g>
      )}
      <T x={RUN.x + RUN.w / 2} y={RUN.y + RUN.h + 50} size={26} color={K.ciHi} anchor="middle" o={s.get(v.staysL)} weight={800}>
        app stays in the runner
      </T>
      <T x={724} y={104} size={32} color={K.white} anchor="middle" o={s.get(v.noDeploy)} weight={800}>
        no public
      </T>
      <T x={724} y={144} size={32} color={K.white} anchor="middle" o={s.get(v.noDeploy)} weight={800}>
        deployment
      </T>
    </g>
  );
}

export const vizScene = () => scene;
