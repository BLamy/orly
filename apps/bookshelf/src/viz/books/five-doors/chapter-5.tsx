// Five Doors, chapter 5: the tightest loop. Deployment is crossed out, a laptop holds the example app, a paused local
// project waits, the proxy connects, a Local environment takes the production journeys, a fix is rerun and held,
// then the five loops are drawn as nested rings and open into five doors to the same app.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BugCard,
  Dust,
  EnvTag,
  Glow,
  JOURNEY_REL,
  Journey,
  K,
  Laptop,
  MONO,
  PageTile,
  QADot,
  RecStrip,
  T,
  Terminal,
  UI,
  along,
  arcPath,
  clamp01,
  lerp,
  polar,
  popS,
  seg,
  smooth,
  stag,
  typed,
  tw,
  vertexU,
} from './cast';
import type { StepState } from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;

// ------------------------------------------------------------------ geometry

// the laptop's screen
const SCR = { x: 80, y: 136, w: 560, h: 320 };
const BAR_H = 36;
// the example app's five pages on the screen, and the journey through them
const APP_PTS: [number, number][] = JOURNEY_REL.map(([x, y]) => [SCR.x + 78 + x * 0.52, SCR.y + 222 + y * 0.8]);
const APP_PTS_UP: [number, number][] = APP_PTS.map(([x, y]) => [x, y - 72]);
// the terminal at the bottom of the screen
const TERM = { x: SCR.x + 16, y: SCR.y + 186, w: SCR.w - 32, h: 126 };
const CMD = '$ replayqa proxy --project proj_123 \\';
const CMD2 = '--target-url http://localhost:3000';
// the editor that opens over the app
const ED = { x: SCR.x + 40, y: SCR.y + 52, w: 480, h: 140 };

// the right column
const COL_X = 760;
const COL_W = 460;
const PROJ = { x: COL_X, y: 200, w: COL_W, h: 200 };
const PRODC = { x: COL_X, y: 176, w: COL_W, h: 120 };
const LOCC = { x: COL_X, y: 330, w: COL_W, h: 120 };
const BUG = { x: COL_X, y: 150, w: COL_W, h: 150 };
const PIPE_X0 = SCR.x + SCR.w + 16;

// the opening pipeline
const PIPE_BOXES = ['your code', 'build', 'deploy', 'QA'];
const PB_W = 180;
const PB_H = 56;
const PB_Y = 84;
const PB_X = (i: number) => 175 + i * 250;

// the rings
const RCX = 380;
const RCY = 320;
// each ring is labelled with its door's name (which later moves under the door) and, where there is one, its wait
const RINGS = [
  { r: 236, c: K.prod, hi: K.prodHi, name: 'production', detail: 'weekly: up to a week' },
  { r: 192, c: K.stage, hi: K.stageHi, name: 'staging', detail: 'weekday nights: up to 3 days' },
  { r: 148, c: K.prev, hi: K.prevHi, name: 'pull request', detail: '' },
  { r: 104, c: K.ci, hi: K.ciHi, name: 'CI job', detail: '' },
  { r: 60, c: K.local, hi: K.localHi, name: 'laptop', detail: 'at each rerun' },
];
const RING_A = [-58, -33, -8, 17, 42];
const LABEL_X = 680;
const LABEL_Y = [112, 196, 280, 356, 432];

// the doors
const DOOR_X = [200, 420, 640, 860, 1080];
const DOOR_Y = 200;
const DOOR_W = 116;
const DOOR_H = 160;
const APPBOX = { x: 500, y: 384, w: 280, h: 100 };

// ------------------------------------------------------------------ timeline

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const pipeIn = ch('pipeline');
  const strike = ch('strike');
  const noDep = ch('no deployment');
  const bypass = ch('bypass');
  const pipeOut = ch('pipeline out');
  const laptop = ch('laptop');
  const fixL = ch('fix label');
  const bug = ch('bug card');
  // line 1
  const proj = ch('project card');
  const paused = ch('paused');
  const waiting = ch('waiting');
  const note = ch('paused note');
  // line 2
  const term = ch('terminal');
  const cmd = ch('command');
  const pipe = ch('pipe');
  const connected = ch('connected');
  const qaLight = ch('qa light');
  // line 3
  const toLocal = ch('to local');
  const prodCard = ch('production card');
  const copy = ch('copy journey');
  const sameJ = ch('same journeys');
  const run1 = ch('first run');
  // line 4
  const editor = ch('editor');
  const fixLine = ch('fix line');
  const keep = ch('keep running');
  const rerun = ch('rerun');
  const pass5 = ch('step 5 passes');
  const play = ch('recording plays');
  const heldL = ch('held label');
  const stamp = ch('fixed stamp');
  // line 5
  const out = ch('to rings');
  const rings = RINGS.map((_, i) => ch('ring ' + i));
  const rlabels = RINGS.map((_, i) => ch('ring label ' + i));
  const flash = ch('rerun flash');
  // line 6
  const doors = ch('doors');
  const paths = ch('door paths');
  const strips = ch('door strips');
  const into = ch('into app');
  const prodGlow = ch('production glows');
  const arrow = ch('tighten arrow');
  const localGlow = ch('laptop glows');

  // ---- line 0
  tl.tween(pipeIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(0, 'deployment') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(noDep, 1, { at: voice.on(0, 'deployment') + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bypass, 1, { at: voice.on(0, 'entirely'), dur: 0.7, ease: ease.draw });
  tl.tween(pipeOut, 1, { at: voice.on(0, 'test') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(laptop, 1, { at: voice.on(0, 'test'), dur: 1.0, ease: ease.move });
  tl.tween(bug, 1, { at: voice.on(0, 'fix') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(fixL, 1, { at: voice.on(0, 'fix'), dur: 0.4, ease: ease.enter });

  // ---- line 1
  tl.tween(bug, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(fixL, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(proj, 1, { at: voice.on(1, 'project') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(paused, 1, { at: voice.on(1, 'paused') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(note, 1, { at: voice.on(1, 'paused') + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(waiting, 1, { at: voice.on(1, 'awaiting'), dur: 0.4, ease: ease.enter });

  // ---- line 2
  tl.tween(term, 1, { at: voice.on(2, 'Run') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cmd, 1, { at: voice.on(2, 'proxy'), dur: 1.8, ease: ease.linear });
  tl.tween(pipe, 1, { at: voice.on(2, 'connects') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(waiting, 0, { at: voice.on(2, 'connects'), dur: 0.4, ease: ease.move });
  tl.tween(note, 0, { at: voice.on(2, 'connects'), dur: 0.4, ease: ease.move });
  tl.tween(connected, 1, { at: voice.on(2, 'project sees') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(paused, 0, { at: voice.on(2, 'project sees'), dur: 0.5, ease: ease.move });
  tl.tween(qaLight, 1, { at: voice.on(2, 'QA can start') - 0.05, dur: 0.5, ease: ease.pop });

  // ---- line 3
  tl.tween(qaLight, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(toLocal, 1, { at: voice.on(3, 'local environment') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(prodCard, 1, { at: voice.on(3, 'local environment') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(copy, 1, { at: voice.on(3, 'journeys'), dur: 1.4, ease: ease.move });
  tl.tween(sameJ, 1, { at: voice.on(3, 'journeys') + 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(run1, 1, { at: voice.on(3, 'now run'), dur: 2.0, ease: ease.linear });

  // ---- line 4
  tl.tween(prodCard, 0, { at: voice.at(4) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(sameJ, 0, { at: voice.at(4) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(bug, 1, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(editor, 1, { at: voice.on(4, 'Fix') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fixLine, 1, { at: voice.on(4, 'bug'), dur: 0.5, ease: ease.enter });
  tl.tween(keep, 1, { at: voice.on(4, 'keep'), dur: 1.2, ease: ease.linear });
  tl.tween(editor, 0, { at: voice.on(4, 'rerun') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(rerun, 1, { at: voice.on(4, 'rerun'), dur: 1.7, ease: ease.linear });
  tl.tween(pass5, 1, { at: voice.on(4, 'rerun') + 1.6, dur: 0.4, ease: ease.enter });
  tl.tween(play, 1, { at: voice.on(4, 'recording') - 0.1, dur: 1.3, ease: ease.linear });
  tl.tween(heldL, 1, { at: voice.on(4, 'recording'), dur: 0.4, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(4, 'held') - 0.4, dur: 0.5, ease: ease.linear });

  // ---- line 5
  tl.tween(out, 1, { at: voice.at(5) - 0.4, dur: 1.4, ease: ease.move });
  const ringAt = [
    voice.on(5, 'weekly'),
    voice.on(5, 'weekday'),
    voice.on(5, 'per pull'),
    voice.on(5, 'per CI'),
    voice.on(5, 'now on your laptop'),
  ];
  const labelAt = [
    voice.on(5, 'weekly'),
    voice.on(5, 'weekday'),
    voice.on(5, 'per pull'),
    voice.on(5, 'per CI'),
    voice.on(5, 'laptop'),
  ];
  RINGS.forEach((_, i) => {
    tl.tween(rings[i], 1, { at: ringAt[i] - 0.05, dur: 1.0, ease: ease.draw });
    tl.tween(rlabels[i], 1, { at: labelAt[i], dur: 0.4, ease: ease.enter });
  });
  tl.tween(flash, 1, { at: voice.on(5, 'rerun') - 0.1, dur: 0.9, ease: ease.linear });

  // ---- line 6
  tl.tween(doors, 1, { at: voice.at(6) - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(paths, 1, { at: voice.on(6, 'journeys') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(strips, 1, { at: voice.on(6, 'evidence') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(into, 1, { at: voice.on(6, 'into') - 0.2, dur: 0.9, ease: ease.draw });
  tl.tween(prodGlow, 1, { at: voice.on(6, 'Start') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(arrow, 1, { at: voice.on(6, 'tighten') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(localGlow, 1, { at: voice.on(6, 'tighten') + 1.1, dur: 0.5, ease: ease.enter });

  return {
    tl, life, pipeIn, strike, noDep, bypass, pipeOut, laptop, fixL, bug, proj, paused, waiting, note, term, cmd, pipe,
    connected, qaLight, toLocal, prodCard, copy, sameJ, run1, editor, fixLine, keep, rerun, pass5, play, heldL, stamp,
    out, rings, rlabels, flash, doors, paths, strips, into, prodGlow, arrow, localGlow,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ pieces

type Box = { x: number; y: number; w: number; h: number };
const mixBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

/** The journey's step states for a dot at progress p (0..1); step 5 ends as a cross or a tick. */
function stepsFor(pts: [number, number][], p: number, last: 'cross' | 'tick', lastU: number): StepState[] {
  return pts.map((_, i) => {
    const reached = clamp01((p - vertexU(pts, i)) * 12 + (p >= 1 ? 1 : 0));
    if (i === pts.length - 1) return last === 'cross' ? { cross: lastU } : { tick: lastU };
    return { tick: reached };
  });
}

/** A door: arched frame in a colour, open dark inside. */
function Door({ x, y, c, hi, o, s, glow }: { x: number; y: number; c: string; hi: string; o: number; s: number; glow: number }) {
  if (o <= 0.004) return null;
  const w = DOOR_W;
  const h = DOOR_H;
  const x0 = -w / 2;
  const y0 = -h / 2;
  const arch = `M${x0},${y0 + h} L${x0},${y0 + w / 2} A${w / 2},${w / 2} 0 0 1 ${x0 + w},${y0 + w / 2} L${x0 + w},${y0 + h} Z`;
  return (
    <g opacity={Math.min(1, o)} transform={`translate(${x},${y}) scale(${s})`}>
      {glow > 0.004 && <Glow x={0} y={0} r={140} color={c} o={glow} />}
      <path d={arch} fill="#0b111e" stroke={glow > 0.5 ? hi : c} strokeWidth={8 + 3 * glow} strokeLinejoin="round" />
      <path d={arch} fill={c} opacity={0.08 + 0.1 * glow} />
      <line x1={x0 - 14} y1={y0 + h} x2={x0 + w + 14} y2={y0 + h} stroke={c} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const v = scene;
  const life = s.get(v.life);
  const out = s.get(v.out);
  const outK = smooth(out);

  // ---------- opening pipeline
  const pipeO = s.get(v.pipeIn) * (1 - s.get(v.pipeOut));
  const strike = s.get(v.strike);
  const pipeline = pipeO > 0.004 && (
    <g opacity={pipeO} transform={`translate(0,${-30 * s.get(v.pipeOut)})`}>
      {PIPE_BOXES.map((name, i) => {
        const x = PB_X(i);
        const crossed = i === 1 || i === 2;
        const dim = crossed ? 1 - 0.55 * seg(strike, (i - 1) * 0.4, (i - 1) * 0.4 + 0.5) : 1;
        const qa = i === 3;
        const o = stag(s.get(v.pipeIn), i, 4, 1);
        return (
          <g key={name} opacity={o * dim}>
            <rect x={x} y={PB_Y - PB_H / 2} width={PB_W} height={PB_H} rx={12} fill={K.card} stroke={qa ? K.qa : '#4a5670'} strokeWidth={2.5} />
            <T x={x + PB_W / 2} y={PB_Y + 9} size={24} color={qa ? K.qaHi : K.white} anchor="middle" weight={700}>
              {name}
            </T>
            {i < 3 && (
              <path d={`M${x + PB_W + 10},${PB_Y} l46,0 m-10,-8 l10,8 l-10,8`} fill="none" stroke="#6b7894" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            )}
          </g>
        );
      })}
      {strike > 0.004 && (
        <line x1={PB_X(1) - 20} y1={PB_Y} x2={lerp(PB_X(1) - 20, PB_X(2) + PB_W + 20, strike)} y2={PB_Y} stroke={K.bugHi} strokeWidth={4} strokeLinecap="round" opacity={0.9} />
      )}
      <T x={PB_X(1) + PB_W + 35} y={PB_Y + 76} size={28} color={K.bugHi} anchor="middle" o={s.get(v.noDep)} weight={800}>
        no deployment
      </T>
      {s.get(v.bypass) > 0.004 &&
        (() => {
          const d = `M${PB_X(0) + PB_W / 2},${PB_Y - PB_H / 2} C${PB_X(0) + 200},${PB_Y - 92} ${PB_X(3) - 20},${PB_Y - 92} ${PB_X(3) + PB_W / 2},${PB_Y - PB_H / 2}`;
          return (
            <path d={d} fill="none" stroke={K.localHi} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${s.get(v.bypass)} 2`} />
          );
        })()}
    </g>
  );

  // ---------- the laptop and its screen
  const lapU = s.get(v.laptop);
  const lapRise = (1 - smooth(lapU)) * 140;
  // in line 5 the laptop shrinks into the middle of the rings
  const lapK = lerp(1, 0.11, outK);
  const lapCx = SCR.x + SCR.w / 2;
  const lapCy = SCR.y + SCR.h / 2;
  const lapTx = lerp(lapCx, RCX, outK);
  const lapTy = lerp(lapCy, RCY + 4, outK) + lapRise;
  const detail = 1 - seg(out, 0, 0.4);
  const doorsU = s.get(v.doors);

  const termU = s.get(v.term);
  const cmdU = s.get(v.cmd);
  const connected = s.get(v.connected);
  const keep = s.get(v.keep);
  const appUp = smooth(termU);
  const pts = APP_PTS.map(([x, y], i) => [x, lerp(y, APP_PTS_UP[i][1], appUp)] as [number, number]);

  // the journey on the laptop: the first run fails at step 5, the rerun passes
  const run1 = s.get(v.run1);
  const rerun = s.get(v.rerun);
  const runP = rerun > 0 ? rerun : run1;
  const dotP = seg(runP, 0, 0.88);
  const lastHit = seg(runP, 0.88, 1);
  const steps = rerun > 0 ? stepsFor(pts, dotP, 'tick', lastHit) : stepsFor(pts, dotP, 'cross', lastHit);
  const jO = seg(run1, 0, 0.08);
  const [dx, dy] = along(pts, dotP);
  const dotO = jO * (runP > 0 && runP < 1 ? 1 : 0.0) + (runP >= 1 ? 0 : 0);
  const editorU = s.get(v.editor);

  const screen = (
    <g>
      {/* browser bar */}
      <rect x={SCR.x} y={SCR.y} width={SCR.w} height={BAR_H} rx={6} fill="#151d2e" />
      <rect x={SCR.x + 14} y={SCR.y + 7} width={210} height={BAR_H - 14} rx={11} fill="#0a101c" stroke="#33405a" />
      <T x={SCR.x + 28} y={SCR.y + 25} size={20} color={K.white} weight={700} mono>
        localhost:3000
      </T>
      {/* the app's pages */}
      {pts.map(([x, y], i) => (
        <PageTile key={i} x={x} y={y - 2} s={0.5} kind={i} lit={i === 4 ? 0.6 : 0.25} tint={i === 4 && rerun < 0.95 ? K.bugHi : '#ffffff'} o={1} />
      ))}
      {/* the journey run on the laptop */}
      <Journey pts={pts} draw={seg(run1, 0, 0.1)} o={jO} steps={steps} width={5} r={12} numbers={false} />
      <QADot x={dx} y={dy} o={dotO} r={10} life={life} cursor={false} />
      {/* "step 5 passes" */}
      <T x={SCR.x + SCR.w - 14} y={pts[4][1] + 50} size={22} color={K.ok} anchor="end" o={s.get(v.pass5)} weight={800}>
        step 5 passes
      </T>
      {/* "rerun" chip beside the dot while it reruns */}
      <T x={pts[0][0] - 30} y={pts[0][1] - 48} size={22} color={K.qaHi} o={seg(rerun, 0, 0.05) * (1 - seg(rerun, 0.9, 1))} weight={800}>
        rerun
      </T>
      {/* terminal */}
      <Terminal x={TERM.x} y={TERM.y} w={TERM.w} h={TERM.h} o={termU} live={Math.max(connected, keep > 0 && keep < 1 ? 1 : 0)}>
        <text x={TERM.x + 18} y={TERM.y + 60} fontSize={20} fontFamily={MONO} fontWeight={700} fill={K.white}>
          {typed(CMD, clamp01(cmdU * 2))}
          {cmdU > 0 && cmdU < 0.5 && <tspan fill={K.qaHi}>▍</tspan>}
        </text>
        <text x={TERM.x + 50} y={TERM.y + 88} fontSize={20} fontFamily={MONO} fontWeight={700} fill={K.white}>
          {typed(CMD2, clamp01(cmdU * 2 - 1))}
          {cmdU >= 0.5 && cmdU < 1 && <tspan fill={K.qaHi}>▍</tspan>}
        </text>
        {connected > 0.004 && (
          <g opacity={connected}>
            <circle cx={TERM.x + 26} cy={TERM.y + 109} r={6} fill={K.ok} opacity={0.6 + 0.4 * Math.sin(life * 4)} />
            <T x={TERM.x + 40} y={TERM.y + 116} size={20} color={K.ok} weight={700}>
              connected
            </T>
          </g>
        )}
      </Terminal>
      {keep > 0 && keep < 1 && (
        <rect x={TERM.x - 6} y={TERM.y - 6} width={TERM.w + 12} height={TERM.h + 12} rx={16} fill="none" stroke={K.ok} strokeWidth={4} opacity={Math.sin(keep * Math.PI)} />
      )}
      {/* the editor with the example fix */}
      {editorU > 0.004 && (
        <g opacity={editorU} transform={`translate(0,${(1 - editorU) * 16})`}>
          <rect x={ED.x} y={ED.y} width={ED.w} height={ED.h} rx={10} fill="#0d1320" stroke="#4a5670" strokeWidth={2} />
          <rect x={ED.x} y={ED.y} width={ED.w} height={32} rx={10} fill="#1a2233" />
          <rect x={ED.x} y={ED.y + 20} width={ED.w} height={12} fill="#1a2233" />
          <T x={ED.x + 16} y={ED.y + 23} size={20} color={K.muted} weight={700}>
            checkout.js · a made-up fix
          </T>
          <T x={ED.x + 16} y={ED.y + 70} size={20} color={K.bugHi} mono o={1 - 0.5 * s.get(v.fixLine)} weight={600}>
            - pay(cart.total.value)
          </T>
          <rect x={ED.x + 8} y={ED.y + 88} width={(ED.w - 16) * s.get(v.fixLine)} height={34} rx={6} fill={K.ok} opacity={0.16} />
          <T x={ED.x + 16} y={ED.y + 112} size={20} color={K.ok} mono o={s.get(v.fixLine)} weight={700}>
            + pay(cart.total?.value ?? 0)
          </T>
        </g>
      )}
    </g>
  );

  const laptopG = lapU > 0.004 && (
    <g opacity={smooth(lapU) * (1 - seg(doorsU, 0, 0.5))} transform={`translate(${lapTx},${lapTy}) scale(${lapK}) translate(${-lapCx},${-lapCy})`}>
      <Laptop x={SCR.x} y={SCR.y} w={SCR.w} h={SCR.h} glow={s.get(v.connected)}>
        <g opacity={detail}>{screen}</g>
        {detail < 1 && <rect x={SCR.x} y={SCR.y} width={SCR.w} height={SCR.h} rx={6} fill={K.local} opacity={0.5 * (1 - detail)} />}
      </Laptop>
    </g>
  );

  // ---------- right column
  const colO = 1 - seg(out, 0, 0.5);
  const projU = s.get(v.proj);
  const toLocal = s.get(v.toLocal);
  const tl = smooth(toLocal);
  const card = mixBox(PROJ, LOCC, tl);
  const projRows = 1 - seg(toLocal, 0, 0.4);
  const locRows = seg(toLocal, 0.5, 1);
  const pipeU = s.get(v.pipe);
  const pipeY = card.y + card.h / 2;
  const qaLight = s.get(v.qaLight);
  const paused = s.get(v.paused);
  const waiting = s.get(v.waiting);
  const prodCard = s.get(v.prodCard);
  const copy = s.get(v.copy);
  const miniPts = (b: Box): [number, number][] => JOURNEY_REL.map(([x, y]) => [b.x + 196 + x * 0.3, b.y + 82 + y * 0.3]);
  const prodMini = miniPts(PRODC);
  const locMini = miniPts(LOCC);
  const copyPts: [number, number][] = prodMini.map(([x, y], i) => [x, lerp(y, locMini[i][1], smooth(copy))]);
  const locJourneyO = locRows * seg(copy, 0.95, 1) * (1 - s.get(v.bug) * (toLocal >= 1 ? 1 : 0));
  const bugU = s.get(v.bug);
  const play = s.get(v.play);
  const stampU = s.get(v.stamp);

  const column = (
    <g opacity={colO}>
      {/* the pipe from the laptop to the project */}
      {pipeU > 0.004 && (
        <g opacity={detail}>
          <line x1={PIPE_X0} y1={pipeY} x2={lerp(PIPE_X0, card.x, pipeU)} y2={pipeY} stroke={K.local} strokeWidth={16} strokeLinecap="round" opacity={0.35} />
          <line x1={PIPE_X0} y1={pipeY} x2={lerp(PIPE_X0, card.x, pipeU)} y2={pipeY} stroke={K.localHi} strokeWidth={5} strokeDasharray="12 10" strokeDashoffset={-life * 40} strokeLinecap="round" />
          {pipeU >= 1 && <circle cx={lerp(PIPE_X0, card.x, (life * 0.9) % 1)} cy={pipeY} r={6} fill="#ffffff" />}
        </g>
      )}
      {/* the project card, which becomes the Local environment */}
      {projU > 0.004 && (
        <g opacity={smooth(projU)} transform={`translate(${(1 - smooth(projU)) * 60},0)`}>
          <rect x={card.x} y={card.y} width={card.w} height={card.h} rx={16} fill={K.card} stroke={lerp(0, 1, tl) > 0.5 ? K.local : '#3b475f'} strokeWidth={tl > 0.5 ? 3 : 2} />
          <g opacity={projRows}>
            <T x={card.x + 24} y={card.y + 46} size={26} color={K.white} weight={800}>
              shop · local app
            </T>
            <T x={card.x + card.w - 22} y={card.y + 44} size={20} color={K.muted} anchor="end" weight={600}>
              an example
            </T>
            {/* PAUSED */}
            {paused > 0.004 && (
              <g opacity={Math.min(1, paused)} transform={`translate(${card.x + 24},${card.y + 104}) scale(${popS(Math.min(1, paused))})`}>
                <rect x={0} y={-21} width={156} height={42} rx={9} fill="#4b5568" />
                <rect x={0} y={-21} width={156} height={21} rx={9} fill="#ffffff" opacity={0.1} />
                <rect x={18} y={-9} width={6} height={18} rx={2} fill="#ffffff" />
                <rect x={30} y={-9} width={6} height={18} rx={2} fill="#ffffff" />
                <T x={46} y={8} size={22} color="#ffffff" weight={800} ls={1.5}>
                  PAUSED
                </T>
              </g>
            )}
            {/* Local computer connected */}
            {connected > 0.004 && (
              <g opacity={connected}>
                <circle cx={card.x + 36} cy={card.y + 104} r={9} fill={K.ok} />
                <T x={card.x + 56} y={card.y + 112} size={24} color={K.ok} weight={700}>
                  Local computer connected
                </T>
              </g>
            )}
            {/* waiting for the first connection */}
            {waiting > 0.004 && (
              <g opacity={waiting}>
                {[0, 1, 2].map((k) => (
                  <circle key={k} cx={card.x + 30 + k * 14} cy={card.y + 152} r={4.5} fill={K.muted} opacity={0.3 + 0.7 * clamp01(Math.sin(life * 4 - k * 0.9))} />
                ))}
                <T x={card.x + 76} y={card.y + 160} size={22} color={K.text} weight={600}>
                  waiting for the first connection
                </T>
              </g>
            )}
            {/* QA starts by itself */}
            {qaLight > 0.004 && (
              <g opacity={Math.min(1, qaLight)}>
                <Glow x={card.x + 36} y={card.y + 154} r={26 * popS(Math.min(1, qaLight))} color={K.qa} />
                <circle cx={card.x + 36} cy={card.y + 154} r={9} fill={K.qaHi} />
                <T x={card.x + 56} y={card.y + 162} size={24} color={K.qaHi} weight={700}>
                  QA starts by itself
                </T>
              </g>
            )}
          </g>
          {/* as the Local environment */}
          {locRows > 0.004 && (
            <g opacity={locRows}>
              <EnvTag x={card.x + 20} y={card.y + 36} env="local" size={22} />
            </g>
          )}
        </g>
      )}
      <T x={card.x + 24} y={card.y + card.h + 40} size={22} color={K.muted} o={s.get(v.note) * projRows} weight={600}>
        paused = schedules nothing
      </T>
      {/* production card */}
      {prodCard > 0.004 && (
        <g opacity={prodCard} transform={`translate(0,${(1 - smooth(prodCard)) * -20})`}>
          <rect x={PRODC.x} y={PRODC.y} width={PRODC.w} height={PRODC.h} rx={16} fill={K.card} stroke={K.prod} strokeWidth={3} />
          <EnvTag x={PRODC.x + 20} y={PRODC.y + 36} env="prod" size={22} />
          <Journey pts={prodMini} draw={1} width={4} r={9} numbers={false} />
        </g>
      )}
      {/* the journey copying down */}
      {copy > 0.004 && copy < 1 && <Journey pts={copyPts} draw={1} width={4} r={9} numbers={false} o={0.9} />}
      <Journey pts={locMini} draw={1} width={4} r={9} numbers={false} o={locJourneyO} />
      <T x={COL_X + COL_W - 20} y={LOCC.y + 44} size={22} color={K.white} anchor="end" o={s.get(v.sameJ)} weight={700}>
        same journeys
      </T>
      {/* the bug card */}
      {bugU > 0.004 && (
        <g opacity={bugU} transform={`translate(${(1 - smooth(bugU)) * 40},0)`}>
          <BugCard x={BUG.x} y={BUG.y} w={BUG.w} h={BUG.h} title={['Checkout throws', 'a TypeError']} titleSize={26} chipO={0} glow={0.6 * (1 - stampU)}>
            <T x={BUG.x + BUG.w - 20} y={BUG.y + 36} size={20} color={K.muted} anchor="end" weight={600}>
              an example
            </T>
            <RecStrip x={BUG.x + 30} y={BUG.y + 120} w={BUG.w - 60} h={28} play={play} pulse={seg(play, 0, 0.3)} />
            {play > 0.7 &&
              (() => {
                const tx0 = BUG.x + 30 + 28 + 8;
                const tw0 = BUG.w - 60 - 28 - 16;
                const x = tx0 + 0.7 * tw0;
                const u = seg(play, 0.7, 0.85);
                return (
                  <g opacity={u}>
                    <circle cx={x} cy={BUG.y + 120} r={13} fill={K.ok} opacity={0.25} />
                    <rect x={x - 3} y={BUG.y + 110} width={6} height={20} rx={2} fill={K.ok} />
                  </g>
                );
              })()}
          </BugCard>
          {stampU > 0.004 && (
            <g opacity={Math.min(1, stampU * 2)} transform={`translate(${BUG.x + BUG.w - 96},${BUG.y + 75}) rotate(-7) scale(${lerp(1.6, 1, popS(stampU))})`}>
              <rect x={-64} y={-22} width={128} height={44} rx={9} fill="#0f2a20" stroke={K.ok} strokeWidth={4} />
              <T x={0} y={9} size={26} color={K.ok} anchor="middle" weight={900} ls={2}>
                FIXED
              </T>
            </g>
          )}
        </g>
      )}
      <T x={COL_X} y={BUG.y - 22} size={24} color={K.ok} o={s.get(v.heldL)} weight={700}>
        the recording shows it held
      </T>
    </g>
  );

  // ---------- the rings
  const ringsG = (
    <g opacity={1 - seg(doorsU, 0, 0.35)}>
      {RINGS.map((rg, i) => {
        const u = s.get(v.rings[i]);
        if (u <= 0.004) return null;
        const speed = 0.25 * Math.pow(236 / rg.r, 1.2);
        const a = -90 + ((life * speed * 60) % 360);
        const [ox, oy] = polar(RCX, RCY, rg.r, a);
        const fl = i === 4 ? s.get(v.flash) : 0;
        const flashO = fl > 0 && fl < 1 ? Math.sin(fl * Math.PI) : 0;
        return (
          <g key={i}>
            <circle cx={RCX} cy={RCY} r={rg.r} fill="none" stroke={rg.c} strokeOpacity={0.18} strokeWidth={34} />
            <path d={arcPath(RCX, RCY, rg.r, -90, -90 + 359.9 * u)} fill="none" stroke={rg.c} strokeWidth={22} strokeLinecap="round" />
            {flashO > 0 && <circle cx={RCX} cy={RCY} r={rg.r} fill="none" stroke={rg.hi} strokeWidth={22 + 18 * flashO} opacity={flashO} />}
            {u >= 1 && <circle cx={ox} cy={oy} r={7} fill="#ffffff" opacity={0.9} />}
          </g>
        );
      })}
      {RINGS.map((rg, i) => {
        const lo = s.get(v.rlabels[i]);
        if (lo <= 0.004) return null;
        const [px, py] = polar(RCX, RCY, rg.r + 14, RING_A[i]);
        return (
          <g key={'l' + i} opacity={lo}>
            <path d={`M${px},${py} L${LABEL_X - 14},${LABEL_Y[i] - 9}`} stroke={rg.hi} strokeWidth={2} fill="none" opacity={0.8} />
            <circle cx={px} cy={py} r={4} fill={rg.hi} />
            {rg.detail && (
              <T x={LABEL_X} y={LABEL_Y[i] + 30} size={22} color={K.text} weight={600}>
                {rg.detail}
              </T>
            )}
          </g>
        );
      })}
    </g>
  );

  // ---------- the doors
  const dU = smooth(doorsU);
  const pathsU = s.get(v.paths);
  const stripsU = s.get(v.strips);
  const intoU = s.get(v.into);
  const prodGlow = s.get(v.prodGlow);
  const arrowU = s.get(v.arrow);
  const localGlow = s.get(v.localGlow);
  const arrowX = lerp(DOOR_X[0], DOOR_X[4], arrowU);
  const doorsG = doorsU > 0.004 && (
    <g>
      {/* rings collapsing into the doors */}
      {doorsU < 1 &&
        RINGS.map((rg, i) => {
          const u = smooth(stag(doorsU, i, 5, 2));
          if (u >= 1) return null;
          return (
            <circle
              key={'c' + i}
              cx={lerp(RCX, DOOR_X[i], u)}
              cy={lerp(RCY, DOOR_Y, u)}
              r={lerp(rg.r, 30, u)}
              fill="none"
              stroke={rg.c}
              strokeWidth={22}
              opacity={(1 - u) * seg(doorsU, 0, 0.1)}
            />
          );
        })}
      {/* lines from every door into the app */}
      {intoU > 0.004 &&
        DOOR_X.map((x, i) => {
          const x1 = APPBOX.x + 40 + i * 50;
          const d = `M${x},${DOOR_Y + DOOR_H / 2 + 50} C${x},${DOOR_Y + DOOR_H / 2 + 80} ${x1},${APPBOX.y - 40} ${x1},${APPBOX.y}`;
          return (
            <g key={'p' + i}>
              <path d={d} fill="none" stroke={RINGS[i].c} strokeWidth={4} pathLength={1} strokeDasharray={`${intoU} 2`} opacity={0.75} />
              {intoU >= 1 && (
                <path d={d} fill="none" stroke="#ffffff" strokeWidth={4} pathLength={1} strokeDasharray="0.04 0.96" strokeDashoffset={-((life * 0.5 + i * 0.13) % 1)} opacity={0.7} />
              )}
            </g>
          );
        })}
      {/* the app */}
      <g opacity={seg(doorsU, 0.5, 1)}>
        <rect x={APPBOX.x} y={APPBOX.y} width={APPBOX.w} height={APPBOX.h} rx={14} fill="#101828" stroke="#cbd5e1" strokeWidth={2.5} />
        <rect x={APPBOX.x} y={APPBOX.y} width={APPBOX.w} height={22} rx={14} fill="#1f2a40" />
        <rect x={APPBOX.x} y={APPBOX.y + 12} width={APPBOX.w} height={10} fill="#1f2a40" />
        {[0, 1, 2].map((k) => (
          <PageTile key={k} x={APPBOX.x + 52 + k * 88} y={APPBOX.y + 60} s={0.56} kind={k} lit={0.4} />
        ))}
      </g>
      {RINGS.map((rg, i) => {
        const u = smooth(stag(doorsU, i, 5, 2));
        const x = DOOR_X[i];
        const glow = i === 0 ? prodGlow * (1 - 0.6 * seg(arrowU, 0.2, 0.6)) : i === 4 ? localGlow : 0;
        const passed = i > 0 && i < 4 && arrowU > 0 ? Math.max(0, 1 - Math.abs(arrowX - x) / 90) : 0;
        const mini: [number, number][] = [
          [x - 32, DOOR_Y - 4],
          [x, DOOR_Y - 30],
          [x + 32, DOOR_Y - 4],
        ];
        const stripPlay = (life * 0.35 + i * 0.21) % 1;
        return (
          <g key={'d' + i}>
            <Door x={x} y={DOOR_Y} c={rg.c} hi={rg.hi} o={u} s={lerp(0.4, 1, u) * (1 + 0.06 * glow + 0.05 * passed)} glow={Math.max(glow, passed * 0.6)} />
            <Journey pts={mini} draw={seg(pathsU, i * 0.12, i * 0.12 + 0.5)} o={u} width={4} r={8} numbers={false} />
            <RecStrip x={x - 46} y={DOOR_Y + 44} w={92} h={20} o={u * stripsU} unroll={smooth(stripsU)} play={stripsU >= 1 ? stripPlay : 0} />
          </g>
        );
      })}
      {/* tighten from there: a light runs from the production door to the laptop door */}
      {arrowU > 0.004 && (
        <g>
          <line x1={DOOR_X[0]} y1={DOOR_Y - DOOR_H / 2 - 22} x2={arrowX} y2={DOOR_Y - DOOR_H / 2 - 22} stroke={K.localHi} strokeWidth={4} strokeLinecap="round" opacity={0.85} />
          <path
            d={`M${arrowX - 4},${DOOR_Y - DOOR_H / 2 - 34} l14,12 l-14,12`}
            fill="none"
            stroke={K.localHi}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
      <T x={628} y={60} size={30} color={K.white} anchor="end" o={seg(pathsU, 0, 0.5)} weight={800}>
        same journeys,
      </T>
      <T x={644} y={60} size={30} color={K.white} anchor="start" o={seg(stripsU, 0, 0.5)} weight={800}>
        same evidence
      </T>
    </g>
  );

  // the ring names, which move under their doors
  const names = RINGS.map((rg, i) => {
    const lo = s.get(v.rlabels[i]);
    if (lo <= 0.004) return null;
    const u = smooth(stag(doorsU, i, 5, 2));
    const size = lerp(28, 24, u);
    const x = lerp(LABEL_X, DOOR_X[i] - tw(rg.name, 24) / 2, u);
    const y = lerp(LABEL_Y[i], DOOR_Y + DOOR_H / 2 + 38, u);
    return (
      <T key={'n' + i} x={x} y={y} size={size} color={rg.hi} o={lo} weight={800}>
        {rg.name}
      </T>
    );
  });

  return (
    <g fontFamily={UI}>
      <Dust life={life} />
      {pipeline}
      {ringsG}
      {laptopG}
      {column}
      <T x={SCR.x + SCR.w / 2} y={SCR.y - 40} size={26} color={K.localHi} anchor="middle" o={s.get(v.fixL)} weight={800}>
        the fix, still on your laptop
      </T>
      {doorsG}
      {names}
    </g>
  );
}

export const vizScene = () => scene;
