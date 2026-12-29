// Agent Browser & the Replay Tape, chapter 2: the tape fills. Each command the agent sends makes the browser throw a
// mark onto the tape, in four colours, until one whole run is on the strip and it winds up into a reel.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BrowserWindow,
  CastDefs,
  Cross,
  DIM,
  FAIL,
  FAIL_LIT,
  Glow,
  INK,
  MARK,
  MONO,
  PageSketch,
  REC,
  Reel,
  TAPE_LIT,
  Tape,
  Tick,
  Txt,
  bump,
  clamp,
  lerp,
  mixHex,
  monoW,
  smooth,
  typed,
  windowBar,
} from './cast';
import type { MarkKind } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'agent-browser-replay-tape-2';

// ---------------------------------------------------------------------------
// The example run (made up, as the stage says): the commands and the marks they leave.
// ---------------------------------------------------------------------------
const COMMANDS = [
  'open https://app.example.com',
  'snapshot -i',
  'click @e1',
  'fill @e2 "search term"',
  'press Enter',
  'open …/results',
  'get text @e5',
  'click @e7',
];
interface Mark {
  kind: MarkKind;
  cmd: number;
}
const MARKS: Mark[] = [
  { kind: 'nav', cmd: 0 },
  { kind: 'render', cmd: 1 },
  { kind: 'act', cmd: 2 },
  { kind: 'render', cmd: 2 },
  { kind: 'act', cmd: 3 },
  { kind: 'render', cmd: 3 },
  { kind: 'act', cmd: 4 },
  { kind: 'render', cmd: 4 },
  { kind: 'nav', cmd: 5 },
  { kind: 'render', cmd: 6 },
  { kind: 'act', cmd: 7 },
  { kind: 'fail', cmd: 7 },
];
const STAMPS = ['0:04', '0:07', '0:09']; // example timestamps, one for each interaction of line 3

// layout
const TAPE_X = 124;
const TAPE_W = 1100;
const TAPE_H = 170;
const FIRST = 200; // where the first mark lands; the tape is written left to right
const SP = 84; // spacing of marks
const WIN = { x: 840, y: 40, w: 380, h: 212 };
const FLIGHT = 0.42;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const D = v.duration;

  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const tapeIn = tl.channel('tapeIn', 0);
  const tapeName = tl.channel('tapeName', 0);
  const tapeY = tl.channel('tapeY', 320);
  const tapeGlow = tl.channel('tapeGlow', 0);
  const cmdBox = tl.channel('cmdBox', 0);
  const cmdMove = tl.channel('cmdMove', 0); // 0 big in the middle, 1 small top-left
  const cmdIdx = tl.channel('cmdIdx', 0);
  const cmdType = tl.channel('cmdType', 0);
  const cmdOp = tl.channel('cmdOp', 1);
  const exampleTag = tl.channel('exampleTag', 0);
  const win = tl.channel('win', 0);
  const pageVar = tl.channel('pageVar', 0);
  const pageFill = tl.channel('pageFill', 0);
  const tree = tl.channel('tree', 0);
  const shift = tl.channel('shift', 0);
  const everyLabel = tl.channel('everyLabel', 0);
  const lblNav = tl.channel('lblNav', 0);
  const lblRender = tl.channel('lblRender', 0);
  const actLbl = tl.channel('actLbl', 0); // 0..3, click / fill / key press labels
  const stamps = tl.channel('stamps', 0);
  const brackets = tl.channel('brackets', 0);
  const l3Out = tl.channel('l3Out', 0);
  const failLbl = tl.channel('failLbl', 0);
  const failFlash = tl.channel('failFlash', 0);
  const claw = tl.channel('claw', 0);
  const clawX = tl.channel('clawX', 0);
  const nobody = tl.channel('nobody', 0);
  const lit = tl.channel('lit', 0); // which kind is lit in line 5: 1 act, 2 nav, 3 render, 4 fail, 5 all
  const litU = tl.channel('litU', 0);
  const slot = tl.channel('slot', 0);
  const wind = tl.channel('wind', 0);
  const reelIn = tl.channel('reelIn', 0);
  const reelMove = tl.channel('reelMove', 0);
  const spin = tl.channel('spin', 0);
  const oneRun = tl.channel('oneRun', 0);
  const question = tl.channel('question', 0);
  const howEnd = tl.channel('howEnd', 0);
  const next = tl.channel('next', 0);

  const showCmd = (i: number, at: number) => {
    tl.set(cmdIdx, i, at);
    tl.set(cmdType, 0, at);
    tl.tween(cmdType, 1, { at, dur: Math.min(0.45, 0.04 * COMMANDS[i].length + 0.1), ease: ease.linear });
  };

  // — line 0: one command at a time; the empty tape waits —
  tl.tween(tapeIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(tapeName, 1, { at: 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(cmdBox, 1, { at: v.on(0, 'one') - 0.1, dur: 0.5, ease: ease.enter });
  showCmd(0, v.on(0, 'open'));
  tl.tween(exampleTag, 1, { at: v.on(0, 'open') + 0.3, dur: 0.4, ease: ease.enter });
  showCmd(1, v.on(0, 'snapshot'));
  showCmd(2, v.on(0, 'click'));
  showCmd(3, v.on(0, 'fill'));

  // — line 1: look at the bottom; every command throws an event —
  tl.tween(tapeGlow, 1, { at: v.on(1, 'bottom') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tapeGlow, 0, { at: v.on(1, 'Every') + 0.2, dur: 1.0, ease: ease.enter });
  tl.tween(cmdMove, 1, { at: v.on(1, 'Every') - 0.3, dur: 1.0, ease: ease.move });
  showCmd(0, v.on(1, 'commands'));
  tl.tween(win, 1, { at: v.on(1, 'Every'), dur: 0.7, ease: ease.enter });
  tl.tween(pageFill, 1, { at: v.on(1, 'commands') + 0.2, dur: 0.8, ease: ease.linear });

  // when each mark lands on the tape
  const land: number[] = [];
  land[0] = v.on(1, 'tape');
  land[1] = v.on(2, 'land') + 0.1;
  land[2] = v.on(3, 'click') + 0.35;
  land[3] = land[2] + 0.4;
  land[4] = v.on(3, 'fill') + 0.3;
  land[5] = land[4] + 0.4;
  land[6] = v.on(3, 'key') + 0.35;
  land[7] = land[6] + 0.4;
  land[8] = v.on(4, 'results') + 0.4;
  land[9] = v.on(4, 'reads') + 0.4;
  land[10] = v.on(4, 'clicks') + 0.4;
  land[11] = v.on(4, 'fails');
  land.forEach((L, i) => tl.tween(shift, i + 1, { at: L - 0.1, dur: 0.3, ease: ease.move }));
  tl.tween(everyLabel, 1, { at: v.on(1, 'throw') - 0.05, dur: 0.5, ease: ease.enter });

  // — line 2: open is a navigation, snapshot a render —
  tl.tween(everyLabel, 0, { at: v.at(2), dur: 0.4, ease: ease.enter });
  showCmd(1, v.on(2, 'snapshotting'));
  tl.tween(tree, 1, { at: v.on(2, 'accessibility') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(lblNav, 1, { at: v.on(2, 'navigation') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(lblRender, 1, { at: v.on(2, 'render') - 0.05, dur: 0.4, ease: ease.enter });

  // — line 3: click, fill, key press; timestamps; each beside the render it caused —
  const L3 = v.at(3);
  tl.tween(lblNav, 0, { at: L3, dur: 0.35, ease: ease.enter });
  tl.tween(lblRender, 0, { at: L3, dur: 0.35, ease: ease.enter });
  tl.tween(tree, 0, { at: L3, dur: 0.4, ease: ease.enter });
  showCmd(2, v.on(3, 'click'));
  tl.tween(actLbl, 1, { at: v.on(3, 'click'), dur: 0.3, ease: ease.linear });
  showCmd(3, v.on(3, 'fill'));
  tl.tween(actLbl, 2, { at: v.on(3, 'fill'), dur: 0.3, ease: ease.linear });
  showCmd(4, v.on(3, 'key'));
  tl.tween(actLbl, 3, { at: v.on(3, 'key'), dur: 0.3, ease: ease.linear });
  tl.tween(stamps, 1, { at: v.on(3, 'timestamped') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(brackets, 1, { at: v.on(3, 'sitting') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(l3Out, 1, { at: v.at(4) - 0.1, dur: 0.4, ease: ease.enter });

  // — line 4: results page, read text, click — and a request fails —
  showCmd(5, v.on(4, 'results'));
  tl.tween(pageFill, 0, { at: v.on(4, 'results'), dur: 0.2, ease: ease.linear });
  tl.set(pageVar, 1, v.on(4, 'results') + 0.2);
  tl.tween(pageFill, 1, { at: v.on(4, 'results') + 0.2, dur: 0.6, ease: ease.linear });
  showCmd(6, v.on(4, 'reads'));
  showCmd(7, v.on(4, 'clicks'));
  tl.tween(failFlash, 1, { at: land[11], dur: 0.12, ease: ease.linear });
  tl.tween(failFlash, 0, { at: land[11] + 0.12, dur: 1.1, ease: ease.enter });
  tl.tween(failLbl, 1, { at: land[11], dur: 0.35, ease: ease.enter });

  // — line 5: nobody chose; everything lands the same way —
  const L5 = v.at(5);
  tl.tween(cmdOp, 0, { at: L5, dur: 0.45, ease: ease.enter });
  tl.tween(win, 0, { at: L5, dur: 0.45, ease: ease.enter });
  tl.tween(exampleTag, 0, { at: L5, dur: 0.45, ease: ease.enter });
  tl.tween(failLbl, 0, { at: L5, dur: 0.35, ease: ease.enter });
  tl.tween(tapeY, 250, { at: L5, dur: 1.0, ease: ease.move });
  tl.tween(claw, 1, { at: L5, dur: 0.6, ease: ease.move });
  tl.tween(clawX, 1, { at: v.on(5, 'chose') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(nobody, 1, { at: v.on(5, 'chose'), dur: 0.4, ease: ease.enter });
  tl.tween(claw, 0.55, { at: v.on(5, 'keep') + 0.2, dur: 0.6, ease: ease.move });
  const lights: [string, number][] = [
    ['Interactions', 1],
    ['navigations', 2],
    ['renders', 3],
    ['one', 4],
    ['all', 5],
  ];
  for (const [w, k] of lights) {
    const at = v.on(5, w) - 0.08;
    tl.set(lit, k, at);
    tl.set(litU, 0, at);
    tl.tween(litU, 1, { at, dur: 0.45, ease: ease.enter });
    tl.set(slot, k, at);
  }

  // — line 6: one run, wound into a reel; how does it end? —
  const L6 = v.at(6);
  tl.tween(nobody, 0, { at: L6 - 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(claw, 0, { at: L6 - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(litU, 0, { at: L6, dur: 0.4, ease: ease.enter });
  tl.tween(reelIn, 1, { at: L6, dur: 0.5, ease: ease.enter });
  tl.tween(wind, 1, { at: L6 + 0.1, dur: 1.5, ease: ease.move });
  tl.tween(spin, 6, { at: L6, dur: D - L6, ease: (u) => 1 - (1 - u) * (1 - u) });
  tl.tween(reelMove, 1, { at: v.on(6, 'one') + 0.2, dur: 1.1, ease: ease.move });
  tl.tween(oneRun, 1, { at: v.on(6, 'one'), dur: 0.5, ease: ease.enter });
  tl.tween(question, 1, { at: v.on(6, 'depends') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(howEnd, 1, { at: v.on(6, 'how') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(next, 1, { at: v.on(6, 'next') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl,
    land,
    clock,
    tapeIn,
    tapeName,
    tapeY,
    tapeGlow,
    cmdBox,
    cmdMove,
    cmdIdx,
    cmdType,
    cmdOp,
    exampleTag,
    win,
    pageVar,
    pageFill,
    tree,
    shift,
    everyLabel,
    lblNav,
    lblRender,
    actLbl,
    stamps,
    brackets,
    l3Out,
    failLbl,
    failFlash,
    claw,
    clawX,
    nobody,
    lit,
    litU,
    slot,
    wind,
    reelIn,
    reelMove,
    spin,
    oneRun,
    question,
    howEnd,
    next,
  };
}
const scene = buildScene();

const KIND_OF_LIT: Record<number, MarkKind | 'all'> = { 1: 'act', 2: 'nav', 3: 'render', 4: 'fail', 5: 'all' };
const SLOT_TEXT: Record<number, string> = {
  1: 'interactions',
  2: 'navigations',
  3: 'renders',
  4: 'the one failure',
  5: 'everything is kept, automatically',
};
const SLOT_COLOR: Record<number, string> = { 1: MARK.act, 2: MARK.nav, 3: MARK.render, 4: FAIL_LIT, 5: INK };

/** A small accessibility tree: nested boxes joined by lines. */
function TreeSketch({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.01) return null;
  const nodes = [
    { x: 80, y: 0, w: 70 },
    { x: 26, y: 62, w: 60 },
    { x: 134, y: 62, w: 60 },
    { x: 0, y: 124, w: 46 },
    { x: 58, y: 124, w: 46 },
    { x: 134, y: 124, w: 60 },
  ];
  const edges = [
    [0, 1],
    [0, 2],
    [1, 3],
    [1, 4],
    [2, 5],
  ];
  const k = smooth(u);
  return (
    <g opacity={clamp(u * 1.5)} transform={`translate(${x}, ${y}) scale(${0.6 + 0.4 * k})`}>
      {edges.map(([a, b], i) => (
        <line key={i} x1={nodes[a].x + nodes[a].w / 2} y1={nodes[a].y + 30} x2={nodes[b].x + nodes[b].w / 2} y2={nodes[b].y} stroke={MARK.render} strokeWidth={2.5} opacity={0.7} />
      ))}
      {nodes.map((n, i) => (
        <rect key={i} x={n.x} y={n.y} width={n.w} height={30} rx={7} fill="#12233a" stroke={MARK.render} strokeWidth={2.5} />
      ))}
    </g>
  );
}

/** The claw that would pick what to keep. */
function Claw({ x, y, open, opacity }: { x: number; y: number; open: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const a = 0.35 + 0.35 * open;
  return (
    <g opacity={opacity} stroke="#c3ccd6" strokeWidth={6} strokeLinecap="round" fill="none">
      <line x1={x} y1={-20} x2={x} y2={y - 26} />
      <rect x={x - 26} y={y - 34} width={52} height={22} rx={8} fill="#2a3642" strokeWidth={4} />
      <path d={`M ${x - 18} ${y - 12} q ${-40 * a} 30 ${-6} ${62}`} />
      <path d={`M ${x + 18} ${y - 12} q ${40 * a} 30 ${6} ${62}`} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const sc = scene;
  const t = s.get(sc.clock);
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);

  // — the tape —
  const tapeY = s.get(sc.tapeY);
  const wind = s.get(sc.wind);
  const reelIn = s.get(sc.reelIn);
  const reelMove = s.get(sc.reelMove);
  const shift = s.get(sc.shift);
  const windShift = smooth(wind) * (TAPE_W + 40);
  const REEL_A = { x: TAPE_X - 40, y: tapeY + TAPE_H / 2, r: 30 + 60 * smooth(wind) };
  const REEL_B = { x: 450, y: 250, r: 150 };
  const reel = {
    x: lerp(REEL_A.x, REEL_B.x, smooth(reelMove)),
    y: lerp(REEL_A.y, REEL_B.y, smooth(reelMove)),
    r: lerp(REEL_A.r, REEL_B.r, smooth(reelMove)),
  };
  const tapeW = Math.max(0, TAPE_W - windShift);
  const cy = tapeY + TAPE_H / 2 - 4;

  const lit = s.get(sc.lit);
  const litU = s.get(sc.litU);
  const litKind = KIND_OF_LIT[Math.round(lit)];
  const ff = s.get(sc.failFlash);

  // marks
  const markNodes: ReactNode[] = [];
  const markX: number[] = [];
  MARKS.forEach((m, i) => {
    const x = FIRST + i * SP - windShift;
    markX.push(x);
    if (t < sc.land[i]) return;
    if (x < (reelIn > 0.01 ? REEL_A.x + REEL_A.r * 0.6 : TAPE_X - 20)) return;
    const fresh = 1 - clamp((t - sc.land[i]) / 0.7);
    const isLit = litU > 0.01 && (litKind === 'all' || litKind === m.kind) ? litU : 0;
    const rise = isLit * 10;
    const dim = litU > 0.01 && litKind !== 'all' && litKind !== m.kind ? 1 - 0.7 * litU : 1;
    if (m.kind === 'fail') {
      const w = 56;
      const h = 100;
      markNodes.push(
        <g key={i} opacity={dim}>
          <Glow x={x} y={cy} r={80 + ff * 60} color={FAIL} opacity={0.5 + ff + isLit} />
          <rect x={x - w / 2} y={cy - h / 2 - rise} width={w} height={h} rx={8} fill="#3a1110" stroke={FAIL} strokeWidth={5} />
          <Cross x={x} y={cy - rise} r={12} />
        </g>,
      );
    } else {
      markNodes.push(<Tick key={i} x={x} cy={cy - rise} h={80} w={16} color={MARK[m.kind]} glow={Math.max(fresh, isLit)} opacity={dim} />);
    }
  });

  // the dot in flight, from the window to the tape
  const flights: ReactNode[] = [];
  MARKS.forEach((m, i) => {
    const L = sc.land[i];
    if (t < L - FLIGHT || t >= L) return;
    const u = (t - (L - FLIGHT)) / FLIGHT;
    const x0 = WIN.x + WIN.w * 0.45;
    const y0 = WIN.y + WIN.h;
    const x1 = FIRST + i * SP;
    const x = lerp(x0, x1, u);
    const y = lerp(y0, cy, u * u) - Math.sin(u * Math.PI) * 40;
    const c = MARK[m.kind];
    flights.push(
      <g key={i}>
        <Glow x={x} y={y} r={34} color={c} />
        <circle cx={x} cy={y} r={9} fill={c} />
      </g>,
    );
  });

  // — the command line —
  const cmdIdx = Math.round(s.get(sc.cmdIdx));
  const cmd = COMMANDS[cmdIdx];
  const shown = typed(cmd, s.get(sc.cmdType));
  const mv = smooth(s.get(sc.cmdMove));
  const size = lerp(54, 36, mv);
  const fullW = monoW(size, cmd.length + 2);
  const cx0 = 640 - fullW / 2;
  const cmdX = lerp(cx0, 60, mv);
  const cmdY = lerp(190, 120, mv);
  const boxU = s.get(sc.cmdBox);
  const cmdOp = s.get(sc.cmdOp);
  const sp = cmd.indexOf(' ');
  const verb = sp < 0 ? shown : shown.slice(0, sp);
  const rest = sp < 0 ? '' : shown.slice(sp);
  const caret = Math.sin(t * 6) > 0 ? 1 : 0.2;
  const stampTag = clamp(s.get(sc.stamps) * 3) * (1 - s.get(sc.l3Out));

  // — window —
  const winU = s.get(sc.win);
  const pageVar = Math.round(s.get(sc.pageVar));
  const bar = windowBar(WIN.h);
  const content = { x: WIN.x + 14, y: WIN.y + bar + 10, w: WIN.w - 28, h: WIN.h - bar - 20 };
  const flashBorder = mixHex('#e8eef2', FAIL_LIT, ff);

  // — labels above the marks —
  const lblY = tapeY - 20; // row 1, just above the tape
  const lblY2 = tapeY - 52; // row 2
  const actLbl = s.get(sc.actLbl);
  const l3 = 1 - s.get(sc.l3Out);
  const stampsU = s.get(sc.stamps);
  const br = s.get(sc.brackets);
  const ACT_NAMES = ['click', 'fill', 'key press'];

  // claw
  const clawU = s.get(sc.claw);
  const clawX = s.get(sc.clawX);
  const clawY = lerp(-60, tapeY - 34, smooth(clawU));

  // reel ending
  const question = s.get(sc.question);
  const tailX0 = reel.x + reel.r * 0.2;
  const tailX1 = lerp(tailX0, 820, smooth(reelMove));

  return (
    <g>
      <CastDefs />

      {/* the tape, which slides left into the reel at the end */}
      <g opacity={s.get(sc.tapeIn)}>
        {s.get(sc.tapeGlow) > 0.01 && (
          <rect x={TAPE_X - 80} y={tapeY - 14} width={TAPE_W + 94} height={TAPE_H + 28} rx={18} fill="none" stroke={TAPE_LIT} strokeWidth={8} opacity={0.35 * s.get(sc.tapeGlow)} />
        )}
        {tapeW > 2 && (
          <Tape x={TAPE_X} y={tapeY} w={tapeW} h={TAPE_H} scroll={-shift * 9 - windShift} rec={1 - reelIn} pulse={pulse} head={reelIn < 0.99} opacity={1} clipId={`${ID}-tape`} />
        )}
        <Txt x={TAPE_X} y={tapeY - 22} size={28} anchor="start" color={TAPE_LIT} opacity={s.get(sc.tapeName) * (1 - s.get(sc.everyLabel)) * (shift < 0.5 ? 1 : 0)}>
          the tape
        </Txt>
      </g>
      {markNodes}

      {/* the reel the run winds into, and its tail */}
      {reelIn > 0.01 && (
        <g>
          {reelMove > 0.01 && (
            <g opacity={smooth(reelMove)}>
              <rect x={tailX0} y={reel.y + reel.r - 46} width={Math.max(0, tailX1 - tailX0)} height={46} fill={`url(#agent-browser-replay-tape-tape)`} stroke={TAPE_LIT} strokeWidth={2.5} />
            </g>
          )}
          <Reel x={reel.x} y={reel.y} r={reel.r} spin={s.get(sc.spin)} wound={0.25 + 0.75 * smooth(wind)} opacity={smooth(reelIn)} />
        </g>
      )}

      {/* the command line */}
      {boxU > 0.01 && cmdOp > 0.01 && (
        <g opacity={boxU * cmdOp}>
          <rect x={cmdX - 24} y={cmdY - size * 1.05} width={fullW + 48 + size * 0.6} height={size * 1.6} rx={size * 0.36} fill="#0b141b" stroke="#3a4a58" strokeWidth={2} />
          <text x={cmdX} y={cmdY} fontSize={size} fontFamily={MONO} fontWeight={700}>
            <tspan fill={TAPE_LIT}>{'› '}</tspan>
            <tspan fill={INK}>{verb}</tspan>
            <tspan fill="#9fb3c2">{rest}</tspan>
            <tspan fill={TAPE_LIT} opacity={caret}>
              ▍
            </tspan>
          </text>
          <Txt x={lerp(cmdX + fullW + 24 + size * 0.6, cmdX - 24, mv)} y={cmdY + size * 1.05 + 30} size={22} anchor={mv > 0.5 ? 'start' : 'end'} color={DIM} weight={600} opacity={s.get(sc.exampleTag) * (1 - stampTag) * Math.abs(1 - 2 * mv)}>
            commands: an example
          </Txt>
          <Txt x={cmdX - 24} y={cmdY + size * 1.05 + 30} size={22} anchor="start" color={DIM} weight={600} opacity={s.get(sc.exampleTag) * stampTag}>
            commands and timestamps: an example
          </Txt>
        </g>
      )}

      {/* the browser window the commands run in */}
      {winU > 0.01 && (
        <g opacity={winU} transform={`translate(0, ${(1 - smooth(winU)) * -20})`}>
          <BrowserWindow x={WIN.x} y={WIN.y} w={WIN.w} h={WIN.h} border={flashBorder} glow={ff} glowColor={FAIL_LIT}>
            <PageSketch {...content} fill={s.get(sc.pageFill)} variant={pageVar} />
            {ff > 0.02 && <Cross x={content.x + content.w / 2} y={content.y + content.h / 2} r={34} opacity={ff} />}
          </BrowserWindow>
          <TreeSketch x={WIN.x - 240} y={WIN.y + 34} u={s.get(sc.tree)} />
          <Txt x={WIN.x - 140} y={WIN.y + 22} size={24} color={MARK.render} opacity={s.get(sc.tree)}>
            accessibility tree
          </Txt>
        </g>
      )}
      {flights}

      {/* line 1 */}
      <Txt x={FIRST - 40} y={lblY} size={28} anchor="start" color={INK} opacity={s.get(sc.everyLabel)}>
        every command → an event
      </Txt>
      {/* line 2: the two kinds */}
      <Txt x={markX[0]} y={lblY2} size={28} color={MARK.nav} opacity={s.get(sc.lblNav)}>
        navigation
      </Txt>
      <Txt x={markX[1]} y={lblY} size={28} color={MARK.render} opacity={s.get(sc.lblRender)}>
        render
      </Txt>
      {/* line 3: click, fill, key press, with timestamps and brackets */}
      {[0, 1, 2].map((k) => {
        const a = clamp(actLbl - k) * l3;
        if (a <= 0.01) return null;
        const xa = markX[2 + k * 2];
        const xr = markX[3 + k * 2];
        const st = clamp(stampsU * 3 - k) * l3;
        const b = clamp(br * 1.4 - k * 0.2) * l3;
        const by = cy + 38;
        return (
          <g key={k}>
            <Txt x={(xa + xr) / 2} y={lblY2} size={28} color={MARK.act} opacity={a}>
              {ACT_NAMES[k]}
            </Txt>
            <Txt x={xa} y={lblY} size={22} color={INK} weight={600} mono opacity={st}>
              {STAMPS[k]}
            </Txt>
            {b > 0.01 && (
              <path d={`M ${xa} ${by - 6} L ${xa} ${by} L ${lerp(xa, xr, b)} ${by} ${b > 0.98 ? `L ${xr} ${by - 6}` : ''}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.9} />
            )}
          </g>
        );
      })}
      {/* line 4: the failure */}
      <Txt x={markX[11] - 10} y={lblY} size={28} color={FAIL_LIT} opacity={s.get(sc.failLbl)}>
        request failed
      </Txt>

      {/* line 5: nobody picks; everything is kept */}
      <Claw x={640} y={clawY} open={1 - s.get(sc.clawX) * 0.5} opacity={clamp(clawU * 3)} />
      {clawX > 0.01 && clawU > 0.05 && (
        <Cross x={640} y={clawY + 4} r={44} width={9} opacity={clamp(clawU * 3)} />
      )}
      <Txt x={720} y={Math.max(70, clawY - 20)} size={32} anchor="start" opacity={s.get(sc.nobody)}>
        nobody picked
      </Txt>
      {(() => {
        const k = Math.round(s.get(sc.slot));
        if (!k || litU <= 0.01) return null;
        return (
          <Txt x={640} y={tapeY + TAPE_H + 64} size={k === 5 ? 36 : 34} color={SLOT_COLOR[k]} weight={700} opacity={litU}>
            {SLOT_TEXT[k]}
          </Txt>
        );
      })()}

      {/* line 6: one run; how does it end? */}
      <Txt x={reel.x} y={reel.y + reel.r + 56} size={34} color={INK} opacity={s.get(sc.oneRun)}>
        one run, start to finish
      </Txt>
      {question > 0.01 && (
        <g>
          <Glow x={950} y={REEL_B.y + REEL_B.r - 80} r={120} color={TAPE_LIT} opacity={question * (0.6 + 0.4 * pulse)} />
          <text x={950} y={REEL_B.y + REEL_B.r - 26} fontSize={180 * (0.8 + 0.2 * smooth(question)) * (1 + 0.04 * bump((t * 1.2) % 1))} fontFamily="ui-sans-serif, system-ui" fontWeight={900} textAnchor="middle" fill={REC} opacity={question}>
            ?
          </text>
        </g>
      )}
      <Txt x={950} y={REEL_B.y + REEL_B.r + 56} size={32} color={INK} opacity={s.get(sc.howEnd)}>
        how does it end?
      </Txt>
      {s.get(sc.next) > 0.01 && (
        <g opacity={s.get(sc.next)} transform={`translate(${(1 - s.get(sc.next)) * -20}, 0)`}>
          <path d={`M 1070 ${REEL_B.y + 40} L 1200 ${REEL_B.y + 40}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <path d={`M 1184 ${REEL_B.y + 24} L 1204 ${REEL_B.y + 40} L 1184 ${REEL_B.y + 56}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <Txt x={1136} y={REEL_B.y + 8} size={28} color={INK}>
            next: close
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
