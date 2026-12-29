// Recordings Become Practice, chapter 1: a recording tape plays a made-up profile page; a green cut stops just
// before the click, the past is packed into one example card, the future stays outside, and the goal stays '?'.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER, BLUE, BLUE_HI, CastDefs, Check, Cross, Cut, CurveArrow, GREEN, GREY, Glow, INK, NIGHT, PAGE_H, PAGE_W,
  PageCard, Playhead, QMark, RED, Slot, T, TEAL, Tag, TapeBand, Tick, VIOLET, clamp, lerp, ramp, smooth, textW,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'recordings-become-practice-1';

// ───────────── the made-up recording ─────────────
const TX = [170, 320, 470, 870, 1010, 1150];
const TX_WIDE = [170, 320, 470, 975, 1070, 1165]; // once the card needs the room, the future is packed to the right
const NAMES = ['snapshot', 'change', 'typed Sam', 'click Save', 'style', 'Saved'];
const X0 = 90;
const X1 = 1210;
const TAPE_Y = 450;
const UP_Y = 340; // where the rrweb tape waits while Replay is shown
const CUT_X = 680;
const CUT_WIDE = 920;
const HEAD_END = 1190;
const RP_POINT = 940; // the point the Replay tape is replayed to: just after the click

/** how many events have happened at tape position x (smooth across each tick) */
const stepAt = (x: number) => TX.reduce((n, tx) => n + clamp((x - tx) / 26 + 0.5), 0);

// Replay's tape: browser inputs and what varies per run, no page copies.
const RP_INPUTS = [250, 470, 640, 870, 1080];
const RP_VARIES = [360, 760, 1000];

// ───────────── the input box, and the example card it becomes ─────────────
const INPUT = { x: 80, y: 58, w: 570, h: 492 };
const CARD = { x: 60, y: 40, w: 820, h: 362 };
const GOAL = { x: 80, y: 92, w: 780, h: 74 };
const STATE = { x: 80, y: 180, w: 260, h: 128 };
const CHOICES = { x: 354, y: 180, w: 506, h: 128 };
const ACTION = { x: 80, y: 320, w: 300, h: 72 };
const OUTCOME = { x: 394, y: 320, w: 466, h: 72 };
const THUMB = { x: 168, y: 190, s: 0.4 };
const CHIP_H = 38;
const CHIPS = [
  { text: 'Display name', x: 476, y: 196 },
  { text: 'Email', x: 476 + textW('Display name', 22) + 40, y: 196 },
  { text: 'Save', x: 476, y: 250 },
  { text: 'Sign out', x: 476 + textW('Save', 22) + 40, y: 250 },
];
const TAG = { x: 1060, y: 150 }; // where the label tag waits
const TASK = { x: 950, y: 300, w: 250, h: 56 };
const TASK_TEXT = 'update my name';

type Pg = { x: number; y: number; s: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  /** a 0→1 channel that comes in at `at` and, if given, leaves at `out` */
  const vis = (name: string, at: number, out?: number, dIn = 0.5, dOut = 0.5, e = ease.enter): ChannelRef<number> => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur: dIn, ease: e });
    if (out !== undefined) tl.tween(c, 0, { at: out, dur: dOut, ease: ease.move });
    return c;
  };

  // ── the main tape
  const tapeDraw = tl.channel('tapeDraw', 0);
  tl.tween(tapeDraw, 1, { at: 0.05, dur: 1.3, ease: ease.draw });
  const tapeY = tl.channel('tapeY', TAPE_Y);
  const tapeO = tl.channel('tapeO', 1);
  const reach = tl.channel('reach', X0);
  const head = tl.channel('head', X0);
  const headO = tl.channel('headO', 0);
  const names = tl.channel('names', 1);
  const pg = tl.channel<Pg>('pg', { x: 440, y: 70, s: 1 });
  const pgO = vis('pgO', 0.1, undefined, 0.5);
  const detail = tl.channel('detail', 1);
  const titleO = tl.channel('titleO', 1);
  const useRp = tl.channel('useRp', 0);
  const tapeLabel = vis('tapeLabel', 0.4, voice.on(1, 'rrweb') - 0.1, 0.6, 0.35);

  // 0 — the recording plays through once, quickly; then nothing on it says what they wanted, or if it worked.
  const play0 = voice.on(0, 'contains');
  const playDur = voice.after(0, 'happened') - play0 + 0.2;
  tl.tween(headO, 1, { at: play0 - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(head, HEAD_END, { at: play0, dur: playDur, ease: ease.linear });
  tl.tween(reach, HEAD_END, { at: play0, dur: playDur, ease: ease.linear });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(0, 'not'), dur: voice.on(0, 'what the person') - voice.on(0, 'not'), ease: ease.move });
  const stampA = vis('stampA', voice.on(0, 'what the person') - 0.05, voice.end(0) + 0.45, 0.6, 0.5, ease.pop);
  const stampB = vis('stampB', voice.on(0, 'whether') - 0.05, voice.end(0) + 0.45, 0.6, 0.5, ease.pop);

  // 1 — rrweb: a full snapshot, then changes and interactions. Replay: inputs, and any state rebuilt by replaying.
  const rrLabel = vis('rrLabel', voice.on(1, 'rrweb'), voice.end(1) + 0.15, 0.5, 0.6);
  const tRp = voice.on(1, 'Replay');
  const snap = vis('snap', voice.on(1, 'snapshots') - 0.1, tRp - 0.3, 0.8, 0.4, ease.move);
  const plus = vis('plus', voice.on(1, 'changes') - 0.05, tRp - 0.3, 0.45, 0.4, ease.pop);
  const inter = vis('inter', voice.on(1, 'interaction') - 0.05, tRp - 0.3, 0.7, 0.4);
  tl.tween(names, 0, { at: tRp - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(headO, 0, { at: tRp - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(tapeY, UP_Y, { at: tRp, dur: 1.0, ease: ease.move });
  tl.tween(pg, { x: 468, y: 42, s: 0.86 }, { at: tRp, dur: 1.0, ease: ease.move });
  const rpIn = tl.channel('rpIn', 0);
  tl.tween(rpIn, 1, { at: tRp + 0.05, dur: 1.0, ease: ease.move });
  const rpTicks = tl.channel('rpTicks', 0);
  tl.tween(rpTicks, 1, { at: voice.on(1, 'records') - 0.05, dur: voice.after(1, 'inputs') - voice.on(1, 'records') + 0.4, ease: ease.linear });
  const rpLabels = vis('rpLabels', voice.on(1, 'inputs') - 0.1, voice.on(1, 'rebuilds') - 0.3, 0.5, 0.35);
  const rpHead = tl.channel('rpHead', X0);
  const rpHeadO = vis('rpHeadO', voice.on(1, 'rebuilds') - 0.1, voice.on(3, 'To') - 0.6, 0.3, 0.5);
  tl.set(useRp, 1, voice.on(1, 'rebuilds') - 0.1);
  tl.tween(rpHead, RP_POINT, { at: voice.on(1, 'rebuilds'), dur: voice.on(1, 'point') - voice.on(1, 'rebuilds') + 0.2, ease: ease.move });
  const rpHere = vis('rpHere', voice.on(1, 'replaying') - 0.1, voice.at(2) + 0.6, 0.5, 0.4);

  // 2 — the extension re-runs the page: two copies, a spinner out of step, prefer the command-line tool.
  tl.tween(tapeO, 0, { at: voice.end(1) + 0.15, dur: 0.6, ease: ease.move });
  const chrome = vis('chrome', voice.on(2, 'Chrome') - 0.05, voice.end(2) + 0.2, 0.5, 0.5);
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(2, 'a replay may'), dur: 1.0, ease: ease.move });
  tl.tween(titleO, 0, { at: voice.on(2, 'a replay may'), dur: 0.4, ease: ease.move });
  const sawR = vis('sawR', voice.on(2, 'replay may') + 0.2, voice.end(2) + 0.2, 0.5, 0.5);
  const sawL = vis('sawL', voice.on(2, 'what the person') - 0.05, voice.end(2) + 0.2, 0.5, 0.5);
  const loop = vis('loop', voice.on(2, 're-runs') - 0.05, voice.end(2) + 0.2, 0.8, 0.5, ease.draw);
  const differ = vis('differ', voice.on(2, 'differ') - 0.05, voice.end(2) + 0.2, 0.5, 0.5);
  const wobble = vis('wobble', voice.on(2, 'timing-dependent') - 0.05, voice.end(2) + 0.2, 0.6, 0.5);
  const cli = vis('cli', voice.on(2, 'prefer') - 0.05, voice.end(2) + 0.3, 0.5, 0.5, ease.pop);

  // 3 — back to the main tape: play it to the end, slide back to just before the click, cut, rebuild the input.
  const t3 = voice.end(2) + 0.35;
  tl.tween(split, 0, { at: t3, dur: 1.0, ease: ease.move });
  tl.tween(pg, { x: 440, y: 70, s: 1 }, { at: t3, dur: 1.1, ease: ease.move });
  tl.tween(rpIn, 0, { at: t3 - 0.1, dur: 0.6, ease: ease.move });
  tl.set(tapeY, TAPE_Y, t3 - 0.1);
  tl.set(head, RP_POINT, t3 - 0.1);
  tl.set(useRp, 0, t3 - 0.1);
  tl.tween(tapeO, 1, { at: t3 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(names, 1, { at: t3 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(headO, 1, { at: t3 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(head, HEAD_END, { at: t3 + 1.1, dur: 1.1, ease: ease.move });
  const tMove = voice.on(3, 'move');
  tl.tween(head, CUT_X, { at: tMove, dur: voice.on(3, 'the instant') - tMove + 0.1, ease: ease.move });
  const tCut = voice.on(3, 'just before');
  const cut = vis('cut', tCut - 0.05, undefined, 0.7, 0.5, ease.draw);
  const cutLabel = vis('cutLabel', tCut + 0.2, undefined, 0.5);
  const fut = vis('fut', voice.on(3, 'before an') - 0.05, undefined, 0.8, 0.5, ease.move);
  tl.tween(headO, 0, { at: tCut + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(pg, { x: 140, y: 118, s: 1 }, { at: voice.on(3, 'instant'), dur: 1.0, ease: ease.move });
  const frame = vis('frame', voice.on(3, 'only the page') - 0.05, undefined, 0.7, 0.5, ease.draw);
  const hist = vis('hist', voice.on(3, 'history') - 0.1, voice.end(3) + 0.2, 0.4, 0.6);

  // 4 — the click becomes the label; what it caused afterwards turns red and is stopped at the cut.
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(4, 'attach') - 0.05, dur: 1.1, ease: ease.move });
  const labelWords = vis('labelWords', voice.on(4, 'as the label') - 0.1, voice.end(4) + 0.3, 0.5, 0.5);
  const red5 = vis('red5', voice.on(4, 'focus') - 0.1, undefined, 0.5);
  const red6 = vis('red6', voice.on(4, 'success') - 0.1, undefined, 0.5);
  const arrows = vis('arrows', voice.on(4, 'must not') - 0.05, undefined, 0.9, 0.5, ease.draw);
  const crosses = vis('crosses', voice.on(4, 'sneak') + 0.15, undefined, 0.4, 0.5, ease.pop);
  const stays = vis('stays', voice.on(4, 'backward') - 0.05, voice.end(4) + 0.3, 0.5, 0.5);

  // 5 — let the toast in and the score looks excellent; it is a shortcut; take it out and the score is honest.
  tl.tween(names, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.move });
  const bar = vis('bar', voice.at(5) + 0.1, undefined, 0.6);
  const level = tl.channel('level', 0.5);
  const leak = tl.channel('leak', 0);
  tl.tween(leak, 1, { at: voice.on(5, 'model') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(level, 1, { at: voice.on(5, 'excellent') - 0.1, dur: 0.6, ease: ease.pop });
  const excellent = vis('excellent', voice.on(5, 'excellent'), voice.on(5, 'misleading') - 0.25, 0.4, 0.3);
  const clue = tl.channel('clue', 0);
  tl.tween(clue, 1, { at: voice.on(5, 'created'), dur: voice.after(5, 'action') - voice.on(5, 'created'), ease: ease.linear });
  const shortcut = vis('shortcut', voice.on(5, 'misleading') - 0.05, voice.end(5) + 0.9, 0.5, 0.4);
  const barRed = vis('barRed', voice.on(5, 'misleading') - 0.05, voice.end(5) + 0.2, 0.5, 0.6);
  const tBack = voice.end(5) + 0.15;
  tl.tween(leak, 0, { at: tBack, dur: 0.9, ease: ease.move });
  tl.tween(level, 0.5, { at: tBack + 0.2, dur: 0.8, ease: ease.move });
  const honest = vis('honest', tBack + 0.9, voice.on(6, 'task') - 0.2, 0.4, 0.35);
  tl.tween(bar, 0, { at: voice.on(6, 'task') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(arrows, 0, { at: tBack + 0.95, dur: 0.5, ease: ease.move });
  tl.tween(crosses, 0, { at: tBack + 0.95, dur: 0.5, ease: ease.move });
  tl.tween(red5, 0, { at: tBack + 1.0, dur: 0.6, ease: ease.move });
  tl.tween(red6, 0, { at: tBack + 1.0, dur: 0.6, ease: ease.move });

  // 6 — the input becomes the example card; a known goal carries its source; an unknown one stays '?'.
  const t6 = voice.on(6, 'we know') - 0.1;
  const toCard = tl.channel('toCard', 0);
  tl.tween(toCard, 1, { at: t6, dur: 1.1, ease: ease.move });
  const wide = tl.channel('wide', 0);
  tl.tween(wide, 1, { at: t6, dur: 1.1, ease: ease.move });
  tl.tween(pg, { x: THUMB.x, y: THUMB.y, s: THUMB.s }, { at: t6, dur: 1.1, ease: ease.move });
  tl.tween(detail, 0, { at: t6, dur: 0.6, ease: ease.move });
  const goalRow = vis('goalRow', t6 + 0.4, undefined, 0.6);
  const task = vis('task', voice.on(6, 'task') - 0.1, voice.on(6, 'When#2') + 0.3, 0.5, 0.5);
  const typing = tl.channel('typing', 0);
  tl.tween(typing, 1, { at: voice.on(6, 'task') + 0.1, dur: 0.7, ease: ease.linear });
  const known = vis('known', voice.on(6, 'record') - 0.05, voice.on(6, 'When#2'), 0.8, 0.4, ease.move);
  const source = vis('source', voice.on(6, 'where that') - 0.05, voice.on(6, 'When#2'), 0.5, 0.4);
  const unknown = vis('unknown', voice.on(6, 'do not') - 0.1, undefined, 0.6, 0.5, ease.pop);
  const guess = vis('guess', voice.on(6, 'instead') - 0.1, voice.at(7) - 0.5, 0.5, 0.5);
  const strike = vis('strike', voice.on(6, 'inventing') - 0.05, voice.at(7) - 0.5, 0.45, 0.5, ease.draw);

  // 7 — state, choices, action, outcome fly into the card; the future stays outside the cut.
  const fState = vis('fState', voice.on(7, 'state') - 0.1, undefined, 0.9, 0.5, ease.move);
  const fChoices = tl.channel('fChoices', 0);
  tl.tween(fChoices, 1, { at: voice.on(7, 'available') - 0.05, dur: 1.2, ease: ease.linear });
  const fAction = vis('fAction', voice.on(7, 'observed') - 0.05, undefined, 1.0, 0.5, ease.move);
  const fOutcome = vis('fOutcome', voice.on(7, 'evidence') - 0.1, undefined, 1.0, 0.5, ease.move);
  const finale = vis('finale', voice.on(7, 'material') - 0.05, undefined, 0.9, 0.5, ease.move);

  return {
    tl, cam, life, tapeDraw, tapeY, tapeO, reach, head, headO, names, pg, pgO, detail, titleO, useRp, tapeLabel, scan,
    stampA, stampB, rrLabel, snap, plus, inter, rpIn, rpTicks, rpLabels, rpHead, rpHeadO, rpHere, chrome, split,
    sawR, sawL, loop, differ, wobble, cli, cut, cutLabel, fut, frame, hist, lift, labelWords, red5, red6, arrows,
    crosses, stays, bar, level, leak, excellent, clue, shortcut, barRed, honest, toCard, wide, goalRow, task, typing,
    known, source, unknown, guess, strike, fState, fChoices, fAction, fOutcome, finale,
  };
}
const scene = buildScene();

// the toast's path back into the input (and out again), t in 0..1
const LEAK = { x1: TX[5], y1: TAPE_Y, cx: 920, cy: 300, x2: 600, y2: TAPE_Y };
const quad = (t: number) => ({
  x: (1 - t) * (1 - t) * LEAK.x1 + 2 * (1 - t) * t * LEAK.cx + t * t * LEAK.x2,
  y: (1 - t) * (1 - t) * LEAK.y1 + 2 * (1 - t) * t * LEAK.cy + t * t * LEAK.y2,
});

function Stamp({ x, y, title, o }: { x: number; y: number; title: string; o: number }) {
  if (o < 0.01) return null;
  const drop = (1 - clamp(o)) * -50;
  return (
    <g opacity={clamp(o)} transform={`translate(0 ${drop})`}>
      <rect x={x - 125} y={y - 85} width={250} height={170} rx={22} fill="rgba(148,163,184,0.08)" stroke={GREY} strokeWidth={3} strokeDasharray="12 8" />
      <QMark x={x} y={y - 4} size={110} />
      <T x={x} y={y + 128} size={28} anchor="middle" color={INK} weight={600}>{title}</T>
    </g>
  );
}

type Box = { x: number; y: number; w: number; h: number };
const mixBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const S = scene;
  const life = g(S.life);
  const t = life * voice.duration;
  const tapeY = g(S.tapeY);
  const reach = g(S.reach);
  const head = g(S.head);
  const rpHead = g(S.rpHead);
  const useRp = g(S.useRp);
  const step = stepAt(useRp > 0.5 ? rpHead : head);
  const pg = g(S.pg);
  const fut = g(S.fut);
  const lift = g(S.lift);
  const leak = g(S.leak);
  const red5 = g(S.red5);
  const red6 = g(S.red6);
  const scan = g(S.scan);
  const names = g(S.names);
  const split = g(S.split);
  const toCard = g(S.toCard);
  const wide = g(S.wide);
  const fState = g(S.fState);
  const fAction = g(S.fAction);
  const fOutcome = g(S.fOutcome);
  const finale = g(S.finale);
  const clue = g(S.clue);
  const cluePulse = clue > 0 && clue < 1 ? 0.5 + 0.5 * Math.sin(clue * Math.PI * 6 - Math.PI / 2) : 0;
  const cutX = lerp(CUT_X, CUT_WIDE, wide);
  const tx = TX.map((x, i) => lerp(x, TX_WIDE[i], wide));

  // the page shows a "Saved" toast while the leaked toast sits inside the input
  const leakIn = smooth(ramp(leak, 0.75, 1));
  const pageStep = leakIn > 0.02 ? lerp(step, 6, leakIn) : step;

  const sx = lerp(X0 - 60, X1 + 60, scan);
  const ticks = TX.map((x0, i) => {
    const x = tx[i];
    const shown = clamp((reach - x0) / 30 + 0.6);
    const after = i >= 3 ? fut : 0;
    const redness = i === 4 ? red5 : i === 5 ? red6 : 0;
    const lit = scan > 0 && scan < 1 ? Math.max(0, 1 - Math.abs(sx - x) / 90) : 0;
    return { x, i, shown, solid: 1 - after, redness, lit };
  });
  const leakPos = quad(leak);

  // the label tag: from the click tick, up to its waiting place, then into the action slot
  const grow = smooth(ramp(lift, 0.3, 0.9));
  const tagSize = lerp(30, 24, fAction);
  const tagW = lerp(lerp(30, textW('click Save', 30) + 40, grow), textW('click Save', 24) + 36, fAction);
  const tagH = lerp(lerp(70, 58, grow), 42, fAction);
  const tagRest = lerp(TAG.y, 215, wide);
  const tagX = lerp(lerp(TX[3], TAG.x, smooth(lift)), ACTION.x + 196, fAction);
  const tagY = lerp(lerp(TAPE_Y, tagRest, smooth(lift)), ACTION.y + 36, fAction);

  const fr = mixBox(INPUT, CARD, toCard);
  const frameO = g(S.frame);

  // the re-run: a second copy of the page, beside the first
  const leftPg = { x: lerp(pg.x, 110, split), y: lerp(pg.y, 46, split), s: lerp(pg.s, 1, split) };
  const rightPg = { x: lerp(pg.x, 770, split), y: lerp(pg.y, 46, split), s: lerp(pg.s, 1, split) };
  const spinBase = t * 300;
  const wob = g(S.wobble);
  const rightSpin = spinBase - 130 * split + wob * 25 * Math.sin(t * 9);

  const pgO = g(S.pgO);
  const detail = g(S.detail);
  const level = g(S.level);
  const barO = g(S.bar);
  const barColor = g(S.barRed) > 0.5 ? RED : level > 0.8 ? AMBER : INK;

  const rpIn = g(S.rpIn);
  const typing = g(S.typing);
  const typed = TASK_TEXT.slice(0, Math.round(typing * TASK_TEXT.length));
  const known = g(S.known);
  const fChoices = g(S.fChoices);
  const unknown = g(S.unknown);

  return (
    <Camera {...g(S.cam)}>
      <CastDefs id={ID} />

      {/* ── the dimmed future, right of the cut */}
      {fut > 0.01 && <rect x={cutX} y={30} width={1250 - cutX} height={560} fill="#000" opacity={0.32 * fut} />}

      {/* ── input box → example card */}
      {frameO > 0.01 && (
        <g opacity={frameO}>
          <rect x={fr.x} y={fr.y} width={fr.w} height={fr.h} rx={22} fill={`url(#${ID}-blue)`} fillOpacity={0.5} stroke={BLUE} strokeWidth={3}
            strokeDasharray={`${(fr.w + fr.h) * 2 * frameO} 4000`} />
          {finale > 0.01 && (
            <rect x={fr.x - 9} y={fr.y - 9} width={fr.w + 18} height={fr.h + 18} rx={30} fill="none" stroke={BLUE} strokeWidth={9}
              opacity={0.35 * finale * (0.75 + 0.25 * Math.sin(t * 2.4))} />
          )}
          <T x={fr.x + 22} y={fr.y + 34} size={24} color={BLUE} weight={700} o={clamp(frameO * 2 - 1) * (1 - toCard)}>
            input = page + history up to here
          </T>
          <T x={fr.x + 22} y={fr.y + 36} size={26} color={BLUE} weight={800} o={toCard}>one example</T>
        </g>
      )}
      {/* ── the main tape */}
      <g opacity={g(S.tapeO)}>
        <TapeBand id={ID} x0={X0} x1={X1} y={tapeY} draw={g(S.tapeDraw)} sheen={life * 9} />
        {ticks.map((k) => {
          if (k.i === 3 && lift > 0.01) return <Tick key={k.i} id={ID} x={k.x} y={tapeY} solid={0} o={0.6} />;
          if (k.i === 5 && leak > 0.01) return <Tick key={k.i} id={ID} x={k.x} y={tapeY} solid={0} color={RED} o={0.45} />;
          return (
            <g key={k.i}>
              {k.lit > 0.01 && <Glow id={ID} x={k.x} y={tapeY} r={70} color="amber" o={k.lit} />}
              <Tick id={ID} x={k.x} y={tapeY} solid={k.redness > 0.01 ? 0 : k.solid} color={k.redness > 0.5 ? RED : AMBER}
                s={smooth(k.shown) * (1 + 0.15 * k.lit)} o={clamp(k.shown * 2) * (k.i >= 3 ? 1 - 0.3 * fut : 1)} />
            </g>
          );
        })}
        {ticks.map((k) => (
          <T key={`n${k.i}`} x={k.x} y={tapeY + 72} size={22} anchor="middle" weight={600}
            color={k.redness > 0.5 ? RED : k.i >= 3 && fut > 0.5 ? '#a8a29e' : AMBER}
            o={names * clamp(k.shown * 2) * (k.i === 3 ? 1 - smooth(ramp(lift, 0, 0.3)) : 1)}>
            {NAMES[k.i]}
          </T>
        ))}
        <Playhead x={head} y={tapeY} h={110} o={g(S.headO)} />
        <T x={X0} y={tapeY - 48} size={24} color={AMBER} weight={600} o={g(S.tapeLabel)}>recording = a log of what the page did</T>
        <T x={X0} y={tapeY - 48} size={24} color={AMBER} weight={600} o={g(S.rrLabel)}>
          <tspan fontWeight={800} fontSize={28}>rrweb</tspan>
          <tspan dx={10}>= a web page recorder</tspan>
        </T>
      </g>

      {/* line 1: the snapshot is a full copy; changes add to it; interactions are events too */}
      {g(S.snap) > 0.01 && (() => {
        const u = g(S.snap);
        return (
          <g>
            <PageCard id={ID} x={lerp(TX[0] - 15, 70, u)} y={lerp(tapeY - 35, 210, u)} s={lerp(0.07, 0.5, u)} step={1} detail={0} o={clamp(u * 3)} />
            <T x={70} y={196} size={24} color={INK} weight={600} o={ramp(u, 0.6, 1)}>
              <tspan fill={AMBER} fontWeight={800}>snapshot</tspan> = a full copy
            </T>
          </g>
        );
      })()}
      {[1, 2, 4].map((i) => {
        const p = g(S.plus);
        if (p < 0.01) return null;
        return (
          <g key={i} opacity={clamp(p)} transform={`translate(${TX[i] + 22} ${tapeY - 34}) scale(${p})`}>
            <circle r={15} fill={AMBER} />
            <path d="M-7,0 H7 M0,-7 V7" stroke={NIGHT} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        );
      })}
      {g(S.inter) > 0.01 && [2, 3].map((i) => {
        const u = g(S.inter);
        return (
          <g key={i} opacity={u}>
            <rect x={TX[i] - 26} y={tapeY - 47} width={52} height={94} rx={12} fill="none" stroke={INK} strokeWidth={3} />
            <rect x={TX[i] - 26 - 18 * u} y={tapeY - 47 - 18 * u} width={52 + 36 * u} height={94 + 36 * u} rx={16} fill="none" stroke={INK} strokeWidth={2} opacity={1 - u} />
          </g>
        );
      })}

      {/* Replay's tape: inputs and what varies, no page copies */}
      {rpIn > 0.01 && (
        <g transform={`translate(${(1 - rpIn) * -1250} 0)`} opacity={clamp(rpIn * 1.5)}>
          <TapeBand id={ID} x0={X0} x1={X1} y={TAPE_Y} h={52} color={TEAL} sheen={life * 7 + 0.4} />
          {RP_INPUTS.map((x, i) => {
            const u = clamp(g(S.rpTicks) * 8 - i * 1.1);
            return u > 0.01 ? <rect key={x} x={x - 5} y={TAPE_Y - 30 * u} width={10} height={60 * u} rx={4} fill={TEAL} /> : null;
          })}
          {RP_VARIES.map((x, i) => {
            const u = clamp(g(S.rpTicks) * 8 - 5.5 - i * 0.8);
            return u > 0.01 ? (
              <path key={x} d={`M${x},${TAPE_Y - 16 * u} L${x + 13 * u},${TAPE_Y} L${x},${TAPE_Y + 16 * u} L${x - 13 * u},${TAPE_Y} Z`} fill={VIOLET} />
            ) : null;
          })}
          <T x={X0} y={TAPE_Y - 46} size={30} color={TEAL} weight={800}>Replay</T>
          <T x={204} y={TAPE_Y - 46} size={26} color={TEAL} weight={600} o={g(S.chrome)}>· Chrome extension</T>
          <T x={RP_INPUTS[1]} y={TAPE_Y - 46} size={24} color={TEAL} weight={600} anchor="middle" o={g(S.rpLabels)}>inputs</T>
          <T x={RP_VARIES[1]} y={TAPE_Y - 46} size={24} color={VIOLET} weight={600} anchor="middle" o={g(S.rpLabels)}>+ what varies per run</T>
          <Playhead x={rpHead} y={TAPE_Y} h={96} o={g(S.rpHeadO)} color={TEAL} />
          <T x={rpHead} y={TAPE_Y + 74} size={22} anchor="middle" color={TEAL} weight={600} o={g(S.rpHere)}>replayed up to here → page</T>
        </g>
      )}

      {/* line 2: the re-run copy, its labels, the loop, the wobble, the command-line tool */}
      {split > 0.01 && (
        <PageCard id={ID} x={rightPg.x} y={rightPg.y} s={rightPg.s} step={step} o={pgO * clamp(split * 3)} few
          spin={rightSpin} spinColor={wob > 0.3 ? RED : AMBER} />
      )}
      <T x={310} y={364} size={28} anchor="middle" weight={700} o={g(S.sawL)}>what they saw</T>
      <T x={970} y={364} size={28} anchor="middle" weight={700} o={g(S.sawR)}>what the replay shows</T>
      {g(S.loop) > 0.01 && (() => {
        const u = g(S.loop);
        const r = 44, cx = 640, cy = 180;
        const a0 = t * 2.2;
        const span = u * 300 * (Math.PI / 180);
        const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
        const x1 = cx + r * Math.cos(a0 + span), y1 = cy + r * Math.sin(a0 + span);
        const ha = a0 + span + Math.PI / 2;
        return (
          <g>
            <path d={`M${x0},${y0} A${r},${r} 0 ${span > Math.PI ? 1 : 0} 1 ${x1},${y1}`} fill="none" stroke={TEAL} strokeWidth={6} strokeLinecap="round" />
            <path d={`M${x1 - 14 * Math.cos(ha - 0.6)},${y1 - 14 * Math.sin(ha - 0.6)} L${x1},${y1} L${x1 - 14 * Math.cos(ha + 0.6)},${y1 - 14 * Math.sin(ha + 0.6)}`}
              fill="none" stroke={TEAL} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={u} />
            <T x={cx} y={cy + 88} size={28} anchor="middle" color={TEAL} weight={700} o={u}>re-run</T>
            <T x={cx} y={cy + 122} size={26} anchor="middle" color={RED} weight={700} o={g(S.differ)}>can differ</T>
          </g>
        );
      })()}
      {wob > 0.01 && (() => {
        const wx = rightPg.x + 166 * rightPg.s, wy = rightPg.y + 240 * rightPg.s;
        return (
          <g opacity={wob} stroke={RED} strokeWidth={3.5} fill="none" strokeLinecap="round">
            <circle cx={wx} cy={wy} r={30} />
            {[-1, 1].map((d) => (
              <path key={d} d={`M${wx + d * 42},${wy - 24} q${d * 9},8 0,16 q${d * -9},8 0,16 q${d * 9},8 0,16`} />
            ))}
          </g>
        );
      })()}
      {g(S.cli) > 0.01 && (
        <g opacity={g(S.cli)}>
          <Check x={668} y={TAPE_Y - 55} r={14} />
          <Tag x={696} y={TAPE_Y - 55} anchor="start" text="docs: prefer the command-line tool" size={24} color={GREEN} fill="#0b2e1a" padX={18} />
        </g>
      )}

      {/* line 0: nothing on the tape says what they wanted, or whether it worked */}
      <Stamp x={230} y={190} title="what they wanted?" o={g(S.stampA)} />
      <Stamp x={1050} y={190} title="did it work?" o={g(S.stampB)} />

      {/* ── the cut */}
      <Cut id={ID} x={cutX} y0={60} y1={TAPE_Y + 60} grow={g(S.cut)} />
      <T x={cutX + 20} y={84} size={28} color={GREEN} weight={700} o={g(S.cutLabel) * (1 - wide)}>just before the click</T>
      <T x={cutX + 20} y={84} size={28} color={GREEN} weight={700} o={g(S.cutLabel) * wide}>just before</T>
      <T x={cutX + 20} y={118} size={28} color={GREEN} weight={700} o={g(S.cutLabel) * wide}>the click</T>

      {g(S.hist) > 0.01 && TX.slice(0, 3).map((x) => <Glow key={x} id={ID} x={x} y={TAPE_Y} r={60} color="blue" o={g(S.hist)} />)}

      {/* the goal row: a known goal and its source, or '?' — never an invented guess */}
      <Slot {...GOAL} label="goal" color={GREY} dashed o={g(S.goalRow)} labelSize={26} fill="rgba(148,163,184,0.06)">
        <T x={GOAL.x + 110} y={GOAL.y + 47} size={30} weight={700} o={known}>{TASK_TEXT}</T>
        <T x={GOAL.x + GOAL.w - 20} y={GOAL.y + 46} size={24} color={GREY} anchor="end" weight={600} o={g(S.source)}>source: task box</T>
        <QMark x={GOAL.x + 130} y={GOAL.y + 34} size={66} o={unknown} />
        <T x={GOAL.x + 172} y={GOAL.y + 46} size={26} color={GREY} weight={600} o={unknown}>unknown</T>
      </Slot>
      {g(S.guess) > 0.01 && (() => {
        const gx = GOAL.x + 330, gy = GOAL.y + 46;
        const w = textW('wants to rename the account', 26);
        return (
          <g opacity={g(S.guess)}>
            <T x={gx} y={gy} size={26} color={INK} weight={500} italic>wants to rename the account</T>
            <line x1={gx - 6} x2={lerp(gx - 6, gx + w + 6, g(S.strike))} y1={gy - 9} y2={gy - 9} stroke={RED} strokeWidth={5} strokeLinecap="round" />
            <T x={gx + w / 2} y={GOAL.y + 112} size={22} color={RED} weight={700} anchor="middle" o={g(S.strike) * (1 - fState)}>
              a made-up guess
            </T>
          </g>
        );
      })()}
      {/* the task box (made-up) */}
      {g(S.task) > 0.01 && (
        <g opacity={g(S.task)}>
          <T x={TASK.x} y={TASK.y - 14} size={22} color={GREY} weight={600}>task box (made-up)</T>
          <rect x={TASK.x} y={TASK.y} width={TASK.w} height={TASK.h} rx={12} fill="#0b1220" stroke="#cbd5e1" strokeWidth={2} />
          <T x={TASK.x + 16} y={TASK.y + 37} size={26} weight={600}>{typed}</T>
          {typing < 1 && <rect x={TASK.x + 18 + textW(typed, 26)} y={TASK.y + 14} width={3} height={30} fill={INK} />}
        </g>
      )}
      {known > 0.01 && known < 0.99 && (
        <T x={lerp(TASK.x + 16, GOAL.x + 110, known)} y={lerp(TASK.y + 37, GOAL.y + 47, known)} size={28} weight={700} o={0.6}>{TASK_TEXT}</T>
      )}

      {/* state slot: the page shrinks in; the history ticks fly in at "state" */}
      <Slot {...STATE} label="state" o={toCard} labelSize={24} />
      {fState > 0.01 && TX.slice(0, 3).map((x, i) => (
        <Tick key={x} id={ID} x={lerp(x, STATE.x + 26 + i * 20, fState)} y={lerp(TAPE_Y, STATE.y + 84, fState)} s={lerp(1, 0.5, fState)} />
      ))}

      {/* ── the page card (and, in line 2, what they saw) */}
      <PageCard id={ID} x={split > 0.01 ? leftPg.x : pg.x} y={split > 0.01 ? leftPg.y : pg.y} s={split > 0.01 ? leftPg.s : pg.s}
        step={pageStep} o={pgO} detail={detail} spin={split > 0.01 ? spinBase : undefined} few={split > 0.5}
        toastWarn={leakIn} glow={g(S.rpHeadO) * (useRp > 0.5 ? 1 : 0)} title={g(S.titleO) > 0.5 && toCard < 0.01 && g(S.frame) < 0.01 ? 'made-up example page' : ''} />

      {/* choices */}
      <Slot {...CHOICES} label="choices" o={clamp(fChoices * 3)} labelSize={24} />
      {CHIPS.map((c, i) => {
        const u = smooth(clamp(fChoices * 5 - i - 0.4));
        if (u < 0.01) return null;
        const fx = THUMB.x + PAGE_W * THUMB.s * 0.5, fy = THUMB.y + PAGE_H * THUMB.s * 0.5;
        const w = textW(c.text, 22) + 30;
        const x = lerp(fx, c.x, u), y = lerp(fy, c.y, u);
        return (
          <g key={c.text} opacity={clamp(u * 2)}>
            <rect x={x} y={y} width={w * u} height={CHIP_H} rx={10} fill="#0b1220" stroke={BLUE_HI} strokeWidth={2} />
            <T x={x + (w * u) / 2} y={y + 26} size={22} anchor="middle" o={u}>{c.text}</T>
          </g>
        );
      })}

      {/* action / outcome slots */}
      <Slot {...ACTION} color={GREEN} o={fAction} fill="rgba(74,222,128,0.06)">
        <T x={ACTION.x + 16} y={ACTION.y + 45} size={24} color={GREEN} weight={600}>action</T>
      </Slot>
      <Slot {...OUTCOME} color={GREY} dashed o={fOutcome} fill="rgba(148,163,184,0.05)">
        <T x={OUTCOME.x + 16} y={OUTCOME.y + 45} size={24} color={GREY} weight={600}>outcome: evidence only</T>
      </Slot>
      {fOutcome > 0.01 && (() => {
        const ox = lerp(TX_WIDE[5], OUTCOME.x + 392, fOutcome), oy = lerp(TAPE_Y, OUTCOME.y + 36, fOutcome);
        return (
          <g opacity={clamp(fOutcome * 2)}>
            <rect x={ox - 56} y={oy - 21} width={112} height={42} rx={21} fill="#14532d" stroke={GREEN} strokeWidth={2.5} strokeDasharray="7 5" />
            <T x={ox} y={oy + 8} size={24} anchor="middle" color={GREEN} weight={700}>Saved</T>
          </g>
        );
      })()}

      {/* ── the label tag: the click lifted off the tape */}
      {lift > 0.01 && (
        <g>
          {lift > 0.9 && fAction < 0.99 && (
            <line x1={fr.x + fr.w} x2={tagX - tagW / 2} y1={tagRest} y2={tagRest} stroke={GREEN} strokeWidth={2.5}
              opacity={(1 - fAction) * smooth(ramp(lift, 0.9, 1)) * 0.8} />
          )}
          <rect x={tagX - tagW / 2} y={tagY - tagH / 2} width={tagW} height={tagH} rx={lerp(6, tagH / 2, grow)}
            fill={lift > 0.5 ? `url(#${ID}-green-tag)` : `url(#${ID}-tick)`} stroke={GREEN} strokeWidth={3} />
          {cluePulse > 0.01 && (
            <rect x={tagX - tagW / 2 - 8} y={tagY - tagH / 2 - 8} width={tagW + 16} height={tagH + 16} rx={tagH / 2 + 8} fill="none" stroke={RED} strokeWidth={4} opacity={cluePulse} />
          )}
          <T x={tagX} y={tagY + tagSize * 0.36} size={tagSize} anchor="middle" color={GREEN} weight={800} o={smooth(ramp(lift, 0.6, 1))}>click Save</T>
          <T x={TAG.x} y={tagRest - 44} size={28} anchor="middle" color={GREEN} weight={800} o={smooth(ramp(lift, 0.7, 1)) * (1 - fAction)}>label</T>
          <T x={960} y={TAG.y + 72} size={24} anchor="middle" color={INK} weight={500} o={g(S.labelWords)}>= the answer we want it to guess</T>
        </g>
      )}

      {/* ── the leak: red dashed arrows from the future, stopped at the cut */}
      <CurveArrow x1={TX[4]} y1={TAPE_Y - 42} cx={850} cy={400} x2={CUT_X + 14} y2={382} draw={g(S.arrows)} />
      <CurveArrow x1={TX[5]} y1={TAPE_Y - 42} cx={920} cy={330} x2={CUT_X + 14} y2={342} draw={g(S.arrows)} />
      <Cross x={CUT_X} y={382} r={15} o={g(S.crosses)} />
      <Cross x={CUT_X} y={342} r={15} o={g(S.crosses) * (leak > 0.3 && leak < 0.95 ? 0.35 : 1)} />
      <T x={1190} y={300} size={26} anchor="end" color={RED} weight={700} o={g(S.stays)}>future stays out</T>

      {/* the toast tick, sliding through the × into the input, and back */}
      {leak > 0.01 && (
        <g>
          <Glow id={ID} x={leakPos.x} y={leakPos.y} r={70} color="red" o={0.6 + 0.4 * cluePulse} />
          <Tick id={ID} x={leakPos.x} y={leakPos.y} solid={0} color={RED} />
          <T x={leakPos.x} y={leakPos.y + 72} size={22} anchor="middle" color={RED} weight={700} o={smooth(ramp(leak, 0.85, 1))}>Saved</T>
        </g>
      )}

      {/* the score bar: a sketch, not data */}
      {barO > 0.01 && (
        <g opacity={barO}>
          <T x={790} y={243} size={26} anchor="end" color={INK} weight={700}>score</T>
          <rect x={810} y={214} width={370} height={38} rx={19} fill="rgba(148,163,184,0.12)" stroke="#64748b" strokeWidth={2} />
          <rect x={810} y={214} width={370 * level} height={38} rx={19} fill={barColor} opacity={0.9} />
          <T x={810} y={298} size={28} color={AMBER} weight={700} o={g(S.excellent)}>looks excellent</T>
          <T x={810} y={296} size={26} color={RED} weight={700} o={g(S.shortcut)}>a shortcut:</T>
          <T x={810} y={328} size={24} color={RED} weight={500} o={g(S.shortcut)}>the toast follows the click</T>
          <T x={810 + 370 * 0.5 + 14} y={298} size={28} color={GREEN} weight={700} o={g(S.honest)}>honest</T>
          <T x={790} y={276} size={20} anchor="end" color={GREY} weight={500}>a sketch,</T>
          <T x={790} y={300} size={20} anchor="end" color={GREY} weight={500}>not data</T>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
