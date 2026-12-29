// Agent Browser & the Replay Tape, chapter 1: a tunnel of three launch gates, seen in real perspective, with the
// browser window waiting at its far end. The camera dollies through the gates as each check is asked.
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
  FAIL,
  FAIL_LIT,
  FailBox,
  Glow,
  INK,
  MONO,
  OK,
  PageSketch,
  REC,
  RUN,
  TAPE_LIT,
  Tape,
  Tick,
  Token,
  Txt,
  UI,
  bump,
  clamp,
  lerp,
  mixHex,
  pageParts,
  smooth,
  stag,
  windowBar,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'agent-browser-replay-tape-1';

// ---------------------------------------------------------------------------
// The tunnel, in world units. A point (X, Y) at depth z is seen at scale F / (z - camera depth).
// ---------------------------------------------------------------------------
const VP = { x: 640, y: 300 };
const F = 2;
const ZA = [2, 2.8, 3.6]; // the three gates
const ZW = 4.5; // the browser window
const HW = 270; // half the width of a doorway
const FLOOR = 180;
const SPRING = -60;
const TOP = -200;
const T = 40; // thickness of a gate's frame
const PLATE = { X: HW + T / 2, y: -92, w: 116, h: 108 };
const WIN = { w: 520, h: 330, cy: -10 };
const TOKEN_R = 34;

const ZC0 = ZW - F / 1.23; // the window, close up
const ZC_OVER = -0.5; // all three gates
const ZC_FINAL = -0.2;
const focus = (k: number) => ZA[k] - F / 0.95;

interface P {
  x: number;
  y: number;
  s: number;
  d: number;
}
const proj = (X: number, Y: number, z: number, zc: number): P => {
  const d = z - zc;
  const s = F / Math.max(0.05, d);
  return { x: VP.x + X * s, y: VP.y + Y * s, s, d };
};
/** things very close to the camera fade before they pass it */
const nearFade = (d: number) => clamp((d - 0.32) / 0.3);

function openingPath(cx: number, cy: number, s: number, hw: number, top: number): string {
  const l = cx - hw * s;
  const r = cx + hw * s;
  const fy = cy + FLOOR * s;
  const sy = cy + SPRING * s;
  const ry = (SPRING - top) * s;
  return `M ${l} ${fy} L ${l} ${sy} A ${hw * s} ${ry} 0 0 1 ${r} ${sy} L ${r} ${fy} Z`;
}

// ---------------------------------------------------------------------------
// Line 0: the page in the window breaks into pieces that fall, and the tape catches them.
// Worked out once for the close-up camera.
// ---------------------------------------------------------------------------
const S0 = F / (ZW - ZC0);
const W0 = { x: VP.x - (WIN.w * S0) / 2, y: VP.y + (WIN.cy - WIN.h / 2) * S0, w: WIN.w * S0, h: WIN.h * S0 };
const BAR0 = windowBar(W0.h);
const CONTENT0 = { x: W0.x + 18, y: W0.y + BAR0 + 14, w: W0.w - 36, h: W0.h - BAR0 - 28 };
const TAPE0 = { x: 190, y: 380, w: 930, h: 100 };
interface Frag {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  release: number;
  land: number;
  tx: number;
  spin: number;
}
const FRAGS: Frag[] = (() => {
  const pieces: { x: number; y: number; w: number; h: number; color: string }[] = [];
  for (const p of pageParts(CONTENT0.x, CONTENT0.y, CONTENT0.w, CONTENT0.h, 0)) {
    const n = Math.max(1, Math.round(p.w / 70));
    for (let k = 0; k < n; k++) pieces.push({ x: p.x + (p.w / n) * k, y: p.y, w: p.w / n - 4, h: p.h, color: p.color });
  }
  const byX = [...pieces].sort((a, b) => a.x + a.w / 2 - (b.x + b.w / 2));
  const tOn = 4.95; // voice.on(0, 'caught'), give or take
  return byX.map((p, i) => {
    const h1 = Math.sin(i * 12.9898) * 43758.5453;
    const r = h1 - Math.floor(h1);
    return {
      ...p,
      release: 0.9 + (1 - (p.y - CONTENT0.y) / CONTENT0.h) * 0.5 + r * 0.4,
      land: tOn + 0.55 + (i / byX.length) * 1.3 + r * 0.25,
      tx: TAPE0.x + 50 + (i / (byX.length - 1)) * (TAPE0.w - 100),
      spin: (r - 0.5) * 70,
    };
  });
})();

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const D = v.duration;

  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const zc = tl.channel('zc', ZC0);
  // window
  const winH = tl.channel('winH', 1);
  const winOp = tl.channel('winOp', 1);
  const page = tl.channel('page', 1);
  const winTeal = tl.channel('winTeal', 0);
  // line 0
  const gone = tl.channel('gone', 0);
  const tape0 = tl.channel('tape0', 0);
  const tape0Out = tl.channel('tape0Out', 0);
  const tapeLabel = tl.channel('tapeLabel', 0);
  const rec0 = tl.channel('rec0', 0);
  // gates
  const floorIn = tl.channel('floorIn', 0);
  const archDraw = tl.channel('archDraw', 0);
  const door = [tl.channel('door1', 1), tl.channel('door2', 1), tl.channel('door3', 1)];
  const pass = [tl.channel('pass1', 0), tl.channel('pass2', 0), tl.channel('pass3', 0)];
  const flash = [tl.channel('flash1', 0), tl.channel('flash2', 0), tl.channel('flash3', 0)];
  const platePulse = tl.channel('platePulse', 0);
  // while the camera is at one gate, the plates of the gates behind it step back
  const plateVis = [tl.channel('plateVis1', 1), tl.channel('plateVis2', 1), tl.channel('plateVis3', 1)];
  const checksLabel = tl.channel('checksLabel', 0);
  const beforeLabel = tl.channel('beforeLabel', 0);
  const q = [tl.channel('q1', 0), tl.channel('q2', 0), tl.channel('q3', 0)];
  // token A: the first run
  const aZ = tl.channel('aZ', 1.7);
  const aX = tl.channel('aX', 0);
  const aOp = tl.channel('aOp', 0);
  const aFlash = tl.channel('aFlash', 0);
  const aHollow = tl.channel('aHollow', 0);
  const aHop = tl.channel('aHop', 0);
  const lblRun = tl.channel('lblRun', 0);
  const lblChromium = tl.channel('lblChromium', 0);
  const lblChromiumOk = tl.channel('lblChromiumOk', 0);
  const lblMissing = tl.channel('lblMissing', 0);
  // token B: firefox
  const bZ = tl.channel('bZ', 1.45);
  const bX = tl.channel('bX', 420);
  const bOp = tl.channel('bOp', 0);
  const bFlash = tl.channel('bFlash', 0);
  const bHop = tl.channel('bHop', 0);
  // door 2: the machine's shelf and the search
  const shelf = tl.channel('shelf', 0);
  const glass = tl.channel('glass', 0);
  const found = tl.channel('found', 0);
  const notFound = tl.channel('notFound', 0);
  const stopBar = tl.channel('stopBar', 0);
  // door 3: platforms
  const badges = tl.channel('badges', 0);
  const winBadge = tl.channel('winBadge', 0);
  // the error box
  const err = tl.channel('err', 0);
  const errGrow = tl.channel('errGrow', 0);
  const errOut = tl.channel('errOut', 0);
  const ordinary = tl.channel('ordinary', 0);
  const ordinaryX = tl.channel('ordinaryX', 0);
  const tag = tl.channel('tag', 0);
  const cmd = tl.channel('cmd', 0);
  // token C: the machine with Replay Chrome installed
  const cZ = tl.channel('cZ', 1.55);
  const cOp = tl.channel('cOp', 0);
  const cBright = tl.channel('cBright', 0);
  const lblInstalled = tl.channel('lblInstalled', 0);
  // the end
  const stamp = tl.channel('stamp', 0);
  const tapeHead = tl.channel('tapeHead', 0);
  const recOn = tl.channel('recOn', 0);
  const roll = tl.channel('roll', 0);
  const rollLen = tl.channel('rollLen', 0);
  const notLoaded = tl.channel('notLoaded', 0);
  const toToggle = tl.channel('toToggle', 0);
  const toggleX = tl.channel('toggleX', 0);
  const toggleLabel = tl.channel('toggleLabel', 0);
  const ticket = tl.channel('ticket', 0);
  const price = tl.channel('price', 0);

  // — line 0: the session closes, falls, and is caught —
  const closes = v.on(0, 'closes');
  tl.set(page, 0, closes + 0.05);
  tl.tween(winH, 0.012, { at: closes, dur: 1.0, ease: ease.move });
  tl.tween(winOp, 0, { at: closes + 1.1, dur: 0.8, ease: ease.enter });
  tl.tween(gone, 1, { at: v.on(0, 'gone') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gone, 0, { at: v.on(0, 'caught') + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(tape0, 1, { at: v.on(0, 'caught') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(tapeLabel, 1, { at: v.on(0, 'out') + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(rec0, 1, { at: v.on(0, 'always') - 0.05, dur: 0.4, ease: ease.enter });

  // — line 1: the gauntlet —
  const L1 = v.at(1);
  tl.tween(tapeLabel, 0, { at: L1, dur: 0.4, ease: ease.enter });
  tl.tween(tape0Out, 1, { at: L1, dur: 0.8, ease: ease.move });
  tl.tween(zc, ZC_OVER, { at: L1, dur: 1.0, ease: ease.move });
  tl.tween(floorIn, 1, { at: L1 + 0.1, dur: 0.9, ease: ease.enter });
  // the run appears once the camera has pulled back far enough to see it whole
  tl.tween(aOp, 1, { at: L1 + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(lblRun, 1, { at: L1 + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(archDraw, 1, { at: v.on(1, 'gauntlet') - 0.1, dur: 1.4, ease: ease.linear });
  door.forEach((d, k) => tl.tween(d, 0, { at: v.on(1, 'gauntlet') - 0.1 + k * 0.32 + 0.3, dur: 0.45, ease: ease.move }));
  const before = v.on(1, 'Before');
  tl.tween(winOp, 1, { at: before, dur: 0.3, ease: ease.enter });
  tl.tween(winH, 1, { at: before + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(beforeLabel, 1, { at: before + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(platePulse, 1, { at: v.on(1, 'three'), dur: 1.4, ease: ease.linear });
  tl.tween(checksLabel, 1, { at: v.on(1, 'three'), dur: 0.5, ease: ease.enter });

  // — line 2: door 1, chromium —
  const L2 = v.at(2);
  tl.tween(beforeLabel, 0, { at: L2 - 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(checksLabel, 0, { at: L2 - 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(lblRun, 0, { at: L2, dur: 0.3, ease: ease.enter });
  tl.tween(zc, focus(0), { at: L2, dur: 1.2, ease: ease.move });
  tl.tween(plateVis[1], 0, { at: L2, dur: 0.5, ease: ease.enter });
  tl.tween(plateVis[2], 0, { at: L2, dur: 0.5, ease: ease.enter });
  tl.tween(aX, -140, { at: L2, dur: 1.2, ease: ease.move });
  tl.tween(aZ, 1.86, { at: L2, dur: 1.2, ease: ease.move });
  tl.tween(q[0], 1, { at: L2 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(lblChromium, 1, { at: v.on(2, 'chromium') - 0.05, dur: 0.4, ease: ease.enter });
  // firefox rolls in and is bounced
  const any = v.on(2, 'Any');
  tl.tween(bOp, 1, { at: any, dur: 0.4, ease: ease.enter });
  tl.tween(bX, 120, { at: any, dur: 0.9, ease: ease.move });
  tl.tween(bZ, 1.86, { at: any, dur: 0.9, ease: ease.move });
  const fails = v.on(2, 'fails');
  tl.tween(bZ, 1.97, { at: fails - 0.35, dur: 0.35, ease: ease.enter });
  tl.tween(bFlash, 1, { at: fails, dur: 0.12, ease: ease.linear });
  tl.tween(bFlash, 0.55, { at: fails + 0.12, dur: 0.9, ease: ease.enter });
  tl.tween(flash[0], 1, { at: fails, dur: 0.1, ease: ease.linear });
  tl.tween(flash[0], 0, { at: fails + 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(bZ, 1.68, { at: fails, dur: 0.6, ease: ease.enter });
  tl.tween(bHop, 1, { at: fails, dur: 0.6, ease: ease.linear });
  // chromium goes through
  const rides = v.on(2, 'Replay');
  tl.tween(door[0], 1, { at: rides, dur: 0.7, ease: ease.move });
  tl.tween(pass[0], 1, { at: rides, dur: 0.5, ease: ease.enter });
  tl.tween(lblChromium, 0, { at: rides, dur: 0.3, ease: ease.enter });
  tl.tween(lblChromiumOk, 1, { at: rides, dur: 0.3, ease: ease.enter });
  tl.tween(aX, 0, { at: rides + 0.4, dur: 1.4, ease: ease.move });
  tl.tween(aZ, 2.58, { at: rides + 0.4, dur: 1.7, ease: ease.move });
  // leave after the line
  const end2 = v.end(2);
  tl.tween(bOp, 0, { at: end2 + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bX, 520, { at: end2 + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(q[0], 0, { at: end2 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lblChromiumOk, 0, { at: end2 + 0.6, dur: 0.4, ease: ease.enter });

  // — line 3: door 2, is Replay Chrome here? —
  const L3 = v.at(3);
  tl.tween(zc, focus(1), { at: L3, dur: 1.3, ease: ease.move });
  tl.tween(plateVis[1], 1, { at: L3 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(q[1], 1, { at: L3 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(shelf, 1, { at: v.on(3, 'resolve') - 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(glass, 1, { at: v.on(3, 'resolve'), dur: 1.25, ease: ease.move });
  tl.tween(found, 1, { at: v.on(3, 'Replay') + 0.35, dur: 0.45, ease: ease.pop });
  tl.tween(pass[1], 1, { at: v.on(3, 'Replay') + 0.35, dur: 0.5, ease: ease.enter });
  const ifNot = v.on(3, 'If');
  tl.tween(notFound, 1, { at: ifNot, dur: 0.5, ease: ease.enter });
  tl.tween(pass[1], 0, { at: ifNot, dur: 0.4, ease: ease.enter });
  tl.tween(stopBar, 1, { at: v.on(3, 'stops') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(flash[1], 1, { at: v.on(3, 'stops') + 0.35, dur: 0.1, ease: ease.linear });
  tl.tween(flash[1], 0, { at: v.on(3, 'stops') + 0.45, dur: 0.9, ease: ease.enter });
  // back to the real machine, which has it: door 2 opens
  const end3 = v.end(3);
  tl.tween(stopBar, 0, { at: end3 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(notFound, 0, { at: end3 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pass[1], 1, { at: end3 + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(door[1], 1, { at: end3 + 0.3, dur: 0.7, ease: ease.move });
  tl.tween(shelf, 0, { at: end3 + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(q[1], 0, { at: end3 + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(aZ, 3.38, { at: end3 + 0.55, dur: 1.4, ease: ease.move });

  // — line 4: door 3, the platform; the token is bounced and an error box stops the run —
  const L4 = v.at(4);
  tl.tween(zc, focus(2), { at: L4, dur: 1.3, ease: ease.move });
  tl.tween(plateVis[2], 1, { at: L4 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(q[2], 1, { at: L4 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(badges, 1, { at: v.on(4, 'mac') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(winBadge, 1, { at: v.on(4, 'linux') + 0.45, dur: 0.5, ease: ease.enter });
  tl.tween(aHollow, 1, { at: v.on(4, 'missing') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(lblMissing, 1, { at: v.on(4, 'missing'), dur: 0.4, ease: ease.enter });
  const bounced = v.on(4, 'bounced');
  tl.tween(aZ, 3.58, { at: bounced - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(aFlash, 1, { at: bounced, dur: 0.12, ease: ease.linear });
  tl.tween(aFlash, 0.5, { at: bounced + 0.12, dur: 0.8, ease: ease.enter });
  tl.tween(flash[2], 1, { at: bounced, dur: 0.1, ease: ease.linear });
  tl.tween(flash[2], 0, { at: bounced + 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(aZ, 3.2, { at: bounced, dur: 0.6, ease: ease.enter });
  tl.tween(aHop, 1, { at: bounced, dur: 0.6, ease: ease.linear });
  tl.tween(err, 1, { at: v.on(4, 'boxed') - 0.05, dur: 0.4, ease: ease.pop });

  // — line 5: what the box says —
  tl.tween(errGrow, 1, { at: v.at(5), dur: 1.0, ease: ease.move });
  tl.tween(q[2], 0, { at: v.at(5), dur: 0.3, ease: ease.enter });
  tl.tween(lblMissing, 0, { at: v.at(5), dur: 0.3, ease: ease.enter });
  tl.tween(ordinary, 1, { at: v.on(5, 'ordinary') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ordinaryX, 1, { at: v.on(5, 'ordinary') + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(tag, 1, { at: v.on(5, 'tagged') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(cmd, 1, { at: v.on(5, 'exactly') - 0.05, dur: 0.5, ease: ease.enter });

  // — line 6: the machine that has it; every gate opens —
  const L6 = v.at(6);
  tl.tween(errOut, 1, { at: L6, dur: 0.55, ease: ease.move });
  tl.tween(ordinary, 0, { at: L6, dur: 0.4, ease: ease.enter });
  tl.tween(aOp, 0, { at: L6, dur: 0.4, ease: ease.enter });
  tl.tween(badges, 0, { at: L6, dur: 0.4, ease: ease.enter });
  tl.tween(winBadge, 0, { at: L6, dur: 0.4, ease: ease.enter });
  // pull back first, then the gates drop shut again, far side first
  tl.tween(zc, ZC_OVER, { at: L6, dur: 1.3, ease: ease.move });
  door.forEach((d, k) => tl.tween(d, 0, { at: L6 + 1.35 + (2 - k) * 0.14, dur: 0.45, ease: ease.move }));
  pass.forEach((p) => tl.tween(p, 0, { at: L6 + 1.3, dur: 0.4, ease: ease.enter }));
  tl.tween(cOp, 1, { at: Math.max(v.on(6, 'machine'), L6 + 1.2), dur: 0.5, ease: ease.enter });
  tl.tween(lblInstalled, 1, { at: v.on(6, 'installed') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(platePulse, 2, { at: v.on(6, 'Same'), dur: 1.2, ease: ease.linear });
  const opens = v.on(6, 'every');
  door.forEach((d, k) => {
    tl.tween(d, 1, { at: opens + k * 0.4, dur: 0.5, ease: ease.move });
    tl.tween(pass[k], 1, { at: opens + k * 0.4, dur: 0.4, ease: ease.enter });
  });
  const clears = v.on(7, 'clears');
  tl.tween(cZ, ZA[2] + 0.05, { at: opens + 0.2, dur: clears - opens - 0.2, ease: (u) => u * u * (1.6 - 0.6 * u) });
  tl.tween(cBright, 1, { at: opens + 0.2, dur: clears - opens, ease: ease.linear });
  tl.tween(lblInstalled, 0, { at: v.end(6) + 0.2, dur: 0.4, ease: ease.enter });

  // — line 7: the flag is stamped; the tape rolls before any page —
  tl.tween(cZ, ZW, { at: clears, dur: 0.8, ease: ease.enter });
  tl.tween(cOp, 0, { at: clears + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(zc, ZC0, { at: clears - 0.2, dur: 2.0, ease: ease.move });
  const stamps = v.on(7, 'stamps');
  tl.tween(stamp, 1, { at: stamps - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(winTeal, 1, { at: stamps + 0.25, dur: 0.4, ease: ease.enter });
  tl.tween(tapeHead, 1, { at: v.on(7, 'recording') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(recOn, 1, { at: v.on(7, 'recording'), dur: 0.35, ease: ease.enter });
  const rolling = v.on(7, 'tape');
  tl.tween(rollLen, 1, { at: rolling - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(roll, 260, { at: rolling - 0.1, dur: D - rolling + 0.1, ease: ease.linear });
  tl.tween(notLoaded, 1, { at: v.on(7, 'before') - 0.05, dur: 0.5, ease: ease.enter });

  // — line 8: no off switch; the price of admission —
  const L8 = v.at(8);
  tl.tween(notLoaded, 0, { at: L8 - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(zc, ZC_FINAL, { at: L8, dur: 1.8, ease: ease.move });
  tl.tween(toToggle, 1, { at: v.on(8, 'flag') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(toggleX, 1, { at: v.on(8, 'off') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(toggleLabel, 1, { at: v.on(8, 'off'), dur: 0.4, ease: ease.enter });
  tl.tween(ticket, 1, { at: v.on(8, 'being') - 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(price, 1, { at: v.on(8, 'price') - 0.1, dur: 0.4, ease: ease.enter });

  return {
    tl,
    clock,
    zc,
    winH,
    winOp,
    page,
    winTeal,
    gone,
    tape0,
    tape0Out,
    tapeLabel,
    rec0,
    floorIn,
    archDraw,
    door,
    pass,
    flash,
    platePulse,
    plateVis,
    checksLabel,
    beforeLabel,
    q,
    aZ,
    aX,
    aOp,
    aFlash,
    aHollow,
    aHop,
    lblRun,
    lblChromium,
    lblChromiumOk,
    lblMissing,
    bZ,
    bX,
    bOp,
    bFlash,
    bHop,
    shelf,
    glass,
    found,
    notFound,
    stopBar,
    badges,
    winBadge,
    err,
    errGrow,
    errOut,
    ordinary,
    ordinaryX,
    tag,
    cmd,
    cZ,
    cOp,
    cBright,
    lblInstalled,
    stamp,
    tapeHead,
    recOn,
    roll,
    rollLen,
    notLoaded,
    toToggle,
    toggleX,
    toggleLabel,
    ticket,
    price,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
const QUESTIONS = ['Is it Chromium?', 'Is Replay Chrome here?', 'Installed for this platform?'];

function Gate({ k, zc, s: st }: { k: number; zc: number; s: SceneState }) {
  const sc = scene;
  const z = ZA[k];
  const p = proj(0, 0, z, zc);
  if (p.d < 0.3) return null;
  const near = nearFade(p.d);
  const drawU = stag(st.get(sc.archDraw), k, 3, 1.4);
  if (drawU <= 0.01) return null;
  const rise = (1 - smooth(drawU)) * 60 * p.s;
  const cy = p.y + rise;
  const s = p.s;
  const op = near * smooth(drawU);
  const openU = st.get(sc.door[k]);
  const passU = st.get(sc.pass[k]);
  const fl = st.get(sc.flash[k]);
  const inner = openingPath(p.x, cy, s, HW, TOP);
  const outer = openingPath(p.x, cy, s, HW + T, TOP - T);
  const rim = fl > 0.02 ? mixHex('#9fb3c2', FAIL_LIT, fl) : mixHex('#9fb3c2', OK, passU);

  // portcullis bars, clipped to the doorway; they slide up as the door opens
  const gH = (FLOOR - TOP + 30) * s;
  const lift = smooth(openU) * gH;
  const bars: ReactNode[] = [];
  const nb = 9;
  const barW = 12 * s;
  const barColor = fl > 0.02 ? mixHex('#8fa3b3', FAIL_LIT, fl) : '#8fa3b3';
  for (let i = 1; i <= nb; i++) {
    const bx = p.x - HW * s + (i * 2 * HW * s) / (nb + 1);
    const yb = cy + FLOOR * s - lift;
    const yt = cy + (TOP - 10) * s - lift;
    bars.push(
      <path
        key={`b${i}`}
        d={`M ${bx - barW / 2} ${yt} L ${bx + barW / 2} ${yt} L ${bx + barW / 2} ${yb - 16 * s} L ${bx} ${yb} L ${bx - barW / 2} ${yb - 16 * s} Z`}
        fill={barColor}
        opacity={0.85}
      />,
    );
    bars.push(<rect key={`h${i}`} x={bx - barW / 2 + 2 * s} y={yt} width={barW * 0.3} height={Math.max(0, yb - yt - 18 * s)} fill="#ffffff" opacity={0.18} />);
  }
  for (const hy of [-120, 0, 110]) {
    const yy = cy + hy * s - lift;
    bars.push(<rect key={`r${hy}`} x={p.x - HW * s} y={yy - 6 * s} width={2 * HW * s} height={12 * s} fill={barColor} opacity={0.8} />);
  }
  const clip = `${ID}-door-${k}`;
  // plate with the gate's number
  // plates hang on the pillars, left, right, left, so that no plate hides another
  const side = k === 1 ? 1 : -1;
  const px = p.x + side * PLATE.X * s;
  const py = cy + PLATE.y * s;
  const pw = PLATE.w * s;
  const ph = PLATE.h * s;
  const plateOp = clamp((1.25 - s) / 0.25) * st.get(sc.plateVis[k]);
  const pp = st.get(sc.platePulse);
  const ph2 = pp <= 0 || pp >= 2 || pp === 1 ? -1 : pp % 1;
  const pulse = ph2 < 0 ? 0 : bump(clamp(ph2 * 3.2 - k));
  return (
    <g opacity={op}>
      <defs>
        <clipPath id={clip}>
          <path d={inner} />
        </clipPath>
      </defs>
      {/* floor shadow line at the gate */}
      <path d={`${outer} ${inner}`} fillRule="evenodd" fill={`url(#${ID}-stone)`} stroke="#0a1218" strokeWidth={1} />
      <path d={inner} fill="none" stroke={rim} strokeWidth={Math.max(1.5, 4 * s)} opacity={0.9} />
      <path d={outer} fill="none" stroke={RUN} strokeOpacity={0.22} strokeWidth={Math.max(1, 2 * s)} />
      {passU > 0.02 && <path d={inner} fill={OK} opacity={0.05 * passU} />}
      <g clipPath={`url(#${clip})`}>{bars}</g>
      {/* plate */}
      <g opacity={plateOp}>
        <rect x={px - pw / 2} y={py - ph / 2} width={pw} height={ph} rx={14 * s} fill="#0e1a22" stroke={passU > 0.5 ? OK : RUN} strokeWidth={Math.max(1.5, 3.5 * s)} />
        <Glow x={px} y={py} r={pw * 0.9} color={INK} opacity={pulse * 0.9} />
        <text x={px - 16 * s * passU} y={py + 28 * s} fontSize={80 * s * (1 + 0.15 * pulse)} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={INK}>
          {k + 1}
        </text>
        <Check x={px + 32 * s} y={py - 18 * s} r={14 * s} progress={passU} />
      </g>
    </g>
  );
}

function Floor({ zc, u, t }: { zc: number; u: number; t: number }) {
  if (u <= 0.01) return null;
  const zNear = zc + 0.45;
  const zFar = ZW + 0.25;
  const a = proj(-(HW + T + 90), FLOOR, zNear, zc);
  const b = proj(HW + T + 90, FLOOR, zNear, zc);
  const c = proj(HW + T + 90, FLOOR, zFar, zc);
  const d = proj(-(HW + T + 90), FLOOR, zFar, zc);
  // light running along the floor towards the far end
  const dashes: ReactNode[] = [];
  for (let j = 0; j < 14; j++) {
    const zz = zNear + 0.1 + (((j * 0.22 + t * 0.12) % 3.1) + 3.1) % 3.1;
    if (zz > zFar - 0.05) continue;
    const p1 = proj(0, FLOOR, zz, zc);
    const p2 = proj(0, FLOOR, zz + 0.06, zc);
    dashes.push(<line key={j} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={TAPE_LIT} strokeWidth={Math.max(1.5, 6 * p1.s)} strokeLinecap="round" opacity={0.35 * clamp((zFar - zz) / 1)} />);
  }
  const e1 = proj(-HW, FLOOR, zNear, zc);
  const e2 = proj(-HW, FLOOR, zFar, zc);
  const e3 = proj(HW, FLOOR, zNear, zc);
  const e4 = proj(HW, FLOOR, zFar, zc);
  return (
    <g opacity={u}>
      <path d={`M ${a.x} ${a.y} L ${b.x} ${b.y} L ${c.x} ${c.y} L ${d.x} ${d.y} Z`} fill={`url(#${ID}-floor)`} />
      <line x1={e1.x} y1={e1.y} x2={e2.x} y2={e2.y} stroke={TAPE_LIT} strokeOpacity={0.18} strokeWidth={2} />
      <line x1={e3.x} y1={e3.y} x2={e4.x} y2={e4.y} stroke={TAPE_LIT} strokeOpacity={0.18} strokeWidth={2} />
      {dashes}
    </g>
  );
}

function tokenAt(X: number, z: number, zc: number, hop = 0) {
  const p = proj(X, FLOOR - TOKEN_R - Math.sin(clamp(hop) * Math.PI) * 50, z, zc);
  return { ...p, r: TOKEN_R * p.s };
}

/** The box of folders on this machine (door 2), the magnifying glass and what it finds. */
function Shelf({ zc, s: st }: { zc: number; s: SceneState }) {
  const sc = scene;
  const u = st.get(sc.shelf);
  if (u <= 0.01) return null;
  const z = ZA[1] - 0.03;
  const p = proj(0, 0, z, zc);
  const s = p.s;
  const boxes: ReactNode[] = [];
  const bw = 96;
  const bh = 72;
  const xs = [-180, -60, 60, 180];
  const fnd = st.get(sc.found);
  const nf = st.get(sc.notFound);
  const by = 30;
  xs.forEach((X, i) => {
    const isIt = i === 2;
    const x = p.x + (X - bw / 2) * s;
    const y = p.y + (by - bh / 2) * s;
    const lit = isIt ? fnd * (1 - nf) : 0;
    boxes.push(
      <g key={i} opacity={isIt ? 1 : 0.85}>
        {isIt && nf > 0.02 && <rect x={x} y={y} width={bw * s} height={bh * s} rx={8 * s} fill="none" stroke={FAIL_LIT} strokeWidth={2.5} strokeDasharray="8 6" opacity={nf} />}
        <g opacity={isIt ? 1 - nf : 1}>
          <rect x={x} y={y} width={bw * s} height={bh * s} rx={8 * s} fill={isIt ? mixHex('#1a3a40', '#1e5a58', lit) : '#1c2a35'} stroke={isIt ? mixHex('#6b8496', TAPE_LIT, lit) : '#4a5d6d'} strokeWidth={isIt ? 3 : 2} />
          <rect x={x + 10 * s} y={y - 10 * s} width={36 * s} height={12 * s} rx={4 * s} fill={isIt ? mixHex('#33505e', TAPE_LIT, lit) : '#3a4c5a'} />
        </g>
        {isIt && <Glow x={x + (bw * s) / 2} y={y + (bh * s) / 2} r={bw * s} color={TAPE_LIT} opacity={lit} />}
      </g>,
    );
  });
  // the glass sweeps left to right and stops on the third box
  const g = st.get(sc.glass);
  const gx = p.x + lerp(-260, 60, g) * s;
  const gy = p.y + (by - 6 + Math.sin(g * Math.PI * 3) * 14) * s;
  const gr = 44 * s;
  const tx = p.x + 60 * s;
  const ty = p.y + (by + bh / 2 + 30) * s;
  return (
    <g opacity={u}>
      <rect x={p.x - 250 * s} y={p.y + (by - bh / 2 - 34) * s} width={500 * s} height={(bh + 62) * s} rx={14 * s} fill="#0c161d" stroke="#4a5d6d" strokeWidth={2} opacity={0.94} />
      <Txt x={p.x - 236 * s} y={p.y + (by - bh / 2 - 12) * s} size={20} anchor="start" color={DIM} weight={700}>
        this machine
      </Txt>
      {boxes}
      <g opacity={g > 0.01 ? 1 : 0}>
        <circle cx={gx} cy={gy} r={gr} fill="#bfefff" fillOpacity={0.08} stroke={INK} strokeWidth={5 * s} />
        <line x1={gx + gr * 0.72} y1={gy + gr * 0.72} x2={gx + gr * 1.55} y2={gy + gr * 1.55} stroke={INK} strokeWidth={10 * s} strokeLinecap="round" />
      </g>
      <Txt x={tx} y={ty} size={26} color={TAPE_LIT} opacity={fnd * (1 - nf)}>
        Replay Chrome
      </Txt>

    </g>
  );
}

function Badges({ zc, s: st }: { zc: number; s: SceneState }) {
  const sc = scene;
  const gone = 1 - st.get(sc.err);
  const u = st.get(sc.badges) * gone;
  const wu = st.get(sc.winBadge) * gone;
  if (u <= 0.01 && wu <= 0.01) return null;
  const p = proj(0, 0, ZA[2] + 0.02, zc);
  const names = ['macOS', 'Linux', 'Windows'];
  const out: ReactNode[] = [];
  names.forEach((name, i) => {
    const a = i < 2 ? stag(u, i, 2, 1) : wu;
    if (a <= 0.01) return;
    const bw = 158;
    const bh = 56;
    const x = p.x + (i - 1) * 172 - bw / 2;
    const y = p.y - 20 - bh / 2 + (1 - a) * 20;
    const ok = i < 2;
    out.push(
      <g key={name} opacity={smooth(a)}>
        <rect x={x} y={y} width={bw} height={bh} rx={bh / 2} fill={ok ? '#0f2c26' : '#151c22'} stroke={ok ? OK : '#5d6b77'} strokeWidth={3} />
        <text x={x + bw / 2} y={y + bh / 2 + 10} fontSize={28} fontWeight={700} fontFamily={UI} textAnchor="middle" fill={ok ? INK : '#7d8b97'}>
          {name}
        </text>
        {!ok && <line x1={x + 12} y1={y + bh / 2} x2={x + bw - 12} y2={y + bh / 2} stroke={FAIL_LIT} strokeWidth={4} strokeLinecap="round" />}
      </g>,
    );
  });
  return <g>{out}</g>;
}

function ErrorBox({ s: st, t }: { s: SceneState; t: number }) {
  const sc = scene;
  const inU = st.get(sc.err);
  const out = st.get(sc.errOut);
  if (inU <= 0.01 || out >= 0.99) return null;
  const g = st.get(sc.errGrow);
  const A = { x: 330, y: 150, w: 620, h: 250 };
  const B = { x: 300, y: 118, w: 920, h: 290 };
  const x = lerp(A.x, B.x, g);
  const y0 = lerp(A.y, B.y, g);
  const w = lerp(A.w, B.w, g);
  const hFull = lerp(A.h, B.h, g);
  // it slams down from above, and is wiped away upwards
  const drop = (1 - clamp(inU)) * -120;
  const h = hFull * (1 - smooth(out));
  const y = y0 + drop;
  const tagU = st.get(sc.tag);
  const cmdU = st.get(sc.cmd);
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);
  return (
    <g opacity={clamp(inU * 1.6)}>
      <FailBox x={x} y={y} w={w} h={h}>
        <g opacity={(1 - smooth(out * 2)) * 1}>
          {/* the first look: a big cross and two words */}
          <g opacity={1 - smooth(tagU * 2.5)}>
            <Cross x={x + 120} y={y + lerp(h / 2, 92, g)} r={46} />
            <Txt x={x + 210} y={y + lerp(h / 2, 92, g) + 18} size={52} anchor="start" weight={800} halo={false}>
              run stopped
            </Txt>
          </g>
          {/* opened up: the tag and the command */}
          <g opacity={smooth(g) * smooth(tagU * 2.5)}>
            <Cross x={x + 58} y={y + 78} r={16} />
            <Chip x={x + 96} y={y + 78} text={'REPLAY_REQUIRED:'.slice(0, Math.round(tagU * 16))} size={40} color={FAIL_LIT} fill="#3a1110" textColor="#ffd9d5" anchor="start" opacity={tagU > 0.02 ? 1 : 0} />
            <g opacity={cmdU}>
              <Txt x={x + 60} y={y + 214} size={40} anchor="start" weight={700} halo={false}>
                Run:
              </Txt>
              <rect x={x + 160 - 6} y={y + 168} width={560} height={70} rx={35} fill={TAPE_LIT} opacity={0.12 + 0.08 * pulse} />
              <Chip x={x + 160} y={y + 203} text="agent-browser install" size={40} color={TAPE_LIT} fill="#0b2526" textColor="#dffcf8" anchor="start" />
            </g>
          </g>
        </g>
      </FailBox>
    </g>
  );
}

function Ordinary({ s: st }: { s: SceneState }) {
  const u = st.get(scene.ordinary);
  if (u <= 0.01) return null;
  const xU = st.get(scene.ordinaryX);
  const x = 56;
  const y = 176;
  const w = 206;
  const h = 150;
  return (
    <g opacity={smooth(u)}>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#141c23" stroke="#5d6b77" strokeWidth={3} />
      <Txt x={x + w / 2} y={y + 64} size={28} color="#aab6c1" halo={false}>
        ordinary
      </Txt>
      <Txt x={x + w / 2} y={y + 102} size={28} color="#aab6c1" halo={false}>
        error
      </Txt>
      <g opacity={xU}>
        <line x1={x - 8} y1={y - 8} x2={x - 8 + (w + 16) * xU} y2={y - 8 + (h + 16) * xU} stroke={FAIL_LIT} strokeWidth={6} strokeLinecap="round" />
        <line x1={x + w + 8} y1={y - 8} x2={x + w + 8 - (w + 16) * xU} y2={y - 8 + (h + 16) * xU} stroke={FAIL_LIT} strokeWidth={6} strokeLinecap="round" />
      </g>
      <Txt x={x + w / 2} y={y + h + 44} size={26} color={INK} opacity={xU}>
        not this
      </Txt>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const sc: Scene = scene;
  const t = s.get(sc.clock);
  const zc = s.get(sc.zc);

  // — the browser window at the far end —
  const wp = proj(0, WIN.cy, ZW, zc);
  const ww = WIN.w * wp.s;
  const whFull = WIN.h * wp.s;
  const wh = whFull * s.get(sc.winH);
  const wx = wp.x - ww / 2;
  const wy = wp.y - wh / 2;
  const winOp = s.get(sc.winOp) * nearFade(wp.d);
  const teal = s.get(sc.winTeal);
  const pageU = s.get(sc.page);
  const bar = windowBar(whFull);
  const contentBox = { x: wx + 18 * wp.s / S0, y: wy + bar + 14 * wp.s / S0, w: ww - (36 * wp.s) / S0, h: wh - bar - (28 * wp.s) / S0 };

  // — the tape that rolls out of the window (line 7 on) —
  const headU = s.get(sc.tapeHead);
  const lenU = s.get(sc.rollLen);
  const tapeX = wx + ww + 44 * wp.s;
  const tapeH = 74 * wp.s;
  const tapeLen = Math.min(250 * wp.s, 1236 - tapeX) * lenU;
  const tapeY = wp.y + 40 * wp.s - tapeH / 2;

  // — tokens —
  const aOp = s.get(sc.aOp);
  const A = tokenAt(s.get(sc.aX), s.get(sc.aZ), zc, s.get(sc.aHop));
  const bOp = s.get(sc.bOp);
  const B = tokenAt(s.get(sc.bX), s.get(sc.bZ), zc, s.get(sc.bHop));
  const cOp = s.get(sc.cOp);
  const C = tokenAt(0, s.get(sc.cZ), zc);
  const bob = Math.sin(t * 2.2) * 3;

  // gates and tokens, far to near
  const items: { z: number; node: ReactNode }[] = [];
  for (let k = 0; k < 3; k++) items.push({ z: ZA[k], node: <Gate key={`g${k}`} k={k} zc={zc} s={s} /> });
  items.push({ z: ZA[1] - 0.03, node: <Shelf key="shelf" zc={zc} s={s} /> });
  if (aOp > 0.01 && A.d > 0.3)
    items.push({ z: s.get(sc.aZ), node: <Token key="a" x={A.x} y={A.y + bob} r={A.r} hollow={s.get(sc.aHollow)} flash={s.get(sc.aFlash) * (1 - s.get(sc.errOut))} opacity={aOp * nearFade(A.d)} /> });
  if (bOp > 0.01 && B.d > 0.3) items.push({ z: s.get(sc.bZ), node: <Token key="b" x={B.x} y={B.y - bob} r={B.r} grey flash={s.get(sc.bFlash)} opacity={bOp} /> });
  if (cOp > 0.01 && C.d > 0.3) items.push({ z: s.get(sc.cZ), node: <Token key="c" x={C.x} y={C.y + bob} r={C.r} bright={s.get(sc.cBright)} opacity={cOp * nearFade(C.d)} /> });
  items.sort((a, b) => b.z - a.z);

  // — line 0 —
  const tape0 = s.get(sc.tape0);
  const tape0Out = s.get(sc.tape0Out);
  const tape0Op = 1 - tape0Out;
  const tape0Shift = (1 - tape0) * -1300 + tape0Out * -200;
  const fragNodes: ReactNode[] = [];
  if (t > 0.8 && tape0Op > 0.01) {
    FRAGS.forEach((f, i) => {
      if (t < f.release) {
        return;
      }
      const u = clamp((t - f.release) / (f.land - f.release));
      if (u < 1) {
        const fall = u * 0.45 + u * u * 0.55;
        const x = lerp(f.x, f.tx - 7, smooth(u));
        const y = lerp(f.y, TAPE0.y + 30, fall);
        const morph = smooth((u - 0.7) / 0.3);
        const w = lerp(f.w, 14, morph);
        const h = lerp(f.h, 40, morph);
        const dim = t < 4.9 ? 1 - 0.55 * clamp((t - f.release) / 2.5) : 0.45 + 0.55 * clamp((t - 4.9) / 0.6);
        fragNodes.push(
          <rect key={i} x={x} y={y} width={w} height={h} rx={Math.min(h / 2, 6)} fill={mixHex(f.color.startsWith('#') ? f.color : '#9fb3c2', '#8af0e4', morph)} opacity={dim} transform={`rotate(${f.spin * u * (1 - morph)}, ${x + w / 2}, ${y + h / 2})`} />,
        );
      } else {
        fragNodes.push(<Tick key={i} x={f.tx + tape0Shift} cy={TAPE0.y + TAPE0.h / 2} h={40} color="#8af0e4" glow={clamp((t - f.land) / 0.4) < 1 ? 1 - clamp((t - f.land) / 0.6) : 0} opacity={tape0Op} />);
      }
    });
  }

  // — the stamp, then the toggle it becomes —
  const stampU = s.get(sc.stamp);
  const tog = s.get(sc.toToggle);
  const stampS = 1 + (1 - stampU) * 1.2;
  const sx0 = wx + ww * 0.36;
  const sy0 = wy + whFull * 0.3;
  const TG = { x: 196, y: 112 };
  const stampX = lerp(sx0, TG.x, smooth(tog));
  const stampY = lerp(sy0, TG.y, smooth(tog));
  const ticketU = s.get(sc.ticket);
  // (the ticket arrives with its first line; its second is stamped on the word)
  const recOn = s.get(sc.recOn);
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);

  const aLabelY = A.y - A.r - 26;
  const qp = (k: number) => proj(0, -128, ZA[k], zc);

  return (
    <g>
      <CastDefs />
      <defs>
        <linearGradient id={`${ID}-stone`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor="#2a3d4b" />
          <stop offset="1" stopColor="#111c24" />
        </linearGradient>
        <linearGradient id={`${ID}-floor`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#173038" stopOpacity={0.9} />
          <stop offset="1" stopColor="#0d1a21" stopOpacity={0.2} />
        </linearGradient>
      </defs>

      <Floor zc={zc} u={s.get(sc.floorIn)} t={t} />

      {/* the browser window, at the far end */}
      <BrowserWindow x={wx} y={wy} w={ww} h={Math.max(1.5, wh)} opacity={winOp} border={mixHex(RUN, TAPE_LIT, teal)} glow={teal} url={wh > 200 ? 'app.example.com' : undefined}>
        {pageU > 0.01 && wh > bar * 2 && <PageSketch {...contentBox} fill={pageU} variant={0} />}
        {/* a little cursor so the open page is alive */}
        {pageU > 0.01 && wh > bar * 2 && <path d={`M ${contentBox.x + contentBox.w * (0.55 + 0.12 * Math.sin(t * 1.3))} ${contentBox.y + contentBox.h * (0.45 + 0.1 * Math.cos(t * 1.1))} l 0 26 l 7 -6 l 9 14 l 5 -3 l -9 -13 l 10 -1 Z`} fill={INK} stroke="#0a141b" strokeWidth={1.5} />}
        <Txt x={wp.x} y={wy + bar + (wh - bar) / 2 + 12 * (wp.s / S0)} size={30 * (wp.s / S0)} color={DIM} weight={600} opacity={s.get(sc.notLoaded) * (wp.s / S0 > 0.66 ? 1 : 0)}>
          page: not loaded yet
        </Txt>
      </BrowserWindow>
      {/* the stamp on the window */}
      {stampU > 0.01 && (
        <g opacity={clamp(stampU * 2)} transform={`translate(${stampX}, ${stampY}) rotate(${lerp(-7, 0, tog)}) scale(${stampS * lerp(1, 0.62, tog)})`}>
          <rect x={-262} y={-44} width={524} height={88} rx={14} fill="#0b2526" stroke={TAPE_LIT} strokeWidth={5} />
          <text x={0} y={14} fontSize={42} fontFamily={MONO} fontWeight={800} textAnchor="middle" fill="#dffcf8">
            recording flag: ON
          </text>
        </g>
      )}
      {/* the toggle has no off position */}
      {tog > 0.5 && (
        <g opacity={smooth((tog - 0.5) * 2)}>
          {(() => {
            const xU = s.get(sc.toggleX);
            const x = TG.x - 70;
            const y = TG.y + 52;
            return (
              <g>
                <rect x={x} y={y} width={140} height={56} rx={28} fill="#0b2526" stroke={TAPE_LIT} strokeWidth={3} />
                <circle cx={x + 112} cy={y + 28} r={21} fill={REC} />
                <text x={x + 26} y={y + 36} fontSize={22} fontFamily={UI} fontWeight={800} fill="#6b8a90">
                  off
                </text>
                <g opacity={xU} stroke={FAIL_LIT} strokeWidth={5} strokeLinecap="round">
                  <line x1={x + 14} y1={y + 12} x2={x + 14 + 52 * xU} y2={y + 44} />
                  <line x1={x + 66} y1={y + 12} x2={x + 66 - 52 * xU} y2={y + 44} />
                </g>
              </g>
            );
          })()}
          <Txt x={TG.x} y={TG.y + 150} size={30} opacity={s.get(sc.toggleLabel)}>
            no off switch
          </Txt>
        </g>
      )}

      {/* the tape rolling out of the window */}
      {headU > 0.01 && winOp > 0.01 && (
        <g opacity={headU}>
          <Tape x={tapeX} y={tapeY} w={Math.max(2, tapeLen)} h={tapeH} scroll={-s.get(sc.roll) * wp.s} rec={recOn} pulse={pulse} clipId={`${ID}-roll`} />
        </g>
      )}

      {items.map((it) => it.node)}

      {/* line 0: session gone, the tape that catches it */}
      {tape0Op > 0.01 && (
        <g opacity={tape0Op}>
          {tape0 > 0.01 && (
            <Tape x={TAPE0.x + tape0Shift} y={TAPE0.y} w={TAPE0.w} h={TAPE0.h} scroll={t * 30} rec={s.get(sc.rec0)} pulse={pulse} clipId={`${ID}-tape0`} />
          )}
          {fragNodes}
        </g>
      )}
      <Txt x={640} y={318} size={72} weight={800} color={INK} opacity={s.get(sc.gone)}>
        session gone
      </Txt>
      <Txt x={TAPE0.x + TAPE0.w / 2 + tape0Shift} y={TAPE0.y - 30} size={34} color={TAPE_LIT} opacity={s.get(sc.tapeLabel) * tape0Op}>
        the tape = what the browser did
      </Txt>

      {/* line 1 labels */}
      <Txt x={60} y={118} size={32} anchor="start" opacity={s.get(sc.checksLabel)}>
        3 launch checks
      </Txt>
      <Txt x={60} y={160} size={26} anchor="start" color={DIM} opacity={s.get(sc.beforeLabel)}>
        before any page loads
      </Txt>

      {/* token labels */}
      <Txt x={A.x} y={aLabelY} size={28} opacity={s.get(sc.lblRun) * aOp}>
        the run
      </Txt>
      <Txt x={A.x} y={aLabelY} size={30} opacity={s.get(sc.lblChromium) * aOp}>
        chromium
      </Txt>
      <Txt x={A.x} y={aLabelY} size={30} color={OK} opacity={s.get(sc.lblChromiumOk) * aOp}>
        chromium ✓
      </Txt>
      <Txt x={A.x} y={aLabelY} size={28} color={FAIL_LIT} opacity={s.get(sc.lblMissing) * aOp * (1 - s.get(sc.err))}>
        Replay Chrome missing
      </Txt>
      <Txt x={B.x} y={B.y - B.r - 26} size={30} color={s.get(sc.bFlash) > 0.05 ? FAIL_LIT : INK} opacity={bOp}>
        {s.get(sc.bFlash) > 0.05 ? 'firefox ✗' : 'firefox'}
      </Txt>
      <Txt x={C.x} y={C.y - C.r - 26} size={28} color={TAPE_LIT} opacity={s.get(sc.lblInstalled) * cOp}>
        Replay Chrome installed
      </Txt>

      {/* the question each gate asks, on its doorway */}
      {[0, 1, 2].map((k) => {
        const u = s.get(sc.q[k]);
        if (u <= 0.01) return null;
        const p = qp(k);
        return (
          <Txt key={k} x={p.x} y={p.y} size={34} weight={700} opacity={u * (1 - s.get(sc.err) * (k === 2 ? 1 : 0))}>
            {QUESTIONS[k]}
          </Txt>
        );
      })}

      {/* door 2: found, or not, and the stop bar */}
      {(() => {
        const p = proj(0, 0, ZA[1], zc);
        const pf = proj(0, 0, ZA[1] - 0.03, zc);
        const fnd = s.get(sc.found);
        const nf = s.get(sc.notFound);
        const sb = s.get(sc.stopBar);
        return (
          <g>
            <Txt x={p.x + 236 * pf.s} y={pf.y + (30 - 36 - 12) * pf.s} size={26} anchor="end" color={OK} opacity={fnd * (1 - nf) * s.get(sc.shelf) * s.get(sc.q[1])}>
              found ✓
            </Txt>
            <Txt x={p.x + 236 * pf.s} y={pf.y + (30 - 36 - 12) * pf.s} size={26} anchor="end" color={FAIL_LIT} opacity={nf}>
              not found → stop
            </Txt>
            {sb > 0.01 && (
              <g opacity={smooth(sb * 2)}>
                <rect x={p.x - (HW + T + 30) * p.s} y={lerp(p.y - 260 * p.s, p.y - 40 * p.s, smooth(sb))} width={(HW + T + 30) * 2 * p.s} height={56 * p.s} rx={10} fill={FAIL} stroke={FAIL_LIT} strokeWidth={3} />
                <text x={p.x} y={lerp(p.y - 260 * p.s, p.y - 40 * p.s, smooth(sb)) + 40 * p.s} fontSize={36 * p.s} fontFamily={UI} fontWeight={900} textAnchor="middle" fill="#ffffff" letterSpacing={6}>
                  STOP
                </text>
              </g>
            )}
          </g>
        );
      })()}

      <Badges zc={zc} s={s} />
      <Ordinary s={s} />
      <ErrorBox s={s} t={t} />

      {/* the ticket */}
      {ticketU > 0.01 && (
        <g opacity={clamp(ticketU * 2)} transform={`translate(640, 446) rotate(${lerp(-10, -3, ticketU)}) scale(${1 + (1 - ticketU) * 0.9})`}>
          <path
            d="M -400 -56 L 400 -56 L 400 -18 A 18 18 0 0 0 400 18 L 400 56 L -400 56 L -400 18 A 18 18 0 0 0 -400 -18 Z"
            fill="#0b2526"
            stroke={TAPE_LIT}
            strokeWidth={4}
          />
          <line x1={-330} y1={-46} x2={-330} y2={46} stroke={TAPE_LIT} strokeWidth={2} strokeDasharray="6 6" opacity={0.6} />
          <circle cx={-365} cy={0} r={12} fill={REC} />
          <text x={34} y={-22} fontSize={26} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={DIM}>
            being recorded =
          </text>
          <g opacity={s.get(sc.price)} transform={`translate(34, 40) scale(${1 + (1 - s.get(sc.price)) * 0.6})`}>
            <text x={0} y={0} fontSize={40} fontFamily={UI} fontWeight={800} textAnchor="middle" fill="#ffffff">
              the price of admission
            </text>
          </g>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
