// Agent Browser & the Replay Tape, chapter 4: the second witness, a plain video. An amber filmstrip fills frame by
// frame at 30 frames a second, closes into one file any browser plays, and is kept safe by a shell trap.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BrowserWindow,
  CastDefs,
  Check,
  Chip,
  Cross,
  DIM,
  FailBox,
  FileIcon,
  FilmStrip,
  Glow,
  INK,
  KeyIcon,
  MARK,
  MONO,
  OK,
  PageSketch,
  PlayBadge,
  TAPE_LIT,
  Tape,
  Tick,
  Txt,
  VIDEO,
  VIDEO_LIT,
  clamp,
  filmFrameX,
  lerp,
  mixHex,
  monoW,
  smooth,
  typed,
  windowBar,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'agent-browser-replay-tape-4';

// the filmstrip
const FW = 120;
const FH = 90;
const GAP = 12;
const STRIP_H = FH + FH * 0.24 * 2;
const S1 = { x: 600, y: 160, slots: 4 }; // line 1: the end of the pipeline
const S2 = { x: 60, y: 300, slots: 8 }; // line 2: the whole width
const stripW = (n: number) => GAP + n * (FW + GAP);
/** how far the page has drawn in, in each frame: blank, then the page opening, then a pause */
const FRAME_FILL = [0, 0.35, 0.7, 1, 1, 1, 1, 1];
const FPS = 30;

const SCRIPT = [
  'cleanup() {',
  '  agent-browser record stop',
  '  agent-browser close',
  '}',
  'trap cleanup EXIT',
  'agent-browser record start ./artifacts/login-flow.webm',
  'agent-browser open https://app.example.com/login',
];
const CODE = { x: 64, y: 124, size: 26, lh: 46 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const D = v.duration;

  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const tapeOp = tl.channel('tapeOp', 1);
  const tapeLbl = tl.channel('tapeLbl', 0);
  const stripIn = tl.channel('stripIn', 0);
  const stripLbl = tl.channel('stripLbl', 0);
  const split = tl.channel('split', 0); // 0: both stacked; 1: the strip takes the stage
  // line 1
  const cmd = tl.channel('cmd', 0);
  const cmdText = tl.channel('cmdText', 0); // 0 record start, 1 record stop
  const cmdOut = tl.channel('cmdOut', 0);
  const fileHi = tl.channel('fileHi', 0);
  const win = tl.channel('win', 0);
  const winMove = tl.channel('winMove', 0);
  const page = tl.channel('page', 0);
  const noAcct = tl.channel('noAcct', 0);
  const pipe = tl.channel('pipe', 0);
  const frames = tl.channel('frames', 0);
  const shutter = tl.channel('shutter', 0);
  // line 2
  const grow = tl.channel('grow', 0);
  const fps = tl.channel('fps', 0);
  const change = tl.channel('change', 0);
  const pause = tl.channel('pause', 0);
  const flow = tl.channel('flow', 0);
  // line 3
  const squeeze = tl.channel('squeeze', 0);
  const fileName = tl.channel('fileName', 0);
  const toBrowser = tl.channel('toBrowser', 0);
  const plays = tl.channel('plays', 0);
  // line 4
  const sizeView = tl.channel('sizeView', 0);
  const longTake = tl.channel('longTake', 0);
  const ruler = tl.channel('ruler', 0);
  // line 5
  const runs = tl.channel('runs', 0);
  const stampL = tl.channel('stampL', 0);
  const fileOut = tl.channel('fileOut', 0);
  const none = tl.channel('none', 0);
  const person = tl.channel('person', 0);
  const debug = tl.channel('debug', 0);
  // line 6
  const script = tl.channel('script', 0);
  const runAt = tl.channel('runAt', 4);
  const hiStop = tl.channel('hiStop', 0);
  const hiClose = tl.channel('hiClose', 0);
  const hiTrap = tl.channel('hiTrap', 0);
  const hook = tl.channel('hook', 0);
  const fail = tl.channel('fail', 0);
  const save = tl.channel('save', 0);
  const mini = tl.channel('mini', 0);
  const someone = tl.channel('someone', 0);

  // — line 0: a second, separate witness, built to be watched —
  tl.tween(tapeLbl, 1, { at: 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(stripIn, 1, { at: v.on(0, 'second') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(stripLbl, 1, { at: v.on(0, 'second') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(stripLbl, 2, { at: v.on(0, 'built') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(tapeLbl, 2, { at: v.on(0, 'interrogated') - 0.05, dur: 0.4, ease: ease.linear });
  const L1 = v.at(1);
  tl.tween(split, 1, { at: v.end(0) + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(tapeOp, 0, { at: v.end(0) + 0.1, dur: 0.6, ease: ease.enter });

  // — line 1: record start takes a file name; no Replay account; straight to disk —
  tl.tween(cmd, 1, { at: L1, dur: 1.0, ease: ease.linear });
  tl.tween(fileHi, 1, { at: v.on(1, 'file') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(win, 1, { at: L1 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(noAcct, 1, { at: v.on(1, 'no') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(pipe, 1, { at: v.on(1, 'capturing') - 0.1, dur: 0.8, ease: ease.draw });
  const cap = v.on(1, 'capturing');
  tl.tween(frames, 1, { at: cap + 0.3, dur: 0.4, ease: ease.enter });
  tl.set(shutter, 0, cap + 0.25);
  tl.tween(shutter, 1, { at: cap + 0.25, dur: 0.35, ease: ease.linear });

  // — line 2: 30 times a second; each step shows up as the screen changes —
  const L2 = v.at(2);
  tl.tween(noAcct, 0, { at: L2, dur: 0.4, ease: ease.enter });
  tl.tween(cmdOut, 1, { at: L2, dur: 0.4, ease: ease.enter });
  tl.tween(grow, 1, { at: L2, dur: 1.2, ease: ease.move });
  tl.tween(winMove, 1, { at: L2, dur: 1.2, ease: ease.move });
  tl.tween(fps, 1, { at: v.on(2, '30') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(flow, 1, { at: cap, dur: v.after(2, 'out') - cap + 0.5, ease: ease.linear });
  const steps = [v.on(2, 'each'), v.on(2, 'shows'), v.on(2, 'video')];
  steps.forEach((at, i) => {
    tl.tween(page, FRAME_FILL[i + 1], { at: at - 0.3, dur: 0.3, ease: ease.enter });
    tl.tween(frames, i + 2, { at, dur: 0.35, ease: ease.enter });
    tl.set(shutter, 0, at - 0.05);
    tl.tween(shutter, 1, { at: at - 0.05, dur: 0.35, ease: ease.linear });
  });
  tl.tween(change, 1, { at: v.on(2, 'screen#2') - 0.05, dur: 0.5, ease: ease.enter });
  const holds = [v.on(2, 'while'), v.on(2, 'run'), v.on(2, 'plays'), v.on(2, 'out')];
  holds.forEach((at, i) => {
    tl.tween(frames, i + 5, { at, dur: 0.3, ease: ease.enter });
    tl.set(shutter, 0, at - 0.05);
    tl.tween(shutter, 1, { at: at - 0.05, dur: 0.35, ease: ease.linear });
  });
  tl.tween(pause, 1, { at: v.on(2, 'while') + 0.1, dur: 0.5, ease: ease.enter });

  // — line 3: record stop; one ordinary file; any browser plays it —
  const L3 = v.at(3);
  tl.set(cmdText, 1, L3 - 0.1);
  tl.set(cmd, 0, L3 - 0.1);
  tl.set(cmdOut, 0, L3 - 0.1);
  tl.tween(cmd, 1, { at: L3, dur: 0.7, ease: ease.linear });
  tl.tween(fps, 0, { at: L3, dur: 0.4, ease: ease.enter });
  tl.tween(change, 0, { at: L3, dur: 0.4, ease: ease.enter });
  tl.tween(pause, 0, { at: L3, dur: 0.4, ease: ease.enter });
  tl.tween(win, 0, { at: L3, dur: 0.4, ease: ease.enter });
  tl.tween(squeeze, 1, { at: v.on(3, 'closes') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(fileName, 1, { at: v.on(3, 'ordinary') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(toBrowser, 1, { at: v.on(3, 'same') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(plays, 1, { at: v.on(3, 'any') - 0.05, dur: 0.5, ease: ease.enter });

  // — line 4: a plain video; a long one is big; check the size —
  const L4 = v.at(4);
  tl.tween(cmdOut, 1, { at: L4, dur: 0.4, ease: ease.enter });
  tl.tween(plays, 0, { at: L4, dur: 0.4, ease: ease.enter });
  tl.tween(sizeView, 1, { at: L4, dur: 0.9, ease: ease.move });
  tl.tween(longTake, 1, { at: v.on(4, 'Long') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(ruler, 1, { at: v.on(4, 'check') - 0.1, dur: 0.8, ease: ease.draw });

  // — line 5: a video only if someone starts one; built for a person, or for debugging and CI —
  const L5 = v.at(5);
  tl.tween(sizeView, 2, { at: L5, dur: 0.5, ease: ease.enter });
  tl.tween(runs, 1, { at: L5 + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(none, 1, { at: v.on(5, 'only') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stampL, 1, { at: v.on(5, 'record') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fileOut, 1, { at: v.on(5, 'record') + 0.25, dur: 0.8, ease: ease.move });
  tl.tween(person, 1, { at: v.on(5, 'built') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(debug, 1, { at: v.on(5, 'debugging') - 0.05, dur: 0.5, ease: ease.enter });

  // — line 6: record stop before close; a trap on exit keeps that true when the run fails —
  const L6 = v.at(6);
  tl.tween(runs, 2, { at: L6, dur: 0.5, ease: ease.enter });
  tl.tween(script, 1, { at: L6, dur: 1.2, ease: ease.linear });
  tl.tween(mini, 1, { at: L6 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(runAt, 5, { at: L6 + 0.9, dur: 0.4, ease: ease.move });
  tl.tween(runAt, 6, { at: L6 + 2.2, dur: 0.4, ease: ease.move });
  tl.tween(hiStop, 1, { at: v.on(6, 'record') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(hiClose, 1, { at: v.on(6, 'close') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(hiTrap, 1, { at: v.on(6, 'shell') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(hook, 1, { at: v.on(6, 'makes') - 0.05, dur: 1.2, ease: ease.draw });
  const fails = v.on(6, 'fails');
  tl.tween(runAt, 7, { at: fails - 0.45, dur: 0.3, ease: ease.move });
  tl.tween(fail, 1, { at: fails - 0.12, dur: 0.35, ease: ease.pop });
  tl.tween(hook, 2, { at: fails + 0.25, dur: 0.5, ease: ease.linear });
  tl.tween(save, 1, { at: fails + 0.45, dur: 0.9, ease: ease.move });
  tl.tween(someone, 1, { at: fails + 0.9, dur: 0.5, ease: ease.enter });

  return {
    tl,
    clock,
    tapeOp,
    tapeLbl,
    stripIn,
    stripLbl,
    split,
    cmd,
    cmdText,
    cmdOut,
    fileHi,
    win,
    winMove,
    page,
    noAcct,
    pipe,
    frames,
    shutter,
    grow,
    fps,
    change,
    pause,
    flow,
    squeeze,
    fileName,
    toBrowser,
    plays,
    sizeView,
    longTake,
    ruler,
    runs,
    stampL,
    fileOut,
    none,
    person,
    debug,
    script,
    runAt,
    hiStop,
    hiClose,
    hiTrap,
    hook,
    fail,
    save,
    mini,
    someone,
    cap,
  };
}
const scene = buildScene();

/** One frame's picture: the page as it was when the frame was taken. */
function framePic(fill: number) {
  return (i: number, x: number, y: number, w: number, h: number): ReactNode => (
    <g key={i}>
      <rect x={x + 6} y={y + 6} width={w - 12} height={8} rx={3} fill="#4a5a66" />
      <PageSketch x={x + 6} y={y + 18} w={w - 12} h={h - 24} fill={fill} />
    </g>
  );
}
const framePics = FRAME_FILL.map((f) => framePic(f));
const frameAt = (i: number, x: number, y: number, w: number, h: number) => (framePics[Math.min(i, framePics.length - 1)] ?? framePics[0])(i, x, y, w, h);

/** An eye: for a person to watch. */
function Eye({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={3.5}>
      <path d={`M ${x - 26 * s} ${y} Q ${x} ${y - 24 * s} ${x + 26 * s} ${y} Q ${x} ${y + 24 * s} ${x - 26 * s} ${y} Z`} />
      <circle cx={x} cy={y} r={8 * s} fill={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const sc = scene;
  const t = s.get(sc.clock);

  // — line 0 —
  const split = smooth(s.get(sc.split));
  const tapeOp = s.get(sc.tapeOp);
  const stripIn = smooth(s.get(sc.stripIn));
  const tapeLbl = s.get(sc.tapeLbl);
  const stripLbl = s.get(sc.stripLbl);

  // — the strip's place: stacked under the tape (line 0), then the pipeline (line 1), then full width (line 2) —
  const grow = smooth(s.get(sc.grow));
  const S0 = { x: 160, y: 330 };
  const sx = lerp(lerp(S0.x + (1 - stripIn) * 900, S1.x, split), S2.x, grow);
  const sy = lerp(lerp(S0.y, S1.y, split), S2.y, grow);
  const slots = S2.slots; // cells past the strip's width are not drawn
  const swFull = lerp(lerp(stripW(7), stripW(S1.slots), split), stripW(S2.slots), grow);
  const framesN = s.get(sc.frames);
  const squeeze = smooth(s.get(sc.squeeze));
  const toBrowser = smooth(s.get(sc.toBrowser));
  const sizeView = s.get(sc.sizeView);
  const stripOp = 1 - smooth(clamp(squeeze * 2.2 - 1.2));

  // the file the strip closes into
  const FILE = { x: 545, y: 160, w: 190, h: 230 };
  const svU = smooth(clamp(sizeView));
  const fileX = lerp(lerp(FILE.x, 150, toBrowser), 70, svU);
  const fileY = FILE.y;
  const fileOp = smooth(clamp(squeeze * 2 - 0.9)) * (sizeView > 1 ? 2 - sizeView : 1);
  // the strip slides together into the file
  const kx = (FILE.w - 40) / (swFull + 60);
  const ky = (FILE.h - 90) / STRIP_H;
  const stripT =
    squeeze > 0.001
      ? `translate(${lerp(sx, FILE.x + 20, squeeze)}, ${lerp(sy, FILE.y + 50, squeeze)}) scale(${lerp(1, kx, squeeze)}, ${lerp(1, ky, squeeze)}) translate(${-sx}, ${-sy})`
      : undefined;

  // — window —
  const winU = s.get(sc.win);
  const wm = smooth(s.get(sc.winMove));
  const W1 = { x: 60, y: 140, w: 270, h: 172 };
  const W2 = { x: 900, y: 64, w: 290, h: 180 };
  const W = { x: lerp(W1.x, W2.x, wm), y: lerp(W1.y, W2.y, wm), w: lerp(W1.w, W2.w, wm), h: lerp(W1.h, W2.h, wm) };
  const bar = windowBar(W.h);
  const sh = s.get(sc.shutter);
  const shutterFlash = sh > 0 && sh < 1 ? 1 - sh : 0;

  // frame tally at 30 a second, from the moment capture begins
  const tally = Math.max(0, Math.floor((t - sc.cap) * FPS));
  const flowU = s.get(sc.flow);

  // command
  const cmdU = s.get(sc.cmd);
  const cmdStr = s.get(sc.cmdText) > 0.5 ? 'agent-browser record stop' : 'agent-browser record start ./demo.webm';
  const shown = typed(cmdStr, cmdU);
  const fileHi = s.get(sc.fileHi);
  const cut = cmdStr.indexOf(' ./');
  const cmdOp = (cmdU > 0 ? 1 : 0) * (1 - s.get(sc.cmdOut));

  // pipeline arrows (line 1)
  const pipe = s.get(sc.pipe) * (1 - grow);

  // line 3: browser that plays the file
  const BW = { x: 700, y: 150, w: 480, h: 290 };
  const plays = s.get(sc.plays);
  const loopI = Math.floor((t * 3) % 4);

  // line 4
  const sv = clamp(sizeView);
  const long = smooth(s.get(sc.longTake));
  const sizeOp = sizeView > 1 ? 2 - sizeView : sv;
  const slabW = lerp(FILE.w, 900, long);
  const slab = { x: 310, y: FILE.y, w: slabW, h: FILE.h };
  const rul = s.get(sc.ruler);

  // line 5
  const runs = s.get(sc.runs);
  const runsOp = runs > 1 ? 2 - runs : smooth(runs);
  const fo = smooth(s.get(sc.fileOut));

  // line 6
  const scriptU = s.get(sc.script);
  const scriptOp = scriptU > 0 ? 1 : 0;
  const runAt = s.get(sc.runAt);
  const hook = s.get(sc.hook);
  const failU = s.get(sc.fail);
  const save = smooth(s.get(sc.save));
  const lineY = (i: number) => CODE.y + i * CODE.lh;
  const charW = monoW(CODE.size, 1);

  return (
    <g>
      <CastDefs />

      {/* line 0: the tape from before */}
      {tapeOp > 0.01 && (
        <g opacity={tapeOp} transform={`translate(0, ${-split * 80})`}>
          <Tape x={180} y={140} w={940} h={110} scroll={t * 20} rec={1} pulse={0.5 + 0.5 * Math.sin(t * 4)} clipId={`${ID}-tape`} />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <Tick key={i} x={250 + i * 90} cy={195} h={50} color={i === 9 ? MARK.fail : [MARK.nav, MARK.render, MARK.act][i % 3]} />
          ))}
          <Txt x={180} y={118} size={30} anchor="start" color={TAPE_LIT} opacity={clamp(tapeLbl) * (1 - clamp(tapeLbl - 1))}>
            the tape
          </Txt>
          <Txt x={180} y={118} size={30} anchor="start" color={TAPE_LIT} opacity={clamp(tapeLbl - 1)}>
            tape: to interrogate
          </Txt>
        </g>
      )}

      {/* the video: an amber filmstrip */}
      {stripIn > 0.01 && stripOp > 0.01 && (
        <g opacity={stripOp} transform={stripT}>
          <FilmStrip
            x={sx}
            y={sy}
            fw={FW}
            fh={FH}
            gap={GAP}
            n={slots}
            width={swFull}
            filled={framesN}
            scroll={-flowU * 160}
            play={1}
            frame={frameAt}
            clipId={`${ID}-strip`}
          />
          {/* the frame being taken right now */}
          {shutterFlash > 0.01 && framesN >= 0.5 && (
            <rect x={filmFrameX(sx, Math.max(0, Math.ceil(framesN) - 1), FW, GAP) - 4} y={sy + FH * 0.24 - 4} width={FW + 8} height={FH + 8} rx={10} fill="none" stroke={VIDEO_LIT} strokeWidth={4} opacity={shutterFlash} />
          )}
          <Txt x={sx} y={sy - 20} size={30} anchor="start" color={VIDEO} opacity={clamp(stripLbl) * (1 - clamp(stripLbl - 1)) * (1 - split)}>
            the video
          </Txt>
          <Txt x={sx} y={sy - 20} size={30} anchor="start" color={VIDEO} opacity={clamp(stripLbl - 1) * (1 - split)}>
            video: to watch
          </Txt>
        </g>
      )}

      {/* the command line */}
      {cmdOp > 0.01 && (
        <text x={60} y={84} fontSize={32} fontFamily={MONO} fontWeight={700} opacity={cmdOp}>
          <tspan fill={INK}>{cut > 0 ? shown.slice(0, cut) : shown}</tspan>
          {cut > 0 && <tspan fill={mixHex('#e6edf6', VIDEO_LIT, fileHi)}>{shown.slice(cut)}</tspan>}
        </text>
      )}

      {/* the run, in its window */}
      {winU > 0.01 && (
        <g opacity={winU}>
          <BrowserWindow x={W.x} y={W.y} w={W.w} h={W.h} glow={shutterFlash} glowColor={VIDEO_LIT}>
            <PageSketch x={W.x + 12} y={W.y + bar + 10} w={W.w - 24} h={W.h - bar - 20} fill={s.get(sc.page)} />
            {s.get(sc.page) < 0.02 && (
              <rect x={W.x + 12} y={W.y + bar + 10} width={W.w - 24} height={W.h - bar - 20} rx={6} fill="#0a141b" opacity={0.5} />
            )}
          </BrowserWindow>
        </g>
      )}

      {/* line 1: window → ffmpeg → file */}
      {pipe > 0.01 && (
        <g opacity={clamp(pipe * 2)}>
          <line x1={W1.x + W1.w + 8} y1={226} x2={W1.x + W1.w + 8 + 30 * pipe} y2={226} stroke={VIDEO} strokeWidth={4} strokeLinecap="round" />
          <Chip x={466} y={226} text="ffmpeg" size={28} color={VIDEO} fill="#24190a" textColor={VIDEO_LIT} opacity={clamp(pipe * 1.5)} />
          <line x1={538} y1={226} x2={538 + 50 * pipe} y2={226} stroke={VIDEO} strokeWidth={4} strokeLinecap="round" />
          <Txt x={466} y={292} size={24} color={DIM} weight={700} opacity={clamp(pipe * 1.5)}>
            needs ffmpeg
          </Txt>
        </g>
      )}
      {s.get(sc.noAcct) > 0.01 && (
        <g opacity={s.get(sc.noAcct)}>
          <KeyIcon x={540} y={420} s={34} color={TAPE_LIT} />
          <Cross x={575} y={420} r={34} width={6} />
          <Txt x={640} y={432} size={32} anchor="start" weight={700}>
            no Replay account
          </Txt>
        </g>
      )}

      {/* line 2: 30 frames a second */}
      {s.get(sc.fps) > 0.01 && (
        <g opacity={clamp(s.get(sc.fps) * 2)}>
          <Txt x={330} y={226} size={130} weight={800} color={VIDEO_LIT} anchor="end">
            30
          </Txt>
          <Txt x={354} y={176} size={36} anchor="start" weight={700}>
            frames per second
          </Txt>
          <Txt x={354} y={224} size={28} anchor="start" mono weight={700} color={DIM}>
            {`frame ${tally}`}
          </Txt>
        </g>
      )}
      {(() => {
        const ch = s.get(sc.change);
        const pa = s.get(sc.pause);
        if (ch <= 0.01 && pa <= 0.01) return null;
        const by = S2.y - 12;
        const a0 = filmFrameX(S2.x, 1, FW, GAP);
        const a1 = filmFrameX(S2.x, 3, FW, GAP) + FW;
        const b0 = filmFrameX(S2.x, 4, FW, GAP);
        const b1 = filmFrameX(S2.x, 7, FW, GAP) + FW;
        return (
          <g>
            <g opacity={ch}>
              <path d={`M ${a0} ${by + 6} L ${a0} ${by} L ${a1} ${by} L ${a1} ${by + 6}`} fill="none" stroke={INK} strokeWidth={3} />
              <Txt x={(a0 + a1) / 2} y={by - 14} size={26} weight={700}>
                page opens: frames change
              </Txt>
            </g>
            <g opacity={pa}>
              <path d={`M ${b0} ${by + 6} L ${b0} ${by} L ${b1} ${by} L ${b1} ${by + 6}`} fill="none" stroke={INK} strokeWidth={3} />
              <Txt x={(b0 + b1) / 2} y={by - 14} size={26} weight={700}>
                pause: the same frame again
              </Txt>
            </g>
          </g>
        );
      })()}

      {/* line 3: the file, and a browser that plays it */}
      {fileOp > 0.01 && (
        <g opacity={fileOp}>
          <FileIcon x={fileX} y={fileY} w={FILE.w} h={FILE.h}>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={fileX + 24} y={fileY + 46 + i * 40} width={FILE.w - 48} height={28} rx={4} fill="none" stroke={VIDEO} strokeOpacity={0.6} strokeWidth={2} />
            ))}
          </FileIcon>
          <Txt x={fileX + FILE.w / 2} y={fileY + FILE.h + 46} size={34} mono weight={700} color={VIDEO_LIT} opacity={s.get(sc.fileName)}>
            demo.webm
          </Txt>
          <Txt x={fileX + FILE.w / 2} y={fileY + FILE.h + 84} size={28} weight={700} color={INK} opacity={svU}>
            a plain video
          </Txt>
        </g>
      )}
      {toBrowser > 0.01 && long < 0.99 && sizeView < 1 && (
        <g opacity={toBrowser * (1 - long)}>
          <path d={`M ${fileX + FILE.w + 24} ${fileY + 90} L ${BW.x - 24} ${fileY + 90}`} stroke={VIDEO} strokeWidth={4} strokeDasharray="10 8" />
          <path d={`M ${BW.x - 40} ${fileY + 76} L ${BW.x - 24} ${fileY + 90} L ${BW.x - 40} ${fileY + 104}`} fill="none" stroke={VIDEO} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <BrowserWindow x={BW.x} y={BW.y} w={BW.w} h={BW.h} url="demo.webm">
            {frameAt(Math.min(3, loopI), BW.x + 20, BW.y + 56, BW.w - 40, BW.h - 76)}
            <PlayBadge x={BW.x + BW.w / 2} y={BW.y + BW.h / 2 + 18} r={44} opacity={0.95} />
          </BrowserWindow>
          <g opacity={plays}>
            <Check x={BW.x + 40} y={BW.y + BW.h + 42} r={14} progress={plays} />
            <Txt x={BW.x + 66} y={BW.y + BW.h + 52} size={30} anchor="start" weight={700}>
              plays in any modern browser
            </Txt>
          </g>
        </g>
      )}

      {/* line 4: any take is a plain video; a long take is big */}
      {sizeOp > 0.01 && sizeView > 0.01 && long > 0.01 && (
        <g opacity={sizeOp}>
          {long > 0.01 && (
            <g opacity={clamp(long * 4)}>
              <FileIcon x={slab.x} y={slab.y} w={slab.w} h={slab.h}>
                {Array.from({ length: Math.max(1, Math.floor((slab.w - 50) / 46)) }, (_, i) => (
                  <rect key={i} x={slab.x + 24 + i * 46} y={slab.y + 70} width={36} height={90} rx={4} fill="none" stroke={VIDEO} strokeOpacity={0.55} strokeWidth={2} />
                ))}
              </FileIcon>
              <Txt x={slab.x + slab.w / 2} y={slab.y + slab.h + 44} size={28} weight={700} opacity={clamp(long * 2)}>
                long take: big
              </Txt>
            </g>
          )}
          {rul > 0.01 && (
            <g opacity={clamp(rul * 2)}>
              <line x1={slab.x} y1={slab.y - 26} x2={slab.x + slab.w * rul} y2={slab.y - 26} stroke={INK} strokeWidth={3} />
              {Array.from({ length: 19 }, (_, i) => {
                const x = slab.x + (i / 18) * slab.w;
                if (x > slab.x + slab.w * rul) return null;
                return <line key={i} x1={x} y1={slab.y - 26} x2={x} y2={slab.y - (i % 3 === 0 ? 46 : 38)} stroke={INK} strokeWidth={2} />;
              })}
              <Txt x={slab.x + slab.w / 2} y={slab.y - 64} size={30} weight={700} color={VIDEO_LIT}>
                check the size first
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 5: two runs, only one with record start */}
      {runsOp > 0.01 && (
        <g opacity={runsOp}>
          <Txt x={290} y={92} size={30} weight={700} color={VIDEO_LIT}>
            with record start
          </Txt>
          <Txt x={990} y={92} size={30} weight={700} color={DIM}>
            without it
          </Txt>
          <BrowserWindow x={110} y={116} w={360} h={210}>
            <PageSketch x={124} y={164} w={332} h={150} fill={1} />
          </BrowserWindow>
          <BrowserWindow x={810} y={116} w={360} h={210}>
            <PageSketch x={824} y={164} w={332} h={150} fill={1} />
          </BrowserWindow>
          <g opacity={s.get(sc.stampL)} transform={`translate(290, 230) rotate(-6) scale(${1 + (1 - s.get(sc.stampL)) * 0.8})`}>
            <Chip x={0} y={0} text="record start" size={30} color={VIDEO} fill="#24190a" textColor={VIDEO_LIT} />
          </g>
          {fo > 0.01 && (
            <g opacity={clamp(fo * 2)}>
              <FileIcon x={230} y={lerp(250, 356, fo)} w={100} h={120} />
              <PlayBadge x={280} y={lerp(310, 418, fo)} r={24} opacity={fo} />
              <Txt x={356} y={430} size={30} anchor="start" weight={700} color={VIDEO_LIT} opacity={fo}>
                a video
              </Txt>
            </g>
          )}
          <g opacity={s.get(sc.none)}>
            <rect x={940} y={356} width={100} height={120} rx={10} fill="none" stroke="#6b7a86" strokeWidth={3} strokeDasharray="10 8" />
            <Txt x={1062} y={430} size={30} anchor="start" weight={700} color={DIM}>
              nothing
            </Txt>
          </g>
          <g opacity={s.get(sc.person)}>
            <Eye x={530} y={400} s={1} color={VIDEO_LIT} />
            <Txt x={570} y={412} size={28} anchor="start" weight={700}>
              for a person to watch
            </Txt>
          </g>
          <Txt x={570} y={452} size={28} anchor="start" weight={700} opacity={s.get(sc.debug)}>
            or for debugging and CI
          </Txt>
        </g>
      )}

      {/* line 6: the script */}
      {scriptOp > 0.01 && (
        <g>
          {[
            { i: 1, u: s.get(sc.hiStop), c: VIDEO },
            { i: 2, u: s.get(sc.hiClose), c: '#8da2be' },
            { i: 4, u: s.get(sc.hiTrap), c: VIDEO },
          ].map((h) =>
            h.u > 0.01 ? (
              <rect key={h.i} x={CODE.x - 14} y={lineY(h.i) - CODE.size - 4} width={monoW(CODE.size, SCRIPT[h.i].length) + 28} height={CODE.size + 18} rx={8} fill={h.c} opacity={0.18 * h.u} stroke={h.c} strokeOpacity={0.7 * h.u} strokeWidth={2} />
            ) : null,
          )}
          {SCRIPT.map((line, i) => {
            const u = clamp(scriptU * (SCRIPT.length + 2) - i);
            if (u <= 0.01) return null;
            const isTrap = i === 4;
            return (
              <text key={i} x={CODE.x} y={lineY(i)} fontSize={CODE.size} fontFamily={MONO} fontWeight={isTrap ? 800 : 600} fill={isTrap ? mixHex('#e6edf6', VIDEO_LIT, s.get(sc.hiTrap)) : i === 1 ? mixHex('#e6edf6', VIDEO_LIT, s.get(sc.hiStop)) : INK} opacity={u}>
                {line.slice(0, Math.round(u * line.length)).replace(/^ +/, (m) => '\u00a0'.repeat(m.length))}
              </text>
            );
          })}
          {/* order marks: stop first, then close */}
          <Txt x={CODE.x + monoW(CODE.size, 28) + 16} y={lineY(1)} size={24} anchor="start" weight={800} color={VIDEO_LIT} opacity={s.get(sc.hiStop)}>
            1st
          </Txt>
          <Txt x={CODE.x + monoW(CODE.size, 28) + 16} y={lineY(2)} size={24} anchor="start" weight={800} color={DIM} opacity={s.get(sc.hiClose)}>
            2nd
          </Txt>
          {/* the run's place in the script */}
          {runAt < 7 && scriptU > 0.5 && (
            <path d={`M ${CODE.x - 40} ${CODE.y + runAt * CODE.lh - 20} l 16 10 l -16 10 Z`} fill={TAPE_LIT} />
          )}
          {/* the trap fires record stop on the way out */}
          {hook > 0.01 && (
            <g>
              <path
                d={`M ${CODE.x + monoW(CODE.size, 18)} ${lineY(4) - 8} C ${CODE.x + monoW(CODE.size, 44)} ${lineY(4) - 8} ${CODE.x + monoW(CODE.size, 44)} ${lineY(1) - 8} ${CODE.x + monoW(CODE.size, 36)} ${lineY(1) - 8}`}
                fill="none"
                stroke={VIDEO_LIT}
                strokeWidth={4 + (hook > 1 ? 3 * Math.sin((hook - 1) * Math.PI) : 0)}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={`${clamp(hook)} 1`}
              />
              {hook >= 0.98 && (
                <path d={`M ${CODE.x + monoW(CODE.size, 36) + 14} ${lineY(1) - 20} L ${CODE.x + monoW(CODE.size, 36)} ${lineY(1) - 8} L ${CODE.x + monoW(CODE.size, 36) + 14} ${lineY(1) + 4}`} fill="none" stroke={VIDEO_LIT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          )}
          {/* the run fails */}
          {failU > 0.01 && (
            <g opacity={clamp(failU * 2)} transform={`translate(0, ${(1 - clamp(failU)) * -40})`}>
              <FailBox x={CODE.x - 14} y={lineY(7) - 30} w={420} h={64}>
                <Cross x={CODE.x + 22} y={lineY(7) + 2} r={13} />
                <Txt x={CODE.x + 52} y={lineY(7) + 13} size={30} anchor="start" weight={800} halo={false}>
                  the run fails
                </Txt>
              </FailBox>
            </g>
          )}
        </g>
      )}
      {/* the recording on the right: a short strip that closes into the saved file */}
      {s.get(sc.mini) > 0.01 && (
        <g opacity={s.get(sc.mini)}>
          {save < 0.99 && (
            <g opacity={1 - save}>
              <FilmStrip
                x={lerp(960, 1030, save)}
                y={150}
                fw={70}
                fh={52}
                gap={8}
                n={3}
                width={lerp(8 + 3 * 78, 60, save)}
                filled={clamp((t - voice.at(6)) / 3) * 3}
                scroll={-t * 30}
                play={0}
                frame={frameAt}
                clipId={`${ID}-mini`}
              />
              <Txt x={960} y={130} size={26} anchor="start" weight={700} color={VIDEO}>
                recording…
              </Txt>
            </g>
          )}
          {save > 0.01 && (
            <g opacity={save}>
              <Glow x={1060} y={230} r={130} color={VIDEO} opacity={0.6} />
              <FileIcon x={1000} y={150} w={120} h={150} />
              <PlayBadge x={1060} y={225} r={26} />
              <circle cx={1120} cy={150} r={22} fill="#0f3a2c" stroke={OK} strokeWidth={3} />
              <Check x={1120} y={150} r={11} progress={save} />
              <Txt x={1060} y={346} size={28} mono weight={700} color={VIDEO_LIT}>
                login-flow.webm
              </Txt>
              <Txt x={1060} y={384} size={28} weight={700} color={OK}>
                saved
              </Txt>
            </g>
          )}
        </g>
      )}
      <Txt x={1060} y={470} size={24} weight={600} color={DIM} opacity={s.get(sc.someone)}>
        someone has to set this up
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;
