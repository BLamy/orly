// The Work Ledger, chapter 1: a chat tape fills and is squeezed, while a warm-white task board beside it takes the
// plan, splits into the coordinator's half and the runtime's half, is locked and unlocked, is copied back into the
// chat, and ends fully resolved in front of a finish gate that checks only two things.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BAD,
  CastDefs,
  CheckMark,
  Coordinator,
  CRIMSON,
  CRIMSON_LIT,
  CrossMark,
  DIM,
  Envelope,
  Gear,
  INK,
  INK_DARK,
  INK_SOFT,
  MONO,
  MiniBoard,
  OK,
  PAPER_SHADE,
  PaperCard,
  Padlock,
  RESEARCHER,
  SLATE,
  SLATE_LIT,
  SessionCard,
  Tag,
  Txt,
  UI,
  VERIFIER,
  clamp,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const P = 'apodex-work-ledger-1';

// ---------------------------------------------------------------------------
// The chat tape: bars stacked from the bottom up, newest at the bottom.
// ---------------------------------------------------------------------------
type Kind = 'goal' | 'msg' | 'tool' | 'board';
interface Bar {
  kind: Kind;
  at: number;
  wf: number; // width as a share of the tape
  c1: boolean; // squeezed by the first compaction
}
const H: Record<Kind, number> = { goal: 46, msg: 12, tool: 28, board: 70 };
const GAP = 6;
const SUM_H = 20;
const TAPE_BOTTOM = 524;
const LIMIT_Y = 128;
const WIDE = { cx: 640, w: 420 };
const NARROW = { cx: 160, w: 190 };

const L0 = [2.7, 3.2, 3.7, 4.2, 4.6, 5.0];
const BARS: Bar[] = [];
const add = (kind: Kind, at: number, wf: number, c1 = false) => BARS.push({ kind, at, wf, c1 });
add('goal', 0.05, 1, true);
const msgW = [0.62, 0.8, 0.55, 0.72, 0.9, 0.66, 0.78, 0.58, 0.84, 0.7, 0.6, 0.76, 0.68, 0.86, 0.64];
let mi = 0;
for (const at of L0) add('msg', at, msgW[mi++ % msgW.length], true);
// line 1: tool results arrive, messages accumulate
add('tool', voice.on(1, 'Tool'), 1, true);
add('tool', voice.on(1, 'results') + 0.15, 0.95, true);
add('msg', voice.on(1, 'arrive') + 0.25, msgW[mi++ % msgW.length]);
add('tool', voice.on(1, 'messages'), 1);
add('msg', voice.on(1, 'accumulate') - 0.15, msgW[mi++ % msgW.length]);
add('tool', voice.on(1, 'accumulate') + 0.25, 0.92);
add('msg', voice.on(1, 'and'), msgW[mi++ % msgW.length]);
add('tool', voice.on(1, 'eventually'), 1);
add('msg', voice.on(1, 'old'), msgW[mi++ % msgW.length]);
add('msg', voice.on(1, 'context'), msgW[mi++ % msgW.length]);
// a quiet trickle while the board is discussed
add('msg', voice.on(4, 'runtime'), msgW[mi++ % msgW.length]);
// line 8: one message per turn, then the board copy
const TURN_AT = [0, 1, 2, 3, 4].map((k) => voice.on(8, 'Every') + 0.05 + k * 0.48);
for (const at of TURN_AT) add('msg', at, msgW[mi++ % msgW.length]);
const COPY_AT = voice.on(8, 'puts');
add('board', COPY_AT + 0.25, 0.92);
const COPY_I = BARS.length - 1;
const GOAL_TEXT = 'Goal: find why checkout is slow';

// ---------------------------------------------------------------------------
// The task board, in its own coordinates (720 wide), placed by a transform.
// ---------------------------------------------------------------------------
const BW = 720;
const ROW0 = 110;
const ROW_H = 60;
const ROWS = [
  { id: 't1', desc: 'Read the logs' },
  { id: 't2', desc: 'Trace the slow query' },
  { id: 't3', desc: 'Check the last deploy' },
  { id: 't4', desc: 'Write the summary' },
  { id: 't5', desc: 'Check the cache' },
];
const COL_RES = 480;
const COL_ST = 640;
const SEAM = 562;
const EXPAND = 140; // extra height of row t2 while its fields are read
const RES_NAMES = ['', 'open', 'resolved', 'cancelled'];
const FIN_COLS = { res: 300, st: 462, seam: 382, w: 410 };
/** when each row's resolution / status changed, so its word can show for a moment */
const RES_CHANGES: number[][] = [[], [], [], [], []];
const ST_CHANGES: number[][] = [[], [], [], [], []];
const fresh = (changes: number[], t: number): number => {
  let v = 0;
  for (const c of changes) if (t >= c) v = Math.max(v, clamp(1 - (t - c - 2.6) / 0.5));
  return v;
};
const ST_NAMES = ['', 'queued', 'running', 'reported'];
const ST_COLORS = ['#000000', '#6b7a90', '#3d74c9', '#7c5cd6'];
const PLACE = {
  main: { x: 320, y: 96, k: 1 },
  right: { x: 1040 - BW * 0.85, y: 96, k: 0.85 },
  left: { x: 60, y: 112, k: 1 },
};

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel('cam', CAMERA_HOME);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0-1: the tape
  const goalLit = tl.channel('goalLit', 0);
  tl.tween(goalLit, 1, { at: voice.on(0, 'one objective') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(goalLit, 0, { at: voice.on(0, 'but'), dur: 0.8, ease: ease.move });
  const limit = tl.channel('limit', 0);
  tl.tween(limit, 1, { at: voice.on(1, 'messages'), dur: 0.6, ease: ease.enter });
  const limitHot = tl.channel('limitHot', 0);
  tl.tween(limitHot, 1, { at: voice.on(1, 'eventually'), dur: 0.4, ease: ease.enter });
  tl.tween(limitHot, 0, { at: voice.on(1, 'compacted') + 0.6, dur: 0.6, ease: ease.move });
  const c1 = tl.channel('c1', 0);
  tl.tween(c1, 1, { at: voice.on(1, 'compacted') - 0.05, dur: 0.9, ease: ease.move });
  const c1Label = tl.channel('c1Label', 0);
  tl.tween(c1Label, 1, { at: voice.on(1, 'compacted'), dur: 0.5, ease: ease.enter });
  tl.tween(c1Label, 0, { at: voice.on(2, 'plan'), dur: 0.4, ease: ease.move });
  const wideLabels = tl.channel('wideLabels', 1);
  tl.tween(wideLabels, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });

  // line 2: the board arrives, the plan moves onto it
  const tape = tl.channel('tape', 0); // 0 wide, 1 narrow
  tl.tween(tape, 1, { at: voice.at(2), dur: 1.0, ease: ease.move });
  const boardIn = tl.channel('boardIn', 0);
  tl.tween(boardIn, 1, { at: voice.at(2) + 0.1, dur: 1.0, ease: ease.move });
  const coordIn = tl.channel('coordIn', 0);
  tl.tween(coordIn, 1, { at: voice.on(2, 'Agent Team'), dur: 0.6, ease: ease.enter });
  const rowFly = tl.channel('rowFly', 0);
  tl.tween(rowFly, 1, { at: voice.on(2, 'moves the plan'), dur: 1.6, ease: ease.linear });
  const perRun = tl.channel('perRun', 0);
  tl.tween(perRun, 1, { at: voice.on(2, 'run-scoped'), dur: 0.5, ease: ease.pop });
  const divider = tl.channel('divider', 0);
  tl.tween(divider, 1, { at: voice.on(2, 'outside') - 0.05, dur: 0.8, ease: ease.draw });
  const outsideTag = tl.channel('outsideTag', 0);
  tl.tween(outsideTag, 1, { at: voice.on(2, 'outside'), dur: 0.5, ease: ease.enter });
  tl.tween(outsideTag, 0, { at: voice.on(3, 'stable'), dur: 0.5, ease: ease.move });
  tl.tween(perRun, 0, { at: voice.on(3, 'stable'), dur: 0.5, ease: ease.move });
  const leadAgent = tl.channel('leadAgent', 1);
  const focus = tl.channel('focus', 0); // row t2 is the subject
  tl.tween(focus, 1, { at: voice.at(3), dur: 0.3, ease: ease.enter });
  tl.tween(focus, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  const convName = tl.channel('convName', 1);
  tl.tween(convName, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(convName, 1, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  const gearName = tl.channel('gearName', 0);
  tl.tween(gearName, 1, { at: voice.on(4, 'runtime'), dur: 0.5, ease: ease.enter });
  tl.tween(gearName, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(gearName, 1, { at: voice.on(8, 'runtime'), dur: 0.5, ease: ease.enter });
  const ink = tl.channel('ink', 0); // the descriptions become ink lines once the columns are the point
  tl.tween(ink, 1, { at: voice.at(4), dur: 0.7, ease: ease.move });
  const ink5 = tl.channel('ink5', 0);
  tl.tween(ink5, 1, { at: voice.at(7), dur: 0.7, ease: ease.move });
  tl.tween(leadAgent, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });

  // line 3: row t2's fields
  const expand = tl.channel('expand', 0);
  tl.tween(expand, 1, { at: voice.at(3), dur: 0.8, ease: ease.move });
  tl.tween(expand, 0, { at: voice.at(4), dur: 0.8, ease: ease.move });
  const fields = tl.channel('fields', 0);
  tl.tween(fields, 1, { at: voice.on(3, 'stable identifier') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fields, 2, { at: voice.on(3, 'concrete description') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fields, 3, { at: voice.on(3, 'owners') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fields, 4, { at: voice.on(3, 'a group') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fields, 5, { at: voice.on(3, 'resolution') - 0.05, dur: 0.4, ease: ease.enter });

  // resolution and status of each row: 0 none, 1 open, 2 resolved, 3 cancelled / 0 none, 1 queued, 2 running, 3 reported
  const res: ChannelRef<number>[] = ROWS.map((_, i) => tl.channel(`res${i}`, 0));
  const st: ChannelRef<number>[] = ROWS.map((_, i) => tl.channel(`st${i}`, 0));
  const step = (ch: ChannelRef<number>, to: number, at: number) => {
    const row = res.indexOf(ch) >= 0 ? res.indexOf(ch) : st.indexOf(ch);
    (res.indexOf(ch) >= 0 ? RES_CHANGES : ST_CHANGES)[row].push(at);
    return tl.tween(ch, to, { at, dur: 0.35, ease: ease.enter });
  };
  const resAt = voice.on(3, 'resolution') - 0.05;
  step(res[1], 1, resAt);
  [0, 2, 3].forEach((i, k) => step(res[i], 1, resAt + 0.15 + k * 0.12));

  // line 4: the seam, the two owners, the status cycle
  const resHead = tl.channel('resHead', 0);
  tl.tween(resHead, 1, { at: voice.on(4, 'coordinator owns'), dur: 0.5, ease: ease.enter });
  const resGlow = tl.channel('resGlow', 0);
  tl.tween(resGlow, 1, { at: voice.on(4, 'semantic resolution'), dur: 0.5, ease: ease.enter });
  tl.tween(resGlow, 0, { at: voice.on(4, 'runtime'), dur: 0.6, ease: ease.move });
  const seam = tl.channel('seam', 0);
  tl.tween(seam, 1, { at: voice.on(4, 'runtime') - 0.1, dur: 0.8, ease: ease.draw });
  const stHead = tl.channel('stHead', 0);
  tl.tween(stHead, 1, { at: voice.on(4, 'runtime'), dur: 0.5, ease: ease.enter });
  const gearIn = tl.channel('gearIn', 0);
  tl.tween(gearIn, 1, { at: voice.on(4, 'runtime'), dur: 0.6, ease: ease.enter });
  const gearSpin = tl.channel('gearSpin', 0);
  step(st[1], 1, voice.on(4, 'queued') - 0.05);
  step(st[1], 2, voice.on(4, 'running') - 0.05);
  step(st[1], 3, voice.on(4, 'reported') - 0.05);
  tl.tween(gearSpin, 1, { at: voice.on(4, 'queued') - 0.1, dur: voice.after(4, 'reported') - voice.on(4, 'queued') + 0.1, ease: ease.linear });
  const neverTag = tl.channel('neverTag', 0);
  tl.tween(neverTag, 1, { at: voice.on(4, 'separately owns'), dur: 0.5, ease: ease.enter });
  tl.tween(neverTag, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });

  // line 5: planning mode
  tl.tween(st[1], 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  const banner = tl.channel('banner', 0);
  tl.tween(banner, 1, { at: voice.on(5, 'Planning mode') - 0.05, dur: 0.5, ease: ease.enter });
  const lock = tl.channel('lock', 0); // padlock drop
  tl.tween(lock, 1, { at: voice.on(5, 'keeps'), dur: 0.6, ease: ease.pop });
  const btns = tl.channel('btns', 0);
  tl.tween(btns, 1, { at: voice.on(5, 'keeps') + 0.05, dur: 0.5, ease: ease.enter });
  const cross1 = tl.channel('cross1', 0);
  tl.tween(cross1, 1, { at: voice.on(5, 'dispatch') - 0.05, dur: 0.35, ease: ease.pop });
  const cross2 = tl.channel('cross2', 0);
  tl.tween(cross2, 1, { at: voice.on(5, 'file mutation') - 0.05, dur: 0.35, ease: ease.pop });
  const emptyNote = tl.channel('emptyNote', 0);
  tl.tween(emptyNote, 1, { at: voice.on(5, 'until the board'), dur: 0.5, ease: ease.enter });
  tl.tween(emptyNote, 0, { at: voice.on(6, 'Finishing'), dur: 0.4, ease: ease.move });

  // line 6: execution opens, t5 joins
  const unlock = tl.channel('unlock', 0);
  tl.tween(unlock, 1, { at: voice.on(6, 'Finishing') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(lock, 0, { at: voice.on(6, 'opens') , dur: 0.6, ease: ease.move });
  const exec = tl.channel('exec', 0);
  tl.tween(exec, 1, { at: voice.on(6, 'opens execution') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cross1, 0, { at: voice.on(6, 'opens execution'), dur: 0.4, ease: ease.move });
  tl.tween(cross2, 0, { at: voice.on(6, 'opens execution') + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(btns, 0, { at: voice.on(6, 'while'), dur: 0.5, ease: ease.move });
  const execAt = voice.on(6, 'execution') + 0.2;
  step(st[0], 2, execAt);
  step(st[1], 2, execAt + 0.12);
  step(st[2], 1, execAt + 0.24);
  step(st[3], 1, execAt + 0.36);
  const t5 = tl.channel('t5', 0);
  tl.tween(t5, 1, { at: voice.on(6, 'absorb') - 0.1, dur: 0.8, ease: ease.move });
  step(res[4], 1, voice.on(6, 'absorb') + 0.6);
  step(st[4], 1, voice.on(6, 'subquestions'));
  const midRun = tl.channel('midRun', 0);
  tl.tween(midRun, 1, { at: voice.on(6, 'new subquestions'), dur: 0.5, ease: ease.enter });
  tl.tween(midRun, 0, { at: voice.on(7, 'process'), dur: 0.5, ease: ease.move });
  tl.tween(banner, 0, { at: voice.on(7, 'reported'), dur: 0.5, ease: ease.move });

  // line 7: reported is not resolved
  step(st[1], 3, voice.on(7, 'reported') - 0.05);
  const env = tl.channel('env', 0); // 0 away, 1 on the row, 2 at the coordinator
  tl.tween(env, 1, { at: voice.on(7, 'reported') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(env, 2, { at: voice.on(7, 'judges') - 0.3, dur: 0.6, ease: ease.move });
  const neq = tl.channel('neq', 0);
  tl.tween(neq, 1, { at: voice.on(7, 'does not resolve'), dur: 0.5, ease: ease.enter });
  const openPulse = tl.channel('openPulse', 0);
  tl.tween(openPulse, 1, { at: voice.on(7, 'does not resolve'), dur: voice.on(7, 'judges') - voice.on(7, 'does not resolve'), ease: ease.linear });
  const coordLit = tl.channel('coordLit', 0);
  tl.tween(coordLit, 1, { at: voice.on(7, 'judges') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(coordLit, 0, { at: voice.end(7) + 0.6, dur: 0.6, ease: ease.move });
  step(res[1], 2, voice.on(7, 'sufficient') - 0.05);
  tl.tween(neq, 0, { at: voice.at(8) + 0.4, dur: 0.5, ease: ease.move });

  // line 8: every 5 turns, a copy of the board goes back into the chat
  const shift = tl.channel('shift', 0); // board steps right and shrinks a little
  tl.tween(shift, 1, { at: voice.at(8) - 0.3, dur: 0.9, ease: ease.move });
  const turns = tl.channel('turns', 0);
  TURN_AT.forEach((at, k) => tl.tween(turns, k + 1, { at, dur: 0.2, ease: ease.enter }));
  const counterIn = tl.channel('counterIn', 0);
  tl.tween(counterIn, 1, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  const copy = tl.channel('copy', 0);
  tl.tween(copy, 1, { at: COPY_AT, dur: 1.1, ease: ease.move });
  const copyLabel = tl.channel('copyLabel', 0);
  tl.tween(copyLabel, 1, { at: voice.on(8, 'back into') , dur: 0.5, ease: ease.enter });
  const visLabel = tl.channel('visLabel', 0);
  tl.tween(visLabel, 1, { at: voice.on(8, 'plan stays'), dur: 0.5, ease: ease.enter });
  const c2 = tl.channel('c2', 0);
  tl.tween(c2, 1, { at: voice.on(8, 'older messages') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(turns, 0, { at: voice.after(8, 'compacted') + 0.1, dur: 0.4, ease: ease.move });

  // line 9: the gate
  const fin = tl.channel('fin', 0); // the tape leaves, the board moves left
  tl.tween(fin, 1, { at: voice.at(9), dur: 1.2, ease: ease.move });
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: voice.on(9, 'gate') - 0.05, dur: 0.7, ease: ease.move });
  const check1 = tl.channel('check1', 0);
  tl.tween(check1, 1, { at: voice.on(9, 'every item'), dur: 0.5, ease: ease.enter });
  const redOpen = tl.channel('redOpen', 0);
  tl.tween(redOpen, 1, { at: voice.on(9, 'every item') + 0.1, dur: 0.4, ease: ease.enter });
  const resolveAt = voice.on(9, 'resolved') - 0.05;
  [0, 3, 4].forEach((i, k) => step(res[i], 2, resolveAt + k * 0.14));
  step(res[2], 3, voice.on(9, 'cancelled') - 0.05);
  tl.tween(coordLit, 1, { at: resolveAt - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(coordLit, 0, { at: voice.after(9, 'cancelled') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(redOpen, 0, { at: voice.after(9, 'cancelled') - 0.1, dur: 0.4, ease: ease.move });
  const ok1 = tl.channel('ok1', 0);
  tl.tween(ok1, 1, { at: voice.after(9, 'cancelled') - 0.1, dur: 0.4, ease: ease.pop });
  const doubt = tl.channel('doubt', 0);
  tl.tween(doubt, 1, { at: voice.on(9, 'nobody checks'), dur: 0.6, ease: ease.enter });
  const check2 = tl.channel('check2', 0);
  tl.tween(check2, 1, { at: voice.on(9, 'gate just wants') - 0.05, dur: 0.5, ease: ease.enter });
  const ver = tl.channel('ver', 0);
  tl.tween(ver, 1, { at: voice.on(9, 'verif') - 0.1, dur: 0.6, ease: ease.move });
  const ok2 = tl.channel('ok2', 0);
  tl.tween(ok2, 1, { at: voice.on(9, 'done some work') - 0.05, dur: 0.4, ease: ease.pop });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.after(9, 'work') - 0.05, dur: 0.9, ease: ease.move });

  return {
    tl, cam, clock, leadAgent, ink, ink5, focus, convName, gearName, goalLit, limit, limitHot, c1, c1Label, wideLabels, tape, boardIn, coordIn, rowFly, perRun, divider,
    outsideTag, expand, fields, res, st, resHead, resGlow, seam, stHead, gearIn, gearSpin, neverTag, banner, lock, btns,
    cross1, cross2, emptyNote, unlock, exec, t5, midRun, env, neq, openPulse, coordLit, shift, turns, counterIn, copy,
    copyLabel, visLabel, c2, fin, gate, check1, redOpen, ok1, doubt, check2, ver, ok2, open,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
interface Placed {
  x: number;
  y: number;
  k: number;
}
function boardPlace(s: SceneState): Placed {
  const sh = smooth(s.get(scene.shift));
  const fin = smooth(s.get(scene.fin));
  const inn = s.get(scene.boardIn);
  const a = PLACE.main;
  let x = lerp(a.x, PLACE.right.x, sh);
  let y = a.y;
  let k = lerp(1, PLACE.right.k, sh);
  x = lerp(x, PLACE.left.x, fin);
  y = lerp(y, PLACE.left.y, fin);
  k = lerp(k, PLACE.left.k, fin);
  x += (1 - inn) * 1000;
  return { x, y, k };
}

interface TapeRect {
  i: number;
  x: number;
  y: number;
  w: number;
  h: number;
  op: number;
  kind: Kind | 'sum';
}
function tapeLayout(s: SceneState): { rects: TapeRect[]; cx: number; w: number; sumY: number } {
  const t = s.get(scene.clock);
  const u = smooth(s.get(scene.tape));
  const cx = lerp(WIDE.cx, NARROW.cx, u);
  const w = lerp(WIDE.w, NARROW.w, u);
  const q1 = s.get(scene.c1);
  const q2 = s.get(scene.c2);
  const rects: TapeRect[] = [];
  let y = TAPE_BOTTOM;
  for (let i = BARS.length - 1; i >= 0; i--) {
    const b = BARS[i];
    const app = smooth((t - b.at) / 0.45);
    if (app <= 0) continue;
    const sq = i === COPY_I ? 0 : Math.max(b.c1 ? q1 : 0, q2);
    const keep = 1 - sq;
    const hh = H[b.kind] * keep;
    const slot = (H[b.kind] + GAP) * app * keep;
    if (slot < 0.3) continue;
    y -= slot;
    const bw = w * b.wf;
    rects.push({ i, x: cx - w / 2 + (1 - app) * 50, y, w: bw, h: Math.max(0, hh * Math.min(1, app * 1.4)), op: app * lerp(1, 0.3, sq), kind: b.kind });
  }
  const sumOn = Math.max(q1, q2 > 0 ? 1 : 0);
  let sumY = y;
  if (q1 > 0) {
    const slot = (SUM_H + GAP) * smooth(q1);
    y -= slot;
    sumY = y;
    rects.push({ i: -1, x: cx - w / 2, y, w, h: SUM_H * smooth(q1), op: sumOn, kind: 'sum' });
  }
  return { rects, cx, w, sumY: sumY + SUM_H / 2 };
}

function Tape({ s, op }: { s: SceneState; op: number }) {
  if (op <= 0.01) return null;
  const { rects, cx, w } = tapeLayout(s);
  const u = smooth(s.get(scene.tape));
  const goalLit = s.get(scene.goalLit);
  const lim = s.get(scene.limit);
  const hot = s.get(scene.limitHot);
  const copyU = s.get(scene.copy);
  const wideL = s.get(scene.wideLabels);
  const c1 = s.get(scene.c1);
  const c1L = s.get(scene.c1Label);
  const goal = rects.find((r) => r.kind === 'goal');
  const sum = rects.find((r) => r.kind === 'sum');
  const done = [1];
  return (
    <g opacity={op}>
      {/* the column the chat lives in */}
      <rect x={cx - w / 2 - 12} y={LIMIT_Y - 18} width={w + 24} height={TAPE_BOTTOM - LIMIT_Y + 30} rx={14} fill={SLATE} fillOpacity={0.07} stroke={SLATE} strokeOpacity={0.35} strokeWidth={1.5} />
      {lim > 0.01 && (
        <g opacity={lim}>
          <line x1={cx - w / 2 - 22} x2={cx + w / 2 + 22} y1={LIMIT_Y} y2={LIMIT_Y} stroke={BAD} strokeWidth={3 + hot * 2} strokeDasharray="10 6" />
          <Txt x={cx - w / 2 - 34} y={LIMIT_Y + 8} size={24} anchor="end" color={BAD} opacity={wideL}>
            context limit
          </Txt>
        </g>
      )}
      {rects.map((r) => {
        if (r.h < 0.5 || r.op <= 0.01) return null;
        if (r.kind === 'board') {
          if (copyU < 1) return null;
          return <MiniBoard key={r.i} p={P} x={r.x} y={r.y} w={r.w} h={r.h} opacity={r.op} done={done} />;
        }
        if (r.kind === 'sum') {
          return (
            <g key="sum" opacity={r.op}>
              <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={r.h / 2} fill={SLATE_LIT} />
              <rect x={r.x + 8} y={r.y + r.h * 0.38} width={r.w * 0.5} height={Math.max(1, r.h * 0.24)} rx={2} fill="#2b3444" opacity={0.6} />
            </g>
          );
        }
        if (r.kind === 'tool') {
          return (
            <g key={r.i} opacity={r.op}>
              <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={6} fill={`url(#${P}-hatch)`} stroke={SLATE_LIT} strokeOpacity={0.7} strokeWidth={1.5} />
            </g>
          );
        }
        if (r.kind === 'goal') {
          return (
            <g key={r.i} opacity={r.op}>
              <rect x={r.x - 4 * goalLit} y={r.y - 4 * goalLit} width={r.w + 8 * goalLit} height={r.h + 8 * goalLit} rx={12} fill={CRIMSON_LIT} opacity={0.35 * goalLit} />
              <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={10} fill="#3a4658" stroke={SLATE_LIT} strokeWidth={2} />
              <Txt x={r.x + r.w / 2} y={r.y + r.h / 2 + 8} size={22} color={INK} halo={false} opacity={(1 - u) * (1 - c1) * clamp(r.h / 30)}>
                {GOAL_TEXT}
              </Txt>
            </g>
          );
        }
        return <rect key={r.i} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.h / 2} fill={SLATE} opacity={r.op} />;
      })}
      {/* names */}
      <Txt x={lerp(cx - w / 2 - 26, cx, u)} y={lerp(TAPE_BOTTOM - 6, LIMIT_Y - 30, u)} size={lerp(28, 24, u)} anchor={u < 0.5 ? 'end' : 'middle'} color={SLATE_LIT} opacity={s.get(scene.convName)}>
        conversation
      </Txt>
      {goal && wideL > 0.01 && <Tag x={cx + w / 2 + 30} y={goal.y + goal.h / 2} text="an example" anchor="start" opacity={(1 - c1) * (1 - u)} />}
      {sum && c1L > 0.01 && (
        <g opacity={c1L}>
          <Txt x={cx + w / 2 + 30} y={sum.y + 18} size={30} anchor="start" color={INK}>
            compacted
          </Txt>
          <Txt x={cx + w / 2 + 30} y={sum.y + 50} size={24} anchor="start" color={DIM}>
            old messages squeezed
          </Txt>
        </g>
      )}
    </g>
  );
}

/** a chip on the paper: open / resolved / cancelled, or queued / running / reported */
function PaperChip({ x, y, v, kind, k = 1, ring = 0, redRing = 0, word = 1 }: { x: number; y: number; v: number; kind: 'res' | 'st'; k?: number; ring?: number; redRing?: number; word?: number }) {
  if (v <= 0.02) return null;
  const n = Math.round(v);
  const pop = 1 + 0.25 * Math.sin(Math.PI * clamp(Math.abs(v - n) * 2));
  const op = n === 0 ? clamp(v * 2) : 1;
  const idx = Math.max(1, n === 0 ? Math.ceil(v) : n);
  const w = kind === 'res' ? 150 : 140;
  const h = 38;
  let fill = '#fffaf0';
  let stroke = INK_SOFT;
  let text = INK_DARK;
  let label = kind === 'res' ? RES_NAMES[idx] : ST_NAMES[idx];
  if (kind === 'res') {
    if (idx === 2) {
      fill = '#2f9d63';
      stroke = '#1e7a4b';
      text = '#ffffff';
    } else if (idx === 3) {
      fill = '#9b927f';
      stroke = '#7d7462';
      text = '#ffffff';
    }
  } else {
    fill = ST_COLORS[idx];
    stroke = fill;
    text = '#ffffff';
  }
  if (kind === 'res' && idx === 2) label = 'resolved';
  return (
    <g opacity={op} transform={`translate(${x} ${y}) scale(${pop * k})`}>
      {ring > 0.01 && <rect x={-w / 2 - 6} y={-h / 2 - 6} width={w + 12} height={h + 12} rx={(h + 12) / 2} fill="none" stroke={CRIMSON} strokeWidth={3} opacity={ring} />}
      {redRing > 0.01 && <rect x={-w / 2 - 6} y={-h / 2 - 6} width={w + 12} height={h + 12} rx={(h + 12) / 2} fill="none" stroke="#d6334f" strokeWidth={4} opacity={redRing} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={2} />
      {word > 0.01 && (
        <text x={kind === 'res' && idx === 2 ? -10 : 0} y={8} fontSize={24} fontFamily={UI} fontWeight={700} textAnchor="middle" fill={text} opacity={word}>
          {label}
        </text>
      )}
      {kind === 'res' && idx === 2 && <CheckMark x={lerp(0, 56, word)} y={0} s={18} color="#ffffff" width={3.5} />}
      {kind === 'res' && idx === 3 && <line x1={-52} x2={52} y1={0} y2={0} stroke="#ffffff" strokeWidth={2} opacity={0.8} />}
      {kind === 'st' && idx === 2 && word < 0.99 && <path d="M-6,-9 L9,0 L-6,9 Z" fill="#ffffff" opacity={1 - word} />}
      {kind === 'res' && idx === 1 && word < 0.99 && <circle cx={0} cy={0} r={8} fill="none" stroke={INK_SOFT} strokeWidth={2.5} opacity={1 - word} />}
      {kind === 'st' && idx === 1 && word < 0.99 && (
        <g opacity={1 - word}>
          {[-12, 0, 12].map((dx) => (
            <circle key={dx} cx={dx} cy={0} r={3.5} fill="#ffffff" />
          ))}
        </g>
      )}
      {kind === 'st' && idx === 3 && word < 0.99 && <rect x={-11} y={-7} width={22} height={14} rx={2} fill="none" stroke="#ffffff" strokeWidth={2.2} opacity={1 - word} />}
    </g>
  );
}

function rowY(i: number, ex: number): number {
  // centre of row i in board coordinates; t2 (i = 1) can be expanded
  const base = ROW0 + i * ROW_H;
  if (i === 1) return base + (EXPAND * ex) / 2 - ((EXPAND * ex) / 2) * 0; // its top stays, its centre moves with height
  return base + (i > 1 ? EXPAND * ex : 0);
}

function Board({ s, at }: { s: SceneState; at: Placed }) {
  const ex = smooth(s.get(scene.expand));
  const fields = s.get(scene.fields);
  const fly = s.get(scene.rowFly);
  const t5 = s.get(scene.t5);
  const resHead = s.get(scene.resHead);
  const resGlow = s.get(scene.resGlow);
  const seam = s.get(scene.seam);
  const stHead = s.get(scene.stHead);
  const lockV = s.get(scene.lock);
  const unlock = s.get(scene.unlock);
  const emptyNote = s.get(scene.emptyNote);
  const midRun = s.get(scene.midRun);
  const pulse = s.get(scene.openPulse);
  const redOpen = s.get(scene.redOpen);
  const fin = smooth(s.get(scene.fin));
  const t = s.get(scene.clock);
  const nRows = 4 + smooth(t5);
  const height = ROW0 - 30 + ROW_H * nRows + 18 + EXPAND * ex;
  const ink = s.get(scene.ink);
  const ink5 = s.get(scene.ink5);
  const scrib = 1 - smooth(fin * 2.5);
  const focus = s.get(scene.focus);
  const allRes = s.get(scene.check1);
  const colRes = lerp(COL_RES, FIN_COLS.res, fin);
  const colSt = lerp(COL_ST, FIN_COLS.st, fin);
  const seamX = lerp(SEAM, FIN_COLS.seam, fin);
  const bw = lerp(BW, FIN_COLS.w, fin);
  return (
    <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`}>
      <PaperCard p={P} x={0} y={0} w={bw} h={height} />
      {fin < 0.99 && (
        <text x={30} y={50} fontSize={34} fontFamily={UI} fontWeight={800} fill={INK_DARK} opacity={1 - fin}>
          Task board
        </text>
      )}
      {/* column heads */}
      {resHead > 0.01 && (
        <g opacity={resHead}>
          {resGlow > 0.01 && <rect x={colRes - 82} y={8} width={164} height={height - 16} rx={12} fill={CRIMSON} opacity={0.1 * resGlow} />}
          <rect x={colRes - 64} y={50} width={16} height={16} rx={4} fill={CRIMSON} opacity={1 - fin} />
          <text x={colRes} y={36} fontSize={24} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={INK_DARK} letterSpacing={1}>
            RESOLUTION
            <tspan x={colRes + 8} dy={29} fontSize={22} fontWeight={700} fill={CRIMSON} letterSpacing={0} fillOpacity={1 - fin}>
              coordinator
            </tspan>
          </text>
        </g>
      )}
      {seam > 0.01 && fin < 0.99 && <line x1={seamX} x2={seamX} y1={14} y2={14 + (height - 28) * seam} stroke={INK_SOFT} strokeWidth={2.5} strokeDasharray="7 5" opacity={1 - fin} />}
      {stHead > 0.01 && fin < 0.99 && (
        <g opacity={stHead * (1 - fin)}>
          <Gear x={colSt - 48} y={58} r={9} rot={t * 40} color="#3d4a5e" />
          <text x={colSt} y={36} fontSize={24} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={INK_DARK} letterSpacing={1}>
            STATUS
            <tspan x={colSt + 8} dy={29} fontSize={22} fontWeight={700} fill="#3d4a5e" letterSpacing={0}>
              runtime
            </tspan>
          </text>
        </g>
      )}
      <line x1={18} x2={bw - 18} y1={78} y2={78} stroke={PAPER_SHADE} strokeWidth={2} />
      {ROWS.map((r, i) => {
        const land = i < 4 ? clamp(fly * 5 - i * 1.1) : t5;
        if (land <= 0.01) return null;
        const yc = rowY(i, ex);
        const isT2 = i === 1;
        const dim = isT2 ? 0 : ex;
        const yTop = ROW0 + i * ROW_H - ROW_H / 2 + (i > 1 ? EXPAND * ex : 0);
        const rowH = ROW_H + (isT2 ? EXPAND * ex : 0);
        const slideX = i === 4 ? (1 - t5) * 120 : 0;
        const ry = isT2 ? lerp(yc, yTop + 60, ex) : yc;
        const resV = s.get(scene.res[i]);
        const stV = s.get(scene.st[i]);
        const isOpen = Math.round(resV) === 1;
        return (
          <g key={r.id} opacity={i < 4 ? smooth(land * 1.5 - 0.5) : t5} transform={`translate(${slideX} 0)`}>
            {i > 0 && <line x1={22} x2={bw - 22} y1={yTop} y2={yTop} stroke={PAPER_SHADE} strokeWidth={1.2} />}
            {isT2 && ex > 0.01 && <rect x={10} y={yTop + 4} width={BW - 20} height={rowH - 8} rx={12} fill="#fff7e4" stroke={RESEARCHER.color} strokeOpacity={0.5 * ex} strokeWidth={2} />}
            {(() => {
              const words = i === 4 ? 1 - ink5 : 1 - ink;
              const lines = (1 - words) * scrib;
              const len = r.desc.length * 13.4;
              const descOp = words * (isT2 && ex > 0.5 ? clamp(fields - 1) * 0.6 + 0.4 : 1);
              return (
                <g>
                  <text x={30} y={ry + 10} fontSize={isT2 ? lerp(28, 36, ex) : 28} fontFamily={MONO} fontWeight={800} fill={isT2 && fields >= 0.5 && fields < 1.5 ? CRIMSON : INK_DARK}>
                    {r.id}
                    {words > 0.01 && (
                      <tspan x={isT2 ? lerp(90, 104, ex) : 90} dy={-1} fontSize={isT2 ? lerp(26, 28, ex) : 26} fontFamily={UI} fontWeight={600} fill={INK_DARK} fillOpacity={descOp}>
                        {r.desc}
                      </tspan>
                    )}
                  </text>
                  {lines > 0.01 && (
                    <g opacity={lines}>
                      <rect x={90} y={ry - 7} width={len * 0.55} height={10} rx={5} fill={INK_SOFT} opacity={0.35} />
                      <rect x={96 + len * 0.55} y={ry - 7} width={len * 0.38} height={10} rx={5} fill={INK_SOFT} opacity={0.35} />
                    </g>
                  )}
                </g>
              );
            })()}
            {/* the fields of t2 */}
            {isT2 && ex > 0.01 && (
              <g opacity={ex}>
                <FieldLabel x={30} y={yTop + 26} text="id" on={clamp(fields)} />
                <FieldLabel x={104} y={yTop + 26} text="description" on={clamp(fields - 1)} />
                <FieldLabel x={104} y={yTop + 104} text="owners" on={clamp(fields - 2)} />
                <FieldLabel x={300} y={yTop + 104} text="group" on={clamp(fields - 3)} />
                <FieldLabel x={COL_RES} y={yTop + 26} text="resolution" on={clamp(fields - 4)} anchor="middle" />
                {fields > 2.02 && (
                  <g opacity={clamp(fields - 2)}>
                    <rect x={104} y={yTop + 116} width={168} height={38} rx={19} fill={RESEARCHER.color} />
                    <circle cx={124} cy={yTop + 135} r={8} fill="#ffffff" opacity={0.8} />
                    <text x={140} y={yTop + 143} fontSize={22} fontFamily={UI} fontWeight={700} fill="#ffffff">
                      researcher
                    </text>
                  </g>
                )}
                {fields > 3.02 && (
                  <g opacity={clamp(fields - 3)}>
                    <rect x={300} y={yTop + 116} width={130} height={38} rx={19} fill="#5b6678" />
                    <text x={365} y={yTop + 143} fontSize={22} fontFamily={UI} fontWeight={700} textAnchor="middle" fill="#ffffff">
                      database
                    </text>
                  </g>
                )}
              </g>
            )}
            <PaperChip x={colRes} y={ry} v={resV} kind="res" ring={isT2 && isOpen && pulse > 0 && pulse < 1 ? 0.65 + 0.35 * Math.sin(pulse * Math.PI * 10) : 0} redRing={isOpen ? redOpen : 0} word={Math.max(isT2 ? focus : 0, allRes, fresh(RES_CHANGES[i], t))} />
            {fin < 0.99 && (
              <g opacity={1 - fin}>
                <PaperChip x={colSt} y={ry} v={stV} kind="st" word={Math.max(isT2 ? focus : 0, fresh(ST_CHANGES[i], t))} />
              </g>
            )}
            {dim > 0.01 && <rect x={6} y={yTop + 2} width={bw - 12} height={ROW_H - 4} fill="#efe6d4" opacity={0.72 * dim} />}
          </g>
        );
      })}
      {/* planning-mode lock over the board */}
      {lockV > 0.01 && (
        <g opacity={clamp(lockV)}>
          <rect x={0} y={0} width={BW} height={height} rx={16} fill="#1a1420" opacity={0.42 * clamp(lockV)} />
          <g transform={`translate(0 ${(1 - clamp(lockV)) * -60})`}>
            <Padlock x={BW / 2} y={height / 2 - 20} s={150} open={unlock} color="#ffe9ee" fillOpacity={0.16} />
          </g>
          {emptyNote > 0.01 && (
            <Txt x={14} y={height + 40} size={24} anchor="start" color="#ffe9ee" opacity={emptyNote * (1 - unlock)}>
              an empty board can't finish planning
            </Txt>
          )}
        </g>
      )}
      {midRun > 0.01 && (
        <g opacity={midRun}>
          <rect x={BW - 8} y={rowY(4, 0) - 18} width={14} height={36} rx={4} fill={CRIMSON} />
        </g>
      )}
    </g>
  );
}

function FieldLabel({ x, y, text, on, anchor = 'start' }: { x: number; y: number; text: string; on: number; anchor?: 'start' | 'middle' }) {
  if (on <= 0.01) return null;
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={21} fontFamily={UI} fontWeight={700} fill={CRIMSON} opacity={on} letterSpacing={0.5}>
      {text}
    </text>
  );
}

const BTNS = [
  { text: 'send work', locked: 1 },
  { text: 'change files', locked: 2 },
  { text: 'read', locked: 0 },
  { text: 'edit the board', locked: 0 },
];

function Buttons({ s }: { s: SceneState }) {
  const op = s.get(scene.btns);
  if (op <= 0.01) return null;
  const c = [0, s.get(scene.cross1), s.get(scene.cross2)];
  return (
    <g opacity={op}>
      {BTNS.map((b, i) => {
        const y = 332 + i * 46;
        const x = 1145;
        const cr = c[b.locked] ?? 0;
        const col = b.locked ? lerp(0, 1, cr) : 0;
        const stroke = col > 0.5 ? '#6b7280' : OK;
        return (
          <g key={b.text}>
            <rect x={x - 95} y={y - 19} width={190} height={38} rx={19} fill={col > 0.5 ? '#1f2430' : '#0f2a22'} stroke={stroke} strokeWidth={2} />
            <text x={x - 70} y={y + 7} fontSize={21} fontFamily={UI} fontWeight={700} fill={col > 0.5 ? '#9aa3b2' : '#c8f5e2'}>
              {b.text}
            </text>
            {b.locked ? <CrossMark x={x + 78} y={y} s={20} opacity={cr} /> : <CheckMark x={x - 84} y={y} s={12} width={3} />}
            {b.locked > 0 && cr < 0.5 && <CheckMark x={x - 84} y={y} s={12} width={3} opacity={1 - cr * 2} />}
          </g>
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const at = boardPlace(s);
  const fin = smooth(s.get(scene.fin));
  const tapeOp = 1 - fin;
  const coordIn = s.get(scene.coordIn);
  const coordLit = s.get(scene.coordLit);
  const gate = s.get(scene.gate);
  const div = s.get(scene.divider);
  const gearIn = s.get(scene.gearIn);
  const gearSpin = s.get(scene.gearSpin);
  const banner = s.get(scene.banner);
  const exec = s.get(scene.exec);
  const env = s.get(scene.env);
  const neq = s.get(scene.neq);
  const copyU = s.get(scene.copy);
  const turns = s.get(scene.turns);
  const counterIn = s.get(scene.counterIn);
  const sh = smooth(s.get(scene.shift));
  const lay = tapeLayout(s);
  const rowFly = s.get(scene.rowFly);
  const t5 = s.get(scene.t5);
  const midRun = s.get(scene.midRun);

  // the divider sits halfway between the tape and the board
  const tapeRight = lay.cx + lay.w / 2 + 12;
  const divX = (tapeRight + at.x) / 2;
  // coordinator: right of the board, then above the gate
  const cx = lerp(1150, 1172, fin);
  const cy = lerp(152, 214, fin);
  const cs = lerp(90, 72, fin);
  // gear: on the divider, then higher while the copy is made
  const gx = divX;
  const gy = lerp(440, 236, sh);

  // where row t2 sits on the stage (for the report envelope)
  const ex = smooth(s.get(scene.expand));
  const t2y = at.y + rowY(1, ex) * at.k;
  const t2x = at.x + BW * at.k + 24;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />
      <Tape s={s} op={tapeOp} />

      {/* rows lifting out of the summary into the board */}
      {rowFly > 0 && rowFly < 1 &&
        [0, 1, 2, 3].map((i) => {
          const u = clamp(rowFly * 5 - i * 1.1);
          if (u <= 0 || u >= 1) return null;
          const e = smooth(u);
          const x0 = lay.cx - lay.w / 2;
          const y0 = lay.sumY - 10;
          const x1 = at.x + 12 * at.k;
          const y1 = at.y + (ROW0 + i * ROW_H - 24) * at.k;
          const w = lerp(lay.w, (BW - 24) * at.k, e);
          const h = lerp(20, 48 * at.k, e);
          return <rect key={i} x={lerp(x0, x1, e)} y={lerp(y0, y1, e) - Math.sin(e * Math.PI) * 50} width={w} height={h} rx={8} fill="#fbf3e2" stroke={PAPER_SHADE} opacity={1 - smooth(u * 4 - 3) * 0.6} />;
        })}

      {/* the divider between the chat and the board */}
      {div > 0.01 && tapeOp > 0.01 && (
        <g opacity={tapeOp}>
          <line x1={divX} x2={divX} y1={110} y2={110 + 420 * div} stroke={INK} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="4 8" />
        </g>
      )}
      <Tag x={at.x + 10} y={70} text="outside the chat" anchor="start" color={INK} opacity={s.get(scene.outsideTag)} dashed={false} />
      <Tag x={at.x + 230} y={70} text="one board per run" anchor="start" color={CRIMSON_LIT} opacity={clamp(s.get(scene.perRun))} />

      <Board s={s} at={at} />
      <Tag x={at.x + lerp(BW, FIN_COLS.w, fin) * at.k} y={at.y + (ROW0 - 30 + ROW_H * (4 + smooth(t5)) + 18 + EXPAND * ex) * at.k + 28} text="an example" anchor="end" opacity={clamp(rowFly * 3)} />

      {/* the runtime: a gear on the divider */}
      {gearIn > 0.01 && tapeOp > 0.01 && (
        <g opacity={gearIn * tapeOp}>
          <circle cx={gx} cy={gy} r={34} fill={HALO_FILL} />
          <Gear x={gx} y={gy} r={26} rot={t * 25 + gearSpin * 360 + copyU * 360} color={SLATE_LIT} />
          <Txt x={gx} y={gy + 58} size={24} color={SLATE_LIT} opacity={s.get(scene.gearName)}>
            runtime
          </Txt>
        </g>
      )}
      <NeverTag s={s} gx={gx} gy={gy} />

      {/* turn counter, every 5 turns */}
      {counterIn > 0.01 && tapeOp > 0.01 && (
        <g opacity={counterIn * tapeOp}>
          {[0, 1, 2, 3, 4].map((k) => {
            const on = clamp(turns - k);
            return <circle key={k} cx={gx - 44 + k * 22} cy={gy + 96} r={8} fill={on > 0.5 ? '#f1f5f9' : 'none'} stroke={SLATE_LIT} strokeWidth={2} />;
          })}
          <Txt x={gx} y={gy + 136} size={24} color={INK}>
            every 5 turns
          </Txt>
          <Txt x={gx} y={gy + 162} size={20} color={DIM}>
            (the default)
          </Txt>
        </g>
      )}

      {/* the copy of the board flying into the chat */}
      {copyU > 0 && copyU < 1 && (() => {
        const e = smooth(copyU);
        const slot = lay.rects.find((r) => r.kind === 'board');
        const x1 = slot ? slot.x : lay.cx - lay.w * 0.46;
        const y1 = slot ? slot.y : TAPE_BOTTOM - 70;
        const w1 = lay.w * 0.92;
        const x0 = at.x + 120 * at.k;
        const y0 = at.y + 100 * at.k;
        const w0 = 480 * at.k;
        const w = lerp(w0, w1, e);
        const h = w * (70 / w1);
        return <MiniBoard p={P} x={lerp(x0, x1, e)} y={lerp(y0, y1, e) - Math.sin(e * Math.PI) * 40} w={w} h={lerp(260 * at.k, 70, e)} done={[1]} opacity={0.6 + 0.4 * e} />;
      })()}
      {tapeOp > 0.01 && (() => {
        const slot = lay.rects.find((r) => r.kind === 'board');
        if (!slot || copyU < 1) return null;
        const cl = s.get(scene.copyLabel);
        const vl = s.get(scene.visLabel);
        const lx = (tapeRight + at.x) / 2 + 2;
        const yc = slot.y + slot.h / 2;
        return (
          <g opacity={tapeOp}>
            <Txt x={lx} y={yc - 6} size={24} color={INK} opacity={cl * (1 - vl)}>
              board copy
            </Txt>
            <Txt x={lx} y={yc - 14} size={24} color={OK} opacity={vl}>
              the plan
            </Txt>
            <Txt x={lx} y={yc + 14} size={24} color={OK} opacity={vl}>
              stays visible
            </Txt>
          </g>
        );
      })()}

      {/* the coordinator */}
      {coordIn > 0.01 && (
        <g>
          <Coordinator p={P} x={cx} y={cy} size={cs} opacity={coordIn} lit={coordLit + 0.15 * Math.sin(t * 1.3) ** 2} />
          <Txt x={cx} y={cy + lerp(82, 72, fin)} size={lerp(28, 22, fin)} color={CRIMSON_LIT} opacity={coordIn}>
            coordinator
          </Txt>
          <Txt x={cx} y={cy + 110} size={22} color={DIM} opacity={coordIn * s.get(scene.leadAgent)}>
            the lead agent
          </Txt>
        </g>
      )}
      <Buttons s={s} />

      {/* planning / execution banner */}
      {banner > 0.01 && (
        <g opacity={banner}>
          <rect x={at.x + BW * at.k / 2 - 150} y={40} width={300} height={44} rx={22} fill={exec > 0.5 ? '#0f2a22' : '#2a1018'} stroke={exec > 0.5 ? OK : CRIMSON_LIT} strokeWidth={2.5} />
          <Txt x={at.x + BW * at.k / 2} y={72} size={26} weight={800} spacing={2} color={CRIMSON_LIT} opacity={1 - exec} halo={false}>
            PLANNING MODE
          </Txt>
          <Txt x={at.x + BW * at.k / 2} y={72} size={26} weight={800} spacing={2} color={OK} opacity={exec} halo={false}>
            EXECUTION
          </Txt>
        </g>
      )}
      {midRun > 0.01 && (
        <Txt x={1060} y={at.y + rowY(4, 0) * at.k + 9} size={24} anchor="start" color={CRIMSON_LIT} opacity={midRun}>
          added mid-run
        </Txt>
      )}

      {/* the report envelope */}
      {env > 0.01 && env < 1.98 && (() => {
        const a = clamp(env);
        const b = clamp(env - 1);
        const x = lerp(lerp(1280, t2x + 10, smooth(a)), cx, smooth(b));
        const y = lerp(lerp(t2y - 80, t2y + 4, smooth(a)), cy, smooth(b));
        return (
          <g>
            <Envelope x={x} y={y} w={lerp(50, 36, smooth(b))} opacity={1 - smooth(b * 1.2 - 0.2)} />
            <Txt x={x + 32} y={y + 8} size={22} anchor="start" color={INK} opacity={a * (1 - b)}>
              report
            </Txt>
          </g>
        );
      })()}
      {neq > 0.01 && (
        <g opacity={neq}>
          <Txt x={1145} y={350} size={30} color="#b9a4ff">
            reported
          </Txt>
          <Txt x={1145} y={394} size={40} color={INK} weight={700}>
            ≠
          </Txt>
          <Txt x={1145} y={436} size={30} color={OK}>
            resolved
          </Txt>
        </g>
      )}

      <Gate s={s} op={gate} />
    </Camera>
  );
}

const HALO_FILL = 'var(--bp-bg, #0a0e1a)';

function NeverTag({ s, gx, gy }: { s: SceneState; gx: number; gy: number }) {
  const op = s.get(scene.neverTag);
  if (op <= 0.01) return null;
  void gx;
  void gy;
  return (
    <g opacity={op}>
      <Padlock x={1078} y={392} s={28} color={SLATE_LIT} />
      <Txt x={1100} y={402} size={22} anchor="start" color={SLATE_LIT}>
        the model
      </Txt>
      <Txt x={1100} y={430} size={22} anchor="start" color={SLATE_LIT}>
        never writes
      </Txt>
      <Txt x={1100} y={458} size={22} anchor="start" color={SLATE_LIT}>
        status
      </Txt>
    </g>
  );
}

// ---------------------------------------------------------------------------
// The finish gate: two posts and a barrier, with the two things it checks.
// ---------------------------------------------------------------------------
const G = { l: 560, r: 1100, arm: 156, top: 128, bot: 512 };
function Gate({ s, op }: { s: SceneState; op: number }) {
  if (op <= 0.01) return null;
  const c1 = s.get(scene.check1);
  const red = s.get(scene.redOpen);
  const ok1 = s.get(scene.ok1);
  const doubt = s.get(scene.doubt);
  const c2 = s.get(scene.check2);
  const ver = s.get(scene.ver);
  const ok2 = s.get(scene.ok2);
  const open = smooth(s.get(scene.open));
  const grow = smooth(op);
  const half = (G.r - G.l) / 2;
  const armW = half * (1 - open * 0.93) * grow;
  const armCol = open > 0.3 ? OK : red > 0.3 ? BAD : '#e2e8f0';
  const verX = lerp(1300, 924, smooth(ver));
  const postH = (G.bot - G.top) * grow;
  return (
    <g opacity={clamp(op * 1.5)}>
      {open > 0.01 && <rect x={G.l} y={G.top} width={G.r - G.l} height={G.bot - G.top} rx={12} fill={OK} opacity={0.07 * open} />}
      <Txt x={(G.l + G.r) / 2} y={112} size={34} weight={800} spacing={3} color={open > 0.5 ? OK : INK}>
        FINISH
      </Txt>
      {/* posts */}
      {[G.l, G.r].map((x) => (
        <g key={x}>
          <rect x={x - 8} y={G.top} width={16} height={postH} rx={6} fill="#cbd5e1" />
          <rect x={x - 8} y={G.top} width={6} height={postH} rx={3} fill="#ffffff" opacity={0.5} />
        </g>
      ))}
      {/* the barrier closes from both posts and slides back into them when the gate opens */}
      {[0, 1].map((k) => {
        const x = k === 0 ? G.l : G.r - armW;
        const n = Math.max(0, Math.floor(armW / 40));
        return (
          <g key={k}>
            <rect x={x} y={G.arm - 11} width={armW} height={22} rx={11} fill={armCol} />
            {Array.from({ length: n }, (_, j) => (
              <rect key={j} x={k === 0 ? x + 16 + j * 40 : x + armW - 32 - j * 40} y={G.arm - 11} width={16} height={22} fill="#0b1220" opacity={0.3} />
            ))}
          </g>
        );
      })}
      {/* the error while an item is open */}
      {red > 0.01 && (
        <g opacity={red}>
          <Txt x={G.l + 30} y={212} size={26} anchor="start" color={BAD} weight={800}>
            Cannot finish:
            <tspan x={G.l + 30} dy={32} fontSize={23} fontWeight={600}>
              task board has unresolved item(s)
            </tspan>
          </Txt>
        </g>
      )}
      {/* check 1 */}
      {c1 > 0.01 && (
        <g opacity={c1}>
          <Marker x={G.l + 46} y={294} ok={ok1} />
          <Txt x={G.l + 78} y={303} size={26} anchor="start">
            every item resolved or cancelled
          </Txt>
        </g>
      )}
      {/* check 2 */}
      {c2 > 0.01 && (
        <g opacity={c2}>
          <Marker x={G.l + 46} y={382} ok={ok2} />
          <Txt x={G.l + 78} y={374} size={26} anchor="start">
            a worker with “verif”
            <tspan x={G.l + 78} dy={32}>
              in its name did work
            </tspan>
          </Txt>
        </g>
      )}
      {ver > 0.01 && <SessionCard x={verX} y={356} w={146} h={54} role={VERIFIER} lit={0.6 + 0.4 * ok2} name="verifier" nameSize={22} opacity={smooth(ver)} />}
      {/* the question nobody asks */}
      {doubt > 0.01 && (
        <g opacity={doubt}>
          <circle cx={G.l + 46} cy={466} r={17} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="5 5" />
          <Txt x={G.l + 78} y={458} size={24} anchor="start" color={DIM}>
            nobody checks that
            <tspan x={G.l + 78} dy={30}>
              “resolved” is true
            </tspan>
          </Txt>
        </g>
      )}
    </g>
  );
}

function Marker({ x, y, ok }: { x: number; y: number; ok: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={17} fill={ok > 0.5 ? '#0f2a22' : 'none'} stroke={ok > 0.5 ? OK : DIM} strokeWidth={2.5} />
      <CheckMark x={x} y={y} s={18} opacity={ok} width={4} />
    </g>
  );
}

export const vizScene = (): Scene => scene;
